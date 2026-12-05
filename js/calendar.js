/* Activities: month calendar, schedule list, flyer pop-up and the next-event countdown. */

import { motionAllowed, whenVisible, isAllDay, el } from './helpers.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CATEGORY_LABELS = new Map([
    ['activity', 'Activity'],
    ['outreach', 'Outreach'],
    ['closed', 'Room closed']
]);
const calendarDayFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });
const agendaMonthFormat = new Intl.DateTimeFormat('en-US', { month: 'short' });
const agendaTimeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

let viewYear = new Date().getFullYear();
let viewMonth = new Date().getMonth();
let nextUp = null; // the activity the countdown card is showing

function getActivitiesInMonth(activities) {
    return activities.filter(({ start }) => {
        const date = new Date(start);
        return date.getFullYear() === viewYear && date.getMonth() === viewMonth;
    });
}

function renderCalendar(activities) {
    const grid = document.getElementById('cal-grid');
    document.getElementById('cal-title').replaceChildren(
        MONTHS[viewMonth], ' ', el('span', 'cal-year', String(viewYear))
    );
    const monthActivities = getActivitiesInMonth(activities);
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    const now = new Date();

    for (let i = 0; i < firstWeekday; i++) {
        const empty = el('li');
        empty.setAttribute('aria-hidden', 'true');
        cells.push(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const cell = el('li');
        const button = el('button', 'cal-day', String(day));
        button.type = 'button';
        button.tabIndex = -1;
        button.dataset.day = day;
        button.setAttribute('aria-pressed', 'false');
        if (now.getFullYear() === viewYear && now.getMonth() === viewMonth && now.getDate() === day) {
            button.classList.add('today');
            button.setAttribute('aria-current', 'date');
        }

        const activity = monthActivities.find(({ start }) => new Date(start).getDate() === day);
        const categoryLabel = CATEGORY_LABELS.get(activity?.category);
        const dateLabel = calendarDayFormat.format(new Date(viewYear, viewMonth, day));
        if (categoryLabel) {
            button.classList.add(activity.category);
        }
        button.setAttribute('aria-label', categoryLabel ? `${dateLabel}, ${categoryLabel}` : dateLabel);
        cell.append(button);
        cells.push(cell);
    }

    grid.replaceChildren(...cells);
    const firstTabStop = grid.querySelector('.today') ?? grid.querySelector('.cal-day');
    firstTabStop.tabIndex = 0;
    renderAgenda(monthActivities); // also marks the next event
}

// Highlight the countdown's event in the grid and in the schedule list
function markNextUp() {
    const calendar = document.getElementById('Calendar');
    for (const old of calendar.querySelectorAll('.next-up')) old.classList.remove('next-up');
    if (!nextUp) return;

    const start = new Date(nextUp.start);
    if (start.getFullYear() === viewYear && start.getMonth() === viewMonth) {
        calendar.querySelector(`.cal-day[data-day="${start.getDate()}"]`)?.classList.add('next-up');
    }
    for (const item of calendar.querySelectorAll('.agenda-event')) {
        item.classList.toggle('next-up', item.dataset.start === nextUp.start);
    }
}

function renderAgenda(monthActivities, day) {
    const items = day === undefined
        ? monthActivities
        : monthActivities.filter(({ start }) => new Date(start).getDate() === day);
    const period = day === undefined
        ? `${MONTHS[viewMonth]} ${viewYear}`
        : calendarDayFormat.format(new Date(viewYear, viewMonth, day));

    const heading = el('h4', null, period);
    const info = document.getElementById('cal-info');

    if (!items.length) {
        info.replaceChildren(heading, el('p', 'agenda-empty', day === undefined
            ? 'No activities scheduled this month.'
            : 'No activities scheduled for this day.'));
        return;
    }

    const list = el('ul', 'agenda-list');
    list.setAttribute('role', 'list');
    for (const activity of items) {
        const item = el('li', 'agenda-event');
        item.dataset.start = activity.start;
        const start = new Date(activity.start);
        const category = CATEGORY_LABELS.get(activity.category);
        const date = el('time', 'agenda-date');
        date.dateTime = activity.start;
        date.append(
            el('span', 'agenda-month', agendaMonthFormat.format(start)),
            ' ',
            el('span', 'agenda-day', String(start.getDate()))
        );
        // The card already shows everything, so the title is plain text.
        // Only an event with a flyer gets a button, to see the image.
        const details = el('article', 'agenda-details');
        details.append(
            el('h5', null, activity.title),
            el('p', null, `${activityTime(activity)}, ${activity.location}`)
        );
        if (category) {
            item.classList.add(activity.category);
            details.append(el('p', 'agenda-category', category));
        }
        if (hasFlyer(activity)) {
            const flyer = el('button', 'text-button agenda-flyer', 'View flyer');
            flyer.type = 'button';
            flyer.dataset.activityIndex = monthActivities.indexOf(activity);
            flyer.setAttribute('aria-haspopup', 'dialog');
            flyer.setAttribute('aria-controls', 'activity-dialog');
            details.append(flyer);
        }
        item.append(date, details);
        list.append(item);
    }
    info.replaceChildren(heading, list);
    markNextUp();
}

function activityTime(activity) {
    return isAllDay(activity)
        ? 'All day'
        : agendaTimeFormat.format(new Date(activity.start));
}

// JSON holds a filename, never a URL; flyers are served by this site.
function hasFlyer(activity) {
    return typeof activity.flyer === 'string'
        && /^[a-z0-9][a-z0-9-]*\.(avif|jpe?g|png|svg|webp)$/.test(activity.flyer);
}

// The pop-up shows only the flyer, under the event's name
function openFlyer(activity) {
    const dialog = document.getElementById('activity-dialog');
    const detail = document.getElementById('activity-detail');
    const title = el('h3', null, activity.title);
    title.id = 'activity-title';

    const figure = el('figure', 'activity-flyer');
    const image = el('img');
    image.alt = typeof activity.flyerAlt === 'string'
        ? activity.flyerAlt
        : `Flyer for ${activity.title}`;
    image.addEventListener('error', () => {
        figure.replaceChildren(el('figcaption', null, 'The flyer is currently unavailable.'));
    }, { once: true });
    image.src = `images/flyers/${activity.flyer}`;
    figure.append(image);
    detail.replaceChildren(title, figure);
    dialog.showModal();
}

/* ---------- Next event countdown ---------- */

const LIVE_WINDOW_MS = 2 * 60 * 60 * 1000; // an event shows "Happening now" for 2 hours
const nextEventFormat = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

// When the spotlight moves on: midnight for all-day events, 2 hours after start for the rest
function eventEnd(activity) {
    const start = new Date(activity.start);
    if (isAllDay(activity)) {
        return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    }
    return new Date(start.getTime() + LIVE_WINDOW_MS);
}

// Activities are sorted by date, so the first one not finished is the next one.
// A closed room is not an event to count down to.
function findNextEvent(activities, now) {
    return activities.find(activity => activity.category !== 'closed' && eventEnd(activity) > now);
}

// Turn milliseconds into the four countdown numbers, two digits each
function countdownParts(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    return [
        Math.floor(totalSeconds / 86400),
        Math.floor(totalSeconds / 3600) % 24,
        Math.floor(totalSeconds / 60) % 60,
        totalSeconds % 60
    ].map(value => String(value).padStart(2, '0'));
}

function showNextEvent(activity) {
    document.getElementById('next-event-title').textContent = activity.title;
    const date = document.getElementById('next-event-date');
    date.dateTime = activity.start;
    const day = nextEventFormat.format(new Date(activity.start));
    date.textContent = isAllDay(activity)
        ? `${day}, all day`
        : `${day} at ${activityTime(activity)}`;
    document.getElementById('next-event-place').textContent = activity.location ?? '';
}

function initNextEvent(activities) {
    const card = document.getElementById('next-event');
    const status = document.getElementById('next-event-status');
    const countdown = document.getElementById('next-event-countdown');
    const numbers = countdown.querySelectorAll('dd');
    let current;
    let timer;

    function tick() {
        const now = new Date();
        if (!current || eventEnd(current) <= now) {
            current = findNextEvent(activities, now);
            if (!current) {
                nextUp = null;
                markNextUp();
                card.hidden = true;
                clearInterval(timer);
                return;
            }
            showNextEvent(current);
            card.hidden = false;
            nextUp = current;
            markNextUp();
        }

        const remaining = new Date(current.start) - now;
        const live = remaining <= 0;
        card.classList.toggle('is-live', live);
        countdown.hidden = live;
        status.textContent = live ? 'Happening now' : 'Next event';
        if (live) return;

        countdownParts(remaining).forEach((text, i) => {
            if (numbers[i].textContent === text) return;
            numbers[i].textContent = text;
            // Only the number that changed drops in, like a scoreboard
            if (motionAllowed()) {
                numbers[i].animate(
                    [{ opacity: 0, transform: 'translateY(-35%)' }, { opacity: 1, transform: 'none' }],
                    { duration: 260, easing: 'cubic-bezier(.16, 1, .3, 1)' }
                );
            }
        });
    }

    tick();
    timer = setInterval(tick, 1000);

    // Play the power-on animation the first time the card is on screen
    whenVisible(card, () => card.classList.add('powered-on'), { threshold: .4 });
}

// The new month slides in from the side the user moved toward
function slideMonth(grid, direction) {
    if (!motionAllowed()) return;
    grid.animate(
        [
            { opacity: 0, transform: `translateX(${direction * 16}px)` },
            { opacity: 1, transform: 'none' }
        ],
        { duration: 220, easing: 'ease-out' }
    );
}

// Save the first sweep for when the agenda is actually visible
function enableAgendaSweep(agenda) {
    whenVisible(agenda.querySelector('.agenda-header'),
        () => agenda.classList.add('agenda-ready'),
        { rootMargin: '0px 0px -10% 0px' });
}

export function initCalendar(activities) {
    const calendar = document.getElementById('Calendar');
    const grid = document.getElementById('cal-grid');
    renderCalendar(activities);
    initNextEvent(activities);
    enableAgendaSweep(calendar.querySelector('.agenda-panel'));

    for (const id of ['cal-prev', 'cal-next', 'cal-reset']) {
        document.getElementById(id).disabled = false;
    }

    calendar.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;

        if (button.matches('.agenda-flyer')) {
            const activity = getActivitiesInMonth(activities)[Number(button.dataset.activityIndex)];
            if (activity) openFlyer(activity);
        } else if (button.id === 'cal-prev' || button.id === 'cal-next') {
            const offset = button.id === 'cal-prev' ? -1 : 1;
            const month = new Date(viewYear, viewMonth + offset, 1);
            viewMonth = month.getMonth();
            viewYear = month.getFullYear();
            renderCalendar(activities);
            slideMonth(grid, offset);
        } else if (button.id === 'cal-reset') {
            grid.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
            renderAgenda(getActivitiesInMonth(activities));
        } else if (button.matches('.cal-day')) {
            grid.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
            button.setAttribute('aria-pressed', 'true');
            setCalendarTabStop(grid, button);
            renderAgenda(getActivitiesInMonth(activities), Number(button.dataset.day));
        }
    });

    const dayOffsets = new Map([
        ['ArrowLeft', -1], ['ArrowRight', 1], ['ArrowUp', -7], ['ArrowDown', 7]
    ]);
    grid.addEventListener('keydown', event => {
        const offset = dayOffsets.get(event.key);
        const day = event.target.closest('.cal-day');
        if (offset === undefined || !day) return;

        event.preventDefault();
        const target = grid.querySelector(`[data-day="${Number(day.dataset.day) + offset}"]`);
        if (!target) return;

        setCalendarTabStop(grid, target);
        target.focus();
    });
}

function setCalendarTabStop(grid, day) {
    grid.querySelector('[tabindex="0"]').tabIndex = -1;
    day.tabIndex = 0;
}
