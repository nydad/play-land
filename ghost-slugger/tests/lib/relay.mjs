// Exercise the release's input handlers and real localStorage, including
// returning to the *same* half-beaten boss after a change on CONTINUE.
import assert from 'node:assert/strict'

export async function playRelay(page, { tick, press, click, start }) {
  const name = () => page.evaluate(() => window.__game.scene.constructor.name)
  const lose = async (fresh, touch = false) => {
    const got = await page.evaluate(
      ({ fresh, touch }) => {
        const { Run, scenes } = window.__gs
        const g = window.__game
        g.touchMode = touch
        if (fresh) {
          const r = new Run({ seed: 419, stage: 2, char: 'danbi', arcade: true, settings: g.settings })
          r.coins = 37
          g.save.colors['sori.jade'] = 1
          g.save.color.sori = 'jade'
          g.persist()
          window.show(new scenes.Fight(r, r.map.nodes[0]))
          const w = g.scene.w,
            j = w.blocks.length - 1
          w.cam.x = w.blocks[j].at
          w.left = w.cam.x + 22
          w.right = w.roomR - 22
          w.player.x = w.cam.x + 71
          w.enterBlock(j)
          for (let i = 0; i < 310 && !w.boss; i++) window.tick(1)
          if (!w.boss) throw Error('Missing arena boss')
          w.boss.hp = 129
        }
        const s = g.scene,
          r = s.run,
          w = s.w
        window.relay = w
        // a street picked up from a closed tab is held on READY first
        while (s.ready >= 0) window.tick(1)
        r.lives = 0
        Object.assign(w.player, { hp: 0, st: 'dead', t: 1.65, dying: true })
        window.tick(42)
        g.updatePad()
        g.draw()
        return [g.scene.constructor.name, g.scene.i, w.boss.hp, r.continues, w.belt.index]
      },
      { fresh, touch }
    )
    assert.equal(got[0], 'Continue')
    return got
  }
  const state = () =>
    page.evaluate(() => {
      const g = window.__game,
        s = g.scene,
        w = s.w,
        r = s.run
      g.draw()
      return [
        s.constructor.name,
        r.char,
        r.color,
        w.player.sheet,
        w.player.hp,
        r.continues,
        w.boss.hp,
        w.belt.index,
        r.coins,
        !window.relay || window.relay === w,
      ]
    })
  const before = await lose(true)
  assert.equal(before[1], 0)
  await press('ArrowLeft')
  assert.equal(await page.evaluate(() => window.__game.scene.i), 3)
  await tick(2)
  await press('ArrowLeft')
  assert.equal(await page.evaluate(() => window.__game.scene.i), 2)
  await press('z')
  const sub = ['Fight', 'sori', 'jade', 'sori', 94, 1, 129, before[4], 37, true]
  assert.deepEqual(await state(), sub)
  await start(true)
  assert.deepEqual(await state(), sub)
  const again = await lose(false, true)
  assert.equal(again[1], 2)
  await click(411, 119)
  assert.equal(await name(), 'Continue')
  assert.equal(await page.evaluate(() => window.__game.scene.i), 3)
  await click(411, 119)
  assert.deepEqual(await state(), ['Fight', 'gangsoe', null, 'gangsoe', 116, 2, 129, before[4], 37, true])
  await lose(false, true)
  // A new highlight must never insert a coin or reset the timer.
  await tick(509)
  await click(175, 118)
  assert.equal(await name(), 'Continue')
  await tick(78)
  assert.equal(await name(), 'GameOver')
  assert.deepEqual(
    await page.evaluate(() => [
      window.__game.scene.run.continues,
      localStorage.getItem('ghost-slugger.v3.run'),
    ]),
    [2, null]
  )
}
