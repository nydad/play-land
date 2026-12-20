// The story: three stills, panned a pixel at a time inside a letterbox, captions typed in. The
// attract loop plays it, and so does a GATE 0 run before its first stage card.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { C, btn } from '../view/ui.js'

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
      crop: char === 'taejin' ? [308, 0, 172, 188] : null,
    },
    // the gate is seen from where the slugger stands: STAGE 1 starts here at 00:00, Jamsil is STAGE 2
    {
      img: 'story_gate',
      tag: '00:00  을지로 3가',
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
  if (live)
    g.text((game.touchMode ? 'TAP' : btn(game, 'ok')) + ' SKIP', W - 12, 4, {
      f: 's',
      c: C.cream,
      align: 'right',
    })
}
