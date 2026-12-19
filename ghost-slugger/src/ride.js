import { clamp } from './content.js'
import { inRange } from './chase.js'
import {
  art,
  c,
  rect,
  oval,
  slash,
  poly,
  text,
  head,
  grad,
  light,
  sprite,
  ink,
  cream,
  gold,
  cyan,
  red,
} from './paint.js'

const stripe = '#ff5270'
const colorOf = (r) => (r.id ? '#55efff' : '#ff535a')
const depth = (y) => 0.84 + (y - 300) / 720
const wrap = (d, len) => ((d % len) + len) % len

function highway(b) {
  const left = -Math.floor(b.skyline % 960)
  const img = art.highway,
    unit = img.height / 540
  // Keep the wet pavement between the painted lines. Its new lane markers
  // scroll independently so the road and far shore never move in lockstep.
  for (const [from, to, y, height] of [
    [250, 318, 248, 102],
    [332, 399, 350, 79],
    [415, 483, 429, 80],
  ]) {
    c.drawImage(img, 0, from * unit, img.width, (to - from) * unit, 0, y, 960, height + 1)
  }
  c.save()
  c.beginPath()
  c.rect(0, 0, 960, 249)
  c.clip()
  for (const x of [left, left + 960]) c.drawImage(art.highway, x, 0, 961, 540)
  c.restore()
  rect(0, 0, 960, 126, grad(0, 0, 0, 126, '#05081fca', '#060b2500'))
  rect(0, 241, 960, 285, grad(0, 241, 0, 526, '#14103092', '#1513385e', '#0b102e98'))
  // Bridge safety rail and its posts pass faster than the skyline.
  rect(0, 237, 960, 16, '#0c1022e8')
  rect(0, 237, 960, 2, '#6cbbe1')
  rect(0, 248, 960, 3, '#37d5f3')
  rect(0, 252, 960, 23, grad(0, 252, 0, 275, '#16e5ff42', '#19c7ff00'))
  for (let x = -wrap(b.road * 0.73, 164); x < 970; x += 164) {
    rect(x, 232, 9, 21, '#172440')
    rect(x + 1, 233, 3, 16, '#7d91b4')
    rect(x + 16, 242, 43, 3, '#ff7e91')
    rect(x + 23, 242, 28, 2, '#fff4d6')
  }
  for (const [y, scale] of [
    [349, 0.86],
    [428, 1.06],
  ]) {
    const span = 231 * scale
    for (let x = -wrap(b.road * scale, span); x < 970; x += span) {
      const l = 121 * scale
      poly([x, y, x + l, y, x + l - 5, y + 4, x - 6, y + 4], '#b0bde476')
    }
  }
  for (let i = 0; i < 37; i++) {
    const y = 260 + ((i * 47.53) % 241)
    const x = wrap(i * 127 - b.road * depth(y), 1240) - 180
    rect(x, y, 26 + (i % 6) * 23, i % 4 === 0 ? 2 : 1, i % 3 === 0 ? '#ffa7c038' : '#acd5ff31')
  }
  rect(0, 494, 960, 4, '#ffad657e')
  rect(0, 499, 960, 1, '#ffc886')
  for (let x = -wrap(b.road * 1.28, 120); x < 970; x += 120) slash(x, 500, 77, 9, '#ffba5d7a', 12)
}

