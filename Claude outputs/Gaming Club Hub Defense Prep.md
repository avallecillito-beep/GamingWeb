# Gaming Club's Hub: Defense Prep

Course: Web Development I (COP2830), Fall 2026. Team: Fernando Arguello, Alexis Vallecillo and Ing. Omar Quintanilla.
Live site: https://avallecillito-beep.github.io/GamingWeb/ (GitHub Pages, branch `main`)

First written Dec 3, 2026. **Updated Dec 4, 2026 for the redesign:** the JavaScript is now ES modules with new file names, the CSS is one file per section, and several features changed (3D carousel, countdown, reduced motion). The old → new name table is in section 3.

---

## 1. The project in 60 seconds

Gaming Club's Hub is a single-page, zero-framework website for the Keiser University Latin American Campus Gaming Club. It shows the Executive Board, a monthly activities calendar with a countdown to the next event, the room rules, a 3D carousel of past events, a monthly payments leaderboard, the next outreach visit and an ESports registration form.

Content that changes lives in **data**, not in the HTML:

- Executive Board and activities come from two JSON files that JavaScript loads with `fetch`.
- Payments come from a published Google Sheet (CSV).
- Registrations are sent by `fetch` POST to a Google Apps Script, which writes them into Google Sheets.

The site stays static, with no server of our own, so the club can keep it running after the class ends.

## 2. Tech stack and why

| Piece | Choice | Why |
|---|---|---|
| Markup | Semantic HTML5 (`header`, `nav`, `main`, `section`, `article`, `figure`, `aside`, `footer`, `ol`/`ul`, `button`, `dialog`) | Accessibility, SEO, and the course rule against div hacks |
| Styling | CSS3: custom properties, Grid, Flexbox, `clamp()`, keyframe animation, 3D transforms, media queries in `rem` | No framework allowed |
| Design tokens | `css/themes.css` holds the `:root` variables; every other CSS file reads them | Change the theme in one place |
| Scripting | Vanilla ES6+ **ES modules** (`import`/`export`, strict mode by default), `async/await`, `fetch`, event delegation, Web Animations API, `<canvas>` | Course spec, no globals between files |
| Data | `data/members.json`, `data/activities.json`, Google Sheet CSV | Editable without touching code |
| Backend | Google Apps Script web app and Google Sheets | Server-side processing with no server to maintain |
| Hosting and workflow | Git, GitHub, GitHub Pages, branches and pull requests | Several developers working in parallel |

## 3. File map

```
index.html                 one page, CSP meta tag, loads 11 stylesheets and 1 module
css/themes.css             :root tokens (colors, gradients, glows, type scale)
css/base.css               fonts, page defaults, buttons, section headings, reduced-motion rules
css/header.css             sticky header and mobile menu
css/hero.css               title screen, retro grid, holo photo, games ticker
css/board.css              Executive Board "character select"
css/calendar.css           next-event countdown, calendar, schedule, flyer dialog
css/rules.css              game parchment
css/events.css             3D ring carousel
css/payments.css           LED board and leaderboard table
css/outreach-esports.css   outreach banner and ESports form
css/footer.css             "Game over" credits screen
data/members.json          6 EB members: name, position, photo, games[{gname, source}], instagram
data/activities.json       12 activities: title, category (activity|outreach|closed), start (ISO), location, optional flyer
js/main.js                 entry point: imports every module, starts them, loads the data
js/helpers.js              shared helpers: loadJSON, sortByDate, isAllDay, localDate, safeHttpsUrl, safeImagePath, el, motionAllowed, whenVisible
js/board.js                Executive Board tabs: renderMembers, buildRosterTab, buildMemberPanel, initBoardSelect
js/calendar.js             initCalendar, renderCalendar, renderAgenda, openFlyer, initNextEvent (countdown)
js/outreach.js             renderOutreach, getNextOutreach
js/payments.js             loadPayments, parsePayments, renderPayments, buildScenes
js/csv.js                  parseCSV: reads the Sheet CSV, quotes included
js/led-board.js            showScoreScenes: the LED dot board on a canvas
js/registration.js         initRegistration, submitRegistration, updateReadySteps, showMessage
js/header.js               initHeader, initMobileMenu, initActiveLink
js/gallery.js              initEventGallery: 3D ring carousel
js/rules.js                initRuleScroll: parchment unroll and rune titles
js/retro-grid.js           initRetroGrid: hero canvas grid
js/holo-cards.js           initHoloCards: card tilt and glare
js/credits.js              initCreditsRoll: footer credits roll
js/motion-toggle.js        initMotionToggle: "Pause animations" button
```

