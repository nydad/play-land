// 스토어에 올릴 화면 그림을 게임을 실제로 열어 찍는다. 게임이 바뀌면 다시 돌리기만 하면 된다. npm install 을 먼저 한다.
//   node tools/store_shots.mjs [--only 1,3]
//   node tools/store_shots.mjs --review   출시 검토용 세 벌. 기존 스토어 그림은 덮어쓰지 않는다
//     build/out/store/google-1.jpg ~ google-8.jpg   1080x1920, 구글 플레이
//     build/out/store/apple-1.jpg ~ apple-8.jpg     1206x2622, 앱스토어 6.3형
//     store/feature.jpg                             1024x500, 구글 플레이의 가로 그림
//   node tools/store_shots.mjs --only 0       가로 그림만 만든다
//   node tools/store_shots.mjs --text         store/등록글.md 의 글자 수가 스토어 한도 안인지 센다
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { home } from '../build/web.mjs'

if (process.argv.includes('--text')) {
  const text = readFileSync(join(home, 'store/등록글.md'), 'utf8'),
    [google, apple] = text.split('## 앱스토어'),
    part = (from, name) => from.split(`### ${name}\n`)[1]?.split(/\n#{2,3} /)[0].trim() ?? ''
  let bad = 0
  for (const [name, body, most] of [
    ['구글 이름', part(google, '앱 이름'), 30],
    ['구글 짧은 설명', part(google, '짧은 설명'), 80],
    ['구글 긴 설명', part(google, '긴 설명'), 4000],
    ['애플 이름', part(apple, '이름'), 30],
    ['애플 부제', part(apple, '부제'), 30],
    ['애플 프로모션 텍스트', part(apple, '프로모션 텍스트'), 170],
    ['애플 키워드', part(apple, '키워드'), 100],
    ['애플 심사 메모', part(apple, '심사하는 분께 (Review Notes)'), 4000],
  ]) {
    const n = [...body].length,
      ok = n > 0 && n <= most
    if (!ok) bad++
    console.log(`${ok ? '○' : '✕'} ${name} ${n}/${most}`)
  }
  process.exit(bad ? 1 : 0)
}
const { done, phone } = await import('../tests/phone.mjs')

// [윗줄, 아랫줄, 화면을 펴는 일]. 부모가 고민하는 장면을 앞에 둔다. 아이만 크게 나오는 그림은 앞에 두지 않는다.
const review = process.argv.includes('--review')
const scenes = review ? [
  ['수행평가 점수를 보려면', '약속부터 하래요', 'story:b-table'],
  ['앞으로 세 달,', '무엇을 밀어줄까요?', 'season'],
  ['수시 원서 여섯 장,', '어디에 써 볼까요?', 'apply'],
  ['세 달이 지났어요', '아이와 통장은 어때요?', 'recap'],
  ['모처럼 떠난 바다에', '사흘 내내 비 예보', 'story:w-trip-rain'],
  ['한 장씩 뒤집을 때마다', '같이 떨리는 시험지', 'marks'],
  ['한 해가 지나면', '이만큼 자랐어요', 'yearend'],
  ['초5부터 함께한 8년', '아이는 뭘 기억할까요?', 'ending'],
] : [
  ['할머니 전화가 왔어요', '어떻게 할지는 내가 골라요', 'story:a-game-pay'],
  ['세 달 뒤에', '무엇이 달라졌는지 봐요', 'recap'],
  ['세 달에 한 번,', '어떻게 키울지 정해요', 'season'],
  ['평범한 날은', '한 줄씩 지나가요', 'flow'],
  ['고3 가을,', '대학 원서를 써요', 'apply'],
  ['시험 점수는', '한 과목씩 확인해요', 'marks'],
  ['한 학년이 끝나면', '아이 키부터 재 봐요', 'yearend'],
  ['8년이 지나면', '졸업하는 날이 와요', 'ending'],
]
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',').map(Number) : scenes.map((_, i) => i + 1),
  out = join(home, review ? 'build/out/review' : 'build/out/store')
mkdirSync(out, { recursive: true })

