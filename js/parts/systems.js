import {PI, sides, Y, profile, radial} from './kit.js';

export function systems(k, id, l) {
  const {m, block, at, box, disk, ring, round, patch, turn, bore, loft, pipe, collar, screw, flange, union} = k,
    n = l / 5;
  if (id === 'radiators' || id === 'intercooler') {
    const air = id === 'intercooler',
      h = air ? 0.741 : 0.891,
      d = air ? 0.308 : 0.153;
    round(m.graphite, 0, 0, 0, 2.52, 2 * h, 2 * d, 0.045);
    const rows = 12 + l * 2;
    for (const s of sides) {
      for (let j = 0; j <= rows; j++) box(m.steel, 0, -h + (j * 2 * h) / rows, s * (d + 0.009), 2.52, 0.031, 0.029);
      for (let i = 0; i < 97; i++) box(m.ti, -1.23 + i * 0.0256, 0, s * d, 0.009, h * 2, 0.011);
      block(0, s * 0.361, 0);
      round(m.ti, 0, (h + 0.061) * s, 0, 2.613, 0.09, d * 2 + 0.081, 0.03);
      for (const j of sides) round(m.steel, j * 1.164, s * (h + 0.139), 0, 0.211, 0.116, d * 2 + 0.041, 0.031);
      block(s * 0.47, 0, 0);
      if (air) {
        at([1.267 * s, 0, 0], [0, (s * PI) / 2, 0], () => {
          loft(m.al, [
            [-0.033, 0, 0, 0.338, h + 0.024, 0.29],
            [0.077, 0, 0, 0.354, h, 0.38],
            [0.292, 0, 0.051, 0.29, 0.581],
            [0.472, 0, 0.174, 0.259, 0.289, 1],
            [0.63, 0, 0.177, 0.246, 0.246, 1],
          ]);
          bore(m.ti, 0, 0.177, 0.636, 0.259, 0.218, 0.173);
          ring(m.steel, 0, 0.177, 0.697, 0.261, 0.018);
        });
      } else {
        round(m.al, s * 1.393, 0, 0, 0.271, 1.854, 0.341, 0.118);
        union(s * 1.398, s * 0.557, 0.257, 0.163);
        for (let i = 0; i < 7; i++) screw(s * 1.292, i * 0.257 - 0.771, 0.181, 0.028);
      }
    }
    return air
      ? 'Densité du faisceau entre les deux boîtes à air coniques'
      : 'Espacement des tubes plats et des ailettes de refroidissement';
  }
  if (id === 'heatshield') {
    const r = 0.823 - 0.141 * n;
    for (let i = 0; i < 3; i++) {
      block(0, 0.35 * (i - 1), 0);
      const shell = (u, v) => {
        const a = PI * (0.03 + 0.933 * v),
          x = (u - 0.5) * 3.081,
          rr = r + i * 0.042 + 0.14 * Math.sin(u * PI);
        const emboss = i === 2 ? 0.014 * Math.cos(u * PI * 48) * Math.cos(v * PI * 36) : 0;
        return [x, (rr + emboss) * Math.sin(a) - 0.192 * u, (rr + emboss) * Math.cos(a)];
      };
      patch([m.ti, m.ceramic, m.gold][i], i === 2 ? 112 : 12, i === 2 ? 88 : 32, shell);
      if (i === 2)
        for (const v of [0, 1]) {
          pipe(
            m.hot,
            0.024,
            profile(25, (u) => shell(u, v))
          );
          for (let j = 0; j < 5; j++) screw(...shell(0.075 + 0.21 * j, v), 0.048, [0, v ? PI : 0, 0]);
        }
    }
    return 'Rayon du bouclier embouti et couches de protection du collecteur';
  }
  if (id === 'oiltank' || id === 'fuel') {
    const fuel = id === 'fuel';
    block(0, -0.496, 0);
    if (fuel) {
      // Vessie souple derrière le baquet, rétrécie au sommet de la cellule.
      at([0, 0, 0], Y, () =>
        loft(m.grip, [
          [-0.851, 0, 0, 1.286, 0.681, 0.2],
          [-0.747, 0, 0, 1.362, 0.701, 0.24],
          [0.24, 0, 0.022, 1.161 - 0.137 * n, 0.635, 0.37],
          [0.636, 0, 0.031, 0.864, 0.58, 0.38],
          [0.697, 0, 0.036, 0.817, 0.552, 0.31],
        ])
      );
      for (const s of sides) {
        pipe(m.rubber, 0.045, [
          [1.302 * s, -0.761, 0.493],
          [(1.063 - 0.122 * n) * s, 0.241, 0.453],
          [s * 0.756, 0.62, 0.406],
          [s * 0.654, 0.695, 0.256],
        ]);
        pipe(m.dark, 0.047, [
          [1.333 * s, -0.761, -0.43],
          [s * (1.111 - 0.122 * n), 0.247, -0.428],
          [s * 0.773, 0.633, -0.434],
          [s * 0.566, 0.707, -0.256],
        ]);
        round(m.ti, s * 0.685, -0.371, 0.697, 0.278, 0.219, 0.061, 0.071);
        union(s * 0.685, -0.371, 0.79, 0.087);
      }
    } else {
      turn(
        m.ti,
        0,
        0,
        0,
        [
          [0.27, -1.043],
          [0.482, -0.963],
          [0.574, -0.661],
          [0.61, 0.417],
          [0.55, 0.62],
          [0.389, 0.722],
        ],
        Y
      );
      for (let j = 0; j < 3 + l; j++) ring(m.steel, 0, -0.616 + j / (2 + l), 0, 0.58 + (0.033 * j) / (2 + l), 0.024, Y);
      union(0, -1.073, 0, 0.144, [PI / 2, 0, 0]);
      for (const s of sides) union(0, 0.423 * s, 0.647, 0.14);
    }
    block(0, 0.274, 0);
    const r = fuel ? 0.514 : 0.405;
    disk(m.al, 0, 0.719, 0, r, 0.067, Y);
    flange(0, 0.771, 0, r - 0.049, 12, Y);
    disk(m.graphite, 0, 0.792, 0, r * 0.737, 0.086, Y);
    for (const s of sides) union(s * r * 0.38, 0.911, 0, 0.112, Y, s > 0 ? m.blue : m.red);
    block(0.266, 0.842, 0.252);
    if (fuel) {
      for (const s of sides) {
        disk(m.ti, 0.232 * s, 0.247, 0, 0.144, 0.912, Y);
        for (const y of [0.054, 0.456]) ring(m.hot, 0.232 * s, y, 0, 0.151, 0.02, Y);
        pipe(m.rubber, 0.056, [
          [s * 0.576, -0.295, 0],
          [s * 0.414, -0.377, 0],
          [s * 0.23, -0.33, 0],
          [s * 0.23, -0.182, 0],
        ]);
      }
    } else {
      disk(m.graphite, 0, 0, 0, 0.094, 1.376, Y);
      for (const y of [-0.431, -0.018, 0.427]) bore(m.steel, 0, y, 0, 0.504, 0.093, 0.037, Y);
    }
    return fuel ? 'Contour de la cellule souple autour des pompes immergées' : 'Ceintures du réservoir à carter sec et cloisons internes';
  }
  // Connecteurs circulaires avec bague de verrouillage et broches apparentes.
  function plug(x, y, z, r, rot, pins = 6, accent = m.gold) {
    at([x, y, z], rot, () => {
      disk(m.graphite, 0, 0, 0, r, r * 1.546);
      ring(accent, 0, 0, r * 0.563, r, 0.067 * r);
      bore(m.ti, 0, 0, r * 0.927, r * 0.989, r * 0.806, r * 0.57, null, 24);
      disk(m.rubber, 0, 0, r * 0.842, r * 0.803, r * 0.146);
      radial(pins, (a, b) => disk(m.gold, a * r * 0.548, b * r * 0.548, r * 1.058, r * 0.074, r * 0.389, null, 8));
      disk(m.gold, 0, 0, r * 1.058, r * 0.076, r * 0.389, null, 8);
      box(m.al, 0, r * 0.827, r * 1.082, r * 0.251, r * 0.126, r * 0.248);
    });
  }
  if (id === 'hydraulics') {
    round(m.ti, 0, 0, 0, 2.438, 0.893, 0.743, 0.092);
    for (const s of sides) {
      round(m.graphite, s * 1.241, 0, 0, 0.117, 0.906, 0.748, 0.034);
      for (const t of sides) screw(s * 1.092, 0.321 * t, 0.388, 0.058);
      union(s * 1.357, 0, 0, 0.154, [0, (s * PI) / 2, 0]);
    }
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.433;
      block(0, 0.347 + i * 0.067, 0);
      disk(m.steel, x, 0.586, 0, 0.159, 0.319, Y);
      disk(m.graphite, x, 0.79, 0, 0.168, 0.233 + 0.163 * n, Y);
      plug(x, 0.993 + 0.091 * n, 0, 0.107, Y);
      block(0, -0.41, 0.4);
      union(x, 0.088, 0.491, 0.149, null, i % 2 ? m.gold : m.blue);
      const hose = pipe(m.grip, 0.079, [
        [x, 0.08, 0.54],
        [x, 0.01, 0.873],
        [x, -0.531, 0.827],
        [x, -0.744, 0.39],
        [x, -0.812, -0.382],
      ]);
      for (const t of [0.073, 0.943]) collar(m.steel, hose, t, 0.103, 0.188);
    }
    return 'Gabarit des électrovannes du bloc de distribution hydraulique';
  }
  if (id === 'electronics' || id === 'inverter' || id === 'battery') {
    const hv = id !== 'electronics',
      battery = id === 'battery',
      w = battery ? 1.637 : 1.381,
      h = battery ? 0.536 : 0.354,
      d = hv ? 0.983 : 0.743;
    block(0, -0.338, 0);
    round(m.graphite, 0, -h, 0, 2 * w, 2 * d, 0.126, 0.112, Y);
    for (const s of sides) {
      round(m.ti, s * (w - 0.065), 0, 0, 0.129, 2 * h, d * 2, 0.06);
      round(m.dark, 0, 0, s * (d - 0.042), w * 2 - 0.206, 2 * h, 0.098);
      for (let i = 0; i < 5; i++) screw(-w + 0.253 + ((2 * w - 0.506) * i) / 4, 0.744 * h, s * d, 0.029, s > 0 ? null : [0, PI, 0]);
    }
    for (let j = 0; j < (battery ? 2 : hv ? 3 : 4); j++) {
      const x = battery ? j * 1.039 - 0.526 : hv ? 0.775 * (j - 1) : 0.534 * (j - 1.5);
      block(x * 0.219, 0, 0.431);
      round(m.ti, x, 0, d + 0.034, 0.459, 0.418, 0.061, 0.045);
      plug(x, 0, d + 0.198, 0.178, null, hv ? 3 : 8, hv ? m.orange : m.gold);
      if (hv) {
        disk(m.orange, x, 0, d + 0.486, 0.149, 0.298);
        ring(m.dark, x, 0, d + 0.439, 0.148, 0.014);
        pipe(m.orange, 0.089, [
          [x, 0, d + 0.598],
          [x, -0.037, d + 0.773],
          [x + 0.146, -0.206, d + 0.946],
          [x + 0.504, -0.329, d + 1.018],
        ]);
      }
    }
    block(0.31, 0.398, 0);
    if (battery) {
      for (let j = 0; j < 14; j++) {
        const x = (j - 6.5) * 0.213;
        round(m.ti, x, 0, 0, 0.169, 2 * h - 0.1, 1.613, 0.018);
        for (const s of sides) box(j % 2 ? m.copper : m.al, x, h - 0.035, s * 0.516, 0.182, 0.062, 0.157);
      }
    } else {
      round(m.edge, 0, 0.046, 0, 2 * w - 0.248, 2 * d - 0.213, 0.073, 0.06, Y);
      for (const x of [-0.831, 0, 0.831])
        for (const s of sides) {
          box(m.dark, x, 0.143, s * 0.276, 0.622, 0.1, 0.414);
          for (let i = 0; i < 8; i++) box(hv ? m.copper : m.steel, x - 0.266 + 0.077 * i, 0.114, s * 0.48, 0.032, 0.04, 0.176);
        }
    }
    block(0, 0.941, -0.326);
    // Fenêtre de coupe au-dessus des cellules et canaux de la plaque froide.
    round(battery ? m.cf : m.ti, 0, h + 0.033, battery ? -0.344 : 0, w * 2 - 0.026, d * 2 - (battery ? 0.693 : 0), 0.089, 0.094, Y);
    for (let i = 0; i < 10 + l * 2; i++) {
      const x = (i / (9 + 2 * l) - 0.5) * (2 * w - 0.428);
      box(hv ? m.graphite : m.dark, x, h + 0.126, battery ? -0.343 : 0, 0.071, 0.11, d * 1.784 - (battery ? 0.717 : 0));
    }
    for (const s of sides)
      for (const t of sides) screw(s * (w - 0.126), h + 0.099, (battery ? -0.344 : 0) + t * (d - (battery ? 0.449 : 0.107)), 0.042, Y);
    if (hv) for (const s of sides) union(-w - 0.114, 0, 0.426 * s, 0.129, [0, -PI / 2, 0]);
    return battery
      ? 'Densité des ailettes de la plaque froide au-dessus des cellules'
      : hv
        ? 'Refroidissement de l’étage de puissance et liaisons haute tension'
        : 'Ailettes du calculateur et implantation des connecteurs multipoints';
  }
  if (['wiring', 'sensors', 'hv'].includes(id)) {
    const hv = id === 'hv',
      sensors = id === 'sensors',
      count = hv ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const y = (i - (count - 1) / 2) * (hv ? 0.418 : 0.484),
        x = 1.173 - 0.225 * Math.abs(y);
      const r = hv ? 0.094 : 0.057;
      block(0, y * 0.697, 0);
      const cable = pipe(
        hv ? m.orange : m.rubber,
        r,
        [
          [-1.56, y * 0.72, -0.38],
          [-1.126, y * 0.7, -0.329],
          [-0.594, y * 0.461, -0.214],
          [0.068, y * 0.476, -0.179],
          [0.647, y, 0.028],
          [x, y, 0.336],
          [x, y, 0.527],
        ],
        51
      );
      for (let j = 0; j < 3 + l; j++) collar(m.graphite, cable, 0.19 + 0.058 * j, r * 1.104, 0.053);
      for (const t of [0.059, 0.886]) collar(m.ti, cable, t, r * 1.256, 0.168);
      plug(-1.596, y * 0.72, -0.378, hv ? 0.146 : 0.137, [0, -PI / 2, 0], hv ? 3 : 7, hv ? m.orange : m.blue);
      block(0.486, y * 0.899, 0.255);
      if (sensors) {
        disk(m.steel, x, y, 0.593, 0.135, 0.298);
        disk(m.gold, x, y, 0.743, 0.157, 0.111, null, 6);
        for (let j = 0; j < 6; j++) ring(m.steel, x, y, 0.812 + j * 0.034, 0.091, 0.012);
        disk(m.ti, x, y, 0.949, 0.083, 0.349 + 0.08 * n);
        disk(m.dark, x, y, 1.124 + 0.04 * n, 0.054, 0.047);
      } else plug(x, y, 0.596, hv ? 0.183 : 0.163, null, hv ? 3 : 7, hv ? m.orange : m.red);
    }
    return sensors
      ? 'Portée des sondes filetées et maintien des câbles de mesure'
      : hv
        ? 'Protection des trois phases et colliers de maintien'
        : 'Frettes de protection du faisceau et connecteurs multibroches';
  }
}