### Old name → new name

| Before (Dec 3) | Now |
|---|---|
| `js/data.js` (helpers + EB + `getNextOutreach`) | `js/helpers.js` + `js/board.js`; `getNextOutreach` moved to `js/outreach.js` |
| `js/functions.js` (entry point) | `js/main.js` |
| `buildMemberCard` (one card per member) | `buildRosterTab` (portrait button) + `buildMemberPanel` (profile panel) |
| `countByCategory` | removed (it was never used) |
| `showDayDetails`, `getActivitiesForDay` | `renderAgenda(monthActivities, day)` |
| Five `<script defer>` tags | One `<script type="module" src="js/main.js">` |
| `css/styles.css` | `css/base.css` + one file per section (list above) |
| `line.split(',')` in `parsePayments` | `parseCSV` in `js/csv.js` |

**How the scripts load.** `index.html` has one tag: `<script type="module" src="js/main.js">`. A module is deferred automatically (it runs after the HTML is parsed) and is always in strict mode. Each file says what it needs with `import { el } from './helpers.js'` and what it offers with `export function ...`. If a name is missing, the browser shows an error right away, instead of the old global-variable bugs that depended on load order. A module needs a server: open the site through GitHub Pages or a local server, not by double-clicking `index.html`.

**How the styles load.** `themes.css` first, then `base.css`, then the section files in page order. The order of the `<link>` tags is the cascade, so it is the same as the old single file.

## 4. How each feature works

**Page load (`main.js`).** It adds the `js` class to `<html>`, starts the parts that need no data (header, menu, carousel, retro grid, holo cards, rules, credits, pause button, form), then `loadContent()` loads `members.json`, `activities.json` (sorted by date) and the payments. Each load has its **own** `.catch`, so if one fails the others still work and that section shows its own message. Payments refresh every 5 minutes with `setInterval` (`PAYMENTS_REFRESH_MS`).

**Executive Board (`board.js`).**

- It is a "character select": a row of portrait buttons and one profile panel per member. It follows the **WAI-ARIA tabs pattern** (`role="tablist"`, `role="tab"`, `role="tabpanel"`, `aria-selected`, `aria-controls`).
- Only the selected tab is in the Tab order (`tabIndex` 0, the others -1). Arrow keys move between portraits and wrap at the ends; Home and End jump to the first and last.
- One click listener on the roster (event delegation) uses `event.target.closest('[role="tab"]')`.
- Elements are built with `document.createElement` through `el(tag, class, text)`, and text is set with `textContent`. The code never uses `innerHTML`.
- `safeHttpsUrl()` accepts only `https:` links. `safeImagePath()` accepts a photo only if it is an image inside `images/`. A game with no link, such as Pokémon, shows as plain text.
- Every external link gets `target="_blank"` with `rel="noopener noreferrer"`.

**Calendar (`calendar.js`).**

- It keeps `viewYear` and `viewMonth` and starts on the current month.
- `firstWeekday = new Date(y, m, 1).getDay()` gives the leading empty cells.
- `new Date(y, m + 1, 0).getDate()` gives the number of days in the month (day 0 of the next month is the last day of this one).
- Each day is a real `<button>` with an `aria-label` such as "Friday, December 4, 2026, Activity".
- The color class comes from an **allow-list** (`CATEGORY_LABELS`: activity, outreach, closed). A category that is not in the list is ignored, so bad data cannot add a random CSS class.
- **Event delegation:** one click listener on the whole Activities section uses `event.target.closest('button')` for the arrows, the days, "Show whole month" and "View flyer".
- **Keyboard:** the arrow keys move between days (roving `tabindex`), Enter or Space selects one.
- The schedule (`renderAgenda`) lists the month or the chosen day inside a `<section aria-live="polite">`. Times show as "All day" when `isAllDay()` sees a start at `T00:00:00`.
- An event with a `flyer` file gets a "View flyer" button that opens a native `<dialog>`.
- **Next event countdown** (`initNextEvent`): it finds the first activity that has not ended (skipping "Room closed") and counts down days, hours, minutes and seconds every second. For 2 hours after the start it says "Happening now".

