const crypto = require("crypto");
const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  getSessionUser,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  readBody,
  sendJson,
} = require("./_lib/auth");
const { createOtp, verifyOtp, getOtpTtlSeconds } = require("./_lib/otp");
const { sendOtpEmail } = require("./_lib/mailer");

function maskEmail(email) {
  const [local, domain] = String(email || "").split("@");
  if (!domain) return email;
  const visible = local.length > 2 ? local[0] + "***" + local[local.length - 1] : local[0] + "***";
  return `${visible}@${domain}`;
}

const ALLOWED_SIGNUP_ROLES = new Set(["student", "faculty", "trainer", "guest"]);

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();

    if (req.method === "GET") {
      const url = new URL(req.url || "/", "http://localhost");
      const provider = url.searchParams.get("provider");
      const code = url.searchParams.get("code");
      const oauth = {
        google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
        apple: Boolean(process.env.APPLE_CLIENT_ID),
      };

      if (provider === "google") {
        if (!oauth.google) {
          return sendJson(res, 501, {
            error: "Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.",
          });
        }
        const proto = (req.headers["x-forwarded-proto"] || "http").split(",")[0];
        const host = req.headers.host || "localhost:4000";
        const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${proto}://${host}/api/auth/google/callback`;

        if (!code) {
          const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
          authUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID);
          authUrl.searchParams.set("redirect_uri", redirectUri);
          authUrl.searchParams.set("response_type", "code");
          authUrl.searchParams.set("scope", "openid email profile");
          authUrl.searchParams.set("prompt", "select_account");
          res.statusCode = 302;
          res.setHeader("Location", authUrl.toString());
          return res.end();
        }

        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            redirect_uri: redirectUri,
            grant_type: "authorization_code",
          }),
        });
        const tokenData = await tokenRes.json();
        if (!tokenRes.ok || !tokenData.access_token) {
          res.statusCode = 302;
          res.setHeader("Location", "/login?oauth_error=google_token_failed");
          return res.end();
        }

        const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const profile = await profileRes.json();
        const email = String(profile.email || "").trim().toLowerCase();
        if (!email) {
          res.statusCode = 302;
          res.setHeader("Location", "/login?oauth_error=google_no_email");
          return res.end();
        }

        let user = db.users.find((u) => u.email === email);
        if (!user) {
          user = {
            id: "usr-" + crypto.randomBytes(6).toString("hex"),
            name: String(profile.name || email.split("@")[0]),
            email,
            role: "student",
            verified: true,
            oauthProvider: "google",
            bio: "",
            phone: "",
            organization: "",
            status: "active",
            createdAt: new Date().toISOString(),
          };
          db.users.push(user);
          addActivity(db, user, "Account created", "Registered via Google OAuth");
        } else {
          user.verified = true;
          addActivity(db, user, "Signed in (pending OTP)", "Google OAuth passed, awaiting 2FA");
        }

        // Issue a short-lived pending token (not a full session) so the OTP
        // screen can identify the user without granting dashboard access yet.
        const pendingToken = signToken({ uid: user.id, role: user.role, pending2fa: true }, 10 * 60);

        // Generate and email OTP
        const otpResult = createOtp(db, email, "login");
        await saveDb(db);

        if (otpResult.rateLimited) {
          res.statusCode = 302;
          res.setHeader("Location", `/login?otp_error=rate_limited&retry=${otpResult.retryAfterSeconds}`);
          return res.end();
        }

        // Send OTP email (non-blocking on failure — dev fallback logs to console)
        try {
          await sendOtpEmail(email, user.name, otpResult.otp);
        } catch (mailErr) {
          console.error("OTP email send error:", mailErr.message);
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
          });
        }
        const proto = (req.headers["x-forwarded-proto"] || "http").split(",")[0];
        const host = req.headers.host || "localhost:4000";
        const redirectUri = `${proto}://${host}/api/auth?provider=apple`;
        const appleUrl = new URL("https://appleid.apple.com/auth/authorize");
        appleUrl.searchParams.set("client_id", process.env.APPLE_CLIENT_ID);
        appleUrl.searchParams.set("redirect_uri", redirectUri);
        appleUrl.searchParams.set("response_type", "code id_token");
        appleUrl.searchParams.set("scope", "name email");
        appleUrl.searchParams.set("response_mode", "form_post");
        res.statusCode = 302;
        res.setHeader("Location", appleUrl.toString());
        return res.end();
      }

      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 200, { authenticated: false, user: null, oauth });
      return sendJson(res, 200, { authenticated: true, user: sanitizeUser(user), oauth });
    }

    if (req.method !== "POST") {
      return sendJson(res, 405, { error: "Method not allowed" });
    }

    const body = await readBody(req);
    const action = String(body.action || "").trim();

    if (action === "logout") {
      clearSessionCookie(res);
      return sendJson(res, 200, { ok: true });
    }

    if (action === "signup") {
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const confirmPassword = String(body.confirmPassword || "");
      const requestedRole = String(body.role || "student").trim().toLowerCase();
      const agreed = Boolean(body.agreed);

      if (name.length < 2) return sendJson(res, 400, { error: "Please enter your full name." });
      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Please enter a valid email address." });
      if (password.length < 6) return sendJson(res, 400, { error: "Password must be at least 6 characters." });
      if (password !== confirmPassword) return sendJson(res, 400, { error: "Passwords do not match." });
      if (!agreed) return sendJson(res, 400, { error: "Please agree to the terms and privacy policy." });

      if (db.users.some((u) => u.email === email)) {
        return sendJson(res, 409, { error: "An account with this email already exists. Please log in." });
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
        salt,
        passwordHash: hash,
        bio: "",
        phone: "",
        organization: "",
        status: "active",
        createdAt: now,
      };

      db.users.push(newUser);
      addNotification(
        db,
        newUser.id,
        "Verify your email",
        `Your verification code is ${verifyToken}. Verify your account to unlock article submissions.`
      );
      addActivity(db, newUser, "Account created", `Registered as ${role}`);
      await saveDb(db);

      const token = signToken({ uid: newUser.id, role: newUser.role }, 60 * 60 * 24 * 7);
      setSessionCookie(res, token, true);

      return sendJson(res, 201, {
        user: sanitizeUser(newUser),
        verificationCode: verifyToken,
        message: "Account created. Please verify your email using the code provided.",
      });
    }

    if (action === "login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const remember = Boolean(body.remember);

      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Please enter a valid email address." });
      if (!password) return sendJson(res, 400, { error: "Please enter your password." });

      const user = db.users.find((u) => u.email === email);
      if (!user) {
        return sendJson(res, 401, {
          error: "No account found for this email. Click Sign Up below to create one, or use a Demo account.",
        });
      }
      if (!verifyPassword(password, user.salt, user.passwordHash)) {
        return sendJson(res, 401, { error: "Incorrect password. Please try again." });
      }
      if (user.status === "suspended") {
        return sendJson(res, 403, { error: "This account has been suspended. Contact an administrator." });
      }

      const smtpConfigured = Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
      if (!smtpConfigured) {
        const sessionToken = signToken(
          { uid: user.id, role: user.role },
          remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24
        );
        setSessionCookie(res, sessionToken, remember);
        addActivity(db, user, "Signed in", `Logged in as ${user.role}`);
        await saveDb(db);
        return sendJson(res, 200, {
          user: sanitizeUser(user),
          message: "Signed in successfully.",
        });
      }

      // Generate pending token — not a full session, only valid for OTP completion
      const pendingToken = signToken({ uid: user.id, role: user.role, pending2fa: true, remember }, 10 * 60);

      // Generate OTP
      const otpResult = createOtp(db, email, "login");
      if (otpResult.rateLimited) {
        return sendJson(res, 429, {
          error: `Too many verification requests. Please wait ${otpResult.retryAfterSeconds} seconds before trying again.`,
        });
      }

      addActivity(db, user, "Login attempt (pending OTP)", `Password verified, OTP sent to ${maskEmail(email)}`);
      await saveDb(db);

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
      });
    }

    if (action === "verify-otp") {
      const pendingToken = String(body.pendingToken || "").trim();
      const otpCode = String(body.otp || body.code || "").trim();

      if (!pendingToken) return sendJson(res, 400, { error: "Session expired. Please sign in again." });
      if (!/^\d{6}$/.test(otpCode)) return sendJson(res, 400, { error: "Please enter a valid 6-digit code." });

      // Validate the pending token
      const payload = verifyToken(pendingToken);
      if (!payload || !payload.uid || !payload.pending2fa) {
        return sendJson(res, 401, { error: "Session expired or invalid. Please sign in again." });
      }

      const user = db.users.find((u) => u.id === payload.uid);
      if (!user || user.status === "suspended") {
        return sendJson(res, 403, { error: "Account not found or suspended." });
      }

      const result = verifyOtp(db, user.email, "login", otpCode);
      if (!result.ok) {
        await saveDb(db); // persist updated failedAttempts
        return sendJson(res, result.code === "locked" || result.code === "expired" ? 429 : 400, {
          error: result.error,
          code: result.code,
        });
      }

      // OTP passed — issue the real session
      const remember = Boolean(payload.remember);
      const sessionToken = signToken(
        { uid: user.id, role: user.role },
        remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24
      );
      setSessionCookie(res, sessionToken, remember);

      addActivity(db, user, "Signed in", `2FA verified, logged in as ${user.role}`);
      await saveDb(db);

      return sendJson(res, 200, {
        user: sanitizeUser(user),
        message: "Verification successful. Welcome!",
      });
    }

    if (action === "resend-otp") {
      const pendingToken = String(body.pendingToken || "").trim();
      if (!pendingToken) return sendJson(res, 400, { error: "Session expired. Please sign in again." });

      const payload = verifyToken(pendingToken);
      if (!payload || !payload.uid || !payload.pending2fa) {
        return sendJson(res, 401, { error: "Session expired. Please sign in again." });
      }

      const user = db.users.find((u) => u.id === payload.uid);
      if (!user) return sendJson(res, 404, { error: "Account not found." });

      const otpResult = createOtp(db, user.email, "login");
      if (otpResult.rateLimited) {
        return sendJson(res, 429, {
          error: `Too many requests. Please wait ${otpResult.retryAfterSeconds} seconds before resending.`,
          retryAfterSeconds: otpResult.retryAfterSeconds,
        });
      }

      await saveDb(db);

      try {
        await sendOtpEmail(user.email, user.name, otpResult.otp);
      } catch (mailErr) {
        console.error("OTP resend email error:", mailErr.message);
      }

      return sendJson(res, 200, {
        message: "A new verification code has been sent.",
        ttlSeconds: 300,
      });
    }


    if (action === "verify-email") {
      const sessionUser = getSessionUser(req, db);
      const email = String(body.email || (sessionUser && sessionUser.email) || "").trim().toLowerCase();
      const code = String(body.code || "").trim().toUpperCase();

      const user = db.users.find((u) => u.email === email);
      if (!user) return sendJson(res, 404, { error: "Account not found." });
      if (user.verified) return sendJson(res, 200, { user: sanitizeUser(user), message: "Email is already verified." });
      if (!code || user.verifyToken !== code) {
        return sendJson(res, 400, { error: "Invalid verification code." });
      }

      user.verified = true;
      delete user.verifyToken;
      addNotification(db, user.id, "Email verified", "Your email address is now verified.");
      addActivity(db, user, "Email verified", "Completed email verification");
      await saveDb(db);

      return sendJson(res, 200, {
        user: sanitizeUser(user),
        message: "Email verified successfully.",
      });
    }

    if (action === "resend-verification") {
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required." });
      if (user.verified) return sendJson(res, 200, { message: "Email is already verified." });

      const newVerifyToken = crypto.randomBytes(3).toString("hex").toUpperCase();
      user.verifyToken = newVerifyToken;
      addNotification(db, user.id, "New verification code", `Your new verification code is ${newVerifyToken}.`);
      await saveDb(db);

      return sendJson(res, 200, {
        verificationCode: newVerifyToken,
        message: "A new verification code has been generated.",
      });
    }

    if (action === "forgot-password") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Enter a valid email address." });

      const user = db.users.find((u) => u.email === email);
      if (!user) {
        return sendJson(res, 200, {
          message: "If an account exists for this email, a password reset code has been generated.",
        });
      }

      const resetToken = crypto.randomBytes(3).toString("hex").toUpperCase();
      user.resetToken = resetToken;
      user.resetExpires = Date.now() + 15 * 60 * 1000;
      await saveDb(db);

      return sendJson(res, 200, {
        resetCode: resetToken,
        message: "Password reset code generated (valid for 15 minutes).",
      });
    }

    if (action === "reset-password") {
      const email = String(body.email || "").trim().toLowerCase();
      const code = String(body.code || "").trim().toUpperCase();
      const newPassword = String(body.newPassword || "");

      if (!/^\S+@\S+\.\S+$/.test(email)) return sendJson(res, 400, { error: "Enter a valid email address." });
      if (newPassword.length < 6) return sendJson(res, 400, { error: "New password must be at least 6 characters." });

      const user = db.users.find((u) => u.email === email);
      if (!user || !user.resetToken || user.resetToken !== code || Date.now() > (user.resetExpires || 0)) {
        return sendJson(res, 400, { error: "Invalid or expired reset code." });
      }

      const { salt, hash } = hashPassword(newPassword);
      user.salt = salt;
      user.passwordHash = hash;
      delete user.resetToken;
      delete user.resetExpires;
      addActivity(db, user, "Password reset", "Reset account password");
      await saveDb(db);

      return sendJson(res, 200, { message: "Password updated. You can now log in." });
    }

    return sendJson(res, 400, { error: "Unknown auth action." });
  } catch (err) {
    console.error("Auth API error:", err);
    return sendJson(res, 500, { error: "Internal server error." });
  }
};
