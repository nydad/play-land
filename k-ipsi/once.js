'use strict'
// 이번 계절에만 고를 수 있는 카드와, 아이가 내거는 조건.
// 고른 카드는 s.once 에, 지나친 카드는 s.passedBy 에, 걸어 둔 약속은 s.bet 에 적는다.
// 앞에서부터 n 과목의 수업 저녁. 어느 과목부터인지는 추천 시간표(planBoard)와 같다.
const someLessons = (s, n) => planBoard(s, 'study').filter(lessonKind).slice(0, n)
const sameNights = (key, n) => Array(n).fill(key)
const onceDirs = [
  {
    key: 'swim',
    when: (s) => s.turn === 27,
    name: '수영 대회에 나간다',
    line: '구청 어린이 수영 대회가 8월이다. 날마다 저녁 여섯 시에 수영장으로 간다.',
    good: '몸이 단단해지고 신이 나요',
    bad: '학원을 하나 쉬고 더 피곤해요',
    art: 'pool',
    base: 'like',
    glad: true,
    board: (s) => [...someLessons(s, 1), 'self:1', ...sameNights('hobby:3', 3), 'family'],
    price: 9,
    bill: '수영복과 참가비',
    fx: '의욕+4 피로+3',
    push: { 피로: 4, 열정: 4 },
    child: '“진짜 나가? 나 물안경 쓰고 잘래.”',
    back: 'o-swim',
    after: 2,
    missed: '수영 대회 신청서는 서랍에 접힌 채로 있다.',
  },
  {
    key: 'cook',
    when: (s) => s.turn === 33,
    name: '일요일 저녁은 아이가 차린다',
    line: '쌀 씻기부터 상 차리기까지 아이가 한다. 우리는 식탁에서 기다린다.',
    good: '스스로 하는 힘이 자라요',
    bad: '부엌이 엉망이 되고 공부는 줄어요',
    place: 'house:6',
    base: 'easy',
    glad: true,
    board: (s) => [...someLessons(s, 1), 'self:2', 'hobby:' + favoriteHobby(s), 'family', 'family'],
    price: 4,
    bill: '아이 앞치마와 장보기',
    fx: '스스로+5 짜증+3',
    child: '“내가 다 한다? {나}은/는 앉아 있어. 들어오면 안 돼.”',
    back: 'o-cook',
    after: 1,
    missed: '아이 앞치마는 결국 안 샀다. 저녁은 늘 하던 사람이 했다.',
  },
  {
    key: 'vote',
    when: (s) => s.turn === 36,
    name: '전교 회장 선거에 나간다',
    line: '공약을 쓰고, 띠를 두르고, 아침마다 교문 앞에서 인사한다.',
    good: '친구가 늘고 남 앞에 설 줄 알아요',
    bad: '바쁘고, 떨어지면 속상해요',
    place: 'campus:7',
    base: 'balance',
    glad: true,
    board: (s) => [...someLessons(s, 2), 'self:1', 'hobby:1', 'hobby:1', 'family'],
    price: 5,
    bill: '어깨띠와 포스터',
    fx: '친구+5 표현+1 스트레스+4',
    push: { 스트레스: 5, 친구: 8, 열정: 5 },
    child: '“공약은 벌써 정했어. 근데 아직 비밀이야.”',
    back: (s) => (roll(s, '선거', 0) + (s.친구 - 50) * 0.008 > 0.5 ? 'o-vote-win' : 'o-vote-lose'),
    after: 1,
    missed: '그해 전교 회장은 다른 반 애가 됐다. 공약은 아무도 기억 못 한다.',
  },
  {
    key: 'contest',
    when: (s) => s.turn === 42,
    name: '수학 경시대회를 준비한다',
    line: '11월 경시대회. 다섯 문제에 두 시간이다. 저녁마다 한 문제씩 붙잡는다.',
    good: '수학이 빨리 올라요',
    bad: '다른 과목은 쉬고 스트레스가 쌓여요',
    place: 'moments:6',
    base: 'study',
    glad: (s) => s.temper.competitive || s.affinity === 1,
    board: (s) => ['academy:1', 'academy:1', 'self:1', 'self:1', 'hobby:' + favoriteHobby(s), 'family'],
    price: 6,
    bill: '경시대회 참가비',
    fx: '수학+1 집중+3 스트레스+3',
    push: { 스트레스: 4 },
    child: '“다섯 문제에 두 시간? 그럼 하나에 24분이네. …길다.”',
    back: 'o-contest',
    after: 2,
    missed: '경시대회 날 우리는 마트에 있었다. 시험 치러 가는 애를 주차장에서 봤다.',
  },
  {
    key: 'jonghap',
    when: (s) => s.turn === 45,
    name: '예비 중1 종합반에 넣는다',
    line: '석 달 동안 중학교 과목을 한 번씩 훑는다. 집에 오면 밤 아홉 시다.',
    good: '중학교에서 배울 걸 미리 보고 가요',
    bad: '저녁이 나흘 없어지고 많이 지쳐요',
    place: 'academy',
    base: 'study',
    glad: false,
    board: () => ['academy:1', 'academy:2', 'academy:0', 'academy:4', 'family'],
    price: 18,
    bill: '종합반 교재비',
    fx: '정보+4 의욕-4',
    child: '“나 졸업식 날에도 가? …아, 가는구나.”',
    back: 'o-jonghap',
    after: 3,
    missed: '예비 중1반 전단지는 이삿짐 쌀 때 냄비 밑에 깔았다.',
  },
  {
    key: 'band',
    when: (s) => s.turn === 48,
    name: '밴드부에 들어간다',
    line: '한 학기 동안 시험이 없다. 방과 후마다 음악실에서 기타를 배운다.',
    good: '신이 나고 친구가 생겨요',
    bad: '공부는 다른 애들보다 늦어져요',
    place: 'works:4',
    base: 'like',
    glad: true,
    board: (s) => [...someLessons(s, 1), 'self:1', 'academy:5', 'hobby:1', 'hobby:1', 'family'],
    price: 19,
    bill: '중고 기타',
    fx: '의욕+5 친구+5 꾸준-3',
    push: { 친구: 8 },
    child: '“기타 코드 세 개만 알면 된대. 나 벌써 하나 알아.”',
    back: 'o-band',
    after: 2,
    missed: '중1 봄에는 시험이 없었다. 그 저녁에 뭘 했는지는 아무도 기억을 못 한다.',
  },
  {
    key: 'ride',
    when: (s) => s.turn === 63,
    name: '둘이서 자전거로 강 끝까지',
    line: '주말마다 조금씩 달려서 8월에 끝까지 간다. 길마다 도장을 찍는 수첩이 있다.',
    good: '둘이 붙어 있는 시간이 생겨요',
    bad: '내 다리가 먼저 지치고 학원은 쉬어요',
    place: 'regions:3',
    base: 'easy',
    glad: true,
    board: (s) => [...someLessons(s, 1), 'self:' + weakOrder(s)[1], ...sameNights('hobby:3', 2), 'hobby:7'],
    price: 38,
    bill: '자전거 두 대 빌리기',
    fx: '신뢰+4 스트레스-3 체력-5',
    push: { 체력: -8, 신뢰: 22 },
    child: '“둘이? 하루 종일? …짐은 반반이다.”',
    back: 'o-ride',
    after: 2,
    missed: '도장 수첩은 사 놓기만 했다. 첫 칸부터 깨끗하다.',
  },
  {
    key: 'phone',
    when: (s) => s.turn === 66 && on(s, 'phone'),
    name: '휴대폰을 아이한테 맡긴다',
    line: '시간을 정하는 앱을 지운다. 밤에 걷던 것도 그만둔다. 알아서 한다.',
    good: '믿어 준 만큼 스스로 챙겨요',
    bad: '밤늦게까지 봐서 집중이 떨어져요',
    place: 'moments:5',
    base: 'balance',
    glad: true,
    fx: '신뢰+5 스스로+4 집중-4',
    push: { 집중: -7, 신뢰: 5, 피로: 3 },
    child: '“진짜 지운다? 되돌리기 없어?”',
    back: 'o-phone',
    after: 2,
    missed: '휴대폰은 밤마다 안방 충전기에 꽂혀 있었다. 아이는 충전기 소리까지 외웠다.',
  },
  {
    key: 'tour',
    when: (s) => s.turn === 75,
    name: '고등학교를 직접 가 본다',
    line: '토요일마다 한 군데씩, 다섯 군데를 돌아본다. 분식집에서 선배들 얘기도 듣는다.',
    good: '어느 학교가 맞는지 눈으로 봐요',
    bad: '토요일이 없어지고 내 체력이 빠져요',
    place: 'campus:1',
    base: 'balance',
    glad: true,
    board: (s) => [...someLessons(s, 3), 'self:' + weakOrder(s)[0], 'hobby:7', 'family'],
    price: 7,
    bill: '차비와 분식값',
    fx: '정보+9 의욕+2 체력-5',
    push: { 체력: -5 },
    child: '“급식도 먹어 볼 수 있어? 그게 제일 중요한데.”',
    back: 'o-tour',
    after: 2,
    missed: '고등학교는 홈페이지로만 봤다. 사진마다 하늘이 파랬다.',
  },
  {
    key: 'granny',
    when: (s) => s.turn === 81,
    name: '주말은 할머니 댁에서 보낸다',
    line: '금요일 저녁에 가서 일요일 밤에 온다. 문제집은 가방에서 안 나온다.',
    good: '스트레스가 풀리고 할머니가 웃으세요',
    bad: '남들 고등 수학 할 때 화투를 쳐요',
    place: 'outing:1',
    base: 'easy',
    glad: true,
    board: (s) => [...someLessons(s, 2), 'self:1', 'rest', 'family', 'family', 'family'],
    price: 12,
    bill: '할머니 댁 오가는 차비',
    fx: '스트레스-5 의욕+4 친구-4',
    push: { 스트레스: -6, 열정: 5 },
    child: '“할머니네는 밥때가 다섯 번이야. 나 좋아.”',
    back: 'o-granny',
    after: 2,
    missed: '그 겨울에도 할머니는 전화로만 물으셨다. “언제 오냐.”',
  },
  {
    key: 'dawn',
    when: (s) => s.turn === 87 && !on(s, 'separate'),
    name: '아침 여섯 시, 셋이 공부한다',
    line: '식탁에 셋이 앉는다. 아이는 문제집, 우리는 각자 배우고 싶던 걸 편다.',
    good: '공부하는 버릇이 들고 집이 가까워져요',
    bad: '셋 다 아침마다 피곤해요',
    place: 'moments3:3',
    base: 'balance',
    glad: false,
    board: (s) => [...someLessons(s, 3), 'self:' + weakOrder(s)[0], 'self:1', 'family'],
    price: 5,
    bill: '식탁에 달 등',
    fx: '집중+4 신뢰+3 부부+2 체력-4 피로+4',
    push: { 피로: 6, 집중: 9, 신뢰: 9, 체력: -5 },
    child: '“나 혼자 일어나는 거 아니지? 그럼 해. 사흘은 볼게.”',
    back: 'o-dawn',
    after: 2,
    missed: '아침 여섯 시의 식탁에는 그릇만 있었다.',
  },
  {
    key: 'swap',
    when: (s) => s.turn === 93,
    name: '친구와 과목을 바꿔 가르친다',
    line: '학원을 끊은 저녁 이틀, {아이}이/가 {친구}을/를 가르치고 {친구}이/가 {아이}을/를 가르친다.',
    good: '학원비가 줄고 배운 게 오래 남아요',
    bad: '둘이 만나면 반은 놀아요',
    place: 'moments4:8',
    base: 'balance',
    glad: true,
    board: (s) => [
      ...someLessons(s, 1),
      'study:' + weakOrder(s)[0],
      'study:' + weakOrder(s)[1],
      ...['self:1', 'hobby:1', 'family'],
    ],
    fx: '친구+5 표현+1 집중-2',
    push: { 친구: 8 },
    child: '“{친구}이/가 선생님이래. 웃겨. …나도 선생님이지만.”',
    back: 'o-swap',
    after: 1,
    missed: '{친구}과/와 서로 가르치기로 한 화요일은 학원 보강으로 찼다.',
  },
  {
    key: 'savings',
    when: (s) => s.turn === 99 && !on(s, 'separate'),
    name: '셋이 떠날 여행 적금을 든다',
    line: '한 달에 20만 원. 수능이 끝나면 그 돈으로 떠난다. 그때까지는 안 깬다.',
    good: '셋이 같은 날을 기다려요',
    bad: '석 달 동안 60만 원이 묶여요',
    place: 'moments4:3',
    base: 'balance',
    glad: true,
    board: (s) => [...someLessons(s, 2), ...weakOrder(s).slice(0, 2).map((k) => 'self:' + k), 'hobby:7', 'family'],
    monthly: 20,
    bill: '여행 적금',
    fx: '신뢰+4 부부+4 의욕+2',
    child: '“어디 갈지는 내가 정한다. 돈은 {나}이/가 내고.”',
    back: 'o-savings',
    after: 2,
    missed: '여행 적금은 은행 앱 화면까지 갔다가 뒤로 나왔다.',
  },
  {
    key: 'teach',
    when: (s) => s.turn === 102,
    name: '동네 5학년을 가르친다',
    line: '토요일마다 동네 도서관에서 초등학생 한 명의 수학을 봐 준다.',
    good: '가르치면서 저도 배워요',
    bad: '제 시험공부 할 토요일이 없어져요',
    place: 'library',
    base: 'balance',
    glad: true,
    board: (s) => [...someLessons(s, 2), 'self:1', 'study:' + weakOrder(s)[0], 'hobby:1', 'family'],
    fx: '의욕+4 스스로+5 표현+1 피로+2',
    push: { 피로: 4, 열정: 6 },
    child: '“걔가 나를 선생님이라고 부른대. 나 셔츠 입어야 돼?”',
    back: 'o-teach',
    after: 1,
    missed: '토요일 도서관에는 다른 집 고등학생이 갔다.',
  },
  {
    key: 'desk',
    when: (s) =>
      s.turn === 105 && !on(s, 'separate') && !atCamp(s) && !s.due.some((d) => d.id === 'd-winter-camp'),
    name: '거실을 독서실로 바꾼다',
    line: '텔레비전을 치우고 책상 세 개를 놓는다. 총무는 {아이}이/가 맡는다.',
    good: '다 같이 앉으니 집중이 잘돼요',
    bad: '어른들은 저녁에 할 게 없어요',
    place: 10,
    base: 'balance',
    glad: false,
    board: (s) => [...someLessons(s, 3), ...weakOrder(s).slice(0, 3).map((k) => 'self:' + k)],
    price: 36,
    bill: '중고 책상 세 개',
    fx: '집중+5 신뢰+2 부부-4 체력-3',
    push: { 집중: 10, 부부: -8 },
    child: '“내가 총무야? 그럼 벌점도 줄 수 있어?”',
    back: 'o-desk',
    after: 1,
    missed: '거실 텔레비전은 그 겨울에도 제자리에 있었다. 소리만 줄였다.',
  },
  {
    key: 'solo',
    when: (s) => s.turn === 108 && s.seen['d-quitall'] == null && lessonCount(s.board) > 0,
    name: '학원을 다 끊고 혼자 한다',
    line: '학교에서 밤 열 시까지 남아서 하고 온다. 학원비는 0원이다.',
    good: '돈이 남고 제 힘으로 공부해요',
    bad: '막히면 물어볼 데가 없어요',
    place: 8,
    base: 'study',
    glad: (s) => s.자율 >= 52,
    board: (s) => [...weakOrder(s).slice(0, 4).map((k) => 'self:' + k), 'online:1', 'rest', 'family'],
    fx: '스스로+6 의욕+3 정보-6',
    push: { 열정: 8, 집중: 4 },
    child: '“진짜 다? …나 말해 놓고 좀 무서운데.”',
    back: 'o-solo',
    after: 2,
    missed: '학원을 다 끊는 얘기는 저녁상에서 한 번 나왔다가 국이 식기 전에 들어갔다.',
  },
  {
    key: 'lunch',
    when: (s) => s.turn === 111,
    name: '저녁 도시락을 싼다',
    line: '학교에서 저녁까지 먹는 석 달이다. 날마다 여섯 시에 교문 앞으로 가져다준다.',
    good: '든든하게 먹고 덜 지쳐요',
    bad: '내 체력이 빠지고 장을 매일 봐요',
    place: 'moments2:5',
    base: 'balance',
    glad: true,
    monthly: 14,
    bill: '도시락 반찬값',
    fx: '신뢰+4 체력-5',
    push: { 피로: -7, 체력: -7, 신뢰: 5 },
    child: '“콩은 빼 줘. 멸치도. 시금치도. …김치는 돼.”',
    back: 'o-lunch',
    after: 1,
    missed: '고3 여름 저녁은 학교 앞 편의점이 챙겼다.',
  },
]

