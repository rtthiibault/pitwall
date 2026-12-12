/* Sources vectorielles de Pitwall. Exécuter avec node scripts/brand.mjs.
   Les SVG sont autonomes, sans dépendance à une police ni au site. */
import { writeFileSync, mkdirSync } from 'node:fs';

const dir = new URL('../assets/brand/', import.meta.url);
mkdirSync(dir, { recursive: true });
function svg(name, title, size, paths) {
  const { w, h } = size;
  writeFileSync(new URL(name + '.svg', dir), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <title>${title}</title>
  <g id="art">
${paths}
  </g>
</svg>
`);
}

const red = '#FF3344', dark = '#0C0D11', light = '#F7F8FB', gold = '#FFCA55';
const symbol = (fill) => `    <path fill="${fill}" d="M22 0H82C98 0 106 9 101 23C97 36 85 45 68 45H46L54 28H70C75 28 78 26 79 23C81 19 79 17 74 17H14Z
      M8 23H49L30 64H6L17 40H0Z"/>`;
// Sept lettres tracées à la main. Les contreformes du P et du A restent ouvertes à petite taille.
const letters = (fill) => `    <g fill="${fill}" transform="translate(8 0) skewX(-14)">
      <path fill-rule="evenodd" d="M0 0H24Q36 0 36 11.5T24 23H11V32H0ZM11 8V15H21Q25 15 25 11.5T21 8Z"/>
      <path d="M39 0H50V32H39ZM53 0H88V9H76V32H65V9H53Z"/>
      <path d="M90 0H101L104 21L110 0H122L127 21L131 0H142L134 32H120L115.5 14L111 32H97Z"/>
      <path fill-rule="evenodd" d="M136 32L150 0H166L180 32H168L166 27H150L148 32ZM153 19H163L158 7Z"/>
      <path d="M182 0H193V23H211V32H182ZM214 0H225V23H245L243 32H214Z"/>
    </g>`;
svg('symbole', 'Pitwall', { w: 104, h: 64 }, symbol(red));
svg('lettrage', 'Pitwall', { w: 253, h: 32 }, letters(light));
for (const [name, mark, type] of [['pitwall', red, light], ['pitwall-clair', red, dark],
  ['pitwall-blanc', '#FFFFFF', '#FFFFFF'], ['pitwall-noir', '#000000', '#000000']]) {
  svg(name, 'Pitwall', { w: 501, h: 64 }, `${symbol(mark)}
    <g transform="translate(117 7.7) scale(1.518)">
${letters(type)}
    </g>`);
}

svg('favicon', 'Pitwall', { w: 128, h: 128 }, `    <rect width="128" height="128" rx="27" fill="${dark}"/>
    <g transform="translate(13 32)">
${symbol(red)}
    </g>`);
svg('paddock-wire', 'Paddock Wire', { w: 60, h: 38 }, `    <path fill="${red}" d="M7 9H19L17 14H5ZM2 17H15L13 22H0ZM6 25H11L9 30H4Z"/>
    <path fill="${red}" fill-rule="evenodd" d="M26 3H59L49 31Q48 35 44 35H13ZM29 9L25 19H35L39 9ZM42.5 9L41 12.5H50L51.5 9ZM40 15.5L38.5 19H47.5L49 15.5ZM23 23L21 28H44L46 23Z"/>`);
svg('f1-manager', 'F1 Manager', { w: 80, h: 28 }, `    <path fill="${light}" d="M0 2H15L14 7Q10 7 7 9H1ZM20 8L31 1H39L44 10L56 10Q48 12 48 22H26Q27 13 20 8ZM66 12L77 17L76 20H80V24H69Q71 17 66 12Z"/>
    <path fill="${red}" d="M27 12H45L42 18H30ZM44 4H49L52 8H47Z"/>
    <path fill="${light}" fill-rule="evenodd" d="M5 19a9 9 0 1 0 18 0a9 9 0 1 0-18 0M10.5 19a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M51 20a8 8 0 1 0 16 0a8 8 0 1 0-16 0M56 20a3 3 0 1 0 6 0a3 3 0 1 0-6 0"/>`);
svg('carriere', 'Carrière', { w: 32, h: 32 }, `    <path fill="${gold}" fill-rule="evenodd" d="M7 1H25V4H32C32 13 29 18 22 18Q20 21 18 21V25H22L25 30H7L10 25H14V21Q12 21 10 18C3 18 0 13 0 4H7ZM4 8Q5 13 8 14L7 8ZM28 8H25L24 14Q27 13 28 8ZM16 5L12 14H16L20 5Z"/>`);
svg('pass', 'Pass Pitwall', { w: 36, h: 36 }, `    <g transform="rotate(-12 18 18)">
      <path fill="${light}" fill-rule="evenodd" d="M2 7H24V29H2V22A4 4 0 0 0 2 14ZM14 12L9 24H14L19 12Z"/>
      <path fill="${red}" d="M27 7H34V14A4 4 0 0 0 34 22V29H27Z"/>
    </g>`);

svg('avatar', 'Pitwall', { w: 512, h: 512 }, `    <rect width="512" height="512" fill="${red}"/>
    <g transform="translate(78 144) scale(3.5)">
${symbol(light)}
    </g>`);

// Les lignes épousent la trajectoire du P et restent hors de la zone de lecture du mot.
const lines = Array.from({ length: 19 }, (_, i) =>
  `      <path d="M-50 ${330 - i * 6}H${135 - i * 3}Q${212 - i * 3} ${330 - i * 6} ${258 - i * 3} ${237 - i * 6}l145 -300" stroke-opacity="${(1 - i * .046).toFixed(3)}"/>`).join('\n');
function cover(w, h, zoom) {
  return `    <rect width="${w}" height="${h}" fill="${dark}"/>
    <g stroke="${red}" fill="none" stroke-width="2">
${lines}
      <g transform="translate(${w} ${h}) rotate(180)">
${lines}
      </g>
    </g>
    <path d="M0 0H204L150 113Q130 156 85 156H0Z" fill="${red}"/>
    <path transform="translate(${w} ${h}) rotate(180)" d="M0 0H204L150 113Q130 156 85 156H0Z" fill="${red}"/>
    <g transform="translate(${w / 2} ${h / 2}) scale(${zoom}) translate(-250.5 -32)">
${symbol(red)}
      <g transform="translate(117 7.7) scale(1.518)">
${letters(light)}
      </g>
    </g>`;
}
svg('banniere', 'Pitwall', { w: 1500, h: 500 }, cover(1500, 500, 1.65));
svg('partage', 'Pitwall', { w: 1200, h: 630 }, cover(1200, 630, 1.36));
