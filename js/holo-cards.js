/* Holographic cards: the hero photo, board portraits and event photos tilt toward the pointer. */

import { reducedMotion } from './helpers.js';

/* ---------- Holographic cards ---------- */

// A .holo-card tilts toward the mouse or finger like a trading card,
// a glare spot follows the pointer and a holo shine slides the other way.
//
// How it stays smooth:
// 1. Each card has ONE held animation for the tilt and one for the glare.
//    We never create a new animation per mouse move; we only change its
//    keyframe with effect.setKeyframes(). No inline styles are written.
// 2. Mouse events can arrive 120+ times a second, so they only save the
//    target. requestAnimationFrame moves the card once per frame.
// 3. Each frame the card covers part of the distance left to the target
//    (a "lerp"), so it glides after the pointer instead of jumping.
//
// Listening on the document (event delegation) also covers the board
// portraits, which are built later from members.json.
export function initHoloCards() {
    const HOLD = { duration: 1, fill: 'both' };
    const SETTLE = { duration: 600, easing: 'cubic-bezier(.16, 1, .3, 1)' };
    const SPEED = 0.18;            // share of the remaining distance per 60 fps frame
    const cards = new WeakMap();   // card → { x, y, targetX, targetY, tilt, glare }
    const moving = new Set();      // cards that still have to reach their target
    let frame = 0;
    let lastFrame;
    let touch;

    // Remove our animations, but keep CSS animations (boot sequence)
    function clearTilt(card) {
        card.getAnimations({ subtree: true })
            .filter(animation => !(animation instanceof CSSAnimation))
            .forEach(animation => animation.cancel());
        cards.delete(card);
        moving.delete(card);
    }

    function tiltOf(x, y) {
        return `perspective(1400px) rotateX(${(0.5 - y) * 14}deg) rotateY(${(x - 0.5) * 18}deg) scale(1.02)`;
    }

    // Two equal keyframes: the animation shows this pose at any moment,
    // even before its first frame, so it simply holds the card there.
    const hold = keyframe => [keyframe, keyframe];

    function layersOf(x, y) {
        // scanlines stay put, glare under the pointer, holo shine the opposite way
        return `0 0, ${(1 - x) * 100}% ${(1 - y) * 100}%, ${(0.5 + x) * 50}% ${(0.5 + y) * 50}%`;
    }

    // Create the two held animations the first time the pointer enters a card
    function stateOf(card, x, y) {
        let state = cards.get(card);
        if (state) return state;

        clearTilt(card); // an unfinished settle
        state = { x, y, targetX: x, targetY: y };
        state.tilt = card.animate(hold({ transform: tiltOf(x, y) }), HOLD);
        try {
            state.glare = card.animate(hold({ backgroundPosition: layersOf(x, y) }), { ...HOLD, pseudoElement: '::after' });
        } catch {
            // Older browsers cannot animate ::after: the tilt still works
        }
        cards.set(card, state);
        return state;
    }

    // One step for every moving card, at most once per frame
    function tick(now) {
        const frames = lastFrame === undefined ? 1 : (now - lastFrame) / 16.7;
        const step = 1 - (1 - SPEED) ** frames; // same speed at 60 or 120 Hz
        lastFrame = now;

        moving.forEach(card => {
            const state = cards.get(card);
            state.x += (state.targetX - state.x) * step;
            state.y += (state.targetY - state.y) * step;
            state.tilt.effect.setKeyframes(hold({ transform: tiltOf(state.x, state.y) }));
            state.glare?.effect.setKeyframes(hold({ backgroundPosition: layersOf(state.x, state.y) }));
            if (Math.abs(state.targetX - state.x) + Math.abs(state.targetY - state.y) < 0.002) moving.delete(card);
        });

        frame = moving.size ? requestAnimationFrame(tick) : 0;
        if (!frame) lastFrame = undefined;
    }

    function follow(card, event, box = card.getBoundingClientRect()) {
        const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));   // 0 = left edge, 1 = right
        const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));   // 0 = top, 1 = bottom
        const state = stateOf(card, x, y);
        state.targetX = x;
        state.targetY = y;
        moving.add(card);
        if (!frame) frame = requestAnimationFrame(tick);
    }

    // Ease from the current pose back to the CSS pose
    function settle(card) {
        if (!cards.has(card)) return;
        const transform = getComputedStyle(card).transform;
        const layers = getComputedStyle(card, '::after').backgroundPosition;
        clearTilt(card);
        if (reducedMotion.matches) return;
        card.animate([{ transform, offset: 0 }], SETTLE);
        try {
            card.animate([{ backgroundPosition: layers, offset: 0 }], { ...SETTLE, pseudoElement: '::after' });
        } catch {
            // Older browsers cannot animate ::after
        }
    }

    function endTouch(event) {
        if (touch?.id !== event.pointerId) return;
        settle(touch.card);
        touch = undefined;
    }

    // Finger: the card follows it only while it is pressed. The box is
    // measured once on touch-down, so the card does not slide away from
    // the finger while it tilts.
    document.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'touch' || !event.isPrimary || reducedMotion.matches) return;
        const card = event.target.closest?.('.holo-card');
        if (!card || card.closest('[aria-hidden="true"]')) return;

        touch = { id: event.pointerId, card, box: card.getBoundingClientRect() };
        follow(card, event, touch.box);
    });

    document.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') {
            if (touch?.id !== event.pointerId) return;
            if (reducedMotion.matches || touch.card.closest('.is-dragging, [aria-hidden="true"]')) {
                endTouch(event);
            } else {
                follow(touch.card, event, touch.box);
            }
            return;
        }

        // A mouse or pen: every card follows it, whatever the window width.
        // We ask the event which device it came from (pointerType) instead
        // of guessing from the screen size with a media query.
        if (reducedMotion.matches) return;
        const card = event.target.closest?.('.holo-card');
        if (card && !card.closest('.is-dragging')) follow(card, event);
    });

    document.addEventListener('pointerup', endTouch);
    document.addEventListener('pointercancel', endTouch);

    // pointerleave does not bubble, so watch pointerout and ignore moves
    // between elements inside the same card
    document.addEventListener('pointerout', event => {
        if (event.pointerType === 'touch') return;
        const card = event.target.closest?.('.holo-card');
        if (!card || card.contains(event.relatedTarget)) return;
        settle(card);
    });

    // Back to the CSS pose if the user turns on "reduce motion"
    reducedMotion.addEventListener('change', () => {
        document.querySelectorAll('.holo-card').forEach(clearTilt);
    });
}
