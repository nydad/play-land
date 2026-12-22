// 처음 온 사람처럼 게임을 켜서 몇 달을 살아 본다. 게임 규칙은 모르고, 눈에 보이는 단추만 누른다.
//   node tests/smoke.mjs [달 수=12]
//     --from 고3-6    시작 화면을 건너뛰고 그달부터. 그 앞은 셈으로만 빨리 지나간다
//     --only 휴대폰   한 크기만 (PC 또는 휴대폰). 보통은 둘을 나란히 돌린다
//     --seconds 55    이만큼 지나면 간 데까지만 보고 끝낸다
//     --seed 3        다른 집, 다른 손버릇으로
//     --built         빌드한 결과물로. 내용 보안 규칙까지 함께 본다
//     --site          허브에 올릴 모양으로. 게임 목록으로 돌아가는 링크까지 함께 본다
//     --url 주소      이미 떠 있는 게임으로
//     --shots 폴더    지나가는 화면을 찍어 둔다
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from '../web.mjs'
import { launch, player, serve, sizes, watch } from './browser.mjs'
import { countArg, stop } from './kit.mjs'

const has = (flag) => process.argv.includes(flag),
  after = (flag) => (has(flag) ? process.argv[process.argv.indexOf(flag) + 1] || '' : '')
const months = countArg(12),
  from = after('--from'),
  seed = Number(after('--seed')) || 1,
  began = Date.now(),
  limit = (Number(after('--seconds')) || 55) * 1000,
  shots = after('--shots') && resolve(after('--shots')),
  names = Object.keys(sizes).filter((n) => !has('--only') || after('--only') === n)
if (!names.length) stop(`--only 뒤에는 ${Object.keys(sizes).join(', ')} 가운데 하나를 적는다.`)

// 띄울 폴더를 정한다. 빌드한 것으로 볼 때는 임시 폴더에 만들고 끝나면 지운다.
const temp = join(tmpdir(), 'k-ipsi-smoke-' + process.pid)
async function open() {
  if (after('--url')) return { url: after('--url'), blanks: new Set(), close() {} }
  if (!has('--built') && !has('--site')) return serve()
  const site = has('--site')
  build({ out: join(temp, 'k-ipsi'), site })
  // 허브 빌드가 나중에 넣는 파일의 자리를 잡아 둔다.
  if (site)
    for (const file of ['sw.js', 'icon.svg', 'index.html', 'k-ipsi/manifest.webmanifest', 'k-ipsi/apple-touch-icon.png'])
      writeFileSync(join(temp, file), file.endsWith('manifest') ? '{}' : '')
  const server = await serve(temp)
  return { ...server, url: server.url + 'k-ipsi/' }
}

// 지금 어디에 서 있는지. 이 시험이 게임 안에서 들여다보는 곳은 여기와 flow 뿐이다.
const stand = (page) =>
  page.evaluate(() => {
    if (!s) return { view, turn: -1 }
    const item = current(s)
    return {
      view,
      turn: s.turn,
      week: s.week,
      left: s.queue.length,
      kind: item?.kind || '',
      id: item?.id || '',
      stamp: stamp(s),
      end: !!s.end,
      playing: flow.playing,
    }
  })
const listOf = async (p) => (await p.buttons()).map((b) => `'${b.text.slice(0, 16)}'`).join(' ') || '없음'

