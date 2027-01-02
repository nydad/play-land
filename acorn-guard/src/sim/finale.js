// 6.0.0 와르르 마무리 (data/v6/threat.js THREAT.finale; docs/V6.md section 17): the last leader of a stage takes the field down with him.
//   the fall    When the last leader of the stage's last wave falls (no other alive, none still to come) every ordinary animal stops where it stands, whoever
//               gnaws at the door too, and a ring runs out from under him: whom it passes falls and pays as if felled. Whoever is still in a burrow stays at
//               home, and his acorns burst out of the leader's bag at once. A leader that walks in gives none of it.
//   the call    Before that he calls his crowd, once: the last leader left, at his second stagger (or the moment he is the last, if he has had it). A dust-ball
//               horde like any other (s.hordes, its warning, the hush, the pot's ring) out of his own burrow.
// Every call is made only in a flagged run (c.v6) and does nothing with THREAT.finale null. Nothing here is saved or draws from c.rng: a checkpoint is a wave's start.
// Events: finaleCall { id, enemy, x, z, pathId, horde (species), count }, finaleFall { id, enemy, x, z, n (bodies on the field), home (bodies that stay in the
// burrows), value (their acorns), speed (m/s of the ring), time (s it runs) }, finaleEnd { n (who fell, all told), x, z }.
import { DT, WAVE } from '../data/constants.js';
import { atStage } from '../data/v6/index.js';
import { ENEMIES, TRANSFORMS } from '../data/enemies.js';
import { crowdScale } from './dust.js';
import { baseBounty, drop } from './economy.js';
import { spawn, status } from './enemies.js';
import { hordeSpawned } from './horde.js';
import { stat } from './perks.js';

const rule = c => c.v6?.threat.finale ?? null;
const lastWave = (c, wave) => c.s.mode === 'story' && c.s.wave.next === null && wave === c.s.wave.latest;
const leads = e => e.boss && !e.decoy && e.hp > 0;
// A leader of a running wave that has not come out yet.
function coming(c) {
  for (const row of c.s.wave.running) {
    const m = c.schedules.get(row);
    if (!m || !row.spawning) continue;
    if (m.leaders?.length) return true;
    for (const mouth of m.mouths.values()) for (let i = mouth.next; i < mouth.slots.length; i++) if (ENEMIES[mouth.slots[i].enemy].boss) return true;
  }
  return false;
}
// horde.js rout, a leader has just fallen. true: it was the stage's last one and the field goes with him.
export function finaleFall(c, leader) {
  const F = rule(c), s = c.s;
  if (!F || c.finale || !lastWave(c, leader.wave) || s.enemies.some(e => leads(e) && e !== leader) || coming(c)) return false;
  let value = 0, home = 0, n = 0, far = 0;
  const pay = (type, wave, elite, count) => { if (type !== 'toad' && !ENEMIES[type].boss) { home += count; value += count * baseBounty(c, type, wave, elite, stat(c, 'eco', 'coinValue', 1)); } };
  for (const row of s.wave.running) {
    const m = c.schedules.get(row);
    if (m && row.spawning) {
      for (const mouth of m.mouths.values()) { for (let i = mouth.next; i < mouth.slots.length; i++) pay(mouth.slots[i].enemy, row.globalIndex, mouth.slots[i].elite, 1); mouth.next = mouth.slots.length; }
      if (m.ambush) m.ambush.fired = true;
      row.pendingSpawns = 0;
    }
    if (row.reinforcements) for (const mouth of row.reinforcements.values()) for (let g = mouth.head; g; g = g.next) pay(g.type, row.globalIndex, false, g.count);
  }
  const own = c.finaleCall;
  if (own?.left) { pay(own.type, leader.wave, false, own.left); own.left = 0; }
  sendHome(c);
  // A horde that is half out is as large as what came of it.
  for (const h of s.hordes ?? []) if (h.state !== 'over') { h.count = h.spawned; if (!h.alive) h.state = 'over'; }
  for (const e of s.enemies) if (e.hp > 0 && falls(e)) { n++; far = Math.max(far, Math.hypot(e.x - leader.x, e.z - leader.z)); }
  const speed = Math.max(F.speed, far / F.most);
  c.finale = { at: c.tick, x: leader.x, z: leader.z, n: 0, speed, end: c.tick + Math.round(far / speed / DT) };
  value = Math.floor(value);
  for (let i = 0; i < F.bags && value; i++) { const a = i * 2 * Math.PI / F.bags; drop(c, leader.x + Math.cos(a) * 1.1, leader.z + Math.sin(a) * 1.1, Math.floor(value / F.bags) + Number(i < value % F.bags), 0, false, false, leader.y + 1.8); }
  c.emit('finaleFall', { id: leader.id, enemy: leader.type, x: leader.x, z: leader.z, n, home, value, speed, time: far / speed });
  hush(c);
  return true;
}
// Who goes over with him: everybody but another leader (a look-alike of the fox goes with its fox). A toad too, purse and all: a stage does not wait for one.
const falls = e => !e.boss;
const sendHome = c => { for (const row of c.s.wave.running) row.reinforcements = null; };
// From his fall on nobody takes another step (a stunned body does not gnaw either).
function hush(c) { for (const e of c.s.enemies) if (e.hp > 0 && falls(e)) { if (!e.stunned) status(c, e, 'stun', true); e.stunned = Math.max(e.stunned, 1); } }

