import { launch, activate, setupGrab, verifyGrab } from './capture.mjs'
import assert from 'node:assert/strict'
const { browser, url } = await launch()
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.waitForFunction(() => window.__game?.a.hot.length)
  const tap = (i, cmd = 'ok') => activate(page, i, cmd, true)
  await tap(0)
  await tap(2)
  await tap(null, 'skip')
  assert.equal(await page.evaluate(() => __game.a.page), 'game')
  const button = page.locator('.jump')
  await button.tap()
  await page.waitForTimeout(160)
  assert.ok(await page.evaluate(() => __game.a.run.players[0].z > 0))
  if (!process.env.QA_NO_CAPTURE) await page.screenshot({ path: 'output/touch.png' })
  await tap(null, 'pause')
  assert.equal(await page.evaluate(() => __game.a.page), 'pause')
  await tap(null, 'bag')
  assert.equal(await page.evaluate(() => __game.a.page), 'bag')
  await tap(null, 'back')
  await tap(0)
  await setupGrab(page)
  await page.locator('.grab').tap()
  await verifyGrab(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => {
    const p = __game.a.run.players[0]
    return !p.z && !p.stun && !p.grab
  })
  await page.locator('.dodge').tap()
  await page.waitForTimeout(70)
  assert.ok(await page.evaluate(() => __game.a.run.players[0].roll > 0))
  // Enter the bike round through the normal boss-clear transition. A short
  // touch must trigger a boost even if no touch is held by the next RAF.
  await page.setViewportSize({ width: 844, height: 390 })
  const controls = async (stick, labels) => {
    assert.equal(await page.locator('#pad').isVisible(), stick)
    assert.deepEqual(await page.locator('#touch button:visible').allTextContents(), labels)
  }
  const enterBonus = async (stage) => {
    await page.evaluate((stage) => {
      const { a, advance } = __game
      a.run.enter(stage)
      a.run.phase = 'clear'
      a.run.clearTime = 1.57
      advance()
    }, stage)
    await tap(null, 'skip')
    assert.equal(await page.evaluate(() => __game.a.run.phase), 'bonus')
  }
  const leaveBonus = async () => {
    await tap(null, 'skip')
    await page.waitForFunction(() => __game.a.page === 'pick', null, { timeout: 1200 })
    await controls(false, [])
    await tap(0)
    await tap(null, 'skip')
    await controls(true, ['타격', '점프', '회피', '잡기', '백호'])
    assert.equal(await page.evaluate(() => __game.a.run.phase), 'fight')
  }
  await enterBonus(2)
  assert.equal(await page.evaluate(() => __game.a.run.derby.kind), 'chase')
  await controls(true, ['부스터'])
  const canvas = await page.locator('canvas').boundingBox()
  for (const selector of ['#pad', '.bat']) {
    const r = await page.locator(selector).boundingBox()
    assert.ok(r.y + r.height <= canvas.y + (canvas.height * 507) / 540, 'Bike control overlaps the footer')
  }
  await page.locator('.bat').tap()
  await page.waitForFunction(() => __game.a.run.derby.riders[0].cd > 0, null, { timeout: 1200 })
  if (!process.env.QA_NO_CAPTURE) await page.screenshot({ path: 'output/touch-bike.png' })
  await tap(null, 'pause')
  assert.equal(await page.evaluate(() => __game.a.page), 'pause')
  await controls(false, [])
  await tap(0)
  await controls(true, ['부스터'])
  await leaveBonus()
  await enterBonus(5)
  await controls(false, ['타격'])
  await page.locator('.bat').tap()
  await page.waitForFunction(() => __game.a.run.derby.swing > 0, null, { timeout: 1200 })
  if (!process.env.QA_NO_CAPTURE) await page.screenshot({ path: 'output/touch-derby.png' })
  await leaveBonus()
  assert.deepEqual(errors, [])
  const pad = await browser.newPage()
  pad.on('pageerror', (e) => errors.push(e.message))
  await pad.addInitScript(() => {
    window.buttons = new Set()
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => [
        { axes: [0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: window.buttons.has(i) })) },
      ],
    })
  })
  await pad.goto(url)
  await pad.waitForFunction(() => window.__game?.a.hot.length)
  const press = async (id) => {
    await pad.evaluate((n) => window.buttons.add(n), id)
    await pad.waitForTimeout(100)
    await pad.evaluate((n) => window.buttons.delete(n), id)
    await pad.waitForTimeout(100)
  }
  await press(0)
  await press(0)
  assert.equal(await pad.evaluate(() => __game.a.page), 'story')
  await press(1)
  assert.equal(await pad.evaluate(() => __game.a.page), 'game')
  await press(0)
  assert.ok(await pad.evaluate(() => __game.a.run.players[0].z > 0))
  await setupGrab(pad)
  await press(5)
  await verifyGrab(pad)
  await press(9)
  assert.equal(await pad.evaluate(() => __game.a.page), 'pause')
  await pad.evaluate(() => {
    __game.a.run.perks = [0, 15, 8, 4, 6, 11, 2, 3, 12]
  })
  await press(3)
  assert.equal(await pad.evaluate(() => __game.a.page), 'bag')
  if (!process.env.QA_NO_CAPTURE) await pad.screenshot({ path: 'output/charms.png' })
  assert.deepEqual(errors, [])
  console.log('Touch and simulated standard pad passed, including grabs, throws and bike boost')
} finally {
  await browser.close()
}
