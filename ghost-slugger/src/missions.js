import { clamp } from './content.js'

// Goals belong to the current street or duel, including each optional route.
// No roll is consumed here. Identical seeds still produce identical encounters.
const goals = {
  market: ['5연타 달성', 5, 400],
  arcade: ['무기 3회 적중', 3, 500],
  ballpark: ['24초 안에 두억 격파', 1, 650, 24],
  station: ['잡아 던지기 2회', 2, 600],
  bridge: ['내려찍기 3회 적중', 3, 600],
  temple: ['귀불 3회 반사', 3, 750],
  roof: ['적끼리 2회 충돌', 2, 700],
  forest: ['절묘한 회피 2회', 2, 750],
  palace: ['격노한 흑범에 백호 적중', 1, 1000],
  cages: ['투구기 불공 반사', 1, 550],
  harbor: ['파도 뛰어넘기', 1, 650],
  altar: ['번개로 적 2회 맞히기', 2, 800],
}

export function startMission(g) {
  const key = g.zone[0]
  const [label, target, points, limit] = goals[key]
  const m = (g.mission = {
    key,
    label,
    target,
    points,
    limit,
    status: 'active',
    value: 0,
    progress: limit ? limit + '초' : '0/' + target,
  })
  if (key === 'temple') m.initialReflects = g.reflects
  if (key === 'forest') m.parries = g.players.map((p) => p.parry)
  if (key === 'harbor') m.contacts = new WeakMap()
}

// Only confirmed hits reach this hook. Defer rewards until the frame is over
// so two simultaneous attacks cannot hand out the same bonus twice.
export function missionHit(g, p, e, tag) {
  const m = g.mission
  if (!m || m.status !== 'active') return
  if (m.key === 'market') m.value = Math.max(m.value, g.combo)
  else if (
    (m.key === 'arcade' && tag === 'weapon') ||
    (m.key === 'ballpark' && e.type === 4 && !e.hp && g.elapsed <= m.limit + 1e-8) ||
    (m.key === 'station' && tag === 'throw') ||
    (m.key === 'bridge' && tag === 'bat' && p.attack?.kind === 4) ||
    (m.key === 'roof' && tag === 'crash') ||
    (m.key === 'palace' && tag === 'tiger' && e.type === 6 && e.enraged) ||
    (m.key === 'altar' && tag === 'field')
  )
    m.value++
}

function updateGoal(g, m) {
  if (m.key === 'temple') m.value = g.reflects - m.initialReflects
  if (m.key === 'cages' && g.shots.some((s) => s.kind === 'return' && s.source?.kind === 'pitch')) m.value = 1
  if (m.key === 'forest') {
    for (const p of g.players) {
      if (p.parry > m.parries[p.id]) m.value++
      m.parries[p.id] = p.parry
    }
  }
  if (m.key === 'harbor') {
    for (const event of g.road.events) {
      if (event.kind !== 'wave' || !event.active) continue
      for (const p of g.players) {
        if (!event.seen.has(p) || m.contacts.get(p) === event) continue
        // Count the height at first contact. Jumping after taking a hit is too late.
        m.contacts.set(p, event)
        if (p.hp && p.z > 15) m.value = 1
      }
    }
  }
}

export function tickMission(g, dt) {
  const m = g.mission
  if (!m || m.status !== 'active' || g.phase !== 'fight' || dt <= 0) return
  updateGoal(g, m)
  m.value = Math.min(m.target, m.value)
  m.progress = m.limit ? Math.max(0, Math.ceil(m.limit - g.elapsed - 1e-8)) + '초' : m.value + '/' + m.target
  const living = g.alive()
  if (!living.length) {
    m.status = 'failed'
  } else if (m.value === m.target) {
    m.status = 'done'
    const before = g.score
    g.addPoints(m.points)
    for (const p of living) g.heal(p, 6, true)
    const p = living[0]
    g.text(
      clamp(p.x, g.cam + 155, g.cam + 805),
      p.y - 188,
      '도전 성공! +' + (g.score - before) + '점',
      '#ffdc69',
      21
    )
    g.sound('coin')
  } else if (
    (m.limit && g.elapsed > m.limit + 1e-8) ||
    (g.wave === g.zone[3].length && !g.canReinforce && !g.enemies.some((e) => e.hp))
  ) {
    m.status = 'failed'
  }
}
