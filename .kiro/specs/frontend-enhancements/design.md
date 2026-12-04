# Design Document

## Specification: Frontend Enhancements Workflow

## Overview

This design document translates the frontend-enhancements requirements into a technical architecture spanning five interdependent phases: Logo Ribbon Animation, Services Carousel Enhancement, Website Preservation, Authentication UI Implementation, and Local Preview Verification.

The architecture employs a modular component-based design built on the existing Roshani Technologies stack (vanilla JavaScript, HTML5, CSS3, Node.js server). Key design principles include:

- **Modular Components**: Each feature (Logo Ribbon, Services Carousel, Authentication UI) is a self-contained module with minimal dependencies
- **Shared Data Layer**: A centralized data abstraction layer (`RT.DataStore`) provides consistent access to logos, services, users, and state
- **State Management**: LocalStorage for client-side caching; server-side session management for user authentication
- **Progressive Enhancement**: Graceful fallbacks for browsers without CSS animation support or JavaScript disabled
- **Accessibility First**: WCAG 2.1 AA compliance built into component design from the start

---

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend Layer (Browser)                  │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐ │
│  │  Logo Ribbon   │  │   Services     │  │ Authentication │ │
│  │  Component     │  │   Carousel     │  │      UI        │ │
│  └────────────────┘  └────────────────┘  └────────────────┘ │
│          │                   │                     │          │
│          └───────────────────┼─────────────────────┘          │
│                              │                                 │
│                    ┌─────────▼──────────┐                     │
│                    │   Data Abstraction  │                     │
│                    │   Layer (RT.Store)  │                     │
│                    └─────────┬───────────┘                     │
│                              │                                 │
│        ┌─────────────────────┼─────────────────────┐          │
│        │                     │                     │          │
│    ┌───▼──┐          ┌──────▼─────┐        ┌─────▼───┐       │
│    │Local │          │  Session   │        │  Client │       │
│    │Store │          │  Manager   │        │  State  │       │
│    └──────┘          └────────────┘        └─────────┘       │
│                                                               │
└─────────────────────────────────────────────────────────────┘
                             │
                             │ XHR/Fetch
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                   Backend Server (Node.js)                   │
├─────────────────────────────────────────────────────────────┤
│  API Routes: /api/auth, /api/users, /api/services, etc.     │
│  Session Management, Database Access, Validation            │
└─────────────────────────────────────────────────────────────┘
```

---

## Components and Interfaces

### Component Hierarchy

```
App Root
├── Header
│   ├── Navigation Links
│   └── AuthHeader
│       ├── LoginLink (logged out)
│       └── UserMenu (logged in)
├── Main Content
│   ├── LogoRibbon
│   ├── ServicesCarousel
│   ├── AuthForms
│   │   ├── LoginForm
│   │   ├── RegisterForm
│   │   ├── ForgotPasswordForm
│   │   └── ResetPasswordForm
│   └── Other Pages
└── Footer
```

### Component Interfaces

**LogoRibbon Interface:**
```typescript
interface LogoRibbon {
  init(containerId: string): void
  render(logos: Logo[]): void
  pause(): void
  resume(): void
  handleResize(): void
  dispose(): void
}

interface Logo {
  id: string
  name: string
  logoUrl: string
  link?: string
  alt: string
  category: 'Partner' | 'Client' | 'Associate'
}
```

**ServicesCarousel Interface:**
```typescript
interface ServicesCarousel {
  init(containerId: string): void
  render(services: Service[]): void
  next(): void
  prev(): void
  goToSlide(index: number): void
  handleKeyboard(event: KeyboardEvent): void
  updateButtonStates(): void
  dispose(): void
}

