'use strict'
// 이어지는 일 하나, 단톡방 따돌림(left). 초5부터 중1 사이, 봄이나 가을에 시작해 네댓 달을 간다. 규격은 affairs.js 맨 위에 있다.
//
// 속사정은 셋이다. 첫 이야기에서는 셋 다 “놀리는 단톡방이 생겼다”로만 보인다. 3.0 에서 겪던 집은 맨 앞의 것(nick)으로 읽는다.
//   nick    작년에 {아이}이/가 단톡방을 만든 애를 싫어하는 별명으로 불렀다. 그 애가 그 일을 마음에 두고 있었다
//   missed  {아이}이/가 토요일 약속을 깜빡하고 안 나갔다. 한 시간을 기다린 애들이 화가 나서 방을 만들었다
//   told    {아이}이/가 {친구}한테만 한 흉을 {친구}이/가 그 애한테 옮겼다. {친구}은/는 무서워서 같이 웃었다
//
// 첫 선택(신고 · 담임에게만 · 기다림)이 뒤의 길을 가른다. 길은 s.flags 로 기억한다.
//   leftWait     금요일까지 기다린다          -> 실내화가 없어진 날
//   leftTeacher  담임 선생님에게만 알렸다     -> 놀리는 단톡방은 없어지고 말 거는 사람도 없어진다
//   leftReport   학교에 신고했다              -> 조사 -> 종이에 이름을 쓰거나(leftSign) 심의까지 간다(leftCourt)
// 집집이 대여섯 번 멈춘다. 봄에 터진 집은 여름방학과 개학을 지나고, 가을에 터진 집은 겨울방학 전후로 끝난다. 끝난 뒤의 한 줄은 이 파일 맨 아래 afterBook 에 있다.
// 휴대폰이 없는 아이도 있어서 알림은 늘 내 폰에서 울린다.

// 방학인지. 개학 전날 이야기를 겪었으면 그 주부터 학교에 간다.
const leftBreak = (s) => isVacation(s) && s.seen['w-left-eve'] == null
const leftSchool = (s) => !leftBreak(s)
const leftWhy = (s) => truthOf(s, 'left')
// 일이 터진 달. 글에 적히는 학년과 때는 모두 여기서 센다.
const leftAt = (s) => s.seen['a-left-out'] ?? s.turn
const leftGrade = (s) => ['초5', '초6', '중1'][limit(Math.floor(leftAt(s) / 12) - 2, 0, 2)]
// 지금 초등학교에 다니나
const leftKid = (s) => s.turn < 48
const leftLast = (s) => leftGrade(s) === '초6'
// 아직 같은 반인가. 학년이 바뀌면 그 교실의 이야기는 더 오지 않는다. 2월에는 끝만 남긴다.
const leftSame = (s) => Math.floor(s.turn / 12) === Math.floor(leftAt(s) / 12)
const leftOpen = (s) => leftSame(s) && month(s) !== 2
const leftSchoolYear = (s) => leftSchool(s) && leftOpen(s)
const leftSummer = (s) => leftBreak(s) && month(s) !== 1
const leftWinter = (s) => leftBreak(s) && month(s) === 1
// 놀림이 시작된 달. 우리가 안 것보다 한 달 앞이다.
const leftFrom = (s) => month({ turn: leftAt(s) - 1 })
// 이사를 갔으면 그 애를 다시 만날 수 없다.
const leftSameTown = (s) => (s.flags.moved ?? 0) < leftAt(s)
// 끝난 뒤의 줄. 학교에 나가는 주인지, 못 막고 옆 동네 학교로 옮긴 집인지에 따라 다른 줄이 온다.
const leftOnDays = (s) => !isVacation(s) && !schoolOut(s)
const leftMoved = (s) => on(s, 'leftMoved')
// 졸업앨범을 찍는 초6 가을과 졸업을 앞둔 1, 2월. 졸업을 앞두고 옮기기로 한 집은 3월부터 새 학교에 간다.
const leftAlbum = (s) => leftLast(s) && leftSame(s) && month(s) > 8
const leftLeaving = (s) => leftLast(s) && leftSame(s) && month(s) < 3
const leftThere = (s) => leftMoved(s) && leftOnDays(s) && !leftLeaving(s)

