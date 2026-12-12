/* node scripts/test-parts.mjs avec Node 22.15+ sans navigateur ni GPU. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import '../js/manager.js';

// Reproduit la seule entrée de l’importmap du navigateur.
registerHooks({
  resolve(name, context, next) {
    if (name === 'three') return {url: new URL('../assets/vendor/three.module.min.js', import.meta.url).href, shortCircuit: true};
    return next(name, context);
  },
});
const {component} = await import('../js/components.js');
const {RD_PARTS, MAX_LV} = globalThis.F1.manager;
const stats = [];
for (const {id} of RD_PARTS) {
  const shapes = new Set();
  for (let level = 0; level <= MAX_LV; level++) {
    const label = `${id} / ${level}`;
    const obj = component(id, level);
    const {feature, expand, dispose} = obj.userData;
    assert.ok(feature?.trim(), label);
    const hash = createHash('sha256');
    let triangles = 0,
      draws = 0;
    obj.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const {attributes, index} = mesh.geometry;
      for (const [key, attr] of Object.entries(attributes)) {
        if (!attr.array.every(Number.isFinite)) assert.fail(label + ' ' + key);
      }
      assert.ok(index.count > 0 && index.count % 3 === 0 && index.array.every((i) => i < attributes.position.count), label);
      hash.update(attributes.position.array);
      triangles += index.count / 3;
      draws++;
    });
    shapes.add(hash.digest('hex'));
    assert.ok(triangles > 0, label);
    const groups = obj.children[0].children;
    expand(1);
    const positions = new Set(groups.map((o) => o.position.toArray().join(',')));
    assert.ok(positions.size > 1, label + ' sans séparation');
    expand(0);
    assert.ok(
      groups.every((o) => o.position.lengthSq() === 0),
      label
    );
    stats.push({id, level, triangles, draws});
    dispose();
  }
  assert.equal(shapes.size, MAX_LV + 1, id + ' doit changer de géométrie à chaque niveau');
}
console.log(RD_PARTS.length, 'pièces /', stats.length, 'géométries contrôlées');
for (const field of ['triangles', 'draws']) console.log(field, stats.sort((a, b) => b[field] - a[field])[0]);
