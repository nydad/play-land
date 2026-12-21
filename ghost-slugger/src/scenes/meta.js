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
import { Menu, panel, para, hints, btn, title, HI_TITLE, RANKS, hiStage, hiChar, C } from '../view/ui.js'
import { UPGRADES, canBuy } from '../data/upgrades.js'
import { defaults, register } from '../save.js'
import { FEATS, earnedIds, bestTitle, unlockName, scoutNext } from '../data/feats.js'
import { PALETTES, paletteOf, colorCost } from '../data/palettes.js'
import { CHARACTERS } from '../data/characters.js'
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
        return '◀ ' + sw.en + ' ▶  ' + (s.colors[id + '.' + sw.id] ? 'OWNED' : colorCost(s.colors) + ' MERIT')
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
        .concat([{ label: 'BACK', action: () => flow.title(game, { menu: true }) }]),
      { back: () => flow.title(game, { menu: true }) }
    )
  }
  swap(id) {
    return PALETTES[id].swaps[this.pick[id]]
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
    this.menu.draw(36, 57, { f: 'm', lh: 12, w: 238 })
    const it = UPGRADES[this.menu.i]
    const paint = this.menu.items[this.menu.i]?.paint
    panel(292, 50, 158, 182, { title: it ? it.en : paint ? 'COLOR' : '' })
    if (paint) {
      const sw = this.swap(paint)
      const have = !!s.colors[paint + '.' + sw.id]
      g.text(sw.en, 302, 60, { f: 'l', c: C.cream })
      g.text(have ? 'OWNED' : colorCost(s.colors) + ' MERIT', 302, 78, { f: 'm', c: have ? C.cyan : C.gold })
      // the idle frame in that colour, feet on the panel's lower edge
      g.ellipse(371, 206, 26, 3, '#0a0618')
      g.sprHue(CHARACTERS[paint].sheet + ':0', 371, 206, paletteOf(paint, sw.id))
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
        ? '2P 색은 모습만 바꾼다. SELECT에서 ' + btn(game, 'd') + '로 고른다.'
        : 'MERIT은 판마다 쌓인다. DAILY RUN에선 강화가 꺼진다.'
    g.text(foot, W / 2, 238, { f: 's', c: gate ? C.red : C.dim, align: 'center' })
    hints(game, [
      ['ok', 'BUY'],
      ['back', 'BACK'],
    ])
  }
}

// A level waiting for GATE n: n opens on a clear of GATE n-1 with two CONTINUEs at most, none
// from GATE 8 (flow.js). 을/를 as the number is read (일, 이, 삼...).
const objOf = (n) => ([2, 4, 5, 9].includes(n % 10) ? '를' : '을')
const gateHow = (n) =>
  `GATE ${n - 1}${objOf(n - 1)} ${n - 1 >= 8 ? 'CONTINUE 없이' : 'CONTINUE 2번 안에'} 깨면 열린다.`

