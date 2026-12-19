// Attract loop (title, hi-scores, demo play) and the main menu.
import * as g from '../core/gfx.js'
import { W, H, pad, Rng } from '../core/util.js'
import { Menu, panel, hints, C } from '../view/ui.js'
import { Run } from '../sim/run.js'
import { Bot } from '../sim/bot.js'
import { Fight } from './fight.js'
import { Select } from './select.js'
import { Dojo, Records, HowTo } from './meta.js'
import * as flow from './flow.js'
import { loadRun } from '../save.js'
import { CHARACTERS } from '../data/characters.js'

const SLAM_AT = 0.35 // seconds into the title beat when the logo lands
const CYCLE = [
  ['title', 14],
  ['scores', 9],
  ['demo', 26],
]

export class Title {
  constructor(o = {}) {
    this.mode = o.menu ? 'menu' : 'attract'
    this.phase = 0
    this.pt = 0
    this.t = 0
    this.demo = null
  }
  enter(game) {
    game.music('title')
    this.buildMenu(game)
  }
  buildMenu(game) {
    const s = game.save
    const saved = loadRun()
    const r = saved?.run
    this.menu = new Menu([
      {
        label: 'RESUME RUN',
        hidden: !saved,
        color: C.gold,
        sub: r
          ? `STAGE ${r.stage + 1} · ${CHARACTERS[r.char]?.en || ''} · SCORE ${pad(r.score, 8)}${r.daily ? ' · DAILY' : ''}`
          : '',
        action: () => flow.resumeRun(game),
      },
      {
        label: 'GAME START',
        sub: saved ? '새로 시작하면 진행 중인 판은 사라진다.' : '6 STAGES. 1 BAT. TILL DAWN.',
        action: () => game.go(new Select()),
      },
      {
        label: 'DAILY RUN',
        sub: '오늘의 시드. 모두 같은 밤, 같은 부적.',
        action: () => game.go(new Select({ daily: true })),
      },
      {
        label: 'DOJO',
        sub: 'SOUL로 영구 강화. 지금 ' + s.soul + ' SOUL.',
        action: () => game.go(new Dojo()),
      },
      { label: 'RECORDS', sub: '최고 기록과 통계.', action: () => game.go(new Records()) },
      { label: 'HOW TO PLAY', sub: '조작과 핵심 기술.', action: () => game.go(new HowTo()) },
      { label: 'OPTIONS', sub: '소리, 화면, 조작.', action: () => flow.options(game, this) },
    ])
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    if (this.mode === 'attract') {
      this.pt += 1 / 60
      if (this.pt > CYCLE[this.phase][1] || (this.demo && this.demo.done && this.pt > 4)) this.nextPhase(game)
      if (this.demo) this.demo.update(game)
      if (inp.any) {
        this.mode = 'menu'
        this.demo = null
        this.idle = 0
        game.sfx('ready')
        game.music('title')
      }
      return
    }
    this.idle = (this.idle || 0) + 1 / 60
    if (inp.any) this.idle = 0
    if (this.idle > 40) {
      this.mode = 'attract'
      this.phase = 0
      this.pt = 0
      this.slammed = false
      return
    }
    if (inp.pressed.back) {
      this.mode = 'attract'
      this.phase = 0
      this.pt = 0
      this.slammed = false
      game.sfx('back')
      return
    }
    this.menu.update(game)
  }
  nextPhase(game) {
    this.phase = (this.phase + 1) % CYCLE.length
    this.pt = 0
    this.slammed = false
    this.demo = null
    if (CYCLE[this.phase][0] === 'demo') {
      const rng = new Rng(Date.now() >>> 0)
      const run = new Run({
        char: rng.chance(0.5) ? 'danbi' : 'taejin',
        seed: rng.int(1, 1e9),
        stage: rng.int(0, 4),
      })
      run.charms.push({ id: rng.pick(['fire_bat', 'thunder_bat', 'soul_bat']), r: 1, lv: 2 })
      run.charms.push({ id: rng.pick(['fire_swing', 'iron_swing', 'thunder_swing']), r: 1, lv: 1 })
      run.recompute()
      run.hp = run.build.maxHp
      run.lives = 9
      const node = run.map.nodes.find((n) => n.col === 2 && n.kind === 'fight') || run.map.nodes[1]
      this.demo = new Fight(run, node, { demo: true, bot: new Bot('expert', rng.int(1, 999)) })
    }
  }
  // the logo drops in on the first title beat: hidden, a fast fall from 2.6x, a hit and a flash
  logoAt(game) {
    const LW = 257,
      LH = 89,
      X = 18,
      Y = 22
    const intro = this.mode === 'attract' && CYCLE[this.phase][0] === 'title' ? this.pt : 9
    const t = intro - SLAM_AT
    if (t < -0.3) return { hidden: true, hit: 0 }
    const hit = t >= 0 ? Math.max(0, 1 - t / 0.35) : 0
    if (t >= 0 && !this.slammed) {
      this.slammed = true
      if (intro < 2) game.sfx('crack')
    }
    let sc = 1,
      ox = 0,
      oy = 0
    if (t < 0) sc = 1 + (-t / 0.3) ** 2 * 1.6
    else if (hit > 0 && game.settings.shake !== false) {
      ox = Math.round((Math.random() * 2 - 1) * 4 * hit)
      oy = Math.round((Math.random() * 2 - 1) * 3 * hit)
    }
    const bob = t > 0.6 ? Math.round(Math.sin(this.t * 1.5) * 2) : 0
    const w = Math.round(LW * sc),
      h = Math.round(LH * sc)
    // a sweep of light every few seconds once it has landed
    const since = this.mode === 'menu' ? this.t : t - 0.5
    const sw = since > 0 ? (since % 5) / 0.6 : 9
    return {
      x: X + LW / 2 - w / 2 + ox,
      y: Y + LH / 2 - h / 2 + oy + bob,
      w,
      h,
      flash: t < 0 ? 0.35 : hit,
      pre: t < 0,
      sheen: sw < 1 ? sw : null,
      hit,
      cx: X + LW / 2,
      bottom: Y + LH + bob,
      shake: [ox, oy],
    }
  }
  draw(game) {
    const mode = this.mode
    const ph = CYCLE[this.phase][0]
    if (mode === 'attract' && ph === 'demo' && this.demo) {
      this.demo.draw(game)
      g.alpha(0.5)
      g.rect(0, 0, W, 22, C.ink)
      g.alpha(1)
      g.text('DEMO PLAY', 8, 6, { f: 'm', c: C.red })
      g.image('logo_s', W - 6 - 106, 2)
      if (Math.floor(this.t * 2) % 2 === 0)
        g.text('PRESS START', W / 2, H - 40, { f: 'xl', c: C.cream, align: 'center', ol: C.ink })
      return
    }
    const L = this.logoAt(game)
    const [sx, sy] = L.shake || [0, 0]
    g.plate('poster', sx, sy)
    // darken the left so the logo and menu pop
    for (let x = 0; x < 260; x += 4) {
      g.alpha(Math.max(0, 0.55 - x / 520))
      g.rect(x, 0, 4, H, C.ink)
    }
    g.alpha(1)
    // before the hit the screen is night; the hit lights it up
    if (L.hidden || L.pre) {
      g.alpha(L.hidden ? 1 : 0.8)
      g.rect(0, 0, W, H, C.ink)
      g.alpha(1)
    }
    if (!L.hidden) g.imageFx('logo', L.x, L.y, { w: L.w, h: L.h, flash: L.flash, sheen: L.sheen })
    if (L.hit > 0.6) {
      g.alpha((L.hit - 0.6) * 1.2)
      g.rect(0, 0, W, H, '#ffffff')
      g.alpha(1)
    }
    if (L.hidden || L.pre) return
    if (mode === 'attract' && ph === 'scores') return this.drawScores(game)
    if (mode === 'attract') {
      const k = Math.min(1, Math.max(0, (this.pt - SLAM_AT - 0.4) / 0.3))
      if (k > 0) {
        g.alpha(k)
        g.text('자정, 서울에 귀문이 열렸다.', 30, 132, { f: 'm', c: C.cream, sh: C.ink })
        g.text('해 뜰 때까지, 배트 한 자루로.', 30, 146, { f: 'm', c: C.cream, sh: C.ink })
        g.alpha(1)
      }
      if (this.pt > SLAM_AT + 0.8 && Math.floor(this.t * 2) % 2 === 0)
        g.text('PRESS START', L.cx, 190, { f: 'xl', c: C.gold, align: 'center', ol: C.ink })
      g.text('HI ' + pad(game.save.hi[0]?.score || 0, 8), 30, 228, { f: 'm', c: C.red, sh: C.ink })
    } else {
      const rows = this.menu.items.filter((it) => !it.hidden).length
      this.menu.draw(28, rows > 6 ? 122 : 128, {
        f: 'l',
        lh: rows > 6 ? 15 : 17,
        w: 200,
        subX: 30,
        subY: 238,
        subW: 260,
      })
      g.text('HI ' + pad(game.save.hi[0]?.score || 0, 8), W - 6, 6, {
        f: 's',
        c: C.red,
        align: 'right',
        sh: C.ink,
      })
    }
    g.text('CREDIT  FREE PLAY', W - 6, H - 11, { f: 's', c: C.cream, align: 'right', sh: C.ink })
    if (mode === 'attract') g.text('© 2026 PLAY LAND', 6, H - 11, { f: 's', c: C.dim })
  }
  drawScores(game) {
    panel(24, 126, 250, 132, { title: 'BEST SLUGGERS' })
    const hi = game.save.hi
    hi.slice(0, 8).forEach((h, i) => {
      const y = 136 + i * 14
      const c = i === 0 ? C.gold : i < 3 ? C.cream : C.dim
      g.text(['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'][i], 34, y, { f: 'm', c })
      g.text(h.name, 72, y, { f: 'm', c })
      g.text(pad(h.score, 8), 108, y, { f: 'm', c })
      g.text(h.stage >= 7 ? 'ALL' : 'ST' + h.stage, 188, y, { f: 'm', c })
      if (h.cc) g.text('1CC', 222, y, { f: 's', c: C.gold })
    })
  }
}
