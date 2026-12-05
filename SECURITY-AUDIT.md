# Security Audit: Red-Team Pass (Gaming Club's Hub)

**Course requirement:** COP2830 Final Project Specification, section 4.0 (Adversarial AI Red-Team Security Audit)
**Auditor:** Claude (AI red-team agent), at the request of Fernando Arguello
**First pass:** December 3, 2026 · **Rerun (this report):** December 4, 2026 · **Fixes verified:** December 4, 2026 · **Apps Script review:** December 4, 2026
**Target:** the project folder as of Dec 4, 2026: `index.html`, `css/` (11 files), `js/` (16 ES modules), `data/*.json`, `images/flyers/`
**Method:** static scan of every file; a code review of the Google Apps Script (`doPost`), run against 16 attack cases with a simulated Sheet; then 26 live tests (all passing after the fixes) in headless Google Chrome (time zone America/Managua) against a **local copy** of the site. The Google endpoints (Sheet CSV and Apps Script) were simulated, so no request reached the real Sheet or script.

---

## 1. Summary

| Area (spec 4.0) | Dec 3 | Dec 4 rerun |
|---|---|---|
| Client-side script injection (DOM XSS) | Passed | **Passed.** 0 of 20 payloads ran (JSON, CSV, flyer fields, server replies). |
| Unsafe sink methods | Passed | **Passed.** None in any of the 16 modules or the HTML. |
| Content Security Policy | Passed | **Passed.** Blocks inline and external scripts, inline handlers, and now also confirmed for inline and external styles. 0 violations on a normal load. |
| Form bypass | Partly open | **Mostly closed.** Client checks can still be skipped (expected), but the Apps Script now rejects empty names, bad emails and games not on the list, and stores formula-like values as text. Still missing: length limits, a duplicate check and spam throttling (F11, F12). |
| Unencrypted local data leakage | Passed | **Passed.** Storage empty before and after interaction; no `console.log` output. |

**Findings open now:** 0 critical, 0 high, 0 medium, **2 low** (F11, F12), **2 informational** (F13, F14).
**Fixed:** F1, F2, F3, F4, F5, F6, F9. **Accepted:** F7, F8, F10.

---

## 2. What changed in the code (security-relevant)

| Change | Effect |
|---|---|
| Scripts are now **ES modules** (`<script type="module" src="js/main.js">`, everything else imported) | Modules always run in strict mode and are deferred. This fixes F3 without writing `'use strict'`. No globals are shared between files. |
| `calendar.js` checks `category` against a `CATEGORY_LABELS` map before using it as a class | Fixes F2 (crash and class injection). |
| `main.js` loads members, activities and payments in **separate** promise chains, each with its own error message | One broken data source no longer takes down the others (part of F2). |
| New `safeImagePath()` in `helpers.js` (only `images/<name>.(avif|jpg|jpeg|png|webp)`) | Fixes F4. |
| New `csv.js` (RFC 4180 reader) | Fixes F5: quoted commas and escaped quotes are read correctly. |
| `console.log` calls removed | Fixes F6. |
| New: flyer pop-up reads a `flyer` filename from `activities.json` | Validated by `hasFlyer()`: lowercase filename only, no folders, no URL. Tested, see 3.2. |
| New: self-hosted fonts in `fonts/` | Allowed by `default-src 'self'`; no outside font host needed. |

---

## 3. Live attack tests (Dec 4)

### 3.1 Poisoned `members.json`
| Payload | Result |
|---|---|
| `<img src=x onerror=...>` in `name`, `"><script>` in `position`, `<svg onload>` in `gname` | Shown as text, nothing ran |
| `javascript:`, `data:` and `http:` links in `source` and `instagram` | Dropped; only `https:` links rendered |
| `https://evil.example/track.png`, `images/../../evil.png`, `javascript:...` as `photo` | **Rejected by `safeImagePath()` in code** (no `src` set at all). On Dec 3 only the CSP stopped these. |
| `https://evil.example/"><img onerror>` as `instagram` | Becomes a harmless encoded `https:` URL; no element created |

### 3.2 Poisoned `activities.json`
| Payload | Result |
|---|---|
| `<img onerror>` in `title`, `<script>` in `location` | Text only, in the schedule list and the countdown card |
| `category: "activity today next-up"` | Ignored. No crash, no injected classes (was F2) |
| `flyer: "../../evil.svg"` and `flyer: "https://evil.example/f.png"` | No "View flyer" button created |
| `flyerAlt: "\" onerror=\"..."` | Set as the `alt` value only; no handler created |
| `start: 20261220` (a number, not a string) | Before the fix: activities and outreach showed "could not load" (F9). **After the fix: the bad event is skipped, the valid events still show, and a `console.warn` says how many were skipped.** |

### 3.3 Poisoned payments CSV
`<img onerror>`, `<script>` and `=HYPERLINK(...)` gamertags render as text in the table and in the LED board captions. `"Comma, Name"` and `"The ""Pro"""` are now read correctly (F5 fixed).

