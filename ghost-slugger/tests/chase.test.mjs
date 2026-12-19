import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { beginChase, tickChase, chaseBot, inRange } from '../src/chase.js'

const dt = 1 / 60
function chase(seed = 5, duo = false) {
  const cues = []
  const g = new Run({ seed, duo, sound: (id) => cues.push(id) })
  g.enter(2)
  beginChase(g)
  return { g, b: g.derby, r: g.derby.riders[0], cues }
}
function drive(g, control = () => ({}), limit = 1400, step = dt) {
  let frames = 0
  while (g.phase === 'bonus' && frames < limit) {
    tickChase(
      g,
      step,
      g.players.map((p) => control(g, p, frames))
    )
    frames++
  }
  return frames
}

test('추격은 다섯 번을 판정하고 20.5초에 끝난다. 입력이 없거나 장벽에 부딪혀도 전투 상태는 보존된다', () => {
  const { g, b, r, cues } = chase()
  const p = g.players[0],
    before = [p.x, p.y, p.hp, p.energy, g.score, g.rerolls]
  assert.equal(g.phase, 'bonus')
  assert.equal(b.kind, 'chase')
  assert.equal(b.n, 0)
  assert.equal(drive(g), 1230)
  assert.equal(g.phase, 'pick')
  assert.ok(Math.abs(b.t - b.duration) < 0.00001)
  assert.equal(b.n, 5)
  assert.equal(b.hits, 0)
  assert.equal(g.derbyHits, 0)
  assert.deepEqual(b.results, Array(5).fill(false))
  assert.ok(r.crashes > 0)
  assert.equal(cues.filter((c) => c === 'thud').length, r.crashes)
  assert.deepEqual([p.x, p.y, p.hp, p.energy, g.score, g.rerolls], before)
  assert.equal(g.cards.length, 3)
  assert.deepEqual(g.memories, [])
})

test('첫 드론은 가만히 달려도 같은 줄에서 만나며 안내가 켜질 때 한 번 누르면 격추된다', () => {
  const { g, b, r, cues } = chase()
  for (let i = 0; i < 300 && !inRange(r, b.drone); i++) tickChase(g, dt)
  assert.ok(inRange(r, b.drone))
  assert.equal(cues.at(-1), 'ready')
  const before = r.x
  tickChase(g, dt, [{ pressed: true }])
  assert.ok(r.burst && r.x > before)
  drive(g, undefined, 30)
  assert.deepEqual(b.results, [true])
  assert.equal(g.derbyHits, 1)
  assert.equal(b.hits, 1)
  assert.equal(g.score, 1500)
  assert.ok(b.effects.some((q) => q.kind === 'hit' && q.perfect))
})

test('조향 없이 길게 누르거나 허공에 부스터를 써도 다섯 대를 자동 격추하지 못한다', () => {
  const { g, b } = chase()
  tickChase(g, dt, [{ pressed: true }])
  assert.equal(b.hits, 0)
  drive(g, () => ({ attack: true }))
  assert.ok(b.hits > 0 && b.hits < 5)
  assert.equal(g.derbyHits, b.hits)
  assert.equal(b.hits, b.results.filter(Boolean).length)
})

test('상하좌우와 터치 스틱의 부분 입력은 모두 조향에 반영되고 도로 밖으로 벗어나지 않는다', () => {
  const { g, b } = chase(16, true)
  const [p, q] = b.riders
  const ox = p.x,
    oy = p.y,
    ix = q.x,
    iy = q.y
  drive(g, (g, p) => (p.id ? { x: 0.5, y: 0.5 } : { x: -1, y: -1 }), 12)
  assert.ok(p.x < ox && p.y < oy && q.x > ix && q.y > iy)
  assert.ok(ox - p.x > q.x - ix)
  for (let i = 0; i < 300; i++) {
    tickChase(g, dt, [
      { x: 1, y: 1, attack: true },
      { x: -1, y: -1, attack: true },
    ])
    for (const r of b.riders) {
      assert.ok(r.x >= 100 && r.x <= 840)
      assert.ok(r.y >= 290 && r.y <= 490)
    }
  }
})

test('빠른 재입력 한 번을 저장해 회복 직후 발동하며 쿨다운 중에는 가속이 중복되지 않는다', () => {
  const { g, r, cues } = chase()
  tickChase(g, dt, [{ pressed: true }])
  for (let i = 0; i < 60 && r.cd > 0.095; i++) tickChase(g, dt)
  assert.equal(cues.filter((c) => c === 'dash').length, 1)
  assert.ok(!r.burst && r.cd > 0)
  tickChase(g, dt, [{ pressed: true }])
  assert.equal(r.burst, 0)
  drive(g, undefined, 7)
  assert.ok(r.burst > 0)
  assert.equal(cues.filter((c) => c === 'dash').length, 2)
})