**Payments (`payments.js`, `csv.js`, `led-board.js`).**

- `fetch` gets the published CSV. `parseCSV` reads it character by character and knows when it is inside quotes, so a gamertag like `"Smith, Jr"` stays in one cell.
- `parsePayments` drops the header row and keeps only rows with a gamertag and a valid `YYYY-MM-DD` date (regex). Dates are normalised from `/` to `-`.
- Rows are sorted by date ascending, so rank 1 is the **earliest payer**. The top three get gold, cyan and purple.
- `localDate()` builds the date in local time so "2026-12-02" never shows as Dec 1.
- The LED board is a `<canvas>`: each scene (how many paid, who paid first, the month) is drawn on a hidden canvas, and every lit dot flies to its place.
- If the fetch fails the table shows "Payments could not load. Refresh the page or ask a board member."; if the sheet is empty it shows "No payments yet."
- Only a public tab with gamertag and date is published. The rest of the sheet stays private.

**ESports registration (`registration.js`).**

- The game is chosen with radio buttons inside a `<fieldset>` with a `<legend>`.
- Three bars (Name, Email, Game) light up as each part becomes valid (`updateReadySteps`).
- `submitRegistration` calls `preventDefault()`, so the page does not reload. It builds `URLSearchParams` from `FormData`, disables the button, shows "Submitting registration…" and POSTs to the Apps Script URL.
- Success is accepted only if `response.ok` and the reply text starts with "Registration successful!". Otherwise it shows an error message.
- `finally` re-enables the button. `showMessage` writes into a `<p role="status">`, so screen readers announce it.
- The HTML also has `required` and `type="email"`, so the browser validates before JavaScript runs.

**Events carousel (`gallery.js`, `events.css`).** A 3D ring: every photo card sits on a cylinder with `rotateY(i × step) translateZ(radius)` in CSS, and JavaScript turns the whole ring with the Web Animations API (`rotate`). The buttons, the arrow keys, a click on a side card, or a drag/swipe turn it. Only the front card is exposed to screen readers, and a hidden `role="status"` announces "3 of 7: VR game night". All photos load when the carousel gets close to the screen (`whenVisible`). Without JavaScript it falls back to a scrollable row.

**Outreach (`outreach.js`).** `renderOutreach` shows the next outreach visit (date, time and place). If there is none, it says "No upcoming outreach is scheduled."

**Motion.** Every animation checks `motionAllowed()`: it is off when the system asks for reduced motion (`prefers-reduced-motion`) or when the visitor presses "Pause animations" (WCAG 2.2.2). The CSS has matching `@media (prefers-reduced-motion)` blocks.

## 5. Security and quality decisions to mention

- **Content Security Policy** `<meta>` in `index.html`. Scripts, styles and images are limited to `'self'`. `connect-src` and `form-action` allow only Google Docs and Apps Script hosts. `object-src 'none'` and `base-uri 'self'`. GitHub Pages cannot send HTTP headers, so the `<meta>` tag is the only option.
- **No inline JS or CSS.** There are no `onclick` attributes, no `style=""` and no `element.style`. Animations use classes or the Web Animations API. This is why the CSP can block inline code.
- **No `innerHTML`, `eval`, or `document.write`.** Dynamic text goes through `textContent`, which prevents DOM XSS. Data from JSON and CSV is treated as untrusted.
- **Allow-lists:** `safeHttpsUrl` for links, `safeImagePath` for photos, `CATEGORY_LABELS` for calendar categories, and a file-name regex for flyers.
- **No personal data in `localStorage`.** Nothing is stored in the browser, and nothing is logged to the console.
- **Accessibility:** skip link, semantic landmarks, one `<h1>`, labelled form fields, WAI-ARIA tabs for the board, roving `tabindex` in the calendar, a native `<dialog>`, `aria-live` and `role="status"`, visible `:focus-visible` styles, alt text on images, reduced motion and a pause button.
- **Responsive:** Grid, Flexbox and `clamp()`, with breakpoints in `rem` (30, 40, 48, 56 and 60 rem). Checked at 375, 768 and 1440 px with no horizontal scroll.
- **Design tokens:** every color comes from a `:root` variable in `themes.css`.
- **Code quality:** shared logic lives once in `helpers.js` (`motionAllowed`, `whenVisible`, `el`, …) and is imported, never copied. See `AUDIT.md`.
- **AI usage rules:** the repo has a `CLAUDE.md` that sets the rules for any AI assistant (semantic HTML only, no inline styles, no `innerHTML`, textContent only, zero frameworks, explain before changing). Be ready to say that you can explain and modify every line without AI.

