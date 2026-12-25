'use strict'
// 이번 계절에만 고를 수 있는 카드와, 아이가 내거는 조건. 그 집 사정을 보고 오는 카드는 onlys.js 에 있다.
// home 은 기숙사에 사는 아이한테는 안 맞는 카드다.
// 고른 카드는 s.once 에, 지나친 카드는 s.passedBy 에, 걸어 둔 약속은 s.bet 에 적는다.
// 앞에서부터 n 과목의 수업 저녁. 어느 과목부터인지는 추천 시간표(planBoard)와 같다.
const someLessons = (s, n) => planBoard(s, 'study').filter(lessonKind).slice(0, n)
const sameNights = (key, n) => Array(n).fill(key)
const onceDirs = [
  {
    key: 'swim',
    when: (s) => s.turn === 27,
    name: '수영 대회에 나간다',
    line: '구청 어린이 수영 대회가 8월이다. 일주일에 3일은 저녁에 수영장으로 간다.',
    good: '신나고 몸이 튼튼해져요',
    bad: '공부하는 저녁이 줄어요',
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
    missed: '수영 대회는 망설이다가 신청 날짜를 놓쳤다.',
  },
  {
    key: 'cook',
    when: (s) => s.turn === 33,
    name: '저녁 당번은 아이',
    line: '일요일 저녁은 쌀 씻기부터 아이가 한다. 우리는 식탁에서 기다린다.',
    good: '스스로 하는 힘이 자라요',
    bad: '부엌이 엉망이 돼요',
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
    missed: '일요일 저녁을 {아이}한테 맡겨 보자던 얘기는 말만 하고 끝났다. 저녁은 늘 하던 대로 우리가 차렸다.',
  },
  {
    key: 'vote',
    // 5학년 회장 선거에서 떨어지고 ‘이제 그런 거 안 해’라고 한 아이나, 따돌림이 아직 다 풀리지 않은 아이는 전교 회장에 나가겠다고 하지 않는다.
    when: (s) => s.turn === 36 && s.affairs?.vote !== 'bad' && !scarOf(s)?.shun,
    name: '전교 회장에 나간다',
    line: '어깨띠를 두르고 아침마다 교문 앞에 선다. 포스터는 밤마다 식탁에서 그린다.',
    good: '친구가 많아져요',
    bad: '떨어지면 속상해요',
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
    missed: (s) =>
      s.affairs?.newkid != null && s.seen['w-newkid-open'] < 48
        ? '그해 전교 회장은 다른 반 애가 됐다. 그 봄에 {아이}은/는 새 반에 친구가 없어서 선거 얘기는 꺼내지도 않았다.'
        : '그해 전교 회장은 다른 반 애가 됐다. 나가 볼걸 그랬다고 {아이}이/가 두고두고 말했다.',
  },
  {
    key: 'contest',
    when: (s) => s.turn === 42,
    name: '경시대회에 나간다',
    line: '11월에 수학 경시대회에 나간다. 두 시간에 다섯 문제만 푸는 어려운 시험이라 저녁마다 한 문제씩 풀어 본다.',
    good: '수학이 빨리 올라요',
    bad: '스트레스가 쌓여요',
    place: 'moments8:8',
    base: 'study',
    glad: (s) => s.temper.competitive || s.affinity === 1,
    board: (s) => ['academy:1', 'academy:1', 'self:1', 'self:1', 'hobby:' + favoriteHobby(s), 'family'],
    price: 6,
    bill: '경시대회 참가비',
    fx: '수학+1 집중+3 스트레스+3',
    push: { 스트레스: 4 },
    child: '“다섯 문제에 두 시간? 그럼 하나에 24분이네. …얼마나 어려운 거야?”',
    back: 'o-contest',
    after: 2,
    missed: '경시대회는 안 나갔다. 그날 마트에 가다가 시험 보러 가는 애들을 보니 좀 아쉬웠다.',
  },
  {
    key: 'jonghap',
    when: (s) => s.turn === 45,
    name: '예비 중1 종합반',
    line: '학원에서 중학교 과목을 미리 한 번씩 훑는다. 집에 오면 밤 아홉 시다.',
    good: '중학교 걸 미리 배워요',
    bad: '일주일에 4일은 못 쉬어요',
    place: 'academy',
    base: 'study',
    glad: false,
    board: () => ['academy:1', 'academy:2', 'academy:0', 'academy:4', 'family'],
    price: 18,
    bill: '종합반 교재비',
    fx: '정보+4 의욕-4',
    child: '“나 졸업식 날에도 학원 가? …아, 가는구나.”',
    back: 'o-jonghap',
    after: 3,
    missed: '예비 중1 종합반은 전단지만 받아 두고 안 보냈다.',
  },
  {
    key: 'band',
    when: (s) => s.turn === 48,
    name: '밴드부에 들어간다',
    line: '한 학기 동안 시험이 없다. 학교 끝나고 음악실에서 기타를 배운다.',
    good: '신나고 친구가 생겨요',
    bad: '공부는 뒤로 밀려요',
    place: 'works:4',
    base: 'like',
    glad: true,
    board: (s) => [...someLessons(s, 1), 'self:1', 'self:5', 'hobby:1', 'hobby:1', 'family'],
    price: 19,
    bill: '중고 기타',
    fx: '의욕+5 친구+5 꾸준-3',
    push: { 친구: 8 },
    child: '“기타 코드 세 개만 알면 된대. 나 벌써 하나 알아.”',
    back: 'o-band',
    after: 2,
    missed: '중1 봄에는 시험도 없었는데 밴드부를 안 시킨 게 지금도 마음에 걸린다.',
  },
  {
    key: 'ride',
    when: (s) => s.turn === 63,
    name: '자전거로 강 끝까지',
    line: '주말마다 {아이}과/와 둘이 강을 따라 자전거를 탄다. 8월에 강 끝까지 가면 메달을 받는다.',
    good: '아이와 가까워져요',
    bad: '내 다리가 먼저 지쳐요',
    place: 'regions:3',
    base: 'easy',
    glad: true,
    board: (s) => [...someLessons(s, 1), 'self:' + weakOrder(s)[1], ...sameNights('hobby:3', 2), 'hobby:7'],
    days: { 5: 'hobby:3', 6: 'hobby:7' },
    price: 38,
    bill: '자전거 두 대 빌리기',
    fx: '신뢰+4 스트레스-3 체력-5',
    push: { 체력: -8, 신뢰: 22 },
    child: '“둘이? 하루 종일? …그럼 짐은 반씩 들어야 돼.”',
    back: 'o-ride',
    after: 2,
    missed: '자전거 길 도장 수첩은 사 놓기만 하고 한 번도 못 갔다.',
  },
  {
    key: 'phone',
    when: (s) => s.turn === 66 && on(s, 'phone'),
    name: '휴대폰은 아이에게 맡긴다',
    line: '쓰는 시간을 정해 두던 앱을 지운다. 밤에 휴대폰을 거둬 가지도 않는다. 아이가 알아서 한다.',
    good: '믿는 만큼 스스로 해요',
    bad: '집중이 흐트러져요',
    place: 'moments:5',
    base: 'balance',
    glad: true,
    fx: '신뢰+5 스스로+4 집중-4',
    push: { 집중: -7, 신뢰: 5, 피로: 3 },
    child: '“진짜 지운다? 되돌리기 없어?”',
    back: 'o-phone',
    after: 2,
    missed: '아이 휴대폰은 그 뒤로도 밤마다 안방에 두게 했다.',
  },
  {
    key: 'tour',
    when: (s) => s.turn === 75,
    name: '고등학교에 가 본다',
    line: '토요일마다 고등학교를 한 군데씩, 다섯 군데 가 본다. 학교 앞 분식집에서 선배들 얘기도 듣는다.',
    good: '눈으로 보고 골라요',
    bad: '내 체력이 빠져요',
    place: 'campus:1',
    base: 'balance',
    glad: true,
    board: (s) => [...someLessons(s, 3), 'self:' + weakOrder(s)[0], 'hobby:7', 'family'],
    days: { 5: 'hobby:7' },
    price: 7,
    bill: '차비와 분식값',
    fx: '정보+9 의욕+2 체력-5',
    push: { 체력: -5 },
    child: '“급식도 먹어 볼 수 있어? 나는 그게 중요한데.”',
    back: 'o-tour',
    after: 2,
    missed: '고등학교는 직접 못 가 보고 홈페이지로만 봤다.',
  },
  {
    key: 'granny',
    when: (s) => s.turn === 81,
    name: '주말은 할머니 댁에서',
    line: '금요일 저녁에 가서 일요일 밤에 온다. 문제집은 싸 가도 거의 안 편다.',
    good: '스트레스가 풀려요',
    bad: '주말 공부는 없어요',
    place: 'outing:1',
    base: 'easy',
    glad: true,
    board: (s) => [...someLessons(s, 2), 'self:1', 'rest', 'family', 'family', 'family'],
    price: 12,
    bill: '할머니 댁 오가는 차비',
    fx: '스트레스-5 의욕+4 친구-4',
    push: { 스트레스: -6, 열정: 5 },
    child: '“할머니네 가면 하루에 다섯 번은 먹어. 나 좋아.”',
    back: 'o-granny',
    after: 2,
    missed: '그 겨울에는 할머니 댁에 자주 못 갔다. 전화하실 때마다 언제 오냐고 물으셨다.',
  },
  {
    key: 'dawn',
    home: true,
    when: (s) => s.turn === 87 && !on(s, 'separate'),
    name: '아침 여섯 시, 셋이 공부',
    line: '식탁에 셋이 앉는다. 아이는 문제집, 우리는 각자 배우고 싶던 걸 편다.',
    good: '집중이 좋아져요',
    bad: '셋 다 피곤해요',
    place: 'moments3:3',
    base: 'balance',
    glad: false,
    board: (s) => [...someLessons(s, 3), 'self:' + weakOrder(s)[0], 'self:1', 'family'],
    price: 5,
    bill: '식탁에 달 등',
    fx: '집중+4 신뢰+3 부부+2 체력-4 피로+4',
    push: { 피로: 6, 집중: 9, 신뢰: 9, 체력: -5 },
    child: '“나 혼자 일어나는 거 아니지? 그럼 해. 일주일만 두고 볼게.”',
    back: 'o-dawn',
    after: 2,
    missed: '셋이 아침 여섯 시에 일어나 공부하자던 얘기는 말만 하다가 끝났다.',
  },
  {
    key: 'swap',
    home: true,
    when: (s) => s.turn === 93,
    name: '친구와 서로 가르친다',
    line: '일주일에 이틀은 저녁에 둘이 서로 선생님이 된다. {아이}이/가 {친구}을/를 가르치고, {친구}도 {아이}을/를 가르친다.',
    good: '학원비가 줄어요',
    bad: '만나면 반은 놀아요',
    place: 'moments4:8',
    base: 'balance',
    glad: true,
    board: (s) => [...someLessons(s, 1), 'study:1', 'study:3', 'self:1', 'hobby:1', 'family'],
    days: { 1: 'study:1', 3: 'study:3' },
    fx: '친구+5 표현+1 집중-2',
    push: { 친구: 8 },
    child: '“{친구}이/가 선생님이래. 웃겨. …나도 선생님이지만.”',
    back: 'o-swap',
    after: 1,
    missed: '{친구}과/와 서로 가르쳐 주자던 계획은 학원 보강이 자꾸 겹쳐서 시작도 못 했다.',
  },
  {
    key: 'savings',
    when: (s) => s.turn === 99 && !on(s, 'separate'),
    name: '셋이 여행 적금을 든다',
    line: '세 달 동안 한 달에 20만 원씩 넣는다. 수능이 끝나면 그 돈으로 떠난다. 그때까지는 안 깬다.',
    good: '셋이 같은 날을 기다려요',
    bad: '60만 원이 묶여요',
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
    missed: '여행 적금은 은행 앱에서 가입 단추까지 갔다가 안 눌렀다.',
  },
  {
    key: 'teach',
    when: (s) => s.turn === 102,
    name: '동네 5학년을 가르친다',
    line: '토요일마다 {아이}이/가 초등학생 수학을 봐 준다. 동네 도서관 둘째 열람실에서 한다.',
    good: '가르치면서 자기도 배워요',
    bad: '아이가 토요일에 못 쉬어요',
    place: 'library',
    base: 'balance',
    glad: true,
    board: (s) => [...someLessons(s, 2), 'study:1', 'self:' + weakOrder(s)[0], 'hobby:1', 'family'],
    days: { 5: 'study:1' },
    fx: '의욕+4 스스로+5 표현+1 피로+2',
    push: { 피로: 4, 열정: 6 },
    child: '“걔가 나를 선생님이라고 부른대. 나 셔츠 입어야 돼?”',
    back: 'o-teach',
    after: 1,
    missed: '도서관에서 동네 5학년 수학을 봐 주는 일은 다른 집 고등학생이 맡았다.',
  },
  {
    key: 'desk',
    home: true,
    when: (s) =>
      s.turn === 105 && !on(s, 'separate') && !atCamp(s) && !s.due.some((d) => d.id === 'd-winter-camp'),
    name: '거실을 독서실로 바꾼다',
    line: '텔레비전을 치우고 책상 세 개를 놓는다. 규칙을 지키나 보는 총무는 {아이}이/가 맡는다.',
    good: '다 같이 집중이 돼요',
    bad: '부부가 심심해져요',
    place: 10,
    base: 'balance',
    // 공부해 보고 싶다던 아이한테 거실 독서실을 차려 줬는데 말을 안 들어준 것으로 세지 않는다.
    glad: (s) => s.wishDir === 'study',
    board: (s) => [...someLessons(s, 3), ...weakOrder(s).slice(0, 3).map((k) => 'self:' + k)],
    price: 36,
    bill: '중고 책상 세 개',
    fx: '집중+5 신뢰+2 부부-4 체력-3',
    push: { 집중: 10, 부부: -8 },
    child: '“내가 총무야? 그럼 벌점도 줄 수 있어?”',
    back: 'o-desk',
    after: 1,
    missed: '거실 텔레비전은 그대로 두고, {아이}이/가 공부할 때만 소리를 줄여서 봤다.',
  },
  {
    key: 'solo',
    home: true,
    when: (s) => s.turn === 108 && s.seen['d-quitall'] == null && lessonCount(s.board) > 0,
    name: '학원을 다 끊는다',
    line: '학원 대신 학교에 밤 열 시까지 남아서 공부하고 온다. 학원비는 0원이다.',
    good: '돈이 남고 스스로 해요',
    bad: '물어볼 데가 없어요',
    place: 8,
    base: 'study',
    glad: (s) => s.자율 >= 52,
    board: (s) => [...weakOrder(s).slice(0, 4).map((k) => 'self:' + k), 'online:1', 'rest', 'family'],
    fx: '스스로+6 의욕+3 정보-6',
    push: { 열정: 8, 집중: 4 },
    child: '“진짜 다? …나 말해 놓고 좀 무서운데.”',
    back: 'o-solo',
    after: 2,
    missed: '학원을 다 끊자는 얘기는 저녁에 한 번 나왔다가, 셋 다 겁이 나서 그만뒀다.',
  },
  {
    key: 'lunch',
    home: true,
    when: (s) => s.turn === 111,
    name: '저녁 도시락을 싼다',
    line: '아이가 학교에서 밤까지 공부하는 세 달이다. 날마다 여섯 시에 교문 앞으로 저녁 도시락을 가져다준다.',
    good: '덜 지치고 든든해요',
    bad: '내 체력이 빠져요',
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
    missed: '고3 여름에 아이 저녁을 거의 편의점에서 먹였다. 지금 생각해도 미안하다.',
  },
]

