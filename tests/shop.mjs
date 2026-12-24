// 앱의 광고와 결제를 가짜 휴대폰에서 본다. 광고가 올 때와 안 올 때, 결제 성공과 취소, 인터넷이 없을 때, 산 것 되찾기, 파는 방식 바꾸기.
//   node tests/shop.mjs [--only 광고|결제|화면] [--shots 폴더]     npm install 을 먼저 한다
import { codeOf } from '../build/web.mjs'
import { calls, check, done, phone } from './phone.mjs'

const only = process.argv[process.argv.indexOf('--only') + 1],
  runs = (part) => !process.argv.includes('--only') || only === part
const sizes = [
  ['390x664', { width: 390, height: 664 }],
  ['360x560', { width: 360, height: 560 }],
  ['390x844', { width: 390, height: 844 }],
  ['1280x800', { width: 1280, height: 800 }],
]
const slow = (page, ms = 250) => page.waitForTimeout(ms)
// 평온한 집을 하나 놓고 그 학년의 2월, 학년 끝 화면 바로 앞까지 데려간다. 광고는 그 전에 겨울이 되었을 때 받는다.
const february = async (page, grade = 2, more = '') => {
  await page.evaluate(
    ([grade, more]) => {
      s = fastForward(startFamily({ girl: 1, mom: 1, diff: 1, area: 2, name: '하린' }, 77), grade * 12 + 11)
      s.affair = s.scar = null
      s.hush = 0
      s.flags.separate = false
      s.unread = s.unsaid = null
      for (const [id, turn] of Object.entries(s.seen)) if (turn === s.turn) delete s.seen[id]
      s.week = 3
      s.queue = [{ kind: 'yearend', week: 3 }]
      new Function('s', more)(s)
      view = 'game'
      save()
    },
    [grade, more],
  )
  await slow(page, 120)
  await page.evaluate(() => render())
  await slow(page)
}
const at = (page) => page.evaluate(() => $('book').dataset.view)
const heading = (page) => page.locator('#paper h1').first().innerText()
const said = (page) => page.locator('.shop-say').first().innerText()
const show = 'showInterstitial'
const good = (name, errors) => check(`${name}: 오류가 없다`, !errors.length, errors.join(' | '))
// 단추가 화면 밖으로 나가거나 44px 보다 작은지, 글자가 12px 보다 작은지
const tidy = (page, root) =>
  page.evaluate((root) => {
    const bad = [],
      box = document.querySelector(root)
    if (document.documentElement.scrollWidth > innerWidth) bad.push('옆으로 밀린다')
    for (const b of box.querySelectorAll('button')) {
      const r = b.getBoundingClientRect()
      // 창의 ‘닫기’는 게임이 함께 쓰는 단추다. PC 에서는 마우스로 눌러서 조금 작다.
      if (r.height < 44 && !(innerWidth > 810 && b.innerText === '닫기')) bad.push(`${b.innerText} 높이 ${Math.round(r.height)}`)
      if (r.left < 0 || r.right > innerWidth) bad.push(`${b.innerText} 옆이 잘린다`)
    }
    for (const e of box.querySelectorAll('*')) if (e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12) bad.push(e.innerText.slice(0, 20) + ' 글자가 작다')
    return bad
  }, root)

