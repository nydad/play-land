import { FEEL } from './feel.js';
import { TRANSFORMS } from '../data/enemies.js';
import { pongStyle } from './number-style.js';

// 3.6.0 손맛 한 방 (owner: "게임도 더 재밌게 해봐 재밌게"): what makes the hero's own hand felt. Pure, so the rules are tested without WebGL.
//
// The thrown log flies. The sim settles the throw at once (sim/combat.js startUlt): in the command's own events the log leaves the hero's hands
// ('logRoll' with `from`) and bursts at its spot ('ult', then the burst's hits, by 'ult'); the animals the burst felled fall in the next tick ('kill'
// by 'ult', from deaths, with their acorns and the '×N' of the sweep); and the log rolls on from the spot at once, crushing ('hit' by 'log', with
// its logId) and felling ('kill' by 'log') as it goes, and its fire lies on the road (sim.fields). The view shows the log arcing from the hands to the
// spot for FEEL.throwFlight s of game time (items.logArc), so all of that waits for the landing (ThrowHold.take, as each batch is delivered), and
// the view, the HUD and the audio play it then as one batch (throwRouting below, which view/index.js runs; main.js hands the batch to the HUD and
// the audio). What the sim's state already shows waits too: a felled animal stands where it fell (Enemies.kill held), its acorns are not drawn
// (Items.holdCoins), a body the burst or the log pushed back is drawn where it stood (Enemies.pushed), the log's fire is not drawn
// (AwakenFx.heldFire), and the log is not on the road (Items.rollLogs, LogRollPlayback held). One throw at a time: the sim refuses another while
// the hero still casts (ULT.throwTime 0.45 s) or a log still rolls. A card offered meanwhile (the game stops for it) lands the log at once.
export const HOLD_MAX = 512;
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

// What a landing waits for. The burst: 'ult', and the run of events it made right after it (its hits, a shield it broke, a body it pushed: there
// 'shieldBreak' and 'knock' carry no logId). The rolling log's crushes: 'hit' by 'log', and its 'shieldBreak' and 'knock' (they carry its logId).
// The falls the burst and the log made ('kill' by 'ult' or 'log'; a frost fox's look-alike is no fall), with the acorns each dropped ('coinSpawn'
// just before it, at its spot) and what follows it there ('jackpot', 'split', 'wantedKill'). And every '×N' sweep ('multiKill'). The rest plays as
// it comes. At most `cap` events wait; past that they play as they come.
const RUN = new Set(['hit', 'knock', 'shieldBreak', 'status']);
const FOLLOW = new Set(['jackpot', 'split', 'wantedKill']);
const felledByThrow = e => e.type === 'kill' && !e.decoy && (e.by === 'ult' || e.by === 'log');
export class ThrowHold {
  constructor(cap = HOLD_MAX) {
    this.cap = cap;
    // The held events in the sim's order, and for each the body it names (a hit's or a fall's, so its number and its gold still know the
    // animal once the sim has let it go), else null.
    this.list = [];
    this.bodies = [];
    // waiting: a log is in the air (left: game seconds to its landing; logId: that log; x, z: its spot). run: reading the burst's own run.
    // fell: the last fall held (what follows it at its spot waits with it).
    this.waiting = false;
    this.left = 0;
    this.logId = null;
    this.x = 0;
    this.z = 0;
    this.run = false;
    this.fell = null;
  }
  // A log left the hero's hands: the flight starts now and the view ticks it from this frame on.
  arm(e) {
    this.clear();
    this.waiting = true;
    this.logId = e.id;
    this.x = e.x;
    this.z = e.z;
    this.left = FEEL.throwFlight;
  }
  // Does events[i] wait for the landing? True when it took it (with `body`, the animal it names). A thrown log ('logRoll' with `from`) starts
  // the flight and plays itself now.
  take(events, i, body = null) {
    const e = events[i];
    if (e.type === 'logRoll') {
      if (e.from && !this.waiting && Number.isFinite(e.x) && Number.isFinite(e.z)) this.arm(e);
      return false;
    }
    if (!this.waiting) return false;
    // The game stops for a card (main.js: the view stands still on the perk screen): the log lands at once, on the next frame, still or not.
    if (e.type === 'perkOffer') this.left = 0;
    let held = false;
    switch (e.type) {
      case 'ult': case 'multiKill': held = true; break;
      // (6.0.0: and the chord of the sweep the log itself has just made.)
      case 'sweep': case 'hordeSwept': held = this.fell !== null; break;
      case 'hit': held = e.by === 'ult' || e.by === 'log'; break;
      case 'knock': case 'shieldBreak': held = e.logId != null || this.run; break;
      case 'kill': held = felledByThrow(e); this.fell = held ? e : null; break;
      case 'coinSpawn': held = this.dropOf(events, i); break;
      default: held = FOLLOW.has(e.type) && this.fell !== null && e.x === this.fell.x && e.z === this.fell.z;
    }
    // The burst's run: from its 'ult' to the first event it did not make.
    this.run = e.type === 'ult' || (this.run && RUN.has(e.type) && (e.type !== 'hit' || e.by === 'ult'));
    if (!held || this.list.length >= this.cap) return false;
    this.list.push(e);
    this.bodies.push(body);
    return true;
  }
  // Are the acorns of the coinSpawn at events[i] a held fall's (the fall comes right after its acorns, at their spot)?
  dropOf(events, i) {
    const drop = events[i];
    for (let j = i + 1; j < events.length; j++) {
      const e = events[j];
      if (e.type === 'coinSpawn' && e.x === drop.x && e.z === drop.z) continue;
      return felledByThrow(e) && e.x === drop.x && e.z === drop.z;
    }
    return false;
  }
  // dt game seconds pass (the frame the log was thrown in too); true once, on the frame it lands (a frame of 0 s too, once its time is up).
  tick(dt) {
    if (!this.waiting) return false;
    this.left -= dt;
    if (this.left > 1e-9) return false;
    this.waiting = this.run = false;
    this.fell = null;
    return true;
  }
  // The landing takes what was held (the view has played it from list and bodies): returned as a batch of its own for the HUD and the audio.
  release() {
    const batch = this.list;
    this.list = [];
    this.bodies.length = 0;
    return batch;
  }
  clear() {
    this.list.length = this.bodies.length = 0;
    this.waiting = this.run = false;
    this.left = 0;
    this.logId = this.fell = null;
  }
}

