/* Monthly payments: reads the published Google Sheet (CSV), fills the
   leaderboard table and feeds the LED board scenes. */

import { whenVisible, localDate, el } from './helpers.js';
import { showScoreScenes } from './led-board.js';
import { parseCSV } from './csv.js';

const PAYMENTS_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR7OEccxiQjQYCur6M2sFngGC_ULGsH7HGwXvYz6X4bA5JxRSxm_sM-VzfIH_kff_5MIuZx6qWAhqoU/pub?gid=1464243982&single=true&output=csv';

const paymentDateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });
let lastPayments = ''; // what is on screen, so a refresh with the same data changes nothing

// Sheet columns: Gamertag, Date (YYYY-MM-DD or YYYY/MM/DD). The first row is the header.
function parsePayments(csvText) {
    const [, ...rows] = parseCSV(csvText.trim());
    return rows
        .map(([gamertag = '', rawDate = '']) => ({
            gamertag: gamertag.trim(),
            date: rawDate.trim().replaceAll('/', '-')
        }))
        .filter(payment => payment.gamertag && /^\d{4}-\d{2}-\d{2}$/.test(payment.date));
}

export function messageRow(text) {
    const row = el('tr', 'no-payments');
    const cell = el('td', null, text);
    cell.colSpan = 3;
    row.append(cell);
    return row;
}

function renderPayments(payments) {
    const tbody = document.querySelector('.payments-table tbody');
    const sorted = [...payments].sort((a, b) => a.date.localeCompare(b.date));
    const snapshot = JSON.stringify(sorted);
    if (snapshot === lastPayments) return;
    lastPayments = snapshot;

    if (sorted.length === 0) {
        tbody.replaceChildren(messageRow('No payments yet.'));
        showScoreScenes([]);
        return;
    }

    const rows = sorted.map((payment, index) => {
        const row = el('tr');
        const rankCell = el('td');
        rankCell.append(el('span', 'rank-badge', String(index + 1).padStart(2, '0')));

        const dateCell = el('td');
        const time = el('time', null, paymentDateFormat.format(localDate(payment.date)));
        time.dateTime = payment.date;
        dateCell.append(time);

        row.append(rankCell, el('td', null, payment.gamertag), dateCell);
        return row;
    });

    tbody.replaceChildren(...rows);
    powerOnWhenVisible(tbody.closest('table'));
    showScoreScenes(buildScenes(sorted));
}

// What the LED board shows: how many paid, who paid first, and the month
function buildScenes(sorted) {
    const count = sorted.length;
    const first = sorted[0];
    const latest = sorted[count - 1];
    const latestDate = localDate(latest.date);
    const monthName = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(latestDate);
    return [
        {
            shape: 'text',
            text: String(count).padStart(2, '0'),
            label: 'Members who paid',
            caption: `${count} ${count === 1 ? 'member' : 'members'} paid this month`
        },
        {
            shape: 'trophy',
            tint: '--color-gold',
            label: 'First to pay',
            caption: `First to pay: ${first.gamertag}`
        },
        {
            shape: 'text',
            text: monthName.toUpperCase(),
            label: 'Latest payment',
            caption: `Latest payment: ${latest.gamertag}, ${paymentDateFormat.format(latestDate)}`
        }
    ];
}

// The rows type in the first time the board scrolls into view (see .is-on in the CSS)
function powerOnWhenVisible(table) {
    if (table.classList.contains('is-on')) return;
    whenVisible(table, () => table.classList.add('is-on'), { threshold: .3 });
}

export async function loadPayments() {
    const tbody = document.querySelector('.payments-table tbody');
    try {
        const response = await fetch(PAYMENTS_URL);
        if (!response.ok) {
            throw new Error(`Payments request failed (${response.status})`);
        }
        renderPayments(parsePayments(await response.text()));
    } catch (error) {
        console.error(error);
        tbody.replaceChildren(messageRow('Payments could not load. Refresh the page or ask a board member.'));
    }
}
