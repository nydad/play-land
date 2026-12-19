import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { chaseBot } from '../src/chase.js'
import { stages } from '../src/content.js'
import { routes } from '../src/roads.js'
import {
  cast,
  chapter,
  crossings,
  keepsakes,
  pitchState,
  pitchTick,
  remember,
  reunited,
  swingLast,
} from '../src/story.js'

const step = 1 / 60
const branches = [1, 4, 7]
const stageKeys = new Set([...stages.map((s) => s[0]), ...Object.values(routes).map((r) => r.key)])

function until(g, check, input = () => [], frames = 500) {
  for (let i = 0; i < frames && !check(); i++) g.tick(step, input())
  assert.ok(check(), [g.zone[0], g.phase, g.wave].join(' / '))
}

// 전투의 승패만 고정한다. 실제 플레이와 같은 걸음, 증원, 획득, 종료 처리를 거친다.
function lastStreet(g) {
  while (g.wave < g.zone[3].length) {
    const wave = g.wave
    g.enemies = []
    until(g, () => g.go)
    until(
      g,
      () => !g.go,
      () => [g.nav]
    )
    assert.equal(g.wave, wave + 1)
  }
  assert.ok(g.canReinforce)
}

function defeatLastGroup(g) {
  g.enemies = []
  until(g, () => g.reinforcements)
  assert.equal(g.phase, 'fight')
  assert.ok(g.enemies.length)
  assert.equal(!!g.warden?.hp, [0, 3, 6].includes(g.stage))
  g.enemies = []
  g.tick(step)
}

function reachBonus(g, stage) {
  g.enter(stage)
  g.enemies = []
  until(g, () => g.phase === 'bonus')
  assert.equal(g.derby.kind === 'chase', stage === 2)
  assert.deepEqual(
    chapter(g, 'after').map((page) => page.speaker),
    stage === 2 ? [3, 3] : [4, 2]
  )
}

function playBonus(g, hits, player = 0, stopAt = 0) {
  until(
    g,
    () => g.phase === 'pick' || (stopAt && g.derby.results.length === stopAt),
    () => {
      const b = g.derby
      if (b.kind === 'chase')
        return g.players.map((p) => (p.id === player && b.n <= hits ? chaseBot(g, p) : {}))
      return g.players.map((p) => ({ pressed: p.id === player && b.flight && b.n <= hits && b.ball.x < 315 }))
    },
    1300
  )
  assert.equal(g.derby.hits, hits)
}

test('수집품은 한 판 안에서 종류별로 한 번만 기록하며 새 판에는 남지 않는다', () => {
  const sounds = []
  const g = new Run({ seed: 32, sound: (id) => sounds.push(id) })
  const state = g.state
  for (const i of [-1, 2, 2, 0, 1, 3]) remember(g, i, 450, 422)
  assert.deepEqual(g.memories, [2, 0, 1])
  assert.equal(g.state, state)
  assert.equal(g.notice.i, 1)
  assert.equal(sounds.filter((id) => id === 'coin').length, 3)
  assert.deepEqual(
    g.fx.filter((f) => f.kind === 'text').map((f) => f.label),
    [keepsakes[2], keepsakes[0], keepsakes[1]]
  )
  assert.ok(reunited(g))
  g.enter(8)
  assert.equal(g.notice, null)
  assert.ok(reunited(g))
  assert.deepEqual(new Run({ seed: 32 }).memories, [])
})

