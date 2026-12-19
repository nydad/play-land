// Dojo upgrades, records, options and the how-to page.
import * as g from '../core/gfx.js'
import { W, H, pad, commas } from '../core/util.js'
import { Menu, panel, hints, btn, title, C } from '../view/ui.js'
import { UPGRADES } from '../data/upgrades.js'
import { defaults, register } from '../save.js'
import { FEATS, earnedIds, bestTitle, unlockName } from '../data/feats.js'
import * as flow from './flow.js'

export class Dojo {
  constructor() {
    this.t = 0
  }
  enter(game) {
    game.music('calm')
    const s = game.save
    this.menu = new Menu(
      UPGRADES.map((u) => ({
        label: u.en,
        value: () => {
          const lv = s.dojo[u.id] || 0
          return lv >= u.max ? 'MAX' : u.cost[lv] + ' MERIT'
        },
        sub: '',
        action: () => this.buy(game, u),
      })).concat([{ label: 'BACK', action: () => flow.title(game, { menu: true }) }]),
      { back: () => flow.title(game, { menu: true }) }
    )
  }
  buy(game, u) {
    const s = game.save
    const lv = s.dojo[u.id] || 0
    if (lv >= u.max) return game.sfx('deny')
    if (s.soul < u.cost[lv]) {
      this.msg = '공덕이 모자라다.'
      return game.sfx('deny')
    }
    s.soul -= u.cost[lv]
    s.dojo[u.id] = lv + 1
    game.persist()
    game.sfx('power')
    this.msg = u.en + ' LV ' + (lv + 1)
  }
  update(game) {
    this.t += 1 / 60
    this.menu.update(game)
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
    this.menu.draw(36, 58, { f: 'm', lh: 18, w: 238 })
    const it = UPGRADES[this.menu.i]
    panel(292, 50, 158, 182, { title: it ? it.en : '' })
    if (it) {
      const lv = s.dojo[it.id] || 0
      g.text(it.name, 302, 60, { f: 'l', c: C.cream })
      for (let i = 0; i < it.max; i++) g.rect(302 + i * 14, 80, 10, 6, i < lv ? C.cyan : '#2a2048')
      g.para(it.desc(Math.max(1, lv + (lv < it.max ? 1 : 0))), 302, 96, 140, { f: 'm', c: C.cream })
      if (lv > 0) g.para('NOW: ' + it.desc(lv), 302, 130, 140, { f: 's', c: C.dim })
    }
    if (this.msg) g.text(this.msg, 371, 214, { f: 'm', c: C.gold, align: 'center' })
    g.text('공덕은 판마다 쌓인다. DAILY RUN에선 꺼진다.', W / 2, 238, {
      f: 's',
      c: C.dim,
      align: 'center',
    })
    hints(game, [
      ['ok', 'BUY'],
      ['back', 'BACK'],
    ])
  }
}

