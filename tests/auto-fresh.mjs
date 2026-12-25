// 과거 집의 자동 설정 복원과 이번 집을 위해 직접 켠 자동을 구분한다.
// node tests/auto-fresh.mjs [--built]
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { launch, serve } from './browser.mjs'

const browser = await launch()
const server = await serve(process.argv.includes('--built') ? resolve('dist') : undefined)
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(150000)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.addInitScript(() => {
    localStorage.setItem('kipsi-auto', JSON.stringify({ on: true, mode: 'big', way: 'balance', from: null }))
  })
  await page.goto(server.url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => typeof autoFresh === 'function' && view === 'start' && auto.on)
  const restored = await page.evaluate(() => {
    const snap = () => [auto.on, read(autoKey).on, auto.chosen, auto.mode, !!auto.timer]
    const before = snap()
    autoFresh({ end: null })
    const playing = snap()
    autoFresh({ end: { title: '졸업' } })
    const finished = snap()
    autoSheet()
    return { before, playing, finished }
  })
  // 같은 페이지에서 새 가족을 위해 다시 켰을 때만 첫날 뒤에도 켜져 있어야 한다.
  await page.getByRole('button', { name: /자동으로 켜 두기|이대로 바꾸기/ }).last().click()
  await page.waitForFunction(() => auto.on && auto.chosen && !document.querySelector('dialog[open]'))
  const manual = await page.evaluate(() => {
    const snap = () => [auto.on, read(autoKey).on, auto.chosen, auto.mode, !!auto.timer]
    const before = snap()
    autoFresh({ end: { title: '졸업' } })
    const first = snap()
    autoFresh({ end: { title: '또 졸업' } })
    const second = snap()
    return { before, first, second }
  })
  console.log(JSON.stringify({ restored, manual, errors }))
  const on = [true, true, false, 'big', true]
  const off = [false, false, false, 'big', false]
  assert.deepEqual(restored, { before: on, playing: on, finished: off })
  assert.deepEqual(manual, { before: [true, true, true, 'big', true], first: on, second: off })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
}
