# Implementation Plan: Frontend Enhancements Workflow

## Overview

This implementation plan converts the frontend-enhancements design into a series of discrete, actionable coding tasks. The plan is organized into five interconnected phases: Logo Ribbon Animation, Services Carousel Enhancement, Website Preservation, Authentication UI Implementation, and Local Preview Verification. Each task builds incrementally on previous work, with testing integrated throughout to validate functionality early.

The implementation uses vanilla JavaScript (ES6+), HTML5, and CSS3, integrating seamlessly with the existing Roshani Technologies stack. All components are modular and self-contained, sharing a common data abstraction layer for consistency.

---

## Tasks

- [x] 1. Set up project structure, shared data layer, and foundation interfaces
  - Create `js/components/` directory for modular components
  - Create `js/lib/` directory for utility libraries
  - Create `css/components/` directory for component-specific styles
  - Implement `RT.DataStore` interface with methods: `getLogos()`, `getServices()`, `getCourses()`, `getCurrentUser()`, `setCurrentUser()`, `clearCache()`
  - Implement `RT.StorageAdapter` wrapper for localStorage/sessionStorage with TTL and versioning support
  - Implement `RT.StateManager` for state tracking (preferences, scroll position, unsaved drafts)
  - Set up test framework (Jest or Vitest) if not already present
  - _Requirements: 1.8, 2.9, 3.1, 3.2, 3.3, 5.1, 5.2_

- [ ] 2. Implement Logo Ribbon Component
  - [-] 2.1 Create Logo Ribbon component file and structure
    - Create `js/components/logo-ribbon.js` with `LogoRibbon` class
    - Implement `init(containerId)`, `render(logos)`, `pause()`, `resume()`, `handleResize()`, `dispose()` methods
    - Add event listeners for hover (pause), resize (responsive breakpoint detection)
    - Implement `prefers-reduced-motion` detection for accessibility
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8_

  - [-] 2.2 Create Logo Ribbon HTML markup and styling
    - Create `css/components/logo-ribbon.css` with responsive breakpoints (768px mobile, 1024px+ desktop)
    - Implement desktop animation: single-row horizontal scroll at 60px/sec using CSS `@keyframes logoScroll`
    - Implement mobile animation: responsive stacking or reduced speed (30px/sec)
    - Add hover state to pause animation with `animation-play-state: paused`
    - Implement fallback for `prefers-reduced-motion: reduce` with static display
    - Ensure logos are GPU-accelerated with `transform: translateX()` (not `left` or `margin`)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1_

  - [-] 2.3 Wire Logo Ribbon to data layer
    - Call `RT.DataStore.getLogos()` to fetch logo data from `/api/logos` or `data/db.json`
    - Parse Logo data model: id, name, logoUrl, link, alt, category
    - Render logos dynamically without hardcoding paths or names
    - Clone logos to create seamless animation loop (2–3 sets)
    - _Requirements: 1.8, 2.1_

  - [ ]* 2.4 Write unit tests for Logo Ribbon component
    - Test `init()` creates DOM elements correctly
    - Test `render()` with mock logo data
    - Test `pause()` and `resume()` pause/resume animation
    - Test `handleResize()` switches between desktop/mobile layouts
    - Test `prefers-reduced-motion` detection
    - _Requirements: 1.1–1.8_

