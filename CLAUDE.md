# Front-End System Constitution (CLAUDE.md)

Project: Keiser University Gaming Club website (single club; no multi-club template).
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
- Keep the Content Security Policy `<meta>` tag in every HTML page, and keep it in sync with `vercel.json`. No inline `<script>`, no inline event handlers (`onclick=` etc.).
- Never store personal data (names, emails) in `localStorage`. Never commit secrets or API keys.
- External links: `target="_blank"` always pairs with `rel="noopener noreferrer"`.

## Accessibility (WCAG 2.1 AA)
- Every image has meaningful `alt` text (`alt=""` for decorative or duplicated images).
- Visible `:focus-visible` styles. Never use `outline: none` without a visible replacement.
- Respect `prefers-reduced-motion`. Keep text contrast at 4.5:1 or above (3:1 for large text).
- Logical heading order: one `<h1>`, sections use `<h2>`, cards inside a section use `<h3>`.
- Must work at small (≈375px), medium (≈768px) and desktop (≈1440px) widths without horizontal scrolling.

## Architecture (Gaming Club only, keep it simple)
- Scope is the Gaming Club website only. Don't add generic or multi-club abstractions (`club.json`, section toggles, generic class renames).
- `css/themes.css` = `:root` design tokens; `css/styles.css` = everything else.
- Data that changes lives outside the code: `JSON/members.json` and `JSON/activities.json` (loaded with `fetch`); payments come from a published Google Sheet CSV; the ESports form posts to a Google Form.
- JSON must be valid: no trailing commas, no comments, ISO dates (`YYYY-MM-DDTHH:MM:SS`). File names are lowercase (Vercel is case-sensitive).
- Prefer readable, simple code over clever abstractions. Preserve existing markup, classes and visuals.

## Working agreement (mentor mode)
- Claude acts as a senior developer and mentor. For each feature: explain the concept, break it into small steps, give a hands-on exercise, explain testing/debugging, and summarize progress.
- Explain problems in existing code before changing it. One feature at a time.
- The team must be able to defend the code live without AI.
- See `GUIDE.md` for the audit, the roadmap and lesson plan.
