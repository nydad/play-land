'use strict'
// 이어지는 일 둘: 학교 안 가는 아침(중1~고1), AI로 썼다는 의심(중3~고2). 모양은 affairs.js 맨 위에 적혀 있다.
// 학년에 따라 달라지는 말은 함수로 갈라 두었다. 줄(lines)의 자리는 저장에 번호로 남으니 새 줄은 맨 뒤에 붙인다.
{
  // 방학에도 큰일은 이어진다. 교실이 나오는 글과 방학 글을 갈라 둔다.
  const offSchool = (s) => isVacation(s) || schoolOut(s),
    inSchool = (s) => !offSchool(s),
    summer = (s) => isVacation(s) && month(s) !== 1
  // 많이 잦아든 집에는 더 나빠진 얘기가 오지 않는다.
  const stuck = (s, a) => a.heat >= 28,
    stuckAtSchool = (s, a) => inSchool(s) && a.heat >= 28,
    // 할머니가 일찍 오시는 집과 {짝}이/가 먼저 나서는 집을 가른다.
    coin = (s) => roll(s, 'w-skip/grandma', 0) < 0.45
  // 아침마다 배가 아픈 까닭은 셋이다. 첫날에는 배가 아프다는 말만 듣는다.
  //   unsure  저도 까닭을 모른다. 교실에 들어가는 것부터가 안 된다
  //   friend  같이 급식을 먹던 {상대}이/가 다른 애들하고 다녀서 교실에서 혼자 있다
  //   class   앞에 나가 문제를 못 풀고 서 있던 뒤로 또 시킬까 봐 무섭다
  const skipWhy = (s) => truthOf(s, 'skip'),
    bySkip = (unsure, friend, lesson) => (s) => ({ unsure, friend, class: lesson })[skipWhy(s)],
    // 까닭을 조금이라도 들은 뒤에 흐르는 줄
    skipHeard = (key) => (s) => skipWhy(s) === key && !!s.affair?.clues?.length
  // 그때가 몇 학년이었는지. 편지는 졸업할 때 읽는다.
  const gradeThen = (s, id, was) => (s.seen[id] == null ? was : grades[Math.floor(s.seen[id] / 12)])
  // 다른 배움터에 언제까지, 언제부터 다니는가. 학기 끝에 정하면 다음 학기, 겨울이면 그 학년 끝까지다. 조사까지 통째로 적는다.
  const nearEnd = (s) => [11, 12, 1, 2].includes(month(s)),
    leaving = (s) => year(s) === 6,
    restOf = (s) =>
      nearEnd(s) ? (leaving(s) ? '졸업할 때까지' : '학년이 끝날 때까지') : month(s) === 7 || summer(s) ? '2학기에는' : month(s) < 7 ? '여름방학까지' : '이번 학기에는'

  // 아직 안 본 이야기만 부른다. 벌써 본 이야기 때문에 뒤의 이야기가 방학 내내 막히지 않게 한다.
  const yet = (id, when, after = 2) => ({ id, after, if: (s, a) => s.seen[id] == null && when(s, a) }),
    home = (s, a) => offSchool(s) && a.heat >= 28,
    atHome = [yet('w-skip-grandma', home), yet('w-skip-couple', home)]
  // 못 막은 바로 그 학년인가. 새 학년이 되면 배움터 얘기는 끝난다.
  const sameYear = (s) => s.seen['w-skip-bad'] != null && Math.floor(s.seen['w-skip-bad'] / 12) === Math.floor(s.turn / 12),
    secondHalf = (s) => s.turn % 12 >= 6
  // 지금 작은 배움터에 다니는 중인가. 위의 restOf 와 같은 셈이다.
  const elsewhere = (s) => {
    if (!sameYear(s) || offSchool(s)) return false
    const m = month({ turn: s.seen['w-skip-bad'] })
    return [7, 8].includes(m) ? secondHalf(s) : m < 7 && m > 2 ? !secondHalf(s) : true
  }

  // 여름까지만 배움터에 다니고 2학기에 제 반으로 돌아간 집.
  const backInClass = (s) => sameYear(s) && secondHalf(s) && inSchool(s) && !elsewhere(s)

  // 7월은 시험이 끝나면 방학이라 새 일을 열지 않는다. 9월 중순이 지나서 열면 끝이 겨울방학 한가운데에 걸린다.
  const openMonth = (s) => [4, 5, 6].includes(month(s)) || (month(s) === 9 && s.week < 3)
  // 조짐은 터지기 서너 주 전부터 흐른다. span 과 months 는 조짐이 시작되는 때라서 위의 달보다 한 달씩 이르다.
  const omenMonth = (s) => [3, 4].includes(month(s)) || (month(s) === 5 && s.week < 2) || (month(s) === 8 && s.week < 2)

  affairs.skip = {
    name: '학교 안 가는 아침',
    who: 'child',
    open: 'w-skip-belly',
    // 고1 봄에는 야간 자율학습과 동아리를 정하는 이야기가 지나간 뒤에 온다.
    span: [['중1-3', '중3-8'], ['고1-4', '고1-5']],
    months: [3, 4, 5, 8],
    within: 'school',
    kind: 'self',
    shun: true,
    when: (s) => (s.omen?.id === 'skip' ? openMonth(s) : omenMonth(s)),
    truths: { unsure: 3, friend: 2, class: 2 },
    urge: (s) => s.스트레스 > 60 && s.열정 < 45,
    heat: 66,
    creep: 2.9,
    push: { 스트레스: 40, 열정: -34, 친구: -40, 신뢰: -22, 체력: -22 },
    help: { role: ['near'], dir: ['like', 'easy'] },
    aid: '‘아이 옆에 있어 준다’, ‘쉬엄쉬엄 간다’, ‘좋아하는 걸 밀어준다’를 고르면 빠지는 날이 줄어요.',
    why: '아침마다 학교에 못 가서 {아이} 의욕과 친구 사이가 매주 나빠진다. 옆에 있어 주거나, 쉬엄쉬엄 가거나, 좋아하는 걸 밀어주면 덜 빠진다.',
    hint: '{아이}이/가 아침마다 꾸물거렸다',
    signs: [
      { t: '{아이}이/가 아침밥을 두 숟갈 먹더니 배가 살살 아프다며 일어났다. 화장실에 다녀오라고 했더니 괜찮다고 그냥 나갔다.', place: 'kitchen', who: 'child', face: 'uneasy', run: 'rest', if: inSchool },
      { t: '일요일 저녁만 되면 {아이}이/가 말이 없어진다. 내일도 쉬는 날이면 좋겠다고 하길래 나도 그렇다고 하고 넘겼다.', place: 'dinner', who: 'me', face: 'quiet', run: 'talk', if: inSchool },
      { t: '{아이}이/가 이번 주에 보건실에 두 번 누워 있다 갔다고 학교에서 문자가 왔다. 집에 와서는 그런 말이 없었다. 물어보니 졸려서 그랬단다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', if: inSchool },
      { t: '{아이}이/가 교복을 다 입고도 침대에 앉아 있었다. 늦겠다고 세 번을 부르니까 그제야 나왔다. 신발을 신는 데도 오래 걸렸다.', first: true, place: 'roomDay', who: 'child', face: 'quiet', run: 'rest', if: inSchool },
      { t: '{아이}이/가 개학이 며칠 남았냐고 물었다. 어제도 묻고 그저께도 물었다. 달력을 보고 알려 줬더니 한숨을 쉬고 방에 들어갔다.', place: 'kitchen', who: 'child', face: 'quiet', run: 'talk', if: offSchool },
      { t: '개학하면 필요한 걸 사러 가자고 했더니 {아이}이/가 나중에 가자고 한다. 벌써 세 번째 미뤘다. 더워서 그러려니 하고 나 혼자 다녀왔다.', place: 'living', who: 'child', face: 'sulky', run: 'rest', if: offSchool },
    ],
    ask: {
      open: '“그냥, 학교가 좀 그래.” 뭐가 그러냐고 물으니 {아이}은/는 나중에 말하겠다고 했다. 별일 아니라고는 하는데 얼굴이 어두웠다.',
      shut: '“아무것도 아니야. 졸려서 그래.” {아이}은/는 이어폰을 도로 꽂았다. 잠은 잘 자냐고 더 물으려다가 짜증을 낼 것 같아 말았다.',
    },    say: {
      hot: ['“배 아파.”', '이불을 머리끝까지 덮었다', '“오늘은 말 시키지 마.”'],
      mid: ['“내일은 모르겠어.”', '옷장에 걸린 교복을 본다', '방문을 반만 열어 놨다'],
      ease: ['아침에 먼저 일어났다', '“배? 지금은 괜찮아.”', '책가방을 문 앞에 뒀다'],
    },
    lines: [
      { when: 'hot', if: inSchool, place: 'roomDay', who: 'me', face: 'quiet', run: 'sleep',
        t: '{아이} 방문을 열고 이름을 불러도 대답이 없다. 이불만 벽 쪽으로 조금 움직였다. 학교에서는 벌써 1교시가 시작됐을 시간이다.' },
      { when: 'hot', if: inSchool, place: 'door', who: 'child', face: 'uneasy', run: 'down',
        t: '교복을 다 입은 {아이}이/가 현관에 앉아서 신발을 신지도 벗지도 못하고 있었다. 결국 오늘도 결석이다.' },
      { when: 'hot', if: (s) => inSchool(s) && s.seen['w-skip-call'] != null, place: 'office', who: 'meOnly', run: 'phone', emote: '...',
        t: '회의 중에 {아이}이/가 오늘도 안 왔다고 담임 선생님 문자가 왔다. 어제랑 똑같은 답장을 쓰려니 선생님 뵐 낯이 없다.' },
      { when: 'hot', if: inSchool, place: 'room', who: 'child', face: 'uneasy', run: 'walk', light: 'night',
        t: '새벽 두 시에 {아이}이/가 책가방을 싸면서 내일은 꼭 간다고 했다. 그런데 아침이 되니 또 못 일어났다.' },
      { when: 'hot', place: 'shutDoor', who: 'meOnly', run: 'rest', light: 'night',
        t: '{아이} 방에 넣어 준 저녁을 밤에 도로 들고나왔다. 밥이 거의 그대로다. 이러다 병까지 날까 봐 걱정이다.' },
      { when: 'hot', if: (s) => skipWhy(s) === 'unsure', place: 'room', who: 'child', face: 'quiet', run: 'rest', emote: '...',
        t: '자는 줄 알고 들어갔더니 {아이}이/가 눈을 뜨고 있었다. “{나}, 나도 내가 왜 이러는지 몰라.” 그 말을 들으니 혼낼 마음이 없어졌다.' },
      { when: 'hot', if: inSchool, place: 'chat', who: 'meOnly', run: 'phone',
        t: '{친구}이/가 나한테 {아이} 많이 아프냐고 문자를 보냈다. 애들이 자꾸 물어본단다. {아이}한테 보여 줬더니 아직 답장하지 말라고 했다.' },
      { when: 'hot', if: inSchool, place: 'street', who: 'moms', run: 'talk', emote: '땀',
        t: '집 앞에서 만난 {이웃} 엄마가 {아이}은/는 오늘 학교 쉬는 날이냐고 물었다. 뭐라고 해야 할지 몰라 바쁜 척하고 지나왔다.' },
      { when: 'hot', if: inSchool, place: 'busStop', who: 'meOnly', run: 'ride',
        t: '출근하는 버스에 {아이}네 학교 교복을 입은 애들이 탔다. 떠드는 걸 보니 방에 누워 있는 {아이}이/가 생각나 속이 상했다.' },
      { when: 'hot', if: inSchool, place: 'kitchen', who: 'meOnly', run: 'walk', emote: '...',
        t: '점심시간에 집에 들렀더니 아침에 싸 둔 김밥이 그대로 있다. 방에서 게임 소리가 나다가 내가 들어가니 끊겼다. 화가 났지만 회사에 가야 해서 그냥 나왔다.' },
      { when: 'hot', place: 'shutDoor', who: 'couple', face: 'uneasy', run: 'talk',
        t: '{짝}이/가 {아이} 방문을 억지로라도 열까 하길래 말렸다. 둘이 문 앞에 서서 옥신각신하다가 회사에 늦었다.' },
      { when: 'hot', if: offSchool, place: 'room', who: 'me', face: 'quiet', run: 'sleep',
        t: '방학인데 {아이}은/는 낮에도 커튼을 치고 누워 있다. 커튼을 걷어 줬더니 학교는 언제부터 가냐고 물었다. 아직 멀었다고 해 줬다.' },
      { when: 'hot', if: offSchool, place: 'fridge', who: 'child', face: 'uneasy', run: 'walk',
        t: '{아이}이/가 냉장고에 붙은 학사 일정표를 뒤집어 놓았다. 학교에 다시 가는 날이 적혀 있어서 그런 것 같아 그냥 뒀다.' },
      { when: 'hot', if: offSchool, place: 'dinner', who: 'me', face: 'quiet', run: 'talk',
        t: '밥을 먹다가 교복을 세탁소에 맡기자고 했더니 {아이}이/가 먹다 말고 방으로 들어갔다. 괜히 밥 먹을 때 그 얘기를 꺼냈다.' },

      { when: 'mid', if: (s) => inSchool(s) && s.seen['w-skip-call'] != null, place: 'gate', who: 'child', face: 'uneasy', run: 'walk',
        t: '{아이}이/가 오늘은 3교시에 교실로 들어갔다고 담임 선생님이 알려 주셨다. 어제는 교문만 보고 돌아왔으니 그것만 해도 고맙다.' },
      { when: 'mid', if: inSchool, place: 'living', who: 'child', face: 'sleepy', run: 'down',
        t: '두 시에 집에 전화했더니 {아이}이/가 배가 아파서 조퇴했다고 한다. 그래도 오전에는 있다 왔으니 됐다고 생각하기로 했다.' },
      { when: 'mid', if: inSchool, place: 'room', who: 'me', face: 'uneasy', run: 'talk', light: 'night',
        t: '“애들이 왜 안 왔냐고 물으면 뭐라고 해?” {아이}이/가 자기 전에 물었다. 감기라고 하랬더니 “그건 벌써 세 번 썼어.” 한다.' },
      { when: 'mid', if: (s) => inSchool(s) && s.seen['w-skip-wee'] != null, place: 'counsel', who: 'child', face: 'quiet', run: 'rest',
        t: '교실은 못 가는 날에도 {아이}이/가 수요일 상담에는 간다. 오늘은 상담 선생님이랑 보드게임을 해서 이겼다고 자랑했다.' },
      { when: 'mid', if: (s) => skipWhy(s) === 'unsure', place: 'living', who: 'me', face: 'quiet', run: 'talk', light: 'night',
        t: '{아이}이/가 학교가 싫은 게 아니라 들어가는 게 안 된다고 했다. 꾀병인 줄 알고 몇 번 다그쳤던 게 생각났다.' },
      { when: 'mid', if: inSchool, place: 'door', who: 'friend', face: 'quiet', run: 'walk',
        t: '{친구}이/가 {아이} 몫의 학습지를 모아서 갖다줬다. 현관에서 둘이 5분쯤 떠들다 갔는데 {아이} 목소리가 오랜만에 컸다.' },
      { when: 'mid', place: 'room', who: 'me', face: 'home', run: 'sleep', light: 'night',
        t: '누워 있는 {아이} 옆에 앉아 있다가 내가 먼저 잠들었다. 깨니까 {아이}이/가 “{나} 코 골아” 했다. 오늘 {아이}이/가 처음 한 말이다.' },
      { when: 'mid', if: inSchool, place: 'kitchen', who: 'me', face: 'home', run: 'talk',
        t: '아침에 학교 가라는 말 대신 계란 몇 개 먹겠냐고 하면서 깨웠다. {아이}이/가 나와서 두 개를 먹고 도로 들어갔다. 먹기라도 하니 다행이다.' },
      { when: 'mid', if: inSchool, place: 'living', who: 'me', face: 'sleepy', run: 'sleep',
        t: '점심까지만 있다가 온 {아이}이/가 교복을 입은 채 소파에서 잠들었다. 저녁 여덟 시에 깨서 지금이 아침이냐고 물었다.' },
      { when: 'mid', place: 'peek', who: 'child', face: 'quiet', run: 'phone',
        t: '{아이}이/가 휴대폰으로 작년 반 단체 사진을 보고 있었다. 작년에는 깨우지 않아도 학교에 잘 다녔다. 그때 담임 선생님께 전화라도 드려 볼까 싶다.' },
      { when: 'mid', place: 'door', who: 'partner', face: 'quiet', run: 'walk',
        t: '{짝}이/가 출근하면서 {아이} 방에 대고 다녀온다고 했더니 안에서 “응” 소리가 났다. 그 한마디에 {짝}이/가 좋아하며 나갔다.' },
      { when: 'mid', if: inSchool, place: 'cafeteria', who: 'meOnly', run: 'rest',
        t: '점심을 먹는데 회사 후배가 {아이}은/는 학교 잘 다니냐고 물었다. 오늘도 못 갔는데 그냥 잘 다닌다고 했다. 밥이 잘 안 넘어갔다.' },
      { when: 'mid', if: offSchool, place: 'kitchen', who: 'child', face: 'home', run: 'rest',
        t: '방학이 되니 {아이}이/가 여덟 시에 일어나 밥도 다 먹고 배도 안 아프다고 한다. 좋으면서도 개학이 벌써 걱정이다.' },
      { when: 'mid', if: offSchool, place: 'street', who: 'friend', face: 'uneasy', run: 'walk',
        t: '{아이}이/가 {친구}과/와 영화를 보고 와서 말이 없다. {친구}이/가 방학 끝나면 학교에 올 거냐고 물었단다. 나도 그게 제일 궁금하다.' },
      { when: 'mid', if: offSchool, place: 'gate', who: 'me', face: 'quiet', run: 'walk', light: 'dusk',
        t: '저녁 산책을 하다가 {아이}이/가 먼저 학교 쪽으로 걸었다. 교문이 보이니까 길을 건너 버렸다. 그래도 자기 발로 거기까지 간 건 처음이다.' },

      { when: 'ease', if: inSchool, place: 'dinner', who: 'me', face: 'home', run: 'rest',
        t: '이번 주에 {아이}이/가 학교에 네 번 갔다. 하루 못 간 건 묻지 않았다. 저녁을 먹는데 주말에 어디라도 나가자고 {아이}이/가 먼저 말했다.' },
      { when: 'ease', if: inSchool, place: 'room', who: 'child', face: 'uneasy', run: 'walk',
        t: '아침에 {아이}이/가 또 배가 아프다고 해서 가 봤더니, 아프다면서도 교복 단추를 채우고 있었다. 말을 걸면 도로 누울까 봐 밥만 차렸다.' },
      { when: 'ease', if: inSchool, place: 'fridge', who: 'child', face: 'home', run: 'walk',
        t: '{아이}이/가 급식표를 보더니 오늘은 카레라며 나갔다. 카레 나오는 날은 배가 덜 아프다니 날마다 카레였으면 좋겠다.' },
      { when: 'ease', if: inSchool, place: 'classroom', who: 'child', face: 'school', run: 'rest',
        t: '{아이}이/가 2교시에 왔지만 칠판 당번은 끝까지 하고 갔다고 담임 선생님이 문자를 주셨다. {짝}한테도 얼른 보내 줬다.' },
      { when: 'ease', place: 'house:8', who: 'child', face: 'home', run: 'rest', light: 'dusk',
        t: '퇴근해 보니 {아이} 방 커튼이 열려 있었다. 몇 달 만에 해가 드니까 먼지가 다 보여서 둘이 청소를 했다.' },
      { when: 'ease', if: inSchool, place: 'room', who: 'child', face: 'quiet', run: 'walk', light: 'night',
        t: '일요일 밤에 {아이}이/가 책가방을 쌌다. 내일 아침에 어떨지는 저도 모른다고 한다. 못 가도 괜찮으니 일단 자라고 했다.' },
      { when: 'ease', place: 'room', who: 'child', face: 'sleepy', run: 'sleep', light: 'night',
        t: '{아이} 방 불이 열한 시에 꺼지더니 금방 코 고는 소리가 났다. 전에는 새벽까지 뒤척이던 애라 그 소리가 반가웠다.' },
      { when: 'ease', if: offSchool, place: 'house:4', who: 'child', face: 'home', run: 'walk',
        t: '학교에 다시 가려면 아직 멀었는데 {아이}이/가 실내화를 꺼내 빨았다. 갈 마음이 있기는 한 것 같아서 나도 교복을 세탁소에 맡겼다.' },
      { when: 'ease', if: offSchool, place: 'street', who: 'friend', face: 'home', run: 'walk',
        t: '{아이}이/가 {친구}이랑/랑 반 애 둘을 더 만나 놀다 왔다. 왜 학교에 안 왔냐고 묻는 애가 있었냐니까 “아니?” 하고 만다. 괜히 나만 걱정했다.' },
      // {상대}이/가 다른 애들하고 다니는 집
      { when: 'hot', if: (s) => inSchool(s) && skipHeard('friend')(s), place: 'library', who: 'child', face: 'quiet', run: 'rest',
        t: '학교에 간 날에도 {아이}은/는 급식을 안 먹고 도서실에 가 있었다고 한다. 집에 오자마자 밥을 두 그릇 먹는 걸 보니 마음이 안 좋았다.' },
      { when: 'mid', if: skipHeard('friend'), place: 'room', who: 'child', face: 'quiet', run: 'phone', light: 'night',
        t: '{아이}이/가 {상대}이랑/랑 찍은 사진을 지울까 하다가 그냥 뒀다고 한다. 싸운 것도 아닌데 왜 이렇게 됐는지 모르겠단다.' },
      { when: 'ease', if: (s) => inSchool(s) && skipHeard('friend')(s), place: 'cafeteria', who: 'friend', face: 'home', run: 'walk',
        t: '요즘은 {친구}이/가 교실 앞까지 와서 {아이}이랑/랑 같이 급식실에 간다. {상대}하고는 복도에서 만나면 인사만 한단다. 그 정도면 됐다고 한다.' },
      // 수업 시간에 시킬까 봐 무서운 집
      { when: 'hot', if: (s) => inSchool(s) && skipHeard('class')(s), place: 'desk', who: 'child', face: 'uneasy', run: 'write', light: 'night',
        t: '{아이}이/가 내일 배울 데를 밤늦게까지 미리 풀고 있었다. 선생님이 시킬까 봐 그런단다. 그러느라 두 시에 자고 아침에는 결국 못 일어났다.' },
      { when: 'mid', if: (s) => inSchool(s) && skipHeard('class')(s), place: 'classroom', who: 'child', face: 'uneasy', run: 'rest',
        t: '선생님들이 당분간 {아이}은/는 안 시키기로 하셨다고 한다. {아이}은/는 그것도 창피하다면서도 그날은 4교시까지 있다가 왔다.' },
      { when: 'ease', if: (s) => inSchool(s) && skipHeard('class')(s), place: 'dinner', who: 'me', face: 'home', run: 'talk',
        t: '오늘 수업 시간에 선생님이 불렀는데 {아이}이/가 모르겠다고 말했단다. 그냥 다음 사람한테 넘어갔다며 저도 어이가 없는지 웃었다.' },
    ],
    // 학교에 가야 하는 이야기는 개학할 때까지 기다린다. 그동안 말이 끊기지 않게, 집에서 벌어지는 두 이야기를 방학에 먼저 부른다.
    beats: [
      yet('w-skip-call', inSchool),
      ...atHome,
      yet('w-skip-wee', inSchool),
      ...atHome,
      yet('w-skip-grandma', (s, a) => stuck(s, a) && coin(s)),
      yet('w-skip-half', stuckAtSchool),
      ...atHome,
      yet('w-skip-days', (s, a) => inSchool(s) && a.heat >= 46),
      ...atHome,
      yet('w-skip-couple', stuck),
      yet('w-skip-days', stuckAtSchool),
      yet('w-skip-grandma', stuck),
    ],
    good: 'w-skip-good',
    bad: 'w-skip-bad',
    away: 'w-skip-away',
    min: 9,
    max: 13,
    // 못 막은 쪽은 여섯 달 뒤다. 2학기를 배움터에서 보낸 집도 새 학년에 이 종이를 받는다.
    later: { good: ['w-skip-mate', 3], bad: ['w-skip-card', 6] },
    // 날마다 교실에서 신나게 지내거나, 학교에 가겠다고 우기거나, 연애로 들뜨는 얘기는 이 아침과 어긋난다.
    clash: [
      'c-tshirt', 'c-dino', 'c-movies', 'c-festival', 'c-supervise', 'c-breakfast', 'c-peer', 'c-burger', 'c-gymclothes', 'c-tasks',
      'c-lunch', 'c-wake', 'c-examover', 'c-follow', 'c-scooter', 'c-studycafe', 'c-daypass', 'c-remark', 'c-flu', 'c-miyeok',
      'c-asknot', 'c-pads', 'c-contact', 'c-justkids', 'c-may2', 'c-interview', 'f-hangup', 'f-question', 'f-date', 'f-gloves',
      'f-eraser', 'f-dinnerguest', 'f-apprentice', 'h-buddy', 'h-near-2', 'h-nap', 'h-jump',
      'b-pimple', 'b-iron', 'b-reply', 'b-gyosaeng', 'b-homework', 'b-manual', 'b-photos340', 'b-bike', 'b-demerit', 'b-bookshelf',
      'b-marry', 'b-dayoff', 'b-checkup', 'b-wronged', 'b-witness', 'b-flu5', 'b-pants', 'b-phish', 'b-skipmeal', 'f-informant',
      'c-nowadays', 'c-dropout', 'c-twopoints', 'g-near', 'g-ride', 'g-far', 'g-lab', 'g-doze',
    ],
    // 배가 아프다는 말이나 지각을 가볍게 넘기는 글은 이 집에 안 맞는다.
    skips: ['b-pimple', 'b-marry', 'c-dropout'],
    mute: /배가 아|배 아|꾀병|지각|학교에 안/,
    scar: ['아직 힘든 아침', '{아이}이/가 아직 아침마다 배가 아파요. ‘아이 옆에 있어 준다’나 ‘쉬엄쉬엄 간다’를 고르면 나아져요.'],
    wake: {
      good: [
        { t: '아침마다 배가 아파 학교에 못 가던 {아이}이/가 오늘은 배를 문지르면서도 밥을 먹고 나갔다. 교실에 들어왔다고 문자까지 보내 줬다.', place: 'kitchen', who: 'child', face: 'home', run: 'walk', if: inSchool },
        { t: '알람이 울리고 바로 {아이} 방에서 커튼 걷는 소리가 났다. 한동안 아침마다 방문 앞에 서 있었는데 요즘은 부엌에서 밥만 한다.', place: 'shutDoor', who: 'meOnly', face: 'home', run: 'walk', if: inSchool },
        { t: '{친구}이/가 아침에 오늘 오냐고 전화했다. {아이}은/는 양말을 신으면서 벌써 가고 있다고 했다. 아직 집인데 거짓말도 잘한다.', place: 'door', who: 'child', face: 'home', run: 'phone', if: inSchool },
        { t: '밥을 먹던 {아이}이/가 배를 문지르길래 또 학교에 못 가던 때처럼 아픈가 싶어 깜짝 놀랐다. 많이 먹어서 배부른 거라고 한다.', place: 'dinner', who: 'me', face: 'giggle', run: 'rest' },
        { t: '{아이}이/가 개학이 며칠 남았냐고 물어서 가슴이 철렁했다. 그런데 실내화를 빨아야 해서 물어본 거였다. 둘이 같이 빨아서 널었다.', place: 'house:8', who: 'child', face: 'home', run: 'rest', if: offSchool },
      ],
      // 배움터에 다니는 집, 반으로 돌아간 집, 고등학교에 간 집의 줄이 섞여 있다. 저마다 제 줄만 차례대로 본다.
      bad: [
        { t: '학교 대신 다니는 배움터 앞에 {아이}을/를 내려 줬다. 배를 한 번 문지르기는 했어도 잘 들어갔다. 안 보일 때까지 차에서 기다렸다.', place: 'carFront', who: 'child', face: 'uneasy', run: 'walk', if: elsewhere },
        { t: '세탁소에서 찾아온 교복이 비닐도 안 벗긴 채 옷장에 걸려 있다. {아이}이/가 볼 때마다 속상할 것 같아 안 보이는 데로 옮겨 줬다.', place: 'room', who: 'child', face: 'quiet', run: 'walk', if: (s) => sameYear(s) && (elsewhere(s) || offSchool(s)) },
        { t: '학교 대신 다니는 배움터는 {아이}까지 모두 아홉 명이다. 오늘은 거기서 빵을 구웠다며 싸 왔다. 좀 탔는데 {아이}이/가 옆에서 쳐다봐서 다 먹었다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', if: elsewhere },
        { t: '배움터에 다니던 {아이}이/가 여름방학이 끝나고 원래 학교로 돌아갔다. 첫날은 4교시까지 있다가 왔다. 다 채우지는 못했어도 애썼다고 해 줬다.', place: 'classroom', who: 'child', face: 'uneasy', run: 'rest', if: backInClass },
        { t: '{친구}이/가 반 애들끼리 놀러 간 사진을 보내면서 다음에는 같이 가자고 했단다. {아이}은/는 뭐라고 답할지 저녁 내내 고민했다.', place: 'chat', who: 'child', face: 'quiet', run: 'phone', if: (s) => sameYear(s) && !backInClass(s) },
        { t: '원래 학교로 돌아간 {아이}이/가 점심만 먹고 조퇴했다. 배가 아팠냐고 물으니 아니, 그냥 힘들어서 왔다고 한다. 그렇게 말해 주니 차라리 낫다.', place: 'paper', who: 'child', face: 'home', run: 'rest', if: backInClass },
        { t: '집 앞에서 만난 {이웃} 엄마가 학교 잘 다니냐고 묻자 {아이}이/가 요즘은 배움터에 다닌다고 먼저 대답했다. 뭐라고 둘러댈지 고민하던 나보다 애가 더 씩씩하다.', place: 'street', who: 'moms', face: 'quiet', run: 'talk', if: elsewhere },
        { t: '고등학교에 간 첫 주에 {아이}이/가 하루도 안 빠졌다. 금요일에는 긴장이 풀렸는지 저녁 여섯 시부터 잤다. 밥은 깨면 먹이려고 덮어 뒀다.', place: 'room', who: 'child', face: 'sleepy', run: 'sleep', if: (s) => s.turn === 84 },
        { t: '학교에 못 가던 때부터 {아이}은/는 일요일 밤이면 늦게까지 못 잔다. 내일 어떨지 걱정돼서 나도 같이 못 잔다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
        { t: '새 학년 첫 주에 {아이}이/가 하루도 안 빠졌다. 금요일에는 학교에서 오자마자 교복을 입은 채로 잤다. 깨면 먹이려고 밥을 덮어 뒀다.', place: 'room', who: 'child', face: 'sleepy', run: 'sleep', if: (s) => s.turn % 12 === 0 && s.turn !== 84 && !sameYear(s) },
      ],
      moved: [
        { t: '{아이}이/가 새 학교 교문 앞에서 속으로 서른까지 세고 들어갔다고 했다. 얼마나 떨렸을까 싶어 저녁에 좋아하는 반찬을 해 줬다.', place: 'gate', who: 'child', face: 'uneasy', run: 'walk', if: inSchool },
        { t: '새집에서는 {아이} 방이 현관 바로 옆이다. 문고리에 걸어 둔 새 교복을 볼 때마다 이번에는 제발 괜찮았으면 좋겠다.', place: 'door', who: 'child', face: 'quiet', run: 'walk' },
      ],
    },
    season: {
      hot: [
        '아침 일곱 시마다 {아이} 방문 앞에 서서 오늘은 일어날까 기다린다. 오늘도 문은 안 열렸다. 학교는 한 시간 뒤에 시작하는데 깨워야 할지 말아야 할지 모르겠다.',
        '아침마다 배가 아파서 {아이}이/가 학교에 못 간 지 이 주가 됐다. 현관에 운동화가 그대로 있다. 출근하면서 그걸 볼 때마다 마음이 무겁다.',
      ],
      mid: [
        '{아이}은/는 일주일에 이틀은 학교에 가고 3일은 못 간다. 밤마다 교복은 꺼내 놓는데 아침이 돼 봐야 안다. 나도 휴대폰 알람보다 먼저 깬다.',
        '아침마다 배가 아프다던 {아이}이/가 현관까지 나왔다. 신발을 신고 10분을 앉아 있다가 도로 벗었다. 재촉하지 않기로 했지만 속은 탄다.',
      ],
      ease: [
        '아침에 {아이}이/가 먼저 나와 밥을 먹는 날이 늘었다. 배를 문지르는 버릇은 아직 남았다. 아는 척하면 부담스러울까 봐 계란이나 하나 더 부쳐 준다.',
        '학교에 못 가던 {아이}이/가 요즘은 가는 날이 더 많다. 어제는 교실 창문이 안 닫혀서 추웠다는 얘기를 했다. 별 얘기도 아닌데 듣고 있으니 좋았다.',
      ],
    },
    photo: ['“어젯밤에는 학교 꿈을 안 꿨어.”', '“방학에는 배가 한 번도 안 아팠어. 이상하지?”'],
    stage: '합창 대회에서 맡을 일을 하나씩 적어 내라고 한다. {아이}이/가 신청서를 냉장고에 붙였다. “그날 내가 학교에 있을지부터 모르겠어.”',
    letter: {
      good: (s) => gradeThen(s, 'w-skip-belly', '중3') + ' 때 학교 못 가던 아침마다 나 안 자고 이불 속에 있었어. {나}이/가 방문 앞까지 왔다가 그냥 가는 발소리, 나 그거 다 들었어. 그래서 다음 날은 양말이라도 신어 봤어.',
      bad: (s) => gradeThen(s, 'w-skip-belly', '중3') + ' 때 못 간 학교가 아직도 꿈에 나와. 꿈에서도 교문 앞이야. 그런데 요즘은 꿈에서 {나}이/가 옆에 서 있어.',
    },
  }

  affairStories.push(
    {
      id: 'w-skip-belly',
      chain: true,
      big: true,
      topic: '학교',
      place: 'roomDay',
      who: 'me',
      face: 'quiet',
      tone: 'awkward',
      alarm: 'bell',
      title: '3일째 배가 아프단다',
      text: '{아이}이/가 월요일 아침에 배가 아프다고 해서 학교를 쉬게 했다. 화요일에는 병원에도 갔는데 이상이 없다고 했고 저녁밥도 잘 먹었다. 그런데 수요일인 오늘 아침에도 이불을 턱까지 올리고 배가 아프다고 한다. 출근 시간은 다 됐는데 어떻게 해야 할지 모르겠다.',
      pick: [
        {
          say: '오늘도 쉬게 하고 나도 회사를 쉰다',
          mark: '함께',
          fx: '신뢰+5 스트레스-5 체력-4 꾸준-5',
          heat: -6,
          who: 'me',
          place: 'kitchen',
          then: '박 부장한테 하루 쉬겠다고 문자를 보냈다. {아이}은/는 벽을 보고 누워 있다가 점심에 나와서 죽을 반 그릇 먹었다. 오후에는 옆에 와 앉아서 텔레비전도 봤다. 같이 있으니 애 얼굴은 좀 나아졌다. 저녁에 박 부장한테서 내일은 나올 수 있냐고 답장이 왔다.',
        },
        {
          say: '“이제 일어나” 하고 이불을 걷는다',
          mark: '밀기',
          fx: '꾸준+8 체력+3 신뢰-4 스트레스+4',
          heat: 7,
          face: 'sulky',
          then: '이불을 걷으니 {아이}이/가 교복을 다 입고 누워 있었다. 입기는 했는데 더는 못 움직이겠다고 했다. 차에 태워 교문 앞에 내려 줬고 그날은 6교시까지 있다가 왔다. 이제 됐나 했더니 다음 날은 방문을 잠가 버렸다.',
        },
        {
          say: '방바닥에 앉아 언제부터 아팠는지 묻는다',
          mini: 'talk',
          mark: '묻기',
          fx: '신뢰+6 정보+3 스트레스+3 짜증+4',
          heat: -4,
          tone: 'listen',
          clue: {
            unsure: '{아이}은/는 교복만 입으면 배가 아픈데 까닭은 모르겠다고 한다.',
            friend: '{아이}은/는 점심시간이 제일 싫다고 한다.',
            class: '{아이}은/는 수업 시간에 이름이 불릴까 봐 싫다고 한다.',
          },
          then: bySkip(
            '대답이 없어서 그냥 옆에 앉아 있었다. 출근 시간이 지나서야 {아이}이/가 교복만 입으면 배가 아프다고 했다. 새 학기 되고부터 그랬단다. 그걸 여태 혼자 참고 있었다. 회사에는 열 시에 들어갔다.',
            '대답이 없어서 그냥 옆에 앉아 있었다. 출근 시간이 지나서야 {아이}이/가 점심시간이 제일 싫다고 했다. 급식이 맛없냐고 물으니 고개만 저었다. 그걸 여태 혼자 참고 있었다. 회사에는 열 시에 들어갔다.',
            '대답이 없어서 그냥 옆에 앉아 있었다. 출근 시간이 지나서야 {아이}이/가 선생님이 자기를 부를까 봐 싫다고 했다. 어느 수업이냐고 물으니 다 그렇단다. 그걸 여태 혼자 참고 있었다. 회사에는 열 시에 들어갔다.',
          ),
        },
      ],
    },
    {
      id: 'w-skip-call',
      chain: true,
      topic: '학교',
      place: 'office',
      who: 'meOnly',
      tone: 'call',
      alarm: 'phone',
      form: 'call',
      title: '교문 앞에서 돌아간 {아이}',
      lines: [
        ['담임 선생님', '{아이}이/가 아직 안 와서 전화드렸어요. 오늘도 배가 아픈가요?'],
        ['나', '네? 아까 교복 입고 나갔는데요.'],
        ['담임 선생님', '교문 앞에서 돌아가는 걸 봤다는 애가 있어서요.'],
      ],
      text: '{아이}이/가 배가 아프다며 학교를 빠진 게 오늘까지 여덟 번이다. 오늘은 간 줄 알고 마음 놓고 출근했다. 선생님은 그동안 결석한 까닭을 뭐라고 적으면 좋을지도 물으신다.',
      pick: [
        {
          say: '학교로 찾아가서 다 말씀드린다',
          mark: '나서기',
          fx: '정보+5 신뢰-5 체력-4',
          heat: -8,
          place: 'counsel',
          who: 'teacherMe',
          clue: {
            unsure: '담임 선생님이 보기에는 친구나 공부에 아무 문제가 없다.',
            friend: '같이 급식을 먹던 {상대}이/가 요즘 다른 애들하고 다닌다.',
            class: '{아이}은/는 앞에 나가 문제를 푸는 날에 주로 빠졌다.',
          },
          then: bySkip(
            '선생님이 보여 주신 출석표를 보니 월요일은 거의 다 빠졌다. 친구들하고는 잘 지내서 선생님도 까닭을 모르겠다고 하셨다. 우선 학교 상담실에서 상담을 받기로 했다. {아이}은/는 왜 자기 없는 데서 자기 얘기를 하냐고 싫어했다.',
            '선생님은 {아이}이/가 요즘 급식을 혼자 먹는다고 하셨다. 같이 먹던 {상대}이/가 다른 애들하고 다닌단다. 나는 급식을 누구랑 먹는지 물어본 적도 없었다. 우선 학교 상담실에서 상담을 받기로 했다. {아이}은/는 왜 자기 없는 데서 자기 얘기를 하냐고 싫어했다.',
            '선생님은 {아이}이/가 지난달에 앞에 나갔다가 문제를 못 풀고 오래 서 있었다고 하셨다. 그 수업이 든 날에 자꾸 빠졌단다. 우선 학교 상담실에서 상담을 받기로 했다. {아이}은/는 왜 자기 없는 데서 자기 얘기를 하냐고 싫어했다.',
          ),
        },
        {
          say: '“아파서 그런 걸로 적어 주세요”',
          mark: '쉬게', plain: true,
          fx: '스트레스-7 신뢰+3 꾸준-4 짜증+3',
          heat: 7,
          place: 'clinic',
          who: 'me',
          then: '그러려면 병원에서 떼 온 종이가 있어야 한다고 하셨다. 동네 의원에 또 갔더니 배에는 이상이 없다면서 진료 확인서를 떼어 주셨다. 결석은 아파서 빠진 걸로 적혔지만 아침이면 똑같이 못 간다. 배가 문제가 아니라는 건 나도 안다.',
        },
        {
          say: '집에 가서 왜 돌아왔는지 {아이}에게 묻는다',
          mark: '묻기',
          fx: '신뢰+5 스트레스+4 체력-3',
          heat: -5,
          place: 'room',
          who: 'me',
          face: 'uneasy',
          tone: 'listen',
          clue: {
            unsure: '{아이}은/는 가려고 해도 교문 앞에서 다리가 안 움직인다고 한다.',
            friend: '{상대}이/가 {아이}을/를 보고도 그냥 들어가 버렸다고 한다.',
            class: '{아이}은/는 앞에 나가 문제를 풀라고 할까 봐 돌아왔다고 한다.',
          },
          then: bySkip(
            '“종 치니까 애들이 다 뛰었어. 나도 뛰면 되는데 다리가 안 움직였어.” 그러고는 놀이터 미끄럼틀 밑에 앉아 있다가 내가 출근한 뒤에 집에 왔다고 한다. 거기 혼자 앉아 있었을 걸 생각하니 화를 낼 수가 없었다.',
            '“{상대}이/가 앞에 가고 있었어. 나 보고도 그냥 들어가더라.” 그러고는 놀이터 미끄럼틀 밑에 앉아 있다가 내가 출근한 뒤에 집에 왔다고 한다. 거기 혼자 앉아 있었을 걸 생각하니 화를 낼 수가 없었다.',
            '“오늘도 나와서 풀라고 할 것 같았어.” 지난번에 못 풀고 서 있는데 애들이 다 봤단다. 놀이터 미끄럼틀 밑에 앉아 있다가 내가 출근한 뒤에 집에 왔다고 한다. 혼자 그러고 있었을 걸 생각하니 화를 낼 수가 없었다.',
          ),
        },
      ],
    },
    {
      id: 'w-skip-wee',
      chain: true,
      topic: '학교',
      place: 'counsel',
      who: 'teacherMe',
      face: 'uneasy',
      tone: 'listen',
      alarm: 'calendar',
      title: '새벽 네 시까지 못 자는 {아이}',
      text: (s) =>
        '아침마다 학교에 못 가는 {아이}을/를 데리고 학교 상담실(위클래스)에 갔다. 선생님이 잠은 잘 자냐고 물으시니 {아이}이/가 새벽 네 시까지 못 잔다고 했다. 누워서 교실까지 들어가는 연습을 머릿속으로 한단다. ' +
        `나는 ${on(s, 'phone') ? '휴대폰을 보느라' : '딴짓을 하느라'} 늦게 자는 줄 알고 혼만 냈다.`,
      pick: [
        {
          say: '선생님과 {아이}만 두고 나온다',
          mark: '맡기기', only: 1,
          fx: '스스로+4 스트레스-5 신뢰-5',
          heat: -8,
          place: 'hallway',
          who: 'meOnly',
          then: '복도에서 기다리는데 안에서 {아이}이/가 웃는 소리가 났다. 얼마 만에 듣는 건지 모르겠다. 무슨 얘기를 했냐고 물으니 비밀이라고 한다. 좀 서운했지만 더 안 물었다. 교실에는 아직 못 들어가도 수요일마다 상담은 받기로 했다.',
          by: { class: { heat: -6 } },
        },
        {
          say: '“어떤 연습인지 들려줄래?”',
          mark: '묻기',
          fx: '신뢰+7 스트레스+4 체력-3',
          heat: -4,
          who: 'me',
          clue: {
            unsure: '{아이}은/는 연습을 해 봐도 교실 뒷문을 여는 데서 늘 막힌다.',
            friend: '{아이}은/는 급식실에서 앉을 자리가 없을까 봐 걱정한다.',
            class: '{아이}은/는 모르겠다는 말을 어떻게 할지 밤마다 생각한다.',
          },
          then: bySkip(
            '“뒷문을 열면 애들이 다 쳐다봐. 왜 안 왔냐고 물어봐. 그럼 뭐라고 하지?” {아이}은/는 밤마다 거기서 막힌다고 했다. 집에 오는 차에서 둘이 뭐라고 대답할지 지어 봤는데 쓸 만한 게 없었다. 그래도 밤마다 무슨 생각을 하느라 못 자는지는 알았다.',
            '“급식실에 가면 어디 앉아야 돼? {상대} 옆에는 다른 애들이 앉는데.” {아이}은/는 밤마다 거기서 막힌다고 했다. 집에 오는 차에서 같이 앉을 만한 애를 하나씩 꼽아 봤는데 둘뿐이었다. 그래도 왜 못 가는지는 이제 좀 알겠다.',
            '“선생님이 나와서 풀어 보래. 모르면 뭐라고 해?” {아이}은/는 밤마다 거기서 막힌다고 했다. 그냥 모르겠다고 하면 되지 않냐니까 그 말이 안 나온단다. 별거 아닌 줄 알았는데 {아이}한테는 큰일이었다.',
          ),
        },
        {
          say: '병원에도 가 봐야 하는지 여쭤본다',
          mark: '정보', plain: true,
          fx: '정보+4 스트레스-4 현금-16 짜증+4',
          heat: -8,
          by: { friend: { heat: -4 }, class: { heat: -4 } },
          place: 'clinic',
          who: 'me',
          then: '선생님이 청소년을 보는 정신건강의학과 세 곳을 적어 주셨는데 제일 빠른 데가 한 달 뒤였다. {아이}이/가 “나 어디 고장 난 거야?” 하고 물어서, 감기 걸리면 내과 가는 거랑 똑같다고 말해 줬다. 말은 그렇게 했지만 나도 처음이라 겁이 난다.',
        },
      ],
    },
    {
      id: 'w-skip-grandma',
      chain: true,
      topic: '할머니',
      place: 'shutDoor',
      tag: '{아이} 방문 앞',
      who: 'grandma',
      face: 'quiet',
      tone: 'nag',
      alarm: 'bell',
      title: '학교를 왜 못 가냐는 할머니',
      text: (s) =>
        offSchool(s)
          ? '방학이 되니 {아이}은/는 배도 안 아프고 밥도 잘 먹는다. 반찬을 들고 오신 할머니가 학기 중에 학교를 자꾸 빠졌다는 얘기를 오늘 처음 들으셨다. 이렇게 멀쩡한 애가 학교는 왜 못 가냐고 자꾸 물으시니 {아이}이/가 방으로 들어갔고, 할머니는 방문 앞까지 따라가셨다.'
          : '할머니가 반찬을 들고 오셨는데 평일 오전에 {아이}이/가 방에 누워 있다. 아침마다 학교에 못 간 지 한 달이 넘었다고 이제야 말씀드렸다. 할머니는 방문 앞에 앉아서, 배부르고 등 따뜻하니까 학교가 가기 싫은 거라고 하신다. {아이}도 방에서 다 듣고 있다.',
      pick: [
        {
          say: '“지금은 그 말씀 하지 말아 주세요”',
          mark: '나서기',
          fx: '신뢰+6 스트레스-3 짜증+6 체력-3',
          heat: -5,
          place: 'door',
          then: '할머니는 서운하신지 금방 일어나셨다. 가시면서도 {아이} 먹을 반찬은 안 맵게 했다고 하셨다. {아이}이/가 할머니가 자기 때문에 가신 거냐고 물어서 아니라고 했다. 저녁에 전화를 드렸는데 신호만 가고 안 받으셨다.',
        },
        {
          say: '할머니 말씀이 끝나기를 기다린다',
          mark: '기다리기',
          fx: '체력+7 짜증-4 신뢰-5 스트레스+5',
          heat: 7,
          place: 'room',
          then: '할머니는 옛날에 눈밭을 걸어 학교에 다닌 얘기까지 다 하셨다. {아이}은/는 이불을 뒤집어쓰고 대답도 안 했다. 그래도 할머니가 발이 왜 이렇게 차냐며 주물러 주실 때는 발을 빼지 않았다. 저녁에 {아이}이/가 왜 안 말렸냐고 나를 원망했다.',
        },
        {
          say: '며칠만 할머니 댁에서 지내게 한다',
          mark: '맡기기',
          fx: '스트레스-8 신뢰-3 친구-4 꾸준-3',
          heat: -6,
          place: 'grandma',
          then: '할머니 댁에서는 아침 여섯 시에 일어나 마당까지 쓸었다고 한다. 이제 괜찮은가 보다 하고 일요일에 데려왔는데, 다음 날 아침에 또 못 일어났다. 할머니는 거기서는 잘만 일어나더라고 하신다. 우리 집이 문제인가 싶어 기운이 빠졌다.',
          by: {
            friend: {
              heat: -9,
              then: '할머니 댁에서는 아침 여섯 시에 일어나 마당까지 쓸었다고 한다. 할머니한테는 {상대} 얘기를 다 했단다. 나한테는 하다 말던 얘기다. 서운하기는 해도 일요일에 데려올 때 보니 얼굴이 한결 나아져 있었다.',
            },
            class: {
              heat: -3,
              then: (s) =>
                offSchool(s)
                  ? '할머니 댁에서는 아침 여섯 시에 일어나 마당까지 쓸었다고 한다. 그런데 일요일에 데려왔더니 개학하면 선생님이 또 시킬 거라며 밤늦게까지 책을 붙들고 있다. 며칠 놀고 온 걸로는 안 되는 모양이다.'
                  : '할머니 댁에서는 아침 여섯 시에 일어나 마당까지 쓸었다고 한다. 그런데 일요일에 데려오니 그동안 못 들은 수업부터 걱정했다. 이제 시키면 진짜 하나도 모를 거란다. 쉬게 한다고 보낸 건데 걱정거리만 늘었다.',
            },
          },
        },
      ],
    },
    {
      id: 'w-skip-half',
      chain: true,
      big: true,
      topic: '학교',
      place: 'door',
      who: 'me',
      face: 'uneasy',
      tone: 'awkward',
      alarm: 'talk',
      title: '현관에서 멈춘 {아이}',
      text: '담임 선생님이 교실 말고 보건실까지만 와 보면 어떻겠냐고 하셨다. {아이}은/는 요즘 교실에 거의 못 들어간다. 오늘은 교복을 입고 현관까지 나왔는데 신발을 한 짝만 신고 멈췄다. 나는 나머지 한 짝을 들고 서서 자꾸 시계만 본다.',
      pick: [
        {
          say: '“보건실까지만. 교실은 안 가도 돼”',
          mark: '기다리기', plain: true,
          fx: '꾸준+5 스트레스-4 수학-1 체력-3',
          heat: -10,
          place: 'nurse',
          who: 'child',
          face: 'quiet',
          then: '보건 선생님이 창가 침대를 비워 두셨다. {아이}은/는 거기 앉아 문제집을 두 쪽 풀고 점심 전에 나왔다. 쉬는 시간에는 {친구}이/가 얼굴을 보러 왔다고 한다. 수업은 못 들었어도 학교에 있다가 온 것만으로 고마웠다. 내일도 여기까지만 가 보기로 했다.',
        },
        {
          say: '“나왔으니까 교실까지 가 보자”',
          mark: '밀기',
          fx: '꾸준+6 의욕-3 신뢰-4 피로+5',
          heat: -4,
          place: 'classroom',
          who: 'child',
          face: 'uneasy',
          then: '뒷문을 열자 반 애들이 한꺼번에 돌아봤다고 한다. 그래도 6교시까지 다 채우고 왔다. 얼마나 긴장했는지 양말이 땀으로 다 젖어 있었다. 내일도 교실로 가 보자고 했더니 대답을 안 한다. 하루 갔다고 좋아했는데 내가 너무 서둘렀다.',
          by: {
            friend: {
              heat: 5,
              then: '6교시까지 다 채우고 왔길래 이제 됐나 했다. 그런데 점심을 안 먹었다고 한다. 급식실에 갔더니 {상대}이/가 다른 애들이랑 앉아 있어서 그냥 나왔단다. 내일은 보건실에만 있겠다고 한다. 내가 너무 서둘렀다.',
            },
            class: {
              heat: -8,
              then: '담임 선생님이 다른 선생님들께 당분간 {아이}은/는 시키지 말아 달라고 해 두셨단다. 그래서 6교시까지 다 채우고 왔다. 그래도 얼마나 긴장했는지 양말이 땀으로 다 젖어 있었다. 갔다 왔다는 말만 하고 일곱 시에 잤다.',
            },
          },
          risk: {
            word: '교실 앞에서 주저앉으면',
            p: 0.45,
            fx: '꾸준-4 의욕-6 신뢰-7 스트레스+8',
            heat: 13,
            place: 'hallway',
            who: 'me',
            face: 'quiet',
            tone: 'tears',
            then: '교실이 보이는 복도에서 {아이}이/가 벽을 짚고 주저앉았다. 그때 종이 쳐서 애들이 쏟아져 나왔다. 선생님이 앞을 막아 주시는 동안 내가 {아이}을/를 데리고 내려왔다. 차에서 {아이}이/가 이제 진짜 못 간다고 울었다. 그 주는 내내 집에 있었다.',
          },
        },
        {
          say: '신발을 벗기고 오늘은 집에 있게 한다',
          mark: '쉬게',
          fx: '스트레스-7 신뢰+5 꾸준-6 의욕-3',
          heat: 7,
          then: '신발을 벗겨 주는데 {아이}이/가 미안하다고 했다. 미안할 일이 아니라고 하고 출근했다. 저녁에 와 보니 낮에 배가 싹 나았다며 청소기까지 돌려 놨다. 하루 쉬면 이렇게 멀쩡해지니 내일 아침에는 깨우기가 더 어려울 것 같다.',
        },
      ],
    },
    {
      id: 'w-skip-couple',
      chain: true,
      if: (s) => !on(s, 'separate'),
      topic: '부부',
      place: 'kitchenNight',
      who: 'couple',
      face: 'uneasy',
      tone: 'upset',
      alarm: 'talk',
      title: '업어서라도 보낸다는 {짝}',
      text: (s) =>
        '학교에 못 가는 {아이}을/를 두고 {짝}이랑/랑 생각이 다르다. {짝}은/는 ' +
        (offSchool(s) ? '방학이 끝나면' : '내일은') +
        ' 업어서라도 데려가겠다고 한다. 업어다 앉혀 놓으면 그다음 날은 어떡할 거냐고 했더니 목소리가 커졌다. 그때 {아이} 방문이 닫히는 소리가 났다. 다 들은 것 같다.',
      pick: [
        {
          say: '“그럼 하루는 당신이 데려가 봐”',
          mark: '맡기기', plain: true,
          fx: '부부+7 체력+4 짝신뢰-5 스트레스+5',
          heat: 8,
          place: 'carFront',
          who: 'partner',
          face: 'quiet',
          then: (s) =>
            offSchool(s)
              ? '{짝}은/는 아침 여덟 시에 {아이}을/를 깨워 빈 학교까지 걸어갔다 왔다. 가는 연습이라고 했다. 그런데 셋째 날에는 {아이}이/가 문을 안 열었다. {짝}은/는 교문 앞에서 애가 자기 소매를 꽉 잡더라며 한숨을 쉬었다. 그 뒤로는 업어서라도 보내자는 말이 쏙 들어갔다.'
              : '{짝}은/는 정말로 {아이}을/를 차에 태워 갔다. 1교시가 끝날 때까지 교문 앞에서 기다린 끝에 {아이}이/가 교실에 들어갔다고 한다. 그런데 내릴 때 애가 소매를 안 놓더라며 {짝}이/가 밤늦도록 잠을 못 잤다. 다음 주에는 또 3일을 빠졌다.',
        },
        {
          say: '“이번 달은 깨우지 말고 기다리자”',
          mark: '기다리기', only: -1,
          fx: '신뢰+5 스트레스-5 부부-7',
          heat: -7,
          then: '{짝}은/는 알았다고 하고 그 뒤로 아침마다 {아이} 방 앞에 섰다가 그냥 출근했다. 그런데 며칠 지나 {아이}이/가 물었다. “{다른부모} 요즘 왜 아무 말도 안 해? 나 포기했대?” {짝}한테 전했더니 그날은 퇴근하자마자 {아이} 방부터 들어갔다.',
          by: { class: { heat: -3 } },
        },
        {
          say: '둘이 같이 상담 선생님을 만난다',
          mark: '함께',
          fx: '부부+4 정보+3 체력-6 현금-6',
          heat: -8,
          place: 'counsel',
          who: 'couple',
          clue: {
            unsure: '상담 선생님은 까닭을 자꾸 물으면 {아이}이/가 더 힘들다고 했다.',
            friend: '상담 선생님은 {아이}이/가 교실에서 혼자 있는 걸 힘들어한다고 했다.',
            class: '상담 선생님은 {아이}이/가 수업 시간에 틀릴까 봐 떤다고 했다.',
          },
          then: '상담 선생님이 아침마다 {아이}한테 뭐라고 하냐고 물으셨다. 일어나라, 늦는다, 오늘은 갈 거지. 둘이 하는 말을 합치니 열 마디가 넘었다. 그 말을 다 들으면 현관까지 나오기가 더 힘들다고 하셨다. 아침에는 밥 먹자는 말만 하기로 {짝}이랑/랑 정했다.',
        },
      ],
    },
    {
      id: 'w-skip-days',
      chain: true,
      topic: '학교',
      place: 'counsel',
      who: 'teacherMe',
      tone: 'awkward',
      alarm: 'calendar',
      title: '한 달에 학교에 간 날이 4일',
      text: (s) =>
        '담임 선생님이 {아이} 한 달 출석을 보여 주셨다. 학교에 온 날이 4일, 반나절만 있다 간 날이 5일, 안 온 날이 열하루다. ' +
        (leaving(s) ? '졸업은 아직 걱정 안 해도 되지만' : '다음 학년에 올라가는 건 아직 걱정 안 해도 되지만') +
        ' 이제는 방법을 정해야 한다고 하신다.',
      pick: [
        {
          say: '두 주 동안 상담실에만 다니게 한다',
          mark: '쉬게',
          fx: '스트레스-8 신뢰+3 친구-6 꾸준-3',
          heat: -7,
          who: 'child',
          face: 'quiet',
          then: '상담만 받아도 출석으로 쳐 주는 제도(학업중단 숙려제)가 있었다. 첫 주에 {아이}은/는 상담에 다녀와서 잠만 잤다. 둘째 주에는 놀러 온 {친구}이랑/랑 웃기도 했다. 그런데 모르는 반 얘기가 자꾸 나오니 좀 쓸쓸해 보였다.',
          by: {
            friend: {
              heat: -11,
              then: '상담만 받아도 출석으로 쳐 주는 제도(학업중단 숙려제)가 있었다. 급식도 상담실에서 먹는다. 혼자 먹는 걸 보는 애들이 없으니 살 것 같다고 했다. 둘째 주부터는 {친구}이/가 식판을 들고 와서 같이 먹는다.',
            },
            class: {
              heat: -1,
              then: '상담만 받아도 출석으로 쳐 주는 제도(학업중단 숙려제)가 있었다. 두 주 동안 배는 한 번도 안 아팠다. 그런데 교실에 돌아갈 날이 되니 못 들은 수업이 두 주 치나 쌓였다. {아이}은/는 이제 시키면 진짜 하나도 모른다며 또 못 잤다.',
            },
          },
        },
        {
          say: '출근을 늦추고 2교시에 맞춰 같이 간다',
          mark: '함께',
          fx: '꾸준+5 신뢰+4 체력-8 현금-24',
          heat: -9,
          place: 'carFront',
          who: 'me',
          face: 'uneasy',
          then: '회사에 말해 아침 한 시간을 뺐다. 월급에서 24만 원이 빠졌다. 2교시가 시작되면 복도가 비어서 {아이}이/가 걷기 편하다고 했다. 첫 주에 세 번은 들어가고 두 번은 차에서 도로 집에 왔다. 그런 날은 나도 반차를 내야 했다.',
          by: {
            friend: {
              heat: -6,
              then: '회사에 말해 아침 한 시간을 뺐다. 월급에서 24만 원이 빠졌다. 2교시가 시작되면 복도가 비어서 {아이}이/가 걷기 편하다고 했다. 그런데 점심시간만 되면 데리러 오라고 전화가 온다. “급식실은 아직 못 가겠어.”',
            },
            class: { heat: -11 },
          },
        },
        {
          say: '“하루 더 빠지면 휴대폰 뺏을 거야”',
          mark: '규칙',
          fx: '꾸준+9 짜증-4 신뢰-6 스트레스+5',
          heat: 9,
          place: 'kitchen',
          who: 'child',
          face: 'sulky',
          then: '{아이}은/는 이틀을 학교에 갔다. 진작 이럴 걸 그랬나 했는데, 셋째 날 아침에 휴대폰을 식탁에 내놓고 도로 누워 버렸다. “가져가.” 그러니 뺏기도 뭐해서 저녁에 도로 갖다줬다.',
        },
      ],
    },
    {
      id: 'w-skip-good',
      chain: true,
      big: true,
      photo: true,
      topic: '학교',
      place: 'fridge',
      who: 'me',
      face: 'home',
      tone: 'smile',
      alarm: 'talk',
      title: '학교에 간 날이 더 많은 달',
      text: (s) =>
        '냉장고 달력에 {아이}이/가 학교에 간 날마다 동그라미를 쳐 줬다. ' +
        (offSchool(s) ? '방학 전 한 달은' : '지난 한 달은') +
        ' 간 날이 열하루, 못 간 날이 9일이다. ' +
        bySkip(
          '아침마다 왜 배가 아팠는지는 {아이}도 아직 모르겠다고 한다.',
          '아침마다 배가 아팠던 건 {상대}이/가 다른 애들하고 다닌 뒤부터였다. ' + (offSchool(s) ? '방학 전에는 급식을 {친구}이랑/랑 먹었다.' : '요즘은 {친구}이랑/랑 먹는다.'),
          '아침마다 배가 아팠던 건 앞에 나가 문제를 못 풀고 서 있던 뒤부터였다. 이제는 모르면 모른다고 한단다.',
        )(s) +
        ' {아이}이/가 빈칸을 짚으며 “이날은 진짜 배탈이야” 했다.',
      pick: [
        {
          say: '달력을 떼고 이제 세지 않기로 한다',
          mark: '기다리기',
          fx: '신뢰+6 스트레스-7 꾸준-3',
          then: (s) =>
            (offSchool(s) ? '방학이 끝난 첫날' : '월요일') +
            ' 아침에 {아이}이/가 또 배가 아프다고 했다. 가슴이 철렁했지만 아무 말 안 하고 기다렸다. 좀 앉아 있더니 양말을 신고 나갔다. 학교에는 2교시에 들어갔다고 한다. 이제는 이런 날도 있으려니 한다.',
          place: 'door',
        },
        {
          say: '당분간 아침마다 계속 태워다 준다',
          mark: '함께',
          fx: '신뢰+5 의욕+5 친구+4 체력-6',
          place: 'gate', tag: '학교 근처',
          who: 'me',
          then: '교문에서 두 골목 떨어진 데 내려 준다. {아이}이/가 정한 자리다. 어떤 날은 그대로 걸어 들어가고, 어떤 날은 모퉁이에서 차로 돌아온다. 그래도 요즘은 들어가는 날이 더 많다. 회사에는 날마다 10분씩 늦어서 눈치가 보인다.',
        },
      ],
    },
    {
      id: 'w-skip-bad',
      chain: true,
      big: true,
      photo: true,
      topic: '학교',
      place: 'counsel',
      who: 'teacherMe',
      face: 'quiet',
      tone: 'listen',
      alarm: 'calendar',
      title: '당분간 다른 배움터로 간다',
      text: (s) =>
        '학교에 못 가던 {아이}과/와 담임 선생님을 만났다. ' +
        bySkip('까닭은 {아이}도 끝까지 모르겠다고 했다. ', '{상대}이랑/랑 멀어진 뒤로 혼자 있는 걸 힘들어했다. ', '문제를 못 풀고 서 있던 날부터 수업을 무서워했다. ')(s) +
        restOf(s) +
        ' 출석으로 쳐 주는 배움터(위탁 교육 기관)에 다니기로 했다. “' +
        (leaving(s) ? (nearEnd(s) ? '졸업식 날은' : '시험 날만') + ' 학교로 오면 돼. 졸업장도 여기서 줄게.' : '시험 날만 학교로 오면 돼. 출석부 이름은 그대로 둘게.') +
        '” {아이}은/는 제 책상은 어떻게 되냐고 물었다.',
      pick: [
        {
          say: '“책상은 그대로 두면 안 될까요?”',
          mark: '나서기',
          fx: '신뢰+3 친구+1 스트레스+4 체력-4',
          place: 'kitchen',
          who: 'me',
          face: 'home',
          then: '선생님은 창가 맨 뒤로 옮겨 놓고 이름표도 안 떼겠다고 하셨다. 그 말씀이 참 고마웠다. 새로 가는 데는 아침 열 시에 시작한다고 한다. “그럼 아침 먹고 가도 되겠네.” {아이}이/가 그 말부터 했다. 몇 달 동안 아침마다 실랑이하느라 밥도 제대로 못 먹였다.',
        },
        {
          say: '사물함을 비우고 같이 집에 온다',
          mark: '쉬게',
          fx: '스트레스-5 신뢰+2 친구-6 의욕-3',
          place: 'hallway',
          who: 'me',
          face: 'quiet',
          then: (s) =>
            (offSchool(s) ? '방학이라' : '수업 시간이라') +
            ' 복도에 아무도 없었다. 사물함에 있던 체육복이랑 물감을 챙기고, 사탕은 {친구} 먹으라고 두고 왔다. {아이}은/는 집에 오는 차에서 잠들었다. 섭섭하면서도, 이제 아침마다 실랑이를 안 해도 된다고 생각하니 좀 홀가분했다.',
        },
      ],
    },
    // 이사해서 학교를 옮긴 집의 끝. 새 학교 첫 주다.
    {
      id: 'w-skip-away',
      chain: true,
      topic: '학교',
      place: 'door',
      who: 'child',
      face: 'uneasy',
      tone: 'listen',
      alarm: 'talk',
      title: '왜 전학 왔냐고 물을까 봐',
      text: (s) =>
        '예전 학교에서는 아침마다 배가 아파서 교실에 못 들어갔다. ' +
        (offSchool(s)
          ? '방학이 끝나면 새 학교에 간다. 새 교복을 입어 보던 {아이}이/가'
          : '새 학교 첫 주, 월요일과 화요일에는 갔다. 수요일 아침, {아이}이/가 새 교복을 입고 현관에 앉아서') +
        ' 반 애들이 왜 전학 왔냐고 물으면 어떡하냐고 한다. 학교를 자꾸 빠졌던 얘기는 새 학교에서 하고 싶지 않은 것 같다.',
      pick: [
        {
          say: '“이사 와서 전학 왔다고 하면 되지”',
          mark: '쉬게',
          fx: '스트레스-6 친구+3 신뢰-3',
          then: '이사 온 건 맞으니까 거짓말도 아니라고 했더니 {아이}도 그게 낫겠단다. 그런데 새 학교에서도 못 가는 날이 생기면 그때는 어떡하냐고 묻는다. 그때 가서 같이 생각하자고는 했는데 나도 뾰족한 수가 없다.',
          place: 'dinner',
          who: 'me',
          face: 'quiet',
        },
        {
          say: '새 학교까지 둘이 같이 걸어가 본다',
          mark: '함께',
          fx: '신뢰+6 꾸준+3 체력-6',
          then: (s) =>
            '둘이 걸으니 15분쯤 걸렸다. 가다가 빵집 앞에서 한 번, 육교 밑에서 한 번 쉬었다. {아이}이/가 쉴 데가 두 군데 있으니까 좀 낫다고 했다. ' +
            (offSchool(s)
              ? '교문은 닫혀 있었지만 그래도 와 보길 잘했다. 개학하면 며칠은 같이 걸어올 생각이다.'
              : '교문이 보이니까 이제 혼자 가겠다고 했다. 나는 안 보일 때까지 서 있다가 출근했다.'),
          place: 'street',
          who: 'me',
          face: 'uneasy',
        },
        {
          say: '새 담임 선생님께 미리 다 말씀드린다',
          mark: '정보', plain: true,
          fx: '정보+5 스트레스-3 신뢰-5',
          then: '선생님은 뒷문에서 제일 가까운 자리를 비워 둘 테니 언제든 나가도 된다고 하셨다. 그 말을 전했더니 {아이}은/는 새 학교에서까지 자기 얘기를 하고 다니냐고 싫어했다. 그러고는 뒷문 옆자리면 맨 뒷줄이냐고 묻는다. 자리는 마음에 드는 것 같다.',
          place: 'counsel',
          who: 'teacherMe',
        },
      ],
    },
    // 학교에 다시 가는 집에서는 세 달 뒤에 짝꿍이 빠지고, 배움터에 갔던 집에는 여섯 달 뒤에 적어 낼 종이가 온다.
    {
      id: 'w-skip-mate',
      chain: true,
      week: 1,
      if: inSchool,
      topic: '친구',
      place: 'living',
      who: 'child',
      face: 'uneasy',
      tone: 'listen',
      alarm: 'talk',
      light: 'night',
      title: '3일째 빈 짝꿍 자리',
      text: '{아이} 짝꿍이 3일째 학교에 안 왔다. 애들은 꾀병이라고 하는데 {아이}은/는 아닐 거라고 한다. 짝꿍도 아침마다 배가 아프다고 했단다. {아이}도 얼마 전까지 그래서 학교에 못 갔다. 문자를 보내고 싶은데 뭐라고 써야 할지 모르겠다며 휴대폰만 들고 있다.',
      pick: [
        {
          say: '“네가 그때 듣고 싶던 말을 보내”',
          mark: '맡기기', only: 1,
          fx: '친구+7 스스로+4 피로+5 스트레스+4',
          then: '{아이}은/는 밤늦게까지 썼다 지웠다 하더니 ‘오늘 급식 카레였음’이라고 보냈다. 이틀 뒤에 맛있었냐고 답이 왔다. {아이}이/가 그걸 나한테 보여 주며 좋아했다. 짝꿍은 그다음 날도 학교에 안 왔지만 답장은 또 왔다.',
          place: 'chat',
          face: 'home',
        },
        {
          say: '“너까지 힘들어질라. 선생님께 맡기자”',
          mark: '쉬게', plain: true,
          fx: '스트레스-6 피로-3 친구-5',
          then: '{아이}은/는 아무것도 안 보내고 일찍 잤다. 짝꿍은 다음 주에 나왔는데 “왔어?” “응” 하고 말았다고 한다. 문자라도 보낼 걸 그랬다고 {아이}이/가 두고두고 아쉬워했다.',
          place: 'dinner',
          who: 'me',
          face: 'quiet',
        },
        {
          say: '아침에 둘이 그 집 앞에 들렀다 간다',
          mark: '함께',
          fx: '신뢰+6 친구+3 체력-7',
          then: '아침 일곱 시 반에 짝꿍 집 앞에 차를 세우고 10분을 기다렸다. 커튼이 한 번 움직이기는 했는데 나오지는 않았다. 학교로 가는 길에 {아이}이/가 물었다. “나 학교 못 가고 누워 있을 때 {나}도 이렇게 기다렸어?”',
          place: 'carFront',
          who: 'me',
          face: 'quiet',
        },
      ],
    },
    {
      id: 'w-skip-card',
      chain: true,
      week: 1,
      // 배움터에 다니는 동안에는 오지 않는다. 2학기에 제 반으로 돌아갔거나 새 학년이 된 집에 온다.
      if: (s) => inSchool(s) && !elsewhere(s),
      topic: '학교',
      place: 'paper',
      who: 'me',
      face: 'uneasy',
      tone: 'awkward',
      alarm: 'letter',
      title: '배움터에 다녔다고 써야 할까',
      text: (s) =>
        (sameYear(s)
          ? '배움터에 다니던 {아이}이/가 원래 반으로 돌아왔다. 담임 선생님이 다른 과목 선생님들도 볼 종이를 한 장 주셨다.'
          : (year(s) === 7 ? '고등학교' : '새') + ' 담임 선생님이 상담을 앞두고 종이를 한 장 나눠 주셨다.') +
        ' 맨 밑에 ‘선생님이 알아 두면 좋을 것’ 칸이 있다. {아이}은/는 그 칸만 비워 놓고, 학교에 못 가서 배움터에 다닌 것도 써야 되냐고 묻는다.',
      pick: [
        {
          say: '“쓰자. 아침에 배 아플 때가 있다고”',
          mark: '나서기', plain: true,
          fx: '신뢰+5 스트레스-5 피로+3 체력-3',
          then: '{아이}은/는 그 한 줄을 쓰느라 밤 열두 시를 넘겼다. 아침에 배가 아플 때가 있는데 그냥 모른 척해 달라고 적었다. 선생님은 그 자리에서 읽고 알았다고만 하셨단다. 이것저것 안 물으신 게 좋았는지 {아이}이/가 요즘 그 선생님 얘기를 자주 한다.',
          place: 'desk',
          face: 'shy',
        },
        {
          say: '“안 쓰고 내도 괜찮아”',
          mark: '기다리기', plain: true,
          fx: '스트레스-5 신뢰+2 꾸준-3 정보-5',
          then: '{아이}은/는 빈칸으로 내고 마음 편히 잤다. 그런데 두 주 뒤 배가 아파서 늦게 간 날, 사정을 모르는 선생님이 왜 늦었냐고 자꾸 물으셨다고 한다. 이제라도 말씀드리자고 했더니 “아 몰라. 생각해 볼게.” 하고 들어갔다.',
          place: 'kitchen',
          who: 'child',
          face: 'quiet',
        },
        {
          say: '내가 선생님께 따로 전화를 드린다',
          mark: '정보', plain: true,
          fx: '정보+6 꾸준+4 신뢰-6',
          then: '선생님은 잘 살피겠다고 하셨다. 그런데 다음 날부터 아침마다 {아이}한테 배는 괜찮냐고 물으신단다. {아이}이/가 왜 말도 없이 전화를 했냐고 화를 냈다. 챙겨 주시려는 건 알지만 나도 좀 난감하다.',
          place: 'living',
          who: 'child',
          face: 'sulky',
        },
      ],
    },
  )
  Object.assign(afterBook, {
    'w-skip-away': [
      { t: '새 학교 담임 선생님이 {아이}이/가 오늘 3교시에 왔다고 문자를 주셨다. 늦었다고 뭐라고 안 하시니 그것만으로도 감사하다.', w: 3, place: 'chat', who: 'meOnly', face: 'quiet', run: 'phone', if: inSchool },
      { t: '아침마다 학교까지 같이 걸어 주는데 {아이}이/가 이제 육교까지만 오라고 했다. 잘 가나 싶어 멀리서 보고 있었다.', w: 3, place: 'street', who: 'child', face: 'uneasy', run: 'walk', if: inSchool },
      { t: '새 담임 선생님이 힘들면 나가도 된다고 하셔서 {아이}이/가 오늘 교실에서 두 번 나갔다가 들어왔다고 한다. 그래도 끝까지 있다가 왔다.', w: 3, place: 'dinner', who: 'me', face: 'home', run: 'talk', if: inSchool },
    ],
    'w-skip-mate': [
      { t: '{아이}이/가 학교에 못 나오는 짝꿍한테 날마다 급식 반찬을 문자로 보낸다. 오늘은 내일 뭐 나오냐고 답이 왔다며 신나서 급식표를 찾았다.', w: 4, place: 'chat', who: 'child', face: 'home', run: 'phone' },
      { t: '짝꿍이 또 이틀을 빠졌다고 한다. {아이}이/가 이번에는 나한테 묻지도 않고 문자를 보냈다. 뭐라고 보냈는지는 안 알려 준다.', w: 3, place: 'dinner', who: 'child', face: 'quiet', run: 'phone' },
      { t: '학교에 못 나오는 짝꿍을 태워 가려고 그 집 앞에서 기다렸던 걸 아시고 짝꿍 엄마가 전화를 하셨다. 서로 비슷한 처지라 한 시간이나 통화했다.', w: 4, place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'phone' },
    ],
    'w-skip-card': [
      { t: '{아이}이/가 배가 아파서 3교시에 들어갔는데 선생님이 자리에 앉으라고만 하셨단다. 아침에 배 아플 때가 있다고 미리 써서 내길 잘했다.', w: 3, place: 'living', who: 'child', face: 'home', run: 'rest' },
      { t: '{아이}은/는 배가 아플 때 마신다고 보리차를 물통에 담아 간다. 배 아픈 걸 선생님한테는 아직 말 안 했다는데 더 재촉하지 않았다.', w: 3, place: 'kitchen', who: 'child', face: 'quiet', run: 'walk', if: inSchool },
      { t: '내가 말없이 선생님께 전화한 뒤로 학교 전화만 오면 {아이}이/가 내 얼굴을 본다. 오늘은 준비물 안내였는데 정말 그것만이냐고 또 물었다.', w: 3, place: 'living', who: 'me', face: 'uneasy', run: 'phone' },
    ],
  })

  // 보고서 첫 쪽이 의심받은 까닭은 셋이다. 첫날에는 “찾아보기만 했어”라는 말만 듣는다.
  //   page  첫 쪽만 AI한테 시켰다
  //   none  정말 안 썼다. 공책에 먼저 쓴 첫 쪽을 전날 밤에 한꺼번에 옮겨 쳤다
  //   mate  첫 쪽은 같은 조 애가 써서 보내 준 것이고, 그 애가 AI를 쓴 줄은 몰랐다
  const aiWhy = (s) => truthOf(s, 'ai'),
    byAi = (page, none, mate) => (s) => ({ page, none, mate })[aiWhy(s)],
    aiIs = (...keys) => (s) => keys.includes(aiWhy(s))

  affairs.ai = {
    name: 'AI로 썼다는 의심',
    who: 'child',
    open: 'w-ai-zero',
    // 방학 전에 이야기를 다 겪게 4월, 5월, 9월, 10월에만 연다. 조짐은 그 서너 주 앞에 시작한다.
    span: [['중3-3', '고2-9']],
    months: [3, 4, 8, 9],
    truths: { page: 3, none: 2, mate: 2 },
    kind: 'school',
    when: (s) => (s.omen?.id === 'ai' ? [4, 5, 9, 10].includes(month(s)) : [3, 8].includes(month(s)) || s.week < 2),
    heat: 60,
    creep: 2.5,
    push: { 열정: -36, 스트레스: 34, 신뢰: -34, 친구: -28 },
    help: { role: ['info'], dir: ['balance'] },
    aid: '‘정보를 모은다’나 ‘골고루 한다’를 고르면 의심이 잦아들어요.',
    why: '보고서를 AI가 썼다는 의심 때문에 {아이} 의욕이 매주 떨어진다. 정보를 모으거나 공부를 골고루 하면 잦아든다.',
    hint: '{아이}이/가 국어 보고서로 밤을 새웠다',
    signs: [
      { t: '밤 열두 시인데 {아이} 방에 불이 켜져 있었다. 국어 보고서를 쓴다고 한다. 언제까지냐고 물으니 아직 남았다면서 문을 닫았다.', place: 'room', who: 'child', face: 'uneasy', run: 'write', light: 'night' },
      { t: '{아이}이/가 국어 보고서에 쓴다고 우리 동네 문방구가 왜 없어졌는지 알아보고 있다. 토요일에는 문방구 하시던 사장님도 만나고 왔다.', place: 'street', who: 'child', face: 'focus', run: 'walk' },
      { t: '국어 보고서는 넷이 한 조인데 한 애가 답장을 잘 안 한다고 한다. {아이}이/가 저녁 내내 휴대폰만 들여다봤다.', place: 'dinner', who: 'child', face: 'sulky', run: 'phone' },
      { t: '아침에 깨우러 갔더니 {아이}이/가 노트북 앞에 엎드려 자고 있었다. 국어 보고서를 쓰다가 잠들었단다. 볼에 자판 자국이 나 있었다.', first: true, place: 'desk', who: 'child', face: 'sleepy', run: 'sleep' },
    ],
    ask: {
      open: '“국어 보고서가 좀 걸려.” 뭐가 걸리냐고 물으니 {아이}은/는 잘 써야 되는데 시간이 없다고만 했다. 도와줄까 했더니 괜찮단다.',
      shut: '“그냥 숙제야. 나가 줘.” {아이}이/가 노트북만 보면서 말했다. 무슨 숙제냐고 더 물으려다가 간식만 놓고 나왔다.',
    },
    say: {
      hot: ['“찾아보기만 했다니까.”', '나를 보자 노트북을 덮었다', '“그 얘기 또 해?”'],
      mid: ['“만약에 말이야….”', '보고서를 서랍에 넣었다', '“어디까지가 쓴 거야?”'],
      ease: ['“이 줄은 내가 썼어.”', '연필을 세 자루 깎아 놨다', '“여기는 찾아본 거야.”'],
    },
    lines: [
      { when: 'hot', place: 'peek', who: 'child', face: 'startled', run: 'write', light: 'night',
        t: '밤에 {아이} 방에서 타자 치는 소리가 나서 문을 열었더니, AI 안 쓰고 숙제하는 거라고 먼저 말한다. 나는 간식 먹으라고 온 거였다.' },
      { when: 'hot', if: inSchool, place: 'kitchen', who: 'child', face: 'uneasy', run: 'rest',
        t: '보고서를 의심받은 뒤로 {아이}은/는 국어가 든 날이면 아침을 잘 못 먹는다. 오늘은 국어가 두 시간이라면서 물만 마시고 나갔다.' },
      { when: 'hot', if: (s) => s.seen['w-ai-appeal'] == null, place: 'dinner', who: 'me', face: 'sulky', run: 'talk',
        t: '“AI로 쓴 거 아니야. 찾아보기만 했어.” 묻지도 않았는데 {아이}이/가 또 말했다. 자꾸 그러니까 나도 정말인지 궁금해진다.' },
      { when: 'hot', place: 'screen', who: 'meOnly', run: 'phone', emote: '?', light: 'night',
        t: '{아이} 보고서를 AI가 썼을 확률을 알려 준다는 사이트에 넣었더니 71퍼센트란다. 내가 직접 쓴 회사 보고서는 83퍼센트가 나왔다. 이걸 믿어야 하나.' },
      { when: 'hot', if: inSchool, place: 'gate', who: 'teacherMe', face: 'uneasy', run: 'walk',
        t: '보고서를 의심하시는 국어 선생님을 교문 앞에서 만났다. 나는 인사를 했는데 {아이}은/는 고개도 안 들고 지나가서 내가 다 민망했다.' },
      { when: 'hot', place: 'desk', who: 'meOnly', run: 'rest', emote: '...',
        t: '{아이} 책상 밑에 구겨진 종이가 여러 장 있었다. 선생님께 드릴 말을 쓰다가 만 것 같은데, 펴 봤다가 들키면 화낼까 봐 그냥 뒀다.' },
      { when: 'hot', if: inSchool, place: 'living', who: 'me', face: 'quiet', run: 'talk',
        t: '오늘 국어 글쓰기는 연필로 써서 냈다고 한다. 쓰는 내내 선생님이 뒤에 서 계셨단다. 듣기만 해도 숨이 막힌다.' },
      { when: 'hot', if: (s) => !on(s, 'aiTrust'), place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'talk', light: 'night',
        t: '{짝}은/는 {아이} 말을 믿자고 하고 나는 더 물어보자고 했다. 그러다 목소리가 커졌는데 방까지 들렸을까 봐 찜찜하다.' },
      { when: 'hot', place: 'chat', who: 'meOnly', run: 'phone', emote: '땀',
        t: '반 학부모 단톡방에 ‘과제를 AI로 낸 애가 있다면서요’ 하는 글이 올라왔다. 다들 누군지 아는 것 같아서 얼굴이 뜨거웠다.' },
      { when: 'hot', if: inSchool, place: 'room', who: 'child', face: 'quiet', run: 'write',
        t: '넷이 하는 조별 과제를 {아이}이/가 혼자 하겠다고 했단다. 또 말이 나올까 봐 그러는 건 알지만, 넷이 할 걸 혼자 하느라 새벽까지 앉아 있다.' },
      { when: 'hot', place: 'street', who: 'me', face: 'uneasy', run: 'walk',
        t: '국어 보고서에 쓴 문방구 자리를 {아이}이랑/랑 지나갔다. 지금은 무인 사진관이다. {아이}은/는 사장님이 여기서 이십 년을 장사하셨다고 알려 줬다.' },
      { when: 'hot', if: offSchool, place: 'desk', who: 'child', face: 'quiet', run: 'rest',
        t: '방학인데 그 국어 보고서가 {아이} 책상에 그대로 있다. 치워 줄까 했더니 놔두라면서 그 위에 문제집을 쌓았다.' },
      { when: 'hot', if: offSchool, place: 'paper', who: 'me', face: 'sulky', run: 'write',
        t: '방학 보충 수업 신청서에 {아이}이/가 국어만 뺐다. 시간이 안 맞는다고는 하는데 시간표를 보니 텅 비어 있다.' },

      { when: 'mid', if: aiIs('page', 'mate'), place: 'peek', who: 'child', face: 'quiet', run: 'rest', emote: '...',
        t: '{아이}이/가 의심받은 보고서 파일을 열어 놓고 첫 쪽만 보고 있다. 한 시간 뒤에도 그대로였다. 첫 쪽이 왜 그러냐고 물으니 얼른 화면을 내렸다.' },
      { when: 'mid', if: (s) => inSchool(s) && s.seen['w-ai-mate'] != null, place: 'cafeteria', who: 'child', face: 'quiet', run: 'rest',
        t: '국어 보고서를 같이 준비한 조 애가 이제 {아이} 옆에서 급식을 안 먹는다고 한다. {아이}은/는 자리가 넓어서 좋다는데 말만 그렇지 서운한 티가 난다.' },
      { when: 'mid', place: 'kitchen', who: 'me', face: 'home', run: 'talk',
        t: '사전 찾는 거랑 AI한테 물어보는 거랑 뭐가 다르냐고 {아이}이/가 물었다. 설거지하는 내내 생각했는데 나도 잘 모르겠다.' },
      { when: 'mid', if: inSchool, place: 'classroom', who: 'child', face: 'uneasy', run: 'talk',
        t: '또 AI로 썼다는 말을 들을까 봐 {아이}이/가 사회 발표에서 문장마다 어디서 봤는지 다 말했다고 한다. 그러느라 발표가 두 배로 길어졌단다.' },
      { when: 'mid', place: 'store', who: 'meOnly', run: 'talk', emote: '땀',
        t: '문방구를 하시던 사장님을 마트에서 만났다. {아이}이/가 조사해 간 보고서 점수 잘 받았냐고 물으시는데, 의심받는다는 말은 못 하고 네, 했다.' },
      { when: 'mid', place: 'desk', who: 'me', face: 'uneasy', run: 'phone',
        t: '{아이}이/가 노트북으로 뭘 찾을 때마다 AI 아니고 국어사전이라며 나를 불러 보여 준다. 안 그래도 된다고 했는데도 또 부른다.' },
      { when: 'mid', if: inSchool, place: 'paper', who: 'child', face: 'quiet', run: 'rest',
        t: '학교에서 AI를 쓰면 쓴 곳을 표시하라는 안내문이 왔다. {아이}은/는 이거 3월에도 받았다고 한다. 그때 내가 제대로 읽기만 했어도 한마디 해 줬을 거다.' },
      { when: 'mid', if: (s) => !on(s, 'jobless'), place: 'dinner', who: 'family', face: 'quiet', run: 'talk',
        t: '{짝}이/가 회사에서는 다들 AI로 쓴다고 했다. 그럼 썼다고 말하고 내냐고 {아이}이/가 묻자 {짝}이/가 대답을 못 했다.' },
      { when: 'mid', if: aiIs('page'), place: 'living', who: 'me', face: 'uneasy', run: 'talk', light: 'night',
        t: '{아이}이/가 거실에 나와서 만약에 보고서에 AI를 조금 썼으면 어떻게 되냐고 물었다. 텔레비전을 끄고 들어 보려니까 아니라며 도로 들어갔다.' },
      { when: 'mid', if: offSchool, place: 'desk', who: 'child', face: 'focus', run: 'write',
        t: '{아이}이/가 방학에 읽은 책 얘기를 공책에 손으로 쓴다. 직접 쓴 게 보여야 된다며 틀려도 안 지우고 줄만 긋는다.' },
      { when: 'mid', if: offSchool, place: 'chat', who: 'child', face: 'uneasy', run: 'phone',
        t: '국어 선생님이 요즘 뭐 읽냐고 방학 중에 문자를 보내셨다. {아이}은/는 답장을 썼다 지웠다 하다가 결국 못 보냈다.' },

      { when: 'ease', if: inSchool, place: 'hallway', who: 'child', face: 'uneasy', run: 'walk',
        t: '{아이}이/가 교무실 앞에서 국어 선생님을 만나 인사를 했다고 한다. 보고서 얘기는 못 꺼냈단다. 그래도 전에는 멀리서 보이면 돌아가던 애다.' },
      { when: 'ease', place: 'desk', who: 'child', face: 'focus', run: 'write',
        t: '{아이}이/가 새 공책에 제 얘기를 쓰기 시작했다. 첫 장은 어제 라면을 태운 얘기였다. 나한테도 읽어 줘서 같이 웃었다.' },
      { when: 'ease', if: (s) => inSchool(s) && s.seen['w-ai-mate'] != null, place: 'classroom', who: 'friend', face: 'quiet', run: 'talk',
        t: '국어 보고서를 같이 준비한 조 애가 {아이}한테 체육복을 빌리러 왔다고 한다. 말은 별로 안 했어도 빌려주기는 했단다. 그만하면 잘됐다.' },
      { when: 'ease', place: 'paper', who: 'meOnly', run: 'rest',
        t: '{아이}이/가 새로 쓴 글을 식탁에 놓고 잤다. 검색해서 고친 데는 줄까지 쳐 놨다. 아침에 읽어 보고 잘했다고 말해 줬다.' },
      { when: 'ease', if: aiIs('page', 'mate'), place: 'dinner', who: 'me', face: 'home', run: 'talk',
        t: '저녁을 먹다가 {아이}이/가 먼저 보고서 얘기를 꺼냈다. 셋째 쪽은 진짜 자기가 썼단다. 그럼 첫 쪽은 누가 썼냐고 했더니 밥만 먹는다.' },
      { when: 'ease', if: inSchool, place: 'classroom', who: 'child', face: 'school', run: 'rest',
        t: '사회 선생님이 다른 반에서 {아이}이/가 조사한 문방구 얘기를 하셨단다. {아이}이/가 집에 오자마자 그 얘기부터 했다.' },
      { when: 'ease', place: 'street', who: 'child', face: 'focus', run: 'phone', light: 'dusk',
        t: '{아이}이/가 문 닫은 세탁소 사진을 찍어 왔다. 숙제도 아닌데 왜 찍었냐니까 언제 없어졌는지 궁금했단다. 보고서로 그 고생을 하고도 이런 건 재미있나 보다.' },
      { when: 'ease', if: offSchool, place: 'library', who: 'child', face: 'home', run: 'rest',
        t: '{아이}이/가 도서관에서 옛날 동네 지도를 복사해 왔다. 문방구가 넷이었는데 보고서에는 셋이라고 썼다며 아쉬워했다.' },
      // 정말 안 쓴 집
      { when: 'hot', if: (s) => aiIs('none')(s) && !!s.affair?.clues?.length, place: 'room', who: 'child', face: 'uneasy', run: 'walk', light: 'night',
        t: '{아이}이/가 책장에 있는 공책을 다 꺼내 놓았다. 보고서를 먼저 써 봤다는 공책을 찾는 거란다. 같이 뒤졌는데 오늘도 못 찾았다.' },
      { when: 'mid', if: aiIs('none'), place: 'living', who: 'me', face: 'quiet', run: 'talk', light: 'night',
        t: '“안 했는데 안 했다는 걸 어떻게 보여 줘?” {아이}이/가 물었다. 생각해 보자고 했는데 자려고 누워서도 답이 안 나왔다.' },
      { when: 'ease', if: aiIs('none'), place: 'desk', who: 'child', face: 'focus', run: 'write',
        t: '{아이}이/가 요즘은 뭐든 공책에 먼저 쓰고 날짜까지 적는다. 의심받은 뒤로 생긴 버릇이라 안됐는데, 글은 전보다 나아졌다고 한다.' },
      // 첫 쪽을 같은 조 애가 써 준 집
      { when: 'hot', if: (s) => aiIs('mate')(s) && !!s.affair?.clues?.length, place: 'peek', who: 'child', face: 'uneasy', run: 'phone', light: 'night',
        t: '{아이}이/가 첫 쪽을 써 준 애한테 문자를 썼다가 지우는 걸 봤다. 같이 말씀드리자고 하고 싶은데 걔가 싫다고 할까 봐 못 보내겠단다.' },
      { when: 'mid', if: (s) => aiIs('mate')(s) && !!s.affair?.clues?.length, place: 'kitchen', who: 'me', face: 'quiet', run: 'talk',
        t: '남이 써 준 걸 안 읽어 보고 낸 건 {아이} 잘못이라고 했더니 저도 안다고 한다. 알기는 아는데 억울한 것도 사실이란다.' },
    ],
    beats: [
      { id: 'w-ai-mate', after: 2, if: inSchool },
      { id: 'w-ai-appeal', after: 2, if: inSchool },
      { id: 'w-ai-rumor', after: 2, if: inSchool },
      { id: 'w-ai-record', after: 2, if: inSchool },
    ],
    good: 'w-ai-good',
    bad: 'w-ai-bad',
    min: 9,
    max: 12,
    later: { good: ['w-ai-witness', 3], bad: ['w-ai-pencil', 3] },
    // 생기부나 과제 얘기인데 이 의심을 모르는 척하면 다른 집 얘기처럼 들린다.
    clash: ['d-seteuk', 'd-baby', 'd-notes', 'd-stream', 'd-translate', 'd-seat31', 'c-ghostbook', 'c-ghostbook2', 'h-jump', 'c-tasks', 'c-peer', 'c-justkids'],
    // AI 때문에 이만큼 애를 먹은 집이 다음 숙제를 AI한테 맡기지는 않는다.
    skips: ['c-ghostbook'],
    mute: /국어 선생님/,
    scar: ['0점 받은 보고서', '{아이}이/가 과제 앞에서 자꾸 멈춰요. ‘정보를 모은다’나 ‘골고루 한다’를 고르면 나아져요.'],
    wake: {
      good: [
        { t: 'AI로 썼다고 의심받은 뒤로 {아이}은/는 글에서 찾아본 데마다 파란 줄을 긋는다. 저러면 누가 물어봐도 할 말이 있겠다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
        { t: '국어 선생님이 {아이}한테 책을 빌려주시면서 읽고 말로만 얘기해 달라고 하셨단다. {아이}이/가 며칠 만에 다 읽었다.', place: 'room', who: 'child', face: 'home', run: 'rest' },
        { t: '길에서 만난 문방구 사장님이 국어 보고서는 어떻게 됐냐고 물으셨다. 한동안 그 얘기만 나와도 피하던 {아이}이/가 잘 됐다고 먼저 대답했다.', place: 'street', who: 'child', face: 'shy', run: 'walk' },
      ],
      bad: [
        { t: '{아이}이/가 글을 쓸 때마다 휴대폰을 세워 놓고 저를 찍는다. 또 의심받으면 보여 주려고 그런단다. 저렇게까지 해야 하나 싶어 속상하다.', place: 'desk', who: 'child', face: 'quiet', run: 'write' },
        { t: '0점을 받은 뒤로 {아이}은/는 국어책을 잘 안 편다. 오늘은 수업 시간에 책도 안 꺼내 놓고 있다가 혼나고 왔다.', place: 'hallway', who: 'child', face: 'uneasy', run: 'walk', if: inSchool },
        { t: '{아이} 책꽂이에 0점 받은 국어 보고서가 거꾸로 꽂혀 있다. 버리지는 못하고 보기는 싫어서 그래 놓은 것 같아 마음에 걸렸다.', place: 'room', who: 'meOnly', face: 'quiet', run: 'walk' },
        { t: '{짝}이/가 아파트 모임에 돌릴 안내문을 보여 주자 {아이}이/가 AI가 쓴 거 아니냐고 물었다. {짝}이/가 귀까지 빨개졌다.', place: 'living', who: 'partner', face: 'shy', run: 'talk' },
        { t: '문방구가 있던 자리를 또 지나갔다. {아이}이/가 “보고서에 쓴 사장님 얘기는 진짜 내가 들은 거야.” 하길래 그건 나도 안다고 말해 줬다.', place: 'street', who: 'me', face: 'quiet', run: 'walk', light: 'dusk' },
      ],
    },
    season: {
      hot: [
        '국어 보고서가 0점이 될지 모른다는 전화를 받은 뒤로 {아이}이/가 부쩍 예민하다. 내가 지나가기만 해도 노트북 화면을 내리니 뭘 물어보기도 겁난다.',
        'AI가 썼다는 의심을 받고부터 {아이}은/는 “찾아보기만 했어”라는 말만 한다. 밥을 먹다가도 보고서 얘기가 나오면 먼저 일어난다. 믿어야 할지 더 물어야 할지 모르겠다.',
      ],
      mid: [
        (s) =>
          '{아이} 책상에 국어 보고서가 엎어져 있다. 선생님은 AI가 쓴 것 같다고 하셨고 {아이}은/는 아니라고 했다. ' +
          (aiIs('none')(s) ? '밤마다 공책을 뒤지면서 뭘 찾는 걸 보면 정말 억울한 것 같기도 하다.' : '첫 쪽만 자꾸 들여다보는 걸 보면 뭔가 있기는 한 것 같다.'),
        'AI가 썼다는 의심을 받고 나서 {아이}은/는 과제를 연필로 쓴다. 지운 자국도 그대로 낸다. 시간이 두 배로 걸리니 다른 과목 공부할 시간이 없다.',
      ],
      ease: [
        '{아이}이/가 글을 쓰다가 나를 부른다. “이 줄은 찾아본 거고, 여기는 내가 쓴 거야.” 묻지도 않았는데 한 줄씩 짚어 준다.',
        '보고서 얘기를 국어 선생님께 뭐라고 할지 {아이}이/가 며칠째 종이에 적고 있다. 대신 써 줄 수도 없어서 보고만 있는데, 그래도 말하려고는 하니 다행이다.',
      ],
    },
    photo: ['“방학 숙제는 다 손으로 썼어. 팔 아파.”', '“이 사진은 AI 아니고 내가 찍은 거야.”'],
    stage: '무대에서 맡을 일을 하나씩 적어 내라고 한다. {아이}은/는 대본 칸에 썼다가 지웠다. “애들이 또 AI가 쓴 거냐고 할 거 아니야.”',
    letter: {
      good: (s) =>
        gradeThen(s, 'w-ai-zero', '고2') +
        byAi(
          ' 때 국어 보고서 있잖아. “찾아보기만 했어”라고 해 놓고, 사실은 AI로도 썼다고 말하는 데 몇 달이 걸렸어. 그동안 기다려 준 거 알아.',
          ' 때 국어 보고서 있잖아. 나 진짜 AI 안 썼는데 아무도 안 믿었잖아. 밤늦게까지 같이 공책 찾아 준 거, 나 그게 제일 고마웠어.',
          ' 때 국어 보고서 있잖아. 친구가 써 준 첫 쪽 때문에 나도 의심받았을 때, {나}이/가 자꾸 물어봐 줘서 결국 말할 수 있었어.',
        )(s),
      bad: (s) =>
        gradeThen(s, 'w-ai-zero', '고2') +
        byAi(
          ' 때 0점 받은 국어 보고서, 셋째 쪽은 진짜 내가 썼어. 첫 쪽은 AI가 쓴 거 맞아. 이 말을 그때 했으면 됐는데 지금 해.',
          ' 때 0점 받은 국어 보고서, 나 진짜 AI 안 썼어. 먼저 써 본 공책을 제때 못 찾아서 보여 주질 못했잖아. {나}은/는 이제 알지?',
          ' 때 0점 받은 국어 보고서, 첫 쪽은 같은 조 애가 AI로 써서 준 거였어. 걔 얘기를 하기 싫어서 말 안 했는데, 잘한 건지는 아직도 모르겠어.',
        )(s),
    },
  }

  affairStories.push(
    {
      id: 'w-ai-zero',
      chain: true,
      big: true,
      topic: '학교',
      place: 'living',
      who: 'me',
      face: 'uneasy',
      tone: 'call',
      alarm: 'phone',
      title: '국어 보고서가 0점이 될지 모른다',
      // 고1 때 없는 책을 인용한 집에는 그 얘기가 따라온다.
      text: (s) =>
        '국어 선생님이 전화하셨다. “{아이} 보고서를 AI가 쓴 것 같습니다. 이대로면 0점입니다.' +
        (s.seen['c-ghostbook'] == null ? '' : (Math.floor(s.seen['c-ghostbook'] / 12) < year(s) ? ' 작년에도' : ' 지난번에도') + ' 비슷한 일이 있었다면서요.') +
        '” 우리 동네 문방구가 왜 없어졌는지 넷이 조사하고 글은 따로 써서 낸 보고서다. 옆에서 듣던 {아이}은/는 “찾아보기만 했어” 하고 고개를 젓는다.',
      pick: [
        {
          say: '“얘가 아니라면 아닌 거예요”',
          mark: '나서기', plain: true,
          fx: '신뢰+6 스트레스-3 짜증+3 정보-4',
          heat: 7,
          flag: 'aiTrust',
          then: '선생님은 이의 신청을 할 수 있다고 알려 주셨다. 편을 들어 줬으니 좋아할 줄 알았는데 {아이}은/는 “응” 하고 방으로 들어가 버렸다. 밤늦게까지 방에 불이 켜져 있었다. 내가 뭘 잘못 알고 있는 건 아닌지 찜찜하다.',
          by: {
            none: {
              heat: -7,
              clue: '{아이}은/는 보고서를 먼저 써 본 공책을 찾고 있다.',
              then: '선생님은 이의 신청을 할 수 있다고 알려 주셨다. 전화를 끊으니 {아이}이/가 고맙다고 했다. 그러고는 보고서를 먼저 써 본 공책이 있다며 온 방을 뒤졌다. 결국 못 찾고 잤는데, 저러는 걸 보니 정말 안 쓴 것 같기도 하다.',
            },
            mate: { heat: 5 },
          },
        },
        {
          say: '“찾아본 게 어디까지야?” 하고 묻는다',
          mark: '묻기',
          fx: '스스로+7 정보+3 신뢰-3 스트레스+3',
          heat: -5,
          face: 'quiet',
          tone: 'listen',
          clue: {
            page: '{아이}은/는 보고서를 보여 주다가 첫 쪽만 얼른 넘겼다.',
            none: '{아이}은/는 첫 쪽을 공책에 먼저 쓰고 옮겨 쳤다고 한다.',
            mate: '첫 쪽은 {아이}이/가 아니라 같은 조 애가 썼다고 한다.',
          },
          then: byAi(
            '“그냥 조금.” 어디가 조금이냐고 하니 {아이}이/가 보고서를 보여 줬다. 문방구 사장님을 만난 셋째 쪽은 진짜 자기가 했다고 했다. 그런데 첫 쪽은 얼른 넘겨 버렸다. 다그치면 입을 닫을 것 같아서 오늘은 거기까지만 물었다.',
            '“신문 기사 두 개.” {아이}이/가 보고서를 한 쪽씩 넘기면서 어떻게 썼는지 말했다. 첫 쪽은 공책에 먼저 써 놓고 전날 밤에 한꺼번에 옮겨 쳤다고 한다. 그럼 그 공책을 보여 드리자고 하니 어디 뒀는지 모르겠단다. 나까지 의심하냐며 눈이 빨개졌다.',
            '“나는 가운데만 썼어.” {아이}이/가 문방구 사장님을 만난 셋째 쪽을 펴서 보여 줬다. 첫 쪽을 못 쓰고 있었더니 같은 조 애가 대신 써서 보내 줬다고 한다. 걔는 어떻게 썼냐고 물으니 그건 모르겠단다. 물어보라고 했더니 대답을 안 했다.',
          ),
        },
        {
          say: '{아이} 노트북에서 파일 기록을 본다',
          mark: '정보', plain: true,
          fx: '정보+9 짜증-3 신뢰-5',
          heat: -4,
          place: 'screen',
          who: 'me',
          face: 'startled',
          clue: {
            page: '첫 쪽만 내기 전날 밤에 파일에 통째로 들어왔다.',
            none: '첫 쪽에는 하나하나 치다가 틀려서 고친 데가 많다.',
            mate: '첫 쪽은 같은 조 애가 보낸 파일을 그대로 붙인 것이다.',
          },
          then: byAi(
            '파일에 고친 시각이 다 남아 있었다. 가운데 세 쪽은 3일 동안 한 줄씩 쓴 건데, 첫 쪽은 내기 전날 밤에 통째로 들어와 있었다. 그걸 보다가 {아이}한테 들켰다. “물어보면 되지, 왜 뒤져?” 알게는 됐는데 말을 꺼내기가 더 어려워졌다.',
            '파일에 고친 시각이 다 남아 있었다. 첫 쪽은 내기 전날 밤 한 시간 동안 쭉 친 건데, 틀려서 고친 데가 많았다. 통째로 붙인 건 아니었다. 그걸 보다가 {아이}한테 들켰다. “물어보면 되지, 왜 뒤져?” 할 말이 없었다.',
            '파일에 고친 시각이 다 남아 있었다. 가운데 세 쪽은 3일 동안 한 줄씩 쓴 건데, 첫 쪽은 전날 밤에 같은 조 애가 보낸 걸 그대로 붙인 거였다. 그걸 보다가 {아이}한테 들켰다. “물어보면 되지, 왜 뒤져?” 많이 화가 난 얼굴이었다.',
          ),
        },
      ],
    },
    {
      id: 'w-ai-mate',
      chain: true,
      topic: '친구',
      place: 'dinner',
      who: 'me',
      face: 'sulky',
      tone: 'awkward',
      alarm: 'talk',
      title: '같은 조 애는 다르게 말했다',
      text: '{아이} 국어 보고서가 0점이 될지 말지는 아직 안 정해졌다. 그런데 문방구를 같이 조사한 조 애가 선생님께 “{아이}이/가 AI로 한다고 했어요” 하고 말했단다. {아이}은/는 농담으로 한 말이라며 펄쩍 뛰었다. 그때는 그 애도 같이 웃었단다.',
      pick: [
        {
          say: '“걔한테 직접 물어보고 와”',
          mark: '밀기', plain: true,
          fx: '스스로+8 친구-3 스트레스+4',
          heat: -7,
          place: 'kitchenNight',
          face: 'uneasy',
          then: '{아이}이/가 보고서를 AI로 썼다고 선생님께 말한 조 애한테 까닭을 물어보고 왔다. “선생님이 물어보셔서 들은 대로 말한 거래. 내가 첫 쪽만 AI 시킨다고 했었대.” 첫 쪽이 무슨 말이냐고 되물었더니 {아이}이/가 입을 다물었다. 아무래도 아직 다 말한 게 아닌 것 같다.',
          clue: {
            page: '{아이}이/가 그 애한테 첫 쪽만 AI를 시킨다고 했었다고 한다.',
            none: '{아이}이/가 장난으로 한 말을 그 애가 진짜로 들었다고 한다.',
            mate: '그 애가 {아이}한테 써 준 첫 쪽을 AI로 썼다고 한다.',
          },
          by: {
            none: {
              heat: -5,
              then: '{아이}이/가 보고서를 AI로 썼다고 선생님께 말한 조 애한테 까닭을 물어보고 왔다. “진짜로 한다는 줄 알았대. 미안하다고는 하는데 선생님한테 다시 말하기는 싫대.” {아이}은/는 울먹였다. 웃자고 한 말이 여기까지 왔으니 나도 속이 상했다.',
            },
            mate: {
              heat: -9,
              then: '{아이}이/가 보고서를 AI로 썼다고 선생님께 말한 조 애한테 까닭을 물어보고 왔다. “첫 쪽은 걔가 써 준 건데, 그걸 AI로 썼대. 선생님이 물어보니까 겁나서 내 얘기를 했대.” 같이 가서 말씀드리자고 했더니 그 애는 싫다고 했단다.',
            },
          },
        },
        {
          say: '그 애 엄마에게 전화해서 따진다',
          mark: '나서기', only: -1,
          fx: '짜증-6 정보+4 체력+2 친구-7',
          heat: 9,
          who: 'meOnly',
          tone: 'upset',
          then: '{아이}이/가 AI를 썼다고 말한 조 애 엄마한테 따졌더니, 자기 애가 거짓말을 했냐고 화를 냈다. 서로 큰소리만 내고 끊었다. 이튿날 조 애들이 {아이}만 빼고 단톡방을 새로 만들었다고 한다. {아이}은/는 거기에 전화를 왜 하냐고 울었다. 속은 시원한데 애만 더 힘들게 됐다.',
        },
        {
          say: '더 묻지 않고 {아이} 말을 기다린다',
          mark: '기다리기',
          fx: '신뢰+6 친구-2 체력-3',
          heat: -4,
          tone: 'listen',
          face: 'quiet',
          clue: {
            page: '{아이}은/는 그 애가 없는 말을 한 건 아니라고 했다.',
            none: '{아이}은/는 정말 한 줄도 AI로 안 썼다고 한다.',
            mate: '{아이}은/는 말하면 같은 조 애도 0점일까 봐 걱정한다.',
          },
          then: byAi(
            '보고서를 AI로 썼냐고 더 묻지는 않았다. {아이}은/는 밥을 다 먹고도 안 일어나고 있다가, 조 애가 없는 말을 한 건 아니라고 했다. 무슨 말이냐고 물으려는데 안 하던 설거지를 하겠다며 일어나 버렸다. 그래도 먼저 말을 꺼냈으니 조금만 더 기다려 보기로 했다.',
            '{아이}은/는 밥을 다 먹고도 안 일어나고 있다가 보고서에 AI는 진짜 한 줄도 안 썼는데 아무도 안 믿는다고 했다. 나는 믿는다고 했더니 정말이냐고 되물었다. 사실은 반만 믿고 있어서 대답이 조금 늦었다. {아이}이/가 눈치챘을 것 같다.',
            '{아이}은/는 밥을 다 먹고도 안 일어나고 있다가 보고서 첫 쪽은 조 애가 써 준 거라고 했다. 왜 선생님께 말을 안 했냐고 물으니 말하면 걔도 0점이란다. 더 물으려는데 안 하던 설거지를 하겠다며 일어나 버렸다.',
          ),
        },
      ],
    },
    {
      id: 'w-ai-appeal',
      chain: true,
      big: true,
      topic: '학교',
      place: 'paper',
      who: 'me',
      face: 'uneasy',
      tone: 'awkward',
      alarm: 'letter',
      form: 'letter',
      title: '이의 신청서에 쓸 말',
      lines: [
        '이의 신청서',
        '과목: 국어 수행평가 보고서',
        '신청하는 이유: (빈칸)',
        '받는 곳: 학업성적관리위원회',
      ],
      text: '보고서를 정말 0점으로 할지 선생님들이 회의를 열어 정한다. 할 말이 있으면 이의 신청서에 적어 내일까지 내야 한다. {아이}은/는 저녁 내내 이유 쓰는 칸을 비워 놓고 있다.',
      pick: [
        {
          say: '“전부 네가 썼다고 써”',
          mark: '밀기', plain: true,
          fx: '의욕+7 짜증-4 신뢰-2 스트레스+5',
          heat: 11,
          place: 'meeting',
          who: 'child',
          face: 'quiet',
          then: '이의 신청서를 쓰던 {아이}이/가, 보고서를 정말 전부 제가 썼다고 적냐고 몇 번을 되물었다. 그때 알아챘어야 했다. 회의에서 첫 쪽만 말투가 왜 다르냐고 물으셨는데 {아이}이/가 대답을 못 해서 결정이 미뤄졌다고 한다. {아이}은/는 {나}이/가 전부라고 하지 않았냐며 울먹였다.',
          by: {
            none: {
              heat: -9,
              then: '{아이}이/가 이의 신청서에 보고서는 전부 제가 썼다고 적었다. 회의에 가서는 첫 쪽을 하룻밤에 다 친 건 공책에 먼저 써 뒀기 때문이라고 말했단다. 그 공책을 가져오라고 하셨는데 아직 못 찾았다. 그래도 할 말은 다 하고 와서 얼굴은 좀 나아 보인다.',
            },
            mate: {
              heat: 9,
              then: '이의 신청서를 쓰던 {아이}이/가, 보고서를 정말 전부 제가 썼다고 적냐고 몇 번을 되물었다. 그때 알아챘어야 했다. 회의에서 첫 쪽도 네가 썼냐고 물으셨는데, 같은 조 애가 써 줬다는 말을 못 했단다. {아이}은/는 {나}이/가 그렇게 쓰라고 하지 않았냐며 방문을 닫았다.',
            },
          },
        },
        {
          say: '직접 조사한 자료를 찾아 같이 붙인다',
          mark: '함께',
          fx: '신뢰+4 정보+4 체력-6 피로+4',
          heat: -7,
          place: 'desk',
          face: 'focus',
          clue: {
            page: '조사한 자료가 다 있는데 첫 쪽 자료만 없다.',
            none: '첫 쪽을 먼저 써 본 공책만 나오면 의심이 풀린다.',
            mate: '첫 쪽을 쓴 애는 뭘 보고 썼는지 대답을 못 한다.',
          },
          by: { none: { heat: -10 } },
          then: byAi(
            '보고서를 직접 썼다는 증거로 서랍에서 문방구 사장님 말을 받아 적은 쪽지랑 학교 앞 가게를 하나씩 센 표를 찾았다. 이렇게 열심히 한 줄은 몰랐다. 쪽마다 자료를 붙였는데 첫 쪽에 붙일 것만 없었다. {아이}은/는 거긴 없다고만 했다.',
            '보고서를 직접 썼다는 증거로 서랍에서 문방구 사장님 말을 받아 적은 쪽지랑 학교 앞 가게를 하나씩 센 표를 찾았다. 이렇게 열심히 한 줄은 몰랐다. 쪽마다 붙였는데 첫 쪽을 먼저 써 봤다는 공책만 없었다. 집을 다 뒤졌는데도 안 나왔다.',
            '보고서를 직접 썼다는 증거로 서랍에서 문방구 사장님 말을 받아 적은 쪽지랑 학교 앞 가게를 하나씩 센 표를 찾았다. 이렇게 열심히 한 줄은 몰랐다. 그런데 첫 쪽은 같은 조 애가 대신 써 준 거라고 한다. 그 애한테 뭘 보고 썼냐고 문자를 보냈는데 읽고도 답이 없다.',
          ),
        },
        {
          say: '“네 말로 쓰고 나한테 보여 줘”',
          mark: '맡기기',
          fx: '스스로+5 국어+1 스트레스+6 짜증+4',
          heat: -9,
          place: 'kitchenNight',
          face: 'quiet',
          clue: {
            page: '{아이}은/는 첫 쪽은 AI를 많이 따라 썼다고 적었다가 지웠다.',
            none: '{아이}은/는 보고서를 쓴 날을 하루하루 다 적을 수 있다.',
            mate: '{아이}은/는 첫 쪽은 다른 애가 썼다고 적었다가 지웠다.',
          },
          by: { none: { heat: -6 } },
          then: byAi(
            '밤늦게 {아이}이/가 ‘AI는 참고만 했습니다’라고 쓴 이의 신청서를 보여 줬다. 이게 다냐고 물었더니 그 밑에 한 줄을 더 썼다. ‘첫 쪽은 많이 따라 썼습니다.’ 잘 썼다고 했는데, 나중에 물어보니 그 줄은 지우고 냈단다. 거기까지 써 놓고 왜 지웠나 싶어 답답했다.',
            '밤늦게 {아이}이/가 ‘AI를 쓰지 않았습니다’라고 쓴 이의 신청서를 보여 줬다. 그 밑에 언제 어디를 썼는지 날짜별로 다 적어 놓았다. 잘 썼다고 했더니 이런다고 믿어 주시겠냐고 묻는다. 믿어 주실 거라고는 했는데 나도 자신은 없다.',
            '밤늦게 {아이}이/가 다 쓴 이의 신청서를 보여 줬다. ‘보고서 첫 쪽은 같은 조 애가 써 줬습니다.’ 사실대로 썼으니 그대로 내라고 했는데, 나중에 물어보니 그 줄은 지우고 냈단다. 걔까지 0점을 받게 할 수는 없다고 한다. 착한 건지 답답한 건지 모르겠다.',
          ),
        },
      ],
    },
    {
      id: 'w-ai-rumor',
      chain: true,
      topic: '학교',
      place: 'classroom',
      who: 'teacher',
      face: 'uneasy',
      tone: 'awkward',
      alarm: 'talk',
      title: '사회 답안지도 의심받았다',
      text: '사회 선생님이 {아이}한테 답안지를 나눠 주면서 이건 네가 쓴 거 맞냐고 물으셨다고 한다. 애들이 웃었고 {아이}도 따라 웃었다. 국어 보고서를 AI가 썼다는 말이 다른 선생님들한테까지 퍼졌다는 얘기다. {아이}은/는 그날부터 어느 수업에서도 손을 안 든다.',
      pick: [
        {
          say: '사회 선생님께 전화해서 따진다',
          mark: '나서기',
          fx: '신뢰+6 짜증-3 의욕-5',
          heat: 9,
          face: 'quiet',
          then: '애들 앞에서 {아이} 답안지를 의심하신 사회 선생님은 농담이었다고, 미안하다고 하셨다. 그런데 다음 수업부터는 {아이}한테 아무것도 안 물으신단다. 순서대로 답하는 날에도 {아이}만 건너뛰셨다고 한다. {아이}은/는 편들어 준 건 좋은데 이제 학교에 전화는 그만하라고 신신당부했다.',
        },
        {
          say: '“사회 시간에 손 한 번만 들어 봐”',
          mark: '밀기', plain: true,
          fx: '사회+2 의욕+4 스트레스+6',
          heat: -9,
          face: 'school',
          then: '{아이}은/는 3일을 미루다가 손을 들고 문방구 세 곳이 문을 닫은 얘기를 했다고 한다. 어디서 봤냐고 물으셔서 직접 가서 여쭤봤다고 했더니 이번에는 아무도 안 웃었단다. 국어 시간에는 아직 손을 못 들지만, 오랜만에 학교 얘기를 길게 했다.',
          risk: {
            word: '애들이 또 웃으면',
            p: 0.4,
            fx: '의욕-6 스트레스+8 친구-4',
            heat: 9,
            place: 'room',
            who: 'child',
            face: 'quiet',
            then: '{아이}이/가 손을 들고 말하는데 뒤에서 누가 AI가 알려 줬을 거라고 해서 또 다들 웃었다고 한다. {아이}은/는 말을 다 못 하고 앉았단다. 저녁에 재활용 상자에 사회책이 들어 있길래 도로 꺼내 놨다. 괜히 내가 손을 들라고 했다.',
          },
        },
        {
          say: '담임 선생님께만 사정을 말씀드린다',
          mark: '맡기기', plain: true,
          fx: '스트레스-5 정보+4 신뢰-4',
          heat: -5,
          place: 'counsel',
          who: 'teacherMe',
          then: '담임 선생님이 다른 선생님들께 {아이}이/가 AI를 썼다는 말은 조심해 달라고 부탁해 주셨다. 며칠 뒤 {아이}이/가 말했다. “담임한테 말했지? 선생님들이 갑자기 다 친절해.” 비꼬는 건지 좋다는 건지 모르겠다. 그래도 놀림은 안 받는 것 같다.',
        },
      ],
    },
    {
      id: 'w-ai-record',
      chain: true,
      topic: '입시',
      place: 'desk',
      who: 'me',
      face: 'quiet',
      tone: 'listen',
      alarm: 'talk',
      title: '{아이} 국어 기록이 아직 비었다',
      text: (s) =>
        '과목 선생님이 수업에서 본 것을 적는 기록(세특)은 ' +
        (year(s) >= 7 ? '대학에도 간다.' : '졸업한 뒤에도 남는다.') +
        ' 국어 선생님이 {아이}을/를 불러 말씀하셨다. “네 것만 아직 못 썼어. 네 글이 어떤 건지 내가 모르겠어서.” {아이}은/는 보고서 점수보다 그 말이 더 신경 쓰인다고 한다.',
      pick: [
        {
          say: '“조사한 걸 말로 설명해 드리고 와”',
          mark: '밀기', plain: true,
          fx: '국어+2 스스로+3 스트레스+8',
          heat: -9,
          place: 'classroom',
          who: 'teacher',
          face: 'uneasy',
          clue: {
            page: '{아이}은/는 첫 쪽 얘기만 나오면 자리를 피한다.',
            none: '{아이}은/는 첫 쪽에 뭘 썼는지 안 보고도 다 말한다.',
            mate: '{아이}은/는 첫 쪽을 누가 썼는지 선생님께 숨기고 있다.',
          },
          by: { none: { heat: -12 }, mate: { heat: -7 } },
          then: byAi(
            '점심시간에 {아이}이/가 국어 선생님을 찾아가 보고서에 쓴 문방구 조사 얘기를 다 했다고 한다. 선생님이 수첩에 적으면서 들어 주셨단다. 그러다 첫 쪽 얘기가 나오니까 종이 쳤다면서 나와 버렸다고 한다. 잘하다가 꼭 거기서 막힌다.',
            '점심시간에 {아이}이/가 국어 선생님을 찾아가 보고서에 쓴 문방구 조사 얘기를 다 했다고 한다. 첫 쪽에 쓴 것도 안 보고 다 말했단다. 선생님이 수첩에 적으시더니 공책도 꼭 찾아보라고 하셨다. {아이}은/는 얼마나 떨렸는지 점심도 못 먹고 갔다고 한다.',
            '점심시간에 {아이}이/가 국어 선생님을 찾아가 보고서에 쓴 문방구 조사 얘기를 다 했다고 한다. 그러다 첫 쪽은 왜 말투가 다르냐고 물으셔서 대답을 못 하고 나왔단다. 같은 조 애 얘기를 빼고 말하려니 할 말이 없더라고 한다.',
          ),
        },
        {
          say: '기록을 봐 준다는 입시 상담소에 간다',
          mark: '돈', plain: true,
          fx: '현금-40 정보+8 스트레스-7 의욕-2',
          heat: 10,
          place: 'office',
          tag: '입시 상담소',
          who: 'consultant',
          face: 'uneasy',
          then: '입시 상담소 실장님은 국어 기록이 나빠도 다른 과목을 잘 채우면 표가 안 난다고 했다. 나오는 길에 {아이}이/가 그런다고 없던 일이 되냐고 물었다. 들을 때는 마음이 편했는데 집에 오니 상담비 40만 원이 아깝다. {아이}은/는 요즘 국어 시간이면 맨 뒷자리에 앉는단다.',
        },
        {
          say: '내가 국어 선생님을 만나 뵙는다',
          mark: '나서기',
          fx: '정보+6 신뢰-3 체력-3',
          heat: -7,
          place: 'counsel',
          who: 'teacherMe',
          clue: {
            page: '국어 선생님은 {아이}이/가 먼저 말해 주기를 기다리신다.',
            none: '국어 선생님은 먼저 써 봤다는 공책을 꼭 보고 싶어 하신다.',
            mate: '국어 선생님은 첫 쪽을 다른 애가 쓴 것 같다고 하셨다.',
          },
          by: { none: { heat: -5 }, mate: { heat: -9 } },
          then: byAi(
            '국어 선생님은 보고서에 있는 문방구 사장님 인터뷰가 참 좋아서 첫 쪽이 더 속상하셨다고 했다. 그러면서 {아이}이/가 먼저 말해 주기를 기다리신다고 했다. 어떻게 전할까 고민하다가 이틀 뒤에 들은 그대로 말해 줬다. {아이}은/는 “알아.” 하고 방으로 들어갔다.',
            '국어 선생님은 보고서에 있는 문방구 사장님 인터뷰가 참 좋았다고 하셨다. 먼저 써 본 공책이 있다고 말씀드리니 그것만 보여 주면 된다고 하셨다. {아이}한테 전했더니 그걸 못 찾아서 문제라며 한숨을 쉬었다. 그날 밤에도 온 방을 뒤졌다.',
            '국어 선생님은 보고서 첫 쪽만 다른 애가 쓴 것 같다고 하셨다. 그런 거면 둘이 같이 와서 말해 달라고 하신다. 고민하다가 이틀 뒤에 들은 그대로 말해 줬다. {아이}은/는 걔한테 물어보겠다고 하더니 며칠째 말이 없다.',
          ),
        },
      ],
    },
    {
      id: 'w-ai-good',
      chain: true,
      big: true,
      photo: true,
      topic: '학교',
      place: 'classroom',
      who: 'teacher',
      face: 'focus',
      tone: 'listen',
      alarm: 'talk',
      title: '국어 보고서가 0점을 면했다',
      text: (s) =>
        byAi(
          '보고서 첫 쪽은 AI가 쓴 게 맞았다. {아이}이/가 국어 선생님을 찾아가 제 입으로 말했다고 한다. 선생님은 ',
          '옷장 위 상자에서 보고서를 먼저 써 본 공책이 나왔다. 첫 쪽이 연필로 그대로 적혀 있었다. {아이}은/는 정말 AI를 안 썼다. 국어 선생님은 ',
          '보고서 첫 쪽은 같은 조 애가 AI로 써서 보내 준 거였다. {아이}은/는 그걸 모르고 냈다. 둘이 가서 다 말씀드렸다고 한다. 선생님은 ',
        )(s) +
        (offSchool(s) ? '방학 중에 하루 불러서' : '수업이 끝난 뒤') +
        byAi(
          ' 빈 교실에서 첫 쪽만 다시 쓰게 하셨다. “0점은 아니래. 절반 조금 넘게 준대.” 몇 달 만에 {아이} 얼굴이 편해 보인다.',
          ' 공책을 보시고 의심해서 미안하다고 하셨단다. 점수도 깎지 않고 다 주셨다. {아이}이/가 그 얘기를 저녁 내내 했다.',
          ' 빈 교실에서 첫 쪽만 다시 쓰게 하셨다. “0점은 아니래. 절반 조금 넘게 준대.”',
        )(s),
      pick: [
        {
          say: '“뭐가 제일 힘들었어?” 하고 묻는다',
          mark: '묻기',
          fx: '신뢰+7 국어+1 스트레스+3',
          place: 'kitchenNight',
          who: 'me',
          face: 'quiet',
          then: byAi(
            '“찾아보기만 했다고 벌써 말해 버렸잖아.” 하루 지날 때마다 말하기가 더 어려웠다고 한다. 새로 쓴 첫 줄은 ‘나는 그 문방구에서 지우개를 훔친 적이 있다’였다. 여덟 살 때라고 한다. 그것도 오늘 처음 들었다.',
            '“{나}도 처음에는 나 의심했잖아.” 아니라고 할 수가 없었다. 미안하다고 했더니 이제 됐다고 한다. 못 찾아서 그 난리를 치른 공책은 이제 책상 맨 앞에 꽂혀 있다.',
            '“말하면 걔도 0점이잖아.” 그래서 몇 주를 혼자 참았다고 한다. 그 애는 아직 미안하다는 말도 안 했단다. {아이}은/는 괜찮다는데 듣고 있는 내가 더 화가 난다.',
          ),
        },
        {
          say: '첫 쪽을 소리 내서 읽어 달라고 한다',
          mark: '함께',
          fx: '국어+2 사회+1 의욕+6 피로+4',
          place: 'living',
          who: 'me',
          face: 'shy',
          then: (s) =>
            (aiIs('none')(s) ? '줄을 그은 데도 많고 글씨도 엉망인데 읽어 보니 다 {아이} 말투였다.' : '전에 낸 것보다 짧고 말도 덜 매끄러운데 훨씬 {아이} 글 같았다.') +
            ' 잘 썼다고 했더니 쑥스러워했다. 같은 조였던 애하고는 아직 따로 앉는다고 한다. 보고서 한 부는 문방구 사장님께 갖다드리기로 했다.',
        },
      ],
    },
    {
      id: 'w-ai-bad',
      chain: true,
      big: true,
      photo: true,
      topic: '학교',
      place: 'hallway',
      who: 'child',
      face: 'quiet',
      tone: 'listen',
      alarm: 'letter',
      title: '국어 보고서는 0점으로 남았다',
      text: (s) =>
        '국어 보고서는 0점으로 정해졌다. ' +
        byAi(
          '첫 쪽을 AI로 썼다는 말을 {아이}은/는 결과가 나온 뒤에야 했다. ',
          'AI를 한 줄도 안 썼는데 먼저 써 본 공책을 끝내 못 찾았다. ',
          '첫 쪽은 같은 조 애가 AI로 써 준 건데 {아이}은/는 그 말을 못 했다. ',
        )(s) +
        (offSchool(s) ? '방학하는 날까지' : '요즘은') +
        ' 교무실 앞을 안 지나려고 일부러 한 층을 올라갔다가 돌아서 ' +
        (offSchool(s) ? '내려왔다고 한다.' : '내려온다고 한다.') +
        ' 선생님들이 다 그 일을 알고 쳐다보는 것 같단다.',
      pick: [
        {
          say: '“그 보고서, 나도 읽어 봐도 돼?”',
          mark: '묻기',
          fx: '신뢰+4 국어-2 스트레스+3',
          place: 'living',
          who: 'me',
          then: byAi(
            '셋째 쪽 사장님 얘기는 정말 잘 썼다. “여기는 네가 쓴 거네.” “알아. 그래서 더 싫어.” 보고서는 책꽂이에 꽂아 뒀는데, 며칠 뒤에 보니 {아이}이/가 AI가 쓴 첫 쪽만 뜯어내 버렸다. 그 쪽이 제일 부끄러웠나 보다.',
            '첫 쪽부터 끝까지 다 {아이} 말투였다. 잘 썼다고 하니 “그걸 이제 알면 뭐 해.” 한다. 공책은 두 주 뒤에 옷장 위 상자에서 나왔다. 이제라도 가져가자고 했더니 {아이}은/는 “다 끝났는데 뭐 하러” 하고 공책을 도로 상자에 넣었다.',
            '셋째 쪽 사장님 얘기는 정말 잘 썼다. “여기는 네가 쓴 거네.” “알아. 그래서 더 싫어.” 보고서는 책꽂이에 꽂아 뒀는데, 며칠 뒤에 보니 같은 조 애가 써 준 첫 쪽만 뜯어내 버렸다. 그 애하고는 이제 말을 안 한단다.',
          ),
        },
        {
          say: '“다음 시험에서 채우자” 하고 계획을 짠다',
          mark: '밀기', plain: true,
          fx: '꾸준+4 신뢰-3 국어-1 피로+4',
          place: 'desk',
          who: 'me',
          face: 'quiet',
          then: '다음 국어 시험에서 몇 점을 받아야 하는지 계산해서 책상 앞에 써 붙였다. 목표가 생기니 공부는 한다. 그런데 국어 시간에는 선생님 쪽을 안 보고, 모르는 게 있으면 집에 와서 나한테 묻는다. 나도 모르는 게 많아서 큰일이다.',
        },
      ],
    },
    // 세 달 뒤. 잘 풀린 집에서는 그때 같은 조였던 애가 의심을 받고, 0점을 받은 집에서는 {아이}이/가 손으로만 쓴다.
    {
      id: 'w-ai-witness',
      chain: true,
      week: 1,
      if: inSchool,
      topic: '친구',
      place: 'dinner',
      who: 'me',
      face: 'uneasy',
      tone: 'listen',
      alarm: 'talk',
      title: '같은 조였던 애도 의심받는다',
      text: (s) =>
        (aiIs('mate')(s) ? '{아이}한테 AI로 쓴 첫 쪽을 보내 줬던 같은 조 애가 있다. 이번에는 그 애가 또 의심을 받는다.' : '{아이}이/가 AI로 보고서를 썼다고 선생님께 말했던 같은 조 애가 있다. 이번에는 그 애가 의심을 받는다.') +
        ' {아이}은/는 그 애가 도서관에서 직접 쓰는 걸 봤다고 한다. 그런데 자기가 의심받을 때 편을 안 들어 준 애라서, 굳이 말해 줘야 하냐고 나한테 묻는다.',
      pick: [
        {
          say: '“본 대로 말씀드리고 와”',
          mark: '밀기', plain: true,
          fx: '친구+5 스스로+5 스트레스+7',
          then: '{아이}이/가 교무실에 가서 그 애가 도서관에서 직접 쓰는 걸 봤다고 말씀드렸다. 그 애는 고맙다는 말은 안 하고 다음 조별 과제도 같이 하자고 했단다. {아이}은/는 생각해 보겠다고 했다는데 싫은 얼굴은 아니다.',
          face: 'quiet',
          place: 'kitchen',
        },
        {
          say: '“말할지 말지는 네가 정해”',
          mark: '맡기기', only: -1,
          fx: '스트레스-5 신뢰+4 친구-4',
          then: '{아이}은/는 결국 말을 못 했다. 그 애는 도서관에 드나든 기록을 떼어다 내고 의심을 풀었다고 한다. “내가 말했으면 첫날 끝났는데.” {아이}이/가 며칠을 그 얘기만 한다. 정하라고만 하지 말고 교무실까지 같이 가 준다고 할 걸 그랬다.',
          place: 'kitchenNight',
          face: 'quiet',
          light: 'night',
        },
        {
          say: '그 애 엄마한테 내가 알려 준다',
          mark: '정보', plain: true,
          fx: '정보+5 친구+3 신뢰-5',
          then: '그 집 엄마가 정말 고맙다고 했다. 이튿날 도서관에 드나든 기록을 학교에 내서 의심은 풀렸다. 잘됐다 싶었는데 {아이}은/는 학교에서 그 얘기를 듣고 와서 서운해했다. “왜 {나}이/가 말해? 내가 하려고 했는데.”',
          who: 'meOnly',
          place: 'living',
        },
      ],
    },
    {
      id: 'w-ai-pencil',
      chain: true,
      week: 1,
      if: inSchool,
      topic: '학교',
      place: 'desk',
      who: 'child',
      face: 'focus',
      tone: 'tired',
      alarm: 'talk',
      light: 'night',
      title: '혼자 연필로 쓰는 {아이}',
      text: '이번 과제는 AI를 써도 되고, 쓴 데만 표시하면 된다. 다들 한 시간이면 끝낸다는데 {아이}은/는 새벽 한 시까지 연필로 쓴다. 국어 보고서로 0점을 받은 지 세 달째인데, 또 네가 쓴 거 맞냐고 물으실까 봐 그런단다.',
      pick: [
        {
          say: '“표시하고 쓰면 되잖아. 같이 해 보자”',
          mark: '함께',
          fx: '피로-6 신뢰+4 스트레스+6 체력-3',
          then: '물어본 말과 받은 답을 따로 적으면서 같이 해 봤다. 다 쓰고 보니 AI가 도와준 건 네 줄이었다. {아이}은/는 거기에 형광펜을 진하게 칠하고도 이 정도면 보이겠냐고 몇 번을 물었다. 그래도 열두 시 전에는 끝났다.',
          who: 'me',
          face: 'uneasy',
        },
        {
          say: '연필로 쓰게 두고 옆에 앉아 있는다',
          mark: '기다리기',
          fx: '꾸준+6 신뢰+4 피로+7 체력-4',
          then: '새벽 세 시에야 끝났다. 낼 때 선생님이 “이걸 다 손으로 썼어?” 하셨다고 한다. {아이}은/는 그게 칭찬인지 의심인지 모르겠다며 찜찜해했다. 이렇게까지 눈치를 보며 해야 하나 싶어 안쓰러웠다.',
          who: 'me',
          face: 'sleepy',
        },
        {
          say: '선생님께 먼저 사정을 말씀드린다',
          mark: '나서기',
          fx: '스트레스-7 정보+3 신뢰-6',
          then: '선생님은 표시만 하면 아무 문제 없다고 하시고, 이튿날 {아이}을/를 불러 한 번 더 말씀해 주셨다. {아이}은/는 과제를 한 시간 만에 끝냈다. 대신 보고서 얘기를 왜 또 꺼냈냐고 나한테 화를 냈다. 다음부터는 먼저 물어보고 전화해야겠다.',
          who: 'me',
          face: 'sulky',
          place: 'living',
        },
      ],
    },
  )
  Object.assign(afterBook, {
    'w-ai-witness': [
      { t: '선생님께 {아이}이/가 AI를 썼다고 말했던 애가 문제집을 돌려주면서 매점에 같이 가자고 했단다. 둘이 이제 좀 풀린 것 같다.', w: 3, place: 'desk', who: 'child', face: 'home', run: 'write' },
      { t: '{아이}이/가 AI 보고서 일로 서먹해진 애랑 앞뒤로 앉게 됐다고 한다. 아직은 프린트 넘길 때나 말을 한단다.', w: 3, place: 'classroom', who: 'child', face: 'uneasy', run: 'rest', if: inSchool },
      { t: '국어 보고서를 같이 준비한 애 엄마한테서 또 전화가 오자 {아이}이/가 자기 얘기 하는 거냐고 물었다. 급식 봉사 얘기라고 하니 안심했다.', w: 3, place: 'living', who: 'me', face: 'sulky', run: 'phone' },
    ],
    'w-ai-pencil': [
      { t: '{아이}이/가 AI가 도와준 데를 칠한다고 형광펜을 새로 샀다. 그런데 AI를 거의 안 쓰니 한 달이 지나도 새것이다.', w: 3, place: 'desk', who: 'child', face: 'home', run: 'write' },
      { t: '{아이}이/가 아직도 과제를 다 연필로 쓴다. 연필깎이 통이 금방금방 찬다. 손에 굳은살이 박여서 밴드를 사다 줬다.', w: 3, place: 'room', who: 'meOnly', face: 'quiet', run: 'walk' },
      { t: '{아이}이/가 이번 과제는 노트북으로 써서 냈다. “선생님한테 전화 안 했지?” 하길래 안 했다고 했다. 지난번에 내가 전화한 게 싫었나 보다.', w: 3, place: 'dinner', who: 'me', face: 'uneasy', run: 'talk' },
    ],
  })
}
