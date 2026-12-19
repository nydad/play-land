import {active,strikeSpec,inReach} from './strikes.js'
// These moments belong to the street, independent of the loot and wave RNG.
const places = {
  0: { wave: 2, kind: 'snack', x: 673, y: 459, color: '#ffcc5e', icon: 12, label: '야시장 간식' },
  1: { wave: 1, kind: 'token', x: 793, y: 452, color: '#ffdf54', icon: 14, label: '황금 토큰을 쳐라!' },
  3: { wave: 2, kind: 'gust', x: 58, y: 406, color: '#69f5ef', label: '막차 돌풍' },
  4: { wave: 1, kind: 'petals', x: 658, y: 382, color: '#ffa2d8', label: '꽃비로 기력 충전' },
  6: { wave: 1, kind: 'cell', x: 667, y: 388, color: '#74e7ff', icon: 2, label: '타격으로 방전!' },
  7: { wave: 2, kind: 'ward', x: 667, y: 384, color: '#8dfaca', icon: 9, label: '산신의 가호' },
}

export function resetIncident(g) {
  const place = !g.road && !g.boss && places[g.stage]
  g.incident = place ? { ...place, age: -0.55, active: false, touched: new Set() } : null
}

const grounded = (e) => e.hp > 0 && !e.entry && !e.flying && !e.z && e.mode !== 'grabbed'
const nearby = (a, b, radius) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.6) < radius

function interrupt(g, e, seconds) {
  g.cancelCast(e)
  e.mode = 'seek'
  e.moving = false
  e.stun = Math.max(e.stun, seconds)
  e.cd = Math.max(e.cd, 0.36)
}

function gust(g, q, dt) {
  if (q.age < 0.88) return
  if (!q.sweeping) {
    g.sound('dash')
    q.sweeping = true
  }
  q.x += 687 * dt
  for (const e of g.enemies) {
    if (!grounded(e) || q.touched.has(e)) continue
    if (Math.abs(e.x - q.x) > 45 || Math.abs(e.y - q.y) > 39) continue
    q.touched.add(e)
    interrupt(g, e, 0.46)
    e.vx = 431
    e.vz = 219
    g.effect('dust', e.x, e.y, 0.24, q.color)
  }
  if (q.x > g.cam + 1030) g.incident = null
}

function struck(g,p,q){
  const a=p.attack
  return !!a?.swung && active(a) && inReach(strikeSpec(g,a.kind),p,q)
}

function benefit(g, q, p) {
  let label
  if (q.kind === 'token') {
    const old = g.score
    g.addPoints(1500)
    label = '보너스 +' + (g.score - old)
  } else if (q.kind === 'cell') {
    g.effect('ring', q.x, q.y - 45, 0.34, q.color, { r: 256 })
    for (const e of g.enemies) {
      if (!grounded(e) || !nearby(e, q, 256)) continue
      interrupt(g, e, 1.15)
      e.vx = 0
      g.effect('bolt', q.x, q.y - 44, 0.23, q.color, { tx: e.x, ty: e.y - e.h / 2 })
    }
    label = '방전!'
  } else if (q.kind === 'ward') {
    p.guard++
    label = '방어 +1'
  } else if (q.kind === 'snack' && p.hp < p.max) {
    const old = p.hp
    g.heal(p, 12)
    label = '체력 +' + (p.hp - old)
  } else if (p.energy < 100) {
    const old = Math.floor(p.energy)
    g.gain(p, q.kind === 'snack' ? 12 : 24)
    label = '기력 +' + (Math.floor(p.energy) - old)
  } else {
    const old = g.score
    g.addPoints(350)
    label = '보너스 +' + (g.score - old)
  }
  g.sound(q.kind === 'cell' ? 'reflect' : 'loot')
  g.effect('ring', q.x, q.y - 36, 0.23, q.color, { r: 55 })
  g.text(q.x, q.y - 100, label, q.color, 17)
  g.incident = null
}

