# Gaming Club Website: Audit + Implementation Roadmap (mentor mode)

## Context
Scope changed on 2026-12-01: we deliver **only the Keiser Gaming Club website**. The multi-club template idea is dropped. Fernando wants Claude as a **senior dev and mentor**. Each feature is taught as: concept → small steps → hands-on exercise → testing/debugging → progress summary. After the concept is taught, Claude makes the file changes and Fernando reproduces or extends them in the exercise. Problems in existing code are explained before anything is modified. One lesson per turn; no lesson starts until the previous one is tested.

Decisions confirmed by Fernando:
- **Payments data:** Google Sheet. The treasurer edits a private tab; the site reads a published "payers only" tab as CSV.
- **Rank:** order of payment. Earliest payment this month = #1, calculated by JS from the date.
- **Forms to connect:** ESports registration only.
- **Activities:** JSON file in the repo.

---

## 1. Audit: what exists today (verified by reading every file)

**Folder structure** (`OneDrive\Documentos\…\GamingWeb`)
```
index.html          the whole site (one page)
css/themes.css      :root design tokens (colors, gradients, glows)   ✅
css/styles.css      all layout/component styles                     ✅
js/data.js          ❌ JSON pasted inside JS strings, invalid
js/functions.js     ❌ crashes on load
JSON/activities.JSON  ⚠ new, empty (0 bytes), uppercase extension
images/             19 photos + logo + controller                   ✅
CLAUDE.md, GUIDE.md ⚠ still describe the dropped template idea
README.md           UTF-16, one line
.vscode/settings.json  Live Server port 5501
```

