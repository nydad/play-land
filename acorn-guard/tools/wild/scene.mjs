// One thing of data/v6/wild on a quiet stage for its tests and its films: switched on, alone, and laid in wave 1, whatever the shipped tables say.
//   const { sim, route } = stageFor('ball', { stage: 1, rule: { kicks: 2 } });   const seen = until(sim, 20, () => sim.state.wild?.ball?.length);
import { createSim } from '../../src/sim/index.js';
import { practiceSim } from '../../src/game/practice.js';
import { ENEMIES } from '../../src/data/enemies.js';
import { V6 } from '../../src/data/v6/index.js';
import { THINGS, WILD } from '../../src/data/v6/wild/index.js';
import { LAY } from '../../src/data/v6/wild/places.js';
import { routes } from '../../src/sim/world.js';

// The wave a thing is filmed and tested in: its own group and no other of its kind, 1.5 s after the bell; a place of the road for the two that stand on one.
export const SCENES = {
  ball: { add: [LAY.ball('N', 1.5)] },
  plank: { add: [LAY.planks('N', 1.5)] },
  spider: { add: [LAY.thread('N', 1.5), LAY.ants('N', 60, 2)] },
  fox: { add: [LAY.mimic('N', 1.5), LAY.ants('N', 60, 6)] },
  tiger: { add: [LAY.tiger('N', 1.5), LAY.ants('N', 60, 3)] },
  tree: { spots: [{ thing: 'tree', path: 'N', d: 17, waves: [1] }], add: [LAY.crows('N', 30, 1.5)] },
  ice: { spots: [{ thing: 'ice', path: 'N', d: 15.5, waves: [1] }], add: [LAY.ants('N', 60, 2)] },
};
// key: the thing (others: more of them switched on beside it). add, spots: another wave than SCENES. rule: changes of its table, tables: of other things ({ tree: {...} }).
// quiet: nobody else in the wave (true). needs: what the wave's row waits for. The barn never falls in a test: until() keeps it up.
export function stageFor(key, { stage = 1, campaign = 'winter', seed = 5, others = [], add = SCENES[key].add, spots = SCENES[key].spots ?? [], rule = {}, tables = {}, quiet = true, needs = [key] } = {}) {
  const on = [key, ...others], wild = { ...WILD };
  for (const k of THINGS) wild[k] = { ...WILD[k], on: on.includes(k), ...(k === key && rule), ...tables[k] };
  wild.places = { winter: {}, spring: {}, [campaign]: { [stage]: { spots, 1: { needs, tip: '', add, pin: true, ...(quiet && { replace: [] }) } } } };
  const v6 = { ...V6, wild, overlay: { ...V6.overlay, [campaign]: { ...V6.overlay[campaign], [stage]: {} } } };
  const set = { seed, v6: true, holdIntro: false, manualUpgrade: true, campaign, data: { V6: v6 } }, sim = stage > 1 ? practiceSim(stage, set) : createSim(set);
  return { sim, s: sim.state, W: wild, route: routes(sim.map).get('N'), species: ENEMIES };
}
// Steps the sim until `done()` or `seconds` are over; every event on the way.
export function until(sim, seconds, done = () => false, each) {
  const seen = [];
  for (let t = 0; t < seconds * 60 && !done(); t++) { each?.(t / 60); sim.step(1 / 60); sim.state.barn.hp = Math.max(sim.state.barn.hp, 50); seen.push(...sim.drainEvents()); }
  return seen;
}
