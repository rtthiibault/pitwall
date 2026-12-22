// Rappels Pitwall (notifications) et contrôle des chronos du GP Hebdo. Lancé par .github/workflows/news.yml.
// Secrets du dépôt : SUPABASE_SERVICE_KEY et VAPID_PRIVATE_KEY. Sans eux, le script s'arrête sans rien faire.
// Essai sans envoi : DRY=1 node scripts/rappels.mjs
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const { SUPABASE_SERVICE_KEY: KEY, VAPID_PRIVATE_KEY: VAPID, DRY } = process.env;
const root = new URL('../', import.meta.url), file = (p) => readFile(new URL(p, root), 'utf8');

/* ---------- Moteur du jeu et calendrier de l'hiver, repris des fichiers du site ---------- */
export async function game() {
  const noop = () => {}, store = { recordRace: noop, getMode: () => 'base', get: () => ({ manager: {} }) };
  const ctx = vm.createContext({ console, setTimeout, clearTimeout, Date, Math, location: { hash: '' } });
  ctx.F1 = { store, social: { state: {}, onChange: noop }, visuals: {}, flagUrl: () => '', SEASONS: {}, makeSeason: (y, races) => races };
  vm.runInContext(await file('js/manager.js'), ctx);
  ctx.F1.activity = { mg: ctx.F1.manager, store, modules: [], commands: {}, pages: {} };
  vm.runInContext(await file('js/saison.js'), ctx);
  vm.runInContext(await file('js/season2027.js'), ctx);
  return ctx.F1;
}
export async function season(F, year) { // calendrier publié par l'API, sinon calendrier intégré au site
  let rows = null;
  try { const j = JSON.parse(await file(`data/seasons/${year}.json`)); rows = (j.schedule || []).map((r) => [+r.round, r.raceName, r.Circuit.circuitId, , , , , , `${r.date}T${r.time || '14:00:00Z'}`]); } catch { /* pas encore publié */ }
  rows = rows?.length ? rows : F.SEASONS[year];
  if (!rows) return null;
  const now = Date.now();
  const races = rows.map((r) => ({ round: r[0], circuitId: r[2], date: new Date(r[8]), nameFr: F.manager.CIRCUIT_NAME[r[2]] || r[1] }));
  return { year, races, doneCount: races.filter((r) => r.date < now - 3 * 36e5).length };
}

/* ---------- Quels rappels envoyer maintenant ? (fonction pure, testée) ---------- */
export function due({ sub, now, race, year, grid, winter, profile, ahead }) {
  const p = sub.prefs || {}, sent = sub.sent || {}, out = [];
  const paris = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(now);
  const h = +paris.find((x) => x.type === 'hour').value, wd = paris.find((x) => x.type === 'weekday').value;
  const left = race ? race.date - now : 0;
  if (p.grille && race && left > 5 * 6e4 && left <= 3 * 36e5 && sent.grille !== `${year}-${race.round}`) {
    const n = Object.values(grid || {}).filter((x) => x != null && x !== '').length, m = Math.round(left / 6e4);
    if (n < 7) out.push({ k: 'grille', id: `${year}-${race.round}`, title: 'Ta grille ferme bientôt', body: `${race.nameFr} : départ dans ${m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : m + ' min'}, ${n} réponse${n > 1 ? 's' : ''} sur 7.`, url: '#/ligues' });
  }
  if (h < 9 || h >= 21) return out;
  if (p.hiver && winter && wd === 'lun.' && sent.hiver !== winter.week.id) out.push({ k: 'hiver', id: winter.week.id, title: 'Nouveau circuit d’hiver', body: `${winter.week.race.nameFr} : tes dix meilleures courses comptent jusqu’à dimanche.`, url: '#/intersaison' });
  const day = new Date(now).toISOString().slice(0, 10), yest = new Date(now - 864e5).toISOString().slice(0, 10);
  if (p.quiz && h >= 18 && profile.quiz_streak >= 2 && profile.quiz_day === yest && sent.quiz !== day) out.push({ k: 'quiz', id: day, title: `${profile.quiz_streak} jours de suite au quiz`, body: 'Cinq questions pour garder ta série ce soir.', url: '#/quiz' });
  if (p.amis && Array.isArray(sent.devant) && sent.amis !== day) {
    const fresh = ahead.filter((f) => !sent.devant.includes(f.id));
    if (fresh.length) out.push({ k: 'amis', id: day, title: fresh.length > 1 ? `${fresh.length} amis te dépassent` : `${fresh[0].username} te dépasse`, body: `${fresh[0].lp} LP contre ${profile.lp} au classement des managers.`, url: '#/manager/ligues' });
  }
  return out;
}

