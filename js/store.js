/* Portefeuille virtuel, historique des paris, succès. Stocké dans le navigateur (localStorage). */
(function (F1) {
  const KEY = 'pitwall:profile:v1';
  const START = 1000;
  const WEEKLY = 150;
  const RESCUE = 300;
  const MAX_ODDS = 2000; // plafond d'un combiné

  /* ---------- Succès ----------
     cat : rubrique · reward : jetons crédités en réclamant · goal(state) : progression { v, max } (sinon succès « événement »,
     débloqué par unlock()). Un succès est acquis quand sa progression est complète ; ses jetons se réclament dans l'onglet Succès. */
  const nBets = (s) => s.bets.length, nWon = (s) => s.bets.filter((b) => b.status === 'won').length;
  const bestStreak = (s) => { let best = 0, cur = 0; s.bets.filter((b) => b.status === 'won' || b.status === 'lost').sort((a, b) => (a.settledAt || 0) - (b.settledAt || 0)).forEach((b) => { cur = b.status === 'won' ? cur + 1 : 0; best = Math.max(best, cur); }); return best; };
  const MS = (s) => (s.manager && s.manager.stats) || {};
  const ACH = [
    // Paris
    { id: 'first', cat: 'paris', icon: '🎟️', title: 'Lights out', desc: 'Placer votre premier pari', reward: 50, goal: (s) => ({ v: nBets(s), max: 1 }) },
    { id: 'bets25', cat: 'paris', icon: '📋', title: 'Habitué des tribunes', desc: 'Placer 25 paris', reward: 120, goal: (s) => ({ v: nBets(s), max: 25 }) },
    { id: 'win1', cat: 'paris', icon: '🍾', title: 'Champagne !', desc: 'Gagner un premier pari', reward: 60, goal: (s) => ({ v: nWon(s), max: 1 }) },
    { id: 'wins10', cat: 'paris', icon: '🏅', title: 'Parieur affûté', desc: 'Gagner 10 paris', reward: 150, goal: (s) => ({ v: nWon(s), max: 10 }) },
    { id: 'wins50', cat: 'paris', icon: '🏆', title: 'Oracle du paddock', desc: 'Gagner 50 paris', reward: 500, goal: (s) => ({ v: nWon(s), max: 50 }) },
    { id: 'streak', cat: 'paris', icon: '🔥', title: 'Grand Chelem', desc: 'Gagner 5 paris d\'affilée', reward: 300, goal: (s) => ({ v: bestStreak(s), max: 5 }) },
    { id: 'combo', cat: 'paris', icon: '🔗', title: 'Train DRS', desc: 'Gagner un combiné de 3 sélections ou plus', reward: 150 },
    { id: 'long', cat: 'paris', icon: '🚀', title: 'Remontée fantastique', desc: 'Gagner un pari à cote 10 ou plus', reward: 200 },
    { id: 'tierce', cat: 'paris', icon: '🥇', title: 'Podium parfait', desc: 'Gagner un tiercé', reward: 300 },
    { id: 'season', cat: 'paris', icon: '🔮', title: 'Visionnaire', desc: 'Parier sur le champion du monde', reward: 80 },
    { id: 'rich', cat: 'paris', icon: '💎', title: 'Budget cap explosé', desc: 'Atteindre 5 000 jetons', reward: 250, goal: (s) => ({ v: Math.floor(s.balance), max: 5000 }) },
    { id: 'loyal', cat: 'paris', icon: '📅', title: 'Abonné du paddock', desc: 'Récupérer 5 primes de week-end', reward: 100, goal: (s) => ({ v: Object.keys(s.claimed || {}).filter((k) => k[0] !== 'S').length, max: 5 }) },
    // Paddock Wire
    { id: 'news_win', cat: 'paddock', icon: '📰', title: 'Coup de scoop', desc: 'Gagner un pari dont la cote avait bougé sur une info Paddock Wire', reward: 200, goal: (s) => ({ v: (s.stats || {}).newsWins || 0, max: 1 }) },
    { id: 'news_win5', cat: 'paddock', icon: '📡', title: 'Toujours à l\'écoute', desc: 'Gagner 5 paris influencés par l\'actualité', reward: 400, goal: (s) => ({ v: (s.stats || {}).newsWins || 0, max: 5 }) },
    { id: 'pw_reader', cat: 'paddock', icon: '🔍', title: 'Lecteur assidu', desc: 'Consulter le Paddock Wire 10 fois', reward: 60, goal: (s) => ({ v: (s.stats || {}).pwVisits || 0, max: 10 }) },
    // Ligues
    { id: 'league_join', cat: 'ligues', icon: '🤝', title: 'Esprit d\'équipe', desc: 'Créer ou rejoindre une ligue privée', reward: 100, goal: (s) => ({ v: (s.stats || {}).leagueJoined ? 1 : 0, max: 1 }) },
    { id: 'podium_pick', cat: 'ligues', icon: '🎯', title: 'Pronostiqueur', desc: 'Enregistrer 5 pronostics de podium', reward: 120, goal: (s) => ({ v: (s.stats || {}).podiumPicks || 0, max: 5 }) },
    // F1 Manager
    { id: 'mgr_team', cat: 'manager', icon: '🏗️', title: 'Team principal', desc: 'Avoir un pilote et une équipe', reward: 80 },
    { id: 'mate1', cat: 'manager', icon: '👤', title: 'Duo de choc', desc: 'Recruter votre premier coéquipier', reward: 100 },
    { id: 'mgr_first', cat: 'manager', icon: '🚦', title: 'Baptême du feu', desc: 'Terminer une course en F1 Manager', reward: 50, goal: (s) => ({ v: MS(s).races || 0, max: 1 }) },
    { id: 'mgr_win', cat: 'manager', icon: '🏁', title: 'Première victoire', desc: 'Gagner une course en F1 Manager', reward: 200, goal: (s) => ({ v: MS(s).wins || 0, max: 1 }) },
    { id: 'mgr_win10', cat: 'manager', icon: '👑', title: 'Dynastie', desc: 'Gagner 10 courses en F1 Manager', reward: 600, goal: (s) => ({ v: MS(s).wins || 0, max: 10 }) },
    { id: 'mgr_pod10', cat: 'manager', icon: '🥈', title: 'Habitué du podium', desc: 'Monter 10 fois sur le podium', reward: 300, goal: (s) => ({ v: MS(s).podiums || 0, max: 10 }) },
    { id: 'mgr_50', cat: 'manager', icon: '🛞', title: 'Marathonien', desc: 'Disputer 50 courses en F1 Manager', reward: 300, goal: (s) => ({ v: MS(s).races || 0, max: 50 }) },
    { id: 'one_two', cat: 'manager', icon: '🎆', title: 'Doublé !', desc: 'Finir 1er et 2e avec votre coéquipier', reward: 400 },
    { id: 'cool_race', cat: 'manager', icon: '❄', title: 'Sang-froid', desc: 'Terminer une course sans jamais dépasser 115 °C moteur', reward: 100, goal: (s) => ({ v: MS(s).coolRaces || 0, max: 1 }) },
    { id: 'mgr_rain', cat: 'manager', icon: '🌧️', title: 'Maître de la pluie', desc: 'Gagner une course sous la pluie', reward: 250 },
    { id: 'pc10k', cat: 'manager', icon: '💰', title: 'Coffre-fort', desc: 'Atteindre 10 000 PitCoins', reward: 500, goal: (s) => ({ v: Math.floor((s.manager || {}).pc || 0), max: 10000 }) },
    { id: 'mgr_or', cat: 'manager', icon: '🥇', title: 'Ligue Or', desc: 'Atteindre la ligue Or', reward: 300 },
    { id: 'mgr_rd', cat: 'manager', icon: '🔬', title: 'Bureau d\'études', desc: 'Développer 5 pièces en R&D', reward: 100, goal: (s) => ({ v: Object.keys((s.manager || {}).parts || {}).length, max: 5 }) },
    { id: 'mgr_mk5', cat: 'manager', icon: '🧬', title: 'Spécification ultime', desc: 'Amener une pièce au niveau Mk V', reward: 200 },
    { id: 'mgr_pkg', cat: 'manager', icon: '📦', title: 'Package complet', desc: 'Développer toutes les pièces d\'une branche de R&D', reward: 200 },
    { id: 'pass_season', cat: 'manager', icon: '🎟️', title: 'Pass bouclé', desc: 'Atteindre le palier 12 d\'un Pass Pitwall', reward: 300, goal: (s) => { const P = (s.manager && s.manager.pass) || {}, MG = F1.manager; return { v: ((P.done || []).filter((d) => d.gp && d.tier >= 12).length + (P.gp && MG && MG.passTier(P.xp) >= 12 ? 1 : 0)) ? 1 : 0, max: 1 }; } },
    { id: 'mgr_tunnel', cat: 'manager', icon: '🎲', title: 'Coup de poker', desc: 'Réussir un pari en soufflerie', reward: 100 },
    { id: 'mgr_staff', cat: 'manager', icon: '🎧', title: 'Muret au complet', desc: 'Pourvoir les 5 postes du muret', reward: 200, goal: (s) => ({ v: Object.values((s.manager || {}).staff || {}).filter(Boolean).length, max: 5 }) },
    { id: 'mgr_garage', cat: 'manager', icon: '🧰', title: 'Garage dernier cri', desc: 'Cumuler 25 niveaux d\'équipements de garage', reward: 250, goal: (s) => ({ v: Object.values((s.manager || {}).garage || {}).reduce((a, x) => a + (+x || 0), 0), max: 25 }) },
    { id: 'mgr_obj', cat: 'manager', icon: '🎯', title: 'Feuille de route', desc: 'Remplir les 3 objectifs d\'une journée', reward: 100 },
    { id: 'weekly', cat: 'manager', icon: '🌐', title: 'Rendez-vous hebdo', desc: 'Signer un chrono au Grand Prix Hebdomadaire', reward: 100, goal: (s) => ({ v: ((s.manager || {}).weeklyGP || {}).bestTime != null || ((s.manager || {}).trophies || []).length ? 1 : 0, max: 1 }) },
    { id: 'weekly_top10', cat: 'manager', icon: '🏆', title: 'Trophée hebdo', desc: 'Finir dans le top 10 d\'un Grand Prix Hebdomadaire', reward: 300, goal: (s) => ({ v: ((s.manager || {}).trophies || []).length ? 1 : 0, max: 1 }) },
    // Profil
    { id: 'avatar', cat: 'profil', icon: '🪪', title: 'Nouveau look', desc: 'Choisir votre photo de profil', reward: 50, goal: (s) => ({ v: s.avatar ? 1 : 0, max: 1 }) },
  ];
  const ACH_BY = new Map(ACH.map((a) => [a.id, a]));

  let state = null;
  const listeners = [];

  function blank() {
    return { v: 1, name: '', created: Date.now(), balance: START, bets: [], claimed: {}, rescues: {}, ach: {}, achClaimed: {}, stats: { tokensEarned: 0, newsWins: 0, leagueJoined: false, pwVisits: 0, podiumPicks: 0 }, avatar: null, history: [{ t: Date.now(), b: START }], manager: blankManager() };
  }
  const blankManager = () => ({ ecoV: 2, pc: (F1.manager && F1.manager.START_PC) || 300, driver: null, chassis: null, ups: { speed: 0, df: 0, rel: 0 }, parts: {}, rdSpent: 0, setup: 0, lp: 0, best: 0, races: [], day: { key: 0, n: 0, paid: 0 }, log: [], staff: {}, garage: {}, fails: {}, daily: { key: '' }, drvXp: {}, next: { seed: (Math.random() * 4294967296) >>> 0, tyre: 'M', plan: { stops: [{ lap: 9, tyre: 'H' }] } } });
  const curMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const blankPass = (season = 1, done = [], liveries = [], tokens = 0, skin = null) => ({ season, xp: 0, claimed: {}, tokens, liveries, skin, done, month: curMonth() });
  function load() {
    try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
    if (!state || state.v !== 1) state = blank();
    if (!state.manager) state.manager = blankManager();
    normMgr(state.manager);
    migrateLp(state.manager);
    migrateLic(state.manager);
    if (state.career) { normMgr(state.career); migrateLp(state.career); }
    if (!state.stats) state.stats = { tokensEarned: 0, newsWins: 0, leagueJoined: false, pwVisits: 0, podiumPicks: 0 };
    if (!state.achClaimed) state.achClaimed = {};
    if (state.avatar === undefined) state.avatar = null;
    return state;
  }
  /* Licences v2 : Bronze à Platine restent acquis ; Diamant et Légende ne le sont que s'ils ont été payés.
     Les LP sont plafonnés au seuil de la ligue dont la licence n'est pas encore payée (le surplus est perdu). */
  function migrateLic(m) {
    const MG = F1.manager; if (!MG || !MG.LEAGUES) return;
    if (m.licV !== 3) {
      m.licV = 3; m.needSync = true;
      const paid = (m.log || []).filter((x) => /^Licence /.test(x.reason || '')).map((x) => MG.LEAGUES.findIndex((L) => `Licence ${L.name}` === x.reason)).filter((i) => i >= 0);
      const maxPaid = paid.length ? Math.max(...paid) : -1;
      if ((m.lic || 0) > 3 && maxPaid < m.lic) m.lic = Math.max(3, maxPaid);
    }
    const before = m.lp; capLp(m); if (m.lp !== before) m.needSync = true;
  }
  /* Seuils relevés (Diamant 700 -> 900 LP, Légende 1000 -> 1400 LP) : les LP déjà acquis sont convertis
     en proportion, pour que chacun garde sa ligue et sa progression relative. */
  const remapLp = (v) => (v == null ? v : v <= 450 ? v : v <= 700 ? Math.round(450 + ((v - 450) * 450) / 250) : v <= 1000 ? Math.round(900 + ((v - 700) * 500) / 300) : v + 400);
  function migrateLp(m) { if (!m || m.lpV === 2) return; m.lpV = 2; m.lp = remapLp(m.lp || 0); if (m.best != null) m.best = remapLp(m.best); if (m.mseason && m.mseason.peak != null) m.mseason.peak = remapLp(m.mseason.peak); m.needSync = true; }
  function capLp(m) { const MG = F1.manager; const nx = MG && MG.LEAGUES[MG.licOf(m) + 1]; if (nx && m.lp > nx.min) m.lp = nx.min; }
  function normMgr(m) {
    if (!m.parts) m.parts = {};
    // licences : les ligues déjà atteintes avant leur arrivée restent acquises
    if (m.lic == null && F1.manager && F1.manager.LEAGUES) m.lic = F1.manager.LEAGUES.indexOf(F1.manager.leagueOf(m.lp || 0));
    // anciennes sauvegardes : une pièce développée (horodatage) devient Mk I
    for (const k in m.parts) if (m.parts[k] > 5) m.parts[k] = 1;
    if (!m.fails) m.fails = {};
    if (!m.daily) m.daily = { key: '' };
    if (!m.staff) m.staff = {};
    if (!m.drvXp) m.drvXp = {};
    // quota par fenêtre de 5 h (et non plus par jour) : un ancien compteur journalier repart à zéro
    if (!m.day || typeof m.day.key !== 'number') m.day = { key: 0, n: 0, paid: 0 };
    if (!m.next || typeof m.next.seed !== 'number') m.next = { seed: (Math.random() * 4294967296) >>> 0, tyre: 'M' };
    if (!['S', 'M', 'H', 'I', 'W'].includes(m.next.tyre)) m.next.tyre = 'M';
    if (!m.next.plan || !Array.isArray(m.next.plan.stops)) m.next.plan = { stops: [{ lap: 9, tyre: 'H' }] };
    if (!m.garage) m.garage = {};
    if (!m.sponsors) m.sponsors = { main: null, sub: null, log: [] };
    if (m.mate === undefined) m.mate = null;
    if (!m.sponsors.cool) m.sponsors.cool = {};
    if (m.sponsors.seen == null) m.sponsors.seen = Date.now();
    if (!m.tunnel) m.tunnel = { slots: 1, jobs: [] };
    if (!m.pass) m.pass = blankPass();
    if (!m.pass.month) m.pass.month = curMonth();
    if (!m.mseason) m.mseason = { key: curMonth(), peak: m.lp || 0 };
    if (!m.seasons) m.seasons = [];
    // statistiques de carrière du manager (reconstituées depuis l'historique des anciennes sauvegardes)
    if (!m.stats) {
      const rs = m.races || [], P = (F1.manager && F1.manager.F1_POINTS) || [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
      m.stats = { races: rs.length, wins: rs.filter((x) => x.pos === 1 && !x.dnf).length, podiums: rs.filter((x) => x.pos <= 3 && !x.dnf).length,
        best: rs.reduce((b, x) => (x.dnf ? b : Math.min(b, x.pos)), 99), points: rs.reduce((a, x) => a + (x.dnf ? 0 : P[x.pos - 1] || 0), 0), dnf: rs.filter((x) => x.dnf).length,
        coolRaces: 0, pcEarned: 0, mateWins: 0, matePodiums: 0 };
    }
    return m;
  }
  function save() {
    checkAch();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* stockage indisponible */ }
    listeners.forEach((f) => f(state));
  }
  const get = () => state || load();
  const onChange = (f) => listeners.push(f);
  const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const track = () => { state.history.push({ t: Date.now(), b: Math.round(state.balance * 100) / 100 }); if (state.history.length > 400) state.history.shift(); };
  const unlocked = [];
  function unlock(id) { const a = ACH_BY.get(id); if (a && !state.ach[id]) { state.ach[id] = Date.now(); unlocked.push(a); } }
  // Progression d'un succès (0..1) ; ceux qui sont complets sont marqués acquis automatiquement
  function achProgress(a) { if (state.ach[a.id]) return { v: 1, max: 1, done: true }; if (!a.goal) return { v: 0, max: 1, done: false }; const g = a.goal(state); return { v: Math.min(g.v, g.max), max: g.max, done: g.v >= g.max }; }
  function checkAch() { if (!state) return; for (const a of ACH) if (a.goal && !state.ach[a.id]) { try { if (achProgress(a).done) unlock(a.id); } catch (e) { /* données incomplètes */ } } }
  // Réclamer les jetons d'un succès acquis
  function claimAch(id) {
    get(); const a = ACH_BY.get(id);
    if (!a || !state.ach[id]) throw new Error('Succès pas encore débloqué');
    if (!state.achClaimed) state.achClaimed = {};
    if (state.achClaimed[id]) throw new Error('Récompense déjà réclamée');
    state.achClaimed[id] = Date.now();
    state.balance = Math.round((state.balance + a.reward) * 100) / 100;
    state.stats.tokensEarned = (state.stats.tokensEarned || 0) + a.reward;
    track(); save();
    return a.reward;
  }
  const achClaimable = () => { get(); return ACH.filter((a) => state.ach[a.id] && !(state.achClaimed || {})[a.id]); };
  function noteStat(k, v) { get(); state.stats[k] = v === undefined ? (state.stats[k] || 0) + 1 : v; save(); }
  // photo de profil : image du site, ou photo importée (data:image, déjà recadrée et compressée) avec sa version réduite pour le serveur
  function setAvatar(src, small) { get(); state.avatar = src; state.avatarSmall = small || null; save(); }

  function placeBet(legs, stake) {
    get();
    stake = Math.floor(stake * 100) / 100;
    if (!(stake > 0)) throw new Error('Mise invalide');
    if (stake > state.balance + 1e-9) throw new Error('Solde insuffisant');
    const odds = Math.min(MAX_ODDS, Math.round(legs.reduce((p, l) => p * l.odds, 1) * 100) / 100);
    const bet = {
      id: uid(), placedAt: Date.now(), stake, odds, status: 'open', payout: 0,
      legs: legs.map((l) => ({ sid: l.sid, mid: l.mid, kind: l.kind, round: l.round, key: l.key, label: l.label, mtitle: l.mtitle, odds: l.odds, args: l.args, driverId: l.driverId, teamId: l.teamId, season: l.season, news: l.news || null, result: null })),
    };
    state.balance = Math.round((state.balance - stake) * 100) / 100;
    state.bets.unshift(bet);
    unlock('first');
    if (legs.some((l) => l.kind === 'wdc')) unlock('season');
    track(); save();
    return bet;
  }

  // Règle les paris dont les résultats sont disponibles. Renvoie la liste des paris réglés.
  function settleAll(season) {
    get();
    const settled = [];
    for (const bet of state.bets) {
      if (bet.status !== 'open') continue;
      let changed = false;
      for (const leg of bet.legs) {
        if (leg.result) continue;
        if (leg.season ? leg.season !== (season.key || season.year) : season.series === 'wec') continue;
        const r = F1.markets.settle(leg, season);
        if (r) { leg.result = r; changed = true; }
      }
      if (!changed && !bet.legs.every((l) => l.result)) continue;
      if (bet.legs.some((l) => l.result === 'lost')) { bet.status = 'lost'; bet.payout = 0; }
      else if (bet.legs.every((l) => l.result)) {
        const eff = Math.min(MAX_ODDS, bet.legs.reduce((p, l) => p * (l.result === 'won' ? l.odds : 1), 1));
        if (bet.legs.every((l) => l.result === 'void')) { bet.status = 'void'; bet.payout = bet.stake; }
        else { bet.status = 'won'; bet.payout = Math.round(bet.stake * eff * 100) / 100; bet.effOdds = Math.round(eff * 100) / 100; }
      } else continue;
      bet.settledAt = Date.now();
      state.balance = Math.round((state.balance + bet.payout) * 100) / 100;
      settled.push(bet);
      if (bet.status === 'won') {
        unlock('win1');
        if (bet.legs.length >= 3) unlock('combo');
        if (bet.effOdds >= 10) unlock('long');
        if (bet.legs.some((l) => l.kind === 'tierce' && l.result === 'won')) unlock('tierce');
        if (bet.legs.some((l) => l.news && l.result === 'won')) state.stats.newsWins = (state.stats.newsWins || 0) + 1;
        state.stats.tokensEarned = (state.stats.tokensEarned || 0) + Math.max(0, bet.payout - bet.stake);
      }
    }
    if (settled.length) {
      const done = state.bets.filter((b) => b.status === 'won' || b.status === 'lost').sort((a, b) => b.settledAt - a.settledAt);
      let streak = 0; for (const b of done) { if (b.status === 'won') streak++; else break; }
      if (streak >= 5) unlock('streak');
      if (state.balance >= 5000) unlock('rich');
      track(); save();
    }
    return settled;
  }

  function claimWeekly(season, race) {
    get();
    const k = `${season.year}-${race.round}`;
    if (state.claimed[k]) return 0;
    state.claimed[k] = Date.now();
    state.balance += WEEKLY;
    if (Object.keys(state.claimed).filter((k) => k[0] !== 'S').length >= 5) unlock('loyal');
    track(); save();
    return WEEKLY;
  }
  const SEASON_BONUS = 500;
  function claimSeason(season) {
    get();
    const k = 'S' + season.year;
    if (state.claimed[k]) return 0;
    state.claimed[k] = Date.now();
    state.balance += SEASON_BONUS;
    track(); save();
    return SEASON_BONUS;
  }
  const canClaimSeason = (season) => !get().claimed['S' + season.year];
  function canClaim(season, race) { return race && !get().claimed[`${season.year}-${race.round}`]; }
  function rescue(season, race) {
    get();
    const k = `${season.year}-${race ? race.round : 0}`;
    if (state.balance >= 10 || state.rescues[k]) return 0;
    state.rescues[k] = Date.now();
    state.balance += RESCUE;
    track(); save();
    return RESCUE;
  }
  function canRescue(season, race) { const s = get(); return s.balance < 10 && !s.rescues[`${season.year}-${race ? race.round : 0}`]; }

  function stats() {
    const s = get();
    const done = s.bets.filter((b) => b.status === 'won' || b.status === 'lost');
    const won = done.filter((b) => b.status === 'won');
    const staked = done.reduce((a, b) => a + b.stake, 0);
    const returned = won.reduce((a, b) => a + b.payout, 0);
    const open = s.bets.filter((b) => b.status === 'open');
    return {
      total: s.bets.length, done: done.length, won: won.length, rate: done.length ? won.length / done.length : 0,
      staked, profit: returned - staked, roi: staked ? (returned - staked) / staked : 0,
      bestOdds: won.reduce((m, b) => Math.max(m, b.effOdds || b.odds), 0), biggest: won.reduce((m, b) => Math.max(m, b.payout - b.stake), 0),
      openStake: open.reduce((a, b) => a + b.stake, 0), open: open.length,
    };
  }
  /* ---------- Mode manager ---------- */
  /* Deux parties indépendantes : le F1 Manager classique (state.manager) et la Carrière (state.career),
     avec chacune son écurie, sa R&D, son garage, ses PitCoins et son quota de courses.
     Le mode actif est choisi par la page (#/manager ou #/carriere). */
  let mode = 'base';
  const blankCal = () => ({ season: 1, gp: 0, run: 0, pts: {}, names: {}, gps: [], champs: [], pop: 40, form: 0, mediaGp: -1, media: [], quali: null, duel: { q: [0, 0], r: [0, 0] }, news: [], newsSeen: 0 });
  const blankCareer = () => ({ ...blankManager(), cal: blankCal() });
  function career() {
    const s = get(); if (!s.career) { s.career = normMgr(blankCareer()); }
    if (!s.career.cal) s.career.cal = blankCal();
    const c = s.career.cal, b = blankCal(); for (const k in b) if (c[k] === undefined) c[k] = b[k];
    return s.career;
  }
  /* Mercato de Carrière : écurie, pilote et coéquipier ne changent qu'avant la première course de la saison,
     ou une fois la saison terminée. */
  function careerOpen() { const c = career().cal; return !!c.over || (c.gp === 0 && c.run === 0 && !c.gps.some((g) => g.season === c.season)); }
  function mercato() { if (mode === 'career' && !careerOpen()) throw new Error('Mercato fermé : écurie, pilote et coéquipier ne changent pas en pleine saison. Rendez-vous à la fin de la saison.'); }
  // point presse : popularité (cumulée) et forme du pilote pour ce Grand Prix
  function careerMedia(answers) {
    const c = career().cal, pop = answers.reduce((a, x) => a + (x.pop || 0), 0), form = answers.reduce((a, x) => a + (x.form || 0), 0);
    c.pop = Math.max(0, Math.min(100, (c.pop || 40) + pop)); c.form = Math.max(-3, Math.min(3, form)); c.mediaGp = c.gp;
    c.media.unshift({ answers:answers.map(a=>({q:a.q,t:a.t})), season: c.season, gp: c.gp, pop, form }); if (c.media.length > 30) c.media.pop();
    addPassXp(F1.manager ? F1.manager.PASS_XP_CAREER_ACT : 0);
    save(); return { pop, form, total: c.pop };
  }
  // qualifications : grille de la prochaine course, et duel en qualifs face au coéquipier
  function careerSetQuali(q) {
    const c = career().cal; c.quali = { ...q, key: `${c.season}-${c.gp}-${c.run}` };
    if (q.matePos) { if (q.myPos < q.matePos) c.duel.q[0]++; else c.duel.q[1]++; }
    addPassXp(F1.manager ? F1.manager.PASS_XP_CAREER_ACT : 0);
    save(); return c.quali;
  }
  // actualités fictives de la Carrière (les 80 plus récentes)
  function careerNewsAdd(a) { const c = career().cal; c.news.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), ...a }); if (c.news.length > 80) c.news.length = 80; save(); }
  const careerQualiFor = () => { const c = career().cal; return c.quali && c.quali.key === `${c.season}-${c.gp}-${c.run}` ? c.quali : null; };
  const setMode = (m) => { mode = m === 'career' ? 'career' : 'base'; };
  const getMode = () => mode;
  const mgr = () => (mode === 'career' ? career() : get().manager);
  const RUNS_PER_GP = 3;
  /* Carrière : chaque Grand Prix se court 3 fois, chaque course rapporte les points F1 (top 10) à tous les pilotes classés,
     puis on passe au Grand Prix suivant. Après le dernier, la saison est bouclée : titre, et une nouvelle saison
     commence avec la même écurie et le même développement. */
  function careerAfterRace(r, nGP) {
    const m = career(), c = m.cal, P = (F1.manager && F1.manager.F1_POINTS) || [];
    (r.cls || []).forEach((x) => { const id = x.id; if (!x.out) c.pts[id] = (c.pts[id] || 0) + (P[x.pos - 1] || 0); else c.pts[id] = c.pts[id] || 0; c.names[id] = { n: x.n, t: x.t }; });
    let gpRec = c.gps.find((g) => g.season === c.season && g.gp === c.gp);
    if (!gpRec) { gpRec = { season: c.season, gp: c.gp, name: r.gp, res: [] }; c.gps.push(gpRec); if (c.gps.length > 80) c.gps.shift(); }
    gpRec.res.push({ pos: r.pos, dnf: !!r.dnf, pts: r.dnf ? 0 : P[r.pos - 1] || 0, q: c.quali ? c.quali.myPos : null, mate: r.mate ? (r.mate.dnf ? 'AB' : r.mate.pos) : null });
    if (r.mate) { const mine = r.dnf ? 99 : r.pos, his = r.mate.dnf ? 99 : r.mate.pos; if (mine !== his) { if (mine < his) c.duel.r[0]++; else c.duel.r[1]++; } }
    F1.activity?.careerResult(m,r);
    c.quali = null;
    c.run++;
    let ev = null;
    if (c.run >= RUNS_PER_GP) {
      ev = { gpDone: gpRec };
      c.run = 0; c.gp++;
      if (c.gp >= nGP) { ev.seasonDone = careerStandings().slice(0, 3); ev.myPos = careerStandings().findIndex((x) => x.id === 'me') + 1; c.over = { season: c.season, top: ev.seasonDone, myPos: ev.myPos, pts: c.pts.me || 0 }; }
    }
    c.lastEv = ev;
    return ev;
  }
  function careerStandings() { const c = career().cal; return Object.keys(c.pts).map((id) => ({ id, pts: c.pts[id], ...(c.names[id] || {}) })).sort((a, b) => b.pts - a.pts); }
  // nouvelle saison de Carrière : on garde l'écurie, les pilotes et le développement, le championnat repart à zéro
  function careerNewSeason() {
    const m = career(), c = m.cal;
    if (c.over) { c.champs.unshift(c.over); if (c.champs.length > 20) c.champs.pop(); }
    delete c.deal; delete c.promise;
    c.season++; c.gp = 0; c.run = 0; c.pts = {}; c.names = {}; c.over = null; c.lastEv = null; c.form = 0; c.mediaGp = -1; c.quali = null; c.duel = { q: [0, 0], r: [0, 0] };
    save();
  }
  function careerReset() { get().career = normMgr(blankCareer()); save(); }
  function addPC(n, reason) {
    const m = mgr();
    m.pc = Math.round((m.pc + n) * 100) / 100;
    m.log.unshift({ t: Date.now(), n, reason }); if (m.log.length > 40) m.log.pop();
  }
  function spendPC(n, reason) {
    if (mgr().pc + 1e-9 < n) throw new Error('PitCoins insuffisants');
    addPC(-n, reason);
  }
  function transfer(m, role, before, after, cost) {
    (m.transfers ??= []).unshift({ t:Date.now(), role, from:before?.name, to:after?.name, cost, season:m.cal?.season });
    if(m.transfers.length>120)m.transfers.pop();
  }
  function buyDriver(d, resale) {
    const m = mgr();
    mercato();
    if (m.driver && m.driver.id === d.id) throw new Error('Ce pilote est déjà dans votre écurie');
    if (m.mate && m.mate.id === d.id) throw new Error('Ce pilote est votre coéquipier : libérez-le d\'abord dans l\'onglet Transferts');
    const net = d.price - (resale || 0);
    if (m.pc + 1e-9 < net) throw new Error(`Il vous manque ${Math.ceil(net - m.pc)} PitCoins`);
    if (resale) addPC(resale, `Transfert : vente de ${m.driver.name}`);
    spendPC(d.price, `Recrutement : ${d.name}`);
    transfer(m,'Titulaire',m.driver,d,net);
    m.driver = { id: d.id, name: d.name, price: d.price, at: Date.now() };
    if (m.chassis) unlock('mgr_team');
    save();
  }
  // Coéquipier : recrutement, transfert (remplacement avec revente) ou libération
  // un seul changement de coéquipier (recrutement, transfert ou libération) par jour
  const mateLocked = () => mgr().mateDay === dayKey();
  function buyMate(d, price, resale) {
    const m = mgr();
    mercato();
    if (mode !== 'career' && mateLocked()) throw new Error('Un seul changement de coéquipier par jour : revenez demain');
    if (m.driver && m.driver.id === d.id) throw new Error('Ce pilote est déjà votre pilote titulaire');
    if (m.mate && m.mate.id === d.id) throw new Error('Ce pilote est déjà votre coéquipier');
    const net = price - (resale || 0);
    if (m.pc + 1e-9 < net) throw new Error(`Il vous manque ${Math.ceil(net - m.pc)} PitCoins`);
    if (resale) addPC(resale, `Transfert : départ de ${m.mate.name}`);
    spendPC(price, `Recrutement du coéquipier : ${d.name}`);
    transfer(m,'Coéquipier',m.mate,d,net);
    m.mate = { id: d.id, name: d.name, price, at: Date.now() };
    m.mateDay = dayKey();
    unlock('mate1');
    save();
  }
  function releaseMate(resale) {
    const m = mgr(); if (!m.mate) return 0;
    mercato();
    if (mode !== 'career' && mateLocked()) throw new Error('Un seul changement de coéquipier par jour : revenez demain');
    const name = m.mate.name;
    m.mateDay = dayKey();
    if (resale) addPC(resale, `Transfert : départ de ${name}`);
    transfer(m,'Coéquipier',m.mate,null,-(resale||0));
    m.mate = null; save();
    return resale || 0;
  }
  function buyChassis(c, resale) {
    const m = mgr();
    mercato();
    if (m.chassis && m.chassis.id === c.id) throw new Error('Vous possédez déjà ce châssis');
    { const MG = F1.manager, req = MG.teamLeagueReq(c.id); if (!m.cal && req > MG.LEAGUES.indexOf(MG.leagueFor(m))) throw new Error(`${c.name} ne s'ouvre qu'à partir de la ligue ${MG.LEAGUES[req].name}`); }
    const net = c.price - (resale || 0);
    if (m.pc + 1e-9 < net) throw new Error(`Il vous manque ${Math.ceil(net - m.pc)} PitCoins`);
    if (resale) addPC(resale, `Revente du châssis ${m.chassis.name}`);
    spendPC(c.price, `Achat du châssis ${c.name}`);
    transfer(m,'Écurie',m.chassis,c,net);
    if(m.cal)delete m.cal.deal;
    m.chassis = { id: c.id, name: c.name, price: c.price, at: Date.now() };
    // la R&D suit le manager à 50 % : chaque pièce garde la moitié de ses niveaux (arrondi inférieur)
    const half = {}; for (const k in m.parts) { const l = Math.floor(m.parts[k] / 2); if (l > 0) half[k] = l; }
    m.parts = half; m.ups = { speed: Math.floor((m.ups.speed || 0) / 2), df: Math.floor((m.ups.df || 0) / 2), rel: Math.floor((m.ups.rel || 0) / 2) };
    m.rdSpent = Math.round((m.rdSpent || 0) / 2); m.setup = 0;
    if (m.driver) unlock('mgr_team');
    save();
  }
  function upgrade(stat, cost) {
    const m = mgr();
    if (!m.chassis) throw new Error('Achetez d\'abord un châssis');
    spendPC(cost, `R&D : ${stat}`);
    m.ups[stat] = (m.ups[stat] || 0) + 1; m.rdSpent += cost;
    if (m.ups[stat] >= 5) unlock('mgr_rd');
    save();
  }
  // Statistiques du jour (objectifs)
  function daily() {
    const m = mgr();
    if (!m.daily || m.daily.key !== dayKey()) m.daily = { key: dayKey(), races: 0, top5: 0, podium: 0, win: 0, gainMax: 0, finish: 0, rd: 0, tunnelOk: 0, fastest: 0, claimed: {} };
    return m.daily;
  }
  function objectives() {
    const d = daily();
    return F1.manager.dailyObjectives(d.key).map((o) => ({ ...o, val: Math.min(o.goal, d[o.k] || 0), done: (d[o.k] || 0) >= o.goal, claimed: !!d.claimed[o.id] }));
  }
  function claimObjective(id, mult = 1) {
    const o = objectives().find((x) => x.id === id);
    if (!o || !o.done || o.claimed) throw new Error('Objectif non disponible');
    const pc = Math.round(o.pc * Math.min(1.5, mult));
    daily().claimed[id] = Date.now();
    addPC(pc, `Objectif : ${o.txt}`);
    addPassXp(F1.manager ? F1.manager.PASS_XP_OBJ : 0);
    if (objectives().every((x) => x.claimed)) unlock('mgr_obj');
    save();
    return pc;
  }
  // Recherche : chaque pièce progresse de Mk I à Mk V. mode 'tunnel' = pari soufflerie (moitié prix, réussite incertaine).
  // Toute pièce est fabriquée en soufflerie (heure de fin enregistrée), même en développement sûr au plein tarif,
  // puis il faut l'installer : c'est à ce moment que le pari soufflerie est tranché.
  const tunnel = () => { const m = mgr(); if (!m.tunnel) m.tunnel = { slots: 1, jobs: [] }; return m.tunnel; };
  const jobOf = (pid) => tunnel().jobs.find((j) => j.pid === pid) || null;
  function applyResearch(part, level, tunnelMode, ok) {
    const m = mgr(), MG = F1.manager, d = daily();
    if (ok) {
      m.parts[part.id] = level; m.fails[part.id] = 0; d.rd++;
      if (tunnelMode) { d.tunnelOk++; unlock('mgr_tunnel'); }
      if (Object.keys(m.parts).length >= 5) unlock('mgr_rd');
      if (level >= MG.MAX_LV) unlock('mgr_mk5');
      if (MG.branchPackage(part.cat, part.br, m.parts).minL >= 1) unlock('mgr_pkg');
    } else m.fails[part.id] = (m.fails[part.id] || 0) + 1;
  }
  function research(part, mode = 'safe') {
    const m = mgr(), MG = F1.manager;
    if (!m.chassis) throw new Error('Achetez d\'abord un châssis');
    const lv = MG.partLevel(m.parts, part.id);
    if (lv >= MG.MAX_LV) throw new Error('Pièce déjà au niveau maximal');
    if (!lv && MG.partState(part, m.parts) !== 'available') throw new Error('Développez d\'abord la pièce précédente de cette branche');
    if (jobOf(part.id)) throw new Error('Cette pièce est déjà en soufflerie');
    const ms = MG.rdBuildMs(lv + 1, part.id), T = tunnel();
    if (ms > 0 && T.jobs.length >= T.slots) throw new Error('La soufflerie est occupée : installez ou terminez la pièce en cours');
    const tb = MG.teamBonus(m);
    const full = Math.round(MG.levelCost(part, lv + 1) * (1 - tb.rd));
    const tunnelMode = mode === 'tunnel';
    const wait = tunnelMode ? betWait() : 0;
    if (wait > 0) throw new Error(`Pari soufflerie déjà tenté récemment : prochain pari possible dans ${Math.ceil(wait / 60e3)} min`);
    const cost = tunnelMode ? Math.round(full / 2) : full;
    const chance = tunnelMode ? Math.min(0.95, MG.tunnelChance(m.fails[part.id] || 0) + tb.tunnel) : 1;
    spendPC(cost, `R&D${tunnelMode ? ' (soufflerie)' : ''} : ${part.name} ${MG.LV_NAME[lv + 1]}`);
    if (tunnelMode) m.betAt = Date.now();
    m.rdSpent += cost;
    if (ms > 0) {
      const now = Date.now(), job = { pid: part.id, lv: lv + 1, mode: tunnelMode ? 'tunnel' : 'safe', chance, cost, start: now, end: now + ms };
      T.jobs.push(job); save();
      return { queued: true, job, cost };
    }
    const ok = Math.random() < chance;
    applyResearch(part, lv + 1, tunnelMode, ok);
    save();
    return { ok, level: m.parts[part.id] || 0, chance, cost };
  }
  // Fabrication terminée : la pièce est installée (ou rejetée si le pari soufflerie échoue)
  // temps restant avant le prochain pari soufflerie (0 = disponible)
  function betWait() { const m = mgr(); return m.betAt ? Math.max(0, m.betAt + F1.manager.TUNNEL_BET_CD - Date.now()) : 0; }
  function installPart(pid) {
    const m = mgr(), MG = F1.manager, T = tunnel(), j = jobOf(pid);
    if (!j) throw new Error('Aucune pièce en fabrication');
    if (j.end > Date.now()) throw new Error('La pièce n\'est pas encore prête');
    const part = MG.RD_BY_ID.get(pid);
    T.jobs = T.jobs.filter((x) => x !== j);
    const ok = Math.random() < j.chance;
    if (part) applyResearch(part, j.lv, j.mode === 'tunnel', ok);
    save();
    return { ok, level: m.parts[pid] || 0, chance: j.chance, cost: j.cost, mode: j.mode };
  }
  // Terminer immédiatement une fabrication en payant des jetons
  function rushJob(pid) {
    const j = jobOf(pid); if (!j) throw new Error('Aucune pièce en fabrication');
    const left = j.end - Date.now(); if (left <= 0) return 0;
    const cost = F1.manager.rushCost(left);
    if (state.balance + 1e-9 < cost) throw new Error(`Il faut ${cost} jetons pour terminer tout de suite`);
    state.balance = Math.round((state.balance - cost) * 100) / 100; track();
    j.end = Date.now(); save();
    return cost;
  }
  function unlockSlot2() {
    const T = tunnel(); if (T.slots >= 2) throw new Error('Deuxième emplacement déjà débloqué');
    spendPC(F1.manager.TUNNEL_SLOT2_PC, 'Soufflerie : deuxième emplacement de fabrication');
    T.slots = 2; save();
  }

  /* ---------- Pass de saison ---------- */
  const pass = () => { const m = get().manager; if (!m.pass) m.pass = blankPass(); return m.pass; };
  // crédite un coffre : PitCoins F1 Manager, PitCoins Carrière ou jetons de paris
  function creditChest(cur, n, reason) {
    if (cur === 'jt') { state.balance = Math.round((state.balance + n) * 100) / 100; track(); return; }
    const m = cur === 'cpc' ? career() : get().manager;
    m.pc = Math.round((m.pc + n) * 100) / 100; m.log.unshift({ t: Date.now(), n, reason }); if (m.log.length > 40) m.log.pop();
  }
  /* Le Pass suit le calendrier réel : cur = { id, name, circuitId, end, skins } (Grand Prix en cours).
     Quand le Grand Prix change, le Pass est clos : les paliers atteints mais pas réclamés sont crédités, puis le nouveau Pass démarre. */
  // récompense unique : une même clé n'est créditée qu'une fois (cur : 'pc', 'cpc' ou 'jt')
  function grantOnce(key, cur, n, reason) {
    const s = get(); s.grants = s.grants || {}; if (s.grants[key]) return false;
    s.grants[key] = Date.now(); creditChest(cur, n, reason); save(); return true;
  }
  function passSync(cur) {
    if (!cur || !F1.manager) return null;
    const p = pass();
    // Pass du premier GP commencé avant l'hiver : il devient l'étape en cours, sans perdre l'XP déjà gagnée
    if (cur.replaces && p.gp === cur.replaces && F1.manager.passTier(p.xp) < F1.manager.PASS_TIERS) { p.gp = cur.id; p.circuitId = cur.circuitId; }
    if (p.gp === cur.id) { p.end = cur.end; p.name = cur.name; p.skins = p.skins || cur.skins; return null; }
    const got = closePass(p);
    const done = [...(p.done || [])];
    if (p.gp) done.push({ gp: p.gp, name: p.name, tier: F1.manager.passTier(p.xp), at: Date.now() });
    else if (p.season && p.xp) done.push({ name: `Pass de saison ${p.season}`, at: Date.now() });
    get().manager.pass = { gp: cur.id, name: cur.name, circuitId: cur.circuitId, end: cur.end, skins: cur.skins || [], xp: 0, claimed: {}, got: {}, tokens: p.tokens || 0, liveries: p.liveries || [], skin: p.skin || null, done: done.slice(-40) };
    save();
    return got && (got.n || got.liveries.length) ? { ...got, from: p.gp ? p.name : 'Pass de saison' } : null;
  }
  // clôture : tout ce qui a été atteint est crédité
  function closePass(p) {
    const MG = F1.manager, out = { n: 0, pc: 0, cpc: 0, jt: 0, tokens: 0, liveries: [] };
    if (p.gp) {
      const t = MG.passTier(p.xp);
      for (let i = 1; i <= t; i++) if (!p.claimed[i]) { const r = claimTier(p, i); out.n++; if (r.kind === 'chest') out[r.cur] += r.amount; else if (r.kind === 'token') out.tokens++; else out.liveries.push(r.id); }
    } else if (p.xp) {
      // ancien Pass de saison mensuel (24 paliers) : paliers atteints non réclamés
      const oldCost = (k) => 250 + 19 * (k - 1); let cum = 0;
      for (let i = 1; i <= 24; i++) { cum += oldCost(i); if (cum > p.xp) break; if (p.claimed && p.claimed[i]) continue; out.n++;
        const liv = { 8: 'carbon', 16: 'neon', 24: 'gold' }[i];
        if (liv) { if (!p.liveries.includes(liv)) p.liveries.push(liv); out.liveries.push(liv); }
        else if (i % 6 === 0) { p.tokens = (p.tokens || 0) + 1; out.tokens++; }
        else { creditChest('pc', 30, `Pass de saison ${p.season} : palier ${i} crédité`); out.pc += 30; } }
    }
    return out;
  }
  function claimTier(p, tier) {
    const MG = F1.manager, r = MG.passReward(tier, p);
    if (r.kind === 'chest') {
      r.amount = r.min + Math.round(Math.random() * (r.max - r.min));
      if (!p.got) p.got = {};
      p.got[tier] = { cur: r.cur, n: r.amount };
      creditChest(r.cur, r.amount, `Pass ${p.name || 'Pitwall'} : ${r.name} (palier ${tier})`);
    } else if (r.kind === 'token') p.tokens = (p.tokens || 0) + 1;
    else if (r.kind === 'livery' && !p.liveries.includes(r.id)) p.liveries.push(r.id);
    p.claimed[tier] = Date.now();
    return r;
  }
  const passReady = () => { const p = pass(); if (!p.gp || !F1.manager) return 0; const t = F1.manager.passTier(p.xp); let n = 0; for (let i = 1; i <= t; i++) if (!p.claimed[i]) n++; return n; };
  function addPassXp(n) { const MG = F1.manager; if (!MG) return 0; const p = pass(); if (!p.gp) return 0; p.xp = Math.min(MG.PASS_XP_MAX, (p.xp || 0) + n); return n; }
  function claimPass(tier) {
    const MG = F1.manager, p = pass();
    tier = +tier;
    if (!(tier >= 1 && tier <= MG.PASS_TIERS)) throw new Error('Palier inconnu');
    if (MG.passTier(p.xp) < tier) throw new Error('Palier pas encore atteint');
    if (p.claimed[tier]) throw new Error('Récompense déjà réclamée');
    const r = claimTier(p, tier);
    save();
    return r;
  }
  const passComplete = () => { const p = pass(); return Array.from({ length: F1.manager.PASS_TIERS }, (_, i) => i + 1).every((t) => p.claimed[t]); };
  // le Pass suivant ouvre le mois d'après : on ne peut pas enchaîner les saisons
  const passNextOpen = () => passComplete() && pass().month !== curMonth();
  function nextSeason() {
    if (!passComplete()) throw new Error('Réclamez d\'abord les 24 paliers');
    if (pass().month === curMonth()) throw new Error('Le prochain Pass ouvre le mois prochain');
    const m = mgr(), p = pass();
    m.pass = blankPass(p.season + 1, [...(p.done || []), { season: p.season, at: Date.now() }], p.liveries, p.tokens, p.skin);
    save();
    return m.pass;
  }
  // Numéro de course du joueur (1 à 99), libre s'il n'est pas déjà porté par un autre pilote de la grille
  function setNumber(n) {
    const m = mgr(), c = F1.num ? F1.num.clean(n) : String(n);
    if (!c || +c < 1 || +c > 99) throw new Error('Choisissez un numéro entre 1 et 99');
    const who = F1.num && F1.num.takenBy(c);
    if (who && !(m.driver && m.driver.id === who)) throw new Error('Ce numéro est déjà porté par un pilote de la grille');
    m.number = String(+c); save();
    return m.number;
  }
  /* Fin de saison mensuelle (appelée à l'ouverture du F1 Manager) : prime selon la ligue de fin de mois,
     LP ramenés à 60 %, résumé à afficher une fois. Renvoie le résumé s'il y a eu un changement de mois. */
  function seasonRoll() {
    if (mode === 'career') return null;
    const m = mgr(), MG = F1.manager; if (!MG) return null;
    if (!m.mseason) m.mseason = { key: curMonth(), peak: m.lp || 0 };
    if (m.mseason.key === curMonth()) return null;
    const L = MG.leagueFor(m), li = MG.LEAGUES.indexOf(L), prize = MG.SEASON_PRIZE[li] || 0;
    // jusqu'à l'Or, on ne redescend jamais de ligue ; dès le Platine, les LP repartent à 60 % (on peut redescendre)
    const lpAfter = li <= 2 ? Math.max(L.min, Math.round(m.lp * MG.SEASON_KEEP)) : Math.round(m.lp * MG.SEASON_KEEP);
    const rec = { key: m.mseason.key, lp: m.lp, peak: Math.max(m.mseason.peak || 0, m.lp), league: L.id, prize, lpAfter, races: (m.stats && m.stats.races) || 0, t: Date.now() };
    if (prize) addPC(prize, `Fin de saison ${m.mseason.key} : ligue ${L.name}`);
    m.lp = lpAfter;
    m.seasons.unshift(rec); if (m.seasons.length > 24) m.seasons.pop();
    m.mseason = { key: curMonth(), peak: m.lp };
    m.seasonNews = rec;
    save();
    return rec;
  }
  // XP du Pass une seule fois par clé (ex. grille complète d'un GP, bonnes réponses corrigées)
  function passXpOnce(key, n) { const p = pass(), m = get().manager; if (!p.gp) return 0; m.xpOnce = m.xpOnce || {}; if (m.xpOnce[key]) return 0; m.xpOnce[key] = Date.now(); const ks = Object.keys(m.xpOnce); if (ks.length > 300) delete m.xpOnce[ks[0]]; addPassXp(n); save(); return n; }
  function setSkin(id) {
    const p = pass();
    if (id && !p.liveries.includes(id)) throw new Error('Livrée pas encore débloquée');
    p.skin = id || null; save();
  }

  // Personnel : recruter un membre du muret des stands (l'ancien titulaire est repris à 50 %)
  function hireStaff(role, id) {
    const m = mgr(), MG = F1.manager;
    const x = MG.STAFF[role].find((c) => c.id === id);
    if (!x) throw new Error('Candidat inconnu');
    const cur = MG.staffOf(m, role);
    if (cur && cur.id === id) throw new Error('Déjà en poste');
    const refund = cur ? Math.round(cur.price * 0.5) : 0;
    if (m.pc + refund + 1e-9 < x.price) throw new Error(`Il vous manque ${Math.ceil(x.price - refund - m.pc)} PitCoins`);
    if (refund) addPC(refund, `Départ de ${cur.name}`);
    spendPC(x.price, `Recrutement : ${x.name}`);
    m.staff[role] = id;
    if (MG.STAFF_ROLES.every((r) => m.staff[r.id])) unlock('mgr_staff');
    save();
    return x;
  }

  // Bureau aéro : recruter un ingénieur (un par élément), puis le former étoile par étoile
  function hireAero(slot, c) {
    const m = mgr(), MG = F1.manager, x = MG.AERO_ENG[slot] && MG.AERO_ENG[slot][+c];
    if (!x) throw new Error('Candidat inconnu');
    m.aeroEng = m.aeroEng || {};
    if (m.aeroEng[slot]) throw new Error('Poste déjà occupé : formez votre ingénieur');
    spendPC(x.price, `Bureau aéro : ${x.name}`);
    m.aeroEng[slot] = { c: +c, t: x.tier }; save(); return x;
  }
  function trainAero(slot) {
    const m = mgr(), MG = F1.manager, e = m.aeroEng && m.aeroEng[slot];
    if (!e) throw new Error('Aucun ingénieur à ce poste');
    if (e.t >= 5) throw new Error('Déjà au niveau maximal');
    spendPC(MG.aeroTrainCost(e.t), `Bureau aéro : formation ${MG.AERO_ENG[slot][e.c].name}`);
    e.t++; save(); return e.t;
  }
  // réglages gardés par circuit (valeurs 0 à 1) et expérience : nombre de courses disputées sur chaque circuit
  const aeroVals = (cid) => { const v = mgr().aeroSet && mgr().aeroSet[cid]; return Array.isArray(v) && v.length === 5 ? v.slice() : [0.5, 0.5, 0.5, 0.5, 0.5]; };
  function setAero(cid, vals) { const m = mgr(); m.aeroSet = m.aeroSet || {}; m.aeroSet[cid] = vals.map((v) => Math.round(Math.max(0, Math.min(1, +v)) * 100) / 100); save(); }
  const circXp = (cid) => ((mgr().circXp || {})[cid] || 0);
  function addCircXp(cid) { if (!cid) return; const m = mgr(); m.circXp = m.circXp || {}; m.circXp[cid] = (m.circXp[cid] || 0) + 1; save(); }
  // Boutique Légende : achat d'une livrée pays avec les PitCoins du F1 Manager (sauvegarde classique uniquement)
  function buyPrestige(id) {
    const m = get().manager, MG = F1.manager, p = pass();
    if (MG.leagueFor(m).id !== 'legende') throw new Error('Réservé à la ligue Légende');
    if (!F1.visuals || !F1.visuals.skinInfo || !F1.visuals.skinInfo(id)) throw new Error('Livrée inconnue');
    if (p.liveries.includes(id)) throw new Error('Livrée déjà dans votre garage');
    const cost = MG.prestigePrice(id);
    if (m.pc < cost) throw new Error(`Il vous manque ${Math.ceil(cost - m.pc)} PitCoins`);
    m.pc = Math.round((m.pc - cost) * 100) / 100; m.log.unshift({ t: Date.now(), n: -cost, reason: `Boutique Légende : livrée ${F1.visuals.skinInfo(id).name}` }); if (m.log.length > 40) m.log.pop();
    p.liveries.push(id); save(); return cost;
  }
  // Garage : améliorer un équipement d'un niveau
  function upgradeGarage(id) {
    const m = mgr(), MG = F1.manager;
    const g = MG.GARAGE_BY_ID.get(id);
    const l = MG.garageLevel(m, id);
    if (!g || l >= MG.MAX_LV) throw new Error('Équipement déjà au niveau maximal');
    spendPC(MG.garageCost(g, l + 1), `Garage : ${g.name} niv. ${l + 1}`);
    m.garage[id] = l + 1;
    if (Object.values(m.garage).reduce((a, v) => a + v, 0) >= 25) unlock('mgr_garage');
    save();
    return l + 1;
  }
  // réglage aéro : un par épreuve (course classique / Carrière = setup, GP Hebdomadaire = wkSetup)
  function setSetup(v, kind) { const m = mgr(); if (kind === 'weekly') m.wkSetup = v; else m.setup = v; save(); }
  const dayKey = () => new Date().toLocaleDateString('fr-CA');
  /* Courses du manager : 3 gratuites par fenêtre de 5 heures (plus les bonus du garage et du personnel).
     Au-delà, des courses supplémentaires se paient en jetons (la monnaie des paris) : 100, puis 150, 200…
     Le tarif repart à 100 à chaque nouvelle fenêtre. */
  const WINDOW_MS = () => ((F1.manager && F1.manager.REFILL_H) || 5) * 3600e3;
  const windowKey = () => Math.floor(Date.now() / WINDOW_MS());
  // recharge exceptionnelle des courses gratuites : changer l'identifiant pour en offrir une nouvelle (une fois par sauvegarde)
  const BONUS_REFILL = '2026-11-28';
  const win = () => { const m = mgr(); if (m.day.key !== windowKey()) m.day = { key: windowKey(), n: 0, paid: 0 };
    if (m.refill !== BONUS_REFILL) { m.refill = BONUS_REFILL; m.day.n = 0; m.day.paid = 0; } return m.day; };
  function racesPerDay() { return (F1.manager ? F1.manager.RACES_PER_DAY + F1.manager.teamBonus(mgr()).races : 3); }
  function racesLeft() { return Math.max(0, racesPerDay() - win().n); }
  function extraCost() { return 100 + 50 * (win().paid || 0); }
  function refillIn() { return (windowKey() + 1) * WINDOW_MS() - Date.now(); }
  function canPayExtra() { return state.balance >= extraCost(); }
  function setTyre(t) { mgr().next.tyre = t; save(); }
  function setPlan(stops, of) { mgr().next.plan = { of: of || 20, stops: stops.slice(0, 2) }; save(); }
  // Une course lancée est décomptée tout de suite : on ne peut pas l'annuler en fermant la fenêtre
  function consumeRace() {
    const d = win();
    if (d.n < racesPerDay()) { d.n++; save(); return { paid: 0 }; }
    // course supplémentaire, payée en jetons
    const cost = extraCost();
    if (state.balance < cost) throw new Error(`Il faut ${cost} jetons pour une course supplémentaire`);
    state.balance -= cost; track();
    d.paid = (d.paid || 0) + 1; save();
    return { paid: cost };
  }
  function buyLicence() {
    const m = mgr(), due = F1.manager.licenceDue(m);
    if (!due) throw new Error('Aucune licence à payer : atteignez d\'abord les LP de la ligue suivante');
    if (m.pc < due.cost) throw new Error(`Il vous manque ${Math.ceil(due.cost - m.pc)} PitCoins pour la licence ${due.league.name}`);
    addPC(-due.cost, `Licence ${due.league.name}`);
    m.lic = due.index; save();
    return due;
  }
  function recordRace(r) {
    const m = mgr();
    m.next = { seed: (Math.random() * 4294967296) >>> 0, tyre: m.next.tyre, plan: m.next.plan };   // nouvelle météo pour la course suivante
    const before = m.lp;
    m.lp = Math.max(0, m.lp + r.lp);
    // licence pas encore payée : les LP restent bloqués au seuil de la ligue suivante (ni au-dessus, ni en dessous)
    { const due = F1.manager.LEAGUES[F1.manager.licOf(m) + 1]; if (due && before >= due.min) m.lp = Math.max(m.lp, due.min); if (due && m.lp > due.min) { r.lpLost = m.lp - due.min; m.lp = due.min; } }
    m.best = Math.max(m.best, m.lp);
    addPC(r.pc, `Course : P${r.pos}${r.dnf ? ' (abandon)' : ''}`);
    m.races.unshift({ ...r, t: Date.now(), lpBefore: before, lpAfter: m.lp }); if (m.races.length > 30) m.races.pop();
    const d = daily();
    d.races++;
    if (!r.dnf) { d.finish++; if (r.pos <= 5) d.top5++; if (r.pos <= 3) d.podium++; if (r.pos === 1) d.win++; d.gainMax = Math.max(d.gainMax, (r.grid || r.pos) - r.pos); }
    if (r.fastest) d.fastest++;
    // expérience du pilote : courses disputées avec l'écurie et XP (selon l'âge) si la course est terminée
    if (m.driver && F1.manager) {
      const x = m.drvXp[m.driver.id] || (m.drvXp[m.driver.id] = { xp: 0, races: 0 });
      const gain = F1.manager.xpForRace(r.pos, r.dnf, F1.manager.ageOf(m.driver.id));
      const before = F1.manager.driverGrowth(m.driver.id, m.drvXp).pts;
      x.races++; x.xp += gain;
      const after = F1.manager.driverGrowth(m.driver.id, m.drvXp).pts;
      m.races[0].xp = gain; m.races[0].grew = Math.floor(after) > Math.floor(before);
    }
    m.races[0].sponsors = sponsorsAfterRace(r.pos, r.dnf);
    m.races[0].passXp = addPassXp(F1.manager ? F1.manager.PASS_XP_RACE : 0);
    // statistiques de carrière et prime du coéquipier
    const st = m.stats, P = (F1.manager && F1.manager.F1_POINTS) || [];
    st.races++; if (r.dnf) st.dnf++; else { if (r.pos === 1) st.wins++; if (r.pos <= 3) st.podiums++; st.best = Math.min(st.best, r.pos); st.points += P[r.pos - 1] || 0; }
    st.pcEarned = Math.round((st.pcEarned + Math.max(0, r.pc)) * 100) / 100;
    if (!r.dnf && r.maxEng != null && r.maxEng < 115) { st.coolRaces++; unlock('cool_race'); }
    if (r.mate) {
      m.races[0].mate = r.mate;
      if (r.mate.pc) { addPC(r.mate.pc, `Coéquipier ${r.mate.name} : P${r.mate.pos}`); st.pcEarned += r.mate.pc; }
      if (r.mate.pos === 1 && !r.mate.dnf) st.mateWins++;
      if (r.mate.pos <= 3 && !r.mate.dnf) st.matePodiums++;
      if (!r.dnf && !r.mate.dnf && r.pos <= 2 && r.mate.pos <= 2) unlock('one_two');
    }
    if (m.pc >= 10000) unlock('pc10k');
    if (st.podiums >= 10) unlock('mgr_pod10');
    if (st.races >= 50) unlock('mgr_50');
    if (r.pos === 1 && !r.dnf) unlock('mgr_win');
    if (r.pos === 1 && !r.dnf && r.rain) unlock('mgr_rain');
    if (F1.manager && m.lp >= F1.manager.LEAGUES[2].min) unlock('mgr_or');
    if (m.mseason) m.mseason.peak = Math.max(m.mseason.peak || 0, m.lp);
    if (mode === 'career') m.races[0].career = careerAfterRace(r, r.nGP || 24);
    delete m.races[0].cls; delete m.races[0].nGP;
    save();
  }

  /* ---------- Sponsors ---------- */
  function signSponsor(id, slot) {
    const MG = F1.manager, m = mgr(), s = MG.SPONSOR_BY_ID.get(id);
    if (!s) throw new Error('Sponsor inconnu');
    if (!['main', 'sub'].includes(slot)) throw new Error('Emplacement inconnu');
    if (m.sponsors[slot]) throw new Error('Cet emplacement a déjà un sponsor');
    const other = m.sponsors[slot === 'main' ? 'sub' : 'main'];
    if (other && other.id === id) throw new Error('Ce sponsor est déjà sur votre voiture');
    const wait = sponsorCooldown(id);
    if (wait > 0) throw new Error(`${s.name} ne re-signe pas tout de suite : encore ${wait} course${wait > 1 ? 's' : ''} à disputer`);
    const L = MG.LEAGUES.findIndex((l) => l.id === MG.leagueFor(m).id);
    if (L < s.league) throw new Error(`Ce sponsor ne signe qu'à partir de la ligue ${MG.LEAGUES[s.league].name}`);
    const t = MG.sponsorTerms(s, slot);
    m.sponsors[slot] = { id, done: 0, hits: 0, t: Date.now() };
    addPC(t.sign, `Sponsor : prime de signature ${s.name}`);
    save();
    return t;
  }
  // Courses restant à disputer avant de pouvoir re-signer un sponsor (0 = disponible)
  function sponsorCooldown(id) {
    const m = mgr(), c = m.sponsors && m.sponsors.cool && m.sponsors.cool[id];
    if (c == null) return 0;
    return Math.max(0, F1.manager.SPONSOR_COOLDOWN - ((m.stats && m.stats.races) || 0) + c);
  }
  // Après chaque course : avancement des contrats, prime ou pénalité à l'échéance
  function sponsorsAfterRace(pos, dnf) {
    const MG = F1.manager, m = mgr(), out = [];
    if (!MG || !m.sponsors) return out;
    for (const slot of ['main', 'sub']) {
      const c = m.sponsors[slot]; if (!c) continue;
      const s = MG.SPONSOR_BY_ID.get(c.id), t = MG.sponsorTerms(s, slot);
      const hitNow = !dnf && pos <= s.goal.top;
      const r = MG.sponsorAfterRace(c, pos, dnf);
      const row = { slot, id: c.id, name: s.name, color: s.color, ink: s.ink, goal: MG.goalText(s.goal), hits: c.hits, count: s.goal.count, done: c.done, races: s.goal.races, hitNow, status: r.status, amount: 0 };
      if (r.status === 'win') { addPC(t.reward, `Sponsor ${s.name} : objectif atteint`); row.amount = t.reward; }
      // pénalité entière, même si le solde passe en négatif (les achats sont bloqués tant qu'il l'est)
      if (r.status === 'fail') { const pen = t.penalty; addPC(-pen, `Sponsor ${s.name} : objectif manqué (pénalité)`); row.amount = -pen; }
      if (r.status === 'win' || r.status === 'fail') { m.sponsors[slot] = null; if (!m.sponsors.cool) m.sponsors.cool = {}; m.sponsors.cool[c.id] = ((m.stats && m.stats.races) || 0) + 1; m.sponsors.log.unshift({ id: c.id, slot, status: r.status, amount: row.amount, t: Date.now() }); if (m.sponsors.log.length > 20) m.sponsors.log.pop(); }
      out.push(row);
    }
    return out;
  }
  /* ---------- Grand Prix Hebdomadaire ----------
     m.weeklyGP = { weekId, attemptsUsed, bestTime (ms, null = aucun chrono valide), bestPosition, bestConfig, rewardClaimed, firstPrime }
     m.weeklyPast = semaine précédente en attente de sa prime de classement ; m.trophies = trophées gagnés. */
  function weeklyGP(weekId) {
    const m = mgr();
    if (!m.weeklyGP || m.weeklyGP.weekId !== weekId) {
      if (m.weeklyGP && m.weeklyGP.bestTime != null && !m.weeklyGP.rewardClaimed) m.weeklyPast = { ...m.weeklyGP };
      m.weeklyGP = { weekId, attemptsUsed: 0, bestTime: null, bestPosition: null, bestConfig: null, rewardClaimed: false, firstPrime: false };
      save();
    }
    return m.weeklyGP;
  }
  // tentatives de la semaine : 2, plus une 3e si un jeton de tentative (Pass de saison) a été utilisé
  const weeklyMax = (w) => ((F1.manager && F1.manager.WEEKLY_ATTEMPTS) || 2) + (+w.bonus || 0); // chaque jeton utilisé ajoute une tentative (ancien format : true = 1)
  function useWeeklyAttempt(weekId, useToken) {
    const w = weeklyGP(weekId);
    if (w.attemptsUsed >= weeklyMax(w)) {
      const p = pass();
      if (!useToken || !(p.tokens > 0)) throw new Error('Plus de tentative cette semaine : rendez-vous lundi pour le prochain Grand Prix');
      p.tokens--; w.bonus = (+w.bonus || 0) + 1;
    }
    w.attemptsUsed++; save();
    return weeklyMax(w) - w.attemptsUsed;
  }
  // Fin d'une tentative : meilleur temps conservé, prime au premier chrono valide, petit bonus d'XP (aucun effet sur les sponsors ni la ligue)
  function recordWeekly(r) {
    const m = mgr(), w = weeklyGP(r.weekId);
    if (r.circuit) w.circuit = r.circuit;
    let prime = 0, xp = 0;
    const improved = r.timeMs != null && (w.bestTime == null || r.timeMs < w.bestTime);
    if (improved) { w.bestTime = r.timeMs; w.bestPosition = r.pos; w.bestConfig = { chassis: r.chassis, chassisId: r.chassisId, driver: r.driver }; }
    if (r.timeMs != null && !w.firstPrime) { w.firstPrime = true; prime = (F1.manager && F1.manager.WEEKLY_FIRST_PRIME) || 50; addPC(prime, 'Grand Prix Hebdomadaire : premier chrono de la semaine'); }
    if (m.driver && r.xp) { const x = m.drvXp[m.driver.id] || (m.drvXp[m.driver.id] = { xp: 0, races: 0 }); x.xp += r.xp; xp = r.xp; }
    const passXp = addPassXp(F1.manager ? F1.manager.PASS_XP_WEEKLY : 0);
    save();
    return { improved, prime, xp, passXp, best: w.bestTime, left: weeklyMax(w) - w.attemptsUsed };
  }
  // Prime de classement de la semaine passée (une seule fois) et trophée pour un top 10
  function claimWeeklyGP(rank, total) {
    const m = mgr(), w = m.weeklyPast;
    if (!w || w.rewardClaimed) return null;
    const prize = F1.manager.weeklyPrize(rank, total) || 60;
    w.rewardClaimed = true;
    addPC(prize, `Grand Prix Hebdomadaire ${w.weekId} : ${rank ? rank + (rank === 1 ? 'er' : 'e') : 'classé'}`);
    if (rank && rank <= 10) { if (!m.trophies) m.trophies = []; m.trophies.unshift({ week: w.weekId, rank, total, circuit: w.circuit || '', t: Date.now() }); if (m.trophies.length > 40) m.trophies.pop(); }
    m.weeklyPast = null;
    save();
    return { prize, rank, total };
  }
  function setName(n) { get().name = String(n).slice(0, 24); save(); }
  function exportCode() { return btoa(unescape(encodeURIComponent(JSON.stringify(get())))); }
  function importCode(code) {
    const o = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!o || o.v !== 1 || !Array.isArray(o.bets)) throw new Error('Code invalide');
    state = o; save();
  }
  function reset() { const n = get().name; state = blank(); state.name = n; save(); }
  const popUnlocked = () => unlocked.splice(0);

  F1.store = { grantOnce, buyPrestige, hireAero, trainAero, aeroVals, setAero, circXp, addCircXp, passSync, passReady, passXpOnce, buyLicence, careerNewsAdd, careerOpen, careerMedia, careerSetQuali, careerQualiFor, setMode, getMode, career, careerStandings, careerNewSeason, careerReset, RUNS_PER_GP, seasonRoll, passNextOpen, curMonth, betWait, mateLocked, setNumber, installPart, rushJob, unlockSlot2, jobOf, tunnel, pass, claimPass, passComplete, nextSeason, setSkin, weeklyMax, sponsorCooldown, achProgress, claimAch, achClaimable, noteStat, setAvatar, ACH_BY, buyMate, releaseMate, weeklyGP, useWeeklyAttempt, recordWeekly, claimWeeklyGP, signSponsor, load, get, save, onChange, mgr, addPC, hireStaff, upgradeGarage, racesPerDay, extraCost, refillIn, canPayExtra, setTyre, setPlan, consumeRace, objectives, claimObjective, buyDriver, buyChassis, upgrade, research, setSetup, racesLeft, recordRace, dayKey, placeBet, settleAll, claimWeekly, claimSeason, canClaimSeason, SEASON_BONUS, canClaim, rescue, canRescue, stats, setName, exportCode, importCode, reset, popUnlocked, ACH, START, WEEKLY, RESCUE, MAX_ODDS };
})(globalThis.F1 = globalThis.F1 || {});