// The '퐁!' of a fall (the view's 'kill' case): over a fall the hero's own hand made, in gold over a leader's (number-style.js pongStyle), none over
// a tower's; y: over the body's head. Returns whether it showed (numbers.pong keeps one each PONG.gap s).
export function pongFor(numbers, e, y) {
  const word = pongStyle(e);
  return word !== null && numbers.pong(e.id, e.x, y, e.z, word === 'pongBig');
}

// The view's routing of its batches through a ThrowHold, as one piece the view runs as it is (view/index.js handle and update) and the tests run
// on the sim's own batches with stand-in parts. parts: hold (the ThrowHold); pending (the frame's events) and locations (id -> a body the sim has
// let go), the view's own; enemies (find, kill(e, final, held), pushed), items (landLog, holdCoins, heldCoins), logPlayback (a LogRollPlayback),
// awaken (heldFire); event(e, s, i) (the view's case of an event), gild(e, i) (a fall's acorns in a gold wave), restart(e) (the view's own for a
// 'reset'), settle() (the end of the frame's own events: a blast's group of numbers closes), onLand(batch) (the HUD and the audio, main.js) and
// stop() (the landing's held breath).
export function throwRouting(parts) {
  const { hold, pending, locations, enemies, items, logPlayback, awaken } = parts;
  // What the sim's state already shows of an event the landing holds: a felled animal stands where it fell, its acorns wait, and a body pushed
  // back is drawn where it stood until its push plays (the view's 'knock' case deletes it).
  function holdBack(e) {
    if (e.type === 'kill') { if (!TRANSFORMS[e.enemy]) enemies.kill(e, false, true); }
    else if (e.type === 'coinSpawn') items.holdCoins(e.ids);
    else if (e.type === 'knock' && e.dist > 0) enemies.pushed.set(e.id, e.dist);
  }
  // One event of a frame or of a landing. A crush waits for the log's playback to reach its spot, and so does a fall the rolling log made while
  // its crush still waits there (the body stands until then); the rest plays now.
  function play(e, s, i) {
    if (e.type === 'kill') parts.gild(e, i);
    if (e.logId) {
      if (logPlayback.queue(e)) return;
    } else if (e.type === 'kill' && e.by === 'log' && !e.decoy && logPlayback.follow(e)) {
      if (!TRANSFORMS[e.enemy]) enemies.kill(e, false, true);
      return;
    }
    parts.event(e, s, i);
  }
  // Takes events[i] of a delivered batch for the landing when it waits for it.
  function take(events, i) {
    const e = events[i];
    if (!hold.take(events, i, e.type === 'hit' || e.type === 'kill' ? enemies.find(e.id) ?? null : null)) return false;
    holdBack(e);
    return true;
  }
  return {
    play,
    take,
    // The view's handle: a delivered batch, in the sim's order. What the landing waits for leaves it, in place (the HUD and the audio read the same
    // batch after the view: main.js deliver); the rest waits for the frame (pending). A 'reset' clears the hold and stays.
    handle(events) {
      let keep = 0;
      for (let i = 0; i < events.length; i++) {
        const e = events[i];
        if (e.type === 'reset') {
          pending.length = 0;
          hold.clear();
          parts.restart(e);
        } else if (take(events, i)) continue;
        else pending.push(e);
        events[keep++] = e;
      }
      events.length = keep;
    },
    // The view's frame (dt: its game seconds): the frame's own events play, then the log lands once FEEL.throwFlight s have passed since it left the
    // hands (that frame's dt included). A push left over once no log is in the air or on the road (its playback was cleared) goes.
    frame(s, dt) {
      for (let i = 0; i < pending.length; i++) play(pending[i], s, i);
      pending.length = 0;
      parts.settle?.();
      if (hold.tick(dt)) this.land(s);
      else if (enemies.pushed.size && !hold.waiting && !logPlayback.rolls.size) enemies.pushed.clear();
    },
    // The log is down (hold.tick said so, after the frame's own events): it lies on the road and rolls on, its fire and the acorns show, and what it
    // made plays now in the sim's order (its burst's ring, numbers and pushes; the falls, each with its '퐁!', its acorns and its gold; the ×N), the
    // crushes and the falls of the rolling log as the log reaches them; the HUD and the audio get the same batch; then the held breath.
    land(s) {
      const id = hold.logId, held = hold.list, bodies = hold.bodies;
      items.landLog(id);
      logPlayback.release(id);
      awaken.heldFire = null;
      items.heldCoins.clear();
      for (let k = 0; k < held.length; k++) {
        const e = held[k], body = bodies[k];
        // A body the sim has let go: its number, its '퐁!' and its gold read it from the body the hold kept.
        if (body && !enemies.find(e.id)) locations.set(e.id, body);
        else if (e.type === 'kill' && !locations.has(e.id)) locations.set(e.id, e);
        pending.push(e);
      }
      for (let i = 0; i < pending.length; i++) play(pending[i], s, i);
      pending.length = 0;
      parts.onLand?.(hold.release());
      parts.stop?.();
    },
  };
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
