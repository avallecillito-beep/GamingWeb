# Gaming Club's Hub: Defense Prep

Course: Web Development I (COP2830), Fall 2026. Team: Fernando Arguello and Alexis Vallecillo.
Live site: https://avallecillito-beep.github.io/GamingWeb/ (GitHub Pages, branch `main`)

This is based on the files in your folder as of Dec 3, 2026. Nothing in the folder was changed.

---

## 1. The project in 60 seconds

Gaming Club's Hub is a single-page, zero-framework website for the Keiser University Latin American Campus Gaming Club. It shows the Executive Board, a monthly activities calendar, club rules, a photo carousel of past events, a monthly payment table, an outreach section and an ESports registration form.

Content that changes lives in **data**, not in the HTML:

- Executive Board and activities come from two JSON files that JavaScript loads with `fetch`.
- Payments come from a published Google Sheet (CSV).
- Registrations are sent by `fetch` POST to a Google Apps Script, which writes them into Google Sheets.

The site stays static, with no server of our own, so the club can keep it running after the class ends.

## 2. Tech stack and why

| Piece | Choice | Why |
|---|---|---|
| Markup | Semantic HTML5 (`header`, `nav`, `main`, `section`, `article`, `figure`, `aside`, `footer`, `ol`/`ul`, `button`) | Accessibility, SEO, and the course rule against div hacks |
| Styling | CSS3: custom properties, Flexbox, Grid (calendar), keyframe animation, media queries at 900px and 600px | No framework allowed |
| Design tokens | `css/themes.css` holds `:root` variables; `css/styles.css` holds everything else | Change the theme in one place |
| Scripting | Vanilla ES6+, `'use strict'`, `async/await`, `fetch`, event delegation | Course spec |
| Data | `data/members.json`, `data/activities.json`, Google Sheet CSV | Editable without touching code |
| Backend | Google Apps Script web app and Google Sheets | Server-side processing with no server to maintain |
| Hosting and workflow | Git, GitHub, GitHub Pages, branches (`main`, `calendar`, `eb_photos`, `countdown_outreach`) | Two developers working in parallel |

## 3. File map

```
index.html            one page, 7 nav sections, CSP meta tag
css/themes.css        :root tokens (colors, gradients, glows, calendar colors)
css/styles.css        layout, components, carousel, responsive rules
data/members.json     6 EB members: name, position, photo, games[{gname, source}], instagram
data/activities.json  12 activities: title, category (activity|outreach), start (ISO date), location
js/data.js            helpers: loadJSON, sortByDate, countByCategory, safeHttpsUrl, el(), buildMemberCard, renderMembers, getNextOutreach
js/calendar.js        month view: renderCalendar, initCalendar, showDayDetails, getActivitiesForDay
js/payments.js        loads the Sheet CSV, parses it, ranks it, renders the table
js/functions.js       entry point: on DOMContentLoaded loads data and calls everything
js/registration.js    form submit handler with feedback messages
```

Script load order in `<head>` is `data.js`, `calendar.js`, `payments.js`, `functions.js`, `registration.js`, all with `defer`. Helpers such as `el()` are defined first so the later files can use them. `defer` means the scripts run after the HTML is parsed, in order.

## 4. How each feature works

**Page load (`functions.js`).** On `DOMContentLoaded` it loads the activities (sorted by date) and the members, renders the EB cards, starts the calendar, and loads the payments. The payments reload every 5 minutes with `setInterval`. Everything is in a `try/catch`, so a failed fetch is logged instead of crashing the page.

**Executive Board (`data.js`).**

- `buildMemberCard` builds an `<article class="card">` containing a `<figure>`, an `<img>` and a `<figcaption>` with the name, role, game list and Instagram link.
- Elements are built with `document.createElement` through the small `el(tag, class, text)` helper, and text is set with `textContent`. The code never uses `innerHTML`.
- `safeHttpsUrl()` parses each link with `new URL()` and accepts only `https:`. A game with no link, such as Pokemon, renders as plain text.
- Every external link gets `target="_blank"` with `rel="noopener noreferrer"`.

**Calendar (`calendar.js`).**

