#!/usr/bin/env node
// 이야기 데이터가 규격에 맞는지 검사한다.
//   node k-ipsi/tools/story_check.mjs                    있는 이야기 파일 전부
//   node k-ipsi/tools/story_check.mjs stories-a.js       한 파일
//   node k-ipsi/tools/story_check.mjs stories-a.js --show 5   실제 이름을 넣은 문장을 무작위로 보기
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const showAt = args.indexOf('--show')
const showCount = showAt >= 0 ? Number(args[showAt + 1] || 5) : 0
const showId = args.includes('--id') ? args[args.indexOf('--id') + 1] : ''
const known = {
  'stories-a.js': 'storiesA',
  'stories-b.js': 'storiesB',
  'stories-c.js': 'storiesC',
  'stories-d.js': 'storiesD',
  'stories-e.js': 'storiesE',
  'stories-f.js': 'storiesF',
  'stories-z.js': 'storiesZ',
  'once.js': 'storiesOnce',
  'fund.js': 'storiesFund',
  'crises.js': 'crises',
  'feed.js': 'feedLines',
  'feed-home.js': 'homeLines',
  // 이어지는 일과 그 뒤의 줄. 한 상자(affairStories, afterBook)에 여러 파일이 나눠 담는다.
  ...Object.fromEntries(['a', 'b', 'c', 'd'].map((k) => [`affairs-${k}.js`, 'affairStories'])),
  ...Object.fromEntries(['a', 'b', 'c'].map((k) => [`after-${k}.js`, 'afterBook'])),
}
// 흐르는 한 줄을 모아 둔 파일
const isLines = (f) => f.startsWith('feed') || f.startsWith('after')
const wanted = args.filter((a) => a.endsWith('.js')).map((a) => a.split('/').at(-1))
const files = (wanted.length ? wanted : Object.keys(known)).filter((f) => existsSync(join(root, f)))
if (!files.length) {
  console.log('검사할 파일이 없다')
  process.exit(1)
}
const grades = ['초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '재수']
const keyText = {
  place:
    'living room roomDay desk kitchen kitchenNight door shutDoor dinner paper chat fridge screen peek street academy academyDesk carsNight carFront carBack wayHome shadows umbrella studyCafe liveClass busStop subway playground river riverBike beach snack store library pharmacy clinic hospital er office bank pcRoom elevator moving grandma train airport moms gate classroom meeting hallway lab field club cafeteria nurse gym hall counsel tripBus editRoom examRoom interviewRoom dawn lunchbox graduation univ univSpring dorm bootcamp temple cathedral church',
  who: 'me child partner couple meOnly partnerOnly family friend crush teacher teacherMe teacherM tutor rival grandma grandmaMe choi moms leader boss neighborDad upstairs guard principal cook consultant discipline interviewer mate doctor nurse landlord none',
  face: 'home school uneasy sulky sleepy giggle focus quiet cheer proud startled shy',
  tone: 'smile listen tired awkward tears nag call upset',
  alarm: 'talk bell phone chat letter knock calendar pay academy alert',
  topic: '학원 학교 친구 가족 부부 할머니 직장 돈 몸 폰 사랑 꿈 이웃 명절 입시 집 사춘기 놀이',
  mark: '나서기 기다리기 밀기 쉬게 돈 아끼기 함께 규칙 웃기 묻기 정보 맡기기',
  form: 'scene chat bill letter call',
  mini: 'route rush rubric experiment notice clinic talk boxes move',
  run: 'walk write doze sleep cheer phone down ride talk rest',
  light: 'day dusk night rain snow',
  fx: '의욕 피로 스트레스 꾸준 집중 스스로 친구 신뢰 짝신뢰 부부 체력 짝체력 짜증 정보 운 현금 대학통장 국어 수학 영어 사회 과학 표현 인문 자연 의약 예술',
}
const keys = Object.fromEntries(Object.entries(keyText).map(([k, v]) => [k, new Set(v.split(' '))]))
const emotes = new Set(['!', '?', '...', 'zzz', '♪', '♥', '땀', '욱', '반짝', '돈'])
const feedActs = new Set(
  'academy tutor live study online self hobby family rest school ride-me ride-partner ride-bus partner me money friend sleep morning weekend exam vacation weather grandma neighbor town mood hush away spell grew'.split(
    ' ',
  ),
)
const badWords = [
  '배우자',
  '보호자',
  '가상',
  '본편',
  '체험판',
  '지표',
  '준비도',
  '산출',
  '조율',
  '증빙',
  '결시',
  '인계',
  '비워 둔 시간',
  '마음의 여유',
  '열 번의 봄',
  '돌아온 질문',
  '자살',
  '자해',
]
const softWords = ['확정', '대조', '응시', '조용히', '천천히', '가만히', '한참', '조금씩', '비로소', '문득']
const goodDown = new Set(['피로', '스트레스', '짜증'])

// 게임 엔진 없이도 검사할 수 있게 조건문이 읽는 상태만 흉내 낸다.
function sampleState(turn, i) {
  const wave = (k) => Math.abs(Math.sin(turn * 12.9898 + i * 78.233 + k * 37.719)) % 1
  const stat = (k, lo = 12, hi = 95) => Math.round(lo + wave(k) * (hi - lo))
  const girl = i % 2,
    mom = Math.floor(i / 2) % 2
  const kinds = ['academy:1', 'academy:2', 'tutor:1', 'live:1', 'study:0', 'self:2', 'hobby:3', 'family', 'rest']
  return {
    turn,
    week: i % 4,
    name: girl ? '서윤' : '지호',
    seed: 1000 + i * 7919 + turn,
    family: { girl, mom, diff: i % 3 },
    temper: {
      social: wave(1) > 0.5,
      detail: wave(2) > 0.5,
      reason: wave(3) > 0.5,
      order: wave(4) > 0.5,
      sensitive: wave(5) > 0.5,
      competitive: wave(6) > 0.5,
      resilient: wave(7) > 0.5,
    },
    area: i % 11,
    dir: ['study', 'balance', 'like', 'easy', 'save'][i % 5],
    role: ['near', 'work', 'info', 'us'][i % 4],
    school: turn >= 84 ? '은평한빛고' : '',
    affinity: i % 6,
    interests: [stat(8, 0, 9), stat(9, 0, 9), stat(10, 0, 9), stat(11, 0, 9)],
    열정: stat(12),
    피로: stat(13),
    스트레스: stat(14),
    성실: stat(15),
    집중: stat(16),
    자율: stat(17),
    친구: stat(18),
    신뢰: stat(19),
    다른신뢰: stat(20),
    부부: stat(21),
    체력: stat(22),
    예민: stat(23),
    배우자: stat(24),
    행운: stat(25),
    정보: stat(26),
    현금: Math.round(wave(27) * 4000 - 300),
    debt: 0,
    보증금: 1000,
    국어: stat(28),
    수학: stat(29),
    영어: stat(30),
    사회: stat(31),
    과학: stat(32),
    표현: stat(33),
    board: Array.from({ length: 7 }, (_, d) => kinds[Math.floor(wave(40 + d) * kinds.length)]),
    flags: {},
    seen: {},
    count: {},
    style: {},
    streak: { tired: 0, stress: 0, cold: 0, low: 0, worn: 0, wornPartner: 0, rift: 0, red: 0, good: 0 },
    salary: [330, 250],
    album: [],
    log: [],
    history: [],
    record: [],
    keepsakes: [],
    picks: [],
    offers: [],
    queue: [],
    due: [],
    repeatMode: turn >= 120 ? 2 : 0,
    repeatFee: turn >= 120 ? 200 : 0,
    spouse: { policy: 'care', streak: 0 },
    partner: { mode: 'care', label: '저녁 챙기기', line: '' },
    commute: 12,
  }
}
// 조건과 글이 읽는 앞일을 찾아서, 그 일을 겪은 집과 겪지 않은 집을 섞어 만든다.
function readsOf(e) {
  const parts = [e.if, e.text, e.lines, ...(e.pick || []).flatMap((p) => [p.then, p.no, p.risk?.then, p.risk?.p])]
  const code = parts.filter((f) => typeof f === 'function').join(' ')
  const grab = (re) => [...code.matchAll(re)].map((m) => m[1])
  return {
    seen: [...new Set([...grab(/seen\??\.?\['([^']+)'\]/g), ...grab(/seen\.(\w+)/g)])],
    flags: [...new Set([...grab(/on\(\w+, '([^']+)'\)/g), ...grab(/flags\??\.([\w가-힣]+)/g), ...grab(/flags\['([^']+)'\]/g)])],
  }
}
function livedState(turn, i, { seen, flags }) {
  const s = sampleState(turn, i),
    coin = (k) => (Math.abs(Math.sin(i * 41.17 + k * 9.73 + turn)) * 1000) % 1 < 0.5
  seen.forEach((id, k) => coin(k) && (s.seen[id] = turn - 2 - (k % 5)))
  // met 은 앞에 키운 아이가 겪은 일의 목록이라 따로 둔다.
  // 이사와 전학은 언제였는지를 적는 이름표라 참이 아니라 달로 넣는다.
  flags.forEach((name, k) => name !== 'met' && coin(k + 50) && (s.flags[name] = /^(moved|movedFar|newSchool)$/.test(name) ? turn - 1 - (i % 6) : true))
  if (turn >= 116 && i % 3 === 1) s.registered = 0
  if (turn >= 120) {
    s.repeatMode = i % 4
    // 작년과 올해 모의고사가 있어야 두 번째 여름 이야기의 조건을 본다
    const test = (mean) => [{ turn: turn - 1, mean, scores: Array.from({ length: 6 }, (_, k) => ({ grade: 1 + ((i + k) % 6) })) }]
    s.mock = test(50 + (i % 5) * 8)
    s.lastMock = test(56)
  }
  if (i % 5 === 2) s.board = ['academy:1', 'academy:0', 'tutor:2', 'live:1', 'self:1', 'hobby:3', 'family']
  if (i % 7 === 3) s.부부 = 15
  return s
}
const prelude = `
const skills = ['국어','수학','영어','사회','과학','표현']
const grades = ${JSON.stringify(grades)}
const year = (s) => Math.floor(s.turn / 12), month = (s) => ((s.turn + 2) % 12) + 1, monthInSchool = (s) => s.turn % 12
const isVacation = (s) => [1, 7, 8].includes(month(s)), breakStart = () => true, breakEnd = () => true, schoolOut = (s) => month(s) === 2, atCamp = () => false
const stage = (s) => (year(s) < 4 ? 0 : year(s) < 7 ? 1 : year(s) < 10 ? 2 : 3)
const limit = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x))
const round = (v) => Math.round(10 * v) / 10
const mainTrack = (s) => s.interests.indexOf(Math.max(...s.interests))
function randomAt(seed, key) { let h = seed | 0; for (const ch of String(key)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const roll = (s, key, t = s.turn) => randomAt(s.seed, t + '/' + key)
const pickOne = (s, key, pool, t = s.turn) => pool[Math.floor(roll(s, key, t) * pool.length)]
const juniorWon = () => false, landed = (s) => s.registered != null
const lessonFee = { academy: [16, 19, 24, 24], tutor: [30, 36, 45, 45], live: [0, 0, 34, 34], study: [2, 2, 2, 2], online: [4, 4, 5, 5] }
const monthsSince = (s, role) => (s.role === role ? 0 : s.turn - (s.tended?.[role] ?? s.turn - 9))
const tookBefore = (s, kind, from = 0, to = s.turn) => s.history.some((h) => h.turn >= from && h.turn < to && h.board.some((k) => kind.split('|').includes(k.split(':')[0])))
const feeOf = (s) => s.board.reduce((a, k) => a + (lessonFee[k.split(':')[0]]?.[stage(s)] || 0), 0)
`
const errors = [],
  warns = [],
  rows = [],
  feeds = [],
  shown = []
const sandbox = vm.createContext({ console })
vm.runInContext(prelude + readFileSync(join(root, 'words.js'), 'utf8').replace("'use strict'", ''), sandbox)
const get = (code) => vm.runInContext(code, sandbox)
const tell = get('tell')
const loaded = {}
vm.runInContext(readFileSync(join(root, 'affairs.js'), 'utf8').replace("'use strict'", ''), sandbox)
const affairsIn = {}
for (const file of Object.keys(known).filter((f) => existsSync(join(root, f)))) {
  const code = readFileSync(join(root, file), 'utf8')
  try {
    const box = /^(affairs|after)-/.test(file) && get(known[file]),
      before = box && (Array.isArray(box) ? box.length : new Set(Object.keys(box))),
      names = new Set(Object.keys(get('affairs')))
    vm.runInContext(code, sandbox, { filename: file })
    loaded[file] = get(known[file])
    // 같은 상자에서 이 파일이 넣은 것만 가려낸다.
    if (Array.isArray(box)) loaded[file] = box.slice(before)
    else if (box) loaded[file] = Object.entries(box).filter(([id]) => !before.has(id))
    if (file.startsWith('affairs-')) affairsIn[file] = Object.entries(get('affairs')).filter(([k]) => !names.has(k))
  } catch (e) {
    if (files.includes(file)) errors.push(`${file}: 읽을 수 없다 — ${e.message}`)
  }
}
const allStories = Object.entries(loaded)
  .filter(([f]) => !isLines(f))
  .flatMap(([f, list]) => (Array.isArray(list) ? list.map((e) => ({ f, e })) : []))
const ids = new Map()
for (const { f, e } of allStories) {
  if (ids.has(e.id)) errors.push(`${f} ${e.id}: 같은 id가 ${ids.get(e.id)}에도 있다`)
  ids.set(e.id, f)
}
const extraIds = new Set()
const turnOf = (text) => {
  const m = /^(초5|초6|중1|중2|중3|고1|고2|고3|재수)-(\d{1,2})$/.exec(text || '')
  if (!m || +m[2] < 1 || +m[2] > 12) return null
  return grades.indexOf(m[1]) * 12 + ((+m[2] + 9) % 12)
}
const plain = (t) => t.replace(/\{[가-힣]+\}/g, '이름')
function checkText(where, text, lo, hi) {
  if (typeof text !== 'string' || !text.trim()) {
    errors.push(`${where}: 글이 비었다`)
    return
  }
  const n = plain(text).length
  if (n > hi * 1.25 || n < lo * 0.6) errors.push(`${where}: 길이 ${n}자 (${lo}~${hi}자)`)
  else if (n > hi || n < lo) warns.push(`${where}: 길이 ${n}자 (${lo}~${hi}자 권장)`)
  for (const [, tag] of text.matchAll(/\{([^}]*)\}/g)) {
    if (!get(`!!nameTags[${JSON.stringify(tag)}]`) && !(tag === '과목' && where.startsWith('feed')))
      errors.push(`${where}: 모르는 이름표 {${tag}}`)
  }
  for (const m of text.matchAll(/\{([가-힣]+)\}(이|가|은|는|을|를|과|와|야|아|로|으로|랑|이랑)(?=[\s,.!?”’]|$)/g))
    errors.push(`${where}: '${m[0]}' 조사는 이/가, 은/는, 을/를 꼴로 쓴다`)
  if (/\{[가-힣]+\}(이|은|을|과|이랑|으로|아|이에요|이네)\/(?!가|는|를|와|랑|로|야|예요|네)/.test(text))
    errors.push(`${where}: 조사 짝이 잘못됐다`)
  for (const w of badWords) if (text.includes(w)) errors.push(`${where}: 쓰지 않는 말 '${w}'`)
  for (const w of softWords) if (text.includes(w)) warns.push(`${where}: 다시 볼 말 '${w}'`)
  if (/\d\s*h\b/.test(text)) errors.push(`${where}: 시간 단위 h`)
  if (/—|–/.test(text)) errors.push(`${where}: 줄표를 쓰지 않는다`)
  if (/"|'/.test(text)) warns.push(`${where}: 곧은 따옴표. “ ” ‘ ’를 쓴다`)
  if ((text.match(/“/g) || []).length !== (text.match(/”/g) || []).length)
    errors.push(`${where}: 따옴표 짝이 맞지 않는다`)
}
const parse = (fx) => [...String(fx || '').matchAll(/([가-힣]+)([+-]\d+(?:\.\d+)?)/g)].map((m) => [m[1], +m[2]])
function checkFx(where, fx, allowEmpty = false) {
  if (!fx) {
    if (!allowEmpty) errors.push(`${where}: 효과가 없다`)
    return []
  }
  const list = parse(fx)
  const rest = String(fx).replace(/([가-힣]+)([+-]\d+(?:\.\d+)?)/g, '').trim()
  if (rest) errors.push(`${where}: 효과를 읽을 수 없다 '${rest}'`)
  for (const [k, n] of list) {
    if (!keys.fx.has(k)) errors.push(`${where}: 모르는 효과 '${k}'`)
    const cap = ['현금', '대학통장'].includes(k) ? 900 : ['국어', '수학', '영어', '사회', '과학', '표현'].includes(k) ? 4 : 18
    if (Math.abs(n) > cap) warns.push(`${where}: 효과가 크다 ${k}${n}`)
  }
  if (new Set(list.map(([k]) => k)).size !== list.length) errors.push(`${where}: 같은 효과가 두 번`)
  return list
}
const isGood = (k, n) => (goodDown.has(k) ? n < 0 : n > 0)
function checkKey(where, name, value, optional = true) {
  if (value == null) {
    if (!optional) errors.push(`${where}: ${name}이(가) 없다`)
    return
  }
  // 요청서의 그림 한 칸을 바로 부르는 자리('moments3:2')도 쓸 수 있다.
  if (name === 'place' && /^(moments[234]|works|regions|house|places|outside):[1-9]$/.test(value)) return
  if (!keys[name].has(value)) errors.push(`${where}: ${name} 열쇠말이 아니다 '${value}'`)
}
let quoted = 0,
  total = 0,
  costless = 0,
  options = 0,
  nounEnd = 0
const marks = {}
for (const file of files.filter((f) => !isLines(f))) {
  const list = loaded[file]
  if (!Array.isArray(list)) continue
  const prefix = { 'crises.js': 'h-', 'once.js': 'o-', 'fund.js': 'u-' }[file] || (file.match(/stories-(\w)/)?.[1] || 'w') + '-',
    // 예전 이야기에서 옮겨 온 두 갈래는 예전 id 를 그대로 쓴다.
    ours = (id) => id.startsWith(prefix) || (file.startsWith('affairs-') && /^(a-left|c-bully)/.test(id))
  for (const e of list) {
    const at = `${file} ${e.id}`
    total++
    if (!/^[a-z][a-z0-9-]+$/.test(e.id || '')) errors.push(`${at}: id 모양`)
    else if (!ours(e.id)) errors.push(`${at}: id는 '${prefix}'로 시작한다`)
    let turns = []
    if (file === 'crises.js') {
      if (typeof e.crisis !== 'function') errors.push(`${at}: crisis 조건이 없다`)
      if (!(e.gap >= 1)) errors.push(`${at}: gap이 없다`)
      turns = [30, 55, 90, 110]
    } else if (e.at) {
      turns = [e.at].flat().map(turnOf)
      if (turns.some((t) => t == null)) errors.push(`${at}: at 모양 '${e.at}'`)
    } else if (e.from || e.to) {
      const a = turnOf(e.from),
        b = turnOf(e.to)
      if (a == null || b == null || a > b) errors.push(`${at}: from/to 모양`)
      else
        for (let t = a; t <= b; t++)
          if (!e.months || e.months.includes(((t + 2) % 12) + 1)) turns.push(t)
      if (!turns.length) errors.push(`${at}: 일어날 수 있는 달이 없다`)
    } else if (!e.chain) errors.push(`${at}: at, from/to, chain 중 하나가 필요하다`)
    if (e.chain) {
      const parent = allStories.find((x) =>
        x.e.pick?.some((p) => [p.next, p.risk?.next].some((n) => n && n.split(':')[0] === e.id)),
      )
      // 계절 한정 카드(once.js)를 고르면 오는 뒷이야기는 카드가 부모다.
      const card = readFileSync(join(root, 'once.js'), 'utf8').split('\n').some((l) => /^\s*back: /.test(l) && l.includes(`'${e.id}'`))
      const beat = Object.values(affairsIn)
        .flat()
        .some(([, a]) => [a.open, a.good, a.bad, ...(a.beats || []).map((b) => b.id), ...Object.values(a.later || {}).map((l) => l?.[0])].includes(e.id))
      if (!parent && !card && !beat) warns.push(`${at}: 이 사건으로 이어지는 선택이 없다`)
      turns = turns.length ? turns : [30, 60, 95, 112, 124]
    }
    if (e.if && typeof e.if !== 'function') errors.push(`${at}: if는 함수여야 한다`)
    checkKey(at, 'topic', e.topic, false)
    checkKey(at, 'place', e.place, false)
    // 누가 나오는지는 집 형편에 따라 달라질 수 있다.
    for (const who of typeof e.who === 'function' ? new Set(turns.slice(0, 12).flatMap((n) => [0, 1, 2, 3, 4, 5].map((i) => e.who(sampleState(n, i))))) : [e.who])
      checkKey(at, 'who', who, false)
    checkKey(at, 'face', e.face)
    checkKey(at, 'tone', e.tone)
    checkKey(at, 'alarm', e.alarm)
    checkKey(at, 'light', e.light)
    checkKey(at, 'form', e.form)
    if (!e.title || plain(e.title).length > 22) errors.push(`${at}: 제목 '${e.title}'`)
    else if (plain(e.title).length > 18) warns.push(`${at}: 제목이 길다 '${e.title}'`)
    const states = turns.filter((t) => t != null).slice(0, 12).flatMap((t) => [0, 1, 2, 3].map((i) => sampleState(t, i)))
    if (!states.length) states.push(sampleState(40, 1))
    // 앞 이야기를 겪은 집도 본다. 그래야 한 번만 나오는 글까지 다 읽는다.
    const reads = readsOf(e),
      lived = turns.filter((t) => t != null).slice(0, 12)
    if (lived.length) for (let i = 0; i < 160; i++) states.push(livedState(lived[i % lived.length], i, reads))
    const fit = states.filter((s) => {
      try {
        return !e.if || e.if(s)
      } catch {
        return false
      }
    })
    const readers = fit.length ? fit.slice(0, 60) : states.slice(0, 8)
    let possible = 0
    for (const s of states) {
      try {
        if (!e.if || e.if(s)) possible++
        if (e.crisis) e.crisis(s)
      } catch (err) {
        errors.push(`${at}: 조건에서 오류 — ${err.message}`)
        break
      }
    }
    if (e.week != null && ![0, 1, 2, 3, 'before', 'exam', 'after'].includes(e.week)) errors.push(`${at}: week '${e.week}'`)
    if (e.if && !possible) warns.push(`${at}: 표본 상태에서 조건이 한 번도 맞지 않았다`)
    const seenText = new Set()
    for (const s of readers) {
      let text
      try {
        text = typeof e.text === 'function' ? e.text(s) : e.text
      } catch (err) {
        errors.push(`${at}: text 함수 오류 — ${err.message}`)
        break
      }
      if (seenText.has(text)) continue
      seenText.add(text)
      checkText(`${at} text`, text, e.form && e.form !== 'scene' ? 15 : 40, e.form && e.form !== 'scene' ? 100 : 160)
    }
    if ([...seenText].some((t) => /“/.test(t || '')) || ['chat', 'call'].includes(e.form)) quoted++
    if (e.form && e.form !== 'scene') {
      const lines = typeof e.lines === 'function' ? e.lines(states[0]) : e.lines
      if (!Array.isArray(lines) || !lines.length) errors.push(`${at}: lines가 없다`)
      else
        for (const l of lines) {
          if (e.form === 'letter') checkText(`${at} lines`, l, 4, 90)
          else if (e.form === 'bill') {
            checkText(`${at} lines`, l[0], 1, 24)
            if (typeof l[1] !== 'number') errors.push(`${at}: bill 금액은 숫자`)
          } else {
            if (!Array.isArray(l) || l.length !== 2) errors.push(`${at}: lines 모양`)
            else checkText(`${at} lines`, l[1], 1, 90)
          }
        }
    }
    if (!Array.isArray(e.pick) || e.pick.length < 2 || e.pick.length > 3) {
      errors.push(`${at}: 선택지는 2~3개`)
      continue
    }
    const effects = []
    e.pick.forEach((p, i) => {
      const w = `${at} [${i + 1}]`
      options++
      if (!p.say || plain(p.say).length > 38) errors.push(`${w}: 선택지 글 '${p.say}'`)
      else {
        if (plain(p.say).length > 32) warns.push(`${w}: 선택지가 길다 '${p.say}'`)
        checkText(`${w} say`, p.say, 3, 38)
        if (!/(다|요|”|죠|자|까\?|까)[.!?]?$/.test(p.say.trim())) {
          nounEnd++
          errors.push(`${w}: 문장이나 한마디로 끝낸다 '${p.say}'`)
        }
      }
      for (const h of [p.heat, p.risk?.heat]) if (h != null && !(Math.abs(h) <= 40)) errors.push(`${w}: heat ${h}`)
      if (!keys.mark.has(p.mark)) errors.push(`${w}: mark '${p.mark}'`)
      marks[p.mark] = (marks[p.mark] || 0) + 1
      const list = checkFx(`${w} fx`, p.fx)
      effects.push(Object.fromEntries(list))
      if (list.length > 5) warns.push(`${w}: 효과가 ${list.length}개`)
      const loses = list.some(([k, n]) => !isGood(k, n))
      if (!loses && !p.board && !p.risk) {
        costless++
        warns.push(`${w}: 잃는 것이 없다 (${p.fx})`)
      }
      const told = new Set()
      for (const s of readers) {
        let then
        try {
          then = typeof p.then === 'function' ? p.then(s) : p.then
        } catch (err) {
          errors.push(`${w}: then 함수 오류 — ${err.message}`)
          break
        }
        if (!told.has(then)) checkText(`${w} then`, then, 40, 150)
        told.add(then)
        if (typeof p.then !== 'function') break
      }
      for (const n of ['face', 'tone', 'who', 'place', 'mini', 'light']) checkKey(w, n, p[n])
      if (p.need && !/^[가-힣]+(>=|<=)-?\d+$/.test(p.need)) errors.push(`${w}: need 모양 '${p.need}'`)
      if (p.flag && !/^(-?[a-zA-Z][\w-]*(@\d+)?)(\s+-?[a-zA-Z][\w-]*(@\d+)?)*$/.test(p.flag))
        errors.push(`${w}: flag 모양 '${p.flag}'`)
      if (
        p.board &&
        !/^(rest|[+-](academy|tutor|live|study|online|self|hobby|family)(:\d)?)(\s+(rest|[+-](academy|tutor|live|study|online|self|hobby|family)(:\d)?))*$/.test(
          p.board,
        )
      )
        errors.push(`${w}: board 모양 '${p.board}'`)
      for (const n of [p.next, p.risk?.next]) {
        if (!n) continue
        const m = /^([a-z][a-z0-9-]+):(\d{1,2})$/.exec(n)
        if (!m) errors.push(`${w}: next 모양 '${n}'`)
        else if (!ids.has(m[1]) && !extraIds.has(m[1])) errors.push(`${w}: 없는 사건으로 이어진다 '${m[1]}'`)
      }
      if (p.risk) {
        checkFx(`${w} risk.fx`, p.risk.fx)
        for (const n of ['face', 'tone', 'who', 'place', 'mini', 'light']) checkKey(`${w} risk`, n, p.risk[n])
        const bad = new Set()
        for (const s of readers) {
          const prob = typeof p.risk.p === 'function' ? p.risk.p(s) : p.risk.p
          if (!(prob >= 0 && prob <= 1)) {
            errors.push(`${w}: risk.p ${prob}`)
            break
          }
          const then = typeof p.risk.then === 'function' ? p.risk.then(s) : p.risk.then
          if (!bad.has(then)) checkText(`${w} risk.then`, then, 40, 150)
          bad.add(then)
        }
      }
    })
    if (new Set(e.pick.map((p) => p.mark)).size === 1) warns.push(`${at}: 두 선택의 방식(mark)이 같다`)
    for (let i = 0; i < effects.length; i++)
      for (let j = 0; j < effects.length; j++) {
        if (i === j || e.pick[i].need || e.pick[i].risk || e.pick[i].board || e.pick[j].board) continue
        const all = new Set([...Object.keys(effects[i]), ...Object.keys(effects[j])])
        const value = (o, k) => (o[k] || 0) * (goodDown.has(k) ? -1 : 1)
        if ([...all].every((k) => value(effects[i], k) >= value(effects[j], k)) && i !== j)
          errors.push(`${at}: 선택 ${i + 1}이 선택 ${j + 1}보다 모든 면에서 낫다`)
      }
    rows.push({ file, e, turns: e.chain ? [] : turns })
    shown.push(e)
  }
}
// 흐르는 줄 하나가 쓰는 열쇠말
function checkLine(w, r) {
  checkText(w, typeof r.t === 'function' ? r.t(sampleState(40, 1)) : r.t, 24, 100)
  for (const k of ['place', 'who', 'face', 'run', 'light']) checkKey(w, k, r[k], k !== 'place')
  if (r.emote && !emotes.has(r.emote)) errors.push(`${w}: emote '${r.emote}'`)
  if (r.fx) checkFx(w, r.fx)
}
for (const file of files.filter((f) => f.startsWith('after') && loaded[f])) {
  let n = 0
  for (const [id, rows] of loaded[file]) {
    const e = allStories.find((x) => x.e.id === id)?.e
    if (!e) {
      errors.push(`${file} ${id}: 그런 이야기가 없다`)
      continue
    }
    if (!Array.isArray(rows) || rows.length > e.pick.length) errors.push(`${file} ${id}: 보기는 ${e.pick.length}개인데 줄이 ${rows?.length}개`)
    rows.forEach?.((r, i) => {
      if (!r) return
      n++
      checkLine(`${file} ${id} [${i + 1}]`, r)
      if (r.w != null && !(r.w >= 1 && r.w <= 8)) errors.push(`${file} ${id} [${i + 1}]: w ${r.w}`)
      if (r.slip) checkLine(`${file} ${id} [${i + 1}] slip`, r.slip)
      if (r.slip && !e.pick[i]?.risk) errors.push(`${file} ${id} [${i + 1}]: 틀어질 일이 없는 보기에 slip 이 있다`)
    })
  }
  console.log(`\n${file} 그 뒤 ${loaded[file].length}개 이야기, 줄 ${n}개`)
}
for (const [file, list] of Object.entries(affairsIn).filter(([f]) => files.includes(f)))
  for (const [key, a] of list) {
    const at = `${file} ${key}`,
      has = (id) => allStories.find((x) => x.e.id === id)?.e
    for (const k of ['name', 'who', 'open', 'heat', 'push', 'help', 'aid', 'why', 'say', 'lines', 'beats', 'good', 'bad', 'letter']) if (!a[k]) errors.push(`${at}: ${k} 가 없다`)
    if (plain(a.name || '').length > 12) errors.push(`${at}: 이름표가 길다 '${a.name}'`)
    for (const id of [a.open, a.good, a.bad, ...(a.beats || []).map((b) => b.id), ...Object.values(a.later || {}).map((l) => l?.[0])])
      if (id && !has(id)) errors.push(`${at}: 이야기 '${id}' 가 없다`)
    for (const k of Object.keys(a.push || {})) if (!['스트레스', '피로', '열정', '신뢰', '부부', '체력', '배우자', '예민', '친구', '집중'].includes(k)) errors.push(`${at}: push '${k}'`)
    for (const r of a.help?.role || []) if (!['near', 'work', 'info', 'us'].includes(r)) errors.push(`${at}: help.role '${r}'`)
    for (const d of a.help?.dir || []) if (!['study', 'balance', 'like', 'easy', 'save'].includes(d)) errors.push(`${at}: help.dir '${d}'`)
    for (const [k, least] of [['hot', 7], ['mid', 6], ['ease', 5]]) {
      const n = (a.lines || []).filter((r) => (r.when || 'mid') === k).length
      if (n < least) warns.push(`${at}: ${k} 줄이 ${n}개 (${least}개 이상)`)
      if ((a.say?.[k] || []).length < 3) warns.push(`${at}: ${k} 말풍선이 모자란다`)
    }
    ;(a.lines || []).forEach((r, i) => checkLine(`${at} 줄 ${i}`, r))
    checkText(`${at} why`, a.why, 30, 150)
    checkText(`${at} aid`, a.aid, 14, 70)
    for (const how of ['good', 'bad']) checkText(`${at} letter.${how}`, a.letter?.[how], 20, 120)
  }
for (const file of files.filter((f) => f.startsWith('feed') && Array.isArray(loaded[f]))) {
  // feed-home.js 는 읽힐 때 feed.js 뒤에 붙는다. 저마다 제 몫만 센다.
  const lines = file === 'feed.js' ? loaded[file].filter((r) => !loaded['feed-home.js']?.includes(r)) : loaded[file],
    dup = new Set()
  lines.forEach((r, i) => {
    const w = `${file.slice(0, -3)} ${i} (${r.act})`
    if (!feedActs.has(r.act)) errors.push(`${w}: act '${r.act}'`)
    checkText(w, typeof r.t === 'function' ? r.t(sampleState(40, i % 4)) : r.t, 14, 88)
    checkKey(w, 'place', r.place)
    checkKey(w, 'who', r.who)
    checkKey(w, 'face', r.face)
    checkKey(w, 'run', r.run)
    checkKey(w, 'light', r.light)
    if (r.emote && !emotes.has(r.emote)) errors.push(`${w}: emote '${r.emote}'`)
    if (r.st && !(Array.isArray(r.st) && r.st.every((x) => x >= 0 && x <= 3))) errors.push(`${w}: st`)
    if (r.fx) checkFx(w, r.fx)
    if (r.when != null && ![r.when].flat().every((x) => [-1, 0, 1].includes(x))) errors.push(`${w}: when`)
    if (dup.has(r.t)) errors.push(`${w}: 같은 줄이 두 번`)
    dup.add(r.t)
    if (r.if)
      for (let k = 0; k < 6; k++)
        try {
          r.if(sampleState(30 + k * 17, k))
        } catch (err) {
          errors.push(`${w}: 조건 오류 — ${err.message}`)
          break
        }
    feeds.push(r)
  })
  const table = {}
  for (const r of lines) for (const st of r.st || [0, 1, 2, 3]) ((table[r.act] ||= [0, 0, 0, 0])[st]++)
  console.log('\n' + file + ' 흐르는 한 줄', lines.length + '개 · 종류별 [초, 중, 고, 재수]')
  for (const [k, v] of Object.entries(table)) console.log('  ' + k.padEnd(13), v.join(' / '))
}
if (rows.length) {
  const fixed = rows.filter((r) => r.e.at).length,
    pool = rows.filter((r) => r.e.from).length,
    chain = rows.filter((r) => r.e.chain).length
  console.log(`\n사건 ${rows.length}개 · 정해진 달 ${fixed} · 뽑기 ${pool} · 이어지는 일 ${chain}`)
  console.log(
    `말이나 대화가 있는 사건 ${Math.round((quoted / total) * 100)}% · 선택지 ${options}개 중 잃는 것 없음 ${costless}개`,
  )
  console.log(
    '방식: ' +
      Object.entries(marks)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => k + ' ' + v)
        .join(' · '),
  )
  const extra = {
    '갈림길 잠금(need)': rows.filter((r) => r.e.pick.some((p) => p.need)).length,
    '위험(risk)': rows.filter((r) => r.e.pick.some((p) => p.risk)).length,
    '이어짐(next)': rows.filter((r) => r.e.pick.some((p) => p.next || p.risk?.next)).length,
    '대화·영수증 모양(form)': rows.filter((r) => r.e.form && r.e.form !== 'scene').length,
    '사진 후보(photo)': rows.filter((r) => r.e.photo).length,
    '큰일(big)': rows.filter((r) => r.e.big).length,
  }
  console.log(
    Object.entries(extra)
      .map(([k, v]) => k + ' ' + v)
      .join(' · '),
  )
  const cal = {}
  for (const r of rows)
    for (const t of r.turns.filter((x) => x != null)) {
      const c = (cal[t] ||= { at: [], pool: 0 })
      if (r.e.at) c.at.push(r.e.id)
      else c.pool++
    }
  if (!files.every((f) => f === 'crises.js')) {
    console.log('\n달마다 정해진 일과 뽑을 수 있는 일')
    for (const t of Object.keys(cal).sort((a, b) => a - b))
      console.log(
        `  ${grades[Math.floor(t / 12)]} ${String(((+t + 2) % 12) + 1).padStart(2)}월  뽑기 ${String(cal[t].pool).padStart(2)}  ${cal[t].at.join(' ')}`,
      )
  }
}
if (showCount || showId) {
  const pool = showId ? shown.filter((e) => e.id.includes(showId)) : shown
  for (let n = 0; n < Math.min(showId ? pool.length : showCount, pool.length); n++) {
    const e = showId ? pool[n] : pool[Math.floor(Math.random() * pool.length)]
    const turn = (e.at && turnOf([e.at].flat()[0])) ?? (e.from && turnOf(e.from)) ?? 60
    for (const [girl, mom, name] of [
      [1, 1, '서윤'],
      [0, 0, '지호'],
    ]) {
      const s = { ...sampleState(turn, 1), name, family: { girl, mom, diff: 1 } }
      if (e.if && !e.if(s)) console.log(`\n(${name} 집에서는 조건이 맞지 않을 수 있다)`)
      console.log(`\n── ${e.id} · ${e.at || (e.from ? e.from + '~' + e.to : '이어지는 일')} · ${name} · ${mom ? '엄마' : '아빠'}`)
      console.log('■ ' + tell(s, e.title))
      if (e.lines)
        for (const l of typeof e.lines === 'function' ? e.lines(s) : e.lines)
          console.log('  | ' + (Array.isArray(l) ? tell(s, l[0]) + ': ' + (typeof l[1] === 'number' ? l[1] + '만' : tell(s, l[1])) : tell(s, l)))
      console.log(tell(s, e.text))
      for (const p of e.pick) {
        console.log(`  ▸ ${tell(s, p.say)}   [${p.fx}${p.board ? ' | 시간표 ' + p.board : ''}${p.need ? ' | 조건 ' + p.need : ''}]`)
        console.log('     ' + tell(s, p.then))
        if (p.risk) console.log('     (안 풀리면) ' + tell(s, p.risk.then) + `   [${p.risk.fx}]`)
      }
    }
  }
}
console.log(`\n오류 ${errors.length}개, 경고 ${warns.length}개`)
errors.slice(0, 80).forEach((e) => console.log('  ✗ ' + e))
warns.slice(0, 60).forEach((e) => console.log('  · ' + e))
if (warns.length > 60) console.log(`  · 그 밖의 경고 ${warns.length - 60}개`)
process.exit(errors.length ? 1 : 0)
