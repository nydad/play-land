// CONTINUE countdown, GAME OVER, hi-score initials and the dawn ending.
import * as g from '../core/gfx.js'
import { W, H, ZOOM, clamp, pad, commas, fmtTime, dayDate } from '../core/util.js'
import { panel, hints, HI_TITLE, RANKS, C } from '../view/ui.js'
import { inside, letterTap, ASK, asked } from '../core/taps.js'
import { addHi, rankOf, dayOf } from '../save.js'
import { CHARACTERS, ROSTER } from '../data/characters.js'
import { paletteOf, owned } from '../data/palettes.js'
import { drawWorld } from '../view/world.js'
import { shownClock } from '../view/hud.js'
import { LIGHT } from '../view/streetscape.js'
import { STAGES } from '../data/stages.js'
import { featById, featPrize, lockedIds } from '../data/feats.js'
import { nextPrice } from '../data/upgrades.js'
import { ENEMIES } from '../data/enemies.js'
import { segDigit } from './map.js'
import { pressStart } from './title.js'
import * as flow from './flow.js'

export class Continue {
  constructor(fight) {
    this.fight = fight
    this.run = fight.run
    this.n = 9
    this.i = Math.max(0, ROSTER.indexOf(this.run.char))
    this.t = 0
  }
  enter(game) {
    game.music(null)
    game.sfx('warn')
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    // Changing the highlighted batter is free and never restarts the clock.
    // Confirm in place. No return to the title, map or stage entrance.
    const tap = inp.pointer
    let clicked = false
    if (this.t > 0.5) {
      let next = this.i
      if (inp.pressed.left || inp.pressed.right)
        next = (this.i + (inp.pressed.left ? -1 : 1) + ROSTER.length) % ROSTER.length
      if (tap) {
        if (tap.y >= 48 && tap.y < 163 && tap.x >= 16 && tap.x < 464) {
          next = Math.floor((tap.x - 16) / 112)
          clicked = next === this.i
        } else clicked = inside(tap, START)
      }
      if (next !== this.i) {
        this.i = next
        game.sfx('move')
      }
    }
    if (this.t > 0.5 && (inp.pressed.ok || inp.pressed.a || clicked)) {
      game.sfx('coin')
      game.sfx('ready')
      const id = ROSTER[this.i]
      const color = game.save.color?.[id]
      this.fight.revive(id, owned(game.save.colors, id).includes(color) ? color : null)
      // Profile totals are banked once, alongside kills and homers, by flow.finalize.
      return flow.resume(game, this.fight)
    }
    // a tap has nothing to hold: the first one on GIVE UP asks, a second one ends the run
    if (inp.tapped === 'back' && this.t > 0.5) {
      if (asked(this.sure)) return flow.gameOver(game, this.run)
      this.sure ||= ASK
      game.sfx('deny')
    } else if (tap || inp.any) this.sure = 0
    else this.sure = Math.max(0, (this.sure || 0) - 1 / 60)
    // on keys GIVE UP is held, so a stray Esc never ends the run; a key already down when the
    // screen came up (X is jump) does not count until it is pressed again
    this.arm = inp.held.back && (this.arm || inp.pressed.back)
    this.give = this.arm ? (this.give || 0) + 1 / 60 : Math.max(0, (this.give || 0) - 2 / 60)
    if (this.give >= GIVE_UP) return flow.gameOver(game, this.run)
    // tapping jump/dodge speeds the count down, like the real thing (not the GIVE UP key: X is jump too)
    this.clock =
      (this.clock || 0) + 1 / 60 + ((inp.pressed.b || inp.pressed.c) && !inp.pressed.back ? 0.25 : 0)
    const n = 9 - Math.floor(this.clock)
    if (n !== this.n) {
      this.n = n
      if (n >= 0) game.sfx('blip')
    }
    if (this.n < 0) flow.gameOver(game, this.run)
  }
  draw(game) {
    drawWorld(this.fight.w, { shake: false, quiet: true })
    g.alpha(0.8)
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    const next = this.run.continues + 1
    const relief = this.run.relief(next)
    const cheer = this.run.cheerAt(next)
    const n = Math.max(0, this.n)
    panel(12, 8, 456, 240, { line: C.line })
    g.text('CONTINUE?', 24, 14, { f: 'l', s: 2, c: C.cream, ol: C.ink })
    const pulse = (this.clock || 0) % 1 < 0.12
    // the credit this coin buys: the first was GAME START, and the ending counts them the same
    g.text('CREDIT ' + pad(next + 1, 2), W - 76, 15, { f: 'm', align: 'right', c: C.dim })
    g.text('SCORE RESET', W - 76, 29, { f: 'm', align: 'right', c: C.dim })
    g.text(String(n), W - 45, pulse ? 3 : 6, { f: 'xl', s: 2, c: n <= 3 ? C.red : C.gold, align: 'center' })
    const pick = CHARACTERS[ROSTER[this.i]]
    for (const [i, id] of ROSTER.entries()) {
      const ch = CHARACTERS[id],
        x = 20 + 112 * i,
        sel = i === this.i
      const c = game.save.color?.[id]
      const pal = paletteOf(
        id,
        id === this.run.char ? this.run.color : owned(game.save.colors, id).includes(c) ? c : null
      )
      const tint = sel ? ch.tint : C.dim
      g.rect(x, 48, 104, 114, sel ? '#2b1b3f' : '#130f27')
      g.box(x, 48, 104, 114, sel ? tint : C.line)
      g.rect(x + 1, 49, 102, 2, sel ? tint : C.line)
      g.ellipse(x + 52, 132, 31, 4, '#09061a')
      const bob = sel ? Math.floor(this.t * 2) % 2 : 0
      g.sprHue(ch.sheet + ':0', x + 52, 133 + bob, pal, { scale: 0.62, alpha: sel ? 1 : 0.71, flip: i > 1 })
      if (id === this.run.char) {
        g.rect(x + 2, 51, 21, 11, tint)
        g.text('1P', x + 12, 51, { f: 's', c: C.ink, align: 'center' })
      }
      g.text(ch.name + ' · ' + ch.role, x + 52, 139, { f: 'l', c: tint, align: 'center' })
    }
    g.text((pick.id === this.run.char ? '계속' : '교대') + '  ·  ' + pick.cue, W / 2, 168, {
      f: 'm',
      c: pick.tint,
      align: 'center',
    })
    pressStart(game, W / 2, 183, Math.round(this.t * 60))
    const help = cheer ? '  ·  받는 피해 -' + cheer + '%' + (relief ? '  ·  예비 선수 +' + relief : '') : ''
    g.text('BEST CREDIT ' + commas(this.run.best) + ' KEPT' + help, W / 2, 212, {
      f: 's',
      c: C.dim,
      align: 'center',
    })
    const gate = gateLine(this.run, game.save)
    g.text(gate?.[0] || '진행 위치와 장비 유지', W / 2, 228, {
      f: 'm',
      c: gate?.[1] || C.dim,
      align: 'center',
    })
    const quit = game.touchMode ? ['TAP AGAIN', 'GIVE UP'] : ['GIVE UP?', 'HOLD TO GIVE UP']
    hints(game, [
      ['lr', 'SELECT'],
      ['ok', 'CONTINUE'],
      this.sure > 0 ? ['back', quit[0], asked(this.sure) ? C.red : C.dim] : ['back', quit[1]],
    ])
    // the hold fills a red bar under its label
    if (this.give > 0) {
      const [x0, , bw] = game.taps.find((k) => k.b === 'back').box
      g.rect(x0, H - 3, bw, 2, '#3a1020')
      g.rect(x0, H - 3, Math.round(bw * Math.min(1, this.give / GIVE_UP)), 2, C.red)
    }
  }
}
const GIVE_UP = 0.6 // seconds the GIVE UP key is held on CONTINUE
const START = [130, 176, 220, 34] // PRESS START, as a tap

