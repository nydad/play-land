'use strict'
// 고른 일의 그 뒤. 중학교 이야기(b-)와, 자주 나오는 고비(h-) · 고등학교(c-, d-) · 우리 집(f-, z-) 이야기의 줄이다.
Object.assign(afterBook, {
  // ── 중1 ──
  'b-uniform': [
    { t: '몸에 딱 맞는 걸로 바꿔 온 {아이} 교복 재킷이 터졌다. 점심시간에 철봉에 매달렸다고 한다. 산 지 얼마 안 된 옷이라 아까워서 세탁소에 맡겼다.', place: 'door', who: 'me', face: 'uneasy', run: 'walk', emote: '땀' },
    { t: '{아이} 교복 소매에 급식 국이 또 묻었다. 소매가 손등을 덮어서 밥 먹을 때마다 적신다. 밤마다 소매 끝만 빨아서 너는데 이것도 일이다.', place: 'living', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
    { t: '{짝}이/가 줄여 준 교복 소매 한쪽이 풀렸는데, {다른부모} 또 밤새울까 봐 {아이}이/가 며칠을 그냥 입고 다녔단다. 그 말을 듣고 {짝}이/가 바로 다시 꿰매 줬다.', place: 'living', who: 'partner', face: 'home', run: 'talk', light: 'night' },
  ],
  'b-folder': [
    { t: '할머니가 {아이} 폴더폰을 가져가신 뒤로 자꾸 {친구}한테 전화를 거신다. 단축 번호를 안 바꿔 드린 탓이다. 이번 주말에 가서 고쳐 드려야겠다.', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '{아이}이/가 혼자만 체육복을 입고 학교에 갔다. 체육이 내일로 바뀌었다고 단톡방에 올라왔는데 폴더폰이라 못 봤다. 스마트폰을 사 줘야 하나 고민이다.', place: 'gate', who: 'child', face: 'uneasy', run: 'walk', emote: '...' },
    { t: '폴더폰을 계속 쓰는 값으로 첫 3만 원을 줬더니 {아이}이/가 {친구}한테 떡볶이를 샀다. 쉬는 시간마다 단톡방을 보여 주는 게 고맙다더니 하루 만에 반을 썼다.', place: 'snack', who: 'friend', face: 'giggle', run: 'rest', emote: '돈' },
  ],
  'b-cars': [
    { t: '학원 앞에 차 댈 데가 없어서 오늘도 두 바퀴를 돌았다. {아이}은/는 이제 내가 늦을 줄 알고 그동안 {친구}이랑/랑 컵라면을 먹고 나온다. 데리러 다니는 기름값도 만만치 않다.', place: 'carsNight', who: 'meOnly', face: 'sleepy', run: 'ride', emote: '땀', light: 'night' },
    { t: '학원 앞에 차를 대자 {아이}이/가 바로 탔다. 2분 안에 나오라고 한 뒤로는 컵라면 먹을 틈이 없다. 집에 오는 동안 {아이} 배에서 소리가 나서 미안했다.', place: 'carBack', who: 'child', face: 'quiet', run: 'ride', light: 'night' },
    {
      t: '학원 끝날 때 편의점에 가니 {친구}이/가 내 컵라면에도 물을 부어 놨다. 밤마다 애들이랑 먹었더니 바지 단추가 안 잠긴다. 다음 주부터는 정말 안 먹기로 했다.', place: 'store', who: 'friend', face: 'giggle', run: 'rest', emote: '♪', light: 'night',
      slip: { t: '라면을 먹다가 주차 과태료 4만 원을 낸 뒤로는 먹으면서도 차만 쳐다보게 된다. 단속 차 비슷한 게 지나가면 {아이}이/가 먼저 뛰어나간다.', place: 'store', who: 'child', face: 'focus', run: 'rest', emote: '!', light: 'night' },
    },
  ],
  'b-dinner': [
    { t: '저녁 여섯 시에 문을 여니 {친구} 뒤로 처음 보는 애가 둘 더 서 있었다. 밥 준다는 소문이 난 모양이다. 이번 달에는 쌀을 열흘 일찍 샀다.', place: 'door', who: 'friend', face: 'startled', run: 'walk', emote: '땀', fx: '현금-2' },
    { t: '내가 {친구} 엄마한테 애가 우리 집에서 저녁을 먹는다고 전화한 뒤로 {친구}이/가 안 온다. 눈치가 보였나 보다. {아이}을/를 보내 다시 오라고 했다.', place: 'fridge', who: 'me', face: 'uneasy', run: 'walk', emote: '...' },
    { t: '{아이}이/가 영어 학원 단어 시험을 반이나 틀려 혼자 남았다. 그사이 애들은 컵라면을 먹고 갔단다. 그 재미로 다니는 학원이라 많이 속상해했다.', place: 'academy', who: 'child', face: 'sulky', run: 'write', emote: '...', light: 'night' },
  ],
  'b-noexam': [
    { t: '지난번에 본 모의시험 때문에 상담을 오라고 학원 최 실장이 또 전화했다. 다음 주에 간다고 해 놓고 아직 날짜를 못 잡았다.', place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '돈' },
    null,
    { t: '{아이}이/가 마들렌을 또 구워서 {이웃} 엄마한테 한 접시 보냈다. 고맙다면서 4만 5천 원짜리 학원 모의시험을 같이 보자고 또 권한다. 이번에도 못 들은 척했다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', emote: '땀' },
  ],
  'b-parent-exam': [
    { t: '내가 잘 들었나 보려고 {아이}이/가 어제 한 얘기를 또 물었다. 급식에 떡볶이 나온 얘기라고 맞혔더니 좋아한다. 요즘은 밥 먹을 때 휴대폰을 안 본다.', place: 'dinner', who: 'me', face: 'focus', run: 'talk', fx: '신뢰+1' },
    { t: '어제 자기가 뭐라고 했냐고 {아이}이/가 물었는데 {짝}도 나도 흘려들어서 못 맞혔다. 그 뒤로 {짝}이/가 저녁마다 별일 없었냐고 묻는데 {아이}은/는 없다고만 한다.', place: 'dinner', who: 'family', face: 'giggle', run: 'talk', emote: '♪' },
    { t: '“토요일에 {친구} 와. 나 지금 말했다?” 내가 들은 적 없다고 따진 뒤로 {아이}은/는 중요한 말을 꼭 {짝}도 있을 때 한다.', place: 'living', who: 'family', face: 'focus', run: 'talk', emote: '땀' },
  ],
  'b-ankle': [
    { t: '{아이}이/가 새로 산 교복 재킷 속에 후드티하고 체육복까지 껴입고 나갔다. 두 치수 큰 걸 사서 다 들어간다. 좀 둔해 보여도 감기는 안 걸리겠다.', place: 'door', who: 'me', face: 'school', run: 'rest', emote: '♪' },
    { t: '{아이}이/가 물려 입은 교복을 원래 주인의 동생이 알아봤다고 한다. 안주머니에 이름표 뗀 자국이 남아 있었던 거다. 창피하다고 난리라서 저녁에 그 자국부터 지워 줬다.', place: 'gate', who: 'mate', face: 'startled', run: 'talk', emote: '?' },
    { t: '학교에서 단체 사진값을 걷는다. {아이}은/는 짧은 소매 밖으로 손목이 다 나왔다며 사지 말라고 했다. 그래도 졸업하면 생각날 것 같아서 한 장 샀다.', place: 'paper', who: 'me', face: 'sulky', run: 'rest', emote: '...' },
  ],
  'b-exam-mid': [
    { t: '{아이}이/가 수학 쪽지 시험지를 반으로 접어서 동그라미 많은 쪽부터 보여 줬다. 잘했다고 했더니 틀린 쪽도 펴 줬다. 지난번에 틀린 것만 봐서 서운했나 보다.', place: 'paper', who: 'me', face: 'focus', run: 'rest' },
    { t: '{아이}이/가 학교에서 오면 묻지도 않은 쪽지 시험 점수부터 말한다. 첫 중간고사 때 크게 좋아해 준 뒤로 그런다. 별로인 날에도 일단 잘했다고 해 준다.', place: 'door', who: 'me', face: 'cheer', run: 'cheer', emote: '♪', fx: '신뢰+1' },
    { t: '{아이}이/가 수행평가 점수를 {짝}한테만 말했다. 나한테 말하면 또 몇 점부터 A인지 찾아볼 거란다. 틀린 말은 아니라서 뭐라고 못 했다.', place: 'dinner', who: 'family', face: 'sulky', run: 'talk', emote: '...' },
  ],
  'b-exam-low': [
    { t: '틀리면 창피하다고 수학 서술형을 빈칸으로 낸 {아이} 생각이 나서, 회의 때 모르는 걸 모른다고 말했다. 저녁에 그 얘기를 했더니 {아이}이/가 혼났냐고 걱정해 줬다.', place: 'kitchenNight', who: 'me', face: 'home', run: 'talk', light: 'night' },
    null,
    { t: '{아이}이/가 수학 학원을 하루 더 가면서 문제집도 늘어 가방이 무겁다. 같이 등록한 애 하나는 벌써 윗반으로 올라갔다는데, 잘 시킨 건지 모르겠다.', place: 'academy', who: 'child', face: 'sleepy', run: 'walk', emote: '땀' },
  ],
  'b-phone-due': [
    { t: '{아이} 새 휴대폰 사용 시간을 보니 하루에 여섯 시간이 넘는다. 여덟 달이나 기다려서 산 거라길래 이번 주까지만 봐주기로 했다.', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '땀', fx: '집중-1' },
    { t: '할머니가 냉장고에 붙은 휴대폰 전단지를 또 보고 가셨다. 기말고사 끝나면 꼭 사 주라고 나한테 다짐까지 받으셨다. 이번에는 정말 사 줘야 한다.', place: 'fridge', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀' },
    { t: '{아이}한테 제일 싼 휴대폰을 사 줬더니 사진 몇 장에 저장 공간이 꽉 찼다. 자꾸 사진을 지우고 있는 걸 보니 돈을 좀 더 쓸걸 싶었다.', place: 'living', who: 'family', face: 'giggle', run: 'phone', emote: '♪' },
  ],
  'b-blank': [
    { t: '{아이}이/가 서술형은 뭐라도 쓰면 1점은 준다고 자랑한 뒤로 {친구}이/가 문제집을 들고 온다. 둘이 서술형만 골라서 푸는데 반은 떠들고, 나는 간식 대느라 바쁘다.', place: 'desk', who: 'friend', face: 'giggle', run: 'write', emote: '욱' },
    { t: '{아이}이/가 막히는 문제는 넘어가는 연습을 한다. 그런데 조금만 어려워도 다 넘겨서 푼 문제가 두 개뿐이다. 아직은 요령이 없다.', place: 'desk', who: 'child', face: 'focus', run: 'write', emote: '땀' },
  ],
  'b-report': [
    { t: '할머니가 오셔서 냉장고에 붙은 ‘우리 가족’ 그림만 칭찬하고 가셨다. 그 밑에 {아이} 성적표가 있는 건 못 보셨다. 다음에 오시면 보여 드려야겠다.', place: 'fridge', who: 'grandma', face: 'quiet', run: 'walk' },
    { t: '{아이} 성적표를 서랍에 넣어 둔 게 계속 마음에 걸렸다. {아이}도 그 서랍을 하루에 몇 번씩 여는데 볼 때마다 서운했을 거다. 오늘 꺼내서 냉장고에 붙였다.', place: 'living', who: 'meOnly', face: 'startled', run: 'rest', emote: '...', fx: '신뢰-1' },
    null,
  ],
  'b-toilet': [
    { t: '{이웃} 엄마가 우리 집처럼 화장실 문에 {이웃} 성적표를 붙였다고 사진을 보냈다. {이웃}이/가 {아이}한테 너 때문이라고 또 뭐라고 할 텐데 걱정이다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀' },
    { t: '{이웃} 엄마가 소개한 {약한과목} 선생님이 전화하셨다. 첫 수업 날짜까지 벌써 잡혀 있었다. 챙겨 준 건 고마운데 거절하느라 {짝}과/와 진땀을 뺐다.', place: 'living', who: 'couple', face: 'uneasy', run: 'phone', emote: '땀' },
    { t: '{이웃} 엄마가 커피를 사 들고 와서, {이웃}이/가 처음으로 성적표를 보여 줬다고 좋아했다. 우리 덕분이라는데 나는 저번에 케이크를 내놓고 얘기를 들은 것밖에 없다.', place: 'living', who: 'moms', face: 'home', run: 'talk', emote: '♪' },
  ],
  // ── 중2 ──
  'b-fit': [
    { t: '현관 문틀에 키 눈금이 또 하나 생겼다. {아이}이/가 혼자 잰 건데 저번 눈금하고 거의 똑같다. 요즘 키가 안 커서 신경이 쓰이는 모양이다.', place: 'moments2:9', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 우유를 반 컵만 따랐다. 더 크면 교복을 또 사야 되지 않냐고 했다. 내가 한 말을 마음에 두고 있었구나 싶어 얼른 컵을 채워 줬다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest' },
  ],
  'b-range': [
    { t: '중간고사가 끝났는데 내신 대비반에서 기말 대비는 오늘부터라고 문자가 왔다. 또 12만 원이다. 안 보내자니 불안해서 이번에도 냈다.', place: 'desk', who: 'me', face: 'uneasy', run: 'phone', emote: '돈', w: 4 },
    {
      t: '{아이}이/가 학원 옆자리 애 공책을 빌려 왔다. 학원을 열흘 쉰 사이에 두 단원이나 나갔단다. 글씨를 못 알아보겠다고 투덜대면서도 주말 내내 베꼈다.', place: 'desk', who: 'child', face: 'uneasy', run: 'write', emote: '땀', w: 4,
      slip: { t: '{아이}이/가 학교 프린트를 또 학원 사물함에 두고 왔다. 중간고사 때도 그래서 {친구} 걸 밤새 베꼈다. 수행평가가 내일이라 밤에 같이 찾으러 갔다.', place: 'desk', who: 'child', face: 'sulky', run: 'walk', emote: '땀', w: 4 },
    },
    { t: '{아이}이/가 학교 수업 시간에 학원 숙제를 하던 버릇을 고쳤다. 이번에는 학원에서 숙제를 안 해 온다고 전화가 왔다. 그래도 학교 선생님은 좋아하신다.', place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '?' },
  ],
  'b-range-self': [
    { t: '중간고사가 끝났는데 {아이} 계획표에는 못 한 칸이 네 개나 남았다. {아이}이/가 ‘중간’을 ‘기말’로 고쳐 쓰더니, 색칠은 다시 안 해도 된다며 좋아했다.', place: 'desk', who: 'child', face: 'giggle', run: 'write', emote: '♪', w: 4 },
    { t: '내가 치운 시험 계획표를 {아이}이/가 재활용 상자에서 도로 꺼내 왔다. 이번에는 색칠은 빼고 할 일만 적고 있길래 그냥 두고 보기로 했다.', place: 'desk', who: 'me', face: 'sulky', run: 'write', emote: '욱' },
    { t: '저녁을 먹고 누우려는데 {아이}이/가 내 운동화를 들고 왔다. 매일 걷겠다던 내가 3일이나 안 나갔기 때문이다. 같이 가자고 했더니 {아이}은/는 소파에 누웠다.', place: 'door', who: 'me', face: 'giggle', run: 'rest', emote: '땀', w: 4 },
  ],
  'b-parents': [
    { t: '{아이}한테 올 때 우유 좀 사 오라고 카톡을 보냈더니 하트만 하나 왔다. 어버이날에 내가 하트를 잔뜩 보낸 뒤로 이런다. 우유는 안 사 왔다.', place: 'chat', who: 'me', face: 'giggle', run: 'phone', emote: '♥' },
    { t: '서랍에 둔 작년 어버이날 카네이션을 꺼내 식탁에 세웠다. {아이}이/가 보더니 그건 학교 숙제였다고 또 말했다. 그러거나 말거나 나는 계속 세워 둘 거다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'rest', emote: '...' },
    { t: '{아이}한테 사랑한다는 카톡을 받은 {짝}이/가 그걸 휴대폰 첫 화면으로 해 놓고 회사에서도 자랑했다. {아이}은/는 창피하다며 요즘 꼭 필요한 말만 보낸다.', place: 'living', who: 'partner', face: 'shy', run: 'phone', emote: '♪', light: 'night' },
  ],
  'f-bowls': [
    { t: '엘리베이터에서 만난 {이웃} 엄마가 이제 차에서 김밥 대신 밥을 먹인다며 보온 도시락을 보여 줬다. 뒤에 선 {이웃}이/가 기운이 없어 보여서 안쓰러웠다.', place: 'elevator', who: 'rival', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{이웃}이/가 또 저녁을 먹으러 왔다. 이번에는 {이웃} 엄마가 7시 전에만 보내 달라고 먼저 전화를 했다. 급하게 먹다 체할까 봐 밥을 미리 차려 뒀다.', place: 'dinner', who: 'rival', face: 'home', run: 'rest', emote: '땀' },
    {
      t: '{이웃}이/가 학원을 빠지고 우리 집에 와 있었는데, 내가 {이웃} 엄마한테 못 봤다고 해 버렸다. 정말이냐고 또 묻는데 이제 와서 사실대로 말하기도 그렇다.', place: 'elevator', who: 'moms', face: 'uneasy', run: 'rest', emote: '땀',
      slip: { t: '{이웃} 엄마가 내 글에만 답을 안 한다. {이웃}이/가 우리 집에 있는데도 내가 못 봤다고 거짓말한 게 들통난 뒤로 그런다. 먼저 사과를 해야 할 것 같다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '짜증+1' },
    },
  ],
  'b-summer-off': [
    { t: '{아이} 수학 문제집을 털었더니 동해 모래가 나왔다. 놀러 가느라 빠진 수업을 채우려고 토요일마다 학원에 간다. 그래도 바다 얘기를 하면 신이 난다.', place: 'desk', who: 'me', face: 'sleepy', run: 'write' },
    { t: '계곡까지 하루에 일곱 시간 반을 운전한 뒤로 {짝}이/가 허리가 아프다고 한다. {아이}은/는 또 가자고 조르는데, 내년에는 가까운 데로 알아봐야겠다.', place: 'living', who: 'family', face: 'giggle', run: 'rest', emote: '땀', fx: '짝체력-1' },
    { t: '{친구}이/가 제주도에 다녀와서 준 초콜릿을 {아이}이/가 셋으로 잘라 우리도 줬다. 내년 여름에는 하루라도 어디 데려가야겠다.', place: 'living', who: 'family', face: 'home', run: 'rest', emote: '...' },
  ],
  'b-blue': [
    { t: '{아이}이/가 밤 열한 시마다 폰을 내놓는다. 그걸 내 머리맡에 뒀더니 새벽 두 시까지 알림이 울려서 내가 잠을 못 잤다. 오늘부터는 끄고 받아야겠다.', place: 'living', who: 'meOnly', face: 'sleepy', run: 'phone', emote: '욱', light: 'night', fx: '체력-1' },
    { t: '“10분만 더.” {아이}이/가 밤마다 하는 말이 됐다. 아침에 깨우러 가면 폰을 쥔 채로 자고 있다. 한 번 봐주기 시작하니 끝이 없다.', place: 'room', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz' },
    null,
  ],
  'b-blue-after': [
    { t: '밤에는 온 식구 폰을 바구니에 넣어 두기로 했는데 또 비어 있었다. 내가 회사 일이라고 먼저 꺼낸 뒤로 다들 핑계를 대서, 바구니는 그냥 치웠다.', place: 'living', who: 'meOnly', face: 'startled', run: 'walk', emote: '...', light: 'night' },
    { t: '밤에 몰래 폰을 본 벌로 {아이}한테 일주일 동안 존댓말을 썼다. 벌은 끝났는데 입에 붙어서 또 “주무세요” 했다. {아이}이/가 며칠째 나를 놀린다.', place: 'living', who: 'me', face: 'giggle', run: 'talk', emote: '!', light: 'night' },
    { t: '밤마다 셋이 거실 바닥에 앉아 폰을 딱 10분만 보기로 했는데 어제는 한 시간을 봤다. 아침에 {아이}이/가 국을 뜨다 졸길래 당분간 안 하기로 했다.', place: 'kitchen', who: 'family', face: 'sleepy', run: 'doze', emote: 'zzz' },
  ],
  'b-essay': [
    { t: '{아이}이/가 자기 얘기를 쓰는 국어 숙제를 네 줄만 써서 냈다. 짧아서 점수는 깎였는데, 선생님이 ‘거울은 잘 안 본다’는 줄에 왜냐고 적어 주셔서 답을 쓰고 있다.', place: 'desk', who: 'child', face: 'focus', run: 'write', emote: '?' },
    { t: '{아이}이/가 구겨서 버렸던 글을 도로 펴서 국어 숙제로 냈더니 선생님이 솔직해서 좋다고 하셨다. 창피하다면서도 돌려받은 종이는 서랍에 잘 넣어 뒀다.', place: 'room', who: 'child', face: 'shy', run: 'down', emote: '땀' },
    null,
  ],
  'b-essay-after': [
    { t: '4교시마다 배가 고프다고 {아이}이/가 솔직하게 쓴 국어 숙제가 학교 소식지에 실렸다. {아이}은/는 창피하다고 얼른 가렸지만 나는 벌써 다 읽었다.', place: 'paper', who: 'me', face: 'shy', run: 'rest', emote: '땀' },
    {
      t: '길에서 모르는 1학년이 {아이}한테 꾸벅 인사를 했다. 방학식 날 앞에서 글 읽는 걸 봤다고 한다. {아이}은/는 모르는 척하면서 걸음만 빨라졌다.', place: 'street', who: 'me', face: 'proud', run: 'walk', emote: '♪',
      slip: { t: '{아이}이/가 방학식 발표 때 ‘본디’가 무슨 뜻이냐는 질문에 본드의 옛날 말이라고 했다. 그 뒤로 반 애들이 본드를 ‘본디’라고 부른다. {아이}도 이제는 웃는다.', place: 'living', who: 'friend', face: 'sulky', run: 'talk', emote: '욱' },
    },
  ],
  'b-hinge': [
    { t: '고친 방문이 너무 잘 닫혀서 밥 먹으라고 불러도 못 듣는다. 할 수 없이 휴대폰으로 문자를 보냈더니 바로 나왔다.', place: 'shutDoor', who: 'me', face: 'home', run: 'walk' },
    { t: '안 닫히는 방문에 {아이}이/가 압정으로 담요를 걸었다. 다 보이는 게 어지간히 싫었나 보다. 밤마다 들리던 영어 단어 소리도 이제는 안 들린다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '신뢰-1' },
    { t: '할머니 댁 화장실 문이 삐걱거리자 {아이}이/가 드라이버를 달라고 했다. 나하고 방문을 고쳐 본 뒤로 자신이 붙었다. 할머니가 만 원을 주셨다.', place: 'grandma', who: 'grandma', face: 'proud', run: 'rest', emote: '반짝', fx: '스스로+1' },
  ],
  'b-note': [
    { t: '설거지할 때마다 {아이}이/가 옆에 와서 학교 얘기를 하나씩 하고 간다. 마주 보고 앉아서 물으면 없다고 하는 애다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'rest', emote: '♪' },
    { t: '{친구} 얘기를 캐물은 다음부터 {아이}이/가 긴 얘기를 안 한다. 오늘은 3만 원이 필요한데 어디 쓰는지는 묻지 말란다. 이번에는 그냥 줬다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1' },
    { t: '반에서 {아이}한테 말을 안 하는 애가 있었다는 게 걸려서 요즘은 괜찮냐고 물었다. {아이}은/는 언제 적 얘기냐고 한다. 들은 날 바로 물어볼걸 그랬다.', place: 'kitchen', who: 'meOnly', face: 'home', run: 'talk' },
  ],
  'b-seol': [
    { t: '설에 {짝}은/는 우리가 도서관에서 처음 만났다고 하고 나는 버스라고 우겼다. 집에 와서 옛날 사진까지 꺼내 봤는데 결론은 안 났다. 간만에 둘이 오래 떠들었다.', place: 'dinner', who: 'couple', face: 'giggle', run: 'talk', emote: '♥', fx: '부부+1' },
    {
      t: '설에 먹은 소떡소떡이 생각났는지 {아이}이/가 휴게소는 또 언제 가냐고 물었다. 집에서 만들어 줬더니 떡은 다 빠졌는데 맛있다고 먹었다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'rest', emote: '땀',
      slip: { t: '설에 휴게소에서 못 산 소떡소떡을 분식집에서 팔고 있었다. {아이}한테 두 개를 사 줬더니 하나는 집에 올 때까지 아껴 뒀다가 먹었다.', place: 'snack', who: 'me', face: 'home', run: 'walk' },
    },
    { t: '설에 차에서 세 시간 동안 {아이} 머리를 받치고 있던 어깨가 아직도 아프다. {아이}이/가 파스를 붙여 주면서 다음에는 반대쪽에 앉으라고 했다.', place: 'living', who: 'me', face: 'startled', run: 'rest', emote: '!' },
  ],
  'b-run': [
    { t: '할머니가 고스톱에서 {아이}한테 잃은 3천 원을 용돈이라며 보내셨다. 다음에 올 때는 {나}한테 꼭 말하고 오라고 신신당부를 하셨다.', place: 'door', who: 'me', face: 'giggle', run: 'rest', emote: '♪' },
    { t: '할머니 반찬통 다섯 개를 {아이}이/가 갖다드리겠다고 했다. 가방에 잠옷까지 넣은 걸 보니 자고 올 생각이다. 거기가 더 편한가 싶어 좀 서운했다.', place: 'door', who: 'me', face: 'home', run: 'walk', emote: '...' },
    { t: '저녁 일곱 시가 되자 {아이}이/가 책을 탁 덮었다. 할머니 댁에 가 있을 때 공부는 일곱 시까지만 하기로 약속했다. 그 문제만 마저 풀라고 하고 싶은 걸 참았다.', place: 'desk', who: 'me', face: 'cheer', run: 'rest', emote: '땀' },
  ],
  // ── 자주 오는 고비 ──
  'h-bill-back': [
    { t: '이번 달 카드값이 4만 원밖에 안 된다고 문자가 왔다. 밀렸던 73만 원을 다 갚고 나서 처음 온 문자다. 토요일에 {아이}한테 짜장면을 사 주기로 했다.', place: 'kitchenNight', who: 'family', face: 'home', run: 'phone', fx: '부부+1', w: 4 },
    { t: '마이너스 통장에서 {아이} 운동화값이 나갔다. 카드값만 내려고 만든 통장인데 장도 그걸로 본다. {짝}이/가 잔액을 묻길래 대충 둘러댔다.', place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'talk', emote: '돈', light: 'night', w: 4 },
    { t: '{짝}이/가 서랍에 넣어 둔 카드 명세서를 {아이}이/가 본 모양이다. 저녁을 먹다가 73만 원이 뭐냐고 묻는다. 별거 아니라고 했더니 더 안 묻는데 그게 더 신경 쓰인다.', place: 'kitchenNight', who: 'couple', face: 'startled', run: 'rest', emote: '...', light: 'night', fx: '스트레스+1', w: 4 },
  ],
  'h-info-1': [
    { t: '놀이터에서 모르는 애가 나한테 심판님이라고 부르며 인사했다. 개교기념일에 {아이}하고 공 차는 걸 내가 심판 봐 준 애다. 이름을 물어보니 {아이}이/가 알려 줬다.', place: 'playground', who: 'friend', face: 'cheer', run: 'talk', emote: '♪' },
    { t: '“이날 학교 안 가는 거 알아?” {아이}이/가 물었는데 이번에도 몰랐다. 그날부터 {아이}이/가 달력에 쉬는 날마다 빨간 동그라미를 쳐 놓는다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'write', emote: '땀' },
    { t: '학교 알림이 뜨면 {이웃} 엄마가 나한테 한 번 더 보내 준다. 쉬는 날을 놓친 걸 온 반이 아는 모양이다. 고맙기는 한데 볼 때마다 창피하다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀' },
  ],
  'h-info-2': [
    { t: '설명회에서 옆자리에 앉았던 아저씨가 다음 설명회는 목요일이라고 문자를 보내셨다. 혼자 가면 어색한데 같이 갈 사람이 생겨서 잘됐다.', place: 'chat', who: 'meOnly', face: 'home', run: 'phone', fx: '정보+1' },
    { t: '이제는 안 보는 시험인 줄 모르고 문제집을 다 풀게 한 뒤로 {아이}이/가 내 말을 잘 안 믿는다. 새 문제집을 사 왔더니 이건 지금도 보는 시험이냐고 묻는다.', place: 'living', who: 'me', face: 'shy', run: 'rest', emote: '...' },
    { t: '고등학교 얘기를 꺼냈더니 {아이}이/가 그건 확실한 거냐고 묻는다. 없어진 시험을 준비시킨 뒤로 이런다. 할 말이 없어서 둘이 같이 찾아봤다.', place: 'living', who: 'me', face: 'giggle', run: 'talk', emote: '땀' },
  ],
  'h-info-3': [
    { t: '토요일 저녁, 도서관에 다녀왔다는 {아이} 바지에 개털이 붙어 있었다. 또 유기견 보호소에 갔나 보다. 모르는 척 현관에 털 떼는 테이프를 걸어 뒀다.', place: 'door', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    { t: '유기견 보호소 7번 칸 개가 이번에는 내 신발에 코를 댔다. {아이}이/가 나를 보고 웃었다. 집에 와서 보니 바지가 온통 개털이라 다음에는 헌 바지를 입어야겠다.', place: 'riverBike', who: 'me', face: 'home', run: 'rest', emote: '♥' },
    { t: '국어 선생님이 {아이}한테 보호소 개 이야기를 더 길게 써 보라고 하셨다. 보고 와서 쓰겠다며 평일인데도 보호소에 갔다. 숙제라니 보내 줬다.', place: 'door', who: 'child', face: 'focus', run: 'walk', emote: '!' },
  ],
  'h-answer': [
    { t: '{아이}이/가 {친구} 숙제를 베껴 낸 게 학원에서 들통났다. 둘이 남아서 서른 문제를 다시 풀고 왔다. 손목이 아프다는데 편은 안 들어 줬다.', place: 'academy', who: 'friend', face: 'shy', run: 'write', emote: '땀', fx: '스트레스+1' },
    { t: '요즘은 {아이}이/가 {친구}과/와 전화를 켜 놓고 숙제를 한다. 답지는 두 집 다 치웠다. 떠드는 게 반이라 더 오래 걸리지만 베끼는 것보다는 낫다.', place: 'desk', who: 'me', face: 'focus', run: 'write', light: 'night' },
    { t: '{아이}이/가 숙제 스물다섯 문제를 혼자 풀어서 여덟 개를 틀렸다. 학원 최 실장은 숙제를 줄여서 그렇다는데, 나는 이번에는 안 베끼고 풀었다는 게 더 반갑다.', place: 'desk', who: 'me', face: 'quiet', run: 'phone', emote: '...' },
  ],
  'h-cup': [
    { t: '회의가 저녁 여섯 시로 잡혀서 늦는다고 전화하니 {아이}이/가 찌개를 데워 놓겠다고 했다. 고맙기는 한데 회의 내내 가스 불이 걱정됐다.', place: 'office', who: 'boss', face: 'uneasy', run: 'phone', emote: '땀' },
    { t: '반찬 가게에 {아이}만 보내다가 처음으로 같이 가 봤다. 사장님이 얼굴 한번 보고 싶었다고 하시는데 좀 민망했다. 다음 달부터는 내가 찾아와야겠다.', place: 'works:5', who: 'child', face: 'shy', run: 'walk', emote: '...' },
    { t: '야근하고 오니 {아이}이/가 밥을 3인분 해 놨다. 반찬이 없어서 계란만 부쳐 먹었다. 늦게 들어온 게 미안하면서도 밥이 잘 넘어갔다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', fx: '스스로+1' },
  ],
  'h-home': [
    { t: '집을 나갔다 온 {아이}이/가 상담을 받는다. 집에 오니 뭐가 제일 좋으냐고 선생님이 물으시니 밥이라고 했다. 왜 나갔는지는 아직 말을 안 해서 더 기다리기로 했다.', place: 'counsel', who: 'teacher', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 방문을 세게 닫으려다 손으로 잡았다. 나도 하려던 말을 삼켰다. {아이}이/가 집을 나갔다 온 뒤로 “나가”라는 말은 안 쓰기로 했다.', place: 'shutDoor', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    { t: '밤 열 시에 {아이}이/가 늦는다고 문자를 보냈다. 전화는 켜 놨는데 어디냐고 물어도 답이 없었다. 열한 시 반에 들어오는 소리를 듣고서야 누웠다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', light: 'night', fx: '체력-1' },
  ],
  'h-full': [
    { t: '학원 하나를 끊고 나서 일주일에 하루는 {아이}이/가 식탁에서 저녁을 먹는다. 오랜만에 국을 끓였더니 간이 안 맞는데도 다 먹었다.', place: 'dinner', who: 'me', face: 'home', run: 'rest' },
    { t: '{아이} 방에 붙인 색깔 시간표는 벌써 반도 못 지킨다. 밀린 걸 다음 날로 옮기다 보니 쉬는 시간이 제일 먼저 없어졌다. 괜히 붙여 줬나 싶다.', place: 'desk', who: 'child', face: 'sleepy', run: 'write', emote: '...', fx: '스트레스+1' },
    { t: '학원에 갈 때마다 {아이}이/가 오늘도 그냥 집에 가면 안 되냐고 묻는다. 한 번 학원을 빼 준 뒤로 이런다. 오늘은 도착하고도 안 내려서 애를 먹었다.', place: 'carFront', who: 'me', face: 'sulky', run: 'ride', emote: '...' },
  ],
  'h-burnout': [
    { t: '{아이}이/가 부엌에 나와서 계란을 부쳤다. 상담을 다니고 나서 뭘 하겠다고 한 건 처음이다. 껍데기가 씹혔지만 맛있다고 다 먹었다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', fx: '의욕+1', w: 6 },
    {
      t: '힘들어하는 걸 시험까지만 버티게 했는데, 시험이 끝나도 {아이}은/는 책가방을 안 연다. 불을 끄고 자지도 않으면서 누워만 있다. 덜컥 겁이 났다.', place: 'room', who: 'me', face: 'quiet', run: 'down', emote: '...', light: 'night', fx: '의욕-2', w: 3,
      slip: { t: '{아이}을/를 데리고 병원에 두 번째로 갔다. 의사 선생님이 집에서는 시험 얘기를 하지 말라고 하셨다. 오는 길에 다른 얘기를 꺼내려니 그것도 어려웠다.', place: 'carBack', who: 'child', face: 'quiet', run: 'ride', emote: '...', w: 3 },
    },
    { t: '{아이}이랑/랑 저녁마다 걷는데 비가 와서 오늘은 쉬자고 했다. 그런데 {아이}이/가 우산 두 개를 들고 서 있었다. 걷는 시간을 기다린 것 같아서 한 바퀴 더 돌았다.', place: 'umbrella', who: 'me', face: 'quiet', run: 'walk', light: 'rain' },
  ],
  'h-doze': [
    { t: '버스로 다니면서 {아이}도 나도 서서 조는 게 늘었다. 어제는 내릴 데를 지나쳐서 두 정거장을 걸어왔다. 그래도 졸면서 운전하는 것보다는 낫다.', place: 'busStop', who: 'me', face: 'sleepy', run: 'doze', emote: 'zzz', light: 'night' },
    {
      t: '내가 졸다가 차를 박고 물어 준 40만 원이 뭐냐고 {짝}이/가 물어서 회사 경조사비라고 둘러댔다. 다 아는 {아이}이/가 옆에 있어서 얼굴이 화끈거렸다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '...', fx: '신뢰-1',
      slip: { t: '내가 졸다가 차를 박은 뒤로 {짝}이/가 차 키를 갖고 있다. 아침마다 몇 시간 잤냐고 묻고 여섯 시간이 안 되면 안 준다. 오늘은 버스를 탔다.', place: 'door', who: 'couple', face: 'uneasy', run: 'walk', emote: '땀' },
    },
    { t: '내가 졸다가 차를 박은 뒤로 운전은 {짝}이/가 다 한다. 피곤했는지 저녁을 먹다가 졸길래, 미안해서 설거지는 내가 하고 {짝}을/를 먼저 눕혔다.', place: 'kitchenNight', who: 'family', face: 'sleepy', run: 'doze', emote: 'zzz', light: 'night', fx: '짝체력-1' },
  ],
  'h-shingles': [
    { t: '대상포진으로 쉬던 {짝}이/가 등이 아직 따끔거린다면서 가방을 앞으로 메고 출근했다. 하루만 더 쉬라고 해도 안 듣는다. 저녁에는 집안일에 손도 못 대게 했다.', place: 'door', who: 'couple', face: 'home', run: 'walk', emote: '땀' },
    {
      t: '{짝}이/가 대상포진인데도 출근해서 더 받아 온 30만 원을 식탁에 내놓았다. 등이 아파 의자에 기대지도 못하는 걸 보니 그 돈을 쓰기가 미안하다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '부부-1',
      slip: { t: '대상포진으로 입원했던 {짝}이/가 월요일부터 출근하겠다고 해서 {아이}까지 나서서 말렸다. 처음부터 쉬게 했으면 이렇게까지 심해지지는 않았다.', place: 'living', who: 'couple', face: 'quiet', run: 'sleep', emote: '...', light: 'night' },
    },
    { t: '대상포진으로 아팠던 {짝}은/는 거의 나았는데, 대신 하던 분리수거를 {아이}이/가 안 넘겨준다. 기특하기는 한데 그사이 문제집이 2주나 밀렸다.', place: 'kitchen', who: 'partner', face: 'proud', run: 'walk', emote: '♪' },
  ],
  // 약만 받고 학원에 보낸 일이 틀어지면 다음 달에 h-burnout 이 바로 오니 slip 을 쓰지 않는다.
  'h-hair': [
    { t: '머리카락이 빠졌던 {아이} 뒷머리에 약을 발라 주는데 까슬한 게 만져졌다. 새로 난 머리카락이다. 사진을 찍어 보여 줬더니 {아이}도 좋아했다.', place: 'room', who: 'me', face: 'home', run: 'rest', fx: '스트레스-1', w: 5 },
    { t: '{아이}이/가 머리카락 빠진 데를 가리던 모자를 {친구}네 집에 벗어 놓고 왔다. 찾으러 가자니까 없어도 된단다. 신경을 덜 쓰는 것 같아 다행이다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
    { t: '{아이}은/는 머리카락 빠진 걸 가리느라 학원에서 맨 뒷자리에만 앉는다. 밥 먹을 때도 모자를 안 벗는데, 피부과 약은 뜯지도 않아서 걱정이다.', place: 'academy', who: 'child', face: 'quiet', run: 'write', emote: '...', fx: '스트레스+1' },
  ],
  'h-big-teeth': [
    { t: '{아이} 반에서 교정기를 낀 애들이 우리 집에서 저녁을 먹었다. 고기를 잘게 썰어 줬더니 다 먹고, 욕실에 줄을 서서 이까지 닦고 갔다. 똑같은 걸 끼고 있으니 금방 친해졌나 보다.', place: 'living', who: 'friend', face: 'giggle', run: 'cheer', emote: '♪' },
    { t: '대학 병원에 교정하러 가는 날을 {아이}이/가 나보다 먼저 챙긴다. 대기실에서 만난 애하고 친해졌단다. 멀다고 투덜댈 줄 알았는데 다행이다.', place: 'hospital', who: 'child', face: 'focus', run: 'write' },
    { t: '{아이}이/가 자기가 내기로 한 교정값 270만 원을 모으겠다며 설거지 한 번에 얼마냐고 물었다. {짝}이/가 3천 원이라고 하니까 한숨을 쉬었다.', place: 'kitchenNight', who: 'family', face: 'focus', run: 'write', emote: '돈' },
  ],
  'h-big-deposit': [
    { t: '화장실 불이 나가서 전화했더니 집주인이 그날 저녁에 오셨다. 보증금 천만 원을 올려 준 뒤로 전화를 바로 받으신다. 전구값은 우리가 냈다.', place: 'living', who: 'landlord', face: 'home', run: 'rest' },
    { t: '보증금 대신 다달이 내기로 한 5만 원이 처음 빠져나갔다. 앞으로 스물세 번 남았다. 큰돈은 아니어도 달마다 나간다고 생각하니 아깝다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'write', emote: '돈', light: 'night', w: 4 },
    {
      t: '집주인 전화에 가슴이 철렁했는데 보증금 얘기가 아니었다. 손주가 학원을 또 그만뒀다며 {아이}은/는 어디 다니냐고 한 시간을 물으셨다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀',
      slip: { t: '보증금 천만 원을 보낸 다음 날, 집주인한테서 과일 잘 먹었고 미안하다고 문자가 왔다. 사정은 알겠는데 통장을 보면 속이 쓰리다.', place: 'door', who: 'couple', face: 'quiet', run: 'rest', emote: '...' },
    },
  ],
  'h-evict': [
    { t: '월세가 싼 집은 방이 하나 적다. {짝}이/가 {아이} 이삿짐은 안방에 넣자고 했다. 우리는 거실에서 자면 된다고 했지만 둘 다 마음이 무거웠다.', place: 'moving', who: 'family', face: 'quiet', run: 'walk', emote: '...' },
    { t: '할머니가 다리가 아프다며 경로당 여행에 안 가셨다. 우리 밀린 월세 내라고 통장을 다 주셔서 그런 것 같다. {아이}도 눈치챘는지 자주 전화를 건다.', place: 'grandma', who: 'grandma', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 가스비를 아낀다고 찬물로 머리를 감았다. 월세 밀린 얘기를 들었나 보다. 집주인하고 약속한 두 달이 얼마 안 남았다.', place: 'living', who: 'me', face: 'quiet', run: 'walk', emote: '...', fx: '스트레스+1' },
  ],
  'h-teeth': [
    { t: '이를 심은 할머니가 죽만 드신다고 전화하셨다. 그래도 {아이}한테 갈비를 사 주신다고 세 달 뒤 토요일로 벌써 예약까지 해 놓으셨다.', place: 'living', who: 'meOnly', face: 'home', run: 'phone' },
    { t: '할머니 댁 냉동실에 내가 만든 갈비찜이 그대로 있었다. 아까워서 안 드셨다는데 이가 아파서 못 드신 것 같다. 잘게 잘라 드려도 국물만 드셨다.', place: 'grandma', who: 'grandma', face: 'quiet', run: 'rest', emote: '...' },
    { t: '할머니가 한쪽으로만 씹었더니 턱이 아프다고 하신다. 빠진 이를 마저 심으면 얼마냐고 {아이}이/가 물으니 말을 돌리셨다. 돈 걱정을 하시는 것 같다.', place: 'grandma', who: 'grandma', face: 'uneasy', run: 'talk', emote: '...' },
  ],
  'h-us-1': [
    { t: '화요일마다 {짝}과/와 영어 교실에 나란히 앉는다. {짝}이/가 나보다 훨씬 잘한다. 집에 오면 {아이}이/가 둘 다 숙제했냐고 묻는다.', place: 'academy', who: 'couple', face: 'focus', run: 'write', emote: '땀' },
    { t: '{짝}이/가 영어 공책을 이제 안 보여 준다. {아이}이/가 뭐 배우냐고 물으니 비밀이라고만 했다. 나 들으라고 하는 말 같아서 서운했다.', place: 'dinner', who: 'family', face: 'quiet', run: 'talk', emote: '...', fx: '부부-1' },
    {
      t: '{짝}이/가 영어 공책에 토요일 세 시에 공원에 가자고 써서 식탁에 펴 놨다. 이번에는 숙제가 아니란다. 나도 그 밑에 좋다고 영어로 썼다.', place: 'kitchenNight', who: 'couple', face: 'shy', run: 'write', emote: '♥', fx: '부부+1',
      slip: { t: '{짝} 영어 공책에 ‘그 사람은 금방 온다고 했다. 밤 열 시에 왔다.’라고 쓰여 있었다. 내 얘기다. 미안한데 이번 토요일도 출근이다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '부부-1' },
    },
  ],
  'h-us-2': [
    { t: '{짝}이/가 혼자 맞춘 안경은 회사에서 쓰고, 나하고 고른 건 집에서만 쓴다. 회사에는 봐 줄 사람이 없단다. 그 말에 기분이 좋아졌다.', if: (s) => !on(s, 'jobless'), place: 'living', who: 'couple', face: 'shy', run: 'talk', emote: '♥', fx: '부부+1' },
    { t: '{짝}이/가 머리를 자르고 왔는데 {아이}이/가 뒤에서 눈짓을 해 줘서 알았다. 얼른 잘 어울린다고 했지만 {짝}은/는 벌써 토라진 눈치였다.', place: 'door', who: 'family', face: 'uneasy', run: 'talk', emote: '땀', fx: '부부-1' },
    { t: '밤에는 내가 운전한다. {짝} 안경을 써 보고 나니 차선이 안 보인다던 말이 이해가 됐다. 엄살인 줄 알고 넘길 일이 아니었다.', place: 'wayHome', who: 'couple', face: 'sleepy', run: 'ride', light: 'night' },
  ],
  // ── 중3과 고등학교 ──
  'f-anniversary': [
    { t: '결혼기념일 축하 문자를 보냈던 보험 회사가 이번에는 보험료를 빼 갔다고 문자를 보냈다. {짝} 것이 더 비싸길래 밤에 둘이 앉아 약관을 읽어 봤다.', place: 'living', who: 'couple', face: 'focus', run: 'phone', emote: '돈', light: 'night' },
    { t: '{짝}과/와 분리수거를 하러 나갔다가 결혼기념일에 케이크를 샀던 편의점에 또 들렀다. 이번에는 아이스크림을 하나씩 먹으면서 들어왔다.', place: 'store', who: 'couple', face: 'shy', run: 'walk', emote: '♪', fx: '부부+1' },
    { t: '보험 회사가 결혼기념일을 축하한다고 보낸 문자가 {짝} 폰에도 있었다. {짝}도 알면서 아무 말을 안 한 거다. 서운한데 나도 그랬으니 따질 수가 없다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'walk', emote: '...', fx: '부부-1' },
  ],
  'c-movies': [
    { t: '학교에서 앞부분만 보던 영화를 {아이}이/가 집에서 끝까지 봤다. 결말을 미리 찾아봐서 다 아는데도 무서운 장면에서는 내 팔을 꼭 잡았다.', place: 'living', who: 'me', face: 'startled', run: 'rest', emote: '!', light: 'night' },
    { t: '{아이}이/가 학교에서 틀어 준 영화 결말을 단톡방에 물었더니, 네가 문제집 푼다고 불을 켜서 우리도 못 봤다는 답이 왔다. 애들한테 많이 미안해했다.', place: 'chat', who: 'child', face: 'sulky', run: 'phone', emote: '...', fx: '친구-1' },
  ],
  'f-comfy': [
    { t: '{아이}이/가 비빔면을 먹다가, 좋아하던 {그애}한테 편한 친구라는 말을 들었다고 털어놨었다. 그 뒤로 비빔면을 안 먹는다. 그때 생각이 나나 보다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 또 설거지를 하겠다고 했다. {그애}을/를 만나고 온 날에만 그런다. 무슨 일 있었는지 궁금한데 먼저 말할 때까지 기다리려고 한다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
    { t: '“고2 때 차여서 버스에서 우셨다면서요?” 놀러 온 {친구}이/가 나한테 물었다. {아이}이/가 내 얘기를 다 한 거다. 하필 {짝}도 듣고 있어서 진땀이 났다.', place: 'living', who: 'friend', face: 'giggle', run: 'talk', emote: '땀' },
  ],
  'c-noise': [
    { t: '아랫집 고3이 수능을 다 봤으니 이제 방에서 뛰어도 되는데, {아이}은/는 계속 놀이터로 줄넘기를 하러 간다. {친구}과/와 놀고만 오는 것 같기도 하다.', place: 'door', who: 'me', face: 'cheer', run: 'walk', emote: '♪' },
    { t: '아랫집 수능이 끝났는데 {짝}은/는 아직도 까치발로 걷는다. 열흘을 그랬더니 종아리가 뭉쳤단다. {아이}은/는 벌써 방에서 줄넘기를 뛴다.', place: 'living', who: 'family', face: 'giggle', run: 'walk', emote: '땀' },
  ],
  'c-fail': [
    { t: '이번에는 {아이}이/가 먼저 국밥집에 가자고 했다. 고등학교에 떨어지고 나서 갔던 그 집이다. 면접 얘기도 먼저 꺼내는데 이제는 웃으면서 한다.', place: 'snack', who: 'me', face: 'home', run: 'talk' },
    { t: '자리가 남은 고등학교에 전화해 본 뒤로 내가 통화만 하면 {아이}이/가 방에서 나와 본다. 보험 회사라고 했더니 도로 들어갔다. 이제 그만 알아봐야겠다.', place: 'hallway', who: 'me', face: 'uneasy', run: 'phone', emote: '...', if: (s) => s.turn < 84 },
    { t: '떨어지고 시작한 고등학교 수학 문제집에 {아이}이/가 모르는 문제마다 별표를 쳐 놨다. 푼 문제보다 별표가 더 많다. 그래도 그만하자는 말은 안 한다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
  ],
  // 첫 등록금을 낸 뒤. 자사고, 외고, 예고와 체고가 따로 있다.
  'c-pass': [
    { t: '등록금 때문에 끊은 학원에서 또 문자가 왔다. 다시 오면 교재비를 빼 준단다. {아이}한테 보여 줬더니 거기 교재가 제일 무거웠다며 웃는다.', place: 'chat', who: 'child', face: 'giggle', run: 'phone' },
    { t: '자사고 예비 소집에 다녀오는 버스에서 {아이}이/가 영어 단어장을 꺼냈다. 옆자리 애도 단어장을 보고 있었다. 벌써 시작이구나 싶어 긴장됐다.', place: 'busStop', who: 'mate', face: 'focus', run: 'rest', if: (s) => s.turn < 84 },
    { t: '등록금을 보태 주신 할머니께 {아이}이/가 합격증을 들고 갔다. 할머니는 글자가 작다며 소리 내서 읽으라고 하셨다. {아이}은/는 두 번을 읽었다.', place: 'grandma', who: 'grandma', face: 'shy', run: 'talk' },
  ],
  'c-pass-lang': [
    { t: '등록금 때문에 학원을 하나 끊은 {아이}이/가 그 시간에 중국 드라마를 본다. 외고에 가서 배울 말이니 공부라고 우긴다. 내가 보기에는 자막만 읽는다.', place: 'living', who: 'child', face: 'focus', run: 'rest', if: (s) => s.turn < 84 },
    { t: '외고 예비 소집에 갔더니 벌써 영어로 떠드는 애들이 있더란다. {아이}은/는 화장실이 어디냐고만 물어보고 왔다. 그것도 우리말로 물었다고 한다.', place: 'hallway', who: 'mate', face: 'shy', run: 'walk', emote: '땀', if: (s) => s.turn < 84 },
    { t: '등록금을 보태 주신 할머니가 {아이}한테 외국 말을 한마디만 해 보라고 하셨다. {아이}이/가 “니하오” 했더니 그건 나도 안다고 하셨다.', place: 'grandma', who: 'grandma', face: 'giggle', run: 'talk' },
  ],
  'c-pass-art': [
    {
      t: (s) => '등록금 때문에 학원을 하나 끊었더니 {아이}이/가 그 시간에 ' + ['그림만 그린다', '연습만 한다', '줄넘기만 한다'][artOf(s)] + '. 아직 입학도 안 했다. 수학은 언제 할 거냐고 물으려다가 방학이라 그냥 뒀다.',
      place: 'room', who: 'child', face: 'focus', run: 'write', if: (s) => s.turn < 84,
    },
    {
      t: (s) => '첫 등록금을 내고 나니 준비물 목록이 왔다. ' + ['붓만 여덟 가지다', '보면대부터 검은 옷까지 열 가지다', '운동화만 세 켤레다'][artOf(s)] + '. {아이}은/는 집에 있는 걸로 된다는데 적어 보니 반은 새로 사야 한다.',
      place: 'paper', who: 'me', face: 'uneasy', run: 'rest', emote: '돈',
    },
    {
      t: (s) =>
        '등록금을 보태 주신 할머니께 {아이}이/가 ' +
        ['할머니 얼굴을 그려서 보냈다. 할머니는 주름을 너무 많이 그렸다고', '한 곡을 녹음해서 보냈다. 할머니는 소리가 작다고', '체육복 입은 사진을 보냈다. 할머니는 살이 빠졌다고'][artOf(s)] +
        ' 하시면서도 경로당에 다 보여 주셨단다.',
      place: 'chat', who: 'child', face: 'proud', run: 'phone',
    },
  ],
  'c-vac2': [
    { t: '수학 시간에 옆자리 애가 대신 물어봐 달라고 해서 {아이}이/가 손을 들었다가 앞에 나가서 풀게 됐다. 저녁에 와서 다시는 대신 안 물어봐 준다고 씩씩거렸다.', place: 'classroom', who: 'teacher', face: 'startled', run: 'rest', emote: '땀' },
    { t: '토요일 아침에 {아이}이/가 수학책을 먼저 펴 놨다. 이번 단원은 나도 몰라서 거꾸로 {아이}이/가 나한테 설명해 줬다.', place: 'kitchen', who: 'me', face: 'focus', run: 'write' },
  ],
  'c-noise2': [
    { t: '아랫집 대학생이 {아이} 수학 과외 선생님이다. 밤에 쿵쿵 소리가 나면 숙제 다 했냐고 문자를 보낸다. {아이}은/는 요즘 화장실도 살살 걸어간다.', place: 'room', who: 'child', face: 'sleepy', run: 'down', emote: '땀', light: 'night' },
    { t: '아랫집 대학생이 시험 기간이니 조용히 해 달라는 종이를 엘리베이터에 붙였다. {아이}은/는 오늘부터 놀이터에 내려가서 줄넘기를 한다.', place: 'elevator', who: 'child', face: 'home', run: 'walk' },
  ],
  'c-fakephone': [
    { t: '{아이}이/가 학교에 대신 낸 헌 폰에 앞니 빠진 어릴 때 사진이 있었다. 반 애들이 그걸 보고 자꾸 앞니만 쳐다봐서, 멀쩡한데도 치과에 가자고 한다.', place: 'living', who: 'me', face: 'uneasy', run: 'talk', emote: '...', fx: '스트레스+1' },
    {
      t: '{아이}이/가 내 헌 폰에서 앞니 빠진 어릴 때 사진을 지우려다가 비밀번호를 열 번 틀려서 폰이 잠겼다. 어차피 안 쓰는 폰이라 서랍에 도로 넣었다.', place: 'living', who: 'me', face: 'sulky', run: 'phone', emote: '욱',
      slip: { t: '학교에 자기 폰 대신 내 헌 폰을 낸 걸 들킨 뒤로 담임 선생님이 아침마다 {아이} 폰만 켜 보신다. 창피해 죽겠다는데, 자기가 한 짓이라 뭐라고도 못 한다.', place: 'classroom', who: 'teacher', face: 'shy', run: 'phone', emote: '땀' },
    },
  ],
  // 과목은 이 이야기 다음 주에 course 화면에서 정한다. 아이가 말한 과목을 골랐는지에 맞는 줄만 나온다.
  'c-subject': [
    { if: (s) => menus[s.subjects.at(-1)]?.field === mainTrack(s), t: '{아이}이/가 고른 과목이 사람이 모자라서 없어질 뻔했다. 쉬는 시간마다 옆 반을 돌며 네 명을 데려왔단다. 그렇게까지 듣고 싶어 하는 줄 몰랐다.', place: 'hallway', who: 'mate', face: 'proud', run: 'talk', emote: '반짝' },
    { if: (s) => menus[s.subjects.at(-1)]?.field !== mainTrack(s), t: '{아이}이/가 2학년 과목을 듣는 사람이 제일 많은 걸로만 채워서 냈다. 재밌겠다던 과목은 지우고 없었다. 내가 너무 겁을 줬나 싶다.', place: 'paper', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '의욕-1' },
    { t: '2학년 과목을 고를 때 그걸로 뭐가 되냐고 물었더니 그 뒤로 {아이}이/가 밤마다 대학 학과를 찾아본다. 잔소리로 들은 줄 알았는데 마음에 두고 있었나 보다.', place: 'shutDoor', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀' },
  ],
  'c-mock': [
    { t: '할머니는 {아이}이/가 전국 1등인 줄 아신다. 친구분 손주한테 수학을 가르쳐 주라고 문제집까지 보내셨다. {아이}은/는 답지부터 사러 나갔다.', place: 'door', who: 'child', face: 'uneasy', run: 'walk', emote: '땀' },
    { t: '내가 {아이} 등급을 사실대로 쓴 뒤로 {짝}은/는 가족 단톡방에 글을 안 올린다. 할머니만 애 밥은 잘 먹냐고 꼬박꼬박 물으신다.', place: 'chat', who: 'couple', face: 'quiet', run: 'phone', emote: '...' },
  ],
  'c-math': [
    { t: '하루에 하나만 푸는 수학 문제를 이틀째 붙들고 있던 {아이}이/가, 밥을 먹다가 알았다며 방으로 뛰어갔다. 국은 다 식었지만 보기 좋았다.', place: 'dinner', who: 'child', face: 'focus', run: 'walk', emote: '!' },
    { t: '{아이}이/가 다 푼 국어 문제집이 벌써 두 권째다. 수학 문제집은 책장 맨 아래에 있다. {짝}은/는 수학을 안 보는 대학을 아직 찾고 있다.', place: 'desk', who: 'partner', face: 'proud', run: 'write' },
    { t: '{아이}이/가 수학 문제를 들고 왔는데 나도 {짝}도 못 풀었다. 나는 고1 때 수학을 버린 사람이다. 셋이 인강을 켜고 같이 들었다.', place: 'desk', who: 'partner', face: 'focus', run: 'write', emote: '땀' },
  ],
  'd-winter-home': [
    { t: '{아이}이/가 독서실에서 오늘은 네 시간 했다고 문자를 보냈다. 저번보다 한 시간 늘었다. 휴게실 애들하고 컵라면 먹는 사진도 같이 왔다.', place: 'studyCafe', who: 'friend', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '독서실에 간식을 맡기러 갔더니 총무님이 요즘은 {아이}이/가 휴게실에 잘 안 온다고 했다. 기특해서 초코바를 하나 더 넣었다.', place: 'studyCafe', who: 'meOnly', face: 'home', run: 'walk' },
    { t: '독서실을 네 시간으로 줄였더니 {아이}이/가 집에 와서 저녁잠을 자고 새벽 두 시까지 안 잔다. 라면까지 끓여 주느라 나도 못 자고 있다.', place: 'kitchenNight', who: 'me', face: 'home', run: 'rest', emote: '땀', light: 'night' },
  ],
  // ── 고3 ──
  'd-june': [
    { t: '{아이}이/가 6월 모의고사 성적표를 내밀었다. 제목만 읽고 찍었다던 국어 지문 두 개가 다 틀려 있었다. 장어를 구워 달라는데 비싸서 고등어를 구워 줬다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '...', w: 4 },
    { t: '아침에 나가면서 {아이}이/가 8월 모의고사 날에도 장어 먹냐고 물었다. 6월 모의고사 날 구워 준 게 좋았나 보다. 장어값을 좀 모아 놔야겠다.', place: 'door', who: 'child', face: 'startled', run: 'walk', emote: '땀' },
    { t: '{아이}이/가 틀린 문제를 물어보러 왔다가 밥상이 차려진 걸 보고 돌아섰다. 6월에 내가 밥 먹는데 시험지를 펴 놓고 본 게 어지간히 싫었나 보다.', place: 'kitchenNight', who: 'me', face: 'sulky', run: 'walk', emote: '돈' },
  ],
  'd-selfworth': [
    { t: '현관문을 열자마자 {아이}이/가 허리 또 아프냐고 물었다. 파스 냄새가 난다고 한다. 장바구니도 {아이}이/가 뺏어 들고 갔다.', place: 'door', who: 'me', face: 'home', run: 'walk', emote: '♥' },
    { t: '{아이} 필통에서 내가 써 준 ‘잘하는 것 여섯 개’가 나왔다. 접힌 데가 벌써 다 해졌다. 여태 갖고 다닐 줄 알았으면 좀 정성껏 써 줄 걸 그랬다.', place: 'desk', who: 'meOnly', face: 'home', run: 'rest', emote: '♥', fx: '의욕+1' },
    { t: '{아이}이/가 라면을 제일 잘 끓인다고 칭찬한 뒤로 {짝}이/가 자꾸 끓여 달라고 한다. {아이}은/는 이번 주만 세 번째라고 투덜거리면서 일어났다.', place: 'kitchenNight', who: 'partner', face: 'sulky', run: 'walk', emote: '땀' },
  ],
  'd-pill': [
    null,
    { t: '저녁 공부를 하나 뺐더니 {아이}이/가 열한 시에 자고 아침밥을 먹는다. 다른 애들은 두 시에 잔다는데, 우리 애만 재워도 되나 불안하기는 하다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', fx: '피로-1' },
    { t: '애 잠 깨는 약 얘기에 내가 불법이라고 쓴 뒤로 단톡방이 조용하다. 나만 뺀 방이 생긴 것 같다. 그래도 2반 엄마는 약 대신 재웠다고 따로 알려 줬다.', place: 'chat', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...', fx: '짜증+1' },
  ],
  'd-susi': [
    { t: '{아이}이/가 수시 원서 마지막 칸에 넣은 대학을 “{나} 대학”이라고 부른다. 그때마다 {짝} 눈치가 보인다. 내가 너무 우겼나 싶다.', place: 'dinner', who: 'family', face: 'sulky', run: 'talk', emote: '...', fx: '부부-1' },
    { t: '수시 원서 한 장은 어려운 대학에 넣기로 한 뒤로 {짝}이/가 재수 학원비 얘기를 자꾸 꺼낸다. 밥 먹을 때마다 들으니 입맛이 떨어진다.', place: 'kitchenNight', who: 'couple', face: 'focus', run: 'rest', emote: '돈', light: 'night' },
    { t: '{아이}이/가 수시에 넣겠다는 학과를 {짝}과/와 찾아봤는데 뭘 배우는 데인지 읽어도 모르겠다. 할머니가 물으셔서 요즘 인기 있는 과라고만 말씀드렸다.', place: 'screen', who: 'couple', face: 'focus', run: 'phone', emote: '?' },
  ],
  'd-bet-july': [
    { t: '{아이}이/가 짝꿍한테 빌린 1학기 필기를 베껴 쓰느라 주말을 다 썼다. 고맙다고 치킨을 한 마리 더 사 줘야 한다길래 또 카드를 줬다.', place: 'desk', who: 'mate', face: 'shy', run: 'write', emote: '돈', fx: '현금-2' },
    {
      t: '{아이}은/는 토요일에도 진짜 수능 시간에 맞춰 여덟 시 사십 분에 모의고사를 푼다. 시끄러울까 봐 {짝}도 나도 화장실 물을 못 내린다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', emote: '땀',
      slip: { t: '{아이}이/가 {친구}한테 전화해서 2학기 시험 범위를 물었다. 5월에 안 본다고 버린 학교 시험이다. 늦었지만 다시 챙긴다니 다행이다.', place: 'desk', who: 'child', face: 'quiet', run: 'phone', emote: '...', w: 5 },
    },
  ],
  'd-youtube': [
    { t: '새벽마다 혼자 성적 올린 애들 영상을 보던 {짝}이/가 이제는 저녁에 나하고 같이 본다. {아이}이/가 그런 거 볼 시간에 둘 다 좀 자라고 한다.', place: 'living', who: 'family', face: 'giggle', run: 'rest', emote: '♪', light: 'night' },
    { t: '{짝}이/가 고3을 키우느라 잠이 안 온다고 영상에 댓글을 써 놨다. 새벽에 내가 또 열어 보니 힘내라는 답글이 여러 개 달려 있어서 고마웠다.', place: 'living', who: 'couple', face: 'startled', run: 'phone', emote: '!', light: 'night' },
    { t: '{짝}이/가 이제 새벽에 영상은 안 보는데 대신 냉장고를 닦는다. 세 시에 나가 보니 반찬통을 다 꺼내 놨다. 걱정돼서 같이 앉아 있다가 들어왔다.', place: 'kitchenNight', who: 'couple', face: 'sleepy', run: 'rest', emote: '...', light: 'night' },
  ],
  'd-baekil': [
    { t: '수능 백 일 떡에 아기 백일 스티커가 붙어 가서 {아이} 별명이 ‘백일이’가 됐다. 애들이 수능까지 며칠 남았냐고 자꾸 물어서 아침마다 세어 보고 나간다.', place: 'classroom', who: 'mate', face: 'giggle', run: 'talk', emote: '땀' },
    { t: '수능 백 일 떡 뚜껑에 있던 웃는 아기 그림을 {아이} 반 애가 필통에 붙이고 다닌단다. 그걸 못 떼고 보낸 게 나다. {아이}은/는 창피하다면서도 웃는다.', place: 'kitchen', who: 'me', face: 'shy', run: 'walk', emote: '...' },
  ],
  'd-wonseo-moms': [
    { t: '재활용장에서 반장 엄마를 또 만났다. 네 명 뽑는 과에 둘 다 넣은 걸 알고 나니 날씨 얘기밖에 할 게 없다. 괜히 다 말했다.', place: 'playground', who: 'leader', face: 'uneasy', run: 'rest', emote: '땀' },
    { t: '창문으로 보고 내려갔는데도 재활용장에서 반장 엄마랑 딱 마주쳤다. 원서를 아직 고민 중이라고 한 게 걸려서 인사만 하고 얼른 올라왔다.', place: 'playground', who: 'leader', face: 'uneasy', run: 'walk', emote: '땀' },
    { t: '대학 이름이 찍힌 상자를 버리다 들킨 뒤로 다들 우리가 거기에 원서를 넣은 줄 안다. 오늘은 통학 버스 시간표에 하숙집 번호까지 왔다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀' },
  ],
  'd-goodnight': [
    {
      t: '밤에 소파에서 졸고 있으면 {아이}이/가 이불을 덮어 주고 간다. 그게 좋아서 자꾸 거실에서 자게 되는데 아침마다 허리가 아프다.', place: 'living', who: 'couple', face: 'giggle', run: 'sleep', emote: 'zzz', light: 'night',
      slip: { t: '새벽에 나온 {아이}이/가 소파에 누운 나를 보고 또 배고프냐고 묻는다. 저번에 꼬르륵 소리를 들킨 뒤로 그런다. 둘이 식빵을 또 구워 먹었다.', place: 'living', who: 'me', face: 'giggle', run: 'rest', emote: '♪', light: 'night' },
    },
    { t: '소파에서 졸던 나한테 잘 자라고 하다가 {아이}이/가 탁자에 발가락을 찧은 뒤로 밤에도 거실 불을 켜 둔다. 이제는 {아이}이/가 먼저 “잘 자.” 하고 들어간다.', place: 'living', who: 'me', face: 'home', run: 'talk', light: 'night', fx: '신뢰+1' },
    { t: '{아이}이/가 오늘 국은 진짜 짜다면서 물을 부었다. 저번에 짜다고 짜증 낸 게 미안했는지 이번에는 웃으면서 말한다. 내가 요즘 정신이 없어서 간을 못 맞춘다.', place: 'dinner', who: 'me', face: 'home', run: 'talk' },
  ],
  'e-sea-late': [
    { t: '강릉에서 찍은 사진을 할머니한테 보내 드렸다. {아이}이/가 바다에 대고 소리 지르는 사진인데, 애가 우는 거냐고 놀라서 전화하셨다.', place: 'chat', who: 'family', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '{아이}이/가 강릉에서 먹은 순두부를 끓이다가 국물이 다 넘쳤다. 맛은 많이 달랐지만 셋이 다 먹었다. 가스레인지는 {짝}이/가 닦았다.', place: 'kitchen', who: 'partner', face: 'focus', run: 'rest', emote: '땀' },
    { t: '새 달력을 걸자 {아이}이/가 12월 25일에 동그라미를 치고 강릉이라고 썼다. 밥은 자기가 사기로 한 것도 안 잊었단다. 말만이라도 고마웠다.', place: 'kitchen', who: 'family', face: 'home', run: 'write', emote: '♪' },
  ],
  // ── 우리 집 ──
  'f-bottle': [
    { t: '밤 아홉 시에 {아이}이/가 먼저 내일 준비물은 없다고 말해 줬다. 등교 직전에 페트병 때문에 난리를 겪은 뒤로 빈 병도 안 버리고 모아 둔다.', place: 'kitchenNight', who: 'family', face: 'home', run: 'talk', light: 'night', w: 2 },
    { t: '{친구}이/가 페트병을 잘라 나눠 준 화분에서 싹이 났다. {아이}은/는 {친구}한테 전화하고 {짝}한테 말하고 나한테는 맨 나중에 말했다. 좀 서운하다.', place: 'living', who: 'child', face: 'cheer', run: 'phone', emote: '반짝' },
    { t: '옆집 아저씨가 빈 페트병 세 개를 우리 문 앞에 두고 가셨다. 저번에 {아이} 준비물 때문에 재활용 통을 뒤지던 걸 보신 거다. 창피하면서도 고마웠다.', place: 'door', who: 'neighborDad', face: 'startled', run: 'rest', emote: '땀' },
  ],
  'f-library': [
    { t: '{짝}이랑/랑 {아이}이/가 도시락을 두고 나가서 토요일에 도서관으로 갖다줬다. {짝}은/는 이력서를 쓰고, 자리를 맡아 준 {아이}은/는 그 옆에서 코를 골며 자고 있었다.', place: 'library', who: 'partner', face: 'sleepy', run: 'doze', emote: 'zzz' },
    { t: '회사 그만둔 걸 {아이}한테 말한 뒤로 {짝}이/가 셔츠를 안 다린다. 아침에 {아이}이/가 도서관 잘 다녀오라고 인사했다. 진작 말할 걸 그랬다.', place: 'door', who: 'partner', face: 'home', run: 'talk', fx: '짝신뢰+1' },
    { t: '회사 그만둔 걸 {아이}한테 숨긴 {짝}이/가 도서관에서 졸다 깨면 옆에 캔 커피가 있단다. {아이}이/가 두고 가는 것 같은데 우리도 말을 못 꺼내고 있다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...', light: 'night' },
  ],
  'z-far-talk': [
    { t: '일요일에 보고 온 월세 집에는 우리 식탁이 안 들어간다. {짝}이/가 줄자로 몇 번을 다시 쟀다. {아이}은/는 식탁은 버리지 말자고 했다.', place: 'dinner', who: 'family', face: 'sulky', run: 'talk', emote: '욱' },
    { t: '{짝}이/가 저녁을 먹다가 부동산 알림을 또 눌러 봤다. {아이}이/가 이사 가냐고 묻는데 아니라고 해도 안 믿는 눈치다.', place: 'dinner', who: 'family', face: 'startled', run: 'rest', emote: '...' },
    { t: '보고 온 싼 월세 집이 벌써 나갔다고 {짝}이/가 말했다. {아이}이/가 이사 안 가서 다행이라고 하니까 {짝}은/는 밥을 남기고 일어났다. 나도 뭐라고 해야 할지 몰랐다.', place: 'kitchenNight', who: 'family', face: 'quiet', run: 'talk', emote: '...', light: 'night', fx: '부부-1' },
  ],
  'z-owner-son': [
    { t: '아들이 살 거라고 나가라던 집주인이 욕실 타일을 보러 왔다. 아들 얘기는 한마디도 안 한다. 2년 뒤에는 또 무슨 말을 할지 벌써 걱정이다.', place: 'living', who: 'landlord', run: 'talk', emote: '!' },
    { t: '집을 보러 다니며 변기 물만 내려 보던 {아이}이/가 우리 집 변기가 제일 시원찮다고 했다. 그 말을 듣고 {짝}이/가 부속을 사 와서 고쳤다.', place: 'fridge', who: 'family', face: 'focus', run: 'write', emote: '♪' },
    { t: '집주인이 아들 대신 우리가 계속 살게 됐으니 잘 지내자고 문자를 보냈다. 월세를 5만 원씩 올려 받고 하는 말이라 하나도 안 반가웠다.', place: 'chat', who: 'couple', face: 'uneasy', run: 'phone', emote: '?' },
  ],
})