## 6. Likely demo flow (about 3 minutes)

1. Open the live site and use the nav: Board, Activities, Rules, Events, Payments, Outreach, Join ESports.
2. Board: pick portraits with the mouse and with the arrow keys, open an Instagram link, point out the game links.
3. Activities: show the countdown, click through months, click a day with an activity (for example Dec 4, "24 Hours"), and open a flyer.
4. Events: turn the 3D ring with the buttons, the arrow keys and a drag.
5. Resize the window to show the responsive layout. Press "Pause animations".
6. Payments: add a row in the Google Sheet and show it appear after the refresh. Remember the published CSV can lag a few minutes.
7. Registration: fill the form, show the bars lighting up, submit, then show the new row in the Sheet.
8. Open DevTools: the Network tab shows the modules, the JSON and the CSV fetches. The Console is clean.

---

## 7. Weak spots, so you are not surprised

1. **Server-side validation is unverified.** Anyone can POST to the Apps Script URL directly, so validation must live in the Apps Script. See `SECURITY-AUDIT.md`, finding F1 and its section 5 tests.
2. **The calendar colors a day by its first activity only.** If two events fall on one day, the schedule lists both but the day shows one color.
3. **Modules need a server.** Opening `index.html` from the disk (`file://`) does not run the JavaScript. Always demo from the live site or a local server.
4. **Cache.** GitHub Pages caches files for about 10 minutes. After a merge, wait or hard-refresh before checking. The `?v=` numbers in `index.html` must go up when a CSS file or `main.js` changes.
5. **The CSS order matters.** The `<link>` order in `index.html` is the cascade. Moving a link can change which rule wins.
6. **Unused images are still in the repo** (`Logo.png` 9.3 MB, `gamingcontroller.png`, `Ilustracion.jpeg`, `Mario.jpeg`). The page loads the small `logo-web.png` and `gamingcontroller-web.png` instead.
7. **Payments refresh every 5 minutes even when the tab is hidden.**
8. **The Apps Script URL is public** in the page source. This is normal for this approach.
9. **No clickjacking protection** (`frame-ancestors` cannot be set in a `<meta>` CSP on GitHub Pages). Low impact: there is no login or payment on the page.
10. **There is a lot of motion.** Be ready to explain `motionAllowed()`, the pause button and the reduced-motion media queries.

---

## 8. Practice questions

Try answering out loud first. The suggested answers are short on purpose, since the professor will want your own words.

### A. Big picture and planning

**1. What problem does your website solve, and who uses it?**
It gives club members one place to see the officers, the schedule, the rules, who has paid and how to register for ESports, so officers do not repeat the same information in chats and on Instagram.

**2. Why did you build it without a framework?**
The course requires zero frameworks. It also made us learn the DOM, `fetch`, events, canvas and animations directly. For a one-page site, a framework would add weight without much benefit.

**3. Why is the content in JSON files instead of HTML?**
The board and the calendar change every semester. Editing a data file is safer than editing markup, and the code stays the same. JSON is also easy to validate.

**4. How did you split the work between you?**
Describe your actual split. Mention the Git branches and pull requests, and how you merged into `main`.

**5. What would you add or change with more time?**
Validation in the Apps Script, several colors on a day with two events, pausing the payments refresh when the tab is hidden, and an admin view. Pick two or three and explain why.

### B. HTML and accessibility

**6. Why `<section>`, `<article>` and `<figure>` instead of `<div>`?**
They describe the meaning of the content, so screen readers, search engines and other developers understand the structure. A member profile is a self-contained piece of content, so `<article>` fits. A photo with a caption is a `<figure>` with a `<figcaption>`.

