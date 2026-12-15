import { FEEL } from './feel.js';

// 3.6.0 손맛 한 방 (owner: "게임도 더 재밌게 해봐 재밌게"): what makes the hero's own hand felt. Pure, so the rules are tested without WebGL.
//
// The thrown log flies. The sim throws 불 통나무 and bursts it on the same tick (sim/combat.js startUlt: 'logRoll' with `from`, then 'ult' and its
// hits), so the view holds what belongs to the landing for FEEL.throwFlight s of game time while the log arcs from the hero's hands (items.logArc):
// that batch's 'ult' event (the ring, the camera's look, the shake) and the hits it made (by 'ult': their numbers), and the '퐁!' of an animal the
// burst felled. The log on the road (items.rollLogs) and its playback (log-roll.js, with the crushes it queues) wait for the same landing, and the
// audio schedules the burst's boom as far ahead on its own clock. A small fixed queue: nothing allocates.
export const HOLD_MAX = 64;
// The flight's shape: from `hand` m over the ground where the hero stood, an arc peaking `peak` + `perMetre` × the distance m over the straight line,
// `turns` turns about the log's own length on the way, and a trail of `embers` glowing sparks (`crowdedEmbers` on the crowded rung) `trail` of the
// flight apart behind it.
export const THROW_ARC = Object.freeze({ hand: 0.9, peak: 2.4, perMetre: 0.08, turns: 1.5, embers: 5, crowdedEmbers: 3, trail: 0.07 });

// The log's place at f (0: in the hands, 1: on the road) of a flight {sx, sy, sz, tx, ty, tz, peak}, written into out (returned).
export function arcPoint(fl, f, out) {
  const g = 1 - f;
  out.x = fl.sx * g + fl.tx * f;
  out.z = fl.sz * g + fl.tz * f;
  out.y = fl.sy * g + fl.ty * f + fl.peak * 4 * f * g;
  return out;
}
// How high the arc of a throw over `distance` m rises over its chord.
export const arcPeak = distance => THROW_ARC.peak + THROW_ARC.perMetre * distance;

export class ThrowHold {
  constructor(size = HOLD_MAX) {
    this.events = new Array(size).fill(null);
    this.bodies = new Array(size).fill(null);
    this.count = 0;
    // armed: the throw's own batch is being read; waiting: a log is in the air (left: game seconds to its landing); logId: that log.
    this.armed = false;
    this.waiting = false;
    this.left = 0;
    this.logId = null;
    // The '퐁!' the burst earned, shown at the landing: one white (the white one waits PONG.gap between two anyway) and one gold (a leader's).
    this.pong = { on: false, id: 0, x: 0, y: 0, z: 0 };
    this.bigPong = { on: false, id: 0, x: 0, y: 0, z: 0 };
  }
  // A log left the hero's hands in this batch: the flight starts now and the view ticks it from this frame on.
  arm(logId) {
    this.clear();
    this.armed = this.waiting = true;
    this.logId = logId;
    this.left = FEEL.throwFlight;
  }
  // Does this event of the throw's batch wait for the landing?
  wants(e) {
    return this.armed && (e.type === 'ult' || (e.type === 'hit' && e.by === 'ult'));
  }
  // Holds e (and body, the animal it hit, so its number still knows its size once the body is gone); false when the queue is full (it plays now).
  put(e, body = null) {
    if (this.count >= this.events.length) return false;
    this.events[this.count] = e;
    this.bodies[this.count++] = body;
    return true;
  }
  // The '퐁!' of an animal the burst felled (big: a leader's gold one), for the landing; false when one of its kind already waits or no throw is
  // being read (it shows now).
  deferPong(id, x, y, z, big = false) {
    const p = big ? this.bigPong : this.pong;
    if (!this.armed || p.on) return false;
    p.on = true; p.id = id; p.x = x; p.y = y; p.z = z;
    return true;
  }
  // The throw's batch is over: later batches play as they come.
  close() {
    this.armed = false;
  }
  // dt game seconds pass (the frame the log was thrown in too); true once, on the frame it lands.
  tick(dt) {
    if (!this.waiting) return false;
    this.left -= dt;
    if (this.left > 1e-9) return false;
    this.waiting = this.armed = false;
    return true;
  }
  // Plays every held event in order (run(e, body)), then the waiting '퐁!' words (pong(id, x, y, z, big)), and empties the queue.
  drain(run, pong) {
    for (let i = 0; i < this.count; i++) {
      const e = this.events[i];
      const body = this.bodies[i];
      this.events[i] = this.bodies[i] = null;
      run(e, body);
    }
    this.count = 0;
    const big = this.bigPong, white = this.pong;
    if (big.on) { big.on = false; pong?.(big.id, big.x, big.y, big.z, true); }
    if (white.on) { white.on = false; pong?.(white.id, white.x, white.y, white.z, false); }
  }
  clear() {
    for (let i = 0; i < this.count; i++) this.events[i] = this.bodies[i] = null;
    this.count = 0;
    this.armed = this.waiting = false;
    this.left = 0;
    this.logId = null;
    this.pong.on = this.bigPong.on = false;
  }
}

// 3.6.0 the cheer made visible: while a wave or its countdown runs and the hero cheers at least one tower (sim/towers.js `cheered`: within his
// auraR), a faint cream circle lies at the edge of his reach. Not on the crowded rung. One ring through the effects' marks: no layer, no draw call.
export const CHEER_AURA = Object.freeze({ color: 0xfff2d0, alpha: 0.18, inner: 0.93, lift: 0.046 });
// fx: the effects (mark, crowded); s: the sim state; ground(x, z): the ground's height. Returns whether it drew.
export function drawCheerAura(fx, s, ground) {
  if (fx.crowded || (s.phase !== 'wave' && s.phase !== 'countdown')) return false;
  const h = s.hero;
  if (!(h?.auraR > 0)) return false;
  let cheered = false;
  for (const t of s.towers) if (t.cheered) { cheered = true; break; }
  if (!cheered) return false;
  fx.mark(h.x, ground(h.x, h.z) + CHEER_AURA.lift, h.z, h.auraR, CHEER_AURA.color, CHEER_AURA.alpha, CHEER_AURA.inner);
  return true;
}