// ── 카드 다루기 ───────────────────────────────────────
const onceOf = (key) => onceDirs.find((c) => c.key === key)
// 이번 계절에 고른 한정 카드. 계절이 바뀌면 저절로 없는 것이 된다.
function onceNow(s) {
  if (!s.once) return null
  for (const key in s.once) if (s.once[key] === s.seasonAt) return onceOf(key) || null
  return null
}
// 고르기 전에 석 달을 어림할 때 넣어 보는 값
const onceWith = (s, key) => (key ? { once: { ...s.once, [key]: s.turn }, seasonAt: s.turn } : {})
const onceCost = (c) => (c?.price || 0) + (c?.monthly || 0) * 3
const onceBoard = (s, c) =>
  arrangeWeek(cheaper(s, c.board ? c.board(s) : planBoard(s, c.base).filter((k) => k !== 'rest')))
const onceGlad = (s, c) => c.base === s.wishDir || (typeof c.glad === 'function' ? !!c.glad(s) : !!c.glad)
// 이번 계절에 나온 한정 카드 한 장. 통장이 빈 집에는 돈 드는 카드가 나오지 않는다.
function onceOffer(s) {
  if (finished(s) || year(s) >= 10 || s.repeatMode === 3) return null
  return onceDirs.find((c) => c.when(s) && s.현금 > onceCost(c) + 60) || null
}
// 한정 카드가 앉을 자리. 석 달을 셈해 보고 가장 못한 카드를 내보낸다.
// 아이가 바란 카드, 돈 아끼는 카드, 지난 계절에 고른 카드, 힘든 철에 힘이 되는 카드는 그대로 둔다.
function onceSeat(s, rows) {
  const helps = spellOf(s)?.help?.dir || []
  const worth = (r) =>
    r.total / 2 +
    r.change.열정 / 8 +
    r.change.신뢰 / 4 -
    (r.change.피로 + r.change.스트레스) / 8 +
    r.net / 60
  const keep = (list) => rows.filter((r) => !list.includes(r.key)),
    must = [s.wishDir, 'save', s.dir],
    open = keep([...must, ...helps])
  return (open.length ? open : keep(must)).reduce((a, b) => (worth(b) < worth(a) ? b : a)).key
}
// 고른 그 자리에서 돈을 내고, 뒷이야기를 부른다. 안 고른 카드는 앨범에 한 줄로 남는다.
function settleOnce(s, key) {
  const c = onceOffer(s)
  if (!c) return null
  if (key !== c.key) {
    const list = (s.passedBy ||= [])
    if (!list.some((r) => r.key === c.key)) list.push({ key: c.key, turn: s.turn })
    return null
  }
  ;(s.once ||= {})[c.key] = s.turn
  const moved = applyEffects(s, [c.fx, c.price && '현금-' + c.price].filter(Boolean).join(' '))
  const id = typeof c.back === 'function' ? c.back(s) : c.back
  queueKey(s, id, c.after || 2, { title: '이번 ' + seasons[seasonOf(s)] + '에만', say: c.name, turn: s.turn })
  note(s, '이번 ' + seasons[seasonOf(s)] + '에만', tell(s, c.line), c.place || 'gym', true)
  return { card: c, moved }
}