- [ ] 3. Implement Services Carousel Component
  - [-] 3.1 Create Services Carousel component file and structure
    - Create `js/components/services-carousel.js` with `ServicesCarousel` class
    - Implement `init(containerId)`, `render(services)`, `next()`, `prev()`, `goToSlide(n)`, `updateButtonStates()`, `handleKeyboard(event)`, `dispose()` methods
    - Manage carousel state: `currentIndex`, `totalCards`, `visibleCount`, `canGoNext`, `canGoPrev`, `isAnimating`
    - Implement boundary logic: disable prev at index 0, disable next at last visible set
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.9, 2.10, 2.11_

  - [ ] 3.2 Create Services Carousel HTML markup and styling
    - Create `css/components/services-carousel.css` with responsive breakpoints
    - Implement layout: 3 cards at 1024px+, 2 cards at 768–1023px, 1 card at <768px
    - Implement smooth transition animation: `transition: transform 400ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`
    - Create navigation buttons (prev/next) with accessible labels
    - Add focus states for keyboard navigation
    - _Requirements: 2.1, 2.6, 2.7, 2.8_

  - [~] 3.3 Wire Services Carousel to data layer
    - Call `RT.DataStore.getServices()` to fetch service data from `/api/services` or `data/db.json`
    - Parse Service data model: id, title, description, tag, icon, link, badge, order
    - Render service cards dynamically without hardcoding descriptions or titles
    - Calculate carousel offset based on `currentIndex` and `visibleCount`
    - _Requirements: 2.9, 2.10_

  - [~] 3.4 Implement keyboard navigation for Services Carousel
    - Add `handleKeyboard(event)` to listen for Arrow Left/Right, Tab, Enter keys
    - Right Arrow: Call `next()`, Left Arrow: Call `prev()`
    - Tab: Move focus through prev button → cards → next button
    - Enter: Activate focused button
    - Prevent default key behavior when carousel has focus
    - _Requirements: 2.11_

  - [ ]* 3.5 Write unit tests for Services Carousel component
    - Test `init()` creates carousel DOM correctly
    - Test `render()` with mock service data
    - Test `next()` advances carousel, `prev()` retreats
    - Test button state updates: `canGoNext`, `canGoPrev`
    - Test boundary conditions: at start/end of carousel
    - Test keyboard navigation: Arrow Keys work
    - Test responsive breakpoints: visibleCount changes at 768px and 1024px
    - _Requirements: 2.1–2.11_

- [ ] 4. Implement Website Preservation System
  - [~] 4.1 Create data persistence layer (RT.DataStore)
    - Implement `getLogos()`: Fetch from cache or `/api/logos`, store in LocalStorage with 7-day TTL
    - Implement `getServices()`: Fetch from cache or `/api/services`, store in LocalStorage with 7-day TTL
    - Implement `getCourses()`: Fetch from cache or `/api/courses`, store in LocalStorage with 7-day TTL
    - Implement `clearCache(key)`: Invalidate specific cache entry
    - Implement `invalidateAll()`: Clear all cached data
    - Use versioned cache keys: `{resource}:v{version}:{hash}` for cache busting
    - _Requirements: 3.1, 3.4, 3.6_

  - [~] 4.2 Create session management (RT.SessionManager)
    - Implement session storage in SessionStorage (or httpOnly cookies from server)
    - Store user authentication token with expiration time
    - Implement auto-refresh logic: refresh token 5 minutes before expiration
    - Implement logout: clear session on token expiration or user logout
    - On page load, restore session from storage if valid
    - _Requirements: 3.4, 3.5_

  - [~] 4.3 Create scroll position restoration
    - Implement `RT.StateManager.saveScrollPosition(pathname)`: Store `window.scrollY` with page URL key
    - Implement `RT.StateManager.getScrollPosition(pathname)`: Retrieve scroll position for current page
    - On page load: Check for saved scroll position, restore after content renders
    - On navigation: Save current position before leaving page
    - Use SessionStorage for scroll position (clear on tab close)
    - _Requirements: 3.2_

  - [~] 4.4 Create form draft saving mechanism
    - Implement `RT.StateManager.saveDraft(formId, formData)`: Store form draft with 24-hour expiration
    - Implement `RT.StateManager.getDraft(formId)`: Retrieve saved draft
    - Implement `RT.StateManager.hasUnsavedDraft()`: Check for existing unsaved draft
    - Add `beforeunload` event listener: Warn user if unsaved draft exists
    - Implement form population from draft: Auto-fill form fields from saved draft
    - _Requirements: 3.5_

  - [~] 4.5 Create storage adapter with TTL and versioning
    - Implement `RT.StorageAdapter.set(key, value, { ttl, version })`: Store with expiration metadata
    - Implement `RT.StorageAdapter.get(key)`: Retrieve value, check expiration, return null if expired
    - Implement `RT.StorageAdapter.isExpired(key)`: Check if cache entry has expired
    - Implement `RT.StorageAdapter.remove(key)`: Delete specific entry
    - Implement `RT.StorageAdapter.clear()`: Clear all storage
    - Handle quota exceeded errors gracefully with try/catch
    - _Requirements: 3.3, 3.6_

  - [ ]* 4.6 Write unit tests for Website Preservation system
    - Test `RT.DataStore` caching: data fetched once, cached on second call
    - Test TTL expiration: expired cache entries not returned
    - Test session persistence and restoration
    - Test scroll position save/restore
    - Test form draft save/load
    - Test storage adapter quota exceeded error handling
    - _Requirements: 3.1–3.6_

