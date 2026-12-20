// Dojo upgrades, records, options and the how-to page.
import { Drill, EXAMPLES } from '../sim/drill.js'
import { showDrill, showPractice } from '../view/drill.js'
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
      hidden: id === 'taejin' && !s.unlocked.taejin,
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
    // 12 rows: nine upgrades, a colour row per slugger and BACK; at 14 BACK clears the border
    this.menu.draw(36, 58, { f: 'm', lh: 14, w: 238 })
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
      g.sprHue(paint === 'taejin' ? 'jin:0' : 'hero:0', 371, 206, paletteOf(paint, sw.id))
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
const PAGES = [HI_TITLE, 'FEATS', 'STATS']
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
    else this.stats(s)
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

// Four pages. The second replay doubles as an optional batting practice.
// Left/right still turns the page and OK on the last page leaves.
const HELP_PAGES = 4
export class HowTo {
  constructor(o = {}) {
    this.next = o.next
    this.t = 0
    this.page = 0
    this.char = o.char || 'danbi'
  }
  wantsPad() {
    return !!this.drill?.practising
  }
  enter(game) {
    game.music('calm')
  }
  update(game) {
    this.t += 1 / 60
    const inp = game.input
    if (this.wantsPad()) {
      const d = this.drill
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
    if (inp.pressed.right && !last) return turn(1)
    if (this.page === 1) {
      const d = (this.drill ??= new Drill(this.char))
      const i = inp.pointer
      if (inp.pressed.d || (i && i.x >= 245 && i.x < 432 && i.y >= 42 && i.y < 222)) {
        d.start(true)
        game.sfx('select')
        return
      }
      if (inp.pressed.up || inp.pressed.down) {
        d.reset((d.index + (inp.pressed.up ? -1 : 1) + EXAMPLES.length) % EXAMPLES.length)
        game.sfx('move')
        return
      }
      if (i && i.x >= 56 && i.x < 234 && i.y >= 43 && i.y < 43 + EXAMPLES.length * 30) {
        d.reset(Math.floor((i.y - 43) / 30))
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
    if (this.wantsPad()) return showPractice(this.drill, game)
    g.rect(0, 0, W, H, '#0a0618')
    g.plate('ballpark', 0, 0, 0.18)
    title('HOW TO PLAY')
    g.text(this.page + 1 + '/' + HELP_PAGES, W - 16, 12, { f: 'm', c: C.dim, align: 'right' })
    const b = (k) => btn(game, k)
    const last = this.page === HELP_PAGES - 1
    // TAEJIN stays a '?' here until SELECT shows him
    const jin = !!game.save.unlocked.taejin
    if (this.page === 0) this.basics(b, jin)
    else if (this.page === 1) showDrill((this.drill ??= new Drill(this.char)), b, game.touchMode)
    else if (this.page === 2) this.floor(b, game.touchMode)
    else this.sluggers(b, jin)
    // BACK leaves from any page
    hints(game, [
      ['ok', last ? 'GOT IT' : 'NEXT'],
      ['back', 'BACK'],
    ])
    if (Math.floor(this.t * 2) % 2) {
      // in the 14px margin, clear of the row and column borders
      const o = { f: 'm', c: C.gold, align: 'center' }
      if (!last) g.text('▶', W - 7, 128, o)
      if (this.page > 0) g.text('◀', 7, 128, o)
    }
  }
  basics(b, jin) {
    const hit = b('a')
    const rows = [
      [hit + ' 연타', 'COMBO', '마지막에 적을 날려 뒷줄까지 친다. 단비는 3타.' + (jin ? ' 태진은 4타.' : '')],
      ['↑ + ' + hit, 'LAUNCH', '한 대 맞힌 뒤 올려친다. 뜨면 ' + hit + ' 두 번으로 추격과 내려찍기.'],
      ['↓ + ' + hit, 'SWEEP', '맞힌 뒤 아래로 돌려치면 등 뒤까지 쓸어 넘어뜨린다.'],
      ['HOLD ' + hit, 'CHARGE', '누르다 흰빛에 떼면 정타. 보랏빛까지 모아 떼면 SP 1칸을 쓴다.'],
      ['→ →', 'RUN', '두 번 눌러 달린다. 달리며 ' + hit + ' 돌진, ' + b('b') + ' 멀리뛰기.'],
      [b('c'), 'DODGE', '맞기 직전에 피하면 다음 타격은 치명타. 피하며 ' + hit + ' 올려치기.'],
      [hit + ' ▶ 탄', 'RETURN', '탄이 닿기 직전에 쳐서 돌려보낸다. 흰 테두리는 피한다.'],
      [b('d'), 'SPECIAL', 'SP 1칸. 잡고 쓰면 필살 던지기. 기력이 없으면 8 HP로 탈출.'],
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
      ['SEAL', 'CHARM', '부적은 닿으면 장착한다. 엽전 120개로 체력을 자동 회복한다. GATE 2부터 150개.'],
      ['HAETAE', 'RIDE', '해태에 탄 적을 띄우면 올라탈 수 있다. 돌진과 착지로 적을 친다.'],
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
      const y = 32 + i * 25
      panel(14, y, W - 28, 23)
      g.text(k, 22, y + 7, { f: 'm', c: C.cyan })
      g.text(name, 94, y + 7, { f: 'm', c: C.gold })
      g.text(d, 158, y + 8, { f: 's', c: C.cream })
    })
    g.text(
      '연속 5타부터 추가 점수. 맞으면 잃는다.   우두역사에게 잡히면 ' + b('b') + '로 탈출.',
      W / 2,
      236,
      { f: 's', c: C.cyan, align: 'center' }
    )
  }
  sluggers(b, jin) {
    // what each slugger does differently
    const cols = [
      [
        'DANBI',
        C.red,
        [
          ['SLIDE', '달리며 ' + b('a') + '. 낮게 파고들어 두 번 친다.'],
          ['혜성구', '보랏빛에 떼면 앞줄을 뚫고 탄까지 되받아친다.'],
          ['GIANT SWING', '잡고 앞+' + b('a') + '. 두 바퀴 돌려 주위를 쓸고 던진다.'],
          ['ARMOR', '모을 때 약한 공격은 피해 절반. 흰빛에 맞추면 막는다.'],
          ['백호 · TIGER SWING', 'SPECIAL은 백호. 잡고 ' + b('d') + '면 세 바퀴 돌려 던진다.'],
        ],
      ],
      [
        'TAEJIN',
        C.cyan,
        [
          ['분신타', '보랏빛에 떼면 두 분신이 적을 모아 날린다.'],
          ['AIR × 2', '공중 ' + b('a') + '는 올려치기, 한 번 더 누르면 내려찍기.'],
          ['FLYING KNEE', '달리며 ' + b('a') + '. 줄을 뚫고 마지막 적을 띄운다.'],
          ['DODGE', '맞힌 순간 DODGE로 끊고, DODGE 중에 또 DODGE.'],
          ['WISP DASH · FUNGO', 'SPECIAL은 세 번 긋는다. 잡고 ' + b('d') + '면 띄워서 HOME RUN.'],
        ],
      ],
    ]
    // every move line fits on one row at 206; the column has the page, so a move gets 36
    cols.forEach(([name, col, list], c) => {
      const x = 14 + c * 230,
        y = 34
      const id = name.toLowerCase()
      if (id === 'taejin' && !jin) {
        // SELECT's own words for the locked slot
        panel(x, y, 222, 200, { title: '?', titleColor: C.ink, line: C.line })
        g.text('LOCKED', x + 111, y + 84, { f: 'xl', c: C.dim, align: 'center' })
        g.text('첫 보스를 잡으면 열린다.', x + 111, y + 106, { f: 'm', c: C.dim, align: 'center' })
        return
      }
      panel(x, y, 222, 200, { title: name, titleColor: C.ink, line: col })
      g.text(CHARACTERS[id].style, x + 214, y + 8, { f: 'm', c: col, align: 'right' })
      list.forEach(([k, d], i) => {
        const yy = y + 12 + i * 36
        g.text(k, x + 8, yy, { f: 'm', c: C.gold })
        para(d, x + 8, yy + 13, 206, { f: 's', c: C.cream, lh: 9 })
      })
    })
  }
}
