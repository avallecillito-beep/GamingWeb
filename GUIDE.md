# Keiser Club Site Template (Gaming Club = first instance): answers + refactor guide

## Context
**Community need:** every Keiser University club or foundation should be able to have its own website showing its mission, vision, board, activities and what membership really means. The Gaming Club's site is the **first instance of a reusable template**: another club with beginner web skills copies the repo, edits **data files and color tokens, never the HTML/JS**, and deploys its own copy on Vercel.

What prompted this: the current site hard-codes Gaming Club content in `index.html`, the JS data is invalid, and the team needs to build DOM without `innerHTML`. Decisions so far: **data that changes lives in JSON or Google Sheets**, **registrations go to a Google Form behind the club's own styled form**, and **the team writes the code** (this file is concepts plus patterns, not finished files).

> Status: `CLAUDE.md` and the CSP `<meta>` tag (section 1) are already added. Everything else is the team's to implement.

---

## 0. Template architecture (the big idea)
**Rule:** HTML = empty skeleton, JS = engine, JSON = club content, `theme.css` = club look. A new club only touches the `club/` folder plus `images/`.

```
index.html          skeleton: <header>, <main> with empty <section id="about|board|calendar|countdown|leaderboard|join|gallery">, <footer>
styles.css          layout & components; uses ONLY var(--…) tokens; generic class names
theme.css           ONLY :root { --color-…; --font-… }   ← each club edits this
js/dom.js           el() helper
js/data.js          loadJSON(), loadCSV()
js/render-*.js      renderAbout, renderBoard, renderCalendar, renderCountdown, renderLeaderboard, renderGallery
js/form.js          join/registration form → Google Form
js/main.js          reads club.json, calls only the renderers whose section is enabled
club/club.json      identity + settings + which sections are on
club/members.json   board members
club/activities.json  calendar + countdown events
images/             logo, photos
README.md           "Make your club's site in 10 steps" (for beginners)
CLAUDE.md           constitution from the spec
vercel.json         security headers
```

**`club/club.json`** (example for Gaming Club):
```json
{
  "name": "Gaming Club",
  "tagline": "Play. Compete. Connect.",
  "logo": "images/Logo.png",
  "heroImage": "images/esports.jpeg",
  "mission": "…", "vision": "…",
  "about": ["What being a member means…", "What being on the EB means…"],
  "rules": ["You shall pay membership on time…", "…"],
  "instagram": "https://www.instagram.com/gamingclub_lac/",
  "memberTagsLabel": "Main Games",
  "countdownType": "outreach",
  "sections": { "about": true, "board": true, "calendar": true, "rules": true,
                "countdown": true, "gallery": true, "leaderboard": true, "join": true },
  "gallery": [ { "src": "images/vr.jpeg", "alt": "Members trying VR headsets at the fall event" } ],
  "leaderboardCsv": "https://docs.google.com/spreadsheets/d/e/…/pub?gid=…&output=csv",
  "joinForm": {
    "title": "ESports Tryouts – Register now!",
    "action": "https://docs.google.com/forms/d/e/FORM_ID/formResponse",
    "fields": [
      { "label": "Name",  "type": "text",   "name": "entry.111", "required": true },
      { "label": "Email", "type": "email",  "name": "entry.222", "required": true },
      { "label": "Game",  "type": "select", "name": "entry.333", "options": ["Valorant","League of Legends","Smash Bros","Pokemon Champions"] }
    ]
  }
}
```
How it generalizes:
- **Different clubs, different structures:** a section whose flag is `false` is removed from the page by `main.js` (`section.remove()`) and its nav link is removed too. That means the nav is built from `sections` as well. A book club turns off `leaderboard`; a foundation turns off `join` or points it at a volunteer form.
- **Generic names:** "games" becomes `tags` in `members.json`, with the heading taken from `memberTagsLabel` ("Main Games", "Favorite Books", "Major"…). CSS classes become neutral: `.ebsgames` → `.member-tags`, `#ESports` → `#join`, `#Players` → `#leaderboard`, `#Outreach` → `#countdown` (the label comes from `countdownType`).
- **The join form is built from JSON** (`fields` array → `label` + `input`/`select` via `el()`), so each club plugs in its own Google Form IDs without touching HTML.
- **Look:** `theme.css` holds only the color/font tokens you already have in `:root`. Swapping that file re-brands the whole site, which is the payoff of the token architecture the rubric grades. Don't set colors from JSON with JS. Keeping them in CSS respects the "no inline styles" rule.
- **Page `<title>` and meta description** are set from `club.json` with `document.title = …`.
- **Keep the gaming-flavored visuals** (neon gradient, controller) inside `theme.css`/optional images, so the base template stays neutral.
- **Safety for editors:** `main.js` validates each JSON before rendering (required keys present, URLs start with `https:`, image paths start with `images/`). If something's wrong, it shows a clear message on the page, e.g. "club.json: member 3 is missing 'name'", instead of a blank site. This is beginner-friendly and is also part of your security story.
- **Distribution:** in GitHub repo Settings, tick **"Template repository"**. Another club clicks **Use this template** → edits `club/` and `images/` → imports into Vercel (section 3). The README walks them through it, including how to make their own Google Form/Sheet and get the `entry.` IDs.
- Use of the Keiser name/logo: check the university's student-organization branding rules before shipping the template with Keiser marks.

