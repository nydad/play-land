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
      // Clear the pack in the fixture, then leave each landing with
      // continuous physical input. A turn must not restart the scene
      // or ask for an extra tap. Test both the ascent and descent.
      for (const i of [2, 11]) {
        const { stick } = await setup(touch, char)
        const held = new Set()
        const steer = async (x, y) => {
          if (touch) {
            await touchEvent('touchMove', { ...stick, x: stick.x + 37 * x, y: stick.y + 37 * y })
            // Pointer moves are coalesced until the next display refresh.
            // Wait for the real stick before advancing the frozen simulation.
            await page.waitForFunction(
              ([x, y]) => {
                const stick = window.__game.input.stick
                const axis = (v) => (Math.abs(v) > 0.35 ? Math.sign(v) : 0)
                return axis(stick.x) === x && axis(stick.y) === y
              },
              [x, y],
              { timeout: 4000 }
            )
          } else {
            for (const [key, on] of [
              ['ArrowUp', y < 0],
              ['ArrowDown', y > 0],
              ['ArrowRight', x > 0],
            ]) {
              if (on === held.has(key)) continue
              if (on) {
                await page.keyboard.down(key)
                held.add(key)
              } else {
                await page.keyboard.up(key)
                held.delete(key)
              }
            }
          }
        }
        const q = await page.evaluate((i) => {
          const w = window.__game.scene.w
          w.queue = []
          w.enemies = []
          w.props = []
          w.items = []
          w.cam.x = w.blocks[i - 1].end - 78
          w.left = w.cam.x + 22
          w.right = w.cam.x + 298
          w.player.x = w.cam.x + 141
          w.enterBlock(i - 1)
          const dy = w.room.y1 - w.cam.y
          w.cam.y += dy
          w.player.y += dy
          w.floor = w.floor.map((y) => y + dy)
          w.device = null
          const open = () => {
            w.enemies = []
            w.queue = []
            w.wave = w.room.waves.length - 1
            w.director(1 / 60)
          }
          open()
          window.stepBend = (k) => {
            for (let j = 0; j < 420 && w.belt.index < k; j++) window.tick(1)
            window.__game.draw()
            if (window.__game.trans || window.__game.scene.w !== w || w.belt.index !== k)
              throw Error('Lost street at ' + w.belt.index + ' ' + JSON.stringify(w.cam))
            if (w.room.pass) open()
            return w.cam.y
          }
          return w.blocks[i].pass
        }, i)
        if (touch) await touchEvent('touchStart', stick)
        await steer(1, 0)
        const landing = await page.evaluate((i) => window.stepBend(i), i)
        await tick(15)
        const lateral = await page.evaluate(() => {
          const w = window.__game.scene.w
          return w.cam.y
        })
        assert.equal(lateral, landing)
        await steer(0, q.dir)
        await tick(45)
        const walk = await page.evaluate(() => {
          const w = window.__game.scene.w
          return [w.cam.x - w.room.at, w.cam.y - w.room.y0, w.player.frame]
        })
        assert.ok(walk[0] > 20)
        assert.ok(walk[1] * q.dir > 27, JSON.stringify({ walk, touch, i }))
        assert.equal(Math.floor((Number(walk[2].slice(1)) - (touch ? 8 : 0)) / 4), q.dir < 0 ? 0 : 1)
        // Cross the landing without releasing the thumb or ending the encounter.
        await steer(1, 0)
        await tick(47)
        const across = await page.evaluate(() => {
          const w = window.__game.scene.w
          return [w.cam.x - w.room.at, w.cam.y - w.room.y0, w.room.index]
        })
        assert.equal(across[2], i)
        assert.ok(across[0] > walk[0] + 45)
        await steer(1, q.dir)
        await tick(48)
        const diagonal = await page.evaluate(() => {
          const w = window.__game.scene.w
          return [w.cam.x - w.room.at, w.cam.y - w.room.y0, w.room.index]
        })
        assert.equal(diagonal[2], i)
        assert.ok(
          diagonal[0] > across[0] + 28 && (diagonal[1] - across[1]) * q.dir > 10,
          JSON.stringify({ touch, i, across, diagonal })
        )
        for (let k = i + 1; k <= q.last + 1; k++) await page.evaluate((n) => window.stepBend(n), k)
        await steer(1, 0)
        await tick(46)
        assert.ok(
          await page.evaluate(() => {
            const w = window.__game.scene.w
            return w.cam.x > w.room.at + 3 && !w.room.pass
          })
        )
        if (touch) await touchEvent('touchEnd')
        else await steer(0, 0)
        await tick()
      }
    }
  } finally {
    await session.detach()
  }
}
