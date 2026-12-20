// A room in play: drives the World, handles lives, CONTINUE, pause and the boss splash.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { World } from '../sim/world.js'
import { drawWorld } from '../view/world.js'
import { drawHud, toastPlate } from '../view/hud.js'
import { Menu, panel, hints, btn, C } from '../view/ui.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES } from '../data/enemies.js'
import { SCHOOLS } from '../data/charms.js'
import { RULES } from '../sim/boss.js'
import { GIMMICKS } from '../sim/gimmicks.js'
import { drawBuild, pageBuild } from './build.js'
import { HowTo } from './meta.js'
import { kingStill } from './map.js'
import * as flow from './flow.js'

export class Fight {
  constructor(run, node, o = {}) {
    this.run = run
    this.node = node
    this.room = run.makeRoom(node)
    this.w = new World(run, this.room)
    this.paused = false
    this.pmenu = null
    this.dead = 0
    this.boss = node.kind === 'boss'
    this.splash = this.boss ? 0 : -1
    this.first = o.first
    this.t = 0
    this.done = false
    if (o.bot) this.bot = o.bot
    this.demo = !!o.demo
  }
  track() {
    if (this.boss) return this.splash >= this.splashEnd ? (this.run.stage === 5 ? 'final' : 'boss') : null
    if (this.node.kind === 'bonus') return 'title'
    return STAGES[this.run.stage].music
  }
  enter(game) {
    if (this.demo) return
    this.run.onExtend = () => {
      game.sfx('extend')
      this.w.say('EXTEND', '#7dff9a', '1UP', 1.4)
    }
    game.music(this.track())
    if (this.entered) return
    this.entered = true
    if (this.boss) game.sfx('warn')
  }
  leave() {
    this.run.onExtend = null
  }
  update(game) {
    const w = this.w,
      inp = game.input
    this.t += 1 / 60
    if (this.paused) return this.updatePause(game)
    if (!this.demo && inp.pressed.pause && w.phase !== 'clear' && !this.done) return this.pauseNow(game)
    // boss splash: the room waits behind it
    if (this.splash >= 0 && this.splash < this.splashEnd) {
      this.splash += 1 / 60
      this.splashSfx(game)
      if (inp.pressed.ok && this.splash > 0.6) this.splash = this.splashEnd
      if (this.splash < this.splashEnd) return
      game.music(this.run.stage === 5 ? 'final' : 'boss')
    }
    const frame = this.bot ? this.bot.frame(w) : inp.frame()
    w.step(frame)
    for (const [name, o] of w.sounds) game.sfx(name, o)
    w.sounds.length = 0
    if (this.demo) {
      if (w.result || w.player.st === 'dead') this.done = true
      return
    }
    // death
    const p = w.player
    if (p.st === 'dead' && p.t > 1.3 && !this.done) {
      if (this.run.lives > 0) {
        this.run.lives--
        w.respawn()
        w.say('GET UP', C.cream, this.run.lives + ' LEFT', 1.1)
      } else {
        this.run.hp = 0
        this.done = true
        flow.continueScreen(game, this)
        return
      }
    }
    if (w.result === 'clear' && !this.done) {
      this.done = true
      this.run.hp = p.hp
      this.run.sp = p.sp
      this.run.time += w.time
      this.run.perfects += w.stats.perfect
      this.run.homers += w.stats.homer
      this.run.roomsCleared++
      flow.roomCleared(game, this)
    }
  }
  pauseNow(game) {
    if (this.demo || this.paused || this.done) return
    this.paused = true
    game.sfx('select')
    this.pmenu = new Menu(
      [
        { label: 'RESUME', action: () => (this.paused = false) },
        { label: 'BUILD', action: () => (this.showBuild = true) },
        { label: 'HOW TO PLAY', action: () => (this.showHelp = true) },
        { label: 'OPTIONS', action: () => flow.options(game, this) },
        { label: 'GIVE UP', color: C.red, action: () => (this.confirmQuit = true) },
      ],
      { back: () => (this.paused = false) }
    )
  }
  wantsPad() {
    return !this.demo && !this.paused
  }
  // called by the continue screen
  revive() {
    this.done = false
    this.run.continueRun()
    this.w.respawn()
    this.w.player.sp = this.run.sp
    this.w.say('HERE WE GO', C.gold, 'SCORE RESET', 1.2)
  }
  updatePause(game) {
    const inp = game.input
    if (this.showBuild && pageBuild(game, this)) return
    if (this.showBuild || this.showHelp) {
      if (inp.pressed.back || inp.pressed.ok || inp.pressed.pause || inp.pointer) {
        this.buildPage = 0
        this.showBuild = this.showHelp = false
        game.sfx('back')
      }
      return
    }
    if (this.confirmQuit) {
      if (!this.qmenu)
        this.qmenu = new Menu(
          [
            { label: 'NO', action: () => ((this.confirmQuit = false), (this.qmenu = null)) },
            { label: 'GIVE UP', color: C.red, action: () => flow.gameOver(game, this.run) },
          ],
          { back: () => ((this.confirmQuit = false), (this.qmenu = null)) }
        )
      this.qmenu.update(game)
      return
    }
    if (inp.pressed.pause && !inp.pressed.ok) {
      this.paused = false
      game.sfx('back')
      return
    }
    this.pmenu.update(game)
  }
  draw(game) {
    const w = this.w
    const tip = !this.paused && !this.demo && !w.banner && !toastPlate(w, this.run) && fightTip(game, w)
    const half = tip && Math.ceil(g.measure(tip.text, 'm') / 2) + 10
    w.tipBox = tip ? { x0: 240 - half, x1: 240 + half, y0: 38, y1: 56 } : null
    drawWorld(w, { shake: game.settings.shake, paused: this.paused })
    if (this.demo) return
    drawHud(w, this.run, { hi: game.save.hi[0]?.score || 0, paused: this.paused })
    if (tip) {
      const x = 240 - half
      g.rect(x, 38, half * 2, 18, C.ink)
      g.rect(x, 38, 2, 18, tip.col)
      g.rect(480 - x - 2, 38, 2, 18, tip.col)
      g.text(tip.text, 240, 41, { f: 'm', c: tip.col, align: 'center' })
      if (tip.fill) g.rect(x, 54, Math.round(half * 2 * tip.fill), 2, tip.col)
    }
    if (w.phase === 'intro' && !this.boss) {
      const k = w.phaseT
      const txt = k < 0.6 ? 'READY' : 'FIGHT!'
      if (k < 1.1)
        g.text(txt, W / 2, 104, { f: 'l', s: 2, c: k < 0.6 ? C.cream : C.red, align: 'center', ol: C.ink })
    }
    if (!this.boss) this.drawGimmick(w)
    if (this.splash >= 0 && this.splash < this.splashEnd) this.drawSplash(game)
    if (this.paused) this.drawPause(game)
  }
  // Each area names its hazard as it starts (sim/run.js rollGimmicks; the map's footer showed it
  // too): a strip under READY / FIGHT! that slides in and out, never over the floor for long.
  drawGimmick(w) {
    const gm = w.gim && GIMMICKS[w.gim.kind]
    if (this.gimArea !== w.area) {
      this.gimArea = w.area
      this.gimT = this.t
    }
    const k = this.t - this.gimT
    if (!gm || k > 1.1 || w.tipBox || this.paused || w.banner) return
    const inT = Math.min(1, k * 6) * Math.min(1, (1.1 - k) * 5)
    const y = w.phase === 'intro' ? 136 : 42
    g.alpha(0.65 * inT)
    g.rect(0, y - 3, W, 17, C.ink)
    g.alpha(1)
    const x = Math.round(W / 2 - (1 - Math.min(1, k * 6)) * 200)
    const kw = g.measure(gm.kr, 's') + 8
    const ew = g.measure(gm.en, 'm')
    g.text(gm.en, x - kw / 2, y, { f: 'm', c: gm.color, align: 'center', ol: C.ink })
    g.text(gm.kr, x + ew / 2 + 4, y + 2, { f: 's', c: C.cream, align: 'center' })
  }
  // the splash runs 2.4 s; the last boss's adds the 1 s red-moon hold in front
  get splashEnd() {
    return 2.4 + (this.run.stage === STAGES.length - 1 ? 1.0 : 0)
  }
  // the siren keeps going under the whole splash, and the face card lands with a thud
  splashSfx(game) {
    const fr = Math.round(this.splash * 60)
    const last = this.run.stage === STAGES.length - 1
    if (fr % 58 === 0 && fr < this.splashEnd * 60 - 40) game.sfx('warn')
    if (last && fr === 2) game.sfx('rumble')
    if (fr === Math.round((0.9 + (last ? 1.0 : 0)) * 60)) {
      game.sfx('heavy')
      game.sfx('stomp')
    }
  }
  // The boss splash: warning tape slides in from both sides (stripes stepped a pixel at a time,
  // so the edges stay hard), the red WARNING plate, then the boss's face at its own size.
  // The last boss gets FINAL WARNING over the red moon first.
  drawSplash(game) {
    const k = this.splash
    const fr = Math.floor(k * 60)
    const def = ENEMIES[STAGES[this.run.stage].boss]
    const last = this.run.stage === STAGES.length - 1
    const card = last ? 1.0 : 0 // seconds of the red-moon hold before the face card
    if (last && k < card + 0.25) {
      // Heukbeom under the red moon: over Danbi in her run, alone (a letterbox strip) in Taejin's
      const bg = kingStill(this.run.char) || STAGES[this.run.stage].bossPlate
      const a = Math.min(1, k * 4) * (k > card ? Math.max(0, 1 - (k - card) * 4) : 1)
      // the strip is a letterbox: the arena goes dark around it
      if (bg.startsWith('story_') && g.img[bg].height < H) {
        g.alpha(a)
        g.rect(0, 0, W, H, C.ink)
        g.alpha(1)
      }
      if (bg.startsWith('story_'))
        g.image(bg, 0, Math.round((H - g.img[bg].height) / 2), undefined, undefined, a)
      else g.plate(bg, 0, 0, a)
      g.alpha(0.35 * a)
      g.rect(0, 0, W, H, '#3a0010')
      g.alpha(1)
    }
    if (!last || k >= card) {
      g.alpha(Math.min(0.78, (k - card) * 3))
      g.rect(0, 0, W, H, C.ink)
      g.alpha(1)
    }
    // tape: the top band enters from the left, the bottom one from the right, 6 frames each
    const slideIn = Math.max(0, 6 - fr) / 6
    const off = fr % 24
    const tape = (y, dir) => {
      const sx = Math.round(dir * slideIn * W)
      g.rect(sx, y, W, 16, '#3a0a14')
      for (let j = 0; j < 16; j++) {
        // one stripe step per two rows: a 26 degree lean with clean stair edges
        const lean = Math.floor((15 - j) / 2)
        for (let x = -24 + ((off * dir + 240) % 24); x < W; x += 24) g.rect(sx + x + lean, y + j, 9, 1, C.red)
      }
      g.rect(sx, y - 1, W, 1, C.ink)
      g.rect(sx, y + 16, W, 1, C.ink)
    }
    tape(28, -1)
    tape(226, 1)
    const im = g.img.warning
    const show = fr % 8 < 5 || k > 1 + card
    // FINAL over the plate: blinking through the red-moon hold, then steady
    if (last && (k > card || Math.floor(fr / 4) % 2 === 0))
      g.text('FINAL', W / 2, 47, { f: 'l', s: 2, c: C.gold, align: 'center', ol: C.ink })
    if (show) {
      const y = last ? 70 : 54
      if (im) g.image('warning', Math.round(W / 2 - im.width / 2), y)
      else g.text('WARNING', W / 2, y + 16, { f: 'l', s: 2, c: C.red, align: 'center', ol: C.ink })
    }
    if (k > 0.7 + card) {
      const slide = Math.max(0, 1 - (k - 0.7 - card) * 5)
      const fx = Math.round(56 - slide * 220),
        tx = Math.round(170 + slide * 320)
      const y = 116
      g.rect(fx - 2, y - 2, 100, 100, C.ink)
      g.image(def.face, fx, y)
      g.box(fx - 1, y - 1, 98, 98, last ? C.gold : C.red)
      g.text(def.en, tx, y + 6, { f: 'l', s: 2, c: C.cream, ol: C.ink })
      g.text(def.title, tx + 2, y + 38, { f: 'l', c: C.gold, ol: C.ink })
      g.text(def.name, tx + 2, y + 56, { f: 'm', c: C.dim })
      // the same night clock as the HUD's (run.clock), not the stage's opening hour
      const stl = 'STAGE ' + (this.run.stage + 1) + '  ' + this.run.clock()
      g.text(stl, tx + 2, y + 76, {
        f: 's',
        c: last ? C.red : C.dim,
      })
      // what the route could have planned for: the school it fears and the night's rule
      const wk = SCHOOLS[STAGES[this.run.stage].weak]
      if (wk) g.text('WEAK ' + wk.kr, tx + 2 + g.measure(stl, 's') + 12, y + 74, { f: 'm', c: wk.color })
      const rl = RULES[this.node.rule]
      if (rl) {
        g.text(rl.en, tx + 2, y + 88, { f: 'm', c: C.red, ol: C.ink })
        g.text(rl.kr, tx + 2 + g.measure(rl.en, 'm') + 8, y + 90, { f: 's', c: C.cream })
      }
    }
  }
  drawPause(game) {
    g.alpha(0.7)
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    if (this.showBuild) return drawBuild(game, this.run, this.w.player.hp, this.buildPage)
    if (this.showHelp) return new HowTo().draw(game)
    g.text('PAUSE', W / 2, 60, { f: 'l', s: 2, c: C.cream, align: 'center' })
    if (this.confirmQuit && this.qmenu) {
      g.text('여기서 접는다. 점수는 남는다.', W / 2, 108, { f: 'm', c: C.dim, align: 'center' })
      this.qmenu.draw(W / 2, 132, { align: 'center', w: 180 })
    } else this.pmenu.draw(W / 2, 112, { align: 'center', w: 160 })
    hints(game, [
      ['ok', 'SELECT'],
      ['back', 'BACK'],
    ])
  }
}

