import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { spellCost } from '../src/data/spirit.js'

import { ROSTER as heroes } from '../src/data/characters.js'
import { Run } from '../src/sim/run.js'

const special = { pd: true, d: true }

test('the four-hit bat meters spirit by mode, including after a continue', () => {
  const old = new Run({ seed: 32, char: 'taejin', arcade: false })
  const street = new Run({ seed: 32, char: 'taejin', arcade: true })
  assert.equal(old.build.spiritGain, 0.9)
  assert.equal(street.build.spiritGain, 0.7)
  street.continueRun('danbi')
  assert.equal(street.build.spiritGain, 0.8)
  street.continueRun('taejin')
  assert.equal(street.build.spiritGain, 0.7)
})

test('all five stocks can fill, and only the third full stock changes the price', () => {
  for (const [sp, cost] of [
    [0, 0],
    [99.99, 0],
    [100, 1],
    [200, 1],
    [299.99, 1],
    [300, 2],
    [399.99, 2],
    [400, 2],
    [500, 2],
  ]) {
    assert.equal(spellCost(sp), cost)
    for (const hero of heroes) {
      const { w, p, step } = lab(hero)
      p.sp = sp
      step(special)
      assert.equal(p.sp, sp - 100 * cost)
      assert.equal(p.st, cost ? 'special' : 'desp')
      assert.equal(!!p.twin, cost === 2)
      assert.equal(w.run.tally.greatSpells || 0, cost === 2 ? 1 : 0)
    }
  }
})

for (const hero of heroes) {
  test(hero + ' spends 5 → 3 → 1 → 0, holding SPECIAL cannot spend twice', () => {
    const { w, p, step, until } = lab(hero)
    w.spirit(985)
    assert.equal(p.sp, 500)
    for (const left of [300, 100, 0]) {
      step(special)
      assert.equal(p.st, 'special')
      assert.equal(p.sp, left)
      until((p) => p.st === 'idle', { d: true })
      step()
      assert.equal(p.sp, left)
    }
    assert.equal(w.run.tally.greatSpells, 2)
    assert.equal(w.run.tally.spells, 1)
  })
  test(hero + ' tier survives a save between the button and the first hit', () => {
    const { w, p, step, until, add, load } = lab(hero)
    add(62)
    p.sp = 450
    step(special)
    until((p) => p.t > 0.05)
    assert.equal(p.sp, 250)
    const restored = load()
    assert.equal(restored.player.sp, 250)
    assert.ok(restored.player.twin)
    until((p) => p.st === 'idle' && !restored.hazards.some((h) => h.kind === 'tiger'))
    assert.ok(restored.enemies[0].hp <= 116)
    assert.equal(restored.run.tally.greatSpells, 1)
    assert.equal(restored.player.sp, 250)
    assert.equal(w.run.tally.greatSpells, 1)
  })
  test(hero + ' upgraded spell adds a real second attack and reaches another lane', () => {
    for (const dir of [-1, 1]) {
      const damage = []
      for (const stock of [200, 300]) {
        const { p, w, add, step } = lab(hero, dir)
        p.sp = stock
        const front = add(52)
        // Isolate the spell from a subsequent wall splat or a flying body.
        const hit = w.hit.bind(w)
        let direct = 0
        w.hit = (e, info) => {
          const before = e.hp
          const applied = hit(e, info)
          if (e === front && info.kind === 'special') direct += before - e.hp
          return applied
        }
        const wide = add(hero === 'danbi' ? -67 : hero === 'taejin' ? 99 : 117, 'talgwi', { y: p.y + 33 })
        const old = add(11, 'talgwi', { hp: 1 })
        const hp = p.hp
        step(special)
        let saw = false
        for (let i = 0; i < 125; i++) {
          step()
          saw ||=
            hero === 'danbi'
              ? w.hazards.some((h) => h.white && h.dir === -dir)
              : hero === 'taejin'
                ? w.fx.some((f) => f.type === 'crossCut')
                : w.fx.some((f) => (f.type === 'silk' || f.type === 'fault') && f.r > 100)
        }
        assert.ok(old.dead)
        assert.equal(p.hp, hp)
        assert.equal(saw, stock === 300)
        assert.equal(wide.hp < wide.max, stock === 300, hero + ' lane ' + dir)
        damage.push(direct)
      }
      assert.ok(damage[0] > 0 && damage[1] >= damage[0] * 1.65, hero + ' ' + damage)
    }
  })
  test(hero + ' grab SPECIAL accepts the same two prices and strengthens the throw', () => {
    const damage = []
    for (const sp of [200, 300]) {
      const { p, w, add, step, until } = lab(hero)
      const enemy = add(18, 'talgwi', { st: 'move', cd: 10 })
      until((p) => p.st === 'grab', { x: 1 })
      p.sp = sp
      step(special)
      assert.equal(p.sp, 100)
      assert.equal(p.grab.twin, sp === 300)
      assert.equal(w.run.tally.greatSpells || 0, sp === 300 ? 1 : 0)
      until((p) => !p.grab)
      damage.push(enemy.max - enemy.hp)
    }
    assert.ok(damage[1] > damage[0] * 1.5)
  })
}