Everything below (sections 1–4) still applies. Read "members.json/activities.json" as `club/…`, and the Gaming-specific sections as examples of the generic ones.

---

## 1. Answers to your questions

### What is the CSP meta tag?
A **Content Security Policy** is a list of rules telling the browser which sources may load scripts, styles, images, frames, etc. If an attacker injects `<script>` or an `onclick=` into your page, the browser refuses to run it. That's why the spec grades it under XSS defense. It goes in `<head>` of every HTML page, before any `<script>`:

```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self'; script-src 'self'; style-src 'self';
               img-src 'self'; connect-src 'self' https://docs.google.com;
               form-action https://docs.google.com; base-uri 'self'; object-src 'none'">
```
- `'self'` = only files from your own site. So: **no inline `<script>` blocks, no `style="..."`, no `onclick=`**. Everything lives in `.js`/`.css` files (the spec requires this anyway).
- `connect-src 'self'` is what lets `fetch('data/members.json')` work.
- The `docs.google.com` entries allow exactly two outside things: downloading the published payments CSV (`connect-src`) and sending the ESports form to Google Forms (`form-action`). Everything else from outside is blocked.
- `frame-ancestors` (anti-clickjacking) is **ignored in a meta tag**. Send it as a real header from Vercel (section 3).

### What does `fetch` mean here?
`fetch()` is the browser's built-in way to download a file from JavaScript. Right now your data is a JSON string pasted inside `data.js`. Instead:
1. Move the data into real files: `data/members.json`, `data/activities.json`.
2. JS downloads and parses them:
```js
async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Could not load ${path}: ${res.status}`);
  return res.json();            // parses the JSON for you
}
```
Editing a semester = edit the `.json` file, push, and Vercel redeploys. No HTML changes.
⚠ `fetch` **does not work when opening `index.html` by double-click (`file://`)**. Use VS Code Live Server (already set to port 5501 in `.vscode/settings.json`) or `python -m http.server`.

### How do we do the server/client storage?
Three different things:
| Need | Where it lives | How |
|---|---|---|
| Club content (members, activities, payments list) | **Your repo** as JSON files | `fetch`. The EB edits the file. Read-only for visitors. |
| ESports applications | **Google Form → its linked Sheet tab** | A Google Form writes every submission as a new row into a Sheet automatically ("Form Responses" tab). You don't need to create a CSV or JSON yourself; the Sheet *is* the table of applicants. Point it at the same spreadsheet as Payments (Form → Responses → Link to Sheets → existing spreadsheet) and it becomes another tab. A static website can't write into a Sheet by itself: that would need a secret key, and any key in front-end JS is public. Google Forms is the "server" that does the writing for you. `form.php` gets deleted. See the decision in section 1b. |
| Small per-visitor things (e.g. "last calendar month viewed", form draft) | **Browser `localStorage`** | `localStorage.setItem('calMonth', '2026-12')`. **Never** store personal data (emails, names) there. It's unencrypted and readable by any script on the page. Spec item "secure client-side storage" = store only non-sensitive data, validate whatever you read back (`JSON.parse` in `try/catch`), and render it with `textContent`. |

