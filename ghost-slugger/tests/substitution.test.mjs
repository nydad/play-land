import test from 'node:test'
import assert from 'node:assert/strict'
import { GROW } from '../src/sim/build.js'
import { CHARACTERS, ROSTER } from '../src/data/characters.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { blankFrame } from '../src/core/input.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { lab } from './lib/lab.mjs'
import { defaults, load } from '../src/save.js'

test('all four sluggers are available before the first credit on both new and migrated profiles', () => {
  const expected = { danbi: true, taejin: true, sori: true, gangsoe: true }
  const initial = defaults()
  assert.deepEqual(initial.unlocked, expected)
  assert.deepEqual(initial.colors, {})
  const storage = globalThis.localStorage
  try {
    const old = { unlocked: { taejin: false }, colors: { 'danbi.blue': 1 }, soul: 77 }
    globalThis.localStorage = { getItem: () => JSON.stringify(old) }
    const current = load()
    assert.deepEqual(current.unlocked, expected)
    assert.deepEqual(current.colors, old.colors)
    assert.equal(current.soul, old.soul)
    assert.equal(current.runs, 0)
  } finally {
    if (storage === undefined) delete globalThis.localStorage
    else globalThis.localStorage = storage
  }
})

test('four sluggers have distinct equipment and fighting identities', () => {
  assert.equal(ROSTER.length, 4)
  for (const k of ['name', 'face', 'sheet', 'throwRow', 'style', 'role', 'arcadeHp'])
    assert.equal(new Set(ROSTER.map((id) => CHARACTERS[id][k])).size, 4)
  for (const k of ['special', 'super'])
    assert.equal(new Set(ROSTER.map((id) => CHARACTERS[id].moves[k])).size, 4)
})

for (const from of ROSTER)
  for (const to of ROSTER) {
    test(from + ' to ' + to + ' keeps the actual fight and writes a playable save on credit two', () => {
      const { w, p, add } = lab(from)
      const r = w.run
      w.cam.x = w.blocks[3].at
      w.left = w.cam.x + 14
      w.right = w.cam.x + 306
      p.x = w.cam.x + 129
      w.enterBlock(3)
      r.stage = 0
      r.lives = r.hp = p.hp = 0
      p.st = 'dead'
      p.dying = true
      p.t = 1.4
      const near = add(),
        e = add(148)
      e.hp = 54
      const room = w.room
      const seed = w.rng.s
      r.score = 57003
      p.sp = 486
      r.cards[0] = 1
      r.kills = 58
      r.relics.push('gloves')
      r.recompute()
      w.b = r.build
      w.continueWith(to, 'jade')
      assert.equal(w.player, p)
      assert.equal(w.b, r.build)
      assert.equal(w.b.throwMul >= 1.6, true)
      assert.equal(w.room, room)
      assert.ok(w.enemies.includes(e) && e.hp === 54)
      assert.equal(near.hp, near.max - 1) // standard respawn push
      assert.equal(w.rng.s, seed)
      assert.equal(p.hp, w.b.maxHp)
      // the gloves are a treasure off the road, and bring a little HP with them (build.js GROW)
      assert.equal(p.hp, CHARACTERS[to].arcadeHp + GROW)
      assert.equal(p.moves.special, CHARACTERS[to].moves.special)
      assert.equal(r.char, to)
      assert.equal(p.sheet, CHARACTERS[to].sheet)
      assert.equal(r.best, 57003)
      assert.equal(r.score, 1)
      assert.equal(r.continues, 1)
      assert.equal(r.kills, 58)
      assert.equal(p.sp, 100)
      assert.equal(p.dodges, r.build.dodges)
      assert.ok(r.lives > 0 && p.inv > 0)
      assert.equal(r.cards[0], 0)
      const state = JSON.parse(JSON.stringify({ r, s: captureStreet(w) }))
      const back = restoreStreet(Run.fromJSON(state.r), state.s)
      assert.equal(back.run.char, to)
      assert.equal(back.room.index, 3)
      assert.equal(back.player.sheet, p.sheet)
      assert.equal(back.player.dodges, p.dodges)
      for (let i = 0; i < 10; i++) back.step(blankFrame())
      assert.equal(back.player.hp, p.hp)
      assert.ok(!back.player.dying)
    })
  }
test('change of batter never duplicates a bat or loses a purchased level', () => {
  const w = new StreetWorld(new Run({ char: 'danbi', arcade: true, seed: 17 }))
  const r = w.run
  w.continueWith('taejin')
  assert.equal(r.owned('soul_bat').lv, 1)
  w.continueWith('danbi')
  assert.equal(r.owned('soul_bat'), undefined)
  w.continueWith('taejin')
  r.take({ type: 'up', id: 'soul_bat' })
  w.continueWith('gangsoe')
  assert.equal(r.owned('soul_bat').lv, 2)
  w.continueWith('taejin')
  assert.equal(r.charms.length, 1)
  r.take({ type: 'charm', id: 'iron_bat', r: 1 })
  w.continueWith('sori')
  w.continueWith('taejin')
  assert.equal(r.charms.length, 1)
  assert.equal(r.owned('iron_bat').r, 1)
  assert.ok(w.b.has.has('iron_bat'))
})