- It keeps `viewYear` and `viewMonth` and starts on the current month.
- `firstWeekday = new Date(y, m, 1).getDay()` gives the leading empty cells.
- `new Date(y, m + 1, 0).getDate()` gives the number of days in the month (day 0 of the next month is the last day of this one).
- Each day is a real `<button>`, so the keyboard works.
- The first activity on a day sets the color class (`activity` or `outreach`).
- Prev and next buttons change the month and wrap the year at January and December.
- One click listener on the grid uses `event.target.closest('button.cal-day')`. That is **event delegation**, so there is one listener instead of about 30.
- Clicking a day shows the details in an `<aside aria-live="polite">`. Times show as "All day" when the timestamp ends in `T00:00:00`.

**Payments (`payments.js`).**

- `fetch` gets the published CSV, `parsePayments` splits it into lines, drops the header, and keeps only rows with a gamertag and a valid `YYYY-MM-DD` date (regex).
- Dates are normalised from `/` to `-`. Rows are sorted by date ascending, so rank 1 is the **earliest payer**.
- If the fetch fails the table shows "Payments are unavailable right now."; if the sheet is empty it shows "No payments yet."
- Only a public tab with gamertag and date is published. The rest of the sheet stays private.

**ESports registration (`registration.js`).**

- The submit handler calls `preventDefault()`, so the page does not reload.
- It builds `URLSearchParams` from `FormData`, disables the button, shows "Registering..." and POSTs to the Apps Script URL.
- Success is accepted only if `response.ok` and the reply text starts with "Registration successful!". Otherwise it shows an error message.
- `finally` re-enables the button. The status message sits in a `<p role="status">`, so screen readers announce it.
- The HTML also has `required`, `type="email"` and a disabled placeholder `<select>` option, so the browser validates before JavaScript runs.

**Photo carousel.** It is pure CSS. The set of images is duplicated inside two spans, and a `@keyframes scroll` animation moves the track from `0` to `-50%` forever. Because the second half is identical to the first, the loop looks seamless. The duplicate span is marked `aria-hidden="true"`.

**Outreach.** The only outreach event (Nov 14) has passed, so we skipped the countdown. See the notes in section 7.

## 5. Security and quality decisions to mention

- **Content Security Policy** `<meta>` in `index.html`. Scripts, styles and images are limited to `'self'`. `connect-src` and `form-action` allow only Google Docs and Apps Script hosts. `object-src 'none'` and `base-uri 'self'`.
- **No inline JS or CSS.** There are no `onclick` attributes and no `style=""`. This is why the CSP can block inline code.
- **No `innerHTML`, `eval`, or `document.write`.** Dynamic text goes through `textContent`, which prevents DOM XSS. Data from JSON and CSV is treated as untrusted.
- **URL allow-list** through `safeHttpsUrl`.
- **No personal data in `localStorage`.** Nothing is stored in the browser.
- **Accessibility:** semantic landmarks, labelled form fields, `aria-label` on the month arrows, `aria-live`, `role="timer"` and `role="status"`, visible `:focus-visible` styles, alt text on images, a `<noscript>` fallback.
- **Responsive:** Flexbox and Grid with media queries at 900px and 600px.
- **Design tokens:** almost all colors come from `:root` variables.
- **AI usage rules:** the repo has a `CLAUDE.md` that sets the rules for any AI assistant (semantic HTML only, no inline styles, no `innerHTML`, textContent only, zero frameworks, explain before changing). Be ready to say that you can explain and modify every line without AI.

## 6. Likely demo flow (about 3 minutes)

1. Open the live site and scroll the nav: EB, Activities, Rules, Events, Gamers, Outreach, ESports.
2. EB cards: hover, open an Instagram link, point out the game links that open Steam or the download pages.
3. Calendar: click through months, click a day with an activity (for example Dec 4, "24 Hours"), and click an empty day.
4. Resize the window to show the responsive layout.
5. Payments: add a row in the Google Sheet and show it appear after the refresh. Remember the published CSV can lag a few minutes.
6. Registration: submit the form and show the success message, then show the new row in the Sheet.
7. Open DevTools: the Network tab shows the JSON and CSV fetches, and the Console shows the logged data.

---

## 7. Weak spots, so you are not surprised

I read the code against the README and `CLAUDE.md`. These are the places a professor could push on:

