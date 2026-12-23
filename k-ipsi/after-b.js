'use strict'
// 고른 일의 그 뒤. 중학교 이야기(b-)와, 자주 나오는 고비(h-) · 고등학교(c-, d-) · 우리 집(f-, z-) 이야기의 줄이다.
Object.assign(afterBook, {
  // ── 중1 ──
  'b-uniform': [
    { t: '{아이} 교복 재킷 겨드랑이가 터졌다. 점심시간에 철봉에 매달렸다고 한다. 몸에 딱 맞는 걸로 바꿔 온 옷이다. {아이}은/는 집까지 팔을 옆구리에 붙이고 걸어왔다.', place: 'door', who: 'me', face: 'uneasy', run: 'walk', emote: '땀' },
    { t: '{아이} 교복 소매에 급식 국이 또 묻었다. 손등을 덮는 소매가 숟가락보다 먼저 닿는다. 밤마다 소매 끝만 빨아서 넌다. 내일 급식은 카레다.', place: 'living', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
    { t: '{짝}이/가 줄인 소매 한쪽이 풀렸다. {아이}은/는 며칠을 그냥 입고 다녔다. “{다른부모} 또 밤새울까 봐.” {짝}이/가 그 말을 듣고 반짇고리를 꺼냈다.', place: 'living', who: 'partner', face: 'home', run: 'talk', light: 'night' },
  ],
  'b-folder': [
    { t: '할머니가 {아이}이/가 쓰던 폴더폰으로 {친구}한테 전화를 세 번 거셨다. 내가 단축 번호 1번을 안 바꿔 드렸다. {친구}은/는 세 번 다 끊지 않고 안부를 여쭸다.', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '{친구}이/가 단톡방 소식이라며 내일은 체육복을 입고 오면 된다고 했다. 교문에 가 보니 {아이}만 체육복이었다. 폴더폰으로는 확인할 데가 없었다.', place: 'gate', who: 'child', face: 'uneasy', run: 'walk', emote: '...' },
    { t: '폴더폰을 계속 쓰는 값으로 첫 3만 원을 줬다. {아이}은/는 그 돈으로 {친구}한테 떡볶이를 샀다. 쉬는 시간마다 단톡방을 보여 주는 값이라고 한다.', place: 'snack', who: 'friend', face: 'giggle', run: 'rest', emote: '돈' },
  ],
  'b-cars': [
    { t: '{친구}이/가 우리 차 번호를 외웠다. 내가 학원 앞을 그냥 지나가면 “한 바퀴 남았다!” 하고 컵라면에 물을 붓는다. 오늘은 두 바퀴를 돌았다.', place: 'carsNight', who: 'meOnly', face: 'sleepy', run: 'ride', emote: '땀', light: 'night' },
    { t: '학원 앞에 차를 대자 {아이}이/가 바로 탔다. 손에 컵라면이 없었다. “안 먹었어?” “2분에는 못 먹어. 뜨거워서.” 집에 오는 동안 {아이} 배에서 소리가 났다.', place: 'carBack', who: 'child', face: 'quiet', run: 'ride', light: 'night' },
    {
      t: '편의점 아주머니가 나를 보더니 젓가락을 세 벌 꺼내 놓으셨다. {친구}이/가 내 컵라면에도 벌써 물을 부어 놨다. 바지 단추가 안 잠겨서 서서 먹었다.', place: 'store', who: 'friend', face: 'giggle', run: 'rest', emote: '♪', light: 'night',
      slip: { t: '{아이}이/가 편의점 앞에서 망을 본다. 라면을 먹다가 주차 과태료 4만 원을 냈기 때문이다. 단속 차가 보이면 “라면!” 하고 외치기로 했다.', place: 'store', who: 'child', face: 'focus', run: 'rest', emote: '!', light: 'night' },
    },
  ],
  'b-dinner': [
    { t: '저녁 여섯 시에 문을 여니 {친구} 뒤로 처음 보는 애가 둘 더 서 있었다. “여기 밥 주신다고 해서요.” 이번 달에는 쌀을 열흘 일찍 샀다.', place: 'door', who: 'friend', face: 'startled', run: 'walk', emote: '땀', fx: '현금-2' },
    { t: '{친구}이/가 밥값이라며 들고 온 두부가 여섯 모다. 그만 가져오라고 했더니 {친구}이/가 안 온다. 저녁에 {아이}이/가 두부를 들고 {친구}네로 갔다.', place: 'fridge', who: 'me', face: 'uneasy', run: 'walk', emote: '...' },
    { t: '{아이}이/가 영어 학원 단어 시험을 반이나 틀려 혼자 남았다. 그사이 {친구}은/는 컵라면을 먹고 집에 갔다. 그 컵라면 10분 때문에 다니는 학원이다.', place: 'academy', who: 'child', face: 'sulky', run: 'write', emote: '...', light: 'night' },
  ],
  'b-noexam': [
    { t: '“4만 원 내고 보신 모의시험이요, 맞춤 상담 해 드릴게요.” 최 실장이 또 전화했다. 옆에서 {아이}이/가 물었다. “시험은 내가 봤는데 왜 {나}을/를 불러?”', place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '돈' },
    null,
    { t: '{아이}이/가 집에서 마들렌을 또 구웠다. {이웃} 엄마한테 한 접시 보냈더니 빈 접시에 모의시험 안내문이 얹혀 돌아왔다. 이번에는 4만 5천 원이다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', emote: '땀' },
  ],
  'b-parent-exam': [
    { t: '{아이}이/가 시험지를 또 내밀었다. 3번은 이번에도 ‘어제 저녁에 내가 한 말’이다. 나는 두 줄을 꽉 채웠다. {아이}이/가 빨간 펜을 돌리다가 50점을 줬다.', place: 'desk', who: 'me', face: 'focus', run: 'write', fx: '신뢰+1' },
    { t: '시험에서 서로 답을 베낀 벌은 {아이}이/가 정했다. {짝}은/는 제일 싫어하는 가지를 볶고 나는 욕실을 닦았다. {아이}은/는 가지볶음을 두 접시 먹었다.', place: 'dinner', who: 'family', face: 'giggle', run: 'rest', emote: '♪' },
    { t: '“토요일에 {친구} 와. 나 지금 말했다?” {아이}이/가 {짝}을/를 불러다 증인으로 세웠다. 내가 3번 문제를 따진 다음부터 중요한 말은 꼭 둘이 있을 때 한다.', place: 'living', who: 'family', face: 'focus', run: 'talk', emote: '땀' },
  ],
  'b-ankle': [
    { t: '{아이}이/가 새 교복 재킷 속에 후드티를 입고, 그 속에 체육복까지 입었다. 두 치수 큰 걸 사서 다 들어간다. 허리가 안 굽혀져서 신발은 내가 신겨 줬다.', place: 'door', who: 'me', face: 'school', run: 'rest', emote: '♪' },
    { t: '졸업한 전 주인이 학교에 왔다가 {아이}이/가 입은 교복을 알아봤다. “그 안주머니에 5만 원 없었어?” 저녁 내내 {아이}이/가 재킷을 뒤집어 놓고 더듬었다.', place: 'gate', who: 'mate', face: 'startled', run: 'talk', emote: '?' },
    { t: '학교에서 단체 사진값을 걷었다. {아이}은/는 짧은 소매 밖으로 손목이 다 나왔다며 싫다고 했다. 그래도 한 장 샀더니 손목 자리에 스티커를 붙여 놨다.', place: 'paper', who: 'me', face: 'sulky', run: 'rest', emote: '...' },
  ],
  'b-exam-mid': [
    { t: '{아이}이/가 수학 쪽지 시험지를 반으로 접어서 내밀었다. 동그라미가 많은 쪽이다. “이쪽부터 봐.” 내가 다 보고 나서야 틀린 쪽을 펴 줬다.', place: 'paper', who: 'me', face: 'focus', run: 'rest' },
    { t: '{아이}이/가 비밀번호를 알면서 초인종을 눌렀다. “나 급식 두 번 먹었다!” 시험지를 들고 다시 들어온 날부터 이런다. 나는 젖은 손으로 나가서 “와!” 했다.', place: 'door', who: 'me', face: 'cheer', run: 'cheer', emote: '♪', fx: '신뢰+1' },
    { t: '{아이}이/가 수행평가 점수를 {짝}한테만 말했다. “{나}은/는 몇 점부터 A인지 찾아볼 거잖아.” 나는 그걸 찾으려고 벌써 휴대폰을 들고 있었다.', place: 'dinner', who: 'family', face: 'sulky', run: 'talk', emote: '...' },
  ],
  'b-exam-low': [
    { t: '회의에서 모르는 걸 모른다고 말했다. {아이}이/가 빈칸으로 낸 수학 서술형이 생각나서였다. 박 부장이 나를 빤히 봤다. {아이}한테 말하니 “그래서 혼났어?” 했다.', place: 'kitchenNight', who: 'me', face: 'home', run: 'talk', light: 'night' },
    null,
    { t: '{아이}이/가 수학 학원을 하루 더 가면서 문제집도 한 권 늘었다. 가방을 메다가 뒤로 넘어질 뻔했다. 같이 등록한 애 하나는 벌써 윗반으로 올라갔다.', place: 'academy', who: 'child', face: 'sleepy', run: 'walk', emote: '땀' },
  ],
  'b-phone-due': [
    { t: '{아이} 새 휴대폰에 하루 사용 시간이 떴다. 여섯 시간 이십 분이다. 기말고사가 코앞이라고 말하려는데 {아이}이/가 먼저 말했다. “여덟 달 밀린 거 쓰는 거야.”', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '땀', fx: '집중-1' },
    { t: '냉장고에 휴대폰 전단지 뒷면이 붙었다. ‘기말고사 끝나면’에 빨간 동그라미가 있고, 그 옆에 할머니 글씨로 ‘나도 들었다’라고 쓰여 있다.', place: 'fridge', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀' },
    { t: '제일 싼 휴대폰이라 사진 몇 장에 벌써 꽉 찼다. {아이}이/가 하나씩 지우다가 {짝} 콧구멍 사진에서 멈췄다. 그건 두고 내 사진을 지웠다.', place: 'living', who: 'family', face: 'giggle', run: 'phone', emote: '♪' },
  ],
  'b-blank': [
    { t: '{친구}이/가 수학 서술형에 ‘선생님 힘내세요’라고 써서 0점을 받았다. 아무거나 쓰면 1점 준다던 {아이}한테 따지러 왔다가 둘이 그 문제를 풀고 있다.', place: 'desk', who: 'friend', face: 'giggle', run: 'write', emote: '욱' },
    { t: '{아이}이/가 타이머를 켜고 수학 문제집을 폈다. 막히면 넘어가는 연습이다. 3분 만에 맨 끝 장까지 넘어갔다. 푼 문제는 두 개다.', place: 'desk', who: 'child', face: 'focus', run: 'write', emote: '땀' },
  ],
  'b-report': [
    { t: '냉장고에 붙은 ‘우리 가족’ 그림을 들추면 {아이} 성적표가 나온다. 할머니가 오셔서 그림만 칭찬하고 가셨다. {아이}이/가 그제야 방에서 나왔다.', place: 'fridge', who: 'grandma', face: 'quiet', run: 'walk' },
    { t: '서랍에서 건전지를 찾는데 {아이} 성적표가 나왔다. 뒷면에 {아이} 글씨로 ‘여기 숨겼네’라고 적혀 있었다. 건전지만 꺼내고 서랍을 도로 닫았다.', place: 'living', who: 'meOnly', face: 'startled', run: 'rest', emote: '...', fx: '신뢰-1' },
    null,
  ],
  'b-toilet': [
    { t: '{이웃} 엄마가 사진을 보내왔다. 자기 집 화장실 문에 {이웃} 성적표가 두 장 붙어 있다. ‘효과가 있어요~’ {아이}은/는 {이웃}을/를 피해 계단으로 다닌다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀' },
    { t: '{이웃} 엄마가 소개한 {약한과목} 선생님이 전화하셨다. 화장실에서 성적표를 본 {이웃} 엄마가 첫 수업 날짜까지 잡아 놨다. 거절하느라 {짝}과/와 진땀을 뺐다.', place: 'living', who: 'couple', face: 'uneasy', run: 'phone', emote: '땀' },
    { t: '{이웃} 엄마가 커피를 사 들고 와서 자랑했다. {이웃}이/가 처음으로 성적표를 식탁에 두고 나갔다. ‘화장실에는 붙이지 말 것’이라는 쪽지가 위에 얹혀 있었다.', place: 'living', who: 'moms', face: 'home', run: 'talk', emote: '♪' },
  ],
  // ── 중2 ──
  'b-fit': [
    { t: '현관 문틀에 키 눈금이 또 하나 생겼다. 보름 만에 {아이}이/가 혼자 잰 거다. 저번 눈금과 거의 붙어 있다. “발뒤꿈치 안 들었어.” 안 물어봤는데 말했다.', place: 'moments2:9', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 우유를 따르다가 반 컵에서 멈췄다. “더 크면 교복 또 사야 되잖아.” 내년에 또 사야겠다고 한 내 말이 걸렸나 보다. 내가 컵을 마저 채웠다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest' },
  ],
  'b-range': [
    { t: '중간고사가 끝났는데 내신 대비반에서 문자가 왔다. ‘기말 대비는 오늘부터입니다.’ 또 12만 원이다. {아이} 책상에는 똑같은 학교 프린트가 두 벌 있다.', place: 'desk', who: 'me', face: 'uneasy', run: 'phone', emote: '돈', w: 4 },
    {
      t: '{아이}이/가 학원에서 옆자리 애 공책을 빌려 왔다. 열흘 쉬는 동안 나간 두 단원이다. 그 애도 졸았는지 가운데 세 쪽은 지렁이가 기어간 글씨다.', place: 'desk', who: 'child', face: 'uneasy', run: 'write', emote: '땀', w: 4,
      slip: { t: '{아이}이/가 학교 프린트를 또 학원 사물함에 두고 왔다. 중간고사 때도 거기 둔 걸 모르고 {친구} 걸 밤새 베꼈다. 이번에는 수행평가가 내일이다.', place: 'desk', who: 'child', face: 'sulky', run: 'walk', emote: '땀', w: 4 },
    },
    { t: '{아이}이/가 요즘 숙제를 안 해 온다고 학원에서 전화가 왔다. 여태 학교 수업 시간에 하던 숙제다. 학교 선생님은 {아이}이/가 수업을 듣는다고 좋아하셨다.', place: 'living', who: 'me', face: 'uneasy', run: 'phone', emote: '?' },
  ],
  'b-range-self': [
    { t: '중간고사가 끝났는데 {아이} 계획표에는 네 칸이 남았다. {아이}이/가 제목에서 ‘중간’만 지우고 ‘기말’이라고 썼다. 색칠은 다시 안 해도 된다며 좋아했다.', place: 'desk', who: 'child', face: 'giggle', run: 'write', emote: '♪', w: 4 },
    { t: '내가 치운 시험 계획표가 {아이} 책상에 돌아와 있었다. 재활용 상자에서 도로 꺼낸 거다. 국어 1단원 칸에 ‘이건 {나}이/가 시켜서 함’이라고 쓰여 있다.', place: 'desk', who: 'me', face: 'sulky', run: 'write', emote: '욱' },
    { t: '저녁을 먹고 누우려는데 {아이}이/가 내 운동화를 들고 왔다. 매일 걷겠다던 내 계획표가 사흘 밀렸다. “갔다 와.” 자기는 중간고사가 끝났다며 소파에 누웠다.', place: 'door', who: 'me', face: 'giggle', run: 'rest', emote: '땀', w: 4 },
  ],
  'b-parents': [
    { t: '{아이}한테 ‘올 때 우유’라고 카톡을 보냈더니 하트가 하나 왔다. “어버이날에 스무 개 보냈잖아. 하나씩 갚는 중이야.” 우유는 안 사 왔다.', place: 'chat', who: 'me', face: 'giggle', run: 'phone', emote: '♥' },
    { t: '서랍에서 작년 어버이날 카네이션을 찾아 식탁에 세웠다. {아이}이/가 그걸 뒤집어 보였다. ‘1학년 3반 22번. 5월 7일까지 제출.’ 숙제 검사 도장도 있었다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'rest', emote: '...' },
    { t: '{짝}이/가 휴대폰 첫 화면을 ‘{다른부모}도 ㅅㄹㅎ’로 바꾸고 회사에서도 보여 줬다. 그 말을 들은 {아이}은/는 {짝}한테 카톡을 보낼 때 마침표까지 찍는다.', place: 'living', who: 'partner', face: 'shy', run: 'phone', emote: '♪', light: 'night' },
  ],
  'f-bowls': [
    { t: '엘리베이터에서 만난 {이웃} 엄마가 보온 도시락을 들어 보였다. “이제 차에서도 밥 먹여요~” 뒤에 선 {이웃}은/는 {아이}을/를 보고도 바닥만 봤다.', place: 'elevator', who: 'rival', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{이웃}이/가 또 저녁을 먹으러 왔다. 이번에는 쪽지를 들고 왔다. ‘6시 50분까지. 다 먹으면 문자 주세요.’ {이웃} 엄마 글씨다. 나는 시계를 보며 밥을 펐다.', place: 'dinner', who: 'rival', face: 'home', run: 'rest', emote: '땀' },
    {
      t: '엘리베이터에서 {이웃} 엄마가 물었다. “저희 애, 정말 못 보셨어요?” 나는 층수만 봤다. 집에 오니 {이웃} 운동화가 우리 신발장 맨 안쪽에 숨겨져 있었다.', place: 'elevator', who: 'moms', face: 'uneasy', run: 'rest', emote: '땀',
      slip: { t: '{이웃} 엄마가 단톡방에서 내 글에만 답을 안 한다. 못 봤다고 했다가 {이웃} 운동화를 들킨 뒤다. {이웃}이/가 안 오니 {아이}이/가 제육볶음을 남겼다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '정보-1' },
    },
  ],
  'b-summer-off': [
    { t: '{아이} 수학 문제집을 털었더니 동해 모래가 나왔다. 수박 물에 번진 3번은 아직 빈칸이다. 빠진 날을 채우느라 토요일마다 보충 수업에 간다.', place: 'desk', who: 'me', face: 'sleepy', run: 'write' },
    { t: '{짝}이/가 의자에서 일어날 때마다 허리를 짚는다. 계곡까지 하루에 일곱 시간 반을 운전한 탓이다. {아이}은/는 또 가자고 한다. 휴게소까지만.', place: 'living', who: 'family', face: 'giggle', run: 'rest', emote: '땀', fx: '짝체력-1' },
    { t: '{친구}이/가 제주도에 다녀와서 초콜릿을 하나 줬다. {아이}이/가 그걸 셋으로 잘라 {짝}한테도 주고 나한테도 줬다. “우리도 갔다 온 걸로 하자.”', place: 'living', who: 'family', face: 'home', run: 'rest', emote: '...' },
  ],
  'b-blue': [
    { t: '{아이}이/가 밤 열한 시마다 말없이 폰을 내놓는다. 내 머리맡에 뒀더니 새벽 두 시까지 ‘자?’ ‘안 자’ 하는 알림이 울렸다. 이번에는 내가 못 잤다.', place: 'living', who: 'meOnly', face: 'sleepy', run: 'phone', emote: '욱', light: 'night', fx: '체력-1' },
    { t: '“10분만 더.” {아이}이/가 밤마다 하는 말이 됐다. 어제는 네 번 들었다. 아침에 깨우러 가니 폰이 이번에는 볼에 붙어 있었다.', place: 'room', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz' },
    null,
  ],
  'b-blue-after': [
    { t: '폰 바구니 옆 ‘회사 일 제외’ 종이에 {아이}이/가 한 줄을 보탰다. ‘숙제도 회사 일임.’ 새벽 한 시에 나가 보니 바구니에 폰이 한 대도 없었다.', place: 'living', who: 'meOnly', face: 'startled', run: 'walk', emote: '...', light: 'night' },
    { t: '존댓말을 쓰는 벌은 끝났다. 새벽에 물을 마시러 나갔더니 이번에는 {아이} 손이 폰 바구니에 들어가 있었다. {아이}이/가 먼저 말했다. “아직 안 주무셨어요?”', place: 'living', who: 'me', face: 'startled', run: 'rest', emote: '!', light: 'night' },
    { t: '밤마다 셋이 거실 바닥에 앉아 폰을 딱 10분만 보기로 했다. 어제는 {짝}이/가 담요를 가져와서 한 시간을 봤다. 아침에 {아이}이/가 국그릇 앞에서 졸았다.', place: 'kitchen', who: 'family', face: 'sleepy', run: 'doze', emote: 'zzz' },
  ],
  'b-essay': [
    { t: '네 줄로 다시 쓴 국어 숙제가 돌아왔다. 짧다고 점수가 깎였다. 선생님이 ‘거울은 잘 안 본다’ 옆에 ‘왜?’라고 쓰셨다. {아이}이/가 거기에 답을 쓰고 있다.', place: 'desk', who: 'child', face: 'focus', run: 'write', emote: '?' },
    { t: '국어 선생님이 {아이}의 구겨진 숙제를 교무실 책상 유리 밑에 끼워 두셨다. ‘자도 졸리다.’ 심부름 간 {아이}이/가 보고 와서 창피하다며 이불을 썼다.', place: 'room', who: 'child', face: 'shy', run: 'down', emote: '땀' },
    null,
  ],
  'b-essay-after': [
    { t: '학교 소식지에 {아이} 글 ‘4교시의 나’가 실렸다. 이름 옆에 ‘직접 씀’이라고 인쇄돼 있다. {아이}은/는 그 세 글자를 스티커로 가리고 나한테 보여 줬다.', place: 'paper', who: 'me', face: 'shy', run: 'rest', emote: '땀' },
    {
      t: '길에서 모르는 1학년이 {아이}을/를 알아봤다. “급식 선배다!” 방학식 날 급식 질문에 제일 잘 대답했기 때문이다. ‘실존’을 물어보는 후배는 아직 없다.', place: 'street', who: 'me', face: 'proud', run: 'walk', emote: '♪',
      slip: { t: '{친구}이/가 부러진 자를 들고 와서 물었다. “본디 있어?” {아이}이/가 방학식 날 한 대답 때문에 반 애들은 본드를 그렇게 부른다. {아이}이/가 본드를 던져 줬다.', place: 'living', who: 'friend', face: 'sulky', run: 'talk', emote: '욱' },
    },
  ],
  'b-hinge': [
    { t: '고친 방문이 너무 잘 닫힌다. 불러도 대답이 없어서, 기사님이 주신 명함 뒤에 ‘밥’이라고 써서 문틈으로 밀어 넣었다. {아이}이/가 바로 나왔다.', place: 'shutDoor', who: 'me', face: 'home', run: 'walk' },
    { t: '안 닫히는 방문에 {아이}이/가 담요를 걸었다. 압정을 열두 개나 박았다. 담요 밑으로 발만 보인다. 밤마다 들리던 영어 단어 소리는 이제 안 들린다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '신뢰-1' },
    { t: '할머니 댁 화장실 문이 삐걱거리자 {아이}이/가 드라이버를 달라고 했다. 나하고 자기 방문을 고쳐 본 솜씨다. 할머니가 주신 만 원은 둘이 반씩 나눴다.', place: 'grandma', who: 'grandma', face: 'proud', run: 'rest', emote: '반짝', fx: '스스로+1' },
  ],
  'b-note': [
    { t: '{아이} 빈 그릇 밑에 또 종이가 있다. ‘어제 국은 안 짰음.’ 답장을 쓰려고 보니 그 옆에 {짝} 글씨가 먼저 와 있었다. ‘나는 싱거웠음.’', place: 'kitchen', who: 'couple', face: 'giggle', run: 'write', emote: '♪' },
    { t: '{친구} 얘기를 캐물은 다음부터 {아이}은/는 네 줄짜리 쪽지를 안 쓴다. 오늘 빈 그릇 밑에는 이것뿐이었다. ‘3만 원. 어디 쓰는지 묻지 말기.’', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1' },
    { t: '{아이} 쪽지 맨 밑에 네모 칸이 두 개 생겼다. ‘읽음’과 ‘읽고 안 읽은 척함’이다. 나는 ‘읽음’에 표시를 해서 빈 그릇 밑에 도로 깔았다.', place: 'kitchen', who: 'meOnly', face: 'home', run: 'write' },
  ],
  'b-seol': [
    { t: '{짝}이/가 저녁상에서 옛날 사진을 내밀었다. 설에 차에서 {짝}은/는 도서관, 나는 버스라고 우긴, 우리가 처음 만난 날이다. 둘이 도서관 앞 버스 정류장에 있었다.', place: 'dinner', who: 'couple', face: 'giggle', run: 'talk', emote: '♥', fx: '부부+1' },
    {
      t: '마트에 가는데 {아이}이/가 물었다. “휴게소는 언제 나와?” 설에 먹은 소떡소떡이 생각났나 보다. 집에서 만들어 줬더니 떡이 꼬치에서 다 빠졌다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'rest', emote: '땀',
      slip: { t: '{아이}이/가 분식집 앞에서 멈췄다. 설에 휴게소에서 바로 앞사람이 마지막으로 사 간 소떡소떡이 거기 있었다. 두 개를 사서 하나는 집에 올 때까지 들고만 있었다.', place: 'snack', who: 'me', face: 'home', run: 'walk' },
    },
    { t: '{아이}이/가 내 어깨를 툭 쳤는데 “악” 소리가 났다. 설에 차에서 {아이} 머리를 세 시간 받치고 있던 어깨다. “다음 설에는 반대쪽에 앉아.”', place: 'living', who: 'me', face: 'startled', run: 'rest', emote: '!' },
  ],
  'b-run': [
    { t: '할머니가 봉투를 보내셨다. 고스톱에서 {아이}한테 잃은 3천 원이다. 겉에 ‘다음에 집 나올 때는 전화부터 하고 와라’라고 쓰여 있다.', place: 'door', who: 'me', face: 'giggle', run: 'rest', emote: '♪' },
    { t: '할머니 반찬통 다섯 개를 {아이}이/가 갖다드리겠다고 나섰다. 가방에 잠옷이 들어 있었다. “자고 올게.” 나는 막 새 계획표 얘기를 꺼내려던 참이었다.', place: 'door', who: 'me', face: 'home', run: 'walk', emote: '...' },
    { t: '저녁 일곱 시가 되자 {아이}이/가 책을 탁 덮었다. 할머니 댁에서 전화로 약속받은 시간이다. 답만 쓰면 끝나는 문제였는데 그것도 안 쓰고 덮었다.', place: 'desk', who: 'me', face: 'cheer', run: 'rest', emote: '땀' },
  ],
  // ── 자주 오는 고비 ──
  'h-bill-back': [
    { t: '카드 회사에서 이번 달에 낼 돈이 4만 원이라고 문자가 왔다. 밀린 76만 원을 다 갚고 처음 온 문자다. {아이}한테 토요일에 짜장면을 먹으러 가자고 했다.', place: 'kitchenNight', who: 'family', face: 'home', run: 'phone', fx: '부부+1', w: 4 },
    { t: '마이너스 통장에서 {아이} 운동화값이 나갔다. 카드값만 내려고 만든 통장인데 지난주에는 장도 그걸로 봤다. {짝}이/가 잔액을 물어서 지난주 숫자를 말했다.', place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'talk', emote: '돈', light: 'night', w: 4 },
    { t: '{짝}이/가 가위를 꺼내려고 서랍을 열었다가 멈췄다. 미뤄 둔 카드 명세서 봉투에 {아이} 글씨로 ‘76만 원이 뭐야?’라고 적혀 있었다.', place: 'kitchenNight', who: 'couple', face: 'startled', run: 'rest', emote: '...', light: 'night', fx: '스트레스+1', w: 4 },
  ],
  'h-info-1': [
    { t: '놀이터에서 모르는 애가 나한테 꾸벅 인사했다. “심판님!” 학교가 쉬는 날 교문 앞에서 {아이}과/와 같이 놀던 애다. {아이}이/가 이제야 이름을 가르쳐 줬다.', place: 'playground', who: 'friend', face: 'cheer', run: 'talk', emote: '♪' },
    { t: '{아이}이/가 달력 한 칸을 손가락으로 짚었다. “이날 학교 안 가는 거 알아?” 몰랐다. {아이}이/가 그 칸에 빨간 색연필로 ‘{나} 꼭 볼 것’이라고 썼다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'write', emote: '땀' },
    { t: '반 단톡방에 글이 올라오면 {이웃} 엄마가 나한테 한 번 더 보내 준다. ‘이건 보셨죠?’ 내가 학교 쉬는 날을 놓친 걸 온 반이 안다. 오늘은 세 번 왔다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀' },
  ],
  'h-info-2': [
    { t: '고등학교 설명회에서 연합고사를 묻던 아저씨가 문자를 보내셨다. ‘다음 설명회는 목요일이랍니다.’ 커피를 뽑아 드리다가 번호도 드렸다. 같이 가기로 했다.', place: 'chat', who: 'meOnly', face: 'home', run: 'phone', fx: '정보+1' },
    { t: '{아이}이/가 버린 연합고사 문제집이 할머니 댁 거실에 와 있었다. 할머니가 도로 주워 가셨다. “뒤는 아직 깨끗하던데.” {아이}이/가 나를 쳐다봤다.', place: 'grandma', who: 'grandma', face: 'startled', run: 'rest', emote: '...' },
    { t: '새 학원 얘기를 꺼내려는데 {아이}이/가 연합고사 문제집을 들고 나왔다. ‘나중에 내 애한테 이런 거 절대 안 시킨다.’ 옛날 내 글씨에 형광펜을 칠해 놨다.', place: 'living', who: 'me', face: 'giggle', run: 'talk', emote: '땀' },
  ],
  'h-info-3': [
    { t: '토요일 저녁, 도서관에 다녀왔다는 {아이} 바지에 개털이 붙어 있었다. 신발장에 넣어 둔 장화도 젖어 있다. 나는 현관에 털 떼는 테이프를 걸어 뒀다.', place: 'door', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    { t: '보호소 7번 칸 개가 이번에는 내 신발에 코를 댔다. {아이}이/가 눈으로만 웃었다. 월요일 회의 때 박 부장이 자꾸 물었다. “어디서 개 냄새 안 나요?”', place: 'riverBike', who: 'me', face: 'home', run: 'rest', emote: '♥' },
    { t: '국어 선생님이 {아이}한테 ‘7번 칸에 사는 개’를 더 길게 써 보라고 하셨다. {아이}은/는 세 줄 쓰고 막혔다. 다시 보고 오겠다며 평일인데 장화를 신었다.', place: 'door', who: 'child', face: 'focus', run: 'walk', emote: '!' },
  ],
  'h-answer': [
    { t: '학원 벽에 {아이} 숙제장이 걸렸다. ‘이름까지 베끼지 맙시다.’ {친구} 이름은 가려 놨는데 다들 안다. 둘이 남아서 서른 문제를 다시 풀고 왔다.', place: 'academy', who: 'friend', face: 'shy', run: 'write', emote: '땀', fx: '스트레스+1' },
    { t: '밤 열 시면 {친구}한테서 전화가 온다. 셋이 스피커폰을 켜고 학원 숙제를 푼다. 답지는 두 집 다 버렸다. 어제는 내가 네 개를 틀렸다.', place: 'desk', who: 'me', face: 'focus', run: 'write', light: 'night' },
    { t: '{아이}이/가 숙제 스물다섯 문제를 혼자 풀고 자기 이름을 썼다. 여덟 개가 틀렸다. 최 실장이 전화했다. “숙제를 줄여서 그런 걸까요?”', place: 'desk', who: 'me', face: 'quiet', run: 'phone', emote: '...' },
  ],
  'h-cup': [
    { t: '박 부장이 회의를 저녁 여섯 시로 잡았다. 늦는다고 전화하니 {아이}이/가 말했다. “찌개 데워 놓을게. {나} 것도.” 회의 내내 냄비를 태울까 봐 걱정했다.', place: 'office', who: 'boss', face: 'uneasy', run: 'phone', emote: '땀' },
    { t: '반찬 가게 사장님이 {아이}한테 계란말이를 한 통 더 주셨다. 혼자 사는 학생인 줄 아신다. {아이}은/는 아니라고 말을 못 하고 받아 왔다.', place: 'works:5', who: 'child', face: 'shy', run: 'walk', emote: '...' },
    { t: '야근하고 오니 밥솥에 불이 들어와 있다. 뚜껑에 {아이} 쪽지가 붙어 있다. ‘3인분 했음. 2인분 남음. 반찬은 없음.’', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', fx: '스스로+1' },
  ],
  'h-home': [
    { t: '상담 선생님이 {아이}한테 집에 돌아오니 뭐가 좋았느냐고 물으셨다. “김치찌개요.” 왜 나갔느냐는 물음에는 아직 고개만 저었다.', place: 'counsel', who: 'teacher', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 방문을 세게 닫으려다 손으로 잡았다. 나도 “나가”라는 말이 목까지 올라왔다가 멈췄다. “나가서… 우유 좀 사 올래?” 하고 끝을 바꿨다.', place: 'shutDoor', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    { t: '밤 열 시에 {아이}한테서 문자가 왔다. ‘늦음. 전화는 켜져 있음.’ 어디냐고 물었는데 답이 없었다. 열한 시 반에 현관문 소리가 날 때까지 불을 안 껐다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', light: 'night', fx: '체력-1' },
  ],
  'h-full': [
    { t: '학원 하나를 지우고 나서 일주일에 하루는 {아이}이/가 식탁에서 저녁을 먹는다. 국그릇을 두 손으로 꼭 잡고 먹는다. 흔들리는 차에서 먹던 버릇이다.', place: 'dinner', who: 'me', face: 'home', run: 'rest' },
    { t: '색깔 시간표가 하얘지고 있다. {아이}이/가 못 지킨 칸마다 수정액을 칠한다. 색이 그대로 남은 건 학원 칸뿐이다. 쉬는 시간 칸이 제일 먼저 하얘졌다.', place: 'desk', who: 'child', face: 'sleepy', run: 'write', emote: '...', fx: '스트레스+1' },
    { t: '학원에 가는데 {아이}이/가 신호등마다 물었다. “오늘도 그냥 집에 가면 안 돼?” 저번에 한 번 차를 돌렸더니 이런다. 학원 앞에서 5분을 더 앉아 있었다.', place: 'carFront', who: 'me', face: 'sulky', run: 'ride', emote: '...' },
  ],
  'h-burnout': [
    { t: '{아이}이/가 부엌에 나와서 계란을 풀었다. 상담을 다니고 나서 뭘 해 보겠다고 한 건 처음이다. 껍데기가 씹히는데 다 먹었다. 책상에는 아직 안 앉는다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', fx: '의욕+1', w: 6 },
    {
      t: '버티고 본 시험이 끝났는데 {아이} 책가방은 그날 그대로 닫혀 있다. 저녁 여덟 시에 방 불이 꺼졌다. 들어가 보니 눈을 뜨고 벽을 보고 있었다.', place: 'room', who: 'me', face: 'quiet', run: 'down', emote: '...', light: 'night', fx: '의욕-2', w: 3,
      slip: { t: '{아이}을/를 데리고 병원에 두 번째로 갔다. 의사 선생님은 집에서 시험 얘기를 꺼내지 말라고 하셨다. 오는 길에 할 말이 없어 라디오를 켰다. {아이}이/가 껐다.', place: 'carBack', who: 'child', face: 'quiet', run: 'ride', emote: '...', w: 3 },
    },
    { t: '비가 와서 오늘은 걷지 말자고 했더니 {아이}이/가 우산 두 개를 들고 서 있었다. 말없이 동네를 한 바퀴 돌았다. 다음 날 나는 목이 잠겼다.', place: 'umbrella', who: 'me', face: 'quiet', run: 'walk', light: 'rain' },
  ],
  'h-doze': [
    { t: '버스로 다닌 지 3주째, {아이}이/가 손잡이를 잡고 서서 자는 법을 배웠다. 어제는 둘 다 졸다가 종점까지 갔다. 기사님이 불을 켜고 깨워 주셨다.', place: 'busStop', who: 'me', face: 'sleepy', run: 'doze', emote: 'zzz', light: 'night' },
    {
      t: '통장을 보던 {짝}이/가 물었다. “이 40만 원은 뭐야?” 회사 경조사비라고 했다. 밥을 씹던 {아이}이/가 나를 봤다. 그날은 차에서 “자?” 하고 안 물었다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '...', fx: '신뢰-1',
      slip: { t: '졸다가 차를 박은 뒤로 {짝}이/가 차 키를 쥐고 있다. 아침마다 몇 시간 잤냐고 묻고 여섯 시간이 넘어야 키를 준다. 오늘은 못 받아서 버스를 탔다.', place: 'door', who: 'couple', face: 'uneasy', run: 'walk', emote: '땀' },
    },
    { t: '3주째 혼자 운전한 {짝}이/가 숟가락을 든 채로 졸았다. {아이}이/가 나를 봤다. 설거지는 내가 하고 {짝}을/를 먼저 눕혔다.', place: 'kitchenNight', who: 'family', face: 'sleepy', run: 'doze', emote: 'zzz', light: 'night', fx: '짝체력-1' },
  ],
  'h-shingles': [
    { t: '병가를 마친 {짝}이/가 가방을 앞으로 메고 출근했다. 등이 아직 따끔거려서다. 내가 빨래를 잘못 돌려 분홍색이 된 셔츠를 그냥 입고 나갔다.', place: 'door', who: 'couple', face: 'home', run: 'walk', emote: '땀' },
    {
      t: '{짝}이/가 그 주에 더 받은 30만 원을 식탁에 내놓았다. 이걸로 뭐 할까 물어 놓고 의자에 기대려다 등을 도로 뗐다. 봉투는 사흘째 거기 있다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '부부-1',
      slip: { t: '퇴원한 {짝}은/는 옆으로만 누워 잔다. 의사 선생님이 ‘쉬세요’라고 적어 준 종이를 {아이}이/가 우리 침대 머리맡에 붙였다. 내가 눕는 쪽이다.', place: 'living', who: 'couple', face: 'quiet', run: 'sleep', emote: '...', light: 'night' },
    },
    { t: '{짝} 등은 거의 나았는데 {아이}이/가 분리수거를 안 넘겨준다. “이거 내 일이잖아.” 음식물은 이제 맞는 통에 넣는다. 대신 문제집이 2주 밀렸다.', place: 'kitchen', who: 'partner', face: 'proud', run: 'walk', emote: '♪' },
  ],
  // 약만 받고 학원에 보낸 일이 틀어지면 다음 달에 h-burnout 이 바로 오니 slip 을 쓰지 않는다.
  'h-hair': [
    { t: '약을 발라 주는데 {아이} 뒷머리에서 까슬한 게 손끝에 걸렸다. 새로 난 머리카락이다. 거울 두 개를 대서 보여 줬다. “그럼 이제 약 안 발라?”', place: 'room', who: 'me', face: 'home', run: 'rest', fx: '스트레스-1', w: 5 },
    { t: '{아이} 모자가 사흘째 {친구}네 집에 있다. 놀다가 벗어 놓고 온 거다. 찾으러 가자니까 “없어도 돼” 했다. 그만둔 학원에서는 새 교재가 나왔다고 문자가 왔다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
    { t: '학원 맨 뒷자리로 간 {아이}이/가 칠판 숫자를 자꾸 틀리게 적어 온다. 교실에서도 모자를 푹 눌러쓴다. 피부과에서 받은 약은 뚜껑도 안 열려 있었다.', place: 'academy', who: 'child', face: 'quiet', run: 'write', emote: '...', fx: '스트레스+1' },
  ],
  'h-big-teeth': [
    { t: '교정기를 낀 ‘철도청’ 다섯 명이 우리 집에서 저녁을 먹었다. 고기를 잘게 썰어 줬다. 다섯이 욕실에 나란히 서서 이를 닦고 갔다. 치약 한 통이 비었다.', place: 'living', who: 'friend', face: 'giggle', run: 'cheer', emote: '♪' },
    { t: '{아이}이/가 대학 병원에 교정하러 가는 날을 나보다 먼저 챙긴다. 대기실 옆자리 애한테 문제집을 빌려 왔다. 다음 달에 돌려주기로 했는데 벌써 반을 풀었다.', place: 'hospital', who: 'child', face: 'focus', run: 'write' },
    { t: '{아이}이/가 종이를 또 내놓았다. 자기가 내기로 한 교정값 270만 원 밑에 ‘설거지 한 번에 얼마?’라고 쓰여 있다. {짝}이/가 ‘3천 원’이라고 적었다.', place: 'kitchenNight', who: 'family', face: 'focus', run: 'write', emote: '돈' },
  ],
  'h-big-deposit': [
    { t: '화장실 불이 나가서 전화했더니 집주인이 그날 저녁에 고치러 오셨다. 보증금 천만 원을 다 올려 준 뒤로 전화를 한 번에 받으신다. 전구는 5천 원이었다.', place: 'living', who: 'landlord', face: 'home', run: 'rest' },
    { t: '보증금 대신 다달이 내기로 한 5만 원이 처음 빠져나갔다. {짝}이/가 달력 뒷장에 막대를 스물네 개 긋고 하나를 지웠다. 스물세 개 남았다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'write', emote: '돈', light: 'night', w: 4 },
    {
      t: '집주인이 또 전화해서 가슴이 철렁했다. 보증금 얘기가 아니었다. 손주가 학원을 또 그만뒀다며 {아이}은/는 어디 다니냐고 물으셨다. 한 시간 걸렸다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀',
      slip: { t: '보증금 천만 원을 다 보낸 다음 날, 집주인이 빈 과일 상자를 문 앞에 두고 가셨다. ‘잘 먹었습니다. 미안합니다.’ {짝}이/가 상자를 접어서 내놓았다.', place: 'door', who: 'couple', face: 'quiet', run: 'rest', emote: '...' },
    },
  ],
  'h-evict': [
    { t: '이사 상자에 {아이}이/가 자기 이름을 크게 써 놨다. 월세가 싼 집은 방이 하나 적다. {짝}이/가 그 상자를 거실에 놓았다가 안방으로 옮겼다.', place: 'moving', who: 'family', face: 'quiet', run: 'walk', emote: '...' },
    { t: '할머니가 경로당 여행에 안 가셨다. 다리가 아프다고 하셨다. {아이}이/가 할머니 가방에 저금통을 몰래 넣었다. 저녁에 할머니가 전화하셨다. “이거 누가 넣었냐.”', place: 'grandma', who: 'grandma', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 찬물로 머리를 감고 나왔다. 가스비를 아끼라는 말은 한 적이 없다. 집주인과 약속한 두 달 가운데 벌써 3주가 갔다.', place: 'living', who: 'me', face: 'quiet', run: 'walk', emote: '...', fx: '스트레스+1' },
  ],
  'h-teeth': [
    { t: '“나 죽만 먹는다.” 이를 심은 할머니가 볼이 부은 채로 전화하셨다. 그러고는 {아이}한테 사 주실 갈빗집을 말씀하셨다. 석 달 뒤 토요일로 벌써 예약하셨다.', place: 'living', who: 'meOnly', face: 'home', run: 'phone' },
    { t: '할머니 댁 냉동실에 내가 만든 갈비찜이 세 통 그대로 있었다. “아까워서.” {아이}이/가 한 통을 녹여 가위로 잘게 잘랐다. 할머니는 국물부터 뜨셨다.', place: 'grandma', who: 'grandma', face: 'quiet', run: 'rest', emote: '...' },
    { t: '할머니 목에 담이 왔다. 고개를 오른쪽으로 기울이고 드신 지 3주째다. {아이}이/가 물었다. “이 하나 마저 심으면 얼마야?” 할머니가 물김치 얘기를 하셨다.', place: 'grandma', who: 'grandma', face: 'uneasy', run: 'talk', emote: '...' },
  ],
  'h-us-1': [
    { t: '화요일마다 {짝}과/와 영어 교실에 나란히 앉는다. {짝} 공책에는 동그라미가 열 개, 내 공책에는 두 개다. 집에 오면 {아이}이/가 숙제했느냐고 묻는다.', place: 'academy', who: 'couple', face: 'focus', run: 'write', emote: '땀' },
    { t: '{짝} 영어 공책이 이제 가방에서 안 나온다. {아이}이/가 물었다. “요즘은 뭐 배워?” {짝}이/가 비밀이라고 했다. 나도 옆에 있었는데 {아이}만 보고 말했다.', place: 'dinner', who: 'family', face: 'quiet', run: 'talk', emote: '...', fx: '부부-1' },
    {
      t: '{짝}이/가 영어 공책에 ‘토요일, 공원, 세 시’라고 써서 식탁에 펴 놨다. 이번에는 숙제가 아니다. 나는 그 밑에 영어로 ‘좋다’를 쓰다가 철자를 물어봤다.', place: 'kitchenNight', who: 'couple', face: 'shy', run: 'write', emote: '♥', fx: '부부+1',
      slip: { t: '{짝} 영어 공책에 새 문장이 늘었다. ‘그 사람은 금방 온다고 했다. 밤 열 시에 왔다.’ 빨간 동그라미를 받았다. 이번 토요일에도 나는 출근이다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '부부-1' },
    },
  ],
  'h-us-2': [
    { t: '{짝}이/가 안경 두 개를 번갈아 쓴다. 혼자 맞춘 건 회사에서 쓰고, 나하고 고른 건 집에서만 쓴다. “회사에는 봐 줄 사람이 없잖아.”', place: 'living', who: 'couple', face: 'shy', run: 'talk', emote: '♥', fx: '부부+1' },
    { t: '{짝}이/가 머리를 자르고 왔다. {아이}이/가 {짝} 뒤에서 손가락으로 가위질을 해 보였다. “머리 잘랐네.” {짝}은/는 나 말고 {아이}을/를 돌아봤다.', place: 'door', who: 'family', face: 'uneasy', run: 'talk', emote: '땀', fx: '부부-1' },
    { t: '밤에는 내가 운전한다. {짝} 안경을 써 보고 나니 차선이 안 보인다던 말이 자꾸 생각난다. {짝}은/는 옆에서 안경을 벗어 쥐고 잔다.', place: 'wayHome', who: 'couple', face: 'sleepy', run: 'ride', light: 'night' },
  ],
  // ── 중3과 고등학교 ──
  'f-anniversary': [
    { t: '보험 회사에서 또 똑같은 문자가 두 통 왔다. 이번에는 보험료가 나갔다는 문자다. 나란히 놓고 보니 {짝} 것이 더 비쌌다. 밤늦게까지 둘이 약관을 읽었다.', place: 'living', who: 'couple', face: 'focus', run: 'phone', emote: '돈', light: 'night' },
    { t: '{짝}과/와 분리수거를 하고 편의점에 들렀다. 아저씨가 물었다. “오늘은 케이크 안 사세요?” 결혼기념일에 서로 내겠다고 다툰 걸 기억하신다. 오늘은 {짝}이/가 냈다.', place: 'store', who: 'couple', face: 'shy', run: 'walk', emote: '♪', fx: '부부+1' },
    { t: '{아이}이/가 달력에서 벌써 지나간 우리 결혼기념일에 동그라미를 쳤다. 옆에 ‘둘 다 알고 있었음’이라고 썼다. {짝}도 나도 그 앞에 섰다가 그냥 지나갔다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'walk', emote: '...', fx: '부부-1' },
  ],
  'c-movies': [
    { t: '{아이}이/가 그 영화를 집에서 끝까지 봤다. 계곡에서 오는 길에 결말을 찾아본 영화다. 앞부분은 대사를 다 외워서 따라 하고, 끝에서는 알면서도 내 팔을 잡았다.', place: 'living', who: 'me', face: 'startled', run: 'rest', emote: '!', light: 'night' },
    { t: '{아이}이/가 단톡방에 그 영화 결말을 물었다. 답이 하나 왔다. ‘네가 문제집 푼다고 불 켜서 우리도 못 봤거든.’ 그 문제집은 벌써 다 풀었다.', place: 'chat', who: 'child', face: 'sulky', run: 'phone', emote: '...', fx: '친구-1' },
  ],
  'f-comfy': [
    { t: '찬장에 비빔면이 다섯 개 그대로 있다. {아이}은/는 {그애} 얘기를 한 날부터 비빔면을 안 먹는다. 계란만 삶아서 노른자는 먹고 흰자는 나를 준다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이}이/가 또 설거지를 하겠다고 했다. {그애}을/를 만나고 온 날에만 그런다. 나는 저녁 그릇을 치우면서 {아이} 밥그릇 하나를 남겨 뒀다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
    { t: '놀러 온 {친구}이/가 나를 보더니 물었다. “진짜 세 정거장 지나쳐서 우셨어요?” {아이}이/가 내가 차인 얘기를 다 한 거다. 부엌에서 {짝}이/가 그릇을 세게 놓았다.', place: 'living', who: 'friend', face: 'giggle', run: 'talk', emote: '땀' },
  ],
  'c-noise': [
    { t: '수능이 끝났으니 이제 방에서 하라고 해도 {아이}은/는 줄넘기를 들고 놀이터에 나간다. {친구}이/가 기다린다. 귀가 새빨개져서 왔는데 줄넘기는 묶인 채 그대로였다.', place: 'door', who: 'me', face: 'cheer', run: 'walk', emote: '♪' },
    { t: '아랫집 수능이 끝났는데 {짝}은/는 아직도 까치발로 걷는다. 열흘을 그렇게 걷다가 종아리가 뭉쳤다. 옆방에서는 {아이}이/가 줄넘기를 쿵쿵 뛰고 있었다.', place: 'living', who: 'family', face: 'giggle', run: 'walk', emote: '땀' },
  ],
  'c-fail': [
    { t: '이번에는 {아이}이/가 먼저 국밥집에 가자고 했다. 자사고에 떨어진 날 간 집이다. 깍두기는 한 접시만 비웠다. 일반고 배정 얘기도 {아이}이/가 먼저 꺼냈다.', place: 'snack', who: 'family', face: 'home', run: 'talk' },
    { t: '“11분.” {아이}이/가 집 앞 일반고까지 걸어갔다 와서 말했다. {짝} 노트북에는 자사고 추가 모집 화면이 아직 떠 있다. 접수는 지난주에 끝났다.', place: 'screen', who: 'partner', face: 'quiet', run: 'talk', emote: '...' },
  ],
  'c-pass': [
    { t: '자사고 예비 소집에 다녀오는 버스에서 {아이}이/가 영어 단어장을 꺼냈다. 옆자리 애도 꺼냈다. 둘 다 무릎에 똑같은 학교 봉투를 올려놓고 있었다.', place: 'busStop', who: 'mate', face: 'focus', run: 'rest' },
    { t: '{친구}이/가 자사고 합격을 축하한다며 케이크를 사 왔다. 안 간다는 말을 {아이}이/가 여태 안 한 거다. {아이}은/는 촛불을 끄고 나서야 말했다.', place: 'living', who: 'friend', face: 'quiet', run: 'rest', emote: '...' },
    { t: '보름 동안 말이 없던 {짝}이/가 저녁상에서 말했다. “자사고 합격 화면, 뽑아 놨어.” {아이}이/가 그 종이를 받아 서랍에 넣었다. {짝}이/가 내 앞으로 반찬을 밀었다.', place: 'dinner', who: 'family', face: 'quiet', run: 'rest', fx: '부부+1' },
  ],
  'c-vac2': [
    { t: '수학 시간에 옆자리 애가 {아이}을/를 쿡 찔렀다. 대신 좀 물어봐 달라는 거다. {아이}이/가 손을 들었더니 선생님이 {아이}한테 앞에 나와서 풀어 보라고 하셨다.', place: 'classroom', who: 'teacher', face: 'startled', run: 'rest', emote: '땀' },
    { t: '토요일 아침, {아이}이/가 식탁에 수학책을 먼저 펴 놨다. 이번 단원은 나도 모른다. {아이}이/가 풀어서 나한테 설명해 줬다. 두 번 해 줬다.', place: 'kitchen', who: 'me', face: 'focus', run: 'write' },
  ],
  'c-noise2': [
    { t: '밤 열 시에 {아이}이/가 의자를 안 끌면 아랫집 과외 선생님한테서 문자가 온다. ‘오늘은 아직이네요?’ {아이}은/는 침대에 누운 채 발로 의자를 끈다.', place: 'room', who: 'child', face: 'sleepy', run: 'down', emote: '땀', light: 'night' },
    { t: '엘리베이터에 종이가 또 붙었다. ‘이번엔 제가 시험 기간이에요. 위층, 부탁드려요.’ 떡을 갖다준 그 대학생이다. {아이}이/가 줄넘기를 들고 내려갔다.', place: 'elevator', who: 'child', face: 'home', run: 'walk' },
  ],
  'c-fakephone': [
    { t: '{아이}이/가 치과에 가자고 했다. “나 앞니 벌어진 것 같아.” 들여다보니 멀쩡하다. 헌 폰 사진을 본 반 애들이 말할 때마다 앞니만 쳐다본다고 했다.', place: 'living', who: 'me', face: 'uneasy', run: 'talk', emote: '...', fx: '스트레스+1' },
    {
      t: '내 헌 폰이 잠겼다. {아이}이/가 앞니 빠진 사진을 지우려고 비밀번호를 열 번 틀렸다. 정답은 {아이} 생일이다. 그것만 안 눌러 봤다고 했다.', place: 'living', who: 'me', face: 'sulky', run: 'phone', emote: '욱',
      slip: { t: '담임 선생님이 아침마다 {아이}이/가 낸 휴대폰만 한 번씩 켜 보신다. {아이}은/는 첫 화면에 ‘이번에는 진짜입니다’라고 써 놨다.', place: 'classroom', who: 'teacher', face: 'shy', run: 'phone', emote: '땀' },
    },
  ],
  'c-subject': [
    { t: '{아이}이/가 고른 과목이 사람이 모자라서 없어질 뻔했다. {아이}이/가 쉬는 시간마다 옆 반을 돌며 네 명을 데려왔다. 목이 쉬어서 나한테 문자로 자랑했다.', place: 'hallway', who: 'mate', face: 'proud', run: 'talk', emote: '반짝' },
    { t: '{아이}이/가 2학년 과목 종이를 냈다. 듣는 사람이 제일 많은 과목으로만 채웠다. “이러면 됐지?” 재밌겠다던 과목 칸에는 지우개 자국만 남아 있었다.', place: 'paper', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '의욕-1' },
    { t: '{아이} 방문에 종이가 붙었다. 뭐가 되냐고 내가 물었던 그 과목으로 할 수 있는 일 서른한 가지다. 맨 밑에 ‘콘센트 수리는 없음’이라고 쓰여 있다.', place: 'shutDoor', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀' },
  ],
  'c-mock': [
    { t: '할머니가 경로당 친구분 손주의 수학 문제집을 보내셨다. 전국 1등이 좀 봐 주라고 하셨다. {아이}은/는 그 책 답지부터 사러 나갔다.', place: 'door', who: 'child', face: 'uneasy', run: 'walk', emote: '땀' },
    { t: '{짝}이/가 가족 단톡방에 하늘 사진만 올린다. 내가 {아이} 등급을 사실대로 쓴 다음부터다. 할머니만 꼬박꼬박 답하신다. ‘등급보다 밥이다.’', place: 'chat', who: 'couple', face: 'quiet', run: 'phone', emote: '...' },
  ],
  'c-math': [
    { t: '밥을 먹던 {아이}이/가 “아, 알았다!” 하고 방으로 뛰어갔다. 하루에 하나만 푸는 수학 문제다. 이번 건 이틀 걸렸다. 국이 다 식도록 안 나왔다.', place: 'dinner', who: 'child', face: 'focus', run: 'walk', emote: '!' },
    { t: '책장 맨 아래로 간 수학 문제집 위에 {아이}이/가 다 푼 국어 문제집을 쌓았다. 벌써 두 권째다. {짝}은/는 수학을 안 보는 대학을 아직 찾고 있다.', place: 'desk', who: 'partner', face: 'proud', run: 'write' },
    { t: '{아이}이/가 수학 문제를 들고 오다가 “아, 맞다” 하고 돌아섰다. 내가 고1 때 수학을 버린 게 생각난 거다. {짝}한테 갔는데 {짝}도 못 풀어서 인강을 켰다.', place: 'desk', who: 'partner', face: 'focus', run: 'write', emote: '땀' },
  ],
  'd-winter-home': [
    { t: '{아이}이/가 독서실에서 문자를 보냈다. ‘오늘은 네 시간 했음.’ 저번보다 한 시간 늘었다. 이어서 온 컵라면 사진에는 휴게실 애들 손이 셋 찍혀 있었다.', place: 'studyCafe', who: 'friend', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '독서실에 간식을 또 맡기러 갔다. 총무님이 말했다. “요즘은 휴게실에 잘 안 와요.” {아이}한테는 들었다는 말을 안 하고 초코바만 하나 더 넣었다.', place: 'studyCafe', who: 'meOnly', face: 'home', run: 'walk' },
    { t: '독서실을 네 시간으로 줄였더니 {아이}이/가 집에 와서 저녁잠을 잔다. 그러고는 새벽 두 시까지 말똥말똥하다. 새벽 라면은 내가 끓인다.', place: 'kitchenNight', who: 'me', face: 'home', run: 'rest', emote: '땀', light: 'night' },
  ],
  // ── 고3 ──
  'd-june': [
    { t: '“오늘은 장어 없어?” 6월 모의고사 성적표를 내밀면서 {아이}이/가 물었다. 제목만 읽고 찍었다던 국어 지문 두 개가 몽땅 틀려 있었다. 저녁은 고등어였다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '...', w: 4 },
    { t: '늦잠을 잔 {아이}이/가 칫솔을 물고 뛰어나갔다. “지각 안 한 걸로 장어까지 먹었잖아!” 칫솔은 신발장 위에서 찾았다. 1분 남기고 들어갔다고 문자가 왔다.', place: 'door', who: 'child', face: 'startled', run: 'walk', emote: '땀' },
    { t: '{아이}이/가 틀린 문제를 물어보러 왔다가 식탁을 보고 돌아섰다. “오늘은 멸치네.” 한 문제에 장어 한 점씩 받더니 이제 반찬을 보고 시험지를 편다.', place: 'kitchenNight', who: 'me', face: 'sulky', run: 'walk', emote: '돈' },
  ],
  'd-selfworth': [
    { t: '현관문을 열자마자 {아이}이/가 코를 킁킁거렸다. “허리 또 아파?” 파스 냄새다. {짝}한테는 아직 말도 안 한 허리다. {아이}이/가 장바구니를 뺏어 들었다.', place: 'door', who: 'me', face: 'home', run: 'walk', emote: '♥' },
    { t: '{아이} 필통에서 접힌 종이가 나왔다. 내가 써 준 ‘잘하는 것 여섯 개’다. 밑에 {아이} 글씨로 7번이 늘어 있었다. ‘이 글씨를 읽을 줄 앎.’', place: 'desk', who: 'meOnly', face: 'home', run: 'rest', emote: '♥', fx: '의욕+1' },
    { t: '{짝}이/가 라면을 또 끓여 달라고 했다. 이번 주에 세 번째다. {아이}이/가 문제집을 엎어 놓고 일어났다. “물 맞추는 거 말고 딴 거 잘할걸.”', place: 'kitchenNight', who: 'partner', face: 'sulky', run: 'walk', emote: '땀' },
  ],
  'd-pill': [
    null,
    { t: '저녁 공부를 하나 뺐더니 {아이}이/가 열한 시에 자고 아침밥을 먹는다. 학교에서는 다들 새벽 두 시에 잤다고 한다. {아이}은/는 열한 시라는 말을 못 하고 왔다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', fx: '피로-1' },
    { t: '단톡방에 며칠째 글이 없다. 내가 ‘불법이고 위험해요’라고 쓴 날부터다. 나만 빼고 방을 새로 만든 모양이다. 2반 엄마만 따로 보냈다. ‘오늘은 재웠어요.’', place: 'chat', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...', fx: '정보-1' },
  ],
  'd-susi': [
    { t: '{아이}이/가 수시 원서 마지막 칸에 넣은 대학을 자꾸 “{나} 대학”이라고 부른다. 그 말이 나올 때마다 {짝}이/가 물을 마시러 일어난다. 오늘 저녁에만 세 번이다.', place: 'dinner', who: 'family', face: 'sulky', run: 'talk', emote: '...', fx: '부부-1' },
    { t: '{짝}이/가 재수 학원비를 적은 종이를 식탁 유리 밑에 끼워 놨다. 한 장은 질러 보기로 한 날부터 밥을 먹을 때마다 보인다. {아이}은/는 그 위에 물컵을 놓는다.', place: 'kitchenNight', who: 'couple', face: 'focus', run: 'rest', emote: '돈', light: 'night' },
    { t: '{아이}이/가 직접 고른 과를 {짝}과/와 둘이 찾아봤다. 홈페이지를 세 번 읽어도 뭘 배우는지 모르겠다. 할머니가 전화로 물으셔서 “요즘 뜨는 데예요” 했다.', place: 'screen', who: 'couple', face: 'focus', run: 'phone', emote: '?' },
  ],
  'd-bet-july': [
    { t: '{아이}이/가 짝꿍한테 빌린 1학기 필기를 돌려줬다. 그런데 공책에 치킨 양념이 묻어 있어서 한 마리를 더 사 줬다. 이번에도 계산은 내가 했다.', place: 'desk', who: 'mate', face: 'shy', run: 'write', emote: '돈', fx: '현금-2' },
    {
      t: '{아이}은/는 토요일에도 아침 여덟 시 사십 분이면 시계를 놓고 모의고사를 푼다. 국어가 끝나는 열 시까지 {짝}도 나도 화장실 물을 못 내린다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', emote: '땀',
      slip: { t: '{아이}이/가 모의고사 시계를 서랍에 넣고 {친구}한테 전화했다. “2학기 시험 범위 나왔어?” 5월에 버린 학교 시험이다. {친구}이/가 몇 초 있다가 불러 줬다.', place: 'desk', who: 'child', face: 'quiet', run: 'phone', emote: '...', w: 5 },
    },
  ],
  'd-youtube': [
    { t: '{짝}이/가 저녁 여덟 시에 거실에서 영상을 틀었다. 새벽에 몰래 보던 걸 이제 내놓고 본다. 지나가던 {아이}이/가 물었다. “그 6등급이던 사람은 오늘도 자?”', place: 'living', who: 'family', face: 'giggle', run: 'rest', emote: '♪', light: 'night' },
    { t: '새벽 네 시에 눈이 떠져서 그 영상 댓글을 또 열었다. {아이} 태명으로 한 줄이 더 달려 있었다. ‘옆에 분도 주무세요.’ 옆에서 {짝}이/가 눈을 꼭 감았다.', place: 'living', who: 'couple', face: 'startled', run: 'phone', emote: '!', light: 'night' },
    { t: '{짝}은/는 이제 새벽에 영상을 안 본다. 대신 냉장고를 닦는다. 세 시에 나가 보니 반찬통이 키 순서로 서 있었다. 둘이 물 한 잔씩 마시고 들어갔다.', place: 'kitchenNight', who: 'couple', face: 'sleepy', run: 'rest', emote: '...', light: 'night' },
  ],
  'd-baekil': [
    { t: '별명이 ‘백일이’가 되니 반 애들이 수능까지 며칠 남았는지 {아이}한테 묻는다. {아이}은/는 틀리면 안 된다며 아침마다 달력을 세어 보고 나간다.', place: 'classroom', who: 'mate', face: 'giggle', run: 'talk', emote: '땀' },
    { t: '{아이} 반 애가 백일 떡 뚜껑을 필통에 붙이고 다닌다. 내가 미처 못 뗀, 아기가 웃는 그 뚜껑이다. 별명이 생겼냐고 물으니 {아이}이/가 “됐거든” 하고 들어갔다.', place: 'kitchen', who: 'me', face: 'shy', run: 'walk', emote: '...' },
  ],
  'd-wonseo-moms': [
    { t: '재활용장에 ‘종이는 종이 칸에’라고 크게 붙었다. 반장 엄마와 내가 상자를 잘못 넣은 탓이다. 그 앞에서 또 만났다. 원서 얘기는 둘 다 안 했다.', place: 'playground', who: 'leader', face: 'uneasy', run: 'rest', emote: '땀' },
    { t: '재활용 버리는 날, 창문으로 내다보다가 반장 엄마와 눈이 마주쳤다. 그 집도 창문에 서 있었다. 아직 고민 중이라던 두 집에 종이 상자만 쌓여 간다.', place: 'living', who: 'meOnly', face: 'startled', run: 'rest', emote: '땀' },
    { t: '단톡방에서 누가 그 대학 통학 버스 시간표를 보내 줬다. 내가 안내 책자 상자로 얼굴을 가린 날부터 다들 우리가 거기 넣은 줄 안다. 고맙다고 썼다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀' },
  ],
  'd-goodnight': [
    {
      t: '밤마다 졸리지 않아도 소파에 눕는다. 자는 척하면 {아이}이/가 이불을 덮어 주고 간다. 어제는 {짝}이/가 먼저 누워 있어서 이불을 뺏겼다.', place: 'living', who: 'couple', face: 'giggle', run: 'sleep', emote: 'zzz', light: 'night',
      slip: { t: '새벽 한 시에 {아이}이/가 식빵을 구워서 소파에 누운 내 배 위에 올려놨다. “꼬르륵 소리 나기 전에 먹어.” 이제 자는 척은 못 하겠다.', place: 'living', who: 'me', face: 'giggle', run: 'rest', emote: '♪', light: 'night' },
    },
    { t: '탁자 다리에 {아이} 양말이 신겨 있다. 내가 “너도 잘 자” 하는 바람에 발가락을 찧은 그 탁자다. 이제 {아이}은/는 거실 불을 켜 놓고 인사한다.', place: 'living', who: 'me', face: 'home', run: 'talk', light: 'night', fx: '신뢰+1' },
    { t: '“오늘은 진짜 짜.” {아이}이/가 내가 끓인 국에 물을 부었다. 저번에는 안 짰다고 둘러댄 애다. 밤에 소파에 누워 있었는데 이불은 안 왔다.', place: 'dinner', who: 'me', face: 'home', run: 'talk' },
  ],
  'e-sea-late': [
    { t: '강릉 횟집에서 같이 먹은 집이 사진을 보내왔다. 두 집 애가 파도 앞에서 입을 크게 벌리고 있다. 그 집 애는 일곱 살이고 {아이}은/는 고3이다.', place: 'chat', who: 'family', face: 'giggle', run: 'phone', emote: '♪' },
    { t: '{아이}이/가 순두부를 끓이다가 냄비를 넘겼다. 강릉에서 두 그릇 비운 그 맛을 낸다고 했다. {짝}이/가 가스레인지를 닦으며 물었다. “이건 한 그릇에 얼마 남아?”', place: 'kitchen', who: 'partner', face: 'focus', run: 'rest', emote: '땀' },
    { t: '새 달력을 걸자마자 {아이}이/가 맨 뒤로 넘겨 12월 25일에 ‘강릉, 밥은 내가’라고 썼다. “녹음만 하면 또 잊잖아.” {짝}이/가 그 옆에 ‘회’라고 적었다.', place: 'kitchen', who: 'family', face: 'home', run: 'write', emote: '♪' },
  ],
  // ── 우리 집 ──
  'f-bottle': [
    { t: '밤 아홉 시에 {아이}이/가 먼저 말했다. “내일 준비물은 없어.” {짝}이/가 들고 있던 물컵을 내려놨다. 빈 페트병은 이제 안 버리고 세 개씩 모아 둔다.', place: 'kitchenNight', who: 'family', face: 'home', run: 'talk', light: 'night', w: 2 },
    { t: '화분에서 싹이 났다. {친구}이/가 자기 페트병을 잘라 나눠 준 그 화분이다. {아이}은/는 {친구}한테 전화하고, {짝}한테 말하고, 나한테는 맨 나중에 말했다.', place: 'living', who: 'child', face: 'cheer', run: 'phone', emote: '반짝' },
    { t: '옆집 아저씨가 빈 페트병 세 개를 우리 문 앞에 두고 가셨다. 재활용 통을 뒤지던 나를 기억하신 거다. 선인장이 죽은 화분에는 {짝}이/가 파를 심었다.', place: 'door', who: 'neighborDad', face: 'startled', run: 'rest', emote: '땀' },
  ],
  'f-library': [
    { t: '토요일에 도시락을 갖다주러 도서관에 갔다. {짝}은/는 이력서를 쓰고 있었고, 자리를 맡아 준 {아이}은/는 엎드려 자고 있었다. 이번에는 {아이}이/가 코를 골았다.', place: 'library', who: 'partner', face: 'sleepy', run: 'doze', emote: 'zzz' },
    { t: '{짝}이/가 셔츠 말고 맨투맨을 입고 아침을 먹었다. 회사 그만둔 걸 {아이}한테 말했으니 셔츠를 다릴 일이 없다. {아이}이/가 현관에서 “도서관 잘 다녀와” 했다.', place: 'door', who: 'partner', face: 'home', run: 'talk', fx: '짝신뢰+1' },
    { t: '{짝}이/가 도서관에서 캔 커피를 또 받아 왔다. 이번 쪽지는 이랬다. ‘닮은 분, 집에는 언제 말해요?’ {짝}은/는 그걸 나한테만 보여 주고 주머니에 도로 넣었다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...', light: 'night' },
  ],
  'z-far-talk': [
    { t: '일요일에 보고 온 월세 집에는 우리 식탁이 안 들어간다. {짝}이/가 줄자로 세 번 쟀다. 그 말을 들은 {아이}이/가 식탁을 두 손으로 붙잡았다. “이건 안 버려.”', place: 'dinner', who: 'family', face: 'sulky', run: 'talk', emote: '욱' },
    { t: '{짝} 휴대폰에서 부동산 알림 소리가 안 난다. 껐나 했더니 진동이었다. 밥을 먹는데 식탁이 세 번 떨렸다. {아이}이/가 물었다. “지진이야?”', place: 'dinner', who: 'family', face: 'startled', run: 'rest', emote: '...' },
    { t: '{짝}이/가 그 월세 집이 나갔다고 했다. 아무도 안 물어봤다. {아이}이/가 “다행이다” 했고, {짝}은/는 반쯤 남은 밥그릇을 들고 일어났다.', place: 'kitchenNight', who: 'family', face: 'quiet', run: 'talk', emote: '...', light: 'night', fx: '부부-1' },
  ],
  'z-owner-son': [
    { t: '집주인이 보일러를 봐 주러 오면서 여덟 살 아들을 데려왔다. 그 애가 {아이} 방을 열고 물었다. “여기가 제 방이에요?” {아이}이/가 의자로 문을 막았다.', place: 'living', who: 'landlord', face: 'startled', run: 'talk', emote: '!' },
    { t: '{아이}이/가 새 집 보러 다니며 매긴 변기 점수표를 붙여 놨다. 우리 집은 5점으로 꼴찌다. {짝}이/가 부속을 사 와서 변기를 고쳤다. 7점으로 올랐다.', place: 'fridge', who: 'family', face: 'focus', run: 'write', emote: '♪' },
    { t: '집주인이 젤리 봉지 사진을 보냈다. ‘아들이 고맙대요.’ {짝}이/가 말했다. “다 큰 사람이 입맛이 어리네.” 5만 원씩 더 내기로 한 1년 치는 벌써 보냈다.', place: 'chat', who: 'couple', face: 'uneasy', run: 'phone', emote: '?' },
  ],
})
