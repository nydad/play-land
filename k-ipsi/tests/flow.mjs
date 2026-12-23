// 여러 가족을 여러 방식으로 초5 3월부터 졸업까지 굴려, 이야기가 끊기거나 엉키는 곳을 찾는다.
//   node tests/flow.mjs [방식마다 가족 수] [--seconds 50] [--unseen]
// 기본은 24가족 × 5방식. 정한 시간이 지나면 새 가족을 시작하지 않고 거기까지만 보고한다.
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { root } from '../web.mjs'
import { engine as e, familyOf, leaveSchool, policyOf, sayMissing, ways } from './engine.mjs'
import { countArg, flaws, ledger, stop } from './kit.mjs'

const wanted = countArg(24)
const flag = (name, def) => {
  const i = process.argv.indexOf('--' + name)
  return i < 0 ? def : Number(process.argv[i + 1]) || def
}
const deadline = performance.now() + flag('seconds', 50) * 1000
const TEST = 116 // 고3 11월, 수능 달
const faults = ledger()
const book = e.storyBook()
const isCrisis = (id) => !!e.storyOf(id)?.crisis

// 1. 글에 적힌 예약이 실제 이야기를 가리키는지. 고르는 순간에야 터지므로 미리 전부 본다.
for (const story of book.all.values())
  for (const p of story.pick || [])
    for (const next of [p.next, p.risk?.next])
      if (next && !e.storyOf(next.split(':')[0]))
        faults.add(`없는 이야기 '${next.split(':')[0]}' 로 이어진다`, `${story.id} 의 “${p.say}”`)
const page = readFileSync(resolve(root, 'index.html'), 'utf8'),
  called = new Set()
