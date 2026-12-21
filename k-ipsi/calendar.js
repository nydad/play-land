'use strict'
// 월초 사건 → 생활·학교 결정 → 월말 결산 순서. 같은 달에 사건이 겹쳐도 앞선 결정을 버리지 않는다.
const stageLocations = [
  23, 16, 2, 10, 24, 10, 13, 21, 3, 15, 21, 11, 16, 16, 21, 1, 2, 23, 10, 1, 3, 2, 2, 2, 13, 14, 5, 21,
  2, 11, 2, 2, 2, 23, 22, 3, 21, 1, 5, 22, 21, 6, 5, 5, 1, 7,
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
  [
    '돌봄 교실 귀가 명단',
    '친구 할머니가 한 번 같이 데려오실 수 있대. 인계 가능한 사람이 정해져 있는지 확인해 볼까?',
    16,
    '부모시간+2 배우자+4 부부+2',
    '체력-2 신뢰+3',
    '정해진 신청서에 인계할 사람과 날짜를 썼다. 아이와도 만날 장소를 같이 확인했다.',
    '그날은 내가 미리 퇴근하기로 했다. 아이는 현관에서 기다리겠다며 손가락을 걸었다.',
    0,
    2,
  ],
  [
    '방학 중 문 닫는 도서관',
    '아동 자료실이 공사한대. 아파트 작은 도서관 개방 시간이 바뀌었다던데 둘러볼까?',
    15,
    '시간+2 부모시간+2 국어+1',
    '자율+2',
    '열 시 전에는 문이 닫혀 있었다. 아이가 문 앞에 붙은 운영표에서 갈 수 있는 날을 찾았다.',
    '친구와 한 권씩 바꿔 읽기로 했다. 다 읽을 때까지 표지에 끼울 책갈피 두 개를 골랐다.',
    0,
    3,
    [6, 7, 12, 1],
  ],
  [
    '수행평가가 몰린 주',
    '단체방에서는 제출일이 목요일이래. 안내문에는 수업 중 개별 발표라고 적혀 있어. 같이 읽을까?',
    21,
    '부모시간+2 자율+3 성실+1',
    '신뢰+2',
    '반별 시간표가 달랐다. 아이가 자기 반 발표일과 준비물을 수첩에 따로 표시했다.',
    '담당 선생님께 직접 물어보겠다고 내일 아침 알람에 한 줄 적었다.',
    4,
    8,
    [4, 5, 6, 9, 10, 11],
  ],
  [
    '축구부 친구가 쓰던 교복',
    '졸업한 선배네 체육복이 남는대. 학교에서 여는 나눔 장터도 알아볼까?',
    28,
    '부모시간+3 현금+3 부부+1',
    '자율+2',
    '허리가 맞는 체육복 바지 한 벌을 찾았다. 이름표를 바꿔 달고 남은 옷은 다시 장터에 냈다.',
    '작년에 입던 바지 단을 풀어 보겠단다. 한 뼘은 더 남았다며 발끝을 내밀었다.',
    4,
    8,
    [2, 3, 4, 10, 11],
  ],
  [
    '고교 과목 수요 조사',
    '신청을 빨리 해야 자리가 난다는데 안내장에는 수요 조사라고 돼 있어. 아이와 같이 볼까?',
    10,
    '부모시간+3 자율+3 집중+2',
    '피로-2',
    '정식 수강 신청은 따로 있었다. 일단 배우고 싶은 것과 이유부터 쓰기로 했다.',
    '“과목 이름부터 찾아볼래.” 아이가 학교 홈페이지에서 과목 소개를 읽었다.',
    7,
    8,
    [4, 5, 6, 7, 8],
  ],
  [
    '거점학교에 가는 저녁',
    '다른 학교에서 듣는 과목은 우리 학교 시험이 끝난 뒤에도 수업이 있대. 두 학교 일정을 맞춰 볼까?',
    22,
    '부모시간+3 성실+2 예민-2',
    '자율+2',
    '다른 학교 시험 주간이 달랐다. 학원 보강을 잡으면 안 되는 날을 찾아 동그라미를 쳤다.',
    '담당 선생님께 운영 달력을 먼저 요청하겠다고 학급방에 질문을 올렸다.',
    7,
    8,
  ],
  [
    '졸업생도 접수하는 날',
    '모평을 어디서 치는지 같이 확인해 줄까? 작년처럼 알아서 신청되는 건 아니잖아.',
    5,
    '부모시간+2 성실+2 자율+2',
    '신뢰+3',
    '모교와 지정 학원 공고를 대조해 접수처와 준비물을 적어 뒀다.',
    '“내가 직접 전화해 봤어.” 작년에 쓰던 수첩에 통화 시간을 남겨 놨다.',
    10,
    10,
    [3, 4, 5, 6, 7],
  ],
  [
    '대학별 고사 셔틀',
    '학교 정문까지 전철로 가면 빠르대. 근데 시험 보는 건물이 다른 캠퍼스라는데 같이 볼까?',
    22,
    '부모시간+3 예민-4 성실+2',
    '자율+2',
    '인터넷 지도에 같은 대학의 두 캠퍼스가 떴다. 고사장 공지에서 확인할 주소와 입실 마감을 같이 적었다.',
    '수험표를 받으면 아이가 직접 경로를 정해 보고 교통편이 이상할 때만 같이 보기로 했다.',
    9,
    10,
    [7, 8, 9, 10],
  ],
]
function arcAt(s) {
  const y = year(s),
    m = month(s),
    timing = roll(s, 'curve')
  if (s.turn === 0) return null
  if (s.turn === 91) {
    if (s.seen.stay) return 'lateTrain'
    if ((s.seen.part || s.seen.friendOnly) && roll(s, 'radioSong', 0) < 0.52) return 'sharedRadio'
  }
  if (s.turn === 55 && (s.plan.hobby === 5 || s.flags.video >= 2) && timing < 0.75) return 'radioDay'
  if (
    y >= 1 &&
    y <= 3 &&
    [5, 7, 9].includes(m) &&
    !s.seen.missedCall &&
    (s.spouse.streak >= 2 ||
      (s.flags.last_overtime >= s.turn - 1 &&
        (s.partner.money || s.체력 < 50 || s.flags.last_meet >= s.turn - 2)))
  )
    return 'missedCall'
  if (
    y >= 3 &&
    s.turn < 94 &&
    !s.seen.myStory &&
    !s.queue.length &&
    s.flags.comparisons >= 3 &&
    s.flags.lastComparison >= s.turn - 2 &&
    (s.스트레스 >= 57 || s.신뢰 < 45)
  )
    return 'myStory'
  if (s.turn === 27 && !s.seen.camera) return 'camera'
  if (s.turn === 52 && roll(s, 'complexion', 0) <= 0.85 && !s.seen.acne) return 'acne'
  if (s.turn === 61 && !s.seen.crush) return roll(s, 'affection', 0) > 0.82 ? 'friendOnly' : 'crush'
  if (s.turn === 66 && roll(s, 'smoke', 0) < 0.08) return 'smoke'
  if (!s.seen.health && [7, 8].includes(y) && [5, 10].includes(m) && s.피로 >= 67 && timing < 0.38)
    return 'health'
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
// 학년과 실제 모집 시기가 맞는 처음 듣는 정보만 뽑는다. 공고 대조는 별도 행동이다.
function availableTips(s, turn = s.turn) {
  const y = year({ turn }),
    m = month({ turn })
  if (y >= 9 && [1, 2, 11, 12].includes(m)) return []
  return leads.flatMap((row, i) => {
    const min = row[7] ?? (i === 4 ? 8 : i === 0 ? 5 : 0)
    const max = row[8] ?? (i === 0 ? 8 : 10)
    const season = row[9] || { 0: [2, 3, 4, 5], 8: [5, 6, 7], 11: [3, 4, 5, 6] }[i]
    if (s.seen['tip' + i] || y < min || y > max || (season && !season.includes(m))) return []
    return [i]
  })
}
function dynamicArticle(s) {
  const ids = availableTips(s)
  if (!ids.length) return null
  return { kind: 'event', source: 'tip', id: pickOne(s, 'tip', ids) }
}
// 무작위 일상에도 맥락이 있다. 특히 학원을 선택하지 않은 집에 학원 숙제를 배정하지 않는다.
function dayFits(s, id) {
  const y = year(s),
    m = month(s),
    school = y < 10
  if (
    school &&
    [1, 8].includes(m) &&
    [
      2, 5, 6, 9, 12, 14, 15, 21, 22, 25, 27, 31, 32, 34, 36, 39, 40, 42, 43, 48, 49, 50, 51, 52, 54, 56,
      61, 62,
    ].includes(id)
  )
    return false
  if ([17, 24, 38, 39, 46, 56].includes(id)) return [1, 3].includes(s.plan.lesson)
  if (id === 0) return s.plan.lesson === 1
  if (id === 5) return [4, 5, 6, 7, 9, 10].includes(m)
  if (id === 21) return [3, 4, 8, 9].includes(m)
  if (id === 33) return y === 4 && m >= 3 && m <= 7
  if (id === 53) return y < 9
  if (id === 70) return y === 8 || (y === 9 && [3, 4, 5].includes(m))
  if ([40, 43, 51].includes(id)) return y !== 4 || [9, 10, 11, 12].includes(m)
  return true
}
function issueMonth(s) {
  s.queue = []
  clearMonth(s)
  const y = year(s),
    m = month(s)
  if (s.flags.unpack === s.turn) {
    const call = s.친구 < 42
    const msg = call
      ? '이삿짐을 풀다가 예전 반 단체 사진이 나왔다. 주말에 친구와 영상 통화하기로 했다.'
      : '체육복을 넣은 상자에 친구가 써 준 새 동네 버스 번호가 보인다. 첫날엔 같이 가 준단다.'
    applyEffects(s, call ? '친구+2 신뢰+1' : '친구+1 피로-2')
    s.notes.push(msg)
    note(s, '두 번째부터는 달랐던 짐 정리', msg, 16)
  }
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
    const news = dynamicArticle(s)
    if (news) {
      s.queue.push(news)
      s.flags.lastLead = s.turn
    }
  }
  // 재수는 고정 원서·시험 일정과 일상 사이에 비는 달이 없다.
  // 일상끼리만 간격을 둔다. 수능 뒤에 ‘첫 휴일’이나 접수 이야기가 나오지 않게 한다.
  const repeat = y === 10
  const hasGap = s.turn - (repeat ? (s.flags.lastRepeatDay ?? -4) : (s.flags.lastFreeDay ?? -4)) > 1
  const openForDay = repeat ? [5, 7, 9].includes(m) : !scheduledTasks(s).length
  const everydayChance = y === 9 ? 0.26 : s.turn - s.lastEvent > 1 ? 0.55 : 0.33
  if (!s.queue.length && hasGap && openForDay && roll(s, 'chance') < (repeat ? 0.76 : everydayChance)) {
    const pool = everyday
      .map((r, i) => [+r[0], i])
      .filter(
        ([stage, i]) =>
          stage === (repeat ? 4 : y < 2 ? 0 : y < 4 ? 1 : y < 7 ? 2 : 3) &&
          !s.seen['life' + i] &&
          (!repeat || !((i === 72 && m !== 5) || (i === 74 && m === 7) || (i === 77 && m === 5))),
      )
    const fit = pool.filter(([, id]) => dayFits(s, id))
    if (fit.length) {
      // 학기와 시간표가 맞아야만 만나는 사건에 짧은 기회를 준다.
      const narrow = fit.filter(([, i]) => [0, 5, 17, 21, 24, 33, 38, 39, 46, 56, 70].includes(i))
      const first = pickOne(s, 'day', pool)[1]
      const selected = dayFits(s, first) ? first : pickOne(s, 'otherDay', fit)[1]
      const id =
        narrow.length && roll(s, 'onlyThisMonth') < 0.4 ? pickOne(s, 'seasonDay', narrow)[1] : selected
      s.queue.push({ kind: 'event', source: 'day', id })
      if (repeat) s.flags.lastRepeatDay = s.turn
      else s.flags.lastFreeDay = s.turn
    }
  }
  const fixed = scheduledTasks(s)
  if (fixed.includes('pray')) s.flags.prayerOffered = false
  s.queue.push(...fixed.map((kind) => ({ kind })))
  if (s.queue.length) s.lastEvent = s.turn
}
// 미리 보는 일정과 실제 월초의 공유 달력. 확정되지 않은 개인 사건은 예고하지 않는다.
function scheduledTasks(s, turn = s.turn) {
  const y = year({ turn }),
    m = month({ turn }),
    tasks = []
  const task = (kind) => tasks.push(kind)
  if ([1, 6].includes(turn)) task('care')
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
    if (m === 10) task('pray')
    if (m === 11) {
      task('exam')
      if (s.picks.some((i) => eligibleForTest(s, i) && colleges[i].kind === '종합')) task('interview')
      if (s.picks.some((i) => eligibleForTest(s, i) && colleges[i].kind === '논술')) task('essay')
      if (s.picks.some((i) => colleges[i].kind === '실기')) task('audition')
    }
    if (m === 12) task('decisions')
    if (m === 1 && !s.offers.length) task('regular')
  }
  return tasks
}
const agendaNotes = {
  care: ['방과후·돌봄', '이용권 잔액과 하교 뒤 가족이 올 때까지의 빈 시간을 살펴요.'],
  holiday: ['방학 일정 고르기', '다음 달에 쓸 아이 시간과 부모 시간, 여행·특강 비용을 같이 생각해요.'],
  school: ['고교 지망표', '생활권과 가능한 학교, 통학 시간과 선택과목을 비교해요.'],
  recommend: ['학교장 추천', '내신과 학교 기준을 보고 교내 절차에 지원할지 정해요.'],
  placement: ['고교 배정', '입학할 학교가 정해져요. 배정과 실제 통학을 구분해요.'],
  keep: ['가족 자석', '올해의 기억과 봄에 지킬 약속을 하나 고릅니다.'],
  dream: ['진로 탐색', '지금 좋아하는 분야를 묻고 다른 분야도 넓게 살펴봐요.'],
  rubric: ['발표 수행', '수업 시간에 제시한 평가 기준과 친구의 질문을 챙겨요.'],
  experiment: ['과학 실험', '변인은 하나만 바꾸고 원자료에 단위와 시간을 적어요.'],
  course: ['선택과목', '희망 분야 외에 실제 개설 여부와 다른 학교까지의 거리도 봐요.'],
  term: ['학기 성적표', '이수 기준과 부족한 학점, 보충 기회를 확인해요.'],
  rush: ['현강 접수', '반 이름과 요일을 확인하고 신청 뒤 확정까지 눌러요. 천천히 하는 방식도 있어요.'],
  mock: ['모의평가', '약한 영역을 찾아요. 수능 최저는 실제 수능에서 다시 따져요.'],
  apply: ['수시 원서', '일반대 최대 6회. 합격하면 등록을 포기해도 그해 정시는 지원할 수 없어요.'],
  pray: ['시험 전 응원', '한 번만 쓸 수 있어요. 절·성당·교회·집 모두 같은 보상이에요.'],
  exam: ['수능', '남은 시간을 과목에 나눠요. 대학별 고사는 지원 내역에 따라 달라져요.'],
  interview: ['면접', '본인의 수업 과정과 직접 맡은 일을 떠올려요.'],
  essay: ['논술', '주장과 자료, 근거를 대조해요.'],
  audition: ['실기', '컨디션과 준비 과정을 함께 살펴요.'],
  decisions: ['수시 결과', '예비 순번과 충원 합격은 달라요. 입학처 공지를 대조해요.'],
  regular: ['정시 지원 기회', '수시 합격이 없다면 가·나·다군에 한 장씩 지원할 수 있어요.'],
  end: ['마지막 가족회의', '진학과 가족의 안부를 따로 돌아봐요.'],
}
function comingUp(s) {
  const result = []
  for (let turn = s.turn + 1; turn <= (year(s) === 10 ? 131 : 119) && result.length < 3; turn++) {
    const ids = scheduledTasks(s, turn)
    if ([119, 131].includes(turn)) ids.push('end')
    if (ids.length)
      result.push({ turn, month: stamp({ turn }), entries: ids.map((k) => agendaNotes[k]) })
  }
  return result
}
function imageMode(id, body) {
  if (
    [
      'crush',
      'letters',
      'dateExam',
      'dates',
      'stay',
      'lateTrain',
      'librarySeat',
      'sharedRadio',
      'noteAgain',
    ].includes(id)
  )
    return 'shy'
  if (['wish', 'social', 'switch', 'myStory', 'compareAgain'].includes(id)) return 'crossed'
  if (
    [
      'tutor',
      'switch2',
      'cut',
      'reading',
      'prep',
      'tutor2',
      'retakeScene',
      'silence',
      'patchAudio',
      'credits',
    ].includes(id) ||
    /성적표|풀이|재측정|문제집|수학 노트|학습지|문장제|구구단|채점표|풀어|공식|탐구|조사|자료|수행평가|단어장|시험지|보고서|문제|과제|발표|분석|실험|계산|증명|그래프|연습|규정|공부|수학|수업표|집중/.test(
      body,
    )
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
      'missedCall',
      'sideDish',
      'stayFriends',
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
      'togetherDinner',
      'chalk',
      'radioDay',
      'endCredit',
    ].includes(id) ||
    /신나|기쁘|웃음|웃었|축하|즐거|박수|설렌|신기|칭찬|좋아하|반가|뿌듯|설레|자랑|경기|선물|축제|웃는|도전|반갑|해냈/.test(
      body,
    )
  )
    return 'cheer'
  return /속상|어렵|눈물|고민|긴장|걱정|피곤|잠들|아프|서운|배가 아|힘들|아파|걸려|놀릴|곤란|멀어|겁이|겁나|무섭|속이|열이|떨려|울먹|탈락|실수|싫어|무거|지쳤|피해|울음|무서|한숨|갈등|불안|답답|거리다|싸웠|늦어|빼앗|밀린|떨어졌/.test(
    body,
  )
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
  if (source === 'day') {
    if (id === 55 && s.plan.lesson !== 3) {
      text =
        '내일은 학원가 공개 체험 수업이다. 신청자에게서 교재가 품절됐다는 연락이 왔다. 중고 가격은 두 배다.'
      title = '공개 체험 수업의 교재'
    }
    if (id === 63 && ![1, 3].includes(s.plan.lesson)) {
      text = '가방 안에서 빈 캔들이 굴러 나왔다. 자습하다가 자꾸 졸려서 샀단다.'
      a = '오늘 저녁 공부 대신 수면'
    }
    if (id === 70 && year(s) === 8)
      text =
        '한 학년 위 선배가 학교 추천을 받았대. 우리 학교는 어떤 절차를 거치는지 지난해 안내를 찾았다.'
    if (id === 71) {
      place = 10
      if (s.joints[year(s) - 8] !== 'online') {
        title = '온라인 체험 수업'
        text = '공동교육과정 맛보기 수업 도중에 집 인터넷이 끊겼다. 다음에 신청해도 될지 걱정이란다.'
      }
    }
  }
  if (source === 'day' && id === 72 && s.repeatMode !== 3) place = 0
  if (source === 'day' && id === 74 && s.repeatMode === 3)
    text = '정기 외출 날, 동창이 축제에 초대했다. 만나는 게 반갑고 또 겁난다.'
  if (source === 'day' && id === 75 && s.repeatMode === 3) b = '외출 때 가족과 밥 먹기'
  if (source === 'base') {
    place = stageLocations[id]
    if (id === 20 && ![1, 3].includes(s.plan.lesson)) {
      text = '학교 시험 범위와 집에서 풀던 문제집의 단원 순서가 다르다. 교과서 귀퉁이에 별표가 있다.'
      b = '학교 보충 수업 문의'
    }
    if (id === 2) {
      if (![1, 3].includes(s.plan.lesson)) title = '책가방 속 가정통신문'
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
  if (id === 'friendOnly' && !s.seen.crush)
    text =
      '“사실 좋아하던 애가 있었어.” 어제 처음 마음을 전했다는데, 친구는 지금처럼 지내고 싶다고 답했단다. “어색해도 인사는 해야겠지?”'
  if (id === 'silence') {
    text +=
      (s.flags.comparisons || 0) === (s.flags.tablePromise || 0)
        ? ' 아이가 먼저 앉는다. “진짜 한 번도 그 집 얘기 안 했네.”'
        : ' 아이가 숟가락으로 그릇을 톡 건드린다. “지난주에 또 했잖아.”'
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
  const friend =
    year(s) >= 4 &&
    [6, 14].includes(+place) &&
    !['part', 'dateFuture', 'stayFriends', 'togetherDinner'].includes(id)
  return {
    title,
    text,
    place: +place,
    mood: imageMode(id, title + ' ' + text),
    who:
      id === 'togetherDinner'
        ? 'all'
        : teacher
          ? 'teacher'
          : id === 'tutor' || id === 'tutor2'
            ? 'tutor'
            : friend
              ? 'friend'
              : 'self',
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
    if (key === 'stay') s.flags.dateUntil = 91
    if (key === 'lateTrain') s.flags.dateUntil = s.turn + (index ? 1 : 2)
    if (key === 'librarySeat' || key === 'noteAgain') s.flags.dateUntil = s.turn + 11
    if (['part', 'stayFriends'].includes(key)) s.flags.dateUntil = -1
    if (key === 'myStory' && !index) s.flags.tablePromise = s.flags.comparisons || 0
    if (key === 'silence') {
      const held = (s.flags.comparisons || 0) === (s.flags.tablePromise || 0)
      bonus += held ? ' 신뢰+6 스트레스-5' : ' 신뢰-3 스트레스+3'
      after += held
        ? ' 오랜만에 아이가 자기 얘기를 먼저 꺼냈다.'
        : ' “다음엔 약속부터 지켜 줘.” 아직 시간이 필요해 보였다.'
      s.flags.keptDinner = held
    }
    if (key === 'radioDay' || key === 'patchAudio' || key === 'endCredit')
      s.flags.video = (s.flags.video || 0) + 1
    if (key === 'course2') s.portfolio += 1
    if (key === 'health') {
      // 초·중학교 때의 결시가 몇 년 뒤 고교 첫 학기 출석부로 넘어가지 않는다.
      if (year(s) >= 7 && year(s) < 10) s.flags.schoolMiss = (s.flags.schoolMiss || 0) + 1
      after = index
        ? '배우자는 병원에 필요한 서류를 물었고 나는 담임에게 연락했다. 약 봉투 옆에 제출 날짜를 적어 뒀다.'
        : '교과 선생님이 평가 계획에서 결시 조항을 짚어 주셨다. “회복하고 나면 발표 날짜부터 다시 잡자.”'
    }
    if (key === 'acne') {
      s.flags.clinicNext = !!index
      bonus = '스트레스+6'
      after = index
        ? '“사진은 그대로 찍을게. 다음 주에는 내가 시간 고를래.” 아이가 예약표를 자기 쪽으로 당겼다.'
        : '“이번 주에 같이 가 줘. 금방 안 나아도 괜찮아.” 금요일 옆에 그려 놓았던 먹구름을 조금 지웠다.'
    }
    if (key === 'smoke') {
      bonus = '스트레스+5'
      after = index
        ? '“내가 먼저 설명해도 돼?” 학교에 함께 가서 아이가 기억하는 일을 들었다. 생활지도와 별개로 집에서도 이야기하기로 했다.'
        : '“다 말할 때까지 잠깐만 기다려 줘.” 아이의 얘기를 끝까지 듣고 선생님께 전화를 걸었다. 학교의 생활지도 절차도 확인했다.'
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
