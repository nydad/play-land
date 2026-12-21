'use strict'
const grades = ['초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '재수']
const skills = ['국어', '수학', '영어', '사회', '과학', '표현'],
  tracks = ['인문사회', '자연공학', '보건의약', '예술체육']
const patterns = [
  [0, 3, 5],
  [1, 4, 2],
  [4, 2, 1],
  [5, 0, 2],
]
const presets = [
  { name: '초급', tag: '여유 있는 출발', salary: [420, 300], bank: 3400, base: 412, area: 2 },
  { name: '중급', tag: '맞벌이의 저녁', salary: [310, 220], bank: 1850, base: 339, area: 0 },
  { name: '상급', tag: '빠듯한 한 달', salary: [265, 105], bank: 720, base: 251, area: 0 },
]
// 보증금, 주거비, 학원 편도, 가상 학교군, 지망 학교
const towns = [
  [
    '솔빛동',
    1000,
    92,
    46,
    '강솔서원',
    ['솔샘고', '하늘담고'],
    '도서관은 코앞. 학원가까지 버스를 두 번 탄다.',
  ],
  ['대한티동', 3850, 184, 10, '강솔서원', ['휘온고', '중담고'], '한 블록 안에 단과와 자습관이 있다.'],
  [
    '목솔동',
    2850,
    149,
    18,
    '강서해솔',
    ['목솔고', '강솔고'],
    '아파트 단지 사이를 걸어가면 내신관과 별관이 있다.',
  ],
  [
    '정원동',
    2350,
    131,
    25,
    '분하',
    ['정원빛고', '분하고'],
    '역 앞 셔틀과 과학실. 부모는 광역버스로 출퇴근한다.',
  ],
  [
    '범솔동',
    1700,
    110,
    19,
    '수림',
    ['범솔고', '달구고'],
    '큰길 건너 학원가. 이사 뒤에는 친구가 그립다.',
  ],
  [
    '물안리',
    580,
    64,
    68,
    '남해솔',
    ['들녘고', '바다샘고'],
    '저렴한 집과 넓은 마당. 막차는 일찍 끊긴다.',
  ],
  [
    '해솔센텀동',
    1850,
    124,
    16,
    '해오름',
    ['양솔고', '해송빛고'],
    '바다와 가까운 학원가. 하교 시간에는 다리 앞이 붐빈다.',
  ],
  [
    '은계동',
    2150,
    132,
    17,
    '동북솔',
    ['대림빛고', '선덕샘고'],
    '은행나무 사거리 주변에 내신관과 자습실이 모여 있다.',
  ],
  [
    '평샘동',
    2380,
    144,
    14,
    '안솔',
    ['평샘고', '범가람고'],
    '버스 정류장 너머 학원길. 휴일이면 도서관 좌석이 부족하다.',
  ],
  [
    '둔솔동',
    1720,
    117,
    16,
    '한밭서원',
    ['둔솔고', '충솔고'],
    '과학 동아리와 학원 셔틀. 설명회 날이면 주차 줄이 길다.',
  ],
  [
    '봉샘동',
    1540,
    115,
    19,
    '빛고을남',
    ['빛나고', '대광솔고'],
    '작은 수학 교습소와 큰 학원이 함께 있는 아파트 단지다.',
  ],
]
const lessons = [
  { name: '교내 질문·EBS', cost: 3, hours: 14, trips: 0, load: 4, gain: 1.02, place: 15 },
  { name: '동네 학원', cost: 33, hours: 26, trips: 12, load: 9, gain: 1.4, place: 3 },
  { name: '방문 과외', cost: 47, hours: 19, trips: 0, load: 7, gain: 1.53, place: 10 },
  { name: '주말 현강', cost: 54, hours: 23, trips: 4, load: 11, gain: 1.82, place: 29 },
  { name: '친구와 스터디', cost: 6, hours: 18, trips: 4, load: 6, gain: 1.16, place: 15 },
  { name: '쉬어 가기', cost: 0, hours: 0, trips: 0, load: -10, gain: 0, place: 6 },
]
const hobbies = [
  ['온전히 쉬기', 0, 0, 0, 6, '이번 달은 빈칸을 남겨 두고 싶어.'],
  ['친구와 약속', 3, 9, 2, 14, '친구랑 떡볶이 먹고 좀 걸어도 돼?'],
  ['작은 실험', 5, 12, 1, 11, '과학관에서 본 걸 직접 해 보고 싶어.'],
  ['운동·산책', 4, 12, 2, 13, '딱 한 시간만 운동장에서 뛰고 올게.'],
  ['글쓰기·독서', 1, 11, 0, 15, '요즘 읽던 책이 자꾸 생각나. 끝까지 볼래.'],
  ['그림·영상', 8, 13, 1, 1, '내가 만든 거, 이번엔 끝까지 해 볼래.'],
  ['약점 복습', 1, 13, 0, 10, '밀린 오답을 혼자 한번 풀어 볼게.'],
  ['가족 나들이', 9, 9, 7, 6, '다 같이 좀 걸을까? 우리 셋이서.'],
]
const seasons = ['봄', '여름', '가을', '겨울']
const limit = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x))
const round = (v) => Math.round(10 * v) / 10,
  sum = (arr) => arr.reduce((a, b) => a + b, 0),
  mean = (arr) => (arr.length ? sum(arr) / arr.length : 0)
