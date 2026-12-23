'use strict'
// 그 뒤(넷째 묶음). 학교마다 다른 생활(g-)과 큰돈(m-) 이야기의 뒷줄. 규격은 affairs.js 맨 위 주석에 있다.
Object.assign(afterBook, {
  // ── g ──
  // 자사고에 간 집
  'g-bus': [
    { t: '통학 버스에서 {아이} 옆자리에 앉는 애가 같은 반이란다. 둘 다 타자마자 자느라 이번 주에야 알았다고 한다.', place: 'busStop', who: 'child', face: 'sleepy', run: 'ride' },
    { t: '아침에 {아이}을/를 태워다 주고 오다가 또 막혀서 회사에 늦었다. 보다 못한 {짝}이/가 다음 주부터 이틀은 대신 가 주기로 했다.', place: 'carFront', who: 'meOnly', run: 'ride', emote: '땀', light: 'day' },
    { t: '{아이}이/가 갈아타는 역에서 깜빡 졸아서 지각을 했다. 벌점보다 혼자 뛰어온 게 서러웠던 모양이다. 통학 버스 자리를 다시 물어봤는데 벌써 다 찼다.', place: 'wayHome', who: 'child', face: 'uneasy', run: 'walk', emote: '땀' },
  ],
  'g-yaja': [
    { t: '{아이}이/가 자율 학습을 마치고 열한 시가 다 돼서 들어왔다. 배고프다고 해서 만두를 구웠는데 씻고 나오더니 그냥 잔다. 그렇게 피곤한가 싶다.', place: 'kitchenNight', who: 'me', face: 'sleepy', run: 'walk', light: 'night' },
    { t: '자율 학습을 사흘만 하기로 한 {아이}이/가 안 하는 날에도 도서관에 들렀다 온다. 집에 오면 눕게 돼서 그런단다. 저녁을 같이 먹자고 뺀 건데 좀 허탈하다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
    { t: '자율 학습 대신 집에서 하겠다던 {아이}이/가 저녁 먹고 소파에서 잠들었다. 학교에 남은 애들은 지금도 앉아 있을 텐데 싶어서 깨웠더니 짜증을 낸다.', place: 'living', who: 'me', face: 'sulky', run: 'sleep', light: 'night' },
  ],
  'g-first': [
    { t: '{아이}이/가 기말 때는 새벽반 자습실에 가겠다고 한다. 첫 시험은 잘 본 거라고 말해 줬는데도 속으로는 분했나 보다. 몸이 버텨 줄지 걱정이다.', place: 'dinner', who: 'me', face: 'focus', run: 'talk' },
    { t: '{아이} 책상에 틀린 문제만 오려 붙인 공책이 생겼다. 나는 한 번 다시 풀라고 한 건데 매일 밤 붙들고 있다.', place: 'desk', who: 'child', face: 'focus', run: 'write', light: 'night' },
    { t: '{짝}이/가 {아이} 학교 앱 알림을 자기 휴대폰에도 켜 놨다. 이제 점수가 나오면 나보다 먼저 안다. 지난 성적을 내가 숨긴 게 아직도 섭섭한 모양이다.', place: 'screen', who: 'partner', face: 'quiet', run: 'phone' },
  ],
  'g-bill': [
    { t: '학교 고지서 때문에 여름휴가를 안 가기로 했더니 {아이}이/가 방과 후 수업을 빼겠다고 했다. 그럴 돈은 있다고 큰소리를 쳤다. 이번 달 카드값이 걱정이다.', place: 'dinner', who: 'me', face: 'uneasy', run: 'talk', emote: '돈' },
    { t: '방과 후 수업을 한 과목만 듣게 했더니 {아이}이/가 안 듣는 과목 필기를 친구한테 빌려 왔다. 밤에 베끼고 있는 걸 보니 그냥 다 듣게 할 걸 싶다.', place: 'desk', who: 'child', face: 'focus', run: 'write', light: 'night' },
    { t: '할머니가 또 전화해서 {아이} 등수를 물으셨다. 이번에는 {짝}이/가 받아서 요즘은 등수가 안 나온다고 둘러댔다. 보태 주신 돈이 있으니 그만 물으시라고 하기도 어렵다.', place: 'kitchen', who: 'partner', face: 'uneasy', run: 'phone', emote: '땀' },
  ],
  'g-leave': [
    { t: '전학 갈 학교 교복을 맞추러 갔다. {아이}이/가 전에 입던 자사고 교복은 어떻게 하냐고 물었다. 몇 달 안 입어서 새것 같은데 물려줄 데도 없다.', place: 'store', who: 'me', face: 'quiet', run: 'walk', if: (s) => s.flags.leftJasa != null },
    { t: '{아이}이/가 방학 보충을 하루도 안 빠지고 나간다. 한 학기만 더 다녀 보기로 했더니 자기도 급한 모양이다. 방학인데도 여섯 시에 일어난다.', place: 'door', who: 'child', face: 'sleepy', run: 'walk', emote: '땀' },
    { t: '전학 가는 {아이} 반 친구가 문제집을 여러 권 주고 갔다고 한다. {아이}은/는 받아 와서 꽂아만 놨다. {짝}은/는 그걸 보고 우리도 갔어야 하나 또 고민한다.', place: 'desk', who: 'child', face: 'quiet', run: 'rest' },
  ],
  'g-leave2': [
    { t: '전학 서류를 내고 오는 길에 {아이}이/가 배고프다고 해서 국밥을 먹었다. 이제 여섯 시에 안 일어나도 된다고 좋아한다. 나는 1학년 성적이 자꾸 마음에 걸린다.', place: 'snack', who: 'me', face: 'home', run: 'talk', if: (s) => s.flags.leftJasa != null },
    { t: '전학 얘기를 접은 뒤로 {아이} 표정이 좀 편해졌다. 등급 얘기를 안 하기로 했는데 {짝}이/가 밥을 먹다가 또 꺼내서 내가 식탁 밑에서 발을 찼다.', place: 'dinner', who: 'family', face: 'home', run: 'talk' },
  ],
  'g-newdesk': [
    { t: '{아이}이/가 새 학교에서 수학을 가르쳐 달라는 애가 생겼다고 한다. 귀찮다면서도 점심시간에 봐준단다. 급식도 걔랑 먹는다고 해서 한시름 놨다.', place: 'classroom', who: 'friend', face: 'home', run: 'talk' },
    { t: '{아이}이/가 새 학교 애들하고 노느라 토요일마다 늦게 들어온다. 친해지라고 한 게 나라서 말은 못 하고 시계만 봤다.', place: 'living', who: 'meOnly', run: 'rest', light: 'night' },
    { t: '새 학교 방과 후 반에서 자사고 때 풀던 문제가 또 나왔단다. {아이}이/가 “이거 내가 틀렸던 건데” 하면서 이번에는 다 풀고 왔다.', place: 'classroom', who: 'child', face: 'home', run: 'write' },
  ],
  'g-moms': [
    { t: '{아이} 반에 간식을 같이 나른 엄마가 수학 학원에 빈자리가 났다고 연락을 줬다. 고마운데 학원비가 38만 원이란다. {짝}한테는 아직 말을 못 꺼냈다.', place: 'chat', who: 'moms', run: 'phone', emote: '돈' },
    { t: '등록금이 버겁다던 엄마가 따로 밥을 먹자고 연락했다. 자사고 모임보다 이쪽이 마음이 편하다. 둘이서 석 달 뒤 고지서 걱정만 하다가 왔다.', place: 'moms', who: 'moms', run: 'talk' },
    { t: '{아이} 반에 시험 범위가 바뀐 걸 나만 몰랐다. 엄마들 단톡방이 정말 따로 있는 모양이다. {아이}은/는 알고 있었다니 그나마 다행이다.', place: 'chat', who: 'meOnly', run: 'phone', emote: '...' },
  ],
  'g-friends': [
    { t: '{아이}이/가 중학교 친구들하고 한 달에 한 번은 보기로 했다고 한다. 시험 기간이 서로 달라서 날짜 하나 잡는 데도 며칠이 걸린다.', place: 'chat', who: 'child', face: 'home', run: 'phone' },
    { t: '집에 와서 고기를 먹고 간 {아이} 친구가 마트에서 나를 보고 인사했다. 키가 나보다 훨씬 커서 못 알아볼 뻔했다. 고기 사던 길이라 또 놀러 오라는 말이 절로 나왔다.', place: 'store', who: 'friend', face: 'cheer', run: 'talk' },
    { t: '중학교 친구들이 {아이}만 빼고 바다에 다녀온 사진이 올라왔다. 바쁠까 봐 안 물어봤다고 한다. {아이}은/는 괜찮다는데 저녁을 남겼다.', place: 'room', who: 'child', face: 'quiet', run: 'phone', light: 'night' },
  ],
  'g-report': [
    {
      t: '업체에서 써 준 보고서로 {아이}네 동아리가 상을 받았다. {아이}은/는 상장을 가방에서 꺼내지도 않았다. 나도 축하한다고 하기가 좀 그랬다.',
      place: 'desk', who: 'child', face: 'uneasy', run: 'rest',
      slip: { t: '{아이}이/가 보고서를 처음부터 다시 써서 냈다. 이번에는 선생님이 물어보셔도 다 대답했다고 한다. 업체에 준 40만 원만 날렸다.', place: 'desk', who: 'child', face: 'sleepy', run: 'write', light: 'night' },
    },
    { t: '보고서에 이름만 올린 동아리 애가 {아이}한테 음료수를 사 왔단다. {아이}은/는 받아 마셨지만 2학기 조 짤 때는 그 애를 뺐다.', place: 'hallway', who: 'friend', face: 'sulky', run: 'talk' },
    { t: '{아이}이/가 탐구 보고서 점수가 잘 나왔다고 보여 줬다. 맞춤법만 봐준 거지만 같이 늦게까지 앉아 있던 보람은 있었다.', place: 'paper', who: 'me', face: 'shy', run: 'phone', emote: '♥', fx: '신뢰+1' },
  ],
  'g-half': [
    { t: '정시에 힘을 주기로 한 {아이}이/가 수학 기출을 벌써 세 번째 풀고 있다. 학교 숙제는 했냐고 물으면 “그건 안 해도 돼” 하고 끝이다.', place: 'desk', who: 'child', face: 'focus', run: 'write', light: 'night' },
    { t: '{아이}이/가 자습 시간에 수행평가를 하니까 옆자리 애가 그걸 왜 하냐고 물었단다. 내신까지 챙기라고 한 게 나라서 좀 찔렸다.', place: 'classroom', who: 'child', face: 'uneasy', run: 'write' },
    { t: '재수는 못 시킨다는 말에 화났던 {아이}이/가 며칠 만에 말을 걸었다. 떨어지면 자기가 벌어서라도 하겠단다. 그런 일은 없게 하자고 하고 과일을 깎아 줬다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'talk' },
  ],
  'g-class': [
    { t: '{아이}이/가 수업 시간에 딴 문제집을 푸는 걸 선생님이 보셨는데 그냥 고개만 끄덕이고 지나가셨단다. “차라리 혼내시지.” {아이}은/는 그게 더 마음에 걸리는 모양이다.', place: 'classroom', who: 'teacher', face: 'uneasy', run: 'write' },
    { t: '등록금 생각해서 수업을 들으라고 했더니 {아이}이/가 진짜로 사회 시간에 질문을 했단다. 선생님이 너무 반가워하셔서 다음 시간 질문까지 미리 적어 간다.', place: 'classroom', who: 'child', face: 'home', run: 'talk' },
  ],
  // 동네 일반고에 간 집
  'g-near': [
    { t: '{아이} 지각 때문에 차리기 시작한 아침을 이제 {짝}도 먹고 나간다. 고맙다고는 하는데 설거지는 아무도 안 한다.', place: 'kitchen', who: 'family', face: 'sleepy', run: 'walk', light: 'day' },
    { t: '{아이}이/가 웬일로 8시에 학교에 도착했단다. 지각 벌로 교문 앞을 쓰는 건 정말 싫었나 보다. 이번 달은 아직 하루도 안 늦었다.', place: 'gate', who: 'child', face: 'home', run: 'walk', light: 'day' },
    { t: '출근길에 같이 걷던 {아이}이/가 학교 앞에서 친구를 보더니 먼저 가겠다고 뛰어갔다. 큰길까지만 같이 가는 걸로 저절로 정해졌다.', place: 'street', who: 'friend', face: 'cheer', run: 'walk', light: 'day' },
  ],
  'g-ride': [
    { t: '용돈에서 택시비를 뺀다고 한 뒤로 {아이}이/가 7시 버스를 안 놓친다. 대신 머리를 반만 말리고 뛰어나가서 감기라도 걸릴까 봐 걱정이다.', place: 'busStop', who: 'child', face: 'sulky', run: 'walk', light: 'day' },
    { t: '밤에 머리를 감고 자라고 했더니 {아이} 베개가 자꾸 축축하다. 드라이어를 사 달라는데 집에 멀쩡한 게 있다.', place: 'room', who: 'child', face: 'sulky', run: 'rest', light: 'night' },
    { t: '비가 와서 {아이}이/가 자전거를 학교에 두고 왔다. 주말에 가지러 간다더니 까먹었다. 결국 {짝}이/가 차에 실어 왔다.', place: 'gate', who: 'partner', run: 'walk', light: 'rain' },
  ],
  'g-far': [
    { t: '일찍 오는 날이라 {아이}이/가 저녁을 먹자마자 잤다. 깨워 달라는 말도 없이 자길래 그냥 뒀더니 아침까지 열 시간을 잤다.', place: 'room', who: 'child', face: 'sleepy', run: 'sleep', light: 'night' },
    { t: '{아이}이/가 먼 학교에 같이 다니는 애랑 지하철에서 단어 시험을 본다고 한다. 틀린 사람이 음료수를 산단다. 다니는 게 좀 덜 힘들어 보인다.', place: 'subway', who: 'friend', face: 'home', run: 'ride' },
    { t: '역 앞에서 {아이}을/를 기다리다가 주차 딱지를 끊겼다. 4만 원이다. 집에 와서 {짝}한테 말했더니 다음부터는 시장 뒷길에 대라고 알려 줬다.', place: 'carFront', who: 'meOnly', run: 'ride', emote: '돈', fx: '현금-4', light: 'night' },
  ],
  'g-lab': [
    { t: '{아이}이/가 실험 동아리 얘기를 하느라 저녁을 먹는 데 한 시간이 걸렸다. 나는 반도 못 알아들었다. 숙제는 했냐는 말이 목까지 올라왔는데 참았다.', place: 'dinner', who: 'me', face: 'cheer', run: 'talk' },
    { t: '토요일 동아리에서 먼저 나오는 게 미안했는지 {아이}이/가 실험 정리를 집에서 해 간다. 토요일에 쉬라고 일찍 오게 한 건데 소용이 없게 됐다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
    { t: '실험실에서 본 동아리 애들이 김밥을 잘 먹었다고 인사를 전해 왔다. “다음에는 오지 말고 김밥만 보내 줘.” {아이}이/가 그 말도 같이 전했다.', place: 'lab', who: 'friend', face: 'giggle', run: 'talk' },
  ],
  'g-doze': [
    { t: '맨 앞자리로 옮긴 {아이}이/가 수업 내용을 집에서 곧잘 말해 준다. 그래도 다음부터는 선생님께 전화하지 말라고 못을 박았다.', place: 'dinner', who: 'me', face: 'sulky', run: 'talk' },
    { t: '열두 시가 넘어서 {아이} 방 문틈으로 휴대폰 불빛이 보였다. 노크를 했더니 금방 꺼진다. 다시 켰는지는 모르겠지만 오늘은 그냥 자러 갔다.', place: 'shutDoor', who: 'meOnly', run: 'rest', light: 'night' },
    { t: '골라 준 인강을 {아이}이/가 3강까지 들었다. 학교 진도보다 빨라서 수업 시간에 아는 게 나온다고 한다. 돈값은 하려나 보다.', place: 'screen', who: 'child', face: 'home', run: 'write' },
  ],
  // ── m ──
  'm-sitter': [
    { t: '저녁에 와 주시는 분이 {아이}이/가 요즘 체육 시간을 싫어한다고 알려 주셨다. 나는 처음 듣는 얘기였다. 자기 전에 물어봤더니 이제는 괜찮다고 한다.', place: 'living', who: 'me', face: 'home', run: 'talk', fx: '신뢰+1' },
    { t: '여섯 시에 퇴근하려고 가방을 싸는데 박 부장이 회의를 잡았다. {짝}한테 전화했더니 그쪽도 못 나온다고 한다. 결국 {아이} 저녁은 또 편의점이었다.', place: 'office', who: 'boss', face: 'uneasy', run: 'phone', emote: '땀', w: 4 },
    { t: '집에 와 보니 {아이}이/가 불을 다 켜 놓고 거실에서 자고 있었다. 혼자 있는 게 무섭다는 말은 한 번도 안 했다. 이불을 덮어 주는데 미안했다.', place: 'living', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night' },
  ],
  'm-tax': [
    { t: '봄옷을 사 달라던 {아이}한테 작년 걸 한 해만 더 입자고 했다. 소매가 짧긴 짧다. 연말정산으로 세금을 더 낸 것만 아니면 그냥 사 줬을 거다.', place: 'hallway', who: 'me', face: 'sulky', run: 'talk', fx: '스트레스+1' },
    { t: '연말정산에서 세금을 더 내게 돼서 이번 달 월급에서도 80만 원이 빠졌다. 다음 달까지는 이렇게 가야 한다. 점심은 구내식당에서 먹고 커피는 집에서 타 간다.', place: 'cafeteria', who: 'meOnly', face: 'home', run: 'rest', emote: '돈', w: 4 },
    { t: '주말에 물류 창고 일을 나간 다음 날은 둘 다 점심때까지 못 일어난다. {아이}이/가 라면을 세 개 끓여서 불렀다. 셋이 오랜만에 같이 앉아서 먹었다.', place: 'kitchen', who: 'family', face: 'home', run: 'rest', light: 'day', w: 2 },
  ],
  'm-back': [
    { t: '{짝} 아버지가 퇴원하시고 전화를 주셨다. 이제 동네 한 바퀴는 걸으신다고 한다. 우리가 낸 수술비가 아깝다가도 밝은 목소리를 들으니 좋았다.', place: 'living', who: 'couple', run: 'phone', w: 4 },
    { t: '수술비를 형제끼리 나눠 낸 뒤로 막내네가 우리를 피한다. 이번 주말에도 온다고 했다가 안 온다고 했다. {짝}은/는 괜찮다는데 표정은 안 괜찮아 보인다.', place: 'chat', who: 'couple', face: 'quiet', run: 'phone', fx: '부부-1' },
    { t: '{짝} 아버지는 퇴원하셨는데 병실에서 자던 우리가 아직 피곤하다. 회사에서 졸다가 박 부장한테 어디 아프냐는 소리까지 들었다.', place: 'office', who: 'boss', face: 'sleepy', run: 'doze', emote: 'zzz', w: 2 },
  ],
  'm-phish': [
    { t: '할머니가 전화하셔서 요즘 살림은 괜찮냐고 물으신다. 우리가 드린 돈이 자꾸 마음에 걸리시나 보다. 괜찮다고 했지만 이번 달 카드값은 좀 걱정이다.', place: 'grandma', who: 'grandmaMe', run: 'phone' },
    { t: '큰집에서 할머니 생활비를 다달이 10만 원씩 보태겠다고 연락이 왔다. 많지는 않아도 같이 하겠다는 말이 고마웠다.', place: 'chat', who: 'couple', run: 'phone', fx: '부부+1' },
    { t: '할머니 휴대폰에 우리 셋 번호를 크게 저장해 드렸다. 모르는 번호는 받지 마시라고 했는데, 택배 전화까지 안 받으셔서 또 가서 알려 드렸다.', place: 'grandma', who: 'grandma', face: 'home', run: 'phone', emote: '?' },
  ],
  'm-grad': [
    { t: '{짝}이/가 대학원에 가는 날은 {아이}이랑/랑 둘이 저녁을 먹는다. {아이}이/가 어른도 시험을 보냐고 물어서 {짝}도 다음 주가 중간고사라고 알려 줬다.', place: 'dinner', who: 'me', face: 'home', run: 'talk', w: 5 },
    { t: '{짝}이/가 새벽까지 과제를 하다가 식탁에 엎드려 잔다. 깨워서 들어가라고 했더니 한 장만 더 쓰겠다고 한다. 저러다 몸이 상할까 걱정이다.', place: 'kitchenNight', who: 'partnerOnly', run: 'sleep', emote: 'zzz', light: 'night', w: 5 },
    { t: '{짝} 회사 후배가 대학원에 붙었다고 한다. {짝}한테는 나중에 가라고 했던 게 마음에 걸린다. 통장을 열어 봤는데 등록금 내기는 아직 어렵다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', light: 'night', if: (s) => !on(s, 'jobless') },
  ],
  'm-market': [
    {
      t: '점심시간에 주가를 보다가 밥을 다 식혔다. 산 값보다 조금 올라 있다. 박 부장이 벌써 팔았냐고 묻길래 아직이라고 했다.',
      place: 'cafeteria', who: 'meOnly', face: 'home', run: 'phone',
      slip: { t: '주가가 또 떨어졌다. {짝}한테 말할까 하다가 {짝}도 봤을 것 같아서 관뒀다. 저녁에 둘 다 말이 없으니 {아이}이/가 무슨 일 있냐고 묻는다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'phone', emote: '...' },
    },
    { t: '{짝}이/가 그때 주식을 샀으면 얼마를 벌었을지 계산해서 보여 줬다. 대학 통장에는 이자가 만 원 남짓 붙었다. 못 들은 척하고 빨래를 갰다.', place: 'living', who: 'couple', run: 'phone', emote: '돈' },
    { t: '박 부장이 산 주식이 뚝 떨어졌다고 한다. 사무실이 하루 종일 조용했다. 집에 와서 {짝}한테 말했더니 안 사길 잘했다고 한다.', place: 'office', who: 'boss', face: 'uneasy', run: 'down', w: 4, fx: '부부+1' },
  ],
  'm-market-down': [
    { t: '{짝}이/가 팔아 버린 주식이 조금 올랐다고 했다. 그 얘기는 이제 그만하자고 했더니 {짝}도 앱을 지웠다.', place: 'living', who: 'couple', face: 'quiet', run: 'phone', w: 3 },
    { t: '안 판 주식이 며칠 오르더니 도로 내려갔다. 없는 돈으로 치기로 했으면서 아침마다 화장실에서 본다.', place: 'hallway', who: 'meOnly', face: 'home', run: 'phone', w: 3 },
    {
      t: '주식을 다 팔고 나니 적금 만기 문자가 왔다. {짝}이랑/랑 이번에는 주식 생각 말고 그냥 적금에 다시 넣기로 했다.',
      place: 'bank', who: 'couple', run: 'talk', w: 3,
      slip: { t: '{아이}이/가 주식으로 얼마를 잃었냐고 물었다. 싸우는 소리를 다 들은 모양이다. 걱정하지 말라고 했는데 {아이}은/는 학원 하나 끊어도 된다고 한다.', place: 'room', who: 'me', face: 'uneasy', run: 'talk', fx: '스트레스+2' },
    },
  ],
  'm-market-up': [
    { t: '주식을 팔아 떼어 둔 돈으로 {아이} 특강을 등록했다. {짝}은/는 아직도 가끔 그때 팔지 말걸 하고 말한다. 나는 못 들은 척한다.', place: 'academy', who: 'couple', run: 'talk', w: 3 },
    {
      t: '{짝}이/가 이번에는 다른 주식을 사 보자고 한다. 번 김에 그만하자고 했더니 며칠째 뉴스만 틀어 놓고 눈치를 본다.',
      place: 'living', who: 'couple', run: 'rest', w: 3, fx: '부부-1',
      slip: { t: '회식 자리에서 또 주식 얘기가 나와서 화장실에 간다고 일어났다. 남들 번 얘기를 듣고 있기가 싫었다.', place: 'office', who: 'meOnly', face: 'quiet', run: 'walk', w: 3 },
    },
    { t: '여행 가서 찍은 사진을 뽑았다. 셋이 같이 나온 게 두 장밖에 없다. {아이}이/가 그중 하나를 자기 책상에 갖다 놓았다.', place: 'desk', who: 'child', face: 'home', run: 'walk', fx: '신뢰+1' },
  ],
  'm-consult': [
    { t: '컨설팅에서 읽으라고 한 책이 세 권 왔다. {아이}은/는 한 권도 안 폈다. 낸 돈을 생각하면 잔소리가 나오는데 꾹 참았다.', place: 'desk', who: 'me', face: 'sulky', run: 'rest', emote: '돈' },
    { t: '{짝}이/가 입시 설명회 영상을 보다가 소파에서 잠들었다. 적어 둔 걸 보니 앞에 세 줄이 전부다. 나머지는 이번 주말에 내가 봐야겠다.', place: 'living', who: 'partnerOnly', run: 'sleep', emote: 'zzz', light: 'night', if: bothIn },
    { t: '{아이}이/가 담임 선생님과 상담을 하고 왔다. 잘하고 있다고 하셨다는데 뭘 잘하고 있는지는 모르겠다고 한다. 그래도 표정은 밝았다.', place: 'hallway', who: 'child', face: 'home', run: 'walk', w: 5 },
  ],
  'm-land': [
    { t: '밭 판 돈 때문에 큰집하고 싸운 뒤로 할머니가 우리보고 먼저 전화하라고 하신다. 며칠을 미루다가 했는데 큰집에서 안 받아서 문자만 남겼다.', place: 'living', who: 'grandmaMe', face: 'uneasy', run: 'phone', w: 4 },
    { t: '밭 판 돈을 더 양보했더니 큰집에서 고맙다고 쌀을 한 포대 보냈다. 억울해하던 {짝}도 좀 누그러졌다. 당분간 쌀값은 안 든다.', place: 'door', who: 'couple', run: 'talk', w: 4, fx: '부부+1' },
    { t: '할머니가 우리가 드린 돈으로 택시를 타고 병원에 다녀왔다고 자랑하셨다. 상의도 없이 드렸다고 화났던 {짝}도 잘하셨다고 했다. 좀 풀린 것 같다.', place: 'kitchen', who: 'couple', run: 'phone', w: 3, fx: '부부+1' },
  ],
  'm-roof': [
    { t: '비가 많이 와서 할머니께 전화했더니 새로 고친 지붕이 하나도 안 샌다고 하신다. 들어간 돈이 아깝다가도 이런 날은 고치길 잘했다 싶다.', place: 'grandma', who: 'grandmaMe', run: 'phone', light: 'rain' },
    { t: '할머니 댁에 전기장판을 하나 더 보내 드렸다. 보일러까지 못 바꿔 드린 게 걸린다. 큰집에 다시 말을 꺼내 볼까 한다.', place: 'store', who: 'meOnly', face: 'home', run: 'walk', w: 5 },
    { t: '할머니가 {아이} 방을 쓰셔서 {아이}은/는 거실에서 공부한다. 할머니는 미안하다며 저녁마다 산책을 나가신다. 할머니 댁을 빨리 고쳐야 한다.', place: 'living', who: 'grandma', face: 'uneasy', run: 'write', fx: '집중-1' },
  ],
  'm-rent': [
    { t: '보증금을 더 맡긴 덕에 월세가 17만 원 줄었다. 다달이 덜 내니 좋기는 한데, 텅 빈 통장을 다시 채우려면 몇 년은 걸리겠다.', place: 'kitchenNight', who: 'couple', run: 'write', w: 4 },
    { t: '월세가 8만 원 줄어서 {짝}이/가 그만큼 외식을 하자고 했다. 한 번 먹고 나니 8만 원이 넘었다. 다음 달부터는 진짜 모으기로 했다.', place: 'snack', who: 'family', face: 'giggle', run: 'talk', emote: '돈', w: 4 },
    { t: '{짝}이/가 부동산 앞을 지나다가 요즘 월세를 보고 왔다. 우리 집도 다음에는 오를 것 같다고 한다. 대학 통장은 안 건드리기로 약속했다.', place: 'street', who: 'couple', run: 'walk', w: 4 },
  ],
})
