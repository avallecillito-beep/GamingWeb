/* Header: glass state on scroll, mobile menu, and the nav link of the section on screen. */

/* ---------- Header: glass state on scroll ---------- */

export function initHeader() {
    const header = document.querySelector('.site-header');
    const update = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
    update();
    window.addEventListener('scroll', update, { passive: true });
}

/* ---------- Mobile menu ---------- */

export function initMobileMenu() {
    const toggle = document.querySelector('.nav-toggle');
    const links = document.getElementById('nav-links');

    const setOpen = open => toggle.setAttribute('aria-expanded', String(open));
    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

    toggle.addEventListener('click', () => setOpen(!isOpen()));

    // Event delegation: any link inside the menu closes it
    links.addEventListener('click', event => {
        if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && isOpen()) {
            setOpen(false);
            toggle.focus();
        }
    });

    document.addEventListener('click', event => {
        if (isOpen() && !event.target.closest('.header-content')) setOpen(false);
    });
}

/* ---------- Highlight the nav link of the section on screen ---------- */

export function initActiveLink() {
    if (!('IntersectionObserver' in window)) return;
    const links = [...document.querySelectorAll('.nav-links a[href^="#"]:not(.button)')];
    const sections = links
        .map(link => document.querySelector(link.getAttribute('href')))
        .filter(Boolean);

    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            links.forEach(link => {
                if (link.getAttribute('href') === `#${entry.target.id}`) {
                    link.setAttribute('aria-current', 'location');
                } else {
                    link.removeAttribute('aria-current');
                }
            });
        }
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(section => observer.observe(section));
}
