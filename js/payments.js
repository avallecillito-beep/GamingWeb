'use strict';

const PAYMENTS_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR7OEccxiQjQYCur6M2sFngGC_ULGsH7HGwXvYz6X4bA5JxRSxm_sM-VzfIH_kff_5MIuZx6qWAhqoU/pub?gid=1464243982&single=true&output=csv';

function parsePayments(csvText) {
    const lines = csvText.trim().split(/\r?\n/);
    lines.shift();                                 

    return lines
        .map(line => {
            const [gamertag, rawDate] = line.split(',');
            return {
                gamertag,
                date: rawDate ? rawDate.replaceAll('/', '-') : ''
            };
        })
        .filter(p => p.gamertag && /^\d{4}-\d{2}-\d{2}$/.test(p.date));
}


function messageRow(text) {
    const row = el('tr', 'no-payments');
    const cell = el('td', null, text);
    cell.colSpan = 3;
    row.append(cell);
    return row;
}

function renderPayments(payments) {
    const tbody = document.querySelector('.Payments tbody');
    const sorted = [...payments].sort((a, b) => a.date.localeCompare(b.date));

    if (sorted.length === 0) {
        tbody.replaceChildren(messageRow('No payments yet.'));
        return;
    }

    const rows = sorted.map((payment, index) => {
        const row = el('tr');
        row.append(
            el('td', null, String(index + 1)),
            el('td', null, payment.gamertag),
            el('td', null, payment.date)
        );
        return row;
    });

    tbody.replaceChildren(...rows);
}

async function loadPayments() {
    const tbody = document.querySelector('.Payments tbody');
    try {
        const response = await fetch(PAYMENTS_URL);
        if (!response.ok) {
            throw new Error(`Payments request failed (${response.status})`);
        }
        renderPayments(parsePayments(await response.text()));
    } catch (error) {
        console.error(error);
        tbody.replaceChildren(messageRow('Payments are unavailable right now.'));
    }
}