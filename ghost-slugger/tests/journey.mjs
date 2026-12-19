import { launch } from './capture.mjs'
import { strict as assert } from 'node:assert'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const { browser, page, errors, key, snap, url } = await launch()
try {
  // With an HTTP test host, fulfill only the document from the offline build.
  // Any external script, image, or font still fails the offline assertion.
  const local = /^https?:/.test(url) && !process.argv[2]
  if (local)
    await page.route(url, (route) =>
      route.fulfill({
        path: path.resolve('release/GhostSlugger.html'),
        contentType: 'text/html; charset=utf-8',
      })
    )
  const externals = []
  page.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !(local && r.url() === url && r.isNavigationRequest()))
      externals.push(r.url())
  })
  await page.context().setOffline(true)
  await page.goto(process.argv[2] ? pathToFileURL(path.resolve(process.argv[2])).href : url)
  await page.waitForFunction(() => window.__game && __game.a.hot.length)
  const state = () => page.evaluate(() => __game.a.page)
  await key('Enter')
  await key('Enter')
  await key('Escape')
  await key('KeyG')
  assert.equal(await state(), 'map')
  const t = await page.evaluate(() => __game.a.run.time)
  await key('ArrowRight')
  assert.equal(await page.evaluate(() => __game.a.cursor), 0)
  await key('Enter')
  await key('KeyJ')
  await key('ArrowLeft')
  assert.equal(await page.evaluate(() => __game.a.story.index), 0)
  await key('Escape')
  assert.equal(await page.evaluate(() => __game.a.run.time), t)
  await key('KeyG')
  assert.equal(await state(), 'game')
  await key('Escape')
  await key('ArrowDown')
  await key('KeyG')
  assert.equal(await state(), 'map')
  await key('Escape')
  assert.equal(await page.evaluate(() => __game.a.cursor), 1)
  await key('Escape')
  await page.evaluate(() => {
    const { a, advance } = __game
    const g = a.run
    g.enter(8)
    g.cleared = 9
    g.phase = 'won'
    advance()
  })
  await key('Escape')
  assert.equal(await state(), 'finale')
  await page.evaluate(() => {
    while (__game.a.page === 'finale') __game.advance()
  })
  const normal = await page.evaluate(() => __game.a.story.pages.map((p) => p.scene))
  assert.deepEqual(normal, [7, 8, 9, 10, 0])
  await key('Escape')
  assert.equal(await state(), 'result')
  await page.reload()
  await page.waitForFunction(() => window.__game && __game.a.hot.length)
  assert.equal(await page.evaluate(() => __game.a.data.endings), 1)
  await key('ArrowUp')
  await key('Enter')
  await key('KeyG')
  assert.equal(await state(), 'map')
  await snap('archive')
  const replay = await page.evaluate(() => {
    const { a, draw, command } = __game
    const out = []
    for (let i = 0; i < 9; i++) {
      a.cursor = i
      for (let n = 0; n < ([1, 4, 7].includes(i) ? 2 : 1); n++) {
        if (n) command('swap')
        draw()
        command('ok')
        const frames = a.story.pages.map((p) => p.scene)
        out.push([i, frames])
        for (let j = 0; j < frames.length; j++) {
          a.story.elapsed = 1
          draw()
          command('ok')
        }
        if (a.page !== 'map' || a.cursor !== i) throw Error('Replay returned to the wrong stage')
        if (n) command('swap')
      }
    }
    return out
  })
  assert.equal(replay.length, 12)
  assert.ok(replay.at(-1)[1].includes(9))
  assert.equal(replay.at(-1)[1].includes(11), false)
  assert.ok(replay.some((r) => r[1].includes('harbor')))
  assert.equal(await page.evaluate(() => __game.a.data.wins), 1)
  // Once the other ending is also unlocked the archive must select the two
  // versions separately, without a second result screen or a second win.
  const alternate = await page.evaluate(() => {
    const { a, command, draw } = __game
    a.data.endings = 3
    a.cursor = 8
    const outcome = () => {
      command('ok')
      const scenes = a.story.pages.map((f) => f.scene)
      a.story.index = a.story.pages.length - 1
      a.story.elapsed = 0.6
      draw()
      command('back')
      return scenes
    }
    const full = outcome()
    command('reroll')
    const empty = outcome()
    return { full, empty, wins: a.data.wins }
  })
  assert.equal(alternate.wins, 1)
  assert.ok(alternate.full.includes(11) && !alternate.full.includes(9))
  assert.ok(alternate.empty.includes(9) && !alternate.empty.includes(11))
  await key('Escape')
  await key('Escape')
  assert.equal(await state(), 'title')
  assert.deepEqual(errors, [])
  assert.deepEqual(externals, [])
  console.log('Offline campaign map, pause/resume, 12 route replays and normal ending save passed.')
} finally {
  await browser.close()
}