**7. Why are the calendar days `<button>` elements?**
Buttons are focusable and work with Enter and Space by default. A clickable `<div>` would need extra JS and ARIA to do the same.

**8. What does `aria-live="polite"` do on the schedule?**
When the content changes, a screen reader announces it without interrupting what it is currently saying.

**9. What does the page show if JavaScript does not run?**
The HTML already contains fallback text ("Enable JavaScript to view board profiles.", "Enable JavaScript to use the calendar."), the rules and the photos. The carousel falls back to a scrollable row. JavaScript replaces those messages when it loads.

**10. Why `lang="en"`, the viewport meta tag, and `label for=...`?**
`lang` helps screen readers pronounce the text. The viewport tag makes the page scale on mobile. `label for` links a label to its input, so clicking the label focuses the field and screen readers announce it.

**11. How is your heading structure organised?**
One `<h1>` in the hero, section titles as `<h2>`, member names, rules and calendar panels as `<h3>`, and the schedule date and event names as `<h4>` and `<h5>`.

### C. CSS

**12. What are CSS custom properties and why use `themes.css`?**
They are variables declared in `:root` and read with `var(--name)`. All colors, gradients and glows live in one file, so the whole theme can change by editing it.

**13. How did you build the calendar grid?**
CSS Grid with seven columns, one `<li>` per day, with empty cells before day 1.

**14. Flexbox or Grid, and when did you use each?**
Grid for two-dimensional layouts (calendar, board, footer). Flexbox for rows that wrap (nav, legend, footer links).

**15. How does the 3D carousel work?**
Each card gets `rotateY(i × 360°/n) translateZ(radius)`, so the cards stand on a cylinder. The ring is turned with the CSS `rotate` property through the Web Animations API. A `turn` counter that never wraps lets the ring keep turning forward from the last photo to the first.

**16. How is the site responsive?**
Fluid widths with `min()` and `clamp()`, Grid and Flexbox wrapping, and media queries in `rem` that change the layout for tablet and phone.

**17. What does `:focus-visible` do?**
It shows a focus ring only when the user navigates with a keyboard, so keyboard users can see where they are without rings on mouse clicks.

**18. What is `prefers-reduced-motion`, and is it in your site?**
It is a media query for users who ask their system to reduce animation. Yes: the CSS stops the loops and transitions, and JavaScript checks `motionAllowed()` before every animation. There is also a "Pause animations" button.

**19. Why are there eleven CSS files, and does their order matter?**
One file per section, so each part is easy to find. The order matters: the `<link>` order is the cascade, so it follows the page order, like the old single file.

### D. JavaScript

**20. Walk me through what happens when the page loads.**
The module `main.js` runs after the HTML is parsed. It starts the parts that need no data, then `loadContent()` fetches both JSON files and the CSV. Each one fills its section and has its own error message. The payments refresh every 5 minutes.

**21. What is an ES module, and why did you switch to modules?**
A file that shares code with `export` and receives it with `import`. Before, five scripts shared global names and depended on their load order. Now each file lists exactly what it uses, a missing name fails loudly, and modules are strict and deferred by default.

**22. What is `async/await`, and why did you use it?**
`fetch` returns a Promise because the network is slow. `await` pauses that function until it resolves without blocking the page, and it reads like normal sequential code. Errors are handled with `try/catch`.

**23. Why check `response.ok` after `fetch`?**
`fetch` only rejects on network failure. A 404 or 500 still resolves, so we check `response.ok` and throw our own error.

**24. What is event delegation, and where did you use it?**
One listener on a parent handles clicks from its children with `event.target.closest(...)`. We use it in the calendar, the board, the menu, the carousel and the holo cards. It is less code, and it keeps working when the content is rebuilt.

**25. How does `new Date(year, month + 1, 0).getDate()` work?**
Day 0 of a month means the last day of the previous month. So month + 1 with day 0 is the last day of the current month, which is how many days it has.

**26. Why `textContent` and not `innerHTML`?**
`innerHTML` parses its input as HTML, so a malicious value in the data could inject a script. `textContent` treats everything as plain text. That is how we prevent DOM XSS.