1. **Outreach section is unfinished.** `index.html` still says "Loading next outreach..." with an empty `role="timer"` element, and nothing in JS fills it. `getNextOutreach()` exists in `data.js` but is never called. The README, however, claims a "dynamic countdown". Either be upfront that it was descoped (the only outreach already happened and the project was close to its deadline), or fix the page text and README before the defense.
2. **No `prefers-reduced-motion` rule.** The README claims "Reduced-motion support", but `styles.css` has no `prefers-reduced-motion` rule, and the carousel animates forever. That is a gap against WCAG and `CLAUDE.md`.
3. **`registration.js` has no `'use strict'`.** The other JS files do, and `CLAUDE.md` requires it.
4. **A few hard-coded colors** in `styles.css` (around lines 1158 to 1173, the form message states) instead of `:root` variables, which `CLAUDE.md` forbids. There is also an `outline: none` at line 1114. Check that it has a visible replacement.
5. **Payments CSV parsing is naive.** `line.split(',')` would break if a gamertag contained a comma or quotes.
6. **The calendar colors a day by its first activity only.** If two events fall on one day, the second color is not shown (the details panel does list both). The legend also has a "Closed" color, but no activity in the data uses it.
7. **Logo.png is about 9.7 MB**, and it is loaded in the header and the footer. That slows loading badly on mobile. Compressing or resizing it would help.
8. **The Apps Script URL is public** in the page source, so anyone can POST to it. This is normal for this approach, but validation and spam protection must live in the Apps Script.
9. **Typos in the Rules text:** "clealiness", "llimited", "controles", "Quite Hours". These are easy to fix before presenting.
10. **Docs mismatch.** `CLAUDE.md` mentions a `JSON/` folder and a Google Form, but the real folder is `data/` and the registration goes to an Apps Script. Unused images (`Mario.jpeg`, `Ilustracion.jpeg`) are also in the folder.
11. **The carousel's duplicated images have descriptive alt text.** The duplicate span is `aria-hidden`, so it is hidden from screen readers anyway. `CLAUDE.md` asks for `alt=""` on duplicated images.

---

## 8. Practice questions

Try answering out loud first. The suggested answers are short on purpose, since the professor will want your own words.

### A. Big picture and planning

**1. What problem does your website solve, and who uses it?**
It gives club members one place to see the officers, the schedule, the rules, who has paid and how to register for ESports, so officers do not repeat the same information in chats and on Instagram.

**2. Why did you build it without a framework?**
The course requires zero frameworks. It also made us learn the DOM, `fetch` and events directly. For a one-page site with six sections, a framework would add weight without much benefit.

**3. Why is the content in JSON files instead of HTML?**
The board and the calendar change every semester. Editing a data file is safer than editing markup, and the code stays the same. JSON is also easy to validate.

**4. How did you split the work between you and your partner?**
Describe your actual split. Mention the Git branches (`calendar`, `eb_photos`, `countdown_outreach`) and how you merged into `main`.

**5. What would you add or change with more time?**
Finish the outreach countdown, add `prefers-reduced-motion`, compress the logo, add filters to the calendar, and add an admin view. Pick two or three and explain why.

### B. HTML and accessibility

**6. Why `<section>`, `<article>` and `<figure>` instead of `<div>`?**
They describe the meaning of the content, so screen readers, search engines and other developers understand the structure. An EB card is a self-contained piece of content, so `<article>` fits. A photo with a caption is a `<figure>` with a `<figcaption>`.

**7. Why are the calendar days `<button>` elements?**
Buttons are focusable and work with Enter and Space by default. A clickable `<div>` would need extra JS and ARIA to do the same.

**8. What does `aria-live="polite"` do on the calendar info box?**
When the content changes, a screen reader announces it without interrupting what it is currently saying.

**9. What is `<noscript>` for?**
The EB cards and the outreach section are filled by JavaScript. If JS is disabled, the user sees a message pointing to Instagram instead of an empty gap.

**10. Why `lang="en"`, the viewport meta tag, and `label for=...`?**
`lang` helps screen readers pronounce the text. The viewport tag makes the page scale on mobile. `label for` links a label to its input, so clicking the label focuses the field and screen readers announce it.

**11. How is your heading structure organised?**
One `<h1>` in the hero, section titles as `<h2>`, member names as `<h3>`. Be ready to say if any part breaks this order.

### C. CSS

**12. What are CSS custom properties and why use `themes.css`?**
They are variables declared in `:root` and read with `var(--name)`. All colors, gradients and glows live in one file, so the whole theme can change by editing it.

**13. How did you build the calendar grid?**
CSS Grid with seven columns, one cell per day, with empty cells before day 1.

**14. Flexbox or Grid, and when did you use each?**
Grid for the calendar because it is two-dimensional. Flexbox for rows such as the nav, the EB cards and the footer, which are one-dimensional.

