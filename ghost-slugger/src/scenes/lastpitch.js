// LAST PITCH: one at-bat after the last boss, before the STAGE 6 tally. The red moon over the
// palace pitches; hold ATTACK to CHARGE and let go as the ball reaches the bat. Every press
// swings. Three strikes is a STRIKE OUT: the night is still won, the bonus and the moon are not.
// The rules and the points are in sim/pitch.js.
import * as g from '../core/gfx.js'
import { W, H, clamp } from '../core/util.js'
import { C, btn, hints } from '../view/ui.js'
import { paletteOf } from '../data/palettes.js'
import { CHARACTERS } from '../data/characters.js'
import { PITCH, PITCH_PTS, STRIKES, beatOf, releaseOf, judge, chargeFrames } from '../sim/pitch.js'
import * as flow from './flow.js'

// the batter's feet, the bat's contact point and the palace plate's own red moon. The plate is
// drawn PLY px down: its art cuts the moon's top 10 px off, so the plate sits low enough for the
// whole disc to clear the top bar and the missing cap is the plate's first rows mirrored (moon()).
// That puts the painted moon's centre at 242,62, radius 38. MX/MY/MR are where the ball comes out
// and goes back in: inside the disc, unchanged.
const BX = 93,
  BY = 218
const ZX = 155,
  ZY = 164
const MX = 242,
  MY = 45,
  MR = 20
// the painted moon itself: it is brought up to full brightness where it shows, above the top bar's
// edge and the far pavilion's roof line (SKY), so there is one moon and no bright disc inside it
const PLY = 34
const PX = 242,
  PY = PLY + 28,
  PR = 38,
  SKY = PLY + 37
const GROUND = 228 // the dirt in front of her feet: a missed ball skips along it, under her
const SCORE_START = 40
const NEXT_AT = 70
const CALL = ['STRIKE ONE', 'STRIKE TWO', 'STRIKE OUT']
const commas = (n) => n.toLocaleString('en-US')

function baseball(x, y, f, r = 6) {
  g.ellipse(x, y, r + 1, r + 1, C.ink)
  g.ellipse(x, y, r, r, C.cream)
  const turn = Math.cos(f * 0.28)
  for (const d of [-1, 1])
    for (let i = -2; i <= 2; i++) {
      const dx = (2 + i * i * 0.5) * d * (r / 7) + turn
      g.rect(x + dx - 1, y + i * 2 * (r / 7), 2, 1, '#d5323a')
    }
}
// where the pitch is k frames after its release: out of the bottom of the moon, speeding up
// into the bat; past the plate it dives into the dirt and skips off to the left, below her feet
function pitchAt(k) {
  const x0 = MX - 6,
    y0 = MY + MR - 6
  if (k <= PITCH.flight) {
    const u = clamp(k / PITCH.flight, 0, 1)
    return {
      x: x0 + (ZX - x0) * u,
      y: y0 + (ZY - y0) * u ** 1.25,
      r: 3 + 3 * u,
      gy: 208 + (GROUND - 2 - 208) * u,
    }
  }
  const j = k - PITCH.flight
  const fall = ZY + 4 * j + 0.2 * j * j
  if (fall < GROUND) return { x: ZX - 1.3 * j, y: fall, r: 6, gy: GROUND }
  // the bounce: low hops, then a roll out of the picture
  const j0 = 10.5
  const x = ZX - 1.3 * j0 - 4.2 * (j - j0)
  return {
    x,
    y: GROUND - Math.abs(Math.sin((j - j0) * 0.35)) * 5 * Math.max(0, 1 - (j - j0) / 24),
    r: 6,
    gy: GROUND,
    down: true,
  }
}

