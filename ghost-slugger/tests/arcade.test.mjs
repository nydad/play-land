import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { dailyChallenge, stageRank, power } from '../src/arcade.js'
import { record } from '../src/records.js'

test('daily rolls over at Seoul midnight and its draft is independent of combat', () => {
  const midnight = Date.parse('2026-07-08T15:00:00Z')
  const daily = dailyChallenge(midnight)
  assert.equal(dailyChallenge(midnight - 1).date, '2026-07-08')
  assert.equal(daily.date, '2026-07-09')
  const a = new Run({ daily, kit: 3, level: 2, duo: true })
  const b = new Run({ daily })
  assert.deepEqual([a.kit, a.level, a.players.length], [0, 1, 1])
  a.rand()
  const state = a.state
  for (const g of [a, b]) {
    g.phase = 'pick'
    g.offer()
    assert.equal(new Set(g.tactics).size, 3)
    assert.ok(!g.cards.includes(daily.starter))
  }
  assert.deepEqual(a.cards, b.cards)
  assert.deepEqual(a.tactics, b.tactics)
  const old = a.cards
  a.reroll()
  assert.ok(a.cards.every((id) => !old.includes(id)))
  assert.equal(a.state, state)
  const tactic = a.tactics[1]
  a.choose(1, true)
  assert.equal(a.tactic, tactic)
  a.enter(2)
  assert.equal(a.tactic, null)
})

test('daily records never displace arcade records or a newer day', () => {
  const data = { dailyDay: 0, dailyBest: 0, board: [], high: 400, wins: 0 }
  for (const [day, score] of [
    [1, 900],
    [1, 50],
    [2, 200],
    [1, 800],
  ]) {
    record({ daily: { day }, score }, data)
    assert.equal(data.dailyBest, data.dailyDay === 1 ? 900 : 200)
  }
  assert.deepEqual(data.board, [])
  assert.equal(data.high, 400)
})

test('grand slam requires three distinct plays, survives travel and a miss, fires once on a group', () => {
  const g = new Run({ seed: 3 })
  const p = g.players[0]
  const e = g.enemies[0]
  g.hit(p, e, 1, 2, 1, 'bash')
  g.hit(p, e, 1, 3, 1, 'throw')
  assert.equal(g.bases, 1)
  p.slide = 0.2
  g.perfectDodge(p)
  assert.equal(g.bases, 5)
  g.enter(1)
  const setup = () => g.enemies.forEach((e) => Object.assign(e, { x: p.x + 65, y: p.y, entry: false }))
  setup()
  g.attack(p, 4)
  g.swing(p, 5 / 60)
  assert.equal(g.bases, 7)
  g.enter(2)
  g.attack(p, 2)
  g.swing(p, 6 / 60)
  assert.equal(g.bases, 7)
  const boss = g.enemies[0]
  const extra = g.make(0, p.x + 40, p.y)
  setup()
  g.swing(p, 1 / 60)
  assert.equal(g.slams, 1)
  assert.equal(g.bases, 0)
  assert.equal(extra.hp, 0)
  assert.ok(boss.max - boss.hp >= 144)
})

test('tactics respect thresholds and expire, guard does not spoil a perfect rank', () => {
  const g = new Run({ seed: 7 })
  const p = g.players[0]
  g.enter(1, false, 'bet')
  g.addPoints(100)
  assert.equal(g.score, 180)
  p.guard = 1
  g.harm(p, 10, 1)
  assert.deepEqual(stageRank(g.damageHits, true), ['S', 1800])
  p.inv = 0
  g.harm(p, 10, 1)
  assert.equal(p.hp, p.max - 12)
  assert.equal(stageRank(g.damageHits, true)[0], 'A')
  g.enter(2, false, 'steal')
  p.slide = 0.2
  g.perfectDodge(p)
  g.perfectDodge(p)
  assert.equal(p.hp, p.max - 7)
  assert.equal(g.rules[2], 1)
  assert.equal(power({ tactic: 'rally', combo: 6 }, p, 'bat'), 1)
  assert.equal(power({ tactic: 'rally', combo: 7 }, p, 'bat'), 1.25)
  assert.equal(power({ tactic: 'sky' }, { attack: { kind: 4 } }, 'bat'), 1.4)
  assert.equal(power({ tactic: 'ace' }, p, 'throw'), 1.6)
  assert.equal(power({ tactic: 'guts' }, { hp: 50, max: 100 }, 'bat'), 1.35)
})

test('enraged moon and tiger telegraph a safe exit and remain interruptible', () => {
  for (const stage of [5, 8]) {
    const g = new Run({ seed: 7 })
    g.enter(stage)
    const e = g.enemies[0],
      p = g.players[0]
    e.hp = e.max * 0.45
    g.enemy(e, 1 / 60)
    assert.equal(g.pattern(e), 'rain')
    g.warn(e, p, 'rain')
    assert.equal(g.marks.length, stage === 5 ? 8 : 6)
    assert.ok(g.marks.every((m) => m.time >= 0.79))
    g.cancelCast(e)
    assert.equal(g.marks.length, 0)
    g.warn(e, p, 'rain')
    g.strike(e)
    if (stage === 5) p.y = 480
    else p.x -= 100
    g.projectiles(2)
    assert.equal(p.hp, p.max)
  }
})
