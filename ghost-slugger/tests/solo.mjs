// Exercise the shipped file itself with a real origin, storage, keyboard and touchscreen.
// Step the normal 60 Hz clock explicitly so even the midpoint of a wipe is reproducible.
import { launchBrowser } from './browser.mjs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const html = fileURLToPath(new URL('../release/GhostSlugger.html', import.meta.url))
const browser = await launchBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const url = 'http://localhost:9837/'
  await page.route(url, (r) => r.fulfill({ path: html, contentType: 'text/html' }))
  const start = async (resume = false) => {
    if (resume) await page.reload()
    else await page.goto(url)
    await page.waitForFunction(() => window.__game?.scene && window.__game.ready !== false)
    await page.evaluate((resume) => {
      const g = window.__game
      const tick = g.step.bind(g)
      g.step = () => {}
      window.tick = (n) => {
        for (let i = 0; i < n; i++) tick()
      }
      window.show = (s) => {
        g.trans = null
        g.swap(s)
      }
      if (resume) {
        window.__gs.flow.resumeRun(g)
        window.tick(30)
      }
    }, resume)
  }
  const tick = async (n = 1) => page.evaluate((n) => window.tick(n), n)
  const press = async (key = 'z') => {
    await page.keyboard.press(key)
    await tick()
  }
  const snapshot = async () =>
    page.evaluate(() => {
      const g = window.__game,
        s = g.scene,
        r = s.run
      g.draw()
      return [s.constructor.name, r.stage, r.hp, r.relics.length, g.save.clears, r.lastPitch || null]
    })
  await start()
  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const r = new Run({ seed: 7 })
    window.show(new scenes.MapScene(r))
    window.__game.go(new scenes.Reward(r, { kind: 'boss' }))
  })
  await tick(18)
  await press()
  await tick(9)
  await press()
  await tick(30)
  assert.deepEqual((await snapshot()).slice(0, 4), ['Reward', 0, 100, 0])
  await press()
  for (let i = 0; i < 8; i++) await press()
  await tick(24)
  const stage = await snapshot()
  assert.equal(stage[1], 1)
  assert.equal(stage[3], 1)
  console.log('PASS  One boss reward and one stage change through repeated ATTACK')

  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const r = new Run({ seed: 9 })
    r.eliteWins = 1
    window.show(new scenes.Reward(r, { kind: 'elite' }))
    window.tick(32)
  })
  const hand = () =>
    page.evaluate(() => {
      const s = window.__game.scene
      return [s.step, s.run.rerolls, s.cards, s.run.charms]
    })
  await press('v')
  const reroll = await hand()
  assert.equal(reroll[1], 0)
  await start(true)
  assert.deepEqual(await hand(), reroll)
  await tick(30)
  await press()
  const second = await hand()
  assert.equal(second[0], 'relic')
  assert.equal(second[3].length, 1)
  await start(true)
  assert.deepEqual(await hand(), second)
  await tick(30)
  await press()
  await tick(30)
  assert.equal((await snapshot())[3], 1)
  console.log('PASS  Reload preserves rerolls, the hand, a claimed charm and the treasure phase')

  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const r = new Run({ seed: 4, stage: 5, char: 'taejin', color: 'red' })
    r.hp = 1
    window.show(new scenes.StageClear(r, { stats: { noHit: false }, time: 30 }))
    window.tick(220)
  })
  assert.deepEqual(await snapshot(), ['StageClear', 5, 1, 0, 0, null])
  await press()
  await tick(32)
  assert.deepEqual(await snapshot(), ['LastPitch', 5, 1, 0, 0, null])
  await start(true)
  await tick(114)
  await press() // well before the plate
  assert.equal(await page.evaluate(() => window.__game.scene.early), true)
  await tick(460) // let the second pitch pass: now the ball must wait
  assert.equal(await page.evaluate(() => window.__game.scene.misses), 2)
  assert.deepEqual(await snapshot(), ['LastPitch', 5, 1, 0, 0, null])
  await page.touchscreen.tap(480, 310)
  await tick(45)
  assert.deepEqual(await snapshot(), ['Ending', 5, 1, 0, 1, 'homer'])
  assert.equal(await page.evaluate(() => localStorage.getItem('ghost-slugger.v3.run')), null)
  console.log('PASS  1 HP at the last bell, reload, two misses, assisted touch hit and one clear')

  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    window.show(new scenes.LastPitch(new Run({ seed: 1, stage: 5 })))
    window.tick(180)
  })
  await press()
  await press()
  await tick(50)
  assert.deepEqual(await snapshot(), ['Ending', 5, 100, 0, 2, 'sweet'])
  console.log('PASS  SWEET SPOT with real keyboard input and no duplicate tally')

  // The on-screen pad is DOM input over the actual fight, including taps shorter than one tick.
  await page.evaluate(() => {
    const { Run, scenes } = window.__gs
    const r = new Run({ seed: 7 })
    window.show(new scenes.Fight(r, r.choices()[0]))
    window.tick(78)
    window.__game.touchMode = true
    window.__game.updatePad()
  })
  await page.locator('#pad .b-a').tap({ timeout: 4000 })
  await tick(2)
  assert.equal(await page.evaluate(() => window.__game.scene.w.player.st), 'atk')
  await page.locator('#pad .pause').tap({ timeout: 4000 })
  await tick(1)
  assert.equal(await page.evaluate(() => window.__game.scene.paused), true)
  assert.deepEqual(errors, [])
  console.log('PASS  Touch ATTACK and PAUSE in the live fight, no browser errors')
} finally {
  await browser.close()
}
