/* Events: 3D ring carousel (buttons, arrow keys, drag and swipe). */

import { reducedMotion, el, whenVisible } from './helpers.js';

/* ---------- 3D coverflow carousel ---------- */

export function initEventGallery() {
    const gallery = document.getElementById('Photos');
    const viewer = gallery.querySelector('.event-viewer');
    const track = viewer.querySelector('.event-grid');
    const slides = [...track.children];
    const total = slides.length;
    if (total < 3) return;

    const ambient = viewer.querySelector('.event-ambient');
    const controls = gallery.querySelector('.gallery-controls');
    const position = controls.querySelector('.gallery-position');
    const announcement = controls.querySelector('.gallery-announcement');
    const progress = controls.querySelector('.gallery-progress');
    const titles = slides.map(slide => slide.querySelector('figcaption strong').textContent.trim());
    slides.forEach((slide, index) => {
        slide.setAttribute('aria-roledescription', 'slide');
        slide.setAttribute('aria-label', `${index + 1} of ${total}`);
    });
    const photos = slides.map(slide => slide.querySelector('img'));
    let current = 0;

    // The ring: every card is fixed on a cylinder (CSS) and the whole
    // track turns. `turn` counts steps without wrapping (…, -1, 0, 1, …, 8)
    // so going from the last photo to the first keeps turning forward.
    const stepDeg = 360 / total;
    let turn = 0;
    let spin;

    function ringAngle() {
        return -turn * stepDeg;
    }

    // Read where the ring is right now, even in the middle of a turn
    function liveRotate() {
        const value = getComputedStyle(track).rotate;
        return value === 'none' ? 'y 0deg' : value;
    }

    function turnRing(duration) {
        const from = liveRotate();
        spin?.cancel();
        spin = track.animate(
            [{ rotate: from }, { rotate: `y ${ringAngle()}deg` }],
            { duration: reducedMotion.matches ? 0 : duration, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'forwards' }
        );
    }

    // Shortest distance around the loop: with 7 slides it is -3 … 3
    function offsetOf(index) {
        let offset = (index - current + total) % total;
        if (offset > total / 2) offset -= total;
        return offset;
    }

    function render() {
        slides.forEach((slide, index) => {
            const offset = offsetOf(index);
            slide.dataset.offset = String(offset);
            // Only the front photo is exposed to screen readers.
            // aria-hidden needs the value "true"; an empty value does nothing.
            if (offset === 0) slide.removeAttribute('aria-hidden');
            else slide.setAttribute('aria-hidden', 'true');
        });

        const number = el('strong', null, String(current + 1).padStart(2, '0'));
        position.replaceChildren(number, ` / ${String(total).padStart(2, '0')}`);
        [...progress.children].forEach((segment, index) => {
            segment.classList.toggle('is-current', index === current);
        });
        announcement.textContent = `${current + 1} of ${total}: ${titles[current]}`;
        swapAmbient(photos[current].getAttribute('src'));
    }

    function swapAmbient(src) {
        if (ambient.getAttribute('src') === src) return;
        if (reducedMotion.matches) {
            ambient.src = src;
            return;
        }
        ambient.classList.add('is-swapping');
        window.setTimeout(() => {
            ambient.src = src;
            ambient.classList.remove('is-swapping');
        }, 300);
    }

    function go(step) {
        turn += step;
        current = ((turn % total) + total) % total;
        render();
        turnRing(900);
    }

    // Buttons (Previous / Next) and clicks on side cards, one listener
    let suppressClick = false;
    gallery.addEventListener('click', event => {
        const button = event.target.closest('button[data-gallery-step]');
        if (button) {
            go(Number(button.dataset.galleryStep));
            return;
        }
        const slide = event.target.closest('.event-grid li');
        if (slide && !suppressClick) {
            const offset = Number(slide.dataset.offset);
            if (offset !== 0) go(offset);
        }
        suppressClick = false;
    });

    gallery.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        if (!event.target.closest('.gallery-controls, .event-viewer')) return;
        event.preventDefault();
        go(event.key === 'ArrowLeft' ? -1 : 1);
    });

    // Drag / swipe. The ring turns with the finger (a Web Animation,
    // no inline styles), then snaps to the nearest photo.
    const DRAG_DEG_PER_PX = 0.15;
    let drag;

    viewer.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, started: false };
    });

    viewer.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;

        if (!drag.started) {
            if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
            drag.started = true;
            viewer.setPointerCapture(event.pointerId);
            viewer.classList.add('is-dragging');
        }

        if (!reducedMotion.matches) {
            spin?.cancel();
            spin = track.animate(
                { rotate: `y ${ringAngle() + dx * DRAG_DEG_PER_PX}deg` },
                { duration: 0, fill: 'forwards' }
            );
        }
    });

    function endDrag(event, cancelled) {
        if (drag?.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        if (drag.started) {
            suppressClick = true;
            viewer.classList.remove('is-dragging');
            // How many photos the drag turned past (at least one for a clear swipe)
            let steps = Math.round((-dx * DRAG_DEG_PER_PX) / stepDeg);
            if (steps === 0 && Math.abs(dx) > 50) steps = dx < 0 ? 1 : -1;
            if (cancelled || steps === 0) {
                turnRing(500); // back to the photo it started on
            } else {
                go(steps);
            }
        }
        drag = undefined;
    }

    viewer.addEventListener('pointerup', event => endDrag(event, false));
    viewer.addEventListener('pointercancel', event => endDrag(event, true));
    viewer.addEventListener('dragstart', event => event.preventDefault());

    // One segment per photo in the progress bar
    progress.replaceChildren(...slides.map(() => el('li')));

    // Every card in the ring is on screen (the back ones dimmed), but the
    // browser's lazy loading never sees the cards turned away in 3D, so they
    // stayed empty. Load all the photos once the carousel gets close.
    whenVisible(viewer, () => photos.forEach(photo => { photo.loading = 'eager'; }),
        { rootMargin: '50% 0px' });

    viewer.classList.add('event-carousel');
    controls.hidden = false;
    render();
}
