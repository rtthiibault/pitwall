/* Pages publiques de Pitwall. Une saison consultée ne modifie jamais celle des jeux. */
(function (F1) {
  'use strict';
  F1.createHub = function ({ S, esc, fmtJ, pwAgo, pwTags, route, toast, rewards }) {
    const arcade = F1.arcade;
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => [...document.querySelectorAll(s)];
    const pad = (n) => String(n).padStart(2, '0');
    const fold = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
    const time = (d, opts = { hour: '2-digit', minute: '2-digit' }) => new Date(d).toLocaleString('fr-FR', opts);
    const day = (d) => time(d, { day: 'numeric', month: 'short' });
    const fullName = (d) => [d.given, d.family].join(' ');
    const url = (s) => /^https:\/\/\S+$/i.test(s) ? esc(s) : '#';
    const paths = {
      camera: 'M3 6.5h4L9 4h6l2 2.5h4a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
      search: 'M20.5 20.5 16 16M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
      next: 'm9 5 7 7-7 7', prev: 'm15 5-7 7 7 7',
      go: 'M4 12h16m-7-7 7 7-7 7', back: 'M20 12H4m7-7-7 7 7 7', out: 'M5 19 19 5M6 5h13v13',
      x: 'm5 5 14 14M19 5 5 19',
      calendar: 'M4 5h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V6q0-1 1-1ZM8 3v4m8-4v4M3 10h18',
      pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
      flash: 'M14 2 4 14h7l-1 8L20 9h-7z', save: 'M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5z',
      cup: 'M7 3h10v6a5 5 0 1 1-10 0V3m0 2H3v2q0 5 5 5m9-7h4v2q0 5-5 5m-4 2v5m-4 2h8',
      clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
      download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
      share: 'M12 15V2m-5 5 5-5 5 5M7 10H4v11h16V10h-3'
    };
    const icon = (k) => `<svg class="pit-i" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
    const logo = $('.topbar .logo').outerHTML;
    const links = [['', 'Accueil'], ['paddock', 'Paddock Wire · Actualités'], ['calendrier', 'Calendrier'], ['classements', 'Classements'], ['pilotes', 'Pilotes'], ['ecuries', 'Écuries']];
    const community = [['communaute', 'Espace communauté'], ['quiz', 'Quiz du jour'], ['ligues', 'Pronostics et ligues'], ['amis', 'Mes amis'], ['messagerie', 'Messagerie'], ['favoris', 'Articles enregistrés']];
    const games = [['manager', 'F1 Manager'], ['carriere', 'Carrière'], ['paris', 'Paris virtuels'], ['mes-paris', 'Mes paris'], ['pass', 'Pass Pitwall'], ['succes', 'Mes succès']];
    const extra = [['circuits', 'Circuits'], ['duel', 'Comparateur de pilotes']];
    const footer = () => `<div class="pit-foot">${logo}<nav><button data-pit="search">${icon('search')}Rechercher</button>${[...links.slice(1), ...extra, ...community.slice(0, 2), ...games.slice(0, 4)].map(([r, n]) => `<a href="#/${r}">${n}</a>`).join('')}<a href="identite/">Identité visuelle</a></nav></div>`;
    document.fonts.ready.then(F1.fx.navIndicator);
    // La barre principale garde ses raccourcis. Le second niveau suit la rubrique et la saison.
    function sectionNav(route, parts) {
      if (!route) return '';
      const key = ({gp:'calendrier',pilote:'pilotes',ecurie:'ecuries'})[route] || route;
      const section = [
        ['Championnat', [['calendrier','Calendrier'],['circuits','Circuits 3D'],['classements','Classements'],['pilotes','Pilotes'],['ecuries','Écuries'],['duel','Comparateur']]],
        ['Paddock', [['paddock','Actualités'],['favoris','Enregistrés']]],
        ['Jeux', [['manager','F1 Manager'],['carriere','Carrière'],['pass','Pass'],['succes','Succès']]],
        ['Communauté', [['communaute','Accueil'],['ligues','Mes ligues'],['paris','Paris'],['mes-paris','Statistiques'],['quiz','Quiz du jour']]],
        ['Mon espace', [['profil','Profil'],['amis','Amis'],['messagerie','Messagerie'],['notifications','Notifications'],['parametres','Paramètres']]]
      ].find(([,items])=>items.some(([k])=>k===key));
      if (!section) return '';
      const [name,items] = section;
      const year = +parts[['gp','pilote','ecurie'].includes(route)?2:1];
      const suffix = name === 'Championnat' && years().includes(year) ? '/'+year : '';
      const tabs = items.map(([k,label])=>`<a href="#/${k}${k==='circuits'?'':suffix}" ${key===k?'aria-current="page"':''}>${label}</a>`).join('');
      return `<nav class="pw-sections" aria-label="${name}"><b>${name}</b><div>${tabs}</div>
        ${arcade.control()}<button data-pit="search" aria-label="Recherche Pitwall">${icon('search')}<kbd>/</kbd></button></nav>`;
    }
    function navigation(r) {
      if ($('#finder').open) $('#finder').close();
      const current = ({ gp: 'calendrier', circuits: 'calendrier', pilote: 'pilotes', ecurie: 'ecuries', duel: 'pilotes' })[r] ?? r;
      $$('[data-r]').forEach((el) => {
        el.classList.toggle('active', el.dataset.r === current);
        if (el.dataset.r === current) el.setAttribute('aria-current', 'page');
        else el.removeAttribute('aria-current');
      });
      F1.fx.navIndicator();
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input, textarea, select, [contenteditable]') && !$('#modal').children.length && !$('dialog[open],#lights[open],.pw-atlas[open]')) {
        e.preventDefault();
        search();
      }
    });
    const action = (act, name, ic, light = false) => `<button class="pit-btn${light ? ' alt' : ''}" data-pit="${act}">${icon(ic)}${name}</button>`;
    const more = (href, label) => `<a class="pit-link" href="#/${href}">${label}${icon('go')}</a>`;
    const title = (name, side = '') => `<div class="pit-title"><h2>${name}</h2>${side}</div>`;
    const heading = (name, info = '', side = '') => `<header class="pit-heading"><div>${info ? `<div class="pit-over">${info}</div>` : ''}<h1>${name}</h1></div>${side}</header>`;
    const empty = (msg) => `<div class="pit-empty">${msg}</div>`;
    const archived = new Map();
    const years = () => [...new Set([S.f1.year, S.f1.prev?.year, S.f1.upcoming?.year, ...Object.keys(S.meta?.seasons || {}).map(Number)])].filter(Boolean).sort((a, b) => b - a);
    const seasons = () => [S.f1, S.f1.prev, S.f1.upcoming, ...archived.values()].filter(Boolean);
    const season = (year, ranked = false) => year ? seasons().find((s) => s.year === year) : (ranked && !S.f1.doneCount && S.f1.prev?.doneCount ? S.f1.prev : S.f1);
    const driver = (id) => seasons().map((s) => s.drivers.get(id)).find(Boolean);
    function yearUrl(path, year) {
      const parts = location.hash.split('/');
      if (path === 'classements' && parts[3] === 'teams') return path + '/' + year + '/teams';
      if (path === 'duel') {
        const ids = $$('[data-duel]').map((x) => x.value);
        return [path, year, ...ids].join('/');
      }
      return path + '/' + year;
    }
    const yearLinks = (path, s) => `<nav class="pit-options" aria-label="Saison" data-years="${path}" data-year="${s.year}">${years().map((y) => `<a href="#/${esc(yearUrl(path, y))}" class="${y === s.year ? 'sel' : ''}">${y}</a>`).join('')}</nav>`;
    function updateYears() {
      $$('[data-years]').forEach((el) => { el.outerHTML = yearLinks(el.dataset.years, { year: +el.dataset.year }); });
    }
    const loading = new Set();
    function archive(year) {
      if (year < 2025 || year > S.f1.year || !Number.isInteger(year) || archived.has(year)) return empty('Saison indisponible. ' + more('calendrier', 'Retour au calendrier'));
      if (!loading.has(year)) {
        loading.add(year);
        F1.data.loadSnapshot(year).then((raw) => {
          archived.set(year, raw ? F1.data.normalize(raw, 'snapshot') : null);
          loading.delete(year);
          if (location.hash.split('/').includes(String(year))) route();
        });
      }
      return empty('Chargement de la saison ' + year + '…');
    }

    /* Recherche locale, y compris les liens profonds et les contenus du fil. */
    function search() {
      if (!S.f1) return;
      const box = $('#finder');
      box.innerHTML = `<div>${icon('search')}<input type="search" aria-label="Rechercher sur Pitwall" placeholder="Pilote, écurie, Grand Prix, article…" autofocus>
        <button data-pit="close" aria-label="Fermer">${icon('x')}</button></div><section></section>`;
      const input = box.querySelector('input');
      const index = [];
      const add = (name, href, type, tags = '') => index.push({ name, href, type, q: fold(name + ' ' + tags) });
      [...links, ...extra, ...community, ...games].forEach(([r, name]) => add(name, '#/' + r, 'Rubrique'));
      S.f1.drivers.forEach((d) => add(fullName(d), `#/pilote/${d.id}/${S.f1.year}`, 'Pilote', d.code + ' ' + d.number));
      S.f1.teams.forEach((t) => add(t.short, `#/ecurie/${t.id}/${S.f1.year}`, 'Écurie', t.name));
      seasons().forEach((s) => s.races.forEach((r) => add(r.nameFr + ' ' + s.year, gpUrl(r), 'Grand Prix', r.circuit + ' ' + r.locality + ' ' + r.countryFr)));
      articles().forEach((x) => add(x.title, x.url, x.source));
      input.oninput = () => {
        const q = fold(input.value);
        box.querySelector('section').innerHTML = index.filter((x) => q.split(/\s+/).every((term) => x.q.includes(term))).slice(0, q ? 20 : 10).map((x) =>
          `<a href="${x.href.startsWith('#/') ? esc(x.href) : url(x.href)}" ${x.href.startsWith('#/') ? '' : 'target="_blank" rel="noopener noreferrer"'}><span>${esc(x.name)}</span><small>${esc(x.type)}</small>${icon('out')}</a>`
        ).join('') || empty('Aucun résultat pour cette recherche.');
      };
      input.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.isComposing) box.querySelector('a')?.click();
        if (e.key === 'ArrowDown') box.querySelector('a')?.focus();
      };
      input.oninput();
      box.showModal();
      input.focus();
    }

    /* Articles enregistrés sur cet appareil, même après leur sortie du flux. */
    const storage = 'pitwall:reading:v1';
    let saved = [];
    try {
      const data = JSON.parse(localStorage.getItem(storage));
      if (Array.isArray(data)) saved = data.filter((x) => x && x.id && url(x.url) !== '#');
    } catch { /* stockage privé */ }
    const articles = () => {
      const seen = new Set();
      return F1.news.items().filter((x) => {
        const k = fold(x.title);
        if (seen.has(k) || url(x.url) === '#') return false;
        seen.add(k);
        return true;
      });
    };
    const bookmark = (x) => {
      const on = saved.some((a) => a.id === x.id);
      const label = on ? 'Retirer des favoris' : 'Enregistrer cet article';
      return `<button class="pit-mark" data-pit="save" data-id="${esc(x.id)}" aria-label="${label}" title="${label}" aria-pressed="${on}">${icon('save')}</button>`;
    };
    function save(el) {
      const id = el.dataset.id;
      const x = [...saved, ...F1.news.items()].find((a) => a.id === id);
      if (!x) return;
      const exists = saved.includes(x);
      saved = exists ? saved.filter((a) => a.id !== id) : [x, ...saved];
      try { localStorage.setItem(storage, JSON.stringify(saved)); }
      catch { toast('', 'Stockage indisponible. Modification temporaire.'); }
      if (location.hash === '#/favoris') route();
      else $$('.pit-mark').filter((b) => b.dataset.id === id).forEach((b) => { b.outerHTML = bookmark(x); });
      toast(icon('save'), exists ? 'Article retiré' : 'Article enregistré dans <a href="#/favoris">mes favoris</a>');
    }
    const savedLink = () => `<a class="pit-btn alt" href="#/favoris">${icon('save')}Mes favoris</a>`;
    // Miniatures Wikimedia Commons sous CC BY-SA 4.0, créditées en pied de page.
    const photos = {
      spielberg: { title: 'Charles Leclerc en Autriche en 2023', by: 'Lukas Raich', source: 'https://commons.wikimedia.org/wiki/File:FIA_F1_Austria_2023_Nr._16_(4).jpg' },
      sakhir: { title: 'Lewis Hamilton à Bahreïn en 2026', by: 'Liauzh', source: 'https://commons.wikimedia.org/wiki/File:2026_Bahrain_GP_-_Ferrari_-_Lewis_Hamilton_-_Qualifying.jpg' },
      monza: { title: 'Lewis Hamilton sur la grille à Monza en 2026', by: 'Gzzz', source: 'https://commons.wikimedia.org/wiki/File:Hamilton_Italian_Grand_Prix_2026_(2).jpg' },
      piastri: { title: 'Oscar Piastri à Zandvoort en 2026', by: 'Steffen Prößdorf', source: 'https://commons.wikimedia.org/wiki/File:2026-08-21_Motorsport,_Formel_1,_Gro%C3%9Fer_Preis_der_Niederlande_2026_STP_2340.jpg' },
      zandvoort: { title: 'Charles Leclerc et Oscar Piastri aux Pays-Bas en 2026', by: 'Steffen Prößdorf', source: 'https://commons.wikimedia.org/wiki/File:2026-08-23_Motorsport,_Formel_1,_Gro%C3%9Fer_Preis_der_Niederlande_2026_STP_2908.jpg' },
      verstappen: { title: 'Max Verstappen à Bahreïn en 2026', by: 'Liauzh', source: 'https://commons.wikimedia.org/wiki/File:2026_Bahrain_GP_-_Red_Bull_-_Max_Verstappen_-_FP2.jpg' },
      silverstone: { title: 'Lando Norris et George Russell à Silverstone en 2026', by: 'Jason Puddephatt', source: 'https://commons.wikimedia.org/wiki/File:Lando_Norris_McLaren_and_George_Russell_Mercedes_(55383745796).jpg' },
      antonelli: { title: 'Kimi Antonelli à Bahreïn en 2026', by: 'Liauzh', source: 'https://commons.wikimedia.org/wiki/File:2026_Bahrain_GP_-_Mercedes_-_Kimi_Antonelli_-_Race.jpg' },
      singapour: { title: 'Lewis Hamilton à Singapour en 2026', by: 'Liauzh', source: 'https://commons.wikimedia.org/wiki/File:2026_Singapore_GP_-_Ferrari_-_Lewis_Hamilton_-_Sprint_Race.jpg' }
    };
    const art = (key) => `<img class="pit-art" loading="lazy" src="assets/photos/${key}.jpg" title="${photos[key].title} · © ${photos[key].by}" alt="">`;
    const driverPhoto = { max_verstappen: 'verstappen', piastri: 'piastri', hamilton: 'singapour',
      leclerc: 'spielberg', antonelli: 'antonelli', norris: 'silverstone', russell: 'silverstone' };
    const teamPhoto = { mclaren: 'piastri', ferrari: 'sakhir', mercedes: 'antonelli', red_bull: 'verstappen' };
    function storyArt(team, tags, i) {
      // Si la photo de l’éditeur est indisponible, privilégier les pilotes cités.
      const photo = tags.drivers.length === 1 && driverPhoto[tags.drivers[0]];
      if (photo) return art(photo);
      const people = tags.drivers.map(driver).filter((d) => d && F1.visuals.portrait(d.id)).slice(0, 2);
      if (people.length) return `<div class="pit-press">${people.map(face).join('')}</div>`;
      return art(teamPhoto[team] || (i % 2 ? 'silverstone' : 'zandvoort'));
    }
    function story(x, i) {
      const tags = pwTags(x);
      const team = tags.teams[0];
      const topic = team ? F1.teamShort(team) : x.category || 'Paddock';
      return `<article class="pit-story"><a href="${url(x.url)}" target="_blank" rel="noopener noreferrer">
        <div class="pit-shot">${storyArt(team, tags, i)}
          ${url(x.image) !== '#' ? `<img loading="lazy" src="${url(x.image)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
          <span style="--team:${team ? F1.teamColor(team) : 'var(--red)'}">${esc(topic)}</span>
        </div><div class="pit-by">${esc(x.source)} <span>·</span> ${icon('clock')}${pwAgo(Date.parse(x.timestamp))}</div>
        <h3>${esc(x.title)}</h3></a>${bookmark(x)}</article>`;
    }
    const features = (rows) => rows.length ? `<div class="pit-stories">${rows.map(story).join('')}</div>` : '';
    let flashIndex = 0;
    function flash(step = 0) {
      const list = articles().slice(0, 12);
      if (!list.length) return '';
      flashIndex = (flashIndex + step + list.length) % list.length;
      const x = list[flashIndex];
      return `<time>${time(x.timestamp)}</time><a href="${url(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a>`;
    }

    const gpUrl = (r) => `#/gp/${r.round}/${r.season}`;
    const estimate = (s) => ['embedded', 'fallback'].includes(s.source);
    const flag = (r) => r.iso === 'bh'
      ? '<svg class="pit-flag" viewBox="0 0 30 18" aria-hidden="true"><path fill="#ed1633" d="M0 0h30v18H0z"/><path fill="#fff" d="M0 0h8l5 1.8-5 1.8 5 1.8-5 1.8L13 9l-5 1.8 5 1.8-5 1.8 5 1.8-5 1.8H0z"/></svg>'
      : r.iso ? `<img class="pit-flag" src="${esc(F1.flagUrl(r.iso))}" alt="" loading="lazy" onerror="this.remove()">` : '';
    function dateRange(r) {
      const first = r.sessions[0].date;
      const start = first.getMonth() === r.date.getMonth() ? first.getDate() : day(first);
      return (first.toDateString() === r.date.toDateString() ? '' : start + ' – ') + time(r.date, { day: 'numeric', month: 'long', year: 'numeric' });
    }
    const gallery = [
      ['spielberg', 'Spielberg 2023'], ['singapour', 'Singapour 2026'],
      ['zandvoort', 'Zandvoort 2026'], ['monza', 'Monza 2026']
    ];
    let photoIndex = 0;
    try {
      const key = localStorage.getItem('pitwall:photo');
      photoIndex = Math.max(0, gallery.findIndex(([id]) => id === key));
    } catch { /* navigation privée */ }
    function photoCredit() {
      const [key, label] = gallery[photoIndex];
      return `${icon('camera')}${label}<span> · © ${photos[key].by}</span>`;
    }
    function changePhoto(step) {
      photoIndex = (photoIndex + step + gallery.length) % gallery.length;
      const [key] = gallery[photoIndex];
      const img = $('.pit-scene');
      img.alt = photos[key].title;
      img.src = `assets/photos/${key}.jpg`;
      $('.pit-credit').innerHTML = photoCredit();
      try { localStorage.setItem('pitwall:photo', key); } catch { /* navigation privée */ }
    }
    function hero(s) {
      const [key] = gallery[photoIndex];
      const r = s.pending || s.next || s.lastDone;
      if (!r) return empty('Le prochain calendrier sera publié ici.');
      const next = r === s.next;
      const place = r.nameFr.replace(/^Grand Prix /, '');
      const phase = next ? 'Prochain Grand Prix' : r.results ? 'Dernier Grand Prix' : 'Résultats en attente';
      return `<section class="pit-hero"><div class="pit-wrap">
        <div class="pit-kicker"><span>${phase}</span><i></i>Manche ${pad(r.round)} / ${s.races.length}</div>
        <h1 class="${place.length > 13 ? 'long' : ''}">Grand Prix<br>${esc(place)} ${flag(r)}</h1>
        <div class="pit-photo">
          <img class="pit-scene" fetchpriority="high" src="assets/photos/${key}.jpg" alt="${photos[key].title}">
          <div class="pit-gallery">
            <button type="button" data-pit="photo-prev" aria-label="Photo précédente">${icon('prev')}</button>
            <button type="button" class="pit-credit" data-action="credits" title="Voir les crédits photos" aria-live="polite">${photoCredit()}</button>
            <button type="button" data-pit="photo-next" aria-label="Photo suivante">${icon('next')}</button>
          </div>
        </div>
        <div class="pit-when"><span>${icon('calendar')}${dateRange(r)}</span><i></i>${F1.atlas.has(r.circuitId)?`<button class="pw-hero-pin" data-atlas="${r.circuitId}">${icon('pin')}${esc(r.locality)}, ${esc(r.countryFr)} <b>3D</b></button>`:`<span>${icon('pin')}${esc(r.locality)}, ${esc(r.countryFr)}</span>`}</div>
        ${next ? `<div class="pit-count" data-cd="${r.date.getTime()}" aria-label="Compte à rebours avant le départ${estimate(s) ? ' estimé' : ''}" title="Départ${estimate(s) ? ' estimé' : ''} à ${time(r.date)}">
          ${['Jours', 'Heures', 'Minutes', 'Secondes'].map((u, i) => `<div><b data-u="${i}">00</b><small>${u}</small></div>`).join('')}</div>` : ''}
        <div class="pit-actions"><a class="pit-btn" href="${gpUrl(r)}">${r.results ? 'Résultats du GP' : 'Voir le programme'}${icon('go')}</a>
          <a class="pit-btn alt" href="${next ? '#/ligues' : '#/classements'}">${icon('cup')}${next ? 'Pronostiquer' : 'Classements'}</a></div>
      </div></section>`;
    }
    function face(d) {
      const image = F1.visuals.portrait(d.id);
      return `<span class="pit-face" style="--team:${F1.teamColor(d.teamId)}">${esc(d.code)}
        ${image ? `<img loading="lazy" src="${/^assets\/portraits\/[a-z_0-9]+\.jpg$/.test(image.img) ? esc(image.img) : url(image.img)}" alt="" onerror="this.remove()">` : ''}</span>`;
    }
    const sorted = (s, teams) => [...(teams ? s.teams : s.drivers).values()].sort((a, b) => b.points - a.points || a.position - b.position);
    const person = (s, d, teams = false) => {
      const id = teams ? d.id : d.teamId;
      return `<a class="pit-person" href="#/${teams ? 'ecurie' : 'pilote'}/${esc(d.id)}/${s.year}" style="--team:${F1.teamColor(id)}">
        ${teams ? '' : face(d) + raceNumber(d)}<span>${esc(teams ? d.short : fullName(d))}<small>${esc(teams ? driversOf(s, id).map((x) => x.code).join(' · ') : F1.teamShort(id))}</small></span></a>`;
    };
    const driversOf = (s, id) => [...s.drivers.values()].filter((d) => d.teamId === id);
    // Une seule visionneuse active, avec les modèles et numéros du garage.
    const raceNumber = (d) => F1.num.html(d.number, d.teamId, { cls: 'pit-number' });
    const car = (t, live = false) => `<div class="pit-car" role="group" aria-label="Monoplace ${esc(t.short)}">
      ${F1.visuals.car(t.id, { live, lazy: true, view: live ? '34' : 'side', shadow: false })}
      ${live ? '<small>Fais glisser pour tourner la voiture</small>' : ''}</div>`;
    let selectedTeam;
    function garage(s, direction = 0) {
      const teams = sorted(s, true);
      if (!teams.length) return '';
      const current = Math.max(0, teams.findIndex((t) => t.id === selectedTeam));
      const t = teams[(current + direction + teams.length) % teams.length];
      selectedTeam = t.id;
      const drivers = driversOf(s, t.id);
      return `<div class="pit-garage" style="--team:${F1.teamColor(t.id)}">
        <div><a class="pit-team-link" href="#/ecurie/${esc(t.id)}/${s.year}">${esc(t.short)} ${icon('out')}</a>
          <div class="pit-lineup">${drivers.map((d) => person(s, d)).join('')}</div>
          ${drivers.length > 1 ? more(`duel/${s.year}/${drivers[0].id}/${drivers[1].id}`, 'Comparer les pilotes') : ''}
        </div>${car(t, true)}</div>`;
    }
    function showcase(s) {
      if (!s.teams.size) return '';
      const pages = `<div class="pit-actions">${more('pilotes', 'Pilotes')}${more('ecuries', 'Écuries')}</div>`;
      return `<section>${title('La grille ' + s.year, pages)}
        <div class="pit-showcase pit-panel">
          <button data-pit="team-prev" aria-label="Écurie précédente">${icon('prev')}</button>
          <div id="pitGarage" aria-live="polite">${garage(s)}</div>
          <button data-pit="team-next" aria-label="Écurie suivante">${icon('next')}</button>
        </div></section>`;
    }
    function changeTeam(direction) {
      const el = $('#pitGarage');
      el.querySelector('.car3d')?.__car3d?.dispose();
      el.innerHTML = garage(S.f1, direction);
      F1.visuals.hydrate(el);
    }

    let miniTeams = false;
    function mini() {
      const s = season(0, true);
      const list = sorted(s, miniTeams).slice(0, 5);
      return `${title('Classement', `<span class="pit-year">${s.year}</span>`)}
        <div class="pit-mini-box"><div class="pit-tabs">${['Pilotes', 'Constructeurs'].map((name, i) => `<button data-pit="mini" data-tab="${i}" aria-pressed="${!!i === miniTeams}">${name}</button>`).join('')}</div>
        ${s.doneCount ? list.map((d, i) => `<div class="pit-mini-row"><em>${i + 1}</em>${person(s, d, miniTeams)}<b>${fmtJ(d.points)} <small>pts</small></b></div>`).join('') : empty('Classement à venir après la première manche.')}
        ${more('classements/' + s.year + (miniTeams ? '/teams' : ''), 'Classement complet')}</div>`;
    }
    function home() {
      const s = S.f1;
      const list = articles();
      const next = s.races.filter((r) => r.date > Date.now()).slice(0, 3);
      return hero(s) + `<section class="pit-flash"><div class="pit-wrap">${list.length ? `<b>${icon('flash')}Flash info</b>
        <div id="pitFlash" aria-live="polite">${flash()}</div>
        <button data-pit="prev" aria-label="Info précédente">${icon('prev')}</button><button data-pit="next" aria-label="Info suivante">${icon('next')}</button>` : ''}
        <button data-pit="search" aria-label="Rechercher sur Pitwall" title="Rechercher (/)">${icon('search')}<span>Rechercher</span></button>${arcade.control()}
        </div></section>` + arcade.strip() +
        `<div class="pit-wrap pit-home"><div class="pit-columns">
          <section>${title('Dernières actus', more('paddock', 'Toutes les actus'))}
          ${features(list.slice(0, 2)) || empty('Fil indisponible. <button data-action="pw-sync">Réessayer</button>')}
          ${list.slice(2, 4).map((x) => `<a class="pit-brief" href="${url(x.url)}" target="_blank" rel="noopener noreferrer"><time>${time(x.timestamp)}</time><span>${esc(x.title)}</span>${icon('out')}</a>`).join('')}</section>
          <section id="pitMini">${mini()}</section></div>
          <section>${title(next.length ? 'Prochains Grands Prix' : 'Derniers résultats', more('calendrier', 'Calendrier complet'))}
            <div class="pit-grid">${(next.length ? next : s.races.slice(-3)).map((r) => roundCard(s, r)).join('')}</div></section>
          ${showcase(s)}
          <section>${title('Communauté', more('communaute', 'Tout découvrir'))}${tiles(modes.slice(0, 3))}${challenge()}${rewards()}</section>
        </div>`;
    }

    /* Tracés normalisés fournis par js/circuits.js. */
    function map(r) {
      if (F1.atlas.has(r.circuitId)) return F1.atlas.poster(r.circuitId);
      const points = F1.CIRCUITS[r.circuitId];
      if (!points) return '';
      const coords = points.split(' ').map((p) => p.split(',').map(Number));
      const w = Math.max(...coords.map(([x]) => x)), h = Math.max(...coords.map(([, y]) => y));
      return `<svg class="pit-track" viewBox="-50 -50 ${w + 100} ${h + 100}" aria-label="Tracé du circuit" role="img">
        <g transform="translate(0 ${h}) scale(1 -1)"><polygon points="${points}" stroke="currentColor" stroke-width="24" stroke-linejoin="round" fill="none"/>
        <circle cx="${coords[0][0]}" cy="${coords[0][1]}" r="43" fill="var(--red)" stroke="#fff" stroke-width="10"/></g></svg>`;
    }
    function roundCard(s, r) {
      const winner = s.drivers.get(r.results?.[0].driverId);
      const id = r.circuitId;
      return `<article class="pit-round" style="--local:${F1.atlas.venues[id]?.[5]||'#e3e5ec'}" data-kind="${r.results ? 'done' : r.date > Date.now() ? 'next' : 'pending'}${r.sprint ? ' sprint' : ''}">
        <div><small>Manche ${pad(r.round)} ${r.sprint ? '<strong>Sprint</strong>' : ''}
          ${F1.atlas.has(id) ? `<button type="button" class="pw-shortcut" data-atlas="${id}" aria-label="Explorer en 3D · ${esc(r.circuit)}">${F1.atlas.cube} 3D</button>` : ''}</small>${map(r)}</div>
        <h3>${flag(r)}<a href="${gpUrl(r)}">${esc(r.nameFr.replace('Grand Prix ', 'GP '))}</a></h3>
        <p>${esc(r.circuit)}${r.tbc ? ' · À confirmer' : ''}</p>
        <div>${dateRange(r)}${winner ? `<b>${icon('cup')}${esc(winner.family)}</b>` : icon('go')}</div></article>`;
    }
    const modes = [
      ['ligues', 'Pronostics et ligues', 'Sept pronostics par Grand Prix à jouer entre amis.', true],
      ['manager', 'F1 Manager', 'Recrute un pilote et développe ta monoplace.', true],
      ['carriere', 'Carrière', 'Dispute une saison complète, course après course.', true],
      ['paris', 'Paris virtuels', 'Mise tes jetons sur les résultats du week-end.'],
      ['pass', 'Pass Pitwall', 'Débloque des récompenses en jouant.'],
      ['manager/hebdo', 'GP hebdomadaire', 'Affronte les autres managers à armes égales.']
    ];
    const tiles = (rows) => `<div class="pit-grid">${rows.map(([key, name, sub, photo]) => `<a class="pit-tile ${photo ? 'pw-poster' : ''}" href="#/${key}">
      ${photo ? `<img loading="lazy" decoding="async" width="1672" height="941" src="assets/modes/${key}.png" alt="${name}"><span>${sub}${icon('go')}</span>` : `<h3>${name}${icon('go')}</h3><span>${sub}</span>`}</a>`).join('')}</div>`;


    /* Calendrier, séances et résultats */
    const source = (s) => estimate(s) ? 'Horaires estimés · grille provisoire'
      : s.updated ? 'Données du ' + time(s.updated, { dateStyle: 'medium' }) : '';
    function calendar(s) {
      const filters = [['all', 'Tous les GP'], ['next', 'À venir'], ['done', 'Résultats'], ['sprint', 'Sprint']];
      return heading('Calendrier', `${s.races.length} Grands Prix · ${s.races.filter((r) => r.sprint).length} sprints`, yearLinks('calendrier', s)) +
        `<div class="pit-toolbar"><div class="pit-options">${filters.map(([k, n]) => `<button data-pit="filter" data-kind="${k}" aria-pressed="${k === 'all'}">${n}</button>`).join('')}</div>
          ${more('circuits', 'Guide des circuits')}</div>
        <p class="pit-note">${source(s)} · Heures locales (${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)})</p>
        <div class="pit-grid">${s.races.map((r) => roundCard(s, r)).join('')}</div><div class="pit-empty" id="pitNoRace" hidden>Aucune course pour ce filtre.</div>`;
    }
    function filter(el) {
      $$('[data-pit="filter"]').forEach((b) => b.setAttribute('aria-pressed', b === el));
      const key = el.dataset.kind;
      $$('.pit-round').forEach((card) => { card.hidden = key !== 'all' && !card.dataset.kind.split(' ').includes(key); });
      $('#pitNoRace').hidden = !!$('.pit-round:not([hidden])');
    }
    function exportRace(s, round) {
      const r = s.races.find((x) => x.round === round);
      const stamp = (d) => d.toISOString().replace(/[-:]|\.\d+/g, '');
      const clean = (v) => v.replace(/([,;\\])/g, '\\$1').replace(/\r?\n/g, '\\n');
      const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pitwall//Calendrier F1//FR'];
      for (const x of r.sessions) {
        const duration = F1.live.DUR[x.key] || 60;
        lines.push('BEGIN:VEVENT', 'UID:' + [s.year, round, x.key].join('-') + '@pitwall',
          'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(x.date), 'DURATION:PT' + duration + 'M',
          'SUMMARY:' + clean(r.nameFr + ' · ' + x.label + (estimate(s) ? ' (estimé)' : '')),
          'LOCATION:' + clean(r.circuit + ', ' + r.locality), 'END:VEVENT');
      }
      lines.push('END:VCALENDAR', '');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
      link.download = `Pitwall-${s.year}-GP-${round}.ics`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    }
    const metric = (name, value) => `<div><small>${name}</small><b>${value}</b></div>`;
    const table = (heads, rows) => `<div class="pit-table" tabindex="0"><table><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
    const cells = (vals) => `<tr>${vals.map((v) => `<td>${v ?? '—'}</td>`).join('')}</tr>`;
    const position = (x) => x.classified ? x.pos : x.positionText === 'R' ? 'AB' : esc(x.positionText);
    function race(s, round, tab) {
      const r = s.races.find((x) => x.round === round);
      if (!r) return empty('Grand Prix introuvable. ' + more('calendrier', 'Calendrier'));
      const laps = r.results?.[0]?.laps || F1.manager.RACE_LAPS[r.circuitId];
      const weather = r === S.f1.next && S.weather;
      const menu = `<div class="pit-actions"><button class="pit-btn alt" data-pit="export" data-year="${s.year}" data-round="${r.round}">${icon('download')}Agenda (.ics)</button>
        ${action('share', 'Partager', 'share', true)}</div>`;
      const info = `<a href="#/calendrier/${s.year}">${icon('back')} Calendrier ${s.year}</a> · Manche ${pad(round)}${r.sprint ? ' · Sprint' : ''}`;
      const track = `<div class="pit-panel pit-circuit">${F1.atlas.button(r.circuitId) || map(r)}<h3>${esc(r.circuit)}</h3><span>${esc(r.locality)}, ${esc(r.countryFr)}</span>
        <div class="pit-metrics">${metric('Tours', laps || '—')}${metric('Format', r.sprint ? 'Sprint' : 'Classique')}${weather ? metric('Prévisions', weather.temp + ' °C · ' + weather.rain + ' % de pluie') : ''}</div></div>`;
      const schedule = r.sessions.map((x) => {
        const active = s === S.f1, live = !estimate(s) && F1.live.phase(x.key, x.date) === 'live';
        const tag = active ? 'button' : 'div';
        return `<${tag} class="pit-session" ${active ? `data-live="${x.key}" data-round="${r.round}"` : ''}>
          <span>${time(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span><b>${esc(x.label)}</b>
          ${live ? '<strong>En cours</strong>' : ''}<time>${time(x.date)}</time>${active ? icon('next') : ''}</${tag}>`;
      }).join('');
      const program = `<div>${title('Programme', `<span class="pit-note">${dateRange(r)}</span>`)}
        <div class="pit-panel">${schedule}</div>
        <p class="pit-note">Heures locales (${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}) · ${source(s)}${r.tbc ? ' · Grand Prix à confirmer' : ''}</p>
        ${r === S.f1.next ? '<div class="pit-actions"><a class="pit-btn" href="#/ligues">Faire mes pronostics</a><a class="pit-btn alt" href="#/paris">Paris virtuels</a></div>' : ''}</div>`;
      return heading(flag(r) + ' ' + esc(r.nameFr), info, menu) + `<div class="pit-columns pit-week">${program}${track}</div>` + results(s, r, tab);
    }
    function results(s, r, tab) {
      const options = [['race', 'Course', r.results], ['sprint', 'Sprint', r.sprintResults], ['quali', 'Qualifications', r.qualifying]].filter(([, , rows]) => rows?.length);
      if (!options.length) return r.date <= Date.now() ? empty('Résultats en attente de publication.') : '';
      const [key, , list] = options.find(([k]) => k === tab) || options[0];
      const tabs = `<nav class="pit-options">${options.map(([k, label]) => `<a href="${gpUrl(r)}/${k}" class="${key === k ? 'sel' : ''}">${label}</a>`).join('')}</nav>`;
      const quali = key === 'quali';
      const fast = list.find((x) => x.fastestRank === 1);
      const best = list.filter((x) => x.classified && x.grid > x.pos).sort((a, b) => (b.grid - b.pos) - (a.grid - a.pos))[0];
      const surname = (x) => esc(s.drivers.get(x.driverId)?.family || x.driverId);
      const stats = `<div class="pit-metrics">${metric(quali ? 'Pole' : 'Vainqueur', surname(list[0]))}
        ${!quali ? metric('Classés', list.filter((x) => x.classified).length + ' / ' + list.length) : ''}
        ${best ? metric('Meilleure remontée', surname(best) + ' (+' + (best.grid - best.pos) + ')') : ''}
        ${fast ? metric('Meilleur tour', surname(fast) + ' · ' + esc(fast.fastestTime)) : ''}</div>`;
      return title('Résultats', tabs) + stats + table(['Pos.', 'Pilote', ...(quali ? ['Q1', 'Q2', 'Q3'] : ['Grille', 'Gain', 'Tours', 'Temps / statut', 'Points'])],
        list.map((x) => {
          const d = s.drivers.get(x.driverId);
          const gain = x.grid && x.classified ? x.grid - x.pos : null;
          return cells([quali ? x.pos : position(x), d ? person(s, { ...d, teamId: x.teamId }) : esc(x.driverId),
            ...(quali ? [x.q1, x.q2, x.q3].map((v) => esc(v || '—')) : [x.grid || 'Stands', gain > 0 ? '+' + gain : gain, x.laps, esc(x.timeText || x.status), x.points])]);
        }));
    }

    /* Statistiques calculées sur les résultats des Grands Prix, hors sprints. */
    function stats(s, id, teams = false) {
      const matches = (x) => (teams ? x.teamId : x.driverId) === id;
      const rows = s.races.flatMap((r) => (r.results || []).filter(matches));
      const count = (test) => rows.filter(test).length;
      return {
        wins: count((x) => x.pos === 1 && x.classified),
        podiums: count((x) => x.pos <= 3 && x.classified),
        poles: count((x) => x.grid === 1),
        best: count((x) => x.fastestRank === 1),
        outs: count((x) => !x.classified),
        starts: rows.length
      };
    }
    function standings(s, teams) {
      S.standTab = teams ? 'teams' : 'drivers';
      const list = sorted(s, teams);
      const sim = s === S.f1 && !s.finished && S.seasonSim?.[S.standTab];
      const pts = list[0]?.points || 0;
      const tabs = `<div class="pit-toolbar"><nav class="pit-options">
        <a href="#/classements/${s.year}" class="${teams ? '' : 'sel'}">Pilotes</a>
        <a href="#/classements/${s.year}/teams" class="${teams ? 'sel' : ''}">Constructeurs</a></nav>
        ${more('duel/' + s.year, 'Comparer les pilotes')}</div>`;
      const rows = list.map((d, i) => {
        const st = stats(s, d.id, teams);
        const prob = sim && sim.find((x) => x.id === d.id)?.p;
        return cells([s.doneCount ? i + 1 : '—', person(s, d, teams), `<b>${fmtJ(d.points)}</b>`, i && s.doneCount ? '−' + fmtJ(pts - d.points) : '—',
          st.wins, st.podiums, st.poles, st.best, st.outs, ...(sim ? [prob ? (prob < .001 ? '<0,1' : fmtJ(prob * 100)) + ' %' : '—'] : [])]);
      });
      const podium = !s.doneCount ? '' : `<div class="pw-podium">${list.slice(0,3).map((d,i)=>`<a
        href="#/${teams?'ecurie':'pilote'}/${esc(d.id)}/${s.year}" style="--team:${F1.teamColor(teams?d.id:d.teamId)}">
        <em>${i+1}</em>${teams ? '' : face(d)}<div><small>${esc(teams?d.name:F1.teamShort(d.teamId))}</small>
        <b>${esc(teams?d.short:d.family)}</b><span>${fmtJ(d.points)} pts</span></div>${teams ? car(d) : raceNumber(d)}</a>`).join('')}</div>`;
      return heading('Classements', `Championnat ${s.year} · ${s.doneCount} / ${s.races.length} GP`, yearLinks('classements', s)) + tabs + podium +
        `<p class="pit-note">${s.doneCount ? source(s) : 'Aucune manche disputée. Les positions seront publiées après le premier Grand Prix.'}${sim ? ' · Chances de titre simulées par Pitwall' : ''}</p>` +
        table(['Pos.', teams ? 'Écurie' : 'Pilote', 'Points', 'Écart', 'Victoires', 'Podiums', 'Départs en tête', 'Meill. tours', 'Non classés', ...(sim ? ['Titre'] : [])], rows) +
        (s.doneCount ? `<section class="pit-chart">${title('Évolution des points')}
          <p class="pit-note">Points cumulés en course et en sprint, hors ajustements du championnat. Sélectionne une série dans la légende pour la masquer.</p>
          <div class="pit-panel"><div class="chart-wrap" id="chartWrap"></div><div class="legend" id="legend"></div></div></section>` : '');
    }

    /* Grille, fiches individuelles et comparateur. */

    const nationalities = { British: 'Royaume-Uni', Dutch: 'Pays-Bas', Monegasque: 'Monaco', Spanish: 'Espagne', Mexican: 'Mexique', Australian: 'Australie', French: 'France', German: 'Allemagne', Finnish: 'Finlande', Canadian: 'Canada', Thai: 'Thaïlande', Japanese: 'Japon', Chinese: 'Chine', Danish: 'Danemark', American: 'États-Unis', Italian: 'Italie', Argentine: 'Argentine', Argentinian: 'Argentine', Brazilian: 'Brésil', 'New Zealander': 'Nouvelle-Zélande', Austrian: 'Autriche', Swiss: 'Suisse' };
    const nation = (d) => esc(nationalities[d.nationality] || d.nationality);
    const label = (d, teams) => esc(teams ? d.short : fullName(d));
    const badge = (d, teams, s) => d.tbc ? 'À confirmer' : s.doneCount ? fmtJ(d.points) + ' pts' : teams ? nation(d) : esc(d.code);
    const statsStrip = (s, d, teams) => {
      const o = stats(s, d.id, teams);
      return `<div class="pit-metrics">${metric('Points', fmtJ(d.points))}${metric('Victoires', o.wins)}${metric('Podiums', o.podiums)}${metric('Départs en tête', o.poles)}${metric('Meilleurs tours', o.best)}</div>`;
    };
    function grid(s, teams) {
      const page = teams ? 'ecuries' : 'pilotes';
      const rows = sorted(s, teams);
      const cards = rows.map((d) => {
        const color = F1.teamColor(teams ? d.id : d.teamId);
        return `<a href="#/${teams ? 'ecurie' : 'pilote'}/${esc(d.id)}/${s.year}" class="pit-entrant" style="--team:${color}">
          <div class="pit-ident"><small>${teams ? esc(d.name) : esc(F1.teamShort(d.teamId))}</small><span>${badge(d, teams, s)}</span></div>
          <div class="pit-entry">${teams ? car(d) : `${face(d)}${raceNumber(d)}`}</div>
          <h3>${label(d, teams)}${icon('out')}</h3>
          <p>${teams ? driversOf(s, d.id).map((p) => esc(p.family)).join(' · ') : nation(d)}</p>
        </a>`;
      });
      return heading(teams ? 'Écuries' : 'Pilotes', `Grille ${s.year}${estimate(s) ? ' · Provisoire' : ''}`, yearLinks(page, s)) +
        `<div class="pit-toolbar">${more((teams ? 'pilotes/' : 'ecuries/') + s.year, teams ? 'Voir les pilotes' : 'Voir les écuries')}${more('duel/' + s.year, 'Comparer les pilotes')}</div>
        <div class="pit-grid">${cards.join('')}</div>`;
    }
    function detail(s, id, teams) {
      const d = (teams ? s.teams : s.drivers).get(id);
      if (!d) return empty('Fiche indisponible pour cette saison. ' + more('pilotes', 'Retour à la grille'));
      const team = teams ? d : s.teams.get(d.teamId);
      const line = teams ? 'ecuries' : 'pilotes';
      const list = s.races.filter((r) => r.results?.some((x) => teams ? x.teamId === id : x.driverId === id));
      const link = `<a href="#/${line}/${s.year}">${icon('back')} ${teams ? 'Écuries' : 'Pilotes'} ${s.year}</a>`;
      const prev = s.prev || season(s.year - 1);
      const other = prev?.[teams ? 'teams' : 'drivers'].get(id);
      const row = (r) => {
        const matches = (x) => (teams ? x.teamId : x.driverId) === id;
        const gp = r.results.filter(matches), sprint = (r.sprintResults || []).filter(matches);
        return cells([`<a href="${gpUrl(r)}">${flag(r)} ${esc(r.nameFr)} ${icon('out')}</a>`,
          gp.map((x) => x.grid || 'Stands').join(' / '), gp.map(position).join(' / '), sprint.map(position).join(' / ') || '—',
          fmtJ([...gp, ...sprint].reduce((n, x) => n + x.points, 0))]);
      };
      const recent = articles().filter((x) => pwTags(x)[teams ? 'teams' : 'drivers'].includes(id)).slice(0, 3);
      return `<section class="pit-profile" style="--team:${F1.teamColor(team.id)}">
        <div>${heading(label(d, teams), link + ' · ' + nation(d) + (d.tbc ? ' · À confirmer' : ''))}
        <div class="pit-actions">${teams ? driversOf(s, id).map((x) => person(s, x)).join('') :
          more('ecurie/' + team.id + '/' + s.year, esc(team.short)) + more('duel/' + s.year + '/' + id, 'Comparer')}
          ${action('share', 'Partager', 'share', true)}</div></div>
        ${teams ? car(team, true) : `<div class="pit-entry">${face(d)}${raceNumber(d)}</div>`}</section>
        ${title('Saison ' + s.year, more('classements/' + s.year + (teams ? '/teams' : ''), 'Classement'))}
        ${s.doneCount ? statsStrip(s, d, teams) : `<p class="pit-note">La saison n’a pas encore commencé.</p>`}
        ${list.length ? table(['Grand Prix', 'Grille', 'Course', 'Sprint', 'Points'], list.map(row)) : ''}
        ${other ? `<section class="pit-block">${title('Saison ' + prev.year, more((teams ? 'ecurie' : 'pilote') + '/' + id + '/' + prev.year, 'Fiche complète'))}${statsStrip(prev, other, teams)}</section>` : ''}
        ${recent.length ? `<section class="pit-block">${title('Dans l’actu', more('paddock', 'Toutes les actus'))}${features(recent)}</section>` : ''}`;
    }
    function duel(s, left, right) {
      const drivers = sorted(s, false);
      if (drivers.length < 2) return empty('Grille indisponible.');
      const a = s.drivers.get(left) || drivers[0];
      const b = (right !== a.id && s.drivers.get(right)) || drivers.find((d) => d.id !== a.id);
      const select = (d, other, i) => `<div style="--team:${F1.teamColor(d.teamId)}">
        <a href="#/pilote/${d.id}/${s.year}">${face(d)}${raceNumber(d)}<span>${esc(F1.teamShort(d.teamId))}</span></a>
        <select aria-label="Pilote ${i}" data-duel="${s.year}">${drivers.map((p) =>
          `<option ${p === d ? 'selected' : ''} ${p === other ? 'disabled' : ''} value="${esc(p.id)}">${esc(fullName(p))}</option>`).join('')}</select></div>`;
      const pair = (label, l, r, inverse = false) => {
        const total = l + r;
        const p = total ? (100 * l / total) : 50;
        return `<div class="pit-pair"><b class="${(inverse ? l < r : l > r) ? 'best' : ''}">${fmtJ(l)}</b>${label}<b class="${(inverse ? r < l : r > l) ? 'best' : ''}">${fmtJ(r)}</b>
          <i style="--share:${p}%"></i></div>`;
      };
      const l = stats(s, a.id), r = stats(s, b.id);
      const battles = s.races.map((gp) => [a, b].map((d) => gp.results?.find((x) => x.driverId === d.id))).filter(([x, y]) => x?.classified && y?.classified);
      const ahead = battles.filter(([x, y]) => x.pos < y.pos).length;
      return heading('Duel de pilotes', 'Comparateur · ' + s.year, yearLinks('duel', s)) +
        `<div class="pit-panel pit-duel" style="--left:${F1.teamColor(a.teamId)};--right:${F1.teamColor(b.teamId)}">
          <div class="pit-opponents">${select(a, b, 1)}<em>VS</em>${select(b, a, 2)}</div>
          ${s.doneCount ? pair('Points', a.points, b.points) + pair('Victoires', l.wins, r.wins) + pair('Podiums', l.podiums, r.podiums)
            + pair('Départs en tête', l.poles, r.poles) + pair('Meilleurs tours', l.best, r.best) + pair('Non classé', l.outs, r.outs, true)
            + pair('Devant à l’arrivée', ahead, battles.length - ahead)
            : empty('Aucun Grand Prix disputé. Sélectionne une saison précédente pour comparer les résultats.')}
          <p class="pit-note">Les points incluent les sprints. Les autres statistiques concernent les courses principales. Le duel à l’arrivée compte uniquement les GP où les deux pilotes ont été classés.</p>
          ${action('share', 'Partager le duel', 'share')}</div>`;
    }
    document.addEventListener('change', (e) => {
      if (e.target.matches('[data-duel]')) location.hash = '#/duel/' + e.target.dataset.duel + '/' + $$('[data-duel]').map((x) => x.value).join('/');
    });
    /* Chaque lien désigne cinq questions reproductibles sur une saison terminée. */
    const utcDay = () => new Date().toISOString().slice(0, 10);
    const quizSeason = () => S.f1.finished ? S.f1 : S.f1.prev?.finished ? S.f1.prev : null;
    const quizLink = () => quizSeason()?.doneCount ? `#/quiz/${quizSeason().year}/${utcDay()}` : null;
    const challenge = () => !quizLink() ? '' : `<a class="pit-challenge" href="${quizLink()}">
      <div>${icon('cup')}<div><h3>Le quiz du jour</h3><span>5 questions sur la saison ${quizSeason().year} · Compare ton score avec tes amis.</span></div></div>
      <span class="pit-btn">Jouer ${icon('go')}</span></a>`;
    const quizStore = 'pitwall:quiz:v1';
    let game;
    function buildQuiz(s, date) {
      const key = s.year + '/' + date;
      const races = s.races.filter((r) => r.results?.length >= 5);
      if (races.length < 5) return null;
      let seed = Number(date.replaceAll('-', '')) + s.year;
      function shuffle(items) {
        const rows = [...items];
        for (let i = rows.length - 1; i > 0; i--) {
          seed = (seed * 16807) % 2147483647;
          const j = seed % (i + 1);
          [rows[i], rows[j]] = [rows[j], rows[i]];
        }
        return rows;
      }
      const questions = shuffle(races).slice(0, 5).map((r, i) => {
        const list = r.results;
        const grid = list.find((x) => x.grid === 1);
        const fast = list.find((x) => x.fastestRank === 1);
        const [prompt, result] = [
          ['Qui a remporté ce Grand Prix ?', list[0]],
          ['Qui a terminé à la deuxième place ?', list[1]],
          grid ? ['Qui s’est élancé en tête de la grille ?', grid] : ['Qui a terminé troisième ?', list[2]],
          ['Qui a complété le podium à la troisième place ?', list[2]],
          fast ? ['Qui a signé le meilleur tour de la course ?', fast] : ['Qui a remporté la course ?', list[0]]
        ][i];
        const answer = result.driverId;
        const others = shuffle(list.map((x) => x.driverId).filter((id) => id !== answer)).slice(0, 3);
        return { r, prompt, answer, choices: shuffle([answer, ...others]) };
      });
      const answers = [];
      try {
        const prior = JSON.parse(localStorage.getItem(quizStore));
        if (prior?.key === key && Array.isArray(prior.answers)) {
          for (const id of prior.answers) {
            if (!questions[answers.length]?.choices.includes(id)) break;
            answers.push(id);
          }
        }
      } catch { /* partie en mémoire */ }
      return { key, s, questions, answers, index: answers.length };
    }
    function quiz(s, date) {
      if (!/^\d{4}-\d\d-\d\d$/.test(date) || !s.finished) return empty('Défi indisponible. ' + more('communaute', 'Communauté'));
      if (game?.key !== s.year + '/' + date) game = buildQuiz(s, date);
      if (!game) return empty('Résultats insuffisants pour générer le quiz.');
      return heading('Le quiz du jour', 'Défi du ' + date.split('-').reverse().join(' / '), more('communaute', 'Communauté')) +
        `<section class="pit-quiz pit-panel" aria-live="polite">${question()}</section>`;
    }
    function question() {
      const { s, index, questions, answers } = game;
      const q = questions[index];
      const name = (id) => esc(s.drivers.has(id) ? fullName(s.drivers.get(id)) : id);
      const points = answers.filter((id, i) => id === questions[i].answer).length;
      const progress = `<div class="pit-progress">${questions.map((v, i) => `<i class="${!answers[i] ? '' : answers[i] === v.answer ? 'correct' : 'miss'}"></i>`).join('')}</div>`;
      if (!q) {
        game.score = points;
        return `${progress}<h2 tabindex="-1">${points} / 5 bonnes réponses</h2>${questions.map((v) =>
          `<a class="pit-brief" href="${gpUrl(v.r)}"><span>${esc(v.r.nameFr)}<small>${v.prompt}</small></span><b>${name(v.answer)}</b>${icon('out')}</a>`
        ).join('')}${action('share', 'Partager mon score', 'share')}${F1.activity.quiz(game)}`;
      }
      const picked = answers[index];
      return `${progress}${F1.atlas.ribbon(q.r.circuitId)}<div class="pit-over">Question ${index + 1} / 5 · ${esc(q.r.nameFr)} ${s.year}</div>
        <h2 tabindex="-1">${q.prompt}</h2><div class="pit-choices">
          ${q.choices.map((id) => `<button data-pit="answer" data-id="${esc(id)}" ${picked ? 'disabled' : ''} class="${!picked ? '' : id === q.answer ? 'correct' : id === picked ? 'miss' : ''}">${face(s.drivers.get(id))}${name(id)}</button>`).join('')}
        </div>${picked ? `<p>${picked === q.answer ? 'Bonne réponse !' : 'La bonne réponse était ' + name(q.answer) + '.'} <a href="${gpUrl(q.r)}">Voir les résultats ${icon('out')}</a></p>
          ${action('advance', index === 4 ? 'Voir mon score' : 'Question suivante', 'go')}` : ''}`;
    }
    function play(id) {
      const q = game?.questions[game.index];
      if (!q) return;
      if (id && !game.answers[game.index] && q.choices.includes(id)) {
        game.answers.push(id);
        try { localStorage.setItem(quizStore, JSON.stringify({ key: game.key, answers: game.answers })); } catch { /* navigation privée */ }
      } else if (!id && game.answers[game.index]) game.index++;
      $('.pit-quiz').innerHTML = question();
      $('.pit-quiz h2').focus({ preventScroll: true });
    }

    async function share() {
      const url = new URL(location.href);
      url.searchParams.delete('v');
      if ($('[data-duel]')) url.hash = '#/duel/' + $('[data-duel]').dataset.duel + '/' + $$('[data-duel]').map((x) => x.value).join('/');
      const score = location.hash.startsWith('#/quiz') && game?.score != null;
      const text = score ? 'Mon score au quiz Pitwall : ' + game.score + '/5. À toi de jouer !' : '';
      if (score) url.hash = '#/quiz/' + game.key;
      const message = (text ? text + ' ' : '') + url.href;
      try {
        if (navigator.share) await navigator.share({ title: document.title, text, url: url.href });
        else {
          await navigator.clipboard.writeText(message);
          toast(icon('share'), 'Lien copié');
        }
      } catch (e) {
        if (e.name !== 'AbortError') window.prompt('Copie ce lien pour le partager', message);
      }
    }

    function page([r, a, b, c]) {
      if (!r) return home();
      if (r === 'quiz' && !a) {
        if (quizLink()) return quiz(quizSeason(), utcDay());
        return empty('Le quiz sera disponible après la première saison complète.');
      }
      if (r === 'favoris') return heading('Mes favoris', 'Enregistrés sur cet appareil', more('paddock', 'Actualités')) + (features(saved) || empty('Utilise le marque-page d’un article pour le retrouver ici.'));
      if (r === 'communaute') return heading('Communauté', 'Pitwall', action('share', 'Partager', 'share', true)) +
        `<div class="pit-actions">${[...community.slice(3), ['profil','Mon profil'], ['succes','Mes succès']].map(([key, name]) => more(key, name)).join('')}</div>${challenge()}${tiles(modes.slice(0, 3))}
        <div class="pit-actions">${modes.slice(3).map(([key, name]) => more(key, name)).join('')}</div>${rewards()}`;
      const year = +(['gp', 'pilote', 'ecurie'].includes(r) ? b : a);
      const s = season(year, ['classements', 'duel'].includes(r));
      if (!s) return archive(year);
      switch (r) {
        case 'quiz': return quiz(s, b);
        case 'calendrier': return calendar(s);
        case 'gp': return race(s, +a, c);
        case 'classements': return standings(s, b === 'teams');
        case 'pilotes': case 'ecuries': return grid(s, r === 'ecuries');
        case 'pilote': case 'ecurie': return detail(s, a, r === 'ecurie');
        case 'duel': return duel(s, b, c);
        default: return empty('Page introuvable. ' + more('', 'Accueil'));
      }
    }

    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-pit]');
      if (e.target === $('#finder') || e.target.closest('#finder a')) $('#finder').close();
      if (!el) return;
      switch (el.dataset.pit) {
        case 'search': search(); break;
        case 'photo-prev': changePhoto(-1); break;
        case 'photo-next': changePhoto(1); break;
        case 'team-prev': changeTeam(-1); break;
        case 'team-next': changeTeam(1); break;
        case 'close': $('#finder').close(); break;
        case 'next': case 'prev': $('#pitFlash').innerHTML = flash(el.dataset.pit === 'next' ? 1 : -1); break;
        case 'save': save(el); break;
        case 'mini':
          miniTeams = el.dataset.tab === '1';
          $('#pitMini').innerHTML = mini();
          $('#pitMini [aria-pressed=true]').focus({ preventScroll: true });
          break;
        case 'answer': play(el.dataset.id); break;
        case 'advance': play(); break;
        case 'share': share(); break;
        case 'export': exportRace(season(+el.dataset.year), +el.dataset.round); break;
        case 'filter': filter(el); break;
      }
    });

    return { page, navigation, sectionNav, updateYears, season, driver, articles, features, bookmark, savedLink, heading, footer, photos, art };
  };
})(window.F1);
