'use strict'
// 고등학교 과정과 대학 표. 이수와 성적, 지원 자격, 수능 점수는 서로 섞지 않고 따로 셈한다.
const menus = [
  {
    name: '사회문제 탐구',
    field: 0,
    topic: '우리 동네 막차는 왜 이렇게 빨리 끊길까?',
    exam: 3,
    rank: false,
  },
  // 고1과 고2가 같은 표에서 고른다. 앞 과목을 다 들어야 하는 미적분Ⅱ는 고3 성적표에만 나온다.
  {
    name: '인공지능 수학',
    field: 1,
    topic: '사진 속 고양이를 컴퓨터는 어떻게 알아볼까?',
    exam: 1,
    rank: true,
  },
  {
    name: '세포와 물질대사',
    field: 2,
    topic: '파인애플을 먹으면 왜 혀가 따가울까?',
    exam: 4,
    rank: true,
  },
  { name: '미술 창작', field: 3, topic: '우리 집을 글자 없이 소개할 수 있을까?', exam: 5, rank: false },
  {
    name: '독서 토론과 글쓰기',
    field: 0,
    topic: '짧은 영상은 내 취향을 맞힌 걸까, 만든 걸까?',
    exam: 0,
    rank: true,
  },
  { name: '역학과 에너지', field: 1, topic: '버스 맨 뒷자리는 왜 더 튀어 오를까?', exam: 4, rank: true },
  { name: '화학 반응의 세계', field: 2, topic: '김빠진 콜라를 되살릴 수 있을까?', exam: 4, rank: true },
  { name: '스포츠 과학', field: 3, topic: '준비 운동을 하면 정말 덜 다칠까?', exam: 5, rank: false },
]
// 적어 낼 칸. 서울은 서울 전체 두 곳과 집 근처 두 곳, 다른 도시는 우리 동네 두 곳이다.
const schoolLists = (s) => {
  const local = towns[s.area][5]
  return cityZone(s.area) ? [towns.filter((_, i) => cityZone(i)).flatMap((row) => row[5]), local] : [local]
}
// 외고나 자사고에 원서를 낸 서울 집은 서울 전체 두 칸을 못 쓴다(highs.js 의 shutFirst).
const schoolOptions = (s) => (shutFirst(s) ? schoolLists(s).slice(-1) : schoolLists(s))
// 지망 화면에 놓을 학교. 첫 줄에 적을 학교 하나만 고르면 나머지 칸은 가까운 데부터 채운다.
//   min 통학(분), lab 과학 실험 동아리, buddy 친구가 쓰는 학교, wish 아이가 가고 싶은 학교, odds 이대로 냈을 때 이 학교에 다니게 될 확률
function schoolPlans(s) {
  const lists = schoolOptions(s),
    local = lists.at(-1),
    late = shutFirst(s) && !cityZone(s.area),
    buddy = pickOne(s, '친구 지망', local),
    wish = s.temper.social ? buddy : local[0],
    lab = (n) => towns.some((t) => t[5][1] === n),
    // 서울에서는 지하철로 다니는 학교도 하나 적을 수 있다. 과학 쪽 아이에게는 과학 실험 동아리가 있는 데를 보여 준다.
    town = towns.filter((t, i) => cityZone(i) && i !== s.area && i === (s.area === 1 ? 2 : 1))[0],
    away = lists.length > 1 && [1, 2].includes(mainTrack(s)) ? town[5].toReversed() : town[5]
  const chance = (prefs, n) => {
    if (late) return 1
    let left = 1,
      p = 0
    prefs.forEach((pair, i) => {
      const q = i + schoolLists(s).length - prefs.length ? 0.57 : 0.33
      p += left * q * (pair[0] === n ? 0.63 : pair[1] === n ? 0.37 : 0)
      left *= 1 - q
    })
    return p + (local.includes(n) ? left / local.length : 0)
  }
  const plan = (name, two, near = two) => {
    const prefs = late ? [[two[1], name]] : lists.map((_, i) => (i === lists.length - 1 ? near : two).slice())
    return { name, prefs, min: name === local[0] ? 12 : name === local[1] ? 28 : 48, lab: lab(name), buddy: name === buddy, wish: name === wish, odds: chance(prefs, name) }
  }
  const [a, b] = local
  return [plan(a, [a, b]), plan(b, [b, a]), ...(lists.length > 1 ? [plan(away[0], away.slice(0, 2), wish === b ? [b, a] : [a, b])] : [])]
}
// 자사고에 붙은 집이 다니는 학교. 갈래마다 다른 셈과 규칙은 모두 highs.js 에 있고, 여기 이름들은 그것을 부르기만 한다.
const jasaSchool = highs.jasa.name
// 잘하는 아이들끼리 시험을 보는 학교는 점수가 깎이고 같은 점수라도 석차가 밀린다. k 는 과목 번호다.
const jasaGap = (s, k = 0) => highGap(s, k)
const jasaSkips = highSkips.jasa
const jasaMisses = (s, e) => highMisses(s, e)
// 동네 일반고로 옮긴다. 이사하지 않아도 되고, 집 근처에서 빈자리가 난 학교로 간다.
const vacancyOf = (s) => pickOne(s, '빈자리', towns[s.area][5])
const leaveJasa = (s) => leaveHigh(s)
// 고르기 전에 어디로 옮기고 돈이 얼마나 덜 나가는지 적는다.
const transferWords = (s) => {
  if (canLeave(s)) return ''
  const { fee, dorm } = highOf(s),
    to = vacancyOf(s)
  return (
    to +
    particle(to, '으로/로') +
    ' 전학해요.' +
    (fee ? ' 달마다 나가던 ' + (dorm ? '기숙사비와 밥값 ' : '등록금 ') + fee + '만 원이 끊겨요' : ' 집에서 다닐 수 있는 일반고예요')
  )
}
// 원서를 내서 붙은 학교의 입학 안내. 그 학교에 가면 무엇이 달라지는지가 이 글에 다 있어야 한다.
const highLetters = {
  gift: '입학 안내문에 이불과 세면도구를 챙겨 오라고 적혀 있다. 3월부터 {아이}은/는 기숙사에서 살고 집에는 두 주에 한 번 온다. {아이}은/는 방 친구가 누구일지 궁금해하는데, 나는 평일에 텅 빌 방부터 생각났다.',
  sci: '입학 안내문이 왔는데 준비물이 이불과 베개로 시작한다. 전교생이 기숙사에 사는 학교라 {아이}은/는 두 주에 한 번만 집에 온다. 벌써 짐을 싸겠다고 해서, 아직 한 달이나 남았다고 말렸다.',
  lang: '입학 안내문이 왔다. 교복값과 첫 등록금이 같이 적혀 있어서 돈부터 셈해 봤다. {아이}은/는 영어 말고 또 어떤 외국어를 배울지 고르느라 바쁘다. 학교까지는 갈아타고 48분이 걸린다.',
  jasa: '교복값과 체육복값이 적힌 안내문이 왔다. {아이}이/가 학교 이름 옆에 제 이름을 써 봤다. 학교까지는 갈아타고 48분이 걸린다.',
  art: [
    '입학 안내문에 사 와야 할 물감과 붓이 한 장 가득 적혀 있다. 집에 있는 걸로 되는지 {아이}이/가 서랍을 뒤져 하나씩 맞춰 봤다. 학교까지는 갈아타고 48분이 걸린다.',
    '입학 안내문이 왔다. 연습실을 쓰려면 아침 일곱 시까지 가야 한다는데, 학교까지 갈아타고 48분이 걸린다. 다섯 시 반에 깨울 일이 걱정인데 {아이}은/는 연습실이 생겼다고 좋아하기만 한다.',
    '입학 안내문이 왔다. 새벽 운동이 있는 날은 일곱 시까지 가야 한다는데, 학교까지 갈아타고 48분이 걸린다. {아이}은/는 할 수 있다며 그날부터 알람을 다섯 시 반에 맞춰 놨다.',
  ],
  work: '입학 안내문에 작업복 치수를 적는 칸이 있다. {아이}이/가 줄자를 가져와서 팔 길이를 재 달라고 했다. 수업료는 안 내고, 학교까지는 버스로 28분이 걸린다.',
  job: '입학 안내문이 왔다. 1학년 때 여러 기계를 다 배워 보고 2학년 때 하나를 고른다고 적혀 있다. {아이}은/는 벌써 뭘 고를지 정해 놨다고 한다. 수업료는 안 내고, 학교까지는 버스로 28분이 걸린다.',
}
function welcomeHigh(s) {
  const key = Object.keys(highLetters).find((k) => highName(s, k) === s.school),
    title = s.school + ' 입학 안내'
  if (!key || s.log.some((r) => r.title === title)) return
  note(s, title, tell(s, [highLetters[key]].flat()[key === 'art' ? artOf(s) : 0]), highs[highKindOf(key)].dorm ? 'dorm' : 'gate', true)
}
// 1월에 한 번 부른다. 원서를 내서 붙은 집은 그 학교에 들어가고, 나머지는 적어 낸 학교(pairs)를 놓고 추첨한다.
// 이미 이야기에서 입학한 집에는 안내문만 온다. 이때 pairs 는 보지 않는다.
function assignSchool(s, pairs) {
  // 중학교 때 빠진 날은 고등학교 출석에 안 들어간다. 특성화고 원서(중3 11월)는 이미 보고 난 뒤다.
  s.flags.schoolMiss = 0
  if (highTaken(s)) {
    if (!s.school) enterHigh(s, highWon(s) || 'jasa')
    welcomeHigh(s)
    return true
  }
  // 칸 수는 적어 낸 것을 따른다. 원서를 접었거나 옛 저장이라 칸 수가 달라졌어도 화면이 멈추면 안 된다.
  const shut = shutFirst(s),
    all = schoolLists(s),
    lists = shut ? all.slice(-pairs.length) : all
  if (
    lists.length !== pairs.length ||
    pairs.some(
      (pair, i) => pair.length !== 2 || pair[0] === pair[1] || pair.some((k) => !lists[i].includes(k)),
    )
  )
    return false
  const local = lists.at(-1),
    city = cityZone(s.area),
    // 외고나 자사고에 낸 집은 앞쪽 칸이 없는 것과 같다. 서울은 집 근처 두 칸만 보고, 다른 도시는 1지망을 빼고 2지망 학교로 간다.
    late = shut && !city,
    open = pairs.map((pair, i) => ({ pair, step: i + all.length - pairs.length })).filter(({ step }) => !(shut && city && !step)),
    won = open.find(({ step }) => roll(s, '배정' + step) < (step === 0 ? 0.33 : 0.57)),
    level = won ? won.step : -1
  s.school = late ? pairs[0][1] : won ? won.pair[roll(s, '내지망') < 0.63 ? 0 : 1] : pickOne(s, 'last', local)
  s.schoolArea = towns.findIndex((t) => t[5].includes(s.school))
  // 남해에서는 외고나 자사고와 읍내 일반고에 함께 낼 수 없다. 떨어지면 먼 학교만 남는다.
  s.commute = late && s.area === 5 ? 48 : local.includes(s.school) ? (s.school === local[0] ? 12 : 28) : 48
  s.flags.lab = towns.some((town) => town[5][1] === s.school)
  s.flags.allocation = !city
    ? '우리 지역 안에서 추첨'
    : level < 0
      ? '추첨에서 밀려 집 근처 학교로'
      : level
        ? '집 근처에서 고른 학교'
        : '서울 전체에서 고른 학교'
  const sent = highName(s, lateOnes.find((k) => s.high?.sent[k]))
  const wish = late
    ? s.area === 5
      ? sent + '에 원서를 낸 집은 읍내 학교에 같이 낼 수가 없다. 떨어지고 나니 남은 곳은 멀리 있는 {학교}뿐이었다. {아이}은/는 괜찮다고 하는데 아침마다 깨워 보낼 일이 걱정이다.'
      : sent + '에 원서를 내면 1지망 칸은 못 쓴다. 그래서 2지망에 적은 {학교}으로/로 배정됐다. 알고 쓴 원서인데도 {아이}은/는 한동안 말이 없었다.'
    : level < 0
      ? '추첨에서 밀리고 밀리다 집 근처로 배정됐다. {아이}은/는 많이 서운해했고, {짝}은/는 그래도 가까운 게 최고라고 달랬다.'
      : won.pair[0] === s.school
        ? '1지망이 됐다. {아이}이/가 배정 문자를 보고 방방 뛰었다.'
        : '2지망이 됐다. “2지망도 내가 쓴 거잖아.” {아이}이/가 나보다 먼저 말했다.'
  const way = late && s.area === 5 ? '버스로 48분이 걸린다. 막차 시간을 적어서 냉장고에 붙여 뒀다.' : {
    12: '걸어서 12분이다. 아침에 조금이라도 더 잘 수 있어서 좋다고 한다.',
    28: '버스로 28분이다. 앉아서 가려면 7시 버스를 타야 한다.',
    48: '지하철을 갈아타고 48분이다. 3년을 다닐 생각을 하니 벌써 걱정이다.',
  }[s.commute]
  note(s, s.school + ' 배정', tell(s, wish + ' ' + way), 'gate', true)
  return true
}
function courseChoice(s, id, online = false) {
  if (!Number.isInteger(id) || !menus[id] || s.subjects.includes(id)) return false
  const item = menus[id],
    joint = jointCourse(s, id)
  s.subjects.push(id)
  s.interests[item.field] += 4
  adjust(s, skills[item.exam], 1.3)
  s.joints.push(joint ? (online ? 'online' : 'school') : 'local')
  if (joint) {
    const start = deadline(s.turn) + 1
    if (online) {
      s.flags.device = start
      adjust(s, '자율', 3)
    } else {
      s.crossTerms.push(start)
      adjust(s, '친구', 4)
    }
  }
  if (item.field === mainTrack(s)) adjust(s, '열정', 5)
  note(
    s,
    '내년에 들을 ' + item.name,
    tell(
      s,
      '과목 안내에 이런 질문이 있었다. “' +
        item.topic +
        '” {아이}은/는 그 줄만 읽고 골랐다고 했다.' +
        (!joint
          ? ''
          : online
            ? ' 우리 학교에는 없는 수업이라 저녁에 노트북으로 듣는다(공동교육과정).'
            : ' 우리 학교에는 없는 수업이라 다른 학교로 들으러 간다(공동교육과정).'),
    ),
    joint ? (online ? 'desk' : 'busStop') : 'classroom',
    true,
  )
  return true
}
function jointCourse(s, i) {
  // 기숙사 학교는 사는 동네와 상관없이 수업이 열린다.
  return s.area === 5 && !highOf(s).dorm ? i > 1 : s.flags.lab ? [3, 4].includes(i) : [2, 5].includes(i)
}
function coursePass(common, attendanceRate, achievement) {
  return attendanceRate >= 2 / 3 && (!common || achievement >= 40)
}
function classBand(rank, n = 200) {
  return [10, 34, 66, 90, 100].findIndex((x) => rank * 100 <= x * n) + 1
}
function labComponents(s, practical) {
  const mid = Math.round(
    limit(0.85 * s.과학 + 0.09 * s.성실 + 0.1 * s.집중 + (roll(s, '중간') - 0.5) * 8 + 3),
  )
  const oral = Math.round(limit(0.06 * s.표현 + 0.025 * s.성실 + 0.015 * s.자율, 0, 10))
  return { mid, oral, practical }
}
// 고1 6월 부엌에서 한 실험을 어떻게 적어 냈나. 1학기 과학 성적에 들어가고, 정직하게 적은 집은 고3 면접과 졸업 뒤 이야기에서 다시 나온다.
function sendLab(s, score, honest = false) {
  s.flags.labReport = labComponents(s, score)
  s.flags.labHonest = honest
  // 찬물을 누가 부었는지. 짝과 따로 사는 달이면 나밖에 없다.
  s.flags.labMine = on(s, 'separate')
  s.portfolio += score * 0.17
}
// 고2 4월 사회 발표. 1 은 빨라진 발표, 2.6 은 앞을 보고 한 발표다. 7월 성적표의 사회 수행평가가 된다.
function presented(s, grade) {
  s.flags.presentation = grade
  s.portfolio += grade * 0.33
}
function labTotal({ mid, oral, practical }, final) {
  return round(mid * 0.3 + final * 0.3 + oral * 2 + practical * 2)
}
// 200명 가운데 몇 등쯤인지. 점수는 가운데에 몰려 있고, 학년이 오르면 다 같이 오른다.
// 90점이면 1등급, 가운데 아이는 3등급이다. 고등학교에 가면 다들 공부를 시작해서, 중학교 때와 같은 점수라도 자리가 조금 뒤다.
// sub 는 과목 번호. 외고는 영어, 과학고는 수학과 과학에서 석차가 크게 밀린다.
function schoolRank(s, score, sway = 0, sub = 0) {
  const usual = normOf(s) * 0.6 + 34.4 + jasaGap(s, sub) * 0.75
  return limit(Math.round(200 / (1 + Math.exp((score - usual) / 6.5)) + sway), 1, 200)
}
// 시험 전날 밤에 같이 봐서 번 점수는 그 학기 성적표에도 들어간다. 한 학기에 시험이 두 번이라 반씩 친다.
const nightWork = (s, k) => sum((s.marksLog || []).filter((r) => s.turn - r.turn < 6).map((r) => r.rows[k]?.plus || 0)) / 2
// 시험지에 더 나온 힘의 점수도 성적표에 절반은 남는다. 시험은 올랐는데 등급이 그대로면 힘이 헛일로 보인다(gifts.js).
const giftWork = (s, k) => (typeof gifts === 'undefined' || k > 4 ? 0 : gifts.exam(s, k) / 2)
function recordTerm(s) {
  if (s.academic.some((r) => r.turn === s.turn)) return s.academic.at(-1)
  const first = s.academic.length === 0,
    common = year(s) === 7
  const kTerm = year(s) - 8,
    course = common ? null : menus[s.subjects[kTerm]]
  const joint = ['school', 'online'].includes(s.joints[kTerm])
  const lastMath = [1, 2].includes(mainTrack(s)) ? '미적분Ⅱ' : '경제 수학'
  const list =
    [
      ['공통국어1', '공통수학1', '공통영어1', '통합사회1', '통합과학1', '미술'],
      ['공통국어2', '공통수학2', '공통영어2', '통합사회2', '통합과학2', '음악'],
      ['문학', '대수', '영어Ⅰ', '세계시민과 지리', '생명과학', '운동과 건강'],
      ['독서와 작문', '미적분Ⅰ', '영어Ⅱ', '현대사회와 윤리', '화학', '스포츠 문화'],
      ['화법과 언어', '확률과 통계', '영어 독해와 작문', '사회와 문화', '물리학', '스포츠 생활1'],
      ['주제 탐구 독서', lastMath, '심화 영어', '정치', '지구과학', '스포츠 생활2'],
    ][s.academic.length] || skills
  const assessment = first && s.flags.labReport ? { ...s.flags.labReport } : null
  const rows = skills.map((name, k) => {
    const raw = limit(
      s[name] * 0.93 +
        3 +
        s.성실 * 0.063 +
        (roll(s, '교실' + k) - 0.5) * 10 -
        Math.max(0, s.피로 - 55) * 0.08 -
        jasaGap(s, k) +
        nightWork(s, k) +
        giftWork(s, k),
    )
    // 고2 1학기 사회에는 4월에 한 발표가 들어간다. 발표가 없던 때의 저장이면 보통으로 했다고 친다.
    const task = limit(
      (s.turn === 100 && k === 3 ? 44 + 4 * (s.flags.presentation ?? 1.5) : 50) +
        s.성실 * 0.27 +
        s.표현 * 0.21 +
        s.자율 * 0.145 +
        (roll(s, '수행' + k) - 0.5) * 10,
    )
    if (k === 4 && assessment) assessment.final = Math.round(raw)
    const score =
      k === 4 && assessment
        ? labTotal(assessment, assessment.final)
        : Math.round(raw * 0.65 + task * 0.35)
    const rank = schoolRank(s, score, (roll(s, '순위' + k) - 0.5) * 8, k)
    const selected = course?.exam === k
    const attended = 1 - Math.min(1, (s.flags.schoolMiss || 0) / 48)
    const art = k === 5,
      level = art
        ? score >= 80
          ? 'A'
          : score >= 60
            ? 'B'
            : 'C'
        : score >= 90
          ? 'A'
          : score >= 80
            ? 'B'
            : score >= 70
              ? 'C'
              : score >= 60
                ? 'D'
                : 'E'
    return {
      name: selected ? course.name : list[k],
      score,
      level,
      art,
      rank,
      band: (selected ? !course.rank || joint : k === 5) ? null : classBand(rank),
      attended,
      pass: coursePass(common && k !== 5, attended, score),
    }
  })
  const low = rows.filter((r) => !r.pass)
  const r = {
    turn: s.turn,
    rows,
    assessment,
    score: round(mean(rows.filter((q) => !q.art).map((q) => q.score))),
    credits: 32 - low.length,
    support: low.length,
  }
  s.academic.push(r)
  s.marks.push(r.score)
  s.credits += r.credits
  if (s.academic.length === 6) s.transcript = completedSchool(s)
  s.flags.schoolMiss = 0
  return r
}
function extraClass(s) {
  const r = s.academic.at(-1)
  if (!r?.support || r.credits === 32) return
  s.credits += r.support
  r.credits = 32
  // 보충 수업을 마치면 학점은 살아나고, 처음 받은 점수와 석차는 그대로 남는다.
  const low = r.rows.filter((q) => !q.pass),
    skipped = low.some((q) => q.attended < 2 / 3),
    // '영어Ⅰ'은 '영어 일'로 읽는다. 로마 숫자는 받침을 알 수 없어 바꿔서 묻는다.
    sound = low[0].name.replace('Ⅰ', '1').replace('Ⅱ', '2')
  adjust(s, '피로', 8)
  note(
    s,
    '방학 첫 주의 보충 수업',
    tell(
      s,
      low[0].name +
        (low.length > 1
          ? ' 등 ' + ['두', '세', '네', '다섯', '여섯'][low.length - 2] + ' 과목은'
          : particle(sound, '은/는')) +
        (skipped ? ' 결석이 많아서' : ' 40점이 안 돼서') +
        ' 학점이 안 나올 뻔했다. 친구들이 늦잠 자는 아침마다 {아이}은/는 학교에 나가 보충 수업을 들었다' +
        '(최소 성취수준 보장지도). 학점은 살아났고 점수는 그대로다.',
    ),
    'classroom',
  )
}
const averageRecords = (s) =>
  s.marks.length ? mean(year(s) === 9 ? s.marks.slice(0, 5) : s.marks) : mean(skills.map((k) => s[k]))
