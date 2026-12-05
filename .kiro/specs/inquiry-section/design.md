# Design Document: Inquiry Section

## Overview

Replace the existing minimal `#ask` banner (a dark gradient strip with only an email input and "Send" button) with a full-featured, visually rich inquiry/contact section that fits the existing design system. The new section collects enquiry type, name, email, phone, course or service interest, preferred learning mode, and an optional message, then posts to the existing `/api/enquiries` endpoint and persists to Supabase/KV/JSON storage without any backend changes.

The section sits at the same position in the page (between the footer swatch bar and the footer element), inherits the established CSS custom properties (`--bg`, `--or`, `--te`, `--dk`, `--card`, `--ln`, etc.), and reuses the `.btn`, `.er`, `.ok`, `.fr`, and `.eyebrow` patterns already in `styles.css`. No new CSS files are created; all new rules are appended to `extra.css`. The JavaScript handler replaces the `#qa` mini-form listener inside `initForms()` in `main.js`.

---

## Architecture

```mermaid
graph TD
    A[index.html – #ask section] --> B[Rendered HTML: two-column layout]
    B --> C[Left column: heading, contact info, quick-action links]
    B --> D[Right column: multi-step form]
    D --> E[Step 1: Enquiry type selector]
    D --> F[Step 2: Personal details + interest fields]
    D --> G[Step 3: Message + submit]
    G --> H[POST /api/enquiries]
    H --> I[api/enquiries.js – existing handler]
    I --> J[Supabase / KV / data/db.json]
```

---

## Sequence Diagrams

### Form Submission Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Form (browser)
    participant V as validateForm()
    participant A as /api/enquiries
    participant S as Storage (Supabase/KV/JSON)

    U->>F: Fills fields and clicks Submit
    F->>V: Runs client-side validation
    alt Validation fails
        V-->>F: Sets .er messages, returns false
        F-->>U: Shows inline field errors
    else Validation passes
        V-->>F: Returns true
        F->>A: POST { type, data: { name, email, phone, interest, mode, msg } }
        A->>S: loadDb → push enquiry → saveDb
        S-->>A: OK
        A-->>F: 201 { message, enquiry }
        F-->>U: Shows success confirmation
    end
```

### Enquiry Type Selection Flow

```mermaid
sequenceDiagram
    participant U as User
    participant T as Type Tabs
    participant F as Form Fields

    U->>T: Clicks enquiry type tab (Course / Service / General)
    T->>F: Updates data-type attribute on form
    T->>F: Toggles course select visibility (shown only for Course type)
    T->>F: Updates submit button label
    T-->>U: Visual active state on selected tab
```

---

## Components and Interfaces

### Component 1: Section Shell (`#ask`)

**Purpose**: Replace the existing `<section id="ask">` element in `index.html` with the new markup.

**Interface** (HTML structure):
```html
<section id="ask">
  <div class="w iq-wrap">
    <!-- Left column -->
    <div class="iq-info">...</div>
    <!-- Right column -->
    <div class="iq-form-col">
      <!-- Type tabs -->
      <div class="iq-tabs" role="tablist">...</div>
      <!-- Form -->
      <form id="qa" class="iq-form" novalidate data-type="course">...</form>
    </div>
  </div>
</section>
```

**Responsibilities**:
- Provides the page-level landmark for the contact/inquiry block.
- Uses `var(--gr)` background gradient (dark green → terracotta) already applied to `#ask`.
- Hosts the two-column layout via `.iq-wrap`.

---

### Component 2: Left Info Column (`.iq-info`)

**Purpose**: Provide context, reduce friction, and surface direct contact options.

**Interface** (HTML structure):
```html
<div class="iq-info">
  <div class="eyebrow">Get in Touch</div>
  <h2>Let's talk about your goals.</h2>
  <p class="iq-sub">...</p>
  <ul class="iq-contact-list">
    <li><span class="iq-icon">📍</span> Technology Park Roshani, Vadodara</li>
    <li><a class="iq-clink" href="tel:+919408788205">📞 +91 94087 88205</a></li>
    <li><a class="iq-clink" href="https://roshani.net/" target="_blank">🌐 roshani.net</a></li>
  </ul>
  <a class="btn iq-alt-cta" href="/contact" data-route="/contact">
    Full Enquiry Form →
  </a>
</div>
```

**Responsibilities**:
- Renders static contact details.
- Provides a navigation shortcut to the dedicated `/contact` page for users who want the fuller form.
- Uses light text colors on the dark gradient background.

