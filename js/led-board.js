/* Payments: the LED dot board drawn on a canvas. js/payments.js decides
   what the scenes say and calls showScoreScenes(). */

import { reducedMotion, motionAllowed, el } from './helpers.js';

/* ---------- LED board for the payments (canvas) ---------- */

// A board of small dots, like an arcade LED sign. Each scene lights the
// dots that form a number, a word or a trophy. When the scene changes,
// every lit dot flies to its place in the new shape, and dots move out
// of the way of the mouse. js/payments.js decides what the scenes say.

const DOT_STEP = 7;     // distance between dots, in CSS pixels
const SCENE_MS = 4500;  // how long each scene stays on screen
const PULL = 0.09;      // how fast a dot moves to its target (0 → 1)

const board = {
    scenes: [],
    current: 0,
    dots: [],        // lit dots: { x, y, tx, ty, alpha, targetAlpha, seed }
    width: 0,
    height: 0,
    ratio: 1,
    context: null,   // 2D context of the visible canvas
    frame: 0,        // requestAnimationFrame id, 0 when stopped
    sceneStart: 0,
    onScreen: false,
    pointer: null,   // mouse position over the board, or null
    ready: false
};

// A simple trophy drawn on a 100 x 100 grid, then scaled to fit
function drawTrophy(context, width, height) {
    const size = Math.min(width, height) * 0.85;
    context.translate((width - size) / 2, (height - size) / 2);
    context.scale(size / 100, size / 100);
    context.beginPath();
    context.moveTo(25, 8);
    context.lineTo(75, 8);
    context.lineTo(72, 38);
    context.quadraticCurveTo(68, 62, 50, 64);
    context.quadraticCurveTo(32, 62, 28, 38);
    context.closePath();
    context.fill();
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(27, 16);
    context.quadraticCurveTo(6, 16, 11, 32);
    context.quadraticCurveTo(15, 44, 30, 46);
    context.moveTo(73, 16);
    context.quadraticCurveTo(94, 16, 89, 32);
    context.quadraticCurveTo(85, 44, 70, 46);
    context.stroke();
    context.fillRect(44, 63, 12, 14);
    context.fillRect(31, 77, 38, 8);
    context.fillRect(26, 86, 48, 7);
}

// Draw the scene in white on a hidden canvas, then keep every grid
// point that landed on the shape. Those points are where dots light up.
function scenePoints(scene) {
    const { width, height } = board;
    const mask = document.createElement('canvas');
    mask.width = width;
    mask.height = height;
    const context = mask.getContext('2d', { willReadFrequently: true });
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--color-white').trim();
    context.fillStyle = ink;
    context.strokeStyle = ink;

    if (scene.shape === 'trophy') {
        drawTrophy(context, width, height);
    } else {
        const family = getComputedStyle(document.body).fontFamily;
        const size = Math.min(height * 0.82, width / (scene.text.length * 0.62));
        context.font = `700 ${size}px ${family}`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(scene.text, width / 2, height / 2 + size * 0.04);
    }

    const pixels = context.getImageData(0, 0, width, height).data;
    const points = [];
    for (let y = DOT_STEP / 2; y < height; y += DOT_STEP) {
        for (let x = DOT_STEP / 2; x < width; x += DOT_STEP) {
            const alpha = pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3];
            if (alpha > 128) points.push({ x, y });
        }
    }

    // Shuffle, so dots cross the board instead of sliding in rows
    for (let i = points.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [points[i], points[j]] = [points[j], points[i]];
    }
    return points;
}

// Give each dot its place in the new shape. Spare dots fade out.
function aimDots() {
    const scene = board.scenes[board.current];
    if (!scene || !board.width) return;
    const points = scenePoints(scene);
    while (board.dots.length < points.length) {
        board.dots.push({
            x: Math.random() * board.width,
            y: Math.random() * board.height,
            tx: 0, ty: 0, alpha: 0, targetAlpha: 0,
            seed: Math.random() * Math.PI * 2
        });
    }
    board.dots.forEach((dot, i) => {
        const point = points[i];
        dot.targetAlpha = point ? 1 : 0;
        if (point) {
            dot.tx = point.x;
            dot.ty = point.y;
        }
        if (!motionAllowed()) {  // no flight: jump straight to the shape
            dot.x = dot.tx;
            dot.y = dot.ty;
            dot.alpha = dot.targetAlpha;
        }
    });
}