// How the next GATE opens, while this run can still open it; 'GATE 2 CLOSES' on the coin that
// shuts it. Nothing before a first clear (GATE is a word nobody has met by then, and a count of
// CONTINUEs reads as a limit on them), nor once the GATE is shut or already open.
export function gateLine(run, save) {
  const next = run.gate + 1
  if (!save?.clears || run.daily || next > 10 || (save.gateMax || 0) >= next) return null
  const limit = run.gate >= 8 ? 0 : 2
  const after = run.continues + 1
  if (after <= limit)
    return [`GATE ${next} OPENS  ·  ${limit} CONTINUES OR FEWER`, after < limit ? C.dim : C.gold]
  return after === limit + 1 ? ['GATE ' + next + ' CLOSES', C.red] : null
}

// GAME OVER stays on the street the run ended on: the ghosts as they stood, the batter on the
// floor in a pool of light. The band underneath says what the run paid and asks for another.
const TOP = 20, // the picture's rows: the sky ends where the HUD was
  BAND = 206,
  FLOOR = 191 // the batter's feet, whatever lane she fell in
// The street without its calls to a player: no pitch in the air or plate to stand on, no charms on
// offer, no marks on the floor for a blow. A view over w, which stays as it was. The batter is out
// of it too: she is drawn on her own, over whoever stood in front.
const TELLS = new Set(['lane', 'mark', 'reach', 'slam', 'pillar', 'quakeTell', 'shock', 'drumring'])
export function asLeft(w, cam = w.cam) {
  return Object.assign(Object.create(w), {
    cam,
    phase: 'over',
    boss: null,
    player: Object.assign(Object.create(w.player), { st: 'out' }),
    belt: w.belt && { ...w.belt, orb: null, hunt: null },
    pickups: w.pickups.filter((k) => !k.pair),
    hazards: w.hazards.filter((h) => !TELLS.has(h.kind)),
    shots: w.shots.filter((s) => s.kind !== 'yagwang'),
    fx: [], // the smear of her last swing, the dust of her last step
    slow: 0,
    drive: null,
  })
}
export class GameOver {
  constructor(run, w) {
    this.run = run
    this.w = w || null
    this.t = 0
  }
  enter(game) {
    game.music('gameover')
    game.lastScore = this.run.score
    const s = game.save
    this.goal = nextPrice(s, lockedIds(s.feats, s.scout).length)
  }
  // The street is still, so it is drawn once, with the camera brought round to the batter: clear
  // of both edges and above the band, whichever corner she fell in. The scenery starts at 0 and
  // stops a little way past a boss arena; the rooms of an old route run have none to spare.
  shoot(w) {
    const p = w.player,
      cam = w.cam
    let { x, y } = cam
    if (w.belt) {
      x = p.x - clamp((p.x - x) * ZOOM, 118, W - 118) / ZOOM
      x = clamp(x, 0, w.arena ? cam.x + 17 : Infinity)
      y = p.y - FLOOR / ZOOM
    }
    drawWorld(asLeft(w, { ...cam, x, y }), { shake: false, quiet: true })
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    c.getContext('2d').drawImage(g.canvas, 0, 0)
    return {
      c,
      x: clamp(Math.round((p.x - x) * ZOOM), 72, W - 72),
      y: Math.min(FLOOR, Math.round((p.y - y) * ZOOM)),
      flip: p.dir < 0,
      shade: w.mod === 'blackout' ? 0.2 : 0.62, // the lights are out there already
    }
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    if (this.t < 1.5) return
    if (inp.pressed.back) {
      game.sfx('back')
      return flow.afterGameOver(game, this.run)
    }
    const again = !!(inp.pressed.ok || inp.pressed.a || inp.pointer)
    if (again) game.sfx('coin')
    if (again || this.t > 9) flow.afterGameOver(game, this.run, again)
  }
  drawStreet() {
    const { c, x, y, flip, shade } = this.street
    const run = this.run,
      ctx = g.ctx
    ctx.drawImage(c, 0, TOP, W, BAND - TOP, 0, TOP, W, BAND - TOP)
    g.alpha(shade)
    g.rect(0, TOP, W, BAND - TOP, C.ink)
    g.alpha(1)
    // the light: three hard-edged steps
    for (const [rx, ry, a] of [
      [104, 27, 0.25],
      [88, 21, 0.35],
      [70, 15, 0.45],
    ]) {
      ctx.save()
      ctx.beginPath()
      for (let j = -ry; j < ry; j++) {
        const h = Math.round(rx * Math.sqrt(1 - ((j + 0.5) / ry) ** 2)),
          row = y - 5 + j
        if (row < BAND) ctx.rect(x - h, row, h * 2, 1)
      }
      ctx.clip()
      ctx.globalAlpha = a
      ctx.drawImage(c, 0, 0)
      ctx.globalAlpha = 0.09
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = LIGHT[run.stage]
      ctx.fillRect(0, 0, W, H)
      ctx.restore()
    }
    g.ellipse(x, y - 1, 58, 4, 'rgba(5,4,14,0.6)')
    g.sprHue(CHARACTERS[run.char].sheet + ':14', x, y, paletteOf(run.char, run.color), { flip })
  }
  draw(game) {
    if (this.w) this.street ??= this.shoot(this.w)
    g.rect(0, 0, W, H, C.ink)
    if (this.street) this.drawStreet()
    const run = this.run
    const txt = 'GAME OVER'
    const n = Math.min(txt.length, Math.floor(this.t * 8))
    const x = Math.round(W / 2 - (g.measure(txt, 'l') * 3) / 2)
    g.text(txt.slice(0, n), x, 27, { f: 'l', s: 3, c: C.red, ol: C.ink })
    if (this.t < 1.2) return
    const mid = (s, y, f, c) => g.text(s, W / 2, y, { f, c, align: 'center', ol: C.ink })
    // the best of the day takes the label's place, blinking, and turns the score gold
    const label = run.dayBest ? 'NEW BEST ' : run.continues ? 'BEST CREDIT ' : 'SCORE '
    const score = pad(run.best, 8),
      o = { f: 'l', c: run.dayBest ? C.gold : C.cream, ol: C.ink }
    const lx = Math.round((W - g.measure(label + score, 'l')) / 2)
    if (!run.dayBest || this.t % 0.9 < 0.6) g.text(label, lx, 81, o)
    g.text(score, lx + g.measure(label, 'l'), 81, o)
    // the clock the HUD stopped on (it ticks inside a room), so the two never disagree
    const day = run.daily ? 'DAILY ' + dayDate(dayOf(run), false) + '  ·  ' : ''
    mid(day + 'STAGE ' + (run.stage + 1) + '  ·  ' + untilDawn(shownClock(run)), 98, 'm', C.cream)
    let y = 111 // three of them end above the batter, the widest one too
    for (const id of run.gotFeats.slice(0, 3)) {
      mid('★ ' + featById[id].en + '  ·  ' + featPrize(featById[id]), y, 'm', C.gold)
      y += 12
    }
    this.drawBand(game)
  }
  // what the run paid, and how far that goes toward the next thing in DOJO
  drawBand(game) {
    const { goal, run } = this
    const have = game.save.soul
    const y = BAND + 6
    const paid = '+' + (run.soul || 0) + ' MERIT'
    if (goal) {
      const ready = have >= goal.cost
      const label = goal.en + '  ' + (ready ? 'READY' : have + '/' + goal.cost)
      const at = [paid, 'DOJO', label].map((s) => g.measure(s, 'm'))
      let x = Math.round((W - (at[0] + 24 + at[1] + 8 + 142 + 8 + at[2])) / 2)
      g.text(paid, x, y, { f: 'm', c: C.cyan })
      g.text('DOJO', (x += at[0] + 24), y, { f: 'm', c: C.dim })
      g.rect((x += at[1] + 8), y + 3, 142, 7, C.line)
      g.rect(x + 1, y + 4, Math.round(140 * Math.min(1, have / goal.cost)), 5, ready ? C.gold : C.cyan)
      g.text(label, x + 150, y, { f: 'm', c: ready ? C.gold : C.cream })
    } else g.text(paid + '  ·  TOTAL ' + have, W / 2, y, { f: 'm', c: C.cyan, align: 'center' })
    if (this.t < 1.5) return
    // a finger needs the room between it and the TITLE key
    pressStart(game, W / 2, BAND + (game.touchMode ? 19 : 23), Math.round((this.t - 1.5) * 60))
    hints(game, [['back', 'TITLE']])
  }
}

