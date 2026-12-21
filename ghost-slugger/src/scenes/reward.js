// Card picks after a fight, and the tally after a boss.
import * as g from '../core/gfx.js'
import { W, H, pad, commas, fmtTime } from '../core/util.js'
import { btn, duoPreview, drawCard, hitRect, hints, title as heading, C } from '../view/ui.js'
import { spiritBall } from '../view/ball.js'
import { SEAMS } from '../data/seams.js'
import { SCHOOLS, PROC_DMG, duoById } from '../data/charms.js'
import { PLAIN, STREET } from '../sim/procs.js'
import { STAGES } from '../data/stages.js'
import { panorama } from '../view/streetscape.js'
import * as flow from './flow.js'
import { stageClearTally, bossHeal, bossFeats } from '../sim/arcade.js'
import { featById } from '../data/feats.js'
import { syncFeats } from '../save.js'

const RANK_C = { S: C.gold, A: C.cyan, B: C.cream, C: C.dim }
// A card whose number is charm damage: a fire, thunder, soul or wind proc, or a DUO's
const procCard = (run, c) =>
  ((c?.type === 'charm' || c?.type === 'up') && PROC_DMG.has(c.id)) ||
  (c?.type === 'duo' && !!duoById[c.id]?.dmg) ||
  run.newDuos(c).some((d) => d.dmg)
// The card prints a boss's number. A street regular takes PLAIN of a proc set off by a plain
// swing and STREET of one set off on time, by a throw or by the SPECIAL (sim/procs.js dmgMul), so
// a SPECIAL-slot charm always lands at STREET; the rest are shown at their plain floor.
const k = (n) => '×' + n
const fromSpecial = (c) =>
  (c?.type === 'charm' || c?.type === 'up') && PROC_DMG.has(c.id) && c.id.endsWith('_special')
export const streetCut = (c) => 'BOSS ×1  ·  STREET ' + k(fromSpecial(c) ? STREET : PLAIN)

