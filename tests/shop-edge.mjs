// node tests/shop-edge.mjs — 실제 스토어나 광고망에 연결하지 않는다.
// tests/phone.mjs 의 네이티브 모의 응답에 장애를 넣는다. 앱 코드·판정은 배포용 빌드 그대로 쓴다.
import { check, done, phone } from './phone.mjs'
const active = (page, fn) => page.evaluate(fn)
async function prep(page, kind) {
  await page.waitForFunction((kind) => (kind === 'lookup' ? !!window.confirmStore : window.phone.checked), kind)
  await page.evaluate((kind) => {
    const mock = window.phone,
      ad = Capacitor.Plugins.AdMob,
      store = Capacitor.Plugins.NativePurchases
    const timer = window.setTimeout
    // 해당 장애만 시간을 당긴다. 정상 동의·상품 조회·광고 준비까지 재촉하면 느린 기계에서 시험이 어긋난다.
    const limit = { timeout: 8000, restore: 15000, buy: 60000 }[kind]
    window.setTimeout = (f, n, ...rest) => timer(f, limit && n === limit ? 120 : n, ...rest)
    const hang = () => new Promise(() => {})
    const prepare = ad.prepareInterstitial
    ad.prepareInterstitial = async (...args) => {
      const r = await prepare(...args)
      mock.prepared = true
      return r
    }
    const called = (work) => async () => {
      mock.calls.push(['requestConsentInfo'])
      return work()
    }
    if (kind === 'error')
      ad.requestConsentInfo = called(() => {
        throw Error('통신 오류')
      })
    if (kind === 'null') ad.requestConsentInfo = called(() => null)
    if (kind === 'timeout') ad.requestConsentInfo = called(hang)
    if (kind === 'denied') ad.requestConsentInfo = called(() => ({ canRequestAds: false, isConsentFormAvailable: false }))
    if (kind === 'unpriced') {
      const inquire = store.getProducts
      store.getProducts = async (...args) => {
        mock.asked = true
        return mock.resumed ? inquire(...args) : { products: [] }
      }
    }
    if (kind === 'restore') store.restorePurchases = () => new Promise((r) => (window.restoreAnswer = r))
    if (kind === 'buy')
      store.purchaseProduct = () =>
        new Promise((r) => {
          mock.orders = (mock.orders || 0) + 1
          window.buyAnswer = r
        })
    if (kind === 'privacy') {
      ad.requestConsentInfo = called(() => ({ canRequestAds: !mock.withdrawn, privacyOptionsRequirementStatus: 'REQUIRED' }))
      ad.showPrivacyOptionsForm = async () => {
        mock.withdrawn = true
      }
    }
    s = startFamily({ girl: 1, mom: 1, diff: 1, area: 2, name: '하린' }, 77)
    s.turn = 35
    s.week = 3
    s.affair = s.scar = null
    s.hush = 0
    s.queue = [{ kind: 'yearend', week: 3 }]
    view = 'game'
    save()
    shop.tick(s)
  }, kind)
  if (['unpriced', 'restore', 'buy', 'privacy'].includes(kind))
    await page.waitForFunction((kind) => phone.prepared && (kind !== 'unpriced' || phone.asked), kind)
  // 지연은 탭 안의 시계로 센다. 광고가 준비된 뒤에만 해당 단추를 검사한다.
  await active(page, () => new Promise((ok) => setTimeout(ok, 400)))
  await active(page, () => render())
  await active(page, () => new Promise((ok) => setTimeout(ok, 150)))
}
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null
for (const platform of ['android', 'ios'])
  for (const kind of ['error', 'null', 'timeout', 'denied', 'unpriced', 'restore', 'buy', 'lookup', 'privacy']) {
    if (only && !only.includes(kind)) continue
    const name = platform + '-' + kind
    // 네이티브 브리지의 시작 시 구매 조회에만 지연을 넣는다. 응답하기 전 겨울 저장을 이어한다.
    const extra = kind === 'lookup' ? { holdFirstLookup: true, account: ['remove_ads'] } : {}
    const { page, context, errors, shoot } = await phone(name, { platform, scale: 1, boot: 90000, ...extra })
    try {
      await prep(page, kind)
      const before = await page.evaluate(() => ({
        log: phone.calls.map((x) => x[0]).filter((n) => /prepareInterstitial|initialize|ConsentInfo/.test(n)),
        at: $('book').dataset.view,
      }))
      if (['error', 'null', 'timeout', 'denied'].includes(kind)) {
        check(
          name + ' 동의 확인이 안 되면 광고 준비 없이 진행',
          before.at !== 'yr-ad' &&
            before.log.includes('requestConsentInfo') &&
            !before.log.some((n) => n === 'initialize' || n === 'prepareInterstitial'),
          JSON.stringify(before),
        )
      } else if (kind === 'lookup') {
        await active(page, () => window.confirmStore())
        await page.waitForFunction(() => shop.paid())
        const after = await active(page, () => ({ at: $('book').dataset.view, paid: shop.paid() }))
        check(
          name + ' 구매 기록을 조회하는 동안 광고 보류',
          after.paid && after.at !== 'yr-ad' && !before.log.length,
          JSON.stringify({ before, after }),
        )
      } else if (kind === 'privacy') {
        if (before.at !== 'yr-ad') throw Error('광고 안내가 없음 ' + JSON.stringify(before))
        await active(page, () => shop.sheet())
        await page.getByRole('button', { name: '앱 정보 보기' }).click()
        await page.getByRole('button', { name: '광고 동의 바꾸기' }).click()
        await page.waitForFunction(() => phone.withdrawn)
        await page.keyboard.press('Escape')
        await active(page, () => render())
        check(name + ' 설정 변경 뒤 이전 광고 폐기', await active(page, () => $('book').dataset.view !== 'yr-ad'))
      } else if (kind === 'unpriced') {
        if (before.at !== 'yr-ad') throw Error('광고 안내가 없음 ' + JSON.stringify(before))
        const status = await active(page, () => {
          const b = document.querySelector('.shop-buy')
          return [b?.disabled, b?.innerText]
        })
        check(name + ' 가격을 모르는 상태에서 구매 시작 금지', status[0] === true, JSON.stringify(status))
        await active(page, () => {
          phone.resumed = true
        })
        const button = page.locator('.shop-retry')
        if (await button.count()) {
          await button.click()
          await page.waitForFunction(() => !document.querySelector('.shop-buy')?.disabled)
        }
        check(
          name + ' 가격 재조회 후 구매 가능',
          await active(page, () => /2,200/.test(document.querySelector('.shop-buy')?.innerText)),
        )
      } else {
        if (before.at !== 'yr-ad') throw Error('광고 안내가 없음 ' + JSON.stringify(before))
        await page.locator(kind === 'buy' ? '.shop-buy' : '.shop-lost').click({ timeout: 15000 })
        await active(page, () => new Promise((ok) => setTimeout(ok, 500)))
        const snap = await active(page, () => ({
          at: $('book').dataset.view,
          notes: document.querySelector('.shop-say')?.innerText,
          disabled: [...document.querySelectorAll('.shop-card button')].map((b) => b.disabled),
        }))
        check(name + ' 응답이 없을 때 계속 진행 가능', snap.at !== 'yr-ad' || snap.disabled[0] === false, JSON.stringify(snap))
        await shoot('network')
        if (kind === 'restore') {
          await active(page, () => {
            phone.account.push('remove_ads')
            window.restoreAnswer()
          })
          await page.waitForFunction(() => shop.paid())
          check(name + ' 늦은 복원 결과 반영', await active(page, () => $('book').dataset.view !== 'yr-ad'))
        }
        if (kind === 'buy') {
          check(name + ' 중복 청구 차단', snap.disabled[1] === true && (await active(page, () => phone.orders === 1)))
          check(
            name + ' 계속하기와 광고 안내가 충돌하지 않음',
            await active(page, () => {
              const go = document.querySelector('.shop-watch')?.innerText
              const title = document.querySelector('.shop-card h1')?.innerText
              return go === '계속하기' && title && !title.includes('광고')
            }),
          )
          await active(page, () => window.buyAnswer({ transactionId: 'T', productIdentifier: 'remove_ads', purchaseState: '1' }))
          await page.waitForFunction(() => shop.paid())
          check(name + ' 늦은 정상 결제도 반영', await active(page, () => shop.paid() && $('book').dataset.view !== 'yr-ad'))
        }
      }
      check(name + ' 페이지 오류 없음', !errors.length, errors.join(' | '))
    } catch (err) {
      check(name + ' 재현 도구 오류', false, String(err))
    } finally {
      await context.close()
    }
  }
await done()
