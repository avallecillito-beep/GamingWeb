# 🎮 Gaming Club's Hub

The official website of the **Gaming Club at Keiser University – Latin American Campus**.

**Live site:** [avallecillito-beep.github.io/GamingWeb](https://avallecillito-beep.github.io/GamingWeb/)

Final project for **COP2830 Web Development I (Fall 2026)**. The site uses zero frameworks: semantic HTML5, CSS3 with design tokens, and vanilla JavaScript (ES modules). It targets WCAG 2.1 AA and runs under a strict Content Security Policy.

---

## 🎯 Purpose: the problem we are solving

Student clubs at Keiser University – Latin American Campus have no informative website of their own. Their activities, board members, rules, fees and sign-ups are spread across Instagram posts and group chats, so new students can't find them in one place and officers repeat the same information every semester.

Our goal was a **web page template that any club can reuse**:

- **The same structure for every club:** board, activities calendar, rules, events, payments, outreach and registration.
- **Content in data files, not in the code:** each club edits `data/members.json` and `data/activities.json` (and its own Google Sheet) without touching HTML or JavaScript.
- **Its own look for each club:** every club has a different aesthetic, so all colors, gradients and effects live as design tokens in `css/themes.css`. A club changes the theme there and the whole site follows.

**This repository is the personalized Gaming Club edition.** The first version we built was the shared template (one page, `themes.css` tokens and JSON data). This version keeps that architecture and adds a custom gaming design for the Gaming Club, with visual styles by **Ing. Omar Quintanilla**. Another club would start from the same structure and data files, and replace the theme and the club-specific styling with its own.

**How another club would use it:** copy the repository, edit the two JSON files, its own Google Sheet and `css/themes.css`, and replace the section styles with its own design. The HTML and JavaScript stay the same.

---

## Contents
1. [Purpose](#-purpose-the-problem-we-are-solving)
2. [Features](#-features)
3. [Technologies](#️-technologies)
4. [Project structure](#-project-structure)
5. [How the site works](#️-how-the-site-works)
6. [Updating content (no coding needed)](#️-updating-content-no-coding-needed)
7. [Running locally](#-running-locally)
8. [Deployment and workflow](#️-deployment-and-workflow)
9. [Security](#-security)
10. [Red-team security audit (summary)](#-red-team-security-audit-summary)
11. [Accessibility](#-accessibility)
12. [Roadmap](#-roadmap)
13. [Developers and credits](#-developers-and-credits)

---

## ✨ Features

| Section | What it does | Data source |
|---|---|---|
| **Header** | Sticky header, mobile menu button, active link while scrolling, skip link. | Static HTML |
| **Hero** | Welcome, team photo with a holographic tilt, animated retro grid (canvas) and a games ticker. | Static HTML |
| **Executive Board** (`#EB`) | "Character select": portraits work as tabs (arrow keys, Home, End). The selected member shows position, favorite games and Instagram. | `data/members.json` |
| **Activities** (`#Calendar`) | Next-event card with a live countdown, monthly calendar (previous/next month, arrow-key navigation), schedule list for the month or a selected day, and a flyer pop-up when an event has one. Days are colored by category. | `data/activities.json` |
| **Room rules** (`#Rules`) | The club's rules, shown as a parchment that unrolls. | Static HTML |
| **Events** (`#Photos`) | 3D ring carousel of past events: drag, swipe or use the buttons. | `images/` |
| **Monthly payments** (`#Players`) | Ranked table (first to pay is #1) plus an LED dot board with three scenes (how many paid, first to pay, latest payment). Refreshes every 5 minutes. | Published Google Sheet (CSV) |
| **Outreach** (`#Outreach`) | Banner with the next outreach visit, or "No upcoming outreach is scheduled". | `data/activities.json` |
| **ESports registration** (`#ESports`) | Form with progress bars (Name, Email, Game) that sends without leaving the page and shows a success or error message. | Google Apps Script → Google Sheets |
| **Footer** | "Game over" credits screen with quick links and a "Continue?" back-to-top link. | Static HTML |
| **Pause animations** | Button that stops every animation (also stopped automatically with `prefers-reduced-motion`). | — |

The layout is mobile-first and is tested at about 375px (phone), 768px (tablet) and 1440px (desktop) with no horizontal scroll. Main breakpoints: `48rem` (768px) and `56rem` (896px).

---

## 🛠️ Technologies

| Technology | Purpose |
|---|---|
| HTML5 | Semantic structure (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<figure>`, `<aside>`, `<dialog>`, `<footer>`) |
| CSS3 | Design tokens (`:root`), Flexbox, Grid, animations, media queries |
| JavaScript (ES modules) | `fetch`, `async/await`, `import`/`export`, safe DOM building, event delegation, Canvas, Web Animations API, IntersectionObserver |
| JSON | Content that changes each semester |
| Self-hosted fonts | Space Grotesk and Pixelify Sans (`fonts/`, SIL OFL licenses included) |
| Google Sheets | Payments (published CSV) and ESports registrations |
| Google Apps Script | Receives the registration form, validates it on the server and saves it to Sheets |
| Git, GitHub, GitHub Pages | Version control, pull requests and hosting |

The site has no frameworks, libraries or CDNs, and loads no files from outside hosts except the Google endpoints. Adding a library first requires a **[DEPENDENCY RFC]** approved by the team (see `CLAUDE.md`).

---

## 📁 Project structure

```
GamingWeb/
├── index.html              the whole site (one page) + CSP meta tag
├── css/                    linked in page order (the order is the cascade)
│   ├── themes.css          :root design tokens ONLY
│   ├── base.css            fonts, page defaults, buttons, headings, reduced motion
│   ├── header.css   hero.css   board.css   calendar.css   rules.css
│   ├── events.css   payments.css   outreach-esports.css   footer.css
├── js/                     ES modules; index.html loads only main.js
│   ├── main.js             start-up: imports every module, loads the data
│   ├── helpers.js          shared helpers: el, loadJSON, sortByDate, safeHttpsUrl,
│   │                       safeImagePath, isAllDay, localDate, motionAllowed, whenVisible
│   ├── header.js           sticky header, mobile menu, active link
│   ├── board.js            Executive Board tabs        ← data/members.json
│   ├── calendar.js         calendar, schedule, flyers, countdown ← data/activities.json
│   ├── outreach.js         next outreach banner        ← data/activities.json
│   ├── payments.js         payments table + LED scenes ← Google Sheet CSV
│   ├── csv.js              CSV reader (handles quotes and commas)
│   ├── led-board.js        LED dot board drawing
│   ├── registration.js     ESports form                → Google Apps Script
│   ├── rules.js  gallery.js  retro-grid.js  holo-cards.js  credits.js  motion-toggle.js
├── data/
│   ├── members.json        Executive Board
│   └── activities.json     calendar, countdown and outreach events
├── images/                 photos, logo-web.png, controller
│   └── flyers/             event flyers used by the calendar pop-up
├── fonts/                  self-hosted .woff2 fonts + licenses
├── CLAUDE.md               rules for AI assistants (project constitution)
├── AUDIT.md                code-quality audit and open technical debt
├── SECURITY-AUDIT.md       red-team security audit (spec section 4.0)
└── README.md               this file
```

---

## ⚙️ How the site works

```
Browser loads index.html
   │
   └─ js/main.js (ES module: runs after the HTML is parsed, in strict mode)
         ├─ starts the interface: header, gallery, retro grid, holo cards,
         │  rules, credits, pause button, registration form
         ├─ loadJSON('data/members.json')    → renderMembers()            (own error message)
         ├─ loadJSON('data/activities.json') → sortByDate → initCalendar() + renderOutreach()
         └─ loadPayments() now and every 5 min
                fetch(published CSV) → parseCSV → parsePayments → table + LED board

On form submit (registration.js):
   preventDefault → FormData → fetch POST to Apps Script
   → Apps Script doPost: name required, email pattern, game must be one of the 4,
     formula-like values stored as text → appendRow to the "Registrations" sheet
   → replies "Registration successful!…" or "Error: …"
   → the page shows our own fixed success/error message
```

**Key ideas**
- **Modules:** each file says what it needs with `import` and what it offers with `export`. There are no global variables between files.
- **Safe DOM:** every element is created with `document.createElement` through the `el(tag, className, text)` helper in `helpers.js`. Text is set only with `textContent`. The site never uses `innerHTML`.
- **Untrusted data:** links go through `safeHttpsUrl()` (https only), photos through `safeImagePath()` (only `images/…`), and flyers through `hasFlyer()` (a plain filename in `images/flyers/`).
- **Calendar state:** `viewYear` and `viewMonth` hold the visible month. One click listener on `#Calendar` handles the month buttons, days, "Show whole month" and flyers (event delegation).
- **Countdown:** the next event that hasn't finished is shown; an event counts as "Happening now" for 2 hours (all-day events until midnight).
- **Payments ranking:** rows are sorted by date, rank = position + 1. If nothing changed since the last refresh, the table is not redrawn.
- **Registration:** the button is disabled while sending, and the page never displays the server's reply.

---

## ✏️ Updating content (no coding needed)

### Executive Board: `data/members.json`
```json
{
  "name": "Alexa Hawkins",
  "position": "President",
  "photo": "images/Alexa.jpeg",
  "games": [
    { "gname": "Celeste", "source": "https://store.steampowered.com/app/504230/Celeste/" }
  ],
  "instagram": "https://www.instagram.com/your_user/"
}
```
- The photo must be inside `images/` (`images/Name.jpeg` or `./images/Name.jpeg`), with no spaces in the file name, and end in `.jpg`, `.jpeg`, `.png`, `.webp` or `.avif`. Otherwise it is not shown.
- Every link must start with `https://`. Any other link is shown as plain text.
- `source` is optional: a game without it is shown without a link.

### Activities: `data/activities.json`
```json
{
  "title": "Overcooked Tournament",
  "category": "activity",
  "start": "2026-11-03T19:00:00",
  "location": "Gaming Room",
  "flyer": "overcooked-tournament.svg",
  "flyerAlt": "Overcooked tournament flyer, November 3 at 7 pm"
}
```
- `category` must be exactly `activity`, `outreach` or `closed`. Any other value is shown without a color. `closed` days are never used for the countdown.
- `start` uses the format `YYYY-MM-DDTHH:MM:SS`. Use `T00:00:00` for an all-day event.
- `flyer` and `flyerAlt` are optional. Put the image in `images/flyers/`; the file name must be lowercase letters, numbers and dashes (for example `my-event.png`).
- The order inside the file doesn't matter: JavaScript sorts the events by date.
- An event with a missing or invalid `start` is skipped (a warning appears in the DevTools console), so check the console after editing.

### JSON rules (one mistake breaks the file)
- No comma after the last item. No comments. Double quotes `"` only.
- File names must match exactly, including upper/lower case (GitHub Pages is case-sensitive).
- Check your JSON at [jsonlint.com](https://jsonlint.com) before you push.

### Payments: Google Sheet
- The treasurer edits the **private** tab.
- The **public** tab has two columns, Gamertag and Date (`YYYY-MM-DD` or `YYYY/MM/DD`). It is the only tab published as CSV.
- Never publish emails, receipts or the names of members who haven't paid.

---

## 🚀 Running locally

```bash
git clone https://github.com/avallecillito-beep/GamingWeb.git
cd GamingWeb
code .
```

Open `index.html` with the **Live Server** extension in VS Code, or run `python -m http.server` and open `http://localhost:8000`.

> ES modules and `fetch` do not work from `file://`. Double-clicking `index.html` gives a page with no board, calendar or payments. Always use a local server.

**Quick debugging (DevTools, F12)**
| Symptom | Likely cause |
|---|---|
| `SyntaxError: Unexpected token` | Broken JSON (trailing comma or missing quote) |
| `Could not load … (status 404)` | Wrong path, or upper/lower case doesn't match the file name |
| `The requested module … does not provide an export named …` | A function was renamed or not exported |
| `Failed to fetch` / CORS error on a module | Page opened as `file://` |
| `Refused to … Content Security Policy` | Inline code or a host that isn't allowed was added |

After a deploy, GitHub Pages can serve old files for about 10 minutes. Hard-refresh (Ctrl+Shift+R) before checking, and bump the `?v=` numbers in `index.html` when CSS or `main.js` change.

---

## ☁️ Deployment and workflow

- **Hosting:** GitHub Pages, branch `main`, folder `/ (root)`. Every merge into `main` updates the live site. Because the site lives under `/GamingWeb/`, all paths are relative (`images/x.png`, never `/images/x.png`).
- **Workflow:** feature branch → test locally → commit and push → pull request → review and merge into `main`.

---

## 🔒 Security

| Defense | How |
|---|---|
| **No HTML injection sinks** | No `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` or `new Function` |
| **Safe rendering** | `createElement` + `textContent` for all data from JSON, the CSV and the server. The Instagram icon is built with `createElementNS` |
| **Safe URLs from data** | `safeHttpsUrl()` (links, https only), `safeImagePath()` (photos), `hasFlyer()` (flyers). Every `target="_blank"` link has `rel="noopener noreferrer"` |
| **Content Security Policy** | `<meta>` tag in `index.html`: `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `img-src 'self'`, `object-src 'none'`, `base-uri 'self'`. Only Google hosts are allowed for `connect-src` and `form-action`. No `'unsafe-inline'` |
| **No inline code** | All JS in `js/`, all CSS in `css/`. No `onclick=`, no `style=""` |
| **No browser storage** | Nothing is saved in `localStorage`, `sessionStorage` or cookies |
| **No secrets** | No API keys or passwords in the repo. The Apps Script URL is public by design |
| **Strict mode** | Every script is an ES module, and modules always run in strict mode |

**Client vs server validation:** `required`, `type="email"` and the progress bars only help the user. Anyone can bypass them with DevTools, Postman or curl, so the Google Apps Script validates everything again on the server:

| Server check (Apps Script `doPost`) | Why |
|---|---|
| Name is required (spaces only count as empty) | No blank registrations |
| Email must match `name@domain.tld` | No fake or malformed emails |
| Game must be exactly one of the 4 offered games | No invented games, even if someone edits the radio values in DevTools |
| Values starting with `=`, `+`, `-` or `@` get a leading `'` | **Formula injection:** stops a "name" like `=HYPERLINK(...)` from running as a formula when an officer opens the Sheet |
| Fixed replies (`Registration successful!…` / `Error: …`) | The website checks the reply's start and never displays it |

Not yet in the script: length limits, a duplicate check and spam throttling (findings F11 and F12; a tested version is in section 7 of `SECURITY-AUDIT.md`). The script runs in the club's Google account. Its current code is below so it can be reviewed; the real Sheet ID is replaced with a placeholder on purpose (it is not a password, but there is no reason to publish it).

<details>
<summary><strong>Google Apps Script: <code>doPost</code> (current deployed version)</strong></summary>

```javascript
const SHEET_ID = "YOUR_SHEET_ID"; // real ID kept out of the public repository

function doPost(e) {

    const sheet = SpreadsheetApp
        .openById(SHEET_ID)
        .getSheetByName("Registrations");

    const name = (e.parameter.username || "").trim();
    const email = (e.parameter.email || "").trim();
    const game = e.parameter.game || "";

    const allowedGames = [
        "Valorant",
        "League of Legends",
        "Smash Bros",
        "Pokemon Champions"
    ];

    // Validate form data
    if (!name) {
        return ContentService.createTextOutput(
            "Error: Username is missing."
        );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return ContentService.createTextOutput(
            "Error: Invalid email address."
        );
    }

    if (!allowedGames.includes(game)) {
        return ContentService.createTextOutput(
            "Error: Invalid game. Received: " + game
        );
    }

    // Prevent spreadsheet formula injection
    const safeText = value =>
        /^[=+\-@]/.test(value) ? "'" + value : value;

    // Save registration
    sheet.appendRow([
        new Date(),
        safeText(name),
        safeText(email),
        game
    ]);

    // Confirmation
    return ContentService.createTextOutput(
        "Registration successful! Thank you for registering."
    );
}
```

**How it works:** Google calls `doPost(e)` for every POST to the script URL. `e.parameter` holds the form fields (`username`, `email`, `game`), the same names as the inputs in `index.html`. Each check returns an `Error:` reply and stops before anything is saved; only a request that passes all of them reaches `appendRow`, which adds one row (date, name, email, game) to the "Registrations" sheet.

**Deployment:** Deploy → Web app, *Execute as: Me*, *Who has access: Anyone* (the website's visitors are not signed in to Google). Because the script runs with the owner's permissions, the server checks are what keep bad data out. After editing the code, publish it with Deploy → Manage deployments → Edit → **New version**.

</details>

---

## 🛡️ Red-team security audit (summary)

**Requirement:** COP2830 specification, section 4.0. Full report: [`SECURITY-AUDIT.md`](SECURITY-AUDIT.md)
**First pass:** December 3, 2026 · **Rerun and Apps Script review:** December 4, 2026
**Method:** static scan of every file, a code review of the Apps Script run against 16 attack cases with a simulated Sheet, and 26 live tests (26/26 passing after the fixes) in headless Chrome against a local copy. No request reached the real Sheet or script.

| Area | Result |
|---|---|
| DOM XSS (script injection) | ✅ **Passed.** 0 of 20 payloads ran (JSON, CSV, flyer fields, server replies). |
| Unsafe sink methods | ✅ **Passed.** None found. |
| Content Security Policy | ✅ **Passed.** Inline/external scripts and styles and inline handlers were all blocked. 0 violations on a normal load. |
| Form bypass | ✅ **Mostly closed.** Client checks can be skipped (expected), but the Apps Script rejects empty names, bad emails and invented games, and neutralizes formula injection. Missing: length limits, duplicate check (F11, F12). |
| Local data leakage | ✅ **Passed.** Browser storage empty; nothing logged. |

| ID | Severity | Finding | Status |
|---|---|---|---|
| F1 | Medium | Apps Script validation unverified (spam, invalid games, formula injection in Sheets) | Fixed (code review: required name, email pattern, game allow-list, formula neutralization) |
| F2 | Low | Malformed `category` crashed the calendar and payments | Fixed |
| F3 | Low | `registration.js` not in strict mode | Fixed (ES modules) |
| F4 | Low | Photo paths not validated | Fixed (`safeImagePath`) |
| F5 | Low | CSV parser dropped quoted commas | Fixed (`csv.js`) |
| F6 | Info | `console.log` in production | Fixed |
| F7 | Info | No clickjacking protection (meta CSP limitation) | Accepted |
| F8 | Info | Apps Script URL is public | Accepted |
| F9 | Low | A non-string `start` in `activities.json` stopped the calendar and outreach | Fixed (`hasValidStart` in `main.js`) |
| F10 | Info | `main:focus { outline: none }` (skip-link target) | Accepted, explained in `base.css` |
| F11 | Low | Apps Script has no length limits (a 5,000-character name is saved) | Open |
| F12 | Low | No duplicate check or throttling (the same registration can be sent many times) | Open |
| F13 | Info | The invalid-game error echoes the input back (plain text, never shown by the site) | Open |
| F14 | Info | The Apps Script code is not in the repository | Open |

---

## ♿ Accessibility

- One `<h1>`; each section uses `<h2>`, and cards inside a section use `<h3>`.
- Skip link to the main content. Visible `:focus-visible` styles.
- Board portraits follow the WAI-ARIA tabs pattern; calendar days are real `<button>` elements with arrow-key navigation (roving tabindex).
- `aria-live` / `role="status"` on regions that change (schedule, carousel, form message).
- Meaningful `alt` text on photos; `alt=""` on decorative images and duplicated ticker items are `aria-hidden`.
- `prefers-reduced-motion` and the **Pause animations** button stop every animation.

---

## 🔮 Roadmap

- [ ] F11–F13: add length limits, a duplicate check and a non-echoing error to the Apps Script (tested code in `SECURITY-AUDIT.md`, section 7), then deploy a new version.
- [ ] F14: keep a copy of the Apps Script in the repo (`apps-script/Code.gs`), with the Sheet ID read from Script Properties.
- [ ] Delete unused images (`Logo.png`, `gamingcontroller.png`, `Ilustracion.jpeg`, `Mario.jpeg`) and the empty `package-lock.json` (see `AUDIT.md`).
- [ ] Skip the payments refresh while the tab is hidden.
- Future ideas: tournament brackets, event reminders, more galleries.

---

## 👨‍💻 Developers and credits

- **Fernando Arguello** and **Alexis Vallecillo**: concept, the reusable club template, architecture (`themes.css` tokens and JSON data), HTML structure and JavaScript.
- **Ing. Omar Quintanilla**: visual styles for this Gaming Club edition.

Keiser University – Latin American Campus · COP2830 Web Development I · Fall 2026

📱 Follow the club on Instagram: **[@gamingclub_lac](https://www.instagram.com/gamingclub_lac/)**

---

© 2026 Gaming Club's Hub. **Play. Compete. Connect.**
