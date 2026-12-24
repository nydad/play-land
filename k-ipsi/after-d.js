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
    { t: '자율 학습을 3일만 하기로 한 {아이}이/가 안 하는 날에도 도서관에 들렀다 온다. 집에 오면 눕게 돼서 그런단다. 저녁을 같이 먹자고 뺀 건데 좀 허탈하다.', place: 'door', who: 'me', face: 'home', run: 'walk' },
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
    { t: '전학 갈 학교 교복을 맞추러 갔다. {아이}이/가 전에 입던 교복은 어떻게 하냐고 물었다. 몇 달 안 입어서 새것 같은데 물려줄 데도 없다.', place: 'store', who: 'me', face: 'quiet', run: 'walk', if: (s) => !!s.high?.left || s.flags.leftJasa != null },
    { t: '{아이}이/가 방학 보충을 하루도 안 빠지고 나간다. 한 학기만 더 다녀 보기로 했더니 자기도 급한 모양이다. 방학인데도 여섯 시에 일어난다.', place: 'door', who: 'child', face: 'sleepy', run: 'walk', emote: '땀' },
    { t: '전학 가는 {아이} 반 친구가 문제집을 여러 권 주고 갔다고 한다. {아이}은/는 받아 와서 꽂아만 놨다. {짝}은/는 그걸 보고 우리도 갔어야 하나 또 고민한다.', place: 'desk', who: 'child', face: 'quiet', run: 'rest' },
  ],
  'g-leave2': [
    { t: '전학 서류를 내고 오는 길에 {아이}이/가 배고프다고 해서 국밥을 먹었다. 이제 여섯 시에 안 일어나도 된다고 좋아한다. 나는 1학년 성적이 자꾸 마음에 걸린다.', place: 'snack', who: 'me', face: 'home', run: 'talk', if: (s) => !!s.high?.left || s.flags.leftJasa != null },
    { t: '전학 얘기를 접은 뒤로 {아이} 표정이 좀 편해졌다. 등급 얘기를 안 하기로 했는데 {짝}이/가 밥을 먹다가 또 꺼내서 내가 식탁 밑에서 발을 찼다.', place: 'dinner', who: 'family', face: 'home', run: 'talk' },
  ],
  'g-newdesk': [
    { t: '{아이}이/가 새 학교에서 같이 급식을 먹는 애가 생겼단다. 쉬는 시간에 지우개를 빌리러 온 애라고 한다. 아직 이름 말고는 모른다는데 나는 한시름 놨다.', place: 'classroom', who: 'friend', face: 'home', run: 'talk', if: (s) => ![1, 2, 8].includes(month(s)) },
    { t: '{아이}이/가 새 학교 애들하고 노느라 토요일마다 늦게 들어온다. 친해지라고 한 게 나라서 말은 못 하고 시계만 봤다.', place: 'living', who: 'meOnly', run: 'rest', light: 'night' },
    { t: '새 학교 방과 후 반에서 {아이}이/가 전에 틀렸던 문제를 또 만났다. 이번에는 다 풀었다며 문제집을 들고 와서 여기라고 짚어 보인다.', place: 'classroom', who: 'child', face: 'home', run: 'write', if: (s) => ![1, 2, 8].includes(month(s)) },
  ],
  'g-moms': [
    { t: '{아이} 반에 간식을 같이 나른 엄마가 수학 학원에 빈자리가 났다고 연락을 줬다. 고마운데 학원비가 38만 원이란다. {짝}한테는 아직 말을 못 꺼냈다.', place: 'chat', who: 'moms', run: 'phone', emote: '돈' },
    { t: '등록금이 버겁다던 엄마가 따로 밥을 먹자고 연락했다. 자사고 모임보다 이쪽이 마음이 편하다. 둘이서 다음 달 고지서 걱정만 하다가 왔다.', place: 'moms', who: 'moms', run: 'talk' },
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
  // 과학고나 영재학교에 떨어지고 일반고에 온 집
  'g-lab-sci': [
    { t: '토요일에 과학실에 따라갔다 온 뒤로 {아이}이/가 집에서도 종이컵을 늘어놓는다. 내 커피잔까지 가져다 써서 아침에 물 마실 컵이 없었다.', place: 'kitchen', who: 'child', face: 'focus', run: 'write' },
    { t: '실험으로 대학도 갈 수 있냐고 물은 뒤로 {아이}이/가 과학실 얘기를 안 한다. 오늘은 그냥 뭐 했냐고만 물었다. “물 끓였어.” 거기까지였다.', place: 'dinner', who: 'me', face: 'quiet', run: 'talk', emote: '...' },
    { t: '토요일에 일찍 오기로 한 {아이}이/가 과학실 애들하고 영상 통화를 켜 놓고 점심을 먹는다. 몸만 집에 왔다. 국이 식는다고 해도 안 듣는다.', place: 'dinner', who: 'child', face: 'cheer', run: 'phone', light: 'day', if: (s) => ![1, 2, 8].includes(month(s)) },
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
    { t: (s) => '“나 오늘 동네 한 바퀴 다 걸었다!” 허리 수술을 받고 퇴원하신 ' + (s.family.mom ? '아버님이' : '장인어른이') + ' 전화로 자랑을 하신다. {짝}이/가 내일은 두 바퀴를 걸으시라고 했다.', place: 'living', who: 'couple', run: 'phone', w: 4 },
    { t: '수술비를 형제끼리 나눠 낸 뒤로 막내네가 우리를 피한다. 이번 주말에도 온다고 했다가 안 온다고 했다. {짝}은/는 괜찮다는데 표정은 안 괜찮아 보인다.', place: 'chat', who: 'couple', face: 'quiet', run: 'phone', fx: '부부-1' },
    { t: (s) => (s.family.mom ? '아버님은' : '장인어른은') + ' 퇴원하셨는데 병실에서 번갈아 자던 우리가 아직 피곤하다. 회사에서 졸다가 박 부장한테 어디 아프냐는 소리까지 들었다.', place: 'office', who: 'boss', face: 'sleepy', run: 'doze', emote: 'zzz', w: 2 },
  ],
  'm-phish': [
    { t: '할머니가 전화하셔서 요즘 살림은 괜찮냐고 물으신다. 우리가 드린 돈이 자꾸 마음에 걸리시나 보다. 괜찮다고 했지만 이번 달 카드값은 좀 걱정이다.', place: 'grandma', who: 'grandmaMe', run: 'phone' },
    { t: '큰집에서 할머니 생활비를 다달이 10만 원씩 보태겠다고 연락이 왔다. 많지는 않아도 같이 하겠다는 말이 고마웠다.', place: 'chat', who: 'couple', run: 'phone', fx: '부부+1' },
    { t: '할머니 휴대폰에 우리 셋 번호를 크게 저장해 드렸다. 모르는 번호는 받지 마시라고 했는데, 택배 전화까지 안 받으셔서 또 가서 알려 드렸다.', place: 'grandma', who: 'grandma', face: 'home', run: 'phone', emote: '?' },
  ],
  'm-grad': [
    { t: '대학원 등록금을 낸 {짝}이/가 저녁마다 책을 읽는다. {아이}이/가 어른도 시험을 보냐길래 개강하면 {짝}도 본다고 했더니 되게 좋아했다.', place: 'dinner', who: 'me', face: 'home', run: 'talk', w: 5 },
    { t: '{짝}이/가 새벽까지 대학원 책을 읽다가 식탁에 엎드려 잔다. 깨워서 들어가라고 했더니 한 장만 더 보겠다고 한다. 저러다 몸이 상할까 걱정이다.', place: 'kitchenNight', who: 'partnerOnly', run: 'sleep', emote: 'zzz', light: 'night', w: 5 },
    { t: '{짝} 회사 후배가 대학원에 붙었다고 한다. {짝}한테는 나중에 가라고 했던 게 마음에 걸린다. 통장을 열어 봤는데 등록금 내기는 아직 어렵다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', light: 'night', if: (s) => !on(s, 'jobless') },
  ],
  'm-market': [
    {
      t: '점심시간에 주가를 보다가 밥을 다 식혔다. 산 값보다 조금 올라 있다. 박 부장이 벌써 팔았냐고 묻길래 아직이라고 했다.',
      place: 'cafeteria', who: 'meOnly', face: 'home', run: 'phone',
      slip: { t: '주가가 또 떨어졌다. {짝}한테 말할까 하다가 {짝}도 봤을 것 같아서 관뒀다. 저녁에 둘 다 말이 없으니 {아이}이/가 무슨 일 있냐고 묻는다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'phone', emote: '...' },
    },
    { t: '{짝}이/가 그때 주식을 샀으면 얼마를 벌었을지 계산기로 보여 준다. 대학 통장에 붙은 이자 만 원을 나도 보여 줬더니 계산기를 껐다.', place: 'living', who: 'couple', run: 'phone', emote: '돈' },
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
    { t: '입시 컨설팅 대신 {아이}이/가 담임 선생님과 상담을 하고 왔다. 잘하고 있다고 하셨다는데 뭘 잘하고 있는지는 저도 모르겠단다.', place: 'hallway', who: 'child', face: 'home', run: 'walk', w: 5 },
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
  // ── p. 고등학교 원서를 쓰기까지 ──
  'p-name': [
    { t: '냉장고에 붙인 고등학교 이름 밑에 {아이}이/가 제 이름도 적어 놨다. 할머니가 보시고 벌써 거기 다니냐고 물으셨다.', place: 'fridge', who: 'child', face: 'proud', run: 'write' },
    { t: '내가 냉장고에 붙인 고등학교 이름 위에 {아이}이/가 급식표를 붙여 놨다. 학교 이름이 반만 보인다. 일부러 그랬냐고 물으니 자리가 없었단다.', place: 'fridge', who: 'me', face: 'home', run: 'talk', emote: '...' },
    { t: '중3 때 얘기하기로 해 놓고 나 혼자 고등학교를 찾아보고 있었다. {아이}이/가 뒤에서 화면을 보더니 “아직 2년 남았다며?” 한다.', place: 'screen', who: 'me', face: 'giggle', run: 'phone', emote: '땀' },
  ],
  'p-sci-camp': [
    { t: '한 달 200만 원짜리 대비반에 다니는 {아이}이/가 차에서 저녁을 먹다가 잠들었다. 젓가락을 쥐고 잔다. 남은 김밥은 내가 먹었다.', place: 'carsNight', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night' },
    { t: '학교에서 하던 달걀 껍데기 실험을 {아이}이/가 집에서도 한다. 식초를 한 병 다 써서 부엌에서 3일째 신 냄새가 난다.', place: 'kitchen', who: 'child', face: 'focus', run: 'write' },
    { t: '서점에서 사 온 어려운 문제집에서 우리가 못 푼 문제가 열일곱 개 모였다. {아이}이/가 그것만 적어서 수학 선생님께 여쭤보러 갔다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
  ],
  'p-lang-form': [
    { t: '외고에 간다고 영어부터 하더니 {아이}이/가 사회 수행평가가 있는 걸 그날 아침에야 알았다. 그러고 보니 나도 영어 말고는 물어본 게 없다.', place: 'door', who: 'me', face: 'startled', run: 'walk', emote: '땀' },
    { t: '영어 만화책 열 권을 {아이}이/가 벌써 다 읽고 처음부터 다시 본다. 거기 나오는 고양이 이름으로 나를 부르는데 무슨 뜻인지 안 알려 준다.', place: 'living', who: 'me', face: 'giggle', run: 'rest' },
  ],
  'p-art-lesson': [
    {
      t: (s) =>
        '따로 레슨을 받는 {아이}이/가 요즘 ' +
        ['선만 긋는다. 스케치북 한 권이 전부 줄이다.', '같은 네 마디만 한다. 나까지 외워서 설거지하면서 부른다.', '거울 앞에서 뛰는 자세만 한다. 장판이 벌써 다 밀렸다.'][artOf(s)] +
        ' 재미없지 않냐고 물었더니 재미있단다.',
      place: 'room', who: 'child', face: 'focus', run: 'write',
    },
    { t: '학교에 남아서 연습하는 {아이}을/를 선생님이 한 시간이나 봐 주셨단다. 고마워서 음료수를 보냈더니 마음만 받겠다며 도로 보내셨다.', place: 'hallway', who: 'teacher', face: 'home', run: 'talk' },
    {
      t: (s) => '전화로 한마디 한 뒤로 조용하시던 할머니가 {아이}한테 ' + ['물감', '악보', '운동화'][artOf(s)] + ' 사라고 5만 원을 보내셨다. 나한테는 아무 말씀도 없으셨다.',
      place: 'chat', who: 'child', face: 'cheer', run: 'phone', emote: '돈',
    },
  ],
  'p-work-tour': [
    { t: '한결공고에 모시고 갔다 온 할머니가 경로당에서 그 얘기를 하고 다니신단다. 졸업생이 간 회사 이름까지 외우셨다. 그래도 보내라고는 안 하신다.', place: 'grandma', who: 'grandma', face: 'home', run: 'talk', w: 6 },
    { t: '우리끼리 정했다고 말씀드린 뒤로 전화가 없던 할머니가 {아이}한테 문자를 보내셨다. ‘기계 조심해라.’ {아이}이/가 그걸 나한테 보여 줬다.', place: 'chat', who: 'child', face: 'shy', run: 'phone' },
  ],
  'p-check': [
    {
      t: '담임 선생님 말씀을 전해 들은 뒤로 {아이}이/가 달력에 원서 내는 날을 적어 놨다. 지나간 날은 빨간 색연필로 지운다. 나까지 떨린다.',
      place: 'room', who: 'child', face: 'focus', run: 'write',
      slip: { t: '아직 모자란다는 말을 전한 뒤로 {아이} 방에 불이 늦게까지 켜져 있다. 오늘은 들어가서 그냥 꺼 줬다. 화낼 줄 알았는데 금방 잠들었다.', place: 'room', who: 'me', face: 'sleepy', run: 'sleep', light: 'night' },
    },
    { t: '담임 선생님이 권하신 고등학교에 토요일에 가 봤다. {아이}은/는 운동장을 한 바퀴 돌고 매점부터 찾았다. 나쁘지 않다는데 웃지는 않는다.', place: 'gate', who: 'me', face: 'quiet', run: 'walk', light: 'day' },
    { t: '고등학교 이름을 뗀 냉장고 자리에 {아이}이/가 배달 전단을 붙여 놨다. 학교 얘기는 안 꺼내고 전단만 보더니 닭발을 시키잔다.', place: 'fridge', who: 'me', face: 'home', run: 'talk' },
  ],
  'p-check-mine': [
    { t: '선생님께 들은 말을 {아이}한테 숨긴 게 계속 걸린다. 냉장고에 붙은 학교 이름을 보던 {아이}이/가 “나 열심히 해야겠네” 한다. 웃지도 않았다.', place: 'fridge', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    { t: '냉장고에 붙은 학교를 바꾼 뒤로 {아이}이/가 묻지 않아도 학교 얘기를 한다. 오늘은 거기 간 선배 얘기만 30분을 했다. 국이 다 식었다.', place: 'dinner', who: 'me', face: 'cheer', run: 'talk', fx: '의욕+1' },
    { t: '학교 이름을 떼고 나니 {아이}이/가 냉장고를 더 자주 연다. 가을에 다시 얘기하자고 한 걸 잊었나 했더니 달력 10월에 동그라미를 쳐 놨다.', place: 'kitchen', who: 'child', face: 'home', run: 'walk' },
  ],
  'p-sci-form': [
    { t: '영재학교에 원서를 낸 {아이}이/가 물컵에 얼음을 띄워 놓고 다 녹으면 넘치냐고 묻는다. 나는 넘친다고 했다가 졌다. 설거지는 내가 했다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'talk' },
    { t: '8월에 과학고만 쓰기로 한 {아이}이/가 과학 선생님을 피해 다녔는데 복도에서 딱 마주쳤단다. 선생님이 먼저 추천서 얘기를 꺼내셨다고 한다.', place: 'hallway', who: 'teacher', face: 'startled', run: 'talk', emote: '땀' },
  ],
  'p-sci-won': [
    { t: '영재학교에 붙은 {아이}이/가 요즘 제 방을 자꾸 둘러본다. 뭘 가져갈지 고르는 줄 알았는데 “내 방 창고로 쓰지 마” 하고 나간다.', place: 'room', who: 'me', face: 'home', run: 'walk' },
    { t: '안 가기로 한 영재학교의 합격 화면을 {아이}이/가 뽑아서 책상 앞에 붙여 놨다. 안 갈 건데 왜 붙이냐고 물으니 붙은 건 붙은 거란다.', place: 'desk', who: 'me', face: 'proud', run: 'talk' },
  ],
  'p-sci-aug': [
    { t: '과학고 원서를 낸 {아이}이/가 설거지하는 내 옆에 와서 아무거나 물어보라고 한다. 왜 그 실험을 했냐고 물었더니 20분을 대답했다.', place: 'kitchenNight', who: 'me', face: 'focus', run: 'talk' },
    { t: '과학고를 그만두기로 한 {아이}이/가 토요일에 열한 시까지 잤다. 일어나더니 누워서 과학책을 본다. 이건 그냥 재미있어서 보는 거란다.', place: 'room', who: 'child', face: 'home', run: 'rest', light: 'day' },
  ],
  'p-art-day': [
    {
      t: (s) =>
        '시험 날 내가 택시를 타고 갖다준 ' +
        ['물통을', '악보를', '운동화를'][artOf(s)] +
        ' {아이}이/가 현관 앞에 놔뒀다. 이제 저걸 두고 갈 일은 없겠다 했는데 어제 또 두고 나갔다.',
      place: 'door', who: 'child', face: 'startled', run: 'walk', emote: '땀',
    },
    { t: '시험 날 두고 간 물건 얘기가 나오면 {아이}이/가 나부터 본다. 택시를 안 타고 온 걸 아직 기억한다. 요즘은 나갈 때 가방을 세 번 열어 본다.', place: 'door', who: 'me', face: 'uneasy', run: 'walk' },
  ],
  'p-work-form': [
    // 발표가 바로 다음 주라서 붙었든 떨어졌든 맞는 말만 적는다.
    { t: '원서에 도장을 받으러 집에 뛰어온 날 {아이}은/는 2교시에야 들어갔단다. 선생님이 사정을 듣고 지각은 안 적으셨다고 한다. 나는 그걸 이제야 들었다.', place: 'classroom', who: 'teacher', face: 'home', run: 'talk', w: 1 },
    {
      t: '공고 원서를 안 낸 {아이}이/가 집 근처 고등학교에 로봇 동아리가 있는지 찾아서 적어 왔다. 제일 가까운 학교에만 없다고 한다.',
      place: 'screen', who: 'me', face: 'home', run: 'talk',
      slip: { t: '한결공고에 못 가게 한 뒤로 {아이}이/가 고장 난 걸 봐도 그냥 둔다. 청소기에서 소리가 나서 봐 달랬더니 서비스 센터에 맡기란다.', place: 'living', who: 'me', face: 'sulky', run: 'phone', emote: '...' },
    },
  ],
  'p-work-next': [
    {
      t: '너른들공고 발표를 기다리는 동안 {아이}이/가 집에 있는 나사를 다 조여 놨다. 그 바람에 화장실 문이 안 닫힌다. 도로 풀어 달라고 했더니 또 신이 났다.',
      place: 'hallway', who: 'child', face: 'focus', run: 'write', w: 1,
      if: (s) => !!s.high?.sent.job && s.high.sent.job.open == null && s.turn === 80,
    },
    { t: '공고를 접은 {아이}이/가 침대 밑에 넣어 둔 공구 상자를 도로 꺼냈다. 문손잡이가 헐겁다는 할머니 전화를 받고 나서다. 토요일에 가서 고쳐 드렸다.', place: 'grandma', who: 'grandma', face: 'proud', run: 'talk' },
  ],
  'p-sci-dec': [
    {
      t: '과학고에 붙은 애가 반 단톡방에 글을 올렸는데 {아이}이/가 축하한다는 말을 제일 먼저 적었단다. 그러고는 방에 들어가서 별마루고 자기소개서를 폈다.',
      place: 'chat', who: 'child', face: 'quiet', run: 'phone', emote: '...', w: 1,
      if: (s) => !!s.high?.sent.jasa && s.high.sent.jasa.open == null && s.turn === 81,
    },
    { t: '과학고에 떨어진 날 붕어빵을 사 왔던 애가 요즘도 놀러 온다. 둘이 수학 문제 하나를 놓고 한 시간을 싸웠다. 시험에 나오는 문제도 아니란다.', place: 'roomDay', who: 'friend', face: 'cheer', run: 'talk' },
  ],
  // ── g-sci. 기숙사 ──
  // 학기 중에는 아이가 집에 온 주에만 뒷줄이 나온다(course.js 의 dormLines). 날마다 집에 있는 것처럼 읽히는 말(weekdayTalk)이 들면 버려진다.
  'g-sci-bed': [
    { t: '기숙사에서 온 {아이} 가방을 열었더니 양말이 다 짝이 안 맞는다. 내가 정리해 준 서랍은 첫날 다 섞였단다. 짝을 맞춰서 도로 넣어 줬다.', place: 'door', who: 'me', face: 'home', run: 'rest' },
    { t: '첫날 기숙사에서 바로 나온 게 걸렸는데 집에 온 {아이}은/는 방 친구가 코 고는 흉내만 낸다. 한 시간을 그 얘기만 하고 또 잤다.', place: 'living', who: 'me', face: 'giggle', run: 'talk' },
    { t: '기숙사에 딸기를 돌린 뒤로 애들이 {아이}을/를 딸기라고 부른단다. 창피하다더니 이번에 들어갈 때는 뭐 사 갈 거냐고 먼저 묻는다.', place: 'kitchen', who: 'me', face: 'shy', run: 'talk' },
  ],
  'g-sci-rank': [
    { t: '첫 시험을 보고 기운이 없던 {아이}이/가 집에 와서 고기를 2인분 먹었다. 모르는 걸 물어볼 방 친구가 생겼는데 걔도 꼴찌 걱정을 한단다.', place: 'dinner', who: 'me', face: 'home', run: 'talk' },
    { t: '세 시간을 운전해서 데리고 온 날 얘기를 {아이}이/가 할머니께 했다. 할머니가 나한테 전화해서 잘했다고 하셨다. 허리는 아직 아프다.', place: 'living', who: 'me', face: 'home', run: 'phone' },
    { t: '토요일마다 수학 과외를 하느라 {아이}이/가 기숙사 빨래를 못 돌렸다. 집에 온 가방에서 냄새가 난다. 수학은 이제 좀 따라간단다.', place: 'door', who: 'me', face: 'sleepy', run: 'walk' },
  ],
  'g-sci-laundry': [
    { t: '집에 오는 날에는 약속을 안 잡기로 했더니 {아이}이/가 토요일 열 시에 알아서 일어났다. 할머니께는 영상 통화로 인사를 드렸다.', place: 'living', who: 'child', face: 'home', run: 'phone', light: 'day' },
    { t: '할머니가 얼려 둔 갈비를 보내셨다. 자느라 못 간 {아이}이/가 전화로 맛있다고 세 번을 말했다. 할머니 목소리가 이제 좀 풀리셨다.', place: 'kitchen', who: 'child', face: 'cheer', run: 'phone' },
    { t: '할머니 댁에 나 혼자 다녀온 게 미안했는지 {아이}이/가 집에 오자마자 설거지를 했다. 그러고는 또 열두 시까지 잤다.', place: 'kitchen', who: 'child', face: 'sleepy', run: 'write' },
  ],
  'g-sci-friday': [
    { t: '집에는 꼭 오라고 한 뒤로 {아이}이/가 금요일이면 오기는 온다. 이번에는 방 친구까지 데려왔다. 고기를 네 근 샀는데 한 점도 안 남았다.', place: 'dinner', who: 'friend', face: 'cheer', run: 'talk', emote: '돈' },
    { t: '한 번 안 왔던 {아이}이/가 이번에는 일찍 왔다. 얼려 둔 고기를 구워 줬더니 기숙사에서 먹은 치킨보다 낫단다. 빈말이라도 듣기 좋았다.', place: 'dinner', who: 'me', face: 'home', run: 'talk', fx: '신뢰+1' },
    { t: '보고 싶다고 한 번 말했더니 {아이}이/가 집에 오는 길에 내 커피를 사 온다. 버스에서 한 시간 반을 들고 있어서 다 식었다. 그래도 끝까지 마셨다.', place: 'door', who: 'me', face: 'shy', run: 'walk', emote: '♥' },
  ],
  'g-sci-paper': [
    { t: '온도계가 틀렸다고 발표한 뒤로 다른 조 애들이 {아이}한테 온도계를 봐 달라고 온단다. 집에 와서는 우리 집 체온계도 재 봤다. 그것도 틀렸다.', place: 'living', who: 'child', face: 'proud', run: 'write' },
    { t: '실험을 4일 만에 다시 한 {아이}이/가 집에 와서 열네 시간을 잤다. 일어나서 처음 한 말이 새로 산 온도계는 잘 맞는다는 거였다.', place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'day' },
    { t: '실험 숫자만 고쳐서 내자던 애가 {아이} 앞에 식판을 들고 와 앉았단다. 선생님께 일렀다고 밥을 따로 먹던 애다. 온도계 얘기는 서로 안 했다고 한다.', place: 'dinner', who: 'me', face: 'home', run: 'talk' },
  ],
  'g-sci-doctor': [
    { t: '의대 얘기가 나온 뒤로 {아이}이/가 집에 오면 자기 실험부터 설명한다. 이번에는 그림까지 그려 줬다. 어디서 놀라야 하는지 몰라 계속 놀랐다.', place: 'desk', who: 'me', face: 'focus', run: 'write' },
    { t: '일반고로 옮긴 {아이}한테 같이 실험하던 애가 결과 사진을 보내 줬다. {아이}은/는 오래 들여다보더니 ‘축하해’ 하고만 답장했다.', place: 'room', who: 'child', face: 'quiet', run: 'phone' },
    { t: '의대는 재수할 때 다시 생각하자고 한 걸 {아이}이/가 방 친구한테 말했단다. “걔네 집도 그 얘기 했대.” 그러고는 밥만 먹었다.', place: 'dinner', who: 'me', face: 'home', run: 'talk' },
  ],
  'g-sci-leave': [
    { t: '기숙사에서 나온 {아이}이/가 제 침대가 이렇게 넓었냐고 한다. 방 친구들은 {아이} 자리에 인형을 앉혀 놓고 사진을 보내왔다.', place: 'room', who: 'child', face: 'home', run: 'phone' },
    { t: '이번 학기만 다녀 보기로 한 {아이}이/가 집에 오면 달력부터 넘긴다. 방학까지 며칠이 남았는지 세는 모양이다. 나도 옆에서 같이 셌다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', emote: '...', if: (s) => ![1, 2, 8].includes(month(s)) },
    { t: '자기 전에 하기로 한 전화를 {아이}이/가 두 번이나 빼먹었다. 집에 온 날 물어보니 그냥 잠들었단다. 못 잔다던 애라 오히려 반가웠다.', place: 'living', who: 'me', face: 'sleepy', run: 'talk' },
  ],
  // ── g-lang. 외고 ──
  'g-lang-class': [
    { t: '중국어 과외는 이번 달까지만 하겠다고 선생님께 말씀드렸다. {아이}은/는 알았다면서도 과외 때 쓰던 공책을 계속 들고 다닌다.', place: 'desk', who: 'child', face: 'quiet', run: 'write', w: 4 },
    { t: '{아이}이랑/랑 같이 배운 중국어로 중국집에서 주문을 해 봤다. 사장님이 “네?” 하셨다. {아이}이/가 웃다가 물컵을 엎었다.', place: 'snack', who: 'me', face: 'giggle', run: 'talk' },
    { t: '중국어 쪽지 시험에서 {아이}이/가 이번에는 열세 개를 맞혔다. 지난번에는 아홉 개였다. 뒤에서 여섯 번째라고 묻지도 않았는데 알려 준다.', place: 'paper', who: 'me', face: 'proud', run: 'talk', w: 7 },
  ],
  'g-lang-first': [
    { t: '자기 전에 영어 단어 백 개를 외우던 {아이}이/가 잠꼬대를 영어로 했다. 뭐라고 했는지는 저도 모른단다. 오늘은 오십 개만 하라고 했다.', place: 'room', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night' },
    { t: '외고에 가서 수학을 더 시켰더니 {아이}한테 수학을 물어보러 오는 애가 생겼단다. 영어 시간에 기죽은 게 그걸로 좀 풀린 것 같다.', place: 'classroom', who: 'friend', face: 'proud', run: 'talk', fx: '의욕+1' },
    { t: '외국에서 살다 온 {아이} 옆자리 애가 놀러 왔다. 떡볶이가 맵다는 걸 영어로 뭐라고 하는지 둘이 10분을 떠들었다. 나는 물만 떠다 줬다.', place: 'kitchen', who: 'friend', face: 'cheer', run: 'talk' },
  ],
  'g-lang-science': [
    { t: '토요일마다 다른 학교에 과학을 들으러 가는 {아이}이/가 거기 애들이랑 점심까지 먹고 온다. 외고 급식은 뭐가 나오냐고 다들 묻는단다.', place: 'lab', who: 'friend', face: 'home', run: 'talk' },
    { t: '일반고로 옮긴 {아이}이/가 과학책을 네 권 받아 왔다. 어깨가 빠지겠다면서도 저녁에 한 권을 끝까지 넘겨 봤다. 중국어책은 책장에 그대로다.', place: 'desk', who: 'child', face: 'cheer', run: 'write' },
    { t: '문과에서도 뽑는 과를 찾아 준 뒤로 {아이}이/가 나한테 대학 얘기를 안 한다. 책상 위에는 제가 따로 뽑아 온 이과 안내문이 있었다.', place: 'desk', who: 'meOnly', run: 'rest', emote: '...' },
  ],
  'g-lang-fee': [
    { t: '연수를 가기로 한 {아이}이/가 벌써 여행 가방을 꺼내 놨다. 여름까지 세 달도 더 남았다. 세탁기는 오늘도 덜덜거린다.', place: 'room', who: 'child', face: 'cheer', run: 'walk', emote: '♪', if: (s) => s.turn < 98 },
    { t: '연수를 안 가는 {아이}이/가 중국어 자격시험을 접수했다. 시험비는 세뱃돈으로 냈단다. 접수 문자가 내 폰으로도 와서 알았다.', place: 'chat', who: 'child', face: 'quiet', run: 'phone' },
    { t: '연수비를 보탠 {아이}이/가 가서 쓸 돈을 모은다고 떡볶이도 안 사 먹는다. 보다 못해 만 원을 줬더니 그것도 저금통에 넣었다.', place: 'living', who: 'me', face: 'focus', run: 'rest', emote: '돈' },
  ],
  'g-lang-guest': [
    { t: '우리 집에서 지내고 간 중국 학생이 거기 짜장면 사진을 보내왔다. 우리 집에서 먹은 맛이 아니란다. {아이}이/가 또 오라고 답장을 썼다.', place: 'chat', who: 'child', face: 'cheer', run: 'phone' },
    { t: '우리가 싸 준 김을 중국 학생이 3일 만에 다 먹었다고 연락했다. {아이}이/가 더 보내 주자고 해서 스무 봉지를 샀다. 김보다 부치는 값이 더 나왔다.', place: 'store', who: 'me', face: 'home', run: 'talk', emote: '돈' },
    { t: '{아이}이/가 집에 왔던 중국 학생이랑 아직도 연락한다. 버스를 반대로 탄 얘기를 하면서 웃는다. 나는 그 밤만 생각하면 지금도 속이 탄다.', place: 'chat', who: 'child', face: 'giggle', run: 'phone' },
  ],
  // ── g-art. 예고와 체고 ──
  'g-art-first': [
    { t: '한 달 더 듣기로 한 토요일 실기 수업이 끝났다. {아이}은/는 더 하겠다는 말도 그만하겠다는 말도 없이 일요일에 열두 시간을 잤다.', place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', w: 5 },
    {
      t: (s) =>
        [
          '거실에서 흙을 만지던 {아이}이/가 컵을 하나 만들어 왔다. 물을 부으면 샌다. 그래서 내 책상에서 볼펜을 꽂아 쓴다.',
          '{아이}이/가 반주해 준 애가 대회에서 상을 탔다. 자기 상도 아닌데 저녁 내내 그 얘기를 했다. 연습곡은 언제 하냐고 물으려다 말았다.',
          '멀리뛰기가 재미있다던 {아이}이/가 제 키의 세 배를 뛰었단다. 거실에서 다시 보여 주려고 해서 온 식구가 말렸다.',
        ][artOf(s)],
      place: 'living', who: 'child', face: 'proud', run: 'talk', fx: '의욕+1',
    },
    {
      t: (s) =>
        '집에서는 쉬게 뒀더니 {아이}이/가 먼저 ' + ['연필을 깎았다', '악보를 폈다', '운동화 끈을 맸다'][artOf(s)] + '. 10분 하고 도로 누웠지만 내가 시킨 건 아니다. 모르는 척하고 과일을 깎아 줬다.',
      place: 'room', who: 'child', face: 'home', run: 'write',
    },
  ],
  'g-art-study': [
    { t: '수학을 접은 {아이}이/가 요즘 국어 지문을 소리 내서 읽는다. 내가 안방에 남겨 둔 수학 문제집 한 권은 아직 안 들켰다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
    { t: '{아이}한테만 수업하시던 수학 선생님이 요즘은 둘을 가르치신단다. 옆자리 애가 심심해서 깼다고 한다. {아이}은/는 이제 덜 억울하단다.', place: 'classroom', who: 'friend', face: 'home', run: 'write', if: (s) => ![1, 2, 8].includes(month(s)) },
    { t: '담임 선생님께 들은 대학 이름을 {아이}이/가 책상 앞에 써 붙였다. 밑에 작은 글씨로 ‘수학도 봄’이라고 적고 동그라미까지 쳐 놨다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
  ],
  'g-art-show': [
    {
      t: (s) => ['전시회', '연주회', '대회'][artOf(s)] + ' 날 할머니랑 찍은 사진을 할머니가 크게 뽑아서 보내셨다. 냉장고에 붙였더니 {아이}이/가 창피하다고 하면서도 떼지는 않는다.',
      place: 'fridge', who: 'child', face: 'shy', run: 'rest', fx: '신뢰+1',
    },
    { t: '학교에 남아서 더 하고 오는 {아이}을/를 데리러 갔다. 차에서 고생했다고 했더니 “그 말 할머니가 하라고 했지?” 한다. 맞아서 할 말이 없었다.', place: 'carFront', who: 'me', face: 'home', run: 'ride', light: 'night' },
    {
      t: (s) =>
        [
          '새로 산 큰 캔버스에 {아이}이/가 파란 하늘만 칠해 놨다. 소파는 아직도 벽에 붙어 있다. 언제 끝나냐고 물었더니 내년이란다.',
          '내년에 할 10분짜리 곡을 {아이}이/가 이제 둘째 장까지 한다. 첫 장은 나까지 다 외웠다. 다 하려면 여섯 장이 남았단다.',
          '징 박힌 운동화를 신고 잰 {아이} 기록이 조금 좋아졌단다. 장판에 낸 구멍에는 스티커를 붙여 놨다. 모르는 척해 줬다.',
        ][artOf(s)],
      place: 'living', who: 'child', face: 'focus', run: 'write',
    },
  ],
  'g-art-hand': [
    {
      t: (s) =>
        '3주를 쉰 {아이}이/가 병원에서 이제 ' + ['그려도', '쳐도', '뛰어도'][artOf(s)] + ' 된다는 말을 들었다. 오는 길에 나보고 빨리 좀 걸으라고 한다. 그날 저녁은 학교 얘기만 했다.',
      place: 'clinic', who: 'me', face: 'cheer', run: 'walk', w: 4, fx: '의욕+1',
    },
    {
      t: '평가를 마친 {아이}이/가 아직도 물리치료를 받는다. 아프면 꼭 말하기로 약속했더니 요즘은 하루에 세 번씩 말한다. 숨기는 것보다는 낫다.',
      place: 'clinic', who: 'me', face: 'home', run: 'talk',
      slip: { t: '한 달을 쉬게 된 {아이}이/가 얼음주머니를 갈아 주는 나한테 “다 까먹으면 어떡해?” 한다. 그럴 리 없다고는 했는데 나도 겁이 난다.', place: 'room', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
    },
    { t: '연습을 반으로 줄인 {아이}이/가 또 파스를 붙여 달라고 옆에 와 앉는다. 학교에 전화한 건 아직 안 풀렸다면서 붙이는 동안은 말을 잘한다.', place: 'living', who: 'me', face: 'home', run: 'talk' },
  ],
  'g-art-money': [
    { t: '280만 원짜리 특강에 다니는 {아이}이/가 열이 나는데도 나가겠다고 했다. 이번에는 내가 현관에서 막았다. 하루치 돈은 안 아까우니까 누우라고 했다.', place: 'door', who: 'me', face: 'sleepy', run: 'talk', w: 5 },
    { t: '한 달만 보낸 특강이 다음 주면 끝난다. {아이}이/가 2월에 혼자 볼 거라며 배운 걸 폰으로 찍어 온다. 벌써 200개가 넘는다.', place: 'screen', who: 'child', face: 'focus', run: 'phone', w: 5, if: (s) => s.turn === 106 },
    { t: '방학에 혼자 연습하러 다니는 {아이}이/가 교통비가 남았다며 안 받겠다고 한다. 돈 얘기를 들은 뒤로 자꾸 이런다. 가방에 몰래 넣어 놨다.', place: 'door', who: 'me', face: 'quiet', run: 'walk', emote: '돈', w: 5 },
  ],
  // ── g-work. 공고 ──
  'g-work-boots': [
    { t: '{아이} 작업복을 빨 때마다 나사가 나온다. 오늘은 주머니 일곱 개를 다 뒤지고 돌렸는데 또 세탁기에서 딸그락 소리가 난다.', place: 'living', who: 'meOnly', run: 'rest', emote: '땀' },
    { t: '드디어 기계를 만졌다고 {아이}이/가 들어오자마자 떠든다. 안전화를 신은 채로 현관에 서서 10분을 얘기했다. 벗으라는 말을 못 했다.', place: 'door', who: 'me', face: 'cheer', run: 'talk', fx: '신뢰+1' },
    { t: '단톡방에서 대학은 안 가냐고 묻던 큰집이 {아이}한테 콘센트 좀 봐 달라고 했다. 1학년은 아직 그런 거 안 배운다고 {아이}이/가 답했다.', place: 'chat', who: 'child', face: 'giggle', run: 'phone' },
  ],
  'g-work-turn': [
    { t: '일반고로 옮긴 {아이}이/가 수학 시간에 하나도 모르겠다고 한다. 그래도 점심은 반 애들이랑 먹는단다. 나는 점심 얘기만 자꾸 물어봤다.', place: 'dinner', who: 'me', face: 'home', run: 'talk', if: (s) => ![1, 2, 8].includes(month(s)) },
    {
      t: (s) =>
        s.turn < 92
          ? '자격증부터 따기로 한 {아이}이/가 책을 펴 놓고 잠들었다. 깨워서 눕히는데 책꽂이에 전학 신청서가 아직 꽂혀 있는 게 보였다.'
          : '공고에 남기로 한 {아이}이/가 저녁마다 자격증 책을 편다. 붙잡은 게 나라서 오늘은 옆에 앉아 전선 색깔 외우는 걸 도와줬다.',
      place: 'desk', who: 'me', face: 'sleepy', run: 'write',
    },
    { t: '점심시간이 싫다던 {아이}이/가 요즘 로봇 동아리에서 점심을 먹는단다. 말은 별로 안 하고 나사만 조인다고 한다. 그래도 혼자는 아니다.', place: 'club', who: 'friend', face: 'focus', run: 'write', if: (s) => ![1, 2, 8].includes(month(s)) },
  ],
  'g-work-cousin': [
    { t: '명절에 내가 작은아버지한테 한마디 한 걸 {아이}이/가 친구들한테 얘기했단다. 전해 들으니 거기서는 내가 상을 엎은 사람이 돼 있었다.', place: 'chat', who: 'child', face: 'giggle', run: 'talk', emote: '땀' },
    { t: '큰아버지가 보일러를 고쳤다고 전화하셨다. {아이}이/가 말한 부품이 맞았단다. 나한테는 안부도 안 묻고 {아이}부터 바꾸라고 하셨다.', place: 'living', who: 'child', face: 'proud', run: 'phone', fx: '의욕+1' },
    { t: '자기가 공고 다니는 게 창피하냐고 나한테 물은 뒤로 {아이}이/가 학교 얘기를 안 한다. 오늘은 내가 먼저 뭘 배웠냐고 묻고, 대답이 짧아서 또 물었다.', place: 'dinner', who: 'me', face: 'quiet', run: 'talk', emote: '...' },
  ],
  'g-work-cert': [
    { t: '{아이}이/가 공책에 그린 전선 그림이 벌써 반 권이다. 세 번째 시험 날짜는 냉장고에 크게 붙여 놨다. 우유를 꺼내다가 나도 남은 날을 센다.', place: 'fridge', who: 'child', face: 'focus', run: 'write' },
    { t: '실습실에 남아 연습하는 {아이}이/가 이제 네 시간이면 판 하나를 다 잇는단다. 손톱 밑은 주방 세제로 씻어도 안 하얘진다.', place: 'kitchen', who: 'child', face: 'proud', run: 'talk' },
    { t: '{아이}이/가 베란다 연습판에 스위치를 달았다. 누르면 우리 집에서 거기가 제일 밝다. 빨래는 여전히 거실에 넌다.', place: 'living', who: 'child', face: 'proud', run: 'write', emote: '반짝', light: 'night' },
  ],
  'g-work-fork': [
    { t: '회사에 붙은 {아이}한테 할머니가 양복을 사 입으라고 돈을 보내셨다. 작업복을 입는 회사라고 말씀드렸는데도 그럼 구두라도 사란다.', place: 'chat', who: 'child', face: 'shy', run: 'phone', emote: '돈' },
    { t: '대학 원서를 쓰기로 한 {아이}이/가 도서관에서 회사에 붙은 반 친구를 만났다. 서로 부럽다고 하다가 떡볶이만 먹고 왔단다.', place: 'library', who: 'friend', face: 'home', run: 'talk' },
  ],
  'g-work-field': [
    { t: '회사에 전화한 뒤로 {아이}이/가 여섯 시에 딱 맞춰 나온다. 회사 얘기는 안 하고 또 전화할 거냐고만 묻는다. 안 하겠다고 약속했다.', place: 'door', who: 'me', face: 'sulky', run: 'walk' },
    { t: '스티커만 붙이던 {아이}이/가 오늘은 기계 옆에 서 봤다고 들어오자마자 말한다. 만진 건 아니고 서 있기만 했단다. 그래도 신이 났다.', place: 'door', who: 'me', face: 'cheer', run: 'talk', fx: '신뢰+1' },
    { t: '일찍 가서 좋겠다던 옆자리 아저씨가 {아이}한테 캔 커피를 줬단다. 낮에 배울 때 제대로 배우라고 했다고 한다. {아이}은/는 그 캔을 씻어 왔다.', place: 'kitchen', who: 'child', face: 'home', run: 'talk' },
  ],
  'g-work-pay': [
    { t: '{아이}이/가 준 70만 원이 생활비 통장에 아직 그대로 있다. {아이}은/는 뭐 샀냐고 자꾸 묻는다. 아까워서 못 쓴다고 했더니 답답해한다.', place: 'bank', who: 'me', face: 'home', run: 'talk', emote: '돈' },
    { t: '적금을 들어 준 {아이}이/가 퇴근길에 붕어빵 세 봉지를 사 왔다. 이건 돌려주지 말고 먹으란다. 세 봉지를 앉은자리에서 다 먹었다.', place: 'living', who: 'me', face: 'proud', run: 'talk', emote: '♥' },
    { t: '첫 월급으로 소고기를 산 {아이}이/가 통장에 남은 돈을 보고 놀랐다. 다음 달에는 삼겹살로 하잔다. 그래도 사기는 사겠단다.', place: 'chat', who: 'me', face: 'startled', run: 'phone', emote: '돈' },
  ],
})
// 그 학교에 다닐 때의 줄은 일반고로 옮긴 집에 보내지 않는다. 옮기기로 한 보기의 줄은 옮긴 집에만 보낸다.
for (const [id, rows] of Object.entries(afterBook)) {
  const kind = /^g-(sci|lang|art|work)-/.exec(id)?.[1],
    moved = { 'g-sci-doctor': 1, 'g-sci-leave': 0, 'g-lang-science': 1, 'g-work-turn': 0 }[id]
  if (!kind) continue
  for (const [i, row] of rows.entries())
    for (const r of [row, row?.slip]) {
      if (!r) continue
      const own = r.if
      r.if = (s) => (i === moved ? !!s.high?.left : highKind(s) === kind) && (!own || own(s))
    }
}
