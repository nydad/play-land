// Dojo upgrades, records, options and the how-to page.
import { SEAMS, SEAM_IDS } from '../data/seams.js'
import { spiritBall } from '../view/ball.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES } from '../data/enemies.js'
import { CounterPractice } from '../sim/counter-practice.js'
import { BattingPractice } from '../sim/batting-practice.js'
import { Drill, PER_PAGE } from '../sim/drill.js'
import {
  showBatting,
  drillTarget,
  showDrill,
  showPractice,
  counterTarget,
  counterList,
  showCounter,
} from '../view/drill.js'
import * as g from '../core/gfx.js'
import { W, H, pad, commas } from '../core/util.js'
import {
  Menu,
  panel,
  para,
  hints,
  tapLabel,
  btn,
  title,
  HI_TITLE,
  RANKS,
  hiStage,
  hiChar,
  C,
} from '../view/ui.js'
import { UPGRADES, canBuy } from '../data/upgrades.js'
import { tapAt, ASK, asked } from '../core/taps.js'
import { PLAYS } from '../sim/showdowns.js'
import { defaults, register, clearRun } from '../save.js'
import { FEATS, earnedIds, bestTitle, unlockName, scoutNext } from '../data/feats.js'
import { PALETTES, paletteOf, colorCost } from '../data/palettes.js'
import { CHARACTERS } from '../data/characters.js'
import { SCHOOLS } from '../data/charms.js'
import * as flow from './flow.js'

