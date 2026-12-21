// The two event games that are played, not read: the shell game and the claw machine.
// Each runs inside EventScene below the event text and ends with `done` and `out`, which the
// option's settle() turns into the result line. Shuffles use the run's rng like any event roll.
import * as g from '../core/gfx.js'
import { W } from '../core/util.js'
import { C } from '../view/ui.js'
import { toad, card } from '../view/treasure.js'
import { coin } from '../view/coin.js'

const BRASS = { hi: '#ffe08a', mid: '#d9a441', lo: '#8a5a1a' }
const ease = (k) => k * k * (3 - 2 * k)

// SHELL GAME: three brass bowls, one baseball. Faster and longer from stage to stage.
export class ShellGame {
  constructor(run) {
    this.run = run
    const st = run.stage
    this.slots = [W / 2 - 72, W / 2, W / 2 + 72]
    this.at = [0, 1, 2] // bowl i sits in slot at[i]
    this.ball = 1 // the bowl with the ball under it
    this.swaps = 5 + st
    this.dur = Math.max(0.15, 0.34 - st * 0.035)
    this.phase = 'show'
    this.t = 0
    this.cur = 1
    this.swap = null
    this.done = false
    this.out = false
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    if (this.phase === 'show' && this.t > 1.1) this.next('cover')
    else if (this.phase === 'cover' && this.t > 0.35) this.next('swap')
    else if (this.phase === 'swap') {
      if (!this.swap || this.t >= this.dur) {
        if (this.swap) {
          const { a, b } = this.swap
          ;[this.at[a], this.at[b]] = [this.at[b], this.at[a]]
          this.swaps--
          game.sfx('blip')
        }
        this.t = 0
        if (this.swaps <= 0) return this.next('pick')
        const rng = this.run.rng
        const a = rng.int(0, 2)
        this.swap = { a, b: (a + rng.int(1, 2)) % 3 }
      }
    } else if (this.phase === 'pick') {
      if (inp.pressed.left) ((this.cur = (this.cur + 2) % 3), game.sfx('move'))
      if (inp.pressed.right) ((this.cur = (this.cur + 1) % 3), game.sfx('move'))
      const pt = inp.pointer
      if (pt)
        this.cur = this.slots.reduce(
          (b, x, i) => (Math.abs(pt.x - x) < Math.abs(pt.x - this.slots[b]) ? i : b),
          0
        )
      if (inp.pressed.ok || inp.pressed.a || pt) {
        this.pick = this.at.indexOf(this.cur)
        this.out = this.pick === this.ball
        game.sfx(this.out ? 'coin' : 'deny')
        this.next('reveal')
      }
    } else if (this.phase === 'reveal' && this.t > 1.2) this.done = true
  }
  next(p) {
    this.phase = p
    this.t = 0
    if (p !== 'swap') this.swap = null
  }
  // where bowl i is drawn this frame, and how far it is lifted
  place(i) {
    let x = this.slots[this.at[i]],
      y = 198,
      lift = 0
    const sw = this.swap
    if (sw && (i === sw.a || i === sw.b)) {
      const o = i === sw.a ? sw.b : sw.a
      const k = ease(Math.min(1, this.t / this.dur))
      x += (this.slots[this.at[o]] - x) * k
      // one passes behind, one in front
      y += Math.sin(k * Math.PI) * (i === sw.a ? -10 : 6)
    }
    if (this.phase === 'show') lift = this.t < 0.9 ? 22 : 22 * (1 - (this.t - 0.9) / 0.2)
    if (this.phase === 'cover') lift = 0
    if (this.phase === 'reveal') {
      const k = Math.min(1, this.t / 0.25) * 22
      if (i === this.pick || (i === this.ball && this.t > 0.5)) lift = k
    }
    return [x, y, Math.max(0, lift)]
  }
  draw() {
    // the mat
    g.rect(W / 2 - 128, 178, 256, 36, '#5a4020')
    g.rect(W / 2 - 128, 178, 256, 1, '#8a6a3a')
    for (let x = W / 2 - 126; x < W / 2 + 126; x += 4) g.rect(x, 180, 1, 33, '#4a3418')
    g.rect(W / 2 - 128, 213, 256, 2, '#2a1c0c')
    const order = [0, 1, 2].map((i) => [i, this.place(i)]).sort((a, b) => a[1][1] - b[1][1])
    for (const [i, [x, y, lift]] of order) {
      if (i === this.ball && (lift > 0 || this.phase === 'show')) ball(x, y + 4)
      bowl(x, y - lift)
    }
    if (this.phase === 'pick') {
      const x = this.slots[this.cur]
      const bob = Math.floor(Date.now() / 200) % 2
      g.text('▲', x, 216 + bob, { f: 'm', c: C.gold, align: 'center' })
      g.text('어느 그릇?', W / 2, 234, { f: 'm', c: C.cream, align: 'center' })
    }
  }
}

