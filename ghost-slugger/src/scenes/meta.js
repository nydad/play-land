// Dojo upgrades, records, options and the how-to page.
import * as g from '../core/gfx.js'
import { W, H, pad, commas } from '../core/util.js'
import { Menu, panel, hints, btn, C } from '../view/ui.js'
import { UPGRADES } from '../data/upgrades.js'
import { defaults } from '../save.js'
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
    g.text('DOJO', W / 2, 10, { f: 'xl', c: C.cyan, align: 'center' })
    g.text(s.soul + ' MERIT', W / 2, 30, { f: 'l', c: C.cream, align: 'center' })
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

export class Records {
  enter(game) {
    game.music('calm')
  }
  update(game) {
    const inp = game.input
    if (inp.pressed.back || inp.pressed.ok || inp.pointer) {
      game.sfx('back')
      flow.title(game, { menu: true })
    }
  }
  draw(game) {
    const s = game.save
    g.rect(0, 0, W, H, '#0a0618')
    g.plate('nightmap', 0, 0, 0.2)
    g.text('RECORDS', W / 2, 8, { f: 'xl', c: C.gold, align: 'center' })
    panel(16, 34, 250, 196, { title: 'HI-SCORE' })
    s.hi.slice(0, 10).forEach((h, i) => {
      const y = 44 + i * 18
      const c = i === 0 ? C.gold : i < 3 ? C.cream : C.dim
      g.text(String(i + 1).padStart(2, ' '), 26, y, { f: 'm', c })
      g.text(h.name, 46, y, { f: 'l', c })
      g.text(pad(h.score, 8), 90, y, { f: 'l', c })
      g.text(h.stage >= 7 ? 'ALL' : 'ST' + h.stage, 176, y + 1, { f: 'm', c })
      g.text(h.char === 'taejin' ? 'TJ' : 'DB', 206, y + 1, { f: 's', c: C.dim })
      if (h.cc) g.text('1CC', 226, y + 1, { f: 's', c: C.gold })
      if (h.gate) g.text('G' + h.gate, 248, y + 1, { f: 's', c: C.red, align: 'right' })
    })
    panel(278, 34, 186, 196, { title: 'STATS' })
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
    ]
    rows.forEach(([k, v], i) => {
      g.text(k, 288, 44 + i * 16, { f: 'm', c: C.dim })
      g.text(String(v), 454, 44 + i * 16, { f: 'm', c: C.cream, align: 'right' })
    })
    hints(game, [['back', 'BACK']])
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
      game.save = defaults()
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
    g.text('OPTIONS', W / 2, 12, { f: 'xl', c: C.cream, align: 'center' })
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

// One page: the moves that make you good at this game.
export class HowTo {
  constructor(o = {}) {
    this.next = o.next
    this.t = 0
  }
  enter(game) {
    game.music('calm')
  }
  update(game) {
    this.t += 1 / 60
    const inp = game.input
    if (this.t > 0.4 && (inp.pressed.back || inp.pressed.ok || inp.pressed.a || inp.pointer)) {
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
    g.text('HOW TO PLAY', W / 2, 7, { f: 'xl', c: C.gold, align: 'center' })
    const b = (k) => btn(game, k)
    const rows = [
      [b('a') + ' × 3', 'COMBO', '세 번째가 마무리 타격. 날린 놈으로 뒤엣놈을 친다.'],
      ['HOLD ' + b('a'), 'CHARGE', '빛날 때 떼면 SWEET SPOT. 끝까지 모으면 HOME RUN.'],
      ['→ →', 'RUN', '같은 방향 두 번. 달리며 ' + b('a') + ' 슬라이딩, ' + b('b') + ' 멀리뛰기.'],
      [b('a') + ' ▶ DOWN', 'POUND', '쓰러진 놈 옆에서 ' + b('a') + '. 바닥째 찍는다. 한 번씩만.'],
      [b('c'), 'JUST DODGE', '맞기 직전에 피하면 시간이 느려지고 다음 타격이 치명타.'],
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
      const y = 28 + i * 20
      panel(14, y, W - 28, 19)
      g.text(k, 22, y + 5, { f: 'm', c: C.cyan })
      g.text(name, 96, y + 5, { f: 'm', c: C.gold })
      g.text(d, 184, y + 6, { f: 's', c: C.cream })
    })
    g.text('빨간 테두리 = 공격 예고.  보스의 돌진을 JUST DODGE 하면 빈틈이 열린다.', W / 2, 233, {
      f: 's',
      c: C.red,
      align: 'center',
    })
    hints(game, [['ok', 'GOT IT']], 252)
  }
}
