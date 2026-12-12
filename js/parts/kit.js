/* Géométrie de l'atelier. X transversal, Y vertical, Z vers l'avant.
   Les pièces tournées et les profilés sont définis le long de Z. */
import * as T from 'three';
export const PI = Math.PI,
  TAU = 2 * PI,
  sides = [-1, 1],
  X = [0, PI / 2, 0],
  Y = [-PI / 2, 0, 0];
export const V = (...p) => new T.Vector3(...p);
export const radial = (count, fn, offset = 0) => {
  for (let i = 0; i < count; i++) {
    const a = offset + (i * TAU) / count;
    fn(Math.cos(a), Math.sin(a), a, i);
  }
};
export const profile = (count, f) => Array.from({length: count}, (_, i) => f(i / (count - 1), i));
const signed = (a, p) => Math.sign(a) * Math.pow(Math.abs(a), p);

// Sergé 2/2. Les reflets varient avec l'orientation des mèches.
function weave() {
  const size = 128,
    data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x + y) / 16,
        v = (x - y + size) / 16;
      const warp = (Math.floor(u) + Math.floor(v)) % 4 < 2;
      const t = warp ? u : v,
        g = Math.sin((t - Math.floor(t)) * PI);
      const k = 94 + g * (warp ? 147 : 78) + 13 * Math.cos(t * TAU * 5);
      data.set([k, k, k, 255], 4 * (x + y * size));
    }
  const tex = new T.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
