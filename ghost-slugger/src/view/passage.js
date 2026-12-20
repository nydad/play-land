import * as g from '../core/gfx.js'
import { W, H, ZOOM, clamp } from '../core/util.js'

const INK = '#0b0818',
  GOLD = '#ffd553'
const line = (x, y, w, h, color) => {
  g.ctx.fillStyle = color
  g.ctx.fillRect(x, y, w, h)
}

// Artwork is anchored to the floor. The same bolt stays beside a fallen
// enemy as the camera moves. Mark the repeating landings with brass lips.
function surface(w, q, y) {
  const plate =
    g.img['steps' + ({ light: 6, pin: 7, moon: 8, lift: 9, cairn: 10, signal: 12 }[q.kind] ?? w.stage)]
  if (!plate) {
    line(-12, -12, W + 24, H + 24, INK)
    return
  }
  const height = plate.height
  const scroll = Math.round((y - w.blocks[q.first].y0) * ZOOM)
  const offset = (((scroll + (q.dir < 0 ? 445 : 105)) % height) + height) % height
  for (let ty = -offset; ty < H + 12; ty += height) {
    g.ctx.drawImage(plate, -12, ty)
    if (q.kind === 'moon') {
      // A shimmer hides the join between two panels of reflected water.
      for (let j = 0; j < 6; j++)
        line(-12, ty - 12 + j * 4, W + 24, 4, 'rgba(5,21,59,' + (1 - Math.abs(j - 2.5) * 0.29) + ')')
      for (let i = 0; i < 12; i++) {
        const px = 80 + i * 27 + 7 * Math.sin(i * 13 + w.time * 1.8)
        line(px, ty + 4 * Math.cos(i * 2.2) + 1, 4 + 5 * (1 + Math.cos(i * 3.7 + w.time)), 1, '#2572a0')
      }
      continue
    }
    line(-12, ty - 1, W + 24, 4, INK)
    line(50, ty, W - 100, 1, '#986550')
    for (let i = 54; i < W - 50; i += 24) line(i, ty, 3, 1, '#ffc792')
  }
  if (offset < 12)
    g.ctx.drawImage(plate, 0, height - 12 + offset, 504, 12 - offset, -12, -12, 504, 12 - offset)
  if (q.kind === 'signal') trainRoof(w, plate, offset)
  if (q.kind === 'lift') freightCar(w, q, Math.abs(scroll))
  if (q.kind === 'moon') ripples(w)
  // Soft top shade behind the HUD. Keep the ground itself unobstructed.
  for (let j = 0; j < 9; j++) line(-10, 25 + 10 * j, W + 20, 10, 'rgba(6,8,25,' + (9 - j) * 0.057 + ')')
  line(-10, 114, W + 20, H - 100, 'rgba(12,5,28,0.14)')
  for (let i = 0; i < 9; i++) {
    const t = w.time
    const x = (i % 2 ? W - 26 : 26) + Math.floor(14 * Math.sin(i * 4.2 + t))
    const y = (((i * 71 + Math.floor(t * (w.stage === 5 ? -22 : 19)) - scroll) % H) + H) % H
    line(x, y, 2, 2, w.stage === 3 || w.stage === 2 ? '#8dedff' : '#ffe09f')
  }
  // At the last landing, show where the side street opens up.
  const last = w.blocks[q.last]
  const d = Math.abs(y - last.y1)
  if (d < 92) {
    const px = w.cam.x + 288,
      py = w.cam.y + 128 + q.dir * d
    g.spr('folk:0', px, py, { flip: true, scale: 0.92 })
  }
}

export function door(w) {
  const q = w.blocks[w.belt.index + 1]?.pass
  if (!q || w.room.pass) return
  const d = w.room.end - w.cam.x
  if (d > 230) return
  const x = w.room.end + 194,
    y = w.floor[0] - 4
  // A backdrop entrance, entirely behind the fighters. Its gate and the
  // sotdae scroll out of view with the facade. No overlap-based trigger.
  g.rect(x - 36, y - 62, 72, 59, '#120e22')
  const glow = w.stage === 3 || w.stage === 2 ? '#458abb' : '#dd692a'
  const angle = q.dir === -1 ? 1 : -1
  for (let j = 0; j < 9; j++) {
    const dx = 16 + j * 2,
      sy = y - 45 + j * 5
    g.rect(x - dx, sy, dx * 2, 1.4, j === 8 ? glow : '#735451')
  }
  for (let k = 0; k < 2; k++) {
    const yy = y - 22 + angle * (k * 8 + (Math.floor(w.time * 4) % 3))
    for (let j = -6; j <= 6; j++) g.rect(x + j, yy + Math.abs(j) * angle, 1, 2.4, GOLD)
  }
  g.spr(w.stage === 1 ? 'folk:13' : 'folk:12', x, y, { scale: 1.03 })
  g.spr('folk:0', x - 67, y - 2, { flip: true })
}

