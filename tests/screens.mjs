// 이야기와 할 일 화면을 하나씩 다 펴서, 가로로 넘치거나 고를 단추가 화면 아래로 밀리는 곳을 찾는다.
//   node tests/screens.mjs
//     --only 휴대폰      한 크기만. PC, 휴대폰, 낮은PC, 큰PC, 작은휴대폰, 안드로이드휴대폰, 홈화면휴대폰, 폴드가로태블릿, 폴드세로태블릿, 네모폴드태블릿, 네모폴드세로태블릿, 태블릿
//     --id a-chongmu,h-teach   이 이야기만
//     --tasks            이야기 대신 할 일과 놀이를 하나씩 끝까지 해 보며 걸음마다 잰다. --tasks apply,photo 처럼 골라도 된다
//     --shots 폴더       걸린 화면을 찍어 둔다. --id 와 같이 쓰면 걸리지 않아도 찍는다
//     --slack 120        휴대폰에서 이만큼까지는 밀어서 봐도 된다고 본다
//     --seconds 55       이만큼 지나면 편 데까지만 보고 끝낸다
//     --start 1200       앞의 이만큼은 건너뛴다. 시간이 다 돼 남긴 것을 이어서 볼 때 쓴다
//     --seasons          계절 화면만 학년마다 펴서 카드를 고르고 줄을 펼쳐 본다
//     --game 폴더        다른 데 둔 게임으로. 고치기 전 것을 잡아내는지 볼 때 쓴다
// smoke 는 살다가 만난 화면만 본다. 여기서는 사는 일을 건너뛰고 화면만 전부 편다.
import { resolve } from 'node:path'
import { clockwork, hurry, launch, others, player, serve, sizes, survey, watch } from './browser.mjs'
import { office } from './engine.mjs'
import { flaws, stop } from './kit.mjs'

const has = (flag) => process.argv.includes(flag),
  after = (flag) => (has(flag) ? process.argv[process.argv.indexOf(flag) + 1] || '' : '')
const names = has('--only') ? Object.keys({ ...sizes, ...others }).filter((n) => n === after('--only')) : Object.keys(sizes),
  start = Number(after('--start')) || 0,
  seasonsOnly = has('--seasons'),
  only = after('--id').split(',').filter(Boolean),
  tasks = has('--tasks') ? after('--tasks').split(',').filter((k) => k && !k.startsWith('-')) : null,
  slack = Number(after('--slack')) || 120,
  shots = after('--shots') && resolve(after('--shots')),
  limit = (Number(after('--seconds')) || 55) * 1000,
  began = Date.now()
if (!names.length) stop(`--only 뒤에는 ${Object.keys({ ...sizes, ...others }).join(', ')} 가운데 하나를 적는다.`)