function drawBoard(time) {
    const { context, width, height, ratio, pointer } = board;
    if (!context) return;
    const css = getComputedStyle(document.documentElement);
    // A scene can ask for one colour (the trophy is gold); otherwise
    // the dots follow the neon gradient across the board
    const tint = board.scenes[board.current]?.tint;
    const colors = (tint ? [tint, tint, tint] : ['--color-cyan', '--color-purple-soft', '--color-magenta'])
        .map(name => css.getPropertyValue(name).trim());
    const still = !motionAllowed();

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    // Unlit LEDs: the whole grid, very faint
    context.globalAlpha = 0.12;
    context.fillStyle = css.getPropertyValue('--color-muted').trim();
    for (let y = DOT_STEP / 2; y < height; y += DOT_STEP) {
        for (let x = DOT_STEP / 2; x < width; x += DOT_STEP) {
            context.fillRect(x - 1, y - 1, 2, 2);
        }
    }

    for (const dot of board.dots) {
        if (!still) {
            dot.x += (dot.tx - dot.x) * PULL;
            dot.y += (dot.ty - dot.y) * PULL;
            dot.alpha += (dot.targetAlpha - dot.alpha) * PULL;

            // Push dots away from the mouse; they drift back on their own
            if (pointer) {
                const dx = dot.x - pointer.x;
                const dy = dot.y - pointer.y;
                const distance = Math.hypot(dx, dy);
                if (distance > 0 && distance < 50) {
                    const push = (1 - distance / 50) * 6;
                    dot.x += dx / distance * push;
                    dot.y += dy / distance * push;
                }
            }
        }
        if (dot.alpha < 0.02) continue;

        // Cyan on the left, purple in the middle, magenta on the right
        const band = Math.min(2, Math.floor(dot.tx / width * 3));
        const shimmer = still ? 0 : Math.sin(time / 500 + dot.seed) * 0.5;
        context.globalAlpha = dot.alpha;
        context.fillStyle = colors[band];
        context.fillRect(dot.x - 1.5 + shimmer, dot.y - 1.5, 3, 3);
    }
    context.globalAlpha = 1;
}

function showScene(index) {
    board.current = index;
    board.sceneStart = performance.now();
    document.getElementById('score-caption').textContent = board.scenes[index].caption;
    document.querySelectorAll('.score-scenes button').forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === index));
    });
    aimDots();
    if (!motionAllowed()) drawBoard(0);
}

function boardLoop(time) {
    if (time - board.sceneStart > SCENE_MS && board.scenes.length > 1) {
        showScene((board.current + 1) % board.scenes.length);
    }
    drawBoard(time);
    board.frame = requestAnimationFrame(boardLoop);
}

function updateBoardLoop() {
    const run = board.onScreen && motionAllowed() && board.scenes.length > 0;
    if (run && !board.frame) {
        board.sceneStart = performance.now();
        board.frame = requestAnimationFrame(boardLoop);
    } else if (!run && board.frame) {
        cancelAnimationFrame(board.frame);
        board.frame = 0;
        aimDots();          // snap every dot into the current shape
        drawBoard(0);
    }
}

function setUpBoard(figure) {
    const canvas = figure.querySelector('canvas');
    board.context = canvas.getContext('2d');

    new ResizeObserver(() => {
        const box = canvas.getBoundingClientRect();
        board.width = Math.round(box.width);
        board.height = Math.round(box.height);
        board.ratio = window.devicePixelRatio || 1;
        canvas.width = board.width * board.ratio;
        canvas.height = board.height * board.ratio;
        aimDots();
        drawBoard(0);
    }).observe(canvas);

    new IntersectionObserver(([entry]) => {
        board.onScreen = entry.isIntersecting;
        updateBoardLoop();
    }).observe(figure);

    // React to the pause button and to the reduced-motion setting
    new MutationObserver(updateBoardLoop)
        .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    reducedMotion.addEventListener('change', updateBoardLoop);

    canvas.addEventListener('pointermove', event => {
        const box = canvas.getBoundingClientRect();
        board.pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    });
    canvas.addEventListener('pointerleave', () => {
        board.pointer = null;
    });

    // Scene buttons, one listener for all of them
    figure.querySelector('.score-scenes').addEventListener('click', event => {
        const button = event.target.closest('button[data-scene]');
        if (button) showScene(Number(button.dataset.scene));
    });
}

// Called by js/payments.js with scenes like
// { shape: 'text', text: '04', label: 'Members who paid', caption: '4 members paid this month' }
// or { shape: 'trophy', tint: '--color-gold', label: …, caption: … }
export async function showScoreScenes(scenes) {
    const figure = document.querySelector('.score-matrix');
    if (!figure) return;
    figure.hidden = scenes.length === 0;
    if (!scenes.length) return;

    // The dots draw text in the page font, so wait until it has loaded
    await document.fonts.ready;
    board.scenes = scenes;
    const buttons = scenes.map((scene, i) => {
        const button = el('button', null);
        button.type = 'button';
        button.dataset.scene = i;
        button.setAttribute('aria-label', scene.label);
        return button;
    });
    figure.querySelector('.score-scenes').replaceChildren(...buttons);

    if (!board.ready) {
        board.ready = true;
        setUpBoard(figure);
    }
    showScene(Math.min(board.current, scenes.length - 1));
    updateBoardLoop();
}