// how far the sun still is from the night clock (sunrise is 05:47)
function untilDawn(clock) {
  const [h, m] = clock.split(':').map(Number)
  const left = 5 * 60 + 47 - (h * 60 + m)
  if (left <= 0) return '해 뜨는 중'
  const hh = Math.floor(left / 60),
    mm = left % 60
  return '해 뜨기 ' + (hh ? hh + '시간' + (mm ? ' ' : '') : '') + (mm ? mm + '분' : '') + ' 전'
}

// the row a run puts in the HI-SCORE table; flow.finalize keeps it as save.pendingHi until named
export function hiRow(run, won = !!run.won) {
  return {
    score: run.best,
    stage: won ? 7 : run.stage + 1,
    char: run.char,
    cc: won && run.continues === 0,
    gate: run.gate,
  }
}

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?♥ '
export class NameEntry {
  constructor(row) {
    // a Run still works (dev tools open this scene with one)
    this.row = typeof row.clock === 'function' ? hiRow(row) : row
    this.letters = null
    this.pos = 0
    this.t = 0
    this.done = false
  }
  enter(game) {
    game.music('ending')
    const last = (game.save.lastName || 'AAA').padEnd(3, 'A').slice(0, 3)
    this.letters = [...last].map((ch) => Math.max(0, ABC.indexOf(ch)))
    this.rank = rankOf(game.save, this.row.score)
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    if (this.done) {
      // the table comes up on the row the name went in at
      if (this.t > 1.2 || inp.pressed.ok) flow.title(game, { scores: this.rank })
      return
    }
    const L = this.letters
    if (inp.pressed.up) L[this.pos] = (L[this.pos] + 1) % ABC.length
    if (inp.pressed.down) L[this.pos] = (L[this.pos] - 1 + ABC.length) % ABC.length
    if (inp.pressed.left) this.pos = Math.max(0, this.pos - 1)
    if (inp.pressed.right) this.pos = Math.min(2, this.pos + 1)
    if (inp.pressed.up || inp.pressed.down || inp.pressed.left || inp.pressed.right) game.sfx('move')
    // The cabinet way: the stick picks the letter, the button takes it. Letters are never typed:
    // half the keyboard is the pad (Z is NEXT, WASD the stick), so a typed name came out mangled.
    if (inp.typed.includes('Backspace')) this.pos = Math.max(0, this.pos - 1)
    if (inp.pointer) {
      const hit = letterTap(inp.pointer, { x0: W / 2 - 47, pitch: 30, y: 104, h: 34, pos: this.pos })
      if (hit) {
        this.pos = hit.i
        L[hit.i] = (L[hit.i] + hit.d + ABC.length) % ABC.length
        game.sfx('move')
      }
    }
    if (inp.pressed.ok || inp.pressed.a) {
      if (this.pos < 2) {
        this.pos++
        game.sfx('select')
      } else this.pos = 3
    }
    if (this.pos >= 3) this.submit(game)
  }
  submit(game) {
    const name = this.letters.map((i) => ABC[i]).join('')
    addHi(game.save, { name, ...this.row })
    delete game.save.pendingHi
    game.save.lastName = name
    game.persist()
    game.sfx('cheer')
    game.sfx('entry')
    this.done = true
    this.t = 0
  }
  draw(game) {
    g.rect(0, 0, W, H, C.ink)
    g.plate('nightmap', 0, 0, 0.2)
    // the table's own name, and the row this score takes in it
    g.text(HI_TITLE, W / 2, 30, { f: 'xl', c: C.gold, align: 'center', ol: C.ink })
    g.text(RANKS[this.rank] + '  ' + pad(this.row.score, 8), W / 2, 70, {
      f: 'l',
      c: C.cream,
      align: 'center',
    })
    const x0 = W / 2 - 45
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * 30
      const sel = i === this.pos && !this.done
      g.rect(x, 104, 26, 34, sel ? '#2a1c48' : C.panel)
      g.box(x, 104, 26, 34, sel ? C.gold : C.line)
      g.text(ABC[this.letters[i]], x + 13, 110, { f: 'xl', s: 1, c: sel ? C.gold : C.cream, align: 'center' })
      // a finger reaches every letter's arrows; the stick has one letter in hand
      if (sel || (game.touchMode && !this.done)) {
        g.text('▲', x + 13, 94, { f: 's', c: sel && game.touchMode ? C.gold : C.dim, align: 'center' })
        g.text('▼', x + 13, 142, { f: 's', c: sel && game.touchMode ? C.gold : C.dim, align: 'center' })
      }
    }
    if (this.done) return g.text('SEE YOU TOMORROW NIGHT', W / 2, 180, { f: 'l', c: C.cyan, align: 'center' })
    g.text('ENTER YOUR INITIALS', W / 2, 164, { f: 'm', c: C.cream, align: 'center' })
    // the stick, then the button, and the button's name says when it ends (END on the third letter)
    hints(game, [
      ['ud', 'LETTER'],
      ['lr', 'MOVE'],
      ['ok', this.pos < 2 ? 'NEXT' : 'END'],
    ])
  }
}

