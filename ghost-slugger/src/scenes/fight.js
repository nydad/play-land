// A room in play: drives the World, handles lives, CONTINUE, pause and the boss splash.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { World } from '../sim/world.js'
import { drawWorld } from '../view/world.js'
import { drawHud } from '../view/hud.js'
import { Menu, panel, hints, C } from '../view/ui.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES } from '../data/enemies.js'
import { drawBuild } from './build.js'
import { HowTo } from './meta.js'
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
    if (this.boss) return this.splash >= 2.4 ? (this.run.stage === 5 ? 'final' : 'boss') : null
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
    if (this.splash >= 0 && this.splash < 2.4) {
      this.splash += 1 / 60
      if (inp.pressed.ok && this.splash > 0.6) this.splash = 2.4
      if (this.splash < 2.4) return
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
        { label: 'QUIT RUN', color: C.red, action: () => (this.confirmQuit = true) },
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
    if (this.showBuild || this.showHelp) {
      if (inp.pressed.back || inp.pressed.ok || inp.pressed.pause || inp.pointer) {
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
            { label: 'YES, GIVE UP', color: C.red, action: () => flow.gameOver(game, this.run) },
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
    drawWorld(w, { shake: game.settings.shake })
    if (this.demo) return
    drawHud(w, this.run, { hi: game.save.hi[0]?.score || 0 })
    if (w.phase === 'intro' && !this.boss) {
      const k = w.phaseT
      const txt = k < 0.6 ? 'READY' : 'FIGHT!'
      if (k < 1.1)
        g.text(txt, W / 2, 104, { f: 'l', s: 2, c: k < 0.6 ? C.cream : C.red, align: 'center', ol: C.ink })
    }
    if (this.splash >= 0 && this.splash < 2.4) this.drawSplash(game)
    if (this.paused) this.drawPause(game)
  }
  drawSplash(game) {
    const k = this.splash
    const def = ENEMIES[STAGES[this.run.stage].boss]
    g.alpha(Math.min(0.75, k * 2))
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    // warning stripes
    const off = Math.floor(k * 120) % 24
    for (const y of [46, 204]) {
      g.rect(0, y, W, 16, '#3a0a14')
      for (let x = -24 + off; x < W; x += 24) {
        g.ctx.fillStyle = C.red
        g.ctx.beginPath()
        g.ctx.moveTo(x, y + 16)
        g.ctx.lineTo(x + 10, y)
        g.ctx.lineTo(x + 18, y)
        g.ctx.lineTo(x + 8, y + 16)
        g.ctx.fill()
      }
    }
    if (Math.floor(k * 4) % 2 === 0 || k > 1)
      g.text('WARNING', W / 2, 74, { f: 'l', s: 2, c: C.red, align: 'center', ol: C.ink })
    if (k > 0.7) {
      const slide = Math.max(0, 1 - (k - 0.7) * 5)
      g.image(def.face, 40 - slide * 200, 106, 96, 96)
      g.box(39 - slide * 200, 105, 98, 98, C.red)
      g.text(def.en, 150 + slide * 300, 120, { f: 'l', s: 2, c: C.cream, align: 'left', ol: C.ink })
      g.text(def.title, 152 + slide * 300, 152, { f: 'l', c: C.gold })
      g.text(def.name, 152 + slide * 300, 170, { f: 'm', c: C.dim })
    }
  }
  drawPause(game) {
    g.alpha(0.7)
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    if (this.showBuild) return drawBuild(game, this.run)
    if (this.showHelp) return new HowTo().draw(game)
    g.text('PAUSE', W / 2, 60, { f: 'l', s: 2, c: C.cream, align: 'center' })
    if (this.confirmQuit && this.qmenu) {
      g.text('포기하면 여기서 끝. 점수는 기록된다.', W / 2, 108, { f: 'm', c: C.dim, align: 'center' })
      this.qmenu.draw(W / 2, 132, { align: 'center', w: 180 })
    } else this.pmenu.draw(W / 2, 112, { align: 'center', w: 160 })
    hints(game, [
      ['ok', 'SELECT'],
      ['back', 'BACK'],
    ])
  }
}
