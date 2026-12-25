'use strict'
// 아이가 어떤 아이인지 보이는 작은 하루. 성향 셋(이유, 꼼꼼함, 툭툭 털기)의 양쪽과 좋아하는 것 여섯 가지에 여덟 줄씩이다.
// lean 은 그 아이에게 조금 더 자주 나오게 하는 표시다. 다른 아이에게도 나온다.
// 줄 번호가 저장에 남으므로 뒤에만 덧붙인다.
const linesKid2 = (() => {
  const like = (lean, rows) => rows.map((r) => ({ ...r, lean }))
  return [
    // ── 왜 그런지 알아야 움직이는 아이
    ...like('reason', [
      { act: 'weather', st: [0], place: 'door', who: 'me', face: 'focus', run: 'talk', emote: '?', light: 'rain', t: '우산을 가져가라니까 {아이}이/가 비 올 확률이 몇 퍼센트냐고 묻는다. 40퍼센트라고 했더니 안 올 확률이 더 높다며 두고 갔다. 저녁에 다 젖어서 왔다.' },
      { act: 'sleep', st: [0], place: 'room', who: 'me', face: 'focus', run: 'talk', emote: '?', light: 'night', t: '왜 벌써 자야 하냐고 {아이}이/가 따진다. 자야 키가 큰다고 했더니 “{나}은/는 맨날 자는데 왜 안 커?” 한다. 할 말이 없어서 불부터 껐다.' },
      { act: 'family', st: [0, 1], place: 'living', who: 'me', face: 'home', run: 'talk', emote: '♪', t: '양말을 뒤집어 벗지 말라니까 {아이}이/가 빨면 똑같은데 왜 안 되냐고 한다. 빨래를 한 번 개게 했다. 다음 날부터 뒤집힌 양말이 하나도 없다.' },
      { act: 'school', st: [1], months: [11, 12], place: 'classroom', face: 'focus', run: 'write', emote: '!', t: '교실에서 패딩을 못 입게 하는 게 이상하다고 {아이}이/가 까닭을 적어 냈단다. 담임 선생님이 다음 회의 때 얘기해 보겠다고 하셨다고 한다.' },
      { act: 'money', st: [1, 2], place: 'paper', who: 'me', face: 'proud', run: 'write', emote: '돈', fx: '현금-1', t: '용돈을 올려 달라고 {아이}이/가 까닭을 다섯 가지나 적어 왔다. 네 번째가 ‘떡볶이가 500원 올랐음’이다. 그건 맞는 말이라 올려 줬다.' },
      { act: 'weekend', st: [1], place: 'living', who: 'family', face: 'home', run: 'talk', emote: '♪', t: '{짝}이랑/랑 내가 점심에 뭘 먹을지로 다투니까 {아이}이/가 둘 다 까닭을 하나씩 대 보라고 했다. 들어 보더니 내 말이 맞다고 한다. 냉면을 먹었다.' },
      { act: 'rest', st: [2], place: 'living', who: 'me', face: 'home', run: 'talk', emote: '♥', fx: '체력+1', t: '빨래를 매일 돌리는데 {아이}이/가 통이 반만 차도 물은 비슷하게 든다며 이틀에 한 번만 하자고 한다. 덕분에 나도 저녁에 좀 앉아 있었다.' },
      { act: 'family', st: [2], place: 'room', who: 'me', face: 'home', run: 'talk', emote: '♥', fx: '신뢰+1', t: '아까 화낸 게 마음에 걸려서 {아이} 방에 갔다. 내가 왜 화가 났는지부터 말해 줬다. {아이}이/가 그랬으면 자기도 화났겠다며 밥을 먹으러 나왔다.' },
    ]),
    // ── 기분이 풀려야 움직이는 아이
    ...like('-reason', [
      { act: 'rest', st: [0], place: 'living', who: 'partner', face: 'giggle', run: 'talk', emote: '♪', t: '숙제하라고 했더니 {아이}이/가 볼을 잔뜩 부풀렸다. {짝}이/가 손가락으로 누르니까 뿡 소리가 났다. 열 번쯤 더 하고 나서 책을 폈다.' },
      { act: 'weekend', st: [0], months: [11, 12, 1, 2], place: 'playground', who: 'me', face: 'home', run: 'walk', emote: '♥', t: '길에 떨어진 장갑 한 짝을 {아이}이/가 주인이 찾기 쉽게 나뭇가지에 끼워 놨다. 집에 오는 길에 잘 있나 두 번이나 돌아봤다.' },
      { act: 'morning', st: [0], place: 'door', who: 'child', face: 'cheer', run: 'walk', emote: '♪', light: 'day', t: '파란 양말을 신어야 기분이 난다고 {아이}이/가 서랍을 다 뒤졌다. 나온 건 한 짝이다. 파란 것 하나, 흰 것 하나를 신고 신나서 나갔다.' },
      { act: 'school', st: [1], place: 'classroom', who: 'teacher', face: 'giggle', run: 'write', emote: '♪', t: '새로 오신 사회 선생님이 웃을 때 우리 할머니랑 닮으셨단다. 그 뒤로 {아이}이/가 사회책을 편다. 내가 하라고 할 때는 안 펴던 책이다.' },
      { act: 'family', st: [1], place: 'kitchen', who: 'me', face: 'home', run: 'talk', emote: '♪', t: '방학 계획을 세우자니까 {아이}이/가 오늘은 그럴 기분이 아니란다. 핫케이크를 구워 줬다. 두 장째 먹다가 종이랑 연필을 들고 왔다.' },
      { act: 'weather', st: [1, 2], place: 'kitchen', who: 'me', face: 'home', run: 'talk', emote: '♪', light: 'rain', t: '비가 오니까 부침개를 먹어야 할 기분이라고 {아이}이/가 그런다. 부추를 사 오니 비가 그쳤다. 그래도 먹고 싶다고 해서 부쳐 줬다. 혼자 세 장을 먹었다.' },
      { act: 'me', st: [2], place: 'dinner', who: 'me', face: 'home', run: 'talk', emote: '♥', fx: '짜증-1', t: '회사에서 속상한 일이 있었다고 했다. {아이}이/가 무슨 일인지는 묻지도 않고 “그 사람이 나빴네” 한다. 누군지도 모르면서 내 편부터 든다.' },
      { act: 'weekend', st: [2], place: 'living', who: 'me', face: 'sulky', run: 'rest', emote: '땀', light: 'night', t: '영화가 어떤 내용이었냐고 물었더니 {아이}이/가 잘 모르겠단다. 개가 나올 때마다 울어서 휴지를 반 통이나 썼다. 개는 끝까지 잘 살았다.' },
    ]),
    // ── 하나하나 따져 보는 아이
    ...like('detail', [
      { act: 'weekend', st: [0], place: 'store', who: 'me', face: 'focus', run: 'rest', emote: '...', t: '지우개 하나 고르는 데 {아이}이/가 40분을 썼다. 가게에 있는 걸 다 눌러 봤다. 문구점 사장님이 나한테 의자를 갖다주셨다.' },
      { act: 'family', st: [0], place: 'kitchen', who: 'me', face: 'proud', run: 'talk', emote: '!', t: '김밥을 싸는데 {아이}이/가 방금 그 줄에 단무지가 빠졌다고 한다. 썰어 보니 정말 없다. 옆에서 내내 세고 있었던 거다.' },
      { act: 'vacation', st: [0, 1], place: 'living', who: 'family', face: 'startled', run: 'talk', emote: '땀', t: '놀러 가기 전날 {아이}이/가 챙길 것을 스물여섯 가지나 적었다. 밴드에 여벌 양말까지 다 챙겼다. 도착해서 보니 {아이} 수영복이 없었다.' },
      { act: 'rest', st: [1], place: 'desk', face: 'focus', run: 'phone', emote: '...', t: '이어폰을 하나 산다고 {아이}이/가 후기를 다 읽고 표까지 만들었다. 3일을 비교하더니 맨 처음에 본 걸로 사겠다고 한다.' },
      { act: 'me', st: [1], place: 'living', who: 'me', face: 'home', run: 'talk', emote: '♥', fx: '신뢰+1', t: '앞머리를 1센티쯤 잘랐는데 {아이}이/가 들어오자마자 머리 잘랐냐고 한다. {짝}은/는 저녁을 다 먹도록 몰랐다.' },
      { act: 'grandma', st: [1, 2], place: 'grandma', who: 'grandma', face: 'focus', run: 'talk', emote: '♥', t: '할머니 약 봉지에서 못 보던 알약이 하나 보인다고 {아이}이/가 물었다. 지난주에 병원에서 바꿔 주신 거란다. 할머니가 나한테는 여태 몰랐냐고 하신다.' },
      { act: 'money', st: [2], place: 'store', who: 'me', face: 'proud', run: 'talk', emote: '돈', t: '마트 영수증을 보던 {아이}이/가 두부 값이 두 번 찍혔다고 한다. 도로 가서 2800원을 돌려받았다. 그 돈으로 둘이 어묵을 사 먹으면서 왔다.' },
      { act: 'school', st: [2], place: 'classroom', face: 'shy', run: 'write', emote: '땀', t: '모둠 발표 자료에서 {아이}이/가 글자 크기가 다른 데를 열한 군데나 찾아 고쳤단다. 정작 첫 장에 자기 이름을 틀리게 썼다.' },
    ]),
    // ── 마음에 들면 바로 고르는 아이
    ...like('-detail', [
      { act: 'weekend', st: [0], place: 'snack', who: 'me', face: 'startled', run: 'talk', emote: '!', t: '아이스크림 가게에 들어서자마자 {아이}이/가 “저거!” 했다. 한 입 먹고 나서야 무슨 맛이냐고 묻는다. 민트였다. 나머지는 내가 먹었다.' },
      { act: 'school', st: [0], place: 'room', face: 'giggle', run: 'talk', emote: '♪', t: '내일은 편한 옷을 입고 가는 날이라고 {아이}이/가 잠옷을 꺼내 놨다. 안내문 뒷장에 체육을 한다고 적혀 있었다. 뒷장은 안 봤단다.' },
      { act: 'family', st: [0, 1], place: 'kitchen', who: 'family', face: 'giggle', run: 'talk', emote: '땀', t: '라면 봉지에 물을 얼마나 넣으라고 써 있는데도 {아이}이/가 그냥 붓는다. 지난번에는 싱겁더니 이번에는 짜다. {짝}이/가 주전자를 들고 와서 식탁에서 더 부었다.' },
      { act: 'rest', st: [1], place: 'room', face: 'proud', run: 'cheer', emote: '♪', t: '조립하는 의자가 왔는데 {아이}이/가 설명서도 안 보고 10분 만에 맞췄다. 앉아 보라고 해서 앉았더니 등받이가 앞에 있다.' },
      { act: 'weekend', st: [1], place: 'store', who: 'me', face: 'home', run: 'walk', emote: '♪', fx: '신뢰+1', t: '운동화를 사러 가서 {아이}이/가 첫 가게에서 5분 만에 골랐다. 하루 종일 걸릴 줄 알았는데 시간이 남아서 둘이 국수를 먹고 걸어왔다.' },
      { act: 'partner', st: [1, 2], place: 'living', who: 'partner', face: 'cheer', run: 'talk', emote: '♥', t: '{짝} 생일 선물을 {아이}이/가 보자마자 골랐단다. 샛노란 장화다. {짝}은/는 맑은 날에도 그걸 신고 쓰레기를 버리러 간다.' },
      { act: 'school', st: [2], place: 'dorm', who: 'friend', face: 'sleepy', run: 'talk', emote: '땀', t: '수련회 방을 정하는데 {아이}이/가 맨 위에 있는 방에 그냥 이름을 썼단다. 코 고는 애 셋이 있는 방이었다. 한숨도 못 자고 왔다.' },
      { act: 'morning', st: [2], place: 'living', who: 'me', face: 'home', run: 'talk', emote: '♪', light: 'day', t: '뭘 입고 출근할지 못 정하고 옷 두 벌을 들고 서 있었다. {아이}이/가 지나가면서 “왼쪽” 한다. 그걸 입고 갔더니 잘 어울린다는 말을 두 번 들었다.' },
    ]),
    // ── 넘어져도 금방 일어나는 아이
    ...like('resilient', [
      { act: 'weekend', st: [0], place: 'playground', who: 'me', face: 'cheer', run: 'walk', emote: '!', t: '{아이}이/가 인라인스케이트를 배우면서 여섯 번 넘어졌다. 일곱 번째에 놀이터 끝까지 가더니 “봤어?” 하고 돌아보다가 또 넘어졌다.' },
      { act: 'school', st: [0], place: 'classroom', who: 'friend', face: 'giggle', run: 'talk', emote: '♪', t: '리코더 시험에서 {아이}이/가 삑 소리를 냈는데 반 애들이 다 웃었단다. 창피했냐니까 재미있어하길래 한 번 더 냈다고 한다.' },
      { act: 'family', st: [0, 1], place: 'kitchen', who: 'me', face: 'focus', run: 'talk', emote: '♥', t: '{아이}이/가 부친 달걀말이가 뒤집다가 바닥에 떨어졌다. 말없이 달걀을 세 개 더 꺼낸다. 두 번째 것은 다음 날 내 도시락에 들어 있었다.' },
      { act: 'school', st: [1], place: 'dinner', who: 'me', face: 'giggle', run: 'talk', emote: '♪', t: '쪽지 시험에서 반밖에 못 맞았다고 {아이}이/가 시무룩하게 들어왔다. 저녁이 되니 말이 바뀌었다. “반이나 맞았으니까 치킨 반 마리는 사 줘야지.”' },
      { act: 'weather', st: [1], place: 'door', face: 'cheer', run: 'walk', emote: '♪', light: 'rain', t: '바람에 우산이 뒤집혀서 {아이}이/가 흠뻑 젖어 왔다. 수건을 가지러 간 사이에 어차피 젖었으니 더 놀다 오겠다며 도로 나갔다.' },
      { act: 'rest', st: [1, 2], place: 'living', who: 'partner', face: 'home', run: 'talk', emote: '♥', t: '아끼던 컵 손잡이가 떨어졌는데 {아이}이/가 조금 보고 있더니 연필꽂이로 쓰면 되겠단다. {짝}이/가 손이 안 베이게 사포로 갈아 줬다.' },
      { act: 'morning', st: [2], place: 'kitchen', who: 'me', face: 'home', run: 'talk', emote: '♪', light: 'day', t: '어제는 다 망했다면서 저녁도 안 먹고 자던 {아이}이/가 아침에 밥을 두 그릇째 먹는다. 한 그릇은 어제 못 먹은 거란다.' },
      { act: 'me', st: [2], place: 'dinner', who: 'me', face: 'giggle', run: 'talk', emote: '♥', fx: '짜증-1 신뢰+1', t: '회사에서 실수를 하고 와서 말없이 밥만 먹었다. {아이}이/가 자기 지난번 수학 점수를 다시 말해 준다. 그것보다는 낫지 않냐고 해서 둘이 웃었다.' },
    ]),
    // ── 한번 속상하면 달래 줄 시간이 드는 아이
    ...like('-resilient', [
      { act: 'rest', st: [0], place: 'living', face: 'sulky', run: 'rest', emote: '욱', t: '블록으로 쌓은 성이 무너지자 {아이}이/가 상자에 ‘버림’이라고 써 붙였다. 저녁에 보니 그 밑에 ‘아직’이라고 적혀 있다.' },
      { act: 'sleep', st: [0], place: 'room', who: 'me', face: 'shy', run: 'rest', emote: '♥', light: 'night', fx: '신뢰+1', t: '단원평가에서 하나 틀렸다고 {아이}이/가 이불을 뒤집어썼다. 옆에 누워서 나는 여섯 개 틀린 적도 있다고 했다. 이불 속에서 무슨 과목이었냐고 묻는다.' },
      { act: 'family', st: [0, 1], place: 'living', who: 'partner', face: 'cheer', run: 'talk', emote: '♪', t: '가위바위보에서 내리 세 번 지고 {아이}이/가 이제 안 한단다. {짝}이/가 한 박자 늦게 내서 져 줬다. 바로 열 판을 더 하자고 한다.' },
      { act: 'school', st: [1], place: 'room', who: 'me', face: 'sulky', run: 'talk', emote: '땀', t: '수업 시간에 책을 읽다가 목소리가 뒤집혔다고 {아이}이/가 전학을 가겠단다. 어느 학교로 가고 싶냐고 물었다. 급식은 지금 학교가 낫다며 그냥 다니겠다고 한다.' },
      { act: 'weekend', st: [1], place: 'dinner', who: 'family', face: 'giggle', run: 'talk', emote: '♥', fx: '스트레스-1', t: '머리를 너무 짧게 잘랐다고 {아이}이/가 집에서도 모자를 쓰고 있다. {짝}이/가 등산 모자를 쓰고 밥상에 앉았다. 나도 하나 찾아 썼다.' },
      { act: 'morning', st: [1, 2], place: 'door', who: 'me', face: 'sulky', run: 'talk', emote: '땀', light: 'day', t: '눈앞에서 버스를 놓쳤다고 {아이}이/가 집으로 도로 들어왔다. 오늘은 다 끝났단다. 아침 일곱 시 반이다. 차 키를 들고 나갔다.' },
      { act: 'friend', st: [2], place: 'room', who: 'child', face: 'giggle', run: 'phone', emote: '♪', light: 'night', t: '{친구}한테 보낸 농담에 답이 없다고 {아이}이/가 저녁도 안 먹었다. 밤 열 시에 ‘자다 일어남ㅋㅋㅋ’ 하고 답이 왔다. 바로 밥을 찾는다.' },
      { act: 'rest', st: [2], place: 'snack', who: 'me', face: 'home', run: 'talk', emote: '♥', light: 'night', fx: '신뢰+1', t: '문제 하나가 안 풀린다고 {아이}이/가 책을 다 치워 버렸다. 데리고 나가서 어묵을 먹었다. 국물을 두 컵 마시더니 그 문제만 빼고 하겠단다.' },
    ]),
    // ── 책과 글을 좋아하는 아이
    ...like('love0', [
      { act: 'morning', st: [0], place: 'kitchen', who: 'me', face: 'focus', run: 'rest', emote: '...', light: 'day', t: '밥 먹을 때는 책을 못 보게 했더니 {아이}이/가 우유갑 뒷면을 읽는다. 다 읽고는 식빵 봉지를 이쪽으로 돌려 달라고 한다.' },
      { act: 'sleep', st: [0], place: 'room', who: 'me', face: 'giggle', run: 'talk', emote: '♪', light: 'night', t: '불을 끄고 누워서 {아이}이/가 지어낸 용 이야기를 들려준다. 용이 산을 넘고 바다를 건너더니 우리 집 냉장고를 열었다. 배가 고프단다.' },
      { act: 'weekend', st: [0, 1], place: 'library', who: 'me', face: 'proud', run: 'walk', emote: '♪', t: '도서관 선생님이 {아이} 이름을 아신다. 새 책이 오면 따로 빼 두신단다. 나는 책을 늘 늦게 돌려줘서 아시는 줄 알고 먼저 사과할 뻔했다.' },
      { act: 'school', st: [1], place: 'classroom', who: 'friend', face: 'giggle', run: 'write', emote: '♪', t: '국어 시간에 {아이}이/가 쓴 시는 제목이 ‘급식’이고 딱 두 줄이다. ‘줄이 길다. 그래도 선다.’ 반 애들이 다 외웠다고 한다.' },
      { act: 'friend', st: [1], place: 'classroom', who: 'friend', face: 'proud', run: 'write', emote: '♪', t: '{친구}이/가 부모님께 드릴 반성문을 {아이}한테 봐 달라고 했단다. 잘 고쳐 줬더니 소문이 나서 이번 주에만 빵을 세 개 받아 왔다.' },
      { act: 'family', st: [1, 2], place: 'paper', who: 'meOnly', run: 'rest', emote: '♥', fx: '신뢰+1', t: '{아이}이/가 내 생일 카드에 작년 겨울에 내가 해 준 말을 그대로 적어 놨다. 나는 그런 말을 한 줄도 몰랐다. 카드를 지갑에 넣었다.' },
      { act: 'partner', st: [2], place: 'chat', who: 'family', face: 'giggle', run: 'phone', emote: '♪', t: '{짝}이/가 ‘오늘저녁뭐먹지’ 하고 카톡을 보냈다. {아이}이/가 띄어쓰기를 고쳐서 다시 올렸다. 뭘 먹을지는 아무도 답을 안 했다.' },
      { act: 'grandma', st: [2], place: 'room', who: 'child', face: 'home', run: 'phone', emote: '♥', light: 'night', t: '할머니가 눈이 침침해서 책을 못 보신다고 하자 {아이}이/가 전화로 소설을 읽어 드린다. 하루에 두 쪽이다. 할머니가 저녁 드라마보다 재미있으시단다.' },
    ]),
    // ── 수와 문제를 좋아하는 아이
    ...like('love1', [
      { act: 'family', st: [0], place: 'living', who: 'family', face: 'focus', run: 'talk', emote: '반짝', t: '과자 한 봉지를 똑같이 나누겠다고 {아이}이/가 다 셌다. 서른일곱 개다. 셋이 열두 개씩 먹고 하나가 남았다. 그 하나를 놓고 가위바위보를 했다.' },
      { act: 'ride-me', st: [0], place: 'carBack', who: 'me', face: 'cheer', run: 'ride', emote: '♪', t: '차만 타면 {아이}이/가 앞차 번호판 숫자를 더한다. 합이 20이 되면 좋은 날이란다. 오늘은 19가 나왔다며 다른 차 뒤로 가자고 한다.' },
      { act: 'rest', st: [0, 1], place: 'elevator', who: 'partner', face: 'giggle', run: 'talk', emote: '?', t: '1층에서 우리 집까지 계단이 몇 개인지 {아이}이/가 {짝}한테 문제를 냈다. {짝}이/가 틀려서 셋이 내려가 처음부터 세면서 올라왔다. 다리가 아프다.' },
      { act: 'weekend', st: [1], place: 'living', who: 'family', face: 'giggle', run: 'talk', emote: '!', t: '보드게임을 하면 점수는 {아이}이/가 제일 먼저 더한다. {짝}이/가 슬쩍 2점을 더 불렀다가 말이 끝나기도 전에 걸렸다.' },
      { act: 'school', st: [1], place: 'classroom', who: 'teacher', face: 'proud', run: 'write', emote: '반짝', t: '{아이}이/가 선생님 풀이보다 두 줄 짧은 풀이를 찾았단다. 선생님이 사진을 찍어 가셨다고 한다. 나는 봐도 모르겠지만 짧은 건 알겠다.' },
      { act: 'money', st: [1, 2], place: 'paper', who: 'me', face: 'focus', run: 'write', emote: '♥', fx: '신뢰+1', t: '가계부가 천 원 안 맞는다고 하니까 {아이}이/가 옆에 앉았다. 둘이 영수증을 다 펴 놓고 찾았다. 지난주에 둘이 사 먹은 호떡 값이었다.' },
      { act: 'partner', st: [2], place: 'living', who: 'partner', face: 'startled', run: 'talk', emote: '!', fx: '현금+0.5', t: '복권에 당첨될 확률을 {아이}이/가 계산해서 {짝}한테 보여 줬다. {짝}은/는 그래도 한 장 샀다. 하필 5천 원이 됐다. {아이}이/가 할 말을 잃었다.' },
      { act: 'sleep', st: [2], place: 'room', who: 'me', face: 'home', run: 'talk', emote: '♥', light: 'night', t: '잠이 안 온다고 하니까 {아이}이/가 100에서 7씩 빼 보라고 한다. 58까지 하고 잠들었다. 아침에 어디까지 갔냐고 묻는다.' },
    ]),
    // ── 외국말을 좋아하는 아이
    ...like('love2', [
      { act: 'morning', st: [0], place: 'kitchen', who: 'partner', face: 'cheer', run: 'talk', emote: '♪', light: 'day', t: '{아이}이/가 아침마다 다른 나라 말로 인사한다. 오늘은 “부에노스 디아스”다. {짝}은/는 뭘 달라는 줄 알고 물을 떠다 줬다.' },
      { act: 'weekend', st: [0], place: 'snack', who: 'me', face: 'proud', run: 'talk', emote: '♥', t: '쌀국숫집에서 {아이}이/가 “깜언” 하고 인사했다. 베트남 말로 고맙다는 뜻이란다. 사장님이 어디서 배웠냐며 고기를 더 얹어 주셨다.' },
      { act: 'family', st: [0, 1], place: 'living', who: 'family', face: 'giggle', run: 'talk', emote: '♪', t: '돼지 울음소리가 나라마다 다르다고 {아이}이/가 알려 준다. 영어로는 “오잉크”란다. 셋이 돌아가며 나라별로 울어 봤다.' },
      { act: 'rest', st: [1], place: 'room', face: 'giggle', run: 'cheer', emote: '♪', t: '좋아하는 팝송 가사를 찾아본 {아이}이/가 놀란다. 제일 신나게 따라 부르던 데가 헤어지자는 말이었단다. 그러고도 신나게 부른다.' },
      { act: 'family', st: [1], place: 'living', who: 'me', face: 'giggle', run: 'rest', emote: '땀', t: '요리 방송에서 이탈리아 사람이 소리를 지르는데 {아이}이/가 자막보다 먼저 웃는다. 국수를 왜 부러뜨리냐는 말이란다. 나는 늘 부러뜨려서 삶는다.' },
      { act: 'grandma', st: [1, 2], place: 'grandma', who: 'grandma', face: 'home', run: 'write', emote: '♥', t: '할머니가 간판이 다 영어라 약속한 가게를 못 찾으셨단다. {아이}이/가 가게 이름을 한글로 적은 약도를 그려 드렸다. 할머니가 지갑에 넣고 다니신다.' },
      { act: 'school', st: [2], place: 'classroom', who: 'teacher', face: 'proud', run: 'talk', emote: '♪', t: '영어 선생님이 {아이}한테 발음을 어디서 배웠냐고 물으셨단다. 외국 요리 영상에서 배웠단다. 그래서 제일 잘하는 말이 “양파를 썰어 주세요”다.' },
      { act: 'school', st: [2], place: 'classroom', who: 'mate', face: 'home', run: 'talk', emote: '♥', t: '몽골에서 온 전학생한테 {아이}이/가 몽골 말로 인사를 했단다. 전날 밤에 열 번쯤 연습한 말이다. 그 애가 웃으면서 우리말로 답했다고 한다.' },
    ]),
    // ── 사람 사는 얘기를 좋아하는 아이
    ...like('love3', [
      { act: 'neighbor', st: [0], place: 'store', face: 'cheer', run: 'talk', emote: '♪', t: '세탁소에 옷을 찾으러 간 {아이}이/가 한 시간 만에 왔다. 아저씨가 처음 가게를 연 날 얘기를 다 듣고 왔단다. 옷은 안 가져왔다.' },
      { act: 'family', st: [0], place: 'dinner', who: 'me', face: 'cheer', run: 'talk', emote: '♪', t: '먼 친척 이름을 {아이}이/가 나보다 잘 안다. 누가 누구랑 왜 말을 안 하는지까지 안다. 이번 모임에서도 내가 {아이}한테 몰래 이름을 물어봤다.' },
      { act: 'weekend', st: [0, 1], place: 'outside:1', who: 'me', face: 'proud', run: 'walk', emote: '♪', t: '옛날 궁궐에 가서 {아이}이/가 여기는 왕만 걷던 길이라고 알려 준다. 그러고는 자기가 그 길로 간다. 나랑 {짝}은/는 옆길로 걸었다.' },
      { act: 'grandma', st: [1], place: 'grandma', who: 'grandma', face: 'focus', run: 'talk', emote: '♥', t: '할머니 옛날 사진을 보던 {아이}이/가 뒤에 있는 버스를 가리키며 이건 언제냐고 물었다. 할머니가 그날 누구랑 어디 갔는지 한 시간을 얘기하셨다.' },
      { act: 'rest', st: [1], place: 'living', who: 'me', face: 'focus', run: 'talk', emote: '?', light: 'night', fx: '신뢰+1', t: '뉴스만 나오면 {아이}이/가 저 사람들은 왜 싸우냐고 묻는다. 대답을 못 해서 요즘은 내가 점심시간에 미리 찾아보고 온다.' },
      { act: 'school', st: [1, 2], place: 'cafeteria', who: 'friend', face: 'proud', run: 'talk', emote: '♪', t: '세종대왕도 고기가 없으면 밥을 잘 못 드셨다고 {아이}이/가 급식 건의함에 써냈단다. 다음 주에 불고기가 나왔다. 자기 덕이라고 한다.' },
      { act: 'neighbor', st: [2], place: 'busStop', face: 'cheer', run: 'talk', emote: '!', t: '정류장에서 만난 할아버지하고 얘기하느라 {아이}이/가 버스를 두 대 보냈다. 우리 동네가 옛날에는 다 밭이었다고 저녁 내내 알려 준다.' },
      { act: 'me', st: [2], place: 'desk', who: 'me', face: 'focus', run: 'write', emote: '♥', fx: '신뢰+1', t: '{아이}이/가 내가 태어난 해부터 해마다 무슨 일이 있었는지 뉴스를 찾아 적었다. {아이}이/가 태어난 해에는 다른 뉴스 없이 자기 이름만 크게 써 놨다.' },
    ]),
    // ── 왜 그런지 뜯어보는 아이
    ...like('love4', [
      { act: 'weather', st: [0], place: 'kitchen', who: 'family', face: 'focus', run: 'talk', emote: '땀', light: 'rain', t: '비가 얼마나 오는지 잰다고 {아이}이/가 국그릇 세 개를 밖에 내놨다. 저녁에 국을 푸려는데 그릇이 없다. 셋 다 컵에 떠먹었다.' },
      { act: 'family', st: [0], place: 'dinner', who: 'family', face: 'giggle', run: 'talk', emote: '♪', t: '방귀가 왜 소리가 나는지 {아이}이/가 책에서 찾아 왔다. 밥 다 먹고 듣겠다고 했다. {짝}이/가 못 참고 먼저 소리를 냈다.' },
      { act: 'vacation', st: [0, 1], months: [7, 8], place: 'river', who: 'family', face: 'focus', run: 'walk', emote: '!', t: '계곡에 갔는데 {아이}이/가 물에는 안 들어가고 돌만 뒤집는다. 밑에 사는 벌레를 본단다. 튜브는 {짝}이랑/랑 내가 탔다.' },
      { act: 'morning', st: [1], place: 'kitchen', who: 'me', face: 'focus', run: 'rest', emote: '땀', light: 'day', t: '식빵이 꼭 잼 바른 쪽으로 떨어지는지 {아이}이/가 알아본다고 한다. 네 번 떨어뜨려서 세 번이 그랬다. 나는 바닥을 네 번 닦고 출근했다.' },
      { act: 'weekend', st: [1], place: 'playground', who: 'family', face: 'home', run: 'rest', emote: '♥', light: 'night', fx: '스트레스-1', t: '별똥별이 떨어지는 밤이라고 {아이}이/가 우리를 놀이터로 끌고 나갔다. 셋이 미끄럼틀에 기대서 한 시간을 봤다. {짝}만 하나 봤다고 한다.' },
      { act: 'rest', st: [1, 2], place: 'kitchen', who: 'me', face: 'focus', run: 'talk', emote: '♥', t: '커피를 젓다가 숟가락을 뺐는데 {아이}이/가 그대로 두라고 한다. 거품이 언제까지 도는지 본단다. 둘이 머리를 맞대고 보느라 커피가 다 식었다.' },
      { act: 'school', st: [2], place: 'lab', face: 'giggle', run: 'talk', emote: '땀', t: '{아이} 교복 주머니에서 자석 네 개가 나왔다. 과학실에서 넣고 깜빡했단다. 하루 종일 클립이랑 열쇠가 옆구리에 붙어 다녔다고 한다.' },
      { act: 'weekend', st: [2], place: 'store', who: 'me', face: 'home', run: 'walk', emote: '♥', fx: '체력+1', t: '장바구니를 몸에 딱 붙여서 들면 힘이 덜 든다고 {아이}이/가 까닭까지 설명해 준다. 그러고는 무거운 쪽을 자기가 들고 앞서 간다.' },
    ]),
    // ── 만들고 그리는 걸 좋아하는 아이
    ...like('love5', [
      { act: 'rest', st: [0], place: 'living', who: 'partner', face: 'sulky', run: 'write', emote: '욱', t: '{아이}이/가 그린 호랑이를 보고 {짝}이/가 고양이를 잘 그렸다고 했다. {아이}이/가 그 옆에 ‘호랑이’라고 크게 써서 다시 들고 왔다.' },
      { act: 'weekend', st: [0], place: 'living', face: 'proud', run: 'cheer', emote: '♪', t: '택배 상자를 버리려는데 {아이}이/가 못 버리게 한다. 바퀴를 그려 놔서 이제 차란다. 현관에 차가 네 대나 서 있어서 신발을 못 신는다.' },
      { act: 'family', st: [0, 1], place: 'living', who: 'me', face: 'shy', run: 'talk', emote: '♥', fx: '신뢰+1', t: '{아이}이/가 색종이로 꽃다발을 접어 줬다. 색종이가 모자라서 한 송이는 학원 전단지로 접었단다. 그것까지 꽃병에 꽂아 놨다.' },
      { act: 'morning', st: [1], place: 'door', who: 'me', face: 'focus', run: 'write', emote: '땀', light: 'day', t: '늦었다고 뛰던 {아이}이/가 현관에 앉아서 실내화에 별을 그리고 있다. 한 짝만 그리고 나갔다. 다른 짝은 내일 그린단다.' },
      { act: 'family', st: [1], place: 'dinner', who: 'partner', face: 'cheer', run: 'cheer', emote: '♪', t: '밥을 기다리면서 {아이}이/가 숟가락 두 개로 박자를 친다. {짝}이/가 냄비 뚜껑을 들고 끼어들었다. 아랫집에서 전화가 올 때까지 두 곡을 했다.' },
      { act: 'friend', st: [1, 2], place: 'room', who: 'friend', face: 'giggle', run: 'talk', emote: '♪', t: '{친구} 생일 케이크에 {아이}이/가 크림으로 {친구} 얼굴을 그렸다. 가는 길에 코가 흘러내렸단다. {친구}이/가 자기 코부터 먹었다고 한다.' },
      { act: 'school', st: [2], place: 'desk', who: 'me', face: 'focus', run: 'write', emote: '?', light: 'night', t: '축제 포스터를 맡은 {아이}이/가 글씨를 빨강으로 할지 주황으로 할지 나한테 열 번은 물었다. 아침에 보니 초록으로 해 놨다.' },
      { act: 'rest', st: [2], place: 'dinner', who: 'meOnly', run: 'rest', emote: '♥', fx: '짜증-1', t: '식탁이 흔들려서 {아이}이/가 나무를 깎아 다리 밑에 받쳐 줬다. 청소하다 보니 그 나무에 우리 식구 얼굴이 조그맣게 그려져 있다.' },
    ]),
  ]
})()
feedLines.push(...linesKid2)
