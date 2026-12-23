'use strict'
// 그 뒤(첫째 묶음). 자주 나오는 이야기 72개에서 고른 일이 두세 주 뒤 한 줄로 돌아온다. 규격은 affairs.js 맨 위 주석에 있다.
// 한 달 안에 뒷이야기가 오는 보기는 null 이다. 여러 번 겪는 고비는 두 번째 줄을 따로 두고 s.count 로 고른다.
Object.assign(afterBook, {
  // ── 초5 · 초6 ──
  'a-landlord-mid': [
    { t: '적금을 깨서 보증금을 올려 주니 통장이 비었다. {아이}이/가 거기에 ‘집주인한테 빌려준 돈 150만 원’이라고 적어 놨다. 이사 갈 때 꼭 받아야 한다.', place: 'desk', who: 'child', face: 'proud', run: 'write' },
    { t: '아무한테나 허리를 숙이던 {아이}이/가 진짜 집주인을 만났다. 월세는 왜 올리셨냐고 물어서 내가 다 민망했다. 집주인은 사과 세 알을 쥐여 주고 갔다.', place: 'street', who: 'me', face: 'home', run: 'talk', emote: '?' },
    {
      t: '보일러를 고치고 나니 {아이}이/가 뜨거운 물을 틀어 놓고 나올 생각을 안 한다. 이번 달 가스비를 보고 놀란 {짝}이/가 고지서를 욕실 문에 붙여 놨다.',
      place: 'hallway', who: 'partner', face: 'startled', run: 'rest', emote: '돈', fx: '현금-2',
      slip: { t: '월세를 올려 줬는데도 뜨거운 물이 중간에 끊긴다. {아이}이/가 머리를 감다가 소리를 지르면 {짝}이/가 뛰어가 보일러를 껐다 켜야 한다.', place: 'hallway', who: 'partner', face: 'startled', run: 'walk', emote: '땀' },
    },
  ],
  'a-chonghoe': [
    { t: '총무를 맡고 만든 통장에 회비가 들어온다. 보낸 사람이 ‘엄마’라고만 찍힌 게 여럿이라 누가 냈는지 모르겠다. 단톡방에 하나하나 물어보느라 진이 빠졌다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '?' },
    null,
    {
      t: '가위바위보에 져서 반 대표가 된 {이웃} 엄마는 나만 보면 한 판 더 하자고 한다. 마트에서 또 했는데 이번에는 내가 져서 쌀을 차까지 들어다 줬다.',
      place: 'store', who: 'moms', run: 'walk', emote: '땀',
      slip: { t: '회비 장부로 쓰려고 산 공책 첫 쪽에 {아이}이/가 가위, 바위, 보를 그려 놨다. 그 밑에 ‘{나} 패배’라고 적혀 있다. 재미있어서 그냥 두고 다음 쪽부터 쓴다.', place: 'paper', who: 'me', face: 'giggle', run: 'write' },
    },
  ],
  'a-phone': [
    {
      t: '새 폰을 산 {아이}이/가 등굣길마다 집 앞 신호등에서부터 전화를 건다. 별말 없이 끊지만 학교에 잘 가고 있는 걸 아니까 나는 좋다.',
      place: 'street', who: 'child', face: 'school', run: 'phone',
      slip: { t: '변기에 빠졌던 폰을 {아이}은/는 아직도 두 손가락으로 집는다. 전화도 스피커로만 받아서 {친구}이/가 하는 말을 온 식구가 듣는다.', place: 'living', who: 'me', face: 'uneasy', run: 'phone' },
    },
    { t: '중학교에 가면 폰을 사 준다고 했더니 {아이}이/가 입학식까지 며칠 남았는지 세어서 아침마다 나한테 읽어 준다. 아직 많이 남았으니 당분간은 아침마다 듣게 생겼다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'write' },
    { t: '쉬는 시간이면 애들이 {아이} 폴더폰을 닫아 보겠다고 줄을 선다고 한다. 놀림을 받을까 봐 걱정했는데 {아이}은/는 젤리까지 받으면서 재미있게 쓰고 있다.', place: 'classroom', who: 'friend', face: 'giggle', run: 'talk', fx: '친구+1' },
  ],
  'a-chart': [
    { t: '배치표 맨 위 칸을 보던 {아이}이/가 여기 간 사람은 초5 때 뭘 했냐고 물었다. {짝}도 나도 몰라서 셋이 열 시가 넘도록 영상을 찾아봤다.', place: 'kitchenNight', who: 'family', face: 'focus', run: 'phone', light: 'night' },
    { t: '{짝}이/가 출장 간 날 아침에도 하트 자석이 한 칸 위에 가 있다. 여태 {짝} 짓인 줄 알았는데 {아이}이/가 의자를 밟고 올려놓은 거였다. 애도 욕심이 나나 보다.', place: 'fridge', who: 'me', face: 'shy', run: 'rest', emote: '!', if: (s) => !on(s, 'jobless') },
    { t: '{이웃} 엄마가 우리 집 배치표를 보더니 자석이 미끄러졌다면서 두 칸이나 올려 줬다. 기분이 썩 좋지는 않아서 가고 나서 도로 내렸다.', place: 'fridge', who: 'moms', run: 'talk', emote: '땀' },
  ],
  'a-hand': [
    { t: '알림장은 이제 {짝}이/가 본다. 아침에 김밥을 싸길래 누구 생일이냐고 했더니 소풍 가는 날이었다. 며칠 전부터 둘이 준비했다는데 나만 몰랐다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'walk', emote: '?', fx: '신뢰-1' },
    { t: '학교 앞에서 {짝}이/가 전화를 걸어 {아이}이/가 몇 반이냐고 물었다. 3반이라고 하니까 여태 4반인 줄 알았다고 한다. 알림장을 나만 봐서 그렇다.', place: 'gate', who: 'partnerOnly', run: 'phone', emote: '?' },
  ],
  'f-cards': [
    { t: '박 부장이 {아이} 의사 명함을 들고 또 허리 얘기를 했다. {아이}이/가 회의는 서서 하라고 처방을 써 줬는데, 그 뒤로 우리 부서는 진짜 서서 회의한다.', place: 'meeting', who: 'boss', run: 'rest', emote: '땀' },
    { t: '만화가 {이름} 방문에 ‘마감 중’이라고 붙어 있다. 저녁 먹으라고 불러도 안 나온다. 저렇게 열심히 하는 건 처음 봐서 그냥 밥을 방에 넣어 줬다.', place: 'room', who: 'me', face: 'focus', run: 'write', light: 'night' },
    { t: '{아이}이/가 내 지갑에서 빈 명함을 꺼내 직업 칸에 ‘수영 선수’라고 썼다가 지웠다. 뭐가 되고 싶냐고 물으니 “몰라” 한다. 나중에 정해도 된다고 말해 줬다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
  ],
  'a-game-pay': [
    {
      t: '게임 환불 서류에 할머니 번호를 적었더니 할머니께 게임 문자가 간다. ‘용사님이 안 계셔서 마을이 위험해요.’ 할머니가 이게 뭐냐고 놀라서 전화하셨다.',
      place: 'grandma', who: 'grandmaMe', run: 'phone', emote: '?',
      slip: { t: '할머니가 은행에서 카드 비밀번호를 {아이} 생일로 바꾸셨다. 그것도 창구에서 큰 소리로 말씀하셨다고 한다. 내일 모시고 가서 다시 바꿔야겠다.', place: 'bank', who: 'grandmaMe', run: 'talk', emote: '땀' },
    },
    { t: '게임값을 갚겠다고 {아이}이/가 빈 병을 모은다. 마트에서 천팔백 원을 받아 왔다. 아직 이십만 원이 넘게 남았지만 스스로 갚겠다고 나선 게 기특하다.', place: 'door', who: 'child', face: 'home', run: 'walk', fx: '스스로+1' },
    { t: '할머니 전화가 오면 {아이}이/가 화장실로 피한다. 카드값은 내가 몰래 메웠는데도 그런다. 그때 솔직하게 말하게 하는 게 나았을 것 같다.', place: 'hallway', who: 'child', face: 'uneasy', run: 'walk', emote: '땀', fx: '스트레스+1' },
  ],
  'a-tv': [
    { t: '텔레비전 자리에 놓은 책장에 {짝}이/가 셔츠를 걸어 둔다. 야구가 있는 날은 텔레비전이 있는 국밥집에서 저녁을 먹고 온다.', place: 'living', who: 'partnerOnly', run: 'walk', light: 'night', fx: '부부-1' },
    { t: '텔레비전이 안방으로 가니까 {아이}도 {짝}도 거기서 보다가 잠든다. 내 자리가 없어서 며칠째 {아이} 침대에서 자는데 허리가 아프다.', place: 'room', who: 'meOnly', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night' },
    { t: '텔레비전을 덮은 식탁보에 구멍이 두 개 났다. 하나는 {아이} 눈높이, 하나는 {짝} 눈높이다. 둘 다 평일에 식탁보를 걷은 적은 없다고 했다.', place: 'living', who: 'partner', face: 'startled', run: 'rest', emote: '!' },
  ],
  'a-swim': [
    { t: '새벽에 줄을 서서 등록한 수영장에 {아이}이/가 재미를 붙였다. 귀에 물이 들어갔다고 툴툴대면서도 다음 시간만 기다리니 줄을 선 보람이 있다.', place: 'street', who: 'me', face: 'home', run: 'walk' },
    { t: '새벽 네 시에 {짝} 폰이 울렸다. 수영장 앞에서 만든 단톡방인데 오늘은 탁구 등록 줄을 서자고 한다. {짝}이/가 눈도 못 뜨고 못 간다고 답했다.', place: 'dawn', who: 'partnerOnly', face: 'sleepy', run: 'phone', emote: 'zzz', light: 'night' },
    { t: '사설 수영장에서 혼자 나온 {아이}이/가 컵라면을 두 개 샀다. {친구}이랑/랑 먹겠다고 {친구}네 집까지 들고 갔다. 같이 다니고 싶은 모양이다.', place: 'snack', who: 'child', face: 'home', run: 'walk', emote: '땀' },
  ],
  'a-search': [
    { t: '장미가 맥주잔에서 바싹 말라서 버리려는데 {아이}이/가 못 버리게 했다. “{나} 또 화나면 써야 돼.” 4천 원이나 주고 산 거라 아까운가 보다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'walk' },
    { t: '소파에서 눈을 감고 있는데 {아이}이/가 태블릿에 대고 {나} 자는 척하는 거 아는 법을 물었다. 서로 검색 기록을 본 뒤로는 숨기지도 않는다.', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '태블릿 비밀번호가 또 바뀌었다. 검색 기록을 찍어 보낸 뒤로 {아이}이/가 나를 못 믿는다. 힌트를 보니 할머니 성함이었는데, 알아도 이제 안 열어 본다.', place: 'screen', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '!', fx: '신뢰-1' },
  ],
  'a-tablet-deal': [
    { t: '태블릿에 딸려 온 자전거는 몇 번 타지도 않았는데 바람이 다 빠졌다. 수리점에 갔더니 사은품이냐고 바로 물으셨다. 공짜인 줄 알았더니 튜브 값만 2만 원이 들었다.', place: 'street', who: 'me', face: 'sulky', run: 'walk', emote: '돈', fx: '현금-2' },
    {
      t: '돌려준 태블릿 회사에서 캐릭터가 기다린다고 전화가 왔다. {아이}이/가 옆에서 듣고는 그럼 밥은 누가 주냐고 걱정하길래 얼른 끊었다.',
      place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '?',
      slip: { t: '위약금을 내고 남은 풍선이 냉장고에서 떨어져서 {짝}이/가 또 주워 붙였다. 볼 때마다 속이 쓰리다. 요즘은 뭐든 돌려줄 날부터 달력에 적는다.', place: 'fridge', who: 'couple', run: 'rest' },
    },
    { t: '{아이}이/가 문제집을 풀면서 입으로 폭죽 소리를 낸다. 태블릿 대신이란다. 맞아도 “펑”, 틀려도 “펑” 한다. 시끄럽긴 해도 한 쪽을 다 풀었다.', place: 'desk', who: 'child', face: 'cheer', run: 'write', emote: '♪' },
  ],
  'a-green': [
    {
      t: '병원에 들렀다 온다고 한 날부터 박 부장이 내 건강을 챙긴다. 오늘은 책상에 홍삼을 놓고 갔다. 이제 와서 사실대로 말하기도 그래서 그냥 마셨다.',
      place: 'office', who: 'boss', run: 'rest', emote: '땀',
      slip: { t: '치과에 들렀다 온다고 했더니 박 부장이 이번엔 어느 교문이냐고 물었다. 병원 간다고 하고 깃발을 들다 들킨 뒤로는 진짜 아파도 안 믿는다.', place: 'office', who: 'boss', run: 'talk', emote: '땀' },
    },
    { t: '3만 원을 받고 나 대신 깃발을 든 분을 시장에서 만났다. {아이}이/가 먼저 뛰어가 인사했다. 나는 그날 바빠서 못 한 인사를 이제야 드렸다.', place: 'street', who: 'me', face: 'home', run: 'talk' },
    { t: '깃발을 한 번 들어 준 {짝}한테 봉사단 조끼가 따로 나왔다. 다음 달 당번표에는 {짝} 이름이 세 번이나 들어갔다. 싫다더니 벌써 달력에 적어 놨다.', place: 'gate', who: 'partnerOnly', run: 'rest', emote: '땀', fx: '짝체력-1' },
  ],
  'a-teacher-call': [
    { t: '저번에 업어 준 1학년이 마트에서 {아이}을/를 알아보고 뛰어왔다. 오늘도 태워 달라고 해서 또 업어 줬다. 집에서는 막내 같은데 밖에서는 의젓하다.', place: 'store', who: 'me', face: 'shy', run: 'walk' },
    { t: '할머니가 {아이} 앞으로 파스를 한 상자 보내셨다. 애 셋을 업은 줄 아신다. 한 명이라고 말씀드려도 안 믿으신다. 파스는 {짝}이/가 다 쓰게 생겼다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
    { t: '깨진 창문값을 보내고 {아이} 알림장을 폈더니 ‘{나}은/는 창문 얘기만 함’이라고 쓰여 있었다. 1학년 업어 준 건 칭찬도 안 한 게 생각나서 저녁에 다시 얘기했다.', place: 'paper', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-2' },
  ],
  'a-cat': [
    null,
    { t: '청소 석 달을 못 채운 {아이}이/가 이번에는 거북이를 키우자고 한다. “거북이는 느려서 방 더러워도 괜찮아.” 일단 방 청소부터 다시 하기로 했다.', place: 'living', who: 'me', face: 'home', run: 'talk' },
    { t: '{아이}이/가 내가 웃은 날마다 달력에 고양이를 그려 넣는다. 그걸 보고 내가 얼마나 안 웃고 살았는지 알았다. 이번 주는 고양이가 네 마리다.', place: 'dinner', who: 'family', face: 'giggle', run: 'write' },
  ],
  'a-level-test': [
    { t: '대비반에서 사귄 애가 {아이}한테 전화로 문제를 물었다. 둘 다 몰라서 게임 얘기만 하다가 끊었다. 한 달에 16만 원인데 친구라도 사귀었으니 됐다 싶다.', place: 'room', who: 'child', face: 'giggle', run: 'phone', light: 'night' },
    { t: '떨어진 걸 모르는 척하던 {아이}이/가 저녁을 먹다가 “그 학원 떨어진…” 하고 말이 헛나왔다. 우리 둘 다 못 들은 척했다. 이제 얘기를 할 때가 된 것 같다.', place: 'dinner', who: 'family', face: 'startled', run: 'rest', emote: '땀' },
    {
      t: '레벨 테스트에 나온 중2 문제를 {짝}이/가 사흘째 풀고 있다. 화장실에도 들고 들어간다. {아이}은/는 벌써 답을 찾아봤는데 말을 안 해 주고 있다.',
      place: 'hallway', who: 'partner', face: 'giggle', run: 'talk',
      slip: { t: '7번 문제를 적은 냅킨이 분식집 벽에 붙었다. ‘푸시는 분 떡볶이 공짜.’ {아이}이/가 지나갈 때마다 들여다보는데 아직 푼 사람은 없다고 한다.', place: 'snack', who: 'me', face: 'focus', run: 'rest', emote: '?' },
    },
  ],
  'a-quit-call': [
    { t: '학원을 그만둔 {아이}이/가 심심해서 의자 다리마다 양말을 신겨 놨다. 밥을 먹으러 앉던 {짝}이/가 의자째 미끄러졌다. 학원을 다시 보내자는 말이 나왔다.', place: 'kitchen', who: 'family', face: 'startled', run: 'down', emote: '!' },
    { t: '{아이}이/가 학원에 전화할 때 읽은 종이를 옆자리 애들이 베낀 모양이다. 오늘 세 명이 똑같이 읽고 그만뒀다고 최 실장이 전화해서 내가 대신 사과했다.', place: 'academyDesk', who: 'choi', run: 'phone', emote: '땀' },
    { t: '학원을 뺀 요일에는 {아이}이/가 집에서 저녁을 먹는다. 가방을 빨려고 뒤집었더니 날짜가 지난 삼각김밥이 나왔다. 그동안 이걸로 때웠구나 싶었다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', fx: '신뢰+1' },
  ],
  'a-diamond': [
    { t: '할머니가 보내신 반찬통은 {짝}이/가 뚜껑부터 뒤집어 본다. {아이} 줄 돈을 또 숨기셨을까 봐서다. 이번에는 멸치볶음 밑에서 만 원이 나왔다.', place: 'kitchen', who: 'couple', run: 'rest', emote: '돈' },
    { t: '게임값을 갚고 받은 돈으로 산 무릎 담요를 할머니가 아까워서 장롱에 넣어 두셨다. {아이}이/가 꺼내서 덮어 드렸더니 따뜻하다고 좋아하셨다.', place: 'grandma', who: 'grandma', face: 'home', run: 'rest' },
  ],
  'f-knee': [
    { t: '월요일 반차를 또 냈더니 박 부장이 월요일마다 무슨 일 있냐고 물었다. 할머니 무릎이 아프셔서 {아이} 저녁을 챙겨야 한다고 했다. 눈치가 보인다.', place: 'office', who: 'boss', run: 'talk', emote: '땀' },
    {
      t: '{아이}이/가 월요일 계란밥을 이제 안 태운다. 할머니가 전화로 다음 요리를 알려 주셔서 오늘은 김치볶음밥을 했는데 나보다 낫다.',
      place: 'kitchen', who: 'child', face: 'focus', run: 'phone', fx: '스스로+2',
      slip: { t: '밥솥에 {아이}이/가 ‘물 넣었나 보기’라고 써 붙여 놨다. 물 없이 밥을 안친 날 붙인 거다. 그 뒤로는 저녁밥을 맡겨도 걱정이 안 된다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest' },
    },
    { t: '월요일이면 {아이}이/가 삼각김밥으로 저녁을 때우고 학원에 다녀온다. 오늘은 {짝}이/가 할머니가 보내신 곰국을 데워 놨더니 오자마자 두 그릇을 먹었다.', place: 'kitchenNight', who: 'partner', face: 'quiet', run: 'rest', light: 'night', fx: '스트레스+1' },
  ],
  'a-replay': [
    { t: '온라인 숙제를 같이 보기로 했는데 자꾸 내가 존다. {아이}이/가 영상을 멈춰 놓고 깰 때까지 기다려 줬다. 끝까지 보는 게 이렇게 힘든 줄 몰랐다.', place: 'screen', who: 'me', face: 'home', run: 'doze', emote: 'zzz', light: 'night' },
    { t: '온라인 숙제를 빼 달라고 한 뒤로 학원에서 영상을 안 보고 온 애는 {아이} 하나란다. 자리도 맨 앞줄로 바뀌었다. 본인은 칠판이 잘 보인다는데 나는 괜히 눈치가 보인다.', place: 'academy', who: 'teacher', face: 'uneasy', run: 'write' },
    { t: '영상 여섯 개를 한꺼번에 트는 표가 학원에 퍼졌다. 최 실장이 사진을 보내서 이 글씨를 아냐고 물었다. 맨 위에 {아이} 이름이 크게 적혀 있었다.', place: 'chat', who: 'meOnly', face: 'startled', run: 'phone', emote: '!' },
  ],
  'a-level-again': [
    {
      t: '맨 아래 반에 들어간 {아이}이/가 반 이름을 알아 왔다. 새싹, 줄기, 잎, 열매인데 자기는 새싹이란다. 열매 애들은 계단에서도 책을 본다며 놀라워했다.',
      place: 'academy', who: 'child', face: 'focus', run: 'walk',
      slip: { t: '떨어진 학원에서 다음 시험이 5월이라고 문자가 왔다. {아이}이/가 먼저 보고 지웠다고 이를 닦다가 말했다. 보기 싫었을 것 같아서 뭐라고 안 했다.', place: 'hallway', who: 'me', face: 'quiet', run: 'talk' },
    },
    { t: '시험 대신 늦잠을 잔 날, {짝}이/가 가계부에 ‘대비반 48만 원’을 빨간 펜으로 적었다. 아직도 아까운지 자꾸 들여다본다. 나도 안 아까운 건 아니다.', place: 'paper', who: 'child', face: 'quiet', run: 'walk', emote: '돈', fx: '부부-1' },
  ],
  'a-basic': [
    { t: '수학 보충 교실에 애가 한 명 늘었다. 축구하던 {친구}이/가 {아이}을/를 찾으러 왔다가 눌러앉았다. 둘이 다니니까 {아이}도 훨씬 덜 싫어한다.', place: 'classroom', who: 'friend', face: 'home', run: 'write', fx: '친구+1' },
    { t: '작년 문제집을 같이 푸는데 피자가 왔다. {아이}이/가 여덟 조각 중에 여섯 개면 4분의 3이라고 했다. 이제 분수가 좀 되는 것 같아서 한시름 놨다.', place: 'dinner', who: 'me', face: 'proud', run: 'rest', emote: '반짝', fx: '수학+1' },
    { t: '담임 선생님이 수학 보충 안내문을 또 보내셨다. 이번에는 봉투에 넣어 풀로 붙이셨는데 {아이}이/가 뜯지도 않고 가방 밑에 넣어 뒀다. 학원에 다니니까 괜찮겠지 하고 이번에도 신청서를 안 냈다.', place: 'door', who: 'child', face: 'uneasy', run: 'walk' },
  ],
  'f-elevator': [
    { t: '학원 이름을 적어 둔 메모지를 {짝}이/가 장 볼 목록인 줄 알고 들고 나갔다. 마트에서 ‘사고력’은 어느 코너냐고 전화가 왔다.', place: 'store', who: 'partnerOnly', run: 'phone', emote: '?' },
    { t: '{이웃}이/가 밥을 안 먹는다고 {이웃} 엄마가 저녁에 {아이}을/를 보내 달라고 했다. 앞에서 맛있게 먹어 주기만 하면 된다고 했는데 혼자 두 그릇을 먹고 왔다.', place: 'dinner', who: 'friend', face: 'cheer', run: 'rest' },
    { t: '{이웃}이/가 엘리베이터에서 만날 때마다 나한테 기차 설명을 해 준다. 오늘은 두 대를 더 들었다. 집에 와서 보니 아이스크림이 다 녹아 있었다.', place: 'elevator', who: 'meOnly', run: 'rest', emote: '땀' },
  ],
  'a-knock': [
    { t: '방문 앞에 ‘과일은 여기’라고 적힌 작은 상이 나왔다. 배를 깎아 올려놓고 돌아서는데 안에서 포크도 달라고 했다. 내가 심부름꾼이 된 것 같다.', place: 'shutDoor', who: 'meOnly', run: 'walk' },
    {
      t: '빨래를 넣어 주러 {아이} 방문을 열었더니 딸랑 소리가 났다. 문 위에 방울까지 달아 놨다. 두드리고 기다리라는 걸 또 깜빡했다.',
      place: 'room', who: 'me', face: 'sulky', run: 'rest', emote: '!', fx: '신뢰-1',
      slip: { t: '결혼기념일에 달았던 풍선이 쪼그라들어 바닥에 내려왔다. 우리 얼굴이 다 주름졌다. {아이}은/는 내년 건 내가 못 보게 {친구}네 집에서 만들겠단다.', place: 'living', who: 'me', face: 'home', run: 'talk' },
    },
    { t: '안방 문에 노크하라고 종이를 붙였더니 {짝}이/가 제일 잘 지킨다. 자기 방인데도 두 번 두드리고 서 있다. 그냥 들어오라고 해도 재미있어한다.', place: 'hallway', who: 'couple', face: 'giggle', run: 'rest', emote: '♪' },
  ],
  'a-phone-rule': [
    { t: '{짝}이/가 밥상 벌금 저금통을 흔들어 보더니 폰을 꺼냈다. 두 번만 더 걸리면 치킨값이 된단다. {아이}도 옆에서 한 번 더 하라고 부추긴다.', place: 'dinner', who: 'family', face: 'giggle', run: 'phone', emote: '돈' },
    { t: '밥상 규칙이 없어지고 저녁마다 셋이 저마다 폰을 본다. 오늘은 내가 폰을 보다가 국 냄비를 까맣게 태웠다. 아무래도 규칙을 다시 만들어야겠다.', place: 'dinner', who: 'family', face: 'startled', run: 'phone', emote: '!' },
    { t: '저녁마다 폰을 서랍에 넣었더니 {이웃} 엄마가 벨을 눌렀다. 일곱 시만 되면 답이 없어서 와 봤다길래 온 김에 저녁을 같이 먹었다.', place: 'dinner', who: 'moms', run: 'talk' },
  ],
  'a-red': [
    { t: '밤 열 시에 {아이}이/가 단톡방에서 내일은 다 줄무늬를 입기로 했다고 한다. 집에 줄무늬는 내 잠옷밖에 없어서 그걸 소매를 접어 입고 갔다.', place: 'roomDay', who: 'me', face: 'startled', run: 'walk', emote: '땀' },
    { t: '{친구}이/가 저녁마다 전해 주는 소식에 {아이}이/가 코피를 흘렸다는 얘기가 있었다. 나한테는 말도 안 했다. 방에 가 보니 휴지로 코를 막고 만화를 보고 있었다.', place: 'room', who: 'me', face: 'home', run: 'rest', light: 'night' },
    { t: '{친구}이/가 단체 사진을 보더니 {아이}이/가 파란 옷이라서 선생님이 가운데 세우셨다고 했다. 그 얘기를 듣고 {아이}이/가 사진을 떼어 제 방에 붙였다.', place: 'fridge', who: 'friend', face: 'shy', run: 'talk' },
  ],
  'a-chongmu': [
    { t: '내 돈 5천 원을 채웠더니 장부가 안 맞는다. 낸 집은 스물둘인데 돈은 스물세 집 치다. {이웃} 엄마가 두 번 낸 집이 있냐고 물어서 그런가 보다고 했다.', place: 'cafeteria', who: 'moms', run: 'talk', emote: '욱' },
    { t: '{이웃} 엄마가 덜 낸 간식비 천 원이 오늘 왔다. 놀이터에서 {이웃}이/가 백 원짜리로 세어 줬다. 엄마가 창피해서 못 오겠다고 했단다.', place: 'playground', who: 'meOnly', run: 'rest', emote: '돈' },
    { t: '간식비 때문에 전화한 날부터 {이웃} 엄마가 가끔 밤에 잠깐 걷자고 문자를 한다. 오늘도 둘이 동네를 돌고 왔다. 학원 얘기만 빼면 좋은 사람이다.', place: 'street', who: 'moms', run: 'walk', light: 'night', fx: '정보+1 체력-1' },
  ],
  'a-basic-again': [
    { t: '늦어도 된다고 한 뒤로 {아이}이/가 모르는 문제를 안 넘긴다. 오늘은 저녁을 먹다 말고 수학책을 들고 왔다. 먼저 물어보는 게 반가웠다.', place: 'dinner', who: 'me', face: 'focus', run: 'write' },
    { t: '분수로 채운 방학 계획표 맨 밑에 {아이}이/가 작게 ‘{친구} 만나기(되면)’이라고 써 놨다. 아직 한 번도 못 만난 것 같아서 내일은 놀다 오라고 했다.', place: 'paper', who: 'child', face: 'quiet', run: 'write', fx: '친구-2' },
    { t: '‘잘하는 것’ 종이에 적은 대로 {아이}이/가 토요일 점심에 라면을 끓였다. 물을 딱 맞췄다. 먹으면서 수학은 40점이라길래 알았다고 하고 맛있게 먹었다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest' },
  ],
  'a-chuseok': [
    {
      t: '추석에 거의 다 했다고 했더니 사촌이 모르는 문제마다 {아이}한테 전화한다. {아이}은/는 저녁 일곱 시부터 자는 척했다. 내가 한 말 때문에 애가 고생이다.',
      place: 'room', who: 'child', face: 'uneasy', run: 'sleep', emote: '땀',
      slip: { t: '할머니가 전화하시면 {아이}이/가 폰을 들고 방으로 들어간다. 추석에 자기 편을 들어 준 사람은 할머니뿐이란다. 나한테는 아직 덜 풀린 모양이다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'phone' },
    },
    { t: '추석에 {아이}이/가 전을 잘 부쳤더니 큰어머니가 다음 제사 때는 애를 먼저 보내라고 하셨다. {아이}은/는 신이 나서 앞치마부터 사 달라고 했다.', place: 'kitchen', who: 'me', face: 'proud', run: 'phone' },
    { t: '추석에 다 같이 모른다고 한 인수분해를 {짝}이/가 찾아봤다. 밤 열두 시에 나를 깨우더니 우리도 배운 거라고 했다. 둘 다 까맣게 잊고 살았다.', place: 'living', who: 'couple', face: 'sleepy', run: 'talk', emote: '!', light: 'night' },
  ],
  'a-bill': [
    { t: '예비 중1 반은 밤 아홉 시에 끝난다. 데리러 가면 {아이}이/가 안전벨트를 매다가 잠든다. 보고 있으면 안쓰러운데 그만두게 하기도 겁난다.', place: 'carBack', who: 'partner', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night', fx: '피로+1' },
    { t: '서랍에 넣은 예비 중1 반 전단지가 {짝} 베개 밑에서 나왔다. ‘마감 임박’에 밑줄까지 그어 놨다. 나도 불안하긴 마찬가지라 모르는 척 도로 넣었다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest' },
    { t: '수업 하나를 뺀 저녁이라 {아이}이/가 거실에 엎드려 만화를 그린다. {짝}은/는 볼 때마다 오늘 학원 없냐고 묻는다. 노는 걸 보는 게 아직 어색한가 보다.', place: 'living', who: 'family', face: 'home', run: 'write' },
  ],
  'f-healthy': [
    { t: '{이웃} 엄마가 접시에 약과를 담아 보냈다. 이번에는 우리가 보낼 차례인데 냉장고에 아무것도 없어서 {짝}이/가 빈 접시를 들고 마트에 다녀왔다.', place: 'door', who: 'couple', run: 'walk', emote: '땀', light: 'night' },
    { t: '{이웃} 엄마한테 {아이}은/는 건강하다는 말을 들은 뒤로 {짝}이/가 아침마다 {아이}이랑/랑 줄넘기를 한다. 그런데 사흘 만에 {짝}만 몸살이 났다.', place: 'playground', who: 'partner', face: 'cheer', run: 'cheer' },
    { t: '{아이}이/가 {이웃}한테 영재원 문제를 하나 얻어 와서 둘이 거실 바닥에 엎드려 풀었다. 답이 서로 다르다고 {이웃} 엄마가 데리러 와도 안 일어났다.', place: 'living', who: 'friend', face: 'focus', run: 'write', light: 'night' },
  ],
  'a-lie-gift': [
    { t: '수학책 일곱 권을 돌려 드리겠다고 했더니 큰어머니가 그거 오면 그 집 애가 또 봐야 된다고 말렸다. 상자는 {아이} 책상 밑에서 발 받침으로 쓴다.', place: 'desk', who: 'child', face: 'home', run: 'rest' },
    { t: '거실 책장에 꽂아 둔 고등학교 수학책을 할머니가 사진으로 찍어 가셨다. 밤에 큰아버지가 그걸 벌써 다 뗐냐고 전화하셔서 진땀을 뺐다.', place: 'living', who: 'me', face: 'startled', run: 'phone', emote: '땀', light: 'night' },
  ],
  'a-graduation': [
    { t: '졸업식 날 산 우산이 벌써 없다. 비를 맞고 들어온 {아이}이/가 중학교에서 새로 만난 애한테 빌려줬다고 한다. “이름은 내일 물어볼게.”', place: 'door', who: 'me', face: 'home', run: 'walk', light: 'rain', fx: '친구+2', w: 4 },
    {
      t: '{친구}이/가 길에서 할머니를 보고 뛰어와 중학교에는 급식상이 없다고 했다. 졸업식 날 고기를 싸 주신 할머니가 이번에는 붕어빵을 사 주셨다.',
      place: 'street', who: 'grandma', face: 'giggle', run: 'talk', w: 3,
      slip: { t: '졸업식 고깃값 절반을 할머니가 내신 걸 {짝}이/가 뒤늦게 알고 밤에 그만큼 보내 드렸다. 아침에 보니 돈이 그대로 돌아와 있었다.', place: 'kitchenNight', who: 'couple', run: 'phone', emote: '돈', light: 'night' },
    },
    { t: '나중에 나한테도 상을 준다던 {아이}이/가 공책을 찢어 왔다. ‘안 따라온 상. 위 사람은 졸업식 날 친구들이랑 놀 때 따라오지 않았습니다.’', place: 'living', who: 'me', face: 'shy', run: 'rest', emote: '♥', fx: '신뢰+2' },
  ],
  // ── 중학교 ──
  'a-bus': [
    {
      t: '학교 앞 분식집 사장님이 {아이} 앞에서 저번에 버스 뒤에 바짝 붙어 오신 분 아니냐고 물으셨다. {아이}이/가 나를 쳐다봐서 그날 일을 다 털어놨다.',
      place: 'snack', who: 'me', face: 'startled', run: 'rest', emote: '땀', w: 3,
      slip: { t: '버스를 따라간 뒤로 차 열쇠는 {아이}이/가 갖고 있다. 장 보러 간다고 말해야 내준다. 내가 한 짓이 있어서 뭐라고 하지도 못한다.', place: 'door', who: 'me', face: 'sulky', run: 'rest', w: 3 },
    },
    { t: '중학교 가는 버스가 안 와서 {아이}이/가 {친구}이랑/랑 네 정거장을 걸어갔다고 한다. 전에 둘이 와 본 길이라 하나도 안 헤맸단다.', place: 'street', who: 'friend', face: 'school', run: 'walk', w: 3 },
  ],
  'f-junior': [
    { t: '일찍 들어갔더니 상에 내 수저가 없었다. 후배 일을 해 주느라 저녁 약속을 어긴 날부터 안 놓았다고 한다. 할 말이 없어서 내가 꺼내 놓고 앉았다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1' },
    { t: '팀장이 된 후배가 다섯 시에 와서 이건 내일 줘도 된다고 했다. 퇴근 직전에 일을 주던 사람이 요즘은 다섯 시에 온다. 그것만 해도 고맙다.', place: 'office', who: 'meOnly', run: 'talk', emote: '땀' },
    { t: '옆 팀 팀장이 되고 처음으로 밤 열 시에 들어갔다. {아이}은/는 저녁을 먼저 먹고 벌써 자고 있었다. 월급은 올랐는데 얼굴 볼 시간이 줄었다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
  ],
  'f-date': [
    { t: '용돈을 당겨 쓴 {아이}이/가 보름째 버스도 안 타고 걸어 다닌다. {그애}이랑/랑 찍은 네 컷 사진은 폰 뒤에 끼워 놓고 자꾸 본다.', place: 'street', who: 'child', face: 'school', run: 'walk' },
    { t: '데이트할 돈을 다 모은 {아이}이/가 아직도 팔 물건을 찾는다. 오늘은 부엌에서 와플 기계를 들고 나왔다. 안 쓰긴 하는데 아까워서 못 팔게 했다.', place: 'kitchen', who: 'me', face: 'cheer', run: 'walk', emote: '돈' },
    { t: '도서관 앞 공원에 들렀다 온 {아이}이/가 {짝}한테 사진을 보여 줬다. 자판기는 없어졌어도 의자는 그대로였다. {짝}이/가 주말에 한번 가 보자고 했다.', place: 'living', who: 'partner', face: 'home', run: 'phone', fx: '짝신뢰+1' },
  ],
  'f-gloves': [
    { t: '{아이} 장갑이 짝짝이라 물어보니 {그애}이랑/랑 한 짝씩 바꿔 꼈단다. 그 얘기를 들은 {짝}이/가 저녁에 우리도 산책을 가자고 했다.', place: 'door', who: 'family', face: 'shy', run: 'rest' },
    { t: '내가 큰 소리로 이름을 부른 뒤로 {아이}이/가 버스 타는 정류장을 바꿨다. 한 정거장을 더 걸어 다니느라 볼이 빨개져서 들어온다. 창피했다는데 부를 때는 생각을 못 했다.', place: 'busStop', who: 'child', face: 'sulky', run: 'walk', fx: '신뢰-1' },
    { t: '플래시가 터진 사진을 {짝}이/가 안 지웠다. 구석에 장갑 낀 손 두 개가 찍혀 있다. {아이}한테 말하면 난리가 날 것 같아서 둘만 알고 있기로 했다.', place: 'living', who: 'couple', face: 'startled', run: 'phone', emote: '!' },
  ],
  'c-vac': [
    { t: '특강 선생님이 앞 단원을 안 배운 사람이 있냐고 또 물었다고 한다. 이번에는 {아이}이/가 손을 들었더니 여섯 명이 따라 들었다. 용기를 낸 게 기특하다.', place: 'academy', who: 'teacher', face: 'focus', run: 'write', fx: '수학+1' },
    { t: '겨울방학 내내 논 {아이}이/가 요즘은 귤껍질로 코끼리를 만들어 식탁에 늘어놓는다. {짝}이/가 이건 고1 수학 어디에 나오냐고 한마디 했다가 {아이}한테 눈총을 받았다.', place: 'kitchen', who: 'partner', face: 'giggle', run: 'rest', emote: '?' },
    { t: '집에서 가르친다고 했더니 내가 {아이}한테 숙제를 받는다. 두 문제인데 하나를 못 풀었다. 학원비가 왜 비싼지 이제 좀 알겠다.', place: 'roomDay', who: 'meOnly', face: 'uneasy', run: 'write', emote: '땀' },
  ],
  'f-hangup': [
    {
      t: '{그애}한테 한 번 인사했더니 통화가 끝날 때마다 {아이}이/가 나를 부른다. 밤 열두 시에 자다가 일어나서 {그애}한테 잘 자라고 하고 도로 누웠다.',
      place: 'hallway', who: 'me', face: 'shy', run: 'phone', emote: 'zzz', light: 'night',
      slip: { t: '{아이} 방 쓰레기통에서 ‘{그애}에게’까지만 쓴 편지지가 여러 장 나왔다. 통화를 안 하던 밤에 쓴 모양이다. 못 본 걸로 하고 그대로 버렸다.', place: 'room', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
    },
    {
      t: '아침 6시 반마다 {그애} 전화가 와서 {짝}이/가 먼저 깬다. 이왕 깼으니 아침을 한다고 한다. 덕분에 요즘은 다들 밥을 먹고 나간다.',
      place: 'kitchen', who: 'partner', face: 'sleepy', run: 'phone', light: 'dusk',
      slip: { t: '밤 열한 시에 끊기로 한 {그애} 전화가 이제는 안 온다. {아이}이/가 그 시간이면 부엌에 나와서 물만 마시고 들어간다. 뭐라고 해 줘야 할지 모르겠다.', place: 'kitchenNight', who: 'child', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '의욕-1' },
    },
    {
      t: '{그애}이/가 주말 공부를 하러 오면서 참외를 사 왔다. {아이}이/가 깎겠다고 나서서 반은 버렸다. 문제집은 두 쪽을 풀었는데 둘 다 즐거워 보였다.',
      place: 'kitchen', who: 'crush', face: 'shy', run: 'rest',
      slip: { t: '{그애}이/가 안 먹고 간 딸기가 물러서 {아이}이/가 잼을 만들었다. 설탕을 너무 넣어 딱딱해졌다. 속상해 보여서 맛있다고 하고 빵에 발라 먹었다.', place: 'kitchen', who: 'child', face: 'quiet', run: 'write', w: 2 },
    },
  ],
  'c-ask': [
    { t: '언덕만 보고 학교를 지우던 {아이}이/가 먼저 고등학교 얘기를 꺼냈다. 급식 사진이랑 걸어가는 시간을 알아 왔다. 이제라도 관심이 생겨서 다행이다.', place: 'screen', who: 'me', face: 'focus', run: 'talk', fx: '의욕+1' },
    { t: '내신을 보고 고르라고 했더니 {아이}이/가 학교를 하나씩 알아봤다. 그런데 언덕이 있는지만 잔뜩 적어 놨다. 이번 주말에 같이 다시 보기로 했다.', place: 'paper', who: 'me', face: 'sulky', run: 'write' },
  ],
  'f-bothmoms': [
    { t: '평일에는 학교에서만 만나기로 한 {아이}이/가 도서관에 간다고 나갔다. 저녁에 {그애} 엄마한테서 그 집 애도 오늘 도서관에 갔다고 문자가 왔다.', place: 'chat', who: 'meOnly', run: 'phone', emote: '!' },
    { t: '신발장에 있던 {그애}네 우산을 {아이}이/가 비도 안 오는 날 하나만 들고 나갔다. 한꺼번에 돌려주면 갈 일이 없어서 그러는 것 같길래 모르는 척했다.', place: 'door', who: 'me', face: 'shy', run: 'rest' },
    { t: '{그애} 엄마랑 커피를 마신 날 {아이}한테는 치과에 갔다고 했다. 그런데 {그애} 엄마도 똑같이 둘러댄 모양이다. {아이}이/가 둘이 같은 치과냐고 물었다.', place: 'kitchen', who: 'me', face: 'uneasy', run: 'talk', emote: '땀' },
  ],
  'c-office': [
    { t: '방 좀 치우라고 했더니 {아이}이/가 “네, 부장님” 한다. 하루 종일 회사에 따라와서 배워 간 말이다. 웃기긴 한데 방은 그대로다.', place: 'peek', who: 'me', face: 'giggle', run: 'rest' },
    { t: '직장 따라가기 숙제에 선생님이 과자 말고 {나} 얘기도 궁금하다고 적어 주셨다. {아이}이/가 회사에서 진짜 뭐 하냐고 묻는데 막상 말하려니 쑥스러웠다.', place: 'kitchen', who: 'me', face: 'home', run: 'write', emote: '?', fx: '신뢰+1' },
    { t: '토요일 영수증을 찾아 줬다고 박 부장이 {아이}한테 문화상품권을 보냈다. 재미를 붙인 {아이}이/가 우리 집 카드 영수증까지 펴 놓고 나를 불렀다.', place: 'dinner', who: 'me', face: 'focus', run: 'rest', emote: '돈' },
  ],
  'f-trains': [
    { t: '{이웃} 엄마가 도로 가져간 기차 서른한 대를 거실에 줄 세워 놨다. 아침마다 맨 앞 기차가 바뀌어 있는데 {이웃}한테는 모르는 척하고 있다고 했다.', place: 'living', who: 'moms', run: 'talk' },
    { t: '{이웃}이/가 저녁마다 창고에 맡긴 기차를 보러 온다. {아이}이/가 창고 열쇠를 들고 같이 나간다. 저렇게 좋아하는 걸 버렸으면 큰일 날 뻔했다.', place: 'door', who: 'friend', face: 'home', run: 'walk', light: 'night' },
    { t: '{이웃} 가방에 바퀴 하나 빠진 기차가 매달려 있다. 나를 보자 가방을 뒤로 돌렸다. 고등학교 가면 다 잊는다고 한 내 말을 제 엄마한테 들은 것 같다.', place: 'elevator', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
  ],
  'c-office2': [
    { t: '박 부장네 둘째가 직장 따라가기 숙제를 하러 회사에 왔다. 박 부장이 온종일 존댓말을 썼다. 회사에서 저렇게 조심하는 건 처음 봤다.', place: 'office', who: 'boss', run: 'rest' },
    { t: '박 부장이 점심때 옆에 앉더니, 안 묻고 기다렸더니 애가 사흘째 말이 없다고 했다. 비결이 있는 척한 게 나라서 미안했다. 사실 우리 집도 그렇다고 했다.', place: 'cafeteria', who: 'boss', run: 'talk', emote: '땀' },
  ],
  'f-apprentice': [
    { t: '{단짝}이/가 집에서 만든 제육볶음 사진을 보냈는데 새까맣게 탔다. {아이}이/가 전화를 걸어 불 세기부터 알려 줬다. 둘이 요리 얘기로 한 시간을 떠들었다.', place: 'chat', who: 'friend', face: 'giggle', run: 'phone' },
    { t: '{단짝}이/가 제육볶음을 또 해 주러 온다고 한다. 저번에 탄 걸 {아이}이/가 먹을 만하다고 해 버려서 그렇다. {아이}이/가 그날은 우리끼리 밥을 먼저 먹자고 했다.', place: 'kitchen', who: 'me', face: 'uneasy', run: 'talk', emote: '땀' },
    { t: '내가 프라이팬을 뺏은 날부터 {단짝}이/가 밥을 먹으러 와도 부엌에는 안 들어온다. 도와준다고 한 건데 서운했나 보다. 다음에는 끝까지 맡겨야겠다.', place: 'dinner', who: 'friend', face: 'quiet', run: 'rest', fx: '친구-1' },
  ],
  // ── 고등학교 ──
  'f-dinnerguest': [
    { t: '{그애}이/가 우리 집 계란말이를 다섯 개나 먹고 간 뒤로 {아이}이/가 하는 법을 물었다. 네 줄 말아서 세 줄이 터져서 안 터진 것만 담아 갔다.', place: 'kitchen', who: 'me', face: 'focus', run: 'rest' },
    { t: '{그애}이/가 온 식구 앞에서 {아이}은/는 먼저 웃는 버릇이 좋다고 했다. 그 뒤로 {아이}이/가 웃을 때마다 입을 막는다. 그걸 보면 내가 웃음이 난다.', place: 'dinner', who: 'me', face: 'shy', run: 'rest', emote: '!' },
    { t: '앨범에서 빨간 대야 사진이 없어졌다. {아이}이/가 {그애} 아기 때 사진이랑 맞바꿨다. 모르는 아기가 우리 앨범에 있으니 이상한데 귀엽긴 하다.', place: 'living', who: 'me', face: 'shy', run: 'rest' },
  ],
  'f-twostops': [
    { t: '{아이}이/가 {그애}이랑/랑 얘기하다가 내릴 데를 세 정거장이나 지나쳐서 걸어왔다고 한다. 발뒤꿈치가 다 까졌는데도 싱글벙글이길래 약만 발라 줬다.', place: 'door', who: 'me', face: 'shy', run: 'walk' },
    { t: '{아이}이/가 요즘도 가끔 두 정거장 먼저 내려서 걸어온다. 걸으면서 심심하다고 나한테 전화를 한다. 별 얘기는 안 해도 그 전화가 은근히 기다려진다.', place: 'wayHome', who: 'child', face: 'home', run: 'phone', fx: '신뢰+1' },
    { t: '차는 됐고 버스만 타겠다는 {아이}이/가 아침마다 머리를 감느라 보름 만에 샴푸 한 통을 다 썼다. {짝}은/는 태워다 주는 게 더 싸겠다고 한다.', place: 'hallway', who: 'partner', face: 'shy', run: 'walk' },
  ],
  'c-drawer': [
    { t: '냄비 받침으로 쓰던 자사고 책자가 없어졌다 싶었는데 {짝} 서랍에 있었다. 뚝배기 자국이 난 걸 비닐에 싸 놨다. 아직 미련이 남은 모양이다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
    { t: '책자를 버린 {짝}이/가 이제 {아이} 학교 홈페이지를 본다. 목요일마다 고기가 나오냐고 물었다. 입학하고 처음으로 지금 학교에 관심을 보였다.', place: 'living', who: 'partner', face: 'home', run: 'phone', emote: '?', fx: '짝신뢰+1' },
  ],
  'c-mistake': [
    { t: '지하 주차장에 가면 {아이}이/가 먼저 내려서 저번에 긁은 기둥 앞에 선다. “더, 더, 스톱.” 28만 원이 아직 아깝다고 한다.', place: 'carFront', who: 'me', face: 'focus', run: 'rest' },
    { t: '주차랑 시험이 같냐고 우긴 뒤로 내가 물만 쏟아도 {아이}이/가 방에서 나와 그건 실수냐 실력이냐고 묻는다. 이제 실수했다고 혼내기는 어렵겠다.', place: 'shutDoor', who: 'meOnly', run: 'rest' },
  ],
  'd-lasttrip': [
    { t: '강릉에서 {아이}이/가 고스톱으로 딴 4만 원으로 문제집을 세 권 샀다. 첫 장마다 ‘{다른부모} 협찬’이라고 적어 놨다. {짝}은/는 그걸 보고 좋아했다.', place: 'desk', who: 'partner', face: 'focus', run: 'write' },
    { t: '바다에 다녀온 신발에서 아직도 모래가 나온다. {아이}이/가 신발을 털다가 조개껍데기를 하나 찾아서 필통에 넣어 다닌다.', place: 'door', who: 'child', face: 'home', run: 'walk' },
    { t: '전화를 걸었더니 {아이} 주머니에서 “올해 11월 20일, 강릉” 하는 내 목소리가 났다. 그때 녹음한 약속을 벨소리로 해 놨다. 이제 안 갈 수가 없다.', place: 'store', who: 'me', face: 'giggle', run: 'phone', emote: '!' },
  ],
  'd-grade-lie': [
    { t: '내가 등급을 고쳐 쓴 단톡방에 2반 엄마가 학원 앞 차에서 김밥 먹는 사진을 올렸다. 나도 두 대 뒤에 있었는데, 1이라고 썼던 게 창피해서 아는 척을 못 했다.', place: 'carsNight', who: 'meOnly', run: 'phone', light: 'night', fx: '정보+1' },
    null,
    { t: '반장 엄마가 마트에서 내 팔을 잡았다. 내가 메시지를 지운 날부터 걱정했다고 한다. 힘들면 언제든 말하라는데 하마터면 거기서 울 뻔했다.', place: 'store', who: 'moms', run: 'talk', emote: '땀' },
  ],
  'd-myplan-june': [
    { t: '{아이}이/가 세 줄짜리 계획표에서 자는 시간을 열두 시 반에서 한 시로 고쳤다. 몰래 어기지 않고 먼저 들고 와서 말하니 뭐라고 할 게 없었다.', place: 'desk', who: 'me', face: 'home', run: 'write', fx: '스스로+1' },
    { t: '냄비 받침이 된 ‘운영 계획’이 찢어졌다. {아이}이/가 2학기 것은 두꺼운 종이에 뽑았다. 첫 줄은 이번에도 열두 시에 자기인데 지킬지는 모르겠다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'rest' },
    { t: '{아이}이/가 계획표에 하루도 안 빼고 동그라미를 쳤다. 그런데 오늘은 수요일인데 금요일 칸까지 쳐 놨다. 말을 할까 하다가 며칠 더 두고 보기로 했다.', place: 'paper', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '...', light: 'night', fx: '신뢰-1' },
  ],
  'd-fortune': [
    { t: '{짝}이/가 점집 말에 맞는 대학마다 지도에 별을 그렸다. 그런데 {아이}이/가 가고 싶다던 대학은 하나도 없어서 애가 보기 전에 치우라고 했다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
    { t: '점집 말대로 갖다 놓은 물건을 {아이}이/가 거실로 내놨다. 그러더니 모의고사 날 아침에는 도로 책상에 놓고 나갔다. 저도 불안하긴 한가 보다.', place: 'roomDay', who: 'meOnly', run: 'rest', emote: '!', fx: '운+1' },
    { t: '박 부장이 이름에 받침 없는 대학을 줄줄이 적어서 코팅까지 해 왔다. 둘이 갔던 두 번째 점집에서 들은 말 때문이다. 고맙긴 한데 어디다 둬야 할지 모르겠다.', place: 'office', who: 'boss', run: 'talk' },
  ],
  'd-yearbook': [
    {
      t: '졸업 사진에 쓴 새우 이불을 {아이}이/가 그대로 덮고 잔다. 볼에 단추 자국이 찍힌 채로 학교에 갔다. 고3인데도 이럴 때 보면 아직 애다.',
      place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'dusk',
      slip: { t: '졸업 사진 속 이름표 때문에 {아이} 별명이 명란이 됐다. 급식에 알탕이 나온 날에는 옆 반 애들까지 인사하러 왔다고 한다. 본인은 싫지 않은 것 같다.', place: 'cafeteria', who: 'friend', face: 'giggle', run: 'talk' },
    },
    { t: '할머니가 전화해서 교복 사진에 같이 찍힌 배추 안부부터 물으셨다. {아이} 얘기는 그다음이었다. {아이}은/는 배추한테 밀렸다고 투덜댔다.', place: 'living', who: 'me', face: 'giggle', run: 'phone' },
    { t: '{아이}이/가 키를 재 달라며 벽에 기대섰다. 졸업 사진에서 배추를 맡은 애들이 다 자기보다 커서 신경이 쓰이는 모양이다. 재 보니 그래도 작년보다 컸다.', place: 'room', who: 'me', face: 'home', run: 'rest' },
  ],
  'd-fine-jar': [
    { t: '박 부장이 일요일에 또 불렀다. 벌금통에 만 원을 넣고 나갔다. 저녁에 돌아오니 둘이 먼저 먹고 내 몫을 덮어 놨다. 고3 일요일인데 미안했다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'walk', light: 'night' },
    { t: '이번 일요일은 {아이}이/가 독서실에 간다며 벌금통에 만 원을 넣었다. 고3이 처음 낸 벌금이다. 저녁은 {짝}이랑/랑 둘이 먹었는데 집이 휑했다.', place: 'dinner', who: 'family', face: 'home', run: 'walk', emote: '돈' },
    { t: '벌금이 5만 원이 되자 {짝}이/가 일요일마다 여섯 시 전에 뛰어 들어온다. 오늘은 계단에서 신발까지 벗겨졌다고 한다. 요즘은 셋이 제시간에 먹는다.', place: 'door', who: 'partner', face: 'startled', run: 'walk', emote: '땀' },
  ],
  'd-lastexam': [
    { t: '{짝}이/가 계산해서 골라 둔 대학이 열 군데였는데, 선생님이 알려 주신 평균을 넣으니 세 군데가 남았다. 속은 쓰리지만 원서 쓰기 전에 알아서 다행이다.', place: 'screen', who: 'family', face: 'quiet', run: 'rest', emote: '...' },
    { t: '입시 사이트에 내신을 넣은 날부터 {아이} 폰에 대학 문자가 날마다 온다. {짝}이랑/랑 나는 아직도 평균 내는 법을 두고 다툰다.', place: 'chat', who: 'couple', run: 'phone', emote: '욱' },
    { t: '{아이}이/가 모의시험을 보고 왔다. 냉면집에서 말한 대로 이번에는 화장실에 한 번도 안 갔다고 한다. 점수는 저번이랑 똑같지만 덜 떨었다니 됐다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
  ],
  'e-ricecake': [
    { t: '{짝}이/가 내 이름으로 큰집에 귤 한 상자를 부쳤다. 서운하다고 한 게 나라서 그랬단다. 큰집에서 고맙다고 전화가 와서 나도 좀 풀렸다.', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'phone', emote: '땀', fx: '부부-1' },
    {
      t: '떡을 돌린 집마다 만나면 시험은 잘 봤냐고 묻는다. 오늘은 재활용을 버리다가 세 집을 만났다. 걱정해 주는 건 알지만 당분간 밤늦게 버려야겠다.',
      place: 'street', who: 'moms', face: 'uneasy', run: 'talk', emote: '땀',
      slip: { t: '응원 카드를 돌려받은 집에서 카드를 또 보내왔다. 이번에는 꼭 뜯어 보라고 적혀 있다. 현관에 서서 읽었는데 고맙고 미안해서 바로 전화했다.', place: 'door', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '땀' },
    },
    { t: '떡을 먹고 체한 뒤로 {짝}은/는 떡집 앞도 안 지나간다. 냉동실에 남은 떡은 {아이}이/가 날마다 꿀에 찍어 먹는다. 잘 먹는 걸 보니 마음이 놓인다.', place: 'kitchen', who: 'partner', face: 'home', run: 'rest' },
  ],
  'e-ticket': [
    {
      t: '성적표가 나와서 보니 몰래 매긴 점수는 {짝}이/가 맞고 내가 틀렸다. {아이}은/는 이제 둘 다 제 점수를 몰래 매기지 말라고 했다.',
      place: 'dinner', who: 'family', face: 'quiet', run: 'rest', emote: '...',
      slip: { t: '수험표를 깔고 앉은 바지에서 빨간 동그라미가 안 지워진다. 그걸 입고 쓰레기를 버리러 가는데 {아이}이/가 뒤에서 몇 개인지 세어서 둘 다 웃었다.', place: 'door', who: 'me', face: 'giggle', run: 'walk', emote: '땀' },
    },
    { t: '{아이}이/가 서랍에서 수험표를 꺼내 와 성적표랑 같이 맞춰 보자고 했다. 국어는 둘이 맞춰 본 그대로였다. 수학은 {아이}이/가 혼자 보겠다고 했다.', place: 'kitchenNight', who: 'me', face: 'uneasy', run: 'rest', light: 'night' },
    { t: '둘이 짜고 물어본 걸 들켜서 대학 질문은 한 사람당 하루에 하나만 하기로 했다. {짝}은/는 아침 일곱 시에 벌써 썼다. 나는 참다가 저녁에 묻는다.', place: 'kitchen', who: 'family', face: 'sulky', run: 'talk', emote: '?' },
  ],
  'e-booksout': [
    { t: '성적표가 나오자 {아이}이/가 김치냉장고 뒤에 숨겨 둔 수학 두 권을 꺼내 왔다. 한 문제만 확인해 보겠다는데 옆에서 말도 못 붙였다.', place: 'dinner', who: 'me', face: 'quiet', run: 'write', light: 'night' },
    { t: '장롱에서 이불을 꺼내던 {짝} 발등에 수학 문제집이 떨어졌다. {아이}이/가 들을까 봐 소리도 못 냈다. 두 권 다 안 보이게 더 깊이 넣어 뒀다.', place: 'roomDay', who: 'couple', face: 'startled', run: 'rest', emote: '!' },
    { t: '문제집을 싹 버린 책장에 {아이}이/가 운동화랑 컵라면을 올려놨다. 오답 노트를 가져간 집에서 뒷장은 없냐고 벨을 눌렀는데, 벌써 다 버린 뒤였다.', place: 'door', who: 'me', face: 'home', run: 'rest', emote: '?' },
  ],
  'e-profile': [
    null,
    null,
    { t: '반장 엄마가 합격 떡을 돌리면서 그때 엄지를 보내 줘서 고맙다고 쪽지를 넣었다. 그 엄지는 {짝}이/가 보낸 거다. 부러워도 축하해 주길 잘했다.', place: 'door', who: 'couple', face: 'home', run: 'rest' },
  ],
  // ── 이사 ──
  'z-child-go': [
    { t: '대치동 부동산에서 {짝}한테 날마다 문자가 온다. 방은 하나 적은데 값은 더 비싸다. {아이}은/는 좋아하는 가수 회사가 가깝다고 벌써 들떠 있다.', place: 'living', who: 'partner', face: 'uneasy', run: 'phone', emote: '돈' },
    { t: '가수 회사 앞에 다녀온 {아이}이/가 경비 아저씨만 보고 왔다고 한다. 그 뒤로 이사 얘기는 쏙 들어갔다. 집을 안 알아봐도 되니 나는 한시름 놨다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
    { t: '여긴 환경이 안 된다던 {아이}이/가 책상을 창가로 옮겼길래 스탠드도 새로 달아 줬다. 이제 됐냐고 했더니 이번에는 의자가 삐걱거린다고 한다.', place: 'desk', who: 'me', face: 'sulky', run: 'rest' },
  ],
  // ── 고비 ──
  'h-enough': [
    { t: '본전을 뽑겠다던 {아이}이/가 질문을 안 끝낸다고 학원에서 전화가 왔다. 선생님이 퇴근을 못 하신다고 했다. 죄송해서 하루에 세 개만 하라고 했다.', place: 'academyDesk', who: 'meOnly', run: 'phone', emote: '땀' },
    { t: '학원 버스가 지나가자 {아이}이/가 고개를 돌려 끝까지 봤다. 쉬기로 한 석 달에서 아직 두 달이 넘게 남았다. 보내고 싶은 마음은 나도 굴뚝같다.', place: 'street', who: 'me', face: 'quiet', run: 'walk', emote: '...', fx: '의욕-1' },
    { t: '가계부를 같이 본 뒤로 {아이}이/가 마트에서 내 카트를 검사한다. 맥주도 두 캔은 도로 갖다 놨다. 귀찮기는 해도 이번 달은 좀 덜 썼다.', place: 'store', who: 'me', face: 'focus', run: 'walk', emote: '돈' },
  ],
  'h-listless': [
    {
      t: (s) =>
        s.count['h-listless'] % 2 === 0
          ? '색깔별로 고르던 레고로 {아이}이/가 집을 한 채 지었다. 문이 없길래 어디로 들어가냐고 물었더니 “몰라” 했다. 뭐라도 만드는 걸 보니 좀 나아진 것 같다.'
          : '하루를 푹 쉬고 나니 {아이}이/가 “아무거나” 말고 비빔면이 먹고 싶다고 했다. 밀린 숙제는 그대로지만 먹고 싶은 게 생겼다니 반가웠다.',
      place: 'room', who: 'me', face: 'home', run: 'rest', fx: '의욕+1',
    },
    {
      t: (s) =>
        s.count['h-listless'] % 2 === 0
          ? '{아이}이/가 붙여 둔 과목별 값표에서 수학이 5만 원에서 7만 원이 됐다. 시험 범위가 늘어서란다. 책은 아직 펴지도 않았다. 시작을 잘못한 것 같다.'
          : '90점을 넘고 운동화를 받은 {아이}이/가 책상에 앉기 전에 이건 얼마짜리냐고 묻는다. 그건 그냥 하는 거라고 했더니 숙제를 들고 도로 누웠다.',
      place: 'desk', who: 'me', face: 'sulky', run: 'rest', emote: '돈', fx: '스스로-1',
    },
    {
      t: (s) =>
        s.count['h-listless'] % 2 === 0
          ? '베개를 들고 {아이} 방에 갔더니 벽 쪽으로 붙어 자리를 내줬다. 천장 얼룩이 토끼 같다는 얘기를 하다가 둘 다 그대로 잠들었다.'
          : '책장 옆면에 있던 크레파스 그림 옆에 {아이}이/가 연필로 나를 하나 더 그렸다. 이번에는 머리카락이 열 가닥이 넘는다. “지금은 이 정도 있어.”',
      place: 'room', who: 'me', face: 'home', run: 'rest',
    },
  ],
  'h-big-loan': [
    { t: '5백만 원을 받은 친구가 가게에 밥 먹으러 오라고 또 전화했다. {짝}은/는 바쁘다고 했다. 그 친구가 보낸 김도 안 먹는 걸 보니 아직 속상한가 보다.', place: 'dinner', who: 'couple', face: 'quiet', run: 'phone', fx: '부부-1' },
    { t: '내 이름으로 대출받아 준 친구 가게에 가 봤는데 대낮에 불이 꺼져 있었다. 전화하니 일찍 닫았다고 한다. {짝}한테는 아직 말을 못 했다. 걱정이다.', place: 'street', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '...', w: 6 },
    { t: '대출을 못 해 준다고 한 친구를 동창 모임에서 만났다. 멀리 떨어져 앉아서 어색했는데, 집에 갈 때 그 친구가 먼저 내 구두를 꺼내 줬다.', place: 'snack', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
  ],
  'h-lock': [
    {
      t: (s) =>
        s.count['h-lock'] % 2 === 0
          ? '밥을 남겨 놨다고 카톡을 보내니 {아이}이/가 나와서 다 먹었다. 들어가면서 방문은 또 잠갔다. 그래도 얼굴은 봤으니 오늘은 됐다.'
          : '{아이}한테서 오늘 뭐 남냐고 먼저 카톡이 왔다. 저녁을 하기도 전이다. 방문은 아직 잠겨 있지만 먼저 말을 거니 살 것 같아서 밥을 넉넉히 했다.',
      place: 'kitchenNight', who: 'meOnly', face: 'home', run: 'phone', light: 'night',
    },
    {
      t: (s) =>
        s.count['h-lock'] % 2 === 0
          ? '문고리를 또 떼어 낸 {아이} 방문은 바람만 불어도 열린다. {아이}이/가 그때마다 발로 밀어 닫는다. 밥 먹으라고 해도 말없이 손짓만 한다.'
          : '문고리를 떼어 낸 {아이} 방은 열 시면 불이 꺼진다. 자는 줄 알았는데 이불 속에서 폰을 보고 있었다. 이름을 불러도 대답이 없다. 사이만 나빠졌다.',
      place: 'room', who: 'me', face: 'quiet', run: 'rest', light: 'night', fx: '신뢰-2',
    },
    {
      t: (s) =>
        s.count['h-lock'] % 2 === 0
          ? '“택배 왔다”가 이제 안 통한다. {아이}이/가 방 안에서 무슨 택배냐고 묻는데 대답을 못 했다. 그래도 그럴 줄 알았다며 문은 열어 줬다.'
          : '택배라고 속인 뒤로는 진짜 택배가 와도 {아이}이/가 문틈으로 진짜냐고 묻는다. 그래도 문이 하루에 한 번쯤은 열린다. 속인 건 사과했다.',
      place: 'door', who: 'me', face: 'home', run: 'talk', emote: '?',
      slip: { t: '택배라는 말에 속은 뒤로 {아이}이/가 안 나온다. 진짜 택배 상자도 방문 앞에 사흘이나 그대로 있었다. 장난 한 번이 이렇게 오래갈 줄 몰랐다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
    },
  ],
  'h-big-car': [
    { t: '중고차로 바꾸고 처음 간 휴게소에서 {아이}이/가 보닛을 만져 보고 안 뜨겁다고 했다. 전에는 휴게소에 설 때마다 그게 걱정이었는데 이제 한시름 놨다.', place: 'snack', who: 'family', face: 'home', run: 'rest' },
    {
      t: '엔진만 바꾼 차로 세차장에 갔더니 직원이 폐차하실 거면 세차는 안 하셔도 된다고 했다. 엔진은 새거라고 말해 봤는데 안 믿는 것 같았다.',
      place: 'carFront', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀',
      slip: { t: '고치는 데 든 돈이 차값을 넘겼다. {짝}은/는 시동을 걸 때마다 조심하고 {아이}은/는 내릴 때 차에 수고했다고 한다. 제발 몇 년만 더 버텨 주면 좋겠다.', place: 'carBack', who: 'partner', face: 'home', run: 'ride', emote: '돈' },
    },
    { t: '승합차가 있는 집이라고 소문이 나서 이번 토요일에는 동네 축구부 열 명을 태웠다. {아이}은/는 창피하다고 맨 뒷줄에 앉아 모르는 척했다.', place: 'carBack', who: 'me', face: 'sulky', run: 'ride', emote: '땀' },
  ],
  'h-loan': [
    { t: '500만 원을 넣고 마이너스 통장을 없앴다. 저녁은 사흘째 콩나물인데도 은행 앞을 지날 때 {짝}이/가 기분 좋게 손을 흔들었다.', place: 'street', who: 'couple', face: 'home', run: 'walk' },
    {
      t: (s) =>
        s.count['h-loan'] > 1
          ? '마이너스 통장을 만든 지 몇 년째인지 이제 세기도 싫다. 이자가 빠지는 날에는 둘 다 장을 안 본다. 그날 저녁은 집에 있는 달걀로 했다.'
          : '1년 늘려 둔 마이너스 통장에서 이자가 나갔다는 문자가 왔다. {짝}이랑/랑 동시에 폰을 봤다. 내년에는 꼭 갚자고 했지만 자신은 없다.',
      place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'phone', emote: '돈', light: 'night', fx: '현금-2',
    },
    {
      t: (s) =>
        s.count['h-loan'] > 1
          ? '은행 직원이 우리를 보더니 동전 세는 기계부터 켰다. {아이}이/가 모은 동전에 게임장 코인이 섞여 있어서 그것만 도로 나왔다. 저번보다는 줄이 짧아 덜 미안했다.'
          : '수요일 오전에 동전 자루를 다시 메고 은행에 갔다. 기계가 세는 동안 뒤로 줄이 생겨서 민망했다. 외국 동전이랑 단추는 돌려받았다.',
      place: 'bank', who: 'meOnly', run: 'rest', emote: '땀',
    },
  ],
  'h-rider': [
    { t: '배달을 그만둔 {짝}이/가 여덟 시만 되면 시계를 본다. 지금 나오면 5천 원을 더 준다는 문자가 왔는데, 폰을 엎어 놓고 우리랑 밥을 먹었다.', place: 'dinner', who: 'couple', face: 'quiet', run: 'phone', light: 'night' },
    {
      t: '밤마다 배달을 나가는 {짝}이/가 토요일 점심에 젓가락을 든 채 잠들었다. {아이}이/가 국그릇을 치워 줬다. 돈은 되는데 이러다 몸이 상할까 걱정이다.',
      place: 'dinner', who: 'partner', face: 'quiet', run: 'doze', emote: 'zzz', fx: '짝체력-2',
      slip: { t: '손목에 금이 간 {짝}이/가 왼손으로 밥을 먹는다. {아이}이/가 깁스에 ‘배달 금지’라고 써 놨다. 병원비가 보름 치 배달값만큼 나와서 둘 다 허탈했다.', place: 'dinner', who: 'partner', face: 'uneasy', run: 'write' },
    },
    { t: '토요일 배달을 나갔는데 {친구}이/가 문을 열었다. 반갑다고 별 다섯 개를 준다고 했다. 며칠 뒤 그 얘기를 들은 {아이}이/가 저녁 내내 말이 없어서 마음이 쓰인다.', place: 'door', who: 'meOnly', face: 'startled', run: 'walk', emote: '땀' },
  ],
  'h-skip': [
    {
      t: (s) =>
        s.count['h-skip'] % 2 === 0
          ? '둘이 버스로 한 바퀴를 돈 뒤로 {아이}이/가 가끔 창가 자리 사진을 보낸다. 학원 가는 버스가 아닐 때도 있다. 잔소리는 참고 어디냐고만 묻는다.'
          : '학원 앞 정류장에서 {아이}이/가 버스 세 대만 보내고 들어가겠다고 전화했다. 등원 문자는 십오 분 늦게 왔다. 말하고 쉬는 거니 그 정도는 괜찮다.',
      place: 'busStop', who: 'child', face: 'quiet', run: 'phone',
    },
    {
      t: (s) =>
        s.count['h-skip'] % 2 === 0
          ? '또 빠질까 봐 학원에서 등원 문자에 {아이} 사진을 붙여 보내기로 했다. 그런데 사진마다 {아이}이/가 문 쪽만 보고 있다. 받을수록 걱정이 는다.'
          : '도로 들여보낸 학원에 {아이}은/는 한 번도 안 빠졌다. 그런데 집에 오면 밥은 먹었다고 하고 방으로 들어간다. 가방에서는 빵 봉지만 네 장 나왔다.',
      place: 'room', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1',
    },
    {
      t: (s) =>
        s.count['h-skip'] % 2 === 0
          ? '학원에 가던 요일에 {아이}이/가 집에서 저녁을 먹는다. 최 실장이 언제든 돌아오라고 문자를 보냈다. {아이}이/가 그걸 보고 밥을 남겨서 답은 안 했다.'
          : '그만둔 학원 앞을 지날 때면 {아이}이/가 선생님을 만날까 봐 길을 건넌다. 그러다 횡단보도에서 딱 마주쳤는데 선생님이 먼저 손을 흔들어 주셨다.',
      place: 'street', who: 'me', face: 'uneasy', run: 'walk', emote: '!',
    },
  ],
  'h-return': [
    {
      t: (s) =>
        s.count['h-return'] > 1
          ? '순댓국집 사장님이 한 달에 한 번 오는 두 분 아니냐며 알아보셨다. {짝}이/가 깍두기를 내 앞으로 밀어 줬다. 다음 달에도 꼭 오자고 했다.'
          : '한 달에 한 번 둘이 밥 먹는 날이라 또 순댓국집에 갔다. 회사 얘기, 무릎 얘기를 했다. 애 얘기를 안 하려니 아직 어색한데 그래도 좋았다.',
      place: 'snack', who: 'couple', face: 'home', run: 'talk', light: 'night', fx: '부부+1', w: 5,
    },
    {
      t: (s) =>
        s.count['h-return'] > 1
          ? '침대 옆에 세워 둔 {짝} 가방을 {아이}이/가 옷장 위로 올려놨다. 또 나갈까 봐 그런 모양이다. 우리 둘 다 애한테 미안해서 아무 말도 못 했다.'
          : '{짝}이/가 늦는 날이면 {아이}이/가 오늘 들어오냐고 전화를 건다. 집을 나갔던 일이 아직 마음에 남은 모양이다. {짝}도 요즘은 늦으면 먼저 전화한다.',
      place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '...', fx: '스트레스+1',
    },
    { t: '상담 숙제로 {짝}이/가 혼자 말하는 시간이 2분에서 4분으로 늘었다. 할머니 댁에 가 있던 밤 얘기를 했다. 끼어들고 싶었지만 참고 끝까지 들었다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', light: 'night' },
  ],
  'h-bill': [
    {
      t: (s) =>
        s.count['h-bill'] % 2 === 0
          ? '{짝}이/가 적어 둔 할부 목록에서 안경값은 다 갚았다. 그런데 그 밑에 타이어가 새로 생겼다. 고기 먹기로 한 날은 또 밀렸다.'
          : '반을 미룬 카드값 얘기는 둘 다 안 꺼낸다. 마트에서 {짝}이/가 고기를 카트에 넣었다가 내 얼굴을 보고 도로 갖다 놓고 두부를 집었다.',
      place: 'store', who: 'couple', face: 'quiet', run: 'walk', emote: '돈', fx: '부부-1',
      slip: { t: '서로 몰래 미룬 카드값을 들킨 뒤로 우편함은 {짝}이랑/랑 둘이 같이 연다. 오늘은 치과 광고 한 장뿐이었다. 그래도 열 때는 심장이 뛴다.', place: 'door', who: 'couple', face: 'uneasy', run: 'rest' },
    },
    { t: '학원을 끊은 뒤로 {아이}이/가 저녁마다 식탁에서 혼자 문제를 푼다. 최 실장이 윗반에 자리가 났다고 문자를 보냈다. {아이}한테는 말을 못 했다.', place: 'dinner', who: 'me', face: 'focus', run: 'write', light: 'night' },
    {
      t: (s) =>
        s.count['h-bill'] % 2 === 0
          ? '감자탕은 {짝}이/가 시킨 거였다. 지갑에서 쿠폰이 아홉 장 나왔다. 한 장만 더 모으면 한 그릇이 공짜라고 한다. 배달 앱은 다시 안 깔기로 했다.'
          : '배달을 끊었더니 {아이}이/가 냄비에 닭을 튀겼다. 부엌 천장까지 기름이 튀어서 {짝}이랑/랑 둘이 닦았다. 맛은 있었는데 이게 더 싼 건지는 모르겠다.',
      place: 'kitchen', who: 'family', face: 'startled', run: 'rest', emote: '땀',
    },
  ],
  'h-gone': [
    { t: '문 닫은 학원 앞에서 만난 여섯 집이 단톡방을 만들었다. 한 집이 새 학원을 알아 왔는데 다들 한 달씩 낼 수 있는지부터 묻는다. 나도 그게 궁금했다.', place: 'chat', who: 'meOnly', run: 'phone' },
    {
      t: '사다리에서 내려와 카드를 취소해 준 원장이 간판을 또 바꿨다. 이번에는 이름에 ‘정직’이 들어간다. {아이}이/가 벌써 세 번째라고 했다.',
      place: 'street', who: 'me', face: 'school', run: 'walk',
      slip: { t: '원장을 못 찾은 {짝}이/가 저녁마다 산책을 나간다. 옆 동네까지 가서 새로 생긴 학원을 본다. 오늘은 꽈배기만 사 왔는데, 이제 그만 잊었으면 좋겠다.', place: 'street', who: 'partnerOnly', face: 'quiet', run: 'walk', light: 'night' },
    },
    { t: '학원비가 두 군데로 나갔다. 하나는 문 닫은 학원 할부다. {아이}은/는 배운 데를 또 배워서 쉽다고 하는데 나는 명세서를 볼 때마다 화가 난다.', place: 'academy', who: 'teacher', face: 'school', run: 'write', emote: '돈' },
  ],
  'h-sorry': [
    { t: '6 대 4로 화해한 뒤로 {아이}이/가 걸핏하면 이번 건 몇 대 몇이냐고 따진다. 이번 주도 내가 더 많이 잘못했다고 해서 주말에 만두를 사 주기로 했다.', place: 'desk', who: 'me', face: 'cheer', run: 'write' },
    { t: '차에서 5.5 대 4.5로 화해한 뒤로 {아이}이/가 뭐든 흥정을 한다. 용돈 올리는 것도 반씩 양보하자고 한다. 그래도 전처럼 문을 쾅 닫고 들어가지는 않는다.', place: 'carBack', who: 'me', face: 'giggle', run: 'talk' },
    { t: '{아이}이/가 말할 때 끼어들지 않으려고 나는 물을 한 모금 물고 있다. {아이}이/가 눈치채고 이제 삼켜도 된다고 했다. 그래도 끝까지 듣기는 했다.', place: 'kitchen', who: 'me', face: 'home', run: 'talk', fx: '신뢰+1' },
  ],
})
