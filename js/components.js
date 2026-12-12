/* Maquettes paramétriques du comparateur de R&D, de Série à Mk V. */
import {assembly} from './parts/kit.js';
import {aero} from './parts/aero.js';
import {chassis} from './parts/chassis.js';
import {transmission} from './parts/transmission.js';
import {power} from './parts/power.js';
import {systems} from './parts/systems.js';
import {controls} from './parts/controls.js';

export function component(id, level) {
  const k = assembly();
  for (const build of [aero, chassis, transmission, power, systems, controls]) {
    const feature = build(k, id, level);
    if (feature) return k.finish(feature);
  }
  throw Error('Maquette absente pour ' + id);
}
