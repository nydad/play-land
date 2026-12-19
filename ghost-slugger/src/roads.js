import { stages, clamp } from './content.js'

// The second arena in each act has an optional dangerous route.
export const routes = {
  1: {
    key: 'cages',
    name: '옥상 타격장',
    rule: '투구기가 양쪽에서 불공을 쏜다.',
    tip: '타격으로 불공을 튕겨 적에게 돌려주세요.',
    prize: '이번 도전 내내 공격력 +12%',
    icon: 0,
    color: '#ff914a',
  },
  4: {
    key: 'harbor',
    name: '망자의 나루',
    rule: '검푸른 파도가 부두를 휩쓴다.',
    tip: '점프나 회피로 파도를 넘으세요. 적도 휩쓸립니다.',
    prize: '최대 체력 +25, 즉시 25 회복',
    icon: 11,
    color: '#44e3f6',
  },
  7: {
    key: 'altar',
    name: '천둥 제단',
    rule: '발밑에 번개가 연달아 떨어진다.',
    tip: '번개가 떨어질 곳으로 적을 유인하세요.',
    prize: '최종전 기력 완충, 방어 +1회',
    icon: 2,
    color: '#c096ff',
  },
}
export function setRoute(g, i, risk) {
  const meta = risk && routes[i]
  // Start the warning while the first group is still alive. Preserve the
  // full dodge window and the longer respite between later waves.
  g.road = meta ? { ...meta, cd: i === 1 ? 1.05 : 0.5, seq: 0, events: [] } : null
  g.zone = meta ? [meta.key, meta.name, meta.rule, stages[i][3]] : stages[i]
}
export function grantPrize(g) {
  if (!g.road || g.prizes.includes(g.stage)) return
  g.prizes.push(g.stage)
  if (g.stage === 4)
    for (const p of g.players) {
      p.max += 25
      g.heal(p, 25)
    }
  g.addPoints(1250)
}
function trigger(g, r) {
  const targets = g.alive()
  if (!targets.length) return
  const p = targets[r.seq % targets.length]
  const d = r.seq % 2 ? 1 : -1
  const x = g.cam + (d === 1 ? 16 : 944)
  const cast = (kind, x, y, delay) => r.events.push({ kind, x, y, d, delay, max: delay, seen: new Set() })
  if (g.stage === 1) {
    cast('pitch', x, p.y, 0.91)
    r.cd = 3.35
  } else if (g.stage === 4) {
    cast('wave', x, 421, 1.08)
    r.cd = 5.2
  } else {
    cast('bolt', p.x, p.y, 0.92)
    cast(
      'bolt',
      clamp(p.x + 131 * (p.x > g.cam + 480 ? -1 : 1), g.cam + 56, g.cam + 904),
      clamp(p.y + 29 * d, 360, 484),
      1.34
    )
    r.cd = 3.85
  }
  r.seq++
  g.sound('warn')
}
export function updateRoad(g, dt) {
  const r = g.road
  if (!r || !g.alive().length) return
  if (!g.enemies.some((e) => e.hp)) {
    r.events = []
    g.shots = g.shots.filter((s) => s.kind !== 'pitch')
    r.cd = Math.max(r.cd, 1.6)
    return
  }
  r.cd -= dt
  if (r.cd <= 0) trigger(g, r)
  for (const q of r.events) {
    q.delay -= dt
    if (q.delay > 0) continue
    if (q.kind === 'pitch') {
      g.shoot(q, q.d, 349, 12, 'pitch')
      g.sound('orb')
      q.done = true
      continue
    }
    const wave = q.kind === 'wave'
    if (wave) {
      if (!q.active) {
        q.active = true
        g.sound('dash')
      }
      q.x += q.d * 413 * dt
      q.done = q.delay < -3.72 || q.x < g.cam || q.x > g.cam + 960
    } else {
      g.effect('pillar', q.x, q.y, 0.38, r.color, { r: 87 })
      g.effect('bolt', q.x, q.y, 0.26, r.color, { tx: q.x - 14, ty: q.y - 450 })
      g.shake = 6
      g.sound('thud')
      q.done = true
    }
    const range = (a) => (wave ? Math.abs(a.x - q.x) < 32 : Math.hypot(a.x - q.x, (a.y - q.y) * 1.6) < 85)
    for (const p of g.alive())
      if (!q.seen.has(p) && range(p)) {
        q.seen.add(p)
        g.harm(p, wave ? 13 : 19, q.d, wave)
      }
    for (const e of g.enemies)
      if (e.hp && !q.seen.has(e) && range(e)) {
        q.seen.add(e)
        const owner = g.alive()[0]
        if (owner) g.hit(owner, e, wave ? 30 : 63, 2, q.d, 'field')
      }
  }
  r.events = r.events.filter((q) => !q.done)
}
