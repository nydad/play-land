// The cabinet's front: the boot gate, the attract loop (story, title slam, demo, roll call,
// HI-SCORE) and the main menu. Every beat is counted in frames in update(); draw() only paints.
import * as g from '../core/gfx.js'
import { W, H, pad, Rng, daySeed, dayDate } from '../core/util.js'
import { Menu, HI_TITLE, RANKS, hiStage, hiChar, btn, C } from '../view/ui.js'
import { Run } from '../sim/run.js'
import { Bot } from '../sim/bot.js'
import { Fight } from './fight.js'
import { Select } from './select.js'
import { Dojo, Records, HowTo } from './meta.js'
import { drawPanel, night } from './night.js'
import * as flow from './flow.js'
import { loadRun, dayOf } from '../save.js'
import { CHARACTERS, ROSTER } from '../data/characters.js'
import { ENEMIES } from '../data/enemies.js'
import { STAGES } from '../data/stages.js'

export const TAGLINE = '자정, 서울에 귀문이 열렸다. 해 뜰 때까지 친다.'
export const TAGLINE_EN = 'SWING TILL SUNRISE'
const COPYRIGHT = '© 2026 PLAY LAND'

// attract beats, in frames; a fresh cabinet starts on the title
const LEN = { story: 900, title: 600, demo: 1560, lineup: 540, scores: 480 }
const CYCLE = ['story', 'title', 'demo', 'lineup', 'scores']

const STORY = night()

// the slam, frame by frame. The gate seam opens, the doors part, the six syllables land one by
// one (each one faster as it lands), the bat whips in and cracks, the seal stamps, the tiger wakes.
const SYL = [20, 25, 30, 35, 39, 43] // each syllable falls for 4 frames from here
const BAR_IN = 48,
  BAR_SET = 56,
  IMPACT = 57,
  SEAL_IN = 72,
  TIGER = 75,
  TAG_IN = 84,
  PRESS_IN = 120,
  BOOT_HOLD = 190 // straight from the boot gate the tagline gets this long before the menu
const SHAKE = [5, -4, 3, -3, 2, -2, 1, -1, 1, 0] // x, from IMPACT + 4 (after the hit-stop)
// keyed by this.f, which update() has already stepped to 1 on the first frame
const EVENTS = {
  1: [['charge', { lvl: 0 }]],
  12: [['charge', { lvl: 2 }]],
  [SYL[0] + 4]: [['hit', { pitch: 0.8 }]],
  [SYL[1] + 4]: [['hit', { pitch: 0.9 }]],
  [SYL[2] + 4]: [['hit', { pitch: 1.0 }]],
  [SYL[3] + 4]: [['hit', { pitch: 1.04 }]],
  [SYL[4] + 4]: [['hit', { pitch: 1.08 }]],
  [SYL[5] + 4]: [['hit', { pitch: 1.1 }]],
  [BAR_IN]: [['bigswing']],
  [IMPACT]: [['crack'], ['heavy']],
  [SEAL_IN + 2]: [['hit', { pitch: 0.6 }]],
  [TIGER]: [['tiger']],
}
const LX = 12,
  LY = 16 // the logo's place on the title

// bounding box of an image's solid pixels (each slam layer is drawn scaled about its own centre)
const boxes = {}
function solidBox(name) {
  if (boxes[name]) return boxes[name]
  const im = g.img[name]
  if (!im) return null
  const c = document.createElement('canvas')
  c.width = im.width
  c.height = im.height
  const x = c.getContext('2d')
  x.drawImage(im, 0, 0)
  const d = x.getImageData(0, 0, c.width, c.height).data
  let l = c.width,
    t = c.height,
    r = -1,
    b = -1
  for (let y = 0; y < c.height; y++)
    for (let xx = 0; xx < c.width; xx++)
      if (d[(y * c.width + xx) * 4 + 3] > 0) {
        if (xx < l) l = xx
        if (xx > r) r = xx
        if (y < t) t = y
        if (y > b) b = y
      }
  return (boxes[name] = { x: l, y: t, w: r - l + 1, h: b - t + 1, cx: (l + r + 1) / 2, cy: (t + b + 1) / 2 })
}
const blink = (f, on = 40, off = 20) => f % (on + off) < on