**15. How does the infinite carousel work?**
The images are duplicated, and a `translateX` animation moves the track from 0 to -50% in a loop. When the first copy has scrolled out, the second copy sits where the first began, so the jump is invisible. It uses no JavaScript.

**16. How is the site responsive?**
Fluid widths, Flexbox wrapping, and media queries at 900px and 600px that change the layout for tablet and phone.

**17. What does `:focus-visible` do?**
It shows a focus ring only when the user navigates with a keyboard, so keyboard users can see where they are without ugly rings on mouse clicks.

**18. What is `prefers-reduced-motion`, and is it in your site?**
It is a media query for users who ask their system to reduce animation. Be honest: it is not implemented yet, and the carousel and hover glows would be the first things to disable.

### D. JavaScript

**19. Walk me through what happens when the page loads.**
`defer` scripts run after parsing. `DOMContentLoaded` fires, `functions.js` loads both JSON files with `fetch`, renders the EB cards, starts the calendar, loads the payments, and refreshes them every 5 minutes.

**20. What is `async/await`, and why did you use it?**
`fetch` returns a Promise because the network is slow. `await` pauses that function until it resolves without blocking the page, and it reads like normal sequential code. Errors are handled with `try/catch`.

**21. Why check `response.ok` after `fetch`?**
`fetch` only rejects on network failure. A 404 or 500 still resolves, so we check `response.ok` and throw our own error.

**22. What is event delegation, and where did you use it?**
One listener on a parent handles clicks from its children. On the calendar grid, one listener uses `event.target.closest('button.cal-day')`. It is less code, and it keeps working when the grid is rebuilt every month.

**23. How does `new Date(year, month + 1, 0).getDate()` work?**
Day 0 of a month means the last day of the previous month. So month + 1 with day 0 is the last day of the current month, which is how many days it has.

**24. Why `textContent` and not `innerHTML`?**
`innerHTML` parses its input as HTML, so a malicious value in the data could inject a script. `textContent` treats everything as plain text. That is how we prevent DOM XSS.

**25. What does `safeHttpsUrl` do, and why is it needed?**
It parses the string with `new URL()`, returns the URL only if the protocol is `https:`, and returns `null` otherwise. That blocks `javascript:` links and plain `http:` links coming from a data file.

**26. What does `'use strict'` change?**
It turns silent mistakes into errors, for example using an undeclared variable.

**27. What do `replaceChildren` and the spread operator do in `renderMembers`?**
`replaceChildren(...nodes)` clears the container and inserts all the new nodes in one operation, which avoids duplicates and is more efficient than appending one by one. The spread turns the array from `map` into separate arguments.

**28. Why did you write the `el()` helper?**
Creating an element, setting its class and its text takes three lines each time. The helper does it in one, so the code is shorter and more consistent.

**29. How does `sortByDate` avoid changing the original array?**
It copies the array with `[...activities]` before calling `.sort()`, because `.sort()` changes the array in place.

**30. Why use `setInterval` for payments, and what is a downside?**
The page stays current without a reload. The downside is extra network requests while the tab stays open, and the published Sheet itself has a delay, so the data is not truly real time.

**31. How does the payment ranking work?**
Rows are filtered (valid gamertag and date), sorted by date with `localeCompare` (this works because the dates are ISO `YYYY-MM-DD`), and the rank is `index + 1`. So rank 1 is the person who paid first.

**32. What does the regex `/^\d{4}-\d{2}-\d{2}$/` do?**
It checks the date has exactly four digits, a dash, two digits, a dash and two digits, from start to end of the string. It filters out bad rows.

**33. Walk me through the registration submit handler.**
Stop the default submit, collect the form data, disable the button, show a pending message, POST with `fetch`, check the response text, show a success or error message, reset the form on success, and re-enable the button in `finally`.

**34. Why `preventDefault()` on the form?**
Without it the browser would navigate to the Apps Script URL. We want to stay on the page and show feedback ourselves.

**35. How do you validate the form?**
Layers: HTML attributes first (`required`, `type="email"`, a disabled placeholder option), then JS checks the server reply. The real validation must also happen in Apps Script, because client-side checks can be bypassed.

**36. Why is `registration.js` not using `'use strict'`, and is that a problem?**
Be honest: it was missed. The code does not rely on sloppy-mode behavior, but the rule says every script should have it. It is a one-line fix.

