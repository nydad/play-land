// 화면에 나갈 수 있는 글을 전부 실제 이름으로 읽어 본다.
//   node tests/words.mjs            받침 있는 이름과 없는 이름, 딸과 아들, 엄마와 아빠를 섞은 여덟 집으로 읽는다
//   node tests/words.mjs --show 12  읽은 글을 무작위로 골라 보여 준다
// 이름표나 '이/가' 가 그대로 남는 곳, 받침에 따라 틀리는 조사, undefined 와 NaN 을 찾는다.
import { engine as e, policyOf, sayMissing, ways } from './engine.mjs'
import { flaws, ledger } from './kit.mjs'

const homes = [
  { name: '서윤', girl: 1, mom: 1 },
  { name: '지우', girl: 1, mom: 0 },
  { name: '도현', girl: 0, mom: 1 },
  { name: '재이', girl: 0, mom: 0 },
  { name: '한결', girl: 0, mom: 1 },
  { name: '솔', girl: 1, mom: 0 },
  { name: 'Jay', girl: 0, mom: 0 },
  { name: 'Lynn', girl: 1, mom: 1 },
]
const faults = ledger(),
  shown = []
let texts = 0

// 가족마다 방식을 달리해 끝까지 굴리고, 석 달마다 상태를 떠 둔다. 조건이 붙은 글은 맞는 상태를 골라 읽는다.
const shots = homes.map((home, h) => {
  const list = [],
    way = Object.keys(ways)[h % Object.keys(ways).length],
    s = e.startFamily({ ...home, diff: h % 3, area: (h * 3) % e.towns.length }, 4100 + h * 613)
  const keep = () => list.push(structuredClone(s))
  keep()
  for (let turn = 27; turn <= 117; turn += 3) {
    e.fastForward(s, turn, policyOf(way))
    keep()
  }
  e.fastForward(s, 119, policyOf(way))
  e.startRetake(s, h % 4)
  e.issueMonth(s)
  for (let turn = 120; turn <= 129; turn += 3) {
    e.fastForward(s, turn, policyOf(way))
    keep()
  }
  return list
})
// 살다가 드물게 닿는 형편. 동네를 바꾸거나 한 군데를 끝까지 몰아 본다.
const crammed = ['academy:1', 'academy:2', 'tutor:0', 'academy:1', 'academy:4', 'tutor:1', 'academy:3']
const corners = [
  ...e.towns.map((_, area) => ({ area })),
  { 피로: 94, 스트레스: 90, 체력: 12, board: crammed },
  { 신뢰: 12, 다른신뢰: 12, 스트레스: 88 },
  { 부부: 12, 예민: 92, 배우자: 12 },
  { 현금: -900, debt: 2600, board: crammed },
  { 열정: 8, 성실: 12, 집중: 12, board: Array(7).fill('rest') },
  { 친구: 8, 자율: 12 },
  { 현금: 9000, 신뢰: 95, 부부: 95, 열정: 95, 자율: 95, 친구: 95 },
  { board: Array(7).fill('online:1') },
]
// 그 달에 가장 가까운 상태. 조건이 있으면 조건에 맞는 것을 먼저 찾는다.
function stateFor(list, turn, test) {
  const near = [...list].sort((a, b) => Math.abs(a.turn - turn) - Math.abs(b.turn - turn))
  if (test) {
    for (const shot of near) if (safe(() => test({ ...shot, turn }))) return { ...shot, turn }
    for (const shot of near.slice(0, 6))
      for (const corner of corners) if (safe(() => test({ ...shot, turn, ...corner }))) return { ...shot, turn, ...corner }
  }
  return { ...near[0], turn, forced: !!test }
}
function safe(work) {
  try {
    return work()
  } catch {
    return false
  }
}