// 페이지 안에서 한 집을 끝까지 굴리며 달마다 상태를 떠 둔다. 할 일은 처음 만난 자리를 기억한다.
// 펼 것의 목록을 돌려준다. 이야기는 고르기 전과, 가장 길게 이어지는 선택지를 고른 뒤와, 짝에게 맡겨 둔 때를 본다.
// 앞에서 고른 일 때문에 오는 이야기에는 늘 '…에 고른 것' 줄이 붙으므로, 그 줄을 달고 편다.
function prepare(only) {
  const months = {},
    kinds = {},
    terms = {},
    z = startFamily({ name: '하람', girl: 1, mom: 1 }, 20260302)
  while (z.turn < 120 && !z.end) {
    const item = current(z)
    months[z.turn] ||= structuredClone(z)
    if (!item) {
      weekTick(z)
      continue
    }
    if (item.kind !== 'story') kinds[item.kind] ||= structuredClone(z)
    if (item.kind === 'season') terms[year(z)] ||= structuredClone(z)
    if (item.kind === 'end') break
    autoItem(z, item, plainPolicy)
  }
  // 화면만 볼 것이므로 저장도 저절로 넘어가는 일도 없게 한다.
  save = () => {}
  flow.playing = false
  window['시험 자리'] = { months, kinds, terms }
  const list = [],
    roots = {}
  for (const e of storyBook().all.values())
    for (const p of e.pick || [])
      for (const next of [p.next, p.risk?.next]) {
        const id = next?.split(':')[0],
          say = tell(z, p.say)
        if (id && !(roots[id]?.length > say.length)) roots[id] = say
      }
  for (const e of storyBook().all.values()) {
    if (only.length && !only.includes(e.id)) continue
    const at = [e.at || e.from || []].flat()[0],
      turn = at ? turnOf(at) : e.months ? 60 + ((e.months[0] + 9) % 12) : 60,
      long = e.pick.map((p) => String(p.then).length)
    const from = roots[e.id] && { turn: Math.max(START, turn - 2), say: roots[e.id] }
    list.push({ id: e.id, turn, from }, { id: e.id, turn, from, pick: long.indexOf(Math.max(...long)) }, { id: e.id, turn, from, hand: true })
  }
  return only.length ? list : [...list, ...Object.keys(kinds).map((kind) => ({ kind }))]
}
// 화면을 차례로 펴고 잰다. '시험 눈' 은 browser.mjs 의 survey 다.
function open(list) {
  const { months, kinds } = window['시험 자리']
  return list.map(({ id, kind, turn, pick, from, hand }) => {
    try {
      // 저절로 지나가는 장면은 hand 자리에서만 재고, 나머지는 이야기를 펴서 잰다.
      put(passKey, !!hand)
      put(handKey, hand ? true : null)
      s = structuredClone(kind ? kinds[kind] : months[turn] || months[Object.keys(months).at(-1)])
      if (id) {
        s.turn = turn
        s.현금 = Math.max(s.현금, 2000)
        // 이야기 앞의 놀이는 끝낸 것으로 친다. 놀이는 --tasks 가 끝까지 해 본다.
        s.queue = [{ kind: 'story', id, week: s.week, from, play: { done: true } }]
      }
      view = 'game'
      render()
      // 큰일이 터지는 날은 휴대폰에서 그림이 화면을 꽉 채운다. 그 화면을 먼저 재고 눌러 넘긴 뒤의 이야기를 이어서 잰다.
      const curtain = document.getElementById('book').classList.contains('curtain') ? window['시험 눈'](innerWidth) : null
      if (curtain) {
        s.queue[0].shown = true
        render()
      }
      if (pick != null) pickStory(s.queue[0], openStory(s, s.queue[0]), pick)
      if (pick != null && view === 'story' && !document.querySelector('.fl-result')) return { skip: true }
      document.getElementById('book').classList.add('fl-all')
      fitStage()
      // 원서와 성적표는 휴대폰에서 화면을 장으로 나눈 뒤에 잰다.
      admitKit.arrange?.()
      const low = () => {
        const ends = [...document.querySelectorAll(id ? '#under button' : '#under button, #paper button')].filter((n) => n.offsetHeight)
        return Math.round(Math.max(0, ...ends.map((n) => n.getBoundingClientRect().bottom)) - innerHeight)
      }
      // 휴대폰의 긴 이야기는 두 걸음이다. 읽는 걸음을 재고, 눌러서 보기를 올린 뒤에 다시 잰다.
      const read = low()
      if (flow.step === 'read') storyTap(true)
      const seen = { ...window['시험 눈'](innerWidth), below: Math.max(read, low()) }
      if (curtain) for (const k of ['wide', 'push', 'small', 'cut', 'fallen', 'piled']) seen[k] = [...curtain[k], ...seen[k]]
      return curtain ? { ...seen, over: Math.max(curtain.over, seen.over) } : seen
    } catch (error) {
      return { error: String(error.stack || error).split('\n').slice(0, 2).join(' ') }
    }
  })
}

// 계절 화면은 카드를 고르고 줄을 펼쳐야 다 보인다. 학년마다 처음 온 계절을 걸음마다 잰다.
// 카드마다 꼬리표가 붙게, 별 붙인 부탁을 통장 부탁으로 바꾸고 다달이 모자라게 만든다. 꼬리표가 가장 많이 붙는 때다.
async function terms(w) {
  const { page } = w,
    years = await page.evaluate(() => Object.keys(window['시험 자리'].terms)),
    look = async (what) => {
      w.at(what)
      const r = await page.evaluate(() => window['시험 눈'](innerWidth))
      for (const flaw of flaws(r.text || '-')) w.wrong('화면에 ' + flaw)
      if (r.over > 1) w.wrong(`가로로 ${r.over}px 넘친다. 밀고 나간 것: ${r.push.join(' ') || '알 수 없다'}`)
      if (r.wide.length) w.wrong(`화면 밖으로 나간 글이나 단추: ${r.wide.slice(0, 2).join(' ')}`)
      for (const n of r.fallen) w.wrong('한 글자씩 세로로 떨어진 글 ' + n)
      for (const n of r.piled) w.wrong('딱지가 겹쳤다 ' + n)
      if (shots) await w.shoot(what)
    },
    press = (find) => page.evaluate(find).then((hit) => hit && page.waitForTimeout(350))
  for (const y of years) {
    const name = await page.evaluate((y) => {
      put(passKey, false)
      s = structuredClone(window['시험 자리'].terms[y])
      s.현금 = 40
      if (s.asks?.list?.length) {
        const n = Math.max(0, s.asks.list.findIndex((r) => r.who === 'partner'))
        s.asks.list[n] = { who: 'partner', key: 'even', lv: 3, need: 9 }
        Object.assign(s.asks, { star: n, from: { ...s.asks.from, cash: 40 } })
      }
      s.role = 'us'
      view = 'game'
      render()
      return stamp(s)
    }, y)
    await page.waitForTimeout(200)
    await look(`${name} 계절 처음`)
    for (let i = 0; i < 4; i++)
      await press(() => {
        const b = [...document.querySelectorAll('button')].find((n) => n.offsetParent && /^(확인|다음)|정하러 가기/.test(n.innerText.trim()) && !n.closest('dialog, header'))
        b?.click()
        return !!b
      })
    await look(`${name} 카드 고르기`)
    await press(() => {
      const b = [...document.querySelectorAll('.sn-card')].filter((n) => n.offsetParent && !n.disabled)[2]
      b?.click()
      return !!b
    })
    await look(`${name} 카드 고른 뒤`)
    await press(() => {
      const b = [...document.querySelectorAll('.sn-fold')].filter((n) => n.offsetParent).at(-1)
      b?.click()
      return !!b
    })
    await look(`${name} 자세히`)
  }
  return years.length * 4
}