export class Dojo {
  constructor() {
    this.t = 0
  }
  enter(game) {
    game.music('calm')
    const s = game.save
    // 2P colours: one row per slugger, LEFT/RIGHT through the swaps; it opens on one not yet bought
    this.pick = {}
    for (const [id, P] of Object.entries(PALETTES))
      this.pick[id] = Math.max(
        0,
        P.swaps.findIndex((sw) => !s.colors[id + '.' + sw.id])
      )
    const colors = Object.keys(PALETTES).map((id) => ({
      label: CHARACTERS[id].en + ' COLOR',
      paint: id,
      value: () => {
        const sw = this.swap(id)
        return '◀ ' + sw.en + ' ▶  ' + this.price(s, id, sw)
      },
      left: () => this.step(id, -1),
      right: () => this.step(id, 1),
      action: () => this.buyColor(game, id),
    }))
    // a level the GATEs have not reached shows the GATE it waits for, greyed out
    this.menu = new Menu(
      UPGRADES.map((u) => ({
        label: u.en,
        value: () => {
          const lv = s.dojo[u.id] || 0
          const ok = canBuy(s, u)
          if (ok === 'max') return 'MAX'
          if (ok !== true) return 'GATE ' + ok
          if (u.id === 'scout' && !scoutNext(s.feats, s.scout)) return 'ALL OPEN'
          return u.cost[lv] + ' MERIT'
        },
        get disabled() {
          const ok = canBuy(s, u)
          return (
            (ok !== true && ok !== 'max') || (u.id === 'scout' && ok === true && !scoutNext(s.feats, s.scout))
          )
        },
        sub: '',
        action: () => this.buy(game, u),
      }))
        .concat(colors)
        .concat([
          {
            label: 'BACK',
            oneTap: true,
            // a phone has the BACK key under the panel
            get hidden() {
              return game.touchMode
            },
            action: () => flow.title(game, { menu: true }),
          },
        ]),
      { back: () => flow.title(game, { menu: true }) }
    )
  }
  swap(id) {
    return PALETTES[id].swaps[this.pick[id]]
  }
  // ON is the colour this slugger has on; an OWNED one is a press away
  price(s, id, sw) {
    if (!s.colors[id + '.' + sw.id]) return colorCost(s.colors) + ' MERIT'
    return s.color?.[id] === sw.id ? 'ON' : 'OWNED'
  }
  step(id, d) {
    const n = PALETTES[id].swaps.length
    this.pick[id] = (this.pick[id] + d + n) % n
  }
  // a colour bought is worn from the next run on; one already owned is put on again
  buyColor(game, id) {
    const s = game.save
    const sw = this.swap(id)
    const key = id + '.' + sw.id
    if (!s.colors[key]) {
      const cost = colorCost(s.colors)
      if (s.soul < cost) {
        this.msg = 'MERIT이 모자라다.'
        return game.sfx('deny')
      }
      s.soul -= cost
      s.colors[key] = 1
      game.sfx('power')
    } else game.sfx('move')
    s.color = { ...s.color, [id]: sw.id }
    game.persist()
    this.msg = CHARACTERS[id].en + ' ' + sw.en
  }
  buy(game, u) {
    const s = game.save
    const lv = s.dojo[u.id] || 0
    if (canBuy(s, u) !== true) return game.sfx('deny')
    const scout = u.id === 'scout' && scoutNext(s.feats, s.scout)
    if (u.id === 'scout' && !scout) return game.sfx('deny')
    if (s.soul < u.cost[lv]) {
      this.msg = 'MERIT이 모자라다.'
      return game.sfx('deny')
    }
    s.soul -= u.cost[lv]
    s.dojo[u.id] = lv + 1
    // SCOUT: the unlock joins the pools from the next run on (save.js registers the list)
    if (scout) {
      s.scout = [...(s.scout || []), scout[1]]
      register(s)
    }
    game.persist()
    game.sfx('power')
    this.msg = scout ? unlockName(scout) + ' OPEN' : u.en + ' LV ' + (lv + 1)
  }
  update(game) {
    this.t += 1 / 60
    const said = this.msg
    this.menu.update(game)
    // the caption belongs to the row and colour it was said about: moving on clears it
    const at = this.menu.i + '|' + Object.values(this.pick).join(',')
    if (this.msg !== said) this.msgAt = at
    else if (at !== this.msgAt) this.msg = null
  }
  draw(game) {
    const s = game.save
    g.plate('temple')
    g.alpha(0.75)
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    title('DOJO')
    g.text(s.soul + ' MERIT', W / 2, 30, { f: 'l', c: C.cyan, align: 'center' })
    panel(30, 50, 250, 182)
    this.menu.draw(36, 57, { f: 'm', lh: game.touchMode ? 13 : 12, w: 238 })
    const it = UPGRADES[this.menu.i]
    const paint = this.menu.items[this.menu.i]?.paint
    if (it || paint) panel(292, 50, 158, 182, { title: it ? it.en : 'COLOR' })
    if (paint) {
      const sw = this.swap(paint)
      const have = !!s.colors[paint + '.' + sw.id]
      g.text(sw.en, 302, 60, { f: 'l', c: C.cream })
      g.text(this.price(s, paint, sw), 302, 78, { f: 'm', c: have ? C.cyan : C.gold })
      // the idle frame in that colour, feet on the panel's lower edge
      g.ellipse(371, 206, 26, 3, '#0a0618')
      g.sprHue(CHARACTERS[paint].sheet + ':0', 371, 206, paletteOf(paint, sw.id))
      // the row's own arrows again, at a size a finger can hit
      for (const [b, s, x] of [
        ['left', '◀', 304],
        ['right', '▶', 438],
      ]) {
        g.text(s, x, 145, { f: 'l', c: C.gold, align: 'center' })
        tapLabel(game, b, x - 9, 133, 18, 40, 6)
      }
    }
    if (it) {
      const lv = s.dojo[it.id] || 0
      g.text(it.name, 302, 60, { f: 'l', c: C.cream })
      const ok = canBuy(s, it)
      const shut = ok !== true && ok !== 'max'
      for (let i = 0; i < it.max; i++) g.rect(302 + i * 14, 80, 10, 6, i < lv ? C.cyan : '#2a2048')
      // the level the GATEs hold back: a red box and the GATE it waits for
      if (shut) {
        g.box(302 + lv * 14 - 1, 79, 12, 8, C.red)
        g.text('GATE ' + ok, 306 + it.max * 14, 79, { f: 's', c: C.red })
      }
      para(it.desc(Math.max(1, lv + (lv < it.max ? 1 : 0))), 302, 96, 140, {
        f: 'm',
        c: shut ? C.dim : C.cream,
      })
      if (it.id === 'scout') {
        const next = scoutNext(s.feats, s.scout)
        if (next)
          para('NEXT: ' + KIND[next[0]] + ' ' + unlockName(next), 302, 130, 140, { f: 's', c: C.cyan })
        else if (lv < it.max) g.text('ALL OPEN', 302, 130, { f: 's', c: C.dim })
      } else if (lv > 0) para('NOW: ' + it.desc(lv), 302, 130, 140, { f: 's', c: C.dim })
    }
    if (this.msg) g.text(this.msg, 371, 214, { f: 'm', c: C.gold, align: 'center' })
    // on a level the GATEs hold back, the line says how that GATE opens (scenes/flow.js gateMax)
    const ok = it && canBuy(s, it)
    const gate = it && ok !== true && ok !== 'max' ? ok : 0
    const foot = gate
      ? gateHow(gate)
      : paint
        ? '2P 색은 모습만 바꾼다. SELECT에서 ' + (game.touchMode ? 'COLOR' : btn(game, 'd')) + '로 고른다.'
        : 'MERIT은 판마다 쌓인다. DAILY RUN에선 강화가 꺼진다.'
    g.text(foot, W / 2, 238, { f: 's', c: gate ? C.red : C.dim, align: 'center' })
    // the button says what it does on this row, and is not there when it would do nothing
    const sells = ok === true && !this.menu.items[this.menu.i].disabled
    const price = paint && this.price(s, paint, this.swap(paint))
    const verb = price === 'OWNED' ? 'WEAR' : price === 'ON' ? '' : paint || sells ? 'BUY' : ''
    hints(game, [...(paint ? [['lr', 'COLOR']] : []), ...(verb ? [['ok', verb]] : []), ['back', 'BACK']])
  }
}