const mockSubjects = ['국어', '수학', '영어', '통합사회', '통합과학', '한국사']
// 그해 수능이 쉬웠는지(0 물수능), 예년 같았는지(1), 어려웠는지(2 불수능). 화면 글은 admissions.js 에 있다.
const weatherDB = [
  { delta: 5, spread: 1.21 },
  { delta: 0, spread: 1 },
  { delta: -7, spread: 0.89 },
]
function examDifficulty(s, mod = 'real') {
  const r = roll(s, 'weather/' + mod, year(s) * 12)
  return r < 0.22 ? 0 : r < 0.78 ? 1 : 2
}
// 등급은 같은 시험을 본 아이들과 견준 자리다. 수학은 다들 몇 년씩 다니고 와서 같은 점수라도 등급이 박하고,
// 통합사회와 통합과학은 다들 늦게 시작해서 조금 후하다. 점수는 그대로라 정시 셈은 바뀌지 않는다.
const rivals = [0, 2, 0, -6, -6, 0]
// 고3 6월 모의고사부터는 졸업생이 같이 본다. 재수하는 해에도 그렇다. 수능은 셋에 하나가 졸업생이라, 학교에서는 앞이던 아이도 뒤로 밀린다.
const veterans = 6
const withVeterans = (s) => s.turn >= 111
function csat(s, mod = 'real', override) {
  const type = override ?? examDifficulty(s, mod),
    w = weatherDB[type],
    real = mod === 'real'
  // 그해 문제가 쉬웠는지는 모두에게 같다. 영어와 한국사는 점수로, 나머지는 다른 아이들과 견줘 등급을 준다.
  const condition = limit((s.열정 + s.집중 + s.성실 - s.스트레스 - s.피로 - 85) * 0.035, -4, 2.5)
  const fortuity = real ? (roll(s, 'luckyDay') < Math.min(0.68, 0.06 + s.행운 * 0.01) ? 1.2 : 0) : 0
  const skillBonus =
    Math.min(3, s.examPractice * 0.45) + (real ? (roll(s, '그날') + roll(s, '그날 아침') - 1) * 4 : 0)
  const crowd = withVeterans(s) ? veterans : 0
  const scores = mockSubjects.map((name, k) => {
    const rawBase = k === 5 ? Math.min(100, s.사회 * 0.64 + s.국어 * 0.36 + 5) : s[skills[k]]
    const coping = type === 2 ? (s.집중 - 48) * 0.04 : type === 0 ? (s.성실 - 55) * 0.035 : 0
    const extra = real ? (k === 1 ? s.flags.examBonus || 0 : 0) + (k === s.seed % 5 ? fortuity : 0) : 0
    const normal = limit(
      rawBase * 0.95 +
        3 +
        condition +
        skillBonus +
        coping +
        extra +
        (roll(s, mod + '점수' + k) - 0.5) * (s.피로 > 70 ? 9 : 6),
    )
    const displayed = Math.round(limit(normal + w.delta) / (k > 2 ? 2 : 1)),
      raw = displayed * (k > 2 ? 2 : 1)
    const converted = limit(round(73 + (raw - w.delta - 73) * w.spread - crowd))
    const band =
      k === 2
        ? Math.max(1, Math.ceil((100 - raw) / 10))
        : k === 5
          ? Math.max(1, Math.ceil((80 - raw) / 10) + 1)
          : 1 + [91, 85, 79, 70, 60, 52, 44, 36].filter((c) => converted < Math.min(c + rivals[k], 97)).length
    return {
      name,
      raw: displayed,
      point: k === 2 || k === 5 ? raw : converted,
      grade: limit(band, 1, 9),
    }
  })
  return {
    type,
    turn: s.turn,
    scores,
    fortuity,
    mean: round(mean(scores.slice(0, 5).map((r) => r.point))),
  }
}
function mockTest(s) {
  if (s.mock.at(-1)?.turn === s.turn) return s.mock.at(-1)
  const r = csat(s, 'mock' + s.turn)
  s.mock.push(r)
  s.examPractice += 0.45
  note(
    s,
    month(s) + '월 모의고사',
    r.scores
      .slice(0, 5)
      .map((t) => t.name + ' ' + t.grade + '등급')
      .join(', ') + '.',
    'classroom',
  )
  return r
}
// 고1과 고2에 학교에서 보는 모의고사. 원서에는 안 쓰이고, 전국에서 어디쯤인지만 처음 알게 된다.
const trialDays = { 84: 3, 90: 0, 99: 0 }
const trialLines = [
  {
    turn: 84,
    if: (x) => x.grade <= 2.4,
    t: '전국에서 이 정도면 정말 잘한 거라고 한다. {아이}은/는 별말 안 하는데 얼굴에 다 쓰여 있다. 성적표는 냉장고에 붙여 놨다.',
  },
  {
    turn: 84,
    if: (x) => x.grade <= 4.4,
    t: '전국 등수가 찍힌 종이를 처음 받았다. 중학교 성적표하고는 보는 법부터 달라서 {아이}이랑/랑 둘이 저녁 내내 들여다봤다.',
  },
  { turn: 84, t: '전국 학생들하고 처음 같이 본 시험이다. {아이}이/가 종이를 접은 채로 줬다. “앉아서 봐.”' },
  {
    turn: 90,
    if: (x) => x.gain >= 0.4,
    t: '3월보다 올랐다. {아이}은/는 별일 아니라는 얼굴로 성적표를 식탁 한가운데 놓고 갔다.',
  },
  {
    turn: 90,
    if: (x) => x.gain <= -0.4,
    t: '“3월에는 다들 덜 배워서 잘 나온 거래.” {아이}이/가 묻기도 전에 설명부터 했다. 설명이 길어지는 걸 보니 많이 속상한 것 같다.',
  },
  {
    turn: 90,
    t: '3월하고 거의 같다. 열심히 했는데 왜 그대로냐고 한다. 다들 열심히 해서 그렇다고 했다가 {아이}이/가 더 시무룩해졌다.',
  },
  {
    turn: 99,
    if: (x) => x.gain >= 0.4,
    t: '3월보다 많이 올랐다. 너무 좋아서 저녁에 고기를 구웠다. {아이}은/는 부담스럽다면서도 잘 먹었다.',
  },
  {
    turn: 99,
    if: (x) => x.gain <= -0.4,
    t: '{아이}이/가 성적표를 가방에 3일이나 넣고 다녔다고 한다. 혼자 얼마나 끙끙댔을지 생각하니 점수 얘기를 꺼낼 수가 없었다.',
  },
  {
    turn: 99,
    if: (x) => x.grade <= 3,
    t: '지난번하고 똑같은 등급이다. 나는 안 떨어졌다고 좋아하고, {아이}은/는 안 올랐다고 방에 들어갔다.',
  },
  { turn: 99, t: '{아이}은/는 수능까지 일 년 반이나 남았다고 한다. 나는 벌써 마음이 급한데, 말하면 잔소리가 될까 봐 참았다.' },
]
function sitTrial(s) {
  const done = s.trials.find((r) => r.turn === s.turn)
  if (done) return done
  // 같은 학년끼리 보는 시험이라, 수능 날과 견줘 또래가 아직 덜 배운 만큼을 더해 준다.
  const ahead = normOf({ ...s, turn: 116 }) - normOf(s),
    peer = { ...s, ...Object.fromEntries(skills.map((k) => [k, limit(s[k] + ahead)])) }
  const r = csat(peer, 'trial' + s.turn, 1),
    last = s.trials.at(-1),
    of = (t) => mean(t.scores.slice(0, 5).map((q) => q.grade))
  const x = { grade: of(r), gain: last ? of(last) - of(r) : 0 }
  // 기숙사에 있는 아이의 성적은 전화로 듣는다. 집에서 얼굴을 보는 줄은 안 고른다.
  const says = trialLines.find((v) => v.turn === s.turn && (!v.if || v.if(x)) && !(dormWeek(s) && /고기를 구|방에 들어|가방에|저녁|식탁|표정|얼굴/.test(v.t)))
  s.trials.push(r)
  return {
    turn: s.turn,
    name: month(s) + '월 모의고사',
    rows: r.scores.slice(0, 5).map((q, k) => ({
      sub: q.name,
      score: q.grade,
      grade: '등급',
      diff: last ? last.scores[k].grade - q.grade : null,
    })),
    than: last ? '지난 모의고사보다' : '',
    mood: x.gain >= 0.4 ? 'cheer' : x.gain <= -0.4 ? 'uneasy' : x.grade <= 2.4 ? 'proud' : 'home',
    line: says ? tell(s, says.t) : '',
  }
}
// 졸업하면 학교 성적과 기록은 그대로 굳는다. 재수로 바뀌는 건 수능 점수뿐이다.
function completedSchool(s) {
  const 내신 = round(mean(s.marks))
  const 학종 = round(내신 * 0.72 + s.표현 * 0.1 + s.성실 * 0.09 + s.자율 * 0.1 + Math.min(s.portfolio, 7))
  return { 내신, 학종, 성실: s.성실, fields: patterns.map((t) => mean(t.map((k) => s[skills[k]]))) }
}
function roadmap(s) {
  const 내신 = round(averageRecords(s))
  const 학종 =
    year(s) === 10 && s.transcript
      ? s.transcript.학종
      : round(내신 * 0.72 + s.표현 * 0.1 + s.성실 * 0.09 + s.자율 * 0.1 + Math.min(s.portfolio, 7))
  const 정시 = s.mock.length
    ? round(mean(s.mock.slice(-2).map((t) => t.mean)))
    : round(mean(skills.slice(0, 5).map((t) => s[t])))
  // 등급과 백분위를 배치표의 같은 자에 놓고 견준다(outlook.js).
  const diff = s.mock.length ? levelOfGrade(gradeNow(s)) - levelOfPct(pctNow(s.mock.at(-1))) : 0
  return {
    내신,
    학종,
    정시,
    hint:
      diff > 3
        ? '학교 성적과 기록이 수능 실력보다 좋아요. 수시가 유리해요.'
        : diff < -3
          ? '수능 실력이 학교 성적보다 좋아요. 정시가 유리해요.'
          : '학교 성적과 수능 실력이 비슷해요. 수시와 정시를 둘 다 준비해요.',
    ready: s.mock.length > 0,
  }
}
// ── 진짜 자와 게임의 자 ──
// 지원한 아이들끼리 견줘 다시 매긴 자리. 또래 한가운데가 68이고, 거기서 멀어질수록 차이가 벌어진다.
const placed = (x, middle) => round(Math.max(0, 68 + (x - middle) * 1.7))
// 정시는 전국에서 한 줄로 세운다. 의대를 다투는 맨 위 몇 점은 다시 크게 벌어진다.
const ranked = (x) => {
  const turns = [
    [96, 93, 1.75],
    [86, 85, 0.8],
    [70, 69, 1],
    [0, 22.8, 0.66],
  ]
  const [from, base, slope] = turns.find(([v]) => x >= v) || turns[3]
  return round(Math.max(0, base + (x - from) * slope))
}
// 실력 점수를 수능 백분위와 내신 등급으로 옮기는 꺾은선. 등급이 갈리는 자리(백분위 96, 89, 77, 60, 40, 23, 11, 4)에서 꼭 맞는다.
const pctCurve = [[0, 0], [36, 4], [44, 11], [52, 23], [60, 40], [70, 60], [79, 77], [85, 89], [91, 96], [94, 98], [97, 99.5], [100, 100]]
// 내신 점수와 5등급제 평균 등급. 여섯 방식으로 키운 440집의 성적표에 맞췄다.
const gradeCurve = [[48, 5], [54, 4.62], [60, 4.08], [68, 3.31], [80, 2.07], [88, 1.35], [91, 1.1], [95, 1.03], [100, 1]]
const along = (rows, x, from = 0, to = 1) => {
  const up = rows.at(-1)[from] > rows[0][from],
    i = rows.findIndex((r) => (up ? r[from] >= x : r[from] <= x))
  if (i <= 0) return rows[i < 0 ? rows.length - 1 : 0][to]
  const [a, b] = [rows[i - 1], rows[i]]
  return a[to] + ((x - a[from]) / (b[from] - a[from])) * (b[to] - a[to])
}
const pctOf = (point) => along(pctCurve, point),
  pointOf = (pct) => along(pctCurve, pct, 1, 0),
  gradeOf = (record) => along(gradeCurve, record),
  // 전 과목 1등급은 전국에서 백 명에 한 명이다. 그 안에서는 점수로 갈린다.
  recordOf = (grade) => Math.min(93, along(gradeCurve, grade, 1, 0))
