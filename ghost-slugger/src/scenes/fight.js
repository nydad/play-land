// A room in play: drives the World, handles lives, CONTINUE, pause and the boss splash.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { sweetAtRelease } from '../sim/player.js'
import { learn as teachLearn, teachTip } from '../sim/teach.js'
import { calling } from '../sim/words.js'
import { World } from '../sim/world.js'
import { StreetWorld } from '../sim/street.js'
import { captureStreet, restoreStreet } from '../sim/checkpoint.js'
import { rememberBall, syncFeats } from '../save.js'
import { drawItinerary } from '../view/itinerary.js'
import { drawWorld, stands } from '../view/world.js'
import { Closeup } from '../view/closeup.js'
import { trackMisses } from '../view/footwork.js'
import { drawHud, tipPlate, toastPlate, gimPlate } from '../view/hud.js'
import { drawTapes, tape, plate, finalWord } from '../view/warning.js'
import { readyStep } from '../view/hudplan.js'
import { PLAYS as STREET_PLAYS } from '../sim/breakthrough.js'
import { ACTS } from '../data/passages.js'
import { Menu, hints, btn, C } from '../view/ui.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES } from '../data/enemies.js'
import { SCHOOLS } from '../data/charms.js'
import { RULES } from '../sim/boss.js'
import { drawBuild, pageBuild } from './build.js'
import { HowTo } from './meta.js'
import { kingStill, kingJacket } from './map.js'
import * as flow from './flow.js'

