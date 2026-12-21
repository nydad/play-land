'use strict'
// 생활권은 교통과 배정, 권역은 전형 자격에만 쓴다. 모든 지명과 학교는 가상이다.
const regions = [
  '수도권',
  '수도권',
  '수도권',
  '수도권',
  '대구·경북권',
  '부산·울산·경남권',
  '부산·울산·경남권',
  '수도권',
  '수도권',
  '충청권',
  '호남권',
]
const localCities = [
  '서울',
  '서울',
  '서울',
  '분하',
  '수림',
  '남해솔',
  '해오름',
  '서울',
  '안솔',
  '한밭',
  '빛고을',
]
const cityZone = (i) => localCities[i] === '서울'
const nearby = (a, b) => localCities[a] === localCities[b]
function recordLocation(s) {
  const t = s.turn
  if (t < 48 || t >= 120) return
  // 이사 직전까지의 사실을 지우지 않는다. 한 달 안에 바뀐 이력도 모두 보존한다.
  const school = t < 84 ? s.area : (s.schoolArea ?? s.area)
  const last = s.residences.at(-1)
  if (last?.turn === t && last.area === s.area && last.school === school) return
  s.residences.push({ turn: t, area: s.area, school })
}
function eligibility(s, c) {
  if (!c?.special) return ''
  const a = s.residences
  if (!a.length || a[0].turn > 48) return '중1 기록 확인'
  const present = new Set(a.map((row) => row.turn))
  for (let t = 48; t <= Math.min(s.turn, 119); t++) if (!present.has(t)) return '재학·거주 기록 확인'
  if (c.special === '농어촌 6년') {
    // 한 집에 함께 사는 부모와 아이. 학생만 전입하는 경우는 지원하지 않는다.
    if (!a.every((row) => row.area === 5 && row.school === 5)) return '농어촌 이력 불충족'
    return ''
  }
  const middle = a.filter((row) => row.turn < 84),
    high = a.filter((row) => row.turn >= 84)
  if (
    !middle.every((row) => regions[row.school] !== '수도권' && regions[row.area] === regions[row.school])
  )
    return '중학 이력 불충족'
  if (
    !high.every(
      (row) => regions[row.school] === regions[c.area] && regions[row.area] === regions[row.school],
    )
  )
    return '고교 권역 불충족'
  return ''
}
function qualificationNotes(s) {
  const middle = s.residences.filter((r) => r.turn < 84),
    hs = s.residences.filter((r) => r.turn >= 84)
  const urban = middle.some((t) => regions[t.area] === '수도권' || regions[t.school] !== regions[t.area])
  const farm = s.residences.every((row) => row.area === 5 && row.school === 5)
  const stage = year(s)
  const status =
    stage < 4
      ? '중1 3월부터 거주·재학 기록이 시작됩니다.'
      : (urban
          ? '비수도권 중학 전 과정 요건 미충족'
          : '중학 전 과정 요건 ' + (stage < 7 ? '확인 중' : '충족')) +
        ' · ' +
        (farm ? '농어촌 연속 거주 중' : '농어촌 6년형 미충족')
  const hsZones = [...new Set(hs.map((h) => regions[h.school]))]
  return [
    status,
    hs.length ? '고교 권역 ' + hsZones.join(' → ') : '고교 입학 전입니다.',
    stage >= 10 ? '졸업한 날까지의 기록만 봐요.' : '이사 전에 자격 변화를 먼저 확인하세요.',
  ]
}
function moveConsequence(s, index) {
  const transfer = s.school && !nearby(s.schoolArea ?? s.area, index) && year(s) < 10
  const current = year(s) >= 4 && year(s) < 10
  const disrupt =
    current &&
    ((s.area === 5 && index !== 5) ||
      (year(s) >= 7 && regions[s.area] !== regions[index]) ||
      (year(s) < 7 && regions[index] === '수도권' && regions[s.area] !== '수도권'))
  const transferInfo = transfer
    ? '가상 전학 상담을 거쳐 ' + towns[index][5][0] + '에서 이어서 공부합니다.'
    : s.school && year(s) < 10
      ? '같은 생활권의 학교를 유지합니다.'
      : '학교 배정을 보장하지 않습니다.'
  return (
    transferInfo + (disrupt ? ' 거주 요건이 끊기면 지역인재나 농어촌 지원·등록을 잃을 수 있습니다.' : '')
  )
}
function afterRelocation(s, index) {
  let home = towns[index][5]
  if (s.school && year(s) < 10 && !nearby(s.schoolArea ?? s.area, index)) {
    const old = s.school
    s.schoolArea = index
    s.school = home[0]
    s.flags.lab = false
    note(
      s,
      '학교를 옮기던 날',
      old + '에서 ' + s.school + '로 전학했다. 이어 들을 수업과 이미 들은 수업을 따로 확인했다.',
      5,
      true,
    )
  }
  s.commute = s.school
    ? home.includes(s.school)
      ? s.school === home[0]
        ? 12
        : 28
      : 48
    : index === 5
      ? 28
      : 12
  recordLocation(s)
  if (s.registered != null && eligibility(s, colleges[s.registered])) {
    note(
      s,
      '등록 자격 재확인',
      colleges[s.registered].title + ' 거주 요건이 끊겨 등록을 이어 갈 수 없다.',
      5,
      true,
    )
    s.registered = null
  }
}
const admissionDates = [
  {
    year: 2028,
    apply: '9.20~23',
    exam: '11.18',
    score: '12.10',
    early: '12.22~24',
    call: '12.26~30',
    regular: '1.3~6',
    register: '2.11~14',
    wait: '2.15~20',
    last: '2.21',
    extra: '2.22~29',
  },
  {
    year: 2029,
    apply: '9.18~21',
    exam: '11.16',
    score: '12.8',
    early: '12.20~22',
    call: '12.23~28',
    regular: '1.2~5',
    register: '2.7~9',
    wait: '2.14~19',
    last: '2.20',
    extra: '2.21~28',
  },
]
const datesFor = (s) => admissionDates[year(s) >= 10 ? 1 : 0]
function districtBox(s) {
  const d = datesFor(s),
    [a, b, c] = qualificationNotes(s)
  return (
    '<details><summary>거주 이력 · 특별전형 · 입시 일정</summary>' +
    noteBox(a + '<br>' + b + '<br>' + c, 'post') +
    '<p class="small">우리 집은 모두 함께 삽니다. 의약계열 지역인재는 중학교 내내 비수도권 학교와 해당 지역 거주, 고교 내내 대학 권역의 학교와 거주를 확인해요. 농어촌 6년형은 중·고교 재학과 학생·부모 거주가 모두 물안리에서 연속되어야 해요. 졸업까지 다시 확인합니다.</p>' +
    '<small>지역의사선발, 학교장 추천, 농어촌 12년형은 별도 기준입니다. 이 게임에서는 가상 지역인재·농어촌 6년 카드만 이력으로 판단합니다.</small>' +
    noteBox(
      '<b>가족 달력 · ' +
        d.year +
        '학년도 사례</b><br>수시 접수 ' +
        d.apply +
        ' 중 3일 이상<br>수능 ' +
        d.exam +
        ' → 성적 ' +
        d.score +
        '<br>수시 등록 ' +
        d.early +
        ' → 충원 통보 ' +
        d.call +
        '<br>정시 접수 ' +
        d.regular +
        ' 중 3일 이상<br>정시 등록 ' +
        d.register +
        ' → 충원 통보 ' +
        d.wait +
        '<br>추가모집 ' +
        d.extra,
      'tip',
    ) +
    '</details>'
  )
}
