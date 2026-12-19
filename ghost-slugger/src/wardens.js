import { clamp } from './content.js'

export const wardenNames = ['적면장승', '청사 차사', '불가사리']
const roster = [
  { type: 2, hp: 240, h: 150, speed: 83, power: 10, points: 650 },
  { type: 1, hp: 340, h: 152, speed: 119, power: 13, points: 900 },
  { type: 2, hp: 470, h: 150, speed: 98, power: 16, points: 1250 },
]
const gold = '#ffce58',
  scarlet = '#ff5268',
  steel = '#93e4ff'

// Upgrade one member of the last reinforcement group in place, keeping
// its entry side and walk-in. No extra random rolls or boss-room flags.
export function spawnWarden(g, e) {
  if (!e || g.warden || g.boss || g.road || ![0, 3, 6].includes(g.stage)) return
  const id = g.stage / 3
  const base = roster[id]
  const max = Math.round(base.hp * g.rules[3] * (g.players.length > 1 ? 1.4 : 1))
  Object.assign(e, base, {
    warden: id,
    boss: false,
    elite: false,
    max,
    hp: max,
    speed: base.speed * g.rules[4],
    cd: id === 0 ? 0.78 : 0.49,
    plates: 0,
    turn: 0,
  })
  delete e.variant
  g.warden = e
  return e
}

function prepare(g, e, kind) {
  e.kind = kind
  e.mode = 'wind'
  e.turn++
  e.ox = e.x
  e.oy = e.y
  if (kind === 'quakeLine') {
    e.range = 288
    e.depth = 33
    e.wind = 1.03
  } else if (kind === 'tether') {
    e.range = 460
    e.depth = 28
    e.wind = 0.87
  } else if (kind === 'absorb') {
    e.range = 0
    e.depth = 0
    e.charging = true
    e.wind = 1.38
  } else {
    e.range = 124 + 21 * e.plates
    e.depth = 47 + 5 * e.plates
    e.wind = 0.78 + 0.06 * e.plates
  }
  e.wind /= Math.sqrt(g.rules[4])
  e.clock = e.wind
  g.sound('warn')
}

function advanceQuake(g, e, dt) {
  if (e.pulse >= e.range) return
  const old = e.pulse
  e.pulse = Math.min(e.range, old + dt * 525)
  for (const p of g.alive()) {
    const x = Math.abs(p.x - e.ox)
    if (e.swept.has(p) || Math.abs(p.y - e.oy) >= e.depth || x > e.range) continue
    if (x < old - 17 || x > e.pulse + 17) continue
    e.swept.add(p)
    g.harm(p, e.power, Math.sign(p.x - e.ox) || e.dir, true)
  }
}

function advanceTether(g, e, dt) {
  if (e.fired) return
  const step = Math.min(dt, Math.max(0, e.delay))
  e.delay -= dt
  for (const p of e.tied) {
    const forward = (p.x - e.ox) * e.dir
    if (!p.hp || p.inv || p.z > 32 || Math.abs(p.y - e.oy) >= e.depth || forward < 0) {
      e.tied.delete(p)
      continue
    }
    // Leave enough space for a return swing, including at the camera edge.
    const pull = Math.min(Math.max(0, forward - 162), step * 490)
    p.x = clamp(p.x - e.dir * pull, p.minX, p.maxX)
  }
  if (e.delay > 0) return
  e.fired = true
  e.tied.clear()
  g.shoot(e, e.dir, 282, e.power, 'orb')
  g.sound('orb')
}

function commit(g, e) {
  e.mode = 'recover'
  e.clock = 0.92
  if (e.kind === 'quakeLine') {
    e.pulse = 0
    e.swept = new Set()
    g.effect('quake', e.x, e.y, 0.29, gold, { r: 88 })
    g.sound('thud')
    g.shake = 4
    advanceQuake(g, e, 0)
  } else if (e.kind === 'tether') {
    e.fired = false
    e.delay = 0.29
    e.tied = new Set(
      g.alive().filter((p) => {
        const dx = (p.x - e.ox) * e.dir
        return !p.inv && p.z <= 32 && dx >= 0 && dx <= e.range && Math.abs(p.y - e.oy) < e.depth
      })
    )
    g.sound('dash')
  } else if (e.kind === 'absorb') {
    e.charging = false
    e.plates++
    e.h = roster[2].h + e.plates * 15
    e.power = roster[2].power + e.plates * 2
    e.clock = 0.46
    g.effect('ring', e.x, e.y - 70, 0.34, steel, { r: 107 })
    g.text(e.x, e.y - e.h - 21, '폐철 흡수!', steel, 18)
    g.sound('bash')
  } else {
    g.strike(e)
    e.clock = 0.74
  }
}

