'use strict'
// 월초 사건 → 생활·학교 결정 → 월말 결산 순서. 같은 달에 사건이 겹쳐도 앞선 결정을 버리지 않는다.
const stageLocations = [
  23, 16, 2, 10, 4, 10, 13, 21, 3, 15, 21, 11, 16, 16, 21, 1, 2, 23, 10, 1, 3, 2, 2, 2, 13, 14, 5, 21, 2,
  11, 2, 2, 2, 23, 22, 3, 21, 1, 5, 22, 21, 6, 5, 5, 1, 7,
]
const leads = [
  [
    '봄학기 작은 설명회',
    '같은 반 부모가 학교 선택과목 설명회 얘기를 해 줬어. 토요일에 갈까?',
    5,
    '부모시간+4 자율+2 집중+2',
    '성실+2',
    '지역 교육청 자료집에 학교별 개설표가 있었다.',
    '전화로 자료 신청만 했다.',
  ],
  [
    '인기 반에 빈자리 하나',
    '오늘 안에 등록하면 된대. 체험부터 해 볼까? 단톡방 얘기라 아직 확인은 못 했어.',
    3,
    '현금-8 피로+4 수학+1',
    '스트레스-3',
    '한 수업을 들었다. 모르는 단어를 따로 적어 왔다.',
    '자기 속도에 맞는 반을 더 둘러보기로 했다.',
  ],
  [
    '독서 모임 첫 자리',
    '도서관에서 부모가 번갈아 진행하는 모임을 만든대. 시간 낼 수 있을까?',
    15,
    '부모시간+5 국어+1 친구+3',
    '자율+2',
    '친구들과 같은 책을 읽고도 다른 말을 하는 게 신기했단다.',
    '대신 참여 도서 목록만 받았다.',
  ],
  [
    '강의 잘한다는 분',
    '개인 과외를 소개받았어. 첫 상담 비용이 든다는데 한 번 만나 볼까?',
    10,
    '현금-5 부모시간+2 열정+3',
    '부부+2',
    '칠판보다 질문을 받아 주는 방식이 눈에 들어왔다.',
    '우선 지금 선생님께 막히는 단원을 물어보기로 했다.',
  ],
  [
    '아는 집의 작년 원서표',
    '작년 이 점수로 붙었다면서 추천해 준 전형이 있어. 올해도 같을까?',
    21,
    '부모시간+3 집중+4 자율+1',
    '부부+3',
    '모집단위와 최저 조건을 대조해 보니 학과가 달랐다.',
    '지난해 사례로 아이를 재촉하지 않기로 했다.',
  ],
  [
    '주말 공동 셔틀',
    '근처 가족끼리 돌아가며 픽업하재. 우리 쪽만 매번 늦게 끝나면 어떡하지?',
    7,
    '부모시간+4 배우자+6 부부+3',
    '예민-3',
    '운전 당번인 주와 일찍 쉴 수 있는 주를 나눴다.',
    '이번에는 우리 식구 시간표부터 안정시키기로 했다.',
  ],
  [
    '새로 생긴 무료 특강',
    '학교 선생님이 주말에 진로 체험 자리가 남는다고 했대. 아이한테 먼저 물어볼까?',
    11,
    '시간+3 과학+1 의약+2',
    '친구+2',
    '들고 온 팸플릿에 질문 표시가 세 개다.',
    '친구들과 약속한 시간이 더 소중하다고 했다.',
  ],
  [
    '중고 문제집 묶음',
    '주민 모임에서 교재를 나눠 준대. 올해 교육과정과 맞는지 한번 볼까?',
    0,
    '부모시간+2 성실+2 현금+2',
    '피로-2',
    '필요한 판본만 골라 교재 예산 2만 원을 아꼈다.',
    '책꽂이에 아직 해결하지 못한 문제집부터 보였다.',
  ],
  [
    '마을 체육관 여름반',
    '동네 체육관에 생존수영을 낯설어하는 아이를 위한 적응반이 있대. 같이 물어볼까?',
    13,
    '현금-3 부모시간+2 피로-5',
    '자율+2',
    '기다리는 내내 힘을 주던 발가락이 풀렸다. 다음번엔 물가에 조금 더 오래 있고 싶단다.',
    '방금 학교에서 받은 수업 안내를 함께 읽었다.',
    0,
    3,
  ],
  [
    '현관 앞 귀가 짝',
    '같은 아파트 친구와 번갈아 데려다주재. 하교 시간이 달라도 괜찮을까?',
    16,
    '부모시간+4 친구+5 부부+2',
    '예민-3',
    '다른 날에는 누가 데려오는지 아이들 손에도 작은 표를 하나씩 쥐여 줬다.',
    '가끔 하교 시간이 달라져 지금 방식대로 만나기로 했다.',
    0,
    3,
  ],
  [
    '달력에 없는 임시 휴업일',
    '개교기념일에 학교 안 돌봄이 열리는지 단체방에서 말이 달라. 확인해 볼까?',
    21,
    '부모시간+2 배우자+4',
    '부모시간+4 신뢰+3',
    '대상이 정해져 있어서 먼저 신청해야 했다. 사정을 공유하고 대기 명단도 확인했다.',
    '그날만은 미리 반차를 내고 함께 먹을 점심을 골랐다.',
    0,
    3,
  ],
  [
    '자유학기 공방 추첨',
    '희망자가 많아 공방 반은 추첨한대. 떨어지면 어떤 활동이 좋은지 물어볼까?',
    5,
    '시간+2 자율+4 표현+1',
    '신뢰+2',
    '아이에게 두 번째 희망을 물어보니 생각도 못 한 라디오 방송 이야기가 나왔다.',
    '친구들과 상의하고 학교에서 직접 정하겠단다.',
    4,
    4,
  ],
  [
    '축제 날과 레벨 테스트',
    '다른 중학교는 시험 끝난 주에 진단을 본대. 우리 학교는 축제랑 겹치는데 시간을 바꿀 수 있을까?',
    23,
    '부모시간+2 열정+3',
    '친구+3',
    '선생님이 다른 학교의 시험 주간도 받아 적더니 다음 회차를 안내했다.',
    '“이번엔 축제를 끝까지 보고 싶어.” 참가 신청서에 직접 이름을 적었다.',
    4,
    6,
  ],
  [
    '고등학교 수업 공개일',
    '학교 설명회에만 가지 말고 실제 수업하는 걸 보러 가 보재. 평일 오후야.',
    2,
    '부모시간+5 자율+3 열정+2',
    '부부+2',
    '질문이 오가는 시간을 보자 어떤 수업에 들어가고 싶은지 감이 잡혔다.',
    '아이와 함께 집에서 학교 교육과정표를 펴 보기로 했다.',
    5,
    6,
  ],
  [
    '공동교육과정 장비 점검',
    '헤드셋 대여가 된대. 집에서 실시간 수업을 들을 때 필요한 장비부터 확인해 볼까?',
    10,
    '부모시간+2 집중+3 자율+3',
    '피로-4',
    '소리가 안 들렸던 건 선이 빠져서였다. 다음 주에 일찍 접속해 보기로 했다.',
    '교내의 학습 공간을 확인해 두고 그날은 일찍 잤다.',
    7,
    8,
  ],
  [
    '공공 대입 상담 주간',
    '학교 밖에서도 선생님께 전화로 원서 상담을 받을 수 있대. 질문을 정리해 볼까?',
    5,
    '부모시간+3 표현+1 예민-5',
    '신뢰+2',
    '“학과가 둘인데 최저가 같은가요?” 먼저 말문을 연 쪽은 아이였다.',
    '학교 상담 때 먼저 물어보겠다고 메모장을 꺼냈다.',
    8,
    10,
  ],
]
function arcAt(s) {
  const y = year(s),
    m = month(s),
    timing = roll(s, 'curve')
  if (s.turn === 0) return null
  if (s.turn === 27 && !s.seen.camera) return 'camera'
  if (s.turn === 52 && roll(s, 'complexion', 0) <= 0.85 && !s.seen.acne) return 'acne'
  if (s.turn === 61 && !s.seen.crush) return roll(s, 'affection', 0) > 0.82 ? 'friendOnly' : 'crush'
  if (s.turn === 66 && roll(s, 'smoke', 0) < 0.08) return 'smoke'
  if (!s.seen.spat && (s.부부 < 50 || s.spouse.streak >= 3 || s.예민 >= 59)) return 'spat'
  if (!s.seen.work && s.costs.추가소득 >= 105) return 'work'
  if (!s.seen.wish && (s.broken >= 2 || s.신뢰 < 45 || s.피로 > 85)) return 'wish'
  const anchors = {
    1: 'elder',
    7: 'reading',
    14: 'team',
    21: 'career',
    27: 'camera',
    34: 'loan',
    38: 'bus',
    43: 'health',
    49: 'path',
    52: 'acne',
    57: 'social',
    61: 'crush',
    66: 'peer',
    73: 'club',
    79: 'switch',
    87: 'course',
    93: 'prep',
    99: 'bus',
    103: 'prep',
    121: 'mature',
    124: 'dorm',
  }
  if (s.turn === 124 && s.repeatMode !== 3) return null
  if (s.turn === 52 && roll(s, 'complexion', 0) > 0.85) return 'health'
  const arc = anchors[s.turn]
  if (
    arc &&
    !s.seen[arc] &&
    (['acne', 'crush', 'career', 'camera', 'peer', 'mature', 'dorm'].includes(arc) || timing < 0.64)
  )
    return arc
  return null
}
function queueKey(s, k, delay = 0) {
  if (k === 'dateResolve') k = roll(s, 'ourFuture') < 0.46 ? 'part' : 'stay'
  const item = Object.hasOwn(branches, k) ? { kind: 'event', source: 'arc', id: k } : { kind: k }
  if (delay > 0) {
    s.due.push({ turn: s.turn + delay, ...item })
    return
  }
  s.queue.push(item)
}
function dynamicArticle(s) {
  const suitable = leads
    .map((r, i) => i)
    .filter(
      (i) =>
        year(s) >= (leads[i][7] ?? (i === 4 ? 8 : i === 0 ? 5 : 0)) &&
        year(s) <= (leads[i][8] ?? (i === 0 ? 8 : 10)) &&
        s.flags.lastTip !== i,
    )
  const ids = suitable.filter((i) => !s.seen['tip' + i])
  const id = pickOne(s, 'tip', ids.length ? ids : suitable)
  return { kind: 'event', source: 'tip', id }
}
function issueMonth(s) {
  s.queue = []
  clearMonth(s)
  const y = year(s),
    m = month(s)
  if (y === 9 && m === 2) newMagnet(s, null)
  if (y >= 9 && m === 2) {
    if (s.admission === '정시') s.queue.push({ kind: 'decisions', regular: true })
    else s.queue.push({ kind: 'end' })
    return
  }
  const due = s.due
    .filter((e) => e.turn <= s.turn)
    .map((e) =>
      e.id === 'dateResolve' ? { ...e, id: roll(s, 'ourFuture') < 0.46 ? 'part' : 'stay' } : e,
    )
  s.due = s.due.filter((e) => e.turn > s.turn)
  s.queue.push(...due)
  const remembered = finishPromise(s),
    echo = memoryEcho(s)
  if (remembered) s.queue.push(remembered)
  if (echo) s.queue.push(echo)
  if (s.holiday?.turn === s.turn) s.queue.push({ kind: 'holidayResult' })
  if (y >= 9 && m === 10) {
    s.flags.finalists = listFinalists(s)
    if (s.picks.some((id) => hasInterview(colleges[id]))) s.queue.push({ kind: 'shortlist' })
  }
  const id = stories.findIndex((r) => r[0] === grades[y] && +r[1] === m)
  if (id >= 0) {
    const skipInterview =
      y === 9 &&
      m === 10 &&
      !(
        s.picks.some((i) => eligibleForTest(s, i) && colleges[i].kind === '종합') &&
        s.picks.some((i) => eligibleForTest(s, i) && colleges[i].kind === '논술')
      )
    if (!skipInterview) s.queue.push({ kind: 'event', source: 'base', id })
  }
  const arc = arcAt(s)
  if (arc && !s.seen[arc]) queueKey(s, arc)
  const tip =
    s.flags.info === s.turn ||
    (s.turn > 0 &&
      !s.queue.length &&
      s.partner.label === '진학 정보 찾기' &&
      roll(s, 'news') < 0.17 &&
      s.turn - (s.flags.lastLead ?? -4) > 3)
  if (tip) {
    s.queue.push(dynamicArticle(s))
    s.flags.lastLead = s.turn
  }
  // 재수는 고정 원서·시험 일정과 일상 사이에 비는 달이 없다.
  // 일상끼리만 간격을 둔다. 수능 뒤에 ‘첫 휴일’이나 접수 이야기가 나오지 않게 한다.
  const repeat = y === 10
  const hasGap = s.turn - (repeat ? (s.flags.lastRepeatDay ?? -4) : s.lastEvent) > 1
  const openForDay = !repeat || [5, 7, 9].includes(m)
  if (
    !s.queue.length &&
    hasGap &&
    openForDay &&
    roll(s, 'chance') < (repeat ? 0.76 : y === 9 ? 0.34 : 0.57)
  ) {
    const pool = everyday
      .map((r, i) => [+r[0], i])
      .filter(
        ([stage, i]) =>
          stage === (repeat ? 4 : y < 2 ? 0 : y < 4 ? 1 : y < 7 ? 2 : 3) &&
          !s.seen['life' + i] &&
          (!repeat || !((i === 72 && m !== 5) || (i === 74 && m === 7) || (i === 77 && m === 5))),
      )
    if (pool.length) {
      s.queue.push({ kind: 'event', source: 'day', id: pickOne(s, 'day', pool)[1] })
      if (repeat) s.flags.lastRepeatDay = s.turn
    }
  }
  const task = (kind) => s.queue.push({ kind })
  if ([1, 6].includes(s.turn)) task('care')
  if (y < 9 && [7, 12].includes(m)) task('holiday')
  if (y === 6 && m === 12) task('school')
  if (y === 9 && m === 5) task('recommend')
  if (y === 6 && m === 2) task('placement')
  if (y < 9 && m === 2 && !s.keepsakes.some((r) => r.grade === y)) task('keep')
  if ((y === 4 && m === 4) || (y === 7 && m === 3)) task('dream')
  if ((y === 5 && m === 5) || (y === 8 && m === 4)) task('rubric')
  if (y === 7 && m === 6) task('experiment')
  if ([7, 8].includes(y) && m === 9) task('course')
  if ([7, 8, 9].includes(y) && [7, 12].includes(m)) task('term')
  if ((y === 7 && m === 11) || (y === 8 && m === 12)) task('rush')
  if (y >= 9) {
    if (m === 6 || m === 8) task('mock')
    if (m === 8) task('rush')
    if (m === 9) task('apply')
    if (m === 10) {
      task('pray')
      s.flags.prayerOffered = false
    }
    if (m === 11) {
      task('exam')
      if (s.picks.some((i) => eligibleForTest(s, i) && colleges[i].kind === '종합')) task('interview')
      if (s.picks.some((i) => eligibleForTest(s, i) && colleges[i].kind === '논술')) task('essay')
      if (s.picks.some((i) => colleges[i].kind === '실기')) task('audition')
    }
    if (m === 12) task('decisions')
    if (m === 1 && !s.offers.length) task('regular')
  }
  if (s.queue.length) s.lastEvent = s.turn
}
function imageMode(id, body) {
  if (['crush', 'letters', 'dateExam', 'dates', 'stay'].includes(id)) return 'shy'
  if (['wish', 'social', 'switch'].includes(id)) return 'crossed'
  if (
    ['tutor', 'switch2', 'cut', 'reading', 'prep', 'tutor2'].includes(id) ||
    /성적표|풀이|재측정|문제집|수학 노트|학습지|문장제|구구단|채점표/.test(body)
  )
    return 'focus'
  if (
    [
      'acne',
      'smoke',
      'social',
      'part',
      'wish',
      'health',
      'spat',
      'peer',
      'switch',
      'smokeHelp',
      'club',
      'reconcile',
      'makeup',
    ].includes(id)
  )
    return 'quiet'
  if (
    [
      'photo',
      'cinema',
      'crush',
      'friendOnly',
      'stay',
      'dates',
      'author',
      'team2',
      'tutor2',
      'club2',
      'elder2',
      'promotion',
    ].includes(id)
  )
    return 'cheer'
  return /속상|어렵|눈물|고민|긴장|걱정|피곤|잠들|아프|서운|배가 아|힘들|아파|걸려|놀릴/.test(body)
    ? 'quiet'
    : 'kids'
}
function article(s, item) {
  const { source, id } = item
  if (source === 'tip') {
    const [title, text, place, fxA, fxB] = leads[id]
    return {
      title,
      text: '“' + text + '”',
      place,
      who: 'partnerOnly',
      mood: 'kids',
      options: [
        [id === 4 ? '올해 기준을 확인한다' : '해 보자', fxA],
        ['이번엔 넘어가자', fxB],
      ],
    }
  }
  const row = source === 'base' ? stories[id] : source === 'day' ? everyday[id] : branches[id]
  let [, place, title, text, a, fx, b, fy, nextA, nextB] = row
  if (source === 'day' && id === 72 && s.repeatMode !== 3) place = 0
  if (source === 'day' && id === 74 && s.repeatMode === 3)
    text = '정기 외출 날, 동창이 축제에 초대했다. 만나는 게 반갑고 또 겁난다.'
  if (source === 'day' && id === 75 && s.repeatMode === 3) b = '외출 때 가족과 밥 먹기'
  if (source === 'base') {
    place = stageLocations[id]
    if (id === 2) {
      const covered = Math.min(remainingCare(s), 7)
      a = '학교 바둑반 · 이용권 ' + covered + '만'
      fx = (covered < 7 ? '현금-' + (7 - covered) + ' ' : '') + '수리+2'
      text += ' 목요일 바둑반 수강료는 7만 원이다.'
    }
    if (id === 24)
      text = '한 곳은 아침에 가깝고 다른 곳은 선택과목이 많다. 등굣길과 수업표가 자꾸 마음에 걸린다.'
    if (id === 31 && s.plan.lesson !== 2) {
      text = '수행평가 순서가 바뀌어 하교가 늦어질 수 있단다. 시간표에 이미 잡힌 저녁 약속과 겹친다.'
      a = '저녁 약속 시간 바꾸기'
      b = '오늘만 저녁 일정 비우기'
    }
    if (id === 32 && mainTrack(s) !== 1)
      text =
        '친구가 고른 과목은 석차가 안 나온대. 그런데 나는 ' +
        ['사회문화', '물리학', '생명과학', '문학'][mainTrack(s)] +
        '에 더 마음이 가.'
    if (id === 34 && !s.crossTerms.length)
      text =
        '공동교육과정 안내를 보니 거점학교 수업이 끝나면 마지막 마을버스가 떠난다. 신청 전에 귀가 방법부터 알아볼까?'
    if (id === 35 && s.area === 5)
      text = '읍내 자습실에는 창가 자리만 남았다. 집에서는 고양이가 자꾸 책상에 올라온다.'
  }
  if (id === 'bus' && ![1, 3].includes(s.plan.lesson))
    text =
      '다음 달 들어가 볼 반의 시간표를 받아 왔다. 끝나고 정류장까지 걸으면 막차까지 6분밖에 안 남는다.'
  if (id === 'acne' && [1, 2, 3].includes(s.plan.lesson)) text += ' 공교롭게도 빈 시간은 수업과 겹친다.'
  if (id === 'tutor' && year(s) >= 7)
    text =
      '과외 선생님이 멈춰 섰다. “인원이 다른 두 반이잖아. 그런데 넌 왜 셋으로 나눴어?” 아이가 종이에 세 칸을 그린다.'
  if (id === 'smoke' && s.신뢰 < 45)
    text =
      '생활교육 담당 선생님이 흡연 사실을 확인했다고 한다. 아이가 문을 닫으며 한마디 한다. “어차피 날 안 믿잖아.”'
  if (source === 'base' && id === 0)
    text =
      '“' + parents(s)[0] + ', 합창할 때 나 보일까? 맨 뒷줄인데.” 토요일 대체 근무와 첫 공연이 겹쳤다.'
  if (
    [
      'loan',
      'career',
      'spat',
      'promotion',
      'work',
      'partnerJob',
      'second',
      'career2',
      'reconcile',
    ].includes(id)
  )
    return {
      title,
      text,
      place: +place,
      mood: id === 'spat' ? 'quiet' : 'kids',
      who: 'parents',
      upset: id === 'spat',
      options: [
        [a, fx, nextA],
        [b, fy, nextB],
      ],
    }
  const teacher = +place === 5 || id === 'health'
  const friend = year(s) >= 4 && [6, 14].includes(+place) && !['part', 'dateFuture'].includes(id)
  return {
    title,
    text,
    place: +place,
    mood: imageMode(id, text),
    who: teacher ? 'teacher' : id === 'tutor' || id === 'tutor2' ? 'tutor' : friend ? 'friend' : 'self',
    options: [
      [a, fx, nextA],
      [b, fy, nextB],
    ],
  }
}
// 기질은 행동에 드는 노력과 얻는 힘을 모두 바꾼다. 다음 대사와 분리해 장면에 없는 행동을 지어내지 않는다.
function responseEffect(s, e, index) {
  const t = s.temper,
    what = e.options[index][0]
  if (e.who === 'parents') return ''
  if (/발표|연습|물어|상담|질문|직접 묻|함께|친구|만나|공연/.test(what))
    return t.social ? '열정+2 집중-1' : '표현+1 피로+2'
  if (/고친|과정|확인|조건|정하|점검|순서|계획|일정|절차|정리|표시/.test(what))
    return t.order ? '집중+2 스트레스+1' : '자율+1 피로+1'
  if (/그리|자체|다른|함께 검색|해석|만들/.test(what)) return t.detail ? '집중+2' : '표현+1'
  if (/쉬|산책|위로|듣|안아/.test(what)) return t.sensitive ? '스트레스-3' : '피로-2'
  if (roll(s, 'reply-' + e.title) < 0.28) return t.sensitive ? '스트레스+2' : '피로-2'
  return t.reason ? (index ? '성실+1' : '자율+1') : index ? '신뢰+1' : '친구+1'
}
function chooseArticle(s, item, index) {
  const e = article(s, item),
    [pick, fx, next] = e.options[index],
    key = item.id
  if (key === 'loan' && !index && s.현금 < 80) return null
  let after = {
    base: baseReplies[key],
    day: dayReplies[key],
    arc: privateLines[key] || sequelReplies[key],
  }[item.source]?.[index]
  let bonus = responseEffect(s, e, index)
  if (item.source === 'tip') {
    s.flags.lastTip = key
    after = leads[key][index ? 6 : 5]
    bonus = index ? '부부+1' : '부부+3'
    if (
      !index &&
      [1, 2, 3, 5, 6, 8, 9, 11, 13].includes(key) &&
      !(s.flags.checked >= s.turn) &&
      roll(s, 'oldTip') < 0.27
    ) {
      after = '전화를 해 보니 지난달에 끝난 모집이었다. 배우자와 다음부터는 날짜부터 확인하기로 했다.'
      bonus = '예민+4'
      s.seen['tip' + key] = true
      applyEffects(s, bonus)
      note(s, e.title, after, e.place)
      return { body: after, effect: bonus }
    }
    s.seen['tip' + key] = true
  }
  if (item.source === 'day') {
    s.seen['life' + key] = true
    if (+everyday[key][1] === 26) s.flags.video = (s.flags.video || 0) + 1
  }
  if (item.source === 'base') {
    if (!key) {
      s.flags.memory = index ? '근무 뒤 같이 본 공연 영상' : '첫 합창 때 맨 앞줄에서 찍은 사진'
    }
    if (key === 2 && !index) {
      const used = Math.min(7, remainingCare(s))
      s.careUsed = (s.careUsed || 0) + used
      s.costs.학비 += 7 - used
    }
    if (key === 29) s.flags.experiment = index ? 'explain' : 'control'
    if (key === 39 && !index) {
      s.flags.skipExam = true
      s.queue.splice(1, 0, { kind: 'clash' })
    }
  }
  if (item.source === 'arc') {
    s.seen[key] = true
    if (key === 'loan') {
      if (index) s.flags.bump = s.turn + 3
      else {
        s.보증금 += 80
        s.현금 -= 80
      }
      after = index ? '네 달 동안 주거비가 3만 원씩 오른다.' : '통장의 80만 원이 보증금으로 옮겨 갔다.'
      bonus = ''
    }
    if (key === 'promotion') s.salary[0] += 22
    if (key === 'partnerJob') s.flags.partnerJob = s.turn + 1
    if (key === 'camera' || key === 'cut' || key === 'cinema') s.flags.video = (s.flags.video || 0) + 1
    if (key === 'dates') s.flags.dateUntil = s.turn + 12
    if (key === 'part') s.flags.dateUntil = -1
    if (key === 'course2') s.portfolio += 1
    if (key === 'health') {
      s.flags.schoolMiss = 1
      after = '학교에 상황을 알렸다. 이번 수업의 인정 절차는 교과별 계획에 따라 따로 안내받았다.'
    }
    if (key === 'acne') {
      s.flags.clinicNext = !!index
      bonus = '스트레스+6'
      after = '“일단 같이 가 줘.” 시간표를 꺼내자 아이가 두 군데에 동그라미를 쳤다.'
    }
    if (key === 'smoke') {
      bonus = '스트레스+5'
      after = '휴대폰을 내려두고 마주 앉았다. 학교의 생활지도 절차와 가정의 대화는 따로 진행된다.'
    }
    if (privateLines[key]) {
      after = privateLines[key][index]
      bonus = s.temper.reason ? (index ? '자율+1' : '신뢰+1') : index ? '신뢰+1' : '스트레스-1'
    }
  }
  if (!after) throw Error('빠진 대사 ' + item.source + '/' + key)
  const effect = fx + ' ' + bonus
  applyEffects(s, effect)
  if (next) {
    const [delay, k] = next.split(':')
    if (+delay > 0) s.due.push({ turn: s.turn + +delay, kind: 'event', source: 'arc', id: k })
    else s.queue.splice(1, 0, { kind: k })
  }
  note(
    s,
    e.title,
    pick + ' · ' + after,
    e.place,
    item.source === 'arc' || (item.source === 'base' && [0, 15, 29, 40].includes(key)),
  )
  return { body: after, effect }
}
const privateLines = {
  smokeHelp: [
    '교문에서 기다리니 아이가 먼저 우산 안으로 들어왔다.',
    '그 자리에서 다음 상담 날짜를 직접 정했다.',
  ],
  smokeLater: [
    '“그럼 다음에도 전화해도 돼?” 연락처 맨 위에 두 사람 이름이 올라갔다.',
    '한 블록 더 걸었지만 마음은 가벼웠다.',
  ],
  peer: [
    '“한마디 하고 그냥 가도 되는구나.” 짧은 말이 한결 편하단다.',
    '믿을 수 있는 친구 한 명과 선생님 한 분의 이름을 종이에 적었다.',
  ],
  part: [
    '방문 앞에 빈 접시가 나와 있었다. 쪽지에는 짧게 고맙다고 적혀 있었다.',
    '한참 뒤 양말을 신은 채 현관으로 따라왔다.',
  ],
  social: [
    '아이와 합의한 사람에게만 상황을 공유했다.',
    '조용한 자리에서 원하지 않는 사진임을 분명히 알렸다.',
  ],
  social2: [
    '아이의 첫 문장을 서두르지 않고 기다렸다.',
    '상담이 끝날 무렵 아이가 들어와도 된다고 손짓했다.',
  ],
  mirror: [
    '“친구 엄마랑도 얘기 안 하기다.” 새끼손가락을 내민다.',
    '궁금한 걸 두 개 적고 나서 스스로 공책을 덮었다.',
  ],
  photo: ['나란히 찍은 두 사람 밑에 오늘 날짜를 적었다.', '좋아하는 책 사이에 사진을 끼워 놓았다.'],
  crush: [
    '“급식에서 내가 못 먹는 거, 걔는 기억하더라.”',
    '몇 분 뒤 “이거 진짜 비밀이야” 하며 더 가까이 온다.',
  ],
  letters: ['이번에는 몇 번 지워도 끝까지 기다려 줬다.', '전송 버튼을 누를지 말지 스스로 정했다.'],
  dateExam: ['늦게 답해도 괜찮다고 서로 말해 두었다.', '상대가 시험을 망칠까 자기도 걱정됐다고 했다.'],
  dates: [
    '영화 제목보다 집에 오는 길 이야기가 더 길었다.',
    '영화 대신 짧은 산책을 골랐다. 정류장까지 함께 걸었단다.',
  ],
  stay: ['둘의 시험표에는 같은 날에 작게 별이 그려져 있었다.', '늦지 않게 버스를 탔다는 문자가 왔다.'],
  dateFuture: [
    '마침내 둘이 먼저 이야기를 해 보겠단다.',
    '가방에 달린 뱃지를 만지작거리다 고개를 끄덕였다.',
  ],
  friendOnly: [
    '바로 괜찮아지지는 않았지만 내일 인사는 할 수 있겠단다.',
    '“솔직하게 말해 줘서 고맙다고 하려고.”',
  ],
  spat: ['배우자가 당번표를 다시 썼다. 다른 색도 조금씩 보인다.', '셔틀이 다니지 않는 금요일만 남았다.'],
  reconcile: [
    '아이는 그날부터 저녁 다시 먹자고 두 사람을 불렀다.',
    '한 사람은 물기를 닦고 한 사람은 접시를 포갰다.',
  ],
  work2: ['“내가 돈 얘기 물어봐도 되는 거지?”', '아이 입에서 과외보다 필요한 시간이 뭔지 처음 들었다.'],
  tutor: [
    '연필 소리가 났다. 아이가 세 개의 상자를 나란히 그렸다.',
    '선생님이 나가자 보란 듯이 공책을 내밀었다.',
  ],
  tutor2: ['“이제 그림 없이도 할 수 있어.”', '비슷한 문제를 하나 더 만들고 둘이 답을 확인했다.'],
}