// Teach in the room, with the real bat, charge clock and device labels.
function fightTip(game, w) {
  if (w.phase !== 'fight' || w.stage || w.run.gate || w.player.dying) return
  const p = w.player,
    a = btn(game, 'a')
  if (w.room.opener && !w.area && !w.stats.homer && w.phaseT < 7 && !w.stats.hurt) {
    if (p.st === 'charge') {
      const ready = p.chargeLvl === 2
      return {
        text: ready ? '지금 ' + a + ' 떼기!' : '하얗게 빛나면 ' + a + ' 떼기',
        col: ready ? C.gold : C.cream,
        fill: Math.min(1, p.charge / 0.8),
      }
    }
    if (w.phaseT > 2.35 && !p.atk && !w.combo)
      return { text: '위아래로 피하고  ·  발이 겹칠 때 ' + a, col: C.cyan }
    if (!p.atk?.homer && !w.combo) return { text: a + ' 꾹 누르기   ·   한 번에 날리기!', col: C.gold }
  }
  if (w.boss && w.hazards.some((h) => h.kind === 'quakeTell' && h.life > h.t))
    return { text: btn(game, 'b') + ' 점프로 충격파 넘기', col: C.cyan }
  if (!w.stats.reflect && !w.boss && w.shots.some((s) => s.owner !== 'p' && s.reflect && !s.gone))
    return { text: '탄이 닿기 직전  ' + a + '  쳐내기', col: C.cyan }
}