// The main enemy loop handles walk-in, stun, grabs, launch physics and death.
export function stepWarden(g, e, p, dt) {
  e.moving = false
  e.clock -= dt
  if (e.mode === 'wind') {
    if (e.clock <= 0) commit(g, e)
    return
  }
  if (e.mode === 'recover') {
    if (e.kind === 'quakeLine') advanceQuake(g, e, dt)
    if (e.kind === 'tether') advanceTether(g, e, dt)
    if (e.clock <= 0) {
      e.mode = 'seek'
      e.cd = (e.warden === 0 ? 0.81 : 0.56) / g.rules[4]
    }
    return
  }
  if (e.charging) {
    e.charging = false
    e.cd = Math.max(e.cd, 0.42)
    g.text(e.x, e.y - e.h - 16, '흡수 차단!', gold, 18)
    g.sound('break')
  }
  const dx = p.x - e.x,
    dy = p.y - e.y
  e.dir = Math.sign(dx) || e.dir
  const absorb = e.warden === 2 && e.plates < 2 && e.turn % 3 === 0
  const kind = ['quakeLine', 'tether', absorb ? 'absorb' : 'smash'][e.warden]
  const reach = [245, 416, absorb ? 380 : 114 + 15 * e.plates][e.warden]
  const ready = Math.abs(dx) < reach && (absorb || Math.abs(dy) < 26)
  if (
    !e.cd &&
    ready &&
    g.enemies.filter((a) => a.mode === 'wind' || a.mode === 'charge').length < g.players.length + 1
  ) {
    prepare(g, e, kind)
    return
  }
  const x = Math.abs(dx) > reach * 0.77 ? e.dir : 0
  const y = Math.abs(dy) > 12 ? Math.sign(dy) : 0
  const step = e.speed * dt * (Math.abs(dx) > 470 ? 1.5 : 1)
  e.x = clamp(e.x + x * step, e.minX, e.maxX)
  e.y = clamp(e.y + y * step * 0.7, 358, 486)
  e.moving = !!(x || y)
  if (e.moving) e.walk += dt * 9
}

function lineWarning(e, t, paint, n) {
  const { rect, poly, oval } = paint
  const quake = e.kind === 'quakeLine'
  const color = quake ? gold : scarlet
  const start = quake ? -e.range : 0
  const width = e.range - start
  if (e.mode === 'wind') {
    rect(start, -e.depth, width, e.depth * 2, color + '2f')
    for (const edge of [-e.depth, e.depth]) rect(start, edge, width, 2, color)
    const fill = n * e.range
    rect(quake ? -fill : 0, -3, quake ? 2 * fill : fill, 6, color)
    for (let x = start + 6; x < e.range - 6; x += 21) {
      const dy = Math.sin(t * 9 + x) * 2
      poly([x, dy - 6, x + 6, dy + 1, x + 12, dy - 6], '#ffeeaa', 2)
    }
  } else if (quake && e.pulse < e.range) {
    for (const d of [-1, 1]) {
      const x = e.pulse * d
      oval(x, 0, 17, e.depth, '#ffce5866')
      oval(x, 0, 17, e.depth, '#fff8ab', 3)
      for (let j = 0; j < 5; j++) {
        const y = -22 + 11 * j
        poly([x, y, x - d * 20, y - 19, x + d * 5, y - 8], gold)
      }
    }
  } else if (!quake && !e.fired) {
    for (const p of e.tied) {
      const dx = (p.x - e.ox) * e.dir,
        dy = p.y - e.oy
      poly([0, -72, dx / 2, dy / 2 - 54, dx, dy - 64], '#9c172d', 7)
      poly([0, -72, dx / 2, dy / 2 - 54, dx, dy - 64], '#ff8b78', 3)
      oval(dx, dy - 64, 28, 12, scarlet, 3)
    }
  }
}

export function drawWardenWarnings(g, t, paint) {
  const e = g.warden
  if (!e?.hp || e.entry || e.stun || (e.mode !== 'wind' && e.mode !== 'recover')) return
  const { c, rect, poly, oval, text, light } = paint
  const n = clamp(1 - e.clock / e.wind, 0, 1)
  c.save()
  c.translate(e.ox, e.oy)
  c.scale(e.dir, 1)
  if (e.kind === 'quakeLine' || e.kind === 'tether') lineWarning(e, t, paint, n)
  if (e.kind === 'smash' && e.mode === 'wind') {
    const width = e.range + 28
    rect(-20, -e.depth, width, e.depth * 2, '#fb554646')
    rect(-20, -e.depth, width * n, e.depth * 2, '#ff402c69')
    for (const y of [-e.depth, e.depth]) rect(-20, y, width, 2, scarlet)
    for (let x = 7; x < e.range; x += 30) poly([x, -9, x + 11, 0, x, 9], '#ffbf7d', 3)
  }
  if (e.kind === 'absorb' && e.mode === 'wind') {
    light(0, -64, 107, '#57cdfa8a')
    oval(0, 0, 100 - 60 * n, 34 - 18 * n, steel, 2)
    for (let j = 0; j < 13; j++) {
      const a = t * 2.6 + j * 2.4
      const r = 24 + 125 * (1 - ((j * 0.29 + n * 2) % 1))
      const x = Math.cos(a) * r,
        y = Math.sin(a) * r * 0.32 - 74 + r * 0.3
      rect(x, y, 9, 7, '#44729a')
      rect(x, y, 7, 3, '#c5f5ff')
    }
  }
  c.restore()
  if (e.mode === 'wind') {
    const label = {
      quakeLine: '금줄 파동 · 점프!',
      tether: '오랏줄 · 귀불 반사!',
      absorb: '강타로 흡수 차단!',
      smash: '파쇄',
    }[e.kind]
    text(
      label,
      clamp(e.x, g.cam + 88, g.cam + 872),
      e.y - e.h - 25,
      15,
      e.kind === 'absorb' ? steel : gold,
      'center',
      'Dot',
      4
    )
  }
}
