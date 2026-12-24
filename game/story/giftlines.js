'use strict'
// 몸에 붙은 힘의 글. 셈은 engine/gifts.js, 멈추는 날의 화면은 screen/giftday.js 가 한다.
//   up     1단계와 3단계가 된 날의 줄(도장이 찍힌다)
//   shown  2단계가 넘은 뒤 몇 달에 한 번 그 힘이 보이는 날
//   last   고3 가을에 돌아오는 줄
//   day    2단계가 된 날 멈춰서 어디에 쓸지 고르는 이야기. a 와 b 가 보기다
// 줄마다 home: 1 이면 아이가 집에 있는 주에만, st 는 나오는 때(0 초등, 1 중학교, 2 고등학교, 3 재수).
// 이름표: {언제} 그 취미를 저녁에 처음 한 학년, {번} 지금까지 한 저녁 수
const giftLines = {
  run: {
    up: {
      1: [
        { t: '{아이}이/가 학교 운동장 열 바퀴를 안 쉬고 뛰었다. 작년 여름에는 두 바퀴에 주저앉던 애다.', place: 'field', run: 'walk', face: 'proud', light: 'dusk' },
        { t: '엘리베이터가 고장 난 날 {아이}이/가 내 장바구니까지 들고 계단을 올라갔다. 나는 4층에서 쉬었는데 {아이}은/는 벌써 현관문을 열어 놨다.', place: 'door', run: 'cheer', face: 'giggle', home: 1 },
        { t: '체육 시간에 오래달리기를 했는데 {아이}이/가 끝까지 안 걸었단다. 반에서 네 번째로 들어왔다는 말을 저녁 내내 세 번 했다.', place: 'dinner', run: 'talk', face: 'proud', home: 1 },
      ],
      3: [
        { t: '새벽에 {아이}이/가 혼자 일어나 뛰고 왔다. 내가 알람을 끄고 나와 보니 벌써 신발을 신고 있었다.', place: 'door', run: 'walk', face: 'proud', light: 'dusk', home: 1 },
        { t: '“나 오래달리기 1등 했어.” {아이}은/는 먼저 들어와서 뒤에 오는 애들 물까지 떠다 줬다고 한다.', place: 'field', run: 'cheer', face: 'cheer', light: 'day' },
        { t: '체육 대회에서 {아이}이/가 네 경기를 다 뛰었다. 이튿날 반 애들은 다리를 절면서 왔는데 {아이}은/는 계단을 두 칸씩 올라갔다고 한다.', place: 'field', run: 'cheer', face: 'giggle', light: 'day' },
      ],
    },
    shown: [
      { t: '온 식구가 감기에 걸렸는데 {아이}만 멀쩡하다. 나한테 물을 떠다 주고 학교에 갔다.', place: 'living', run: 'walk', face: 'school', home: 1 },
      { t: '버스를 놓친 {아이}이/가 세 정거장을 뛰어서 버스보다 먼저 도착했다. “버스는 신호에 다 걸리더라.”', place: 'street', run: 'walk', face: 'proud', light: 'day' },
      { t: '밤늦게까지 시험공부를 한 이튿날에도 {아이}은/는 5교시에 안 졸았다. “우리 줄에서 눈 뜨고 있는 애가 나밖에 없었어.”', place: 'classroom', run: 'write', face: 'focus', st: [1, 2, 3] },
    ],
    last: [
      { t: '여섯 시에 일어났더니 {아이}이/가 벌써 운동장을 돌고 와서 물을 마시고 있었다. {언제} 때부터 뛰던 애라 고3이 되어서도 뛴다.', place: 'kitchen', run: 'rest', face: 'home', light: 'dusk', home: 1 },
      { t: '점심을 먹고 나면 고3 교실은 다 엎드려 잔다. {아이}은/는 그 시간에 운동장을 세 바퀴 돌고 와서 5교시를 듣는다고 한다. {언제} 때부터 뛰던 애다.', place: 'field', run: 'walk', face: 'focus', light: 'day' },
    ],
    fx: '피로-4',
    day: {
      title: '구청 달리기 대회 신청서',
      text: '운동장에서 늘 마주치는 달리기 모임 아저씨가 {아이}한테 구청 달리기 대회 신청서를 주셨다. {아이}은/는 대회는 떨린다면서도 신청서를 안 버리고 식탁에 올려놨다.',
      scene: { place: 'field', who: 'child', face: 'proud', light: 'dusk' },
      a: {
        name: '오래 버티게',
        say: '“대회는 안 나가도 돼. 지금처럼 뛰자.”',
        gain: '{아이}이/가 덜 지쳐요. 피곤함이 3 더 내려가요.',
        loss: '',
        then: '{아이}이/가 신청서를 반으로 접어서 재활용 통에 넣었다. 그러고는 운동화 끈을 묶더니 오늘은 열두 바퀴를 뛰겠다고 했다.',
        fx: '신뢰+3 스트레스-4',
        scene: { place: 'field', who: 'child', face: 'home', light: 'dusk' },
      },
      b: {
        name: '시합에 나가게',
        say: '“나가 보자. 내가 태워다 줄게.”',
        gain: '{아이} 의욕이 5 더 오르고, 가을 무대에서 덜 떨어요.',
        loss: '대신 {아이}이/가 조금 더 지쳐요. 피곤함이 2 올라가요.',
        then: '일요일 아침에 구청 운동장까지 태워다 줬다. {아이}은/는 마흔 명 가운데 열한 번째로 들어왔다. 숨도 다 안 돌아왔는데 다음 대회가 언제냐고 물었다.',
        fx: '의욕+6 신뢰+2 피로+4',
        scene: { place: 'field', who: 'child', face: 'cheer', light: 'day' },
      },
    },
  },
  read: {
    up: {
      1: [
        { t: '{아이}이/가 읽던 책을 화장실까지 들고 갔다. 밖에서 세 번을 불러도 “이 쪽만” 하고 안 나온다.', place: 'house:8', run: 'write', face: 'focus', home: 1 },
        { t: '{아이}이/가 도서관에서 빌린 책 다섯 권을 일주일 만에 다 읽고 돌려줬다. 작년에는 한 권을 빌려서 반도 못 읽었다.', place: 'library', run: 'write', face: 'proud', light: 'day' },
        { t: '국어 시간에 소설을 끝까지 읽어 온 사람이 {아이}뿐이었다. 선생님이 결말을 물으시자 반 애들이 말하지 말라고 소리를 질렀다고 한다.', place: 'classroom', run: 'write', face: 'shy', light: 'day' },
      ],
      3: [
        { t: '{아이}이/가 세 권짜리 소설을 3일 만에 다 읽었다. 끝이 마음에 안 든다면서 공책에 다시 써 놨다.', place: 'library', run: 'write', face: 'focus', light: 'day' },
        { t: '내가 회사에 낼 글을 {아이}이/가 읽어 보더니 두 줄을 지웠다. “같은 말을 두 번 했어.” 지우고 나니 훨씬 나았다.', place: 'living', run: 'talk', face: 'proud', home: 1 },
        { t: '학교 도서관에서 책을 제일 많이 빌린 사람으로 {아이} 이름이 붙었다. 사서 선생님이 새 책이 들어오면 {아이}한테 먼저 알려 주신단다.', place: 'library', run: 'cheer', face: 'shy', light: 'day' },
      ],
    },
    shown: [
      { t: '{아이}이/가 보험 약관을 나보다 먼저 다 읽었다. “{나}, 치과는 안 된다고 여기 적혀 있어.” 나는 그 줄을 못 봤다.', place: 'moments4:3', run: 'talk', face: 'proud', home: 1 },
      { t: '모둠에서 긴 글을 나눠 읽는데 {아이}이/가 제 몫을 10분 만에 끝내고 옆 사람 것까지 읽어 줬단다.', place: 'classroom', run: 'write', face: 'focus', light: 'day' },
      { t: '국어 모의고사에서 {아이}은/는 시간이 8분 남았다고 한다. 남은 시간에 답을 두 개 고쳤는데 하나는 처음 게 맞았다.', place: 'classroom', run: 'write', face: 'proud', light: 'day', st: [2, 3] },
    ],
    last: [
      { t: '{아이}이/가 수능 국어의 긴 글을 한 번만 읽고 바로 문제로 내려갔다. {언제} 때부터 책을 끼고 살던 애다.', place: 'desk', run: 'write', face: 'focus', light: 'night', home: 1 },
      { t: '국어 시간에 두 쪽짜리 글이 나왔는데 {아이}이/가 재미있다고 했다가 반 애들이 다 쳐다봤다고 한다. {언제} 때부터 책을 읽은 저녁이 {번}번이다.', place: 'classroom', run: 'write', face: 'giggle', light: 'day' },
    ],
    fx: '의욕+3',
    day: {
      title: '도서관 소식지에 실릴 글',
      text: '동네 도서관 사서 선생님이 소식지에 실을 책 소개를 {아이}한테 부탁하셨다. {아이}은/는 쓰는 건 귀찮다면서 벌써 첫 줄을 두 번 고쳐 썼다.',
      scene: { place: 'library', who: 'child', face: 'shy', light: 'day' },
      a: {
        name: '빨리 읽게',
        say: '“글은 안 써도 돼. 읽고 싶은 거 더 읽어.”',
        gain: '학교 시험에서 국어와 사회가 1점씩 더 나와요.',
        loss: '',
        then: '{아이}이/가 그날 저녁에 책 한 권을 더 끝냈다. 요즘은 두 시간이면 한 권을 읽는다.',
        fx: '의욕+4 신뢰+3',
        scene: { place: 'room', who: 'child', face: 'focus', light: 'night' },
      },
      b: {
        name: '쓰게',
        say: '“한번 써 봐. 내가 제일 먼저 읽을게.”',
        gain: '{아이}이/가 말을 잘하게 돼요. 달마다 조금씩 늘고, 면접에서 덜 막혀요.',
        loss: '',
        then: '소식지 셋째 쪽에 {아이} 이름이 실렸다. 책이 재미없었다는 말로 시작하는데 읽다 보면 그 책을 읽고 싶어진다. 내가 오려서 냉장고에 붙였다.',
        fx: '의욕+4 신뢰+2 피로+3',
        scene: { place: 'fridge', who: 'child', face: 'proud' },
      },
    },
  },
  dig: {
    up: {
      1: [
        { t: '{아이}이/가 달걀을 식초에 담가 놓고 3일 동안 들여다봤다. 껍데기가 없어진 달걀을 나한테 만져 보라고 했다.', place: 'kitchen', run: 'write', face: 'giggle', home: 1 },
        { t: '과학 시간에 불이 안 켜지던 꼬마전구를 {아이}이/가 켰다고 한다. “전선 속이 끊어져 있었어. 겉만 보면 멀쩡해.”', place: 'lab', run: 'cheer', face: 'proud', light: 'day' },
        { t: '{아이}이/가 라면 물 끓는 시간을 뚜껑 덮고 한 번, 열고 한 번 쟀다. 냉장고에 ‘덮으면 1분 10초 빠름’이라고 붙여 놨다.', place: 'kitchen', run: 'write', face: 'focus', home: 1 },
      ],
      3: [
        { t: '{아이}이/가 안 돌아가는 선풍기를 뜯어서 까맣게 탄 선을 찾아냈다. 고치지는 못했는데 왜 안 도는지는 이제 우리 식구가 다 안다.', place: 'living', run: 'write', face: 'focus', home: 1 },
        { t: '과학 선생님이 실험 준비를 {아이}한테 맡기셨다. {아이}은/는 다른 반이 할 실험까지 미리 다 해 봤다고 한다.', place: 'lab', run: 'write', face: 'proud', light: 'day' },
        { t: '세탁기에서 덜그럭 소리가 나는데 {아이}이/가 듣더니 거름망에 동전이 걸렸을 거라고 했다. 열어 보니 백 원짜리가 세 개 나왔다.', place: 'living', run: 'talk', face: 'proud', home: 1 },
      ],
    },
    shown: [
      { t: '인터넷이 느리다고 {아이}이/가 방마다 다니면서 속도를 적었다. 공유기를 신발장에서 꺼내 놓으니 내 방에서도 잘 된다.', place: 'living', run: 'write', face: 'focus', home: 1 },
      { t: '{아이}이/가 실험 보고서에 왜 틀리게 나왔는지까지 적어 냈다. 선생님이 그 쪽을 복사해서 반에 나눠 주셨다고 한다.', place: 'lab', run: 'write', face: 'shy', light: 'day' },
      { t: '과학 모의고사에서 {아이}이/가 표를 읽는 문제를 다 맞혔다. “우리 반에서 표는 내가 제일 많이 그려 봤을걸.”', place: 'classroom', run: 'write', face: 'proud', light: 'day', st: [2, 3] },
    ],
    last: [
      { t: '{아이}이/가 틀린 문제를 표로 만들어 책상 앞에 붙였다. 세 번 틀린 것만 빨간색이다. {언제} 때도 실험한 것을 저렇게 표로 그렸다.', place: 'desk', run: 'write', face: 'focus', light: 'night', home: 1 },
      { t: '과학 시험에 처음 보는 실험이 나왔는데 {아이}은/는 비슷한 걸 해 봤다고 한다. {언제} 때부터 실험한 저녁이 {번}번이다.', place: 'classroom', run: 'write', face: 'proud', light: 'day' },
    ],
    fx: '집중+3',
    day: {
      title: '다 쓴 실험 공책',
      text: '{아이}이/가 실험 공책 한 권을 끝까지 다 썼다. 과학관 선생님이 보시더니 청소년 탐구 대회에 이걸로 내 보라고 하셨단다. {아이}은/는 어려운 문제를 푸는 것도 재미있다고 한다.',
      scene: { place: 'lab', who: 'child', face: 'proud', light: 'day' },
      a: {
        name: '문제를 풀게',
        say: '“그럼 제일 어려운 문제 하나만 붙잡아 봐.”',
        gain: '학교 시험에서 수학도 1점 더 나와요.',
        loss: '',
        then: '{아이}이/가 한 문제를 4일 동안 붙들고 있었다. 밥 먹다가 일어나서 방으로 들어가더니 풀었다고 소리를 질렀다.',
        fx: '의욕+4 집중+3 피로+3',
        scene: { place: 'desk', who: 'child', face: 'cheer', light: 'night' },
      },
      b: {
        name: '탐구를 쓰게',
        say: '“공책에 적은 걸로 대회에 내 보자.”',
        gain: '대학 원서에 넣을 활동 기록이 늘어요.',
        loss: '',
        then: '보고서가 열네 쪽이 됐다. 상은 못 받았다. 심사한 선생님이 끝까지 읽은 보고서는 이것뿐이라고 뒷장에 적어 주셨다.',
        fx: '스스로+4 의욕+2 피로+4',
        scene: { place: 'desk', who: 'child', face: 'shy', light: 'night' },
      },
    },
  },
  make: {
    up: {
      1: [
        { t: '{아이}이/가 만든 15초짜리 영상을 할머니한테 보냈다. 할머니가 끄는 법을 몰라서 하루 종일 보셨단다.', place: 'living', run: 'phone', face: 'giggle' },
        { t: '{아이}이/가 택배 상자로 만든 집에 창문을 열두 개나 뚫었다. 버리지 말라고 지붕에 크게 적어 놨다.', place: 'living', run: 'write', face: 'focus', home: 1 },
        { t: '교실 뒤 게시판에 {아이} 그림이 붙었다. 다른 그림은 다 바뀌었는데 {아이} 것은 선생님이 한 달째 안 떼셨다고 한다.', place: 'classroom', run: 'cheer', face: 'shy', light: 'day' },
      ],
      3: [
        { t: '동네 분식집 사장님이 {아이}한테 메뉴판 그림을 부탁했다. 그림값은 2만 원이고 떡볶이는 앞으로 공짜란다.', place: 'snack', run: 'write', face: 'proud', light: 'day' },
        { t: '{아이}이/가 할머니 사진을 모아 3분짜리 영상을 만들었다. 할머니는 다 보시고 나서 한 번 더 틀어 달라고 하셨다.', place: 'living', run: 'talk', face: 'shy', home: 1 },
        { t: '올해 학교 축제 포스터는 {아이}이/가 그렸다. 학교에서 포스터에 그린 사람 이름을 적어 준 건 처음이라고 한다.', place: 'hallway', run: 'cheer', face: 'proud', light: 'day' },
      ],
    },
    shown: [
      { t: '{아이}이/가 반 티셔츠 그림을 맡았다. 밤 열한 시까지 세 장을 그려 놓고 셋 다 마음에 안 든다고 한다.', place: 'desk', run: 'write', face: 'focus', light: 'night', home: 1 },
      { t: '{아이}이/가 친구 생일에 영상을 만들어 줬다. 그 친구는 그날 쉬는 시간마다 그것만 봤다고 한다.', place: 'classroom', run: 'phone', face: 'giggle', light: 'day' },
      { t: '모둠 발표 자료를 {아이}이/가 혼자 다 만들었다. 힘들었겠다고 했더니 “남이 만든 거 고치는 게 더 힘들어” 한다.', place: 'classroom', run: 'write', face: 'focus', light: 'day' },
    ],
    last: [
      { t: '{아이}이/가 수능이 끝나면 만들 것을 공책에 적어 놨다. 열네 개다. 다 적고 나서는 그 공책을 서랍에 넣고 문제집을 폈다.', place: 'desk', run: 'write', face: 'focus', light: 'night', home: 1 },
      { t: '{아이}은/는 쉬는 시간 10분에 작은 그림을 하나 그리고 다시 문제를 푼다고 한다. {언제} 때부터 그리던 애라 문제집 귀퉁이마다 그림이 있다.', place: 'classroom', run: 'write', face: 'home', light: 'day' },
    ],
    fx: '의욕+4',
    day: {
      title: '반 애들이 돌려 본 영상',
      text: '{아이}이/가 만든 영상을 반 애들 스물여섯 명이 돌려 봤다. 다음 것도 만들어 달라는 애가 셋이다. {아이}은/는 저녁 내내 휴대폰을 봤다 내려놨다 한다.',
      scene: { place: 'room', who: 'child', face: 'shy', light: 'night' },
      a: {
        name: '혼자 만들게',
        say: '“만들고 싶은 거 만들어. 안 보여 줘도 돼.”',
        gain: '{아이} 집중력이 4 올라가요.',
        loss: '',
        then: '{아이}이/가 방문을 닫고 두 시간을 안 나왔다. 뭘 만드냐고 물으니 다 되면 보여 준다고 한다. 아직 안 보여 줬다.',
        fx: '집중+4 스트레스-4',
        scene: { place: 'room', who: 'child', face: 'focus', light: 'night' },
      },
      b: {
        name: '보여 주게',
        say: '“친구들한테 더 보여 줘.”',
        gain: '{아이} 친구 사이가 4 좋아지고, 가을 무대에서 훨씬 덜 떨어요.',
        loss: '',
        then: '두 번째 영상에는 반 애들이 둘 나온다. 애들이 대사를 외워서 따라 하고 다닌단다. {아이}은/는 재미없다는 댓글 하나를 열 번쯤 다시 읽었다.',
        fx: '친구+5 의욕+3 스트레스+3',
        scene: { place: 'classroom', who: 'child', face: 'giggle', light: 'day' },
      },
    },
  },
  mix: {
    up: {
      1: [
        { t: '놀이터에 처음 보는 애가 있었는데 10분 뒤에 {아이}이/가 그 애 자전거를 타고 있었다.', place: 'playground', run: 'cheer', face: 'cheer', light: 'day', st: [0] },
        { t: '새로 전학 온 애가 급식실에 혼자 앉아 있길래 {아이}이/가 식판을 들고 옆으로 갔다고 한다. 어제는 둘이 먹었고 오늘은 넷이 먹었다.', place: 'cafeteria', run: 'talk', face: 'giggle', light: 'day' },
        { t: '토요일에 {아이} 친구가 여섯 명이나 왔다. 신발이 현관에 다 안 들어가서 두 켤레는 문밖에 뒀다.', place: 'living', run: 'cheer', face: 'cheer', light: 'day', home: 1 },
      ],
      3: [
        { t: '{아이}은/는 반장 선거에 안 나갔는데 네 표가 나왔다. “나는 나 안 찍었어.” 넷이 누구인지 며칠째 찾고 있다.', place: 'classroom', run: 'cheer', face: 'startled', light: 'day' },
        { t: '{아이}이/가 감기로 하루 결석했는데 필기를 찍어 보낸 애가 다섯이다. 똑같은 수학 공책 사진이 다섯 장 왔다.', place: 'room', run: 'phone', face: 'giggle', home: 1 },
        { t: '학교에 갔더니 처음 보는 애들이 나한테 인사를 했다. “{이름} {나}시죠?” 세 명이 똑같이 물었다.', place: 'gate', who: 'me', run: 'walk', face: 'startled', light: 'day' },
      ],
    },
    shown: [
      { t: '{아이}이/가 버스에서 졸았는데 얼굴만 아는 옆 반 애가 깨워 줘서 제때 내렸다고 한다. {아이}은/는 그 애 이름을 모르는데 그 애는 {아이} 이름을 불렀다.', place: 'busStop', run: 'walk', face: 'startled', light: 'dusk' },
      { t: '싸운 애 둘이 {아이}한테 따로따로 전화를 했다. {아이}은/는 저녁을 먹다가 전화를 두 번 받더니 내일 셋이 떡볶이를 먹기로 했다고 한다.', place: 'dinner', run: 'phone', face: 'home', home: 1 },
      { t: '반 대항 경기에 나갈 사람을 {아이}이/가 제일 먼저 다 적었다. 반에서 누가 뭘 잘하는지 안 물어봐도 안다.', place: 'classroom', run: 'write', face: 'proud', light: 'day' },
    ],
    last: [
      { t: '수학 문제에 막힌 {아이}이/가 친구한테 전화를 걸더니 3분 만에 풀었다. 국어는 누구, 과학은 누구한테 물을지 다 정해 놨단다.', place: 'desk', run: 'phone', face: 'giggle', light: 'night', home: 1 },
      { t: '저녁 먹기 전에 {아이}이/가 고3 애들을 데리고 운동장을 한 바퀴 걷는다고 한다. 처음에는 둘이었는데 이제 아홉 명이 따라 걷는다.', place: 'field', run: 'walk', face: 'cheer', light: 'dusk' },
    ],
    fx: '스트레스-4',
    day: {
      title: '토요일마다 모이는 아이들',
      text: '{아이}이/가 토요일마다 애들을 불러 모은다. 지난주에는 여섯이었는데 이번 주에는 열 명이 온다. 그런데 {친구}은/는 둘이서만 놀던 때가 더 좋았다고 했단다.',
      scene: { place: 'playground', who: 'friend', face: 'cheer', light: 'day' },
      a: {
        name: '여럿이',
        say: '“다 같이 놀아. 먹을 건 내가 살게.”',
        gain: '친구 문제가 생겨도 덜 커져요.',
        loss: '',
        then: '열 명이 두 편으로 나눠서 해 질 때까지 놀았다. 치킨 세 마리가 10분 만에 없어졌다. {친구}은/는 먼저 집에 갔다고 한다.',
        fx: '친구+6 현금-6 피로+2',
        scene: { place: 'playground', who: 'friend', face: 'cheer', light: 'dusk' },
      },
      b: {
        name: '깊이',
        say: '“{친구}하고 둘이 노는 날도 만들어.”',
        gain: '{아이} 스트레스가 3 내려가고, 친구와 틀어져도 빨리 풀려요.',
        loss: '',
        then: '{아이}이/가 {친구}과/와 둘이 자전거를 타고 네 시간을 나갔다 왔다. 무슨 얘기를 했냐고 물었더니 비밀이라고 한다.',
        fx: '스트레스-5 친구+3 신뢰+2',
        scene: { place: 'riverBike', who: 'friend', face: 'giggle', light: 'day' },
      },
    },
  },
}
// 2단계 힘이 둘이 된 날 반 애들이 부르는 이름. 앞의 말은 왜 그렇게 부르는지다.
const giftNicks = {
  'run+read': ['새벽 운동장', '아침에 제일 먼저 나와서 뛰고 교실에 들어와 책을 읽어서'],
  'run+dig': ['초시계', '뛸 때마다 몇 초인지 재서 공책에 적어서'],
  'run+make': ['해설 위원', '애들 뛰는 것을 찍어서 해설까지 붙여 줘서'],
  'run+mix': ['주장', '공 하나만 들고 나가면 애들이 다 따라 나와서'],
  'read+dig': ['걸어 다니는 도감', '벌레든 별이든 이름을 물으면 바로 대답해 줘서'],
  'read+make': ['작가님', '지어낸 이야기를 만화로 그려서 반에 돌려서'],
  'read+mix': ['줄거리', '책을 안 읽은 애들한테 쉬는 시간마다 줄거리를 얘기해 줘서'],
  'dig+make': ['발명가', '고장 난 것을 뜯어서 다른 것으로 만들어 와서'],
  'dig+mix': ['수리점', '애들이 뭐가 고장 나면 다 들고 와서'],
  'make+mix': ['감독님', '애들을 불러 모아서 영상을 찍어서'],
}