**27. What do `safeHttpsUrl` and `safeImagePath` do?**
`safeHttpsUrl` parses the string with `new URL()` and returns it only if the protocol is `https:`, which blocks `javascript:` and `http:` links. `safeImagePath` only accepts an image file inside `images/`. Both treat the JSON as untrusted.

**28. Why don't the files say `'use strict'` anymore?**
ES modules are always in strict mode, so the line is not needed.

**29. What do `replaceChildren` and the spread operator do in `renderMembers`?**
`replaceChildren(...nodes)` clears the container and inserts all the new nodes in one operation. The spread turns the arrays from `map` into separate arguments.

**30. Why did you write the `el()` helper?**
Creating an element, setting its class and its text takes three lines each time. The helper does it in one, so the code is shorter and consistent.

**31. What do `motionAllowed()` and `whenVisible()` do?**
`motionAllowed()` returns false if the system asks for reduced motion or the visitor paused animations. `whenVisible(element, callback)` runs the callback once, the first time the element scrolls into view, with an `IntersectionObserver`. Both live in `helpers.js` so that logic is written once.

**32. How does `sortByDate` avoid changing the original array?**
It copies the array with `[...activities]` before calling `.sort()`, because `.sort()` changes the array in place.

**33. Why use `setInterval` for payments, and what is a downside?**
The page stays current without a reload. The downside is extra requests while the tab stays open, and the published Sheet itself has a delay, so the data is not truly real time.

**34. How does the payment ranking work?**
Rows are filtered (valid gamertag and date), sorted by date with `localeCompare` (this works because the dates are ISO `YYYY-MM-DD`), and the rank is `index + 1`. So rank 1 is the person who paid first.

**35. Why did you write your own CSV parser instead of `split(',')`?**
`split(',')` breaks a cell that contains a comma, like `"Smith, Jr"`. `parseCSV` reads one character at a time and remembers whether it is inside quotes. It also turns `""` into one quote and accepts `\n` and `\r\n` line endings.

**36. What does the regex `/^\d{4}-\d{2}-\d{2}$/` do?**
It checks the date has exactly four digits, a dash, two digits, a dash and two digits, from start to end of the string. It filters out bad rows.

**37. Walk me through the registration submit handler.**
Stop the default submit, collect the form data, disable the button, show a pending message, POST with `fetch`, check the response text, show a success or error message, reset the form on success, and re-enable the button in `finally`.

**38. Why `preventDefault()` on the form?**
Without it the browser would navigate to the Apps Script URL. We want to stay on the page and show feedback ourselves.

**39. How do you validate the form?**
Layers: HTML attributes first (`required`, `type="email"`, a required radio group), then JS checks the server reply. The real validation must also happen in Apps Script, because client-side checks can be bypassed.

**40. How does the countdown know which event is next?**
The activities are sorted by date, so `findNextEvent` takes the first one that has not ended and is not "Room closed". An all-day event ends at midnight; any other ends 2 hours after it starts. Every second the remaining time is split into days, hours, minutes and seconds.

**40b. How do the holo cards know if you are using a mouse or a finger?**
They read `event.pointerType` on each pointer event (`'mouse'`, `'pen'` or `'touch'`). With a mouse every card follows the pointer at any window width; with a finger the card follows only while you press it. We first used a media query (`min-width: 56rem` and `pointer: fine`), but it turned the effect off in a narrow or zoomed desktop window even with a real mouse. Asking the event is more accurate than guessing from the screen size. If the user turns on "reduce motion", nothing tilts.

**40c. Why is the tilt smooth and cheap?**
Each card has only two held animations (tilt and glare), and we change their keyframe with `effect.setKeyframes()` instead of creating a new animation on every mouse move. The mouse can fire 120+ events a second, so the events only save the target, and `requestAnimationFrame` moves the card once per frame, covering part of the remaining distance each time (a lerp). An earlier version created two animations per move; they piled up and the page got slow.

### E. Data and backend

**41. How does the ESports form reach Google Sheets?**
The form POSTs to a deployed Google Apps Script web app. The script reads the fields, appends a row to the Sheet and replies with a text message that starts with "Registration successful!". The page shows the result.