// PRESS START looks the same wherever the cabinet asks for it: the bold heading face in gold on
// an ink edge, 40 frames on and 20 off
export function pressStart(game, x, y, f) {
  if (!blink(f)) return
  const touch = game.touchMode
  g.text(touch ? 'TAP TO START' : 'PRESS START', x, y, { f: 'xl', c: C.gold, align: 'center', ol: C.ink })
}

// the arcade top row and the footer: in the same places on every front screen
export function cabinetRows(game, o = {}) {
  const hi = game.save.hi[0]?.score || 0
  g.text('1UP', 8, 4, { f: 's', c: C.red, sh: C.ink })
  g.text(pad(game.lastScore || 0, 8), 26, 4, { f: 's', c: C.cream, sh: C.ink })
  g.text('HI ' + pad(hi, 8), W / 2, 4, { f: 's', c: C.red, align: 'center', sh: C.ink })
  if (o.copyright !== false)
    g.text(COPYRIGHT, W / 2, H - 11, { f: 's', c: C.cream, align: 'center', sh: C.ink })
  if (o.credit !== false)
    g.text('FREE PLAY', W - 8, H - 11, { f: 's', c: C.cream, align: 'right', sh: C.ink })
}

// The loading and PRESS START screen share one frame. k = loading progress, null when ready.
export function drawBoot(game, k, f = 0) {
  g.rect(0, 0, W, H, C.ink)
  const im = g.img.logo
  const lx = Math.round((W - (im?.width || 0)) / 2),
    ly = 66
  if (im) g.image('logo', lx, ly, undefined, undefined, k == null ? 1 : 0.35 + 0.65 * k)
  if (!g.img.font_s) return
  if (k != null) {
    g.rect(W / 2 - 80, 186, 160, 3, '#2a1c48')
    g.rect(W / 2 - 80, 186, Math.round(160 * k), 3, C.red)
    g.text('LOADING ' + Math.floor(k * 100) + '%', W / 2, 194, { f: 's', c: C.dim, align: 'center' })
  } else pressStart(game, W / 2, 184, f)
  g.text(COPYRIGHT, W / 2, H - 11, { f: 's', c: C.cream, align: 'center' })
}

// The gate after loading: a real key press or tap here is what lets the browser start the sound,
// so the slam that follows is heard. Then a CRT power-on, then the title.
export class Boot {
  constructor() {
    this.f = 0
    this.on = -1
  }
  update(game) {
    this.f++
    if (this.on < 0 && (game.input.any || game.gesture)) {
      this.on = 0
      game.chip.ensure()
      // the coin drops and the tube thumps on: the first sounds the cabinet makes
      game.sfx('coin')
      game.sfx('poweron')
    }
    if (this.on >= 0 && ++this.on > 10) flow.boot(game)
  }
  draw(game) {
    if (this.on < 0) return drawBoot(game, null, this.f)
    // power-on: a white line opens across the middle, then the whole tube lights
    g.rect(0, 0, W, H, C.ink)
    const t = this.on
    if (t < 5) {
      const w = Math.round((W * t) / 4)
      g.rect(W / 2 - w / 2, H / 2 - 1, w, 2, '#ffffff')
    } else {
      const h = Math.round(2 + ((H - 2) * (t - 4)) / 6)
      g.alpha(Math.max(0, 1 - (t - 4) / 7))
      g.rect(0, H / 2 - h / 2, W, h, '#ffffff')
      g.alpha(1)
    }
  }
}

