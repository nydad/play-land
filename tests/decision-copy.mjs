// 날짜·가계·지원 안내의 회귀 검사. node tests/decision-copy.mjs [화면을 저장할 폴더]
// 직접 만든 시험 상태를 쓴다. 접수 버튼을 누르기 전에 상태가 바뀌지 않는지도 확인한다.
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { launch, serve } from './browser.mjs'

const shots = process.argv[2]
if (shots) mkdirSync(shots, { recursive: true })
const server = await serve()
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
page.setDefaultTimeout(180000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
try {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => typeof view !== 'undefined' && view === 'start')
  const { money, when } = await page.evaluate(() => {
    const family = () => startFamily({ name: '하람', girl: 1, mom: 0, diff: 1 }, 510007)
    const z = family(), trip = storyOf('d-lasttrip')
    const when = [
      tell(z, trip.text),
      tell(z, trip.pick[2].then),
      tell(z, storyOf('e-proof').text),
      tell(z, storyOf('e-sea-late').text),
    ]
    const money = [9, 0, -4, 13].map((want) => {
      const h = family()
      h.board = Array(7).fill('rest')
      h.salary[0] += want - monthMoney(h, true).net
      const a = forecast(h)
      return [monthMoney(h, true).net, a.net, a.warns.join(' ')]
    })
    return { money, when }
  })
  assert.doesNotMatch(when[0], /내년 수능/)
  assert.match(when[1], /첫 주말.*11월 20일/)
  assert.match(when[2], /11월 20일.*22일.*이틀/)
  assert.match(when[3], /12월 25일.*11월 20일/)
  console.log('○ 고2 1월 약속과 녹음, 11월과 12월 회상')
  // 검수 후보는 세 달 합계, 통합판은 큰돈과 평소의 차이를 문장으로 안내한다.
  // 한 빌드의 적자 사례는 모두 같은 방식이어야 한다. 금액 계산은 양쪽이 같다.
  const total = money[0][2].includes('세 달에 ')
  console.log(total ? '가계 · 세 달 합계형' : '가계 · 월 설명형')
  for (const [i, due] of [9, 0, -4, 13].entries()) {
    const [monthly, net, warning] = money[i]
    assert.equal(monthly, due)
    assert.equal(net, Math.round(due - 38 / 3))
    if (net >= 0) {
      assert.doesNotMatch(warning, /세 달에 .*만 원 줄어요|어버이날과 생일/)
    } else if (total) {
      assert.ok(warning.includes('어버이날과 생일 −38만'), warning)
      assert.ok(warning.includes('세 달에 ' + (38 - 3 * due) + '만 원 줄어요'), warning)
    } else if (due > 0) {
      assert.ok(warning.includes('달마다 ' + due + '만 원 남아도 어버이날과 생일에 38만 원을 쓰면 모자라요.'), warning)
    } else {
      const plain = due ? -due + '만 원 모자라요.' : '남는 돈이 없어요.'
      assert.ok(warning.includes('달마다 ' + plain), warning)
      assert.ok(warning.includes('어버이날과 생일 38만 원까지'), warning)
      assert.ok(warning.includes('한 달에 ' + -net + '만 원씩 모자라는 셈이에요.'), warning)
    }
    console.log('○ 평소', due, '월평균', net, warning)
  }
  await page.evaluate(() => {
    const h = startFamily({ name: '하람', girl: 1, mom: 0 }, 14)
    fastForward(h, turnOf('고3-9'))
    h.papers = []
    h.flags.forgone = null
    delete h.flags.finalists
    window['원서 시험 집'] = h
    const winter = fastForward(structuredClone(h), turnOf('고3-1'), autoPolicy('balance'))
    if (!winter.sat) throw Error('정시 시험 집에 수능 성적표가 없다')
    window['정시 시험 집'] = winter
  })
  for (const [width, height] of [[1280, 800], [390, 664], [360, 560]]) {
    await page.setViewportSize({ width, height })
    for (const sample of ['면접과 논술', '서류와 논술', '면접만', '면접 탈락', '접수 뒤', '정시']) {
      const value = await page.evaluate((sample) => {
        const pick = (f) => colleges.find(f).id
        const meet = pick(hasInterview), essay = pick((c) => c.kind === '논술')
        const paper = pick((c) => c.kind === '종합' && !hasInterview(c))
        const reg = sample === '정시'
        s = structuredClone(window[reg ? '정시 시험 집' : '원서 시험 집'])
        s.offers = []
        s.junior = null
        s.juniorBid = null
        s.registered = null
        s.picks = sample === '서류와 논술' ? [paper, essay] : sample === '면접만' ? [meet] : [meet, essay]
        if (reg) {
          s.regular = ['가', '나', '다'].map((g) => pick((c) => c.group === g))
          s.flags.forgone = null
          delete s.flags.finalists
        }
        if (sample === '면접 탈락') s.flags.finalists = []
        if (sample === '접수 뒤') s.flags.practiceTurn = s.turn
        s.week = 2
        s.queue = [{ kind: reg ? 'regular' : 'apply', week: 2, step: 'send', mine: true }]
        const before = [s.현금, ...s.picks, ...s.regular]
        view = 'game'
        render()
        const root = document.getElementById('book')
        const line = [...root.querySelectorAll('.ad-small')].find((n) => /겹치면|바꿀 수 없고|접수가 모두/.test(n.textContent))
        return {
          before, after: [s.현금, ...s.picks, ...s.regular],
          text: line?.textContent,
          over: document.documentElement.scrollWidth - innerWidth,
        }
      }, sample)
      const tag = width + ' ' + sample
      assert.deepEqual(value.before, value.after, tag)
      assert.ok(value.over <= 1, tag)
      assert.ok(value.text, tag)
      // 휴대폰에서는 가족의 대사와 접수 단추가 서로 다른 장에 있다.
      // 화면을 나누기 전의 숨은 글을 읽고 통과시키지 않는다.
      if (sample === '면접과 논술' || sample === '정시') {
        const line = page.locator('#book .ad-small').filter({ hasText: value.text }).first()
        await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))))
        const next = page.getByRole('button', { name: '다음', exact: true })
        for (let i = 0; i < 3 && !(await line.isVisible()) && (await next.isVisible()); i++) await next.click()
        await line.waitFor({ state: 'visible', timeout: 15000 })
        const visible = await line.evaluate((n) => {
          const b = n.getBoundingClientRect()
          return b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1 &&
            n.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2))
        })
        if (shots) await page.screenshot({ path: join(shots, tag + '.png') })
        assert.ok(visible, tag + ' 안내 가림')
      }
      console.log(tag, value.text, '가로 넘침', value.over)
      if (sample === '면접과 논술') {
        assert.match(value.text, /면접과 논술이 겹치면/)
      } else assert.doesNotMatch(value.text, /겹치면/)
    }
  }
  assert.deepEqual(errors, [])
  console.log('○ 날짜 1묶음, 가계 4개, 원서 18개 확인')
} finally {
  await browser.close()
  server.close()
}
