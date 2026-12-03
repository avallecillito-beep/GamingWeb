"use strict";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

let viewYear = new Date().getFullYear();
let viewMonth = new Date().getMonth();

function getActivitiesForDay(activities, year, month, day) {
    return activities.filter(activity => {
        const date = new Date(activity.start);
        return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
        });
}

function renderCalendar(activities) 
{
    const grid = document.getElementById("cal-grid");
    const title = document.getElementById("cal-title");

    title.textContent = `${MONTHS[viewMonth]} ${viewYear}`;

    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells = [];
    const now = new Date();
    for (let i = 0; i < firstWeekday; i++) 
        {
            cells.push(el("li", "cal-empty"));
        }

    for (let day = 1; day <= daysInMonth; day++) 
        {
            const cell = el("li");
            const bcell = el("button", "cal-day");
            bcell.dataset.day = day;
            if (now.getFullYear() === viewYear && now.getMonth() === viewMonth && now.getDate() === day)
                {
                    bcell.classList.add("today");
                }
            bcell.textContent = day;
            cell.appendChild(bcell);
            const dayActivities = getActivitiesForDay(activities, viewYear, viewMonth, day);
            if (dayActivities.length > 0) {
                bcell.classList.add(dayActivities[0].category);
            }
            cells.push(cell);
        }


    grid.replaceChildren(...cells);
};


function initCalendar(activities) {
    document.querySelector('#cal-prev').addEventListener('click', () => {
        viewMonth--;
        if (viewMonth < 0) {
            viewMonth = 11;
            viewYear--;
        }
        renderCalendar(activities);
    });

    document.querySelector("#cal-next").addEventListener("click", () => {
        viewMonth++;
        if (viewMonth > 11) {
            viewMonth = 0;
            viewYear++;
        };

    renderCalendar(activities);
    });

    document.querySelector('#cal-grid').addEventListener('click', event => {
        const button = event.target.closest('button.cal-day');
        if (!button) return;
        showDayDetails(activities, Number(button.dataset.day));
    });
    renderCalendar(activities);
};

function showDayDetails(activities, day) {
    const info = document.querySelector('#cal-info');
    const dayActivities = getActivitiesForDay(activities, viewYear, viewMonth, day);

    const dateText = new Date(viewYear, viewMonth, day).toLocaleDateString(
        'en-US', { weekday: 'long', month: 'long', day: 'numeric' }
    );

    const items = [el('h4', null, dateText)];

    if (dayActivities.length === 0)
    {
        items.push(el('p', null, 'No activities this day.'));
    }
    else 
    {
        const list = el('ul');
        list.append(...dayActivities.map(activity => {
            const li = el('li');
            const start = new Date(activity.start);
            const time = activity.start.endsWith('T00:00:00')
                ? 'All day'
                : start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
        
            li.append(
                el('strong', null, activity.title),
                el('p', null, `${time} · ${activity.location}`)
            );
            return li;
        }));
        items.push(list);  
    }
    info.replaceChildren(...items);
        
}



