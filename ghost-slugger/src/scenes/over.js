// CONTINUE countdown, GAME OVER, hi-score initials and the dawn ending.
import * as g from '../core/gfx.js'
import { W, H, pad, commas, fmtTime } from '../core/util.js'
import { panel, hints, C } from '../view/ui.js'
import { addHi, rankOf } from '../save.js'
import { CHARACTERS } from '../data/characters.js'
import { drawWorld } from '../view/world.js'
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
    g.text(String(n), W / 2, 104, {
      f: 'xl',
      s: 4 + (k < 0.12 ? 1 : 0),
      c: n <= 3 ? C.red : C.gold,
      align: 'center',
      ol: C.ink,
    })
    if (Math.floor(this.t * 2) % 2 === 0)
      g.text('PRESS START', W / 2, 180, { f: 'l', c: C.cream, align: 'center' })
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
    g.text('NEW RECORD', W / 2, 30, { f: 'l', s: 2, c: C.gold, align: 'center' })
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
    else hints(game, [['ok', 'NEXT']], 200)
    g.text('ENTER YOUR INITIALS', W / 2, 220, { f: 's', c: C.dim, align: 'center' })
  }
}

export class Ending {
  constructor(run) {
    this.run = run
    run.won = true
    this.t = 0
  }
  enter(game) {
    game.music('ending')
  }
  update(game) {
    this.t += 1 / 60
    const inp = game.input
    if (this.t > 9 && (inp.pressed.ok || inp.pressed.a || inp.pointer)) flow.afterGameOver(game, this.run)
    if (this.t > 2 && this.t < 9 && (inp.pressed.ok || inp.pointer)) this.t = 9
  }
  draw(game) {
    const run = this.run
    const t = this.t
    g.rect(0, 0, W, H, C.ink)
    // Danbi's dawn shows her on the roof with the tiger, on the right; Taejin gets the same sunrise
    // without her. The words and the stats keep to the left half, off the heroine.
    g.plate(run.char === 'danbi' ? 'dawn' : 'dawn_city', 0, 0, Math.min(1, t * 0.4))
    if (t < 3) {
      g.alpha(Math.max(0, 1 - t / 3))
      g.rect(0, 0, W, H, C.ink)
      g.alpha(1)
    }
    const ch = CHARACTERS[run.char]
    const cx = 126
    if (t > 1) g.text('05:47', cx, 34, { f: 'l', s: 2, c: C.cream, align: 'center', ol: C.ink })
    if (t > 2) g.text('해가 떴다. 귀문이 닫힌다.', cx, 70, { f: 'l', c: C.cream, align: 'center', ol: C.ink })
    if (t > 3.2)
      g.text('"' + (run.char === 'danbi' ? '첫차 다니네.' : '부적 값은 다 받았다.') + '"', cx, 90, {
        f: 'm',
        c: C.gold,
        align: 'center',
        ol: C.ink,
      })
    if (t > 4.5) {
      panel(16, 114, 220, 116, { title: run.continues === 0 ? 'ONE CREDIT CLEAR' : 'ALL CLEAR' })
      const rows = [
        [run.continues ? 'BEST CREDIT' : 'SCORE', pad(run.best, 8)],
        ['CREDITS', run.continues + 1 + (run.continues === 0 ? '  ★' : '')],
        ['TIME', fmtTime(run.time)],
        ['KILLS', String(run.kills)],
        ['MAX COMBO', String(run.bestCombo)],
        ['GATE', String(run.gate)],
        ['MERIT', '+' + (run.soul || 0)],
      ]
      rows.forEach(([k, v], i) => {
        if (t < 4.5 + i * 0.25) return
        g.text(k, 28, 124 + i * 14, { f: 'm', c: C.dim })
        g.text(v, 224, 124 + i * 14, {
          f: 'm',
          c: k === 'CREDITS' && run.continues === 0 ? C.gold : C.cream,
          align: 'right',
        })
      })
    }
    if (t > 7)
      g.text(ch.en + ' · THANK YOU FOR PLAYING', cx, 238, {
        f: 's',
        c: C.cream,
        align: 'center',
        ol: C.ink,
      })
    if (t > 9) hints(game, [['ok', 'NEXT']], 254)
  }
}