interface Service {
  id: string
  title: string
  description: string
  fullDescription?: string
  tag: string
  icon?: string
  link: string
  badge?: 'Popular' | 'New'
}
```

**AuthForm Interface:**
```typescript
interface AuthForm {
  init(containerId: string): void
  render(): void
  validate(): boolean
  submit(data: FormData): Promise<void>
  displayError(message: string): void
  displaySuccess(message: string): void
  reset(): void
  dispose(): void
}
```

**DataStore Interface:**
```typescript
interface RT.DataStore {
  getLogos(): Promise<Logo[]>
  getServices(): Promise<Service[]>
  getCourses(): Promise<Course[]>
  getCurrentUser(): User | null
  setCurrentUser(user: User): void
  clearCache(key: string): void
  invalidateAll(): void
}
```

---

## Data Models

### Logo Data Model

```javascript
{
  id: "logo-org-1",                              // Unique identifier
  name: "Organization Name",                     // Display name
  logoUrl: "/assets/images/org-logo.png",       // Image URL
  link: "https://organization.com",             // Optional external link
  alt: "Organization Name Logo",                // Accessibility text
  category: "Partner" | "Client" | "Associate", // Classification
  createdAt: "2024-01-01T00:00:00Z",           // Metadata
  updatedAt: "2024-01-01T00:00:00Z"
}
```

### Service Data Model

```javascript
{
  id: "service-001",                            // Unique identifier
  title: "Software Solutions",                  // Display title
  description: "Short description",             // Brief content
  fullDescription: "Extended description",      // Full content
  tag: "Licensing & Workflows",                 // Category tag
  icon: "/assets/icons/service-icon.svg",      // Visual icon
  link: "/services/service-001",                // Link to details
  badge: "Popular" | "New" | null,             // Optional badge
  order: 1,                                     // Display order
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z"
}
```

### User Data Model

```javascript
{
  id: "usr-293778ddfc5c",                       // Unique ID
  name: "John Doe",                             // User's full name
  email: "john@example.com",                    // Email address
  passwordHash: "bcrypt_hash_...",              // Server-side only
  avatar: "/assets/avatars/user-123.jpg",      // Profile picture
  role: "user" | "faculty" | "admin",          // User role
  verified: true,                               // Email verified?
  verifyToken: "VERIFICATION_CODE",            // If not verified
  mfaEnabled: false,                            // MFA setting
  bio: "User biography",                        // Profile bio
  organization: "Company Name",                 // Organization
  status: "active" | "inactive",                // Account status
  preferences: {
    theme: "light" | "dark",                    // UI theme
    notifications: true,                        // Email notifications
    language: "en"                              // Preferred language
  },
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
  lastLogin: "2024-01-15T10:30:00Z"
}
```

### Authentication Token Model

```javascript
{
  accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  expiresIn: 900,                               // Seconds (15 minutes)
  tokenType: "Bearer"
}
```

### Form Draft Model

```javascript
{
  formId: "contact-form",                       // Form identifier
  userId: "usr-293778ddfc5c",                   // User ID (if logged in)
  timestamp: 1704067200000,                     // Creation timestamp
  data: {
    name: "John Doe",
    email: "john@example.com",
    message: "..."
  },
  expiresAt: 1704153600000                      // Auto-delete after 24 hours
}
```

### Session Model

```javascript
{
  sessionId: "session-xyz123",                  // Unique session ID
  userId: "usr-293778ddfc5c",                   // Associated user
  token: "jwt_token...",                        // Authentication token
  createdAt: 1704067200000,
  expiresAt: 1704153600000,                     // 24-hour session
  lastActivity: 1704067200000,
  ipAddress: "192.168.1.1",                     // For security audit
  userAgent: "Mozilla/5.0..."                   // Browser fingerprint
}
```

### Storage Cache Model

```javascript
{
  key: "logos:v1:a3f8e2d",                      // Versioned cache key
  data: [ /* ... */ ],                          // Cached data
  timestamp: 1704067200000,
  ttl: 604800000,                               // 7 days in milliseconds
  hash: "a3f8e2d",                              // For cache invalidation
  expiresAt: 1704672000000
}
```

---

## Phase 1: Logo Ribbon Component

### Component Architecture

**File:** `js/components/logo-ribbon.js`

**Data Source:** Fetched from `RT.DataStore.getLogos()` which retrieves from `/api/logos` or `data/db.json`. See [Logo Data Model](#logo-data-model) for structure.

**Responsibilities:**
- Render logo list in HTML markup
- Initialize CSS animation
- Handle hover pausing/resuming
- Manage responsive breakpoint changes
- Implement fallback for non-animated browsers
- Respect `prefers-reduced-motion` media query

**Key Methods:**
```javascript
LogoRibbon.init()           // Initialize component, attach listeners
LogoRibbon.render(logos)    // Render logos from data
LogoRibbon.pause()          // Pause animation on hover
LogoRibbon.resume()         // Resume animation
LogoRibbon.detectMotion()   // Check prefers-reduced-motion
LogoRibbon.handleResize()   // Adapt to viewport changes
```

### CSS Design

**Desktop (>768px):**
- Single-row horizontal layout
- Continuous scrolling animation at 60px/sec
- Logos cloned to create seamless loop
- Transform-based animation (GPU-accelerated)

**Mobile (≤768px):**
- Responsive stacking or reduced speed (30px/sec)
- Touch-friendly hover areas
- Reduced logo size for screen real estate

**Animation:**
```css
@keyframes logoScroll {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(-<width-of-one-set>px);
  }
}

.logo-ribbon-track {
  animation: logoScroll <duration>s linear infinite;
}

