import { launch } from './capture.mjs'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const { page, browser, errors } = await launch()
try {
  const shots = await page.evaluate(() => {
    const { a, draw, command, advance } = __game
    const shots = {}
    const shot = (n) => {
      draw()
      const thumb = document.createElement('canvas')
      thumb.width = 960
      thumb.height = 540
      thumb.getContext('2d').drawImage(document.querySelector('canvas'), 0, 0, 960, 540)
      shots[n] = thumb.toDataURL('image/jpeg', 0.93).split(',')[1]
    }
    shot('cover')
    command('ok')
    command('ok')
    a.story.elapsed = 0.6
    shot('intro1')
    command('ok')
    a.story.elapsed = 0.6
    shot('intro2')
    command('back')
    const g = a.run,
      p = g.players[0]
    shot('enter')
    command('map')
    shot('first-map')
    command('ok')
    assertScene('story')
    command('back')
    assertScene('map')
    command('back')
    assertScene('game')
    function assertScene(want) {
      if (a.page !== want) throw Error(a.page + ' instead of ' + want)
    }
    g.intro = 0
    g.enemies[0].x = p.x + 72
    g.enemies[0].y = p.y
    g.tick(1 / 60, [{ grab: true }])
    for (let i = 0; i < 19; i++) g.tick(1 / 60)
    shot('lift')
    for (let i = 0; i < 23; i++) g.tick(1 / 60)
    shot('throw')
    g.enter(0)
    g.go = true
    g.cam = 429
    p.x = 859
    g.enemies = []
    g.intro = 0
    shot('street')
    g.enter(1)
    g.enemies = []
    g.cam = 1800
    p.x = 2070
    p.minX = 1838
    p.maxX = 2722
    g.wave = 2
    g.spawn()
    g.shout = g.intro = 0
    for (let i = 0; i < 50; i++) g.tick(1 / 60, [{ x: 1, attack: true }])
    shot('chest')
    for (const n of [3, 4, 6, 7]) {
      g.enter(n)
      for (let j = 0; j < 61; j++) g.tick(1 / 60)
      shot('cast' + n)
    }
    g.enter(8)
    command('map')
    shot('map')
    command('back')
    g.warn(g.enemies[0], p, 'rush')
    g.intro = 0
    shot('warning')
    g.phase = 'won'
    advance()
    command('back')
    a.ball.t = 1.97
    shot('last')
    command('ok')
    for (let i = 0; i < 31; i++) advance()
    shot('home')
    for (let i = 0; i < 60; i++) advance()
    shot('end')
    return shots
  })
  for (const [k, v] of Object.entries(shots))
    await fs.writeFile('output/view-' + k + '.jpg', Buffer.from(v, 'base64'))
  assert.equal(errors.length, 0)
  console.log('Captured', Object.keys(shots).join(', '))
} finally {
  await browser.close()
}
