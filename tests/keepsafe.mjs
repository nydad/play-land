// 저장 꺼내기와 넣기. 진짜 브라우저에서 꺼낸 것을 빈 브라우저에 넣어 본다.
//   node tests/keepsafe.mjs [--only 저장|권하기] [--folder 게임 폴더] [--shots 폴더]
import { mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { home, root } from '../build/web.mjs'
import { launch, serve, watch } from './browser.mjs'
import { stop } from './kit.mjs'

const after = (flag) => (process.argv.includes(flag) ? process.argv[process.argv.indexOf(flag) + 1] : ''),
  folder = after('--folder') ? resolve(after('--folder')) : root,
  only = after('--only'),
  shots = after('--shots'),
  failed = []
const check = (name, ok, more = '') => {
  console.log(`${ok ? '○' : '✕'} ${name}${more !== '' && (!ok || only) ? ' · ' + more : ''}`)
  if (!ok) failed.push(name)
}
if (shots) mkdirSync(shots, { recursive: true })
const browser = await launch()
let count = 0
const shoot = async (page, name) => {
  if (!shots) return
  await page.waitForTimeout(400)
  await page.screenshot({ path: join(shots, `${String(++count).padStart(2, '0')}-${name}.png`) })
}
const button = (page, name, exact = false) => page.locator('#pop').getByRole('button', { name, exact })
const says = (page) => page.locator('#inside').innerText()
// 창을 연 손이 바로 다음 단추까지 누른 것으로 치지 않게 사람만큼 쉰다.
const tap = async (page, name, exact) => {
  await button(page, name, exact).click()
  await page.waitForTimeout(350)
}
const raise = (page, name, turn, more = '') =>
  page.evaluate(
    ([name, turn, more]) => {
      s = fastForward(startFamily({ girl: name === '하린' ? 1 : 0, mom: 1, diff: 1, area: 2, name }, turn * 31 + name.charCodeAt(0)), turn)
      new Function(more)()
      view = 'game'
      save()
      return JSON.stringify(read(slot))
    },
    [name, turn, more],
  )

async function saving() {
  const server = await serve(folder),
    w = await watch(browser, '휴대폰'),
    { page, context } = w
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(server.url)
  await page.waitForFunction(() => view === 'start')
  check('빈 기기의 첫 화면에도 넣는 단추가 있다', await page.getByRole('button', { name: '다른 데서 하던 저장 넣기' }).isVisible())

  // 집 하나, 바로 전 저장, 저장 칸 둘, 앨범, 본 이야기까지 채운 기기
  const album = JSON.parse(readFileSync(join(home, 'tests/old-album.json'), 'utf8')).map((r, i) => ({ ...r, runId: 'r' + i }))
  await raise(page, '지우', 52)
  await page.evaluate((album) => {
    put(previousKey, read(slot))
    put(bookmarkKey, [read(slot), null, { ...read(slot), week: 1 }])
    put(archiveKey, album)
    put('kipsi-frames-2', { [album[0].tie]: { count: 2, name: '서준' } })
    put('kipsi-met-2', ['a-dream', 'b-blue'])
    put('kipsi-notes-1', { day: '2026-12-24', list: [{ id: 'n1', stage: 1, by: 'text', seen: '저녁에 온 문자', place: 'living', lines: ['엄마 고마워', '@school'], name: '하린이', stamp: '초6 4월', day: '2026-12-24' }] })
    put('kipsi-read-1', { 'a-dream': 1, '~lend:mixed': 2 })
    gatherLived()
    put('kipsi-tap', false)
  }, album)
  await raise(page, '하린', 40)
  await page.evaluate(() => render())
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: '메뉴' }).click()
  await tap(page, '저장 꺼내기')
  const had = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage[k]])))
  const sheet = await says(page)
  check('꺼내기 창이 누구네 몇 학년인지 보여 준다', /하린이네/.test(sheet) && /초6 7월/.test(sheet) && /저장해 둔 것 2개/.test(sheet), sheet)
  await shoot(page, '꺼내기')
  await tap(page, /^글자로 복사하기/)
  const text = await page.evaluate(() => navigator.clipboard.readText())
  check('복사한 글자에 사람이 읽을 첫 줄이 있다', /^학부모 1회차 저장: 하린이네 초6 7월 \(\d+년 \d+월 \d+일에 꺼냄\)\nKIPSI1z\./.test(text), text.slice(0, 80))
  await shoot(page, '복사했다')
  // 크로미움은 파일 보내기 창이 없어 내려받는다.
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, /^파일로 꺼내기/).click()])
  check('파일 이름으로 누구인지 안다', file.suggestedFilename() === '학부모1회차-하린-초6-7월.txt', file.suggestedFilename())
  const mine = had['kipsi-diaries-3'],
    saved = readFileSync(await file.path(), 'utf8')
  check(
    '파일과 글자의 내용이 같다',
    await page.evaluate(async ([a, b]) => {
      const [x, y] = await Promise.all([a, b].map((v) => keepsafe.unpack(v)))
      return JSON.stringify({ ...x, made: 0 }) === JSON.stringify({ ...y, made: 0 })
    }, [saved, text]),
  )

  // 빈 기기에 붙여 넣기
  const clear = async () => {
    await page.evaluate(() => {
      s = null
      view = 'start'
      localStorage.clear()
    })
    await page.reload()
    await page.waitForFunction(() => view === 'start')
    await page.waitForTimeout(300)
  }
  const openIn = async () => {
    await page.getByRole('button', { name: '다른 데서 하던 저장 넣기' }).click()
    await page.waitForTimeout(350)
  }
  await clear()
  await openIn()
  await shoot(page, '넣기')
  await tap(page, /^복사한 글자 붙여 넣기/)
  check('넣기 전에 누구네인지 보여 준다', /하린이네/.test(await says(page)) && /졸업 앨범 3권/.test(await says(page)), await says(page))
  await shoot(page, '넣을까요')
  await tap(page, '넣기', true)
  const back = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage[k]])))
  const off = Object.keys(had).filter((k) => !['kipsi-seat', 'kipsi-app', 'kipsi-album-2'].includes(k) && had[k] !== back[k])
  check('집, 저장 칸, 본 이야기, 쪽지, 설정이 글자 하나까지 그대로 왔다', !off.length, off.map((k) => `${k} ${had[k]?.slice(0, 200)} → ${back[k]?.slice(0, 200)}`).join('\n'))
  check('앨범도 다 왔다', JSON.parse(back['kipsi-album-2']).length === 3)
  await shoot(page, '넣었다')
  await tap(page, '이어하기', true)
  await page.waitForFunction(() => view !== 'start')
  check('이어하면 그 집이다', (await page.evaluate(() => s.name + stamp(s))) === '하린초6 7월')

  // 하던 집이 있는 기기에 파일로 넣기
  const pick = (body) => page.locator('.ks-file').setInputFiles({ name: '저장.txt', mimeType: 'text/plain', buffer: Buffer.from(body) })
  await clear()
  await raise(page, '민준', 60)
  await page.evaluate(() => put(previousKey, { ...read(slot), name: '서연', turn: 70 }))
  await page.evaluate(() => (render(), keepsafe.sheet('in')))
  await pick(saved)
  await button(page, '넣기', true).waitFor()
  const plan = await says(page)
  check('하던 집과 바로 전 저장이 어떻게 되는지 알려 준다', /민준이네\(.+\)는 ‘바로 전 저장’에 남아요/.test(plan) && /서연이네\(.+\)는 1번 칸으로 옮겨요/.test(plan), plan)
  await tap(page, '넣기', true)
  const kept = await page.evaluate(() => [read(slot).name, read(previousKey).name, read(bookmarkKey).map((v) => v?.name)])
  check('하던 집은 바로 전 저장으로, 거기 있던 집은 빈칸으로 간다', kept[0] === '하린' && kept[1] === '민준' && kept[2][0] === '서연', JSON.stringify(kept))
  // 같은 집인데 이 기기가 더 앞서 있을 때
  await page.evaluate(() => {
    setClose()
    put(slot, { ...read(slot), turn: 47 })
    keepsafe.sheet('in')
  })
  await pick(saved)
  await button(page, '넣기', true).waitFor()
  check('이 기기가 더 앞서 있으면 되돌아간다고 알려 준다', /하린이네를 더 나중까지 했어요/.test(await says(page)), await says(page))
  await shoot(page, '더-앞서-있다')

  // 망가진 것과 남의 것
  await clear()
  const refuse = async (name, body, pattern) => {
    await page.evaluate(() => keepsafe.sheet('in'))
    await pick(body)
    await page.locator('.ks-say').waitFor()
    const said = (await page.locator('.ks-say').innerText()).trim()
    check(`${name}: 까닭을 말하고 아무것도 안 바꾼다`, pattern.test(said) && !(await page.evaluate(() => localStorage.getItem(slot))), said)
  }
  await refuse('중간에 잘린 글자', text.slice(0, 900), /끝까지 들어 있지 않아요/)
  await refuse('가운데가 빠진 글자', text.slice(0, 500) + text.slice(600), /빠졌거나 바뀌었어요/)
  await refuse('남의 파일', '오늘 저녁은 김치찌개', /이 게임에서 꺼낸 저장이 아니에요/)
  await refuse('그림 파일', Buffer.from(readFileSync(join(root, 'icons/icon-48.png'))), /이 게임에서 꺼낸 저장이 아니에요/)
  await refuse('빈 파일', '', /이 게임에서 꺼낸 저장이 아니에요/)
  await refuse('더 새로운 판', text.replace('KIPSI1z', 'KIPSI2z'), /새로 바뀐 뒤에/)
  await refuse('학년이 말이 안 되는 집', JSON.stringify({ ...JSON.parse(mine), turn: 9999 }), /망가져서/)
  await refuse('가족이 없는 집', JSON.stringify({ family: 1, version: 3 }), /망가져서/)
  await shoot(page, '거절')

  // 글자 사이에 줄바꿈과 다른 말이 끼어도 읽는다. 눌러 담거나 푸는 기능이 없는 브라우저끼리도 오간다.
  const same = (body, more = '') =>
    page.evaluate(
      async ([body, more]) => {
        const real = globalThis[more]
        if (more) globalThis[more] = undefined
        try {
          return JSON.stringify((await keepsafe.unpack(body)).now)
        } catch (e) {
          return e.said || String(e.stack)
        } finally {
          if (more) globalThis[more] = real
        }
      },
      [body, more],
    )
  check('메신저가 줄을 나누고 앞뒤에 말이 붙어도 읽는다', (await same('이거 넣어 봐\n' + text.replace(/(.{64})/g, '$1\r\n ') + '\n잘 됐어?')) === mine)
  check('푸는 기능이 없는 아이폰에서도 풀린다', (await same(text, 'DecompressionStream')) === mine)
  const raw = await page.evaluate(async (mine) => {
    localStorage.setItem(slot, mine)
    const real = CompressionStream
    CompressionStream = undefined
    const v = await keepsafe.pack()
    CompressionStream = real
    localStorage.clear()
    return v.text
  }, mine)
  check('눌러 담는 기능이 없으면 그냥 담고, 그것도 읽힌다', /KIPSI1b\./.test(raw) && (await same(raw)) === mine)

  // 옛 판의 저장
  const old1 = readFileSync(join(home, 'tests/old-save.json'), 'utf8'),
    old2 = Object.values(JSON.parse(readFileSync(join(home, 'tests/old-save-20.json'), 'utf8')))
  for (const [name, body] of [['1.0', old1], ...old2.map((v, i) => [`2.0 (${i + 1})`, JSON.stringify(v)])]) {
    await clear()
    await openIn()
    await pick(body)
    await button(page, '넣기', true).waitFor()
    await tap(page, '넣기', true)
    await tap(page, '이어하기', true)
    await page.waitForFunction(() => view !== 'start')
    await page.waitForTimeout(300)
    const at = await page.evaluate(() => [s.version, s.name, stamp(s), !!s.affairs, !!s.high].join('/'))
    check(`${name} 저장이 새 규칙으로 이어진다`, /^3\/.+\/true\/true$/.test(at), at)
  }

  // 일부러 태그를 넣은 저장. 이름, 기록, 쪽지, 앨범 어디로도 들어오지 못한다.
  await clear()
  const bad = '"><img src=x onerror="window.hacked=1"><svg onload=window.hacked=1>'
  const evil = await page.evaluate(
    async ([mine, album, bad]) => {
      const soil = (v, deep = 0) => (typeof v === 'string' ? (deep > 1 ? v + bad : v) : Array.isArray(v) ? v.map((x) => soil(x, deep + 1)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, soil(x, deep + 1)])) : v)
      const z = soil(JSON.parse(mine))
      z.name = '하린' + bad
      z.신뢰 = bad
      z.log.unshift({ turn: 40, title: bad, body: bad, place: bad, stamp: bad })
      z.queue = JSON.parse(mine).queue
      const books = soil(album).map((r) => ({ ...r, title: r.title + bad, runId: r.runId, tie: album[0].tie, origin: { ...r.origin, name: bad, family: { girl: 1, mom: 1, diff: 1 } } }))
      const got = await keepsafe.unpack(JSON.stringify({ game: 'kipsi', form: 1, all: { [slot]: z, [archiveKey]: books, 'kipsi-frames-2': { [bad]: { count: 1, name: bad }, [album[0].tie]: { count: bad, name: bad } }, 'kipsi-notes-1': { day: bad, list: [{ id: 'n1', stage: 1, by: 'text', seen: bad, place: 'living', lines: [bad], name: bad, stamp: bad }, { id: 'n2', stage: 1, by: bad, seen: '', place: 'living', lines: [], name: '', stamp: '' }] }, 'kipsi-lived-1': { affairs: { rumor: { '1-1': { how: 'good', name: bad, line: bad, bare: bad, text: bad, bareText: bad, began: bad, place: bad, who: 'family', face: '', turn: 5, family: {}, child: bad } }, [bad]: {} }, kids: { [bad]: {} }, highs: { local: { '1-1': { school: bad, child: bad } } } }, 'kipsi-read-1': { [bad]: 1 }, 'kipsi-tap': bad } }))
      for (const [k, v] of keepsafe.mix(got).out) put(k, v)
      return [Object.values(localStorage).join('\n').match(/<(?:img|svg)|onerror="|"><[a-z]/g), read(slot).name, typeof read(slot).신뢰, read('kipsi-tap')]
    },
    [mine, album, bad],
  )
  check('태그가 한 군데도 안 남는다', evil[0] === null && /^[가-힣a-zA-Z]{1,6}$/.test(evil[1]) && evil[2] === 'number' && evil[3] === null, JSON.stringify(evil))
  await page.reload()
  await page.getByRole('button', { name: /^이어하기/ }).click()
  await page.waitForTimeout(900)
  await page.evaluate(() => notebook())
  await page.waitForTimeout(400)
  await page.evaluate(() => (setClose(), albumView()))
  await page.waitForTimeout(500)
  check('그 집을 열고 수첩과 앨범을 봐도 아무것도 실행되지 않는다', !(await page.evaluate(() => window.hacked || document.querySelector('img[src="x"]'))))

  // 자리가 모자라면 넣기 전으로 되돌린다.
  await clear()
  await raise(page, '민준', 60)
  await page.evaluate(() => {
    setClose()
    const real = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k === archiveKey) throw new DOMException('꽉 찼다', 'QuotaExceededError')
      return real.call(this, k, v)
    }
    render()
    keepsafe.sheet('in')
  })
  await pick(saved)
  await button(page, '넣기', true).waitFor()
  await tap(page, '넣기', true)
  const rolled = await page.evaluate(() => [read(slot).name, read(previousKey), read(archiveKey), problem])
  check('자리가 모자라면 전부 되돌리고 알려 준다', /자리가 모자라서/.test(await says(page)) && rolled[0] === '민준' && !rolled[1] && !rolled[2] && !rolled[3], JSON.stringify(rolled))
  check('저장: 오류가 없다', !w.faults.size)
  w.faults.print()
  await context.close()
  server.close()
}

