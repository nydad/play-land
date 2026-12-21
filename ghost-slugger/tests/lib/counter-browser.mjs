// Record an answer in the simulation and replay it using real key events
// on the cabinet. Never write to the browser's practice or campaign world.
import assert from 'node:assert/strict'
import { CounterPractice } from '../../src/sim/counter-practice.js'
import { answer } from './counter-controls.mjs'

function sequence(char, stage) {
  const d = new CounterPractice(char, stage)
  const groups = []
  let held = false
  for (let i = 0; i < 700 && !d.retry; i++) {
    const f = answer(d)
    f.ra = held && !f.a
    held = f.a
    const keys = []
    if (f.y) keys.push(f.y < 0 ? 'ArrowUp' : 'ArrowDown')
    if (f.x) keys.push(f.x < 0 ? 'ArrowLeft' : 'ArrowRight')
    if (f.a) keys.push('z')
    if (f.c) keys.push('c')
    if (groups.at(-1)?.keys.join() === keys.join()) groups.at(-1).n++
    else groups.push({ keys, n: 1 })
    d.tryMove(f)
  }
  assert.ok(d.ok)
  return groups
}

export async function playCounterDrill(page, { lessonTap, press, tick }) {
  const record = () =>
    page.evaluate(() => {
      const g = window.__game
      const { w, run } = g.scene
      return JSON.stringify([g.save, run, w.frames, w.player.hp, w.time, w.streak])
    })
  const progress = () =>
    page.evaluate(() => {
      const g = window.__game
      g.draw()
      const h = g.scene.help,
        d = h.counter
      return [h.rival, h.wantsPad(), !!d?.retry, !!d?.ok, d?.hits || 0]
    })
  const before = await record()
  const char = await page.evaluate(() => window.__game.scene.run.char)
  await press('ArrowUp')
  assert.deepEqual(await progress(), [5, false, false, false, 0])
  await lessonTap(296, 225)
  await lessonTap(296, 225)
  await lessonTap(375, 227)
  assert.deepEqual(await progress(), [1, true, false, false, 0])
  await page.evaluate(() => {
    const d = window.__game.scene.help.counter
    for (let i = 0; i < 600 && !d.retry; i++) window.tick(1)
  })
  assert.deepEqual(await progress(), [1, true, true, false, 0])
  await page.evaluate(() => window.tick(window.__game.scene.help.counter.retry))
  assert.deepEqual(await progress(), [1, true, false, false, 0])
  await page.locator('#pad .pause').tap({ timeout: 4000 })
  await tick(15)
  await lessonTap(80, 225)
  for (let stage = 0; stage < 6; stage++) {
    if (stage) await press('ArrowDown')
    await press('v')
    assert.deepEqual(await progress(), [stage, true, false, false, 0])
    let held = []
    for (const { keys, n } of sequence(char, stage)) {
      for (const key of held) if (!keys.includes(key)) await page.keyboard.up(key)
      for (const key of keys) if (!held.includes(key)) await page.keyboard.down(key)
      held = keys
      await tick(n)
    }
    for (const key of held) await page.keyboard.up(key)
    assert.deepEqual(await progress(), [stage, true, true, true, 1])
    await tick(60)
    assert.deepEqual(await progress(), [stage, true, true, true, 1])
    await press('Escape')
    await tick(12)
    assert.equal((await progress())[1], false)
  }
  assert.equal(await record(), before)
}
