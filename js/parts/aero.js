import {PI, TAU, sides, X, Y, profile} from './kit.js';

// Les profils suivent des sections variables en corde, flèche, incidence et cambrure.
export function aero(k, id, l) {
  const {m, block, at, box, disk, ring, plate, round, patch, loft, rod, pipe, screw} = k,
    n = l / 5;
  function foil(mat, span, section, thickness = 0.11) {
    const sample = (x, t, side) => {
      const [y, z, c, angle, camber] = section(x);
      const h = 5 * thickness * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4);
      const p = c * (side * h - 4 * camber * t * (1 - t)),
        q = c * t;
      return [span * x, y + q * Math.sin(angle) + p * Math.cos(angle), z - q * Math.cos(angle) + p * Math.sin(angle)];
    };
    const points = profile(64, (u, i) => {
      const t = i / 64;
      return [(1 - Math.cos(TAU * t)) / 2, i < 32 ? 1 : -1];
    });
    patch(mat, 64, 52, (u, v, i) => sample(v * 2 - 1, ...points[i]), true);
    for (const s of sides) patch(mat, 32, 1, (u, v) => sample(s, (1 - Math.cos(u * PI)) / 2, 2 * v - 1));
    return sample;
  }
  function seam(mat, sampler, t, r = 0.009, side = 1, lo = -1, hi = 1) {
    pipe(
      mat,
      r,
      profile(25, (u) => sampler(lo + u * (hi - lo), t, side)),
      48,
      8
    );
  }
  // Extrémités de volet et attaches de réglage.
  function stays(a, b, locations) {
    for (const x of locations) {
      const p = a(x, 0.78, 1),
        q = b(x, 0.32, -1);
      rod(m.ti, 0.018, p, q, 0.032);
      screw(...p, 0.026, Y);
      screw(...q, 0.022);
    }
  }
  if (['fw_main', 'fw_gurney', 'fw_end'].includes(id)) {
    const end = id === 'fw_end',
      gurney = id === 'fw_gurney',
      width = end ? 0.87 : gurney ? 1.32 : 2.68;
    const sections = [];
    for (let j = 0; j < 3; j++) {
      block(0, j * 0.32 - 0.14, 0.22 - j * 0.29);
      const sample = foil(
        j === 1 ? m.edge : m.cf,
        width,
        (x) => {
          const a = end ? 0.55 + (0.45 * (1 - x)) / 2 : gurney ? 0.5 - 0.5 * x : Math.abs(x),
            b = a * a;
          const sweep = 0.25 * b + 0.13 * Math.exp(-((a - 0.34) ** 2) / 0.024);
          const rise = 0.28 * b + 0.09 * Math.sin(PI * a * 2.35) - 0.135 - 0.14 * n * Math.sin(PI * a);
          const angle = [0.18, 0.34, 0.44][j] + n * 0.1 + (0.09 + j * 0.06) * Math.sin(PI * a) - 0.16 * b;
          return [
            rise + [0, 0.122, 0.27][j] + j * 0.04 * n * (1 - b),
            0.75 - sweep - [0, 0.562, 0.935][j],
            [0.67, 0.487, 0.405][j] * (1 + 0.18 * n * (1 - b) - 0.2 * b),
            angle,
            0.046 + 0.035 * n,
          ];
        },
        j === 0 ? 0.139 : 0.09
      );
      sections.push(sample);
      if (!j) seam(m.red, sample, 0.075, 0.016);
      if (j === 2) {
        seam(m.white, sample, 0.92, 0.008);
        seam(m.red, sample, 0.98, 0.014);
        if (gurney) {
          block(0, 0.52, -0.54);
          patch(m.ti, 46, 1, (u, v) => {
            const [x, y, z] = sample(2 * u - 1, 0.989, 1);
            return [x, y + v * (0.045 + 0.115 * n), z + v * 0.025];
          });
          for (let i = 0; i < 8 + l; i++) screw(...sample(-0.95 + (1.9 * i) / (7 + l), 0.956, 1), 0.019, Y);
        }
      }
      if (j) stays(sections[j - 1], sample, end ? [-0.82, 0.33, 0.92] : [-0.93, -0.62, -0.23, 0.23, 0.62, 0.93]);
    }
    for (const s of end || gurney ? [-1] : sides) {
      block(s * 0.52, 0.08, -0.02);
      const x = s * width;
      plate(
        m.edge,
        [x, 0, 0],
        [
          [-0.68, -0.02],
          [-0.48, 0.21],
          [0.04, 0.45 + n * 0.12],
          [0.78, 0.65 + n * 0.055],
          [0.92, 0.58],
          [0.72, -0.16],
          [-0.48, -0.16],
        ],
        0.053,
        X,
        0.015
      );
      plate(
        m.red,
        [x + s * 0.031, 0, 0],
        [
          [-0.58, 0.018],
          [-0.4, 0.136],
          [0.8, 0.485],
          [0.82, 0.52],
          [0.05, 0.34],
        ],
        0.006,
        X,
        0
      );
      round(m.cf, x + s * 0.061, -0.14, -0.095, 0.4, 0.047, 1.52, 0.021);
      for (const row of sections) {
        const p = row(s, 0.46, 1);
        screw(x + s * 0.033, p[1], p[2], 0.026, [0, (s * PI) / 2, 0]);
      }
      for (let j = 0; j < (end ? 2 + l : 2); j++) {
        const z = 0.41 - 0.182 * j;
        plate(
          m.cf,
          [x + 0.087 * s, -0.073, z],
          [
            [-0.12, 0.025],
            [0.12, 0.075],
            [0.235, 0.17 + n * 0.1],
            [0.21, 0.065],
            [-0.05, -0.055],
          ],
          0.026,
          X,
          0.006
        );
      }
    }
    if (!end && !gurney) {
      block(0, 0.77, 0.17);
      loft(m.cf, [
        [-0.82, 0, 0.54, 0.32, 0.218],
        [-0.36, 0, 0.43, 0.269, 0.171],
        [0.11, 0, 0.304, 0.191, 0.144],
        [0.36, 0, 0.261, 0.15, 0.13],
        [0.45, 0, 0.25, 0.081, 0.088],
        [0.48, 0, 0.25, 0.02, 0.025],
      ]);
      for (const s of sides) {
        plate(
          m.edge,
          [s * 0.143, 0.067, 0.185],
          [
            [-0.138, -0.18],
            [0.16, -0.15],
            [0.31, 0.28],
            [-0.11, 0.21],
          ],
          0.033,
          X
        );
        pipe(m.red, 0.011, [
          [s * 0.264, 0.612, -0.805],
          [s * 0.188, 0.49, -0.366],
          [s * 0.113, 0.404, 0.05],
          [s * 0.046, 0.354, 0.39],
        ]);
        screw(s * 0.17, 0.18, 0.21, 0.022, X);
      }
    }
    return end
      ? 'Dérive, découpe du pied et cascade de déflecteurs'
      : gurney
        ? 'Hauteur de la lèvre Gurney sur le bord de fuite'
        : 'Profil du plan principal et torsion des deux volets';
  }
  if (id === 'beam_wing') {
    // Aileron de liaison de la génération à effet de sol, échancré sous la sortie centrale.
    const layers = [];
    for (let j = 0; j < 2; j++) {
      block(0, j * 0.51 - 0.2, 0.28 - j * 0.48);
      const f = foil(
        j ? m.edge : m.cf,
        2,
        (x) => {
          const a = x * x,
            dip = Math.exp(-a * 16);
          return [
            0.12 * a - (0.104 + 0.153 * n) * dip + j * (0.161 + 0.128 * n) + 0.042 * Math.cos(x * 7),
            0.53 - (0.108 + 0.174 * n) * a - j * 0.597 + 0.134 * dip,
            [0.715, 0.44][j] * (1 - (0.16 + 0.19 * n) * dip + 0.091 * n),
            (0.246 + j * 0.235 + 0.245 * n) * (1 - 0.3 * a),
            0.064 + 0.05 * n,
          ];
        },
        j ? 0.074 : 0.1
      );
      seam(j ? m.red : m.ti, f, j ? 0.94 : 0.045, j ? 0.012 : 0.009);
      layers.push(f);
    }
    block(0, 0.1, 0);
    const fixings = [0.934, 0.423 + 0.216 * n, 0.143 + 0.074 * n];
    stays(...layers, [...fixings, ...fixings.map((x) => -x)]);
    for (const s of sides) {
      block(s * 0.37, 0.05, -0.11);
      plate(
        m.cf,
        [s * 2, 0.21, -0.105],
        [
          [-0.51, -0.092],
          [-0.24, 0.039],
          [0.217, 0.25],
          [0.63, 0.37 + 0.108 * n],
          [0.668, 0.218],
          [0.443, -0.159],
          [-0.309, -0.247],
        ],
        0.039,
        X
      );
      for (const f of layers) {
        const p = f(s, 0.61, 1);
        screw(2.023 * s, p[1], p[2], 0.033, [0, (s * PI) / 2, 0]);
      }
      block(s * 0.17, -0.41, 0.03);
      const pos = layers[0](s * 0.19, 0.45, -1);
      plate(
        m.edge,
        pos,
        [
          [-0.15, 0.025],
          [0.15, 0.044],
          [0.065, -0.25],
          [0.003, -0.342],
          [-0.093, -0.342],
        ],
        0.041,
        X
      );
      screw(pos[0] + s * 0.02, pos[1] - 0.21, pos[2], 0.025, X);
    }
    return 'Double profil, dégagement central et incidence du plan supérieur';
  }
  if (id === 'rw' || id === 'active') {
    const active = id === 'active',
      w = 1.96;
    block(0, -0.17, 0.16);
    const main = foil(m.cf, w, (x) => [
      0.306 * x ** 4 - 0.28 - 0.23 * n * (1 - x * x),
      0.57 - 0.14 * x * x,
      1.025 - 0.14 * n,
      0.46 - 0.19 * n,
      0.092,
    ]);
    seam(m.red, main, 0.056, 0.016);
    block(0, 0.54, -0.22);
    const flap = foil(m.edge, w - 0.04, (x) => [
      0.24 * x ** 4 + 0.197 - 0.215 * n,
      0.068 * x * x - 0.14,
      0.657 - 0.083 * x * x,
      active ? 0.91 - 0.89 * n : 0.722 - 0.32 * n,
      0.068,
    ]);
    seam(m.white, flap, 0.9, 0.011);
    seam(m.red, flap, 0.985, 0.025);
    for (const s of sides) {
      block(s * 0.52, -0.034, 0);
      const x = s * w;
      plate(
        m.cf,
        [x, 0, 0],
        [
          [-0.45, 0.066],
          [-0.19, 0.385],
          [0.31, 0.75],
          [0.79, 0.92],
          [0.82, 0.21],
          [0.58, -0.54],
          [0.28, -0.99],
          [-0.05, -0.91],
          [-0.412, -0.321],
        ],
        0.053,
        X,
        0.02
      );
      pipe(m.red, 0.025, [
        [x, 0.075, 0.443],
        [x, 0.4, 0.17],
        [x, 0.75, -0.33],
        [x, 0.9, -0.802],
      ]);
      for (const y of [0.054, 0.231, 0.431, 0.68]) screw(x + s * 0.031, y, -0.44, 0.028, [0, (s * PI) / 2, 0]);
      box(m.dark, x + s * 0.032, -0.211, -0.437, 0.04, 0.57, 0.07, [0.42, 0, 0]);
      for (let i = 0; i < 8; i++) box(m.led, x + s * 0.06, -0.431 + i * 0.057, -0.534 + i * 0.025, 0.018, 0.034, 0.033, [0.42, 0, 0]);
      block(s * 0.26, -0.64, 0);
      plate(
        m.edge,
        [s * 0.359, 0, 0],
        [
          [-0.09, -1.314],
          [0.115, -1.313],
          [0.343, -0.12 - n * 0.21],
          [0.063, -0.192 - n * 0.21],
        ],
        0.061,
        X
      );
      round(m.ti, s * 0.36, -1.32, 0, 0.22, 0.059, 0.4, 0.023);
    }
    block(0, 0.38, 0.45);
    loft(m.cf, [
      [-0.49, 0, 0.462 - 0.18 * n, 0.043, 0.053],
      [-0.155, 0, 0.48 - 0.18 * n, 0.095, 0.099],
      [0.35, 0, 0.461 - 0.18 * n, 0.1, 0.11],
      [0.57, 0, 0.413 - 0.18 * n, 0.038, 0.06],
    ]);
    for (const s of sides) rod(m.ti, 0.026, [s * 0.05, 0.43 - 0.18 * n, 0.241], main(s * 0.08, 0.39, 1));
    const a = flap(0, 0.69, 1);
    rod(m.al, 0.037, [0, 0.47 - 0.18 * n, -0.24], a);
    disk(m.gold, ...a, 0.054, 0.16, X);
    return active ? 'Ouverture du volet mobile et course de la biellette' : 'Creux du plan principal et incidence du volet supérieur';
  }
  if (['floor', 'floor_edge', 'diffuser'].includes(id)) {
    const floor = id === 'floor',
      side = id === 'floor_edge',
      w = side ? 0.53 : 1.55,
      d = floor ? 2.45 : side ? 2 : 0.99;
    const base = (u, t) => {
      const a = Math.abs(u),
        lift = Math.max(0, (floor ? t - 0.62 : t) / (floor ? 0.38 : 1));
      const channel = (0.38 + 0.23 * n) * lift ** 1.55 * (0.42 + 0.58 * Math.sqrt(Math.max(0, Math.sin(a * PI))));
      const y = side ? 0.052 * Math.sin(6 * t) + 0.104 * u * u : channel + (floor ? 0.29 * Math.max(0, 1 - t * 6) ** 2 : 0);
      return [u * w * (1 - 0.09 * t), y, d * (1 - 2 * t)];
    };
    // Le diffuseur est présenté depuis la sortie des tunnels.
    const point = (u, t) => {
      const [x, y, z] = base(u, t);
      return [x, y, side || floor ? z : -z];
    };
    at([0, 0, 0], side ? [0, 0.86, 0] : [0.23, 0, PI], () => {
      block(0, side ? 0.41 : -0.41, 0);
      patch(m.cf, 52, 48, (u, v) => point(u * 2 - 1, v));
      if (floor) {
        block(0, 0.43, 0);
        round(m.hot, 0, -0.176, 0, 0.37, 0.075, d * 2, 0.03);
        for (let i = -1; i <= 1; i++) disk(m.ti, 0, -0.217, 1.71 * i, 0.095, 0.02, Y);
      }
      for (const s of side ? [1] : sides) {
        block((side ? s : -s) * 0.33, 0.16, 0);
        const rail = profile(31, (v) => point(s, v));
        pipe(m.edge, 0.035, rail, 50);
        pipe(
          m.red,
          0.012,
          rail.map(([x, y, z]) => [x + s * 0.026, y + 0.014, z]),
          50,
          8
        );
        for (let i = 0; i < (side ? 4 + l : 4); i++) {
          const start = side ? 0.06 + i * 0.098 : 0;
          const x = side ? 0.34 : 0.105 + i * 0.272;
          patch(m.edge, 20, 2, (u, v) => {
            const t = start + u * (side ? 0.19 : floor ? 0.27 : 1),
              q = s * (side ? x + 0.611 * u : x + 0.062 * Math.sin(u * PI));
            const [a, b, c] = point(q, t);
            return [a, b + (side ? 1 : -1) * v * (side ? 0.106 + n * 0.13 : b + 0.19) * (0.32 + 0.68 * Math.sin(u * PI) ** 0.4), c];
          });
        }
        if (!side)
          patch(m.edge, 22, 1, (u, v) => {
            const [x, y, z] = point(s, u);
            return [x, y - (y + 0.18) * v, z];
          });
        if (floor)
          for (let i = 0; i < 3; i++)
            patch(m.cf, 18, 1, (u, v) => {
              const [x, y, z] = point(s * (i * 0.33 + 0.208), 0.61 + 0.39 * u);
              return [x, y - (y + 0.17) * v, z];
            });
        if (side) {
          const strip = profile(28, (v) => {
            const [x, y, z] = point(s, v);
            return [x + 0.095, y + 0.096, z];
          });
          pipe(m.cf, 0.052, strip, 42);
          for (let i = 0; i < 6; i++) rod(m.ti, 0.02, strip[i * 5 + 1], rail[i * 5 + 1]);
        }
      }
    });
    return side
      ? 'Lame de bord de plancher et cascade de petits déflecteurs'
      : floor
        ? 'Gorges Venturi, patin central et rampes arrière'
        : 'Hauteur de sortie et courbure des tunnels du diffuseur';
  }
  if (id === 'mirrors') {
    for (const s of sides) {
      block(s * 0.33, 0.3, 0);
      round(m.cf, s * 0.91, 0, 0, 1.302, 0.44, 0.28, 0.126);
      round(m.rubber, s * 0.91, 0.014, 0.141, 1.19, 0.368, 0.04, 0.108);
      round(m.glass, s * 0.91, 0.014, 0.168, 1.127, 0.32, 0.019, 0.09);
      block(0, -0.37, -0.34);
      pipe(m.edge, 0.044, [
        [s * 0.22, -0.63, 0],
        [s * 0.255, -0.264, -0.04],
        [s * 0.59, -0.193, -0.06],
        [s * 1.52, -0.234, -0.07],
      ]);
      rod(m.cf, 0.036, [s * 0.407, -0.18, 0], [s * 0.79, -0.67, -0.23], 0.078);
      for (let j = 0; j <= l; j++) box(m.cf, s * (0.42 + j * 0.176), -0.28, -0.05, 0.02, 0.14, 0.236, [0, s * 0.49, 0]);
      pipe(m.red, 0.015, [
        [s * 0.315, 0.196, 0],
        [s * 1.37, 0.228, 0],
        [s * 1.55, 0.144, 0],
      ]);
    }
    return 'Coques profilées et guides d’air sous les rétroviseurs';
  }
  if (id === 'airbox' || id === 'brake_ducts' || id === 'sidepods') {
    const air = id === 'airbox',
      duct = id === 'brake_ducts';
    const scales = air ? [0.9, 1, 1] : duct ? [0.72, 1.13, 0.77] : [1.18, 0.658, 1.33];
    for (const s of air || duct ? [1] : sides)
      at(
        [air || duct ? 0 : s * 1.348, 0, 0],
        null,
        () => {
          const opening = (u, v) => {
            const t = u * TAU,
              c = Math.cos(t),
              h = Math.sin(t),
              a = air ? 0.26 : duct ? 0.07 : 0.0;
            const x = Math.sign(c) * Math.abs(c) ** 0.63 * (1 - h * a),
              y = Math.sign(h) * Math.abs(h) ** 0.68;
            const radius = 1 - 0.094 * v - 0.088 * n * v;
            return [
              x * radius * (0.86 - 0.12 * n),
              y * (air ? 0.74 : duct ? 0.7 : 0.516) * radius - (air ? 0 : 0.19 * x) + v * 0.095,
              1.06 - 0.29 * v - 0.14 * x,
            ];
          };
          block(s * 0.28, 0.104, 0.45);
          patch(m.cf, 52, 5, opening, true);
          pipe(
            m.edge,
            0.05,
            profile(53, (u) => opening(u, 0)),
            80
          );
          pipe(
            m.red,
            0.014,
            profile(30, (u) => opening(0.055 + u * 0.396, 0)).map(([x, y, z]) => [x, y + 0.035, z + 0.026]),
            44
          );
          patch(
            m.dark,
            52,
            3,
            (u, v) => {
              const [x, y, z] = opening(u, 1);
              return [x * (1 - v), y * (1 - v), z - 1.42 * v];
            },
            true
          );
          for (const x of air ? [-0.32, 0.32] : [0]) box(m.cf, x, 0.024, 0.72, 0.041, air ? 1.32 : duct ? 1.35 : 0.98, 0.58, [0, 0.06, 0]);
          if (duct) {
            block(0, 0, -0.47);
            pipe(m.cf, 0.343, [
              [0, 0.03, 0.451],
              [0.3, 0.07, -0.12],
              [0.87, -0.31, -0.42],
              [0.94, -0.92, -0.536],
            ]);
            for (let i = 0; i < 2 + l; i++) box(m.ti, 0.21, -0.32 + 0.155 * i, 0.807, 0.61, 0.022, 0.31, [0.31, 0, 0]);
            ring(m.ti, 0.94, -0.917, -0.536, 0.34, 0.026, Y);
          } else {
            block(0, -0.17, -0.48);
            loft(
              m.cf,
              [
                [-1.85, 0.047, -0.36, 0.19, 0.175],
                [-1.49, 0.07, -0.32, 0.35, 0.3],
                [-0.63, 0.14, -0.176, 0.58, 0.46],
                [-0.11, 0.055, 0.011, 0.743, 0.58],
                [0.49, 0, 0.032, 0.819 - 0.085 * n, air ? 0.703 : 0.5],
                [0.81, 0, 0.04, 0.78 - 0.1 * n, air ? 0.66 : 0.421],
              ],
              false
            );
            if (!air) {
              loft(m.edge, [
                [-1.87, 0, -0.59, 0.204, 0.088],
                [-0.948, 0.095, -0.55, 0.514, 0.345],
                [0.2, 0.176, -0.65, 0.552 - 0.281 * n, 0.29],
                [0.93, 0, -0.666, 0.727 - 0.16 * n, 0.076],
                [1.276, 0, -0.579, 0.738, 0.036],
              ]);
              for (let i = 0; i < 4 + l; i++) box(m.edge, 0.16, 0.48 - 0.026 * i, 0.253 - i * 0.115, 0.79, 0.05, 0.077, [0.39, 0.14, 0]);
            }
          }
        },
        [s * scales[0], scales[1], scales[2]]
      );
    return air
      ? 'Section de l’entrée d’air et séparation des trois conduits'
      : duct
        ? 'Section et guides du conduit de frein'
        : 'Découpe de l’entrée et creusement de la partie basse des pontons';
  }
  if (id === 'nose' || id === 'engine_cover' || id === 'cooling') {
    if (id === 'nose') {
      block(0, 0.28, -0.36);
      loft(m.cf, [
        [-1.93, 0, 0.23, 0.64, 0.418, 0.38],
        [-1.78, 0, 0.23, 0.65, 0.424, 0.38],
        [-0.87, 0, 0.211, 0.556, 0.371],
        [-0.12, 0, 0.156, 0.444, 0.344],
        [0.83, 0, -0.081, 0.366 - 0.092 * n, 0.276],
        [1.42, 0, -0.22, 0.301 - 0.09 * n, 0.185],
        [1.73, 0, -0.294, 0.211 - 0.065 * n, 0.15],
        [1.841, 0, -0.322, 0.116, 0.07],
        [1.87, 0, -0.34, 0.01, 0.01],
      ]);
      for (const s of sides) {
        pipe(m.red, 0.026, [
          [s * 0.33, 0.643, -1.815],
          [s * 0.222, 0.496, -0.13],
          [s * (0.124 - 0.046 * n), 0.15, 0.91],
          [s * 0.075, -0.121, 1.73],
        ]);
        block(s * 0.24, -0.27, 0.15);
        plate(
          m.edge,
          [s * 0.187, -0.4, 1.1],
          [
            [-0.209, 0.083],
            [0.45, 0.24],
            [0.14, -0.219],
            [-0.18, -0.173],
          ],
          0.058,
          X
        );
        screw(s * 0.222, -0.44, 1.18, 0.036, X);
      }
      return 'Affinement du museau et dégagement entre les pylônes';
    }
    at([0, 0, 0], [0, 1.58, 0], () => {
      block(0, -0.29, 0.19);
      const sections = [
        [-2, 0, -0.296, 0.205, 0.251],
        [-1.58, 0, -0.14, 0.296, 0.414],
        [-0.82, 0, -0.014, 0.546 - 0.214 * n, 0.588],
        [0.18, 0, 0.151, 0.786 - 0.156 * n, 0.755],
        [1.16, 0, 0.229, 0.836, 0.83],
        [1.58, 0, 0.244, 0.74, 0.799],
      ];
      loft(m.cf, sections, false);
      block(0, 0.396, -0.38);
      plate(
        m.edge,
        [0, 0.38, -0.14],
        [
          [-1.47, 0.65],
          [-0.96, 0.68],
          [1.73, 0.315],
          [1.754, -0.654],
          [0.53, -0.216],
          [-0.95, 0.01],
        ],
        0.043,
        X
      );
      pipe(m.red, 0.022, [
        [0, 1.051, 1.08],
        [0, 0.952, 0.33],
        [0, 0.69, -1.871],
      ]);
      for (const s of sides) {
        block(0, 0.085, -s * 0.37);
        // Les lèvres suivent le rayon de la carrosserie entre deux couples.
        const surface = (z, t, d) => {
          const j = sections.findIndex((row) => row[0] >= z),
            a = sections[j - 1],
            b = sections[j];
          const f = (z - a[0]) / (b[0] - a[0]),
            mix = (i) => a[i] * (1 - f) + b[i] * f;
          return [s * (mix(3) + d) * Math.cos(t) ** 0.61, mix(2) + (mix(4) + d) * Math.sin(t) ** 0.61, z];
        };
        for (let i = 0; i < (id === 'cooling' ? 7 + l : 4); i++) {
          const point = (u, v) => surface(1.462 - i * 0.171 - 0.257 * u - 0.123 * v, 0.913 - 0.755 * u, 0.012 + 0.042 * v);
          patch(m.dark, 12, 2, point);
          pipe(
            m.cf,
            0.027,
            profile(12, (u) => point(u, 1)),
            15
          );
        }
      }
    });
    return id === 'cooling'
      ? 'Nombre et découpe des ouïes sur les flancs du capot'
      : 'Profil de la dérive et resserrement du capot vers la boîte';
  }
}
