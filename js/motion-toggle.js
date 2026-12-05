/* "Pause animations" button for the looping grid and ticker (WCAG 2.2.2). */

import { reducedMotion } from './helpers.js';

/* ---------- Pause button for the looping grid and ticker (WCAG 2.2.2) ---------- */

export function initMotionToggle() {
    const button = document.querySelector('.motion-toggle');
    if (reducedMotion.matches) return; // nothing loops, so no button is needed

    button.hidden = false;
    button.addEventListener('click', () => {
        const paused = document.documentElement.classList.toggle('motion-paused');
        button.setAttribute('aria-pressed', String(paused));
        button.textContent = paused ? 'Play animations' : 'Pause animations';
    });
}