// 성적표에 찍힌 등급의 평균. 성적표가 아직 없으면 실력으로 어림한다.
const gradeNow = (s) => {
  const bands = (s.academic || []).flatMap((r) => r.rows.map((q) => q.band).filter(Boolean))
  return bands.length ? mean(bands) : gradeOf(averageRecords(s))
}
// 고3 9월에 낸 수시 원서에는 3학년 1학기 성적까지만 들어간다. 12월에 조용히 적히는 2학기 성적을 섞으면 원서를 쓸 때 본 등급과 발표 때의 등급이 달라진다.
const gradeSent = (s) => {
  const sent = year(s) === 9 ? (s.academic || []).filter((r) => r.turn <= 114) : []
  return sent.length ? gradeNow({ ...s, academic: sent }) : gradeNow(s)
}
// 모의고사나 수능 한 번의 국어, 수학, 탐구 평균 백분위. 영어와 한국사는 절대평가라 백분위가 없다.
const pctPart = (exam, k) => pctOf(exam.scores[k].point - rivals[k])
const pctNow = (exam) => (pctPart(exam, 0) + pctPart(exam, 1) + (pctPart(exam, 3) + pctPart(exam, 4)) / 2) / 3
// 그 대학에 붙는 아이들이 보통 받는 영어 등급
const usualEnglish = (pct) => (pct >= 97 ? 1 : pct >= 86 ? 2 : pct >= 70 ? 3 : 4)
const testLine = (pct) => ranked(pointOf(pct) - (usualEnglish(pct) - 1) * 1.35)
// 작년 합격선은 붙은 아이 100명 가운데 70번째다. 종합전형에 붙은 아이들은 대부분 그보다 등급이 좋거나, 등급이 같으면 활동 기록이 좋다.
// 그 덤이 없을 때는 종합으로 붙은 집 열에 여섯이 작년 합격선보다 등급이 모자랐다. 3등급 아래에서 뽑는 곳은 서류를 덜 따진다.
const fileExtra = (grade, kind) => (kind === '종합' ? limit((3 - grade) / 0.6, 0, 1) * 6 + Math.max(0, 1.5 - grade) * 4 : 0)
const fileLine = (grade, kind) => round(placed(recordOf(grade), kind === '종합' ? 74.7 : 73) + fileExtra(grade, kind))
// 실기와 논술 날 넘어야 하는 점수. 논술은 한 자리에 수십 명이 몰리고, 약대 논술(4번)에는 전국에서 제일 잘하는 아이들이 온다.
const dayLines = { 4: 94, 9: 88, 16: 76, 17: 65, 19: 67, 35: 71, 46: 74, 47: 80, 48: 84, 49: 70, 50: 58, 51: 65, 52: 57, 53: 82, 54: 70, 55: 58, 58: 84, 68: 73, 69: 73 }
// 대학 이름은 산과 강, 옛 동네에서 따온 지어낸 이름이다. campus 의 이름만 고치면 게임 전체가 바뀐다.
const collegeTiers = [
  '서울 최상위',
  '서울 상위',
  '서울 중위',
  '서울 예술대',
  '수도권 상위',
  '수도권',
  '지방 거점 국립',
  '지방 국립',
  '국립 교대',
  '지방 사립',
  '전문대',
]
const colleges = (() => {
  // 이름, 급(collegeTiers 번호), 동네, 국공립이면 1
  const campus = {
    hanguk: ['한국대', 0, 0],
    gwanghwa: ['광화대', 0, 0],
    inwang: ['인왕대', 0, 0],
    cheonggye: ['청계대', 1, 0],
    namsan: ['남산대', 1, 0],
    hangang: ['한강대', 1, 0],
    deoksu: ['덕수대', 1, 0],
    bulam: ['불암대', 2, 7],
    hyehwa: ['혜화예술대', 3, 0],
    bukak: ['북악대', 2, 0],
    yongma: ['용마대', 2, 0],
    nodeul: ['노들대', 2, 0],
    surak: ['수락대', 2, 7],
    pangyo: ['판교공대', 4, 3],
    moran: ['모란대', 5, 3],
    tancheon: ['탄천대', 5, 3],
    yuldong: ['율동대', 5, 3],
    pyeongchon: ['평촌대', 5, 8],
    nakdong: ['낙동대', 6, 4, 1],
    geumjeong: ['금정대', 6, 6, 1],
    duryu: ['두류대', 7, 4, 1],
    biseul: ['비슬대', 7, 4, 1],
    gyeryong: ['계룡교대', 8, 9, 1],
    dalseong: ['달성대', 9, 4],
    yuseong: ['유성대', 9, 9],
    mudeung: ['무등대', 9, 10],
    chungjang: ['충장대', 9, 10],
    seomjin: ['섬진대', 9, 5],
    jinyang: ['진양대', 9, 5],
    cheonghak: ['청학대', 9, 5],
    namgang: ['남강대', 9, 5],
  }
  return [
    // 학교, 학과, 전형, 진로, 군, 작년 수시로 붙은 아이들의 내신(5등급제), 작년 정시로 붙은 아이들의 국수탐 백분위,
    // 최저, 특별 전형, 정시 방식, 추천이 있어야 하나.
    // 두 숫자는 대입정보포털 어디가의 2026학년도 결과(최종 등록자 70% 컷)를 비슷한 대학끼리 묶어 옮긴 것이다. 내신은 9등급제를
    // 부산시교육청과 경기진학지도협의회 표로 5등급제에 맞췄다. 실용음악처럼 대학이 안 알려 주는 곳은 이웃한 학과로 대신했다.
    ['hanguk', '의예과', '종합', 2, '나', 1.0, 99.5, '의약'],
    ['gwanghwa', '의예과', '교과', 2, '가', 1.0, 99, '의약', '', '단계형', true],
    ['inwang', '의예과', '종합', 2, '가', 1.0, 99, '의약'],
    ['cheonggye', '약학과', '교과', 2, '나', 1.0, 96.8, '의약'],
    ['gwanghwa', '약학과', '논술', 2, '가', 2.0, 98, '약술', '', '서류'],
    ['hanguk', '컴퓨터공학', '종합', 1, '나', 1.1, 95.3, '국수'],
    ['inwang', '경영학', '교과', 0, '가', 1.1, 93.5, '교과', '', '', true],
    ['gwanghwa', '언론영상', '종합', 0, '가', 1.4, 93, '교과', '', '서류'],
    ['hanguk', '국어국문', '종합', 0, '나', 1.3, 96.4, '없음'],
    ['namsan', '경제학', '논술', 0, '나', 2.6, 91, '국수'],
    ['hangang', '반도체공학', '교과', 1, '다', 1.1, 93.8, '교과'],
    ['deoksu', '한의예과', '종합', 2, '가', 1.1, 97.5, '의약'],
    ['nakdong', '의예과', '종합', 2, '다', 1.0, 97.1, '의약'],
    ['duryu', '약학과', '교과', 2, '다', 1.0, 93.3, '의약'],
    ['nakdong', '기계공학', '교과', 1, '가', 1.6, 85.5, '둘칠'],
    ['duryu', '사회복지', '종합', 0, '나', 2.5, 65.4, '없음'],
    ['hyehwa', '시각디자인', '실기', 3, '다', 2.0, 75, '없음'],
    ['yuldong', '콘텐츠제작', '실기', 3, '가', 2.6, 59.5, '없음'],
    ['moran', '간호학', '교과', 2, '나', 1.6, 81, '둘칠'],
    ['dalseong', '체육교육', '실기', 3, '나', 2.8, 61, '없음'],
    ['tancheon', '환경공학', '종합', 1, '다', 2.8, 68.3, '없음'],
    // 해마다 자리가 남는 지방 사립 세 곳. 학교 성적이 4등급 끝이어도 넣어 볼 만하다.
    ['seomjin', '자율전공', '교과', 0, '다', 3.1, 51.9, '없음'],
    ['jinyang', '소프트웨어', '교과', 1, '가', 3.0, 33.4, '없음'],
    ['cheonghak', '문화기획', '종합', 0, '나', 3.2, 32.8, '없음'],
    ['geumjeong', '의예과', '교과', 2, '가', 1.0, 96.5, '평균의', '지역인재', '충실도'],
    ['geumjeong', '약학과', '교과', 2, '나', 1.0, 94.3, '수학약', '지역인재', '충실도'],
    ['biseul', '치의예과', '종합', 2, '나', 1.2, 95, '의약', '지역인재'],
    ['yuseong', '의예과', '종합', 2, '나', 1.0, 97.3, '의약', '지역인재'],
    ['mudeung', '간호학', '교과', 2, '다', 1.8, 65, '둘칠', '지역인재'],
    ['namgang', '환경공학', '교과', 1, '다', 2.7, 60.3, '없음', '농어촌 6년'],
    ['geumjeong', '치의예과', '교과', 2, '가', 1.0, 97, '평균치', '농어촌 6년', '충실도'],
    ['chungjang', '식품영양', '종합', 1, '다', 3.2, 39, '없음'],
    ['pangyo', 'AI융합', '교과', 1, '가', 1.7, 83.8, '국수'],
    ['gyeryong', '초등교육', '종합', 0, '나', 2.0, 77.7, '둘칠'],
    ['pyeongchon', '심리학', '교과', 0, '가', 2.4, 65.6, '둘칠'],
    ['bulam', '실용음악', '실기', 3, '다', 3.0, 62.1, '없음'],
    ['duryu', '심리학', '종합', 0, '가', 2.4, 69, '없음'],
    ['geumjeong', '국어국문', '교과', 0, '나', 1.8, 79.5, '둘칠'],
    ['bulam', '경영학', '교과', 0, '다', 1.3, 85.6, '교과'],
    ['pyeongchon', '소프트웨어', '종합', 1, '나', 2.7, 68, '없음'],
    ['nakdong', '컴퓨터공학', '교과', 1, '나', 1.7, 81, '둘칠'],
    ['pangyo', '기계공학', '종합', 1, '다', 1.8, 84.2, '없음'],
    ['dalseong', '간호학', '종합', 2, '가', 1.7, 70, '없음'],
    ['bulam', '간호학', '종합', 2, '다', 1.7, 87.3, '없음'],
    ['geumjeong', '간호학', '교과', 2, '다', 1.4, 81.5, '둘칠'],
    ['deoksu', '간호학', '교과', 2, '나', 1.2, 91.6, '교과'],
    ['nakdong', '체육교육', '실기', 3, '나', 1.8, 70.2, '없음'],
    ['hyehwa', '실용음악', '실기', 3, '가', 2.7, 75, '없음'],
    ['cheonggye', '시각디자인', '실기', 3, '나', 1.8, 79.7, '없음'],
    // 실기 전형은 아이가 배우는 갈래에서만 고른다. 갈래마다 낮은 데부터 높은 데까지 네댓 곳은 있어야 한다.
    ['pyeongchon', '시각디자인', '실기', 3, '나', 2.6, 59.5, '없음'],
    ['dalseong', '시각디자인', '실기', 3, '가', 3.0, 43, '없음'],
    ['tancheon', '실용음악', '실기', 3, '나', 3.4, 59.5, '없음'],
    ['yuseong', '실용음악', '실기', 3, '다', 3.7, 43, '없음'],
    ['cheonggye', '체육교육', '실기', 3, '가', 1.7, 83.1, '없음'],
    ['moran', '체육교육', '실기', 3, '다', 1.6, 70, '없음'],
    ['chungjang', '체육교육', '실기', 3, '가', 3.4, 45.5, '없음'],
    // 서울 중위권. 3.0까지는 서울에 최상위와 상위 대학만 있어서, 2~3등급 아이가 서울에서 쓸 데가 거의 없었다.
    // 저장이 번호를 기억하므로 새 줄은 맨 끝에만 붙인다.
    ['bukak', '경영학', '종합', 0, '가', 1.9, 84.7, '없음'],
    ['bukak', '컴퓨터공학', '교과', 1, '나', 1.4, 85.2, '둘칠'],
    ['bukak', '언론영상', '논술', 0, '다', 2.9, 82.5, '없음'],
    ['yongma', '소프트웨어', '종합', 1, '가', 2.2, 82.6, '없음'],
    ['yongma', '경제학', '교과', 0, '나', 1.7, 83.6, '둘칠', '', '', true],
    ['yongma', '간호학', '종합', 2, '나', 1.7, 86, '없음'],
    ['nodeul', '간호학', '교과', 2, '가', 1.4, 82.7, '둘칠'],
    ['nodeul', '심리학', '종합', 0, '나', 2.0, 80.8, '없음'],
    ['nodeul', '기계공학', '교과', 1, '다', 1.6, 82.5, '없음'],
    ['surak', '사회복지', '종합', 0, '가', 2.3, 73.1, '없음'],
    ['surak', '환경공학', '교과', 1, '나', 2.0, 76.7, '없음'],
    ['surak', '국어국문', '교과', 0, '다', 2.0, 73.6, '없음'],
    ['surak', '체육교육', '실기', 3, '다', 2.9, 57.1, '없음'],
    ['surak', '시각디자인', '실기', 3, '가', 2.7, 62.1, '없음'],
  ].map(([key, major, kind, field, group, grade, pct, min, special = '', way = '', pick = false], id) => {
    const [school, tier, area, national] = campus[key],
      regular = way || (kind === '실기' ? '실기' : '수능'),
      // 실기와 논술은 내신이 아니라 그날 넘어야 하는 점수로 뽑는다.
      bar = dayLines[id] ?? fileLine(grade, kind),
      test = testLine(pct)
    return {
      special,
      id,
      school,
      major,
      kind,
      field,
      group,
      grade,
      pct,
      // 겨룰 때 쓰는 자리. 화면에는 언제나 등급과 백분위로 보인다(lineWords).
      bar,
      cut: round(regular === '실기' ? test * 0.6 + bar * 0.4 : test),
      min,
      recommended: pick,
      regular,
      area,
      tier,
      national: !!national,
      // 2027학년도에 입학하는 아이부터 지방 국립대 등록금은 나라가 내 준다. 의대, 치대, 한의대, 약대만 빠진다.
      free: !!national && !major.includes('의예') && major !== '약학과',
      title: school + ' ' + major,
    }
  })
})()
// 예체능 아이가 배우는 갈래. 흐르는 줄(feed.js)도 같은 수로 갈린다: 0 미술, 1 음악, 2 체육
const artKind = { 시각디자인: 0, 콘텐츠제작: 0, 실용음악: 1, 체육교육: 2 }
const artOf = (s) => s.seed % 3
// 권할 만한 곳인가. 실기를 배운 적이 없는 아이나 갈래가 다른 아이에게는 실기 전형을 꺼내지 않는다.
const drilled = (s, c) => mainTrack(s) === 3 && artKind[c.major] === artOf(s)
const suits = (s, c) =>
  c.kind !== '실기' ||
  drilled(s, c) ||
  s.goal?.id === c.id ||
  !!s.conversations?.some((v) => v.id === c.id && v.year === year(s))