const server = await serve(...(after('--game') ? [resolve(after('--game'))] : [])),
  browser = await launch()
async function sweep(name) {
  const w = await watch(browser, name, { shots }),
    { page } = w,
    far = []
  await page.goto(server.url)
  await page.waitForTimeout(600)
  // 펴자마자 재므로 움직이는 효과를 꺼 둔다.
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important }' })
  await page.evaluate(`window['시험 눈'] = ${survey}`)
  const all = await page.evaluate(prepare, only),
    list = seasonsOnly ? [] : all
  let count = Math.min(start, list.length),
    more = 0
  if (seasonsOnly || (!only.length && !start)) more = await terms(w)
  while (count < list.length && Date.now() - began < limit) {
    const part = list.slice(count, count + 10),
      seen = await page.evaluate(open, part)
    count += part.length
    for (const [k, r] of seen.entries()) {
      const { id, kind, pick, hand } = part[k],
        label = (id || kind) + (pick == null ? '' : ` 선택 ${pick + 1} 뒤`) + (hand ? ' (짝에게 맡긴 때)' : '')
      if (r.skip) continue
      w.at(label)
      if (r.error) {
        w.wrong('화면을 펴다 오류: ' + r.error.replaceAll(server.url, ''))
        continue
      }
      for (const flaw of flaws(r.text || '-')) w.wrong('화면에 ' + flaw)
      if (r.over > 1) w.wrong(`가로로 ${r.over}px 넘친다. 밀고 나간 것: ${r.push.join(' ') || '알 수 없다'}`)
      if (r.wide.length) w.wrong(`화면 밖으로 나간 글이나 단추: ${r.wide.slice(0, 2).join(' ')}`)
      for (const n of r.fallen) w.wrong('한 글자씩 세로로 떨어진 글 ' + n)
      for (const n of r.piled) w.wrong('딱지가 겹쳤다 ' + n)
      for (const b of r.cut) w.hint('글이 잘린 단추 ' + b)
      // 같은 모양의 단추는 한 번만 적는다.
      if (!name.endsWith('PC')) for (const b of r.small) w.hint('손가락으로 누르기에 작은 단추 ' + b.replace(/ '.*' /, ' '), ` ${b}`)
      const low = r.below > (name.endsWith('PC') ? 4 : slack)
      if (low) far.push([r.below, label])
      if (shots && (only.length || low || r.over > 1 || r.wide.length || r.fallen.length || r.piled.length)) {
        await page.evaluate(open, [part[k]])
        await page.waitForTimeout(250)
        await w.shoot(label)
      }
    }
  }
  await w.context.close()
  return { ...w, count: count - Math.min(start, count) + more, left: list.length - count, far: far.sort((a, b) => b[0] - a[0]) }
}
// 여러 집을 끝까지 굴려, 할 일마다 처음 만난 자리를 하나씩 모은다. 원서와 시험은 engine.mjs 의 office 가 규칙대로 지나간다.
function gather([wanted, homes]) {
  const spots = {},
    months = {}
  for (let i = 0; i < homes; i++) {
    const z = startFamily({ name: '하람', girl: 1, mom: 1, diff: i % 3, area: i * 2 }, 20260302 + i * 7)
    while (!z.end) {
      const item = current(z)
      months[z.turn] ||= structuredClone(z)
      if (!item) {
        weekTick(z)
        continue
      }
      const play = eventPlays.front(z, item)
      if (play && !passOf(z, item)) spots['놀이 ' + play] ||= structuredClone({ ...z, queue: [item] })
      if (!['story', 'season'].includes(item.kind)) spots[item.kind] ||= structuredClone({ ...z, queue: [item] })
      if (item.kind === 'end') break
      autoItem(z, item, { ...plainPolicy, other: window['시험 사무'] })
    }
  }
  // 아무 집도 만나지 못한 화면은 바로 펴 본다. 정시 원서는 수시에 다 떨어진 집이라야 쓰고, 앞선 화면이 있어야 열리는 것은 뺀다.
  const follows = ['story', 'season', 'receipt', 'deadline', 'winterStage', 'retake', 'clash', 'additional', 'wait']
  for (const kind of Object.keys(viewTable()))
    if (!spots[kind] && !follows.includes(kind))
      spots[kind] = { ...structuredClone(months[kind === 'regular' ? 118 : 66]), offers: [], registered: null, queue: [{ kind, week: 0 }] }
  window['시험 자리'] = spots
  return Object.keys(spots).filter((kind) => !wanted.length || wanted.includes(kind))
}
// 할 일을 하나씩 펴 놓고 처음 보는 사람처럼 끝까지 눌러 본다.
async function perform(name) {
  const w = await watch(browser, name, { shots }),
    { page } = w,
    p = player(w, 11),
    met = new Set()
  await page.addInitScript(clockwork, 1)
  await page.goto(server.url)
  await page.waitForTimeout(600)
  // 놀이도 저절로 넘어가는 일도 여덟 배로 빨리 간다. 저장은 하지 않는다.
  await page.evaluate(`window['시험 사무'] = ((e) => ${office})(new Proxy({}, { get: (_, name) => (0, eval)(name) })); save = () => {}`)
  const list = await page.evaluate(gather, [tasks, 8])
  await hurry(page)
  let count = 0
  for (const kind of list) {
    if (Date.now() - began > limit) break
    count++
    await page.evaluate((kind) => {
      s = structuredClone(window['시험 자리'][kind])
      flow.playing = false
      view = 'game'
      render()
    }, kind)
    p.forget()
    for (let step = 1, since = Date.now(); ; step++) {
      const at = await page.evaluate(() => ({ kind: current(s)?.kind || '', view, end: !!s.end, play: eventPlays.front(s, current(s)) }))
      if (at.end || at.view === 'flow' || (at.kind === 'story' && !at.play) || at.kind === 'season') break
      if (at.kind) met.add(at.play ? '놀이 ' + at.play : at.kind)
      w.at(`${at.kind || kind} ${step}번째`)
      // 수능 날은 도시락부터 교문까지 이어져서 누를 것이 많다.
      if (step > (kind === 'exam' ? 220 : 120) || Date.now() - since > 120000) {
        w.wrong(`'${kind}' 에서 빠져나오지 못했다. 보이는 단추: ` + ((await p.buttons()).map((b) => `'${b.text.slice(0, 16)}'`).join(' ') || '없음'))
        await w.shoot(kind + '-갇힌-곳')
        break
      }
      const list = await p.choices()
      if (!list.length && !(await p.buttons()).some((b) => b.inside)) {
        await p.hurry()
        continue
      }
      await w.inspect()
      await w.shoot(`${kind}-${step}`)
      await p.press()
      await page.waitForTimeout(40)
    }
  }
  const missed = await page.evaluate((met) => Object.keys(viewTable()).filter((k) => !['story', 'season', ...met].includes(k)), [...met, ...list])
  await w.context.close()
  return { ...w, count, left: list.length - count, far: [], met, missed: tasks.length ? [] : missed }
}
let broken = 0
try {
  for (const { name, size, count, left, far, faults, hints, met, missed } of await Promise.all(names.map(tasks ? perform : sweep))) {
    broken += faults.size
    console.log(`${name} ${size.width}x${size.height}: ` + (met ? `할 일 ${count}가지를 끝까지 해 봤다.` : `화면 ${count}장을 폈다.`) + (left ? ` 시간이 다 돼 ${left}개를 남겼다 (--seconds 로 늘린다).` : ''))
    if (met) console.log('  지나온 화면: ' + [...met].join(' ') + (missed.length ? ' · 못 만난 화면: ' + missed.join(' ') : ''))
    if (faults.size) faults.print(40)
    if (hints.size) hints.print(20, '?')
    if (far.length) console.log(`? 마지막 단추가 화면 아래로 밀린 것 ${far.length}장: ` + far.slice(0, 30).map(([n, label]) => `${label} ${n}px`).join(', '))
  }
} finally {
  await browser.close()
  server.close()
}
console.log(`${((Date.now() - began) / 1000).toFixed(0)}초 · ` + (broken ? `고칠 것 ${broken}가지` : '넘치거나 깨진 화면이 없다.'))
if (broken) process.exitCode = 1
