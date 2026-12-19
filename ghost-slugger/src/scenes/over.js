// CONTINUE countdown, GAME OVER, hi-score initials and the dawn ending.
import * as g from '../core/gfx.js'
import { W, H, pad, commas, fmtTime } from '../core/util.js'
import { panel, hints, C } from '../view/ui.js'
import { addHi, rankOf } from '../save.js'
import { CHARACTERS } from '../data/characters.js'
import { drawWorld } from '../view/world.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES } from '../data/enemies.js'
import { segDigit } from './map.js'
import { pressStart } from './title.js'
import * as flow from './flow.js'

export class Continue {
  constructor(fight) {
    this.fight = fight
    this.run = fight.run
    this.n = 9
    this.t = 0
  }
  enter(game) {
    game.music(null)
    game.sfx('warn')
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    if (this.t > 0.5 && (inp.pressed.ok || inp.pressed.pause || inp.pointer)) {
      game.sfx('coin')
      game.sfx('ready')
      this.fight.revive()
      game.save.totals.continues++
      return flow.resume(game, this.fight)
    }
    // tapping attack/jump speeds the count down, like the real thing
    this.clock =
      (this.clock || 0) +
      1 / 60 +
      (inp.pressed.a || inp.pressed.b || inp.pressed.c ? 0.25 : 0) +
      (inp.pressed.back ? 1 : 0)
    const n = 9 - Math.floor(this.clock)
    if (n !== this.n) {
      this.n = n
      if (n >= 0) game.sfx('blip')
    }
    if (this.n < 0) flow.gameOver(game, this.run)
  }
  draw(game) {
    drawWorld(this.fight.w, { shake: false })
    g.alpha(0.72)
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    g.text('CONTINUE?', W / 2, 60, { f: 'l', s: 2, c: C.cream, align: 'center', ol: C.ink })
    const n = Math.max(0, this.n)
    const k = (this.clock || 0) % 1
    const s = 4 + (k < 0.12 ? 1 : 0)
    // the tick's pulse grows from the digit's middle (y 132; an xl digit is 15 px tall, 4 down),
    // so neither size reaches PRESS START
    g.text(String(n), W / 2, Math.round(132 - 11.5 * s), {
      f: 'xl',
      s,
      c: n <= 3 ? C.red : C.gold,
      align: 'center',
      ol: C.ink,
    })
    pressStart(W / 2, 178, Math.round(this.t * 60))
    g.text('SCORE RESETS · CREDITS ' + (this.run.continues + 1), W / 2, 202, {
      f: 's',
      c: C.dim,
      align: 'center',
    })
    g.text('BEST CREDIT ' + commas(this.run.best) + ' KEPT', W / 2, 214, {
      f: 's',
      c: C.dim,
      align: 'center',
    })
    hints(game, [
      ['ok', 'CONTINUE'],
      ['back', 'GIVE UP'],
    ])
  }
}

export class GameOver {
  constructor(run) {
    this.run = run
    this.t = 0
  }
  enter(game) {
    game.music('gameover')
    game.lastScore = this.run.score
  }
  update(game) {
    this.t += 1 / 60
    if (this.t > 1.5 && (game.input.pressed.ok || game.input.pressed.a || game.input.pointer || this.t > 9))
      flow.afterGameOver(game, this.run)
  }
  draw(game) {
    g.rect(0, 0, W, H, C.ink)
    const run = this.run
    const txt = 'GAME OVER'
    const n = Math.min(txt.length, Math.floor(this.t * 8))
    g.text(txt.slice(0, n), W / 2, 70, { f: 'l', s: 2, c: C.red, align: 'center' })
    if (this.t > 1.2) {
      g.text((run.continues ? 'BEST CREDIT ' : 'SCORE ') + pad(run.best, 8), W / 2, 120, {
        f: 'l',
        c: C.cream,
        align: 'center',
      })
      g.text('REACHED ' + run.clock() + '  ·  STAGE ' + (run.stage + 1), W / 2, 140, {
        f: 'm',
        c: C.dim,
        align: 'center',
      })
      g.text('+' + (run.soul || 0) + ' MERIT', W / 2, 160, { f: 'm', c: C.cyan, align: 'center' })
      g.text(untilDawn(run.clock()), W / 2, 196, { f: 'm', c: C.dim, align: 'center' })
    }
  }
}