// 이름만 봐서는 어느 정도 학교인지 알 수 없어서 옆에 붙이는 말
// 지방 대학은 ‘지방 사립’만으로는 어디인지 모른다. 도시 이름을 앞에 붙인다
const collegeCities = { 4: '대구', 5: '경남', 6: '부산', 9: '대전', 10: '광주' }
const collegeTag = (c) => {
  const tier = collegeTiers[c?.tier] || '',
    city = collegeCities[c?.area]
  return (city ? tier.replace(/^(지방|국립) /, city + ' ') : tier) + (c?.free ? ', 등록금 0원' : '')
}
// 면접이 없는 종합전형도 있다. 그런 곳은 시험 날짜가 겹칠 일이 없다.
function hasInterview(c) {
  return c.kind === '종합' && ![12, 15, 23, 31].includes(c.id)
}
// 전문대는 원서 여섯 장에 들어가지 않는다. 아이 관심과 실력에 맞는 학과 셋을 집에서 다닐 수 있는 학교로 고른다.
// 돌려주는 줄은 colleges 의 한 줄처럼 collegeTag, offerCosts, workAfterSchool 에 그대로 넣을 수 있다.
const juniorPlaces = (() => {
  // 지역마다 보건, 기술, 문화 학교가 하나씩. 남해는 읍내에 한 곳뿐이다.
  const campus = {
    수도권: ['관악보건대', '도봉과학대', '북악문화대'],
    '대구 경북권': ['와룡보건대', '팔공과학대', '신천문화대'],
    '부산 울산 경남권': ['장산보건대', '황령과학대', '광안문화대'],
    충청권: ['보문보건대', '갑천과학대', '유등문화대'],
    호남권: ['금당보건대', '풍암과학대', '사직문화대'],
    남해: ['망운대', '망운대', '망운대'],
  }
  // 한 학기 등록금(만 원). 2026년 전문대 평균에서 인문사회, 공학, 자연, 예체능 차례다.
  const fees = [296, 339, 336, 361]
  // 학과, 진로, 연한, 학교(0 보건 1 기술 2 문화), 등록금 계열, 들어가려면 필요한 실력
  const list = {
    'jr-kids': ['유아교육과', 0, 3, 2, 0, 64],
    'jr-care': ['사회복지과', 0, 2, 0, 0, 52],
    'jr-hotel': ['호텔관광과', 0, 2, 2, 0, 54],
    'jr-tax': ['세무회계과', 0, 2, 1, 0, 58],
    'jr-power': ['전기과', 1, 2, 1, 1, 58],
    'jr-car': ['자동차과', 1, 2, 1, 1, 52],
    'jr-plane': ['항공정비과', 1, 3, 1, 1, 64],
    'jr-code': ['소프트웨어과', 1, 3, 1, 1, 60],
    'jr-nurse': ['간호학과', 2, 4, 0, 2, 74],
    'jr-physio': ['물리치료과', 2, 3, 0, 2, 72],
    'jr-teeth': ['치위생과', 2, 3, 0, 2, 66],
    'jr-blood': ['임상병리과', 2, 3, 0, 2, 68],
    'jr-pet': ['반려동물보건과', 2, 2, 0, 2, 54],
    'jr-cook': ['호텔조리과', 3, 2, 2, 2, 52],
    'jr-film': ['영상과', 3, 2, 2, 3, 60],
    'jr-gym': ['생활체육과', 3, 2, 2, 3, 54],
    'jr-room': ['실내디자인과', 3, 2, 2, 3, 58],
    'jr-draw': ['디지털디자인과', 3, 2, 2, 3, 56],
    'jr-music': ['실용음악과', 3, 2, 2, 3, 57],
  }
  // 예체능 아이에게는 배우던 갈래의 학과부터 보인다(0 미술 1 음악 2 체육).
  const kin = { 'jr-film': 0, 'jr-room': 0, 'jr-draw': 0, 'jr-music': 1, 'jr-gym': 2 }
  // 나와서 하는 일
  const jobs = {
    'jr-kids': '유치원과 어린이집 선생님이 돼요. 3일이면 스무 명의 이름과 못 먹는 반찬을 다 외워요.',
    'jr-care': '혼자 사는 어르신이나 형편이 어려운 집을 찾아가요. 받을 수 있는 지원을 알아봐 줘요.',
    'jr-hotel': '호텔과 여행사, 공항에서 손님을 맞아요. 외국어를 매일 써요.',
    'jr-tax': '회사와 동네 가게의 장부를 맡아요. 세금 낼 날을 사장님보다 먼저 챙겨요.',
    'jr-power': '아파트와 공장, 지하철의 전기를 맡아요. 정전이 되면 모두 이 사람을 기다려요.',
    'jr-car': '소리만 듣고도 차 어디가 고장 났는지 찾아내요. 요즘은 전기차 배터리도 고쳐요.',
    'jr-plane': '비행기가 뜨기 전에 구석구석 살펴요. 정비사가 괜찮다고 해야 비행기가 떠요.',
    'jr-code': '병원 예약이나 버스 시간처럼 사람들이 매일 보는 앱을 만들고 고쳐요.',
    'jr-nurse': '병원에서 아픈 사람 곁을 밤낮으로 지켜요. 국가시험을 보고 면허를 따요. 이 과만 4년을 다녀요.',
    'jr-physio': '수술한 무릎과 다친 어깨가 다시 움직이게 도와요. 국가시험을 보고 면허를 따요.',
    'jr-teeth': '치과에서 이를 깨끗하게 해 주고 관리하는 법을 알려 줘요. 국가시험을 보고 면허를 따요.',
    'jr-blood': '병원 검사실에서 피 몇 방울로 병을 찾아내요. 의사가 그 결과를 보고 치료를 정해요.',
    'jr-pet': '동물병원에서 아픈 강아지와 고양이를 돌봐요. 옆에서 더 떨고 있는 주인도 달래 줘요.',
    'jr-cook': '호텔과 식당 주방에서 일해요. 몇 년 배워서 자기 가게를 여는 사람도 많아요.',
    'jr-film': '찍고 자르고 소리를 입혀서 방송과 광고를 만들어요. 학교에서 만든 작품을 들고 취직해요.',
    'jr-gym': '수영장과 체육관에서 사람들을 가르쳐요. 일곱 살도 일흔 살도 배우러 와요.',
    'jr-room': '집과 가게 안을 어떻게 꾸밀지 그려요. 그린 대로 지어지는 것까지 지켜봐요.',
    'jr-draw': '앱 화면, 포장지, 가게 간판을 그려요. 첫 학기부터 컴퓨터로 그리는 법을 배워요.',
    'jr-music': '노래와 연주, 녹음하는 법을 배워요. 한 학기에 한 번은 무대에 서요.',
  }
  return (s) => {
    const zone = s.area === 5 ? '남해' : regions[s.area],
      // 전문대 등록금도 수도권이 조금 비싸다.
      price = zone === '수도권' ? 1.06 : 0.95
    const first = mainTrack(s),
      second = [0, 1, 2, 3].filter((k) => k !== first).sort((a, b) => s.interests[b] - s.interests[a])[0]
    const record = averageRecords(s)
    const spareOf = (row) => record * 0.6 + mean(patterns[row[1]].map((k) => s[skills[k]])) * 0.4 - row[5]
    // 실력보다 한참 어려운 곳은 권하지 않고, 갈 수 있는 곳 가운데서는 어려운 쪽을 먼저 본다.
    const fit = ([key, row]) => {
      const spare = spareOf(row)
      return (
        (spare < 0 ? spare * 1.5 : -spare * 0.2) +
        roll(s, '전문대' + key, 0) * 5 +
        (first === 3 && kin[key] != null ? (kin[key] === artOf(s) ? 6 : -6) : 0)
      )
    }
    const best = (field, n) =>
      Object.entries(list)
        // 졸업한 뒤의 이야기가 있는 학과만 권한다(careers.js).
        .filter(
          ([, row]) => row[1] === field && (typeof workingLives === 'undefined' || workingLives[row[0]]),
        )
        .sort((a, b) => fit(b) - fit(a))
        .slice(0, n)
    return [...best(first, 2), ...best(second, 1)].map(([key, row]) => {
      const [major, field, years, kind, cost] = row,
        school = campus[zone][kind]
      return {
        key,
        school,
        major,
        title: school + ' ' + major,
        field,
        fee: Math.round(fees[cost] * price),
        years,
        line: jobs[key],
        spare: round(spareOf(row)),
        tier: collegeTiers.indexOf('전문대'),
        area: s.area,
      }
    })
  }
})()
// 전문대 수시. 여섯 장에 들어가지 않는 봉투 하나다. 9월에 내고 12월에 결과가 나온다.
// 4년제 수시와 똑같이, 붙으면 등록하지 않아도 그해 정시는 쓸 수 없다.
const juniorBid = (s) => (s.juniorBid?.year === year(s) ? s.juniorBid : null)
const juniorWon = (s) => juniorBid(s)?.state === 'win'
// 봄에 갈 학교가 있는 집인가. 4년제에 자리를 잡았거나 전문대에 붙었거나.
const landed = (s) => s.registered != null || juniorWon(s)
// 담임 선생님이 전문대 봉투를 따로 꺼내는 집. 마음 놓고 넣을 4년제가 하나도 없을 때다.
const juniorTime = (s) =>
  !juniorBid(s) &&
  s.credits >= 128 &&
  (averageRecords(s) < 63 ||
    !colleges.some((c) => suits(s, c) && !canApply(s, c.id, []) && fitAt(s, c).level === 3))
function sendJunior(s, place) {
  s.juniorBid = { year: year(s), turn: s.turn, place: { ...place, sent: '9월' }, state: '' }
}
function openJunior(s) {
  const bid = juniorBid(s)
  if (!bid || bid.state) return bid
  // 학과마다 뽑는 수가 적어 조금은 흔들린다. 담임이 고른 곳이라 열에 아홉은 붙는다.
  bid.state = bid.place.spare + 7 + (roll(s, '전문대 발표' + bid.place.key) - 0.5) * 12 >= 0 ? 'win' : 'fail'
  return bid
}
// 붙으려면 수능에서 이만큼은 받아야 한다는 조건(최저). 화면 글은 admissions.js 의 floorRule 에 있다.
// total 은 더한 등급, max 는 넘으면 안 되는 수, side 는 영어와 한국사에 따로 붙은 조건을 맞췄는가다.
function floorSum(c, exam) {
  const [a, b, e, f, g, h] = exam.scores.map((t) => t.grade),
    top = Math.min(f, g)
  if (['평균의', '수학약', '평균치'].includes(c.min)) {
    const inquiry = c.min === '수학약' ? top : (f + g) / 2
    return {
      total: b + sum([a, e, inquiry].sort((x, y) => x - y).slice(0, 2)),
      max: c.min === '평균치' ? 5 : 4,
      side: Number.isFinite(h),
    }
  }
  const best = [a, b, e, top].sort((m, n) => m - n)
  if (c.min === '의약') return { total: sum(best.slice(0, 3)), max: 4, side: h <= 5 }
  if (c.min === '교과' || c.min === '둘칠') return { total: best[0] + best[1], max: c.min === '교과' ? 5 : 7, side: h <= 5 }
  return { total: a + b + top, max: c.min === '약술' ? 5 : 6, side: e <= 3 && h <= 4 }
}
function gate(c, exam) {
  if (c.min === '없음') return true
  if (!exam) return null
  const { total, max, side } = floorSum(c, exam)
  return total <= max && side
}
// 지난 모의고사로 보면 최저에서 몇 등급이 남나. 최저가 없거나 아직 본 시험이 없으면 null, 모자라면 음수다.
function floorRoom(c, exam) {
  if (c.min === '없음' || !exam) return null
  const { total, max, side } = floorSum(c, exam)
  return side ? max - total : Math.min(-1, max - total)
}
// 그만큼 남은 아이가 수능 날 정말 최저를 맞추는 비율. 255집을 수능까지 돌려 센 값이다.
const floorOdds = (room) => (room == null ? 1 : room >= 2 ? 0.96 : room >= 1 ? 0.85 : room >= 0 ? 0.63 : room >= -1 ? 0.37 : room >= -2 ? 0.17 : 0.02)
// 최저를 딱 맞춘 곳은 한 과목만 미끄러져도 떨어진다. 그런 곳을 안정이라고 부르지 않는다.
const floorCap = (room) => (room == null || room >= 1 ? 3 : room >= 0 ? 2 : room >= -1 ? 1 : 0)
function canApply(s, id, prior = s.picks) {
  const c = colleges[id]
  if (!c) return '없는 학과예요'
  if (prior.includes(id)) return '이미 골랐어요'
  if (c.special && eligibility(s, c)) return eligibility(s, c)
  // 나온 고등학교 때문에 못 쓰는 원서(highs.js)
  if (s.school && highBars(s, c)) return highBars(s, c)
  if (prior.length >= 6) return '원서 여섯 장을 다 썼어요'
  // 고3 봄과 여름의 큰일 때문에 못 쓰는 원서(senior.js)
  if (typeof seniorYear !== 'undefined') {
    if (prior.length >= seniorYear.letters(s)) return '원서는 네 장만 쓰기로 했어요'
    if (seniorYear.bars(s, c)) return seniorYear.bars(s, c)
  }
  if (c.recommended && year(s) === 10) return '고3만 쓸 수 있어요'
  if (c.recommended && !s.recommendations.includes(c.school)) return '학교 추천을 받아야 쓸 수 있어요'
  if (prior.some((i) => colleges[i].school === c.school && colleges[i].kind === c.kind))
    return '이 대학에는 같은 방식으로 한 장만 쓸 수 있어요'
  return ''
}
// 실기를 갈고닦은 달. 학원에서 배운 저녁과 취미로 한 저녁을 같이 센다.
function drillMonths(s) {
  const mine = artOf(s) === 2 ? 'hobby:3' : 'hobby:5'
  return s.history.filter((h) =>
    h.board?.some((k) => k === mine || /^(academy|tutor|live|study|self):5$/.test(k)),
  ).length
}
// 원서를 내는 9월부터 논술을 보는 11월까지 두 달 더 써 보며 오르는 몫. 3.1 까지는 길 찾기 놀이가 0~2점을 줬다. 그 평균이다.
const essayGain = 1.6
function earlyScore(s, c) {
  const profile = roadmap(s),
    t = patterns[c.field],
    fit = s.subjects.some((i) => menus[i].field === c.field) ? 2 : 0
  const record = year(s) === 10 ? s.transcript : null
  // 특목고와 자사고는 등급이 밀리는 대신 거기서 배운 것을 서류와 실기에서 쳐 준다(highs.js 의 doc 과 stage).
  const taught = s.school ? highDoc(s, c) : 0
  // 영재학교와 과학고는 의대와 약대에 가겠다는 아이를 돕지 않는다. 졸업하면서 바로 쓰는 원서는 교과와 논술에서도 서류와 같은 만큼 깎인다.
  const cold =
    s.school && year(s) < 10 && wentTo(s) === 'sci' && doctorish(c) && ['교과', '논술'].includes(c.kind) ? highs.sci.doc[2] : 0
  const field =
    record && ['종합', '교과'].includes(c.kind) ? record.fields[c.field] : mean(t.map((k) => s[skills[k]]))
  // 교과전형은 성적표에 찍힌 등급으로 뽑는다. 등급이 같으면 점수로 갈린다.
  if (c.kind === '교과') {
    const grade = gradeSent(s)
    // 전 과목 1등급끼리는 등급으로 못 가린다. 그때는 점수만 본다.
    return placed((grade < 1.005 ? Math.max(recordOf(1), profile.내신) : recordOf(grade) * 0.85 + profile.내신 * 0.15) + cold, 73)
  }
  if (c.kind === '실기')
    return placed(
      s.표현 * 0.5 +
        profile.내신 * 0.32 +
        s.성실 * 0.18 +
        Math.min(9, drillMonths(s) * 0.3) +
        taught -
        // 학원에서 몇 해씩 준비한 아이들 사이에서 처음 해 보는 실기는 티가 난다.
        (drilled(s, c) ? 0 : Math.min(14, (100 - s.표현) * 0.6)),
      84,
    )
  if (c.kind === '논술')
    return placed(s.국어 * 0.35 + s.표현 * 0.28 + field * 0.37 + cold + (s.sat ? essayGain : 0), 70)
  return placed(profile.학종 * 0.8 + field * 0.2 + fit + taught + (hasInterview(c) ? s.flags.interview || 0 : 0) + (typeof seniorYear === 'undefined' ? 0 : seniorYear.bonus(s, c)), 76)
}
const subjectWeights = [
  [0.38, 0.23, 0.24, 0.15],
  [0.22, 0.39, 0.17, 0.22],
  [0.23, 0.34, 0.15, 0.28],
  [0.38, 0.18, 0.25, 0.19],
]
// 정시에서 무엇을 보는지. 단계형은 수능으로 먼저 추린 아이만 면접을 본다.
function regularType(c) {
  return c.regular
}
function regularParts(s, c, exam = s.sat) {
  const [a, b, e, f, g, h] = exam.scores,
    weights = subjectWeights[c.field]
  // 수학과 탐구는 등급을 가르는 점수가 다르다(rivals). 성적표에 찍힌 등급과 정시 자리가 어긋나지 않게 맞춘다.
  const test = ranked(
    sum([a, b, f, g].map((t, i) => Math.min(100, t.point - rivals[[0, 1, 3, 4][i]]) * weights[i])) -
      Math.max(0, e.grade - 1) * 1.35 -
      Math.max(0, h.grade - 4),
  )
  const doc = s.transcript || completedSchool(s)
  const file = placed(
    doc.학종 * 0.72 +
      doc.fields[c.field] * 0.28 +
      (s.subjects.some((i) => menus[i].field === c.field) ? 2 : 0),
    74,
  )
  const type = regularType(c)
  const threshold = type === '단계형' ? round(c.cut - 5 + roll(s, '정시1단계' + c.id, year(s)) * 2) : null
  return {
    test,
    file,
    practical: earlyScore(s, c),
    type,
    threshold,
    invited: type === '단계형' && test >= threshold,
  }
}
function mixRegular(parts, interview) {
  const { test, file, practical, type } = parts
  if (type === '충실도') return round(test * 0.8 + file * 0.2)
  if (type === '서류') return round(test * 0.9 + file * 0.1)
  if (type === '단계형') return round(test * 0.85 + file * 0.1 + (interview ?? 80) * 0.05)
  if (type === '실기') return round(test * 0.6 + practical * 0.4)
  return test
}
function regularScore(s, c, exam = s.sat) {
  return mixRegular(regularParts(s, c, exam), s.flags.winterInterview)
}
function freezeRegular(s) {
  const results = {}
  for (const id of s.regular) results[id] = regularParts(s, colleges[id])
  return results
}
// 해마다 붙는 점수가 얼마나 흔들리나. 학교 성적으로만 뽑는 교과전형은 작년과 비슷하고, 서류와 면접, 실기, 논술은 까 봐야 안다.
// 실기는 학교마다 하루씩, 같은 아이도 어제와 오늘이 다르다.
// 어디가의 2025, 2026학년도 결과를 견주면 교과는 0.1~0.2등급, 정시는 백분위 75~93에서 3~6쯤 움직인다. 의대를 다투는 맨 위는 그 절반이다.
const swayOf = (c, regular) => (regular ? 3.4 : { 교과: 6, 종합: 15, 논술: 18, 실기: 18 }[c.kind])
const steady = (c) => (c?.pct >= 95 ? 0.6 : 1)
// 올해 지원자가 많은지. 여섯 장의 합격선이 함께 오르내린다. 눈에 띄게 많거나 적은 해에만 9월 뉴스에 나온다.
const tideWidth = 11
const tideOf = (s) => round((roll(s, '올해 수시', year(s) * 12) - 0.5) * tideWidth)
const tideNews = (s) => (tideOf(s) > tideWidth * 0.3 ? 1 : tideOf(s) < -tideWidth * 0.3 ? -1 : 0)
// 작년에 지원자가 적었던 학과. 그 숫자를 보고 올해 사람이 몰리기 쉽다.
const quietAt = (s, c) => roll(s, '작년에 빈 곳' + c.id, year(s) * 12) < 0.2
const rushOdds = (quiet) => (quiet ? 0.42 : 0.08)
// 등급으로만 뽑는 교과는 몰려도 덜 튄다.
const rushSize = (c) => (c.kind === '교과' ? 0.65 : 0.85)
// 학교마다 따로 튀는 해. 수시는 갑자기 몰리면 합격선이 0.3~0.5등급 오르고, 드물게 비면 0.2~0.3등급 내린다.
// 정시는 수능 점수로 한 줄을 세우는 자리라 덜 튄다. 열에 한 곳이 백분위로 3~5쯤 오르고, 그만큼 내려가는 곳도 드물게 있다.
function rushAt(s, c, regular = false) {
  if (regular) {
    const by = round((2.4 + roll(s, '정시 쏠린 만큼' + c.id, year(s) * 12) * 1.7) * steady(c)),
      at = roll(s, '정시 쏠림' + c.id, year(s) * 12)
    return at < 0.1 ? by : at > 0.94 ? -by : 0
  }
  const r = roll(s, '쏠림' + c.id, year(s) * 12),
    more = roll(s, '쏠린 만큼' + c.id, year(s) * 12)
  return r < rushOdds(quietAt(s, c)) ? round(rushSize(c) * (7 + more * 5)) : r > 0.95 ? -round(rushSize(c) * (4 + more * 4)) : 0
}
// 면접장에서 말이 막히는 일. 식탁에서 연습한 아이, 말하기가 되는 아이는 덜 막힌다.
function talkSlip(s, c) {
  if (!hasInterview(c)) return 0
  const odds = limit(
    0.42 - (typeof gifts === 'undefined' ? 0 : gifts.talk(s)) - (s.flags.interview || 0) * 0.1 - (s.표현 - 50) * 0.004 - (s.집중 - 50) * 0.003 + (s.스트레스 - 45) * 0.004,
    0,
    0.5,
  )
  return roll(s, '면접장' + c.id, year(s) * 12) < odds ? round(6 + roll(s, '막힌 만큼' + c.id, year(s) * 12) * 5) : 0
}
// 예비 번호를 주는 폭과 전화가 오는 비율. 교과는 여러 곳에 겹쳐 붙은 아이가 많아 번호가 크게 빠지고, 논술은 거의 안 빠진다.
const waitRoom = { 교과: [4.5, 0.92], 종합: [3, 0.8], 논술: [1.5, 0.35], 실기: [2, 0.6] }
// 작년 합격선과의 차이가 delta 점일 때 정말 붙는 비율(전화로 붙는 것까지). 수능 최저는 floorOdds 로 따로 곱한다.
// tide 를 주면 그런 해라고 치고, 안 주면 어떤 해일지 모르고 낸다고 친다.
function earlyOdds(c, delta, tide = null, quiet = false) {
  const w = swayOf(c, false) / 2,
    ease = waitRoom[c.kind][0] * waitRoom[c.kind][1] * 0.72 + { 교과: 0, 종합: 0.8, 논술: 0.8, 실기: 1.5 }[c.kind],
    pass = (k) => limit((delta + ease - k + w) / (2 * w), 0, 1),
    q = rushOdds(quiet),
    one = (k) => q * pass(k + 9.5 * rushSize(c)) + 0.05 * pass(k - 6 * rushSize(c)) + (0.95 - q) * pass(k),
    slip = hasInterview(c) ? 0.24 : 0,
    all = (k) => (slip ? slip * one(k + 8.5) : 0) + (1 - slip) * one(k)
  return tide != null ? all(tide) : mean([-3, -2, -1, 0, 1, 2, 3].map((n) => all((n * tideWidth) / 7)))
}
// 정시 세 장도 같은 식으로 어림한다. 가·나·다군 모두 수능 점수로 견주므로 전형은 따지지 않는다.
const winterWidth = 4
function winterOdds(delta, tide = null, c = null) {
  const w = (swayOf(null, true) * steady(c)) / 2,
    pass = (k) => limit((delta + 1.7 - k + w) / (2 * w), 0, 1),
    jump = 3.25 * steady(c),
    all = (k) => 0.1 * pass(k + jump) + 0.06 * pass(k - jump) + 0.84 * pass(k)
  return tide != null ? all(tide * steady(c)) : mean([-3, -2, -1, 0, 1, 2, 3].map((n) => all((n * winterWidth * steady(c)) / 7)))
}
// 학교장 추천은 내신 평균이 이 등급 안에 드는 아이에게 준다. 추천으로 뽑는 곳은 의예과(1.0등급), 경영학(1.1등급), 경제학(1.7등급) 셋이다.
const recommendGrade = 2
const canBeRecommended = (s) => gradeNow(s) <= recommendGrade + 0.001
// ── 화면에 적는 말 ──
// 겨루는 자리(bar, cut)를 사람이 아는 숫자로 바꾼다. 수시는 내신 등급, 정시는 국어·수학·탐구 백분위다.
// 작년 합격선에서는 c.grade, c.pct 와 꼭 같고, 거기서 멀어진 만큼만 옮긴다. 그래서 적힌 숫자와 붙고 떨어진 결과가 어긋나지 않는다.
const gradeText = (g) => (Math.round(g * 10) / 10).toFixed(1) + '등급',
  pctText = (p) => (p >= 99 ? '백분위 99 이상' : '백분위 ' + Math.round(p))