// 시작 화면에서 이름을 짓고 첫날까지 간다.
async function begin(w, p) {
  const { page } = w
  await w.inspect()
  await w.shoot('시작')
  const start = page.getByRole('button', { name: /처음부터|새로 시작|새 가족/ }).first()
  if (!(await start.isVisible().catch(() => false))) return w.wrong('시작 화면에 새로 시작하는 단추가 없다. 보이는 단추: ' + (await listOf(p)))
  await start.click()
  let named = false
  for (let i = 1; i <= 40; i++) {
    const at = await stand(page)
    if (at.turn >= 0 && at.view !== 'start') {
      const child = await page.evaluate(() => s.name)
      if (!named) w.wrong('아이 이름을 짓는 자리가 없었다')
      else if (child !== '하람') w.wrong(`이름 칸에 '하람'을 썼는데 아이 이름이 '${child}' 이다`)
      return
    }
    w.at('우리 집 만들기')
    const box = page.getByRole('textbox').first()
    if (!named && (await box.isVisible().catch(() => false))) {
      await box.fill('하람')
      named = true
    }
    await page.waitForTimeout(350)
    await w.inspect()
    await w.shoot('만들기-' + i)
    await p.press(/할게요|다음|시작|좋아|이대로|계속|들어|정했어/)
    await page.waitForTimeout(150)
  }
  w.wrong('시작 화면에서 게임으로 들어가지 못했다. 보이는 단추: ' + (await listOf(p)))
}
// 흐르는 날의 단추가 제 일을 하는지. 멈추면 정말 멈추는지, 수첩과 저녁표를 열었다 닫을 수 있는지 본다.
async function controls(w) {
  const { page } = w,
    button = (name) => page.getByRole('button', { name, exact: true }).first(),
    shown = (b) => b.isVisible().catch(() => false)
  if (!(await shown(button('멈춤')))) return w.wrong('흐르는 날에 멈춤 단추가 없다')
  await button('멈춤').click()
  const one = await stand(page)
  await page.waitForTimeout(700)
  const two = await stand(page)
  if (two.playing) w.wrong('멈춤을 눌러도 멈추지 않는다')
  else if (one.turn !== two.turn || one.week !== two.week || one.view !== two.view) w.wrong('멈춤을 눌렀는데 날짜가 계속 흐른다')
  await w.inspect()
  await w.shoot('흐르는-날')
  for (const name of ['수첩', '저녁 바꾸기']) {
    if (!(await shown(button(name)))) {
      w.hint(`'${name}' 단추가 없다`)
      continue
    }
    w.at(name)
    await button(name).click()
    const pop = page.getByRole('dialog')
    await page.waitForTimeout(350)
    if (!(await shown(pop))) {
      w.wrong(`'${name}' 을 눌러도 아무것도 열리지 않는다`)
      continue
    }
    await w.inspect()
    await w.shoot(name)
    // 갈피가 있으면 하나씩 넘겨 본다.
    const tabs = pop.locator('[role=tab], [aria-pressed]')
    for (let i = 1; name === '수첩' && i < Math.min(6, await tabs.count()); i++) {
      await tabs.nth(i).click()
      await page.waitForTimeout(300)
      await w.inspect()
      await w.shoot(`${name}-${i + 1}`)
    }
    await page.keyboard.press('Escape')
    await page.waitForTimeout(80)
    if (await shown(pop)) w.wrong(`'${name}' 이 닫히지 않는다`)
  }
  if (await shown(button('흐르기'))) await button('흐르기').click()
  else w.wrong('멈춘 뒤에 다시 흐르게 하는 단추가 없다')
  if (!(await stand(page)).playing) w.wrong('흐르기를 눌러도 다시 흐르지 않는다')
}
// 단추를 다 살펴본 뒤로는 기다리는 시간을 당긴다. 셈과 순서는 그대로다.
const hurry = (page) =>
  page.evaluate(() => {
    flow.warp = 0.06
    flow.speed = 3
  })
// 날짜가 흐르게 두고, 멈추면 고른다. 목표한 달이나 졸업까지 간다. 갇히면 false 를 돌려준다.
async function live(w, p, until, share, stops) {
  const { page } = w,
    shown = new Map()
  let last = '',
    step = 0,
    moved = Date.now()
  for (;;) {
    const at = await stand(page)
    if (at.end || at.turn >= until || Date.now() - began > limit * share) return true
    const sign = [at.turn, at.week, at.left, at.kind, at.id].join()
    if (sign !== last) {
      if (at.kind) stops[at.kind] = (stops[at.kind] || 0) + 1
      last = sign
      step = 0
      moved = Date.now()
      p.forget()
    }
    const label = at.kind || '흐르는 날'
    w.at(`${at.stamp} ${label}${at.id ? ' ' + at.id : ''}`)
    if (Date.now() - moved > 25000 || step > 90) {
      w.wrong(`'${label}' 화면에서 빠져나오지 못했다. 보이는 단추: ` + (await listOf(p)))
      await w.shoot('갇힌-곳')
      return false
    }
    if (at.view === 'flow') {
      if (!w.checked) {
        w.checked = true
        await controls(w)
        await hurry(page)
      }
      await page.waitForTimeout(50)
      continue
    }
    const list = await p.choices()
    // 누를 것이 없으면 글이 나오는 중이거나 저절로 넘어가는 중이다. 성급한 사람처럼 글을 눌러 본다.
    if (!list.length && !(await p.buttons()).some((b) => b.inside)) {
      await p.hurry()
      continue
    }
    if (step < 3 || step % 6 === 0) await w.inspect()
    const far = Math.max(...list.map((b) => b.below))
    if (step === 0 && far > 4) w.hint(`${label}: 누를 단추가 화면 아래로 넘친다`, ` ${far}px`)
    // 같은 갈래의 화면은 처음 세 걸음만 찍는다.
    const count = shown.get(label) || 0
    if (shots && count < 3 && count === step) {
      shown.set(label, count + 1)
      await page.waitForTimeout(500)
      await w.shoot(label + (step ? '-' + (step + 1) : ''))
    }
    await p.press()
    step++
    await page.waitForTimeout(40)
  }
}
// 창을 닫았다가 다시 연다. 저장된 자리에서 그대로 이어져야 한다.
async function reopen(w) {
  const { page } = w
  w.at('다시 열기')
  const before = await page.evaluate(() => (save(), JSON.stringify(s)))
  await page.reload()
  await page.waitForTimeout(600)
  await w.inspect()
  await w.shoot('다시-연-첫-화면')
  const resume = page.getByRole('button', { name: /이어하기|이어서/ }).first()
  if (!(await resume.isVisible().catch(() => false))) return w.wrong('다시 열었는데 이어하기 단추가 없다')
  await resume.click()
  const [a, b] = [before, await page.evaluate(() => JSON.stringify(s))].map((t) => JSON.parse(t) || {})
  for (const key of ['name', 'seed', 'turn', 'week', '현금', '신뢰', '수학', 'board'])
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) w.wrong(`다시 열었더니 ${key} 가 달라졌다: ${a[key]} → ${b[key]}`)
  const jobs = (z) => (z.queue || []).map((q) => q.id || q.kind).join()
  if (jobs(a) !== jobs(b)) w.wrong(`다시 열었더니 남은 일이 달라졌다: ${jobs(a)} → ${jobs(b)}`)
}
// 졸업한 뒤의 화면들도 몇 번 넘겨 본다.
async function finale(w, p) {
  const { page } = w
  p.forget()
  for (let i = 1; i <= 14; i++) {
    w.at('졸업 ' + i + '번째 화면')
    await page.waitForTimeout(500)
    await w.inspect()
    await w.shoot('졸업-' + i)
    if (!(await p.press())) await p.hurry()
    const at = await stand(page)
    if (!at.end || at.view === 'start') return
  }
}