// ── 아이가 거는 조건 ───────────────────────────────────
// {점}은 석 달 뒤 어림보다 조금 높은 점수다. 그대로 두면 반반이고, 그 과목 저녁을 늘리면 거의 이긴다.
const betLines = [
  '“대신 {시험} {과목} {점}점은 넘길게.”',
  '“공짜로 해 달라는 거 아니야. {시험} {과목}, {점}점. 어때?”',
  '“내기할래? {시험} {과목} {점}점 넘으면 내가 이긴 거야.”',
  '“종이 줘 봐. {시험} {과목} {점}점. 이름도 쓸게.”',
  '“{나}이/가 하나 들어줬으니까 나도 하나. {과목} {점}점.”',
  '“나도 하나 걸게. {시험} 때 {과목} {점}점.”',
  '“{과목} {점}점. 너무 높나? 아니야, 그냥 적어.”',
  '“{점}점. {과목}. {시험}. 두 번 말 안 해.”',
  '“못 믿겠으면 적어 놔. {시험} {과목} {점}점이야.”',
  '“{친구}한테도 말해 놨어. {시험} {과목} {점}점 넘는다고.”',
  '“{과목}은 원래 싫은데 {점}점은 해 볼게. {시험}까지.”',
  '“그럼 나도 뭐 해야지. {시험} {과목} {점}점. 됐지?”',
]
// 초등학생은 점수 대신 할 일을 하나 건다. [할 일, 아이가 한 말, 지켰을 때, 못 지켰을 때]
const betDeeds = [
  [
    '자기 전에 책가방 싸기',
    '“대신 책가방은 자기 전에 내가 쌀게. 진짜로.”',
    '책가방은 약속대로 밤마다 쌌다. 어느 날 아침에는 내 가방도 싸져 있었다. 지갑이 빠져 있었다.',
    '책가방 싸기는 3주를 갔다. 그다음부터는 가방이 밤마다 현관에서 나를 기다렸다.',
  ],
  [
    '아침에 한 번 부르면 일어나기',
    '“대신 아침에 한 번만 부르면 일어날게. 한 번만 불러야 돼.”',
    '아침에 한 번만 불러도 일어났다. 두 번째 부를 준비를 하던 내 목이 남았다.',
    '아침에 부르는 횟수는 한 번에서 네 번으로 돌아왔다. “한 번은 했잖아. 첫날에.”',
  ],
  [
    '숙제 먼저 하고 놀기',
    '“그럼 숙제 먼저 하고 놀게. 순서만 바꾸면 되잖아.”',
    '숙제부터 하고 놀았다. {친구}이/가 문 앞에서 기다리다가 같이 앉아서 했다.',
    '숙제는 놀고 나서, 놀기는 숙제하기 전에 했다. 순서를 바꾼다더니 말의 순서만 바꿨다.',
  ],
  [
    '제 밥그릇은 제가 치우기',
    '“대신 내 밥그릇은 내가 치울게. 컵도.”',
    '밥그릇은 석 달 내내 제가 치웠다. {짝} 그릇까지 들고 가면서 말했다. “이건 서비스.”',
    '밥그릇은 싱크대 근처까지 왔다. 컵은 책상 위에 네 개가 모여 있었다.',
  ],
  [
    '주말마다 실내화 빨기',
    '“실내화 내가 빨게. 주말마다. 솔 어디 있어?”',
    '실내화를 주말마다 빨았다. 덜 마른 날에는 드라이기로 말렸다. 화장실이 발 냄새로 따뜻했다.',
    '실내화는 두 번 빨고 잊었다. 솔은 새것이라 {짝}이/가 창틀을 닦았다.',
  ],
  [
    '휴대폰 말고 책 한 쪽 읽고 자기',
    '“자기 전에 책 한 쪽 읽을게. 한 쪽은 진짜 읽을게.”',
    '한 쪽만 읽겠다던 책을 석 달 동안 세 권 읽었다. 넷째 권은 불을 끄러 갔다가 내가 읽었다.',
    '책은 11쪽에서 멈췄다. 열한 밤은 지킨 셈이라고 {아이}이/가 날짜를 셌다.',
  ],
]
const betSubjects = () => skills.slice(0, 5)
// 중학교 1학년 봄까지는 시험이 없어서 할 일을 건다.
const nextTest = (s) => {
  for (const turn of [s.turn + 1, s.turn + 2])
    if (examOf({ turn })) return { turn, name: examName({ turn }), week: examWeek({ turn }) }
  return null
}
const shortTest = (name) => (/중간/.test(name) ? '중간고사' : '기말고사')
const deedDue = (s) => s.turn + 3
// 저녁 시간표에 그 과목이 며칠 있나
const nightsFor = (board, sub) => board.filter((k) => slotSubject(k) === sub && !k.startsWith('hobby')).length
// 아이가 이번에 조건을 거나. 바라던 것을 들어준 계절에, 두 계절쯤은 지난 다음에 건다.
function betOffer(s) {
  if (s.bet || year(s) >= 10 || finished(s) || s.repeatMode === 3) return null
  const last = Math.max(-99, s.betAt ?? -99, ...(s.betLog || []).map((r) => r.turn))
  if (s.turn - last < 5 || roll(s, 'bet') > 0.74) return null
  if (year(s) < 4 || (year(s) === 4 && s.turn < 54)) {
    if (s.turn < START + 3) return null
    const used = (s.betLog || []).map((r) => r.deed),
      open = betDeeds.filter((d) => !used.includes(d[0]))
    if (used.filter(Boolean).length > 1) return null
    const [deed, ask] = pickOne(s, 'bet/deed', open)
    return { deed, turn: deedDue(s), ask: tell(s, ask) }
  }
  const test = nextTest(s)
  if (!test || typeof examGuess !== 'function') return null
  if (typeof examPlanned !== 'function') return null
  // 시험 치는 주까지 지금 시간표로 흘려보낸 아이에게 시험을 보게 해 짐작한다.
  const z = { ...s, flags: { ...s.flags }, week: 0 },
    weeks = (test.turn - s.turn) * 4 + test.week
  for (let i = 0; i < weeks; i++) {
    z.turn = s.turn + Math.floor(i / 4)
    passWeek(z, false)
  }
  const guess = examGuess(z, test.turn)
  // 이미 다 맞는 과목이나 손쓸 수 없는 과목은 걸지 않는다. 처진 과목일수록 먼저 건다.
  const open = guess.map((n, sub) => ({ n, sub })).filter(({ n }) => n >= 40 && n <= 91)
  if (!open.length) return null
  const { n, sub } = open.sort((a, b) => a.n - b.n)[Math.floor(roll(s, 'bet/sub') ** 1.5 * open.length)]
  // 열두 집을 끝까지 돌려 맞춘 값. 전날 밤에 같이 보기만 하면 절반쯤, 저녁 하루를 옮기면 열에 아홉은 넘는다.
  const goal = Math.round(n + 5)
  const said = betLines
    .map((t, i) => ({ t, i }))
    .filter(({ i }) => (s.said?.['bet' + i] ?? -99) === Math.min(...betLines.map((_, k) => s.said?.['bet' + k] ?? -99)))
  const line = pickOne(s, 'bet/line', said)
  const words = { 과목: betSubjects()[sub], 점: goal, 시험: shortTest(test.name) }
  return {
    ...{ sub, goal, turn: test.turn, name: test.name, line: line.i, had: nightsFor(s.board, sub) },
    ask: tell(s, line.t, words),
  }
}
// 약속을 받아 주거나, 그런 약속은 안 해도 된다고 한다.
function answerBet(s, offer, yes) {
  if (!offer || s.bet) return []
  const { line, ...bet } = offer
  s.betAt = s.turn
  if (line != null) (s.said ||= {})['bet' + line] = s.turn
  if (!yes) return applyEffects(s, '의욕+2')
  s.bet = { ...bet, dir: s.dir, work: 0 }
  return []
}
// 약속한 과목의 저녁을 늘려 둔 주마다 시험에서 받을 몫이 쌓인다. 전날 밤에 고른 몫과 같은 자리(s.eve)에 모은다.
const betEase = 2.1,
  betMost = 10
