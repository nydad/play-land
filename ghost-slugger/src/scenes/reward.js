// Card picks after a fight, and the tally after a boss.
import * as g from '../core/gfx.js'
import { W, H, pad, commas } from '../core/util.js'
import { drawCard, hitRect, hints, panel, C } from '../view/ui.js'
import { SCHOOLS } from '../data/charms.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES } from '../data/enemies.js'
import * as flow from './flow.js'

export class Reward {
  // kind: fight (school), elite (charm then treasure), boss (treasure then heal)
  constructor(run, o) {
    this.run = run
    this.kind = o.kind
    this.school = o.school
    this.step = o.kind === 'boss' ? 'relic' : 'charm'
    this.t = 0
    this.sel = 1
    this.rects = []
    this.cards = []
  }
  enter(game) {
    game.music('calm')
    if (this.dealt) return
    this.dealt = true
    // saved before the deal: a resumed run sees the same three cards
    game.suspend(this.run, { s: 'reward', kind: this.kind, school: this.school })
    this.deal()
  }
  deal() {
    const run = this.run
    if (this.step === 'relic') this.cards = run.relicOffers(3)
    else this.cards = run.offers(this.kind === 'elite' ? null : this.school, this.kind === 'elite' ? 18 : 0)
    if (!this.cards.length) this.cards = [{ type: 'coins', n: 80, r: 0 }]
    this.sel = Math.min(this.sel, this.cards.length - 1)
    this.flip = 0
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    this.flip += 1 / 60
    const n = this.cards.length
    if (inp.pressed.left) {
      this.sel = (this.sel - 1 + n) % n
      game.sfx('move')
    }
    if (inp.pressed.right) {
      this.sel = (this.sel + 1) % n
      game.sfx('move')
    }
    if (inp.pointer) {
      const i = this.rects.findIndex((r) => hitRect(inp.pointer, r))
      if (i >= 0) {
        if (i === this.sel) return this.pick(game)
        this.sel = i
        game.sfx('move')
      } else if (this.rerollRect && hitRect(inp.pointer, this.rerollRect)) return this.reroll(game)
    }
    if ((inp.pressed.d || inp.pressed.c) && this.step === 'charm') return this.reroll(game)
    if ((inp.pressed.ok || inp.pressed.a) && this.flip > 0.35) this.pick(game)
  }
  reroll(game) {
    if (this.run.rerolls <= 0 || this.step !== 'charm') return game.sfx('deny')
    this.run.rerolls--
    game.sfx('blip')
    this.deal()
  }
  pick(game) {
    const card = this.cards[this.sel]
    this.run.take(card)
    game.sfx(card.type === 'duo' || card.type === 'relic' ? 'power' : 'select')
    if (this.kind === 'elite' && this.step === 'charm') {
      this.step = 'relic'
      this.deal()
      return
    }
    if (this.kind === 'boss') return flow.nextStage(game, this.run)
    flow.toMap(game, this.run)
  }
  draw(game) {
    const run = this.run
    g.plate(STAGES[run.stage].plates[0])
    g.alpha(0.78)
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    const title =
      this.step === 'relic'
        ? 'CHOOSE A TREASURE'
        : this.school
          ? SCHOOLS[this.school].en + ' CHARM'
          : 'CHOOSE A CHARM'
    const col = this.step === 'relic' ? C.gold : this.school ? SCHOOLS[this.school].color : C.cream
    g.text(title, W / 2, 14, { f: 'xl', c: col, align: 'center', ol: C.ink })
    const sub =
      this.step === 'relic'
        ? this.kind === 'boss'
          ? '보스의 전리품. 하나만.'
          : '센 놈이 떨군 것. 하나만.'
        : '같은 SLOT이면 바뀌고, 같은 부적이면 LV UP.'
    g.text(sub, W / 2, 34, { f: 'm', c: C.dim, align: 'center' })
    const n = this.cards.length
    const cw = 136,
      ch = 158,
      gap = 12
    const x0 = W / 2 - (n * cw + (n - 1) * gap) / 2
    this.rects = []
    this.cards.forEach((card, i) => {
      const k = Math.min(1, Math.max(0, (this.flip - i * 0.08) * 6))
      if (k <= 0) return
      const x = x0 + i * (cw + gap)
      const y = 54 + (1 - k) * 30
      this.rects[i] = drawCard(card, run, x, y, cw, ch, { sel: i === this.sel })
    })
    this.rerollRect = null
    if (this.step === 'charm') {
      const can = run.rerolls > 0
      const label = (game.touchMode ? 'REROLL' : 'V  REROLL') + ' ×' + run.rerolls
      g.text(label, W / 2, 226, { f: 'm', c: can ? C.cyan : '#4a4470', align: 'center' })
      this.rerollRect = [W / 2 - 50, 222, 100, 16]
    }
    hints(game, [['ok', 'TAKE']])
  }
}

