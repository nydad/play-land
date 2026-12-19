import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { stages } from '../src/content.js'
import { routes, updateRoad } from '../src/roads.js'
import { startMission, missionHit, tickMission } from '../src/missions.js'

const dt = 1 / 60
function setup(stage, risk = false, opts = {}) {
  const cues = []
  const g = new Run({ seed: 83, sound: (id) => cues.push(id), ...opts })
  g.enter(stage, risk)
  startMission(g)
  return { g, p: g.players[0], e: g.enemies[0], m: g.mission, cues }
}

test('all nine stages and three alternate streets have distinct goals and consume no extra randomness', () => {
  const names = new Set()
  const g = new Run({ seed: 11 })
  for (const [i] of stages.entries()) {
    for (const risk of routes[i] ? [false, true] : [false]) {
      g.enter(i, risk)
      const before = g.state
      startMission(g)
      const m = g.mission
      assert.equal(g.state, before)
      assert.equal(m.key, g.zone[0])
      assert.equal(m.value, 0)
      assert.equal(m.status, 'active')
      assert.ok(m.progress && m.target && m.points)
      names.add(m.label)
    }
  }
  assert.equal(names.size, 12)
})

test('a peak combo counts even if broken in the same frame and pays the actual multiplied score once', () => {
  const { g, p, e, m, cues } = setup(0, false, { duo: true, level: 2 })
  g.perks.push(14)
  p.hp = 70
  g.players[1].hp = 129
  g.combo = 4
  missionHit(g, p, e, 'bat')
  g.combo = 0
  tickMission(g, dt)
  assert.equal(m.progress, '4/5')
  g.combo = 5
  for (const player of g.players) missionHit(g, player, e, 'bat')
  g.combo = 0
  for (let n = 0; n < 5; n++) tickMission(g, dt)
  assert.equal(m.status, 'done')
  assert.equal(m.progress, '5/5')
  assert.equal(g.score, m.points * 3)
  assert.deepEqual(
    g.players.map((p) => p.hp),
    [76, 130]
  )
  assert.equal(cues.filter((x) => x === 'coin').length, 1)
  assert.ok(g.fx.some((f) => f.label?.includes('+' + g.score + '점')))
  assert.deepEqual(g.perks, [14])
  assert.deepEqual(g.prizes, [])
  assert.equal(g.phase, 'fight')
})

test('weapons, throws, downward strikes, collisions and altar lightning require the right hit source', () => {
  for (const [stage, risk, source] of [
    [1, false, 'weapon'],
    [3, false, 'throw'],
    [4, false, 'bat'],
    [6, false, 'crash'],
    [7, true, 'field'],
  ]) {
    const { g, p, e, m } = setup(stage, risk)
    p.attack = { kind: 0 }
    for (const tag of ['bat', 'shot', 'bolt', 'bash']) missionHit(g, p, e, tag)
    tickMission(g, dt)
    assert.equal(m.value, 0, m.label)
    p.attack = { kind: 4 }
    for (let n = 1; n <= m.target; n++) {
      missionHit(g, p, e, source)
      tickMission(g, dt)
      assert.equal(m.value, n)
      assert.equal(m.status, n === m.target ? 'done' : 'active')
    }
  }
})

test('the stadium countdown uses fight time, includes the deadline and cannot block a late win', () => {
  for (const late of [false, true]) {
    const { g, p, e, m } = setup(2)
    assert.equal(m.progress, '24초')
    g.elapsed = 17.1
    for (let n = 0; n < 15; n++) tickMission(g, dt)
    assert.equal(m.progress, '7초')
    missionHit(g, p, e, 'bat')
    missionHit(g, p, { type: 0, hp: 0 }, 'bat')
    assert.equal(m.value, 0)
    g.elapsed = 24 + (late ? dt : 0)
    e.hp = 0
    missionHit(g, p, e, 'shot')
    tickMission(g, dt)
    assert.equal(m.status, late ? 'failed' : 'done')
    assert.equal(g.score, late ? 0 : m.points)
    g.enemies = []
    g.tick(dt)
    assert.equal(g.phase, 'clear')
  }
})

test('the enraged tiger is the only valid target for the final special', () => {
  const { g, p, e, m } = setup(8)
  missionHit(g, p, e, 'tiger')
  missionHit(g, p, { type: 3, enraged: true }, 'tiger')
  e.enraged = true
  missionHit(g, p, e, 'bat')
  assert.equal(m.value, 0)
  missionHit(g, p, e, 'tiger')
  tickMission(g, dt)
  assert.equal(m.status, 'done')
})

function reflect(g, p, source) {
  const shot = g.shoot(source, -1, 315, 9, source.kind)
  shot.x = p.x + 93
  shot.y = p.y
  g.attack(p, 0)
  g.projectiles(dt)
  assert.equal(shot.kind, 'return')
  tickMission(g, dt)
}

test('only a machine pitch counts at the cages, and reflections from prior stages never count at the pond', () => {
  const { g, p, m } = setup(1, true)
  reflect(g, p, { kind: 'orb', x: 820, y: p.y })
  assert.equal(m.value, 0)
  g.road.cd = 0
  updateRoad(g, dt)
  reflect(g, p, g.road.events[0])
  assert.equal(m.status, 'done')
  g.enter(5)
  startMission(g)
  assert.equal(g.reflects, 2)
  for (let n = 1; n <= 3; n++) {
    reflect(g, p, { kind: 'fan', x: 820, y: p.y })
    assert.equal(g.mission.value, n)
  }
  assert.equal(g.mission.status, 'done')
})

test('a late jump after wave contact does not count, but the partner can still jump that wave', () => {
  const { g, p, m } = setup(4, true, { duo: true })
  const other = g.players[1]
  g.road.cd = 0
  updateRoad(g, dt)
  const wave = g.road.events[0]
  wave.delay = 0
  p.x = wave.x - 24
  updateRoad(g, dt)
  tickMission(g, dt)
  assert.ok(wave.seen.has(p))
  p.z = 60
  updateRoad(g, dt)
  tickMission(g, dt)
  assert.equal(m.value, 0)
  other.z = 40
  other.x = wave.x - 22
  updateRoad(g, dt)
  tickMission(g, dt)
  assert.equal(m.status, 'done')
  assert.deepEqual(g.prizes, [])
})

test('precision dodges count once each, regardless of invincibility or repeated contacts', () => {
  const { g, p, m } = setup(7)
  p.inv = 1
  g.harm(p, 12, 1)
  tickMission(g, dt)
  assert.equal(m.value, 0)
  p.slide = 0.15
  for (let i = 0; i < 6; i++) {
    g.harm(p, 12, 1)
    tickMission(g, dt)
  }
  assert.equal(m.value, 1)
  p.parry = 0
  tickMission(g, dt)
  g.harm(p, 12, 1)
  tickMission(g, dt)
  assert.equal(m.status, 'done')
})

test('missions last through reinforcements, cannot revive a fallen team and never award road prizes', () => {
  const { g, p, e, m } = setup(7, true)
  g.wave = g.zone[3].length
  g.canReinforce = true
  g.enemies = []
  tickMission(g, dt)
  assert.equal(m.status, 'active')
  p.hp = 0
  missionHit(g, p, e, 'field')
  missionHit(g, p, e, 'field')
  tickMission(g, dt)
  assert.equal(m.status, 'failed')
  assert.equal(g.score, 0)
  assert.equal(p.hp, 0)
  assert.deepEqual(g.prizes, [])
})
