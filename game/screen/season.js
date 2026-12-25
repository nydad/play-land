'use strict'
// 세 달에 한 번 여는 '방향 정하기'와, 계절 중간에 저녁을 고치는 종이.
// 카드를 고르면 왼쪽(휴대폰은 아래)에서 세 달 뒤의 얼굴이 먼저 움직인다.
const { seasonView, seasonSheet, seasonMoney, weekLocked } = (() => {
  // 카드 그림 번호. 앞의 다섯은 아이 방향, 뒤의 넷은 내가 할 일이다.
  const artNo = { study: 1, balance: 2, like: 3, easy: 4, save: 5, near: 6, work: 7, info: 8, us: 9 }
  const kinds = ['academy', 'tutor', 'live', 'study', 'online', 'self', 'hobby', 'family', 'rest']
  const kindLines = {
    academy: '셔틀이 여섯 시에 온다. 저녁은 그 전에 먹여야 한다.',
    tutor: '선생님이 집으로 온다. 거실부터 치워야 한다.',
    live: '주말에 세 시간씩 듣는다. 앞자리에 앉으려면 일찍 가야 한다.',
    study: '친구 넷이 모여서 한다. 공부도 하고 떡볶이도 먹고 온다.',
    online: '집에서 강의를 듣는다. 딴짓하는지 가끔 들여다봐야 한다.',
    self: '방문을 닫고 혼자 한다. 정말 공부하는지는 나도 모른다.',
    hobby: '이날은 부르지 않아도 {아이}이/가 먼저 준비한다.',
    family: '식구끼리 저녁을 먹는다. 성적 이야기는 안 하기로 한다.',
    rest: '아무것도 안 시키고 그냥 쉬게 둔다.',
  }
  // 고등학교 기숙사에 사는 아이. 평일 저녁은 학교 안에서 보내고, 학원은 주말에만 간다.
  const dormLines = {
    academy: '주말마다 학교 앞으로 오는 학원 버스를 타고 다닌다.',
    study: '기숙사 친구 넷이 자습실에 모여서 한다.',
    online: '노트북으로 강의를 듣는다. 기숙사에서 듣는 날은 딴짓을 해도 나는 모른다.',
    self: '학교 자습실에서 혼자 한다. 정말 공부하는지는 나도 모른다.',
  }
  // 수능이 끝난 겨울에는 학원 이야기를 하지 않는다. 같은 다섯 장을 그 겨울의 말로 바꾼다.
  const winter = {
    study: {
      ...{ name: '미리 배운다', line: '운전면허를 따고 영어 회화를 배운다.', good: '대학 갈 준비가 된다', bad: '늦잠을 못 잔다' },
      wish: '“나 운전면허 딸래. 필기는 시험이잖아. 나 시험은 이제 자신 있어.”',
    },
    balance: {
      ...{ name: '반만 논다', line: '놀기도 하고 미뤄 둔 방 청소도 한다.', good: '방이 깨끗해진다', bad: '노는 날이 반으로 준다' },
      wish: '“오전에는 자고 오후에는 놀래. 방은 내일 치울게.”',
    },
    like: {
      ...{ name: '하고 싶던 걸 한다', line: '수능 때문에 미뤄 둔 걸 실컷 한다.', good: '의욕과 재능이 자란다', bad: '용돈이 많이 든다' },
      wish: '“이제 하루 종일 해도 되는 거지? 나중에 딴말하지 마.”',
    },
    easy: {
      ...{ name: '푹 쉰다', line: '점심때 일어난다. 아무도 안 깨운다.', good: '피곤함이 풀린다', bad: '종일 잠만 잔다' },
      wish: '“나 알람 다 지웠어. 깨우지 마.”',
    },
    save: {
      ...{ name: '용돈을 번다', line: '아르바이트를 알아본다. 자기 용돈은 자기가 번다.', good: '통장이 불어난다', bad: '쉬는 날이 줄어든다' },
      wish: '“나 아르바이트 할래. 첫 월급 타면 치킨 살게. 두 마리.”',
    },
  }
  // 결산을 보는 동안 아이가 꺼내는 한마디. '지난 계절처럼'을 누르기 전에 아이가 바라는 것을 듣는다.
  // 초등, 중등, 고등, 재수. 지난 계절과 다른 걸 바랄 때만 나오므로 '지금처럼 하자'는 말은 넣지 않는다.
  // * 가 붙은 말은 학원에 다니는 아이만 한다.
  const wants = {
    study: [
      [
        '나 이번에는 공부 좀 해 볼래.',
        '나 백 점 한번 맞아 보고 싶어. 아무 과목이나.',
        '{친구}이/가 구구단을 19단까지 외운대. 나도 할래.',
        '나도 손 번쩍 들고 발표해 보고 싶어. 맞히는 걸로.',
      ],
      [
        '이번에는 진짜 공부한다. 진짜.',
        '이번에는 시험 전날 말고 그 전날부터 할래.',
        '애들 다 공부하더라. 나만 놀고 있었어.',
        '계획표 짜다가 하루 다 갔어. 이번에는 공부부터 할래.',
      ],
      [
        '이번에는 공부해야 돼. 나도 알아.',
        '지금 공부 안 하면 나중에 후회한대. 선배들이 다 그래.',
        '나 공부 한번 끝까지 해 보고 싶어.',
        '한 번만 제대로 공부해 볼래. 핑계 안 대고.',
        '오답 노트 새로 샀어. 이번에는 끝까지 쓸래.',
        '{친구}이/가 같이 공부하재. 나도 해 보려고.',
      ],
      [
        '이번에는 후회 안 하게 공부할래.',
        '작년에 못 본 단원부터 할래. 순서 다 적어 놨어.',
        '아는 문제 또 틀리는 거, 이번에는 그거부터 잡을래.',
        '요즘 책상에 앉는 게 덜 싫어. 이럴 때 해야 돼.',
      ],
    ],
    balance: [
      [
        '이번에는 골고루 할래. 노는 것도 골고루.',
        '공부도 하고 놀기도 할래. 순서는 내가 정하고.',
        '하나만 많이 하면 질려. 급식도 골고루 나오잖아.',
        '공부 반, 노는 거 반. 시간은 내가 잴게.',
        '*학원 간 날은 놀이터도 가야 돼. 그래야 공평하지.',
        '공부 한 번, 간식 한 번. 번갈아 하면 안 돼?',
      ],
      [
        '나 이번에는 너무 무리하지 말고 적당히 할래.',
        '공부할 때 하고 놀 때 놀게. 둘 다 할 거야.',
        '공부는 하는데, 공부만 하는 건 싫어.',
        '반은 {나}이/가 정하고 반은 내가 정할래.',
        '놀다가 공부하면 이상하게 잘돼.',
        '이번에는 버리는 과목 없이 해 볼래.',
        '운동도 좀 하고 공부도 좀 하고. 어때?',
        '공부만 하지도 말고 놀기만 하지도 말고.',
      ],
      [
        '한 과목만 파면 다른 게 무너져. 골고루 할래.',
        '밥 먹고 자고 공부하고. 그 순서로 할래.',
        '한쪽으로 몰면 오래 못 가. 나눠서 할래.',
        '하루에 몰아서 하는 것보다 매일 조금씩 하는 게 낫대. 그렇게 해 볼래.',
        '국어만 하다가 수학을 까먹었어. 섞어서 할래.',
        '저녁마다 한 시간은 놀고 나머지는 공부할래.',
        '한 과목만 몰아서 하니까 꼭 다른 과목에 구멍이 나더라.',
        '이번에는 꾸준히 갈래. 벼락치기 말고.',
      ],
      [
        '이번에는 길게 볼래. 작년에는 너무 급했어.',
        '매일 똑같이 공부한 애가 붙는대. 나도 그렇게 할래.',
        '잘하는 과목도 놓으면 안 되더라. 골고루 할래.',
      ],
    ],
    like: [
      [
        '나 이번에는 좋아하는 거 할래.',
        '좋아하는 거 하면 안 돼? 이번에만.',
        '좋아하는 거 일주일에 한 번 말고 매일 하고 싶어.',
        '나 하고 싶은 거 세 개나 돼. 하나만이라도 하게 해 줘.',
        '숙제 말고 내가 시작한 거 하나만 끝까지 해 볼래.',
        '재밌는 거 할 때는 나 밥도 안 남겨. 진짜야.',
        '놀 거 먼저 하고 숙제하면 안 돼? 까먹지는 않을게.',
        '{친구}은/는 매일 논대. 매일은 아니고 거의 매일.',
        '나 잘할 것 같은 게 하나 생겼어. 해 보면 안 돼?',
        '나 좋아하는 거 하는 꿈도 꿨어. 하게 해 줘.',
      ],
      [
        '내가 하고 싶은 거 하나만 넣어 줘. 나머지는 할게.',
        '좋아하는 거 할 때는 시간이 진짜 빨리 가.',
        '나 잘하는 거 하나 찾은 것 같아. …웃지 말고.',
        '좋아하는 거 하는 날은 아무도 안 깨워도 일어나잖아.',
        '하루에 30분만 내가 하고 싶은 거 할게. 시간은 {나}이/가 재.',
        '애들이 나보고 잘한다고 하는 게 하나 있어. 더 해 볼래.',
        '나 만들다 만 거 있잖아. 이번에는 그거 끝내고 싶어.',
        '좋아하는 거 밤에 몰래 하느니 낮에 하면 안 돼?',
        '나 좋아하는 거 할 때는 휴대폰도 안 봐. 알지?',
        '공부 먼저 할게. 좋아하는 거 하는 날만 없애지 마.',
        '하고 싶은 게 생겼어. 들어 보기만 해.',
      ],
      [
        '나 좋아하는 거 할 때만 안 졸려.',
        '하나쯤은 좋아서 하는 게 있어야지.',
        '생기부에 쓸 말도 결국 좋아하는 데서 나온대.',
        '좋아하는 거 먼저 하고 나면 나머지도 빨리 끝나더라.',
        '좋아하는 거 안 하니까 날마다 똑같아.',
        '진로 적는 칸에 쓸 게 좋아하는 거밖에 없어.',
        '일요일 저녁에는 내가 하고 싶은 거 하게 해 줘.',
        '하고 싶은 거 참는 것도 힘들어.',
        '동아리에서 하던 거 집에서도 해 볼래.',
      ],
      [
        '하루에 한 시간은 좋아하는 거 할래. 그래야 버텨.',
        '좋아하는 거 다 끊었더니 공부도 안 되더라.',
        '하루에 하나는 내가 고른 거 하고 싶어.',
      ],
    ],
    easy: [
      [
        '나 이번에는 좀 쉴래.',
        '*학원 차에서 자는 거 말고 침대에서 자고 싶어.',
        '나 주말에 아무 데도 안 가고 싶어. 놀이공원도.',
        '나 요즘 신발 신는 것도 힘들어. 진짜로.',
        '바쁜 거 싫어. 나 좀 천천히 지낼래.',
        '하루는 집에서 잠옷만 입고 놀래.',
        '*학원 가방 하루만 숨겨 두면 안 돼?',
      ],
      [
        '이번에는 알람 없이 살아 보고 싶어.',
        '나 요즘 그냥 다 피곤해. 이유는 없어.',
        '*학원 하나만 빼면 살 것 같아.',
        '이번에는 좀 천천히 할래. 숨은 쉬어야지.',
        '주말에 하루만 아무것도 안 하고 싶어.',
        '저녁 먹고 그냥 앉아 있고 싶어.',
        '나 요즘 대답하는 것도 힘들어.',
        '*학원 버스를 놓치고 싶어. 일부러.',
        '집에 오면 가방 내려놓을 힘도 없어.',
        '이번에는 저녁에 쉬는 날도 좀 넣어 줘.',
        '머리가 꽉 찼어. 좀 쉬었다 할래.',
        '나 요즘 {친구}이랑/랑 놀다가도 하품이 나. 쉬고 싶어.',
      ],
      [
        '나 좀 자고 싶어. 일요일만 말고.',
        '요즘 책을 펴도 글자가 안 들어와.',
        '조금만 천천히 하면 안 돼? 그만두지는 않을게.',
        '하루만 쉬면 나머지는 할 수 있을 것 같아.',
        '일주일에 하루만 저녁에 쉬게 해 줘. 뭐 할지는 묻지 말고.',
        '나 요즘 웃은 게 언제인지 모르겠어.',
        '눈이 뻑뻑해서 글자가 두 개로 보여.',
        '이번에는 속도 좀 줄일래. 넘어질 것 같아.',
        '주말에 바람 좀 쐬고 오면 안 돼?',
        '같은 문제를 계속 읽고만 있어. 좀 쉴래.',
        '밥 먹을 때는 시험 얘기 안 하면 안 돼?',
        '별거 아닌 걸로 자꾸 화나. 쉬어야 되나 봐.',
      ],
      [
        '일주일에 하루는 책 없이 걷고 싶어.',
        '나 지금 좀 쉬어야 수능까지 버텨.',
        '요즘 앉아만 있고 머리에는 안 들어와.',
      ],
    ],
    save: [
      [
        '*이번에는 학원비 좀 아끼자.',
        '*나 학원 하나 안 다녀도 돼. 그 돈으로 치킨 먹자.',
        '우리 집 돈 없어? 나 편의점 안 가도 돼.',
        '나 용돈 조금 줄여도 돼. 조금만.',
      ],
      [
        '우리 돈 아껴야 되지? 나 괜찮아.',
        '인강으로 해 볼게. 학원보다 훨씬 싸잖아.',
        '나 운동화 안 사 줘도 돼. 진짜로. …내년에는 사 줘.',
        '문제집은 선배 거 받아서 풀면 돼. 선배가 앞에 세 장만 풀었더라.',
      ],
      [
        '학원 더 안 넣어도 돼. 나 혼자 해 볼게.',
        '인강이면 충분해. 어차피 내가 하는 거잖아.',
        '돈 때문에 걱정하는 거 나도 들었어. 아껴서 할게.',
        '저녁은 학교 급식으로 먹을게. 그게 더 싸.',
      ],
      [
        '재수하는 데 얼마 드는지 나도 알아. 아껴 쓸게.',
        '독서실만 있으면 돼. 나머지는 내가 할게.',
        '작년 책 그대로 봐도 돼. 안 푼 게 더 많아.',
      ],
    ],
  }
  // 회사에 먼저 뽑힌 고3은 시험도 학원도 없다. 공부와 돈을 두고는 이 말을 하고, 나머지 방향에서는 bookWants 에 걸리는 말만 뺀다.
  const jobWants = {
    study: ['회사에서 쓰는 말부터 외울래. 하나도 못 알아듣겠어.', '자격증 공부 다시 할래. 졸업하기 전에 하나 더 따게.', '영어 설명서 읽는 거 연습할래. 기계가 다 외국 거래.'],
    save: ['나 이제 돈 벌 거잖아. 학원비 같은 거 안 써도 돼.', '옷 안 사 줘도 돼. 어차피 작업복만 입어.', '첫 월급 나올 때까지는 아껴서 쓸게.'],
  }
  const bookWants = /과목|국어|공부|생기부|진로|동아리|책을 펴도|문제를|시험|벼락치기/,
    // 기숙사에 사는 아이는 평일에 집에 없고 일요일 저녁에는 학교로 돌아간다.
    homeWants = /학교 급식으로|일요일 저녁에는|집에만 있고|집에 바로|집에도 좀|집에서 하는 게|집안일/
  // 바란 대로 보낸 계절 뒤. 앞에 '지난가을'이 붙는다. 둘째 줄은 그동안 사이가 틀어졌을 때 하는 말이다.
  const again = [
    [
      '처럼 해. 괜찮았어.',
      '처럼 하자. 딱 좋았어.',
      '이 좋았어. 또 그렇게 해.',
      '처럼 하자. 나 무슨 요일에 뭐 하는지 다 외웠어.',
      '처럼 하자. 바꾸면 또 적응해야 돼.',
      '처럼만 해 줘. 더 바라지도 않아.',
      '처럼 하면 돼. 뭘 또 물어봐.',
      '처럼 해. 나 그때 재미있었어.',
      '처럼! 이번에는 대답 빨리 했지?',
      '이 나았어. 그 앞보다 훨씬.',
      '처럼 하자. 괜히 건드리지 말고.',
      '처럼 할래. 이제 손에 익었어.',
      '처럼 하면 안 돼? 잘 굴러가는데.',
      '처럼 해 줘. {다른부모}한테도 말해 놨어.',
      '이 나한테 딱 맞았어.',
      '처럼 가자. 계획표도 그대로 붙여 놨어.',
      '처럼 하자. 고칠 데가 없어.',
    ],
    [
      '처럼 해. 자꾸 바꾸지 말고.',
      '처럼. 더 할 말 없어.',
      '처럼 해. 아무렇게나.',
      '처럼 하면 되잖아. 왜 또 불러.',
      '처럼. 이제 내 방 문 닫아도 돼?',
      '처럼 해. 바꿔 봐야 똑같아.',
      '처럼 해. 말 길게 안 할래.',
      '이랑 똑같으면 됐지, 뭐.',
      '처럼 해. 나 물만 마시고 들어갈래.',
      '처럼 하든지. 물어봐 줘서 고맙긴 하네.',
    ],
    [
      '처럼 할래. 학원만 좀 빼고.',
      '처럼 하는데, 학원은 더 넣지 마.',
      '이 나쁘지는 않았어. 학원만 좀 적으면.',
      '처럼 하는데 일주일에 하루 저녁은 쉬게 해 줘.',
      '이 좋긴 했어. 너무 빡빡한 것만 빼면.',
      '처럼 할게. 대신 하루는 일찍 끝내 줘.',
      '처럼 하자. 수업만 하나 줄여서.',
    ],
  ]
  // 아이가 바라는 카드에 붙는 말. 그 카드에 적힌 일을 두고 하는 말이라야 한다. 초등, 중학교, 고등학교, 재수 차례다.
  const cardWords = {
    study: [['나 이번에는 공부할래!', '문제집 다 풀어 볼래!'], ['이번에는 공부 좀 할래', '나 공부할 거야, 진짜로'], ['이번에는 공부할래', '학원 더 다녀도 돼'], ['공부만 할게', '이번에는 끝까지 할게']],
    balance: [['공부도 하고 놀기도 할래!', '반은 놀고 반은 공부!'], ['공부도 하고 놀기도 할래', '적당히 하는 게 좋아'], ['한 과목만 파기는 싫어', '나눠서 골고루 할래'], ['매일 조금씩 나눠서 할게', '한쪽으로 몰지는 말자']],
    like: [['좋아하는 거 할래!', '나 하고 싶은 거 있어!'], ['내가 좋아하는 거 할래', '하고 싶은 거 하나만'], ['좋아하는 것도 하고 싶어', '하고 싶은 게 생겼어'], ['좋아하는 것도 조금 할래', '하루에 하나는 내가 고를래']],
    easy: [['나 좀 쉴래!', '늦잠 자고 싶어!'], ['나 좀 쉬고 싶어', '학원 좀 줄여 줘'], ['나 좀 쉬고 싶어', '잠 좀 자고 싶어'], ['조금만 쉬었다 할래', '잠부터 좀 잘게']],
    save: [['학원 하나 안 다녀도 돼!', '돈 아껴서 치킨 먹자!'], ['인강으로 해 볼게', '학원 하나 줄여도 돼'], ['학원 안 늘려도 돼', '인강으로 할게'], ['독서실만 있으면 돼', '작년 책으로 할게']],
  }
  // 학교에서 큰일을 겪는 아이는 신이 나서 말하지 않는다.
  const wishWordOf = (key) => cardWords[key][stage(s)][Math.floor(s.turn / 3) % 2].replace(hurtKid() ? /!/g : /$^/, '')
  // 계절마다 앉는 자리가 다르다. 겨울 거실 창밖에는 눈이 온다. 짝수 해와 홀수 해를 번갈아 쓴다.
  // 카드를 고를 때마다 표정이 바뀌어야 하므로 얼굴이 나오는 자리만 쓴다.
  const rooms = [['kitchen', 'living'], ['living'], ['desk', 'kitchenNight'], ['living']]
  const count = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두']
  // 피곤함과 스트레스가 이만큼 되면 탈이 난다. course.js 의 경고와 같은 숫자다.
  const danger = 62,
    tense = 65,
    // 막대는 모두 0에서 100까지다. 피곤함은 70부터 탈이 나는 칸으로 칠한다. 가족 판과 같은 숫자다.
    ill = 70
  // 수영장 사진은 없어서 그려 넣는다. 위에서 내려다본 레인 다섯 줄이고, 물결은 season.css 가 흔든다.
  const lane = (y, x, cap, i) =>
    `<g class="sn-swim" style="--i:${i}"><path d="M${x - 24} ${y}h20M${x - 34} ${y - 5}h14M${x - 32} ${y + 5}h12"/>` +
    `<circle cx="${x}" cy="${y}" r="6" fill="${cap}"/><path d="M${x + 5} ${y - 4}l9 -5" class="sn-arm"/></g>`
  const pool =
    '<svg class="sn-pool" viewBox="0 0 160 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<rect width="160" height="96" fill="#4fb3c9"/><path class="sn-ripple" d="' +
    [8, 27, 46, 65, 84].map((y) => `M-20 ${y}q10 -5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0`).join('') +
    '"/><path class="sn-ropes" d="M0 18H160M0 37H160M0 56H160M0 75H160"/>' +
    [
      [9, 96, '#d8604a'],
      [28, 120, '#f2ead6'],
      [47, 72, '#f2bd4a'],
      [58, 104, '#7d5bb5'],
      [85, 88, '#3f8f63'],
    ]
      .map(([y, x, cap], i) => lane(y, x, cap, i))
      .join('') +
    '<rect width="7" height="96" fill="#efe3c4"/><rect x="153" width="7" height="96" fill="#efe3c4"/></svg>'
  let v = null

  // 그림과 칩은 다른 파일이 만든다. 그 파일이 빠져도 화면은 열린다.
  const pic = (name, size) => (typeof icon === 'function' ? icon(name, size) : '')
  const face = (who, mood, size) => (typeof avatar === 'function' ? avatar(s, who, dim(who, mood), size) : '')
  const art = (key) => (typeof cardArt === 'function' ? cardArt(artNo[key]) : '')
  // 이번 계절에만 나오는 카드는 방향 카드와 달리 그 자리에서 찍은 사진을 붙인다.
  const onlyArt = (only) => (only.art === 'pool' ? pool : typeof photo === 'function' ? photo(onceSay(s, only, 'place'), s) : '')
  const chips = (list) => (typeof chipRow === 'function' ? chipRow(list) : '')
  const say = (text) => tell(s, text)
  // 누르는 것은 모두 data-sn(무엇을)과 data-key(어느 것)를 단 단추다. 아래의 press 가 받는다.
  const knob = (name, sn, key, body, more = '') =>
    `<button type="button" class="${name}" data-sn="${sn}" data-key="${key}" ${more}>${body}</button>`
  const picked = (yes) => `aria-pressed="${!!yes}"`
  const phone = () => matchMedia('(max-width: 810px)').matches
  // 옆으로 눕힌 휴대폰. 폭은 넓어도 키가 낮아서 세 달 뒤를 휴대폰처럼 추려 보인다.
  // ‘자세히’ 창에서는(full) 휴대폰에서도 다 보인다.
  const slim = () => !!v.sheet || (phone() && !v.full) || matchMedia('(max-height: 500px)').matches
  // 왼쪽 판에 걱정거리를 세 줄까지 적을 만큼 키가 큰 화면인가
  const tall = () => !slim() && innerHeight / zoom >= 830
  const nowSeason = () => seasons[seasonOf(s)]
  const pastSeason = () => seasons[(seasonOf(s) + 3) % 4]
  // 짝이 짐을 싸서 나가 있는 동안에는 식탁에 나 혼자 앉고, 짝은 문자로 말한다.
  const away = () => on(s, 'separate')
  const partnerName = () => say('{짝}') + (away() ? '의 문자' : '')
  const boarding = () => s.repeatMode === 3 && year(s) >= 10
  // 과학고와 영재학교의 학기 중. 아이가 두 주에 한 번만 집에 온다(crises.js 의 inDorm).
  const dormKid = () => typeof inDorm === 'function' && inDorm(s)
  // 회사에 먼저 뽑힌 고3. 수능을 안 보고, 고3 12월에도 이 화면이 열린다.
  const jobKid = () => on(s, 'hired') && year(s) === 9
  // 재수종합반은 아침부터 밤 열 시까지다. 평일 저녁은 학원에서 보내니 고를 것은 주말 이틀뿐이다.
  const allDay = () => s.repeatMode === 2 && year(s) >= 10 && !passed()
  const locked = (d) => allDay() && d < 5
  const examIn = () => (year(s) >= 10 ? 128 : 116) - s.turn
  const passed = () => finished(s) || (examIn() < 1 && !jobKid())

  // ── 처음 하는 집 ────────────────────────────────────
  // 한 판도 안 해 본 기기의 첫 집은 봄에 방향, 내 일, 취미만 고른다. 학원 가는 날은 알아서 짜 두고, 나머지는 철마다 한 장씩 뒤집어 연다.
  // s.flags.steps 에는 뒤집어 본 카드가 적힌다. 이 칸이 없는 집(옛 저장, 2회차, 고3 한 해)은 처음부터 다 열려 있다.
  const knows = () => {
    if (s.elder || read(archiveKey, []).length || read('kipsi-rounds-2', 0)) return true
    return [read(previousKey), ...(read(bookmarkKey, []) || [])].some((z) => z?.turn >= START + 3)
  }
  const extras = [
    { key: 'week', at: START + 3, name: '일주일 시간표', line: '요일을 누르면 그날 저녁에 뭘 할지 바꿀 수 있어요. 학원을 하루 빼거나 쉬는 날을 하루 더 넣어 보세요.' },
    { key: 'more', at: START + 6, name: '세 달 뒤 자세히', line: '이제 과목마다 얼마나 느는지, 부부 사이와 내 체력은 어떻게 되는지까지 정하기 전에 볼 수 있어요.' },
    { key: 'keep', at: START + 12, name: '1년 동안 이대로', line: '지금 방향이 마음에 들면 1년을 한 번에 맡길 수 있어요. {아이}이/가 많이 지치거나 통장이 비면 그때는 다시 물어봐요.' },
  ]
  const locks = (key) => !!s.flags.steps && s.turn < extras.find((x) => x.key === key).at
  const fresh = () => (s.flags.steps && !passed() ? extras.find((x) => s.turn >= x.at && !s.flags.steps.includes(x.key)) : null)
  // 시간표를 못 바꾸는 첫 봄에는 어느 방향을 골라도 취미 저녁이 하루는 있다.
  function withHobby(board) {
    if (!locks('week') || hobbyIn(board)) return board
    const d = board.findLastIndex((k, i) => k === 'rest' && !nightAt(i))
    return board.map((k, i) => (i === d ? 'hobby:' + favoriteHobby(s) : k))
  }

  // ── 큰일이 벌어진 집 ────────────────────────────────
  // 따돌림이 한창이거나 부부가 몇 주째 말을 안 하는 집에서는 아무도 활짝 웃지 않는다. 신나는 소리도 안 난다.
  const heavy = () => !passed() && gloomy(s)
  const hurtKid = () => heavy() && aching(s)
  function dim(who, mood) {
    if (!heavy()) return mood
    if (who === 'child') return /cheer|giggle|proud|shy/.test(mood) || (mood === 'home' && hurtKid()) ? 'quiet' : mood
    return mood === 'smile' ? 'tired' : mood
  }
  // 셋이 함께 나오는 그림에서는 아이가 웃으면 부모도 따라 웃는다.
  const stand = (cast) => ({
    ...cast,
    ...(cast.face && { face: heavy() && cast.who === 'family' && cast.face === 'home' ? 'quiet' : dim('child', cast.face) }),
    ...(cast.tone && { tone: dim('partner', cast.tone) }),
  })
  const glad = (soft) => sfx(heavy() ? soft : 'cheer')
  // 학교 아이들 사이에서 일이 벌어진 동안 아이가 바라는 것. 앞은 당한 아이와 학교에 못 가는 아이, 뒤는 놀린 아이의 말이다.
  // * 가 붙은 말은 학원에 다니는 아이만 한다.
  const hushWants = [
    {
      study: [
        '나 그냥 문제집 풀래. 풀고 있으면 다른 생각이 안 나.',
        '이번에는 공부할래. 책상에 앉아 있으면 아무도 말 안 시키잖아.',
        '시험이라도 잘 보고 싶어. 그거 하나는 내가 할 수 있으니까.',
      ],
      balance: [
        '저녁마다 할 거 하나씩 정해 줘. 비어 있으면 자꾸 학교 생각이 나.',
        '공부도 좀 하고, 집에도 좀 있고. 반반이면 돼.',
      ],
      like: [
        '좋아하는 거 할래. 그거 할 때는 학교 생각이 안 나.',
        '나 좋아하는 거 하나만 하게 해 줘. 혼자 하는 걸로.',
        '만들다 만 거 마저 하고 싶어. 그건 집에서 혼자 해도 되잖아.',
      ],
      easy: [
        '아무 데도 안 가는 날이 있으면 좋겠어. 하루라도.',
        '아침에 일어나는 게 제일 힘들어. 이번에는 좀 쉬면 안 돼?',
        '저녁에는 집에만 있고 싶어. 그거면 돼.',
      ],
      save: [
        '*학원 하나 안 다녀도 돼. 거기도 우리 학교 애들 와.',
        '인강으로 할게. 집에서 하는 게 나아.',
        '나 돈 쓸 데 없어. 용돈 줄여도 돼.',
      ],
    },
    {
      study: ['공부할게. 지금은 그거 말고 할 말이 없어.', '문제집 풀래. 폰 보고 있으면 그 일만 생각나.'],
      balance: [
        '저녁마다 할 일을 정해 줘. 아무것도 안 하면 그 일만 생각나.',
        '공부도 하고 집안일도 할게. 뭐라도 시켜 줘.',
      ],
      like: [
        '나 하던 거 하나만 하면 안 돼? 폰은 안 볼게.',
        '좋아하는 거 할 때만 그 생각이 안 나. …이런 말 하면 안 되나?',
      ],
      easy: ['나 좀 쉬고 싶어. 요즘 잠이 안 와.', '학교 끝나면 집에 바로 올래. 애들이 다 내 얘기만 해.'],
      save: ['*학원 하나 안 다녀도 돼. 거기 애들도 그 일을 다 알아.', '인강으로 할게. 집에서 하는 게 나아.'],
    },
  ]
  const byMates = /\{친구\}|친구|애들|놀이터/
  const lonesome = () => !passed() && shunned(s)
  // 많이 잦아든 뒤에는 보통 때 하던 말로 돌아온다. 그때도 친구와 논다는 말만은 빼놓는다.
  const hushed = () => lonesome() && (affairHeavy(s) || s.affair?.heat >= 30)
  const hushList = () => {
    const list = hushWants[affairs[affairOf(s) ? s.affair.id : s.scar.id]?.blame ? 1 : 0][v.o.wish.dir]
    return list.filter((w) => (w[0] !== '*' || lessonCount(s.board)) && !(dormKid() && homeWants.test(w)))
  }
  const plainWant = (w) => w.replace(/^\*/, '')
  // 새벽까지 폰을 보느라 못 일어나는 아이가 휴대폰은 안 본다거나 알아서 일어난다고 하지는 않는다.
  const upLate = /휴대폰|깨워|깨우|알람|밤에|새벽/
  const clash = () => (lonesome() ? byMates : !passed() && affairOf(s) && s.affair.id === 'night' ? upLate : null)
  // 방향을 정하는 화면에서 아이가 하는 말. 엔진이 고른 말에 친구 이야기가 있으면 바꾼다.
  function wishText() {
    const said = v.o.wish.text,
      mates = [byMates, ...say('{친구} {단짝}').split(' ')]
    if (clash() === upLate && upLate.test(said)) return say('“' + plainWant(plainList()[0] || '이번에는 푹 쉬게 해 줘.') + '”')
    if (!lonesome() || (!hushed() && !mates.some((w) => (w.test ? w.test(said) : said.includes(w))))) return said
    const all = hushList(),
      rest = all.filter((w) => w !== v.want),
      // 할 말이 하나뿐이면 방금 한 말이라도 다시 한다.
      list = rest.length ? rest : all
    return say('“' + plainWant(list[s.turn % list.length]) + '”')
  }
  // 부탁을 들어줬을 때와 안 들어줬을 때. 아이 일로 집이 무거울 때는 농담으로 대답하지 않는다.
  const hushSaid = (heard) =>
    (heard
      ? ['“응. 그렇게 할게.”', '“고마워. 나 방에 들어갈게.”', '“진짜? 그럼 됐어.”']
      : ['“…알았어. 그렇게 할게.”', '“그럼 그냥 그렇게 해.”', '“응. 뭐, 할 수 없지.”'])[Math.floor(s.turn / 3) % 3]
  // 새 가족과 재수 첫 달에는 되풀이할 지난 계절이 없다.
  const repeats = () => !v.first && s.turn !== 120
  // 두 번째 계절부터, 그리고 2회차 집은 바꿀 카드만 고른다. 자동 플레이는 하던 대로 한 걸음씩 짚는다.
  const veteran = () => typeof roundOf === 'function' && roundOf(s) > 1
  const brisk = () => (repeats() || veteran()) && !autoOn()
  // 지난 세 달을 한정 카드로 보냈으면 그 이름. 이번에는 그 카드가 없으니 ‘지난여름처럼’이라고 하지 않는다.
  const lastOnce = () => (typeof onceNow === 'function' ? onceNow(s) : null)
  const kindOf = (key) => (lessonKind(key) ? 'lesson' : /^(study|online|self)/.test(key) ? 'self' : 'free')
  // 자리가 끝난 현강처럼 이제 넣을 수 없는 저녁은 쉬는 저녁으로 바꿔 보여 준다. 수능 뒤에는 공부하던 저녁이 다 빈다.
  const usable = (board) =>
    board.map((k, d) => {
      if (passed() && kindOf(k) !== 'free') return d % 2 ? 'rest' : 'hobby:' + (d % 4 ? 1 : favoriteHobby(s))
      if (locked(d)) return 'self:' + [1, 2, 0, 3, 4][d]
      return slotReason(s, k, d, s.board) ? 'rest' : k
    })
  const sameBoard = (a, b) => a.join() === b.join()
  // 그 방향의 추천 시간표. 종합반에 다니는 아이는 방향에 따라 주말이 갈린다.
  function tip(dir) {
    const board = usable(v.o.dirs.find((d) => d.key === dir)?.board || [])
    if (!board.length || !allDay()) return board
    const [a, b] = weakOrder(s),
      play = 'hobby:' + favoriteHobby(s)
    const ends = {
      study: ['academy:' + a, 'self:' + b],
      balance: ['self:' + a, 'family'],
      like: [play, play],
      easy: ['rest', 'family'],
      save: ['self:' + a, 'self:' + b],
    }
    return usable([...board.slice(0, 5), ...ends[dir]])
  }
  // 학원비가 밀려 끊긴 저녁은 내가 비운 게 아니다. 같은 방향을 다시 고르면 빈 칸을 채워서 내민다.
  // 내 손으로 비운 저녁(ownBoard)은 그대로 둔다.
  const blank = (board) => board.filter((k) => k === 'rest').length
  function refill() {
    if (!repeats() || v.sheet || passed() || s.flags.ownBoard || v.o.now.dir === 'easy') return 0
    const more = blank(usable(v.o.now.board)) - blank(tip(v.o.now.dir))
    return more > 1 ? more : 0
  }
  function filled(board, plan) {
    const left = [...plan].filter((k) => k !== 'rest'),
      take = (i) => (i < 0 ? '' : left.splice(i, 1)[0])
    board.forEach((k) => take(left.indexOf(k)))
    // 이미 배우는 과목보다 빠진 과목을 먼저 넣는다.
    const had = board.map(slotSubject),
      fits = (k, d) => !slotReason(s, k, d, s.board)
    let n = blank(board) - blank(plan)
    return board.map((k, d) => {
      if (k !== 'rest' || n < 1) return k
      const at = left.findIndex((x) => fits(x, d) && !had.includes(slotSubject(x))),
        got = take(at < 0 ? left.findIndex((x) => fits(x, d)) : at)
      if (got) n--
      return got || k
    })
  }
  // 카드마다 내미는 시간표. 지난 계절과 같은 방향이면 다니던 저녁을 이어 간다.
  function boardOf(dir, once) {
    if (once) return withNight(usable(onceCard(once).board))
    if (!repeats() || dir !== v.o.now.dir) return dressed(withHobby(withNight(tip(dir))))
    const old = usable(v.o.now.board)
    return dressed(withNight(refill() ? vows.board(s, filled(old, tip(dir))) : old))
  }
  // ── 취미 저녁 ──
  // 이 시간표에서 가장 많이 하는 취미의 번호. 아이가 정한 저녁은 빼고 센다. 없으면 0 이다.
  // 가족 나들이와 밀린 공부는 힘이 붙는 취미가 아니라서 세지 않는다. 이번 계절에만 카드를 쓴 다음 계절에 남아 있을 수 있다.
  function hobbyIn(board) {
    const n = {}
    board?.forEach((k, d) => /^hobby:[1-5]$/.test(k) && !nightAt(d) && (n[k.slice(6)] = (n[k.slice(6)] || 0) + 1))
    return +(Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 0)
  }
  const swapHobby = (board, to) => {
    const from = 'hobby:' + hobbyIn(board)
    return board.map((k, d) => (k === from && !nightAt(d) ? 'hobby:' + to : k))
  }
  // 이번 계절에 취미를 새로 골랐으면 카드를 바꿔도 그 취미가 따라간다.
  const dressed = (board) => (v.hobby ? swapHobby(board, v.hobby) : board)
  // 수능이 끝났거나 재수하는 해, 이번 계절에만 나온 카드는 취미를 고르지 않는다.
  const hobbyOpen = () => typeof gifts !== 'undefined' && !v.sheet && !v.once && !passed() && year(s) < 10 && !!v.board
  const hobbyNames = { 1: '친구', 2: '실험', 3: '운동', 4: '책', 5: '그림' }
  function hobbyTile(r, now) {
    const wish = r.hobby === s.wish
    return knob(
      'sn-gift',
      'hobby',
      r.hobby,
      `${pic(slotIcon('hobby:' + r.hobby), locks('week') ? 34 : 24)}<span><b>${hobbyNames[r.hobby]}</b>${giftDay.pips(r.lv)}</span>${wish ? `<em>${face('child', 'giggle', 20)}</em>` : ''}`,
      `${picked(r.hobby === now)} aria-label="${hobbies[r.hobby][0]}, ${r.name} ${r.lv}단계${wish ? say(', {아이}이/가 하고 싶대요') : ''}"`,
    )
  }
  // 그 취미를 몇 번 했고 몇 번 더 하면 무엇이 좋아지나. [앞줄, 뒷줄]
  function hobbyWords(now) {
    const r = gifts.rows(s).find((r) => r.hobby === now),
      months = Math.max(0, Math.min(v.keep ? 12 : 3, 117 - s.turn)),
      nights = v.board.filter((k) => k === 'hobby:' + now).length * 4 * months,
      did = r.n ? `${r.did} ${r.n}번.` : `아직 한 번도 안 했어요.`,
      wish = now === s.wish ? say(' {아이}이/가 요즘 제일 하고 싶어 해요. 의욕이 3 올라요.') : ''
    if (r.next == null) return [`${did} ${r.name}이 3단계까지 다 찼어요.`, wish || say(`{아이} ${gifts.gain(r.key, 3)}.`)]
    const soon = nights >= r.need
    // 처음 보는 사람은 이 다섯 칸이 무엇인지 모른다. 저녁과 횟수를 먼저 잇는다.
    if (!r.n) return [`취미는 <b>${hobbies[now][0]}</b>. ${r.next}번 하면 <b>${r.name} 1단계</b>가 돼요.`, wish || say(`1단계가 되면 {아이} ${gifts.gain(r.key, 1)}.`)]
    return [
      `${did} ${soon ? `${v.keep ? '1년 안에' : `이번 ${nowSeason()}에`} <b>${r.name} ${r.lv + 1}단계</b>가 돼요.` : `<b>${r.name} ${r.lv + 1}단계</b>까지 ${r.need}번 남았어요.`}`,
      wish || say(`${r.lv + 1}단계가 되면 {아이} ${gifts.gain(r.key, r.lv + 1)}.`),
    ]
  }
  function hobbyStrip() {
    if (!hobbyOpen()) return ''
    const now = hobbyIn(v.board)
    // 약속을 지킨 아이가 정한 저녁에 친구랑 노는데 취미가 없다고 하면 표와 말이 안 맞는다.
    if (!now) return `<p class="sn-nogift">${night()?.key.startsWith('hobby:') ? say(`${'월화수목금토일'[night().day]}요일 저녁에 뭐 할지는 {아이}이/가 정했어요.`) : `이번 ${nowSeason()}에는 취미 저녁이 없어요.`}</p>`
    const [first, more] = hobbyWords(now)
    if (locks('week'))
      return `<h2 class="sn-hobbyask">취미 저녁에는 뭘 할까?</h2><div class="sn-gifts sn-big" role="group" aria-label="취미 저녁에 할 것">${gifts.rows(s).map((r) => hobbyTile(r, now)).join('')}</div>
        <p class="sn-giftsay">${first} ${more}</p>`
    return `<div class="sn-gifts" role="group" aria-label="취미 저녁에 할 것">${gifts.rows(s).map((r) => hobbyTile(r, now)).join('')}</div><p class="sn-giftsay">${first} <span data-drop="2">${more}</span></p>`
  }
  // 약속을 지킨 아이가 벌써 도장을 찍어 둔 저녁. 카드를 바꿔도 그 칸은 그대로 있다.
  const night = () => (passed() || typeof childNight !== 'function' ? null : childNight(s))
  const nightAt = (d) => night()?.day === d
  function withNight(board) {
    const mine = night()
    return mine && board.length ? board.map((k, d) => (d === mine.day ? mine.key : k)) : board
  }
  const plannedBoard = () => (v.sheet ? v.base : boardOf(v.dir, v.once))
  // 지난 계절과 같은 카드를 고르고 있나
  const sameDir = () => !v.once && v.dir === v.o.now.dir
  // 이번 계절에만 나온 카드는 한두 장이다. 화면에서는 once, once2 로 부르고 저장에는 카드 이름을 적는다.
  const onceCards = () => v.o.dirs.filter((d) => d.only)
  const onceCard = (key) => onceCards().find((d) => !key || d.only.key === key || d.key === key)
  const cardKey = (kind) => (kind === 'dir' && v.once ? onceCard(v.once).key : v[kind])
  const onceWord = () => (onceCards().length > 1 ? '두 장' : '한 장')
  // 추천보다 저녁을 더 비워 두었으면 내가 일부러 비운 것이다. 다음 계절에도 채우지 않는다.
  function keepBlank(board, plan, turned) {
    if (blank(board) > blank(plan)) s.flags.ownBoard = true
    else if (turned) delete s.flags.ownBoard
  }

  // ── 말 ──────────────────────────────────────────────
  function askChild() {
    if (passed()) return '수능이 끝났다. 이제 뭘 할까?'
    if (year(s) >= 9 && !jobKid()) return (s.turn === 120 ? '다시 ' : '수능까지 ') + count[examIn()] + ' 달, 어떻게 지낼까?'
    // 휴대폰에서는 말풍선이 무대의 날짜표를 덮는다. 몇 학년인지는 제목에서 보이게 한다. 폭이 좁으면 접는다.
    return say(`<span class="sn-when">${v.o.label}, </span>{아이}은/는 어떻게 지낼까?`)
  }
  // 회사에 먼저 뽑힌 고3의 다섯 장. 학원과 진도 이야기를 하지 않는다.
  const jobCards = {
    study: '저녁에 기계 책과 자격증 책을 본다.',
    balance: '일할 준비도 하고 놀기도 한다.',
    like: '저녁마다 좋아하는 걸 하게 둔다.',
    easy: '저녁에는 아무것도 안 시키고 푹 쉬게 둔다.',
    save: '학원은 안 다닌다. 용돈도 조금만 쓴다.',
    near: '저녁을 같이 먹으면서 오늘 어땠는지 들어 준다.',
    info: '아이를 먼저 취직시킨 부모들을 만나 얘기를 듣는다.',
  }
  // 기숙 학원에 간 아이 옆에는 있어 줄 수 없고, 나가 있는 짝과는 밖에서 만난다. 같은 역할을 그 상황의 말로 바꾼다.
  function words(card) {
    if (passed() && winter[card.key]) return { ...card, ...winter[card.key] }
    if (card.key === 'near' && boarding())
      return { ...card, name: '전화를 기다린다', line: '일요일 저녁에 십 분 통화한다. 반찬은 택배로 보낸다.', bad: '내 체력이 조금 빠져요' }
    // 이름은 그대로 두고 하는 일만 그 집에 맞춘다.
    if (card.key === 'near' && dormKid()) return { ...card, line: '금요일에 데리러 가고 날마다 전화를 받는다.' }
    if (jobKid() && jobCards[card.key]) return { ...card, line: jobCards[card.key], ...(card.key === 'info' && { good: '회사 생활이 어떤지 미리 알아요' }) }
    if (card.key === 'us' && away()) return { ...card, line: '토요일마다 밖에서 만나 밥을 먹는다.' }
    // 돈이 없어서 학원이 하나도 안 들어가는 집에서는 학원을 늘리거나 줄인다고 하지 않는다.
    const bare = { study: '집에서 공부하는 저녁을 늘리고 진도를 빨리 나간다.', easy: '공부하는 저녁을 줄이고 푹 쉰다.' }[card.key]
    // 학원을 두 번까지로 정한 집은 힘을 줘도 학원이 안 는다.
    if (card.key === 'study' && vows.on(s, 'two') && !card.only && !passed() && !boarding() && !allDay() && !dormKid() && !jobKid() && lessonCount(boardOf('study'))) return { ...card, line: '학원은 그대로 두고 집에서 공부하는 저녁을 꽉 채운다.' }
    if (bare && !card.only && !passed() && !boarding() && !allDay() && !dormKid() && !jobKid() && !lessonCount(boardOf(card.key))) return { ...card, line: bare }
    return card
  }
  function reviewLine(r) {
    if (r.text) return r.text
    if (hurtKid()) return '아이한테 큰일이 있어서 온 식구가 마음이 무거운 세 달이었다.'
    if (r.현금 <= -150) return '통장을 볼 때마다 한숨이 나오는 세 달이었다.'
    if (r.피로 >= 12) return say(dormKid() ? '{아이}이/가 많이 지쳐서 집에 오는 주말마다 점심때까지 잤다.' : '{아이}이/가 많이 지쳐서 토요일마다 점심때까지 잤다.')
    if (r.신뢰 <= -4) return say('{아이}은/는 뭘 물어도 “어” 아니면 “몰라”였다.')
    if (r.신뢰 >= 3) return say('{아이}이/가 먼저 말을 거는 날이 늘었다. 반은 용돈 얘기지만 그래도 좋다.')
    if (r.과목합 >= 7 && !jobKid()) return subjectName(r.best[0]) + ' 문제집을 웬일로 끝까지 다 풀었다.'
    if (coldWeeks(s) > 0) return '부부가 말을 안 해서 할 말은 냉장고에 메모로 붙이고 지냈다. 이렇게 살아도 되나 싶다.'
    return s.affair || troubles().length ? '신경 쓸 일이 많아서 세 달이 어떻게 갔는지 모르겠다.' : '큰일 없이 세 달이 지나갔다. 이만하면 됐지.'
  }
  // 1년 동안 묻지 않기로 했는데 다시 물을 때는 까닭을 먼저 말한다.
  function whyNow() {
    if (!(s.flags.keepUntil >= s.turn)) return ''
    const why =
      s.turn === 120
        ? '재수를 시작해서'
        : [48, 84].includes(s.turn)
          ? '학교가 바뀌어서'
          : s.피로 >= 66
            ? '{아이}이/가 너무 지쳐서'
            : s.현금 < 0
              ? '통장이 비어서'
              : '못 가게 된 수업이 있어서'
    return say('1년은 그대로 가기로 했는데, ' + why + ' 다시 정해요.')
  }
  // 오래 미룬 일은 카드에 적히고, 짝이 먼저 말을 꺼낸다.
  const longAgo = (n) => (n < 12 ? (count[n] || '열한') + ' 달째' : n < 24 ? '1년 넘게' : Math.floor(n / 12) + '년 넘게')
  const reminders = {
    near: [
      '“{아이}이/가 요즘 당신 언제 오냐고 자꾸 물어.”',
      '“당신이 {아이} 옆에 앉아 본 게 언제야?”',
      '“{아이}이/가 요즘 무슨 노래 듣는지 알아? 나도 어제 알았어.”',
      '“지난주에 {아이}이랑/랑 무슨 얘기 했어? 밥 먹으라는 말 빼고.”',
    ],
    work: [
      '“당신 보너스 나오면 카드값부터 갚기로 했잖아. 보너스는 언제 나와?”',
      '“당신 회사 일 너무 미루는 거 아니야? 박 부장님이 뭐라고 안 하셔?”',
      '“올해 월급 얘기는 했어? 작년에도 말 못 하고 그냥 넘어갔잖아.”',
      '“당신 요즘 회사에서 제일 먼저 나온다며. 눈치 안 보여?”',
      '“야근 수당이 안 들어온 지 꽤 됐더라. 회사 일은 언제 챙길 거야?”',
      '“요즘 회식 얘기가 하나도 없네. 당신만 빼고 하는 거 아니야?”',
      '“옆자리 후배가 먼저 승진했다며. 당신은 괜찮아?”',
    ],
    info: [
      '“다른 집은 입시 설명회를 벌써 몇 번씩 갔대. 우리는 언제 가?”',
      '“입시 설명회 문자가 또 왔더라. 이번에도 그냥 지워?”',
      '“{이웃} 엄마는 대학 이름을 줄줄 외우더라. 나는 반도 못 알아들었어.”',
      '“입시가 또 바뀐다는데 우리만 모르고 있는 거 아니야?”',
    ],
    us: [
      '“우리 둘이 밥 먹은 게 언제야?”',
      '“당신, 나 신발 새로 산 것도 몰랐지? 요즘 나한테 관심이 없어.”',
      '“휴대폰에 우리 둘이 찍은 사진이 한 장도 없더라. 다 {아이} 사진이야.”',
      '“요즘 우리가 하는 얘기는 관리비 아니면 {아이} 성적이야.”',
    ],
  }
  const neglect = {
    near: '{아이} 옆에 못 있었어요. 멀어지기 시작해요.',
    work: '회사 일을 뒤로 미뤘어요. 회사에서 내 자리가 위태로워질 수 있어요.',
    info: '입시 소식을 안 챙겼어요. 놓치는 게 생겨요.',
    us: '둘만의 시간이 없었어요. 서먹해지기 시작해요.',
  }
  const forgotten = () =>
    // 회사에 뽑힌 집에서는 입시 소식을 안 챙겼다고 나무라지 않는다.
    [...v.o.roles].filter((r) => r.since > 8 && !(jobKid() && r.key === 'info')).sort((a, b) => b.since - a.since || a.key.localeCompare(b.key))[0]
  // 내 카드 줄 위에서 짝이 묻는 말. 집 형편마다 따로 두고, 형편이 여럿 겹치면 지난 계절에 안 한 얘기부터 한다.
  const asks = {
    away: [
      '“{아이} 저녁은 당신이 챙겨. 주말에 전화할게.”',
      '“{아이} 밥은 제때 먹어? 당신이 뭘 맡을 건지만 알려 줘.”',
      '“{아이} 학교 서류는 안방 서랍에 있어. 나머지는 당신이 챙겨.”',
    ],
    hurt: [
      '“{아이} 일은 우리가 나눠서 하자. 당신은 뭘 맡을래?”',
      '“학교에서 오는 전화는 내가 받을게. 당신은 뭘 맡을래?”',
      '“나는 요즘 일이 손에 안 잡혀. 둘이 하나씩 나눠서 하자.”',
      '“{아이} 혼자 있는 저녁은 없게 하자. 당신은 뭘 맡을래?”',
    ],
    money: [
      '“통장 봤지? 이번에는 당신이 뭘 맡을래?”',
      '“카드값 나가고 나면 남는 게 없어. 당신은 뭐 맡을 거야?”',
      '“아까 장 보다가 고기는 도로 내려놓고 왔어. 이번에는 뭐부터 할래?”',
      '“다음 주에 보험료 나가는데 통장에 그 돈이 없어. 어떻게 할래?”',
      '“월급날까지 열흘 남았는데 벌써 이만큼이야. 당신은 뭐 맡을 거야?”',
      '“나 신발 밑창이 떨어졌는데 그냥 신고 다녀. 이번에는 뭐부터 할까?”',
    ],
    worn: [
      '“당신 얼굴이 말이 아니야. 무리하지 말고 하나만 맡아.”',
      '“어제 양치하다가 졸더라. 이번에는 제일 덜 힘든 걸로 골라.”',
      '“당신 요즘 저녁만 먹으면 그대로 잠들어. 하나만 해, 나머지는 내가 할게.”',
      '“주말에 열한 시간을 자고도 눈이 빨개. 뭘 맡든 잠은 자고 해.”',
      '“당신이 쓰러지면 우리 집은 누가 챙겨. 이번에는 하나만 해.”',
      '“아침마다 알람을 네 번씩 끄잖아. 그 몸으로 다 하려고 하지 마.”',
      '“당신 요즘 숟가락 들고 멍하니 있을 때가 많아. 하나만 맡아.”',
    ],
    cold: [
      '“…그래서 당신은 뭐 할 건데?”',
      '“당신 하고 싶은 거 해. 어차피 나한테는 안 물어보잖아.”',
      '“이런 건 그냥 카톡으로 보내도 되는데. 뭐 할 거야?”',
      '“지난번에도 말만 하고 안 했잖아. 이번에는 뭐 할 거야?”',
      '“정하면 알려 줘. 나는 {아이} 방에 가 있을게.”',
      '“당신이 뭘 맡든 나는 하던 대로 할게.”',
    ],
    again: [
      '“우리도 재수네. 당신은 뭐 맡을래?”',
      '“작년에 해 봐서 뭐가 힘든지는 알잖아. 당신은 뭐 맡을래?”',
      '“학원비 내는 날은 내가 챙길게. 당신은 뭐 맡을래?”',
    ],
    last: [
      '“이제 우리도 고3이야. 당신은 뭐 맡을래?”',
      '“{아이}보다 우리가 더 떨고 있는 것 같아. 하나씩 나눠서 하자.”',
      '“아침밥은 내가 맡을게. 당신은 뭐 할래?”',
      '“수능 날 휴가는 둘 다 내자. 그때까지 당신은 뭐 맡을래?”',
    ],
    usual: [
      '“{철}에는 당신이 뭘 맡을래? 나는 남은 거 할게.”',
      '“지난번에는 내가 먼저 골랐으니까 이번에는 당신이 먼저 골라.”',
      '“나는 빨래랑 장보기 할게. 당신은 뭐 할래?”',
      '“둘 다 바쁘다고 미루지 말고 하나씩만 정하자. 당신은 뭐 할래?”',
      '“달력 보니까 이번 세 달도 금방 가겠더라. 당신은 뭐 맡을래?”',
      '“가위바위보로 정할까? 아니다, 당신이 먼저 골라.”',
      '“나는 뭘 맡아도 괜찮으니까 당신이 먼저 정해.”',
    ],
    spring: ['“새 학기라 학교에 낼 서류가 산더미야. 그건 내가 쓸게. 당신은?”'],
    summer: ['“곧 방학인데 {아이} 점심은 누가 챙기지? 당신은 뭐 맡을래?”'],
    fall: ['“추석 지나고 나면 정신없을 거야. 미리 정하자. 당신은 뭐 할래?”'],
    winter: ['“연말에는 둘 다 약속이 많잖아. 미리 정해 두자. 당신은 뭐 할래?”'],
  }
  // 얼마 전에 한 말은 다른 말이 떨어질 때까지 미룬다. 무슨 말을 했는지는 방향을 정할 때 적어 둔다(confirm).
  function freshSay(slot, list) {
    const old = (s.snSaid || []).filter((w) => list.includes(w)),
      said = list.length > 1 ? old.slice(1 - list.length) : []
    return ((v.says ||= {})[slot] = pickOne(s, 'sn/' + slot, list.filter((w) => !said.includes(w))))
  }
  function askPartner() {
    const late = !passed() && !away() && forgotten(),
      home = !away(),
      now = [
        !home && 'away',
        home && hurtKid() && s.부부 >= 40 && 'hurt',
        home && s.현금 < 60 && 'money',
        home && s.체력 < 42 && 'worn',
        home && s.부부 < 40 && 'cold',
        late && 'late',
      ].filter(Boolean)
    // 급한 형편이 없을 때만 학년과 철 얘기를 한다.
    if (!now.length) now.push(year(s) >= 10 ? 'again' : year(s) === 9 && !passed() ? 'last' : 'usual')
    // 지난 계절에 돈 얘기를 했으면 이번에는 몸 얘기를 한다. 큰일을 겪는 아이 얘기만은 늘 먼저 한다.
    const topic = now[0] === 'hurt' ? 'hurt' : now.find((k) => k !== s.snAsk) || now[0],
      season = topic === 'usual' && !passed() ? asks[['spring', 'summer', 'fall', 'winter'][seasonOf(s)]] : []
    v.ask = topic
    const odd = dormKid() ? /언제 오냐고|혼자 있는 저녁|저녁은 당신이|아침밥은/ : jobKid() ? /수능|성적/ : null,
      list = (topic === 'late' ? reminders[late.key] : [...asks[topic], ...season]).filter((w) => !odd?.test(w))
    return say(freshSay('ask', list).replace('{철}', nowSeason()))
  }
  const partnerTone = () =>
    s.부부 < 30 && v.role !== 'us' ? 'awkward' : { work: 'tired', us: 'smile' }[v.role] || (s.부부 < 40 ? 'awkward' : 'smile')
  // 시간표를 본 아이의 한마디. 예보가 힘들다고 하면 수업 수와 상관없이 그 말부터 한다.
  // 아래 경고와 같은 문턱을 쓴다. 웃으며 ‘할 만해’라고 하는 밑에 경고가 뜨지 않는다.
  const groans = {
    화: ['sulky', ['자꾸 화가 나.', '머리가 꽉 찼어.', '나 너무 답답해.', '지금은 말 걸지 마.', '베개에 대고 소리 지를래.', '별일도 아닌데 눈물 나.']],
    탈: ['sleepy', ['나 언제 자?', '코피 날 것 같아.', '나 언제 쉬어?', '다리에 힘이 없어.', '서 있어도 눈이 감겨.']],
    잠: ['sleepy', ['학교에서 졸 것 같아.', '아침마다 졸려.', '하품이 안 멈춰.', '눈이 뻑뻑해.', '한 시간만 더 자고 싶어.', '1교시부터 졸겠다.']],
    싫: ['sulky', ['다 하기 싫어.', '이거 왜 해야 돼?', '하기 싫은데.', '안 하면 안 돼?', '그냥 누워 있고 싶어.', '재미있는 게 하나도 없어.']],
    벅: ['uneasy', ['조금 답답해.', '짜증 날 것 같은데.', '나 좀 벅차.', '숙제가 밀릴 것 같아.', '하나만 빼면 안 돼?', '생각만 해도 한숨 나와.']],
    맘: ['uneasy', ['왠지 기분이 별로야.', '그냥 그래.', '나 혼자 있고 싶어.', '노래나 들을래.', '이유는 없는데 짜증 나.', '방에 들어가도 돼?', '몰라. 묻지 마.']],
    곤: ['uneasy', ['좀 피곤하긴 해.', '조금 졸리긴 해.', '일찍 자고 싶어.', '어깨가 좀 뻐근해.', '오늘은 좀 눕고 싶어.', '주말에 늦잠 자도 돼?']],
  }
  // 힘들다는 말이 아닐 때. 빈 저녁이 몇 개냐에 따라 갈린다. 짧은 말풍선이라 열일곱 자를 넘기지 않는다.
  const boardWords = {
    way: ['나 언제 자?', '일주일이 8일이면 되겠네.', '숨은 언제 쉬어?', '이걸 다 하라고?'],
    over: ['저녁은 차에서 먹어?', '차에서 숙제해야겠네.', '씻고 바로 자야겠네.', '숙제만 하다 자겠네.'],
    overOld: ['저녁은 또 편의점이야?', '또 삼각김밥 먹겠네.', '집에 오면 열한 시겠네.', '숙제는 새벽에 해야겠네.'],
    // 쉬는 저녁이 남아 있어도 나오는 말이라 빈칸이 없다고는 하지 않는다.
    full: ['여기서 더는 못 넣어.', '이게 딱 내 한계야.', '하나만 더 늘면 힘들어.', '더 넣기 없기다?'],
    none: ['학원이 없어? 진짜지?', '학원 가방 치워도 돼?', '저녁마다 집에 있는 거야?', '나 저녁에 뭐 하지?', '이거 오래 갔으면 좋겠다.', '매일 집밥 먹겠네.'],
    fit: ['이 정도면 할 만해.', '이건 할 수 있어.', '나쁘지 않은데?', '이대로 하면 되겠네.', '생각보다 괜찮은데?', '딱 적당한 것 같아.', '이 정도는 버틸 수 있어.', '저녁은 집에서 먹겠네.'],
    // 학교에서 큰일을 겪는 아이는 신이 나서 말하지 않는다.
    dorm: ['집에 오면 잠만 자야지.', '토요일에 늦잠 자야지.', '주말에는 그냥 쉬는 거지?'],
    hurtFit: ['이 정도는 할 수 있어.', '이만큼만 할게.', '응. 할게.'],
    hurtFree: ['집에 일찍 오는 날이 있네.', '일찍 오는 날은 방에 있을래.', '집에 있는 날이 더 좋아.'],
    hurtNone: ['저녁에 다 집에 있는 거지?', '이제 학교만 갔다 오면 돼?', '집에만 있어도 되는 거지?'],
    free: ['놀 시간도 있네?', '어, 빈 날이 꽤 있네?', '이날 나 뭐 하지?', '바꾸기 없기다?', '빈칸이 제일 좋아.', '나 이거 마음에 들어.', '주말에 늦잠 자도 되겠네.'],
  }
  function groan({ after, change, lessons, comfort }) {
    if (after.피로 >= 72) return '탈'
    if (after.스트레스 >= tense) return '화'
    if (after.피로 >= danger) return '잠'
    if (after.열정 < 35) return '싫'
    if (after.스트레스 >= 52 || change.스트레스 >= 8) 
      // 넉넉히 쉬는 시간표를 보고 벅차다고 하면 시간표 탓으로 읽힌다.
      return lessons < comfort && after.피로 < 45 ? '맘' : '벅'
    return after.피로 >= 52 ? '곤' : ''
  }
  // 기숙사에 사는 아이는 평일 저녁에 집에 없고, 회사에 뽑힌 아이는 학원도 숙제도 없다.
  const oddBoard = () => (dormKid() ? /저녁마다 집|나 저녁에|집밥|저녁은 집에서|편의점|열한 시|저녁에 다|일찍 오는/ : jobKid() ? /학원|학교|교시|숙제/ : null)
  function murmur(board) {
    const n = lessonCount(board),
      over = n - comfort(s)
    if (passed()) return ['cheer', '진짜 아무것도 안 해도 돼?']
    const visit = Math.floor(s.turn / 3) % 3,
      told = (list) => {
        const fits = list.filter((w) => !oddBoard()?.test(w))
        return freshSay('board', fits.length ? fits : list)
      }
    if (boarding()) return ['quiet', ['전화는 일요일에만 돼.', '반찬은 멸치 말고 장조림 보내 줘.', '여기는 불을 열두 시에 꺼.'][visit]]
    if (allDay()) return ['quiet', ['학원이 열 시에 끝나. 저녁은 거기서 먹어.', '저녁밥은 학원이 더 맛있어. 미안.', '토요일만 집에서 저녁 먹네.'][visit]]
    const hurt = groan(ahead())
    if (hurt) return [groans[hurt][0], told(groans[hurt][1])]
    if (over > 1) return ['sleepy', told(boardWords.way)]
    if (over === 1) return ['uneasy', told(stage(s) > 1 ? boardWords.overOld : boardWords.over)]
    if (!over) return ['quiet', told(boardWords.full)]
    if (hurtKid()) return ['quiet', told(!n ? boardWords.hurtNone : over === -1 ? boardWords.hurtFit : boardWords.hurtFree)]
    if (!n) return ['giggle', told(dormKid() ? [...boardWords.none, ...boardWords.dorm] : boardWords.none)]
    return over === -1 ? ['home', told(boardWords.fit)] : ['giggle', told(boardWords.free)]
  }

  // ── 세 달 뒤 ────────────────────────────────────────
  // 정하는 그 자리에서 움직일 마음. 확인할 때 엔진이 쓰는 셈을 그대로 빌린다.
  // other 에 다른 카드나 다른 저녁을 넣으면 그렇게 했을 때를 셈한다.
  const heart = ({ dir, role, board, once } = v) =>
    seasonHeart({ ...s, dir, role, board }, { dir, board, once })
  const added = (board = v.board) => lessonCount(board) - lessonCount(v.base)
  // 세 달을 셈하는 데 품이 들어서, 한 번 셈한 것은 화면이 닫힐 때까지 들고 있는다.
  function ahead(other) {
    const pick = { ...v, ...other },
      { dir, role, board, keep, once = '' } = pick,
      key = [dir, once, role, board, !!keep].join('/')
    v.told ||= {}
    if (v.told[key]) return v.told[key]
    const z = { ...s, flags: { ...s.flags } },
      mind = v.sheet ? null : heart(pick)
    if (once) applyEffects(z, onceSay(s, onceOf(once), 'fx'))
    applyEffects(z, mind ? mind.fx : courseToll(s, added(board)))
    const moved = Object.fromEntries([...bodyKeys, ...skills].filter((k) => z[k] !== s[k]).map((k) => [k, z[k]]))
    if (mind) moved.heardRow = mind.heard ? (s.heardRow || 0) + 1 : 0
    const plan = { dir, role, board, ...moved, ...(once ? onceWith(s, once) : {}) }
    return (v.told[key] = forecast(s, plan, keep ? 48 : 12))
  }
  // 아이가 바라던 카드를 두고 다른 것을 고르면 그 자리에서 떨어질 마음. 정할 때 엔진이 움직이는 값 그대로다.
  const wishes = {
    study: '공부해 보고 싶대요',
    balance: '골고루 하고 싶대요',
    like: '좋아하는 걸 하고 싶대요',
    easy: '쉬고 싶대요',
    save: '학원을 줄이고 싶대요',
  }
  const wishShort = () => (v.o.wish.dir === 'save' && jobKid() ? '돈을 아끼고 싶대요' : wishes[v.o.wish.dir])
  function pangs(pick = v) {
    const z = { ...s, flags: { ...s.flags } }
    return applyEffects(z, heart(pick).fx)
      .map(([k, n]) => [{ 열정: '의욕', 신뢰: '사이' }[k] || k, Math.round(n)])
      .filter(([, n]) => n)
      .map(([k, n]) => `${k}\u00a0${n > 0 ? '+' : '−'}${Math.abs(n)}`)
  }
  // 카드에 적는 좋은 점과 나쁜 점. 손으로 적어 두면 아래 예보와 어긋난다. 그래서 카드마다 세 달을 셈해 보고
  // 다른 카드보다 가장 나은 것과 가장 못한 것을 하나씩 뽑는다. 그 셈으로 참말이 아니면 다음 것을 적는다.
  const marksOf = (f) => ({
    ...{ 성적: f.total / 2, 재주: f.growth[5], 돈: f.net / 35 },
    ...{ 피로: -f.change.피로 / 8, 스트레스: -f.change.스트레스 / 8, 의욕: f.change.열정 / 8 },
    ...{ 신뢰: f.change.신뢰 / 4, 부부: f.change.부부 / 4, 체력: f.change.체력 / 8 },
  })
  // 내 몸이 정말 쓰러지는 것은 체력이 스물대로 떨어진 뒤다. 그 위에서는 바닥나 간다고만 적는다.
  const falls = 27,
    spentWords = (f) => (f.after.체력 < falls ? '내가 쓰러져요' : f.after.체력 < 38 ? '내 체력이 바닥나요' : '')
  const praise = {
    성적: (f, top) => f.total >= 2 && (top ? '성적이 가장 빨리 올라요' : f.total >= 3.2 && '성적도 꾸준히 올라요'),
    재주: (f) => f.growth[5] >= 0.9 && '예체능 솜씨가 늘어요',
    돈: (f, top) => (f.net >= 1 ? `한 달 평균 ${f.net}만 원 남아요` : top && '돈이 가장 덜 들어요'),
    피로: ({ after, change }) =>
      change.피로 <= -4 ? '피곤이 풀려요' : change.피로 < 4 && (after.피로 < 45 ? '피곤하지 않아요' : '더 지치지는 않아요'),
    스트레스: (f) => f.change.스트레스 <= -4 && '스트레스가 풀려요',
    의욕: (f) => f.change.열정 >= 3 && '신이 나요',
    신뢰: (f) => f.change.신뢰 >= 2 && '{아이}과/와 가까워져요',
  }
  const blame = {
    성적: (f, last) => (f.total < 2 ? '성적이 제자리예요' : last ? '성적이 가장 더디게 올라요' : f.total < 6 && '성적은 천천히 올라요'),
    돈: (f, last) => (f.net <= -5 ? `한 달 평균 ${-f.net}만 원 모자라요` : last && '돈이 가장 많이 들어요'),
    피로: ({ after, change }) =>
      after.피로 >= 72
        ? '{아이}이/가 쓰러질 만큼 지쳐요'
        : after.피로 >= danger
          ? '{아이}이/가 많이 지쳐요'
          : change.피로 >= 4 && '{아이}이/가 더 피곤해져요',
    스트레스: (f) => f.change.스트레스 >= 4 && '{아이} 스트레스가 쌓여요',
    의욕: (f) => f.change.열정 <= -3 && '{아이} 의욕이 떨어져요',
    신뢰: (f) => f.change.신뢰 <= -2 && '{아이}과/와 멀어져요',
    부부: (f) => f.change.부부 <= -2 && '부부 사이가 멀어져요',
    체력: (f) => spentWords(f) || (f.change.체력 <= -3 && '내 체력이 빠져요'),
  }
  // 내 카드는 하는 일이 곧 좋은 점이다. 사이가 멀어지는 철에는 가까워진다고 말하지 않는다.
  const myGood = {
    near: (f) => praise.신뢰(f) || '{아이}과/와 덜 멀어져요',
    us: (f) => (f.change.부부 >= 2 ? '부부 사이가 좋아져요' : '부부 사이가 덜 멀어져요'),
  }
  // 좋은 점에 이미 쓴 것. 같은 카드의 나쁜 점에는 그 이야기를 다시 쓰지 않는다.
  const goodAbout = { near: '신뢰', us: '부부', work: '돈', info: '정보', easy: '피로', save: '돈', study: '성적', balance: '성적', like: '재주' }
  // 한정 카드의 말은 once.js 에 손으로 적혀 있다. 옆 카드처럼 이름으로 부른다.
  const named = (t) => say(t.replace('아이와 ', '{아이}과/와 ').replace('아이가 ', '{아이}이/가 ').replace(/^스트레스/, '{이름} 스트레스'))
  function dealFacts(kind) {
    const list = cardsOf(kind)
    if (passed() || (kind === 'role' && !v.board)) return []
    const pickOf = (c) =>
        kind === 'role'
          ? { role: c.key }
          : c.only
            ? { dir: c.base, once: c.only.key, board: boardOf(c.base, c.only.key) }
            : { dir: c.key, once: '', board: boardOf(c.key) },
      seen = list.map((c) => ahead({ keep: false, ...pickOf(c) })),
      marks = seen.map(marksOf),
      // 회사에 뽑힌 고3의 카드에는 성적 얘기를 적지 않는다.
      keys = Object.keys(marks[0]).filter((k) => !(k === '성적' && jobKid())),
      usual = Object.fromEntries(keys.map((k) => [k, sum(marks.map((m) => m[k])) / marks.length])),
      nets = seen.map((f) => Math.round(f.net)),
      // 어느 카드를 골라도 통장이 모자라면 카드마다 적지 않고 위에 한 번만 적는다(brokeLine).
      broke = nets.every((n) => n <= -5)
    v.broke = { ...v.broke, [kind]: broke ? { least: -Math.max(...nets), most: -Math.min(...nets), best: list[nets.indexOf(Math.max(...nets))].name } : null }
    return seen.map((f, i) => {
      const { key, only, good: gain } = list[i]
      if (only) return { good: named(gain), bad: named(only.bad), up: aboutOf(gain), down: aboutOf(only.bad), size: only.size, f }
      // ‘가장’은 하나뿐일 때만 말한다. 비긴 카드가 있으면 다른 말이 나온다.
      let used = kind === 'role' ? goodAbout[key] : ''
      const edge = (k) => marks[i][k] - usual[k],
        alone = (k, sign) => marks.every((m, j) => j === i || (marks[i][k] - m[k]) * sign > 0.04),
        find = (words, sign) => {
          // 내 카드의 나쁜 점은 내 몸과 사이뿐이다. 아이 성적이나 학원비는 앞에서 고른 카드 탓인데 이 카드 탓으로 읽힌다.
          const strong = keys.filter(
            (k) => words[k] && k !== used && !(broke && k === '돈' && sign < 0) && edge(k) * sign > 0.01 && !(kind === 'role' && sign < 0 && !['신뢰', '부부', '체력'].includes(k)) &&
              // 부부 사이와 내 체력은 내 카드가 정한다. 방향 카드에 적으면 아이 저녁 때문에 부부가 멀어진다고 읽힌다.
              !(kind === 'dir' && (['부부', '체력'].includes(k) || (k === '신뢰' && Math.abs(edge(k)) < 0.3))),
          )
          for (const k of strong.sort((a, b) => (edge(b) - edge(a)) * sign)) {
            // ‘가장 빨리’는 공부에 힘주는 카드에만 적는다. 다른 카드에 적으면 두 카드의 말이 거꾸로 읽힌다.
            const text = words[k](f, alone(k, sign) && !(k === '성적' && sign > 0 && key !== 'study'))
            if (!text) continue
            used = k
            // 아이 카드에서는 누구 이야기인지 제목이 말한다. 내 카드에서만 아이 이름을 붙인다.
            return say(kind === 'role' ? text : text.replace(/^\{아이\}(이\/가)? /, ''))
          }
        }
      // 지쳐서 배운 게 새는 집에는 공부에 힘준다는 카드도 성적이 오른다고 적지 않는다.
      // 수업이 더 많지도 않은 카드가 눈에 띄게 앞설 때만 이렇게 말한다.
      if (key === 'study' && !jobKid() && seen.some((g) => g.total > f.total + 0.3 && g.lessons <= f.lessons))
        return { good: f.total >= 3.2 ? '학원 숙제는 안 밀려요' : '학원 진도는 따라가요', bad: '성적은 더 안 올라요', up: '', down: '성적', f }
      // 조금이라도 앞서는 카드가 있으면 공부 카드에는 얼마나 오르는지 대신 무엇을 하는지 적는다.
      if (key === 'study' && !jobKid() && marks.some((m, j) => j !== i && m.성적 > marks[i].성적 + 0.02)) {
        const lost = f.after.피로 >= 72 ? '쓰러질 만큼 지쳐요' : f.change.피로 >= 4 ? '지쳐서 배운 걸 자꾸 잊어요' : '쉬는 저녁이 적어요'
        return { good: '공부하는 저녁이 제일 많아요', bad: lost, up: '성적', down: '피로', f }
      }
      const mine = myGood[key]
      let good = kind === 'dir' ? find(praise, 1) : mine && say(mine(f))
      if (kind === 'dir' && !good) {
        good = plainGood(key, f, seen)
        used = goodAbout[key]
      }
      // 쓰러질 만큼 지치는 카드는 다른 무엇보다 그 말부터 적는다.
      const faint = kind === 'dir' && f.after.피로 >= 72 && '쓰러질 만큼 지쳐요',
        up = used,
        lost = faint || find(blame, -1),
        bad = lost || say(plainBad(key, f, seen, used))
      return { good, bad, up, down: faint ? '피로' : lost ? used : aboutOf(bad), f }
    })
  }
  function brokeLine(kind) {
    const b = !passed() && v.broke?.[kind]
    // 통장 부탁에 별을 붙인 집은 그 부탁 줄(purseLine)이 같은 말을 한다.
    if (!b || ['even', 'black'].includes(globalThis.asks?.now?.(s)?.row.key)) return ''
    const much = b.least === b.most ? `${b.least}만 원` : `${b.least}만~${b.most}만 원`
    return `어느 카드를 골라도 통장이 한 달에 ${much}씩 모자라요. ${kind === 'dir' ? '다음에 ‘돈을 더 번다’를 고르면 덜 모자라요.' : `‘${b.best}’가 가장 덜 모자라요.`}`
  }
  // 손으로 적은 말이 무엇에 대한 말인가. 휴대폰 카드의 화살표 수를 여기서 셈한다.
  const aboutWords = [
    [/성적|수학|과목|중학교 걸|공부|제자리예요|덜 늘어요/, '성적'],
    [/스트레스/, '스트레스'],
    [/신나|신이|의욕/, '열정'],
    [/피곤|지쳐|쉬/, '피로'],
    [/돈|만 원|학원비/, '돈'],
    [/체력/, '체력'],
    [/부부/, '부부'],
    [/가까워|멀어/, '신뢰'],
  ]
  const aboutOf = (text) => aboutWords.find(([w]) => w.test(text))?.[1] || ''
  // 눈에 띄게 나은 것도 못한 것도 없는 카드. 손으로 적어 둔 말은 그 말이 참일 때만 적는다.
  const most = (seen, get) => Math.max(...seen.map(get))
  function plainGood(key, f, seen) {
    if (key === 'easy') return f.change.피로 <= -2 ? '피곤이 조금 풀려요' : '쉬는 저녁이 많아요'
    if (key === 'like') return '좋아하는 걸 할 저녁이 늘어요'
    if (key === 'save') return f.cost <= Math.min(...seen.map((g) => g.cost)) ? '학원비가 거의 안 들어요' : '학원비가 덜 들어요'
    return key === 'balance' ? '공부도 하고 놀기도 해요' : key === 'study' ? '공부하는 저녁이 많아요' : ''
  }
  function plainBad(key, f, seen, used) {
    if (key === 'us') return '한 달에 8만 원을 더 써요'
    if (meRoles[key] && f.change.체력 <= -1) return '내 체력이 조금 빠져요'
    if (meRoles[key] && f.change.신뢰 <= -1 && used !== '신뢰') return '{아이}과/와 조금 멀어져요'
    if (meRoles[key] && f.change.부부 <= -1 && used !== '부부') return '부부 사이가 조금 멀어져요'
    if (meRoles[key]) return '다른 일은 미뤄져요'
    // 다른 카드보다 덜 쌓여도 크게 쌓이는 것은 쌓이는 것이다. 힘든 철에 다른 것을 적으면 세 달 뒤 칸과 어긋난다.
    if (used !== '스트레스' && f.change.스트레스 >= 10) return '스트레스가 쌓여요'
    // 다른 카드를 골랐으면 더 늘었을 과목. 가장 크게 밀리는 하나를 이름으로 적는다.
    if (!jobKid()) {
      const [gap, i] = [0, 1, 2, 3, 4].map((i) => [most(seen, (g) => g.growth[i]) - f.growth[i], i]).reduce((a, b) => (b[0] > a[0] ? b : a)),
        name = subjectName(i)
      if (gap >= 0.35) return f.growth[i] < 0.45 ? `${name}${particle(name, '은/는')} 제자리예요` : `${name}${particle(name, '이/가')} 덜 늘어요`
    }
    const more = Math.round(f.cost - Math.min(...seen.map((g) => g.cost)))
    if (used !== '돈' && more >= 5) return `한 달에 ${more}만 원 더 들어요`
    return key === 'save' ? '사고 싶은 걸 참아야 해요' : key === 'easy' ? '공부하는 저녁이 적어요' : '쉬는 저녁이 적어요'
  }
  function childFace(f) {
    const over = f.lessons - f.comfort
    if (f.after.피로 >= 72 || over > 1) return 'sleepy'
    if (f.after.피로 >= danger || over === 1 || f.after.스트레스 >= tense) return 'uneasy'
    if (v.sheet) return 'home'
    return heart().heard ? 'giggle' : 'sulky'
  }
  const books = (g) => (g < 0.45 ? 0 : g < 1.1 ? 1 : g < 1.8 ? 2 : g < 2.8 ? 3 : 4)
  const bookWords = ['그대로예요', '조금 늘어요', '늘어요', '많이 늘어요', '아주 많이 늘어요']
  const way = (d, step = 2) => (d >= step ? 'up' : d <= -step ? 'down' : 'same')
  // 화살표는 셋까지다. 어느 카드가 덜 나쁜지 세어 보면 안다.
  const arrow = (d, steps = [2, 6, 10]) =>
    (d > 0 ? '▲' : '▼').repeat(steps.filter((n) => Math.abs(d) >= n).length) || '＝'
  function warnLines(f) {
    const mine = !v.sheet && v.role && !passed(),
      late = mine && forgotten(),
      left = mine && hard() && !easing() && hard().name + (hard().kind === 'spell' ? particle(hard().name, '을/를') : ',') + easeWords[hard().kind][1],
      put = late && late.key !== v.role && say(longAgo(late.since) + ' ' + neglect[late.key])
    // 종합반의 평일 저녁은 학원에서 하는 공부라 혼자 하는 것이 아니다.
    const [first, ...rest] = f.warns.filter((w) => !allDay() || !w.startsWith('혼자 공부')),
      nay = nayLine()
    // 아이 카드를 만지는 동안에는 아이가 뭐라고 하는지부터, 내 카드를 만진 뒤에는 내가 미룬 일부터 말한다.
    // 벌어져 있는 큰일은 어느 쪽을 만지든 빠지지 않는다.
    // 휴대폰에서는 통장 칸에 이미 적힌 돈 이야기를 빼서 아이 말이 들어갈 줄을 만든다.
    // 명절이나 생일에 드는 큰돈까지 셈한 까닭은 통장 칸에 없으므로 그대로 둔다.
    const fits = (w) => w && !(nay && phone() && /^달마다 [\d,]+만 원씩 통장이 줄어요/.test(w))
    // 휴대폰의 확인 화면에는 한두 줄만 놓인다. 탈이 날 일부터 적는다.
    const lines = v.at ? [first, left, nay, put, ...rest] : v.look === 'role' ? [left, put, first, nay, ...rest] : [nay, left, first, put, ...rest]
    // 이대로 정하면 깨지는 다짐이 있으면 그 말이 먼저다.
    const vowed = vowCard.warns({ dir: v.dir, role: v.role, board: v.board?.length === 7 ? v.board : null, heard: v.sheet || !v.dir ? null : () => heart().heard, tired: f.after?.피로 })
    const told = [...vowed, ...lines.filter(fits)].slice(0, tall() ? 3 : 2)
    // 통장이 마이너스인 집에는 까닭과 나올 길을 적은 줄이 다른 말에 밀려 빠지지 않게 한다.
    if (f.red && s.현금 < 0 && !told.includes(f.red)) told[told.length - 1] = f.red
    return told
  }
  // 한 번 넘기는 부탁은 무엇이었는지만 적는다. 같은 부탁을 연달아 두 번 넘길 때만 얼마나 서운해할지 적는다.
  function nayLine() {
    if (v.sheet || passed()) return ''
    const h = heart()
    if (h.heard || (!h.twice && !h.fx)) return ''
    const cost = pangs().join(', '),
      told = h.twice ? '같은 부탁을 두 번 넘겨서 {아이}이/가 많이 서운해해요' : '쉬는 날이 없어서 {아이}이/가 힘들어해요'
    return { nay: true, text: say(told) + (cost ? '. ' + cost : '') }
  }
  // 겁줄 일이 없을 때 하는 말. [아이콘, 글]
  function calmLine(f) {
    if (passed()) return ['smile', '이제 성적표는 안 와요.']
    if (easing()) return ['heart', hard().name + easeWords[hard().kind][0]]
    if (f.after.피로 >= 52) return ['피로', jobKid() ? '버티기는 해요. 저녁에 하나만 더 시키면 탈이 나요.' : '버티기는 해요. 여기서 학원을 하나만 더 넣으면 탈이 나요.']
    if (jobKid()) return missLine(f) || ['smile', '이 정도면 탈 없이 지나가요.']
    if (f.lessons > f.comfort) return ['피로', '버티기는 해요. 여기서 학원을 하나만 더 넣으면 탈이 나요.']
    if (f.change.스트레스 >= 8) return ['피로', say('{아이} 몸은 버티는데 스트레스가 쌓여요. 금요일쯤이면 별일 아닌데도 화를 내요.')]
    return missLine(f) || ['smile', '이 정도면 탈 없이 지나가요.']
  }
  // 이대로 가면 놓치는 것 하나. 가장 크게 놓치는 것부터 적는다.
  function missLine(f) {
    if (f.net <= -5) return ['현금', `이대로면 통장이 한 달에 ${sizeOf(f.net)}만 원씩 줄어요.`]
    const late = v.role && !v.sheet && [...v.o.roles].filter((r) => r.key !== v.role && r.since >= 6 && ['near', 'us'].includes(r.key)).sort((a, b) => b.since - a.since)[0]
    if (late?.key === 'us' && !away() && s.부부 < 75) return ['부부', `이대로면 우리 둘만의 시간이 ${longAgo(late.since + 3).replace(' 달째', ' 달 동안').replace('넘게', '넘도록')} 없어요.`]
    if (late?.key === 'near' && s.신뢰 < 80) return ['신뢰', say('이대로면 {아이} 옆에 있어 줄 저녁이 별로 없어요.')]
    if (f.change.열정 <= -3) return ['열정', say('이대로면 {아이}이/가 재미를 조금씩 잃어요.')]
    if (jobKid()) return null
    const at = f.growth.slice(0, 5).reduce((low, g, i, all) => (g < all[low] ? i : low), 0),
      name = subjectName(at)
    if (sum(f.growth) < 3.2) return ['rest', say('{아이} 몸은 편해요. 그 대신 성적은 거의 그대로예요.')]
    if (f.growth[at] < 0.6) return [skills[at], `이대로면 ${name}${particle(name, '은/는')} 세 달 뒤에도 제자리예요.`]
    if (!v.board.some((k) => k.startsWith('hobby')) && f.change.스트레스 > 0) return ['rest', say('이대로면 {아이}이/가 좋아하는 걸 할 저녁이 하루도 없어요.')]
    if (f.after.피로 <= 30) return ['smile', say(`{아이}은/는 힘이 남아요. ${vows.on(s, 'none') || vows.on(s, 'two') ? '저녁에 뭘 하나 더 해도' : '학원을 하루쯤 더 넣어도'} 버텨요.`)]
    return null
  }
  const cell = (key, name, cap, body) =>
    `<div class="${name}" data-cell="${key}"><span class="sn-cap">${cap}</span>${body}<b></b></div>`
  const pairFrame = () =>
    `<span class="sn-pair"><span></span><i>${pic('heart', 18) || '♥'}</i><span></span></span>`
  const laterTitle = () =>
    v.keep ? '이대로 1년을 보내면' : !passed() && !jobKid() && examIn() < 3 ? '이대로 수능까지 가면' : '이대로 세 달을 보내면'
  const laterFrame = () => `<section class="sn-later" aria-label="그 뒤 우리 집">
    <div class="sn-title"><h2>${laterTitle()}</h2>
      <span class="sn-mind"><b></b>${gaugeFrame('열정')}</span></div>
    <div class="sn-tired">
      <span class="sn-cap"></span><span class="sn-num"></span>
      <div class="sn-track" style="--zone:${ill}%">
        <i class="sn-zone">위험</i><i class="sn-trail"></i><i class="sn-from">지금</i>
        <span class="sn-face"></span>
      </div>
      <span class="sn-cap sn-cap2"></span><span class="sn-num2"></span>
      <div class="sn-strain" style="--zone:${tense}%"><i></i></div>
    </div>
    <ul class="sn-books" aria-label="세 달 동안 느는 실력">${[0, 1, 2, 3, 4, 5]
      .map((i) => `<li data-sub="${i}"><span class="sn-stack"></span><small>${subjectName(i)}</small></li>`)
      .join('')}</ul>
    <div class="sn-reach" hidden><p class="sn-aim"></p><p class="sn-rank"></p>
      <div class="sn-lamps" role="img">${rungs.map(([name]) => `<i>${name.replace(' ', '')}</i>`).join('')}<u class="sn-pin"></u></div><div class="sn-road"></div></div>
    <div class="sn-cells">
      ${cell('us', 'sn-bond', say('{아이}과/와 나'), pairFrame() + gaugeFrame('신뢰'))}
      ${cell('mood', 'sn-bond', say('{이름} 의욕'), gaugeFrame('열정'))}
      ${cell('couple', 'sn-bond', '우리 부부', pairFrame() + gaugeFrame('부부'))}
      ${cell('body', 'sn-body', '내 체력', gaugeFrame('체력'))}
      ${cell('info', 'sn-news', '내 입시 정보', '<span class="sn-papers"></span>')}
      ${cell('cash', 'sn-cash', '', '<span class="sn-coin"></span>')}
    </div>
    <p class="sn-warn" role="status"></p>
    <p class="sn-hush">카드를 고르면 세 달 뒤가 보여요.</p>
  </section>`
  // 사이는 두 얼굴이 떨어진 거리로 보인다. 카드를 바꾸면 움직이는 것이 보이게 달라지는 만큼은 부풀린다.
  const apart = (n, change) => limit((100 - n) / 200 - change * 0.035, 0, 1).toFixed(2)
  // ‘지금 30 → 세 달 뒤 48 ▲18’. 전체 가운데 어디쯤인지는 옆이나 밑의 막대가 보인다.
  const fromTo = (key, was, now) => {
    const a = v.f.about[key]
    return `<i class="sn-nums">${Math.round(was)}<u> </u>→<u> </u>${a.text.replace('쯤', '<u>쯤</u>')}</i> <em class="sn-delta" data-good="${a.way === 'same' ? '' : goodOf(key, now - was)}">${a.arrow}</em>`
  }
  function drawLater() {
    const box = v.later()
    if (!box) return
    const head = (mood) => (box.querySelector('.sn-face').innerHTML = face('child', mood, phone() ? 28 : 40))
    // 좁은 자리에서는 지금 고르는 것과 관계있는 것만 추려 보인다.
    box.classList.toggle('sn-slim', slim())
    box.dataset.step = (v.look === 'role' || v.sheet) && v.day < 0 ? 'me' : 'child'
    box.dataset.empty = v.dir ? '' : '1'
    box.dataset.brief = locks('more') ? '1' : ''
    const place = (n) => limit(n) + '%'
    box.style.setProperty('--from', place(s.피로))
    box.dataset.near = '1'
    box.querySelector('.sn-cap').textContent = say('{이름} 피곤함')
    box.querySelector('.sn-cap2').textContent = say('{이름} 스트레스')
    box.style.setProperty('--sfrom', place(s.스트레스))
    if (!v.dir) {
      box.style.setProperty('--sto', place(s.스트레스))
      box.querySelector('.sn-num2').textContent = '지금 ' + Math.round(s.스트레스)
      box.style.setProperty('--to', place(s.피로))
      head(nowFace())
      box.querySelector('.sn-num').textContent = '지금 ' + Math.round(s.피로)
      box.querySelector('.sn-tired').dataset.side = ''
      return
    }
    box.querySelector('h2').textContent = laterTitle()
    // 좁은 화면에는 제목이 없으니 1년 뒤라는 말을 막대 앞에 적는다.
    if (v.keep)
      for (const [q, name] of [['.sn-cap', '피곤함'], ['.sn-cap2', '스트레스']]) box.querySelector(q).textContent = '1년 뒤 ' + name
    const f = (v.f = ahead()),
      mood = childFace(f),
      rise = f.after.피로 - Math.round(s.피로)
    box.style.setProperty('--to', place(f.after.피로))
    const tired = box.querySelector('.sn-tired'),
      side = rise > 2 && f.after.피로 <= 78 ? 'r' : rise < -2 && f.after.피로 >= 22 ? 'l' : ''
    tired.dataset.side = side
    // 거의 제자리면 '지금'이라는 글자가 얼굴에 가려지므로 적지 않는다.
    if (Math.abs(rise) > (side ? 5 : 15)) box.dataset.near = ''
    tired.dataset.way = way(rise, 1)
    tired.dataset.hot = f.after.피로 >= danger ? '1' : ''
    tired.dataset.good = goodOf('피로', rise)
    // 얼굴이 붉은 칸의 글자를 가릴 때만 글자를 지운다.
    tired.dataset.over = f.after.피로 + (side === 'r' ? 21 : side ? 0 : 11) >= (phone() ? 62 : 80) ? '1' : ''
    if (box.dataset.mood !== mood) head(mood)
    box.dataset.mood = mood
    box.querySelector('.sn-num').innerHTML = fromTo('피로', s.피로, f.after.피로)
    // 스트레스도 피곤함처럼 막대로 보인다. 아이 말과 경고가 이 막대를 보고 나온다.
    const strain = f.after.스트레스,
      will = way(f.change.열정),
      soul = box.querySelector('.sn-mind')
    box.style.setProperty('--sto', place(strain))
    tired.dataset.tense = strain >= tense ? '1' : ''
    tired.dataset.strain = goodOf('스트레스', strain - Math.round(s.스트레스))
    box.querySelector('.sn-num2').innerHTML = fromTo('스트레스', s.스트레스, strain)
    // 의욕은 칸이 없어 제목 옆에 적는다.
    soul.firstChild.innerHTML = say('{이름} 의욕') + ' ' + fromTo('열정', s.열정, f.after.열정)
    setGauge(soul, '열정', s.열정, f.after.열정)
    f.growth.forEach((g, i) => {
      const li = box.querySelector(`[data-sub="${i}"]`),
        n = books(g)
      if (li.dataset.n === String(n)) return
      li.dataset.n = n
      li.setAttribute('aria-label', subjectName(i) + ' ' + bookWords[n])
      li.firstElementChild.innerHTML = [...Array(n)].map((_, k) => `<i style="--k:${k}"></i>`).join('')
    })
    drawReach(box.querySelector('.sn-reach'), f)
    const pair = (cell, a, b, key) => {
      const node = box.querySelector(`[data-cell="${cell}"]`),
        change = f.change[key]
      node.dataset.way = way(change)
      node.style.setProperty('--far', apart(f.after[key], change))
      const [left, , right] = node.querySelector('.sn-pair').children
      left.innerHTML = a
      right.innerHTML = b
      node.querySelector('b').innerHTML = fromTo(key, s[key], f.after[key])
      setGauge(node, key, s[key], f.after[key])
    }
    const worn = f.after.체력 < 38
    const me = face('me', worn ? 'tired' : 'smile', 34)
    pair('us', face('child', f.change.신뢰 <= -2 ? 'sulky' : 'home', 34), me, '신뢰')
    pair('couple', me, face('partner', f.change.부부 <= -2 ? 'tired' : 'smile', 34), '부부')
    const body = box.querySelector('[data-cell="body"]')
    body.dataset.way = worn ? 'down' : way(f.change.체력, 3)
    setGauge(body, '체력', s.체력, f.after.체력)
    body.querySelector('b').innerHTML = (worn ? `<span>${f.after.체력 < falls ? '쓰러져요' : '바닥나요'}</span> ` : '') + fromTo('체력', s.체력, f.after.체력)
    drawInfo(box, f)
    // 휴대폰에는 제목 줄이 없어 의욕이 안 보인다. 의욕이 사이보다 크게 움직이면 그 칸에 의욕을 적는다.
    const spirit = box.querySelector('[data-cell="mood"]'),
      loud = !v.sheet && slim() && box.dataset.step === 'child' && Math.abs(f.change.열정) / 2 > Math.max(1, Math.abs(f.change.신뢰))
    spirit.hidden = !loud
    if (loud) box.querySelector('[data-cell="us"]').hidden = true
    spirit.dataset.way = will
    spirit.querySelector('b').innerHTML = fromTo('열정', s.열정, f.after.열정)
    setGauge(spirit, '열정', s.열정, f.after.열정)
    const cash = box.querySelector('[data-cell="cash"]')
    cash.dataset.way = f.net < 0 ? 'down' : 'up'
    // 화살표를 붙이면 '모자란 돈이 줄었다'로도 읽힌다. 남는지 모자라는지 말로 적는다.
    cash.querySelector('.sn-cap').innerHTML = '통장<span>, 한 달</span>'
    cash.querySelector('b').innerHTML = f.net ? `${Math.abs(f.net)}만 원 <span>${f.net < 0 ? '모자라요' : '남아요'}</span>` : '그대로예요'
    // 남으면 돈이 쌓이고, 모자라면 그만큼 빈자리가 보인다.
    const heap = limit(Math.ceil(Math.abs(f.net) / 25), 1, 7)
    if (cash.dataset.heap !== heap + cash.dataset.way)
      cash.querySelector('.sn-coin').innerHTML = [...Array(heap)]
        .map((_, k) => `<i style="--k:${k}">${pic('현금', 26)}</i>`)
        .join('')
    cash.dataset.heap = heap + cash.dataset.way
    const bad = warnLines(f)
    const warn = box.querySelector('.sn-warn')
    warn.dataset.bad = bad.length ? '1' : ''
    warn.innerHTML = (bad.length ? bad.map((t) => (t.nay ? t : ['alert', t])) : [calmLine(f)])
      .map((line) =>
        line.nay
          ? `<span class="sn-nay">${face('child', 'sulky', 24)}${line.text}</span>`
          : `<span>${pic(line[0], 18)}${line[1]}</span>`,
      )
      .join('')
    fitCells(box)
    // 처음 말을 꺼낼 때는 기대하는 얼굴이다. 무언가를 고른 뒤부터 표정이 따라간다.
    if (v.moved && !v.asks && !v.at) act(mood)
  }
  // 좁은 화면이나 긴 이름에서 숫자가 칸 이름을 덮지 않게, 빈칸을 줄여 보고 그래도 모자라면 숫자를 빼고 화살표와 막대만 남긴다.
  function fitCells(box) {
    // 가려져 있을 때는 폭이 없다. 펼쳐지거나 화면을 돌리면 다시 잰다.
    if (!box.watched && typeof ResizeObserver === 'function') {
      let wide = box.offsetWidth
      box.watched = new ResizeObserver(() => {
        if (wide === box.offsetWidth) return
        wide = box.offsetWidth
        fitCells(box)
      })
      box.watched.observe(box)
    }
    const caps = [...box.querySelectorAll('.sn-cells .sn-cap')],
      tight = () => caps.some((n) => n.offsetWidth && n.scrollWidth > n.clientWidth + 1)
    box.dataset.fit = ''
    for (const fit of ['close', 'arrow']) if (tight()) box.dataset.fit = fit
  }
  // 정보를 모으는 세 달에는 통장 옆에 내 입시 정보 칸이 나온다. 자리를 늘리지 않으려고 가장 덜 움직이는 칸과 바꾼다.
  const newsWords = { up: '쌓여요', down: '잊어 가요', same: '그대로예요' }
  function drawInfo(box, f) {
    const at = (key) => box.querySelector(`[data-cell="${key}"]`),
      cells = ['us', 'couple', 'body'],
      // 휴대폰의 아이 차례에는 칸이 둘뿐이라 내 차례에만 보인다.
      room = !slim() || box.dataset.step === 'me',
      shown = room && !passed() && !jobKid() && (v.role === 'info' || Math.abs(f.info) >= 4)
    const moves = { us: f.change.신뢰 * 2, couple: f.change.부부 * 2, body: f.change.체력 }
    const still = cells.reduce((a, b) => (Math.abs(moves[b]) < Math.abs(moves[a]) ? b : a))
    for (const key of cells) at(key).hidden = shown && key === still
    const news = at('info')
    news.hidden = !shown
    if (!shown) return
    const w = way(f.info, 1)
    news.dataset.way = w
    news.querySelector('.sn-papers').innerHTML = [...Array(limit(Math.round((s.정보 + f.info) / 16), 1, 6))]
      .map((_, k) => `<i style="--k:${k}"></i>`)
      .join('')
    news.querySelector('b').innerHTML = `${arrow(f.info, [1, 4, 9])} <span>${newsWords[w]}</span>`
  }
  // 저녁을 고친 그 자리에서 추천과 견준다. 크게 달라진 것부터 셋까지만 적는다.
  function thanLine() {
    if (!v.board || sameBoard(v.board, plannedBoard())) return ''
    const a = ahead({ board: plannedBoard() }),
      b = ahead(),
      gap = (k) => b.after[k] - a.after[k]
    const list = [
      ['성적', b.total - a.total, 0.3, 1],
      ['피곤함', gap('피로'), 2, -1],
      ['스트레스', gap('스트레스'), 2, -1],
      ['의욕', gap('열정'), 2, 1],
      ['사이', gap('신뢰'), 1, 1],
      ['통장', b.net - a.net, 4, 1],
    ]
      .filter(([, n, least]) => Math.abs(n) >= least)
      .sort((x, y) => Math.abs(y[1]) / y[2] - Math.abs(x[1]) / x[2])
      .slice(0, 3)
    const word = v.sheet || (sameDir() && !refill()) ? '원래' : '추천'
    if (!list.length) return word + (word === '추천' ? '이랑' : '랑') + ' 비슷해요'
    return (
      word +
      '보다 ' +
      list.map(([k, n, , good]) => `<i data-good="${n * good > 0 ? 1 : 0}">${k} ${n > 0 ? '▲' : '▼'}</i>`).join(' ')
    )
  }
  // 냉장고 배치표의 작은 판. 카드를 바꾸면 세 달 뒤 등수가 바뀌고, 빨간 바늘이 그만큼 옆으로 간다.
  function drawReach(row, f) {
    // 배치표가 냉장고에 붙기 전에는 무엇인지 알 수 없는 등이라 숨긴다.
    row.hidden = finished(s) || year(s) >= 10 || !pinned(s)
    if (row.hidden) return
    // 가고 싶은 고등학교를 정한 중학생에게는 대학 배치표보다 그 학교까지 가는 길이 먼저다. 카드를 바꾸면 아이가 걸어가는 자리가 바뀐다.
    const goal = typeof aimThen === 'function' ? aimThen(s, f.growth, v.keep ? 12 : 3) : null
    row.toggleAttribute('data-aim', !!goal)
    if (goal) {
      const move = goal.still ? '' : ` <b>${goal.move > 0 ? '▲ 가까워져요' : goal.move < 0 ? '▼ 멀어져요' : '변화 없음'}</b>`
      row.querySelector('.sn-road').innerHTML = aimWay(s, goal, 26, 36)
      row.querySelector('.sn-aim').innerHTML = `<b>${goal.school}</b>`
      row.querySelector('.sn-rank').dataset.way = way(goal.move, 1)
      row.querySelector('.sn-rank').innerHTML = goal.waiting ? '발표를 기다려요' : goal.word + (move && !goal.move ? ',' : '') + move
      return
    }
    const look = ladder(s, paceOf(f), v.keep ? 12 : 3),
      lamps = row.querySelector('.sn-lamps'),
      rank = row.querySelector('.sn-rank')
    look.cells.forEach((c, i) => {
      const one = lamps.children[i]
      one.dataset.state = c.state
      one.toggleAttribute('data-now', look.clear && i === look.now)
    })
    row.dataset.clear = look.clear ? '1' : ''
    row.style.setProperty('--at', (look.spot / rungs.length) * 100 + '%')
    lamps.title = '노란 칸은 아직 갈 수 있는 대학이에요'
    const open = look.cells.filter((c) => c.state === 'lit').map((c) => c.name)
    lamps.setAttribute('aria-label', '아직 갈 수 있는 대학: ' + (open.join(', ') || '없음'))
    row.querySelector('.sn-aim').innerHTML = look.clear
      ? `<span>이대로 가면 </span>원서 쓸 때 <b>${rungs[look.now][0]}쯤</b>`
      : '원서 쓸 때 <b>노란 칸까지 갈 수 있어요</b>'
    // 정보가 모자라면 냉장고 배치표처럼 등수를 숨긴다.
    if (!look.clear) {
      rank.dataset.way = ''
      rank.innerHTML = '<span>정보가 모자라 </span>등수는 아직 몰라요'
      return
    }
    rank.dataset.way = way(look.rank - look.then, 1)
    rank.innerHTML =
      `<span>또래 </span>${crowd}명 중 ` +
      (look.rank === look.then ? `<b>${look.then}등쯤 그대로</b>` : `${look.rank}등 → <b>${look.then}등쯤</b>`)
  }
  // 요즘 겪는 힘든 철. 고른 카드 가운데 몇 장이 힘이 되나
  // 벌어진 큰일과 내리막까지 둘을 본다. 둘이 서로 다른 카드를 바라면 하나는 놓치게 된다.
  const troubles = () => (!v.sheet && !passed() && v.o?.troubles) || []
  const eased = (t) => !!t.help.dir?.includes(v.dir) || !!t.help.role?.includes(v.role)
  const hard = () => troubles().find((t) => !eased(t)) || troubles()[0] || null
  const eases = (kind, key) => troubles().find((t) => t.help[kind]?.includes(key))
  const aidWords = { affair: '큰일이 잦아들어요', scar: '남은 걱정이 나아져요', spell: '힘든 때가 빨리 지나가요' }
  const slideAid = { couple: '부부가 더 안 멀어져요', bond: '아이와 더 안 멀어져요', will: '의욕이 더 안 떨어져요' }
  // 카드가 아주 좁은 화면에는 이 짧은 말만 보인다.
  const aidBrief = (t) => (t.kind === 'slide' ? { couple: '부부에 도움', bond: '사이에 도움', will: '의욕에 도움' }[t.id] : t.kind === 'affair' ? '큰일에 도움' : '걱정에 도움')
  const easing = () => troubles().length > 0 && troubles().every(eased)
  // 고른 카드로 어떻게 되는지 한 줄. 챙길 때와 모른 척할 때
  const easeWords = {
    affair: [', 이러면 조금씩 잦아들어요.', ' 이대로 두면 점점 더 커져요.'],
    slide: [', 이러면 멈춰요.', ' 이대로 두면 매주 더 내려가요.'],
    scar: [', 이러면 조금씩 나아져요.', ' 이대로 두면 오래가요.'],
    spell: [', 이러면 한 계절 만에 끝나요.', ' 모르고 지나치면 두 계절 동안 이어져요.'],
  }
  // 무대 위의 아이도 고른 카드에 바로 표정이 바뀐다. 짝의 얼굴은 내 카드 줄 위에 따로 있다.
  function act(mood) {
    if (v.sheet) return
    const cast = { place: v.place, who: 'child', face: mood }
    const now = Object.values(cast).join()
    if (v.mood === now) return
    v.mood = now
    setScene(s, stand(cast))
  }
  // 정하고 나면 아이와 짝이 나란히 대답한다. 나가 있는 짝과, 기숙 학원에 간 아이의 짝은 그 자리에 없다.
  const both = (face) => (away() || boarding() ? { place: v.place, who: 'child', face } : { place: v.place, who: 'partner', face, tone: partnerTone() })
  // 고르기 전에 마주 앉은 얼굴. 지친 아이가 웃으며 앉아 있지 않는다.
  function nowFace() {
    if (passed()) return 'giggle'
    if (s.turn === 120) return 'quiet'
    return s.피로 >= danger ? 'sleepy' : s.스트레스 >= 60 ? 'uneasy' : s.신뢰 < 35 ? 'quiet' : 'home'
  }
  const askedBy = (kind) => (kind === 'role' ? askPartner() : passed() ? winter[v.o.wish.dir].wish : wishText())
  const speak = () => bubble('child', say('{아이}'), askedBy('dir'))

  // ── 카드 ────────────────────────────────────────────
  // 두 줄이 한 화면에 있다. 윗줄(dir)은 아이 방향, 아랫줄(role)은 내가 할 일이다. 지난 계절에 고른 것이 미리 붙어 있다.
  const rows = ['dir', 'role']
  const cardsOf = (kind) => (kind === 'role' ? v.o.roles : v.o.dirs)
  const rowOf = (kind) => v.root.querySelector(`.sn-row[data-kind="${kind}"]`)
  const pickedOf = (kind) => cardsOf(kind).find((c) => c.key === cardKey(kind))
  // 첫 계절에는 아이 방향을 고를 때까지 내 카드를 엎어 둔다.
  const waits = (kind) => kind === 'role' && !v.dir
  const rowFrame = (kind) => {
    const tag = kind === 'role' ? 'h2' : 'h1'
    return `<section class="sn-row" data-kind="${kind}" data-open="">
      <div class="sn-rowhead"><span class="sn-asker"></span><${tag} class="sn-ask"></${tag}>
        <p class="sn-talk" aria-live="polite"><q class="sn-asked"></q><span class="sn-what"></span><small class="sn-gone"></small></p>
        ${knob('sn-fold', 'fold', kind, '')}</div>
      <p class="sn-broke"></p>
      <div class="sn-hand" role="group" aria-label="${kind === 'role' ? '내가 할 일 카드' : '아이 방향 카드'}"></div>
      <p class="sn-slip"></p>
    </section>`
  }
  function cardHtml(kind, raw, i) {
    const c = words(raw),
      fact = v.facts[kind][i] || {},
      wishWord = !c.only && kind === 'dir' ? wishWordOf(c.key) : '',
      was = repeats() && v.o.now[kind] === c.key && !c.only && !(kind === 'dir' && lastOnce()),
      late = kind === 'role' && !passed() && c.since > 5,
      helps = eases(kind, c.key)
    if (c.only) return onceHtml(c, fact, i)
    const body = `${magnet}
      ${c.wished ? `<span class="sn-peek">${face('child', 'giggle', 52)}<em>${wishWord}</em></span>` : ''}
      ${was ? `<span class="sn-was">지난${pastSeason()}에 고름</span>` : ''}
      ${late ? `<span class="sn-was sn-late" data-late="${c.since > 8 ? 2 : 1}">${longAgo(c.since).replace('달째', '달')} 안 고름</span>` : ''}
      ${vowCard.flag(kind, c)}
      ${globalThis.asks?.tag?.(s, kind, c.key, ...starMark(kind, c)) || ''}
      <span class="sn-pic">${art(c.key)}</span>
      <b>${c.name}</b>
      <span class="sn-kid">“${cardSaid(kind, c, i)}”</span>
      ${dealt(fact.good || named(c.good), fact.bad || named(c.bad))}
      ${helps ? `<span class="sn-aid"><span>${aidOn(helps)}</span><i>${aidBrief(helps)}</i></span>` : ''}`
    return knob('sn-card', kind, c.key, body, `${picked(cardKey(kind) === c.key)} ${waits(kind) ? 'disabled' : ''} style="--i:${i}"`)
  }
  // 고른 카드는 자석으로 냉장고에 붙는다.
  const magnet = '<u class="sn-magnet"></u>'
  const aidOn = (t) => (t.kind === 'slide' ? slideAid[t.id] : aidWords[t.kind])
  const dealt = (good, bad) =>
    `<span class="sn-get"><i role="img" aria-label="얻는 것">▲</i><span>${good}</span></span>` +
    `<span class="sn-lose"><i role="img" aria-label="잃는 것">▼</i><span>${bad}</span></span>`
  // 드는 돈이나 생기는 돈. 물건을 팔거나 아껴 쓰는 카드는 값이 음수다.
  const costOf = ({ price, monthly }, brief) => {
    const n = Math.abs(price || monthly || 0),
      sum = (price ? '' : brief ? '한 달 ' : '한 달에 ') + n + '만 원',
      back = (price || monthly) < 0
    if (brief) return n ? (back ? sum.replace(/\d/, '+$&') : sum) : '0원'
    return !n ? '돈은 안 들어요' : back ? sum + (price ? '이 생겨요' : ' 덜 나가요') : '드는 돈 ' + sum
  }
  // 고르면 그 자리에서 움직이는 숫자(once.js 의 onceMoves)
  const moveNames = { 열정: '의욕', 신뢰: '나와 사이', 피로: '피곤함', 성실: '꾸준함', 자율: '스스로 하기', 체력: '내 체력', 예민: '내 짜증', 정보: '입시 정보', 행운: '수능 운', 표현: '예체능' }
  const movesOf = (only) => {
    const chip = ([k, n]) => `<i data-good="${goodOf(k, n)}">${k === '다른신뢰' ? say('{짝} 사이') : moveNames[k] || k}\u00a0${n > 0 ? '+' : '−'}${Math.abs(n)}</i>`
    return onceMoves(s, only)
      .map(([k, n]) => [k, Math.round(n)])
      .filter(([, n]) => n)
      .map(chip)
      .join(' ')
  }
  // 이번 계절에만 나오는 카드. 다른 카드는 카드 묶음에서 나왔고, 이 한두 장은 밖에서 누가 들고 온 종이다.
  function onceHtml(c, fact, i) {
    const cost = costOf(c.only, true)
    const body = `${magnet}
      <span class="sn-ribbon">이번 ${nowSeason()}에만</span>
      ${globalThis.asks?.tag?.(s, 'dir', c.key, ...starMark('dir', c)) || ''}
      <span class="sn-pic">${onlyArt(c.only)}</span>
      <span class="sn-cost1">${cost}</span>
      <b>${c.name}</b>
      ${dealt(fact.good || named(c.good), fact.bad || named(c.bad))}`
    return knob('sn-card sn-once', 'dir', c.key, body, `${picked(v.once === c.only.key)} style="--i:${i}"`)
  }
  function drawHand(kind, quiet) {
    const box = rowOf(kind).querySelector('.sn-hand')
    v.facts[kind] = dealFacts(kind)
    v.factsOf[kind] = factsKey(kind)
    fill(
      box,
      cardsOf(kind)
        .map((c, i) => cardHtml(kind, c, i))
        .join(''),
    )
    box.dataset.n = cardsOf(kind).length
    rowOf(kind).dataset.wait = waits(kind) ? '1' : ''
    if (!quiet) deal(box, kind === 'role' ? 'low' : 'top')
  }
  // 카드를 돌리는 움직임은 처음 한 번뿐이다. 남겨 두면 글을 고쳐 적을 때마다 다시 날아온다.
  function deal(box, how) {
    box.dataset.deal = how
    setTimeout(() => box.isConnected && delete box.dataset.deal, 1300)
  }
  // 펼친 줄에서는 고른 카드나 아이가 바라는 카드가 가운데 오게 민다.
  function centerCard(kind) {
    const box = rowOf(kind).querySelector('.sn-hand'),
      card = box.querySelector('[aria-pressed="true"]') || box.querySelector('.sn-peek')?.parentNode
    if (!card || box.scrollWidth <= box.clientWidth + 2) return
    const left = card.offsetLeft - (box.clientWidth - card.offsetWidth) / 2
    box.scrollTo({ left, behavior: calm() ? 'auto' : 'smooth' })
  }
  // 카드에 적힌 세 달은 다른 줄에서 무엇을 골랐는지에 따라 달라진다.
  const factsKey = (kind) => (kind === 'role' ? v.dir + v.once + v.board : v.role)
  function markHand(kind) {
    if (v.factsOf[kind] !== factsKey(kind)) drawHand(kind, true)
    for (const card of rowOf(kind).querySelectorAll('.sn-card')) card.setAttribute('aria-pressed', String(cardKey(kind) === card.dataset.key))
    drawHead(kind)
  }
  // 줄 머리. 고르기 전에는 묻는 사람의 말을, 만진 뒤에는 고른 카드가 무엇을 하는 일인지 적는다.
  // 카드를 작게 접은 휴대폰에서는 카드에 적을 자리가 없는 얻는 것과 잃는 것을 줄 밑에 적는다.
  function drawHead(kind) {
    const row = rowOf(kind),
      mine = kind === 'role',
      c = pickedOf(kind),
      at = (q) => row.querySelector(q),
      put = (q, html) => at(q).innerHTML !== html && (at(q).innerHTML = html)
    row.dataset.touched = v.touched[kind] ? '1' : ''
    row.dataset.full = c ? '1' : ''
    row.dataset.from = mine && away() ? 'mail' : ''
    put('.sn-asker', mine ? face('partner', partnerTone(), 34) : face('child', v.moved && v.f ? childFace(v.f) : nowFace(), 34))
    put('.sn-ask', mine ? '그동안 나는 뭘 할까?' : askChild())
    put('.sn-asked', askedBy(kind))
    // 한정 카드는 설명이 두 문장이라, 저녁 일곱 칸이 밀려나지 않게 휴대폰에서는 앞 문장만 적는다.
    const line = c ? words(c).line : ''
    put('.sn-what', c ? (c.only && phone() ? line.split('. ')[0].replace(/\.?$/, '.') : line) : mine ? '' : `<span>${v.o.open}</span>`)
    // 한정 카드가 온 계절에는 다섯 장 가운데 한 장이 빠진다. 무엇이 빠졌는지 넓은 화면은 줄 머리에, 휴대폰은 펼친 카드에 적는다.
    const gone = mine ? [] : onceCards().map((d) => `‘${d.instead.name}’`)
    // 한정 카드를 짚으면 그 자리에 고른 날 움직이는 숫자를 적는다. 카드 안에 적으면 저녁 일곱 칸이 화면 밖으로 밀린다.
    put('.sn-gone', c?.only ? `<span class="sn-moves">고르면 바로 ${movesOf(c.only)}</span>` : gone.length ? `이번 ${nowSeason()}에는 ${gone.join(', ')} 카드가 빠졌어요` : '')
    const fact = (c && v.facts[kind][cardsOf(kind).indexOf(c)]) || {}
    put('.sn-slip', c ? dealt(fact.good || named(words(c).good), fact.bad || named(words(c).bad)) : '')
    const open = v.open === kind
    row.dataset.open = open ? '1' : ''
    put('.sn-broke', !waits(kind) ? brokeLine(kind) : '')
    put('.sn-fold', open ? '접기<i>▲</i>' : '자세히<i>▼</i>')
    at('.sn-fold').setAttribute('aria-expanded', String(open))
  }

  // ── 일주일 저녁 ─────────────────────────────────────
  function shortName(key) {
    const [type, n] = key.split(':')
    if (type === 'family') return ['가족', '저녁']
    if (type === 'day') return ['학원', '밤 10시']
    // 가장 좁은 휴대폰에서는 아랫줄을 감춘다. 윗줄만 남아도 말이 되게 '쉬기'로 바꿔 낀다.
    if (type === 'rest') return ['<span class="sn-long">쉬는</span><span class="sn-brief">쉬기</span>', '저녁']
    if (type === 'hobby') return slotName(s, key).split(/[ ·]/)
    return [subjectName(+n), type === 'self' ? '혼자<span> 공부</span>' : acts[type].name]
  }
  function tile(slot, d, pop) {
    const key = slot && locked(d) ? 'day' : slot
    if (!key) return `<span class="sn-day" data-kind="none"><i>${weekdays[d]}</i><b>?</b></span>`
    const [a, b = ''] = shortName(key),
      off = finished(s) || v.still || locked(d),
      own = !v.free && nightAt(d) && key === night().key
    const art = pic(locked(d) ? 'academy' : slotIcon(key), 28),
      body = `<i>${weekdays[d]}</i>${art}<b>${a}</b><small>${b}</small>`
    const name = 'sn-day' + (pop ? ' pop' : ''),
      look = `data-kind="${locked(d) ? 'lesson' : kindOf(key)}" style="--d:${d}"`
    // 아이가 정한 저녁에는 아이 도장이 찍혀 있다. 누르면 아이가 대답한다.
    if (own) {
      const stamp = `<em class="sn-own">${face('child', 'proud', 22)}아이가 정함</em>`
      return off
        ? `<span class="${name}" data-own="1" ${look}>${body}${stamp}</span>`
        : knob(name, 'night', d, body + stamp, `data-own="1" ${look} aria-label="${say('토요일은 {아이}이/가 정했어요')}"`)
    }
    if (off) return `<span class="${name}" ${look}>${body}</span>`
    const label =
      `aria-label="${weekdays[d]}요일 저녁 ${slotName(s, key)}, 눌러서 바꾼다"` +
      (v.room?.includes(d) && key === v.base[d] ? ' data-room="1"' : '')
    return knob(name, 'day', d, body, `${look} ${picked(v.day === d)} ${label}`)
  }
  function drawWeek() {
    const box = v.root.querySelector('.sn-week'),
      board = v.board || Array(7).fill(''),
      old = v.shown || []
    fill(box.querySelector('.sn-days'), board.map((k, d) => tile(k, d, k !== old[d])).join(''))
    const popped = board.filter((k, d) => k && k !== old[d]).length
    v.shown = [...board]
    if (v.board) {
      const over = lessonCount(board) - comfort(s),
        tight = over < 0 ? 0 : over + 1,
        more = v.sheet || !sameDir() || !sameBoard(board, plannedBoard()) ? 0 : refill(),
        [mood, line] = more ? ['home', '빈 저녁에 뭘 더 넣은 거야?'] : v.asks || murmur(board),
        than = v.asks ? '' : thanLine()
      if (tight > 1 && !(box.dataset.tight > 1)) sfx('bad')
      box.dataset.tight = Math.min(3, tight)
      box.querySelector('.sn-murmur').innerHTML = face('child', mood, 32) + `<q>${line}</q>`
      const row = box.querySelector('.sn-than')
      row.hidden = !than
      row.innerHTML = than
    }
    // 재수 학원비는 저녁마다 매긴 값에 들어 있지 않아 따로 더한다.
    const again = year(s) >= 10 && !passed(),
      cost = v.board ? boardCost(s, board) + (again ? s.repeatFee : 0) : 0,
      label = !again ? feeName(board) + ' 한 달' : phone() ? '재수하는 데 한 달' : '재수 비용까지 합쳐 한 달에'
    box.querySelector('.sn-span').textContent = ', ' + spanWord()
    box.querySelector('.sn-cost').innerHTML = v.board
      ? `<span>${label} </span>${cost ? cost.toLocaleString('ko-KR') + '만 원' : '0원'}`
      : ''
    const back = box.querySelector('.sn-back')
    back.hidden = !v.board || sameBoard(v.board, plannedBoard())
    back.textContent = v.sheet || (sameDir() && !refill()) ? '원래대로' : '추천대로'
    // 처음 두 계절에는 칸도 누를 수 있다는 것을 알려 준다.
    box.dataset.hint = v.board && !v.opened && (v.sheet || s.turn < START + 6) && v.day < 0 ? '1' : ''
    const pops = calm() ? 0 : Math.min(3, popped)
    for (let i = 0; i < pops; i++) setTimeout(() => sfx('pop'), 60 + i * 90)
  }
  // 시간표에 드는 돈. 다달이 통장에 남거나 모자라는 돈과 다른 이름으로 부른다.
  function feeName(board) {
    const paid = board.filter((k) => k && slotCost(s, k) > 0),
      fun = paid.filter((k) => k.startsWith('hobby')).length
    return !fun ? '학원비' : fun === paid.length ? '취미비' : '학원·취미비'
  }
  // 고른 일주일을 언제까지 되풀이하나
  const spanWord = () =>
    v.sheet ? `이번 ${nowSeason()} 동안` : v.keep ? '1년 동안' : passed() ? '겨울 동안' : examIn() < 3 && !jobKid() ? '수능까지' : '세 달 동안'
  const weekFrame = () => `<div class="sn-week" data-tight="0">
    <div class="sn-weekhead"><h2>매주 이렇게<span class="sn-span">, ${spanWord()}</span></h2><span class="sn-cost"></span>
      <button type="button" class="sn-back" data-sn="back" data-key="" hidden></button>
      <span class="sn-than" role="status" hidden></span>
      <span class="sn-murmur"></span></div>
    <div class="sn-days"></div>
    <div class="sn-hobby"></div>
  </div>`

  // ── 저녁 하나 고치기 ────────────────────────────────
  const subjectsFor = (type) => [0, 1, 2, 3, 4, ...(['academy', 'tutor', 'self'].includes(type) ? [5] : [])]
  // 종류를 바꿔도 보던 과목은 그대로 둔다.
  function keyFor(type) {
    const now = v.board[v.day]
    if (v.sub != null && !['hobby', 'family', 'rest'].includes(type)) return type + ':' + v.sub
    if (type === 'hobby') return 'hobby:' + (now.startsWith('hobby') ? now.split(':')[1] : favoriteHobby(s))
    if (['family', 'rest'].includes(type)) return type
    const sub = now.startsWith('hobby') ? null : slotSubject(now)
    return type + ':' + (subjectsFor(type).includes(sub) ? sub : weakOrder(s)[0])
  }
  function drawTray() {
    const box = v.root.querySelector('.sn-tray')
    const open = v.day >= 0
    v.root.firstElementChild.classList.toggle('sn-open', open)
    box.hidden = !open
    if (!open) return
    const now = v.board[v.day],
      [type, n] = now.split(':')
    const kind = (t) => {
      const key = keyFor(t),
        why = slotReason(s, key, v.day, v.sheet ? v.base : s.board),
        cost = t === 'hobby' ? 0 : slotCost(s, key)
      const body = `${pic(t, 28)}<b>${acts[t].name}</b><small>${cost ? cost + '만' : ''}</small>`
      const more = `data-group="${kindOf(key)}" ${picked(t === type)} ${why ? 'aria-disabled="true"' : ''}`
      return knob('sn-kind', 'kind', t, body, more)
    }
    // 취미는 무엇을 할지, 나머지는 어느 과목인지를 한 줄 더 고른다.
    const sub = (i) => {
      const key = type + ':' + i,
        img = type === 'hobby' ? slotIcon(key) : i === 5 ? '표현' : skills[i],
        name = type === 'hobby' ? hobbies[i][0] : subjectName(i)
      return knob('sn-sub', 'slot', key, `${pic(img, 20)}<span>${name}</span>`, picked(n === String(i)))
    }
    const none = ['family', 'rest'].includes(type),
      third = none ? [] : type === 'hobby' ? [1, 2, 3, 4, 5] : subjectsFor(type)
    const cost = slotCost(s, now),
      price = cost ? ` 한 달 ${cost}만 원.` : '',
      swap = swapLine(),
      told = swap ? `<span class="sn-swap">${swap}</span>` : say((dormKid() && !(type === 'self' && v.day > 4) && dormLines[type]) || kindLines[type])
    fill(
      box,
      `<div class="sn-trayhead"><h2>${weekdays[v.day]}요일 저녁에는</h2><span>다른 요일을 눌러도 돼요.</span></div>
      <div class="sn-kinds">${kinds.filter((t) => t !== 'live' || stage(s) > 1).map(kind).join('')}</div>
      <div class="sn-subs" style="--n:${third.length || 6}">${third.map(sub).join('')}</div>
      <p class="sn-tell" role="status"><b>${slotName(s, now, true)}</b>${price} ${told}</p>`,
    )
  }
  // 바꾸기 전과 견주는 한 줄. 무엇이 나아지고 무엇을 치르는지 말한다.
  function swapLine() {
    if (!v.was || sameBoard(v.was, v.board)) return ''
    const a = ahead({ board: v.was }),
      b = ahead(),
      gap = b.growth.map((g, i) => [i, g - a.growth[i]]),
      names = (list) => {
        const [x, y] = list.sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).map(([i]) => subjectName(i))
        const last = y || x
        return (y ? x + particle(x, '과/와') + ' ' : '') + last + particle(last, '은/는')
      }
    const more = gap.filter(([, g]) => g >= 0.2),
      less = gap.filter(([, g]) => g <= -0.2),
      tired = b.after.피로 - a.after.피로,
      // 학원비만 견주면 안 나가게 된 날의 차비가 빠져서, 더 든다고 적은 달에 세 달 뒤 판은 돈이 더 남는다.
      cost = a.net - b.net
    const both = [more.length && names(more) + ' 더 늘', less.length && names(less) + ' 덜 늘'],
      learn = both.filter(Boolean).join('고 '),
      body = Math.abs(tired) >= 2 ? (tired > 0 ? '더' : '덜') + ' 피곤' : '',
      money = cost ? `한 달에 ${Math.abs(cost)}만 원 ${cost > 0 ? '더' : '덜'} 들어요.` : ''
    if (!learn && !body) {
      // 가족 저녁은 성적도 피곤함도 그대로 두고 사이만 올린다. 돈만 드는 것처럼 적으면 고를 까닭이 안 보인다.
      const near = [['신뢰', '{아이}과/와 사이가'], ['부부', '우리 부부 사이가']].map(([k, name]) => [b.after[k] - a.after[k], name]).filter(([d]) => Math.abs(d) >= 1)
      if (near.length) {
        const [d, name] = near.reduce((x, y) => (Math.abs(y[0]) > Math.abs(x[0]) ? y : x))
        return say(`바꾸기 전보다 ${name} ${d > 0 ? '좋아져요' : '멀어져요'}. `) + money
      }
      return money ? '바꾸기 전과 달라지는 건 돈뿐이에요. ' + money : '바꾸기 전과 거의 같아요.'
    }
    const rest = body ? body + (money ? '하고, ' + money : '해요.') : money
    return '바꾸기 전보다 ' + (learn ? learn + '어요. ' : '') + rest
  }
  function openDay(d) {
    v.opened = true
    v.day = v.day === d ? -1 : d
    v.was = v.day < 0 ? null : [...v.board]
    drawTray()
    refresh()
    if (v.day >= 0) sfx('page')
  }
  function putSlot(key) {
    const why = slotReason(s, key, v.day, v.sheet ? v.base : s.board)
    if (why) return refuse(why, key)
    if (v.board[v.day] === key) return
    v.board = v.board.map((k, d) => (d === v.day ? key : k))
    v.moved = true
    // 처음으로 손을 댄 저녁은 아이가 알아본다.
    v.asks = null
    if (!v.sheet && !passed() && !s.flags.handMade) {
      s.flags.handMade = s.turn
      v.asks = ['uneasy', `${weekdays[v.day]}요일은 누가 바꿨어?`]
      if (!v.at) {
        bubble('child', say('{아이}'), `“${weekdays[v.day]}요일 저녁은 누가 바꿨어?”`)
        act('uneasy')
      }
      sfx('chat')
    }
    drawTray()
    refresh()
  }
  function refuse(why, key) {
    sfx('bad')
    const note = v.root.querySelector('.sn-tell'),
      b = v.root.querySelector(`.sn-kind[data-key="${key.split(':')[0]}"]`)
    note.textContent = why
    note.dataset.no = '1'
    b?.classList.remove('no')
    void b?.offsetWidth
    b?.classList.add('no')
  }

  // ── 단추 ────────────────────────────────────────────
  function mainWords() {
    if (v.day >= 0) return '이날은 이걸로 한다'
    if (!v.dir) return say('{아이} 카드부터 한 장 골라요')
    if (!v.role) return '내 카드도 한 장 골라요'
    if (v.keep) return '이대로 1년을 보낸다'
    if (passed()) return '이렇게 겨울을 보낸다'
    if (examIn() < 3 && !jobKid()) return '이렇게 수능까지 간다'
    const later = v.noHint && laterChange() ? '<small>방향만 빼고 나중에 바꿀 수 있어요</small>' : ''
    if (changed()) return '이렇게 세 달을 보낸다' + later
    const nay = heart().twice && say('같은 부탁을 두 번 넘겨요'),
      bad = [nay, v.f && toll(v.f)].filter(Boolean).join(' · ')
    return `이대로 가기<small ${bad ? 'data-bad="1"' : ''}>${bad || sameWord()}</small>`
  }
  // 지난 계절에서 무엇이든 바꾸었나. 되풀이할 지난 계절이 없으면 늘 새로 정하는 것이다.
  const changed = () => !repeats() || (v.hobby && v.hobby !== v.hobbyWas) || !sameDir() || v.role !== v.o.now.role || !sameBoard(v.board, plannedBoard())
  const sameWord = () => (refill() ? `빈 저녁 ${nightsWord[refill()]} 채워서` : lastOnce() ? '지난번과 비슷하게' : `지난${pastSeason()}과 똑같이`)
  // 이대로 가면 날 탈. 단추가 먼저 말한다.
  const toll = (f) =>
    f.after.피로 >= 72
      ? '쓰러질 수 있어요'
      : f.after.피로 >= danger
        ? '많이 지쳐요'
        : spentWords(f) || (s.현금 < 0 ? '통장이 마이너스' : s.현금 + f.net * 3 < 0 ? '통장이 비어요' : '')
  // 아이가 바란 것과 같은지, 그래서 마음이 얼마나 움직이는지부터 적는다. 몸이나 통장이 탈 날 일은 그다음이다.
  function lastTime() {
    const gaps = refill(),
      bad = toll(v.last),
      now = { ...v.o.now, board: boardOf(v.o.now.dir), once: '' },
      heard = !passed() && heart(now).heard,
      // 좁은 단추라 의욕과 사이까지만 적는다.
      moves = passed() ? '' : pangs(now).slice(0, 2).join(', '),
      word = gaps ? `빈 저녁 ${nightsWord[gaps]} 채워서` : words({ key: v.o.now.dir, ...childDirs[v.o.now.dir] }).name
    const why = moves && `<small ${heard ? 'data-yes="1"' : 'data-nay="1"'}>${say(heard ? '{아이}이/가 바란 대로라서' : heart(now).twice ? '지난번처럼 {아이} 부탁을 또 넘기면' : '쉬는 날이 없어서')} <em class="sn-pang">${moves}</em></small>`
    return (why || '') + (bad ? `<small data-bad="1">${bad}</small>` : why ? '' : `<small>${word}</small>`)
  }
  const sameGood = () => !toll(v.last) && (passed() || !heart({ ...v.o.now, board: boardOf(v.o.now.dir), once: '' }).twice)
  const sameKnob = () =>
    repeats() ? knob('sn-side sn-same', 'same', '', `<span>${lastOnce() ? '지난번과 비슷하게' : `지난${pastSeason()}과 똑같이`}</span>${lastTime()}`) : ''
  function drawActs() {
    const ready = v.day >= 0 || (!!v.dir && !!v.role)
    let side = ''
    // 두 번째 해부터는 1년을 통째로 맡길 수 있다.
    if (v.day < 0 && s.turn >= START + 12 && year(s) < 9 && !v.once)
      side = knob('sn-side sn-keep', 'keep', '', '<i></i><span>1년 동안 이대로</span>', picked(v.keep))
    const draw = () => {
      const html = side + knob('sn-main', 'main', '', mainWords(), ready ? '' : 'disabled')
      for (const box of document.querySelectorAll('.sn-acts')) {
        fill(box, html)
        box.dataset.n = side ? 2 : 1
      }
    }
    v.noHint = false
    draw()
    const hint = v.root.querySelector('.sn-keephint')
    if (!hint) return
    hint.textContent = v.keep ? say('{아이}이/가 지치거나 통장이 비면 그때 다시 물어봐요.') : ready && v.day < 0 ? laterChange() : ''
    // 정한 뒤에 바꿀 수 있는 것을 적는 줄 때문에 종이가 화면보다 길어지면, 줄을 빼고 단추 안에 짧게 적는다.
    if (v.keep || !hint.textContent || $('paper').getBoundingClientRect().bottom + scrollY <= innerHeight) return
    hint.textContent = ''
    v.noHint = true
    draw()
  }
  // 정한 뒤에 바꿀 수 있는 것과 없는 것. ‘시간표 바꾸기’가 잠긴 집에는 적지 않는다.
  const laterChange = () =>
    passed() || s.repeatMode === 3 || locks('week') ? '' : `방향은 ${v.keep ? '1년' : '세 달'} 동안 못 바꿔요. 저녁과 내 일은 ‘시간표 바꾸기’로 언제든 바꿔요.`
  // 다시 그려도 키보드로 서 있던 자리를 잃지 않는다.
  function fill(node, html) {
    const now = document.activeElement,
      on = node.contains(now) ? now.dataset : null
    node.innerHTML = html
    if (!on?.sn) return
    node.querySelector(`[data-sn="${on.sn}"][data-key="${on.key}"]`)?.focus({ preventScroll: true })
  }
  function refresh() {
    drawWeek()
    drawLater()
    if (v.sheet) return drawSheetEnd()
    if (v.plan) return drawPlanEnd()
    $('book').dataset.sn = v.dir ? 'pick' : 'hello'
    rows.forEach(markHand)
    const hobby = v.root.querySelector('.sn-hobby')
    if (hobby) fill(hobby, v.day >= 0 || (locks('week') && !v.role) ? '' : hobbyStrip())
    drawActs()
  }
  // 같은 카드를 다시 고르면 손으로 바꾼 저녁은 그대로 둔다.
  function setCard(kind, key) {
    const again = cardKey(kind) === key
    ;(v.near ||= {})[kind] = key
    v.asks = null
    if (kind === 'dir') {
      const c = onceCard(key)
      v.once = c ? c.only.key : ''
      // 이번 계절에만 있는 카드를 1년 내내 할 수는 없다.
      if (c) v.keep = false
      v.dir = c ? c.base : key
      if (!again) v.board = [...plannedBoard()]
      if (c && !again) setTimeout(() => glad('page'), 120)
    } else v[kind] = key
    if (!again) sfx('pick')
    v.moved = true
  }
  function choose(kind, key) {
    const dealing = !v.sheet && waits('role'),
      said = v.asks
    setCard(kind, key)
    if (v.sheet) return refresh()
    // 자동 플레이는 이 이름표를 보고 다음에 어느 줄을 짚을지 안다.
    v.step = v.root.firstElementChild.dataset.step = 'me'
    v.look = kind
    v.touched[kind] = true
    if (said) speak()
    refresh()
    snap(kind)
    // 첫 계절에는 아이 카드를 붙이는 순간 엎어 둔 내 카드가 뒤집힌다.
    if (dealing) deal(rowOf('role').querySelector('.sn-hand'), 'flip')
    // 펼쳐 놓고 골랐으면 붙는 것을 보여 주고 접는다. 첫 계절에는 다음 줄이 펼쳐진다.
    if (v.open === kind) setTimeout(() => v.root?.isConnected && v.open === kind && fold(v.first && !v.role ? 'role' : ''), calm() ? 0 : 420)
  }
  // 카드가 날아와 자석으로 척 붙는다.
  function snap(kind) {
    const card = rowOf(kind).querySelector('[aria-pressed="true"]')
    if (!card || calm()) return
    card.classList.add('sn-snap')
    setTimeout(() => card.classList.remove('sn-snap'), 420)
  }
  function fold(kind) {
    v.open = kind
    rows.forEach(drawHead)
    if (kind) centerCard(kind)
    // 눕힌 휴대폰에서는 펼친 줄이 화면 밑으로 내려간다. 고를 카드가 다 보이게 따라간다.
    if (kind) rowOf(kind).scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' })
  }

  // ── 지난 계절 ───────────────────────────────────────
  // 숫자를 읽기 전에 식구들 얼굴이 지난 세 달을 먼저 말한다.
  const apartNow = () => !passed() && ['부부', '신뢰'].some((k) => slideMark(s, k) === 'down')
  const familyFace = (r) =>
    // 재수를 시작하는 달에는 뿌루퉁하지도 신나지도 않는다.
    s.피로 >= 50 && r.신뢰 > -5
      ? 'sleepy'
      : s.turn === 120
        ? 'home'
        : r.신뢰 <= -5
          ? 'sulky'
          : apartNow()
            ? 'quiet'
            : r.신뢰 >= 5 && s.신뢰 >= 50
              ? 'cheer'
              : 'home'
  // 얼마 전에 한 말은 다른 말이 떨어질 때까지 미룬다. 무슨 말을 했는지는 방향을 정할 때 적어 둔다.
  function freshWant(list) {
    const old = (s.wantSaid || []).filter((w) => list.includes(w)),
      said = list.length > 1 ? old.slice(1 - list.length) : []
    return (v.want = pickOne(s, 'sn/want', list.filter((w) => !said.includes(w))))
  }
  // 의욕이 높은 계절에 웃은 적이 없다고 하면 막대와 말이 어긋난다.
  const glumWant = /웃은 게 언제/
  const plainList = () =>
    ((jobKid() && jobWants[v.o.wish.dir]) || wants[v.o.wish.dir][stage(s)]).filter(
      (w) => (w[0] !== '*' || lessonCount(s.board)) && !(s.열정 >= 70 && glumWant.test(w)) && !clash()?.test(w) && !(dormKid() && homeWants.test(w)) && !(jobKid() && !jobWants[v.o.wish.dir] && bookWants.test(w)),
    )
  function wantLine() {
    if (hushed()) return say(plainWant(freshWant(hushList())))
    const { heard } = v.last ? seasonHeart(s, { dir: v.dir, board: v.board }) : {}
    const past = (i) => say('지난' + pastSeason() + freshWant(again[i]))
    // 사이가 틀어진 계절 뒤에는 같은 말도 퉁명스럽게 한다.
    if (heard) return past(v.o.report.신뢰 <= -4 ? 1 : 0)
    if (v.last && v.dir === v.o.wish.dir) return past(2)
    const list = plainList()
    return say(plainWant(freshWant(list.length ? list : hushList())))
  }
  // 낸 돈과 오른 점수를 나란히 적는다. 다 시키는 집이 무엇을 놓치는지 여기서 보인다.
  // 낸 만큼 올랐으면 아래 짧은 줄에 적힌 것으로 넉넉하다.
  const wasted = (r) => r.paid >= 60 && r.five < 4 && !passed()
  function worthLine(r) {
    if (!wasted(r)) return ''
    const five = Math.round(r.five),
      got = r.five < 0 ? '오히려 내려갔어요' : five < 1 ? '1점도 안 올랐어요' : five + '점 올랐어요'
    return (
      `<p class="sn-worth" data-bad="1">${pic('현금', 24)}<span>` +
      `학원비 <b>${sizeOf(r.paid)}만 원</b>을 냈는데 다섯 과목을 다 합쳐 <b>${got}</b>.` +
      `${s.피로 >= danger && troubles().length < 2 ? ' 너무 지쳐서 배워도 머리에 안 남아요.' : ''}</span></p>`
    )
  }

  // ── 움직인 만큼 ─────────────────────────────────────
  // 0에서 100까지의 막대. --a 는 앞의 값, --b 는 뒤의 값이고 그 사이가 움직인 만큼이다. 붉은 칸은 위험한 칸이다.
  const gauges = {
    피로: ['{이름} 피곤함', '피로'],
    스트레스: ['{이름} 스트레스', '스트레스'],
    열정: ['{이름} 의욕', '열정'],
    친구: ['{이름} 친구 사이', 'smile'],
    신뢰: ['{아이}과/와 나', 'heart'],
    부부: ['우리 부부', 'heart'],
    체력: ['내 체력', 'rest'],
  }
  const riskOf = (key) =>
    ({ 피로: [ill, 100], 스트레스: [tense, 100], 친구: [0, 32], 체력: [0, falls] })[key] || [0, slides[slideByKey[key]].edge]
  const sizeOf = (n) => Math.round(Math.abs(n)).toLocaleString('ko-KR')
  // 하나쯤 움직인 것은 좋아졌다고도 나빠졌다고도 하지 않는다.
  const goodOf = (key, d) => (Math.abs(d) < 2 ? '' : d > 0 === badWhenHigh.includes(key) ? 'bad' : 'good')
  const moveTag = (key, d, same = '그대로') =>
    `<em class="sn-delta" data-good="${goodOf(key, d)}">${d ? (d > 0 ? '▲' : '▼') + Math.abs(d) : same}</em>`
  const gaugeFrame = (key) => {
    const [from, to] = riskOf(key)
    return `<span class="sn-gauge" style="--r:${from}%;--w:${to - from}%"><i class="sn-risk"></i><i class="sn-base"></i><i class="sn-went"></i><u></u></span>`
  }
  function setGauge(node, key, was, now) {
    node.style.setProperty('--a', limit(was) + '%')
    node.style.setProperty('--b', limit(now) + '%')
    const d = Math.round(now) - Math.round(was)
    node.dataset.good = goodOf(key, d)
    node.dataset.down = d < 0 ? '1' : ''
  }
  // 피곤함과 스트레스는 늘 맨 위에 있고, 나머지는 가장 많이 움직인 셋만 보인다.
  const movedBy = (key) => Math.round(s[key]) - Math.round(s.since[key])
  const agoShort = () => {
    const gap = s.turn - (s.since?.turn ?? s.turn - 3)
    return (count[gap] || '세') + ' 달 전'
  }
  function gaugeRow(key, i) {
    const was = Math.round(s.since[key]),
      now = Math.round(s[key]),
      d = now - was,
      [name, img] = gauges[key],
      good = goodOf(key, d),
      told = d ? `${was}에서 ${now}${particle(String(now), '으로/로')} ${Math.abs(d)} ${d > 0 ? '올랐어요' : '내려갔어요'}.${good ? (good === 'bad' ? ' 나빠졌어요.' : ' 좋아졌어요.') : ''}` : `${now} 그대로예요.`
    return (
      `<li data-good="${good}" data-down="${d < 0 ? 1 : ''}" style="--i:${i};--a:${limit(was)}%;--b:${limit(now)}%">` +
      `<span class="sn-who">${key === '피로' ? face('child', now >= danger ? 'sleepy' : 'home', 26) : pic(img, 20)}<b>${say(name)}</b></span>` +
      `<span class="sn-say">${told}</span>` +
      `<span class="sn-ab" aria-hidden="true">${was}<i>→</i><b>${now}</b></span>` +
      `<span aria-hidden="true">${moveTag(key, d)}</span>` +
      `${gaugeFrame(key)}</li>`
    )
  }
  const topThree = () =>
    ['열정', '친구', '신뢰', '부부', '체력']
      .filter((key) => Number.isFinite(s.since[key]))
      .sort((a, b) => Math.abs(movedBy(b)) - Math.abs(movedBy(a)))
      .slice(0, 3)
  // 그래프의 점들. 방향을 정한 날부터 지금까지다. 처음과 끝은 위 막대와 같은 숫자여야 한다.
  function tracePoints() {
    const all = s.trace || [],
      gap = (s.turn - (s.since?.turn ?? s.turn - 3)) * 4
    if (all.length < 3) return null
    const row = all.length >= gap ? [[Math.round(s.since.피로), Math.round(s.since.스트레스)], ...all.slice(-gap)] : [...all]
    row[row.length - 1] = [Math.round(s.피로), Math.round(s.스트레스)]
    return row
  }
  // 두 이름이 겹치지 않게 위아래로 벌린다. 높이는 백분율이다.
  function spread(a, b, least = 25) {
    const gap = Math.max(0, least - Math.abs(a - b)) / 2,
      up = a <= b ? -1 : 1,
      fit = (y) => limit(y, 8, 92)
    return [fit(a + up * gap), fit(b - up * gap)]
  }
  function tiredGraph(row) {
    if (!row) return ''
    const n = row.length - 1,
      x = (i) => +((i / n) * 100).toFixed(2),
      path = (k) => row.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${100 - p[k]}`).join(''),
      first = row[0],
      last = row[n],
      top = Math.max(...row.map((p) => p[0])),
      starts = spread(100 - first[0], 100 - first[1]),
      ends = spread(100 - last[0], 100 - last[1]),
      week = weekNo(s)
    const months = row
      .map((_, i) => ({ i, w: week - n + i }))
      .filter(({ i, w }) => w % 4 === 0 && x(i) < 86)
      .map(({ i, w }) => `<i style="left:${x(i)}%">${month({ turn: w / 4 })}월</i>`)
      .join('')
    const told = say(
      `주마다 본 {이름} 피곤함. ${first[0]}에서 시작해 지금 ${last[0]}이고 가장 높을 때는 ${top}이었어요. 스트레스는 ${first[1]}에서 ${last[1]}이 됐어요. 피곤함은 ${ill}부터 위험해요.`,
    )
    return `<div class="sn-graph" role="img" aria-label="${told}">
      <span class="sn-ends"><b style="top:${starts[0]}%">${first[0]}</b><i style="top:${starts[1]}%">${first[1]}</i></span>
      <span class="sn-plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <rect class="sn-hotzone" width="100" height="${100 - ill}"/><path class="sn-hotline" d="M0 ${100 - ill}H100"/>
        <path class="sn-under" d="${path(0)}L100 100L0 100Z"/><path class="sn-stressline" d="${path(1)}"/><path class="sn-tiredline" d="${path(0)}"/></svg>
        <u style="top:${100 - last[1]}%"></u><s style="top:${100 - last[0]}%"></s><em style="top:${100 - ill}%">${ill}부터 위험</em></span>
      <span class="sn-ends sn-names"><b style="top:${ends[0]}%">피곤함 ${last[0]}</b><i style="top:${ends[1]}%">스트레스 ${last[1]}</i></span>
      <span class="sn-months">${months}<i style="left:100%">지금</i></span>
    </div>`
  }

  // ── 피곤함 한 줄 풀이 ───────────────────────────────
  // 앞말은 얼마나 움직였는지, 뒷말은 왜 그런지와 무엇을 하면 되는지다. 뒷말은 지금 이 집에 맞는 까닭만 급한 차례로 모은다.
  // 철마다 다른 까닭부터 꺼내고, 얼마 전에 한 말은 건너뛴다. 둘을 이어 길면 앞말은 뺀다. 숫자는 바로 위 막대에 있다.
  const nightsWord = ['', '하루', '이틀', '3일', '4일', '5일', '6일', '일주일 내내']
  function tiredFacts(row) {
    const L = lessonCount(s.board),
      n = (type) => s.board.filter((k) => k.split(':')[0] === type).length,
      out = n('academy') + n('live'),
      from = s.since?.turn ?? s.turn - 3,
      old = [...s.history].reverse().find((h) => h.turn < from && h.board)?.board,
      now = Math.round(s.피로),
      points = row || [[Math.round(s.since.피로), 0], [now, 0]],
      peak = Math.max(...points.map((p) => p[0])),
      // 가장 지친 주가 시험 주와 그 앞뒤 한 주 안이면 시험 때문이다.
      peakWeek = weekNo(s) - (points.length - 1) + points.findLastIndex((p) => p[0] === peak),
      exam = !row ? '' : [0, 1, -1].map((d) => peakWeek + d).map((w) => ({ turn: Math.floor(w / 4), week: w % 4, sat: s.sat })).find((z) => examWeek(z) === z.week)
    return {
      ...{ L, now, peak, rest: n('rest'), family: n('family'), d: movedBy('피로') },
      ...{ S: Math.round(s.스트레스), dS: movedBy('스트레스') },
      who: out && n('tutor') ? '학원이랑 과외가' : out ? '학원이' : '과외가',
      grew: old ? L - lessonCount(old) : 0,
      exam: exam ? examName(exam).replace(/^\d학기 /, '') : '',
      far: s.role !== 'near' && out >= 3 && towns[s.area][3] >= 14,
      push: [affairOf(s)?.push?.피로 > 0 && tell(s, affairOf(s).name), spellOf(s)?.push?.피로 > 0 && tell(s, spellOf(s).name)].find(Boolean),
      fun: !hurtKid(),
    }
  }
  // 하나만 늘렸을 때는 ‘한 개’보다 ‘하나’가 우리말답다.
  const some = (n) => (n === 1 ? '하나' : count[n] + ' 개')
  function whyTired(f) {
    const { L, rest, S } = f,
      why = [],
      add = (yes, ...list) => yes && why.push(list),
      times = count[L] + ' 번'
    if (s.turn === 120) return [['이제 재수를 시작하니 처음부터 너무 몰아붙이지 마세요.']]
    if (f.now >= ill)
      return [
        L
          ? ['이대로 두면 쓰러질 수 있으니 이번에는 학원부터 줄여 주세요.', '이렇게 지치면 배워도 머리에 안 들어와요. 학원을 하나 빼고 쉬게 해 주세요.', '언제 쓰러져도 이상하지 않아요. 이번 세 달은 쉬는 게 먼저예요.', '이만큼 지친 채로 다니면 학원비만 나가고 남는 게 없어요. 하나는 빼 주세요.', '코피가 나거나 앓아눕기 전에 쉬게 해 주세요. 학원은 하나 빼도 큰일 안 나요.', '이대로 두면 앓아누워요. 이번 세 달은 저녁을 되도록 비워 주세요.']
          : ['학원도 안 다니는데 이만큼 지쳤으면 쉬는 게 먼저예요. ‘쉬엄쉬엄 간다’를 골라 주세요.', '이대로 두면 쓰러질 수 있어요. 저녁에는 아무것도 시키지 마세요.'],
      ]
    if (boarding()) return [['기숙 학원은 쉬는 날이 거의 없어요. 통화할 때 잠은 좀 자는지 물어봐 주세요.', '기숙 학원에서 종일 공부만 하니 지칠 만해요. 전화할 때 성적 얘기는 빼 주세요.']]
    if (allDay())
      add(
        true,
        ...(s.board.slice(5).includes('rest')
          ? ['종합반이 밤 열 시에 끝나니 지칠 만해요. 주말에 쉬는 날은 그대로 두세요.']
          : ['종합반이 밤 열 시에 끝나니 지칠 만해요. 주말 하루는 집에서 쉬게 해 주세요.', '평일에는 밤까지 학원에 있으니 쉴 수 있는 날이 주말뿐이에요. 하루는 비워 두세요.']),
      )
    add(f.push, `‘${f.push}’ 때문에 더 지쳤어요. 이번에는 그 일부터 챙겨 주세요.`, `‘${f.push}’${particle(f.push || '', '이/가')} 이어지는 동안에는 쉬어도 잘 안 풀려요. 그 일부터 챙겨 주세요.`)
    add(S >= tense && f.now < danger, `피곤한 것보다 스트레스(${S})가 더 걱정이에요. 좋아하는 걸 하는 저녁을 하루 더 넣어 주세요.`, `스트레스가 ${S}까지 올라가 있어요. 가족끼리 저녁 먹는 날이 하루는 있어야 해요.`)
    add(on(s, 'weak'), '한 번 쓰러진 뒤라 조금만 무리해도 금방 지쳐요. 당분간은 저녁을 비워 주세요.', '몸이 아직 다 안 돌아와서 남들보다 빨리 지쳐요. 저녁 하루는 더 쉬게 해 주세요.')
    if (!allDay()) {
      add(f.grew > 0 && f.d > 0, `학원 가는 날을 ${nightsWord[f.grew]} 늘렸더니 더 지쳤어요. 힘들어하면 하루는 도로 빼 주세요.`, `수업을 ${some(f.grew)} 늘린 뒤로 더 피곤해해요. ${f.grew > 1 ? '하나만 도로 빼도' : '도로 빼면'} 나아져요.`)
      add(L > 4 && !rest, `${f.who} 일주일에 ${times}인데 쉬는 날이 없어요. 하루만 비워도 덜 지쳐요.`, `쉬는 날도 없이 ${f.who} 일주일에 ${times}이니 지칠 만해요. 하루만 비워 주세요.`)
      add(L > comfort(s), `일주일에 ${count[comfort(s)]} 번까지는 버티는데 지금은 수업이 ${times}이에요. 하나만 줄여 주세요.`, `{아이}한테 일주일에 ${times}은 많아요. 수업을 하나만 줄여도 나아져요.`)
      add(L <= 4 && !rest, '일주일 내내 쉬는 저녁이 없으니 지칠 만해요. 하루만 비워 주세요.', '저녁마다 할 일이 있어서 쉴 틈이 없어요. 하루는 쉬게 해 주세요.')
    }
    add(f.exam && f.peak >= f.now + 3, `${f.exam} 때 ${f.peak}까지 올랐다가 조금 풀렸어요. 다음 시험 전에는 저녁 하루를 비워 주세요.`, `${f.exam} 때 가장 지쳤어요(${f.peak}). 시험이 끝났으니 며칠은 일찍 재우세요.`)
    if (dormKid()) {
      add(s.since?.turn === 84, '기숙사에 들어가서 잠자리가 바뀌니 더 지쳐요. 집에 오는 주말에는 늦게까지 자게 두세요.')
      add(true, '평일에는 밤까지 자습실에 있어요. 집에 오는 주말에는 아무것도 시키지 마세요.', '기숙사에서는 아침 일찍 다 같이 일어나요. 집에 온 날만이라도 늦게까지 자게 두세요.', '두 주를 버티다 집에 오니 지칠 만해요. 그 주말에는 약속을 잡지 마세요.')
    }
    if (jobKid() && s.turn > 116) add(true, '하루 종일 회사에 서 있다 오니 지칠 만해요. 저녁에는 아무것도 시키지 마세요.', '회사에 다니는 건 학교보다 훨씬 피곤해요. 주말에 하루는 늦게까지 자게 두세요.')
    add([48, 84].includes(s.since?.turn) && !dormKid(), `${s.since?.turn === 48 ? '중학교' : '고등학교'}에 들어가서 학교에 있는 시간이 길어졌어요. 저녁 하루는 쉬게 해 주세요.`)
    add(f.dS >= 6 && f.now >= 55, `지치니까 스트레스도 같이 ${f.dS} 올랐어요. 쉬는 저녁을 하루 더 넣어 주세요.`, `몸이 지치면 스트레스도 같이 쌓여요. 벌써 ${S}${particle(String(S), '이니/니')} 쉬는 날부터 만들어 주세요.`)
    add(f.far, '학원까지 오가는 길이 멀어서 더 지쳐요. 하나를 인강으로 바꾸면 나아져요.', '학원 오가는 데 시간을 많이 써요. 하나쯤은 집에서 듣는 걸로 바꿔 보세요.')
    add(s.commute > 24 && !allDay(), '학교가 멀어서 오가는 것만으로도 지쳐요. 저녁은 하루쯤 더 비워 주세요.', '학교 오가는 데 시간을 많이 써요. 일찍 오는 날은 바로 쉬게 해 주세요.')
    add(year(s) === 9 && !jobKid(), '고3이라 학교만 다녀도 지쳐요. 쉬는 저녁 하루는 꼭 남겨 두세요.', '고3은 가만히 있어도 피곤할 때예요. 주말에 하루는 늦게까지 자게 두세요.')
    add(f.d > 3, '하나하나는 별것 아닌데 조금씩 쌓였어요. 쉬는 저녁을 하루 더 넣으면 풀려요.', '크게 무리한 건 없는데도 지쳤어요. 이번에는 저녁 하루를 더 비워 보세요.')
    add(f.d < 4, jobKid() ? '더 힘들어지지는 않았어요. 여기서 더 늘리지는 마세요.' : '학교 다니면서 이 정도면 보통이에요. 여기서 더 늘리지는 마세요.', '버티기는 하는데 넉넉하지는 않아요. 저녁 하루는 비워 두면 좋아요.', '더 나빠지지는 않았어요. 풀어 주려면 쉬는 저녁이 하루 더 있어야 해요.')
    return why
  }
  function whyFine(f) {
    const { L, rest, S } = f,
      why = [],
      add = (yes, ...list) => yes && why.push(list),
      eased = f.d <= -4
    if (s.turn === 120) return [['이제 재수를 시작해요. 지금 쉬어 둔 게 도움이 될 거예요.']]
    if (!f.fun)
      return [
        [
          '지금은 몸보다 마음이 힘들 때예요. 더 시키지 말고 옆에 있어 주세요.',
          lonesome() ? '몸은 괜찮아 보여도 학교 가는 게 힘들 때예요. 학원은 더 늘리지 마세요.' : '겉으로는 괜찮아 보여도 속은 힘들 때예요. 학원은 더 늘리지 마세요.',
          eased ? '피곤한 건 덜한데 마음은 그렇지 않아요. 저녁에 같이 있어 주세요.' : '지금은 성적보다 아이 마음이 먼저예요. 저녁에 같이 있어 주세요.',
        ],
      ]
    if (eased && f.now >= danger - 2) return [['내려왔어도 아직 많이 지쳐 있어요. 이번에도 쉬는 저녁은 남겨 두세요.', '내려오기는 했는데 아직 높아요. 여기서 학원을 늘리면 금방 다시 올라요.', '조금 풀렸을 뿐이지 아직 지쳐 있어요. 세 달은 더 쉬엄쉬엄 가게 해 주세요.']]
    if (S >= tense)
      return [[`${f.now < 45 ? '몸은 괜찮은데' : '피곤함은 내려왔는데'} 스트레스가 ${S}${particle(String(S), '이에요/예요')}. 좋아하는 걸 하는 저녁을 하루 넣어 주세요.`, `피곤한 것보다 스트레스(${S})가 더 걱정이에요. 가족끼리 저녁 먹는 날을 하루 만들어 보세요.`, `덜 지쳤다고 마음까지 편한 건 아니에요. 스트레스가 ${S}까지 올라가 있어요.`, `스트레스가 ${S}${particle(String(S), '이라/라')} 별일 아닌 일에도 화를 낼 수 있어요. 노는 저녁을 하루 만들어 주세요.`, `잠은 자는데 마음이 못 쉬고 있어요. 스트레스(${S})가 내려갈 때까지는 더 시키지 마세요.`]]
    if (eased) {
      if (dormKid() && month(s) % 6 === 3)
        add(true, '방학에 집에서 푹 자고 잘 먹어서 많이 풀렸어요. 개학하고도 집에 오는 주말에는 쉬게 해 주세요.', '방학에는 집에서 지내서 많이 풀렸어요. 기숙사로 돌아가면 다시 오르니 주말은 비워 두세요.')
      else if (dormKid())
        add(true, '집에 오는 주말에 푹 자서 많이 풀렸어요. 그 주말에는 다른 걸 넣지 마세요.', '기숙사에서 지내는 데 익숙해져서 덜 지쳐요. 지금처럼만 하면 돼요.', '밤까지 자습실에 있어도 잘 버티고 있어요. 집에 오는 주말은 그대로 비워 두세요.')
      if (jobKid() && s.turn > 116) add(true, '회사 일이 손에 익어서 전보다 덜 지쳐요. 저녁에는 지금처럼 쉬게 해 주세요.')
      add(f.exam && f.peak >= f.now + 8, `${f.exam} 때 ${f.peak}까지 올랐는데 시험이 끝나고 많이 풀렸어요. 지금처럼만 하면 돼요.`)
      add(f.grew < 0, '학원을 줄인 게 도움이 됐어요. 당분간은 이대로 두세요.', `수업을 ${some(-f.grew)} 줄였더니 피곤이 풀렸어요. 성적이 걱정돼도 조금 더 두고 보세요.`)
      add([3, 9].includes(month(s)) && year(s) < 10 && !jobKid(), '방학에는 학교를 안 가니까 많이 풀렸어요. 개학하면 다시 오르니 저녁 하루는 비워 두세요.', '방학 동안 좀 쉬어서 나아졌어요. 개학하고 나서도 하루는 쉬게 해 주세요.')
      add(rest > 1, `쉬는 저녁이 ${nightsWord[rest]} 있어서 피곤이 풀렸어요. 지금처럼만 하면 돼요.`, `일주일에 ${nightsWord[rest]}을/를 쉬게 했더니 한결 나아졌어요. 이대로 가도 돼요.`)
      add(rest === 1, '저녁 하루를 비워 둔 게 도움이 됐어요. 그날은 계속 비워 두세요.', '일주일에 하루라도 쉬니까 피곤이 풀렸어요. 그날은 다른 걸 넣지 마세요.')
      add(f.family, '가족끼리 저녁 먹는 날에 좀 쉬었나 봐요. 그날은 그대로 두세요.', '가족끼리 저녁 먹는 날이 쉬는 날이 됐어요. 바빠도 그날은 지켜 주세요.')
      add(s.dir === 'easy' && f.now < 45, '쉬엄쉬엄 지내서 많이 풀렸어요. 이제 하나쯤 더 시켜도 버틸 수 있어요.')
      add(true, '무리하지 않으니까 피곤이 풀렸어요. 지금처럼만 하면 돼요.', '요즘은 아침에 덜 힘들어해요. 이대로 가도 돼요.')
      return why
    }
    add(f.d > 11 && f.now >= 30, '아직 높은 건 아닌데 오르는 폭이 커요. 여기서 더 늘리지는 마세요.', '갑자기 많이 올랐어요. 다음 세 달에도 이만큼 오르면 탈이 나요.', '한 번에 많이 지쳤어요. 저녁 하루는 꼭 쉬게 해 주세요.')
    add(f.d > 3 && f.d < 12 && f.now >= 30, '조금 오르기는 했는데 아직 괜찮아요. 여기서 더 늘리지만 마세요.', '아직 버틸 만해요. 다음에도 이만큼 오르면 그때는 저녁 하루를 비워 주세요.', '조금 지치긴 했어도 걱정할 정도는 아니에요. 쉬는 날만 잘 지켜 주세요.')
    add(f.d > 3 && f.now < 30, '오르기는 했는데 워낙 낮아서 걱정할 정도는 아니에요.', '학교만 다녀도 이만큼은 올라요. 지금처럼 지내면 돼요.', '아직 힘이 많이 남아 있어요. 지금은 피곤함 걱정은 안 해도 돼요.')
    add(f.d < 4 && L < comfort(s) && f.now <= 36, '아직 힘이 남아서 학원을 하루 더 넣어도 버틸 수 있어요.', '이 정도면 하나쯤 더 시켜도 괜찮아요. {아이}한테 먼저 물어보고 정하세요.', '지금은 여유가 있어요. {아이}이/가 배우고 싶어 하는 게 있으면 하나 넣어 줘도 돼요.')
    add(f.d < 4, '지금 시간표가 무리는 아니에요. 이대로 가도 돼요.', '이 정도면 잘 지내는 거예요. 한꺼번에 확 늘리지만 마세요.', rest ? '쉬는 저녁이 있어서 잘 버티고 있어요. 그날만 그대로 두면 돼요.' : '쉬는 저녁이 없는데도 잘 버티고 있어요. 그래도 하루쯤은 비워 주세요.')
    return why
  }
  // 기숙사에 사는 아이의 집과 회사에 뽑힌 고3의 집에서 하지 않을 말. 다 걸리면 있던 말을 그대로 쓴다.
  const oddWhy = () => (dormKid() ? /옆에 있어|저녁에 같이|가족끼리|아침에 덜|일찍 재우|일찍 오는/ : jobKid() ? /학원|학교|시험|성적|개학/ : null)
  function sane(why) {
    const fits = why.map((list) => list.filter((w) => !oddWhy()?.test(w))).filter((list) => list.length)
    return fits.length ? fits : why
  }
  // 숫자만 다른 말은 같은 말로 친다.
  const bare = (w) => w.replace(/\d+/g, '#')
  function tiredLine(row) {
    const f = tiredFacts(row),
      { d, now } = f,
      size = Math.abs(d),
      turn = Math.floor(s.turn / 3),
      turnOf = (list, n = turn) => list[n % list.length]
    if (passed())
      return d < 0
        ? turnOf(['수능이 끝나고 푹 쉬었어요. 겨울에는 실컷 자게 두세요.', '이제 새벽에 안 일어나도 되니까 피곤이 풀렸어요.'])
        : '수능이 끝났는데도 피곤이 남아 있어요. 며칠은 그냥 자게 두세요.'
    const head =
      d > 11
        ? turnOf([`${agoShort().replace(' 전', '')} 새 피곤함이 ${d} 올랐어요.`, `${agoShort()}보다 피곤함이 ${d}${particle(String(d), '이나/나')} 올랐어요.`])
        : d > 3
          ? turnOf([`${agoShort()}보다 피곤함이 ${d} 올랐어요.`, `${agoShort()}보다 조금 더 지쳤어요.`])
          : d > -4
            ? turnOf(now >= 60 ? ['여전히 많이 지쳐 있어요.', '피곤함이 좀처럼 안 내려가요.'] : now >= 45 ? [`${agoShort()}이랑 비슷해요.`, '피곤함은 거의 그대로예요.'] : [`${agoShort()}이랑 비슷해요.`, '별로 안 지쳤어요.'])
            : d > -12
              ? turnOf([`${agoShort()}보다 피곤함이 ${size} 내려갔어요.`, `${agoShort()}보다 조금 덜 피곤해해요.`])
              : turnOf([`${agoShort()}보다 피곤함이 ${size}${particle(String(size), '이나/나')} 내려갔어요.`, `${agoShort()}보다 훨씬 덜 피곤해해요.`])
    const fine = now < ill && (d <= -4 || now < 45) && !(now < 45 && d > 3 && lessonCount(s.board) > comfort(s)),
      why = sane(fine ? whyFine(f) : whyTired(f)),
      // 맨 끝 묶음은 까닭이 없을 때 쓰는 말이라 다른 까닭이 있으면 앞에 세우지 않는다.
      lead = why.slice(0, limit(why.length - 1, 1, 3)),
      // 급한 까닭 셋을 철마다 돌려 가며 앞에 놓고, 그 까닭의 다른 말과 나머지 까닭이 뒤를 잇는다.
      at = turn % lead.length,
      row1 = [...lead.slice(at), ...lead.slice(0, at), ...why.slice(3)].map((list) => list.map((_, i) => list[(i + Math.floor(turn / lead.length)) % list.length])),
      all = [0, 1, 2, 3, 4].flatMap((i) => row1.map((list) => list[i])).filter(Boolean),
      said = s.tiredSaid || [],
      // 다 한 말이면 가장 오래전에 한 말을 다시 꺼낸다.
      pick = all.find((w) => !said.includes(bare(w))) || [...all].sort((a, b) => said.indexOf(bare(a)) - said.indexOf(bare(b)))[0],
      tail = say(fixParticles(pick))
    v.tired = bare(pick)
    return head.length + tail.length < 47 ? head + ' ' + tail : tail
  }
  // 결산에 적는 글은 하나다. 아이가 걸었던 약속, 내 손으로 바꾼 저녁, 지난 세 달 이야기 차례로 고른다.
  function toldLine(r) {
    if (r.deed)
      return `<p class="sn-word sn-told" data-won="${r.deed.won ? 1 : ''}"><small>${
        r.deed.won ? '지킨 약속' : '못 지킨 약속'
      }</small>${r.deed.text}</p>`
    if (r.mine) return `<p class="sn-word sn-told" data-won="1"><small>내가 바꾼 저녁</small>${r.mine}</p>`
    return `<p class="sn-word">${reviewLine(r)}</p>`
  }
  // 고3 겨울처럼 방향을 정하지 않고 지나온 계절이 있으면 세 달이 아니라 그만큼 긴 이야기다.
  const pastTitle = () => {
    const gap = s.turn - (s.since?.turn ?? s.turn - 3)
    return gap > 3 && count[gap] ? `지난 ${count[gap]} 달` : '지난' + pastSeason()
  }
  // 과목과 통장은 막대 아래에 짧게 적는다.
  function sumLine(r) {
    const [sub, grown] = r.best,
      // 0.1점 오른 것을 1점이라고 부풀리지 않는다.
      grew = grown >= 0.7,
      five = Math.round(r.five),
      cash = Math.round(r.현금),
      tag = (d, unit = '') => `<b data-good="${d ? (d > 0 ? 'good' : 'bad') : ''}">${d ? (d > 0 ? '▲' : '▼') + sizeOf(d) + unit : '그대로'}</b>`
    const cells = [
      grew
        ? `${pic(sub === 5 ? '표현' : skills[sub], 22)}<span>${subjectName(sub)} ${tag(Math.round(grown), '점')}</span><small class="sn-roomy">가장 많이 올랐어요</small>`
        : `${pic('study', 22)}<span>과목마다 ${tag(0)}</span>`,
      !wasted(r) && `<span>다섯 과목 합쳐 ${tag(five, '점')}</span>${r.paid >= 60 && !passed() ? `<small>학원비 ${sizeOf(r.paid)}만 원</small>` : ''}`,
      `${pic('현금', 22)}<span>통장 ${tag(cash, '만')}</span><small>지금 ${s.현금 < 0 ? '−' : ''}${sizeOf(s.현금)}만 원</small>`,
    ]
    return `<ul class="sn-sums">${cells
      .filter(Boolean)
      .map((c) => `<li>${c}</li>`)
      .join('')}</ul>`
  }
  // 가고 싶은 고등학교에 지난 세 달 동안 얼마나 가까워졌나. 추첨으로 가는 일반고는 가까워질 것이 없어서 뺀다.
  function goalLine() {
    const a = !passed() && typeof aimOf === 'function' ? aimOf(s) : null
    if (!a || a.kind === 'local') return ''
    const told = a.won
      ? '합격 통지서가 냉장고에 붙어 있어요'
      : a.waiting
        ? '원서를 냈어요. 발표를 기다려요'
        : a.move
          ? aimMoved(a.move)
          : s.high.log.length > 1
            ? '세 달 전과 비슷해요'
            : ''
    return `<div class="sn-goal"${a.move ? ` data-way="${a.move > 0 ? 'up' : 'down'}"` : ''}>${aimWay(s, a, 28, 40)}<p><b>${a.school}</b> <i>${a.won ? '' : a.word}</i><small>${[told, a.won || a.waiting ? '' : a.lack].filter(Boolean).join('. ')}</small></p></div>`
  }
  // 짝이 맡아 준 집안일이나, 처음 만났을 때와 견준 한 가지(backthen.js). 숫자가 있으면 그때와 지금을 나란히 적는다.
  const back = () => (typeof backThen === 'undefined' || passed() ? null : backThen.row(s)),
    backText = (b) =>
      (b.from ? `<b class="sn-grew">${b.name} ${b.from} <u>→</u> ${b.to}</b> ` : '') + b.text + (b.fx?.length ? ` ${chips(movedList(b.fx))}` : '')
  // 지난 계절에만 있던 카드가 어떻게 끝났나(once.js 의 closeOnce)
  const endCard = () => (passed() || typeof onceEnd !== 'function' ? null : onceEnd(s)),
    endLabel = (e) => `지난${pastSeason()} ‘${e.name}’`
  const backLine = (b) => (b ? `<p class="sn-word sn-told" data-won="1"><small>${b.label}</small>${backText(b)}</p>` : '')
  function reportHtml(r) {
    const fit = r.fit && `<span><small>새로 알았다</small><b>${r.fit.text}</b></span>`,
      why = whyNow(),
      points = tracePoints(),
      notes = troubles().map(spellHtml).join('') || spellHtml(v.o.spell)
    return `<div class="sn-past">
      <h1>${pastTitle()}, 우리 집</h1>
      ${why ? `<p class="sn-why">${why}</p>` : ''}
      <div class="sn-now"><div class="sn-weary">
        <p class="sn-key" aria-hidden="true"><span>${agoShort()} → 지금</span></p>
        <ul class="sn-bars">${['피로', '스트레스'].map(gaugeRow).join('')}</ul>
        ${tiredGraph(points)}
        <p class="sn-tip1">${tiredLine(points)}</p>
      </div>
      <div class="sn-others"><ul class="sn-bars">${topThree()
        .map((key, i) => gaugeRow(key, i + 2))
        .join('')}</ul>
      ${sumLine(r)}</div></div>
      ${goalLine()}
      ${notes ? `<div class="sn-notes">${notes}</div>` : ''}
      ${worthLine(r)}
      ${endCard() ? `<p class="sn-word sn-told sn-only"><small>${endLabel(endCard())}</small>${endCard().text}</p>` : ''}
      ${backLine(back())}
      ${back() && !r.deed ? '' : toldLine(r)}
      ${fit ? `<p class="sn-fit">${pic('ask', 26)}${fit}</p>` : ''}
    </div>`
  }
  // 새로 시작한 힘든 철이나 방금 지나간 철을 쪽지로 붙인다.
  const since = (note) => ({ affair: `${note.weeks}주째 이어지는 일, `, scar: '아직 남은 일, ' })[note.kind] || '요즘 '
  // 이번 계절에 빠진 카드를 고르라고 하지 않는다. 다른 길이 같이 적혀 있을 때만 뺀다.
  function withoutGone(text) {
    if (!text) return text
    return onceCards().reduce((line, { instead: { name } }) => line
      .replace(new RegExp(`‘${name}’(이나|나) (?=‘)`), '')
      .replace(new RegExp(`‘([^’]+)’(이나|나) ‘${name}’(을|를)`), (_, other) => `‘${other}’${particle(other, '을/를')}`), text)
  }
  // 내리막은 지금 몇이고 얼마나 올라와야 끝나는지까지 적는다. 이미 멈췄으면 멈췄다고 한다.
  function aidOf(note) {
    const slide = note.kind === 'slide' && slideNote(s, note.id)
    if (!slide) return withoutGone(note.aid)
    // 숫자만 적으면 무엇이 그 숫자인지 모른다.
    const what = { couple: '부부 사이가', bond: say('{아이}과/와 사이가'), will: say('{아이} 의욕이') }[note.id]
    if (slide.state === 'held') return `${what} ${slide.now}에서 멈췄어요. ${slide.left.replace(/올려요$/, '올리면 그 뒤로는 저절로 안 내려가요.')}`
    if (slide.state === 'floor' || troubles().length > 1) return `${note.tip}. ${what} 지금 ${slide.now}${slide.state === 'floor' ? '로 바닥이고' : '이고'}, ${slide.left.replace(/올려요$/, '올리면 돼요')}.`
    return `${what} 지금 ${slide.now}${particle(String(slide.now), '이에요/예요')}. ${note.aid}`
  }
  function spellHtml(note) {
    if (!note || passed()) return ''
    const body =
      note.state === 'on'
        ? `<b>${since(note)}${note.name}</b><span>${aidOf(note)}</span>`
        : note.state === 'eased'
          ? `<b>${note.name}, 같이 넘겼다</b>${chips(movedList(note.moved))}`
          : `<b>${note.name}, 모르는 사이에 지나갔다</b>`
    return `<div class="sn-spell" data-state="${note.state}" data-kind="${note.kind || 'spell'}">${body}</div>`
  }
  // 결산은 저절로 넘어가지 않는다. 단추를 눌러야 방향을 정하는 화면으로 간다.
  function reportActs() {
    const only = onceCard() ? `<em class="sn-tab">이번 ${nowSeason()}에만 나오는 카드 ${onceWord()}</em>` : ''
    const go = knob('sn-main sn-ok', 'next', '', `<span>이번 ${nowSeason()} 정하러 가기</span><small>아이 방향과 내가 할 일을 골라요</small>`)
    return `<div class="sn-acts" data-n="${repeats() ? 2 : 1}">${sameKnob()}${go}${only}</div>`
  }

  // 냉장고에 붙어 있는 우리 집 약속. 떨어질 날이 가까운 것부터 적는다.
  function vowLine() {
    const vows = typeof rulesOf === 'function' && !passed() ? rulesOf(s).sort((a, b) => a.left - b.left) : []
    if (!vows.length) return ''
    const one = ({ say, left }) => `${say} <i>(${count[left] ? count[left] + ' 달' : '1년 넘게'} 남음)</i>`
    const rest = vows.length > 2 ? ` 말고도 ${vows.length - 2}개 더` : ''
    return `<p class="sn-vow"><b>지키는 약속</b> ${vows.slice(0, 2).map(one).join(', ')}${rest}</p>`
  }

  // 이 카드로 살면 세 달 가운데 몇 달이 적자인가. 별 붙인 통장 부탁이 있을 때만 센다. 한정 카드의 값은 고른 날 바로 나간다.
  function starLeak(role, dir, once, board) {
    if (passed() || !globalThis.asks?.leak || !board) return 0
    return globalThis.asks.leak(s, { role, dir, board, ...(once ? onceWith(s, once) : {}) }, once ? onceOf(once).price || 0 : 0)
  }
  // 어느 카드든 적자면 카드에는 안 적는다. 줄(purseLine)이 한 번 말한다.
  function starMark(kind, c) {
    const [lost, price] = starCost(kind, c)
    return [lost && cardsOf(kind).every((o) => starCost(kind, o)[0]) ? 0 : lost, price]
  }
  function starCost(kind, c) {
    if (c.only) return [starLeak(v.role || s.role, c.base, c.only.key, boardOf(c.base, c.only.key)), onceCost(c.only)]
    return [kind === 'role' ? starLeak(c.key, v.dir || s.dir, v.once, v.board || s.board) : starLeak(v.role || s.role, c.key, '', boardOf(c.key)), 0]
  }
  // 통장 부탁은 급하지 않은 달에도 고르기 전에 말한다. 놓칠 달이 없으면 아무 말도 안 한다.
  function purseLine(now, kind = 'dir') {
    if (!['even', 'black'].includes(now.row.key)) return ''
    const lost = Object.fromEntries(cardsOf(kind).map((c) => [c.key, starCost(kind, c)[0]]))
    if (!Object.values(lost).some(Boolean)) return ''
    return askTalk.purse(s, now.row, now, kind, lost, kind === 'dir' ? 0 : starLeak('work', 'save', '', boardOf('save')))
  }

  // 별 붙인 부탁이 어디까지 왔나. 휴대폰에서는 그 부탁에 도움이 되는 걸음에서만 보인다(asks.js).
  function starLine(kind) {
    const now = !passed() && typeof asks !== 'undefined' ? globalThis.asks.now(s) : null
    if (!now) return ''
    const purse = purseLine(now, kind)
    if (purse) return `<p class="sn-vow sn-star" data-hot="${+now.hot}">${purse}</p>`
    const help = globalThis.asks.kinds[now.row.key],
      mine = help.help?.role && !help.fits ? 'role' : 'dir'
    const text = kind && kind !== mine ? '' : globalThis.asks.strip(s)
    // 휴대폰에서 급하지 않은 해에는 카드 밑 점 옆에 짧게만 적는다. 아이 말이 밀려나지 않게 한다.
    if (kind && !now.hot) return ''
    return text ? `<p class="sn-vow sn-star" data-hot="${+now.hot}">${text}</p>` : ''
  }

  const starDot = () => {
    const now = !passed() && typeof asks !== 'undefined' ? globalThis.asks.now(s) : null
    return now?.brief && !now.hot ? `<span class="sm-stardot">올해 부탁 ${now.brief}</span>` : ''
  }

  // ── 화면 ────────────────────────────────────────────
  function boardHtml() {
    return `<div class="sn" data-step="${v.step}" data-fresh="${locks('week') ? 'week' : ''}">
      ${v.hello ? '<p class="sn-hello">세 달에 한 번, 이렇게 방향만 정해요. 그다음은 날짜가 흐르면서 일이 생겨요.</p>' : ''}
      ${rows.map(rowFrame).join('')}
      <div class="sn-tray" hidden></div>
      ${weekFrame()}
      ${starLine()}${vowLine()}
      <div class="sn-acts"></div><p class="sn-keephint"></p>
    </div>`
  }
  function bubble(who, name, text) {
    const from = who === 'partner' && away() ? 'mail' : who
    const words = `<small>${name}</small><p>${text}</p>`
    $('stamp').innerHTML = `<div class="sn-bubble" data-who="${from}">${words}</div>`
  }
  function openBoard() {
    Object.assign(v, { step: 'child', look: 'dir', open: v.first && !v.dir ? 'dir' : '', facts: {}, factsOf: {}, touched: {} })
    write(boardHtml())
    $('under').innerHTML = laterFrame() + '<div class="sn-acts"></div>'
    v.shown = null
    act(nowFace())
    speak()
    rows.forEach((kind) => drawHand(kind))
    refresh()
    holdOn(450)
    sfx('chat')
  }
  function seasonView(item) {
    // 고르고 나서 화면을 나갔다 왔으면 다시 묻지 않고 대답부터 이어서 보여 준다. 옛 저장에는 적어 둔 대답이 없다.
    if (item.settled) return item.told ? reopen(item) : done()
    const o = openSeason(s),
      first = !s.since,
      hello = first && !knows()
    if (hello && s.turn === START) s.flags.steps ||= []
    v = {
      ...{ item, o, first, hello, step: 'child', day: -1, keep: false, mood: '', once: '' },
      dir: first ? '' : o.now.dir,
      role: first ? '' : o.now.role,
      board: null,
      root: $('paper'),
      place: placeNow(),
      later: () => $('under').querySelector('.sn-later'),
    }
    // 2회차 집의 첫 계절. 아이가 바라는 카드를 붙여 놓고 한 화면에서 묻는다. 그대로 가도 되고 바꿔도 된다.
    if (first && brisk() && o.dirs.some((d) => d.key === o.wish.dir)) Object.assign(v, { dir: o.wish.dir, role: 'near', quick: true })
    if (v.dir) v.board = [...plannedBoard()]
    v.last = repeats() ? ahead() : null
    if (openFork()) return
    if (phone()) return openWalk(pickUp() || (o.report && !item.read ? 'past' : v.quick ? 'sure' : 'dir'))
    pickUp()
    openWide(o.report && !item.read)
  }
  function reopen(item) {
    v = { item, o: openSeason(s), dir: s.dir, role: s.role, board: [...s.board], day: -1, once: item.told.only, root: $('paper'), place: placeNow() }
    show(stand(both(item.told.heard ? 'cheer' : 'sulky')), v.o.label, '', '', { view: 'season' })
    tune(seasonTune(s))
    drawTold(item.told, phone())
  }
  const placeNow = () => (boarding() ? 'bootcamp' : rooms[seasonOf(s)][year(s) % rooms[seasonOf(s)].length])
  // 넓은 화면. 결산 한 장과, 두 줄 카드와 일주일이 함께 있는 화면이다.
  function openWide(report) {
    const { o } = v
    delete $('book').dataset.sm
    show(
      stand({ place: v.place, who: report ? 'family' : 'child', face: report ? familyFace(o.report) : nowFace() }),
      o.label,
      `<p>${o.open}</p>`,
      '',
      { view: 'season' },
    )
    tune(seasonTune(s))
    if (!report) return openBoard()
    v.step = 'report'
    holdOn(450)
    $('book').dataset.sn = 'report'
    // 단추는 두 벌이다. 넓은 화면은 종이 안, 휴대폰은 아래에 붙은 판의 것만 보인다.
    write('<div class="sn" data-step="report">' + reportHtml(o.report) + reportActs() + '</div>')
    $('under').innerHTML = reportActs()
    if (!passed()) bubble('child', say('{아이}'), '“' + wantLine() + '”')
    sfx('page')
  }
  function leaveReport() {
    // 흐르는 화면에서 연달아 누르던 손이 결산까지 넘기지 않게 한다.
    if (performance.now() < v.hold) return
    v.item.read = true
    v.at ? walkTo(fresh() ? 'new' : 'dir') : fresh() ? openNew() : openBoard()
  }
  // 새로 열리는 카드 한 장. 엎어 둔 채로 내밀고, 누르면 뒤집힌다.
  const freshBody = (x) => {
    v.still = true
    const show = {
        week: () => `<span class="sn-newweek">${v.board.map((k, d) => tile(k, d, false)).join('')}</span>`,
        more: () => `<span class="sn-newrows">${['신뢰', '부부', '체력'].map((key) => `<span data-good="good" style="--a:${limit(s[key] - 9)}%;--b:${limit(s[key])}%"><i>${say(gauges[key][0])}</i>${gaugeFrame(key)}</span>`).join('')}</span>`,
        keep: () => `<span class="sn-newyear">${seasons.map((name) => `<i>${name}</i>`).join('')}</span>`,
      }[x.key](),
      body = `<div class="sn-new" data-turned="">
      <p class="sn-newask">이번 ${nowSeason()}부터 내가 할 수 있는 게 하나 늘었어요.</p>
      <div class="sn-newcard"><div class="sn-newback" aria-hidden="true"><b>?</b></div>
        <div class="sn-newfront"><em>새로 열렸어요</em>${show}<b>${x.name}</b><p>${say(x.line)}</p></div></div></div>`
    v.still = false
    return body
  }
  const newActs = () => `<div class="sn-acts" data-n="1">${knob('sn-main', 'main', '', '카드 뒤집기')}</div>`
  function openNew() {
    v.fresh = fresh()
    v.step = 'sure'
    write(`<div class="sn" data-step="sure">${freshBody(v.fresh)}${newActs()}</div>`)
    $('under').innerHTML = newActs()
    $('stamp').innerHTML = ''
    holdOn(350)
    sfx('page')
  }
  function newPage() {
    v.fresh = fresh()
    if (!v.fresh) return pages[(v.at = 'dir')]()
    return { scene: { place: v.place, who: 'child', face: nowFace() }, head: headRow('새 카드 한 장', true), body: freshBody(v.fresh), foot: newActs() }
  }
  function turnNew() {
    if (performance.now() < v.hold) return
    const card = v.root.querySelector('.sn-new')
    if (card.dataset.turned) {
      v.fresh = null
      return v.at ? walkTo('dir') : openBoard()
    }
    card.dataset.turned = 1
    s.flags.steps.push(v.fresh.key)
    save()
    glad('good')
    document.querySelectorAll('.sn-acts .sn-main').forEach((b) => (b.textContent = '좋아, 써 보기'))
    holdOn(500)
  }

  // ── 이번 계절의 고민 ────────────────────────────────
  // 두 번째 계절부터는 고민 하나가 첫 화면이다(story/seasonasks.js). 하나를 고르면 시간표와 내 일이 저절로 짜이고,
  // 얻는 것과 포기하는 것을 읽고 바로 시작한다. 지난 세 달의 결과는 그 위에 한 줄로 있고 누르면 다 펼쳐진다.
  // 지금 걸음은 v.fk 에 적는다: ask 고민, gist 고른 뒤. ‘직접 고치기’를 누르면 v.fk 를 비우고 예전 화면으로 간다.
  // 끝까지 맡긴 자동 플레이, 재수, 수능이 끝난 겨울에는 예전 화면을 그대로 쓴다.
  const letsFork = () => typeof forks !== 'undefined' && repeats() && !passed() && (!autoOn() || auto.mode === 'mine')
  function openFork() {
    if (!letsFork() || v.item.byHand) return false
    v.fork = forks.now(s, onceCards())
    if (!v.fork) return false
    v.fk = 'ask'
    show(stand({ place: v.place, who: 'child', face: nowFace() }), v.o.label, `<p>${v.o.open}</p>`, '', { view: 'season' })
    tune(seasonTune(s))
    drawFork()
    const mine = v
    document.fonts?.ready.then(() => v === mine && v.fk && fitFork())
    sfx('chat')
    return true
  }
  // 그 보기대로 짠 세 달. 추천 시간표에서 시작해 보기에 적힌 저녁을 넣는다.
  const forkBoard = (p) => (p.only ? boardOf(p.dir, p.only.key) : withNight(usable(vows.board(s, forks.plan(s, dressed(withNight(tip(p.dir))), p)))))
  function chooseFork(at) {
    if (performance.now() < v.hold) return
    const p = v.fork.picks[at]
    if (!p) return
    Object.assign(v, { fk: 'gist', chosen: p, dir: p.dir, role: p.role, once: p.only?.key || '', keep: false, board: forkBoard(p), step: 'sure', look: 'role', told: {} })
    sfx('pick')
    drawFork()
  }
  const forkMoves = () =>
    chips(movedList(v.chosen.only ? onceMoves(s, v.chosen.only) : joinedMoves(forks.moves(s, v.chosen), applyEffects({ ...s, interests: [...s.interests], flags: { ...s.flags } }, heart().fx))))
  // 아이의 대답. 정할 때 엔진이 고를 말을 미리 읽는다.
  function forkSaid() {
    const h = heart(),
      z = { ...s, dir: v.dir }
    if (h.twice) return forks.hurt(s)
    if (v.chosen.only) return tell(s, v.chosen.only.child)
    if (hushed()) return hushSaid(h.heard)
    return tell(s, talkRow(z, h.heard ? 'yes' : 'no', (r) => r.dir === v.dir)?.t || (h.heard ? '“진짜? 약속했다.”' : '“알았어. 그렇게 해 볼게.”'))
  }
  // 지난 세 달을 한 줄로. 제일 크게 바뀐 것 둘이다.
  function pastStrip() {
    const cell = (r) => {
      if (r.gift) return `<b>${r.gift.name} ${r.now}단계</b>`
      const d = r.now - r.was,
        good = r.good ? (d > 0 ? 'good' : d < 0 ? 'bad' : '') : goodOf(r.key, d)
      return `<span>${r.name.replace(say('{이름} '), '')} <b>${r.cash ? wonText(r.now) + '만 원' : r.now}</b>${d ? ` <em data-good="${good}">${d > 0 ? '▲' : '▼'}${sizeOf(d)}</em>` : ''}</span>`
    }
    return knob('sf-past', 'more', '', `<small>${pastTitle()}</small><span class="sf-two">${bigMoves().map(cell).join('')}</span><i>자세히 ▶</i>`)
  }
  function askPage() {
    const { fork } = v,
      [kind, label, text] = pastNote(v.o.report),
      note = text !== reviewLine(v.o.report) && `<p class="sm-note" data-kind="${kind}" data-drop="${kind === 'alert' ? 1 : 2}">${label ? `<small>${label}</small>` : ''}<span>${text}</span></p>`
    return {
      sm: 'fork',
      step: 'fork',
      scene: { place: v.place, who: 'child', face: nowFace() },
      said: askedBy('dir'),
      body: `<p class="sm-ask sf-quote" data-who="child">${face('child', nowFace(), 40)}<q>${askedBy('dir')}</q></p>${pastStrip()}${note || ''}
        <div class="sf-ask"><h1>${say('{이름}')}${particle(s.name, '이')}의 ${grades[year(s)]} ${nowSeason()}</h1><p>${fork.ask}</p></div>
        <div class="sf-picks" role="group" aria-label="이번 계절에 할 것">${fork.picks
          .map((p, i) => knob('sf-pick', 'fork', i, `<b>${p.name}</b>${p.only ? `<em class="sf-tab">이번 ${nowSeason()}에만</em>` : p.dir === v.o.wish.dir ? `<em class="sf-tab" data-wish="1">${say('{이름}이/가 바라던 쪽')}</em>` : ''}<span class="sf-get"><i role="img" aria-label="얻는 것">▲</i>${named(p.good)}</span><span class="sf-lose"><i role="img" aria-label="포기하는 것">▼</i>${named(p.bad)}</span>`))
          .join('')}</div>`,
      acts: `${sameKnob()}${knob('sn-side', 'hand', '', '<span>시간표 직접 고치기</span><small>방향, 저녁, 내 일을 하나씩</small>')}`,
      n: 2,
      rest: typeof visit === 'undefined' ? '' : knob('sm-rest', 'rest', '', '오늘은 여기까지'),
    }
  }
  function gistPage() {
    const p = v.chosen,
      f = (v.f = ahead())
    v.still = true
    const week = v.board.map((k, d) => tile(k, d, false)).join('')
    v.still = false
    return {
      sm: 'gist',
      step: 'sure',
      scene: { place: v.place, who: 'child', face: childFace(f) },
      said: forkSaid(),
      body: `<p class="sm-ask sf-quote" data-who="child">${face('child', childFace(f), 40)}<q>${forkSaid()}</q></p><div class="sf-gist"><h1>${p.name}</h1>${p.line ? `<p class="sf-line" data-drop="2">${p.line}</p>` : ''}
          <p class="sf-row" data-kind="get"><small>얻는 것</small><span>${named(p.good)}</span></p>
          <p class="sf-row" data-kind="lose"><small>포기하는 것</small><span>${named(p.bad)}</span></p>
          <p class="sf-row"><small>그동안 나는</small><span>${words(pickedOf('role')).name}</span></p>
          <div class="sf-moves"><small>정하면 바로</small>${forkMoves()}${p.only && onceCost(p.only) ? `<span class="sn-price">${costOf(p.only)}</span>` : ''}</div></div>
        <div class="sm-box sf-week"><p class="sm-key">매주 이렇게 보내요</p><div class="sm-days">${week}</div></div>
        ${warnRows(f, true)}`,
      acts: `${knob('sn-side', 'unfork', '', '다시 고르기')}${knob('sn-main', 'main', '', sureWords())}`,
      n: 2,
      rest: knob('sm-rest', 'hand', '', '시간표 직접 고치기'),
    }
  }
  function drawFork() {
    const p = v.fk === 'gist' ? gistPage() : askPage(),
      small = phone(),
      foot = `<div class="sn-acts sf-acts" data-n="${p.n}">${p.acts}</div>${p.rest}`
    v.step = p.step
    v.at = ''
    v.day = -1
    v.root = $('paper')
    v.mood = ''
    if (small) (($('book').dataset.sm = p.sm), delete $('book').dataset.sn)
    else (($('book').dataset.sn = p.sm), delete $('book').dataset.sm)
    delete $('book').dataset.nopic
    write(`<div class="sm sf" data-step="${p.step}" data-page="${p.sm}">${p.body}</div>`)
    // 넓은 화면에서도 단추는 그림 아래에 있다. 보기 셋과 고른 뒤의 요약이 한눈에 다 들어와야 한다.
    $('under').innerHTML = foot
    $('caption').innerHTML = small ? '' : `<p>${v.o.open}</p>`
    $('stamp').innerHTML = `<div class="sn-bubble sm-said" data-who="child"><small>${say('{아이}')}</small><p>${p.said}</p></div>`
    setScene(s, stand(p.scene))
    fitFork()
    // 글꼴이 조금 늦게 오면 줄 수가 달라진다. 잠깐 뒤에 한 번 더 잰다.
    const mine = v,
      at = v.fk
    setTimeout(() => v === mine && v.fk === at && view === 'season' && !$('pop').open && fitFork(), 260)
    window.scrollTo(0, 0)
    holdOn(350)
  }
  // 보기가 셋이거나 휴대폰이 작으면 그림을 접고 아이 얼굴과 말만 한 줄로 놓는다. 보기가 단추에 가리면 안 된다.
  function fitFork() {
    if (!phone()) {
      const note = v.root.querySelector('.sf > .sm-note')
      if (note) note.hidden = $('paper').getBoundingClientRect().bottom + scrollY > innerHeight + 1
      return
    }
    const frame = $('left').querySelector('.frame')
    delete $('book').dataset.nopic
    fitPage()
    if ($('book').offsetHeight > innerHeight + 1 || frame.offsetHeight < 130) {
      $('book').dataset.nopic = 1
      fitPage()
    }
  }
  // 고민을 두고 예전처럼 카드와 시간표를 하나씩 고친다. 고른 보기가 있으면 그대로 들고 간다.
  function byHand() {
    if (performance.now() < v.hold) return
    if (v.fk === 'ask') Object.assign(v, { dir: v.o.now.dir, role: v.o.now.role, once: '', board: boardOf(v.o.now.dir) })
    Object.assign(v, { fk: '', chosen: null, told: {} })
    v.item.byHand = true
    v.item.read = true
    v.near = { dir: cardKey('dir'), role: v.role }
    sfx('page')
    if (phone()) return walkTo(fresh() ? 'new' : 'sure')
    $('stamp').innerHTML = ''
    fresh() ? openNew() : openBoard()
  }
  function unfork() {
    if (performance.now() < v.hold) return
    Object.assign(v, { fk: 'ask', chosen: null, once: '', dir: v.o.now.dir, role: v.o.now.role, told: {} })
    v.board = [...plannedBoard()]
    sfx('page')
    drawFork()
  }

  // ── 휴대폰: 한 화면에 하나씩 ────────────────────────
  // 넓은 화면을 접어 넣으면 카드 아홉 장과 숫자 스무 개가 한꺼번에 놓인다. 휴대폰에서는 네 걸음으로 나눈다.
  // past 지난 세 달, dir 아이는 어떻게, role 나는 무엇을, sure 확인. 지금 걸음은 v.at 과 #book 의 data-sm 에 적는다.
  // 고른 것은 줄에 선 일(item.pick)에 적어 둔다. 껐다 켜도 그 걸음부터 이어진다. 옛 저장에는 이 칸이 없다.
  const walkSteps = { past: 'report', new: 'sure', dir: 'child', role: 'me', sure: 'sure' }
  const early = () => s.turn < START + 6
  function keepPick() {
    const { at, dir, once, role, board, keep, hobby } = v
    v.item.pick = { at, dir, once, role, board: board && [...board], keep, hobby }
    save()
  }
  function pickUp() {
    const p = v.item.pick
    if (!p) return ''
    const once = p.once && onceCard(p.once) ? p.once : '',
      sound = (!p.once || once) && (!p.dir || childDirs[p.dir]) && (!p.role || meRoles[p.role])
    if (!sound) return ''
    Object.assign(v, { dir: p.dir, once, role: p.role, keep: !!p.keep, hobby: p.hobby || 0 })
    if (p.dir) v.board = p.board?.length === 7 ? withNight(usable(p.board)) : [...plannedBoard()]
    if (p.at === 'past') return v.o.report ? 'past' : 'dir'
    if (p.at === 'new') return fresh() ? 'new' : 'dir'
    return p.at === 'sure' && !v.role ? 'role' : p.at !== 'dir' && !v.dir ? 'dir' : walkSteps[p.at] ? p.at : ''
  }
  function openWalk(at) {
    const { o } = v
    v.near ||= {}
    // 첫 그림을 맞게 깔아야 열자마자 그림이 한 번 더 바뀌지 않는다.
    const first = at === 'past' ? pastScene() : { place: v.place, who: 'child', face: nowFace() }
    show(stand(first), o.label, '', '', { view: 'season' })
    tune(seasonTune(s))
    walkTo(at)
    // 글꼴이 늦게 오면 줄 수가 달라진다. 다 온 뒤에 한 번 더 잰다.
    const mine = v
    document.fonts?.ready.then(() => v === mine && v.at && fitPage())
    sfx(at === 'past' ? 'page' : 'chat')
  }
  const pages = { past: pastPage, new: newPage, dir: () => lanePage('dir'), role: () => lanePage('role'), sure: surePage }
  function walkTo(at, back) {
    v.at = at
    v.step = walkSteps[at]
    v.day = -1
    v.look = 'role'
    keepPick()
    drawPage(back ? 'back' : 'on')
    window.scrollTo(0, 0)
    holdOn(350)
  }
  function drawPage(way = '') {
    const { at } = v,
      { body, foot, scene, over = '', head = '' } = pages[at]()
    $('book').dataset.sm = at
    delete $('book').dataset.sn
    write(`<div class="sm" data-step="${v.step}" data-way="${way}">${body}</div>`)
    $('under').innerHTML = foot
    $('stamp').innerHTML = over
    $('caption').innerHTML = head
    v.root = $('paper')
    v.mood = ''
    if (scene) setScene(s, stand(scene))
    if (at === 'dir' || at === 'role') startLane(at)
    fitPage()
  }
  // 키가 작은 휴대폰에서는 덜 급한 줄(data-drop 이 큰 것)부터 접는다. 접은 것은 모두 ‘자세히’에 있다.
  // more 는 카드를 바꿔 펼쳤을 때다. 접었던 줄을 다시 펴면 누를 때마다 카드가 위아래로 튀므로 더 접기만 한다.
  function fitPage(more = false) {
    const book = $('book'),
      lane = !!laneOf(),
      low = innerHeight < 620,
      page = v.root.firstElementChild,
      // 카드를 고르는 걸음이 빡빡하면(tight) 펼친 카드의 그림이 글 옆에 놓여 키를 차지하지 않는다.
      pics = lane ? [...v.root.querySelectorAll('.sm-card[aria-pressed="true"] .sn-pic')] : [$('left').querySelector('.frame')],
      // 확인 걸음에는 고른 카드 두 장과 취미를 고르는 줄이 더 있어서 그림이 조금 낮다.
      least = $('book').dataset.nopic ? 0 : v.fk ? 88 : lane ? 72 : v.at === 'sure' ? (low ? 64 : 120) : low ? 120 : 160,
      extras = [...v.root.querySelectorAll('[data-drop]')],
      over = () => book.offsetHeight + (lane && page.dataset.tight ? 0 : least - Math.min(...pics.map((n) => n.offsetHeight))) > innerHeight + 1
    const last = v.root.querySelector('[data-last]')
    if (!more) {
      page.dataset.tight = lane && low ? 1 : ''
      extras.forEach((n) => (n.hidden = false))
    }
    if (last) last.hidden = false
    // 카드마다 적힌 같은 줄은 함께 접는다.
    for (const drop of [3, 2, 1]) if (over()) extras.forEach((n) => (n.hidden = n.hidden || +n.dataset.drop === drop))
    if (over()) v.root.firstElementChild.dataset.tight = 1
    // 작은 휴대폰에 자동 플레이 띠까지 떠 있으면 급한 한 줄도 안 들어간다. 단추 밑에 깔려 못 읽느니 접고 ‘자세히’에 표를 붙인다.
    if (last && over()) last.hidden = true
    v.root.querySelector('.sm-more:not(.sm-edit)')?.classList.toggle('sm-alert', !!last?.hidden)
    // 이번 계절에만 나온 카드를 알리는 줄까지 접었으면 아래 단추가 대신 알린다.
    $('under').classList.toggle('sm-tight', extras.some((n) => n.hidden && n.dataset.drop === '1'))
  }
  // step 은 두 걸음 가운데 몇째인가. 확인 걸음의 뒤로는 아직 고칠 수 있다는 말로 적는다.
  const headRow = (title, back, step = '') =>
    `<div class="sm-head">${back ? knob('sm-back', 'prev', '', `<i aria-hidden="true">◀</i>${back === true ? '뒤로' : back}`) : ''}<h1>${step ? `<i class="sm-step" aria-label="둘 가운데 ${step === 1 ? '첫째' : '둘째'}">${step}/2</i>` : ''}${title}</h1></div>`
  const moreKnob = () => knob('sm-more', 'more', '', '<span>자세히</span><i aria-hidden="true">▶</i>')

  // 1. 지난 세 달. 가장 크게 바뀐 것 둘만 크게 적고 나머지는 ‘자세히’에 둔다.
  // 점수는 몇 점만 올라도 큰일이고 통장은 몇십만 원이 예사라서 저마다 다른 자로 잰다.
  function bigMoves() {
    const rows = Object.keys(gauges)
      .filter((key) => Number.isFinite(s.since[key]))
      .map((key) => ({ key, name: say(gauges[key][0]), img: gauges[key][1], was: Math.round(s.since[key]), now: Math.round(s[key]), size: 1 }))
    if (!passed() && !jobKid())
      skills.forEach((key, i) => rows.push({ key, name: say('{이름} ') + subjectName(i), img: i === 5 ? '표현' : key, was: Math.round(s.since[key]), now: Math.round(s[key]), size: 2.4, good: 1 }))
    rows.push({ key: '현금', name: '통장', img: '현금', was: Math.round(s.since.현금), now: Math.round(s.현금), size: 0.05, good: 1, cash: true })
    const worry = (r) => (r.key === '피로' && s.피로 >= danger ? 900 : r.key === '현금' && s.현금 < 0 && r.now < r.was ? 40 : 0)
    const all = rows.map((r) => ({ ...r, big: Math.min(60, Math.abs(r.now - r.was) * r.size) + worry(r) })).sort((a, b) => b.big - a.big)
    if (passed()) return all.slice(0, 2)
    // 첫 칸은 늘 아이다. 세 달 동안 제일 많이 자란 것을 놓고, 피곤함이 위험할 때만 그것이 먼저다.
    const kids = all.filter((r) => ['피로', '스트레스', '열정', '친구', ...skills].includes(r.key)),
      better = (r) => (r.good ? r.now > r.was : goodOf(r.key, r.now - r.was) === 'good'),
      first = kids.find((r) => r.big >= 900) || grownGift() || kids.find(better) || kids[0]
    return [first, ...all.filter((r) => r !== first)].slice(0, 2)
  }
  // 세 달 사이에 단계가 오른 힘
  function grownGift() {
    if (typeof gifts === 'undefined') return null
    const old = { ...s, history: s.history.filter((h) => h.turn < s.since.turn) },
      r = gifts.rows(s).find((r) => r.lv > gifts.level(old, r.key))
    return r && { gift: r, was: gifts.level(old, r.key), now: r.lv }
  }
  const giftTile = ({ gift: r, was, now }) => `<li class="sm-tile sm-grew" data-good="good">
      <span class="sm-who">${pic(slotIcon('hobby:' + r.hobby), 20)}<b>${say('{이름}')} ${r.name}</b></span>
      <span class="sn-say">${was}단계에서 ${now}단계</span>
      <span class="sm-num" aria-hidden="true"><b>${now}</b><small>단계</small>${giftDay.pips(now)}</span>
      <span class="sm-went" aria-hidden="true"><small>${r.did} ${r.n}번</small></span>
    </li>`
  const wonText = (n) => (n < 0 ? '−' : '') + sizeOf(n)
  function bigTile(r) {
    if (r.gift) return giftTile(r)
    const d = r.now - r.was,
      good = r.good ? (d ? (d > 0 ? 'good' : 'bad') : '') : goodOf(r.key, d),
      hot = r.key === '피로' && r.now >= danger,
      unit = r.cash ? '만 원' : '',
      num = r.cash ? wonText : String,
      told = d ? `${num(r.was)}에서 ${num(r.now)}${unit}` : `${num(r.now)}${unit} 그대로`
    return `<li class="sm-tile" data-good="${good}" data-hot="${hot ? 1 : ''}" data-cash="${r.cash ? 1 : ''}" style="--a:${limit(r.was)}%;--b:${limit(r.now)}%" data-down="${d < 0 ? 1 : ''}">
      <span class="sm-who">${r.key === '피로' ? face('child', hot ? 'sleepy' : 'home', 24) : pic(r.img, 20)}<b>${r.name}${r.cash ? ', 지금' : ''}</b></span>
      <span class="sn-say">${told}</span>
      <span class="sm-num" aria-hidden="true">${r.cash ? `<b>${num(r.now)}</b><small>만 원</small>` : `<i>${num(r.was)}</i><u>→</u><b>${num(r.now)}</b>`}</span>
      <span class="sm-went" data-good="${good}" data-down="${d < 0 ? 1 : ''}" aria-hidden="true"><em class="sn-delta" data-good="${r.cash ? '' : good}">${!d ? '그대로' : r.cash ? `${agoShort()} ${num(r.was)}만 원` : (d > 0 ? '▲' : '▼') + sizeOf(d)}</em>${gauges[r.key] ? gaugeFrame(r.key) : ''}</span>
    </li>`
  }
  // 한 줄만 적는다. 급한 것부터: 위험한 피곤함, 다시 묻는 까닭, 이어지는 큰일, 지킨 약속, 새로 안 것.
  function pastNote(r) {
    const why = whyNow(),
      bad = troubles().find((t) => t.state === 'on'),
      met = !passed() && typeof natureCard === 'function' && Object.keys(s.natures || {}).find((k) => s.natures[k] > s.since.turn)
    if (s.피로 >= danger && !passed()) return ['alert', '', tiredLine(tracePoints())]
    if (why) return ['', '', why]
    if (bad) return ['alert', since(bad).replace(/, $/, ''), `<b>${bad.name}.</b> ${aidOf(bad)}`]
    if (endCard()) return ['good', endLabel(endCard()), endCard().text]
    if (r.deed) return [r.deed.won ? 'good' : '', r.deed.won ? '지킨 약속' : '못 지킨 약속', r.deed.text]
    if (back()) return ['good', back().label, backText(back())]
    if (met) return ['good', '알게 된 것', natureCard(s, met).line]
    if (r.fit) return ['good', '새로 알았다', r.fit.text]
    if (r.mine) return ['good', '내가 바꾼 저녁', r.mine]
    return ['', '', reviewLine(r)]
  }
  function comingRow() {
    const soon = typeof tease !== 'undefined' && tease.row(s)
    if (soon) return soon
    const list = !passed() && typeof visit !== 'undefined' ? visit.nextUp(s, 2) : [],
      only = onceCards()
    // ‘지난봄처럼’을 누르면 못 보고 지나가는 카드라 여기서 이름을 알린다.
    return `${only.length ? `<p class="sm-next" data-drop="1"><b>이번 ${nowSeason()}에만</b><span>${only.map((d) => `‘${d.name}’`).join(', ')} 카드가 나와요</span></p>` : ''}
      ${list.length ? `<p class="sm-next" data-drop="2"><b>앞으로</b>${list.map((n) => `<span><i>${n.when}</i> ${n.name}</span>`).join('')}</p>` : ''}`
  }
  // 따로 살거나 기숙 학원에 보낸 집에서는 셋이 한 그림에 있지 않다.
  const pastScene = () => ({ place: v.place, who: away() || boarding() ? 'child' : 'family', face: familyFace(v.o.report) })
  function pastPage() {
    const r = v.o.report,
      [kind, label, text] = pastNote(r),
      // 급한 줄에 밀린 것은 앞날을 귀띔하는 줄 자리에 대신 넣는다.
      told = endCard(),
      late = told && label !== endLabel(told) ? { label: endLabel(told), text: told.text } : back() && label !== back().label ? back() : null
    v.wantSaid ??= passed() ? '' : wantLine()
    return {
      scene: pastScene(),
      over: `${v.wantSaid ? `<div class="sn-bubble sm-said" data-who="child"><small>${say('{아이}')}</small><p>“${v.wantSaid}”</p></div>` : ''}`,
      body: `<div class="sm-box"><h1 class="sm-key">${pastTitle()}, 우리 집<i> ${agoShort()} → 지금</i></h1><ul class="sm-two">${bigMoves().map(bigTile).join('')}</ul>${moreKnob()}</div>
        <p class="sm-note" data-kind="${kind}">${label ? `<small>${label}</small>` : ''}<span>${text}</span></p>
        ${late ? `<p class="sm-note" data-kind="good" data-drop="2"><small>${late.label}</small><span>${backText(late)}</span></p>` : comingRow()}`,
      foot: `<div class="sn-acts" data-n="${repeats() ? 2 : 1}" data-lead="${repeats() && sameGood() ? 'same' : ''}">${sameKnob()}${knob('sn-main', 'next', '', `<span>이번 ${nowSeason()} 정하러 가기</span><small>${brisk() ? '바꾸고 싶은 카드만 바꿔요' : '먼저 방향, 그다음 내가 할 일'}</small>${onceCard() ? `<small class="sm-instead">${nowSeason()}에만 있는 카드 보기</small>` : ''}`)}</div>
        ${typeof visit === 'undefined' ? '' : knob('sm-rest', 'rest', '', '오늘은 여기까지')}`,
    }
  }
  function pastMore() {
    modal(
      `${pastTitle()}, 우리 집`,
      `<div class="sn sm-sheet" data-step="report"><p class="sn-word">${v.o.open}</p>${reportHtml(v.o.report)}</div>`,
    )
  }

  // 2와 3. 다섯 장이 한눈에 들어온다. 고른 카드 한 장만 펼쳐져 있다.
  // 카드를 고르면 일주일이 어떻게 되는지 한 문장. 저녁을 고를 수 없는 집에서는 적지 않는다.
  function boardLine(c) {
    if (passed() || boarding() || allDay() || dormKid() || jobKid() || c.only) return ''
    const board = boardOf(c.key),
      n = lessonCount(board),
      off = board.filter((k) => k === 'rest').length,
      kinds = board.map((k) => k.split(':')[0]),
      home = kinds.includes('tutor'),
      out = kinds.includes('academy') || kinds.includes('live')
    // 학원이 없는 집에서는 카드마다 같은 말이 되지 않게, 저녁에 무엇을 며칠 하는지 적는다.
    if (!n) {
      const does = [['study', '친구들과 스터디'], ['online', '인강'], ['self', '혼자 공부']].map(([k, name]) => [name, kinds.filter((x) => x === k).length]).filter(([, n]) => n)
      if (!does.length) return ''
      return ` 일주일에 ${does.map(([name, n]) => `${name} ${nightsWord[n]}`).join(', ')}${off ? `, 쉬는 날 ${nightsWord[off]}` : ''}.`
    }
    const what = home ? (out ? '학원이랑 과외를' : '과외를') : '학원에',
      act = home ? ['하고', '한다'] : ['가고', '간다']
    return n > 6 ? ` ${what} 하루도 안 빼고 ${act[1]}.` : ` ${what} 일주일에 ${nightsWord[n]} ${off ? `${act[0]} ${nightsWord[off]}${off === 1 ? '는' : '은'} 쉰다` : act[1]}.`
  }
  // 카드를 받아 든 아이의 한마디. 초등, 중학교, 고등학교, 재수 차례다.
  const kidWords = {
    study: [['문제집 또 사는 거야?', '다 하면 놀아도 되지?'], ['알았어. 할게, 한다고.', '시험 끝나면 놀게 해 줘.'], ['해야 되는 건 나도 알아.', '할게. 잔소리만 하지 마.'], ['해야지. 한 번 더는 못 해.', '할게. 이번이 마지막이야.']],
    balance: [['숙제하고 놀면 되지?', '놀이터도 가는 거지?'], ['그 정도면 할 만해.', '뭐, 나쁘지 않네.'], ['그 정도면 할 수 있어.', '골고루가 제일 어려운데.'], ['매일 조금씩 할게.', '몰아서 하는 것보다 낫겠다.']],
    like: [['진짜? 매일 해도 돼?', '나 벌써 신나.'], ['진짜 하게 해 주는 거야?', '그건 안 시켜도 해.'], ['그거 할 때는 안 졸려.', '고등학생도 해도 돼?'], ['하루에 한 시간만 할게.', '그거라도 하면 좀 낫겠다.']],
    easy: [['그럼 늦잠 자도 돼?', '나 잠옷 입고 놀래.'], ['진짜 쉬어도 돼?', '나중에 뭐라고 하기 없기.'], ['쉬면 불안한데, 졸리긴 해.', '하루만 푹 자고 싶어.'], ['쉬어도 되나? 불안한데.', '좀 자면 나을 것 같아.']],
    save: [['우리 집 돈 없어?', '나 과자 안 사도 돼.'], ['혼자 해 볼게.', '인강 보면 되지, 뭐.'], ['학원비 비싼 거 나도 알아.', '혼자 해 볼게.'], ['독서실만 있으면 돼.', '작년 책 다시 보면 돼.']],
    near: [['데리러 올 거야?', '간식 뭐 해 줄 거야?'], ['방에 자꾸 들어오지는 마.', '교문 앞까지는 오지 마.'], ['간식만 두고 나가 줘.', '옆에서 한숨만 쉬지 마.'], ['오늘 뭐 했냐고만 묻지 마.', '그냥 밥만 같이 먹어 줘.']],
    work: [['오늘도 늦게 와?', '올 때 치킨 사 와.'], ['늦으면 밥은 내가 챙길게.', '또 늦게 와?'], ['너무 무리하지는 마.', '늦으면 문자 해 줘.'], ['너무 무리하지는 마.', '늦으면 문자 해 줘.']],
    info: [['또 학부모 모임이야?', '거기서 내 얘기 하지 마.'], ['딴 집 애 얘기는 하지 마.', '또 설명회 가?'], ['딴 집 애 얘기는 하지 마.', '들은 거 다 말하지는 마.'], ['작년에도 갔잖아.', '딴 집 애 얘기는 하지 마.']],
    us: [['나는 집에서 만화 볼래.', '둘이 손잡고 갈 거야?'], ['둘이 나가면 나 라면 먹을래.', '둘이 갔다 와. 나는 됐어.'], ['둘이 갔다 와. 나는 됐어.', '이제 안 싸우는 거지?'], ['둘이 갔다 와. 나는 됐어.', '내 걱정 말고 갔다 와.']],
  }
  const winterWords = { study: '운전면허 따도 돼?', balance: '오전에는 자도 되지?', like: '이제 하루 종일 해도 되지?', easy: '나 알람 다 지웠어.', save: '나 아르바이트 할래.' },
    workerWords = { study: '회사에서 쓰는 말부터 볼게.', balance: '놀 때도 있어야지.', like: '출근하기 전에 실컷 할래.', easy: '나 좀 자도 되지?', save: '이제 내가 벌 거잖아.' },
    farWords = { near: '일요일에 전화할게.', work: '너무 무리하지는 마.', info: '학교 얘기는 내가 해 줄게.', us: '둘이 잘 지내고 있어.' }
  function cardSaid(kind, c, i) {
    if (c.wished) return wishWordOf(c.key)
    if (passed() && winterWords[c.key]) return winterWords[c.key]
    // 큰일로 힘든 아이는 농담으로 대답하지 않는다.
    if (hushed() || hurtKid()) return ['응.', '알았어.', '그렇게 해.'][i % 3]
    if (jobKid() && workerWords[c.key]) return workerWords[c.key]
    if ((boarding() || dormKid()) && farWords[c.key]) return farWords[c.key]
    if (c.key === 'us' && away()) return '만나면 싸우지 마.'
    const list = kidWords[c.key][stage(s)]
    return list[Math.floor(s.turn / 3) % list.length]
  }
  // 접힌 줄에는 이름, 아이 말 한마디, 얻는 것과 잃는 것 하나씩만 있다. 고르면 그 카드만 펼쳐져 나머지가 보인다.
  function walkCard(kind, raw, i) {
    const c = words(raw),
      fact = v.facts[kind][i] || {},
      was = repeats() && v.o.now[kind] === c.key && !c.only && !(kind === 'dir' && lastOnce()),
      late = kind === 'role' && !passed() && c.since > 5,
      helps = !c.only && eases(kind, c.key),
      first = was ? `<em class="sm-flag">지난${pastSeason()}에 고름</em>` : late ? `<em class="sm-flag" data-kind="late">${longAgo(c.since).replace('달째', '달')} 안 고름</em>` : ''
    const flags = [vowCard.flag(kind, c), globalThis.asks?.tag?.(s, kind, c.key, ...starMark(kind, c)), helps && `<em class="sm-aid">${aidOn(helps)}</em>`].filter(Boolean)
    const cost = c.only && `<span class="sm-cost sm-moves">고르면 바로 ${movesOf(c.only)} <span>${costOf(c.only)}</span></span>`,
      // 돈은 어느 카드에서나 견줄 수 있어야 한다. 두 줄이 이미 돈 이야기거나 위에 한 번 적었으면 또 적지 않는다.
      net = !c.only && !passed() && fact.f && !v.broke?.[kind] && ![fact.up, fact.down].includes('돈') ? Math.round(fact.f.net) : null,
      purse = net === null ? '' : `<span class="sm-cost">통장, 한 달 평균 ${net < 0 ? `<b>${-net}만 원 모자라요</b>` : net ? `${net}만 원 남아요` : '남는 돈이 없어요'}</span>`
    const said = c.only ? `이번 ${nowSeason()}에만 나와요. ${costOf(c.only).replace('드는 돈 ', '')}` : `“${cardSaid(kind, c, i)}”`,
      // 접힌 줄은 짧게. 돈은 ‘한 달 평균’까지 적으면 한 줄을 넘긴다.
      brief = (text) => text.replace('한 달 평균 ', '한 달 ').replace(`${s.name}이가 `, '').replace(`${s.name}가 `, '')
    const body = `<span class="sn-pic">${c.only ? onlyArt(c.only) : art(c.key)}</span>
      ${c.wished ? `<span class="sm-wish">${face('child', 'giggle', 34)}</span>` : ''}
      <span class="sm-text"><span class="sm-top"><b>${c.name}</b>${first}</span>
      <span class="sm-word"${c.only ? ' data-only="1"' : ''}>${said}</span>
      <span class="sm-line sm-deep">${c.line}${kind === 'dir' ? `<span data-drop="1">${boardLine(c)}</span>` : ''}</span>
      <span class="sm-pair"><span class="sm-gain"><i role="img" aria-label="얻는 것">▲</i><span>${brief(fact.good || named(c.good))}</span></span>
      <span class="sm-loss"><i role="img" aria-label="잃는 것">▼</i><span>${brief(fact.bad || named(c.bad))}</span></span></span>
      ${flags.length ? `<span class="sm-flags sm-deep">${flags.join('')}</span>` : ''}
      <span class="sm-deep"${cost ? '' : ' data-drop="2"'}>${cost || purse}</span></span>`
    return knob('sm-card', kind, c.key, body, picked(v.near[kind] === c.key))
  }
  function lanePage(kind) {
    const mine = kind === 'role',
      list = cardsOf(kind)
    v.facts ||= {}
    v.facts[kind] = dealFacts(kind)
    // 고른 적이 없으면 아이가 바라는 카드나 내가 가장 오래 미룬 일부터 보인다.
    // 접었다 펴도 펼쳐 보던 카드가 그대로다.
    v.near[kind] ||= cardKey(kind) || (mine ? forgotten()?.key : list.find((c) => c.wished)?.key) || list[0].key
    const back = mine || !!v.o.report || !!v.back,
      who = mine ? (away() ? 'mail' : 'partner') : 'child',
      hello = v.hello && !mine ? '<p class="sm-hello" data-drop="2">세 달에 한 번, 방향만 정해요. 그다음은 날짜가 흐르면서 일이 생겨요.</p>' : ''
    return {
      head: headRow(mine ? '그동안 나는 뭘 할까?' : askChild(), back, brisk() ? '' : mine ? 2 : 1),
      body: `${hello}
        <p class="sm-ask" data-who="${who}" data-drop="2">${mine ? face('partner', partnerTone(), 40) : face('child', nowFace(), 40)}<q>${askedBy(kind)}</q></p>${starLine(kind)}${brokeLine(kind) && `<p class="sm-broke">${brokeLine(kind)}</p>`}
        <div class="sm-lane" role="group" aria-label="${mine ? '내가 할 일 카드' : '아이 방향 카드'}">${list.map((c, i) => walkCard(kind, c, i)).join('')}</div>
        <p class="sm-dots" data-drop="3">${early() ? '<span>카드를 누르면 자세히 보여요</span>' : starDot()}</p>`,
      foot: `<div class="sn-acts" data-n="1">${knob('sn-main', 'main', '', `이걸로 한다<small>${mine || (brisk() && v.role) ? '이제 시간표를 보고 정해요' : '다음은 내가 할 일 고르기'}</small>`)}</div>`,
    }
  }
  const laneOf = () => v.root.querySelector('.sm-lane')
  function startLane(kind) {
    lookAt(kind, v.near[kind], true)
  }
  function lookAt(kind, key, quiet) {
    if (v.near[kind] === key && !quiet) return
    v.near[kind] = key
    for (const n of laneOf().children) n.setAttribute('aria-pressed', String(n.dataset.key === key))
    if (quiet) return
    sfx('tick')
    fitPage(true)
  }
  // 접힌 카드를 누르면 그 카드가 펼쳐진다. 펼쳐진 카드를 누르면 아래 단추를 가리킨다.
  function slideTo(kind, key) {
    if (v.near[kind] !== key) return lookAt(kind, key)
    const go = $('under').querySelector('.sn-main')
    go.classList.remove('sm-here')
    void go.offsetWidth
    go.classList.add('sm-here')
  }
  const slideBy = (step) => {
    const list = cardsOf(v.at),
      at = list.findIndex((c) => c.key === v.near[v.at])
    slideTo(v.at, list[limit(at + step, 0, list.length - 1)].key)
  }

  // 4. 확인. 두 사람이 할 일과 일주일, 세 달 뒤 가장 크게 바뀔 것 셋만 보인다.
  function threeAhead(f) {
    const rows = ['피로', '스트레스', '열정', '신뢰', '부부', '체력'].map((key) => {
      const same = f.about[key].way === 'same',
        d = f.change[key]
      return { key, name: say(gauges[key][0]), text: same ? `${Math.round(s[key])}` : `${Math.round(s[key])} → ${f.after[key]}쯤`, mark: same ? '그대로' : f.about[key].arrow, good: same ? '' : goodOf(key, d), big: Math.abs(d) * (same ? 0.2 : 1) + (key === '피로' && f.after.피로 >= danger ? 90 : 0) }
    })
    // 별 붙인 부탁이 재는 것은 셋 안에 꼭 넣는다. 시간표를 바꿀 때마다 부탁에 가까워지는지 멀어지는지 보여야 한다.
    const wish = !passed() && typeof asks !== 'undefined' ? globalThis.asks.now(s) : null,
      star = wish && wish.state !== 'top' ? wish.row : null
    if (!passed() && !jobKid()) {
      const [grown, i] = f.growth.map((g, i) => (star?.key === 'subject' && i === star.sub ? [Math.max(g, 0), i, 1] : [g, i, 0])).reduce((a, b) => (b[2] > a[2] || (b[2] === a[2] && b[0] > a[0]) ? b : a)),
        now = s[skills[i]]
      rows.push({ key: 'subject', name: say('{이름} ') + subjectName(i), text: `${Math.round(now)} → ${Math.round(now) + Math.round(grown * (v.keep ? 4 : 1))}쯤`, mark: '▲'.repeat(books(grown) > 2 ? 3 : Math.max(1, books(grown))), good: 'good', big: grown < 0.7 ? 0 : grown * 2.4 })
    }
    rows.push({ key: '현금', name: '통장, 한 달 평균', text: `${sizeOf(f.net)}만 원`, mark: f.net < 0 ? '모자라요' : f.net ? '남아요' : '그대로', good: f.net < 0 ? 'bad' : f.net ? 'good' : '', big: f.net < 0 ? 80 : Math.min(9, f.net / 10) })
    // ‘자세히’가 열리기 전에는 늘 같은 셋을 보인다. 무엇이 얼마나 느는지, 얼마나 지치는지, 돈은 얼마나 드는지.
    if (locks('more')) return [rows.at(-2), rows[0], rows.at(-1)]
    const held = star && rows.find((r) => r.key === ({ tired: '피로', stress: '스트레스', drive: '열정', bond: '부부', us: '부부', subject: 'subject', black: '현금', even: '현금', save: '현금' })[star.key])
    if (held) Object.assign(held, { name: '★ ' + held.name, big: held.big + 200 })
    return rows.sort((a, b) => b.big - a.big).slice(0, 3)
  }
  const threeHtml = (f, left = '') =>
    `<p class="sm-key" aria-hidden="true">${v.keep ? '1년 뒤' : !passed() && !jobKid() && examIn() < 3 ? '수능 때' : '세 달 뒤'}${left ? `<i>통장은 한 달 평균 ${left}</i>` : ''}</p><ul class="sm-three">${threeAhead(f)
      .map((r) => `<li data-good="${r.good}"><small>${r.name}</small><b>${r.text}</b><em class="sn-delta" data-good="${r.good}">${r.mark}</em></li>`)
      .join('')}</ul>`
  // 넓은 화면은 세 달 뒤 판에 세 줄까지 적는다. 여기서는 가장 급한 한 줄이고, 자리가 남으면 둘째 줄까지다.
  function warnRows(f, quiet = false) {
    const bad = warnLines(f).sort((a, b) => !!b.nay - !!a.nay),
      list = bad.length ? bad : [calmLine(f)]
    // 아이가 바란 대로면 좋아지는 것도 적는다.
    const yes = !quiet && !passed() && heart().heard ? pangs().join(', ') : '',
      glad = yes && `<p class="sm-warn" data-kind="yes" data-drop="3">${face('child', 'giggle', 24)}<span>${say('{아이}이/가 바란 대로라서')} ${yes}</span></p>`
    return (glad || '') + list
      .map((w, i) => {
        const drop = i ? 'data-drop="3"' : bad.length ? 'data-last="1"' : 'data-drop="2"'
        if (w.nay) return `<p class="sm-warn" data-kind="nay" ${drop}>${face('child', 'sulky', 24)}<span>${w.text}</span></p>`
        return `<p class="sm-warn" data-kind="${bad.length ? 'bad' : ''}" ${drop}>${pic(bad.length ? 'alert' : w[0], 20)}<span>${bad.length ? w : w[1]}</span></p>`
      })
      .join('')
  }
  // 재수 학원비는 저녁마다 매긴 값에 들어 있지 않아 따로 더한다.
  const monthCost = () => boardCost(s, v.board) + (year(s) >= 10 && !passed() ? s.repeatFee : 0)
  const feeWord = () => (year(s) >= 10 && !passed() ? '재수 학원비까지' : feeName(v.board))
  // 지금 붙여 둔 카드 두 장. 누르면 그 카드만 바꾼다.
  function planRows() {
    const row = (kind, who) => {
      const c = pickedOf(kind),
        // 둘이나 아이를 오래 못 챙겼을 때만 알린다. 돈이나 정보는 안 급한 집이 많다.
        old = kind === 'role' && !passed() && forgotten(),
        late = old && ['near', 'us'].includes(old.key) && old
      return knob('sm-pick', 'turn', kind, `<small>${who}</small><b>${words(c).name}</b><i>바꾸기</i>${late && late.key !== c.key ? `<em>‘${words(late).name}’ ${longAgo(late.since).replace('달째', '달')} 안 고름</em>` : ''}`)
    }
    return `<div class="sm-picks">${row('dir', say('{이름}'))}${row('role', '나')}</div>`
  }
  function surePage() {
    const f = (v.f = ahead()),
      cost = monthCost(),
      // 세 칸에 통장이 못 들어온 계절에도 한 달에 얼마가 남는지는 보여야 한다.
      left = threeAhead(f).some((r) => r.key === '현금') ? '' : Math.abs(f.net) < 0.5 ? '그대로예요' : `${sizeOf(f.net)}만 원 ${f.net < 0 ? '모자라요' : '남아요'}`,
      fixed = passed() || boarding(),
      together = !away() && !boarding()
    v.still = true
    const week = v.board.map((k, d) => tile(k, d, false)).join('')
    v.still = false
    const strip = hobbyStrip(),
      plan = planRows()
    // 두 번째 해부터는 1년을 통째로 맡길 수 있다.
    const year1 = s.turn >= START + 12 && year(s) < 9 && !v.once
    // 처음 하는 집의 첫 봄. 취미 하나만 묻고, 시간표는 알아서 짜 두었다고만 한다.
    if (locks('week'))
      return {
        scene: { place: v.place, who: together ? 'family' : 'child', face: childFace(f) },
        head: headRow('마지막으로 취미 하나', true),
        body: `${v.quick ? plan : ''}<div class="sm-box sm-first"><div class="sm-hobby">${strip}</div></div>
          <div class="sm-box sm-ahead">${threeHtml(f)}</div>
          ${warnRows(f)}
          <p class="sm-soon" data-drop="2">${say('학원 가는 날은 {짝}이랑/랑 같이 짜 뒀어요. 여름부터는 요일마다 직접 바꿀 수 있어요.')}</p>`,
        foot: `<div class="sn-acts" data-n="1">${knob('sn-main', 'main', '', sureWords())}</div>`,
      }
    return {
      scene: { place: v.place, who: together ? 'family' : 'child', face: childFace(f) },
      head: headRow(`<span class="sm-long">${v.keep ? '앞으로 1년은' : `이번 ${nowSeason()}은`} </span>이렇게 할까?`, '다시 고르기'),
      body: `${plan}<div class="sm-box"><p class="sm-key">매주 이렇게, ${spanWord()}<i>${cost ? `${feeWord()} 한 달 ${cost.toLocaleString('ko-KR')}만` : '학원비 0원'}</i></p><div class="sm-days">${week}</div>
          ${fixed ? '' : knob('sm-more sm-edit', 'plan', '', '<span>직접<br />바꾸기</span><i aria-hidden="true">▶</i>', 'aria-label="시간표 직접 바꾸기"')}${strip ? `<div class="sm-hobby">${strip}</div>` : ''}</div>
        <div class="sm-box sm-ahead">${threeHtml(f, left)}${locks('more') ? '' : moreKnob()}</div>
        ${warnRows(f)}
        ${laterChange() ? `<p class="sm-soon" data-drop="1">${laterChange()}</p>` : ''}`,
      foot: `<div class="sn-acts" data-n="${year1 ? 2 : 1}">${year1 ? knob('sn-side sn-keep', 'keep', '', '<i></i><span>1년 동안 이대로</span>', picked(v.keep)) : ''}${knob('sn-main', 'main', '', sureWords() + (laterChange() ? '<small class="sm-instead">방향만 빼고 나중에 바꿀 수 있어요</small>' : ''))}</div>`,
    }
  }
  const sureWords = () => (v.keep ? '이대로 1년을 보낸다' : passed() ? '이렇게 겨울을 보낸다' : examIn() < 3 && !jobKid() ? '이렇게 수능까지 간다' : '이렇게 세 달을 보낸다')
  function sureMore() {
    modal(laterTitle(), `<div class="sn sm-sheet">${laterFrame()}${v.keep ? say('<p class="sn-keephint">{아이}이/가 지치거나 통장이 비면 그때 다시 물어봐요.</p>') : ''}</div>`)
    v.full = true
    v.later = () => $('inside').querySelector('.sn-later')
    drawLater()
    v.full = false
  }
  function takeCard() {
    const kind = v.at
    setCard(kind, v.near[kind])
    v.back = ''
    walkTo(kind === 'dir' && !(brisk() && v.role) ? 'role' : 'sure')
  }
  function stepBack() {
    if (performance.now() < v.hold) return
    sfx('page')
    const to = v.back || { sure: brisk() ? 'dir' : 'role', role: 'dir' }[v.at] || 'past'
    v.back = ''
    walkTo(to, true)
  }
  // 확인 화면에서 카드 이름을 누르면 그 카드만 다시 고르고 돌아온다.
  function turnTo(kind) {
    if (performance.now() < v.hold) return
    sfx('page')
    v.back = 'sure'
    walkTo(kind, true)
  }
  // 확인 화면에서 여는 시간표. 바꾼 저녁은 바로 확인 화면에 적힌다. 아직 아무것도 정한 것이 아니라 아이가 서운해하지 않는다.
  function planSheet() {
    modal(
      '시간표 바꾸기',
      `<div class="sn sn-sheet sn-plan"><p class="sn-tip">바꾸고 싶은 저녁을 눌러요. ${spanWord()} 매주 이렇게 보내요.</p>${weekFrame()}<div class="sn-tray" hidden></div><div class="sm-box sm-ahead"></div><div class="sn-acts" data-n="1">${knob('sn-main', 'planned', '', '이 시간표로 한다')}</div></div>`,
    )
    v.plan = true
    v.shown = [...v.board]
    rootIn('.sn-plan')
    refresh()
  }
  // modal 은 제목 줄을 먼저 넣으므로 내 판을 뿌리로 삼는다.
  function rootIn(q) {
    const sheet = $('inside').querySelector(q)
    v.root = {
      firstElementChild: sheet,
      querySelector: (q) => sheet.querySelector(q),
      querySelectorAll: (q) => sheet.querySelectorAll(q),
    }
  }
  const drawPlanEnd = () => fill(v.root.querySelector('.sm-ahead'), threeHtml((v.f = ahead())))
  // 이 파일은 창보다 먼저 실린다. 창이 닫히는 것은 문서에서 듣는다.
  const onClose = () => {
    if (!v?.plan || view !== 'season') return
    v.plan = false
    v.day = -1
    keepPick()
    drawPage()
  }
  document.addEventListener('close', onClose, true)
  // 휴대폰을 돌리거나 창을 넓혀 810px 를 넘나들면 고른 것을 들고 다른 모양으로 옮겨 간다.
  addEventListener('resize', () => {
    if (!v || v.sheet || view !== 'season' || v.step === 'react' || $('pop').open) return
    if (v.fk) return drawFork()
    if (phone() && v.at) return fitPage()
    // 접었다 펴도 하던 걸음으로 돌아온다.
    if (phone()) return openWalk(v.step === 'report' ? 'past' : v.left || 'dir')
    if (!v.at) return
    const past = v.at === 'past',
      { open } = v
    v.left = ['role', 'sure'].includes(v.at) ? v.at : ''
    v.at = ''
    openWide(past)
    // 펴 두고 읽던 ‘자세히’도 펴진 채로 둔다.
    if (past || !open || v.open === open) return
    fold(open)
  })

  // ── 정한 뒤 ─────────────────────────────────────────
  // 대답은 확인을 눌러야 넘어간다. 자동 플레이일 때만 읽을 만큼 두었다가 저절로 넘긴다.
  const turnPage = (ms, fn) => (autoOn() && !calm() ? later(ms, fn) : goButton(fn))
  // 내가 기다리는 시간은 수첩이 열려 있거나 화면을 떠나면 이어 가지 않는다.
  function later(ms, fn) {
    const mine = v
    clearTimeout(v.wait)
    v.after = fn
    v.wait = setTimeout(function again() {
      if (v !== mine || view !== 'season') return
      if ($('pop').open || document.hidden) return (v.wait = setTimeout(again, 300))
      // 기다리는 동안 자동 플레이를 껐으면 단추를 내놓는다.
      if (!autoOn()) return goButton(fn)
      v.after = null
      fn()
    }, ms)
  }
  function skip() {
    const fn = v.after
    // 확인 단추를 연달아 두 번 누른 손이 아이의 대답까지 넘기지 않게 한다.
    if (!fn || performance.now() < v.hold) return
    clearTimeout(v.wait)
    v.after = null
    fn()
  }
  // straight: 고민에서 바로 시작한다. 아이의 대답은 벌써 읽었으니, 새로 할 말이 있을 때만 대답 화면을 연다.
  function confirm(choice, straight = false) {
    if (v.item.settled) return
    const { fork, chosen } = v
    // ‘다시 정하기’를 누르면 고른 카드가 그대로 놓인 방향 걸음으로 돌아온다.
    holdSeason(s, v.item, { at: 'dir', once: '', keep: false, hobby: v.hobby || 0, ...choice, board: [...choice.board] })
    if (v.tired) s.tiredSaid = [...(s.tiredSaid || []).filter((w) => w !== v.tired), v.tired].slice(-24)
    if (v.want) s.wantSaid = [...(s.wantSaid || []).filter((w) => w !== v.want), v.want].slice(-60)
    // 짝이 물은 말과 시간표를 본 아이의 말도 적어 둔다. 예전 저장에는 없다.
    const heardNow = Object.values(v.says || {})
    if (heardNow.length) s.snSaid = [...(s.snSaid || []).filter((w) => !heardNow.includes(w)), ...heardNow].slice(-40)
    if (v.ask) s.snAsk = v.ask
    const plan = chosen ? choice.board : boardOf(choice.dir, choice.once)
    if (!passed()) keepBlank(choice.board, plan, !!choice.once || choice.dir !== v.o.now.dir)
    // 내 손으로 바꾼 저녁은 세 달 뒤 결산에서 무엇이 됐는지 말해 준다.
    const mine = choice.board
      .map((key, day) => ({ day, key, was: plan[day] }))
      .filter(({ day, key, was }) => key !== was && !nightAt(day))
    v.free = false
    // 자동 플레이는 아이가 바라는 대로 바꿔 가며 시킨다. 내가 고른 집은 다음 계절에도 그 취미를 잇는다.
    const hobby = choice.once || passed() || (autoOn() && !v.hobby) ? 0 : hobbyIn(choice.board)
    const r = setSeason(s, { ...choice, mine, hobby })
    // 보기에 적힌 만큼은 계절을 정한 뒤에 움직인다. 그래야 세 달 뒤 결과에 이번 계절의 일로 잡힌다.
    if (straight && fork) forks.take(s, fork, chosen || { i: -1 })
    if (hushed()) r.child = hushSaid(r.heard)
    if (passed()) r.child = r.heard ? '“진짜지? 녹음할게. 다시 말해 봐.”' : say('“수능도 끝났는데 아직도 {나}이/가 정해?”')
    // 대답을 읽다가 껐다 켜도 같은 대답부터 나오게 적어 둔다.
    v.item.told = { ...r, name: r.only ? onceCard(r.only).name : '', keep: !!choice.keep }
    const small = !!v.at || (!!v.fk && phone())
    v.fk = ''
    // ‘지난번처럼’은 한 번에 시작한다. 두 번 넘긴 부탁에 아이가 한마디 할 때만 멈춘다. 고민을 고른 집에는 아이가 거는 약속도 묻는다.
    if (straight && (chosen ? !r.offer : !r.twice)) {
      v.item.told = null
      save()
      sfx('stamp')
      return done()
    }
    save()
    drawTold(v.item.told, small)
  }
  // 정하기 전으로 되돌린다. 고른 카드는 그대로 놓여 있고, 방향부터 다시 본다.
  function redo() {
    if (!v.item.undo || v.step !== 'react' || performance.now() < v.hold) return
    clearTimeout(v.wait)
    v.after = null
    undoSeason(s, v.item)
    sfx('page')
    render()
  }
  function drawTold(r, small) {
    v.step = 'react'
    v.at = ''
    v.hold = performance.now() + 450
    $('book').dataset.sn = 'react'
    // 대답도 휴대폰에서는 그림이 남는 높이를 다 쓴다.
    if (small) $('book').dataset.sm = 'react'
    else delete $('book').dataset.sm
    $('caption').innerHTML = ''
    const dir = r.only ? { name: r.name, only: onceOf(r.only) } : words({ key: s.dir, ...childDirs[s.dir] }),
      role = words(v.o.roles.find((d) => d.key === s.role))
    v.still = true
    v.day = -1
    // 어른은 휘갈기고 아이는 이름을 또박또박 적는다. 못 들어준 약속에는 적지 않는다.
    const sign = (who, name) => `<p class="sn-sign"><small>${who} 이름</small>${name}</p>`
    const ink = 'M4 19c6-15 13-17 11-5s7 9 13-4 7 13 14 3 9-11 11 1 11 4 15-6 7 8 20-1'
    const scribble = `<svg viewBox="0 0 92 28" aria-label="적었다"><path pathLength="1" d="${ink}"/></svg>`
    const week = s.board.map((k, d) => tile(k, d, false)).join('')
    const mini = (c) =>
      `<div class="sn-kept${c.only ? ' sn-once' : ''}">${c.only ? `<span class="sn-ribbon">이번 ${nowSeason()}에만</span>` : ''}` +
      `<span class="sn-pic">${c.only ? onlyArt(c.only) : art(c.key)}</span><b>${c.name}</b></div>`
    v.root = $('paper')
    write(`<div class="sn${small ? ' sm-done' : ''}" data-step="react" data-heard="${r.heard ? 1 : ''}">
      <h1>${r.keep ? '앞으로 1년은 이렇게' : '이번 ' + nowSeason() + '은 이렇게'}</h1>
      ${
        small
          ? `<ul class="sm-did"><li><small>${say('{이름}')}</small><b>${dir.name}</b></li><li><small>나</small><b>${role.name}</b></li></ul>`
          : `<div class="sn-two">${mini(dir)}${mini(role)}</div><div class="sn-week" data-tight="0"><div class="sn-days">${week}</div></div>`
      }
      <div class="sn-signs">
        ${sign(say('{나}'), scribble)}
        ${sign(say('{아이}'), r.heard ? `<b>${say('{이름}')}</b>` : '<i>안 적었다</i>')}
      </div>
      <span class="sn-seal">${r.heard ? '약속' : say('{나} 마음대로')}</span>
      <div class="sn-bet" hidden></div>
    </div>`)
    $('under').innerHTML = `<div class="sn-moved">${chips(movedList(r.moved))}${
      r.keep ? say('<p>1년 동안은 다시 묻지 않아요. {아이}이/가 지치거나 통장이 비면 그때 물어봐요.</p>') : small || !laterChange() ? '' : `<p>${laterChange()}</p>`
    }</div><div class="sn-acts sn-go"></div>`
    window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' })
    sfx('stamp')
    setTimeout(() => (r.heard ? glad('good') : sfx('sad')), 260)
    // 아이와 짝이 한 화면에서 대답한다. 아이가 약속을 걸면 그것부터 듣고, 짝은 그 뒤에 말한다.
    const mood = r.heard ? 'cheer' : 'sulky'
    if (r.offer) return askBet(r.offer, r)
    answers(r.child, r.partner, mood)
    turnPage(readSpan(r.child + r.partner), done)
  }
  // 휴대폰은 무대가 낮아 아이 말도 무대 밑에 적는다. 둘 가운데 하나만 보인다.
  function childSays(text) {
    bubble('child', say('{아이}'), text)
    $('week').innerHTML = `<div class="sn-bubble sn-said" data-who="child"><p>${text}</p></div>`
  }
  function answers(child, partner, mood) {
    childSays(child)
    $('week').innerHTML += `<div class="sn-bubble sn-reply" data-who="${away() || boarding() ? 'mail' : 'partner'}"><small>${partnerName()}</small><p>${partner}</p></div>`
    setScene(s, stand(both(mood)))
    if (!calm()) setTimeout(() => v?.step === 'react' && sfx('pop'), 620)
  }
  // 아이가 노란 쪽지를 내민다. 받아 주면 냉장고로 날아가 붙고, 안 받아도 된다고 하면 구겨서 던진다.
  function betPaper(offer) {
    const [top, big] = offer.deed
      ? ['다음 계절까지', offer.deed]
      : [`${month({ turn: offer.turn })}월 ${/중간/.test(offer.name) ? '중간고사' : '기말고사'}`, `${skills[offer.sub]} ${offer.goal}점`]
    return `<small>${top}</small><b>${big}</b><i>${say('{이름}')}</i>`
  }
  function askBet(offer, r) {
    const box = v.root.querySelector('.sn-bet'),
      acts = $('under').querySelector('.sn-go')
    v.offer = { offer, partner: r.partner }
    v.after = null
    box.hidden = false
    // 휴대폰에서는 쪽지가 떠 있는 동안 그 밑의 종이를 접고 쪽지만 놓는다.
    v.root.firstElementChild.dataset.bet = 1
    box.dataset.deed = offer.deed ? '1' : ''
    box.innerHTML = betPaper(offer)
    childSays(r.child + '</p><p>' + offer.ask)
    setScene(s, stand({ place: v.place, who: 'child', face: 'proud' }))
    holdOn(450)
    setTimeout(() => sfx('page'), 420)
    acts.innerHTML =
      knob('sn-side sn-nobet', 'bet', 'no', `<span>그런 약속 안 해도 돼</span>${chips(effectChips(s, '의욕+2'))}`) +
      knob('sn-main', 'bet', 'yes', `<span>그래, 약속이다</span><small>${say(offer.deed ? '지키면 다음 계절 토요일 저녁에 뭐 할지 {아이}이/가 정해요. 못 지키면 꾸준함이 조금 내려가요.' : '지키면 다음 계절 토요일 저녁에 뭐 할지 {아이}이/가 정해요. 못 지키면 봐줄지, 그 과목 저녁을 하루 늘릴지 그날 골라요.')}</small>`)
    acts.dataset.n = 2
    acts.lastElementChild.focus({ preventScroll: true })
  }
  function answer(key) {
    // 이대로 가기를 연달아 두 번 누른 손이 아이가 건 약속까지 정해 버리지 않게 한다.
    if (!v.offer || performance.now() < v.hold) return
    const { offer, partner } = v.offer,
      yes = key === 'yes',
      box = v.root.querySelector('.sn-bet'),
      acts = $('under').querySelector('.sn-go')
    v.offer = null
    const moved = answerBet(s, offer, yes),
      line = betReply(s, yes)
    Object.assign(v.item.told, { offer: null, child: line })
    save()
    v.root.firstElementChild.dataset.bet = ''
    box.dataset.done = yes ? 'yes' : 'no'
    acts.innerHTML = ''
    acts.dataset.n = 1
    answers(line, partner, yes ? 'cheer' : 'shy')
    sfx(yes ? 'stamp' : 'page')
    const how = offer.deed
      ? '계절이 바뀔 때 지켰는지 봐요.'
      : `${skills[offer.sub]} 하는 저녁을 하루 늘려 두면 훨씬 쉬워져요.`
    $('under').querySelector('.sn-moved').innerHTML = yes
      ? `<p>냉장고에 붙여 뒀어요. ${how}</p>`
      : chips(movedList(moved))
    turnPage(readSpan(line + partner + how), done)
  }
  // 그리는 데 오래 걸리는 기계도 있어서, 화면이 눈에 보인 때부터 한 번 더 센다.
  function holdOn(ms) {
    const mine = v,
      keep = () => (mine.hold = Math.max(mine.hold || 0, autoOn() ? 0 : performance.now() + ms))
    keep()
    requestAnimationFrame(keep)
  }
  function goButton(fn) {
    clearTimeout(v.wait)
    v.after = fn
    // 연달아 두 번 누른 손이 다음 사람의 말까지 넘기지 않게 한다.
    holdOn(350)
    const box = $('under').querySelector('.sn-go')
    box.innerHTML = (v.item.undo ? knob('sn-side sn-redo', 'redo', '', '다시 정하기') : '') + knob('sn-main', 'skip', '', '확인')
    box.dataset.n = box.children.length
    box.lastChild.focus({ preventScroll: true })
  }
  const movedList = (moved) => (typeof movedChips === 'function' ? movedChips(s, moved) : [])

  // ── 계절 중간에 고치기 ──────────────────────────────
  const sheetTip = '바꾸고 싶은 저녁을 눌러요. 말없이 학원을 늘리면 {아이}이/가 서운해해요.'
  // 과목 번호를 받으면 그 과목 수업을 넣을 만한 저녁부터 짚어 준다. 시험지를 보다가, 성적표를 보다가 부른다.
  function roomFor(sub) {
    const kind = (k) => k.split(':')[0],
      ease = { rest: 0, self: 1, online: 1, hobby: 1.6, study: 2, family: 3 }
    const near = (d) => [d - 1, d + 1].filter((x) => v.board[x] && lessonKind(v.board[x])).length
    const key = 'academy:' + sub
    return [0, 1, 2, 3, 4, 5, 6]
      .filter((d) => !locked(d) && !nightAt(d) && ease[kind(v.board[d])] != null && slotSubject(v.board[d]) !== sub)
      .filter((d) => !slotReason(s, key, d, v.base) || !slotReason(s, 'self:' + sub, d, v.base))
      .sort((a, b) => ease[kind(v.board[a])] + near(a) * 0.4 - ease[kind(v.board[b])] - near(b) * 0.4 || a - b)
      .slice(0, 2)
  }
  function seasonSheet(sub) {
    // 고칠 저녁이 없을 때는 아이가 까닭을 말한다.
    if (finished(s) || boarding()) {
      const [mood, line, text] = finished(s)
        ? ['giggle', '“오늘 저녁? 나 약속 있어. 기다리지 마.”', '수능이 끝났어요. 이제 저녁은 {아이}이/가 정해요.']
        : ['home', '“일요일에 전화할게. 장조림은 두 통 보내 줘.”', '기숙 학원에 있는 동안에는 저녁을 바꿀 수 없어요.']
      const body = `${face('child', mood, 92)}<span class="sn-mouth">${line}</span><p>${say(text)}</p>`
      return modal('시간표 바꾸기', `<div class="sn-sheet sn-none">${body}</div>`)
    }
    v = {
      ...{ sheet: true, day: -1, dir: s.dir, role: s.role, wasRole: s.role },
      board: [...s.board],
      base: [...s.board],
      shown: [...s.board],
      once: '',
      sub: Number.isInteger(sub) && sub >= 0 && sub < 5 ? sub : null,
      root: $('inside'),
      later: () => $('inside').querySelector('.sn-later'),
    }
    modal(
      '시간표 바꾸기',
      `<div class="sn sn-sheet">
        <p class="sn-tip"></p>
        ${weekFrame()}
        <div class="sn-tray" hidden></div>
        <div class="sn-jobs" role="group" aria-label="내가 할 일"></div>
        ${laterFrame()}
        <div class="sn-acts" data-n="1"></div>
      </div>`,
    )
    rootIn('.sn-sheet')
    v.room = v.sub == null ? [] : roomFor(v.sub)
    refresh()
    const first = v.room.length ? `[data-key="${v.room[0]}"].sn-day` : '.sn-day'
    v.root.querySelector(first)?.focus({ preventScroll: true })
  }
  function roomTip() {
    if (v.sub == null) return ''
    const name = subjectName(v.sub),
      days = (v.room || []).map((d) => weekdays[d] + '요일')
    if (nightsFor(v.board, v.sub) > nightsFor(v.base, v.sub)) return ''
    if (!days.length) return `<span>${name}${particle(name, '을/를')} 더 넣을 저녁이 없어요. 다른 수업을 하나 바꿔야 해요.</span>`
    return `<span><b>${name}</b>${particle(name, '을/를')} 넣는다면 <b>${days.join('이나 ')}</b>이 좋아요.</span>`
  }
  function drawSheetEnd() {
    const roles = Object.entries(meRoles).map(([key, r]) => words({ key, ...r }))
    const job = (r) => {
      const body = `<span class="sn-pic">${art(r.key)}</span><b>${r.name}</b>`
      return knob('sn-job', 'job', r.key, body, picked(v.role === r.key))
    }
    fill(v.root.querySelector('.sn-jobs'), roles.map(job).join(''))
    const more = added(),
      fx = courseToll(s, more),
      changed = !sameBoard(v.board, v.base) || v.role !== v.wasRole
    const tip = v.root.querySelector('.sn-tip')
    const word = (mood, text) =>
      face('child', mood, phone() ? 36 : 40) +
      `<span>${say(text)} ${fx ? chips(effectChips(s, fx)) : ''}</span>`
    tip.dataset.more = more
    tip.innerHTML =
      more > 0
        ? word('sulky', '학원이 늘어요. {아이}이/가 서운해해요.')
        : more < 0
          ? word('cheer', '학원이 줄어요. {아이}이/가 한숨 돌려요.')
          : say(roomTip() || sheetTip)
    for (const text of vowCard.warns({ role: v.role, board: v.board })) tip.insertAdjacentHTML('beforeend', `<em class="vw-tag">${text}</em>`)
    const go = changed ? '이렇게 바꾼다' : '아직 그대로예요'
    fill(v.root.querySelector('.sn-acts'), knob('sn-main', 'apply', '', go, changed ? '' : 'disabled'))
  }
  function apply() {
    keepBlank(v.board, v.base)
    const { moved, more } = changeCourse(s, { role: v.role, board: v.board })
    if (hobbyIn(v.board)) s.hobbyPick = hobbyIn(v.board)
    save()
    more < 0 ? glad('good') : sfx(more > 0 ? 'sad' : 'good')
    setClose()
    render()
    if (typeof panelMoved === 'function' && moved.length) panelMoved(moved)
  }

  // ── 누르기 ──────────────────────────────────────────
  const press = {
    dir: (key) => (v.at ? slideTo('dir', key) : choose('dir', key)),
    role: (key) => (v.at ? slideTo('role', key) : choose('role', key)),
    prev: stepBack,
    turn: turnTo,
    more: () => (v.at === 'past' || v.fk ? pastMore() : sureMore()),
    fork: (key) => chooseFork(+key),
    hand: byHand,
    unfork,
    plan: planSheet,
    planned: () => setClose(),
    rest: () => performance.now() < v.hold || visit.rest(),
    job: (key) => choose('role', key),
    fold: (kind) => (sfx('page'), fold(v.open === kind ? '' : kind)),
    day: (key) => openDay(+key),
    kind: (key) => putSlot(keyFor(key)),
    slot: putSlot,
    back() {
      v.board = [...plannedBoard()]
      v.asks = null
      drawTray()
      refresh()
    },
    // 아이가 정한 저녁을 누르면 아이가 먼저 대답한다.
    night(d) {
      const line = `${weekdays[d]}요일은 내가 정했어.`
      sfx('bad')
      if (v.sheet) {
        const tip = v.root.querySelector('.sn-tip')
        tip.dataset.more = 0
        tip.innerHTML = face('child', 'proud', phone() ? 36 : 40) + `<span>“${line}”</span>`
        return
      }
      v.asks = ['proud', line]
      if (!v.at) {
        bubble('child', say('{아이}'), `“${line}”`)
        act('proud')
      }
      drawWeek()
    },
    // 취미 하나를 누르면 취미 저녁의 그림이 그 자리에서 바뀐다.
    hobby(key) {
      if (!hobbyOpen() || hobbyIn(v.board) === +key) return
      v.hobbyWas ??= hobbyIn(v.board)
      v.board = swapHobby(v.board, +key)
      v.hobby = +key
      sfx('pick')
      if (v.at) return (keepPick(), drawPage())
      refresh()
    },
    keep() {
      v.keep = !v.keep
      sfx('pick')
      if (v.at) return (keepPick(), drawPage())
      drawLater()
      drawActs()
    },
    same() {
      if (performance.now() < v.hold) return
      v.chosen = null
      confirm({ ...v.o.now, board: boardOf(v.o.now.dir) }, !!v.fk)
    },
    next: leaveReport,
    skip,
    redo,
    bet: answer,
    apply,
    main() {
      if (v.fresh) return turnNew()
      if (v.day >= 0) return openDay(v.day)
      if (v.at === 'dir' || v.at === 'role') return performance.now() < v.hold || takeCard()
      // 결산의 확인을 연달아 두 번 누른 손이 방향까지 정해 버리지 않게 한다.
      if (!v.dir || !v.role || performance.now() < v.hold) return
      confirm({ dir: v.dir, once: v.once, role: v.role, board: v.board, keep: v.keep }, !!v.fk)
    },
  }
  // 시간표 창을 닫고 연 수첩에서도 이쪽이 자판을 가로채지 않게, 지금 열린 창이 시간표인지까지 본다.
  const mine = () => v && (v.sheet ? $('pop').open && !!$('inside').querySelector('.sn-sheet') : view === 'season')
  document.addEventListener('click', (e) => {
    if (!mine()) return
    // #book 도 지금 단계를 data-sn 에 적어 두므로 누르는 것만 가려 찾는다.
    const b = e.target.closest('button[data-sn]')
    if (b && !b.disabled && b.isConnected) return press[b.dataset.sn]?.(b.dataset.key)
    // 단추 없이 저절로 넘어가는 자동 플레이에서만 아무 데나 눌러 재촉할 수 있다.
    if (v.step === 'react' && !v.offer && autoOn() && !e.target.closest('header, footer, dialog')) skip()
  })
  const lanes = '.sn-hand, .sn-days, .sn-kinds, .sn-subs, .sn-jobs'
  document.addEventListener('keydown', (e) => {
    if (!mine() || e.metaKey || e.ctrlKey || e.altKey || (!v.sheet && $('pop').open)) return
    const free = !e.target.closest?.('button'),
      // 누르고 있는 키가 되풀이해 들어온 것으로는 넘기지 않는다.
      onward = !e.repeat && (e.key === 'ArrowRight' || (free && ['Enter', ' '].includes(e.key)))
    if (v.step === 'react') {
      if (onward && !v.offer) (e.preventDefault(), skip())
      return
    }
    if (e.key === 'Escape' && v.day >= 0) {
      const d = v.day
      e.preventDefault()
      openDay(d)
      return v.root.querySelectorAll('.sn-day')[d]?.focus({ preventScroll: true })
    }
    if (v.step === 'report') {
      if (onward) (e.preventDefault(), leaveReport())
      return
    }
    if (v.fk) {
      const list = [...v.root.querySelectorAll('.sf-pick')]
      if (/^[1-4]$/.test(e.key) && list[e.key - 1]) return list[e.key - 1].click()
      if (free && !e.repeat && e.key === 'Enter' && v.fk === 'gist') (e.preventDefault(), press.main())
      return
    }
    if (v.at) {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (by && v.at !== 'sure') (e.preventDefault(), slideBy(by))
      if (free && !e.repeat && e.key === 'Enter') (e.preventDefault(), press.main())
      return
    }
    // 1부터 5까지는 아이 카드, 그다음 숫자는 내 카드다.
    const card = v.day < 0 && /^[1-9]$/.test(e.key) && v.root.querySelectorAll('.sn-card:enabled, .sn-job')[e.key - 1]
    if (card) return (card.focus({ preventScroll: true }), card.click())
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (step) {
      const lane = e.target.closest?.(lanes) || v.root.querySelector(v.day >= 0 ? '.sn-kinds' : '.sn-hand')
      if (!lane) return
      const list = [...lane.querySelectorAll('button')],
        at = list.indexOf(e.target.closest?.('button')),
        start = list.find((b) => b.getAttribute('aria-pressed') === 'true') || list[0]
      const go = at < 0 ? start : list[(at + step + list.length) % list.length]
      e.preventDefault()
      go?.focus({ preventScroll: true })
      go?.scrollIntoView({ block: 'nearest', inline: 'center' })
    } else if (free && e.key === 'Enter') {
      const b = [...document.querySelectorAll('.sn-main')].find((x) => x.offsetParent && !x.disabled)
      if (b) (e.preventDefault(), b.click())
    }
  })
  // 계절 화면을 연 채로 수첩에서 대학 통장을 바꾸면 카드와 세 달 뒤의 돈을 새로 셈한다.
  function seasonMoney() {
    if (!v || v.fresh || view !== 'season' || !['fork', 'child', 'me', 'sure'].includes(v.step)) return
    Object.assign(v, { told: {}, facts: {}, factsOf: {} })
    if (v.fk) return drawFork()
    if (v.at) return drawPage()
    rows.forEach((kind) => drawHand(kind, true))
    refresh()
  }
  return { seasonView, seasonSheet, seasonMoney, weekLocked: () => locks('week') }
})()