export function updateIncident(g, dt) {
  const q = g.incident
  if (!q || g.phase !== 'fight' || g.road || g.boss || g.wave < q.wave) return
  if (g.wave > q.wave || q.age > 6.5 || (g.go && q.kind === 'gust')) {
    g.incident = null
    return
  }
  const living = g.alive()
  if (!living.length) return
  q.age += dt
  if (q.age < 0) return
  if (!q.active) {
    q.active = true
    q.x += g.cam
  }
  if (q.kind === 'gust') {
    gust(g, q, dt)
    return
  }
  if (q.kind === 'token') q.x -= 103 * dt
  const needsHit = q.kind === 'cell' || q.kind === 'token'
  const player = living.find((p) => (needsHit ? struck(g, p, q) : p.z < 35 && nearby(p, q, 54)))
  if (player) benefit(g, q, player)
}

function drawGust(q, t, { rect, text, poly }) {
  if (!q.sweeping) {
    text(q.label, 59, -78, 13, q.color, 'center', 'Dot', 3)
    for (let j = 0; j < 6; j++) {
      const x = 8 + j * 23 + ((t * 70) % 23)
      poly([x, -22, x + 9, -14, x, -6], q.color, 2)
    }
  }
  const span = q.sweeping ? 180 : 47
  for (let i = 0; i < 12; i++) {
    const y = i * 6 - 60 + 4 * Math.sin(t * 14 + i)
    const w = span * (0.45 + (i % 4) * 0.18)
    rect(12 - w, y, w, i % 3 ? 1 : 3, i % 2 ? '#7effff9a' : '#e1ffff9a')
  }
}

// Render in world coordinates. All drawing helpers are injected by the canvas layer.
export function drawIncidents(g, t, paint) {
  const q = g.incident
  if (!q?.active || g.phase !== 'fight' || g.wave !== q.wave) return
  const { c, icon, text, light, oval, rect, poly } = paint
  c.save()
  c.translate(q.x, q.y)
  c.globalAlpha *= Math.max(0, Math.min(1, (6.5 - q.age) * 3, q.age * 7))
  if (q.kind === 'gust') {
    drawGust(q, t, paint)
    c.restore()
    return
  }
  const bob = 4 * Math.sin(t * 5)
  const height = q.kind === 'token' || q.kind === 'cell' ? 53 : 35
  const y = bob - height
  oval(0, 0, 29, 7, q.color + '46')
  oval(0, 0, 29, 7, q.color, 1.5)
  light(0, y, 52, q.color + '8c')
  text(q.label, 0, y - 35, 12, q.color, 'center', 'Dot', 3)
  if (q.kind === 'petals') {
    for (let i = 0; i < 14; i++) {
      const a = t * 2.7 + i * 3
      const x = Math.cos(a) * (18 + (i % 5) * 5)
      const py = Math.sin(a) * 6 - ((i * 26 + t * 26) % 58)
      poly([x, py, x + 4, py - 5, x + 8, py - 3, x + 3, py + 1], i % 3 ? '#ffd5ef' : '#ff6ec3')
    }
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4 + t
      oval(11 * Math.cos(a), y + 11 * Math.sin(a), 7, 7, '#ffacd9')
    }
    oval(0, y, 6, 6, '#fff5c4')
  } else {
    c.save()
    if (q.kind === 'token') c.scale(0.66 + Math.sin(t * 7) * 0.32, 1)
    icon(q.icon, 0, y, 39)
    c.restore()
    for (let i = 0; i < 4; i++) {
      const a = t * 2 + (i * Math.PI) / 2
      const x = Math.cos(a) * 27
      const py = y + Math.sin(a) * 24
      const size = 2.6 + 1.6 * Math.sin(t * 7 + i)
      rect(x - size, py - 1, size * 2, 2, '#fffacb')
      rect(x - 1, py - size, 2, size * 2, '#fffacb')
    }
  }
  c.restore()
}