test('아홉 구역과 세 위험 경로의 대사, 인물, 배경 번호와 거리별 안내가 유효하다', () => {
  const g = new Run({ seed: 4 })
  for (const [stage] of stages.entries()) {
    for (const risk of routes[stage] ? [false, true] : [false]) {
      g.enter(stage, risk)
      const opening = chapter(g)
      const after = chapter(g, 'after')
      assert.ok(opening.length)
      assert.equal(after.length, [2, 5].includes(stage) ? 2 : 0)
      assert.equal(crossings[g.zone[0]]?.length ?? 0, g.zone[3].length - 1)
      if (routes[stage]) assert.equal(opening[0].scene, risk ? routes[stage].key : stages[stage][0])
      for (const page of [
        ...opening,
        ...after,
        ...(stage === 8 ? [...chapter(g, 'last'), ...chapter(g, 'ending')] : []),
      ]) {
        assert.ok(page.line && page.slug && page.name)
        assert.equal(typeof page.line2, 'string')
        assert.ok(page.speaker === -1 || cast[page.speaker])
        assert.ok(
          stageKeys.has(page.scene) || (Number.isInteger(page.scene) && page.scene >= 0 && page.scene < 12)
        )
      }
    }
  }
})

test('일반과 위험 경로는 각 장의 배경, 대사, 이동 중 안내와 수집 방법이 다르다', () => {
  const g = new Run({ seed: 5 })
  for (const stage of branches) {
    g.enter(stage)
    const normal = chapter(g)[0]
    const normalLines = crossings[g.zone[0]]
    assert.deepEqual(
      g.boxes.filter((b) => b.clue).map((b) => b.street),
      [2]
    )
    g.enter(stage, true)
    const danger = chapter(g)[0]
    assert.notEqual(normal.scene, danger.scene)
    assert.notEqual(normal.line, danger.line)
    assert.notDeepEqual(normalLines, crossings[g.zone[0]])
    assert.equal(
      g.boxes.some((b) => b.clue),
      false
    )
    assert.deepEqual(g.memories, [])
  }
})

test('일반 경로의 3번째 거리에서 두 번째 플레이어도 금빛 상자를 깨고 단서를 공유할 수 있다', () => {
  const g = new Run({ duo: true, seed: 16 })
  for (const [act, stage] of branches.entries()) {
    g.enter(stage)
    lastStreet(g)
    const b = g.boxes.find((b) => b.clue),
      p = g.players[1]
    p.x = b.x - 70
    p.dir = 1
    p.y = b.y
    until(
      g,
      () => !b.hp,
      () => [{}, { attack: true }],
      24
    )
    assert.equal(g.notice.i, act)
    assert.equal(g.memories.length, act + 1)
    assert.ok(g.fx.some((f) => f.label === keepsakes[act]))
    defeatLastGroup(g)
    assert.equal(g.phase, 'clear')
    assert.equal(g.grace, 0)
    assert.deepEqual(g.prizes, [])
  }
  assert.deepEqual(g.memories, [0, 1, 2])
})

test('증원이 끝날 때까지 유예 시간이 흐르지 않고 마지막 1초에도 상자를 열 수 있다', () => {
  const g = new Run({ seed: 19 })
  g.enter(7)
  lastStreet(g)
  defeatLastGroup(g)
  assert.equal(g.phase, 'fight')
  assert.equal(g.grace, step)
  until(g, () => g.grace > 3.5)
  const b = g.boxes.find((b) => b.clue),
    p = g.players[0]
  p.x = b.x - 78
  p.dir = 1
  p.y = b.y
  until(
    g,
    () => g.phase === 'clear',
    () => [{ attack: true }],
    20
  )
  assert.ok(g.grace < 4)
  assert.deepEqual(g.memories, [2])
  assert.equal(b.hp, 0)
})

test('일반 경로의 단서를 놓치면 4초 뒤 진행하며 최종 보스 이후에는 더비가 없다', () => {
  const g = new Run({ seed: 23 })
  g.enter(7)
  lastStreet(g)
  defeatLastGroup(g)
  until(g, () => g.phase === 'clear')
  assert.ok(g.grace >= 4 && g.grace < 4 + step * 2)
  assert.deepEqual(g.memories, [])
  until(g, () => g.phase === 'pick')
  g.choose(0)
  assert.equal(g.stage, 8)
  assert.equal(g.grace, 0)
  g.enemies = []
  until(g, () => g.phase === 'won')
  assert.equal(g.derby, null)
  assert.equal(reunited(g), false)
})