// Short directional background wipe. The world and input never stop;
// projectiles, drops and pursuers remain on top throughout.
export function drawTurn(w, sideStreet) {
  const r = w.room,
    q = r.pass,
    prev = w.blocks[r.index - 1]?.pass
  const u = clamp((w.time - w.belt.started) / 0.32, 0, 1)
  const entering = q && q.first === r.index
  const crossing = (entering || (!q && prev)) && u < 1
  if (!crossing) {
    if (q) surface(w, q, w.cam.y)
    else {
      sideStreet(w)
      door(w)
    }
    return
  }
  if (entering) sideStreet(w)
  else surface(w, prev, r.y0)
  const ctx = g.ctx
  const s = u * u * (3 - 2 * u)
  const h = Math.round(s * (H + 24)),
    n = Math.round(s * (W + 24))
  ctx.save()
  ctx.beginPath()
  if (entering) ctx.rect(-12, q.dir < 0 ? -12 : H + 12 - h, W + 24, h)
  else ctx.rect(W + 12 - n, -12, n, H + 24)
  ctx.clip()
  if (entering) surface(w, q, w.cam.y)
  else sideStreet(w)
  ctx.restore()
  const y = entering && q.dir < 0 ? h - 12 : H + 12 - h
  if (entering) {
    line(-12, y - 3, W + 24, 6, INK)
    line(-12, y - 1, W + 24, 1, GOLD)
  } else {
    line(W + 9 - n, -12, 6, H + 24, INK)
    line(W + 11 - n, -12, 1, H + 24, GOLD)
  }
}

// The rails are clear of the player's head and feet. Hold a quiet mark
// there even while moving, with a stronger pulse once the exit opens.
export function drawPassSign(w) {
  const q = w.room.pass
  if (w.arena || w.player.dying || w.phase === 'clear') return
  const open = w.phase === 'go'
  const dir = q.dir,
    bright = open && w.player.inp.y !== dir
  const u = Math.floor(w.time * 6) % 3
  const y = dir < 0 ? 70 : 224
  for (const x of [21, W - 21]) {
    if (Math.abs((w.player.x - w.cam.x) * ZOOM - x) < 43) continue
    g.alpha(bright ? 1 : 0.77)
    if (bright) g.text('GO', x, y - dir * 17 - 6, { f: 'm', c: GOLD, align: 'center', ol: INK })
    for (let k = 0; k < 3; k++) {
      const cy = y + dir * (k * 9 - 5)
      const color = u === k ? '#fff8d0' : open ? '#ffb938' : '#46dfdd'
      for (let i = -8; i <= 8; i++) g.rect(x + i, cy - dir * Math.abs(i) - 2, 1, 7, INK)
      for (let i = -7; i <= 7; i++) g.rect(x + i, cy - dir * Math.abs(i), 1, 3, color)
    }
    g.alpha(1)
  }
}

function freightCar(w, q, scroll) {
  const top = 146
  line(-12, 122, 504, 24, 'rgba(12,10,26,0.67)')
  // Two fixed cables reel along the shaft past a waist-height railing.
  for (const x of [24, W - 27]) {
    line(x - 3, -12, 9, 180, INK)
    line(x - 1, -12, 5, 180, '#6e4545')
    for (let y = -10 + (Math.floor(scroll * 0.45) % 6); y < 148; y += 6) line(x - 1, y, 4, 2, '#b17768')
  }
  for (const y of [top - 23, top - 11]) {
    line(24, y, W - 48, 6, INK)
    line(24, y + 1, W - 48, 3, '#755666')
    line(24, y + 1, W - 48, 1, '#bf9683')
  }
  for (let x = 24; x < W; x += 72) {
    line(x - 4, top - 27, 10, 30, INK)
    line(x - 2, top - 26, 6, 29, '#ad6d42')
    line(x - 2, top - 26, 2, 29, '#efb465')
  }
  line(-12, top - 4, 504, 128, INK)
  for (const y of [top - 2, top + 116]) {
    line(-12, y, 504, 6, '#483938')
    for (let i = -8; i < W + 12; i += 21)
      for (let n = 0; n < 6; n++) line(i - n, y + n, 10, 1, n === 0 ? '#ffe398' : '#cb8339')
  }
  if (g.img.steps11) g.ctx.drawImage(g.img.steps11, -12, top + 4)
  const total = Math.abs(w.blocks[q.last].y1 - w.blocks[q.first].y0) * ZOOM
  const level = Math.floor(1 + (11 * scroll) / total + 0.001)
  line(214, 44, 52, 21, INK)
  line(216, 46, 48, 17, '#3b1321')
  g.text('↑  ' + String(level).padStart(2, '0') + 'F', w.cam.x + 160, w.cam.y + 32, {
    c: '#ffbf5a',
    f: 'm',
    align: 'center',
  })
}
function ripples(w) {
  for (const a of [w.player, ...w.enemies]) {
    if (a.z > 2 || a.hidden || a.st === 'enter' || a.dead) continue
    const u = (w.time * 1.45 + Math.abs(a.x) * 0.013) % 1
    g.alpha(0.6 * (1 - u))
    g.oval(a.x, a.y, 12 + u * 22, 4 + u * 11, '#a3edff')
    g.oval(a.x, a.y, 8 + u * 17, 2 + u * 9, '#5871fe')
    g.alpha(1)
  }
}

function trainRoof(w, plate, offset) {
  // Draw the passing windows at train speed. A batted brake lever
  // slows the city and real projectiles together.
  const h = plate.height,
    v = w.trial
  const j = (h + offset - Math.round(v?.rail || 0)) % h
  for (let y = -j; y < H + 14; y += h) {
    for (const x of [0, 422]) g.ctx.drawImage(plate, x, 0, 82, h, x - 12, y, 82, h)
  }
  for (let i = 0; i < 23; i++) {
    const y = ((i * 43 + w.time * 212) % H) | 0
    const x = (i * 79) % W
    line(x, y, 1, 5, 'rgba(170,223,255,0.59)')
    line(x - 1, y + 5, 1, 4, 'rgba(177,225,255,0.42)')
  }
  for (const x of [21, 298])
    g.spr(v?.brake > 0 ? 'tale:1' : 'tale:0', w.cam.x + x, w.cam.y + 121, { scale: 0.76 })
}