### E. Data and backend

**37. How does the ESports form reach Google Sheets?**
The form POSTs to a deployed Google Apps Script web app. The script reads the fields, validates them, appends a row to the Sheet and replies with a text message that starts with "Registration successful!". The page shows the result.

**38. Why Google Sheets and Apps Script instead of a real database?**
No server to host or pay for, officers already know Sheets, and the site stays on static GitHub Pages. The trade-off is limited scale and weaker validation than a real backend.

**39. How do you keep payment data private?**
Only a separate public tab with gamertag and payment date is published as CSV. Receipts and the rest of the sheet are not published. Payments themselves are not processed on the site: members deposit to the treasurer and send a receipt.

**40. What happens if the Sheet or the Apps Script is down?**
Payments show "Payments are unavailable right now." and the form shows an error telling the user to contact the club. The rest of the site still works, because the other data is local.

**41. Why is the Apps Script URL visible in the HTML? Is it a secret?**
It cannot be hidden on a static site, since the browser needs it. It is not a credential, but anyone can send requests to it, so the script should validate input and could add rate limiting or a simple check.

### F. Security

**42. What is a Content Security Policy and what does yours do?**
A header or meta tag that tells the browser which sources are allowed. Ours only allows our own scripts, styles and images, allows `fetch` and form posts only to Google hosts, blocks plugins, and fixes the `<base>` URL. That limits the damage if an injection ever happened.

**43. Why does the CSP force you to avoid inline scripts and styles?**
`script-src 'self'` blocks inline `<script>` and `onclick=`, and `style-src 'self'` blocks `style=""`. That is why all JS and CSS live in files.

**44. What is XSS and how did you prevent it?**
Cross-site scripting is when an attacker gets their code to run in someone else's page. We prevent DOM XSS by using `textContent` and `createElement` and never inserting data as HTML, we validate URLs, and the CSP adds a second layer.

**45. Why `rel="noopener noreferrer"` on external links?**
Without `noopener`, the new tab gets a reference to our window (`window.opener`) and could redirect it. `noreferrer` also stops sending our URL as the referrer.

### G. Git, deployment and process

**46. How do you deploy?**
GitHub Pages serves the `main` branch from the root. A push or merge to `main` rebuilds the live site automatically.

**47. Why use branches and pull requests?**
Two people can work on separate features (calendar, EB photos, countdown) without breaking `main`, which is the live site. Pull requests allow review before merging.

**48. Did you have merge conflicts? How did you handle them?**
Answer from your real experience. The Git history shows merges and a stash, so expect follow-up questions.

**49. How did you use AI in this project, and can you defend the code without it?**
Be direct: the repo has a `CLAUDE.md` that sets rules for AI and a mentor mode, where the AI explains and the team writes the code. Then show that you can explain `calendar.js`, `payments.js` and `registration.js` line by line.

### H. Gotcha questions

**50. Your README says there is a dynamic outreach countdown. Where is it?**
Answer honestly. The countdown was descoped because the only outreach event had already passed. The section currently has no live behavior, and the README should be updated to say so.

**51. Your README says you support reduced motion. Show me.**
Honest answer: it is not in the CSS yet. Say what you would add: a `@media (prefers-reduced-motion: reduce)` block that stops the carousel and the hover transitions.

**52. Why is the logo almost 10 MB?**
It was used at full size without optimisation. It is displayed at about 100px, so a resized and compressed copy would load much faster.

**53. What happens if two activities fall on the same day?**
The day cell takes the color of the first one, and clicking the day lists both. A better version would show a dot or split color for each category.

**54. What happens at midnight on New Year's, or when the user goes past December?**
The next button increments `viewMonth`. When it passes 11 it resets to 0 and increments `viewYear`, and the previous button does the reverse.

**55. If you had to add a new activity, which file do you edit and what else changes?**
Only `data/activities.json`: add an object with `title`, `category`, an ISO `start` date and `location`. No JS or HTML change is needed.

---

## 9. Last-minute checklist

- [ ] Open the live site on your phone and laptop and check nothing is broken.
- [ ] Make sure the Google Sheet is still published, and the Apps Script is still deployed and accessible.
- [ ] Decide what you will say about the outreach countdown and reduced motion.
- [ ] Be able to explain, without notes: the load sequence, event delegation, `textContent` vs `innerHTML`, the CSP and the registration flow.
- [ ] Know your partner's parts of the code as well as your own.