---

### Component 3: Enquiry Type Tabs (`.iq-tabs`)

**Purpose**: Let the user signal their intent before filling fields, so the form can adapt (show/hide the course selector).

**Interface**:
```html
<div class="iq-tabs" role="tablist" aria-label="Enquiry type">
  <button class="iq-tab on" role="tab" data-t="course" aria-selected="true">Course Enquiry</button>
  <button class="iq-tab" role="tab" data-t="service" aria-selected="false">Service / Hire</button>
  <button class="iq-tab" role="tab" data-t="general" aria-selected="false">General</button>
</div>
```

**Responsibilities**:
- Toggles `on` class and `aria-selected` attribute.
- Sets `form.dataset.type` so the submit handler sends the right enquiry type to the API.
- Toggles `.iq-course-row` visibility: shown for `course`, hidden for `service` and `general`.

---

### Component 4: Inquiry Form (`#qa.iq-form`)

**Purpose**: Collect the visitor's contact and enquiry details and POST them to `/api/enquiries`.

**Interface** (fields):

| Field name | Input type | Required | Shown for |
|---|---|---|---|
| `name` | text | yes | all types |
| `email` | email | yes | all types |
| `phone` | tel | yes | all types |
| `course` | select | yes | course only |
| `mode` | select | no | course only |
| `interest` | text | yes | service / general |
| `msg` | textarea | no | all types |

**Responsibilities**:
- Validates inline on submit via `validateInquiryForm()`.
- Posts `{ type: form.dataset.type, data: formValues }` to `/api/enquiries`.
- Renders a `<div class="ok">` success message in `.iq-status` on `201`.
- Renders a `<div class="er">` error message on network or API error.
- Resets after success; re-enables submit button in both paths.

---

### Component 5: Form Handler (`validateInquiryForm` + `submitInquiryForm`)

**Purpose**: Replace the old `setupMiniForm($("#qa"), "question", false)` call with logic that handles the richer field set.

**Interface** (JavaScript):
```javascript
function validateInquiryForm(form) → boolean
function submitInquiryForm(form) → Promise<void>
function initInquirySection() → void   // called once from initForms()
```

**Responsibilities**:
- `validateInquiryForm`: checks required fields by type, returns `false` and sets `.er` text on failure.
- `submitInquiryForm`: disables submit, calls `postEnquiry`, renders result, re-enables submit.
- `initInquirySection`: wires tab switching and form `submit` event; replaces the `setupMiniForm($("#qa"), ...)` call.

---

## Data Models

### Enquiry Payload Sent to API

```javascript
// type: "course" | "service" | "general"
// data object shape:
{
  name:     string,   // non-empty
  email:    string,   // RFC-simple regex match
  phone:    string,   // 8–16 chars, digits / spaces / + / -
  course?:  string,   // only when type === "course"
  mode?:    string,   // "Classroom" | "Online" | "Not sure yet"
  interest?: string,  // only when type !== "course"
  msg?:     string,   // optional free text
}
```

**Validation Rules** (client-side, mirroring existing server-side rules):
- `name` — non-empty after trim.
- `email` — matches `/^\S+@\S+\.\S+$/`.
- `phone` — matches `/^[+\d][\d\s-]{7,15}$/`.
- `course` — required and non-empty when `type === "course"`.
- `interest` — required and non-empty when `type !== "course"`.

### API Response (success)

```javascript
{
  enquiry: { id, type, data, createdAt },
  message: string   // "Thank you. Your enquiry has been received by Roshani Technologies."
}
```

---

## Error Handling

### Validation Errors

**Condition**: One or more required fields fail their rule.
**Response**: Each failing field's `.er` sibling element receives an inline error message; submit is not sent.
**Recovery**: User corrects the field; errors clear on next submit attempt.

### Network / Server Error

**Condition**: `fetch` rejects or the API returns a non-2xx status.
**Response**: `.iq-status` renders `<div class="er">${err.message}</div>`; submit button text reverts to "Send Enquiry".
**Recovery**: User may retry; no form reset occurs so their data is preserved.

### Missing Course Selection

**Condition**: User submits with the Course tab active but `course` select is still on the default empty option.
**Response**: Inline `.er` beneath the select reads "Select a course".
**Recovery**: User picks a course from the populated `<select>` (same `COURSES` array already used by `#cs` in the contact page).

---

## Testing Strategy

