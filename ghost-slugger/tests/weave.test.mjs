import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { WEAVES } from '../src/sim/weave.js'

const tap = { pa: true, a: true }
const roll = { pc: true, c: true }
import { ROSTER as roster } from '../src/data/characters.js'
const landed = (p) => p.hitSet?.size
for (const hero of roster)
  for (const dir of [-1, 1]) {
    for (const [type, pad] of Object.entries({
      pivot: {},
      reentry: { x: -dir },
      bank: { y: 1 },
      hammer: {},
    })) {
      test(hero + ' ' + dir + ' confirms ' + type + ' from hit stop even if the stick is lifted', () => {
        const { p, w, add, step, until } = lab(hero, dir)
        const mark = add(33),
          other = add(129, 'talgwi', { y: p.y - 15 })
        const left = p.dodges
        step(tap)
        until(landed)
        if (type === 'hammer') {
          step({ ...tap, y: -1 })
          until((p) => p.atk?.rise && landed(p))
          step(tap)
          until((p) => p.atk?.chase && landed(p))
        }
        const start = p.x,
          row = p.y
        assert.ok(w.hitstop > 0)
        step({ ...roll, ...pad })
        if (type !== 'pivot') step(tap)
        until((p) => p.st === 'dodge')
        if (type === 'pivot') {
          until((p) => (p.x - mark.x) * dir >= 0)
          step(tap)
        }
        assert.equal(p.weave.type, type)
        assert.equal(p.dodges, left - 1)
        const hp = mark.hp
        until((p) => p.atk?.weave === type)
        assert.equal(p.atk, WEAVES[type])
        if (type === 'pivot') {
          assert.ok((p.x - mark.x) * dir > 0)
          assert.equal(p.dir, -dir)
        }
        if (type === 'bank') assert.ok(p.y - row >= 17)
        if (type === 'reentry') assert.ok((p.x - start) * dir < -20)
        until((p) => landed(p))
        assert.ok(mark.hp < hp)
        assert.equal(w.run.tally[type], 1)
        if (type === 'pivot') {
          step(tap)
          until((p) => p.atk?.chase)
        }
        if (type === 'reentry') {
          step({ ...tap, y: -1 })
          until((p) => p.atk?.rise)
        }
        if (type === 'bank') {
          until(() => other.hp < other.max)
          assert.equal(w.run.tally.bankHits, 1)
        }
        until((p) => p.st === 'idle')
        assert.equal(p.z, 0)
        assert.ok(w.left <= p.x && p.x <= w.right)
      })
    }
  }
test('an empty swing and a shield clang cannot open the four returns', () => {
  for (const foe of [null, 'guard']) {
    const { p, add, step, until } = lab()
    if (foe) add(30, foe)
    step(tap)
    until((p) => p.t * 60 >= p.atk.start + 2)
    assert.ok(!p.setup)
    step(roll)
    step(tap)
    until((p) => p.st === 'dodge')
    assert.ok(!p.weave)
    until((p) => p.st === 'atk')
    assert.ok(!p.atk.weave)
  }
})
test('a pre-dodge mash never spends a counter. A fresh late tap still does, once', () => {
  for (const pause of [17, 40]) {
    const { p, add, step, until } = lab()
    add()
    step(tap)
    until(landed)
    step(tap)
    step(roll)
    until((p) => p.st === 'dodge')
    for (let i = 0; i < pause; i++) step()
    assert.equal(p.st, 'idle')
    step(tap)
    assert.equal(p.atk?.weave, pause === 17 ? 'pivot' : undefined)
    assert.ok(!p.weave)
  }
})
test('a saved roll points at the same real foe after reopening', () => {
  const { add, step, until, load } = lab()
  add(31)
  step(tap)
  until(landed)
  step(roll)
  until((p) => p.st === 'dodge')
  const w = load()
  assert.equal(w.player.weave.foe, w.enemies[0])
  step(tap)
  until(() => w.run.tally.check)
  assert.equal(w.player.dir, -1)
})
test('cornered check waits for the end of the roll and leaves both feet on the floor', () => {
  for (const hero of roster) {
    const { p, w, add, step, until } = lab(hero)
    p.x = w.right - 27
    add(18)
    step(tap)
    until(landed)
    step(roll)
    step(tap)
    until(() => w.run.tally.check)
    until((p) => p.st === 'idle')
    assert.equal(p.z, 0)
    assert.ok(p.x <= w.right)
  }
})
