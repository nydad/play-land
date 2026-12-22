// The close-up a phone gets: which part of the 400 x 225 view the street is shown through while the
// HUD stays at its own size (scenes/fight.js steps it, core/gfx.js and main.js show it). A rule and
// nothing else: it reads the World and never writes to it, and no canvas is needed to test it.
//
// One steady size, 1.22 times today's. Its window slides sideways inside the view so that the batter
// and whoever matters now are in it; when they do not fit it opens up at once and comes back slowly.
import { H, VW, VH, ZOOM, clamp, bodyH, bodyW } from '../core/util.js'

export const CLOSE = 1.22
export const NEAR = 120 // a ghost this close to her matters whatever it is doing
const TIGHT = VW / CLOSE
// Two sizes in between and the whole view: a fight that needs a little more room gets one clear step
// back, not a picture that keeps breathing by a few pixels.
const SIZES = [TIGHT, 352, 376, VW]
const BAR = 26 // the top bar at its own size, in units of the view: whatever is up there is hidden
const SLOT = 54 // the bar and the enemy's slot under it, the same way
const FOOT = 221 // the lowest row shown at rest: the floor ends at 215
const DIP = 207 // ...and as far up as the window may go for a head: the front row's feet go with it
const HOP = 200 // a little further while she is in the air
// units a second
const OUT = 330,
  BACK = 46,
  SLIDE = 560
const PULL = 13 // how hard it is drawn to its place: it sets off softly and is there in a third of a second
const HOLD = 0.9 // seconds the wider view stays after the last thing that needed it
const TURN = 0.35 // seconds it stands before it goes back the way it came

const NONE = { l: 0, r: 0 }
const TELLING = new Set(['tell', 'act', 'sig', 'mv', 'air', 'airswing'])

// moments that are pictures of the whole street, or have signs all over it
export function whole(w) {
  const b = w.belt
  if (!b || w.cage || w.trans || b.fork || w.phase === 'clear' || w.result) return true
  if (b.warning > 0 || (w.boss && w.boss.st === 'enter')) return true
  const s = w.shot
  return !!s && !!(s.word || s.sky || s.victims.some((e) => e.def.boss))
}

// What must be seen, in units from the view's corner: sides, the highest head, the lowest foot. And
// what is better seen than not: from and to are the sides of everybody on their feet in the view.
// up: her raised hands while she is in the air. One box, filled anew each time: a step leaves nothing for
// the collector.
const box = { l: 0, r: 0, t: 0, b: 0, from: 0, to: 0, lane: 0, up: 0 }
let cx = 0,
  cy = 0,
  px = 0
function see(x, half) {
  const a = x - cx
  // what is outside the view is outside any window: its arrow is at the edge (view/world.js)
  if (a < 0 || a > VW) return
  box.l = Math.min(box.l, Math.max(0, a - half))
  box.r = Math.max(box.r, Math.min(VW, a + half))
}
function tall(y, z, h) {
  box.t = Math.min(box.t, y - cy - z - h)
  box.b = Math.max(box.b, y - cy + 5)
}
// one of the street's own pieces counts once she is by it
function by(a, half) {
  if (a && Math.abs(a.x - px) < NEAR) see(a.x, half)
}
// stands: how tall a ghost is drawn, its headdress with it (view/world.js)
export function needs(w, stands = (_, e) => bodyH(e)) {
  const p = w.player
  cx = w.cam.x
  cy = w.cam.y
  px = p.x
  box.l = box.from = VW
  box.r = box.to = box.b = 0
  box.t = VH
  box.lane = p.y - cy
  see(p.x, 34)
  // a jump tilts the window (low) and never changes its size: JUMP is not a zoom button. In the air her
  // hands and the bat are over her head
  const air = p.z > 0
  tall(p.y, p.z || 0, 62)
  box.up = air ? Math.max(BAR, box.t - 14) : VH
  box.t = Math.max(box.t, air ? DIP - rows(TIGHT) : BAR)
  for (const e of w.enemies) {
    if (e.dead || e.hidden || e.ally || e.gone || e.away) continue
    const big = e.def.boss || e.bounty || e.mid
    if (e.st === 'enter' && !big) continue
    if (e.x >= cx && e.x <= cx + VW) {
      box.from = Math.min(box.from, Math.max(0, e.x - cx - bodyW(e) - 4))
      box.to = Math.max(box.to, Math.min(VW, e.x - cx + bodyW(e) + 4))
    }
    if (!big && !TELLING.has(e.st) && Math.abs(e.x - px) > NEAR) continue
    see(e.x, bodyW(e) + 12)
    if (big && !(e.z > 0)) tall(e.y, 0, stands(w, e) - 3) // (the last pixels of a plume may go)
  }
  for (const s of w.shots) {
    if (s.gone || s.owner !== 'e') continue
    // coming her way, on a row she could be on by then
    if ((px - s.x) * (s.vx || 0) >= 0 && Math.abs(p.y - s.y) < 40) see(s.x, 14)
  }
  for (const h of w.hazards) {
    if (h.gone || h.owner === 'p' || h.friendly) continue
    if (h.r > 0 && Math.abs(h.x - px) < h.r + 46) see(h.x, Math.min(h.r, 60) + 4)
    // the train crowd: the side it comes from, from its lane's first light until it is past her
    if ((h.rush || h.kind === 'rush') && (px - h.x) * h.dir >= 0 && Math.abs(p.y - h.y) < 40)
      see(h.dir > 0 ? cx + 14 : cx + VW - 14, 14)
  }
  const orb = w.belt?.orb
  if (orb && orb.phase !== 'fade') {
    see(orb.x, 16)
    if (orb.phase === 'gold') {
      // batted: the bodies in its row, on the side it flies to
      for (const e of w.enemies)
        if (!e.dead && !e.ally && (e.x - orb.x) * orb.dir > 0 && Math.abs(e.y - orb.y) < 22)
          see(e.x, bodyW(e) + 8)
    } else see(orb.land.x, 18)
  }
  const hunt = w.belt?.hunt
  if (hunt?.aim) see(cx + (hunt.aim.dir > 0 ? 14 : VW - 14), 14)
  const act = w.trial?.act
  if (act?.gap)
    see(act.gap, 42) // a wave is wherever its gap is
  else if (act && !act.vx && !act.landed && !act.pulled) by(act, 22)
  by(w.device, 22)
  by(w.play?.wheel, 22)
  if (w.play?.posts) for (const a of w.play.posts) if (a.hp > 0) by(a, 24)
  const post = w.boss?.mv?.target
  if (post && !post.broken) see(post.x, (post.r || 20) + 14)
  return box
}

