import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { Run } from '../src/sim/run.js'
import { makeStreet, StreetWorld } from '../src/sim/street.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { ahead, depthEdge, eastEdge } from '../src/sim/path.js'
import { distance } from '../src/sim/passage.js'
import { DT } from '../src/sim/world.js'

const field = (stage, index, legacy = false) => {
  const w = new StreetWorld(new Run({ stage, seed: 812, arcade: true }))
  if (legacy) {
    delete w.belt.winding
    w.blocks = makeStreet(w.run, false, false)
  }
  const r = w.blocks[index]
  w.cam.x = r.at
  w.left = r.at + 22
  w.right = r.at + 298
  w.player.x = r.at + 115
  if (index) w.enterBlock(index)
  w.enemies = []
  w.queue = []
  w.props = []
  w.items = []
  w.device = null
  w.wave = r.waves.length - 1
  w.finishBlock()
  return w
}
const move = (x, y) => ({ ...blankFrame(), x, y })
function walk(w, ticks, x, y) {
  const r = w.room
  for (let j = 0; j < ticks && w.room === r; j++) w.step(move(x, y))
}

test('the same district has broad corners, reversals and a continuous fight on each street', () => {
  let count = 0
  for (let stage = 0; stage < 6; stage++) {
    const blocks = field(stage, 0).blocks
    const slopes = new Set()
    for (const r of blocks) {
      if (r.pass) assert.ok(r.path, r.name)
      if (!r.path) continue
      const p = r.path
      slopes.add(p.dir)
      count++
      assert.equal(r.y1 - r.y0, p.height * p.dir)
      assert.equal(r.end - r.at, p.width)
      assert.ok(p.width > 190 && p.height > 30)
      for (let i = 1; i < p.points.length; i++) {
        assert.ok(p.points[i].x > p.points[i - 1].x && p.points[i].y >= p.points[i - 1].y)
      }
      const w = field(stage, r.index)
      const what = r.name
      let before = distance(w),
        joint = 0
      for (let f = 0; f < 600 && w.room.index === r.index; f++) {
        const { x, y } = ahead(w)
        const cx = w.cam.x,
          cy = w.cam.y
        assert.ok(x || y || r.pass?.kind === 'lift' || w.atExit(), what)
        w.step(move(x, y))
        if (cx < w.cam.x && cy !== w.cam.y) joint++
        const now = distance(w)
        assert.ok(now >= before - 1e-6 && now - before < 6, what)
        assert.ok(w.cam.x <= eastEdge(w) + 1e-6 && Math.abs(w.cam.y - w.room.y0) <= depthEdge(w) + 1e-6, what)
        before = now
      }
      assert.equal(w.room.index, r.index + 1, what)
      assert.ok(joint > 4, what)
    }
    assert.equal(slopes.size, 2)
  }
  assert.equal(count, 60)
})

test('the market stairs can be approached from the upper path or the side first and the routes rejoin', () => {
  for (const i of [2, 11]) {
    const side = field(0, i),
      climb = field(0, i)
    const r = climb.room,
      dir = r.path.dir
    walk(side, 50, 1, 0)
    walk(climb, 50, 0, dir)
    assert.ok(side.cam.x - climb.cam.x > 48)
    assert.ok((climb.cam.y - side.cam.y) * dir > 37)
    for (const w of [side, climb]) {
      walk(w, 65, 1, dir)
      assert.equal(w.room.index, i)
      assert.ok(w.cam.x > r.at + 73)
      assert.ok((w.cam.y - r.y0) * dir > 48)
      walk(w, 480, 1, dir)
      assert.equal(w.room.index, i + 1)
      assert.equal(w.trans, null)
      assert.ok(Math.abs(w.cam.y - r.y1) <= 132 * DT + 1e-6)
      assert.ok(Math.abs(w.cam.x - r.end) <= 188 * DT + 1e-6)
    }
  }
})

test('a 5.1 suspend halfway up the old stairs keeps its player, lane and exit until the next district', () => {
  const w = field(0, 2, true)
  walk(w, 94, 0, -1)
  const { player: p, room: r } = w
  assert.ok(w.cam.y < r.y0 - 40 && w.cam.y > r.y1)
  assert.equal(w.cam.x, r.at)
  const [run, save] = JSON.parse(JSON.stringify([w.run, captureStreet(w)]))
  const v = restoreStreet(Run.fromJSON(run), save)
  assert.deepEqual(v.cam, w.cam)
  assert.deepEqual([v.player.x, v.player.y], [p.x, p.y])
  assert.equal(v.room.pass.length, 264)
  assert.equal(v.room.end, r.at)
  walk(v, 400, 0, -1)
  assert.equal(v.room.index, 3)
  assert.equal(v.cam.x, r.at)
  assert.ok(!v.room.path)
  assert.ok(makeStreet(v.run)[2].path)
})
