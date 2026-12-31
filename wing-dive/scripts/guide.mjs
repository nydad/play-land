import { readFileSync } from 'node:fs';
import { Flight } from '../src/sim/flight.js';
import { encodePose, HZ, WIDTH } from '../src/sim/formation.js';
import { installContacts, settlement } from '../src/sim/settlement.js';
import { bindRelief, Relief } from '../src/sim/dem.js';
import { World } from '../src/sim/world.js';
const routes = JSON.parse(readFileSync(new URL('./lines.json', import.meta.url)));

// Stick positions are sampled on the same clock as the player's substeps.
// Reject paths when any geometry or flight-model edit makes them obsolete.
export function record(id, { dem, shade }) {
  const world = bindRelief(new World(id), new Relief(dem));
  installContacts(world, settlement(world, shade).features);
  const f = new Flight(world, { autoDeploy: false });
  const route = routes[id];
  const data = new Int16Array(132 * HZ * WIDTH);
  let n = 0;
  f.start();
  for (let i = 0; i < 130 * 120 && !f.impact; i++) {
    if (i === Math.round(route.deploy * 120)) f.deploy();
    if (i % (120 / HZ) === 0) encodePose(f, data, n++);
    const a = route.commands.find(
      ([start, duration]) => i >= Math.round(120 * start) && i < Math.round(120 * (start + duration)),
    );
    if (f.landing && f.phaseTime > 2) break;
    f.update(1 / 120, a ? a[2] : 0, a ? a[3] : 0);
  }
  if (!f.landing?.onTarget || f.landing.error > 5 || f.landing.vertical > 4.5 || f.passes !== world.spans.length)
    throw Error('Check reference line ' + id + ' ' + JSON.stringify(f.impact || f.landing));
  return { data: data.subarray(0, n * WIDTH), f };
}
export function withGuide(raw, recorded) {
  const out = new Uint8Array(raw.length + recorded.byteLength);
  out.set(raw);
  out[1] = 3;
  const n = recorded.length / WIDTH;
  out[6] = n & 255;
  out[7] = n >> 8;
  out.set(new Uint8Array(recorded.buffer, recorded.byteOffset, recorded.byteLength), raw.length);
  return out;
}
