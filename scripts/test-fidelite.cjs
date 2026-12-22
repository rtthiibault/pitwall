/* Intersaison, pronostics de saison, quiz, clubs, simulateur et réglages. Aucun envoi à Supabase. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = new URL(process.env.PITWALL_URL || 'http://localhost:3000/');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--disable-webgl'] });
  try {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(), errors = [];
    p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(e.message));
    await p.route('**/*', (r) => new URL(r.request().url()).origin === root.origin ? r.continue() : r.abort());
    await p.clock.setFixedTime(new Date('2026-12-22T12:00:00Z'));
    await p.goto(root.href, { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.pit-home .fid-tour'); await p.waitForSelector('.pit-home .fid-band');
    // championnat d'hiver : dix meilleures courses, circuit de la semaine, Pass de deux semaines, Carrière épargnée
    const w = await p.evaluate(() => {
      const F = F1, s = F.store, m = s.get().manager, x = F.saison.winter(), gp = x.week.race.nameFr.replace('Grand Prix', 'GP');
      const run = (pos, name = gp) => s.recordRace({ pos, dnf: false, grid: pos, lp: 1, pc: 1, gp: name, league: 'Bronze', driver: 'x', chassis: 'x', cls: [] });
      s.setMode('base'); for (let i = 0; i < 12; i++) run(i ? 10 : 1); run(1, 'GP ailleurs');
      return { n: x.week.n, weeks: x.weeks.length, distinct: new Set(x.weeks.map((k) => k.race.circuitId)).size, end: x.end, pts: m.winter[x.week.id], pass: s.pass().gp, race: F.activity.api.ctx().race.circuitId === x.week.race.circuitId };
    });
    assert.deepEqual([w.n, w.weeks, w.distinct, w.pass, w.race], [1, 10, 10, 'H2027-1', true]);
    assert.equal(w.end, Date.parse('2027-03-01T00:00:00+01:00'));
    assert.deepEqual(w.pts, [25, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
    // adversaires : chacun rencontre tous les autres, toujours dans les deux sens
    assert.ok(await p.evaluate(() => [2, 5, 6].every((n) => { const ids = [...'abcdef'].slice(0, n), f = F1.activity.rival, rounds = n % 2 ? n : n - 1;
      return ids.every((a) => { const seen = Array.from({ length: rounds }, (_, i) => f(ids, a, i + 1, 'k')).filter(Boolean); return new Set(seen).size === n - 1 && seen.every((x) => x !== a); }) &&
        ids.every((a) => Array.from({ length: rounds }, (_, i) => i + 1).every((k) => { const r = f(ids, a, k, 'k'); return !r || f(ids, r, k, 'k') === a; })); })));
    for (const width of [1280, 360]) {
      await p.setViewportSize({ width, height: 800 });
      for (const r of ['intersaison', 'pronos-saison', 'clubs', 'bilan', 'direct', 'et-si', 'pass', 'parametres']) {
        await p.evaluate((h) => { location.hash = '#/' + h; }, r); await p.waitForFunction((h) => F1.activity.api.parts[0] === h, r);
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'débordement ' + r + ' ' + width);
      }
    }
    await p.evaluate(() => { location.hash = '#/pronos-saison'; }); await p.selectOption('[data-q=champ]', 'norris'); assert.match(await p.innerText('#fidPicks'), /1 \/ 8/);
    await p.click('[data-pwx=sharePicks]'); await p.waitForSelector('.fid-card'); await p.click('[data-pwx=close]');
    await p.evaluate(() => { location.hash = '#/et-si'; }); await p.selectOption('[data-k=b]', 'M'); await p.click('[data-pwx=whatRun]'); assert.match(await p.innerText('#fidWhat'), /deux types/);
    await p.selectOption('[data-k=b]', 'H'); await p.click('[data-pwx=whatRun]'); await p.waitForSelector('.fid-kpis', { timeout: 40000 });
    // après l'hiver, le jeu revient au calendrier réel
    await p.clock.setFixedTime(new Date('2027-03-02T12:00:00Z'));
    assert.deepEqual(await p.evaluate(() => { F1.activity.api.refresh(); return [F1.saison.winter(), F1.activity.api.ctx().race.circuitId, F1.store.pass().gp]; }), [null, 'bahrain', '2027-1']);
    assert.deepEqual(errors, []);
    console.log('Intersaison, Pass, duels, pronostics de saison, simulateur et huit pages validés de 360 à 1280 px');
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
