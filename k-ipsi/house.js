'use strict'
// 단톡방 소문. [시작 학년, 끝 학년, 말한 사람, 말, 맞는 말인가, 알려 주는 사실]
// 학년은 year(s)와 같다: 2 초5, 3 초6, 4 중1, 5 중2, 6 중3, 7 고1, 8 고2, 9 고3, 10 재수.
// prettier-ignore
const bulletinChecks = [
  [2, 3, '{이웃} 엄마', '수학여행은 어느 학교나 다 가죠~ 우리 애는 벌써 짐 싸요', false,
    '2025년에 수학여행을 간 서울 초등학교는 백 곳 중 일곱 곳쯤이었어요.'],
  [2, 3, '반 엄마', '키만 작으면 성장 주사는 다 건강보험이 된대요', false,
    '성장호르몬이 모자란 병으로 진단받았을 때 보험이 돼요. 그냥 작은 키는 해당되지 않아요.'],
  [2, 3, '반 엄마', '초6이면 남자아이도 자궁경부암 주사가 공짜래요', true,
    '2026년 5월부터예요. 사람유두종바이러스 주사라고 하고, 보건소나 가까운 병원에서 맞아요.'],
  [2, 4, '반 아빠', '중학교 가면 1등부터 꼴등까지 등수가 다 나온대요', false,
    '중학교 성적표에는 A부터 E까지만 나와요. 전교 등수는 나오지 않아요.'],
  [2, 5, '반 엄마', '이제 수업 시간에 휴대폰 쓰는 거 법으로 금지래요', true,
    '2026년 3월부터예요. 쉬는 시간에 써도 되는지는 학교마다 달라요.'],
  [2, 6, '반 아빠', '학교폭력은 117로 전화하면 된대요. 밤에도요', true,
    '117은 스물네 시간 받아요. 신고가 아니라 상담만 해도 돼요.'],
  [2, 6, '반 아빠', '체험학습 신청서를 미리 내면 여행을 가도 결석이 아니래요', true,
    '다녀와서 보고서까지 내야 해요. 한 해에 며칠까지 되는지는 학교마다 달라요.'],
  [2, 8, '반 아빠', '학교에서 다치면 치료비를 돌려받을 수 있대요', true,
    '학교안전공제회에 신청해요. 영수증을 챙겨서 학교에 먼저 물어봐요.'],
  [2, 8, '반 엄마', '피시방은 밤 10시가 넘으면 아이들을 내보내야 한대요', true,
    '밤 10시부터 아침 9시까지는 아이들끼리 들어갈 수 없어요.'],
  [2, 9, '{이웃} 엄마', '담임 선생님께 커피 쿠폰 정도는 괜찮대요~ 저는 벌써 보냈어요', false,
    '아이를 맡은 담임 선생님께는 작은 선물도 안 돼요(청탁금지법). 손편지는 돼요.'],
  [2, 9, '반 엄마', '학원비는 연말정산 때 돌려받는대요', false,
    '초등 3학년부터는 학원비가 공제되지 않아요. 중고등학생 교복값은 한 해 50만 원까지 돼요.'],
  [2, 9, '반 아빠', '독감이면 며칠 쉬어도 결석이 아니래요', true,
    '출석한 걸로 쳐 줘요. 병원에서 떼어 준 종이를 학교에 내면 돼요.'],
  [3, 3, '{이웃} 엄마', '중학교 배정은 서류를 먼저 낸 순서래요. 저는 새벽에 냈어요', false,
    '서울은 사는 동네 학교 안에서 컴퓨터로 추첨해요. 일찍 낸다고 빨라지지 않아요.'],
  [3, 4, '{이웃} 엄마', '교복은 나라에서 주니까 돈이 하나도 안 들어요 ㅎㅎ', false,
    '지원금은 30만 원 안팎이에요. 생활복과 체육복까지 사면 30만 원쯤 더 들어요.'],
  [3, 4, '반 엄마', '중1 때 한 학기는 중간고사 기말고사가 없대요', true,
    '자유학기라고 불러요. 어느 학기인지는 학교가 알려 줘요.'],
  [4, 6, '{이웃} 엄마', '돈만 더 내면 학원에서 새벽까지 봐 준대요', false,
    '학원은 문 닫는 시간이 정해져 있어요. 서울 중학생은 밤 10시까지예요.'],
  [4, 8, '반 아빠', '수행평가는 집에서 부모가 좀 도와줘도 된대요', false,
    '수행평가는 학교 수업 시간 안에 하는 게 원칙이에요. 집에서는 연습을 들어 줄 수 있어요.'],
  [4, 8, '반 엄마', '학교폭력 기록은 졸업하면 다 지워진대요', false,
    '전학 같은 무거운 조치는 졸업하고도 4년 남아요. 대학도 그 기록을 봐요.'],
  [5, 6, '{이웃} 엄마', '외고는 전 과목 성적을 다 본대요. 우리 애는 문제없지만요', false,
    '처음에는 영어 성적과 결석을 보고, 그다음에 면접을 봐요.'],
  [5, 6, '반 아빠', '과학고에 떨어져도 외고나 자사고를 또 쓸 수 있대요', true,
    '과학고가 먼저 뽑아요. 떨어지면 외고, 국제고, 자사고 중 한 곳을 쓸 수 있어요.'],
  [5, 7, '{이웃} 엄마', '고등학교 내신은 9등급이잖아요. 저는 다 외웠어요', false,
    '지금은 5등급이에요. 앞에서 10퍼센트까지가 1등급이에요.'],
  [5, 8, '반 아빠', '대학 갈 때 자기소개서는 이제 안 쓴대요', true,
    '거의 모든 대학에서 없어졌어요. 외고나 자사고에 낼 때는 아직 써요.'],
  [6, 7, '반 엄마', '고등학교에서 들을 과목은 학교가 알아서 정해 준대요', false,
    '2학년부터는 들을 과목을 아이가 골라요(고교학점제).'],
  [6, 7, '반 엄마', '일반 고등학교는 등록금이 없대요', true,
    '수업료를 내지 않아요. 자사고와 사립 외고는 내요.'],
  [6, 8, '{이웃} 엄마', '봉사는 밖에서 많이 할수록 대학에 좋대요 ㅎㅎ', false,
    '따로 한 봉사는 대학에 보이지 않아요. 학교에서 함께 한 것만 보여요.'],
  [6, 9, '반 엄마', '수능에서 사회를 고르면 과학은 안 봐도 된대요', false,
    '지금 수능은 누구나 통합사회와 통합과학을 둘 다 봐요.'],
  [6, 10, '반 아빠', '수능 영어는 90점만 넘으면 다 1등급이래요', true,
    '영어는 다른 아이 점수와 상관없이 90점부터 1등급이에요.'],
  [7, 8, '반 아빠', '선택과목은 출석을 3분의 2만 넘기면 학점이 나온대요', true,
    '맞아요. 1학년 공통과목은 점수도 봐요. 성취율 40퍼센트를 넘어야 해요.'],
  [7, 8, '{이웃} 엄마', '1학년 성적은 대학에서 안 본대요. 천천히 해도 돼요 ㅎㅎ', false,
    '수시는 1학년 1학기 성적부터 들어가요. {이웃} 엄마도 그걸 모를 리는 없어요.'],
  [7, 9, '반 엄마', '모의고사를 망치면 학교 내신도 내려간대요', false,
    '모의고사는 연습이에요. 내신에도 원서에도 들어가지 않아요.'],
  [7, 10, '반 아빠', '수능 한국사는 안 봐도 된대요', false,
    '꼭 봐야 해요. 한국사를 안 보면 그날 본 다른 과목 성적도 안 나와요.'],
  [8, 9, '반 엄마', '수시 원서는 여섯 장까지 쓸 수 있대요', true,
    '4년제 대학은 여섯 번이에요. 전문대는 여섯 번에 들어가지 않아요.'],
  [8, 10, '반 엄마', '수시에 하나라도 붙으면 정시는 못 쓴대요', true,
    '등록을 안 해도 그해 정시는 쓸 수 없어요. 그래서 ‘수시 납치’라는 말이 있어요.'],
  [8, 10, '반 엄마', '국가장학금은 대학에 붙은 다음에 신청하는 거래요', false,
    '수능이 끝난 11월 말부터 신청을 받아요. 아직 붙은 대학이 없어도 돼요.'],
  [9, 10, '반 아빠', '원서는 저장 눌러 두면 접수된 거래요', false,
    '전형료까지 내야 접수돼요. 수험 번호가 나왔는지 꼭 봐요.'],
  [9, 10, '{이웃} 엄마', '추가합격은 문자에 온 주소만 누르면 등록 끝이래요', false,
    '문자 속 주소는 누르지 말고, 대학 입학처 누리집이나 전화로 확인해요.'],
  [9, 10, '반 아빠', '숫자 나오는 전자시계는 수능 때 못 갖고 들어간대요', true,
    '바늘 시계만 돼요. 스마트워치도 안 돼요.'],
  [9, 10, '반 엄마', '여름 모의고사 두 번째 게 9월이 아니라 8월이래요', true,
    '8월에 보고, 그 성적을 받은 다음 수시 원서를 써요.'],
  [9, 10, '반 아빠', '수능 날 점심은 학교 급식이 나온대요', false,
    '급식이 없어요. 도시락과 물을 싸 가야 해요.'],
  [9, 10, '{이웃} 엄마', '예비 번호를 받으면 등록금부터 내야 자리가 난대요', false,
    '차례가 와서 대학의 연락을 받은 다음에 내요. 먼저 내라는 말은 의심해요.'],
  [9, 10, '반 엄마', '정시는 딱 세 군데 쓸 수 있대요', true,
    '가군, 나군, 다군에 한 곳씩이에요.'],
  [9, 10, '반 아빠', '재수하면 고등학교 내신은 싹 사라진대요', false,
    '내신은 그대로 남아요. 다시 쓸 수 있는 건 수능 점수예요.'],
  [9, 10, '반 엄마', '졸업했어도 6월 모의고사는 볼 수 있대요', true,
    '졸업한 고등학교나 다니는 학원에서 신청해요. 접수 날짜가 짧아요.'],
  [9, 10, '반 엄마', '수험표를 잃어버리면 수능을 못 본대요', false,
    '원서에 붙인 것과 같은 사진과 신분증을 들고 시험장 본부에 가면 다시 줘요.'],
]
// 이 학년에 맞고 아직 못 본 소문부터 고른다.
function bulletinOf(s, n = 3) {
  const fits = bulletinChecks.flatMap((r, i) => (year(s) >= r[0] && year(s) <= r[1] ? [i] : []))
  const order = (list) =>
    list
      .map((i) => [roll(s, 'notice/' + i), i])
      .sort((a, b) => a[0] - b[0])
      .map((v) => v[1])
  const fresh = order(fits.filter((i) => !s.seen['notice' + i]))
  return [...fresh, ...order(fits.filter((i) => s.seen['notice' + i]))].slice(0, n)
}
function verificationView(item) {
  const { t, el, sfx, pop, shake, flash, play, after, mix } = miniKit
  const scene = { place: 'chat', who: 'meOnly', tone: 'tired', alarm: 'chat' }
  // 저장하고 다시 들어와도 같은 소문이 나온다.
  item.checks ||= bulletinOf(s)
  const rows = item.checks.map((i) => bulletinChecks[i])
  // 소문 앞뒤로 지나가는 말. 진짜 단톡방처럼 대부분은 소식이 아니다.
  const hum = mix(
    [
      ['반 엄마', '넵'],
      ['반 아빠', '넵 감사합니다'],
      ['반 엄마', '혹시 오늘 숙제 뭔지 아시는 분…'],
      ['반 아빠', '방을 잘못 들어왔습니다 죄송합니다'],
      ['반 엄마', '물통 주인 찾아요. 파란색이에요'],
      ['{이웃} 엄마', '다들 안 주무시죠? ㅎㅎ'],
      ['반 아빠', '사진을 보냈습니다. 지웠습니다'],
    ],
    'hum'
  )
  // [맞는 말을 맞혔을 때, 헛소문을 잡았을 때, 맞는 말을 아니라고 했을 때, 헛소문을 믿었을 때]
  const back = [
    [
      ['반 엄마', '저장했어요!'],
      ['반 아빠', '오늘 처음으로 도움이 됐습니다'],
    ],
    [
      ['{이웃} 엄마', '어머, 저는 분명히 들었는데~'],
      ['반 엄마', '저 그거 벌써 친정 방에 올렸는데요…'],
      ['반 아빠', '아내한테 아는 척했는데 큰일 났네요'],
    ],
    [
      ['{이웃} 엄마', '저는 처음부터 알고 있었어요 ㅎㅎ'],
      ['반 아빠', '아까 아니라고 하신 분…?'],
    ],
    [
      ['반 엄마', '{아이} {나}이/가 맞다고 해서 저도 믿었어요'],
      ['반 아빠', '방장님, 방금 것 지워 주세요'],
    ],
  ].map((list, i) => mix(list, 'back' + i))
  const used = [0, 0, 0, 0]
  let at = 0,
    right = 0,
    echo = null
  function say([who, text], key = '') {
    const bubble = document.createElement('div')
    bubble.className = 'mini-talk' + (key ? '' : ' small')
    if (key) bubble.dataset.m = key
    bubble.innerHTML = '<b>' + t(who) + '</b><span>' + t(text) + '</span>'
    const room = el('room')
    room.append(bubble)
    room.scrollTop = room.scrollHeight
    sfx('chat')
  }
  function ask() {
    const [, , who, text] = rows[at]
    echo = null
    say([who, text], 'talk' + at)
    el('step').textContent = at + 1 + ' / ' + rows.length
    el('answer').innerHTML =
      btn('맞는 말이에요', () => answer(true), 'mint') + btn('아니에요', () => answer(false), 'pale')
  }
  function answer(guess) {
    const [, , , , real, why] = rows[at],
      ok = guess === real,
      bubble = el('talk' + at),
      kind = (real ? 0 : 1) + (ok ? 0 : 2)
    if (ok) right++
    s.seen['notice' + item.checks[at]] = s.turn || 1
    bubble.classList.add(real ? 'real' : 'fake')
    bubble.insertAdjacentHTML(
      'beforeend',
      '<i class="mini-stamp">' + (real ? '맞음' : '헛소문') + '</i><p>' + t(why) + '</p>'
    )
    sfx(ok ? 'good' : 'bad')
    pop(bubble, ok ? '맞혔어요' : '속았어요', ok ? 'good' : 'bad')
    if (!ok) shake(bubble)
    flash(bubble, 'mini-hit')
    el('room').scrollTop = el('room').scrollHeight
    at++
    const list = back[kind]
    echo = list[used[kind]++ % list.length]
    after(650, () => echo && say(echo))
    el('answer').innerHTML =
      at < rows.length
        ? btn('다음 말 보기', ask, 'gold wide')
        : btn('휴대폰을 내려놓는다', () => close(), 'gold wide')
  }
  function close() {
    const lines = [
      [
        '틀린 말 세 개를 이미 {짝}에게 보낸 뒤였다. {짝}은/는 그걸 회사 사람들에게 보낸 뒤였다.',
        '셋 다 틀렸다. 이제부터 이 방에서는 “넵”만 하기로 했다. 그게 제일 안전했다.',
      ],
      [
        '맞힌 건 하나였다. 나머지 둘은 지난주에 내가 직접 다른 방에 옮긴 말이었다.',
        '하나만 맞혔다. 틀린 둘은 내가 {아이}에게 “다 그렇대”라고 말한 것들이었다.',
      ],
      [
        '하나를 틀렸다. 하필 그 말에 내가 제일 먼저 하트를 눌러 놓았다.',
        '둘을 맞혔다. 틀린 하나 때문에 할머니께 전화를 다시 드렸다. 할머니는 이미 두 분께 전하셨다.',
      ],
      [
        '셋 다 맞혔다. {이웃} 엄마가 물었다. “어머, 그런 건 어디서 들으세요?” 교육청 누리집이라고 했더니 답이 없었다.',
        '셋 다 맞혔다. {짝}이/가 “그 정신으로 공부했으면” 하길래 나도 “그러게” 했다.',
      ],
    ][right]
    award(
      right === rows.length
        ? '헛소문을 다 걸러 낸 밤'
        : ['다 믿어 버린 밤', '하나만 맞힌 밤', '하나에 속은 밤'][right],
      pickOne(s, 'noticeEnd', lines),
      '정보+' + (2 + right * 2) + (right === rows.length ? ' 예민-2' : ' 예민+' + (3 - right)),
      scene
    )
  }
  function start() {
    play(scene, '학부모 단톡방', '새 메시지가 47개 쌓였다.')
    write(
      '<div class="mini-top"><span>단톡방 말, 진짜일까?</span><b data-m="step"></b></div>' +
        '<div class="mini-room" data-m="room"></div><div class="mini-pair" data-m="answer"></div>'
    )
    after(150, () => say(hum[0]))
    after(480, () => say(hum[1]))
    after(950, ask)
  }
  miniKit.intro({
    scene,
    name: '학부모 단톡방',
    line: pickOne(s, 'noticeOpen', [
      '설거지를 하고 왔더니 새 메시지가 47개다. 그중 31개는 “넵”이다.',
      '회의 중에 휴대폰이 열두 번 울렸다. 박 부장이 나를 봤다. 새 메시지가 47개다.',
      '밤 11시 40분, {이웃} 엄마가 “주무시는 분 없죠?”를 보냈다. 자던 사람도 깼다. 새 메시지가 47개다.',
      '방 이름이 ‘정보만 올려요’로 바뀌었다. 첫 글은 강아지 사진이다. 새 메시지가 47개다.',
    ]),
    tag: '단톡방',
    title: '이 말, 진짜일까?',
    rule: '올라오는 말 세 개가 맞는 말인지 아닌지 골라요.',
    start: '단톡방을 연다',
    go: start,
    skip: '읽지 않고 알림을 끈다',
    pass: () =>
      award(
        '알림을 끈 밤',
        '알림을 껐더니 거실이 조용했다. {아이}이/가 물었다. “{나} 폰 고장 났어?”',
        '예민-3',
        { place: 'living', who: 'me', face: 'home' }
      ),
  })
}
// 데리러 가는 길의 셈. drive = { minutes 차로 걸린 분, spill 국물을 흘렸나, shots 단속 카메라에 찍힌 횟수 }
// 5시 3분에 태워서 5시 30분까지 가야 한다.
// night 는 고등학생을 밤에 태워 올 때. 편의점 값은 사러 갈 때 이미 냈다.
const pickupSnacks = [
  {
    name: '주먹밥',
    note: '집에서 쌌어요',
    cost: 0,
    fx: '신뢰+2 체력-2',
    night: { name: '삼각김밥', note: '한 손으로 먹어요', cost: 0, fx: '신뢰+2' },
  },
  {
    name: '김밥',
    note: '1만 원, 안 흘려요',
    cost: 1,
    fx: '피로-3',
    night: { name: '딸기우유', note: '마시면 잠이 와요', cost: 0, fx: '피로-3' },
  },
  {
    name: '컵떡볶이',
    note: '1만 원, 국물이 튀어요',
    cost: 1,
    fx: '열정+4',
    night: { name: '컵라면', note: '국물이 튀어요', cost: 0, fx: '열정+4' },
  },
]
function pickupPlan(s, snack, drive = {}) {
  const { minutes = 22, spill = false, shots = 0, night = false } = drive
  const food = night ? pickupSnacks[snack].night : pickupSnacks[snack],
    at = minutes + 3,
    margin = 30 - at,
    fine = shots * 7,
    cost = food.cost + fine + (spill ? 3 : 0)
  // 낮에는 5시 3분, 밤에는 12시 18분에 나선다.
  const shown = night ? at + 15 : at,
    hours = night ? ['12시 ', '1시 '] : ['5시 ', '6시 ']
  const arrive = hours[shown < 60 ? 0 : 1] + String(shown % 60).padStart(2, '0') + '분'
  const fx = [
    food.fx,
    cost ? '현금-' + cost : '',
    margin >= 0 ? (night ? '피로-2' : '집중+2') : night ? '피로+3' : '스트레스+3',
    shots ? '예민+' + shots * 2 : '',
    spill ? '신뢰+1' : '',
  ]
    .filter(Boolean)
    .join(' ')
  return { raining: roll(s, 'rain') < 0.4, food, minutes, margin, arrive, fine, cost, fx }
}
// 이사하면 다달이 남는 돈과 학교 가는 길이 어떻게 바뀌는지, 옮기지 않고 미리 본다.
function relocationPreview(s, index, loan) {
  const info = relocation(s, index, loan)
  if (!info.eligible) return null
  const copy = structuredClone(s)
  if (!relocate(copy, index, loan)) return null
  return {
    info,
    before: monthMoney(s, true).net,
    after: monthMoney(copy, true).net,
    school: copy.school || '아직 정해지지 않았어요',
    commute: copy.commute,
    signUp: copy.registered,
  }
}