async function play(browser, url, name) {
  const w = await watch(browser, name, shots),
    { page } = w,
    p = player(w, seed * 1000 + name.length),
    stops = {}
  // 새 집의 번호는 시계에서 온다. 같은 집을 다시 불러낼 수 있게 시계를 세워 둔다.
  await page.addInitScript((n) => (Date.now = () => 1772323200000 + n), seed)
  await page.goto(url)
  await page.waitForTimeout(700)
  w.at('시작 화면')
  if (has('--site') && !(await page.getByRole('link', { name: /play land/i }).first().isVisible().catch(() => false)))
    w.hint('첫 화면에 게임 목록으로 돌아가는 링크가 보이지 않는다')
  if (from)
    await page.evaluate(
      ([text, n]) => {
        const turn = /^\d+$/.test(text) ? +text : turnOf(text)
        s = startFamily({ name: '하람', girl: n % 2, mom: 1 }, 20260301 + n)
        fastForward(s, turn)
        view = 'game'
        render()
      },
      [from, seed],
    )
  else await begin(w, p)
  const first = await stand(page)
  let line = '시작하지 못했다'
  if (first.turn >= 0) {
    const goal = first.turn + months
    let going = await live(w, p, first.turn + Math.ceil(months / 2), 0.6, stops)
    if (going && !(await stand(page)).end) {
      await reopen(w)
      await hurry(page)
      going = (await stand(page)).turn >= 0 && (await live(w, p, goal, 1, stops))
    }
    const at = await stand(page),
      list = Object.entries(stops).map(([k, n]) => `${k} ${n}`)
    if (going && at.end) await finale(w, p)
    line = `${first.stamp}부터 ${at.stamp || '?'}까지` + (going && !at.end && at.turn < goal ? ` (시간이 다 됐다. ${goal - at.turn}달을 남겼다)` : '')
    if (list.length) line += ' · 멈춘 일 ' + list.join(', ')
  }
  await w.context.close()
  return { ...w, line }
}

mkdirSync(temp, { recursive: true })
let browser, server
try {
  server = await open()
  browser = await launch()
  const all = await Promise.all(names.map((name) => play(browser, server.url, name)))
  let broken = 0
  for (const { name, size, line, faults, hints } of all) {
    console.log(`${name} ${size.width}x${size.height}: ${line}`)
    if (faults.size) {
      broken += faults.size
      console.log(`  고칠 것 ${faults.size}가지`)
      faults.print(30)
    }
    if (hints.size) {
      console.log(`  눈으로 확인할 것 ${hints.size}가지`)
      hints.print(15, '?')
    }
  }
  if (server.blanks.size) console.log('! 아직 없어서 빈 파일로 대신한 것: ' + [...server.blanks].join(', '))
  if (shots) console.log('화면을 찍어 둔 곳: ' + shots)
  console.log(`${((Date.now() - began) / 1000).toFixed(0)}초 · ` + (broken ? `고칠 것 ${broken}가지` : '끝까지 탈 없이 지나갔다.'))
  if (broken) process.exitCode = 1
} finally {
  await browser?.close()
  server?.close()
  rmSync(temp, { recursive: true, force: true })
}
