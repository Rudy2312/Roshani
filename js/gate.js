/**
 * Roshani Technologies – Split-Screen Auth Page (Uiverse Card + Real Session & OAuth)
 */

(function (RT) {
  "use strict";

  const { $, escapeHtml } = RT;

  let gateEl = null;
  let currentView = "login"; // login | signup | forgot | reset | verify | otp
  let pendingVerifyEmail = "";
  let signupDraft = { name: "", email: "", role: "student" };
  let pendingToken = "";      // short-lived token for OTP step
  let maskedEmail = "";       // e.g. "j***n@gmail.com"
  let otpTtlSeconds = 900;    // 15-minute countdown seed (matches Supabase OTP expiry)
  let infoBanner = "";
  let initialError = "";
  let oauthConfig = { google: false, apple: false };
  let oauthConfigLoaded = false;
  let authInitHandledQuery = false;
  let isSubmitting = false;
  let otpCountdownTimer = null;

  const ICON_EMAIL = `<svg width="18" height="18" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="16" cy="16" r="4"/><path d="M20 16v1.5a2.5 2.5 0 0 0 5 0V16a9 9 0 1 0-3.5 7.1"/></svg>`;
  const ICON_LOCK = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
  const ICON_USER = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
  const ICON_GOOGLE = `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>`;
  const ICON_APPLE = `<svg width="18" height="18" viewBox="0 0 24 24" fill="#292722" aria-hidden="true"><path d="M16.36 12.82c-.02-2.22 1.81-3.29 1.89-3.34-1.03-1.51-2.64-1.72-3.21-1.74-1.37-.14-2.67.81-3.36.81-.7 0-1.77-.79-2.91-.77-1.5.02-2.88.87-3.65 2.21-1.56 2.7-.4 6.7 1.12 8.89.74 1.07 1.63 2.27 2.79 2.23 1.12-.04 1.54-.72 2.9-.72 1.35 0 1.73.72 2.91.7 1.2-.02 1.96-1.09 2.7-2.16.85-1.24 1.2-2.44 1.22-2.5-.03-.01-2.37-.91-2.4-3.61zM14.16 6.32c.62-.75 1.04-1.8.92-2.84-.89.04-1.97.59-2.61 1.34-.57.66-1.07 1.72-.94 2.74.99.08 2.01-.49 2.63-1.24z"/></svg>`;

  function getDashboardUrl(user) {
    const role = String((user && user.role) || "student").toLowerCase();
    if (role === "admin") return "/dashboard/admin/";
    if (role === "faculty" || role === "trainer") return "/dashboard/faculty/";
    return "/dashboard/student/";
  }

  function redirectToDashboard(user) {
    window.location.href = getDashboardUrl(user);
  }

  function updateNavAuthUI() {
    const actions = $("#navActions");
    const mobLinks = $("#lk");
    const user = RT.currentUser;
    const dashHref = getDashboardUrl(user);

    // Order: Home | Services | Blogs | FAQ | Let's Talk | Log In (or Dashboard | Log Out)
    if (actions) {
      if (user) {
        actions.innerHTML = `
          <a class="btn p" href="/contact" data-route="/contact">Let’s Talk</a>
          <a class="btn nav-auth" href="${dashHref}" id="navDash">Dashboard</a>
          <button class="btn nav-auth" id="navLogout" type="button">Log Out</button>
        `;
      } else {
        actions.innerHTML = `
          <a class="btn p" href="/contact" data-route="/contact">Let’s Talk</a>
          <a class="btn nav-auth" href="/login" data-route="/login" id="navLogin">Log In</a>
        `;
      }
    }

    if (mobLinks) {
      const oldMob = mobLinks.querySelector(".mob-auth");
      if (oldMob) oldMob.remove();
      const mob = document.createElement("div");
      mob.className = "mob-auth";
      if (user) {
        mob.innerHTML = `
          <a class="btn p" href="/contact" data-route="/contact">Let’s Talk</a>
          <a class="btn nav-auth" href="${dashHref}">Dashboard (${escapeHtml(user.name.split(" ")[0])})</a>
          <button class="btn nav-auth" type="button" id="mobLogout">Log Out</button>
        `;
      } else {
        mob.innerHTML = `
          <a class="btn p" href="/contact" data-route="/contact">Let’s Talk</a>
          <a class="btn nav-auth" href="/login" data-route="/login">Log In</a>
        `;
      }
      mobLinks.appendChild(mob);
    }

    const lo1 = $("#navLogout");
    const lo2 = $("#mobLogout");
    [lo1, lo2].forEach((btn) => {
      if (btn) btn.onclick = logoutUser;
    });

    if (RT.enhanceSpecularButton) {
      const specularCfg = {
        size: "lg",
        radius: 18,
        tint: "#FFFDF7",
        tintOpacity: 0.08,
        textColor: "#FFFDF7",
        lineColor: "#F6F0E4",
        baseColor: "#244C3A",
        intensity: 1,
        idleIntensity: 0.35,
        shineSize: 10,
        shineFade: 34,
        thickness: 1.2,
        glow: 0.7,
        followMouse: true,
        proximity: 250,
      };
      const navLogin = $("#navLogin");
      if (navLogin) RT.enhanceSpecularButton(navLogin, specularCfg);
      const mobLogin = mobLinks ? mobLinks.querySelector('[data-route="/login"]') : null;
      if (mobLogin) RT.enhanceSpecularButton(mobLogin, specularCfg);
    }
  }

  async function logoutUser() {
    try {
      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch {
      // Ignore network errors
    }
    RT.currentUser = null;
    updateNavAuthUI();
    if (RT.navigate) RT.navigate("/");
    else openAuthScreen("login", "You have been signed out.");
  }

  function closeGate(navigateHome) {
    authInitHandledQuery = false;
    if (otpCountdownTimer) {
      clearInterval(otpCountdownTimer);
      otpCountdownTimer = null;
    }
    if (!gateEl) return;
    gateEl.classList.add("out");
    document.body.classList.remove("gate-on");
    if (RT.wakeToolsShowcase) RT.wakeToolsShowcase();
    setTimeout(() => {
      if (gateEl) gateEl.classList.remove("open", "out");
      if (navigateHome && RT.navigate) RT.navigate("/");
    }, 450);
  }

  function ensureGateElement() {
    if (gateEl) return gateEl;
    gateEl = document.createElement("div");
    gateEl.id = "gate";
    gateEl.className = "auth-screen";
    gateEl.setAttribute("role", "dialog");
    gateEl.setAttribute("aria-modal", "true");
    gateEl.setAttribute("aria-label", "Roshani Technologies Sign In");
    gateEl.innerHTML = `
      <div class="auth-left">
        <p class="auth-left-eyebrow">Roshani Technologies Pvt. Ltd. · Vadodara</p>
        <h1>Engineering Ideas Into Reality.</h1>
        <p>Sign in to access your training dashboard, submit technical articles or manage your profile.</p>
      </div>
      <div class="auth-right">
        <div class="auth-card" id="gBox"></div>
      </div>
    `;
    document.body.appendChild(gateEl);
    return gateEl;
  }

  function renderAuthBox() {
    if (otpCountdownTimer) {
      clearInterval(otpCountdownTimer);
      otpCountdownTimer = null;
    }
    const box = $("#gBox");
    if (!box) return;

    const bannerHtml = infoBanner ? `<div class="auth-success">${escapeHtml(infoBanner)}</div>` : "";
    let bodyHtml = "";

    const topNav = `
      <div class="auth-card-top">
        <span style="font-weight:700;font-size:.9rem;color:#18382B">ROSHANI<b style="color:#C96B50">.</b>TECH</span>
        <button type="button" class="auth-back" id="gBackHome">← Back to Home</button>
      </div>
    `;

    if (currentView === "login") {
      bodyHtml = `
        ${topNav}
        <h2 class="auth-card-title">Welcome back</h2>
        <p class="auth-card-sub">Sign in to your Roshani Technologies account</p>
        ${bannerHtml}
        <form id="gf" class="auth-form" novalidate autocomplete="off">
          <div class="auth-field">
            <label class="auth-field-label" for="gLoginEmail">Email</label>
            <div class="auth-input-group">
              <span class="auth-input-icon">${ICON_EMAIL}</span>
              <input id="gLoginEmail" name="email" type="email" value="" placeholder="Enter your Email" autocomplete="off" readonly data-no-autofill="1">
            </div>
          </div>

          <div class="auth-field">
            <label class="auth-field-label" for="gLoginPw">Password</label>
            <div class="auth-input-group">
              <span class="auth-input-icon">${ICON_LOCK}</span>
              <input id="gLoginPw" name="password" type="password" value="" placeholder="Enter your Password" autocomplete="new-password" readonly data-no-autofill="1">
              <button type="button" class="auth-eye" data-eye="gLoginPw">Show</button>
            </div>
          </div>

          <div class="auth-flex-row">
            <label class="auth-remember">
              <input type="checkbox" name="remember" checked>
              Remember me
            </label>
            <button type="button" class="auth-link" data-gview="forgot">Forgot password?</button>
          </div>

          <div class="auth-error" id="gErr" role="alert"></div>
          <button class="auth-submit" type="submit">Sign In</button>
        </form>

        <div style="margin:10px 0 4px;padding:10px 12px;border-radius:10px;background:rgba(36,76,58,0.06);border:1px solid rgba(36,76,58,0.14);">
          <div style="font-size:0.75rem;font-weight:700;color:#18382B;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">Quick Demo Sign In</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
            <button type="button" class="auth-social-btn" style="height:34px;font-size:0.78rem;" data-demo-email="student@roshani.net" data-demo-pw="Student@2026">Student</button>
            <button type="button" class="auth-social-btn" style="height:34px;font-size:0.78rem;" data-demo-email="faculty@roshani.net" data-demo-pw="Faculty@2026">Faculty</button>
            <button type="button" class="auth-social-btn" style="height:34px;font-size:0.78rem;" data-demo-email="admin@roshani.net" data-demo-pw="Roshani@Admin2026">Admin</button>
          </div>
        </div>

        <p class="auth-p">Don’t have an account? <button type="button" class="auth-link" data-gview="signup">Sign Up</button></p>
        <div class="auth-divider">Or With</div>
        <div class="auth-social-row">
          <button type="button" class="auth-social-btn" data-oauth="google">${ICON_GOOGLE} Google</button>
          <button type="button" class="auth-social-btn" data-oauth="apple">${ICON_APPLE} Apple</button>
        </div>
      `;
    } else if (currentView === "signup") {
      bodyHtml = `
        ${topNav}
        <h2 class="auth-card-title">Create account</h2>
        <p class="auth-card-sub">Register as a Student, Trainer or Guest</p>
        ${bannerHtml}
        <form id="gf" class="auth-form" novalidate>
          <div class="auth-field">
            <label class="auth-field-label" for="gRegName">Full Name</label>
            <div class="auth-input-group">
              <span class="auth-input-icon">${ICON_USER}</span>
              <input id="gRegName" name="name" value="${escapeHtml(signupDraft.name)}" placeholder="Enter your full name" autocomplete="name">
            </div>
          </div>

          <div class="auth-field">
            <label class="auth-field-label" for="gRegEmail">Email</label>
            <div class="auth-input-group">
              <span class="auth-input-icon">${ICON_EMAIL}</span>
              <input id="gRegEmail" name="email" type="email" value="${escapeHtml(signupDraft.email)}" placeholder="Enter your Email" autocomplete="email">
            </div>
          </div>

          <div class="auth-field">
            <label class="auth-field-label" for="gRegRole">Account Type</label>
            <div class="auth-input-group">
              <select id="gRegRole" name="role">
                <option value="student"${signupDraft.role === "student" ? " selected" : ""}>Student</option>
                <option value="trainer"${signupDraft.role === "trainer" ? " selected" : ""}>Trainer</option>
                <option value="guest"${signupDraft.role === "guest" ? " selected" : ""}>Guest</option>
              </select>
            </div>
          </div>

          <div class="auth-field">
            <label class="auth-field-label" for="gRegPw">Password</label>
            <div class="auth-input-group">
              <span class="auth-input-icon">${ICON_LOCK}</span>
              <input id="gRegPw" name="password" type="password" placeholder="Minimum 6 characters" autocomplete="new-password">
              <button type="button" class="auth-eye" data-eye="gRegPw">Show</button>
            </div>
          </div>

          <div class="auth-field">
            <label class="auth-field-label" for="gRegPw2">Confirm Password</label>
            <div class="auth-input-group">
              <span class="auth-input-icon">${ICON_LOCK}</span>
              <input id="gRegPw2" name="confirmPassword" type="password" placeholder="Re-enter your Password" autocomplete="new-password">
              <button type="button" class="auth-eye" data-eye="gRegPw2">Show</button>
            </div>
          </div>

          <label class="auth-remember" style="align-items:flex-start">
            <input type="checkbox" name="agreed" style="margin-top:2px">
            <span>I agree to the Terms of Use and Privacy Policy.</span>
          </label>

          <div class="auth-error" id="gErr" role="alert"></div>
          <button class="auth-submit" type="submit">Create Account</button>
        </form>
        <p class="auth-p">Already have an account? <button type="button" class="auth-link" data-gview="login">Sign In</button></p>
      `;
    } else if (currentView === "forgot") {
      bodyHtml = `
        ${topNav}
        <h2 class="auth-card-title">Reset password</h2>
        <p class="auth-card-sub">Enter your email address to receive a password reset code.</p>
        ${bannerHtml}
        <form id="gf" class="auth-form" novalidate>
          <div class="auth-field">
            <label class="auth-field-label" for="gForgotEmail">Email</label>
            <div class="auth-input-group">
              <span class="auth-input-icon">${ICON_EMAIL}</span>
              <input id="gForgotEmail" name="email" type="email" placeholder="Enter your Email">
            </div>
          </div>
          <div class="auth-error" id="gErr" role="alert"></div>
          <button class="auth-submit" type="submit">Send Reset Code</button>
        </form>
        <p class="auth-p"><button type="button" class="auth-link" data-gview="login">← Back to Sign In</button></p>
      `;
    } else if (currentView === "reset") {
      bodyHtml = `
        ${topNav}
        <h2 class="auth-card-title">Set new password</h2>
        <p class="auth-card-sub">Enter the reset code and choose a new password.</p>
        ${bannerHtml}
        <form id="gf" class="auth-form" novalidate autocomplete="off">
          <div class="auth-field">
            <label class="auth-field-label" for="gResetEmail">Email</label>
            <div class="auth-input-group">
              <span class="auth-input-icon">${ICON_EMAIL}</span>
              <input id="gResetEmail" name="email" type="email" value="${escapeHtml(pendingVerifyEmail)}">
            </div>
          </div>
          <div class="auth-field">
            <label class="auth-field-label" for="gResetCode">Reset Code</label>
            <div class="auth-input-group">
              <input id="gResetCode" name="code" placeholder="6-digit code" autocomplete="one-time-code">
            </div>
          </div>
          <div class="auth-field">
            <label class="auth-field-label" for="gResetPw">New Password</label>
            <div class="auth-input-group">
              <span class="auth-input-icon">${ICON_LOCK}</span>
              <input id="gResetPw" name="newPassword" type="password" value="" placeholder="Minimum 6 characters" autocomplete="new-password" readonly data-no-autofill="1">
              <button type="button" class="auth-eye" data-eye="gResetPw">Show</button>
            </div>
          </div>
          <div class="auth-error" id="gErr" role="alert"></div>
          <button class="auth-submit" type="submit">Update Password</button>
        </form>
        <p class="auth-p"><button type="button" class="auth-link" data-gview="login">← Back to Sign In</button></p>
      `;
    } else if (currentView === "verify") {
      bodyHtml = `
        ${topNav}
        <h2 class="auth-card-title">Verify your email</h2>
        <p class="auth-card-sub">Click the <strong>Verify My Email</strong> link we sent${pendingVerifyEmail ? ` to <strong>${escapeHtml(pendingVerifyEmail)}</strong>` : ""} to activate your account.</p>
        ${bannerHtml}
        <form id="gf" class="auth-form" novalidate>
          <div class="auth-field">
            <label class="auth-field-label" for="gVerifyEmailInput">Email Address</label>
            <div class="auth-input-group">
              <span class="auth-input-icon">${ICON_EMAIL}</span>
              <input id="gVerifyEmailInput" name="email" type="email" value="${escapeHtml(pendingVerifyEmail)}" placeholder="Enter your registered email" autocomplete="email">
            </div>
          </div>
          <div class="auth-error" id="gErr" role="alert"></div>
          <button class="auth-submit" type="submit">Resend Verification Email</button>
        </form>
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:6px;">
          <button type="button" class="auth-link" id="gCorrectEmail">Return &amp; correct email</button>
          <button type="button" class="auth-link" data-gview="login">← Back to Sign In</button>
        </div>
      `;
    } else if (currentView === "otp") {
      bodyHtml = `
        ${topNav}
        <h2 class="auth-card-title">Verify Your Login</h2>
        <p class="auth-card-sub">A verification code was sent to <strong>${escapeHtml(maskedEmail)}</strong>.</p>
        ${bannerHtml}
        <form id="gf" class="auth-form" novalidate autocomplete="off">
          <div class="auth-field">
            <label class="auth-field-label" for="gOtpInput">Verification Code</label>
            <div class="auth-input-group auth-otp-wrap">
              <input
                id="gOtpInput"
                name="otp"
                type="text"
                inputmode="numeric"
                pattern="[0-9]{6,8}"
                maxlength="8"
                placeholder="——  ——  ——"
                autocomplete="one-time-code"
                style="letter-spacing:0.3em;font-size:1.3rem;font-weight:700;text-align:center;"
              >
            </div>
          </div>
          <div class="auth-otp-timer" id="gOtpTimer">
            Code expires in <span id="gOtpCountdown">15:00</span>
          </div>
          <div class="auth-error" id="gErr" role="alert"></div>
          <button class="auth-submit" type="submit" id="gOtpVerifyBtn">Verify Code</button>
        </form>
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:4px;">
          <button type="button" class="auth-link" id="gResendOtp">Resend Code</button>
          <button type="button" class="auth-link" data-gview="login">← Change Account</button>
        </div>
      `;
    }

    box.innerHTML = bodyHtml;

    const backHome = $("#gBackHome");
    if (backHome) backHome.onclick = () => closeGate(true);

    box.querySelectorAll("[data-gview]").forEach((btn) => {
      btn.onclick = () => {
        authInitHandledQuery = false;
        infoBanner = "";
        initialError = "";
        currentView = btn.dataset.gview;
        renderAuthBox();
      };
    });

    box.querySelectorAll("[data-no-autofill]").forEach((input) => {
      input.value = "";
      const unlock = () => {
        if (input.hasAttribute("readonly")) input.removeAttribute("readonly");
      };
      input.addEventListener("pointerdown", unlock, { once: true });
      input.addEventListener("focus", unlock, { once: true });
      input.addEventListener("keydown", unlock, { once: true });
    });

    box.querySelectorAll("[data-eye]").forEach((btn) => {
      btn.onclick = () => {
        const input = document.getElementById(btn.dataset.eye);
        if (!input) return;
        const isPw = input.type === "password";
        input.type = isPw ? "text" : "password";
        btn.textContent = isPw ? "Hide" : "Show";
      };
    });

    const errEl = $("#gErr");
    if (errEl && initialError) {
      errEl.textContent = initialError;
      initialError = "";
    }
    box.querySelectorAll("[data-oauth]").forEach((btn) => {
      btn.onclick = async () => {
        if (btn.disabled) return;
        const provider = btn.dataset.oauth;
        if (errEl) errEl.textContent = "";
        const origHtml = btn.innerHTML;
        btn.disabled = true;

        if (!oauthConfigLoaded) {
          try {
            const res = await fetch("/api/auth");
            const data = await res.json();
            if (res.ok && data && data.oauth) {
              oauthConfig = data.oauth;
              oauthConfigLoaded = true;
            }
          } catch {
            // Keep existing oauthConfig
          }
        }

        if (provider === "google") {
          if (oauthConfig.google) {
            btn.textContent = "Redirecting…";
            window.location.href = "/api/auth?provider=google";
            return;
          } else if (errEl) {
            errEl.textContent =
              "Google Sign-In is not configured on this server. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel Environment Variables (or .env locally).";
          }
        } else if (provider === "apple") {
          if (oauthConfig.apple) {
            btn.textContent = "Redirecting…";
            window.location.href = "/api/auth?provider=apple";
            return;
          } else if (errEl) {
            errEl.textContent =
              "Apple Sign-In is not configured on this server. Add APPLE_CLIENT_ID in Vercel Environment Variables (or .env locally).";
          }
        }
        btn.disabled = false;
        btn.innerHTML = origHtml;
      };
    });

    const correctEmailBtn = $("#gCorrectEmail");
    if (correctEmailBtn) {
      correctEmailBtn.onclick = () => {
        authInitHandledQuery = false;
        infoBanner = "";
        initialError = "";
        if (!signupDraft.email && pendingVerifyEmail) {
          signupDraft.email = pendingVerifyEmail;
        }
        currentView = "signup";
        renderAuthBox();
      };
    }

    // OTP screen: countdown timer
    if (currentView === "otp") {
      const startCountdown = (seconds) => {
        if (otpCountdownTimer) clearInterval(otpCountdownTimer);
        const countEl = $("#gOtpCountdown");
        const timerEl = $("#gOtpTimer");
        const verifyBtn = $("#gOtpVerifyBtn");
        let remaining = seconds;
        const tick = () => {
          if (!countEl) { clearInterval(otpCountdownTimer); otpCountdownTimer = null; return; }
          const m = String(Math.floor(remaining / 60)).padStart(2, "0");
          const s = String(remaining % 60).padStart(2, "0");
          countEl.textContent = `${m}:${s}`;
          if (remaining <= 0) {
            clearInterval(otpCountdownTimer);
            otpCountdownTimer = null;
            if (timerEl) timerEl.textContent = "This code has expired. Please request a new one.";
            if (verifyBtn) {
              verifyBtn.disabled = true;
              verifyBtn.textContent = "Code Expired";
            }
          }
          remaining--;
        };
        tick();
        otpCountdownTimer = setInterval(tick, 1000);
      };
      startCountdown(otpTtlSeconds);

      // Auto-filter: digits only (6-8 digit Supabase OTP)
      const otpInput = $("#gOtpInput");
      if (otpInput) {
        otpInput.focus();
        otpInput.addEventListener("input", () => {
          otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 8);
        });
        otpInput.addEventListener("paste", (e) => {
          e.preventDefault();
          const pasted = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "").slice(0, 8);
          otpInput.value = pasted;
        });
      }

      // Resend OTP
      const resendBtn = $("#gResendOtp");
      if (resendBtn) {
        resendBtn.onclick = async () => {
          const errEl = $("#gErr");
          resendBtn.disabled = true;
          resendBtn.textContent = "Sending…";
          try {
            const res = await fetch("/api/auth", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "resend-otp", pendingToken }),
            });
            const out = await res.json();
            if (!res.ok) {
              if (errEl) errEl.textContent = out.error || "Could not resend code.";
            } else {
              if (errEl) errEl.textContent = "";
              infoBanner = out.message || "New code sent.";
              otpTtlSeconds = out.ttlSeconds || 900;
              renderAuthBox(); // re-render resets countdown
            }
          } catch {
            if (errEl) errEl.textContent = "Network error. Please try again.";
          } finally {
            resendBtn.disabled = false;
            resendBtn.textContent = "Resend Code";
          }
        };
      }
    }

    const form = $("#gf");
    if (!form) return;

    box.querySelectorAll("[data-demo-email]").forEach((btn) => {
      btn.onclick = () => {
        const emailInput = $("#gLoginEmail");
        const pwInput = $("#gLoginPw");
        if (emailInput) {
          emailInput.removeAttribute("readonly");
          emailInput.value = btn.dataset.demoEmail || "";
        }
        if (pwInput) {
          pwInput.removeAttribute("readonly");
          pwInput.value = btn.dataset.demoPw || "";
        }
        if (typeof form.requestSubmit === "function") {
          form.requestSubmit();
        } else {
          form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
        }
      };
    });

    const submitBtnEl = form.querySelector('button[type="submit"]');
    if (submitBtnEl && RT.enhanceSpecularButton) {
      RT.enhanceSpecularButton(submitBtnEl, {
        size: "lg",
        radius: 12,
        tint: "#FFFDF7",
        tintOpacity: 0.08,
        textColor: "#FFFDF7",
        lineColor: "#F6F0E4",
        baseColor: "#244C3A",
        intensity: 1,
        idleIntensity: 0.35,
        shineSize: 10,
        shineFade: 34,
        thickness: 1.2,
        glow: 0.7,
        followMouse: true,
        proximity: 250,
        fullWidth: true,
      });
    }

    form.onsubmit = async (e) => {
      e.preventDefault();
      if (isSubmitting) return;
      if (errEl) errEl.textContent = "";
      const data = Object.fromEntries(new FormData(form));
      const submitBtn = form.querySelector('button[type="submit"]');
      const submitLabelEl = submitBtn ? (submitBtn.querySelector("span") || submitBtn) : null;
      const originalSubmitText = submitLabelEl ? submitLabelEl.textContent : "";
      const loadingLabels = {
        login: "Signing in…",
        otp: "Verifying…",
        signup: "Creating account…",
        forgot: "Sending code…",
        reset: "Updating password…",
        verify: "Sending link…",
      };
      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute("aria-busy", "true");
        if (submitLabelEl && loadingLabels[currentView]) {
          submitLabelEl.textContent = loadingLabels[currentView];
        }
      }

      try {
        if (currentView === "login") {
          const res = await fetch("/api/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "login",
              email: data.email,
              password: data.password,
              remember: Boolean(data.remember),
            }),
          });
          const out = await res.json();
          if (!res.ok) {
            if (out && out.needsEmailVerification) {
              pendingVerifyEmail = out.email || (data.email || "").trim().toLowerCase();
              infoBanner = "";
              initialError = out.error || "Please verify your email address before signing in.";
              currentView = "verify";
              renderAuthBox();
              return;
            }
            throw new Error(out.error || "Sign in failed.");
          }

          if (out.otpPending) {
            // First factor passed — move to OTP screen
            pendingToken = out.pendingToken || "";
            maskedEmail = out.maskedEmail || data.email;
            otpTtlSeconds = out.ttlSeconds || 900;
            infoBanner = "";
            currentView = "otp";
            renderAuthBox();
          } else {
            RT.currentUser = out.user;
            updateNavAuthUI();
            closeGate(false);
            redirectToDashboard(out.user);
          }
        } else if (currentView === "otp") {
          const res = await fetch("/api/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "verify-otp",
              pendingToken,
              otp: data.otp,
            }),
          });
          const out = await res.json();
          if (!res.ok) throw new Error(out.error || "Verification failed.");
          RT.currentUser = out.user;
          updateNavAuthUI();
          closeGate(false);
          redirectToDashboard(out.user);
        } else if (currentView === "signup") {
          signupDraft = {
            name: (data.name || "").trim(),
            email: (data.email || "").trim().toLowerCase(),
            role: (data.role || "student").trim().toLowerCase(),
          };
          const res = await fetch("/api/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "signup",
              name: data.name,
              email: data.email,
              role: data.role,
              password: data.password,
              confirmPassword: data.confirmPassword,
              agreed: Boolean(data.agreed),
            }),
          });
          const out = await res.json();
          if (!res.ok) throw new Error(out.error || "Sign up failed.");
          pendingVerifyEmail = out.email || signupDraft.email;
          initialError = "";
          infoBanner =
            out.message ||
            "Your account registration is almost complete! We have sent a verification link to your email address. Please check your inbox and click the Verify My Email button to activate your account.";
          currentView = "verify";
          renderAuthBox();
        } else if (currentView === "forgot") {
          const res = await fetch("/api/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "forgot-password", email: data.email }),
          });
          const out = await res.json();
          if (!res.ok) throw new Error(out.error || "Could not send reset code.");
          pendingVerifyEmail = (data.email || "").trim().toLowerCase();
          infoBanner = out.message || "If an account exists for this email, a password reset code has been sent.";
          currentView = "reset";
          renderAuthBox();
        } else if (currentView === "reset") {
          const res = await fetch("/api/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "reset-password",
              email: data.email,
              code: data.code,
              newPassword: data.newPassword,
            }),
          });
          const out = await res.json();
          if (!res.ok) throw new Error(out.error || "Reset failed.");
          infoBanner = out.message;
          currentView = "login";
          renderAuthBox();
        } else if (currentView === "verify") {
          const emailToResend = (data.email || pendingVerifyEmail || "").trim().toLowerCase();
          const res = await fetch("/api/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "resend-verification",
              email: emailToResend,
            }),
          });
          const out = await res.json();
          if (!res.ok) throw new Error(out.error || "Could not resend verification email.");
          pendingVerifyEmail = emailToResend;
          if (out.alreadyVerified) {
            infoBanner = out.message || "Email is already verified! You can sign in to your Roshani Technologies account.";
            currentView = "login";
            renderAuthBox();
          } else {
            infoBanner = out.message || "A new verification link has been sent to your email address. Please check your inbox and click Verify My Email.";
            renderAuthBox();
          }
        }
      } catch (err) {
        if (errEl) errEl.textContent = err.message;
      } finally {
        isSubmitting = false;
        if (submitBtn && submitBtn.isConnected) {
          submitBtn.disabled = false;
          submitBtn.removeAttribute("aria-busy");
          if (submitLabelEl && originalSubmitText) {
            submitLabelEl.textContent = originalSubmitText;
          }
        }
      }
    };
  }

  function openAuthScreen(mode = "login", message = "") {
    ensureGateElement();
    currentView = mode;
    infoBanner = message;
    renderAuthBox();
    gateEl.classList.remove("out");
    gateEl.classList.add("open");
    document.body.classList.add("gate-on");
  }

  RT.openAuthScreen = openAuthScreen;
  RT.closeAuthScreen = () => closeGate(false);
  RT.hasInitialAuthState = () => authInitHandledQuery;
  RT.logoutUser = logoutUser;
  RT.updateNavAuthUI = updateNavAuthUI;
  RT.getDashboardUrl = getDashboardUrl;

  async function initAuthState() {
    updateNavAuthUI();

    // Handle Google OAuth / Email Confirmation Link / OTP redirects
    const params = new URLSearchParams(window.location.search);
    const rawHash = window.location.hash && window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
    const hashParams = new URLSearchParams(rawHash);

    const supaAccessToken = hashParams.get("access_token") || "";
    const supaType = (hashParams.get("type") || params.get("type") || "signup").toLowerCase();
    const supaTokenHash = params.get("token_hash") || hashParams.get("token_hash") || "";
    const localVerifyToken = params.get("verify_token") || "";
    const localVerifyEmail = params.get("email") || "";
    const isVerificationPath =
      window.location.pathname === "/auth/callback" || window.location.pathname === "/verify-email";
    const supaErrorCode = (
      hashParams.get("error_code") ||
      params.get("error_code") ||
      hashParams.get("error") ||
      params.get("error") ||
      ""
    ).toLowerCase();
    const supaErrorDesc = hashParams.get("error_description") || params.get("error_description") || "";

    if (
      (supaAccessToken && (supaType === "signup" || supaType === "email" || isVerificationPath)) ||
      (supaTokenHash && (supaType === "signup" || supaType === "email" || isVerificationPath)) ||
      localVerifyToken
    ) {
      authInitHandledQuery = true;
      history.replaceState({}, "", "/login");
      openAuthScreen("verify", "Verifying your email address…");
      try {
        const verifyRes = await fetch("/api/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "complete-email-verification",
            accessToken: supaAccessToken,
            tokenHash: supaTokenHash,
            type: supaType,
            localVerifyToken,
            email: localVerifyEmail,
          }),
        });
        const verifyOut = await verifyRes.json().catch(() => null);
        if (verifyRes.ok) {
          signupDraft = { name: "", email: "", role: "student" };
          pendingVerifyEmail = "";
          initialError = "";
          openAuthScreen(
            "login",
            (verifyOut && verifyOut.message) ||
              "Email verified successfully! You can now sign in to your Roshani Technologies account."
          );
        } else {
          infoBanner = "";
          initialError =
            (verifyOut && verifyOut.error) ||
            "This verification link is invalid, already used, or has expired. Enter your email below to request a new link.";
          openAuthScreen("verify");
        }
      } catch {
        infoBanner = "";
        initialError = "Network error while verifying your email link. Please try requesting a new verification link.";
        openAuthScreen("verify");
      }
    } else if (!params.get("oauth_error") && (supaErrorCode || supaErrorDesc || isVerificationPath)) {
      authInitHandledQuery = true;
      history.replaceState({}, "", "/login");
      infoBanner = "";
      initialError =
        supaErrorCode.includes("expired") ||
        supaErrorDesc.toLowerCase().includes("expired") ||
        supaErrorDesc.toLowerCase().includes("invalid")
          ? "This verification link has expired, is invalid, or has already been used. Enter your email below to request a new verification link."
          : "Invalid or incomplete verification link. Enter your email below to request a new verification link.";
      openAuthScreen("verify");
    }

    if (params.get("otp_pending") === "1") {
      authInitHandledQuery = true;
      pendingToken = params.get("pt") || "";
      maskedEmail = params.get("em") || "";
      otpTtlSeconds = 900;
      history.replaceState({}, "", window.location.pathname);
      openAuthScreen("otp", `A verification code has been sent to ${maskedEmail}.`);
    }

    if (params.get("otp_error")) {
      authInitHandledQuery = true;
      initialError =
        params.get("otp_error") === "rate_limited"
          ? `Too many verification requests. Please wait ${params.get("retry") || "a few"}s and try again.`
          : "Verification failed. Please try signing in again.";
      history.replaceState({}, "", window.location.pathname);
      openAuthScreen("login");
    }

    const oauthError = params.get("oauth_error");
    if (oauthError) {
      authInitHandledQuery = true;
      const oauthMessages = {
        invalid_state: "Google sign-in session expired or invalid. Please try again.",
        google_token_failed: "Could not complete Google authentication. Please try again.",
        google_no_email: "Google account did not provide an email address.",
        account_suspended: "This account has been suspended. Contact an administrator.",
        access_denied: "Google sign-in was cancelled.",
        otp_email_failed: "Unable to send verification email. Please check email settings.",
      };
      initialError = oauthMessages[oauthError] || `Google sign-in failed (${oauthError}). Please try again.`;
      history.replaceState({}, "", window.location.pathname);
      openAuthScreen("login");
    }

    try {
      const res = await fetch("/api/auth", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data && data.oauth) {
        oauthConfig = data.oauth;
        oauthConfigLoaded = true;
      }
      if (data && data.authenticated && data.user) {
        RT.currentUser = data.user;
        updateNavAuthUI();
        if (RT.onRouteRefresh) RT.onRouteRefresh();
      }
    } catch {
      // Offline fallback
    }
  }

  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted && gateEl && gateEl.classList.contains("open")) {
      renderAuthBox();
    }
  });

  initAuthState();
})(window.RT);