function betWeek(s) {
  const bet = s.bet
  if (!bet || bet.sub == null || bet.turn < s.turn) return
  const more = nightsFor(s.board, bet.sub) - (bet.had || 0),
    was = Math.min(betMost, (bet.work || 0) * betEase)
  if (more <= 0) return
  bet.work = round((bet.work || 0) + Math.min(2, more))
  const add = round(Math.min(betMost, bet.work * betEase) - was)
  if (s.eve?.turn !== bet.turn) s.eve = { turn: bet.turn, plus: {} }
  s.eve.plus = { ...s.eve.plus, [bet.sub]: round((s.eve.plus?.[bet.sub] || 0) + add) }
}
// 다음 계절의 저녁 한 칸은 아이가 정한다. 시험 약속은 시험날 화면(examday.js)이 갚고, 할 일은 여기서 갚는다.
const childDay = 5
const childChoice = (s) => 'hobby:' + (s.친구 >= 50 || s.wish === 1 ? 1 : favoriteHobby(s))
// 계절이 바뀌는 달을 열 때 부른다. 석 달 동안 스스로 한 만큼 지킨 것으로 친다.
function closeDeed(s) {
  const bet = s.bet
  if (!bet?.deed || bet.turn > s.turn) return
  const won = roll(s, 'deed/' + bet.deed) < limit(0.3 + (s.자율 - 40) * 0.02 + (s.성실 - 50) * 0.008, 0.25, 0.9)
  ;(s.betLog ||= []).push({ turn: s.turn, deed: bet.deed, won, forgave: false })
  s.bet = null
  applyEffects(s, won ? '신뢰+3 의욕+3 스스로+3' : '꾸준-2')
  if (won) s.flags.childPicks = s.turn
}
// 결과를 못 보고 시험이 지나간 약속은 그 달 시험지를 찾아 적어 둔다.
function closeLateBet(s) {
  const bet = s.bet
  if (!bet || bet.sub == null || bet.turn >= s.turn) return
  const row = (s.marksLog || []).find((r) => r.turn === bet.turn)?.rows[bet.sub]
  s.bet = null
  if (!row) return
  const won = row.score >= bet.goal
  ;(s.betLog ||= []).push({ turn: bet.turn, sub: bet.sub, goal: bet.goal, score: row.score, won, forgave: !won })
  if (won) s.flags.childPicks = s.turn + ((3 - (s.turn % 3)) % 3)
}
// 이번 계절에 끝난 할 일 약속을 결산에 한 줄로 적는다.
function deedLine(s) {
  const done = (s.betLog || []).find((r) => r.deed && r.turn === s.turn),
    row = done && betDeeds.find((d) => d[0] === done.deed)
  return row ? { name: row[0], won: done.won, text: tell(s, row[done.won ? 2 : 3]) } : null
}
// 냉장고에 붙은 쪽지. 며칠 남았는지와, 그 과목 저녁을 늘려서 보낸 주를 같이 적는다.
function betNote(s) {
  const bet = s.bet
  if (!bet) return null
  if (bet.deed) return { name: bet.deed, left: '계절이 바뀔 때까지', weeks: 0 }
  const left = (bet.turn - s.turn) * 4 + examWeek({ turn: bet.turn }) - s.week
  return {
    name: `${shortTest(bet.name)} ${betSubjects()[bet.sub]} ${bet.goal}점`,
    left: left > 0 ? left + '주 남았어요' : '이번 주예요',
    weeks: Math.min(5, Math.floor(bet.work || 0)),
  }
}