// A level waiting for GATE n: n opens on a clear of GATE n-1 with two CONTINUEs at most, none
// from GATE 8 (flow.js). 을/를 as the number is read (일, 이, 삼...).
const objOf = (n) => ([2, 4, 5, 9].includes(n % 10) ? '를' : '을')
const gateHow = (n) =>
  `GATE ${n - 1}${objOf(n - 1)} ${n - 1 >= 8 ? 'CONTINUE 없이' : 'CONTINUE 2번 안에'} 깨면 열린다.`

// RECORDS: four pages. HI-SCORE (with the title each entry earned), FEATS (the checklist and what
// each one opens), STATS, BALL. LEFT/RIGHT turns; a tap takes an arrow or a page's own name.
const PAGES = [HI_TITLE, 'FEATS', 'STATS', 'BALL']
const KIND = { charm: 'CHARM', duo: 'DUO', relic: 'TREASURE', event: 'EVENT' }
export class Records {
  constructor(page = 0) {
    this.page = page
    this.t = 0
  }
  enter(game) {
    game.music('calm')
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    const turn = (d) => {
      this.page = (this.page + d + PAGES.length) % PAGES.length
      game.sfx('move')
    }
    if (inp.pressed.right) return turn(1)
    if (inp.pressed.left) return turn(-1)
    const tab = tapAt(this.tabs, inp.pointer)
    if (tab != null) return turn(tab - this.page)
    if (inp.pressed.ok || inp.pressed.a) return turn(1)
    if (inp.pressed.back) {
      game.sfx('back')
      flow.title(game, { menu: true })
    }
  }
  draw(game) {
    const s = game.save
    g.rect(0, 0, W, H, '#0a0618')
    g.plate('nightmap', 0, 0, 0.2)
    title('RECORDS')
    // page tabs
    const got = earnedIds(s.feats).length
    this.tabs = []
    const labs = PAGES.map((p) => (p === 'FEATS' ? p + ' ' + got + '/' + FEATS.length : p))
    const ws = labs.map((l) => g.measure(l, 'm'))
    let x = W / 2 - (ws.reduce((a, b) => a + b, 0) + 24 * (labs.length - 1)) / 2
    labs.forEach((l, i) => {
      g.text(l, x, 32, { f: 'm', c: i === this.page ? C.gold : C.dim })
      this.tabs[i] = { b: i, box: [x, 32, ws[i], 12] }
      if (i === this.page) g.rect(x, 43, ws[i], 1, C.gold)
      x += ws[i] + 24
    })
    g.text('◀', 20, 32, { f: 'm', c: C.gold })
    g.text('▶', W - 20, 32, { f: 'm', c: C.gold, align: 'right' })
    tapLabel(game, 'left', 20, 32, 10, 12, 16)
    tapLabel(game, 'right', W - 30, 32, 10, 12, 16)
    if (this.page === 0) this.hiscore(s)
    else if (this.page === 1) this.feats(s)
    else if (this.page === 2) this.stats(s)
    else this.ballBook(s.book || {})
    hints(game, [
      ['lr', 'PAGE'],
      ['back', 'BACK'],
    ])
  }
  // the same row as the attract table, plus the GATE and the title the profile held then
  hiscore(s) {
    panel(16, 48, W - 32, 200)
    const tier = Object.fromEntries(FEATS.filter((f) => f.title).map((f) => [f.title, f.tier]))
    s.hi.slice(0, 10).forEach((h, i) => {
      const y = 58 + i * 18
      const c = i === 0 ? C.gold : i < 3 ? C.cream : C.dim
      g.text(RANKS[i], 28, y + 1, { f: 'm', c })
      g.text(h.name, 60, y, { f: 'l', c })
      g.text(pad(h.score, 8), 102, y, { f: 'l', c })
      g.text(hiStage(h), 178, y + 1, { f: 'm', c })
      g.text(hiChar(h, s), 206, y + 1, { f: 's', c: C.dim })
      if (h.cc) g.text('1CC', 246, y + 1, { f: 's', c: C.gold })
      if (h.gate) g.text('GATE ' + h.gate, 272, y + 1, { f: 's', c: C.red })
      if (h.title) g.text(h.title, 318, y + 1, { f: 's', c: (tier[h.title] || 0) >= 5 ? C.gold : C.cyan })
    })
  }
  // 48..248: the last feat's line clears the border by 4 rows
  feats(s) {
    panel(16, 48, W - 32, 200)
    FEATS.forEach((f, i) => {
      const col = i < 10 ? 0 : 1
      const x = 24 + col * 224
      const y = 55 + (i % 10) * 19
      const have = !!s.feats[f.id]
      // an unlock DOJO SCOUT opened before its feat: the unlock lit, the feat still to earn
      const scouted = !have && f.unlock && s.scout?.includes(f.unlock[1])
      g.text(have ? '■' : '□', x, y, { f: 's', c: have ? C.gold : C.line })
      g.text(f.en, x + 10, y - 1, { f: 'm', c: have ? C.cream : '#b4aad8' })
      const tag = f.unlock ? KIND[f.unlock[0]] + ' ' + unlockName(f.unlock) : 'TITLE ' + f.title
      g.text(tag, x + 212, y, {
        f: 's',
        c: scouted ? C.cyan : !have ? C.dim : f.unlock ? C.cyan : C.gold,
        align: 'right',
      })
      g.text(f.kr, x + 10, y + 9, { f: 's', c: have ? C.dim : '#756aa0' })
      if (scouted) g.text('SCOUT', x + 212, y + 9, { f: 's', c: C.cyan, align: 'right' })
    })
  }
  ballBook(b) {
    panel(16, 48, W - 32, 200)
    g.text('POWERS', 30, 58, { f: 'm', c: C.gold })
    g.text('CROWNS', 256, 58, { f: 'm', c: C.gold })
    g.rect(236, 55, 1, 138, C.line)
    SEAM_IDS.forEach((id, i) => {
      const d = SEAMS[id],
        y = 82 + i * 23,
        lv = b[id] || 0
      if (lv) spiritBall(41, y, id)
      else g.oval(41, y, 7, 7, C.line)
      g.text(d.name, 58, y - 5, { f: 'm', c: lv ? d.color : C.dim })
      g.text(d.tag, 105, y - 5, { f: 'm', c: lv ? C.cream : C.dim })
      for (let j = 0; j < 3; j++) g.rect(148 + j * 12, y - 3, 9, 6, lv > j ? d.color : C.line)
      if (lv === 3) g.text('각성', 194, y - 5, { f: 'm', c: C.gold })
    })
    STAGES.forEach((stage, i) => {
      const y = 78 + i * 18
      const filled = b['crown' + i] === 1
      g.text(filled ? '★' : '□', 257, y, { f: 'm', c: filled ? C.gold : C.line })
      g.text('0' + (i + 1), 277, y, { f: 'm', c: filled ? C.gold : C.dim })
      g.text(stage.name, 310, y, { f: 'm', c: filled ? C.cream : C.dim })
    })
    g.rect(28, 192, 424, 1, C.line)
    g.text('BEST RUN', 30, 204, { f: 'm', c: C.gold })
    const best = [
      ['RETURN', 'return'],
      ['JUST HIT', 'gold'],
      ['WALL BANK', 'wall'],
      ['CROWN', 'hunt'],
    ]
    best.forEach(([name, key], i) => {
      const x = 106 + 85 * i
      g.text(name, x, 204, { f: 'm', c: C.dim })
      g.text(String(b[key] || 0), x + 76, 204, { f: 'm', align: 'right', c: C.cream })
    })
    const left = SEAM_IDS.find((id) => !(b[id] >= 3))
    const tip = left
      ? 'NEXT  ' + SEAMS[left].name + ' 각성  ·  같은 힘 세 번'
      : b.hunt === 6
        ? 'ALL POWERS  ·  ALL CROWNS'
        : 'NEXT  ALL 6 CROWNS IN ONE RUN'
    g.text(tip, 240, 228, { f: 'm', align: 'center', c: C.cyan })
  }
  stats(s) {
    panel(100, 48, W - 200, 200)
    const rows = [
      ['RUNS', s.runs],
      ['ALL CLEAR', s.clears],
      ['ONE CREDIT', s.oneCredit],
      ['GATE OPEN', s.gateMax],
      ['BEST STAGE', s.best.stage >= 6 ? 'ALL' : s.best.stage],
      ['BEST COMBO', s.best.combo],
      ['KILLS', commas(s.totals.kills)],
      ['HOME RUNS', commas(s.totals.homers)],
      ['JUST DODGE', commas(s.totals.perfects)],
      ['BOSSES', commas(s.totals.bosses)],
      ['CONTINUES', commas(s.totals.continues)],
      ['TITLE', bestTitle(s.feats) || '-'],
    ]
    // the gold '?' stays unmentioned until it has been found once; then one line of hint
    if (s.totals.secrets) rows.splice(rows.length - 1, 0, ['GOLD ?', s.totals.secrets])
    const step = rows.length > 12 ? 14 : 15
    rows.forEach(([k, v], i) => {
      g.text(k, 114, 60 + i * step, { f: 'm', c: k === 'GOLD ?' ? C.gold : C.dim })
      g.text(String(v), W - 114, 60 + i * step, { f: 'm', c: C.cream, align: 'right' })
      if (k === 'GOLD ?')
        g.text('빠르고 깨끗한 보스, 또는 FULL SET', 114 + g.measure(k, 'm') + 8, 62 + i * step, {
          f: 's',
          c: C.dim,
        })
    })
  }
}

