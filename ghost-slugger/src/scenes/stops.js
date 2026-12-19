// Non-combat stops on the route: the 24h store, the rest shrine, and ??? events.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { drawCard, hitRect, hints, panel, Menu, C } from '../view/ui.js'
import { charmById, SCHOOLS, RARITY } from '../data/charms.js'
import { STAGES } from '../data/stages.js'
import { EVENTS } from '../data/events.js'
import { CHARACTERS } from '../data/characters.js'
import { coin } from '../view/coin.js'
import * as flow from './flow.js'

function backdrop(run, plate, dark = 0.7) {
  g.plate(plate || STAGES[run.stage].plates[1] || STAGES[run.stage].plates[0])
  g.alpha(dark)
  g.rect(0, 0, W, H, C.ink)
  g.alpha(1)
}
function wallet(run) {
  coin(W - 58, 20, 12)
  g.text(String(run.coins), W - 50, 12, { f: 'l', c: C.gold })
  g.text('HP ' + run.hp + '/' + run.build.maxHp, 12, 12, {
    f: 'm',
    c: run.hp < run.build.maxHp * 0.4 ? C.red : C.cream,
  })
}

// ---------------- 24H STORE ----------------
export class Shop {
  constructor(run) {
    this.run = run
    this.items = run.shopStock()
    this.sel = 0
    this.t = 0
    this.rects = []
    this.msg = ''
  }
  enter(game) {
    game.music('calm')
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    const n = this.items.length + 1 // +1 = LEAVE
    // grid: top row cards 0..4, bottom row 5,6 and LEAVE(7)
    const row = this.sel < 5 ? 0 : 1
    if (inp.pressed.left) this.sel = (this.sel - 1 + n) % n
    if (inp.pressed.right) this.sel = (this.sel + 1) % n
    if (inp.pressed.down && row === 0) this.sel = Math.min(n - 1, 5 + Math.min(2, Math.floor(this.sel / 2)))
    if (inp.pressed.up && row === 1) this.sel = Math.min(4, (this.sel - 5) * 2)
    if (inp.pressed.left || inp.pressed.right || inp.pressed.up || inp.pressed.down) game.sfx('move')
    if (inp.pointer) {
      const i = this.rects.findIndex((r) => hitRect(inp.pointer, r))
      if (i >= 0) {
        if (i === this.sel) return this.buy(game)
        this.sel = i
        game.sfx('move')
      }
    }
    if (inp.pressed.back) return this.exit(game)
    if (inp.pressed.ok || inp.pressed.a) this.buy(game)
  }
  exit(game) {
    game.sfx('back')
    flow.toMap(game, this.run)
  }
  buy(game) {
    const run = this.run
    if (this.sel === this.items.length) return this.exit(game)
    const it = this.items[this.sel]
    if (it.sold) return game.sfx('deny')
    if (run.coins < it.cost) {
      this.msg = '엽전이 모자라다.'
      return game.sfx('deny')
    }
    if (it.type === 'food' && run.hp >= run.build.maxHp) {
      this.msg = '배부르다.'
      return game.sfx('deny')
    }
    run.coins -= it.cost
    if (it.type === 'food') {
      const h = run.heal(it.heal)
      this.msg = `컵라면 하나. HP +${h}.`
    } else if (it.type === 'reroll') {
      run.rerolls++
      this.msg = '다시 뽑기 +1.'
      it.cost = Math.round(it.cost * 1.5)
      game.sfx('coin')
      return
    } else {
      run.take(it)
      this.msg = '고맙습니다~ 또 오세요.'
    }
    it.sold = true
    game.sfx('coin')
  }
  draw(game) {
    const run = this.run
    backdrop(run, 'market', 0.75)
    g.text('24H STORE', W / 2, 8, { f: 'xl', c: C.gold, align: 'center', ol: C.ink })
    wallet(run)
    this.rects = []
    const cards = this.items.slice(0, 5)
    cards.forEach((it, i) => {
      const x = 14 + i * 92
      this.rects[i] = drawCard(it, run, x, 36, 86, 138, {
        sel: this.sel === i,
        cost: it.cost,
        afford: run.coins >= it.cost,
        sold: it.sold,
        small: true,
      })
    })
    // bottom row: food, reroll, leave
    const extra = this.items.slice(5)
    extra.forEach((it, j) => {
      const i = 5 + j
      const x = 40 + j * 140,
        y = 200
      const sel = this.sel === i
      panel(x, y, 128, 30, { line: sel ? C.cream : C.line })
      const name = it.type === 'food' ? 'CUP RAMYEON' : 'REROLL TOKEN'
      const sub = it.type === 'food' ? `HP ${Math.round(it.heal * 100)}% 회복` : '부적 다시 뽑기 +1'
      g.text(name, x + 8, y + 4, { f: 'm', c: it.sold ? C.dim : sel ? C.gold : C.cream })
      g.text(sub, x + 8, y + 17, { f: 's', c: C.dim })
      g.text(it.sold ? 'SOLD' : String(it.cost), x + 120, y + 4, {
        f: 'm',
        c: it.sold ? C.red : run.coins >= it.cost ? C.gold : C.red,
        align: 'right',
      })
      this.rects[i] = [x, y, 128, 30]
    })
    const li = this.items.length
    const sel = this.sel === li
    panel(320, 200, 120, 30, { line: sel ? C.cream : C.line })
    g.text('LEAVE', 380, 209, { f: 'l', c: sel ? C.gold : C.cream, align: 'center' })
    this.rects[li] = [320, 200, 120, 30]
    if (this.msg) g.text(this.msg, W / 2, 182, { f: 'm', c: C.cream, align: 'center' })
    hints(game, [
      ['ok', 'BUY'],
      ['back', 'LEAVE'],
    ])
  }
}

