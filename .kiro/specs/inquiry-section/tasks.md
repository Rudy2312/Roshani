# Implementation Plan: Inquiry Section

## Overview

Replace the existing minimal `#ask` banner in `index.html` with a full two-column inquiry section, add the companion CSS to `extra.css`, and wire up the JavaScript handler in `js/main.js` — all without touching any backend files. The implementation proceeds in four sequential stages: markup, styling, logic, and end-to-end wiring.

## Tasks

- [x] 1. Replace the `#ask` section markup in `index.html`
  - Locate the existing `<section id="ask" …>` element (lines ~261–271 of `index.html`) and replace its entire content with the two-column layout defined in the design.
  - Left column (`.iq-info`): eyebrow label "Get in Touch", `<h2>`, short sub-paragraph, contact list (address, phone `tel:+919408788205`, website link), and an "Full Enquiry Form →" anchor pointing to `/contact`.
  - Right column (`.iq-form-col`): three `role="tab"` buttons inside `.iq-tabs` (Course Enquiry, Service / Hire, General), then `<form id="qa" class="iq-form" novalidate data-type="course">` containing: name, email, phone inputs; `.iq-course-row` div holding the course `<select>` and mode `<select>`; an interest text input (hidden when `data-type="course"`); a textarea for the optional message; a `.iq-status` div; and the submit button labelled "Send Enquiry".
  - Remove the `style="padding:48px 0;background:var(--gr);color:#F8F1E7"` inline styles from the `<section>` tag — these will move to CSS classes.
  - Every field must have an adjacent `<span class="er"></span>` for inline validation messages.
  - Wrap both columns in `<div class="w iq-wrap">`.
  - _Requirements: Components 1–4 from design.md_

- [x] 2. Add inquiry section styles to `extra.css`
  - [x] 2.1 Add layout and section shell styles
    - Append to `extra.css` the rules for `#ask` (background `var(--gr)`, `color:#F8F1E7`, `padding:clamp(56px,8vw,100px) 0`), `.iq-wrap` (CSS Grid two-column layout, `gap:clamp(32px,6vw,80px)`, `align-items:start`), and a single-column responsive breakpoint at `max-width:860px`.
    - _Requirements: Component 1_
  - [x] 2.2 Add left-column info styles
    - Append rules for `.iq-info` (flex column, `gap:20px`, `max-width:42ch`), `.iq-contact-list` (unstyled list, `display:flex`, `flex-direction:column`, `gap:12px`, `font-size:0.95rem`), `.iq-clink` (color `#F8F1E7`, underline on hover), and `.iq-alt-cta` (inherits `.btn`; add `margin-top:8px`).
    - _Requirements: Component 2_
  - [x] 2.3 Add tab styles
    - Append rules for `.iq-tabs` (`display:flex`, `gap:6px`, `margin-bottom:22px`), `.iq-tab` (border `1px solid rgba(248,241,231,0.3)`, `border-radius:99px`, `padding:9px 18px`, `background:none`, `color:#F8F1E7`, `cursor:pointer`, transition), `.iq-tab.on` (`background:#F8F1E7`, `color:var(--dk)`).
    - _Requirements: Component 3_
  - [x] 2.4 Add form field and status styles
    - Append rules for `.iq-form` (flex column, `gap:14px`), `.iq-form input`, `.iq-form select`, `.iq-form textarea` (inherit base input styles with `background:rgba(255,255,255,0.09)`, `border:1px solid rgba(248,241,231,0.25)`, `color:#F8F1E7`, `border-radius:12px`, `padding:11px 14px`, `font:inherit`, `min-height:44px`), `.iq-form .er` (`color:#F5A89E`, `font-size:0.82rem`, `min-height:1.1em`), `.iq-status` (`min-height:1em`), and `.iq-course-row` (`display:contents` by default, switches to `display:none` when hidden via `.iq-course-row.hidden`).
    - _Requirements: Component 4_

