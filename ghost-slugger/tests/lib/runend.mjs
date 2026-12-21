// The shipped page and its real storage: a run and a DAILY RUN side by side through reloads, a tab
// closed on CONTINUE, and the way out of GAME OVER. (The rules one by one: tests/runend.test.mjs.)
import assert from 'node:assert/strict'

export async function playRunEnd(page, { tick, press, start }) {
  const name = () => page.evaluate(() => (window.__game.draw(), window.__game.scene.constructor.name))
  const rows = () =>
    page.evaluate(() => {
      window.show(new window.__gs.scenes.Title({ menu: true }))
      window.__game.draw()
      return window.__game.scene.menu.items.filter((it) => !it.hidden).map((it) => it.label + '  ' + it.sub)
    })
  const run = () =>
    page.evaluate(() => {
      const r = window.__game.scene.run
      return [r.char, !!r.daily, r.score, r.continues]
    })
  await page.evaluate(() => localStorage.clear())
  await start()
  await page.evaluate(() => {
    const { Run, scenes, flow } = window.__gs
    const g = window.__game
    const r = new Run({ arcade: true, char: 'gangsoe', seed: 5, stage: 2, settings: g.settings })
    r.score = 4321
    window.show(new scenes.Fight(r, r.map.nodes[0]))
    flow.newRun(g, { char: 'sori', daily: true })
    window.tick(30)
  })
  await start()
  const menu = await rows()
  assert.match(menu[0], /^RESUME RUN  STAGE 3 · GANGSOE · SCORE 00004321$/)
  assert.match(menu[1], /^RESUME DAILY  \d\d\.\d\d · STAGE 1 · SORI · /)
  await press('ArrowDown')
  await press()
  await tick(30)
  assert.deepEqual((await run()).slice(0, 2), ['sori', true])
  await start(true)
  assert.deepEqual(await run(), ['gangsoe', false, 4321, 0])
  // the last LIFE goes, and the tab closes on the count
  const lose = () =>
    page.evaluate(() => {
      const s = window.__game.scene
      while (s.ready >= 0) window.tick(1)
      s.run.lives = 0
      Object.assign(s.w.player, { hp: 0, st: 'dead', t: 1.65, dying: true })
      window.tick(3)
    })
  await lose()
  assert.equal(await name(), 'Continue')
  await start()
  assert.match((await rows())[0], /CONTINUE\?$/)
  await start(true)
  assert.equal(await name(), 'Continue')
  assert.deepEqual(await run(), ['gangsoe', false, 4321, 0])
  await tick(35)
  await press()
  await tick(5)
  assert.equal(await name(), 'Fight')
  await start(true)
  assert.deepEqual(await run(), ['gangsoe', false, 1, 1], 'the coin stays counted')
  // no coin this time
  await lose()
  await tick(640)
  assert.equal(await name(), 'GameOver')
  await tick(100)
  assert.equal(await name(), 'GameOver')
  await press()
  await tick(30)
  assert.equal(await name(), 'Select')
  assert.match((await rows())[0], /^RESUME DAILY/, 'the DAILY RUN is still there')
}
