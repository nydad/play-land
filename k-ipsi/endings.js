'use strict'
// 진학, 그 뒤의 일, 가족 관계, 부부의 생활은 각각 판정한다.
const endings = {
  home: [
    '우리 집 금요일',
    '집 앞 정류장에 닿으면 가족 대화방에 한 글자만 올린다. “밥?” 짧은 답이 두 개 올라오고, 누군가 수저를 세 벌 놓는다.',
  ],
  distance: [
    '택배 송장에 남은 안부',
    '설날 아침에야 안부가 왔다. 집에 갈 날짜는 아직 못 정했다고 했다. 반찬을 보내려고 적어 둔 주소 끝에 물음표가 남아 있다.',
  ],
  repair: [
    '요즘은 십 분씩',
    '한동안 성적 얘기밖에 못 했다. 지난달부터는 일요일마다 딱 십 분만 통화한다. 어제는 알람이 울려도 먼저 끊지 않았다.',
  ],
  breath: [
    '쉬었다 갈 수 있는 집',
    '한동안 쉬어도 될지 묻는 목소리가 떨렸다. 그날 셋이서 가장 먼저 지운 것은 냉장고에 붙어 있던 복귀 날짜였다.',
  ],
  uneven: [
    '한 사람에게 먼저',
    '먼저 소식을 들은 쪽이 다른 한 사람에게 전하려다 멈춘다. “네가 얘기할 때까지 기다릴게.” 저녁을 먹는 시간이 조금씩 길어진다.',
  ],
  separate: [
    '서로의 토요일',
    '매주 오던 아이가 이젠 한 달에 한 번 온다. 주말에 뭐 했냐고 물으면 며칠 뒤 제법 긴 사진 편지가 온다.',
  ],
  listener: [
    '내 편이던 뒷좌석',
    '어려운 일이 생긴 날이면 둘이 차에 오른다. 목적지는 없다. 예전 학원 앞을 지나면서야 오늘 있었던 일을 꺼낸다.',
  ],
}
function endingMetrics(s) {
  const rows = s.record.length
    ? s.record
    : [
        {
          trust: s.신뢰,
          other: s.다른신뢰,
          stress: s.스트레스,
          bond: s.부부,
          diligence: s.성실,
          drive: s.열정,
          tired: s.피로,
        },
      ]
  const blend = (k, v) =>
    round(mean(rows.map((r) => r[k])) * 0.4 + mean(rows.slice(-24).map((r) => r[k])) * 0.32 + v * 0.28)
  return {
    self: blend('trust', s.신뢰),
    partner: blend('other', s.다른신뢰),
    stress: blend('stress', s.스트레스),
    bond: blend('bond', s.부부),
    steady: blend('diligence', s.성실),
    spirit: blend('drive', s.열정),
    tired: blend('tired', s.피로),
  }
}
function relationshipEnding(s, m) {
  const warmth =
    (m.self + m.partner) / 2 +
    (m.bond - 60) * 0.14 -
    Math.min(9, s.broken * 1.7) -
    Math.max(0, m.stress - 44) * 0.22
  if (warmth < 43 || Math.max(m.self, m.partner) < 40) return 'distance'
  if (Math.abs(m.self - m.partner) > 30) return 'uneven'
  if (m.stress > 60 || m.tired > 69) return warmth >= 62 ? 'breath' : 'repair'
  if (warmth < 60) return 'repair'
  if (warmth >= 72 && s.history.filter((r) => r.driver === 0 || r.withMe > 0).length > 16)
    return 'listener'
  return warmth >= 73 ? 'home' : 'separate'
}
function careerEnding(s, c, m) {
  const t = s.temper,
    creative = s.history.filter((v) => v.hobby === 5).length + (s.flags.video || 0) * 1.5
  const story = s.history.filter((v) => v.hobby === 4).length
  const sports = s.history.filter((v) => v.hobby === 3).length
  const experiments = s.history.filter((v) => v.hobby === 2).length,
    match = c && c.field === mainTrack(s)
  const risk = roll(s, 'afterlife', 0)
  if (m.stress > 72 && m.spirit < 42)
    return [
      '속도를 늦춘 해',
      '남들이 다 잡은 기회를 놓칠까 불안했다. 한동안 쉬고 수영부터 배웠다. 요즘은 처음 해 본 일들을 한 줄씩 쓴다.',
      6,
    ]
  if (
    creative >= 13 &&
    m.steady >= 56 &&
    (s.표현 >= 65 || creative >= 22) &&
    risk < 0.49 + s.행운 * 0.003
  )
    return [
      '구독자 십만 번째 밤',
      '급식 먹고 촬영한 학교 방송부 영상부터였다. 아무도 안 보던 채널에 매주 한 편씩 올렸다. 처음 받은 광고비로 산 것은 편집용 의자와 가족용 마이크였다.',
      26,
    ]
  if (m.spirit < 37 && m.steady > 55)
    return [
      '남의 목표를 내려놓고',
      '주어진 일은 끝까지 해냈다. 이제야 마음에 남는 일을 찾아보겠다며 야간 강좌의 맨 앞자리로 갔다.',
      15,
    ]
  const practice = { creative, story, sports, experiments }
  // 하나의 예상 진로 밖에서 오래 해 온 일로 옮겨 가기도 한다.
  if (c && ['의예과', '치의예과', '한의예과', '약학과', '간호학', '초등교육'].includes(c.major))
    return workAfterSchool(s, c, m, practice)
  if (creative >= 13 && c?.major !== '콘텐츠제작' && c?.major !== '언론영상')
    return workingLives.콘텐츠제작[2]
  if (story > 11 && s.국어 > 76 && (!c || (story > 22 && c.major !== '국어국문')))
    return workingLives.국어국문[1]
  if (sports >= 10 && m.spirit > 60 && (!c || (sports >= 20 && c.major !== '체육교육')))
    return [
      '운동장의 저녁 반',
      '퇴근 후 아이들과 뛰기로 했다. 동네 생활체육 모임의 첫 규칙은 늦더라도 누구든 들어와도 된다는 것.',
      13,
    ]
  if (experiments >= 10 && m.steady >= 55 && (!c || (experiments > 20 && c.field !== 1)))
    return [
      '오늘도 시제품',
      '손바닥만 한 장치가 작동하는 순간, 작업실 단체 채팅에 동영상을 보냈다. 첫 댓글은 “이번에도 단위 썼지?”였다.',
      11,
    ]
  if (!c) {
    if (m.steady >= 56)
      return [
        '첫 월급의 쓰임',
        '직업 훈련을 마치고 현장에 들어갔다. 첫 급여명세서를 펼쳐 보고 자기가 좋아하는 일을 더 배울 돈부터 떼어 놓는다.',
        22,
      ]
    if (t.social && s.친구 >= 55)
      return [
        '둘이 빌린 가게',
        '학교 친구와 주말에만 여는 작은 가게를 빌렸다. 비가 온 첫날에는 손님이 둘뿐이었지만 둘 다 다음 주에 또 오겠다고 했다.',
        14,
      ]
    return [
      '진로를 묻는 대신',
      '정류장 앞 작은 가게에서 일을 시작했다. 올해는 무엇이 되고 싶은지보다 오늘 어떤 일이 재미있었는지부터 적는다.',
      12,
    ]
  }
  if (!match && s.자율 > 57)
    return [
      '원래 전공 옆에',
      '전공은 입학 때 그대로다. 하지만 매주 기다리는 건 다른 학과 수업이다. 두 분야를 묶은 졸업 작품에 이름을 올렸다.',
      8,
    ]
  return workAfterSchool(s, c, m, practice)
}
function epilogue(s, id) {
  const c = colleges[id],
    metrics = endingMetrics(s),
    tie = relationshipEnding(s, metrics)
  const [headline, body, place] = careerEnding(s, c, metrics)
  const duo =
    metrics.bond > 78
      ? '둘은 바쁘던 저녁 시간에 저녁 산책을 시작했다.'
      : metrics.bond < 43
        ? '당번표를 떼고 나서야 서로가 미뤄 온 일들을 듣기 시작했다.'
        : '한 사람은 요리를, 다른 한 사람은 오래 접어 둔 취미를 다시 시작했다.'
  const cost = c ? offerCosts(s, c) : null
  const memories = s.album.filter(
    (v, i) => i === 0 || i === Math.floor(s.album.length / 2) || i === s.album.length - 1,
  )
  const t = s.temper
  const signature =
    parents(s)[0] +
    '가 남긴 ' +
    (s.flags.memory || '낡은 가족 달력') +
    '. ' +
    s.name +
    '의 가방에 넣어 준 마지막 물건이다.'
  const echo =
    (t.social
      ? '일을 하다 막히면 먼저 사람부터 찾는다. 머릿속에 든 생각을 쏟아내다 중요한 걸 빠뜨리기도 한다.'
      : '회의 시간에는 말을 아낀다. 돌아오는 길에야 떠오른 답을 다음 날 메모로 건넨다.') +
    ' ' +
    (t.order
      ? '독립한 뒤에도 냉장고에는 작은 달력이 붙어 있다.'
      : '일정표엔 늘 새 계획이 들어갈 여백을 남겨 둔다.')
  const trait =
    vibe(s) +
    '에 가까운 모습. ' +
    (t.detail ? '작은 차이를 먼저 알아봤다.' : '연결되지 않던 두 가지를 함께 떠올렸다.') +
    ' ' +
    (t.reason ? '납득할 때까지 이유를 찾았다.' : '사람들의 표정부터 읽었다.') +
    ' ' +
    (t.sensitive ? '큰 소리가 가라앉을 때까지 한참 걸렸다.' : '낯선 곳에도 제법 금방 적응했다.')
  const origin = { seed: s.seed, name: s.name, family: { ...s.family }, rewind: s.rewind || '' }
  const counts = {
    pledges: s.pledges,
    broken: s.broken,
    rides: sum(s.history.map((h) => h.withMe || 0)),
  }
  if (s.history.every((h) => h.actions)) {
    const keys = s.history.flatMap((h) => h.actions)
    counts.listen = keys.filter((k) => k === 'listen').length
    counts.news = keys.filter((k) => k === 'success' || k === 'caution').length
    counts.agreed = s.history.filter((h) => h.agreed).length
  }
  return {
    id,
    metrics,
    origin,
    counts,
    chosen: applicationEcho(s, id),
    headline,
    body,
    place,
    tie,
    duo,
    memories,
    years: schoolYears(s),
    quote: lastWords(s, metrics),
    keepsakes: s.keepsakes,
    cost,
    signature,
    trait,
    echo,
    runId: [s.seed, s.turn, s.family.mom, s.family.girl, s.family.diff, s.edition || ''].join('-'),
    title: c ? c.title + ' 입학' : '대학 진학을 내려놓은 봄',
    description: c
      ? s.admission +
        ' · ' +
        (s.admission === '수시' ? c.kind : s.admission === '추가모집' ? '결원 선발' : c.group + '군') +
        ' · ' +
        (year(s) === 10 ? '한 번 더 도전한 해' : '졸업하던 해')
      : '원서를 접고 다음 일정을 직접 정했다.',
  }
}
function enroll(s, id) {
  if (
    s.end ||
    !(
      id === -1 ||
      (s.offers.includes(id) && s.registered === id && s.credits >= 192 && !eligibility(s, colleges[id]))
    )
  )
    return false
  s.end = epilogue(s, id)
  if (s.end.cost) {
    const net = s.현금 - s.end.cost.total
    s.end.loan = Math.max(0, -net)
    s.현금 = Math.max(0, net)
  }
  s.end.money = {
    cash: s.현금,
    deposit: s.보증금,
    debt: s.debt + (s.end.loan || 0),
    lessons: s.costs.학비,
    extra: s.costs.추가소득,
  }
  return true
}