// The ending, about 35 seconds: the last home run, sunrise, the results along the bottom, a
// staff roll down the left while the slugger keeps the right, THE END. The roll moves one whole
// pixel a frame (three while ATTACK is held) and stops with the six faces in the middle; the
// ending's last beats are timed from that stop.
const E = { dawn: 240, words: 300, results: 600, roll: 900 }
const CAPTION = '마지막 한 방.' // typed under the last swing
// The home-run shot on the S5 roof plate (720x405, drawn 1:1): the frames of the swing and the hit,
// how far the view starts below the sky, the plate's x at the left edge, the moon (centre, radius)
// and the ball's curve, all in plate pixels.
const HOMER = {
  launch: 18,
  hit: 140,
  oy: 110,
  ox: 50,
  moon: [263, 48, 49],
  path: [
    [80, 380],
    [110, 110],
    [263, 50],
  ],
}
// Taejin's shot is taller than the others: the still's rows at the top of the window, first his face
// and the bat, last the ball in the broken moon
const PAN = { story_jin: [470, 96] }
const HOLD = 180 // frames the stopped roll holds before THE END
// One system all the way down: the role in dim English capitals, then the name as it is written,
// then (small, cream) how it was made. PLAY LAND made everything, so it is named once; the art
// line says the art was generated and then pixel-edited, as the README does.
const ROLL = [
  ['GHOST SLUGGER', 'l', C.gold],
  ['고스트 슬러거', 'm', C.cream],
  [''],
  ['DESIGN · PROGRAM · ART · SOUND', 's', C.dim],
  ['PLAY LAND', 'm', C.cream],
  ['GENERATED ART · PIXEL EDIT', 's', C.cream],
  ['4-CHANNEL CHIP SYNTH', 's', C.cream],
  [''],
  ['FONTS', 's', C.dim],
  ['Galmuri', 'm', C.cream],
  ['Lee Minseo', 's', C.cream],
  ['Black Han Sans', 'm', C.cream],
  ['The Black Han Sans Project Authors', 's', C.cream],
  ['SIL Open Font License 1.1', 's', C.dim],
  [''],
  [''],
  ["TONIGHT'S LINEUP", 's', C.dim],
]
const LINE_H = { l: 16, m: 13, s: 11, '': 8 }
const FACE_ROWS = 3,
  FACE_H = 118