function guide(b, d) {
  const active = b.riders.find((r) => inRange(r, d))
  const color = active ? gold : cyan
  const start = Math.max(0, Math.min(...b.riders.map((r) => r.x)) - 95)
  const end = Math.max(start, d.x)
  const y = d.y
  if (end - start > 1) {
    rect(start, y - 32, end - start, 64, grad(start, 0, end, 0, color + '00', color + '1e', color + '4f'))
    for (const offset of [-32, 32]) rect(start, y + offset, end - start, 1.6, color + '8e')
    for (let x = end - 82 - wrap(-b.t * 130, 60); x > start + 65; x -= 60)
      poly([x - 10, y - 8, x, y, x - 10, y + 8], color + 'a6', 3)
  }
  oval(d.x, y, 51, 11, '#0906208f')
  oval(d.x, y, 49, 11, color, 2)
  rect(d.x - 1, y - 47, 2, 42, color + 'b0')
  for (const r of b.riders) {
    const dy = d.y - r.y
    if (Math.abs(dy) < 40 || r.stun || d.x < r.x - 40) continue
    const s = Math.sign(dy),
      x = r.x + 90,
      yy = r.y - 17 + s * (5 + Math.sin(b.t * 14) * 4)
    for (let i = 0; i < 2; i++)
      poly([x - 10, yy - s * i * 11, x, yy + s * (7 - i * 11), x + 10, yy - s * i * 11], cyan, 4)
  }
}

function obstacle(b, w) {
  const danger = b.riders.some((r) => !w.touched.has(r.id) && w.x > r.x && Math.abs(r.y - w.y) < 42)
  if (w.x > 1005 && !danger) return
  const x = Math.min(942, w.x),
    y = w.y
  if (danger) {
    const width = clamp(x - 126, 0, 375)
    if (width > 5) {
      rect(x - width, y - 30, width, 60, grad(x - width, 0, x, 0, '#ff193800', '#ff11365e'))
      for (const i of [-1, 1]) rect(x - width, y + 30 * i, width, 2, '#ff4a59da')
      for (let n = 0; n < width / 47; n++) slash(x - 41 - n * 47, y - 30, 32, 60, '#ff48602b', 22)
    }
  }
  if (w.x < 1020) {
    oval(w.x, y, 55 * depth(y), 11, '#0c0927b0')
    light(w.x, y - 30, 55, '#ff4a5e67')
    sprite('bikes', 3, w.x, y, 53 * depth(y))
  }
  if (danger) {
    slash(x - 23, y - 110, 46, 31, '#d51a3a', 6)
    head('!', x, y - 95, 26, cream)
  }
}

function drone(b, d) {
  const ready = b.riders.some((r) => inRange(r, d))
  const x = d.x,
    y = d.y - 39 + Math.sin(b.t * 15) * 4,
    h = 69 * depth(d.y)
  const color = ready ? gold : '#5ff8ff'
  const scale = ready ? 1 + 0.045 * Math.sin(b.t * 27) : 1
  light(x, y - h * 0.55, 88, color + '52')
  sprite('bikes', 2, x, y, h, 1, Math.sin(b.t * 8) * 0.036)
  const cy = y - h / 2
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const a = x + sx * (h * 1.16 + 6) * scale,
        z = cy + sy * 42 * scale
      const line = [a - sx * 15, z, a, z, a, z - sy * 14]
      poly(line, ink, 6)
      poly(line, color, 3)
    }
  if (ready) {
    const tx = clamp(x, 100, 861)
    slash(tx - 73, cy - 85, 146, 32, gold)
    head('지금! 부스터', tx, cy - 69, 19, ink)
  }
}

