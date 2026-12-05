# Front-End System Constitution (CLAUDE.md)

Project: Keiser University Gaming Club website. This repository is the Gaming Club edition of the club template; keep it Gaming Club only.
Background: the project started as a reusable template for every Keiser LAC club (same page structure, design tokens in `css/themes.css`, content in `data/*.json`). Another club copies the repo, edits the two JSON files, its Google Sheet and `themes.css`, and replaces the section styles with its own design; the HTML and JavaScript stay the same. This edition adds the Gaming Club's own visual design (styles by Ing. Omar Quintanilla).
Course: COP2830 Web Development I, Fall 2026. Zero-framework, accessible client architecture.

These rules bind any AI coding assistant working in this repository. They override default behavior.

## Core standards (from the course specification)
1. **MARKUP:** Use semantic HTML5 elements ONLY (`<main>`, `<section>`, `<article>`, `<header>`, `<nav>`, `<footer>`, `<figure>`, `<aside>`, `<ul>/<ol>`, `<button>`). No `<div>` button hacks, and no `<div>` or `<span>` wrappers used only for layout.
2. **STYLING:** Consume the `:root` CSS variables (design tokens). Never hard-code colors outside `:root`. DO NOT generate inline styles (`style="..."`, `<style>` blocks in HTML, or `element.style` from JS).
3. **SCRIPTING:** Use ES6+ strict mode (`'use strict';` or ES modules) and event delegation. NEVER use `eval()`, `new Function()`, `innerHTML`, `outerHTML`, `insertAdjacentHTML` or `document.write`.
4. **SECURITY:** Escape all dynamic text with `textContent`, and build elements with `document.createElement`. Data from JSON, CSV, forms or `localStorage` is untrusted. Allow only `https:` URLs from data files.

## Zero-framework mandate
- No external CSS/JS frameworks or libraries (Bootstrap, Tailwind, React, jQuery, etc.).
- If a utility library seems necessary, stop and issue a **[DEPENDENCY RFC]** describing the purpose, bundle weight and accessible fallback. Do not add it until the team approves.

## Security
- Keep the Content Security Policy `<meta>` tag in every HTML page. The site is hosted on GitHub Pages, which cannot send custom HTTP headers, so the `<meta>` tag is the only CSP. No inline `<script>`, no inline event handlers (`onclick=` etc.).
- Never store personal data (names, emails) in `localStorage`. Never commit secrets or API keys.
- External links: `target="_blank"` always pairs with `rel="noopener noreferrer"`.
- The ESports form posts to a Google Apps Script (`doPost`, kept in the club's Google account). Client-side checks are only for the user; the script must keep validating on the server: name required, email pattern, game in the allow-list (Valorant, League of Legends, Smash Bros, Pokemon Champions), and a leading `'` on values starting with `=`, `+`, `-` or `@` (formula injection). Planned: length limits, duplicate check, no input echoed in errors (see `SECURITY-AUDIT.md`, section 7). Its replies must keep starting with `Registration successful!` or `Error:`, because `js/registration.js` checks the start of the reply.

## Accessibility (WCAG 2.1 AA)
- Every image has meaningful `alt` text (`alt=""` for decorative or duplicated images).
- Visible `:focus-visible` styles. Never use `outline: none` without a visible replacement.
- Respect `prefers-reduced-motion`. Keep text contrast at 4.5:1 or above (3:1 for large text).
- Logical heading order: one `<h1>`, sections use `<h2>`, cards inside a section use `<h3>`.
- Must work at small (≈375px), medium (≈768px) and desktop (≈1440px) widths without horizontal scrolling.

## Architecture (Gaming Club only, keep it simple)
- Scope is the Gaming Club edition only. Keep the template architecture (tokens in `themes.css`, content in JSON) so the structure stays reusable, but don't add multi-club machinery to this repo (`club.json`, club switchers, section toggles, generic class renames).
- **CSS:** `css/themes.css` = `:root` design tokens only. `css/base.css` = fonts, page defaults, buttons, shared section headings and the reduced-motion rules. Then one file per page section, linked in page order (the order is the cascade): `header.css`, `hero.css`, `board.css`, `calendar.css`, `rules.css`, `events.css`, `payments.css`, `outreach-esports.css`, `footer.css`. New styles go in the file of their section.
- **JS:** ES modules. `index.html` loads only `js/main.js` (`type="module"`), which imports the rest and starts them. Shared helpers (`motionAllowed`, `whenVisible`, `el`, `safeHttpsUrl`, `safeImagePath`, `isAllDay`, `localDate`, `loadJSON`) live in `js/helpers.js`: import them, never copy them. One module per feature: `header`, `board`, `calendar`, `rules`, `gallery`, `retro-grid`, `holo-cards`, `payments` (+ `csv`, `led-board`), `outreach`, `registration`, `credits`, `motion-toggle`. No globals between files: use `export`/`import`.
- Data that changes lives outside the code: `data/members.json` and `data/activities.json` (loaded with `fetch`); payments come from a published Google Sheet CSV (read with `js/csv.js`); the ESports form posts to a Google Apps Script that saves to Google Sheets.
- JSON must be valid: no trailing commas, no comments, ISO dates (`YYYY-MM-DDTHH:MM:SS`). File names must match their references exactly, including upper/lower case (GitHub Pages is case-sensitive).
- Hosting: GitHub Pages, branch `main`, root folder, at `https://avallecillito-beep.github.io/GamingWeb/`. The site lives in the `/GamingWeb/` subfolder, so every path must be relative (`images/x.png`, never `/images/x.png`). ES modules need a server: test with a local server, not by opening the file.
- Prefer readable, simple code over clever abstractions. Preserve existing markup, classes and visuals.

## Working agreement (mentor mode)
- Claude acts as a senior developer and mentor. For each feature: explain the concept, break it into small steps, give a hands-on exercise, explain testing/debugging, and summarize progress.
- Explain problems in existing code before changing it. One feature at a time.
- The team must be able to defend the code live without AI.
- See `AUDIT.md` for the latest code audit and the open technical debt.

## Design skills (installed in `.claude/skills/`)
- `frontend-design`: visual direction, typography and layout choices for new or reshaped UI.
- `web-design-guidelines`: audit UI files against the Web Interface Guidelines (`file:line` findings).
- `ui-ux-pro-max`: local search of styles, palettes, UX rules. Run `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain <domain>`.
- The rules in this file win over any skill: no Google Fonts or CDN imports (CSP is `'self'`), no Tailwind/shadcn/GSAP/Three.js, colors only as `:root` tokens.
