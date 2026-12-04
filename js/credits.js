/* Footer: the credits roll up when the footer comes into view. */

import { motionAllowed, whenVisible } from './helpers.js';

/* ---------- Footer: credits roll up when the footer comes into view ---------- */

export function initCreditsRoll() {
    const credits = document.querySelector('.credits');
    if (!credits || !motionAllowed()) return; // no motion: everything is just there

    credits.classList.add('is-waiting');
    whenVisible(credits, () => credits.classList.add('is-rolling'), { threshold: .15 });
}