// the roll's window: it ends 9 px above the results panel's title tab (y 207), and its last rows
// sink into the shade, so no line is ever sliced against ONE CREDIT CLEAR
const ROLL_H = 198
const ROLL_SHADE = 212 // the shade behind it runs on down to the panel

export class Ending {
  constructor(run) {
    this.run = run
    run.won = true
    this.f = run.lastPitch ? HOMER.launch : 0
    this.typed = 0
    this.rollY = 0
    // the roll stops with the last face row and the GATE line (14 below it, 16 tall) inside the
    // window, 12 px off its bottom
    let h = 0
    for (const [t, f] of ROLL) h += LINE_H[t ? f : '']
    this.rollStop = h + FACE_ROWS * FACE_H + 14 + 16 + 12
    this.E = { ...E, end: E.roll + this.rollStop + HOLD }
    this.E.next = this.E.end + 240
  }
  enter(game) {
    game.music('ending')
    game.lastScore = this.run.score
    // a slugger who has seen it before may cut to THE END
    this.canSkip = game.save.clears > 1
    // GATE n OPEN only on the clear that opened it: the profile remembers the last gate it named
    const s = game.save
    const shown = s.gateShown ?? s.gateMax - 1
    this.gateOpened = !this.run.daily && s.gateMax === this.run.gate + 1 && shown < s.gateMax
    if (this.gateOpened) {
      s.gateShown = s.gateMax
      game.persist()
    }
  }
  update(game) {
    const inp = game.input
    const E = this.E
    const f = ++this.f
    if (f === HOMER.launch && !this.run.lastPitch) game.sfx('homerun')
    // the stand-in shot's moon bursts on screen; the painted stills break it in the picture
    if (f === HOMER.hit && !this.still) game.sfx('burst')
    if (f === E.dawn) game.sfx('dawn')
    // the alarm clock lights a digit at a time, then the bell
    if (f >= E.words && f <= E.words + 18 && (f - E.words) % 6 === 0) game.sfx('seg')
    if (f === E.words + 24) game.sfx('gong')
    if (f >= E.results && f < E.results + 8 * 10 && (f - E.results) % 10 === 0) game.sfx('tally')
    if (f === E.end) game.sfx('gong')
    // the caption types itself
    const cap = CAPTION
    const n = Math.max(0, Math.min(cap.length, Math.floor((f - (this.still ? 45 : HOMER.hit)) / 3)))
    if (n > this.typed) game.sfx('blip')
    this.typed = n
    // the roll: one pixel a frame, three while ATTACK is held, then it holds
    if (f >= E.roll && this.rollY < this.rollStop) {
      this.rollY = Math.min(this.rollStop, this.rollY + (inp.held.a ? 3 : 1))
      // held ATTACK gets there early: the hold still runs in full
      if (this.rollY === this.rollStop) this.f = Math.max(this.f, E.end - HOLD)
    }
    if (this.canSkip && f > 60 && f < E.end && inp.pressed.ok) this.f = E.end - 1
    if (f > E.next && (inp.pressed.ok || inp.pressed.a || inp.pointer)) flow.afterGameOver(game, this.run)
  }
  draw(game) {
    const run = this.run
    const E = this.E
    const f = this.f
    g.rect(0, 0, W, H, C.ink)
    if (f < E.dawn) return this.drawHomer(game)
    const still = CHARACTERS[run.char].dawn
    g.plate(still, 0, 0)
    // a run in a 2P colour wears it here too: the still's jacket layer (keyart.mjs), dyed
    const pal = paletteOf(run.char, run.color)
    if (pal) g.imageHue(still + '_jk', 0, 0, pal)
    // the white of the last swing burns off into the morning
    if (f < E.dawn + 40) {
      g.alpha(1 - (f - E.dawn) / 40)
      g.rect(0, 0, W, H, '#ffffff')
      g.alpha(1)
    }
    const words = f >= E.words && f < E.roll + 40
    if (words) {
      // the same red alarm clock as the stage cards, in its own black case; it snaps on, and
      // only fades when the roll takes the left side
      g.alpha(Math.min(1, (E.roll + 40 - f) / 30))
      g.rect(14, 16, 160, 62, C.ink)
      g.box(14, 16, 160, 62, C.line)
      const digits = [0, 5, 4, 7]
      ;[24, 56, 108, 140].forEach((x, i) => segDigit(x, 24, digits[i], f >= E.words + i * 6))
      if (f >= E.words + 24 && Math.floor(f / 30) % 2 === 0) {
        g.rect(92, 36, 4, 4, '#ff3a48')
        g.rect(92, 54, 4, 4, '#ff3a48')
      }
      // both lines on ink strips of their own length, hung from the clock's case and clear of the
      // sun: the morning behind them is as bright as they are
      const line = (t, y, h, font) => {
        g.rect(14, y, g.measure(t, font) + 20, h, C.ink)
        g.text(t, 24, y + 1, { f: font, c: C.cream })
      }
      if (f > E.words + 40) line('해가 떴다. 중계 끝.', 79, 18, 'l')
      if (f > E.words + 90) line('"' + CHARACTERS[run.char].after + '"', 95, 14, 'm')
      g.alpha(1)
    }
    if (f >= E.roll && f < E.end + 30) this.drawRoll(game)
    // on a phone the panel stands 5 px up, clear of the NEXT key
    if (f >= E.results) g.offset(0, game.touchMode ? -5 : 0, () => this.drawResults(game))
    if (f >= E.end) {
      const im = g.img.theend
      const k = f - E.end
      if (im) {
        const sc = [1.5, 1.2, 1.05][k] || 1
        g.imageFx('theend', 168 - (im.width * sc) / 2 + 30, 92 - (im.height * sc) / 2, {
          w: im.width * sc,
          h: im.height * sc,
          flash: k < 2 ? 0.6 : 0,
        })
      }
      if (k > 30)
        g.text('THANK YOU FOR PLAYING', 198, 124, { f: 's', c: C.cream, align: 'center', ol: C.ink })
    }
    if (f > E.next) hints(game, [['ok', 'NEXT']])
  }
  // The last swing, letterboxed, one white frame on the swing. Each slugger has his or her own
  // painted shot (scripts/story.mjs), in the run's 2P colour, panned from the slugger up to the
  // ball breaking the moon. Until it has streamed in, a shared shot with no one in it stands in
  // (drawRoof).
  drawHomer(game) {
    const f = this.f
    const E = this.E
    const top = 30,
      win = H - 60
    const name = CHARACTERS[this.run.char].finish
    this.still = !!g.img[name]
    if (this.still) this.drawStill(name, top, win)
    else this.drawRoof(top, win)
    if (f < 10) g.ditherFade(1 - f / 10)
    if (f === 18 || f === 19) {
      g.alpha(f === 19 ? 0.5 : 0.8)
      g.rect(0, 0, W, H, '#ffffff')
      g.alpha(1)
    }
    // out into the morning: the frame bleaches to white
    if (f > E.dawn - 30) {
      g.alpha((f - (E.dawn - 30)) / 30)
      g.rect(0, 0, W, H, '#ffffff')
      g.alpha(1)
    }
    g.rect(0, 0, W, top, C.ink)
    g.rect(0, H - top, W, top, C.ink)
    // the place the shot shows: the stills are the last stage's palace roofs, the stand-in its roof
    const place = this.still
      ? STAGES[STAGES.length - 1].name
      : STAGES.find((s) => s.bossPlate === 'roof').name
    if (f > 30) g.text('05:46  ' + place, 12, H - top + 5, { f: 's', c: C.red })
    g.text(CAPTION.slice(0, this.typed), 12, H - top + 15, { f: 'm', c: C.cream })
  }
  drawStill(name, top, win) {
    const f = this.f
    const im = g.img[name]
    const range = Math.max(0, im.height - win)
    const [from, to] = PAN[name] || [range, 0]
    const dawn = this.E.dawn
    // a short panel drifts all the way; the tall one holds on the swing, then runs up after the ball
    let t = f / dawn
    if (PAN[name]) {
      const u = Math.min(1, Math.max(0, (f - HOMER.launch - 14) / (dawn - 90)))
      t = u * u * (3 - 2 * u)
    }
    const x = Math.round((W - im.width) / 2),
      y = top - Math.round(from + (to - from) * t)
    g.ctx.save()
    g.ctx.beginPath()
    g.ctx.rect(0, top, W, win)
    g.ctx.clip()
    g.image(name, x, y)
    const pal = paletteOf(this.run.char, this.run.color)
    if (pal) g.imageHue(name + '_jk', x, y, pal)
    g.ctx.restore()
  }
  // The stand-in: the same shot for either slugger and no one in it, the ball over the skyline
  // (the S5 roof's night, at the fight's own pixel size) into the red moon. The view tilts up after
  // the ball; the moon breaks white on the hit and its red drains off.
  drawRoof(top, win) {
    const f = this.f
    const ease = (t) => 1 - (1 - t) ** 2
    const t = Math.min(1, Math.max(0, (f - HOMER.launch) / (HOMER.hit - HOMER.launch)))
    // plate rows shown: from the roof's edge up to the sky as the ball climbs
    const oy = Math.round(HOMER.oy * (1 - (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2)))
    const sx = (x) => Math.round(x - HOMER.ox),
      sy = (y) => Math.round(top + y - oy)
    g.ctx.save()
    g.ctx.beginPath()
    g.ctx.rect(0, top, W, win)
    g.ctx.clip()
    g.image('roof', -HOMER.ox, top - oy)
    // the red moon until the hit, draining back to the moon's own colour after it
    const [mx, my, mr] = HOMER.moon
    const red = f < HOMER.hit ? 1 : Math.max(0, 1 - (f - HOMER.hit) / 50)
    if (red > 0) {
      // the moon's own light and texture, turned red
      g.ctx.globalCompositeOperation = 'color'
      g.alpha(red)
      g.ellipse(sx(mx), sy(my), mr, mr, '#ff2a3a')
      g.ctx.globalCompositeOperation = 'source-over'
      g.alpha(0.25 * red)
      g.ring(sx(mx), sy(my), mr + 3, mr + 3, '#ff3a48', 2)
      g.alpha(1)
    }
    // the ball and its tail: a fixed curve from below the roof into the moon, smaller as it goes
    const at = (k) => {
      const u = ease(Math.min(1, Math.max(0, k)))
      const [[x0, y0], [x1, y1], [x2, y2]] = HOMER.path
      const a = (1 - u) ** 2,
        b = 2 * (1 - u) * u,
        c = u * u
      return [a * x0 + b * x1 + c * x2, a * y0 + b * y1 + c * y2, u]
    }
    if (f >= HOMER.launch && f < HOMER.hit) {
      // the tail: one unbroken streak through where the ball was, white at the ball, red at the end
      const span = HOMER.hit - HOMER.launch
      const N = 24
      const pts = []
      for (let i = 0; i <= N && f - i * 0.8 >= HOMER.launch; i++)
        pts.push(at((f - i * 0.8 - HOMER.launch) / span))
      for (let i = pts.length - 1; i >= 1; i--) {
        const [x0, y0, u] = pts[i],
          [x1, y1] = pts[i - 1]
        const k = i / N
        const th = Math.max(1, Math.round((1 + 7 * (1 - u)) * (1 - k)))
        const c = k < 0.12 ? '#ffffff' : k < 0.3 ? '#ffe14d' : k < 0.55 ? '#ff8a3d' : '#ff3a48'
        g.line(sx(x0) - th / 2, sy(y0) - th / 2, sx(x1) - th / 2, sy(y1) - th / 2, c, th)
      }
      const [x, y, u] = at(t)
      const br = Math.max(1, Math.round(1 + 6 * (1 - u)))
      g.ellipse(sx(x), sy(y), br + 1, br + 1, C.ink)
      g.ellipse(sx(x), sy(y), br, br, '#fff6e0')
      if (br >= 3) {
        g.rect(sx(x) - br + 1, sy(y) - 1, 1, 3, '#e8343f')
        g.rect(sx(x) + br - 2, sy(y) - 1, 1, 3, '#e8343f')
      }
    }
    // the hit: the moon flashes white, two rings run out from it and a few shards fly
    if (f >= HOMER.hit && f < HOMER.hit + 48) {
      const k = (f - HOMER.hit) / 48
      if (f < HOMER.hit + 6) {
        g.alpha(0.9 - (f - HOMER.hit) * 0.12)
        g.ellipse(sx(mx), sy(my), mr, mr, '#ffffff')
        g.alpha(1)
      }
      g.alpha(1 - k)
      g.ring(sx(mx), sy(my), mr + 6 + k * 70, mr + 6 + k * 70, '#fff6e0', 2)
      g.ring(sx(mx), sy(my), mr + k * 40, mr + k * 40, '#ff8a3d', 1)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.3
        const d = mr + 4 + k * (50 + (i % 3) * 22)
        g.rect(
          sx(mx + Math.cos(a) * d),
          sy(my + Math.sin(a) * d * 0.9 + k * k * 30),
          2,
          2,
          i % 2 ? '#ffe14d' : '#fff6e0'
        )
      }
      g.alpha(1)
    }
    g.ctx.restore()
  }
  drawRoll(game) {
    const f = this.f
    const E = this.E
    const fade = Math.min(1, (f - E.roll) / 30, (E.end + 30 - f) / 30)
    g.alpha(0.6 * fade)
    g.rect(0, 0, 226, ROLL_SHADE, C.ink)
    g.alpha(1)
    g.ctx.save()
    g.ctx.beginPath()
    g.ctx.rect(0, 0, 226, ROLL_H)
    g.ctx.clip()
    let y = ROLL_H - this.rollY
    const x = 113
    for (const [t, font, c] of ROLL) {
      if (t && y > -16 && y < ROLL_H) g.text(t, x, y, { f: font, c, align: 'center' })
      y += LINE_H[t ? font : '']
    }
    // the six, each stamped DOWN
    STAGES.forEach((st, i) => {
      const e = ENEMIES[st.boss]
      const fx = 12 + (i % 2) * 104,
        fy = y + Math.floor(i / 2) * FACE_H
      if (fy < -FACE_H || fy > ROLL_H) return
      g.rect(fx - 1, fy - 1, 98, 98, C.line)
      g.image(e.face, fx, fy)
      g.alpha(0.35)
      g.rect(fx, fy, 96, 96, C.ink)
      g.alpha(1)
      g.rect(fx + 22, fy + 38, 52, 18, C.red)
      g.box(fx + 22, fy + 38, 52, 18, '#ffffff')
      g.text('DOWN', fx + 48, fy + 41, { f: 'l', c: '#ffffff', align: 'center' })
      g.text(e.en, fx + 48, fy + 99, { f: 's', c: C.cream, align: 'center' })
    })
    y += FACE_ROWS * FACE_H + 14
    if (this.gateOpened && y > -16 && y < ROLL_H)
      g.text('GATE ' + (this.run.gate + 1) + ' OPEN', x, y, { f: 'l', c: C.red, align: 'center' })
    g.ctx.restore()
    // the soft lower edge: the last rows sink into a footer of shade that runs down to the panel
    ;[0.3, 0.55, 0.8].forEach((a, i) => {
      g.alpha(a * fade)
      g.rect(0, ROLL_H - 6 + i * 2, 226, i < 2 ? 2 : ROLL_SHADE - ROLL_H + 2, C.ink)
    })
    g.alpha(1)
  }
  // the results: a strip along the bottom left, clear of the slugger on the right
  drawResults(game) {
    const run = this.run
    const k = this.f - this.E.results
    const cc = run.continues === 0
    panel(12, 212, 300, 44, {
      title:
        (run.daily ? 'DAILY ' + dayDate(dayOf(run), false) + '  ' : '') +
        (cc ? 'ONE CREDIT CLEAR' : 'ALL CLEAR'),
      titleColor: cc ? C.gold : C.cream,
    })
    const rows = [
      [run.continues ? 'BEST CREDIT' : 'SCORE', pad(run.best, 8)],
      ['CREDITS', run.continues + 1 + (cc ? ' ★' : '')],
      ['TIME', fmtTime(run.playFrames ? run.playFrames / 60 : run.time)],
      ['KILLS', String(run.kills)],
      ['MAX COMBO', String(run.bestCombo)],
      ['HOME RUNS', String(run.homers || 0)],
      ['GATE', String(run.gate)],
      ['MERIT', '+' + (run.soul || 0)],
    ]
    rows.forEach(([label, v], i) => {
      if (k < i * 10) return
      const x = 20 + Math.floor(i / 4) * 148,
        y = 218 + (i % 4) * 9
      g.text(label, x, y, { f: 's', c: C.dim })
      g.text(v, x + 136, y, { f: 's', c: label === 'CREDITS' && cc ? C.gold : C.cream, align: 'right' })
    })
  }
}