function bike(b, r, duo) {
  const h = 111 * depth(r.y),
    x = r.x,
    y = r.y + Math.sin(b.t * 32 + r.id) * 1.1
  const accent = colorOf(r)
  const boosting = r.burst > 0
  const rear = x - h * 0.58,
    fy = y - h * 0.25
  oval(x, y, 88 * depth(y), 15 * depth(y), '#020417bb')
  oval(x, y, 69 * depth(y), 6, accent + '5c')
  if (!r.stun) {
    const length = (boosting ? 180 : 34) + Math.sin(b.t * 48) * 9
    const height = boosting ? 20 : 6
    light(rear, fy, boosting ? 87 : 32, '#50d9ff77')
    for (const [s, col] of [
      [1, '#237effb8'],
      [0.7, '#36edffed'],
      [0.45, '#fffed9'],
    ]) {
      poly([rear + 14, fy - height * s, rear - length * s, fy + height * 0.1, rear + 6, fy + height * s], col)
    }
    if (boosting) {
      for (let i = 0; i < 13; i++) {
        const xx = rear - 163 + wrap(i * 57 + b.t * 996, 180)
        rect(xx, fy - 64 + ((i * 31) % 92), 44 + (i % 5) * 14, 1 + (i % 2), i % 2 ? accent : '#b7ffffcc')
      }
    }
  }
  const lean = r.stun ? Math.sin(r.stun * 66) * 0.12 : -0.00018 * r.vy - (boosting ? 0.055 : 0)
  sprite('bikes', r.id, x, y, h, 1, lean, r.stun && Math.sin(b.t * 54) > 0 ? 1.7 : 0)
  if (duo) {
    slash(x - 52, y - h - 23, 46, 18, accent, 5)
    text(r.id + 1 + 'P', x - 29, y - h - 14, 13, ink)
  }
  const bx = x - 38
  rect(bx - 2, y + 7, 80, 9, ink)
  rect(bx, y + 9, 76, 5, '#29305b')
  rect(bx, y + 9, 76 * (1 - r.cd / 0.88), 5, r.stun ? red : r.cd ? cyan : gold)
}

function effects(b) {
  for (const q of b.effects) {
    const k = q.age,
      x = q.x - 92 * k,
      y = q.y,
      good = q.kind === 'hit'
    const col = good ? gold : stripe
    c.save()
    c.globalAlpha = clamp((0.84 - k) * 4, 0, 1)
    if (k < 0.38) {
      const p = k / 0.38
      light(x, y, (good ? 185 : 106) * (1 - p), col + 'b6')
      oval(x, y, 19 + 102 * p, 15 + 70 * p, col, (1 - p) * 8 + 1)
      for (let i = 0; i < (good ? 23 : 13); i++) {
        const angle = i * 2.39996
        const radius = (49 + ((i * 53) % 118)) * (1 - (1 - p) ** 2)
        const xx = x + Math.cos(angle) * radius,
          yy = y + Math.sin(angle) * radius * 0.72 + p * p * 24
        poly(
          [xx, yy, xx + Math.cos(angle) * (1 - p) * 29, yy + Math.sin(angle) * (1 - p) * 27],
          i % 2 ? cream : col,
          1 + 4 * (1 - p)
        )
      }
    }
    const tx = clamp(q.x, 128, 832),
      ty = Math.max(132, y - 44 - k * 77)
    const label = good ? (q.perfect ? '정중앙!  ' : '격추!  ') + '+' + q.points : '장벽 충돌!'
    head(label, tx, ty, good ? 30 : 21, col, 'center', 5)
    if (q.streak > 1) text(q.streak + '연속 격추', tx, ty + 31, 16, cream, 'center', 'Dot', 4)
    c.restore()
  }
}

