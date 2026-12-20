// Pick a slugger and a GATE (heat) level.
import * as g from '../core/gfx.js'
import { W, H, daySeed } from '../core/util.js'
import { panel, para, hints, btn, C } from '../view/ui.js'
import { CHARACTERS } from '../data/characters.js'
import { GATES } from '../sim/run.js'
import { PALETTES, paletteOf, owned } from '../data/palettes.js'
import * as flow from './flow.js'

const ORDER = ['danbi', 'taejin']
const STATS = {
  danbi: { POWER: 4, SPEED: 3, HP: 4, DODGE: 2 },
  taejin: { POWER: 3, SPEED: 5, HP: 3, DODGE: 4 },
}
// the in-game sprite: idle, and the bat-raised pose for the confirm beat
const POSE = { danbi: ['hero:0', 'hero:15'], taejin: ['jin:0', 'jin:15'] }
const PY = 24,
  PH = 200 // the two slugger panels
const CONFIRM = 92 // frames from the pick to the run

export class Select {
  constructor(o = {}) {
    this.daily = !!o.daily
    this.i = 0
    this.row = 0 // 0 = character, 1 = gate
    this.f = 0
    this.picked = -1 // frame count since the pick, -1 before it
  }
  enter(game) {
    this.gate = this.daily ? 0 : Math.min(game.save.lastGate || 0, game.save.gateMax)
    // the 2P colour each slugger wore last; one no longer owned falls back to the colour as drawn
    this.color = {}
    for (const id of ORDER) {
      const c = game.save.color?.[id]
      this.color[id] = owned(game.save.colors, id).includes(c) ? c : null
    }
    game.music('title')
  }
  colors(game, id) {
    return this.locked(game, id) ? [null] : owned(game.save.colors, id)
  }
  // SPECIAL steps through the colours this slugger owns
  recolor(game, id, d = 1) {
    const list = this.colors(game, id)
    if (list.length < 2) return false
    const k = list.indexOf(this.color[id])
    this.color[id] = list[(k + d + list.length) % list.length]
    game.sfx('move')
    return true
  }
  locked(game, id) {
    return id === 'taejin' && !game.save.unlocked.taejin
  }
  update(game) {
    const inp = game.input
    this.f++
    if (this.picked >= 0) {
      if (++this.picked >= CONFIRM || (this.picked > 28 && (inp.pressed.ok || inp.pointer))) {
        const id = ORDER[this.i]
        flow.newRun(game, { char: id, gate: this.gate, daily: this.daily, color: this.color[id] })
      }
      return
    }
    const canGate = !this.daily && game.save.gateMax > 0
    if (inp.pressed.back) {
      game.sfx('back')
      return flow.title(game, { menu: true })
    }
    if (inp.pressed.up || inp.pressed.down) {
      if (canGate) {
        this.row = 1 - this.row
        game.sfx('move')
      }
    }
    if (inp.pressed.left || inp.pressed.right) {
      const d = inp.pressed.left ? -1 : 1
      if (this.row === 0) this.i = (this.i + d + ORDER.length) % ORDER.length
      else this.gate = Math.max(0, Math.min(game.save.gateMax, this.gate + d))
      game.sfx('move')
    }
    if (inp.pressed.d && this.row === 0) this.recolor(game, ORDER[this.i])
    if (inp.pointer) {
      const p = inp.pointer
      // a tap on the swatches under the portrait puts that colour on
      const sw = this.swatchAt(game, p)
      if (sw) {
        this.i = sw.i
        this.color[ORDER[sw.i]] = sw.c
        game.sfx('move')
      } else if (p.y > PY && p.y < PY + PH) {
        const i = p.x < W / 2 ? 0 : 1
        if (i === this.i) return this.start(game)
        this.i = i
        game.sfx('move')
      } else if (canGate && p.y >= PY + PH + 4 && p.y < H - 12) {
        this.gate = Math.max(0, Math.min(game.save.gateMax, this.gate + (p.x < W / 2 ? -1 : 1)))
        game.sfx('move')
      }
    }
    if (inp.pressed.ok || inp.pressed.a) this.start(game)
  }
  // the confirm beat: the portrait flashes, the name lands, the slugger raises the bat
  start(game) {
    const id = ORDER[this.i]
    if (this.locked(game, id)) return game.sfx('deny')
    this.picked = 0
    game.sfx('crack')
    game.sfx('ready')
    game.save.lastGate = this.gate
    game.save.color = { ...game.save.color, [id]: this.color[id] || undefined }
  }
  draw(game) {
    g.rect(0, 0, W, H, '#0a0618')
    g.plate('nightmap', 0, 0, 0.25)
    // y 2: xl glyphs reach 19 rows down, clear of the panels' ink edge at PY - 1
    g.text(this.daily ? 'DAILY RUN · ' + daySeed() + ' KST' : 'SELECT YOUR SLUGGER', W / 2, 2, {
      f: 'xl',
      c: C.gold,
      align: 'center',
      ol: C.ink,
    })
    ORDER.forEach((id, i) => this.drawSlot(game, id, i))
    this.drawGate(game)
    if (this.picked < 0)
      hints(game, [
        ['ok', 'START'],
        ...(this.colors(game, ORDER[this.i]).length > 1 ? [['d', 'COLOR']] : []),
        ['back', 'BACK'],
      ])
  }
  // the swatch row in the gap under a portrait: the colour as drawn, then each one bought in DOJO
  swatches(game, i) {
    const id = ORDER[i]
    const list = this.colors(game, id)
    if (list.length < 2) return []
    const x = (i === 0 ? 20 : W / 2 + 6) + 8
    return list.map((c, k) => ({ i, c, x: x + k * 12, y: PY + 108 }))
  }
  swatchAt(game, p) {
    for (let i = 0; i < ORDER.length; i++)
      for (const s of this.swatches(game, i))
        if (p.x >= s.x - 2 && p.x < s.x + 10 && p.y >= s.y - 2 && p.y < s.y + 10) return s
    return null
  }
  drawSlot(game, id, i) {
    const ch = CHARACTERS[id]
    const x = i === 0 ? 20 : W / 2 + 6
    const wdt = W / 2 - 26
    const sel = i === this.i
    const col = i ? C.cyan : C.red
    const lock = this.locked(game, id)
    const pk = sel ? this.picked : -1
    panel(x, PY, wdt, PH, { line: sel ? col : C.line })
    const fy = PY + 6
    g.rect(x + 5, fy - 1, 98, 98, C.ink)
    // the sprite stands to the right of the portrait, facing the middle of the screen
    const sx = x + 160,
      feet = PY + 123
    const flip = i === 1
    g.ellipse(sx, feet, 30, 4, '#0a0618')
    if (lock) {
      // a shape in the dark, rimmed in its colour: the slot is there, the slugger is not yet
      g.ctx.save()
      g.ctx.beginPath()
      g.ctx.rect(x + 6, fy, 96, 96)
      g.ctx.clip()
      g.sprRim(POSE[id][0], x + 54, fy + 128, col, { sil: '#1a1030', flip })
      g.ctx.restore()
      g.box(x + 5, fy - 1, 98, 98, C.line)
      g.sprRim(POSE[id][0], sx, feet, '#2a2048', { sil: '#120a24', flip })
      g.text('LOCKED', x + 8, PY + 128, { f: 'xl', c: C.dim })
      g.text('첫 보스를 잡으면 열린다.', x + 8, PY + 148, { f: 'm', c: C.dim })
      g.text('?', sx, PY + 52, { f: 'xl', c: col, align: 'center', ol: C.ink })
      return
    }
    const pal = paletteOf(id, this.color[id])
    g.imageHue(ch.face, x + 6, fy, pal)
    // the portrait is a solid square, so its flash is a white plate over it
    if (pk >= 0 && pk < 2) {
      g.alpha(pk === 0 ? 1 : 0.5)
      g.rect(x + 6, fy, 96, 96, '#ffffff')
      g.alpha(1)
    }
    g.box(x + 5, fy - 1, 98, 98, sel ? C.cream : C.line)
    // idle: a one-pixel breath every half second; on the pick, the bat goes up
    const pose = POSE[id][pk >= 0 ? 1 : 0]
    const bob = pk < 0 && sel && Math.floor(this.f / 30) % 2 ? 1 : 0
    if (sel) g.sprRim(pose, sx, feet + bob, col, { flip, oy: 0, hue: pal })
    else g.sprHue(pose, sx, feet, pal, { flip, alpha: 0.75 })
    // 2P colours: a swatch each, the one worn boxed, the button to step through them beside
    const sws = pk < 0 ? this.swatches(game, i) : []
    for (const s of sws) {
      const on = s.c === (this.color[id] || null)
      const P = PALETTES[id]
      g.rect(s.x - 1, s.y - 1, 10, 10, C.ink)
      g.rect(s.x, s.y, 8, 8, s.c ? P.swaps.find((w) => w.id === s.c).chip : P.chip)
      if (on) g.box(s.x - 2, s.y - 2, 12, 12, sel ? C.cream : C.dim)
    }
    if (sws.length && sel) {
      const last = sws[sws.length - 1]
      g.text(btn(game, 'd') + ' COLOR', last.x + 14, last.y, { f: 's', c: C.dim })
    }
    // name, style, stats, what is different
    g.text(ch.en, x + 8, PY + 126, { f: 'xl', c: sel ? col : C.cream })
    // the stat bars under it already say POWER and SPEED
    g.text(ch.name, x + 8 + g.measure(ch.en, 'xl') + 6, PY + 130, { f: 'm', c: C.dim })
    Object.entries(STATS[id]).forEach(([k, v], j) => {
      const cx = x + 8 + (j % 2) * 104,
        cy = PY + 146 + Math.floor(j / 2) * 12
      g.text(k, cx, cy, { f: 's', c: C.dim })
      for (let n = 0; n < 5; n++) g.rect(cx + 40 + n * 9, cy + 1, 7, 6, n < v ? col : '#2a2048')
    })
    para(ch.desc, x + 8, PY + 172, wdt - 16, { f: 'm', c: C.cream })
    if (sel && pk < 0 && Math.floor(this.f / 20) % 2) g.text('▶', x - 9, PY + 46, { f: 'm', c: C.gold })
    // the pick: the name in chrome slams onto the portrait, the line underneath
    if (pk >= 0) {
      const name = 'name_' + id
      const im = g.img[name]
      if (im) {
        const sc = [1.7, 1.35, 1.1][pk] || 1
        const cx = x + 54,
          cy = fy + 74
        g.imageFx(name, cx - (im.width * sc) / 2, cy - (im.height * sc) / 2, {
          w: im.width * sc,
          h: im.height * sc,
          flash: pk < 3 ? 0.4 : 0,
        })
      }
      if (pk > 6)
        g.text('"' + ch.line + '"', W / 2, PY + PH + 12, { f: 'm', c: C.gold, align: 'center', ol: C.ink })
    }
  }
  drawGate(game) {
    const y = PY + PH + 5
    if (this.picked >= 0) return
    if (this.daily)
      return g.text('적의 등장과 보상이 매일 바뀐다. DOJO 강화는 쉰다.', W / 2, y + 6, {
        f: 'm',
        c: C.dim,
        align: 'center',
      })
    const canGate = game.save.gateMax > 0
    const sel = this.row === 1
    // 28 tall: the name line and the rule line under it, each with a clear row, inside the border
    panel(20, y, W - 40, 28, { line: sel ? C.red : C.line, title: 'GATE' })
    if (!canGate)
      return g.text('CONTINUE 2번 안에 깨면 GATE가 열린다.', W / 2, y + 9, {
        f: 'm',
        c: C.dim,
        align: 'center',
      })
    const gd = GATES[this.gate]
    g.text('◀', 30, y + 9, { f: 'm', c: sel ? C.gold : C.dim })
    g.text('▶', W - 40, y + 9, { f: 'm', c: sel ? C.gold : C.dim })
    g.text(this.gate === 0 ? 'GATE 0  STANDARD' : `GATE ${this.gate}  ${gd.en}`, 46, y + 3, {
      f: 'l',
      c: this.gate ? C.red : C.cream,
    })
    const all = []
    for (let k = 1; k <= this.gate; k++) all.push(GATES[k].desc)
    g.text(
      this.gate
        ? all.slice(-2).join(' · ') + (all.length > 2 ? ' 외 ' + (all.length - 2) : '')
        : '추가 규칙 없음.',
      46,
      y + 17,
      { f: 's', c: C.dim }
    )
    g.text('SCORE ×' + (1 + this.gate * 0.1).toFixed(1), W - 48, y + 4, { f: 's', c: C.gold, align: 'right' })
  }
}