- [x] 3. Implement `initInquirySection()`, `validateInquiryForm()`, and `submitInquiryForm()` in `js/main.js`
  - [x] 3.1 Add `validateInquiryForm(form)` pure function
    - Add the function above `initForms()` in `main.js`. It must: clear all `.er` text nodes, read `form.dataset.type`, apply rules (name non-empty, email `/^\S+@\S+\.\S+$/`, phone `/^[+\d][\d\s-]{7,15}$/`, course required when type is `"course"`, interest required when type is not `"course"`), write inline error strings via each field's sibling `.er` element, and return `true` only when all checks pass.
    - _Requirements: Design spec `validateInquiryForm` postconditions_
  - [x] 3.2 Add `submitInquiryForm(form)` async function
    - Reads all field values, disables the submit button with text "Sending…", calls the existing `postEnquiry(form.dataset.type, data)`, on `201` renders `<div class="ok">` in `.iq-status` and calls `form.reset()`, on error renders `<div class="er">` and preserves field values, re-enables the submit button in both paths.
    - _Requirements: Design spec `submitInquiryForm` postconditions_
  - [x] 3.3 Add `initInquirySection()` and register it inside `initForms()`
    - Implement `initInquirySection()`: populate the course `<select name="course">` from `RT.COURSES` (map each course `c[1]` to `<option>`); wire `.iq-tabs` click delegation to toggle `.on` and `aria-selected`, update `form.dataset.type`, and toggle `.iq-course-row.hidden` / interest row visibility; attach a `submit` listener on `#qa` that calls `validateInquiryForm` then `submitInquiryForm`.
    - Inside `initForms()`, remove the existing `setupMiniForm($("#qa"), "question", false)` call and add `initInquirySection()` in its place.
    - _Requirements: Design spec `initInquirySection` postconditions; Component 5_

- [x] 4. Checkpoint — smoke-test locally and confirm deploy
  - Start the local dev server (`npm run dev` or `node server.js`) and open `http://localhost:<port>/#ask`.
  - Verify: both columns render, all three tabs switch correctly, the course select populates, field visibility changes on tab switch, submitting an empty form shows inline errors, a valid submission POSTs to `/api/enquiries` and shows the success message, and the form resets.
  - Ensure all existing forms (`#ft`, contact page form) still work.
  - Fix any issues found before proceeding. Commit and push — Vercel will auto-deploy.

- [ ] 5. Write automated tests
  - [ ]* 5.1 Write unit tests for `validateInquiryForm`
    - Use a lightweight test runner (Jest or Vitest with jsdom). Cover: empty name → error; whitespace-only name → error; invalid email formats → error; short/non-numeric phone → error; `type="course"` with empty course select → error; `type="service"` without interest → error; all fields valid for each type → returns `true`.
    - _Requirements: Design Testing Strategy — Unit Tests_
  - [ ]* 5.2 Write property test for validation completeness (Property 2)
    - Using fast-check: for any form state where `validateInquiryForm` returns `true`, none of the required fields for the active type are `undefined` or empty string when read back.
    - **Property 2: Validation completeness**
    - **Validates: Requirements 3.1 (design)**
  - [ ]* 5.3 Write property test for type consistency (Property 1)
    - Using fast-check: for any tab click `t` in `["course","service","general"]`, after `initInquirySection` processes the click, `form.dataset.type === t`.
    - **Property 1: Type consistency**
    - **Validates: Requirements 2.1 (design)**
  - [ ]* 5.4 Write property test for error display invariant (Property 3)
    - Using fast-check: for any invalid form state (at least one required field empty or malformed), `validateInquiryForm` returns `false` AND at least one `.er` element in the form has non-empty `textContent`.
    - **Property 3: Error display**
    - **Validates: Requirements 3.2 (design)**
  - [ ]* 5.5 Write property test for idempotent reset (Property 4)
    - Using fast-check: after a simulated successful submission, calling `form.reset()` leaves every `.er` element empty and `.iq-status` cleared.
    - **Property 4: Idempotent reset**
    - **Validates: Requirements 4.1 (design)**

- [ ] 6. Final checkpoint — confirm tests pass and deploy is live
  - Run `npx vitest --run` (or `npx jest --passWithNoTests`) to confirm all tests pass.
  - Push to `origin main`; confirm Vercel preview URL renders the new inquiry section correctly end-to-end.
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP.
- The only files modified are `index.html`, `css/extra.css`, and `js/main.js` — no backend changes.
- The `postEnquiry` helper and `/api/enquiries` endpoint are unchanged; only the caller is replaced.
- `RT.COURSES` is available at the time `initInquirySection()` runs because `data.js` loads first.
- The existing `setupMiniForm($("#qa"), "question", false)` call must be removed to avoid a double submit listener on `#qa`.
- Property tests require fast-check: `npm install --save-dev fast-check`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2"] },
    { "id": 4, "tasks": ["3.3"] },
    { "id": 5, "tasks": ["4"] },
    { "id": 6, "tasks": ["5.1", "5.2", "5.3", "5.4", "5.5"] },
    { "id": 7, "tasks": ["6"] }
  ]
}
```
