// 이어하기. 창을 둘 열고, 결과를 읽다가 닫고, 짝에게 맡긴 채 새로고침해도 하던 데서 이어지는지 본다.
//   node tests/keep.mjs
import { clockwork, launch, serve, watch } from './browser.mjs'
import { stop } from './kit.mjs'

const server = await serve(),
  browser = await launch(),
  failed = []
const check = (name, ok, more = '') => {
  console.log(`${ok ? '○' : '✕'} ${name}${ok || !more ? '' : ' · ' + more}`)
  if (!ok) failed.push(name)
}
const when = (page) => page.evaluate(() => (s ? s.turn : -1))
// 저장을 고른 달로 만들어 첫 화면을 띄운다.
const settle = (page, turn, more = '') =>
  page.evaluate(
    ([turn, more]) => {
      s = startFamily({ girl: 1, mom: 1, diff: 1, area: 0, name: '하린' }, 77)
      s.turn = turn
      s.week = 0
      s.queue = []
      s.due = []
      new Function(more)()
      view = 'game'
      save()
    },
    [turn, more],
  )
const goOn = (page) =>
  page
    .getByRole('button', { name: /이어하기|이어서/ })
    .first()
    .click()
const until = (page, work, arg) =>
  page.waitForFunction(work, arg, { timeout: 15000 }).then(
    () => true,
    () => false,
  )

try {
  const w = await watch(browser, 'PC'),
    { page, context } = w
  await page.addInitScript(clockwork, 3)
  await page.goto(server.url)

  // 1. 첫 화면만 띄워 둔 창이 나중에 키운 저장을 덮지 않는다.
  await settle(page, 60)
  await page.reload()
  const late = await context.newPage()
  await late.goto(server.url)
  await goOn(late)
  await until(late, () => view !== 'start')
  await late.evaluate(() => {
    s.turn = 88
    save()
  })
  await page.bringToFront()
  await goOn(page)
  await until(page, () => view !== 'start')
  check(
    '먼저 띄운 창에서 이어 해도 나중 창에서 키운 달부터 시작한다',
    (await when(page)) === 88,
    `${await when(page)}`,
  )
  await late.close()

  // 2. 결과를 읽다가 창을 닫아도 그 결과부터 다시 읽는다. 받은 것은 한 번만 받는다.
  await settle(page, 52, "s.queue = [{ kind: 'story', id: 'b-blue', week: 0, from: undefined }]")
  await page.reload()
  await goOn(page)
  await until(page, () => view === 'story')
  await page.locator('.fl-pick').first().click()
  await until(page, () => s.unread)
  const before = await page.evaluate(() => ({ then: s.unread?.then, cash: s.현금, trust: s.신뢰 }))
  await page.reload()
  await goOn(page)
  await page.waitForTimeout(600)
  const after = await page.evaluate(() => ({
    then: s.unread?.then,
    cash: s.현금,
    trust: s.신뢰,
    text: document.body.innerText,
  }))
  check(
    '결과를 읽다가 새로고침해도 그 결과가 다시 나온다',
    !!before.then &&
      before.then === after.then &&
      after.text.replace(/\s/g, '').includes(before.then.slice(0, 12).replace(/\s/g, '')),
  )
  check('다시 읽는다고 두 번 받지 않는다', before.cash === after.cash && before.trust === after.trust)
  // 글이 나오는 중에 누르면 글부터 다 나오고, 크게 달라진 날은 막대를 한 번 더 본다. 많아야 네 번이다.
  for (let n = 0; n < 4 && (await page.evaluate(() => !!s.unread)); n++) {
    await page.waitForTimeout(500)
    await page.locator('.fl-next').click({ timeout: 2000 }).catch(() => {})
  }
  check('다 읽으면 지운다', await until(page, () => !s.unread))

  // 3. 짝에게 맡긴 채 새로고침해도 짝이 본다. 내가 보겠다고 한 일은 나에게 온다.
  const lent = await page.evaluate(() =>
    Object.keys(handedBook).find((id) => handedBook[id].pick != null && storyOf(id)?.pick && !storyOf(id).if),
  )
  await page.evaluate(() => put(handKey, true))
  await settle(page, 52, `s.queue = [{ kind: 'story', id: '${lent}', week: 0 }]`)
  await page.reload()
  await goOn(page)
  check('맡긴 채 이어 하면 짝이 본다', await until(page, () => document.querySelector('.fl-pass')), lent)
  await page.getByRole('button', { name: '내가 정하기' }).click()
  check('내가 정하기를 누르면 바로 열린다', await until(page, () => view === 'story'))
  await page.reload()
  await goOn(page)
  check(
    '내가 정하겠다고 한 일은 새로고침해도 저절로 지나가지 않는다',
    await until(page, () => view === 'story'),
  )
  // 4. 한 주에 줄이 둘일 때 첫 줄만 읽고 닫아도 둘째 줄부터 다시 나온다.
  await page.evaluate(() => put(handKey, false))
  await settle(page, 52, 's.week = 1; put("kipsi-tap", true)')
  await page.reload()
  await page.evaluate(() => {
    const real = weekTick
    weekTick = (z) => {
      const beat = real(z)
      beat.lines = [{ text: '첫째 줄이다.', place: 'living' }, { text: '둘째 줄이다.', place: 'living' }]
      return beat
    }
  })
  await goOn(page)
  const reads = (text) => until(page, (text) => document.querySelector('.fl-lines .now')?.innerText.replace(/\s/g, '').includes(text.replace(/\s/g, '')), text)
  check('첫째 줄이 나온다', await reads('첫째 줄이다.'))
  // 같은 주의 줄은 한 장면이다. 누르지 않아도 첫 줄 밑에 둘째 줄이 이어 나오고, 다음 주로는 저절로 넘어가지 않는다.
  check('둘째 줄이 이어 나온다', await reads('둘째 줄이다.'))
  check('앞줄도 그대로 있다', await page.evaluate(() => document.querySelectorAll('.fl-lines li').length === 2))
  await page.reload()
  await goOn(page)
  check('읽다가 새로고침해도 그 줄이 다시 나온다', await reads('둘째 줄이다.'))
  check('오류가 없다', !w.faults.size)
  w.faults.print()
} finally {
  await browser.close()
  server.close()
}
if (failed.length) stop(`이어하기: ${failed.length}가지가 틀렸다`)
console.log('이어하기: 모두 맞다')
