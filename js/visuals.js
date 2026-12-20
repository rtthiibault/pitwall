/* Visuels : monoplaces vectorielles aux couleurs des écuries + portraits des pilotes (Wikimedia Commons). */
(function (F1) {
  // Livrées : carrosserie, accent, détail (aileron/fond), couleur du casque
  const LIVERY = {
    mclaren: { body: '#FF8000', accent: '#1B1B1F', detail: '#47C7FC', helmet: '#FFD600' },
    ferrari: { body: '#E8002D', accent: '#FFFFFF', detail: '#111111', helmet: '#FFEB00' },
    red_bull: { body: '#1E2A5A', accent: '#E10600', detail: '#FFCC00', helmet: '#3671C6' },
    mercedes: { body: '#16181C', accent: '#27F4D2', detail: '#C8CCD0', helmet: '#FFFFFF' },
    aston_martin: { body: '#00594F', accent: '#CEDC00', detail: '#0B2A26', helmet: '#CEDC00' },
    alpine: { body: '#FF7FB8', accent: '#1D5FD6', detail: '#0C1A3D', helmet: '#FFFFFF' },
    williams: { body: '#00A0DE', accent: '#041E42', detail: '#FFFFFF', helmet: '#041E42' },
    rb: { body: '#F2F3F7', accent: '#1634CB', detail: '#E10600', helmet: '#1634CB' },
    racing_bulls: { body: '#F2F3F7', accent: '#1634CB', detail: '#E10600', helmet: '#1634CB' },
    haas: { body: '#EEEEEE', accent: '#E6002B', detail: '#1A1A1A', helmet: '#E6002B' },
    audi: { body: '#D5D7DB', accent: '#E3261C', detail: '#1D1E21', helmet: '#141414' },
    sauber: { body: '#52E252', accent: '#111111', detail: '#111111', helmet: '#FFFFFF' },
    cadillac: { body: '#121212', accent: '#F4F4F4', detail: '#C9A227', helmet: '#C9A227' },
  };
  const livery = (id) => LIVERY[id] || { body: F1.teamColor(id), accent: '#111', detail: '#333', helmet: '#fff' };
  let uid = 0;
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };

  // Roue 18" (pneu taille basse + flasque de jante + bande de couleur du composé Pirelli)
  function wheel(cx, cy, spin, id, compound) {
    const r = 34;
    return `<g>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#0d0d10"/>
      <circle cx="${cx}" cy="${cy}" r="${r - 1.5}" fill="none" stroke="#1d1e23" stroke-width="2"/>
      <path d="M${cx - r + 3} ${cy - 6} A ${r - 3} ${r - 3} 0 0 1 ${cx + 6} ${cy - r + 3}" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width="3"/>
      <circle cx="${cx}" cy="${cy}" r="27.5" fill="none" stroke="${compound}" stroke-width="2.2" stroke-dasharray="30 13"/>
      <circle cx="${cx}" cy="${cy}" r="25" fill="#26272d"/>
      <g class="${spin ? 'wh-spin' : ''}" style="transform-origin:${cx}px ${cy}px">
        <circle cx="${cx}" cy="${cy}" r="23" fill="url(#${id}w)"/>
        <path d="M${cx} ${cy - 22} L${cx} ${cy + 22} M${cx - 22} ${cy} L${cx + 22} ${cy}" stroke="#000" stroke-opacity=".18" stroke-width="1.5"/>
        <circle cx="${cx + 9}" cy="${cy - 9}" r="2.2" fill="#000" opacity=".35"/>
      </g>
      <circle cx="${cx}" cy="${cy}" r="5" fill="#cfd2d8"/><circle cx="${cx}" cy="${cy}" r="2.2" fill="#55575e"/>
    </g>`;
  }

  /* Monoplace 2026 vue de profil (nez à droite). opts : number, spin (roues animées), shadow, cam, compound */
  // couleurs des livrées spéciales du Passe de saison pour le dessin 2D (avant chargement de la 3D ou sans WebGL)
  const SKIN_SVG = {
    carbon: { body: '#1b1d21', accent: '#2d3036', detail: '#c9ccd2', helmet: '#c9ccd2' },
    neon: { body: '#0d0b24', accent: '#ff2bd6', detail: '#22f0ff', helmet: '#22f0ff' },
    gold: { body: '#f4f1e8', accent: '#d4a52a', detail: '#17171b', helmet: '#d4a52a' },
  };
  function svgCar(teamId, opts = {}) {
    const L = (opts.sponsor && opts.sponsor.skin && SKIN_SVG[opts.sponsor.skin]) || livery(teamId);
    const id = 'c' + (++uid);
    const num = opts.number != null ? String(opts.number) : '';
    const carbon = '#141419';
    const dark = '#0b0b0e';
    const halo = '#2b2c32';
    const cam = opts.cam || '#111';
    const numColor = lum(L.body) > 0.55 ? '#111' : '#fff';
    const BODY = 'M100 112 L108 96 C150 88 210 66 250 50 L256 45 L286 45 L291 50 L291 64 C296 69 300 74 304 76 L340 76 C370 76 400 78 420 84 C460 94 510 108 540 116 C549 119 549 125 540 127 C500 127 450 123 410 119 L330 121 L300 124 L170 124 C140 124 115 120 100 112 Z';
    const POD = 'M204 106 C232 97 282 88 332 86 C346 85.5 357 86 363 88 L365 100 C352 104 341 108 331 114 C300 121 252 122 205 118 Z';
    return `<svg class="car" viewBox="0 0 600 165" role="img" aria-label="Monoplace ${F1.teamShort(teamId)} 2026">
      <defs>
        <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/><stop offset=".7" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
        <linearGradient id="${id}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".85"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
        <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset=".5" stop-color="#000" stop-opacity="0"/></linearGradient>
        <radialGradient id="${id}w" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#3a3c44"/><stop offset=".7" stop-color="#1f2026"/><stop offset="1" stop-color="#0b0b0e"/></radialGradient>
        <radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      </defs>
      ${opts.shadow === false ? '' : `<ellipse cx="305" cy="152" rx="285" ry="9" fill="url(#${id}s)"/>`}

      <!-- suspensions (derrière les roues) -->
      <g stroke="#1b1c21" stroke-width="2.4" stroke-linecap="round">
        <path d="M410 96 L455 111"/><path d="M406 113 L455 121"/><path d="M424 118 L448 103" stroke-width="1.8"/>
        <path d="M186 103 L130 110"/><path d="M184 119 L130 122"/>
      </g>

      <!-- aileron arrière actif : dérive pleine + profils des 2 plans (sans beam wing) -->
      <path d="M86 60 L93 60 L104 100 L96 100 Z" fill="${carbon}"/>
      <path d="M46 108 L43 40 C43 34 47 31 53 31 L78 31 C82 31 84 34 84 38 L87 101 C72 104 59 106 46 108 Z" fill="${L.detail}"/>
      <path d="M46 108 L43 40 C43 34 47 31 53 31 L78 31 C82 31 84 34 84 38 L87 101 C72 104 59 106 46 108 Z" fill="url(#${id}b)" opacity=".7"/>
      <path d="M43 40 C43 34 47 31 53 31 L58 31 L60 106 L46 108 Z" fill="#000" opacity=".22"/>
      <path d="M47 60 C57 53 74 52 86 55 L86 61 C73 60 60 61 48 65 Z" fill="${carbon}" stroke="#000" stroke-opacity=".4" stroke-width=".8"/>
      <path d="M51 45 C60 38 73 37 84 39 L84 46 C73 45 62 46 52 49 Z" fill="${L.body}" stroke="#000" stroke-opacity=".35" stroke-width=".8"/>
      <path d="M51 45 C60 38 73 37 84 39 L84 41 C73 40 61 41 52 46 Z" fill="#fff" opacity=".28"/>
      <!-- structure arrière + feu de pluie -->
      <path d="M104 104 L70 110 L70 121 L106 121 Z" fill="${carbon}"/>
      <rect x="74" y="113" width="10" height="5" rx="1" fill="#ff2a1f"/>
      <!-- fond plat + diffuseur -->
      <path d="M68 147 L152 147 L152 137 C122 134 96 130 74 125 Z" fill="${dark}"/>
      <path d="M152 124 L424 119 L430 140 L150 140 Z" fill="${carbon}"/>
      <path d="M140 140 L436 140 L444 147 L132 147 Z" fill="${dark}"/>
      <path d="M150 140 L430 140" stroke="#fff" stroke-opacity=".08"/>

      <!-- carrosserie : capot moteur, monocoque, nez -->
      <path d="${BODY}" fill="${L.body}"/>
      <path d="M250 50 C210 57 172 70 140 85 L148 88 C178 75 214 62 252 55 Z" fill="#fff" opacity=".12"/>
      <path d="M118 101 C168 90 226 72 268 60 L272 67 C230 78 172 96 124 108 Z" fill="${L.accent}"/>
      <path d="M422 86 C462 96 506 108 538 117 L537 121 C504 113 460 101 420 91 Z" fill="${L.accent}"/>
      <!-- ponton sculpté + undercut -->
      <path d="${POD}" fill="${L.body}"/>
      <path d="M214 109 C262 100 312 94 360 94 L361 98 C312 98 262 104 216 113 Z" fill="${L.accent}"/>
      <path d="M357 87 L364 88 L366 100 L358 101 Z" fill="${dark}"/>
      <path d="M331 114 C300 121 252 122 205 118 L208 124 L332 123 Z" fill="url(#${id}u)"/>
      <path d="M365 100 C352 104 341 108 331 114 L332 123 L366 120 Z" fill="url(#${id}u)"/>
      <!-- volumes / reflets -->
      <path d="${BODY}" fill="url(#${id}b)"/>
      <path d="${POD}" fill="url(#${id}b)" opacity=".8"/>
      <path d="M100 112 L108 96 C120 94 132 91 146 87 L150 120 C130 120 112 118 100 112 Z" fill="url(#${id}f)" opacity=".5"/>
      <!-- prise d'air + caméra TV -->
      <path d="M284 47 L290 50 L290 63 L284 61 Z" fill="${dark}"/>
      <rect x="262" y="39" width="17" height="6" rx="2" fill="${cam}"/>
      ${num ? (F1.num ? `<g opacity=".95">${F1.num.inSvg(num, opts.numTeam || teamId, 250, 106, 17, numColor)}</g>` : `<text x="250" y="105" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" font-size="17" fill="${numColor}" opacity=".95">${num}</text>`) : ''}

      <!-- pilote, halo, rétroviseur -->
      <circle cx="313" cy="67" r="11" fill="${L.helmet}"/>
      <path d="M313 56 A11 11 0 0 1 324 67 L313 67 Z" fill="#fff" opacity=".25"/>
      <rect x="307" y="62.5" width="15" height="5" rx="2.5" fill="#0b0b0e"/>
      <path d="M291 77 C295 60 312 55 330 59 C338 61 343 68 345 77" fill="none" stroke="${halo}" stroke-width="4.6" stroke-linecap="round"/>
      <path d="M296 66 C302 59 314 57 326 59" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.2"/>
      <path d="M340 76 L347 70" stroke="${carbon}" stroke-width="2"/><rect x="345" y="65" width="11" height="6" rx="2" fill="${L.body}" stroke="${carbon}" stroke-width="1"/>

      <!-- aileron avant actif (2 éléments) -->
      <path d="M519 124 L526 124 L530 141 L523 141 Z" fill="${carbon}"/>
      <path d="M486 141 C520 138.5 552 139.5 576 142.5 L576 148 L486 148 Z" fill="${L.detail}"/>
      <path d="M497 134 C525 129.5 553 130.5 574 134 L574 139 C552 136.5 525 136.5 499 140 Z" fill="${L.accent}"/>
      <path d="M562 118 C571 118 579 123 579 129 L579 148 L562 148 Z" fill="${L.body}"/>
      <path d="M562 118 C571 118 579 123 579 129 L579 148 L562 148 Z" fill="url(#${id}b)"/>

      ${opts.sponsor?.main?`<image href="${F1.partners.decal(opts.sponsor.main)?.toDataURL()}" x="201" y="85" width="93" height="31"/>`:''}
      ${opts.sponsor?.sub?`<image href="${F1.partners.decal(opts.sponsor.sub,true)?.toDataURL()}" x="41" y="53" width="27" height="27"/>`:''}
      ${wheel(130, 116, opts.spin, id, opts.compound || '#E10600')}
      ${wheel(455, 116, opts.spin, id, opts.compound || '#E10600')}
    </svg>`;
  }

  /* ---------- Portraits ---------- */
  const PKEY = 'pitwall:portraits:v1';
  let portraits = {};
  try { const c = JSON.parse(localStorage.getItem(PKEY)); if (c && Date.now() - c.t < 7 * 864e5) portraits = c.d || {}; } catch (e) { /* */ }
  const savePortraits = () => { try { localStorage.setItem(PKEY, JSON.stringify({ t: Date.now(), d: portraits })); } catch (e) { /* */ } };

  async function getJSON(url, ms = 8000) {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
    try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); }
  }

  // 1) fichier hebdo généré par la GitHub Action (avec auteurs/licences) ; 2) Wikipédia en direct pour les manquants
  async function loadPortraits(drivers) {
    // Une copie locale des vignettes libres évite de solliciter Commons à chaque visite.
    // Les mises à jour du dépôt restent prioritaires si la photo change.
    const [feed, local] = await Promise.all([
      getJSON('data/portraits.json?v=' + Math.floor(Date.now() / 36e5), 5000).catch(() => null),
      getJSON('assets/portraits/credits.json', 5000).catch(() => null)
    ]);
    if (feed?.drivers) Object.assign(portraits, feed.drivers);
    for (const [id, credit] of Object.entries(local || {})) {
      if (!feed?.drivers?.[id] || feed.drivers[id].page === credit.page)
        portraits[id] = { ...credit, img: 'assets/portraits/' + id + '.jpg' };
    }
    const missing = drivers.filter((d) => d.wiki && !portraits[d.id]).slice(0, 30);
    await Promise.all(missing.map(async (d) => {
      try {
        const title = decodeURIComponent(d.wiki.split('/wiki/')[1] || '');
        if (!title) return;
        const s = await getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
        const src = s.thumbnail && s.thumbnail.source;
        // uniquement des images libres hébergées sur Wikimedia Commons
        if (src && src.includes('/wikipedia/commons/')) portraits[d.id] = { img: src.replace(/\/\d+px-/, '/400px-'), page: s.content_urls && s.content_urls.desktop.page, file: (s.originalimage || s.thumbnail).source, artist: null, license: null };
      } catch (e) { /* */ }
    }));
    savePortraits();
    return portraits;
  }
  const grid=new Set('norris piastri leclerc hamilton max_verstappen hadjar antonelli russell alonso stroll gasly colapinto bearman rafael_camara albon sainz hulkenberg bortoleto lawson arvid_lindblad bottas perez ocon tsunoda ryo_hirakawa'.split(' '));
  const portrait = id => grid.has(id)?{img:'assets/grid/'+id+'.webp',model:true}:portraits[id]||null;
  const allPortraits = () => portraits;

  /* Monoplace : emplacement remplacé par le rendu 3D (Three.js) dès qu'il est prêt, dessin vectoriel sinon.
     opts.view : '34' (trois-quarts) | 'side' (profil) ; opts.live : visionneuse 3D interactive */
  // Prototype Hypercar vu de profil (dessin original), aux couleurs du constructeur
  function proto(teamId, opts = {}) {
    const c = F1.teamColor(teamId), n = opts.number && opts.number !== '?' ? String(opts.number) : '';
    return `<div class="proto"><svg viewBox="0 0 640 210" role="img" aria-label="Prototype Hypercar"><defs><linearGradient id="pg${teamId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".72"/></linearGradient></defs>
      <ellipse cx="320" cy="186" rx="290" ry="12" fill="rgba(0,0,0,.45)"/>
      <path d="M42 150 C46 128 70 118 118 112 L214 96 C250 62 300 50 352 52 C392 54 420 70 440 92 L548 100 C580 104 600 120 604 150 L604 160 H42Z" fill="url(#pg${teamId})"/>
      <path d="M232 98 C262 72 300 62 348 64 C378 66 398 78 412 94Z" fill="#0b0d12" opacity=".88"/><path d="M300 66 L296 97" stroke="${c}" stroke-width="5"/>
      <path d="M388 60 L470 30 H486 L452 92Z" fill="${c}"/><path d="M520 30 H612 V44 H528Z" fill="#111317"/><rect x="560" y="44" width="10" height="62" fill="#111317"/><rect x="600" y="22" width="12" height="40" rx="2" fill="${c}"/>
      <path d="M42 160 H604 V168 H52Z" fill="#111317"/><path d="M118 112 L214 96" stroke="rgba(255,255,255,.35)" stroke-width="2"/>
      <path d="M150 132 H470" stroke="rgba(0,0,0,.28)" stroke-width="10"/>
      ${[150, 500].map((x) => `<path d="M${x - 62} 160 A62 62 0 0 1 ${x + 62} 160Z" fill="#0b0d12"/><circle cx="${x}" cy="160" r="40" fill="#0c0c0e"/><circle cx="${x}" cy="160" r="22" fill="#23262d"/><circle cx="${x}" cy="160" r="22" fill="none" stroke="${c}" stroke-width="3"/><circle cx="${x}" cy="160" r="6" fill="#8b93a1"/>`).join('')}
      <rect x="52" y="140" width="26" height="8" rx="3" fill="#fff8d6"/>${n ? `<rect x="322" y="106" width="${n.length > 2 ? 70 : 52}" height="38" rx="5" fill="#fff"/><text x="${n.length > 2 ? 357 : 348}" y="134" text-anchor="middle" font-size="28" font-weight="900" font-style="italic" fill="#111" font-family="Titillium Web, sans-serif">${n}</text>` : ''}</svg></div>`;
  }
  function car(teamId, opts = {}) {
    const view = opts.view || (opts.live ? '34' : 'side');
    // WEC : prototype 3D du constructeur ; le dessin 2D reste affiché le temps du chargement (ou sans WebGL)
    const fb = String(teamId).startsWith('w_') ? proto(teamId, opts) : svgCar(teamId, opts);
    const sp = opts.sponsor && (opts.sponsor.main || opts.sponsor.sub || opts.sponsor.skin) ? ` data-sp="${encodeURIComponent(JSON.stringify(opts.sponsor))}"` : '';
    return `<div class="car3d ${opts.live ? 'live' : ''} v-${view}" data-team="${teamId}" data-view="${view}"${opts.lazy && lazyCars ? ' data-lazy' : ''}${sp}><div class="car3d-fb">${fb}</div></div>`;
  }
  const spOf = (el) => { try { return el.dataset.sp ? JSON.parse(decodeURIComponent(el.dataset.sp)) : null; } catch (e) { return null; } };
  // La grille peut contenir onze modèles lourds. Charger chacun à l'approche de l'écran.
  const lazyCars = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.isConnected) continue;
      lazyCars.unobserve(target);
      target.removeAttribute('data-lazy');
      if (!F1.car3d.ready) F1.car3d.prepare();
      else paintCars(target.parentElement);
    }
  }, { rootMargin: '220px' }) : null;
  let hydrating = false;
  function hydrate(root = document) {
    if (root === document || root.id === 'app') lazyCars?.disconnect();
    if (!F1.car3d?.supported) return;
    root.querySelectorAll('.car3d[data-lazy]').forEach((el) => lazyCars.observe(el));
    if (F1.car3d.ready) paintCars(root);
    else if (root.querySelector('.car3d:not([data-lazy]), #pu3d')) F1.car3d.prepare();
  }
  function paintCars(root) {
    if (!root.isConnected) return;
    let slots = [...root.querySelectorAll('.car3d:not(.ok, .failed, [data-lazy])')];
    // Modèles F1 et WEC encore absents du cache
    const wait = [...new Set(slots.map((el) => el.dataset.team).filter((t) => !F1.car3d.has(t)))];
    if (wait.length) {
      slots = slots.filter((el) => F1.car3d.has(el.dataset.team));
      wait.forEach((t) => F1.car3d.ensure(t).then(() => paintCars(root)).catch(() => { /* on garde le dessin 2D */ }));
    }
    slots.filter((el) => el.classList.contains('live')).forEach((el) => {
      const fallback = el.firstElementChild;
      el.classList.add('ok');
      try { el.__car3d = F1.car3d.mount(el, el.dataset.team, { view: el.dataset.view, autoRotate: el.dataset.view !== 'studio' && !el.dataset.focus && !el.dataset.part, speed: 1.1, focus: el.dataset.focus ? JSON.parse(el.dataset.focus) : null, part: el.dataset.part || null, workshop: el.dataset.workshop === '1', sponsor: spOf(el) }); } catch {
        el.classList.replace('ok', 'failed');
        if (fallback) el.replaceChildren(fallback);
      }
    });
    const imgs = slots.filter((el) => !el.classList.contains('live'));
    if (!imgs.length || hydrating) return;
    hydrating = true;
    let i = 0;
    const step = () => {
      const t0 = performance.now();
      while (i < imgs.length && performance.now() - t0 < 40) {
        const el = imgs[i++];
        if (!el.isConnected || el.classList.contains('ok')) continue;
        try {
          const side = el.dataset.view === 'side';
          const url = F1.car3d.snapshot(el.dataset.team, { view: el.dataset.view, w: side ? 900 : 960, h: side ? 300 : 440, sponsor: spOf(el) });
          el.innerHTML = `<img src="${url}" alt="Monoplace ${F1.teamShort(el.dataset.team)}" draggable="false">`;
          el.classList.add('ok');
        } catch { el.classList.add('failed'); }
      }
      if (i < imgs.length) setTimeout(step, 16);
      else {
        hydrating = false;
        // Pendant le rendu, un autre modèle peut avoir fini de charger.
        const more = [...document.querySelectorAll('.car3d:not(.ok, .failed, .live, [data-lazy])')].some((el) => F1.car3d.has(el.dataset.team));
        if (more) paintCars(document);
      }
    };
    step();
  }
  window.addEventListener('car3d-ready', () => hydrate(document));

  /* ---------- Livrées 3D 2026 : zones nettes calculées au pixel près (shader), filets de délimitation ----------
     Chaque livrée est une liste ordonnée de règles (la première qui correspond l'emporte) :
       c : couleur · c2 + g : dégradé ('u' ou 'v', de a à b) · parts : pièces concernées (body, accent, lower, carbon)
       u, v, s, ny : plages [min, max] · h : demi-plan [ku, kv, c] (ku·u + kv·v + c > 0) · line : filet de délimitation
     u : 0 (arrière) -> 1 (nez) · v : 0 (sol) -> 1 (haut de la prise d'air) · s : 0 (axe) -> 1 (bord) · ny : orientation de la surface
     Repères mesurés : essieu arrière u≈0,18 · capot étroit u≈0,20–0,45 · prise d'air u≈0,35–0,45 · cockpit/halo u≈0,45–0,60 · pontons u≈0,45–0,66 · essieu avant u≈0,82
     Aucun logo ni sponsor : uniquement les couleurs et découpes des livrées. */
  const X = 9;
  const RW = { u: [-X, 0.11], v: [0.42, X] };            // aileron arrière
  const FW = { u: [0.88, X], v: [-X, 0.24] };            // aileron avant
  const BAND = (a, b) => ({ v: [a, b], ny: [-0.6, 0.6], line: false }); // filet horizontal sur les flancs
  const R = (c, ...conds) => {
    const r = { c, parts: ['body'], line: true };
    for (const k of conds) {
      for (const [key, val] of Object.entries(k)) {
        if (['u', 'v', 's', 'ny'].includes(key) && r[key]) r[key] = [Math.max(r[key][0], val[0]), Math.min(r[key][1], val[1])];
        else r[key] = val;
      }
    }
    return r;
  };
  const C = { parts: ['carbon'] }, A = { parts: ['accent'] }, LOW = { parts: ['lower'], line: false }, BOTH = { parts: ['body', 'accent'] };
  const FILL = { line: false };
  const GRAD = (c2, g, a, b) => ({ c2, g, a, b, line: false });

  const LIVERY_RULES = {
    alpine: { // A526 : bleu vif, arête du nez et halo roses, dérives roses, dessous noir
      line: '#f3f6ff',
      rules: [
        R('#ff6fb5', C, RW, { s: [0.4, X] }), R('#ff6fb5', C, RW, { v: [0.85, X] }), R('#121318', C, RW, FILL),
        R('#ff6fb5', C, FW, { s: [0.75, X] }), R('#ff6fb5', C, FW, { v: [0.19, X], s: [0.25, X] }),
        R('#ff6fb5', A, { u: [0.5, X] }), R('#1f74e0', A, FILL),
        R('#0e1016', LOW), R('#0e1016', { v: [-X, 0.17] }),
        R('#ff6fb5', { u: [0.44, 0.62], v: [0.76, X] }),
        R('#ff6fb5', { u: [0.55, X], s: [-X, 0.13], ny: [0.3, X], v: [0.2, X] }),
        R('#4aa3ff', { u: [0.55, X], s: [-X, 0.17], ny: [0.1, X], v: [0.2, X] }),
        R('#0e1016', { u: [0.82, X], v: [-X, 0.24] }),
        R('#ff6fb5', { u: [-X, 0.2], v: [0.45, X] }),
        R('#0d3f9e', GRAD('#1f74e0', 'v', 0.2, 0.6)),
      ],
    },
    ferrari: { // SF-26 : rouge, grand panneau blanc capot/haut des pontons, dessous et ailerons noirs
      line: '#111114',
      rules: [
        R('#d4000f', C, FW, { s: [0.72, X], v: [0.08, X] }),
        R('#d4000f', A, { u: [0.5, X] }), R('#121214', A, FILL),
        R('#121214', LOW), R('#121214', { v: [-X, 0.18] }),
        R('#121214', { u: [0.45, 0.62], v: [0.8, X] }),
        R('#f4f4f2', { u: [0.14, 0.45], v: [0.36, X] }),
        R('#f4f4f2', { u: [0.45, 0.62], h: [-1.3, 1, 0.225] }),
        R('#121214', { u: [-X, 0.14], v: [0.5, X] }),
        R('#f4f4f2', BAND(0.3, 0.33), { u: [0.6, 0.85] }),
        R('#d4000f', FILL),
      ],
    },
    mclaren: { // MCL40 : papaye + anthracite (dessus/flancs des pontons et du capot, tour du cockpit)
      line: '#0d0d10',
      rules: [
        R('#ff8000', C, RW, { v: [0.78, X] }), R('#ff8000', C, RW, { s: [0.42, X] }), R('#1c1c21', C, RW, FILL),
        R('#ff8000', C, FW, { s: [0.72, X], v: [0.12, 0.2] }), R('#1c1c21', C, FW, { s: [0.72, X] }),
        R('#ff8000', C, FW, { v: [0.17, X], s: [0.2, X] }),
        R('#1c1c21', A, FILL),
        R('#1c1c21', LOW), R('#1c1c21', { v: [-X, 0.18] }),
        R('#1c1c21', { u: [0.44, 0.64], v: [0.72, X] }),
        R('#ff8000', { u: [0.16, 0.45], v: [0.6, X], s: [-X, 0.07] }),
        R('#ff8000', { u: [0.16, 0.67], v: [0.36, X], s: [0.05, X], h: [-0.38, -1, 0.5946] }),
        R('#1c1c21', { u: [0.16, 0.67], v: [0.36, X], s: [0.05, X] }),
        R('#1c1c21', { u: [0.6, 0.86], v: [-X, 0.34], s: [0.08, X] }),
        R('#ff8000', FILL),
      ],
    },
    mercedes: { // W17 : noir brillant, nez argent cerné de turquoise, filets turquoise
      line: '#00d7c1',
      rules: [
        R('#00d7c1', C, FW, { s: [0.78, X], v: [0.12, X] }), R('#00d7c1', C, RW, { v: [0.95, X], s: [0.3, X] }),
        R('#bfc3c9', A, { u: [0.5, X] }), R('#0e0f11', A, FILL),
        R('#0e0f11', LOW), R('#0e0f11', { v: [-X, 0.17], line: false }),
        R('#bfc3c9', { u: [0.6, X], ny: [0.35, X], v: [0.2, X], s: [-X, 0.085] }),
        R('#00d7c1', { u: [0.6, X], ny: [0.35, X], v: [0.2, X], s: [-X, 0.11], line: false }),
        R('#00d7c1', { u: [0.6, 0.67], v: [0.4, 0.62], s: [0.25, X], line: false }),
        R('#00d7c1', BAND(0.2, 0.235), { u: [0.3, 0.8], line: false }),
        R('#00d7c1', { u: [0.2, 0.45], v: [0.55, X], s: [0.07, 0.1], line: false }),
        R('#0e0f11', FILL),
      ],
    },
    red_bull: { // RB22 : bleu nuit mat, prise d'air jaune, flancs du capot rouges, nez jaune/orange
      line: '#0a0e24', finish: { rough: 0.62, clear: 0.15 },
      rules: [
        R('#d6001c', C, FW, { s: [0.72, X] }), R('#24418f', C, FW, { v: [0.14, X], s: [0.2, X] }), R('#24418f', C, RW, { v: [0.85, X] }),
        R('#ffc400', A, { u: [0.9, X] }), R('#0b0f22', A, FILL),
        R('#0b0f22', LOW), R('#0b0f22', { v: [-X, 0.17] }),
        R('#ff8a00', { u: [0.92, X] }, GRAD('#ffc400', 'u', 0.92, 0.99), { line: true }),
        R('#d6001c', { u: [0.88, 0.92] }),
        R('#ffc400', { u: [0.33, 0.47], v: [0.8, X] }),
        R('#ffc400', { u: [0.2, 0.44], v: [0.74, X], s: [0.06, X] }),
        R('#d6001c', { u: [0.2, 0.44], v: [0.5, X], s: [0.06, X] }),
        R('#d6001c', BAND(0.25, 0.29), { u: [0.3, 0.86] }),
        R('#121a42', GRAD('#1a2a5e', 'v', 0.3, 0.55)),
      ],
    },
    aston_martin: { // AMR26 : vert anglais, filets citron vert
      line: '#cedc00',
      rules: [
        R('#cedc00', C, RW, { v: [0.85, X] }), R('#0a4f43', C, FW, { s: [0.8, X] }),
        R('#cedc00', A, { u: [-X, 0.15] }), R('#0b5a4b', A, FILL),
        R('#071f1a', LOW), R('#071f1a', { v: [-X, 0.19] }),
        R('#cedc00', BAND(0.34, 0.365), { u: [0.25, 0.95], line: false }),
        R('#0b5a4b', { u: [0.88, X] }, GRAD('#0f7a63', 'u', 0.88, 1.0)),
        R('#0b5a4b', FILL),
      ],
    },
    audi: { // R26 : avant argent, milieu rouge, arrière anthracite
      line: '#0e0e10', finish: { rough: 0.38, clear: 0.7 },
      rules: [
        R('#e3261c', C, RW, { v: [0.85, X] }), R('#1d1e21', C, RW, FILL), R('#cfd2d6', C, FW, { s: [0.8, X] }),
        R('#e3261c', A, FILL),
        R('#141416', LOW), R('#141416', { v: [-X, 0.18] }),
        R('#d5d7db', { u: [0.6, X] }),
        R('#e3261c', { u: [0.44, 0.6] }),
        R('#26272b', { v: [0.5, X], line: false }),
        R('#1b1c1f', FILL),
      ],
    },
    cadillac: { // noir et blanc, avant clair
      line: '#9a9ca2',
      rules: [
        R('#e9e9eb', C, FW), R('#e9e9eb', C, RW, { v: [0.85, X] }),
        R('#e9e9eb', A, FILL),
        R('#dcdcdf', LOW, { u: [0.62, X] }), R('#0e0e10', LOW),
        R('#dcdcdf', { u: [0.62, X], v: [-X, 0.18] }), R('#0e0e10', { v: [-X, 0.18], line: false }),
        R('#e9e9eb', BAND(0.3, 0.34), { u: [0.3, 0.9] }),
        R('#e9e9eb', { u: [0.9, X], v: [-X, 0.3] }),
        R('#111113', FILL),
      ],
    },
    haas: { // VF-26 : blanc, rouge et noir
      line: '#121212',
      rules: [
        R('#e6002b', C, RW, { v: [0.85, X] }), R('#f1f1f1', C, RW, FILL),
        R('#e6002b', A, FILL),
        R('#121212', LOW), R('#121212', { v: [-X, 0.19] }),
        R('#121212', { u: [-X, 0.48], v: [0.8, X] }),
        R('#e6002b', { u: [-X, 0.48], v: [0.62, X] }),
        R('#e6002b', BAND(0.27, 0.33), { u: [0.22, 0.78] }),
        R('#121212', BAND(0.22, 0.27), { u: [0.22, 0.7] }),
        R('#f2f2f2', FILL),
      ],
    },
    rb: { // VCARB 03 : blanc dessus, bleu dessous, touches rouges
      line: '#0f1a66',
      rules: [
        R('#e10600', C, RW, { v: [0.85, X] }), R('#1a2fb5', C, RW, FILL), R('#1a2fb5', C, FW, { s: [0.8, X] }),
        R('#e10600', A, FILL),
        R('#0f1a66', LOW), R('#0f1a66', { v: [-X, 0.18] }),
        R('#1a2fb5', { u: [-X, 0.22] }),
        R('#1a2fb5', { h: [0.257, -1, 0.3086] }),
        R('#e10600', { u: [0.36, 0.46], v: [0.62, X] }),
        R('#f4f5f7', FILL),
      ],
    },
    williams: { // FW48 : dégradé bleu nuit -> bleu ciel
      line: '#f2f4f8',
      rules: [
        R('#2aa8ea', C, RW, { v: [0.85, X] }),
        R('#f2f4f8', A, FILL),
        R('#06163a', LOW), R('#06163a', { v: [-X, 0.18] }),
        R('#0a2a66', { u: [0.6, X] }, GRAD('#22a0e4', 'u', 0.6, 0.98)),
        R('#2aa8ea', GRAD('#0a2a66', 'v', 0.25, 0.55)),
      ],
    },
  };
  LIVERY_RULES.racing_bulls = LIVERY_RULES.rb;
  // Livrées spéciales du Passe de saison (peintes sur la monoplace générique, quel que soit le constructeur)
  LIVERY_RULES.skin_carbon = { // Carbone Nu : carbone brut mat, filet argent
    line: '#3a3d44', finish: { rough: 0.55, clear: 0.25 },
    rules: [
      R('#c9ccd2', C, RW, { v: [0.92, X] }), R('#0f1012', C, FILL),
      R('#2b2e34', A, FILL), R('#0b0c0e', LOW), R('#0b0c0e', { v: [-X, 0.17] }),
      R('#c9ccd2', BAND(0.3, 0.315), { u: [0.3, 0.85] }),
      R('#c9ccd2', { u: [0.6, X], ny: [0.35, X], v: [0.2, X], s: [-X, 0.03], line: false }),
      R('#141518', GRAD('#24272c', 'v', 0.2, 0.75)),
    ],
  };
  LIVERY_RULES.skin_neon = { // Nuit / Néon : bleu nuit, néons magenta et cyan
    line: '#22f0ff', finish: { rough: 0.25, clear: 1 },
    rules: [
      R('#ff2bd6', C, RW, { v: [0.85, X] }), R('#22f0ff', C, RW, { s: [0.45, X] }), R('#22f0ff', C, FW, { s: [0.72, X] }), R('#07070f', C, FILL),
      R('#ff2bd6', A, FILL), R('#05050b', LOW), R('#05050b', { v: [-X, 0.17] }),
      R('#22f0ff', BAND(0.28, 0.31), { u: [0.25, 0.9] }),
      R('#ff2bd6', { u: [0.6, X], ny: [0.35, X], v: [0.2, X], s: [-X, 0.09] }),
      R('#ff2bd6', { u: [0.16, 0.45], v: [0.6, X], s: [-X, 0.06] }),
      R('#0b0b1e', GRAD('#2a1260', 'u', 0.15, 0.95)),
    ],
  };
  LIVERY_RULES.skin_gold = { // Championne : blanc nacré, or
    line: '#b8891a', finish: { rough: 0.2, clear: 1 },
    rules: [
      R('#d4a52a', C, RW, { v: [0.8, X] }), R('#d4a52a', C, RW, { s: [0.45, X] }), R('#d4a52a', C, FW, { s: [0.7, X] }), R('#16161a', C, FILL),
      R('#d4a52a', A, FILL), R('#1a1a1e', LOW), R('#1a1a1e', { v: [-X, 0.17] }),
      R('#d4a52a', { u: [0.6, X], ny: [0.35, X], v: [0.2, X], s: [-X, 0.1] }),
      R('#d4a52a', BAND(0.3, 0.34), { u: [0.3, 0.85] }),
      R('#d4a52a', { u: [0.44, 0.62], v: [0.76, X] }),
      R('#f6f4ee', GRAD('#e7e2d6', 'v', 0.2, 0.8)),
    ],
  };
  /* ---------- Livrées des Pass PitWall : une par Grand Prix, inspirée du pays (couleurs, motifs, liserés) ----------
     Peintes sur la monoplace générique. Motifs : boîtes en (u : arrière→nez, v : hauteur, s : écart à l'axe), premier trouvé l'emporte. */
  const NOSE = { u: [0.6, X], ny: [0.35, X], v: [0.2, X] };                          // dessus du nez et du capot
  const POD = (u0, u1, v0, v1) => ({ u: [u0, u1], v: [v0, v1], s: [0.35, X] });     // flanc de ponton
  const DOT = (u, v, d = 0.035) => POD(u, u + d, v, v + d * 1.6);
  const MK = (c, ...b) => R(c, ...b);
  const MKF = (c, ...b) => R(c, ...b, FILL);
  function themed(o, dark) {
    const base = dark ? '#121317' : o.base, base2 = dark ? '#24272d' : (o.base2 || o.base);
    const marks = (o.marks || []).map(([c, ...b]) => (dark && c === o.base ? null : MK(c, ...b))).filter(Boolean);
    return {
      line: o.line || o.accent, finish: o.finish || { rough: 0.22, clear: 1 },
      rules: [
        R(o.wing || o.accent, C, RW, { v: [0.82, X] }), R(o.wing2 || o.wing || o.accent, C, FW, { s: [0.7, X] }), R(o.carbon || '#111216', C, FILL),
        ...marks.slice(0, 13),
        R(o.accent, A, FILL), R(o.low || '#0d0e11', LOW), R(o.low || '#0d0e11', { v: [-X, 0.17] }),
        R(base, GRAD(base2, o.g || 'v', o.ga == null ? 0.2 : o.ga, o.gb == null ? 0.8 : o.gb)),
      ],
    };
  }
  const GP_SKINS = {
    outback: { name: 'Outback', gp: 'Australie', desc: 'Ocre rouge et sable, points façon art du désert, liseré blanc', base: '#b5502a', base2: '#e0a35a', accent: '#f2e6cf', wing: '#f2e6cf', line: '#f7efe2', svg: ['#c0592c', '#f2e6cf', '#5a2614', '#f2e6cf'],
      marks: [['#f7efe2', BAND(0.3, 0.32), { u: [0.25, 0.85] }], ['#f7efe2', DOT(0.32, 0.36)], ['#f7efe2', DOT(0.4, 0.4)], ['#f7efe2', DOT(0.48, 0.36)], ['#5a2614', DOT(0.36, 0.42)], ['#5a2614', DOT(0.44, 0.44)], ['#5a2614', DOT(0.52, 0.42)], ['#f7efe2', NOSE, { s: [-X, 0.06] }]] },
    jade: { name: 'Dragon de jade', gp: 'Chine', desc: 'Rouge laque, vert jade, écailles dorées sur les pontons', base: '#b3121b', base2: '#7d0a12', accent: '#1f8f6a', wing: '#d6a531', line: '#e5b94a', svg: ['#b3121b', '#1f8f6a', '#d6a531', '#d6a531'],
      marks: [['#d6a531', POD(0.3, 0.34, 0.32, 0.46)], ['#d6a531', POD(0.38, 0.42, 0.34, 0.48)], ['#d6a531', POD(0.46, 0.5, 0.32, 0.46)], ['#1f8f6a', BAND(0.24, 0.29), { u: [0.2, 0.9] }], ['#d6a531', NOSE, { s: [-X, 0.07] }]] },
    sakura: { name: 'Sakura', gp: 'Japon', desc: 'Blanc nacré, dégradé rose cerisier, pétales sur les pontons, filet noir', base: '#f8f3f1', base2: '#f2b8c9', g: 'u', ga: 0.15, gb: 0.85, accent: '#e66f96', wing: '#1b1b1f', wing2: '#e66f96', line: '#1b1b1f', finish: { rough: 0.16, clear: 1 }, svg: ['#f8f3f1', '#e66f96', '#1b1b1f', '#f2b8c9'],
      marks: [['#e66f96', DOT(0.3, 0.38, 0.03)], ['#f2a0ba', DOT(0.35, 0.44, 0.025)], ['#e66f96', DOT(0.41, 0.36, 0.03)], ['#f2a0ba', DOT(0.47, 0.43, 0.025)], ['#e66f96', DOT(0.53, 0.38, 0.03)], ['#1b1b1f', BAND(0.27, 0.285), { u: [0.2, 0.92] }], ['#e66f96', NOSE, { s: [-X, 0.05] }]] },
    corniche: { name: 'Corniche', gp: 'Arabie saoudite', desc: 'Vert profond, sable blanc, filets or façon arabesque', base: '#0b5d3b', base2: '#06402a', accent: '#f4f1e8', wing: '#c9a24b', line: '#c9a24b', svg: ['#0b5d3b', '#f4f1e8', '#c9a24b', '#c9a24b'],
      marks: [['#c9a24b', BAND(0.31, 0.33), { u: [0.2, 0.9] }], ['#f4f1e8', BAND(0.26, 0.3), { u: [0.2, 0.9] }], ['#c9a24b', NOSE, { s: [-X, 0.05] }]] },
    vice: { name: 'Vice', gp: 'Miami', desc: 'Turquoise et rose flamant en dégradé coucher de soleil', base: '#18c3c9', base2: '#ff6fa8', g: 'u', ga: 0.2, gb: 0.85, accent: '#0e1630', wing: '#ff6fa8', wing2: '#18c3c9', line: '#ffffff', svg: ['#18c3c9', '#ff6fa8', '#0e1630', '#ff6fa8'],
      marks: [['#ffffff', BAND(0.3, 0.315), { u: [0.25, 0.9] }], ['#0e1630', BAND(0.22, 0.26), { u: [0.2, 0.9] }], ['#ffffff', NOSE, { s: [-X, 0.04] }]] },
    erable: { name: 'Érable', gp: 'Canada', desc: 'Blanc glacier, rouge érable, feuille stylisée sur le ponton', base: '#f4f6f8', base2: '#dfe6ec', accent: '#d52b1e', wing: '#d52b1e', line: '#d52b1e', svg: ['#f4f6f8', '#d52b1e', '#d52b1e', '#d52b1e'],
      marks: [['#d52b1e', POD(0.38, 0.5, 0.32, 0.46), { h: [1, -0.8, -0.05] }], ['#d52b1e', POD(0.36, 0.52, 0.25, 0.3)], ['#d52b1e', { u: [0.75, X], v: [0.2, X] }], ['#d52b1e', { u: [-X, 0.2] }]] },
    riviera: { name: 'Riviera Prestige', gp: 'Monaco', desc: 'Blanc cassé, rouge monégasque, liserés or et chrome', base: '#f5f1ea', base2: '#e9e3d8', accent: '#ce1126', wing: '#ce1126', wing2: '#c8a24a', line: '#c8a24a', finish: { rough: 0.14, clear: 1 }, svg: ['#f5f1ea', '#ce1126', '#c8a24a', '#c8a24a'],
      marks: [['#ce1126', { v: [0.42, X], s: [0.3, X] }], ['#c8a24a', BAND(0.4, 0.42), { u: [0.15, 0.95] }], ['#b9bec6', BAND(0.37, 0.385), { u: [0.15, 0.95] }], ['#ce1126', NOSE, { s: [-X, 0.08] }], ['#c8a24a', NOSE, { s: [0.08, 0.1] }]] },
    flamenco: { name: 'Flamenco', gp: 'Espagne', desc: 'Rouge sang, jaune safran, volants en vagues', base: '#b5121b', base2: '#8a0d14', accent: '#f6b81a', wing: '#f6b81a', line: '#f6b81a', svg: ['#b5121b', '#f6b81a', '#111', '#f6b81a'],
      marks: [['#f6b81a', POD(0.3, 0.6, 0.28, 0.4), { h: [0.6, -1, 0.15] }], ['#f6b81a', BAND(0.24, 0.27), { u: [0.2, 0.9] }], ['#111111', BAND(0.42, 0.44), { u: [0.3, 0.6] }], ['#f6b81a', NOSE, { s: [-X, 0.06] }]] },
    madrilena: { name: 'Madrileña', gp: 'Madrid', desc: 'Rouge carmin et or royal, blason stylisé sur le capot', base: '#9e1b2c', base2: '#6d1020', accent: '#d9a93a', wing: '#d9a93a', line: '#d9a93a', svg: ['#9e1b2c', '#d9a93a', '#2b0a10', '#d9a93a'],
      marks: [['#d9a93a', BAND(0.3, 0.34), { u: [0.2, 0.9] }], ['#d9a93a', NOSE, { u: [0.45, 0.6], s: [-X, 0.12] }], ['#2b0a10', NOSE, { s: [-X, 0.05] }]] },
    alpenglow: { name: 'Alpenglow', gp: 'Autriche', desc: 'Rouge et blanc autrichiens, crêtes de montagnes en dégradé', base: '#ed2939', base2: '#b51b28', accent: '#ffffff', wing: '#ffffff', line: '#ffffff', svg: ['#ed2939', '#ffffff', '#4a5563', '#ffffff'],
      marks: [['#ffffff', POD(0.25, 0.4, 0.2, 0.45), { h: [1.5, -1, -0.15] }], ['#ffffff', POD(0.38, 0.55, 0.2, 0.45), { h: [-1.5, -1, 1.02] }], ['#ffffff', BAND(0.2, 0.24), { u: [0.2, 0.95] }], ['#ffffff', NOSE, { s: [-X, 0.06] }]] },
    racing_green: { name: 'Racing Green', gp: 'Grande-Bretagne', desc: 'Vert anglais profond, bandes crème, filet or', base: '#0f3b2a', base2: '#0a2a1e', accent: '#efe6cf', wing: '#efe6cf', line: '#c9a24b', finish: { rough: 0.24, clear: 1 }, svg: ['#0f3b2a', '#efe6cf', '#c9a24b', '#efe6cf'],
      marks: [['#efe6cf', NOSE, { s: [-X, 0.07] }], ['#c9a24b', NOSE, { s: [0.07, 0.085] }], ['#c9a24b', BAND(0.3, 0.315), { u: [0.2, 0.9] }], ['#efe6cf', BAND(0.32, 0.35), { u: [0.2, 0.9] }]] },
    ardennes: { name: 'Ardennes', gp: 'Belgique', desc: 'Noir forêt, jaune et rouge belges, sapins sur les pontons', base: '#141414', base2: '#1e2a22', accent: '#fdda24', wing: '#ef3340', line: '#fdda24', svg: ['#141414', '#fdda24', '#ef3340', '#fdda24'],
      marks: [['#fdda24', BAND(0.3, 0.33), { u: [0.2, 0.9] }], ['#ef3340', BAND(0.26, 0.29), { u: [0.2, 0.9] }], ['#2f6b45', POD(0.34, 0.4, 0.36, 0.5), { h: [2, 1, -1.1] }], ['#2f6b45', POD(0.44, 0.5, 0.36, 0.5), { h: [2, 1, -1.3] }], ['#fdda24', NOSE, { s: [-X, 0.05] }]] },
    danube: { name: 'Danube', gp: 'Hongrie', desc: 'Bleu Danube, vert tokaj, rubans rouge-blanc-vert', base: '#1d4f91', base2: '#0f2f5c', accent: '#3a8f4f', wing: '#ce2939', line: '#ffffff', svg: ['#1d4f91', '#3a8f4f', '#ce2939', '#ffffff'],
      marks: [['#ce2939', BAND(0.34, 0.36), { u: [0.2, 0.9] }], ['#ffffff', BAND(0.32, 0.34), { u: [0.2, 0.9] }], ['#3a8f4f', BAND(0.3, 0.32), { u: [0.2, 0.9] }], ['#ffffff', NOSE, { s: [-X, 0.05] }]] },
    oranje: { name: 'Oranje', gp: 'Pays-Bas', desc: 'Orange vif, bleu de Delft, carreaux de faïence', base: '#ff6a00', base2: '#e55300', accent: '#1f3f8f', wing: '#1f3f8f', line: '#ffffff', svg: ['#ff6a00', '#1f3f8f', '#ffffff', '#1f3f8f'],
      marks: [['#ffffff', POD(0.32, 0.37, 0.34, 0.42)], ['#1f3f8f', POD(0.37, 0.42, 0.34, 0.42)], ['#ffffff', POD(0.42, 0.47, 0.34, 0.42)], ['#1f3f8f', POD(0.32, 0.37, 0.42, 0.5)], ['#ffffff', POD(0.37, 0.42, 0.42, 0.5)], ['#1f3f8f', POD(0.42, 0.47, 0.42, 0.5)], ['#1f3f8f', NOSE, { s: [-X, 0.06] }]] },
    tricolore: { name: 'Tricolore Corsa', gp: 'Italie', desc: 'Rouge profond, bande vert-blanc-rouge, touches dorées', base: '#a50d12', base2: '#7a080c', accent: '#d4a52a', wing: '#d4a52a', line: '#d4a52a', svg: ['#a50d12', '#d4a52a', '#009246', '#d4a52a'],
      marks: [['#009246', NOSE, { s: [-X, 0.035] }], ['#ffffff', NOSE, { s: [0.035, 0.07] }], ['#009246', BAND(0.36, 0.38), { u: [0.2, 0.9] }], ['#ffffff', BAND(0.33, 0.36), { u: [0.2, 0.9] }], ['#ce2b37', BAND(0.31, 0.33), { u: [0.2, 0.9] }], ['#d4a52a', BAND(0.29, 0.305), { u: [0.2, 0.9] }]] },
    caspienne: { name: 'Flamme de la Caspienne', gp: 'Azerbaïdjan', desc: 'Bleu Caspienne, flammes rouge et orange, motif de tapis', base: '#0f6fa8', base2: '#0a4a73', accent: '#ef3340', wing: '#ff8a1e', line: '#ffffff', svg: ['#0f6fa8', '#ef3340', '#ff8a1e', '#ff8a1e'],
      marks: [['#ff8a1e', POD(0.3, 0.6, 0.2, 0.46), { h: [-1.2, -1, 0.85] }], ['#ef3340', POD(0.3, 0.6, 0.2, 0.5), { h: [-1.2, -1, 0.95] }], ['#3fae49', BAND(0.48, 0.5), { u: [0.2, 0.9] }], ['#ffffff', NOSE, { s: [-X, 0.05] }]] },
    lonestar: { name: 'Lone Star', gp: 'États-Unis', desc: 'Bleu nuit, étoile blanche, rouge texan', base: '#0b1f4d', base2: '#081538', accent: '#bf0a30', wing: '#bf0a30', line: '#ffffff', svg: ['#0b1f4d', '#bf0a30', '#ffffff', '#ffffff'],
      marks: [['#ffffff', POD(0.4, 0.48, 0.34, 0.48), { h: [1, 1, -0.82] }], ['#ffffff', POD(0.4, 0.48, 0.34, 0.48), { h: [-1, 1, 0.08] }], ['#bf0a30', BAND(0.26, 0.3), { u: [0.2, 0.95] }], ['#ffffff', BAND(0.3, 0.32), { u: [0.2, 0.95] }], ['#ffffff', NOSE, { s: [-X, 0.05] }]] },
    muertos: { name: 'Día de Muertos', gp: 'Mexique', desc: 'Noir, orange cempasúchil, fleurs et motifs de calavera', base: '#121212', base2: '#24151a', accent: '#ff8c1a', wing: '#ff8c1a', wing2: '#c2187a', line: '#ff8c1a', svg: ['#121212', '#ff8c1a', '#c2187a', '#ff8c1a'],
      marks: [['#ff8c1a', DOT(0.32, 0.36, 0.04)], ['#c2187a', DOT(0.38, 0.42, 0.035)], ['#ff8c1a', DOT(0.44, 0.35, 0.04)], ['#29b5c4', DOT(0.5, 0.42, 0.035)], ['#ff8c1a', DOT(0.56, 0.36, 0.04)], ['#f4f1e8', BAND(0.28, 0.295), { u: [0.2, 0.92] }], ['#ff8c1a', NOSE, { s: [-X, 0.05] }]] },
    carnaval: { name: 'Carnaval / Seleção', gp: 'Brésil', desc: 'Vert émeraude, jaune or, bleu nuit, confettis en mouvement', base: '#009b3a', base2: '#00703c', accent: '#fedf00', wing: '#fedf00', wing2: '#002776', line: '#fedf00', svg: ['#009b3a', '#fedf00', '#002776', '#fedf00'],
      marks: [['#fedf00', POD(0.3, 0.6, 0.24, 0.48), { h: [0.9, 1, -0.95] }, { h: [-0.9, 1, 0.12] }], ['#002776', DOT(0.42, 0.36, 0.05)], ['#fedf00', DOT(0.28, 0.44, 0.02)], ['#ffffff', DOT(0.56, 0.3, 0.02)], ['#ff4fa0', DOT(0.62, 0.42, 0.02)], ['#fedf00', NOSE, { s: [-X, 0.05] }]] },
    dunes: { name: 'Dunes de Lusail', gp: 'Qatar', desc: 'Bordeaux qatari, sable doré, dentelure blanche', base: '#8a1538', base2: '#5e0e27', accent: '#e8c98a', wing: '#e8c98a', line: '#ffffff', svg: ['#8a1538', '#e8c98a', '#ffffff', '#e8c98a'],
      marks: [['#ffffff', POD(0.2, 0.26, 0.2, 0.6)], ['#ffffff', POD(0.26, 0.29, 0.25, 0.35)], ['#ffffff', POD(0.26, 0.29, 0.42, 0.52)], ['#e8c98a', POD(0.35, 0.65, 0.2, 0.36), { h: [0.5, -1, 0.15] }], ['#e8c98a', NOSE, { s: [-X, 0.05] }]] },
    azulejo: { name: 'Azulejo', gp: 'Portugal', desc: 'Blanc faïence, bleu cobalt, carreaux peints', base: '#f4f6f9', base2: '#dfe7f1', accent: '#1d4fa0', wing: '#1d4fa0', line: '#1d4fa0', svg: ['#f4f6f9', '#1d4fa0', '#c8102e', '#1d4fa0'],
      marks: [['#1d4fa0', POD(0.32, 0.38, 0.34, 0.44)], ['#1d4fa0', POD(0.44, 0.5, 0.34, 0.44)], ['#1d4fa0', POD(0.38, 0.44, 0.44, 0.54)], ['#1d4fa0', POD(0.5, 0.56, 0.44, 0.54)], ['#c8102e', BAND(0.26, 0.28), { u: [0.2, 0.92] }], ['#1d4fa0', NOSE, { s: [-X, 0.06] }]] },
    bosphore: { name: 'Bosphore', gp: 'Turquie', desc: 'Rouge turc, croissant blanc, bleu d\'Iznik', base: '#c8102e', base2: '#8f0b21', accent: '#ffffff', wing: '#1f6fb2', line: '#ffffff', svg: ['#c8102e', '#ffffff', '#1f6fb2', '#ffffff'],
      marks: [['#ffffff', POD(0.4, 0.5, 0.32, 0.5)], ['#c8102e', POD(0.43, 0.51, 0.34, 0.48)], ['#1f6fb2', BAND(0.26, 0.29), { u: [0.2, 0.92] }], ['#ffffff', NOSE, { s: [-X, 0.05] }]] },
    neon_sg: { name: 'Night Neon · Marina', gp: 'Singapour', desc: 'Carbone noir, liserés lumineux cyan et rouge, orchidée', base: '#08090c', base2: '#141823', accent: '#ef3340', wing: '#22e5ff', line: '#22e5ff', finish: { rough: 0.3, clear: 1 }, svg: ['#0b0c10', '#ef3340', '#22e5ff', '#22e5ff'],
      marks: [['#22e5ff', BAND(0.3, 0.315), { u: [0.15, 0.95] }], ['#ef3340', BAND(0.26, 0.272), { u: [0.15, 0.95] }], ['#c86dd7', DOT(0.42, 0.38, 0.05)], ['#22e5ff', NOSE, { s: [-X, 0.03] }]] },
    neon_lv: { name: 'Night Neon · Strip', gp: 'Las Vegas', desc: 'Carbone noir, néons magenta et or du Strip', base: '#08090c', base2: '#1a0f24', accent: '#ff2bd6', wing: '#f5c518', line: '#ff2bd6', finish: { rough: 0.3, clear: 1 }, svg: ['#0b0c10', '#ff2bd6', '#f5c518', '#f5c518'],
      marks: [['#ff2bd6', BAND(0.3, 0.315), { u: [0.15, 0.95] }], ['#f5c518', BAND(0.27, 0.282), { u: [0.15, 0.95] }], ['#f5c518', DOT(0.32, 0.4, 0.02)], ['#f5c518', DOT(0.38, 0.4, 0.02)], ['#f5c518', DOT(0.44, 0.4, 0.02)], ['#ff2bd6', NOSE, { s: [-X, 0.03] }]] },
    neon_bh: { name: 'Night Neon · Perle', gp: 'Bahreïn', desc: 'Carbone noir, liserés or et rouge, perle nacrée', base: '#08090c', base2: '#1d1414', accent: '#ce1126', wing: '#d4a52a', line: '#d4a52a', finish: { rough: 0.3, clear: 1 }, svg: ['#0b0c10', '#ce1126', '#d4a52a', '#d4a52a'],
      marks: [['#d4a52a', BAND(0.3, 0.315), { u: [0.15, 0.95] }], ['#ce1126', BAND(0.26, 0.272), { u: [0.15, 0.95] }], ['#efe9e0', DOT(0.44, 0.38, 0.045)], ['#d4a52a', NOSE, { s: [-X, 0.03] }]] },
    neon_ad: { name: 'Night Neon · Yas', gp: 'Abou Dabi', desc: 'Carbone noir, vague cyan et violette du Yas Hotel', base: '#08090c', base2: '#120f26', accent: '#8b3dff', wing: '#22e5ff', line: '#22e5ff', finish: { rough: 0.3, clear: 1 }, svg: ['#0b0c10', '#8b3dff', '#22e5ff', '#22e5ff'],
      marks: [['#22e5ff', POD(0.25, 0.7, 0.3, 0.38), { h: [0.4, -1, 0.2] }], ['#8b3dff', POD(0.25, 0.7, 0.3, 0.42), { h: [0.4, -1, 0.26] }], ['#22e5ff', NOSE, { s: [-X, 0.03] }]] },
  };
  // circuit -> livrée
  const GP_SKIN_OF = { albert_park: 'outback', shanghai: 'jade', suzuka: 'sakura', bahrain: 'neon_bh', jeddah: 'corniche', miami: 'vice', villeneuve: 'erable', monaco: 'riviera', catalunya: 'flamenco', madring: 'madrilena',
    red_bull_ring: 'alpenglow', silverstone: 'racing_green', spa: 'ardennes', hungaroring: 'danube', zandvoort: 'oranje', monza: 'tricolore', imola: 'tricolore', baku: 'caspienne', marina_bay: 'neon_sg',
    americas: 'lonestar', rodriguez: 'muertos', interlagos: 'carnaval', vegas: 'neon_lv', losail: 'dunes', yas_marina: 'neon_ad', portimao: 'azulejo', istanbul: 'bosphore' };
  Object.entries(GP_SKINS).forEach(([k, o]) => {
    LIVERY_RULES['skin_gp_' + k] = themed(o, false);
    LIVERY_RULES['skin_gp_' + k + '_c'] = themed(o, true);   // variante « Édition carbone » (2e skin des Pass longs)
    SKIN_SVG['gp_' + k] = { body: o.svg[0], accent: o.svg[1], detail: o.svg[2], helmet: o.svg[3] };
    SKIN_SVG['gp_' + k + '_c'] = { body: '#141519', accent: o.svg[1], detail: o.svg[2], helmet: o.svg[3] };
  });
  const gpSkin = (circuitId) => { const k = GP_SKIN_OF[circuitId]; if (!k) return null; const o = GP_SKINS[k]; return { key: k, id: 'gp_' + k, alt: 'gp_' + k + '_c', name: o.name, gp: o.gp, desc: o.desc, colors: o.svg }; };
  const skinInfo = (id) => { const m = /^gp_(.+?)(_c)?$/.exec(id || ''); if (!m || !GP_SKINS[m[1]]) return null; const o = GP_SKINS[m[1]]; return { id, name: m[2] ? `${o.name} · Édition carbone` : o.name, desc: m[2] ? `${o.desc} — version carbone` : o.desc, gp: o.gp, colors: o.svg }; };
  const liveryRules = (id) => LIVERY_RULES[id] || null;

  F1.visuals = { car, svgCar, hydrate, livery, liveryRules, loadPortraits, portrait, allPortraits, gpSkin, skinInfo, GP_SKINS, GP_SKIN_OF };
})(globalThis.F1 = globalThis.F1 || {});
