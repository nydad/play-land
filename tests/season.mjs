// 계절 화면. 새 집의 첫 계절이 폴드 가로와 휴대폰에서 고장 없이 열리고, 다섯 장이 한눈에 들어오고, 끝까지 정할 수 있는지 본다.
//   node tests/season.mjs
import { launch, serve, watch } from './browser.mjs'
const site = await serve(),
  browser = await launch()
let bad = 0
for (const [kind, round] of [['폴드가로태블릿', 1], ['폴드가로태블릿', 2], ['휴대폰', 1], ['휴대폰', 2], ['작은휴대폰', 1]]) {
  const w = await watch(browser, kind, { kind }),
    { page } = w,
    name = `${kind} ${round}회차`,
    press = async (q) => (await page.locator(q).first().click(), await page.waitForTimeout(700))
  const check = (ok, what) => ok || (bad++, console.log(`✕ ${name}: ${what}`))
  w.at(name)
  try {
    await page.goto(site.url)
    await page.waitForTimeout(700)
    await page.evaluate((round) => {
      s = startFamily({ name: '민준' }, 3)
      s.round = round
      s.flags.vowed = []
      while (current(s)?.kind !== 'season') current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
      view = 'game'
      render()
    }, round)
    await page.waitForTimeout(900)
    await w.inspect()
    const seen = () => page.evaluate(() => {
      const floor = document.querySelector('#under .sn-acts')?.offsetWidth ? document.querySelector('#under').getBoundingClientRect().top : innerHeight
      return { view, broke: !!document.querySelector('[class*="oops"]'), cards: [...document.querySelectorAll('[data-sn="dir"]')].map((n) => n.getBoundingClientRect()).filter((r) => r.width && r.top >= 0 && r.bottom <= floor + 1 && r.right <= innerWidth).length, free: /크게 잃는 건/.test(document.body.innerText) }
    })
    const phone = /휴대폰/.test(kind)
    // 2회차 집은 카드가 이미 붙어 있어서 한 번 눌러 정한다.
    if (round > 1) {
      check(await page.locator('.sn-main:visible').first().isEnabled(), '2회차인데 바로 정할 수 없다')
      if (phone) check((await page.locator('.sm-pick').count()) === 2, '확인 화면에 고른 카드 두 장이 없다')
    } else {
      const at = await seen()
      check(at.view === 'season', `계절 화면이 아니라 ${at.view}`)
      check(at.cards === 5, `다섯 장 가운데 ${at.cards}장만 한눈에 보인다`)
      check(!at.free, '잃는 것이 없다고 적은 카드가 있다')
      await press('[data-sn="dir"][data-key="balance"]')
      if (phone) await press('#under .sn-main')
      await press('[data-sn="role"][data-key="near"]')
      if (phone) await press('#under .sn-main')
      await w.inspect()
    }
    await press('.sn-main:visible')
    check(await page.evaluate(() => s.seasonAt === s.turn), '정했는데 계절이 시작되지 않는다')
  } catch (error) {
    check(false, String(error).split('\n')[0])
  }
  // 두 번째 계절부터는 고민 하나가 첫 화면이다. 고르고 시작하는 두 번으로 끝나고, ‘지난번처럼’은 한 번이다.
  for (const way of round > 1 ? [] : ['고민', '지난번']) {
    w.at(`${name} ${way}`)
    try {
      await page.goto(site.url)
      await page.waitForTimeout(600)
      await page.evaluate(() => {
        s = startFamily({ name: '민준' }, 11)
        s.flags.vowed = []
        while (!(current(s)?.kind === 'season' && s.turn >= 27)) current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
        view = 'game'
        render()
      })
      await page.waitForTimeout(800)
      await w.inspect()
      const seen = await page.evaluate(() => {
        const floor = innerWidth <= 810 ? document.querySelector('#under').getBoundingClientRect().top : innerHeight
        return [...document.querySelectorAll('.sf-pick')].map((n) => n.getBoundingClientRect().bottom <= floor + 1)
      })
      check(seen.length >= 2 && seen.length <= 3, `고민의 보기가 ${seen.length}개다`)
      if (kind !== '작은휴대폰') check(seen.every(Boolean), '단추에 가린 보기가 있다')
      if (way === '지난번') await press('[data-sn="same"]:visible')
      else {
        await press('.sf-pick')
        await w.inspect()
        await press('.sn-main:visible')
      }
      check(await page.evaluate(() => s.seasonAt === s.turn), `${way}: 계절이 시작되지 않는다`)
    } catch (error) {
      check(false, String(error).split('\n')[0])
    }
  }
  if (w.faults.size) (bad++, w.faults.print())
  await page.close()
}
await browser.close()
console.log(bad ? `틀린 것 ${bad}가지` : '○ 계절 화면')
process.exit(bad ? 1 : 0)
