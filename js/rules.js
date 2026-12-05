/* Rules: the game parchment unrolls and each title is deciphered from runes. */

import { motionAllowed, whenVisible } from './helpers.js';

/* ---------- Rules: game parchment ----------
   1. The first time the section is seen the parchment gets .is-open
      and the CSS unrolls it.
   2. The scroll title and each rule title start as runes. When one
      scrolls into the upper part of the screen it is deciphered letter
      by letter and gets .is-inked (dark ink). Only once each. */
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
const DECODE_MS = 700;

function randomRune() {
    return RUNES[Math.floor(Math.random() * RUNES.length)];
}

// Letters before `shown` are real, the rest are runes (spaces stay spaces)
function runeText(text, shown) {
    return [...text]
        .map((letter, index) => (index < shown || letter === ' ' ? letter : randomRune()))
        .join('');
}

function decipher(heading, realText) {
    const start = performance.now();

    function step(now) {
        const progress = Math.min((now - start) / DECODE_MS, 1);
        heading.textContent = runeText(realText, Math.floor(progress * realText.length));
        if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

export function initRuleScroll() {
    const scroll = document.querySelector('.rule-scroll');
    if (!scroll || !('IntersectionObserver' in window)) return;
    const animate = motionAllowed();

    // The title block and every rule: each has one heading to decipher
    const parts = [scroll.querySelector('.rule-scroll-heading'), ...scroll.querySelectorAll('.rule-list > li')];
    const items = parts.map(part => {
        const heading = part.querySelector('h2, h3');
        const realText = heading.textContent;
        if (animate) {
            // Screen readers keep the real title while the runes show
            heading.setAttribute('aria-label', realText);
            heading.textContent = runeText(realText, 0);
        }
        return { part, heading, realText };
    });

    function ink(item, withDecode) {
        item.part.classList.add('is-inked');
        if (withDecode) {
            decipher(item.heading, item.realText);
        } else {
            item.heading.textContent = item.realText;
        }
        item.heading.removeAttribute('aria-label');
    }

    const inkObserver = new IntersectionObserver(changes => {
        for (const change of changes) {
            const item = items.find(entry => entry.part === change.target);
            // Already above the screen (for example after a jump link): no animation
            const above = change.boundingClientRect.bottom < 0;
            if (!change.isIntersecting && !above) continue;
            ink(item, animate && change.isIntersecting && motionAllowed());
            inkObserver.unobserve(change.target);
        }
    }, { rootMargin: '0px 0px -30% 0px' });

    // Watch the section, not the parchment: the rolled-up parchment is
    // clipped to nothing, and an observer never sees a fully clipped element
    scroll.classList.add('is-tracking');
    whenVisible(scroll.closest('section'), () => scroll.classList.add('is-open'),
        { rootMargin: '0px 0px -25% 0px' });
    items.forEach(item => inkObserver.observe(item.part));
}
