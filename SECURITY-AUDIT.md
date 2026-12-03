# Security Audit: Red-Team Pass (Gaming Club's Hub)

**Course requirement:** COP2830 Final Project Specification, section 4.0 (Adversarial AI Red-Team Security Audit)
**Date:** December 3, 2026
**Auditor:** Claude (AI red-team agent), at the request of Fernando Arguello
**Target:** `index.html`, `js/*.js`, `css/*.css`, `data/*.json` as they were in the project folder on Dec 3, 2026
**Method:** static code scan, plus live attacks in headless Google Chrome against a **local copy** of the site. Google endpoints (Sheet CSV and Apps Script) were simulated, so no request reached the real Sheet or script.

---

## 1. Summary

| Area (spec 4.0) | Result |
|---|---|
| Client-side script injection (DOM XSS) | **Passed.** 0 of 14 payloads executed. |
| Unsafe sink methods | **Passed.** No `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, inline handlers, `javascript:` or inline styles anywhere. |
| Content Security Policy | **Passed.** The policy blocked every injected inline script, inline handler, external script and external image. A normal page load produces 0 violations. |
| Form bypass | **Partly open.** Client-side checks can be skipped (as expected). Server-side validation in the Apps Script was **not tested**: see section 5. |
| Unencrypted local data leakage | **Passed.** Nothing is written to `localStorage`, `sessionStorage` or cookies. |

**Findings:** 0 critical, 0 high, 1 medium, 4 low, 3 informational.

---

## 2. Static scan

Searched every file in `js/` and `index.html`.

| Check | Result |
|---|---|
| `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `createContextualFragment`, `srcdoc`, `setAttribute(` | None found |
| `eval(`, `new Function`, `setTimeout("string")`, `setInterval("string")` | None found |
| Inline handlers (`on*=`), `javascript:` URLs, `style=""`, `<style>` | None found |
| `element.style` set from JS | None found |
| `localStorage`, `sessionStorage`, `document.cookie`, `indexedDB` | None found |
| `'use strict'` in every script | 4 of 5. **Missing in `js/registration.js`** (finding F3) |
| External hosts | Only Google (`docs.google.com`, `script.google.com`, `*.googleusercontent.com`) and the Instagram link. No CDNs, fonts or third-party scripts. |
| `target="_blank"` links | All have `rel="noopener noreferrer"` (HTML and JS-built) |
| CSP placement | The `<meta>` tag is the first element after `charset`, before any script or stylesheet, so it applies to everything. |

---

## 3. Live attack tests

Each test loaded the site in headless Chrome with a trap: any payload that ran would set `window.__xss`. A CSP violation listener recorded everything the browser blocked.

### 3.1 Poisoned JSON (`members.json`, `activities.json`)

| Payload | Where | Result |
|---|---|---|
| `<img src=x onerror="...">` | member `name` | Shown as text, did not run |
| `"><script>...</script>` | member `position` | Shown as text, did not run |
| `<svg onload="...">` | game `gname` | Shown as text, did not run |
| `javascript:...` | game `source` | Link dropped by `safeHttpsUrl()`, shown as plain text |
| `data:text/html,<script>...` | game `source` | Link dropped |
| `http://insecure.example/` | game `source` | Link dropped (only `https:` allowed) |
| `javascript:...` | `instagram` | Link dropped, no `href` set |
| `https://evil.example/track.png` | `photo` | Blocked by CSP `img-src 'self'` |
| `javascript:...` | `photo` | Blocked by CSP `img-src 'self'` |
| `<img src=x onerror="...">` | activity `title` (calendar panel) | Shown as text, did not run |
| `<script>...</script>` | activity `location` (calendar panel) | Shown as text, did not run |
| `"activity today"` | activity `category` | **Calendar crashed and the payments table never loaded** (finding F2) |

### 3.2 Poisoned payments CSV

| Payload | Result |
|---|---|
| `<img src=x onerror="...">` as a gamertag | Shown as text, did not run |
| `<script>...</script>` as a gamertag | Shown as text, did not run |
| `=HYPERLINK("https://evil.example")` | Shown as text on the site (no effect in the browser) |
| `"Comma, Name"` (quoted comma) | **Row silently dropped** (finding F5) |
| Row with no date | Dropped by the date regex, as intended |

### 3.3 CSP enforcement

With the real data loaded, three attacks were injected into the live page:

| Attack | Browser result |
|---|---|
| New `<script>` element with inline code | Blocked (`script-src-elem`) |
| `<img onerror="...">` inline handler | Blocked (`script-src-attr`) |
| `<script src="https://evil.example/x.js">` | Blocked (`script-src-elem`) |

Baseline load with real data: **0 CSP violations**, so the policy does not break any feature.

### 3.4 Registration handler

| Test | Result |
|---|---|
| Server reply contains HTML and an `onerror` payload | Page shows only our fixed text. The reply is never inserted into the page. |
| Server returns error 500 with an HTML body | Page shows our fixed error message. The button is re-enabled. |
| `required` removed, email type changed, a fake `<select>` option added in DevTools | Form submitted `username==1+1`, `email=not-an-email`, `game==HYPERLINK(...)`. **Client checks are bypassable** (expected; finding F1) |

### 3.5 Local data leakage

After a full load and interaction: `localStorage` 0 keys, `sessionStorage` 0 keys, cookies empty. The page only logs public data (activities, member names, a count) to the console.

---

## 4. Findings