const phones = {
  아이폰: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1',
  안드로이드: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  카카오톡아이폰: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK/25.10.1 (INAPP)',
  인스타안드로이드: 'Mozilla/5.0 (Linux; Android 14; SM-S921N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 Instagram 400.0.0.0',
}
async function asking() {
  const server = await serve(folder)
  const enter = async (agent, { app = false, size = { width: 390, height: 664 }, phone = true, at = '' } = {}) => {
    const context = await browser.newContext({ viewport: size, ...(phone && { userAgent: phones[agent], hasTouch: true, isMobile: true }), reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] })
    if (app)
      await context.addInitScript(() => {
        const real = matchMedia.bind(window)
        window.matchMedia = (q) => (/display-mode: standalone/.test(q) ? Object.assign(real('all'), {}) : real(q))
        Object.defineProperty(navigator, 'standalone', { value: true })
      })
    const page = await context.newPage()
    await page.goto(server.url + at)
    await page.waitForFunction(() => view === 'start')
    return { page, context }
  }
  // 초5 3월부터 하던 집이 첫 학년을 마치면 한 번 묻고, 다시 묻지 않는다.
  const grow = (page) =>
    page.evaluate(() => {
      s = startFamily({ girl: 1, mom: 1, diff: 1, area: 0, name: '하린' }, 5)
      view = 'game'
      save()
      s = fastForward(s, 35)
      save()
      const early = read('kipsi-app')
      s = fastForward(s, 37)
      s.queue = []
      s.papers = []
      s.week = 1
      render()
      return early
    })
  // 홈 화면에 붙이기는 학년 끝에서 ‘오늘은 여기까지’를 누른 다음에만 권한다.
  const rest = async (page) => {
    await page.evaluate(() => {
      s.asks = null
      s.queue = [{ kind: 'yearend', week: s.week }]
      view = 'game'
      render()
    })
    await page.locator('#paper .yr-alt').click()
    // 아이가 문 앞에서 말을 꺼낸 날이면 내일 듣기로 하고 나온다.
    const half = page.locator('.vs-half .vs-go')
    if (await half.isVisible()) await half.click()
  }
  const asked = (page) => page.waitForFunction(() => $('pop').open && document.querySelector('.ks'), null, { timeout: 9000 }).then(() => true, () => false)
  for (const [agent, pattern] of [
    ['아이폰', /홈 화면에 붙여 둘까요[\s\S]*저장이 저절로 따라가지 않아요[\s\S]*공유[\s\S]*홈 화면에 추가/],
    ['안드로이드', /홈 화면에 붙여 둘까요[\s\S]*앱 설치/],
    ['카카오톡아이폰', /사파리로 옮겨서 하기[\s\S]*카카오톡 안에서/],
    ['인스타안드로이드', /크롬으로 옮겨서 하기[\s\S]*인스타그램 안에서/],
  ]) {
    const { page, context } = await enter(agent)
    const early = await grow(page)
    check(`${agent}: 첫 학년이 끝나기 전에는 묻지 않는다`, !early.offered && !!early.lasting, JSON.stringify(early))
    // 앱 안의 창은 저장이 갇히는 곳이라 흐르는 중에라도 먼저 알려 준다.
    if (/^(아이폰|안드로이드)$/.test(agent)) {
      await page.waitForTimeout(1800)
      check(`${agent}: 흐르는 중에는 붙이라고 하지 않는다`, !(await page.evaluate(() => $('pop').open)))
      await rest(page)
    }
    const shown = await asked(page),
      said = await says(page)
    check(`${agent}: 첫 학년이 끝나면 맞는 방법을 알려 준다`, shown && pattern.test(said), said)
    await page.waitForTimeout(750)
    await shoot(page, '권하기-' + agent)
    if (agent === '아이폰') {
      await tap(page, /저장 복사하기/)
      check('아이폰: 저장을 복사해 간다', /KIPSI1z/.test(await page.evaluate(() => navigator.clipboard.readText())))
      await shoot(page, '권하기-아이폰-복사')
    }
    const low = await page.evaluate(() => {
      const box = $('pop').getBoundingClientRect()
      return [...$('inside').querySelectorAll('button')].filter((b) => b.offsetHeight < 40 || b.getBoundingClientRect().bottom > box.bottom).map((b) => b.innerText)
    })
    check(`${agent}: 단추가 다 보이고 누를 만하다`, !low.length, low.join())
    await page.evaluate(() => setClose())
    await page.evaluate(() => ((view = 'game'), save(), render()))
    await page.waitForTimeout(2800)
    check(`${agent}: 다시 묻지 않는다`, !(await page.evaluate(() => $('pop').open || keepsafe.offer())))
    await context.close()
  }
  {
    // 크롬이 설치를 물어볼 수 있게 해 주면 단추 하나로 끝난다.
    const { page, context } = await enter('안드로이드')
    await page.evaluate(() => {
      const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => (window.prompted = true) })
      dispatchEvent(e)
      window.held = e.defaultPrevented
    })
    await grow(page)
    await rest(page)
    await asked(page)
    await page.waitForTimeout(750)
    await shoot(page, '권하기-안드로이드-설치')
    await tap(page, '홈 화면에 붙이기', true)
    check('안드로이드: 단추가 크롬의 설치 창을 연다', await page.evaluate(() => window.prompted && window.held))
    await context.close()
  }
  {
    const { page, context } = await enter('아이폰', { app: true, at: '?app' })
    check('아이폰 앱을 처음 열면 사파리에서 하던 집을 묻는다', (await asked(page)) && /사파리에서 키우던 아이/.test(await says(page)))
    await shoot(page, '앱-처음')
    check('게임 목록으로 가는 단추는 감춘다', await page.evaluate(() => document.documentElement.classList.contains('own-app')))
    await page.evaluate(() => setClose())
    await grow(page)
    await page.waitForTimeout(3000)
    check('이미 앱이면 붙이라고 하지 않는다', !(await page.evaluate(() => $('pop').open || keepsafe.offer() || keepsafe.offer(true))))
    await context.close()
  }
  {
    const { page, context } = await enter('', { phone: false, size: { width: 1280, height: 800 } })
    await grow(page)
    await page.waitForTimeout(3000)
    check('PC 에는 묻지 않는다', !(await page.evaluate(() => $('pop').open || keepsafe.offer(true))))
    await page.setViewportSize({ width: 844, height: 390 })
    await page.waitForTimeout(400)
    check('PC 창을 납작하게 줄여도 세우라고 하지 않는다', !(await page.evaluate(() => $('pop').open)))
    await context.close()
  }
  {
    // 눕힌 휴대폰. 열려 있던 창은 세우면 그대로 돌아온다.
    const { page, context } = await enter('안드로이드')
    await grow(page)
    await rest(page)
    await asked(page)
    await page.waitForTimeout(750)
    const turn = async (w, h) => {
      await page.setViewportSize({ width: w, height: h })
      await page.waitForTimeout(500)
    }
    await page.evaluate(() => setClose())
    await turn(844, 390)
    check('눕히면 세워 달라고 하고 날짜가 선다', /세로로 세워 주세요/.test(await says(page)) && (await page.evaluate(() => flow.held)))
    await shoot(page, '눕혔다')
    await turn(390, 664)
    check('세우면 하던 화면으로 돌아온다', !(await page.evaluate(() => $('pop').open || flow.held)), await page.evaluate(() => [$('pop').open, flow.held, $('inside').innerText.slice(0, 80)].join()))
    await page.evaluate(() => menuView())
    const menu = await says(page)
    await turn(740, 360)
    await turn(360, 740)
    check('열어 둔 창도 그대로 돌아온다', (await page.evaluate(() => $('pop').open)) && (await says(page)) === menu)
    await page.evaluate(() => setClose())
    await turn(844, 390)
    await tap(page, '눕힌 채로 하기')
    check('눕힌 채로 하겠다고 하면 그대로 둔다', !(await page.evaluate(() => $('pop').open || document.documentElement.classList.contains('lying'))))
    await context.close()
    const tablet = await enter('안드로이드', { size: { width: 1180, height: 820 } })
    check('태블릿은 눕혀도 된다', !(await tablet.page.evaluate(() => $('pop').open)))
    await tablet.context.close()
  }
  server.close()
}

try {
  for (const [name, work] of [['저장', saving], ['권하기', asking]]) if (!only || only === name) await work()
} finally {
  await browser.close()
}
if (failed.length) stop(`저장 꺼내기와 넣기: ${failed.length}가지가 틀렸다`)
console.log('저장 꺼내기와 넣기: 모두 맞다')
process.exit(0)
