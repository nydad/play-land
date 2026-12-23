'use strict'
// 고른 일의 그 뒤. 중학교 이야기(b-)와, 자주 나오는 고비(h-) · 고등학교(c-, d-) · 우리 집(f-, z-) 이야기의 줄이다.
Object.assign(afterBook, {
  // ── 중1 ──
  'b-uniform': [
    { t: '몸에 딱 맞는 걸로 바꿔 온 {아이} 교복 재킷이 터졌다. 점심시간에 철봉에 매달렸단다. 산 지 얼마 안 된 옷이라 아까워서 세탁소에 맡겼다.', place: 'door', who: 'me', face: 'uneasy', run: 'walk', emote: '땀' },
    { t: '{아이} 교복 소매에 급식 국이 또 묻었다. 소매가 손등을 덮어서 밥 먹을 때마다 적신다. 밤마다 소매 끝만 빨아서 너는데 이것도 일이다.', place: 'living', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
    { t: '{짝}이/가 줄인 소매 한쪽이 풀렸는데, {다른부모} 또 밤새울까 봐 {아이}이/가 며칠을 그냥 입고 다녔단다. 그 말을 듣고 {짝}이/가 바로 다시 꿰매 줬다.', place: 'living', who: 'partner', face: 'home', run: 'talk', light: 'night' },
  ],
  'b-folder': [
    { t: '할머니가 {아이} 폴더폰을 가져가신 뒤로 자꾸 {친구}한테 전화를 거신다. 단축 번호를 안 바꿔 드린 탓이다. 이번 주말에 가서 고쳐 드려야겠다.', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '{친구}한테 전해 들은 대로 {아이}이/가 체육복을 입고 갔는데 혼자만 체육복이었다. 폴더폰으로는 단톡방을 못 본다. 스마트폰을 사 줘야 하나 또 고민했다.', place: 'gate', who: 'child', face: 'uneasy', run: 'walk', emote: '...' },
    { t: '폴더폰을 계속 쓰는 값으로 첫 3만 원을 줬다. {아이}은/는 그 돈으로 {친구}한테 떡볶이를 샀다. 쉬는 시간마다 단톡방을 보여 줘서 고맙단다.', place: 'snack', who: 'friend', face: 'giggle', run: 'rest', emote: '돈' },
  ],
  'b-cars': [
    { t: '{친구}이/가 우리 차 번호를 외웠다. 내가 학원 앞을 그냥 지나가면 한 바퀴 더 도는 줄 알고 그때 컵라면에 물을 붓는단다. 오늘도 두 바퀴를 돌았다.', place: 'carsNight', who: 'meOnly', face: 'sleepy', run: 'ride', emote: '땀', light: 'night' },
    { t: '학원 앞에 차를 대자 {아이}이/가 바로 탔다. 2분 안에 나오라고 한 뒤로 컵라면을 안 먹는다. 집에 오는 동안 배에서 소리가 나서 마음이 안 좋았다.', place: 'carBack', who: 'child', face: 'quiet', run: 'ride', light: 'night' },
    {
      t: '편의점에 가니 {친구}이/가 내 컵라면에도 벌써 물을 부어 놨다. 밤마다 같이 먹었더니 바지 단추가 안 잠긴다. 다음 주부터는 정말 안 먹기로 했다.', place: 'store', who: 'friend', face: 'giggle', run: 'rest', emote: '♪', light: 'night',
      slip: { t: '라면을 먹다가 주차 과태료 4만 원을 낸 뒤로 {아이}이/가 편의점 앞에서 망을 본다. 단속 차가 보이면 “라면!” 하고 외치기로 했다.', place: 'store', who: 'child', face: 'focus', run: 'rest', emote: '!', light: 'night' },
    },
  ],
  'b-dinner': [
    { t: '저녁 여섯 시에 문을 여니 {친구} 뒤로 처음 보는 애가 둘 더 서 있었다. 밥 준다는 소문이 난 모양이다. 이번 달에는 쌀을 열흘 일찍 샀다.', place: 'door', who: 'friend', face: 'startled', run: 'walk', emote: '땀', fx: '현금-2' },
    { t: '{친구}이/가 밥값이라며 들고 온 두부가 여섯 모다. 그만 가져오라고 했더니 미안한지 며칠째 안 온다. {아이}을/를 보내서 밥 먹으러 오라고 했다.', place: 'fridge', who: 'me', face: 'uneasy', run: 'walk', emote: '...' },
    { t: '{아이}이/가 영어 학원 단어 시험을 반이나 틀려 혼자 남았다. 그사이 애들은 컵라면을 먹고 갔단다. 그 시간 때문에 다니는 학원이라 많이 속상해했다.', place: 'academy', who: 'child', face: 'sulky', run: 'write', emote: '...', light: 'night' },
  ],
  'b-noexam': [
    { t: '최 실장이 또 전화해서 지난번에 본 모의시험을 상담해 주겠다고 했다. 옆에서 {아이}이/가 시험은 내가 봤는데 왜 {나}을/를 부르냐고 물었다.', place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '돈' },
    null,
    { t: '{아이}이/가 마들렌을 또 구워서 {이웃} 엄마한테 한 접시 보냈더니, 빈 접시에 모의시험 안내문이 얹혀 왔다. 이번에는 4만 5천 원이다. 못 본 척했다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', emote: '땀' },
  ],
  'b-parent-exam': [
    { t: '{아이}이/가 시험지를 또 내밀었다. 이번에도 어제 저녁에 자기가 한 말을 쓰라는 문제가 있었다. 신경 써서 들었더니 70점 중에 50점을 받았다.', place: 'desk', who: 'me', face: 'focus', run: 'write', fx: '신뢰+1' },
    { t: '시험에서 서로 답을 베낀 벌로 {짝}은/는 제일 싫어하는 가지를 볶고 나는 욕실을 닦았다. {아이}은/는 가지볶음을 두 접시나 먹었다.', place: 'dinner', who: 'family', face: 'giggle', run: 'rest', emote: '♪' },
    { t: '“토요일에 {친구} 와. 나 지금 말했다?” 내가 들은 적 없다고 따진 뒤로 {아이}은/는 중요한 말을 꼭 {짝}도 있을 때 한다.', place: 'living', who: 'family', face: 'focus', run: 'talk', emote: '땀' },
  ],
  'b-ankle': [
    { t: '{아이}이/가 새 재킷 속에 후드티하고 체육복까지 껴입고 나갔다. 두 치수 큰 걸 사서 다 들어간다. 좀 둔해 보여도 감기는 안 걸리겠다.', place: 'door', who: 'me', face: 'school', run: 'rest', emote: '♪' },
    { t: '졸업한 전 주인이 {아이} 교복을 알아보고 안주머니에 5만 원 없었냐고 물었단다. 저녁 내내 {아이}이/가 재킷을 뒤집어 봤는데 아무것도 안 나왔다.', place: 'gate', who: 'mate', face: 'startled', run: 'talk', emote: '?' },
    { t: '학교에서 단체 사진값을 걷는다. {아이}은/는 짧은 소매 밖으로 손목이 다 나왔다며 사지 말라고 했다. 그래도 졸업하면 생각날 것 같아서 한 장 샀다.', place: 'paper', who: 'me', face: 'sulky', run: 'rest', emote: '...' },
  ],
  'b-exam-mid': [
    { t: '{아이}이/가 수학 쪽지 시험지를 반으로 접어서 동그라미 많은 쪽부터 보여 줬다. 잘했다고 했더니 틀린 쪽도 펴 줬다. 지난번에 많이 서운했나 보다.', place: 'paper', who: 'me', face: 'focus', run: 'rest' },
    { t: '{아이}이/가 비밀번호를 알면서 초인종을 눌렀다. “나 급식 두 번 먹었다!” 시험지를 들고 다시 들어온 날부터 이런다. 나도 뛰어나가서 “와!” 해 준다.', place: 'door', who: 'me', face: 'cheer', run: 'cheer', emote: '♪', fx: '신뢰+1' },
    { t: '{아이}이/가 수행평가 점수를 {짝}한테만 말했다. 나는 몇 점부터 A인지 찾아볼 게 뻔하단다. 사실 벌써 찾아보던 중이라 할 말이 없었다.', place: 'dinner', who: 'family', face: 'sulky', run: 'talk', emote: '...' },
  ],
  'b-exam-low': [
    { t: '회의에서 모르는 걸 모른다고 말했다. {아이}이/가 빈칸으로 낸 수학 서술형이 생각나서였다. 저녁에 그 얘기를 했더니 {아이}이/가 혼났냐고 걱정해 줬다.', place: 'kitchenNight', who: 'me', face: 'home', run: 'talk', light: 'night' },
    null,
    { t: '{아이}이/가 수학 학원을 하루 더 가면서 문제집도 늘어 가방이 무겁다. 같이 등록한 애 하나는 벌써 윗반으로 올라갔다는데, 잘 시킨 건지 모르겠다.', place: 'academy', who: 'child', face: 'sleepy', run: 'walk', emote: '땀' },
  ],
  'b-phone-due': [
    { t: '{아이} 새 휴대폰 사용 시간을 보니 하루에 여섯 시간 이십 분이다. 여덟 달 밀린 걸 쓰는 거란다. 이번 주까지만 봐주기로 했다.', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '땀', fx: '집중-1' },
    { t: '냉장고에 붙은 휴대폰 전단지에 할머니가 ‘나도 들었다’라고 써 놓고 가셨다. 기말고사 끝나면 사 주겠다던 말이다. 이번에는 정말 사 줘야 한다.', place: 'fridge', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀' },
    { t: '제일 싼 휴대폰이라 사진 몇 장에 벌써 꽉 찼다. {아이}이/가 {짝} 콧구멍 사진은 놔두고 내 사진을 지웠다. 돈을 좀 더 쓸걸 싶었다.', place: 'living', who: 'family', face: 'giggle', run: 'phone', emote: '♪' },
  ],
  'b-blank': [
    { t: '{친구}이/가 수학 서술형에 ‘선생님 힘내세요’라고 써서 0점을 받았다. 아무거나 써도 1점은 준다던 {아이}한테 따지러 왔다가 둘이 같이 문제를 풀고 있다.', place: 'desk', who: 'friend', face: 'giggle', run: 'write', emote: '욱' },
    { t: '{아이}이/가 타이머를 켜고 막히면 넘어가는 연습을 한다. 그런데 3분 만에 맨 끝 장까지 가서 보니 푼 문제는 두 개다. 아직은 요령이 없다.', place: 'desk', who: 'child', face: 'focus', run: 'write', emote: '땀' },
  ],
  'b-report': [
    { t: '할머니가 오셔서 냉장고에 붙은 ‘우리 가족’ 그림만 칭찬하고 가셨다. 그 밑에 {아이} 성적표가 있는 건 못 보셨다. 다음에 오시면 보여 드려야겠다.', place: 'fridge', who: 'grandma', face: 'quiet', run: 'walk' },
    { t: '서랍에서 건전지를 찾다가 {아이} 성적표를 봤다. 뒷면에 {아이}이/가 ‘여기 숨겼네’라고 써 놨다. 그날 바로 꺼내서 냉장고에 붙였다.', place: 'living', who: 'meOnly', face: 'startled', run: 'rest', emote: '...', fx: '신뢰-1' },
    null,
  ],
  'b-toilet': [
    { t: '{이웃} 엄마가 자기 집 화장실 문에 붙인 {이웃} 성적표 사진을 보냈다. 효과가 있단다. {아이}은/는 {이웃}한테 미안해서 요즘 슬슬 피해 다닌다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀' },
    { t: '{이웃} 엄마가 소개한 {약한과목} 선생님이 전화하셨다. 첫 수업 날짜까지 벌써 잡혀 있었다. 챙겨 준 건 고마운데 거절하느라 {짝}과/와 진땀을 뺐다.', place: 'living', who: 'couple', face: 'uneasy', run: 'phone', emote: '땀' },
    { t: '{이웃} 엄마가 커피를 사 들고 와서, {이웃}이/가 처음으로 성적표를 보여 줬다고 좋아했다. 대신 화장실에는 붙이지 말라고 했단다.', place: 'living', who: 'moms', face: 'home', run: 'talk', emote: '♪' },
  ],
  // ── 중2 ──
  'b-fit': [
    { t: '현관 문틀에 키 눈금이 또 하나 생겼다. {아이}이/가 혼자 잰 건데 저번 눈금하고 거의 똑같다. 요즘 키가 안 커서 신경이 쓰이는 모양이다.', place: 'moments2:9', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 우유를 반 컵만 따랐다. 더 크면 교복을 또 사야 되지 않냐고 했다. 내가 한 말을 마음에 두고 있었구나 싶어 얼른 컵을 채워 줬다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest' },
  ],
  'b-range': [
    { t: '중간고사가 끝났는데 내신 대비반에서 기말 대비는 오늘부터라고 문자가 왔다. 또 12만 원이다. 안 보내자니 불안해서 이번에도 냈다.', place: 'desk', who: 'me', face: 'uneasy', run: 'phone', emote: '돈', w: 4 },
    {
      t: '{아이}이/가 학원에서 옆자리 애 공책을 빌려 왔다. 열흘 쉬는 동안 나간 두 단원이다. 글씨를 못 알아보겠다고 투덜대면서도 주말 내내 베꼈다.', place: 'desk', who: 'child', face: 'uneasy', run: 'write', emote: '땀', w: 4,
      slip: { t: '{아이}이/가 학교 프린트를 또 학원 사물함에 두고 왔다. 중간고사 때도 그래서 {친구} 걸 밤새 베꼈다. 수행평가가 내일이라 밤에 같이 찾으러 갔다.', place: 'desk', who: 'child', face: 'sulky', run: 'walk', emote: '땀', w: 4 },
    },
    { t: '학원에서 {아이}이/가 요즘 숙제를 안 해 온다고 전화가 왔다. 여태 학교 수업 시간에 하던 숙제다. 학교 선생님은 이제 수업을 듣는다고 좋아하신다.', place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '?' },
  ],
  'b-range-self': [
    { t: '중간고사가 끝났는데 {아이} 계획표에는 네 칸이 남았다. {아이}이/가 ‘중간’을 ‘기말’로 고쳐 쓰더니, 색칠은 다시 안 해도 된다며 좋아했다.', place: 'desk', who: 'child', face: 'giggle', run: 'write', emote: '♪', w: 4 },
    { t: '내가 치운 시험 계획표를 {아이}이/가 재활용 상자에서 도로 꺼내 왔다. 이번에는 색칠은 안 하고 할 일만 적고 있다. 그냥 두고 보기로 했다.', place: 'desk', who: 'me', face: 'sulky', run: 'write', emote: '욱' },
    { t: '저녁을 먹고 누우려는데 {아이}이/가 내 운동화를 들고 왔다. 매일 걷겠다던 게 사흘이나 밀렸다. 같이 가자고 했더니 자기는 시험이 끝났단다.', place: 'door', who: 'me', face: 'giggle', run: 'rest', emote: '땀', w: 4 },
  ],
  'b-parents': [
    { t: '{아이}한테 올 때 우유 좀 사 오라고 카톡을 보냈더니 하트만 하나 왔다. 어버이날에 내가 하트를 잔뜩 보낸 뒤로 이런다. 우유는 안 사 왔다.', place: 'chat', who: 'me', face: 'giggle', run: 'phone', emote: '♥' },
    { t: '서랍에 둔 작년 어버이날 카네이션을 꺼내 식탁에 세웠다. {아이}이/가 보더니 그건 학교 숙제였다고 또 말했다. 그래도 나는 버릴 생각이 없다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'rest', emote: '...' },
    { t: '{짝}이/가 휴대폰 첫 화면을 ‘{다른부모}도 ㅅㄹㅎ’로 바꾸고 회사에서도 자랑했다. {아이}은/는 창피하다며 요즘 {짝}한테는 꼭 필요한 말만 보낸다.', place: 'living', who: 'partner', face: 'shy', run: 'phone', emote: '♪', light: 'night' },
  ],
  'f-bowls': [
    { t: '엘리베이터에서 만난 {이웃} 엄마가 이제 차에서 김밥 대신 밥을 먹인다며 보온 도시락을 보여 줬다. 뒤에 선 {이웃}이/가 기운이 없어 보여서 안쓰러웠다.', place: 'elevator', who: 'rival', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{이웃}이/가 또 저녁을 먹으러 왔다. 6시 50분까지 먹여서 보내 달라는 {이웃} 엄마 쪽지를 들고 왔다. 급하게 먹다 체할까 봐 밥을 미리 차려 뒀다.', place: 'dinner', who: 'rival', face: 'home', run: 'rest', emote: '땀' },
    {
      t: '엘리베이터에서 {이웃} 엄마가 그날 정말 못 봤냐고 또 물었다. 못 봤다고 하고 집에 오니 {이웃}이/가 또 와서 밥을 먹고 있었다. 가슴이 철렁했다.', place: 'elevator', who: 'moms', face: 'uneasy', run: 'rest', emote: '땀',
      slip: { t: '{이웃} 엄마가 단톡방에서 내 글에만 답을 안 한다. 못 봤다고 한 게 들통난 뒤로 그런다. {이웃}도 안 온다. 먼저 사과를 해야 할 것 같다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '정보-1' },
    },
  ],
  'b-summer-off': [
    { t: '{아이} 수학 문제집을 털었더니 동해 모래가 나왔다. 빠진 날을 채우느라 토요일마다 보충 수업에 간다. 그래도 바다 얘기를 하면 신이 난다.', place: 'desk', who: 'me', face: 'sleepy', run: 'write' },
    { t: '계곡까지 하루에 일곱 시간 반을 운전한 뒤로 {짝}이/가 허리가 아프다고 한다. {아이}은/는 또 가자고 조른다. 이번에는 휴게소까지만 가도 된단다.', place: 'living', who: 'family', face: 'giggle', run: 'rest', emote: '땀', fx: '짝체력-1' },
    { t: '{친구}이/가 제주도에 다녀와서 준 초콜릿을 {아이}이/가 셋으로 잘라 우리도 줬다. 내년 여름에는 하루라도 어디 데려가야겠다.', place: 'living', who: 'family', face: 'home', run: 'rest', emote: '...' },
  ],
  'b-blue': [
    { t: '{아이}이/가 밤 열한 시마다 폰을 내놓는다. 그걸 내 머리맡에 뒀더니 새벽 두 시까지 알림이 울려서 내가 잠을 못 잤다. 오늘부터는 끄고 받아야겠다.', place: 'living', who: 'meOnly', face: 'sleepy', run: 'phone', emote: '욱', light: 'night', fx: '체력-1' },
    { t: '“10분만 더.” {아이}이/가 밤마다 하는 말이 됐다. 아침에 깨우러 가면 폰을 쥔 채로 자고 있다. 한 번 봐주기 시작하니 끝이 없다.', place: 'room', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz' },
    null,
  ],
  'b-blue-after': [
    { t: '폰 바구니 옆 ‘회사 일 제외’ 종이에 {아이}이/가 ‘숙제도 회사 일임’이라고 보탰다. 밤에 나가 보니 바구니가 텅 비어 있어서 그냥 부엌으로 치웠다.', place: 'living', who: 'meOnly', face: 'startled', run: 'walk', emote: '...', light: 'night' },
    { t: '존댓말을 쓰는 벌은 끝났다. 그런데 새벽에 물을 마시러 나가 보니 {아이}이/가 폰 바구니에 손을 넣고 있었다. “아직 안 주무셨어요?”', place: 'living', who: 'me', face: 'startled', run: 'rest', emote: '!', light: 'night' },
    { t: '밤마다 셋이 거실 바닥에 앉아 폰을 딱 10분만 보기로 했는데 어제는 한 시간을 봤다. 아침에 {아이}이/가 국을 뜨다 졸길래 당분간 안 하기로 했다.', place: 'kitchen', who: 'family', face: 'sleepy', run: 'doze', emote: 'zzz' },
  ],
  'b-essay': [
    { t: '네 줄로 다시 쓴 국어 숙제는 짧아서 점수가 깎였다. 그래도 선생님이 ‘거울은 잘 안 본다’ 옆에 왜냐고 물어 주셔서 {아이}이/가 답을 쓰고 있다.', place: 'desk', who: 'child', face: 'focus', run: 'write', emote: '?' },
    { t: '국어 선생님이 {아이}의 구겨진 숙제를 교무실 책상에 끼워 두셨단다. 그걸 본 {아이}은/는 창피하다고 이불을 뒤집어썼는데 싫지는 않은 눈치다.', place: 'room', who: 'child', face: 'shy', run: 'down', emote: '땀' },
    null,
  ],
  'b-essay-after': [
    { t: '학교 소식지에 ‘4교시의 나’가 실렸다. {아이} 이름 옆에 ‘직접 씀’이라고 찍혀 있었다. {아이}이/가 얼른 가렸지만 나는 벌써 봤다.', place: 'paper', who: 'me', face: 'shy', run: 'rest', emote: '땀' },
    {
      t: '길에서 모르는 1학년이 {아이}한테 급식 선배라고 인사했다. 방학식 날 다른 질문은 없고 급식 얘기만 술술 대답한 게 소문이 났나 보다.', place: 'street', who: 'me', face: 'proud', run: 'walk', emote: '♪',
      slip: { t: '방학식 날 {아이}이/가 잘못 대답한 뒤로 반 애들이 본드를 ‘본디’라고 부른다. {친구}도 자를 붙인다고 본디를 빌리러 왔다. {아이}도 이제는 웃는다.', place: 'living', who: 'friend', face: 'sulky', run: 'talk', emote: '욱' },
    },
  ],
  'b-hinge': [
    { t: '고친 방문이 너무 잘 닫혀서 밥 먹으라고 불러도 못 듣는다. 할 수 없이 휴대폰으로 문자를 보냈더니 바로 나왔다.', place: 'shutDoor', who: 'me', face: 'home', run: 'walk' },
    { t: '안 닫히는 방문에 {아이}이/가 압정으로 담요를 걸었다. 다 보이는 게 어지간히 싫었나 보다. 밤마다 들리던 영어 단어 소리도 이제는 안 들린다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '신뢰-1' },
    { t: '할머니 댁 화장실 문이 삐걱거리자 {아이}이/가 드라이버를 달라고 했다. 나하고 방문을 고쳐 본 뒤로 자신이 붙었다. 할머니가 만 원을 주셨다.', place: 'grandma', who: 'grandma', face: 'proud', run: 'rest', emote: '반짝', fx: '스스로+1' },
  ],
  'b-note': [
    { t: '{아이} 빈 그릇 밑에 또 종이가 있다. ‘어제 국은 안 짰음.’ 답장을 쓰려고 보니 {짝}이/가 ‘나는 싱거웠음’이라고 먼저 써 놨다.', place: 'kitchen', who: 'couple', face: 'giggle', run: 'write', emote: '♪' },
    { t: '{친구} 얘기를 캐물은 다음부터 {아이}은/는 긴 쪽지를 안 쓴다. 오늘은 3만 원이 필요한데 어디 쓰는지는 묻지 말란다. 너무 나섰나 보다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1' },
    { t: '{아이} 쪽지 맨 밑에 ‘읽음’하고 ‘읽고 안 읽은 척함’을 고르는 칸이 생겼다. ‘읽음’에 표시를 해서 빈 그릇 밑에 도로 깔아 뒀다.', place: 'kitchen', who: 'meOnly', face: 'home', run: 'write' },
  ],
  'b-seol': [
    { t: '설에 {짝}은/는 우리가 도서관에서 처음 만났다고 하고 나는 버스라고 우겼다. 지도를 찾아보니 도서관 앞이 버스 정류장이었다. 둘 다 맞았나 보다.', place: 'dinner', who: 'couple', face: 'giggle', run: 'talk', emote: '♥', fx: '부부+1' },
    {
      t: '설에 먹은 소떡소떡이 생각났는지 {아이}이/가 휴게소는 또 언제 가냐고 물었다. 집에서 만들어 줬더니 떡은 다 빠졌는데 맛있다고 먹었다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'rest', emote: '땀',
      slip: { t: '설에 휴게소에서 못 산 소떡소떡을 분식집에서 팔고 있었다. {아이}한테 두 개를 사 줬더니 하나는 집에 올 때까지 아껴 뒀다가 먹었다.', place: 'snack', who: 'me', face: 'home', run: 'walk' },
    },
    { t: '설에 차에서 세 시간 동안 {아이} 머리를 받치고 있던 어깨가 아직도 아프다. {아이}이/가 파스를 붙여 주면서 다음에는 반대쪽에 앉으라고 했다.', place: 'living', who: 'me', face: 'startled', run: 'rest', emote: '!' },
  ],
  'b-run': [
    { t: '할머니가 고스톱에서 {아이}한테 잃은 3천 원을 봉투에 넣어 보내셨다. 겉에 다음에 집 나올 때는 전화부터 하고 오라고 쓰셨다.', place: 'door', who: 'me', face: 'giggle', run: 'rest', emote: '♪' },
    { t: '할머니 반찬통 다섯 개를 {아이}이/가 갖다드리겠다고 했다. 가방에 잠옷까지 넣은 걸 보니 자고 올 모양이다. 거기가 더 편한가 싶어 좀 서운했다.', place: 'door', who: 'me', face: 'home', run: 'walk', emote: '...' },
    { t: '저녁 일곱 시가 되자 {아이}이/가 책을 탁 덮었다. 할머니 댁에서 전화로 약속한 시간이다. 그 문제만 마저 풀라고 하고 싶은 걸 참았다.', place: 'desk', who: 'me', face: 'cheer', run: 'rest', emote: '땀' },
  ],
  // ── 자주 오는 고비 ──
  'h-bill-back': [
    { t: '카드 회사에서 이번 달에 낼 돈이 4만 원이라고 문자가 왔다. 76만 원을 다 갚고 처음 온 문자다. 토요일에 {아이}한테 짜장면을 사 주기로 했다.', place: 'kitchenNight', who: 'family', face: 'home', run: 'phone', fx: '부부+1', w: 4 },
    { t: '마이너스 통장에서 {아이} 운동화값이 나갔다. 카드값만 내려고 만든 통장인데 장도 그걸로 본다. {짝}이/가 잔액을 묻는데 사실대로 말을 못 했다.', place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'talk', emote: '돈', light: 'night', w: 4 },
    { t: '{짝}이/가 서랍에 넣어 둔 카드 명세서를 다시 꺼냈다. 봉투에 {아이} 글씨로 ‘76만 원이 뭐야?’라고 적혀 있었다. 애까지 알고 있는 줄은 몰랐다.', place: 'kitchenNight', who: 'couple', face: 'startled', run: 'rest', emote: '...', light: 'night', fx: '스트레스+1', w: 4 },
  ],
  'h-info-1': [
    { t: '놀이터에서 모르는 애가 나한테 심판님이라고 부르며 인사했다. 개교기념일에 교문 앞에서 같이 놀던 애다. 이름을 물어보니 {아이}이/가 알려 줬다.', place: 'playground', who: 'friend', face: 'cheer', run: 'talk', emote: '♪' },
    { t: '“이날 학교 안 가는 거 알아?” 이번에도 몰랐다. {아이}이/가 달력 그 칸에 빨간 색연필로 ‘{나} 꼭 볼 것’이라고 써 놨다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'write', emote: '땀' },
    { t: '학교 알림이 뜨면 {이웃} 엄마가 나한테 한 번 더 보내 준다. 쉬는 날을 놓친 걸 온 반이 아는 모양이다. 고맙기는 한데 볼 때마다 창피하다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀' },
  ],
  'h-info-2': [
    { t: '설명회에서 연합고사를 묻던 아저씨가 다음 설명회는 목요일이라고 문자를 보내셨다. 혼자 가면 어색한데 같이 갈 사람이 생겨서 잘됐다.', place: 'chat', who: 'meOnly', face: 'home', run: 'phone', fx: '정보+1' },
    { t: '{아이}이/가 버린 연합고사 문제집을 할머니가 도로 주워 가셨다. 뒤가 아직 깨끗해서 아깝다고 하신다. {아이}한테 또 풀라고 하실까 봐 겁난다.', place: 'grandma', who: 'grandma', face: 'startled', run: 'rest', emote: '...' },
    { t: '새 학원 얘기를 꺼냈더니 {아이}이/가 옛날 내 연합고사 문제집을 들고 나왔다. 내 글씨로 ‘내 애한테 이런 거 절대 안 시킨다’라고 쓰여 있다.', place: 'living', who: 'me', face: 'giggle', run: 'talk', emote: '땀' },
  ],
  'h-info-3': [
    { t: '토요일 저녁, 도서관에 다녀왔다는 {아이} 바지에 개털이 붙어 있었다. 또 보호소에 갔나 보다. 모르는 척 현관에 털 떼는 테이프를 걸어 뒀다.', place: 'door', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    { t: '보호소 7번 칸 개가 이번에는 내 신발에 코를 댔다. {아이}이/가 나를 보고 웃었다. 월요일에 박 부장이 어디서 개 냄새 안 나냐고 물었다.', place: 'riverBike', who: 'me', face: 'home', run: 'rest', emote: '♥' },
    { t: '국어 선생님이 {아이}한테 ‘7번 칸에 사는 개’를 더 길게 써 보라고 하셨다. 보고 와서 쓰겠다며 평일인데도 보호소에 갔다. 숙제라니 보내 줬다.', place: 'door', who: 'child', face: 'focus', run: 'walk', emote: '!' },
  ],
  'h-answer': [
    { t: '{아이}이/가 {친구} 숙제를 베껴 낸 게 학원에서 들통났다. 둘이 남아서 서른 문제를 다시 풀고 왔다. 손목이 아프다는데 편은 안 들어 줬다.', place: 'academy', who: 'friend', face: 'shy', run: 'write', emote: '땀', fx: '스트레스+1' },
    { t: '밤 열 시면 {친구}한테서 전화가 와서 셋이 학원 숙제를 푼다. 답지는 두 집 다 버렸다. 어제는 내가 네 개나 틀려서 애들이 가르쳐 줬다.', place: 'desk', who: 'me', face: 'focus', run: 'write', light: 'night' },
    { t: '{아이}이/가 숙제 스물다섯 문제를 혼자 풀어서 여덟 개를 틀렸다. 최 실장은 숙제를 줄여서 그렇다는데, 나는 답지를 안 본 것만 해도 반갑다.', place: 'desk', who: 'me', face: 'quiet', run: 'phone', emote: '...' },
  ],
  'h-cup': [
    { t: '회의가 저녁 여섯 시로 잡혀서 늦는다고 전화하니 {아이}이/가 찌개를 데워 놓겠다고 했다. 고맙기는 한데 회의 내내 가스 불이 걱정됐다.', place: 'office', who: 'boss', face: 'uneasy', run: 'phone', emote: '땀' },
    { t: '반찬 가게 사장님이 {아이}을/를 혼자 사는 학생인 줄 알고 계란말이를 한 통 더 주셨다. 고맙고 민망해서 주말에 같이 가서 인사를 드렸다.', place: 'works:5', who: 'child', face: 'shy', run: 'walk', emote: '...' },
    { t: '야근하고 오니 {아이}이/가 밥을 3인분 해 놨다. 반찬은 없다고 쪽지까지 붙여 놨다. 계란만 부쳐서 먹었는데 피곤이 좀 가셨다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', fx: '스스로+1' },
  ],
  'h-home': [
    { t: '집에 돌아와서 뭐가 제일 좋았냐고 상담 선생님이 물으시니 {아이}이/가 김치찌개라고 했단다. 왜 나갔는지는 아직 말을 안 한다. 더 기다려 보기로 했다.', place: 'counsel', who: 'teacher', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 방문을 세게 닫으려다 손으로 잡았다. 나도 하려던 말을 삼켰다. “나가”라는 말은 그날 뒤로 우리 집에서 안 쓰기로 했다.', place: 'shutDoor', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    { t: '밤 열 시에 {아이}이/가 늦는다고 문자를 보냈다. 전화는 켜 놨는데 어디냐고 물어도 답이 없었다. 열한 시 반에 들어오는 소리를 듣고서야 누웠다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', light: 'night', fx: '체력-1' },
  ],
  'h-full': [
    { t: '학원 하나를 끊고 나서 일주일에 하루는 {아이}이/가 식탁에서 저녁을 먹는다. 차에서 먹던 버릇이 남아서 국그릇을 꼭 붙들고 먹는다.', place: 'dinner', who: 'me', face: 'home', run: 'rest' },
    { t: '{아이}이/가 색깔 시간표에서 못 지킨 칸을 수정액으로 지우고 있다. 벌써 반이 하얗다. 쉬는 시간이 제일 먼저 없어진 게 마음에 걸린다.', place: 'desk', who: 'child', face: 'sleepy', run: 'write', emote: '...', fx: '스트레스+1' },
    { t: '학원에 갈 때마다 {아이}이/가 오늘도 그냥 집에 가면 안 되냐고 묻는다. 한 번 차를 돌린 뒤로 이런다. 오늘은 도착하고도 안 내려서 애를 먹었다.', place: 'carFront', who: 'me', face: 'sulky', run: 'ride', emote: '...' },
  ],
  'h-burnout': [
    { t: '{아이}이/가 부엌에 나와서 계란을 부쳤다. 상담을 다니고 나서 뭘 하겠다고 한 건 처음이다. 껍데기가 씹혔지만 맛있다고 다 먹었다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', fx: '의욕+1', w: 6 },
    {
      t: '버티고 본 시험이 끝났는데 {아이} 책가방은 그날 그대로다. 저녁 여덟 시에 불을 껐길래 들어가 보니 자지도 않고 누워 있었다. 덜컥 겁이 났다.', place: 'room', who: 'me', face: 'quiet', run: 'down', emote: '...', light: 'night', fx: '의욕-2', w: 3,
      slip: { t: '{아이}을/를 데리고 병원에 두 번째로 갔다. 의사 선생님이 집에서는 시험 얘기를 하지 말라고 하셨다. 오는 길에 다른 얘기를 하려니 할 말이 없었다.', place: 'carBack', who: 'child', face: 'quiet', run: 'ride', emote: '...', w: 3 },
    },
    { t: '비가 와서 오늘은 걷지 말자고 했더니 {아이}이/가 우산 두 개를 들고 서 있었다. 별말은 안 했지만 같이 동네를 한 바퀴 돌았다. 나가길 잘했다.', place: 'umbrella', who: 'me', face: 'quiet', run: 'walk', light: 'rain' },
  ],
  'h-doze': [
    { t: '버스로 다니면서 {아이}도 나도 서서 조는 게 늘었다. 어제는 둘 다 졸다가 종점까지 가서 기사님이 깨워 주셨다. 그래도 졸면서 운전하는 것보다 낫다.', place: 'busStop', who: 'me', face: 'sleepy', run: 'doze', emote: 'zzz', light: 'night' },
    {
      t: '{짝}이/가 통장을 보다가 이 40만 원은 뭐냐고 물어서 회사 경조사비라고 둘러댔다. 사정을 다 아는 {아이}이/가 옆에 있어서 얼굴이 화끈거렸다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '...', fx: '신뢰-1',
      slip: { t: '내가 졸다가 차를 박은 뒤로 {짝}이/가 차 키를 갖고 있다. 아침마다 몇 시간 잤냐고 묻고 여섯 시간이 안 되면 안 준다. 오늘은 버스를 탔다.', place: 'door', who: 'couple', face: 'uneasy', run: 'walk', emote: '땀' },
    },
    { t: '날마다 혼자 운전한 {짝}이/가 저녁을 먹다가 졸았다. 나 때문에 그러는 거라 미안했다. 설거지는 내가 하고 {짝}을/를 먼저 눕혔다.', place: 'kitchenNight', who: 'family', face: 'sleepy', run: 'doze', emote: 'zzz', light: 'night', fx: '짝체력-1' },
  ],
  'h-shingles': [
    { t: '병가를 마친 {짝}이/가 등이 아직 따끔거린다면서 가방을 앞으로 메고 출근했다. 하루만 더 쉬라고 해도 안 듣는다. 저녁에는 집안일에 손도 못 대게 했다.', place: 'door', who: 'couple', face: 'home', run: 'walk', emote: '땀' },
    {
      t: '{짝}이/가 아픈 걸 참고 더 받아 온 30만 원을 식탁에 내놓았다. 의자에 기대지도 못하면서 뭐 할까 하고 묻는다. 그 돈을 쓸 마음이 안 난다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '부부-1',
      slip: { t: '퇴원한 {짝}은/는 아직 옆으로만 누워 잔다. 의사 선생님이 ‘쉬세요’라고 적어 준 종이를 {아이}이/가 침대 머리맡에 붙였다. 나 보라고 붙인 것 같다.', place: 'living', who: 'couple', face: 'quiet', run: 'sleep', emote: '...', light: 'night' },
    },
    { t: '{짝} 등은 거의 나았는데 {아이}이/가 분리수거는 이제 자기 일이라며 안 넘겨준다. 기특하기는 한데 그사이 문제집이 2주나 밀렸다.', place: 'kitchen', who: 'partner', face: 'proud', run: 'walk', emote: '♪' },
  ],
  // 약만 받고 학원에 보낸 일이 틀어지면 다음 달에 h-burnout 이 바로 오니 slip 을 쓰지 않는다.
  'h-hair': [
    { t: '약을 발라 주는데 {아이} 뒷머리에서 까슬한 게 만져졌다. 새로 난 머리카락이다. 사진을 찍어 보여 줬더니 {아이}도 좋아했다. 한시름 놨다.', place: 'room', who: 'me', face: 'home', run: 'rest', fx: '스트레스-1', w: 5 },
    { t: '{아이}이/가 모자를 {친구}네 집에 벗어 놓고 왔다. 찾으러 가자니까 없어도 된단다. 뒷머리는 아직 그대로인데 신경을 덜 쓰는 것 같아 다행이다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
    { t: '학원 맨 뒷자리로 간 {아이}이/가 칠판 숫자를 자꾸 틀리게 적어 온다. 밥 먹을 때도 모자를 안 벗고, 피부과 약은 뜯지도 않았다. 걱정이다.', place: 'academy', who: 'child', face: 'quiet', run: 'write', emote: '...', fx: '스트레스+1' },
  ],
  'h-big-teeth': [
    { t: '교정기를 낀 애들 모임 ‘철도청’ 다섯 명이 우리 집에서 저녁을 먹었다. 고기를 잘게 썰어 줬더니 다 먹고, 욕실에 줄을 서서 이까지 닦고 갔다.', place: 'living', who: 'friend', face: 'giggle', run: 'cheer', emote: '♪' },
    { t: '대학 병원에 교정하러 가는 날을 {아이}이/가 나보다 먼저 챙긴다. 대기실에서 만난 애하고 친해졌단다. 멀다고 투덜댈 줄 알았는데 다행이다.', place: 'hospital', who: 'child', face: 'focus', run: 'write' },
    { t: '{아이}이/가 자기가 내기로 한 교정값 270만 원을 모으겠다며 설거지 한 번에 얼마냐고 물었다. {짝}이/가 3천 원이라고 하니까 한숨을 쉬었다.', place: 'kitchenNight', who: 'family', face: 'focus', run: 'write', emote: '돈' },
  ],
  'h-big-deposit': [
    { t: '화장실 불이 나가서 전화했더니 집주인이 그날 저녁에 오셨다. 보증금 천만 원을 올려 준 뒤로 전화를 바로 받으신다. 전구값은 우리가 냈다.', place: 'living', who: 'landlord', face: 'home', run: 'rest' },
    { t: '보증금 대신 다달이 내기로 한 5만 원이 처음 빠져나갔다. 앞으로 스물세 번 남았다. 큰돈은 아니어도 달마다 나간다고 생각하니 아깝다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'write', emote: '돈', light: 'night', w: 4 },
    {
      t: '집주인 전화에 가슴이 철렁했는데 보증금 얘기가 아니었다. 손주가 학원을 또 그만뒀다며 {아이}은/는 어디 다니냐고 한 시간을 물으셨다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀',
      slip: { t: '보증금 천만 원을 보낸 다음 날, 집주인이 잘 먹었고 미안하다는 쪽지하고 빈 과일 상자를 두고 가셨다. 사정은 알겠는데 통장을 보면 속이 쓰리다.', place: 'door', who: 'couple', face: 'quiet', run: 'rest', emote: '...' },
    },
  ],
  'h-evict': [
    { t: '월세가 싼 집은 방이 하나 적다. {짝}이/가 {아이} 이삿짐은 안방에 넣자고 했다. 우리는 거실에서 자면 된다고 했지만 둘 다 마음이 무거웠다.', place: 'moving', who: 'family', face: 'quiet', run: 'walk', emote: '...' },
    { t: '할머니가 다리가 아프다며 경로당 여행에 안 가셨다. 돈을 아끼시는 걸 {아이}도 눈치챘는지, 제 저금통을 할머니 가방에 몰래 넣어 드렸다.', place: 'grandma', who: 'grandma', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 찬물로 머리를 감고 나왔다. 가스비를 아끼라고 한 적은 없는데 다 듣고 있었나 보다. 집주인하고 약속한 두 달이 얼마 안 남았다.', place: 'living', who: 'me', face: 'quiet', run: 'walk', emote: '...', fx: '스트레스+1' },
  ],
  'h-teeth': [
    { t: '이를 심은 할머니가 죽만 드신다고 전화하셨다. 그래도 {아이}한테 갈비를 사 주신다고 석 달 뒤 토요일로 벌써 예약까지 해 놓으셨다.', place: 'living', who: 'meOnly', face: 'home', run: 'phone' },
    { t: '할머니 댁 냉동실에 내가 만든 갈비찜이 그대로 있었다. 아까워서 안 드셨다는데 이가 아파서 못 드신 것 같다. 잘게 잘라 드려도 국물만 드셨다.', place: 'grandma', who: 'grandma', face: 'quiet', run: 'rest', emote: '...' },
    { t: '할머니가 한쪽으로만 씹다가 목에 담이 왔다. {아이}이/가 이 하나 마저 심으면 얼마냐고 물으니 말을 돌리셨다. 돈 걱정을 하시는 것 같다.', place: 'grandma', who: 'grandma', face: 'uneasy', run: 'talk', emote: '...' },
  ],
  'h-us-1': [
    { t: '화요일마다 {짝}과/와 영어 교실에 나란히 앉는다. {짝}이/가 나보다 훨씬 잘한다. 집에 오면 {아이}이/가 둘 다 숙제했냐고 묻는다.', place: 'academy', who: 'couple', face: 'focus', run: 'write', emote: '땀' },
    { t: '{짝}이/가 영어 공책을 이제 안 보여 준다. {아이}이/가 뭐 배우냐고 물으니 비밀이라고만 했다. 나 들으라고 하는 말 같아서 마음이 안 좋았다.', place: 'dinner', who: 'family', face: 'quiet', run: 'talk', emote: '...', fx: '부부-1' },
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
    { t: '보험 회사에서 또 똑같은 문자가 두 통 왔다. 이번에는 보험료를 빼 갔다는 문자다. {짝} 것이 더 비싸길래 밤에 둘이 앉아 약관을 읽어 봤다.', place: 'living', who: 'couple', face: 'focus', run: 'phone', emote: '돈', light: 'night' },
    { t: '{짝}과/와 분리수거를 하고 결혼기념일에 케이크를 산 편의점에 들렀다. 직원이 우리를 알아보고 오늘은 케이크 안 사냐고 물었다. 아이스크림만 사서 나왔다.', place: 'store', who: 'couple', face: 'shy', run: 'walk', emote: '♪', fx: '부부+1' },
    { t: '{아이}이/가 달력에 지나간 우리 결혼기념일을 표시하고 ‘둘 다 알고 있었음’이라고 써 놨다. {짝}도 나도 봤는데 아직 그 얘기를 못 꺼냈다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'walk', emote: '...', fx: '부부-1' },
  ],
  'c-movies': [
    { t: '{아이}이/가 계곡에서 오는 길에 결말을 찾아본 그 영화를 집에서 끝까지 봤다. 다 알면서도 무서운 장면에서는 내 팔을 꼭 잡았다.', place: 'living', who: 'me', face: 'startled', run: 'rest', emote: '!', light: 'night' },
    { t: '{아이}이/가 단톡방에 그 영화 결말을 물었더니, 네가 문제집 푼다고 불을 켜서 우리도 못 봤다는 답이 왔다. 애들한테 많이 미안해했다.', place: 'chat', who: 'child', face: 'sulky', run: 'phone', emote: '...', fx: '친구-1' },
  ],
  'f-comfy': [
    { t: '{그애} 얘기를 한 날부터 {아이}은/는 비빔면을 안 먹는다. 찬장에 다섯 개가 그대로 있다. 아직 마음이 안 풀린 것 같아 모르는 척하고 있다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 또 설거지를 하겠다고 했다. {그애}을/를 만나고 온 날에만 그런다. 무슨 일 있었는지 궁금한데 먼저 말할 때까지 기다리려고 한다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
    { t: '놀러 온 {친구}이/가 진짜 세 정거장 지나쳐서 우셨냐고 물었다. 내가 차인 얘기를 {아이}이/가 다 했나 보다. 하필 {짝}도 부엌에 있었다.', place: 'living', who: 'friend', face: 'giggle', run: 'talk', emote: '땀' },
  ],
  'c-noise': [
    { t: '수능이 끝나서 이제 방에서 해도 되는데 {아이}은/는 줄넘기를 들고 놀이터에 간다. {친구}이/가 기다린단다. 줄넘기는 묶인 채로 들고 왔다.', place: 'door', who: 'me', face: 'cheer', run: 'walk', emote: '♪' },
    { t: '아랫집 수능이 끝났는데 {짝}은/는 아직도 까치발로 걷는다. 열흘을 그랬더니 종아리가 뭉쳤단다. {아이}은/는 벌써 방에서 줄넘기를 뛴다.', place: 'living', who: 'family', face: 'giggle', run: 'walk', emote: '땀' },
  ],
  'c-fail': [
    { t: '이번에는 {아이}이/가 먼저 국밥집에 가자고 했다. 자사고에 떨어진 날 간 집이다. 일반고 얘기도 먼저 꺼내는 걸 보니 많이 괜찮아진 것 같다.', place: 'snack', who: 'family', face: 'home', run: 'talk' },
    { t: '{아이}이/가 집 앞 일반고까지 걸어 봤더니 6분 걸린다고 했다. {짝}은/는 아직도 자사고 추가 모집 화면을 본다. 접수는 지난주에 끝났다.', place: 'screen', who: 'partner', face: 'quiet', run: 'talk', emote: '...' },
  ],
  'c-pass': [
    { t: '자사고 예비 소집에 다녀오는 버스에서 {아이}이/가 영어 단어장을 꺼냈다. 옆자리 애도 단어장을 보고 있었다. 벌써 시작이구나 싶어 긴장됐다.', place: 'busStop', who: 'mate', face: 'focus', run: 'rest' },
    { t: '{친구}이/가 자사고 합격을 축하한다며 케이크를 사 왔다. 안 가기로 했다는 말을 아직 못 들은 거다. {아이}이/가 촛불을 끄고 나서야 말하는데 나도 민망했다.', place: 'living', who: 'friend', face: 'quiet', run: 'rest', emote: '...' },
    { t: '보름 동안 말이 없던 {짝}이/가 저녁을 먹다가 자사고 합격 화면을 뽑아 놨다고 했다. {아이}이/가 받아서 서랍에 넣었다. 이제 좀 풀린 것 같다.', place: 'dinner', who: 'family', face: 'quiet', run: 'rest', fx: '부부+1' },
  ],
  'c-vac2': [
    { t: '수학 시간에 옆자리 애가 대신 물어봐 달라고 해서 {아이}이/가 손을 들었는데, 선생님이 앞에 나와 풀어 보라고 하셨단다. 진땀을 뺐다고 한다.', place: 'classroom', who: 'teacher', face: 'startled', run: 'rest', emote: '땀' },
    { t: '토요일 아침에 {아이}이/가 수학책을 먼저 펴 놨다. 이번 단원은 나도 몰라서 {아이}이/가 나한테 설명해 줬다. 두 번 들어도 잘 모르겠다.', place: 'kitchen', who: 'me', face: 'focus', run: 'write' },
  ],
  'c-noise2': [
    { t: '밤 열 시에 {아이}이/가 의자를 안 끌면 아랫집 과외 선생님한테서 오늘은 아직이냐고 문자가 온다. {아이}은/는 누운 채로 발로 의자를 끈다.', place: 'room', who: 'child', face: 'sleepy', run: 'down', emote: '땀', light: 'night' },
    { t: '엘리베이터에 이번에는 자기가 시험 기간이라고 부탁드린다는 종이가 붙었다. 떡을 갖다준 그 대학생이다. {아이}이/가 줄넘기를 들고 내려갔다.', place: 'elevator', who: 'child', face: 'home', run: 'walk' },
  ],
  'c-fakephone': [
    { t: '{아이}이/가 앞니가 벌어진 것 같다며 치과에 가자고 했다. 멀쩡한데, 헌 폰 사진을 본 반 애들이 자꾸 앞니만 쳐다봐서 신경이 쓰인단다.', place: 'living', who: 'me', face: 'uneasy', run: 'talk', emote: '...', fx: '스트레스+1' },
    {
      t: '{아이}이/가 앞니 빠진 사진을 지우려다가 비밀번호를 열 번 틀려서 내 헌 폰이 잠겼다. 비밀번호는 {아이} 생일인데 그건 생각도 못 했단다.', place: 'living', who: 'me', face: 'sulky', run: 'phone', emote: '욱',
      slip: { t: '담임 선생님이 아침마다 {아이}이/가 낸 휴대폰만 한 번씩 켜 보신다. {아이}은/는 첫 화면에 ‘이번에는 진짜입니다’라고 써 놨다.', place: 'classroom', who: 'teacher', face: 'shy', run: 'phone', emote: '땀' },
    },
  ],
  'c-subject': [
    { t: '{아이}이/가 고른 과목이 사람이 모자라서 없어질 뻔했다. 쉬는 시간마다 옆 반을 돌며 네 명을 데려왔단다. 그렇게까지 듣고 싶어 하는 줄 몰랐다.', place: 'hallway', who: 'mate', face: 'proud', run: 'talk', emote: '반짝' },
    { t: '{아이}이/가 2학년 과목을 듣는 사람이 제일 많은 걸로만 채워서 냈다. 재밌겠다던 과목은 지우고 없었다. 내가 너무 겁을 줬나 싶다.', place: 'paper', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '의욕-1' },
    { t: '뭐가 되냐고 내가 물은 그 과목으로 할 수 있는 일을 {아이}이/가 서른 가지 넘게 찾아서 방문에 붙였다. 이 정도면 시켜 봐야겠다.', place: 'shutDoor', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀' },
  ],
  'c-mock': [
    { t: '할머니가 경로당 친구분 손주가 푸는 수학 문제집을 보내셨다. 전국 1등이니 모르는 걸 가르쳐 주라고 하신다. {아이}은/는 답지부터 사러 나갔다.', place: 'door', who: 'child', face: 'uneasy', run: 'walk', emote: '땀' },
    { t: '내가 {아이} 등급을 사실대로 쓴 다음부터 {짝}은/는 가족 단톡방에 하늘 사진만 올린다. 할머니만 등급보다 밥이라고 꼬박꼬박 답하신다.', place: 'chat', who: 'couple', face: 'quiet', run: 'phone', emote: '...' },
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
    { t: '{아이}이/가 6월 모의고사 성적표를 내밀었다. 제목만 읽고 찍었다던 국어 지문 두 개가 다 틀려 있었다. 오늘은 장어 없냐길래 고등어를 구워 줬다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '...', w: 4 },
    { t: '늦잠을 잔 {아이}이/가 칫솔을 물고 뛰어나갔다. 지각 안 한다고 장어까지 먹은 지 얼마나 됐다고. 1분 남기고 들어갔다는 문자가 왔다.', place: 'door', who: 'child', face: 'startled', run: 'walk', emote: '땀' },
    { t: '{아이}이/가 틀린 문제를 물어보러 왔다가 반찬이 멸치인 걸 보고 돌아섰다. 한 문제에 장어를 한 점씩 줬더니 버릇이 됐다.', place: 'kitchenNight', who: 'me', face: 'sulky', run: 'walk', emote: '돈' },
  ],
  'd-selfworth': [
    { t: '현관문을 열자마자 {아이}이/가 허리 또 아프냐고 물었다. 파스 냄새로 알았단다. {짝}도 모르는데. {아이}이/가 장바구니를 뺏어 들고 갔다.', place: 'door', who: 'me', face: 'home', run: 'walk', emote: '♥' },
    { t: '{아이} 필통에서 내가 써 준 ‘잘하는 것 여섯 개’가 나왔다. 7번으로 ‘이 글씨를 읽을 줄 앎’이라고 써 놨다. 여태 갖고 다니는 줄 몰랐다.', place: 'desk', who: 'meOnly', face: 'home', run: 'rest', emote: '♥', fx: '의욕+1' },
    { t: '{짝}이/가 이번 주에만 세 번째 라면을 끓여 달라고 했다. {아이}은/는 물 맞추는 거 말고 딴 걸 잘할 걸 그랬다고 투덜거리면서 일어났다.', place: 'kitchenNight', who: 'partner', face: 'sulky', run: 'walk', emote: '땀' },
  ],
  'd-pill': [
    null,
    { t: '저녁 공부를 하나 뺐더니 {아이}이/가 열한 시에 자고 아침밥을 먹는다. 다른 애들은 두 시에 잔다는데, 우리 애만 재워도 되나 불안하기는 하다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', fx: '피로-1' },
    { t: '내가 ‘불법이고 위험해요’라고 쓴 날부터 단톡방에 글이 없다. 나만 빼고 새로 만든 모양이다. 그래도 2반 엄마가 오늘은 애를 재웠다고 알려 줬다.', place: 'chat', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...', fx: '정보-1' },
  ],
  'd-susi': [
    { t: '{아이}이/가 수시 원서 마지막 칸에 넣은 대학을 “{나} 대학”이라고 부른다. 그때마다 {짝} 눈치가 보인다. 내가 너무 우겼나 싶다.', place: 'dinner', who: 'family', face: 'sulky', run: 'talk', emote: '...', fx: '부부-1' },
    { t: '{짝}이/가 재수 학원비를 적어서 식탁 유리 밑에 끼워 놨다. 한 장은 질러 보기로 한 날부터다. 밥 먹을 때마다 보여서 입맛이 떨어진다.', place: 'kitchenNight', who: 'couple', face: 'focus', run: 'rest', emote: '돈', light: 'night' },
    { t: '{아이}이/가 고른 과를 {짝}과/와 찾아봤는데 홈페이지를 읽어도 뭘 배우는지 모르겠다. 할머니가 물으셔서 요즘 뜨는 데라고만 말씀드렸다.', place: 'screen', who: 'couple', face: 'focus', run: 'phone', emote: '?' },
  ],
  'd-bet-july': [
    { t: '{아이}이/가 짝꿍한테 빌린 1학기 필기에 치킨 양념을 묻혔다. 미안해서 한 마리를 더 사 줬는데 이번에도 계산은 내가 했다.', place: 'desk', who: 'mate', face: 'shy', run: 'write', emote: '돈', fx: '현금-2' },
    {
      t: '{아이}은/는 토요일에도 아침 여덟 시 사십 분이면 시계를 놓고 모의고사를 푼다. 국어가 끝날 때까지 {짝}도 나도 화장실 물을 못 내린다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', emote: '땀',
      slip: { t: '{아이}이/가 {친구}한테 전화해서 2학기 시험 범위를 물었다. 5월에 안 본다고 버린 학교 시험이다. 늦었지만 다시 챙긴다니 다행이다.', place: 'desk', who: 'child', face: 'quiet', run: 'phone', emote: '...', w: 5 },
    },
  ],
  'd-youtube': [
    { t: '새벽에 몰래 보던 영상을 {짝}이/가 이제 저녁에 거실에서 튼다. 지나가던 {아이}이/가 그 6등급이던 사람은 오늘도 자냐고 물었다.', place: 'living', who: 'family', face: 'giggle', run: 'rest', emote: '♪', light: 'night' },
    { t: '새벽 네 시에 눈이 떠져서 그 영상 댓글을 또 열었다. {아이} 태명으로 새 댓글이 있었다. ‘옆에 분도 주무세요.’ 옆에서 {짝}이/가 자는 척을 했다.', place: 'living', who: 'couple', face: 'startled', run: 'phone', emote: '!', light: 'night' },
    { t: '{짝}이/가 이제 새벽에 영상은 안 보는데 대신 냉장고를 닦는다. 세 시에 나가 보니 반찬통을 다 꺼내 놨다. 걱정돼서 같이 앉아 있다가 들어왔다.', place: 'kitchenNight', who: 'couple', face: 'sleepy', run: 'rest', emote: '...', light: 'night' },
  ],
  'd-baekil': [
    { t: '별명이 ‘백일이’가 되니 반 애들이 수능까지 며칠 남았는지 {아이}한테 묻는다. {아이}은/는 틀리면 안 된다며 아침마다 달력을 세어 보고 나간다.', place: 'classroom', who: 'mate', face: 'giggle', run: 'talk', emote: '땀' },
    { t: '{아이} 반 애가 아기가 웃는 백일 떡 뚜껑을 필통에 붙이고 다닌단다. 스티커만 떼느라 나는 못 본 거다. {아이}은/는 그 필통만 보면 창피하다고 한다.', place: 'kitchen', who: 'me', face: 'shy', run: 'walk', emote: '...' },
  ],
  'd-wonseo-moms': [
    { t: '반장 엄마와 내가 상자를 잘못 버려서 재활용장에 안내문이 크게 붙었다. 그 앞에서 또 마주쳤는데 둘 다 원서 얘기는 안 꺼냈다.', place: 'playground', who: 'leader', face: 'uneasy', run: 'rest', emote: '땀' },
    { t: '재활용 버리는 날, 반장 엄마가 있나 창문으로 먼저 내다보다가 그 집 창문에 선 반장 엄마와 눈이 마주쳤다. 그 집도 나를 피하고 있었나 보다.', place: 'living', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀' },
    { t: '안내 책자 상자로 얼굴을 가린 날부터 다들 우리가 그 대학에 넣은 줄 안다. 통학 버스 시간표까지 보내 줘서 그냥 고맙다고 했다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀' },
  ],
  'd-goodnight': [
    {
      t: '밤마다 소파에 누워 자는 척하면 {아이}이/가 이불을 덮어 주고 간다. 그게 좋아서 또 나가 보니 어제는 {짝}이/가 먼저 누워 있었다.', place: 'living', who: 'couple', face: 'giggle', run: 'sleep', emote: 'zzz', light: 'night',
      slip: { t: '새벽 한 시에 소파에 누워 자는 척하는데 {아이}이/가 식빵을 구워서 갖다줬다. 꼬르륵 소리가 다 들렸단다. 이제 자는 척은 못 하겠다.', place: 'living', who: 'me', face: 'giggle', run: 'rest', emote: '♪', light: 'night' },
    },
    { t: '내가 “너도 잘 자” 하는 바람에 {아이}이/가 발가락을 찧은 뒤로는 거실 불을 켜 놓고 인사한다. 쑥스러워하면서도 이제는 꼭 잘 자라고 한다.', place: 'living', who: 'me', face: 'home', run: 'talk', light: 'night', fx: '신뢰+1' },
    { t: '“오늘은 진짜 짜.” {아이}이/가 내가 끓인 국에 물을 부었다. 저번에는 안 짜다고 둘러대더니. 요즘 신경 쓸 게 많아서 간도 못 맞추고 있다.', place: 'dinner', who: 'me', face: 'home', run: 'talk' },
  ],
  'e-sea-late': [
    { t: '강릉 횟집에서 같이 먹은 집이 사진을 보내왔다. 일곱 살인 그 집 애하고 고3인 {아이}이/가 파도 앞에서 똑같이 입을 벌리고 웃고 있다.', place: 'chat', who: 'family', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '{아이}이/가 강릉에서 먹은 순두부를 끓이다가 냄비를 넘겼다. 맛은 많이 달랐지만 셋이 다 먹었다. 가스레인지는 {짝}이/가 닦았다.', place: 'kitchen', who: 'partner', face: 'focus', run: 'rest', emote: '땀' },
    { t: '새 달력을 걸자 {아이}이/가 12월 25일에 ‘강릉, 밥은 내가’라고 썼다. 녹음만 해 두면 또 잊는단다. 말만이라도 고마웠다.', place: 'kitchen', who: 'family', face: 'home', run: 'write', emote: '♪' },
  ],
  // ── 우리 집 ──
  'f-bottle': [
    { t: '밤 아홉 시에 {아이}이/가 먼저 내일 준비물은 없다고 말해 줬다. 아침에 한 번 난리를 겪은 뒤로 빈 페트병도 안 버리고 모아 둔다.', place: 'kitchenNight', who: 'family', face: 'home', run: 'talk', light: 'night', w: 2 },
    { t: '{친구}이/가 페트병을 잘라 나눠 준 화분에서 싹이 났다. {아이}은/는 {친구}한테 전화하고 {짝}한테 말하고 나한테는 맨 나중에 말했다. 좀 서운하다.', place: 'living', who: 'child', face: 'cheer', run: 'phone', emote: '반짝' },
    { t: '옆집 아저씨가 빈 페트병 세 개를 우리 문 앞에 두고 가셨다. 재활용 통을 뒤지던 나를 기억하신 거다. 창피하면서도 고마웠다.', place: 'door', who: 'neighborDad', face: 'startled', run: 'rest', emote: '땀' },
  ],
  'f-library': [
    { t: '둘이 도시락을 두고 나가서 토요일에 도서관으로 갖다줬다. {짝}은/는 이력서를 쓰고, 자리를 맡아 준 {아이}은/는 그 옆에서 코를 골며 자고 있었다.', place: 'library', who: 'partner', face: 'sleepy', run: 'doze', emote: 'zzz' },
    { t: '회사 그만둔 걸 {아이}한테 말한 뒤로 {짝}이/가 셔츠를 안 다린다. {아이}이/가 아침에 도서관 잘 다녀오라고 인사했다. 말하길 잘했다 싶다.', place: 'door', who: 'partner', face: 'home', run: 'talk', fx: '짝신뢰+1' },
    { t: '{짝}이/가 도서관에서 캔 커피를 또 받아 왔다. 이번에는 집에 언제 말하냐는 쪽지가 붙어 있었단다. 우리도 {아이}한테 어떻게 말할지 모르겠다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...', light: 'night' },
  ],
  'z-far-talk': [
    { t: '일요일에 보고 온 월세 집에는 우리 식탁이 안 들어간다. {짝}이/가 줄자로 몇 번을 다시 쟀다. {아이}은/는 식탁은 버리지 말자고 했다.', place: 'dinner', who: 'family', face: 'sulky', run: 'talk', emote: '욱' },
    { t: '{짝} 휴대폰에서 부동산 알림이 밥 먹는 내내 진동으로 울렸다. {아이}이/가 지진이냐고 해서 웃기는 했는데 마음은 안 편했다.', place: 'dinner', who: 'family', face: 'startled', run: 'rest', emote: '...' },
    { t: '{짝}이/가 그 월세 집이 나갔다고 했다. {아이}이/가 다행이라고 하니까 {짝}은/는 밥을 남기고 일어났다. 나도 뭐라고 해야 할지 몰랐다.', place: 'kitchenNight', who: 'family', face: 'quiet', run: 'talk', emote: '...', light: 'night', fx: '부부-1' },
  ],
  'z-owner-son': [
    { t: '집주인이 여덟 살 아들을 데려왔는데, 그 애가 {아이} 방을 열고 여기가 제 방이냐고 물었다. {아이}은/는 문을 막았고 나는 속이 상했다.', place: 'living', who: 'landlord', face: 'startled', run: 'talk', emote: '!' },
    { t: '{아이}이/가 새 집을 보러 다니며 매긴 변기 점수에서 우리 집은 5점으로 꼴찌였다. {짝}이/가 부속을 사 와서 고쳤더니 7점으로 올려 줬다.', place: 'fridge', who: 'family', face: 'focus', run: 'write', emote: '♪' },
    { t: '집주인이 아들이 고마워한다며 젤리 봉지 사진을 보냈다. 월세 5만 원씩 1년 치를 벌써 보낸 뒤라 하나도 안 반가웠다.', place: 'chat', who: 'couple', face: 'uneasy', run: 'phone', emote: '?' },
  ],
})
