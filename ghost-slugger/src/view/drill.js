import * as g from '../core/gfx.js'
import { C, panel } from './ui.js'
import { EXAMPLES } from '../sim/drill.js'
import { playerKey } from './world.js'

export function showDrill(d, btn, touch) {
  const { w, index: i } = d,
    p = w.player
  const hit = btn('a'),
    jump = btn('b')
  const keys = {
    A: hit,
    B: jump,
    '<': '뒤+' + hit,
    '>': '앞+' + hit,
    '^': '↑+' + hit,
    v: '↓+' + hit,
    '*': hit,
    '!': hit,
  }
  const mid = (text, x, y, c, f = 's') => g.text(text, x, y, { c, f, align: 'center' })
  mid(touch ? '기술 이름을 눌러 다시 보기' : '↑↓  기술 시범', 124, 31, C.cyan)
  for (const [k, [title, seq]] of EXAMPLES.entries()) {
    const y = 43 + 30 * k,
      active = k === i
    panel(16, y, 217, 28)
    if (active) {
      g.rect(17, y + 1, 215, 26, '#252449')
      g.rect(16, y, 3, 28, C.cyan)
    }
    g.text(title, 26, y + 8, { f: 'm', c: active ? C.gold : C.dim })
    const inputs = [...seq].map((key) => keys[key])
    const pad = 4
    let x = 220 - inputs.reduce((n, t) => n + g.measure(t, 's'), 0) - pad * (inputs.length - 1)
    for (const [n, key] of inputs.entries()) {
      const hi = active && n === d.n - 1
      const size = g.measure(key, 's')
      if (hi) g.rect(x - 1, y + 7, size + 2, 14, seq[n] === '*' || seq[n] === '!' ? C.gold : C.cyan)
      g.text(key, x, y + 10, { f: 's', c: hi ? C.ink : active ? C.cream : C.dim })
      x += size + pad
    }
  }
  panel(241, 42, 222, 180)
  mid('DEMO   ×0.5', 352, 48, C.cyan)
  const cx = 352,
    base = 190,
    sc = 0.745
  g.ctx.save()
  g.ctx.beginPath()
  g.ctx.rect(244, 60, 216, 136)
  g.ctx.clip()
  g.rect(245, 166, 214, 32, '#221a33')
  for (const y of [168, 174, 183, 195]) g.rect(245, y, 214, 1, '#392847')
  const center = Math.min(184, Math.max(134, p.x + 15 * p.dir))
  const px = (e) => cx + Math.round((e.x - center) * 1.1)
  for (const a of [...w.enemies, p]) g.oval(px(a), base + 1, 19, 3, '#100d20')
  for (const e of w.enemies)
    g.spr(e.frame, px(e), base - e.z * 1.1, { flip: e.dir < 0, scale: sc, flash: w.hitstop ? 0.45 : 0 })
  g.spr(playerKey(p), px(p), base - p.z * 1.1, { flip: p.dir < 0, scale: sc })
  for (const f of w.fx)
    if (f.type === 'spark' && f.t < 0.085) {
      const x = cx + (f.x - center) * 1.1,
        y = base - f.z * 1.1
      g.rect(x - 7, y - 1, 14, 2, C.gold)
      g.rect(x - 1, y - 7, 2, 14, C.gold)
      g.rect(x - 2, y - 2, 4, 4, C.cream)
    }
  if (p.bounceAt != null && w.time - p.bounceAt < 0.26) g.ring(px(w.enemies[0]), base, 23, 5, C.gold)
  g.ctx.restore()
  mid(EXAMPLES[i][2], cx, 205, C.cream)
  mid('앞뒤는 캐릭터 기준   ·   금색은 타이밍에 맞춰 새로 누르기', 240, 234, C.gold)
}