// ---------------- REST ----------------
export class Rest {
  constructor(run) {
    this.run = run
    this.mode = 'choose'
    this.t = 0
    const heal = Math.min(Math.round(run.build.maxHp * 0.35 * run.build.healMul), run.build.maxHp - run.hp)
    this.menu = new Menu([
      {
        label: 'REST',
        sub: heal > 0 ? `한숨 잔다. HP +${heal}` : '체력은 가득하다. 그래도 잔다.',
        action: () => this.rest(),
      },
      {
        label: 'TRAIN',
        sub: '부적 하나 LV +1',
        disabled: !run.charms.some((c) => c.lv < 4),
        action: () => this.train(),
      },
    ])
  }
  enter(game) {
    game.music('calm')
    this.game = game
  }
  rest() {
    const h = this.run.heal(0.35)
    this.msg = h > 0 ? `HP +${h}` : '푹 잤다.'
    this.mode = 'done'
    this.game.sfx('heal')
  }
  train() {
    this.mode = 'train'
    this.tmenu = new Menu(
      this.run.charms.map((c) => ({
        label: charmById[c.id].en + '  LV' + c.lv + (c.lv < 4 ? ' ▶ ' + (c.lv + 1) : ''),
        color: SCHOOLS[charmById[c.id].school].color,
        disabled: c.lv >= 4,
        action: () => {
          c.lv++
          this.run.recompute()
          this.msg = charmById[c.id].en + ' LV ' + c.lv
          this.mode = 'done'
          this.game.sfx('power')
        },
      })),
      { back: () => (this.mode = 'choose') }
    )
  }
  update(game) {
    this.t += 1 / 60
    const inp = game.input
    if (this.mode === 'choose') this.menu.update(game)
    else if (this.mode === 'train') this.tmenu.update(game)
    else if (this.mode === 'done' && (inp.pressed.ok || inp.pressed.a || inp.pointer) && this.t > 0.3)
      flow.toMap(game, this.run)
  }
  draw(game) {
    const run = this.run
    // a quiet rooftop: the water tank, the city, Namsan. She sits on her heels by a can fire,
    // in front of the rail; the menu stands on the right.
    backdrop(run, 'north0', 0.5)
    wallet(run)
    g.text(run.clock(), 12, 26, { f: 'm', c: C.dim })
    g.text('REST STOP', W / 2, 30, { f: 'xl', c: C.green, align: 'center', ol: C.ink })
    canFire(186, 236, Math.floor(this.t * 6) % 3)
    const ch = CHARACTERS[run.char]
    g.spr(ch.sheet + ':8', 128, 238)
    panel(252, 116, 214, 116)
    if (this.mode === 'choose')
      this.menu.draw(262, 126, { f: 'l', lh: 18, w: 194, subX: 262, subY: 172, subW: 194 })
    else if (this.mode === 'train') this.tmenu.draw(262, 124, { f: 'm', lh: 13, w: 194 })
    else {
      g.text(this.msg, 359, 164, { f: 'l', c: C.cream, align: 'center' })
      hints(game, [['ok', 'CONTINUE']])
    }
  }
}
// A fire in an oil drum, three fixed flame frames (tongue offset, height) so it flickers
// without noise; the glow is drawn first so the drum and the sitter catch it.
const FLAMES = [
  [
    [-4, 9],
    [0, 14],
    [4, 10],
  ],
  [
    [-4, 12],
    [0, 10],
    [4, 13],
  ],
  [
    [-3, 10],
    [1, 15],
    [4, 8],
  ],
]
function canFire(x, y, f) {
  g.alpha(0.16)
  g.ellipse(x, y - 18, 34, 20, '#ff8a3d')
  g.ellipse(x, y, 40, 6, '#ff8a3d')
  g.alpha(1)
  for (const [ox, h] of FLAMES[f]) {
    for (let i = 0; i < h; i++) {
      const k = 1 - i / h
      const w = Math.max(1, Math.round(3.5 * k))
      g.rect(x + ox - w, y - 17 - i, w * 2, 1, i > h * 0.7 ? '#ff4a2a' : '#ff8a3d')
      if (i < h * 0.55 && w > 1) g.rect(x + ox - w + 1, y - 17 - i, w * 2 - 2, 1, '#ffcf3f')
    }
  }
  g.rect(x - 4, y - 18, 8, 2, '#fff0b0')
  g.rect(x - 9, y - 17, 18, 17, '#05040e')
  g.rect(x - 8, y - 16, 16, 16, '#4a4250')
  g.rect(x - 8, y - 16, 16, 2, '#7a7088')
  g.rect(x - 8, y - 9, 16, 1, '#2e2836')
  g.rect(x - 8, y - 4, 16, 1, '#2e2836')
  g.rect(x - 6, y - 14, 2, 13, '#8a5a3a')
  g.rect(x + 3, y - 12, 3, 2, '#8a4a2a')
}

