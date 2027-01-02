const crypto = require("crypto");
const {
  loadDb,
  saveDb,
  addNotification,
  addActivity,
  assignNextStudentCode,
  ensureStudentCodes,
} = require("./_lib/store");
const {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  parseCookies,
  appendCookie,
  buildSessionClaims,
  getSessionPayload,
  getSessionUser,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  readBody,
  sendJson,
} = require("./_lib/auth");
const {
  isSupabaseAuthConfigured,
  sendPasswordResetOtp,
  verifyPasswordResetOtp,
  sendSignupConfirmationLink,
  resendSignupConfirmationLink,
  verifySignupAccessToken,
  verifySignupTokenHash,
} = require("./_lib/supabase-auth");
const {
  checkRateLimit,
  validateOrigin,
  sanitizePlainText,
  timingSafeStringEqual,
  getSafeOriginFromRequest,
  isAccountLocked,
  recordFailedLogin,
  clearFailedLogin,
} = require("./_lib/security");

const DEFAULT_SIGNUP_ROLE = "student";

function hashVerificationToken(raw) {
  return crypto.createHash("sha256").update(String(raw || "")).digest("hex");
}

function getVerificationRedirectUrl(req) {
  const safeOrigin = getSafeOriginFromRequest(req);
  return `${safeOrigin}/auth/callback`;
}

function syncUserToLmsDirectory(db, user) {
  if (!db.lms || typeof db.lms !== "object" || !Array.isArray(db.lms.users)) return;
  const email = String(user.email || "").toLowerCase();
  if (!email) return;
  const mappedStatus = user.status === "suspended" ? "Blocked" : user.verified ? "Verified" : "Active";
  const existing = db.lms.users.find(
    (u) => u.id === user.id || String(u.email || "").toLowerCase() === email
  );
  if (existing) {
    existing.status = mappedStatus;
    return;
  }
  db.lms.users.push({
    id: user.id,
    name: user.name,
    role:
      user.role === "admin"
        ? "Admin"
        : user.role === "faculty" || user.role === "trainer"
          ? "Faculty"
          : "Student",
    batch: "2026",
    email: user.email,
    phone: user.phone || "",
    status: mappedStatus,
  });
}