// GAME OVER line: how far the sun still is from the night clock (sunrise is 05:47)
function untilDawn(clock) {
  const [h, m] = clock.split(':').map(Number)
  const left = 5 * 60 + 47 - (h * 60 + m)
  if (left <= 0) return '해가 뜨고 있었다.'
  const hh = Math.floor(left / 60),
    mm = left % 60
  return '해 뜨기 ' + (hh ? hh + '시간' + (mm ? ' ' : '') : '') + (mm ? mm + '분' : '') + ' 전.'
}

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?♥ '
export class NameEntry {
  constructor(run) {
    this.run = run
    this.letters = null
    this.pos = 0
    this.t = 0
    this.done = false
  }
  enter(game) {
    game.music('ending')
    const last = (game.save.lastName || 'AAA').padEnd(3, 'A').slice(0, 3)
    this.letters = [...last].map((ch) => Math.max(0, ABC.indexOf(ch)))
    this.rank = rankOf(game.save, this.run.best)
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    if (this.done) {
      if (this.t > 1.2 || inp.pressed.ok) flow.title(game, { menu: false })
      return
    }
    const L = this.letters
    if (inp.pressed.up) L[this.pos] = (L[this.pos] + 1) % ABC.length
    if (inp.pressed.down) L[this.pos] = (L[this.pos] - 1 + ABC.length) % ABC.length
    if (inp.pressed.left) this.pos = Math.max(0, this.pos - 1)
    if (inp.pressed.right) this.pos = Math.min(2, this.pos + 1)
    if (inp.pressed.up || inp.pressed.down || inp.pressed.left || inp.pressed.right) game.sfx('move')
    for (const code of inp.typed) {
      const m = /^Key([A-Z])$|^Digit(\d)$/.exec(code)
      if (m) {
        L[this.pos] = ABC.indexOf(m[1] || m[2])
        this.pos = Math.min(3, this.pos + 1)
        game.sfx('blip')
      }
      if (code === 'Backspace') this.pos = Math.max(0, this.pos - 1)
    }
    if (inp.pointer) {
      const p = inp.pointer
      const i = Math.floor((p.x - (W / 2 - 45)) / 30)
      if (i >= 0 && i < 3 && p.y > 100 && p.y < 160) {
        this.pos = i
        L[i] = (L[i] + (p.y < 130 ? 1 : -1) + ABC.length) % ABC.length
        game.sfx('move')
      } else if (p.y > 180) this.pos = 3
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
    const run = this.run
    addHi(game.save, {
      name,
      score: run.best,
      stage: run.won ? 7 : run.stage + 1,
      char: run.char,
      cc: !!run.won && run.continues === 0,
      gate: run.gate,
    })
    game.save.lastName = name
    game.persist()
    game.sfx('cheer')
    this.done = true
    this.t = 0
  }
  draw(game) {
    g.rect(0, 0, W, H, C.ink)
    g.plate('nightmap', 0, 0, 0.2)
    g.text('NEW RECORD', W / 2, 30, { f: 'xl', c: C.gold, align: 'center', ol: C.ink })
    g.text(
      ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH', '9TH', '10TH'][this.rank] +
        '  ' +
        pad(this.run.best, 8),
      W / 2,
      70,
      { f: 'l', c: C.cream, align: 'center' }
    )
    const x0 = W / 2 - 45
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * 30
      const sel = i === this.pos && !this.done
      g.rect(x, 104, 26, 34, sel ? '#2a1c48' : C.panel)
      g.box(x, 104, 26, 34, sel ? C.gold : C.line)
      g.text(ABC[this.letters[i]], x + 13, 110, { f: 'xl', s: 1, c: sel ? C.gold : C.cream, align: 'center' })
      if (sel) {
        g.text('▲', x + 13, 94, { f: 's', c: C.dim, align: 'center' })
        g.text('▼', x + 13, 142, { f: 's', c: C.dim, align: 'center' })
      }
    }
    if (this.done) g.text('SEE YOU TOMORROW NIGHT', W / 2, 180, { f: 'l', c: C.cyan, align: 'center' })
    else hints(game, [['ok', 'NEXT']])
    g.text('ENTER YOUR INITIALS', W / 2, 220, { f: 's', c: C.dim, align: 'center' })
  }
}

// The ending, about 35 seconds: the last home run, sunrise, the results along the bottom, a
// staff roll down the left while the slugger keeps the right, THE END. The roll moves one whole
// pixel a frame (three while ATTACK is held) and stops with the six faces in the middle; the
// ending's last beats are timed from that stop.
const E = { dawn: 240, words: 300, results: 600, roll: 900 }
const HOLD = 180 // frames the stopped roll holds before THE END
// credits in credit form: the role, then who or what
const ROLL = [
  ['GHOST SLUGGER', 'l', C.gold],
  ['귀문타자', 'm', C.cream],
  [''],
  ['GAME DESIGN · PROGRAM', 's', C.dim],
  ['PLAY LAND', 'm', C.cream],
  [''],
  ['ART', 's', C.dim],
  ['PLAY LAND', 'm', C.cream],
  ['생성 원화 · 픽셀 보정', 's', C.cream],
  [''],
  ['MUSIC · SOUND', 's', C.dim],
  ['PLAY LAND', 'm', C.cream],
  ['CHIP SYNTH', 's', C.cream],
  [''],
  ['FONTS', 's', C.dim],
  ['Galmuri — Lee Minseo', 'm', C.cream],
  ['Black Han Sans', 'm', C.cream],
  ['— The Black Han Sans Project Authors', 's', C.cream],
  ['SIL Open Font License 1.1', 's', C.dim],
  [''],
  [''],
  ["TONIGHT'S LINEUP", 's', C.dim],
]
const LINE_H = { l: 16, m: 13, s: 11, '': 8 }
const FACE_ROWS = 3,
  FACE_H = 118