### Unit Testing Approach

Each validation rule is a pure function branch testable in isolation with simple input/output pairs:
- `email = ""` → error "Valid email required"
- `email = "notanemail"` → error "Valid email required"
- `phone = "abc"` → error "Valid phone required"
- `name = "  "` (whitespace only) → error "Enter your name"
- All fields valid → `validateInquiryForm` returns `true`

### Property-Based Testing Approach

**Property Test Library**: fast-check

Properties to verify:
- For any string `s` where `s.trim().length === 0`, the name field always produces an error.
- For any string `s` matching `/^\S+@\S+\.\S+$/`, the email field never produces an error.
- For any type value in `["course", "service", "general"]`, `form.dataset.type` reflects the active tab exactly.

### Integration Testing Approach

- Simulate a full form submission with valid data against a local dev server and confirm `db.enquiries` grows by one entry.
- Simulate a submission with an invalid email and confirm the API returns `400` and no entry is added.
- Confirm the success message matches the string returned by the API.

---

## Performance Considerations

- The section shares all CSS variables and utilities already loaded on the page — no additional stylesheet load.
- The course `<select>` is populated from the in-memory `RT.COURSES` array (already available), not a separate network request.
- The `fetch` to `/api/enquiries` is the only network call, identical in cost to the existing mini-form.

---

## Security Considerations

- Input is HTML-escaped on display (success message comes from the server, not from user input).
- Phone and email fields are validated with the same regex the server uses, preventing trivially malformed submissions.
- No authentication token is required by the enquiries endpoint; this matches the existing public-form design.
- The existing server-side email validation in `api/enquiries.js` remains the authoritative check; client validation only improves UX.

---

## Key Functions with Formal Specifications

### `validateInquiryForm(form)`

**Preconditions:**
- `form` is an HTMLFormElement with `elements.name`, `elements.email`, `elements.phone`.
- `form.dataset.type` is one of `"course"`, `"service"`, `"general"`.

**Postconditions:**
- Returns `true` if and only if all required fields for the given type pass their rules.
- Returns `false` and sets at least one `.er` element's `textContent` to a non-empty string on failure.
- Never mutates form field values.

### `submitInquiryForm(form)`

**Preconditions:**
- `validateInquiryForm(form)` has returned `true`.
- `postEnquiry(type, data)` is available in scope (defined in `initForms`).

**Postconditions:**
- On `201`: `form` is reset, `.iq-status` contains a success `.ok` block, submit button is re-enabled.
- On error: `.iq-status` contains an `.er` block, form values are preserved, submit button is re-enabled.
- In both cases: submit button `disabled` is `false` after the promise settles.

### `initInquirySection()`

**Preconditions:**
- `#qa` and `.iq-tabs` exist in the DOM.
- `RT.COURSES` is populated.

**Postconditions:**
- Tab clicks toggle `on` class and update `form.dataset.type`.
- Form `submit` event is handled by `submitInquiryForm`.
- The old `setupMiniForm($("#qa"), "question", false)` call is removed to avoid duplicate listeners.

---

## Correctness Properties

### Property 1: Type consistency

For every tab-click event `t`, `form.dataset.type === t.dataset.t` immediately after the click handler returns.

**Validates: Requirements 2.1**

### Property 2: Validation completeness

For every form state `s` where `validateInquiryForm(s) = true`, `postEnquiry` will not receive `undefined` for any required field given the active enquiry type.

**Validates: Requirements 3.1**

### Property 3: Error display

For every invalid submission attempt, at least one `.er` element in the form has non-empty `textContent` after `validateInquiryForm` returns `false`.

**Validates: Requirements 3.2**

### Property 4: Idempotent reset

For every successful submission, calling `form.reset()` leaves all `.er` elements in the form with empty `textContent` and `.iq-status` cleared.

**Validates: Requirements 4.1**

---

## Dependencies

- `RT.COURSES` — existing data array in `js/data.js`, used to populate the course `<select>`.
- `postEnquiry(type, data)` — existing helper in `js/main.js`, no changes needed.
- `/api/enquiries` — existing POST endpoint in `api/enquiries.js`, no changes needed.
- CSS custom properties from `css/styles.css` — `--bg`, `--or`, `--te`, `--dk`, `--card`, `--ln`, `--gr`, `--mu`, `--f`.
- `.btn`, `.er`, `.ok`, `.eyebrow`, `.fr`, `.tp` — existing utility classes in `css/styles.css`.