const year = (s) => Math.floor(s.turn / 12),
  month = (s) => ((s.turn + 2) % 12) + 1,
  monthInSchool = (s) => s.turn % 12,
  stamp = (s) => grades[year(s)] + ' ' + month(s) + '월'
const stage = (s) => (year(s) < 2 ? 0 : year(s) < 4 ? 1 : year(s) < 7 ? 2 : 3)
// 가족과 월, 사건의 조합으로 난수를 정한다. 화면을 다시 열어도 결과는 같다.
function randomAt(seed, key) {
  let h = seed | 0
  for (const ch of String(key)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function roll(s, key, t = s.turn) {
  return randomAt(s.seed, t + '/' + key)
}
function pickOne(s, key, pool, t = s.turn) {
  return pool[Math.floor(roll(s, key, t) * pool.length)]
}
const parents = (s) => (s.family.mom ? ['엄마', '아빠'] : ['아빠', '엄마'])
const indexMax = (arr) => arr.indexOf(Math.max(...arr)),
  mainTrack = (s) => indexMax(s.interests)
const chooseSubject = (s) => patterns[mainTrack(s)][0]
const trackText = (s) =>
  ['글과 사회 이야기', '수학과 과학 탐구', '생명과 건강', '몸으로 해 보는 일'][mainTrack(s)]
function note(s, title, body = '', place = 0, keep = false) {
  const entry = { turn: s.turn, title, body, place, stamp: stamp(s) }
  s.log.unshift(entry)
  s.log = s.log.slice(0, 150)
  if (keep) s.album.push(entry)
}
function adjust(s, key, d) {
  if (!Object.hasOwn(s, key) || typeof s[key] !== 'number' || !Number.isFinite(d))
    throw Error('알 수 없는 효과 ' + key)
  s[key] = key === '현금' ? s[key] + d : limit(s[key] + d)
}
function applyEffects(s, e) {
  const alias = { 수리: '수학', 언어: '국어', 탐구: '과학', 기분: '열정' }
  for (const [, tag, qty] of String(e).matchAll(/([가-힣]+)([+-]\d+)/g)) {
    const k = alias[tag] || tag
    if (['시간', '부모시간', '동반시간'].includes(k)) s.extra[k] = Math.max(0, s.extra[k] + Number(qty))
    else if (['인문', '자연', '의약', '예술'].includes(k))
      s.interests[['인문', '자연', '의약', '예술'].indexOf(k)] += Number(qty)
    else adjust(s, k, Number(qty))
  }
}
function makeFamily(options, seed) {
  const cfg = { girl: 1, mom: 0, diff: 1, random: false, ...options }
  if (cfg.random) {
    cfg.diff = Math.floor(randomAt(seed, 'home') * 3)
    cfg.girl = +(randomAt(seed, 'child') > 0.5)
    cfg.mom = +(randomAt(seed, 'parent') > 0.5)
  }
  const level = presets[cfg.diff],
    r = (k) => randomAt(seed, 'born/' + k)
  const disposition = {
    social: r('e') > 0.5,
    detail: r('s') > 0.5,
    reason: r('t') > 0.5,
    order: r('j') > 0.5,
    sensitive: r('sensitive') > 0.56,
    competitive: r('match') > 0.5,
    resilient: r('rest') > 0.48,
  }
  const area = cfg.random ? [0, 2, 3, 4, 5, 6, 7, 8, 9, 10][Math.floor(r('town') * 10)] : level.area
  const s = {
    version: 2,
    family: cfg,
    seed,
    name: cfg.girl ? '서윤' : '지호',
    temper: disposition,
    aptitude: limit(1 + (r(1) - r(2)) * 0.062 + (1 - cfg.diff) * 0.009, 0.94, 1.06),
    affinity: Math.floor(r(3) * 6),
    interests: Array.from({ length: 4 }, (_, i) => Math.floor(r('want' + i) * 7)),
    salary: [...level.salary],
    living: level.base,
    area,
    현금: level.bank,
    보증금: towns[area][1],
    debt: 0,
    체력: 82,
    배우자: 79,
    부부: 72,
    스트레스: 19,
    열정: 65,
    신뢰: 70,
    피로: 17,
    집중: 52,
    자율: 42,
    친구: 46,
    행운: 12,
    예민: 16,
    성실: 48,
    다른신뢰: 68,
    turn: 0,
    queue: [],
    flags: {},
    seen: {},
    due: [],
    album: [],
    log: [],
    history: [],
    record: [],
    cards: [],
    notices: [],
    keepsakes: [],
    residences: [],
    recommendations: [],
    schoolArea: null,
    school: '',
    commute: area === 5 ? 28 : 12,
    subjects: [],
    joints: [],
    crossTerms: [],
    registered: null,
    academic: [],
    grades: [],
    marks: [],
    mock: [],
    sat: null,
    offers: [],
    picks: [],
    regular: [],
    pending: [],
    portfolio: 0,
    review: 0,
    credits: 0,
    attendance: 0,
    examPractice: 0,
    aid: 0,
    plan: { lesson: 0, subject: 1, hobby: 0, drive: 0, intent: 0, pace: 1 },
    lastPlan: null,
    repeatFee: 0,
    repeatMode: 0,
    holiday: null,
    holidayHistory: [],
    pledges: 0,
    broken: 0,
    life: '',
    admission: '',
    choice: null,
    achievements: [],
    end: null,
    spouse: { policy: ['study', 'care', 'work', 'talk'][Math.floor(r('spouse') * 4)], streak: 0 },
    lastEvent: -10,
    admitPath: null,
    costs: { 학비: 0, 이동: 0, 여가: 0, 추가소득: 0 },
    stage: 0,
  }
  skills.forEach((k, i) => (s[k] = 19 + Math.floor(r('skill' + i) * 10) + (i === s.affinity ? 2 : 0)))
  s.interests[s.affinity === 5 ? 3 : s.affinity === 4 ? 2 : s.affinity === 1 ? 1 : 0] += 3
  s.plan.subject = chooseSubject(s)
  return s
}
function vibe(s) {
  const t = s.temper
  return (t.social ? 'E' : 'I') + (t.detail ? 'S' : 'N') + (t.reason ? 'T' : 'F') + (t.order ? 'J' : 'P')
}
const familyName = (s) => (s.family.girl ? '딸' : '아들')
function partnerMonth(s) {
  const policy = s.spouse.policy,
    need = s.배우자 < 34 || s.spouse.streak >= 3
  const mode = need
    ? 'off'
    : s.부부 < 46
      ? 'talk'
      : s.현금 < 230
        ? 'work'
        : s.피로 > 68
          ? 'care'
          : pickOne(s, 'partner', [policy, policy, 'study', 'talk', 'care', 'work'])
  return {
    off: {
      label: '개인 약속',
      hours: 0,
      energy: 17,
      money: 0,
      line: '이번 달은 나도 하루쯤 내 시간을 갖고 싶어.',
    },
    work: {
      label: '추가 근무',
      hours: 10,
      energy: -7,
      money: 23,
      line: '추가 근무를 잡았어. 평일에 데리러 가긴 어려워.',
    },
    study: {
      label: '진학 정보 찾기',
      hours: 17,
      energy: -2,
      money: 0,
      line: '학교에서 안내가 왔어. 내가 먼저 알아볼게.',
    },
    care: {
      label: '저녁·돌봄',
      hours: 26,
      energy: 1,
      money: 0,
      line: '오늘은 내가 저녁 챙길게. 너무 늦게만 잡지 말자.',
    },
    talk: {
      label: '아이와 대화',
      hours: 20,
      energy: 3,
      money: 0,
      line: '요즘 무슨 생각인지 궁금해. 같이 산책할까?',
    },
  }[mode]
}
function wants(s) {
  const t = s.temper,
    main = mainTrack(s)
  if (s.피로 >= 67 || s.스트레스 > 71) return 0
  if (s.flags.dateUntil >= s.turn && s.turn % 2 === 0) return 1
  if (s.친구 < 29) return 1
  const love = [4, 2, 2, 5][main]
  return pickOne(s, 'request', [
    love,
    love,
    t.social ? 1 : 4,
    t.order ? 6 : 3,
    t.sensitive ? 0 : 7,
    7,
    3,
    6,
  ])
}
function clearMonth(s) {
  recordLocation(s)
  s.openingCash = s.현금
  s.extra = { 시간: 0, 부모시간: 0, 동반시간: 0 }
  s.personalHours =
    (s.family.diff === 0 ? 38 : s.family.diff === 2 ? 32 : 34) + Math.floor((s.체력 - 50) / 8)
  s.actions = []
  s.partner = partnerMonth(s)
  s.partner.busy = Math.floor(roll(s, 'busy') * 4)
  s.wish = wants(s)
  s.notes = []
  s.receipt = null
  s.activity = null
  s.plan.intent = 0
  careHours(s)
  if (!s.partner.hours && s.plan.drive === 1) s.plan.drive = 0
  if (!availableClasses(s).includes(s.plan.lesson)) s.plan.lesson = 0
  if (s.flags.follow === s.turn && s.plan.lesson !== 5) s.extra.시간 += 3
  if (s.flags.device === s.turn) {
    s.extra.시간 += 2
    s.notes.push('실시간 공동교육과정 기기 점검에 2시간을 썼습니다.')
  }
  if (s.holiday && s.holiday.turn < s.turn) s.holiday = null
  if (s.pledge && s.pledge.turn === s.turn) {
    s.wish = s.pledge.kind
    s.plan.intent = 1
  }
  if (s.flags.careUntil >= s.turn) adjust(s, '피로', -4)
  if (s.flags.partnerJob === s.turn) {
    s.salary[1] += 18
    s.notes.push('배우자의 급여가 매달 18만 원 올랐다.')
  }
}
const vacationTypes = [
  {
    title: '동네에서 느긋하게',
    cost: 0,
    time: 0,
    parent: 3,
    place: 16,
    effect: '피로-15 스트레스-8 자율+3',
    line: '혼자서 점심도 차려 봤어. 계란은 조금 탔지만.',
  },
  {
    title: '공공 영어 체험',
    cost: 9,
    time: 20,
    parent: 4,
    place: 2,
    effect: '영어+1 표현+1 친구+3',
    line: '아는 말로 설명하려고 손짓까지 다 썼어.',
  },
  {
    title: '방학 집중반',
    cost: 58,
    time: 34,
    parent: 9,
    place: 3,
    effect: '피로+8 집중+5',
    line: '끝나고 오답을 볼 시간이 있어야 따라갈 것 같아.',
  },
  {
    title: '2주 해외 어학연수',
    cost: 325,
    time: 48,
    parent: 12,
    place: 9,
    effect: '영어+2 자율+4 표현+2 피로+7',
    line: '길 묻는 건 됐는데, 밤에는 집 냄새가 생각났어.',
  },
  {
    title: '가족 기차 여행',
    cost: 38,
    time: 14,
    parent: 13,
    place: 6,
    effect: '부부+6 신뢰+5 피로-9 스트레스-7',
    line: '창가 자리 양보해 준 거, 고마워.',
  },
  {
    title: '도서관·운동장',
    cost: 3,
    time: 16,
    parent: 2,
    place: 15,
    effect: '국어+1 피로-6 자율+4',
    line: '혼자 이 두꺼운 책을 다 읽었어.',
  },
]
function budget(s, p = s.plan) {
  const y = year(s),
    m = month(s),
    b = s.partner,
    town = towns[s.area],
    actionTime = sum(s.actions.map((a) => a.hours))
  const camp = s.holiday?.turn === s.turn ? vacationTypes[s.holiday.kind] : null
  const boarding = s.repeatMode === 3 && monthInSchool(s) < 10
  const lesson = lessons[p.lesson],
    trips = boarding ? 0 : lesson.trips
  const way = p.lesson === 1 ? Math.min(22, town[3]) : p.lesson === 4 ? 12 : town[3]
  const transport = ridesFor(s, p, trips, way),
    driver = transport.driver
  const travel = trips ? Math.ceil((way * 2 * trips) / 60) + transport.wait : 0
  const school =
    y === 10 || camp || [8, 1, 2].includes(m)
      ? 0
      : Math.round((s.commute * 2 * 19) / 60) +
        (s.crossTerms.some((t) => s.turn >= t && s.turn < t + 5) ? 4 : 0)
  const rides = transport.fare
  const hobby = hobbies[p.hobby]
  const spent = actionTime + s.extra.부모시간 + hobby[3] + transport.mine + (camp?.parent || 0)
  const shared = s.extra.동반시간 + transport.other
  const personalHours = s.personalHours
  const volunteer = s.actions.find((a) => a.key === 'overtime')
  const pace = p.lesson === 5 ? 0 : p.pace === 0 ? 0.73 : p.pace === 2 ? 1.36 : 1
  const capacity = (y < 4 ? 66 : y < 7 ? 74 : 82) + ([8, 1].includes(m) ? 38 : 0)
  const childHours =
    school +
    travel +
    Math.round(lesson.hours * pace) +
    hobby[2] +
    s.extra.시간 +
    (camp?.time || 0) +
    (boarding ? 18 : 0)
  const margin = capacity - childHours
  const paid = s.flags.noTuition === s.turn || boarding ? 0 : lesson.cost
  const repeat = y === 10 && monthInSchool(s) < 10 ? s.repeatFee : 0
  const fixed = s.living + (y < 4 ? 0 : y < 7 ? 13 : 27) + (s.flags.career ? 8 : 0)
  const work = s.salary[0] + s.salary[1] + b.money
  const housing = town[2] + (s.flags.bump >= s.turn ? 3 : 0),
    repay = Math.min(20, s.debt),
    interest = Math.ceil(s.debt * 0.004)
  const net = work - fixed - housing - paid - repeat - rides - hobby[1] - repay - interest
  const strain = Math.max(0, spent - personalHours)
  const examSeason = y >= 4 && [4, 6, 7, 10, 11, 12].includes(m)
  const baseline = 20 + Math.min(10, y) + (examSeason ? 5 : 0) + (s.temper.sensitive ? 5 : 0)
  const load = lesson.load * pace + travel * 0.36 + school * 0.14 + Math.max(0, 12 - margin) * 0.6
  const fatigue = Math.round(
    (baseline - s.피로) * 0.16 +
      load -
      (s.temper.resilient ? 7 : 6) -
      (p.hobby === 0 ? 4 : p.hobby === 3 ? 2 : 0) +
      (boarding ? 4 : 0),
  )
  const energy = Math.round(
    (76 - s.체력) * 0.12 +
      5 -
      spent * 0.52 -
      (volunteer ? [5, 2, 8][volunteer.job ?? 0] : 0) +
      (p.hobby === 7 ? 3 : 0),
  )
  const partnerEnergy = Math.round((75 - s.배우자) * 0.12 + 3 + b.energy - shared * 0.68)
  const blocked =
    shared > b.hours && shared > s.extra.동반시간
      ? 'partner'
      : strain > 0 && spent > actionTime + s.extra.부모시간 + (camp?.parent || 0)
        ? 'parent'
        : margin < 0
          ? 'child'
          : s.현금 + net < 0 && (![0, 5].includes(p.lesson) || hobby[1])
            ? 'money'
            : ''
  return {
    transport,
    work,
    fixed,
    housing,
    net,
    interest,
    repay,
    repeat,
    paid,
    rides,
    travel,
    driver,
    school,
    way,
    childHours,
    margin,
    spent,
    personalHours,
    shared,
    capacity,
    fatigue,
    energy,
    partnerEnergy,
    lesson,
    hobby,
    pace,
    boarding,
    blocked,
  }
}