// 월별 기록을 학년으로 묶어 현재 가족과 졸업 앨범 양쪽에서 사용한다.
function schoolYears(s) {
  const groups = []
  for (const row of s.record) {
    const id = Math.floor(row.turn / 12)
    if (!groups[id]) groups[id] = []
    groups[id].push(row)
  }
  return groups.flatMap((rows, n) => {
    const item = { label: grades[n], months: rows.length }
    for (const k of ['trust', 'other', 'bond', 'diligence', 'stress', 'tired', 'drive'])
      item[k] = Math.round(mean(rows.map((row) => row[k])))
    return [item]
  })
}
function lastWords(s, m) {
  const t = s.temper
  if (m.self < 36)
    return t.reason
      ? '“안부를 물을 땐, 내가 대답을 끝낼 때까지 조금만 기다려 줬으면 좋겠어.”'
      : '“지금도 번호가 뜨면 그날 무슨 얘길 들었는지부터 떠올라. 천천히 다시 시작하자.”'
  if (m.stress > 64 || m.tired > 70)
    return t.order
      ? '“다음에 만날 땐 계획표는 두고 나갈게. 별일 없이 먹던 저녁이 그립다.”'
      : '“내가 아무것도 안 해도 되던 날 기억나? 그날 하루만 더 있으면 좋겠어.”'
  if (s.broken > 4) return '“다음에 하자고 한 것 중에 못 한 거, 하나는 아직 생각나. 이번 일요일 어때?”'
  if (m.steady > 65 && m.self > 70)
    return t.social
      ? '“이번엔 내가 자리를 잡을게. 우리 셋이 같이 먹자. 얘기할 게 진짜 많아.”'
      : '“바빠도 금요일에 쓰던 짧은 메모는 안 빼먹었어. 집에 오면 냉장고부터 봐.”'
  if (m.bond >= 76)
    return '“두 사람이 늦은 밤 부엌에서 웃던 소리가 아직 기억나. 그날은 잠이 참 잘 왔어.”'
  if (m.self > 68 && s.keepsakes.some((r) => r.resolved === 'kept'))
    return '“우리가 봄에 한 약속 중에 지켰던 거 있잖아. 나도 요즘 그런 어른이 되고 싶어.”'
  return t.detail
    ? '“아직도 물병에 이름 쓴 종이가 붙어 있어. 지울까 하다 그냥 뒀어.”'
    : '“학원 끝나고 집에 올 때 하던 엉뚱한 얘기를 가끔 생각해. 다 기억하지?”'
}
const exampleLetters = [
  ['같은 의예과 · 우리 집 금요일', '진학에 힘쓰며 서로의 저녁도 지킨 집'],
  ['같은 의예과 · 오랜만의 연락', '성실하게 공부했지만 가족의 약속이 자주 어긋난 집'],
  ['대학 대신 · 첫 제작비', '매주 영상을 한 편씩 만들었던 집'],
]
// 비교 체험용으로 만든 이력. 첫 두 장은 동일한 아이·학과에 가족 기록만 바꾼다. 결말 문구는 본편과 같은 판정을 쓴다.
function exampleFamily(setup, index) {
  const z = makeFamily({ ...setup, random: false }, 115)
  const far = index === 1,
    creator = index === 2
  z.turn = 119
  clearMonth(z)
  z.sample = 'letters'
  z.example = index
  z.credits = 192
  z.admission = creator ? '' : '수시'
  z.registered = creator ? null : 0
  z.offers = creator ? [] : [0]
  z.성실 = 82
  z.열정 = 77
  z.표현 = 88
  z.과학 = 94
  z.자율 = 76
  z.interests = creator ? [5, 3, 6, 30] : [5, 3, 30, 6]
  z.현금 = 1890
  z.피로 = far ? 62 : 31
  z.스트레스 = far ? 68 : 24
  z.신뢰 = far ? 24 : 89
  z.부부 = far ? 39 : 86
  z.다른신뢰 = far ? 53 : 79
  z.broken = far ? 7 : 1
  z.flags.memory = '첫 합창 때 맨 앞줄에서 찍은 사진'
  z.flags.video = creator ? 5 : 0
  z.costs.학비 = creator ? 1250 : 4080
  z.costs.추가소득 = 670
  for (let turn = 0; turn < 119; turn++) {
    const elapsed = turn / 118
    const wave = Math.round(Math.sin(turn / 8) * 5)
    const soften = (a, b) => limit(a * (1 - elapsed) + b * elapsed + wave)
    z.record.push({
      turn,
      trust: soften(71, z.신뢰),
      other: soften(67, z.다른신뢰),
      bond: soften(71, z.부부),
      stress: soften(25, z.스트레스),
      tired: soften(18, z.피로),
      drive: soften(68, z.열정),
      diligence: soften(48, 82),
    })
    z.history.push({
      turn,
      hobby: creator && turn % 4 === 0 ? 5 : 0,
      driver: turn % 9 ? 2 : 0,
      withMe: turn % 9 ? 0 : 1,
    })
  }
  for (const [turn, title, body, place] of [
    [0, '첫 공연', '카메라를 흔들자 뒷줄에서 작은 손이 올라왔다.', 23],
    [
      51,
      creator ? '소리가 먼저인 영상' : '저녁 열 시의 엘리베이터',
      creator
        ? '수업이 끝난 복도를 혼자 걸으며 발자국 소리를 녹음했다.'
        : far
          ? '저녁을 같이 먹자던 말은 이번에도 지키지 못했다.'
          : '오늘 재미있었던 일은 현관까지 가는 동안 다섯 번이나 바뀌었다.',
      creator ? 26 : 21,
    ],
    [
      116,
      '수능 날',
      far
        ? '“잘 봤어.” 말이 끝나자 이어폰을 꽂았다.'
        : '“오늘은 우리 셋이 뭐 먹지?” 휴대폰을 들고 뛰어왔다.',
      28,
    ],
  ]) {
    z.turn = turn
    note(z, title, body, place, true)
  }
  z.turn = 119
  enroll(z, creator ? -1 : 0)
  return z
}
