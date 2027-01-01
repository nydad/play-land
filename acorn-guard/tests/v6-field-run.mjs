// The small field of the v6 card tests: one straight road past four sites, and a run that owns the cards a test names. Not a test itself.
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { V6 } from '../src/data/v6/index.js';
import { TOWER_ORDER } from '../src/data/towers.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';

const CHAPTER = { ...CHAPTERS[0], unlock: [...TOWER_ORDER] };
export const DT = 1 / 60;
// A straight road N at z = -25 past the sites, one stream of animals, and a run that owns `cards` ([id, stacks]).
const PLOTS = { P: [0, -22], Q: [-4, -22], R: [0, -28], S: [8, -22] };
export function field({ enemy = 'mouse', count = 200, interval = 0.25, elite = false, hp = 1, cards = [], stage = 1, more = [], last = 20, v6 = {}, runs = true } = {}) {
  const road = { id: 'N', chapter: 1, air: false, points: [[-16, -25], [last, -25]] };
  const wave = { groups: [{ enemy, count, path: 'N', delay: 0, interval, elite }, ...more] };
  const data = { jackpots: false, MAP: { ...MAP, heroStart: [0, -19.5], plots: Object.entries(PLOTS).map(([id, [x, z]]) => ({ id, chapter: 1, x, z, pad: [x, z + (z < -25 ? -2.25 : 2.25)] })), paths: [road] },
    WAVES: [[wave, wave]], V6: { overlay: { winter: {}, spring: {} }, threat: V6.threat, ...v6 } };
  data.CHAPTERS = [{ ...JSON.parse(JSON.stringify(CHAPTER)), startMoney: 1e7, newPaths: ['N'] }];
  const save = JSON.parse(JSON.stringify(createSim({ seed: 5, manualUpgrade: true, data, v6: runs }).save()));
  for (const cp of Object.values(save.checkpoints)) if (cp) cp.perks.owned = cards.map(([id, stacks]) => ({ id, stacks }));
  const sim = createSim({ save, manualUpgrade: true, data }), s = sim.state, seen = [];
  sim.cmd({ type: 'skipIntro' });
  const run = (seconds, each) => { for (let i = 0; i < seconds / DT; i++) { if (s.phase === 'perk') break; sim.step(DT); for (const e of sim.drainEvents()) seen.push(e); s.barn.hp = s.barn.maxHp; each?.(); } };
  const at = plotId => { const p = s.plots.find(q => q.id === plotId); Object.assign(s.hero, { x: p.padX, z: p.padZ }); sim.setMove(0, 0); run(0.6); };
  const build = (plotId, family, level = 1, branch = 'A', stars = 0) => {
    s.money = 1e9; at(plotId);
    assert.deepEqual(sim.cmd({ type: 'build', plotId, family }), { ok: true });
    for (let l = 2; l <= level; l++) { run(DT); assert.deepEqual(sim.cmd(l === 4 ? { type: 'branch', plotId, branch } : { type: 'upgrade', plotId }), { ok: true }); }
    const t = s.towers.find(o => o.plotId === plotId);
    for (let i = 0; i < stars; i++) { run(DT); assert.deepEqual(sim.cmd({ type: 'upgrade', plotId }), { ok: true }); }
    return t;
  };
  const go = () => { Object.assign(s.hero, { x: 0, z: 9 }); sim.setMove(0, 0); sim.cmd({ type: 'ready' }); };
  const until = (ok, seconds = 40) => { for (let i = 0; i < seconds / DT && !seen.some(ok); i++) run(DT); return seen.find(ok); };
  return { sim, s, data, seen, run, build, go, until, at };
}