### 3.4 CSP
Injected into the live page: inline `<script>`, `onerror=` handler, external script, inline `<style>`, external stylesheet. **All 5 blocked.**

### 3.5 Registration
| Test | Result |
|---|---|
| Server reply containing HTML and `onerror` | Page shows only the fixed success text |
| Server error 500 | Fixed error message, button re-enabled |
| DevTools: `required` removed, radio value changed to `=HYPERLINK(...)`, email type changed, name `=1+1` | Sent to the endpoint. **Client checks are bypassable** (expected; F1) |

### 3.6 Google Apps Script (`doPost`), code review
The script was copied into Node.js with a fake `SpreadsheetApp` and run against the same attacks Postman or curl could send. No real Sheet was touched.

| # | Request | Reply | Saved to the Sheet? |
|---|---|---|---|
| 1 | Empty name, email and game | `Error: Username is missing.` | No ✅ |
| 2 | Name of only spaces / missing parameters | `Error: Username is missing.` | No ✅ |
| 3 | `email=not-an-email` | `Error: Invalid email address.` | No ✅ |
| 4 | `game=Fortnite`, or `"Valorant "` with a space | `Error: Invalid game. Received: …` | No ✅ |
| 5 | `username==1+1` | Success | Yes, as `'=1+1` (stored as text) ✅ |
| 6 | `username=@SUM(A1)`, `email==x@y.co`, name with a leading tab + `=` | Success | Yes, all with a leading `'` ✅ |
| 7 | `<img src=x onerror=…>` as name | Success | Yes, as plain text (Sheets never runs HTML) ✅ |
| 8 | Valid registration | Success | Yes ✅ |
| 9 | 5,000-character name | Success | **Yes** ⚠️ (F11) |
| 10 | 4,000-character email | Success | **Yes** ⚠️ (F11) |
| 11 | Same valid registration again | Success | **Yes, a second row** ⚠️ (F12) |
| 12 | `game=<script>alert(1)</script>` | `Error: Invalid game. Received: <script>…` | No, but the input is echoed back (F13) |

The success reply starts with `Registration successful!`, which is exactly what `registration.js` checks for, so the website and the script agree.

### 3.7 Extra checks (spec 6.0 rubric)
| Check | Result |
|---|---|
| Horizontal scroll at 375 / 768 / 1440 px | None at any width |
| `prefers-reduced-motion: reduce` | 0 infinite animations running |
| `localStorage` / `sessionStorage` / cookies after clicking calendar and board | Empty |

---

## 4. Findings