test('위험 경로는 증원을 모두 쓰러뜨리면 단서와 전투 보상을 한 번만 지급하며 전멸 시 둘 다 지급하지 않는다', () => {
  for (const [act, stage] of branches.entries()) {
    for (const survive of [true, false]) {
      const g = new Run({ seed: 12 })
      g.enter(stage, true)
      lastStreet(g)
      g.enemies = []
      until(g, () => g.reinforcements)
      assert.deepEqual(g.memories, [])
      assert.deepEqual(g.prizes, [])
      if (!survive) g.players[0].hp = 0
      g.enemies = []
      until(g, () => g.phase === (survive ? 'pick' : 'lost'))
      assert.deepEqual(g.memories, survive ? [act] : [])
      assert.deepEqual(g.prizes, survive ? [stage] : [])
      assert.equal(g.grace, 0)
    }
  }
})

test('추격전과 더비에서 3회 성공은 다시 뽑기, 4회는 해당 장 단서, 5회는 두 사람의 기력까지 채운다', () => {
  for (const stage of [2, 5]) {
    for (const hits of [2, 3, 4, 5]) {
      const g = new Run({ seed: 7, duo: true })
      reachBonus(g, stage)
      const start = g.rerolls,
        energy = g.players.map((p) => p.energy)
      playBonus(g, hits, 1)
      assert.equal(g.derby.results.length, 5)
      assert.equal(g.derbyHits, hits)
      assert.equal(g.phase, 'pick')
      g.finishDerby()
      assert.equal(g.rerolls, start + Number(hits >= 3))
      assert.deepEqual(g.memories, hits >= 4 ? [Math.floor(stage / 3)] : [])
      assert.deepEqual(
        g.players.map((p) => p.energy),
        hits === 5 ? [100, 100] : energy
      )
      assert.equal(g.cards.length, 3)
    }
  }
})

test('보너스 건너뛰기는 이미 얻은 보상만 확정하고 이전 장 단서를 대신 주거나 기존 단서를 복제하지 않는다', () => {
  const g = new Run({ seed: 27 })
  reachBonus(g, 2)
  playBonus(g, 3, 0, 3)
  g.finishDerby()
  assert.deepEqual(g.memories, [])
  assert.equal(g.rerolls, 3)
  reachBonus(g, 5)
  playBonus(g, 4, 0, 4)
  g.finishDerby()
  assert.deepEqual(g.memories, [1])
  assert.equal(g.rerolls, 4)
  const collected = new Run({ seed: 3 })
  remember(collected, 0)
  reachBonus(collected, 2)
  playBonus(collected, 5)
  assert.deepEqual(collected.memories, [0])
})

test('여덟 갈림길 조합에서 선택과 보스 대사가 이어지고 세 단서를 모두 얻은 판만 귀가 엔딩이다', () => {
  for (let mask = 0; mask < 8; mask++) {
    const g = new Run({ seed: 8 })
    for (let stage = 0; stage < 9; stage++) {
      assert.equal(g.stage, stage)
      if (g.boss) {
        const line = chapter(g).at(-1).line
        if (stage === 2) assert.equal(line.includes('이 표'), !!(mask & 1))
        if (stage === 5) assert.equal(line.includes('승객 명단'), !!(mask & 2))
        if (stage === 8) assert.equal(line.includes('검표 끝'), mask === 7)
        g.enemies = []
      } else {
        lastStreet(g)
        defeatLastGroup(g)
      }
      until(g, () => ['bonus', 'pick', 'won'].includes(g.phase))
      if (g.phase === 'bonus') g.finishDerby()
      const fork = branches.indexOf(stage + 1)
      if (stage < 8) g.choose(0, fork >= 0 && !!(mask & (1 << fork)))
    }
    assert.equal(g.phase, 'won')
    assert.deepEqual(
      g.memories,
      [0, 1, 2].filter((i) => mask & (1 << i))
    )
    assert.deepEqual(
      chapter(g, 'last').map((p) => p.speaker),
      [5, 2]
    )
    const ending = chapter(g, 'ending')
    assert.equal(ending.length, 5)
    assert.deepEqual(
      ending.slice(0, 2).map((p) => p.scene),
      [7, 8]
    )
    assert.equal(ending.at(-1).slug.includes('귀가'), mask === 7)
    assert.equal(ending.at(-1).slug.includes('빈자리'), mask !== 7)
  }
})

