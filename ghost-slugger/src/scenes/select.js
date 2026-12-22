// Pick a slugger and a GATE (heat) level.
import * as g from '../core/gfx.js'
import { W, H, pad, daySeed, dayDate } from '../core/util.js'
import { panel, hints, hiStage, tapLabel, C } from '../view/ui.js'
import { CHARACTERS, ROSTER as ORDER } from '../data/characters.js'
import { GATES } from '../sim/run.js'
import { PALETTES, paletteOf, owned } from '../data/palettes.js'
import { loadRun, dayOf } from '../save.js'
import * as flow from './flow.js'

const PY = 27,
  PH = 194
const CARD = 108,
  STEP = 116
const CONFIRM = 66
const STATS = {
  danbi: [5, 3, 4],
  taejin: [3, 5, 3],
  sori: [2, 4, 5],
  gangsoe: [5, 2, 2],
}

export class Select {
  constructor(o = {}) {
    this.daily = !!o.daily
    this.i = 0
    this.row = 0 // 0 = character, 1 = gate
    this.f = 0
    this.picked = -1 // frame count since the pick, -1 before it
  }
  enter(game) {
    // on the slugger picked last
    this.i = Math.max(0, ORDER.indexOf(game.save.lastChar))
    if (this.daily) {
      this.day = daySeed()
      this.best = game.save.daily[this.day]
      // a DAILY RUN of another day, still in the slot this one will take
      const left = loadRun(true)
      this.stale = left && dayOf(left.run) !== this.day ? dayOf(left.run) : 0
    }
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
    return owned(game.save.colors, id)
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
    if (inp.pressed.d) this.recolor(game, ORDER[this.i])
    if (inp.pointer) {
      const p = inp.pointer
      // a tap on the swatches under the portrait puts that colour on
      const sw = this.swatchAt(game, p)
      if (sw) {
        this.i = sw.i
        this.color[ORDER[sw.i]] = sw.c
        game.sfx('move')
      } else if (p.y > PY && p.y < PY + 138) {
        const i = Math.max(0, Math.min(3, Math.floor((p.x - 8) / STEP)))
        if (i === this.i) return this.start(game)
        this.i = i
        game.sfx('move')
      } else if (canGate && p.y >= PY + PH && p.y < H - 12 && (p.x < 150 || p.x >= W - 150)) {
        // the ◀ and ▶ ends of the GATE plate; its middle runs into the keys under it
        this.gate = Math.max(0, Math.min(game.save.gateMax, this.gate + (p.x < W / 2 ? -1 : 1)))
        game.sfx('move')
      }
    }
    if (inp.pressed.ok || inp.pressed.a) this.start(game)
  }
  // the confirm beat: the portrait flashes, the name lands, the slugger raises the bat
  start(game) {
    const id = ORDER[this.i]
    this.picked = 0
    game.sfx('crack')
    game.sfx('ready')
    game.save.lastChar = id
    game.save.lastGate = this.gate
    game.save.color = { ...game.save.color, [id]: this.color[id] || undefined }
  }
  draw(game) {
    g.rect(0, 0, W, H, '#0a0618')
    g.plate('nightmap', 0, 0, 0.25)
    // y 2: xl glyphs reach 19 rows down, clear of the panels' ink edge at PY - 1
    g.text(this.daily ? 'DAILY RUN  ' + dayDate(this.day) : 'SELECT YOUR SLUGGER', W / 2, 2, {
      f: 'xl',
      c: C.gold,
      align: 'center',
      ol: C.ink,
    })
    ORDER.forEach((id, i) => this.drawSlot(game, id, i))
    this.drawProfile(game, ORDER[this.i])
    this.drawGate(game)
    if (this.picked < 0)
      hints(game, [
        ['ok', 'START'],
        // on touch the swatches are tapped: there is no SP button here
        ...(this.colors(game, ORDER[this.i]).length > 1 && !game.touchMode ? [['d', 'COLOR']] : []),
        ['back', 'BACK'],
      ])
  }
  swatches(game, i) {
    if (i !== this.i || this.picked >= 0) return []
    const list = this.colors(game, ORDER[i])
    // wider apart on a phone, for a finger
    const [w, step] = game.touchMode ? [20, 28] : [11, 15]
    return list.length < 2 ? [] : list.map((c, k) => ({ i, c, w, x: 211 + k * step, y: 208 }))
  }
  swatchAt(game, p) {
    return this.swatches(game, this.i).find(
      (s) => p.x >= s.x - 2 && p.x < s.x + s.w + 2 && p.y >= s.y - 5 && p.y < s.y + 13
    )
  }
  drawSlot(game, id, i) {
    const ch = CHARACTERS[id]
    const x = 12 + STEP * i,
      y = PY
    const sel = i === this.i
    const on = sel && this.picked >= 0
    const pal = paletteOf(id, this.color[id])
    panel(x, y, CARD, 136, { line: sel ? ch.tint : C.line })
    g.imageHue(ch.face, x + 6, y + 6, pal)
    if (!sel || (on && this.picked < 3)) {
      g.alpha(on ? 0.58 : 0.26)
      g.rect(x + 6, y + 6, 96, 96, on ? '#fff' : C.ink)
      g.alpha(1)
    }
    g.box(x + 5, y + 5, 98, 98, sel ? C.cream : C.ink)
    if (sel) {
      g.rect(x + 2, y + 1, CARD - 4, 3, ch.tint)
      g.rect(x + 2, y + 132, CARD - 4, 3, ch.tint)
      for (const dx of [x + 3, x + CARD - 6]) g.rect(dx, y + 3, 3, 12, ch.tint)
      g.rect(x + 6, y + 6, 21, 12, ch.tint)
      g.text('1P', x + 16, y + 7, { f: 's', c: C.ink, align: 'center' })
    }
    if (on) {
      const name = 'name_' + id,
        im = g.img[name]
      if (im) {
        const size = Math.min(1, 93 / im.width)
        g.imageFx(name, x + CARD / 2 - (im.width * size) / 2, y + 74 - (im.height * size) / 2, {
          w: im.width * size,
          h: im.height * size,
          flash: this.picked < 3 ? 0.55 : 0,
        })
      }
    }
    g.text(ch.name, x + 9, y + 105, { f: 'l', c: sel ? C.cream : ch.tint })
    g.text(ch.en, x + CARD - 9, y + 108, { f: 'm', align: 'right', c: sel ? ch.tint : C.cream })
    g.text(ch.role + '  ·  ' + ch.arcadeHp + ' HP', x + CARD / 2, y + 119, {
      f: 's',
      align: 'center',
      c: sel ? C.cream : C.dim,
    })
  }
  drawProfile(game, id) {
    const ch = CHARACTERS[id],
      pal = paletteOf(id, this.color[id])
    panel(12, 168, 456, 53, { line: ch.tint })
    g.ellipse(49, 217, 26, 3, C.ink)
    g.sprHue(ch.sheet + (this.picked >= 0 ? ':15' : ':0'), 48, 217 + (Math.floor(this.f / 30) % 2), pal, {
      scale: 0.51,
      flip: false,
    })
    for (let i = 0; i < 3; i++) {
      const y = 175 + 12 * i
      g.text(['POWER', 'SPEED', 'REACH'][i], 87, y, { f: 's', c: C.cream })
      for (let j = 0; j < 5; j++) g.rect(128 + 13 * j, y + 3, 11, 6, j < STATS[id][i] ? ch.tint : '#362a55')
    }
    g.rect(199, 173, 1, 42, C.line)
    g.text(ch.style + '  ·  ' + ch.cue, 209, 175, { f: 'm', c: C.cream })
    g.text(ch.advice, 209, 191, { f: 'm', c: ch.tint })
    const samples = this.swatches(game, this.i)
    if (!samples.length) {
      g.text('“' + ch.line + '”', 209, 205, { f: 'm', c: C.dim })
    } else {
      const P = PALETTES[id]
      for (const v of samples) {
        g.rect(v.x, v.y, v.w, 8, v.c ? P.swaps.find((t) => t.id === v.c).chip : P.chip)
        if (v.c === this.color[id]) g.box(v.x - 2, v.y - 2, v.w + 4, 12, C.cream)
      }
      const x = samples.at(-1).x + samples[0].w + 6
      g.text('COLOR', x, 206, { f: 's', c: C.dim })
      tapLabel(game, 'd', x, 206, g.measure('COLOR', 's'), 10, 2)
    }
  }
  drawGate(game) {
    const touch = game.touchMode
    // on a phone 3 px up, clear of the keys: the plate's own first word is GATE, so its tab can go
    const y = PY + PH + (touch ? 2 : 5)
    if (this.picked >= 0) return
    if (this.daily) {
      const { best, stale } = this
      const [line, c] = stale
        ? [dayDate(stale, false) + ' 판은 지워진다.', C.red]
        : best?.score
          ? ["TODAY'S BEST  " + pad(best.score, 8) + '  ' + hiStage(best), C.gold]
          : ['DAILY  ·  모두 같은 판  ·  DOJO 강화 없음', C.dim]
      return g.text(line, W / 2, y + 6, { f: 'm', c, align: 'center', ol: C.ink })
    }
    // GATE stays off the screen until a clear opens the first one (RECORDS and DOJO say how)
    if (!(game.save.gateMax > 0)) return
    const sel = this.row === 1
    // 28 tall: the name line and the rule line under it, each with a clear row, inside the border
    panel(20, y, W - 40, 28, { line: sel ? C.red : C.line, title: touch ? null : 'GATE' })
    const gd = GATES[this.gate]
    // an arrow goes dark at its end of the row
    const end = (on) => (!on ? C.line : sel || touch ? C.gold : C.dim)
    g.text('◀', 30, y + 9, { f: 'm', c: end(this.gate > 0) })
    g.text('▶', W - 40, y + 9, { f: 'm', c: end(this.gate < game.save.gateMax) })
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
