# Front-End System Constitution (CLAUDE.md)

Project: Keiser University Club Site Template (Gaming Club is the first instance).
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

## Template architecture
- HTML = skeleton, JS = engine, `club/*.json` = content, `theme.css` = club colors (tokens only).
- A club must be able to change its site by editing only `club/`, `theme.css` and `images/`. Never hard-code club-specific content in HTML or JS.
- JSON must be valid: no trailing commas, no comments, ISO dates (`YYYY-MM-DDTHH:MM:SS`).

## Working agreement with the team
- The team writes and refactors the code themselves. They must defend it live without AI.
- Explain concepts and give small patterns. Don't rewrite project files unless explicitly asked.
- See `GUIDE.md` for the full architecture and patterns.
