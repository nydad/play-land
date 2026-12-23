'use strict'
// 선 아래로 내려간 사이와 의욕의 글. 셈은 affairs.js 가 한다.
//   slides     내리막 셋: couple(부부 사이) bond(아이와 나 사이) will(아이 의욕)
//   slideTalk  계절 화면과 냉장고 쪽지에 붙는 말
//   edgeNotes  수치가 위험한 선을 처음 넘은 주에 흐르는 줄 밑에 붙는 내레이션
//
// slides[이름] = {
//   key 수치 · edge 이 아래로 내려가면 시작 · safe 이 위로 올라가면 끝 · drop 한 주에 내려가는 폭 · rise 챙기는 동안 한 주에 오르는 폭의 위아래
//   role · dir 이것을 고르고 있으면 멈춘다                if 이 집에 맞을 때만
//   start more hold over deep   벌어진 일 한 줄씩. 본 줄은 다 돌 때까지 다시 안 나온다
//   low        바닥에 닿은 집의 줄(한 해에 한 번)          apart 따로 사는 동안의 줄(couple 만)
//   startWhy moreWhy holdWhy overWhy deepWhy lowWhy apartWhy   그 밑에 붙는 내레이션. {값}은 지금, {앞값}은 지난번에 말한 수치다
//   heldWhy    벌써 챙기고 있는 집에서 시작했을 때의 내레이션
// }
// 내레이션은 글이거나, 글 여럿의 묶음(차례로 돈다)이거나, (s) => 글 이다.
const slides = {
  couple: {
    key: '부부',
    edge: 45,
    safe: 54,
    drop: 0.6,
    rise: [0.75, 1.2],
    role: ['us'],
    if: (s) => !on(s, 'separate'),
    start: [
      { t: '오늘 {짝}과/와 나눈 말을 세어 봤다. “밥은?” “먹었어.” “{아이}은/는?” “자.” 네 마디였다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
      { t: '{짝}이/가 식탁에 앉았는데 내가 빨래를 개러 일어났다. 갤 빨래는 세 장이었다.', place: 'kitchen', who: 'couple', face: 'quiet', run: 'walk' },
      { t: '저녁을 차려 놓고 {짝}한테 밥 먹으라고 문자를 보냈다. {짝}은/는 안방에 있었다. ‘응’ 하고 답이 왔다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'phone' },
      { t: '{짝}은/는 안방에서, 나는 거실에서 같은 드라마를 봤다. 웃기는 장면에서 안방 웃음소리가 벽 너머로 들렸다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
    ],
    startWhy: '부부 사이가 45 아래로 떨어졌다(지금 {값}). 이제 챙기지 않으면 매달 두세 점씩 더 멀어진다. ‘우리 둘을 챙긴다’를 고르면 멈춘다.',
    more: [
      { t: '{짝}이/가 오늘 회사 회식이라고 했다. 달력에는 회식이 다음 주라고 적혀 있다. 나는 묻지 않았고 {짝}도 말하지 않았다.', place: 'door', who: 'me', face: 'quiet', run: 'rest', light: 'night', if: (s) => !on(s, 'jobless') },
      { t: '{짝}한테 할 말을 {아이}한테 시켰다. “{다른부모}한테 밥 먹으라고 해.” {짝}은/는 바로 옆방에 있었다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk' },
      { t: '차에 둘이 탔는데 내비게이션만 말을 했다. “300미터 앞에서 우회전입니다.” {짝}이/가 “알아” 했다. 둘이 한 말은 그게 다였다.', place: 'carFront', who: 'couple', face: 'quiet', run: 'ride' },
      { t: '{짝}이/가 자기 셔츠만 다렸다. 예전에는 내 것까지 다려 놓고 생색을 냈다. 내 셔츠는 빨래 바구니에 그대로 있었다.', place: 'living', who: 'partner', face: 'quiet', run: 'rest' },
      { t: '{짝}도 나도 서로 말 안 하고 장을 봐 왔다. 냉장고에 두부가 네 모다. 둘 다 그걸 보고도 아무 말을 안 했다.', place: 'kitchen', who: 'couple', face: 'quiet', run: 'walk' },
      { t: '{짝}이/가 머리를 짧게 자르고 왔다. 나는 이틀 뒤에 {아이}이/가 말해 줘서 알았다. {짝}은/는 그 이틀 동안 아무 말도 안 했다.', place: 'dinner', who: 'family', face: 'quiet', run: 'rest' },
      { t: '텔레비전 소리만 난다. 광고가 다 끝날 때까지 {짝}도 나도 채널을 안 돌렸다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
      { t: '부부 동반 모임에 오라는 연락이 왔다. {짝}한테 안 물어보고 둘 다 바쁘다고 답했다. {짝}은/는 그 얘기를 친구한테 듣고 왔다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone' },
      { t: '빨래를 개다가 {짝} 옷이 나오면 따로 빼놓는다. 이제 {짝} 옷은 {짝}이/가 갠다. 그러자고 정한 사람은 없다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'rest' },
      { t: '{아이}이/가 저녁을 먹다가 나한테 한 번, {짝}한테 한 번 똑같은 얘기를 했다. 우리가 서로 안 전해 준다는 걸 아는 거다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk' },
      { t: '비가 오는데 우산이 하나뿐이었다. {짝}이/가 나한테 주고 뛰어갔다. 고맙다고 문자를 쓰다가 지웠다.', place: 'street', who: 'meOnly', face: 'quiet', run: 'phone', light: 'rain' },
      { t: '잘 자라는 말을 안 하고 불을 껐다. {짝}도 안 했다. 둘 다 안 자는 건 숨소리로 알았다.', place: 'living', who: 'couple', face: 'quiet', run: 'sleep', light: 'night' },
    ],
    moreWhys: [
      '부부 사이 {값}. 싸우지 않아도, 서로 챙기지 않으면 매주 더 멀어진다. ‘우리 둘을 챙긴다’를 고르면 멈춘다.',
      '먼저 말을 거는 사람이 없어서 부부 사이가 저절로 멀어지고 있다. 지금 {값}. 54를 넘기면 챙기지 않아도 멀어지지 않는다.',
      '부부 사이 {값}. 이야기에서 {짝}을/를 챙기는 쪽을 골라 사이가 좋아지면 한 달 남짓은 더 멀어지지 않는다.',
    ],
    lowWhy: '부부 사이 {값}. 더 내려갈 데도 별로 없다. 둘이 챙기지 않으면 이대로 굳는다.',
    moreWhy: (s) => (s.부부 <= 15 ? slides.couple.lowWhy : slides.couple.moreWhys[s.count['slide/couplemore'] % 3]),
    deep: [
      { t: '{짝}이/가 거실에서 잔 지 일주일째다. 허리가 아파서 그런다고 한다. 소파가 침대보다 짧다.', place: 'living', who: 'partnerOnly', face: 'quiet', run: 'sleep', light: 'night' },
      { t: '{짝}이/가 여행 가방을 꺼내 베란다에 세워 뒀다. 먼지를 털려고 꺼냈다고 한다. 가방은 사흘이 지나도 거기 있었다.', place: 'living', who: 'partnerOnly', face: 'quiet', run: 'walk' },
      { t: '국이 짜다는 말로 시작해서 둘 다 언성이 높아졌다. {아이}이/가 제 밥그릇을 들고 방으로 들어갔다. 그제야 둘 다 입을 다물었다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '욱' },
    ],
    deepWhy: '부부 사이가 30 아래로 떨어졌다(지금 {값}). 이제 더 빨리 멀어지고 별거로 번질 수 있다. {아이}도 눈치를 보느라 스트레스가 쌓인다.',
    hold: [
      { t: '토요일 아침에 {짝}한테 커피를 한 잔 내려 줬다. “웬일이야.” “남아서.” 사실은 {짝} 주려고 새로 내린 거다.', place: 'kitchen', who: 'couple', face: 'home', run: 'rest' },
      { t: '{짝}한테 먼저 전화해서 언제 오냐고 물었다. “왜, 무슨 일 있어?” 아무 일도 없다고 했더니 더 놀랐다.', place: 'living', who: 'meOnly', face: 'home', run: 'phone' },
      { t: '둘이 쓰레기를 버리러 나갔다. 혼자 들어도 되는 봉투 하나였다. 돌아오다가 {짝}이/가 동네를 한 바퀴만 걷자고 했다.', place: 'street', who: 'couple', face: 'quiet', run: 'walk', light: 'night' },
      { t: '{짝}이/가 좋아하는 가지볶음을 했다. {짝}은/는 맛있다는 말은 안 하고 접시를 다 비웠다. 설거지는 {짝}이/가 했다.', place: 'dinner', who: 'couple', face: 'home', run: 'rest' },
      { t: '자기 전에 {짝}한테 오늘 뭐가 제일 힘들었냐고 물었다. {짝}이/가 “갑자기?” 하더니 불을 끄고도 계속 얘기했다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', light: 'night' },
      { t: '저녁을 먹고 둘이 편의점까지 걸었다. 갈 때는 말이 없었다. 올 때는 {짝}이/가 아이스크림을 반으로 잘라 줬다.', place: 'store', who: 'couple', face: 'home', run: 'walk' },
    ],
    holdWhys: [
      '챙기기 시작해서 부부 사이가 더 멀어지지는 않는다(지금 {값}). 54까지 올라오면 그 뒤로는 저절로 멀어지지 않는다.',
      '부부 사이 {값}. 챙기는 동안에는 조금씩 가까워진다. 54가 되기 전에 손을 놓으면 다시 멀어진다.',
    ],
    holdWhy: (s) => slides.couple.holdWhys[s.count['slide/couplehold'] % 2],
    over: [
      { t: '{짝}이/가 자기 전에 회사 얘기를 했다. 부장님 흉이었다. 둘이 이불 속에서 십 분을 웃었다. 오랜만이다.', place: 'living', who: 'couple', face: 'giggle', run: 'talk', light: 'night', if: (s) => !on(s, 'jobless') },
      { t: '마트에 간 {짝}이/가 전화했다. “집에 두부 있어?” 냉장고를 열어 보고 없다고 했다. 이번 주에는 두부가 한 모다.', place: 'kitchen', who: 'meOnly', face: 'home', run: 'phone' },
      { t: '텔레비전을 보던 {짝}이/가 내 어깨에 기대서 잠들었다. 팔이 저렸는데 드라마가 끝날 때까지 그대로 있었다.', place: 'living', who: 'couple', face: 'sleepy', run: 'doze', light: 'night' },
      { t: '저녁을 먹다가 {짝}과/와 내가 동시에 “김치 더 줄까?” 했다. {아이}이/가 둘을 번갈아 보더니 밥을 한 그릇 더 달라고 했다.', place: 'dinner', who: 'family', face: 'giggle', run: 'talk' },
    ],
    overWhy: '부부 사이가 {값}까지 올라왔다. 이제 가만히 있어도 저절로 멀어지지는 않는다.',
  },
  bond: {
    key: '신뢰',
    edge: 40,
    safe: 49,
    drop: 0.55,
    rise: [0.35, 0.8],
    role: ['near'],
    dir: ['like'],
    start: [
      { t: '{아이}한테 오늘 어땠냐고 물었다. “그냥.” 어제도, 그저께도 “그냥”이었다.', place: 'door', who: 'me', face: 'quiet', run: 'walk' },
      { t: '{아이}이/가 집에 오자마자 방으로 들어갔다. 내가 “왔어?” 하기도 전에 방문이 닫혔다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'walk' },
      { t: '{아이}한테 전화했더니 “왜” 했다. 밥 먹었냐고 물으니 “어” 했다. 그러고 끊었다. 통화 시간은 9초였다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone' },
    ],
    startWhy: '{아이}이랑/랑 나 사이가 40 아래로 떨어졌다(지금 {값}). 이대로 두면 매주 더 멀어진다. ‘아이 옆에 있어 준다’나 ‘좋아하는 걸 밀어준다’를 고르면 멈춘다.',
    more: [
      { t: '{아이}이/가 학교 준비물 얘기를 {짝}한테만 했다. 나는 다음 날 식탁에 놓인 영수증을 보고 알았다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', if: (s) => !on(s, 'separate') && !isVacation(s) },
      { t: '{아이} 방문을 두드렸다. 음악 소리가 줄었다. 문은 안 열리고 “왜” 소리만 나왔다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
      { t: '{아이} 카톡 사진이 바뀌었다. 어디서 찍은 거냐고 문자를 보냈다. 읽었다는 표시만 뜨고 답은 안 왔다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone' },
      { t: '담임 선생님이 전화하셨다. {아이}이/가 요즘 칠판 글씨가 잘 안 보인다고 했단다. 나한테는 그런 말을 한 적이 없다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', if: (s) => year(s) < 10 && !isVacation(s) && !schoolOut(s) },
      { t: '{아이}이/가 웃으면서 통화하다가 내가 들어가니까 목소리를 낮췄다. 나는 빈 컵만 들고 나왔다.', place: 'room', who: 'me', face: 'quiet', run: 'phone' },
      { t: '필요한 거 없냐고 {아이}한테 물었다. “없어.” 작년에는 갖고 싶은 것 세 가지를 적어서 냉장고에 붙여 놓던 애다.', place: 'fridge', who: 'me', face: 'quiet', run: 'talk' },
      { t: '{아이}이/가 좋아하는 떡볶이를 해 놨다. {아이}은/는 “먹고 왔어” 하고 방으로 갔다. 그 떡볶이를 내가 이틀 동안 먹었다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest' },
    ],
    moreWhy: '{아이}이랑/랑 나 사이 {값}. 옆에 있어 주지 않으면 매주 더 멀어지고, 무슨 일이 생겨도 나한테 말하지 않는다.',
    deep: [
      { t: '{아이}이/가 밥을 방으로 들고 들어갔다. 밤에 보니 빈 그릇만 방문 앞에 나와 있었다. 오늘은 얼굴을 한 번도 못 봤다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
      { t: '학원에서 {아이}이/가 사흘째 안 왔다고 전화가 왔다. 어제 저녁에 학원 어땠냐고 물었을 때는 “똑같지” 했다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '!', if: (s) => has(s, 'academy') },
    ],
    deepWhy: '{아이}이랑/랑 나 사이가 28 아래로 떨어졌다(지금 {값}). 이제 학원을 빠지거나 거짓말을 해도 내가 먼저 알기 어렵다.',
    hold: [
      { t: '학원 앞에 차를 대고 기다렸다. {아이}이/가 뒷자리에 탔다. 라디오만 들으며 왔다. 내리면서 {아이}이/가 “내일도 와?” 했다.', place: 'carFront', who: 'me', face: 'quiet', run: 'ride', light: 'night', if: (s) => has(s, 'academy') },
      { t: '{아이} 방 문턱에 앉아 빵을 뜯어 먹었다. 아무것도 안 물었다. 책상에 있던 {아이}이/가 손을 내밀길래 반을 줬다.', place: 'room', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
      { t: '{아이}이/가 하는 게임을 옆에서 봤다. 나는 뭐가 뭔지 하나도 모르겠다. “여기가 제일 어려워.” {아이}이/가 먼저 말했다.', place: 'screen', who: 'me', face: 'focus', run: 'rest' },
      { t: '{아이}이랑/랑 설거지를 했다. 내가 닦고 {아이}이/가 헹궜다. 마지막 컵을 엎어 놓으면서 {아이}이/가 말했다. “내일 비 온대.”', place: 'kitchen', who: 'me', face: 'home', run: 'talk' },
    ],
    holdWhy: '이제 더 멀어지지는 않는다(지금 {값}). {아이}이/가 마음을 여는 데는 멀어질 때보다 오래 걸린다.',
    over: [
      { t: '{아이}이/가 묻지도 않았는데 급식 얘기를 했다. 돈가스가 얇았다고 한다. 나는 국을 두 번 데우면서 다 들었다.', place: 'dinner', who: 'me', face: 'home', run: 'talk', if: (s) => year(s) < 10 && !isVacation(s) && !schoolOut(s) },
      { t: '{아이}이/가 방문을 열어 놓고 있었다. 지나가는데 “{나}, 이거 먹어 봐” 하면서 과자 봉지를 내밀었다. 하나 남아 있었다.', place: 'room', who: 'me', face: 'home', run: 'talk' },
      { t: '“{나}, 나 오늘 망했어.” {아이}이/가 가방도 안 벗고 말했다. 무슨 일인지 다 듣고 나니 찌개가 식어 있었다.', place: 'kitchen', who: 'me', face: 'home', run: 'talk' },
    ],
    overWhy: '{아이}이랑/랑 나 사이가 {값}까지 올라왔다. 이제 저절로 멀어지지는 않는다.',
  },
  will: {
    key: '열정',
    edge: 34,
    safe: 45,
    drop: 0.55,
    rise: [0.35, 1.2],
    dir: ['like', 'easy'],
    if: (s) => !finished(s),
    start: [
      { t: '{아이}이/가 책을 펴 놓고 삼십 분째 같은 쪽이다. “모르는 거야?” “아니. 하기 싫은 거야.”', place: 'desk', who: 'child', face: 'sleepy', run: 'doze' },
      { t: '틀린 문제를 다시 풀어 보라고 했다. {아이}이/가 답지를 보고 그대로 베껴 적었다. “됐지?” 하고 책을 덮었다.', place: 'desk', who: 'me', face: 'sulky', run: 'write' },
      { t: '새 문제집을 사다 줬다. {아이}은/는 이름도 안 쓰고 책꽂이에 꽂았다. 지난달에 산 것도 그 옆에 새것 그대로 있다.', place: 'room', who: 'child', face: 'quiet', run: 'rest' },
    ],
    startWhy: '{아이} 의욕이 34 아래로 떨어졌다(지금 {값}). 이대로 두면 매주 더 내려가고 배워도 덜 남는다. ‘좋아하는 걸 밀어준다’나 ‘쉬엄쉬엄 간다’를 고르면 멈춘다.',
    more: [
      { t: '{아이} 문제집에 낙서가 늘었다. 답 칸마다 물고기가 한 마리씩 있다. 채점은 할 수가 없었다.', place: 'paper', who: 'child', face: 'quiet', run: 'rest' },
      { t: '{아이} 방에서 알람이 세 번 울렸다. {아이}은/는 세 번 다 끄고 도로 누웠다. 네 번째에는 내가 들어가서 깨웠다.', place: 'room', who: 'me', face: 'sleepy', run: 'sleep', light: 'dusk' },
      { t: '“내가 이걸 왜 해야 돼?” {아이}이/가 물었다. 대답을 준비해 둔 줄 알았는데 막상 나오지 않았다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'talk', light: 'night' },
      { t: '공부 계획표를 같이 짜자고 했다. {아이}이/가 “{나} 마음대로 해” 하고 연필을 놓았다. 빈칸은 내가 혼자 채웠다.', place: 'desk', who: 'me', face: 'sulky', run: 'write' },
      { t: '{아이}이/가 인강을 틀어 놓고 천장을 봤다. 화면 속 선생님이 “이해됐죠?” 하고 물었다. {아이}은/는 대답을 안 했다.', place: 'screen', who: 'child', face: 'sleepy', run: 'rest' },
      { t: '모르는 문제에 별표를 치라고 했더니 {아이}이/가 첫 문제부터 끝 문제까지 별표를 쳤다. 푼 것은 하나도 없었다.', place: 'paper', who: 'child', face: 'sulky', run: 'write' },
      { t: '{아이}이/가 책상에 엎드려 있었다. 자는 줄 알았는데 눈을 뜨고 있었다. 필통은 지퍼도 안 열려 있었다.', place: 'desk', who: 'child', face: 'quiet', run: 'rest', light: 'night' },
      { t: '학원 선생님이 {아이}이/가 요즘 질문을 안 한다고 하셨다. 저녁에 {아이}한테 왜냐고 물었다. “뭘 알아야 물어보지.”', place: 'dinner', who: 'me', face: 'quiet', run: 'talk', if: (s) => has(s, 'academy') },
    ],
    moreWhys: [
      '{아이} 의욕 {값}. 책상에 앉아 있어도 하고 싶은 마음은 매주 줄어든다. 좋아하는 것을 하거나 쉬엄쉬엄 가야 멈춘다.',
      '하기 싫은 채로 앉아 있으니 배워도 덜 남는다. {아이} 의욕 {값}.',
    ],
    moreWhy: (s) => slides.will.moreWhys[s.count['slide/willmore'] % 2],
    deep: [
      { t: '{아이}이/가 책가방을 사흘째 같은 자리에 뒀다. 지퍼도 안 열었다. 안에서 바나나 냄새가 났다.', place: 'room', who: 'child', face: 'quiet', run: 'rest' },
      { t: '지난번 시험지를 식탁에 펴 놓고 {아이}을/를 불렀다. {아이}은/는 보지도 않고 “다음에” 했다. 시험지는 사흘째 식탁에 있다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', if: (s) => year(s) > 4 },
    ],
    deepWhy: '{아이} 의욕이 22 아래로 떨어졌다(지금 {값}). 이대로 두면 공부를 아예 손에서 놓을 수 있다.',
    hold: [
      { t: '{아이}한테 요즘 뭐가 제일 재밌냐고 물었다. 자기 전에야 노래 제목 하나를 말했다. 둘이 그 노래를 세 번 들었다.', place: 'room', who: 'me', face: 'home', run: 'rest' },
      { t: '숙제를 반만 하고 자자고 했다. {아이}이/가 두 번을 되물었다. “진짜 반만 해도 돼?” 그날은 {아이} 방 불이 일찍 꺼졌다.', place: 'desk', who: 'me', face: 'home', run: 'talk', light: 'night' },
      { t: '{아이}이/가 자기만 아는 라면을 끓여 주겠다고 했다. 우유하고 치즈하고 깻잎이 들어갔다. 끓이는 내내 {아이}이/가 설명했다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'talk' },
    ],
    holdWhy: '의욕이 더 내려가지는 않는다(지금 {값}). 재미가 돌아와야 공부도 다시 손에 잡힌다.',
    over: [
      { t: '{아이}이/가 시키지도 않았는데 지우개 가루를 치우고 새 공책을 폈다. 첫 줄에 날짜를 썼다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
      { t: '“이거 왜 이렇게 되는지 알았어.” {아이}이/가 종이를 들고 거실로 나왔다. 나는 의자를 하나 빼 주고 처음부터 다 들었다.', place: 'living', who: 'me', face: 'proud', run: 'talk', light: 'night' },
    ],
    overWhy: '{아이} 의욕이 {값}까지 올라왔다. 이제 저절로 내려가지는 않는다.',
  },
}
const slideTalk = {
  couple: ['멀어지는 우리 부부', '부부 사이가 매주 더 멀어지고 있어요. ‘우리 둘을 챙긴다’를 고르면 멈춰요.', '우리 둘을 챙기면 멈춰요', 'me'],
  bond: ['말이 없어진 {아이}', '{아이}이랑/랑 나 사이가 매주 더 멀어지고 있어요. ‘아이 옆에 있어 준다’나 ‘좋아하는 걸 밀어준다’를 고르면 멈춰요.', '옆에 있어 주거나 좋아하는 걸 밀어주면 멈춰요', 'child'],
  will: ['의욕이 떨어진 {아이}', '{아이} 의욕이 매주 더 내려가고 있어요. ‘좋아하는 걸 밀어준다’나 ‘쉬엄쉬엄 간다’를 고르면 멈춰요.', '좋아하는 걸 밀어주거나 쉬엄쉬엄 가면 멈춰요', 'child'],
}
const edgeNotes = [
  ['피로', (s) => s.피로 >= 62 && !finished(s), '{아이} 피곤함이 62를 넘었다. 여기부터는 배워도 덜 남고, 72를 넘으면 쓰러질 수 있다. 쉬는 저녁을 하루 넣으면 내려간다.'],
  ['스트레스', (s) => s.스트레스 >= 64 && !finished(s), '{아이} 스트레스가 64를 넘었다. 여기부터는 학원을 빠지거나 문을 잠그는 날이 생긴다. 쉬는 저녁이나 가족 저녁을 넣으면 내려간다.'],
  ['친구', (s) => s.친구 < 32 && !finished(s), '{아이} 친구 사이가 32 아래로 내려갔다. 학교에 기댈 친구가 없으면 작은 말에도 크게 상처받는다. ‘친구랑 놀기’를 하루 넣으면 올라간다.'],
  ['체력', (s) => s.체력 < 32, '내 체력이 32 아래로 내려갔다. 여기부터는 별일 아닌 말에도 짜증이 먼저 나온다. ‘우리 둘을 챙긴다’를 고르면 가장 빨리 돌아온다.'],
  ['현금', (s) => s.현금 < 0, '통장이 마이너스로 내려갔다. 돈 때문에 싸우는 날이 늘어서 부부 사이도 같이 내려간다.'],
]