**42. Why Google Sheets and Apps Script instead of a real database?**
No server to host or pay for, officers already know Sheets, and the site stays on static GitHub Pages. The trade-off is limited scale and weaker validation than a real backend.

**43. How do you keep payment data private?**
Only a separate public tab with gamertag and payment date is published as CSV. Receipts and the rest of the sheet are not published. Payments themselves are not processed on the site.

**44. What happens if the Sheet or the Apps Script is down?**
Payments show "Payments could not load. Refresh the page or ask a board member." and the form shows an error telling the user to contact the club. The rest of the site still works, because each load has its own error handling.

**45. Why is the Apps Script URL visible in the HTML? Is it a secret?**
It cannot be hidden on a static site, since the browser needs it. It is not a credential, but anyone can send requests to it, so the script should validate input and could add rate limiting.

### F. Security

**46. What is a Content Security Policy and what does yours do?**
A header or meta tag that tells the browser which sources are allowed. Ours only allows our own scripts, styles and images, allows `fetch` and form posts only to Google hosts, blocks plugins, and fixes the `<base>` URL. That limits the damage if an injection ever happened.

**47. Why does the CSP force you to avoid inline scripts and styles?**
`script-src 'self'` blocks inline `<script>` and `onclick=`, and `style-src 'self'` blocks `style=""`. That is why all JS and CSS live in files, and animations use classes or the Web Animations API.

**48. What is XSS and how did you prevent it?**
Cross-site scripting is when an attacker gets their code to run in someone else's page. We prevent DOM XSS by using `textContent` and `createElement` and never inserting data as HTML, we validate URLs, image paths and categories, and the CSP adds a second layer.

**49. Why `rel="noopener noreferrer"` on external links?**
Without `noopener`, the new tab gets a reference to our window (`window.opener`) and could redirect it. `noreferrer` also stops sending our URL as the referrer.

### G. Git, deployment and process

**50. How do you deploy?**
GitHub Pages serves the `main` branch from the root. A merge to `main` rebuilds the live site automatically. All paths are relative because the site lives in the `/GamingWeb/` subfolder.

**51. Why use branches and pull requests?**
Several people can work on separate features without breaking `main`, which is the live site. Pull requests allow review before merging.

**52. Did you have merge conflicts? How did you handle them?**
Answer from your real experience.

**53. How did you use AI in this project, and can you defend the code without it?**
Be direct: the repo has a `CLAUDE.md` that sets rules for AI and a mentor mode, where the AI explains and the team decides. Then show that you can explain `calendar.js`, `payments.js`, `csv.js` and `registration.js` line by line.

### H. Gotcha questions

**54. What happens if two activities fall on the same day?**
The day cell takes the color of the first one, and clicking the day lists both. A better version would show a dot for each category.

**55. What happens when the user goes past December?**
The arrow builds `new Date(viewYear, viewMonth + 1, 1)`, and JavaScript rolls the month over into the next year. The previous arrow does the reverse.

**56. If you had to add a new activity, which file do you edit and what else changes?**
Only `data/activities.json`: add an object with `title`, `category`, an ISO `start` date and `location` (and optionally a `flyer` file in `images/flyers/`). No JS or HTML change is needed.

**57. If the page is blank after a merge, what do you check first?**
The Console: a module error such as "does not provide an export named …" stops all the JavaScript. Then the Network tab for a 404 (a file not committed, or a name with the wrong upper/lower case, because GitHub Pages is case-sensitive).

**58. Why did the back photos of the carousel need special loading?**
The photos use `loading="lazy"`, and the browser never treats cards turned away in 3D as visible, so they stayed empty. `whenVisible` switches all of them to eager loading when the carousel gets close.

---

## 9. Last-minute checklist

- [ ] Open the live site on your phone and laptop and check nothing is broken (hard-refresh after the last merge).
- [ ] Make sure the Google Sheet is still published, and the Apps Script is still deployed and accessible.
- [ ] Run the Apps Script tests in `SECURITY-AUDIT.md` section 5, or decide what you will say about server-side validation.
- [ ] Be able to explain, without notes: the module load sequence, event delegation, `textContent` vs `innerHTML`, the CSP, the CSV parser and the registration flow.
- [ ] Know your partners' parts of the code as well as your own.
