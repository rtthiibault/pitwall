// Essais hivernaux : meilleur tour de chaque journée terminée, relevé sur OpenF1 et écrit dans data/hiver.json.
import { readFile, writeFile } from 'node:fs/promises';
const OUT = new URL('../data/hiver.json', import.meta.url), API = 'https://api.openf1.org/v1';
const d = JSON.parse(await readFile(OUT, 'utf8')), now = Date.now();
const todo = d.tests.filter((t) => !t.driver && now > Date.parse(t.day + 'T17:30:00Z') && now < Date.parse(t.day) + 15 * 864e5);
if (todo.length) {
  const get = async (p) => { const r = await fetch(API + p, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${r.status} ${p}`); return r.json(); };
  const src = await readFile(new URL('../js/season2027.js', import.meta.url), 'utf8');   // identifiants des pilotes par code à trois lettres
  const ids = new Map([...src.matchAll(/\['([a-z_]+)', '([A-Z]{3})', '\d+'/g)].map((m) => [m[2], m[1]]));
  let ch = false;
  for (const t of todo) try {
    const next = new Date(Date.parse(t.day) + 864e5).toISOString().slice(0, 10), best = [];
    for (const s of await get(`/sessions?date_start>=${t.day}&date_start<${next}`)) {
      const [laps, drivers] = [await get(`/laps?session_key=${s.session_key}`), await get(`/drivers?session_key=${s.session_key}`)];
      const code = new Map(drivers.map((x) => [x.driver_number, x.name_acronym]));
      laps.forEach((l) => { if (l.lap_duration > 60) best.push([l.lap_duration, code.get(l.driver_number)]); });
    }
    const id = ids.get(best.sort((a, b) => a[0] - b[0])[0]?.[1]);
    if (id) { t.driver = id; ch = true; console.log(`Essais ${t.day} : ${id}`); }
  } catch (e) { console.log('Essais :', e.message); }
  if (ch) await writeFile(OUT, JSON.stringify(d, null, 2) + '\n');
}