// ── 카드 다루기 ───────────────────────────────────────
const onceOf = (key) => onceDirs.find((c) => c.key === key)
// 카드에 적힌 것이 (s) => 꼴이면 그 집에 물어본다.
const onceSay = (s, c, part) => (typeof c[part] === 'function' ? c[part](s) : c[part])
// 이번 계절에 고른 한정 카드. 계절이 바뀌면 저절로 없는 것이 된다.
function onceNow(s) {
  if (!s.once) return null
  for (const key in s.once) if (s.once[key] === s.seasonAt) return onceOf(key) || null
  return null
}
// 고르기 전에 세 달을 어림할 때 넣어 보는 값
const onceWith = (s, key) => (key ? { once: { ...s.once, [key]: s.turn }, seasonAt: s.turn } : {})
const onceCost = (c) => (c?.price || 0) + (c?.monthly || 0) * 3
// 카드 글에 요일이 적힌 저녁(days)은 그 요일로 옮긴다. ‘토요일마다’라는 일이 화요일에 놓이면 안 된다.
function onceBoard(s, c) {
  const week = arrangeWeek(vows.board(s, cheaper(s, c.board ? c.board(s) : planBoard(s, c.base).filter((k) => k !== 'rest'))))
  const days = onceSay(s, c, 'days') || {}
  for (const [day, key] of Object.entries(days)) {
    const at = week[day] === key ? +day : week.findIndex((k, d) => k === key && days[d] !== k)
    if (at >= 0) [week[day], week[at]] = [week[at], week[day]]
  }
  return week
}
const onceGlad = (s, c) => c.base === s.wishDir || (typeof c.glad === 'function' ? !!c.glad(s) : !!c.glad)
// 돈이 거의 안 드는 카드는 통장이 마이너스인 집에도 온다. 그 밖에는 통장이 빈 집에 돈 드는 카드가 나오지 않는다.
const onceAfford = (s, c) => onceCost(c) < 13 || s.현금 > onceCost(c) + 60
// 앞 계절에 고르거나 지나친 카드는 다시 안 나온다.
const onceMet = (s, c) => (s.once?.[c.key] ?? s.turn) !== s.turn || (s.passedBy || []).some((r) => r.key === c.key && r.turn !== s.turn)
// 그 집 사정을 보고 오는 카드(onlys.js)가 지금 이 집에 맞나
function onceFits(s, c) {
  if (s.turn < c.span[0] || s.turn > c.span[1] || (c.in && !c.in.includes(seasonOf(s))) || onceMet(s, c) || !onceAfford(s, c)) return false
  if (!!c.dorm !== !!highOf(s).dorm || on(s, 'hired')) return false
  if (on(s, 'separate') ? c.pair : c.apart) return false
  // 아이가 학교에서 큰일을 겪는 동안에는 신나는 카드를 내밀지 않는다.
  if (!c.sore && (aching(s) || shunned(s))) return false
  return !c.if || !!c.if(s)
}
// 이번 계절에 나온 한정 카드 한두 장. 정해진 달에 오는 카드가 먼저고, 남은 자리는 그 집에만 맞는 카드가 채운다.
// 걱정거리가 둘이거나 아이가 큰일을 겪는 계절에는 한 장만 온다. 여느 카드가 둘이나 빠지면 그 일을 챙길 길이 안 보인다.
function onceOffers(s) {
  if (finished(s) || year(s) >= 10 || s.repeatMode === 3) return []
  const set = onceDirs.find((c) => c.when?.(s) && !(highOf(s).dorm && c.home) && onceAfford(s, c)),
    room = (troublesOf(s).length > 1 || aching(s) ? 1 : 2) - (set ? 1 : 0)
  if (s.turn === START || room < 1) return set ? [set] : []
  const list = onceDirs
    .filter((c) => c.fresh && onceFits(s, c))
    // 이번이 마지막인 카드를 먼저 내민다. 미루면 그 집에서는 영영 못 본다.
    .map((c) => ({ c, at: roll(s, 'only/' + c.key) ** (1 / ((c.w || 1) * leanOf(s, c.lean) * (s.turn + 3 > c.span[1] ? 2 : 1))) }))
    .sort((a, b) => b.at - a.at)
    .map((r) => r.c)
  // 한꺼번에 다 쏟으면 뒤 계절에 내밀 것이 없다. 넉넉할 때만 두 장을 새로 채운다.
  const most = room > 1 && (list.length < 4 || roll(s, 'only/two') > 0.55) ? 1 : room
  const got = [set, ...list.slice(0, most)].filter(Boolean)
  return got.length > 1 && seatsLeft(s) < 2 ? got.slice(0, 1) : got
}
// 여느 카드 가운데 자리를 내줄 수 있는 장수. 아이가 바란 것과 지난 계절에 고른 것이 빠지면 ‘지난번처럼’을 누를 수 없다.
const thinPurse = (s, net) => s.현금 < 200 || net < 0
const seatsLeft = (s) =>
  5 - new Set(['study', s.wishDir, s.dir, ...(thinPurse(s, forecast(s, { board: planBoard(s, s.dir) }).net) ? ['save'] : [])]).size
const onceOffer = (s) => onceOffers(s)[0] || null
// 한정 카드가 앉을 자리. 세 달을 셈해 보고 지금 이 집에 가장 덜 필요한 카드를 내보낸다.
// 공부 카드는 언제나 남긴다. 아이가 바란 카드, 지난 계절에 고른 카드, 힘든 철에 힘이 되는 카드도 그대로 둔다.
// 돈 아끼는 카드는 통장이 얇거나 다달이 모자라는 집에만 꼭 있어야 한다.
function onceSeat(s, rows, gone = []) {
  const helps = spellOf(s)?.help?.dir || [],
    tight = thinPurse(s, rows.find((r) => r.key === s.dir)?.net),
    must = ['study', s.wishDir, ...(tight ? ['save'] : [])]
  const worth = (r) =>
    r.total / 2 +
    r.change.열정 / 8 +
    r.change.신뢰 / 4 -
    (r.change.피로 + r.change.스트레스) / 8 +
    r.net / 60
  const open = [[...must, s.dir, ...helps], [...must, s.dir], must]
    .map((list) => rows.filter((r) => !list.includes(r.key) && !gone.includes(r.key)))
    .find((list) => list.length)
  return open.reduce((a, b) => (worth(b) < worth(a) ? b : a)).key
}
// 이 카드를 고르면 그 자리에서 움직일 숫자. 카드에 적힌 것에, 바라던 것을 들어주거나 못 들어줘서 움직이는 마음까지 더한다.
// 이미 높은 수치는 덜 오르므로 정말로 움직일 만큼을 센다. 돈은 카드에 따로 적으므로 뺀다.
function onceMoves(s, c) {
  const z = { ...s, interests: [...s.interests], flags: { ...s.flags } },
    heart = seasonHeart(s, { dir: c.base, board: onceBoard(s, c), once: c.key }).fx
  return joinedMoves(applyEffects(z, onceSay(s, c, 'fx')), applyEffects(z, heart)).filter(([k]) => k !== '현금')
}
// 고른 그 자리에서 돈을 내고, 뒷이야기를 부른다. 안 고른 카드는 앨범에 한 줄로 남는다.
function settleOnce(s, key, offers = onceOffers(s)) {
  let done = null
  for (const c of offers) {
    if (key !== c.key) {
      const list = (s.passedBy ||= [])
      if (!list.some((r) => r.key === c.key)) list.push({ key: c.key, turn: s.turn })
    } else done = c
  }
  if (!done) return null
  const c = done,
    fx = [onceSay(s, c, 'fx'), c.price && '현금' + (c.price > 0 ? '-' : '+') + Math.abs(c.price)].filter(Boolean).join(' ')
  // 어느 과목이 처져서 골랐는지, 무엇을 만들기로 했는지는 뒤에 흐르는 줄이 다시 묻는다.
  if (c.fresh) Object.assign(s.flags, { onceSub: weakOrder(s)[0], onceLove: s.affinity })
  const line = tell(s, onceSay(s, c, 'line')),
    place = onceSay(s, c, 'place') || 'gym'
  ;(s.once ||= {})[c.key] = s.turn
  const moved = applyEffects(s, fx)
  if (c.fresh) {
    // 두 줄은 그 계절 안에 흘러야 한다. 큰일에 밀리면 그만큼 더 기다린다.
    const wait = [2, 6, 9]
    ;(s.after ||= []).unshift(...c.flow.map((_, i) => ({ id: 'only-' + c.key, i, at: weekNo(s) + wait[i], keep: 13 - wait[i], from: weekNo(s), title: tell(s, c.name) })))
    note(s, tell(s, c.name), line, place, true).only = c.key
    return { card: c, moved }
  }
  const id = typeof c.back === 'function' ? c.back(s) : c.back
  queueKey(s, id, c.after || 2, { title: '이번 ' + seasons[seasonOf(s)] + '에만', say: c.name, turn: s.turn })
  note(s, c.name, line, place, true).once = id
  return { card: c, moved }
}
// 그 계절이 끝나는 달에 한마디를 정해 둔다. 계절 화면(season.js)이 읽고, 앨범 사진의 글도 그 말로 바꾼다.
function closeOnce(s) {
  const key = Object.keys(s.once || {}).find((k) => s.turn - s.once[k] === 3 && onceOf(k)?.last)
  if (!key) return
  const c = onceOf(key),
    text = tell(s, onceSay(s, c, 'last'))
  s.flags.onceEnd = { turn: s.turn, name: tell(s, c.name), text }
  const photo = s.album.find((n) => n.only === key)
  if (photo) photo.body = text
}
const onceEnd = (s) => (s.flags.onceEnd?.turn === s.turn ? s.flags.onceEnd : null)

// 뒷이야기까지 겪고 나면 앨범 사진에는 계획이 아니라 그날 있었던 일을 적는다.
function onceTold(s, e, title, then) {
  const photo = s.album.find((n) => n.once === e.id)
  if (photo) Object.assign(photo, { title, body: then, once: '' })
  return photo
}

