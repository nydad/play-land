'use strict'
// 사는 동네는 통학과 고등학교 배정을 정하고, 사는 지역은 지역 학생 전형의 자격을 정한다.
const regions = [
  '수도권',
  '수도권',
  '수도권',
  '수도권',
  '대구 경북권',
  '부산 울산 경남권',
  '부산 울산 경남권',
  '수도권',
  '수도권',
  '충청권',
  '호남권',
]
const localCities = [
  '서울',
  '서울',
  '서울',
  '성남',
  '대구',
  '남해',
  '부산',
  '서울',
  '안양',
  '대전',
  '광주',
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
// 지원할 수 없으면 그 까닭을, 지원할 수 있으면 빈 글을 돌려준다.
function eligibility(s, c) {
  if (!c?.special) return ''
  const a = s.residences
  if (!a.length || a[0].turn > 48) return '중학교 기록이 없어요'
  const present = new Set(a.map((row) => row.turn))
  for (let t = 48; t <= Math.min(s.turn, 119); t++) if (!present.has(t)) return '사는 곳 기록이 끊겼어요'
  if (c.special === '농어촌 6년') {
    // 한 집에 함께 사는 부모와 아이. 학생만 전입하는 경우는 지원하지 않는다.
    if (!a.every((row) => row.area === 5 && row.school === 5)) return '중1부터 남해에 살아야 써요'
    return ''
  }
  const middle = a.filter((row) => row.turn < 84),
    high = a.filter((row) => row.turn >= 84)
  if (
    !middle.every((row) => regions[row.school] !== '수도권' && regions[row.area] === regions[row.school])
  )
    return '중학교를 지방에서 다녀야 써요'
  if (
    !high.every(
      (row) => regions[row.school] === regions[c.area] && regions[row.area] === regions[row.school],
    )
  )
    return regions[c.area] + ' 고등학교를 다녀야 써요'
  return ''
}
// 지금까지 산 기록으로 두 전형이 아직 열려 있는지 본다. why 는 지역 학생 전형이 닫힌 까닭이다.
function openTracks(rows) {
  const high = rows.filter((r) => r.turn >= 84).flatMap((r) => [regions[r.area], regions[r.school]])
  const why = rows.some((r) => r.turn < 84 && regions[r.area] === '수도권')
    ? '중학교를 수도권에서 다녔어요.'
    : high.includes('수도권')
      ? '고등학교를 수도권에서 다녔어요.'
      : new Set(high).size > 1
        ? '고등학교를 두 지역에서 다녔어요.'
        : ''
  return {
    local: !why,
    why,
    zone: high.at(-1) || '',
    farm: rows.every((r) => r.area === 5 && r.school === 5),
  }
}
function qualificationNotes(s) {
  const y = year(s)
  if (y < 4)
    return [
      '지방 의대와 약대에는 그 지역에서 자란 학생만 뽑는 자리가 따로 있어요(지역인재).',
      '중1 3월부터 고3 졸업까지 산 곳만 봐요. 초등학교 때 산 곳은 세지 않아요.',
      '중학교를 수도권에서 하루라도 다니면 그 자리에는 원서를 못 내요.',
    ]
  const { local, why, zone, farm } = openTracks(s.residences)
  return [
    '<b>지역 학생 전형(지역인재)</b> ' +
      (!local
        ? '못 써요. ' + why
        : y < 7
          ? '아직 쓸 수 있어요. 중학교를 지방에서 마치고, 고등학교 3년을 한 지역에서 다녀야 해요.'
          : zone + ' 대학에 쓸 수 있어요.' + (y < 10 ? ' 졸업할 때까지 이 지역에 살아야 해요.' : '')),
    '<b>농어촌 전형</b> ' +
      (farm
        ? y < 10
          ? '아직 쓸 수 있어요. 고3 졸업까지 남해에 살아야 해요.'
          : '쓸 수 있어요. 중1부터 고3까지 남해에서 살고 다녔어요.'
        : '못 써요. 중1부터 고3까지 남해에서 살고 다녀야 해요.'),
    y >= 10
      ? '졸업한 날까지만 봐요. 재수하는 동안 이사한 건 세지 않아요.'
      : local || farm
        ? '이사를 하면 자격이 사라질 수 있어요. 계약서에 도장 찍기 전에 여기를 봐요.'
        : '일반 전형은 어디에 살든 똑같이 쓸 수 있어요.',
  ]
}
// 이사 계약서 아래에 붙는 말. 학교가 어떻게 되는지, 잃는 전형이 있는지 도장 찍기 전에 알려 준다.
function moveConsequence(s, index) {
  const y = year(s),
    from = s.schoolArea ?? s.area,
    away = !nearby(from, index)
  const school =
    y >= 10
      ? '학교는 이미 졸업했어요.'
      : !s.school
        ? '다니는 학교가 바뀌어요. 고등학교도 이사한 동네에서 배정받아요.'
        : !away
          ? '학교는 그대로 다녀요.'
          : (y < 7 ? '배정받은 고등학교가 바뀌어요.' : '전학을 가야 해요.') +
            ' 새 학교는 ' +
            towns[index][5][0] +
            '예요.'
  // 지방으로 가는 이사가 자격을 만들어 주는 건 중1 3월 전까지다. 늦은 이사에 헛된 기대를 걸지 않게 적는다.
  const country = regions[s.area] === '수도권' && regions[index] !== '수도권',
    seats = [country && '지역 학생 전형(지역인재)', index === 5 && '농어촌 전형']
      .filter(Boolean)
      .join('과 ')
  if (y < 4) return school + (seats ? ' 중1부터 고3까지 여기 살면 ' + seats + '을 쓸 수 있어요.' : '')
  if (y >= 10 || !s.residences.length) return school
  const before = openTracks(s.residences),
    after = openTracks([
      ...s.residences,
      { turn: s.turn, area: index, school: y < 7 || away ? index : from },
    ])
  const lost = [
    before.local && !after.local && '지역 학생 전형(지역인재)',
    before.farm && !after.farm && '농어촌 전형',
  ].filter(Boolean)
  if (!lost.length)
    return school + (seats && !after.farm ? ' 중1 3월이 지나서 ' + seats + '은 못 써요.' : '')
  const ticket = s.registered != null && colleges[s.registered].special
  return (
    school +
    ' 이사하면 ' +
    lost.join('과 ') +
    '을 못 써요.' +
    (ticket ? ' 붙어 놓은 대학 등록도 취소돼요.' : '')
  )
}
function afterRelocation(s, index) {
  const home = towns[index][5],
    from = s.schoolArea ?? s.area
  if (s.school && year(s) < 10 && !nearby(from, index)) {
    s.schoolArea = index
    s.school = home[0]
    s.flags.lab = false
    // 입학 전에 이사하면 배정받은 학교만 바뀐다. 다니다 옮기면 전학이고, 살던 도시가 별명이 된다.
    const early = year(s) < 7
    note(
      s,
      early ? '고등학교가 바뀌었다' : '전학 첫날',
      tell(
        s,
        early
          ? '{아이}이/가 갈 고등학교가 {학교}으로/로 바뀌었다. 입학도 안 했는데 전학 서류부터 냈다. “나 학교 두 개 다닌 거야?”'
          : '{아이}이/가 {학교}으로/로 전학했다. 새 교복이 나오기도 전에 별명이 먼저 생겼다. ‘' +
              localCities[from] +
              '’. 딱 두 글자였다.',
      ),
      'gate',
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
      '이사하고 잃은 합격',
      colleges[s.registered].title +
        ' 등록이 취소됐다. 졸업할 때까지 그 지역에 살아야 하는 전형이었다. ' +
        '이사 계약서는 세 번 읽었는데 모집 요강은 한 번도 안 읽었다.',
      'paper',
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
  const d = datesFor(s)
  // '9.20~23' 을 '9월 20일~23일' 로 읽히게 바꾼다.
  const day = (text) => {
    const [m, days] = text.split('.')
    return m + '월 ' + days.split('~').join('일~') + '일'
  }
  return (
    '<details><summary>사는 곳과 원서, 입시 날짜</summary>' +
    noteBox(qualificationNotes(s).join('<br>'), 'post') +
    '<p class="small">아이만 주소를 옮기면 안 되냐고요? 안 돼요. 부모도 같이 살아야 하고, ' +
    '학교도 그 지역에서 다녀야 해요. 서류는 원서를 낼 때 한 번, 졸업한 뒤에 또 한 번 확인해요.</p>' +
    noteBox(
      '<b>' +
        d.year +
        '학년도 입시 날짜</b><br>수시 원서 ' +
        day(d.apply) +
        '<br>수능 ' +
        day(d.exam) +
        ', 성적표 ' +
        day(d.score) +
        '<br>수시 등록 ' +
        day(d.early) +
        ', 추가 합격 전화 ' +
        day(d.call) +
        '<br>정시 원서 ' +
        day(d.regular) +
        '<br>정시 등록 ' +
        day(d.register) +
        ', 추가 합격 전화 ' +
        day(d.wait) +
        '<br>빈자리 모집(추가모집) ' +
        day(d.extra),
      'tip',
    ) +
    '</details>'
  )
}