function bowl(cx, by) {
  // a brass dome, its rim on the mat at y = by
  cx = Math.round(cx)
  by = Math.round(by)
  for (let r = 0; r < 14; r++) {
    const k = (r + 1) / 14
    const hw = Math.round(17 * Math.sqrt(1 - (1 - k) * (1 - k)))
    const y = by - 14 + r
    g.rect(cx - hw - 1, y, hw * 2 + 2, 1, C.ink)
    g.rect(cx - hw, y, hw * 2, 1, BRASS.mid)
    g.rect(cx - hw, y, Math.max(1, Math.round(hw * 0.5)), 1, BRASS.hi)
    g.rect(cx + hw - Math.round(hw * 0.4), y, Math.round(hw * 0.4), 1, BRASS.lo)
  }
  g.rect(cx - 19, by, 38, 3, C.ink)
  g.rect(cx - 18, by, 36, 2, BRASS.lo)
  g.rect(cx - 3, by - 16, 6, 2, BRASS.lo)
}
function ball(cx, by) {
  cx = Math.round(cx)
  by = Math.round(by)
  g.ellipse(cx, by - 4, 5, 5, C.ink)
  g.ellipse(cx, by - 4, 4, 4, '#fff6e0')
  g.rect(cx - 2, by - 7, 1, 1, C.red)
  g.rect(cx - 3, by - 5, 1, 1, C.red)
  g.rect(cx + 2, by - 5, 1, 1, C.red)
  g.rect(cx + 1, by - 3, 1, 1, C.red)
}