/* ---------- GP Hebdo : meilleur temps atteignable avec la voiture parfaite, 1,5 % de marge ---------- */
export function weeklyFloor(F, now = Date.now()) {
  const M = F.manager, ev = M.weeklyEvent(now), L = ev.laps, top = (o) => Object.fromEntries(o.map((x) => [x.id, 5]));
  const driver = { id: 'x', name: 'x', short: 'x', code: 'X', pace: 99, craft: 99, cons: 99, rating: 99 };
  const m = { staff: Object.fromEntries(M.STAFF_ROLES.map((r) => [r.id, r.id + 5])), garage: top(M.GARAGE) };
  const car = M.aeroCar(M.carStats({ speed: 97, df: 97, rel: 97 }, { speed: 10, df: 10, rel: 10 }, top(M.RD_PARTS), M.teamBonus(m)), ev.race, M.aeroIdeal(ev.race));
  let best = Infinity;
  for (const a of 'SMH') for (const b of 'SMH') for (const f of [0.25, 0.35, 0.45, 0.55, 0.65]) for (const mode of ['std', 'push']) {
    if (a === b) continue;
    const R = M.createRace({ race: ev.race, seed: ev.seed, wxSeed: ev.seed, manual: true, player: { name: 'x', driver, car, setup: 0, chassisId: 'mercedes' }, bots: M.weeklyBots(ev.seed, 'x', null, 'mercedes'), startTyre: a, plan: { of: L, stops: [{ lap: Math.round(L * f), tyre: b }] } });
    R.ctl.mode = mode; R.ctl.auto = { mix: true, ers: true, cool: true };
    while (R.lap < R.LAPS) M.stepLap(R);
    if (!R.me.out) best = Math.min(best, R.me.time * 1000);
  }
  return { id: ev.id, ms: Math.floor(best * 0.985) };
}

async function main() {
  if (!KEY || !VAPID) return console.log('Rappels : secrets absents, rien à faire.');
  const cfg = await file('js/config.js'), URL_ = cfg.match(/supabaseUrl: '([^']+)'/)[1], pub = cfg.match(/pushKey: '([^']+)'/)[1];
  const api = async (path, o = {}) => {
    const r = await fetch(`${URL_}/rest/v1/${path}`, { ...o, headers: { apikey: KEY, ...(KEY.startsWith('eyJ') ? { Authorization: 'Bearer ' + KEY } : {}), 'Content-Type': 'application/json', Prefer: 'return=representation', ...o.headers } });
    if (!r.ok) throw new Error(`${r.status} ${path.split('?')[0]} : ${(await r.text()).slice(0, 200)}`);
    return r.json();
  };
  const F = await game(), now = Date.now(), year = new Date(now + 40 * 864e5).getUTCFullYear();
  const s = await season(F, year), race = s?.races.find((r) => r.date > now), winter = s && F.saison.winter(s);

  const floor = weeklyFloor(F, now);
  if (Number.isFinite(floor.ms)) {
    const bad = await api(`weekly_times?week_id=eq.${floor.id}&time_ms=lt.${floor.ms}&flagged=is.false`, DRY ? {} : { method: 'PATCH', body: '{"flagged":true}' });
    if (bad.length) console.log(`GP Hebdo : ${bad.length} chrono(s) impossible(s) masqué(s).`);
  }

  const subs = await api('push_subs?select=*');
  if (!subs.length) return console.log('Rappels : aucun appareil abonné.');
  const ids = [...new Set(subs.map((x) => x.user_id))], profiles = new Map(), friends = new Map(), grids = new Map();
  const links = [];
  for (let i = 0; i < ids.length; i += 60) {
    const l = ids.slice(i, i + 60).join(',');
    links.push(...await api(`friendships?select=requester,addressee&status=eq.accepted&or=(requester.in.(${l}),addressee.in.(${l}))`));
    if (race) for (const g of await api(`grille_picks?select=user_id,answers&season=eq.${year}&round=eq.${race.round}&user_id=in.(${l})`)) grids.set(g.user_id, g.answers);
  }
  const all = [...new Set([...ids, ...links.flatMap((x) => [x.requester, x.addressee])])];
  for (let i = 0; i < all.length; i += 100) for (const p of await api(`profiles?select=id,username,lp,quiz_streak,quiz_day&id=in.(${all.slice(i, i + 100).join(',')})`)) profiles.set(p.id, p);
  links.forEach((x) => { for (const [a, b] of [[x.requester, x.addressee], [x.addressee, x.requester]]) friends.set(a, [...(friends.get(a) || []), b]); });

  const push = createRequire(import.meta.url)('web-push');
  push.setVapidDetails('https://rtthiibault.github.io/pitwall/', pub, VAPID);
  let n = 0;
  for (const sub of subs) {
    const profile = profiles.get(sub.user_id); if (!profile) continue;
    const ahead = (friends.get(sub.user_id) || []).map((id) => profiles.get(id)).filter((f) => f && f.lp > profile.lp);
    const sent = { ...sub.sent }, before = JSON.stringify(sent);
    let gone = false;
    for (const m of due({ sub, now, race, year, grid: grids.get(sub.user_id), winter, profile, ahead })) {
      if (DRY) { console.log(profile.username, m.title, '-', m.body); continue; }
      try { await push.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify({ ...m, tag: m.k }), { TTL: 3600 * 3 }); sent[m.k] = m.id; n++; }
      catch (e) { if (e.statusCode === 404 || e.statusCode === 410) { gone = true; break; } console.log('Envoi refusé :', e.statusCode || e.message); }
    }
    const where = `push_subs?endpoint=eq.${encodeURIComponent(sub.endpoint)}`;
    if (gone) { await api(where, { method: 'DELETE' }); continue; }
    sent.devant = ahead.map((f) => f.id);
    if (!DRY && JSON.stringify(sent) !== before) await api(where, { method: 'PATCH', body: JSON.stringify({ sent }) });
  }
  console.log(`Rappels : ${n} envoyé(s) pour ${subs.length} appareil(s).`);
}
if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) await main();
