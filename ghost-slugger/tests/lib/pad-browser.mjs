// Generate a standard mapping at the Gamepad API boundary. Only the clock and
// the mock device are controlled. Menus and practices run in the release file.
import assert from 'node:assert/strict'

export async function playPad(page) {
  const result = await page.evaluate(() => {
    const g = window.__game
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false }))
    const pad = { index: 1, buttons, axes: [0, 0], mapping: 'standard' }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [null, pad] })
    const tap = (b, rest = 9) => {
      buttons[b].pressed = true
      window.tick(1)
      buttons[b].pressed = false
      window.tick(rest)
    }
    const waitFor = (fn) => {
      for (let i = 0; i < 400; i++) {
        if (fn()) return
        window.tick(1)
      }
      throw new Error(g.scene.constructor.name + ' timed out waiting for ' + fn)
    }
    try {
      const A = 0,
        B = 1,
        X = 2,
        Y = 3,
        START = 9,
        UP = 12,
        DOWN = 13,
        RIGHT = 15
      tap(A)
      waitFor(() => g.scene.constructor.name === 'Title' && !g.trans)
      tap(A)
      for (let i = 0; i < 7 && g.scene.menu.items[g.scene.menu.i].label !== 'HOW TO PLAY'; i++) tap(DOWN)
      tap(A)
      waitFor(() => g.scene.constructor.name === 'HowTo' && !g.trans && g.scene.t > 0.4)
      const h = g.scene
      // three pages of basics and two of combos to the boss counters
      for (let i = 0; i < 5; i++) tap(RIGHT)
      tap(UP)
      tap(Y)
      waitFor(() => h.counter?.ready)
      // B doubles as menu Back. It must dodge without exiting the exercise.
      tap(B, 3)
      g.draw()
      const dodge = [h.rival, h.wantsPad(), h.counter.w.player.st]
      tap(START, 14)
      const stop = h.wantsPad()
      tap(RIGHT)
      tap(Y)
      const d = h.batting
      for (const row of [0, 1, -1]) {
        const pitch = (t) => {
          const o = d.w.belt.orb
          return d.row === row && !d.retry && o?.phase === 'back' && o.t >= t
        }
        waitFor(() => pitch(0))
        pad.axes[1] = row * 0.8
        waitFor(() => pitch(0.54))
        tap(X, 0)
        pad.axes[1] = 0
        window.tick(65)
        g.draw()
      }
      tap(START, 14)
      tap(B)
      waitFor(() => g.scene.constructor.name === 'Title' && !g.trans)
      return [g.input.lastDevice, dodge, stop, d.hits, d.perfect, g.scene.mode]
    } finally {
      delete navigator.getGamepads
    }
  })
  assert.deepEqual(result, ['pad', [5, true, 'dodge'], false, 3, 3, 'menu'])
}
