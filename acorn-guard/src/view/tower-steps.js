// 6.0.0 every level shows on the tower (data/v6/feel.js FEEL6.steps; owner: FEEL; docs/V6.md section 12).
// village.js tower() calls it for each tower each frame of a new run, after the tower's body is placed. What a level ADDS to the model itself stands in
// art/towers.js and art/tower-stars.js; this is what moves or glows over it, through the layers of view/effects.js: the show shot that follows a purchase
// (sim/feel.js showShots makes the tower shoot at once) and the glow of 각성 II's crest.
import { TOWERS } from '../data/towers.js';

// The families' own light, the same hues their shots already wear.
const TINT = { sling: 0xffdc85, cannon: 0xff9d3c, fountain: 0x89e6ff, hive: 0xffc93a, shroom: 0xc092ff, mirror: 0xffe38a, trap: 0xf08a3c, dandelion: 0xfff2c8, scarecrow: 0xf2d08c };
const SHOW_WAIT = 4;     // s a purchase waits for its shot (nobody may be in reach)
const counts = t => t.level * 100 + (t.starUps?.length ?? 0);
// The ground a shot of this tower covers: its blast, or a jump's length; 0 for a single target. (By level, without the cards: it is a flourish.)
function reachOf(t) {
  const d = TOWERS[t.type], row = t.branch ? d.branches[t.branch]?.levels[t.level - 4] : d.levels[t.level - 1];
  return row?.splash ?? 0;
}

// village: the Village (fx, terrain, enemies, assets, batches). rec: its record of the tower ({ rig, lift, ... }). tick: this frame is a beat of the 20 a second.
export function towerStep(village, t, rec, dt, time, tick) {
  const fx = village.fx, steps = village.steps ??= new Map(), now = counts(t);
  let m = steps.get(t.id);
  if (!m) steps.set(t.id, m = { now: t.buildT < 1 ? 0 : now, due: 0, fireT: t.fireT, beams: 0 });
  if (m.now !== now) { m.due = now > m.now ? time + SHOW_WAIT : 0; m.now = now; }
  const fired = t.fireT < m.fireT || (t.beams.length > 0 && m.beams === 0);
  if (m.due && (fired || (t.beams.length && t.buildT < 0.6))) { if (time <= m.due) show(village, t, rec, time); m.due = 0; }
  m.fireT = t.fireT; m.beams = t.beams.length;
  // 각성 II: the crest over the head breathes light. (The crest itself is the model's: art/tower-stars.js.)
  if (rec.restTier === 2 && !t.disabled) {
    const y = rec.lift + 4.05 * rec.rig.root.scale.y / 1.2;
    fx.glow(t.x, y, t.z, 0.85 + 0.14 * Math.sin(time * 3 + t.id), 0xffd873, 0.34);
    if (tick && !fx.crowded && (village.step + t.id * 3) % 9 === 0) {
      const a = time * 0.9 + t.id;
      fx.particle('star', t.x + 0.9 * Math.cos(a), y, t.z + 0.9 * Math.sin(a), 0, -0.5, 0, 0xffe79a, 0.12, 0.9, 0);
    }
  }
}
// The first shot after a purchase, drawn large: light leaves the muzzle, a fan of sparks follows the shell, the ring on the road is as wide as the blast
// really is now, and a pale ring runs out to the tower's new reach. Nothing in the sim is larger for it.
function show(village, t, rec, time) {
  const { fx } = village, tint = TINT[t.type] ?? 0xffdc85, part = rec.rig.parts.muzzle, tip = part ? part.getWorldPosition(village.tip) : village.tip.set(t.x, rec.lift + 1.8, t.z);
  const { x, y, z } = tip, power = 1 + 0.12 * (t.level - 1) + 0.05 * Math.min(6, t.starUps?.length ?? 0);
  village.pop(t.id, time);
  fx.transient('flash', x, y, z, 1.7 * power, tint, 0.26);
  fx.burst('star', x, y, z, Math.round(7 * power), tint, 2.6, true);
  if (t.range > 0) fx.ring(t.x, t.z, t.range, tint, 0.55, 0.965, rec.lift + 0.06);
  const e = t.targetId != null ? village.enemies.byId.get(t.targetId) : null;
  if (!e) return;
  const at = village.enemies.shown?.(e) ?? e, ground = village.terrain.height(at.x, at.z), dx = at.x - x, dy = ground + 0.8 - y, dz = at.z - z;
  const far = Math.hypot(dx, dy, dz) || 1, n = fx.crowded ? 5 : 5 + 2 * t.level, v = Math.max(9, far / 0.34);
  // As many streaks as the level has barrels, jets or arms, side by side.
  for (let i = 0; i < n; i++) {
    const lane = (i % t.level - (t.level - 1) / 2) * 0.22, u = 0.14 * Math.floor(i / t.level), k = v * (1 - u) / far;
    fx.particle('star', x + lane * dz / far, y, z - lane * dx / far, dx * k, dy * k + 1.2, dz * k, i % 3 ? tint : 0xffffff, 0.24, 0.36, 2.5, true);
  }
  const reach = reachOf(t);
  if (reach) fx.ring(at.x, at.z, reach * 1.15, tint, 0.6, 0.84, ground + 0.07);
  else fx.ring(at.x, at.z, 0.9 * power, tint, 0.45, 0.8, ground + 0.07);
}
