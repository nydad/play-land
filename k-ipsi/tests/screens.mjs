// 이야기와 할 일 화면을 하나씩 다 열어, 가로로 넘치거나 고를 단추가 화면 아래로 밀리는 곳을 찾는다.
//   node tests/screens.mjs
//     --only 휴대폰   한 크기만 (PC 또는 휴대폰)
//     --id a-chongmu  이야기 하나만. --shots 와 같이 쓰면 그 화면을 찍는다
//     --shots 폴더    걸린 화면을 찍어 둔다
//     --slack 120     휴대폰에서 이만큼까지는 밀어서 봐도 된다고 본다
// smoke 는 살다가 만난 화면만 본다. 여기서는 사는 일을 건너뛰고 화면만 전부 편다.
import { resolve } from 'node:path'
import { launch, serve, sizes, watch } from './browser.mjs'
import { flaws, stop } from './kit.mjs'

const has = (flag) => process.argv.includes(flag),
  after = (flag) => (has(flag) ? process.argv[process.argv.indexOf(flag) + 1] || '' : '')
const names = Object.keys(sizes).filter((n) => !has('--only') || n === after('--only')),
  slack = Number(after('--slack')) || 120,
  shots = after('--shots') && resolve(after('--shots')),
  began = Date.now()
if (!names.length) stop(`--only 뒤에는 ${Object.keys(sizes).join(', ')} 가운데 하나를 적는다.`)

// 페이지 안에서 한 집을 끝까지 굴리며 달마다 상태를 떠 둔다. 할 일은 처음 만난 자리를 기억한다.
function prepare() {
  const months = {},
    kinds = {},
    z = startFamily({ name: '하람', girl: 1, mom: 1 }, 20260302)
  while (z.turn < 120 && !z.end) {
    const item = current(z)
    if (!item) {
      if (z.week === 0) months[z.turn] = structuredClone(z)
      weekTick(z)
      continue
    }
    if (item.kind !== 'story') kinds[item.kind] ||= structuredClone(z)
    months[z.turn] ||= structuredClone(z)
    if (item.kind === 'end') break
    autoItem(z, item, plainPolicy)
  }
  // 화면만 볼 것이므로 저장도 소리도 저절로 넘어가는 일도 없게 한다.
  save = () => {}
  flow.playing = false
  window['시험 자리'] = { months, kinds }
  return {
    stories: [...storyBook().all.values()].map((e) => {
      const at = [e.at || e.from || []].flat()[0]
      return [e.id, at ? turnOf(at) : e.months ? 60 + ((e.months[0] + 9) % 12) : 60]
    }),
    kinds: Object.keys(kinds),
  }
}
// 화면 하나를 펴고 잰다. pick 이 있으면 그것을 고른 뒤의 결과 화면을 잰다.
function open([kind, id, turn, pick]) {
  const { months, kinds } = window['시험 자리'],
    near = Object.keys(months).reduce((a, b) => (Math.abs(b - turn) < Math.abs(a - turn) ? b : a))
  s = structuredClone(kind === 'story' ? months[near] : kinds[kind])
  if (kind === 'story') {
    s.turn = turn
    s.queue = [{ kind, id, week: s.week }]
  }
  view = 'game'
  render()
  let picks = 0
  if (kind === 'story') {
    const v = openStory(s, s.queue[0])
    picks = v.picks.map((p) => !p.why)
    if (pick != null) pickStory(s.queue[0], v, pick)
  }
  document.getElementById('book').classList.add('fl-all')
  fitStage()
  const width = innerWidth,
    over = document.documentElement.scrollWidth - width,
    under = [...document.querySelectorAll('#under button, #paper button')].filter((n) => n.offsetHeight && (view === 'story' ? n.closest('#under') : true))
  const last = under.at(-1)?.getBoundingClientRect().bottom ?? 0
  const outside = [...document.querySelectorAll('#book *')].filter((n) => {
    const box = n.getBoundingClientRect()
    return box.width && (n.tagName === 'BUTTON' || n.children.length === 0) && n.textContent.trim() && (box.right > width + 2 || box.left < -2) && !n.closest('[aria-hidden="true"]')
  })
  return {
    over,
    below: Math.round(last - innerHeight),
    picks,
    text: document.getElementById('book').innerText,
    outside: outside.slice(0, 3).map((n) => n.textContent.trim().slice(0, 18)),
  }
}

const server = await serve(),
  browser = await launch()
let broken = 0
try {
  for (const name of names) {
    const w = await watch(browser, name, { shots }),
      { page } = w,
      far = []
    let seen = 0
    await page.goto(server.url)
    await page.waitForTimeout(600)
    // 펴자마자 재므로 움직이는 효과를 꺼 둔다.
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important }' })
    const { stories, kinds } = await page.evaluate(prepare)
    const check = async (kind, id, turn, pick = null) => {
      const label = (id || kind) + (pick == null ? '' : ` 선택 ${pick + 1} 뒤`)
      w.at(label)
      let r
      try {
        r = await page.evaluate(open, [kind, id, turn, pick])
      } catch (error) {
        w.wrong('화면을 펴다 오류: ' + String(error.message).split('\n')[0])
        return []
      }
      seen++
      for (const flaw of flaws(r.text || '-')) w.wrong('화면에 ' + flaw)
      if (r.over > 1) w.wrong(`가로로 ${r.over}px 넘친다`)
      if (r.outside.length) w.wrong(`화면 밖으로 나간 글: ${r.outside.join(' / ')}`)
      if (r.below > (name === 'PC' ? 4 : slack)) far.push([r.below, label])
      if (shots && (has('--id') || r.over > 1 || r.outside.length || r.below > 160)) await w.shoot(label)
      return r.picks || []
    }
    for (const [id, turn] of stories) {
      if (has('--id') && id !== after('--id')) continue
      const picks = await check('story', id, turn)
      for (let i = 0; i < picks.length; i++) if (picks[i]) await check('story', id, turn, i)
    }
    if (!has('--id')) for (const kind of kinds) await check(kind, '', 0)
    console.log(`\n${name} ${w.size.width}x${w.size.height}: 화면 ${seen}장 (이야기 ${has('--id') ? 1 : stories.length}개, 할 일 ${kinds.length}가지)`)
    if (w.faults.size) {
      broken += w.faults.size
      console.log(`  고칠 것 ${w.faults.size}가지`)
      w.faults.print(40)
    }
    far.sort((a, b) => b[0] - a[0])
    if (far.length) console.log(`  마지막 단추가 화면 아래로 밀린 것 ${far.length}장: ` + far.slice(0, 40).map(([n, label]) => `${label} ${n}px`).join(', '))
    await w.context.close()
  }
} finally {
  await browser.close()
  server.close()
}
console.log(`\n${((Date.now() - began) / 1000).toFixed(0)}초 · ` + (broken ? `고칠 것 ${broken}가지` : '넘치거나 깨진 화면이 없다.'))
if (broken) process.exitCode = 1
