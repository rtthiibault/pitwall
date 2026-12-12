/* Génère les PNG et l’archive à partir des tracés SVG. Nécessite Playwright et zip. */
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const brand = path.resolve(__dirname, '../assets/brand');
const hub = path.resolve(__dirname, '../assets/hub');

async function exportKit() {
  await import('./brand.mjs');
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'pitwall-kit-'));
  const root = path.join(temp, 'Pitwall');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    for (const dir of ['SVG', 'PNG', 'Archivo']) await fs.mkdir(path.join(root, dir), { recursive: true });
    for (const file of ['palette.css', 'guide.txt']) await fs.copyFile(path.join(brand, file), path.join(root, file));
    for (const file of (await fs.readdir(hub)).filter((name) => /archivo/i.test(name))) {
      await fs.copyFile(path.join(hub, file), path.join(root, 'Archivo', file));
    }
    const page = await browser.newPage();
    await page.setContent('<style>body{margin:0}svg{display:block;width:100%;height:auto}</style>');
    for (const file of (await fs.readdir(brand)).filter((f) => f.endsWith('.svg')).sort()) {
      const source = path.join(brand, file);
      const name = path.basename(file, '.svg');
      await fs.copyFile(source, path.join(root, 'SVG', file));
      const markup = await fs.readFile(source, 'utf8');
      await page.evaluate(({ code, square }) => {
        document.documentElement.style.background = square ? '#0C0D11' : 'transparent';
        document.body.innerHTML = code;
      }, { code: markup, square: name === 'favicon' });
      const original = await page.locator('svg').evaluate((e) => e.viewBox.baseVal.width);
      const social = ['avatar', 'banniere', 'partage'].includes(name);
      const width = social ? original : name.startsWith('pitwall') ? 2004 : name === 'favicon' ? 180 : 1024;
      await page.setViewportSize({ width, height: 1100 });
      const png = name === 'favicon' ? 'apple-touch-icon.png' : name + '.png';
      const target = path.join(root, 'PNG', png);
      await page.locator('svg').screenshot({ path: target, omitBackground: name !== 'favicon' });
      if (social || name === 'favicon') await fs.copyFile(target, path.join(brand, png));
    }
    execFileSync('zip', ['-q', '-X', '-r', 'pitwall-kit.zip', 'Pitwall'], { cwd: temp });
    await fs.copyFile(path.join(temp, 'pitwall-kit.zip'), path.join(brand, 'pitwall-kit.zip'));
  } finally {
    await browser.close();
    await fs.rm(temp, { recursive: true, force: true });
  }
}
exportKit().catch((err) => { console.error(err); process.exitCode = 1; });
