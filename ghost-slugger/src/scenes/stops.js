// Non-combat stops on the route: the 24h store, the rest shrine, and ??? events.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { duoPreview, drawCard, hitRect, hints, panel, para, wrapCopy, title, Menu, C } from '../view/ui.js'
import { NODE } from '../sim/run.js'
import { charmById, SCHOOLS, RARITY } from '../data/charms.js'
import { relicById } from '../data/relics.js'
import { STAGES } from '../data/stages.js'
import { EVENTS, eventById } from '../data/events.js'
import { ShellGame, ClawGame } from './alley.js'
import { CHARACTERS } from '../data/characters.js'
import { paletteOf } from '../data/palettes.js'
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
    this.cards = this.items.filter((it) => it.type === 'charm' || it.type === 'relic').length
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
    // grid: the cards on top, then food, reroll and LEAVE
    const top = this.cards
    const row = this.sel < top ? 0 : 1
    if (inp.pressed.left || inp.pressed.right || inp.pressed.up || inp.pressed.down || inp.pointer)
      this.msg = ''
    if (inp.pressed.left) this.sel = (this.sel - 1 + n) % n
    if (inp.pressed.right) this.sel = (this.sel + 1) % n
    if (inp.pressed.down && row === 0)
      this.sel = Math.min(n - 1, top + Math.min(2, Math.floor((this.sel * 3) / top)))
    if (inp.pressed.up && row === 1) this.sel = Math.min(top - 1, Math.round(((this.sel - top) * top) / 3))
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
    if (inp.choiceReady && (inp.pressed.ok || inp.pressed.a)) this.buy(game)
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
      this.msg = `컵라면을 먹었다. HP +${h}.`
    } else if (it.type === 'reroll') {
      run.rerolls++
      this.msg = 'REROLL +1.'
      it.cost = Math.round(it.cost * 1.5)
      game.sfx('coin')
      return
    } else {
      run.take(it)
      for (const card of this.items) {
        if (!card.sold && card !== it && card.type === 'charm')
          card.replace = run.inSlot(charmById[card.id].slot)?.id
      }
      // dry: what went into the bag, and a charm's level now
      const c = it.type === 'charm' || it.type === 'up' ? charmById[it.id] : relicById[it.id]
      const lv = c && run.owned(it.id)?.lv
      this.msg = c?.en ? c.en + (lv ? ' LV' + lv : '') + '.' : '샀다.'
    }
    it.sold = true
    game.sfx('coin')
  }
  draw(game) {
    const run = this.run
    backdrop(run, 'market', 0.75)
    title('24H STORE', NODE.shop.color)
    wallet(run)
    this.rects = []
    const cards = this.items.slice(0, this.cards)
    const cw = 112,
      gap = 6,
      x0 = W / 2 - (cards.length * cw + (cards.length - 1) * gap) / 2
    cards.forEach((it, i) => {
      this.rects[i] = drawCard(it, run, x0 + i * (cw + gap), 36, cw, 154, {
        sel: this.sel === i,
        cost: it.cost,
        afford: run.coins >= it.cost,
        sold: it.sold,
      })
    })
    // bottom row: food, reroll, leave
    const extra = this.items.slice(this.cards)
    extra.forEach((it, j) => {
      const i = this.cards + j
      const x = 40 + j * 140,
        y = 206
      const sel = this.sel === i
      panel(x, y, 128, 30, { line: sel ? C.cream : C.line })
      const name = it.type === 'food' ? 'CUP RAMYEON' : 'REROLL TOKEN'
      const sub = it.type === 'food' ? `HP ${Math.round(it.heal * 100)}% 회복` : '보상 카드 REROLL +1'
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
    panel(320, 206, 120, 30, { line: sel ? C.cream : C.line })
    g.text('LEAVE', 380, 215, { f: 'l', c: sel ? C.gold : C.cream, align: 'center' })
    this.rects[li] = [320, 206, 120, 30]
    const preview = duoPreview(run, this.items[this.sel])
    if (this.msg || preview)
      g.text(this.msg || preview.text, W / 2, 242, {
        f: 'm',
        c: this.msg ? C.cream : preview.color,
        align: 'center',
      })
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
    const canTrain = run.charms.some((c) => c.lv < 4)
    // The cursor starts on the choice that does more: at full or nearly full HP that is TRAIN,
    // so one press of the button cannot sleep the stop away. A REST that would heal nothing is
    // marked and greyed; it can still be taken when there is nothing left to train.
    const idle = heal <= 0
    this.menu = new Menu(
      [
        {
          label: idle ? 'REST  HP FULL' : 'REST',
          sub: idle ? 'HP는 가득하다. 잘 것 없다.' : `한숨 잔다. HP +${heal}`,
          color: idle ? C.dim : undefined,
          disabled: idle && canTrain,
          action: () => this.rest(),
        },
        {
          label: canTrain || !run.charms.length ? 'TRAIN' : 'TRAIN  MAX',
          sub: canTrain ? '부적 하나 LV +1' : run.charms.length ? '부적은 모두 LV 4다.' : '부적이 없다.',
          disabled: !canTrain,
          action: () => this.train(),
        },
      ],
      { start: canTrain && heal < run.build.maxHp * 0.1 ? 1 : 0 }
    )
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
    title('REST STOP', NODE.rest.color)
    canFire(186, 236, Math.floor(this.t * 6) % 3)
    const ch = CHARACTERS[run.char]
    // in the run's 2P colour, as in the fight
    g.sprHue(ch.sheet + ':8', 128, 238, paletteOf(run.char, run.color))
    panel(252, 116, 214, 116)
    // the same footer as the other stops
    if (this.mode === 'choose') {
      this.menu.draw(262, 126, { f: 'l', lh: 18, w: 194, subX: 262, subY: 172, subW: 194 })
      hints(game, [['ok', 'CHOOSE']])
    } else if (this.mode === 'train') {
      this.tmenu.draw(262, 124, { f: 'm', lh: 13, w: 194 })
      hints(game, [
        ['ok', 'CHOOSE'],
        ['back', 'BACK'],
      ])
    } else {
      g.text(this.msg, 359, 164, { f: 'l', c: C.cream, align: 'center' })
      hints(game, [['ok', 'NEXT']])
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
const GAMES = { shell: ShellGame, claw: ClawGame }
export class EventScene {
  // o.id forces one event (screen captures and QA); otherwise a fresh one the profile has opened
  constructor(run, o = {}) {
    this.run = run
    const seen = (run.seenEvents = run.seenEvents || [])
    const open = EVENTS.filter((e) => !run.isLocked(e.id))
    const pool = open.filter((e) => !seen.includes(e.id))
    this.ev = eventById[o.id] || run.rng.pick(pool.length ? pool : open)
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
            this.picked = o
            this.t = 0
            // a game option plays first; its settle() writes the line when it ends
            if (o.play) return (this.play = new GAMES[o.play](run))
            this.settle(o.run(run))
          },
        }
      })
    )
  }
  settle(line) {
    const run = this.run
    this.result = line
    run.recompute()
    run.hp = Math.min(run.hp, run.build.maxHp)
    this.t = 0
  }
  enter(game) {
    game.music('calm')
  }
  update(game) {
    this.t += 1 / 60
    const inp = game.input
    if (this.play) {
      this.play.update(game)
      if (this.play.done) {
        this.settle(this.picked.settle(this.run, this.play.out))
        this.play = null
      }
    } else if (!this.result) {
      const it = this.menu.update(game)
      if (this.result) game.sfx('blip')
    } else if (this.t > 0.4 && (inp.pressed.ok || inp.pressed.a || inp.pointer)) {
      if (this.picked?.fight) {
        // the ??? becomes an ELITE ambush on the map, so a resumed run walks back into the fight
        const node = this.run.map.nodes[this.run.pos]
        node.kind = 'elite'
        node.ambush = true
        return flow.enterNode(game, this.run, node)
      }
      flow.toMap(game, this.run)
    }
  }
  draw(game) {
    const run = this.run
    backdrop(run, this.ev.plate, 0.72)
    wallet(run)
    title(this.ev.en, NODE.event.color)
    // the text and its choices sit in the middle of the screen, not on its top half; an event
    // with a game in it keeps them up top, where the game's table goes under them
    const games = this.ev.options.some((o) => o.play)
    const dy = games ? 0 : Math.max(0, Math.round((206 - 84 - this.ev.options.length * 17) / 2))
    panel(40, 44 + dy, W - 80, 54)
    para(this.ev.text, 52, 56 + dy, W - 104, { f: 'm', c: C.cream, lh: 14 })
    if (this.play) this.play.draw(game)
    else if (!this.result) {
      panel(40, 112 + dy, W - 80, 16 + this.ev.options.length * 17)
      this.menu.draw(48, 120 + dy, { f: 'm', lh: 17, w: W - 96 })
      hints(game, [['ok', 'CHOOSE']])
    } else {
      // wrapped whole, then typed in: a word never jumps a line as the line fills
      let n = Math.floor(this.t * 40)
      wrapCopy(this.result, 320, 'l').forEach((l, i) => {
        if (n > 0) g.text(l.slice(0, n), W / 2 - 160, 128 + dy + i * 16, { f: 'l', c: C.gold })
        n -= l.length + 1
      })
      if (this.t > 0.4) hints(game, [['ok', 'NEXT']])
    }
  }
}