.logo-ribbon-track:hover {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  .logo-ribbon-track {
    animation: none;
    /* Static fallback display */
  }
}
```

### Integration Points

- **Data Layer:** `RT.DataStore.getLogos()` retrieves logo data
- **State Persistence:** Logo preferences (if user customizes display) stored in `RT.StateManager`
- **Responsive Listener:** Listens to window resize events

---

## Phase 2: Services Carousel Component

### Component Architecture

**File:** `js/components/services-carousel.js`

**Data Source:** Fetched from `RT.DataStore.getServices()` which retrieves from `/api/services` or `data/db.json`. See [Service Data Model](#service-data-model) for structure.

**Responsibilities:**
- Render service cards in carousel layout
- Handle previous/next navigation
- Manage visible cards count based on breakpoint
- Implement keyboard navigation (Arrow Keys, Tab)
- Track current carousel state
- Animate transitions smoothly
- Disable navigation buttons at boundaries (or enable wrapping)

**Key Methods:**
```javascript
ServicesCarousel.init()         // Initialize component
ServicesCarousel.render(data)   // Render service cards
ServicesCarousel.next()         // Advance carousel
ServicesCarousel.prev()         // Go back
ServicesCarousel.updateState()  // Update button states
ServicesCarousel.goToSlide(n)   // Jump to specific slide
ServicesCarousel.handleKeyboard(event)  // Keyboard support
```

### Carousel Layout Specification

**Desktop (≥1024px):** 3 cards visible, offset by 1 card per navigation

**Tablet (768px–1023px):** 2 cards visible, offset by 1 card per navigation

**Mobile (<768px):** 1 card visible, offset by 1 card per navigation

**Transition:**
```css
.services-carousel-track {
  transition: transform 400ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.services-carousel-track.transitioning {
  /* During animation */
}
```

### Navigation State Management

**State Object:**
```javascript
{
  currentIndex: 0,              // Index of first visible card
  totalCards: 12,               // Total service cards
  visibleCount: 3,              // Cards visible at breakpoint
  canGoNext: true,              // Right button enabled?
  canGoPrev: false,             // Left button enabled?
  isAnimating: false            // Prevent double-clicks
}
```

**Button States:**
- **Desktop/Tablet/Mobile:** Buttons disabled at boundaries by default
- **Optional Infinite Wrapping:** If enabled in config, loop from end to start

### Keyboard Navigation

- **Tab:** Focus carousel, left button, right button in order
- **Right Arrow Key (when carousel focused):** Next slide
- **Left Arrow Key (when carousel focused):** Previous slide
- **Enter:** Activate focused button
- **Shift+Tab:** Reverse focus order

### Integration Points

- **Data Layer:** `RT.DataStore.getServices()` retrieves service data
- **Click Handlers:** Attach to `.carousel-nav-btn` elements
- **Card Click:** Route to `/services/{id}` or show detail modal
- **Responsive Listener:** Update `visibleCount` on window resize

---

## Phase 3: Website Preservation System

### Architecture

**Core Modules:**

1. **Data Persistence Layer** (`RT.DataStore`)
   - Centralized data access for logos, services, courses, users
   - Implements caching strategy
   - Manages fetch/cache invalidation

2. **State Manager** (`RT.StateManager`)
   - Tracks user preferences (theme, language, layout)
   - Scroll position restoration
   - Form draft saving

3. **Session Manager** (`RT.SessionManager`)
   - Manages authentication tokens
   - Persistent user session
   - Automatic logout on token expiration

4. **Storage Abstraction** (`RT.StorageAdapter`)
   - Wrapper around localStorage/sessionStorage
   - Handles quota exceeded errors
   - Provides versioning for cache invalidation

### Data Persistence Strategy

**Persistent Data Categories:**

| Category | Storage | TTL | Use Case |
|----------|---------|-----|----------|
| Logos | LocalStorage | 7 days | Fast ribbon loading |
| Services | LocalStorage | 7 days | Fast carousel loading |
| Courses | LocalStorage | 7 days | Offline reference |
| User Session | SessionStorage | Until close | Auth persistence |
| User Preferences | LocalStorage | Indefinite | Theme, layout |
| Form Drafts | LocalStorage | Until save/clear | Unsaved form protection |

**Implementation:**

```javascript
RT.StorageAdapter.set(key, value, { ttl: 7 * 24 * 3600 * 1000 });
RT.StorageAdapter.get(key);
RT.StorageAdapter.remove(key);
RT.StorageAdapter.clear();
RT.StorageAdapter.isExpired(key);
```

### Scroll Position Restoration

**Strategy:**
1. Store scroll position in `sessionStorage` with page URL as key
2. On page load, check if scroll position exists for current URL
3. Restore scroll position after page content is fully rendered
4. Clear scroll position on page navigation (browser default)

**Implementation:**

```javascript
// Before navigation
window.addEventListener('beforeunload', () => {
  RT.StateManager.saveScrollPosition(window.location.pathname);
});

// After page load
window.addEventListener('load', () => {
  const scrollPos = RT.StateManager.getScrollPosition(window.location.pathname);
  if (scrollPos !== null) {
    setTimeout(() => window.scrollTo(0, scrollPos), 100);
  }
});
```

### Draft Saving Mechanism

**Form Draft Structure:**

```javascript
{
  formId: "contact-form",
  timestamp: 1704067200000,
  data: {
    name: "John Doe",
    email: "john@example.com",
    message: "..."
  },
  expiresAt: 1704153600000  // Auto-delete after 24 hours
}
```

**User Warning on Navigation:**
```javascript
window.addEventListener('beforeunload', (e) => {
  if (RT.StateManager.hasUnsavedDraft()) {
    e.preventDefault();
    e.returnValue = '';
  }
});
```

### Error Recovery

**Strategy:**
1. Log errors to server via `/api/logs`
2. Detect known bad states
3. Attempt restoration from last good state
4. Present user-friendly error message
5. Provide manual recovery options

**Implementation:**

```javascript
RT.StateManager.onError((error) => {
  RT.Logger.log(error);  // Server logging
  const lastGoodState = RT.StateManager.getLastGoodState();
  if (lastGoodState) {
    RT.StateManager.restore(lastGoodState);
  }
});
```

### Cache Versioning

**Version Key Format:** `{resource}:v{version}:{hash}`

Example: `logos:v1:a3f8e2d`

When API data changes:
- Increment version number
- Backend sends new hash
- Client compares hash, invalidates if different
- Fresh data fetched and cached

---

## Phase 4: Authentication UI Implementation

### Component Structure

**Files:**
- `js/components/login-form.js` — Login form component
- `js/components/register-form.js` — Registration form component
- `js/components/forgot-password-form.js` — Password reset request
- `js/components/reset-password-form.js` — Password reset submission
- `js/components/auth-header.js` — Navigation header auth state
- `css/auth.css` — Authentication styling

### Login Flow

**UI:**
- Email field with validation feedback (real-time)
- Password field (masked)
- "Remember me" checkbox (optional)
- "Forgot Password?" link
- Login button
- Link to registration page

**Validation Rules:**
- Email: Required, valid format (RFC 5322 simplified)
- Password: Required, minimum 8 characters

**Form Data:**
```javascript
{
  email: "user@example.com",
  password: "••••••••",
  rememberMe: false
}
```

**Submission Flow:**
```
User submits form
    ↓
Client-side validation
    ├─ Invalid → Display inline errors, prevent submission
    └─ Valid → Disable button, show loading state
    ↓
POST /api/auth/login { email, password }
    ↓
Server validates credentials
    ├─ Invalid → Return 401 with generic error message
    │            (don't reveal if email/password wrong separately)
    └─ Valid → Generate JWT token, set httpOnly cookie
    ↓
On success → Store token, redirect to /dashboard (or previous page)
On error → Display error message, re-enable form
```

**Error Messages:**
- Invalid credentials: "Email or password is incorrect. Please try again."
- Network error: "Unable to connect. Please check your connection and try again."
- Server error: "An error occurred. Please try again later."

### Registration Flow

**UI:**
- Name field (required)
- Email field (required, unique validation)
- Password field (required, minimum 8 chars, strength indicator)
- Confirm Password field (must match)
- Terms & Conditions checkbox (required)
- Register button
- Link to login page

**Form Data:**
```javascript
{
  name: "John Doe",
  email: "john@example.com",
  password: "••••••••",
  confirmPassword: "••••••••",
  agreedToTerms: true
}
```

**Validation Rules:**
- Name: Required, 2–100 characters, letters/spaces only
- Email: Required, valid format, unique (checked on blur against backend)
- Password: Required, 8+ characters, strength ≥ medium (uppercase + lowercase + number)
- Confirm Password: Required, must match password exactly
- Terms: Required checkbox

**Submission Flow:**
```
User submits form
    ↓
Client-side validation (all fields)
    ├─ Invalid → Display inline errors
    └─ Valid → Check email uniqueness with server
    ↓
POST /api/auth/register { name, email, password }
    ↓
Server validates, hashes password with bcrypt, creates user
    ├─ Email already exists → Return 409, display error
    └─ Success → Generate JWT token, set cookie, send verification email
    ↓
On success → Store token, redirect to /dashboard (or email verification page)
On error → Display error, allow form retry
```

### Forgot Password Flow

**Step 1: Request Reset**
- User enters email address
- Validation: Required, valid email format, check if email exists
- Backend sends reset link to email (valid for 1 hour)
- UI shows success message: "Check your email for reset instructions"

**Step 2: Reset Password**
- User clicks link in email → `/reset-password?token=xyz`
- UI displays password reset form (password + confirm)
- Validation: Passwords match, minimum 8 chars, strength ≥ medium
- Backend validates token (not expired, matches user)
- On success → Password updated, user redirected to login

### Authentication Header State

**Logged Out State:**
```html
<a href="/login" class="btn nav-auth">Log In</a>
```

**Logged In State:**
```html
<div class="auth-user">
  <img src="{userAvatar}" alt="{userName}" class="avatar">
  <span class="user-name">{userName}</span>
  <button class="logout-btn" onclick="RT.Auth.logout()">Log Out</button>
</div>
```

**Update Logic:**
```javascript
// After successful login
RT.Auth.setCurrentUser({ id, name, email, avatar });
RT.HeaderUI.updateAuthState('logged-in');

// After logout
RT.Auth.clearCurrentUser();
RT.HeaderUI.updateAuthState('logged-out');
```

### Form Accessibility

**WCAG 2.1 AA Requirements:**

1. **Semantic HTML**
   - Use `<form>`, `<label>`, `<input type="email">`, `<input type="password">`
   - Labels have `for` attribute matching input `id`

2. **Error Announcement**
   - Validation errors added to `aria-live="polite"` region
   - Form submission prevented, focus on first error field

3. **Keyboard Navigation**
   - Tab/Shift+Tab traverses all interactive elements
   - Buttons accessible with Enter key
   - Checkboxes with Space key

4. **Visual Indicators**
   - Required fields marked with asterisk and `aria-required="true"`
   - Error messages in red with icon (not color-only)
   - Focus outline visible (minimum 3:1 contrast ratio)

5. **Screen Reader Support**
   - Input types semantic (`email`, `password`)
   - Error messages in `aria-describedby`
   - Success/confirmation messages announced with `role="alert"`

### Token Management

**Token Storage:**
- **HttpOnly Cookie (Recommended):** Immune to XSS attacks, automatically sent with requests
- **SessionStorage (Alternative):** JavaScript-readable but cleared on tab close
- **LocalStorage (Not Recommended):** Vulnerable to XSS, persists indefinitely

**Implementation (HttpOnly Cookie):**
```javascript
// Server sets httpOnly cookie in Set-Cookie header
// JavaScript cannot read it, but browser sends it automatically

// Client-side checks:
RT.Auth.isLoggedIn()      // Check if cookie exists
RT.Auth.logout()          // Clear cookie
```

**Token Expiration:**
- Short-lived token (15 minutes)
- Refresh token for obtaining new access token (7 days)
- Automatic refresh before expiration
- Logout on refresh failure

### MFA (Multi-Factor Authentication)

**Optional MFA Flow:**

If user has MFA enabled:
```
1. User submits email + password
2. Server validates, generates OTP, sends via email/SMS
3. UI shows OTP input field
4. User enters OTP
5. Server validates OTP
6. On success → Set auth cookie, redirect to dashboard
```

**UI for MFA:**
```html
<div class="mfa-prompt">
  <p>Enter the 6-digit code sent to your email:</p>
  <input type="text" inputmode="numeric" placeholder="000000" maxlength="6" id="mfaCode">
  <button type="submit">Verify</button>
</div>
```

### Integration Points

- **Backend API:** `/api/auth/login`, `/api/auth/register`, `/api/auth/logout`, `/api/auth/forgot-password`, `/api/auth/reset-password`
- **State Manager:** Store/retrieve auth state in `RT.Auth`
- **Header Component:** Update nav based on login status
- **Route Protection:** Redirect unauthenticated users from `/dashboard`
- **Session Recovery:** Auto-restore session from cookie on page load

---

## Phase 5: Local Preview Verification

### Development Environment Setup

**Prerequisites:**
- Node.js ≥18 (from `package.json`)
- npm or yarn package manager
- Modern browser (Chrome, Firefox, Safari, Edge latest 2 versions)
- Optional: Mobile device or emulator for responsive testing

### Development Server

**Command:** `npm run dev` (or `npm start`)

**Server Responsibilities:**
1. Start HTTP server on `localhost:3000` (configurable)
2. Serve static files (HTML, CSS, JS, images)
3. Proxy API requests to backend (or use mock data)
4. Implement hot module reloading (HMR) for rapid iteration
5. Log requests and errors to console

**Configuration File:** `server.js`

**HMR Implementation:**
```javascript
// server.js adds <script> for HMR on dev
// JavaScript files trigger window.location.reload() or module refresh
// CSS files trigger <link> refresh
```

### Local Verification Checklist

**1. Console Errors & Warnings**
- Open DevTools (F12)
- Check Console tab for errors
- Expected: No errors related to Logo Ribbon, Services Carousel, Auth, Preservation
- Allowed: Third-party warnings (e.g., from Three.js)

**2. Navigation Links**
Test all routes:
- `/` (home) → renders without 404
- `/services` → renders services page
- `/blogs` → renders blogs
- `/faq` → renders FAQ
- `/contact` → renders contact form
- `/login` → renders login form
- `/register` → renders registration form
- `/dashboard` (logged in) → renders dashboard
- Other routes → custom 404 page

**3. Responsive Layout Testing**

| Breakpoint | Width | Test Actions |
|-----------|-------|--------------|
| Mobile | 320px | Logo Ribbon stacks/scrolls slowly; Carousel shows 1 card; Touch buttons work |
| Small Tablet | 768px | Responsive breakpoint respected |
| Tablet | 1024px | Carousel shows 2 cards |
| Desktop | 1920px | Carousel shows 3 cards; Logo Ribbon full speed |

**Testing Method:**
```
Chrome DevTools → Toggle Device Toolbar (Ctrl+Shift+M)
→ Select device or custom width
→ Reload page
→ Check layout and functionality
```

**4. Animation Performance**

**Logo Ribbon:**
- Open DevTools → Performance tab
- Scroll logo ribbon for 10 seconds
- Record performance
- Expected FPS: ≥55 (smooth at 60 FPS)
- Check for jank (frame drops)

**Services Carousel:**
- Click next/previous 5 times quickly
- Expected: Smooth transitions, no lag
- Transition time: ~400ms as specified

**5. Form Validation & Submission**

**Contact Form:**
- Leave fields empty → Submit → Errors displayed
- Enter valid data → Submit → Success confirmation
- Check Network tab for POST request

**Login Form:**
- Enter invalid credentials → Error message displayed
- Enter valid test credentials (from db.json) → Redirect to dashboard
- Check httpOnly cookie set in Network tab → Application → Cookies

**Registration Form:**
- Duplicate email → Error displayed
- Weak password → Strength indicator shows red
- Valid data → Success, redirect to dashboard

**6. Browser Compatibility**

Test in:
- Google Chrome (latest 2 versions)
- Mozilla Firefox (latest 2 versions)
- Apple Safari (latest 2 versions)
- Microsoft Edge (latest 2 versions)

**Check:**
- Layout renders correctly
- All buttons clickable
- Animations smooth (or graceful fallback)
- Forms functional
- No JavaScript errors

**7. Mobile Device Testing**

**Physical Device:**
- iPhone 12 Pro (Safari)
- Pixel 6 (Chrome Android)

**Or Emulator:**
- Chrome DevTools Device Emulation
- Firefox Developer Edition

**Check:**
- Tap buttons work
- Scroll smooth
- Text readable
- No horizontal overflow
- Logo Ribbon responsive

**8. Accessibility Audit**

**Using Keyboard Only:**
- Tab through all interactive elements
- Buttons and links should be focusable
- Form fields should have visible focus indicator
- No keyboard traps

**Screen Reader Testing (Optional):**
- Use NVDA (Windows) or JAWS
- Navigate login form, carousel, etc.
- Labels should announce with inputs
- Error messages should be announced

**Browser DevTools Accessibility:**
- Run Lighthouse audit (Chrome)
- Check Accessibility score
- Address warnings related to contrast, labels, etc.

### Pre-Deployment Verification Script

**File:** `scripts/pre-deploy-check.js`

**Runs:**
1. Lint check (if linter configured)
2. Test suite (if tests exist)
3. Build production bundle
4. Check bundle size
5. Verify no hardcoded secrets/credentials
6. Generate report

**Output:**
```
✓ All lints passed
✓ All tests passed (12/12)
✓ Build successful (gzipped size: 245 KB)
✓ No hardcoded secrets found
✓ Ready for deployment
```

**Command:** `npm run pre-deploy`

### Production Preview

**Command:** `npm run preview`

**Purpose:**
- Build production bundle locally
- Serve production build on `localhost:3000` (or different port)
- Verify production build is identical to dev version
- Test with minified/optimized code

**Checklist:**
- No console errors
- All features work
- Performance same as development (or faster)
- Bundle size within acceptable limits (<500 KB gzipped)

### Verification Tracking

**Checklist File:** `VERIFICATION_CHECKLIST.md` (in repo root)

**Format:**
```markdown
# Local Preview Verification Checklist

## Phase 1: Logo Ribbon
- [ ] Animation runs at 60 FPS on desktop
- [ ] Responsive on mobile (768px breakpoint)
- [ ] Hover pauses animation
- [ ] No console errors

## Phase 2: Services Carousel
- [ ] Next/Prev buttons work
- [ ] Carousel shows 3/2/1 cards at breakpoints
- [ ] Keyboard navigation works
- [ ] No console errors

## Phase 3: Website Preservation
- [ ] Session persists on page reload
- [ ] Scroll position restored
- [ ] Form drafts saved
- [ ] No console errors

## Phase 4: Authentication UI
- [ ] Login form validates
- [ ] Registration works
- [ ] Logout clears session
- [ ] No console errors

## Phase 5: Local Preview
- [ ] All above verified
- [ ] Production build generated
- [ ] No hardcoded secrets
- [ ] Ready for deployment
```

**Before Each Deployment:**
```bash
npm run dev
# Manual verification using checklist
npm run build
npm run preview
# Final verification
# If all passes → Ready to deploy
```

---

## Error Handling

### Client-Side Error Handling

**Error Categories:**

| Category | Trigger | Handling |
|----------|---------|----------|
| **Network Errors** | Failed API calls, timeout | Retry logic, user message: "Connection failed. Please try again." |
| **Validation Errors** | Invalid form input, bad data | Display inline field errors, prevent submission |
| **Authentication Errors** | Invalid credentials, token expired | Generic message: "Invalid email or password", redirect to login on token expiry |
| **Data Errors** | Missing fields, corrupted cache | Clear cache, re-fetch from server, fallback to static display |
| **Animation Errors** | Animation fails to start | Graceful fallback to static display, no console crash |
| **Storage Errors** | LocalStorage quota exceeded | Attempt to clear old data, disable cache for session, continue with fresh data |

**Global Error Handler:**
```javascript
window.addEventListener('error', (event) => {
  RT.Logger.log({
    type: 'error',
    message: event.message,
    source: event.filename,
    lineno: event.lineno,
    colno: event.colno
  });
  // Prevent crash, allow app to continue
});

window.addEventListener('unhandledrejection', (event) => {
  RT.Logger.log({
    type: 'unhandledRejection',
    reason: event.reason
  });
  event.preventDefault(); // Prevent crash
});
```

### Server-Side Error Handling

**Error Response Format:**
```json
{
  "error": true,
  "message": "User-friendly error message",
  "code": "ERROR_CODE",
  "status": 400,
  "timestamp": "2024-01-01T12:00:00Z"
}
```

**Common Status Codes:**
- **400:** Bad request (validation failed)
- **401:** Unauthorized (invalid credentials)
- **403:** Forbidden (insufficient permissions)
- **404:** Not found (resource doesn't exist)
- **409:** Conflict (email already exists)
- **500:** Server error

### Component-Level Error Recovery

**Logo Ribbon Errors:**
- Failed to load logos → Display static fallback list
- Animation error → Static display mode
- Image load error → Show alt text, skip image

**Services Carousel Errors:**
- Failed to load services → Display message: "Services unavailable. Please try again later."
- Navigation error → Disable buttons, show message
- Transition error → Reset to slide 0

**Authentication UI Errors:**
- Login failure → Display generic error, clear password field
- Registration failure → Display specific field errors
- Token refresh failure → Redirect to login with message: "Session expired. Please log in again."

### Logging & Monitoring

**Logged Events:**
- All errors (client & server)
- Authentication attempts
- Form submissions
- Failed API requests
- Performance metrics (animation FPS, load times)

**Log Endpoint:** `POST /api/logs`

**Payload:**
```json
{
  "type": "error|info|warning",
  "message": "Description",
  "context": {
    "page": "/dashboard",
    "component": "LogoRibbon",
    "timestamp": 1704067200000
  }
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Logo Ribbon Continuous Animation

*For any* set of logos in the ribbon, the animation should continuously scroll from left to right without pausing, jumping, or clipping any logos during the scroll cycle.

**Validates: Requirements 1.1, 1.5, 1.6**

### Property 2: Logo Ribbon Responsiveness

*For any* viewport width change to 768px or smaller, the logo ribbon shall adapt its display (stacking or reduced speed) while maintaining all logos visible and unclipped.

**Validates: Requirements 1.3**

### Property 3: Services Carousel Navigation State

*For any* carousel state, the left navigation button shall be disabled when at the first slide, and the right navigation button shall be disabled when at the last slide (assuming non-wrapping mode).

**Validates: Requirements 2.4, 2.5**

### Property 4: Services Carousel Visible Count

*For any* viewport width, the number of visible service cards shall match the specified breakpoint (3 cards ≥1024px, 2 cards 768–1023px, 1 card <768px).

**Validates: Requirements 2.6, 2.7, 2.8**

### Property 5: Services Carousel Smooth Transitions

*For any* navigation action (next/previous), the carousel transition shall complete within 300–500 milliseconds with no skipped frames or visual artifacts.

**Validates: Requirements 2.2, 2.3**

### Property 6: Scroll Position Preservation

*For any* user navigation to a page, if the page was previously scrolled to position P, returning to that page shall restore scroll position to P (within session).

**Validates: Requirements 3.2**

### Property 7: Authentication Token Persistence

*For any* successful login, an authentication token shall be stored securely (httpOnly cookie or session storage) and automatically sent with subsequent requests until logout or expiration.

**Validates: Requirements 4.4, 4.8**

### Property 8: Login Validation Error Messages

*For any* login form submission with invalid email or password, the system shall display a generic error message that does not reveal whether the email exists or the password is incorrect.

**Validates: Requirements 4.3**

### Property 9: Registration Email Uniqueness

*For any* registration attempt with an email already in the system, the registration shall be rejected with a clear error message, and no duplicate user account created.

**Validates: Requirements 4.7**

### Property 10: Authentication Header State Consistency

*For any* user session state (logged in or logged out), the navigation header shall display either a login link or the user's name/avatar, but never both simultaneously.

**Validates: Requirements 4.13, 4.14**

### Property 11: Form Keyboard Navigation

*For any* authentication form (login, registration, reset), all interactive elements (inputs, buttons, checkboxes) shall be reachable and operable via Tab/Shift+Tab keyboard navigation without traps.

**Validates: Requirements 4.11**

### Property 12: Browser Console Cleanliness

*For any* user navigation through all website pages (home, services, blogs, faq, contact, login, dashboard) during local development, no console errors or warnings related to Logo Ribbon, Services Carousel, Authentication UI, or Website Preservation shall appear.

**Validates: Requirements 5.3**

### Property 13: Responsive Layout Consistency

*For any* viewport width from 320px to 1920px, the Logo Ribbon and Services Carousel shall adapt correctly to the appropriate breakpoint, with no overflow, horizontal scrolling, or layout shifts.

**Validates: Requirements 5.5**

### Property 14: Animation Frame Rate

*For any* interaction with the Logo Ribbon or Services Carousel animations, the frame rate shall maintain ≥55 FPS (smooth at 60 FPS), with no visible stuttering or lag.

**Validates: Requirements 5.6, 5.7**

### Property 15: Cross-Browser Feature Parity

*For any* browser in the supported list (Chrome, Firefox, Safari, Edge latest 2 versions), all frontend enhancement features shall function identically with no missing features or visual inconsistencies.

**Validates: Requirements 5.10**

---

## Implementation Strategy

### Phase Execution Order

1. **Logo Ribbon** (Phase 1): Implement data structure, rendering, animation, responsiveness
2. **Services Carousel** (Phase 2): Build carousel logic, navigation, responsive cards
3. **Website Preservation** (Phase 3): Establish data layer, caching, session management
4. **Authentication UI** (Phase 4): Create login/register/reset forms, integrate with backend
5. **Local Preview Verification** (Phase 5): Set up dev server, verification checklist, pre-deploy script

### Dependencies Between Phases

```
Phase 3 (Preservation) ← Provides data layer for Phases 1, 2, 4
Phase 1 (Logo Ribbon) ← No dependencies
Phase 2 (Carousel) ← Depends on Phase 3 (data layer)
Phase 4 (Auth UI) ← Depends on Phase 3 (session management)
Phase 5 (Verification) ← Verifies Phases 1–4
```

**Recommended Sequence:**
1. Phase 3 first (establish shared data layer)
2. Phases 1 & 2 in parallel (independent components using shared layer)
3. Phase 4 (authentication, uses session management from Phase 3)
4. Phase 5 (verification of all prior phases)

### File Structure

```
roshani/
├── js/
│   ├── components/
│   │   ├── logo-ribbon.js
│   │   ├── services-carousel.js
│   │   ├── login-form.js
│   │   ├── register-form.js
│   │   ├── auth-header.js
│   │   └── forgot-password-form.js
│   ├── core/
│   │   ├── data-store.js (RT.DataStore)
│   │   ├── state-manager.js (RT.StateManager)
│   │   ├── session-manager.js (RT.SessionManager)
│   │   ├── storage-adapter.js (RT.StorageAdapter)
│   │   └── auth.js (RT.Auth)
│   ├── data.js (existing, extended)
│   ├── main.js (existing)
│   └── ...
├── css/
│   ├── components/
│   │   ├── logo-ribbon.css
│   │   └── services-carousel.css
│   ├── auth.css (existing, extended)
│   └── ...
├── api/
│   ├── auth.js (existing)
│   ├── logos.js (new)
│   ├── services.js (new)
│   └── ...
├── scripts/
│   ├── pre-deploy-check.js (new)
│   └── build.js (existing)
├── data/
│   └── db.json (existing, extended)
├── server.js (existing, enhanced)
├── package.json (existing)
├── VERIFICATION_CHECKLIST.md (new)
└── ...
```

---

## Testing Strategy

### Unit Tests (Example Structure)

**Test: Logo Ribbon Cloning**
```javascript
describe('LogoRibbon', () => {
  it('should clone logos for seamless loop', () => {
    const logos = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const result = LogoRibbon.prepareLogosForAnimation(logos);
    // Expected: 6 items (original + clones)
    expect(result.length).toBe(6);
  });
});
```

**Test: Services Carousel Button State**
```javascript
it('should disable right button at last slide', () => {
  const carousel = new ServicesCarousel({ 
    services: Array(6).fill({}), 
    visibleCount: 3 
  });
  carousel.goToSlide(1); // Last slide group
  expect(carousel.state.canGoNext).toBe(false);
});
```

**Test: Session Persistence**
```javascript
it('should restore session from httpOnly cookie', () => {
  document.cookie = 'authToken=abc123; HttpOnly';
  RT.Auth.restoreSession();
  expect(RT.Auth.isLoggedIn()).toBe(true);
});
```

### Integration Tests

**Test: Login → Dashboard Flow**
```javascript
describe('Authentication Flow', () => {
  it('should complete login and redirect to dashboard', async () => {
    // Navigate to login
    // Fill form
    // Submit
    // Verify redirect to /dashboard
    // Verify auth header shows user name
  });
});
```

**Test: Carousel Responsive Breakpoint**
```javascript
it('should show 3 cards on desktop, 2 on tablet, 1 on mobile', () => {
  // Set viewport to 1024px → expect 3 cards
  // Set viewport to 800px → expect 2 cards
  // Set viewport to 400px → expect 1 card
});
```

### Manual Verification

Performed as part of Phase 5 (Local Preview Verification) using the checklist provided above.

---

## Browser Fallbacks

### CSS Animation Fallback

**For browsers without CSS animation support:**
```css
.logo-ribbon-track {
  display: grid;
  grid-auto-flow: column;
  gap: 1rem;
  /* Static layout, no animation */
}
```

### JavaScript Fallback

**If JavaScript disabled:**
- Logo Ribbon displays static grid of logos
- Carousel displays single card with links to services
- Forms degrade to native HTML form submission
- No smooth transitions or dynamic effects

---

## Security Considerations

1. **Authentication Tokens:** Stored in httpOnly, Secure, SameSite=Strict cookies
2. **Password Hashing:** Server-side only, bcrypt or Argon2
3. **Input Validation:** Client-side for UX; server-side for security
4. **CSRF Protection:** Use SameSite cookie attribute, CSRF tokens in forms
5. **XSS Prevention:** Sanitize user input, use `textContent` instead of `innerHTML`
6. **HTTPS Only:** All authentication endpoints require HTTPS
7. **Sensitive Data:** Never store passwords, payment info, or secrets in localStorage

---

## Performance Optimization

1. **Lazy Loading:** Load components only when needed
2. **CSS Animations:** Use `transform` and `opacity` for GPU acceleration
3. **Debouncing:** Resize and scroll events debounced to 100ms
4. **Caching:** Logos/services cached with 7-day TTL
5. **Bundle Size:** Tree-shake unused code, minify JS/CSS
6. **HTTP/2:** Server supports for multiplexing
7. **Compression:** gzip compression for all responses

---

## Accessibility Enhancements

1. **Color Contrast:** All text ≥4.5:1 contrast ratio (WCAG AA)
2. **Focus Indicators:** Visible outline (minimum 3px, high contrast)
3. **Reduced Motion:** Respect `prefers-reduced-motion` media query
4. **Semantic HTML:** Proper heading hierarchy, `<form>`, `<label>`, etc.
5. **ARIA Labels:** Buttons, icons, error messages properly announced
6. **Keyboard Navigation:** All interactive elements reachable via Tab
7. **Screen Reader:** Form labels, error messages, success confirmations announced

---

## Monitoring & Logging

**Errors Logged:**
- JavaScript exceptions (try-catch, unhandledrejection)
- Failed API requests
- Animation frame rate drops
- Form validation failures
- Session expiration

**Log Endpoint:** `POST /api/logs` (backend receives and stores logs)

**Metrics Tracked:**
- Page load time
- Animation frame rate
- Form submission rate
- Authentication success/failure rate
- Session duration

---

## Future Enhancements

1. **Infinite Carousel Wrapping:** Optional mode for seamless looping
2. **Service Filtering:** Filter carousel by category or tag
3. **User Preferences UI:** UI to customize animation speed, color theme
4. **Social Sharing:** Share services/blogs to social media
5. **Internationalization:** Multi-language support
6. **PWA:** Offline support with service workers
7. **Analytics Integration:** Track user behavior and feature usage

