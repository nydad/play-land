// The story: three stills, panned a pixel at a time inside a letterbox, captions typed in. The
// attract loop plays it, and so does a GATE 0 run before its first stage card.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { C, btn, tapLabel } from '../view/ui.js'

export const PANEL = 165
export function night(char = 'danbi') {
  return [
    {
      img: 'story_radio',
      tag: '23:59  을지로 3가',
      lines: ['꺼 둔 라디오가 켜졌다.', '중계다. 오늘은 경기가 없다.'],
      pan: 1,
    },
    // the first pitch; the LAST PITCH at 05:46 is the second. The still is Danbi's face, so
    // Taejin's night shows only the ball: the still's right edge, framed as an inset
    {
      img: 'story_ball',
      tag: '00:00  을지로 3가',
      lines: ['공이 날아왔다.', '던진 놈은 안 보인다.'],
      pan: -1,
      crop: char !== 'danbi' ? [308, 0, 172, 188] : null,
    },
    // the gate opens over the ballpark at 00:00: the still is Jamsil, so the tag says so
    {
      img: 'story_gate',
      tag: '00:00  잠실',
      lines: ['잠실 하늘이 갈라졌다.', '배트를 들었다.'],
      pan: 1,
    },
  ]
}

export function drawPanel(game, p, frame, len, typed, live = false) {
  const top = 16,
    bottom = 218,
    win = bottom - top
  g.rect(0, 0, W, H, C.ink)
  if (!p) return
  const im = g.img[p.img]
  if (im && p.crop) {
    const [sx, sy, sw, sh] = p.crop
    const x = Math.round((W - sw) / 2),
      y = top + Math.round((win - sh) / 2)
    g.ctx.drawImage(im, sx, sy, sw, sh, x, y, sw, sh)
    g.box(x - 2, y - 2, sw + 4, sh + 4, C.line)
  } else if (im) {
    const range = Math.max(0, im.height - win),
      k = Math.floor((range * frame) / len)
    const y = top + Math.max(0, (win - im.height) / 2) - (p.pan > 0 ? k : range - k)
    g.image(p.img, (W - im.width) / 2, y)
  } else g.plate('nightmap')
  g.rect(0, 0, W, top, C.ink)
  g.rect(0, bottom, W, H - bottom, C.ink)
  const fade = Math.max(1 - frame / 10, (frame - len + 10) / 10)
  if (fade > 0) g.ditherFade(fade)
  if (frame >= 10) {
    g.text(p.tag, 12, bottom + 5, { f: 's', c: C.red })
    const words = p.lines.join('\n').slice(0, typed)
    words.split('\n').forEach((line, j) => g.text(line, 12, bottom + 15 + j * 12, { f: 'm', c: C.cream }))
  }
  // live: the caller steps with stepNight. A press or a tap anywhere turns one page; SKIP, by its key
  // or by a tap on the word, drops the story
  if (!live) return
  if (game.touchMode) {
    g.text('TAP  NEXT', W - 82, 5, { f: 's', c: C.cream, align: 'right' })
    g.rect(W - 70, 2, 64, 20, C.ink)
    g.box(W - 70, 2, 64, 20, C.dim)
    g.text('SKIP »', W - 38, 6, { f: 'm', c: C.gold, align: 'center' })
    return tapLabel(game, 'back', W - 70, 2, 64, 20)
  }
  let x = W - 12
  for (const [b, s] of [
    ['back', 'SKIP'],
    ['ok', 'NEXT'],
  ]) {
    const label = btn(game, b) + ' ' + s,
      w = g.measure(label, 's')
    x -= w
    g.text(label, x, 4, { f: 's', c: C.cream })
    tapLabel(game, b, x, 4, w, 9)
    x -= g.measure('   ', 's')
  }
}

// The live PROLOGUE, one frame. s = { pf, on } lives on the scene: pf is the story's frame (the
// panel is pf / PANEL), on counts the real frames the panel in view has been up. A press turns one
// page: while a panel is still coming in (its fade, its caption being typed) the press finishes
// that panel, and the next one goes on. No panel can be left before it has been up HOLD frames,
// so a held or repeated press cannot wipe the story. skip (the pause key) ends it at once.
// Returns false when the story is over.
export const HOLD = 24
export function stepNight(s, panels, press, skip) {
  const end = PANEL * panels.length
  if (skip || s.pf >= end) return false
  const i = Math.floor(s.pf / PANEL),
    t = s.pf % PANEL
  s.on = (s.on || 0) + 1
  const full = 10 + panels[i].lines.join('\n').length
  if (press && t < full) s.pf = i * PANEL + full
  else if (press && s.on >= HOLD) s.pf = (i + 1) * PANEL
  else s.pf++
  if (Math.floor(s.pf / PANEL) !== i) s.on = 0
  return s.pf < end
}