// the palace plate, and above its top edge its own first rows mirrored: sky to the top bar.
// The mirrored rows carry the moon's wider chord, so outside the disc (cap false) sky from
// further left goes over that mirrored moon, and over nothing else.
function plate(a, cap = false) {
  g.plate('palace', 0, PLY, a)
  const im = g.img.palace
  if (!im) return
  const c = g.ctx
  c.save()
  c.beginPath()
  c.rect(0, 18, W, PLY - 18)
  c.clip()
  c.globalAlpha = a
  c.imageSmoothingEnabled = true
  c.translate(0, PLY)
  c.scale(1, -1)
  c.drawImage(im, 0, 0, W, H)
  if (!cap) {
    c.beginPath()
    c.arc(PX, PY - PLY, PR + 1, 0, Math.PI * 2)
    c.clip()
    c.globalAlpha = 1
    c.fillStyle = C.ink
    c.fillRect(PX - PR - 1, 0, PR * 2 + 2, PLY - 18)
    c.globalAlpha = a
    c.drawImage(im, 104, 0, W, H)
  }
  c.restore()
  c.imageSmoothingEnabled = false
}
// a lamp of the count board: lit with a glint, dark with a socket
function lamp(x, y, on, c) {
  if (on) {
    g.alpha(0.3)
    g.ellipse(x, y, 6, 6, c)
    g.alpha(1)
  }
  g.ellipse(x, y, 4, 4, on ? c : '#4a4270')
  if (on) g.rect(x - 2, y - 2, 2, 1, C.cream)
  else g.ellipse(x, y, 3, 3, '#1a1430')
}
// a floodlight the ghosts could build: a pole and two racks of paper lanterns
function lights(x, f) {
  g.rect(x - 1, 84, 3, 128, '#1c1426')
  g.rect(x - 1, 84, 1, 128, '#3a2a48')
  g.alpha(0.07)
  g.ellipse(x, 78, 25, 18, '#ffb35a')
  g.ellipse(x, 78, 17, 13, '#ffb35a')
  g.alpha(1)
  for (let r = 0; r < 2; r++) {
    const y = 66 + r * 13
    g.rect(x - 15, y, 31, 2, '#1c1426')
    for (let i = -1; i <= 1; i++) {
      const lx = x + i * 10
      // now and then one gutters
      const low = Math.sin(f * 0.13 + i * 2.1 + r * 4.3 + x) > 0.94
      g.rect(lx - 3, y + 2, 6, 8, '#c02a3a')
      g.rect(lx - 3, y + 3, 6, 6, low ? '#c8782a' : '#ffb35a')
      g.rect(lx - 2, y + 4, 4, 4, low ? '#ffb35a' : '#fff0c0')
    }
  }
}
// a jangseung for a backstop post: a carved face under a hat, staring at the plate
function post(x, top, base, w) {
  const l = x - (w >> 1)
  g.rect(l - 1, top - 1, w + 2, base - top + 2, C.ink)
  g.rect(l, top, w, base - top, '#6a4630')
  g.rect(l + w - 2, top, 2, base - top, '#3e2618')
  g.rect(l, top, 1, base - top, '#8a6040')
  g.rect(l - 2, top + 4, w + 4, 2, '#3e2618')
  g.rect(l + 1, top + 9, 2, 2, C.cream)
  g.rect(l + w - 4, top + 9, 2, 2, C.cream)
  g.rect(l + 2, top + 10, 1, 1, C.ink)
  g.rect(l + w - 3, top + 10, 1, 1, C.ink)
  g.rect(l + 1, top + 15, w - 3, 2, '#c02a3a')
  g.rect(l + 2, top + 15, 1, 1, C.cream)
  g.rect(l + 4, top + 15, 1, 1, C.cream)
  for (let y = top + 24; y < base - 6; y += 9) g.rect(l + 2, y, w - 5, 1, '#3e2618')
}
// behind the batter: the net between two posts, torn where something went through it
function backstop() {
  post(46, 128, 213, 7)
  const at = (u, v) => {
    const y0 = 122 + 9 * u
    return [13 + 30 * u, y0 + (226 - 14 * u - y0) * v]
  }
  const hole = (x, y) =>
    ((x - 29) / 8) ** 2 + ((y - 162) / 15) ** 2 < 1 || (x > 31 && y < 132 + (x - 31) * 1.6)
  const col = 'rgba(196,190,222,.42)'
  const strand = (a, b) => !hole(...a) && !hole(...b) && g.line(a[0], a[1], b[0], b[1], col)
  for (let i = 0; i <= 6; i++) for (let j = 0; j < 20; j++) strand(at(i / 6, j / 20), at(i / 6, (j + 1) / 20))
  for (let j = 0; j <= 20; j++) for (let i = 0; i < 6; i++) strand(at(i / 6, j / 20), at((i + 1) / 6, j / 20))
  // the frayed ends
  g.line(26, 147, 25, 153, col)
  g.line(33, 150, 34, 157, col)
  g.line(36, 136, 35, 143, col)
  post(9, 118, 229, 9)
}
// the crowd on the far side of the yard: the night's own ghosts, black against the palace lamps
// with the moon on their shoulders, all of them turned to the bat. [idle frame, the lit eye's
// place on it counted from the feet, its colour]
const CROWD = [
  ['foes:4', 8, 92, '#8df0f0'],
  ['nightwatch:12', 26, 102, '#ff7a5a'],
  ['nongak:8', 9, 86, '#ffd84a'],
  ['visitors:12', 21, 97, '#8df0f0'],
  ['daljip:8', 5, 73, '#ffc23a'],
  ['gut:0', 13, 86, '#ffd84a'],
]
function crowd(f) {
  for (let i = 0; i < 9; i++) {
    const [key, ex, ey, c] = CROWD[(i * 5 + 3) % 6]
    const back = i < 4
    const x = back ? 244 + i * 64 : 213 + (i - 4) * 64
    const y = (back ? 206 : 213) + Math.round(Math.sin(f * 0.045 + i * 1.7) * 0.7)
    const o = { flip: true, scale: back ? 0.42 : 0.5 }
    g.spr(key, x, y, { ...o, sil: '#6a1c38', ox: -1, oy: -1 })
    g.spr(key, x, y, { ...o, sil: back ? '#1c1230' : '#120b20' })
    g.rect(Math.round(x - ex * o.scale) - 1, Math.round(y - ey * o.scale), 2, 1, c)
  }
}
// the dirt, the chalk box round her feet and the plate under the ball's line
function box() {
  g.alpha(0.34)
  g.ellipse(112, 220, 78, 10, '#6a4a40')
  g.alpha(1)
  const chalk = 'rgba(255,246,224,.62)'
  for (const [a, b] of [
    [70, 97],
    [100, 119],
    [122, 133],
  ])
    g.rect(a, 211, b - a, 1, chalk)
  for (const [a, b] of [
    [57, 80],
    [84, 110],
    [113, 125],
  ])
    g.rect(a, 229, b - a, 2, chalk)
  g.line(69, 212, 58, 228, chalk)
  g.line(133, 212, 125, 228, chalk)
  g.rect(147, 219, 17, 1, C.cream)
  g.rect(145, 220, 21, 2, C.cream)
  g.rect(148, 222, 15, 1, '#b8b0c8')
  g.rect(145, 223, 21, 1, 'rgba(5,4,14,.6)')
}