if (runs('광고')) {
  // ── 웹 ──
  {
    const { page, errors, context } = await phone('웹', { app: false })
    check('웹: 광고와 결제가 하나도 안 보인다', await page.evaluate(() => !shop.on && shop.button() === '' && !/광고 없애기|앱 정보|산 것 되찾기/.test(document.body.innerText)))
    await february(page)
    check('웹: 학년 끝 화면이 바로 나온다', (await at(page)) === 'yr-end')
    check('웹: 저장에 사고판 기록이 안 생긴다', await page.evaluate(() => !Object.keys(localStorage).some((k) => /kipsi-(shop|ad)/.test(k))))
    good('웹', errors)
    await context.close()
  }
  // ── 광고가 온다 ──
  for (const platform of ['android', 'ios']) {
    const name = platform === 'ios' ? '아이폰' : '안드로이드',
      { page, errors, context } = await phone(name, { platform })
    check(`${name}: 게임을 켜기만 해서는 광고를 안 부른다`, !(await calls(page, 'initialize')).length)
    await february(page)
    const [ask] = await calls(page, 'prepareInterstitial')
    check(`${name}: 맞춤 광고가 아닌 것으로 받는다`, ask?.npa === true && /^ca-app-pub-3940256099942544\//.test(ask.adId), ask?.adId)
    check(`${name}: 광고 앞에 알림이 먼저 나온다`, (await at(page)) === 'yr-ad' && /광고를 보고 나면 초5가 어떻게 끝났는지 나와요/.test(await page.locator('#paper').innerText()) && !(await calls(page, show)).length)
    check(`${name}: 스토어가 준 값이 단추에 적힌다`, /₩2,200/.test(await page.locator('.shop-buy').innerText()))
    await page.locator('.shop-watch').click()
    await slow(page, 400)
    check(`${name}: 누르면 광고가 뜬다`, (await calls(page, show)).length === 1 && (await page.locator('#fake-ad').count()) === 1)
    await page.locator('#fake-ad').click()
    await slow(page)
    check(`${name}: 광고를 닫으면 학년 끝 화면이다`, (await at(page)) === 'yr-end' && /초5/.test(await heading(page)), await heading(page))
    await page.evaluate(() => render())
    await slow(page)
    check(`${name}: 같은 학년에 또 나오지 않는다`, (await at(page)) === 'yr-end' && (await calls(page, show)).length === 1)
    good(name, errors)
    await context.close()
  }
  // ── 광고가 안 온다 ──
  for (const [name, options, why] of [
    ['광고가 없을 때', { ads: 'none' }, 'yr-end'],
    ['인터넷이 없을 때', { net: false }, 'yr-end'],
    ['받아 둔 광고가 오래됐을 때', { ads: 'expired' }, 'yr-ad'],
    ['광고가 대답이 없을 때', { ads: 'silent' }, 'yr-ad'],
  ]) {
    const { page, errors, context } = await phone(name, options)
    await february(page)
    let ok = (await at(page)) === why
    if (why === 'yr-ad') {
      const from = Date.now()
      await page.locator('.shop-watch').click()
      await page.waitForFunction(() => !document.querySelector('.shop-cloth'))
      ok &&= (await at(page)) === 'yr-end' && Date.now() - from < 2500
    }
    check(`${name}: 기다리지 않고 학년 끝 화면으로 간다`, ok, await at(page))
    // 학년 끝은 여러 장이다. 장을 다 넘길 때까지 광고가 다시 끼지 않아야 한다.
    let again = false
    for (let i = 0; i < 12 && (await page.evaluate(() => current(s)?.kind === 'yearend')); i++) {
      again ||= (await at(page)) === 'yr-ad'
      await page.locator('#paper .yr-go:visible').first().click({ timeout: 15000 })
      await slow(page)
    }
    check(`${name}: 장을 넘기는 사이에 광고가 또 끼지 않는다`, !again)
    check(`${name}: 다음으로 넘어간다`, await page.evaluate(() => current(s)?.kind !== 'yearend'))
    good(name, errors)
    await context.close()
  }
  // ── 광고를 틀지 않는 집 ──
  {
    const { page, errors, context } = await phone('안 트는 집')
    const quiet = async (name, grade, more) => {
      await page.evaluate(() => localStorage.removeItem('kipsi-ad-1'))
      await february(page, grade, more)
      check(`광고를 안 튼다: ${name}`, (await at(page)) !== 'yr-ad' && !(await calls(page, show)).length, await at(page))
    }
    await february(page)
    check('광고를 튼다: 아무 일 없는 초5', (await at(page)) === 'yr-ad')
    await quiet('큰일을 겪는 중', 3, 's.affair = { id: Object.keys(affairs)[0], heat: 60, from: s.turn - 1 }')
    await quiet('따로 지내는 중', 3, 's.flags.separate = true')
    await quiet('막 마음 아픈 이야기를 본 달', 4, "s.seen[crises.find((e) => (e.level || 1) >= 2).id] = s.turn")
    await quiet('이야기 뒤에 쉬는 주', 4, 's.hush = 2')
    await quiet('고3', 9, '')
    await page.evaluate(() => put('kipsi-ad-1', { seed: 1, turn: 1, at: Date.now() - 5 * 60000 }))
    await february(page, 5)
    check('광고를 안 튼다: 10분 안에 벌써 봤다', (await at(page)) === 'yr-end')
    good('안 트는 집', errors)
    await context.close()
  }
}
if (runs('결제')) {
  // ── 사기, 취소, 되찾기 ──
  {
    const { page, errors, shoot, context } = await phone('결제')
    await february(page)
    const buy = page.locator('#paper .shop-buy')
    for (const [how, word, text] of [
      ['cancel', '취소', /사지 않았어요/],
      ['pending', '결제를 기다릴 때', /아직 결제가 끝나지 않았어요/],
    ]) {
      await page.evaluate((how) => (window.phone.buy = how), how)
      await buy.click()
      await slow(page, 400)
      check(`${word}: 까닭을 알려 주고 산 것으로 치지 않는다`, text.test(await said(page)) && !(await page.evaluate(() => shop.paid())), await said(page))
    }
    await page.evaluate(() => (window.phone.net = false))
    await buy.click()
    await slow(page, 400)
    check('인터넷이 없을 때 사기: 다시 해 보라고 알려 준다', /인터넷이 되는지/.test(await said(page)), await said(page))
    await shoot('인터넷이 없다')
    await page.evaluate(() => ((window.phone.net = true), (window.phone.buy = 'ok')))
    await buy.click()
    await slow(page, 500)
    check('사면 광고 없이 바로 학년 끝 화면이다', (await at(page)) === 'yr-end' && !(await calls(page, show)).length && (await page.evaluate(() => shop.paid())))
    const before = await page.evaluate(() => window.phone.calls.length)
    await page.evaluate(() => localStorage.removeItem('kipsi-ad-1'))
    await february(page, 3)
    const after = await page.evaluate((n) => window.phone.calls.slice(n).map(([k]) => k).filter((k) => /Interstitial|initialize|Consent/.test(k)), before)
    check('산 뒤에는 광고를 부르지도 않는다', !after.length && (await at(page)) === 'yr-end', after.join(', '))
    await page.evaluate(() => goHome())
    await slow(page)
    check('산 뒤에는 첫 화면의 단추가 ‘앱 정보’로 바뀐다', /앱 정보/.test(await page.locator('.st-more').innerText()) && !/광고 없애기/.test(await page.locator('.st-more').innerText()))
    check('산 표시는 저장 꺼내기에 안 담긴다', !/kipsi-(shop|ad)-/.test(codeOf('keepsafe.js')))
    good('결제', errors)
    await context.close()
  }
  {
    // 다시 깔았거나 휴대폰을 바꿨다. 켜자마자 스토어에 물어 저절로 되찾는다.
    const { page, context } = await phone('다시 깐 휴대폰', { account: ['remove_ads'] })
    check('다시 깐 휴대폰: 켜면 저절로 산 것으로 나온다', await page.evaluate(() => shop.paid()))
    await february(page)
    check('다시 깐 휴대폰: 광고를 부르지 않는다', (await at(page)) === 'yr-end' && !(await calls(page, 'requestConsentInfo')).length)
    await context.close()
  }
  {
    const { page, context, errors } = await phone('되찾기')
    await page.evaluate(() => shop.sheet())
    const back = page.locator('#pop .shop-back', { hasText: '산 것 되찾기' })
    await back.click()
    await page.waitForFunction(() => /산 것이 없어요/.test(document.querySelector('#pop .shop')?.innerText || ''), null, { timeout: 9000 }).catch(() => {})
    check('되찾기: 산 것이 없으면 없다고 알려 준다', /산 것이 없어요/.test(await said(page)), await said(page))
    // 게임은 0.3초 안에 같은 자리를 또 누른 것을 잘못 누른 것으로 본다.
    await slow(page, 400)
    await page.evaluate(() => (window.phone.net = false))
    await back.click()
    await page.waitForFunction(() => /인터넷이 되는지/.test(document.querySelector('#pop .shop')?.innerText || ''), null, { timeout: 9000 }).catch(() => {})
    check('되찾기: 인터넷이 없으면 알려 준다', /인터넷이 되는지/.test(await said(page)), await said(page))
    await slow(page, 400)
    await page.evaluate(() => ((window.phone.net = true), window.phone.account.push('remove_ads')))
    await back.click()
    await page.waitForFunction(() => /되찾았어요/.test(document.querySelector('#pop .shop')?.innerText || ''), null, { timeout: 9000 }).catch(() => {})
    check('되찾기: 산 것을 찾으면 광고가 없어진다', /되찾았어요/.test(await said(page)) && (await page.evaluate(() => shop.paid())), await said(page))
    good('되찾기', errors)
    await context.close()
  }
  {
    // 산 사람이 인터넷 없이 켰다. 그리고 환불한 사람.
    const { page, context } = await phone('산 사람', { net: false })
    await page.evaluate(() => put('kipsi-shop-1', { paid: true, at: 1 }))
    await page.reload()
    await slow(page, 900)
    check('인터넷 없이 켜도 산 것이 그대로다', await page.evaluate(() => shop.paid()))
    await page.evaluate(() => (window.phone.net = true))
    await context.close()
    const two = await phone('환불한 사람')
    await two.page.evaluate(() => put('kipsi-shop-1', { paid: true, at: 1 }))
    const seen = []
    for (let i = 0; i < 3; i++) {
      await two.page.reload()
      await slow(two.page, 900)
      seen.push(await two.page.evaluate(() => shop.paid()))
    }
    check('환불하면 세 번째 켤 때 산 표시를 거둔다', seen.join() === 'true,true,false', seen.join())
    await two.context.close()
    // 결제가 늦게 끝난 것은 받았다고 알린다. 안 알리면 구글이 3일 뒤에 돈을 돌려준다.
    const three = await phone('늦은 결제', { account: [{ productIdentifier: 'remove_ads', purchaseState: '1', isAcknowledged: false, purchaseToken: 'late' }] })
    check('늦게 끝난 결제도 산 것으로 치고 구글에 알린다', (await three.page.evaluate(() => shop.paid())) && (await calls(three.page, 'acknowledgePurchase'))[0]?.purchaseToken === 'late')
    await three.context.close()
  }
  // ── 다른 방식: 초등 2년 무료, 한 번 사서 끝까지 ──
  {
    const { page, errors, shoot, context } = await phone('끝까지 열기', { fix: (code) => code.replace("way: 'ads'", "way: 'unlock'") })
    await february(page, 3)
    check('끝까지 열기: 광고가 없다', (await at(page)) === 'yr-end' && !(await calls(page, 'requestConsentInfo')).length)
    await page.evaluate(() => {
      s = fastForward(startFamily({ girl: 1, mom: 1, diff: 1, area: 2, name: '하린' }, 77), 48)
      s.unread = s.unsaid = null
      view = 'game'
      render()
    })
    await slow(page)
    check('끝까지 열기: 중1 3월에 멈춘다', (await at(page)) === 'yr-ad' && /무료로 하는 것은 여기까지/.test(await page.locator('#paper').innerText()))
    await shoot('중1')
    await page.locator('#paper button', { hasText: '첫 화면으로' }).click()
    await slow(page)
    await page.locator('.st-short').click()
    await slow(page)
    check('끝까지 열기: 고3 한 해만 하기도 사야 한다', /끝까지 열기/.test(await page.locator('#pop[open]').innerText()))
    await page.locator('#pop .shop-buy').click()
    await slow(page, 500)
    await page.evaluate(() => (setClose(), (view = 'game'), render()))
    await slow(page)
    check('끝까지 열기: 사면 이어진다', (await at(page)) !== 'yr-ad' && (await page.evaluate(() => shop.paid())), await at(page))
    good('끝까지 열기', errors)
    await context.close()
  }
}
if (runs('화면')) {
  // ── 네 가지 크기에서 ──
  for (const [size, box] of sizes) {
    const { page, shoot, context } = await phone(size, { size: box })
    await slow(page, 400)
    await shoot('첫 화면')
    await february(page)
    await shoot('광고 알림')
    const a = await tidy(page, '#paper')
    await page.evaluate(() => shop.sheet())
    await slow(page)
    await shoot('광고 없애기')
    const b = await tidy(page, '#pop')
    await page.locator('#pop button', { hasText: '앱 정보 보기' }).click()
    await slow(page)
    await shoot('앱 정보')
    const c = await tidy(page, '#pop')
    await page.locator('#pop button', { hasText: '개인정보 처리방침' }).click()
    await slow(page, 400)
    await shoot('개인정보')
    const d = await tidy(page, '#pop')
    await page.evaluate(() => menuView())
    await slow(page)
    await shoot('메뉴')
    await page.evaluate(() => (setClose(), goHome()))
    await slow(page, 700)
    await shoot('이어하기')
    a.push(...(await page.evaluate(() => (document.documentElement.scrollHeight > innerHeight + 1 ? [`첫 화면이 ${document.documentElement.scrollHeight - innerHeight}px 넘친다`] : []))))
    check(`${size}: 잘리거나 작은 것이 없다`, ![...a, ...b, ...c, ...d].length, [...a, ...b, ...c, ...d].join(', '))
    await context.close()
  }
}
await done()
