/* Test navigateur facultatif. Voir README. Aucune requête au backend de production. */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

const origin = process.env.PITWALL_URL || 'http://localhost:3000/';
const root = new URL(origin);

async function check(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(15000);
  // Même intersaison et mêmes archives, indépendamment du calendrier actuel.
  await page.clock.setFixedTime(new Date('2026-12-12T12:00:00Z'));
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== root.origin) return route.abort();
    if (url.pathname.endsWith('/data/snapshot.json')) return route.fulfill({ path: 'data/seasons/2026.json' });
    if (url.pathname.endsWith('/data/meta.json')) return route.fulfill({ json: { seasons: { 2025: {}, 2026: {} } } });
    return route.continue();
  });
  const go = async (path, selector) => {
    await page.goto(new URL('#/' + path, root).href, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector(selector);
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth), 'Débordement sur ' + path);
  };
  const click = (selector) => page.locator(selector).first().click();
  const content = (selector) => page.locator(selector).first().innerText();
  await page.addInitScript(() => {
    window.lightsOrder = [];
    document.addEventListener('animationstart', (event) => {
      if (event.animationName !== 'pit-ignition') return;
      const pod = event.target.closest('.pod');
      window.lightsOrder.push([...pod.parentNode.children].indexOf(pod));
    });
  });
  await go('', '.pit-hero');
  await page.waitForSelector('#lights', { state: 'detached' });
  assert.deepEqual(await page.evaluate(() => window.lightsOrder), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.equal(await page.locator('#footer a[href="identite/"]').count(), 1);
  assert.ok(await page.locator('.topbar use, #bottomnav use').evaluateAll((icons) =>
    icons.length === 6 && icons.every((icon) => {
      const svg = icon.closest('svg');
      if (!svg.getBoundingClientRect().width) return true;
      return icon.getBBox().width > 0 && getComputedStyle(svg).backgroundColor === 'rgba(0, 0, 0, 0)';
    })));
  assert.match(await content('h1'), /BAHREÏN/i);
  assert.match(await content('#pitMini'), /2026/);
  const posters = await page.locator('.pit-home .pw-poster').evaluateAll(rows => rows.map(a => [a.hash,a.querySelector('img').getAttribute('src')]));
  assert.deepEqual(posters,['ligues','manager','carriere'].map(k=>['#/'+k,'assets/modes/'+k+'.png']));
  const menu = (selector) => page.locator(selector).evaluateAll((items) => items.map((item) => item.dataset.r));
  assert.deepEqual(await menu('#nav a'), ['', 'ligues', 'paris', 'mes-paris']);
  assert.deepEqual(await menu('.top-right [data-r]'), ['paddock', 'manager', 'carriere', 'pass', 'amis', 'profil']);
  assert.deepEqual(await menu('#bottomnav a'), ['', 'ligues', 'paris', 'mes-paris', 'calendrier', 'classements', 'succes', 'manager']);
  assert.equal(await page.locator('#bottomnav').isVisible(), width <= 900);
  // Les dimensions des icônes sont indépendantes de la hauteur des barres de navigation.
  const sizes = (selector) => page.locator(selector).evaluateAll((icons) => icons.map((icon) => {
    const { width, height } = icon.getBoundingClientRect();
    return [width, height];
  }));
  const avatar = width <= 560 ? 32 : 36;
  assert.deepEqual(await sizes('#avatar'), [[avatar, avatar]]);
  assert.deepEqual(await sizes('.topbar .logo-mark, .topbar .pdw-ico, #wallet svg, #friendsBtn svg'),
    [[38, 22], [30, 19], [22, 22], [20, 20]]);
  if (width <= 900) {
    assert.deepEqual(await sizes('#bottomnav svg'), [...Array(7).fill([22, 22]), [36, 22]]);
  } else {
    assert.deepEqual(await sizes('.top-right .mgr-btn svg'), [[40, 14], [16, 16], [18, 18]]);
  }
  await page.locator('.pit-scene').evaluate((img) => img.decode());
  await click('#footer [data-action=credits]');
  await page.waitForSelector('#modal .pit-attributions');
  const sources = await page.locator('.pit-attributions a').evaluateAll((items) => items.map((item) => item.href));
  const photos = (await fs.readdir('assets/photos')).filter((name) => name.endsWith('.jpg'));
  assert.equal(new Set(sources).size, photos.length);
  assert.ok(sources.every((src) => src.startsWith('https://commons.wikimedia.org/wiki/File:')));
  assert.equal(await page.locator('.pit-license a[href*="creativecommons.org/licenses/by-sa/4.0/"]').count(), 1);
  const thumbs = await page.locator('.pit-attributions img').evaluateAll((images) => Promise.all(images.map(async (img) => {
    img.loading = 'eager';
    await img.decode();
    return img.getAttribute('src').split('/').pop();
  })));
  assert.deepEqual(thumbs.sort(), photos.sort());
  await click('#modal [data-action=close-modal]');
  await click('#avatar');
  await page.waitForSelector('#umenu [href="#/notifications"]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#umenu', { state: 'detached' });
  assert.equal(await page.locator('#pitMini svg.pit-number').count(), 5);
  const model = () => page.getAttribute('#pitGarage .car3d.live', 'data-team');
  const first = await model();
  await click('[data-pit=team-next]');
  assert.notEqual(await model(), first);
  await click('[data-pit=team-prev]');
  assert.equal(await model(), first);
  await click('[data-pit=mini][data-tab="1"]');
  assert.match(await content('.pit-mini-row'), /Mercedes/);
  if (await page.locator('#pitFlash').count()) {
    await click('[data-pit=next]');
    await click('.pit-story .pit-mark');
    await go('favoris', '.pit-story');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await click('.pit-story .pit-mark');
    await page.waitForSelector('.pit-empty');
  }
  await click('[data-pit=search]');
  await page.fill('#finder input', 'bahrein 2027');
  await page.press('#finder input', 'Enter');
  await page.waitForSelector('.pit-session');
  assert.equal(await page.locator('.pit-session').count(), 5);
  const event = page.waitForEvent('download');
  await click('[data-pit=export]');
  const ics = await fs.readFile(await (await event).path(), 'utf8');
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 5);
  assert.match(ics, /DTSTART:20270314T150000Z/);
  await click('.pit-session');
  await page.waitForSelector('.lt-empty');
  await click('#modal [data-action=close-modal]');
  await go('calendrier', '.pit-round');
  await click('[data-kind=sprint]');
  assert.equal(await page.locator('.pit-round:visible').count(), 10);
  await click('[data-kind=done]');
  await page.waitForSelector('#pitNoRace');
  await click('[data-years] a[href="#/calendrier/2025"]');
  await page.waitForSelector('[href="#/gp/1/2025"]');
  await click('.pit-round');
  await click('.pit-options a[href$="/quali"]');
  await page.waitForSelector('.pit-table');
  assert.match(await content('.pit-table'), /Q3/);
  await go('classements', '#chartWrap svg');
  await click('.pit-person');
  await page.waitForSelector('.pit-profile');
  await click('a[href^="#/duel/"]');
  await page.waitForSelector('.pit-duel');
  await page.locator('[data-duel]').first().selectOption('leclerc');
  await page.waitForURL(/duel\/2026\/leclerc\//);
  await go('pilotes/2027', '.pit-entrant');
  const portraits = await page.locator('.pit-entrant .pit-face img').evaluateAll((images) => Promise.all(images.map(async img => {
    img.loading = 'eager';
    await img.decode();
    return img.getAttribute('src').startsWith('assets/grid/') && getComputedStyle(img).content === 'normal';
  })));
  assert.ok(portraits.length && portraits.every(Boolean));
  const numbers = await page.locator('.pit-entrant').evaluateAll((items) => items.map((item) => {
    const d = F1.state.season.drivers.get(item.hash.split('/')[2]);
    const drawing = F1.num.glyph(d.number, d.teamId);
    return drawing && item.querySelector('.pit-number path')?.getAttribute('d') === drawing.p[0][0];
  }));
  assert.equal(numbers.length, 22);
  assert.ok(numbers.every(Boolean));
  await click('.pit-entrant[href*="/leclerc/"]');
  await page.waitForSelector('.pit-entry svg[aria-label="Numéro 16"]');
  await go('ecuries', '.pit-entrant');
  assert.equal(await page.locator('.pit-entrant .car3d').count(), 11);
  await click('.pit-entrant');
  await page.waitForSelector('.pit-profile .pit-car .car3d.live');
  assert.equal(await page.getAttribute('.pit-car .car3d', 'data-team'), new URL(page.url()).hash.split('/')[2]);
  await go('communaute', '.pit-challenge');
  await click('.pit-challenge');
  for (let i = 0; i < 5; i++) {
    await click('[data-pit=answer]');
    assert.equal(await page.locator('.pit-choices .correct').count(), 1);
    await click('[data-pit=advance]');
  }
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.match(await content('.pit-quiz h2'), /\/ 5/);
  await go('ligues', '#grille');
  await click('[data-gx-open]');
  await click('[data-gx-pick]');
  await page.waitForSelector('.gx-c.set');
  await go('paris', '.odd');
  await click('.odd[data-sid]');
  if (width < 1280) await click('#slipFab');
  await click('[data-action=clear-slip]');
  await go('succes', '.ach-page');
  await go('manager', '.hq');
  await go('carriere', '.hq');
  const nav = width <= 900 ? '#bottomnav' : '#nav';
  await click(nav + ' [data-r="ligues"]');
  await page.waitForSelector('#grille');
  await click(nav + ' [data-r=""]');
  await page.waitForSelector('.pit-hero');
  await click('.pit-home a[href="#/pilotes"]');
  await page.waitForSelector('.pit-entrant');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`Parcours validés à ${width} px`);
}

(async () => {
  // Les interactions WebGL sont couvertes séparément par test-tracks.cjs.
  const browser = await chromium.launch({ args: ['--disable-webgl'], executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    for (const width of [1440, 390, 320]) await check(browser, width);
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
