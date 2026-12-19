import { strict as assert } from 'node:assert'
import { pathToFileURL } from 'node:url'
import { launch, skipStory } from './capture.mjs'

const { browser, url } = await launch()
const target = process.argv[2] ? pathToFileURL(process.argv[2]).href : url
const errors = []
const ready = (page) => page.waitForFunction(() => window.__game?.a.hot.length)
const open = async (page) => {
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(target)
  await ready(page)
}
try {
  const page = await browser.newPage()
  await page.addInitScript(() => {
    localStorage.setItem(
      'ghost-slugger-v1',
      JSON.stringify({
        high: 37300,
        progress: -1,
        level: 17,
        fx: 'NaN',
        music: 0,
        wins: 'five',
        help: false,
      })
    )
    window.testPads = [[]]
    Object.defineProperty(navigator, 'getGamepads', {
      value: () =>
        testPads.map((keys) => ({
          axes: [0, 0],
          buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: keys.includes(i) })),
        })),
    })
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        window.testAudio = this
      }
    }
  })
  await open(page)
  const d = await page.evaluate(() => __game.a.data)
  assert.deepEqual(
    [d.high, d.progress, d.level, d.fx, d.music, d.wins, d.help],
    [37300, 0, 1, 7, 0, 0, false]
  )
  const pads = (values) =>
    page.evaluate((v) => {
      window.testPads = v
    }, values)
  const key = (k) => page.keyboard.press(k)
  const duo = async () => {
    await key('ArrowDown')
    await key('Enter')
    await key('Enter')
    await skipStory(page)
    await page.waitForFunction(() => __game.a.page === 'game')
  }
  await duo()
  await page.keyboard.down('KeyA')
  await pads([[15]])
  await page.waitForFunction(() => __game.a.run.players[1].x > 370, null, { timeout: 1500 })
  assert.ok(await page.evaluate(() => __game.a.run.players[0].x < 200))
  await page.keyboard.up('KeyA')
  await pads([])
  await page.waitForTimeout(100)
  const pos = () => page.evaluate(() => __game.a.run.players.map((p) => p.x))
  const atStop = await pos()
  await page.waitForTimeout(100)
  assert.deepEqual(await pos(), atStop)
  await pads([[15], [14]])
  await page.waitForFunction(
    ([x, y]) => {
      const [one, two] = __game.a.run.players
      return one.x > x + 20 && two.x < y - 20
    },
    atStop,
    { timeout: 1500 }
  )
  await pads([[], []])
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.waitForFunction(() => __game.a.page === 'pause' && testAudio.state === 'suspended')
  const paused = await page.evaluate(() => __game.a.run.time)
  await pads([[9], []])
  await page.waitForTimeout(100)
  assert.equal(await page.evaluate(() => __game.a.run.time), paused)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await page.waitForFunction(() => testAudio.state === 'running')
  assert.equal(await page.evaluate(() => __game.a.page), 'pause')
  await pads([[], []])
  await page.waitForTimeout(100)
  await key('Escape')
  assert.equal(await page.evaluate(() => __game.a.page), 'game')

  // End the encounter before each fork. Use actual keyboard events for every
  // transition, including confirm keys also bound to combat actions.
  for (const stage of [0, 3, 6]) {
    const before = await page.evaluate((i) => {
      const { a, advance } = __game,
        g = a.run
      g.enter(i)
      g.phase = 'clear'
      g.clearTime = 1.57
      advance()
      return { owned: g.perks.slice(), cards: g.cards.slice(), rerolls: g.rerolls }
    }, stage)
    const menu = () => page.evaluate(() => [__game.a.page, __game.a.cursor])
    assert.deepEqual(await menu(), ['pick', 0])
    await key('Digit3')
    assert.deepEqual(await menu(), ['route', 0])
    await key('KeyR')
    assert.deepEqual(await menu(), ['route', 0])
    await key('ArrowRight')
    assert.deepEqual(await menu(), ['route', 1])
    await key('Escape')
    assert.deepEqual(await menu(), ['pick', 2])
    assert.deepEqual(
      await page.evaluate(() => {
        const g = __game.a.run
        return { owned: g.perks, cards: g.cards, rerolls: g.rerolls }
      }),
      before
    )
    await key('ArrowLeft')
    await key('Enter')
    assert.deepEqual(await menu(), ['route', 0])
    await key('ArrowRight')
    await key('ArrowLeft')
    const confirm = stage === 0 ? 'KeyJ' : stage === 3 ? 'Space' : 'Enter'
    await page.keyboard.down(confirm)
    await skipStory(page)
    await page.waitForFunction(() => __game.a.run.elapsed > 0.09, null, { timeout: 1500 })
    const after = await page.evaluate(() => {
      const { page, run: g } = __game.a
      return {
        page,
        stage: g.stage,
        owned: g.perks,
        road: g.road,
        quiet: g.players.every((p) => !p.move && !p.attack && !p.slide && !p.roll && !p.z),
      }
    })
    await page.keyboard.up(confirm)
    assert.deepEqual(after, {
      page: 'game',
      stage: stage + 1,
      owned: [...before.owned, before.cards[1]],
      road: null,
      quiet: true,
    })
  }

  // Both players steer and boost their own bike, even when they start in
  // opposite directions on the same frame. Pausing must halt the race clock.
  await page.evaluate(() => {
    const { a, advance } = __game
    a.run.enter(2)
    a.run.phase = 'clear'
    a.run.clearTime = 1.57
    advance()
  })
  await skipStory(page)
  assert.equal(await page.evaluate(() => __game.a.run.derby?.kind), 'chase')
  await pads([
    [12, 2],
    [13, 2],
  ])
  await page.waitForFunction(
    () => {
      const [one, two] = __game.a.run.derby.riders
      return one.y < 350 && two.y > 464 && one.cd > 0 && two.cd > 0
    },
    null,
    { timeout: 1500 }
  )
  await pads([[], []])
  await key('Escape')
  const bikeTime = await page.evaluate(() => __game.a.run.derby.t)
  await page.waitForTimeout(150)
  assert.equal(await page.evaluate(() => __game.a.run.derby.t), bikeTime)
  await key('Escape')
  await key('Enter')
  await page.waitForFunction(() => __game.a.page === 'pick', null, { timeout: 1200 })
  await key('Digit1')
  await skipStory(page)

  // A player unable to time the last swing still reaches the ending without a key.
  const ending = await page.evaluate(() => {
    const { a, advance } = __game
    const g = a.run
    g.enter(8)
    g.phase = 'clear'
    g.clearTime = 1.57
    advance()
    return { page: a.page, event: a.story?.event, panels: a.story?.pages.length }
  })
  assert.deepEqual(ending, { page: 'story', event: 'last', panels: 2 })
  await skipStory(page)
  const assist = await page.evaluate(() => {
    const { a, advance } = __game
    for (let frame = 0; frame < 900 && a.page === 'finale'; frame++) advance()
    return {
      page: a.page,
      event: a.story?.event,
      pitch: a.ball.n,
      assist: a.ball.assist,
      hit: a.ball.hit > 0,
    }
  })
  assert.deepEqual(assist, { page: 'story', event: 'ending', pitch: 3, assist: true, hit: true })
  await skipStory(page)
  assert.equal(await page.evaluate(() => __game.a.page), 'result')

  const mobile = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  })
  await open(mobile)
  await mobile.keyboard.press('Enter')
  await mobile.keyboard.press('Enter')
  await skipStory(mobile)
  await mobile.waitForFunction(() => __game.a.page === 'game')
  const cdp = await mobile.context().newCDPSession(mobile)
  const point = async (selector, id, offset) => {
    const r = await mobile.locator(selector).boundingBox()
    return { id, x: r.x + r.width * offset, y: r.y + r.height / 2 }
  }
  const move = await point('#pad', 1, 0.87),
    bat = await point('.bat', 2, 0.5)
  const dispatch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  await dispatch('touchStart', [move])
  await dispatch('touchStart', [move, bat])
  await mobile.waitForFunction(
    () => {
      const p = __game.a.run.players[0]
      return p.x > 248 && p.attack && document.querySelector('.bat.on')
    },
    null,
    { timeout: 1600 }
  )
  await dispatch('touchCancel', [])
  await mobile.waitForFunction(() => !document.querySelector('.bat.on') && !__game.a.run.players[0].move)
  assert.deepEqual(errors, [])
  console.log(
    'Input regression checks passed: saves, pads, focus, sound, route menus, co-op bike boost, assisted finale and simultaneous touch.'
  )
} finally {
  await browser.close()
}
