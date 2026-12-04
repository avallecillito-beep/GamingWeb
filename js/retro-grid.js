/* Hero: the retro grid floor drawn on a canvas. */

import { motionAllowed } from './helpers.js';

/* ---------- Retro grid floor (canvas) ---------- */

// A floor of squares seen from a camera just above it, with the
// horizon at the top of the canvas. A row of squares at depth z
// appears at y = FOCAL * CAMERA_HEIGHT / z, so far rows bunch up.
// Canvas smooths every line on every frame, so the lines glide
// instead of flickering like a CSS 3D plane does.
export function initRetroGrid() {
    const canvas = document.querySelector('.retro-grid');
    const context = canvas?.getContext('2d');
    if (!context) return;

    const CELL = 60;              // size of one square on the floor
    const CAMERA_HEIGHT = 150;    // lower camera = flatter floor
    const FOCAL = 320;            // how strongly distance shrinks squares
    const LOOP_MS = 1250;         // time to move forward one square
    const FAR = FOCAL * CELL / 4; // stop where columns get 4px apart
    const color = getComputedStyle(document.documentElement)
        .getPropertyValue('--color-purple-soft').trim();

    let width = 0;
    let height = 0;
    let ratio = 1;
    let phase = 0;  // 0 → 1: progress through the current square
    let last = 0;   // time of the previous frame
    let frame = 0;  // requestAnimationFrame id, 0 when stopped
    let onScreen = true;

    function line(x1, y1, x2, y2, alpha) {
        context.globalAlpha = alpha;
        context.beginPath();
        context.moveTo(x1, y1);
        context.lineTo(x2, y2);
        context.stroke();
    }

    function draw() {
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);
        context.strokeStyle = color;
        context.lineWidth = 1;

        const centerX = width / 2;
        const project = z => FOCAL * CAMERA_HEIGHT / z; // depth → y
        const nearZ = project(height);                   // depth at the bottom edge
        const farY = project(FAR);

        // Rows: they move one square closer per loop (phase 0 → 1)
        for (let row = Math.ceil(nearZ / CELL); ; row++) {
            const z = (row - phase) * CELL;
            if (z > FAR) break;
            if (z < nearZ) continue;
            const gap = project(z) - project(z + CELL);
            line(0, project(z), width, project(z), Math.min(1, gap / 12));
        }

        // Columns: straight lines from the far edge to the bottom edge
        const columns = Math.ceil(centerX * FAR / (FOCAL * CELL));
        for (let column = -columns; column <= columns; column++) {
            const x = column * CELL;
            line(centerX + FOCAL * x / FAR, farY, centerX + FOCAL * x / nearZ, height, 1);
        }
    }

    function resize() {
        ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        draw();
    }

    function tick(now) {
        if (last) phase = (phase + (now - last) / LOOP_MS) % 1;
        last = now;
        draw();
        frame = 0;
        start();
    }

    function start() {
        if (frame || !onScreen || !motionAllowed()) return;
        frame = requestAnimationFrame(tick);
    }

    function stop() {
        cancelAnimationFrame(frame);
        frame = 0;
        last = 0; // so the floor does not jump forward on resume
    }

    new ResizeObserver(resize).observe(canvas);

    // Only animate while the hero is on screen
    new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) start(); else stop();
    }).observe(canvas);

    // The "Pause animations" button toggles a class on <html>
    new MutationObserver(() => (motionAllowed() ? start() : stop()))
        .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