module.exports = async function handler(req, res) {
  try {
    let dbPromise = null;
    const getDb = () => {
      if (!dbPromise) dbPromise = loadDb();
      return dbPromise;
    };

    if (req.method === "GET") {
      const url = new URL(req.url || "/", "http://localhost");
      const provider = url.searchParams.get("provider");
      const code = url.searchParams.get("code");
      const googleClientId = String(process.env.GOOGLE_CLIENT_ID || "").trim();
      const googleClientSecret = String(process.env.GOOGLE_CLIENT_SECRET || "").trim();
      const appleClientId = String(process.env.APPLE_CLIENT_ID || "").trim();
      const oauth = {
        google: Boolean(googleClientId && googleClientSecret),
        apple: Boolean(appleClientId),
      };

      if (provider === "google") {
        if (!oauth.google) {
          return sendJson(res, 501, {
            error: "Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.",
          }, req);
        }
        const oauthProviderError = url.searchParams.get("error");
        if (oauthProviderError) {
          res.statusCode = 302;
          res.setHeader("Location", `/login?oauth_error=${encodeURIComponent(oauthProviderError)}`);
          return res.end();
        }

        const safeOrigin = getSafeOriginFromRequest(req);
        const redirectUri = String(process.env.GOOGLE_REDIRECT_URI || "").trim() || `${safeOrigin}/api/auth/google/callback`;
        const secureFlag = process.env.VERCEL || safeOrigin.startsWith("https://") ? "; Secure" : "";

        if (!code) {
          const linking = url.searchParams.get("link") === "1";
          const current = linking && getSessionUser(req, await getDb());
          if (linking) {
            const authenticatedAt = getSessionPayload(req)?.passwordAuthenticatedAt;
            if (!current || !Number.isFinite(authenticatedAt) || Date.now() - authenticatedAt > 10 * 60_000) {
              return sendJson(res, 401, { error: "Sign in again with your password, then choose Connect Google within 10 minutes." }, req);
            }
          }
          const oauthState = crypto.randomBytes(32).toString("hex");
          const intent = signToken({ type: "google-intent", state: oauthState, linkUser: current ? current.id : null }, 600);
          appendCookie(
            res,
            `rt_oauth_state=${intent}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secureFlag}`
          );
          const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
          authUrl.searchParams.set("client_id", googleClientId);
          authUrl.searchParams.set("redirect_uri", redirectUri);
          authUrl.searchParams.set("response_type", "code");
          authUrl.searchParams.set("scope", "openid email profile");
          authUrl.searchParams.set("prompt", "select_account");
          authUrl.searchParams.set("state", oauthState);
          res.statusCode = 302;
          res.setHeader("Location", authUrl.toString());
          return res.end();
        }

        // Verify OAuth state parameter to prevent CSRF
        const returnedState = String(url.searchParams.get("state") || "");
        const cookies = parseCookies(req);
        const intent = verifyToken(cookies.rt_oauth_state);
        const expectedState = intent?.type === "google-intent" && intent.state;
        appendCookie(res, `rt_oauth_state=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`);
        if (!returnedState || !expectedState || !timingSafeStringEqual(returnedState, expectedState)) {
          res.statusCode = 302;
          res.setHeader("Location", "/login?oauth_error=invalid_state");
          return res.end();
        }

        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: googleClientId,
            client_secret: googleClientSecret,
            redirect_uri: redirectUri,
            grant_type: "authorization_code",
          }),
        });
        const tokenData = await tokenRes.json().catch(() => ({}));
        if (!tokenRes.ok || !tokenData.access_token) {
          console.error("Google OAuth token exchange failed:", tokenData.error || tokenRes.status, tokenData.error_description || "");
          res.statusCode = 302;
          res.setHeader("Location", "/login?oauth_error=google_token_failed");
          return res.end();
        }

        const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const profile = await profileRes.json().catch(() => ({}));
        const email = String(profile.email || "").trim().toLowerCase();
        if (!profileRes.ok || !email || profile.email_verified !== true || typeof profile.sub !== "string" || !profile.sub.trim()) {
          res.statusCode = 302;
          res.setHeader("Location", "/login?oauth_error=google_no_email");
          return res.end();
        }

        const db = await getDb();
        let user = db.users.find((u) => u.googleSubject === profile.sub);
        const emailOwner = db.users.find((u) => String(u.email || "").trim().toLowerCase() === email);
        if (intent.linkUser) {
          const current = getSessionUser(req, db);
          if (!current || current.id !== intent.linkUser || (user && user.id !== current.id) ||
              (!user && emailOwner?.id !== current.id) ||
              (current.googleSubject && current.googleSubject !== profile.sub)) {
            return sendJson(res, 403, { error: "Google account could not be linked to this profile." }, req);
          }
          current.googleSubject = profile.sub;
          user = current;
        } else if (!user && emailOwner) {
          emailOwner.googleSubject = profile.sub;
          emailOwner.verified = true;
          user = emailOwner;
        }
        const userCreated = !user;
        if (!user) {
          user = {
            id: "usr-" + crypto.randomBytes(6).toString("hex"),
            name: sanitizePlainText(profile.name || email.split("@")[0], 100),
            email,
            role: "student",
            verified: true,
            oauthProvider: "google",
            googleSubject: profile.sub,
            tokenVersion: 0,
            bio: "",
            phone: "",
            organization: "",
            status: "active",
            createdAt: new Date().toISOString(),
          };
          db.users.push(user);
          syncUserToLmsDirectory(db, user);
          addActivity(db, user, "Account created", "Registered via Google OAuth");
        } else if (user.status === "suspended") {
          res.statusCode = 302;
          res.setHeader("Location", "/login?oauth_error=account_suspended");
          return res.end();
        } else if (!user.verified) {
          return sendJson(res, 403, { error: "Verify your account before signing in." }, req);
        }

        // Issue custom rt_session directly for Google OAuth (2-step OTP disabled for now).
        const sessionToken = signToken(buildSessionClaims(user), 60 * 60 * 24 * 30);
        addActivity(db, user, "Signed in", `Signed in via Google OAuth as ${user.role}`);
        await saveDb(db, { syncTables: userCreated ? ["users"] : [] });
        setSessionCookie(res, sessionToken, true, req);

        const role = String(user.role || "student").toLowerCase();
        const dest =
          role === "admin"
            ? "/dashboard/admin/"
            : role === "faculty" || role === "trainer"
              ? "/dashboard/faculty/"
              : "/dashboard/student/";
        res.statusCode = 302;
        res.setHeader("Location", dest);
        return res.end();
      }

      if (provider === "apple") {
        if (!oauth.apple) {
          return sendJson(res, 501, {
            error: "Apple Sign-In is not configured. Set APPLE_CLIENT_ID in environment variables.",
          }, req);
        }
        const safeOrigin = getSafeOriginFromRequest(req);
        const redirectUri = `${safeOrigin}/api/auth?provider=apple`;
        const appleUrl = new URL("https://appleid.apple.com/auth/authorize");
        appleUrl.searchParams.set("client_id", appleClientId);
        appleUrl.searchParams.set("redirect_uri", redirectUri);
        appleUrl.searchParams.set("response_type", "code id_token");
        appleUrl.searchParams.set("scope", "name email");
        appleUrl.searchParams.set("response_mode", "form_post");
        res.statusCode = 302;
        res.setHeader("Location", appleUrl.toString());
        return res.end();
      }

      const payload = getSessionPayload(req);
      if (!payload) return sendJson(res, 200, { authenticated: false, user: null, oauth }, req);
      const db = await getDb();
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 200, { authenticated: false, user: null, oauth }, req);
      return sendJson(res, 200, { authenticated: true, user: sanitizeUser(user), oauth }, req);
    }

    if (req.method !== "POST") {
      return sendJson(res, 405, { error: "Method not allowed" }, req);
    }

    const originCheck = validateOrigin(req);
    if (!originCheck.ok) {
      return sendJson(res, 403, { error: originCheck.error }, req);
    }

    let body;
    try {
      body = await readBody(req, 64 * 1024);
    } catch (parseErr) {
      const status = parseErr.message === "Payload too large" ? 413 : 400;
      return sendJson(res, status, { error: parseErr.message }, req);
    }
    const action = String(body.action || "").trim();

    if (action === "logout") {
      clearSessionCookie(res, req);
      return sendJson(res, 200, { ok: true }, req);
    }

    const globalRl = await checkRateLimit(req, res, "auth-global", { max: 40, windowMs: 15 * 60 * 1000 });
    if (globalRl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
    if (!globalRl.allowed) {
      return sendJson(res, 429, { error: `Too many requests. Try again in ${globalRl.retryAfterSeconds}s.` }, req);
    }

    if (action === "verify-otp" || action === "resend-otp") {
      return sendJson(res, 410, { error: "Two-step OTP verification is disabled." }, req);
    }

    const KNOWN_POST_ACTIONS = new Set([
      "signup",
      "login",
      "complete-email-verification",
      "verify-email",
      "resend-verification",
      "forgot-password",
      "reset-password",
    ]);
    if (!KNOWN_POST_ACTIONS.has(action)) {
      return sendJson(res, 400, { error: "Unknown auth action." }, req);
    }

    const db = await getDb();

    if (action === "signup") {
      const rl = await checkRateLimit(req, res, "auth-signup", { max: 15, windowMs: 15 * 60 * 1000 });
      if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const name = sanitizePlainText(body.name, 100);
      const email = sanitizePlainText(body.email, 254).toLowerCase();
      const password = String(body.password || "");
      const confirmPassword = String(body.confirmPassword || "");
      const agreed = Boolean(body.agreed);

      if (name.length < 2) return sendJson(res, 400, { error: "Please enter your full name." }, req);
      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Please enter a valid email address." }, req);
      if (password.length < 6 || password.length > 128) return sendJson(res, 400, { error: "Password must be between 6 and 128 characters." }, req);
      if (password !== confirmPassword) return sendJson(res, 400, { error: "Passwords do not match." }, req);
      if (!agreed) return sendJson(res, 400, { error: "Please agree to the terms and privacy policy." }, req);

      if (db.users.some((u) => u.email === email)) {
        return sendJson(res, 409, { error: "An account with this email already exists. Please log in." }, req);
      }

      const supabaseConfigured = isSupabaseAuthConfigured();
      const offlineTestFallback =
        process.env.ROSHANI_LOCAL_ONLY === "1" &&
        !process.env.VERCEL &&
        process.env.NODE_ENV !== "production";
      if (!supabaseConfigured && !offlineTestFallback) {
        return sendJson(res, 503, {
          error: "Email verification service is not configured on this server. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).",
        }, req);
      }

      // Public signup always assigns the default student role (no role selection on signup)
      const role = DEFAULT_SIGNUP_ROLE;
      const { salt, hash } = hashPassword(password);
      const now = new Date().toISOString();
      let verifyDeliveryMethod = "supabase";
      let verifyLinkTokenHash = "";
      let verifyLinkExpires = 0;

      if (supabaseConfigured) {
        const redirectTo = getVerificationRedirectUrl(req);
        const supaSignup = await sendSignupConfirmationLink(email, password, {
          name,
          role,
          redirectTo,
        });
        if (!supaSignup.ok) {
          if (supaSignup.rateLimited) {
            return sendJson(res, 429, {
              error: `Too many verification emails requested. Try again in ${supaSignup.retryAfterSeconds}s.`,
            }, req);
          }
          if (supaSignup.status === 503) {
            return sendJson(res, 503, { error: supaSignup.error }, req);
          }
          console.error("Supabase signup confirmation email error:", supaSignup.error);
          return sendJson(res, 502, {
            error: "Unable to send verification email right now. Please check Supabase Auth Custom SMTP settings.",
          }, req);
        }
        if (supaSignup.autoConfirmed) {
          return sendJson(res, 503, {
            error: "Email confirmation must be enabled in Supabase Auth settings before new accounts can be activated.",
          }, req);
        }
      } else {
        const rawLinkToken = crypto.randomBytes(32).toString("hex");
        verifyDeliveryMethod = "local-test";
        verifyLinkTokenHash = hashVerificationToken(rawLinkToken);
        verifyLinkExpires = Date.now() + 24 * 60 * 60 * 1000;
      }

      ensureStudentCodes(db);
      const studentCode = role === "student" || role === "guest" ? assignNextStudentCode(db) : "";
      const newUser = {
        id: "usr-" + crypto.randomBytes(6).toString("hex"),
        name,
        email,
        role,
        ...(studentCode ? { studentCode } : {}),
        verified: false,
        verifyDeliveryMethod,
        ...(verifyLinkTokenHash ? { verifyLinkTokenHash, verifyLinkExpires } : {}),
        tokenVersion: 0,
        salt,
        passwordHash: hash,
        bio: "",
        phone: "",
        organization: "",
        status: "active",
        createdAt: now,
      };

      db.users.push(newUser);
      syncUserToLmsDirectory(db, newUser);
      addNotification(
        db,
        newUser.id,
        "Verify your email",
        "Check your inbox and click the Verify My Email button to activate your account."
      );
      addActivity(db, newUser, "Account created", `Registered as ${role} (pending email verification)`);
      await saveDb(db, { syncTables: ["users"] });

      return sendJson(res, 201, {
        requiresEmailVerification: true,
        email: newUser.email,
        user: sanitizeUser(newUser),
        message: "Your account registration is almost complete! We have sent a verification link to your email address. Please check your inbox and click the Verify My Email button to activate your account.",
      }, req);
    }

    if (action === "login") {
      const rl = await checkRateLimit(req, res, "auth-login", { max: 15, windowMs: 15 * 60 * 1000 });
      if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many login attempts. Please wait ${rl.retryAfterSeconds}s.` }, req);
      }

      const email = sanitizePlainText(body.email, 254).toLowerCase();
      const password = String(body.password || "");
      const remember = Boolean(body.remember);

      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Please enter a valid email address." }, req);
      if (!password) return sendJson(res, 400, { error: "Please enter your password." }, req);

      const user = db.users.find((u) => u.email === email);
      if (!user) {
        return sendJson(res, 401, {
          error: "Invalid email or password.",
        }, req);
      }
      if (user.status === "suspended") {
        return sendJson(res, 403, { error: "This account has been suspended. Contact an administrator." }, req);
      }

      const lockState = isAccountLocked(user);
      if (lockState.locked) {
        return sendJson(res, 429, {
          error: `Account temporarily locked due to multiple failed attempts. Try again in ${lockState.retryAfterSeconds}s.`,
        }, req);
      }

      if (!verifyPassword(password, user.salt, user.passwordHash)) {
        recordFailedLogin(user);
        await saveDb(db, { syncTables: [] });
        return sendJson(res, 401, { error: "Invalid email or password." }, req);
      }

      const hadFailedLogin = Boolean(user.failedLoginAttempts || user.lockUntil);
      clearFailedLogin(user);

      if (!user.verified) {
        return sendJson(res, 403, {
          error: "Please verify your email address before signing in. Check your inbox and click Verify My Email, or request a new verification link below.",
          needsEmailVerification: true,
          email: user.email,
        }, req);
      }

      // Direct session login without 2-step OTP (works for verified password users and demo accounts).
      const sessionToken = signToken(
        { ...buildSessionClaims(user), passwordAuthenticatedAt: Date.now() },
        remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24
      );
      addActivity(db, user, "Signed in", `Logged in as ${user.role}`);
      if (hadFailedLogin) {
        await saveDb(db, { syncTables: [] });
      } else {
        saveDb(db, { syncTables: [] }).catch(() => {});
      }
      setSessionCookie(res, sessionToken, remember, req);
      return sendJson(res, 200, {
        user: sanitizeUser(user),
        message: "Signed in successfully.",
      }, req);
    }

    if (action === "complete-email-verification") {
      const rl = await checkRateLimit(req, res, "auth-verify-email", { max: 20, windowMs: 15 * 60 * 1000 });
      if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many verification attempts. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const accessToken = sanitizePlainText(body.accessToken || "", 4096);
      const tokenHash = sanitizePlainText(body.tokenHash || "", 512);
      const verifyType = sanitizePlainText(body.type || "signup", 32).toLowerCase();
      const localVerifyToken = sanitizePlainText(body.localVerifyToken || "", 256);
      const suppliedEmail = sanitizePlainText(body.email || "", 254).toLowerCase();

      const supabaseConfigured = isSupabaseAuthConfigured();
      const offlineTestFallback =
        process.env.ROSHANI_LOCAL_ONLY === "1" &&
        !process.env.VERCEL &&
        process.env.NODE_ENV !== "production";

      let verifiedEmail = "";

      if (supabaseConfigured && (accessToken || tokenHash)) {
        const supaResult = accessToken
          ? await verifySignupAccessToken(accessToken)
          : await verifySignupTokenHash(tokenHash, verifyType);
        if (!supaResult.ok) {
          if (supaResult.rateLimited) {
            return sendJson(res, 429, {
              error: `Too many requests. Try again in ${supaResult.retryAfterSeconds}s.`,
            }, req);
          }
          if (supaResult.serviceError) {
            return sendJson(res, supaResult.status === 503 ? 503 : 502, {
              error: "Unable to verify email confirmation right now. Please try again.",
            }, req);
          }
          return sendJson(res, 400, {
            error: "This verification link is invalid, already used, or has expired. Please request a new verification link.",
          }, req);
        }
        verifiedEmail = supaResult.email;
      } else if (!supabaseConfigured && offlineTestFallback && localVerifyToken && /^\S+@\S+\.\S+$/.test(suppliedEmail)) {
        const candidate = db.users.find((u) => u.email === suppliedEmail);
        if (
          !candidate ||
          candidate.verifyDeliveryMethod !== "local-test" ||
          !candidate.verifyLinkTokenHash ||
          Date.now() > (candidate.verifyLinkExpires || 0) ||
          !timingSafeStringEqual(candidate.verifyLinkTokenHash, hashVerificationToken(localVerifyToken))
        ) {
          return sendJson(res, 400, {
            error: "This verification link is invalid, already used, or has expired. Please request a new verification link.",
          }, req);
        }
        verifiedEmail = candidate.email;
      } else if (!supabaseConfigured && !offlineTestFallback) {
        return sendJson(res, 503, {
          error: "Email verification service is not configured on this server.",
        }, req);
      } else {
        return sendJson(res, 400, {
          error: "Invalid or missing verification link parameters. Please use the Verify My Email link from your inbox or request a new one.",
        }, req);
      }

      const user = db.users.find((u) => u.email === verifiedEmail);
      if (!user) {
        return sendJson(res, 404, {
          error: "No Roshani LMS account matches this email address. Please sign up first.",
        }, req);
      }
      if (user.status === "suspended") {
        return sendJson(res, 403, { error: "This account has been suspended. Contact an administrator." }, req);
      }
      if (user.verified) {
        syncUserToLmsDirectory(db, user);
        return sendJson(res, 200, {
          verified: true,
          alreadyVerified: true,
          user: sanitizeUser(user),
          message: "Email verified successfully! You can now sign in to your Roshani Technologies account.",
        }, req);
      }

      user.verified = true;
      delete user.verifyToken;
      delete user.verifyAttempts;
      delete user.verifyLockedUntil;
      delete user.verifyLinkTokenHash;
      delete user.verifyLinkExpires;
      delete user.verifyDeliveryMethod;
      syncUserToLmsDirectory(db, user);
      addNotification(db, user.id, "Email verified", "Your email address is verified and your account is active.");
      addActivity(db, user, "Email verified", "Completed email link verification");
      await saveDb(db, { syncTables: ["users"] });

      return sendJson(res, 200, {
        verified: true,
        user: sanitizeUser(user),
        message: "Email verified successfully! You can now sign in to your Roshani Technologies account.",
      }, req);
    }

    if (action === "verify-email") {
      return sendJson(res, 400, {
        error: "Please verify your account using the Verify My Email link sent to your email address.",
      }, req);
    }

    if (action === "resend-verification") {
      const rl = await checkRateLimit(req, res, "auth-resend-verification", { max: 6, windowMs: 15 * 60 * 1000 });
      if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const sessionUser = getSessionUser(req, db);
      const email = sanitizePlainText(body.email || (sessionUser && sessionUser.email) || "", 254).toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        return sendJson(res, 400, { error: "Please enter a valid email address." }, req);
      }

      const supabaseConfigured = isSupabaseAuthConfigured();
      const offlineTestFallback =
        process.env.ROSHANI_LOCAL_ONLY === "1" &&
        !process.env.VERCEL &&
        process.env.NODE_ENV !== "production";
      if (!supabaseConfigured && !offlineTestFallback) {
        return sendJson(res, 503, {
          error: "Email verification service is not configured on this server.",
        }, req);
      }

      const user = db.users.find((u) => u.email === email);
      if (!user || user.status === "suspended") {
        return sendJson(res, 200, {
          message: "If an unverified account exists for this email, a verification link has been sent.",
        }, req);
      }
      if (user.verified) {
        return sendJson(res, 200, {
          alreadyVerified: true,
          message: "Email is already verified! You can sign in to your Roshani Technologies account.",
        }, req);
      }

      if (supabaseConfigured) {
        const resendRes = await resendSignupConfirmationLink(email, getVerificationRedirectUrl(req));
        if (!resendRes.ok) {
          if (resendRes.rateLimited) {
            return sendJson(res, 429, {
              error: `Too many verification requests. Try again in ${resendRes.retryAfterSeconds}s.`,
            }, req);
          }
          if (resendRes.status === 503) {
            return sendJson(res, 503, { error: resendRes.error }, req);
          }
          console.error("Supabase resend confirmation error:", resendRes.error);
          return sendJson(res, 502, {
            error: "Unable to resend verification email right now. Please check Supabase Auth Custom SMTP settings.",
          }, req);
        }
        user.verifyDeliveryMethod = "supabase";
      } else {
        const rawLinkToken = crypto.randomBytes(32).toString("hex");
        user.verifyDeliveryMethod = "local-test";
        user.verifyLinkTokenHash = hashVerificationToken(rawLinkToken);
        user.verifyLinkExpires = Date.now() + 24 * 60 * 60 * 1000;
      }

      await saveDb(db, { syncTables: [] });
      return sendJson(res, 200, {
        message: "A new verification link has been sent to your email address. Please check your inbox and click Verify My Email.",
      }, req);
    }

    if (action === "forgot-password") {
      const rl = await checkRateLimit(req, res, "auth-forgot-password", { max: 8, windowMs: 15 * 60 * 1000 });
      if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const email = sanitizePlainText(body.email, 254).toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Enter a valid email address." }, req);

      const supabaseConfigured = isSupabaseAuthConfigured();
      const offlineTestFallback =
        process.env.ROSHANI_LOCAL_ONLY === "1" &&
        !process.env.VERCEL &&
        process.env.NODE_ENV !== "production";
      if (!supabaseConfigured && !offlineTestFallback) {
        return sendJson(res, 503, {
          error: "Password reset email is not configured on this server. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).",
        }, req);
      }

      const user = db.users.find((u) => u.email === email);
      if (user && user.status !== "suspended") {
        if (supabaseConfigured) {
          const resetSend = await sendPasswordResetOtp(email, {
            name: user.name,
            role: user.role,
          });
          if (!resetSend.ok) {
            if (resetSend.rateLimited) {
              return sendJson(res, 429, {
                error: `Too many reset requests. Try again in ${resetSend.retryAfterSeconds}s.`,
              }, req);
            }
            if (resetSend.status === 503) {
              return sendJson(res, 503, { error: resetSend.error }, req);
            }
            console.error("Supabase reset email send error:", resetSend.error);
            return sendJson(res, 502, {
              error: "Unable to send password reset email right now. Please check Supabase Auth Custom SMTP configuration.",
            }, req);
          }

          user.resetDeliveryMethod = "supabase";
          user.resetVerifyType = resetSend.verifyType || "recovery";
          user.resetExpires = Date.now() + 15 * 60 * 1000;
          user.resetAttempts = 0;
          delete user.resetToken;
          delete user.resetLockedUntil;
          await saveDb(db, { syncTables: [] });
        } else {
          const resetToken = crypto.randomBytes(3).toString("hex").toUpperCase();
          user.resetDeliveryMethod = "local-test";
          user.resetToken = resetToken;
          user.resetExpires = Date.now() + 15 * 60 * 1000;
          user.resetAttempts = 0;
          delete user.resetVerifyType;
          delete user.resetLockedUntil;
          await saveDb(db, { syncTables: [] });
        }
      }

      return sendJson(res, 200, {
        message: "If an account exists for this email, a password reset code has been sent.",
      }, req);
    }

    if (action === "reset-password") {
      const rl = await checkRateLimit(req, res, "auth-reset-password", { max: 10, windowMs: 15 * 60 * 1000 });
      if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const email = sanitizePlainText(body.email, 254).toLowerCase();
      const code = sanitizePlainText(body.code, 16).toUpperCase();
      const newPassword = String(body.newPassword || "");

      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Enter a valid email address." }, req);
      if (newPassword.length < 6 || newPassword.length > 128) return sendJson(res, 400, { error: "New password must be between 6 and 128 characters." }, req);

      const user = db.users.find((u) => u.email === email);
      if (!user || user.status === "suspended" || Date.now() > (user.resetExpires || 0)) {
        return sendJson(res, 400, { error: "Invalid or expired reset code." }, req);
      }

      const recordInvalidResetAttempt = async () => {
        user.resetAttempts = (user.resetAttempts || 0) + 1;
        if (user.resetAttempts >= 5) {
          delete user.resetToken;
          delete user.resetDeliveryMethod;
          delete user.resetVerifyType;
          delete user.resetExpires;
          delete user.resetAttempts;
          await saveDb(db, { syncTables: [] });
          return sendJson(res, 429, { error: "Too many invalid attempts. Please request a new reset code." }, req);
        }
        await saveDb(db, { syncTables: [] });
        return sendJson(res, 400, { error: "Invalid or expired reset code." }, req);
      };

      if (user.resetDeliveryMethod === "supabase") {
        if (!isSupabaseAuthConfigured()) {
          return sendJson(res, 503, {
            error: "Password reset service is not configured on this server. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).",
          }, req);
        }
        if (!code) {
          return recordInvalidResetAttempt();
        }
        const verifyRes = await verifyPasswordResetOtp(email, code, user.resetVerifyType || "recovery");
        if (!verifyRes.ok) {
          if (verifyRes.rateLimited) {
            return sendJson(res, 429, {
              error: `Too many invalid attempts. Try again in ${verifyRes.retryAfterSeconds}s.`,
            }, req);
          }
          if (verifyRes.serviceError) {
            return sendJson(res, verifyRes.status === 503 ? 503 : 502, {
              error: "Unable to verify password reset code right now. Please try again.",
            }, req);
          }
          return recordInvalidResetAttempt();
        }
      } else {
        if (!user.resetToken || !code || !timingSafeStringEqual(user.resetToken, code)) {
          return recordInvalidResetAttempt();
        }
      }

      const { salt, hash } = hashPassword(newPassword);
      user.salt = salt;
      user.passwordHash = hash;
      user.tokenVersion = (user.tokenVersion || 0) + 1; // Revoke all existing sessions
      clearFailedLogin(user);
      delete user.resetToken;
      delete user.resetDeliveryMethod;
      delete user.resetVerifyType;
      delete user.resetExpires;
      delete user.resetAttempts;
      delete user.resetLockedUntil;
      addActivity(db, user, "Password reset", "Reset account password");
      await saveDb(db, { syncTables: [] });

      return sendJson(res, 200, { message: "Password updated. You can now log in." }, req);
    }

    return sendJson(res, 400, { error: "Unknown auth action." }, req);
  } catch (err) {
    if (err.code === "CONFLICT") return sendJson(res, 409, { error: "Account information changed. Please try again." }, req);
    console.error("Auth API error:", err);
    if (err.status === 503) return sendJson(res, 503, { error: "Service temporarily unavailable. Please try again." }, req);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
