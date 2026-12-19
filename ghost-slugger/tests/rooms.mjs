import { launch } from './capture.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'

// A paint inspection sheet. Fast-forward the preceding crowd, then walk
// through the actual doors. No screen-state hooks in the distributed game.
const { page, browser, errors } = await launch()
try {
  const sheets = await page.evaluate(() => {
    const { a, draw, command } = __game
    command('ok')
    command('ok')
    command('back')
    const g = a.run,
      p = g.players[0],
      dt = 1 / 60
    function grid(rows) {
      const out = document.createElement('canvas')
      out.width = 1440
      out.height = 270 * rows
      const ctx = out.getContext('2d')
      let index = 0
      return {
        take() {
          draw()
          ctx.drawImage(
            document.querySelector('canvas'),
            (index % 3) * 480,
            Math.floor(index / 3) * 270,
            480,
            270
          )
          index++
        },
        save() {
          if (index !== 3 * rows) throw Error('Missing cells')
          return out.toDataURL('image/jpeg', 0.94).split(',')[1]
        },
      }
    }
    const rooms = grid(3),
      doors = grid(3),
      guards = grid(2)
    for (const i of [0, 1, 3, 4, 6, 7, 1, 4, 7].entries()) {
      const [index, n] = i
      g.enter(n, index > 5)
      g.enemies = []
      g.tick(dt)
      if (!g.door) throw Error('missing gate at ' + n)
      doors.take()
      for (let j = 0; j < 240 && g.wave < 2; j++) g.tick(dt, [g.nav])
      if (g.wave !== 2 || !g.interior || g.intro) throw Error('wrong street arrival at ' + n)
      for (let k = 0; k < 68; k++) g.tick(dt, [])
      rooms.take()
    }
    for (const stage of [0, 3, 6]) {
      g.enter(stage)
      g.enemies = []
      g.spawn(true)
      g.intro = g.shout = 0
      const e = g.warden
      g.enemies = [e]
      for (let k = 0; k < 480; k++) {
        g.tick(dt, [{}])
        if (e.mode === 'wind' && e.clock / e.wind < 0.52) break
      }
      if (e.mode !== 'wind') throw Error('warden failed to approach at ' + stage)
      guards.take()
    }
    for (const [stage, kind] of [
      [2, 'rush'],
      [5, 'fan'],
      [8, 'rush'],
    ]) {
      g.enter(stage)
      const e = g.enemies[0]
      e.x = p.x + (stage === 2 ? 104 : 264)
      e.y = p.y
      e.dir = -1
      g.warn(e, p, kind)
      for (let i = 0; i < 25; i++) g.tick(dt, [{}])
      guards.take()
    }
    return { doors: doors.save(), rooms: rooms.save(), guards: guards.save() }
  })
  for (const [k, v] of Object.entries(sheets))
    await fs.writeFile('output/' + k + '-sheet.jpg', Buffer.from(v, 'base64'))
  assert.deepEqual(errors, [])
  console.log('Drew 9 entrances, 9 interior encounters, 3 guardian warnings and 3 boss warnings.')
} finally {
  await browser.close()
}
