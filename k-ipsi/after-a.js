'use strict'
// 그 뒤(첫째 묶음). 자주 나오는 이야기 72개에서 고른 일이 두세 주 뒤 한 줄로 돌아온다. 규격은 affairs.js 맨 위 주석에 있다.
// 한 달 안에 뒷이야기가 오는 보기는 null 이다. 여러 번 겪는 고비는 두 번째 줄을 따로 두고 s.count 로 고른다.
Object.assign(afterBook, {
  // ── 초5 · 초6 ──
  'a-landlord-mid': [
    { t: '적금을 깨서 보증금을 올려 준 걸 아는 {아이}이/가 실내화를 사 달라면서 이번 달에 돈 있냐고 먼저 묻는다. 그런 걱정은 하지 말라고 했다.', place: 'living', who: 'me', face: 'quiet', run: 'talk' },
    { t: '월세가 오른 걸 아는 {아이}이/가 길에서 만난 집주인한테 월세는 왜 올리셨냐고 물었다. 집주인은 요즘 다 그렇다고 웃고 지나갔는데 나는 민망해서 혼났다.', place: 'street', who: 'me', face: 'home', run: 'talk', emote: '?' },
    {
      t: '보일러를 고치고 나니 {아이}이/가 뜨거운 물을 틀어 놓고 나올 생각을 안 한다. 이번 달 가스비를 보고 놀란 {짝}이/가 십 분만 씻으라고 욕실 문을 두드린다.',
      place: 'hallway', who: 'partner', face: 'startled', run: 'rest', emote: '돈', fx: '현금-2',
      slip: { t: '월세를 올려 줬는데도 뜨거운 물이 중간에 끊긴다. {아이}이/가 머리를 감다가 소리를 지르면 {짝}이/가 뛰어가 보일러를 껐다 켜야 한다.', place: 'hallway', who: 'partner', face: 'startled', run: 'walk', emote: '땀' },
    },
  ],
  'a-chonghoe': [
    { t: '총무를 맡고 만든 통장에 회비가 들어온다. 보낸 사람이 ‘엄마’라고만 찍힌 게 여럿이라 누가 냈는지 모르겠다. 단톡방에 하나하나 물어보느라 진이 빠졌다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '?' },
    null,
    {
      t: '가위바위보에 져서 반 대표가 된 {이웃} 엄마는 나만 보면 그런 걸 왜 하자고 했냐고 한다. 오늘도 마트에서 만나서 반 행사 얘기를 이십 분이나 듣고 왔다.',
      place: 'store', who: 'moms', run: 'walk', emote: '땀',
      slip: { t: '가위바위보에서 지고 맡은 총무 일이 생각보다 많다. 회비를 아직 안 낸 집이 셋인데 뭐라고 연락해야 기분 나쁘지 않을지 저녁 내내 고민했다.', place: 'paper', who: 'meOnly', face: 'uneasy', run: 'write' },
    },
  ],
  'a-phone': [
    {
      t: '새 폰을 산 {아이}이/가 등굣길마다 집 앞 신호등에서부터 전화를 건다. 별말 없이 끊지만 학교에 잘 가고 있는 걸 아니까 나는 좋다.',
      place: 'street', who: 'child', face: 'school', run: 'phone',
      slip: { t: '변기에 빠졌던 폰은 켜지기는 해도 소리가 지직거린다. {아이}이/가 스피커로만 전화를 받아서 {친구}이/가 하는 말을 온 식구가 다 듣는다.', place: 'living', who: 'me', face: 'uneasy', run: 'phone' },
    },
    { t: '중학교에 가면 폰을 사 준다고 했더니 {아이}이/가 입학식까지 며칠 남았냐고 툭하면 묻는다. 아직 한참 남았는데 벌써 피곤하다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'write' },
    { t: '학교에서 애들이 {아이} 폴더폰을 신기해하면서 돌아가며 열어 본다고 한다. 놀림을 받을까 봐 걱정했는데 그걸로 새로 말을 튼 애도 생겼다.', place: 'classroom', who: 'friend', face: 'giggle', run: 'talk', fx: '친구+1' },
  ],
  'a-chart': [
    { t: '냉장고에 붙인 대학 배치표를 보던 {아이}이/가 맨 위 칸에 간 사람은 초5 때 뭘 했냐고 물었다. {짝}도 나도 몰라서 셋이 밤늦게까지 영상을 찾아봤다.', place: 'kitchenNight', who: 'family', face: 'focus', run: 'phone', light: 'night' },
    { t: '{짝}이/가 출장 간 날 아침에도 냉장고 배치표에서 목표로 찍어 둔 하트 자석이 더 좋은 대학 칸에 가 있다. {짝} 짓인 줄 알았는데 {아이}이/가 올려놓은 거였다.', place: 'fridge', who: 'me', face: 'shy', run: 'rest', emote: '!', if: (s) => !on(s, 'jobless') },
    { t: '“어머, 목표를 왜 이렇게 낮게 잡았어요?” {이웃} 엄마가 우리 냉장고 배치표를 보고 한 말이다. 다음에는 그 집 냉장고를 구경하러 가려고 한다.', place: 'fridge', who: 'moms', run: 'talk', emote: '땀' },
  ],
  'a-hand': [
    { t: '학교 앱 알림은 이제 {짝}이/가 본다. 오늘이 소풍날인 걸 나만 몰랐다. 둘은 며칠 전부터 김밥 재료를 사다 놓고 준비를 다 해 놨다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'walk', emote: '?', fx: '신뢰-1' },
    { t: '학교 앞에서 {짝}이/가 전화를 했다. “{아이} 4반 맞지?” 3반이다. 학교 알림을 늘 나 혼자 봐서 {짝}은/는 여태 반도 모르고 있었다.', place: 'gate', who: 'partnerOnly', run: 'phone', emote: '?' },
  ],
  'f-cards': [
    { t: '{아이}이/가 학교에서 장래 희망으로 만든 의사 명함을 회사 책상에 뒀더니 거래처 사람이 공부를 잘하냐고 물었다. 수업 때 만든 거라고 하고 얼른 말을 돌렸다.', place: 'meeting', who: 'boss', run: 'rest', emote: '땀' },
    { t: '저녁 먹으라고 불러도 {아이}이/가 만화를 그리느라 안 나온다. 저렇게 열심히 하는 건 처음 봐서 밥을 방에 넣어 줬다.', place: 'room', who: 'me', face: 'focus', run: 'write', light: 'night' },
    { t: '학교에서 만든 {아이} 미래 명함은 직업 칸이 비어 있다. 불빛에 비춰 보니 ‘수영 선수’라고 썼다가 지운 자국이 있다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
  ],
  'a-game-pay': [
    {
      t: '게임 환불 서류에 할머니 번호를 적었더니 할머니께 게임 광고 문자가 자꾸 간다. 할머니가 이게 뭐냐고 놀라서 전화하셨다.',
      place: 'grandma', who: 'grandmaMe', run: 'phone', emote: '?',
      slip: { t: '할머니가 은행에 가서 카드 비밀번호를 바꾸셨다. 그런데 새 번호가 {아이} 생일이라고 하신다. {아이}이/가 또 바로 알 테니 내일 모시고 가서 다시 바꿔야겠다.', place: 'bank', who: 'grandmaMe', run: 'talk', emote: '땀' },
    },
    { t: '할머니 카드로 쓴 게임값을 갚겠다고 {아이}이/가 빈 병을 모은다. 마트에서 천팔백 원을 받아 왔다. 이걸로 언제 다 갚나 싶지만 말리지는 않았다.', place: 'door', who: 'child', face: 'home', run: 'walk', fx: '스스로+1' },
    { t: '할머니 카드로 게임을 산 뒤로 {아이}이/가 할머니 전화만 오면 화장실로 피한다. 돈은 내가 몰래 메웠지만, 그때 솔직하게 말하게 할 걸 그랬다.', place: 'hallway', who: 'child', face: 'uneasy', run: 'walk', emote: '땀', fx: '스트레스+1' },
  ],
  'a-tv': [
    { t: '텔레비전을 팔았더니 {짝}이/가 야구를 보러 국밥집에 간다. 밥값이 더 들어서 작은 걸로 다시 샀다. 책 보자고 들인 책장에는 {짝} 셔츠만 걸려 있다.', place: 'living', who: 'partnerOnly', run: 'walk', light: 'night', fx: '부부-1' },
    { t: '텔레비전을 안방으로 옮겼더니 {아이}도 {짝}도 거기서 보다가 잠든다. 내 자리가 없어서 며칠째 {아이} 침대에서 자는데 허리가 아프다.', place: 'room', who: 'meOnly', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night' },
    { t: '평일에는 안 보기로 하고 텔레비전에 덮어 둔 식탁보가 아침마다 비뚤어져 있다. 둘 다 걷은 적이 없다는데 소파에 과자 부스러기가 있다.', place: 'living', who: 'partner', face: 'startled', run: 'rest', emote: '!' },
  ],
  'a-swim': [
    { t: '새벽에 줄을 서서 등록한 수영장에 {아이}이/가 재미를 붙였다. 다음 시간만 기다리는 걸 보니 줄을 선 보람은 있다.', place: 'street', who: 'me', face: 'home', run: 'walk' },
    { t: '새벽 네 시에 {짝} 폰이 울렸다. 수영장 등록 줄을 같이 선 사람들 단톡방인데 오늘은 탁구 등록 줄을 서자고 한다. {짝}이/가 눈도 못 뜨고 못 간다고 답했다.', place: 'dawn', who: 'partnerOnly', face: 'sleepy', run: 'phone', emote: 'zzz', light: 'night' },
    { t: '{친구}이랑/랑 다른 수영장에 다니는 {아이}이/가 컵라면을 두 개 샀다. 수영 끝나고 같이 먹고 싶었다며 {친구}네 집까지 들고 갔다.', place: 'snack', who: 'child', face: 'home', run: 'walk', emote: '땀' },
  ],
  'a-search': [
    { t: '내 화를 풀어 주려고 {아이}이/가 사 온 장미가 바싹 말랐다. 버리려고 했더니 4천 원 주고 산 걸 왜 버리냐고 해서 며칠 더 두기로 했다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'walk' },
    { t: '소파에 앉아 있는데 {아이}이/가 바로 옆에서 태블릿으로 이것저것 찾아본다. 서로 검색 기록을 본 뒤로는 숨기지도 않는다.', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '{아이} 검색 기록을 찍어 {짝}한테 보낸 걸 들킨 뒤로 태블릿 비밀번호가 또 바뀌었다. 힌트를 보니 할머니 성함이었는데, 알아도 이제 안 열어 본다.', place: 'screen', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '!', fx: '신뢰-1' },
  ],
  'a-tablet-deal': [
    { t: '학습 태블릿을 계약하고 받은 자전거가 몇 번 타지도 않았는데 바람이 다 빠졌다. 공짜인 줄 알았더니 수리점에서 튜브 값만 2만 원이 들었다.', place: 'street', who: 'me', face: 'sulky', run: 'walk', emote: '돈', fx: '현금-2' },
    {
      t: '2주 써 보고 돌려준 학습 태블릿 회사에서 다시 해 보시라고 또 전화가 왔다. {아이}이/가 키우던 캐릭터는 잘 있냐고 물어봐 달래서 얼른 끊었다.',
      place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '?',
      slip: { t: '학습 태블릿을 하루 늦게 돌려줬다가 위약금 40만 원을 냈다. 그때 받은 풍선을 {짝}이/가 아직도 냉장고에 붙여 놨는데 볼 때마다 속이 쓰리다.', place: 'fridge', who: 'couple', run: 'rest' },
    },
    { t: '{아이}이/가 마트에서 해 본 학습 태블릿처럼 문제를 풀 때마다 입으로 폭죽 소리를 낸다. 시끄럽긴 해도 문제집 한 쪽을 다 풀었다.', place: 'desk', who: 'child', face: 'cheer', run: 'write', emote: '♪' },
  ],
  'a-green': [
    {
      t: '병원 간다고 하고 교문 앞 깃발 당번을 선 뒤로 박 부장이 볼 때마다 몸은 괜찮냐고 묻는다. 이제 와서 사실대로 말하기도 그래서 괜찮다고만 했다.',
      place: 'office', who: 'boss', run: 'talk', emote: '땀',
      slip: { t: '치과에 들렀다 온다고 했더니 박 부장이 “또?” 하고 쳐다봤다. 병원 간다고 거짓말하고 학교 앞 깃발 당번을 서다 들킨 뒤로는 진짜 아파도 눈치가 보인다.', place: 'office', who: 'boss', run: 'talk', emote: '땀' },
    },
    { t: '3만 원을 받고 나 대신 학교 앞 깃발 당번을 서 준 분을 시장에서 만났다. {아이}이/가 먼저 알아보고 뛰어가서, 나도 이제야 고맙다고 인사를 드렸다.', place: 'street', who: 'me', face: 'home', run: 'talk' },
    { t: '학교 앞 깃발 당번을 한 번 서 준 {짝}한테 봉사단 조끼가 따로 나왔다. 다음 달 당번표에는 {짝} 이름이 세 번이나 들어갔다. 싫다더니 벌써 달력에 적었다.', place: 'gate', who: 'partnerOnly', run: 'rest', emote: '땀', fx: '짝체력-1' },
  ],
  'a-teacher-call': [
    { t: '{아이}이/가 보건실까지 업어 준 1학년이 마트에서 알아보고 뛰어왔다. 오늘도 태워 달라고 해서 마트를 한 바퀴 업고 돌았다.', place: 'store', who: 'me', face: 'shy', run: 'walk' },
    { t: '{아이}이/가 다친 1학년을 업어 준 얘기가 친척들 사이에서 부풀려졌다. 할머니가 파스를 한 상자 보내셨다. 한 명만 업었다고 해도 허리는 괜찮냐고 또 물으신다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
    { t: '{아이}이/가 넘어진 1학년을 업어 줬다는데 나는 {아이}이/가 깬 창문 얘기부터 했다. {아이}은/는 며칠 기다리다가 칭찬은 왜 안 하냐고 물었다. 늦었지만 저녁에 칭찬해 줬다.', place: 'paper', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-2' },
  ],
  'a-cat': [
    null,
    { t: '석 달 동안 방을 치우면 고양이를 키우자고 했는데 {아이}이/가 못 채웠다. 이번에는 손이 덜 가는 거북이를 키우자길래 방 청소부터 다시 하라고 했다.', place: 'living', who: 'me', face: 'home', run: 'talk' },
    { t: '텔레비전을 보다가 내가 웃으면 {아이}이/가 “웃었다” 하고 꼭 말한다. 그 말을 들을 때마다 내가 얼마나 안 웃고 살았나 싶다.', place: 'dinner', who: 'family', face: 'giggle', run: 'write' },
  ],
  'a-level-test': [
    { t: '학원 대비반에서 사귄 애가 {아이}한테 전화로 문제를 물었다. 둘 다 몰라서 게임 얘기만 하다가 끊었다. 한 달에 16만 원인데 친구라도 사귀었으니 됐다 싶다.', place: 'room', who: 'child', face: 'giggle', run: 'phone', light: 'night' },
    { t: '학원 시험에 떨어진 걸 모르는 척하던 {아이}이/가 저녁을 먹다가 “그 학원 떨어진…” 하고 말이 헛나왔다. 둘 다 못 들은 척했다. 이제 얘기를 해야겠다.', place: 'dinner', who: 'family', face: 'startled', run: 'rest', emote: '땀' },
    {
      t: '레벨 테스트에 나온 중2 문제를 {짝}이/가 저녁 내내 붙들고 있다가 결국 못 풀었다. 이런 걸 초등학생한테 왜 내냐고 화를 내는데, 나는 2월 시험이 더 걱정이다.',
      place: 'hallway', who: 'partner', face: 'giggle', run: 'talk',
      slip: { t: '분식집에서 떡볶이를 먹던 {아이}이/가 지난번 학원 시험에서 못 푼 문제 얘기를 또 꺼냈다. 답까지 찾아본 모양이다. 말은 안 해도 떨어진 게 속상했던 것 같다.', place: 'snack', who: 'me', face: 'focus', run: 'rest', emote: '?' },
    },
  ],
  'a-quit-call': [
    { t: '학원을 그만둔 {아이}이/가 저녁마다 심심하다는 말을 입에 달고 산다. 듣다 못한 {짝}이/가 그럼 학원에 다시 가라고 했다. 나도 반쯤은 {짝}이랑/랑 같은 마음이다.', place: 'kitchen', who: 'family', face: 'startled', run: 'down', emote: '!' },
    { t: '학원에 도로 나간 {아이}이/가 데리러 가도 별말이 없다. 최 실장은 잘한다고 하는데, 학원에 그만두겠다고 전화할 때 읽은 종이를 아직 안 버려서 신경이 쓰인다.', place: 'academyDesk', who: 'choi', run: 'phone', emote: '땀' },
    { t: '학원을 뺀 요일에는 {아이}이/가 집에서 저녁을 먹는다. 가방을 빨려고 뒤집었더니 날짜가 지난 삼각김밥이 나왔다. 그동안 이걸로 때웠다고 생각하니 속이 상했다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', fx: '신뢰+1' },
  ],
  'a-diamond': [
    { t: '할머니 댁에 다녀오면 {짝}이/가 {아이} 잠바 주머니부터 본다. 용돈을 또 넣어 주셨을까 봐서다. 이번에는 만 원이 나왔다.', place: 'kitchen', who: 'couple', run: 'rest', emote: '돈' },
    { t: '{아이}이/가 게임값을 갚을 때마다 할머니가 용돈으로 도로 주셨다. 그 돈으로 무릎 담요를 사 드렸더니 아끼시길래 {아이}이/가 꺼내 덮어 드렸다. 따뜻하다고 좋아하셨다.', place: 'grandma', who: 'grandma', face: 'home', run: 'rest' },
  ],
  'f-knee': [
    { t: '할머니가 무릎이 아파 못 오시는 월요일마다 반차를 냈더니 박 부장이 월요일에 무슨 일 있냐고 물었다. 사정은 얘기했는데 그래도 눈치가 보인다.', place: 'office', who: 'boss', run: 'talk', emote: '땀' },
    {
      t: '할머니가 못 오시는 월요일마다 {아이}이/가 저녁을 혼자 차려 먹는다. 이제 계란밥은 안 태우고, 오늘은 김치볶음밥을 했는데 나보다 낫다.',
      place: 'kitchen', who: 'child', face: 'focus', run: 'phone', fx: '스스로+2',
      slip: { t: '밥솥에 물을 안 넣고 밥을 한 뒤로 {아이}이/가 밥을 할 때마다 물 넣은 걸 사진으로 찍어 보낸다. 이제는 저녁을 맡겨도 걱정이 덜 된다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest' },
    },
    { t: '월요일이면 {아이}이/가 삼각김밥으로 저녁을 때우고 학원에 다녀온다. 오늘은 {짝}이/가 할머니가 보내신 곰국을 데워 놨더니 오자마자 두 그릇을 먹었다.', place: 'kitchenNight', who: 'partner', face: 'quiet', run: 'rest', light: 'night', fx: '스트레스+1' },
  ],
  'a-replay': [
    { t: '온라인 숙제를 같이 보기로 했는데 자꾸 졸게 된다. {아이}이/가 영상을 멈춰 놓고 깰 때까지 기다려 줬다. 끝까지 보는 게 이렇게 힘든 줄 몰랐다.', place: 'screen', who: 'me', face: 'home', run: 'doze', emote: 'zzz', light: 'night' },
    { t: '온라인 숙제를 빼 달라고 한 뒤로 학원에서 영상을 안 보고 온 애는 {아이} 하나란다. 자리도 맨 앞줄로 바뀌었다. 본인은 칠판이 잘 보인다는데 나는 괜히 눈치가 보인다.', place: 'academy', who: 'teacher', face: 'uneasy', run: 'write' },
    { t: '학원 숙제 영상 여섯 개를 한꺼번에 틀고 끝내는 방법이 애들한테 퍼졌다. 최 실장이 {아이}이/가 알려 준 거냐고 전화했다. 그때 웃지 말고 혼을 냈어야 했다.', place: 'chat', who: 'meOnly', face: 'startled', run: 'phone', emote: '!' },
  ],
  'a-level-again': [
    {
      t: '학원 맨 아래 반에 들어간 {아이}이/가 반 이름을 알아 왔다. 새싹, 줄기, 잎, 열매인데 자기는 새싹이란다. 열매 애들은 계단에서도 책을 본다며 놀라워했다.',
      place: 'academy', who: 'child', face: 'focus', run: 'walk',
      slip: { t: '떨어진 학원에서 다음 시험이 5월이라고 문자가 왔다. {아이}이/가 먼저 보고 지웠다고 이를 닦다가 말했다. 보기 싫었을 텐데 나한테 말해 준 것만도 고마웠다.', place: 'hallway', who: 'me', face: 'quiet', run: 'talk' },
    },
    { t: '학원 재시험을 안 보게 한 뒤로 {짝}이/가 그동안 낸 대비반값 48만 원이 아깝다고 가계부만 들여다본다. 나도 아깝긴 한데 볼 때마다 눈치가 보인다.', place: 'paper', who: 'child', face: 'quiet', run: 'walk', emote: '돈', fx: '부부-1' },
  ],
  'a-basic': [
    { t: '수학 보충 교실에 애가 한 명 늘었다. 축구하던 {친구}이/가 {아이}을/를 찾으러 왔다가 눌러앉았다. 둘이 다니니까 {아이}도 훨씬 덜 싫어한다.', place: 'classroom', who: 'friend', face: 'home', run: 'write', fx: '친구+1' },
    { t: '작년 문제집을 같이 푸는데 {아이}이/가 분수 문제를 세 개 내리 맞혔다. 아직 느리기는 해도 이제 좀 되는 것 같아서 한시름 놨다.', place: 'dinner', who: 'me', face: 'proud', run: 'rest', emote: '반짝', fx: '수학+1' },
    { t: '담임 선생님이 수학 보충 안내문을 또 보내셨다. 이번에는 봉투에 넣어 풀로 붙이셨는데 {아이}이/가 뜯지도 않고 가방 밑에 넣어 뒀다. 학원에 다니니까 괜찮겠지 하고 또 넘겼다.', place: 'door', who: 'child', face: 'uneasy', run: 'walk' },
  ],
  'f-elevator': [
    { t: '{이웃}이/가 다니는 학원 이름을 적은 메모지가 냉장고에 붙어 있다. {짝}이/가 다 보낼 거냐고 물어서 적어만 둔 거라고 했다. 떼어 버리려니 또 불안하다.', place: 'fridge', who: 'couple', run: 'talk', emote: '?' },
    { t: '{이웃} 엄마가 {아이}은/는 어쩜 그렇게 밥을 잘 먹냐고 물었다. {이웃}은/는 저녁을 차에서 먹어서 입맛이 없단다. 자랑할 게 밥 잘 먹는 것뿐이라 창피했는데 좀 나아졌다.', place: 'elevator', who: 'moms', run: 'talk' },
    { t: '{이웃}이/가 집 앞에서 만날 때마다 장난감 기차 설명을 해 준다. 오늘은 기차 두 대 얘기를 다 들어 주느라 사 온 아이스크림이 녹았다.', place: 'street', who: 'meOnly', run: 'rest', emote: '땀' },
  ],
  'a-knock': [
    { t: '{아이} 방문 앞에 이제 과일 접시를 두고 온다. 배를 깎아 놓고 돌아서는데 안에서 포크도 달라고 했다.', place: 'shutDoor', who: 'meOnly', run: 'walk' },
    {
      t: '빨래를 넣어 주러 {아이} 방문을 그냥 열었다가 또 한 소리 들었다. 십 년을 그냥 열던 문이라 두드리고 기다리라는 걸 자꾸 깜빡한다.',
      place: 'room', who: 'me', face: 'sulky', run: 'rest', emote: '!', fx: '신뢰-1',
      slip: { t: '방문을 벌컥 여는 바람에 {아이}이/가 몰래 만들던 우리 결혼기념일 카드를 봐 버렸다. 왜 안 주냐고 하니 “다 봤잖아” 한다. 앞으로는 꼭 두드리고 들어가야겠다.', place: 'living', who: 'me', face: 'home', run: 'talk' },
    },
    { t: '안방 문에 노크하라고 종이를 붙였더니 {아이}이/가 꼬박꼬박 두드린다. 토요일 아침 일곱 시부터 배고프다고 두드려서 {짝}도 나도 늦잠을 못 잤다.', place: 'hallway', who: 'couple', face: 'giggle', run: 'rest', emote: '♪' },
  ],
  'a-phone-rule': [
    { t: '밥 먹을 때 폰을 보면 내는 벌금은 여전히 내가 제일 많이 낸다. 오늘도 회사 문자를 보다가 천 원을 냈다. {짝}은/는 다음 치킨도 내가 사는 거라며 좋아한다.', place: 'dinner', who: 'family', face: 'giggle', run: 'phone', emote: '돈' },
    { t: '밥 먹을 때 폰 안 보기 규칙이 없어지고 저녁마다 셋이 폰만 본다. 오늘은 내가 폰을 보다가 국 냄비를 까맣게 태웠다. 아무래도 규칙을 다시 만들어야겠다.', place: 'dinner', who: 'family', face: 'startled', run: 'phone', emote: '!' },
    { t: '저녁마다 폰을 서랍에 넣었더니 {이웃} 엄마가 벨을 눌렀다. 일곱 시만 되면 답이 없어서 와 봤다길래 온 김에 저녁을 같이 먹었다.', place: 'dinner', who: 'moms', run: 'talk' },
  ],
  'a-red': [
    { t: '밤 열 시에 {아이}이/가 단톡방에서 내일은 다 줄무늬를 입기로 했다고 한다. 옷장을 다 뒤져도 줄무늬가 없어서 비슷한 걸로 입혀 보냈다. 이런 건 좀 일찍 말해 주면 좋겠다.', place: 'roomDay', who: 'me', face: 'startled', run: 'walk', emote: '땀' },
    { t: '{친구}이/가 저녁마다 전화로 학교 소식을 알려 주는데, 오늘은 {아이}이/가 코피를 흘렸단다. 나한테는 말도 안 했다. 가 보니 휴지로 코를 막고 만화를 보고 있었다.', place: 'room', who: 'me', face: 'home', run: 'rest', light: 'night' },
    { t: '반 단체 사진에서 {아이}만 파란 옷이라 속상해했다. 그런데 {친구}이/가 냉장고에 붙인 사진을 보고 눈에 띄어 멋있다고 했다. {아이}은/는 그 사진을 떼어 제 방에 붙였다.', place: 'fridge', who: 'friend', face: 'shy', run: 'talk' },
  ],
  'a-chongmu': [
    { t: '{이웃} 엄마가 안 낸 간식비 5천 원을 내가 몰래 채웠다. 그런데 오늘 만나니 간식이 참 잘 나왔다며 자기가 낸 것처럼 말한다. 말도 못 하고 얄미워 죽겠다.', place: 'street', who: 'moms', run: 'talk', emote: '욱' },
    { t: '{이웃} 엄마가 덜 낸 간식비 천 원을 오늘 {이웃} 편에 보냈다. 안 받을 수도 없어서 받기는 했는데, 장부에 천 원이라고 적자니 나도 민망하다.', place: 'playground', who: 'meOnly', run: 'rest', emote: '돈' },
    { t: '간식비 때문에 전화한 날부터 {이웃} 엄마가 가끔 밤에 잠깐 걷자고 문자를 한다. 오늘도 둘이 동네를 돌고 왔다. 학원 얘기만 빼면 좋은 사람이다.', place: 'street', who: 'moms', run: 'walk', light: 'night', fx: '정보+1 체력-1' },
  ],
  'a-basic-again': [
    { t: '수학은 남보다 늦어도 괜찮다고 했더니 {아이}이/가 모르는 문제를 그냥 넘기지 않고 물어본다. 오늘은 저녁을 먹다 말고 수학책을 들고 왔다.', place: 'dinner', who: 'me', face: 'focus', run: 'write' },
    { t: '분수 공부로 꽉 채운 방학 계획표 맨 밑에 {아이}이/가 ‘{친구} 만나기’라고 작게 써 놨다. 요즘 한 번도 못 논 것 같아서 주말에는 놀다 오라고 했다.', place: 'paper', who: 'child', face: 'quiet', run: 'write', fx: '친구-2' },
    { t: '라면 물은 잘 맞춘다던 {아이}이/가 토요일 점심에 라면을 끓였는데 정말 물이 딱 맞았다. 먹으면서 수학은 40점 맞았다고 하길래 젓가락이 멈췄지만 알았다고만 했다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest' },
  ],
  'a-chuseok': [
    {
      t: '추석에 내가 {아이}은/는 중학교 수학을 다 했다고 거짓말했다. 그 뒤로 사촌이 모르는 문제마다 전화해서 {아이}은/는 저녁마다 자는 척한다. 나 때문에 애가 고생이다.',
      place: 'room', who: 'child', face: 'uneasy', run: 'sleep', emote: '땀',
      slip: { t: '할머니가 전화하시면 {아이}이/가 폰을 들고 방으로 들어간다. 추석에 자기 편을 들어 준 사람은 할머니뿐이란다. 나한테는 아직 덜 풀린 모양이다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'phone' },
    },
    { t: '추석에 {아이}이/가 전을 잘 부쳤더니 큰어머니가 다음 제사 때는 애를 먼저 보내라고 하셨다. {아이}은/는 신이 나서 앞치마부터 사 달라고 했다.', place: 'kitchen', who: 'me', face: 'proud', run: 'phone' },
    { t: '추석에 {아이}이/가 수학을 어디까지 했냐는 말이 나왔을 때 어른들도 인수분해는 다 모른다고 했다. {짝}이/가 밤에 찾아보더니 우리도 학교에서 배운 거라고 했다.', place: 'living', who: 'couple', face: 'sleepy', run: 'talk', emote: '!', light: 'night' },
  ],
  'a-bill': [
    { t: '예비 중1 반은 밤 아홉 시에 끝난다. 데리러 가면 {아이}이/가 안전벨트를 매다가 잠든다. 보고 있으면 안쓰러운데 그만두게 하기도 겁난다.', place: 'carBack', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night', fx: '피로+1' },
    { t: '서랍에 넣은 예비 중1 반 전단지를 {짝}이/가 다시 꺼내 보고 있다. 이번 주가 마감이라면서 나를 쳐다본다. 나도 불안하긴 마찬가지라 못 들은 척 빨래만 갰다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest' },
    { t: '수업 하나를 뺀 저녁이라 {아이}이/가 거실에 엎드려 만화를 그린다. {짝}은/는 볼 때마다 오늘 학원 없냐고 묻는다.', place: 'living', who: 'family', face: 'home', run: 'write' },
  ],
  'f-healthy': [
    { t: '{이웃} 엄마가 접시에 약과를 담아 보냈다. 이번에는 우리가 보낼 차례인데 냉장고에 아무것도 없어서 퇴근길에 또 귤을 한 봉지 샀다.', place: 'door', who: 'couple', run: 'walk', emote: '땀', light: 'night' },
    { t: '{이웃} 엄마가 전에 {이웃}은/는 영재원에 붙었고 {아이}은/는 건강하지 않냐고 해서 얄미웠다. 그런데 감기가 돌아 {이웃}이/가 사흘을 결석해도 {아이}은/는 멀쩡하니 칭찬으로 들린다.', place: 'playground', who: 'child', face: 'cheer', run: 'cheer' },
    { t: '{아이}이/가 {이웃}한테 영재원 문제를 하나 얻어 와서 둘이 거실 바닥에 엎드려 풀었다. 저녁때가 지나도 안 일어나서 {이웃} 엄마한테 밥 먹여 보내겠다고 전화했다.', place: 'living', who: 'friend', face: 'focus', run: 'write', light: 'night' },
  ],
  'a-lie-gift': [
    { t: '큰집에서 물려준 고등학교 수학책을 돌려 드리겠다고 했더니, 큰어머니가 그러면 사촌이 또 풀어야 된다고 말리셨다. 상자는 {아이} 책상 밑에서 발 받침으로 쓴다.', place: 'desk', who: 'child', face: 'home', run: 'rest' },
    { t: '거실 책장에 꽂아 둔 고등학교 수학책을 할머니가 사진으로 찍어 가셨다. 밤에 큰아버지가 그걸 벌써 다 뗐냐고 전화하셔서 진땀을 뺐다.', place: 'living', who: 'me', face: 'startled', run: 'phone', emote: '땀', light: 'night' },
  ],
  'a-graduation': [
    { t: '졸업식 날 산 우산을 새로 만난 애한테 빌려주고 {아이}이/가 비를 맞고 들어왔다. 이름은 못 물어봤고 2반이라는 것만 안다.', place: 'door', who: 'me', face: 'home', run: 'walk', light: 'rain', fx: '친구+2', w: 4 },
    {
      // 절교한 채로 졸업한 집에서는 그날 {친구}이/가 고기를 먹으러 오지 않았다.
      t: (s) =>
        s.seen['w-cut-open'] >= 42
          ? '졸업식 날 고기를 먹으러 왔던 애 하나가 길에서 할머니를 보고 뛰어와 인사했다. 할머니는 이름도 모르면서 많이 컸다고 붕어빵을 사 주셨다.'
          : '{친구}이/가 길에서 할머니를 보고 뛰어와 인사했다. 졸업식 날 {친구}한테 남은 고기를 싸 주신 할머니가 이번에는 붕어빵을 사 주셨다.',
      place: 'street', who: 'grandma', face: 'giggle', run: 'talk', w: 3,
      slip: { t: '졸업식 고깃값 절반을 할머니가 내신 걸 {짝}이/가 뒤늦게 알고 밤에 그만큼 보내 드렸다. 아침에 보니 돈이 그대로 돌아와 있었다.', place: 'kitchenNight', who: 'couple', run: 'phone', emote: '돈', light: 'night' },
    },
    { t: '졸업식 날 친구들끼리 놀게 해 준 뒤로 {아이}이/가 나한테 말을 많이 한다. 오늘도 친구 얘기를 하느라 이도 안 닦고 서 있다.', place: 'living', who: 'me', face: 'shy', run: 'rest', emote: '♥', fx: '신뢰+2' },
  ],
  // ── 중학교 ──
  'a-bus': [
    {
      t: '{친구}이/가 말해 버렸다. 둘이 중학교까지 버스 타는 연습을 하던 날 우리 차가 뒤에 오는 걸 봤다는 거다. {아이}이/가 나를 쳐다봐서, 걱정돼서 따라갔다고 털어놨다.',
      place: 'snack', who: 'me', face: 'startled', run: 'rest', emote: '땀', w: 3,
      slip: { t: '버스 타는 연습을 하는 {아이}을/를 차로 몰래 따라가다 들켰다. 그 뒤로 {아이}은/는 내가 차 열쇠만 집어도 어디 가냐고 묻는다. 장 보러 간다고 해도 또 묻는다.', place: 'door', who: 'me', face: 'sulky', run: 'rest', w: 3 },
    },
    { t: '아침에 버스가 안 와서 {아이}과/와 {친구}이/가 중학교까지 네 정거장을 걸어갔다. 전에 둘이 다녀와 본 길이라 지각은 안 했다.', place: 'street', who: 'friend', face: 'school', run: 'walk', w: 3 },
  ],
  'f-junior': [
    { t: '일찍 들어갔더니 상에 내 수저가 없었다. 후배 일을 해 주느라 저녁 약속을 어긴 날부터 안 놓았다고 한다. 할 말이 없어서 내가 꺼내 놓고 앉았다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1' },
    { t: '팀장이 된 후배가 이제는 다섯 시에 와서 일을 주고 내일까지 해 달라고 한다. 퇴근 직전에 들고 와서 오늘까지라던 때보다는 낫다.', place: 'office', who: 'meOnly', run: 'talk', emote: '땀' },
    { t: '옆 팀 팀장이 되고 처음으로 밤 열 시에 들어갔더니 {아이}은/는 벌써 자고 있었다. 월급은 올랐는데 얼굴 볼 시간이 줄었다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
  ],
  'f-date': [
    { t: '데이트하려고 다음 달 용돈까지 당겨 쓴 {아이}이/가 차비를 아끼느라 보름째 걸어 다닌다. {그애}이랑/랑 찍은 네 컷 사진은 폰 뒤에 끼워 놓고 자꾸 본다.', place: 'street', who: 'child', face: 'school', run: 'walk' },
    { t: '데이트할 돈을 다 모은 {아이}이/가 아직도 팔 물건을 찾는다. 오늘은 부엌에서 와플 기계를 들고 나왔다. 안 쓰긴 하는데 아까워서 못 팔게 했다.', place: 'kitchen', who: 'me', face: 'cheer', run: 'walk', emote: '돈' },
    { t: '{아이}이/가 {그애}이랑/랑 우리 연애하던 공원에 갔다가 사진을 찍어 왔다. 우리가 커피를 뽑아 마시던 자판기는 없어졌단다. {짝}이/가 주말에 한번 가 보자고 했다.', place: 'living', who: 'partner', face: 'home', run: 'phone', fx: '짝신뢰+1' },
  ],
  'f-gloves': [
    { t: '{아이} 장갑이 짝짝이다. {그애}이랑/랑 한 짝씩 바꿔 꼈단다. 옆에서 듣던 {짝}이/가 자기 장갑 한 짝을 나한테 내밀었다.', place: 'door', who: 'family', face: 'shy', run: 'rest' },
    { t: '{아이}이/가 버스 타는 정류장을 바꿔서 한 정거장을 더 걸어 다닌다. {그애}이랑/랑 있을 때 내가 이름을 크게 부른 게 그렇게 창피했나 보다.', place: 'busStop', who: 'child', face: 'sulky', run: 'walk', fx: '신뢰-1' },
    { t: '{짝}이/가 정류장에서 {아이}이랑/랑 {그애}을/를 몰래 찍은 사진을 안 지웠다. 장갑을 한 짝씩 나눠 끼고 있다. {아이}한테는 비밀로 하기로 했다.', place: 'living', who: 'couple', face: 'startled', run: 'phone', emote: '!' },
  ],
  'c-vac': [
    { t: '특강에서 모르는 게 나와도 가만히 있던 {아이}이/가 수업 끝나고 선생님한테 처음으로 물어봤다. 반쯤 알아들었다는데 특강비 72만 원이 조금 덜 아까워졌다.', place: 'academy', who: 'teacher', face: 'focus', run: 'write', fx: '수학+1' },
    { t: '겨울방학 내내 논 {아이}이/가 오늘도 식탁에 귤껍질을 산더미처럼 쌓아 놨다. {짝}이/가 이제 책 좀 보라고 한마디 했다가 {아이}한테 눈총을 받았다.', place: 'kitchen', who: 'partner', face: 'giggle', run: 'rest', emote: '?' },
    { t: '수학을 집에서 가르치겠다고 했는데 내가 먼저 막혀서, 이제 {아이}이/가 나한테 숙제를 내 준다. 두 문제 중에 하나를 못 풀어서 저녁 먹고 다시 앉았다.', place: 'roomDay', who: 'meOnly', face: 'uneasy', run: 'write', emote: '땀' },
  ],
  'f-hangup': [
    {
      t: '통화하던 {그애}한테 잘 자라고 한 번 인사했더니 이제 전화를 끊을 때마다 {아이}이/가 나를 부른다. 오늘도 밤 열두 시에 자다 일어나 인사하고 도로 누웠다.',
      place: 'hallway', who: 'me', face: 'shy', run: 'phone', emote: 'zzz', light: 'night',
      slip: { t: '{아이} 방 쓰레기통에서 ‘{그애}에게’까지만 쓴 편지지가 여러 장 나왔다. 통화를 안 하던 밤에 쓴 것 같은데 못 본 걸로 하고 그대로 버렸다.', place: 'room', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
    },
    {
      // 기숙사에 사는 아이는 두 주에 한 번 집에 와서 전화한다.
      t: (s) =>
        highs[highKind(s)].dorm
          ? '밤 열한 시 넘어서 통화를 못 하게 했더니 {아이}이/가 집에 온 토요일 아침 6시 반에 {그애} 전화가 왔다. {짝}까지 깨서 셋이 일찍 아침을 먹었다.'
          : '밤 열한 시 넘어서 통화를 못 하게 했더니 아침 6시 반마다 {그애} 전화가 와서 {짝}이/가 먼저 깬다. 깬 김에 아침을 해 줘서 요즘은 다들 밥을 먹고 나간다.',
      place: 'kitchen', who: 'partner', face: 'sleepy', run: 'phone', light: 'dusk',
      slip: { t: '밤 열한 시에 끊기로 한 {그애} 전화가 이제는 안 온다. {아이}이/가 그 시간이면 부엌에 나와서 물만 마시고 들어간다. 뭐라고 해 줘야 할지 모르겠다.', place: 'kitchenNight', who: 'child', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '의욕-1' },
    },
    {
      t: '{그애}이/가 주말 공부를 하러 오면서 참외를 사 왔다. {아이}이/가 깎겠다고 나서서 반은 버렸다. 문제집은 두 쪽을 풀었는데 둘 다 즐거워 보였다.',
      place: 'kitchen', who: 'crush', face: 'shy', run: 'rest',
      slip: { t: '{그애}이/가 안 먹고 간 딸기를 얼려 뒀더니 {아이}이/가 잼을 만들었다. 설탕을 너무 넣어 딱딱했는데 속상해 보여서 맛있다고 했다.', place: 'kitchen', who: 'child', face: 'quiet', run: 'write', w: 2 },
    },
  ],
  'c-ask': [
    { t: '언덕 있는 학교는 다 싫다던 {아이}이/가 먼저 고등학교 얘기를 꺼냈다. 급식 사진이랑 걸어가는 시간까지 알아 왔다.', place: 'screen', who: 'me', face: 'focus', run: 'talk', fx: '의욕+1' },
    { t: '내신을 보고 고르라고 했더니 {아이}이/가 학교를 하나씩 알아봤다. 그런데 언덕이 있는지만 잔뜩 적어 놨다. 이번 주말에 같이 다시 보기로 했다.', place: 'paper', who: 'me', face: 'sulky', run: 'write' },
  ],
  'f-bothmoms': [
    { t: '평일에는 학교에서만 만나기로 한 {아이}이/가 도서관에 간다고 나갔다. 저녁에 {그애} 엄마가 그 집 애도 도서관에 갔다고 문자를 보냈다. 둘이 거기서 만난 거다.', place: 'chat', who: 'meOnly', run: 'phone', emote: '!' },
    { t: '신발장에서 나온 {그애}네 우산 두 개 중에 하나만 {아이}이/가 비도 안 오는 날 돌려주러 나갔다. 하나는 또 만날 핑계로 남긴 것 같아서 모르는 척했다.', place: 'door', who: 'me', face: 'shy', run: 'rest' },
    { t: '{그애} 엄마랑 커피를 마신 날 {아이}한테는 치과에 갔다고 했는데 며칠 만에 들켰다. 둘이 만나서 무슨 얘기를 했냐고 {아이}이/가 꼬치꼬치 묻는다.', place: 'kitchen', who: 'me', face: 'uneasy', run: 'talk', emote: '땀' },
  ],
  'c-office': [
    { t: '방 좀 치우라고 했더니 {아이}이/가 “네, 부장님” 한다. 하루 종일 회사에 따라와서 배워 간 말이다. 웃기긴 한데 방은 그대로다.', place: 'peek', who: 'me', face: 'giggle', run: 'rest' },
    { t: '{아이}이/가 내 직장에 따라와 보고 쓴 숙제에 과자 얘기만 썼더니 선생님이 {나} 얘기도 궁금하다고 하셨다. {아이}이/가 회사에서 뭐 하냐고 묻는데 말하려니 쑥스러웠다.', place: 'kitchen', who: 'me', face: 'home', run: 'write', emote: '?', fx: '신뢰+1' },
    { t: '회사에 온 날 잘못된 영수증을 찾아 줬다고 박 부장이 {아이}한테 문화상품권을 보냈다. 재미를 붙인 {아이}이/가 우리 집 카드 영수증까지 펴 놓고 나를 불렀다.', place: 'dinner', who: 'me', face: 'focus', run: 'rest', emote: '돈' },
  ],
  'f-trains': [
    { t: '{이웃}이/가 내다 버린 장난감 기차를 {이웃} 엄마가 도로 주워다 베란다에 숨겨 뒀다고 했다. {이웃}은/는 아직 버려진 줄 안단다. 언제 말해 줄지 나라도 고민될 것 같다.', place: 'living', who: 'moms', run: 'talk' },
    { t: '{이웃}이/가 우리 창고에 맡긴 장난감 기차를 가끔 보러 온다. {아이}이/가 같이 나갔다가 30분은 있다 들어온다. 저렇게 좋아하는데 버렸으면 어쩔 뻔했나.', place: 'door', who: 'friend', face: 'home', run: 'walk', light: 'night' },
    { t: '{이웃}이/가 버리려던 장난감 기차를 한 대 도로 주워서 가방에 달고 다닌다. 고등학교 가면 다 잊는다고 한 내 말을 들었는지 나를 보면 가방을 뒤로 감춘다.', place: 'elevator', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
  ],
  'c-office2': [
    { t: '박 부장네 둘째가 부모 직장에 따라가 보는 숙제를 하러 왔다. 애가 보고 있으니 박 부장이 우리한테 온종일 존댓말을 썼다. 저렇게 조심하는 건 처음 봤다.', place: 'office', who: 'boss', run: 'rest' },
    { t: '박 부장이 점심때 옆에 앉더니, 내 말대로 애한테 안 묻고 기다렸더니 사흘째 말이 없다고 했다. 비결이 있는 척한 게 미안해서 사실 우리 집도 그렇다고 했다.', place: 'cafeteria', who: 'boss', run: 'talk', emote: '땀' },
  ],
  'f-apprentice': [
    { t: '{단짝}이/가 집에서 만든 제육볶음 사진을 보냈는데 새까맣게 탔다. {아이}이/가 전화를 걸어 불 세기부터 알려 줬다. 둘이 요리 얘기로 한 시간을 떠들었다.', place: 'chat', who: 'friend', face: 'giggle', run: 'phone' },
    { t: '{단짝}이/가 저번에 태운 제육볶음을 {아이}이/가 먹을 만하다고 했더니 또 해 주러 온다고 한다. {아이}이/가 그날은 밥을 미리 먹어 두자고 했다.', place: 'kitchen', who: 'me', face: 'uneasy', run: 'talk', emote: '땀' },
    { t: '제육볶음을 하던 {단짝}한테서 내가 프라이팬을 뺏은 뒤로 {단짝}은/는 우리 집 부엌에 안 들어온다. 도와준다고 한 건데 많이 서운했던 것 같다.', place: 'dinner', who: 'friend', face: 'quiet', run: 'rest', fx: '친구-1' },
  ],
  // ── 고등학교 ──
  'f-dinnerguest': [
    { t: '{그애}이/가 우리 집 계란말이를 잘 먹고 간 뒤로 {아이}이/가 하는 법을 물었다. 네 줄 말아서 세 줄이 터졌는데, 안 터진 한 줄은 {그애} 준다고 담아 갔다.', place: 'kitchen', who: 'me', face: 'focus', run: 'rest' },
    { t: '{그애}이/가 온 식구 앞에서 {아이}은/는 먼저 웃는 버릇이 좋다고 했다. 그 뒤로 {아이}이/가 웃을 때마다 입을 막는데 그게 더 웃기다.', place: 'dinner', who: 'me', face: 'shy', run: 'rest', emote: '!' },
    { t: '아기 때 빨간 대야에 앉아 찍은 사진을 {아이}이/가 {그애} 아기 때 사진이랑 맞바꿨다. 모르는 아기가 우리 앨범에 있으니 이상한데 귀엽긴 하다.', place: 'living', who: 'me', face: 'shy', run: 'rest' },
  ],
  'f-twostops': [
    { t: '{아이}이/가 {그애}이랑/랑 얘기하다가 내릴 데를 세 정거장이나 지나쳐서 걸어왔다고 한다. 발뒤꿈치가 다 까졌는데도 싱글벙글이길래 약만 발라 줬다.', place: 'door', who: 'me', face: 'shy', run: 'walk' },
    { t: '{아이}이/가 요즘도 가끔 두 정거장 먼저 내려서 걸어온다. 걸으면서 심심하다고 나한테 전화를 한다. 별 얘기는 안 해도 그 전화가 은근히 기다려진다.', place: 'wayHome', who: 'child', face: 'home', run: 'phone', fx: '신뢰+1' },
    { t: '버스에 {그애}이/가 타니까 {아이}이/가 아침마다 머리를 감아서 보름 만에 샴푸 한 통을 다 썼다. {짝}은/는 차로 태워다 주는 게 더 싸겠다고 한다.', place: 'hallway', who: 'partner', face: 'shy', run: 'walk' },
  ],
  'c-drawer': [
    { t: '냄비 받침으로 쓰던 자사고 책자가 없어져서 찾았더니 {짝} 서랍에 들어 있었다. 그걸 왜 뒀냐고 물어보려다가 괜히 또 싸울 것 같아서 도로 닫았다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
    { t: '작년 자사고 책자를 버린 {짝}이/가 이제 {아이} 학교 홈페이지를 본다. 목요일마다 고기가 나오냐고 물었다. 입학하고 처음으로 지금 학교에 관심을 보였다.', place: 'living', who: 'partner', face: 'home', run: 'phone', emote: '?', fx: '짝신뢰+1' },
  ],
  'c-mistake': [
    { t: '주차장에 가면 {아이}이/가 먼저 내려서 내가 저번에 긁은 기둥 앞에서 차를 봐 준다. “더, 더, 스톱.” 수리비 28만 원이 아직 아깝다고 한다.', place: 'carFront', who: 'me', face: 'focus', run: 'rest' },
    { t: '두 달 전에 시험을 망친 {아이}한테 실수도 실력이라고 했다. 내가 주차하다 차를 긁은 뒤로 {아이}은/는 내가 물만 쏟아도 그것도 실력이냐고 묻는다. 할 말이 없다.', place: 'shutDoor', who: 'meOnly', run: 'rest' },
  ],
  'd-lasttrip': [
    { t: '강릉에서 고스톱으로 딴 4만 원으로 {아이}이/가 문제집을 세 권 샀다. {짝}은/는 잃은 돈이 그렇게 쓰였다니 덜 아깝다고 한다.', place: 'desk', who: 'partner', face: 'focus', run: 'write' },
    { t: '바다에 다녀온 신발에서 아직도 모래가 나온다. {아이}이/가 신발을 털다가 조개껍데기를 하나 찾아서 필통에 넣어 다닌다.', place: 'door', who: 'child', face: 'home', run: 'walk' },
    { t: '수능 끝나면 강릉에 가자고 한 내 말을 {아이}이/가 녹음해 놓고 잊을 만하면 틀어 준다. 놀리는 건지 진짜 가고 싶은 건지, 이번에는 꼭 지켜야겠다.', place: 'store', who: 'me', face: 'giggle', run: 'phone', emote: '!' },
  ],
  'd-grade-lie': [
    { t: '학원 앞에 차를 대고 기다리는데 2반 엄마가 창문을 두드렸다. 단톡방에서 등급 얘기를 튼 뒤로 이 엄마랑은 학원 얘기도 편하게 한다.', place: 'carsNight', who: 'meOnly', run: 'phone', light: 'night', fx: '정보+1' },
    null,
    { t: '반장 엄마가 마트에서 내 팔을 잡았다. 단톡방에서 메시지를 지운 날부터 걱정했다면서 무슨 일 있느냐고 또 묻는다. 별일 아니라는데도 안 믿는 눈치다.', place: 'store', who: 'moms', run: 'talk', emote: '땀' },
  ],
  'd-myplan-june': [
    { t: '{아이}이/가 새로 짠 공부 계획에서 자는 시간을 한 시로 늦추면 안 되냐고 물었다. 몰래 어기지 않고 먼저 말해 준 거라 그러라고 했다.', place: 'desk', who: 'me', face: 'home', run: 'write', fx: '스스로+1' },
    { t: '냄비 받침으로 쓰던 {아이} 공부 계획표가 찢어져서 버렸다. 2학기 계획은 다시 짜겠다더니 며칠째 말이 없다. 재촉은 참고 있다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'rest' },
    { t: '{아이}이/가 공부 계획표에 날마다 동그라미를 쳤다. 그런데 수요일인데 금요일 칸까지 미리 쳐 놨다. 안 하고 표시만 하나 싶은데 며칠 더 보기로 했다.', place: 'paper', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '...', light: 'night', fx: '신뢰-1' },
  ],
  'd-fortune': [
    { t: '점집에서 {아이}한테 맞는다고 한 학과가 어느 대학에 있는지 {짝}이/가 종이에 죽 적어 놨다. {아이}이/가 가고 싶다던 대학은 하나도 없어서 애가 보기 전에 치우라고 했다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
    { t: '점집 말을 듣고 합격하라고 책상에 둔 물건을 {아이}이/가 거실로 내놨다. 그러더니 모의고사 날 아침에는 도로 책상에 올려놓고 나갔다.', place: 'roomDay', who: 'meOnly', run: 'rest', emote: '!', fx: '운+1' },
    { t: '점집에서 이름에 받침이 없는 대학이 좋다고 했다. 같이 갔던 박 부장이 회사에서도 그런 대학이 하나 더 생각났다고 알려 준다. 사실 나도 세어 보고 있었다.', place: 'office', who: 'boss', run: 'talk' },
  ],
  'd-yearbook': [
    {
      t: '{아이}이/가 졸업 사진에서 새우젓 옷으로 쓴 분홍 이불을 그대로 덮고 잔다. 아침에 보면 볼에 새우 눈으로 단 단추 자국이 찍혀 있다.',
      place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'dusk',
      slip: { t: '졸업 사진에 명란젓으로 분장하고 나온 뒤로 {아이} 별명이 명란이다. 급식 줄에서도 다들 명란아 하고 부른단다. 고3에 그런 재미라도 있으니 다행이다.', place: 'cafeteria', who: 'friend', face: 'giggle', run: 'talk' },
    },
    { t: '거실에 건 교복 사진을 보다가 할머니가 우리 강아지가 언제 이렇게 컸냐며 전화하셨다. {아이}은/는 바꿔 주면 네, 네 하고 얼른 끊는다.', place: 'living', who: 'me', face: 'giggle', run: 'phone' },
    { t: '{아이}이/가 키를 재 달라며 벽에 기대섰다. 졸업 사진에서 배추로 분장한 애들이 다 자기보다 커서 신경이 쓰이는 모양이다. 재 보니 그래도 작년보다 컸다.', place: 'room', who: 'me', face: 'home', run: 'rest' },
  ],
  'd-fine-jar': [
    { t: '셋이 먹기로 한 일요일 저녁에 박 부장이 또 불러냈다. 돌아오니 덮어 놓은 내 밥 옆에 벌금 통이 놓여 있어서 만 원부터 넣었다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'walk', light: 'night' },
    { t: '일요일 저녁을 같이 못 먹으면 내는 벌금 만 원을 {아이}이/가 처음 냈다. 독서실에 가느라 빠졌다. {짝}이랑/랑 둘이 먹으니 집이 휑했다.', place: 'dinner', who: 'family', face: 'home', run: 'walk', emote: '돈' },
    { t: '일요일 저녁을 같이 못 먹으면 내는 벌금을 5만 원으로 올렸더니 {짝}이/가 약속도 안 잡고 여섯 시면 뛰어 들어온다. 덕분에 요즘은 셋이 같이 저녁을 먹는다.', place: 'door', who: 'partner', face: 'startled', run: 'walk', emote: '땀' },
  ],
  'd-lastexam': [
    { t: '{짝}이/가 계산해서 골라 둔 대학이 열 군데였는데, 선생님이 알려 주신 내신 평균을 넣으니 세 군데만 남았다. 속은 쓰리지만 원서 쓰기 전에 알아서 다행이다.', place: 'screen', who: 'family', face: 'quiet', run: 'rest', emote: '...' },
    { t: '입시 사이트에 내신을 넣은 날부터 {아이} 폰에 대학 문자가 날마다 온다. {짝}이랑/랑 나는 아직도 평균 내는 법을 두고 다툰다.', place: 'chat', who: 'couple', run: 'phone', emote: '욱' },
    { t: '{아이}이/가 모의시험을 보고 왔다. 시험 날마다 배가 아프다더니 이번에는 화장실에 한 번도 안 갔다고 한다. 점수는 저번이랑 똑같지만 덜 떨었다니 됐다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
  ],
  'e-ricecake': [
    { t: '큰집에서 귤 잘 받았다고 전화가 왔는데 나는 보낸 적이 없다. 수능 떡을 안 보냈다고 흉본 게 마음에 걸려서 {짝}이/가 내 이름으로 부친 거였다.', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'phone', emote: '땀', fx: '부부-1' },
    {
      t: '수능 떡을 돌린 집마다 만나면 시험은 잘 봤냐고 묻는다. 오늘은 재활용을 버리다가 세 집을 만났다. 걱정해 주는 건 알지만 당분간 밤늦게 버려야겠다.',
      place: 'street', who: 'moms', face: 'uneasy', run: 'talk', emote: '땀',
      slip: { t: '이웃이 준 수능 떡을 카드도 안 보고 그 집에 도로 갖다준 적이 있다. 그 집에서 응원 카드를 또 보내왔다. 이번에는 바로 읽고 미안하다고 전화했다.', place: 'door', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '땀' },
    },
    { t: '떡을 먹고 체한 뒤로 {짝}은/는 떡은 쳐다보지도 않는다. 냉동실에 남은 건 {아이}이/가 날마다 꿀에 찍어 먹는다. 수능 끝나고 입맛이 돌아온 것 같다.', place: 'kitchen', who: 'partner', face: 'home', run: 'rest' },
  ],
  'e-ticket': [
    {
      t: '수능 성적표가 나왔다. {짝}이랑/랑 내가 따로 몰래 채점한 점수 중에 {짝} 것이 맞고 내 것이 틀렸다. {아이}은/는 이제 둘 다 몰래 채점하지 말라고 했다.',
      place: 'dinner', who: 'family', face: 'quiet', run: 'rest', emote: '...',
      slip: { t: '{아이}이/가 영화관에서 할인받으려고 수험표를 냈는데 뒤에 내가 몰래 채점하면서 친 빨간 동그라미가 그대로 있었다. 친구들이 다 봤다고 저녁 내내 툴툴거렸다.', place: 'door', who: 'me', face: 'giggle', run: 'walk', emote: '땀' },
    },
    { t: '{아이}이/가 수능 성적표를 내놓고, 수험표 뒤에 적어 온 답하고 같이 맞춰 보자고 했다. 국어는 지난번에 나랑 채점한 그대로였다. 수학은 혼자 보겠다고 했다.', place: 'kitchenNight', who: 'me', face: 'uneasy', run: 'rest', light: 'night' },
    { t: '채점해 봤냐고 둘이 짜고 물어본 걸 들킨 뒤로 {아이} 앞에서 대학 얘기는 안 꺼내기로 했다. 그래 놓고 {짝}이/가 오늘 아침에 또 물어서 내가 눈치를 줬다.', place: 'kitchen', who: 'family', face: 'sulky', run: 'talk', emote: '?' },
  ],
  'e-booksout': [
    { t: '성적표가 나오자 {아이}이/가 김치냉장고 뒤에 숨겨 둔 수학 문제집 두 권을 꺼내 왔다. 틀린 문제를 확인해 보겠다는데 옆에서 말도 못 붙였다.', place: 'dinner', who: 'me', face: 'quiet', run: 'write', light: 'night' },
    { t: '이불을 꺼내던 {짝} 발등에, 혹시 몰라 장롱에 넣어 둔 수학 문제집이 떨어졌다. {아이}이/가 들을까 봐 소리도 못 냈다. 두 권 다 더 깊이 넣어 뒀다.', place: 'roomDay', who: 'couple', face: 'startled', run: 'rest', emote: '!' },
    { t: '수능 끝나고 문제집을 싹 버린 책장에 {아이}이/가 운동화랑 컵라면을 올려놨다. {아이} 오답 노트를 얻어 간 이웃이 더 없냐고 물었는데, 벌써 다 버린 뒤였다.', place: 'door', who: 'me', face: 'home', run: 'rest', emote: '?' },
  ],
  'e-profile': [
    null,
    null,
    { t: '반장 엄마가 합격 떡을 돌렸다. 단톡방에 엄지 하나만 보낸 게 마음에 걸려서 떡을 받으면서 축하한다고 제대로 말했다. 하고 나니 별것도 아닌데 왜 그랬나 싶다.', place: 'door', who: 'couple', face: 'home', run: 'rest' },
  ],
  // ── 이사 ──
  'z-child-go': [
    { t: '대치동 부동산에서 {짝}한테 날마다 문자가 온다. 보내 주는 집마다 지금 집보다 좁은데 값은 더 비싸다. {아이}은/는 좋아하는 가수 회사가 가깝다고 벌써 들떠 있다.', place: 'living', who: 'partner', face: 'uneasy', run: 'phone', emote: '돈' },
    { t: '좋아하는 가수 회사가 가까워서 대치동에 가자던 {아이}이/가 그 회사 앞에 가서 경비 아저씨만 보고 왔다. 그 뒤로 이사 가자는 소리가 쏙 들어갔다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
    { t: '대치동이 아니라서 공부가 안 된다던 {아이}이/가 책상을 창가로 옮겼길래 스탠드도 새로 달아 줬다. 이제 됐냐고 했더니 이번에는 의자가 삐걱거린다고 한다.', place: 'desk', who: 'me', face: 'sulky', run: 'rest' },
  ],
  // ── 고비 ──
  'h-enough': [
    { t: '학원비 본전을 뽑겠다던 {아이}이/가 질문을 안 끝내서 선생님이 퇴근을 못 하신다고 학원에서 전화가 왔다. 죄송해서 질문은 하루에 세 개만 하라고 했다.', place: 'academyDesk', who: 'meOnly', run: 'phone', emote: '땀' },
    { t: '돈 때문에 학원을 석 달 쉬기로 한 {아이}이/가 다니던 학원 앞을 지나는데 고개를 돌려 끝까지 봤다. 아직 두 달이 넘게 남았다. 보내고 싶은 마음은 나도 굴뚝같다.', place: 'street', who: 'me', face: 'quiet', run: 'walk', emote: '...', fx: '의욕-1' },
    { t: '가계부를 같이 본 뒤로 {아이}이/가 마트에서 내 카트를 검사한다. 맥주도 두 캔은 도로 갖다 놨다. 귀찮기는 해도 이번 달은 좀 덜 썼다.', place: 'store', who: 'me', face: 'focus', run: 'walk', emote: '돈' },
  ],
  'h-listless': [
    {
      t: (s) =>
        s.count['h-listless'] % 2 === 0
          ? '누워만 있던 {아이}이/가 레고로 집을 한 채 지었다. 문이 없길래 어디로 들어가냐고 물었더니 “몰라” 했다. 그래도 뭐라도 만드는 걸 보니 좀 나아진 것 같다.'
          : '하루를 푹 쉬고 나니 {아이}이/가 “아무거나” 말고 비빔면이 먹고 싶다고 했다. 밀린 숙제는 그대로지만 먹고 싶은 게 생겼다니 반가웠다.',
      place: 'room', who: 'me', face: 'home', run: 'rest', fx: '의욕+1',
    },
    {
      t: (s) =>
        s.count['h-listless'] % 2 === 0
          ? '시험을 잘 보면 돈을 준다고 했더니 {아이}이/가 수학은 이제 5만 원 말고 7만 원은 줘야 한단다. 책은 아직 펴지도 않고 흥정부터 하니 시작을 잘못한 것 같다.'
          : '90점을 넘고 운동화를 받은 {아이}이/가 책상에 앉기 전에 이건 얼마짜리냐고 묻는다. 그건 그냥 하는 거라고 했더니 숙제를 들고 도로 누웠다.',
      place: 'desk', who: 'me', face: 'sulky', run: 'rest', emote: '돈', fx: '스스로-1',
    },
    {
      t: (s) =>
        s.count['h-listless'] % 2 === 0
          ? '베개를 들고 {아이} 방에 갔더니 벽 쪽으로 붙어 자리를 내줬다. 천장 얼룩이 토끼 같다는 얘기를 하다가 둘 다 그대로 잠들었다.'
          : '요즘은 자기 전에 {아이} 옆에 잠깐씩 눕는다. 별말은 안 하는데 어제는 {아이}이/가 먼저 급식 얘기를 했다. 책상에는 아직 안 앉지만 재촉은 안 하려고 한다.',
      place: 'room', who: 'me', face: 'home', run: 'rest',
    },
  ],
  'h-big-loan': [
    { t: '우리가 5백만 원을 그냥 준 친구가 가게에 밥 먹으러 오라고 또 전화했다. {짝}은/는 바쁘다고 했다. 그 친구가 보낸 김도 안 먹는 걸 보니 아직 속상한가 보다.', place: 'dinner', who: 'couple', face: 'quiet', run: 'phone', fx: '부부-1' },
    { t: '내 이름으로 대출받아 준 친구 가게에 가 봤는데 대낮에 불이 꺼져 있었다. 전화하니 일찍 닫았다고 한다. {짝}한테 말하면 또 싸울 것 같아 걱정이다.', place: 'street', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '...', w: 6 },
    { t: '대신 대출을 받아 달라는 걸 거절한 친구를 동창 모임에서 만났다. 멀리 앉아서 눈이 마주쳐도 고개만 끄덕였다. 집에 갈 때까지 둘 다 그 얘기는 안 꺼냈다.', place: 'snack', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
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
          ? '방문을 자꾸 잠가서 문고리를 또 떼어 냈더니 문이 바람만 불어도 열린다. {아이}이/가 그때마다 발로 밀어 닫는다. 밥 먹으라고 해도 말없이 손짓만 한다.'
          : '{아이}이/가 방문을 자꾸 잠가서 문고리를 떼어 냈다. 열 시면 불이 꺼지길래 자는 줄 알았는데 이불 속에서 폰을 보고 있었다. 괜히 사이만 나빠졌다.',
      place: 'room', who: 'me', face: 'quiet', run: 'rest', light: 'night', fx: '신뢰-2',
    },
    {
      t: (s) =>
        s.count['h-lock'] % 2 === 0
          ? '{아이}을/를 방에서 나오게 하려고 “택배 왔다” 하고 속이는 게 이제 안 통한다. 무슨 택배냐고 되묻는데 대답을 못 했다. 그래도 어이가 없는지 문은 열어 줬다.'
          : '방에서 나오게 하려고 택배라고 속인 뒤로는 진짜 택배가 와도 {아이}이/가 문틈으로 진짜냐고 묻는다. 그래도 문이 하루에 한 번쯤은 열린다. 속인 건 사과했다.',
      place: 'door', who: 'me', face: 'home', run: 'talk', emote: '?',
      slip: { t: '방에서 안 나오는 {아이}을/를 택배 왔다고 속여서 불러냈더니 화가 나서 이제 더 안 나온다. 진짜 택배 상자도 방문 앞에 사흘째 그대로 있다. 괜히 장난을 쳤다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
    },
  ],
  'h-big-car': [
    { t: '중고차로 바꾸고 처음 간 휴게소에서 {아이}이/가 보닛을 만져 보고 안 뜨겁다고 했다. 전에 타던 차는 휴게소에서 김을 뿜고 멈췄는데, 이제 그런 걱정은 덜었다.', place: 'snack', who: 'family', face: 'home', run: 'rest' },
    {
      t: '엔진만 바꾼 차로 세차장에 갔더니 직원이 이 차를 아직 타시냐고 물었다. 480만 원을 들여 고쳤다는 말은 창피해서 안 했다.',
      place: 'carFront', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀',
      slip: { t: '오래된 차에 들어간 수리비가 차값을 넘었다. {짝}은/는 시동을 걸 때마다 조심하고 나는 무슨 소리만 나면 가슴이 철렁한다. 제발 몇 년만 더 버텨 주면 좋겠다.', place: 'carBack', who: 'partner', face: 'home', run: 'ride', emote: '돈' },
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
          ? '마이너스 통장 이자를 내려고 모은 동전을 또 메고 은행에 갔다. 게임장 코인이 섞여 있어서 그것만 도로 나왔다. 저번보다는 줄이 짧아 덜 미안했다.'
          : '마이너스 통장 이자를 내려고 저금통 동전을 배낭에 넣고 수요일에 다시 은행에 갔다. 기계가 세는 동안 뒤로 줄이 생겨서 민망했다. 외국 동전은 돌려받았다.',
      place: 'bank', who: 'meOnly', run: 'rest', emote: '땀',
    },
  ],
  'h-rider': [
    { t: '배달을 그만둔 {짝}이/가 여덟 시만 되면 시계를 본다. 지금 나오면 5천 원을 더 준다는 문자가 왔는데, 폰을 엎어 놓고 우리랑 밥을 먹었다.', place: 'dinner', who: 'couple', face: 'quiet', run: 'phone', light: 'night' },
    {
      t: '밤마다 배달을 나가는 {짝}이/가 토요일 점심에 젓가락을 든 채 잠들었다. {아이}이/가 국그릇을 치워 줬다. 돈은 되는데 이러다 몸이 상할까 걱정이다.',
      place: 'dinner', who: 'partner', face: 'quiet', run: 'doze', emote: 'zzz', fx: '짝체력-2',
      slip: { t: '손목에 금이 간 {짝}이/가 왼손으로 밥을 먹는다. {아이}이/가 옆에서 반찬을 집어 얹어 준다. 병원비가 보름 치 배달값만큼 나와서 둘 다 허탈했다.', place: 'dinner', who: 'partner', face: 'uneasy', run: 'write' },
    },
    { t: '{짝} 대신 토요일 배달을 나갔는데 {친구}이/가 문을 열었다. 별 다섯 개를 준다고 반가워했는데, 그 얘기를 들은 {아이}은/는 창피했는지 저녁 내내 말이 없었다.', place: 'door', who: 'meOnly', face: 'startled', run: 'walk', emote: '땀' },
  ],
  'h-skip': [
    {
      t: (s) =>
        s.count['h-skip'] % 2 === 0
          ? '학원에 빠진 날 나랑 버스를 타고 돈 뒤로 {아이}이/가 가끔 버스 창가 자리 사진을 보낸다. 학원 가는 버스가 아닐 때도 있다. 잔소리는 참고 어디냐고만 묻는다.'
          : '학원 앞 정류장에 조금만 앉아 있다가 들어가겠다고 {아이}이/가 전화했다. 등원 문자는 십오 분 늦게 왔다. 말하고 쉬는 거니 그 정도는 괜찮다.',
      place: 'busStop', who: 'child', face: 'quiet', run: 'phone',
    },
    {
      t: (s) =>
        s.count['h-skip'] % 2 === 0
          ? '또 빠질까 봐 학원에서 등원 문자에 {아이} 사진을 붙여 보내기로 했다. 그런데 사진마다 {아이}이/가 문 쪽만 보고 있어서 받을수록 걱정이 는다.'
          : '도로 들여보낸 학원에 {아이}은/는 한 번도 안 빠졌다. 그런데 집에 오면 밥은 먹었다고 하고 방으로 들어간다. 가방에서 빵 봉지가 자꾸 나와서 신경이 쓰인다.',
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
          ? '집을 나갔다 온 {짝}이/가 침대 옆에 세워 둔 가방을 {아이}이/가 옷장 위로 치웠다. 또 나갈까 봐 그런 것 같다. 우리 둘 때문에 애가 별 걱정을 다 한다.'
          : '{짝}이/가 늦는 날이면 {아이}이/가 오늘 들어오냐고 전화를 건다. 집을 나갔던 일이 아직 마음에 남은 모양이다. {짝}도 요즘은 늦으면 먼저 전화한다.',
      place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '...', fx: '스트레스+1',
    },
    { t: '부부 상담에서 배운 대로 한 사람이 말하면 끝까지 듣는다. 늘 짧게 끝내던 {짝}이/가 오늘은 집 나가 있던 밤 얘기를 오래 했다. 끼어들고 싶었지만 참고 들었다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', light: 'night' },
  ],
  'h-bill': [
    {
      t: (s) =>
        s.count['h-bill'] % 2 === 0
          ? '할부가 다 끝나면 고기를 먹기로 했는데, 안경값을 다 갚자마자 타이어 할부가 새로 생겼다. 고기 먹는 날은 또 밀렸다.'
          : '미뤄 둔 카드값 얘기는 둘 다 안 꺼낸다. 마트에서 {짝}이/가 고기를 카트에 넣었다가 내 얼굴을 보고 도로 갖다 놓고 두부를 집었다.',
      place: 'store', who: 'couple', face: 'quiet', run: 'walk', emote: '돈', fx: '부부-1',
      slip: { t: '서로 몰래 미룬 카드값을 들킨 뒤로 우편함은 {짝}이랑/랑 둘이 같이 연다. 오늘은 치과 광고 한 장뿐이었다. 그래도 열 때는 심장이 뛴다.', place: 'door', who: 'couple', face: 'uneasy', run: 'rest' },
    },
    { t: '학원을 끊은 뒤로 {아이}이/가 저녁마다 식탁에서 혼자 문제를 푼다. 최 실장이 윗반에 자리가 났다고 문자를 보냈는데, 돈 생각에 {아이}한테는 숨겼다.', place: 'dinner', who: 'me', face: 'focus', run: 'write', light: 'night' },
    {
      t: (s) =>
        s.count['h-bill'] % 2 === 0
          ? '배달 음식을 끊기로 해 놓고 {짝}이/가 감자탕을 몰래 시켜 먹다가 들켰다. 지갑에서 쿠폰이 아홉 장이나 나왔다. 남은 쿠폰은 내가 다 뺏었다.'
          : '배달 음식을 끊었더니 {아이}이/가 냄비에 닭을 튀겼다. 부엌 천장까지 기름이 튀어서 {짝}이랑/랑 둘이 닦았다. 맛은 있었는데 이게 더 싼 건지는 모르겠다.',
      place: 'kitchen', who: 'family', face: 'startled', run: 'rest', emote: '땀',
    },
  ],
  'h-gone': [
    { t: '문 닫은 학원 앞에서 만난 여섯 집이 단톡방을 만들었다. 한 집이 새 학원을 알아 왔는데 다들 한 달씩 낼 수 있는지부터 묻는다. 나도 그게 궁금했다.', place: 'chat', who: 'meOnly', run: 'phone' },
    {
      t: '문 닫고 사라졌던 학원 원장이 옆 동네에 새로 연 학원 전단이 우리 동네에도 붙었다. 첫 달은 반값이란다. {짝}이/가 보자마자 떼어서 버렸다.',
      place: 'street', who: 'me', face: 'school', run: 'walk',
      slip: { t: '문 닫은 학원 원장을 못 찾은 {짝}이/가 저녁마다 옆 동네까지 가서 새로 생긴 학원을 본다. 오늘은 꽈배기만 사 왔는데, 이제 그만 잊었으면 좋겠다.', place: 'street', who: 'partnerOnly', face: 'quiet', run: 'walk', light: 'night' },
    },
    { t: '학원비가 두 군데로 나갔다. 하나는 문 닫은 학원 할부다. {아이}은/는 배운 데를 또 배워서 쉽다고 하는데 나는 명세서를 볼 때마다 화가 난다.', place: 'academy', who: 'teacher', face: 'school', run: 'write', emote: '돈' },
  ],
  'h-sorry': [
    { t: '{아이}이랑/랑 싸우고 6 대 4로 내가 더 잘못한 걸로 하고 화해했다. 그 뒤로 {아이}은/는 툭하면 몇 대 몇이냐고 따진다. 이번에도 내가 졌다고 해서 만두를 사 준다.', place: 'desk', who: 'me', face: 'cheer', run: 'write' },
    { t: '차에서 흥정하다시피 화해한 뒤로 {아이}이/가 뭐든 흥정을 한다. 용돈 올리는 것도 반씩 양보하자고 한다. 그래도 전처럼 문을 쾅 닫고 들어가지는 않는다.', place: 'carBack', who: 'me', face: 'giggle', run: 'talk' },
    { t: '{아이}이/가 말할 때 끼어들지 않으려고 애쓰고 있다. 하고 싶은 말이 목까지 올라와도 참는다. 어제는 {아이}이/가 웬일로 끝까지 듣냐고 했다.', place: 'kitchen', who: 'me', face: 'home', run: 'talk', fx: '신뢰+1' },
  ],
})