export class Options {
  constructor(back) {
    this.back = back
  }
  enter(game) {
    const st = game.save.settings
    const volTo = (k, n) => {
      st[k] = Math.max(0, Math.min(10, n))
      game.chip.setVolumes(st.music, st.sfx)
      game.sfx('blip')
    }
    const vol = (k) => ({
      left: () => volTo(k, st[k] - 1),
      right: () => volTo(k, st[k] + 1),
      set: (n) => volTo(k, n), // a tap on a square
      at: () => st[k],
      value: () => '■'.repeat(st[k]) + '□'.repeat(10 - st[k]),
    })
    // on: what has to hear about the change at once
    const tog = (k, on) => {
      const flip = () => ((st[k] = !st[k]), on?.())
      return { left: flip, right: flip, action: flip, value: () => (st[k] ? 'ON' : 'OFF') }
    }
    // false OFF, true the big hits (crits, counters, JUST, CHARGE, throws), 'all' every hit;
    // saves from before keep their true or false (sim/world.js hit)
    const NUMS = [false, true, 'all']
    const scr = this
    const cycle = (d) => () => (st.numbers = NUMS[(NUMS.indexOf(st.numbers ?? true) + d + 3) % 3])
    this.menu = new Menu(
      [
        { label: 'MUSIC', ...vol('music') },
        { label: 'SFX', ...vol('sfx') },
        { label: 'CRT FILTER', ...tog('crt', () => game.applyCrt?.()) },
        { label: 'SCREEN SHAKE', ...tog('shake') },
        {
          label: 'DAMAGE NUMBERS',
          left: cycle(-1),
          right: cycle(1),
          action: cycle(1),
          value: () => (st.numbers === 'all' ? 'ALL' : st.numbers === false ? 'OFF' : 'BIG HITS'),
        },
        // the street close up or whole (view/closeup.js): only a phone has the choice
        {
          label: 'PHONE VIEW',
          ...tog('close'),
          get hidden() {
            return !(game.touchMode && game.phone)
          },
          value: () => (st.close ? 'CLOSE' : 'WIDE'),
        },
        // an iPhone has no fullscreen to give
        {
          label: 'FULLSCREEN',
          hidden: !globalThis.document?.fullscreenEnabled,
          value: () => (document.fullscreenElement ? 'ON' : 'OFF'),
          action: () => game.toggleFullscreen?.(),
        },
        { label: 'CONTROLS', action: () => (this.controls = true) },
        // from PAUSE the run on the table would write itself back: only the title clears the data
        (this.reset = {
          get label() {
            return !scr.ask ? 'RESET DATA' : game.touchMode ? 'TAP AGAIN' : 'RESET DATA?'
          },
          get disabled() {
            return !!scr.ask && !asked(scr.ask)
          },
          off: C.dim, // it comes up red once it counts, like GIVE UP on CONTINUE
          color: C.red,
          hidden: !!this.back?.run,
          action: () => (this.ask ? this.wipe(game) : (this.ask = ASK)),
        }),
        {
          label: 'BACK',
          get hidden() {
            return game.touchMode
          },
          action: () => this.exit(game),
        },
      ],
      { oneTap: true, back: () => this.exit(game) }
    )
  }
  exit(game) {
    game.persist()
    game.applyCrt?.()
    if (this.back) game.go(this.back)
    else flow.title(game, { menu: true })
  }
  update(game) {
    if (this.controls) {
      const inp = game.input
      if (inp.pressed.back || inp.pressed.ok) this.controls = false
      return
    }
    this.menu.update(game)
    const on = this.menu.items[this.menu.i] === this.reset
    this.ask = on ? Math.max(0, (this.ask || 0) - 1 / 60) : 0
  }
  wipe(game) {
    const keep = game.save.settings
    game.save = register(defaults())
    game.save.settings = keep
    game.lastScore = 0
    game.persist()
    clearRun()
    this.ask = 0
    this.msg = 'DATA CLEARED'
    game.sfx('break')
  }
  draw(game) {
    g.rect(0, 0, W, H, '#0a0618')
    g.plate('nightmap', 0, 0, 0.18)
    title('OPTIONS')
    if (this.controls) return drawControls(game)
    panel(90, 40, W - 180, 186)
    // a finger's rows are a little taller while they all fit
    const rows = this.menu.items.filter((it) => !it.hidden).length
    this.menu.draw(100, 50, { f: 'm', lh: game.touchMode && rows < 9 ? 21 : 19, w: W - 200 })
    if (this.ask)
      g.text('한 번 더 누르면 기록이 모두 지워진다.', W / 2, 232, { f: 'm', c: C.red, align: 'center' })
    else if (this.msg) g.text(this.msg, W / 2, 232, { f: 'm', c: C.gold, align: 'center' })
    const it = this.menu.items[this.menu.i]
    hints(game, [
      it.set ? ['lr', 'VOLUME'] : ['ok', it.left || it.value ? 'CHANGE' : 'SELECT'],
      ['back', 'BACK'],
    ])
  }
}

