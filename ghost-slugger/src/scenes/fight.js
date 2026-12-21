// A room in play: drives the World, handles lives, CONTINUE, pause and the boss splash.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { sweetAtRelease } from '../sim/player.js'
import { World } from '../sim/world.js'
import { StreetWorld } from '../sim/street.js'
import { captureStreet, restoreStreet } from '../sim/checkpoint.js'
import { rememberBall, syncFeats } from '../save.js'
import { drawItinerary } from '../view/itinerary.js'
import { drawWorld } from '../view/world.js'
import { trackMisses } from '../view/footwork.js'
import { drawHud, tipPlate, toastPlate, gimPlate } from '../view/hud.js'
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
    // A new street opens on READY with the world held: a key, or 1.5 s, lets it go (readyStep).
    // { ready: false } starts the world at once (a test or a tool that drives the fight itself).
    this.ready = node.kind === 'street' && !o.snapshot && !this.demo && o.ready !== false ? 0 : -1
  }
  checkpoint(game) {
    const w = this.w
    if (
      !w.belt ||
      this.demo ||
      this.done ||
      w.player.dying ||
      !w.player.hp ||
      w.result ||
      w.phase === 'clear'
    )
      return
    this.run.hp = w.player.hp
    this.run.sp = w.player.sp
    const fresh = rememberBall(game.save, this.run)
    if (syncFeats(game.save, this.run) || fresh) game.persist()
    this.savedBlock = w.belt.checkpoint
    this.savedAt = w.frames || 0
    game.suspend(this.run, { s: 'street', snapshot: captureStreet(w) })
  }
  track() {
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
    learn(w)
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
    if (p.st === 'dead' && p.t > 1.3 && !this.done) {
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
    this.ready = readyStep(this.ready, { pressed, bot: !!this.bot, phase: this.w.phase })
    return this.ready >= 0 || pressed
  }
  pauseNow(game) {
    if (this.demo || this.paused || this.done) return
    this.paused = true
    this.checkpoint(game)
    game.sfx('select')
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
  draw(game) {
    const w = this.w
    const tip = !this.paused && !this.demo && !w.banner && !toastPlate(w, this.run) && fightTip(game, w)
    const half = tip && Math.ceil(g.measure(tip.text, 'm') / 2) + 10
    w.tipBox = tip ? tipPlate(w, 2 * half) : null
    drawWorld(w, { hit: btn(game, 'a'), shake: game.settings.shake, paused: this.paused })
    if (this.demo) return
    drawHud(w, this.run, {
      misses: this.misses,
      hit: btn(game, 'a'),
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
function lesson(run) {
  return (run.lesson ??= {})
}
function learn(w) {
  const run = w.run
  if (!run.rookie || run.gate) return
  const l = lesson(run),
    p = w.player
  if (w.stats.damage > 0) l.line = true
  // a full CHARGE let go as a swing (a hit taken while holding does not count)
  if (l.armed && p.st !== 'charge' && p.atk?.kind === 'charge') l.full = true
  l.armed = p.st === 'charge' && p.chargeLvl === 2
  if (w.stats.sweetHomer || w.fx.some((f) => f.type === 'text' && f.text === 'SWEET SPOT')) l.sweet = true
  if (w.stats.homer || run.homers) l.homer = true
  if (w.stats.reflect) l.reflect = true
  // in the air as the quake lands
  if (p.z > 0 && w.hazards.some((h) => h.kind === 'quakeTell' && h.life > h.t && h.life - h.t < 0.1))
    l.jump = true
}

// Threats and moving stage devices keep priority. New moves also reach
// a player coming back with a v4 profile, once, without a modal lesson.
function fightTip(game, w) {
  if (w.player.st === 'clinch' && w.player.t < 0.34)
    return { text: btn(game, 'b') + '  점프 탈출!', col: C.cyan, fill: 1 - w.player.t / 0.34 }
  const basic = w.run.rookie && !w.run.gate
  const moves =
    w.belt &&
    !w.run.stage &&
    !w.boss &&
    (w.run.batTips || w.run.rallyTips || w.run.weaveTips || w.run.signatureTip)
  if (w.phase !== 'fight' || (!basic && !moves) || w.player.dying || gimPlate(w)) return
  const p = w.player,
    a = btn(game, 'a'),
    l = lesson(w.run)
  // A demonstration is most useful while the three bodies are in
  // position. Do not let the later general tips overwrite this cue.
  if (
    w.room.opener &&
    w.wave === 1 &&
    w.belt?.edition >= 6 &&
    w.time - w.belt.started < 5.65 &&
    !w.run.tally.bank &&
    w.enemies.some((e) => e.type === 'jeung' && !e.dead) &&
    p.st !== 'charge' &&
    !p.relay
  )
    return { text: a + '  ▶  ↓+' + btn(game, 'c') + '  ▶  ' + a + '  옆으로 꺾기', col: C.gold }
  // a threat on screen goes first
  if (basic && !l.jump && w.boss && w.hazards.some((h) => h.kind === 'quakeTell' && h.life > h.t))
    return { text: btn(game, 'b') + '  JUMP!', col: C.cyan }
  if (basic && !l.reflect && !w.boss && w.shots.some((s) => s.owner !== 'p' && s.reflect && !s.gone))
    return { text: a + '  JUST HIT', col: C.cyan }
  if (w.belt?.fork || w.belt?.orb || w.belt?.hunt) return
  // A single line a few seconds into each early pack. It expires
  // even when the player ignores the suggestion. Never delay a wave.
  if (moves) {
    const elapsed = w.time - w.belt.started
    if (w.landmark && !w.landmark.spent && w.landmark.t < 3.5) return
    if ((w.belt.receipt && w.time - w.belt.receipt.t < 1.6) || p.relay?.until > w.time) return
    if (elapsed > 1.25 && elapsed < 5.65 && p.st !== 'charge') {
      const n = w.belt.index
      if (w.run.signatureTip === w.run.char && n === (w.run.batTips ? 3 : 1)) {
        if (p.sheet === 'sori' && !w.run.tally.echoHits)
          return { text: a + ' 적중  ·  금빛에 다시 ' + a + '  옆줄까지 울리기', col: '#ffb6e4' }
        if (p.sheet === 'gangsoe' && !w.run.tally.ssireum)
          return { text: a + ' 적중  ·  앞+' + a + ' 잡고 ↓+' + a + '  메치기', col: C.gold }
      }
      if (w.run.weaveTips) {
        const c = btn(game, 'c')
        if (n === (w.run.batTips || w.run.rallyTips ? 7 : 2) && !w.run.tally.pivot)
          return { text: a + ' 적중  ·  ' + c + '  적을 넘고 금빛에 ' + a, col: C.cyan }
        if (n === 8 && !w.run.tally.bank)
          return { text: a + ' 적중  ·  ↓+' + c + '  옆으로 피하고 ' + a, col: C.gold }
        if (n === 12 && !w.run.tally.reentry)
          return { text: a + ' 적중  ·  뒤+' + c + '  물러섰다가 ' + a, col: C.cyan }
      }
      if (w.run.rallyTips) {
        if (n === 1 && !w.run.batTips && !w.run.tally.hooks)
          return { text: '첫 타 적중  ·  뒤 + ' + a + '  적 모으기', col: C.cyan }
        if (n === 2 && !w.run.batTips && !w.run.tally.vaults)
          return { text: '적중 뒤  ' + btn(game, 'b') + '  넘어차기', col: C.gold }
        if (n === 5 && !w.run.tally.hooks)
          return { text: '첫 타 적중  ·  뒤 + ' + a + '  적 모으기', col: C.cyan }
        if (n === 6 && !w.run.tally.vaults)
          return { text: '적중 뒤  ' + btn(game, 'b') + '  넘어차기', col: C.gold }
        if (n === 9 && !w.run.tally.volleys)
          return { text: '공중 추격 뒤  ↑ + ' + a + '  한 번 더', col: C.cyan }
        if (n === 10 && !w.run.tally.rebats)
          return { text: '공중 추격 뒤  ↓ + ' + a + '  튕기면 ' + a, col: C.gold }
      }
      if (!w.run.batTips) return
      if (w.belt.index === 1 && !w.run.tally.launches)
        return { text: a + ' 적중 뒤  ↑ + ' + a + '  띄우기', col: C.cyan }
      if (w.belt.index === 2 && !w.run.tally.spikes)
        return { text: '적이 뜨면  ' + a + '  두 번  공중 추격', col: C.gold }
      if (w.belt.index === 3 && !w.run.tally.sweeps)
        return { text: a + ' 적중 뒤  ↓ + ' + a + '  뒤까지 회전', col: C.cyan }
      if (
        w.belt.index === 4 &&
        p.sp >= 100 &&
        !['comet', 'doublecut', 'ribbon', 'ram'].some((k) => w.run.tally[k])
      )
        return { text: a + ' 길게  보랏빛에 떼기  SP -1', col: '#f0b6ff' }
    }
  }
  if (!basic || (p.st === 'charge' && p.focus > 0)) return
  if (w.run.stage || w.boss || l.homer || (w.belt && (w.belt.index > 0 || w.phaseT > 8))) return
  if (p.st === 'charge') {
    // the bar runs to the flash; the flash is the SWEET SPOT, and a late release still swings big
    const fill = Math.min(1, p.charge / 0.8)
    if (p.chargeLvl < 2)
      return { text: l.full ? 'RELEASE ON FLASH' : a + ' HOLD  CHARGE', col: C.cream, fill }
    const sweet = sweetAtRelease(p, w.b, 1 / 60)
    return {
      text: sweet ? 'RELEASE!  SWEET SPOT' : '완충  ·  ' + a + ' 떼기',
      col: sweet ? C.gold : C.cyan,
      fill,
    }
  }
  if (w.room.opener && !w.area && w.phaseT < 3 && !l.line && !p.atk)
    return { text: a + ' HOLD  CHARGE', col: C.gold }
  if (!l.line) return { text: '↑↓ LINE UP  ' + a, col: C.cyan }
  if (!l.full) return { text: a + ' HOLD  CHARGE', col: C.gold }
  if (!l.sweet) return { text: 'RELEASE ON FLASH  SWEET SPOT', col: C.gold }
  return { text: 'FULL CHARGE K.O.  HOME RUN!', col: C.gold }
}