for (const file of readdirSync(root).filter((f) => f.endsWith('.js') && page.includes(`src="${f}"`))) {
  const code = readFileSync(resolve(root, file), 'utf8')
  for (const found of code.matchAll(/\b(?:kind|mini):\s*'(\w+)'|\b(?:task|done)\(\s*'(\w+)'|\?\s*'(\w+)'\s*:\s*null/g)) called.add(found[1] || found[2] || found[3])
  for (const way of [/queueKey\(\s*\w+,\s*['"]([\w-]+)['"]/g, /due\.push\(\{[^}]*\bid:\s*['"]([\w-]+)['"]/g])
    for (const [, id] of code.matchAll(way)) if (!e.storyOf(id)) faults.add(`없는 이야기 '${id}' 를 예약한다`, file)
}

// 2. 상태가 온전한지. 숫자는 0~100, 통장과 빚만 다르다.
const numbers = [...e.bodyKeys, ...e.skills]
// 화면이 열 줄 아는 일. game.js 의 viewTable 에 없는 일은 화면에서 소리 없이 버려진다.
const table = /const viewTable = \(\) => \(\{([\s\S]*?)\n\}\)/.exec(readFileSync(resolve(root, 'game.js'), 'utf8'))
const itemKinds = new Set([...(table?.[1] || '').matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]))
if (itemKinds.size < 20) stop('game.js 에서 viewTable 을 읽지 못했다. 이 시험이 보는 자리가 바뀌었다.')
for (const story of book.all.values())
  for (const p of story.pick || [])
    for (const mini of [p.mini, p.risk?.mini])
      if (mini && !itemKinds.has(mini)) faults.add(`화면이 모르는 놀이 '${mini}' 를 부른다`, `${story.id} 의 “${p.say}”`)
// 만들어 두었지만 달력도 이야기도 부르지 않는 화면. 고장은 아니지만 아무도 못 본다.
const lonely = [...itemKinds].filter((kind) => !called.has(kind))
function inspect(s, where) {
  for (const k of numbers) {
    const v = s[k]
    if (!Number.isFinite(v)) faults.add(`${k} 값이 ${v}`, where())
    else if (k !== '현금' && (v < 0 || v > 100)) faults.add(`${k} 이(가) 0~100을 벗어났다`, where() + ' ' + v)
  }
  for (const k of ['debt', '보증금', 'credits', 'portfolio', 'examPractice', 'commute'])
    if (!(Number.isFinite(s[k]) && s[k] >= 0)) faults.add(`${k} 값이 ${s[k]}`, where())
  if (!(s.week >= 0 && s.week <= 3)) faults.add(`week 가 ${s.week}`, where())
  if (s.board.length !== 7) faults.add(`저녁이 ${s.board.length}칸이다`, where())
  for (const key of s.board) if (!e.acts[key.split(':')[0]]) faults.add(`모르는 저녁 '${key}'`, where())
  for (const q of s.queue) {
    if (!itemKinds.has(q.kind)) faults.add(`화면이 모르는 일 '${q.kind}'`, where())
    if (q.kind === 'story' && !e.storyOf(q.id)) faults.add(`없는 이야기 '${q.id}' 가 줄에 있다`, where())
  }
  for (const d of s.due) {
    if (!e.storyOf(d.id)) faults.add(`없는 이야기 '${d.id}' 를 기다린다`, where())
    if (!Number.isInteger(d.turn)) faults.add(`예약한 달이 ${d.turn}`, where() + ' ' + d.id)
  }
}
// 저장 파일에 들어갈 상태 안쪽까지 훑는다. NaN 은 저장하는 순간 null 이 되어 다음 판에서 터진다.
function digNaN(value, path, where) {
  if (typeof value === 'number' && !Number.isFinite(value)) faults.add(`저장할 상태 ${path} 값이 ${value}`, where())
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) digNaN(v, Array.isArray(value) ? path + '[]' : path + '.' + k, where)
}
const read = (text, what, where) => {
  for (const flaw of flaws(text)) faults.add(`${what}: ${flaw}`, where() + ` “${String(text).slice(0, 60)}”`)
}
function readView(view, where) {
  read(view.title, view.id + ' 제목', where)
  read(view.text, view.id + ' 글', where)
  for (const line of view.lines) for (const part of [line].flat()) if (typeof part !== 'number') read(part, view.id + ' 줄', where)
  for (const p of view.picks) {
    read(p.say, view.id + ' 선택지', where)
    for (const t of [p.why, p.board]) if (t) read(t, view.id + ' 선택지 설명', where)
    for (const c of p.chips) {
      read(c.label, view.id + ' 효과 이름', where)
      if (!Number.isFinite(c.n)) faults.add(`${view.id} 효과 ${c.key} 이(가) ${c.n}`, where())
    }
  }
  if (view.picks.every((p) => p.why)) faults.add(`${view.id}: 고를 수 있는 선택지가 하나도 없다`, where())
}

// 3. 몇 달 가는 큰일과 내리막. 한 집을 따라다니며 앞뒤가 맞는지 본다.
const bigIds = new Map() // 이야기 id → 큰일 이름. 몇 달 뒤의 뒷이야기는 큰일이 끝난 다음에 오므로 넣지 않는다.
for (const [name, def] of Object.entries(e.affairs)) for (const id of [def.open, def.good, def.bad, def.away, ...def.beats.map((b) => b.id)]) if (id) bigIds.set(id, name)
const bigs = { came: 0, good: 0, bad: 0, weeks: 0, gap: 0, stories: 0, more: 0 }
const schoolOff = (s) => e.isVacation(s) || e.schoolOut(s) || e.awayNow(s)
function watchBig(s, where) {
  const opened = new Set(),
    said = {}
  let now = null
  const close = () => {
    const { id, weeks, stories } = now,
      how = s.affairs[id],
      { max = 28, short } = e.affairs[id]
    if (weeks > max + 4) faults.add(`큰일 ${id} 이(가) 정한 ${max}주를 넉 주 넘게 넘겨 끝났다`, `${where()} ${weeks}주`)
    if (!['good', 'bad', 'moved', 'gone'].includes(how)) faults.add(`큰일 ${id} 의 끝이 '${how}' 다`, where())
    if (['good', 'bad'].includes(how) && stories < (short ? 2 : 4)) faults.add(`${short ? '작은 일' : '큰일'} ${id} 이(가) 이야기 ${short ? '둘' : '넷'}도 없이 끝났다`, `${where()} ${stories}개`)
    for (const q of [...s.queue, ...s.due])
      if (q.affair || bigIds.get(q.id) === id) faults.add(`끝난 큰일 ${id} 의 이야기 ${q.id} 이(가) 줄에 남았다`, where())
    bigs.weeks += weeks
    bigs.stories += stories
    if (how in bigs) bigs[how]++
    now = null
  }
  // 이야기를 고르기 앞에 부른다. 고른 뒤에 부를 일을 돌려준다.
  const story = (item) => {
    const e0 = e.storyOf(item.id),
      home = bigIds.get(item.id),
      before = s.affair?.id
    // 아주 급한 고비(level 3)는 큰일 중에도 온다. 그 밖에 어긋나는 이야기는 지나갈 때까지 기다려야 한다.
    if (!item.affair && !(e0.crisis && e0.level >= 3) && e.affairHushes(s, e0)) faults.add(`큰일이 한창인데 ${item.id} 이(가) 끼어들었다`, `${where()} ${before || '막 끝난 ' + s.scar?.id} 세기 ${Math.round(s.affair?.heat ?? 0)}`)
    if (before && home && home !== before) faults.add(`${before} 이(가) 벌어진 동안 ${home} 의 이야기 ${item.id} 이(가) 왔다`, where())
    if (!before && home && e.affairs[home].open !== item.id && !s.affairs[home]) faults.add(`${item.id} 이(가) 큰일도 없이 왔다`, where())
    return () => {
      const after = s.affair?.id
      if (after && after !== before) {
        if (before) faults.add(`${before} 이(가) 끝나기 전에 ${after} 이(가) 열렸다`, where())
        if (opened.has(after)) faults.add(`큰일 ${after} 이(가) 한 집에 두 번 열렸다`, where())
        opened.add(after)
        bigs.came++
        now = { id: after, weeks: 0, gap: 0, stories: 1 }
      } else if (now && home === now.id) Object.assign(now, { gap: 0, stories: now.stories + 1 })
      if (now && !after && s.nap?.id !== now.id) close()
    }
  }
  // 한 주를 흘려보내기 앞에 부른다.
  const week = () => {
    const off = schoolOff(s)
    return (beat) => {
      if (now) {
        // 가벼운 큰일의 가운데와 끝은 멈추지 않고 흐르는 줄로 지나간다.
        for (const l of beat.lines) if (l.tale && bigIds.get(l.tale) === now.id) Object.assign(now, { gap: 0, stories: now.stories + 1 })
        now.weeks++
        now.gap += !off
        bigs.gap = Math.max(bigs.gap, now.gap)
        // 끝난 줄 알았던 일이 다시 올 때까지는 이야기도 없고 길이에도 안 넣는다.
        if (s.nap?.id === now.id) return void (Object.assign(now, { gap: 0, weeks: now.weeks - 1 }), slides(beat))
        if (now.gap === 10) faults.add(`큰일 ${now.id} 이(가) 아홉 주 넘게 이야기 없이 흘렀다`, `${where()} ${now.stories}번째 이야기 뒤`)
        if (!s.affair) close()
        else if (!(s.affair.heat >= 0 && s.affair.heat <= 100 && s.affair.peak >= s.affair.heat)) faults.add(`큰일 ${now.id} 의 세기가 ${s.affair.heat}, 가장 셌던 값이 ${s.affair.peak} 이다`, where())
      } else if (s.affair) faults.add('이야기 없이 큰일이 열렸다', `${where()} ${s.affair.id}`)
      slides(beat)
    }
  }
  const slides = (beat) => {
      for (const { slide, why } of beat.lines) {
        if (!slide) continue
        const value = Math.round(s[slide.key]),
          numbers = (why.match(/\d+/g) || []).map(Number),
          last = said[slide.id]
        if (why !== e.slideSaid(s, slide).why) faults.add(`내리막 ${slide.id} ${slide.kind} 의 수가 그 주가 끝난 뒤의 수치와 다르다`, `${where()} ${slide.key} ${value} “${why.slice(0, 50)}”`)
        if (slide.kind === 'more') {
          bigs.more++
          if (last != null && value >= last) faults.add(`내리막 ${slide.id}: 앞서 적은 수보다 안 내려갔는데 더 내려갔다고 한다`, `${where()} ${last} 다음에 ${value}`)
          // '41에서 37로' 처럼 앞의 수를 적는 글은 앞서 적은 바로 그 수여야 한다.
          if (last != null && /\d+(?:이|가)?\s*에서/.test(why) && !numbers.includes(last)) faults.add(`내리막 ${slide.id}: 앞의 수가 지난번에 적은 수와 다르다`, `${where()} ${last} 이었는데 “${why.slice(0, 50)}”`)
        }
        said[slide.id] = value
        if (slide.kind === 'over') delete said[slide.id]
      }
  }
  return { story, week }
}

// 4. 한 가족을 끝까지 굴린다.
const met = new Map() // 이야기 id → 나온 판 수
const roads = { 대학: 0, 전문대: 0, '대학 말고 다른 길': 0, '재수 뒤 대학': 0, '재수 뒤 전문대': 0, '재수 뒤 대학 말고 다른 길': 0 },
  ties = {},
  given = {}
// 결말에 담긴 글을 끝까지 읽는다.
function readEnd(value, path, where) {
  if (typeof value === 'string') value && read(value, path, where)
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) readEnd(v, Array.isArray(value) ? path : path + '.' + k, where)
}
// 학교마다 [달, 멈춘 일, 글이 있던 주]. 초등과 중학교는 빨리 지나가고 고등학교부터 찬찬히 봐야 한다.
const schools = { 초등: [0, 0, 0], 중학교: [0, 0, 0], 고등학교: [0, 0, 0] },
  schoolAt = (turn) => schools[turn < 48 ? '초등' : turn < 84 ? '중학교' : '고등학교']
const totals = { runs: 0, months: 0, stops: 0, crises: 0, stories: 0, longest: 0, quiet2: 0, lines: 0, weeks: 0 }
function live(way, i) {
  const { options, seed } = familyOf(i),
    base = policyOf(way)
  const s = e.startFamily(options, seed)
  const where = () => `${way} seed ${seed} ${e.stamp(s)} ${s.week + 1}주`
  const seen = new Set(),
    big = watchBig(s, where)
  const policy = {
    ...base,
    pick(z, view) {
      readView(view, where)
      return base.pick(z, view)
    },
  }
  let events = 0,
    quiet = 0,
    steps = 0,
    copy = null
  const handle = (z, item) => {
    if (item.kind === 'story' && !isCrisis(item.id)) {
      // 두 번째 이사에는 이사 이야기가 다른 말로 다시 온다.
      if (seen.has(item.id) && !['z-moved', 'z-moved-choi'].includes(item.id)) faults.add(`${item.id} 이(가) 한 집에 두 번 나왔다`, where())
      seen.add(item.id)
    }
    if (item.kind === 'story') {
      met.set(item.id, (met.get(item.id) || new Set()).add(way + i))
      if (isCrisis(item.id)) totals.crises += z.turn <= TEST
      else totals.stories += z.turn <= TEST
    }
    const times = z.count[item.id] || 0,
      told = item.kind === 'story' && big.story(item)
    e.autoItem(z, item, policy)
    if (item.kind === 'story') {
      told()
      if ((z.count[item.id] || 0) === times) faults.add(`${item.id}: 고르지 못한 채 사라졌다`, where())
      else read(z.log[0].body, item.id + ' 결과', where)
    }
    if (z.queue.includes(item)) faults.add(`끝낸 일 '${item.kind}' 이(가) 줄에 남았다`, where())
  }
  while (true) {
    const item = e.current(s)
    if (item) {
      if (item.kind === 'end') break
      if (item.kind !== 'season') events++
      // 저절로 지나가는 작은 일은 멈춤으로 세지 않는다.
      if (s.turn <= TEST && !e.passOf(s, item)) (totals.stops++, schoolAt(s.turn)[1]++)
      if (++steps > 60) {
        faults.add(`한 달에 일이 60번 넘게 이어진다 (${item.kind} ${item.id || ''})`, where())
        break
      }
      handle(s, item)
    } else {
      if (s.week === 3 && s.queue.length)
        for (const q of s.queue) faults.add(`${q.kind} ${q.id || ''} 이(가) 화면에 못 나오고 버려졌다`, where())
      // 이사와 끼어들기도 흐르는 도중에 벌어진다.
      if (i % 2 && s.week === 1 && s.turn % 2) {
        const open = e.nudgeList(s).filter((n) => !n.why)
        for (const n of open) for (const t of [n.name, n.hint]) if (t) read(t, `끼어들기 ${n.id}`, where)
        const r = open.length && e.nudge(s, open[0].id)
        if (r) read(r.then, `끼어들기 ${r.id} 결과`, where)
      }
      if (i % 5 === 3 && s.turn === 60 && s.week === 2) e.relocate(s, (s.area + 1 + (i % 9)) % e.towns.length, true)
      const turn = s.turn,
        passed = big.week(),
        beat = e.weekTick(s)
      passed(beat)
      totals.weeks++
      totals.lines += beat.lines.length
      if (turn <= TEST) schoolAt(turn)[2] += beat.lines.length > 0
      for (const l of beat.lines) read(l.text, '흐르는 줄 ' + l.act, where)
      for (const slip of beat.slips)
        for (const [k, v] of Object.entries(slip)) if (typeof v === 'string' && v) read(v, `종이 ${slip.kind}.${k}`, where)
      if (beat.month) {
        for (const [name, n] of beat.month.rows) {
          read(e.tell(s, name), '가계부', where)
          if (!Number.isFinite(n)) faults.add(`가계부 ${name} 이(가) ${n}`, where())
        }
        if (s.turn !== turn + 1) faults.add(`한 달이 끝났는데 ${turn} 다음이 ${s.turn}`, where())
        if (turn <= TEST) (totals.months++, schoolAt(turn)[0]++)
        // 계절 고르기 말고 아무 일도 없었던 달
        quiet = events ? 0 : quiet + 1
        totals.longest = Math.max(totals.longest, quiet)
        if (quiet === 2) totals.quiet2++
        if (quiet === 3) faults.add('두 달 넘게 아무 일도 없다', where())
        events = 0
        steps = 0
        digNaN(s, 's', where)
        // 저장했다가 다시 열어도 같은 이야기가 이어져야 한다.
        if (s.turn === 70 && i < 4) copy = JSON.parse(JSON.stringify(s))
      }
    }
    inspect(s, where)
    if (s.turn > 131) {
      faults.add('졸업하는 달이 지나도 끝나지 않는다', where())
      break
    }
  }
  if (copy) {
    e.fastForward(copy, 100, base)
    const again = e.fastForward(JSON.parse(JSON.stringify(copy)), 112, base)
    e.fastForward(copy, 112, base)
    if (JSON.stringify(again) !== JSON.stringify(copy)) {
      const key = Object.keys(copy).find((k) => JSON.stringify(copy[k]) !== JSON.stringify(again[k]))
      faults.add(`저장했다 열면 달라진다 (${key})`, `${way} seed ${seed}`)
    }
  }
  // 넷 가운데 한 집은 재수까지 가 본다.
  if (s.turn === 119 && i % 4 === 2) {
    e.startRetake(s, Math.floor(i / 4) % 4)
    e.issueMonth(s)
    for (let guard = 0; guard < 900; guard++) {
      const item = e.current(s)
      if (item?.kind === 'end') break
      if (item) handle(s, item)
      else big.week()(e.weekTick(s))
      inspect(s, where)
      if (guard === 899) faults.add('재수 한 해가 끝나지 않는다', where())
    }
  }
  if (!leaveSchool(s, i + Object.keys(ways).indexOf(way)) || !s.end) faults.add('결말이 나오지 않는다', where())
  else {
    const year = e.year(s) === 10 ? '재수 뒤 ' : ''
    roads[year + (s.junior ? '전문대' : s.registered != null ? '대학' : '대학 말고 다른 길')]++
    ties[s.end.tie] = (ties[s.end.tie] || 0) + 1
    // 상장은 어떤 집에나 세 장이다.
    const names = s.end.awards.map((a) => a.id)
    if (names.length !== 3 || new Set(names).size !== 3) faults.add(`상장이 ${names.length}장이다`, where() + ' ' + names)
    for (const a of s.end.awards) given[a.id] = (given[a.id] || 0) + 1
    readEnd(s.end, 's.end', where)
  }
  totals.runs++
}

sayMissing()
const started = performance.now()
let done = 0
for (; done < wanted && performance.now() < deadline; done++)
  for (const way of Object.keys(ways)) {
    try {
      live(way, done)
    } catch (error) {
      const lines = String(error.stack || error).split('\n')
      faults.add('오류 ' + lines[0], `${way} seed ${familyOf(done).seed} ${(lines[1] || '').trim()}`)
      totals.runs++
    }
  }
const took = ((performance.now() - started) / 1000).toFixed(1)
console.log(`\n가족 ${done} × 방식 ${Object.keys(ways).length} = ${totals.runs}판, ${took}초` + (done < wanted ? ` (시간이 다 되어 ${wanted}가족을 채우지 못했다)` : ''))
const perMonth = (n) => (n / (totals.months || 1)).toFixed(2)
console.log(
  `수능 달까지 한 달에 멈춘 횟수 ${perMonth(totals.stops)} · 이야기 ${perMonth(totals.stories)} · 위기는 한 판에 ${(totals.crises / (totals.runs || 1)).toFixed(1)}번 · 흐르는 줄 한 주에 ${(totals.lines / (totals.weeks || 1)).toFixed(2)}`,
)
console.log(
  '학교마다 한 달에: ' + Object.entries(schools).map(([name, [months, stops, weeks]]) => `${name} 멈춘 일 ${(stops / (months || 1)).toFixed(2)}번, 글 있는 주 ${(weeks / (months || 1)).toFixed(1)}번`).join(' · '),
)
console.log(`가장 길게 조용했던 때 ${totals.longest}달 · 두 달 내리 조용했던 적 ${totals.quiet2}번`)
console.log(
  `몇 달 가는 큰일 한 판에 ${(bigs.came / (totals.runs || 1)).toFixed(1)}번 · 잘 넘긴 끝 ${Math.round((100 * bigs.good) / (bigs.good + bigs.bad || 1))}% · 보통 ${(bigs.weeks / (bigs.came || 1)).toFixed(0)}주에 이야기 ${(bigs.stories / (bigs.came || 1)).toFixed(1)}개 · 가장 긴 빈틈 ${bigs.gap}주 · 더 멀어졌다는 줄 한 판에 ${(bigs.more / (totals.runs || 1)).toFixed(1)}번`,
)
const listed = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')
console.log(`졸업한 길: ${listed(roads)}`)
console.log(`결말 ${Object.keys(ties).length}가지: ${listed(ties)} · 상장 ${Object.keys(given).length}가지`)
const unseen = [...book.all.keys()].filter((id) => !met.has(id))
console.log(`이야기 ${book.all.size}개 가운데 ${book.all.size - unseen.length}개가 나왔다.`)
if (unseen.length) {
  const all = process.argv.includes('--unseen')
  console.log(`  한 번도 안 나온 것: ${(all ? unseen : unseen.slice(0, 24)).join(' ')}${!all && unseen.length > 24 ? ` … ${unseen.length - 24}개 더 (--unseen)` : ''}`)
}
if (lonely.length) console.log(`! 만들어 두었지만 달력도 이야기도 부르지 않는 화면 ${lonely.length}개: ${lonely.join(' ')}`)
if (faults.size) {
  console.log(`\n찾은 문제 ${faults.size}가지`)
  faults.print()
  process.exitCode = 1
} else console.log('\n문제를 찾지 못했다.')