// ── 아이가 거는 조건 ───────────────────────────────────
// {점}은 세 달 뒤 어림보다 조금 높은 점수다. 그대로 두면 반반이고, 그 과목 저녁을 늘리면 거의 이긴다.
const betLines = [
  '“대신 {시험} {과목} {점}점은 넘길게.”',
  '“공짜로 해 달라는 거 아니야. {시험} {과목} {점}점 넘길게. 어때?”',
  '“내기할래? {시험} {과목} {점}점 넘으면 내가 이긴 거야.”',
  '“종이 줘 봐. {시험} {과목} {점}점 넘긴다고 쓰고 이름도 쓸게.”',
  '“{나}이/가 내 부탁 들어줬으니까 나도 약속할게. {과목} {점}점.”',
  '“나도 하나 약속할게. {시험} 때 {과목} {점}점 받을게.”',
  '“{과목} {점}점. 너무 높나? 아니야, 그냥 적어.”',
  '“{시험} 때 {과목} {점}점 넘을게. 두 번 말 안 해.”',
  '“못 믿겠으면 적어 놔. {시험} {과목} {점}점이야.”',
  '“{친구}한테도 말해 놨어. {시험} {과목} {점}점 넘는다고.”',
  '“{과목}은/는 원래 싫은데, 이번 {시험}에서 {점}점은 받아 볼게.”',
  '“그럼 나도 뭐 해야지. {시험} {과목} {점}점. 됐지?”',
]
// 초등학생은 점수 대신 할 일을 하나 건다. [할 일, 아이가 한 말, 지켰을 때, 못 지켰을 때]
const betDeeds = [
  [
    '자기 전에 책가방 싸기',
    '“대신 책가방은 자기 전에 내가 쌀게. 진짜로.”',
    '책가방은 약속대로 밤마다 쌌다. 아침마다 준비물을 찾느라 소리 지르던 일이 없어져서 살 것 같다.',
    '책가방 싸기는 3주를 갔다. 그다음부터는 또 아침마다 둘이 가방을 붙들고 난리다.',
  ],
  [
    '한 번 부르면 일어나기',
    '“대신 아침에 한 번만 부르면 일어날게. 한 번만 불러야 돼.”',
    '아침에 한 번만 불러도 일어났다. 또 부르려고 목을 가다듬던 나만 머쓱했다.',
    '첫날만 한 번에 일어나고 그다음부터는 또 네 번씩 불러야 했다. “그래도 첫날은 지켰잖아.”',
  ],
  [
    '숙제 먼저 하고 놀기',
    '“그럼 숙제 먼저 하고 놀게. 순서만 바꾸면 되잖아.”',
    '숙제부터 하고 놀았다. {친구}이/가 문 앞에서 기다리다가 같이 앉아서 했다.',
    '며칠은 숙제부터 하더니 금방 도로 놀기부터 했다. 밤늦게 졸면서 숙제하는 걸 보면 속이 터진다.',
  ],
  [
    '제 밥그릇은 제가 치우기',
    '“대신 내 밥그릇은 내가 치울게. 컵도.”',
    '{아이}은/는 세 달 내내 자기 밥그릇을 스스로 치웠다. 어떤 날은 {짝} 그릇까지 들고 갔다. 숙제하란 말도 이렇게 들으면 좋겠다.',
    '밥그릇은 며칠 치우다 말았다. 컵은 방 책상에 쌓아 둬서 결국 내가 다 걷어 왔다.',
  ],
  [
    '주말마다 실내화 빨기',
    '“실내화 내가 빨게. 주말마다. 솔 어디 있어?”',
    '실내화를 주말마다 빨았다. 덜 마른 날에는 드라이기로 말려서라도 신고 갔다. 세 달을 할 줄은 몰랐다.',
    '실내화는 두 번 빨고 잊어버렸다. 월요일 아침에 새까만 실내화를 보고 내가 부랴부랴 빨았다.',
  ],
  [
    '자기 전에 책 한 쪽 읽기',
    '“자기 전에 책 한 쪽 읽을게. 한 쪽은 진짜 읽을게.”',
    '한 쪽만 읽겠다던 책을 세 달 동안 세 권 읽었다. 재미있는 책은 한 쪽에서 안 끝나는 모양이다.',
    '책은 열흘쯤 읽다가 그만뒀다. {아이}은/는 그래도 열흘은 지키지 않았냐고 큰소리친다.',
  ],
]
// 약속을 받아 줬을 때와, 안 해도 된다고 했을 때 아이가 하는 말
const betReplies = {
  yes: [
    '“이제 못 물러.”',
    '“{나}도 이름 써. 빨리.”',
    '“냉장고에 붙인다? 다 보이게?”',
    '“악수. 세게.”',
    '“좋아. 자석은 내가 고를게.”',
    '“사진 찍어 놔. 나중에 내가 몰래 고쳤다고 하지 말고.”',
    '“됐어. 이제 {나}은/는 잔소리하면 반칙이야.”',
    '“알았어. 두고 봐.”',
    '“떨리네. 아니, 안 떨려.”',
    '“{다른부모}한테는 내가 말할게. 증인이 있어야 돼.”',
    '“빨간 펜 없어? 약속은 빨간 펜으로 써야 돼.”',
  ],
  no: [
    '“약속 안 해도 된다고? …그럼 그냥 할게.”',
    '“진짜? 나 종이까지 가져왔는데.”',
    '“{나}이/가 그러니까 더 무서워. 그냥 하라고 해.”',
    '“왜? 나 못 할 것 같아? …아니구나. 알았어.”',
    '“진짜? 나중에 딴말하면 안 돼.”',
    '“다행이다. 말하고 나서 좀 후회했거든.”',
    '“공짜는 무서운데. …고마워.”',
    '“그래도 적어는 놓을게. 내 방에.”',
    '“알았어. 근데 진짜로 해내면 엄청 자랑할 거야.”',
    '“어, 그럼 나 뭐 해야 돼? 그냥 놀아?”',
  ],
}
// 이번 판에서 가장 오래전에 한 말 가운데 하나. 무엇을 말했는지는 s.said 에 이름표로 적는다.
function staleOne(s, name, list, key) {
  const when = (i) => s.said?.[name + i] ?? -99,
    old = Math.min(...list.map((_, i) => when(i)))
  return pickOne(s, key, list.map((t, i) => ({ t, i })).filter(({ i }) => when(i) === old))
}
function betReply(s, yes) {
  const kind = yes ? 'yes' : 'no',
    row = staleOne(s, 'bet' + kind, betReplies[kind], 'bet/' + kind)
  ;(s.said ||= {})['bet' + kind + row.i] = s.turn
  return tell(s, row.t)
}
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
  // 회사에 먼저 뽑힌 고3은 시험 점수를 걸지 않는다.
  if (s.bet || year(s) >= 10 || finished(s) || s.repeatMode === 3 || on(s, 'hired')) return null
  const last = Math.max(-99, s.betAt ?? -99, ...(s.betLog || []).map((r) => r.turn))
  if (s.turn - last < 5 || roll(s, 'bet') > 0.5) return null
  if (year(s) < 4 || (year(s) === 4 && s.turn < 54)) {
    if (s.turn < START + 3) return null
    // 초등학생 때는 두 번까지만 건다.
    if (betDeeds.filter((_, i) => s.said?.['betdeed' + i]).length > 1) return null
    const { t: row, i } = staleOne(s, 'betdeed', betDeeds, 'bet/deed')
    return { deed: row[0], turn: deedDue(s), line: 'deed' + i, ask: tell(s, row[1]) }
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
  const line = staleOne(s, 'bet', betLines, 'bet/line')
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
// 계절이 바뀌는 달을 열 때 부른다. 세 달 동안 스스로 한 만큼 지킨 것으로 친다.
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
  // 달 끝에 본 시험은 다음 달 첫 주에 점수를 본다. 그때 갚게 한 달은 그대로 둔다.
  if (!bet || bet.sub == null || bet.turn >= s.turn - 1) return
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
  if (bet.deed) return { name: bet.deed, left: '계절이 바뀔 때까지', near: '', weeks: 0 }
  const left = (bet.turn - s.turn) * 4 + examWeek({ turn: bet.turn }) - s.week
  return {
    name: `${shortTest(bet.name)} ${betSubjects()[bet.sub]} ${bet.goal}점`,
    left: left > 0 ? left + '주 남았어요' : '이번 주예요',
    near: left > 0 ? left + '주' : '이번 주',
    weeks: Math.min(5, Math.floor(bet.work || 0)),
  }
}