- [ ] 5. Implement Authentication UI
  - [~] 5.1 Create login form component
    - Create `js/components/login-form.js` with `LoginForm` class
    - Implement `init(containerId)`, `render()`, `validate()`, `submit(formData)`, `displayError()`, `displaySuccess()`, `reset()`, `dispose()` methods
    - Implement form fields: email (required, valid format), password (required, min 8 chars)
    - Implement client-side validation: Show inline error messages in real-time
    - Implement server submission: POST to `/api/auth/login` with { email, password }
    - On success: Store token, redirect to `/dashboard` or previous page
    - On error: Display generic error "Email or password is incorrect"
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [~] 5.2 Create registration form component
    - Create `js/components/register-form.js` with `RegisterForm` class
    - Implement form fields: name (required), email (required, unique), password (required, 8+ chars, strength ≥ medium), confirmPassword (must match), agreedToTerms (required checkbox)
    - Implement password strength indicator (weak/medium/strong based on uppercase/lowercase/numbers)
    - Implement email uniqueness check on blur with server call
    - Implement server submission: POST to `/api/auth/register` with { name, email, password }
    - On success: Store token, redirect to `/dashboard` or verify email page
    - On error: Display email exists or validation errors
    - _Requirements: 4.5, 4.6, 4.7, 4.8_

  - [~] 5.3 Create forgot password and reset password components
    - Create `js/components/forgot-password-form.js`: Email input, submit sends reset link
    - Create `js/components/reset-password-form.js`: Password + confirm password, submit resets password
    - Implement token validation on page load: Verify reset token from URL query param
    - On success: Show success message "Password reset successful. Redirecting to login..."
    - On error: Show error "Reset link expired or invalid. Request new link."
    - _Requirements: 4.10_

  - [~] 5.4 Create auth header component with login/logout state
    - Create `js/components/auth-header.js` with `AuthHeader` class
    - Implement logged-out state: Display "Log In" button linking to `/login`
    - Implement logged-in state: Display user avatar, name, logout button
    - Implement dynamic state updates: Listen to auth changes from `RT.Auth`
    - Implement logout button: Call `RT.Auth.logout()`, clear session, redirect to home
    - _Requirements: 4.13, 4.14_

  - [~] 5.5 Create auth form styling and accessibility
    - Create `css/components/auth-forms.css` with form styling, error/success message styles
    - Implement WCAG 2.1 AA compliance:
      - Use semantic HTML: `<form>`, `<label>`, `<input type="email">`, `<input type="password">`
      - Labels have `for` attribute matching input `id`
      - Error messages in `aria-live="polite"` region
      - Required fields marked with `*` and `aria-required="true"`
      - Focus outline visible with ≥3:1 contrast ratio
      - Error messages in red with icon (not color-only)
    - _Requirements: 4.11_

  - [~] 5.6 Create token management and session handling
    - Implement `RT.Auth.setCurrentUser(user)`: Store user object in session
    - Implement `RT.Auth.getCurrentUser()`: Return current logged-in user or null
    - Implement `RT.Auth.clearCurrentUser()`: Logout, clear session, clear token
    - Implement token refresh: Check expiration every minute, auto-refresh if < 5 minutes remaining
    - Implement token storage in httpOnly cookie (server-set) or SessionStorage (JavaScript-readable)
    - _Requirements: 4.4, 4.9, 4.14_

  - [ ]* 5.7 Write unit tests for Authentication UI
    - Test login form validation: email required, password required
    - Test login submission: successful login stores token, failed login shows error
    - Test registration form validation: all fields required, password strength
    - Test email uniqueness check: duplicate email shows error
    - Test forgot password: email sent, success message shown
    - Test reset password: token validation, password reset successful
    - Test auth header: logged-out shows login link, logged-in shows user menu
    - Test logout: clears session, redirects to home
    - _Requirements: 4.1–4.14_