// RECORDS: three pages. HI-SCORE (with the title each entry earned), FEATS (the checklist and what
// each one opens), STATS. LEFT/RIGHT turns; touch taps the arrows.
const PAGES = [HI_TITLE, 'FEATS', 'STATS', '도깨비공']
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
    const pt = inp.pointer
    if (pt && pt.y < 46) return turn(pt.x < W / 2 ? -1 : 1)
    if (inp.pressed.ok || inp.pressed.a) return turn(1)
    if (inp.pressed.back || pt) {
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
    const labs = PAGES.map((p) => (p === 'FEATS' ? p + ' ' + got + '/' + FEATS.length : p))
    const ws = labs.map((l) => g.measure(l, 'm'))
    let x = W / 2 - (ws.reduce((a, b) => a + b, 0) + 24 * (labs.length - 1)) / 2
    labs.forEach((l, i) => {
      g.text(l, x, 32, { f: 'm', c: i === this.page ? C.gold : C.dim })
      if (i === this.page) g.rect(x, 43, ws[i], 1, C.gold)
      x += ws[i] + 24
    })
    g.text('◀', 20, 32, { f: 'm', c: C.dim })
    g.text('▶', W - 20, 32, { f: 'm', c: C.dim, align: 'right' })
    if (this.page === 0) this.hiscore(s)
    else if (this.page === 1) this.feats(s)
    else if (this.page === 2) this.stats(s)
    else this.ballBook(s.book || {})
    hints(game, [
      ['ok', 'PAGE'],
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
      g.text(f.en, x + 10, y - 1, { f: 'm', c: have ? C.cream : C.dim })
      const tag = f.unlock ? KIND[f.unlock[0]] + ' ' + unlockName(f.unlock) : 'TITLE ' + f.title
      g.text(tag, x + 214, y, {
        f: 's',
        c: scouted ? C.cyan : !have ? C.line : f.unlock ? C.cyan : C.gold,
        align: 'right',
      })
      g.text(f.kr, x + 10, y + 9, { f: 's', c: have ? C.dim : '#5a5080' })
      if (scouted) g.text('SCOUT', x + 214, y + 9, { f: 's', c: C.cyan, align: 'right' })
    })
  }
  ballBook(b) {
    panel(16, 48, W - 32, 200)
    g.text('다섯 빛깔  ·  최고 단계', 30, 58, { f: 'm', c: C.gold })
    g.text('금관 사냥  ·  지점별 첫 성공', 256, 58, { f: 'm', c: C.gold })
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
    g.text('한 판 최고', 30, 204, { f: 'm', c: C.gold })
    const best = [
      ['되치기', 'return'],
      ['정타', 'gold'],
      ['벽 반사', 'wall'],
      ['금관', 'hunt'],
    ]
    best.forEach(([name, key], i) => {
      const x = 106 + 85 * i
      g.text(name, x, 204, { f: 'm', c: C.dim })
      g.text(String(b[key] || 0), x + 70, 204, { f: 'm', align: 'right', c: C.cream })
    })
    const left = SEAM_IDS.find((id) => !(b[id] >= 3))
    const tip = left
      ? SEAMS[left].name + '  ·  같은 힘을 세 번 모아 각성시켜 보자.'
      : b.hunt === 6
        ? '다섯 빛깔과 여섯 금관을 모두 손에 넣었다!'
        : '하룻밤에 금관 여섯 개를 사냥해 보자.'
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
    const vol = (k) => ({
      left: () => {
        st[k] = Math.max(0, st[k] - 1)
        game.chip.setVolumes(st.music, st.sfx)
        game.sfx('blip')
      },
      right: () => {
        st[k] = Math.min(10, st[k] + 1)
        game.chip.setVolumes(st.music, st.sfx)
        game.sfx('blip')
      },
      value: () => '■'.repeat(st[k]) + '□'.repeat(10 - st[k]),
    })
    const tog = (k) => ({
      left: () => (st[k] = !st[k]),
      right: () => (st[k] = !st[k]),
      action: () => (st[k] = !st[k]),
      value: () => (st[k] ? 'ON' : 'OFF'),
    })
    this.menu = new Menu(
      [
        { label: 'MUSIC', ...vol('music') },
        { label: 'SFX', ...vol('sfx') },
        { label: 'CRT FILTER', ...tog('crt'), action: () => ((st.crt = !st.crt), game.applyCrt?.()) },
        { label: 'SCREEN SHAKE', ...tog('shake') },
        { label: 'DAMAGE NUMBERS', ...tog('numbers') },
        { label: 'FULLSCREEN', action: () => game.toggleFullscreen?.() },
        { label: 'CONTROLS', action: () => (this.controls = true) },
        { label: 'RESET DATA', color: C.red, action: () => (this.confirm = (this.confirm || 0) + 1) },
        { label: 'BACK', action: () => this.exit(game) },
      ],
      { back: () => this.exit(game) }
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
      if (inp.pressed.back || inp.pressed.ok || inp.pointer) this.controls = false
      return
    }
    this.menu.update(game)
    if (this.confirm >= 2) {
      const keep = game.save.settings
      game.save = register(defaults())
      game.save.settings = keep
      game.persist()
      this.confirm = 0
      this.msg = 'DATA CLEARED'
      game.sfx('break')
    }
    if (this.menu.items[this.menu.i].label !== 'RESET DATA') this.confirm = 0
  }
  draw(game) {
    g.rect(0, 0, W, H, '#0a0618')
    g.plate('nightmap', 0, 0, 0.18)
    title('OPTIONS')
    if (this.controls) return drawControls(game)
    panel(90, 40, W - 180, 186)
    this.menu.draw(100, 50, { f: 'm', lh: 19, w: W - 200 })
    if (this.confirm === 1)
      g.text('한 번 더 누르면 기록이 모두 지워진다.', W / 2, 232, { f: 'm', c: C.red, align: 'center' })
    else if (this.msg) g.text(this.msg, W / 2, 232, { f: 'm', c: C.gold, align: 'center' })
    hints(game, [
      ['ok', 'SELECT'],
      ['back', 'BACK'],
    ])
  }
}