// CLAW MACHINE: the claw sweeps the glass; press to drop. Close to a prize grabs it, a little
// off may slip on the way up. Prizes: 0 GOLD TOAD, 1 BASEBALL CARD, 2 COIN POUCH.
// top 108: the cabinet's ink frame starts at y 100, clear of the event panel's border at 97-98
const BOX = { x0: W / 2 - 110, x1: W / 2 + 110, top: 108, floor: 226 }
export class ClawGame {
  constructor(run) {
    this.run = run
    this.prizes = [W / 2 - 62, W / 2, W / 2 + 62].map((x, i) => ({ x, i }))
    run.rng.shuffle(this.prizes.map((p) => p.i)).forEach((id, k) => (this.prizes[k].i = id))
    this.x = BOX.x0 + 20
    this.v = 70 + run.stage * 12
    this.y = BOX.top + 12
    this.phase = 'sweep'
    this.t = 0
    this.held = null
    this.done = false
    this.out = -1
  }
  update(game) {
    const inp = game.input
    const dt = 1 / 60
    this.t += dt
    if (this.phase === 'sweep') {
      this.x += this.v * dt
      if (this.x > BOX.x1 - 16 || this.x < BOX.x0 + 16) this.v = -this.v
      if (this.t > 0.3 && (inp.pressed.ok || inp.pressed.a || inp.pointer)) {
        this.phase = 'drop'
        game.sfx('select')
      }
    } else if (this.phase === 'drop') {
      this.y += 110 * dt
      if (this.y >= BOX.floor - 14) {
        this.y = BOX.floor - 14
        const near = this.prizes.reduce((b, p) => (Math.abs(p.x - this.x) < Math.abs(b.x - this.x) ? p : b))
        const off = Math.abs(near.x - this.x)
        // dead on holds; a little off holds most of the time; further off closes on air
        const slip = off < 6 ? 0.06 : off < 13 ? 0.45 : 1
        this.grab = off < 13 ? near : null
        this.slips = this.run.rng.chance(slip)
        this.phase = 'lift'
        this.t = 0
        game.sfx(this.grab ? 'clang' : 'blip')
      }
    } else if (this.phase === 'lift') {
      this.y -= 80 * dt
      if (this.grab && !this.held && this.t > 0.1) this.held = this.grab
      // a bad grip lets go halfway up
      if (this.held && this.slips && this.y < BOX.top + 60) {
        this.held.drop = this.y
        this.held = null
        this.grab = null
        game.sfx('deny')
      }
      if (this.y <= BOX.top + 12) {
        this.y = BOX.top + 12
        this.phase = 'home'
        this.t = 0
      }
    } else if (this.phase === 'home') {
      // carry it to the chute on the left
      this.x += (BOX.x0 + 18 - this.x) * Math.min(1, dt * 5)
      if (this.t > 0.7) {
        this.out = this.held ? this.held.i : -1
        if (this.held) game.sfx('extend')
        this.done = true
      }
    }
    for (const p of this.prizes)
      if (p.drop != null) {
        p.drop += 140 * dt
        if (p.drop >= BOX.floor - 4) p.drop = null
      }
  }
  draw() {
    const t = performance.now() / 1000
    // cabinet and glass
    g.rect(BOX.x0 - 6, BOX.top - 8, BOX.x1 - BOX.x0 + 12, BOX.floor - BOX.top + 18, C.ink)
    g.rect(BOX.x0 - 4, BOX.top - 6, BOX.x1 - BOX.x0 + 8, 4, '#ff4a8a')
    g.alpha(0.55)
    g.rect(BOX.x0, BOX.top, BOX.x1 - BOX.x0, BOX.floor - BOX.top, '#1a2a4a')
    g.alpha(1)
    g.rect(BOX.x0, BOX.floor, BOX.x1 - BOX.x0, 6, '#3a2a66')
    // the chute
    g.rect(BOX.x0, BOX.floor - 22, 30, 22, '#241a44')
    g.rect(BOX.x0, BOX.floor - 22, 30, 1, '#5a4a96')
    // rail
    g.rect(BOX.x0, BOX.top + 4, BOX.x1 - BOX.x0, 2, '#8a80b0')
    for (const p of this.prizes) {
      if (p === this.held) continue
      prize(p.i, p.x, p.drop ?? BOX.floor - 2, t)
    }
    // claw
    const x = Math.round(this.x),
      y = Math.round(this.y)
    g.rect(x - 1, BOX.top + 6, 2, y - BOX.top - 6, '#c8c0e0')
    g.rect(x - 6, y - 4, 12, 5, C.ink)
    g.rect(x - 5, y - 3, 10, 3, '#c8c0e0')
    const open = this.phase === 'sweep' || this.phase === 'drop' ? 4 : this.held ? 1 : 0
    for (const s of [-1, 1]) {
      g.line(x + s * 4, y + 1, x + s * (4 + open), y + 9, C.ink, 3)
      g.line(x + s * 4, y + 1, x + s * (4 + open), y + 9, '#c8c0e0', 1)
      g.line(x + s * (4 + open), y + 9, x + s * (1 + open), y + 12, '#c8c0e0', 1)
    }
    if (this.held) prize(this.held.i, x, y + 16, t)
    // glass glare
    g.alpha(0.12)
    g.rect(BOX.x1 - 40, BOX.top + 6, 6, BOX.floor - BOX.top - 12, '#ffffff')
    g.alpha(1)
    if (this.phase === 'sweep')
      g.text('지금!', W / 2, BOX.floor + 10, { f: 'm', c: C.cream, align: 'center' })
  }
}

function prize(i, x, by, t) {
  if (i === 0) toad(Math.round(x), Math.round(by), { t })
  else if (i === 1) card(Math.round(x), Math.round(by), 3, { t })
  else coin(Math.round(x), Math.round(by) - 6, 12)
}
