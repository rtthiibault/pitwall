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
  page.setDefaultTimeout(5000);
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
  await go('', '.pit-hero');
  assert.match(await content('h1'), /BAHREÏN/i);
  assert.match(await content('#pitMini'), /2026/);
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
  await go('ecuries', '.pit-entrant');
  await click('.pit-entrant');
  await page.waitForSelector('.pit-profile .pit-car');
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
  if (width < 700) {
    await click('#mobileNav button');
    await click('#pitNav [href="#/pilotes"]');
    await page.waitForSelector('.pit-entrant');
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`Parcours validés à ${width} px`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    for (const width of [1440, 390, 320]) await check(browser, width);
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
