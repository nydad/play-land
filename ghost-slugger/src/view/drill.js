import { goldWindow, GOLD_OPEN, GOLD_CLOSE, SWEET_AT, SWEET_WIDTH } from '../sim/ball.js'
import * as g from '../core/gfx.js'
import { C, panel, btn as label, tapLabel } from './ui.js'
import { EXAMPLES, PER_PAGE } from '../sim/drill.js'
import { playerKey, drawWorld } from './world.js'
import { tapAt } from '../core/taps.js'

// Share the visible edges with pointer navigation. A tap on the first
// syllable of a name must always pick the move, including on a phone.
const LEFT = 28,
  RIGHT = 444,
  DEMO = 242,
  TOP = 42,
  ROW = 30,
  END = TOP + ROW * PER_PAGE,
  START = [319, 44, 121, 15]
export function drillTarget(i) {
  if (!i || i.y < TOP || i.y >= END) return
  if (i.x >= LEFT && i.x < DEMO - 4) return Math.floor((i.y - TOP) / ROW)
  return tapAt([{ b: 'practice', box: START }], i) || undefined
}
function commands(btn) {
  const hit = btn('a'),
    roll = btn('c')
  return {
    A: hit,
    B: btn('b'),
    C: roll,
    L: '뒤+' + roll,
    U: '↓+' + roll,
    G: '앞+' + hit,
    '<': '뒤+' + hit,
    '>': '앞+' + hit,
    '^': '↑+' + hit,
    v: '↓+' + hit,
    '*': hit,
    '!': hit,
  }
}
export function showDrill(d, btn, touch) {
  const { w, index: i } = d,
    p = w.player
  const keys = commands(btn)
  const offset = i - (i % PER_PAGE)
  const mid = (text, x, y, c, f = 's') => g.text(text, x, y, { c, f, align: 'center' })
  const group = offset ? '회피 연계와 고유 기술' : '방향 공격과 공중 연타'
  mid((touch ? '' : '↑↓  ') + group, 132, 31, C.cyan)
  for (let slot = 0; slot < PER_PAGE; slot++) {
    const k = slot + offset,
      [title, seq] = EXAMPLES[k]
    const y = TOP + 1 + ROW * slot,
      active = k === i
    panel(LEFT, y, DEMO - LEFT - 4, 28)
    if (active) {
      g.rect(LEFT + 1, y + 1, DEMO - LEFT - 6, 26, '#252449')
      g.rect(LEFT, y, 3, 28, C.cyan)
    }
    g.text(title, LEFT + 7, y + 8, { f: 'm', c: active ? C.gold : d.cleared.has(k) ? C.green : C.dim })
    if (d.cleared.has(k)) g.rect(LEFT + 2, y + 12, 3, 4, C.green)
    const inputs = [...seq].map((key) => keys[key])
    const free = DEMO - 11 - (LEFT + 7 + g.measure(title, 'm'))
    const pad = Math.max(
      1,
      Math.min(
        5,
        Math.floor((free - 3 - inputs.reduce((n, t) => n + g.measure(t, 's'), 0)) / (inputs.length - 1))
      )
    )
    let x = DEMO - 11 - inputs.reduce((n, t) => n + g.measure(t, 's'), 0) - pad * (inputs.length - 1)
    for (const [n, key] of inputs.entries()) {
      const hi = active && n === d.n - 1
      const size = g.measure(key, 's')
      if (hi) g.rect(x - 1, y + 7, size + 2, 14, seq[n] === '*' || seq[n] === '!' ? C.gold : C.cyan)
      g.text(key, x, y + 10, { f: 's', c: hi ? C.ink : active ? C.cream : C.dim })
      x += size + pad
    }
  }
  for (const [x, dir] of [
    [13, -1],
    [462, 1],
  ]) {
    panel(x - 11, 109, 22, 48)
    mid(dir < 0 ? '◀' : '▶', x, 127, C.gold, 'm')
  }
  panel(DEMO, TOP, RIGHT - DEMO, END - TOP)
  mid('DEMO  ×0.5', 282, 48, C.cyan)
  g.rect(...START, '#49331e')
  g.box(...START, C.gold)
  mid((touch ? '' : btn('d') + '  ') + 'PRACTICE', 380, 45, C.gold, 'm')
  const cx = (DEMO + RIGHT) / 2,
    base = 190,
    sc = 0.745
  g.ctx.save()
  g.ctx.beginPath()
  g.ctx.rect(DEMO + 3, 60, RIGHT - DEMO - 6, 136)
  g.ctx.clip()
  g.rect(DEMO + 4, 166, RIGHT - DEMO - 8, 32, '#221a33')
  for (const y of [168, 174, 183, 195]) g.rect(DEMO + 4, y, RIGHT - DEMO - 8, 1, '#392847')
  const center = Math.min(199, Math.max(127, p.x + (EXAMPLES[i][3] === 'bank' ? 48 : 15 * p.dir)))
  const px = (e) => cx + Math.round((e.x - center) * 1.1)
  const ground = (a) => base + Math.round((a.y - (w.floor[0] + w.floor[1]) / 2) * 0.46)
  const actors = [...w.enemies, p].sort((a, b) => a.y - b.y)
  for (const a of actors) g.oval(px(a), ground(a) + 1, 19, 3, '#100d20')
  for (const a of actors) {
    const self = a === p
    g.spr(self ? playerKey(a) : a.frame, px(a), ground(a) - a.z * 1.1, {
      flip: a.dir < 0,
      scale: sc,
      flash: !self && w.hitstop && p.hitSet?.has(a) ? 0.45 : 0,
    })
  }
  for (const f of w.fx)
    if (f.type === 'spark' && f.t < 0.085) {
      const x = cx + (f.x - center) * 1.1,
        y = ground(f) - f.z * 1.1
      g.rect(x - 7, y - 1, 14, 2, C.gold)
      g.rect(x - 1, y - 7, 2, 14, C.gold)
      g.rect(x - 2, y - 2, 4, 4, C.cream)
    }
  if (p.bounceAt != null && w.time - p.bounceAt < 0.26)
    g.ring(px(w.enemies[0]), ground(w.enemies[0]), 23, 5, C.gold)
  if (EXAMPLES[i][1][d.n] === '!' && d.cue()) g.ring(px(p) + 15 * p.dir, ground(p) - 36, 9, 9, C.gold)
  for (const f of w.fx)
    if (f.type === 'silk' || f.type === 'fault')
      g.ring(
        px(f),
        ground(f) - f.z,
        (f.r * f.t) / f.life,
        ((f.r * f.t) / f.life) * (f.type === 'silk' ? 0.42 : 0.21),
        f.color
      )
  g.ctx.restore()
  mid(EXAMPLES[i][2], cx, 205, C.cream)
  mid('앞뒤는 캐릭터 기준   ·   금색은 타이밍에 맞춰 새로 누르기', 240, 234, C.gold)
}

