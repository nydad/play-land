#!/usr/bin/env node
// 이야기 데이터가 규격에 맞는지 검사한다.
//   node tools/story_check.mjs                    있는 이야기 파일 전부
//   node tools/story_check.mjs stories-a.js       한 파일
//   node tools/story_check.mjs affairs-a.js      이어지는 일 한 파일(그 안에 적은 '그 뒤' 줄까지)
//   node tools/story_check.mjs slides.js         내리막의 줄과 내레이션
//   node tools/story_check.mjs stories-a.js --show 5   실제 이름을 넣은 문장을 무작위로 보기
// ✗ 는 틀린 것, □ 는 있어야 하는데 아직 안 쓴 글, · 는 다시 볼 것이다. ✗ 나 □ 가 있으면 실패로 끝난다.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { codeOf, root, seatOf } from '../build/web.mjs'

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
  'stories-g.js': 'storiesG',
  'stories-p.js': 'storiesP',
  'stories-q.js': 'storiesQ',
  'stories-m.js': 'storiesM',
  'stories-n.js': 'storiesN',
  'stories-y.js': 'storiesY',
  'stories-r.js': 'storiesR',
  'stories-s.js': 'storiesS',
  'stories-l.js': 'storiesL',
  // 같이 사는 동물 이야기. 앞글자는 t 다
  'thinglist.js': 'storiesPet',
  'once.js': 'storiesOnce',
  'fund.js': 'storiesFund',
  'crises.js': 'crises',
  'feed.js': 'feedLines',
  'feed-home.js': 'homeLines',
  'feed-n.js': 'linesN',
  'feed-y.js': 'linesY',
  'feed-r.js': 'linesR',
  'feed-l.js': 'linesL',
  'feed-kid2.js': 'linesKid2',
  'feed-kid.js': 'linesKid',
  'slides.js': 'slides',
  // 이어지는 일과 그 뒤의 줄. 한 상자(affairStories, afterBook)에 여러 파일이 나눠 담는다.
  ...Object.fromEntries([...'abcdefghijklmnopqrstu'].map((k) => [`affairs-${k}.js`, 'affairStories'])),
  ...Object.fromEntries(['a', 'b', 'c', 'd'].map((k) => [`after-${k}.js`, 'afterBook'])),
  // 이야기와 그 뒤의 줄을 한 파일에 담는다. afterBook 을 채우므로 affairs.js 다음에 읽는다.
  'stories-u.js': 'storiesU',
  'stories-v.js': 'storiesV',
  'stories-w.js': 'storiesW',
  'stories-q2.js': 'storiesQ2',
  'stories-z2.js': 'storiesZ2',
  'stories-hx.js': 'storiesHx',
  'stories-ho.js': 'storiesHo',
}
// 흐르는 한 줄을 모아 둔 파일
const isLines = (f) => f.startsWith('feed') || f.startsWith('after') || f === 'slides.js'
const wanted = args.filter((a) => a.endsWith('.js')).map((a) => a.split('/').at(-1))
const files = (wanted.length ? wanted : Object.keys(known)).filter((f) => existsSync(join(root, seatOf(f))))
if (!files.length) {
  console.log('검사할 파일이 없다')
  process.exit(1)
}
const grades = ['초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '재수']
const keyText = {
  place:
    'living room roomDay desk kitchen kitchenNight door shutDoor dinner paper chat fridge screen peek street academy academyDesk carsNight carFront carBack wayHome shadows umbrella studyCafe liveClass busStop subway playground river riverBike beach snack store library pharmacy clinic hospital er office bank pcRoom elevator moving grandma train airport moms gate classroom meeting hallway lab field club cafeteria nurse gym hall counsel tripBus editRoom examRoom interviewRoom dawn lunchbox graduation univ univSpring dorm bootcamp temple cathedral church',
  who: 'me child partner couple meOnly partnerOnly family friend crush teacher teacherMe teacherM tutor rival grandma grandmaMe grandpa grandpaMe choi moms leader boss neighborDad upstairs guard principal cook consultant discipline interviewer mate doctor nurse landlord laundry none firstMe firstKid firstAll',
  face: 'home school uneasy sulky sleepy giggle focus quiet cheer proud startled shy',
  tone: 'smile listen tired awkward tears nag call upset',
  alarm: 'talk bell phone chat letter knock calendar pay academy alert',
  topic: '학원 학교 친구 가족 부부 할머니 직장 돈 몸 폰 사랑 꿈 이웃 명절 입시 집 사춘기 놀이',
  mark: '나서기 기다리기 밀기 쉬게 돈 아끼기 함께 규칙 웃기 묻기 정보 맡기기',
  form: 'scene chat bill letter call',
  mini: 'route rush notice talk move',
  run: 'walk write doze sleep cheer phone down ride talk rest',
  light: 'day dusk night rain snow',
  fx: '의욕 피로 스트레스 꾸준 집중 스스로 친구 신뢰 짝신뢰 부부 체력 짝체력 짜증 정보 운 현금 대학통장 국어 수학 영어 사회 과학 표현 인문 자연 의약 예술',
}
const keys = Object.fromEntries(Object.entries(keyText).map(([k, v]) => [k, new Set(v.split(' '))]))
const emotes = new Set(['!', '?', '...', 'zzz', '♪', '♥', '땀', '욱', '반짝', '돈'])
const feedActs = new Set(
  'academy tutor live study online self hobby family rest school ride-me ride-partner ride-bus partner me money friend sleep morning weekend exam vacation weather grandma neighbor town high mood hush away spell grew aim dorm dormhome dormback love result heart pal life'.split(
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
  // 세 달, 네 달, 3일, 4일처럼 흔히 쓰는 말로 적는다.
  '석 달',
  '넉 달',
  '사흘',
  '나흘',
  '닷새',
  '엿새',
]
const softWords = ['확정', '대조', '응시', '조용히', '천천히', '가만히', '한참', '조금씩', '비로소', '문득']
const goodDown = new Set(['피로', '스트레스', '짜증'])
const skillNames = ['국어', '수학', '영어', '사회', '과학', '표현']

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
    // 앞 회차가 있는 집. 다섯에 하나는 다음 세대, 하나는 첫 회차다.
    elder: i % 5 === 4 ? null : { kind: i % 5 === 3 ? 'next' : 'second', name: i % 3 ? '우진' : '예린', girl: i % 3 ? 0 : 1, mom: i % 2, tie: 'home', far: i % 2 === 1, college: i % 4 < 3 ? '한국대' : '', hired: i % 7 === 0, area: i % 11, style: ['기다리기', '밀기', '웃기'][i % 3], temper: {}, job: '회사원', sib: { name: '유찬', girl: +(i % 4 > 1) } },
    vows: [],
    things: [],
    buzz: [],
    snaps: [],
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
    high: { want: null, hope: null, aim: null, from: null, prep: 0, log: [], sent: {}, fee: null, low: false, left: null },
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
  // 자사고에 간 집과 거기서 전학한 집, 집에서 학교까지의 거리도 섞는다.
  if (turn >= 84 && turn < 120) {
    // 여섯 갈래에 간 집을 고루 섞는다. 갈래마다 글과 조건이 다르다.
    const went = ['', 'jasa', '', 'sci', '', 'lang', 'jasa', 'art', 'gift', 'work', '', 'job'][i % 12]
    if (went) get('enterHigh')(s, went)
    else s.commute = [12, 28, 48][i % 3]
    if (typeof s.flags.leftJasa === 'boolean') s.flags.leftJasa = turn - 2
  }
  // 중학교에서는 냉장고에 붙은 목표와 낸 원서, 성적표를 섞는다.
  if (turn >= 48 && turn < 84) {
    const wide = [null, 'sci', 'lang', 'jasa', 'art', 'work', 'local'],
      [want, hope] = [wide[i % 7], coin(90) ? wide[1 + ((i * 3) % 5)] : null]
    Object.assign(s.high, { want, hope, aim: hope || want, from: turn - 3, prep: (i % 5) / 2 })
    const cards = [57, 64, 69, 76, 81].filter((t) => t <= turn)
    s.flags.reports = cards.map((t, k) => ({
      turn: t,
      name: ['중1 2학기', '중2 1학기', '중2 2학기', '중3 1학기', '중3 2학기'][k] + ' 성적표',
      rows: skillNames.map((sub, n) => ({ sub, score: 45 + ((i * 13 + n * 17 + k * 5) % 55), grade: 'ABCDE'[(i + n + k) % 5] })),
    }))
    if (turn >= 74) for (const [k, key] of ['gift', 'sci', 'lang', 'jasa', 'art', 'work', 'job'].entries()) if ((i + k) % 5 === 0) s.high.sent[key] = { turn: turn - 1, in: [null, true, false][(i + turn + k) % 3] }
  }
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
// 역할과 방향 카드의 이름은 course.js 에 적힌 그대로 읽는다.
const cardTable = (name) => new RegExp(`\\nconst ${name} = \\{[\\s\\S]*?\\n\\}\\n`).exec(codeOf('course.js'))?.[0] || `const ${name} = {}\n`
const prelude = `${cardTable('meRoles')}${cardTable('childDirs')}
const jasaSchool = '별마루고', recordLocation = () => {}, artOf = (s) => s.seed % 3
const towns = Array.from({ length: 11 }, () => [0, 0, 0, 0, '', ['은평한빛고', '은평누리고']]), vacancyOf = () => '은평누리고'
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0), sum = (list) => list.reduce((a, b) => a + b, 0)
const gradeNorm = [26, 31, 36, 42, 47, 52, 56, 60, 64, 68, 72], normOf = (s) => gradeNorm[year(s)]
const standing = (s, sub) => { const gap = s[skills[sub]] - normOf(s), level = gap < -13 ? 0 : gap < -5 ? 1 : gap < 6 ? 2 : gap < 15 ? 3 : 4; return { level, gap, word: ['많이 처졌어요', '조금 처졌어요', '보통이에요', '꽤 잘해요', '아주 잘해요'][level] } }
const natures = [{ key: 'people', is: (s) => s.temper.social }, { key: 'drive', is: (s) => s.temper.competitive && !s.temper.sensitive }, { key: 'detail', is: (s) => s.temper.detail }]
const elderKid = (s) => s.elder?.kind === 'second', nextKid = (s) => s.elder?.kind === 'next', finished = (s) => year(s) >= 9 && !!s.sat, awayNow = () => false, numb = (s) => (s.streak.numb || 0) >= 12, weekNo = (s) => s.turn * 4 + s.week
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
const lineWords = () => '합격선은 내신 2.0등급', colleges = [{}], goalOf = () => 0, nearGoal = () => 0, dating = () => true
const juniorWon = () => false, landed = (s) => s.registered != null
const lessonFee = { academy: [16, 19, 24, 24], tutor: [30, 36, 45, 45], live: [0, 0, 34, 34], study: [2, 2, 2, 2], online: [4, 4, 5, 5] }
const monthsSince = (s, role) => (s.role === role ? 0 : s.turn - (s.tended?.[role] ?? s.turn - 9))
const tookBefore = (s, kind, from = 0, to = s.turn) => s.history.some((h) => h.turn >= from && h.turn < to && h.board.some((k) => kind.split('|').includes(k.split(':')[0])))
const feeOf = (s) => s.board.reduce((a, k) => a + (lessonFee[k.split(':')[0]]?.[stage(s)] || 0), 0)
`
const errors = [],
  blanks = [],
  warns = [],
  rows = [],
  feeds = [],
  shown = []
// 뒤의 셋은 crises.js 가 스스로 정한다. 그보다 먼저 읽는 once.js 에는 여기 것을 쓴다.
const sandbox = vm.createContext({ console, forCollege: () => true, inDorm: () => false, pastHome: () => 0 })
vm.runInContext(prelude + codeOf('words.js').replace("'use strict'", ''), sandbox)
const get = (code) => vm.runInContext(code, sandbox)
const tell = get('tell')
const loaded = {}
// 고등학교 입시(highs.js)는 이야기의 글과 조건이 묻는 함수라 엔진 없이도 읽어 둔다.
for (const file of ['highs.js', 'slides.js', 'affairs.js', 'forms.js', 'paths.js', 'hearts.js', 'plays.js', 'play-match.js']) {
  try {
    vm.runInContext(codeOf(file).replace("'use strict'", ''), sandbox, { filename: file })
  } catch (e) {
    console.log(`${file}: 읽을 수 없다 — ${e.message}`)
    process.exit(1)
  }
}
const affairsIn = {},
  afterIn = {}
for (const file of Object.keys(known).filter((f) => existsSync(join(root, seatOf(f))))) {
  const code = codeOf(file)
  try {
    const box = /^(affairs|after)-/.test(file) && get(known[file]),
      before = box && (Array.isArray(box) ? box.length : new Set(Object.keys(box))),
      names = new Set(Object.keys(get('affairs'))),
      told = new Set(Object.keys(get('afterBook')))
    if (file !== 'slides.js') vm.runInContext(code, sandbox, { filename: file })
    loaded[file] = get(known[file])
    // 같은 상자에서 이 파일이 넣은 것만 가려낸다.
    if (Array.isArray(box)) loaded[file] = box.slice(before)
    else if (box) loaded[file] = Object.entries(box).filter(([id]) => !before.has(id))
    if (file.startsWith('affairs-')) affairsIn[file] = Object.entries(get('affairs')).filter(([k]) => !names.has(k))
    if (/^((affairs|after)-|stories-([uvw]|ho))/.test(file)) afterIn[file] = Object.entries(get('afterBook')).filter(([id]) => !told.has(id))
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
// 이야기가 어느 큰일에 딸렸는지와, 그 일에 숨은 속사정의 열쇠들
const homeOf = new Map()
for (const [key, a] of Object.values(affairsIn).flat())
  for (const id of [a.open, a.good, a.bad, a.away, ...(a.extra || []), ...(a.beats || []).map((b) => b.id), ...Object.values(a.later || {}).map((l) => l?.[0])]) if (id) homeOf.set(id, [key, Object.keys(a.truths || {})])
const withTruths = (id, list) => {
  const [key, truths] = homeOf.get(id) || []
  return truths?.length ? list.flatMap((s) => truths.map((t) => ({ ...s, truths: { [key]: t }, lastAffair: key }))) : list
}
const turnOf = (text) => {
  const m = /^(초5|초6|중1|중2|중3|고1|고2|고3|재수)-(\d{1,2})$/.exec(text || '')
  if (!m || +m[2] < 1 || +m[2] > 12) return null
  return grades.indexOf(m[1]) * 12 + ((+m[2] + 9) % 12)
}
const plain = (t) => String(typeof t === 'function' ? '' : t).replace(/\{[가-힣]+\}/g, '이름')
function checkText(where, text, lo, hi, extra = {}) {
  if (typeof text !== 'string' || !text.trim()) {
    errors.push(`${where}: 글이 비었다`)
    return
  }
  const n = plain(text).length
  if (n > hi * 1.25 || n < lo * 0.6) errors.push(`${where}: 길이 ${n}자 (${lo}~${hi}자)`)
  else if (n > hi || n < lo) warns.push(`${where}: 길이 ${n}자 (${lo}~${hi}자 권장)`)
  for (const [, tag] of text.matchAll(/\{([^}]*)\}/g)) {
    if (!get(`!!nameTags[${JSON.stringify(tag)}]`) && !(tag === '과목' && where.startsWith('feed')) && !(tag in extra))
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
// ‘입시 정보’가 오르내리면 그 까닭이 글에 보여야 한다. 친구 다툼이나 할머니 일로 알게 된 사정은 입시 정보가 아니다.
// near 는 고른 말과 결과 글에서, far 는 이야기 전체에서 찾는다. 함수로 쓴 글은 소스를 그대로 읽는다.
const examNear =
    /입시|대학|고등학교|일반고|자사고|외고|과학고|특목|영재|설명회|총회|수시|정시|내신|원서|등급|등수|배정|전형|모의고사|합격|자소서|기록부|생기부|세특|수능|진학|진로|학과|과목|시험|채점|학원|과외|특강|보충|인강|강의|선행|성적|점수|장학금|검정고시|재수|면접|추천/,
  examFar = /입시|대학|고등학교|설명회|수시|정시|내신|원서|모의고사|수능|진학|배치표|영재|입학|책자|장학금|예비 중1/
const saysExam = (e, p, r) => {
  const near = [e.title, p.say, r.then ?? p.then, ...(r === p && !p.then ? Object.values(p.by || {}).map((b) => b.then) : [])].map(String).join(' ')
  // stories-p.js 는 통째로 고등학교 원서 이야기다. 글을 함수로만 이어 붙여서 소스에서는 낱말이 안 보인다.
  return /^p-/.test(e.id) || examNear.test(near) || examFar.test([e.title, e.text, e.lines].map(String).join(' '))
}
function checkKey(where, name, value, optional = true) {
  if (value == null) {
    if (!optional) errors.push(`${where}: ${name}이(가) 없다`)
    return
  }
  // 요청서의 그림 한 칸을 바로 부르는 자리('moments3:2')도 쓸 수 있다.
  if (name === 'place' && /^(moments[2-9]|works|regions|house|places|outside):[1-9]$/.test(value)) return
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
  const prefix = { 'crises.js': 'h-', 'once.js': 'o-', 'fund.js': 'u-', 'thinglist.js': 't-' }[file] || (file.match(/stories-(\w)/)?.[1] || 'w') + '-',
    // 예전 이야기에서 옮겨 온 두 갈래는 예전 id 를 그대로 쓴다.
    // stories-q.js 는 고등학교에 들어간 뒤의 이야기라 stories-g.js 와 같은 앞글자를 쓴다.
    ours = (id) => id.startsWith(file === 'stories-q.js' ? 'g-' : file === 'stories-q2.js' ? 'q2-' : file === 'stories-z2.js' ? 'z2-' : file === 'stories-hx.js' ? 'hx-' : file === 'stories-ho.js' ? 'ho-' : prefix) || (file.startsWith('affairs-') && /^(a-left|c-bully)/.test(id))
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
      const card = codeOf('once.js').split('\n').some((l) => /^\s*back: /.test(l) && l.includes(`'${e.id}'`))
      const beat = Object.values(affairsIn)
        .flat()
        .some(([, a]) => [a.open, a.good, a.bad, a.away, ...(a.extra || []), ...(a.beats || []).map((b) => b.id), ...Object.values(a.later || {}).map((l) => l?.[0])].includes(e.id))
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
    if (typeof e.title === 'function') warns.push(`${at}: 제목을 셈해서 짓는다`)
    else if (!e.title || plain(e.title).length > 22) errors.push(`${at}: 제목 '${e.title}'`)
    else if (plain(e.title).length > 18) warns.push(`${at}: 제목이 길다 '${e.title}'`)
    const states = turns.filter((t) => t != null).slice(0, 12).flatMap((t) => [0, 1, 2, 3].map((i) => sampleState(t, i)))
    if (!states.length) states.push(sampleState(40, 1))
    // 앞 이야기를 겪은 집도 본다. 그래야 한 번만 나오는 글까지 다 읽는다.
    const reads = readsOf(e),
      lived = turns.filter((t) => t != null).slice(0, 12)
    if (lived.length) for (let i = 0; i < 160; i++) states.push(livedState(lived[i % lived.length], i, reads))
    // 첫사랑의 뒤 편은 그 줄거리를 겪고 있는 집에서만 온다. 말문이 열린 집과 닫힌 집, 사귀는 집과 헤어진 집을 섞는다.
    const plot = /^l-([a-z]+)-/.exec(e.id)?.[1],
      plots = get('hearts').plots
    if (plots[plot] && plots[plot].first !== e.id)
      states.forEach((s, i) => {
        s.heart = { id: plot, from: s.turn - 12, turn: s.turn - 8, trust: (i % 5) - 2, state: ['like', 'dating', 'friend', 'over'][(i >> 1) % 4], step: 2, note: ['', 'said', 'blur', 'ban'][(i >> 2) % 4] }
      })
    // w-love- 는 여러 줄거리에 같이 오는 이야기라 줄거리를 돌려 가며 본다.
    if (e.id.startsWith('w-love-'))
      states.forEach((s, i) => {
        s.heart = { id: Object.keys(plots)[1 + (i % 7)], from: s.turn - 12, turn: s.turn - 8, trust: (i % 5) - 2, state: i % 3 ? 'dating' : 'like', step: 2, note: '' }
        s.flags.phone = true
        s.seen['l-refuse-letter'] = s.turn - 12
      })
    const fit = states.filter((s) => {
      try {
        return !e.if || e.if(s)
      } catch {
        return false
      }
    })
    const readers = withTruths(e.id, fit.length ? fit.slice(0, 60) : states.slice(0, 8)),
      [, truths = []] = homeOf.get(e.id) || []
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
      // 놀이 결과를 읽는 이야기는 보기 글이 함수다. 결과가 없을 때의 글로 본다.
      const sayText = typeof p.say === 'function' ? sayOf(p.say) : p.say
      if (!p.say || plain(sayText).length > 38) errors.push(`${w}: 선택지 글 '${p.say}'`)
      else {
        if (plain(sayText).length > 32) warns.push(`${w}: 선택지가 길다 '${p.say}'`)
        checkText(`${w} say`, sayText, 3, 38)
        if (!/(다|요|”|죠|자|까\?|까)[.!?]?$/.test(sayText.trim())) {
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
      for (const [n, r] of [['', p], [' miss', p.miss], [' risk', p.risk], ...Object.entries(p.by || {}).map(([t, r]) => [` by.${t}`, r])])
        if (parse(r?.fx).some(([k]) => k === '정보') && !saysExam(e, p, r)) errors.push(`${w}${n}: 글에 까닭이 없는데 입시 정보가 움직인다 (${r.fx})`)
      const told = new Set()
      // 속사정마다 갈리는 결과. 적지 않은 사정에서는 바깥의 then 이 나온다.
      for (const [t, r] of Object.entries(p.by || {})) {
        if (!truths.includes(t)) errors.push(`${w} by: 없는 속사정 '${t}'`)
        for (const k of Object.keys(r)) if (!['then', 'fx', 'heat', 'clue', 'flag', 'who', 'place', 'face', 'tone', 'light', 'risk', 'next'].includes(k)) errors.push(`${w} by.${t}: 모르는 칸 '${k}'`)
        if (r.fx) checkFx(`${w} by.${t} fx`, r.fx)
        if (r.heat != null && !(Math.abs(r.heat) <= 40)) errors.push(`${w} by.${t}: heat ${r.heat}`)
        for (const n of ['face', 'tone', 'who', 'place', 'light']) checkKey(`${w} by.${t}`, n, r[n])
      }
      // 아이가 그 방식을 싫어할 때의 결과. 글과 효과가 다 있어야 하고, 마음이 좋아지는 결과면 앞뒤가 안 맞는다.
      if (p.miss) {
        for (const k of Object.keys(p.miss)) if (!['then', 'fx', 'leave', 'flag', 'who', 'place', 'face', 'tone', 'light', 'tag'].includes(k)) errors.push(`${w} miss: 모르는 칸 '${k}'`)
        if (p.plain || p.only) errors.push(`${w} miss: 성향을 안 따지는 보기에는 못 적는다`)
        const mood = (fx) => Object.entries(Object.fromEntries(checkFx(`${w} miss fx`, fx))).reduce((n, [k, v]) => n + (k === '신뢰' || k === '의욕' ? v : k === '스트레스' ? -v : 0), 0)
        if (mood(p.miss.fx) > 0) errors.push(`${w} miss: 싫어하는 결과인데 마음이 좋아진다 (${p.miss.fx})`)
        if (mood(p.fx) < 0) errors.push(`${w} miss: 통하는 결과인데 마음이 나빠진다 (${p.fx})`)
        for (const text of variants(`${w} miss then`, p.miss.then)) checkText(`${w} miss then`, text, 40, 150)
        for (const n of ['face', 'tone', 'who', 'place', 'light']) checkKey(`${w} miss`, n, p.miss[n])
      }
      for (const node of [p.clue, ...Object.values(p.by || {}).map((r) => r.clue)].filter(Boolean))
        for (const text of typeof node === 'object' ? Object.values(node) : [node]) checkText(`${w} clue`, text, 14, 60)
      if (p.clue && typeof p.clue === 'object') for (const t of truths) if (!p.clue[t]) errors.push(`${w} clue: 속사정 '${t}' 의 글이 없다`)
      const whole = truths.length > 0 && truths.every((t) => p.by?.[t]?.then)
      for (const s of readers) {
        let then
        const mine = p.by?.[s.truths?.[homeOf.get(e.id)?.[0]]]?.then ?? p.then
        try {
          then = typeof mine === 'function' ? mine(s) : mine
        } catch (err) {
          errors.push(`${w}: then 함수 오류 — ${err.message}`)
          break
        }
        if (!told.has(then)) checkText(`${w} then`, then, 40, 150)
        told.add(then)
        if (typeof mine !== 'function' && !p.by) break
      }
      // 앞에 들은 말에 맞게 골랐는지로 갈리는 보기(stories-hx.js)
      for (const [t, r] of Object.entries(p.forks || {})) if (r.then) (checkFx(`${w} forks.${t} fx`, r.fx), checkText(`${w} forks.${t} then`, r.then, 40, 150), ['face', 'who', 'place'].forEach((n) => checkKey(`${w} forks.${t}`, n, r[n])))
      if (whole && p.then) warns.push(`${w}: by 가 속사정을 다 적었으니 바깥의 then 은 아무도 안 읽는다`)
      for (const n of ['face', 'tone', 'who', 'place', 'mini', 'light']) checkKey(w, n, p[n])
      if (p.need && !/^[가-힣]+(>=|<=)-?\d+$/.test(p.need)) errors.push(`${w}: need 모양 '${p.need}'`)
      if (p.flag && !/^(-?[a-zA-Z][\w-]*(@\d+)?)(\s+-?[a-zA-Z][\w-]*(@\d+)?)*$/.test(p.flag))
        errors.push(`${w}: flag 모양 '${p.flag}'`)
      // 고등학교 입시에 쓰는 낱말(highs.js 맨 위). 틀어진 날에만 다른 일이 벌어지면 risk 에 따로 적는다.
      for (const words of [p.high, p.risk?.high])
        for (const word of String(words || '').split(/\s+/).filter(Boolean))
          if (!/^(aim:(want|next|best|local|off|sci|lang|jasa|art|work)|prep[+-][\d.]+|(send|drop):(gift|sci|lang|jasa|art|work|job)|drop|more:(gift|sci|lang|jasa|art|work|job)[+-]0?\.\d+|enter(:(gift|sci|lang|jasa|art|work|job))?|leave|hired|paper[+-][\d.]+)$/.test(word))
            errors.push(`${w}: high 낱말이 아니다 '${word}'`)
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
// 글은 문장이거나 (s) => 문장이다. 함수는 겪은 일과 형편이 다른 여러 집에 물어서 나오는 문장을 다 모은다.
function variants(w, node, seen = []) {
  if (typeof node !== 'function') return node == null ? [] : [node]
  const out = new Set()
  for (let i = 0; i < 48; i++) {
    const s = livedState(30 + ((i * 11) % 90), i, { seen, flags: [] })
    if (i % 4 === 1) s.flags.separate = 999
    const [key, truths] = Object.values(affairsIn).flat().map(([k, a]) => [k, Object.keys(a.truths || {})]).find(([k]) => w.includes(` ${k} `)) || []
    if (truths?.length) Object.assign(s, { truths: { [key]: truths[i % truths.length] }, lastAffair: key })
    s.affair = { id: '', from: s.turn * 4 - 9, last: s.turn * 4 - 2, heat: 10 + ((i * 17) % 90), peak: 80, step: i % 6 }
    try {
      out.add(node(s))
    } catch (err) {
      if (err.name === 'ReferenceError') warns.push(`${w}: 엔진 없이는 못 읽는다 — ${err.message}. tests/words.mjs 가 읽는다`)
      else errors.push(`${w}: 글 함수 오류 — ${err.message}`)
      break
    }
  }
  return [...out]
}
// 흐르는 줄 하나가 쓰는 열쇠말. 조건은 아무 집에서나 불러 봐서 터지지 않는지만 본다.
function checkLine(w, r, seen) {
  if (!r || typeof r !== 'object') return errors.push(`${w}: 줄이 아니다 '${r}'`)
  if (r.t == null) errors.push(`${w}: 글이 없다`)
  for (const text of variants(w, r.t, seen)) checkText(w, text, 24, 100)
  for (const k of ['place', 'who', 'face', 'run', 'light']) checkKey(w, k, r[k], k !== 'place')
  if (r.emote && !emotes.has(r.emote)) errors.push(`${w}: emote '${r.emote}'`)
  if (r.fx) checkFx(w, r.fx)
  if (r.if && typeof r.if !== 'function') errors.push(`${w}: if는 함수여야 한다`)
  else if (r.if)
    for (let k = 0; k < 6; k++)
      try {
        r.if(sampleState(30 + k * 17, k))
      } catch (err) {
        if (err.name === 'ReferenceError') warns.push(`${w}: 엔진 없이는 조건을 못 읽는다 — ${err.message}`)
        else errors.push(`${w}: 조건 오류 — ${err.message}`)
        break
      }
}
const storyAt = (id) => allStories.find((x) => x.e.id === id)?.e
// 여럿을 적는 자리. 모자라면 아직 덜 쓴 것이다.
function enough(where, list, least, most = 99) {
  const n = Array.isArray(list) ? list.length : 0
  if (list != null && !Array.isArray(list)) errors.push(`${where}: 목록이어야 한다`)
  else if (n < least) blanks.push(`${where}: ${n}개 (${least}개 있어야 한다)`)
  else if (n > most) warns.push(`${where}: ${n}개 (${most}개까지)`)
  const texts = (Array.isArray(list) ? list : []).map((r) => r?.t ?? r)
  texts.forEach((t, i) => typeof t === 'string' && texts.indexOf(t) < i && errors.push(`${where}: 같은 글이 두 번 “${t.slice(0, 30)}”`))
  return Array.isArray(list) ? list : []
}
// 화면에 붙는 설명은 해요체, 내레이션은 ‘-다’체다.
const polite = (w, text) => typeof text === 'string' && !/요[.!?]?$/.test(text.trim()) && errors.push(`${w}: 해요체로 끝낸다 “…${text.trim().slice(-12)}”`)
const plainEnd = (w, text) => typeof text === 'string' && !/다[.!?]?$/.test(text.trim()) && errors.push(`${w}: ‘-다’로 끝낸다 “…${text.trim().slice(-12)}”`)
// 휴대폰에서 그림 밑 세 줄에 들어가야 하는 내레이션. 이름과 수를 넣어 잰다.
const numbers = { 값: 42, 앞값: 47 }
const told = (text, i = 0) => tell({ ...sampleState(60, i), name: i % 2 ? '서윤' : '한결' }, text, numbers)
function checkWhy(w, text, most = 90) {
  checkText(w, text, 20, 150, numbers)
  if (typeof text !== 'string') return
  plainEnd(w, text)
  const n = Math.max(...[0, 1, 2, 3].map((i) => told(text, i).length))
  if (n > most) errors.push(`${w}: 이름과 수를 넣으면 ${n}자 (${most}자까지) “${told(text).slice(0, 40)}…”`)
}

// ── 고른 일이 몇 주 뒤에 돌아오는 줄. after-*.js 와 affairs-*.js 에 적힌다 ──
for (const file of files.filter((f) => afterIn[f]?.length)) {
  let n = 0
  for (const [id, rows] of afterIn[file]) {
    const e = storyAt(id)
    if (!e) {
      errors.push(`${file} ${id}: 그런 이야기가 없다`)
      continue
    }
    if (!Array.isArray(rows) || rows.length > e.pick.length) errors.push(`${file} ${id}: 보기는 ${e.pick.length}개인데 줄이 ${rows?.length}개`)
    rows.forEach?.((r, i) => {
      if (!r) return
      n++
      checkLine(`${file} ${id} [${i + 1}]`, r)
      if (r.w != null && !(r.w >= 1 && r.w <= 14)) errors.push(`${file} ${id} [${i + 1}]: w ${r.w}`)
      if (r.slip) checkLine(`${file} ${id} [${i + 1}] slip`, r.slip)
      if (r.slip && !e.pick[i]?.risk) errors.push(`${file} ${id} [${i + 1}]: 틀어질 일이 없는 보기에 slip 이 있다`)
    })
  }
  console.log(`\n${file} 그 뒤 ${afterIn[file].length}개 이야기, 줄 ${n}개`)
}

// ── 이번 계절에만 나오는 카드(onlys.js). 고르기 전에 읽는 글과, 고른 계절에 흐르는 두 줄과, 끝의 한마디 ──
if (!wanted.length || wanted.includes('onlys.js')) {
  vm.runInContext(codeOf('onlys.js'), sandbox, { filename: 'onlys.js' })
  const cards = get('onceDirs').filter((c) => c.fresh),
    keysOf = cards.map((c) => c.key),
    draw = (w, value) => /^(moments|cards2?|meals|campus|outing|outside|sports|town):[1-9]$/.test(value) || checkKey(w, 'place', value, false)
  cards.forEach((c, i) => {
    const w = `onlys.js ${c.key}`
    if (keysOf.indexOf(c.key) < i) errors.push(`${w}: 같은 카드가 둘이다`)
    if (!(c.span?.[0] <= c.span?.[1])) errors.push(`${w}: 나올 수 있는 달이 없다`)
    // 이름은 두 줄, 설명도 두 줄 안에 들어와야 고르기 전에 다 읽힌다.
    for (const [part, lo, hi] of [['name', 5, 14], ['line', 24, 46], ['good', 5, 16], ['bad', 5, 18], ['child', 6, 60], ['last', 40, 110], ['missed', 20, 80], ['why', 6, 40]])
      for (const text of variants(w, c[part])) checkText(`${w} ${part}`, text, lo, hi)
    for (const part of ['good', 'bad']) for (const text of variants(w, c[part])) polite(`${w} ${part}`, text)
    for (const part of ['last', 'missed']) for (const text of variants(w, c[part])) plainEnd(`${w} ${part}`, text)
    for (const text of variants(w, c.fx)) {
      const fx = checkFx(`${w} fx`, text)
      if (!fx.some(([k, n]) => isGood(k, n)) && !(c.price < 0 || c.monthly < 0)) errors.push(`${w}: 고른 날 얻는 것이 없다`)
      if (!fx.some(([k, n]) => !isGood(k, n)) && !(c.price > 0 || c.monthly > 0)) errors.push(`${w}: 고른 날 잃는 것이 없다`)
    }
    for (const value of variants(w, c.place)) draw(`${w} 그림`, value)
    if (enough(`${w} flow`, c.flow, c.late ? 3 : 2, 3)) c.flow.forEach((r, k) => checkLine(`${w} ${k + 1}번째 줄`, r))
  })
  console.log(`\nonlys.js 이번 계절에만 나오는 카드 ${cards.length}장, 줄 ${cards.flatMap((c) => c.flow).length}개`)
}

// ── 몇 달 가는 큰일 ──
const cards = { ...get('meRoles'), ...get('childDirs') }
// 내레이션은 카드 이름을 그대로 적지 않고 풀어 쓰기도 한다.
const cardWords = { near: /옆에(?:서)? (?:있어|왜|앉)/, work: /돈을 더 벌/, info: /정보를 모으/, us: /둘을 챙기|둘이 마주/, study: /공부에 힘/, balance: /골고루/, like: /좋아하는 (?:걸|것을)/, easy: /쉬엄쉬엄/, save: /아끼/ }
const cardsIn = (text) => Object.keys(cards).filter((k) => text.includes(cards[k].name) || cardWords[k]?.test(text))
// 그 일이 시작될 수 있는 주(여덟 해를 주로 센 번호)
function starts(a) {
  const weeks = [],
    open = (turn) => (a.span || []).some(([x, y]) => turn >= turnOf(x) && turn <= turnOf(y)) && (!a.months || a.months.includes(((turn + 2) % 12) + 1))
  for (let turn = 24; turn < 120; turn++)
    for (let week = 0; week < 3; week++)
      try {
        if (open(turn) && (!a.when || a.when({ ...sampleState(turn, 1), week, flags: { phone: true }, ...(a.senior ? { recommendations: ['용마대'] } : {}) }))) weeks.push(turn * 4 + week)
      } catch {
        return []
      }
  return weeks
}
const schoolWords = /급식|교실|복도|등굣길|교문|쉬는 시간|체육 시간|운동장|선생님이 조회/
for (const [file, list] of Object.entries(affairsIn).filter(([f]) => files.includes(f)))
  for (const [key, a] of list) {
    const at = `${file} ${key}`
    // 한두 달에 끝나는 작은 일은 편지와 여름 사진까지 남기지 않는다.
    const small = !!a.short,
      tied = !!a.within
    for (const k of ['name', 'who', 'open', 'span', 'kind', 'heat', 'push', 'help', 'aid', 'why', 'say', 'lines', 'beats', 'good', 'bad', ...(small ? [] : ['letter'])]) if (!a[k]) errors.push(`${at}: ${k} 가 없다`)
    for (const pair of a.span || []) if (pair.length !== 2 || pair.some((x) => turnOf(x) == null) || turnOf(pair[0]) > turnOf(pair[1])) errors.push(`${at}: span 모양 '${pair}'`)
    if (!starts(a).length) errors.push(`${at}: 시작할 수 있는 주가 없다`)
    if (!['peer', 'self', 'school', 'home'].includes(a.kind)) errors.push(`${at}: kind '${a.kind}'`)
    if (a.within && !['class', 'school'].includes(a.within)) errors.push(`${at}: within '${a.within}'`)
    if (a.girl != null && typeof a.girl !== 'boolean') errors.push(`${at}: girl 은 true 나 false`)
    if (storyAt(a.open)?.at) errors.push(`${at}: 여는 이야기에는 at 을 적지 않는다. span 이 때를 정한다`)
    for (const [i, r] of enough(`${at} signs`, a.signs, small ? 3 : 4, 8).entries()) {
      checkLine(`${at} signs ${i + 1}`, r)
      if (r?.when) errors.push(`${at} signs ${i + 1}: when 은 적지 않는다`)
    }
    if (a.signs?.length) {
      for (const how of ['open', 'shut'])
        if (!a.ask?.[how]) errors.push(`${at}: ask.${how} 가 없다`)
        else for (const text of variants(`${at} ask.${how}`, a.ask[how])) checkText(`${at} ask.${how}`, text, 30, 110)
      if (!a.hint) errors.push(`${at}: hint 가 없다`)
      else checkText(`${at} hint`, a.hint, 6, 24)
    }
    for (const p of a.parts || []) if (!['good', 'bad'].includes(p)) errors.push(`${at}: parts '${p}'`)
    if (!['child', 'me', 'couple'].includes(a.who)) errors.push(`${at}: who '${a.who}'`)
    if (plain(a.name || '').length > 12) errors.push(`${at}: 이름표가 길다 '${a.name}'`)
    for (const id of [a.open, a.good, a.bad, ...(a.extra || []), ...(a.beats || []).map((b) => b.id)]) if (id && !storyAt(id)) errors.push(`${at}: 이야기 '${id}' 가 없다`)
    for (const k of Object.keys(a.push || {})) if (!['스트레스', '피로', '열정', '신뢰', '부부', '체력', '배우자', '예민', '친구', '집중'].includes(k)) errors.push(`${at}: push '${k}'`)
    for (const r of a.help?.role || []) if (!['near', 'work', 'info', 'us'].includes(r)) errors.push(`${at}: help.role '${r}'`)
    for (const d of a.help?.dir || []) if (!['study', 'balance', 'like', 'easy', 'save'].includes(d)) errors.push(`${at}: help.dir '${d}'`)
    // 이 일의 이야기들. 글이 앞에서 무엇을 겪었는지 물어볼 수 있다.
    const mine = new Set([a.open, a.good, a.bad, a.away, ...(a.extra || []), ...(a.beats || []).map((b) => b.id)].filter(Boolean)),
      seen = [...mine],
      eachText = (part, node, lo, hi, more = () => {}) => variants(`${at} ${part}`, node, seen).forEach((text) => (checkText(`${at} ${part}`, text, lo, hi), more(`${at} ${part}`, text)))
    // 무엇을 하면 잦아드는지는 셈과 글이 같은 카드를 말해야 한다.
    const help = [...(a.help?.role || []), ...(a.help?.dir || [])],
      named = (list) => list.map((k) => `‘${cards[k].name}’`).join(' ')
    for (const [part, text] of ['aid', 'why'].flatMap((part) => variants(`${at} ${part}`, a[part], seen).map((text) => [part, text]))) {
      const said = cardsIn(String(text || '')),
        extra = said.filter((k) => !help.includes(k)),
        lost = help.filter((k) => !said.includes(k))
      if (extra.length) errors.push(`${at} ${part}: 도움이 안 되는 카드를 말한다 ${named(extra)}`)
      if (lost.length) (part === 'aid' ? errors : warns).push(`${at} ${part}: 도움이 되는 카드를 빠뜨렸다 ${named(lost)}`)
    }
    for (const [k, least] of small ? [['hot', 3], ['mid', 3], ['ease', 2]] : [['hot', 7], ['mid', 6], ['ease', 5]]) {
      const n = (a.lines || []).filter((r) => (r.when || 'mid') === k).length
      if (n < least) warns.push(`${at}: ${k} 줄이 ${n}개 (${least}개 이상)`)
      if ((a.say?.[k] || []).length < 3) warns.push(`${at}: ${k} 말풍선이 모자란다`)
      for (const node of a.say?.[k] || []) eachText(`say.${k}`, node, 3, 22, (w, text) => told(text).length > 24 && warns.push(`${w}: 말풍선이 길다 “${text}”`))
      for (const [i, node] of (small && !a.season ? [] : enough(`${at} season.${k}`, a.season?.[k], small ? 1 : 2)).entries()) eachText(`season.${k} ${i + 1}`, node, 55, 100)
    }
    ;(a.lines || []).forEach((r, i) => {
      checkLine(`${at} 줄 ${i}`, r, seen)
      if (r.when && !['hot', 'mid', 'ease'].includes(r.when)) errors.push(`${at} 줄 ${i}: when '${r.when}'`)
    })
    eachText('why', a.why, 30, 120, plainEnd)
    eachText('aid', a.aid, 14, 80, polite)
    for (const how of small && !a.letter ? [] : ['good', 'bad']) {
      if (!a.letter?.[how]) errors.push(`${at}: letter.${how} 가 없다`)
      eachText(`letter.${how}`, a.letter?.[how], 20, 120)
    }
    // 끝난 뒤 세 달 동안 흐르는 줄. 철에 따라 갈아 끼우는 줄(if)이 있으면 그만큼 더 적는다. moved 는 전학으로 끝난 집의 줄이다.
    for (const [how, least, most] of [['good', small ? 1 : 2, 3], ['bad', small ? 2 : 4, 5], ...(a.wake?.moved ? [['moved', 1, 4]] : [])])
      for (const [i, r] of enough(`${at} wake.${how}`, a.wake?.[how], least, most + (a.wake?.[how] || []).filter((r) => r?.if).length).entries()) {
        const w = `${at} wake.${how} ${i + 1}`
        checkLine(w, r, seen)
        if (r?.when) errors.push(`${w}: when 은 적지 않는다. 적은 차례대로 나온다`)
        if (r && !r.if && (schoolWords.test(String(r.t)) || ['classroom', 'cafeteria', 'hallway', 'gym', 'field', 'nurse', 'lab'].includes(r.place)))
          warns.push(`${w}: 학교가 나오는데 방학에도 올 수 있다. if 를 단다`)
        if (how === 'bad' && ['cheer', 'giggle', 'proud'].includes(r?.face)) warns.push(`${w}: 못 막은 뒤인데 신난 얼굴이다`)
      }
    for (const how of Object.keys(a.wake || {})) if (!['good', 'bad', 'moved'].includes(how)) errors.push(`${at}: wake.${how} 는 아무도 안 읽는다`)
    // 못 막은 일이 남기는 자리
    if (!a.scar) small || blanks.push(`${at} scar: 없다`)
    else if (!Array.isArray(a.scar) || a.scar.length !== 2) errors.push(`${at} scar: [이름표, 한 문장] 이어야 한다`)
    else {
      eachText('scar 이름표', a.scar[0], 3, 12, (w, text) => told(text).length > 13 && errors.push(`${w}: 길다 '${text}'`))
      eachText('scar 설명', a.scar[1], 20, 80, (w, text) => {
        polite(w, text)
        const extra = cardsIn(text).filter((k) => !help.includes(k))
        if (extra.length) warns.push(`${w}: 도움 카드가 아닌 것을 권한다 ${named(extra)}`)
      })
    }
    // 아이가 겪는 일은 여름 사진과 가을 무대에도 자국이 남는다. 그때까지 끌 수 있는 일만 적는다.
    if (a.who === 'child' && !small) {
      const lasts = (on, week) => starts(a).some((from) => Array.from({ length: Math.max(0, (a.max ?? 28) - 4) }, (_, k) => from + 1 + k).some((w) => (((w >> 2) + 2) % 12) + 1 === on && (w & 3) === week && w >> 2 < 108))
      const said = a.photo ?? (lasts(8, 3) ? [] : null)
      for (const node of said ? enough(`${at} photo`, said, 1) : [])
        eachText('photo', node, 5, 45, (w, text) => !/^“[^“”]+”$/.test(text) && errors.push(`${w}: 아이가 하는 한마디를 “ ” 안에 적는다 '${text}'`))
      if (a.stage) eachText('stage', a.stage, 40, 130)
      else if (lasts(9, 0)) blanks.push(`${at} stage: 없다`)
    } else if (a.who !== 'child') for (const k of ['photo', 'stage']) if (a[k]) warns.push(`${at}: ${k} 는 아이가 겪는 일에만 쓴다`)
    // 몇 달 뒤의 뒷이야기, 전학한 뒤의 끝, 같이 오면 안 되는 이야기
    for (const [how, row] of Object.entries(a.later || {})) {
      const [id, months] = Array.isArray(row) ? row : []
      if (!['good', 'bad'].includes(how)) errors.push(`${at}: later.${how} 는 아무도 안 읽는다`)
      if (!storyAt(id)) errors.push(`${at} later.${how}: 이야기 '${id}' 가 없다`)
      else if (!storyAt(id).chain && !storyAt(id).crisis) errors.push(`${at} later.${how}: ${id} 에 chain: true 가 없다`)
      if (!(months >= 1 && months <= 12)) errors.push(`${at} later.${how}: 몇 달 뒤인지 '${months}'`)
    }
    if (a.away === '') {
      if (!small) errors.push(`${at} away: 큰일은 전학한 뒤의 끝 이야기를 적는다`)
    } else if (a.away != null) {
      if (!storyAt(a.away)) errors.push(`${at} away: 이야기 '${a.away}' 가 없다`)
      else if (!storyAt(a.away).chain) errors.push(`${at} away: ${a.away} 에 chain: true 가 없다`)
      if ([a.open, a.good, a.bad, ...(a.beats || []).map((b) => b.id)].includes(a.away)) errors.push(`${at} away: ${a.away} 는 이 일의 다른 자리에도 쓰인다`)
      if (!tied) warns.push(`${at}: away 는 전학하면 끝나는 일(within)에만 쓴다`)
    } else if (tied) blanks.push(`${at} away: 전학한 뒤의 끝 이야기가 없다`)
    if (a.clash != null && !Array.isArray(a.clash)) errors.push(`${at}: clash 는 목록이어야 한다`)
    for (const id of Array.isArray(a.clash) ? a.clash : []) {
      if (!storyAt(id)) errors.push(`${at} clash: 이야기 '${id}' 가 없다`)
      if (mine.has(id)) errors.push(`${at} clash: ${id} 는 이 일의 이야기다`)
      if (a.clash.indexOf(id) !== a.clash.lastIndexOf(id)) warns.push(`${at} clash: ${id} 가 두 번`)
    }
  }

// ── 내리막 ──
if (files.includes('slides.js')) {
  const slides = get('slides'),
    deep = get('slideDeep')
  let n = 0
  for (const [id, e] of Object.entries(slides)) {
    const at = `slides.js ${id}`
    if (!(e.edge < e.safe && deep[id] < e.edge && e.rise?.[0] < e.rise?.[1] && e.drop > 0)) errors.push(`${at}: edge·safe·drop·rise 를 다시 본다`)
    const need = { start: 4, more: 12, hold: 6, over: 4, deep: 3, low: 3, ...(id === 'couple' ? { apart: 4 } : {}) }
    for (const [kind, least] of Object.entries(need))
      for (const [i, r] of enough(`${at} ${kind}`, e[kind], least).entries()) {
        n++
        checkLine(`${at} ${kind} ${i + 1}`, r)
        // 조건이 다 붙어 있으면 그 줄을 못 쓰는 집에서 할 말이 없어진다.
        if (kind !== 'more' && i === 0 && e[kind].every((x) => x.if)) warns.push(`${at} ${kind}: 줄마다 조건이 있어서 아무 줄도 안 맞는 집이 생긴다`)
      }
    // 내레이션은 글, 묶음, 함수 가운데 하나다. 함수는 여러 집에 물어 나오는 글을 다 모은다.
    const kinds = [...Object.keys(need), 'held'],
      own = [e.edge, e.safe, deep[id]]
    for (const kind of kinds) {
      const w = `${at} ${kind}Why`,
        node = e[kind + 'Why'],
        texts = new Map()
      if (node == null) {
        blanks.push(`${w}: 없다`)
        continue
      }
      if (typeof node !== 'function') for (const text of [node].flat()) texts.set(text, 1)
      else
        for (let i = 0; i < 400; i++) {
          const s = sampleState(26 + ((i * 7) % 105), i)
          s.count = { ['slide/' + id + kind]: 1 + (i % 9), 'h-fight': i % 3, 'h-separate': [0, 0, 1, 2][i % 4] }
          s[e.key] = { start: e.edge - 3, held: e.edge - 3, over: e.safe + 1, deep: deep[id] - 2, low: 14 }[kind] ?? [e.edge - 4, deep[id] - 5, 13, e.edge - 9][(i >> 2) % 4]
          s.slides = { [id]: { from: 1 } }
          if (i % 3 === 1 && e.role) s.role = e.role[i % e.role.length]
          if (i % 3 === 2 && e.dir) s.dir = e.dir[i % e.dir.length]
          if (kind === 'apart') s.flags.separate = 999
          try {
            // 처음 하는 말, 두 번째 말의 묶음으로 내놓기도 한다.
            for (const text of [node(s)].flat()) texts.set(text, 1)
          } catch (err) {
            if (err.name === 'ReferenceError') warns.push(`${w}: 엔진 없이는 못 읽는다 — ${err.message}. tests/words.mjs 가 읽는다`)
            else errors.push(`${w}: 글 함수 오류 — ${err.message}`)
            break
          }
        }
      for (const text of texts.keys()) {
        checkWhy(w, text)
        // 글에 적힌 선은 셈이 쓰는 선이어야 한다.
        for (const [, x] of String(text).matchAll(/(\d\d)(?=\s?(?:아래|위|까지|이 될|가 될|을 넘|를 넘|에서 멈|이 되|가 되))/g))
          if (!own.includes(+x)) errors.push(`${w}: ${x} 는 이 내리막의 선(${own.join(', ')})이 아니다 “${String(text).slice(0, 40)}…”`)
        const wrong = cardsIn(String(text)).filter((k) => !(e.role || []).includes(k) && !(e.dir || []).includes(k))
        if (wrong.length) errors.push(`${w}: 이 내리막을 멈추지 않는 카드를 말한다 ‘${cards[wrong[0]].name}’`)
      }
      // 앞의 수가 없는 자리에서 앞의 수를 말하면 거짓말이 된다.
      if (['start', 'held', 'over', 'low', 'deep'].includes(kind)) for (const text of texts.keys()) if (String(text).includes('{앞값}')) warns.push(`${w}: {앞값}은 처음 말하는 주에는 지금 값과 같다 “${String(text).slice(0, 40)}…”`)
    }
  }
  for (const [id, row] of Object.entries(get('slideTalk'))) {
    const at = `slides.js slideTalk.${id}`
    if (row?.length !== 4 || !['me', 'child', 'couple'].includes(row[3])) errors.push(`${at}: [이름표, 설명, 쪽지, 누구 일] 이어야 한다`)
    checkText(`${at} 이름표`, row[0], 4, 14)
    checkText(`${at} 설명`, row[1], 20, 110)
    checkText(`${at} 쪽지`, row[2], 6, 34)
    polite(`${at} 설명`, row[1])
    polite(`${at} 쪽지`, row[2])
  }
  for (const [key, test, text] of get('edgeNotes')) {
    const w = `slides.js edgeNotes ${key}`
    if (typeof test !== 'function') errors.push(`${w}: 조건이 함수가 아니다`)
    checkWhy(w, text)
    // 넘었다고 적은 수는 조건이 보는 수다.
    const first = /\d\d/.exec(String(text))?.[0]
    if (key.startsWith('윗점수')) {
      // 이 네 줄에서 −99는 쪽지를 보낸 적 없는 달이다. 실제 과목 평균은 topBlock이 검사한다.
      const block = /function topBlock\(s\) \{([\s\S]*?)\n\}/.exec(codeOf('course.js'))?.[1]
      const score = /mean\(skills\.slice\(0, 5\)\.map\(\(k\) => s\[k\]\)\)\s*<\s*(\d+)/.exec(block || '')?.[1]
      if (!String(test).includes('topBlock(s)') || !score || !first || first !== score)
        errors.push(`${w}: 글은 ${first}, topBlock의 다섯 과목 조건은 ${score} 이다`)
    } else if (first && /\d\d/.test(String(test)) && !String(test).includes(first)) errors.push(`${w}: 글은 ${first}, 조건은 ${/\d\d/.exec(String(test))[0]} 이다`)
  }
  if (!get("typeof clingLines !== 'undefined' && typeof clingWhy !== 'undefined'")) blanks.push('slides.js clingLines, clingWhy: 없다')
  else {
    enough('slides.js clingLines', get('clingLines'), 4).forEach((r, i) => checkLine(`slides.js clingLines ${i + 1}`, r))
    for (const text of [get('clingWhy')].flat()) checkWhy('slides.js clingWhy', text)
  }
  console.log(`\nslides.js 내리막 ${Object.keys(slides).length}가지, 줄 ${n}개`)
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
    // 할머니 줄과 할아버지 줄은 글이 같고 그림만 다르다(feed-y.js).
    if (dup.has(r.who + r.t)) errors.push(`${w}: 같은 줄이 두 번`)
    dup.add(r.who + r.t)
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
// 두 번째로 겪는 집의 보기(again.js)와 아이의 일기(diary.js). 이야기를 다 읽어야 자리와 id 를 맞춰 볼 수 있어서 전부 검사할 때만 본다.
if (!wanted.length && existsSync(join(root, seatOf('again.js')))) {
  for (const file of ['again.js', 'diary.js']) vm.runInContext(codeOf(file), sandbox, { filename: file })
  const again = get('againPicks'),
    late = { 지난번에는: 1, 지난번에: 1 }
  for (const [id, p] of Object.entries(again)) {
    const w = `again.js ${id}`,
      e = storyAt(id)
    if (!e) {
      errors.push(`${w}: 없는 이야기다`)
      continue
    }
    if (!Array.isArray(p.over) || !p.over.length || p.over.some((i) => !e.pick[i])) errors.push(`${w}: over 가 보기 자리가 아니다`)
    // 자리가 하나면 지난번에 바로 그것을 고른 집에서 견줄 것이 없어진다.
    if (e.pick.length > 2 && new Set(p.over).size < 2) errors.push(`${w}: 보기가 셋인 이야기에는 over 를 둘 적는다`)
    checkText(w + ' say', p.say, 6, 28, late)
    checkText(w + ' then', p.then, 60, 165, late)
    checkKey(w, 'mark', p.mark, false)
    for (const k of ['place', 'who', 'face', 'tone']) checkKey(w, k, p[k])
    const fx = checkFx(w + ' fx', p.fx)
    if (!fx.some(([k, n]) => !isGood(k, n))) errors.push(`${w}: 잃는 것이 없다 (${p.fx})`)
    if (p.next && !storyAt(p.next.split(':')[0])) errors.push(`${w}: next 가 없는 이야기다 ${p.next}`)
    // 원래 보기마다 있는 것을 빠뜨리면 뒤가 끊긴다(자석, 큰일의 눈금).
    for (const k of ['magnet', 'heat', 'fund']) if (e.pick.every((o) => o[k] != null) && p[k] == null) errors.push(`${w}: ${k} 가 없다`)
  }
  // 힘이 있는 아이에게만 나오는 보기(giftpicks.js)
  vm.runInContext(codeOf('giftpicks.js'), sandbox, { filename: 'giftpicks.js' })
  const golden = get('giftPicks')
  // 보기의 좋은 정도. 과목은 한 점이 크고 돈은 한 점이 작다.
  const worth = (fx) => parse(fx).reduce((sum, [k, n]) => sum + Math.abs(n) * (isGood(k, n) ? 1 : -1) * (['국어', '수학', '영어', '사회', '과학', '표현'].includes(k) ? 3 : k === '현금' ? 0.2 : 1), 0)
  let gilded = 0
  for (const [id, book] of Object.entries(golden))
    for (const [key, p] of Object.entries(book)) {
      const w = `giftpicks.js ${id} ${key}`,
        e = storyAt(id),
        old = e?.pick[p.over]
      gilded++
      if (!old) {
        errors.push(`${w}: 없는 이야기이거나 over 가 보기 자리가 아니다`)
        continue
      }
      if (!['mix', 'dig', 'run', 'read', 'make'].includes(key) || ![1, 2, 3].includes(p.lv)) errors.push(`${w}: 힘 이름이나 단계가 틀렸다`)
      for (const k of ['by', 'flag', 'next', 'heat', 'high', 'board', 'rule', 'fund', 'magnet', 'goal']) if (old[k] != null) errors.push(`${w}: 자리를 바꿀 보기에 ${k} 가 있어 뒤가 끊긴다`)
      checkText(w + ' say', p.say, 8, 40)
      checkText(w + ' then', p.then, 60, 170)
      for (const k of ['mark', 'place', 'who', 'face']) checkKey(w, k, p[k])
      const fx = checkFx(w + ' fx', p.fx)
      if (!fx.some(([k, n]) => !isGood(k, n))) errors.push(`${w}: 잃는 것이 없다 (${p.fx})`)
      const best = Math.max(...e.pick.filter((o) => o !== old).map((o) => worth(o.fx)))
      if (worth(p.fx) > Math.max(best, worth(old.fx)) + 2) errors.push(`${w}: 너무 좋다 (${worth(p.fx).toFixed(1)}, 다른 보기는 ${best.toFixed(1)})`)
    }
  console.log(`\n힘이 있는 아이의 보기 ${gilded}개`)
  // 승부수(dares.js). 통하면 크게 얻고 안 통하면 조금 잃는다.
  vm.runInContext(codeOf('dares.js'), sandbox, { filename: 'dares.js' })
  const bets = vm.runInContext('typeof dares === "undefined" ? {} : dares', sandbox)
  // 엔진은 ‘의욕’과 ‘열정’을 같은 것으로 읽는다. 이 파일은 엔진의 이름으로 적혀 있다.
  const short = { 열정: '의욕', 성실: '꾸준', 자율: '스스로', 배우자: '짝체력', 다른신뢰: '짝신뢰', 예민: '짜증' },
    plainFx = (fx) => String(fx || '').replace(/[가-힣]+(?=[+-])/g, (k) => short[k] || k)
  for (const [id, p] of Object.entries(bets)) {
    const w = 'dares.js ' + id,
      e = storyAt(id),
      old = e?.pick[p.over]
    if (!old) {
      errors.push(`${w}: 없는 이야기이거나 over 가 보기 자리가 아니다`)
      continue
    }
    if (get('affairIdOf')(id) || e.crisis) errors.push(`${w}: 큰일과 고비에는 승부수를 넣지 않는다`)
    // 뒤로 이어지는 것은 그대로 옮겨 적었으면 괜찮다.
    for (const k of ['flag', 'next', 'heat', 'high', 'rule', 'fund', 'magnet', 'goal']) if (old[k] != null && p[k] !== old[k]) errors.push(`${w}: 자리를 바꿀 보기의 ${k} 를 안 옮겨 적어 뒤가 끊긴다`)
    checkText(w + ' say', p.say, 8, 40)
    if (typeof p.ask === 'string') checkText(w + ' ask', p.ask, 12, 80)
    else if (typeof p.ask !== 'function') errors.push(`${w}: 얼굴을 보기 전에 읽는 글(ask)이 없다`)
    checkKey(w, 'mark', p.mark)
    if (p.to && p.to !== 'partner') errors.push(`${w}: to 는 partner 만 적는다`)
    for (const [how, from, to] of [['win', 10, 18], ['lose', -9, -2]]) {
      const r = p[how]
      if (!r) {
        errors.push(`${w}: ${how} 가 없다`)
        continue
      }
      checkText(`${w} ${how} then`, r.then, 50, 170)
      for (const k of ['place', 'who', 'face', 'tone']) checkKey(`${w} ${how}`, k, r[k])
      checkFx(`${w} ${how} fx`, plainFx(r.fx))
      const all = worth(plainFx(r.fx))
      if (all < from || all > to) errors.push(`${w}: ${how} 의 합이 ${all.toFixed(1)}이다(${from}에서 ${to})`)
    }
  }
  console.log(`승부수 ${Object.keys(bets).length}개`)
  const pages = get('diaryPages'),
    counted = (text) => (text.replace(/“[^”]*”|‘[^’]*’/g, '말').match(/[.!?](?=\s|$)/g) || []).length,
    all = [
      ...[...homeOf.values()].map(([key]) => key).filter((k, i, list) => list.indexOf(k) === i).flatMap((id) => ['good', 'bad'].map((how) => [`diary.js ${id} ${how}`, pages[id]?.[how], true])),
      ...get('diaryDays').map((d) => [`diary.js ${d.id}`, d.text, false]),
    ]
  for (const id of Object.keys(pages)) if (!get('affairs')[id]) errors.push(`diary.js ${id}: 없는 큰일이다`)
  for (const d of get('diaryDays')) if (!storyAt(d.id)) errors.push(`diary.js ${d.id}: 없는 이야기다`)
  for (const [w, text, secret] of all) {
    if (!text) {
      blanks.push(`${w}: 일기가 없다`)
      continue
    }
    const bare = text.replace(/\[\[|\]\]/g, '')
    checkText(w, bare, 90, 210)
    if (counted(bare) < 3 || counted(bare) > 5) errors.push(`${w}: 문장이 ${counted(bare)}개다(셋에서 다섯)`)
    if (secret && (text.match(/\[\[.+?\]\]/g) || []).length !== 1) errors.push(`${w}: 부모가 몰랐던 것 하나를 [[ ]] 로 묶는다`)
  }
  for (const [k, list] of Object.entries(get('diaryFinds'))) list.forEach((t, i) => checkText(`diary.js ${k} ${i}`, t, 15, 75))
  for (const [k, pair] of Object.entries(get('unlikeLines'))) (checkKey('again.js 다른 날', 'mark', k), pair.forEach((t, i) => checkText(`again.js ${k} ${i}`, t, 20, 60)))
  console.log(`\n두 번째로 겪는 집의 보기 ${Object.keys(again).length}개 · 일기 ${all.length}쪽`)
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
console.log(`\n오류 ${errors.length}개, 아직 안 쓴 글 ${blanks.length}곳, 경고 ${warns.length}개`)
errors.slice(0, 80).forEach((e) => console.log('  ✗ ' + e))
blanks.slice(0, 80).forEach((e) => console.log('  □ ' + e))
warns.slice(0, 60).forEach((e) => console.log('  · ' + e))
if (warns.length > 60) console.log(`  · 그 밖의 경고 ${warns.length - 60}개`)
process.exit(errors.length || blanks.length ? 1 : 0)
function sayOf(f) {
  try {
    return String(f({ flags: {} }) || '')
  } catch {
    return '놀이를 해야 정해진다'
  }
}