affairs.left = {
  name: '단톡방 따돌림',
  who: 'child',
  open: 'a-left-out',
  // 여는 이야기는 조짐이 보이고 한 달쯤 뒤에 온다. 방학 한가운데에서 터지지 않게 달을 고른다.
  span: [['초5-4', '중1-10']],
  months: [4, 5, 6, 9, 10],
  within: 'school',
  kind: 'peer',
  shun: true,
  when: leftOnDays,
  truths: { nick: 2, missed: 3, told: 2 },
  heat: 63,
  creep: 2.4,
  push: { 친구: -70, 스트레스: 30, 열정: -34 },
  help: { role: ['near'], dir: ['like', 'easy'] },
  aid: '‘아이 옆에 있어 준다’나 ‘좋아하는 걸 밀어준다’, ‘쉬엄쉬엄 간다’를 고르면 잦아들어요.',
  why: '단톡방 따돌림이 교실로 번져서 {아이}은/는 매주 친구가 줄고 의욕이 떨어진다. 옆에 있어 주거나, 좋아하는 걸 밀어주거나, 쉬엄쉬엄 가면 잦아든다.',
  hint: '{아이}이/가 요즘 혼자 집에 온다',
  signs: [
    { t: '{아이}이/가 {친구}이랑/랑 문자를 하다가 내가 지나가니까 얼른 화면을 껐다. 뭐냐고 물었더니 “숙제” 하고 만다.', place: 'living', who: 'child', face: 'uneasy', run: 'phone' },
    { t: '토요일마다 나가 놀던 {아이}이/가 요즘은 집에만 있다. 애들은 뭐 하냐고 물으니 다들 바쁘다고 한다.', place: 'roomDay', who: 'child', face: 'quiet', run: 'rest' },
    { t: '{아이}이/가 제일 좋아하던 노란 티셔츠를 서랍 맨 밑에 넣어 놨다. 왜 안 입냐고 했더니 눈에 띄어서 싫다고 한다.', place: 'room', who: 'me', face: 'uneasy', run: 'talk' },
    { t: '애들 셋이랑 떠들면서 오던 길을 {아이}이/가 이번 주는 내내 혼자 왔다. 오늘은 가방도 안 벗고 방으로 들어갔다.', place: 'door', who: 'child', face: 'quiet', run: 'walk', first: true, if: leftOnDays },
  ],
  ask: {
    open: '“애들이 나만 빼고 웃는 것 같아. 그냥 느낌이야.” 누구누구가 그러냐고 물었더니 {아이}은/는 별거 아니라며 물을 마시러 갔다. 저녁 내내 그 말이 신경 쓰였다.',
    shut: '“아무 일도 없다니까.” {아이}이/가 방문을 닫았다. 문밖에서 저녁에 뭐 먹고 싶냐고만 물었더니 아무거나라고 한다.',
  },
  say: {
    hot: ['“나 배 아파.”', '“학교 얘기 안 할래.”', '“반이 바뀌었으면 좋겠어.”'],
    mid: ['“아무 일도 없었어.”', '“그냥 집에 있을래.”', '“혼자가 편해. 진짜야.”'],
    ease: ['“오늘은 그냥 괜찮았어.”', '“내일 뭐 입지?”', '“친구 한 명은 있어. 그럼 됐어.”'],
  },
  letter: {
    good: (s) => leftGrade(s) + ' 때 단톡방 일 있었을 때, {나}이/가 누구랑 먹었냐고 안 묻고 급식에 뭐 나왔냐고만 물어봐 준 거, 나 다 알고 있었어.',
    bad: (s) => leftGrade(s) + ' 때 단톡방 일은 지금 생각해도 싫어. 그래도 제일 먼저 {나}한테 말한 건 잘한 것 같아. 그날 밤에 불 끄고 말한 거, 기억나?',
  },
  // 엔진은 beats 를 위에서부터 보고, 조건이 안 맞는 줄은 그 주에 바로 건너뛴다. after 는 앞 이야기를 고른 뒤로 몇 주인지다.
  // 방학에만 맞는 이야기(a-left-summer)는 방학이 낀 집에만 온다. 가을에 터진 집은 그 자리를 학교 이야기로 지난다.
  // 3.0 에서 겪던 집은 몇 번째까지 봤는지(step)만 들고 온다. 줄의 차례를 크게 바꾸지 않고, 본 이야기는 엔진이 다시 부르지 않는다.
  beats: [
    // 두세 주 뒤. 첫 선택마다 다르다. 7월에 터진 집은 방학 이야기가 먼저 오고 나머지는 개학하면 온다.
    { id: 'a-left-summer', after: 2, if: (s) => leftBreak(s) && !on(s, 'leftReport') },
    { id: 'a-left-wait', after: 2, if: (s) => leftSchoolYear(s) && on(s, 'leftWait') },
    { id: 'a-left-teacher', after: 2, if: (s) => leftSchoolYear(s) && on(s, 'leftTeacher') && s.seen['a-left-wait'] == null },
    { id: 'w-left-ask', after: 2, if: (s) => on(s, 'leftReport') && s.seen['a-left-wait'] == null && s.seen['a-left-teacher'] == null },
    // 그 한 달 뒤. 신고한 집은 조사가 끝나고, 안 한 집은 방학을 맞거나 생일 초대에서 빠진다.
    { id: 'a-left-sign', after: 4, if: (s) => leftOpen(s) && on(s, 'leftReport') },
    { id: 'a-left-summer', after: 4, if: (s) => leftBreak(s) && !on(s, 'leftReport') },
    { id: 'w-left-party', after: 4, if: (s) => leftSchoolYear(s) && !on(s, 'leftReport') },
    // 또 한 달 뒤
    { id: 'a-left-report', after: 4, if: (s) => leftOpen(s) && on(s, 'leftSign') },
    { id: 'w-left-panel', after: 4, if: (s) => leftOpen(s) && on(s, 'leftCourt') },
    { id: 'a-left-sign', after: 4, if: (s) => leftOpen(s) && on(s, 'leftReport') && s.seen['a-left-sign'] == null },
    { id: 'a-left-summer', after: 4, if: (s) => leftBreak(s) && !on(s, 'leftReport') },
    // 개학 전날 밤. 그 주를 놓쳤거나 방학이 아니면 월요일 아침이 온다.
    { id: 'w-left-eve', after: 2, if: (s) => (month(s) === 8 && s.week === 2) || (month(s) === 1 && s.week === 3) },
    { id: 'w-left-morning', after: 3, if: (s) => leftSchoolYear(s) && s.seen['w-left-eve'] == null },
    // 아직 안 끝난 집. 심의나 사과 편지가 남았으면 그것부터 온다.
    { id: 'w-left-panel', after: 4, if: (s) => leftOpen(s) && on(s, 'leftCourt') && s.seen['w-left-panel'] == null },
    { id: 'a-left-report', after: 4, if: (s) => leftOpen(s) && on(s, 'leftSign') && s.seen['a-left-report'] == null },
    { id: 'w-left-again', after: 5, if: (s, a) => leftSchoolYear(s) && a.heat >= 34 && (on(s, 'leftSign') || on(s, 'leftCourt')) },
    { id: 'w-left-morning', after: 5, if: (s, a) => leftSchoolYear(s) && a.heat >= 58 },
    { id: 'w-left-group', after: 5, if: (s) => leftSchoolYear(s) },
  ],
  good: 'w-left-good',
  bad: 'w-left-bad',
  min: 13,
  max: 20,
  later: { good: ['w-left-hall', 7], bad: ['w-left-class', 7] },
  away: 'w-left-away',
  // 반 애들과 어울려 놀거나, 선생님이 교실 얘기를 즐겁게 하시거나, 생일 초대장이 오는 이야기는 이 일이 끝난 뒤에 온다.
  clash: [
    'f-leftover', 'h-buddy', 'h-lie', 'a-velcro', 'a-group', 'a-rehearsal', 'a-snack-tab', 'a-tablet', 'a-no-trip', 'a-four-beds',
    'a-swim', 'a-birthday', 'a-green', 'a-counsel', 'a-red', 'a-open-again', 'a-vacation-end', 'a-teacher-call',
    'b-dinner', 'b-fight', 'b-shorts', 'b-gift', 'b-walk', 'b-homework', 'b-tutu',
  ],
  // 단톡방에서 {아이}만 빠진 일을 웃고 넘기는 이야기는 이 일을 겪은 집에 안 맞는다.
  skips: ['a-red'],
  // 여럿이 어울려 놀거나 단톡방, 별명으로 웃는 줄과, 이 일의 줄과 같은 얘기인 체육 시간 줄
  mute: /친구들|반 애들|애들이랑|친구 다섯|다섯 명이 같이|단톡방|별명|짝이 없어서/,
  scar: ['따돌림이 남긴 상처', '{아이}이/가 아직 친구한테 먼저 말을 못 걸어요. ‘아이 옆에 있어 준다’나 ‘좋아하는 걸 밀어준다’를 고르면 나아져요.'],
  wake: {
    good: [
      { t: '새벽에 {아이}이/가 자다가 울먹이길래 깨워서 물을 먹이고 다시 재웠다. 다 지나간 줄 알았는데 아직 마음에 남았나 싶어 짠했다.', place: 'room', who: 'child', face: 'sleepy', run: 'sleep', light: 'night' },
      { t: '학교 앞에 마중을 나갔더니 {아이}이/가 {친구}이랑/랑 처음 보는 애 사이에 끼어서 나왔다. 셋이 웃으면서 걸어오는 걸 보니 마음이 놓였다.', place: 'gate', who: 'child', face: 'shy', run: 'walk', if: leftOnDays },
      { t: '전학 온 애가 급식을 혼자 먹길래 {아이}이/가 {친구}이랑/랑 그 앞에 가서 앉았다고 한다. 혼자 먹는 게 어떤지 아니까 그랬을 거다.', place: 'cafeteria', who: 'friend', face: 'home', run: 'talk', if: leftOnDays },
      { t: '{친구}이/가 우리 집에서 자고 갔다. 밤에 둘이 전에 있었던 단톡방 얘기를 하는 것 같길래 못 들은 척하고 방에 들어갔다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
    ],
    // 전학을 보낸 집과 끝까지 다니는 집의 줄이 번갈아 적혀 있다. 저마다 제 줄만 차례대로 본다.
    bad: [
      { t: '새 학교에 간 뒤로 {아이}은/는 집에 오면 급식을 누구랑 먹었는지부터 말한다. {친구}이랑/랑 먹었다는 날은 나도 저녁이 잘 넘어간다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'talk', if: leftThere },
      { t: '{아이}은/는 요즘도 이 반에 다닐 날이 며칠 남았는지 책상 달력에 적어 놓고 하루에 하나씩 줄인다. 얼른 끝났으면 하는 마음은 나도 같다.', place: 'desk', who: 'child', face: 'quiet', run: 'write', if: (s) => !leftMoved(s) && leftOnDays(s) && leftSame(s) },
      { t: '새 학년이 됐는데도 {아이}은/는 교실에 제일 먼저 가서 앉아 있는다. 애들이 다 모인 교실에 들어가는 게 아직 싫다고 한다.', place: 'classroom', who: 'child', face: 'quiet', run: 'rest', if: (s) => !leftMoved(s) && leftOnDays(s) && !leftSame(s) },
      { t: '새 반 애들이 {아이}을/를 단톡방에 불러 줬다. {아이}은/는 혹시 제 얘기가 나올까 봐 올라오는 글을 하나도 안 빼고 다 읽었다.', place: 'living', who: 'me', face: 'uneasy', run: 'phone', if: leftThere },
      { t: '급식에 닭튀김이 나왔는데 애들이 쳐다봐서 못 먹었다며 {아이}이/가 휴지에 싸 왔다. 데워 주면서 속이 많이 상했다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', if: (s) => !leftMoved(s) && leftOnDays(s) },
      { t: '{옛친구}한테서 왜 말도 없이 갔냐고 문자가 왔다. {아이}은/는 뭐라고 쓸지 몰라서 썼다 지웠다 하더니 ‘미안. 말하기가 좀 그랬어’라고 보냈다.', place: 'chat', who: 'child', face: 'uneasy', run: 'phone', if: leftMoved },
      { t: '{아이}이/가 떡볶이를 사러 갔다가 그 앞에 단톡방 애들이 서 있어서 그냥 왔다고 했다. 내가 가서 사 왔다. 언제까지 피해 다녀야 하나 싶다.', place: 'door', who: 'me', face: 'quiet', run: 'walk', if: (s) => !leftMoved(s) },
      { t: '방학을 하니 {아이}이/가 늦잠도 자고 만화를 보며 웃기도 한다. 그래도 개학 얘기만 나오면 입을 다문다.', place: 'living', who: 'child', face: 'uneasy', run: 'rest', if: (s) => !leftOnDays(s) },
      { t: '앨범 사진을 다 찍은 뒤에 전학을 와서 {아이} 사진은 졸업앨범 맨 뒷장에 따로 붙는다고 한다. {아이}은/는 괜찮다는데 나는 서운했다.', place: 'paper', who: 'child', face: 'quiet', run: 'rest', if: (s) => leftMoved(s) && leftLast(s) && leftSame(s) && month(s) > 8 },
      { t: '티셔츠를 사러 갔는데 {아이}이/가 회색만 골랐다. 노란색이 예쁘지 않냐고 했더니 고개를 저었다. “애들 눈에 띄잖아.”', place: 'store', who: 'me', face: 'quiet', run: 'walk', if: (s) => !leftMoved(s) },
    ],
    moved: [
      { t: '{아이}이/가 새 학교에 물건을 하나도 안 두고 날마다 다 들고 온다. 또 없어질까 봐 그런다고 해서 그냥 큰 가방을 사 줬다.', place: 'door', who: 'child', face: 'uneasy', run: 'walk', if: leftOnDays },
      { t: '마트에서 누가 {아이} 이름을 부르자 {아이}이/가 얼른 내 뒤로 숨었다. 이웃집 꼬마였는데 예전 학교 애들인 줄 알았다고 한다.', place: 'store', who: 'me', face: 'uneasy', run: 'walk' },
    ],
  },
  season: {
    hot: [
      '{아이}이/가 저녁마다 내일 급식이 뭔지 찾아본다. 먹고 싶은 게 있나 했더니, 혼자 앉아 먹으니까 빨리 먹을 수 있는 반찬인지 보는 거였다.',
      '아침마다 {아이}이/가 현관에서 배가 아프다고 한다. 단톡방에서 시작한 따돌림이 교실에서도 그대로라, 보내면서도 이게 맞나 싶다.',
    ],
    mid: [
      '“오늘은 아무도 안 놀렸어.” {아이}이/가 집에 오자마자 말했다. 다행이라고 했더니 말을 걸어 준 애도 없었다고 한다. 그 말을 듣고 나니 좋아할 수가 없었다.',
      '{아이}이/가 요즘 학교가 끝나면 집까지 뛰어온다. 놀리던 애들이랑 마주칠까 봐 그런다고 한다. 숨이 차서 들어오는 걸 보면 나도 속이 탄다.',
    ],
    ease: [
      '{아이}이/가 저녁을 먹으면서 자꾸 {친구} 얘기를 한다. 단톡방 일이 있고는 학교 얘기를 아예 안 하던 애라서 듣고만 있어도 기분이 좋다.',
      '{아이}이/가 내일 입을 옷으로 노란 티셔츠를 꺼내 놨다. 따돌림이 심할 때는 눈에 띄기 싫다고 회색만 입던 애다. 그 옷을 보니 나도 좀 살 것 같다.',
    ],
  },
  photo: ['“여기서는 나 아는 애가 한 명도 없어서 좋았어.”', '“개학 며칠 남았어? …아니, 그냥 물어본 거야.”'],
  stage: (s) =>
    (year(s) < 3 ? '학예회 신청서를 내일까지 내야 한다고 한다.' : year(s) < 4 ? '마지막 운동회라 6학년은 다 하나씩 맡아야 한다.' : '발표회 신청서가 왔는데 하나는 꼭 해야 한다고 적혀 있다.') +
    ' {아이}이/가 종이를 내 쪽으로 밀었다. “{나}이/가 골라 줘. 애들이랑 줄 맞춰서 하는 거 말고.”',
  lines: [
    // 제일 힘들 때
    { when: 'hot', if: leftSchool, place: 'gym', face: 'quiet', run: 'rest', emote: '...',
      t: '피구 편을 나누는데 {아이}만 끝까지 남아서 선생님이 사람이 모자란 편에 넣어 주셨다고 한다. 듣는데 화가 나고 속이 상했다.' },
    { when: 'hot', if: leftSchool, place: 'cafeteria', face: 'quiet', run: 'walk',
      t: '담임 선생님이 {아이}이/가 요즘 급식을 안 받는다고 하셨다. 나한테는 어제도 맛있었다고 해서 전혀 몰랐다.' },
    { when: 'hot', if: leftSchool, place: 'door', face: 'uneasy', run: 'walk', light: 'dusk',
      t: '{아이}이/가 여섯 시에 일어나 학교에 간다. 애들이 오기 전에 교실에 들어가 있으려는 거다.' },
    { when: 'hot', if: (s) => leftSchool(s) && leftKid(s), place: 'street', face: 'uneasy', run: 'walk',
      t: '{아이}이/가 요즘 이십 분씩 늦게 집에 온다. 교문 앞 문방구에 애들이 모여 있어서 뒷길로 돌아온다는데 그 길도 걱정이다.' },
    { when: 'hot', place: 'dinner', who: 'me', face: 'startled', run: 'rest', emote: '!', light: 'night',
      t: '단톡방 캡처가 내 폰으로 온 뒤로 {아이}은/는 내 폰만 울려도 놀란다. 저녁에도 택배 문자가 왔을 뿐인데 밥을 더 못 먹었다.' },
    { when: 'hot', if: leftSchool, place: 'classroom', face: 'quiet', run: 'rest',
      t: '{아이} 가방에 물티슈가 들어 있길래 물었더니 누가 의자에 우유를 부어 놔서 닦고 앉았다고 한다. 너무 화가 나서 손이 떨렸다.' },
    { when: 'hot', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night',
      t: '자는 줄 알았던 {아이} 방에서 우는 소리가 났다. 들어가면 안 운 척할 것 같아서 문 앞에 앉아 있었다.' },
    { when: 'hot', place: 'desk', who: 'meOnly', face: 'uneasy', run: 'rest',
      t: '{아이}이/가 공책 뒷장에 반 애들 이름을 쭉 적고, 자기랑 말 안 하는 애한테 가위표를 쳐 놨다. 거의 다 가위표라 가슴이 철렁했다.' },
    { when: 'hot', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'phone', light: 'night',
      t: '밤에 잠이 안 와서 단톡방 캡처를 또 꺼내 봤다. 볼 때마다 화가 나는데도 자꾸 보게 된다.' },
    { when: 'hot', place: 'outside:1', who: 'me', face: 'uneasy', run: 'walk',
      t: '마트에서 같은 반 애 둘을 보더니 {아이}이/가 그냥 가자고 했다. 과자를 사 주기로 했었는데 빈손으로 나와서 다른 동네 편의점까지 갔다.' },
    { when: 'hot', if: (s) => leftSchool(s) && month(s) > 2 && month(s) < 12, place: 'umbrella', face: 'quiet', run: 'walk', light: 'rain',
      t: '학교 우산꽂이에 둔 {아이} 우산이 또 없어졌다. 이제는 젖은 우산을 교실까지 들고 들어가서 책상에 걸어 둔다.' },
    { when: 'hot', if: leftSchool, place: 'paper', who: 'meOnly', face: 'uneasy', run: 'rest',
      t: '가방을 빨려고 뒤집었더니 누가 ‘냄새 나’라고 써서 넣은 쪽지가 나왔다. 이런 걸 받고도 말을 안 했다는 게 더 속상했다.' },
    { when: 'hot', if: leftSchool, place: 'nurse', face: 'quiet', run: 'rest',
      t: '{아이}이/가 머리가 아프다고 또 조퇴했다. 데리고 나오는데 교문을 지나자마자 이제 안 아프다고 했다. 뭐라고 하지 않고 집에 와서 재웠다.' },
    { when: 'hot', place: 'living', who: 'partner', face: 'quiet', run: 'talk',
      t: '{짝}이/가 {아이}한테 힘내라고 했더니 {아이}이/가 “힘은 내고 있는데” 했다. {짝}은/는 괜한 말을 했다며 밤에 잠을 설쳤다.' },
    { when: 'hot', place: 'living', face: 'uneasy', run: 'phone',
      t: '할머니가 전화로 {아이}한테 친구들이랑 잘 지내냐고 물으셨다. {아이}은/는 “네” 하고 전화기를 얼른 나한테 넘겼다.' },
    { when: 'hot', if: (s) => leftSchool(s) && !leftKid(s), place: 'gym', face: 'quiet', run: 'rest', emote: '...',
      t: '체육 시간에 둘씩 짝을 지으라고 하면 {아이}은/는 늘 선생님이랑 한다고 한다. 웃으면서 말하는데 나는 웃음이 안 나왔다.' },
    { when: 'hot', if: leftBreak, place: 'roomDay', who: 'me', face: 'quiet', run: 'rest', light: 'day',
      t: '방학인데 {아이}이/가 종일 잠옷 바람이다. 잠깐 나갔다 오자고 해도 밖에서 반 애들을 만날까 봐 싫다고 한다.' },
    { when: 'hot', if: leftSummer, place: 'living', face: 'quiet', run: 'walk', light: 'day',
      t: '놀이터에서 애들 노는 소리가 나니까 {아이}이/가 더운데도 창문을 닫았다. 단톡방 애들 목소리가 섞여 있어서다.' },
    { when: 'hot', if: leftBreak, place: 'room', face: 'quiet', run: 'write',
      t: '개학이 다가오니 {아이}이/가 또 밤에 잠을 잘 못 잔다. 달력을 보면서 며칠 남았냐고 자꾸 묻는다.' },
    { when: 'hot', if: leftSummer, place: 'roomDay', face: 'sulky', run: 'rest',
      t: '방학인데 {아이}이/가 수영장에 안 가겠다고 했다. 작년에 같이 가던 애들이 다 그 단톡방에 있던 애들이다.' },

    // 아직 안 끝난 동안
    { when: 'mid', if: leftSchool, place: 'door', who: 'me', face: 'home', run: 'talk',
      t: '급식을 혼자 먹는 걸 아니까 {아이}한테 누구랑 먹었냐고는 안 묻는다. 뭐 나왔냐고만 물으면 {아이}도 국까지 다 말해 준다.' },
    { when: 'mid', if: leftSchool, place: 'library', face: 'quiet', run: 'rest',
      t: '{아이}은/는 점심시간마다 도서실에 간다고 한다. 책을 많이 읽는 건 좋은데 놀 애가 없어서 가는 거라 마음이 쓰인다.' },
    { when: 'mid', if: leftSchool, place: 'hallway', who: 'friend', face: 'shy', run: 'walk',
      t: '복도에서 {친구}이/가 {아이}한테 남들 모르게 손을 흔들어 줬다고 한다. 눈치가 보여서 그랬겠지 싶으면서도 고마웠다.' },
    { when: 'mid', if: (s) => leftSchool(s) && [5, 6, 9, 10, 11].includes(month(s)), place: 'tripBus', face: 'quiet', run: 'ride',
      t: '체험학습 사진을 보니 {아이}이/가 버스 맨 앞에 선생님이랑 앉아 있었다. 멀미가 나서 그랬다는데 원래 멀미를 안 하는 애다.' },
    { when: 'mid', place: 'paper', face: 'focus', run: 'write',
      t: '{아이}이/가 쉬는 시간에 그렸다는 그림을 잔뜩 들고 왔다. 잘 그렸는데, 혼자 앉아서 이걸 다 그렸을 걸 생각하니 마음이 안 좋다.' },
    { when: 'mid', place: 'shadows', who: 'me', face: 'uneasy', run: 'walk', light: 'night',
      t: '저녁에 {아이}이랑/랑 걷다가 같은 반 애와 마주쳤다. {아이}이/가 모자를 눌러쓰긴 했어도 피하지는 않았다. 많이 애썼을 거다.' },
    { when: 'mid', if: leftSchool, place: 'desk', face: 'quiet', run: 'rest',
      t: '{아이} 필통에 뾰족하게 깎은 연필이 잔뜩 들어 있다. 쉬는 시간에 할 게 없어서 깎은 거란다. 내일은 책이라도 한 권 넣어 줘야겠다.' },
    { when: 'mid', if: (s) => leftSchool(s) && !leftKid(s), place: 'hallway', face: 'quiet', run: 'walk',
      t: '과목마다 교실을 옮길 때 {아이}은/는 종이 치자마자 맨 먼저 나간다고 한다. 애들이 몰려가는 복도를 혼자 걷기 싫어서란다.' },
    { when: 'mid', if: (s) => leftSchool(s) && leftKid(s), place: 'desk', face: 'focus', run: 'write',
      t: '{아이} 알림장이 한 쪽 가득이다. 숙제를 놓치면 물어볼 애가 없어서 선생님 말씀을 다 받아 적어 온다.' },
    { when: 'mid', place: 'playground', who: 'partner', face: 'home', run: 'cheer',
      t: '{아이}이/가 쉬는 날 같이 놀 애가 없다고 하니까 {짝}이/가 배드민턴 채를 사 왔다. 둘이 나가서 땀을 뻘뻘 흘리고 왔다.' },
    { when: 'mid', place: 'street', who: 'moms', face: 'quiet', run: 'talk',
      t: '{이웃} 엄마가 애들 일에 부모가 나서면 더 커진다고 했다. 남의 일이라고 쉽게 말하는 것 같아 먼저 간다고 하고 와 버렸다.' },
    { when: 'mid', if: (s) => leftSchool(s) && on(s, 'leftReport') && !on(s, 'leftSign') && !on(s, 'leftCourt') && s.turn > leftAt(s), place: 'office', who: 'meOnly', face: 'uneasy', run: 'phone',
      t: '학교에서 {아이}이/가 조사 때 한 말을 한 번 더 확인하자고 전화가 왔다. 같은 얘기를 자꾸 시키는 것 같아 애한테 미안했다.' },
    { when: 'mid', if: leftSchool, place: 'classroom', face: 'quiet', run: 'rest',
      t: '모둠 발표에서 {아이}은/는 화면 넘기는 일을 맡았다. 애들 앞에서 말을 안 해도 되니 편하다는데 나는 그 말이 더 마음에 걸린다.' },
    { when: 'mid', if: leftSchool, place: 'door', who: 'me', face: 'uneasy', run: 'rest',
      t: '학교 갈 시간인데 {아이}이/가 현관에 앉아서 오 분만 있다가 가겠다고 했다. 재촉하지 않고 옆에 같이 앉아 있었다.' },
    { when: 'mid', if: (s) => leftSchool(s) && month(s) > 2 && month(s) < 12, place: 'kitchen', face: 'quiet', run: 'walk',
      t: '{아이}이/가 ‘친구 사랑 주간’ 안내문을 들고 왔다. 사인을 해 주면서도 이런 걸로 뭐가 달라지나 싶었다.' },
    { when: 'mid', if: (s) => [9, 10].includes(month(s)) && leftKid(s), place: 'field', face: 'quiet', run: 'walk',
      t: '작년에 이어달리기를 뛰었던 {아이}이/가 올해는 명단에 없었다. 줄넘기가 더 좋아서라는데 진짜인지 모르겠다.' },
    { when: 'mid', place: 'playground', face: 'home', run: 'talk',
      t: '{아이}이/가 날마다 놀이터 뒤에 사는 고양이한테 참치를 갖다준다. 고양이한테는 말도 많이 하고 잘 웃는다.' },
    { when: 'mid', if: (s) => leftSchool(s) && month(s) > 2 && month(s) < 12, place: 'umbrella', face: 'shy', run: 'walk', light: 'rain',
      t: '{아이}이/가 옆 반 애 우산을 같이 쓰고 왔다. 오는 동안 한마디도 안 했다면서 내일도 비가 오냐고 물었다.' },
    { when: 'mid', if: (s) => leftSummer(s) && leftKid(s), place: 'grandma', face: 'home', run: 'write',
      t: '방학 숙제에 ‘친구와 한 일’을 쓰는 칸이 있는데 {아이}은/는 할머니랑 옥수수 딴 얘기를 썼다. 그것도 괜찮다고 해 줬다.' },
    { when: 'mid', if: leftBreak, place: 'roomDay', face: 'sleepy', run: 'sleep', light: 'day',
      t: '방학을 하니 {아이}이/가 아홉 시까지 잔다. 학교에 다닐 때는 다섯 시만 되면 깨어 있었다.' },
    { when: 'mid', if: leftBreak, place: 'store', face: 'uneasy', run: 'walk',
      t: '편의점 앞에 {아이}을/를 놀리던 애가 앉아 있었다. {아이}이/가 그냥 지나가길래 나도 모른 척했지만 속으로는 한마디 하고 싶었다.' },
    { when: 'mid', if: leftWinter, place: 'playground', who: 'friend', face: 'shy', run: 'walk', light: 'snow',
      t: '눈이 오자 {친구}이/가 집 앞에서 {아이}을/를 불러냈다. 반 애들이 안 오는 아파트 뒤쪽에서만 놀았다지만, 그래도 볼이 빨개져서 들어왔다.' },
    { when: 'mid', if: leftSummer, place: 'riverBike', who: 'friend', face: 'shy', run: 'ride',
      t: '{친구}이/가 자전거를 타자고 전화했다. 반 애들이 안 다니는 먼 길로 가자는 게 좀 걸렸지만, 그래도 {아이}이/가 좋아하며 나갔다.' },
    { when: 'mid', if: leftBreak, place: 'library', who: 'me', face: 'quiet', run: 'rest',
      t: '도서관에 갔는데 {아이}이/가 문이 열릴 때마다 누가 들어오는지 쳐다봤다. 반 애들을 만날까 봐 책이 눈에 안 들어오나 보다.' },

    // 잦아들 때
    { when: 'ease', if: leftSchool, place: 'fridge', face: 'home', run: 'walk',
      t: '{친구}이/가 급식에 나온 요구르트를 {아이}한테 줬다고 한다. 아까워서 못 먹겠다며 며칠째 냉장고에 넣어 뒀다.' },
    { when: 'ease', if: leftSchool, place: 'door', face: 'home', run: 'walk', light: 'day',
      t: '{아이}이/가 이제 애들이랑 같은 시간에 학교에 간다. 아침마다 실랑이를 안 하니 나도 살 것 같다.' },
    { when: 'ease', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', light: 'night',
      t: '저녁을 먹는데 내 폰이 울려도 {아이}이/가 별로 신경을 안 썼다. 얼마 전까지는 알림 소리만 나도 놀라던 애다.' },
    { when: 'ease', place: 'kitchen', who: 'friend', face: 'home', run: 'talk',
      t: '{친구}이/가 저녁을 먹고 갔다. 단톡방 얘기는 안 하고 둘이 장난만 치는데, 이런 소리를 얼마 만에 듣는지 모르겠다.' },
    { when: 'ease', if: leftSchool, place: 'classroom', face: 'home', run: 'talk',
      t: '“오늘 누가 나한테 수학 숙제 몇 쪽이냐고 물어봤어.” {아이}은/는 저녁을 먹는 동안 그 얘기를 하고 또 했다.' },
    { when: 'ease', place: 'room', who: 'me', face: 'uneasy', run: 'rest', light: 'night',
      t: '“나 빼고 단톡방 또 만들었을까?” 자려다가 {아이}이/가 물었다. 그래도 밤마다 묻던 때보다는 많이 줄었다.' },
    { when: 'ease', if: leftSchool, place: 'desk', face: 'focus', run: 'write',
      t: '뒷자리 애가 {아이}한테 고양이 그림을 한 장 달라고 했단다. 저녁 내내 그리고 있는 걸 보니 정말 오랜만에 신이 났다.' },
    { when: 'ease', if: leftWinter, place: 'snack', who: 'friend', face: 'home', run: 'talk',
      t: '{아이}이/가 {친구}이랑/랑 붕어빵을 사 먹고 들어왔다. 외투를 벗으면서 “개학해도 이러면 좋겠다” 한다.' },
    { when: 'ease', if: leftSummer, place: 'river', who: 'friend', face: 'cheer', run: 'cheer', light: 'day',
      t: '{아이}이/가 {친구}이랑/랑 물놀이를 하고 왔다. 머리를 말려 주는데 “학교에서도 이러면 좋겠다” 한다.' },
    { when: 'ease', if: leftSchool, place: 'gym', face: 'home', run: 'cheer',
      t: '“나 오늘 피구에서 두 번째로 뽑혔어.” 편을 나누면 늘 맨 끝까지 남던 {아이}이/가 집에 오자마자 자랑했다.' },
    { when: 'ease', place: 'living', who: 'couple', face: 'home', run: 'rest',
      t: '{아이}이/가 방에서 만화책을 보며 깔깔 웃었다. {짝}이랑/랑 거실에서 그 소리를 듣고 이제 한시름 놨다고 했다.' },
    { when: 'ease', if: leftSchool, place: 'hallway', face: 'uneasy', run: 'walk',
      t: '단톡방을 만든 애가 복도에서 먼저 비켜섰다고 한다. {아이}은/는 별일 아닌 것처럼 말했는데 나는 속으로 만세를 불렀다.' },
    { when: 'ease', if: (s) => leftKid(s) && s.seen['a-left-wait'] != null, place: 'room', face: 'focus', run: 'write',
      t: '{아이}이/가 작아진 실내화를 새로 사 와서 이름을 썼다. 저번 것은 안 보이게 안쪽에 작게 썼는데 이번에는 뒤꿈치에 큼직하게 썼다.' },
  ],
}

affairStories.push(
  // ── 여는 이야기 ──
  {
    id: 'a-left-out',
    chain: true,
    week: 2,
    topic: '친구',
    place: 'room',
    who: 'me',
    face: 'quiet',
    tone: 'listen',
    alarm: 'knock',
    big: true,
    title: '{아이}을/를 놀리는 단톡방',
    text: '“애들이 나 놀리는 단톡방을 따로 만들었대.” 불을 끄고 나오려는데 {아이}이/가 말했다. {친구}이/가 내 폰으로 보낸 캡처를 열어 보니 {아이} 말투를 흉내 낸 글이 스무 줄 넘게 있어서 손이 떨렸다. {아이}은/는 더 심해질까 봐 그런다며 선생님한테 말하지 말라고 한다.',
    pick: [
      {
        say: '{아이}한테 먼저 말하고 학교에 신고한다',
        mark: '나서기',
        fx: '신뢰+4 스트레스+6 체력-5 짜증+3',
        heat: -2,
        flag: 'leftReport',
        then: '더 심해지면 그것도 신고하겠다고 하니 {아이}이/가 고개를 끄덕였다. 학교폭력 신고 전화 117에 물어본 대로 학교에 캡처를 드렸고, 조사는 두 주 뒤에 한다. 밤에 {아이}이/가 자기가 뭘 잘못한 거냐고 물어서, 절대 아니라고 몇 번이나 말해 줬다.',
      },
      {
        say: '담임 선생님에게만 먼저 알린다',
        mark: '맡기기', plain: true,
        fx: '스트레스-2 신뢰-6 짜증-3 체력-3',
        heat: -4,
        flag: 'leftTeacher',
        then: '“말하지 말랬잖아.” 선생님께 알리겠다고 하자 {아이}이/가 벽 쪽으로 돌아누웠다. 그래도 전화해서 누가 말했는지는 모르게 해 달라고 부탁드렸다. 선생님은 내일 아침에 {아이}부터 따로 만나겠다고 하셨다.',
      },
      {
        say: '“금요일까지만 선생님께 말 안 할게”',
        mark: '기다리기',
        fx: '신뢰+4 스트레스+4 짜증+5',
        heat: 9,
        flag: 'leftWait',
        clue: {
          nick: '{아이}이/가 작년에 그 방을 만든 애를 별명으로 부른 적이 있다.',
          missed: '{아이}이/가 토요일 약속에 안 나간 뒤로 애들이 달라졌다.',
          told: '{친구}한테만 한 말을 그 단톡방 애들이 다 알고 있다.',
        },
        then: (s) =>
          '대신 매일 밤 나한테는 다 말해 주기로 하고, 캡처는 새로 올 때마다 모아 뒀다. 이틀째 밤에 {아이}이/가 ' +
          {
            nick: '작년에 그 방을 만든 애를 별명으로 부른 적이 있다고 했다. 그래서 그러는 것 같다는데, 그렇다고 이래도 되나.',
            missed: '지난번 토요일 약속에 깜빡하고 안 나간 뒤로 애들이 달라졌다고 했다. 겨우 그 일로 이러나 싶어서 화가 났다.',
            told: '{친구}한테만 한 말을 그 방 애들이 다 알고 있다고 했다. 무슨 말이었는지는 안 가르쳐 줬다.',
          }[leftWhy(s)] +
          ' 회사에서도 종일 그 생각만 했다.',
        mini: 'talk',
      },
    ],
  },

  // ── 두세 주 뒤 · 첫 선택마다 다른 이야기 ──
  {
    id: 'a-left-wait',
    chain: true,
    topic: '친구',
    place: 'room',
    who: 'me',
    face: 'quiet',
    tone: 'listen',
    alarm: 'knock',
    title: '{아이} 물건이 없어진 날',
    // 방학 바로 앞에 터진 집은 개학한 뒤에 온다. 중학교에서는 실내화 대신 체육복이 없어진다.
    text: (s) =>
      '선생님께는 금요일까지만 말 안 하기로 했는데, ' +
      (s.seen['a-left-summer'] != null || s.turn - leftAt(s) > 1 ? '{아이}이/가 조금만 더, 조금만 더 하다가 방학까지 지나갔다. ' : '{아이}이/가 하루만 더, 하루만 더 하다가 두 주가 갔다. ') +
      (leftKid(s) ? '오늘은 실내화가 없어져서 종일 양말만 신고 지냈다고 한다. ' : '오늘은 체육복이 없어져서 체육 시간에 혼자 교복을 입고 서 있었다고 한다. ') +
      '놀리는 단톡방 캡처는 벌써 마흔 장이다. 저녁에 {아이}이/가 먼저 이제 선생님한테 말해도 된다고 했다.',
    pick: [
      {
        say: '날이 밝자마자 학교에 가서 신고한다',
        mark: '나서기',
        fx: '신뢰+5 스트레스+4 체력-6 친구-3',
        heat: -8,
        flag: 'leftReport',
        place: 'counsel',
        who: 'teacherMe',
        then: (s) =>
          '캡처에 날짜를 적어 담임 선생님께 드렸더니 미안하다고 하셨고, 신고는 그날 들어갔다. ' +
          (leftKid(s) ? '실내화는 청소함 뒤에서 나왔는데 {아이}이/가 안 신겠다고 해서 새로 샀다. ' : '체육복은 청소함 뒤에서 나왔는데 {아이}이/가 안 입겠다고 해서 새로 샀다. ') +
          '이름은 안 보이게 해 달라고 해서 안쪽에 작게 썼다.',
      },
      {
        say: '담임 선생님께만 말씀드린다',
        mark: '맡기기',
        fx: '신뢰+3 스트레스+2 의욕-4',
        heat: -2,
        flag: 'leftTeacher',
        place: 'classroom',
        who: 'child',
        then: (s) =>
          '선생님은 종례 시간에 ' +
          (leftKid(s) ? '실내화' : '체육복') +
          ' 얘기를 하셨다. 누구 거라고는 안 하셨는데 반 애들이 다 {아이}을/를 돌아봤다고 한다. “말하지 말걸.” {아이}은/는 새로 산 ' +
          (leftKid(s) ? '실내화를' : '체육복을') +
          ' 가방에 넣어 날마다 집으로 들고 온다.',
      },
      {
        say: '단톡방을 만든 애 집에 직접 전화한다',
        mark: '나서기', only: -1,
        fx: '짜증-5 신뢰-5 스트레스+5',
        heat: 9,
        place: 'living',
        who: 'meOnly',
        tone: 'call',
        by: {
          nick: {
            heat: 12,
            clue: '단톡방을 만든 애는 {아이}이/가 작년에 부른 별명을 아직 마음에 두고 있다.',
            then: '그 애 엄마는 작년에 {아이}이/가 먼저 별명을 부르며 놀린 건 아냐고 물었다. 나는 처음 듣는 얘기라 더 따지지도 못하고 끊었다. 전화한 게 반에 다 퍼져서 {아이}이/가 왜 걔네 집에 전화했냐고 울면서 화를 냈다. 이제 저쪽에 뭐라고 하기도 애매해졌다.',
          },
          missed: {
            heat: -4,
            clue: '토요일에 {아이}을/를 한 시간 기다린 애들이 화가 나서 놀리기 시작했다.',
            then: '그 애 엄마는 캡처를 보고 놀라더니 방부터 없애게 하겠다고 했다. {아이}이/가 토요일 약속에 말도 없이 안 나와서 애들이 한 시간을 기다렸다는 얘기도 들었다. 그런데 전화한 게 반에 벌써 다 퍼졌다며 {아이}이/가 왜 걔네 집에 전화했냐고 따졌다.',
          },
          told: {
            heat: 11,
            clue: '{아이}이/가 {친구}한테 흉본 말이 단톡방을 만든 애 귀에 들어갔다.',
            then: '그 애 엄마는 {아이}이/가 {친구}한테 자기 애 흉을 본 건 아냐고 물었다. 나는 처음 듣는 얘기라 더 따지지도 못하고 끊었다. {친구}이/가 말을 옮긴 것까지 반 애들이 다 알게 됐다. {아이}이랑/랑 {친구}도 이제 학교에서 서로 눈치만 본다.',
          },
        },
      },
    ],
  },
  {
    id: 'a-left-teacher',
    chain: true,
    topic: '친구',
    place: 'kitchenNight',
    who: 'me',
    face: 'quiet',
    tone: 'listen',
    alarm: 'talk',
    title: '급식을 혼자 먹는 {아이}',
    text: '담임 선생님이 반 애들을 한 명씩 만난 뒤로 {아이}을/를 놀리던 단톡방은 없어졌다. 이제 됐나 했는데 저녁을 먹다가 {아이}이/가 말했다. “이제 아무도 안 놀려. 근데 아무도 말도 안 걸어.” 급식도 혼자 먹는다고 한다.',
    pick: [
      {
        say: '{친구}이/가 보내 준 캡처로 신고한다',
        mark: '나서기',
        fx: '신뢰+4 스트레스+5 체력-5 친구-3',
        heat: -8,
        flag: 'leftReport',
        place: 'counsel',
        who: 'teacher',
        then: (s) => '담당 선생님이 언제 누가 그랬는지 물으시는데 {아이}이/가 날짜를 다 기억하고 있었다. ' + leftFrom(s) + '월부터였다고 한다. 나한테는 여태 한마디도 안 했었다. 조사가 끝나려면 몇 주는 걸린다는데, 그동안은 그 애들이랑 계속 같은 교실에 있어야 한다.',
      },
      {
        say: '{친구}을/를 불러 저녁을 먹인다',
        mark: '함께', plain: true,
        fx: '친구+6 현금-3 체력-4 스트레스+2',
        heat: -6,
        who: 'friend',
        face: 'uneasy',
        by: {
          nick: {
            clue: '단톡방을 만든 애는 작년에 {아이}이/가 부른 별명 얘기를 지금도 한다.',
            then: '{친구}이/가 밥을 먹다가 자기도 그 단톡방에 있었다고 말했다. 나가면 자기가 놀림받을까 봐 못 나갔단다. 작년에 {아이}이/가 별명으로 부른 애가 그 방을 만들었다고도 했다. 다음 날은 둘이 급식을 같이 먹었는데, 그다음 날은 {친구}이/가 다른 애들 줄에 섰다.',
          },
          missed: {
            heat: -10,
            clue: '{아이}이/가 약속에 안 나온 날, 기다리던 애들이 화가 나서 단톡방을 만들었다.',
            then: '{친구}이/가 밥을 먹다가 자기도 그 단톡방에 있었다고 말했다. {아이}이/가 토요일 약속에 안 나온 날, 기다리던 애들이 화가 나서 만든 방이란다. {아이}은/는 그날 정말 까먹은 거라고 했다. {친구}이/가 애들한테 말해 주겠다고 했고, 다음 날은 둘이 급식도 같이 먹었다.',
          },
          told: {
            heat: -3,
            fx: '친구+2 현금-3 체력-4 스트레스+5',
            flag: 'leftSorry',
            clue: '{아이}이/가 한 애 흉본 말을 {친구}이/가 그 애한테 옮겨서 단톡방이 생겼다.',
            then: '{친구}이/가 밥을 먹다 말고 울었다. {아이}이/가 어떤 애 흉본 걸 자기가 그 애한테 말해 버렸고, 그 애가 화가 나서 만든 방이라고 한다. 다음에는 자기가 놀림받을까 봐 같이 웃었단다. {아이}은/는 아무 말도 안 했다. {친구}을/를 데려다주고 오니 {아이}도 방에서 울고 있었다.',
          },
        },
      },
      {
        say: '선생님을 믿고 조금 더 지켜본다',
        mark: '기다리기', plain: true,
        fx: '체력+3 신뢰-4 의욕-3',
        heat: 11,
        place: 'kitchen',
        who: 'me',
        then: '선생님은 시간이 지나면 나아질 거라고 하셨다. 그런데 요즘 {아이}이/가 집에 오자마자 밥부터 찾는다. 왜 그러냐고 물으니 “같이 앉을 애가 없어서 급식 안 먹었어” 한다. 이번 주에만 벌써 세 번째다.',
      },
    ],
  },
  {
    id: 'w-left-ask',
    chain: true,
    topic: '친구',
    place: 'counsel',
    who: 'teacher',
    face: 'uneasy',
    tone: 'listen',
    alarm: 'bell',
    title: '우리도 신고를 당했다',
    text: (s) =>
      '학교폭력 조사관이 {아이}을/를 만나 단톡방 일을 물었다. 끝나고 나오는 길에 담당 선생님이 나를 따로 부르셨다. 단톡방을 만든 애 집에서도 {아이}을/를 신고했다고 한다. ' +
      {
        nick: '작년에 {아이}이/가 그 애를 놀리는 별명으로 불렀다는 이유다.',
        missed: '약속에 안 나온 걸로 뭐라고 하니까 {아이}이/가 톡으로 심한 말을 했다는 이유다.',
        told: '{아이}이/가 뒤에서 그 애 흉을 보고 다녔다는 이유다.',
      }[leftWhy(s)],
    pick: [
      {
        say: '{아이}한테 정말 그랬는지 묻는다',
        mark: '묻기',
        fx: '스스로+4 신뢰+2 스트레스+6',
        heat: -8,
        who: 'me',
        by: {
          nick: {
            clue: '작년에 {아이}이/가 단톡방을 만든 애를 별명으로 부른 건 사실이다.',
            then: '{아이}은/는 한 번 불렀다고 했다. 다 같이 부르던 별명이라 따라 한 거란다. 학교에 내는 확인서에 그 말도 그대로 쓰게 했다. {아이}은/는 그러면 불리해지는 거 아니냐고 걱정했지만, 나는 숨기는 게 없으니 오히려 마음이 편했다.',
          },
          missed: {
            heat: -10,
            clue: '토요일 약속에 안 나간 일로 애들이 며칠 동안 {아이}한테 뭐라고 했다.',
            then: '{아이}은/는 토요일 약속을 깜빡하고 안 나갔는데, 애들이 며칠을 뭐라고 해서 ‘그만 좀 해, 짜증 나’라고 썼다고 했다. 톡을 열어 보니 정말 그 한 줄이었다. 학교에 내는 확인서에 그 말도 그대로 쓰게 했다. 숨기는 게 없으니 나도 마음이 편했다.',
          },
          told: {
            heat: -6,
            clue: '{아이}은/는 단톡방을 만든 애 흉을 {친구}한테만 한 번 봤다.',
            then: '{아이}은/는 {친구}한테 딱 한 번, 그 애는 뭐든 자기 마음대로 한다고 말했단다. 학교에 내는 확인서에 그 말도 그대로 쓰게 했다. 집에 오는 길에 {아이}이/가 그럼 {친구}이/가 걔한테 말한 거냐고 자꾸 물었다. 그런 것 같았지만 아직 모르는 거라고 했다.',
          },
        },
      },
      {
        say: '“{나}은/는 네 말만 믿어”라고 한다',
        mark: '함께', plain: true,
        fx: '신뢰+6 짜증+4 스트레스-2 친구-3',
        heat: 8,
        place: 'kitchenNight',
        who: 'me',
        face: 'quiet',
        clue: {
          nick: '{아이}은/는 작년에 단톡방을 만든 애를 별명으로 부른 일을 조사관한테 말 안 했다.',
          missed: '{아이}은/는 약속에 안 나간 날 짜증 난다고 톡을 보냈다.',
          told: '{아이}이/가 {친구}한테 단톡방을 만든 애 흉을 본 적이 있다.',
        },
        then: (s) =>
          '{아이}은/는 고개만 끄덕이더니 밤에 나와서 사실 ' +
          {
            nick: '그 애를 한 번 별명으로 부른 적이 있다고',
            missed: '토요일 약속에 안 나간 날 그 애한테 짜증 난다고 톡을 보냈다고',
            told: '{친구}한테 그 애 흉을 본 적이 있다고',
          }[leftWhy(s)] +
          ' 털어놨다. 조사관한테는 그 말을 안 했단다. 결국 다음 조사에서는 그 얘기만 삼십 분을 하고 왔다.',
      },
      {
        say: '학교폭력을 맡아 본 변호사를 찾아간다',
        mark: '정보', plain: true,
        fx: '현금-22 스트레스+4 짜증-4',
        heat: -6,
        place: 'office',
        who: 'me',
        then: '삼십 분 상담에 22만 원이었다. 변호사는 맞신고는 흔한 일이라며 캡처를 지우지 말고 날짜순으로 모아 두라고 했다. 들어 보니 어려운 얘기는 아니었지만, 그래도 {아이}한테 별일 없을 거라고 말해 줄 수 있었다.',
      },
    ],
  },

  // ── 한 달쯤 더 뒤 ──
  {
    id: 'a-left-sign',
    chain: true,
    topic: '학교',
    place: 'counsel',
    who: 'teacher',
    face: 'quiet',
    tone: 'listen',
    alarm: 'letter',
    title: '학교폭력 조사를 끝내는 종이',
    // 맞신고를 당한 집은 그 일이 어떻게 되는지도 여기서 듣는다.
    text: (s) =>
      '단톡방 조사가 끝난 날, 선생님이 종이를 내미셨다. 우리가 이름을 쓰면 학교에서 마무리하고, 안 쓰면 교육지원청 심의로 간다고 하신다. 한번 쓰고 나면 같은 일로는 심의를 못 연다. ' +
      (s.seen['w-left-ask'] != null ? '저쪽 집에서 우리를 신고한 일도 같이 끝난다. ' : '') +
      '{아이}은/는 그냥 빨리 끝났으면 좋겠다고 한다.',
    pick: [
      {
        say: '“집에 가져가서 하루만 읽어 볼게요”',
        mark: '기다리기',
        fx: '신뢰+6 스트레스+3 체력-4',
        heat: -8,
        flag: 'leftSign',
        place: 'dinner',
        who: 'me',
        face: 'home',
        clue: {
          nick: '조사한 종이에 {아이}이/가 작년에 별명을 부른 게 시작이었다고 적혀 있다.',
          missed: '조사한 종이에 {아이}이/가 약속에 안 나온 날부터 놀렸다고 적혀 있다.',
          told: '조사한 종이에 {아이}이/가 흉본 말이 그 애한테 전해진 뒤부터 놀렸다고 적혀 있다.',
        },
        then: '종이를 집에 가져와서 {아이}이랑/랑 같이 읽었다. 언제 왜 시작됐는지도 적혀 있었다. {아이}이/가 여기 이름을 쓰면 걔네가 또 말을 걸어도 되는 거냐고 물었다. 그래서 다음 날 선생님께 말씀드려서, 먼저 말을 걸지 않는다는 약속을 한 줄 더 받고 이름을 썼다.',
      },
      {
        say: '그 자리에서 이름을 쓴다',
        mark: '맡기기', plain: true,
        fx: '스트레스-5 체력+3 신뢰-4',
        heat: -2,
        flag: 'leftSign',
        face: 'uneasy',
        then: '내 이름 옆에 {아이} 이름을 쓰는 칸도 있었다. {아이}이/가 쓰고 나서 또 그러면 어떡하냐고 물으니 선생님이 그건 새로 신고하면 된다고 하셨다. 빨리 끝나서 다행이긴 한데 너무 쉽게 끝낸 건가 싶기도 하다.',
      },
      {
        say: '“심의까지 가겠습니다”',
        mark: '나서기',
        fx: '스스로+5 신뢰+4 스트레스+7 체력-6',
        heat: 6,
        flag: 'leftCourt',
        place: 'hallway',
        who: 'me',
        face: 'quiet',
        then: '심의는 한 달쯤 기다려야 열린다고 한다. {아이}은/는 처음 보는 어른들 앞에서 또 말해야 하냐고 걱정했다. 부모도 같이 들어갈 수 있다고 했더니 그러면 하겠다고 했다. “대신 {나}은/는 울지 마.”',
      },
    ],
  },
  {
    id: 'w-left-party',
    chain: true,
    topic: '친구',
    place: 'store',
    who: 'me',
    face: 'quiet',
    tone: 'listen',
    alarm: 'talk',
    title: '{아이}만 못 받은 생일 초대',
    text: '토요일 낮, {아이}이랑/랑 편의점에 가다가 같은 반 애 여섯을 만났다. 다들 선물을 하나씩 들고 있었다. 한 애가 “너는 왜 안 와?” 하고 묻자 옆 애가 그 애 팔을 잡아당겼다. {아이}만 빼고 단톡방을 새로 만들어서 거기에 생일 초대를 올린 거였다.',
    pick: [
      {
        say: '월요일에 캡처를 모아 신고한다',
        mark: '나서기',
        fx: '신뢰+4 스트레스+6 체력-5',
        heat: -8,
        flag: 'leftReport',
        place: 'counsel',
        who: 'teacher',
        then: '담당 선생님께 한 명만 빼고 단톡방을 만든 것도 써도 되냐고 여쭤봤더니 된다고 하셨다. {아이}은/는 그동안 놀림받은 얘기보다 토요일 얘기를 더 길게 썼다. 그게 많이 서러웠던 거다. 조사가 끝나려면 또 한 달쯤 기다려야 한다.',
      },
      {
        say: '일요일에 {친구}까지 데리고 영화를 보러 간다',
        mark: '함께', plain: true,
        fx: '친구+5 현금-3 체력-4 스트레스+2',
        heat: -6,
        place: 'wayHome',
        who: 'friend',
        face: 'shy',
        clue: {
          nick: '단톡방을 만든 애는 작년에 {아이}이/가 부른 별명 때문에 {아이}을/를 피한다.',
          missed: '애들은 {아이}이/가 전에 약속을 안 지켰다며 초대에서 뺐다.',
          told: '{친구}은/는 {아이}이/가 한 말을 옮긴 걸 미안해하고 있다.',
        },
        then: (s) =>
          '{친구}도 전날 그 생일 파티에 갔었다. 미안했는지 영화를 보면서도 {아이} 눈치를 봤다. ' +
          {
            nick: '단톡방을 만든 애가 작년 별명 얘기를 하면서 {아이}이/가 오면 자기는 안 간다고 했단다. 그래도 집에 오는 길에는 둘이 영화 얘기만 했다.',
            missed: '생일인 애가 “걔는 불러도 안 나오잖아” 하면서 뺐단다. 지난번 약속에 {아이}이/가 안 나간 일을 두고 한 말이다. {아이}은/는 그건 진짜 깜빡한 거라고 영화관에서 나오는 내내 말했다.',
            told: on(s, 'leftSorry')
              ? '{아이}이/가 한 말을 그 애한테 옮긴 일이 아직 마음에 걸리는 모양이다. 둘 다 말이 별로 없어서 좀 어색했지만 그래도 와 준 게 고마웠다.'
              : '집에 오는 길에는, {아이}이/가 단톡방 만든 애 흉본 걸 자기가 그 애한테 말해 버렸다고 털어놨다. {아이}은/는 앞만 보고 걷다가, 헤어질 때 내일 보자고는 했다.',
          }[leftWhy(s)],
      },
      {
        say: '생일인 애 집에 전화해 지금 가도 되냐고 묻는다',
        mark: '나서기', only: -1,
        fx: '짜증-4 신뢰-6 친구+2',
        heat: 9,
        place: 'wayHome',
        who: 'me',
        face: 'sulky',
        by: {
          nick: {
            heat: 12,
            then: '그 집 엄마가 미안하다며 얼른 보내라고 했다. 그런데 {아이}은/는 한 시간도 안 돼서 나왔다. 자기가 들어가니까 작년 별명 얘기가 또 나왔고, 단톡방을 만든 애는 가 버렸다고 한다. 다음부터는 전화하지 말란다.',
          },
          missed: {
            heat: -5,
            fx: '신뢰-4 친구+5 스트레스+4',
            face: 'shy',
            then: '그 집 엄마가 미안하다며 얼른 보내라고 했다. {아이}은/는 들어가서 지난번 약속은 정말 깜빡한 거였다고 먼저 말했단다. 애들이 그걸 왜 이제 말하냐고 했다고 한다. 한 시간 만에 나오긴 했어도 케이크는 먹고 왔다. 그래도 다음부터는 전화하지 말란다.',
          },
          told: {
            heat: 11,
            then: '그 집 엄마가 미안하다며 얼른 보내라고 했다. 그런데 {아이}은/는 한 시간도 안 돼서 나왔다. 자기가 들어가니까 다들 {친구}만 쳐다보고 말을 안 했단다. 집에 오는 내내 {아이}은/는 나보다 몇 걸음 앞에서 혼자 걸었다.',
          },
        },
      },
    ],
  },

  // ── 방학이 낄 무렵 ──
  {
    id: 'a-left-report',
    chain: true,
    topic: '친구',
    place: 'counsel',
    who: 'teacher',
    face: 'uneasy',
    tone: 'listen',
    alarm: 'letter',
    title: '사과 편지 두 장',
    text: '학교폭력 조사를 끝내는 종이에 이름을 쓴 지 한 달쯤 됐다. {아이}을/를 놀리는 단톡방을 만든 애와 거기서 제일 많이 놀린 애가 사과 편지를 썼다. 선생님이 봉투 두 개를 책상에 놓으셨다. “받고 싶지 않으면 안 받아도 돼.” {아이}이/가 나를 봤다.',
    pick: [
      {
        say: '“지금 안 읽어도 돼”라며 가방에 넣어 준다',
        mark: '기다리기',
        fx: '신뢰+5 스트레스+3 체력-3',
        heat: -8,
        place: 'room',
        who: 'me',
        face: 'quiet',
        clue: {
          nick: '단톡방을 만든 애가 작년에 {아이}이/가 부른 별명 때문에 그랬다고 편지에 썼다.',
          missed: '단톡방을 만든 애가 약속에 안 나와서 화가 났었다고 편지에 썼다.',
          told: '단톡방을 만든 애가 {아이}이/가 제 흉을 봐서 화가 났었다고 편지에 썼다.',
        },
        then: (s) =>
          '며칠 책꽂이에 꽂아만 두더니 어느 날 밤에 하나를 뜯었다. ' +
          {
            nick: '‘작년에 네가 별명 불러서 나도 그랬어. 방 만든 건 미안해’라고 쓰여 있었다. {아이}이/가 그럼 나도 사과해야 되냐고 물었다.',
            missed: '‘그날 네가 안 와서 화났었어. 방 만든 건 미안해’라고 쓰여 있었다. {아이}은/는 그날 깜빡했다고 왜 말을 못 했는지 모르겠단다.',
            told: '‘네가 내 욕했다고 해서 화났었어. 방 만든 건 미안해’라고 쓰여 있었다. {아이}은/는 그 말은 {친구}한테밖에 안 했다고 했다.',
          }[leftWhy(s)] +
          ' 다른 하나는 아직 그대로 꽂혀 있다.',
      },
      {
        say: '같이 읽고 답장을 쓰자고 한다',
        mark: '함께',
        fx: '친구+4 스트레스+4 신뢰-4',
        heat: -6,
        place: 'desk',
        who: 'child',
        face: 'quiet',
        by: {
          nick: {
            heat: -9,
            clue: '단톡방을 만든 애가 작년에 {아이}이/가 부른 별명이 싫었다고 편지에 썼다.',
            then: '작년에 {아이}이/가 부른 별명이 정말 싫었다고 쓰여 있었다. {아이}은/는 답장에 ‘별명 부른 건 나도 미안해’라고 썼다. 놀린 것까지 괜찮다는 말은 안 쓰겠다고 했다. 선생님 말씀으로는 그 애가 답장을 받고 고개를 끄덕였다고 한다.',
          },
          missed: {
            heat: -8,
            clue: '단톡방을 만든 애가 한 시간을 기다려서 화가 났었다고 편지에 썼다.',
            then: '약속에 안 나와서 화가 났었다고 쓰여 있었다. {아이}은/는 답장에 ‘그날은 깜빡했어. 그래도 단톡방 만든 건 너무했어’라고 썼다. 너무 세지 않냐고 하려다가 그대로 보냈다. 하고 싶던 말을 해서 그런지 그날은 일찍 잤다.',
          },
          told: {
            heat: -2,
            clue: '단톡방을 만든 애가 {아이}이/가 욕하고 다닌 줄 알았다고 편지에 썼다.',
            then: '{아이}이/가 욕하고 다닌 줄 알았다고 쓰여 있었다. {아이}은/는 ‘괜찮아’라고 썼다 지웠다 하더니 ‘편지 읽었어’ 한 줄만 썼다. 안 괜찮은데 괜찮다고 쓰면 거짓말이라고 했다. 답장을 쓰자고 한 게 너무 일렀나 싶다.',
          },
        },
      },
      {
        say: '편지는 돌려주고 자리부터 떼어 달라고 한다',
        mark: '나서기', plain: true,
        fx: '스트레스-5 친구-5 체력-3',
        heat: -6,
        then: '편지는 돌려드렸고, 선생님은 그 둘과 {아이} 자리를 교실 끝과 끝으로 떼어 놓겠다고 하셨다. 그런데 집에 오면서 {아이}이/가 걱정했다. “걔네가 애들한테 내가 사과도 안 받아 줬다고 할 거야.”',
      },
    ],
  },
  {
    id: 'w-left-panel',
    chain: true,
    topic: '학교',
    place: 'hallway',
    who: 'me',
    face: 'uneasy',
    tone: 'listen',
    alarm: 'calendar',
    title: '학교폭력 심의가 열리는 날',
    text: '단톡방 일로 심의를 받으러 왔다. 교육지원청 회의실 문 앞에 {아이}이랑/랑 나란히 앉았다. 안에는 처음 보는 어른 다섯 분이 계신다. {아이}이/가 할 말을 적어 온 종이를 접었다 폈다 했다. “나 목소리 안 나오면 어떡해?”',
    pick: [
      {
        say: '“안 나오면 내가 이어서 읽을게”',
        mark: '함께',
        fx: '신뢰+5 스트레스+3 체력-6',
        heat: -14,
        then: '{아이}이/가 읽다가 목이 메어서 내가 이어 읽었다. 그래도 급식실에 혼자 가기 싫다는 마지막 줄은 {아이}이/가 직접 읽었다. 우편으로 온 결과에는 단톡방을 만든 애가 {아이}한테 말을 걸면 안 된다고 적혀 있었다. 그런데 둘은 같은 반이라 하루 종일 같이 있어야 한다.',
      },
      {
        say: '“끝까지 네가 말해 봐”라고 한다',
        mark: '맡기기', only: 1,
        fx: '스스로+7 스트레스+7 신뢰-3',
        heat: -17,
        face: 'quiet',
        then: '{아이}은/는 읽다가 한 번 울었지만 물을 마시고 끝까지 다 읽었다. 옆에서 보고만 있기가 힘들었다. 두 주 뒤에 단톡방을 만든 애한테 접촉 금지와 학교 봉사가 나왔다. “같은 반인데 접촉을 어떻게 안 해?” {아이}이/가 묻는데 나도 그게 궁금하다.',
      },
      {
        say: '{아이}은/는 밖에 있게 하고 나만 들어간다',
        mark: '나서기',
        fx: '스트레스-5 체력-6 의욕-3',
        heat: -7,
        face: 'quiet',
        then: '{아이}이/가 언제 제일 힘들어하냐고 물으셔서 급식 시간이라고 대답했다. 나와서 {아이}한테 물어보니 청소 시간이라고 했다. 결과는 접촉 금지로 나왔지만, 단톡방을 만든 애랑 같이 하는 청소는 그대로다. 그건 담임 선생님께 따로 부탁드려야 한다.',
      },
    ],
  },
  {
    id: 'a-left-summer',
    chain: true,
    topic: '친구',
    place: 'living',
    who: 'me',
    face: 'uneasy',
    tone: 'listen',
    alarm: 'talk',
    title: '우리 집에 초대할 친구 여섯',
    text: '방학인데 {아이}을/를 부르는 애가 없다. “우리 집에 부르면 애들이 올까?” {아이}이/가 부르고 싶은 애 여섯 명을 종이에 쓰다가 한 이름에서 연필을 멈췄다. 자기를 놀리던 단톡방에 있던 애다. 방학하는 날까지 교실에서 먼저 말을 걸어 준 애는 없었다.',
    pick: [
      {
        say: '“부를지 말지는 네가 정해”',
        mark: '맡기기', only: 1,
        fx: '스스로+5 친구+4 스트레스+6',
        heat: -8,
        who: 'friend',
        face: 'shy',
        clue: {
          nick: '단톡방을 만든 애는 작년에 {아이}이/가 부른 별명 때문에 아직 화가 나 있다.',
          missed: '애들은 {아이}이/가 약속을 일부러 어긴 줄 알고 있었다.',
          told: '애들은 {아이}이/가 먼저 욕을 하고 다닌 줄 알고 있었다.',
        },
        then: (s) =>
          '{아이}은/는 고민하다가 그 애도 불렀다. 토요일에 그 애까지 셋이 왔고, 그 애는 가기 전에 현관에서 그때 같이 웃어서 미안하다고 했다. ' +
          {
            nick: '단톡방을 만든 애가 작년에 {아이}이/가 부른 별명 때문에 아직 화가 나 있다는 말도 해 줬다.',
            missed: '애들은 {아이}이/가 약속을 일부러 어긴 줄 알았단다. {아이}은/는 깜빡한 거였다고 말했다.',
            told: '애들은 {아이}이/가 먼저 욕하고 다닌 줄 알았단다. {아이}은/는 아니라고만 했다.',
          }[leftWhy(s)] +
          ' 나머지 셋은 답도 없이 안 왔다.',
      },
      {
        say: '“이번에는 편한 애만 부르자”',
        mark: '쉬게', plain: true,
        fx: '스트레스-5 친구-2 현금-3',
        heat: -5,
        who: 'friend',
        face: 'giggle',
        then: '{아이}은/는 {친구} 한 명만 불렀다. 둘이 거실에 엎드려서 저녁까지 게임을 했다. {아이}이/가 이렇게 크게 웃는 건 단톡방 일이 있고 처음이었다. 그런데 자기 전에 {아이}이/가 말했다. “개학하면 {친구}도 학교에서는 나 모르는 척할 거야.”',
      },
      {
        say: '여섯 집 부모한테 내가 먼저 연락한다',
        mark: '나서기',
        fx: '체력-4 의욕-5 친구+4',
        heat: 8,
        place: 'kitchen',
        who: 'child',
        face: 'quiet',
        then: '여섯 집에 문자를 보냈는데 네 집은 그날 학원에 간다고 했고 두 집은 답이 없었다. 방학이라 다들 바쁜가 보다고 둘러댔더니, {아이}은/는 그럴 줄 알았다며 애들 이름을 적은 종이를 버렸다.',
      },
    ],
  },

  // ── 개학 ──
  {
    id: 'w-left-eve',
    chain: true,
    topic: '학교',
    place: 'room',
    who: 'me',
    face: 'uneasy',
    tone: 'listen',
    alarm: 'knock',
    light: 'night',
    title: '개학 전날 밤에 싼 가방',
    text: '내일이 개학이라 {아이}이/가 가방을 쌌다 풀었다 한다. 방학 동안 많이 나아진 줄 알았는데, 단톡방에서 자기를 놀린 애들이랑 또 같은 모둠이 되면 어떡하냐고 저녁 내내 묻는다.',
    pick: [
      {
        say: '“내일 교문까지 같이 걸어가자”',
        mark: '함께',
        fx: '신뢰+5 체력-4 스스로-3',
        heat: -8,
        place: 'gate',
        who: 'me',
        light: 'day',
        then: '교문까지 같이 걸어갔다. {아이}이/가 들어가면서 자꾸 돌아보길래 안 보일 때까지 손을 흔들어 줬다. 오후에도 데리러 갔는데 애들이 다 나온 다음에 맨 마지막에 혼자 나왔다. 마음 같아서는 교실까지 같이 들어가고 싶다.',
      },
      {
        say: '그 애들과 모둠을 나눠 달라고 담임께 문자한다',
        mark: '나서기',
        fx: '스트레스-4 체력-2 친구-4',
        heat: -6,
        place: 'classroom',
        who: 'child',
        face: 'quiet',
        light: 'day',
        then: '밤 아홉 시에 보내도 되나 싶었지만 문자를 드렸다. 아침에 모둠도 자리도 떨어뜨려 놓겠다는 답이 왔다. {아이} 자리는 창가 맨 뒤가 됐는데, 그 애들만 먼 게 아니라 다른 애들이랑도 멀다.',
      },
      {
        say: '“다 지난 일이야. 아무렇지 않게 가”',
        mark: '밀기', plain: true,
        fx: '체력+3 꾸준+3 신뢰-6',
        heat: 12,
        place: 'door',
        who: 'child',
        face: 'quiet',
        light: 'day',
        then: '{아이}은/는 알았다고 하고 다음 날 아무렇지 않은 얼굴로 나갔다. 저녁에 어땠냐고 물어도 그 주 내내 “아무렇지 않았어”라고만 했다. 힘든 일이 있어도 이제 나한테는 말을 안 할 것 같다.',
      },
    ],
  },
  {
    id: 'w-left-morning',
    chain: true,
    topic: '학교',
    place: 'room',
    who: 'me',
    face: 'quiet',
    tone: 'listen',
    alarm: 'bell',
    light: 'day',
    title: '월요일마다 배가 아프다',
    text: '“나 배 아파. 오늘 학교 안 가면 안 돼?” {아이}이/가 이불 속에서 말한다. 열은 없다. 단톡방에서 놀림받은 뒤로 월요일 아침마다 이런다. 지난주에는 열 시가 넘으니까 나았다고 했다. 지금은 여덟 시 이십 분이다.',
    pick: [
      {
        say: '오늘은 결석 전화를 하고 옆에 있는다',
        mark: '쉬게',
        fx: '신뢰+6 스트레스-5 체력-4 꾸준-4',
        heat: -6,
        place: 'kitchen',
        who: 'me',
        then: '학교에 전화하고 내 일도 하루 미뤘다. 열 시가 되니까 {아이}이/가 배가 나았다며 나왔다. 볶음밥을 해 줬더니 먹으면서 말했다. “아침에 교실 문 열 때가 제일 싫어. 내가 들어가면 애들이 딱 조용해져.”',
      },
      {
        say: '보건실로 등교해도 되는지 학교에 묻는다',
        mark: '묻기', plain: true,
        fx: '스트레스-3 신뢰+3 친구-4 체력-3',
        heat: -8,
        place: 'nurse',
        who: 'child',
        then: '아침에는 보건실에 가방을 놓고, 2교시부터 교실에 올라가기로 했다. 보건 선생님은 아무것도 안 묻고 체온계부터 주신다고 한다. 목요일에는 3교시에야 올라갔다. 그래도 이번 주에 조퇴한 날은 없다.',
      },
      {
        say: '“가 보면 괜찮을 거야” 하고 보낸다',
        mark: '밀기',
        fx: '꾸준+4 체력+3 신뢰-6 의욕-4',
        heat: 13,
        place: 'hallway',
        who: 'child',
        then: '{아이}은/는 신발을 신고도 십 분을 서 있다가 나갔다. 열 시에 학교에서 {아이}이/가 화장실에 들어가 안 나온다고 전화가 왔다. 달려가서 문밖에서 부르니 “배 아프다고 했잖아” 하고 울었다. 그길로 데리고 집에 왔다.',
      },
    ],
  },

  // ── 그래도 안 끝난 집 ──
  {
    id: 'w-left-again',
    chain: true,
    topic: '친구',
    place: 'kitchenNight',
    who: 'meOnly',
    face: 'uneasy',
    tone: 'upset',
    alarm: 'chat',
    title: '이름만 바꾼 새 단톡방',
    text: '저녁을 하는데 {친구}이/가 내 폰으로 캡처 한 장을 보냈다. 단톡방 이름은 ‘수학 숙제방’인데 숙제 얘기는 한 줄도 없다. 지난번에 조사받은 애들이 {아이}을/를 ‘걔’라고 부르며 웃고 있다. {아이}은/는 거실에서 숙제를 하는 중이다.',
    pick: [
      {
        say: '{아이}한테 보여 주고 새로 신고한다',
        mark: '나서기',
        fx: '신뢰+6 스트레스+5 친구-5 체력-5',
        heat: -14,
        place: 'counsel',
        who: 'teacherMe',
        then: '이번에도 캡처를 들고 가서 신고했다. 그 단톡방에 있던 애들이 한 명씩 다 불려 갔고, {친구}도 불려 갔다. 밤에 {친구} 엄마가 우리 애 이름은 왜 나온 거냐고 전화를 해서 몇 번이나 사과했다. 도와준 애한테 미안하게 됐다.',
      },
      {
        say: '{친구} 이름은 빼고 담임에게만 알린다',
        mark: '맡기기', plain: true,
        fx: '친구+4 스트레스+3 체력-3',
        heat: -5,
        place: 'living',
        who: 'friend',
        face: 'shy',
        then: '선생님은 누가 보냈는지 묻지 않으셨고, 단톡방은 그날 밤에 없어졌다. 토요일에 {친구}이/가 문제집을 들고 우리 집에 와서 저녁때까지 있다 갔다. 학교에서는 둘이 아직 따로 다니는 눈치다.',
      },
      {
        say: '{아이}한테는 말하지 않고 지켜본다',
        mark: '기다리기',
        fx: '스트레스-8 집중+8 신뢰-7 짜증+4',
        heat: 11,
        place: 'dinner',
        who: 'me',
        face: 'quiet',
        then: '못 본 척하고 저녁을 차렸다. {아이}은/는 그날 숙제를 다 하고 만화를 보다가 일찍 잤다. 며칠은 집이 평소 같았다. 그러다 4일째 밤에 {아이}이/가 말했다. “또 만든 거 알아. {나}이/가 언제 말해 주나 기다렸어.”',
      },
    ],
  },
  {
    id: 'w-left-group',
    chain: true,
    topic: '학교',
    place: 'dinner',
    who: 'me',
    face: 'quiet',
    tone: 'listen',
    alarm: 'calendar',
    title: '모둠 사진에 {아이}만 남았다',
    // 졸업앨범은 초6 가을에 찍는다. 다른 때에는 교실 뒤에 붙일 사진이다.
    text: (s) =>
      (leftAlbum(s) ? '졸업앨범 사진은 넷씩 모여 찍는다고 한다. ' : '교실 뒤에 붙일 사진을 넷씩 모여 찍는다고 한다. ') +
      '친한 사람끼리 서라는 말에 반 애들은 금방 붙어 섰고, 단톡방 일로 따돌림을 당한 {아이}만 남았다. 선생님이 한 명 모자란 모둠에 넣어 주셨다. 금요일에 찍는데 {아이}은/는 어떻게 웃어야 할지 모르겠다고 한다.',
    pick: [
      {
        say: '금요일에 입을 옷을 같이 고른다',
        mark: '함께',
        fx: '신뢰+4 의욕+3 체력-3 현금-3',
        heat: -6,
        place: 'room',
        who: 'me',
        then: '이것저것 입어 보더니 제일 눈에 안 띄는 회색으로 골랐다. 금요일 저녁에 선생님이 사진을 보내 주셨다. 셋은 어깨동무를 했는데 {아이}만 조금 떨어져 서 있다. 그래도 옆에 선 애가 {아이} 쪽으로 브이를 해 줘서 그나마 위로가 됐다.',
      },
      {
        say: '선생님께 제비뽑기로 다시 나눠 달라고 한다',
        mark: '나서기', plain: true,
        fx: '친구+4 스트레스+3 체력-4',
        heat: -10,
        place: 'classroom',
        who: 'friend',
        then: '선생님이 제비뽑기로 다시 나눠 주셨는데 {아이}이/가 {친구}이랑/랑 같은 번호를 뽑았다. 사진 찍는 날 {친구}이/가 먼저 옆에 와서 섰다고 한다. 찍고 나서는 또 따로 다녔다지만, 사진에서는 {아이}이/가 웃고 있다.',
        risk: {
          word: '단톡방을 만든 애랑 같은 번호를 뽑으면',
          // 심의에서 접촉 금지가 나온 집은 선생님이 처음부터 떼어 놓는다.
          p: (s) => (on(s, 'leftCourt') ? 0 : 0.35),
          fx: '친구-3 스트레스+7 체력-4',
          heat: 10,
          face: 'uneasy',
          who: 'child',
          then: '하필 {아이}이/가 단톡방을 만든 애랑 같은 번호를 뽑았다. 선생님이 바꿔 줄까 물으셨는데 다들 보고 있어서 괜찮다고 했단다. 사진을 보니 다들 웃는데 {아이}만 바닥을 보고 있다.',
        },
      },
      {
        say: '“안 찍어도 돼. 그날은 쉬자”라고 한다',
        mark: '쉬게',
        fx: '스트레스-6 친구-4 의욕-3',
        heat: 8,
        place: 'street',
        who: 'me',
        light: 'day',
        then: (s) =>
          '금요일에 학교 대신 둘이 뒷산에 갔다. 내려오는 길에 {아이}이/가 오랜만에 말을 많이 했다. 사진을 안 찍은 애는 ' +
          (leftAlbum(s) ? '앨범에 이름만 실린다고' : '교실 뒤에 이름만 붙는다고') +
          ' 한다. {아이}은/는 그 편이 낫단다.',
      },
    ],
  },

  // ── 끝 ──
  {
    id: 'w-left-good',
    chain: true,
    topic: '친구',
    place: 'dinner',
    who: 'me',
    face: 'home',
    tone: 'listen',
    alarm: 'talk',
    photo: true,
    title: '놀리는 단톡방이 없어진 날',
    // 무슨 일로 생긴 단톡방이었는지 여기서 다 밝힌다. 단톡방이 또 생겼던 집은 그 방 얘기도 듣는다.
    text: (s) =>
      ({
        nick: '놀리는 단톡방을 만든 애가 {아이}한테 와서 말했단다. “너도 작년에 나 별명으로 불렀잖아. 그래서 만든 거야. 이제 없앴어.” {아이}이/가 먼저 미안하다고 했고 그 애도 미안하다고 했다.',
        missed: '“약속에 안 나온 게 깜빡한 거였어?” 단톡방에서 놀리던 애들이 {아이}한테 와서 물었단다. 일부러 안 나온 줄 알고 화가 나서 만든 방이었다. 그 자리에서 다 같이 방을 지우고 미안하다고 했다.',
        told: '{친구}이/가 애들 앞에서 말했단다. “{아이}이/가 흉본 말, 내가 옮긴 거야. 이제 {아이} 그만 놀려.” 그날로 놀리는 단톡방이 없어졌다. 흉본 애와는 아직 말을 안 해도 {친구}과/와는 화해했다.',
      })[leftWhy(s)] +
      (s.seen['w-left-again'] != null ? ' ‘수학 숙제방’도 없어졌다.' : '') +
      (leftOnDays(s) ? ' 급식도 {친구}이랑/랑 먹었다고 한다.' : ' 방학인데도 {친구}이/가 놀자고 전화했다.') +
      ' 그때 내 폰이 울렸는데 {아이}은/는 쳐다보지도 않고 밥을 먹었다.',
    pick: [
      {
        say: '폰을 뒤집어 놓고 밥을 마저 먹는다',
        mark: '쉬게', plain: true,
        fx: '신뢰+4 스트레스-6 의욕+1',
        then: '그날부터 우리 집은 저녁상에서 폰을 뒤집어 놓는다. 전에는 {아이}이/가 같이 다니는 애가 셋이었는데 지금은 {친구} 하나다. 그게 마음에 걸려서 괜찮냐고 물었더니 {아이}이/가 그랬다. “한 명 있잖아.”',
        place: 'room',
        light: 'night',
      },
      {
        say: '{친구}한테 고맙다고 문자를 보낸다',
        mark: '함께', plain: true,
        fx: '친구+6 신뢰-2 체력-2',
        then: '밤늦게 답이 왔다. ‘저 그때 바로 말 못 했어요. 그래서 고맙다는 말은 좀 그래요.’ 어린애가 그동안 마음고생을 했겠다 싶었다. {아이}한테도 보여 줬다. 둘은 여전히 급식도 같이 먹고 하루 종일 붙어 다닌다.',
        place: 'cafeteria',
        who: 'friend',
      },
      {
        say: '모아 둔 캡처를 {아이}이랑/랑 같이 지운다',
        mark: '함께',
        fx: '스스로+5 의욕+4 스트레스+4',
        then: '{아이}이/가 한 장씩 넘기면서 직접 지웠다. 지우고 나니 나도 속이 시원했다. {친구}이/가 제일 처음 보내 준 캡처 한 장은 남겨 두겠다고 해서 그건 아직 내 폰에 있다. {아이}은/는 가끔 아직 있냐고 묻는다.',
        place: 'living',
        light: 'night',
      },
    ],
  },
  {
    id: 'w-left-bad',
    chain: true,
    topic: '학교',
    place: 'room',
    who: 'meOnly',
    face: 'quiet',
    tone: 'tired',
    alarm: 'letter',
    title: '학교 갈 날을 세는 달력',
    // 무슨 일로 생긴 단톡방이었는지 여기서 다 밝힌다. 학년이 끝날 무렵이면 남은 날을 세지 않는다.
    text: (s) =>
      (!leftSame(s)
        ? (leftLast(s) ? '중학생이 됐는데도 ' : '새 학년이 됐는데도 ') + '{아이}은/는 급식을 혼자 먹고, 학교에 갈 날이 며칠 남았는지 달력에 적어 놓는다. '
        : month(s) < 3
          ? (leftLast(s) ? '졸업할 때가 다 됐는데도 ' : '학년이 다 끝나 가는데도 ') + '{아이}은/는 급식을 혼자 먹고, 학교에 갈 날이 며칠 남았는지 달력에 적어 놓는다. '
          : '{아이}은/는 아직 급식을 혼자 먹는다. 책상 달력에는 ' + (leftLast(s) ? '졸업식' : '반이 바뀌는 날') + '까지 학교에 갈 날이 며칠 남았는지 적혀 있다. ') +
      {
        nick: '작년에 {아이}이/가 한 애를 별명으로 불러서 생긴 단톡방이었는데, 그 애랑은 아직도 마주치면 서로 고개를 돌린다. ',
        missed: '약속을 한 번 깜빡한 일로 생긴 단톡방이었는데, 까먹은 거라고 해도 애들이 안 믿어 준다. ',
        told: '{아이}이/가 한 애 흉본 말을 {친구}이/가 옮겨서 생긴 단톡방이었는데, 애들은 아직도 {아이} 탓만 한다. ',
      }[leftWhy(s)] +
      (leftLeaving(s) ? '학교에서는 원하면 그 애들과 다른 중학교에 갈 수 있게 해 주겠다고 한다.' : '학교에서는 원하면 전학할 수 있게 추천서를 써 주겠다고 한다.'),
    pick: [
      {
        say: '옆 동네 학교로 옮겨 준다',
        mark: '나서기',
        fx: '스트레스-4 의욕+2 친구-8 체력-6',
        // 학교를 옮기면 {친구} 이름표는 새 학교에서 사귄 아이를 가리킨다.
        flag: 'newSchool@1 leftMoved',
        place: 'gate',
        who: 'me',
        then: (s) =>
          leftLeaving(s)
            ? '옆 동네 중학교는 버스로 세 정거장이다. 예비소집 날 지우개를 빌려준 옆자리 애 이름이 {친구}인데, 말이 잘 통했다고 한다. 그 말을 듣고 얼마나 안심했는지 모른다. 다만 {옛친구}한테 다른 중학교로 간다는 말을 아직 못 한 게 {아이}도 마음에 걸리는 모양이다.'
            : '새 학교는 버스로 세 정거장이다. 첫날 지우개를 빌려준 옆자리 애 이름이 {친구}인데, 급식도 같이 먹었다고 한다. 그 말을 듣고 얼마나 안심했는지 모른다. 다만 {옛친구}한테 전학 간다는 말을 못 하고 온 게 {아이}도 마음에 걸리는 모양이다.',
      },
      {
        say: '“지금 학교를 끝까지 다니자”라고 한다',
        mark: '기다리기',
        fx: '스스로+3 신뢰+2 스트레스+6 친구-5',
        place: 'gate',
        who: 'me',
        then: (s) =>
          '“내가 왜 가. 잘못한 건 걔넨데.” {아이}도 그렇게 말했다. 점심시간에는 도서실에 가는데 사서 선생님이 잘 챙겨 주신다고 한다. 나는 아침마다 교문 건너편까지 같이 걷는다. ' +
          (leftLast(s) && leftSame(s) ? '졸업까지' : '이번 학년 끝날 때까지') +
          ' 별일 없기만 바란다.',
      },
      {
        say: '점심시간에는 상담실에 있게 해 달라고 한다',
        mark: '나서기',
        fx: '스트레스-3 친구-6 의욕-2 체력-3',
        place: 'counsel',
        who: 'child',
        then: '점심마다 상담실에 오는 다른 학년 애들이랑 셋이 보드게임을 한다. 자기가 제일 못한다고 투덜대면서도 안 빠지고 간다. 그래도 교실에서는 하루에 한마디도 안 하는 날이 있다고 해서 아직 마음을 못 놓겠다.',
      },
    ],
  },

  // ── 이사해서 전학한 집. 새 학교 첫 주 ──
  {
    id: 'w-left-away',
    chain: true,
    topic: '학교',
    place: 'kitchen',
    who: 'me',
    face: 'uneasy',
    tone: 'listen',
    alarm: 'talk',
    title: '왜 전학 왔냐고 물어보면',
    // 방학에 이사한 집은 아직 새 학교에 안 갔다. 신고해 놓고 결과를 못 본 집은 그 일이 어떻게 되는지도 듣는다.
    text: (s) =>
      (leftOnDays(s)
        ? '{아이}이/가 새 학교에 다니기 시작했다. 저녁을 먹다가 젓가락을 놓고 물었다. “애들이 왜 전학 왔냐고 물어봐. 뭐라고 해?” '
        : '방학이 끝나면 {아이}은/는 새 학교에 간다. 저녁을 먹다가 젓가락을 놓고 물었다. “애들이 왜 전학 왔냐고 물어보면 뭐라고 해?” ') +
      '예전 학교에서는 단톡방에서 시작한 따돌림이 교실까지 번졌다. ' +
      ((on(s, 'leftReport') && !on(s, 'leftSign') && !on(s, 'leftCourt')) || (on(s, 'leftCourt') && s.seen['w-left-panel'] == null)
        ? '학교에 신고한 일은 거기서 마저 조사한다고 한다.'
        : '새 학교에 그 일을 아는 애는 없다.'),
    pick: [
      {
        say: '“그냥 이사 왔다고 하면 돼”',
        mark: '쉬게',
        fx: '스트레스-7 체력+2 신뢰-3',
        then: '{아이}은/는 첫 주를 “이사 왔어” 한마디로 지냈다고 한다. 그래도 걔네 중에 누가 이 학교 애랑 친하면 어떡하냐고 밤마다 걱정한다. 그럴 일 없다고 말은 해 줬는데 사실은 나도 그게 걱정이다.',
        place: 'room',
        face: 'quiet',
        light: 'night',
      },
      {
        say: '새 담임 선생님께만 미리 말씀드린다',
        mark: '정보', plain: true,
        fx: '스트레스-5 신뢰-6 체력-3 짜증-3',
        then: (s) =>
          '선생님은 끝까지 들어 주시고 잘 살펴보겠다고 하셨다. ' +
          (leftOnDays(s) ? '다음 날' : '개학 날') +
          ' {아이}은/는 선생님 책상 바로 앞에 앉게 됐다. 내가 말씀드린 걸 바로 알아채고는, 여기서는 그냥 전학생이고 싶었다며 서운해했다.',
        place: 'counsel',
        who: 'teacherMe',
      },
      {
        say: '“말하고 싶은 만큼만 말하면 돼”',
        mark: '맡기기',
        fx: '스스로+6 신뢰+3 스트레스+6',
        then: '첫 주 금요일에 {아이}이/가 옆자리 애한테 전에 단톡방에서 안 좋은 일이 있었다고 말했단다. 들어 보니 그 애도 4학년 때 비슷한 일을 겪었다. 그날 {아이}은/는 저녁을 먹는 내내 그 애 얘기를 했다.',
        place: 'classroom',
        who: 'child',
        face: 'shy',
        light: 'day',
      },
    ],
  },

  // ── 일곱 달 뒤, 학년이 바뀌고 ──
  {
    id: 'w-left-hall',
    chain: true,
    week: 1,
    if: (s) => s.seen['a-left-out'] != null && ![1, 2, 8].includes(month(s)) && leftSameTown(s) && !leftSame(s),
    topic: '친구',
    place: 'kitchen',
    who: 'me',
    face: 'uneasy',
    tone: 'listen',
    alarm: 'talk',
    title: '복도에서 다시 만난 그 애',
    // 초6 때 겪은 집은 중학교에서, 초5와 중1 때 겪은 집은 반이 갈린 뒤에 만난다.
    text: (s) =>
      (leftLast(s) ? '“{나}, 걔 우리 학교야.”' : '“{나}, 나 오늘 걔 봤어.”') +
      ' {아이}이/가 가방을 멘 채로 말했다. ' +
      leftGrade(s) +
      ' 때 자기를 놀리는 단톡방을 만든 애 얘기다. 오늘 복도에서 마주쳤는데 그 애가 먼저 고개를 돌렸다고 한다. ' +
      (leftLast(s) ? '반도 다르고 층도 달라서 여태 몰랐던 거다.' : '반이 갈린 뒤로는 얼굴 볼 일이 없어서 잊고 지냈단다.'),
    pick: [
      {
        say: '“너는 어떻게 하고 싶어?”라고 묻는다',
        mark: '묻기',
        fx: '신뢰+5 스스로+4 스트레스+4',
        face: 'home',
        then: '그 애를 마주치면 예전처럼 배가 아플 줄 알았는데 안 아팠단다. 그래도 내일부터는 그 애 반이 없는 쪽 계단으로 다니겠다고 한다. {친구}도 같이 돌아가 주기로 했다니 조금 안심이 된다.',
      },
      {
        say: '담임 선생님께 그때 일을 알려 둔다',
        mark: '정보', plain: true,
        fx: '스트레스-4 신뢰-5 체력-3 짜증-3',
        place: 'counsel',
        who: 'teacherMe',
        then: '선생님은 둘이 같은 조나 같은 동아리에 안 묶이게 살펴보겠다고 하셨다. 그런데 {아이}은/는 이제 선생님도 다 알게 된 거냐며 싫어했다. 그래 놓고 며칠 지나서는 선생님이 진짜 안 묶어 주시는 거냐고 슬쩍 물었다.',
      },
      {
        say: '더 묻지 않고 김치찌개를 끓인다',
        mark: '기다리기', only: 1,
        fx: '스트레스-5 신뢰+2 체력-4',
        place: 'dinner',
        who: 'me',
        face: 'home',
        then: '고기를 평소의 두 배로 넣었다. {아이}이/가 두 그릇째 먹으면서 말했다. “걔 키 하나도 안 컸더라.” 그 말에 같이 웃었는데 그날 {아이}은/는 방문을 열어 놓고 잤다. 단톡방 일로 힘들 때도 그렇게 자던 애라 신경이 쓰였다.',
      },
    ],
  },
  {
    id: 'w-left-class',
    chain: true,
    week: 1,
    // 초5나 중1 때 옆 동네 학교로 옮긴 집은 그 애와 같은 반이 될 수 없다.
    if: (s) => s.seen['a-left-out'] != null && ![1, 2, 8].includes(month(s)) && leftSameTown(s) && !leftSame(s) && !(leftMoved(s) && (!leftLast(s) || s.seen['w-left-bad'] > 45)),
    topic: '친구',
    place: 'room',
    who: 'me',
    face: 'quiet',
    tone: 'listen',
    alarm: 'talk',
    title: '그 애랑 같은 반이라는 말',
    text: (s) =>
      '{아이}이/가 사실은 걔랑 같은 반이라고 털어놨다. ' +
      leftGrade(s) +
      ' 때 {아이}을/를 놀리던 단톡방을 만든 애 얘기다. ' +
      (leftLast(s) ? '중학교에 들어가고' : '새 학년이 되고') +
      ' 여태 말을 안 한 거다. 왜 이제 말하냐고 했더니 “말하면 {나}이/가 또 울 것 같은 얼굴 할까 봐”라고 했다. 이번 주부터는 모둠까지 같다.',
    pick: [
      {
        say: '표정을 풀고 끝까지 듣는다',
        mark: '기다리기',
        fx: '신뢰+6 스트레스-3 체력-5',
        place: 'living',
        face: 'home',
        light: 'night',
        then: '그 애도 {아이}도 아직 서로 한마디도 안 했다고 한다. {아이}은/는 급식실에서 언제든 나갈 수 있게 문 옆자리에 앉는단다. 속이 상했지만 티를 안 내고 끝까지 들었다. 다 듣고 나니 {아이}이/가 그랬다. “이번엔 울 것 같은 얼굴 아니네.”',
      },
      {
        say: '담임 선생님께 모둠만 바꿔 달라고 한다',
        mark: '나서기',
        fx: '스트레스-7 신뢰-3 체력-3',
        place: 'classroom',
        who: 'child',
        then: '선생님은 이유를 길게 안 묻고 번호순으로 모둠을 다시 짜 주셨다. 새로 짝이 된 애가 {아이}한테 이름을 물어봤다고 한다. {아이}이/가 저녁 내내 그 애 얘기를 했다.',
      },
      {
        say: '그 애 집에 전화해 다짐을 받는다',
        mark: '나서기', only: -1,
        fx: '짜증-5 신뢰-7 스트레스+5',
        who: 'child',
        face: 'sulky',
        then: '그 애 엄마는 언제 적 얘기를 하시냐고 했다. 그 애는 {아이}한테 “너희 {나}, 아직도 그 얘기 해?”라고 했단다. {아이}은/는 별거 아닌 척 말했지만 속상해 보였다. 그 애랑 같이 하는 모둠 활동은 아직 두 주나 남았다.',
      },
    ],
  },
)

// ── 끝난 뒤 ──
// 끝 이야기를 고르고 몇 주 뒤에 흐르는 한 줄로 돌아온다. 큰일이 끝난 다음 달에도 그 일은 집에 조금 남아 있다.
afterBook['w-left-good'] = [
  { t: '저녁상에 앉으면 {아이}이/가 내 폰부터 엎어 놓는다. 이제는 폰이 울려도 그냥 밥을 먹는다. 밤에는 아직 방문을 열어 놓고 잔다.', w: 3, place: 'dinner', who: 'me', face: 'home', run: 'rest', light: 'night' },
  { t: '{친구}이/가 놀러 와서 꾸벅 인사를 했다. 저번에 고맙다고 보낸 문자 얘기는 안 꺼내고 저녁이나 든든히 먹여 보냈다.', w: 3, place: 'door', who: 'friend', face: 'shy', run: 'walk' },
  { t: '“단톡방 캡처 아직 있어?” {아이}이/가 또 물었다. 있다고 했더니 알았다고만 했다. 지우고 싶어지면 말해 달라고 했다.', w: 4, place: 'room', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
]
afterBook['w-left-bad'] = [
  { t: '{아이}이/가 그린 고양이 그림에 새 학교 애가 ‘잘 그린다’라고 써 줬다며 보여 줬다. 그래도 버스에서는 예전 학교 애들을 만날까 봐 모자를 눌러쓴다.', w: 3, place: 'paper', who: 'child', face: 'home', run: 'rest', if: leftThere },
  { t: '사서 선생님이 점심마다 {아이} 먹으라고 귤을 챙겨 주신다고 한다. 교실은 아직 불편한지 종이 치고 나서야 들어간다.', w: 3, place: 'library', who: 'child', face: 'quiet', run: 'rest', if: leftOnDays },
  { t: '{아이}이/가 상담실에서 하는 보드게임을 처음 이겼다고 자랑했다. 학교 얘기를 하면서 웃는 걸 오랜만에 봤다.', w: 3, place: 'counsel', who: 'child', face: 'home', run: 'rest', if: leftOnDays },
]
afterBook['w-left-hall'] = [
  { t: '{아이}이/가 이제 전에 단톡방에서 자기를 놀리던 애 반 앞으로도 다닌다. 돌아가면 지각할 것 같아서란다. 마주쳐도 서로 그냥 지나간다.', w: 3, place: 'hallway', who: 'child', face: 'quiet', run: 'walk', if: leftOnDays },
  { t: '전에 단톡방에서 놀림받은 일을 말씀드린 뒤로 담임 선생님이 {아이}을/를 볼 때마다 괜찮냐고 물으신단다. “한 번만 물어보시면 되는데.” {아이}은/는 좀 귀찮은 눈치다.', w: 3, place: 'room', who: 'child', face: 'sulky', run: 'rest', if: leftOnDays },
  { t: '“오늘 걔 또 봤어. 나 그냥 지나갔어.” 전에 단톡방에서 {아이}을/를 놀리던 애 얘기다. 그러고는 김치찌개는 언제 또 하냐고 물었다.', w: 3, place: 'dinner', who: 'me', face: 'home', run: 'talk', if: leftOnDays },
]
afterBook['w-left-class'] = [
  { t: '전에 {아이}을/를 놀리던 애랑 같이 하던 모둠 활동이 드디어 끝났다. {아이}은/는 집에 오자마자 교복을 입은 채로 저녁때까지 잤다. 두 주 동안 긴장을 많이 했을 거다.', w: 3, place: 'roomDay', who: 'child', face: 'sleepy', run: 'sleep', if: leftOnDays },
  { t: '새 모둠에서 만난 애가 급식을 같이 먹자고 했단다. 날마다는 아니어도 요즘은 같이 먹는 날이 더 많다.', w: 3, place: 'cafeteria', who: 'child', face: 'home', run: 'walk', if: leftOnDays },
  { t: '전에 {아이}을/를 놀리던 애 집에 내가 전화한 뒤로 {아이}이/가 학교 얘기를 잘 안 한다. 또 전화할까 봐 그러는 것 같아서 이제 안 그러겠다고 약속했다.', w: 3, place: 'dinner', who: 'me', face: 'uneasy', run: 'talk' },
]
afterBook['w-left-away'] = [
  { t: '새 학교 애들이 왜 전학 왔냐고는 안 묻고 예전 동네 얘기만 물어본다고 한다. {아이}은/는 떡볶이집 얘기만 실컷 해 주고 왔다.', w: 3, place: 'kitchen', who: 'me', face: 'quiet', run: 'talk', if: leftOnDays },
  { t: '선생님 책상 바로 앞에 앉던 {아이}이/가 자리를 옮겨 달라고 직접 말씀드렸다고 한다. 저렇게 알아서 잘하는데 내가 너무 걱정했나 싶다.', w: 3, place: 'classroom', who: 'child', face: 'home', run: 'rest', if: leftOnDays },
  { t: '전에 단톡방에서 겪은 일을 들어 준 새 학교 옆자리 애 이름이 {친구}이다/다. {아이}은/는 요즘 집에 오면 {친구}이랑/랑 한 얘기부터 해 준다.', w: 3, place: 'kitchen', who: 'me', face: 'shy', run: 'talk', if: leftOnDays },
]
