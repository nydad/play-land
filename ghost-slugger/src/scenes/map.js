// The stage card, and the route map between fights.
import * as g from '../core/gfx.js'
import { W, H, pad } from '../core/util.js'
import { streetEcho } from '../data/echo.js'
import { SEAMS } from '../data/seams.js'
import { spiritBall } from '../view/ball.js'
import { panel, hints, icon, C, btn } from '../view/ui.js'
import { coin } from '../view/coin.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES } from '../data/enemies.js'
import { SCHOOLS } from '../data/charms.js'
import { NODE, BONUS, MODS, bountyOf, gimmicksOf, midRoom } from '../sim/run.js'
import { RULES } from '../sim/boss.js'
import { GIMMICKS } from '../sim/gimmicks.js'
import { BOUNTIES } from '../sim/bounty.js'
import { syncFeats } from '../save.js'
import { drawBuild, pageBuild } from './build.js'
import { lifeIcon } from '../view/hud.js'
import { drawPanel, night, PANEL, stepNight } from './night.js'
import { paletteOf } from '../data/palettes.js'
import { panorama, LIGHT } from '../view/streetscape.js'
import * as flow from './flow.js'

const MID_C = '#ff8a3d'

// Seven-segment digits for the stage card's alarm clock, drawn with rects at native size.
const SEG = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgedc',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
}
export function segDigit(x, y, d, lit, w = 26, h = 46, t = 4) {
  const m = Math.floor(h / 2)
  const R = {
    a: [x + t, y, w - 2 * t, t],
    b: [x + w - t, y + t + 1, t, m - t - 2],
    c: [x + w - t, y + m + 1, t, h - m - t - 2],
    d: [x + t, y + h - t, w - 2 * t, t],
    e: [x, y + m + 1, t, h - m - t - 2],
    f: [x, y + t + 1, t, m - t - 2],
    g: [x + t, y + m - t / 2, w - 2 * t, t],
  }
  const on = lit ? SEG[d] || '' : ''
  for (const [k, [rx, ry, rw, rh]] of Object.entries(R)) {
    if (!on.includes(k)) {
      g.rect(rx, ry, rw, rh, '#2a0c16')
      continue
    }
    g.rect(rx - 1, ry - 1, rw + 2, rh + 2, '#6a1020')
    g.rect(rx, ry, rw, rh, '#ff3a48')
    g.rect(rx + 1, ry + 1, Math.max(1, rw - 2), Math.max(1, rh - 2), '#ff7a7a')
  }
}

// Heukbeom's still for the last card and the last boss splash: over Danbi in her own run, alone
// (a letterbox strip) in Taejin's. Null until it has streamed in.
export function kingStill(char) {
  const name = char === 'danbi' ? 'story_king' : 'story_king_solo'
  return g.img[name] ? name : null
}
// Danbi's still in a 2P colour: her jacket layer (scripts/keyart.mjs), dyed as the endings do
export function kingJacket(run, bg, x, y, a = 1) {
  const pal = bg === 'story_king' && paletteOf(run.char, run.color)
  if (!pal) return
  g.alpha(a)
  g.imageHue(bg + '_jk', x, y, pal)
  g.alpha(1)
}

