import * as g from '../core/gfx.js'
import { C, panel, btn as label } from './ui.js'
import { EXAMPLES, PER_PAGE } from '../sim/drill.js'
import { playerKey, drawWorld } from './world.js'

// Share the visible edges with pointer navigation. A tap on the first
// syllable of a name must always pick the move, including on a phone.
const LEFT = 28,
  RIGHT = 444,
  DEMO = 242,
  TOP = 42,
  ROW = 30,
  END = TOP + ROW * PER_PAGE
export function drillTarget(i) {
  if (!i || i.y < TOP || i.y >= END) return
  if (i.x >= LEFT && i.x < DEMO - 4) return Math.floor((i.y - TOP) / ROW)
  if (i.x >= DEMO && i.x < RIGHT) return 'practice'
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
  mid((touch ? '누르기  ·  ' : '↑↓  ') + group, 132, 31, C.cyan)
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
  g.rect(319, 45, 121, 14, '#42253c')
  mid(touch ? '여길 눌러 직접 연습' : btn('d') + '   직접 연습', 380, 48, C.gold)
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
  g.text(label(game, 'pause') + '  돌아가기', 466, 9, { f: 'm', c: C.gold, align: 'right' })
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
