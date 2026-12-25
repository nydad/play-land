// 왕복 화면을 실제 입력으로 조작한다. 도착할 때까지 스페이스를 누르고 있던 경우도 손을 떼면 끝나야 한다.
// node tests/route.mjs [--only keyboard|mouse|touch] [--shots 폴더]
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { launch, serve } from './browser.mjs'
const value = (key) => process.argv.includes(key) && process.argv[process.argv.indexOf(key) + 1]
const output = value('--shots')
if (output) mkdirSync(output, { recursive: true })
const server = await serve()
const browser = await launch()
let issues = 0
function check(name, ok, note = '') {
  console.log((ok ? '○ ' : '✕ ') + name + (ok ? '' : ' ' + note))
  if (!ok) issues++
}
try {
  for (const mode of ['keyboard', 'mouse', 'touch']) {
    if (value('--only') && value('--only') !== mode) continue
    const touch = mode === 'touch',
      viewport = touch ? { width: 390, height: 664 } : { width: 1280, height: 800 }
    const ctx = await browser.newContext({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    page.setDefaultTimeout(180000)
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    const photo = async (key) => {
      if (output) await page.screenshot({ path: join(output, mode + '-' + key + '.png') })
    }
    try {
      await page.goto(server.url, { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(() => typeof view !== 'undefined' && view === 'start')
      await page.evaluate(() => {
        s = startFamily({ name: '지우', mom: 0, girl: 1, diff: 1 }, 510007)
        s.turn = 93
        s.week = 2
        s.queue = [{ kind: 'route', week: 2, mine: true }]
        view = 'game'
        render()
      })
      const start = page.getByRole('button', { name: '출발한다' })
      if (touch) await start.tap()
      else await start.click()
      const pedal = page.locator('.mini-pedal')
      await pedal.waitFor()
      if (mode === 'keyboard') {
        await page.keyboard.down('Space')
        check(mode + ' 스페이스로 출발', await pedal.evaluate((n) => n.classList.contains('down')))
        await page.evaluate(() => window.dispatchEvent(new Event('blur')))
        check(mode + ' 다른 창으로 이동하면 가속 중단', await pedal.evaluate((n) => !n.classList.contains('down')))
        await page.keyboard.up('Space')
        await page.keyboard.down('Space')
        await page.evaluate(() => modal('수첩', ''))
        await page.keyboard.up('Space')
        await page.evaluate(() => setClose())
        check(mode + ' 수첩을 읽다가 손을 뗀 경우', await pedal.evaluate((n) => !n.classList.contains('down')))
        await page.keyboard.down('Space')
      }
      const finger = touch ? await ctx.newCDPSession(page) : null
      if (mode !== 'keyboard') {
        await pedal.scrollIntoViewIfNeeded()
        const box = await pedal.boundingBox(),
          x = box.x + box.width / 2,
          y = box.y + box.height / 2
        if (touch) await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
        else {
          await page.mouse.move(x, y)
          await page.mouse.down()
        }
      }
      await page.waitForFunction(() => document.querySelector('.mini-pedal.down')?.innerText.includes('다 왔어요'))
      await photo('arrival')
      if (touch) await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      else if (mode === 'keyboard') await page.keyboard.up('Space')
      else await page.mouse.up()
      const stop = page.getByRole('button', { name: '시동을 끈다' })
      const ready = await stop.waitFor({ timeout: 10000 }).then(
        () => true,
        () => false,
      )
      check(
        mode + ' 도착해 손을 떼면 시동을 끌 수 있음',
        ready,
        await page
          .locator('#paper')
          .innerText()
          .then((t) => t.slice(-60)),
      )
      await photo('released')
      if (ready) {
        check(mode + ' 시동 끄기 단추 한 개', (await stop.count()) === 1)
        if (touch) await stop.tap()
        else await stop.click()
        await page.waitForFunction(() => current(s)?.kind !== 'route')
        check(mode + ' 결과 화면 진입', await page.evaluate(() => view !== 'race'))
      }
      check(mode + ' 화면 오류 없음', !errors.length, errors.join(' | '))
    } catch (e) {
      check(mode + ' 조작 확인 실패', false, e.message + ' ' + errors.join(' | '))
      await photo('failure')
    } finally {
      await ctx.close()
    }
  }
} finally {
  await browser.close()
  server.close()
}
if (issues) process.exitCode = 1