// The stage card: the stage plate behind letterbox bars, STAGE n, the hour on a red alarm clock,
// the place, and a strip showing how far the night has got. Stage 6 is the last hour: the red
// moon over the palace, a minor stinger, FINAL.
export class StageIntro {
  constructor(run) {
    this.run = run
    this.f = 0
    if (!run.stage && run.prologue) {
      this.panels = night(run.char)
      this.pf = 0
    }
  }
  get last() {
    return this.run.stage === STAGES.length - 1
  }
  enter(game) {
    game.music(null)
    game.suspend(this.run, { s: 'intro' })
  }
  update(game) {
    if (this.panels) {
      // Enter and pad START are also mapped to OK. Only the dedicated skip drops the story.
      const inp = game.input
      const was = this.pf
      const skip =
        (inp.pressed.pause && !inp.pressed.ok) ||
        inp.pressed.back ||
        (inp.pointer && inp.pointer.x >= W - 76 && inp.pointer.y < 32)
      const on = stepNight(this, this.panels, !skip && (inp.pressed.ok || !!inp.pointer), skip)
      // each panel's cue rides its 12th frame; a press that jumps past it still plays it
      const cue = ['blip', 'swing', 'rumble']
      for (let i = 0; on && i < cue.length; i++)
        if (was < i * PANEL + 12 && this.pf >= i * PANEL + 12) game.sfx(cue[i])
      if (!on) {
        this.panels = null
        this.run.prologue = false
      }
      return
    }
    const f = ++this.f
    const len = this.last ? 300 : 240
    if (f === 8) game.sfx('stinger', { final: this.last })
    // as the stinger's chord dies, a bed that beats every half second to the card's end
    if (f >= 72 && f <= len - 24 && (f - 72) % 30 === 0)
      game.sfx('cardbed', { final: this.last, i: (f - 72) / 30, out: f + 30 > len - 24 })
    if (f >= 12 && f <= 27 && (f - 12) % 5 === 0) game.sfx('seg')
    if (this.last && f === 60) game.sfx('gong')
    if (f > len || (f > 36 && (game.input.pressed.ok || game.input.pointer))) flow.toMap(game, this.run)
  }
  draw(game) {
    if (this.panels) {
      const t = this.pf % PANEL
      return drawPanel(game, this.panels[Math.floor(this.pf / PANEL)], t, PANEL, Math.max(0, t - 10), 'page')
    }
    const st = STAGES[this.run.stage]
    const f = this.f
    const last = this.last
    g.rect(0, 0, W, H, C.ink)
    if (this.run.arcade && panorama(this.run.stage, false, f)) return this.drawDistrict(st, f, game)
    // the last card shows Heukbeom over the slugger (Danbi's still), or Heukbeom alone under the
    // red moon for Taejin (the same panel cut above Danbi's head)
    const bg = last ? kingStill(this.run.char) || st.bossPlate : st.plates[0]
    const a = Math.min(1, f / 20) * (last ? 0.75 : 0.6)
    if (bg.startsWith('story_')) {
      // Taejin's shorter still stands on the sill (y 204), so its top edge falls behind the clock
      // case and no line of type straddles it
      const ih = g.img[bg].height
      const iy = ih < H - 60 ? 204 - ih : Math.round((H - ih) / 2)
      g.image(bg, 0, iy, undefined, undefined, a)
      kingJacket(this.run, bg, 0, iy, a)
    } else g.plate(bg, 0, 0, a)
    // a dark band behind the type so it holds on any plate, and a darker sill under the night strip
    g.alpha(0.55)
    g.rect(0, 30, W, 178, C.ink)
    g.alpha(0.75)
    g.rect(0, 204, W, H - 228, C.ink)
    g.alpha(1)
    g.rect(0, 0, W, 24, C.ink)
    g.rect(0, H - 24, W, 24, C.ink)
    // STAGE n slides in from the left
    const sx = Math.round(W / 2 - Math.max(0, 8 - f) * 40)
    g.text('STAGE ' + (this.run.stage + 1), sx, 31, { f: 'xl', c: C.red, align: 'center', ol: C.ink })
    if (last && f > 20 && Math.floor(f / 8) % 2 === 0)
      g.text('FINAL', sx, 6, { f: 'l', c: C.gold, align: 'center' })
    // the alarm clock: each digit lights in turn, the colon blinks
    const [hh, mm] = st.time.split(':')
    const digits = [hh[0], hh[1], mm[0], mm[1]]
    const x0 = W / 2 - 69,
      y0 = 56
    const xs = [x0, x0 + 32, x0 + 80, x0 + 112]
    // the clock's black case: unlit segments must read as dark glass on any plate
    g.rect(x0 - 9, y0 - 5, 156, 57, C.ink)
    g.box(x0 - 9, y0 - 5, 156, 57, last ? C.red : C.line)
    digits.forEach((d, i) => segDigit(xs[i], y0, +d, f >= 12 + i * 5))
    if (f >= 27 && Math.floor(f / 30) % 2 === 0) {
      g.rect(W / 2 - 2, y0 + 12, 4, 4, '#ff3a48')
      g.rect(W / 2 - 2, y0 + 30, 4, 4, '#ff3a48')
    }
    if (f > 30) {
      const k = Math.min(1, (f - 30) / 12)
      g.rect(W / 2 - 120 * k, 112, 240 * k, 1, C.red)
      g.text(st.en, W / 2, 120, { f: 'xl', c: C.gold, align: 'center', ol: C.ink })
      g.text(st.name, W / 2, 142, { f: 'm', c: C.cream, align: 'center', ol: C.ink })
    }
    if (f > 50) g.text(st.intro, W / 2, 168, { f: 'm', c: C.cream, align: 'center', ol: C.ink })
    if (f > 60) this.drawNight(f)
  }
  drawDistrict(st, f, game) {
    const stage = this.run.stage,
      accent = LIGHT[stage],
      c = g.ctx
    const fade = c.createLinearGradient(0, 0, 320, 0)
    fade.addColorStop(0, 'rgba(7,4,21,.97)')
    fade.addColorStop(0.55, 'rgba(7,4,21,.86)')
    fade.addColorStop(1, 'rgba(7,4,21,0)')
    c.fillStyle = fade
    c.fillRect(0, 16, 320, 186)
    const boss = ENEMIES[st.boss]
    const pose = boss.sprite[[0, 1, 0, 1, 0, 1][stage]]
    const [, , w, h] = g.frameOf(pose)
    const scale = Math.min(151 / h, 194 / w)
    const x = (363 + Math.max(0, 34 - f) ** 2 * 0.14) | 0
    g.alpha(0.8)
    g.ellipse(x, 178, 50, 8, C.ink)
    g.alpha(1)
    g.sprKeyline(pose, x, 176, accent, C.ink, { flip: true, scale })
    g.spr(pose, x, 176, { flip: true, scale, flash: Math.max(0, 1 - Math.abs(f - 32) / 6) * 0.9 })
    g.rect(0, 16, 480, 1, accent)
    const sx = 24 - Math.max(0, 10 - f) * 22
    g.text('STAGE ' + (stage + 1), sx, 25, { f: 'xl', c: accent, ol: C.ink })
    g.text(this.last ? 'FINAL' : st.name, sx + 152, 30, { f: 'm', align: 'right', c: C.cream, ol: C.ink })
    g.rect(24, 49, 156, 57, C.ink)
    g.box(24, 49, 156, 57, accent)
    const digits = st.time.replace(':', '')
    ;[33, 65, 113, 145].forEach((x, i) => segDigit(x, 54, +digits[i], f >= 12 + i * 5))
    if (f >= 27 && Math.floor(f / 30) % 2 === 0) {
      g.rect(100, 66, 4, 4, C.red)
      g.rect(100, 84, 4, 4, C.red)
    }
    if (f > 30) {
      const progress = Math.min(1, (f - 30) / 12)
      g.rect(24, 116, 180 * progress, 1, accent)
      g.text(st.en, 24, 122, { f: 'xl', c: C.gold, ol: C.ink })
    }
    if (f > 44) {
      g.text(this.last ? st.name + '  ' + boss.name : boss.name, 365, 181, {
        f: 'm',
        c: C.cream,
        align: 'center',
        ol: C.ink,
      })
      const line = streetEcho(this.run, game.save.book?.last, st.intro)
      g.rect(0, 164, g.measure(line, 'm') + 46, 38, 'rgba(7,4,21,.78)')
      g.rect(24, 176, 3, 12, accent)
      g.text(line, 34, 175, { f: 'm', c: C.cream, ol: C.ink })
    }
    if (f > 30 && this.run.stitches) {
      const id = this.run.stitches.first
      const def = SEAMS[id]
      const b = game.save.book || {}
      const n = this.run.tally.golden || 0
      const label = !stage
        ? '도깨비공  ·  ' + def.name + '  ' + def.tag
        : '되치기  ' + (this.run.tally.returns || 0) + '회    정타  ' + n + '회'
      let hint = def.move + ' 적중  +3칸   ·   금빛에 ' + btn(game, 'a') + ' 되치기'
      if (stage === 1) hint = '도깨비공과 같은 계열 부적  ·  정타에 벽 반사'
      if (stage === 2) hint = '금관을 쓴 적에게 되친 공을 맞혀도 성공'
      if (stage === 3) hint = '되칠 때 ↑↓로 옆줄을 겨눠 봐'
      if (stage === 4) hint = '같은 힘을 세 번 얻으면 각성'
      if (stage === 5)
        hint = b.gold ? '한 판 최고 정타  ' + Math.max(b.gold, n) + '회' : '이 밤의 마지막 금관이 남았다.'
      g.rect(0, 234, W, 36, 'rgba(7,4,21,.92)')
      spiritBall(31, 250, id)
      g.text(label, 47, 245, { f: 'm', c: def.color })
      g.text(hint, 455, 245, { f: 'm', align: 'right', c: C.cream })
    }
    if (f > 60) this.drawNight(f)
  }
  // the night so far: an hour mark per stage, the current one pulsing, sunrise at the end
  drawNight(f) {
    const now = this.run.stage
    const X = (h) => Math.round(64 + h * 58)
    const y = 214
    const sunX = X(5 + 47 / 60)
    g.rect(X(0), y, sunX - X(0), 1, C.line)
    g.rect(X(0), y, X(now) - X(0), 1, C.red)
    for (let h = 0; h < 6; h++) {
      const x = X(h)
      if (h < now) g.rect(x - 2, y - 2, 5, 5, C.red)
      else if (h === now) {
        const r = Math.floor(f / 10) % 2 ? 3 : 2
        g.rect(x - r, y - r, r * 2 + 1, r * 2 + 1, C.gold)
      } else {
        g.rect(x - 2, y - 2, 5, 5, C.ink)
        g.box(x - 2, y - 2, 5, 5, C.dim)
      }
      g.text('0' + h + ':00', x, y + 6, {
        f: 's',
        c: h === now ? C.gold : h < now ? C.red : C.dim,
        align: 'center',
      })
    }
    // the sun
    g.ellipse(sunX, y, 4, 4, C.gold)
    for (const [dx, dy] of [
      [-7, 0],
      [6, 0],
      [0, -7],
      [0, 6],
    ])
      g.rect(sunX + dx, y + dy, dx ? 2 : 1, dy ? 2 : 1, C.gold)
    g.text('05:47', sunX, y + 6, { f: 's', c: C.gold, align: 'center' })
  }
}