// 페이지 안에서 돈다. 여러 집을 졸업까지 굴려 화면마다 쓸 자리를 하나씩 모은다.
function collect() {
  const spots = (window.spots = {})
  for (let i = 0; i < 6 && !spots.ending; i++) {
    const z = startFamily({ name: '서윤', girl: 1, mom: 1, diff: 1, area: 2 }, 20260302 + i * 7)
    while (!z.end) {
      const item = current(z)
      if (!item) {
        // 평범한 날이라고 적으니 큰일이 없는 집을 고른다.
        if (year(z) >= 3 && !z.affair && z.부부 > 45 && z.현금 > 0) spots.flow ||= structuredClone(z)
        weekTick(z)
        continue
      }
      const y = year(z)
      if (item.kind === 'season') {
        spots.season ||= structuredClone(z)
        // 두 번째부터는 지난 세 달의 결과가 먼저 나온다.
        if (y === 5) spots.recap ||= structuredClone(z)
      }
      if (item.kind === 'marks' && y === 6) spots.marks ||= structuredClone(z)
      if (item.kind === 'yearend' && y === 3) spots.yearend ||= structuredClone(z)
      if (item.kind === 'apply') {
        spots.apply ||= structuredClone(z)
        for (const c of [...colleges].sort((a, b) => Math.abs(earlyScore(z, a) - a.bar) - Math.abs(earlyScore(z, b) - b.bar))) if (!canApply(z, c.id)) z.picks.push(c.id)
        z.scoreFreeze = freezeApplication(z)
      }
      if (item.kind === 'exam') z.sat = csat(z)
      if (item.kind === 'regular') {
        for (const c of [...colleges].sort((a, b) => Math.abs(regularScore(z, a) - a.cut) - Math.abs(regularScore(z, b) - b.cut))) if (validRegular(z, [...z.regular, c.id])) z.regular.push(c.id)
        z.winterFreeze = freezeRegular(z)
      }
      if (item.kind === 'decisions') {
        captureOffers(z, !!item.regular)
        if (z.offers.length) z.registered = z.offers[0]
      }
      if (item.kind === 'end') {
        if (z.registered == null) break
        z.queue.shift()
        if (enroll(z, z.registered)) spots.ending ||= structuredClone(z)
        break
      }
      autoItem(z, item, plainPolicy)
    }
  }
  save = () => {}
  return Object.keys(spots)
}
async function stage(what) {
  const [kind, id] = what.split(':')
  // 결말을 펴면 앨범에 남아 다음 그림이 2회차로 바뀐다.
  for (const k of Object.keys(localStorage)) if (!/shop|copy/.test(k)) localStorage.removeItem(k)
  flowClear()
  flow.lines = []
  if (id === 'b-table' || id === 'w-trip-rain') {
    // 실제 사건과 선택지 그대로, 남·녀 아이와 보호자 두 조합을 보여 준다.
    s = id === 'b-table' ? startFamily({ name: '준호', girl: 0, mom: 0, diff: 1, area: 4 }, 77) : structuredClone(spots.season)
    s.turn = id === 'b-table' ? 56 : 53 // 중1 11월과 8월
    s.week = 1
    if (id === 'w-trip-rain') s.holiday = { kind: 4, turn: s.turn, title: '가족 여행' }
    // 작은 일을 맡겨 두는 설정에서도 ‘내가 볼게’로 여는 실제 선택 화면을 찍는다.
    s.queue = [{ kind: 'story', id, week: s.week, mine: true }]
  } else if (id) {
    s = structuredClone(spots.season)
    s.turn = 40
    s.현금 = 620
    s.queue = [{ kind: 'story', id, week: s.week }]
  } else s = structuredClone(spots[kind])
  if (!s) return `${kind} 자리를 찾지 못했다`
  flow.playing = kind === 'flow'
  // 처음 하는 사람에게만 나오는 설명 대신 평범한 한 주를 찍는다.
  if (kind === 'flow') put(lessonKey, 2)
  view = 'game'
  if (kind === 'ending') endingView()
  else render()
  return ''
}
const { page, errors } = await phone('store', { account: ['remove_ads', 'full_game'], size: { width: 400, height: 720 }, scale: 2.5 })
const got = only.some(Boolean) ? await page.evaluate(collect) : []
if (review) {
  await page.evaluate(() => artLoad(['moments6']))
  await page.waitForFunction(() => !!gallery.moments6?.naturalWidth && document.fonts.status === 'loaded', null, { timeout: 60000 })
}
const shots = []
for (const [size, view] of [
  ['google', { width: 400, height: review ? 768 : 720 }],
  ['apple', { width: 400, height: review ? 868 : 880 }],
]) {
  // 결말 화면은 크기가 바뀌면 조금 뒤에 다시 그린다. 그걸 기다렸다가 다음 집을 연다.
  await page.setViewportSize(view)
  await page.waitForTimeout(500)
  for (const n of only.filter(Boolean)) {
    const [top, low, what] = scenes[n - 1]
    if (review && size === 'google') await page.setViewportSize(what.startsWith('story') ? { width: 400, height: 880 } : view)
    const wrong = await page.evaluate(stage, what)
    if (wrong) throw Error(`${n}번 그림: ${wrong}. 모은 자리: ${got.join(', ')}`)
    await page.waitForTimeout(1800)
    // 긴 이야기는 다 읽고 한 번 눌러야 보기가 올라온다.
    if (what.startsWith('story')) await page.evaluate(() => flow.step === 'read' && storyTap(true))
    if (review && what.startsWith('story')) {
      const choices = page.locator('#under .fl-pick')
      await choices.first().waitFor({ state: 'visible' })
      // ‘이어서 가요’ 화면이나 하단 보기가 잘린 채로 상품 소개에 들어가지 않게 한다.
      const state = await page.evaluate(() => [current(s)?.id, $('under').querySelectorAll('.fl-pick').length, $('caption').innerText])
      const expected = what === 'story:b-table' ? 2 : 3
      if (state[0] !== what.split(':')[1] || state[1] !== expected) throw Error(`${n}번의 선택지를 기다려야 한다. ${state}`)
    }
    // 아이가 하고 싶은 대학을 말하는 장면을 넘기면 원서 쓰는 화면이다.
    if (what === 'apply')
      for (let i = 0; i < 4 && (await page.locator('#under button, #paper button', { hasText: /^다음$/ }).count()); i++) {
        await page.locator('#under button, #paper button', { hasText: /^다음$/ }).first().click()
        await page.waitForTimeout(700)
      }
    // 다시 켠 집은 어디부터인지 먼저 알려 준다. 그 한 줄을 넘기고 다음 줄을 찍는다.
    if (what === 'flow') {
      for (let i = 0; i < 6 && (await page.evaluate(() => /이어서 가요/.test(document.body.innerText))); i++) {
        await page.evaluate(() => [...document.querySelectorAll('#under button')].find((b) => b.offsetHeight && b.innerText.trim() === '다음')?.click())
        await page.waitForTimeout(1500)
      }
      // 위에 붙은 쪽지는 눌러야 떨어진다. 그림을 가려서 떼고 찍는다.
      for (let i = 0; i < 3; i++) {
        await page.waitForTimeout(1500)
        await page.evaluate(() => document.querySelector('#stamp .fl-slip')?.click())
      }
      await page.waitForFunction(() => ![...document.querySelectorAll('#stamp .fl-slip')].some((v) => +getComputedStyle(v).opacity), null, { timeout: 5000 }).catch(() => {})
    }
    // 점수를 보기 전에 한마디를 고르면 네 장이 뒤집히고 한 장이 남는다.
    if (what === 'marks' && (await page.locator('.ed-say').count())) {
      await page.locator('#under button', { has: page.locator('.ed-say') }).first().click()
      await page.waitForFunction(() => /시험지 뒤집기/.test(document.querySelector('#under')?.innerText || ''), null, { timeout: 15000 }).catch(() => {})
    }
    if (what === 'yearend') await page.waitForTimeout(1500)
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForTimeout(600)
    if (review && what.startsWith('story')) {
      // 스크롤 위치와 하단 고정 영역이 확정된 뒤, 각 보기의 위와 아래가 모두 터치 가능한지 본다.
      await page.waitForFunction(() => {
        const buttons = [...document.querySelectorAll('#under .fl-pick')]
        return scrollY === 0 && buttons.length > 0 && buttons.every((b) => {
          const box = b.getBoundingClientRect()
          return box.y >= 0 && box.height > 0 && box.bottom <= innerHeight &&
            [box.y + 4, box.bottom - 4].every((y) => b.contains(document.elementFromPoint(box.x + box.width / 2, y)))
        })
      }, null, { timeout: 10000 })
    }
    const picture = (await page.screenshot()).toString('base64')
    shots.push([`${size}-${n}.jpg`, size, top, low, picture])
    if (review && size === 'apple') shots.push([`apple-large-${n}.jpg`, 'apple-large', top, low, picture])
  }
}
// 글씨를 얹어 스토어 크기에 맞춘다. 애플은 투명한 칸이 있는 PNG 를 받지 않아서 JPG 로 만든다. 글씨는 게임 글꼴로 그린다.
async function frame([size, top, low, shot]) {
  const [w, h, band] = size === 'google' ? [1080, 1920, 268] : size === 'apple-large' ? [1320, 2868, 360] : [1206, 2622, 330],
    c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
    g = c.getContext('2d', { alpha: false }),
    i = new Image()
  i.src = 'data:image/png;base64,' + shot
  await i.decode()
  await document.fonts.load('700 72px Gal', top + low)
  g.fillStyle = '#262340'
  g.fillRect(0, 0, w, h)
  g.textAlign = 'center'
  const px = size === 'google' ? 70 : size === 'apple-large' ? 88 : 80
  g.font = `700 ${px}px Gal`
  if (Math.max(g.measureText(top).width, g.measureText(low).width) > w - 54) throw Error('문구가 너무 길다. ' + top)
  g.fillStyle = '#fff4d7'
  g.fillText(top, w / 2, band * 0.42)
  g.fillStyle = '#ffd34f'
  g.fillText(low, w / 2, band * 0.42 + px * 1.3)
  const k = Math.min((w - 72) / i.width, (h - band - 36) / i.height),
    [iw, ih] = [i.width * k, i.height * k],
    [x, y] = [(w - iw) / 2, band + (h - band - 36 - ih) / 2]
  g.fillStyle = '#fff4d7'
  g.fillRect(x - 6, y - 6, iw + 12, ih + 12)
  g.imageSmoothingQuality = 'high'
  g.drawImage(i, x, y, iw, ih)
  return c.toDataURL('image/jpeg', 0.94).split(',')[1]
}
for (const [name, ...v] of shots) writeFileSync(join(out, name), Buffer.from(await page.evaluate(frame, v), 'base64'))
// 가로 그림. 부모가 식탁에 앉은 그림(store/art/feature.webp)을 반으로 줄이고, 비워 둔 왼쪽에 첫 화면의 로고를 놓는다.
await page.setViewportSize({ width: 1280, height: 800 })
await page.reload()
await page.waitForSelector('.st-logo canvas')
await page.waitForTimeout(3500)
const feature = await page.evaluate(
  async (drawn) => {
    const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 500 }),
      g = c.getContext('2d', { alpha: false }),
      i = new Image(),
      logo = document.querySelector('.st-logo canvas'),
      w = 400,
      h = (logo.height * w) / logo.width
    i.src = drawn
    await i.decode()
    g.imageSmoothingQuality = 'high'
    g.drawImage(i, 0, 0, 1024, 500)
    // 식탁 위, 창 높이의 한가운데에 둔다.
    g.drawImage(logo, 48, 186 - h / 2, w, h)
    return c.toDataURL('image/jpeg', 0.94).split(',')[1]
  },
  'data:image/webp;base64,' + readFileSync(join(home, 'store/art/feature.webp')).toString('base64'),
)
const banner = review ? join(out, 'feature.jpg') : join(home, 'store/feature.jpg')
writeFileSync(banner, Buffer.from(feature, 'base64'))
await done(true)
if (errors.length) {
  console.log('찍는 동안 난 오류: ' + errors.join(' | '))
  if (review) process.exitCode = 1
}
console.log(`화면 그림 ${shots.length}장을 ${out} 에, 가로 그림을 ${banner} 에 만들었다.`)
