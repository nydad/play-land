// 6.0.0 the stagger (data/v6/stagger.js; only a run with c.v6). Runs once a tick after the bars (sim/phase.js) and before the deaths, so a leader that retreated
// or fell this tick does not stagger. The body carries staggerT (s left, 0 otherwise; the field is only on the leaders of a flagged run), its private record
// `staggers`, the lines passed so far: that only ever grows, so healing, ice and water cannot buy a second daze from one line. While it is dazed moveEnemies
// stands it, abilities waits, combat.hit multiplies by `take` and moves it nowhere, and no stun lands until STATUS.controlImmune s after (m.controlImmune).
// Nothing is saved: a checkpoint is a wave's start, so a leader and its daze live inside one wave, and a retry or a reload meets it whole.
// Event: bossStagger { id, n: 1..3 (lines passed), time, enemy, x, z, value (acorns dropped) }.
import { DT, STATUS, GROUNDED } from '../data/constants.js';
import { dec } from './world.js';
import { stat } from './perks.js';
import { baseBounty, drop } from './economy.js';
import { status } from './enemies.js';
import { groundFlyer } from './combat.js';

export function staggers(c) {
  const row = c.v6?.stagger;
  if (!row) return;
  for (const hud of c.s.bosses) {
    const e = c.enemyById.get(hud.id);
    if (!e || !(e.hp > 0) || e.staggerT === undefined) continue;
    const m = c.mob.get(e);
    if (m.staggerGap > 0) m.staggerGap = dec(m.staggerGap, DT);
    if (e.staggerT && !(e.staggerT = dec(e.staggerT, DT))) {
      m.staggerGap = row.gap ?? 0;
      const at = row.wake[e.type];
      if (at !== undefined) m.timer = e.type === 'moleking' ? Math.min(m.timer, at) : Math.max(m.timer, at);
    }
    // One line at a time: the next one waits until it has stood up and fought a little (staggerFloor holds its health there).
    if (!(e.staggerT > 0) && !(m.staggerGap > 0) && m.staggers < row.lines.length && e.hp <= e.maxHp * row.lines[m.staggers]) { m.staggers++; daze(c, e, m, hud, row, 1); }
  }
}
// combat.js hit: the least health a hit may leave a leader that can still stagger. Nothing skips a line, and while it is dazed or has only just come to, the next
// one stands. 0 for everybody else and in the last quarter.
export function staggerFloor(c, e, m) {
  const lines = c.v6?.stagger?.lines;
  if (!lines || e.staggerT === undefined || !c.v6.stagger.gap) return 0;
  return m.staggers < lines.length ? e.maxHp * lines[m.staggers] : 0;
}
function daze(c, e, m, hud, row, lines) {
  e.staggerT = row.time;
  m.controlImmune = Math.max(m.controlImmune, row.time + STATUS.controlImmune); m.sheetStop = false;
  // What it was about to do is off: the marked roar and burial, the boar's run, the owl's hunt, the fox's jump, the curl, the stag's charge, the dive.
  if (hud.stunWarnings) hud.stunWarnings.length = 0;
  hud.burial = null;
  m.charge = 0;
  if (e.high) e.high = false;
  if (m.hold > 0 && e.type === 'frostfox') { m.hold = 0; hud.blink = null; }
  if (m.curl) m.curl = false;
  if (m.warnT > 0 || m.runTo > 0) { m.warnT = m.runTo = m.timer = 0; e.horns = e.charging = false; }
  if (e.diving > 0) { e.diving = m.hold = m.timer = 0; e.hidden = false; status(c, e, 'dive', false); }
  else if (e.hidden && e.type === 'moleking') {
    e.hidden = false; m.timer = m.species.ability.surface; hud.phase = 1;
    c.emit('bossAbility', { id: e.id, ability: 'surface', x: e.x, z: e.z, r: 0 }); status(c, e, 'surface', true);
  }
  if (e.flying) groundFlyer(c, e, m, row.time, GROUNDED.immune);
  else if (m.grounded > 0) m.grounded = Math.max(m.grounded, row.time);
  const total = Math.round(row.bag * lines * baseBounty(c, m.seat ?? e.type, e.wave, e.elite, stat(c, 'eco', 'coinValue', 1), e.tier ?? 0));
  for (let i = 0; i < row.drops; i++) {
    const a = i * 2 * Math.PI / row.drops;
    drop(c, e.x + Math.cos(a) * 0.9, e.z + Math.sin(a) * 0.9, Math.floor(total / row.drops) + Number(i < total % row.drops), 0, false, false, e.y + 1.6);
  }
  c.emit('bossStagger', { id: e.id, n: m.staggers, time: row.time, enemy: e.type, x: e.x, z: e.z, value: total });
}