// ESC  BACK at the top right of all three drills; the label takes a tap too.
function backKey(game, y) {
  const s = label(game, 'pause') + '  BACK',
    w = g.measure(s, 'm')
  g.text(s, 466, y, { f: 'm', c: C.gold, align: 'right' })
  tapLabel(game, 'pause', 466 - w, y, w, 12)
}

// Same battlefield, controls and framerate as the game. Tips go in
// the letterbox bands and leave the batting lane unobstructed.
export function showPractice(d, game) {
  const w = d.w,
    p = w.player,
    [title, seq, note] = EXAMPLES[d.index]
  drawWorld(w, { shake: game.settings.shake })
  const mid = (text, x, y, c, f = 'm') => g.text(text, x, y, { f, c, align: 'center', ol: C.ink })
  g.rect(0, 0, 480, 56, 'rgba(5,4,14,.94)')
  g.rect(0, 55, 480, 1, C.line)
  const labelHits = d.ok ? '성공  ' + d.hits + ' HITS' : w.combo > 0 ? w.combo + ' HITS' : 'PRACTICE'
  g.text(labelHits, 13, 9, { f: 'm', c: d.ok ? C.gold : C.cyan })
  mid(title, 240, 8, C.cream, 'l')
  backKey(game, 9)
  const hit = label(game, 'a')
  const names = commands((key) => label(game, key))
  const unit = game.touchMode ? 77 : 65
  const first = 240 - 0.5 * (seq.length - 1) * unit
  const timed = seq[d.n] === '!' || seq[d.n] === '*'
  const key = seq[d.n]
  const fire = timed && d.cue()
  for (const [i, k] of [...seq].entries()) {
    const now = i === d.n,
      done = i < d.n
    const x = first + i * unit
    const fill = done ? '#1e5a52' : now ? (d.retry ? C.red : fire ? C.gold : C.cyan) : '#24203d'
    const col = done ? C.green : now ? C.ink : C.dim
    g.rect(x - unit / 2 + 6, 31, unit - 12, 19, fill)
    if (i) mid('>', x - unit / 2, 34, done || now ? C.cream : C.line)
    // "Forward" swaps on the vault. Show the physical input here.
    const forward = k === '>' || k === 'G'
    const cmd =
      now && (forward || k === '<' || k === 'L')
        ? (forward === (p.dir === 1) ? '→' : '←') + '+' + (k === 'L' ? label(game, 'c') : hit)
        : names[k]
    g.text(cmd, x, 34, { f: 'm', align: 'center', c: col })
  }
  const hint = d.message
    ? d.ok
      ? note
      : d.message
    : !d.n
      ? '첫 타를 맞히고 밝은 칸 순서로 입력'
      : timed
        ? fire
          ? '지금  ' + hit
          : key === '*'
            ? '바닥에 튈 때 다시 공격'
            : '금빛이 번질 때 다시 공격'
        : key === 'B'
          ? '점프로 등을 넘어가자'
          : key === '>' && p.dir < 0
            ? '방향이 바뀌었다. 왼쪽으로 날리자'
            : note
  g.rect(0, 241, 480, 29, 'rgba(5,4,14,.95)')
  g.rect(0, 241, 480, 1, C.line)
  mid(hint, 240, 249, d.ok || fire ? C.gold : d.retry ? C.red : C.cream)
}