function drawControls(game) {
  panel(30, 40, W - 60, 196, { title: 'CONTROLS' })
  const rows = [
    ['MOVE', 'ARROWS / WASD', 'STICK · D-PAD', 'STICK'],
    ['ATTACK', 'Z  or  J', 'X  ·  RT', 'ATK'],
    ['JUMP', 'X  or  K  /  SPACE', 'A', 'JUMP'],
    ['DODGE', 'C  or  L  /  SHIFT', 'B  ·  LB', 'DODGE'],
    ['SPECIAL', 'V  or  I', 'Y  ·  RB', 'SP'],
    ['PAUSE', 'ESC  /  ENTER  /  P', 'START', 'II'],
  ]
  const at = [44, 132, 276, 384]
  ;['', 'KEYBOARD', 'GAMEPAD', 'TOUCH'].forEach((s, k) => g.text(s, at[k], 56, { f: 's', c: C.gold }))
  rows.forEach((r, i) => {
    const y = 74 + i * 20
    r.forEach((s, k) => g.text(s, at[k], y, { f: 'm', c: k ? C.dim : C.cream }))
  })
  g.text('HOLD ATTACK = CHARGE  ·  WALK INTO FOE = GRAB', W / 2, 210, { f: 's', c: C.cream, align: 'center' })
  hints(game, [['back', 'BACK']])
}