// the window's height goes with its width: the rows it has room for between the bar and her feet
const rows = (v) => ((VH - BAR) * v) / VW
// the closest size that holds the box
function size(n) {
  const low = Math.max(n.b, DIP)
  for (const v of SIZES) if (v >= n.r - n.l - 0.01 && low - rows(v) <= n.t) return v
  return VW
}
// x, moved no further than it has to for l..r to be in a window v wide; between them if they are not
function hold(x, v, l, r) {
  return r - v <= l ? clamp(x, r - v, l) : (l + r - v) / 2
}

// The window over one fight. pad: how much of the view the phone's controls lie over at each side, in
// units at full size; the window keeps her clear of them where the street leaves it the room.
export class Closeup {
  constructor(stands) {
    this.stands = stands
    this.w = null // the world it was last fitted to
    this.v = VW // how many units wide it is, its left side and its lowest row in the view
    this.x = 0
    this.b = VH
    this.stay = 0
    this.vx = 0 // units a second, the way it last set off and the seconds since it stopped
    this.way = 0
    this.still = 0
    this.win = { z: 1, x: 0, y: 0 }
  }
  step(w, dt, pad = NONE) {
    const n = whole(w) ? null : needs(w, this.stands)
    const cut = this.w !== w
    // a hit stop holds the whole picture still for the blow
    if (n && !cut && w.hitstop > 0) return
    const want = n ? size(n) : VW
    const was = this.v
    this.w = w
    if (cut) {
      this.v = want
      this.stay = 0
      this.x = (VW - want) / 2
    } else if (want > this.v) {
      this.stay = HOLD
      this.v = Math.min(want, this.v + OUT * dt)
    } else if (want < this.v) {
      if (this.stay > 0) this.stay -= dt
      else this.v = Math.max(want, this.v - BACK * dt)
    } else this.stay = HOLD
    const x = this.across(n, pad),
      b = this.low(n)
    if (cut) ((this.x = x), (this.b = b), (this.vx = 0), (this.way = 0))
    else {
      // it opens and closes about the place it is wanted at, so a wall she stands by stays its side
      if (this.v < VW) this.x += ((was - this.v) * x) / (VW - this.v)
      const out = !!n && (n.l < this.x || n.r > this.x + this.v)
      const off = this.waits(x, out, dt) ? 0 : x - this.x
      this.vx = clamp(this.vx + PULL * (PULL * off - 2 * this.vx) * dt, -SLIDE, SLIDE)
      this.x += this.vx * dt
      this.b += (b - this.b) * Math.min(1, dt * 9)
    }
    // it never leaves the view, whatever size it is at
    this.x = clamp(this.x, 0, VW - this.v)
    this.b = clamp(this.b, (VH * this.v) / VW, VH)
  }
  // Ghosts milling about on both sides of her must not swing the street: before it goes back the way it
  // has just come it stands a beat, unless somebody who matters is out of it.
  waits(x, out, dt) {
    const way = Math.abs(x - this.x) > 0.5 ? Math.sign(x - this.x) : 0
    const back = way && way === -this.way && this.still < TURN
    if (!way || (back && !out)) {
      this.still += dt
      return true
    }
    this.way = way
    this.still = 0
    return false
  }
  // for drawWorld: its corner in the picture's pixels and how many times its size it is shown; null
  // when it is the whole of it
  window() {
    if (this.v > VW - 0.01) return null
    const win = this.win
    win.z = VW / this.v
    win.x = this.x * ZOOM
    win.y = this.b * ZOOM - H / win.z
    return win
  }
  // Where its left side should be at the size it is now. Three asks, each over the one before it:
  // everybody clear of the thumbs, then those who matter clear of them, then those in it at all.
  across(n, pad) {
    const v = this.v
    if (!n) return (VW - v) / 2
    const l = (pad.l * v) / VW,
      r = (pad.r * v) / VW
    let x = hold(this.x, v, Math.min(n.l, n.from) - l, Math.max(n.r, n.to) + r)
    x = hold(x, v, n.l - l, n.r + r)
    return clamp(hold(x, v, n.l, n.r), 0, VW - v)
  }
  // ...and its lowest row
  low(n) {
    if (!n) return VH
    const v = this.v
    const rest = FOOT + (VH - FOOT) * ((v - TIGHT) / (VW - TIGHT))
    // at the back of the floor it stands a little higher: her head is out from under the enemy's bar
    const head = n.lane - 62 + ((VH - SLOT) * v) / VW
    const top = Math.min(n.t, n.up)
    return clamp(Math.min(top + rows(v), head), Math.max(n.up < VH ? HOP : DIP, n.b), rest)
  }
}