test('위험 경로에 가지 않아도 추격전과 더비로 단서를 복구하고 마지막 상자를 열면 귀가할 수 있다', () => {
  const g = new Run({ seed: 101 })
  for (let stage = 0; stage < 9; stage++) {
    assert.equal(g.stage, stage)
    assert.equal(g.road, null)
    if (g.boss) g.enemies = []
    else {
      lastStreet(g)
      defeatLastGroup(g)
      if (stage === 7) {
        const box = g.boxes.find((b) => b.clue)
        Object.assign(g.players[0], { x: box.x - 75, y: box.y, dir: 1 })
        until(
          g,
          () => !box.hp,
          () => [{ attack: true }],
          24
        )
      }
    }
    until(g, () => ['bonus', 'pick', 'won'].includes(g.phase))
    if (g.phase === 'bonus') {
      const act = Math.floor(stage / 3)
      assert.ok(!g.memories.includes(act))
      playBonus(g, 4)
      assert.ok(g.memories.includes(act))
    }
    if (g.phase === 'pick') g.choose(0)
  }
  assert.equal(g.phase, 'won')
  assert.deepEqual(g.prizes, [])
  assert.deepEqual(g.memories, [0, 1, 2])
  assert.match(chapter(g, 'ending').at(-1).slug, /귀가/)
})

test('결승구 첫 시도의 정확한 타격은 한 번만 처리되고 홈런 연출이 끝나야 다음으로 넘어간다', () => {
  const b = pitchState(),
    cues = [],
    sound = (id) => cues.push(id)
  for (let i = 0; i < 180 && b.t < b.impact - 0.05; i++) pitchTick(b, step, sound)
  swingLast(b, sound)
  swingLast(b, sound)
  assert.ok(b.hit && b.perfect && !b.assist)
  assert.deepEqual(cues, ['heavy', 'ult'])
  for (let i = 0; i < 87; i++) assert.equal(pitchTick(b, step, sound), false)
  assert.equal(pitchTick(b, step, sound), true)
})

test('첫 결승구를 헛치면 느려진 두 번째 공에서 같은 타이밍 오차를 허용한다', () => {
  const b = pitchState(),
    cues = [],
    sound = (id) => cues.push(id)
  const first = b.impact
  b.t = first - 0.3
  swingLast(b, sound)
  swingLast(b, sound)
  assert.deepEqual(cues, ['swing'])
  for (let i = 0; i < 120 && b.n === 1; i++) pitchTick(b, step, sound)
  assert.equal(b.n, 2)
  assert.ok(b.impact > first)
  b.t = b.impact - 0.3
  swingLast(b, sound)
  assert.ok(b.hit)
  assert.ok(!b.perfect && !b.assist)
  assert.deepEqual(cues, ['swing', 'ready', 'heavy', 'ult'])
})

test('입력이 없어도 세 번째 결승구가 자동 타격되며 승리와 두 엔딩의 조건이 바뀌지 않는다', () => {
  for (const full of [true, false]) {
    const g = new Run({ seed: 25 })
    if (full) for (let i = 0; i < 3; i++) remember(g, i)
    g.enter(8)
    g.enemies = []
    until(g, () => g.phase === 'won')
    const before = chapter(g, 'ending'),
      score = g.score
    const b = pitchState(),
      cues = []
    let done = false
    for (let i = 0; i < 60 * 13 && !done; i++) done = pitchTick(b, step, (id) => cues.push(id))
    assert.ok(done && b.assist && !b.perfect)
    assert.equal(b.n, 3)
    assert.deepEqual(cues, ['ready', 'ready', 'heavy', 'ult'])
    assert.equal(g.phase, 'won')
    assert.equal(g.score, score)
    assert.deepEqual(chapter(g, 'ending'), before)
  }
})
