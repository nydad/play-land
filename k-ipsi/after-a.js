'use strict'
// 그 뒤(첫째 묶음). 자주 나오는 이야기 72개에서 고른 일이 두세 주 뒤 한 줄로 돌아온다. 규격은 affairs.js 맨 위 주석에 있다.
// 한 달 안에 뒷이야기가 오는 보기는 null 이다. 여러 번 겪는 고비는 두 번째 줄을 따로 두고 s.count 로 고른다.
Object.assign(afterBook, {
  // ── 초5 · 초6 ──
  'a-landlord-mid': [
    { t: '보증금을 올려 주느라 깬 적금 통장을 {아이}이/가 가져갔다. 빈 줄에 ‘집주인한테 빌려준 돈 150만 원’이라고 적었다. 받을 날은 ‘이사 가는 날’이다.', place: 'desk', who: 'child', face: 'proud', run: 'write' },
    { t: '아무한테나 허리를 숙이던 {아이}이/가 진짜 집주인을 만났다. “근데 월세는 왜 올리셨어요?” 집주인이 헛기침을 하더니 사과 세 알을 쥐여 주고 갔다.', place: 'street', who: 'me', face: 'home', run: 'talk', emote: '?' },
    {
      t: '보일러를 고치고 나니 {아이}이/가 뜨거운 물을 틀어 놓고 노래를 부른다. {짝}이/가 이번 달 가스 고지서를 욕실 문에 붙였다. 노래가 2절에서 뚝 끊겼다.',
      place: 'hallway', who: 'partner', face: 'startled', run: 'rest', emote: '돈', fx: '현금-2',
      slip: { t: '월세를 올려 줬는데도 뜨거운 물이 중간에 끊긴다. 머리에 거품을 얹은 {아이}이/가 “지금!” 하고 외치면 {짝}이/가 뛰어가 보일러를 껐다 켠다.', place: 'hallway', who: 'partner', face: 'startled', run: 'walk', emote: '땀' },
    },
  ],
  'a-chonghoe': [
    { t: '총무를 맡고 만든 통장에 회비가 들어온다. 보낸 사람이 ‘엄마’라고만 찍힌 게 네 건이다. 단톡방에 어느 집이냐고 물었더니 여섯 집이 손을 들었다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '?' },
    null,
    {
      t: '가위바위보에 져서 반 대표가 된 {이웃} 엄마가 나만 보면 “한 판 더요” 한다. 마트에서 만나 또 했는데 내가 졌다. 쌀 포대를 그 집 차까지 들어다 줬다.',
      place: 'store', who: 'moms', run: 'walk', emote: '땀',
      slip: { t: '회비 장부로 쓰려고 산 공책 첫 쪽에 {아이}이/가 가위, 바위, 보를 그려 놨다. 그 밑에 ‘{나} 패배’라고 적혀 있다. 간식비는 다음 쪽부터 적는다.', place: 'paper', who: 'me', face: 'giggle', run: 'write' },
    },
  ],
  'a-phone': [
    {
      t: '새 폰을 산 {아이}이/가 등굣길마다 전화를 건다. “{나}, 나 지금 신호등이야.” 우리 집 창문에서 보이는 신호등이다. 나는 창가에 서서 손을 흔든다.',
      place: 'street', who: 'child', face: 'school', run: 'phone',
      slip: { t: '변기에 빠졌던 폰을 {아이}은/는 아직도 두 손가락으로 집는다. 전화가 오면 스피커로 받고 손부터 씻는다. 그래서 {친구}이/가 하는 말을 온 식구가 듣는다.', place: 'living', who: 'me', face: 'uneasy', run: 'phone' },
    },
    { t: '중학교에 가면 폰을 사 준다고 했더니 {아이}이/가 입학식까지 남은 날을 세어 달력에 적었다. 육백칠십 일이다. 아침마다 하나씩 줄여서 나한테 읽어 준다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'write' },
    { t: '쉬는 시간이면 {아이} 폴더폰을 탁 닫아 보려고 애들이 줄을 선다. 맨 앞은 늘 {친구}이다. {아이}은/는 젤리 하나에 세 번씩 닫게 해 준다.', place: 'classroom', who: 'friend', face: 'giggle', run: 'talk', fx: '친구+1' },
  ],
  'a-chart': [
    { t: '배치표 맨 위 칸을 보던 {아이}이/가 물었다. “여기 간 사람은 초5 때 뭐 했어?” {짝}도 나도 몰라서 찾아봤다. 영상이 끝도 없이 나와서 셋이 열 시까지 봤다.', place: 'kitchenNight', who: 'family', face: 'focus', run: 'phone', light: 'night' },
    { t: '{짝}이/가 출장 간 날 아침에도 하트 자석이 한 칸 위에 가 있다. 올려놓는 사람이 {짝}인 줄만 알았다. 냉장고 앞에 {아이}이/가 밟고 올라간 의자가 있었다.', place: 'fridge', who: 'me', face: 'shy', run: 'rest', emote: '!', if: (s) => !on(s, 'jobless') },
    { t: '{이웃} 엄마가 우리 집 배치표를 보더니 하트 자석을 위로 두 칸 올려 줬다. “자석이 미끄러졌네요.” 가고 나서 내가 도로 내렸다.', place: 'fridge', who: 'moms', run: 'talk', emote: '땀' },
  ],
  'a-hand': [
    { t: '알림장은 이제 {짝}이/가 본다. 아침에 김밥 냄새가 나서 내가 물었다. “오늘 누구 생일이야?” {아이}이/가 소풍 배낭을 메다 말고 {짝}을/를 봤다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'walk', emote: '?', fx: '신뢰-1' },
    { t: '학교 앞에서 {짝}이/가 전화를 걸었다. “{아이}이/가 3반이야, 5반이야?” 4반이다. 그동안 알림장은 나만 봤다.', place: 'gate', who: 'partnerOnly', run: 'phone', emote: '?' },
  ],
  'f-cards': [
    { t: '박 부장이 {아이} 의사 명함을 들고 또 허리 얘기를 했다. {아이}이/가 종이에 적어 보냈다. ‘회의는 서서 하세요.’ 우리 부서는 이번 주부터 서서 회의한다.', place: 'meeting', who: 'boss', run: 'rest', emote: '땀' },
    { t: '만화가 {이름} 방문에 ‘마감 중’이라고 붙어 있다. 저녁 먹으라고 세 번을 불러도 안 나왔다. 들어가 보니 만화 마지막 칸에 내가 화난 얼굴로 서 있었다.', place: 'room', who: 'me', face: 'focus', run: 'write', light: 'night' },
    { t: '{아이}이/가 내 지갑에서 빈 명함을 꺼내 갔다. 직업 칸에 연필로 ‘수영 선수’라고 썼다가 지웠다. 지운 자국이 남은 채로 도로 넣어 줬다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
  ],
  'a-game-pay': [
    {
      t: '환불 서류에 할머니 전화번호를 적었더니 게임 회사 문자가 할머니께 간다. ‘용사님이 안 계셔서 마을이 위험해요.’ 할머니가 경찰에 전화해야 하냐고 물으셨다.',
      place: 'grandma', who: 'grandmaMe', run: 'phone', emote: '?',
      slip: { t: '할머니가 카드 비밀번호를 바꾸셨다. 은행 창구에서 “우리 {아이} 생일로 해 줘요” 하고 크게 말씀하셨다. 뒤에 서 있던 사람들까지 {아이} 생일을 알게 됐다.', place: 'bank', who: 'grandmaMe', run: 'talk', emote: '땀' },
    },
    { t: '게임값을 갚겠다고 {아이}이/가 빈 병을 모은다. 현관에 자루가 세 개다. 오늘 마트에 가져가서 천팔백 원을 받아 왔다. 갚을 돈은 아직 이십만 원이 넘는다.', place: 'door', who: 'child', face: 'home', run: 'walk', fx: '스스로+1' },
    { t: '할머니 전화가 오면 {아이}이/가 화장실에 들어가 물을 튼다. 카드값은 내가 몰래 메웠는데도 그런다. 할머니는 애가 배탈이 났냐고 물으셨다.', place: 'hallway', who: 'child', face: 'uneasy', run: 'walk', emote: '땀', fx: '스트레스+1' },
  ],
  'a-tv': [
    { t: '텔레비전을 판 자리에 놓은 책장이 {짝} 옷걸이가 됐다. 셔츠 다섯 장이 책을 가렸다. 야구가 있는 날이면 {짝}은/는 저녁을 국밥집에서 먹고 온다.', place: 'living', who: 'partnerOnly', run: 'walk', light: 'night', fx: '부부-1' },
    { t: '텔레비전이 안방으로 가니까 {아이}도 {짝}도 거기서 잠든다. 둘이 가로로 누워서 내 자리가 없다. 나는 사흘째 {아이} 침대에서 잔다.', place: 'room', who: 'meOnly', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night' },
    { t: '텔레비전을 덮은 식탁보에 구멍이 두 개 났다. 하나는 {아이} 눈높이, 하나는 {짝} 눈높이다. 둘 다 평일에 식탁보를 걷은 적은 없다고 했다.', place: 'living', who: 'partner', face: 'startled', run: 'rest', emote: '!' },
  ],
  'a-swim': [
    { t: '새벽에 줄을 서서 등록한 수영장에서 {아이}이/가 고개를 옆으로 기울이고 나왔다. 귀에 물이 들어갔단다. 얘기를 듣다 보니 내 고개도 같이 기울었다.', place: 'street', who: 'me', face: 'home', run: 'walk' },
    { t: '새벽 네 시에 {짝} 폰이 울렸다. 수영장 앞에서 만든 단톡방이다. ‘오늘 탁구 등록 줄 서실 분?’ {짝}이/가 눈을 감은 채 답을 쓰다가 도로 잠들었다.', place: 'dawn', who: 'partnerOnly', face: 'sleepy', run: 'phone', emote: 'zzz', light: 'night' },
    { t: '사설 수영장에서 혼자 나온 {아이}이/가 편의점에서 컵라면을 두 개 샀다. 하나는 {친구} 거란다. 물을 부어서 {친구}네 집까지 들고 가는 동안 다 불었다.', place: 'snack', who: 'child', face: 'home', run: 'walk', emote: '땀' },
  ],
  'a-search': [
    { t: '맥주잔에 꽂아 둔 장미가 바싹 말랐다. 버리려는데 {아이}이/가 잔을 뺏어 갔다. “{나} 다음에 또 화나면 써야 돼.” 4천 원짜리라 한 번만 쓰기는 아깝단다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'walk' },
    { t: '{아이}이/가 태블릿에 대고 물었다. “{나} 자는 척하는 거 아는 법.” 나는 소파에 누워 눈을 감고 다 들었다. 검색 기록을 서로 보여 준 뒤로는 숨기지도 않는다.', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '태블릿 비밀번호가 또 바뀌었다. 힌트는 ‘사진 안 찍는 사람’이다. {짝} 이름도 내 이름도 아니었다. 할머니 성함을 넣으니까 열렸다.', place: 'screen', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '!', fx: '신뢰-1' },
  ],
  'a-tablet-deal': [
    { t: '태블릿에 딸려 온 자전거는 두 번 탔는데 바람이 빠졌다. 수리점 사장님이 바퀴를 눌러 보셨다. “이건 고치는 값이 더 나와요.” 태블릿 값은 이달에도 나갔다.', place: 'street', who: 'me', face: 'sulky', run: 'walk', emote: '돈', fx: '현금-2' },
    {
      t: '돌려준 태블릿 회사에서 전화가 왔다. “{이름} 학생 캐릭터가 기다리고 있어요.” {아이}이/가 전화를 바꿔 달라더니 물었다. “그럼 밥은 누가 줘요?”',
      place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '?',
      slip: { t: '위약금을 내고 남은 풍선이 냉장고에서 떨어졌다. {짝}이/가 주워서 더 센 자석으로 붙였다. 옆에 건 달력에는 이제 도서관 책 돌려줄 날까지 적혀 있다.', place: 'fridge', who: 'couple', run: 'rest' },
    },
    { t: '{아이}이/가 문제집을 풀면서 입으로 폭죽 소리를 낸다. 태블릿 대신이란다. 맞으면 “펑”, 틀려도 “펑” 한다. 한 쪽을 다 풀자 목이 쉬었다.', place: 'desk', who: 'child', face: 'cheer', run: 'write', emote: '♪' },
  ],
  'a-green': [
    {
      t: '병원에 들렀다 온다고 한 날부터 박 부장이 내 건강을 챙긴다. 오늘은 책상에 홍삼을 올려놨다. “어디가 안 좋은지는 안 물을게.” 한 포를 뜯어 마셨다.',
      place: 'office', who: 'boss', run: 'rest', emote: '땀',
      slip: { t: '이가 아파서 오전에 병원에 간다고 했더니 박 부장이 달력을 봤다. “이번엔 어느 교문이야?” 깃발을 들다 들킨 다음부터 진짜 병원도 못 간다.', place: 'office', who: 'boss', run: 'talk', emote: '땀' },
    },
    { t: '3만 원을 받고 나 대신 깃발을 든 분을 시장에서 만났다. {아이}이/가 먼저 뛰어가 인사했다. 그분 이름을 {아이}은/는 알고 나는 몰랐다.', place: 'street', who: 'me', face: 'home', run: 'talk' },
    { t: '깃발을 한 번 들어 준 {짝}한테 봉사단 조끼가 따로 나왔다. 등에 이름도 박혀 있다. 다음 달 당번표에는 {짝} 이름이 세 번 들어갔다.', place: 'gate', who: 'partnerOnly', run: 'rest', emote: '땀', fx: '짝체력-1' },
  ],
  'a-teacher-call': [
    { t: '교문 앞에서 {아이}을/를 알아본 1학년이 달려왔다. 저번에 업어 준 애다. “오늘도 태워 줘요?” {아이}이/가 책가방을 나한테 넘기고 쪼그려 앉았다.', place: 'gate', who: 'me', face: 'shy', run: 'walk' },
    { t: '할머니가 {아이} 앞으로 파스를 한 상자 보내셨다. 애 셋을 업었으니 허리가 남아나겠냐고 하셨다. 한 명이라고 말씀드려도 안 믿으신다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
    { t: '깨진 창문값을 보내고 {아이} 알림장을 폈다. 1학년을 업어 줘서 기특하다는 선생님 글씨 밑에 연필로 한 줄이 있다. ‘{나}은/는 창문 얘기만 함.’', place: 'paper', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-2' },
  ],
  'a-cat': [
    null,
    { t: '청소 석 달을 못 채운 {아이}이/가 이번에는 거북이를 키우자고 발표했다. 이유는 하나다. ‘느려서 방이 더러운 걸 늦게 안다.’', place: 'living', who: 'me', face: 'home', run: 'talk' },
    { t: '{아이}이/가 내가 웃은 날마다 달력에 고양이를 그려 넣는다. 이번 주는 네 마리다. 오늘은 {짝}이/가 콩자반을 놓쳤을 때 웃은 것도 쳐줬다.', place: 'dinner', who: 'family', face: 'giggle', run: 'write' },
  ],
  'a-level-test': [
    { t: '대비반에서 사귄 애가 {아이}한테 전화를 했다. 둘이 서로 모르는 문제를 물었다. 둘 다 몰라서 게임 얘기만 하다 끊었다. 대비반은 한 달에 16만 원이다.', place: 'room', who: 'child', face: 'giggle', run: 'phone', light: 'night' },
    { t: '떨어진 걸 모르는 척하던 {아이}이/가 저녁을 먹다 말이 헛나왔다. “그 학원 떨어진… 아니, 자리 없는 데.” {짝}도 나도 못 들은 척 국만 떠먹었다.', place: 'dinner', who: 'family', face: 'startled', run: 'rest', emote: '땀' },
    {
      t: '레벨 테스트에 나온 중2 문제를 {짝}이/가 사흘째 붙들고 있다. 화장실까지 들고 들어갔다. {아이}이/가 문밖에서 물었다. “답 알려 줄까? 난 찾아봤는데.”',
      place: 'hallway', who: 'partner', face: 'giggle', run: 'talk',
      slip: { t: '7번 문제를 적은 냅킨이 분식집 벽에 붙었다. ‘푸시는 분 떡볶이 공짜.’ 지나갈 때마다 {아이}이/가 들여다본다. 아직 아무도 공짜로 못 먹었다.', place: 'snack', who: 'me', face: 'focus', run: 'rest', emote: '?' },
    },
  ],
  'a-quit-call': [
    { t: '학원을 그만둔 {아이}이/가 심심해서 의자 다리마다 양말을 신겨 놨다. 밥을 먹으러 앉던 {짝}이/가 의자째 쭉 미끄러졌다. “학원 다시 보낼까?”', place: 'kitchen', who: 'family', face: 'startled', run: 'down', emote: '!' },
    { t: '{아이}이/가 필통에 넣어 둔 ‘그만두겠습니다’ 종이를 옆자리 애들이 베껴 갔다. 최 실장이 전화했다. “세 명이 똑같이 읽고 끊었어요. 다 ‘개인 사정’이래요.”', place: 'academyDesk', who: 'choi', run: 'phone', emote: '땀' },
    { t: '학원을 뺀 요일마다 {아이}이/가 집에서 저녁을 먹는다. 가방을 빨려고 뒤집었더니 날짜가 지난 삼각김밥이 나왔다. “그거 이제 없어도 돼.”', place: 'kitchen', who: 'me', face: 'home', run: 'rest', fx: '신뢰+1' },
  ],
  'a-diamond': [
    { t: '할머니가 보내신 반찬통은 {짝}이/가 뚜껑부터 뒤집어 본다. 게임값 갚은 {아이}한테 또 돈을 넣어 보내셨을까 봐서다. 멸치볶음 밑에서 만 원짜리를 싼 비닐이 나왔다.', place: 'kitchen', who: 'couple', run: 'rest', emote: '돈' },
    { t: '게임값을 갚고 받은 돈으로 산 무릎 담요를 할머니가 안 덮으신다. 닳을까 봐 장롱에 넣어 두셨다. {아이}이/가 꺼내서 무릎에 덮어 드리고 왔다.', place: 'grandma', who: 'grandma', face: 'home', run: 'rest' },
  ],
  'f-knee': [
    { t: '월요일 반차를 세 번째 냈더니 박 부장이 물었다. “월요일마다 무슨 일 있어?” 할머니 무릎이 아프시다고 했다. 떡볶이 만드는 날이라는 말은 뺐다.', place: 'office', who: 'boss', run: 'talk', emote: '땀' },
    {
      t: '{아이}이/가 월요일 계란밥을 이제 안 태운다. 할머니가 전화로 다음 요리를 알려 주셨다. 오늘은 김치볶음밥이다. 통화 소리가 현관 밖까지 들렸다.',
      place: 'kitchen', who: 'child', face: 'focus', run: 'phone', fx: '스스로+2',
      slip: { t: '밥솥 뚜껑에 {아이} 글씨로 종이가 붙어 있다. ‘1. 물. 2. 물 넣었나 보기.’ 물 없이 밥을 안친 날 붙인 거다. 그 뒤로 밥은 안 망쳤다.', place: 'kitchen', who: 'me', face: 'home', run: 'phone' },
    },
    { t: '월요일 학원에서 돌아온 {아이}이/가 삼각김밥 비닐을 식탁에 폈다. 벌써 석 장째다. 곰국을 들고 오신 할머니가 그걸 보시고 냄비부터 불에 올리셨다.', place: 'kitchenNight', who: 'grandma', face: 'quiet', run: 'rest', light: 'night', fx: '스트레스+1' },
  ],
  'a-replay': [
    { t: '온라인 숙제를 같이 보기로 했는데 자꾸 내가 존다. {아이}이/가 영상을 멈춰 놓고 내가 깰 때까지 기다렸다. 화면 속 선생님은 입을 벌린 채였다.', place: 'screen', who: 'me', face: 'home', run: 'doze', emote: 'zzz', light: 'night' },
    { t: '학원 선생님이 수업을 시작할 때마다 물으신다. “집에서 영상 보고 온 사람?” {아이}만 손을 안 든다. 이번 주에 자리가 맨 앞줄로 바뀌었다.', place: 'academy', who: 'teacher', face: 'uneasy', run: 'write' },
    { t: '영상 여섯 개를 한꺼번에 트는 표가 학원에 퍼졌다. 최 실장이 사진을 보내왔다. ‘혹시 이 글씨 아세요?’ 맨 위에 {아이} 이름이 또박또박 적혀 있다.', place: 'chat', who: 'meOnly', face: 'startled', run: 'phone', emote: '!' },
  ],
  'a-level-again': [
    {
      t: '맨 아래 반에 들어간 {아이}이/가 반 이름을 다 알아 왔다. 새싹, 줄기, 잎, 열매. {아이}은/는 새싹이다. “열매 애들은 계단에서도 책 봐.”',
      place: 'academy', who: 'child', face: 'focus', run: 'walk',
      slip: { t: '떨어진 학원에서 또 문자가 왔다. ‘다음 시험은 5월입니다.’ {아이}이/가 나보다 먼저 보고 지웠다. 지웠다는 얘기는 양치하다가 거품을 문 채로 했다.', place: 'hallway', who: 'me', face: 'quiet', run: 'talk' },
    },
    { t: '시험 대신 늦잠을 잔 날, {짝}이/가 가계부에 ‘대비반 48만 원’을 빨간 펜으로 적어 놨다. 오늘도 그 쪽이 펴져 있다. {아이}이/가 덮어 놓고 학교에 갔다.', place: 'paper', who: 'child', face: 'quiet', run: 'walk', emote: '돈', fx: '부부-1' },
  ],
  'a-basic': [
    { t: '수학 보충 교실에 애가 한 명 늘었다. 축구하던 {친구}이/가 {아이}을/를 찾으러 왔다가 눌러앉았다. 선생님이 색종이를 한 장 더 꺼내셨다.', place: 'classroom', who: 'friend', face: 'home', run: 'write', fx: '친구+1' },
    { t: '{아이}이랑/랑 작년 문제집을 풀고 있는데 피자가 왔다. {아이}이/가 여덟 조각을 보더니 말했다. “여섯 개면 4분의 3이네.” 나한테 남은 4분의 1을 밀어 줬다.', place: 'dinner', who: 'me', face: 'proud', run: 'rest', emote: '반짝', fx: '수학+1' },
    { t: '담임 선생님이 수학 보충 안내문을 또 보내셨다. 이번에는 봉투에 넣어 풀로 붙이셨다. {아이}이/가 뜯지도 않고 학원 가방 맨 밑에 깔아 뒀다.', place: 'door', who: 'child', face: 'uneasy', run: 'walk' },
  ],
  'f-elevator': [
    { t: '학원 이름을 적어 둔 메모지를 {짝}이/가 장 볼 목록인 줄 알고 들고 나갔다. 마트에서 전화가 왔다. “수학, 논술은 알겠는데 ‘사고력’은 어느 코너야?”', place: 'store', who: 'partnerOnly', run: 'phone', emote: '?' },
    { t: '{이웃} 엄마가 저녁에 {아이}을/를 좀 보내 달라고 했다. {이웃}이/가 밥을 안 먹어서 앞에서 맛있게 먹어 주기만 하면 된단다. {아이}은/는 두 그릇을 먹고 왔다.', place: 'dinner', who: 'friend', face: 'cheer', run: 'rest' },
    { t: '{이웃}이/가 나를 보면 엘리베이터 열림 버튼부터 누른다. 오늘은 기차 두 대를 더 설명했다. 집에 와서 보니 장바구니 속 아이스크림이 다 녹았다.', place: 'elevator', who: 'meOnly', run: 'rest', emote: '땀' },
  ],
  'a-knock': [
    { t: '방문 앞에 작은 상이 하나 나왔다. ‘과일은 여기’라고 적혀 있다. 배를 깎아 올려놓고 돌아서는데 안에서 {아이} 목소리가 났다. “포크도요.”', place: 'shutDoor', who: 'meOnly', run: 'walk' },
    {
      t: '빨래를 넣어 주러 {아이} 방문을 열었더니 머리 위에서 딸랑 소리가 났다. 문에 종이 달려 있었다. “두드리고 기다리라니까.” {아이}은/는 돌아보지도 않았다.',
      place: 'room', who: 'me', face: 'sulky', run: 'rest', emote: '!', fx: '신뢰-1',
      slip: { t: '결혼기념일에 달았던 풍선 셋이 쪼그라들어 바닥에 내려왔다. 우리 얼굴이 다 주름졌다. {아이}이/가 말했다. “내년 건 {친구}네 집에서 만들 거야.”', place: 'living', who: 'me', face: 'home', run: 'talk' },
    },
    { t: '안방 문에 붙인 노크 종이를 {짝}이/가 제일 잘 지킨다. 자기 방인데도 두 번 두드리고 서 있다. 안에서 내가 말했다. “지금 아무도 없는데요.”', place: 'hallway', who: 'couple', face: 'giggle', run: 'rest', emote: '♪' },
  ],
  'a-phone-rule': [
    { t: '밥상 벌금 저금통을 흔들어 보던 {짝}이/가 일부러 폰을 꺼냈다. “두 번만 더 걸리면 치킨 한 마리야.” {아이}이/가 천 원을 받고 한 번 더 하라고 했다.', place: 'dinner', who: 'family', face: 'giggle', run: 'phone', emote: '돈' },
    { t: '밥상 규칙이 없어지고 저녁마다 셋이 저마다 폰을 본다. 오늘은 타는 냄새가 나고서야 다 같이 고개를 들었다. 국 냄비 바닥이 새까맸다.', place: 'dinner', who: 'family', face: 'startled', run: 'phone', emote: '!' },
    { t: '저녁마다 폰을 서랍에 넣었더니 {이웃} 엄마가 벨을 눌렀다. 일곱 시만 되면 내가 답이 없어서 와 봤다고 했다. 숟가락을 하나 더 놓고 같이 먹었다.', place: 'dinner', who: 'moms', run: 'talk' },
  ],
  'a-red': [
    { t: '단톡방을 보던 {아이}이/가 밤 열 시에 방에서 나왔다. “내일은 다 줄무늬래.” 온 집을 뒤져도 줄무늬는 내 잠옷뿐이었다. 이튿날 {아이}이/가 소매를 접고 나갔다.', place: 'roomDay', who: 'me', face: 'startled', run: 'walk', emote: '땀' },
    { t: '{친구}이/가 저녁마다 전해 주는 소식에 급식 말고 다른 게 섞였다. “그리고 {아이} 오늘 코피 났어요.” 방에 가 보니 휴지로 코를 막고 만화를 보고 있었다.', place: 'room', who: 'me', face: 'home', run: 'rest', light: 'night' },
    { t: '놀러 온 {친구}이/가 냉장고에 붙은 단체 사진을 보고 말했다. “너 파란색이라서 선생님이 가운데 서라고 하셨잖아.” {아이}이/가 사진을 떼어 제 방으로 가져갔다.', place: 'fridge', who: 'friend', face: 'shy', run: 'talk' },
  ],
  'a-chongmu': [
    { t: '내 돈 5천 원으로 채운 간식비가 장부에서 안 맞는다. 스물두 집이 냈는데 받은 돈은 스물세 집 치다. {이웃} 엄마가 물었다. “한 집이 두 번 냈나 봐요?”', place: 'cafeteria', who: 'moms', run: 'talk', emote: '욱' },
    { t: '{이웃} 엄마가 덜 낸 간식비 천 원이 오늘 왔다. 놀이터에서 {이웃}이/가 백 원짜리 열 개를 세어 줬다. “엄마가 창피해서 못 오겠대요.”', place: 'playground', who: 'meOnly', run: 'rest', emote: '돈' },
    { t: '{이웃} 엄마한테서 밤에 문자가 왔다. ‘안 주무시면 잠깐 걸을래요?’ 간식비 때문에 전화한 날부터 세 번째다. 둘이 동네를 네 바퀴 돌고 들어왔다.', place: 'street', who: 'moms', run: 'walk', light: 'night', fx: '정보+1 체력-1' },
  ],
  'a-basic-again': [
    { t: '늦어도 된다고 한 뒤에 {아이}이/가 수학 시간에 손을 들었다. 답이 아니라 모르겠다는 말을 하려고 든 거였다. 선생님이 칠판을 지우고 처음부터 다시 쓰셨다.', place: 'classroom', who: 'teacher', face: 'focus', run: 'write' },
    { t: '분수로 채운 방학 계획표 맨 밑에 {아이}이/가 작게 써 놓은 게 있다. ‘{친구} 만나기(되면).’ 그 줄에만 동그라미가 하나도 없다.', place: 'paper', who: 'child', face: 'quiet', run: 'write', fx: '친구-2' },
    { t: '‘잘하는 것’ 종이에 적은 대로 {아이}이/가 토요일 점심을 맡았다. 라면 세 그릇의 국물 높이가 똑같았다. 안 물었는데 먼저 말해 줬다. “수학은 40점.”', place: 'kitchen', who: 'me', face: 'home', run: 'rest' },
  ],
  'a-chuseok': [
    {
      t: '추석에 “거의 다 했어요” 했더니 사촌이 모르는 문제가 나올 때마다 {아이}을/를 바꿔 달라고 전화한다. {아이}은/는 저녁 일곱 시에 이불을 쓰고 자는 척했다.',
      place: 'room', who: 'child', face: 'uneasy', run: 'sleep', emote: '땀',
      slip: { t: '할머니가 전화하시면 {아이}이/가 폰을 받아 방으로 들어간다. “할머니는 추석에 내 편 들어 줬잖아.” 그 말만 하고 문을 닫았다. 나는 웃음소리를 문밖에서 들었다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'phone' },
    },
    { t: '추석에 {아이}이/가 전을 잘 부쳤더니 큰어머니한테서 전화가 왔다. “다음 제사 때는 애 먼저 보내.” {아이}은/는 앞치마부터 사 달라고 했다.', place: 'kitchen', who: 'me', face: 'proud', run: 'phone' },
    { t: '추석에 다 같이 모른다고 한 인수분해를 {짝}이/가 찾아봤다. 밤 열두 시에 나를 흔들어 깨웠다. “우리 이거 배웠어. 둘 다 까먹은 거야.”', place: 'living', who: 'couple', face: 'sleepy', run: 'talk', emote: '!', light: 'night' },
  ],
  'a-bill': [
    { t: '예비 중1 반은 밤 아홉 시에 끝난다. {아이}이/가 안전벨트를 매다가 잠들었다. {짝}이/가 빨간불에 설 때마다 라디오 소리를 한 칸씩 줄였다.', place: 'carBack', who: 'partner', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night', fx: '피로+1' },
    { t: '서랍에 넣은 예비 중1 반 전단지가 식탁 유리 밑에 와 있다. ‘마감 임박’에 {짝}이/가 볼펜으로 밑줄을 그어 놨다. 나는 그 위에 국그릇을 올려놓고 먹었다.', place: 'dinner', who: 'couple', face: 'quiet', run: 'rest' },
    { t: '수업 하나를 뺀 저녁이라 {아이}이/가 거실에 엎드려 만화를 그린다. {짝}이/가 지나가면서 물었다. “얘 오늘 학원 없어?” 지난주에도 물은 말이다.', place: 'living', who: 'family', face: 'home', run: 'write' },
  ],
  'f-healthy': [
    { t: '{이웃} 엄마 접시가 이번에는 약과를 담고 왔다. 이제 우리가 보낼 차례인데 냉장고에 아무것도 없다. {짝}이/가 빈 접시를 안고 마트로 뛰어갔다.', place: 'door', who: 'couple', run: 'walk', emote: '땀', light: 'night' },
    { t: '{이웃} 엄마가 한 “건강하잖아요”를 곱씹던 {짝}이/가 아침마다 {아이}이랑/랑 줄넘기를 한다. 사흘 만에 {짝}만 몸살이 났다. {아이}은/는 건강하다.', place: 'playground', who: 'partner', face: 'cheer', run: 'cheer' },
    { t: '{아이}이/가 {이웃}한테 영재원 문제를 하나 얻어 왔다. 둘이 거실 바닥에 엎드려 밤까지 풀었다. 답이 서로 달라서 {이웃} 엄마가 데리러 와도 안 일어났다.', place: 'living', who: 'friend', face: 'focus', run: 'write', light: 'night' },
  ],
  'a-lie-gift': [
    { t: '수학책 일곱 권을 돌려 드리려고 했더니 큰어머니가 안 받겠다고 하셨다. “그거 오면 우리 애가 또 봐야 돼.” 상자는 {아이} 책상 밑에서 발 받침이 됐다.', place: 'desk', who: 'child', face: 'home', run: 'rest' },
    { t: '거실 책장에 꽂아 둔 고등학교 수학책을 할머니가 사진으로 찍어 가셨다. 밤에 큰아버지가 전화하셨다. “{아이}이/가 그걸 벌써 다 뗐다며?”', place: 'living', who: 'me', face: 'startled', run: 'phone', emote: '땀', light: 'night' },
  ],
  'a-graduation': [
    { t: '졸업식 날 산 우산이 벌써 없다. 비를 맞고 들어온 {아이}이/가 중학교에서 새로 만난 애한테 빌려줬다고 했다. “이름은 내일 물어볼게.”', place: 'door', who: 'me', face: 'home', run: 'walk', light: 'rain', fx: '친구+2', w: 4 },
    {
      t: '길에서 할머니를 본 {친구}이/가 뛰어왔다. “할머니, 중학교에는 급식상이 없대요!” 졸업식 날 고기를 싸 주신 할머니가 이번에는 붕어빵을 봉지째 쥐여 주셨다.',
      place: 'street', who: 'grandma', face: 'giggle', run: 'talk', w: 3,
      slip: { t: '졸업식 고깃값 절반을 할머니가 내신 걸 {짝}이/가 뒤늦게 알았다. 밤에 할머니 통장으로 그만큼 보내 드렸다. 아침에 보니 돈이 그대로 돌아와 있었다.', place: 'kitchenNight', who: 'couple', run: 'phone', emote: '돈', light: 'night' },
    },
    { t: '나중에 나한테도 상을 준다던 {아이}이/가 공책을 찢어 왔다. ‘안 따라온 상. 위 사람은 졸업식 날 친구들이랑 놀 때 따라오지 않았습니다.’', place: 'living', who: 'me', face: 'shy', run: 'rest', emote: '♥', fx: '신뢰+2' },
  ],
  // ── 중학교 ──
  'a-bus': [
    {
      t: '학교 앞 분식집 사장님이 {아이} 앞에서 나한테 물으셨다. “저번에 버스 뒤에 바짝 붙어 오신 분이죠?” {아이}이/가 어묵을 든 채 나를 쳐다봤다.',
      place: 'snack', who: 'me', face: 'startled', run: 'rest', emote: '땀', w: 3,
      slip: { t: '차 열쇠는 요즘 {아이}이/가 갖고 있다. 버스를 따라간 벌이다. 장 보러 간다고 말해야 내주고, 돌아오면 학교 쪽으로 갔는지 묻는다.', place: 'door', who: 'me', face: 'sulky', run: 'rest', w: 3 },
    },
    { t: '중학교 가는 버스가 안 와서 {아이}이/가 {친구}이랑/랑 네 정거장을 걸어갔다. 전에 둘이 와 본 길이라 분식집 간판이 보이자 둘 다 뛰었단다.', place: 'street', who: 'friend', face: 'school', run: 'walk', w: 3 },
  ],
  'f-junior': [
    { t: '일찍 들어갔더니 {아이}이/가 국을 뜨다 말고 나를 봤다. 상에 수저가 두 벌뿐이다. 후배 일을 해 주느라 약속을 어긴 날부터 내 것은 안 놓았단다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1' },
    { t: '팀장이 된 후배가 다섯 시에 내 자리로 왔다. “선배, 이건 내일 아침에 주셔도 돼요.” 여섯 시 오 분 전에는 이제 안 온다. 그 대신 다섯 시마다 온다.', place: 'office', who: 'meOnly', run: 'talk', emote: '땀' },
    { t: '옆 팀 팀장이 되고 처음으로 밤 열 시에 들어갔다. 식탁에 {아이}이/가 쓴 종이가 있었다. ‘22만 원어치 늦었음.’ 접시로 덮어 둔 국은 아직 미지근했다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
  ],
  'f-date': [
    { t: '용돈을 당겨 쓴 {아이}이/가 보름째 지갑을 안 연다. 학교까지 걸어 다니고 편의점 앞은 빨리 지나간다. {그애}이랑/랑 찍은 네 컷 사진은 폰 뒤에 끼워 놨다.', place: 'street', who: 'child', face: 'school', run: 'walk' },
    { t: '데이트할 돈을 다 모은 {아이}이/가 아직도 팔 물건을 찾는다. 부엌에서 와플 기계를 들고 나왔다. “이거 두 번밖에 안 썼지?” 나는 세 번 썼다고 했다.', place: 'kitchen', who: 'me', face: 'cheer', run: 'walk', emote: '돈' },
    { t: '도서관 앞 공원에 들렀다 온 {아이}이/가 {짝}한테 사진을 보여 줬다. 자판기가 있던 자리에 화분만 있다. “의자는 그대로더라.” {짝}이/가 사진을 오래 봤다.', place: 'living', who: 'partner', face: 'home', run: 'phone', fx: '짝신뢰+1' },
  ],
  'f-gloves': [
    { t: '{아이}이/가 새로 산 장갑은 두 짝 크기가 다르다. {그애}이랑/랑 한 짝씩 바꿔 꼈단다. {짝}이/가 그걸 보더니 저녁에 산책을 가자고 했다. 장갑은 한 켤레만 들고 나왔다.', place: 'door', who: 'family', face: 'shy', run: 'rest' },
    { t: '{아이}이/가 버스 타는 정류장을 바꿨다. 내가 큰 소리로 이름을 부른 데서는 안 탄다. 한 정거장을 더 걸어 다니느라 손이 빨갛게 얼어서 들어온다.', place: 'busStop', who: 'child', face: 'sulky', run: 'walk', fx: '신뢰-1' },
    { t: '플래시가 터진 사진을 {짝}이/가 안 지웠다. 내 콧구멍을 잘라 냈더니 구석에 장갑 낀 손 두 개가 남았다. {아이}한테는 아직 말을 못 했다.', place: 'living', who: 'couple', face: 'startled', run: 'phone', emote: '!' },
  ],
  'c-vac': [
    { t: '특강 선생님이 앞 단원을 안 배운 사람이 있냐고 또 물었다. 이번에는 {아이}이/가 손을 들었다. 그러자 뒤에서 여섯 명이 따라 들었다.', place: 'academy', who: 'teacher', face: 'focus', run: 'write', fx: '수학+1' },
    { t: '방학 내내 놀기로 한 {아이}이/가 귤껍질로 코끼리를 만들었다. 식탁에 열한 마리가 줄을 섰다. {짝}이/가 하나를 들고 물었다. “이건 고1 수학 어디에 나와?”', place: 'kitchen', who: 'partner', face: 'giggle', run: 'rest', emote: '?' },
    { t: '집에서 가르친다고 했더니 내가 {아이}한테 숙제를 받는다. 두 문제인데 하나를 못 풀었다. 빨간 펜으로 ‘다시’라고 쓴 공책이 내 베개 위에 있었다.', place: 'roomDay', who: 'meOnly', face: 'uneasy', run: 'write', emote: '땀' },
  ],
  'f-hangup': [
    {
      t: '{그애}한테 한 번 인사했더니 통화가 끝날 때마다 {아이}이/가 나를 부른다. “{그애}이/가 안녕히 주무시래.” 밤 열두 시에 일어나 “그래” 하고 도로 눕는다.',
      place: 'hallway', who: 'me', face: 'shy', run: 'phone', emote: 'zzz', light: 'night',
      slip: { t: '{아이} 방 쓰레기통에서 편지지가 나왔다. 다섯 장 다 첫 줄에 ‘{그애}에게’라고만 쓰여 있다. 통화 소리가 안 나던 밤마다 쓴 모양이다. 도로 구겨서 넣어 뒀다.', place: 'room', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
    },
    {
      t: '아침 6시 반마다 울리는 {그애} 전화에 {짝}이/가 제일 먼저 깬다. 이왕 깼으니 밥을 한단다. {아이}이/가 전화기에 대고 말했다. “우리 집 아침은 카레래.”',
      place: 'kitchen', who: 'partner', face: 'sleepy', run: 'phone', light: 'dusk',
      slip: { t: '밤 열한 시에 끊기로 한 {그애} 전화가 이제는 안 온다. {아이}이/가 그 시간에 부엌에 나와 물을 마신다. 폰은 식탁에 엎어 놓고 들어갔다.', place: 'kitchenNight', who: 'child', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '의욕-1' },
    },
    {
      t: '{그애}이/가 주말 공부를 하러 오면서 참외를 사 왔다. {아이}이/가 깎겠다고 나섰다. 먹을 것보다 껍질에 붙은 게 더 많았다. 문제집은 두 쪽을 풀었다.',
      place: 'kitchen', who: 'crush', face: 'shy', run: 'rest',
      slip: { t: '{그애}이/가 안 먹고 간 딸기가 물러서 {아이}이/가 잼을 만들었다. 설탕을 너무 넣어 딱딱해졌다. 병에 {그애} 이름을 쓰려다가 뚜껑만 닫았다.', place: 'kitchen', who: 'child', face: 'quiet', run: 'write', w: 2 },
    },
  ],
  'c-ask': [
    { t: '언덕만 보고 학교를 지우던 {아이}이/가 먼저 고등학교 얘기를 꺼냈다. 급식 사진을 여덟 장 모아 왔다. 맨 밑에는 집에서 걸어가는 시간도 적어 놨다.', place: 'screen', who: 'me', face: 'focus', run: 'talk', fx: '의욕+1' },
    { t: '내신을 보고 고르라고 했더니 {아이}이/가 학교마다 표를 만들어 왔다. 1등급 칸은 비었고 언덕 칸만 꽉 찼다. 내가 말한 학교에는 산이 그려져 있다.', place: 'paper', who: 'me', face: 'sulky', run: 'write' },
  ],
  'f-bothmoms': [
    { t: '방학이라 학교에서도 못 만나게 된 {아이}이/가 도서관에 간다고 나갔다. 저녁에 {그애} 엄마한테서 문자가 왔다. ‘저희 애도 오늘 도서관이래요.’', place: 'chat', who: 'meOnly', run: 'phone', emote: '!' },
    { t: '{그애}네 우산을 {아이}이/가 아직 안 돌려줬다. 우산이 있어야 {그애} 집 앞에 갈 일이 생긴단다. 장마도 끝났는데 신발장에 세 개가 그대로 서 있다.', place: 'door', who: 'me', face: 'shy', run: 'rest' },
    { t: '{아이}이/가 물었다. “{그애} 엄마도 그날 치과 다녀왔대. 둘이 같은 치과야?” 커피를 마시고 온 날 얘기다. 나는 어금니를 만지면서 그렇다고 했다.', place: 'kitchen', who: 'me', face: 'uneasy', run: 'talk', emote: '땀' },
  ],
  'c-office': [
    { t: '방 좀 치우라고 했더니 {아이}이/가 문틈으로 대답했다. “네, 부장님.” 하루 종일 회사에 따라와서 배워 간 말이다. 방은 그대로다.', place: 'peek', who: 'me', face: 'giggle', run: 'rest' },
    { t: '직장 따라가기 숙제에 선생님이 빨간 펜으로 적어 주셨다. ‘과자 말고 {나} 얘기도 궁금해요.’ {아이}이/가 부엌까지 따라와 물었다. “회사에서 진짜 뭐 해?”', place: 'kitchen', who: 'me', face: 'home', run: 'write', emote: '?', fx: '신뢰+1' },
    { t: '박 부장이 {아이}한테 문화상품권을 보냈다. 토요일 영수증을 찾아낸 값이란다. {아이}은/는 재미가 들려서 우리 집 카드 영수증까지 펴 놓고 나를 불렀다.', place: 'dinner', who: 'me', face: 'focus', run: 'rest', emote: '돈' },
  ],
  'f-trains': [
    { t: '{이웃} 엄마가 도로 안고 올라간 기차 서른한 대를 거실에 줄 세워 놨다고 했다. “아침마다 맨 앞 기차가 바뀌어 있어요.” {이웃}한테는 아직 아는 척을 안 했단다.', place: 'living', who: 'moms', run: 'talk' },
    { t: '{이웃}이/가 저녁마다 우리 집 앞에 와서 {아이} 이름을 부른다. 창고에 맡긴 기차를 보러 온 거다. {아이}이/가 신발을 꺾어 신고 창고 열쇠를 들고 나갔다.', place: 'door', who: 'friend', face: 'home', run: 'walk', light: 'night' },
    { t: '{이웃} 가방에 바퀴가 하나 빠진 기차가 매달려 있다. 빠진 자리에는 단추를 끼웠다. 고등학교에 가면 다 잊는다고 말한 나를 보자 가방을 뒤로 돌렸다.', place: 'elevator', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
  ],
  'c-office2': [
    { t: '박 부장 옆자리에 중2가 앉아 있다. 그 학교에서 진짜로 직장 따라가기 숙제를 내 줬다. 박 부장은 온종일 존댓말을 썼고, 중2는 “왜”를 두 번만 했다.', place: 'office', who: 'boss', run: 'rest' },
    { t: '박 부장이 점심때 내 옆에 앉았다. “안 묻고 기다렸더니 사흘째 말이 없는데?” 비결이 있는 척한 사람은 나다. 나는 국물만 자꾸 떠먹었다.', place: 'cafeteria', who: 'boss', run: 'talk', emote: '땀' },
  ],
  'f-apprentice': [
    { t: '{단짝}이/가 집에서 만든 제육볶음 사진을 보냈다. 새까맣다. ‘휙이 너무 셌나 봐요.’ {아이}이/가 전화를 걸어서 간장 넣는 소리를 입으로 들려줬다.', place: 'chat', who: 'friend', face: 'giggle', run: 'phone' },
    { t: '{단짝}이/가 제육볶음을 또 해 주러 온다고 한다. 탄 걸 먹을 만하다고 한 사람은 {아이}이다. {아이}이/가 귓속말로 말했다. “우리 밥 먼저 먹고 있자.”', place: 'kitchen', who: 'me', face: 'uneasy', run: 'talk', emote: '땀' },
    { t: '{단짝}은/는 밥을 먹으러 와도 이제 부엌에 안 들어온다. 내가 프라이팬을 뺏은 날부터다. {아이}이/가 앞치마를 돌려주러 갔다가 도로 들고 왔다.', place: 'dinner', who: 'friend', face: 'quiet', run: 'rest', fx: '친구-1' },
  ],
  // ── 고등학교 ──
  'f-dinnerguest': [
    { t: '{아이}이/가 계란말이 하는 법을 물었다. {그애}이/가 우리 집에서 다섯 개를 먹고 간 뒤다. 네 줄을 말아서 세 줄이 터졌다. 안 터진 것만 통에 담아 갔다.', place: 'kitchen', who: 'me', face: 'focus', run: 'rest' },
    { t: '{아이}이/가 웃기 전에 입부터 막는다. 먼저 웃는 버릇이 좋다고 {그애}이/가 온 식구 앞에서 말한 탓이다. 저녁 내내 참느라 귀까지 빨개졌다.', place: 'dinner', who: 'me', face: 'shy', run: 'rest', emote: '!' },
    { t: '앨범에서 빨간 대야 사진이 없어졌다. {아이}이/가 {그애}이랑/랑 맞바꿨단다. 그 자리에 모르는 아기가 다른 빨간 대야에 앉아 있다.', place: 'living', who: 'me', face: 'shy', run: 'rest' },
  ],
  'f-twostops': [
    { t: '{아이}이/가 또 걸어서 왔다. 이번에는 {그애}이랑/랑 얘기하다가 내릴 데를 세 정거장이나 지나쳤다고 한다. 발뒤꿈치가 까졌는데 아프다는 말은 안 했다.', place: 'door', who: 'me', face: 'shy', run: 'walk' },
    { t: '{아이}이/가 요즘도 가끔 두 정거장 먼저 내린다. 벨을 잘못 누른 건 아니라고 한다. 걸어오면서 나한테 전화를 했다. “그냥. 심심해서.”', place: 'wayHome', who: 'child', face: 'home', run: 'phone', fx: '신뢰+1' },
    { t: '차는 됐고 버스만 타겠다는 {아이}이/가 보름 만에 샴푸 한 통을 다 썼다. {짝}이/가 빈 통을 거꾸로 흔들었다. “태워다 주는 게 더 싸겠다.”', place: 'hallway', who: 'partner', face: 'shy', run: 'walk' },
  ],
  'c-drawer': [
    { t: '냄비 받침으로 쓰던 자사고 책자가 없어졌다. 며칠 뒤에 {짝} 서랍에서 봤다. 뚝배기 자국이 난 표지를 비닐에 넣어 뒀다. 나는 서랍을 도로 닫았다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
    { t: '책자를 버린 {짝}이/가 이번에는 {아이} 학교 홈페이지를 본다. 급식표를 내리다가 물었다. “너희 학교 목요일마다 고기 나와?” 입학하고 처음 묻는 말이었다.', place: 'living', who: 'partner', face: 'home', run: 'phone', emote: '?', fx: '짝신뢰+1' },
  ],
  'c-mistake': [
    { t: '지하 주차장에 들어가면 {아이}이/가 먼저 내린다. 저번에 긁은 기둥을 등지고 서서 두 손을 까딱거린다. “더, 더, 스톱.” 고친 값 28만 원이 아직 아깝단다.', place: 'carFront', who: 'me', face: 'focus', run: 'rest' },
    { t: '주차랑 시험이 같냐고 우겼더니 {아이}이/가 방문에 표를 붙였다. ‘이번 달 실수. {이름} 두 문제, {나} 기둥 하나.’ 점수로는 아직 내가 이기고 있다.', place: 'shutDoor', who: 'meOnly', run: 'rest' },
  ],
  'd-lasttrip': [
    { t: '강릉에서 {아이}이/가 고스톱으로 딴 4만 원이 문제집 세 권이 됐다. 첫 장마다 ‘{다른부모} 협찬’이라고 적혀 있다. {짝}이/가 그걸 보고 웃다가 말았다.', place: 'desk', who: 'partner', face: 'focus', run: 'write' },
    { t: '바다에 다녀온 신발에서 아직도 모래가 나온다. {아이}이/가 학원 앞에서 신발을 털다가 조개껍데기를 하나 찾았다. 그걸 필통에 넣고 들어갔다.', place: 'street', who: 'child', face: 'home', run: 'walk' },
    { t: '전화를 걸었더니 {아이} 주머니에서 내 목소리가 났다. “올해 11월 20일, 강릉.” 여행 가자고 한 말을 녹음해서 벨소리로 해 놨다. 마트 계산대 앞이었다.', place: 'store', who: 'me', face: 'giggle', run: 'phone', emote: '!' },
  ],
  'd-grade-lie': [
    { t: '내가 등급을 고쳐 쓴 단톡방에 2반 엄마가 차 안에서 먹는 김밥 사진을 올렸다. ‘학원 앞 세 번째 차예요. 오실 분?’ 나는 다섯 번째 차에 앉아 있었다.', place: 'carsNight', who: 'meOnly', run: 'phone', light: 'night', fx: '정보+1' },
    null,
    { t: '지운 메시지 때문에 걱정하던 반장 엄마를 마트에서 만났다. 내 손을 꼭 잡고 말했다. “힘들면 언제든 말해요.” 나는 수박을 안은 채로 고개를 끄덕였다.', place: 'store', who: 'moms', run: 'talk', emote: '땀' },
  ],
  'd-myplan-june': [
    { t: '세 줄짜리 새 계획표에 줄이 하나 그어졌다. ‘열두 시 반’이 ‘한 시’로 바뀌었다. {아이}이/가 먼저 들고 와서 말했다. “어긴 게 아니라 고친 거야.”', place: 'desk', who: 'me', face: 'home', run: 'write', fx: '스스로+1' },
    { t: '냄비 받침이 된 ‘운영 계획’이 찢어졌다. {아이}이/가 2학기 계획은 두꺼운 종이에 뽑아 왔다. “이건 찌개도 버텨.” 첫 줄은 이번에도 ‘잠은 열두 시’다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'rest' },
    { t: '밤마다 열두 시까지 {아이} 책상 불이 켜져 있다. 계획표에는 하루도 안 빼고 동그라미가 쳐져 있다. 오늘은 수요일인데 금요일 칸까지 동그라미가 있다.', place: 'paper', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '...', light: 'night', fx: '신뢰-1' },
  ],
  'd-fortune': [
    { t: '점 본 얘기를 들은 {짝}이/가 대학 지도에 스티커를 붙여 놨다. 아홉 장인데 {아이}이/가 가고 싶다던 대학에는 한 장도 없다. {짝}이/가 지도를 접어 침대 밑에 넣었다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
    { t: '{아이} 책상에서 쫓겨난 점집 물건이 거실에 놓여 있다. 모의고사 날 아침에 보니 {아이}이/가 그걸 도로 책상에 올려놓고 나갔다. 봤다는 말은 안 했다.', place: 'roomDay', who: 'meOnly', run: 'rest', emote: '!', fx: '운+1' },
    { t: '박 부장이 점집에서 받은 종이를 코팅해 왔다. 이름에 받침 없는 대학이 줄줄이 적혀 있다. 맨 밑에는 칼국숫집이 적혀 있었다. “여긴 이번 주에 또 가.”', place: 'office', who: 'boss', run: 'talk' },
  ],
  'd-yearbook': [
    {
      t: '졸업 사진에 쓴 새우 이불을 {아이}이/가 그대로 덮고 잔다. 아침에 보니 볼에 동그란 단추 자국이 두 개 찍혀 있었다. 그러고 학교에 갔다.',
      place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'dusk',
      slip: { t: '졸업 사진 속 이름표 때문에 {아이} 별명이 명란이 됐다. 급식에 알탕이 나온 날에는 옆 반 애들까지 와서 인사했다고 한다. {아이}은/는 그날 두 번 받아 먹었다.', place: 'cafeteria', who: 'friend', face: 'giggle', run: 'talk' },
    },
    { t: '할머니가 전화해서 교복 사진에 같이 찍힌 배추 안부를 물으셨다. “그 배추는 대학 어디 쓴다니?” {아이} 얘기는 그다음에 물으셨다.', place: 'living', who: 'me', face: 'giggle', run: 'phone' },
    { t: '{아이}이/가 방문 옆에 연필로 키를 다시 쟀다. 초등학교 때 그은 금보다 두 뼘이 높다. “배추 맡은 애들한테는 아직 안 돼.” 그 말을 하면서 까치발을 내렸다.', place: 'room', who: 'me', face: 'home', run: 'rest' },
  ],
  'd-fine-jar': [
    { t: '박 부장이 일요일에 또 불렀다. {짝}이/가 고기로 비운 벌금통을 흔들어 보였다. 나는 만 원을 넣고 나갔다. 돌아오니 접시에 내 몫이 덮여 있었다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'walk', light: 'night' },
    { t: '{아이}이/가 벌금통에 만 원을 도로 넣었다. “이번 일요일은 내가 빠져. 독서실 가.” 고3이 처음 낸 벌금이다. 저녁은 {짝}이랑/랑 둘이 먹었다.', place: 'dinner', who: 'family', face: 'home', run: 'walk', emote: '돈' },
    { t: '벌금이 5만 원이 되자 {짝}이/가 일요일 여섯 시 오 분 전에 현관으로 뛰어 들어왔다. 양말 바람이었다. 신발은 계단에서 벗겨졌단다.', place: 'door', who: 'partner', face: 'startled', run: 'walk', emote: '땀' },
  ],
  'd-lastexam': [
    { t: '{짝}이/가 자기 계산으로 골라 둔 대학은 열 군데였다. 선생님이 알려 주신 평균을 넣으니 세 군데가 남았다. {아이}이/가 그 세 군데에 동그라미를 쳤다.', place: 'screen', who: 'family', face: 'quiet', run: 'rest', emote: '...' },
    { t: '입시 사이트에 내신을 넣은 날부터 {아이} 폰에 대학 문자가 날마다 온다. {짝}이랑/랑 나는 아직도 수업 시간 수를 곱하느냐 마느냐로 다툰다.', place: 'chat', who: 'couple', run: 'phone', emote: '욱' },
    { t: '{아이}이/가 학원 모의시험을 보고 왔다. 화장실에는 한 번도 안 갔다고 한다. 냉면집에서 한 말이 맞았다. 점수는 저번이랑 똑같았다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
  ],
  'e-ricecake': [
    { t: '{짝}이/가 큰집에 귤 한 상자를 부쳤다. 보내는 사람에는 내 이름을 크게 적었다. 큰집에 서운하다고 한 사람이 나라서 그렇단다. 고맙다는 전화도 나한테 왔다.', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'phone', emote: '땀', fx: '부부-1' },
    {
      t: '떡을 돌린 다섯 집이 만날 때마다 묻는다. “시험은 잘 봤대요?” 오늘은 재활용을 버리러 나갔다가 세 집을 한꺼번에 만났다. 상자로 얼굴을 반쯤 가렸다.',
      place: 'street', who: 'moms', face: 'uneasy', run: 'talk', emote: '땀',
      slip: { t: '응원 카드를 돌려받은 집에서 카드를 또 보내왔다. 이번에는 떡 없이 카드만 왔다. ‘이건 꼭 뜯어 보세요^^’ 현관에 서서 두 번 읽었다.', place: 'door', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '땀' },
    },
    { t: '떡을 먹고 체한 뒤로 {짝}은/는 떡집 앞에서 숨을 참는다. 냉동실에 남은 떡은 {아이}이/가 날마다 구워 먹는다. 꿀이 먼저 떨어졌다.', place: 'kitchen', who: 'partner', face: 'home', run: 'rest' },
  ],
  'e-ticket': [
    {
      t: '성적표랑 맞춰 보니 몰래 매긴 점수는 {짝}이/가 맞고 내가 틀렸다. {아이}이/가 수험표를 도로 가져가면서 말했다. “이제 둘 다 채점하지 마.”',
      place: 'dinner', who: 'family', face: 'quiet', run: 'rest', emote: '...',
      slip: { t: '수험표를 깔고 앉은 바지에서 빨간 동그라미가 안 지워진다. 그 바지로 쓰레기를 버리러 나가는데 {아이}이/가 뒤에서 세었다. “열두 개면 나 잘 본 거네?”', place: 'door', who: 'me', face: 'giggle', run: 'walk', emote: '땀' },
    },
    { t: '{아이}이/가 서랍에서 수험표를 꺼내 왔다. “성적표랑 맞춰 볼 거야. {나}도 앉아.” 국어는 둘이 맞춰 본 그대로였다. 수학은 {아이}이/가 혼자 세었다.', place: 'kitchenNight', who: 'me', face: 'uneasy', run: 'rest', light: 'night' },
    { t: '둘이 짜고 물어본 벌로 {아이}이/가 규칙을 정했다. 대학 질문은 한 사람당 하루 하나다. {짝}은/는 아침 일곱 시에 벌써 썼다. 나는 밤까지 아낀다.', place: 'kitchen', who: 'family', face: 'sulky', run: 'talk', emote: '?' },
  ],
  'e-booksout': [
    { t: '{아이}이/가 김치냉장고 뒤에 숨겨 둔 수학 두 권을 식탁에 꺼내 놨다. 성적표를 받은 다음 날이다. “한 문제만 확인해 볼게.” 표지에 김치 냄새가 배어 있었다.', place: 'dinner', who: 'me', face: 'quiet', run: 'write', light: 'night' },
    { t: '장롱에 넣어 둔 문제집 두 권 때문에 이불이 비뚤게 쌓였다. 이불을 꺼내던 {짝} 발등에 한 권이 떨어졌다. {짝}은/는 {아이} 방 쪽을 보고 소리를 참았다.', place: 'roomDay', who: 'couple', face: 'startled', run: 'rest', emote: '!' },
    { t: '문제집을 싹 버린 책장에 {아이}이/가 운동화를 올려놨다. 이튿날에는 컵라면도 줄을 섰다. 오답 노트를 주워 간 분이 벨을 눌렀다. “혹시 뒷장은 없나요?”', place: 'door', who: 'me', face: 'home', run: 'rest', emote: '?' },
  ],
  'e-profile': [
    null,
    null,
    { t: '{짝}이/가 보낸 엄지 하나를 반장 엄마가 기억하고 있었다. 합격 떡을 돌리는데 우리 집 상자에만 쪽지가 있었다. ‘엄지 감사해요.’ {짝}은/는 떡을 두 개 먹었다.', place: 'door', who: 'couple', face: 'home', run: 'rest' },
  ],
  // ── 이사 ──
  'z-child-go': [
    { t: '대치동 부동산에서 {짝}한테 날마다 문자가 온다. 방은 하나 줄고 값은 더 비싸다. {아이}이/가 넘겨다보고 말했다. “여긴 그 가수 회사까지 버스 두 번인데.”', place: 'living', who: 'partner', face: 'uneasy', run: 'phone', emote: '돈' },
    { t: '가수 회사 앞에 다녀온 {아이}이/가 신발을 벗으며 말했다. “경비 아저씨만 봤어.” 이사 얘기는 쏙 들어갔다. 그 앞 편의점 영수증은 지갑에 넣어 뒀다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
    { t: '여긴 환경이 안 된다던 {아이}이/가 책상을 창가로 끌어다 놨다. 스탠드도 새로 달았다. 이제 됐냐고 물었더니 의자를 흔들어 보였다. “이게 삐걱거려.”', place: 'desk', who: 'me', face: 'sulky', run: 'rest' },
  ],
  // ── 고비 ──
  'h-enough': [
    { t: '학원에서 전화가 왔다. “{이름} 학생 질문이 안 끝나서 저희가 퇴근을 못 해요.” 본전을 뽑는 중이라고 말할 수는 없었다. 질문은 하루 세 개로 정했다.', place: 'academyDesk', who: 'meOnly', run: 'phone', emote: '땀' },
    { t: '학원 버스가 지나가자 {아이}이/가 고개를 돌려 끝까지 봤다. “저기 세 번째 자리가 내 자리였는데.” 쉬기로 한 석 달에서 두 달이 넘게 남았다.', place: 'street', who: 'me', face: 'quiet', run: 'walk', emote: '...', fx: '의욕-1' },
    { t: '가계부를 같이 본 {아이}이/가 마트에서 내 카트를 검사한다. 맥주 네 캔 가운데 두 캔을 도로 진열대에 올렸다. 영수증을 받아 간 사람도 {아이}이다.', place: 'store', who: 'me', face: 'focus', run: 'walk', emote: '돈' },
  ],
  'h-listless': [
    {
      t: (s) =>
        s.count['h-listless'] % 2 === 0
          ? '색깔별로 고르던 레고로 {아이}이/가 집을 한 채 지었다. 문이 없었다. 어디로 들어가냐고 물었더니 “몰라” 하고는 벽돌 네 개를 뺐다. 거기가 문이란다.'
          : '하루를 푹 쉬고 나서 {아이} 입에서 “아무거나” 말고 다른 말이 나왔다. “비빔면. 달걀은 반숙.” 밀린 숙제는 책상에 그대로 쌓여 있다.',
      place: 'room', who: 'me', face: 'home', run: 'rest', fx: '의욕+1',
    },
    {
      t: (s) =>
        s.count['h-listless'] % 2 === 0
          ? '{아이}이/가 붙여 둔 과목별 값표가 바뀌었다. 수학이 5만 원에서 7만 원이 됐다. 시험 범위가 늘어서란다. 수학책은 아직 안 폈다.'
          : '90점을 넘고 운동화를 받은 {아이}이/가 책상에 앉기 전에 묻는다. “이건 얼마짜리야?” 그건 그냥 하는 거라고 했더니 숙제를 들고 도로 누웠다.',
      place: 'desk', who: 'me', face: 'sulky', run: 'rest', emote: '돈', fx: '스스로-1',
    },
    {
      t: (s) =>
        s.count['h-listless'] % 2 === 0
          ? '베개를 들고 {아이} 방에 갔더니 {아이}이/가 벽 쪽으로 붙어 자리를 내줬다. 둘이 천장을 보고 누웠다. {아이}이/가 손가락으로 가리켰다. “저 얼룩, 토끼 같지.”'
          : '책장 옆면 크레파스 그림 옆에 {아이}이/가 연필로 사람을 하나 더 그렸다. 이번에도 {나}인데 머리카락이 열 가닥이 넘는다. “지금은 이 정도 있어.”',
      place: 'room', who: 'me', face: 'home', run: 'rest',
    },
  ],
  'h-big-loan': [
    { t: '5백만 원을 받은 친구가 가게에 밥 먹으러 오라고 또 전화했다. {짝}은/는 이번에도 바쁘다고 했다. 저녁상에 그 친구가 보낸 김을 올렸는데 {짝}은/는 안 집었다.', place: 'dinner', who: 'couple', face: 'quiet', run: 'phone', fx: '부부-1' },
    { t: '내 이름으로 대출받아 준 친구 가게에 가 봤더니 대낮인데 불이 꺼져 있었다. 전화했더니 재료가 떨어져서 일찍 닫았단다. {짝}한테는 가 봤다는 말을 안 했다.', place: 'street', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '...', w: 6 },
    { t: '대출을 못 해 준다고 한 친구를 동창 모임에서 만났다. 내 옆이 비었는데 맞은편 끝에 앉았다. 집에 갈 때 신발장에서 내 구두를 꺼내 준 것도 그 친구였다.', place: 'snack', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
  ],
  'h-lock': [
    {
      t: (s) =>
        s.count['h-lock'] % 2 === 0
          ? '밥 남겨 놨다는 카톡에 답이 두 글자 늘었다. ‘ㅇㅇ 맛남.’ 밤에 부엌에 나온 {아이}이/가 이번에는 의자를 빼고 앉아서 먹었다. 방문은 들어가면서 또 잠갔다.'
          : '{아이}한테서 카톡이 먼저 왔다. ‘오늘 뭐 남아?’ 저녁을 하기도 전이었다. 방문은 아직 잠겨 있다. 나는 쌀을 한 컵 더 씻었다.',
      place: 'kitchenNight', who: 'meOnly', face: 'home', run: 'phone', light: 'night',
    },
    {
      t: (s) =>
        s.count['h-lock'] % 2 === 0
          ? '문고리를 또 떼어 낸 {아이} 방문은 바람만 불어도 열린다. 이어폰을 낀 {아이}이/가 그때마다 발로 밀어 닫는다. 밥 먹으라는 말은 손짓으로 했다.'
          : '문고리를 떼어 낸 구멍으로 새던 {아이} 방 불빛이 열 시면 꺼진다. 자는 줄 알았는데 이불 속이 환했다. 이름을 부르자 그것도 꺼졌다.',
      place: 'room', who: 'me', face: 'quiet', run: 'rest', light: 'night', fx: '신뢰-2',
    },
    {
      t: (s) =>
        s.count['h-lock'] % 2 === 0
          ? '“택배 왔다”가 이제 안 통한다. 방 안에서 {아이}이/가 되물었다. “무슨 택배인데?” 대답을 못 했더니 잠갔던 문이 열렸다. “그럴 줄 알았어.”'
          : '진짜 택배가 왔다. {아이}이/가 문틈으로 기사님께 물었다. “진짜예요?” 기사님이 상자를 들어 보이셨다. 내가 한 번 속인 뒤로 문은 하루에 한 번쯤 열린다.',
      place: 'door', who: 'me', face: 'home', run: 'talk', emote: '?',
      slip: { t: '택배라고 속았던 {아이}이/가 안 나와서 진짜 상자가 방문 앞에 사흘째 놓여 있었다. ‘이번엔 진짜’라고 써 붙였더니 밤사이에 상자만 없어졌다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
    },
  ],
  'h-big-car': [
    { t: '중고차로 바꾸고 처음 간 휴게소에서 {아이}이/가 보닛에 손을 대 봤다. “안 뜨거워.” {짝}이/가 그제야 우동을 시키러 갔다. 통장 얘기는 아무도 안 꺼냈다.', place: 'snack', who: 'family', face: 'home', run: 'rest' },
    {
      t: '엔진만 바꾼 차로 세차장에 갔다. 직원이 말했다. “폐차하실 거면 세차는 안 하셔도 돼요.” 엔진은 새거라고 말하려는데 뒷문이 저절로 열렸다.',
      place: 'carFront', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀',
      slip: { t: '고치는 데 든 돈이 차값을 넘겼다. {짝}이/가 시동을 걸기 전에 계기판을 쓰다듬는다. {아이}도 내릴 때 차 문에 대고 말한다. “오늘도 수고했어.”', place: 'carBack', who: 'partner', face: 'home', run: 'ride', emote: '돈' },
    },
    { t: '승합차가 있는 집이라고 소문이 났다. 이번 토요일에는 동네 축구부 열 명을 태웠다. {아이}은/는 맨 뒷줄에 앉아 모르는 집 애인 척했다.', place: 'carBack', who: 'me', face: 'sulky', run: 'ride', emote: '땀' },
  ],
  'h-loan': [
    { t: '500만 원을 넣고 마이너스 통장을 없앴더니 저녁이 사흘째 콩나물이다. 은행 앞을 지나던 {짝}이/가 창문에 대고 손을 흔들었다. “잘 있어라.”', place: 'street', who: 'couple', face: 'home', run: 'walk' },
    {
      t: (s) =>
        s.count['h-loan'] > 1
          ? '마이너스 통장을 만든 지 몇 년째인지 {짝}이/가 손가락으로 꼽았다. 이자가 빠지는 날에는 둘 다 장을 안 본다. 집에 있는 달걀로 저녁을 했다.'
          : '1년 늘려 둔 마이너스 통장에서 이자가 나갔다는 문자가 왔다. 둘이 같이 폰을 들었다. {짝}이/가 은행에서 받은 사탕을 찾았다. 어제 내가 먹었다.',
      place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'phone', emote: '돈', light: 'night', fx: '현금-2',
    },
    {
      t: (s) =>
        s.count['h-loan'] > 1
          ? '은행 직원이 우리를 보더니 동전 세는 기계부터 켰다. {아이}이/가 모은 동전에 게임장 코인이 하나 섞여 있었다. 기계가 그것만 도로 뱉었다.'
          : '수요일 오전에 동전 자루를 다시 메고 은행에 갔다. 기계가 세는 동안 뒤로 줄이 생겼다. 직원이 외국 동전 여섯 개와 단추 하나를 돌려줬다.',
      place: 'bank', who: 'meOnly', run: 'rest', emote: '땀',
    },
  ],
  'h-rider': [
    { t: '배달을 그만둔 {짝}이/가 저녁 여덟 시만 되면 시계를 본다. 문자가 왔다. ‘지금 나오시면 5천 원 더!’ {짝}이/가 폰을 엎어 놓고 밥을 한 공기 더 먹었다.', place: 'dinner', who: 'couple', face: 'quiet', run: 'phone', light: 'night' },
    {
      t: '밤마다 배달을 나가는 {짝}이/가 토요일 점심에 젓가락을 든 채 잠들었다. {아이}이/가 국그릇을 옆으로 밀어 놨다. 휴대폰 지도는 아직 켜져 있다.',
      place: 'dinner', who: 'partner', face: 'quiet', run: 'doze', emote: 'zzz', fx: '짝체력-2',
      slip: { t: '손목에 금이 간 {짝}이/가 왼손으로 밥을 먹는다. {아이}이/가 깁스에 ‘배달 금지’라고 쓰고 별을 다섯 개 그렸다. 병원비가 보름 치 배달값만큼 나왔다.', place: 'dinner', who: 'partner', face: 'uneasy', run: 'write' },
    },
    { t: '토요일 배달을 나갔는데 {친구}이/가 문을 열었다. “어? 제가 별 다섯 개 드릴게요!” 월요일에 {아이}이/가 학교에서 그 얘기를 듣고 와서 저녁 내내 말이 없었다.', place: 'door', who: 'meOnly', face: 'startled', run: 'walk', emote: '땀' },
  ],
  'h-skip': [
    {
      t: (s) =>
        s.count['h-skip'] % 2 === 0
          ? '둘이 버스로 한 바퀴를 돈 뒤로 {아이}이/가 가끔 창가 자리 사진을 보낸다. 학원 가는 버스일 때도 있고 반대쪽일 때도 있다. 나는 어디냐고만 묻는다.'
          : '학원 앞 정류장에서 {아이}이/가 전화했다. “오늘은 버스 세 대만 보내고 들어갈게.” 그날 학원 문자는 십오 분 늦게 왔다. ‘{이름} 등원했습니다.’',
      place: 'busStop', who: 'child', face: 'quiet', run: 'phone',
    },
    {
      t: (s) =>
        s.count['h-skip'] % 2 === 0
          ? '학원에서 등원 문자에 {아이} 사진을 붙여 보내기로 했다. 또 빠질까 봐서다. 사진마다 {아이}은/는 책상에 앉아서 카메라 말고 문 쪽을 보고 있다.'
          : '도로 들여보낸 학원에 {아이}은/는 한 번도 안 빠졌다. 집에 오면 “먹었어” 하고 방으로 들어간다. 학원 가방을 털었더니 빵 봉지가 네 장 나왔다.',
      place: 'room', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1',
    },
    {
      t: (s) =>
        s.count['h-skip'] % 2 === 0
          ? '학원에 가던 요일에 {아이}이/가 집에서 저녁을 먹는다. 최 실장한테서 문자가 왔다. ‘언제든 돌아오세요.’ {아이}이/가 넘겨다보고 숟가락을 내려놨다.'
          : '그만둔 학원 앞을 지날 때면 {아이}이/가 길을 건넌다. 선생님을 만날까 봐서다. 그러다 횡단보도 한가운데서 딱 마주쳤다. 선생님이 먼저 손을 흔드셨다.',
      place: 'street', who: 'me', face: 'uneasy', run: 'walk', emote: '!',
    },
  ],
  'h-return': [
    {
      t: (s) =>
        s.count['h-return'] > 1
          ? '순댓국집 사장님이 우리를 알아보셨다. “한 달에 한 번 오시는 두 분이죠?” 싸워서 못 온 달 얘기는 안 하셨다. {짝}이/가 깍두기를 내 앞으로 밀었다.'
          : '한 달에 한 번 둘이 밥 먹는 날, {짝}이/가 할 말을 종이에 적어 왔다. ‘회사, 날씨, 무릎.’ 무릎 얘기가 제일 길었다. 애 얘기는 한 번만 했다.',
      place: 'snack', who: 'couple', face: 'home', run: 'talk', light: 'night', fx: '부부+1', w: 5,
    },
    {
      t: (s) =>
        s.count['h-return'] > 1
          ? '침대 옆에 세워 둔 {짝} 가방이 옷장 위로 올라갔다. {아이}이/가 의자를 밟고 올려놨다. {짝}은/는 빈자리를 보고 서 있다가 양말만 갈아 신었다.'
          : '{짝}이/가 늦는 날이면 {아이}이/가 전화를 건다. “{다른부모}, 오늘 들어와?” 언제 오냐가 아니라 들어오냐고 묻는다. 집을 나갔던 얘기는 아무도 안 꺼낸다.',
      place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '...', fx: '스트레스+1',
    },
    { t: '상담 숙제로 {짝}이/가 혼자 말하는 시간이 2분에서 4분으로 늘었다. 할머니 댁에 가 있던 밤 얘기였다. 나는 끼어들고 싶어서 방석을 꽉 잡고 있었다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', light: 'night' },
  ],
  'h-bill': [
    {
      t: (s) =>
        s.count['h-bill'] % 2 === 0
          ? '{짝}이/가 적어 놓은 할부 목록에서 안경에 줄이 그어졌다. 하나를 다 갚았다. 그 밑에 {짝} 글씨로 ‘타이어’가 새로 적혀 있다. 고기 먹는 날은 또 밀렸다.'
          : '반을 미룬 카드값 얘기는 둘 다 안 꺼낸다. 마트에서 {짝}이/가 고기를 카트에 넣었다가 내 얼굴을 보고 도로 갖다 놨다. 그날 저녁은 두부였다.',
      place: 'store', who: 'couple', face: 'quiet', run: 'walk', emote: '돈', fx: '부부-1',
      slip: { t: '우편함은 이제 {짝}이랑/랑 둘이 같이 연다. 혼자 다녀오면 또 명세서를 숨겼냐는 말을 듣는다. 치과 광고 한 장뿐이었는데 둘이 서서 끝까지 읽었다.', place: 'elevator', who: 'couple', face: 'uneasy', run: 'rest' },
    },
    { t: '학원을 끊은 저녁이면 {아이}이/가 식탁에서 혼자 문제를 푼다. 최 실장 문자가 왔다. ‘윗반에 자리 하나 났어요.’ 나는 카드 명세서 밑에 폰을 엎어 놨다.', place: 'dinner', who: 'me', face: 'focus', run: 'write', light: 'night' },
    {
      t: (s) =>
        s.count['h-bill'] % 2 === 0
          ? '감자탕을 시킨 사람은 {짝}이었다. 지갑에서 쿠폰이 아홉 장 나왔다. 한 장만 더 모으면 한 그릇이 공짜란다. 지운 배달 앱은 아무도 안 깔았다.'
          : '배달을 끊었더니 {아이}이/가 냄비에 닭을 튀겼다. 부엌 천장까지 기름이 튀었다. {짝}이/가 걸레를 들고 물었다. “이게 더 싼 거 맞지?”',
      place: 'kitchen', who: 'family', face: 'startled', run: 'rest', emote: '땀',
    },
  ],
  'h-gone': [
    { t: '문 닫은 학원 앞에서 만난 여섯 집이 단톡방을 만들었다. 한 집이 새 학원을 알아 왔다. 답이 줄줄이 달렸다. ‘거기는 한 달씩 낼 수 있대요?’', place: 'chat', who: 'meOnly', run: 'phone' },
    {
      t: '사다리에서 내려와 카드를 취소해 준 원장이 간판을 또 바꿨다. 이번에는 이름에 ‘정직’이 들어간다. {아이}이/가 지나가면서 세었다. “세 번째야.”',
      place: 'street', who: 'me', face: 'school', run: 'walk',
      slip: { t: '원장을 못 찾은 {짝}이/가 저녁마다 산책을 나간다. 옆 동네까지 가서 새로 단 학원 간판을 하나씩 본다. 오늘은 꽈배기만 한 봉지 사 왔다.', place: 'street', who: 'partnerOnly', face: 'quiet', run: 'walk', light: 'night' },
    },
    { t: '학원비가 두 군데로 나갔다. 하나는 문 닫은 학원 할부다. {아이}은/는 지난달에 배운 데를 또 배우느라 요즘 제일 먼저 손을 든다고 한다.', place: 'academy', who: 'teacher', face: 'school', run: 'write', emote: '돈' },
  ],
  'h-sorry': [
    { t: '6 대 4로 화해한 {아이}이/가 요즘은 비율을 공책에 모아 적는다. 이번 주는 내가 31, {아이}이/가 9다. “주말에 만두 사면 10 빼 줄게.” 두 판을 샀다.', place: 'desk', who: 'me', face: 'cheer', run: 'write' },
    { t: '차를 세우자 {아이}이/가 또 흥정을 시작했다. “용돈도 5.5 어때?” 저번에 5.5 대 4.5로 화해하고 재미를 붙였다. 오늘은 5.2에서 둘 다 내렸다.', place: 'carBack', who: 'me', face: 'giggle', run: 'talk' },
    { t: '{아이}이/가 말하는 동안 나는 물을 한 모금 물고 있다. 말을 끝까지 들으려고 찾은 방법이다. {아이}이/가 얘기를 하다 말고 나를 봤다. “이제 삼켜도 돼.”', place: 'kitchen', who: 'me', face: 'home', run: 'talk', fx: '신뢰+1' },
  ],
})
