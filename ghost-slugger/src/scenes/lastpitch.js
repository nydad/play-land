// LAST PITCH: one at-bat after the last boss, before the STAGE 6 tally. The red moon over the
// palace pitches; hold ATTACK to CHARGE and let go as the ball reaches the bat. Every press
// swings. Three strikes is a STRIKE OUT: the night is still won, the bonus and the moon are not.
// The rules and the points are in sim/pitch.js.
import * as g from '../core/gfx.js'
import { W, H, clamp } from '../core/util.js'
import { C, btn } from '../view/ui.js'
import { paletteOf } from '../data/palettes.js'
import { CHARACTERS } from '../data/characters.js'
import { PITCH, PITCH_PTS, STRIKES, beatOf, releaseOf, judge, chargeFrames } from '../sim/pitch.js'
import * as flow from './flow.js'

// the batter's feet, the bat's contact point and the palace plate's own red moon (the plate is drawn
// 20 px down, which puts the painted moon's centre at 242,48, radius 38). MX/MY/MR are where the
// ball goes in and the bonus rises from, high enough to clear SWEET SPOT.
const BX = 93,
  BY = 218
const ZX = 155,
  ZY = 164
const MX = 242,
  MY = 45,
  MR = 20
// the painted moon itself: it is brought up to full brightness where it shows, above the top bar's
// edge and the far pavilion's roof line (SKY), so there is one moon and no bright disc inside it
const PX = 242,
  PY = 48,
  PR = 38,
  SKY = 57
const GROUND = 228 // the dirt in front of her feet: a missed ball skips along it, under her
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
      gy: 196 + (GROUND - 2 - 196) * u,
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
  wantsPad() {
    return !this.res && !this.hit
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
    // Enter is START as well as PAUSE: only Esc, P and the pad's II stop the pitch
    if (inp.pressed.pause && !inp.pressed.ok) {
      this.paused = !this.paused
      game.sfx('select')
      return
    }
    if (this.paused) {
      if (inp.pressed.a || inp.pressed.ok || inp.pointer) this.paused = false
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
    }
    if (t === rel) game.sfx('shoot')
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
      game.sfx('deny')
      if (this.strikes >= STRIKES) {
        game.sfx('stomp')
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
    game.sfx('select')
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
    game.sfx('homerun')
    if (res === 'sweet') game.sfx('crit')
  }
  flight(game) {
    const h = this.hit
    if (++h.f < h.fly) return
    game.sfx('burst')
    if (h.res === 'sweet') game.sfx('boom')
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
    if (k === 40 && this.gain) game.sfx('coin')
    const inp = game.input
    if (k > 170 || (k > 70 && (inp.pressed.a || inp.pressed.ok || inp.pointer))) {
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
    g.plate('palace', 0, 20, 0.62)
    this.drawMoon(res)
    const t = this.t,
      rel = releaseOf(this.n),
      beat = beatOf(this.n)
    // the batter
    const k = this.sw != null ? t - this.sw : -1
    const out = res === 'out'
    let pose = this.hold != null ? 4 : 0
    if (hit || (res && !out)) pose = hit && hit.f < 3 && this.hs > 0 ? 6 : hit && hit.f < 10 ? 7 : 9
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
      g.text('PAUSE', W / 2, 104, { f: 'l', s: 2, c: C.gold, align: 'center', ol: C.ink })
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
    g.plate('palace', 0, 20, 1)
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
    // the strike lamps, as on a scoreboard
    g.text('S', W - 52, 24, { f: 's', c: C.dim, ol: C.ink })
    for (let i = 0; i < STRIKES - 1; i++)
      g.ellipse(W - 40 + i * 10, 28, 3, 3, i < Math.min(this.strikes, STRIKES - 1) ? '#ff3a48' : '#3a3450')
    const a = btn(game, 'a')
    if (res) {
      if (res === 'out') mid('STRIKE OUT', 92, C.red, 'l', 2)
      else {
        if (res === 'sweet') mid('SWEET SPOT', 98, C.gold, 'l')
        mid('HOME RUN', 114, C.gold, 'l', 2)
        // the bonus rises off the moon
        const k = this.resF
        if (k > 12 && this.gain) {
          g.alpha(Math.min(1, (k - 12) / 8))
          g.text('+' + commas(this.gain), MX, MY + MR + 22 - Math.min(10, (k - 12) * 0.5), {
            f: 'l',
            c: C.gold,
            align: 'center',
            ol: C.ink,
          })
          g.alpha(1)
        }
      }
      // the score counts the bonus in
      const shown = run.score - Math.round(this.gain * Math.max(0, 1 - Math.max(0, this.resF - 40) / 40))
      mid('SCORE ' + String(shown).padStart(8, '0'), 236, C.cream)
      if (this.resF > 70) mid(a + ' NEXT', 252, C.dim, 's')
      return
    }
    if (this.call && t - this.call.t < 50) mid(CALL[this.call.n], 92, C.red, 'l', 2)
    if (!this.n && t < 70) mid('BATTER UP', 92, C.gold, 'l', 2)
    const left = beatOf(this.n) - t
    if (this.hit) mid('', 240, C.gold)
    else if (this.why) mid(this.why, 238, C.cyan, 'l')
    else if (this.ready || (this.hold != null && Math.abs(left + PITCH.lag) <= PITCH.win))
      mid('NOW!', 238, C.gold, 'l')
    else if (this.hold != null && this.lvl === 2) mid('RELEASE ON THE BALL', 240, C.gold)
    else mid(a + ' HOLD  CHARGE    RELEASE  SWING', 240, C.cream)
  }
}
