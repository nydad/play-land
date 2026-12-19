// Pick a slugger and a GATE (heat) level.
import * as g from '../core/gfx.js'
import { W, H, daySeed } from '../core/util.js'
import { panel, hints, C } from '../view/ui.js'
import { CHARACTERS } from '../data/characters.js'
import { GATES } from '../sim/run.js'
import * as flow from './flow.js'

const ORDER = ['danbi', 'taejin']
const STATS = {
  danbi: { POWER: 4, SPEED: 3, LIFE: 4, DODGE: 2 },
  taejin: { POWER: 3, SPEED: 5, LIFE: 3, DODGE: 4 },
}

export class Select {
  constructor(o = {}) {
    this.daily = !!o.daily
    this.i = 0
    this.row = 0 // 0 = character, 1 = gate
    this.t = 0
  }
  enter(game) {
    this.gate = this.daily ? 0 : Math.min(game.save.lastGate || 0, game.save.gateMax)
    game.music('title')
  }
  locked(game, id) {
    return id === 'taejin' && !game.save.unlocked.taejin
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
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
    if (inp.pointer) {
      const p = inp.pointer
      if (p.y > 30 && p.y < 200) {
        const i = p.x < W / 2 ? 0 : 1
        if (i === this.i) return this.start(game)
        this.i = i
        game.sfx('move')
      } else if (canGate && p.y >= 206 && p.y < 240) {
        this.gate = Math.max(0, Math.min(game.save.gateMax, this.gate + (p.x < W / 2 ? -1 : 1)))
        game.sfx('move')
      }
    }
    if (inp.pressed.ok || inp.pressed.a) this.start(game)
  }
  start(game) {
    const id = ORDER[this.i]
    if (this.locked(game, id)) return game.sfx('deny')
    game.sfx('ready')
    game.save.lastGate = this.gate
    flow.newRun(game, { char: id, gate: this.gate, daily: this.daily })
  }
  draw(game) {
    g.rect(0, 0, W, H, '#0a0618')
    g.plate('nightmap', 0, 0, 0.25)
    g.text(this.daily ? 'DAILY RUN · ' + daySeed() : 'SELECT YOUR SLUGGER', W / 2, 8, {
      f: 'l',
      c: C.cream,
      align: 'center',
    })
    ORDER.forEach((id, i) => {
      const ch = CHARACTERS[id]
      const x = i === 0 ? 20 : W / 2 + 6
      const sel = i === this.i
      const lock = this.locked(game, id)
      const wdt = W / 2 - 26
      panel(x, 30, wdt, 170, { line: sel ? (i ? C.cyan : C.red) : C.line })
      if (lock) {
        g.alpha(0.9)
        g.image(ch.face, x + 6, 38, 96, 96)
        g.alpha(1)
        g.rect(x + 6, 38, 96, 96, C.ink)
        g.text('?', x + 54, 70, { f: 'l', s: 2, c: C.dim, align: 'center' })
        g.text('LOCKED', x + 110, 46, { f: 'l', c: C.dim })
        g.para('STAGE 1 보스를 쓰러뜨리면 합류한다.', x + 110, 66, wdt - 118, { f: 'm', c: C.dim })
        return
      }
      g.image(ch.face, x + 6, 38, 96, 96)
      g.box(x + 5, 37, 98, 98, sel ? C.cream : C.line)
      g.text(ch.en, x + 110, 40, { f: 'xl', c: sel ? (i ? C.cyan : C.red) : C.cream })
      g.text(ch.name + ' · ' + ch.style, x + 110, 58, { f: 'm', c: C.dim })
      const st = STATS[id]
      Object.entries(st).forEach(([k, v], j) => {
        const y = 76 + j * 13
        g.text(k, x + 110, y, { f: 's', c: C.dim })
        for (let n = 0; n < 5; n++)
          g.rect(x + 150 + n * 9, y + 1, 7, 6, n < v ? (i ? C.cyan : C.red) : '#2a2048')
      })
      g.para(ch.desc, x + 8, 142, wdt - 16, { f: 'm', c: C.cream })
      g.para('"' + ch.line + '"', x + 8, 170, wdt - 16, { f: 's', c: C.dim })
      if (sel && Math.floor(this.t * 3) % 2) g.text('▶', x - 9, 108, { f: 'm', c: C.gold })
    })
    // gate
    if (!this.daily) {
      const canGate = game.save.gateMax > 0
      const sel = this.row === 1
      panel(20, 208, W - 40, 34, { line: sel ? C.red : C.line, title: 'GATE' })
      if (!canGate)
        g.text('한 번 해가 뜨면 GATE가 열린다.', W / 2, 220, { f: 'm', c: C.dim, align: 'center' })
      else {
        const gd = GATES[this.gate]
        g.text('◀', 34, 219, { f: 'm', c: sel ? C.gold : C.dim })
        g.text('▶', W - 44, 219, { f: 'm', c: sel ? C.gold : C.dim })
        g.text(this.gate === 0 ? 'GATE 0  —  STANDARD' : `GATE ${this.gate}  ${gd.en}`, 52, 214, {
          f: 'l',
          c: this.gate ? C.red : C.cream,
        })
        const all = []
        for (let k = 1; k <= this.gate; k++) all.push(GATES[k].desc)
        g.text(
          this.gate
            ? all.slice(-3).join(' · ') + (all.length > 3 ? ' 외 ' + (all.length - 3) : '')
            : '기본 규칙. 점수 배율 ×1.0',
          52,
          229,
          { f: 's', c: C.dim }
        )
        g.text('SCORE ×' + (1 + this.gate * 0.1).toFixed(1), W - 52, 214, {
          f: 's',
          c: C.gold,
          align: 'right',
        })
      }
    } else
      g.text('오늘의 시드는 모두 같다. 도장 강화는 적용되지 않는다.', W / 2, 220, {
        f: 'm',
        c: C.dim,
        align: 'center',
      })
    hints(game, [
      ['ok', 'START'],
      ['back', 'BACK'],
    ])
  }
}
