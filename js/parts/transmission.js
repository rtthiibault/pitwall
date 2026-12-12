import {PI, TAU, sides, X, Y, profile, radial} from './kit.js';

export function transmission(k, id, l) {
  const {m, block, at, box, disk, ring, plate, round, patch, turn, bore, rod, pipe, screw, flange, union} = k,
    n = l / 5;
  // Denture droite, flancs resserrés au sommet. Le module reste commun aux deux arbres.
  function gear(z, teeth, module, d, metal, cut = false) {
    const r = (teeth * module) / 2,
      step = TAU / teeth,
      outline = [],
      holes = [];
    radial(teeth, (x, y, a) => {
      for (const [t, h] of [
        [-0.36, -1.15],
        [-0.23, 0.04],
        [-0.122, 0.96],
        [0.122, 0.96],
        [0.23, 0.04],
        [0.36, -1.15],
      ]) {
        outline.push([(r + h * module) * Math.cos(a + step * t), (r + h * module) * Math.sin(a + step * t)]);
      }
    });
    if (cut) radial(6, (x, y) => holes.push([x * r * 0.641, y * r * 0.641, r * 0.137]));
    plate(metal, [0, 0, z], outline, d, null, 0, holes);
    disk(m.graphite, 0, 0, z, r * 0.422, d + 0.013, null, 24);
    disk(m.steel, 0, 0, z, r * 0.273, d + 0.026, null, 24);
  }
  if (['gearbox_p', 'gearbox_rel', 'ratios'].includes(id)) {
    const ratios = id === 'ratios',
      casework = id === 'gearbox_rel';
    const pitch = 0.047,
      d = 0.218 - 0.048 * n;
    at([0, 0, 0], casework ? [0, PI / 2, 1.08, 'YXZ'] : X, () => {
      for (const s of sides) {
        block(0, casework ? 0.14 * s : 0.395 * s, casework ? 0.496 * s : 0);
        const y = s * 0.47;
        at([0, y, 0], null, () => {
          disk(m.steel, 0, 0, 0, 0.117, 3.8);
          for (let j = 0; j < 8; j++) {
            const t = 13 + j + (ratios && j < 3 ? Math.round(n * 1.95) : 0);
            const teeth = s === 1 ? 40 - t : t,
              z = (j - 3.5) * 0.394;
            at([0, 0, z], [0, 0, s === 1 ? PI / 2 + PI / teeth : -PI / 2], () => {
              gear(0, teeth, pitch, d, j % 2 ? m.ti : m.steel, teeth >= 20);
            });
            if (j % 2 === 0) {
              disk(m.graphite, 0, 0, z + 0.197, 0.253, 0.106);
              ring(m.hot, 0, 0, z + 0.197, 0.249, 0.018);
              radial(8, (c, b, a) => box(m.al, c * 0.216, b * 0.216, z + 0.2, 0.081, 0.082, 0.211, [0, 0, a]));
            }
          }
          for (const j of sides) {
            bore(m.ti, 0, 0, 1.63 * j, 0.332, 0.119, 0.133);
            bore(m.dark, 0, 0, 1.706 * j, 0.252, 0.14, 0.046);
            bore(m.al, 0, 0, 1.742 * j, 0.173, 0.121, 0.046);
          }
        });
      }
      if (ratios) return;
      // Carter présenté ouvert du côté des arbres, avec ses nervures et fourchettes.
      block(0, casework ? 0.64 : 0, casework ? -0.21 : -0.62);
      const shell = (z, t, d) => [Math.cos(t) * (0.719 + d), Math.sin(t) * (1.203 - 0.109 * z + d), z];
      patch(m.cf, 30, 8, (u, v) => shell((v - 0.5) * 3.31, (u - 0.5) * PI, 0));
      for (let j = 0; j < (casework ? 5 + l : 5); j++) {
        const z = 1.557 * ((2 * j) / (casework ? 4 + l : 4) - 1);
        pipe(
          m.edge,
          0.035 + 0.017 * n,
          profile(24, (u) => shell(z, (u - 0.5) * PI, 0.011)),
          28
        );
      }
      for (const s of sides) {
        block(0.384 * s, 0, 0);
        const rim = profile(37, (u) => [0.719 * Math.cos(TAU * u), (1.241 - 0.156 * s) * Math.sin(TAU * u)]);
        plate(m.graphite, [0, 0, s * 1.599], rim, 0.095, null, 0.009, [
          [0, 0.47, 0.288],
          [0, -0.47, 0.288],
        ]);
        radial(12, (x, y) => screw(0.67 * x, (1.163 - s * 0.152) * y, s * 1.663, 0.037, s < 0 ? [0, PI, 0] : null));
      }
      block(0, casework ? -0.379 : 0.39, 0.39);
      disk(m.steel, -0.619, 0.571, 0, 0.061, 3.249);
      for (let i = 0; i < 4; i++) {
        const z = (i - 1.5) * 0.788;
        disk(m.ti, -0.619, 0.571, z, 0.108, 0.19);
        pipe(
          m.gold,
          0.044,
          profile(19, (u) => [-0.293 * Math.sin(u * PI), 0.47 + 0.293 * Math.cos(u * PI), z])
        );
        rod(m.ti, 0.046, [-0.627, 0.571, z], [-0.292, 0.491, z]);
      }
      union(-0.619, 0.571, 1.69, 0.097);
    });
    return ratios
      ? 'Étagement des huit paires de pignons et largeur des dentures'
      : casework
        ? 'Renforts transversaux du carter de boîte et portées des arbres'
        : 'Largeur des pignons et dégagement autour des crabots';
  }
  if (id === 'diff') {
    block(0, 0, -0.54);
    const count = 51;
    bore(m.steel, 0, 0, -0.337, 0.971, 0.605, 0.183, null, 80);
    radial(count, (x, y, a) => box(m.ti, 0.991 * x, 0.991 * y, -0.335, 0.115, 0.067, 0.211, [0.34, 0, a, 'ZXY']));
    flange(0, 0, -0.234, 0.819, 12, null, 0.042);
    block(0, 0, 0);
    for (const s of sides) {
      bore(m.graphite, 0, 0, s * 0.381, 0.658, 0.188, 0.139);
      flange(0, 0, s * 0.46, 0.537, 10, s < 0 ? [0, PI, 0] : null);
      disk(m.steel, 0, 0, s * 0.516, 0.278, 0.154);
      bore(m.ti, 0, 0, s * 0.692, 0.222, 0.138, 0.33);
    }
    radial(6, (x, y, a) => box(m.ti, x * 0.559, y * 0.559, 0, 0.146, 0.11 + 0.086 * n, 0.784, [0, 0, a - 0.15]));
    block(0, 0.64, 0);
    disk(m.steel, 0, 0, 0, 0.099, 1.035, X);
    for (const s of sides) {
      gear(s * 0.235, 21, 0.037, 0.103, m.hot);
      at([s * 0.284, 0, 0], X, () => gear(0, 15, 0.034, 0.099, m.steel));
    }
    return 'Section des ponts de la cage autour des satellites du différentiel';
  }
  if (id === 'clutch' || id === 'launch') {
    const launch = id === 'launch',
      gap = 0.137 - 0.028 * n;
    at([0, 0, 0], [0, 0.51, 0], () => {
      block(-0.52, 0, 0);
      bore(m.steel, 0, 0, -0.59, 0.857, 0.191, 0.132);
      disk(m.ti, 0, 0, 0, 0.206, 1.47, null, 24);
      radial(12, (x, y, a) => {
        box(m.ti, x * 0.199, y * 0.199, 0, 0.059, 0.054, 1.447, [0, 0, a]);
        box(m.hot, x * 0.8, y * 0.8, -0.012, 0.108, 0.094, 1.144, [0, 0, a]);
      });
      for (let j = -3; j <= 3; j++) {
        block(j * 0.172, 0, j * 0.093);
        const z = j * gap;
        bore(j % 2 ? m.graphite : m.steel, 0, 0, z, 0.764, 0.212, gap * 0.92);
        radial(12, (x, y, a) => box(j % 2 ? m.graphite : m.steel, x * 0.753, y * 0.753, z, 0.106, 0.161, gap * 0.93, [0, 0, a + 0.262]));
      }
      for (const s of sides) bore(m.ti, 0, 0, s * (0.488 + 3.5 * gap) * 0.5, 0.736, 0.261, 0.488 - 3.5 * gap);
      block(0.792, 0, 0.413);
      bore(m.graphite, 0, 0, 0.538, 0.874, 0.632, 0.104);
      flange(0, 0, 0.602, 0.79, 12, null, 0.047);
      radial(18, (x, y, a) => {
        at([0, 0, 0], [0, 0, a], () => {
          plate(
            m.steel,
            [0, 0, 0.646],
            [
              [0.281, -0.042],
              [0.697, -0.105],
              [0.697, 0.105],
              [0.281, 0.042],
            ],
            0.052,
            [0, 0.235 + 0.059 * n, 0],
            0.004
          );
        });
      });
      bore(m.ti, 0, 0, 0.643, 0.327, 0.216, 0.129);
      if (launch) {
        block(1.412, 0, 0.71);
        bore(m.al, 0, 0, 0.779, 0.309, 0.228, 0.215);
        bore(m.ti, 0, 0, 1, 0.465, 0.215, 0.292);
        flange(0, 0, 1.157, 0.403, 8);
        union(0, 0.538, 0.973, 0.119, Y);
        pipe(m.dark, 0.037, [
          [0, 0.616, 0.971],
          [0, 0.827, 0.946],
          [-0.175, 0.93, 0.612],
          [-0.551, 0.951, 0.344],
        ]);
      }
    });
    return launch
      ? 'Course de la butée hydraulique et inclinaison du diaphragme'
      : 'Épaisseur de la pile de disques en carbone et des plateaux';
  }
  if (id === 'driveshafts') {
    disk(m.cf, 0, 0, 0, 0.131 - 0.034 * n, 3.051, X);
    for (const s of sides) {
      block(s * 0.512, 0, 0);
      at([s * 1.419, 0, 0], [0, (s * PI) / 2, 0], () => {
        turn(m.rubber, 0, 0, 0, [
          [0.13, -0.41],
          [0.15, -0.366],
          [0.23, -0.241],
          [0.261, 0.006],
          [0.248, 0.101],
        ]);
        for (let i = 0; i < 5; i++) ring(m.grip, 0, 0, i * 0.078 - 0.294, 0.17 + i * 0.022, 0.043);
        ring(m.steel, 0, 0, -0.368, 0.153, 0.016);
        bore(m.steel, 0, 0, 0.151, 0.323, 0.124, 0.224);
        flange(0, 0, 0.274, 0.25, 6);
        disk(m.ti, 0, 0, 0.356, 0.126, 0.42);
        radial(18, (c, b, a) => box(m.al, 0.127 * c, 0.127 * b, 0.436, 0.027, 0.02, 0.254, [0, 0, a]));
      });
    }
    return 'Section de l’arbre entre les deux joints homocinétiques';
  }
}
