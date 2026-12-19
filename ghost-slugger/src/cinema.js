import { clamp } from './content.js'
import {
  c,
  art,
  rect,
  oval,
  slash,
  head,
  text,
  poly,
  grad,
  light,
  icon,
  sprite,
  motes,
  portrait,
  panelImage,
  backdrop,
  cream,
  ink,
  gold,
  cyan,
  red,
  muted,
} from './paint.js'

const colors = ['#ff4c50', cyan, gold, '#ff693e', '#d990ff', '#e75c43', '#8ccaff']
export function cinema(a) {
  const s = a.story,
    f = s.pages[s.index],
    t = s.elapsed
  const idx = f.speaker,
    color = colors[idx] || colors[6],
    illustrated = typeof f.scene === 'number'
  const boss = f.scene === 'ballpark' ? 3 : f.scene === 'temple' ? 4 : null
  if (illustrated) {
    panelImage('story' + (1 + (f.scene >> 2)), f.scene % 4, 0, -45, 960, 540)
  } else {
    backdrop(f.scene)
    rect(0, 0, 960, 540, grad(0, 0, 960, 0, '#060d2375', '#090a1f10', '#05081890'))
    motes(a.t, f.scene === 'temple' || f.scene === 'bridge', 35)
    if (boss) {
      light(643, 249, 253, color + '55')
      sprite('lords', (boss - 3) * 4 + 2, 671, 432, 362, -1)
      sprite('hero', 4, 212, 447, 218)
    } else {
      sprite('hero', 0, 270, 444, 231)
      sprite('jin', 4, 645, 449, 235, -1)
    }
  }
  rect(0, 0, 960, 118, grad(0, 0, 0, 118, '#02051aaf', '#02051a00'))
  rect(0, 0, 960, 8, ink)
  slash(-11, 20, 332, 35, '#070a22ed')
  slash(-13, 20, 53, 35, red)
  text(f.slug, 54, 38, 15, cream, 'left')
  slash(782, 18, 195, 39, '#05091dd9')
  text(a.touch ? '장면 건너뛰기 ▶' : 'ESC   건너뛰기 ▶', 875, 38, 14, cream)
  rect(0, 315, 960, 225, grad(0, 315, 0, 455, '#05061800', '#06061abe', '#080a20'))
  rect(0, 398, 960, 142, '#090b22ee')
  rect(0, 398, 960, 2, color)
  const x = idx >= 0 ? 197 : 68
  if (idx >= 0) {
    c.save()
    c.translate(-44 * Math.max(0, 1 - t * 6) ** 2, 0)
    slash(25, 366, 160, 150, ink, 15)
    slash(29, 362, 152, 150, color, 15)
    c.beginPath()
    c.moveTo(47, 365)
    c.lineTo(178, 365)
    c.lineTo(163, 509)
    c.lineTo(32, 509)
    c.closePath()
    c.clip()
    portrait(idx, 30, 364, 150, 147)
    c.restore()
  }
  slash(x - 8, 377, Math.max(126, f.name.length * 18 + 42), 36, color, 12)
  head(f.name, x + 12, 395, 19, ink, 'left')
  text(f.line, x, 447, 22, cream, 'left', 'Dot', 0, 730)
  text(f.line2, x, 483, 21, cream, 'left', 'Dot', 0, 730)
  const w = s.pages.length * 26
  for (let i = 0; i < s.pages.length; i++)
    slash(917 - w + i * 26, 391, 22, 6, i <= s.index ? color : '#e2e4ff96', 3)
  if (s.index > 0) {
    text('◀  이전', x, 519, 12, muted, 'left')
    a.hot.push({ x: x - 18, y: 499, w: 115, h: 41, command: 'left' })
  }
  text(a.touch ? '다음' : 'J   다음', 891, 518, 13, cream, 'right')
  poly([904, 511, 914, 511, 909, 518 + Math.sin(a.t * 7) * 2], color)
  a.hot.push(
    { x: 766, y: 0, w: 194, h: 85, i: null, command: 'skip' },
    { x: 0, y: 0, w: 960, h: 540, command: 'ok' }
  )
  if (t < 0.1) rect(0, 0, 960, 540, 'rgba(4,5,18,' + (0.45 - t * 4.5) + ')')
}
export function finale(a) {
  const b = a.ball,
    delta = b.t - b.impact,
    hit = b.hit,
    time = a.t
  const u = clamp((b.t - 0.62) / (b.impact - 0.62), 0, 1.6)
  backdrop('ballpark')
  rect(0, 0, 960, 540, grad(0, 0, 0, 480, '#07051ca8', '#170b2366', '#110d29aa'))
  light(761, 266, 242, '#5ad8ffaa')
  motes(time, false, 62)
  rect(0, 0, 960, 59, ink)
  rect(0, 478, 960, 62, ink)
  text('9회 말     2 OUT     만루', 35, 31, 16, gold, 'left')
  text('결승구     /     ' + b.n + '차 시도', 924, 31, 15, cream, 'right')
  const hitTime = Math.max(0, hit - 0.12)
  if (hit > 0.12) {
    c.save()
    c.beginPath()
    c.rect(0, 57, 960, 421)
    c.clip()
    panelImage('story2', 3, 0, -4, 960, 540)
    c.restore()
  } else {
    oval(213, 430, 92, 14, '#05071d88')
    sprite('hero', b.swing > 0.11 ? 6 : b.swing > 0 ? 7 : 4, 211, 430, 202)
    c.save()
    c.beginPath()
    c.moveTo(717, 109)
    c.lineTo(930, 109)
    c.lineTo(877, 332)
    c.lineTo(664, 332)
    c.clip()
    panelImage('story1', 2, 567, 108, 393, 224)
    c.restore()
    poly([717, 109, 930, 109, 877, 332, 664, 332, 717, 109], gold, 3)
    slash(713, 312, 172, 34, ink)
    text('투수  한별', 799, 329, 16, gold)
    const x = hit ? 341 : 734 - 393 * u,
      y = hit ? 330 : 330 - 125 * Math.max(0, 1 - u) - 62 * Math.sin(Math.min(1, u) * Math.PI)
    const near = Math.abs(delta) < (b.n === 1 ? 0.23 : 0.36)
    light(341, 330, 90, near ? '#ffdb58ae' : '#ffdb5844')
    oval(341, 330, 69, 69, near ? cream : gold, 4)
    oval(341, 330, 26, 26, '#fff5c7', 2)
    for (let j = 8; j >= 1; j--) oval(x + j * 11, y - j * 2, 20 - j * 2, 18 - j * 2, '#defcff75')
    light(x, y, 73, '#6afcf9aa')
    icon(15, x, y, 41 + u * 7)
    if (b.t < 0.66) head('마지막 한 공!', 480, 124, 43, cream, 'center', 5)
    else if (near) head('지금!', 342, 212, 41, gold, 'center', 5)
    else if (delta > 0.38) head('한 번 더!', 480, 146, 42, gold, 'center', 5)
  }
  if (hit) {
    if (hit < 0.22 && a.data.shake)
      rect(0, 57, 960, 421, 'rgba(255,245,217,' + Math.sin((hit / 0.22) * Math.PI) * 0.78 + ')')
    if (hitTime > 0.11) {
      c.save()
      c.translate(457, 399)
      c.transform(1, 0, -0.18, 1, 0, 0)
      head(b.perfect ? 'PERFECT!' : 'HOME RUN!', 0, 0, 79, gold, 'center', 10)
      c.restore()
    }
  }
  text(
    hit
      ? '다이아몬드 너머, 서울의 시간이 흐르기 시작했다.'
      : b.n === 3
        ? '단비야, 공을 끝까지 봐.'
        : a.touch
          ? '공이 원에 닿을 때 화면을 터치하세요.'
          : '공이 원에 닿을 때   J   또는   ENTER   로 타격!',
    480,
    508,
    17,
    cream
  )
  a.hot.push({ x: 0, y: 0, w: 960, h: 540, command: 'ok' })
}
