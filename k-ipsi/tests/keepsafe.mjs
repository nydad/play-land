// 저장 꺼내기와 넣기, 홈 화면 앱, 오프라인. 진짜 브라우저에서 꺼낸 것을 빈 브라우저에 넣어 보고, 서버를 끄고 열어 본다.
//   node tests/keepsafe.mjs [--only 저장|권하기|앱] [--folder 게임 폴더] [--shots 폴더]
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { build, root } from '../web.mjs'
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
  const album = JSON.parse(readFileSync(join(root, 'tests/old-album.json'), 'utf8')).map((r, i) => ({ ...r, runId: 'r' + i }))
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
  const old1 = readFileSync(join(root, 'tests/old-save.json'), 'utf8'),
    old2 = Object.values(JSON.parse(readFileSync(join(root, 'tests/old-save-20.json'), 'utf8')))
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
    await page.evaluate(() => (save(), render()))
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

// 허브와 게임이 함께 있는 사이트를 흉내 낸다. 받은 양을 눌러 담은 크기로 세고, 마음대로 끊는다.
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' }
async function site(files) {
  const zipped = new Map(),
    self = { down: false, files, log: [], bytes: 0, age: 600 }
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname),
      body = self.files(path.endsWith('/') ? path + 'index.html' : path)
    if (self.down) return req.socket.destroy()
    if (body == null) return res.writeHead(404).end()
    const etag = `"${createHash('sha1').update(body).digest('hex')}"`
    // 깃허브 페이지처럼 열 분 동안은 다시 묻지 않게 한다.
    const head = { 'content-type': types[extname(path)] || types['.html'], 'cache-control': 'max-age=' + self.age, etag }
    if (req.headers['if-none-match'] === etag) return res.writeHead(304, head).end()
    const text = /\.(js|css|html|webmanifest)$|\/$/.test(path)
    if (text && !zipped.has(body)) zipped.set(body, gzipSync(body))
    const out = text ? zipped.get(body) : body
    self.log.push(path)
    self.bytes += out.length
    res.writeHead(200, { ...head, ...(text && { 'content-encoding': 'gzip' }) }).end(out)
  })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  self.origin = `http://127.0.0.1:${server.address().port}`
  self.close = () => (server.closeAllConnections(), server.close())
  return self
}
async function living() {
  const base = mkdtempSync(join(tmpdir(), 'k-ipsi-app-')),
    out = join(base, 'k-ipsi')
  build({ dir: folder, out, site: true })
  const disk = (path) => {
    try {
      return readFileSync(join(base, path))
    } catch {
      return null
    }
  }
  const at = '/play-land/',
    game = at + 'k-ipsi/',
    // 허브의 서비스 워커는 진짜 파일을 쓴다. 옛 게임 페이지는 그것을 등록하던 3.1.0 의 꼴이다.
    hubWorker = readFileSync(join(root, '../hub/sw.js'), 'utf8').replace(/^const PRECACHE = .*$/m, `const PRECACHE = ["./","./k-ipsi/","./k-ipsi/game-000000000000.js","./other.webp"]`),
    oldPage = '<!doctype html><meta charset="utf-8"><title>옛 판</title><script src="game-000000000000.js"></script>',
    oldGame = "navigator.serviceWorker.register('../sw.js')",
    hub = (path) => ({ [at + 'index.html']: '<!doctype html><title>허브</title>', [at + 'sw.js']: hubWorker, [at + 'other.webp']: Buffer.alloc(5e6, 7) })[path] ?? null,
    now = (path) => hub(path) ?? (path.startsWith(at) ? disk(path.slice(at.length)) : null),
    before = (path) => hub(path) ?? { [game + 'index.html']: oldPage, [game + 'game-000000000000.js']: oldGame }[path] ?? null
  const web = await site(now)
  const state = (page) =>
    page.evaluate(async () => ({
      controller: navigator.serviceWorker.controller?.scriptURL.replace(location.origin, ''),
      scopes: (await navigator.serviceWorker.getRegistrations()).map((r) => new URL(r.scope).pathname),
      caches: Object.fromEntries(await Promise.all((await caches.keys()).map(async (k) => [k, (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname)]))),
    }))
  const until = async (work, ms = 40000) => {
    for (const end = Date.now() + ms; Date.now() < end; ) {
      const v = await work().catch(() => null)
      if (v) return v
      await new Promise((ok) => setTimeout(ok, 250))
    }
    return null
  }
  const worker = readFileSync(join(out, 'sw.js'), 'utf8'),
    listOf = (name) => JSON.parse(new RegExp(`^const ${name} = (\\[.*\\])$`, 'm').exec(worker)[1]),
    all = [...listOf('CORE'), ...listOf('REST')].map((p) => game + p.replace('./', '')),
    full = async (page) => {
      const v = await state(page)
      return v.controller === game + 'sw.js' && all.every((p) => v.caches['kipsi-app-1']?.includes(p)) && v
    }
  const opens = (page) => page.waitForFunction(() => typeof view !== 'undefined' && view === 'start' && !!document.querySelector('.st-title'), null, { timeout: 20000 }).then(() => true, () => false)
  const quiet = { reducedMotion: 'reduce', viewport: { width: 390, height: 664 } }

  // 1. 이 게임만 처음 연 사람
  let context = await browser.newContext(quiet),
    page = await context.newPage()
  await page.goto(web.origin + game)
  await opens(page)
  let v = await until(() => full(page))
  check('이 게임만 열면 이 게임의 저장만 생긴다', !!v && v.scopes.join() === game && Object.keys(v.caches).join() === 'kipsi-app-1', JSON.stringify(v?.scopes ?? (await state(page))))
  const twice = web.log.filter((p, i) => web.log.indexOf(p) !== i && !/index|\/$|manifest|sw\.js/.test(p))
  check('같은 파일을 두 번 받지 않는다', !twice.length, twice.slice(0, 5).join())
  check('허브와 다른 게임의 파일은 받지 않는다', !web.log.some((p) => !p.startsWith(game)), web.log.filter((p) => !p.startsWith(game)).join())
  const size = (p) => {
    const body = disk('k-ipsi/' + (p === './' ? 'index.html' : p.replace('./', '')))
    return (/\.(js|css)$|^\.\/$/.test(p) ? gzipSync(body) : body).length
  }
  const core = listOf('CORE').reduce((sum, p) => sum + size(p), 0)
  console.log(`  받은 양: 첫 화면에 필요한 것 ${(core / 1e6).toFixed(1)}MB, 다 받으면 ${(web.bytes / 1e6).toFixed(1)}MB, 파일 ${web.log.length}개`)
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]').href,
      m = await (await fetch(link)).json(),
      size = async (src) => {
        const pic = new Image()
        pic.src = new URL(src, link)
        await pic.decode()
        return pic.naturalWidth + 'x' + pic.naturalHeight
      }
    return {
      name: m.name,
      start: new URL(m.start_url, link).pathname + new URL(m.start_url, link).search,
      scope: new URL(m.scope, link).pathname,
      display: m.display + '/' + m.orientation,
      icons: (await Promise.all(m.icons.map(async (i) => (await size(i.src)) === i.sizes && i.purpose))).join(),
      apple: await size(document.querySelector('link[rel="apple-touch-icon"]').href),
      title: document.querySelector('meta[name="apple-mobile-web-app-title"]').content,
    }
  })
  check(
    '홈 화면 앱은 학부모 1회차이고 이 게임에서 시작한다',
    manifest.name === '학부모 1회차' && manifest.title === '학부모 1회차' && manifest.start === game + '?app' && manifest.scope === game && manifest.display === 'standalone/portrait' && manifest.icons === 'any,any,maskable,maskable' && manifest.apple === '180x180',
    JSON.stringify(manifest),
  )
  // 서버를 끄고 창을 닫았다가 다시 연다.
  web.down = true
  await page.close()
  page = await context.newPage()
  await page.goto(web.origin + game + '?app')
  check('서버가 없어도 다시 열린다', await opens(page))
  await page.evaluate(() => {
    s = fastForward(startFamily({ girl: 1, mom: 1, diff: 1, area: 0, name: '하린' }, 5), 40)
    view = 'game'
    render()
  })
  const pictures = await until(() => page.evaluate(() => Object.keys(gallery).length > 40 && Object.values(gallery).every((p) => !p.src || p.naturalWidth > 0) && document.fonts.check('16px Gal')))
  check('그림과 글꼴도 다 나온다', !!pictures)
  await page.reload()
  await opens(page)
  check('꺼진 채로 새로 고쳐도 하던 집이 있다', await page.getByRole('button', { name: /^이어하기/ }).isVisible())
  web.down = false

  // 2. 새 판이 올라오면 그 자리에서 새 판이 열리고, 옛 파일은 창을 다 닫은 뒤에 치운다.
  const next = (path) => {
    const body = now(path)
    if (body && path === game + 'index.html') return Buffer.from(body.toString().replace(/game-[a-f0-9]{12}\.css/, 'game-111111111111.css').replace('name="game-version" content="', 'name="game-version" content="9'))
    if (body && path === game + 'sw.js') return Buffer.from(body.toString().replace(/game-[a-f0-9]{12}\.css/, 'game-111111111111.css'))
    if (path === game + 'game-111111111111.css') return Buffer.from(disk('k-ipsi/' + listOf('CORE').find((p) => p.endsWith('.css'))) + '\n/* 새 판 */')
    return body
  }
  web.files = next
  const oldCss = game + listOf('CORE').find((p) => p.endsWith('.css'))
  await page.goto(web.origin + game)
  await opens(page)
  check('새 판이 올라오면 바로 새 판이 열린다', await page.evaluate(() => gameVersion.startsWith('9')))
  const waits = await until(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting))
  check('열려 있는 동안에는 옛 판의 파일을 남겨 둔다', waits && (await state(page)).caches['kipsi-app-1'].includes(oldCss))
  await page.close()
  await new Promise((ok) => setTimeout(ok, 1500))
  page = await context.newPage()
  await page.goto(web.origin + game)
  await opens(page)
  v = await until(async () => {
    const v = await state(page)
    return !v.caches['kipsi-app-1'].includes(oldCss) && v
  })
  check('창을 닫았다 열면 옛 판의 파일은 치운다', !!v, JSON.stringify([oldCss, (await state(page)).caches['kipsi-app-1'].filter((p) => !p.endsWith('.webp')), await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return [!!r.waiting, r.active?.state] })]))
  web.down = true
  await page.reload()
  check('새 판도 서버 없이 열린다', (await opens(page)) && (await page.evaluate(() => gameVersion.startsWith('9'))))
  web.down = false
  await context.close()

  // 3. 허브의 서비스 워커를 이미 가진 사람
  //    열 분이 지나 브라우저가 옛 페이지를 다시 쓰지 않을 때다.
  web.files = before
  web.age = 0
  web.log = []
  context = await browser.newContext(quiet)
  page = await context.newPage()
  await page.goto(web.origin + game)
  await until(async () => (await state(page)).caches['play-land-v1']?.length >= 4)
  await page.reload()
  check('옛 판은 허브의 서비스 워커 아래에 있다', (await state(page)).controller === at + 'sw.js')
  web.files = now
  await page.goto(web.origin + game)
  check('허브의 저장본이 있어도 새 판이 열린다', await opens(page))
  v = await until(() => full(page))
  check('새 판은 제 서비스 워커로 옮겨 온다', !!v && v.scopes.length === 2, JSON.stringify(v?.scopes))
  check('허브의 저장본은 건드리지 않는다', v?.caches['play-land-v1']?.includes(at + 'other.webp') && v.caches['play-land-v1'].includes(at))
  web.down = true
  await page.goto(web.origin + game)
  check('서버가 없어도 새 판이 열린다', await opens(page))
  await page.goto(web.origin + at)
  check('허브도 서버 없이 그대로 열린다', (await page.title()) === '허브')
  web.down = false
  // 허브를 다시 열어도 게임의 저장은 남는다.
  await page.goto(web.origin + at)
  await page.waitForTimeout(800)
  check('허브가 게임의 저장을 지우지 않는다', (await state(page)).caches['kipsi-app-1']?.length >= all.length)
  await context.close()

  // 4. 데이터 절약 모드. 게임이 부른 것만 담고 더 받지 않는다.
  web.age = 600
  web.log = []
  context = await browser.newContext(quiet)
  await context.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }))
  page = await context.newPage()
  await page.goto(web.origin + game)
  await opens(page)
  const asked = await until(() => page.evaluate(() => Object.values(gallery).every((p) => !p.src || p.complete) && navigator.serviceWorker.controller && Object.values(gallery).filter((p) => p.src).length))
  await page.waitForTimeout(2500)
  const got = new Set(web.log.filter((p) => p.endsWith('.webp'))).size
  check('데이터 절약 모드에서는 게임이 부른 그림만 받는다', got < all.filter((p) => p.endsWith('.webp')).length && got <= asked + 1, `${got} / 부른 것 ${asked} / 전체 ${all.filter((p) => p.endsWith('.webp')).length}`)
  await context.close()
  web.close()
  rmSync(base, { recursive: true, force: true })
}

try {
  for (const [name, work] of [['저장', saving], ['권하기', asking], ['앱', living]]) if (!only || only === name) await work()
} finally {
  await browser.close()
}
if (failed.length) stop(`저장과 앱: ${failed.length}가지가 틀렸다`)
console.log('저장과 앱: 모두 맞다')
process.exit(0)
