/* Entry point (the only <script> in index.html).
   ES modules run after the HTML is parsed, so every element exists here.
   1. Start the interface parts that need no data.
   2. Load the data files and fill the sections that use them. */

import { loadJSON, sortByDate } from './helpers.js';
import { initHeader, initMobileMenu, initActiveLink } from './header.js';
import { renderMembers } from './board.js';
import { initCalendar } from './calendar.js';
import { initRuleScroll } from './rules.js';
import { initEventGallery } from './gallery.js';
import { initRetroGrid } from './retro-grid.js';
import { initHoloCards } from './holo-cards.js';
import { loadPayments, messageRow } from './payments.js';
import { renderOutreach } from './outreach.js';
import { initRegistration } from './registration.js';
import { initCreditsRoll } from './credits.js';
import { initMotionToggle } from './motion-toggle.js';

const PAYMENTS_REFRESH_MS = 5 * 60 * 1000;

// activities.json is edited by hand, so check each event before using it:
// `start` must be text and a real date, or the event is skipped (one typo
// should not break the whole calendar and outreach section)
function hasValidStart(activity) {
    return typeof activity.start === 'string'
        && !Number.isNaN(new Date(activity.start).getTime());
}

// Tells the CSS that JavaScript is running (styles for enhanced widgets)
document.documentElement.classList.add('js');

function loadContent() {
    const boardStatus = document.getElementById('board-status');
    const calendarInfo = document.getElementById('cal-info');
    const outreachName = document.getElementById('outreach-name');

    boardStatus.textContent = 'Loading board profiles…';
    calendarInfo.textContent = 'Loading activities…';
    outreachName.textContent = 'Checking upcoming outreach…';
    document.querySelector('.payments-table tbody').replaceChildren(messageRow('Loading payments…'));

    loadJSON('data/members.json').then(renderMembers).catch(error => {
        boardStatus.textContent = 'Board profiles could not load. Refresh the page to try again.';
        console.error(error);
    });

    loadJSON('data/activities.json').then(items => {
        const valid = items.filter(hasValidStart);
        if (valid.length < items.length) {
            console.warn(`Skipped ${items.length - valid.length} activity(ies) with an invalid "start" date.`);
        }
        const activities = sortByDate(valid);
        initCalendar(activities);
        renderOutreach(activities);
    }).catch(error => {
        calendarInfo.textContent = 'Activities could not load. Refresh the page or check @gamingclub_lac on Instagram.';
        outreachName.textContent = 'Outreach details could not load. Refresh the page to try again.';
        console.error(error);
    });

    loadPayments();
    setInterval(loadPayments, PAYMENTS_REFRESH_MS);
}

initHeader();
initMobileMenu();
initActiveLink();
initEventGallery();
initRetroGrid();
initHoloCards();
initRuleScroll();
initCreditsRoll();
initMotionToggle();
initRegistration();
loadContent();