const handsOn = (c) => ['실기', '논술'].includes(c.kind)
const scoreAsPct = (c, value) => limit(pctOf(pointOf(c.pct) + (value - c.cut) / 0.9)),
  // recordOf 는 93점에서 멈춰서 1.0등급이 1.07로 돌아온다. 그만큼을 빼야 작년과 같은 선이 작년과 같은 글로 적힌다.
  // 종합은 사람이 서류를 읽고 뽑는다. 붙는 자리가 흔들린 만큼의 절반은 등급이 아니라 활동 기록 때문이라, 등급으로는 절반만 옮긴다.
  scoreAsGrade = (c, value) => limit(gradeOf(recordOf(c.grade) + (value - c.bar) / (c.kind === '종합' ? 3.4 : 1.7)) + c.grade - gradeOf(recordOf(c.grade)), 1, 5)
// value 가 없으면 작년 합격선이다. 실기와 논술은 내신으로 뽑지 않아서 언제나 작년에 붙은 아이들의 내신만 적는다.
const lineWords = (c, regular, value = null) =>
  regular ? pctText(value == null ? c.pct : scoreAsPct(c, value)) : gradeText(value == null || handsOn(c) ? c.grade : scoreAsGrade(c, value))
// 우리 아이. 교과와 종합은 성적표에 찍힌 그대로 적고, 정시는 그 대학이 과목을 섞는 대로 옮겨 적는다.
const ourWords = (s, c, regular, value = null) => (regular ? pctText(scoreAsPct(c, value ?? regularScore(s, c))) : gradeText(gradeSent(s)))
// 등급만으로는 다 말 못 하는 것. 종합은 활동 기록, 실기와 논술은 그날의 시험이 가른다.
function besideGrade(s, c, value = null) {
  if (c.kind === '실기') return '실기가 더 중요해요'
  if (c.kind === '논술') return '논술 시험이 더 중요해요'
  if (c.kind !== '종합') return ''
  const plain = placed(recordOf(gradeSent(s)), 74.7),
    more = (value ?? earlyScore(s, c)) - plain
  return more > 3 ? '활동 기록이 좋아요' : more < -3 ? '활동 기록이 모자라요' : '활동 기록은 보통이에요'
}
const fitNames = ['무리', '소신', '적정', '안정']
// 이름은 정말 붙는 만큼만 붙인다: 안정은 열에 여덟, 적정은 열에 넷, 소신은 열에 한둘, 무리는 거의 없다.
// 같은 3점이라도 많이 흔들리는 전형일수록 넉넉히 남아야 안정이다. 전형마다 갈리는 점수를 한 번만 찾아 둔다.
const fitOdds = [0.07, 0.26, 0.57]
const fitEdges = {}
const edgesOf = (c, regular = false) =>
  (fitEdges[regular ? '정시' + steady(c) : c.kind + hasInterview(c)] ??= fitOdds.map((p) => {
    let d = -30
    while ((regular ? winterOdds(d, null, c) : earlyOdds(c, d)) < p) d += 0.1
    return d
  }))
const fitLevel = (c, delta, regular) => edgesOf(c, regular).filter((d) => delta >= d).length
// 담임 선생님이 짚는 자리. 점수에 지난 모의고사로 본 수능 최저까지 따져 0 무리부터 3 안정까지 준다.
function fitAt(s, c, regular = false) {
  const delta = round((regular ? regularScore(s, c) : earlyScore(s, c)) - (regular ? c.cut : c.bar)),
    level = fitLevel(c, delta, regular)
  return { delta, level: regular ? level : Math.min(level, floorCap(floorRoom(c, s.mock.at(-1)))) }
}
// 소문으로 이름만 들은 곳은 그 칸의 한가운데쯤이라고 친다.
function deltaIn(c, level, regular = false) {
  const e = edgesOf(c, regular)
  return level > 2 ? e[2] + 3 : level ? (e[level - 1] + e[level]) / 2 : e[0] - 4
}
// 이렇게 섞어 내면 몇 곳쯤 붙고, 다 떨어지는 집이 얼마나 되나. 원서 쓰는 화면의 걱정 한 줄이 여기서 나온다.
// list 는 [학과, 점수 차이, 최저까지 남은 등급]. 올해가 어떤 해인지는 뉴스에 난 만큼만 안다.
function riskIn(s, list, regular = false) {
  const news = regular ? 0 : tideNews(s),
    years = (news ? [0.32, 0.36, 0.4, 0.44, 0.48].map((n) => n * news) : [-0.24, -0.12, 0, 0.12, 0.24]).map((n) => n * tideWidth)
  // 면접과 논술은 같은 날이라 한 곳만 갈 수 있다. 붙을 만한 쪽에 간다고 친다.
  const at = years.map((tide) => {
    const rows = list.map(([c, delta, room]) => [c, regular ? winterOdds(delta, tide, c) : earlyOdds(c, delta, tide, quietAt(s, c)) * floorOdds(room)]),
      best = (ok) => Math.max(0, ...rows.filter(([c]) => ok(c)).map(([, p]) => p)),
      both = regular ? 0 : Math.min(best(hasInterview), best((c) => c.kind === '논술'))
    const all = rows.map(([, p]) => p)
    if (both > 0) all[all.indexOf(both)] = 0
    return [all.reduce((left, p) => left * (1 - p), 1), sum(all)]
  })
  return { none: mean(at.map(([p]) => p)), many: mean(at.map(([, n]) => n)) }
}
// 올해 지원자가 많거나 적다는 뉴스가 났거나, 작년에 비어서 올해 몰리기 쉬운 곳은 작년 선으로 붙인 이름표가 안 맞는다.
// 그런 때만 올해 셈으로 다시 붙인 자리와 붙는 비율을 준다. 보통 해의 보통 학과면 null 이다.
function fitThisYear(s, c, delta, room) {
  if (!tideNews(s) && !quietAt(s, c)) return null
  const odds = riskIn(s, [[c, delta, room]]).many
  return { odds, level: Math.min(fitOdds.filter((p) => odds >= p).length, floorCap(room)) }
}
// 모의고사 성적으로 정시에 마음 놓고 갈 수 있는 가장 높은 자리. 수시에 하나라도 붙으면 정시를 못 쓰니, 이보다 낮은 데는 수시로 쓰지 않는다.
function winterFloor(s) {
  const exam = s.mock.at(-1)
  if (!exam) return 0
  const sure = colleges.filter((c) => !c.special && c.regular === '수능' && fitLevel(c, round(regularScore(s, c, exam) - c.cut), true) === 3)
  return Math.max(0, ...sure.map((c) => c.cut))
}
// 붙으면 아까운 원서인가
const wasteful = (s, c, floor = winterFloor(s)) => c.cut < floor - 2
// 담임 선생님께 맡긴 원서. 아이가 말한 곳은 빼지 않고, 안정 하나, 적정 둘셋, 소신 둘셋으로 채운다. 안정도 남는 점수가 가장 적은 데로 고른다.
function teacherPicks(s, have = [], wish = null) {
  const list = [...have],
    open = (id) => !list.includes(id) && !canApply(s, id, list),
    floor = winterFloor(s),
    all = colleges.filter((c) => suits(s, c) && !wasteful(s, c, floor)).map((c) => ({ c, ...fitAt(s, c) })),
    mine = mainTrack(s)
  if (wish != null && open(wish)) list.push(wish)
  const rank = ({ c, delta, level }) =>
    // 예체능 아이가 다른 쪽을 쓴다면 기계나 간호보다 글과 사회 쪽이 먼저다.
    (c.field === mine ? 0 : mine === 3 && c.field ? 11 : 7) +
    // 같은 학과만 늘어서지 않게 한 번 나온 학과는 뒤로 미룬다.
    list.filter((id) => colleges[id].major === c.major).length * 3 +
    (c.recommended ? -9 : 0) +
    (offerCosts(s, c).local ? 0 : 2) +
    Math.max(0, delta - 14) * 0.3 -
    c.cut * 0.16 +
    // 소신도 아무 데나 지르지 않는다. 모자란 점수가 적은 데부터 권한다.
    (level === 1 ? -delta * 0.8 : level === 3 ? delta * 0.5 : 0) +
    // 작년에 비었던 곳은 올해 몰릴 수 있어서 깔아 두는 한 장으로는 권하지 않는다.
    (level > 1 && quietAt(s, c) ? 7 : 0) +
    // 면접과 논술은 같은 날에 잡힐 수 있어서 한꺼번에 넣지 않는다.
    (c.kind === '논술' && list.some((id) => colleges[id].kind === '종합') ? 12 : 0)
  const count = (level) => list.filter((id) => all.find((r) => r.c.id === id)?.level === level).length
  const take = (level) => {
    const best = all.filter((r) => r.level === level && open(r.c.id)).sort((a, b) => rank(a) - rank(b))[0]
    if (best) list.push(best.c.id)
    return !!best
  }
  const room = () => list.length < 6
  // 해마다 같은 비율로 섞는다. 지원자가 많은 해에 안정을 하나 더 넣을지는 화면의 걱정 한 줄을 보고 집에서 정한다.
  for (const [level, most] of [[3, 1], [2, 2], [1, 3], [2, 6], [1, 6], [3, 6]])
    while (room() && count(level) < most && take(level));
  // 다 모자란 집이면 그나마 가까운 두 곳만 쓴다.
  while (list.length < 2) {
    const near = all.filter((r) => open(r.c.id)).sort((a, b) => b.delta - a.delta)[0]
    if (!near) break
    list.push(near.c.id)
  }
  return list
}
function evaluateOffers(s, regular = false) {
  const ids = regular ? s.regular : s.picks
  return ids.map((id) => {
    const c = colleges[id],
      saved = s.scoreFreeze?.[id]
    const bonus = hasInterview(c)
      ? s.flags.interview || 0
      : c.kind === '논술'
        ? essayGain
        : c.kind === '실기'
          ? s.flags.audition || 0
          : 0
    const frozen = regular ? s.winterFreeze?.[id] || regularParts(s, c) : null
    // 면접은 정말 보러 간 아이만 망친다. 명단이 나오기 전에 미리 셈해 볼 때는 보통만큼 봤다고 친다.
    const slip = !regular && s.flags.finalists?.includes(id) && s.flags.forgone !== id ? talkSlip(s, c) : 0
    const score = regular
        ? mixRegular(frozen, s.flags.winterInterview)
        : round((saved != null ? saved + bonus : earlyScore(s, c)) - slip),
      pass = regular || gate(c, s.sat)
    const uncertainty =
      (roll(s, '경쟁' + id + (regular ? '정' : '수')) - 0.5) * swayOf(c, regular) * (regular ? steady(c) : 1) +
      // 그해 지원자가 몰리면 여섯 장이 함께 밀린다. 다 붙는 해도 있고, 믿었던 데까지 떨어지는 해도 있다.
      (regular ? (roll(s, '올해 정시', year(s) * 12) - 0.5) * winterWidth * steady(c) : tideOf(s))
    const rush = rushAt(s, c, regular),
      cut = round((regular ? c.cut : c.bar) + uncertainty + rush)
    const stageMiss = regular
        ? frozen.type === '단계형' && !frozen.invited
        : hasInterview(c) && s.flags.finalists && !s.flags.finalists.includes(id),
      excluded = !!eligibility(s, c) || (!regular && c.recommended && !!canApply(s, id, [])),
      missed = !regular && s.flags.forgone === id,
      gap = round(score - cut),
      qualified = s.credits >= 160 && !excluded && !stageMiss,
      [room, called] = regular ? [3, 0.8] : waitRoom[c.kind],
      wait = pass && qualified && !missed && gap < 0 && gap >= -room
    const direct = pass && qualified && !missed && gap >= 0
    return {
      id,
      cut,
      score,
      result: excluded
        ? '지원 자격이 안 됐어요'
        : stageMiss
          ? regular
            ? '1단계 수능에서 떨어졌어요'
            : '1단계 서류에서 떨어졌어요'
          : missed
            ? '시험을 보러 가지 않았어요'
            : !qualified
              ? '졸업 학점이 모자랐어요'
              : !pass
                ? '수능 최저를 못 맞췄어요'
                : direct
                  ? '최초 합격'
                  : wait
                    ? '예비 ' + Math.ceil(-gap * 5) + '번'
                    : '불합격',
      win: direct,
      wait,
      call: wait && roll(s, '충원' + id + (regular ? '정' : '수')) < called + (gap / room) * (regular ? 0.66 : 0.5),
      // 왜 이렇게 됐는지 발표 화면에서 말해 줄 것. 몰린 만큼(빠진 만큼은 음수)과 면접에서 깎인 점수
      rush,
      slip,
    }
  })
}
function validRegular(s, ids) {
  return (
    s.offers.length === 0 &&
    ids.length <= 3 &&
    ids.every((id) => colleges[id] && !eligibility(s, colleges[id])) &&
    new Set(ids.map((i) => colleges[i].group)).size === ids.length
  )
}
function captureOffers(s, regular) {
  s.outcomes = evaluateOffers(s, regular)
  s.offers = s.outcomes.filter((r) => r.win).map((r) => r.id)
  s.pending = s.outcomes.filter((r) => r.call).map((r) => r.id)
  s.admission = regular ? '정시' : '수시'
}
// 첫 학기에 드는 돈(만 원). 멀면 기숙사 추첨이 먼저고, 떨어지면 방을 얻는다.
// deposit 은 나올 때 돌려받는 돈이라 total 에 넣지 않는다. 3월에 통장에 있어야 하는 돈은 need 다.
// either 는 추첨하기 전에 두 경우를 다 보여 줄 때 쓴다.
function offerCosts(s, c) {
  const near = nearby(s.area, c.area),
    // 분당이나 평촌에서 서울로는 광역버스로 다닌다.
    local = near || (regions[s.area] === '수도권' && regions[c.area] === '수도권')
  const medical = c.major.includes('의예') || c.major === '약학과'
  const fee = c.fee ?? (medical ? 516 : c.national ? 212 : c.field === 3 ? 417 : 410)
  const grant = [50, 180, 220][s.family.diff],
    merit = s.성실 >= 76 && s.자율 >= 56 ? 80 : 0,
    aid = c.free ? fee : Math.min(fee, grant + merit + (typeof seniorYear === 'undefined' ? 0 : seniorYear.aid(s)))
  // 서울은 열 명에 두세 명, 지방은 절반 넘게 기숙사에 들어간다.
  const dorm = !local && roll(s, '기숙사' + c.id, year(s)) < (regions[c.area] === '수도권' ? 0.3 : 0.6)
  // 영재학교와 과학고를 나와 바로 의대나 약대로 가면 돌려주는 교육비도 등록할 때 같이 나간다.
  const owes = highOwes(s, c)
  const either = { dorm: fee + 156 - aid + owes, room: fee + 71 * 6 - aid + owes }
  const travel = near ? 36 : local ? 60 : dorm ? 156 : 71 * 6,
    total = fee + travel - aid + owes,
    deposit = local || dorm ? 0 : 1000
  return {
    local,
    stay: local ? 'home' : dorm ? 'dorm' : 'room',
    free: c.free,
    fee,
    aid,
    travel,
    monthly: local ? travel / 4 : dorm ? 39 : 71,
    deposit,
    either: local ? null : either,
    owes,
    total,
    terms: 2 * (c.years || (medical ? 6 : 4)),
    need: total + deposit,
  }
}
function startRetake(s, mode) {
  s.winterFreeze = null
  s.flags.winterInterview = undefined
  s.lastExam = s.sat
  s.lastMock = s.mock
  s.mock = []
  s.lastOutcomes = s.outcomes
  s.turn = 120
  s.recommendations = []
  s.offers = []
  s.picks = []
  s.regular = []
  s.pending = []
  s.outcomes = []
  s.sat = null
  s.registered = null
  s.flags.forgone = undefined
  s.flags.skipExam = false
  s.flags.audition = 0
  s.juniorBid = null
  s.flags.finalists = null
  s.scoreFreeze = null
  s.flags.prayed = ''
  s.flags.submitted = false
  s.admission = ''
  s.repeatMode = mode
  s.repeatFee = repeatOptions[mode].fee
  s.flags.examBonus = 0
  s.flags.interview = 0
  s.flags.classUntil = -1
  s.flags.candidate = undefined
  // s.plan 은 엔진이 저녁 일곱 칸에서 달마다 다시 뽑아 준다.
  s.board = ['self:1', 'self:0', 'self:2', 'rest', 'self:1', 'rest', 'rest']
  s.dir = 'balance'
  s.week = 0
  // 졸업한 달에 쓰던 돈이 재수 첫 달 가계부에 섞이지 않게 한다.
  s.meter = null
  s.pledge = null
  s.행운 = Math.min(22, s.행운)
  // 고3 겨울에 고른 일의 뒷이야기는 재수하는 동안 벌어진다. 나머지 약속은 졸업과 함께 끝난다.
  s.due = s.due.filter((d) => d.id?.startsWith('e-')).map((d) => ({ ...d, turn: Math.max(120, d.turn) }))
  note(
    s,
    '두 번째 3월',
    tell(
      s,
      [
        '친구들이 입학식에 간 날 {아이}은/는 아홉 시에 책상에 앉았다. 말은 안 해도 마음이 안 좋았을 거다.',
        '{아이}이/가 독서실에 등록하고 왔다. 창가 자리는 비싸서 화장실 옆으로 했다고 한다.',
        '{아이}이/가 학원 첫날 도시락 두 개를 싸 갔다. 하나는 점심이고 하나는 저녁이다.',
        '기숙 학원 앞에 {아이} 짐을 내려 주고 왔다. 데려다줄 때는 괜찮았는데 집에 와서 방을 보니 눈물이 났다.',
      ][mode],
    ),
    ['desk', 'studyCafe', 'academy', 'bootcamp'][mode],
    true,
  )
}