function drawControls(game) {
  panel(30, 40, W - 60, 196, { title: 'CONTROLS' })
  const rows = [
    ['MOVE', 'ARROWS / WASD', 'STICK · D-PAD'],
    ['ATTACK', 'Z  or  J', 'X  ·  RT'],
    ['JUMP', 'X  or  K  /  SPACE', 'A'],
    ['DODGE', 'C  or  L  /  SHIFT', 'B  ·  LB'],
    ['SPECIAL', 'V  or  I', 'Y  ·  RB'],
    ['PAUSE', 'ESC  /  ENTER  /  P', 'START'],
  ]
  g.text('KEYBOARD', 180, 52, { f: 's', c: C.gold })
  g.text('GAMEPAD', 340, 52, { f: 's', c: C.gold })
  rows.forEach(([a, k, p], i) => {
    const y = 66 + i * 16
    g.text(a, 44, y, { f: 'm', c: C.cream })
    g.text(k, 180, y, { f: 'm', c: C.dim })
    g.text(p, 340, y, { f: 'm', c: C.dim })
  })
  g.text('화면을 누르면 가상 패드가 뜬다.', W / 2, 172, { f: 'm', c: C.dim, align: 'center' })
  g.text('HOLD ATTACK = CHARGE  ·  WALK INTO FOE = GRAB', W / 2, 192, { f: 's', c: C.cream, align: 'center' })
  hints(game, [['back', 'BACK']])
}