### Payments / "Top Gamers" table: one Google Sheet, two audiences
Goal: the EB sees everyone (paid and unpaid). The website shows a live leaderboard of payers, who are also the giveaway pool. Members can tell who's missing because their name isn't on the list.
- **Tab `Payments` (private):** full name, student email, month, paid yes/no, date paid. Only the EB has access. Nothing here is ever published.
- **Tab `Public` (published):** a formula pulls **only** `gamertag, rank, date paid` for rows where paid = yes, e.g. `=QUERY(Payments!A:F,"select C, F, E where D = 'Yes' order by E",1)`.
- Google Sheets → File → Share → **Publish to web → only the `Public` tab → CSV**. You get a URL like `https://docs.google.com/spreadsheets/d/e/…/pub?gid=…&output=csv`.
- The site `fetch`es that CSV, splits it into rows, and builds the `<tbody>` with `el('tr')`/`el('td', {text})`. That's "real time": the site updates when the EB edits the Sheet (Google caches for about 5 minutes). Re-fetch every few minutes with `setInterval` if you want it to refresh without a page reload.
- CSP: add `https://docs.google.com` to `connect-src`.
- Why not publish the unpaid list: anything on the site is readable by **anyone on the internet** and gets indexed. Listing "who owes money" by full name publicly can break school/club rules (check the student-organization handbook). Showing **only payers, by gamertag**, gets you the same peer pressure and doesn't expose anyone. Add one line to the membership contract saying payers' gamertags appear on the leaderboard (consent).

### 1b. ESports form: keep your styled form, send it to Google Forms (decided)
**Concept:** a Google Form has a hidden "receive" address (`…/formResponse`). Every question has a field ID like `entry.123456789`. If your own HTML form sends fields with those names to that address, Google stores them as if someone had used its form, so they land in the Sheet tab.

Setup (no code):
1. Create the Google Form with the same questions: Name (short answer), Email (short answer, with **response validation → email**), Game (dropdown with the same 4 options *spelled exactly the same*). Set all to required.
2. Responses → Link to Sheets → your existing club spreadsheet → new tab.
3. ⋮ → **Get pre-filled link** → fill dummy answers → copy link. It shows each `entry.XXXX` ID. Form ID = the part between `/d/e/` and `/viewform`.

HTML changes: `action="https://docs.google.com/forms/d/e/FORM_ID/formResponse" method="post"`. Inputs get `name="entry.111"` etc. Option `value`s become the game names (`"Valorant"`), not `1-4`, because Google matches the text. Add `<p id="form-status" role="status"></p>` for messages.