test('한 장벽은 한 바이크만 한 번씩 감속시키며 다른 플레이어의 부스터를 취소하지 않는다', () => {
  const { g, b, cues } = chase(3, true)
  const [p, q] = b.riders
  b.walls.push({ x: p.x + 74, y: p.y, speed: 500, age: 0, touched: new Set() })
  tickChase(g, dt, [{ pressed: true }, { pressed: true }])
  assert.ok(p.stun > 0 && !p.burst)
  assert.ok(!q.stun && q.burst > 0)
  drive(g, undefined, 30)
  assert.equal(p.crashes, 1)
  assert.equal(q.crashes, 0)
  assert.equal(cues.filter((c) => c === 'thud').length, 1)
  assert.equal(p.stun, 0)
})

test('두 바이크가 한 드론에 동시에 닿아도 점수와 보상 기록은 한 번만 올라간다', () => {
  const { g, b } = chase(16, true)
  Object.assign(b.riders[1], b.riders[0], { id: 1 })
  drive(g, (g) => chaseBot(g, g.players[0]))
  assert.equal(b.hits, 5)
  assert.equal(g.derbyHits, 5)
  assert.equal(b.riders[0].hits + b.riders[1].hits, 5)
  assert.deepEqual(b.results, Array(5).fill(true))
  assert.ok(g.score <= 5 * 1500)
  assert.equal(g.rerolls, 3)
  assert.deepEqual(g.memories, [0])
  assert.ok(g.players.every((p) => p.energy === 100))
})

test('다섯 표적 각각의 격추 여부를 기록하고 3·4·5대 보상은 기존 더비 종료 처리에서 한 번만 준다', () => {
  for (let hits = 0; hits <= 5; hits++) {
    const { g, b } = chase(12, true)
    const cardCount = g.rerolls
    drive(g, (g, p) => (p.id === 1 && b.n <= hits ? chaseBot(g, p) : {}))
    assert.equal(g.phase, 'pick')
    assert.deepEqual(
      b.results,
      Array.from({ length: 5 }, (_, i) => i < hits)
    )
    assert.equal(b.hits, hits)
    assert.equal(b.riders[1].hits, hits)
    assert.equal(g.rerolls, cardCount + Number(hits >= 3))
    assert.deepEqual(g.memories, hits >= 4 ? [0] : [])
    assert.ok(g.players.every((p) => p.energy === (hits === 5 ? 100 : 40)))
    const old = [g.score, g.rerolls, g.derbyHits, b.t]
    tickChase(g, dt, [{ pressed: true }])
    g.finishDerby()
    assert.deepEqual([g.score, g.rerolls, g.derbyHits, b.t], old)
  }
})

test('상하로 뒤집힌 두 코스 모두 1인 또는 2P 한 명이 30·60·120Hz에서 다섯 대를 격추할 수 있다', () => {
  for (const seed of [40, 41])
    for (const duo of [false, true])
      for (const hz of [30, 60, 120]) {
        const { g, b } = chase(seed, duo)
        const frames = drive(g, (g, p) => (p.id === Number(duo) ? chaseBot(g, p) : {}), hz * 23, 1 / hz)
        assert.equal(frames, hz * 20.5)
        assert.equal(b.hits, 5)
        assert.equal(b.riders[Number(duo)].crashes, 0)
        assert.equal(g.phase, 'pick')
      }
})

test('중도 종료는 확정한 보상만 남기며 전투 난수와 다음 더비를 오염시키지 않는다', () => {
  const { g, b } = chase(7)
  const state = g.state
  for (let i = 0; i < 1200 && b.hits < 4; i++) tickChase(g, dt, [chaseBot(g, g.players[0])])
  assert.equal(b.hits, 4)
  assert.equal(g.state, state)
  g.finishDerby()
  assert.equal(g.phase, 'pick')
  assert.deepEqual(g.memories, [0])
  assert.equal(g.rerolls, 3)
  assert.equal(g.players[0].energy, 40)
  g.enter(5)
  g.beginDerby()
  assert.equal(g.derby.n, 0)
  assert.ok(!g.derby.riders)
  assert.equal(g.derbyHits, 4)
  const t = g.derby.t
  tickChase(g, dt, [{ pressed: true }])
  assert.equal(g.derby.t, t)
})
