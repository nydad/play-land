// 이야기와 할 일 화면을 하나씩 다 펴서, 가로로 넘치거나 고를 단추가 화면 아래로 밀리는 곳을 찾는다.
//   node tests/screens.mjs
//     --only 휴대폰      한 크기만 (PC 또는 휴대폰)
//     --id a-chongmu,h-teach   이 이야기만
//     --shots 폴더       걸린 화면을 찍어 둔다. --id 와 같이 쓰면 걸리지 않아도 찍는다
//     --slack 120        휴대폰에서 이만큼까지는 밀어서 봐도 된다고 본다
//     --seconds 55       이만큼 지나면 편 데까지만 보고 끝낸다
// smoke 는 살다가 만난 화면만 본다. 여기서는 사는 일을 건너뛰고 화면만 전부 편다.
import { resolve } from 'node:path'
import { launch, serve, sizes, watch } from './browser.mjs'
import { flaws, stop } from './kit.mjs'

const has = (flag) => process.argv.includes(flag),
  after = (flag) => (has(flag) ? process.argv[process.argv.indexOf(flag) + 1] || '' : '')
const names = Object.keys(sizes).filter((n) => !has('--only') || n === after('--only')),
  only = after('--id').split(',').filter(Boolean),
  slack = Number(after('--slack')) || 120,
  shots = after('--shots') && resolve(after('--shots')),
  limit = (Number(after('--seconds')) || 55) * 1000,
  began = Date.now()
if (!names.length) stop(`--only 뒤에는 ${Object.keys(sizes).join(', ')} 가운데 하나를 적는다.`)

// 페이지 안에서 한 집을 끝까지 굴리며 달마다 상태를 떠 둔다. 할 일은 처음 만난 자리를 기억한다.
// 펼 것의 목록을 돌려준다. 이야기는 고르기 전과, 가장 길게 이어지는 선택지를 고른 뒤를 본다.
function prepare(only) {
  const months = {},
    kinds = {},
    z = startFamily({ name: '하람', girl: 1, mom: 1 }, 20260302)
  while (z.turn < 120 && !z.end) {
    const item = current(z)
    months[z.turn] ||= structuredClone(z)
    if (!item) {
      weekTick(z)
      continue
    }
    if (item.kind !== 'story') kinds[item.kind] ||= structuredClone(z)
    if (item.kind === 'end') break
    autoItem(z, item, plainPolicy)
  }
  // 화면만 볼 것이므로 저장도 저절로 넘어가는 일도 없게 한다.
  save = () => {}
  flow.playing = false
  window['시험 자리'] = { months, kinds }
  const list = []
  for (const e of storyBook().all.values()) {
    if (only.length && !only.includes(e.id)) continue
    const at = [e.at || e.from || []].flat()[0],
      turn = at ? turnOf(at) : e.months ? 60 + ((e.months[0] + 9) % 12) : 60,
      long = e.pick.map((p) => String(p.then).length)
    list.push({ id: e.id, turn }, { id: e.id, turn, pick: long.indexOf(Math.max(...long)) })
  }
  return only.length ? list : [...list, ...Object.keys(kinds).map((kind) => ({ kind }))]
}
// 화면을 차례로 펴고 잰다.
function open(list) {
  const { months, kinds } = window['시험 자리'],
    book = document.getElementById('book')
  return list.map(({ id, kind, turn, pick }) => {
    try {
      s = structuredClone(kind ? kinds[kind] : months[turn] || months[Object.keys(months).at(-1)])
      if (id) {
        s.turn = turn
        s.현금 = Math.max(s.현금, 2000)
        s.queue = [{ kind: 'story', id, week: s.week }]
      }
      view = 'game'
      render()
      if (pick != null) pickStory(s.queue[0], openStory(s, s.queue[0]), pick)
      if (pick != null && view === 'story' && !document.querySelector('.fl-result')) return { skip: true }
      book.classList.add('fl-all')
      fitStage()
      const width = innerWidth,
        ends = [...document.querySelectorAll(id ? '#under button' : '#under button, #paper button')].filter((n) => n.offsetHeight),
        parts = [...book.querySelectorAll('button, p, b, span, small, h2, li, q, i')].filter((n) => {
          const box = n.getBoundingClientRect()
          return box.width > 1 && (box.right > width + 2 || box.left < -2) && n.innerText?.trim() && !n.closest('[aria-hidden="true"]')
        })
      return {
        over: document.documentElement.scrollWidth - width,
        below: Math.round(Math.max(0, ...ends.map((n) => n.getBoundingClientRect().bottom)) - innerHeight),
        text: book.innerText,
        outside: parts.slice(0, 3).map((n) => n.innerText.trim().slice(0, 18)),
      }
    } catch (error) {
      return { error: String(error.stack || error).split('\n').slice(0, 2).join(' ') }
    }
  })
}

const server = await serve(),
  browser = await launch()
async function sweep(name) {
  const w = await watch(browser, name, { shots }),
    { page } = w,
    far = []
  await page.goto(server.url)
  await page.waitForTimeout(600)
  // 펴자마자 재므로 움직이는 효과를 꺼 둔다.
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important }' })
  const list = await page.evaluate(prepare, only)
  let count = 0
  while (count < list.length && Date.now() - began < limit) {
    const part = list.slice(count, count + 10),
      seen = await page.evaluate(open, part)
    count += part.length
    for (const [k, r] of seen.entries()) {
      const { id, kind, pick } = part[k],
        label = (id || kind) + (pick == null ? '' : ` 선택 ${pick + 1} 뒤`)
      if (r.skip) continue
      w.at(label)
      if (r.error) {
        w.wrong('화면을 펴다 오류: ' + r.error.replaceAll(server.url, ''))
        continue
      }
      for (const flaw of flaws(r.text || '-')) w.wrong('화면에 ' + flaw)
      if (r.over > 1) w.wrong(`가로로 ${r.over}px 넘친다`)
      if (r.outside.length) w.wrong(`화면 밖으로 나간 글: ${r.outside.join(' / ')}`)
      const low = r.below > (name === 'PC' ? 4 : slack)
      if (low) far.push([r.below, label])
      if (shots && (only.length || low || r.over > 1 || r.outside.length)) {
        await page.evaluate(open, [part[k]])
        await page.waitForTimeout(250)
        await w.shoot(label)
      }
    }
  }
  await w.context.close()
  return { ...w, count, left: list.length - count, far: far.sort((a, b) => b[0] - a[0]) }
}
let broken = 0
try {
  for (const { name, size, count, left, far, faults } of await Promise.all(names.map(sweep))) {
    broken += faults.size
    console.log(`${name} ${size.width}x${size.height}: 화면 ${count}장을 폈다.` + (left ? ` 시간이 다 돼 ${left}장을 남겼다 (--seconds 로 늘린다).` : ''))
    if (faults.size) faults.print(40)
    if (far.length) console.log(`? 마지막 단추가 화면 아래로 밀린 것 ${far.length}장: ` + far.slice(0, 30).map(([n, label]) => `${label} ${n}px`).join(', '))
  }
} finally {
  await browser.close()
  server.close()
}
console.log(`${((Date.now() - began) / 1000).toFixed(0)}초 · ` + (broken ? `고칠 것 ${broken}가지` : '넘치거나 깨진 화면이 없다.'))
if (broken) process.exitCode = 1
