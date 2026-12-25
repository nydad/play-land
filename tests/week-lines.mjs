// 주차를 묶을 때 앞줄이 화면에서 사라지거나 지난 장면이 남아 있어도 주차와 글이 보이는지 본다.
// node tests/week-lines.mjs         빌드한 결과는 node tests/week-lines.mjs --built
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { launch, serve } from './browser.mjs'

const browser = await launch()
const server = await serve(process.argv.includes('--built') ? resolve('dist') : undefined)
let failures = 0
try {
  for (const width of [390, 810, 811, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 664 },
      isMobile: width <= 810,
      hasTouch: width <= 810,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(90000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(server.url, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => typeof view !== 'undefined' && view === 'start')
    const results = await page.evaluate(() => {
      s = startFamily({ name: '하람', girl: 1, mom: 1 }, 20260302)
      s.board = planBoard(s, 'balance')
      view = 'game'
      flow.tap = true
      flowView()
      flowClear()
      const a = { text: '지난달 소식', week: '4월 넷째 주', with: false },
        b = { text: '새달 소식', week: '5월 첫째 주', with: true },
        c = { text: '두 번째 소식', week: '5월 둘째 주', with: true }
      const check = (name, lines, narrate = false) => {
        try {
          flow.lines = lines
          showWhy(narrate ? { why: '지난번에 고른 일을 기억한다.' } : null)
          drawLines()
          const labels = Array.from(document.querySelectorAll('#caption .fl-when'), (n) => n.textContent)
          return [name, labels, document.querySelectorAll('#caption .fl-lines li').length]
        } catch (e) {
          return [name, String(e)]
        }
      }
      return [
        check('내레이션', [a, b], true),
        check('자동 진행의 지난 줄', [a, { ...b, with: false }, c]),
        check('지난 줄을 치운 뒤', [b]),
        check('이어서 두 줄', [b, c]),
        check('같은 주', [a, { ...a, with: true }]),
        check('두 주', [a, b]),
        check('빈 주', []),
      ]
    })
    const april = '4월 넷째 주',
      may = '5월 첫째 주',
      later = '5월 둘째 주'
    const want = [
      width <= 810 ? [[], 1] : [[april, may], 2],
      [[may, later], 3],
      [[], 1],
      [[may, later], 2],
      [[], 2],
      [[april, may], 2],
      [[], 0],
    ]
    for (const [i, [name, ...got]] of results.entries()) {
      if (JSON.stringify(got) !== JSON.stringify(want[i])) {
        failures++
        console.error(width, name, JSON.stringify(got), '기대', JSON.stringify(want[i]))
      }
    }
    assert.deepEqual(errors, [])
    console.log(width, '화면에서', results.length, '가지 주차 표시 확인')
    await page.close()
  }
} finally {
  server.close()
  await browser.close()
}
assert.equal(failures, 0)