function status(a, g, b) {
  rect(0, 0, 960, 63, '#070a20ec')
  rect(0, 62, 960, 2, '#4b5b83')
  rect(0, 62, (960 * b.t) / b.duration, 2, cyan)
  slash(7, 10, 49, 41, '#27334b', 7)
  for (const x of [24, 34]) rect(x, 23, 5, 16, cream)
  a.hot.push({ x: 0, y: 0, w: 62, h: 64, command: 'pause' })
  text('B O N U S   /   0 1', 74, 16, 10, cyan, 'left')
  head('한강 추격전', 72, 39, 27, cream, 'left')
  text('격추', 316, 31, 15, cream)
  for (let i = 0; i < 5; i++) {
    const x = 344 + 40 * i
    const success = b.results[i],
      live = i === b.n - 1 && b.drone
    const col = success ? gold : success === false ? '#963147' : live ? cyan : '#394365'
    slash(x, 16, 39, 31, col, 6)
    if (success) poly([x + 10, 31, x + 17, 38, x + 28, 24], ink, 4)
    else if (success === false) {
      poly([x + 13, 25, x + 25, 37], cream, 2.5)
      poly([x + 25, 25, x + 13, 37], cream, 2.5)
    } else text(String(i + 1), x + 19, 32, 15, live ? ink : cream)
  }
  head(b.hits + ' / 5', 582, 31, 25, gold)
  const remain = Math.max(0, b.duration - b.t)
  text('TIME', 697, 31, 12, '#bac5df')
  head(remain.toFixed(1), 776, 31, 27, remain < 4 ? stripe : cream, 'right')
  slash(803, 10, 149, 41, '#26324b', 8)
  text('건너뛰기  ▶', 878, 31, 15, cream)
  a.hot.push({ x: 796, y: 0, w: 164, h: 64, command: 'skip' })
  const gear = g.memories.includes(0) ? '' : '     4대  단서 복구'
  slash(257, 64, 446, 28, '#060b22e0')
  text('3대  다시 뽑기 +1' + gear + '     5대  기력 완충', 480, 78, 13, gold)
  rect(0, 507, 960, 33, '#080b22f5')
  const controls = a.touch
    ? '스틱으로 이동    부스터로 돌진'
    : b.riders.length === 2
      ? '1P  WASD + J       2P  방향키 + 숫자 1'
      : 'WASD   이동       J   부스터'
  text(controls, 480, 523, 14, cream)
  const velocity = Math.round(88 + b.speed * 0.168)
  text(velocity + ' km/h', 936, 523, 15, cyan, 'right')
  text('장벽 회피', 22, 523, 14, '#ff8191', 'left')
  if (b.t < 2.35) {
    const key = b.riders.length === 2 ? 'J / 숫자 1' : 'J'
    c.save()
    c.globalAlpha = clamp((2.35 - b.t) * 3, 0, 1)
    head('드론 5대를 격추하라!', 480, 138, 39, gold, 'center', 6)
    slash(206, 173, 548, 39, '#070b23eb', 11)
    text(
      a.touch
        ? '드론과 같은 줄에 맞춘 뒤 부스터 버튼을 누르세요!'
        : '드론과 같은 줄에 맞춘 뒤   ' + key + '   부스터로 돌진!',
      480,
      193,
      18,
      cream
    )
    c.restore()
  } else if (b.results.length === 5 && !b.effects.length) {
    slash(248, 126, 464, 90, '#080b26e8', 22)
    head(b.hits === 5 ? '완벽한 추격!' : b.hits + '대 격추!', 480, 154, 34, gold)
    const clue = g.memories.includes(0) ? '' : '   단서 복구'
    const prize =
      b.hits >= 3
        ? '다시 뽑기 +1' + (b.hits >= 4 ? clue : '') + (b.hits === 5 ? '   기력 완충' : '')
        : '다음 목적지로 출발!'
    text(prize, 480, 193, 17, cream)
  } else if (b.cue) head(b.cue.label, 480, 155, 28, stripe, 'center', 4)
}

export function drawRide(a, g) {
  const b = g.derby
  c.save()
  c.imageSmoothingEnabled = true
  highway(b)
  c.save()
  if (b.shake && a.data?.shake)
    c.translate(Math.sin(b.t * 211) * b.shake * 24, Math.sin(b.t * 143) * b.shake * 17)
  if (b.drone) guide(b, b.drone)
  const entities = [...b.walls, ...b.riders]
  if (b.drone) entities.push(b.drone)
  for (const item of entities.sort((a, b) => a.y - b.y)) {
    if (item === b.drone) drone(b, item)
    else if (item.touched) obstacle(b, item)
    else bike(b, item, b.riders.length === 2)
  }
  effects(b)
  c.restore()
  if (b.flash > 0 && a.data?.shake) rect(0, 65, 960, 442, 'rgba(255,240,176,' + b.flash * 2.1 + ')')
  status(a, g, b)
  c.restore()
}