// Three pages of basics (OK walks through them and leaves on the third), then the extras that
// RIGHT reaches: two combo drills, the boss counters and the ball. Each row is an input and one
// verb, with two to four words at most; rules that run by themselves are not taught here.
// Combos, boss counters and batting use isolated sparring worlds.
const HELP = ['basics', 'timing', 'sluggers', 'combo1', 'combo2', 'bosses', 'ball']
const BASICS = 3
const HELP_TITLE = {
  basics: 'CONTROLS',
  timing: 'TIMING',
  sluggers: 'SLUGGERS',
  combo1: 'COMBOS',
  combo2: 'COMBOS',
  bosses: 'BOSSES',
  ball: 'THE BALL',
}
// one row: the input, the verb, a short note; red marks a thing to stay out of
function helpRows(rows, y0, step = 19) {
  rows.forEach(([k, verb, note, warn], i) => {
    const y = y0 + i * step
    panel(40, y, W - 80, step - 1)
    g.text(k, 52, y + 4, { f: 'm', c: warn ? C.red : C.cyan })
    g.text(verb, 178, y + 4, { f: 'm', c: warn ? C.red : C.gold })
    if (note) g.text(note, 300, y + 4, { f: 'm', c: C.cream })
  })
}
export class HowTo {
  constructor(o = {}) {
    this.next = o.next
    this.t = 0
    this.page = 0
    this.char = o.char || 'danbi'
    this.rival = o.stage ?? 0
  }
  get id() {
    return HELP[this.page]
  }
  onLesson() {
    return this.id === 'combo1' || this.id === 'combo2'
  }
  lesson() {
    const d = (this.drill ??= new Drill(this.char))
    const offset = (this.id === 'combo2' ? 1 : 0) * PER_PAGE
    if (d.index < offset || d.index >= offset + PER_PAGE) d.reset(offset)
    return d
  }
  practice() {
    if (this.counter?.practising) return this.counter
    if (this.batting?.practising) return this.batting
    if (this.drill?.practising) return this.drill
  }
  wantsPad() {
    return !!this.practice()
  }
  enter(game) {
    game.music('calm')
  }
  update(game) {
    this.t += 1 / 60
    const inp = game.input
    const practice = this.practice()
    if (practice) {
      const d = practice
      // X doubles as JUMP and menu Back. Only a separate pause or
      // back button, or a tap on the BACK label, may leave this exercise, even inside a paused run.
      if (inp.pressed.pause || (inp.pressed.back && !inp.pressed.b && !inp.pressed.c)) {
        d.start(false)
        this.t = 0.27
        game.sfx('back')
        return
      }
      const retry = d.retry
      d.tryMove(inp.frame())
      for (const [name, o] of d.w.sounds) game.sfx(name, o)
      d.w.sounds.length = 0
      if (!retry && d.ok) game.sfx('chime')
      return
    }
    if (this.t < 0.4) return
    const turn = (d) => {
      this.page = Math.max(0, Math.min(HELP.length - 1, this.page + d))
      this.t = 0.3
      game.sfx('move')
    }
    const last = this.page === HELP.length - 1
    const tap = inp.pointer
    if (this.id === 'bosses') {
      const point = counterTarget(tap)
      if (inp.pressed.d || point === 0) {
        this.counter = new CounterPractice(this.char, this.rival)
        game.sfx('select')
        return
      }
      const direction = inp.pressed.up ? -1 : inp.pressed.down ? 1 : point
      if (direction) {
        this.rival = (this.rival + direction + STAGES.length) % STAGES.length
        game.sfx('move')
        return
      }
    }
    if (last && (inp.pressed.d || (tap && tap.x >= 366 && tap.y >= 31 && tap.y < 64))) {
      this.batting = new BattingPractice(this.char)
      game.sfx('select')
      return
    }
    if (inp.pressed.right && !last) return turn(1)
    if (this.onLesson()) {
      const d = this.lesson(),
        offset = (this.id === 'combo2' ? 1 : 0) * PER_PAGE
      const target = drillTarget(inp.pointer)
      if (inp.pressed.d || target === 'practice') {
        d.start(true)
        game.sfx('select')
        return
      }
      if (inp.pressed.up || inp.pressed.down) {
        d.reset(offset + ((d.index + (inp.pressed.up ? -1 : 1) + PER_PAGE) % PER_PAGE))
        game.sfx('move')
        return
      }
      if (typeof target === 'number') {
        d.reset(offset + target)
        game.sfx('move')
        return
      }
      d.tick()
    }
    // the ◀ ▶ margins turn the page; anywhere else only what is printed takes a tap
    const side = tap && tap.y >= 26 && tap.y < 244 ? (tap.x < 56 ? -1 : tap.x >= W - 56 ? 1 : 0) : 0
    if ((inp.pressed.left || side < 0) && this.page > 0) return turn(-1)
    if (side > 0 && !last) return turn(1)
    // OK walks the pages and leaves on the last basics page (GOT IT); RIGHT goes on to the extras
    const done = this.page === BASICS - 1 || last
    const next = inp.pressed.ok || inp.pressed.a
    if (next && !done && !inp.pressed.back) return turn(1)
    if (inp.pressed.back || next) {
      game.save.seenHelp = true
      game.persist()
      game.sfx('select')
      if (this.next) this.next()
      else flow.title(game, { menu: true })
    }
  }
  draw(game) {
    if (this.counter?.practising) return showCounter(this.counter, game)
    if (this.batting?.practising) return showBatting(this.batting, game)
    if (this.wantsPad()) return showPractice(this.drill, game)
    g.rect(0, 0, W, H, '#0a0618')
    g.plate('ballpark', 0, 0, 0.18)
    title(HELP_TITLE[this.id])
    const extra = this.page >= BASICS
    g.text(extra ? 'EXTRA' : this.page + 1 + '/' + BASICS, W - 16, 12, {
      f: 'm',
      c: extra ? C.cyan : C.dim,
      align: 'right',
    })
    const b = (k) => btn(game, k)
    if (this.id === 'basics') this.basics(b)
    else if (this.id === 'timing') this.timing(b)
    else if (this.id === 'sluggers') this.sluggers(b)
    else if (this.onLesson()) showDrill(this.lesson(), b, game.touchMode)
    else if (this.id === 'bosses') this.bosses(b, game.touchMode)
    else this.ball(b, game.touchMode)
    // BACK leaves from any page
    hints(game, [
      ['ok', this.page === BASICS - 1 || this.page === HELP.length - 1 ? 'GOT IT' : 'NEXT'],
      ['back', 'BACK'],
    ])
    if (!this.onLesson() && Math.floor(this.t * 2) % 2) {
      // in the 14px margin, clear of the row and column borders
      const o = { f: 'm', c: C.gold, align: 'center' }
      if (this.page < HELP.length - 1) g.text('▶', W - 7, 128, o)
      if (this.page > 0) g.text('◀', 7, 128, o)
    }
    if (this.page === BASICS - 1) {
      const s = '▶  COMBOS · BOSSES · THE BALL'
      const w = g.measure(s, 's')
      g.text(s, W - 24, 238, { f: 's', c: C.cyan, align: 'right' })
      tapLabel(game, 'right', W - 24 - w, 238, w, 10)
    }
  }
  basics(b) {
    const hit = b('a')
    helpRows(
      [
        [hit + ' ' + hit + ' ' + hit, 'COMBO', '끝타에 날린다'],
        ['↑ + ' + hit, 'LAUNCH', '띄우고 ' + hit + ' ' + hit],
        ['↓ + ' + hit, 'SWEEP', '넘어뜨린다'],
        ['→ →', 'RUN', '달리며 ' + hit],
        [b('b'), 'JUMP', '공중에서 ' + hit],
        [b('c'), 'DODGE', '맞기 직전이 JUST'],
        [b('d'), 'SPECIAL', 'SP -1  ·  SP 3부터 -2'],
        ['→ INTO FOE', 'GRAB', hit + ' · 방향+' + hit],
        [hit + ' ON ITEM', 'PICK UP', '적이 멀 때'],
        ['↑↓ + ' + hit, 'THROW', '든 물건'],
        [b('pause'), 'PAUSE', '길 · 장비'],
      ],
      32,
      18
    )
  }
  timing(b) {
    const hit = b('a')
    helpRows(
      [
        ['HOLD ' + hit, 'CHARGE'],
        ['WHITE FLASH', 'LET GO', 'SWEET SPOT'],
        [b('c') + ' AS IT HITS', 'JUST DODGE', '빈틈이 열린다'],
        [hit + ' AS IT REACHES YOU', 'JUST HIT', '탄을 돌려보낸다'],
        ['STAND STILL, ' + hit + ' ON ★', 'COUNTER', '움직이면 ☆'],
        ['RED RIM', 'DODGE', '못 친다', true],
        ['RED FLOOR', 'MOVE', '공격 예고', true],
        ['AMBER HP', 'HIT BACK', '6초 안에'],
        ['GLOWING FOE', 'HIT IT', '꺼지기 전에'],
        ['BOSS LAUGHS', 'HIT BACK', '가드가 풀린다'],
      ],
      32,
      18
    )
    g.text('흰빛은 지금 · 빨강은 피하기', W / 2, 218, { f: 'm', c: C.dim, align: 'center' })
  }
  bosses(b, touch) {
    helpRows(
      [
        ['BREAK FULL', 'DOWN', '잡기 · CHARGE'],
        ['BIG MOVE', 'JUST DODGE', '빈틈이 열린다'],
        ['WARNING', 'WATCH', '큰 기술 예고'],
        ['CHARGE × 3', 'CAUGHT', '다른 공격을 섞기'],
      ],
      31,
      16
    )
    // the boss on the picker, at the size of his splash, with the move he opens on and its answer
    const boss = ENEMIES[STAGES[this.rival].boss]
    const [, move, reply] = PLAYS[STAGES[this.rival].boss]
    g.rect(57, 98, 100, 100, C.ink)
    g.image(boss.face, 59, 100)
    g.box(58, 99, 98, 98, C.red)
    g.text(boss.en, 172, 101, { f: 'l', s: 2, c: C.cream, ol: C.ink })
    g.text(boss.title, 173, 136, { f: 'm', c: C.gold })
    g.rect(172, 154, 257, 1, C.line)
    g.text('FIRST MOVE', 173, 160, { f: 's', c: C.dim })
    g.text(move, 173, 172, { f: 'l', c: C.red, ol: C.ink })
    g.text(reply, 185 + g.measure(move, 'l'), 175, { f: 'm', c: C.cream })
    counterList({ name: boss.name, index: this.rival }, b, touch)
  }
  ball(b, touch) {
    const hit = b('a')
    panel(15, 31, 450, 46)
    spiritBall(42, 54, 'fire', true, 2)
    g.text('도깨비공', 72, 37, { f: 'l', c: C.gold })
    g.rect(367, 35, 91, 22, '#49331e')
    g.box(367, 35, 91, 22, C.gold)
    g.text((touch ? '' : b('d') + '  ') + 'PRACTICE', 412, 40, { f: 'm', c: C.gold, align: 'center' })
    g.text('◆ 위에서 금빛에 ' + hit + '  ·  흰 고리면 JUST HIT', 72, 57, { f: 'm', c: C.cyan })
    g.text('FILL', 92, 86, { f: 's', c: C.dim })
    g.text('POWER', 185, 86, { f: 's', c: C.dim })
    SEAM_IDS.forEach((id, i) => {
      const d = SEAMS[id],
        y = 100 + 19 * i
      if (!(i % 2)) g.rect(16, y - 3, 448, 18, '#1b1234')
      spiritBall(27, y + 5, id)
      g.text(SCHOOLS[id].en, 42, y, { f: 'm', c: SCHOOLS[id].color })
      g.text(d.move, 92, y, { f: 'm', c: C.cream })
      g.text(d.play, 185, y, { f: 'm', c: C.cream })
    })
    panel(15, 200, 450, 36)
    g.text('↑ CROWN', 28, 204, { f: 'm', c: C.gold })
    g.text('6초 안에 CROWN을 치면 한 단계 더 · THIEF가 노린다', 111, 204, { f: 'm', c: C.cream })
    g.text('↓ REST', 28, 220, { f: 'm', c: C.green })
    g.text('한 단계 · HP 회복', 111, 220, { f: 'm', c: C.cream })
  }
  sluggers(b) {
    const hit = b('a'),
      sp = b('d')
    const players = [
      ['danbi', '모으는 동안 버틴다'],
      ['taejin', '공중에서 ' + hit + ' ' + hit + ' · 연속 DODGE'],
      ['sori', '금빛에 ' + hit + ' · 옆줄까지 울린다'],
      ['gangsoe', '앞+' + hit + ' 잡고 ↓+' + hit + ' 메치기'],
    ]
    players.forEach(([id, signature], i) => {
      const ch = CHARACTERS[id],
        y = 31 + i * 50
      panel(15, y, 450, 47, { line: '#403657' })
      g.rect(15, y, 3, 47, ch.tint)
      g.image(ch.face + '_hud', 24, y + 10)
      g.text(ch.name, 58, y + 8, { f: 'm', c: ch.tint })
      g.text(ch.role, 58, y + 26, { f: 's', c: C.cream })
      g.text(signature, 112, y + 8, { f: 'm', c: C.cream })
      g.text(sp + '  ' + ch.spellName, 112, y + 27, { f: 's', c: C.cyan })
      g.text('SP -2  ' + ch.greatName, 230, y + 27, { f: 's', c: C.gold })
    })
  }
}