### F1. Medium: server-side form validation is unverified
**What:** Anyone can POST directly to the Apps Script URL (it is public in `index.html`) with Postman, curl or DevTools and skip all browser checks. That is normal for a static site, so the Apps Script is the only real validation layer. Its code is not in the repository and was not tested.
**Risk:** spam rows, empty or fake registrations, games that are not offered, and **formula injection**: a value such as `=HYPERLINK(...)` or `=IMPORTXML(...)` written into Google Sheets can run as a formula when an officer opens the sheet.
**Fix (in the Apps Script):**
1. Reject the request if `username`, `email` or `game` is missing or empty.
2. Check the email with a simple pattern and limit each field's length (for example 60 characters for the name, 100 for the email).
3. Accept only `Valorant`, `League of Legends`, `Smash Bros`, `Pokemon Champions`.
4. If a value starts with `=`, `+`, `-` or `@`, put a `'` in front before writing it, so Sheets stores it as text.
5. Optional: reject a duplicate email and game pair.
6. Reply with "Registration successful!" only after all checks pass.
**Verify:** run the tests in section 5.

### F2. Low: one malformed `category` value breaks the calendar and the payments
**What:** `calendar.js` line 45 calls `bcell.classList.add(dayActivities[0].category)`. If a category contains a space (for example `"activity today"`), `classList.add` throws an error. Because `functions.js` runs everything inside one `try` block, the error also stops `loadPayments()`, so the payments table stays empty.
**Also:** any category value becomes a CSS class, so a value like `today` or `cal-day` would change how the day looks. A `start` value that is not a string would crash the details panel on click (`activity.start.endsWith`).
**Fix:** before using a category, check it against an allow-list (`activity`, `outreach`, `closed`) and skip it otherwise. Check that `start` is a string. In `functions.js`, give the calendar and the payments their own `try`/`catch`, so one failure cannot take down the other.

### F3. Low: `registration.js` is not in strict mode
**What:** the other four scripts start with `'use strict';`. This one doesn't. The spec and `CLAUDE.md` require it.
**Fix:** add `'use strict';` as the first line.

### F4. Low: photo paths are not validated in code
**What:** `buildMemberCard` assigns `member.photo` to `img.src` without checking it. An external tracking image or a `javascript:` value was stopped **only** by the CSP.
**Fix:** accept the path only if it starts with `./images/` and otherwise skip the image (or use a default one). This adds defense in depth, so the code is safe even if the CSP is changed later.

### F5. Low: CSV parser drops rows with quoted commas
**What:** `parsePayments` uses `line.split(',')`. A gamertag such as `"Comma, Name"` is split in two, fails the date check and disappears without any message. This is a data-integrity issue, not an injection risk.
**Fix:** handle quoted fields, or keep the published tab simple and tell officers that gamertags must not contain commas. At minimum, count skipped rows with `console.warn`.

### F6. Informational: `console.log` in production
`functions.js` logs the activities, the members and the outreach count. None of it is private, but production code should not log data. Remove the logs or keep them only while developing.

### F7. Informational: no clickjacking protection
`frame-ancestors` cannot be set in a `<meta>` CSP, and GitHub Pages cannot send custom headers. Another site could load the page inside an `<iframe>`. Impact is low, because the page has no account or payment actions. This is a known limitation of the hosting choice.

### F8. Informational: the Apps Script URL is public
This is unavoidable on a static site, since the browser needs the URL. It is not a secret, which is why F1 matters.

---

## 5. Tests to run yourselves (form bypass against the real Apps Script)

I did not send requests to the live Apps Script, because each one would write a real row into the club's Sheet. Run these yourselves, then delete the test rows.

Use Postman (POST, Body: `x-www-form-urlencoded`) or the curl commands below. Replace `URL` with the `action` URL from `index.html`.

```bash
# 1. Empty fields: should be rejected
curl -L -X POST "URL" -d "username=&email=&game="

# 2. Bad email: should be rejected
curl -L -X POST "URL" -d "username=Test&email=not-an-email&game=Valorant"

# 3. Game not in the list: should be rejected
curl -L -X POST "URL" -d "username=Test&email=t@example.com&game=Fortnite"

# 4. Formula injection: should be rejected, or stored as text with a leading '
curl -L -X POST "URL" -d "username==1%2B1&email=t@example.com&game=Valorant"

# 5. Oversized value (5,000 characters): should be rejected
curl -L -X POST "URL" --data-urlencode "username=$(printf 'A%.0s' {1..5000})" -d "email=t@example.com&game=Valorant"

# 6. Valid request: should succeed
curl -L -X POST "URL" -d "username=Test&email=t@example.com&game=Valorant"
```

Record what each one returned and what appeared in the Sheet. If tests 1 to 5 succeed, finding F1 is confirmed and the Apps Script fixes are needed.

---

## 6. Status and next steps

| ID | Severity | Status |
|---|---|---|
| F1 | Medium | Open: needs Apps Script validation and the section 5 tests |
| F2 | Low | Open |
| F3 | Low | Open (one-line fix) |
| F4 | Low | Open |
| F5 | Low | Open |
| F6 | Info | Open |
| F7 | Info | Accepted (hosting limitation) |
| F8 | Info | Accepted (by design) |

After the fixes, rerun the static scan and section 3 tests, then update the Status column and add the date of the rerun.

## 7. What already works well (for the defense)

- Every dynamic value is rendered with `textContent` through the `el()` helper. No HTML string is ever built from data.
- `safeHttpsUrl()` blocks `javascript:`, `data:` and `http:` links from data files.
- The CSP blocks inline and external scripts and images, and the site has no inline code that would need `'unsafe-inline'`.
- The registration message never shows the server's reply. It always shows our own fixed text.
- Nothing is stored in the browser.
