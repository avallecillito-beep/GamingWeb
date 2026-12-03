'use strict';

document.addEventListener('DOMContentLoaded', async () => {
    try {
        const activities = sortByDate(await loadJSON('data/activities.json'));
        console.log('Activities loaded:', activities);

        const members = await loadJSON('data/members.json');
        console.log('Members loaded:', members);

        const outreachCount = countByCategory(activities, 'outreach');
        console.log('Outreach activities:', outreachCount);

        renderMembers(members);

        initCalendar(activities);

        loadPayments();
        setInterval(loadPayments, 5 * 60 * 1000); 
    } catch (error) {
        console.error(error);
    }


});