JS (`js/form.js`) pattern:
```js
form.addEventListener('submit', async e => {
  e.preventDefault();                       // stay on our page
  const data = new FormData(form);
  const name = data.get('entry.111').trim();
  if (name.length < 2 || name.length > 60) return showStatus('Please enter your name.');
  // email: input type=email already checks format; also check length
  // game: must be one of the allowed list
  btn.disabled = true;
  try {
    await fetch(form.action, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(data) });
    showStatus('Registered! See you at tryouts.'); form.reset();
  } catch { showStatus('Could not send. Check your connection and try again.'); }
  finally { btn.disabled = false; }
});
function showStatus(msg) { status.textContent = msg; }   // textContent, never innerHTML
```
Things you must be able to explain in the defense:
- **`mode: 'no-cors'`:** Google won't let other sites read its reply, so the response is "opaque". The browser sends the data, but your JS can't tell if Google accepted it. A network error still lands in `catch`. Check the Sheet once after deploying to confirm entries arrive.
- **Form bypass (spec section 4):** the JS checks are for user experience only. Anyone can skip them and post straight to Google. The *real* validation is the Google Form's own required fields, email validation and fixed dropdown options. Say this in your red-team report.
- **No JS?** Because `action` points to Google, the form still submits (the user just lands on Google's "response recorded" page). That's progressive enhancement.
- **CSP:** `connect-src 'self' https://docs.google.com; form-action https://docs.google.com`.
- If someone changes or deletes a question in the Google Form, its `entry.` ID changes and the site breaks. Write the IDs in a comment in `form.js`.

---

## 2. Building DOM without `innerHTML` (the core pattern)
Use `document.createElement` + `textContent` + `append`. `textContent` treats everything as plain text, so a name like `<img onerror=...>` shows up as text and never runs. That's the XSS defense the spec grades.

Small helper the whole project can reuse (put it in `js/dom.js`):
```js
'use strict';
function el(tag, { className, text, attrs = {} } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;          // safe
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}
```
To clear a container: `container.replaceChildren();` (no `innerHTML = ''`).

### 2a. Executive Board cards from `members.json`
Keep **the exact same markup/classes** your CSS already styles (`article.card > figure > img.ebsimg + figcaption > h3.ebsname, p.ebsrole, ul.ebsgames, a.insta`) so no CSS changes are needed.
```js
function memberCard(m) {
  const games = el('ul', { className: 'ebsgames' },
    m.games.map(g => el('li', {}, [
      el('a', { text: g.name, attrs: { href: g.url, target: '_blank', rel: 'noopener noreferrer' } })
    ])));
  return el('article', { className: 'card' }, [
    el('figure', {}, [
      el('img', { className: 'ebsimg', attrs: { src: m.photo, alt: `${m.name}, ${m.position}` } }),
      el('figcaption', {}, [
        el('h3', { className: 'ebsname', text: m.name }),
        el('p',  { className: 'ebsrole', text: m.position }),
        games,
        el('a', { className: 'insta', text: 'Instagram',
                  attrs: { href: m.instagram, target: '_blank', rel: 'noopener noreferrer' } })
      ])
    ])
  ]);
}
// usage: ebSection.replaceChildren(...members.map(memberCard));
```
Only allow `https:` URLs from JSON (check `new URL(url).protocol === 'https:'`). Otherwise a `javascript:` link is a stored-XSS hole. Then delete the 6 hard-coded `<article>`s in `index.html:41-141`, leaving an empty `<section id="EB">`.

### 2b. JSON shape (valid JSON: **no trailing commas, no comments, every string/date quoted**)
For "missing info", use `""` or `null`, not a dangling comma.
```json
// data/members.json
[
  { "name": "Alexa Hawkings", "position": "President", "photo": "images/Alexa.jpeg",
    "instagram": "https://www.instagram.com/lex.hawkmar/",
    "games": [ { "name": "Celeste", "url": "https://store.steampowered.com/app/504230/Celeste/" } ] }
]
// data/activities.json
[
  { "title": "24 Hour Challenge", "type": "activity", "place": "Gaming Room",
    "start": "2026-12-04T19:00:00", "description": "" },
  { "title": "Toy Drive", "type": "outreach", "place": "Campus Plaza",
    "start": "2026-12-12T10:00:00", "description": "" },
  { "title": "Room closed – Holidays", "type": "closed", "place": "", "start": "2026-12-24T00:00:00", "description": "" }
]
```
Use ISO dates (`YYYY-MM-DDTHH:MM:SS`). `04-12-2026` is ambiguous (April or December?), and `new Date()` parses ISO reliably. `type` matches your legend: `activity` / `closed` / `outreach`.

### 2c. Outreach countdown (filter → find next → tick)
```js
function nextOutreach(activities, now = new Date()) {
  return activities
    .filter(a => a.type === 'outreach' && new Date(a.start) > now)
    .sort((a, b) => new Date(a.start) - new Date(b.start))[0] ?? null;
}
function startCountdown(event, outputEl) {
  const target = new Date(event.start).getTime();
  const tick = () => {
    const ms = target - Date.now();
    if (ms <= 0) { outputEl.textContent = 'Happening now!'; clearInterval(id); return; }
    const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24,
          m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    outputEl.textContent = `${d}d ${h}h ${m}m ${s}s`;
  };
  tick(); const id = setInterval(tick, 1000);
}
```
HTML in `#Outreach`: `<h3 id="outreach-title"></h3> <p id="outreach-place"></p> <time id="outreach-countdown"></time>`. Set `datetime` with `setAttribute('datetime', event.start)`. Accessibility: **don't** put `aria-live` on the per-second counter (screen readers would read it every second). Use a visually hidden summary updated once a minute if you want it announced. If `nextOutreach` returns `null`, show "Next outreach coming soon".

### 2d. Calendar (same data, `type` drives the colour)
Your CSS already expects: `li.cal-day` (+ `.empty`, `.today`, `.activity`, `.closed`, `.clickable`, `.selected`) with a `<button>` inside clickable days.
```js
const state = { year: 2026, month: 11 /* 0-based */, selected: null };

function renderCalendar(activities) {
  const first = new Date(state.year, state.month, 1);
  const daysInMonth = new Date(state.year, state.month + 1, 0).getDate();
  calTitle.textContent = first.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(el('li', { className: 'cal-day empty', attrs: { 'aria-hidden': 'true' } }));
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${state.year}-${String(state.month + 1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const events = activities.filter(a => a.start.startsWith(iso));
    const li = el('li', { className: 'cal-day' });
    if (isToday(iso)) li.classList.add('today');
    if (events.length) {
      li.classList.add('clickable', events.some(e => e.type === 'closed') ? 'closed' : 'activity');
      li.append(el('button', { text: String(day), attrs: { type: 'button', 'data-date': iso,
               'aria-label': `${day}: ${events.map(e => e.title).join(', ')}` } }));
    } else li.textContent = day;
    cells.push(li);
  }
  calGrid.replaceChildren(...cells);
}
```
**Event delegation** (spec requirement): one listener on the parent instead of one per day:
```js
calGrid.addEventListener('click', e => {
  const btn = e.target.closest('button[data-date]');
  if (!btn) return;
  state.selected = btn.dataset.date;
  showDayInfo(state.selected);        // builds <p>s inside #cal-info with el()/textContent
});
document.querySelector('.cal-header').addEventListener('click', e => {
  const btn = e.target.closest('.cal-nav'); if (!btn) return;
  state.month += btn.id === 'cal-next' ? 1 : -1;
  if (state.month > 11) { state.month = 0; state.year++; }
  if (state.month < 0)  { state.month = 11; state.year--; }
  renderCalendar(activities);
});
```
This is the "DOM state engine" the rubric means: **state object → render function → event updates state → re-render**. Being able to explain this loop is what the Live Defense part (10%) tests.

### 2e. Startup file `js/main.js`
```js
'use strict';
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const [members, activities] = await Promise.all([
      loadJSON('data/members.json'), loadJSON('data/activities.json')]);
    renderMembers(members); renderCalendar(activities);
    const next = nextOutreach(activities); /* fill #Outreach, startCountdown */
  } catch (err) {
    // show a friendly message in the page with textContent; console.error(err)
  }
});
```
Load with `<script src="js/dom.js" defer></script>` etc. at the end of `<head>` (or `type="module"` and `import`/`export`, which are strict mode automatically). Remove `<script src="web1.js">`. `cards.html` can stay as your test page, but fix its paths (`js/...`).

---

## 3. Deploying on Vercel (static site, no build step)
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

---

## 4. Remaining fixes from the audit (team checklist)
- Add root `CLAUDE.md` with the 4 constitution rules from the spec (section 3).
- Replace the carousel `<div>`s (`index.html:202-203`) with e.g. `<figure class="carousel"><ul class="carousel-track">…`, and put `alt=""` on the `aria-hidden` duplicate set.
- `@media (prefers-reduced-motion: reduce)` → stop the carousel animation and hover scaling. Add a pause on hover/focus (`animation-play-state: paused`).
- Visible `:focus-visible` outlines (inputs, calendar buttons, links). Don't use `outline: none` without a visible replacement.
- Member names → `h3`. Move "Executive Board" `<h2>` inside `#EB`'s section. Remove the `<h2>` from the table `<caption>`.
- Footer link: add `rel="noopener noreferrer"`.
- CSS: delete the duplicated blocks (~lines 1086-1134), the stray `.section-title { margin:0 }` (line 985), `#Payments` → `.Payments`, `white` → token.
- Weekday label colour fails AA contrast (3.39:1). Use a lighter purple token.
- Phone: let `.nav-links` wrap (`flex-wrap: wrap`) at ≤600px.
- Fix typos and the wrong game links (RDR2, Pokémon Champions).
- Red-team audit (spec section 4): before submitting, ask an AI agent to attack the DOM code (XSS via JSON fields, `javascript:` URLs, localStorage contents, form bypass), and save the report in the repo (e.g. `SECURITY_AUDIT.md`).

## Verification
- **Template test (the most important one):** copy the repo, change only `club/*.json`, `theme.css` and `images/` into a fake "Book Club" with `leaderboard` and `countdown` set to `false`. The site must render correctly, with those sections and their nav links gone, without touching any HTML/JS. Break a JSON on purpose and confirm the friendly error message appears.
- `python -m http.server` (or Live Server) → open the site; Console shows no errors and no CSP violations.
- Paste each JSON file into a JSON validator (or `JSON.parse` in the console). It must parse.
- XSS test: temporarily set a member name to `<img src=x onerror=alert(1)>`. It must appear as plain text, with no alert.
- Calendar: next/previous across Dec→Jan changes the year. Clicking a highlighted day fills `#cal-info`. Works with keyboard (Tab + Enter).
- Countdown: set an outreach 2 minutes ahead, watch it reach "Happening now!". With no future outreach, the fallback text shows.
- DevTools device toolbar at 375 / 768 / 1440 px: no horizontal scroll.
- ESports form: submit a test entry → a row appears in the Sheet's responses tab; the empty/invalid name shows the status message; works with JS disabled (lands on Google's page).
- Payments: edit the private tab → within ~5 min the leaderboard on the site updates; unpaid rows and emails never appear in the CSV URL.
- After the Vercel deploy: repeat the checks on the live URL, plus securityheaders.com and Lighthouse.
