/* Executive Board: the "character select" built from data/members.json. */

import { safeHttpsUrl, safeImagePath, el } from './helpers.js';

/* ---------- Executive Board: character select ----------
   The roster of portraits works as tabs (WAI-ARIA tabs pattern):
   choosing a portrait shows that member's panel. Only one panel is
   visible at a time; the others have the hidden attribute. */

function buildGameList(games) {
    const list = el('ul', 'ebsgames');
    games.forEach(game => {
        const item = el('li');
        const gameUrl = safeHttpsUrl(game.source);

        if (gameUrl) {
            const link = el('a', null, game.gname);
            link.href = gameUrl;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            item.append(link);
        } else {
            item.textContent = game.gname;
        }

        list.append(item);
    });
    return list;
}

// A small camera icon drawn with SVG elements (no innerHTML)
function buildCameraIcon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('aria-hidden', 'true');

    const shapes = [
        ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 5 }],
        ['circle', { cx: 12, cy: 12, r: 4 }],
        ['circle', { cx: 17.5, cy: 6.5, r: 1, fill: 'currentColor', stroke: 'none' }]
    ];
    shapes.forEach(([tag, attributes]) => {
        const shape = document.createElementNS(ns, tag);
        Object.entries(attributes).forEach(([name, value]) => shape.setAttribute(name, String(value)));
        svg.append(shape);
    });
    return svg;
}

// "Instagram" button that shows the member's @handle, read from the URL
function buildInstagramLink(igUrl) {
    const handle = new URL(igUrl).pathname.split('/').filter(Boolean)[0];
    const label = handle ? `@${handle}` : 'Instagram';

    const link = el('a', 'button ig-button');
    link.href = igUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    // The accessible name starts with the visible text (WCAG 2.5.3)
    link.setAttribute('aria-label', `${label} on Instagram`);
    link.append(buildCameraIcon(), el('span', null, label));
    return link;
}

const firstName = member => member.name.split(' ')[0];

// Portrait photo (decorative: the name is right next to it)
function buildPortrait(member, loading) {
    const img = el('img');
    const src = safeImagePath(member.photo);
    if (src) img.src = src;
    img.alt = '';
    img.width = 900;
    img.height = 1600;
    img.loading = loading;
    return img;
}

function buildMemberPanel(member, index) {
    const panel = el('article', 'board-panel');
    panel.id = `board-panel-${index}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `board-tab-${index}`);
    panel.dataset.name = firstName(member); // the big name drawn behind the panel
    panel.hidden = index !== 0;

    const figure = el('figure', 'board-portrait holo-card');
    figure.append(buildPortrait(member, index === 0 ? 'eager' : 'lazy'));

    const profile = el('section', 'board-profile');
    profile.append(
        el('p', 'ebsrole', member.position),
        el('h3', 'ebsname', member.name),
        el('p', 'ebsgames-label', 'Favorite games'),
        buildGameList(member.games)
    );

    const igUrl = safeHttpsUrl(member.instagram);
    if (igUrl) profile.append(buildInstagramLink(igUrl));

    panel.append(figure, profile);
    return panel;
}

function buildRosterTab(member, index) {
    const item = el('li');
    item.setAttribute('role', 'presentation');

    const tab = el('button', 'board-tab');
    tab.type = 'button';
    tab.id = `board-tab-${index}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `board-panel-${index}`);
    tab.setAttribute('aria-selected', String(index === 0));
    tab.tabIndex = index === 0 ? 0 : -1; // only the selected tab is in the Tab order

    tab.append(buildPortrait(member, 'lazy'), el('span', 'board-tab-name', firstName(member)));
    item.append(tab);
    return item;
}

function initBoardSelect(roster, panels) {
    const tabs = [...roster.querySelectorAll('[role="tab"]')];
    const last = tabs.length - 1;

    function select(index, moveFocus) {
        tabs.forEach((tab, i) => {
            const selected = i === index;
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
            panels[i].hidden = !selected;
        });
        if (moveFocus) tabs[index].focus();
    }

    // Event delegation: one listener for every portrait
    roster.addEventListener('click', event => {
        const tab = event.target.closest('[role="tab"]');
        if (tab) select(tabs.indexOf(tab), false);
    });

    // Arrow keys move like a game menu and wrap around at the ends
    roster.addEventListener('keydown', event => {
        const current = tabs.indexOf(document.activeElement);
        if (current < 0) return;
        const targets = {
            ArrowRight: current === last ? 0 : current + 1,
            ArrowLeft: current === 0 ? last : current - 1,
            Home: 0,
            End: last
        };
        if (!(event.key in targets)) return;
        event.preventDefault();
        select(targets[event.key], true);
    });
}

export function renderMembers(members) {
    const container = document.querySelector('#board-members');
    if (!members.length) {
        container.replaceChildren(el('p', null, 'No board profiles are available.'));
        return;
    }

    const roster = el('ul', 'board-roster');
    roster.setAttribute('role', 'tablist');
    roster.setAttribute('aria-label', 'Board members');
    roster.append(...members.map(buildRosterTab));

    const panels = members.map(buildMemberPanel);
    container.replaceChildren(roster, ...panels);
    initBoardSelect(roster, panels);
}