// Position the marker on the actual flight clock. The filled band is
// the same window as live combat, including hit-stop and early contact.
export function showBatting(d, game) {
  const w = d.w,
    a = w.belt.orb,
    hit = label(game, 'a')
  drawWorld(w, { hit, shake: game.settings.shake })
  const mid = (t, x, y, c, f = 'm') => g.text(t, x, y, { c, f, align: 'center', ol: C.ink })
  g.rect(0, 0, 480, 56, 'rgba(5,4,14,.95)')
  g.rect(0, 55, 480, 1, C.line)
  mid('도깨비공  ·  RETURN', 240, 8, C.cream, 'l')
  g.text('RETURN ' + d.hits + '   JUST HIT ' + d.perfect, 14, 10, { f: 'm', c: C.cyan })
  backKey(game, 10)
  const x = 144,
    y = 37,
    width = 192
  const time = (t) => Math.round(x + width * t)
  const t = a?.phase === 'back' ? a.t : 0
  const hot = goldWindow(a)
  const align = a ? Math.abs(a.land.y - w.player.y) <= 18 : true
  const clue =
    d.message ||
    (hot && align
      ? '지금  ' + hit
      : !a
        ? '연습공 자동 발사   ·   돌아오는 공을 노려 봐'
        : !align
          ? (a.land.y < w.player.y ? '↑  위' : '↓  아래') + '로 움직여 마름모에 발을 맞춰 봐'
          : '돌아오는 공이 금빛일 때  ' + hit + '   ·   흰 고리면 JUST HIT')
  const start = time(GOLD_OPEN),
    end = time(GOLD_CLOSE)
  const white = time(SWEET_AT - SWEET_WIDTH)
  g.rect(x, y, width, 7, '#332d4b')
  g.rect(start, y, end - start, 7, '#eca43a')
  g.rect(white, y, time(SWEET_AT + SWEET_WIDTH) - white, 7, '#fffce3')
  mid('돌아올 때', 94, 34, C.dim)
  mid(d.row === 0 ? '직선' : d.row < 0 ? '↑  윗줄' : '↓  아랫줄', 386, 34, C.cyan)
  const tick = time(d.retry && d.lastPress != null ? Math.max(0, d.lastPress) : Math.min(t, 1))
  g.rect(tick - 3, y - 5, 7, 17, C.ink)
  g.rect(tick - 1, y - 4, 3, 15, d.ok ? C.green : d.retry ? C.red : C.cyan)
  g.rect(0, 241, 480, 29, 'rgba(5,4,14,.95)')
  g.rect(0, 241, 480, 1, C.line)
  mid(clue, 240, 249, d.ok || (hot && align) ? C.gold : d.retry ? C.red : C.cream)
}

// The command strip leaves the whole pitch, including both edges of
// the floor, visible. A paused run and a fresh title practice share it.
export function showCounter(d, game) {
  const w = d.w
  drawWorld(w, { hit: label(game, 'a'), shake: game.settings.shake })
  g.rect(0, 0, 480, 34, 'rgba(6,4,16,.96)')
  const color = d.ok ? C.green : d.retry ? C.red : !d.ready ? C.cream : C.gold
  g.text(w.boss.def.name, 12, 3, { f: 'm', c: C.cream })
  g.text('성공 ' + d.hits + '회', 12, 19, { f: 's', c: C.cyan })
  g.text(d.clue, 226, 11, { f: g.measure(d.clue, 'm') <= 284 ? 'm' : 's', c: color, align: 'center' })
  backKey(game, 11)
  g.rect(0, 33, 480, 1, C.line)
  if (d.retry || !d.ready) {
    g.rect(0, 32, Math.round(d.progress * 480), 2, color)
  }
}

// Keep the page turn strips at the left and right edges independent. -1 and 1 are the ◀ ▶ of the
// picker, 0 its PRACTICE; the name between them is no button.
export function counterTarget(tap) {
  if (!tap || tap.y < 208 || tap.y >= 245 || tap.x < 58 || tap.x >= 429) return
  if (tap.x < 111) return -1
  if (tap.x >= 269 && tap.x < 322) return 1
  if (tap.x >= 328) return 0
}
export function counterList(boss, btn, touch) {
  const tint = '#251e41'
  for (const x of [58, 269]) {
    g.rect(x, 208, 53, 36, tint)
    g.box(x, 208, 53, 36, '#6f6088')
    g.text(x === 58 ? '◀' : '▶', x + 26, 219, { f: 'm', c: C.cream, align: 'center' })
  }
  g.rect(111, 208, 158, 36, '#16112a')
  g.text((touch ? '' : '↑↓  ') + 'STAGE ' + (boss.index + 1), 190, 212, { f: 's', c: C.dim, align: 'center' })
  g.text(boss.name, 190, 225, { f: 'm', c: C.cream, align: 'center' })
  g.rect(328, 208, 101, 36, '#49331e')
  g.box(328, 208, 101, 36, C.gold)
  g.text((touch ? '' : btn('d') + '  ') + 'PRACTICE', 378, 219, { f: 'm', c: C.gold, align: 'center' })
}