const bare = {
  이: '이/가', 가: '이/가', 은: '은/는', 는: '은/는', 을: '을/를', 를: '을/를', 과: '과/와', 와: '과/와',
  이랑: '이랑/랑', 랑: '이랑/랑', 으로: '으로/로', 로: '으로/로', 이에요: '이에요/예요', 예요: '이에요/예요',
  이다: '이다/다', 이야: '이야/야', 야: '아/야', 아: '아/야',
}
const barePattern = new RegExp('\\{([가-힣]+)\\}(' + Object.keys(bare).sort((a, b) => b.length - a.length).join('|') + ')(?![가-힣/])', 'g')
// 소스에 적힌 글에서 이름표 바로 뒤의 조사가 이 집 이름에도 맞는지
function particleFlaws(s, raw, extra) {
  const found = []
  for (const [whole, tag, tail] of raw.matchAll(barePattern)) {
    const word = extra?.[tag] ?? e.nameTags[tag]?.(s)
    if (word == null) continue
    // tell() 이 알아서 바로잡는 조사도 있다. 실제로 나온 글을 보고 가린다.
    const said = e.tell(s, whole, extra),
      right = word + e.particle(word, bare[tail])
    if (said !== right) found.push(`'${whole}' 은 이름에 따라 '${said}' 이 된다. '${bare[tail]}' 로 적는다`)
  }
  const twice = /\{(아이|이름|친구|친구이름|그애|그애이름|이웃|이웃이름)\}이(가|는|를|와|랑|도|만|한테|의|네)(?![가-힣/])/.exec(raw)
  if (twice) found.push(`'${twice[0]}' 는 이름에 따라 '이' 가 겹치거나 남는다`)
  return found
}
function read(where, s, text, extra = null) {
  let raw, line
  try {
    raw = typeof text === 'function' ? text(s) : text
    line = e.tell(s, raw, extra)
  } catch (error) {
    return faults.add(`${where}: 글을 만들다 오류 ${error.message}`, s.name)
  }
  texts++
  if (raw == null) return faults.add(`${where}: 글이 없다 (${raw})`, s.name)
  for (const flaw of [...flaws(line), ...particleFlaws(s, String(raw), extra)]) faults.add(`${where}: ${flaw}`, `${s.name} “${line.slice(0, 70)}”`)
  if (texts % 37 === 0) shown.push(line)
}
// 엔진이 이미 이름을 넣어 돌려준 글
function readDone(where, s, text) {
  texts++
  for (const flaw of flaws(text)) faults.add(`${where}: ${flaw}`, `${s.name} “${String(text).slice(0, 70)}”`)
}

// 1. 이야기와 위기. 실제 함수로 펼치고, 선택지를 하나씩 다 골라 본다.
const book = e.storyBook()
const unmet = []
function turnsOf(story) {
  if (story.at) return [story.at].flat().map(e.turnOf)
  if (story.from) {
    const a = e.turnOf(story.from),
      b = e.turnOf(story.to)
    return [a, Math.floor((a + b) / 2), b]
  }
  return story.crisis ? [30, 55, 90, 110] : [30, 60, 90, 112]
}
for (const story of book.all.values()) {
  const turns = turnsOf(story),
    test = story.crisis || story.if
  let met = !test
  homes.forEach((_, h) => {
    const s = stateFor(shots[h], turns[h % turns.length], test && ((z) => test(z)))
    if (!s.forced) met = true
    const where = (part) => `${story.id} ${part}`
    // 이름표 뒤 조사는 이름을 넣기 전 글에서만 보인다.
    for (const [part, text] of [
      ['제목', story.title],
      ['글', story.text],
      ...story.pick.flatMap((p, i) => [
        [`선택 ${i + 1}`, p.say],
        [`선택 ${i + 1} 결과`, p.then],
        ...(p.risk ? [[`선택 ${i + 1} 탈`, p.risk.then]] : []),
      ]),
    ])
      read(where(part), s, text)
    let view
    try {
      view = e.openStory(s, { kind: 'story', id: story.id, week: 0, from: { title: '앞선 일', say: '그때 고른 말', turn: s.turn - 1 } })
    } catch (error) {
      return faults.add(`${story.id}: 여는 중 오류 ${error.message}`, s.name)
    }
    for (const line of view.lines.flat()) if (typeof line !== 'number') readDone(where('줄'), s, line)
    view.picks.forEach((p) => {
      for (const t of [p.why, p.board, ...p.chips.map((c) => c.label)]) if (t) readDone(where(`선택 ${p.i + 1} 설명`), s, t)
      if (p.why) return
      const z = structuredClone(s),
        item = { kind: 'story', id: story.id, week: 0 }
      z.queue = [item]
      try {
        const r = e.choose(z, item, p.i)
        if (!r) return faults.add(`${story.id} 선택 ${p.i + 1}: 고를 수 있다더니 받아 주지 않는다`, s.name)
        for (const t of [r.say, r.then, r.learned?.text, ...r.board]) if (t) readDone(where(`선택 ${p.i + 1} 뒤`), s, t)
      } catch (error) {
        faults.add(`${story.id} 선택 ${p.i + 1}: 고르는 중 오류 ${error.message}`, s.name)
      }
    })
  })
  if (!met) unmet.push(story.id)
}

// 2. 흐르는 줄. 과목 줄은 여섯 과목을 다 넣어 본다.
const optional = (name) => e[name]
for (const [i, row] of (optional('feedLines') || []).entries())
  homes.forEach((_, h) => {
    const turn = [30, 55, 90, 124][row.st ? row.st[h % row.st.length] : h % 4],
      m = row.months ? row.months[h % row.months.length] : 0,
      inMonth = m ? Math.floor(turn / 12) * 12 + ((m + 9) % 12) : turn
    const s = stateFor(shots[h], inMonth, row.if && ((z) => row.if(z)))
    read(`feed ${i + 1}번째(${row.act})`, s, row.t, { 과목: e.subjectName(row.sub ?? h % 6) })
  })

