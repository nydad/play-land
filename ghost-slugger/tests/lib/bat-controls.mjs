// Uses the page's real input path. Keep the fight clock paused between
// browser events so the second press always falls inside the impact stop.
import assert from 'node:assert/strict'

export async function playBatControls(page) {
  const session = await page.context().newCDPSession(page)
  const tick = async (frames = 1) => page.evaluate((n) => window.tick(n), frames)
  async function setup(touch, char) {
    return page.evaluate(
      ({ touch, char }) => {
        const { Run, scenes } = window.__gs
        const game = window.__game
        game.touchMode = touch
        const r = new Run({ seed: 91, char, arcade: true, settings: game.settings })
        const s = new scenes.Fight(r, r.map.nodes[0])
        window.show(s)
        game.updatePad()
        const w = s.w,
          p = w.player
        window.tick(77)
        w.props = []
        w.items = []
        w.queue = [{ delay: 80, type: 'talgwi' }]
        p.x = 130
        p.sp = 100
        w.enemies = w.enemies.slice(0, 1)
        Object.assign(w.enemies[0], {
          hp: 240,
          max: 240,
          st: 'tell',
          tell: 40,
          t: 0,
          dir: -1,
          inv: 0,
          x: p.x + 27,
          y: p.y,
          approach: null,
        })
        game.draw()
        const centre = (s, id) => {
          const r = document.querySelector(s).getBoundingClientRect()
          return { id, x: r.x + r.width / 2, y: r.y + r.height / 2 }
        }
        return touch
          ? { stick: centre('#pad .base', 1), button: centre('#pad .b-a', 2), jump: centre('#pad .b-b', 3) }
          : {}
      },
      { touch, char }
    )
  }
  async function inspect(until) {
    const result = await page.evaluate((until) => {
      const game = window.__game,
        w = game.scene.w,
        p = w.player
      for (let i = 0; i < 195; i++) {
        const a = p.st === 'atk' && p.atk
        const actual =
          until === 'ready'
            ? p.focus === 1
            : until === 'slam'
              ? a?.spike && p.slammed
              : until === 'spent'
                ? !!w.drive
                : a?.[until] && w.hitstop > 0
        if (actual) {
          game.draw()
          return { frame: p.frame, combo: w.combo, sp: p.sp, drive: w.drive?.kind, z: p.z }
        }
        window.tick(1)
      }
      return { fail: [p.st, p.frame, p.aimY, p.focus, w.stats.damage] }
    }, until)
    assert.equal(result.fail, undefined, until + ' ' + JSON.stringify(result))
    return result
  }
  const touchEvent = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    for (const touch of [false, true]) {
      const char = touch ? 'taejin' : 'danbi'
      const { stick, button, jump } = await setup(touch, char)
      const attack = async (up = false, x = 0) => {
        if (touch) {
          if (up || x) {
            await touchEvent('touchStart', stick)
            const held = { ...stick, x: stick.x + x * 37, y: stick.y - (up ? 37 : 0) }
            await touchEvent('touchMove', held)
            await touchEvent('touchStart', held, button)
          } else await touchEvent('touchStart', button)
          await tick()
          await touchEvent('touchEnd')
        } else {
          const dir = up ? 'ArrowUp' : x === 1 ? 'ArrowRight' : x === -1 ? 'ArrowLeft' : null
          if (dir) await page.keyboard.down(dir)
          await page.keyboard.press('z')
          await tick()
          if (dir) await page.keyboard.up(dir)
        }
        await tick()
      }
      await attack()
      await inspect('branch')
      await attack(true)
      await inspect('rise')
      await attack()
      assert.ok((await inspect('chase')).z > 20)
      await attack()
      const finish = await inspect('slam')
      assert.equal(finish.z, 0)
      assert.equal(finish.combo, 4)
      // A direction released in hit-stop must survive a second swing.
      await setup(touch, char)
      await attack()
      await inspect('branch')
      await attack(false, -1)
      assert.equal((await inspect('hook')).combo, 2)
      if (touch) {
        await touchEvent('touchStart', jump)
        await tick()
        await touchEvent('touchEnd')
      } else await page.keyboard.press('x')
      await tick()
      assert.equal((await inspect('vault')).combo, 3)
      await attack()
      await inspect('chase')
      await attack(true)
      assert.equal((await inspect('volley')).combo, 5)
      await attack(false, -1)
      assert.equal((await inspect('line')).combo, 6)
      const hold = await setup(touch, char)
      if (touch) await touchEvent('touchStart', hold.button)
      else await page.keyboard.down('z')
      const stock = (await inspect('ready')).sp
      assert.ok(stock >= 100)
      if (touch) await touchEvent('touchEnd')
      else await page.keyboard.up('z')
      const spent = await inspect('spent')
      assert.equal(spent.drive, touch ? 'doublecut' : 'comet')
      assert.ok(spent.sp < stock - 85)
      await tick(60)
    }
  } finally {
    await session.detach()
  }
}
