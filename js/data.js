'use strict';

async function loadJSON(path)
{
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error(`Could not load ${path} (status ${response.status})`);
    }
    return response.json();
}; //load the info from json (with a http request to the server)


function sortByDate(activities) 
{
    return [...activities].sort((a, b) => new Date(a.start) - new Date(b.start));
};

function countByCategory(activities, category)
{
    return activities.filter(activity => activity.category === category).length;
};

function safeHttpsUrl(value) { //To make sure the url is safe to use and is https
    try {
        const url = new URL(value);
        return url.protocol === 'https:' ? url.href : null;
    } catch {
        return null;
    }
}

function el(tag, className, text) { //Helper so to write less code when creating elements
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
};

function buildMemberCard(member)
{
    const card = el("article", "card");
    const figure = el("figure");
    const img = el("img", "ebsimg");
    img.src = member.photo;
    img.alt = `${member.name}, ${member.position}`;
    const figcaption = el("figcaption");
    const role = el("p", "ebsrole", member.position);
    const games = el("ul", "ebsgames");
    member.games.forEach(game => {
        const li = el('li');
        const gameUrl = safeHttpsUrl(game.source);
    
        if (gameUrl) {
            const link = el('a', null, game.gname);
            link.href = gameUrl;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            li.append(link);
        } else {
            li.textContent = game.gname;
        }
    
        games.append(li);
    });
    const ig = el("a", "insta", "Instagram");
    const igUrl = safeHttpsUrl(member.instagram);
    if (igUrl) 
        {
            ig.href = igUrl;
            ig.target = '_blank';
            ig.rel = 'noopener noreferrer';
        }
    const name = el("h3", "ebsname", member.name);
    card.append(figure);
    figure.append(img, figcaption);
    figcaption.append(name, role, games, ig);

    return card;
};

function renderMembers(members)
{
    const container = document.querySelector('#EB');
    container.replaceChildren(... members.map(buildMemberCard));
}


function getNextOutreach(activities, now)
{
    return activities.filter(activity => new Date(activity.start) > now)[0];
};