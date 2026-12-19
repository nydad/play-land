import test from 'node:test'
import assert from 'node:assert/strict'
import { record, feats, cleanBoard } from '../src/records.js'
import { Run } from '../src/game.js'
import { linked, links } from '../src/content.js'

test('record table keeps the best five and rejects invalid entries', () => {
  const data = { board: [], high: 0, wins: 0 }
  for (let i = 0; i < 8; i++) {
    const g = new Run({ seed: i, duo: i === 7 })
    g.score = i * 1000
    if (i > 5) {
      g.phase = 'won'
      g.cleared = 9
    }
    record(g, data)
  }
  assert.equal(data.high, 7000)
  assert.equal(data.wins, 2)
  assert.equal(data.board[0].party, 2)
  assert.deepEqual(
    data.board.map((r) => r.score),
    [7000, 6000, 5000, 4000, 3000]
  )
  assert.deepEqual(cleanBoard([false, null, { ...data.board[0], kit: 48 }, ...data.board]), data.board)
})
test('six achievements have separate conditions', () => {
  const g = new Run({ level: 2 })
  assert.ok(feats.every((f) => !f.test(g)))
  Object.assign(g, { best: 30, reflects: 8, derby: { hits: 5 }, prizes: [1, 4, 7], cleared: 9 })
  assert.ok(feats.every((f) => f.test(g)))
  g.level = 1
  assert.ok(!feats.at(-1).test(g))
})
test('all 16 charms have symmetric, unique recipes', () => {
  assert.equal(new Set(links.flatMap((r) => r.slice(0, 2))).size, 16)
  for (const pair of links) {
    const [a, b] = pair
    assert.equal(linked(a, [b]), pair)
    assert.equal(linked(b, [a]), pair)
    assert.equal(linked(a, [a]), undefined)
  }
})
test('flaming homer and double recovery bonuses trigger from equipped pairs', () => {
  const g = new Run({ seed: 55 }),
    p = g.players[0]
  g.perks = [0, 15, 9, 12]
  g.attack(p, 2)
  g.swing(p, 0.14)
  assert.equal(g.shots[0].kind, 'fire')
  assert.equal(g.shots[0].damage, 58)
  g.harm(p, p.hp * 3, 1)
  assert.equal(p.hp, p.max)
  assert.equal(p.energy, 100)
  assert.equal(p.usedLife, true)
})
