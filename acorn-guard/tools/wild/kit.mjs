// What a script of hands can see and do (tools/wild/<thing>.mjs), each in the 0.1 s step of a person's thumb. Used by tools/wild/run.mjs, and in the browser over the real game for a
// film of it: const { kitFor } = await import('/tools/wild/kit.mjs'), { hand } = await import('/tools/wild/ball.mjs'); then hand.play(kit, true) before every sim.step.
import { navigator } from '../../src/sim/bot-nav.js';
import { nearestOnRoute, routes, sampleRoute } from '../../src/sim/world.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// W: the rule tables of the run (data/v6/wild), A: the arguments of the command line.
export function kitFor(sim, W, A = {}) {
  const s = sim.state, H = s.hero, nav = navigator(s, sim.map, sim), roads = routes(sim.map), mem = {}, pots = [];
  const to = p => { const d = Math.hypot(p.x - H.x, p.z - H.z) || 1; return sim.setMove((p.x - H.x) / d, (p.z - H.z) / d); };
  const stay = () => sim.setMove(0, 0);
  // direct: straight there, else round the sites as a player's eyes do.
  function go(x, z, direct) {
    if (direct) return to({ x, z });
    if ((mem.re = (mem.re ?? 0) - 0.1) <= 0 || !mem.path?.length) { mem.path = nav.route(H, { x, z }); mem.re = 0.4; }
    while (mem.path.length > 1 && dist(mem.path[0], H) < 0.5) mem.path.shift();
    return mem.path[0] ? to(mem.path[0]) : stay();
  }
  return { sim, s, H, W, A, mem, pots, dist, stay, go, near: nearestOnRoute, road: id => roads.get(id),
    at: (r, d) => sampleRoute(r, Math.max(0, Math.min(r.length, d)), {}), me: r => nearestOnRoute(r, H.x, H.z),
    // Walks to a place and stands there.
    wait: (p, near = 0.5) => dist(H, p) < near ? stay() : go(p.x, p.z),
    // Throws the honey pot if it would catch n.
    pot: n => { const a = sim.potAim?.(); if (a && a.n >= n && sim.cmd({ type: 'honey' }).ok) { pots.push(a.n); return true; } return false; },
    crowd: id => s.enemies.filter(e => e.hp > 0 && e.pathId === id && !e.flying && !e.dusty && (e.type === 'ant' || e.type === 'mouse') && e.mass),
    cover: (r, d) => { const p = sampleRoute(r, Math.max(0, Math.min(r.length, d)), {}); let n = 0; for (const t of s.towers) if (!['scarecrow', 'dandelion'].includes(t.type) && dist(t, p) < (t.range || 5) - 0.5) n += t.level + t.starUps.length; return n; } };
}
