import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { ROSTER } from '../src/data/characters.js'
import { CounterPractice } from '../src/sim/counter-practice.js'
import { blankFrame } from '../src/core/input.js'
import { answer } from './lib/counter-controls.mjs'

for (const char of ROSTER)
  for (let stage = 0; stage < 6; stage++) {
    test(char + ' can miss, practise and knock down boss ' + (stage + 1) + ' without a campaign', () => {
      const d = new CounterPractice(char, stage)
      assert.equal(d.play.id, d.move)
      const before = d.w
      for (let i = 0; !d.retry && i < 750; i++) d.tryMove(blankFrame())
      assert.equal(d.hits, 0)
      assert.ok(d.retry > 0 && d.clue)
      while (d.retry) d.tryMove(blankFrame())
      assert.notEqual(d.w, before)
      assert.equal(d.w.run.char, char)
      assert.equal(d.w.run.stage, stage)
      for (let i = 0; !d.retry && i < 750; i++) d.tryMove(answer(d))
      assert.ok(d.ok, JSON.stringify([d.age, d.play.step, d.clue, d.w.stats.hurt, d.w.run.tally]))
      assert.equal(d.w.boss.st, 'stagger')
      assert.equal(d.w.run.demo, true)
      assert.equal(d.w.stats.hurt, 0)
      if (!stage) assert.equal(d.w.run.tally.gateCrash, 1)
      if (stage === 5) assert.equal(d.w.run.tally.tigerCrash, 1)
      while (d.retry) d.tryMove(blankFrame())
      assert.equal(d.hits, 1)
      assert.equal(d.w.boss.mv.id, d.move)
      assert.equal(d.w.run.tally.serves, undefined)
      d.start(false)
      assert.ok(!d.practising)
    })
  }

// Separate reading the instruction from the exact-motion solver above.
// A player reacts to the displayed cue, not an internal projectile position.
// Delay the response by 200, 250 and 300 ms at 60 Hz. From the mound
// (showdowns.js MOUND) even a late return reaches Dueok before his second pitch.
for (const char of ROSTER)
  test(char + ' can follow the practice cues with a delayed button press', () => {
    for (const delay of [12, 15, 18]) {
      for (const stage of [1, 3, 4, 5]) {
        const d = new CounterPractice(char, stage)
        const cues = []
        let prior = ''
        let pressedAt, direction
        let reflected = false
        for (let i = 0; !d.retry && i < 400; i++) {
          const f = stage === 5 ? answer(d) : blankFrame()
          if (d.clue !== prior) {
            prior = d.clue
            if (d.clue.includes('공격') || d.clue === '지금 회피') {
              cues.push(d.clue)
              pressedAt = d.age + delay
              direction = d.clue.startsWith('←') ? -1 : 1
            }
          }
          if (stage === 5) {
            f.pc = f.c = d.age === pressedAt
            if (f.c) f.x = 1
          } else {
            f.pa = f.a = d.age === pressedAt
            f.ra = d.age === pressedAt + 1
            if (stage === 3 && f.a) f.x = direction
          }
          d.tryMove(f)
          if (stage === 3 && d.play.wall?.returning) reflected = true
        }
        assert.ok(d.ok, JSON.stringify({ stage, delay, cues, last: d.clue }))
        if (stage === 3) assert.ok(reflected)
        if (stage === 1 && delay === 18) assert.equal(cues.length, 1)
      }
    }
  })

for (const char of ROSTER)
  test(char + ' can follow the gate arrows and stop by Chasa without overshooting', () => {
    for (const delay of [12, 15, 18]) {
      for (const stage of [0, 2]) {
        const d = new CounterPractice(char, stage)
        const history = []
        let stop, escape, start
        for (let i = 0; !d.retry && i < 330; i++) {
          const f = blankFrame()
          history.push(d.clue)
          const shown = history[i - delay] || ''
          if (!stage) {
            // the gate's call is 'MOVE' with an arrow that follows the side (sim/duel.js gateSignal)
            if (shown.endsWith('↑')) f.y = -1
            if (shown.endsWith('↓')) f.y = 1
          } else if (d.ready) {
            // Double tap as soon as the moving part of the exercise starts.
            start ??= i
            if (shown.startsWith('차사 곁에')) stop = true
            if (shown.startsWith('지금 명부')) escape = true
            if (escape) f.x = f.y = -1
            else if (!stop && i !== start + 2) f.x = 1
          }
          d.tryMove(f)
        }
        if (stage) assert.ok(stop && escape)
        assert.ok(d.ok, JSON.stringify({ stage, delay, clues: [...new Set(history)] }))
      }
    }
  })