function palette() {
  const fabric = weave();
  const mat = (color, metalness = 0.7, roughness = 0.29, map = null) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      map,
      side: T.DoubleSide,
    });
  const lamp = (color) => new T.MeshBasicMaterial({color, side: T.DoubleSide});
  return {
    cf: mat(0x3e4652, 0.49, 0.35, fabric),
    edge: mat(0x273342, 0.45, 0.32, fabric),
    dark: mat(0x161b22, 0.46, 0.38),
    rubber: mat(0x1d2126, 0.03, 0.69),
    grip: mat(0x33363a, 0.12, 0.58),
    al: mat(0xe4e9ec, 0.83, 0.23),
    steel: mat(0xa6b2be, 0.86, 0.27),
    ti: mat(0x777e8b, 0.76, 0.35),
    graphite: mat(0x46484e, 0.55, 0.44),
    ceramic: mat(0xa39e92, 0.27, 0.54),
    gold: mat(0xdca25a, 0.79, 0.24),
    copper: mat(0xc97948, 0.8, 0.29),
    hot: mat(0x9c7961, 0.8, 0.35),
    violet: mat(0x6a627f, 0.78, 0.28),
    blue: mat(0x1870a6, 0.65, 0.26),
    red: mat(0xdb1427, 0.35, 0.23),
    white: mat(0xe2e7ec, 0.36, 0.33),
    orange: mat(0xf06512, 0.24, 0.46),
    glass: mat(0xa5ccdf, 0.94, 0.13),
    screen: mat(0x07121e, 0.2, 0.24),
    cyan: lamp(0x6deaff),
    green: lamp(0x4bec9e),
    led: lamp(0xff3434),
  };
}
export function assembly() {
  const m = palette(),
    frame = new T.Matrix4(),
    parts = [],
    cache = new Map();
  let current;
  const geometry = (k, create) => {
    if (!cache.has(k)) cache.set(k, create());
    return cache.get(k);
  };
  function block(x = 0, y = 0, z = 0) {
    current = {motion: V(x, y, z), bins: new Map()};
    parts.push(current);
  }
  function transform(pos, rot, scale) {
    const q = rot?.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...(rot || [])));
    return new T.Matrix4().compose(V(...pos), q, V(...(scale || [1, 1, 1])));
  }
  function at(pos, rot, fn, scale) {
    const previous = frame.clone();
    frame.multiply(transform(pos, rot, scale));
    fn();
    frame.copy(previous);
  }
  function mesh(mat, g, pos = [0, 0, 0], rot, scale) {
    if (!current.bins.has(mat)) current.bins.set(mat, []);
    const matrix = frame.clone().multiply(transform(pos, rot, scale));
    current.bins.get(mat).push([g, matrix]);
  }
  function box(mat, x, y, z, w, h, d, rot) {
    mesh(
      mat,
      geometry('box', () => new T.BoxGeometry()),
      [x, y, z],
      rot,
      [w, h, d]
    );
  }
  function disk(mat, x, y, z, r, d, rot, N = 36) {
    const g = geometry('d' + N, () => new T.CylinderGeometry(1, 1, 1, N).rotateX(PI / 2));
    mesh(mat, g, [x, y, z], rot, [r, r, d]);
  }
  function ring(mat, x, y, z, r, t, rot, N = 48) {
    const g = geometry('o' + [t / r, N], () => new T.TorusGeometry(1, t / r, 8, N));
    mesh(mat, g, [x, y, z], rot, [r, r, r]);
  }
  function ball(mat, x, y, z, w, h = w, d = w, rot) {
    mesh(
      mat,
      geometry('sphere', () => new T.SphereGeometry(1, 24, 14)),
      [x, y, z],
      rot,
      [w, h, d]
    );
  }
  function path2(points) {
    return new T.Shape(points.map((p) => new T.Vector2(...p)));
  }
  function plate(mat, pos, points, d, rot, b = 0.009, holes = []) {
    const shape = path2(points);
    for (const hole of holes) {
      if (Array.isArray(hole[0])) shape.holes.push(path2(hole));
      else shape.holes.push(new T.Path().absarc(...hole, 0, TAU, true));
    }
    const bevel = Math.min(d * 0.34, b);
    const g = new T.ExtrudeGeometry(shape, {
      depth: d - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelSegments: 2,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 8,
    });
    mesh(mat, g.translate(0, 0, bevel - d * 0.5), pos, rot);
  }
  function round(mat, x, y, z, w, h, d, r = 0.055, rot) {
    const a = w / 2,
      b = h / 2,
      c = Math.min(r, a * 0.92, b * 0.92),
      points = [];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= 4; j++) {
        const t = ((i + j / 4) * PI) / 2;
        points.push([(i === 0 || i === 3 ? a - c : c - a) + c * Math.cos(t), (i < 2 ? b - c : c - b) + c * Math.sin(t)]);
      }
    plate(mat, [x, y, z], points, d, rot, Math.min(0.013, c * 0.24));
  }
  // Surface paramétrique. Le raccord des anneaux est commun aux deux côtés.
  function patch(mat, nu, nv, fn, loop = false, pos, rot) {
    const vertices = [],
      indices = [],
      stride = loop ? nu : nu + 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i < stride; i++) vertices.push(...fn(i / nu, j / nv, i, j));
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = i + j * stride,
          b = ((i + 1) % stride) + j * stride;
        indices.push(a, b, a + stride, b, b + stride, a + stride);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    mesh(mat, g, pos, rot);
  }
  function turn(mat, x, y, z, sections, rot, N = 56) {
    patch(
      mat,
      N,
      sections.length - 1,
      (u, v, i, j) => {
        const [r, h] = sections[j];
        return [r * Math.cos(TAU * u), r * Math.sin(TAU * u), h];
      },
      true,
      [x, y, z],
      rot
    );
  }
  function bore(mat, x, y, z, r, inside, d, rot, N = 48) {
    const h = d / 2,
      b = Math.min(0.012, h * 0.32, (r - inside) * 0.3);
    turn(
      mat,
      x,
      y,
      z,
      [
        [r - b, -h],
        [r, -h + b],
        [r, h - b],
        [r - b, h],
        [inside + b, h],
        [inside, h - b],
        [inside, -h + b],
        [inside + b, -h],
        [r - b, -h],
      ],
      rot,
      N
    );
  }
  // Sections [z, centre x, centre y, demi-largeur, demi-hauteur, exposant].
  function loft(mat, sections, closed = true, N = 32) {
    const arr = sections.slice();
    if (closed) {
      const cap = (s) => [...s.slice(0, 3), 0, 0];
      arr.unshift(cap(arr[0]));
      arr.push(cap(arr.at(-1)));
    }
    patch(
      mat,
      N,
      arr.length - 1,
      (u, v, i, j) => {
        const [z, x, y, w, h, p = 0.61] = arr[j],
          t = u * TAU;
        return [x + w * signed(Math.cos(t), p), y + h * signed(Math.sin(t), p), z];
      },
      true
    );
  }
  function rod(mat, r, a, b, width = r, N = 16) {
    const delta = V(...b).sub(V(...a));
    const q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), delta.clone().normalize());
    const g = geometry('shaft' + N, () => new T.CylinderGeometry(1, 1, 1, N).rotateX(PI / 2));
    mesh(
      mat,
      g,
      V(...a)
        .addScaledVector(delta, 0.5)
        .toArray(),
      q,
      [r, width, delta.length()]
    );
  }
  function pipe(mat, r, points, steps = points.length * 5, N = 12) {
    const curve = new T.CatmullRomCurve3(points.map((p) => V(...p)));
    mesh(mat, new T.TubeGeometry(curve, steps, r, N, false));
    return curve;
  }
  function collar(mat, curve, t, r, w) {
    const pos = curve.getPointAt(t),
      axis = curve.getTangentAt(t);
    const q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), axis);
    disk(mat, ...pos.toArray(), r, w, q, 24);
  }
  function screw(x, y, z, r = 0.035, rot, mat = m.al) {
    at([x, y, z], rot, () => {
      disk(mat, 0, 0, 0, r, 0.5 * r, null, 12);
      disk(m.dark, 0, 0, r * 0.26, 0.55 * r, 0.05 * r, null, 6);
    });
  }
  function flange(x, y, z, r, count = 6, rot, size = 0.034) {
    at([x, y, z], rot, () => radial(count, (a, b) => screw(a * r, b * r, 0, size)));
  }
  function union(x, y, z, r = 0.12, rot, mat = m.blue) {
    at([x, y, z], rot, () => {
      disk(m.ti, 0, 0, 0, r * 0.72, r * 2.7);
      disk(mat, 0, 0, r * 0.22, r, r * 0.87, null, 6);
      disk(m.al, 0, 0, r * 0.82, r * 0.75, r * 0.24);
      disk(m.dark, 0, 0, r * 1.35, r * 0.47, 0.012);
    });
  }
  // Une passe par matériau et par groupe mobile, même avec des centaines de fixations.
  function finish(feature) {
    const root = new T.Group(),
      body = new T.Group();
    root.add(body);
    for (const {motion, bins} of parts) {
      if (!bins.size) continue;
      const group = new T.Group();
      group.userData.move = motion;
      body.add(group);
      for (const [mat, entries] of bins) {
        const positions = [],
          normals = [],
          uv = [],
          indices = [];
        const v = V(),
          normal = V(),
          nm = new T.Matrix3();
        for (const [g, matrix] of entries) {
          const base = positions.length / 3,
            a = g.attributes,
            flip = matrix.determinant() < 0;
          nm.getNormalMatrix(matrix);
          for (let i = 0; i < a.position.count; i++) {
            v.fromBufferAttribute(a.position, i).applyMatrix4(matrix);
            normal.fromBufferAttribute(a.normal, i).applyNormalMatrix(nm);
            positions.push(v.x, v.y, v.z);
            normals.push(normal.x, normal.y, normal.z);
            if (mat.map) uv.push((v.x + 0.48 * v.z) * 2.8, (v.y - 0.86 * v.z) * 2.8);
          }
          const idx = g.index?.array;
          for (let i = 0; i < (idx?.length ?? a.position.count); i += 3) {
            const a0 = base + (idx ? idx[i] : i),
              b = base + (idx ? idx[i + 1] : i + 1),
              c = base + (idx ? idx[i + 2] : i + 2);
            indices.push(a0, flip ? c : b, flip ? b : c);
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
        if (mat.map) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
        g.setIndex(indices);
        group.add(new T.Mesh(g, mat));
      }
    }
    body.position.sub(new T.Box3().setFromObject(body).getCenter(V()));
    root.userData.feature = feature;
    root.userData.expand = (amount) => {
      for (const group of body.children) group.position.copy(group.userData.move).multiplyScalar(amount);
    };
    root.userData.dispose = () => {
      body.traverse((o) => o.geometry?.dispose());
      m.cf.map.dispose();
      for (const material of Object.values(m)) material.dispose();
      root.removeFromParent();
    };
    return root;
  }
  block();
  return {m, block, at, box, disk, ring, ball, plate, round, patch, turn, bore, loft, rod, pipe, collar, screw, flange, union, finish};
}
