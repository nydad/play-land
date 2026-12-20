// The six knots are undone. One last swing with the real attack button.
// The boss win is safe. A miss re-pitches the ball and a second miss stops it on the bat.
import * as g from '../core/gfx.js'
import { W, H, clamp } from '../core/util.js'
import { C, btn } from '../view/ui.js'
import { paletteOf } from '../data/palettes.js'
import { CHARACTERS } from '../data/characters.js'
import { ending } from './flow.js'

const BEAT = 68,
  WINDOW = 10,
  START = 112
const X = 155,
  Y = 164
const moon = [322, 94]

function baseball(x, y, f, r = 7) {
  g.ellipse(x, y, r + 1, r + 1, C.ink)
  g.ellipse(x, y, r, r, C.cream)
  const turn = Math.cos(f * 0.28)
  for (const d of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const dx = (2 + i * i * 0.55) * d + turn
      g.rect(x + dx - 1, y + i * 2, 2, 1, '#d5323a')
    }
  }
}

export class LastPitch {
  constructor(run) {
    this.run = run
    this.t = -START
    this.misses = 0
    this.hit = 0
    this.f = 0
  }
  enter(game) {
    game.music(null)
    game.suspend(this.run, { s: 'pitch' })
  }
  get ready() {
    return Math.abs(this.t - BEAT) <= WINDOW
  }
  update(game) {
    this.f++
    const inp = game.input
    const swing = inp.pressed.a || inp.pressed.ok || inp.pointer
    if (this.hit) {
      this.hit++
      if (this.hit === 42) ending(game, this.run)
      return
    }
    if (this.t < 0 && !this.misses && this.f > 24 && swing) this.t = -1
    if (this.t === -START + 10) game.sfx('blip')
    if (this.t === -1) game.sfx('swing')
    if (this.t === BEAT - WINDOW) game.sfx('charge', { lvl: 2 })
    const assisted = this.misses >= 2
    if (this.t >= 0 && !this.early && (swing || (assisted && inp.held.a && this.t === BEAT))) {
      if (this.ready) {
        this.hit = 1
        this.run.lastPitch = Math.abs(this.t - BEAT) <= 3 && this.misses < 2 ? 'sweet' : 'homer'
        game.sfx('homerun')
        return
      }
      if (!assisted && this.t < BEAT - WINDOW) {
        this.early = true
        this.swingAt = this.t
        game.sfx('bigswing')
      }
    }
    if (this.misses >= 2 && this.t === BEAT && !this.early) return
    if (++this.t > BEAT + 40) {
      this.misses++
      this.t = -56
      this.reason = this.early ? '조금 늦게!' : '조금 더 빨리!'
      this.early = false
    }
  }
  draw(game) {
    const { run, t, hit, f } = this
    const held = this.misses >= 2 && t === BEAT
    const ink = (x, y, w, h) => g.rect(x, y, w, h, C.ink)
    const mid = (s, y, c, font = 'm') => g.text(s, W / 2, y, { f: font, c, align: 'center', ol: C.ink })
    const [mx, my] = moon
    ink(0, 0, W, H)
    g.plate('palace', 0, 20, 0.6)
    const k = clamp((hit - 12) / 29, 0, 1)
    const pulse = Math.sin(f / 7)
    // The very same gate the radio showed over Jamsil. Keep its original pixels.
    const gate = g.img.story_gate
    if (gate) {
      g.ctx.save()
      g.ctx.beginPath()
      g.ctx.arc(mx, my, 60, 0, Math.PI * 2)
      g.ctx.clip()
      g.ctx.drawImage(gate, mx - 250, my - 60)
      g.ctx.restore()
    } else g.ellipse(mx, my, 52, 52, '#831436')
    g.ring(mx, my, 60, 60, '#ed3553')
    g.ring(mx, my, 62 + pulse, 62 + pulse, '#8d1234')
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + f * 0.012
      const r = 60 + 2 * pulse + 32 * k
      g.rect(mx + Math.cos(a) * r - 2, my + Math.sin(a) * r - 2, 4, 4, C.gold)
    }
    const spin = hit || (this.early ? t - this.swingAt + 1 : 0)
    const pose = spin > 0 ? (spin < 13 ? 6 : spin < 20 ? 7 : 9) : t < -15 ? 0 : 4
    g.ellipse(93, 218, 48, 6, 'rgba(5,4,14,.72)')
    g.sprHue(CHARACTERS[run.char].sheet + ':' + pose, 93, 218, paletteOf(run.char, run.color), {
      flash: hit > 0 && hit < 12 ? 0.32 : 0,
    })
    if (!hit) {
      const col = this.ready && !this.early ? C.gold : C.cyan
      const gap = t < 0 ? 42 : 16 + Math.min(26, Math.abs(t - BEAT) * 0.5)
      for (const d of [-1, 1]) {
        const x = X + d * 19
        g.line(x, Y - 12, x, Y + 12, col, 2)
        for (const v of [-1, 1]) g.line(x, Y + v * 12, x - d * 6, Y + v * 12, col, 2)
      }
      g.ring(X, Y, gap, gap, col)
      const u = Math.max(0, t) / BEAT
      // The ball eases into the strike zone. The entire lit window is on the bat.
      const v = 1 - u
      const bx = X + v * (61 + 177 * Math.abs(v)),
        by = Y - 48 * v * v - 30 * Math.sin(Math.PI * u) * Math.abs(v)
      if (t >= 0 && !held)
        for (let i = 4; i > 0; i--) {
          g.ellipse(bx + i * (2 + 3 * Math.abs(v)), by - i * 2, 7 - i, 7 - i, i > 2 ? '#148ca3' : C.cyan)
        }
      baseball(bx, by + (t < 0 ? pulse * 3 : 0), held ? BEAT : f)
    } else {
      const x = X + (mx - X) * k,
        y = Y + (my - Y) * k - 23 * Math.sin(Math.PI * k)
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4,
          r = 9 + Math.min(20, hit) * 2
        if (hit < 22)
          g.line(
            X + Math.cos(a) * r * 0.45,
            Y + Math.sin(a) * r * 0.45,
            X + Math.cos(a) * r,
            Y + Math.sin(a) * r,
            i % 2 ? C.cream : C.gold,
            2
          )
      }
      if (k > 0) {
        for (let i = 0; i < 10; i++) {
          const a = k * (0.12 + 0.088 * i),
            b = a + k * 0.088
          const path = (q) => Y + (my - Y) * q - 23 * Math.sin(Math.PI * q)
          const x0 = X + (mx - X) * a,
            x1 = X + (mx - X) * b
          g.line(x0, path(a), x1, path(b), '#ec4040', 2 + i)
          g.line(x0, path(a), x1, path(b), C.gold, 1 + i * 0.65)
          if (i > 3) g.line(x0, path(a), x1, path(b), C.cream, 2)
        }
      }
      baseball(x, y, f)
    }
    ink(0, 0, W, 25)
    ink(0, 230, W, H - 230)
    g.text('05:46  인왕산', 10, 7, { f: 'm', c: C.cream })
    g.text('LAST PITCH', W - 10, 7, { f: 'm', c: C.red, align: 'right' })
    const key = game.touchMode ? 'TAP' : btn(game, 'a')
    if (hit) mid(run.lastPitch === 'sweet' ? 'SWEET SPOT!' : 'HOME RUN!', 241, C.gold, 'l')
    else if (t < 0 && !this.misses) {
      mid('"마지막 타자, ' + CHARACTERS[run.char].name + '!"', 235, C.gold)
      mid('조준선이 노랗게 빛나면  ' + key + '  한 번', 251, C.cream)
    } else if (this.early || t > BEAT + WINDOW || t < 0) {
      mid('다시 한 공', 235, C.cyan)
      mid(t < 0 ? this.reason : this.early ? '조금 늦게!' : '조금 더 빨리!', 251, C.cream)
    } else if (this.ready) mid('지금  ' + key + '  치기!', 241, C.gold, 'l')
    else mid('조준선이 노랗게 빛나면  ' + key + '  한 번', 243, C.cream)
  }
}