// RECORDS: three pages. HI-SCORE (with the title each entry earned), FEATS (the checklist and what
// each one opens), STATS. LEFT/RIGHT turns; touch taps the arrows.
const PAGES = ['HI-SCORE', 'FEATS', 'STATS']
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
  hiscore(s) {
    panel(16, 50, W - 32, 196, { title: 'HI-SCORE' })
    const tier = Object.fromEntries(FEATS.filter((f) => f.title).map((f) => [f.title, f.tier]))
    s.hi.slice(0, 10).forEach((h, i) => {
      const y = 60 + i * 18
      const c = i === 0 ? C.gold : i < 3 ? C.cream : C.dim
      g.text(String(i + 1).padStart(2, ' '), 28, y, { f: 'm', c })
      g.text(h.name, 50, y, { f: 'l', c })
      g.text(pad(h.score, 8), 96, y, { f: 'l', c })
      g.text(h.stage >= 7 ? 'ALL' : 'ST' + h.stage, 186, y + 1, { f: 'm', c })
      g.text(h.char === 'taejin' ? 'TJ' : 'DB', 218, y + 1, { f: 's', c: C.dim })
      if (h.cc) g.text('1CC', 240, y + 1, { f: 's', c: C.gold })
      if (h.gate) g.text('G' + h.gate, 268, y + 1, { f: 's', c: C.red })
      // the title the profile held when the score went in
      if (h.title) g.text(h.title, 300, y + 1, { f: 's', c: (tier[h.title] || 0) >= 5 ? C.gold : C.cyan })
    })
  }
  feats(s) {
    panel(16, 50, W - 32, 196, {})
    FEATS.forEach((f, i) => {
      const col = i < 10 ? 0 : 1
      const x = 24 + col * 224
      const y = 56 + (i % 10) * 19
      const have = !!s.feats[f.id]
      g.text(have ? '■' : '□', x, y, { f: 's', c: have ? C.gold : C.line })
      g.text(f.en, x + 10, y - 1, { f: 'm', c: have ? C.cream : C.dim })
      const tag = f.unlock ? KIND[f.unlock[0]] + ' ' + unlockName(f.unlock) : 'TITLE ' + f.title
      g.text(tag, x + 214, y, {
        f: 's',
        c: !have ? C.line : f.unlock ? C.cyan : C.gold,
        align: 'right',
      })
      g.text(f.kr, x + 10, y + 9, { f: 's', c: have ? C.dim : '#5a5080' })
    })
  }
  stats(s) {
    panel(100, 50, W - 200, 196, { title: 'STATS' })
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
    rows.forEach(([k, v], i) => {
      g.text(k, 114, 60 + i * 15, { f: 'm', c: C.dim })
      g.text(String(v), W - 114, 60 + i * 15, { f: 'm', c: C.cream, align: 'right' })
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

// Two pages: the moves everyone has, then the floor, the bounty and what each slugger does differently.
// LEFT/RIGHT turns the page; OK on the last page leaves.
export class HowTo {
  constructor(o = {}) {
    this.next = o.next
    this.t = 0
    this.page = 0
  }
  enter(game) {
    game.music('calm')
  }
  update(game) {
    this.t += 1 / 60
    const inp = game.input
    if (this.t < 0.4) return
    const turn = (d) => {
      this.page = Math.max(0, Math.min(1, this.page + d))
      this.t = 0.3
      game.sfx('move')
    }
    if (inp.pressed.right && this.page === 0) return turn(1)
    if (inp.pressed.left && this.page === 1) return turn(-1)
    const next = inp.pressed.ok || inp.pressed.a || inp.pointer
    if (next && this.page === 0 && !inp.pressed.back) return turn(1)
    if (inp.pressed.back || next) {
      game.save.seenHelp = true
      game.persist()
      game.sfx('select')
      if (this.next) this.next()
      else flow.title(game, { menu: true })
    }
  }
  draw(game) {
    g.rect(0, 0, W, H, '#0a0618')
    g.plate('ballpark', 0, 0, 0.18)
    title('HOW TO PLAY')
    g.text(this.page + 1 + '/2', W - 16, 12, { f: 'm', c: C.dim, align: 'right' })
    const b = (k) => btn(game, k)
    if (this.page === 0) this.basics(b)
    else this.more(b)
    hints(game, this.page === 0 ? [['ok', 'NEXT']] : [['ok', 'GOT IT']])
    if (Math.floor(this.t * 2) % 2)
      g.text(this.page === 0 ? '▶' : '◀', this.page === 0 ? W - 10 : 10, 128, {
        f: 'm',
        c: C.gold,
        align: 'center',
      })
  }
  basics(b) {
    const rows = [
      [b('a') + ' × 3', 'COMBO', '세 번째가 마무리 타격이다. 날린 놈으로 뒤엣놈을 친다.'],
      ['HOLD ' + b('a'), 'CHARGE', '빛날 때 떼면 SWEET SPOT. 끝까지 모으면 HOME RUN.'],
      ['→ →', 'RUN', '같은 방향을 두 번 누른다. 달리며 ' + b('a') + ' 슬라이딩, ' + b('b') + ' 멀리뛰기.'],
      [b('a') + ' ▶ DOWN', 'POUND', '쓰러진 놈 옆에서 ' + b('a') + '. 바닥째 찍는다. 한 번씩만.'],
      [b('c'), 'JUST DODGE', '맞기 직전에 피하면 시간이 느려지고 다음 타격은 CRIT.'],
      [b('c') + ' ▶ ' + b('a'), 'DODGE ATTACK', '피하는 도중에 누르면 곧바로 올려친다.'],
      [b('a') + ' ▶ SHOT', 'JUST HIT', '날아오는 탄은 배트로 되받아친다. 흰 테두리는 못 친다.'],
      [b('d'), 'SPECIAL', '기력 1칸 = 백호. 기력이 없으면 돌려치기, 맞히면 HP -8.'],
      [b('b'), 'JUMP', '땅을 타는 충격파는 넘는다. 공중 ' + b('a') + ' = 내려찍기.'],
      [
        '→ FOE',
        'GRAB',
        '붙어서 밀면 잡는다. ' + b('a') + ' 무릎, 방향+' + b('a') + ' 던지기, ' + b('b') + ' 메치기.',
      ],
    ]
    rows.forEach(([k, name, d], i) => {
      const y = 30 + i * 20
      panel(14, y, W - 28, 19)
      g.text(k, 22, y + 5, { f: 'm', c: C.cyan })
      g.text(name, 96, y + 5, { f: 'm', c: C.gold })
      g.text(d, 184, y + 6, { f: 's', c: C.cream })
    })
    g.text('빨간 테두리 = 공격 예고.  보스의 돌진을 JUST DODGE 하면 OPENING.', W / 2, 236, {
      f: 's',
      c: C.red,
      align: 'center',
    })
  }
  more(b) {
    const rows = [
      [b('a'), 'ITEM', '적도 탄도 없을 때 눌러 줍는다. 공·연탄은 쳐 날리고 맨홀은 굴린다.'],
      [b('a') + ' ▶ PROP', 'STAGE', '화덕, 오락기, 북은 배트로 친다. 바닥의 빨간 표시는 피한다.'],
      ['ELITE', 'BOUNTY', '현상범이다. POISE를 깨거나 돌진을 JUST DODGE 하면 OPENING.'],
      ['HITS 5+', 'BANK', '콤보가 끊기면 HITS 아래 점수가 들어온다. 먼저 맞으면 없다.'],
    ]
    rows.forEach(([k, name, d], i) => {
      const y = 30 + i * 18
      panel(14, y, W - 28, 17)
      g.text(k, 22, y + 5, { f: 'm', c: C.cyan })
      g.text(name, 96, y + 5, { f: 'm', c: C.gold })
      g.text(d, 152, y + 6, { f: 's', c: C.cream })
    })
    // what each slugger does differently
    const cols = [
      [
        'DANBI',
        C.red,
        [
          ['SLAM', 'POUND 대신 내려친다. 쓰러진 놈이 다시 뜬다.'],
          ['GIANT SWING', '잡고 앞+' + b('a') + '. 두 바퀴 돌려 주위를 쓸고 던진다.'],
          ['ARMOR', 'CHARGE 중엔 맞아도 안 밀린다. 연달아 맞으면 넘어진다.'],
        ],
      ],
      [
        'TAEJIN',
        C.cyan,
        [
          [b('a') + ' × 4', '세 번째는 찔러서 세우고, 네 번째가 마무리 타격이다.'],
          ['AIR × 2', '공중 ' + b('a') + '는 올려치기, 한 번 더 누르면 내려찍기.'],
          ['FLYING KNEE', '달리며 ' + b('a') + '. 줄을 뚫고 마지막 놈을 띄운다.'],
          ['DODGE', '맞힌 순간 DODGE로 끊고, DODGE 중에 또 DODGE.'],
        ],
      ],
    ]
    cols.forEach(([name, col, list], c) => {
      const x = 14 + c * 230,
        y = 108
      panel(x, y, 222, 136, { title: name, titleColor: C.ink, line: col })
      list.forEach(([k, d], i) => {
        const yy = y + 9 + i * 31
        g.text(k, x + 8, yy, { f: 'm', c: C.gold })
        g.para(d, x + 8, yy + 13, 206, { f: 's', c: C.cream, lh: 9 })
      })
    })
  }
}
