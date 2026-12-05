# Code audit: Gaming Club website

Date: 2026-12-04. Scope: `index.html`, `css/`, `js/`, `data/`, `images/`.
Hosting: GitHub Pages (`main` branch, root), so there is no `vercel.json`: Pages cannot send custom headers, and the CSP lives in the `<meta>` tag.
Method: we read every JS file in full, scanned the CSS with scripts (unused classes, colors, `!important`, duplicate rules and unused tokens), validated the JSON, checked which images are referenced, then loaded the page at 375, 768 and 1440 px.

## 1. Fixed in this pass

| # | Problem | Why it matters | Fix |
|---|---------|----------------|-----|
| 1 | The "may we animate?" check was written 4 times with 4 names (`motionAllowed` in calendar.js, `runesAllowed`, `isPaused`, `boardIsStill`) | **DRY**: if the rule changes, someone fixes one copy and forgets three | One `motionAllowed()` in `js/data.js`, used everywhere |
| 2 | The "do this once when it scrolls into view" observer was copied 5 times (agenda, countdown card, payments table, rules scroll, footer credits) | Same logic, 8–10 lines each time | One helper `whenVisible(element, callback, options)` |
| 3 | `start.endsWith('T00:00:00')` (all-day test) appeared 4 times | A rule hidden in a string comparison | `isAllDay(activity)` |
| 4 | `"2026-12-02"` → local date was parsed twice in payments.js | Duplicate | `localDate(isoDay)` |
| 5 | The board portrait `<img>` was built twice, and `member.name.split(' ')[0]` was repeated | Duplicate | `buildPortrait()` and `firstName()` |
| 6 | Member `photo` paths from `members.json` were used without validation | CLAUDE.md: data files are untrusted | `safeImagePath()` only accepts `images/*.jpg/png/webp/avif` |
| 7 | `data.js` mixed brace styles (`{` on a new line) and had stray `};` after functions | Inconsistent style; `};` is an empty statement | One style (K&R), stray semicolons removed |
| 8 | `registration.js` mixed `"` and `'`, had a 45-line anonymous handler and repeated `textContent` + `className` pairs | Hard to read and defend | `submitRegistration()` and `showMessage(text, state)` |
| 9 | `calendar.js` called `markNextUp()` twice per render | Wasted work | Called once (inside `renderAgenda`) |
| 10 | The LED board ran `querySelector` + `getContext` on **every frame** | ~60 DOM lookups per second for no reason | Context cached in `board.context` |
| 11 | `getNextOutreach` lived in data.js while its only caller is in functions.js | Low cohesion | Moved next to `renderOutreach` |
| 12 | Table class `.Payments` (capitalized) | Every other class is kebab-case | Renamed `.payments-table` (HTML, CSS, JS) |
| 13 | `.button-outline` (3 rules) was not used anywhere | Dead code | Deleted |
| 14 | `!important` on two calendar legend dots | Specificity war | More specific selector, no `!important` (the 4 that remain are the standard `.visually-hidden` and reduced-motion cases) |
| 15 | 9 design tokens in `themes.css` were never used | Dead tokens make the palette look bigger than it is | Deleted (the 3 `--color-club-*` brand colors are kept as reference) |
| 16 | The Rules `<article>` was not indented | Readability | Re-indented |
| 17 | Each file had no header that says what it does | New readers get lost | Short header comment on every JS file |

Everything was checked in the browser: board tabs, calendar, countdown, agenda, payments table and LED board, carousel, rules parchment, credits roll and the pause button all work. There are no console errors and no horizontal scroll at 375, 768 or 1440. The ESports form was **not** submitted.

## 2. Technical debt still open (needs a team decision)

| Priority | Debt | Risk | Suggested fix |
|----------|------|------|---------------|
| High | **4 unused images are still deployed**: `Logo.png` (9.3 MB), `gamingcontroller.png` (1.8 MB), `Ilustracion.jpeg`, `Mario.jpeg` | Repo and deploy weight | Delete them if nobody needs them (the `-web` versions are the ones in use) |
| Low | **Cache busting by hand** (`?v=1` on each `<link>` and on `main.js`) | GitHub Pages caches files for 10 minutes (`max-age=600`), and modules imported by `main.js` have no `?v` | After a deploy, wait about 10 minutes or hard-refresh before checking; bump the `?v` numbers when CSS or `main.js` change |
| Low | **Payments refresh every 5 minutes even when the tab is hidden** | Useless requests | Skip when `document.hidden` |
| Low | **Empty `package-lock.json`** with no `package.json` | Noise | Delete |
| Low | `<span class="credits-spider">` is an empty element used only for decoration | CLAUDE.md prefers no empty wrappers | Could be a `::before` on the footer |

## 3. Second pass: structure (done)

| Debt | What changed |
|------|--------------|
| Global scripts that depend on load order | **ES modules.** `index.html` loads only `js/main.js` (`type="module"`). Each file says what it needs with `import` and what it offers with `export`. A missing export now fails loudly in the console instead of silently becoming `undefined`. Modules are strict mode and deferred by default |
| `presentation.js` (~850 lines, 8 jobs) | Split into `header.js`, `rules.js`, `gallery.js`, `retro-grid.js`, `holo-cards.js`, `led-board.js`, `motion-toggle.js` and `credits.js` |
| File names that did not say what is inside | `data.js` → `helpers.js` + `board.js`; `functions.js` → `main.js` (start-up) + `outreach.js` |
| `styles.css` (~3,700 lines) | Split into `base.css` + one file per section, linked in page order so the cascade is the same. A script checked that every CSS line from the old file is in the new files |
| CSV parsed with `split(',')` | New `js/csv.js` (RFC 4180): commas, quotes and line breaks inside quoted fields. Tested with 4 cases |
| CLAUDE.md out of date | It now describes `data/`, the CSS files, the modules and `AUDIT.md` |

### JS map

```
main.js            start-up: imports everything, loads the data
helpers.js         shared helpers (motion, observers, safe URLs, dates, el)
header.js          sticky header, mobile menu, active nav link
board.js           Executive Board tabs       ← data/members.json
calendar.js        calendar, agenda, countdown ← data/activities.json
outreach.js        next outreach banner        ← data/activities.json
rules.js           parchment + rune titles
gallery.js         3D ring carousel
retro-grid.js      hero canvas grid
holo-cards.js      card tilt and glare
payments.js        payments table              ← Google Sheet CSV
csv.js             CSV reader used by payments.js
led-board.js       LED dot board used by payments.js
registration.js    ESports form                → Google Apps Script
credits.js         footer credits roll
motion-toggle.js   "Pause animations" button
```

## 4. What is already good (keep it)

- Semantic HTML, one `<h1>`, correct heading order, labelled landmarks.
- No `innerHTML`/`eval`; all text goes through `textContent`; https-only links from data.
- CSP with `'self'`; external links use `rel="noopener noreferrer"`.
- Colors only through `:root` tokens (no raw colors in `styles.css`).
- Reduced motion and the pause button are respected by every animation.
- Event delegation in the menu, calendar, carousel, board and holo cards.
- Accessible widgets: WAI-ARIA tabs (board), roving tabindex (calendar), live regions (agenda, carousel, form).
