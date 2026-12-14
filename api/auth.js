const crypto = require("crypto");
const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  parseCookies,
  appendCookie,
  getSessionPayload,
  getSessionUser,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  readBody,
  sendJson,
} = require("./_lib/auth");
const { createOtp, verifyOtp } = require("./_lib/otp");
const { sendOtpEmail, sendResetEmail, isMailerConfigured } = require("./_lib/mailer");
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

function maskEmail(email) {
  const [local, domain] = String(email || "").split("@");
  if (!domain) return email;
  const visible = local.length > 2 ? local[0] + "***" + local[local.length - 1] : local[0] + "***";
  return `${visible}@${domain}`;
}

const ALLOWED_SIGNUP_ROLES = new Set(["student", "faculty", "trainer", "guest"]);

function syncUserToLmsDirectory(db, user) {
  if (!db.lms || typeof db.lms !== "object" || !Array.isArray(db.lms.users)) return;
  const email = String(user.email || "").toLowerCase();
  if (!email) return;
  if (db.lms.users.some((u) => String(u.email || "").toLowerCase() === email)) return;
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
    status: user.status === "suspended" ? "Blocked" : user.verified ? "Verified" : "Active",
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
          const oauthState = crypto.randomBytes(16).toString("hex");
          appendCookie(
            res,
            `rt_oauth_state=${oauthState}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secureFlag}`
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
        const expectedState = String(cookies.rt_oauth_state || "");
        appendCookie(res, `rt_oauth_state=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`);
        appendCookie(res, `rt_oauth_state=; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`);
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
        if (!profileRes.ok || !email) {
          res.statusCode = 302;
          res.setHeader("Location", "/login?oauth_error=google_no_email");
          return res.end();
        }

        const db = await getDb();
        let user = db.users.find((u) => u.email === email);
        const userCreated = !user;
        if (!user) {
          user = {
            id: "usr-" + crypto.randomBytes(6).toString("hex"),
            name: sanitizePlainText(profile.name || email.split("@")[0], 100),
            email,
            role: "student",
            verified: true,
            oauthProvider: "google",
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
        } else {
          user.verified = true;
        }

        // Complete Google login immediately unless SMTP email 2FA is configured
        if (!isMailerConfigured()) {
          const sessionToken = signToken(
            { uid: user.id, role: user.role, type: "session", tv: user.tokenVersion || 0 },
            60 * 60 * 24 * 30
          );
          setSessionCookie(res, sessionToken, true, req);
          addActivity(db, user, "Signed in", `Signed in via Google OAuth as ${user.role}`);
          await saveDb(db, { syncTables: userCreated ? ["users"] : [] });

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

        addActivity(db, user, "Signed in (pending OTP)", "Google OAuth passed, awaiting 2FA");

        // Issue a short-lived pending token (not a full session) so the OTP
        // screen can identify the user without granting dashboard access yet.
        const pendingToken = signToken({ uid: user.id, role: user.role, type: "pending2fa", pending2fa: true }, 10 * 60);

        // Generate and email OTP
        const otpResult = createOtp(db, email, "login");
        await saveDb(db, { syncTables: userCreated ? ["users"] : [] });

        if (otpResult.rateLimited) {
          res.statusCode = 302;
          res.setHeader("Location", `/login?otp_error=rate_limited&retry=${otpResult.retryAfterSeconds}`);
          return res.end();
        }

        try {
          await sendOtpEmail(email, user.name, otpResult.otp);
        } catch (mailErr) {
          console.error("OTP email send error:", mailErr.message);
          res.statusCode = 302;
          res.setHeader("Location", "/login?oauth_error=otp_email_failed");
          return res.end();
        }

        // Redirect to OTP verification screen with pending token in query param
        // The pending token is short-lived and limited to completing OTP only.
        const maskedEmail = maskEmail(email);
        res.statusCode = 302;
        res.setHeader("Location", `/login?otp_pending=1&pt=${encodeURIComponent(pendingToken)}&em=${encodeURIComponent(maskedEmail)}`);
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

    const KNOWN_POST_ACTIONS = new Set([
      "signup",
      "login",
      "verify-otp",
      "resend-otp",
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
      const rl = checkRateLimit(req, res, "auth-signup", { max: 15, windowMs: 15 * 60 * 1000 });
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const name = sanitizePlainText(body.name, 100);
      const email = sanitizePlainText(body.email, 254).toLowerCase();
      const password = String(body.password || "");
      const confirmPassword = String(body.confirmPassword || "");
      const requestedRole = String(body.role || "student").trim().toLowerCase();
      const agreed = Boolean(body.agreed);

      if (name.length < 2) return sendJson(res, 400, { error: "Please enter your full name." }, req);
      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Please enter a valid email address." }, req);
      if (password.length < 6 || password.length > 128) return sendJson(res, 400, { error: "Password must be between 6 and 128 characters." }, req);
      if (password !== confirmPassword) return sendJson(res, 400, { error: "Passwords do not match." }, req);
      if (!agreed) return sendJson(res, 400, { error: "Please agree to the terms and privacy policy." }, req);

      if (db.users.some((u) => u.email === email)) {
        return sendJson(res, 409, { error: "An account with this email already exists. Please log in." }, req);
      }

      // Security: Never allow self-assigning admin role during signup
      const role = ALLOWED_SIGNUP_ROLES.has(requestedRole) ? requestedRole : "student";
      const { salt, hash } = hashPassword(password);
      const verifyToken = crypto.randomBytes(3).toString("hex").toUpperCase();
      const now = new Date().toISOString();

      const newUser = {
        id: "usr-" + crypto.randomBytes(6).toString("hex"),
        name,
        email,
        role,
        verified: false,
        verifyToken,
        verifyAttempts: 0,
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
        `Your verification code is ${verifyToken}. Verify your account to unlock article submissions.`
      );
      addActivity(db, newUser, "Account created", `Registered as ${role}`);
      await saveDb(db, { syncTables: ["users"] });

      const token = signToken({ uid: newUser.id, role: newUser.role, type: "session", tv: 0 }, 60 * 60 * 24 * 7);
      setSessionCookie(res, token, true, req);

      return sendJson(res, 201, {
        user: sanitizeUser(newUser),
        message: "Account created. Please check your dashboard notifications to verify your email.",
      }, req);
    }

    if (action === "login") {
      const rl = checkRateLimit(req, res, "auth-login", { max: 15, windowMs: 15 * 60 * 1000 });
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

      clearFailedLogin(user);

      const smtpConfigured = isMailerConfigured();
      if (!smtpConfigured) {
        const sessionToken = signToken(
          { uid: user.id, role: user.role, type: "session", tv: user.tokenVersion || 0 },
          remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24
        );
        setSessionCookie(res, sessionToken, remember, req);
        addActivity(db, user, "Signed in", `Logged in as ${user.role}`);
        await saveDb(db, { syncTables: [] });
        return sendJson(res, 200, {
          user: sanitizeUser(user),
          message: "Signed in successfully.",
        }, req);
      }

      // Generate pending token — not a full session, only valid for OTP completion
      const pendingToken = signToken({ uid: user.id, role: user.role, type: "pending2fa", pending2fa: true, remember }, 10 * 60);

      // Generate OTP
      const otpResult = createOtp(db, email, "login");
      if (otpResult.rateLimited) {
        return sendJson(res, 429, {
          error: `Too many verification requests. Please wait ${otpResult.retryAfterSeconds} seconds before trying again.`,
        }, req);
      }

      addActivity(db, user, "Login attempt (pending OTP)", `Password verified, OTP sent to ${maskEmail(email)}`);
      await saveDb(db, { syncTables: [] });

      // Send OTP email
      try {
        await sendOtpEmail(email, user.name, otpResult.otp);
      } catch (mailErr) {
        console.error("OTP email send error:", mailErr.message);
      }

      return sendJson(res, 200, {
        otpPending: true,
        pendingToken,
        maskedEmail: maskEmail(email),
        ttlSeconds: 300,
        message: "A verification code has been sent to your email address.",
      }, req);
    }

    if (action === "verify-otp") {
      const rl = checkRateLimit(req, res, "auth-verify-otp", { max: 15, windowMs: 15 * 60 * 1000 });
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const pendingToken = String(body.pendingToken || "").trim();
      const otpCode = String(body.otp || body.code || "").trim();

      if (!pendingToken) return sendJson(res, 400, { error: "Session expired. Please sign in again." }, req);
      if (!/^\d{6}$/.test(otpCode)) return sendJson(res, 400, { error: "Please enter a valid 6-digit code." }, req);

      // Validate the pending token
      const payload = verifyToken(pendingToken);
      if (!payload || !payload.uid || !payload.pending2fa || payload.type !== "pending2fa") {
        return sendJson(res, 401, { error: "Session expired or invalid. Please sign in again." }, req);
      }

      const user = db.users.find((u) => u.id === payload.uid);
      if (!user || user.status === "suspended") {
        return sendJson(res, 403, { error: "Account not found or suspended." }, req);
      }

      const result = verifyOtp(db, user.email, "login", otpCode);
      if (!result.ok) {
        await saveDb(db, { syncTables: [] }); // persist updated failedAttempts
        return sendJson(res, result.code === "locked" || result.code === "expired" ? 429 : 400, {
          error: result.error,
          code: result.code,
        }, req);
      }

      // OTP passed — issue the real session
      const remember = Boolean(payload.remember);
      const sessionToken = signToken(
        { uid: user.id, role: user.role, type: "session", tv: user.tokenVersion || 0 },
        remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24
      );
      setSessionCookie(res, sessionToken, remember, req);

      addActivity(db, user, "Signed in", `2FA verified, logged in as ${user.role}`);
      await saveDb(db, { syncTables: [] });

      return sendJson(res, 200, {
        user: sanitizeUser(user),
        message: "Verification successful. Welcome!",
      }, req);
    }

    if (action === "resend-otp") {
      const rl = checkRateLimit(req, res, "auth-resend-otp", { max: 15, windowMs: 15 * 60 * 1000 });
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const pendingToken = String(body.pendingToken || "").trim();
      if (!pendingToken) return sendJson(res, 400, { error: "Session expired. Please sign in again." }, req);

      const payload = verifyToken(pendingToken);
      if (!payload || !payload.uid || !payload.pending2fa || payload.type !== "pending2fa") {
        return sendJson(res, 401, { error: "Session expired. Please sign in again." }, req);
      }

      const user = db.users.find((u) => u.id === payload.uid);
      if (!user || user.status === "suspended") {
        return sendJson(res, 403, { error: "Account not found or suspended." }, req);
      }

      const otpResult = createOtp(db, user.email, "login");
      if (otpResult.rateLimited) {
        return sendJson(res, 429, {
          error: `Too many requests. Please wait ${otpResult.retryAfterSeconds} seconds before resending.`,
          retryAfterSeconds: otpResult.retryAfterSeconds,
        }, req);
      }

      await saveDb(db, { syncTables: [] });

      try {
        await sendOtpEmail(user.email, user.name, otpResult.otp);
      } catch (mailErr) {
        console.error("OTP resend email error:", mailErr.message);
      }

      return sendJson(res, 200, {
        message: "A new verification code has been sent.",
        ttlSeconds: 300,
      }, req);
    }

    if (action === "verify-email") {
      const rl = checkRateLimit(req, res, "auth-verify-email", { max: 15, windowMs: 15 * 60 * 1000 });
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const sessionUser = getSessionUser(req, db);
      const email = sanitizePlainText(body.email || (sessionUser && sessionUser.email) || "", 254).toLowerCase();
      const code = sanitizePlainText(body.code, 16).toUpperCase();

      const user = db.users.find((u) => u.email === email);
      if (!user) return sendJson(res, 400, { error: "Invalid verification code." }, req);
      if (user.verified) return sendJson(res, 200, { user: sanitizeUser(user), message: "Email is already verified." }, req);
      if (user.verifyLockedUntil && Date.now() < user.verifyLockedUntil) {
        return sendJson(res, 429, { error: "Too many invalid attempts. Please wait before trying again." }, req);
      }
      if (!user.verifyToken || !code || !timingSafeStringEqual(user.verifyToken, code)) {
        user.verifyAttempts = (user.verifyAttempts || 0) + 1;
        if (user.verifyAttempts >= 5) {
          user.verifyLockedUntil = Date.now() + 15 * 60 * 1000;
          user.verifyAttempts = 0;
          await saveDb(db, { syncTables: [] });
          return sendJson(res, 429, { error: "Too many invalid attempts. Please wait 15 minutes or request a new code." }, req);
        }
        await saveDb(db, { syncTables: [] });
        return sendJson(res, 400, { error: "Invalid verification code." }, req);
      }

      user.verified = true;
      delete user.verifyToken;
      delete user.verifyAttempts;
      delete user.verifyLockedUntil;
      addNotification(db, user.id, "Email verified", "Your email address is now verified.");
      addActivity(db, user, "Email verified", "Completed email verification");
      await saveDb(db, { syncTables: ["users"] });

      return sendJson(res, 200, {
        user: sanitizeUser(user),
        message: "Email verified successfully.",
      }, req);
    }

    if (action === "resend-verification") {
      const rl = checkRateLimit(req, res, "auth-resend-verification", { max: 10, windowMs: 15 * 60 * 1000 });
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required." }, req);
      if (user.verified) return sendJson(res, 200, { message: "Email is already verified." }, req);

      const newVerifyToken = crypto.randomBytes(3).toString("hex").toUpperCase();
      user.verifyToken = newVerifyToken;
      user.verifyAttempts = 0;
      delete user.verifyLockedUntil;
      addNotification(db, user.id, "New verification code", `Your new verification code is ${newVerifyToken}.`);
      await saveDb(db, { syncTables: [] });

      return sendJson(res, 200, {
        message: "A new verification code has been sent to your dashboard notifications.",
      }, req);
    }

    if (action === "forgot-password") {
      const rl = checkRateLimit(req, res, "auth-forgot-password", { max: 8, windowMs: 15 * 60 * 1000 });
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const email = sanitizePlainText(body.email, 254).toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Enter a valid email address." }, req);

      if ((process.env.VERCEL || process.env.NODE_ENV === "production") && !isMailerConfigured()) {
        return sendJson(res, 503, {
          error: "Password reset email is not configured on this server. Set EMAIL_USER and EMAIL_PASS in environment variables.",
        }, req);
      }

      const user = db.users.find((u) => u.email === email);
      if (user && user.status !== "suspended") {
        const resetToken = crypto.randomBytes(3).toString("hex").toUpperCase();
        user.resetToken = resetToken;
        user.resetExpires = Date.now() + 15 * 60 * 1000;
        user.resetAttempts = 0;
        await saveDb(db, { syncTables: [] });
        try {
          await sendResetEmail(email, user.name, resetToken);
        } catch (mailErr) {
          console.error("Reset email send error:", mailErr.message);
          return sendJson(res, 502, {
            error: "Unable to send password reset email right now. Please check SMTP configuration.",
          }, req);
        }
      }

      return sendJson(res, 200, {
        message: "If an account exists for this email, a password reset code has been sent.",
      }, req);
    }

    if (action === "reset-password") {
      const rl = checkRateLimit(req, res, "auth-reset-password", { max: 10, windowMs: 15 * 60 * 1000 });
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const email = sanitizePlainText(body.email, 254).toLowerCase();
      const code = sanitizePlainText(body.code, 16).toUpperCase();
      const newPassword = String(body.newPassword || "");

      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Enter a valid email address." }, req);
      if (newPassword.length < 6 || newPassword.length > 128) return sendJson(res, 400, { error: "New password must be between 6 and 128 characters." }, req);

      const user = db.users.find((u) => u.email === email);
      if (!user || !user.resetToken || Date.now() > (user.resetExpires || 0)) {
        return sendJson(res, 400, { error: "Invalid or expired reset code." }, req);
      }
      if (!code || !timingSafeStringEqual(user.resetToken, code)) {
        user.resetAttempts = (user.resetAttempts || 0) + 1;
        if (user.resetAttempts >= 5) {
          delete user.resetToken;
          delete user.resetExpires;
          delete user.resetAttempts;
          await saveDb(db, { syncTables: [] });
          return sendJson(res, 429, { error: "Too many invalid attempts. Please request a new reset code." }, req);
        }
        await saveDb(db, { syncTables: [] });
        return sendJson(res, 400, { error: "Invalid or expired reset code." }, req);
      }

      const { salt, hash } = hashPassword(newPassword);
      user.salt = salt;
      user.passwordHash = hash;
      user.tokenVersion = (user.tokenVersion || 0) + 1; // Revoke all existing sessions
      clearFailedLogin(user);
      delete user.resetToken;
      delete user.resetExpires;
      delete user.resetAttempts;
      addActivity(db, user, "Password reset", "Reset account password");
      await saveDb(db, { syncTables: [] });

      return sendJson(res, 200, { message: "Password updated. You can now log in." }, req);
    }

    return sendJson(res, 400, { error: "Unknown auth action." }, req);
  } catch (err) {
    console.error("Auth API error:", err);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
