import { ROSTER } from '../src/data/characters.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { BattingPractice } from '../src/sim/batting-practice.js'
import { Drill, EXAMPLES } from '../src/sim/drill.js'
import { blankFrame } from '../src/core/input.js'

function record(i, char) {
  const demo = new Drill(char)
  demo.reset(i)
  const inputs = []
  const step = demo.w.step.bind(demo.w)
  demo.w.step = (f) => {
    inputs.push({ ...f })
    step(f)
  }
  for (let j = 0; j < 340 && demo.index === i; j++) demo.tick()
  return inputs
}
for (const char of ROSTER) {
  for (const [i, [title, seq, , tally]] of EXAMPLES.entries()) {
    test(char + ' can clear ' + title + ' with the real input sequence and the room resets cleanly', () => {
      const d = new Drill(char)
      d.reset(i)
      d.start(true)
      const first = d.w
      for (let j = 0; j < 600; j++) d.tryMove(blankFrame())
      assert.equal(first.frames ?? 0, 0)
      for (const f of record(i, char)) {
        d.tryMove(f)
        if (d.retry) break
      }
      assert.ok(d.ok, JSON.stringify([d.message, d.n, seq, d.w.player.atk]))
      assert.ok(d.w.run.tally[tally])
      assert.equal(d.n, seq.length)
      assert.ok(d.cleared.has(i))
      for (let j = 0; j < 90; j++) d.tryMove(blankFrame())
      assert.notEqual(d.w, first)
      assert.equal(d.n, 0)
      assert.equal(d.index, i)
      assert.equal(d.w.run.score, 0)
      assert.ok(d.w.run.demo)
      assert.ok(d.cleared.has(i))
      d.start(false)
      assert.equal(d.practising, false)
    })
  }
  test(char + ' cannot satisfy the hook exercise by mashing, or complete a drill on a whiff', () => {
    for (const far of [false, true]) {
      const d = new Drill(char)
      d.start(true)
      if (far) d.w.player.x = 17
      const frames = record(0, char)
      for (const f of frames) {
        d.tryMove(far ? f : { ...f, x: 0 })
        if (d.retry) break
      }
      assert.equal(d.ok, false)
      assert.equal(d.n, far ? 0 : 1)
      assert.equal(d.cleared.size, 0)
    }
  })
}

for (const char of ROSTER) {
  test(char + ' practises the straight return and both curves at live speed, then banks each ball', () => {
    const d = new BattingPractice(char)
    for (const [i, row] of [0, 1, -1].entries()) {
      const w = d.w,
        run = w.run
      assert.ok(run.demo)
      assert.equal(d.row, row)
      let pressed = false
      for (let j = 0; j < 310 && d.w === w; j++) {
        const a = w.belt.orb,
          f = blankFrame()
        if (a && !d.retry) {
          const dy = a.land.y - w.player.y
          f.y = Math.abs(dy) > 5 ? Math.sign(dy) : 0
          if (a.phase === 'back' && a.t >= 0.55 && !pressed) f.pa = f.a = pressed = true
          else if (pressed) f.ra = true
        }
        d.tryMove(f)
      }
      assert.equal(run.tally.returns, 1)
      assert.equal(run.tally.wallReturns, 1)
      assert.equal(d.hits, i + 1)
      assert.equal(d.perfect, i + 1)
      assert.notEqual(d.w, w)
    }
  })
}
test('an early swing or a held button cannot clear batting practice. The same pitch returns', () => {
  const d = new BattingPractice('gangsoe')
  for (const hold of [false, true]) {
    const w = d.w
    for (let i = 0; i < 290 && w === d.w; i++)
      d.tryMove({ ...blankFrame(), a: hold || i === 58, pa: i === 58, ra: !hold && i === 59 })
    assert.notEqual(d.w, w)
    assert.equal(d.row, 0)
    assert.equal(d.hits, 0)
  }
  d.start(false)
  assert.equal(d.practising, false)
})
