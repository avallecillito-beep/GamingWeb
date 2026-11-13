/* =========================================
   GAMING CLUB'S PORTAL - JAVASCRIPT
   ========================================= */


/* =========================================
   CALENDAR
   ========================================= */

/* ---------- DATA: EDIT THESE LISTS ---------- */

// Activities that repeat every week (leave the list empty if there are none)
// day: 0 = Sunday, 1 = Monday ... 6 = Saturday
// day, title,
const weeklyActivities = [
    { day: 3, title: "Game Night",   detail: "Free play in the Gaming Room - 4:00 PM" },
    { day: 5, title: "Valorant 5v5", detail: "Team practice and scrims - 3:00 PM" }
];

// Activities on a specific date (format: "YYYY-MM-DD")
const specialActivities = [
    { date: "2026-11-14", title: "League of Legends Clash", detail: "Club teams compete - 2:00 PM" },
    { date: "2026-11-20", title: "Smash Bros Tournament",   detail: "Sign up at the Gaming Room - 3:00 PM" },
    { date: "2026-12-05", title: "Holiday Gaming Party",    detail: "Games, food and prizes - 5:00 PM" }
];

// Days the Gaming Room is CLOSED (format: "YYYY-MM-DD")
// reason: why it is closed (holiday, maintenance, exams...)
const closedDays = [
    { date: "YYYY-MM-DD", reason: "Reason" },
    { date: "YYYY-MM-DD", reason: "Reason" }
];

/* ---------- END OF DATA ---------- */


const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

const defaultInfo = "<p>Click a highlighted day to see the details.</p>";

const calGrid  = document.getElementById("cal-grid");
const calTitle = document.getElementById("cal-title");
const calInfo  = document.getElementById("cal-info");
const calPrev  = document.getElementById("cal-prev");
const calNext  = document.getElementById("cal-next");

const today = new Date();

// The month being shown (starts with the current month)
let shownYear  = today.getFullYear();
let shownMonth = today.getMonth();

// Turns a date into "YYYY-MM-DD"
function toKey(year, month, day) {
    const mm = String(month + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    return year + "-" + mm + "-" + dd;
}

// Returns every activity on a given day
function getActivities(year, month, day) {
    const key = toKey(year, month, day);
    const weekDay = new Date(year, month, day).getDay();

    const weekly  = weeklyActivities.filter(a => a.day === weekDay);
    const special = specialActivities.filter(a => a.date === key);

    return special.concat(weekly);
}

// Returns the closed-day info of a given day (undefined if the room is open)
function getClosed(year, month, day) {
    const key = toKey(year, month, day);
    return closedDays.find(c => c.date === key);
}

// Shows the details of the selected day under the calendar
function showInfo(day, activities, closed) {
    let html = "<p><strong>" + monthNames[shownMonth] + " " + day + "</strong></p>";

    if (closed) {
        html += "<p><span class='cal-info-closed'>Gaming Room closed</span><br>" + closed.reason + "</p>";
    }

    activities.forEach(a => {
        html += "<p><span class='cal-info-title'>" + a.title + "</span><br>" + a.detail + "</p>";
    });

    calInfo.innerHTML = html;
}

// Draws the month
function renderCalendar() {
    calGrid.innerHTML = "";
    calTitle.textContent = monthNames[shownMonth] + " " + shownYear;
    calInfo.innerHTML = defaultInfo;

    const firstWeekDay = new Date(shownYear, shownMonth, 1).getDay();
    const daysInMonth  = new Date(shownYear, shownMonth + 1, 0).getDate();

    // Empty cells before day 1, so it starts on the right weekday
    for (let i = 0; i < firstWeekDay; i++) {
        const empty = document.createElement("li");
        empty.className = "cal-day empty";
        empty.setAttribute("aria-hidden", "true");
        calGrid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const activities = getActivities(shownYear, shownMonth, day);
        const closed = getClosed(shownYear, shownMonth, day);

        const cell = document.createElement("li");
        cell.className = "cal-day";

        if (closed || activities.length > 0) {
            // If a day is closed AND has an activity, the closed color wins
            cell.classList.add("clickable", closed ? "closed" : "activity");

            // A <button> inside the <li> makes the day clickable
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = day;

            const titles = activities.map(a => a.title);
            if (closed) {
                titles.unshift("Closed: " + closed.reason);
            }
            button.title = titles.join(", ");

            button.addEventListener("click", () => {
                document.querySelectorAll(".cal-day.selected")
                    .forEach(d => d.classList.remove("selected"));
                cell.classList.add("selected");
                showInfo(day, activities, closed);
            });

            cell.appendChild(button);
        } else {
            cell.textContent = day;
        }

        const isToday = day === today.getDate() &&
                        shownMonth === today.getMonth() &&
                        shownYear === today.getFullYear();

        if (isToday) {
            cell.classList.add("today");
            cell.setAttribute("aria-current", "date");
        }

        calGrid.appendChild(cell);
    }
}

// Previous / next month buttons
calPrev.addEventListener("click", () => {
    shownMonth--;
    if (shownMonth < 0) {
        shownMonth = 11;
        shownYear--;
    }
    renderCalendar();
});

calNext.addEventListener("click", () => {
    shownMonth++;
    if (shownMonth > 11) {
        shownMonth = 0;
        shownYear++;
    }
    renderCalendar();
});

renderCalendar();