| ID | Severity | Finding | Status |
|---|---|---|---|
| F1 | Medium | The Apps Script is the only real validation layer and was unverified. Anyone can POST directly (Postman, curl, DevTools). Risks: spam, invalid games, formula injection in Sheets. | **Fixed** (code review, 3.6): required name, email pattern, game allow-list and formula neutralization are in place. What remains is split into F11 to F13. |
| F2 | Low | Malformed `category` crashed the calendar and the payments. | **Fixed** (allow-list + separate loading chains) |
| F3 | Low | `registration.js` not in strict mode. | **Fixed** (ES modules are strict) |
| F4 | Low | Photo paths not validated in code. | **Fixed** (`safeImagePath`) |
| F5 | Low | CSV parser dropped quoted commas. | **Fixed** (`csv.js`) |
| F6 | Info | `console.log` in production. | **Fixed** |
| F7 | Info | No clickjacking protection (`frame-ancestors` can't be set in a meta CSP; GitHub Pages sends no headers). | Accepted (hosting limitation) |
| F8 | Info | The Apps Script URL is public. | Accepted (by design) |
| F9 | Low (new) | `isAllDay()` calls `activity.start.endsWith(...)`. If `start` is not a string, it throws, and because `initCalendar` and `renderOutreach` share one `.then`, both sections show "could not load". No security impact; only the team edits the file. | **Fixed.** `main.js` now filters activities with `hasValidStart()` (text and a real date) before sorting. Retested: passes. |
| F10 | Info (new) | `main:focus { outline: none; }` in `base.css`. It is the standard pattern for the skip-link target (`tabindex="-1"`), but `CLAUDE.md` says never use `outline: none` without a replacement. | **Accepted and documented.** A comment in `base.css` explains why: `<main>` is focused only by the skip link, which has its own visible focus style. |
| F11 | Low (new) | The Apps Script has no length limits. A 5,000-character name or a 4,000-character email is saved. Someone could fill the Sheet with huge rows. | **Open.** Reject names over 60 and emails over 100 characters (section 7). |
| F12 | Low (new) | No duplicate check and no throttling. The same registration can be sent many times, and a script could flood the Sheet with valid-looking rows. Apps Script does not see the sender's IP, so per-person rate limiting is not possible. | **Open.** Reject a repeated email + game pair, using `LockService` so two identical requests can't both pass (section 7). For heavy abuse, redeploy the script with a new URL. |
| F13 | Info (new) | The invalid-game error echoes the input (`Received: <script>…`). It is returned as `text/plain` and the website never displays the server's reply, so it can't run, but echoing input back is a bad habit. | **Open.** Return `Error: Invalid game.` without the input. |
| F14 | Info (new) | The Apps Script code is not in the repository, so it has no version history and reviewers can't see it. | **Open.** Add it as `apps-script/Code.gs` (documentation only, not loaded by the site). The Sheet ID isn't a password (the Sheet stays private), but it's cleaner to read it from **Script Properties** than to publish it. |

---

## 5. Confirm the deployed script (optional, writes real rows)

Section 3.6 tested the code you shared. To confirm the **deployed** version is the same code, run these against the real URL (the `action` in `index.html`), then delete the test rows. Expected results are for the current code.

```bash
curl -L -X POST "URL" -d "username=&email=&game="                                   # 1. Error: Username is missing.
curl -L -X POST "URL" -d "username=Test&email=not-an-email&game=Valorant"           # 2. Error: Invalid email address.
curl -L -X POST "URL" -d "username=Test&email=t@example.com&game=Fortnite"          # 3. Error: Invalid game.
curl -L -X POST "URL" -d "username==1%2B1&email=t@example.com&game=Valorant"        # 4. Success, saved as '=1+1
curl -L -X POST "URL" --data-urlencode "username=$(printf 'A%.0s' {1..5000})" -d "email=t@example.com&game=Valorant"   # 5. Success today (F11); Error after section 7
curl -L -X POST "URL" -d "username=Test&email=t@example.com&game=Valorant"          # 6. Success; a second run: duplicate today (F12), Error after section 7
```

Remember that the Apps Script only uses new code after **Deploy → Manage deployments → Edit → New version**. Saving the file is not enough.

---

## 6. What works well (for the defense)

- All data from JSON, CSV and the server is rendered with `textContent` via `el()`. The SVG icon is built with `createElementNS`, never an HTML string.
- Three validators guard every data value that becomes a URL: `safeHttpsUrl()` (links), `safeImagePath()` (photos), `hasFlyer()` (flyers).
- Strict CSP with no `'unsafe-inline'`; even injected `<style>` is blocked.
- Each data source fails on its own with a clear message.
- Nothing stored in the browser, nothing logged.
- Defense in depth on the form: HTML checks for the user, then the Apps Script validates again on the server (required name, email pattern, game allow-list) and neutralizes formula injection before writing to Sheets.

---

## 7. Recommended Apps Script changes (F11, F12, F13)

A tested version of `doPost` with the three fixes. It was run against the same cases as 3.6: a 5,000-character name, a 4,000-character email, a duplicate (also with different upper/lower case) and `<script>` as the game are all rejected; a valid registration and the same email for a different game are accepted.

```javascript
const SHEET_ID = "...";  // keep your current ID (or read it from Script Properties)
const ALLOWED_GAMES = ["Valorant", "League of Legends", "Smash Bros", "Pokemon Champions"];
const MAX_NAME = 60;
const MAX_EMAIL = 100;

// Spreadsheet formula injection: a value starting with = + - @ is stored as text
const safeText = value => /^[=+\-@]/.test(value) ? "'" + value : value;

function reply(text) {
    return ContentService.createTextOutput(text);
}

function doPost(e) {
    const name = (e.parameter.username || "").trim();
    const email = (e.parameter.email || "").trim().toLowerCase();
    const game = e.parameter.game || "";

    if (!name || name.length > MAX_NAME) {                      // F11
        return reply("Error: Name is missing or too long.");
    }
    if (email.length > MAX_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {   // F11
        return reply("Error: Invalid email address.");
    }
    if (!ALLOWED_GAMES.includes(game)) {
        return reply("Error: Invalid game.");                     // F13: no echo
    }

    // F12: one request at a time, so two identical submissions can't both pass the duplicate check
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) {
        return reply("Error: Server busy, try again.");
    }
    try {
        const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName("Registrations");
        // Columns: Date, Name, Email, Game. Same email + same game = already registered
        const duplicate = sheet.getDataRange().getValues()
            .some(row => String(row[2]).toLowerCase() === safeText(email) && row[3] === game);
        if (duplicate) {
            return reply("Error: Already registered for this game.");
        }
        sheet.appendRow([new Date(), safeText(name), safeText(email), game]);
    } finally {
        lock.releaseLock();
    }
    return reply("Registration successful! Thank you for registering.");
}
```

What each change does:
- **Length limits (F11):** `name.length > MAX_NAME` and `email.length > MAX_EMAIL` stop giant rows.
- **Lowercase email (F12):** `T@Example.com` and `t@example.com` count as the same person.
- **`LockService` (F12):** makes requests wait their turn. Without it, two identical requests arriving at the same moment could both see "no duplicate" and both be saved.
- **Duplicate check (F12):** reads the rows and rejects the same email + game pair. Fine for a club-sized Sheet.
- **No echo (F13):** the error no longer repeats what the attacker sent.
- **`finally`:** the lock is always released, even if writing to the Sheet fails.

The website needs no change: every error reply still starts with `Error:`, so `registration.js` shows its fixed error message.