const DESC = {
  // the deal leans on the node's school but a LV UP, a DUO or a MINOR can come from anywhere
  fight: (n) => (n.mod ? MODS[n.mod].desc + ' ' : '') + `이기면 부적. 주로 ${SCHOOLS[n.school].en}.`,
  // the lieutenant is named before you go: a GEUMGAP is not a YEOUBI. Every other ELITE
  // also pays a treasure.
  elite: (n, run) =>
    n.secret
      ? '현상범 둘. EPIC 부적과 보물.'
      : `${BOUNTIES[bountyOf(run, n)]?.en || 'BOUNTY'}. 이기면 부적` + (run.eliteWins % 2 ? '.' : '과 보물.'),
  shop: () => '24시 편의점. 엽전도 받는다.',
  rest: () => '한숨 자거나 부적을 손본다.',
  event: () => '모르는 골목.',
  bonus: (n) => BONUS[n.bonus || 'derby'].desc,
  boss: (n, run) => `${ENEMIES[STAGES[run.stage].boss].en} — ${ENEMIES[STAGES[run.stage].boss].title}`,
}

export class MapScene {
  // Node marks, 11×11, drawn in code so the map no longer borrows treasure pictures.
  // rest = drum fire, elite = horned mask, event = lantern, bonus = a baseball.
  static MARKS = {
    rest: [
      '.....#.....',
      '....##..#..',
      '...###.##..',
      '..##.####..',
      '..##..##...',
      '...##.#....',
      '.#########.',
      '.#.#.#.#.#.',
      '.#########.',
      '.#.#.#.#.#.',
      '.#########.',
    ],
    elite: [
      '#.........#',
      '##.......##',
      '.##.....##.',
      '.#########.',
      '###########',
      '##..###..##',
      '##..###..##',
      '###########',
      '.#.#.#.#.#.',
      '.#########.',
      '..#######..',
    ],
    event: [
      '....###....',
      '.....#.....',
      '...#####...',
      '..#.#.#.#..',
      '.##.#.#.##.',
      '.##.#.#.##.',
      '.##.#.#.##.',
      '..#.#.#.#..',
      '...#####...',
      '.....#.....',
      '....#.#....',
    ],
    // a baseball face-on, the two seams bowing in (a ball beside a bat read as '%')
    bonus: [
      '...#####...',
      '.##.....##.',
      '.#.#...#.#.',
      '#..#...#..#',
      '#.#.....#.#',
      '#.#.....#.#',
      '#.#.....#.#',
      '#..#...#..#',
      '.#.#...#.#.',
      '.##.....##.',
      '...#####...',
    ],
  }
  // STAGE 1's map says what each mark is, one line under the header
  legend() {
    const items = ['fight', 'elite', 'event', 'shop', 'rest', 'bonus'].map((k) => [k, NODE[k].en])
    const iw = ([, l]) => 14 + g.measure(l, 's')
    const total = items.reduce((a, it) => a + iw(it), 0) + (items.length - 1) * 10
    let x = Math.round(W / 2 - total / 2)
    const y = 36
    g.alpha(0.7)
    g.rect(x - 6, y - 4, total + 12, 15, C.ink)
    g.alpha(1)
    for (const it of items) {
      const [k, label] = it
      const c = NODE[k].color
      if (k === 'fight') {
        g.ellipse(x + 5, y + 4, 5, 5, C.ink)
        g.ring(x + 5, y + 4, 5, 5, c)
      } else if (k === 'shop') icon('coin', x + 5, y + 4, 14)
      else this.mark(k, x + 5, y + 4, c, 1)
      g.text(label, x + 14, y + 1, { f: 's', c })
      x += iw(it) + 10
    }
  }
  // the boss line: who, its weakness, and the night's rule in two words and one dry line
  bossInfo(node, run, dx) {
    const st = STAGES[run.stage]
    const def = ENEMIES[st.boss]
    g.text(def.en + ' — ' + def.title, dx, H - 43, { f: 'm', c: C.cream })
    const wk = SCHOOLS[st.weak]
    if (wk) g.text('WEAK ' + wk.kr, W - 20, H - 43, { f: 'm', c: wk.color, align: 'right' })
    const rl = node.rule && RULES[node.rule]
    if (rl) {
      g.text(rl.en, dx, H - 31, { f: 's', c: C.red })
      g.text(rl.kr, dx + g.measure(rl.en, 's') + 8, H - 31, { f: 's', c: C.cream })
    }
  }
  mark(kind, x, y, c, a) {
    const rows = MapScene.MARKS[kind]
    if (!rows) return
    g.alpha(a)
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] === '#') g.rect(x - 5 + i, y - 5 + j, 1, 1, c)
    })
    g.alpha(1)
  }
  constructor(run) {
    this.run = run
    this.t = 0
    this.sel = 0
    this.build = false
  }
  enter(game) {
    game.music('map')
    // feats earned in the last room go on the profile before the suspend snapshot
    if (syncFeats(game.save, this.run)) game.persist()
    game.suspend(this.run, { s: 'map' })
    this.choices = this.run.choices()
    this.sel = 0
  }
  layout(node) {
    const cols = this.run.map.cols
    const x = 46 + (node.col / cols) * 386
    const y = node.kind === 'boss' ? 134 : 74 + ((node.row + 0.5) / node.rows) * 128
    return [Math.round(x), Math.round(y)]
  }
  update(game) {
    const inp = game.input
    this.t += 1 / 60
    if (this.build) {
      if (pageBuild(game, this)) return
      if (inp.pressed.back || inp.pressed.ok || inp.pressed.d || inp.pointer) {
        this.buildPage = 0
        this.build = false
        game.sfx('back')
      }
      return
    }
    if (inp.pressed.d || (inp.pressed.pause && !inp.pressed.ok)) {
      this.build = true
      game.sfx('select')
      return
    }
    const n = this.choices.length
    if (inp.pressed.up || inp.pressed.left) {
      this.sel = (this.sel - 1 + n) % n
      game.sfx('move')
    }
    if (inp.pressed.down || inp.pressed.right) {
      this.sel = (this.sel + 1) % n
      game.sfx('move')
    }
    if (inp.pointer) {
      const p = inp.pointer
      const hit = this.choices.findIndex((nd) => {
        const [x, y] = this.layout(nd)
        return Math.abs(p.x - x) < 18 && Math.abs(p.y - y) < 18
      })
      if (hit >= 0) {
        if (hit === this.sel) return this.go(game)
        this.sel = hit
        game.sfx('move')
      }
      if (p.y < 26 && p.x > W - 70) {
        this.build = true
        return
      }
    }
    if (inp.choiceReady && (inp.pressed.ok || inp.pressed.a)) this.go(game)
  }
  go(game) {
    const node = this.choices[this.sel]
    game.sfx(midRoom(this.run, node) ? 'midpick' : 'select')
    flow.enterNode(game, this.run, node)
  }
  draw(game) {
    const run = this.run
    g.plate('nightmap')
    g.alpha(0.74)
    g.rect(0, 0, W, H, C.ink)
    g.alpha(1)
    // the BUILD sheet brings its own footer and backdrop; nothing of the map shows through it
    if (this.build) return drawBuild(game, run, run.hp, this.buildPage)
    const nodes = run.map.nodes
    const cur = run.pos == null ? null : nodes[run.pos]
    const choiceIds = new Set(this.choices.map((n) => n.id))
    // links
    for (const n of nodes) {
      const [x0, y0] = this.layout(n)
      for (const id of n.next) {
        const m = nodes[id]
        const [x1, y1] = this.layout(m)
        const live = cur && n.id === cur.id && choiceIds.has(m.id)
        const past = cur && n.col < cur.col
        const c = live ? C.gold : past ? '#3a3060' : '#8a7ac8'
        const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4)
        for (let i = 2; i < steps - 1; i++) {
          if (!live && i % 2) continue
          const px = x0 + ((x1 - x0) * i) / steps,
            py = y0 + ((y1 - y0) * i) / steps
          g.rect(px - 1, py - 1, 4, 4, C.ink)
          g.rect(px, py, 2, 2, c)
        }
      }
    }
    // nodes
    for (const n of nodes) {
      const [x, y] = this.layout(n)
      const isChoice = choiceIds.has(n.id)
      const sel = isChoice && this.choices[this.sel].id === n.id
      const past = cur && n.col <= cur.col
      const here = cur && n.id === cur.id
      const info = NODE[n.kind]
      let col = n.kind === 'fight' ? SCHOOLS[n.school].color : n.secret ? C.gold : info.color
      if (past && !here) col = '#3a3060'
      const r = n.kind === 'boss' ? 15 : 10
      if (sel) {
        const pulse = 3 + (Math.floor(this.t * 6) % 3)
        g.ring(x, y, r + pulse, r + pulse, C.cream)
      }
      g.ellipse(x, y, r + 1, r + 1, C.ink)
      g.ellipse(x, y, r, r, isChoice || here ? col : past ? '#1a1430' : '#241a44')
      g.ring(x, y, r, r, col)
      const fg = isChoice || here ? C.ink : col
      if (n.kind === 'fight') g.text(SCHOOLS[n.school].kr, x, y - 5, { f: 'm', c: fg, align: 'center' })
      else if (n.kind === 'boss')
        g.image(ENEMIES[STAGES[run.stage].boss].face + '_map', x - 12, y - 12, null, null, past ? 0.3 : 1)
      else if (n.secret) g.text('?', x, y - 7, { f: 'l', c: fg, align: 'center' })
      else {
        const a = isChoice || here ? 1 : past ? 0.3 : 0.6
        if (n.kind === 'shop') icon('coin', x, y, 14, { alpha: a })
        else this.mark(n.kind, x, y, fg, a)
      }
      if (here) g.text('▼', x, y - r - 11, { f: 's', c: C.cream, align: 'center' })
      // The MID BOSS is in whichever marked room the route enters first, so only the rooms on
      // offer wear it, beside the node: a caption above would run into the caption of the room over it.
      if (isChoice && midRoom(run, n))
        g.text('MID', x - r - 4, y - 3, { f: 's', c: MID_C, align: 'right', sh: C.ink })
      // a modified FIGHT wears a small diamond in the modifier's colour, so the route can be planned
      const mod = n.mod && MODS[n.mod]
      if (mod && !(past && !here)) {
        const mx = x + r - 1,
          my = y - r + 1
        g.rect(mx - 3, my - 1, 7, 3, C.ink)
        g.rect(mx - 1, my - 3, 3, 7, C.ink)
        g.rect(mx - 2, my, 5, 1, mod.color)
        g.rect(mx, my - 2, 1, 5, mod.color)
        g.rect(mx - 1, my - 1, 3, 3, mod.color)
      }
      if (isChoice || n.kind === 'boss') {
        const lab = mod ? mod.en : n.secret ? 'GOLD' : info.en
        g.text(lab, x, y + r + 3, {
          f: 's',
          c: sel ? C.cream : mod ? mod.color : col,
          align: 'center',
          sh: C.ink,
        })
      }
      // the boss wears its weakness and the night's rule, so the route can be planned for it
      if (n.kind === 'boss') {
        const wk = SCHOOLS[STAGES[run.stage].weak]
        if (wk) {
          // the emblem in the body face: at 7 px a hanja is a smudge
          const ww = g.measure('WEAK ', 's') + g.measure(wk.kr, 'm')
          g.text('WEAK', x - ww / 2, y + r + 13, { f: 's', c: wk.color, sh: C.ink })
          g.text(wk.kr, x + ww / 2, y + r + 10, { f: 'm', c: wk.color, align: 'right', sh: C.ink })
        }
        if (n.rule) g.text(RULES[n.rule].en, x, y + r + 21, { f: 's', c: C.red, align: 'center', sh: C.ink })
      }
    }
    // header
    g.alpha(0.8)
    g.rect(0, 0, W, 26, C.ink)
    g.alpha(1)
    const st = STAGES[run.stage]
    g.text('STAGE ' + (run.stage + 1) + '  ' + st.en, 8, 3, { f: 'm', c: C.gold })
    g.text(run.clock(), 8, 14, { f: 's', c: C.cream })
    g.text('HP ' + run.hp + '/' + run.build.maxHp, 150, 4, {
      f: 's',
      c: run.hp < run.build.maxHp * 0.35 ? C.red : C.cream,
    })
    lifeIcon(run.char, 154, 18)
    g.text('=' + run.lives, 160, 14, { f: 's', c: C.cream })
    coin(228, 9, 9)
    g.text(String(run.coins), 238, 4, { f: 's', c: C.gold })
    g.text(pad(run.score, 8), 290, 4, { f: 'm', c: C.cream })
    g.text('BUILD', W - 8, 8, { f: 's', c: C.dim, align: 'right' })
    // footer
    const node = this.choices[this.sel]
    if (node) {
      panel(10, H - 46, W - 20, 26, {})
      // the first of the marked rooms the route enters holds the stage's MID BOSS
      if (midRoom(run, node)) {
        const mid = ENEMIES[STAGES[run.stage].mid]
        g.text('MID BOSS  ' + mid.en + '  ' + mid.name, 14, H - 58, { f: 'm', c: MID_C, sh: C.ink })
      }
      const info = NODE[node.kind]
      const mod = node.mod && MODS[node.mod]
      const name = node.secret
        ? 'GOLD ?'
        : mod
          ? mod.en
          : node.kind === 'bonus'
            ? BONUS[node.bonus || 'derby'].en
            : info.en
      g.text(name, 20, H - 40, {
        f: 'l',
        c: node.secret
          ? C.gold
          : mod
            ? mod.color
            : node.kind === 'fight'
              ? SCHOOLS[node.school].color
              : info.color,
      })
      const dx = Math.max(84, 20 + g.measure(name, 'l') + 10)
      if (node.kind === 'boss') this.bossInfo(node, run, dx)
      else g.text(DESC[node.kind](node, run), dx, H - 38, { f: 'm', c: C.cream })
      // the hazard each area rolled (sim/run.js rollGimmicks), right-aligned: never a surprise
      const gims = gimmicksOf(run, node)
      if (gims?.some(Boolean)) {
        let gx = W - 20
        for (let i = gims.length - 1; i >= 0; i--) {
          const gm = GIMMICKS[gims[i]]
          const t = gm ? gm.short : '-'
          g.text(t, gx, H - 37, { f: 's', c: gm ? gm.color : C.dim, align: 'right' })
          gx -= g.measure(t, 's') + (i ? 4 : 0)
          if (i) {
            g.text('→', gx, H - 37, { f: 's', c: C.dim, align: 'right' })
            gx -= g.measure('→', 's') + 4
          }
        }
      }
    }
    if (run.stage === 0) this.legend()
    hints(game, [
      ['ok', 'GO'],
      ['d', 'BUILD'],
    ])
  }
}