// Six pages. Combos, boss counters and batting use isolated sparring worlds.
// Left/right still turns the page and OK on the last page leaves.
const HELP_PAGES = 6
export class HowTo {
  constructor(o = {}) {
    this.next = o.next
    this.t = 0
    this.page = 0
    this.char = o.char || 'danbi'
    this.rival = o.stage ?? 0
  }
  onLesson() {
    return this.page === 1 || this.page === 2
  }
  lesson() {
    const d = (this.drill ??= new Drill(this.char))
    const offset = (this.page - 1) * PER_PAGE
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
      // back button may leave this exercise, even inside a paused run.
      if (
        inp.pressed.pause ||
        (inp.pressed.back && !inp.pressed.b && !inp.pressed.c) ||
        (inp.pointer && inp.pointer.y < 37 && inp.pointer.x >= 366)
      ) {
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
      this.page = Math.max(0, Math.min(HELP_PAGES - 1, this.page + d))
      this.t = 0.3
      game.sfx('move')
    }
    const last = this.page === HELP_PAGES - 1
    const tap = inp.pointer
    if (this.page === 3) {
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
        offset = (this.page - 1) * PER_PAGE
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
    const prev = inp.pressed.left || (inp.pointer && inp.pointer.x < 56)
    if (prev && this.page > 0) return turn(-1)
    const next = inp.pressed.ok || inp.pressed.a || inp.pointer
    if (next && !last && !inp.pressed.back) return turn(1)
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
    title('HOW TO PLAY')
    g.text(this.page + 1 + '/' + HELP_PAGES, W - 16, 12, { f: 'm', c: C.dim, align: 'right' })
    const b = (k) => btn(game, k)
    const last = this.page === HELP_PAGES - 1
    if (this.page === 0) this.basics(b)
    else if (this.onLesson()) showDrill(this.lesson(), b, game.touchMode)
    else if (this.page === 3) this.floor(b, game.touchMode)
    else if (this.page === 4) this.sluggers(b)
    else this.ball(b, game.touchMode)
    // BACK leaves from any page
    hints(game, [
      ['ok', last ? 'GOT IT' : 'NEXT'],
      ['back', 'BACK'],
    ])
    if (!this.onLesson() && Math.floor(this.t * 2) % 2) {
      // in the 14px margin, clear of the row and column borders
      const o = { f: 'm', c: C.gold, align: 'center' }
      if (!last) g.text('▶', W - 7, 128, o)
      if (this.page > 0) g.text('◀', 7, 128, o)
    }
  }
  basics(b) {
    const hit = b('a')
    const rows = [
      [hit + ' 연타', 'COMBO', '세 번째 타격으로 적을 날려 뒷줄까지 친다. 태진은 네 번째.'],
      ['↑ + ' + hit, 'LAUNCH', '한 대 맞힌 뒤 올려친다. 뜨면 ' + hit + ' 두 번으로 추격과 내려찍기.'],
      ['↓ + ' + hit, 'SWEEP', '맞힌 뒤 아래로 돌려치면 등 뒤까지 쓸어 넘어뜨린다.'],
      ['HOLD ' + hit, 'CHARGE', '누르다 흰빛에 떼면 정타. 보랏빛까지 모아 떼면 SP 1칸을 쓴다.'],
      ['→ →', 'RUN', '달리며 ' + hit + ' 돌진. 적을 날려 뒷줄에 맞히면 →+' + hit + '로 강화 돌진.'],
      [b('c'), 'DODGE', '첫 타 뒤 ↓+' + b('c') + ' 후 ' + hit + ' 옆으로 꺾기. 맞기 직전 피하면 치명타.'],
      [hit + ' ▶ 탄', 'RETURN', '탄이 닿기 직전에 쳐서 돌려보낸다. 흰 테두리는 피한다.'],
      [b('d'), 'SPECIAL', '최대 5칸. 3칸부터 2칸을 써서 강화. 1칸 미만은 8 HP로 탈출.'],
      [b('b'), 'JUMP', '충격파를 넘는다. 공중 ' + hit + ' 내려찍기. 누워 있는 적 곁에서 ' + hit + ' 추가타.'],
      [
        '→ 적',
        'GRAB',
        '붙어서 밀면 잡는다. ' + hit + ' 무릎, 방향+' + hit + ' 던지기, ' + b('b') + ' 메치기.',
      ],
    ]
    rows.forEach(([k, name, d], i) => {
      const y = 30 + i * 20
      panel(14, y, W - 28, 19)
      g.text(k, 22, y + 5, { f: 'm', c: C.cyan })
      g.text(name, 96, y + 5, { f: 'm', c: C.gold })
      g.text(d, 184, y + 6, { f: 's', c: C.cream })
    })
    g.text('빨간 테두리는 공격 예고. 보스의 큰 기술을 피하고 빈틈을 노린다.', W / 2, 236, {
      f: 's',
      c: C.red,
      align: 'center',
    })
  }
  floor(b, touch) {
    const rows = [
      [b('a'), 'PICK UP', '음식은 다가가면 먹는다. 무기는 적이나 날아오는 탄이 멀 때 줍는다.'],
      ['↑↓ + ' + b('a'), 'THROW', '들고 있는 물건을 먼저 쓴다. 공과 연탄은 쳐 날리고 맨홀은 굴린다.'],
      ['BREAK', 'DOWN', '보스의 노란 게이지를 채우거나 큰 기술을 받아친다. 쓰러지면 잡기나 강타.'],
      ['HP', 'COUNTER', '노란 체력은 6초 안에 반격, 던지기, 정확한 회피로 되찾는다.'],
      ['SEAL', 'CHARM', '부적 둘 중 가까운 쪽을 자동 장착. 엽전 120개로 회복. GATE 2부터 150개.'],
      ['↑↓', 'LINE UP', '모아 치거나 던질 때 ↑↓로 조준. 말뚝과 열린 문을 맞히면 길이 열린다.'],
      ['LAST PITCH', 'SWING', b('a') + '를 누르고 있다가 공이 배트에 닿을 때 뗀다.'],
      [
        b('pause'),
        'PAUSE',
        touch
          ? 'II를 누르면 길의 꺾임과 현재 위치, 장비를 볼 수 있다.'
          : '현재 위치와 장비를 본다. ENTER, P, 패드 START로도 멈춘다.',
      ],
    ]
    rows.forEach(([k, name, d], i) => {
      const y = 32 + i * 20
      panel(14, y, W - 28, 19)
      g.text(k, 22, y + 4, { f: 'm', c: C.cyan })
      g.text(name, 94, y + 4, { f: 'm', c: C.gold })
      g.text(d, 158, y + 5, { f: 's', c: C.cream })
    })
    g.text(
      '연속 5타부터 추가 점수. 맞으면 잃는다.   우두역사에게 잡히면 ' + b('b') + '로 탈출.',
      W / 2,
      195,
      { f: 's', c: C.cyan, align: 'center' }
    )
    const boss = ENEMIES[STAGES[this.rival].boss]
    counterList({ face: boss.face, name: boss.name, index: this.rival }, b, touch)
  }
  ball(b, touch) {
    const hit = b('a')
    panel(15, 31, 450, 65)
    spiritBall(42, 62, 'fire', true, 2)
    g.text('도깨비공', 72, 39, { f: 'l', c: C.gold })
    g.text('끝타와 연계로 여섯 칸을 채워 발사', 143, 41, { f: 'm', c: C.cream })
    g.rect(367, 35, 91, 22, '#49331e')
    g.box(367, 35, 91, 22, C.gold)
    g.text((touch ? '' : b('d') + '  ') + '직접 연습', 412, 40, { f: 'm', c: C.gold, align: 'center' })
    g.text('마름모로 이동. 공이 금빛일 때 ' + hit + '  ·  ↑↓로 옆줄을 노린다.', 72, 60, { f: 'm', c: C.cyan })
    g.text('흰 고리에 맞추면 정타. 같은 계열 부적이 있으면 벽에서 한 번 튕긴다.', 72, 79, {
      f: 's',
      c: C.cream,
    })
    g.text('첫 공', 28, 104, { f: 's', c: C.dim })
    g.text('3칸 채우기', 92, 104, { f: 's', c: C.dim })
    g.text('효과  ·  같은 힘을 세 번 모으면 각성', 185, 104, { f: 's', c: C.dim })
    SEAM_IDS.forEach((id, i) => {
      const d = SEAMS[id],
        y = 118 + 17 * i
      if (!(i % 2)) g.rect(16, y - 2, 448, 16, '#1b1234')
      spiritBall(27, y + 5, id)
      g.text(d.name, 42, y, { f: 'm', c: d.color })
      g.text(d.move, 92, y, { f: 'm', c: C.cream })
      g.text(d.play, 185, y, { f: 'm', c: C.cream })
    })
    panel(15, 207, 450, 36)
    g.text('↑ 금관 사냥', 28, 211, { f: 'm', c: C.gold })
    g.text('6초 안에 격파·공·엽전 적중 시 한 단계 더. 야광귀도 온다.', 111, 211, { f: 'm', c: C.cream })
    g.text('↓ 쉼터', 28, 227, { f: 'm', c: C.green })
    g.text('한 단계를 얻고 체력을 회복. 체력이 꽉 찼으면 기력을 채운다.', 111, 227, { f: 'm', c: C.cream })
  }
  sluggers(b) {
    const hit = b('a'),
      sp = b('d'),
      roll = b('c')
    const players = [
      [
        'danbi',
        '모으는 동안 버틴다. 잡고 앞+' + hit + '로 돌려 던진다.',
        '혜성구로 탄을 되친다.',
        '백호 두 마리가 양쪽에서 달려든다.',
        '회전 던지기',
      ],
      [
        'taejin',
        '공중 ' + hit + ' 두 번으로 띄우고 찍는다. ' + roll + ' 연속 회피.',
        '분신 둘이 적을 모아 친다.',
        '세 번 돌진한 뒤 십자로 벤다.',
        '뜬공 홈런',
      ],
      [
        'sori',
        '한 대 맞히고 금빛이 돌 때 ' + hit + '. 옆줄까지 울린다.',
        '댕기로 적을 끌어당긴다.',
        '대강강술래로 모은 적을 날린다.',
        '연날리기',
      ],
      [
        'gangsoe',
        '첫 타 뒤 앞+' + hit + '로 잡고 ↓+' + hit + '로 뒤에 메친다.',
        '어깨로 밀어붙인다.',
        '발구름의 여진이 두 번 더 퍼진다.',
        '천하장사',
      ],
    ]
    players.forEach(([id, signature, charge, spell, grab], i) => {
      const ch = CHARACTERS[id],
        y = 31 + i * 50
      panel(15, y, 450, 47, { line: '#403657' })
      g.rect(15, y, 3, 47, ch.tint)
      g.image(ch.face + '_hud', 24, y + 10)
      g.text(ch.name, 58, y + 8, { f: 'm', c: ch.tint })
      g.text(ch.role, 58, y + 26, { f: 's', c: C.cream })
      g.text(signature, 97, y + 4, { f: 'm', c: C.cream })
      g.text('보랏빛', 97, y + 21, { f: 's', c: '#dfb2ff' })
      g.text(charge, 134, y + 21, { f: 's', c: C.cream })
      g.text('잡고 ' + sp + '  ' + grab, 453, y + 21, { f: 's', align: 'right', c: ch.tint })
      g.text('SP ×2', 97, y + 34, { f: 's', c: C.gold })
      g.text(spell, 134, y + 34, { f: 's', c: C.cream })
    })
    g.text('목숨을 모두 쓰면 CONTINUE에서 다른 타자를 고를 수 있다.', W / 2, 235, {
      f: 's',
      c: C.gold,
      align: 'center',
    })
  }
}