// index.js tick, after the staggers and before the deaths.
export function finaleTick(c) {
  const F = rule(c), s = c.s, k = c.finale;
  if (!F) return;
  if (k) {
    sendHome(c); hush(c);
    const r = ((c.tick - k.at) * DT * k.speed + 1.5) ** 2;
    for (const e of s.enemies) if (e.hp > 0 && falls(e) && (e.x - k.x) ** 2 + (e.z - k.z) ** 2 <= r) {
      const m = c.mob.get(e);
      m.lastBy = 'finale'; m.lastTower = null; m.routed = true; e.hp = 0; c.deaths.push(e);
      if (!TRANSFORMS[e.type]) k.n++;   // (a caterpillar is counted as the moth it turns into)
    }
    return;
  }
  if (!s.bosses.length || !lastWave(c, s.wave.latest)) return;
  const own = c.finaleCall;
  if (!own) return asks(c, F);
  if (!own.left) return;
  const h = own.row;
  h.in = Math.max(0, (own.at - c.tick) * DT);
  const leader = c.enemyById.get(own.leader), limit = WAVE.fieldLimit - (c.reservedBosses ?? 0), heap = Math.min(own.left, c.v6.dust?.ball ?? 1);
  // (He fell or got in before all of them were out: nobody else answers.)
  if (!leader || !(leader.hp > 0)) { own.left = 0; h.count = h.spawned; if (!h.alive) h.state = 'over'; return; }
  if (c.tick < own.at || (c.tick - own.at) % F.call.every || (own.out % (c.v6.dust?.ball ?? 1) === 0 && s.enemies.length + heap > limit)) return;
  if (s.enemies.length >= limit) return;
  const e = spawn(c, own.type, own.path, own.wave, false, 0, 0, 'escort', null, own.hpScale);
  hordeSpawned(c, own.wave, 'call', e);
  own.left--; own.out++;
}
function asks(c, F) {
  let leader = null;
  for (const e of c.s.enemies) if (leads(e)) { if (leader) return; leader = e; }
  if (!leader || leader.wave !== c.s.wave.latest || c.mob.get(leader).staggers < F.call.line || coming(c)) return;
  const { base, step, max, wait, weight } = F.call, stage = c.s.chapter, count = Math.min(max, base + step * (stage - 1)), type = stage % 2 ? 'mouse' : 'ant';
  const row = { id: leader.wave + ':call', wave: leader.wave, pathId: leader.pathId, enemy: type, count, in: wait, state: 'warned', spawned: 0, alive: 0, killed: 0, leaked: 0, called: true };
  (c.s.hordes ??= []).push(row);
  c.finaleCall = { leader: leader.id, left: count, out: 0, path: leader.pathId, wave: leader.wave, type, hpScale: crowdScale(c, c.schedules.get(c.waveById.get(leader.wave)).groups, leader.wave, type, leader.pathId, count, atStage(weight, stage)), at: c.tick + Math.round(wait / DT), row };
  c.emit('finaleCall', { id: leader.id, enemy: leader.type, x: leader.x, z: leader.z, pathId: leader.pathId, horde: type, count });
  c.emit('hordeWarn', { id: row.id, wave: row.wave, pathId: row.pathId, enemy: type, count, in: wait, called: true });
}
// waves.js complete, nobody is left: what the ring took is one sweep, the stage's largest if it is (sim.sweepBest).
export function finaleDone(c) {
  const k = c.finale;
  if (!k || k.done) return;
  k.done = true;
  if (c.sweep) c.sweep.best = Math.max(c.sweep.best, k.n);
  c.emit('finaleEnd', { n: k.n, x: k.x, z: k.z });
}
export function finaleReset(c) { c.finale = null; c.finaleCall = null; }