// After a boss: the arcade tally.
export class StageClear {
  constructor(run, w) {
    this.run = run
    this.w = w
    this.t = 0
    const boss = w.lastBoss || w.boss
    const time = w.time
    const par = 60 + run.stage * 12
    this.lines = [
      ['BOSS', boss ? boss.def.pts : 0],
      ['TIME BONUS', Math.max(0, Math.round((par - time) * 10)) * 10 * (run.stage + 1)],
      ['NO DAMAGE', w.stats.noHit ? 10000 * (run.stage + 1) : 0],
      ['HP BONUS', Math.round((run.hp / run.build.maxHp) * 500) * 10 * (run.stage + 1)],
    ]
    this.total = this.lines.reduce((a, b) => a + b[1], 0)
    this.applied = false
    this.time = time
  }
  enter(game) {
    game.music('bossclear')
  }
  update(game) {
    this.t += 1 / 60
    const inp = game.input
    const idx = Math.floor((this.t - 0.8) / 0.45)
    if (idx >= 0 && idx < this.lines.length && Math.floor((this.t - 1 / 60 - 0.8) / 0.45) !== idx)
      game.sfx('tally')
    if (!this.applied && this.t > 0.8 + this.lines.length * 0.45) {
      this.applied = true
      this.run.addScore(this.total)
      game.sfx('coin')
      // heal between stages
      const medic = 0.25 + (this.run.meta.medic || 0) * 0.2
      this.healed = this.run.heal(medic)
      game.suspend(this.run, { s: 'reward', kind: 'boss' })
    }
    if (this.applied && this.t > 3 && (inp.pressed.ok || inp.pressed.a || inp.pointer))
      flow.bossReward(game, this.run)
    if (this.t > 1 && !this.applied && (inp.pressed.ok || inp.pointer))
      this.t = 0.8 + this.lines.length * 0.45
  }
  draw(game) {
    const run = this.run
    const st = STAGES[run.stage]
    g.plate(st.bossPlate)
    g.alpha(0.7)
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    g.text('STAGE ' + (run.stage + 1) + ' CLEAR', W / 2, 30, {
      f: 'l',
      s: 2,
      c: C.gold,
      align: 'center',
      ol: C.ink,
    })
    g.text(st.en, W / 2, 64, { f: 'm', c: C.dim, align: 'center' })
    this.lines.forEach(([k, v], i) => {
      if (this.t < 0.8 + i * 0.45) return
      const y = 92 + i * 18
      g.text(k, 120, y, { f: 'l', c: C.cream })
      g.text(commas(v), W - 120, y, { f: 'l', c: v ? C.cream : C.dim, align: 'right' })
    })
    if (this.applied) {
      g.rect(120, 168, W - 240, 1, C.red)
      g.text('TOTAL', 120, 176, { f: 'l', c: C.red })
      g.text(commas(this.total), W - 120, 176, { f: 'l', c: C.gold, align: 'right' })
      g.text('SCORE ' + pad(run.score, 8), W / 2, 202, { f: 'm', c: C.cream, align: 'center' })
      if (this.healed) g.text('HP +' + this.healed, W / 2, 216, { f: 'm', c: C.green, align: 'center' })
      if (run.unlockedNow && this.t > 2) {
        if (Math.floor(this.t * 3) % 2)
          g.text('NEW SLUGGER: TAEJIN', W / 2, 232, { f: 'l', c: C.cyan, align: 'center' })
      }
      if (this.t > 3) hints(game, [['ok', 'NEXT']])
    }
  }
}
