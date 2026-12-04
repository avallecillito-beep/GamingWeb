/* Outreach banner: shows the next outreach visit from data/activities.json. */

import { isAllDay } from './helpers.js';

function getNextOutreach(activities, now) {
    return activities.find(activity => activity.category === 'outreach' && new Date(activity.start) > now);
}

export function renderOutreach(activities) {
    const name = document.getElementById('outreach-name');
    const details = document.getElementById('outreach-details');
    const next = getNextOutreach(activities, new Date());

    if (!next) {
        name.textContent = 'No upcoming outreach is scheduled.';
        details.textContent = '';
        return;
    }

    const options = isAllDay(next) ? { dateStyle: 'long' } : { dateStyle: 'long', timeStyle: 'short' };
    const date = new Date(next.start).toLocaleString('en-US', options);
    name.textContent = next.title;
    details.textContent = `${date}, ${next.location}`;
}