// ---------------- ??? ----------------
export class EventScene {
  constructor(run) {
    this.run = run
    const seen = (run.seenEvents = run.seenEvents || [])
    const pool = EVENTS.filter((e) => !seen.includes(e.id))
    this.ev = run.rng.pick(pool.length ? pool : EVENTS)
    seen.push(this.ev.id)
    this.result = null
    this.t = 0
    this.menu = new Menu(
      this.ev.options.map((o) => {
        const ok = (!o.cost || run.coins >= o.cost) && (!o.cond || o.cond(run))
        return {
          label: o.label,
          disabled: !ok,
          action: () => {
            if (o.cost) run.coins -= o.cost
            this.result = o.run(run)
            run.recompute()
            run.hp = Math.min(run.hp, run.build.maxHp)
            this.t = 0
          },
        }
      })
    )
  }
  enter(game) {
    game.music('calm')
  }
  update(game) {
    this.t += 1 / 60
    const inp = game.input
    if (!this.result) {
      const it = this.menu.update(game)
      if (this.result) game.sfx('blip')
    } else if (this.t > 0.4 && (inp.pressed.ok || inp.pressed.a || inp.pointer)) flow.toMap(game, this.run)
  }
  draw(game) {
    const run = this.run
    backdrop(run, this.ev.plate, 0.72)
    wallet(run)
    g.text('???', W / 2, 30, { f: 'l', c: C.violet, align: 'center' })
    g.text(this.ev.en, W / 2, 46, { f: 'xl', c: C.cream, align: 'center', ol: C.ink })
    panel(40, 76, W - 80, 54)
    g.para(this.ev.text, 52, 88, W - 104, { f: 'm', c: C.cream, lh: 14 })
    if (!this.result) {
      panel(40, 142, W - 80, 16 + this.ev.options.length * 17)
      this.menu.draw(48, 150, { f: 'm', lh: 17, w: W - 96 })
      hints(game, [['ok', 'CHOOSE']])
    } else {
      const n = Math.min(this.result.length, Math.floor(this.t * 40))
      g.para(this.result.slice(0, n), W / 2 - 160, 160, 320, { f: 'l', c: C.gold, lh: 16 })
      if (this.t > 0.4) hints(game, [['ok', 'CONTINUE']])
    }
  }
}