// ── 한 바퀴 돌아온 이야기 ──────────────────────────────
// 수영 대회, 회장 선거, 경시대회는 이야기 앞에 놀이가 선다(engine/play-match.js). 그날의 결과에 맞는 글을 읽어 준다.
// 놀이가 없던 때의 저장에는 기록이 없다. 그런 집과 now 가 빈 글을 준 집에는 old 가 나온다.
const dayTold = (kind, old, now) => (s) => {
  const r = matches.of(s, kind)
  return (r && now(r, s)) || old
}
const storiesOnce = [
  {
    id: 'o-swim',
    chain: true,
    topic: '놀이',
    place: 'living',
    who: 'child',
    face: 'home',
    alarm: 'talk',
    title: dayTold('swim', '남의 레인으로 들어온 아이', (r) => (!r.out && (r.place < 4 ? '메달을 안 벗는 아이' : '수영모를 쓰고 저녁을 먹는 아이'))),
    text: dayTold(
      'swim',
      '수영 대회 배영 50미터. {아이}은/는 천장만 보고 가다가 옆 레인으로 넘어갔다. 4번에서 출발해 5번으로 들어왔으니 실격이다. 5번 레인 아이는 다시 헤엄쳐야 했다. 집에 와서도 수건을 쓰고 있던 {아이}이/가 물었다. “그래도 끝까지 갔잖아. 그건 쳐줘?”',
      (r) =>
        r.out
          ? '집에 와서도 {아이}은/는 수건을 머리에 쓰고 있다. 4번에서 출발해 5번으로 들어왔으니 실격이다. 5번 레인 아이는 다시 헤엄쳐야 했다. 한참 만에 수건 속에서 목소리가 나왔다. “그래도 끝까지 갔잖아. 그건 쳐줘?”'
          : r.place < 4
            ? `{아이}이/가 씻고 나와서도 ${['', '금', '은', '동'][r.place]}메달을 목에 걸고 있다. 어깨에는 내가 흔들던 수건을 둘렀다. 저녁을 먹다가 메달이 국에 빠질 뻔했다. “{나}, 나 신호 다 보고 간 거 알지? 하나도 안 놓쳤어.”`
            : `집에 와서도 {아이}이/가 수영모를 안 벗는다. 배영 50미터 ${r.place}등, ${r.time.toFixed(1)}초다. 저녁을 먹다가 숟가락을 놓고 물었다. “옆 레인 애는 나보다 작은데 어떻게 더 빨라?”`,
    ),
    pick: [
      {
        say: dayTold('swim', '“그럼. 끝까지 간 게 어디야”', (r) => !r.out && '“{나}은/는 물에 뜨지도 못해”'),
        mark: '웃기',
        fx: '의욕+6 신뢰+4 꾸준-2',
        then: dayTold(
          'swim',
          '{짝}도 옆에서 자기는 물에 뜨지도 못한다고 거들었다. {아이}은/는 기분이 좀 풀렸는지 내년에는 똑바로 가서 상장을 받아 오겠다고 했다. 그래 놓고 다음 날은 수영 가기 귀찮다며 소파에 누워 있었다.',
          (r) => !r.out && '{짝}도 옆에서 자기는 튜브가 있어야 들어간다고 거들었다. {아이}은/는 어깨가 으쓱해져서 다음 주에 우리 둘 다 가르쳐 주겠다고 했다. 그래 놓고 다음 날은 수영 가기 귀찮다며 소파에 누워 있었다.',
        ),
        place: 'room',
        face: 'cheer',
      },
      {
        say: dayTold('swim', '“천장에 있는 등을 보고 가 봐”', (r) => !r.out && '기록을 적어 냉장고에 붙인다'),
        mark: '밀기',
        fx: '집중+4 꾸준+4 의욕-3',
        then: dayTold(
          'swim',
          '{아이}은/는 거실에 누워 형광등을 보면서 팔을 돌렸다. 다음 주에 다시 갔을 때는 정말 똑바로 헤엄쳤다. 대신 등만 보느라 전보다 느려졌다. {아이}은/는 재미가 없어졌다고 툴툴댄다.',
          (r) => !r.out && `냉장고에 ‘${r.time.toFixed(1)}초’라고 크게 붙였다. {아이}은/는 다음 주 연습에서 그것보다 빨리 들어왔다. 대신 기록을 못 깬 날은 저녁도 대충 먹는다. 재미있자고 시작한 일인데 조금 미안하다.`,
        ),
        place: 'living',
        face: 'giggle',
      },
      {
        say: dayTold('swim', '5번 레인 아이한테 사과하러 간다', (r) => !r.out && '옆 레인에서 뛴 애랑 매점에 간다'),
        mark: '함께', only: 1,
        fx: '친구+7 체력-3 현금-2',
        then: dayTold(
          'swim',
          '{아이}이/가 고개를 숙이자 그 애는 괜찮다고 했다. 둘이 매점에서 컵라면까지 같이 먹었다. 그 집 부모도 애들 하는 일인데 어떠냐고 하셨다. 나만 며칠을 신경 썼지 애들은 벌써 다 잊은 것 같다.',
          (r) => !r.out && '토요일에 수영장에서 그 애를 다시 만났다. 둘이 매점에서 컵라면을 먹으면서 벽을 누가 먼저 짚었는지 한참 따졌다. 헤어질 때는 전화번호를 주고받았다. 나는 그 집 엄마랑 할 말이 없어서 물만 두 컵 마셨다.',
        ),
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
    title: '반찬은 다 됐는데 밥이 없다',
    text: '할머니까지 모신 일요일이다. {아이}이/가 계란말이에 두부, 김까지 차려 놓고 밥솥을 열었는데 쌀이 물에 그대로 잠겨 있다. 취사 버튼을 안 누른 거다. 할머니는 벌써 숟가락을 드셨다.',
    pick: [
      {
        say: '“반찬부터 먹지 뭐” 하고 먼저 집는다',
        mark: '기다리기',
        fx: '신뢰+5 스스로+5 피로+3',
        then: '할머니도 밥 없이 먹어도 맛있다며 계란말이를 드셨다. 밥은 반찬을 다 먹은 다음에야 돼서 넷이서 김에 싸 먹었다. {아이}은/는 혼날 줄 알았는데 안 혼나니까 다음 주에도 자기가 하겠다고 나섰다.',
        face: 'giggle',
      },
      {
        say: '얼른 즉석밥을 데운다',
        mark: '나서기',
        fx: '짜증-3 의욕-3 신뢰+3 현금-1',
        then: '즉석밥 덕에 저녁은 제시간에 먹었다. 다 먹고 나니 밥솥에서 밥이 다 됐다는 소리가 났다. {아이}이/가 밥솥만 보고 있으니까 할머니가 더 먹겠다며 밥그릇을 도로 내미셨다.',
        face: 'proud',
      },
      {
        say: '“순서를 적어서 붙여 놓자”',
        mark: '규칙', plain: true,
        fx: '꾸준+6 스스로+3 의욕-3',
        then: '밥솥에 {아이} 글씨로 종이가 붙었다. ‘1. 쌀 2. 물 3. 누르기.’ 그 뒤로 취사를 안 누른 적은 없다. 자기가 써 붙인 거라 그런지 이제 {짝}한테도 보고 하라고 잔소리를 한다.',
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
    title: '회장이 됐는데 공약이 걱정이다',
    text: dayTold(
      'vote',
      '{아이}이/가 전교 회장이 됐다. 공약은 ‘화장실에 휴지가 안 떨어지게’였다. 좋아할 줄 알았는데 집에 오자마자 큰일 났다고 한다. 선생님이 그 약속은 어떻게 지킬 거냐고 물으셨단다. “나 진짜 될 줄 몰랐단 말이야.”',
      (r) => `{아이}이/가 ${r.mine} 대 ${r.foe}${particle(String(r.foe), '으로/로')} 전교 회장이 됐다. 좋아할 줄 알았는데 집에 오자마자 큰일 났다고 한다. ‘화장실에 휴지가 안 떨어지게’ 하겠다는 약속은 어떻게 지킬 거냐고 선생님이 물으셨단다. “나 진짜 될 줄 몰랐단 말이야.”`,
    ),
    pick: [
      {
        say: '휴지 한 상자를 사 보낸다',
        mark: '돈',
        fx: '의욕+4 현금-6 스스로-2',
        then: '서른 개가 일주일도 안 돼서 없어졌다. 애들이 장난치느라 마구 풀어 쓴단다. {아이}은/는 신나게 나눠 주고 와서는 또 사 보내 달라고 한다. 이번 한 번만이라고 못을 박았다.',
        place: 'hallway',
        face: 'uneasy',
      },
      {
        say: '“같이 확인할 사람부터 모아”',
        mark: '맡기기', only: 1,
        fx: '스스로+7 친구+4 피로+4',
        then: dayTold(
          'vote',
          '층마다 맡을 애를 한 명씩 정했다고 한다. 선거에서 떨어진 애한테도 부탁했단다. 혼자 다 하겠다고 안 하고 나눠 맡긴 게 대견했다. 대신 회의를 한다고 날마다 늦게 온다.',
          () => '층마다 맡을 애를 한 명씩 정했다고 한다. 선거에서 진 {이웃}한테도 부탁했단다. 혼자 다 하겠다고 안 하고 나눠 맡긴 게 대견했다. 대신 회의를 한다고 날마다 늦게 온다.',
        ),
        place: 'classroom',
        who: 'friend',
        face: 'proud',
      },
      {
        say: '“약속했으면 네가 해야지”',
        mark: '규칙', plain: true,
        fx: '꾸준+7 스스로+3 스트레스+5',
        then: '{아이}은/는 쉬는 시간마다 화장실을 돌면서 휴지를 채웠다. 놀 시간이 없다고 툴툴대면서도 학기 끝까지 했다. 회장은 다시 안 한다더니 요즘은 중학교에 가면 또 나가 볼까 한다.',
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
    title: '전교 회장 선거에서 떨어졌다',
    text: dayTold(
      'vote',
      '{아이}이/가 전교 회장 선거에서 열아홉 표 차이로 졌다. 집에 오더니 어깨띠를 두른 채로 소파에 엎드렸다. 공약은 ‘화장실에 휴지가 안 떨어지게’였는데 이긴 애는 급식에 치킨을 나오게 하겠다고 했단다. 나도 할 말이 없었다.',
      (r) => `{아이}이/가 집에 오더니 어깨띠를 두른 채로 소파에 엎드렸다. ${matches.many(r.gap)} 표 차이다. {아이}은/는 화장실에 휴지가 안 떨어지게 하겠다고 했고, 이긴 {이웃}은/는 급식에 치킨이 나오게 하겠다고 했다. 나도 할 말이 없었다.`,
    ),
    pick: [
      {
        say: '“치킨은 나라도 찍었겠다”',
        mark: '웃기',
        fx: '의욕+5 신뢰+4 꾸준-3',
        then: '{아이}이/가 엎드린 채로 웃었다. “나도 걔 찍을 뻔했어.” 그날 저녁에 치킨을 시켜 줬더니 한 마리를 거의 혼자 다 먹었다. 다음 날 학교에 안 가겠다고 할 줄 알았는데 멀쩡하게 나갔다.',
        face: 'giggle',
      },
      {
        say: '“휴지는 회장 아니어도 채울 수 있잖아”',
        mark: '밀기', only: 1,
        fx: '스스로+7 친구+3 피로+4',
        then: (s) =>
          `{아이}은/는 정말 쉬는 시간마다 1학년 화장실에 휴지를 채우러 다닌다. 1학년들이 {아이}을/를 ‘휴지 ${s.family.girl ? '누나’라고' : '형’이라고'} 부른단다. 싫다고는 하는데 싫은 얼굴이 아니다. 대신 집에 오면 씻지도 않고 뻗는다.`,
        place: 'hallway',
        face: 'proud',
      },
      {
        say: '띠를 벗겨 주고 저녁부터 먹인다',
        mark: '쉬게', plain: true,
        fx: '스트레스-7 신뢰+4 의욕-3',
        then: dayTold(
          'vote',
          '밥을 두 그릇 비우고 나서야 말이 나왔다. “우리 반에서도 열한 표밖에 안 나왔어.” 반은 스물여섯 명이다. 누가 안 찍었는지 한 명씩 꼽아 보다가 그만뒀다. “알면 뭐 해. 내일 걔네랑 피구해야 돼.”',
          (r) => `밥을 두 그릇 비우고 나서야 말이 나왔다. “우리 반에서도 ${matches.many(r.home)} 표밖에 안 나왔어.” 반은 스물여섯 명이다. 누가 안 찍었는지 한 명씩 꼽아 보다가 그만뒀다. “알면 뭐 해. 내일 걔네랑 피구해야 돼.”`,
        ),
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
    title: '이틀 늦게 푼 경시대회 4번',
    text: dayTold(
      'contest',
      '{아이}이/가 경시대회에서 다섯 문제 가운데 하나밖에 못 풀고 왔다. 참가비 6만 원이 좀 아까웠다. 그런데 이틀이 지난 저녁, 국을 뜨던 {아이}이/가 갑자기 숟가락을 놓았다. “아, 4번. 이제 알았다.”',
      (r) =>
        `${['경시대회에서 {아이}은/는 한 문제도 못 맞혔다. 참가비 6만 원이 좀 아까웠다.', '경시대회에서 {아이}은/는 다섯 문제 가운데 하나밖에 못 맞혔다. 참가비 6만 원이 좀 아까웠다.', '경시대회에서 {아이}은/는 한 문제가 모자라서 상을 못 탔다.', '{아이}은/는 경시대회에서 장려상을 받게 됐다. 비워 두고 나온 4번 얘기는 그날 뒤로 안 했다.', '{아이}은/는 경시대회에서 동상을 받게 됐다. 못 푼 문제는 비워 두고 나온 4번 하나다.'][r.right]} 그런데 이틀이 지난 저녁, 국을 뜨던 {아이}이/가 갑자기 숟가락을 놓았다. “아, 4번. 이제 알았다.”`,
    ),
    pick: [
      {
        say: '밥상을 밀고 종이를 깔아 준다',
        mark: '함께',
        fx: '수학+3 신뢰+4 피로+4',
        then: dayTold(
          'contest',
          '{아이}이/가 종이 세 장에 걸쳐 풀었다. {짝}도 나도 둘째 줄부터는 못 알아들어서 고개만 열심히 끄덕였다. 상은 못 받았어도 저렇게 붙들고 푸는 걸 보니 참가비 값은 한 것 같다. 국은 다 식어서 새로 데웠다.',
          (r) => `{아이}이/가 종이 세 장에 걸쳐 풀었다. {짝}도 나도 둘째 줄부터는 못 알아들어서 고개만 열심히 끄덕였다. ${r.prize ? '상 받은 날보다 지금 얼굴이 더 신나 보인다.' : '상은 못 받았어도 저렇게 붙들고 푸는 걸 보니 참가비 값은 한 것 같다.'} 국은 다 식어서 새로 데웠다.`,
        ),
        face: 'proud',
      },
      {
        say: '“밥은 먹고 풀자”',
        mark: '규칙', plain: true,
        fx: '피로-4 꾸준+2 의욕-4',
        then: '다 먹고 앉으니 생각이 안 난다고 했다. 5분만 기다려 줄걸 그랬다. {아이}은/는 그 뒤로 식탁에 연필이랑 종이를 갖다 둔다.',
        place: 'kitchen',
        face: 'sulky',
      },
      {
        say: dayTold('contest', '맞았는지 정답을 찾아 준다', () => '풀이가 맞는지 물어봐 준다'),
        mark: '나서기',
        fx: '의욕+9 짜증+3',
        then: dayTold(
          'contest',
          '홈페이지를 한 시간이나 뒤졌는데 정답이 없어서 다음 날 경시대회 연 곳에 전화까지 했다. 다음 주에 올린다고 했다. 일주일을 기다려 맞춰 보니 정말 맞았다. {아이}은/는 이틀만 일찍 생각났으면 상을 탔을 거라고 난리다.',
          (r) => `홈페이지에는 답만 있고 푸는 과정이 없었다. 다음 날 경시대회를 연 곳에 전화했더니 풀이를 찍어서 보내 보라고 했다. 일주일 뒤에 맞다는 답이 왔다. {아이}은/는 이틀만 일찍 생각났으면 ${['한 문제는 맞혔을', '두 문제는 맞혔을', '상을 탔을', '동상이었을', '금상이었을'][r.right]} 거라고 난리다.`,
        ),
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
    title: '답은 아는데 ‘왜’는 모른다',
    text: '중학교 첫 수학 시간에 {아이}이/가 제일 먼저 답을 말했다. 겨울에 종합반에서 다 배운 단원이다. 그런데 선생님이 왜 그렇게 되냐고 물으시니 말문이 막혔다고 한다. “답은 배웠는데 ‘왜’는 안 배웠어.”',
    pick: [
      {
        say: '겨울에 푼 문제집을 도로 편다',
        mark: '함께', plain: true,
        fx: '수학+3 스스로+3 피로+5',
        then: '답 옆에 ‘왜’를 한 줄씩 적기로 했는데 한 쪽을 하는 데 저녁이 다 갔다. 340쪽짜리 책이라 {아이}이/가 이거 다 하면 고등학생이 되겠다고 했다. 그래도 하기 싫다는 말은 안 하고 열두 쪽까지는 했다.',
        face: 'focus',
      },
      {
        say: '종합반 선생님께 여쭤본다',
        mark: '묻기', plain: true,
        fx: '정보+5 수학+1 의욕-3',
        then: (s) =>
          `“${s.family.mom ? '어머님' : '아버님'}, 그건 학교에서 배우는 거예요.” 학교에서는 학원에서 배운 줄 알고, 학원에서는 학교에서 배우라고 하니 어이가 없었다. 18만 원이나 낸 교재비가 아까웠다. 결국 도서관에서 책을 한 권 빌려다가 {아이}이/가 며칠을 읽었다.`,
        place: 'library',
        face: 'home',
      },
      {
        say: '“답이 맞으면 된 거지”',
        mark: '쉬게', plain: true,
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
    text: '동아리 발표회 날이다. {아이}네 밴드가 할 줄 아는 노래는 3분짜리 한 곡인데 순서표에는 15분이라고 적혀 있다. 누가 잘못 적은 모양이다. 무대 옆에서 {아이}이/가 나한테 어떡하냐고 입 모양으로 묻는다.',
    pick: [
      {
        say: '“한 번 더!” 하고 크게 박수 쳐 준다',
        mark: '함께',
        fx: '의욕+7 신뢰+4 체력-5',
        then: '같은 노래를 세 번 했다. 두 번째부터는 애들이 따라 불렀다. 집에 오는 길에 {아이}은/는 내가 제일 크게 소리 질러서 창피했다고 한다. 그래도 무대에서는 계속 웃고 있던 애다. 나는 손바닥이 아직도 얼얼하다.',
        face: 'cheer',
      },
      {
        say: '“남는 시간에는 네가 말을 좀 해”',
        mark: '밀기', plain: true,
        fx: '표현+3 친구+4 스트레스+4',
        then: '{아이}이/가 마이크를 잡고 한 명씩 소개했다. 처음에는 목소리가 떨리더니 나중에는 연습하다가 싸운 얘기까지 했다. 애들이 많이 웃어서 시간은 얼추 채웠다. 집에 와서는 “나 무슨 말 했어? 이상한 말 했어?” 하고 계속 묻는다.',
        face: 'proud',
      },
      {
        say: '오늘은 일찍 내려오고 기타 선생님을 붙여 준다',
        mark: '돈', only: 1,
        fx: '표현+3 현금-24 친구-2',
        then: '그날은 한 곡만 하고 일찍 내려왔다. 분했는지 제대로 배우고 싶다고 해서 24만 원을 내고 레슨을 붙여 줬다. 한 달 만에 두 번째 곡이 생겼는데 드럼 치는 애가 그 곡은 못 치겠다고 한단다. {아이}은/는 레슨 때문에 합주에도 자꾸 빠진다.',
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
    title: '자전거 길 도장이 하나 모자라다',
    text: '주말마다 자전거를 타서 드디어 강 끝까지 왔다. 메달을 받으려고 수첩을 폈더니 도장 칸 하나가 비었다. 12킬로 전에 {아이}이/가 “도장 저기 있다” 했는데 내가 “이따 찍자” 하고 그냥 지나왔다. {아이}이/가 나를 본다.',
    pick: [
      {
        say: '“돌아가자. 내가 그냥 가자고 했잖아”',
        mark: '나서기', plain: true,
        fx: '신뢰+8 체력-9 피로+3',
        then: '되돌아갔다 오느라 24킬로를 더 탔다. 도장을 찍고 나니 해가 졌다. 나는 다리가 후들거리는데 {아이}은/는 앞에서 달리면서 따라오고 있냐고 자꾸 돌아봤다. 그 뒤로 이틀은 다리가 아파서 계단도 겨우 내려갔다.',
        place: 'wayHome',
        face: 'giggle',
      },
      {
        say: '메달 주는 직원에게 사정을 말해 본다',
        mark: '나서기',
        fx: '의욕+5 신뢰+3 꾸준-5',
        then: '지나온 사진까지 보여 줬는데 도장이 하나라도 없으면 메달은 못 준다고 했다. 대신 시원한 음료수를 두 개 주셨다. {아이}은/는 메달보다 이게 낫다며 그 자리에서 다 마셨다. 다음에 다시 찍으러 오자고 했더니 대답이 없다.',
        place: 'office',
        face: 'giggle',
      },
      {
        say: '“네가 정해. 나는 따라갈게”',
        mark: '맡기기',
        fx: '스스로+7 신뢰+3 의욕-2 체력-3',
        then: '{아이}이/가 지도를 들여다보다가 내 무릎을 쳐다봤다. “내년에 찍으러 오자. 그럼 한 번 더 와야 되잖아.” 사실 무릎이 많이 아팠는데 살았다. 집에 와서 파스를 두 장 붙였다.',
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
    title: '휴대폰, 울어도 주지 말라더니',
    text: '지난주에 {아이}이/가 제 휴대폰을 들고 안방에 왔다. “시험 끝날 때까지 갖고 있어. 내가 달라고 울어도 주지 마.” 시키지도 않은 일이다. 금요일 밤 열한 시, {아이}이/가 또 왔다. “줘.”',
    pick: [
      {
        say: '“울어도 주지 말라며”',
        mark: '규칙', only: 1,
        fx: '집중+7 스스로+3 짜증+5',
        then: '{아이}은/는 문 앞에 앉아서 진짜로 우는 소리를 냈다. 그러다 저도 웃고 들어갔다. 시험이 끝난 날 돌려줬더니 메시지가 3백 개 넘게 와 있었는데, 급한 건 하나도 없었단다. 그걸 다 읽느라 또 한 시간이 갔다.',
        face: 'giggle',
      },
      {
        say: '10분만 쓰고 도로 달라고 한다',
        mark: '규칙',
        fx: '스트레스-6 신뢰+4 집중-3',
        then: '{아이}은/는 답장만 하고 10분이 되기 전에 제 발로 와서 휴대폰을 내밀었다. 그런데 다음 날도, 그다음 날도 10분만 달라고 왔다. 안 싸우는 건 좋은데 이럴 거면 뭐 하러 맡겼는지 모르겠다.',
        face: 'proud',
      },
      {
        say: '“왜? 무슨 일 있어?”',
        mark: '묻기',
        fx: '친구+4 신뢰+4 피로+4',
        then: '“{친구} 생일이 열두 시부터란 말이야.” 정각에 축하한다고 보내고 {아이}은/는 휴대폰을 도로 줬다. 열두 시까지 같이 앉아 기다리느라 나도 졸려 죽는 줄 알았다.',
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
    title: '{아이}이/가 고등학교에서 본 것',
    lines: [
      '급식: 둘째 학교가 제일 맛있다고 함',
      '화장실: 다섯 군데 중에 셋만 깨끗함',
      '버스: 넷째 학교만 앉아서 감',
      '체육관: 둘째, 다섯째 학교가 큼',
    ],
    text: '토요일마다 고등학교 다섯 군데를 돌았다. 나는 대학에 몇 명 보냈는지를 적어 왔는데 {아이}이/가 적은 걸 보니 이런 것들이다. 이제 원서에 쓸 순서를 정해야 한다.',
    pick: [
      {
        say: '{아이}이/가 가고 싶은 순서대로 쓴다',
        mark: '맡기기',
        fx: '의욕+6 신뢰+5 정보-3',
        then: '{아이}이/가 첫째로 꼽은 데는 내가 넷째로 생각하던 학교다. 왜 거기냐고 물으니 급식 얘기부터 한다. “3년 다닐 사람이 나잖아.” 맞는 말이라 그러자고 했다. {짝}은/는 그래도 대학 보내는 걸 봐야 하는 거 아니냐고 아직도 걱정이다.',
        face: 'proud',
      },
      {
        say: '둘이 싫다는 데를 하나씩 뺀다',
        mark: '함께',
        fx: '정보+5 신뢰+3 체력-4',
        then: '{아이}이/가 싫다는 데와 내가 싫다는 데를 빼니 세 군데가 남았다. 셋 다 버스로 30분이 넘는다. 두 군데는 한 번 더 가 보기로 했는데 토요일마다 돌아다니려니 벌써 다리가 아프다.',
        place: 'living',
        who: 'family',
        face: 'giggle',
      },
      {
        say: '“그래도 대학 많이 보내는 데가 낫지”',
        mark: '밀기', plain: true,
        fx: '정보+4 꾸준+4 신뢰-4',
        then: '“거기 가면 맨날 공부만 한대.” {아이}은/는 입이 나왔지만 일단 첫째로 쓰기로 했다. 다음 토요일에 그 학교 앞 분식집에서 선배들한테 물어봤더니 힘들어도 다닐 만하다고 한다. {아이}은/는 별로 안 믿는 눈치다.',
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
    text: '주말마다 할머니와 백 원짜리 화투를 쳤다. {아이}은/는 겨울 내내 이겼다. 오늘 할머니가 이불 밑에서 봉투를 꺼내셨다. “여태 네가 딴 돈이다. 세어 봐라.” 8만 4천 원이었다. 백 원짜리 화투로 그만큼 땄을 리가 없다. 할머니가 용돈을 더 넣으신 거다.',
    pick: [
      {
        say: '“한 판 더 해서 다 잃어 드려”',
        mark: '웃기', plain: true,
        fx: '신뢰+5 의욕+4 꾸준-3',
        then: '{아이}은/는 지려고 애를 썼는데 할머니가 좋은 패를 자꾸 내주셨다. 결국 7천 원을 더 따서 집에 왔다. {아이}은/는 이 돈으로 뭘 살까 하는데 나는 할머니 용돈을 축낸 것 같아 마음이 불편했다.',
        face: 'giggle',
      },
      {
        say: '그 돈으로 할머니 찜질기를 산다',
        mark: '함께', plain: true,
        fx: '스트레스-5 신뢰+4 현금-5',
        then: '모자라는 돈은 내가 보탰다. 할머니는 이런 걸 왜 사 왔냐고 하시더니, 다음 주에 가 보니 허리에 대고 계셨다. 허리가 아프시면 진작 말씀을 하시지.',
        face: 'proud',
      },
      {
        say: '할머니 가방에 몰래 도로 넣는다',
        mark: '나서기', plain: true,
        fx: '의욕+3 스트레스-4 짜증+3',
        then: '안 들키고 나왔다고 셋이 차에서 좋아했다. 그런데 집에 도착하기도 전에 전화가 왔다. 애 준 돈을 왜 두고 가냐고 역정을 내셨다. 다음 주에 가면 도로 주시겠단다. 괜한 짓을 했다.',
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
    title: '아침 여섯 시에 셋이 하는 공부',
    text: '아침 여섯 시 식탁에 셋이 앉은 지 두 달째다. {짝}은/는 영어 회화책을 펴고 나는 고등 수학을 첫 장부터 다시 본다. 졸려 죽겠는데 문제집을 풀던 {아이}이/가 내 공책을 넘겨다봤다. “{나}, 거기 부호 틀렸어. 또.”',
    pick: [
      {
        say: '“그럼 네가 가르쳐 줘 봐”',
        mark: '묻기',
        fx: '수학+2 신뢰+5 피로+4',
        then: '{아이}이/가 한숨을 쉬고 연필을 들었는데 두 줄 설명하다가 멈췄다. “잠깐, 나도 이거 왜 그런지 모르네.” 그러고는 자기 책을 뒤지느라 정작 하던 문제집은 한 장도 못 넘겼다. 저녁에 와서 이제 알겠다며 마저 가르쳐 줬다.',
        face: 'focus',
      },
      {
        say: '“여보, 당신이 좀 봐 줘”',
        mark: '웃기', plain: true,
        fx: '부부+6 신뢰+2 집중-3',
        then: '{짝}이/가 안경을 쓰고 들여다보더니 이건 문제가 잘못됐다고 했다. 답지를 보니 문제는 멀쩡했다. 둘이 옥신각신하며 웃고 있으니까 {아이}이/가 시끄러워서 집중이 안 된다고 짜증을 냈다.',
        face: 'giggle',
      },
      {
        say: '나는 그만하고 아침밥을 한다',
        mark: '쉬게', plain: true,
        fx: '체력+5 피로-3 꾸준-4',
        then: '냄비를 올리는데 {아이}이/가 “{나}은/는 벌써 그만둬?” 했다. 그래도 아침에 따뜻한 걸 먹이니 나는 이게 마음이 편하다. 둘이서는 며칠 더 하더니 요즘은 하루 걸러 하루 앉는다.',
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
    title: '{친구} 엄마가 보낸 5만 원',
    text: '화요일은 {아이}이/가 수학을, 목요일은 {친구}이/가 한국사를 가르친다. 학원 두 군데 값이 안 나가니 나는 좋다. 그런데 오늘 {친구}이/가 “엄마가 갖다드리래요” 하면서 봉투를 내밀었다. 5만 원이 들어 있다.',
    pick: [
      {
        say: '고맙게 받아서 둘이 쓰라고 준다',
        mark: '돈',
        fx: '친구+7 신뢰+2 꾸준-3',
        then: '둘은 그 돈으로 떡볶이를 먹고 노래방까지 갔다가 두 시간 뒤에 들어왔다. 그날 공부는 하나도 안 했다. {친구} 엄마한테는 전화해서 고맙다고, 다음부터는 이러지 마시라고 했다.',
        place: 'snack',
        face: 'giggle',
      },
      {
        say: '“친구끼리 무슨 돈이야” 하고 돌려준다',
        mark: '규칙', plain: true,
        fx: '스스로+5 친구+2 의욕-3',
        then: '{친구}이/가 도로 가져가면 혼난다고 해서 그 집 엄마한테 전화를 했다. 서로 가르치는 건데 돈은 안 받겠다고 했다. 그 뒤로 둘이 숙제도 내 주고 검사도 한다. {아이}은/는 {친구}이/가 학원 선생님보다 더 깐깐하다고 투덜댄다.',
        face: 'giggle',
      },
      {
        say: '저녁을 차려 둘 다 먹인다',
        mark: '함께', plain: true,
        fx: '친구+4 신뢰+4 체력-5 현금-3',
        then: '봉투는 돌려보내고 저녁을 차려 줬다. {친구}은/는 밥을 두 그릇이나 먹었다. 그 뒤로 목요일 수업도 우리 집에서 한다. 일주일에 이틀씩 애 둘 밥하기는 힘들어도 둘이 뭐 하는지 보이니까 마음은 편하다.',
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
    title: '{아이}이/가 적금에 보낸 5천 원',
    lines: ['온천가자: 5천 원', '탕세개짜리: 5천 원', '수학망함: 5천 원', '그래도간다: 5천 원'],
    text: '셋이 온천에 가려고 붓는 적금 통장을 열어 보니 {아이}이/가 제 용돈에서 5천 원씩 보내고 있었다. 보낸 사람 이름 칸에 저런 말을 적어 놨다. 용돈도 얼마 안 되는데 싶어 짠했다.',
    pick: [
      {
        say: '나도 이름 칸에 답을 적어 보낸다',
        mark: '웃기',
        fx: '신뢰+7 부부+2 현금-2',
        next: 'o-savings-trip:16',
        then: '탕은 더 많아야 좋지 싶어서 ‘탕은네개로’라고 적어 만 원을 보냈다. 며칠 뒤에 {짝}도 ‘회도먹자’ 하고 만 원을 보냈다. 요즘은 셋 다 저녁에 한 번씩 통장을 열어 본다.',
        place: 'living',
        who: 'couple',
        face: 'giggle',
      },
      {
        say: '‘수학망함’이 뭔지 물어본다',
        mark: '묻기', plain: true,
        fx: '스트레스-5 수학+1 의욕-3',
        next: 'o-savings-trip:16',
        then: '“그건 통장에 말한 거지, {나}한테 말한 게 아니야.” {아이}은/는 들켰다고 창피해하더니 시험지를 들고 나왔다. 둘이 틀린 걸 다 고치고 나니 아홉 시였다. 그런데 그 뒤로는 내가 볼까 봐 그런지 이름 칸에 별말을 안 적는다.',
        place: 'desk',
        face: 'quiet',
      },
      {
        say: '용돈은 {아이} 통장에 돌려보낸다',
        mark: '돈', only: -1,
        fx: '의욕+4 현금-2 스스로-2',
        next: 'o-savings-trip:16',
        then: '2만 원을 돌려보냈더니 10분 만에 적금으로 다시 들어왔다. 이름 칸에 ‘받지마’라고 적혀 있었다. 자기도 돈을 냈으니까 나중에 온천에 가면 방은 자기가 먼저 고르겠단다.',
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
    title: '여행 적금으로 온천에 간다',
    text: '여행 적금을 깼다. 우리가 넣은 60만 원에, {아이}이/가 보낸 5천 원이 서른한 번 더해져 있었다. 수능이 끝난 겨울, 온천 가는 기차에서 {짝}이/가 그 통장을 폈다. 이름 칸마다 말이 적혀 있다.',
    pick: [
      {
        say: '처음부터 소리 내어 읽어 준다',
        mark: '함께',
        fx: '신뢰+8 스트레스-6 현금-22',
        then: '‘수학망함’에서 셋이 웃었다. ‘오늘은못넣음’은 고3 봄에 적은 거였다. 수능까지 얼마 남았는지 적은 ‘다섯달남음’, ‘네달남음’을 읽다가 {짝}이/가 울먹였다. {아이}은/는 그만 읽으라며 창밖만 봤다. 나도 고3 때 생각이 나서 괜히 귤을 깠다.',
        face: 'quiet',
      },
      {
        say: '방 고르는 건 {아이}한테 맡긴다',
        mark: '맡기기', plain: true,
        fx: '의욕+6 신뢰+4 현금-31',
        then: '{아이}은/는 돈 낸 사람이라면서 산이 보이는 방을 혼자 차지했다. 그런데 밤 열 시에 우리 방으로 왔다. “혼자 있으니까 텔레비전도 재미없어.” 결국 셋이 한 방에 이불을 깔았다. 방값은 좀 아까웠지만 오랜만에 나란히 누우니 좋았다.',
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
    title: '5학년이 물어본 분수 나눗셈',
    text: '토요일마다 도서관에서 5학년을 가르치는 {아이}이/가 심각한 얼굴로 들어왔다. “걔가 분수 나눗셈은 왜 뒤집어서 곱하냬.” {아이}도 5학년 때 나한테 똑같은 걸 물어봤다.',
    pick: [
      {
        say: '“너도 물었어” 하고 식빵을 꺼낸다',
        mark: '함께',
        fx: '신뢰+6 표현+1 체력-3',
        then: '식빵을 반으로, 또 반으로 잘라서 보여 주니 {아이}이/가 이제 알겠다고 했다. 토요일에는 식빵 한 봉지를 사 들고 나갔다. 걔가 바로 알아듣더라며 신이 나서 들어왔는데, 빵으로 배를 채워서 저녁은 안 먹는단다.',
        place: 'kitchen',
        face: 'giggle',
      },
      {
        say: '“너는 뭐라고 대답했는데?”',
        mark: '묻기', only: 1,
        fx: '스스로+7 표현+1 피로+4',
        then: '“원래 그런 거라고 했지.” 말해 놓고 자기도 찜찜했는지 그날 밤 늦게까지 색종이를 잘라 가며 설명할 걸 준비했다. 토요일에 걔가 드디어 알아들었단다. {아이}은/는 피곤하다면서도 그 얘기를 저녁 내내 했다.',
        place: 'desk',
        face: 'proud',
      },
      {
        say: '“네 시험이 먼저지. 그만둘래?”',
        mark: '밀기', plain: true,
        fx: '집중+4 꾸준+3 의욕-4',
        then: '“걔 다음 주에 시험이야. 거기까지만.” 40점대였던 애가 이번에 72점을 받았다고 한다. {아이}은/는 약속대로 거기까지만 하고 그만뒀다. 이제 토요일에 제 공부를 하기는 하는데 전보다 영 신이 안 나 보인다.',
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
    title: '거실을 독서실로 바꾼 지 한 달',
    lines: [
      '저녁 8시부터 11시까지 말하지 않기',
      '전화는 안방에 가서 받기',
      '과자 봉지 뜯지 않기',
      '드라마는 주말에만 보기',
    ],
    text: '텔레비전을 치우고 책상 세 개를 놓으면서 셋이 정한 규칙이다. {아이}은/는 잘 지키는데 어기는 건 늘 {짝}하고 나다. 오늘도 {짝}이/가 과자 봉지를 뜯다가 {아이}한테 한 소리 들었다.',
    pick: [
      {
        say: '규칙대로 11시까지 같이 앉아 있는다',
        mark: '규칙',
        fx: '집중+6 신뢰+3 체력-5',
        then: '볼 책도 없어서 회사 서류를 가져와 앉아 있었다. 졸려서 몇 번을 꾸벅거렸는데 {아이}은/는 세 시간을 꼼짝도 안 하고 했다. 허리는 끊어질 것 같아도 돈 들인 보람은 있다.',
        face: 'focus',
      },
      {
        say: '{짝}이랑/랑 안방에 들어가서 과자를 먹는다',
        mark: '함께',
        fx: '부부+7 의욕+3 집중-3',
        then: '안방 문을 닫고 휴대폰으로 드라마를 보면서 둘이 과자를 먹었다. 오랜만에 재미있었다. 그런데 {아이}이/가 웃음소리가 다 들린다며 문을 열더니 자기도 달라고 앉았다. 그날 공부는 거기서 끝났다.',
        who: 'couple',
        face: 'giggle',
      },
      {
        say: '“텔레비전 도로 놓을까?”',
        mark: '쉬게',
        fx: '스트레스-5 부부+4 집중-4',
        then: '{아이}이/가 그럼 토요일에만 꺼내자고 했다. 토요일 저녁에 셋이 영화를 한 편 봤다. 그런데 일요일에도 켜고 월요일에도 켰다. 한 주가 지나니 책상 하나는 빨래 올려 두는 자리가 됐다.',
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
    title: '학원에 비워 뒀다는 자리',
    text: (s) =>
      `학원을 다 끊고 두 달이 지났다. 최 실장이 메시지를 보냈다. ‘${s.family.mom ? '어머님' : '아버님'}, {이름} 자리는 제가 비워 뒀어요. 언제든요.’ {아이}이/가 옆에서 읽었다. “진짜 비어 있나 보고 올까?”`,
    pick: [
      {
        say: '둘이 구경하러 간다',
        mark: '함께',
        fx: '의욕+5 신뢰+4 체력-2',
        then: '창문으로 보니 {아이} 자리에 딴 애가 앉아 있었다. 최 실장이 뛰어나왔다. “저건 잠깐 앉은 거예요.” {아이}은/는 사물함에 두고 온 담요만 찾아서 나왔다. 비워 뒀다는 말을 다 믿은 건 아니지만 좀 얄미웠다.',
        place: 'academy',
        who: 'choi',
        face: 'giggle',
      },
      {
        say: '“{약한과목} 학원만 다시 다닐까?”',
        mark: '묻기', plain: true,
        fx: '스스로+7 신뢰+3 정보-3',
        then: '{아이}이/가 공책을 내밀었다. 혼자 푼 쪽수가 날짜마다 적혀 있다. 어떤 날은 31쪽, 어떤 날은 0쪽이다. “0쪽인 날이 줄고 있잖아. 조금만 더 봐 줘.” 불안하기는 한데 일단 일주일에 한 번 공책을 같이 보기로 했다.',
        place: 'desk',
        face: 'proud',
      },
      {
        say: '“저희는 괜찮아요” 하고 답한다',
        mark: '나서기',
        fx: '신뢰+5 스트레스-3 정보-4',
        then: '1분 만에 전화가 왔다. “그럼 자습실만이라도요. 한 달에 12만 원이에요.” {아이}한테 전했더니 “우리 집 식탁은 공짜잖아” 하고 웃었다. 마음이 흔들릴까 봐 그 뒤로 최 실장 전화는 안 받고 있다.',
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
    title: '한 달째 싸는 저녁 도시락',
    lines: [
      '월: 계란말이, 김치',
      '화: 제육볶음, 상추',
      '수: 두부조림, 시금치',
      '목: 콩자반, 어묵볶음',
    ],
    text: '저녁 도시락을 싼 지 한 달째다. 요일마다 반찬을 정해 냉장고에 붙여 놨다. 제육볶음은 싹 비워 오는데 오늘은 한 시간 걸려 만든 콩자반이 그대로 남아서 왔다.',
    pick: [
      {
        say: '콩을 다르게 조려서 다시 싸 준다',
        mark: '나서기', plain: true,
        fx: '신뢰+6 의욕+4 체력-6',
        then: '콩을 밤새 불려서 이번에는 달게 조렸다. 반은 먹고 반은 남겨 왔다. {아이}은/는 맛은 있는데 그래도 콩은 싫단다. 그 정성으로 고기나 볶아 줄 걸 그랬다. 그래도 반은 먹었다.',
        place: 'kitchen',
        who: 'couple',
        face: 'home',
      },
      {
        say: '잘 먹는 제육볶음만 싸 준다',
        mark: '돈', plain: true,
        fx: '스트레스-5 의욕+3 현금-7',
        then: '일주일 내내 제육볶음을 쌌다. 나는 편한데 고깃값이 7만 원이나 나왔다. 금요일에는 {아이}이/가 이제 제육볶음 냄새만 맡아도 배부르다고 했다. 다음 주부터는 도로 요일마다 바꿔 싸야겠다.',
        face: 'giggle',
      },
      {
        say: '“그럼 네가 한번 싸 봐”',
        mark: '맡기기', only: -1,
        fx: '스스로+5 신뢰+4 피로+4',
        then: '일요일에 {아이}이/가 계란도 말고 콩도 조려 봤다. 계란말이는 반이 터지고 콩은 끝까지 딱딱했다. 부엌은 내가 다 치웠다. 그래도 월요일에는 시금치까지 싹 비워 왔다.',
        place: 'kitchen',
        who: 'child',
        face: 'proud',
      },
    ],
  },
]

// ── 계절마다 하는 말 ──────────────────────────────────
// crises.js 의 seasonTalk 에 모자란 칸을 채운다. 한 방향만 고집하는 집도 한 판에서 같은 말을 두 번 듣지 않게 한다.
const moreTalk = (() => {
  const away = (s) => on(s, 'separate')
  const dorm = (s) => year(s) === 10 && s.repeatMode === 3
  const home = (s) => !away(s) && !dorm(s)
  const kid = (s) => home(s) && year(s) < 5
  // 고등학교 기숙사에 사는 아이, 회사에 먼저 뽑힌 고3, 예고에 다니는 아이한테 안 맞는 말은 여기서 거른다(crises.js 의 inDorm, forCollege, pastHome).
  const daily = (s) => !inDorm(s)
  const nearby = (s) => home(s) && daily(s)
  const studying = (s) => !on(s, 'hired')
  const lived = (s) => pastHome(s) === 2
  const both = (s) => !away(s)
  const wants = (dir) => (s) => s.wishDir === dir
  const taught = (s) => has(s, 'academy')
  // [말, 언제] 또는 말만 적는다.
  const rows = (more, list) =>
    list.map((row) => (Array.isArray(row) ? { ...more, t: row[0], if: row[1] } : { ...more, t: row }))
  const said = (dir, grade, list) => rows({ dir, st: [grade] }, list)
  const partner = (role, test, list) => rows({ role, if: test }, list).map((r) => ({ ...r, if: r.if || test }))
  return {
    partner: [
      ...partner('near', home, [
        ['“그럼 애 숙제는 이제 당신이 좀 봐 줘. 나는 보다 보면 꼭 화를 내게 돼.”', (s) => nearby(s) && studying(s)],
        ['“애 옆에서 휴대폰 보지 마. 왜 자기만 못 보냐고 나한테 와서 따지더라.”', nearby],
        ['“애가 모른다고 해도 바로 알려 주지 말고 좀 기다려 줘. 놔두면 풀더라.”', (s) => nearby(s) && studying(s)],
        ['“식탁에서 애 숙제 봐 줄 거면 반찬 그릇부터 치워. 지난번에 문제집에 간장 다 흘렸잖아.”', (s) => nearby(s) && studying(s)],
        '“애가 문 닫고 들어가도 너무 섭섭해하지 마. 나한테도 그래.”',
        '“데리러 갔다가 둘이서만 떡볶이 먹고 오지 마. 나도 저녁 안 먹고 기다릴 거야.”',
        '“그럼 빨래는 내가 널게. 애 양말이 왜 맨날 한 짝만 나오는지 그것만 좀 물어봐 줘.”',
        ['“준비물은 당신이 챙겨 줘. 나는 챙긴다고 챙겨도 꼭 하나씩 빠뜨려.”', kid],
        '“애가 하는 게임 이름이라도 하나 외워 둬. 그 얘기를 하면 애가 말을 좀 하더라.”',
        '“근데 애 앞에서 내 흉은 보지 마. 둘이 웃다가 내가 들어가면 뚝 그치더라.”',
        ['“이번에는 ‘숙제 했어?’ 말고 다른 말로 시작해 봐. 급식 얘기가 잘 먹혀.”', (s) => home(s) && studying(s)],
        ['“마중 나갈 거면 그 등산복은 입지 마. 애가 횡단보도에서 모르는 척하더라.”', nearby],
        '“애 방에 들어갈 거면 빨래라도 들고 가. 그냥 들어가면 왜 왔냐고 하잖아.”',
        '“애 약은 내가 챙길게. 당신은 얼굴만 잘 봐 줘. 걔는 아프면 말을 안 하잖아.”',
      ]),
      ...partner('near', (s) => dorm(s) && !away(s), [
        '“애한테 보낼 택배 상자는 내가 구해 올게. 과자 좀 그만 넣어. 저번에 상자가 안 닫혔어.”',
        '“애 방은 청소만 하고 침대는 그대로 두자. 치우면 더 허전할 것 같아.”',
      ]),
      ...partner('near', away, [
        '“애 체육복은 빨아서 현관 손잡이에 걸어 뒀어. 들어가지는 않았어.”',
        '“학교 상담은 같이 가자. 애 일은 둘 다 알아야지.”',
        '“애 감기 기운 있더라. 약은 가방 앞주머니에 넣었어. 저녁 먹고 한 봉지 먹여.”',
      ]),
      ...partner('work', both, [
        '“세탁소는 내가 들를게. 당신은 끝나면 바로 들어와서 좀 쉬어.”',
        '“주말에도 나가? 애가 이번 주에는 셋이 어디 가냐고 묻던데.”',
        '“돈 벌어 오는 사람한테 할 말은 아닌데, 음식물 쓰레기는 누가 버려?”',
        '“회식이면 회식이라고 해. 야근이라고 해 놓고 삼겹살 냄새를 묻혀 오면 내가 속은 것 같잖아.”',
        '“밥은 냉장고에 넣어 둘게. 데워 먹어. 설거지 줄인다고 냄비째 먹지 말고.”',
        '“당신 올해 연차 하나도 안 썼더라. 며칠이라도 쓰고 좀 쉬어.”',
        '“돈 벌어 오는 건 고마운데, 집안일도 좀 나눠서 하자. 나도 힘들어.”',
        '“출장 가도 빵은 사 오지 마. 지난번 것도 냉동실에 있어. 그냥 빨리 와.”',
        '“나도 이번 달은 바빠. 그럼 저녁은 먼저 온 사람이 하는 거야. 일부러 늦게 오지 말고.”',
        '“또 늦어? …알아, 당신도 힘든 거. 그냥 한번 말해 봤어.”',
        '“구두 굽 좀 갈아. 돈 벌러 나가는 사람 신발이 그게 뭐야.”',
        '“월급날에 우리 것만 사 오지 말고 당신 것도 좀 사. 옷이 다 낡았던데.”',
        ['“집에 와서는 노트북 좀 닫아. 애가 말 걸려다가 그냥 들어가더라.”', (s) => both(s) && daily(s)],
        '“알았어. 파스 한 상자 사 놨어. 허리에 붙일 때는 불러. 혼자 하지 말고.”',
        '“알았어. 대신 주말에 하루는 꼭 비워. 애랑 놀아 줄 사람은 있어야지.”',
        '“나는 당신이 회사에서 뭐 하는지 아직도 모르겠어. 애가 물어봐서 ‘엑셀’이라고 했어.”',
        '“이번 달은 나도 돈을 좀 덜 쓸게. 그러니까 너무 무리하지 마. 아프면 그게 더 손해야.”',
      ]),
      ...partner('work', home, [
        ['“당신이 늦으면 벌레는 누가 잡아? 애도 나도 무서워한단 말이야.”', nearby],
        '“애 생일에는 일 잡지 마. 그날은 사장님이 붙잡아도 나와야 돼.”',
      ]),
      ...partner('work', away, [
        '“애 옷은 내가 사서 보낼게. 치수만 알려 줘. 또 컸지?”',
        '“끼니는 챙기고 다녀. 이제 잔소리할 사람도 없잖아.”',
      ]),
      ...partner('info', both, [
        ['“설명회 갈 거면 방석을 가져가. 지난번에 딱딱한 의자에 앉았다가 이틀을 허리 아파했잖아.”', (s) => both(s) && studying(s)],
        ['“받아 온 책자는 식탁에 쌓지 말고 한데 모아 놔. 필요할 때 못 찾잖아.”', (s) => both(s) && studying(s)],
        ['“붙은 애 얘기만 듣고 오지 말고 떨어진 애 얘기도 듣고 와. 그게 더 도움이 돼.”', (s) => both(s) && studying(s)],
        ['“학원 실장이 뭐라고 해도 그 자리에서 등록하지는 마. 집에 와서 같이 정하자.”', (s) => both(s) && studying(s)],
        ['“모르는 말이 나오면 그냥 물어봐. 다들 모르면서 적는 척하는 거야. 나도 그랬어.”', (s) => both(s) && studying(s)],
        ['“이번 설명회는 같이 갈까? 둘이 들으면 한 사람은 제대로 듣겠지.”', (s) => both(s) && studying(s)],
        ['“{이웃} 엄마 만나도 우리 애 점수는 말하지 마. 저쪽에서 먼저 말해도 하지 마.”', (s) => both(s) && studying(s)],
        ['“이 입시 자료 당신이 다 정리한 거야? 고생했네. 근데 글씨가 너무 작아서 난 안 보여.”', (s) => both(s) && forCollege(s)],
        ['“입시 유튜브 틀어 놓고 자지 마. 나까지 잠을 못 자.”', (s) => both(s) && forCollege(s)],
        ['“근데 설명회 하는 사람은 자기 애도 그 학원에 보낸대? 그거부터 물어봐.”', (s) => both(s) && studying(s)],
        ['“설명회에서 물어볼 거 미리 적어 가. 지난번에는 하나도 못 물어보고 왔잖아.”', (s) => both(s) && studying(s)],
        ['“무료 상담이라고 갔다가 또 결제하고 오지 마. 지난번에도 그랬잖아.”', (s) => both(s) && studying(s)],
        '“적어 온 거 읽어 봤는데 무슨 말인지 하나도 모르겠어. 저녁 먹고 설명 좀 해 줘.”',
        ['“가서 옆 사람 적는 거라도 따라 적어 와. 뭐가 중요한지 우리는 잘 모르잖아.”', (s) => both(s) && studying(s)],
        ['“내 친구 애가 작년에 대학 갔거든. 밥이라도 사면서 한번 물어볼까?”', (s) => both(s) && forCollege(s)],
        ['“당신 설명회만 갔다 오면 꼭 애를 잡더라. 이번에는 그러지 말자.”', (s) => both(s) && studying(s)],
        ['“학교 홈페이지는 내가 챙겨 볼게. 당신 혼자 다 하려고 하지 마.”', (s) => both(s) && studying(s)],
        ['“당신 요즘 입만 열면 입시 전형 얘기야. 밥 먹을 때는 그 얘기 좀 빼자.”', (s) => both(s) && forCollege(s)],
        ['“설명회 봉투는 애 안 보이게 들고 와. 요즘은 그것만 봐도 긴장하더라.”', (s) => both(s) && studying(s)],
      ]),
      ...partner('info', away, [
        '“설명회 자료 한 부 더 받아 줘. 우편함에 넣어 두면 가져갈게.”',
        '“학교 고르는 얘기는 셋이 하자. 그때는 내가 갈게.”',
      ]),
      ...partner('us', both, [
        '“그럼 나 옷부터 좀 보자. 애 옷만 사느라 내 건 재작년에 산 게 마지막이야.”',
        '“메뉴는 내가 고를게. 당신이 고르면 또 애가 좋아하는 거 시키잖아.”',
        ['“애가 전화하면 받을 거야? 별일 아니면 오늘은 좀 받지 말자.”', (s) => both(s) && daily(s)],
        '“버스 타고 가자. 차로 가면 당신은 앞만 보잖아.”',
        '“우리 사진 한 장 찍자. 휴대폰을 아무리 넘겨도 애 사진만 나와.”',
        ['“애 저녁은 차려 놨으니까 얼른 나가자. 늦으면 자리 없어.”', (s) => both(s) && daily(s)],
        '“오늘은 돈 얘기 하지 말자. 그 얘기만 나오면 꼭 싸우잖아.”',
        '“시장 구경이나 하고 오자. 들어오는 길에 칼국수도 한 그릇 먹고.”',
        '“노래방 가면 나 이번엔 마이크 안 놓을 거야. 미리 말해 둔다.”',
        '“신혼 때 살던 동네 한번 가 볼까? 그때 가던 빵집 아직 있나 궁금해.”',
        '“파스 챙겼어? 무릎 보호대는? …우리 데이트 준비물이 왜 이래.”',
        '“멀리 가지 말고 동네나 좀 걷자. 요즘 둘이 얘기할 시간이 없었잖아.”',
        '“나 지난번에 간 데 말고 안 가 본 데 가고 싶어. 옆 동네도 괜찮아. 안 가 봤잖아.”',
        '“우리 말고 다들 젊은 데면 어떡해? 그냥 늘 가던 데 갈까?”',
        '“영화는 이번에 내가 고를게. 지난번에 당신이 고른 거 보다가 둘 다 잤잖아.”',
        '“뭐 할지 안 정했어도 돼. 그냥 나가서 바람이나 쐬자.”',
        '“우리 둘이 나가는 게 얼마 만이야? 언제가 마지막이었는지 기억도 안 나.”',
        '“요즘 애 얘기 말고는 우리 할 말이 없더라. 오늘은 우리 얘기 좀 하자.”',
        '“옷 좀 갈아입고 나올게. 10분만 기다려 줘.”',
        ['“집에 오는 길에 아이스크림 두 개만 사자. 들어가기 전에 다 먹으면 애는 몰라.”', (s) => both(s) && daily(s)],
      ]),
      ...partner('us', away, [
        '“예전에 가던 국숫집 아직 하더라. 거기서 볼까.”',
        '“할 말이 많았는데 막상 보니까 생각이 안 나네. 좀 걸을까.”',
      ]),
    ],
    review: rows({}, [
      ['쉬는 저녁이면 {아이}이/가 심심하다는 말을 하러 부엌에 왔다. 온 김에 콩나물도 다듬고 갔다.', lived],
      ['세 달 치 영수증을 모아 보니 반이 {아이} 떡볶이값이었다. 학원 가는 길에 사 먹은 거니까 교육비로 치자고 {짝}이/가 말했다.', (s) => lived(s) && taught(s)],
      ['{아이} 실내화를 새로 샀다. 지난번 것보다 한 치수 크다. 세 달 사이에 또 컸나 보다.', (s) => year(s) < 10],
      ['{아이} 방 벽에 붙인 시간표는 한쪽 귀퉁이가 떨어져 있다. 처음에는 열심히 지키더니 요즘은 쳐다보지도 않는 것 같다.', lived],
      ['요즘 {아이}은/는 밥 먹으라고 부르면 “확인했습니다” 한다. 세 달 동안 회사에서 제일 많이 한 말이라고 한다. 듣다 보니 나까지 따라 한다.', (s) => on(s, 'hired') && s.turn > 116],
    ]),
    wish: [
      ...said('easy', 0, [
        '“나 요즘 맨날 졸려. 학원 하나만 안 가면 안 돼?”',
        '“그냥 거실에 누워 있고 싶어. 아무것도 안 하고.”',
        '“나 힘이 하나도 없어. 방까지 업어 줘.”',
      ]),
      ...said('easy', 1, [
        '“주말에 하루만 아무 데도 안 가면 안 돼? 늦잠 좀 자게.”',
        '“나 진짜 힘들어. 집에 오면 그냥 자고 싶어.”',
        '“세 달만 좀 천천히 지내면 안 돼? 급식도 맨날 뛰어가서 먹는단 말이야.”',
        '“웃긴 영상을 봐도 하나도 안 웃겨. 나 좀 쉴래.”',
        '“{친구}이/가 나보고 왜 화났냐고 묻더라. 나 화 안 났는데. 그냥 힘든 건데.”',
        '“학원 끝나고 나오면 맨날 깜깜해. 나 좀 쉬면 안 돼?”',
        '“요즘 머리가 하나도 안 돌아가. 며칠만 쉬고 싶어.”',
      ]),
      ...said('easy', 2, [
        ['“하루만 문제 안 풀고 밥 먹고 싶어. 요즘 밥맛도 없어.”', studying],
        '“나 요즘 화장실에 있을 때가 제일 편해. 아무도 안 부르잖아.”',
        ['“어깨가 너무 아파. 하루만 책상에 안 앉아 있고 싶어.”', studying],
        ['“책을 봐도 하나도 안 들어와. 그냥 앉아만 있는 것 같아.”', studying],
        '“엘리베이터에서 5층 아저씨가 나보고 힘내래. 내 얼굴이 그 정도야?”',
        ['“{친구}도 요즘 너무 힘들대. 우리 반 애들 거의 다 그래.”', studying],
        ['“이번 세 달은 좀 천천히 할래. 이러다 시험 전에 먼저 지칠 것 같아.”', studying],
        '“휴대폰도 책도 없는 데 가서 하루만 있고 싶어. 산이든 바다든 할머니 댁이든.”',
      ]),
    ],
    yes: [
      ...said('easy', 0, [
        '“그럼 내일 아침에 ‘빨리’라는 말 하지 마. 알았지?”',
        '“좋아! 나 오늘부터 고양이처럼 누워만 있을 거야. 야옹.”',
        '“학교 갔다 와서 가방만 던져 놓고 바로 놀아도 돼?”',
      ]),
      ...said('easy', 1, [
        '“고마워. 그럼 나 욕조에 물 받는다. 들어가서 안 나올 거야.”',
        '“와. 그럼 해 떠 있을 때 집에 오겠다. 뭐 하지?”',
        '“좋아. 근데 쉬는지 확인하러 오지 마. 그럼 못 쉬어.”',
      ]),
      ...said('easy', 2, [
        '“고마워. 그동안 못 본 드라마 몰아서 볼래. 결말은 말하지 마.”',
        '“진짜? 그럼 하루는 계획도 안 세울게. 나 계획 세우는 게 더 힘들어.”',
        '“응. 산책이나 갈까? {나}도 갈래? 말은 안 해도 돼.”',
        '“고마워. 나 쉰다고 애들한테는 말 안 할래. 다들 힘든데 미안하잖아.”',
      ]),
      ...said('study', 0, [
        '“응! 그럼 백 점 맞으면 치킨 사 줘. 약속이야.”',
        '“알았어. 근데 {나}은/는 옆에서 계속 보고 있지 마.”',
      ]),
      ...said('study', 1, [
        '“좋아. 스톱워치 어디 있어? 그거 누르면 공부 잘하는 애 같잖아.”',
        '“알았어. 근데 들어올 때 노크해. 외우다가 놀라면 다 까먹어.”',
      ]),
      ...said('balance', 0, [
        '“좋아! 그럼 공부 끝나면 바로 놀아도 되지?”',
        '“놀 때는 놀이터까지 뛰어갈게. 그래야 노는 시간이 안 줄어.”',
        '“응! 나 말 잘 듣지? 그거 할머니한테 말해 줘. 꼭.”',
        '“그럼 숙제 다 하면 게임해도 돼? 한 시간만.”',
      ]),
      ...said('balance', 1, [
        '“그래. 이 정도면 할 만해. 근데 시간표 벽에 붙이지는 마. 애들 놀러 오면 창피해.”',
        '“좋아. {나} 웬일이야? 나중에 딴말하기 없기.”',
        '“어, 내가 하자고 한 거라 할 말이 없네. 함정 아니지?”',
        '“그럼 오늘부터 해? 벌써 저녁 여덟 시인데. 내일부터 하면 안 돼?”',
      ]),
      ...said('balance', 2, [
        ['“좋아. 지키는 건 내가 할 테니까 확인은 일주일에 하루만 해.”', daily],
        ['“그래, 이러면 나도 할 말이 없지. 책 가지러 간다.”', studying],
        '“응. 요즘은 {나}이랑/랑 얘기하면 좀 덜 답답해.”',
        '“그럼 계획표는 내가 짜 볼게. 나중에 한번 봐 줘.”',
      ]),
      ...said('like', 0, [
        '“진짜지? 그럼 냉장고에 붙이자! 글씨는 내가 쓸게. 크게 쓸 거야.”',
        '“나 이거 우리 반에서 제일 잘할 거야. {나}도 봐 줘.”',
      ]),
      ...said('like', 1, [
        '“됐다! 그럼 내가 요즘 뭐 좋아하는지 {나}한테도 보여 줄게. 이따 구경하러 와.”',
        '“고마워. 방금 {친구}한테 자랑했어. 걔네 집은 안 된대.”',
        '“오, 진짜? 그럼 이제 문 열어 놓고 할게. 혼날까 봐 여태 문 닫고 했거든.”',
        '“준비물은 내 용돈으로 살게. 반만. 반은 {나}이/가 내고.”',
        '“나 이번에는 진짜 열심히 할 거야. 금방 그만둘 거라고 하지 마.”',
        '“구경은 해도 되는데 옆에서 뭐라고 하지는 마.”',
      ]),
      ...said('like', 2, [
        '“고마워. 이거 하는 날은 밥도 빨리 먹을게. 봐, 벌써 다 먹었어.”',
        '“{다른부모}도 알아? 나중에 둘이 싸우면 안 되니까 물어보는 거야.”',
        ['“고마워. 학원 숙제도 다 하고 할게. 진짜야.”', taught],
        ['“진짜지? 그럼 침대 밑에 숨겨 둔 거 이제 꺼내 놓고 한다.”', daily],
        ['“알아, 공부도 할게. 이제 이거 하려고 공부하는 거야.”', studying],
      ]),
      ...said('save', 1, [
        '“그래. 나 돈 안 쓰고 노는 법 많이 알아. 공원, 도서관, {친구}네 집.”',
        '“좋아. 대신 한 달에 한 번 치킨은 살려 줘. 그건 건드리지 마.”',
      ]),
      ...said('save', 2, [
        ['“알았어. 문제집은 지우개로 지우고 한 번 더 풀게. 두 번 보면 좋대.”', studying],
        '“그럼 통장 나도 좀 보여 줘. 모르는 것보다 아는 게 나아.”',
      ]),
    ],
    no: [
      ...said('study', 0, [
        '“나 방금 엄청 작게 싫다고 했어. 들었어? 못 들었지?”',
        '“하기 싫은데… 그럼 이거 다 하면 놀아도 돼?”',
      ]),
      ...said('study', 1, [
        ['“좀 쉬고 싶다고 했잖아. …알았어, 할게.”', wants('easy')],
        '“알았으니까 나갈 때 문 닫아 줘. 반만 닫지 말고.”',
        '“{다른부모}은/는 된다고 했는데. …아니, 거짓말이야. 안 물어봤어.”',
        '“내 말은 맨날 안 들어주더라. 알았어.”',
      ]),
      ...said('study', 2, [
        '“할게. 하면 되잖아.”',
        '“어차피 이렇게 할 거면서 왜 물어봤어?”',
        '“응, 알았어. 밥 더 줘. 이건 들어줄 수 있지?”',
        '“{나}은/는 좋겠다. 다 {나} 마음대로 해서.”',
      ]),
      ...said('balance', 0, [
        '“아 뭐야, 나 그거 하고 싶다고 했는데.”',
        '“골고루 말고 하나만 하면 안 돼? 다 하면 힘들어.”',
      ]),
      ...said('balance', 1, [
        '“아까 내가 말할 때 ‘음’이라고 했잖아. 그거 안 된다는 뜻이었구나.”',
        '“알겠는데, ‘너를 위해서’는 붙이지 마. 그거 붙으면 더 하기 싫어.”',
        '“알았어. 그래도 하루는 내 마음대로 하게 해 줘.”',
        '“이럴 거면 그냥 처음부터 정해 놓고 말하지.”',
        '“{다른부모}한테도 물어볼래. …{다른부모}도 그러래? 둘이 언제 짰어?”',
        '“네네. 어차피 내가 싫다고 해도 할 거잖아.”',
        '“할게. 대신 잔소리는 하지 마.”',
        '“이거 방학 계획표 때랑 똑같아. 같이 짜자고 해 놓고 {나} 혼자 다 정했잖아.”',
      ]),
      ...said('balance', 2, [
        '“알았어. 그래도 물어본 건 고마워. {친구}네는 묻지도 않는대.”',
        '“나 분명히 딴거 하고 싶다고 했는데. 그냥 물어본 거였어?”',
        '“응. 근데 다음에는 정하기 전에 먼저 물어봐 줘.”',
        '“괜찮아. 기대 안 했어. …조금 했어.”',
        '“그럼 앞으로 물어보지 마. 대답하기도 귀찮아.”',
        '“알았어. 좀 아쉽긴 한데 해 볼게.”',
      ]),
      ...said('like', 0, [
        '“나 그거 이제 재미없어. 딴거 할래. 뭐 할지는 아직 안 정했어.”',
        '“그거 혼자 하면 재미없어. {친구}도 부르면 안 돼? 안 되면 나도 안 해.”',
        '“그것도 매일 하면 힘들어. 놀이터도 매일 가면 질려.”',
        '“{나}이/가 좋아하는 거 아니야? 나보다 {나}이/가 더 신났어.”',
      ]),
      ...said('like', 1, [
        '“고맙긴 한데, 옆에서 사진은 찍지 마. 할머니한테 보낼 거 다 알아.”',
        '“그거 잘하면 또 뭐 시키려고? 대회 나가라고 할 거지?”',
        '“좋아하는 거라고 말한 적 없는데. 그냥 한 번 재밌다고 한 건데.”',
        ['“이번에는 성적 좀 올려 보려고 했단 말이야. 창피해서 작게 말했는데, 안 들렸어?”', wants('study')],
        '“{친구}네는 벌써 시험 준비한대. 나만 이러고 있으면 좀 그래.”',
        '“나도 그거 좋아하는데 요즘은 그것도 잘 안돼. 그래서 말하기 싫었어.”',
        '“하라니까 하기 싫어지는 거 뭔지 알지? 몰래 할 때가 재밌었는데.”',
        '“그거 사 준다고 했다가 저번에 안 사 줬잖아. 이번에는 진짜야?”',
        '“시간을 준다고 되는 게 아니야. 그거 할 기분이 나야 하지.”',
        '“그거 애들 앞에서는 안 해. 집에서만 할게. {다른부모}한테도 말하지 마.”',
      ]),
      ...said('like', 2, [
        ['“진짜 해도 돼? …아니, 하고 싶은데, 하면서 계속 시험 생각 날 것 같아.”', studying],
        '“고마워. 근데 지금 그거 시작하면 하루 종일 그것만 할 것 같아.”',
        ['“그것도 생기부에 쓰라고? 그럼 안 할래.”', studying],
        ['“공부부터 하라던 사람이 놀라고 하니까 이상해. 무슨 일 있어?”', studying],
        ['“다들 밤늦게까지 공부하는데 나만 그거 하고 있으면 {친구}이/가 여유롭다고 놀려.”', forCollege],
        '“그럼 나 그거 할 때 옆에서 시계 보지 마. 눈치 보여.”',
        '“내가 말한 건 그게 아닌데. …아니야, 고마워. 고마운 건 맞아.”',
        '“하루에 딱 한 시간만 할게. 더 하면 내가 불안해서 못 해.”',
      ]),
      ...said('easy', 0, [
        '“쉬는 거 벌써 다 했는데. 이제 뭐 해? 또 쉬어?”',
        '“나만 쉬면 {친구}이/가 나 앞지르잖아. 줄넘기도 벌써 걔가 더 많이 해.”',
        '“심심하면 나 {나}만 따라다닐 거야. 화장실 앞에서도 기다릴 거야.”',
        '“나 힘 남았어! 봐, 의자 들 수 있어. 봐 봐, 들었지?”',
      ]),
      ...said('easy', 1, [
        ['“나 이번에는 공부 좀 해 보려고 했단 말이야. 풀 문제집도 골라 놨는데.”', wants('study')],
        '“진짜 쉬기만 해도 돼? 나중에 딴소리하는 거 아니지?”',
        '“누가 보면 나 아픈 줄 알겠다. {이웃} 엄마한테 뭐라고 말할 건데?”',
        '“집에 있으면 심부름만 시킬 거잖아. 두부, 대파, 종량제 봉투.”',
        '“애들은 진도 나가는데 나만 쉬면 뒤처지잖아. 그게 더 싫어.”',
        '“쉬는 건 좋은데 하라는 말도 좀 해 줘. 아무 말 안 하니까 서운해.”',
        '“나 그냥 하던 공부 계속하면 안 돼? 이제 좀 알 것 같았는데.”',
        '“쉬라고? 그럼 나 저녁에 뭐 해. 나 노는 법 다 까먹었는데.”',
      ]),
      ...said('easy', 2, [
        '“지금 쉬면 나중에 그만큼 더 해야 돼. 그거 {나}이/가 대신 해 줄 거 아니잖아.”',
        ['“단톡방에 다들 공부한 시간 올려. 나만 0이면 걱정들 해. 그게 더 싫어.”', forCollege],
        '“알았어, 쉴게. 책 들고 누우면 그것도 쉬는 거지?”',
        '“나 진짜 괜찮아. 할 거 하고 알아서 쉴게.”',
        '“이제 막 감 잡았는데 여기서 끊으라고? {나}도 드라마 끊기면 화내면서.”',
      ]),
      ...said('save', 0, [
        '“우리 집 이제 딸기도 안 사? 그건 아니지?”',
        '“그럼 저금통도 내놔야 돼? 거기 반은 외국 돈이야.”',
        '“그럼 {나}도 홈쇼핑 안 볼 거야? 나만 아끼는 거 아니지?”',
        '“아낀 돈은 누가 가져? 내가 안 쓴 거니까 내 거 아니야?”',
        '“{친구}네는 토요일마다 외식한대. 우리는 한 번도 안 해?”',
        '“나 운동화 아직 안 작아. 발가락을 이렇게 접으면 돼.”',
        '“불 끄고 다니는 건 내가 할게. 근데 화장실 불은 켜 놔. 무서워.”',
      ]),
      ...said('save', 1, [
        '“돈 때문이면 그냥 돈 때문이라고 해. 나 그런 걸로 안 삐져.”',
        '“그럼 뭐 사 달라고 하기 전에 먼저 물어봐야 돼? 지금 통장 괜찮냐고?”',
        '“인강은 혼자 들으면 자꾸 딴짓하게 돼. 그래도 해 볼게.”',
        '“애들 다 같은 문제집 푸는데 나만 딴거야. 빌려 달라고도 못 해.”',
        '“알았어. 근데 수학여행은 꼭 보내 줘. 그 돈은 아끼지 마.”',
        '“나 하고 싶은 거 말하는 중이었는데 돈 얘기가 나왔네. 알았어. 말 안 할게.”',
        '“애들이 학원 어디 다니냐고 물으면 그냥 집에서 공부한다고 할게. 상관없어.”',
        '“얼마나 아끼면 되는 건데? 언제까지?”',
        '“{친구}이/가 학원 교재 안 쓰는 거 준대. 앞에 걔 낙서가 있긴 한데 문제는 보여.”',
        '“돈 아끼는 거 우리 집만 그런 거 아니지? …다들 그런다고 해 줘. 그럼 됐어.”',
        '“알았어. 편의점도 좀 덜 갈게.”',
      ]),
      ...said('save', 2, [
        ['“그럼 나 모르는 거 누구한테 물어봐? {나}, 미적분 할 줄 알아?”', (s) => forCollege(s) && highKind(s) !== 'art'],
        '“나 때문에 아끼는 거면 하지 마. …그런 거 아니지?”',
        ['“그럼 나 알바할까? 농담이야. 반은.”', studying],
        ['“도서관 가면 자리는 있어. 밥이 문제지. 도시락 싸 줄 거야?”', (s) => daily(s) && studying(s)],
        ['“알았어. 문제집은 선배들한테 얻을 수 있나 물어볼게.”', studying],
        ['“나 대학은 장학금 주는 데로 갈까 봐. 아니, 그냥. 찾아봤어.”', forCollege],
        '“아껴 쓰자는 말 하려고 아까부터 서 있었어? 괜찮아. 알았어.”',
        ['“학원 끊을 거면 내가 말할게. 원장님한테 {나}이/가 미안해하는 거 보기 싫어.”', taught],
        ['“학교 자습실은 공짜야. 거기 불 꺼질 때까지 있다가 올게. 데리러만 와.”', (s) => daily(s) && studying(s)],
        '“아끼는 건 괜찮은데 밥상에서 한숨은 쉬지 마. 그건 진짜 못 참겠어.”',
      ]),
    ],
  }
})()

// ── 다른 모습으로 온 고비의 뒷이야기 ─────────────────────
// 크게 싸우거나 말을 안 하거나 앓아눕는 고비는 집마다 다른 일로 온다(crises.js 의 as). 본디 고비의 줄은 after-c.js 에 있다.
Object.assign(afterBook, {
  'h-fight-clean': [
    { t: '그 토요일부터 청소기는 내가 돌린다. {짝}은/는 소파에 앉아서 소파 밑도 하라고 시킨다. 말투는 얄밉지만 그래도 이제 말은 한다.', place: 'living', who: 'couple', face: 'home', run: 'walk' },
    {
      t: '퇴근이 늦은 날마다 {짝}이/가 “나는 뭐 놀다 왔어?” 하고 내 흉내를 낸다. 웃으면서 하는 말인데 나는 하나도 안 웃기다.', place: 'door', who: 'couple', face: 'uneasy', run: 'talk', fx: '부부-1',
      slip: { t: '싸운 날 {짝}이/가 꺼낸 여행 가방이 아직 안방 문 옆에 있다. {짝}도 나도 안 치운다. {아이}이/가 지나갈 때마다 비었는지 한 번씩 들어 본다.', place: 'living', who: 'child', face: 'quiet', run: 'rest', emote: '...', fx: '스트레스+2' },
    },
    { t: '{짝}이/가 서운하다고 한 것 가운데 하나가 쓰레기를 늘 자기만 버린다는 거였다. 오늘은 내가 먼저 봉투를 묶어서 들고 나갔다.', place: 'door', who: 'couple', face: 'home', run: 'walk', fx: '부부+1' },
  ],
  'h-fight-car': [
    { t: '차 안에서 {짝}이랑/랑 말이 조금 세졌더니 {아이}이/가 “세워” 한다. 싸운 게 아니라고 했더니 바나나우유가 먹고 싶어서 그런 거라고 한다.', place: 'carBack', who: 'family', face: 'giggle', run: 'ride' },
    {
      t: '{아이}이/가 {시댁}에 갈 때는 버스를 타고 따로 가겠다고 한다. 차에서 우리가 또 싸울까 봐 그런다. 이번에는 안 싸운다고 해도 안 믿는다.', place: 'door', who: 'family', face: 'sulky', run: 'talk', fx: '신뢰-1',
      slip: { t: '셋이 차를 탔는데 {짝}이/가 조수석을 비워 두고 뒷자리 {아이} 옆에 앉았다. 신호에 걸릴 때마다 나는 뒤 거울로 {짝} 얼굴을 봤다.', place: 'carBack', who: 'family', face: 'quiet', run: 'ride', emote: '...', fx: '부부-1' },
    },
    { t: '이번 달 용돈 봉투는 {짝}과/와 식탁에서 같이 넣었다. 똑같이 세어 넣고 이름도 둘이 나눠 썼다. {짝}이/가 내 글씨를 보고 오랜만에 웃었다.', place: 'kitchenNight', who: 'couple', face: 'home', run: 'write', fx: '부부+1' },
  ],
  'h-silent-note': [
    { t: '{짝}이랑/랑 말은 안 하고 번갈아 얼굴만 그리던 쪽지가 아직 냉장고에 붙어 있다. 아침에 보니 넥타이가 늘었길래 저녁에 나는 구두를 그렸다.', place: 'kitchen', who: 'couple', face: 'giggle', run: 'write', fx: '부부+1' },
    { t: '세탁기를 고친 날부터 점심때면 {짝}한테서 밥 먹었냐는 카톡이 온다. 나도 먹은 걸 사진으로 찍어 보낸다. 별 얘기는 아닌데 날마다 한다.', place: 'chat', who: 'couple', face: 'home', run: 'phone' },
    { t: '{아이}이/가 ‘용돈 만 원 필요함’이라고 쓴 쪽지를 냉장고에 붙였다. 마주 앉아 밥을 먹다가 일어나서 붙인 거다. 우리한테 배운 거라 뭐라고도 못 한다.', place: 'kitchen', who: 'child', face: 'quiet', run: 'write', fx: '신뢰-1' },
  ],
  'h-silent-park': [
    { t: '요즘은 {짝}이/가 주차장에 도착하면 카톡을 보낸다. 그러면 내가 내려가서 10분쯤 같이 앉아 있다 온다. {아이}이/가 둘이 뭐 하다 오냐고 묻는다.', place: 'wayHome', who: 'couple', face: 'home', run: 'rest', light: 'night', fx: '부부+1' },
    { t: '{짝}이/가 오늘도 차가 막혔다면서 들어왔다. 아파트 앱에는 한 시간 전에 들어온 걸로 떠 있다. 아는 척을 할까 하다가 국만 데웠다.', place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'phone', emote: '...', fx: '부부-1' },
    { t: '저녁이 다 되면 내가 먼저 전화를 건다. 오늘은 {짝}이/가 두부까지 사 들고 바로 올라왔다. 밥상에서 하는 말은 아직 몇 마디 안 된다.', place: 'dinner', who: 'couple', face: 'home', run: 'eat' },
  ],
  'h-flu-back': [
    { t: '한의원에서 배운 대로 저녁마다 거실에 누워 허리를 편다. {아이}이/가 옆에서 따라 하다가 나보다 먼저 잠들었다.', place: 'living', who: 'me', face: 'sleepy', run: 'rest', light: 'night', fx: '신뢰+1' },
    {
      t: '복대를 찬 지 보름째다. 후배가 요즘 자세가 좋아졌다고 한다. 양말은 아직도 아침마다 {아이}이/가 신겨 준다.', place: 'office', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '땀',
      slip: { t: '디스크라는 말을 들은 뒤로 장바구니는 {아이}이/가 든다. 2주가 지났는데도 안 내놓는다. 무거울 텐데 물어보면 하나도 안 무겁다고 한다.', place: 'store', who: 'me', face: 'home', run: 'walk', fx: '신뢰+1' },
    },
    { t: '{아이}이/가 요즘도 가끔 밥을 안친다. 물도 이제 딱 맞게 잡는다. 설거지까지 해 달라고 했더니 그건 안 배웠다고 한다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'walk', fx: '스스로+1' },
  ],
  'h-flu-spin': [
    { t: '천장이 돌던 날부터 {짝}이/가 열한 시면 텔레비전을 끈다. 드라마가 한창인데도 끈다. 덕분에 요즘은 일곱 시간씩 잔다.', place: 'living', who: 'couple', face: 'home', run: 'rest', light: 'night' },
    {
      t: '어지러운 건 다 나았는데 출근길에 계단에서는 꼭 난간을 잡는다. 뒤에 오던 사람이 답답한지 나를 앞질러 간다.', place: 'busStop', who: 'meOnly', face: 'uneasy', run: 'walk',
      slip: { t: '응급실에 다녀온 뒤로 {아이}이/가 열한 시면 내 휴대폰을 가져간다. 나보고 일찍 자라고 한다. 내가 늘 하던 말이라 꼼짝 못 하고 누웠다.', place: 'house:9', who: 'me', face: 'home', run: 'rest', light: 'night', fx: '신뢰+1' },
    },
    { t: '시리얼이 또 떨어졌다. 내가 누워 있던 날부터 {아이}은/는 저녁에도 밥 대신 시리얼을 찾는다. 이번 주만 벌써 두 통째다.', place: 'kitchen', who: 'me', face: 'home', run: 'eat' },
  ],
  'h-yell-call': [
    { t: '지난번에 소리를 지른 고객센터에 또 전화할 일이 생겼다. {아이}이/가 물을 떠다 주고 옆에 앉길래, 이번에는 끝까지 작은 목소리로 말했다.', place: 'living', who: 'me', face: 'home', run: 'phone', fx: '신뢰+1' },
    { t: '{아이}이/가 전화로 음식을 시키다가 목소리가 커지려는데 나를 힐끔 보고 줄인다. 나도 요즘은 전화하기 전에 물부터 한 잔 마신다.', place: 'kitchen', who: 'me', face: 'uneasy', run: 'phone' },
    { t: '일찍 자 보니 좋아서 오늘도 아홉 시에 누우려는데 {짝}이/가 싱크대를 가리킨다. 설거지가 벌써 3일째 {짝} 차례였다.', place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'walk', emote: '땀' },
  ],
})