// ── 한 바퀴 돌아온 이야기 ──────────────────────────────
const storiesOnce = [
  {
    id: 'o-swim',
    chain: true,
    topic: '놀이',
    place: 'living',
    who: 'child',
    face: 'sulky',
    alarm: 'talk',
    title: '남의 레인으로 들어온 아이',
    text: '수영 대회 배영 50미터. {아이}은/는 천장만 보고 가다가 옆 레인으로 넘어갔다. 4번에서 출발해 5번으로 들어왔고, 둘 다 실격이다. 집에 와서도 수건을 쓰고 있던 {아이}이/가 물었다. “그래도 끝까지 갔잖아. 그건 쳐줘?”',
    pick: [
      {
        say: '종이에 상장을 만들어 준다',
        mark: '웃기',
        fx: '의욕+6 신뢰+4 꾸준-2',
        then: '{짝}이/가 ‘남보다 멀리 간 상’이라고 썼다. {아이}은/는 그걸 방문에 붙였다. 이틀 뒤에 5번 레인 아이네 집에서 전화가 왔다. 그 상, 하나만 더 써 줄 수 있느냐고 하신다.',
        place: 'room',
        face: 'cheer',
      },
      {
        say: '“천장에 있는 등을 보고 가 봐”',
        mark: '밀기',
        fx: '집중+4 꾸준+4 의욕-3',
        then: '{아이}은/는 거실에 누워 형광등을 보면서 팔을 돌렸다. 9월에 다시 갔을 때는 똑바로 헤엄쳤다. 대신 끝에서 벽에 머리를 박았다. 등은 봤는데 벽은 못 봤다고 한다.',
        place: 'living',
        face: 'giggle',
      },
      {
        say: '5번 레인 아이한테 사과하러 간다',
        mark: '함께',
        fx: '친구+7 체력-3 현금-2',
        then: '{아이}이/가 고개를 숙이자 그 애가 말했다. “괜찮아. 나 꼴찌 할 뻔했는데.” 둘은 매점에서 컵라면을 먹었다. 알고 보니 같은 학교 5학년이었다. 교실도 바로 위층이었다.',
        place: 'snack',
        who: 'friend',
        face: 'giggle',
      },
    ],
  },
  {
    id: 'o-cook',
    chain: true,
    topic: '집',
    place: 'kitchen',
    who: 'family',
    face: 'proud',
    alarm: 'talk',
    title: '반찬은 다 됐는데',
    text: '할머니까지 모신 일요일이다. {아이}이/가 계란말이에 두부, 김까지 차려 놓고 밥솥을 열었다. 쌀이 물에 그대로 잠겨 있다. 취사를 안 눌렀다. 할머니는 벌써 숟가락을 드셨다.',
    pick: [
      {
        say: '“반찬부터 먹지 뭐” 하고 먼저 집는다',
        mark: '기다리기',
        fx: '신뢰+5 스스로+5 피로+3',
        then: '할머니가 계란말이를 두 개씩 집으셨다. “밥이 없으니까 이게 다 들어가네.” 밥은 반찬이 떨어진 다음에 됐다. 넷이서 맨밥을 김에 싸 먹었다. {아이}은/는 그날부터 쌀을 씻기도 전에 취사부터 누른다.',
        face: 'giggle',
      },
      {
        say: '얼른 즉석밥을 데운다',
        mark: '나서기',
        fx: '짜증-3 의욕-3 신뢰+3 현금-1',
        then: '저녁은 제시간에 먹었다. {아이}은/는 제가 안친 밥을 끝까지 기다렸다. 다들 배를 두드리는데 밥솥이 말했다. “맛있는 밥이 완성되었습니다.” 할머니가 밥그릇을 도로 내미셨다.',
        face: 'proud',
      },
      {
        say: '“순서를 적어서 붙여 놓자”',
        mark: '규칙',
        fx: '꾸준+6 스스로+3 의욕-3',
        then: '밥솥에 {아이} 글씨로 종이가 붙었다. ‘1. 쌀 2. 물 3. 누르기.’ 다음 날 아침에 그걸 보고 웃던 {짝}이/가 저녁에 취사를 안 눌렀다. 종이에 4번이 생겼다. ‘4. {다른부모}도 누르기.’',
        face: 'home',
      },
    ],
  },
  {
    id: 'o-vote-win',
    chain: true,
    topic: '학교',
    place: 'living',
    who: 'child',
    face: 'startled',
    alarm: 'bell',
    title: '화장실 휴지 회장',
    text: '“나 됐어. 근데 큰일 났어.” {아이}이/가 전교 회장이 됐다. 공약은 ‘화장실에 휴지가 안 떨어지게’였다. 교장 선생님이 오늘 그러셨다고 한다. “잘됐네. 그럼 회장이 날마다 확인해 주면 되겠다.”',
    pick: [
      {
        say: '휴지 한 상자를 사 보낸다',
        mark: '돈',
        fx: '의욕+4 현금-6 스스로-2',
        then: '서른 개가 이틀 만에 없어졌다. 애들이 휴지로 축구를 하고 있었다고 한다. {아이}의 첫 회의 안건은 ‘휴지로 축구 금지’였다. 찬성이 한 표 모자랐다.',
        place: 'hallway',
        face: 'uneasy',
      },
      {
        say: '“같이 확인할 사람부터 모아”',
        mark: '맡기기',
        fx: '스스로+7 친구+4 피로+4',
        then: '층마다 휴지 반장이 생겼다. 여섯 명 가운데 둘은 선거에서 떨어진 후보였다. “걔네가 진짜 꼼꼼해.” {아이}은/는 회의 간식을 그 둘 것부터 챙겼다. 한 명은 벌써 내년 공약을 준비한다고 한다.',
        place: 'classroom',
        who: 'friend',
        face: 'proud',
      },
      {
        say: '“약속했으면 네가 해야지”',
        mark: '규칙',
        fx: '꾸준+7 스스로+3 스트레스+5',
        then: '{아이}은/는 쉬는 시간마다 화장실 여덟 군데를 돌았다. 학기 끝에 교장 선생님이 상을 주셨다. 이름이 ‘화장실 지킴이상’이다. 어디에 걸지 셋이 의논했다. 화장실은 {아이}이/가 싫다고 했다.',
        place: 'living',
        who: 'family',
        face: 'giggle',
      },
    ],
  },
  {
    id: 'o-vote-lose',
    chain: true,
    topic: '학교',
    place: 'living',
    who: 'child',
    face: 'sulky',
    alarm: 'bell',
    title: '치킨에 진 휴지',
    text: '“열아홉 표 차이래.” {아이}이/가 어깨띠를 두른 채로 소파에 엎드렸다. 공약은 ‘화장실에 휴지가 안 떨어지게’였다. 이긴 애 공약은 ‘급식에 치킨’이었다.',
    pick: [
      {
        say: '“치킨은 나라도 찍었겠다”',
        mark: '웃기',
        fx: '의욕+5 신뢰+4 꾸준-3',
        then: '{아이}이/가 엎드린 채로 웃었다. “나도 걔 찍을 뻔했어.” 그날 저녁은 치킨이었다. 한 달이 지나도 급식에 치킨은 안 나왔다. {아이}은/는 급식표를 냉장고에 붙여 놓고 날마다 들여다본다.',
        face: 'giggle',
      },
      {
        say: '“휴지는 회장 아니어도 돼”',
        mark: '밀기',
        fx: '스스로+7 친구+3 피로+4',
        then: (s) =>
          `{아이}은/는 화장실 벽에 ‘휴지 없으면 6학년 2반으로’라고 써 붙였다. 일주일 만에 1학년들이 {아이}을/를 ‘휴지 ${s.family.girl ? '누나' : '형'}’이라고 불렀다. 담임 선생님이 전화로 웃으셨다. “회장보다 유명해요.”`,
        place: 'hallway',
        face: 'proud',
      },
      {
        say: '띠를 벗겨 주고 저녁부터 먹인다',
        mark: '쉬게',
        fx: '스트레스-7 신뢰+4 의욕-3',
        then: '밥을 두 그릇 비우고 나서야 말이 나왔다. “우리 반에서도 열한 표밖에 안 나왔어.” 반은 스물여섯 명이다. 누가 안 찍었나 세어 보려다가 {아이}이/가 종이를 접었다. “세면 뭐 해. 내일 걔네랑 피구해야 돼.”',
        place: 'kitchen',
        face: 'quiet',
      },
    ],
  },
  {
    id: 'o-contest',
    chain: true,
    topic: '학원',
    place: 'kitchenNight',
    who: 'family',
    face: 'startled',
    alarm: 'talk',
    title: '이틀 늦게 푼 4번',
    text: '경시대회 다섯 문제 가운데 {아이}은/는 하나를 풀었다. 참가비가 6만 원이니 한 문제에 6만 원이다. 이틀이 지난 저녁, 국을 뜨던 {아이}이/가 숟가락을 놓았다. “아, 4번. 알았다.”',
    pick: [
      {
        say: '밥상을 밀고 종이를 깔아 준다',
        mark: '함께',
        fx: '수학+3 신뢰+4 피로+4',
        then: '{아이}이/가 종이 세 장에 걸쳐 풀었다. {짝}은/는 첫 줄에서, 나는 둘째 줄에서 놓쳤다. 고개만 열심히 끄덕였다. {아이}이/가 연필을 내려놓고 물었다. “어디까지 알아들었어?” 국은 식어 있었다.',
        face: 'proud',
      },
      {
        say: '“밥은 먹고 풀자”',
        mark: '규칙',
        fx: '피로-4 꾸준+2 의욕-4',
        then: '다 먹고 앉으니 생각이 안 난다고 했다. {아이}은/는 그 뒤로 식탁에 연필을 한 자루 둔다. 수저통에 꽂아 놔서 할머니가 그걸로 국을 저으실 뻔했다.',
        place: 'kitchen',
        face: 'sulky',
      },
      {
        say: '경시대회 연 곳에 전화해 본다',
        mark: '나서기',
        fx: '의욕+7 정보+2 짜증+3',
        then: '“늦게 푼 것도 쳐주시나요?” 안 된다고 했다. 끊으려는데 그쪽에서 물었다. “그런데 어떻게 풀었대요?” {아이}이/가 전화를 받아서 끝까지 설명했다. 며칠 뒤에 작년 문제집 한 권이 택배로 왔다.',
        place: 'living',
        face: 'cheer',
      },
    ],
  },
  {
    id: 'o-jonghap',
    chain: true,
    topic: '학교',
    place: 'desk',
    who: 'me',
    face: 'uneasy',
    alarm: 'talk',
    title: '답은 아는데 왜는 모른다',
    text: '중학교 첫 수학 시간에 {아이}이/가 답을 먼저 말했다. 겨울에 종합반에서 다 배운 데다. 선생님이 물으셨다. “왜 그렇게 되지?” 집에 온 {아이}이/가 그 얘기를 꺼냈다. “답은 배웠는데 왜는 안 배웠어.”',
    pick: [
      {
        say: '겨울에 푼 문제집을 도로 편다',
        mark: '함께',
        fx: '수학+3 스스로+3 피로+5',
        then: '답 옆에 ‘왜’를 한 줄씩 적기로 했다. 한 쪽에 저녁이 다 갔다. 340쪽짜리 책이다. {아이}이/가 셈을 하더니 말했다. “이거 다 하면 나 고등학생이야.” 그래도 열두 쪽까지는 갔다.',
        face: 'focus',
      },
      {
        say: '종합반 선생님께 여쭤본다',
        mark: '묻기',
        fx: '정보+5 수학+1 의욕-3',
        then: (s) =>
          `“${s.family.mom ? '어머님' : '아버님'}, 그건 학교에서 배우는 거예요.” 학교에서는 학원에서 배운 줄 안다. {아이}은/는 도서관에서 책을 한 권 빌려 왔다. 제목이 ‘왜 마이너스끼리 곱하면 플러스일까’다. 학교도 학원도 아닌 데서 답이 나왔다.`,
        place: 'library',
        face: 'home',
      },
      {
        say: '“답이 맞으면 된 거지”',
        mark: '쉬게',
        fx: '스트레스-5 의욕+2 수학-1',
        then: '{아이}도 그런가 보다 했다. 다음 수학 시간에 선생님이 또 물으셨다. “이번에는 {친구}이/가 대답했어. 걔는 종합반도 안 다녔는데.” {아이}은/는 그날 저녁에 수학책을 첫 쪽부터 폈다.',
        face: 'quiet',
      },
    ],
  },
  {
    id: 'o-band',
    chain: true,
    topic: '놀이',
    place: 'works:4',
    who: 'child',
    face: 'uneasy',
    alarm: 'bell',
    title: '할 줄 아는 곡은 하나',
    text: '동아리 발표회 날이다. {아이}네 밴드가 할 줄 아는 노래는 한 곡이고, 길이는 3분이다. 순서표에는 15분이라고 적혀 있다. 무대 옆에서 {아이}이/가 나를 봤다. “우리 다섯 번 해야 돼.”',
    pick: [
      {
        say: '다섯 번 다 처음 듣는 것처럼 박수 친다',
        mark: '함께',
        fx: '의욕+7 신뢰+4 체력-5',
        then: '두 번째에 전교생이 가사를 외웠다. 네 번째에는 교장 선생님도 따라 하셨다. 마지막에는 {아이}네가 연주를 멈췄는데도 노래가 안 끝났다. 그 학교는 그해 졸업식에서도 그 노래를 불렀다.',
        face: 'cheer',
      },
      {
        say: '“사이사이에 네가 말을 해”',
        mark: '밀기',
        fx: '표현+3 친구+4 스트레스+4',
        then: '{아이}이/가 마이크를 잡고 한 명씩 소개했다. 드럼이 왜 늦게 들어오는지까지 말했다. 애들은 노래보다 그걸 더 좋아했다. 다음 발표회에도 와 달라고 했다. 밴드 말고 사회자로.',
        face: 'proud',
      },
      {
        say: '기타 선생님을 붙여 준다',
        mark: '돈',
        fx: '표현+3 현금-24 친구-2',
        then: '그날은 셋째 번에서 마이크가 꺼졌다. 한 달을 배우니 두 번째 곡이 생겼다. 들려줬더니 드럼이 말했다. “그거 나는 못 쳐.” {아이}은/는 요즘 레슨이 끝나면 드럼네 집에 들러 배운 걸 알려 준다.',
        place: 'room',
        face: 'focus',
      },
    ],
  },
  {
    id: 'o-ride',
    chain: true,
    topic: '가족',
    place: 'riverBike',
    who: 'me',
    face: 'sulky',
    alarm: 'talk',
    title: '도장 하나가 모자라다',
    text: '이틀을 달려 강 끝까지 왔다. 메달을 받으려고 수첩을 폈더니 칸 하나가 비었다. 12킬로 앞에서 {아이}이/가 “저기 있다” 했는데 내가 “이따 찍자” 하고 지나온 데다. {아이}이/가 나를 본다.',
    pick: [
      {
        say: '“돌아가자. 내가 그냥 가자고 했잖아”',
        mark: '나서기',
        fx: '신뢰+8 체력-9 피로+3',
        then: '24킬로를 더 탔다. 도장을 찍고 나니 해가 졌다. 앞에서 달리던 {아이}이/가 자꾸 뒤를 돌아봤다. “따라오고 있어?” 네발자전거를 처음 타던 날, 내가 뒤에서 뛰면서 하던 말이다.',
        place: 'wayHome',
        face: 'giggle',
      },
      {
        say: '빈칸에 볼펜으로 도장을 그린다',
        mark: '웃기',
        fx: '의욕+5 신뢰+3 꾸준-5',
        then: '{아이}이/가 진짜 도장보다 잘 그렸다. 메달을 주는 곳에서 직원이 수첩을 한 장씩 넘기다가 멈췄다. “이건 저희 것보다 예쁘네요.” 메달은 안 줬다. 음료수를 두 개 줬다.',
        place: 'office',
        face: 'giggle',
      },
      {
        say: '“네가 정해. 나는 따라갈게”',
        mark: '맡기기',
        fx: '스스로+7 신뢰+3 의욕-2 체력-3',
        then: '{아이}은/는 지도를 보고, 시계를 보고, 내 무릎을 봤다. “내년에 찍으러 오자. 그럼 한 번 더 와야 되잖아.” 수첩은 {아이} 책상에 있다. 그 칸이 보이게 펴 놨다.',
        place: 'roomDay',
        face: 'home',
      },
    ],
  },
  {
    id: 'o-phone',
    chain: true,
    week: 'before',
    topic: '폰',
    place: 'shutDoor',
    who: 'me',
    face: 'uneasy',
    alarm: 'knock',
    title: '울어도 주지 말라더니',
    text: '지난주에 {아이}이/가 제 휴대폰을 들고 안방에 왔다. “시험 끝날 때까지 갖고 있어. 내가 달라고 울어도 주지 마.” 시키지도 않은 일이다. 금요일 밤 열한 시, {아이}이/가 또 왔다. “줘.”',
    pick: [
      {
        say: '“울어도 주지 말라며”',
        mark: '규칙',
        fx: '집중+7 스스로+3 짜증+5',
        then: '{아이}은/는 문 앞에 앉아서 진짜로 우는 소리를 냈다. 그러다 저도 웃었다. 시험이 끝난 날 돌려줬더니 메시지가 312개였다. {아이}이/가 끝까지 넘겨 보고 말했다. “급한 건 하나도 없네.”',
        face: 'giggle',
      },
      {
        say: '10분만 쓰고 도로 달라고 한다',
        mark: '기다리기',
        fx: '스트레스-6 신뢰+4 집중-3',
        then: '{아이}은/는 답장 하나를 하고 시계를 봤다. 9분에 제 발로 와서 휴대폰을 내밀었다. “1분은 저금.” 그날부터 남긴 시간이 안방 달력에 적힌다. 지금까지 14분이 모였다.',
        face: 'proud',
      },
      {
        say: '“왜? 무슨 일 있어?”',
        mark: '묻기',
        fx: '친구+4 신뢰+4 피로+4',
        then: '“{친구} 생일이 열두 시부터란 말이야.” 정각에 축하한다고 보내고 {아이}은/는 휴대폰을 도로 줬다. 1분 뒤에 안방에서 벨이 울렸다. {친구}이/가 나한테 노래를 불러 달라고 했다. 자는 {짝} 옆에서 작게 불렀다.',
        place: 'room',
        face: 'giggle',
      },
    ],
  },
  {
    id: 'o-tour',
    chain: true,
    topic: '학교',
    place: 'paper',
    who: 'me',
    face: 'home',
    alarm: 'letter',
    form: 'letter',
    title: '아이가 매긴 고등학교 점수표',
    lines: [
      '급식 냄새: 둘째 학교가 이김',
      '화장실 휴지: 다섯 군데 가운데 셋만 있음',
      '버스에서 앉아 갈 수 있나: 넷째 학교만',
      '지나가는 선생님이 웃나: 둘째, 다섯째',
    ],
    text: '토요일마다 다섯 학교를 돌았다. 나는 대학에 몇 명 갔는지를 적었고, {아이}도 뭘 열심히 적었다. 오늘 둘이 종이를 바꿔 봤다.',
    pick: [
      {
        say: '{아이} 점수표대로 순서를 정한다',
        mark: '맡기기',
        fx: '의욕+6 신뢰+5 정보-3',
        then: '{아이}이/가 첫째로 꼽은 데는 내 표에서 넷째였다. 까닭을 물으니 휴지 얘기부터 했다. “3년 다닐 사람이 나잖아.” 내 표에는 그 말에 점수를 줄 칸이 없었다.',
        face: 'proud',
      },
      {
        say: '두 점수표를 더해서 등수를 낸다',
        mark: '함께',
        fx: '정보+5 신뢰+3 체력-4',
        then: '더해 보니 둘 다 별로라고 한 학교가 1등이 됐다. 셋이 종이를 들여다봤다. {짝}이/가 고개를 끄덕였다. “회의하면 원래 이렇게 돼.” {짝} 회사 구내식당도 그렇게 정해졌다고 한다.',
        place: 'living',
        who: 'family',
        face: 'giggle',
      },
      {
        say: '“그래도 대학 많이 보내는 데가 낫지”',
        mark: '밀기',
        fx: '정보+4 꾸준+4 신뢰-4',
        then: '{아이}이/가 내 종이를 끝까지 읽고 물었다. “여기 간 사람들은 3년 동안 재밌었대?” 그건 안 알아봤다. 다음 토요일에 그 학교 앞 분식집에 앉아 아이들한테 물어봤다. 반반이었다.',
        place: 'snack',
        who: 'child',
        face: 'quiet',
      },
    ],
  },
  {
    id: 'o-granny',
    chain: true,
    topic: '할머니',
    place: 'grandma',
    who: 'grandma',
    face: 'startled',
    tone: 'smile',
    alarm: 'talk',
    title: '겨울 내내 딴 화투 돈',
    text: '주말마다 할머니와 백 원짜리 화투를 쳤다. {아이}은/는 겨울 내내 이겼다. 오늘 할머니가 이불 밑에서 봉투를 꺼내셨다. “여태 네가 딴 돈이다. 세어 봐라.” 8만 4천 원이었다. 백 원짜리로는 있을 수 없는 돈이다.',
    pick: [
      {
        say: '“한 판 더 해서 다 잃어 드려”',
        mark: '웃기',
        fx: '신뢰+5 의욕+4 꾸준-3',
        then: '{아이}은/는 지려고 애를 썼다. 그런데 할머니가 좋은 패를 자꾸 내주셨다. 지는 솜씨도 할머니가 위였다. 봉투는 9만 1천 원이 돼서 집에 왔다.',
        face: 'giggle',
      },
      {
        say: '그 돈으로 할머니 찜질기를 산다',
        mark: '함께',
        fx: '스트레스-5 신뢰+4 현금-5',
        then: '모자라는 돈은 내가 보탰다. 할머니는 안 쓴다고 하셨는데 다음 주에 가 보니 전원이 켜져 있었다. “이거 얼마 줬냐.” {아이}이/가 대답했다. “할머니가 내신 거예요.” 할머니는 저녁상을 물리고서야 웃으셨다.',
        face: 'proud',
      },
      {
        say: '할머니 가방에 몰래 도로 넣는다',
        mark: '나서기',
        fx: '의욕+3 스트레스-4 짜증+3',
        then: '들키지 않고 나왔다고 셋이 차에서 손뼉을 쳤다. 집에 와서 {아이}이/가 점퍼를 벗는데 안주머니에서 그 봉투가 나왔다. 만 원이 늘어 있었다.',
        place: 'carBack',
        who: 'child',
        face: 'startled',
      },
    ],
  },
  {
    id: 'o-dawn',
    chain: true,
    topic: '가족',
    place: 'moments3:3',
    who: 'family',
    face: 'giggle',
    alarm: 'talk',
    title: '여섯 시, 아이가 내 공책을 본다',
    text: '아침 여섯 시 식탁에 셋이 앉은 지 두 달째다. {짝}은/는 영어 회화책 3쪽, 나는 고등 수학 첫 장이다. 문제집을 풀던 {아이}이/가 내 공책을 넘겨다봤다. “{나}, 거기 부호 틀렸어. 또.”',
    pick: [
      {
        say: '“그럼 네가 가르쳐 줘 봐”',
        mark: '묻기',
        fx: '수학+2 신뢰+5 피로+4',
        then: '{아이}이/가 한숨을 쉬고 연필을 들었다. 두 줄 설명하다가 멈췄다. “잠깐, 나도 이거 왜 그런지 모르네.” 저녁에 돌아와서 마저 가르쳐 줬다. 나한테 알려 주려고 학교에서 물어봤다고 한다.',
        face: 'focus',
      },
      {
        say: '“{짝}, 당신이 좀 봐 줘”',
        mark: '웃기',
        fx: '부부+6 신뢰+2 집중-3',
        then: '{짝}이/가 안경을 쓰고 들여다보더니 말했다. “이건 문제가 틀렸네.” {아이}이/가 답지를 폈다. 문제는 멀쩡했다. {짝}은/는 도로 영어책을 폈다. 두 달째 3쪽이다.',
        face: 'giggle',
      },
      {
        say: '나는 그만하고 아침밥을 한다',
        mark: '쉬게',
        fx: '체력+5 피로-3 꾸준-4',
        then: '냄비를 올리는데 등 뒤에서 {아이}이/가 말했다. “{나} 자리가 비니까 이상해.” 다음 날부터 국그릇 옆에 수학책을 같이 놓았다. 부호는 국 냄새를 맡으면서 틀렸다.',
        place: 'kitchen',
        who: 'child',
        face: 'home',
      },
    ],
  },
  {
    id: 'o-swap',
    chain: true,
    topic: '친구',
    place: 'living',
    who: 'friend',
    face: 'startled',
    alarm: 'bell',
    title: '친구가 내민 수업료 봉투',
    text: '화요일은 {아이}이/가 수학을, 목요일은 {친구}이/가 한국사를 가르친다. 학원 두 군데 값이 안 나간다. 오늘 {친구}이/가 봉투를 내밀었다. 겉에 ‘이번 달 수업료’라고 적혀 있다. 꽤 두툼하다.',
    pick: [
      {
        say: '받아서 열어 본다',
        mark: '묻기',
        fx: '친구+7 신뢰+2 꾸준-3',
        then: '떡볶이집 쿠폰이 열두 장 들어 있었다. 열 장이면 한 접시다. “제 전 재산이에요.” {아이}은/는 받은 날로 {친구}을/를 데리고 그 집에 갔다. 두 장은 다음 달 수업료로 돌려줬다.',
        place: 'snack',
        face: 'giggle',
      },
      {
        say: '“친구끼리 무슨 돈이야” 하고 돌려준다',
        mark: '규칙',
        fx: '스스로+5 친구+2 의욕-3',
        then: '{친구}이/가 봉투를 도로 넣었다. “그럼 저도 목요일 수업료는 안 받을게요.” {아이}이/가 고개를 들었다. “받으려고 했어?” 둘은 다음 주부터 숙제를 내 준다. 안 해 오면 떡볶이를 산다.',
        face: 'giggle',
      },
      {
        say: '저녁을 차려 둘 다 먹인다',
        mark: '함께',
        fx: '친구+4 신뢰+4 체력-5 현금-3',
        then: '{친구}은/는 밥을 두 그릇 먹고 {아이}한테 말했다. “네 수업은 그냥 그런데 이 집 밥은 1타야.” 그 뒤로 목요일 수업도 우리 집에서 한다. {친구}네 집은 목요일마다 공사 중이라고 한다.',
        place: 'kitchenNight',
        face: 'cheer',
      },
    ],
  },
  {
    id: 'o-savings',
    chain: true,
    topic: '돈',
    place: 'bank',
    who: 'me',
    face: 'home',
    alarm: 'pay',
    form: 'letter',
    title: '보낸 사람 이름에 적힌 말',
    lines: ['온천가자: 5천 원', '탕세개짜리: 5천 원', '수학망함: 5천 원', '그래도간다: 5천 원'],
    text: '여행 적금 통장을 열어 보니 {아이}이/가 제 용돈에서 돈을 보내고 있었다. 보낸 사람 이름 칸에 저렇게 적어서. 일곱 글자까지만 들어간다.',
    pick: [
      {
        say: '나도 이름 칸에 답을 적어 보낸다',
        mark: '웃기',
        fx: '신뢰+7 부부+2 현금-3',
        next: 'o-savings-trip:16',
        then: '‘탕은네개로’라고 적어 만 원을 보냈다. 그날부터 통장이 단톡방이 됐다. {짝}도 ‘회도먹자’ 하고 들어왔다. 은행에서 전화가 왔다. 한 달에 쉰두 번 보내셨는데 본인이 맞느냐고 했다.',
        place: 'living',
        who: 'couple',
        face: 'giggle',
      },
      {
        say: '‘수학망함’이 뭔지 물어본다',
        mark: '묻기',
        fx: '스트레스-5 수학+1 의욕-3',
        next: 'o-savings-trip:16',
        then: '“그건 통장에 말한 거지, {나}한테 말한 게 아니야.” {아이}이/가 방에 들어갔다가 시험지를 들고 도로 나왔다. 둘이 다 고치고 나니 아홉 시였다. 9시 4분에 5천 원이 들어왔다. ‘말하니낫다’.',
        place: 'desk',
        face: 'quiet',
      },
      {
        say: '용돈은 {아이} 통장에 돌려보낸다',
        mark: '돈',
        fx: '의욕+4 현금-4 스스로-2',
        next: 'o-savings-trip:16',
        then: '2만 원을 돌려보냈더니 10분 만에 적금으로 다시 들어왔다. 이름 칸에 ‘받지마’라고 적혀 있었다. 나중에 온천에 가면 방은 돈 낸 사람이 먼저 고르는 거라고 한다.',
        place: 'roomDay',
        face: 'proud',
      },
    ],
  },
  {
    // 수능이 끝난 겨울, 그 적금으로 떠나는 날. 재수를 시작하기 전이다.
    id: 'o-savings-trip',
    chain: true,
    if: (s) => !!s.sat && s.turn < 120,
    topic: '가족',
    place: 'train',
    who: 'family',
    face: 'giggle',
    tone: 'smile',
    alarm: 'pay',
    photo: true,
    title: '5천 원씩 모아서 온천',
    text: '여행 적금을 깼다. 우리가 넣은 60만 원에, {아이}이/가 보낸 5천 원이 서른한 번 더해져 있었다. 수능이 끝난 겨울, 온천 가는 기차에서 {짝}이/가 그 통장을 폈다. 이름 칸마다 말이 적혀 있다.',
    pick: [
      {
        say: '처음부터 소리 내어 읽어 준다',
        mark: '함께',
        fx: '신뢰+8 스트레스-6 현금-22',
        then: '‘수학망함’에서 셋이 웃었다. ‘오늘은못넣음’은 고3 봄이었다. ‘다섯달남음’, ‘네달남음’을 읽다가 {짝} 목소리가 이상해졌다. {아이}이/가 통장을 가져가 창밖을 보며 말했다. “터널 지나서 그래.” 터널은 없었다.',
        face: 'quiet',
      },
      {
        say: '방 고르는 건 {아이}한테 맡긴다',
        mark: '맡기기',
        fx: '의욕+6 신뢰+4 현금-31',
        then: '{아이}은/는 산이 보이는 방을 혼자 차지했다. 돈 낸 사람이라고 했다. 밤 열 시에 그 방 문이 열렸다. “혼자 있으니까 텔레비전도 재미없어.” 셋이 한 방에 이불을 깔았다. 좋은 방은 밤새 비어 있었다.',
        place: 'living',
        face: 'giggle',
      },
    ],
  },
  {
    id: 'o-teach',
    chain: true,
    topic: '꿈',
    place: 'kitchenNight',
    who: 'me',
    face: 'uneasy',
    alarm: 'talk',
    title: '5학년이 또 물어본 질문',
    text: '토요일마다 도서관에서 5학년을 가르치는 {아이}이/가 심각한 얼굴로 들어왔다. “걔가 분수 나눗셈은 왜 뒤집어서 곱하냬.” 들어 본 질문이다. 그때도 물어본 사람은 5학년이었다.',
    pick: [
      {
        say: '“너도 물었어” 하고 식빵을 꺼낸다',
        mark: '함께',
        fx: '신뢰+6 표현+1 체력-3',
        then: '식빵을 반으로, 또 반으로 잘랐다. {아이}이/가 조각을 세더니 무릎을 쳤다. 토요일에 식빵 한 봉지를 사 들고 나갔다. 저녁에 와서 말했다. “걔 알아들었어. 빵이 없어져서 확인은 못 했어.”',
        place: 'kitchen',
        face: 'giggle',
      },
      {
        say: '“너는 뭐라고 대답했는데?”',
        mark: '묻기',
        fx: '스스로+7 표현+1 피로+4',
        then: '“원래 그런 거라고 했지.” 말해 놓고 {아이}이/가 제 입을 막았다. 그날 밤 방에서 가위 소리가 났다. 토요일에 5학년이 색종이 조각을 들고 “어, 진짜 뒤집히네” 했다고 한다. {아이}은/는 그 얘기를 저녁 내내 했다.',
        place: 'desk',
        face: 'proud',
      },
      {
        say: '“네 시험이 먼저지. 그만둘래?”',
        mark: '밀기',
        fx: '집중+4 꾸준+3 의욕-4',
        then: '“걔 다음 주에 시험이야. 거기까지만.” {아이}은/는 제 시험지보다 그 애 시험지를 먼저 채점했다. 72점이었다. 지난번에는 40점대였다. {아이}은/는 그걸 사진으로 찍어 뒀다. 제 것은 안 찍는다.',
        place: 'library',
        who: 'child',
        face: 'quiet',
      },
    ],
  },
  {
    id: 'o-desk',
    chain: true,
    topic: '집',
    place: 'living',
    who: 'family',
    face: 'giggle',
    alarm: 'letter',
    form: 'letter',
    title: '거실 독서실 벌점표',
    lines: [
      '{다른부모}: 과자 봉지 소리, 2점',
      '{다른부모}: 한숨, 1점',
      '{나}: 전화 받으러 나가서 안 돌아옴, 3점',
      '총무: 없음',
    ],
    text: '텔레비전을 치우고 거실에 책상 세 개를 놓은 지 한 달이다. 총무는 {아이}다. 오늘 벽에 벌점표가 붙었다.',
    pick: [
      {
        say: '벌점만큼 바닥을 닦는다',
        mark: '규칙',
        fx: '집중+6 신뢰+3 체력-5',
        then: '걸레를 밀고 지나가니 {아이}이/가 발만 들어 줬다. 눈은 책에 그대로 있었다. 그날 {아이}은/는 두 시간을 안 일어났다. 바닥 닦는 사람이 둘이나 있어서 나갈 길이 없었다고 한다.',
        face: 'focus',
      },
      {
        say: '{짝}이랑/랑 억울하다고 편지를 쓴다',
        mark: '웃기',
        fx: '부부+7 의욕+3 집중-3',
        then: '‘한숨은 소리가 아니라 숨입니다.’ {짝}이/가 두 장을 썼다. {아이}은/는 빨간 펜으로 고쳐서 돌려줬다. 맞춤법이 세 군데 틀렸다. 벌점이 3점 늘었다.',
        who: 'couple',
        face: 'giggle',
      },
      {
        say: '“텔레비전 도로 놓을까?”',
        mark: '쉬게',
        fx: '스트레스-5 부부+4 집중-4',
        then: '{아이}이/가 벌점표를 떼어 텔레비전 있던 자리에 붙였다. “이게 더 재밌어.” {짝}은/는 그날 밤 이불 속에서 휴대폰으로 드라마를 봤다. 이어폰이 빠진 줄 모르고. 아침에 벌점이 한 줄 늘어 있었다.',
        face: 'giggle',
      },
    ],
  },
  {
    id: 'o-solo',
    chain: true,
    topic: '학원',
    place: 'kitchenNight',
    who: 'me',
    face: 'home',
    alarm: 'phone',
    title: '비워 뒀다는 내 자리',
    text: (s) =>
      `학원을 다 끊고 두 달이 지났다. 최 실장이 메시지를 보냈다. ‘${s.family.mom ? '어머님' : '아버님'}, {이름} 자리는 제가 비워 뒀어요. 언제든요.’ {아이}이/가 옆에서 읽었다. “진짜 비어 있나 보고 올까?”`,
    pick: [
      {
        say: '둘이 구경하러 간다',
        mark: '함께',
        fx: '의욕+5 신뢰+4 정보-2 체력-2',
        then: '창문으로 보니 {아이} 자리에 딴 애가 앉아 있었다. 최 실장이 뛰어나왔다. “저건 잠깐 앉은 거예요.” {아이}은/는 사물함에 두고 온 담요만 찾아서 나왔다. 최 실장이 문밖까지 따라 나와 담요를 같이 개 줬다.',
        place: 'academy',
        who: 'choi',
        face: 'giggle',
      },
      {
        say: '“{약한과목}만 다시 넣을까?”',
        mark: '묻기',
        fx: '스스로+7 신뢰+3 정보-3',
        then: '{아이}이/가 공책을 내밀었다. 혼자 푼 쪽수가 날짜마다 적혀 있다. 어떤 날은 31쪽, 어떤 날은 0쪽이다. “0쪽인 날이 줄고 있잖아. 조금만 더 봐 줘.” 그날은 0쪽이었다. 공책을 보여 주느라 그랬다고 한다.',
        place: 'desk',
        face: 'proud',
      },
      {
        say: '“저희는 괜찮아요” 하고 답한다',
        mark: '나서기',
        fx: '신뢰+5 스트레스-3 정보-4',
        then: '1분 만에 전화가 왔다. “그럼 자습실만이라도요. 한 달에 12만 원이에요.” {아이}한테 전했더니 식탁을 두드리며 웃었다. “우리 집 식탁은 얼마야?” 그날부터 자릿값은 설거지로 낸다.',
        place: 'kitchen',
        face: 'cheer',
      },
    ],
  },
  {
    id: 'o-lunch',
    chain: true,
    topic: '가족',
    place: 'lunchbox',
    who: 'me',
    face: 'giggle',
    alarm: 'letter',
    form: 'letter',
    title: '빈 통에 담겨 온 성적표',
    lines: [
      '계란말이 1등급',
      '제육볶음 1등급 (국어보다 나음)',
      '시금치 5등급',
      '콩자반 7등급. 재시험 바람',
    ],
    text: '저녁 도시락을 싼 지 한 달째다. 빈 통을 씻으려고 열었더니 {아이} 글씨로 쓴 종이가 나왔다. 제목이 ‘이달의 반찬 성적표’다.',
    pick: [
      {
        say: '콩자반에게 재시험을 보게 한다',
        mark: '웃기',
        fx: '신뢰+6 의욕+4 체력-6',
        then: '콩을 밤새 불려서 다시 조렸다. 다음 날 종이에 적혀 있었다. ‘콩자반 4등급. 열심히 한 티가 남.’ {짝}이/가 그 줄을 두 번 읽었다. “이거 쟤가 듣고 싶은 말 아니야?”',
        place: 'kitchen',
        who: 'couple',
        face: 'home',
      },
      {
        say: '1등급 받은 것만 싸 준다',
        mark: '돈',
        fx: '스트레스-5 의욕+3 현금-7',
        then: '일주일 내내 제육볶음을 쌌다. 금요일 종이에는 이렇게 적혀 있었다. ‘제육볶음 3등급. 다 잘하면 1등급이 안 나옴.’ 고3은 반찬한테도 봐주는 법이 없다.',
        face: 'giggle',
      },
      {
        say: '“그럼 네가 한번 싸 봐”',
        mark: '맡기기',
        fx: '스스로+5 신뢰+4 피로+4',
        then: '일요일에 {아이}이/가 계란을 말았다. 반은 터졌다. 콩도 조려 봤다. 다 싸 놓고 냉장고에 붙은 성적표를 고쳤다. ‘콩자반 2등급.’ 해 보니까 콩이 끝까지 안 물러지더라고 했다.',
        place: 'kitchen',
        who: 'child',
        face: 'proud',
      },
    ],
  },
]