const ROLL_H = 212 // the roll's window

export class Ending {
  constructor(run) {
    this.run = run
    run.won = true
    this.f = 0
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
    if (f === 18) game.sfx('homerun')
    // the alarm clock lights a digit at a time, then the bell
    if (f >= E.words && f <= E.words + 18 && (f - E.words) % 6 === 0) game.sfx('seg')
    if (f === E.words + 24) game.sfx('gong')
    if (f >= E.results && f < E.results + 8 * 10 && (f - E.results) % 10 === 0) game.sfx('tally')
    if (f === E.end) game.sfx('gong')
    // the caption types itself
    const cap = '마지막 한 방.'
    const n = Math.max(0, Math.min(cap.length, Math.floor((f - 40) / 3)))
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
    // sunrise: Danbi's still has her on the roof with the tiger; Taejin stands on the same roofs
    g.plate(run.char === 'danbi' ? 'dawn' : 'dawn_city', 0, 0)
    // the white of the last swing burns off into the morning
    if (f < E.dawn + 40) {
      g.alpha(1 - (f - E.dawn) / 40)
      g.rect(0, 0, W, H, '#ffffff')
      g.alpha(1)
    }
    if (run.char !== 'danbi' && f > E.dawn + 30) {
      // backlit by the sunrise: the long shadow toward us, the figure toned down to the roof's
      // shade, a gold rim where the sun catches him
      const a = Math.min(1, (f - E.dawn - 30) / 20)
      g.alpha(0.55 * a)
      g.ellipse(426, 259, 40, 4, '#1a0a1a')
      g.alpha(1)
      g.sprRim('jin:15', 436, 258, '#ffcf3f', { flip: true, alpha: a, flash: 0.42, flashColor: '#3a1630' })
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
      if (f > E.words + 40) g.text('해가 떴다. 귀문이 닫힌다.', 24, 84, { f: 'l', c: C.cream, ol: C.ink })
      if (f > E.words + 90)
        g.text('"' + (run.char === 'danbi' ? '첫차 다니네.' : '부적 값은 다 받았다.') + '"', 24, 104, {
          f: 'm',
          c: C.gold,
          ol: C.ink,
        })
      g.alpha(1)
    }
    if (f >= E.roll && f < E.end + 30) this.drawRoll(game)
    if (f >= E.results) this.drawResults(game)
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
  // the last swing: the ball into the red moon, letterboxed, one white frame on the hit
  drawHomer(game) {
    const f = this.f
    const E = this.E
    const name = this.run.char === 'danbi' ? 'story_homer' : 'story_moon'
    const im = g.img[name]
    const top = 30,
      win = H - 60
    if (im) {
      // Danbi: the full panel, panned down to her; Taejin: a 1:1 column of the moon breaking,
      // tilting up from the city a pixel a frame to the ball
      const range = Math.max(0, im.height - win)
      const tilt = im.width < W
      const y = tilt
        ? top - range + Math.min(range, f + Math.max(0, range - E.dawn))
        : top - range + Math.floor((range * f) / E.dawn)
      const x = Math.round((W - im.width) / 2)
      g.ctx.save()
      g.ctx.beginPath()
      g.ctx.rect(0, top, W, win)
      g.ctx.clip()
      g.image(name, x, y)
      g.ctx.restore()
      if (tilt) {
        g.rect(x - 2, top, 1, win, '#6a1020')
        g.rect(x + im.width + 1, top, 1, win, '#6a1020')
      }
    }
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
    if (f > 30) g.text('05:46  인왕산', 12, H - top + 5, { f: 's', c: C.red })
    g.text('마지막 한 방.'.slice(0, this.typed), 12, H - top + 15, { f: 'm', c: C.cream })
  }
  drawRoll(game) {
    const f = this.f
    const E = this.E
    const fade = Math.min(1, (f - E.roll) / 30, (E.end + 30 - f) / 30)
    g.alpha(0.6 * fade)
    g.rect(0, 0, 226, ROLL_H, C.ink)
    g.alpha(1)
    g.ctx.save()
    g.ctx.beginPath()
    g.ctx.rect(0, 0, 226, ROLL_H)
    g.ctx.clip()
    let y = ROLL_H - this.rollY
    const x = 113
    for (const [t, font, c] of ROLL) {
      if (t && y > -16 && y < 212) g.text(t, x, y, { f: font, c, align: 'center' })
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
  }
  // the results: a strip along the bottom left, clear of the slugger on the right
  drawResults(game) {
    const run = this.run
    const k = this.f - this.E.results
    const cc = run.continues === 0
    panel(12, 212, 300, 44, {
      title: cc ? 'ONE CREDIT CLEAR' : 'ALL CLEAR',
      titleColor: cc ? C.gold : C.cream,
    })
    const rows = [
      [run.continues ? 'BEST CREDIT' : 'SCORE', pad(run.best, 8)],
      ['CREDITS', run.continues + 1 + (cc ? ' ★' : '')],
      ['TIME', fmtTime(run.time)],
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