// 값은 딱지로 따로 보인다. 여기에는 누가 무엇을 하고, 그래서 어떻게 되는지를 적는다.
const repeatOptions = [
  {
    title: '집에서 혼자',
    fee: 0,
    info: '아침에 깨우는 사람이 나예요. 아이 몸은 편한데 실력은 제일 더디게 늘어요.',
  },
  {
    title: '단과와 독서실',
    fee: 60,
    info: '약한 과목만 학원에서 듣고 나머지는 독서실에서 해요. 집에서 하는 것보다는 더 늘어요.',
  },
  {
    title: '재수종합반',
    fee: 200,
    info: '아침 8시부터 밤 10시까지 학원에 있어요. 실력이 많이 늘어요. 그만큼 몸이 힘들어요.',
  },
  {
    title: '기숙 학원',
    fee: 335,
    info:
      '학원에서 먹고 자요. 휴대폰은 맡기고, 집에는 한 달에 한 번 와요. ' +
      '실력은 제일 많이 늘지만 의욕이 떨어지고 스트레스가 쌓여요.',
  },
]
// 원서를 낸 날의 성적으로 고정한다. 그 뒤에는 수능과 면접 결과만 더한다.
function freezeApplication(s) {
  const card = {}
  for (const i of s.picks) card[i] = earlyScore(s, colleges[i])
  return card
}

function listFinalists(s) {
  return s.picks.filter((i) => {
    const c = colleges[i]
    if (!hasInterview(c) || eligibility(s, c)) return false
    const record = s.scoreFreeze?.[i] ?? earlyScore(s, c)
    // 뽑을 사람의 서너 배를 부른다. 조금 모자라는 아이도 면접까지는 가 본다.
    return record >= c.bar - 10 + roll(s, '서류' + i) * 3
  })
}
function eligibleForTest(s, i) {
  return (
    s.flags.forgone !== i &&
    (colleges[i].kind !== '종합' ||
      (hasInterview(colleges[i]) && (!s.flags.finalists || s.flags.finalists.includes(i))))
  )
}
function canJoinExtra(s) {
  return s.admission === '정시' && s.registered == null && s.credits >= 192
}
function lastVacancies(s) {
  return [14, 15, 18, 20, 21, 22, 23, 31, 34]
    .sort((a, b) => roll(s, '추가' + a) - roll(s, '추가' + b))
    .slice(0, 3)
}
function extraResults(s, i) {
  if (!canJoinExtra(s) || !lastVacancies(s).includes(i)) return null
  const course = colleges[i],
    score = regularScore(s, course),
    cut = round(course.cut + roll(s, '추가경쟁' + i) * 6 - 2)
  return { id: i, score, cut, result: score >= cut ? '합격' : '불합격', win: score >= cut }
}