export class LastPitch {
  constructor(run, tally = null) {
    this.run = run
    // the STAGE 6 tally waits behind the swing (flow.roomCleared); null on a run an older build
    // suspended here, which had its tally already
    this.tally = tally
    this.strikes = run.strikes || 0
    this.n = this.strikes // pitch number: a reload keeps the count
    this.f = 0
    this.reset()
  }
  reset() {
    this.t = 0
    this.sw = null // the frame the bat was let go this pitch
    this.swung = false // a real swing at a thrown ball: one per pitch
    this.why = null // EARLY / LATE / NO SWING
    this.struck = false // this pitch's strike is already in the save
    this.call = null
    this.contact = null
  }
  enter(game) {
    game.music(null)
    if (!this.res) game.suspend(this.run, { s: 'pitch', tally: this.tally })
  }
  // on the touchscreen the fight's own pad, so ATK can be held for the CHARGE
  batOnly = true
  wantsPad() {
    return !this.res && !this.hit && !this.paused
  }
  // a tap now would meet the ball (the QA journey presses on it)
  get ready() {
    if (this.res || this.hit || this.swung || this.sw != null) return false
    const d = this.t + 1 + PITCH.lag - beatOf(this.n)
    return d >= -PITCH.win && d <= PITCH.win
  }
  update(game) {
    this.f++
    const inp = game.input
    if (this.res) return this.after(game)
    // every PAUSE of the CONTROLS sheet stops the pitch, a gamepad's START too, as in a fight
    if (inp.pressed.pause) {
      this.paused = !this.paused
      game.sfx('pause')
      if (!this.paused) this.drop(inp)
      return
    }
    if (this.paused) {
      if (inp.pressed.a || inp.pressed.ok) {
        this.paused = false
        this.drop(inp)
      }
      return
    }
    if (this.hs > 0) return void this.hs--
    if (this.hit) return this.flight(game)
    const t = ++this.t,
      beat = beatOf(this.n),
      rel = releaseOf(this.n)
    if (t === 1 && !this.n) game.sfx('ready')
    if (t === rel - PITCH.tell) {
      game.sfx('tell')
      game.sfx('rumble')
      game.sfx('pitchwind', { dur: PITCH.tell / 60 })
    }
    if (t === rel) game.sfx('pitch', { dur: PITCH.flight / 60 })
    // NOW! has a tick as the window opens, as the word comes up
    if (t + 1 + PITCH.lag === beat - PITCH.win && !this.swung && !this.why) game.sfx('now')
    // the bat: press to wind up (the CHARGE builds while held), let go to swing
    const busy = this.swung || (this.sw != null && t - this.sw < 30)
    if (this.sw != null && !this.swung && t - this.sw >= 30) this.sw = null
    if (!busy) {
      if (this.hold == null && (inp.pressed.a || inp.pressed.ok)) {
        this.hold = 0
        this.lvl = 0
      }
      if (this.hold != null) {
        if (inp.held.a || inp.held.ok) this.charge(game)
        else this.swing(game, t)
      } else if (inp.pointer) this.swing(game, t)
    }
    if (this.contact && t >= this.contact.at) return this.connect(game)
    // let it go by: the window is gone
    if (!this.swung && !this.why && t + PITCH.lag > beat + PITCH.win) this.why = 'NO SWING'
    if (this.why && !this.struck) this.strike(game)
    // the ball in the dirt: the call
    if (!this.call && t === beat + 30) {
      if (!this.struck) this.strike(game)
      this.call = { t, n: this.strikes }
      this.strikes++
      game.sfx('strike', { n: this.strikes - 1 })
      if (this.strikes >= STRIKES) {
        game.sfx('strikeout', { delay: 0.5 })
        return this.finish(game, 'out')
      }
      this.run.strikes = this.strikes
      game.suspend(this.run, { s: 'pitch', tally: this.tally })
    }
    if (t === beat + 10 + 1) game.sfx('land')
    if (this.call && t >= this.call.t + 62) {
      this.n++
      this.reset()
    }
  }
  // the strike goes into the save the moment it is decided, not at the call about 55 frames
  // later: a reload in between was a free do-over. The call still shows when the ball lands.
  strike(game) {
    this.struck = true
    if (this.strikes + 1 >= STRIKES) return this.bank(game, 'out')
    this.run.strikes = this.strikes + 1
    game.suspend(this.run, { s: 'pitch', tally: this.tally })
  }
  pauseNow(game) {
    if (this.res || this.paused) return
    this.paused = true
    game.sfx('pause')
  }
  // a CHARGE let go of during the pause is given up, not swung at the first frame back (START is
  // held here too, and is no swing)
  drop(inp) {
    if (inp.held.a || (inp.held.ok && !inp.held.pause)) return
    this.hold = null
    this.lvl = 0
  }
  charge(game) {
    this.hold++
    const full = chargeFrames(this.run.build)
    const lvl = this.hold >= full ? 2 : this.hold >= Math.round(full * 0.4) ? 1 : 0
    if (lvl > this.lvl) {
      this.lvl = lvl
      game.sfx('charge', { lvl })
      this.ringF = this.f
    }
  }
  swing(game, t) {
    const charged = this.lvl === 2
    this.hold = null
    this.lvl = 0
    this.sw = t
    this.charged = charged
    game.sfx(charged ? 'bigswing' : 'swing')
    // nothing thrown yet: a practice swing, no strike
    if (t < releaseOf(this.n) || this.call) return
    this.swung = true
    const j = judge(t, beatOf(this.n), charged, this.run.build.sweetWin)
    if (j === 'early' || j === 'late') this.why = j.toUpperCase()
    else this.contact = { at: t + PITCH.lag, res: j }
  }
  // bat on ball: a hit stop, then the ball goes back into the moon
  connect(game) {
    const res = this.contact.res
    const at = pitchAt(this.t - releaseOf(this.n))
    this.hit = { res, f: 0, x: at.x, y: at.y, fly: res === 'sweet' ? 20 : 32 }
    this.hs = res === 'sweet' ? 16 : 10
    this.contact = null
    this.why = null
    game.sfx(res === 'sweet' ? 'sweetspot' : 'homerun')
  }
  flight(game) {
    const h = this.hit
    if (++h.f < h.fly) return
    game.sfx('mooncrack', { sweet: h.res === 'sweet' })
    this.finish(game, h.res)
  }
  // the result is banked at once and the save moves on to the tally, so a reload neither
  // replays the at-bat nor pays it twice
  bank(game, res) {
    if (this.banked) return
    this.banked = res
    const run = this.run
    const before = run.score
    run.addScore(PITCH_PTS[res], { ext: false })
    this.gain = run.score - before
    run.lastPitch = res
    // the moon shot is a home run like any other on the run's record
    if (res === 'sweet' || res === 'homer') run.homers++
    delete run.strikes
    this.next = this.tally && { ...this.tally, pitch: { res, pts: this.gain } }
    game.suspend(run, this.next ? { s: 'tally', tally: this.next } : { s: 'pitch' })
  }
  finish(game, res) {
    this.bank(game, res)
    this.res = res
    this.resF = 0
  }
  after(game) {
    const k = ++this.resF
    if (k === SCORE_START && this.gain) game.sfx('coin')
    const inp = game.input
    if (k > 170 || (k > NEXT_AT && (inp.pressed.a || inp.pressed.ok || inp.pointer))) {
      this.res = this.res + '!' // once
      flow.afterPitch(game, this.run, this.next)
    }
  }
  draw(game) {
    const { run, f } = this
    const res = this.res?.replace('!', '')
    const hit = this.hit
    g.camera(null)
    g.rect(0, 0, W, H, C.ink)
    plate(0.62)
    this.drawMoon(res)
    crowd(f)
    lights(30, f)
    lights(454, f)
    backstop()
    box()
    const t = this.t,
      rel = releaseOf(this.n),
      beat = beatOf(this.n)
    // the batter
    const k = this.sw != null ? t - this.sw : -1
    const out = res === 'out'
    let pose = this.hold != null ? 4 : 0
    // On the last frozen frame hs is zero but the ball is still on the bat.
    if (hit || (res && !out)) pose = hit?.f === 0 ? 6 : hit && hit.f < 10 ? 7 : 9
    else if (k >= 0 && (this.swung || k < 30))
      pose = k < PITCH.lag ? 4 : k < PITCH.lag + 6 ? 6 : k < PITCH.lag + 14 ? 7 : 9
    if (out) pose = 0
    g.ellipse(BX, BY, 48, 6, 'rgba(5,4,14,.72)')
    const key = CHARACTERS[run.char].sheet + ':' + pose
    const pal = paletteOf(run.char, run.color)
    if (this.hold != null) {
      const lvl = this.lvl
      const c = lvl === 2 ? '#ffcf3f' : lvl === 1 ? '#fff6e0' : '#8a86a8'
      g.ring(BX + 6, BY - 2, 30 + Math.sin(f * 0.5) * 2, 6, c)
      g.sprRim(key, BX, BY, c, { hue: pal, flash: lvl === 2 && f - this.ringF < 8 ? 0.5 : 0 })
      if (f - (this.ringF ?? -99) < 15)
        g.ring(BX, BY - 60, 20 + (f - this.ringF) * 3, 20 + (f - this.ringF) * 3, c)
    } else g.sprHue(key, BX, BY, pal, { flash: this.hs > 0 ? 0.4 : 0 })
    // the swing's arc, also on a whiff: you see it go through nothing
    if (k >= PITCH.lag && k < PITCH.lag + 8 && !hit) {
      const r = this.charged ? 46 : 38
      for (let i = 0; i < 6; i++) {
        const a = -1.1 + ((k - PITCH.lag) / 8) * 1.6 + i * 0.12
        g.rect(BX + 14 + Math.cos(a) * r, BY - 62 + Math.sin(a) * r, 3, 3, this.charged ? C.gold : C.cream)
      }
    }
    // the plate: a ring that closes on the ball's frame
    if (!hit && !res && t >= rel - PITCH.tell) {
      const left = beat - t
      const col = Math.abs(left) <= PITCH.win ? C.gold : C.cyan
      const r = 9 + Math.max(0, left) * 0.55
      if (left > -PITCH.win) {
        g.ring(ZX, ZY, r, r, col)
        g.ring(ZX, ZY, 8, 8, col)
      }
    }
    // the ball
    if (hit) {
      const q = clamp(hit.f / hit.fly, 0, 1)
      const lift = hit.res === 'sweet' ? 0 : 40
      const at = (u) => [
        hit.x + (MX - hit.x) * u,
        hit.y + (MY + 8 - hit.y) * u - lift * Math.sin(Math.PI * u),
      ]
      if (q > 0)
        for (let i = 0; i < 10; i++) {
          const a = q * (0.1 + 0.09 * i),
            b = a + q * 0.09
          const [x0, y0] = at(a),
            [x1, y1] = at(b)
          g.line(x0, y0, x1, y1, '#ec4040', 2 + i * 0.6)
          g.line(x0, y0, x1, y1, C.gold, 1 + i * 0.4)
          if (i > 4) g.line(x0, y0, x1, y1, C.cream, 2)
        }
      const [x, y] = at(q)
      if (this.hs > 0 || hit.f < 6)
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4,
            rr = 10 + (16 - this.hs) * 2
          g.line(
            hit.x + Math.cos(a) * rr * 0.4,
            hit.y + Math.sin(a) * rr * 0.4,
            hit.x + Math.cos(a) * rr,
            hit.y + Math.sin(a) * rr,
            i % 2 ? C.cream : C.gold,
            2
          )
        }
      baseball(x, y, f, Math.max(3, 6 - q * 3))
    } else if (!res && t >= rel) {
      const b = pitchAt(t - rel)
      if (b.x > -10) {
        g.ellipse(b.x, b.gy, b.r, 2, 'rgba(5,4,14,.55)')
        if (!b.down)
          for (let i = 3; i > 0; i--) {
            const p = pitchAt(t - rel - i * 1.5)
            g.ellipse(p.x, p.y, p.r - i, p.r - i, i > 1 ? '#148ca3' : C.cyan)
          }
        baseball(b.x, b.y, f, b.r)
        // the dirt where it lands
        if (t - rel >= PITCH.flight + 10 && t - rel < PITCH.flight + 22)
          for (let i = 0; i < 5; i++) {
            const kk = t - rel - PITCH.flight - 10
            g.rect(142 - i * 7 - kk, GROUND - 2 - ((i * 5 + kk) % 9), 3, 2, '#8a7a90')
          }
      }
    } else if (!res && t >= rel - PITCH.tell) {
      // the wind-up: a glint at the bottom of the moon
      const s = 2 + ((t - rel + PITCH.tell) / PITCH.tell) * 4
      g.ellipse(MX - 6, MY + MR - 6, s, s, C.cream)
    }
    this.drawText(game, res)
    if (this.paused) {
      g.alpha(0.6)
      g.rect(0, 18, W, 214, C.ink)
      g.alpha(1)
      g.text('PAUSE', W / 2, 104, { f: 'l', s: 2, c: C.cream, align: 'center', ol: C.ink })
    }
  }
  // the palace plate's own moon, brought up bright; it swells before a pitch and breaks on a hit
  drawMoon(res) {
    const t = this.t
    const rel = releaseOf(this.n)
    const swell =
      !res && !this.hit && t >= rel - PITCH.tell && t < rel ? (t - rel + PITCH.tell) / PITCH.tell : 0
    g.ctx.save()
    g.ctx.beginPath()
    g.ctx.rect(0, 18, W, SKY - 18)
    g.ctx.clip()
    g.ctx.save()
    g.ctx.beginPath()
    g.ctx.arc(PX, PY, PR, 0, Math.PI * 2)
    g.ctx.clip()
    plate(1, true)
    if (swell) {
      g.alpha(0.25 * swell)
      g.rect(PX - PR, PY - PR, PR * 2, PR * 2, '#ff6a6a')
      g.alpha(1)
    }
    if (res && res !== 'out') {
      const k = clamp(this.resF / 10, 0, 1)
      // the cracks run out from where the ball went in; a SWEET SPOT splits it and drains the red
      const n = res === 'sweet' ? 9 : 5
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.4
        let x = MX,
          y = MY + 8
        for (let s = 1; s <= 4; s++) {
          const r = (PR / 4) * s * k
          const nx = MX + Math.cos(a + Math.sin(i * 7 + s) * 0.35) * r,
            ny = MY + 8 + Math.sin(a + Math.sin(i * 7 + s) * 0.35) * r
          g.line(x, y, nx, ny, '#fff6e0', res === 'sweet' ? 2 : 1)
          x = nx
          y = ny
        }
      }
      if (res === 'sweet') {
        g.alpha(Math.min(0.55, this.resF / 60))
        g.rect(PX - PR, PY - PR, PR * 2, PR * 2, '#d8d0e8')
        g.alpha(1)
      }
    }
    g.ctx.restore()
    // the ring keeps to the sky: below SKY the moon is behind the roofs
    const pulse = Math.sin(this.f / 7)
    g.ring(PX, PY, PR + 2 + pulse + swell * 4, PR + 2 + pulse + swell * 4, swell ? '#ff6a6a' : '#8d1234')
    g.ctx.restore()
    if (res && res !== 'out' && this.resF < 24) {
      const r = MR + this.resF * 4
      g.ring(MX, MY + 8, r, r, '#fff6e0', 2)
    }
  }
  drawText(game, res) {
    const run = this.run
    const t = this.t
    const mid = (s, y, c, font = 'm', sc) =>
      g.text(s, W / 2, y, { f: font, s: sc, c, align: 'center', ol: C.ink })
    g.rect(0, 0, W, 18, C.ink)
    g.rect(0, 232, W, H - 232, C.ink)
    g.text('05:46  인왕산', 10, 4, { f: 'm', c: C.cream })
    g.text('LAST PITCH', W - 10, 4, { f: 'm', c: C.red, align: 'right' })
    // the count board, top left (the touch pad's II is top right): yellow S lamps, a red O
    g.rect(5, 21, 50, 29, C.ink)
    g.rect(6, 22, 48, 27, C.panel)
    g.rect(6, 22, 48, 1, C.line)
    g.text('S', 11, 25, { f: 'm', c: C.gold })
    g.text('O', 11, 37, { f: 'm', c: C.red })
    for (let i = 0; i < STRIKES - 1; i++) lamp(31 + i * 12, 29, i < this.strikes, C.gold)
    lamp(31, 41, res === 'out', '#ff3a48')
    const a = btn(game, 'a')
    if (res) {
      if (res === 'out') mid('STRIKE OUT', 92, C.red, 'l', 2)
      else {
        // right of centre: the ball's streak from the bat to the moon stays clear of the words
        const cx = 304
        const put = (s, y, sc) => g.text(s, cx, y, { f: 'l', s: sc, c: C.gold, align: 'center', ol: C.ink })
        if (res === 'sweet') put('SWEET SPOT', 106)
        put('HOME RUN', 122, 2)
        // the bonus rises onto the stack
        const k = this.resF
        if (k > 12 && this.gain) {
          g.alpha(Math.min(1, (k - 12) / 8))
          put('+' + commas(this.gain), (res === 'sweet' ? 97 : 113) - Math.min(10, (k - 12) * 0.5))
          g.alpha(1)
        }
      }
      // the score counts the bonus in
      const counted = clamp((this.resF - SCORE_START) / (NEXT_AT - SCORE_START), 0, 1)
      const shown = run.score - Math.round(this.gain * (1 - counted))
      mid('SCORE ' + String(shown).padStart(8, '0'), 236, C.cream)
      if (this.resF > NEXT_AT) hints(game, [['ok', 'NEXT']])
      return
    }
    // paused (ESC, II, or the tab lost focus): the bar says how to go on, not how to swing
    if (this.paused) return hints(game, [['ok', 'RESUME', game.touchMode ? C.gold : C.cream]], 249)
    if (this.call && t - this.call.t < 50) mid(CALL[this.call.n], 92, C.red, 'l', 2)
    if (!this.n && t < 70) mid('BATTER UP', 92, C.gold, 'l', 2)
    const left = beatOf(this.n) - t
    const now = this.ready || (this.hold != null && Math.abs(left + PITCH.lag) <= PITCH.win)
    if (this.hit) mid('', 240, C.gold)
    else if (this.why) mid(this.why, 236, C.cyan, 'l')
    else if (now) {
      mid('NOW!', 236, C.gold, 'l')
      // and where the eyes are: under the ring the ball is closing on
      g.text('NOW!', ZX, ZY + 15, { f: 'm', c: this.f & 2 ? C.gold : C.cream, align: 'center', ol: C.ink })
    } else if (this.hold != null && this.lvl === 2) mid('RELEASE ON THE BALL', 238, C.gold)
    else mid(a + ' HOLD  CHARGE    RELEASE  SWING', 238, C.cream)
    // the CHARGE meter: a notch where the bat starts to glow, gold when it is full
    if (!this.hit) {
      const full = chargeFrames(run.build)
      const q = this.hold != null ? clamp(this.hold / full, 0, 1) : 0
      const x = W / 2 - 48,
        y = 255
      g.text('CHARGE', x - 4, y - 2, { f: 's', c: q >= 1 ? C.gold : C.dim, align: 'right' })
      g.rect(x - 1, y - 1, 98, 7, q >= 1 && this.f & 4 ? C.gold : C.line)
      g.rect(x, y, 96, 5, '#16102a')
      g.rect(
        x,
        y,
        Math.round(96 * q),
        5,
        q >= 1 ? (this.f & 4 ? C.gold : C.cream) : q >= 0.4 ? C.cream : '#8a86a8'
      )
      g.rect(x + Math.round(96 * 0.4), y - 1, 1, 7, C.ink)
      if (q >= 1) g.text('MAX', x + 101, y - 2, { f: 's', c: C.gold })
    }
  }
}
