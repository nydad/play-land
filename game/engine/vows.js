'use strict'
// 이번 회차의 다짐. 2회차부터 냉장고에 두 장까지 붙인다. 화면은 vowcard.js 에 있다.
//   vows.book                 열두 가지 { name, rule, life, hard, says, last … }
//   vows.start(s, 이름표들)   고른 다짐을 붙이고, 짜 둔 시간표를 거기에 맞춘다
//   vows.shut(s, key, 고른 것)  이 집에서 못 붙이는 까닭. 붙일 수 있으면 빈 글
//   vows.on(s, key)           아직 안 깨진 그 다짐
//   vows.board(s, 저녁들)     추천 시간표를 다짐에 맞춘다(course.js 의 planBoard)
//   vows.mark(s, e, p)        이 보기를 고르면 어떻게 되나 { text, bad }. 상관없으면 null
//   vows.adds(s, '+live:1')   그 저녁을 넣으면 깨지나. 깨지면 단추에 붙일 꼬리표
//   vows.card(s, 고를 것)     계절 카드 { dir, role, board } 가 깨는 다짐과, 이번에 꼭 골라야 하는 다짐
//   vows.look(s)              시간표와 내 할 일을 보고 깨진 다짐을 적는다. 무엇이든 정한 자리에서 부른다
//   vows.chose(s, e, p, 말)   이야기에서 내가 고른 것
//   vows.week(s) vows.month(s)  한 주와 한 달을 닫을 때
//   vows.line(s, 줄 수)       다짐 때문에 생긴 일 한 줄. 할 말이 없으면 null
//   vows.state(s, v)          쪽지 밑에 적을 지금 형편
//   vows.record(s)            졸업 기록에 남길 것
//   vows.years(s, v)          몇 년을 지켰나. vows.prize(s, v) 이번 학년까지 지키면 2월에 받을 상
// 해마다 2월에 상을 하나 받고, 오래 지킬수록 커진다. 깨지면 그 상이 끊길 뿐 받은 것은 그대로고 깎이는 것도 없다.
const vows = (() => {
  const most = 2,
    tiredMost = 65,
    pushMost = 1,
    knowNeed = 5,
    yearOf = (turn) => Math.floor(turn / 12),
    count = (board) => lessonCount(board || []),
    // 그 학년에 그런 달이 있었나. 지금 보내는 계절도 친다.
    thisYear = (s, y, now, was) => (year(s) === y && s.seasonAt >= y * 12 && now(s)) || s.history.some((h) => yearOf(h.turn) === y && was(h)),
    couple = (s, y = year(s)) => thisYear(s, y, (z) => z.role === 'us', (h) => h.role === 'us'),
    rested = (s, y = year(s)) => thisYear(s, y, (z) => z.dir === 'easy', (h) => h.dir === 'easy'),
    // 집에서 저녁을 같이 먹을 수 없는 달. 기숙 학원에 간 재수생과 겨울 캠프다.
    noTable = (s) => s.repeatMode === 3 || atCamp(s),
    // 수능이 끝나면 계절을 정하지 않는다. 고3은 그 전 계절이 마지막 기회다.
    lastSeason = (s) => monthInSchool(s) >= (year(s) === 9 && !on(s, 'hired') ? 6 : 9),
    notKid = new Set(['직장', '부부', '할머니', '이웃', '명절', '돈']),
    // 시험지나 성적표를 앞에 두고 하는 이야기. 말로 찾으면 장래 희망이나 도시락 이야기까지 걸려서 하나씩 적는다.
    marksTales = new Set(
      'b-exam-low b-exam-mid b-table b-blank c-grade3 d-june d-laundry d-omr d-laugh e-june e-september g-first s-walkhome'.split(' '),
    )
  const pushes = (s, e, p) => p.mark === '밀기' && !notKid.has(e.topic) && !adultsOnly.has(castOf(s, e))
  // 이 보기를 고르고 난 뒤의 시간표. 저녁을 늘리는 보기에서만 본다.
  function boardAfter(s, p) {
    if (!/\+(academy|tutor|live)/.test(p.board || '')) return null
    const z = { ...s, board: [...s.board], flags: { ...s.flags } }
    changeBoard(z, boardOps(p))
    return z.board
  }
  const lessonName = (s, board) => slotName(s, board.find((k) => lessonKind(k)))
  const tooMany = (n) => `저녁 시간표에 학원과 과외가 ${['', '한', '두', '세', '네', '다섯', '여섯', '일곱'][n]} 번 들어갔어요.`

  // name 냉장고에 붙이는 말, rule 언제 깨지나, life 지키는 동안 달라지는 것
  // hard 어려움 1~3. 자동 부모로 집을 굴려서 쟀다(tests/rules.mjs 의 ‘다짐’)
  // says 지키는 동안 흐르는 줄 [초등, 중학교, 고등학교]. if 가 있으면 그럴 때만 나온다
  // last 끝까지 지킨 집의 마지막 장면
  const book = {
    two: {
      name: '학원은 일주일에 두 번까지',
      hard: 2,
      icon: 'calendar',
      rule: '저녁 시간표에 학원, 과외, 현강이 세 번 들어가면 깨져요.',
      life: '추천 시간표에 학원이 두 번까지만 나와요. 남는 저녁은 인강이나 혼자 공부예요.',
      seen: (s, board = s.board) => count(board) > 2 && tooMany(count(board)),
      state: (s) => `지금 일주일에 ${count(s.board)}번`,
      says: [
        { place: 'gate', who: 'moms', t: '{이웃} 엄마가 {아이}은/는 학원에 며칠 가냐고 물었다. 일주일에 두 번이라고 했더니 “그래도 괜찮아요?” 한다. 집에 와서 냉장고에 붙인 다짐을 한 번 더 읽었다.' },
        { place: 'fridge', who: 'child', face: 'giggle', t: '학원을 하나 더 알아볼까 했더니 {아이}이/가 냉장고에 붙은 다짐을 손가락으로 두드렸다. “두 번까지라며. {나}이/가 쓴 거잖아.”' },
        { place: 'meeting', who: 'moms', t: '학부모 모임에서 다들 학원을 네다섯 군데 보낸다고 했다. 나는 일주일에 두 번이라고 했다. 집에 오는 길에 하나 더 알아볼까 하다가 전단지를 도로 접었다.' },
      ],
      last: '졸업식 날 저녁에 ‘학원은 일주일에 두 번까지’를 냉장고에서 뗐다. 옆집은 네 군데를 보냈다고 했고 그때마다 불안했다. {아이}이/가 쪽지를 보더니 “덕분에 저녁은 집에서 많이 먹었네” 했다.',
    },
    none: {
      name: '학원 없이 키우기',
      hard: 3,
      icon: 'self',
      rule: '저녁 시간표에 학원, 과외, 현강이 한 번이라도 들어가면 깨져요.',
      life: '추천 시간표가 인강, 스터디, 혼자 공부로만 짜여요. 돈은 남고 성적은 늦게 올라요.',
      seen: (s, board = s.board) => count(board) > 0 && `저녁 시간표에 ${lessonName(s, board)}${particle(lessonName(s, board), '이/가')} 들어갔어요.`,
      state: () => '아직 학원에 안 다녀요',
      says: [
        { place: 'desk', who: 'child', face: 'home', t: '학교 앞에 노란 학원 차가 줄을 섰는데 {아이}은/는 혼자 걸어왔다. 같이 놀 애들이 다 학원에 갔다면서 문제집을 폈다.' },
        { place: 'desk', who: 'child', face: 'focus', t: '{아이}이/가 인강을 듣다가 모르는 문제를 들고 나왔다. 나도 몰라서 둘이 해설을 보며 한 시간을 붙들었다. 학원에 보냈으면 5분이면 됐을 것 같다.' },
        { place: 'classroom', who: 'child', face: 'home', t: '{아이}이/가 모르는 문제를 들고 교무실에 자주 간다고 한다. “학원 안 다니는 애가 나밖에 없어서 수학 선생님이 내 이름은 바로 외웠어.”' },
      ],
      last: '학원에 한 번도 안 보내고 졸업까지 왔다. {아이}이/가 다 푼 문제집을 묶는데 채점은 거의 다 내 글씨다. “{나}도 고생했어.” {아이}이/가 묶음 하나를 같이 들어 줬다.',
    },
    table: {
      name: '일주일에 한 번은 다 같이 저녁',
      hard: 1,
      icon: 'family',
      rule: '저녁 시간표에 ‘가족 저녁’이 한 번도 없이 한 달이 지나면 깨져요.',
      life: '추천 시간표에 ‘가족 저녁’이 늘 들어가요. 공부할 저녁은 하루 줄어요.',
      state: (s) => (noTable(s) ? '집에 올 때까지 쉬어요' : s.board.includes('family') ? '이번 달 시간표에 있어요' : '이번 달 시간표에 없어요'),
      says: [
        { place: 'dinner', who: 'family', face: 'giggle', t: '다 같이 저녁을 먹는 날이라 {아이}이/가 김밥을 말았다. 속이 옆으로 다 터졌는데 자기가 만 것부터 먹으라고 한다.' },
        { place: 'dinner', who: 'family', face: 'home', t: '다 같이 밥 먹기로 한 날인데 {아이}이/가 방에서 안 나와서 국을 두 번 데웠다. 나와서는 배고팠다면서 밥을 두 그릇 먹었다.' },
        { place: 'kitchenNight', who: 'child', face: 'home', t: '이 저녁에 학원을 하나 넣으면 딱 맞는데 냉장고에 붙은 다짐이 보였다. 그냥 찌개를 끓였다. 셋이 먹고 나니 {아이}이/가 설거지를 하겠다고 했다.' },
      ],
      last: '졸업할 때까지 일주일에 한 번은 다 같이 저녁을 먹었다. 이제 쪽지를 떼려는데 {아이}이/가 그냥 두라고 했다. “졸업해도 밥은 먹을 거잖아.”',
    },
    work: {
      name: '야근이랑 주말 일은 안 받기',
      hard: 2,
      icon: '시간',
      rule: '내가 할 일에서 ‘돈을 더 번다’를 고르거나 부업을 시작하면 깨져요.',
      life: '월급으로만 살아요. 통장이 비어도 일을 더 해서 메울 수 없어요.',
      seen: (s) => (s.role === 'work' ? '내가 할 일로 ‘돈을 더 번다’를 골라서 야근이 시작됐어요.' : on(s, 'moonlight') && '주말마다 하는 부업을 시작했어요.'),
      state: () => '월급으로만 살아요',
      says: [
        { place: 'office', who: 'boss', t: '박 부장이 토요일에 나올 수 있냐고 물었다. 집에 일이 있다고 했다. 토요일에는 {아이} 실내화를 빨고 낮잠을 잤다.' },
        { place: 'office', who: 'meOnly', t: '주말에도 나온 옆자리 사람은 이번 달에 40만 원을 더 받았다고 한다. 부러웠다. 나는 그 토요일에 {아이}이랑/랑 라면을 끓여 먹었다.' },
        { place: 'office', who: 'boss', t: '여섯 시에 가방을 들고 일어서니까 박 부장이 벽시계를 봤다. 나도 봤다. 저녁에 {아이} 방에 과일을 갖다 놓을 시간은 있었다.' },
      ],
      last: '야근이랑 주말 일을 한 번도 안 받고 졸업까지 왔다. 회사에서는 나를 여섯 시에 가는 사람으로 안다. {아이}이/가 앨범을 넘기다가 “토요일 사진에는 {나}이/가 다 있네” 했다.',
    },
    us: {
      name: '해마다 한 계절은 우리 부부 먼저',
      hard: 1,
      icon: 'heart',
      rule: '학년마다 한 번은 ‘우리 둘을 챙긴다’를 골라야 해요. 그 학년이 끝날 때까지 못 고르면 깨져요.',
      life: '해마다 한 계절은 아이 곁에 있는 일이나 돈 버는 일을 뒤로 미뤄야 해요.',
      due: (s) => year(s) < 10 && !couple(s),
      role: 'us',
      state: (s) => (year(s) > 9 ? '고3까지 다 지켰어요' : couple(s) ? '올해는 했어요' : lastSeason(s) ? '올해가 거의 끝나 가요' : '올해는 아직이에요'),
      says: [
        { place: 'riverBike', who: 'couple', if: (s) => s.role === 'us', t: '{짝}과/와 산책을 나왔다가 호떡을 세 개 샀다. 하나는 {아이} 거라고 해 놓고 걸으면서 둘이 다 먹었다.' },
        { place: 'door', who: 'child', face: 'home', if: (s) => s.role === 'us', t: '{짝}과/와 둘이 저녁을 먹으러 나가는데 {아이}이/가 “또 둘만 가?” 했다. 냉장고에 붙은 다짐을 가리켰더니 올 때 치킨을 사 오라고 한다.' },
        { place: 'living', who: 'couple', if: (s) => s.role === 'us', t: '{짝}과/와 영화를 보러 갔다가 둘 다 잤다. 집에 와서 줄거리를 맞춰 보는데 결말을 아는 사람이 없었다.' },
      ],
      last: (s) =>
        on(s, 'separate')
          ? '해마다 한 계절은 우리 둘부터 챙겼다. 그래도 지금은 따로 산다. 졸업식 날 {짝}이/가 꽃다발을 들고 먼저 와서 내 자리까지 맡아 놨다.'
          : '해마다 한 계절은 우리 둘부터 챙겼다. {아이}이/가 졸업하니 저녁에 둘만 남는 날이 많아졌는데 할 말이 안 떨어진다. {짝}이/가 다음 달에 걸을 길을 벌써 지도에 적어 놨다.',
    },
    marks: {
      name: '성적표 보고 다그치지 않기',
      hard: 1,
      icon: '국어',
      rule: '성적표 받은 날 그 자리에서 저녁 공부를 늘리거나, 시험지를 보고 아이를 몰아세우는 보기를 고르면 깨져요.',
      life: '점수가 떨어진 날에도 저녁 공부는 다음 계절이 올 때까지 못 늘려요.',
      pick: (s, e, p) => marksTales.has(e.id) && bondOf(p.fx) < 0 && 1,
      state: () => '아직 다그친 적이 없어요',
      says: [
        { place: 'kitchen', who: 'child', face: 'uneasy', t: '{아이}이/가 단원 평가 시험지를 반으로 접어서 내밀었다. 틀린 게 많았다. 화가 났는데 냉장고에 붙은 다짐이 보여서 저녁에 뭐 먹고 싶냐고만 물었다.' },
        { place: 'desk', who: 'child', face: 'home', t: '{아이}이/가 시험지를 식탁에 펴 놓고 들어갔다. 전에는 가방 맨 밑에 넣어 두고 안 꺼냈는데 요즘은 달라고 하기 전에 보여 준다.' },
        { place: 'kitchenNight', who: 'couple', if: (s) => !on(s, 'separate'), t: '{짝}이/가 모의고사 점수를 보고 한마디 하려다가 냉장고 쪽을 봤다. “…수고했다.” {아이}이/가 나중에 나한테 “{다른부모} 어디 아파?” 하고 물었다.' },
      ],
      last: '성적표를 스무 번 넘게 받는 동안 한 번도 소리를 안 질렀다. 속으로는 여러 번 질렀다. {아이}은/는 마지막 성적표도 제 손으로 들고 와서 보여 줬다.',
    },
    push: {
      name: '더 하라는 말은 딱 한 번만',
      hard: 2,
      icon: 'fast',
      rule: '아이한테 더 하라고 밀어붙이는 보기는 졸업할 때까지 한 번만 고를 수 있어요. 두 번째에 깨져요.',
      life: '성적이 빨리 오르는 보기를 두고도 못 고를 때가 있어요. 그 한 번을 언제 쓸지 정해야 해요.',
      pick: (s, e, p) => pushes(s, e, p) && 1,
      free: pushMost,
      state: (s, v) => (v.n ? '한 번을 벌써 썼어요' : '아직 한 번 남았어요'),
      says: [
        { place: 'desk', who: 'child', face: 'home', t: '{아이}이/가 문제집을 두 장 풀고 덮었다. 한 장만 더 풀라고 하려다가 말았다. 졸업할 때까지 딱 한 번 할 수 있는 말을 여기에 쓰기는 아깝다.' },
        { place: 'fridge', who: 'child', face: 'giggle', t: '“{나}, 요즘 왜 공부하라고 안 해?” {아이}이/가 물어서 냉장고에 붙은 다짐을 보여 줬다. {아이}이/가 “그럼 한 번은 하겠다는 거네” 했다.' },
        { place: 'hallway', who: 'moms', t: '{이웃} 엄마가 고등학생은 옆에서 잡아 줘야 한다고 했다. 그 말을 듣고 {아이} 방 앞까지 갔다가 물만 놓고 나왔다.' },
      ],
      last: (s, v) =>
        v?.n
          ? '더 하라고 밀어붙인 건 졸업할 때까지 딱 한 번이다. {아이}한테 언제였는지 기억하냐고 물었더니 그날 입은 옷까지 말했다.'
          : '더 하라고 밀어붙인 적이 한 번도 없다. {아이}이/가 졸업장을 받아 와서 “한 번쯤은 해도 됐는데” 하고 웃었다.',
    },
    wish: {
      name: '아이 부탁, 두 번에 한 번은 들어주기',
      hard: 2,
      icon: 'ask',
      rule: '계절마다 아이가 바라는 방향이 있어요. 두 번 이어서 안 들어주면 깨져요.',
      life: '한 번 안 들어줬으면 다음 계절에는 꼭 아이가 바라는 쪽으로 가야 해요.',
      seen: (s) => s.unheard >= 2 && '아이가 바라는 방향을 두 계절 이어서 안 들어줬어요.',
      state: (s) => (s.unheard ? '다음에는 꼭 들어줘야 해요' : '지난번에 들어줬어요'),
      says: [
        { place: 'living', who: 'child', face: 'sulky', if: (s) => s.unheard === 1, t: '이번 계절에는 {아이}이/가 하자는 대로 안 했다. {아이}이/가 달력을 세 장 넘기더니 ‘내 차례’라고 크게 적어 놨다.' },
        { place: 'kitchen', who: 'child', face: 'proud', if: (s) => !s.unheard, t: '{아이}이/가 바라는 대로 해 줬더니 저녁마다 오늘 뭘 했는지 먼저 말한다. 듣다 보면 노는 얘기가 반이다.' },
        { place: 'kitchenNight', who: 'child', face: 'home', if: (s) => !s.unheard, t: '{아이}이/가 하자는 대로 해 놓고 나는 밤에 몰래 다른 집 계획표를 찾아봤다. {아이}이/가 지나가다 보고 “벌써 후회해?” 했다.' },
      ],
      last: '아이 부탁을 두 번에 한 번은 꼭 들어줬다. 그래서 공부를 못 시킨 계절도 있었다. {아이}이/가 그때 왜 말을 들어줬냐고 물어서 냉장고에 붙은 쪽지를 보여 줬다.',
    },
    red: {
      name: '마이너스 통장 안 쓰기',
      hard: 3,
      icon: '현금',
      rule: '한 달이 끝날 때 통장이 0원 아래면 깨져요.',
      life: '돈이 모자랄 것 같으면 학원을 줄이거나 일을 더 해서 미리 채워야 해요.',
      closed: (s) => s.현금 < 0 && `${Math.abs(Math.round(s.현금)).toLocaleString('ko-KR')}만 원 마이너스로 한 달이 끝났어요.`,
      shut: (s) => s.현금 < 0 && '벌써 통장이 마이너스예요.',
      state: (s) => `지금 통장 ${s.현금 < 0 ? '−' : ''}${Math.abs(Math.round(s.현금)).toLocaleString('ko-KR')}만 원`,
      says: [
        { place: 'store', who: 'me', if: (s) => s.현금 < 500, t: '마트에서 고기를 들었다가 놓고 두부를 샀다. 월급날까지 통장이 0원 아래로 내려가면 안 된다. {아이}이/가 왜 또 두부냐고 물었다.' },
        { place: 'kitchenNight', who: 'couple', if: (s) => s.현금 < 1200 && !on(s, 'separate'), t: '{짝}과/와 이번 달에 나갈 돈을 종이에 적어 봤다. 외식을 한 번 빼니까 겨우 맞았다. {짝}이/가 그 종이를 다짐 옆에 붙였다.' },
        { place: 'bank', who: 'meOnly', t: '은행에서 마이너스 통장을 만들어 두라고 전화가 왔다. 필요 없다고 하고 끊었다. 그러고 나서 통장에 얼마 있는지 한 번 더 봤다.' },
      ],
      last: '졸업할 때까지 마이너스 통장을 한 번도 안 썼다. 못 사 준 것도 있다. {아이}이/가 “나 중학교 때 패딩 사 달라고 했었는데” 해서 이번 주말에 사러 가기로 했다.',
    },
    rest: {
      name: '해마다 한 계절은 푹 쉬게 하기',
      hard: 2,
      icon: 'rest',
      rule: '고2까지 학년마다 한 번은 ‘쉬엄쉬엄 간다’를 골라야 해요. 그 학년이 끝날 때까지 못 고르면 깨져요.',
      life: '해마다 세 달은 학원을 줄이고 쉬어요. 그동안 다른 아이들이 앞서가요.',
      due: (s) => year(s) < 9 && !rested(s),
      dir: 'easy',
      state: (s) => (year(s) > 8 ? '고2까지 다 지켰어요' : rested(s) ? '올해는 했어요' : lastSeason(s) ? '올해가 거의 끝나 가요' : '올해는 아직이에요'),
      says: [
        { place: 'room', who: 'child', face: 'sleepy', if: (s) => s.dir === 'easy', t: '토요일 열한 시인데 {아이}이/가 아직 잔다. 깨우러 갔다가 문을 도로 닫았다. 이번 계절은 쉬기로 했다.' },
        { place: 'living', who: 'child', face: 'home', if: (s) => s.dir === 'easy', t: '“다른 애들은 지금 다음 학기 거 한대.” {아이}이/가 소파에 누워서 말했다. 그래서 너도 할래 했더니 그건 아니란다.' },
        { place: 'fridge', who: 'couple', if: (s) => s.dir === 'easy' && !on(s, 'separate'), t: '고등학생이 쉬어도 되냐고 {짝}이/가 물어서 냉장고에 붙은 다짐을 보여 줬다. 다음 날 보니 그 밑에 {짝} 글씨로 ‘나도’라고 적혀 있었다.' },
      ],
      last: '고2까지 해마다 한 계절은 푹 쉬게 했다. 그때마다 남들보다 진도가 늦어졌다. {아이}한테 8년 동안 뭐가 제일 좋았냐고 물었더니 토요일에 아무도 안 깨운 거라고 했다.',
    },
    tired: {
      name: '아이가 지치기 전에 멈추기',
      hard: 2,
      icon: '피로',
      rule: `아이 피곤함이 ${tiredMost}을 넘으면 깨져요. 0부터 100까지 있어요.`,
      life: '피곤해 보이면 학원을 줄이거나 쉬는 저녁을 넣어야 해요. 시험 기간이 제일 어려워요.',
      weekly: (s) => s.피로 > tiredMost && `아이 피곤함이 ${Math.ceil(s.피로)}까지 올라갔어요.`,
      state: (s) => `지금 피곤함 ${Math.round(s.피로)}`,
      says: [
        { place: 'living', who: 'child', face: 'sleepy', t: '{아이}이/가 양치하다가 벽에 기대서 졸았다. 남은 숙제는 내일 아침에 하자고 하고 눕혔다.' },
        { place: 'room', who: 'child', face: 'uneasy', t: '밤 열한 시에 {아이} 방 불을 껐다. 두 문제만 더 풀겠다는데 그 말을 들어주면 열두 시가 된다. 어둠 속에서 “아, 진짜” 소리가 났다.' },
        { place: 'carsNight', who: 'child', face: 'sleepy', if: (s) => !dormTerm(s), t: '독서실 앞에서 차를 대고 기다리는데 {아이}이/가 한 시간 일찍 나왔다. “오늘은 여기까지만 할래.” 잘했다고 하고 시동을 걸었다.' },
      ],
      last: '{아이}이/가 지칠 것 같으면 하던 것도 그만하게 했다. 그래서 반도 안 푼 문제집이 책꽂이에 열 권쯤 남았다. {아이}이/가 깨끗하다면서 {이웃}한테 준다고 다 챙겼다.',
    },
    know: {
      name: '중학교 졸업까지 아이를 잘 알기',
      hard: 3,
      icon: 'bookmark',
      rule: `중3 2월까지 아이 성향 일곱 가지 가운데 다섯 가지를 알아내야 해요.`,
      life: '아이를 늘 똑같이 대하면 모르는 것이 그대로 남아요. 여러 방식으로 골라 봐야 해요.',
      closed: (s) => s.turn === 83 && natureCount(s) < knowNeed && `중3이 끝났는데 아이 성향을 ${['한 가지도 몰라요', '한 가지밖에 몰라요', '두 가지밖에 몰라요', '세 가지밖에 몰라요', '네 가지밖에 몰라요'][natureCount(s)]}.`,
      state: (s) => (natureCount(s) >= knowNeed ? '다섯 가지를 다 알아냈어요' : `지금 ${natureCount(s)}가지, ${knowNeed - natureCount(s)}가지 남았어요`),
      says: [
        { place: 'desk', who: 'me', t: '수첩에 {아이}이/가 뭘 하면 웃고 뭘 하면 입을 다무는지 적기 시작했다. 11년을 같이 살았는데 첫 장을 채우는 데 며칠이 걸렸다.', if: (s) => year(s) === 2 },
        { place: 'kitchen', who: 'child', face: 'giggle', if: (s) => year(s) < 7, t: '{아이}한테 요즘 제일 싫은 게 뭐냐고 물었다. “{나}이/가 지금처럼 수첩 들고 물어보는 거.” 그것도 적었다.' },
        { place: 'kitchenNight', who: 'couple', if: (s) => !on(s, 'separate'), t: '{짝}이/가 {아이}이/가 왜 화났는지 모르겠다고 했다. 나는 짐작이 갔다. 전에 적어 둔 수첩을 보여 줬더니 {짝}이/가 사진으로 찍어 갔다.' },
      ],
      last: '중학교를 졸업하기 전에 {아이} 성향을 다섯 가지 넘게 알아냈다. 그 수첩을 {아이}한테 보여 줬더니 다 맞는데 하나는 틀렸다고 한다. 뭐가 틀렸는지는 안 알려 준다.',
    },
  }
  // 해마다 받는 상이 어디로 가나. 다짐과 닿는 것으로 준다.
  const goods = { two: '꾸준', none: '스스로', table: '신뢰', work: '체력', us: '부부', marks: '신뢰', push: '의욕', wish: '신뢰', red: '부부', rest: '의욕', tired: '의욕', know: '신뢰' },
    // 이 학년까지만 지키면 끝나는 다짐
    ends = { know: 6, rest: 8 }
  for (const [key, v] of Object.entries(book)) v.key = key
  Object.setPrototypeOf(book, null)

  const mine = (s) => (s.vows || []).filter((v) => book[v.key]),
    // 다짐은 고3 졸업까지다. 재수하는 해에는 더 깨지지 않는다.
    live = (s) => (year(s) > 9 ? [] : mine(s).filter((v) => !v.broke)),
    onNow = (s, key) => live(s).find((v) => v.key === key) || null
  // 옛 저장에는 햇수가 없다. 붙인 학년부터 센다.
  const yearsOf = (s, v) => v.years ?? Math.max(0, yearOf(v.broke?.turn ?? s.turn) - Math.max(2, yearOf(v.from)))
  const worth = (s, v, n) => goods[v.key] + '+' + Math.min(9, book[v.key].hard + n)
  const prize = (s, v) => (v.broke || year(s) > (ends[v.key] ?? 9) ? '' : worth(s, v, yearsOf(s, v) + 1))
  // 학년이 끝날 때까지 지킨 다짐마다 상을 준다. 두 장이면 종이 한 장에 같이 적는다.
  function reward(s) {
    const rows = live(s)
      .map((v) => [v, prize(s, v)])
      .filter(([, fx]) => fx)
      .map(([v, fx]) => {
        v.years = yearsOf(s, v) + 1
        const got = applyEffects(s, fx).filter(([, n]) => n),
          next = prize({ ...s, turn: s.turn + 12 }, v)
        return `${quote(v)} ${v.years === 1 ? '1년 지켰다' : v.years + '년째 지켰다'}. ${got.length ? `${statName(s, got[0][0])}${particle(statName(s, got[0][0]), '이/가')} ${Math.max(1, Math.round(got[0][1]))} 올랐다.` : ''}${next && s.turn < 108 ? ` 내년에도 지키면 ${next.split('+')[1]}까지 올라간다.` : ''}`
      })
    if (rows.length) (s.papers ||= []).push({ kind: 'note', title: '올해도 지킨 다짐', text: tell(s, rows.join(' ')) })
  }
  const quote = (v) => `‘${book[v.key].name}’${particle(book[v.key].name, '을/를')}`
  function tear(s, v, why) {
    if (v.broke) return
    const years = yearsOf(s, v),
      lost = prize(s, v)
    v.years = years
    v.broke = { turn: s.turn, week: s.week, why }
    // 흐르는 화면이 이 종이를 먼저 펴서 보여 준다(flow.js 의 showSlips).
    s.papers = [{ kind: 'vow', key: v.key, why, years, lost }, ...(s.papers || [])]
    note(s, '다짐이 깨진 날', `‘${book[v.key].name}’${particle(book[v.key].name, '이/가')} 찢어졌다. ${why.replace(/어요\./g, '다.').replace(/예요\./g, '다.').replace(/몰라요\./, '몰랐다.')}`, 'fridge')
  }

  // 같이 붙이면 하나가 다른 하나를 그대로 품는 짝
  const twins = [['two', 'none']]
  function shut(s, key, chosen = []) {
    const no = book[key].shut?.(s)
    if (no) return no
    const twin = twins.find((t) => t.includes(key))?.find((k) => k !== key && chosen.includes(k))
    return twin ? `‘${book[twin].name}’${particle(book[twin].name, '과/와')} 같이 못 붙여요.` : ''
  }
  function start(s, keys = []) {
    s.vows = []
    for (const key of keys) if (book[key] && s.vows.length < most && !shut(s, key, s.vows.map((v) => v.key))) s.vows.push({ key, from: s.turn, broke: null, n: 0, years: 0, told: [] })
    s.flags.vowed = s.turn
    // 첫 계절을 정하기 전이다. 처음부터 짜여 있던 저녁 때문에 붙이자마자 찢어지지 않게 한다.
    if (s.vows.length) s.board = allowed(s, planBoard(s))
    return s.vows
  }

  // ── 시간표 ──
  // 학원이 넘치면 뒤에 적힌 것부터 인강, 스터디, 혼자 공부로 돌린다. 예체능은 집에서 하는 취미가 된다.
  // 골고루 하는 계절에는 공부하는 저녁을 네 번까지만 둔다. 학원만 다른 공부로 돌리면 힘주는 계절과 똑같은 시간표가 된다.
  function board(s, list, dir = '') {
    const keep = onNow(s, 'none') ? 0 : onNow(s, 'two') ? 2 : 9
    let out = list.slice(0, 7),
      room = keep
    if (count(out) > keep) {
      const ways = ['online', 'study', 'self'],
        first = [...out].sort((a, b) => b.startsWith('live') - a.startsWith('live')),
        kept = first.filter((k) => lessonKind(k)).slice(0, room)
      let i = 0
      out = out.map((k) => {
        if (!lessonKind(k)) return k
        const at = kept.indexOf(k)
        if (at >= 0) return kept.splice(at, 1)[0]
        return slotSubject(k) > 4 ? 'hobby:5' : ways[i++ % 3] + ':' + slotSubject(k)
      })
    }
    if (dir === 'balance' && keep < 9) {
      const works = (k) => slotSubject(k) != null && !k.startsWith('hobby')
      for (let i = out.length - 1; i >= 0 && out.filter(works).length > 4; i--) if (works(out[i]) && !lessonKind(out[i])) out[i] = 'rest'
    }
    if (onNow(s, 'table') && !noTable(s) && !out.includes('family')) {
      const spare = ['rest', 'self', 'online', 'study', 'hobby', 'tutor', 'academy'].map((t) => out.findLastIndex((k) => k.startsWith(t))).find((i) => i >= 0)
      if (out.length < 7) out.push('family')
      else out[spare] = 'family'
    }
    return out
  }

  // ── 고르기 전에 ──
  function mark(s, e, p) {
    if (!live(s).length) return null
    const next = boardAfter(s, p)
    let soft = null
    for (const v of live(s)) {
      const b = book[v.key]
      if (next && ['two', 'none'].includes(v.key) && b.seen(s, next)) return { text: '다짐이 깨져요', bad: true, key: v.key }
      if (v.key === 'work' && /(^|\s)moonlight/.test(p.flag || '')) return { text: '다짐이 깨져요', bad: true, key: v.key }
      if (b.pick?.(s, e, p)) {
        if ((v.n || 0) >= (b.free || 0)) return { text: '다짐이 깨져요', bad: true, key: v.key }
        soft = { text: '딱 한 번 할 수 있어요', bad: false, key: v.key }
      }
      const cost = -(readEffects(p.fx).find(([k]) => k === '현금')?.[1] || 0)
      if (v.key === 'red' && cost > 0 && s.현금 - cost < 0) return { text: '다짐이 깨질 수 있어요', bad: true, key: v.key }
    }
    return soft
  }
  // 이야기 말고 다른 자리에서 저녁을 늘리기 전에 묻는다. 깨지는 다짐이 있으면 단추에 붙일 말을 준다.
  const adds = (s, ops) => {
    const next = live(s).length && boardAfter(s, { board: ops })
    return next && live(s).some((v) => ['two', 'none'].includes(v.key) && book[v.key].seen(s, next)) ? '<em class="vw-tag">다짐이 깨져요</em>' : ''
  }
  // 계절 화면의 카드와 시간표. breaks 는 이대로 정하면 바로 찢어지는 것, need 는 이번에 안 고르면 올해가 끝나는 것이다.
  function card(s, { dir, role, board: nights, heard = null, tired } = {}) {
    const breaks = [],
      need = []
    for (const v of live(s)) {
      const b = book[v.key]
      if (nights && ['two', 'none'].includes(v.key) && b.seen(s, nights)) breaks.push(v.key)
      if (nights && v.key === 'table' && !noTable(s) && !nights.includes('family')) breaks.push(v.key)
      if (role === 'work' && v.key === 'work') breaks.push(v.key)
      if (v.key === 'wish' && s.unheard >= 1 && heard && !heard()) breaks.push(v.key)
      if (tired > tiredMost && v.key === 'tired') breaks.push(v.key)
      if (b.due?.(s)) {
        const picked = b.role ? role : dir
        if (picked && picked === (b.role || b.dir)) need.push(v.key)
        else if (picked && lastSeason(s)) breaks.push(v.key)
      }
    }
    return { breaks, need }
  }

  // 성적표 받은 날(examday.js). 그 자리에서 저녁 공부를 늘리는 단추에 붙일 말과, 늘렸을 때 찢는 자리.
  const nagTag = (s) => (onNow(s, 'marks') ? '<em class="vw-tag">다짐이 깨져요</em>' : '')
  function nag(s, sub) {
    const v = live(s).find((x) => x.key === 'marks')
    if (v) tear(s, v, `성적표를 받은 날 ${sub} 하는 저녁을 늘렸어요.`)
  }

  // ── 정한 자리에서 ──
  function look(s) {
    for (const v of live(s)) {
      const why = book[v.key].seen?.(s)
      if (why) tear(s, v, why)
    }
  }
  // 짝이나 아이가 알아서 한 일은 내 다짐과 상관없다.
  function chose(s, e, p, { title = '', say = '' } = {}) {
    for (const v of live(s))
      if (book[v.key].pick?.(s, e, p)) {
        v.n = (v.n || 0) + 1
        if (v.n > (book[v.key].free || 0)) {
          const name = String(title).replace(/[“”]/g, ''),
            what = String(say).replace(/[“”]/g, '')
          tear(s, v, `‘${name}’에서 ‘${what}’${particle(what, '을/를')} 골랐어요.${v.key === 'push' ? ' 더 하라고 한 것이 두 번째예요.' : ''}`)
        }
      }
    look(s)
  }
  function week(s) {
    look(s)
    for (const v of live(s)) {
      const why = book[v.key].weekly?.(s)
      if (why) tear(s, v, why)
    }
  }
  // 달을 닫을 때, 다음 달로 넘기기 전에 부른다.
  function monthEnd(s) {
    const y = year(s),
      closing = monthInSchool(s) === 11 || s.turn === 118
    for (const v of live(s)) {
      const b = book[v.key],
        why = b.closed?.(s)
      if (why) tear(s, v, why)
      else if (v.key === 'table' && !noTable(s) && s.turn > v.from && !s.board.includes('family')) tear(s, v, `${month(s)}월 한 달 동안 시간표에 가족 저녁이 한 번도 없었어요.`)
      else if (closing && b.due?.(s)) tear(s, v, `${grades[y]}이 끝날 때까지 ‘${b.role ? meRoles[b.role].name : childDirs[b.dir].name}’${b.role ? '를' : '를'} 한 번도 못 골랐어요.`)
    }
    // 고3은 1월에 한 해를 닫는다. 2월에 한 번 더 주지 않는다.
    if (closing && s.turn !== 119) reward(s)
  }

  // ── 지키는 동안의 한 줄 ── 학교급마다 하나씩, 세 달은 띄운다. 다른 줄이 없거나 하나뿐인 주에만 나온다.
  function line(s) {
    if (!live(s).length || s.hush > 0 || s.turn - (s.vowAt ?? START) < 4 || finished(s) || on(s, 'hired') || awayNow(s) || affairHeavy(s)) return null
    const st = Math.min(2, stage(s)),
      since = s.turn - [START, 48, 84][st]
    for (const v of live(s)) {
      const r = book[v.key].says[st]
      if (!r || v.told?.includes(st) || since < 3 + Math.floor(roll(s, 'vow/' + v.key + st, 0) * 8) || (r.if && !r.if(s))) continue
      if (/\{짝\}/.test(r.t) && on(s, 'separate')) continue
      ;(v.told ||= []).push(st)
      s.vowAt = s.turn
      return { act: 'vow', text: tell(s, r.t), out: null, day: null, key: '', place: r.place, who: r.who, face: r.face || '', run: 'talk', emote: '', light: '', moved: [] }
    }
    return null
  }
  const state = (s, v) => (v.broke ? `${stamp({ turn: v.broke.turn })}에 찢어졌어요` : year(s) > 9 ? '고3까지 다 지켰어요' : book[v.key].state(s, v))
  const last = (s, v) => tell(s, typeof book[v.key].last === 'function' ? book[v.key].last(s, v) : book[v.key].last)
  const record = (s) =>
    mine(s).map((v) => (v.broke ? { key: v.key, years: yearsOf(s, v), when: stamp({ turn: v.broke.turn }), why: v.broke.why } : { key: v.key, kept: true, last: last(s, v) }))
  return { book, most, mine, live, years: yearsOf, prize, worth, on: onNow, shut, start, board, mark, adds, nagTag, nag, card, look, chose, week, month: monthEnd, line, state, record, tiredMost }
})()