**Complete and working (explain, don't rebuild)**
- Page layout: header/nav/hero, EB cards with hover reveal, Rules list, CSS-only carousel, footer.
- Design tokens split into `themes.css`, loaded before `styles.css` (`index.html:8-9`).
- CSP meta tag (`index.html:5`). It already allows `fetch` to `docs.google.com` (`connect-src`) and posting forms there (`form-action`).
- **Calendar CSS is fully ready** (`styles.css` "CALENDAR" section): `.cal-day`, `.empty`, `.today`, `.activity`, `.closed`, `.clickable`, `.selected`, plus a `<button>` inside clickable days and the `#cal-info` panel styles. Only the JS is missing.
- Calendar HTML shell (`index.html:149-180`): prev/next buttons, `#cal-title`, weekday row (Sun-first), empty `<ol id="cal-grid">`, legend, and `<aside id="cal-info" aria-live="polite">`.
- Payments table shell (`index.html:214-230`): `<table class="Payments">` with Rank/Name/Date headers and an empty `<tbody>`.
- ESports form (`index.html:241-257`): labelled Name/Email/Game fields, `required`, with styles in `styles.css`.

**Broken or missing**
| # | Problem | Where | Why it matters | Proposed fix (lesson) |
|---|---|---|---|---|
| 1 | `cards.innerHTML()`: `.cards` doesn't exist → TypeError, and `innerHTML` is banned | `js/functions.js:5` | Stops all JS on the page | Replace with a startup function (L1) |
| 2 | `for (card of cards)` has an undeclared variable | `js/functions.js:9` | Error in strict mode | Removed in L1 |
| 3 | Data stored as strings; trailing commas; missing comma line 54; unquoted dates | `js/data.js` | `JSON.parse` fails | Move to `.json` files (L1, L2) |
| 4 | Scripts in `<head>` without `defer` | `index.html:10-11` | They run before the HTML exists | Add `defer` (L1) |
| 5 | `<script src="web1.js">` file doesn't exist | `index.html:270` | 404 error | Remove (L1) |
| 6 | `activities.JSON` empty; uppercase extension | `JSON/` | Linux (Vercel) is case-sensitive | Rename to `activities.json`, fill it (L1) |
| 7 | Form `action=""`, `form.php` gone, option values `1-4` | `index.html:241-254` | Submissions go nowhere; Google matches option text | Point to Google Form (L5) |
| 8 | Calendar grid never rendered | `#cal-grid` | Feature missing | L3 |
| 9 | Payments `<tbody>` empty; `<h2>` inside `<caption>`; CSS targets `#Payments` (doesn't match `class="Payments"`) | `index.html:215-217`, `styles.css` | Feature missing, invalid heading spot | L6 |
| 10 | Outreach section empty (countdown idea) | `index.html:234-237` | Feature missing | L4 (optional) |
| 11 | Data mismatches: "Hawkins" vs "Hawkings", every Instagram link is the same placeholder, RDR2 and Pokémon links wrong | `js/data.js`, `index.html` | Wrong content | L2 |
| 12 | Template-era docs | `CLAUDE.md` "Template architecture", `GUIDE.md` §0 | Contradicts the new scope | Update both before L1 |

Accessibility/CSS items from the first audit (carousel `<div>`s, focus styles, reduced motion, nav overflow on phones, duplicated CSS blocks) are scheduled for L7.

---

## 2. Which storage for which data
| Kind | What it is | Who edits / how often | Used for |
|---|---|---|---|
| **Static data in a JS file** | `const x = [...]` inside code | Developers; any change is a code change | Nothing new. Only true constants (e.g. weekday names). |
| **JSON file** (`JSON/*.json`) | Pure data file loaded with `fetch` | Fernando/Alexis, a few times a semester; push → Vercel redeploys | **EB members**, **activities** (calendar + countdown) |
| **Google Sheet** | Spreadsheet; published tab read as CSV, Form writes rows | EB/treasurer from any device, anytime; no code push | **Payments** (read), **ESports registrations** (written by Google Form) |

Rule of thumb: rarely changes and edited by devs → JSON. Changes often or edited by non-devs → Sheet. Never put private data anywhere the site can read: anything published or in the repo is public.

---

## 3. Roadmap (in dependency order)
```
L1 Data layer ──► L2 Safe DOM + EB members ──► L3 Calendar ──► L4 Countdown (optional)
                              │
                              └──► L5 Google Forms (ESports) ──► L6 Payments from Sheet ──► L7 Review + deploy
```
Why this order:
- **L1 first:** every dynamic feature needs valid data and `fetch`.
- **L2 before L3/L5/L6:** `createElement`/`textContent`, `append`, `dataset` and events are the toolkit every later feature uses. EB members is the simplest real use.
- **L3 needs L1 + L2:** the calendar reads `activities.json` and builds DOM.
- **L5 before L6:** L5 creates the club spreadsheet and teaches how Forms and Sheets connect. L6 publishes a tab of that same spreadsheet.
- **L7 last:** review, accessibility and CSS cleanup, `vercel.json`, deploy, red-team audit.

### L1: Data layer (Section 3B + cleanup)
- **Concepts:** JSON rules; static JS vs JSON vs Sheets; `fetch`, Promises, `async/await`, `response.ok`, `try/catch`; why `file://` blocks fetch; `defer`; strict mode.
- **Files:** rename `JSON/activities.JSON` → `JSON/activities.json` and fill it. Rewrite `js/data.js` as `loadJSON(path)`. Replace `js/functions.js` with a `DOMContentLoaded` startup. In `index.html`, add `defer` and remove `web1.js`.
- **Activity fields:** `title`, `category` (`activity` | `outreach` | `closed`, matching the legend), `start` (ISO `YYYY-MM-DDTHH:MM:SS`, which includes the time), `location`, `description`. Sorted by JS (`sort` by `new Date(start)`), so file order doesn't matter.
- **Exercise:** add an activity; write `countByCategory(activities, category)` with `.filter().length`.
- **Test:** Console shows the array; Network shows 200; old errors gone.

### L2: Safe DOM fundamentals + EB members (Section 2 core + 3A)
- **Concepts:** the DOM tree; `createElement`, `append` vs `appendChild`, `textContent` vs `innerHTML`, a **live XSS demo** (a name like `<img src=x onerror=alert(1)>` run both ways); `setAttribute`; `replaceChildren()` to clear; `addEventListener`; `dataset`; event delegation. **When `innerHTML` is acceptable:** only for fixed strings the developer wrote, with no data in them. In this project we don't use it at all (spec plus CLAUDE.md), and none of our features need it.
- **Files:** new `JSON/members.json`. A small `createElement` helper (`el(tag, options, children)`) in `js/data.js` or a new `js/dom.js`. A `renderMembers()` that produces **the same markup and classes** as today's cards, so CSS is unchanged. Replace the 6 hard-coded `<article>`s with an empty `<section id="EB">`. Member names become `<h3>`.
- **Member fields:** `name`, `role`, `photo`, `instagram`, `games: [{ name, url }]`. Alt text is built from name + role. Only `https:` URLs are accepted (blocks `javascript:` links).
- **Exercise:** add a 7th test member; make a card show "No games listed" when `games` is empty.
- **Test:** the cards look identical; hover still works; the XSS name renders as text.

### L3: Graphical calendar (Section 2B)
- **Concepts:** the `Date` object (months are 0-based); first weekday = `new Date(y, m, 1).getDay()`; days in month = `new Date(y, m + 1, 0).getDate()` (handles 28/29/30/31 and leap years); grouping activities by date key `YYYY-MM-DD`; the **state → render → event** loop; delegation on `#cal-grid`; `data-date` + `dataset`; filling `#cal-info` with `textContent`.
- **Files:** new `js/calendar.js` (state object, `renderCalendar()`, `showDayInfo()`, listeners); `index.html` script tag; fix the comment at `index.html:168`.
- **Behavior:** opens on the current month; blank cells before day 1; today gets `.today`; days with events get a `<button>` plus `.activity` or `.closed`; clicking shows title, time, location and description; prev/next change month and year (Dec↔Jan).
- **Responsive:** the existing Grid CSS already scales. Check at 375/768/1440.
- **Exercise:** show the number of events in the month under the title, or start the week on Monday.

### L4: Outreach countdown (optional, small)
- Filter `category === 'outreach'`, find the next future one, update with `setInterval` every second using `textContent`, clear it when it reaches zero, and show an empty state ("Next outreach coming soon"). No `aria-live` on the ticking number.

### L5: ESports form → Google Forms → Sheet (Section 1)
- **Data flow:**
```
User fills our styled form → JS validates (UX only) → fetch POST (no-cors) to
docs.google.com/forms/d/e/<ID>/formResponse with entry.<id> fields →
Google Form stores the response → linked Google Sheet tab gets a new row → EB reads it
```
- **Setup (no code):** create a Google Form with Name, Email (response validation: email) and Game (dropdown with the same 4 names). Link it to a new "Gaming Club" spreadsheet. Use "Get pre-filled link" to read the `entry.` IDs.
- **Files:** `index.html` form `action` = formResponse URL; inputs get `name="entry.…"`; option `value`s = game names; add `<p id="form-status" role="status">`. New `js/form.js` with a `submit` listener, `preventDefault`, `FormData`, validation, button disabled while sending, and a success/error message via `textContent`.
- **Limitations to explain:** with `no-cors` the site **can't confirm** Google saved the entry; client checks can be bypassed (the real rules live in the Google Form); changing a question breaks its `entry.` ID; no duplicate prevention without forcing Google sign-in; Google's own rate limits apply.
- **No credentials anywhere:** there's no API key at all. That's the reason to use a Form instead of the Sheets API.
- **Exercise:** add a "Gamertag" field end-to-end (Google Form question → `entry.` ID → HTML → validation).

### L6: Monthly payments from the Sheet (Section 2A)
- **Spreadsheet:** a private tab `Payments` (full name, email, gamertag, month, paid?, date paid) that only the EB can open. A `Public` tab uses a `=QUERY(...)` that copies only `Gamertag, DatePaid` for paid rows of the current month. File → Share → Publish to web → `Public` tab only → CSV.
- **Concepts:** CSV text → array of objects (split lines, split by commas, handle a header row); sort by date → rank = index + 1; building `<tr>`/`<td>` with `textContent`; empty state ("No payments yet this month") and missing values ("—"); a loading state; refresh with `setInterval` (every 5 min) and re-render with `replaceChildren`.
- **Files:** new `js/payments.js`. In `index.html`, move the `<h2>` out of `<caption>` and add `<tbody id="payments-body">`. In `styles.css`, change `#Payments` to `.Payments` and add table styles using existing tokens.
- **Privacy:** the published CSV is public, so it holds gamertags only, payers only. Emails and unpaid names never leave the private tab.
- **Exercise:** highlight the #1 payer with a class, or add a "Last updated" timestamp.

### L7: Review and deploy
- Accessibility/CSS fixes from the first audit; final security review (no unsafe sinks, https-only URLs, CSP has no violations); `vercel.json` with security headers; deploy on Vercel; red-team audit report (`SECURITY_AUDIT.md`).

---

## 4. Before L1 (done)
Update `CLAUDE.md` (replace "Template architecture" with "Gaming Club only, keep it simple") and `GUIDE.md` (remove §0, `club.json` and the generic-template parts; keep the concept sections), so future AI sessions follow the new scope.

## 5. Review checklist (applied at the end of every lesson)
Functionality · Security (no `innerHTML`, `textContent` for all data, https-only links, no secrets) · Readability (descriptive names, short functions, comments only where the logic isn't obvious) · Maintainability (data in data files, no club content hard-coded in JS) · Compatibility (same visuals, no new console errors, CSP clean).

## Verification (per lesson, in the browser via Live Server)
- Console: no red errors and no CSP violations. Network: data files return 200.
- L1: activities array logged. L2: cards look identical, XSS test name shows as text. L3: correct day counts for Feb 2027 (28), a 31-day month and Dec→Jan navigation; clicking a day fills `#cal-info`; keyboard Tab+Enter works. L5: a test submission appears as a row in the Sheet. L6: editing the private tab updates the site within ~5 min; empty-state text shows when no one has paid.
- Responsive check at 375 / 768 / 1440 px after L2, L3 and L6.

---

## Appendix: Deploying on Vercel (reference for L7)
1. **Clean the repo first:** delete `form.php` (Vercel has no built-in PHP; it would need the community `vercel-php` runtime, which isn't worth it). Make sure there are no secrets in the repo.
2. **Push to GitHub** (private or public repo).
3. **vercel.com → Add New → Project → Import** the repo. Framework preset: **Other**. Build command: *none*. Output directory: **`.`** (root, where `index.html` is). Deploy.
4. Every `git push` to `main` = production deploy. Every other branch/PR gets its own **Preview URL**, so test there before merging.
5. **Add `vercel.json`** at the root for real security headers (stronger than the meta tag, and required for `frame-ancestors`). Save it as **UTF-8 without BOM**, because a BOM breaks the build (watch out: your `README.md` is UTF-16).
```json
{
  "cleanUrls": true,
  "headers": [{
    "source": "/(.*)",
    "headers": [
      { "key": "Content-Security-Policy", "value": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self' https://docs.google.com; form-action https://docs.google.com; frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
      { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }
    ]
  }]
}
```
   Keep the `<meta>` CSP too: the rubric explicitly asks for the meta tag, and it also protects local testing.
6. **Controls to check after deploy:** HTTPS is automatic. Open DevTools → Console on the live URL and confirm **zero CSP violations** and no 404s. Check the Network tab: the JSON files return 200. Run Lighthouse (Accessibility + Best Practices) at mobile and desktop. Run securityheaders.com on the URL. In Vercel project Settings: enable **Deployment Protection** for previews if you don't want drafts public. Only invite team members who need access.
7. Case sensitivity: Vercel runs on Linux, so `images/Alexa.jpeg` ≠ `images/alexa.jpeg`. Windows hides this. Check that every path matches the filename exactly.
