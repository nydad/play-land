// One set of panels for the attract loop and the selected slugger's first at-bat.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { C, btn } from '../view/ui.js'
import { CHARACTERS } from '../data/characters.js'

export const PANEL = 165
export function night(char = 'danbi') {
  return [
    {
      img: 'story_radio',
      tag: '23:59  을지로 3가',
      pan: 1,
      lines: ['꺼 둔 라디오에서 내 이름이 들렸다.', '"서울의 마지막 타자, ' + CHARACTERS[char].name + '!"'],
    },
    {
      img: char === 'taejin' ? 'story_king_solo' : 'story_ball',
      tag: '00:00  초구',
      pan: -1,
      lines:
        char === 'taejin'
          ? ['공을 집자 흑범의 목소리가 울렸다.', '"매듭은 여섯. 마지막 하나는 내 발톱에 걸어 뒀지."']
          : ['라디오 옆에 있던 공이 눈앞으로 떠올랐다.', '붉은 실밥에 매듭이 여섯 개.'],
    },
    {
      img: 'story_gate',
      tag: '00:00  잠실 야구장 상공',
      pan: 1,
      lines: [
        '다시 라디오가 울렸다. "매듭을 풀고 이 공으로 붉은 달을 깨라."',
        '"해가 먼저 뜨면 서울은 영영 저승이 된다."',
      ],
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
  if (im) {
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