export class Fight {
  constructor(run, node, o = {}) {
    this.run = run
    this.node = node
    this.w =
      node.kind === 'street'
        ? o.snapshot
          ? restoreStreet(run, o.snapshot)
          : new StreetWorld(run)
        : new World(run, run.makeRoom(node))
    this.room = this.w.room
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
    // A street opens on READY with the world held: a key, or 1.5 s, lets it go (readyStep). One
    // picked up from a closed tab does too, in the middle of whatever was going on.
    // { ready: false } starts the world at once (a test or a tool that drives the fight itself).
    this.ready = node.kind === 'street' && !this.demo && o.ready !== false ? 0 : -1
    this.back = !!o.snapshot
    this.close = new Closeup(stands)
  }
  checkpoint(game) {
    const w = this.w
    if (!w.belt || this.demo || this.done || w.result || w.phase === 'clear') return
    this.keep(game, 'street')
  }
  // Write the street out as it stands, a batter going down included: closing the tab never takes
  // a hit back. s is 'street', or 'continue' while the coin is still owed (flow.js).
  keep(game, s) {
    const w = this.w
    this.run.hp = w.player.hp
    this.run.sp = w.player.sp
    const fresh = rememberBall(game.save, this.run)
    if (syncFeats(game.save, this.run) || fresh) game.persist()
    this.savedBlock = w.belt.checkpoint
    this.savedAt = w.frames || 0
    game.suspend(this.run, { s, snapshot: captureStreet(w) })
  }
  track() {
    // the band stops with the boss (update), and a pause or a CONTINUE does not start it again
    if (this.w.lastBoss) return null
    if (this.w.belt && this.w.arena) return 'showdown' + this.run.stage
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
    game.music(this.track(), this.w.room.pass?.kind)
    if (this.entered) return
    this.entered = true
    this.checkpoint(game)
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
    if (this.ready >= 0 && this.holdReady(inp)) return
    const frame = this.bot ? this.bot.frame(w) : inp.frame()
    w.step(frame)
    for (const [name, o] of w.sounds) game.sfx(name, o)
    w.sounds.length = 0
    // the blow that ends a boss is heard on its own, down to STAGE CLEAR
    if (w.lastBoss && !this.hushed) {
      this.hushed = true
      game.music(null)
    }
    learn(w)
    if (this.up(game)) this.close.step(w, 1 / 60, game.under)
    if (w.belt && !this.demo) {
      if (w.belt.edition >= 7) this.misses = trackMisses(w, this.misses)
      if (this.room !== w.room) {
        const changed = this.room.pass?.kind !== w.room.pass?.kind
        this.room = w.room
        if (w.arena || changed) game.music(this.track(), w.room.pass?.kind)
      }
      if (this.savedBlock !== w.belt.checkpoint || w.frames - this.savedAt > 60 * 25) this.checkpoint(game)
    }
    if (this.demo) {
      if (w.result || w.player.st === 'dead') this.done = true
      return
    }
    // death
    const p = w.player
    if (p.st === 'dead' && p.t > 0.85 && !this.done) {
      if (this.run.lives > 0) {
        this.run.lives--
        w.respawn()
        this.checkpoint(game)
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
      this.run.time += w.frames / 60
      this.run.perfects += w.stats.perfect
      this.run.homers += w.stats.homer
      this.run.roomsCleared++
      flow.roomCleared(game, this)
    }
  }
  // READY: the street waits for the player. A press lets it go at once (and is spent on that,
  // not on a swing); a bot, a skipped intro or READY_HOLD seconds let it go by themselves.
  holdReady(inp) {
    const pressed = inp.any
    const phase = this.back ? 'intro' : this.w.phase // a street in full swing is held as a new one is
    this.ready = readyStep(this.ready, { pressed, bot: !!this.bot, phase })
    return this.ready >= 0 || pressed
  }
  pauseNow(game) {
    if (this.demo || this.paused || this.done) return
    this.paused = true
    this.checkpoint(game)
    game.sfx('pause')
    this.pmenu = new Menu(
      [
        { label: 'RESUME', action: () => (this.paused = false) },
        { label: 'BUILD', action: () => (this.showBuild = true) },
        {
          label: 'HOW TO PLAY',
          action: () => {
            this.help = new HowTo({
              char: this.run.char,
              stage: this.run.stage,
              next: () => (this.help = null),
            })
          },
        },
        { label: 'OPTIONS', action: () => flow.options(game, this) },
        { label: 'GIVE UP', color: C.red, action: () => (this.confirmQuit = true) },
      ],
      { tapGrid: true, back: () => (this.paused = false) }
    )
  }
  wantsPad() {
    return !this.demo && (!this.paused || !!this.help?.wantsPad())
  }
  // called by the continue screen
  revive(char = this.run.char, color = null) {
    this.done = false
    this.w.continueWith(char, color)
    this.w.say(
      'HERE WE GO',
      C.gold,
      this.run.cheer ? '응원  ·  받는 피해 -' + this.run.cheer + '%' : 'SCORE RESET',
      1.6
    )
  }
  updatePause(game) {
    const inp = game.input
    if (this.showBuild && pageBuild(game, this)) return
    if (this.help) {
      if (inp.pressed.pause && !inp.pressed.ok && !this.help.wantsPad()) {
        this.help = null
        game.sfx('back')
      } else this.help.update(game)
      return
    }
    if (this.showBuild) {
      if (inp.pressed.back || inp.pressed.ok || inp.pressed.pause || inp.pointer) {
        this.buildPage = 0
        this.showBuild = false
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
  // the close-up a phone gets, unless PHONE VIEW says WIDE; on anything bigger there is none
  up(game) {
    return !this.demo && !!game.phone && game.touchMode && game.settings.close !== false
  }
  // its window for this picture. It moves with the fight (update), so a pause holds it still; the
  // HOW TO pages over one have worlds of their own
  window(game) {
    if (!this.up(game)) return (this.close.w = null)
    if (this.paused && this.help) return null
    if (this.close.w !== this.w) this.close.step(this.w, 0, game.under)
    return this.close.window()
  }
  draw(game) {
    const w = this.w
    const free = !this.paused && !this.demo && !w.banner && !calling(w) && !toastPlate(w, this.run)
    const tip = free && fightTip(game, w)
    const half = tip && Math.ceil(g.measure(tip.text, 'm') / 2) + 10
    w.tipBox = tip ? tipPlate(w, 2 * half) : null
    drawWorld(w, {
      hit: btn(game, 'a'),
      shake: game.settings.shake,
      paused: this.paused,
      close: this.window(game),
    })
    // over the street, under the HUD: a chain still counting is not cut in half
    drawTapes(w)
    if (this.demo) return
    drawHud(w, this.run, {
      misses: this.misses,
      hit: btn(game, 'a'),
      jump: btn(game, 'b'),
      hi: game.save.hi[0]?.score || 0,
      paused: this.paused,
    })
    if (tip) {
      const { x0: x, y0: ty } = w.tipBox
      g.rect(x, ty, half * 2, 18, C.ink)
      g.rect(x, ty, 2, 18, tip.col)
      g.rect(x + 2 * half - 2, ty, 2, 18, tip.col)
      g.text(tip.text, x + half, ty + 3, { f: 'm', c: tip.col, align: 'center' })
      if (tip.fill) g.rect(x, ty + 16, Math.round(half * 2 * tip.fill), 2, tip.col)
    }
    if (this.ready >= 0) g.text('READY', W / 2, 104, { f: 'l', s: 2, c: C.cream, align: 'center', ol: C.ink })
    else if (w.phase === 'intro' && !this.boss) {
      // after a held READY the FIGHT! call comes at once; a room that never held keeps READY first
      const k = w.phaseT
      const held = this.ready === -1 && this.node.kind === 'street'
      const fight = held ? k < 0.7 : k >= 0.6 && k < 1.1
      if (fight || k < 0.6)
        g.text(fight ? 'FIGHT!' : 'READY', W / 2, 104, {
          f: 'l',
          s: 2,
          c: fight ? C.red : C.cream,
          align: 'center',
          ol: C.ink,
        })
    }
    if (this.splash >= 0 && this.splash < this.splashEnd) this.drawSplash(game)
    if (this.paused) this.drawPause(game)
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
      if (bg.startsWith('story_')) {
        const iy = Math.round((H - g.img[bg].height) / 2)
        g.image(bg, 0, iy, undefined, undefined, a)
        kingJacket(this.run, bg, 0, iy, a)
      } else g.plate(bg, 0, 0, a)
      g.alpha(0.35 * a)
      g.rect(0, 0, W, H, '#3a0010')
      g.alpha(1)
    }
    if (!last || k >= card) {
      g.alpha(Math.min(0.78, (k - card) * 3))
      g.rect(0, 0, W, H, C.ink)
      g.alpha(1)
    }
    // tape: the top band enters from the left, the bottom one from the right (view/warning.js)
    tape(28, -1, fr)
    tape(226, 1, fr)
    // FINAL over the plate: blinking through the red-moon hold, then steady
    if (last && (k > card || Math.floor(fr / 4) % 2 === 0)) finalWord(47)
    if (fr % 8 < 5 || k > 1 + card) plate(last ? 70 : 54)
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
      if (wk) g.text('WEAK ' + wk.en, tx + 2 + g.measure(stl, 's') + 12, y + 74, { f: 'm', c: wk.color })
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
    if (this.help) return this.help.draw(game)
    const v = !this.confirmQuit && (this.w.trial || this.w.play)
    const top = (game.touchMode ? 30 : 60) - (v ? 21 : 0)
    g.text('PAUSE', W / 2, top, { f: 'l', s: 2, c: C.cream, align: 'center' })
    if (v) {
      const def = ACTS[v.kind] || STREET_PLAYS[v.kind]
      const text = v.won
        ? def.prize + '  ·  길이 열렸다'
        : def.goal
          ? def.note + '  ' + v.tally + '/' + def.goal
          : def.note
      g.text(text, W / 2, top + 40, {
        f: g.measure(text, 'm') < W - 28 ? 'm' : 's',
        c: v.won ? C.gold : C.cyan,
        align: 'center',
        ol: C.ink,
      })
    }
    if (this.confirmQuit && this.qmenu) {
      g.text('여기서 접는다. 점수는 남는다.', W / 2, 108, { f: 'm', c: C.dim, align: 'center' })
      if (game.touchMode) this.qmenu.touchGrid(150, 132, 1, 180, 34)
      else this.qmenu.draw(W / 2, 132, { align: 'center', w: 180 })
    } else if (game.touchMode) this.pmenu.touchGrid(146, 73, 1, 188, 33)
    else this.pmenu.draw(W / 2, 112, { align: 'center', w: 160 })
    if (!this.confirmQuit && this.w.belt?.bends) {
      drawItinerary(this.w, game.touchMode)
      if (game.touchMode) return
    }
    hints(game, [
      ['ok', 'SELECT'],
      ['back', 'BACK'],
    ])
  }
}

// Keep the verbs the player learned between rooms and on resume. This is UI-only.
function learn(w) {
  if (!w.run.demo) teachLearn(w)
}

// One line at a time, chosen by sim/teach.js: an escape prompt, a threat, the first night's
// own verbs, then at most one combo branch per district, each in a quiet moment.
const TONES = { cyan: C.cyan, gold: C.gold, cream: C.cream }
export function fightTip(game, w) {
  const k = { a: btn(game, 'a'), b: btn(game, 'b'), c: btn(game, 'c'), d: btn(game, 'd') }
  // the hazard plate names the area first; only an escape prompt cuts in
  const tip = teachTip(w, k, { held: !!gimPlate(w), sweet: (p) => sweetAtRelease(p, w.b, 1 / 60) })
  return tip && { text: tip.text, col: TONES[tip.tone] || C.cream, fill: tip.fill }
}
