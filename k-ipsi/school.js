'use strict'
// 게임의 일반고 과정. 이수와 성적, 대학 지원 자격, 수능 환산은 분리한다.
const menus = [
  { name: '사회문제 탐구', field: 0, topic: '우리 동네 버스가 왜 먼저 끊길까?', exam: 3, rank: false },
  { name: '미적분Ⅱ', field: 1, topic: '목표 온도에 닿는 데 몇 분이 걸릴까?', exam: 1, rank: true },
  {
    name: '세포와 물질대사',
    field: 2,
    topic: '효소의 작용은 온도에 따라 어떻게 달라질까?',
    exam: 4,
    rank: true,
  },
  {
    name: '미술 창작',
    field: 3,
    topic: '같은 골목을 소리 없이 표현할 수 있을까?',
    exam: 5,
    rank: false,
  },
  {
    name: '독서 토론과 글쓰기',
    field: 0,
    topic: '추천 알고리즘은 누구의 취향을 만들까?',
    exam: 0,
    rank: true,
  },
  {
    name: '역학과 에너지',
    field: 1,
    topic: '같은 거리를 가도 버스가 더 흔들리는 이유는?',
    exam: 4,
    rank: true,
  },
  {
    name: '화학 반응의 세계',
    field: 2,
    topic: '조건 하나만 다르게 하고 비교하려면?',
    exam: 4,
    rank: true,
  },
  { name: '스포츠 과학', field: 3, topic: '연습 기록은 어떻게 남겨야 할까?', exam: 5, rank: false },
]
function schoolOptions(s) {
  const local = towns[s.area][5]
  return cityZone(s.area)
    ? [towns.filter((_, i) => cityZone(i)).flatMap((row) => row[5]), local]
    : [local]
}
function assignSchool(s, pairs) {
  const lists = schoolOptions(s)
  if (
    lists.length !== pairs.length ||
    pairs.some(
      (pair, i) => pair.length !== 2 || pair[0] === pair[1] || pair.some((k) => !lists[i].includes(k)),
    )
  )
    return false
  const local = lists.at(-1)
  const level = pairs.findIndex((_, i) => roll(s, '배정' + i) < (i === 0 ? 0.33 : 0.57))
  s.school = level < 0 ? pickOne(s, 'last', local) : pairs[level][roll(s, '내지망') < 0.63 ? 0 : 1]
  s.schoolArea = towns.findIndex((t) => t[5].includes(s.school))
  s.commute = local.includes(s.school) ? (s.school === local[0] ? 12 : 28) : 48
  s.flags.lab = towns.some((town) => town[5][1] === s.school)
  s.flags.allocation = !cityZone(s.area)
    ? '지역 배정'
    : level < 0
      ? '3단계 통학권'
      : level + 1 + '단계 지망'
  note(
    s,
    s.school + ' 배정',
    s.flags.allocation +
      ' · 편도 ' +
      s.commute +
      '분. ' +
      (s.flags.lab ? '실험 동아리' : '독서회') +
      ' 안내가 왔다.',
    13,
    true,
  )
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
  note(s, item.name + (joint ? ' · 공동교육과정' : ''), item.topic, 2, true)
  return true
}
function jointCourse(s, i) {
  return s.area === 5 ? i > 1 : s.flags.lab ? [3, 4].includes(i) : [2, 5].includes(i)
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
  const oral = Math.round(
    limit(
      0.06 * s.표현 + 0.025 * s.성실 + 0.015 * s.자율 + (s.flags.experiment === 'explain' ? 0.8 : 0),
      0,
      10,
    ),
  )
  return { mid, oral, practical }
}
function labTotal({ mid, oral, practical }, final) {
  return round(mid * 0.3 + final * 0.3 + oral * 2 + practical * 2)
}
function recordTerm(s) {
  if (s.academic.some((r) => r.turn === s.turn)) return s.academic.at(-1)
  const first = s.academic.length === 0,
    common = year(s) === 7
  const kTerm = year(s) - 8,
    course = common ? null : menus[s.subjects[kTerm]]
  const joint = ['school', 'online'].includes(s.joints[kTerm])
  const list =
    [
      ['공통국어1', '공통수학1', '공통영어1', '통합사회1', '통합과학1', '미술'],
      ['공통국어2', '공통수학2', '공통영어2', '통합사회2', '통합과학2', '음악'],
      ['문학', '대수', '영어Ⅰ', '세계시민과 지리', '생명과학', '운동과 건강'],
      ['독서와 작문', '미적분Ⅰ', '영어Ⅱ', '현대사회와 윤리', '화학', '스포츠 문화'],
      ['화법과 언어', '확률과 통계', '영어 독해와 작문', '사회와 문화', '물리학', '스포츠 생활1'],
      ['주제 탐구 독서', '기하', '심화 영어', '정치', '지구과학', '스포츠 생활2'],
    ][s.academic.length] || skills
  const assessment = first && s.flags.labReport ? { ...s.flags.labReport } : null
  const rows = skills.map((name, k) => {
    const raw = limit(
      s[name] * 0.93 +
        3 +
        s.성실 * 0.063 +
        (roll(s, '교실' + k) - 0.5) * 10 -
        Math.max(0, s.피로 - 55) * 0.08,
    )
    const task = limit(
      (s.turn === 100 && k === 3 ? 44 + 4 * (s.flags.presentation || 0) : 50) +
        s.성실 * 0.27 +
        s.표현 * 0.21 +
        s.자율 * 0.13 +
        (roll(s, '수행' + k) - 0.5) * 10,
    )
    if (k === 4 && assessment) assessment.final = Math.round(raw)
    const score =
      k === 4 && assessment
        ? labTotal(assessment, assessment.final)
        : first && k === 4 && s.flags.experimentMark != null
          ? s.flags.experimentMark
          : Math.round(raw * 0.65 + task * 0.35)
    const rank = limit(Math.round((100 - score) * 3.8 + roll(s, '순위' + k) * 8), 1, 200)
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
  // 학교에서 안내한 별도 보충·재이수 기회를 마친 게임 내 경로. 석차를 다시 산출하지 않는다.
  adjust(s, '피로', 6)
  s.extra.시간 += 4
  note(
    s,
    '보장지도와 이수 확인',
    '보충 활동 후 담당 교사가 이수 여부를 확인했다. 원래 평가 점수는 유지된다.',
    2,
  )
}
const averageRecords = (s) =>
  s.marks.length ? mean(year(s) === 9 ? s.marks.slice(0, 5) : s.marks) : mean(skills.map((k) => s[k]))
const mockSubjects = ['국어', '수학', '영어', '통합사회', '통합과학', '한국사']
const weatherDB = [
  {
    name: '물수능',
    detail: '문항이 평이했다. 한 문제 차이로 같은 점수대에 많이 몰렸다.',
    delta: 5,
    spread: 1.21,
  },
  {
    name: '평년 수준',
    detail: '연습 때의 시간 배분을 얼마나 지켰는지가 중요했다.',
    delta: 0,
    spread: 1,
  },
  {
    name: '불수능',
    detail: '낯선 문항이 많았다. 모두의 원점수가 내려가고 끝까지 버틴 힘이 드러났다.',
    delta: -7,
    spread: 0.89,
  },
]
function examDifficulty(s, mod = 'real') {
  const r = roll(s, 'weather/' + mod, year(s) * 12)
  return r < 0.22 ? 0 : r < 0.78 ? 1 : 2
}
function csat(s, mod = 'real', override) {
  const type = override ?? examDifficulty(s, mod),
    w = weatherDB[type],
    real = mod === 'real'
  // 같은 해 지원자 풀과 공유하는 난도. 영어·한국사는 절대평가, 나머지는 가상의 동료 집단에서의 위치.
  const condition = limit((s.열정 + s.집중 + s.성실 - s.스트레스 - s.피로 - 120) * 0.035, -4, 2.5)
  const fortuity = real ? (roll(s, 'luckyDay') < Math.min(0.68, 0.06 + s.행운 * 0.01) ? 1.2 : 0) : 0
  const skillBonus = Math.min(3, s.examPractice * 0.45)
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
    const converted = limit(round(73 + (raw - w.delta - 73) * w.spread))
    const band =
      k === 2
        ? Math.max(1, Math.ceil((100 - raw) / 10))
        : k === 5
          ? Math.max(1, Math.ceil((80 - raw) / 10) + 1)
          : 1 + [91, 85, 79, 70, 60, 52, 44, 36].filter((c) => converted < c).length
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
    month(s) + '월 모의평가',
    r.scores
      .slice(0, 5)
      .map((t) => t.name + ' ' + t.grade)
      .join(' · '),
    2,
  )
  return r
}
// 졸업 뒤에도 수능 준비도는 변하지만 재학 중 수업이나 성적은 바뀌지 않는다.
function completedSchool(s) {
  const 내신 = round(mean(s.marks))
  const 학종 = round(
    내신 * 0.6 + s.표현 * 0.16 + s.성실 * 0.12 + s.자율 * 0.12 + Math.min(s.portfolio, 7),
  )
  return { 내신, 학종, 성실: s.성실, fields: patterns.map((t) => mean(t.map((k) => s[skills[k]]))) }
}
function roadmap(s) {
  const 내신 = round(averageRecords(s))
  const 학종 =
    year(s) === 10 && s.transcript
      ? s.transcript.학종
      : round(내신 * 0.6 + s.표현 * 0.16 + s.성실 * 0.12 + s.자율 * 0.12 + Math.min(s.portfolio, 7))
  const 정시 = s.mock.length
    ? round(mean(s.mock.slice(-2).map((t) => t.mean)))
    : round(mean(skills.slice(0, 5).map((t) => s[t])))
  const diff = 학종 - 정시
  return {
    내신,
    학종,
    정시,
    hint:
      diff > 3 ? '수업 과정과 설명에 강점' : diff < -3 ? '실전 문제에 강점' : '교실과 실전을 함께 준비',
    ready: s.mock.length > 0,
  }
}
// 교명과 모집단위, 가중치, 최저, 비용, 컷은 전부 창작. 서로 다른 문턱을 설명하는 가상 일반대 전형들.
const colleges = [
  // 학교, 학과, 전형, 진로, 가군 등, 수시 기준, 정시 기준, 최저, 졸업예정 추천 여부, 생활권
  ['한국대', '의예과', '종합', 2, '나', 91, 94, '의약', false, 0],
  ['영세대', '의예과', '교과', 2, '가', 90, 93, '의약', true, 0],
  ['고람대', '의예과', '종합', 2, '가', 88, 92, '의약', false, 0],
  ['성림관대', '약학과', '교과', 2, '나', 86, 90, '의약', true, 0],
  ['영세대', '약학과', '논술', 2, '가', 85, 90, '약술', false, 0],
  ['한국대', '컴퓨터공학', '종합', 1, '나', 87, 91, '국수', false, 0],
  ['고람대', '경영학', '교과', 0, '가', 85, 89, '교과', true, 0],
  ['영세대', '언론영상', '종합', 0, '가', 83, 87, '교과', false, 0],
  ['한국대', '국어국문', '종합', 0, '나', 85, 88, '없음', false, 0],
  ['서강림대', '경제학', '논술', 0, '나', 81, 85, '국수', false, 0],
  ['한양솔대', '반도체공학', '교과', 1, '다', 81, 86, '교과', false, 0],
  ['경하대', '한의예과', '종합', 2, '가', 86, 90, '의약', false, 0],
  ['동해국립대', '의예과', '종합', 2, '다', 85, 91, '의약', false, 4],
  ['한빛국립대', '약학과', '교과', 2, '다', 83, 88, '의약', false, 4],
  ['동해국립대', '기계공학', '교과', 1, '가', 74, 77, '교과', false, 4],
  ['한빛국립대', '사회복지', '종합', 0, '나', 70, 74, '없음', false, 4],
  ['중원예술대', '시각디자인', '실기', 3, '다', 76, 78, '없음', false, 0],
  ['푸른솔대', '콘텐츠제작', '실기', 3, '가', 65, 68, '없음', false, 3],
  ['해온대', '간호학', '교과', 2, '나', 72, 76, '교과', false, 3],
  ['달구빛대', '체육교육', '실기', 3, '나', 67, 72, '없음', false, 4],
  ['누리샘대', '환경공학', '종합', 1, '다', 65, 67, '없음', false, 3],
  ['모래울대', '자율전공', '교과', 0, '다', 57, 58, '없음', false, 5],
  ['가람한대', '소프트웨어', '교과', 1, '가', 62, 63, '없음', false, 5],
  ['봄여울대', '문화기획', '종합', 0, '나', 60, 62, '없음', false, 5],
  ['해솔국립대', '의예과', '교과', 2, '가', 85, 92, '평균의', false, 6, '지역인재'],
  ['해솔국립대', '약학과', '교과', 2, '나', 83, 89, '수학약', false, 6, '지역인재'],
  ['범하국립대', '치의예과', '종합', 2, '나', 84, 91, '의약', false, 4, '지역인재'],
  ['한밭샘대', '의예과', '종합', 2, '나', 87, 93, '의약', false, 9, '지역인재'],
  ['무등솔대', '간호학', '교과', 2, '다', 73, 78, '교과', false, 10, '지역인재'],
  ['남해솔대', '환경공학', '교과', 1, '다', 66, 72, '없음', false, 5, '농어촌 6년'],
  ['해솔국립대', '치의예과', '교과', 2, '가', 86, 92, '평균치', false, 6, '농어촌 6년'],
  ['빛나래대', '식품영양', '종합', 1, '다', 71, 74, '없음', false, 10],
  ['정원공대', 'AI융합', '교과', 1, '가', 82, 86, '국수', false, 3],
  ['한솔교대', '초등교육', '종합', 0, '나', 79, 83, '교과', false, 9],
  ['새온대', '심리학', '교과', 0, '가', 76, 81, '교과', false, 8],
  ['별빛대', '실용음악', '실기', 3, '다', 71, 73, '없음', false, 7],
].map(([school, major, kind, field, group, bar, cut, min, recommended, area, special = ''], id) => ({
  special,
  id,
  school,
  major,
  kind,
  field,
  group,
  bar,
  cut,
  min,
  recommended,
  area,
  title: school + ' ' + major,
}))
// 일부 학종은 서류 일괄합산으로 선발한다. 면접을 치르지 않는 카드는 겹치는 고사가 없다.
function hasInterview(c) {
  return c.kind === '종합' && ![12, 15, 23, 31].includes(c.id)
}
function admissionLabel(c) {
  return c.kind === '종합' ? (hasInterview(c) ? '종합 · 면접형' : '종합 · 서류형') : c.kind
}
const rules = {
  없음: '수능최저 없음',
  평균의: '수학 포함 3합 4 · 탐구 평균 · 한국사 응시',
  평균치: '수학 포함 3합 5 · 탐구 평균 · 한국사 응시',
  수학약: '수학 포함 3합 4 · 탐구 상위 1 · 한국사 응시',
  의약: '국·수·영·탐(상위 1) 중 3합 4, 한국사 5 이내',
  교과: '국·수·영·탐(상위 1) 중 2합 5, 한국사 5 이내',
  약술: '국·수·탐(상위 1) 3합 5, 영어 3·한국사 4 이내',
  국수: '국·수·탐(상위 1) 3합 6, 영어 3·한국사 4 이내',
}
function gate(c, exam) {
  if (c.min === '없음') return true
  if (!exam) return null
  const [a, b, e, f, g, h] = exam.scores.map((t) => t.grade),
    top = Math.min(f, g)
  if (['평균의', '수학약', '평균치'].includes(c.min)) {
    const inquiry = c.min === '수학약' ? top : (f + g) / 2
    return (
      b + sum([a, e, inquiry].sort((x, y) => x - y).slice(0, 2)) <= (c.min === '평균치' ? 5 : 4) &&
      Number.isFinite(h)
    )
  }
  const best = [a, b, e, top].sort((m, n) => m - n)
  if (c.min === '의약') return sum(best.slice(0, 3)) <= 4 && h <= 5
  if (c.min === '교과') return best[0] + best[1] <= 5 && h <= 5
  return a + b + top <= (c.min === '약술' ? 5 : 6) && e <= 3 && h <= 4
}
function canApply(s, id, prior = s.picks) {
  const c = colleges[id]
  if (!c) return '없는 모집단위'
  if (prior.includes(id)) return '이미 선택한 전형'
  if (c.special && eligibility(s, c)) return eligibility(s, c)
  if (prior.length >= 6) return '6회 사용'
  if (c.recommended && year(s) === 10) return '졸업예정자 추천 전용'
  if (c.recommended && !s.recommendations.includes(c.school)) return '교내 추천 없음'
  if (prior.some((i) => colleges[i].school === c.school && colleges[i].kind === c.kind))
    return '같은 대학·같은 전형 중복'
  return ''
}
function earlyScore(s, c) {
  const profile = roadmap(s),
    t = patterns[c.field],
    fit = s.subjects.some((i) => menus[i].field === c.field) ? 2 : 0
  const record = year(s) === 10 ? s.transcript : null
  const field =
    record && ['종합', '교과'].includes(c.kind)
      ? record.fields[c.field]
      : mean(t.map((k) => s[skills[k]]))
  if (c.special && c.kind === '교과')
    return round(
      profile.내신 * 0.8 +
        (0.4 * field + 0.35 * profile.내신 + 0.25 * (record?.성실 ?? s.성실) + fit) * 0.2,
    )
  if (c.kind === '교과') return round(profile.내신 * 0.84 + field * 0.16)
  if (c.kind === '실기')
    return round(
      s.표현 * 0.5 +
        profile.내신 * 0.32 +
        s.성실 * 0.18 +
        Math.min(9, s.history.filter((h) => [3, 5].includes(h.hobby)).length * 0.4),
    )
  if (c.kind === '논술')
    return round(s.국어 * 0.35 + s.표현 * 0.28 + field * 0.37 + (s.flags.essay || 0))
  return round(profile.학종 * 0.8 + field * 0.2 + fit + (hasInterview(c) ? s.flags.interview || 0 : 0))
}
const subjectWeights = [
  [0.38, 0.23, 0.24, 0.15],
  [0.22, 0.39, 0.17, 0.22],
  [0.23, 0.34, 0.15, 0.28],
  [0.38, 0.18, 0.25, 0.19],
]
// 모집단위별 가상 정시. 의예 단계형은 수능으로 1단계를 통과한 경우에만 면접이 열린다.
function regularType(c) {
  return c.kind === '실기'
    ? '실기'
    : c.school === '해솔국립대'
      ? '충실도'
      : c.school !== '영세대'
        ? '수능'
        : c.major === '의예과'
          ? '단계형'
          : '서류'
}
function regularParts(s, c, exam = s.sat) {
  const [a, b, e, f, g, h] = exam.scores,
    weights = subjectWeights[c.field]
  const test = round(
    sum([a, b, f, g].map((t, i) => t.point * weights[i])) -
      Math.max(0, e.grade - 1) * 1.35 -
      Math.max(0, h.grade - 4),
  )
  const doc = s.transcript || completedSchool(s)
  const file = round(
    limit(
      doc.학종 * 0.72 +
        doc.fields[c.field] * 0.28 +
        (s.subjects.some((i) => menus[i].field === c.field) ? 2 : 0),
    ),
  )
  const type = regularType(c)
  const threshold =
    type === '단계형' ? round(c.cut - 5 + roll(s, '정시1단계' + c.id, year(s)) * 2) : null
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
function evaluateOffers(s, regular = false) {
  const ids = regular ? s.regular : s.picks
  return ids.map((id) => {
    const c = colleges[id],
      saved = s.scoreFreeze?.[id]
    const bonus = hasInterview(c)
      ? s.flags.interview || 0
      : c.kind === '논술'
        ? s.flags.essay || 0
        : c.kind === '실기'
          ? s.flags.audition || 0
          : 0
    const frozen = regular ? s.winterFreeze?.[id] || regularParts(s, c) : null
    const score = regular
        ? mixRegular(frozen, s.flags.winterInterview)
        : saved != null
          ? round(saved + bonus)
          : earlyScore(s, c),
      pass = regular || gate(c, s.sat)
    const uncertainty = (roll(s, '경쟁' + id + (regular ? '정' : '수')) - 0.5) * 4
    const cut = round((regular ? c.cut : c.bar) + uncertainty)
    const stageMiss = regular
        ? frozen.type === '단계형' && !frozen.invited
        : hasInterview(c) && s.flags.finalists && !s.flags.finalists.includes(id),
      excluded = !!eligibility(s, c) || (!regular && c.recommended && !!canApply(s, id, [])),
      missed = !regular && s.flags.forgone === id,
      gap = round(score - cut),
      qualified = s.credits >= 160 && !excluded && !stageMiss,
      wait = pass && qualified && !missed && gap < 0 && gap >= -2
    const direct = pass && qualified && !missed && gap >= 0
    return {
      id,
      cut,
      score,
      result: excluded
        ? '자격 미충족'
        : stageMiss
          ? regular
            ? '수능 1단계 마감'
            : '서류 단계 마감'
          : missed
            ? '대학별 고사 결시'
            : !qualified
              ? '이수 확인 필요'
              : !pass
                ? '최저 미충족'
                : direct
                  ? '최초 합격'
                  : wait
                    ? '예비 ' + Math.ceil(-gap * 5) + '번'
                    : '불합격',
      win: direct,
      wait,
      call: wait && roll(s, '충원' + id + (regular ? '정' : '수')) < 0.77 + gap * 0.24,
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
function offerCosts(s, c) {
  const local = nearby(s.area, c.area)
  const fee =
    c.major.includes('의예') || c.major === '약학과'
      ? 490
      : c.school.includes('국립')
        ? 210
        : c.field === 3
          ? 410
          : 340
  const aid = (s.family.diff === 2 ? 90 : 0) + (s.성실 >= 76 && s.자율 >= 56 ? 80 : 0)
  const travel = local ? 36 : 156
  return { local, fee, aid, travel, total: fee + travel - aid }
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
  s.flags.finalists = null
  s.scoreFreeze = null
  s.flags.prayerOffered = false
  s.flags.submitted = false
  s.admission = ''
  s.repeatMode = mode
  s.repeatFee = repeatOptions[mode].fee
  s.flags.examBonus = 0
  s.flags.essay = 0
  s.flags.interview = 0
  s.flags.classUntil = -1
  s.flags.candidate = undefined
  s.plan = { lesson: 0, subject: chooseSubject(s), hobby: 0, drive: 0, intent: 0, pace: 1 }
  s.pledge = null
  s.행운 = Math.min(22, s.행운)
  s.due = []
  note(
    s,
    '다시 돌아온 3월',
    '기록은 그대로다. 올해는 ' +
      ['집에서', '관리형 독서실에서', '재수종합반에서', '기숙 학원에서'][mode] +
      ' 시작한다.',
    mode === 3 ? 17 : 1,
    true,
  )
}

const repeatOptions = [
  { title: '집에서 독학', fee: 0, info: '정규 수업료 없음 · 매달 직접 계획' },
  { title: '관리형 독서실', fee: 60, info: '정해진 등원 시간 · 자습실 자리' },
  { title: '재수종합반', fee: 135, info: '과목별 수업과 모의평가가 늘어난다' },
  { title: '기숙 학원', fee: 255, info: '원내 수업료 포함 · 외부 수업 제한 · 생활관 피로' },
]
// 원서 정보는 지원 시점에 고정한다. 수능 이후에는 실제 고사의 결과만 보탠다.
function freezeApplication(s) {
  const card = {}
  for (const i of s.picks) card[i] = earlyScore(s, colleges[i])
  return card
}
function regularHint(c) {
  const shares = subjectWeights[c.field].map((x) => Math.round(100 * x)).join('·')
  const scheme = {
    충실도: '수능 80 · 학업충실도 20',
    실기: '수능 60 · 실기 40',
    서류: '수능 90 · 서류 10',
    단계형: '1단계 수능 → 수능 85 · 서류 10 · 면접 5',
    수능: '수능 100',
  }
  return scheme[regularType(c)] + '%<br>국·수·사·과 ' + shares + ' · 영·한 감점'
}

function listFinalists(s) {
  return s.picks.filter((i) => {
    const c = colleges[i]
    if (!hasInterview(c) || eligibility(s, c)) return false
    const record = s.scoreFreeze?.[i] ?? earlyScore(s, c)
    return record >= c.bar - 7 + roll(s, '서류' + i) * 2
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