- [~] 6. Checkpoint - Ensure all features work in local preview
  - Console should have no errors related to Logo Ribbon, Services Carousel, Auth, Preservation
  - Logo Ribbon animation smooth at 60 FPS on desktop
  - Services Carousel navigation works (next/prev buttons, keyboard)
  - Authentication flows work (login, register, logout)
  - Session persists on page reload
  - Scroll position restores
  - Form drafts save and restore
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Create local preview verification system
  - [~] 7.1 Set up development server and configuration
    - Ensure `server.js` starts HTTP server on localhost:3000
    - Configure server to serve static files (HTML, CSS, JS, images)
    - Implement hot module reloading (HMR) or live reload for rapid development
    - Add request logging and error handling
    - _Requirements: 5.1, 5.2_

  - [~] 7.2 Create verification checklist and documentation
    - Create `VERIFICATION_CHECKLIST.md` in repo root
    - Document console error checks for all five phases
    - Document navigation link tests: /, /services, /blogs, /faq, /contact, /login, /register, /dashboard
    - Document responsive layout tests at 320px, 768px, 1024px, 1920px
    - Document animation performance checks: Logo Ribbon ≥55 FPS, Carousel <500ms
    - Document form validation and submission tests
    - Document browser compatibility matrix: Chrome, Firefox, Safari, Edge
    - _Requirements: 5.3, 5.4, 5.5, 5.6, 5.7, 5.9, 5.10, 5.11_

  - [~] 7.3 Create pre-deployment verification script
    - Create `scripts/pre-deploy-check.js`
    - Run linter (if configured)
    - Run test suite
    - Build production bundle
    - Check bundle size (target: <500 KB gzipped)
    - Verify no hardcoded secrets in bundle
    - Generate verification report
    - _Requirements: 5.12_

  - [~] 7.4 Implement production preview command
    - Create `npm run preview` script in package.json
    - Build production bundle with minification
    - Serve on localhost:3000 (different port than dev)
    - Verify production build functions identically to dev
    - _Requirements: 5.13_

  - [ ]* 7.5 Write integration tests for end-to-end verification
    - Test navigation between all pages without 404 errors
    - Test Logo Ribbon loads and animates on home page
    - Test Services Carousel loads on services page
    - Test authentication flow: register → login → dashboard → logout → home
    - Test form submission with validation errors and success
    - Test responsive layout at breakpoints
    - _Requirements: 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.14_

- [~] 8. Final checkpoint - Ready for deployment
  - All five phases complete and tested
  - No console errors related to enhancements
  - Responsive layout verified at all breakpoints
  - All browser compatibility checks passed
  - Production build generated and verified
  - Checklist confirms all requirements met
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- **Task Modularization:** Each component (Logo Ribbon, Services Carousel, Auth Forms) is self-contained and can be developed in parallel after the foundation layer (Phase 1) is complete
- **Data Sharing:** All components share `RT.DataStore` to fetch and cache data, reducing code duplication and ensuring consistency
- **Testing Strategy:** Unit tests for individual components (marked with `*`) run alongside implementation; integration tests in Phase 7 verify end-to-end flows
- **Optional vs. Core Tasks:** Test-related sub-tasks (marked with `*`) are optional and can be skipped for faster MVP; core implementation tasks must not be skipped
- **Checkpoint Tasks:** Tasks 6 and 8 are checkpoints where manual verification occurs; they block progression until features are confirmed working
- **Requirements Traceability:** Each task references specific requirement numbers for traceability and verification
- **Responsive Design:** Breakpoints are consistent across components: 768px (mobile/tablet), 1024px (desktop)
- **Accessibility:** WCAG 2.1 AA compliance is built into component design from the start, not as an afterthought

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "3.1", "3.2", "3.3", "4.1", "4.2", "4.3", "4.4", "4.5", "5.1", "5.2", "5.3", "5.4", "5.5", "5.6"] },
    { "id": 2, "tasks": ["2.4", "3.4", "3.5", "4.6", "5.7"] },
    { "id": 3, "tasks": ["6"] },
    { "id": 4, "tasks": ["7.1", "7.2", "7.3", "7.4"] },
    { "id": 5, "tasks": ["7.5"] },
    { "id": 6, "tasks": ["8"] }
  ]
}
```