// ── 시험 한 번, 성적표 한 장, 통지표 두 줄 ──
// 셋 다 멈추지 않고 화면 구석에 떴다 사라지는 종이라서, 같은 말이 한 판에 두 번 나오지 않게 고른다.
const { sitExam, gradeLines, middleReport, elementaryNote } = (() => {
  const five = skills.slice(0, 5)
  const letter = (score) => 'ABCDE'[[90, 80, 70, 60].findIndex((x) => score >= x)] || 'E'
  const worn = (s) => Math.max(0, s.피로 - 55) * 0.16 + Math.max(0, s.스트레스 - 55) * 0.12
  // 화면에는 평균을 정수로 적는다. 차이도 정수끼리 빼야 89점과 65점 사이가 23점이 되지 않는다.
  const whole = Math.round
  const shake = (s, key, width) => (roll(s, key) - 0.5) * width
  // 평균 언저리에서는 실력 차이가 점수로 크게 벌어지고, 100점에 가까울수록 한 문제가 어렵다.
  // 못 본 쪽은 덜 가파르다. 찍은 것도 몇 개는 맞는다.
  const curve = (avg, gap, slope) =>
    100 / (1 + (100 / avg - 1) * Math.exp(-gap * slope * (gap < 0 ? 0.72 : 1)))
  // 전교 평균. 과목마다 다르고, 이번 문제가 어려웠으면 우리 아이와 반 아이들이 같이 떨어진다.
  const schoolMean = (s, usual, key, k, width) => usual[k] + shake(s, '난도/' + key + k, width)
  // 견주는 보통 실력은 달마다 조금씩 오른다. 3월에 한꺼번에 올리면 새 학년 첫 시험마다 다들 떨어진다.
  function middleScore(s, k, key) {
    const avg = schoolMean(s, [74, 65, 69, 73, 70], key, k, 12)
    const gap =
      s[skills[k]] -
      normOf(s) +
      (s.성실 - 52) * 0.06 +
      (s.집중 - 52) * 0.05 -
      worn(s) * 0.5 +
      shake(s, '시험날/' + key, 3) +
      shake(s, '시험/' + key + k, 5)
    return [Math.round(limit(curve(avg, gap, 0.12), 9)), Math.round(avg)]
  }
  // 고등학교 등급은 학기말 성적표와 같은 셈이다. 이대로 가면 받을 것을 어림한 값이라 '쯤'을 붙인다.
  // 점수는 그 석차에서 거꾸로 낸다. 평균 57점인 학교에서 85점이 3등급이면 아무도 안 믿는다.
  // 고1 첫 시험은 학교마다 어렵게 낸다. 등급은 석차라 그대로고 점수만 다 같이 떨어진다.
  const highMean = (s, k, key) => schoolMean(s, [62, 52, 58, 62, 57], key, k, 10) - (s.turn === 85 ? 5 : 0)
  // 등급이 바뀌는 점수. 중학교는 90, 80, 70, 60점이고, 고등학교는 석차로 자르므로 전교 평균이 높으면 선도 높다.
  // 전날 밤에는 ‘2등급까지 3점’을 적고, 점수가 나온 날에는 넘었는지를 본다(examday.js).
  function gradeLines(s, k, key) {
    if (year(s) < 7 || s.school === highNames.gift) return [90, 80, 70, 60].map((at, i) => ({ name: 'ABCD'[i], at }))
    const avg = highMean(s, k, key)
    return [20, 68, 132, 180].map((rank, i) => ({
      name: i + 1 + '등급',
      at: Math.round(limit(curve(avg, Math.log((200.5 - rank) / (rank - 0.5)) / 1.7, 1.26), 7)),
    }))
  }
  function highScore(s, k, key) {
    const avg = highMean(s, k, key)
    // 다섯 과목이 같이 흔들리는 날이 있다. 잘 잔 날과 배 아픈 날이다.
    const day = shake(s, '시험날/' + key, 7) + shake(s, '시험/' + key + k, 9) - worn(s) * 0.5
    const raw = s[skills[k]] * 0.93 + 3 + s.성실 * 0.063 + day - jasaGap(s, k)
    const task = 50 + s.성실 * 0.27 + s.표현 * 0.21 + s.자율 * 0.145
    const rank = schoolRank(s, raw * 0.65 + Math.min(100, task) * 0.35, 0, k)
    const place = Math.log((200.5 - rank) / (rank - 0.5)) / 1.7
    return [Math.round(limit(curve(avg, place, 1.26), 7)), Math.round(avg), classBand(rank)]
  }
  // 조건에 맞는 말 가운데 아직 안 쓴 것을 고른다. 꼭 할 말이 있는 날(first)은 그 말이 먼저고,
  // 처음과 마지막 시험처럼 한 번뿐인 날(first: 2)은 그보다 더 먼저다.
  function sayOnce(s, box, key, list, x) {
    const used = (s.flags[box] ??= []),
      open = list
        .map((r, i) => ({ ...r, i }))
        .filter((r) => (!r.if || r.if(x, s)) && !(s.flags.separate >= s.turn && /[{]짝/.test(r.t)))
    const fresh = open.filter((r) => !used.includes(r.i)),
      pool = fresh.length ? fresh : open
    const most = Math.max(...pool.map((r) => +(r.first || 0)))
    const said = pool.filter((r) => +(r.first || 0) === most)
    const pick = pickOne(s, box + '/' + key, said)
    if (!used.includes(pick.i)) used.push(pick.i)
    return pick
  }
  const gone = (row) => Math.max(1, Math.round((100 - row.score) / 4))
  // 저녁 시간표에 그 과목이 있는가. 점수가 왜 움직였는지 부모가 짚을 수 있게 한다.
  // 새 계절이 막 시작한 달의 시험은 지난 계절에 한 공부로 본 것이다. 그래서 지난달 시간표로 센다.
  const studied = (s) => (month(s) % 3 === 0 && s.history?.at(-1)?.board) || s.board || []
  const taught = (s) => lessonsOf({ board: studied(s) })
  const evenings = (s, row, kinds) =>
    studied(s).filter((key) => {
      const [type, n] = key.split(':')
      return skills[n] === row.sub && kinds.includes(type)
    }).length
  const paidKinds = ['academy', 'tutor', 'live'],
    studyKinds = [...paidKinds, 'study', 'online', 'self']
  const steadyDay = (x) => x.diff != null && Math.abs(x.diff) < 3
  // 평균이 뚝 떨어진 날에 한 과목 자랑이 나오면 앞뒤가 안 맞는다. 그 반대도 마찬가지다.
  const notDown = (x) => x.diff > -3
  const examLines = [
    // 처음 보는 시험
    {
      first: 2,
      if: (x) => x.debut && x.mean >= x.avg + 6,
      t: '“{나}, 놀라지 마. 아니다, 좀 놀라도 돼.” 첫 시험에서 제일 잘 본 {최고} {최고점}점부터 보여 줬다.',
    },
    {
      first: 2,
      if: (x) => x.debut && x.mean >= x.avg - 8 && x.mean < x.avg + 6,
      t: '첫 시험이다. “중간이야. 위에도 많고 아래에도 많아.” 평균 {평균}점이라는데 이게 잘한 건지 나도 모르겠다.',
    },
    {
      first: 2,
      if: (x) => x.debut && x.mean < x.avg - 8,
      t: '첫 시험이다. {짝}이/가 “처음이니까 괜찮아” 했다. {아이}한테 한 말인지 나한테 한 말인지 모르겠다.',
    },
    // 고등학교 첫 시험
    {
      first: 2,
      if: (x) => x.opening && x.diff <= -6,
      t: '중학교 때 {지난}점이던 평균이 {평균}점이다. “다들 그렇대. 나만 그런 거 아니래.”',
    },
    {
      first: 2,
      if: (x) => x.opening && x.diff > -6,
      t: '“우리 반 애들 다 중학교 때 전교권이었대.” 그 사이에서 이만큼 한 것도 애썼다고 {아이}한테 말해 줬다.',
    },
    // 마지막 시험
    {
      first: 2,
      if: (x) => x.turn === 80,
      t: '{아이}이/가 중학교 시험지를 다 버린다기에 잘 본 걸로 한 장만 몰래 빼 놨다.',
    },
    {
      first: 2,
      if: (x) => x.turn === 112,
      t: '“내신 끝!” 고3 1학기 시험까지 끝났다. 중학교 때부터 몇 번을 봤는지 모르겠다. 이제 학교 시험이 없다니 나도 이상하다.',
    },
    // 저녁 시간표가 점수로 돌아온 날
    {
      first: true,
      if: (x, s) => notDown(x) && x.up.diff >= 7 && x.each >= 2 && evenings(s, x.up, paidKinds),
      t: '{오른}이/가 {오른차}점 올랐다. 돈 들인 보람이 있다. 이번 달은 학원비 나가는 게 좀 덜 아깝다.',
    },
    {
      first: true,
      if: (x, s) => x.diff < 3 && x.down.diff <= -7 && !evenings(s, x.down, studyKinds) && taught(s) > 0,
      t: '{내린}이/가 {내린차}점 떨어졌다. 월요일부터 일요일까지 {내린} 하는 날이 하루도 없었으니 떨어질 만도 하다.',
    },
    {
      first: true,
      if: (x, s) => x.diff < 3 && x.down.diff <= -7 && evenings(s, x.down, ['academy', 'live']),
      t: '{내린} 학원까지 보냈는데 {내린차}점 떨어졌다. 최 실장은 조금만 더 기다려 보자고 하는데 지난번에도 똑같은 말을 했다.',
    },
    {
      first: true,
      if: (x, s) => steadyDay(x) && taught(s) >= 4,
      t: '일주일에 {학원수} 번을 돈 내고 배우는데 점수는 그대로다. 학원을 바꿔야 할지, 좀 더 기다려야 할지 고민이다.',
    },
    {
      first: true,
      if: (x, s) => x.diff >= 3 && taught(s) === 0,
      t: '“나 학원 안 다니고 올랐지?” {아이}이/가 저녁 내내 그 얘기를 했다. 들을 때마다 나도 기분이 좋았다.',
    },
    // 점수보다 아이를 먼저 볼 날
    {
      first: true,
      face: 'quiet',
      if: (x, s) => s.스트레스 >= 66,
      t: '시험 날마다 {아이} 배가 아프다. 오늘은 보건실에 누웠다가 들어가서 시험을 봤다. 내일 같이 병원부터 간다.',
    },
    {
      first: true,
      face: 'quiet',
      if: (x, s) => s.열정 < 36,
      t: '어차피 안 될 거라 떨리지도 않더란다. 점수보다 그 말이 더 걱정됐다.',
    },
    // 잘 본 날
    {
      face: 'cheer',
      if: (x) => notDown(x) && x.top.score >= 98,
      t: '“{최고} {최고점}점!” {아이}이/가 현관에서부터 소리를 질렀다. 오는 내내 얼마나 말하고 싶었을까 싶었다.',
    },
    {
      if: (x) => x.diff >= 4 && x.up.score >= 70,
      t: '{아이}이/가 시험지를 식탁에 펴 놓고 자꾸 왔다 갔다 했다. 봐 달라는 건데 내가 늦게 알아챘다. {오른} {오른점}점이다.',
    },
    {
      if: (x) => x.diff >= 4,
      t: '“자랑 아니고 그냥 말하는 거야.” {오른}이/가 {오른차}점 올랐다. {짝}이/가 들어오자 그냥 한 번 더 말했다.',
    },
    {
      if: (x, s) => x.diff >= 4 && taught(s) > 0,
      t: '평균이 {차}점 올랐다. {짝}이/가 학원 덕이냐고 했다가 {아이}한테 한 소리 들었다.',
    },
    {
      if: (x) => x.diff >= 4,
      t: '점수가 올랐다. {이웃} 엄마한테 말하고 싶은 걸 꾹 참다가 결국 내가 먼저 전화를 걸었다.',
    },
    {
      if: (x) => x.diff >= 4,
      t: '회사에 있는데 {아이}이/가 시험 잘 봤다고 전화했다. 길게는 못 받아 줬지만 하루 종일 기분이 좋았다.',
    },
    {
      if: (x, s) => x.diff >= 2 && s.신뢰 >= 62,
      face: 'cheer',
      t: '시험 끝나자마자 {아이}이/가 전화했다. 잘 본 것 같다고 한다. 목소리만 들어도 알겠다.',
    },
    {
      face: 'home',
      if: (x) => notDown(x) && x.top.score >= 88 && x.top.score < 98,
      t: '“{최고} {최고점}점. 우리 반에서 네 번째야.” 안 물어본 것까지 말해 주는 걸 보니 기분 좋은 날이다.',
    },
    {
      face: 'home',
      if: (x) => !x.high && x.top.grade === 'A',
      t: '“{최고}은/는 A야.” 반에서 몇 명이나 A냐고 물었다가, 그냥 잘했다고 하면 안 되냐는 소리를 들었다.',
    },
    {
      face: 'giggle',
      if: (x, s) => x.mean >= 80 && s.temper.competitive,
      t: '{아이}은/는 {이웃}이/가 몇 점인지 벌써 알아 왔다. 자기보다 2점 낮다고 좋아하는데, 그 집에도 말이 들어갈까 봐 걱정이다.',
    },
    {
      first: true,
      face: 'proud',
      if: (x) => !x.high && x.rows.every((r) => r.grade === 'A'),
      t: '다섯 과목이 다 A다. {짝}한테 사진을 찍어 보냈더니 바로 전화가 왔다. 오늘은 외식하기로 했다.',
    },
    {
      if: (x) => x.high && x.diff >= 4,
      t: '이번에는 등급이 하나 오를 것 같다고 한다. 나올 때까지는 모르는 거라고 했지만 나도 속으로는 기대했다.',
    },
    {
      first: true,
      face: 'proud',
      if: (x) => notDown(x) && x.high && x.top.band === 1,
      t: '{최고}은/는 1등급이 나올 것 같다고 한다. 아직 확실한 것도 아닌데 할머니한테 먼저 전화했다.',
    },
    {
      if: (x) => x.high && x.top.band === 2,
      t: '2등급이면 잘한 거라고 말은 했다. 그런데 나도 모르게 한숨이 나왔고 {아이}이/가 그걸 들었다.',
    },
    // 떨어진 날
    {
      if: (x) => x.diff <= -4,
      t: '{내린} 문제가 이상했다고 한다. {틀린}개를 틀렸는데 다 문제 탓은 아닐 것 같다. 그래도 저녁에는 맞장구만 쳐 줬다.',
    },
    {
      if: (x) => x.diff <= -4,
      t: '가방에서 꼬깃꼬깃 접은 시험지가 나왔다. {내린} {내린점}점. 점수보다 {아이}이/가 말을 안 한 게 더 속상했다.',
    },
    {
      if: (x) => x.diff <= -4,
      t: '“{나}, 화 안 낼 거지?” 안 낸다고 해 놓고 점수를 보니 말이 곱게 안 나갔다. 저녁에 미안하다고 했다.',
    },
    {
      if: (x) => x.diff <= -3,
      t: '{짝}은/는 다음에 잘하면 된다고 하는데 나는 왜 떨어졌냐고 먼저 물었다. 나만 나쁜 사람이 됐다.',
    },
    {
      if: (x) => x.diff <= -4,
      t: '평균이 {차}점 떨어졌다. {아이}이/가 다음에는 잘 보겠다고 하는데, 괜찮다고는 했지만 솔직히 좀 속상했다.',
    },
    {
      face: 'uneasy',
      if: (x, s) => x.diff < 0 && s.temper.sensitive,
      t: '“{나} 실망했어?” 아니라고 바로 대답을 못 했다. {아이} 얼굴을 보니 아차 싶었다.',
    },
    {
      face: 'uneasy',
      if: (x, s) => x.diff <= -4 && s.신뢰 >= 56,
      t: '{내린} {내린점}점이다. {아이}이/가 {다른부모}한테는 자기가 말하겠다고 해서 모른 척해 주기로 했다.',
    },
    {
      first: true,
      face: 'sleepy',
      if: (x, s) => x.diff < 0 && s.피로 >= 60,
      t: '“{내린} 볼 때 10분 졸았어.” 전날 새벽까지 하겠다는 걸 말렸어야 했다.',
    },
    {
      if: (x, s) => x.diff < 0 && month(s) === 4 && !x.opening,
      t: '새 학년 첫 시험이다. 선생님이 시험에 낸다고 한 데만 봤는데 다른 데서도 많이 나왔다고 한다.',
    },
    {
      if: (x, s) => x.diff < 0 && month(s) === 7,
      t: '교실 에어컨이 추워서 집중이 안 됐다고 한다. 핑계 같기는 한데 다음 시험 때는 겉옷을 챙겨 보내야겠다.',
    },
    {
      if: (x, s) => x.diff < 0 && month(s) === 10,
      t: '추석이 끼어서 공부를 못 했다고 한다. 추석 끝나고도 열흘이나 있었는데, 그 말을 들으니 좀 화가 났다.',
    },
    // 그대로인 날
    {
      face: 'uneasy',
      if: steadyDay,
      t: '떨어지지는 않았다고 했더니 {아이} 얼굴이 별로였다. 고생했다는 말부터 할걸 그랬다.',
    },
    {
      if: (x, s) => steadyDay(x) && taught(s) > 1,
      t: '문제집 여섯 권을 풀었는데 지난번과 같다. {짝}은/는 “안 풀었으면 떨어졌지” 한다.',
    },
    {
      if: steadyDay,
      t: '평균 {평균}점. 지난번이 {지난}점이었다. 꾸준한 건지 제자리인 건지 {짝}과/와 의견이 갈렸다.',
    },
    {
      if: steadyDay,
      t: '집에서 채점한 것보다 3점 낮게 나왔다. 어제 잘 봤다고 치킨까지 시켜 먹었는데 좀 김이 샜다.',
    },
    {
      if: (x) => x.diff > -4 && x.diff < 3,
      t: '점수 얘기는 밥부터 먹고 하자고 했다. 막상 듣고 나니 그렇게 걱정할 점수는 아니었다.',
    },
    // 과목마다 있는 일
    {
      if: (x) => x.low.sub === '수학' && x.low.score < 66,
      t: '수학 {최저점}점. “뒷장에도 문제가 있는 줄 몰랐어.” 못 풀어서 틀린 것도 아니라 더 아까웠다.',
    },
    {
      if: (x) => x.rows[1].score < 78,
      t: '{아이}은/는 수학 한 문제에 20분을 썼다고 한다. 뒤에 있는 건 손도 못 댔단다. 시간 맞춰 푸는 연습부터 해야겠다.',
    },
    {
      if: (x) => x.rows[0].score < 80,
      t: '{짝}이/가 국어는 우리말인데 왜 틀리냐고 했다. 시험지를 직접 풀어 보더니 그다음부터는 말이 없다.',
    },
    {
      if: (x) => x.rows[2].score >= 76 && x.rows[2].score < 99,
      t: '영어 서술형에서 마침표를 안 찍어 1점이 깎였다. 그 1점 얘기를 저녁 내내 들었다.',
    },
    {
      if: (x) => x.rows[4].score < 88 && x.rows[4].score >= 50,
      t: '과학에서 {과학틀린}개 틀렸다. 고쳐 쓴 답이 다 틀렸다고 저녁 내내 아까워했다.',
    },
    {
      if: (x) => x.rows[3].score >= 80,
      t: '사회는 전날 외운 데서 다 나왔다고 한다. 벼락치기인 걸 아는데 잘 봤다니 뭐라고 할 수도 없다.',
    },
    {
      face: 'home',
      if: (x) => x.low.score < 48,
      t: '“{최저}은/는 포기한 거 아니야. 쉬는 거야.” 말은 그래도 거의 손을 놓은 것 같다. 방학 때 처음부터 다시 봐 줘야 할 것 같다.',
    },
    // 평균 이야기
    {
      if: (x) => x.avg <= 65 && x.mean < 84,
      t: '“전교 평균이 {전교}점이래. 다 같이 망했어.” {아이}은/는 그게 위로가 된다고 하는데 솔직히 나도 조금 그렇다.',
    },
    {
      if: (x) => Math.abs(x.mean - x.avg) < 3.5,
      t: '“{평균}점인데 전교 평균이 {전교}점이래.” 그럼 잘 본 건지 못 본 건지 {짝}이랑/랑 저녁 내내 따졌다.',
    },
    // 말하는 방식
    {
      if: (x) => x.top.score - x.low.score >= 20,
      t: '{최고} {최고점}점이라고 문자가 왔다. 나머지는 집에 와서 말하겠다고 한다. 그 말이 더 불안했다.',
    },
    {
      if: (x) => !x.high,
      t: '할머니가 몇 등이냐고 물으셨다. 요즘 중학교는 등수가 안 나온다고 몇 번을 말해도 또 물으신다.',
    },
    {
      if: (x) => x.high && x.top.band > 1 && x.top.band < 5,
      t: '{최고}은/는 {최고급}등급쯤이라고 했더니 할머니는 {최고급}등인 줄 아신다. 너무 좋아하셔서 아니라고 말씀을 못 드렸다.',
    },
    {
      face: 'sulky',
      if: (x, s) => s.신뢰 < 45,
      t: '점수를 {짝}한테 전해 들었다. {아이}이/가 나한테는 말하기 싫었던 것 같다. 그동안 너무 다그쳤나 싶어 속상했다.',
    },
    {
      if: (x) => x.mean < 50,
      t: '점수를 보고 있는데 {아이}이/가 “알아. 나도 봤어.” 하고 먼저 말했다. 제일 속상한 건 본인일 것 같아서 점수 얘기는 더 안 꺼내고 저녁부터 차렸다.',
    },
    {
      if: (x, s) => has(s, 'academy'),
      t: '최 실장이 {최저} 점수를 보고 전화했다. 나는 아직 못 봤는데 본 척했다. 끊고 나서 {아이}한테 바로 물어봤다.',
    },
    {
      face: 'sleepy',
      if: (x) => x.high,
      t: '시험 끝난 날 {아이}은/는 열네 시간을 잤다. 점수가 궁금해 죽겠는데 깨울 수가 없었다.',
    },
    {
      if: (x) => x.high,
      t: '“{최저}은/는 {최저급}등급쯤 나올 거야.” 친구들끼리 벌써 계산을 끝냈다. 내가 낄 틈이 없다.',
    },
    {
      if: (x) => x.high && x.diff <= 0 && x.turn < 108,
      t: '시험 끝난 지 두 시간 만에 이제 정시만 하겠다고 한다. 속상해서 하는 말이겠거니 하고 밥부터 먹였다.',
    },
    {
      if: (x) => x.high,
      t: '띄어쓰기로 깎인 0.4점 때문에 등급이 갈렸다. {아이}도 나도 너무 아까워서 저녁 내내 그 얘기만 했다.',
    },
    {
      if: (x) => x.mean < x.avg + 6,
      t: '{친구}이/가 전화해서 자기 점수부터 불렀다. 그 덕에 {아이}도 말했다. 고마운 친구다.',
    },
    {
      if: (x) => x.mean < 88,
      t: '{이웃}은/는 망했다더니 96점, {아이}은/는 잘 봤다더니 {평균}점. 앞으로는 점수가 나올 때까지 묻지 않기로 했다.',
    },
    // 언제 나와도 되는 말
    {
      t: '시험 기간 2주 동안 집에서 발뒤꿈치를 들고 다녔다. 알고 보니 {아이}은/는 내내 이어폰을 끼고 있어서 아무 소리도 안 들렸단다.',
    },
    {
      t: '미역국을 먹으면 시험에서 미끄러진다고 해서 오늘은 안 줬다. 믿는 건 아니지만 괜히 찜찜해서 다른 국을 끓였다.',
    },
    {
      face: 'home',
      t: '시험 기간에는 그렇게 방 청소가 하고 싶다더니, 시험이 끝나니 방이 그대로다. 며칠은 그냥 두기로 했다.',
    },
    {
      face: 'home',
      t: '시험이 오늘 끝났다. 다음 주부터 진짜 열심히 하겠다고 한다. 시험 끝날 때마다 하는 말이다.',
    },
    {
      t: '“마지막에 답을 바꿨는데 원래 게 맞았어.” {아이}은/는 그 얘기를 양치하면서도 했다.',
    },
    {
      if: (x, s) => on(s, 'phone'),
      t: '{아이}이/가 시험 기간이라고 휴대폰을 나한테 맡겼다. 말도 안 했는데 먼저 내놓은 건 처음이다.',
    },
    {
      if: (x, s) => month(s) === 12,
      face: 'home',
      t: '“이제 방학 때까지 수업 시간에 영화만 본대.” 방학은 3주 뒤다. 그래도 학교는 여덟 시 반까지 가야 한다.',
    },
  ]
  // 평일에 아이가 집에 있어야 할 수 있는 시험 얘기
  const atHomeExam = /저녁|현관|식탁|새벽|가방|양치|방 청소|집에|집에서|학원|열네 시간|발뒤꿈치|미역국|나한테 맡겼|밥부터|병원|시간표|최 실장|바로 물어봤|꺼내|표정|얼굴|들어오자|안 꺼내/
  // 중학교는 과목마다 A~E, 고등학교는 '3등급쯤'. 지난 시험과 견준 차이도 같이 준다.
  function sitExam(s, name) {
    const log = (s.marksLog ??= []),
      done = log.find((r) => r.turn === s.turn && r.name === name)
    if (done) return done
    const high = year(s) >= 7,
      // 영재학교는 등급을 안 매긴다. 종이에는 A~E 로 적고, 등급을 말하는 줄도 안 고른다.
      gifted = high && s.school === highNames.gift,
      // 기숙사에 있는 아이의 시험은 전화로 듣는다. 집에서 시험지를 펴는 줄도 안 고른다.
      // {이웃}이 학교를 쉬고 옮긴 뒤로는 그 아이 점수와 견주는 줄도 안 고른다.
      hidden = [gifted && /등급/, dormTerm(s) && atHomeExam, high && s.seen['f-rumor'] != null && /\{이웃\}/].filter(Boolean),
      last = log.at(-1)
    const rows = five.map((sub, k) => {
      const [raw, avg, band] = (high ? highScore : middleScore)(s, k, name)
      // 전날 밤에 같이 본 과목은 몇 점 더 나온다.
      const plus = s.eve?.turn === s.turn ? s.eve.plus?.[k] || 0 : 0,
        score = Math.round(limit(raw + plus + (typeof gifts === 'undefined' ? 0 : gifts.exam(s, k)))),
        // 더 나온 점수로 선을 넘었으면 등급도 오른다. 점수만 오르고 등급이 그대로면 전날 밤이 헛일로 보인다.
        rank = band && score > raw ? Math.min(band, gradeLines(s, k, name).findIndex((g) => score >= g.at) + 1 || 5) : band
      const before = last?.rows.find((r) => r.sub === sub)
      return {
        sub,
        score,
        grade: high && !gifted ? rank + '등급쯤' : letter(score),
        diff: before ? score - before.score : null,
        avg,
        band: rank ?? null,
        ...(plus && { plus }),
      }
    })
    const average = round(mean(rows.map((r) => r.score))),
      diff = last ? whole(average) - whole(last.mean) : null
    const by = (key) => [...rows].sort((a, b) => (key(a) ?? 0) - (key(b) ?? 0))
    const low = by((r) => r.score)[0],
      top = by((r) => r.score).at(-1),
      down = by((r) => r.diff)[0],
      up = by((r) => r.diff).at(-1)
    // 오른 과목 1점에 든 학원비(만 원)
    const spent = (s.board || [])
      .filter((key) => skills[key.split(':')[1]] === up.sub && paidKinds.includes(key.split(':')[0]))
      .map((key) => (typeof slotCost === 'function' ? slotCost(s, key) : 20))
    const x = {
      turn: s.turn,
      high,
      debut: !last,
      opening: high && !log.some((r) => r.turn >= 84),
      rows,
      mean: average,
      avg: round(mean(rows.map((r) => r.avg))),
      diff,
      low,
      top,
      up,
      down,
      each: last && up.diff > 0 ? Math.round((sum(spent) * (s.turn - last.turn)) / up.diff) : 0,
    }
    const said = sayOnce(s, 'examSaid', name, hidden.length ? examLines.map((r) => (hidden.some((re) => re.test(r.t)) ? { ...r, if: () => false } : r)) : examLines, x)
    const line = tell(s, said.t, {
      최고: top.sub,
      최고점: top.score,
      최고급: top.band,
      최저: low.sub,
      최저점: low.score,
      최저급: low.band,
      오른: up.sub,
      오른점: up.score,
      오른차: up.diff,
      점값: x.each,
      내린: down.sub,
      내린점: down.score,
      내린차: Math.abs(down.diff ?? 0),
      틀린: gone(down),
      과학틀린: gone(rows[4]),
      평균: whole(average),
      지난: whole(last?.mean ?? 0),
      차: Math.abs(diff ?? 0),
      전교: whole(x.avg),
      학원수: ['', '한', '두', '세', '네', '다섯', '여섯', '일곱'][taught(s)],
      부름: s.family.mom ? '어머님' : '아버님',
    })
    const well = average - x.avg,
      calm = s.피로 >= 62 ? 'sleepy' : well < -8 || s.temper.sensitive ? 'uneasy' : 'home'
    // 고1 첫 시험은 다들 떨어진다. 울상은 아니어도 12점 떨어진 종이를 들고 활짝 웃지는 않는다.
    const mood =
      said.face ||
      (diff == null || x.opening
        ? well >= 10 && !(diff < -3)
          ? 'proud'
          : well >= -6
            ? 'home'
            : 'uneasy'
        : diff >= 4
          ? well >= 12
            ? 'proud'
            : 'cheer'
          : diff <= -4
            ? s.신뢰 < 45
              ? 'sulky'
              : 'quiet'
            : calm)
    // than 은 화살표가 무엇과 견준 것인지다. 종이를 그리는 쪽(yearly.js examSlip)이 평균 옆에 작게 적는다.
    const result = { turn: s.turn, name, rows, mean: average, avg: x.avg, diff, mood, line }
    if (last) result.than = '지난 시험보다'
    log.push(result)
    return result
  }

  const reportLines = [
    {
      first: true,
      if: (x) => x.count === 5,
      t: 'A가 다섯 개다. 중학교 A는 서너 명에 한 명이 받는다고 한다. 그건 찾아보지 말걸 그랬다.',
    },
    {
      if: (x) => x.count > 0 && x.count < 5,
      t: 'A가 {수}개다. {짝}은/는 A부터 세는데 나는 자꾸 제일 낮은 점수부터 보게 된다. 잘했다는 말을 먼저 할걸 그랬다.',
    },
    {
      if: (x) => x.lift && x.lift.score - x.lift.paper >= 8,
      t: '{올린}은/는 시험 점수보다 높게 나왔다. 수행평가를 꼬박꼬박 챙긴 덕이다. 옆에서 발표 연습을 들어 준 보람이 있다.',
    },
    {
      if: (x) => x.sink && x.sink.paper - x.sink.score >= 2,
      t: '{깎인}은/는 시험 점수보다 낮게 나왔다. 수행평가 하나를 안 냈다. “깜빡했어.” 그게 {깎인차}점짜리였다.',
    },
    {
      if: (x, s) => s.temper.social,
      t: '선생님이 ‘친구가 많고 활발함’이라고 써 주셨다. 수업 시간에 떠든다는 말을 좋게 쓰신 것 같기도 하다.',
    },
    {
      if: (x, s) => s.자율 < 62,
      t: '성적표에는 ‘맡은 일을 끝까지 해냄’이라고 적혀 있다. 집에서는 안 그러는데 학교에서는 잘하나 보다.',
    },
    {
      if: (x, s) => s.temper.reason,
      t: '성적표 끝에 ‘질문이 많음’이라고 나와 있다. 좋은 말인지 아닌지 몰라서 상담 때 여쭤보기로 했다.',
    },
    {
      if: (x) => x.art.grade === 'A' && x.mean < 80,
      t: '예체능이 A다. {아이}이/가 그 칸만 사진을 찍어서 할머니한테 보냈다.',
    },
    {
      if: (x) => x.low.score < x.low.avg,
      t: '성적표에는 점수 옆에 전교 평균도 나온다. {최저}은/는 {최저점}점, 평균은 {최저평균}점이다. 안 그러려고 해도 자꾸 비교하게 된다.',
    },
    {
      if: (x) => x.count < 3 && x.rows.some((r) => r.grade === 'C'),
      t: '“C는 우리 때로 치면 ‘미’네.” {짝}이/가 말했다. {아이}이/가 그럼 괜찮은 거냐고 물었는데 둘 다 대답을 못 했다.',
    },
    {
      if: (x) => x.low.grade === 'E',
      t: '{최저}이/가 E다. {아이}은/는 농담으로 넘기는데 나는 걱정이라, 방학 때 이 과목부터 시키려고 한다.',
    },
    {
      if: (x) => x.diff >= 3,
      t: '평균이 {차}점 올라서 냉장고에 붙였더니 {아이}이/가 창피하다고 뗐다. 할머니 오시면 보여 드리려고 했는데.',
    },
    {
      if: (x) => x.diff <= -3,
      t: '평균이 {차}점 내려갔다. 방학 계획표 얘기를 꺼내니 {아이}이/가 방으로 들어갔다. 밥이라도 먹이고 다시 얘기해야겠다.',
    },
    {
      if: (x) => x.diff != null && Math.abs(x.diff) < 3,
      t: '지난 학기 성적표와 나란히 놓고 봐도 비슷하다. 떨어진 건 아니니까 괜찮다고 했는데 조금 아쉽다.',
    },
    {
      if: (x) => x.mean >= 70,
      t: '성적표 받아 온 날이라 고기를 구웠다. 잘했다고 하니까 {아이}이/가 다음에는 더 잘 보겠다고 했다.',
    },
    {
      t: '선생님께 한마디 쓰는 칸이 있다. 세 줄을 썼다가 지우고 ‘감사합니다’만 남겼다.',
    },
    // 늘 잘하는 집은 고를 말이 모자라 같은 말이 두 번 나왔다.
    {
      if: (x) => x.count === 4 && x.low.grade === 'B',
      t: '{최저}만 B라고 말하고 나서 아차 했다. A가 네 개인데 그 얘기부터 할걸. {아이} 표정이 안 좋았다.',
    },
    {
      if: (x) => x.mean >= 82,
      t: '{이웃} 엄마가 이번에 어땠냐고 물었다. 그냥 그렇다고 했다. 잘 봤다고 하면 자랑 같아서 말하기가 어렵다.',
    },
    {
      if: (x) => x.mean >= 68 && !(x.diff <= -3),
      t: '이번에는 뭐 사 줄 거냐고 한다. 약속한 적은 없는데 안 사 주기도 그렇다. {짝}이랑/랑 저녁에 얘기해 보기로 했다.',
    },
    {
      t: '저녁을 먹는 동안 아무도 성적표 얘기를 안 꺼냈다. 결국 내가 못 참고 먼저 물어봤다.',
    },
    // 3주 전 기말 종이는 올랐다는데 성적표는 내려갔다고 하는 학기가 있다. 그 까닭부터 말한다.
    {
      first: 2,
      if: (x) => x.clash?.up && x.clash.work,
      t: '기말은 올랐는데 성적표는 내려갔다. 수행평가를 두 번 늦게 냈다고 한다. “늦으면 깎이는 줄 몰랐어.” 안내문에 빨간 글씨로 적혀 있었다.',
    },
    {
      first: 2,
      if: (x) => x.clash?.up && x.clash.work,
      t: '기말은 올랐는데 {과목} 수행평가를 하나 안 냈다. 둘을 더하니 지난 학기보다 낮다. {아이}은/는 “시험은 올랐잖아”만 되풀이했다.',
    },
    {
      first: 2,
      if: (x) => x.clash?.up && !x.clash.work,
      t: '기말은 올랐는데 성적표는 내려갔다. {앞달}월에 본 중간고사까지 더해서 그렇다는데 {아이}은/는 그런 줄 몰랐다고 저녁 내내 억울해했다.',
    },
    {
      first: 2,
      if: (x) => x.clash?.up && !x.clash.work,
      t: '{짝}이/가 기말은 올랐다더니 왜 이러냐고 한다. 중간고사가 너무 낮아서 둘을 더하면 지난 학기만 못하다고 설명해 줬다.',
    },
    {
      first: 2,
      if: (x) => x.clash && !x.clash.up && x.clash.work,
      t: '기말은 떨어졌는데 성적표는 올랐다. 수행평가를 하나도 안 빠뜨리고 제때 냈다. 밤 열한 시에 우드락을 사러 뛰어다닌 게 안 아까웠다.',
    },
    {
      first: 2,
      if: (x) => x.clash && !x.clash.up && x.clash.work,
      t: '시험은 내려갔는데 {과목} 수행평가가 좋아서 지난 학기보다 올랐다. 집에서 며칠이나 발표 연습을 하더니 그게 점수로 나왔다.',
    },
    {
      first: 2,
      if: (x) => x.clash && !x.clash.up && !x.clash.work,
      t: '기말은 떨어졌는데 성적표는 올랐다. {앞달}월 중간고사를 잘 봐 둔 덕이다. 그때 고생한 게 이렇게 돌아오니 다행이다.',
    },
  ]
  // 중1 1학기는 시험이 없는 학기라 성적표도 없다. 시험 두 번과 수행평가를 6대 4로 더한다.
  function middleReport(s) {
    const y = year(s),
      second = month(s) > 8 || month(s) < 3
    if (y < 4 || y > 6 || (y === 4 && !second)) return null
    const box = (s.flags.reports ??= []),
      name = grades[y] + (second ? ' 2학기' : ' 1학기') + ' 성적표',
      done = box.find((r) => r.name === name)
    if (done) return done
    const last = box.at(-1),
      since = (sub, score) => {
        const before = last?.rows.find((r) => r.sub === sub)
        return before ? score - before.score : null
      }
    const from = y * 12 + (second ? 6 : 0),
      tests = (s.marksLog || []).filter((r) => r.turn >= from && r.turn <= s.turn)
    const rows = five.map((sub, k) => {
      const [score, avg] = middleScore(s, k, '학기말')
      const marks = tests.map((r) => r.rows[k])
      const paper = marks.length ? mean(marks.map((r) => r.score)) : score
      const middle = marks.length ? mean(marks.map((r) => r.avg)) : avg
      // 수행평가는 다들 높게 받는다. 갈리는 건 제때 냈느냐다.
      const work = limit(
        60 +
          s.성실 * 0.26 +
          s.표현 * 0.13 +
          s.자율 * 0.14 +
          (s[sub] - normOf(s)) * 0.45 -
          worn(s) +
          shake(s, '수행/' + k, 14),
        30,
      )
      const total = Math.round(paper * 0.6 + work * 0.4)
      return {
        sub,
        score: total,
        grade: letter(total),
        diff: since(sub, total),
        avg: Math.round(middle * 0.6 + 34),
        paper: Math.round(paper),
        work: Math.round(work),
      }
    })
    const skill = limit(
      60 + (s.표현 - normOf(s)) * 0.9 + s.성실 * 0.22 + s.열정 * 0.1 + shake(s, '예체능', 10),
    )
    const art = {
      sub: '예체능',
      score: Math.round(skill),
      grade: skill >= 80 ? 'A' : skill >= 60 ? 'B' : 'C',
      diff: since('예체능', Math.round(skill)),
    }
    const average = round(mean(rows.map((r) => r.score))),
      diff = last ? whole(average) - whole(last.mean) : null
    const by = (key) => [...rows].sort((a, b) => key(b) - key(a))[0]
    const lift = by((r) => r.score - r.paper),
      sink = by((r) => r.paper - r.score),
      low = by((r) => -r.score)
    // 기말 종이는 지난 시험과, 성적표는 지난 학기와 견준다. 두 화살표가 4점 넘게 반대로 가면 왜 그런지 찾는다.
    const final = tests.at(-1),
      apart = (a, b) => a * b < 0 && Math.abs(a - b) > 4,
      clash = !last || final?.diff == null || !apart(final.diff, diff) ? null : { up: final.diff > 0 }
    if (clash) {
      const moved = rows.map((r) => r.work - (last.rows.find((q) => q.sub === r.sub)?.work ?? r.work)),
        way = clash.up ? -1 : 1
      // 수행평가가 끌고 갔으면 수행평가 얘기를, 아니면 중간고사 얘기를 한다.
      clash.work = mean(moved) * way * 0.4 >= Math.abs(diff) * 0.4 || tests.length < 2
      clash.sub = rows[moved.map((n) => n * way).reduce((a, n, i, all) => (n > all[a] ? i : a), 0)].sub
    }
    const x = {
      rows,
      art,
      mean: average,
      diff,
      lift,
      sink,
      low,
      clash,
      count: rows.filter((r) => r.grade === 'A').length,
    }
    const line = tell(s, sayOnce(s, 'reportSaid', name, reportLines, x).t, {
      수: x.count,
      올린: lift.sub,
      깎인: sink.sub,
      깎인차: sink.paper - sink.score,
      최저: low.sub,
      최저점: low.score,
      최저평균: low.avg,
      차: Math.abs(diff ?? 0),
      과목: clash?.sub ?? low.sub,
      앞달: second ? 10 : 4,
    })
    const result = {
      turn: s.turn,
      name,
      rows: [...rows, { ...art, avg: null }],
      mean: average,
      avg: round(mean(rows.map((r) => r.avg))),
      diff,
      mood:
        average >= 88
          ? diff <= -3
            ? 'home'
            : 'proud'
          : diff >= 3
            ? 'cheer'
            : diff <= -3
              ? 'quiet'
              : average >= 74
                ? 'home'
                : 'uneasy',
      line,
    }
    if (last) result.than = '지난 학기보다'
    box.push(result)
    return result
  }

  // 초등 통지표에는 점수가 없다. 칭찬 두 줄뿐이라 부모는 둘째 줄을 세 번 읽는다.
  const praise = [
    {
      if: (s) => s.temper.social,
      t: '쉬는 시간을 누구보다 알차게 보냄. 수업 시간도 쉬는 시간처럼 보내는 날이 있음.',
    },
    {
      if: (s) => !s.temper.social,
      t: '모둠 활동에서 말을 아끼지만 맡은 일은 끝까지 함. 발표할 때 조금 더 자신 있게 해도 좋겠음.',
    },
    {
      if: (s) => s.temper.detail && s.temper.order,
      t: '글씨가 반듯하고 공책 정리를 꼼꼼히 함. 천천히 쓰느라 시험 시간이 모자랄 때가 있음.',
    },
    {
      if: (s) => s.temper.detail,
      t: '친구가 준비물을 빠뜨리면 자기 것을 나누어 줌. 양보를 잘해 반 친구들이 좋아함.',
    },
    {
      if: (s) => !s.temper.detail,
      t: '상상력이 풍부하고 그림을 잘 그림. 수학 시험지에도 그림을 그려 놓을 때가 있음.',
    },
    {
      if: (s) => s.temper.reason,
      t: '궁금한 것을 그냥 넘기지 않고 묻는 태도가 훌륭함. 질문이 길어져 수업이 늦게 끝나는 날이 있음.',
    },
    {
      if: (s) => !s.temper.reason,
      t: '마음이 따뜻해 우는 친구 옆에 늘 있어 줌. 친구 일에 자기가 더 많이 울 때가 있음.',
    },
    {
      if: (s) => s.temper.order,
      t: '규칙을 잘 지키고 정리 정돈을 잘함. 규칙을 어긴 친구에게 조금 더 너그러우면 좋겠음.',
    },
    {
      if: (s) => !s.temper.order,
      t: '새로운 일을 겁내지 않고 시작함. 시작한 것을 끝까지 마무리하는 연습이 필요함.',
    },
    {
      if: (s) => s.temper.competitive,
      t: '맡은 경기에 최선을 다함. 졌을 때 많이 속상해하여 옆에서 달래 줄 때가 있음.',
    },
    {
      if: (s) => !s.temper.competitive,
      t: '친구에게 양보를 잘함. 하고 싶은 일이 있을 때는 자기 생각을 조금 더 말해도 좋겠음.',
    },
    {
      if: (s) => s.temper.sensitive,
      t: '선생님과 친구들을 잘 살피고 먼저 도와줌. 힘든 일은 혼자 참는 편이니 댁에서도 살펴 주시기 바람.',
    },
    {
      if: (s) => s.temper.resilient,
      t: '성격이 밝아 속상한 일이 있어도 금방 웃음. 꾸중 들은 일도 금방 잊어 같은 실수를 할 때가 있음.',
    },
    {
      weight: 2,
      if: (s) => lessonsOf(s) >= 4,
      t: '학원 숙제를 매우 성실히 함. 다만 수업 시간에 그 숙제를 할 때가 있어 지도가 필요함.',
    },
    {
      weight: 2,
      if: (s) => lessonsOf(s) >= 3 && s.수학 > normOf(s) + 6,
      t: '수학 문제를 빨리 풀고 정확함. 왜 그 답이 나왔는지 설명하는 것은 아직 어려워함.',
    },
    {
      weight: 2,
      if: (s) => s.피로 >= 52,
      t: '수업 시간에 바르게 앉아 있으나 자주 졸려 함. 집에서 일찍 재워 주시기 바람.',
    },
    {
      weight: 3,
      if: (s) => s.친구 < 42,
      t: '혼자서도 맡은 일을 잘함. 점심시간에 누구와 노는지 댁에서 한번 물어봐 주시기 바람.',
    },
    {
      weight: 2,
      if: (s) => s.스트레스 >= 45,
      t: '점수에 마음을 많이 쓰는 편임. 시험을 볼 때마다 긴장하니 댁에서 격려해 주시기 바람.',
    },
    {
      weight: 2,
      if: (s) => s.신뢰 >= 74,
      t: '집에서 있었던 일을 발표 시간에 즐겨 말함. 이야기를 재미있게 해서 친구들이 좋아함.',
    },
    {
      if: (s) => s.국어 > normOf(s) + 4,
      t: '낱말을 많이 알고 바르게 씀. 책을 많이 읽는 것이 글에서 느껴짐. 글씨는 조금 더 천천히 쓰면 좋겠음.',
    },
    {
      if: (s) => s.성실 >= 58,
      t: '숙제를 한 번도 빠뜨리지 않음. 수업 시간에 친구와 이야기하다가 주의를 받는 일이 있음.',
    },
  ]
  // 성격과 요즘 상태에 맞는 두 문장. 같은 달에 다시 부르면 같은 글이, 다음 학기에는 다른 글이 나온다.
  function elementaryNote(s) {
    const box = (s.flags.praised ??= []),
      done = box.find((r) => r.turn === s.turn)
    if (done) return done.text
    const open = praise.flatMap((r, i) =>
      r.if(s) && !box.some((b) => b.i === i) ? Array(r.weight || 1).fill(i) : [],
    )
    const i = pickOne(s, '통지표', open.length ? open : praise.map((_, n) => n))
    const text = tell(s, praise[i].t)
    box.push({ turn: s.turn, i, text })
    return text
  }
  return { sitExam, gradeLines, middleReport, elementaryNote }
})()