export class Reward {
  // kind: fight (school), elite (charm then treasure), boss (treasure then heal), secret (the gold
  // '?': an EPIC charm, then a treasure)
  constructor(run, o) {
    this.run = run
    this.kind = o.kind
    this.school = o.school
    this.skip = Array.isArray(o.skip) ? o.skip : []
    this.step = o.kind === 'boss' || o.step === 'relic' ? 'relic' : 'charm'
    // every other ELITE pays a treasure as well (the map says which); the count is kept on the run
    this.treasure =
      o.kind === 'boss' || o.kind === 'secret' || (o.kind === 'elite' && run.eliteWins % 2 === 1)
    this.t = 0
    this.sel = 1
    this.rects = []
    this.cards = []
  }
  enter(game) {
    game.music('calm')
    if (syncFeats(game.save, this.run)) game.persist()
    if (this.dealt) return
    this.dealt = true
    // saved before the deal: a resumed run sees the same three cards
    this.saveDeal(game)
    this.deal()
  }
  saveDeal(game) {
    game.suspend(this.run, {
      s: 'reward',
      kind: this.kind,
      school: this.school,
      step: this.step,
      skip: this.skip,
    })
  }
  deal() {
    const run = this.run
    this.dry = false
    if (this.step === 'relic') {
      this.cards = run.relicOffers(3, { boss: this.kind === 'boss' })
      // every treasure taken: a richer charm deal in its place, not pocket money
      if (!this.cards.length) {
        this.dry = true
        this.cards = run.offers(null, 25)
      }
    } else if (this.kind === 'secret') this.cards = run.secretOffers(this.skip)
    else {
      // a room that came with a modifier deals a little richer
      const mod = this.kind === 'fight' && run.map?.nodes[run.pos]?.mod && run.modPaid ? 12 : 0
      this.cards = run.offers(
        this.kind === 'elite' ? null : this.school,
        this.kind === 'elite' ? 18 : mod,
        this.skip
      )
    }
    if (!this.cards.length) this.cards = [{ type: 'coins', n: 80, r: 0 }]
    this.sel = Math.min(this.sel, this.cards.length - 1)
    this.flip = 0
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    this.flip += 1 / 60
    if (this.claimed || this.flip < 0.35) return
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
    if (!inp.choiceReady) return
    if ((inp.pressed.d || inp.pressed.c) && this.step === 'charm') return this.reroll(game)
    if (inp.pressed.ok || inp.pressed.a) this.pick(game)
  }
  reroll(game) {
    if (this.run.rerolls <= 0 || this.step !== 'charm') return game.sfx('deny')
    this.skip = this.cards.map((c) => c.id).filter(Boolean)
    this.run.rerolls--
    this.saveDeal(game)
    game.sfx('blip')
    this.deal()
  }
  pick(game) {
    if (this.claimed || this.flip < 0.35 || game.trans) return
    this.claimed = true
    const card = this.cards[this.sel]
    this.run.take(card)
    game.sfx(card.type === 'duo' || card.type === 'relic' ? 'power' : 'select')
    if ((this.kind === 'elite' || this.kind === 'secret') && this.step === 'charm' && this.treasure) {
      this.step = 'relic'
      this.skip = []
      this.claimed = false
      this.saveDeal(game)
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
    // a school node deals that school's new charms, but a LV UP or a MINOR can come from anywhere:
    // the heading promises only one pick, and the school stays as the coloured rule under it
    const relic = this.step === 'relic' && !this.dry
    const title = relic ? 'CHOOSE A TREASURE' : 'CHOOSE ONE'
    heading(
      title,
      relic ? null : this.kind === 'secret' ? C.gold : this.school ? SCHOOLS[this.school].color : C.red
    )
    // one line of scene, no rules: the cards say NEW, SWAP or LV UP themselves, and the SLOT rule
    // lives in HOW TO PLAY
    const sub = relic
      ? this.kind === 'boss'
        ? '보스 뒤에 상자가 있었다.'
        : '현상범 주머니를 털었다.'
      : this.dry
        ? '보물은 다 가졌다. 대신 부적.'
        : this.kind === 'secret'
          ? '현상범 둘 몫. 새 부적은 EPIC이다.'
          : this.kind === 'elite'
            ? '현상금은 부적으로 받는다.'
            : this.school
              ? '주로 ' + SCHOOLS[this.school].en + '.'
              : ''
    // an ink plate under it: the station board painted behind is text too and fought it
    if (sub) {
      const sw = g.measure(sub, 'm') + 12
      g.alpha(0.75)
      g.rect(Math.round(W / 2 - sw / 2), 32, Math.round(sw), g.lineH('m') + 3, C.ink)
      g.alpha(1)
    }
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
    // what the picked charm does to the DUOs, under its own card
    const preview = this.rects[this.sel] && duoPreview(run, this.cards[this.sel], cw + gap)
    if (preview)
      g.text(preview.text, x0 + this.sel * (cw + gap) + cw / 2, 54 + ch + 2, {
        f: 's',
        c: preview.color,
        align: 'center',
      })
    if (this.rects[this.sel] && procCard(run, this.cards[this.sel]))
      g.text(streetCut(this.cards[this.sel]), W / 2, 242, { f: 's', c: C.dim, align: 'center' })
    this.rerollRect = null
    if (this.step === 'charm') {
      const can = run.rerolls > 0
      const label = (game.touchMode ? 'REROLL' : btn(game, 'd') + '  REROLL') + ' ×' + run.rerolls
      g.text(label, W / 2, 226, { f: 'm', c: can ? C.cyan : '#4a4470', align: 'center' })
      this.rerollRect = [W / 2 - 50, 222, 100, 16]
    }
    hints(game, [['ok', 'TAKE']])
  }
}

// After a boss: the arcade tally.
export class StageClear {
  constructor(run, w, saved = null, unlock = false) {
    this.run = run
    // the stage this screen is about: by the time it fades out the run has moved on to the next
    this.stage = run.stage
    this.t = 0
    // Keep the tally, not a World. A reload before the last line must neither
    // replay a defeated boss nor pay out the bonus or heal a second time.
    let tally = saved
    if (!tally) {
      const was = run.gotFeats.length
      bossFeats(run, w)
      tally = { ...stageClearTally(run, w), feats: run.gotFeats.slice(was), unlock }
    }
    this.tally = tally
    this.ranks = tally.ranks
    this.rank = tally.rank
    // a row worth nothing is not a bonus: the table lists what was paid
    this.lines = tally.lines.filter(([, v]) => v)
    this.feats = tally.feats
    this.total = tally.total
    this.applied = false
    this.time = tally.time
  }
  enter(game) {
    game.music('bossclear')
    if (syncFeats(game.save, this.run)) game.persist()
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
      if (this.stage === 5) game.suspend(this.run, { s: 'pitch' })
      else {
        this.healed = this.run.heal(bossHeal(this.run))
        game.suspend(this.run, this.run.arcade ? { s: 'next' } : { s: 'reward', kind: 'boss' })
      }
    }
    if (
      this.applied &&
      this.t > 3 &&
      (inp.pressed.ok || inp.pressed.a || inp.pointer || (this.run.arcade && this.t > 5.2))
    )
      flow.bossReward(game, this.run)
    if (this.t > 1 && !this.applied && (inp.pressed.ok || inp.pointer))
      this.t = 0.8 + this.lines.length * 0.45
  }
  draw(game) {
    const run = this.run
    const stage = this.stage
    const st = STAGES[stage]
    if (!run.arcade || !panorama(stage, true)) g.plate(st.bossPlate)
    g.alpha(0.7)
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    // on a phone the tally stands 8 px up, clear of the NEXT key
    g.offset(0, game.touchMode ? -8 : 0, () => this.drawTally(game))
    if (this.applied && this.t > 3)
      hints(game, [['ok', stage === 5 && !run.lastPitch ? 'LAST PITCH' : 'NEXT']])
  }
  drawTally(game) {
    const { run, stage } = this
    const st = STAGES[stage]
    g.text('STAGE ' + (stage + 1) + ' CLEAR', W / 2, 30, {
      f: 'l',
      s: 2,
      c: C.gold,
      align: 'center',
      ol: C.ink,
    })
    // STAGE 6: the LAST PITCH result takes the subtitle (scenes/lastpitch.js banks it before this tally)
    const lp = this.tally.pitch
    if (lp)
      g.text(
        lp.res === 'out'
          ? 'LAST PITCH  ·  STRIKE OUT'
          : 'LAST PITCH  ·  ' +
              (lp.res === 'sweet' ? 'SWEET SPOT' : 'HOME RUN') +
              '  +' +
              lp.pts.toLocaleString('en-US'),
        W / 2,
        62,
        { f: 'm', c: lp.res === 'out' ? C.red : C.gold, align: 'center' }
      )
    else g.text(st.en, W / 2, 62, { f: 'm', c: C.dim, align: 'center' })
    if (this.tally.street) {
      const { ko, seconds, combo } = this.tally.street
      g.text('TIME ' + fmtTime(seconds) + '    K.O. ' + ko + '    BEST ' + combo + ' HITS', W / 2, 76, {
        f: 'm',
        c: C.cyan,
        align: 'center',
        ol: C.ink,
      })
    } else if (this.ranks.length) {
      const gap = 12,
        x0 = W / 2 - ((this.ranks.length - 1) * gap) / 2
      g.text('ROOMS', x0 - 12, 76, { f: 's', c: C.dim, align: 'right' })
      this.ranks.forEach((r, i) => g.text(r, x0 + i * gap, 75, { f: 'm', c: RANK_C[r], align: 'center' }))
    }
    const road = run.stitches?.roads[stage]
    if (road && this.t >= 0.8) {
      const def = SEAMS[road.id],
        lv = run.stitches.levels[road.id]
      // the fork's words: the crown won, the crown missed, or the rest stop
      const heading = road.bonus ? '★ CROWN' : road.up ? 'CROWN LOST' : 'REST'
      g.text(heading, 62, 94, {
        f: 'm',
        c: road.bonus ? C.gold : road.up ? C.dim : C.green,
        align: 'center',
        ol: C.ink,
      })
      spiritBall(61, 124, road.id, road.bonus, 2)
      g.text(def.name + (lv === 3 ? ' 각성' : ' LV' + lv), 62, 145, {
        f: 'm',
        c: def.color,
        align: 'center',
        ol: C.ink,
      })
    }
    const rows = this.lines.length
    this.lines.forEach(([k, v], i) => {
      if (this.t < 0.8 + i * 0.45) return
      const y = 92 + Math.round((5 - rows) * 7.5) + i * 15
      const w = g.text(k, 120, y, { f: 'l', c: C.cream })
      // the boss's own clock: the TIME up top is the whole street's
      if (k === 'BOSS TIME') g.text(fmtTime(this.time), 130 + w, y + 1, { f: 'm', c: C.cyan })
      g.text(commas(v), W - 120, y, { f: 'l', c: C.cream, align: 'right' })
    })
    const last = 0.8 + (rows - 1) * 0.45
    if (this.t >= last) {
      // the grade itself, stamped beside the table
      const k = this.t - last
      const s = k < 0.08 ? 4 : 3
      g.text('RANK', 418, 96, { f: 's', c: C.dim, align: 'center' })
      g.text(this.rank, 418, 108 - (s - 3) * 6, {
        f: 'l',
        s,
        c: RANK_C[this.rank],
        align: 'center',
        ol: C.ink,
      })
    }
    if (this.applied) {
      g.rect(120, 170, W - 240, 1, C.red)
      g.text('TOTAL', 120, 176, { f: 'l', c: C.red })
      g.text(commas(this.total), W - 120, 176, { f: 'l', c: C.gold, align: 'right' })
      const score = 'SCORE ' + pad(run.score, 8),
        hp = this.healed ? '    HP +' + this.healed : ''
      const x = Math.round((W - g.measure(score + hp, 'm')) / 2)
      const w = g.text(score, x, 198, { f: 'm', c: C.cream })
      g.text(hp, x + w, 198, { f: 'm', c: C.green })
      if (this.tally.unlock && this.t > 2) {
        if (Math.floor(this.t * 3) % 2)
          g.text('NEW COLOR · TAEJIN RED', W / 2, 213, { f: 'l', c: C.cyan, align: 'center' })
        // where it is put on: SELECT, with the button its COLOR hint names
        g.text('SELECT  ·  ' + (game.touchMode ? 'TAP' : btn(game, 'd')) + ' COLOR', W / 2, 230, {
          f: 's',
          c: C.cream,
          align: 'center',
        })
      }
      if (this.feats.length && this.t > 2.4)
        g.text(
          this.feats.map((id) => '★ ' + featById[id].en).join('   '),
          W / 2,
          this.tally.unlock ? 243 : 220,
          {
            f: 'm',
            c: C.gold,
            align: 'center',
          }
        )
    }
  }
}