export class Title {
  constructor(o = {}) {
    this.mode = o.menu ? 'menu' : 'attract'
    // straight from the boot gate: START was pressed there, so the slam lands on the menu
    this.boot = !!o.boot
    // straight from the initials: the HI-SCORE table on the row just taken, then the menu
    this.mine = o.scores ?? -1
    // a run that would not open (flow.js resumeRun)
    this.lost = !!o.lost
    this.phase = CYCLE.indexOf(this.mine >= 0 ? 'scores' : 'title')
    this.f = 0 // frame within the attract beat
    this.t = 0
    this.demo = null
    this.shake = [0, 0]
    this.typed = 0
    this.embers = []
    const r = new Rng(47)
    for (let i = 0; i < 24; i++)
      this.embers.push({
        x: r.int(0, W),
        y: r.int(0, H),
        v: r.range(0.25, 0.7),
        c: r.pick(['#ff7a3d', '#ffcf3f', '#ff4a5a']),
      })
  }
  enter(game) {
    game.music('title')
    this.buildMenu(game)
  }
  buildMenu(game) {
    const s = game.save
    const saved = loadRun(),
      daily = loadRun(true)
    // yesterday's DAILY RUN can still be finished, next to today's
    const day = daily && dayOf(daily.run),
      stale = !!daily && day !== daySeed()
    const best = s.daily[daySeed()]
    const where = ({ run: r, at }) =>
      r.arcade
        ? `STAGE ${r.stage + 1} · ${CHARACTERS[r.char]?.en || ''} · ` +
          (at.s === 'continue' ? 'CONTINUE?' : 'SCORE ' + pad(r.score, 8))
        : `이전 판 STAGE ${r.stage + 1}  ·  새 코스는 GAME START`
    this.menu = new Menu(
      [
        {
          label: 'RESUME RUN',
          hidden: !saved,
          sub: saved ? where(saved) : '',
          action: () => flow.resumeRun(game),
        },
        {
          label: 'RESUME DAILY',
          hidden: !daily,
          sub: daily ? dayDate(day, false) + ' · ' + where(daily) : '',
          action: () => flow.resumeRun(game, true),
        },
        {
          label: 'GAME START',
          confirmTap: !!saved,
          warn: !!saved,
          sub: saved ? '진행 중인 판은 지워진다.' : '',
          action: () => game.go(new Select()),
        },
        {
          label: 'DAILY RUN',
          hidden: !!daily && !stale,
          confirmTap: stale,
          warn: stale,
          sub: stale
            ? dayDate(day, false) + ' 판은 지워진다.'
            : best?.score
              ? "TODAY'S BEST  " + pad(best.score, 8) + '  ' + hiStage(best)
              : '오늘의 판  ·  모두 같은 조건',
          action: () => game.go(new Select({ daily: true })),
        },
        {
          label: 'DOJO',
          sub: s.soul + ' MERIT',
          action: () => game.go(new Dojo()),
        },
        { label: 'RECORDS', action: () => game.go(new Records()) },
        { label: 'HOW TO PLAY', action: () => game.go(new HowTo()) },
        { label: 'OPTIONS', action: () => flow.options(game, this) },
        // play land site build only (hub/build.mjs sets PLAY_LAND_SITE): back to the game list
        ...(globalThis.PLAY_LAND_SITE
          ? [{ label: '← play land', action: () => location.assign('../') }]
          : []),
      ],
      { tapGrid: true }
    )
  }
  get beat() {
    return CYCLE[this.phase]
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    this.shake = [0, 0]
    for (const e of this.embers) {
      e.y -= e.v
      if (e.y < -2) e.y += H + 4
    }
    if (this.mode === 'attract') {
      this.f++
      const b = this.beat
      if (b === 'title') this.updateSlam(game)
      if (b === 'story') this.updateStory(game)
      if (b === 'lineup' && (this.f - 20) % 60 === 0 && this.f >= 20 && this.f < 380)
        game.sfx('hit', { pitch: 0.8 + 0.06 * ((this.f - 20) / 60) })
      if (this.demo) {
        this.demo.update(game)
        this.demoCue(game)
      }
      if (this.f >= LEN[b] || (this.demo && this.demo.done && this.f > 240)) this.nextPhase(game)
      // after the boot gate the slam ends on the menu; asking for START again was a second gate.
      // The table a name has just gone into ends there too.
      if ((this.boot && b === 'title' && this.f >= BOOT_HOLD) || (this.mine >= 0 && this.f >= 240)) {
        this.boot = false
        this.mine = -1
        this.mode = 'menu'
        this.idle = 0
        return
      }
      if (inp.any) {
        this.boot = false
        this.mine = -1
        this.mode = 'menu'
        this.demo = null
        this.idle = 0
        game.sfx('ready')
        game.music('title')
      }
      return
    }
    this.idle = (this.idle || 0) + 1 / 60
    if (inp.any) {
      this.idle = 0
      this.lost = false
    }
    if (this.idle > 40 || inp.pressed.back) {
      if (inp.pressed.back) game.sfx('back')
      this.mode = 'attract'
      this.phase = CYCLE.indexOf('story')
      this.f = 0
      return
    }
    this.menu.update(game)
  }
  updateSlam(game) {
    const f = this.f
    for (const [name, o] of EVENTS[f] || []) game.sfx(name, o)
    if (game.settings.shake === false) return
    // a 1 px nudge as each syllable lands; after the hit-stop, a fixed decaying shake
    if (SYL.some((s) => f === s + 4)) this.shake = [0, 2]
    const k = f - (IMPACT + 4)
    if (k >= 0 && k < SHAKE.length) this.shake = [SHAKE[k], Math.trunc(SHAKE[k] / 2)]
  }
  updateStory(game) {
    const i = Math.floor(this.f / 300),
      p = STORY[i]
    // a still that has not streamed in yet is skipped
    if (!p || !g.img[p.img]) {
      if (i < STORY.length) this.f = (i + 1) * 300
      return
    }
    const lf = this.f % 300
    const text = p.lines.join('\n')
    const n = Math.max(0, Math.min(text.length, Math.floor((lf - 24) / 2)))
    if (n > this.typed && text[n - 1] !== ' ' && n % 4 === 0) game.sfx('blip')
    this.typed = lf < 24 ? 0 : n
  }
  nextPhase(game) {
    this.phase = (this.phase + 1) % CYCLE.length
    this.f = 0
    this.typed = 0
    this.demo = null
    if (this.beat === 'title') game.music('title')
    if (this.beat === 'demo') {
      const rng = new Rng(Date.now() >>> 0)
      const run = new Run({
        arcade: true,
        char: rng.pick(ROSTER),
        seed: rng.int(1, 1e9),
        stage: rng.int(0, 4),
      })
      run.demo = true
      if (!run.inSlot('bat')) run.charms.push({ id: rng.pick(['fire_bat', 'thunder_bat']), r: 1, lv: 2 })
      run.charms.push({ id: rng.pick(['fire_swing', 'iron_swing', 'thunder_swing']), r: 1, lv: 1 })
      run.recompute()
      run.hp = run.build.maxHp
      run.lives = 9
      this.demoNote = null
      this.demo = new Fight(run, run.map.nodes[0], { demo: true, bot: new Bot('expert', rng.int(1, 999)) })
    }
  }
  draw(game) {
    const b = this.mode === 'attract' ? this.beat : 'menu'
    if (b === 'demo' && this.demo) return this.drawDemo(game)
    if (b === 'story') return this.drawStory(game)
    if (b === 'lineup') return this.drawLineup(game)
    if (b === 'scores') return this.drawScores(game)
    this.drawTitle(game, b === 'menu' ? 999 : this.f)
  }
  // the poster, the logo and, on the attract beat, the tagline and PRESS START
  drawTitle(game, f) {
    const [sx, sy] = this.shake
    const menu = this.mode === 'menu'
    g.plate('poster', sx, sy)
    // darken the left so the logo and menu pop
    for (let x = 0; x < 260; x += 4) {
      g.alpha(Math.max(0, 0.55 - x / 520))
      g.rect(x, 0, 4, H, C.ink)
    }
    g.alpha(1)
    // the poster sits under ink until the impact, then the ink drains in 18 frames
    const ink = f < IMPACT ? 0.6 : Math.max(0, 0.6 * (1 - (f - IMPACT) / 18))
    if (ink > 0) g.fade(ink)
    if (f >= IMPACT) this.drawEmbers()
    // the tiger wakes: a cyan swell over the spirit in the poster
    if (f >= TIGER && f < TIGER + 12) {
      g.blend('lighter')
      const a = 0.35 * (1 - (f - TIGER) / 12)
      for (let r = 0; r < 4; r++) {
        g.alpha(a / (r + 1))
        g.ellipse(444, 48, 40 + r * 18, 34 + r * 15, '#3ab8d0')
      }
      g.alpha(1)
      g.blend()
    }
    this.drawLogo(game, f, sx, sy)
    // the gate opens: a red seam, then two ink doors part
    if (f < SYL[0]) this.drawGate(f)
    if (f === IMPACT) {
      g.alpha(0.6)
      g.rect(0, 0, W, H, '#ffffff')
      g.alpha(1)
    }
    if (!menu && f >= TAG_IN) {
      const all = TAGLINE.length
      const n = Math.min(all, (f - TAG_IN) * 2)
      // two lines: on one, its second sentence ran over the slugger's fist and the bat's knob
      const cut = TAGLINE.indexOf('. ') + 1
      g.text(TAGLINE.slice(0, Math.min(n, cut)), LX + 6, LY + 108, { f: 'm', c: C.cream, sh: C.ink })
      if (n > cut + 1) g.text(TAGLINE.slice(cut + 1, n), LX + 6, LY + 121, { f: 'm', c: C.cream, sh: C.ink })
      if (n >= all) g.text(TAGLINE_EN, LX + 6, LY + 136, { f: 's', c: C.gold, sh: C.ink })
    }
    if (!menu && !this.boot && f >= PRESS_IN) pressStart(game, LX + 137, 186, f - PRESS_IN)
    if (menu) {
      const rows = this.menu.items.filter((it) => !it.hidden).length
      const touch = game.touchMode
      if (touch) this.menu.touchGrid(17, 116, 2, 112, rows > 8 ? 24 : 30)
      else
        this.menu.draw(LX + 14, rows > 8 ? 119 : rows > 7 ? 122 : rows > 6 ? 126 : 130, {
          f: 'l',
          lh: rows > 8 ? 13 : rows > 7 ? 14 : rows > 6 ? 15 : 16,
          w: 200,
        })
      const it = this.menu.items[this.menu.i]
      const sub = this.lost ? 'RUN DATA LOST' : it?.sub
      if (sub)
        g.text(sub, touch ? 20 : LX + 16, touch ? 239 : 241, {
          f: 'm',
          c: this.lost || it.warn ? C.red : C.cream,
          ol: C.ink,
        })
    }
    cabinetRows(game)
  }
  drawLogo(game, f, sx, sy) {
    const im = g.img.logo
    if (!im) return
    const x0 = LX + sx,
      y0 = LY + sy
    if (f > SEAL_IN + 30) {
      // landed: the whole lockup, with a sweep of light every five seconds and two glints
      const since = this.mode === 'menu' ? Math.round(this.t * 60) : f - (SEAL_IN + 30)
      const sw = since % 300
      g.imageFx('logo', x0, y0, { sheen: sw < 36 ? sw / 36 : null })
      for (const [gx, gy, at] of [
        [16, 14, 150],
        [244, 12, 230],
      ]) {
        const k = (since + 300 - at) % 300
        if (k < 10) this.glint(x0 + gx, y0 + gy, k < 5 ? k : 10 - k)
      }
      return
    }
    // syllables: each falls from 2x for 4 frames, speeding up into the landing, then flashes
    for (let i = 0; i < SYL.length; i++) {
      const name = 'logo_k' + i
      const s0 = SYL[i]
      if (f < s0 || !g.img[name]) continue
      const u = (f - s0) / 4
      const flash =
        f >= IMPACT
          ? f === IMPACT
            ? 1
            : f === IMPACT + 1
              ? 0.5
              : 0
          : f === s0 + 4
            ? 1
            : f === s0 + 5
              ? 0.5
              : 0
      if (u < 1) {
        const bx = solidBox(name)
        const sc = 2 - u * u
        g.imageFx(name, x0 + bx.cx * (1 - sc), y0 + bx.cy * (1 - sc), {
          w: im.width * sc,
          h: im.height * sc,
          flash: 0.25,
        })
      } else g.imageFx(name, x0, y0, { flash })
    }
    // the bat whips in from the left with three ghosts, overshoots and settles
    if (f >= BAR_IN && g.img.logo_bar) {
      let bx = 0
      if (f < BAR_SET - 2) {
        const u = (f - BAR_IN) / (BAR_SET - 2 - BAR_IN)
        bx = Math.round(-300 + 304 * u * u)
        for (const [d, a] of [
          [16, 0.3],
          [32, 0.2],
          [48, 0.1],
        ])
          g.image('logo_bar', x0 + bx - d, y0, undefined, undefined, a)
      } else bx = f === BAR_SET - 2 ? 4 : f === BAR_SET - 1 ? 2 : 0
      const flash = f === IMPACT ? 1 : f === IMPACT + 1 ? 0.5 : 0
      g.imageFx('logo_bar', x0 + bx, y0, { flash })
    }
    // the seal stamps last
    if (f >= SEAL_IN && g.img.logo_seal) {
      const bx = solidBox('logo_seal')
      const sc = [1.6, 1.25, 1][Math.min(2, f - SEAL_IN)]
      g.imageFx('logo_seal', x0 + bx.cx * (1 - sc), y0 + bx.cy * (1 - sc), {
        w: im.width * sc,
        h: im.height * sc,
        flash: f === SEAL_IN + 2 ? 0.6 : 0,
      })
    }
  }
  glint(x, y, r) {
    g.rect(x - r, y, r * 2 + 1, 1, '#ffffff')
    g.rect(x, y - r, 1, r * 2 + 1, '#ffffff')
    if (r > 2) g.rect(x - 1, y - 1, 3, 3, '#ffffff')
  }
  drawGate(f) {
    if (f < 12) {
      g.rect(0, 0, W, H, C.ink)
      const h = f < 6 ? Math.round((H * (f + 1)) / 6) : H
      g.rect(W / 2, H / 2 - h / 2, 1, h, C.red)
      if (f >= 6) {
        g.rect(W / 2 - 1, 0, 3, H, C.red)
        g.rect(W / 2, 0, 1, H, C.gold)
      }
      return
    }
    const u = (f - 12) / 12
    const off = Math.round(240 * u * u)
    g.rect(-off, 0, W / 2, H, C.ink)
    g.rect(W / 2 + off, 0, W / 2, H, C.ink)
    g.rect(W / 2 - off - 2, 0, 2, H, C.red)
    g.rect(W / 2 + off, 0, 2, H, C.red)
  }
  drawEmbers() {
    for (const e of this.embers) g.rect(Math.round(e.x), Math.round(e.y), 1, e.v > 0.5 ? 2 : 1, e.c)
  }
  drawStory(game) {
    drawPanel(game, STORY[Math.floor(this.f / 300)], this.f % 300, 300, this.typed)
    cabinetRows(game, { credit: false })
  }
  // The attract reel is live gameplay. Show the input as the move
  // starts and keep it readable through the follow-up and hit stop.
  demoCue(game) {
    const ch = CHARACTERS[this.demo.run.char]
    const p = this.demo.w.player
    const a = p.st === 'atk' ? p.atk : null
    const hit = btn(game, 'a')
    let text
    const ball = this.demo.w.belt?.orb
    if (ball?.phase === 'back') text = '◆ 위에서 금빛에 ' + hit
    else if (ball?.phase === 'gold') text = ball.bank ? 'JUST HIT  ·  WALL BANK' : 'RETURN'
    else if (a?.weave) {
      const start = a.weave === 'hammer' ? '공중 추격' : hit
      const dir = a.weave === 'bank' ? '↑↓+' : a.weave === 'reentry' ? '뒤+' : ''
      text = start + ' ▶ ' + dir + btn(game, 'c') + ' ▶ ' + hit + '   ' + a.label
    } else if (a?.chase || a?.spike) text = hit + ' ' + hit + '   AIR CHASE'
    else if (a?.rise) text = (a.rollUp ? btn(game, 'c') + ' ▶ ' : '↑ + ') + hit + '   LAUNCH'
    else if (a?.sweep) text = '↓ + ' + hit + '   SWEEP'
    else if (a?.drive) text = 'HOLD ' + hit + '   ' + ch.driveName
    else if (p.st === 'charge') text = 'HOLD ' + hit + '   CHARGE'
    else if (p.st === 'special') text = btn(game, 'd') + '   ' + (p.twin ? ch.greatName : ch.spellName)
    else if (p.st === 'grab') text = '→   GRAB'
    else if (a?.otg) text = hit + '   DOWN HIT'
    else if (a?.knee || a?.slide) text = '→ → + ' + hit + '   RUN'
    if (text) this.demoNote = { text, until: this.f + 68 }
  }
  drawDemo(game) {
    this.demo.draw(game)
    g.alpha(0.55)
    g.rect(0, 0, W, 14, C.ink)
    g.alpha(1)
    if (g.img.logo_s) g.image('logo_s', W - g.img.logo_s.width - 2, 14)
    g.text('DEMO PLAY', 8, 18, { f: 'm', c: C.red, ol: C.ink })
    if (this.demoNote?.until > this.f) {
      const { text } = this.demoNote
      g.rect(6, 32, g.measure(text, 'm') + 10, 16, C.ink)
      g.rect(6, 32, 2, 16, C.cyan)
      g.text(text, 11, 34, { f: 'm', c: C.cream })
    }
    pressStart(game, W / 2, H - 44, this.f)
    cabinetRows(game)
  }
  // the roll call: tonight's six, in batting order
  drawLineup(game) {
    const f = this.f
    g.plate('nightmap', 0, 0)
    g.fade(0.78)
    g.text('STARTING LINEUP', W / 2, 18, { f: 'xl', c: C.gold, align: 'center', ol: C.ink })
    const cur = Math.max(0, Math.min(5, Math.floor((f - 20) / 60)))
    STAGES.forEach((st, i) => {
      const at = 20 + i * 60
      if (f < at) return
      const e = ENEMIES[st.boss]
      const y = 44 + i * 32
      const on = i === cur
      // each name is stamped in: two white frames, then its colours
      const stamp = f - at < 2
      if (on) {
        g.alpha(0.35)
        g.rect(14, y - 3, 296, 30, C.line)
        g.alpha(1)
      }
      g.text(String(i + 1), 22, y, { f: 'xl', c: stamp ? '#ffffff' : C.red, ol: C.ink })
      g.text(e.en, 44, y, { f: 'l', c: stamp ? '#ffffff' : on ? C.cream : C.dim })
      g.text(e.title, 44, y + 14, { f: 's', c: on ? C.gold : C.dim })
      g.text(st.time, 304, y, { f: 'm', c: on ? C.cream : C.dim, align: 'right' })
      g.text(st.en, 304, y + 14, { f: 's', c: C.dim, align: 'right' })
    })
    if (f >= 20) {
      const e = ENEMIES[STAGES[cur].boss]
      const at = 20 + cur * 60
      const slide = Math.max(0, 8 - (f - at)) * 24
      const fx = 340 + slide
      g.rect(fx - 2, 50, 100, 100, C.ink)
      g.image(e.face, fx, 52)
      g.box(fx - 1, 51, 98, 98, cur === 5 ? C.red : C.gold)
      g.text(e.en, 388 + slide, 158, { f: 'l', c: C.cream, align: 'center', ol: C.ink })
      g.text(e.title, 388 + slide, 174, { f: 's', c: C.gold, align: 'center' })
      if (cur === 5 && f > 400 && blink(f, 16, 8))
        g.text('FINAL', 388, 190, { f: 'l', c: C.red, align: 'center', ol: C.ink })
    }
    cabinetRows(game)
  }
  drawScores(game) {
    const f = this.f
    g.plate('poster', 0, 0)
    g.fade(0.82)
    g.text(HI_TITLE, W / 2, 18, { f: 'xl', c: C.gold, align: 'center', ol: C.ink })
    game.save.hi.slice(0, 10).forEach((h, i) => {
      const at = 10 + i * 6
      if (f < at) return
      const y = 44 + i * 19
      const dx = Math.max(0, 6 - (f - at)) * 40
      const mine = i === this.mine
      const c = mine
        ? blink(f, 14, 8)
          ? C.gold
          : C.cream
        : i === 0 && this.mine < 0
          ? C.gold
          : i < 3
            ? C.cream
            : C.dim
      if (mine) {
        g.alpha(0.5)
        g.rect(84, y - 2, 312, 18, C.line)
        g.alpha(1)
      }
      g.text(RANKS[i], 92 + dx, y, { f: 'l', c })
      g.text(h.name, 148 + dx, y, { f: 'l', c })
      g.text(pad(h.score, 8), 198 + dx, y, { f: 'l', c })
      g.text(hiStage(h), 296 + dx, y, { f: 'l', c })
      g.text(hiChar(h, game.save), 336 + dx, y + 2, { f: 's', c: C.dim })
      if (h.cc) g.text('1CC', 378 + dx, y + 2, { f: 's', c: C.gold })
    })
    cabinetRows(game)
  }
}
