/* Shared helpers used by every module: motion checks, observers,
   data loading, dates, safe URLs and element creation. */

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Motion runs only if the visitor did not ask for less and did not press "Pause animations"
export function motionAllowed() {
    return !reducedMotion.matches
        && !document.documentElement.classList.contains('motion-paused');
}

// Run `onVisible` once, the first time `element` scrolls into view
export function whenVisible(element, onVisible, options = {}) {
    if (!('IntersectionObserver' in window)) {
        onVisible();
        return;
    }
    const observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        onVisible();
    }, options);
    observer.observe(element);
}

// Load a JSON file from this site (an HTTP request to the server)
export async function loadJSON(path) {
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error(`Could not load ${path} (status ${response.status})`);
    }
    return response.json();
}

export function sortByDate(activities) {
    return [...activities].sort((a, b) => new Date(a.start) - new Date(b.start));
}

// An activity that starts at midnight is an all-day event
export function isAllDay(activity) {
    return activity.start.endsWith('T00:00:00');
}

// "2026-12-02" → a local Date, so it never shifts a day across time zones
export function localDate(isoDay) {
    const [year, month, day] = isoDay.split('-').map(Number);
    return new Date(year, month - 1, day);
}

// Data files are untrusted: only https: links are allowed
export function safeHttpsUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' ? url.href : null;
    } catch {
        return null;
    }
}

// Member photos must be image files inside this site's images/ folder
export function safeImagePath(value) {
    return typeof value === 'string'
        && /^(\.\/)?images\/[\w-]+\.(avif|jpe?g|png|webp)$/.test(value)
        ? value
        : null;
}

// Create an element with an optional class and text (text is always escaped)
export function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
}