// 3. 계절 대화, 무대, 방학, 부부 사이의 한마디, 끼어들기, 그리고 표에 붙는 이름들
const each = (where, text, options = {}) =>
  homes.forEach((_, h) => {
    const turn = options.turn?.(h) ?? 24 + ((h * 13) % 90)
    read(where, stateFor(shots[h], turn, options.if && ((z) => options.if(z, options.report))), text)
  })
const stageTurn = (st) => (h) => [30, 55, 90, 124][st ? st[h % st.length] : h % 4]
const quarter = { 피로: 0, 스트레스: 0, 신뢰: 0, 의욕: 0, 부부: 0, 현금: 0, 과목합: 3 }
for (const [kind, list] of Object.entries(optional('seasonTalk') || {}))
  for (const [i, row] of [list].flat().entries())
    each(`seasonTalk.${kind} ${i + 1}번째`, row.t ?? row, { turn: stageTurn(row.st), if: row.if, report: quarter })
for (const day of optional('stageDays') || []) {
  each(`stageDays ${day.year} 이름`, day.name)
  for (const [key, value] of Object.entries(day)) if (['text', 'hint', 'line', 'title'].includes(key)) each(`stageDays ${day.year} ${key}`, value)
  for (const act of day.acts)
    for (const key of ['name', 'hint', 'win', 'ok', 'fail', 'line'])
      if (act[key] != null) each(`stageDays ${day.year} ${act.key}.${key}`, act[key])
}
for (const [i, v] of e.vacationTypes.entries()) for (const key of ['title', 'hint', 'line']) each(`vacationTypes ${i} ${key}`, v[key])
for (const [mode, { label, lines }] of Object.entries(e.partnerModes)) for (const t of [label, ...lines]) each(`partnerModes.${mode}`, t)
for (const n of optional('nudges') || [])
  for (const [part, text] of [['이름', n.name], ['설명', n.hint], ...[n.then].flat().map((t) => ['결과', t]), ...[n.risk?.then ?? []].flat().map((t) => ['탈', t])])
    if (text != null) each(`nudges ${n.id} ${part}`, text, { if: n.if })
for (const [mark, pair] of Object.entries(e.learnedLines)) for (const t of pair) each(`learnedLines.${mark}`, '{아이}은/는 ' + t)
for (const [table, rows] of Object.entries({ childDirs: e.childDirs, meRoles: e.meRoles, acts: e.acts }))
  for (const [key, row] of Object.entries(rows))
    for (const part of ['name', 'line', 'good', 'bad']) if (typeof row[part] === 'string') each(`${table}.${key} ${part}`, row[part])
for (const [table, rows] of Object.entries({ statNames: e.statNames, needWords: e.needWords, agendaNames: e.agendaNames }))
  for (const [key, text] of Object.entries(rows)) each(`${table}.${key}`, text)

// 4. 계절 화면과 가계부. 실제로 여는 순간의 상태로 만든다.
shots.forEach((list) =>
  list.forEach((shot) => {
    const s = structuredClone(shot),
      where = `계절 화면 ${e.stamp(s)}`
    try {
      const view = e.openSeason(s)
      for (const t of [view.label, view.open, view.wish.text, view.report?.text, view.report?.fit?.text]) if (t) readDone(where, s, t)
      for (const d of view.dirs) for (const t of d.warns) readDone(where + ' 경고', s, t)
      for (const [name] of view.money.rows) read('가계부', s, name)
      for (const dir of Object.keys(e.childDirs)) {
        const z = structuredClone(s),
          r = e.setSeason(z, { dir, role: Object.keys(e.meRoles)[z.turn % 4] })
        readDone(where + ' 아이 대답', s, r.child)
        readDone(where + ' 부부 대답', s, r.partner)
      }
      for (const h of e.holidayChoices(s)) for (const t of [h.title, h.hint, h.why, ...h.chips.map((c) => c.label)]) if (t) read('방학 고르기', s, t)
    } catch (error) {
      faults.add(`${where}: 오류 ${error.message}`, String(error.stack).split('\n')[1]?.trim())
    }
  }),
)

sayMissing()
console.log(`\n글 ${texts.toLocaleString('ko-KR')}번을 여덟 집 이름으로 읽었다 · 이야기 ${book.all.size}개 · 흐르는 줄 ${(optional('feedLines') || []).length}줄`)
if (unmet.length) console.log(`! 조건에 맞는 상태를 만나지 못해 글만 읽은 이야기 ${unmet.length}개: ${unmet.join(' ')}`)
const showAt = process.argv.indexOf('--show')
if (showAt >= 0) {
  const n = Number(process.argv[showAt + 1]) || 12
  console.log('')
  for (let i = 0; i < n && shown.length; i++) console.log('  ' + shown.splice(Math.floor(Math.random() * shown.length), 1)[0])
}
if (faults.size) {
  console.log(`\n찾은 문제 ${faults.size}가지`)
  faults.print(60)
  process.exitCode = 1
} else console.log('문제를 찾지 못했다.')
