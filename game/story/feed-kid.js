'use strict'
// 아이의 성향이 보이는 작은 하루. 줄 번호가 저장에 남으므로 뒤에만 덧붙인다.
// lean 은 그 성향의 아이에게 조금 더 자주 나오게 하는 몫일 뿐이다. 어떤 줄이든 어떤 아이에게도 올 수 있다.
// own 은 조건이 붙은 줄(+0.35)에 밀려 거의 안 보이는 일이 없게 하는 몫이다. 한 집에서 여섯 줄쯤 나온다(course.js 의 feedLine).
const linesKid = [
  // ── 사람이 좋은 아이
  { act: 'school', lean: 'social', st: [0], place: 'gate', face: 'cheer', run: 'talk', emote: '♪', light: 'day', t: '교문에서 우리 차까지 오는 데 {아이}은/는 15분이 걸렸다. 인사할 애가 스무 명쯤 됐다. 마지막은 교장 선생님이었다.' },
  { act: 'weekend', lean: 'social', st: [0], place: 'playground', face: 'giggle', run: 'walk', emote: '?', light: 'day', t: '놀이터에서 {아이}이/가 처음 본 애들과 세 시간을 놀았다. 집에 오는 길에 걔들 이름을 물었더니 하나도 모른단다.' },
  { act: 'grandma', lean: 'social', st: [0], place: 'living', face: 'cheer', run: 'phone', emote: '♥', t: '할머니가 심심하다고 하신 뒤로 {아이}이/가 저녁마다 전화를 건다. 오늘은 급식 얘기만 20분을 했다. 할머니가 내일은 몇 시에 걸 거냐고 물으신다.' },
  { act: 'friend', lean: 'social', st: [1], place: 'living', who: 'friend', face: 'giggle', run: 'talk', emote: '땀', t: '셋이 온다더니 여덟 명이 왔다. {아이}이/가 오는 길에 만난 애들까지 데려왔단다. 밥솥을 두 번 돌렸다.' },
  { act: 'morning', lean: 'social', st: [1, 2], place: 'elevator', face: 'giggle', run: 'talk', emote: '!', light: 'day', t: '엘리베이터에서 {아이}이/가 윗집 아저씨와 게임 얘기를 하다가 둘 다 1층에서 못 내렸다. 문이 다시 열렸는데 우리 집 층이다.' },
  { act: 'family', lean: 'social', st: [1], place: 'living', who: 'me', face: 'home', run: 'talk', emote: '♥', fx: '신뢰+1', t: '내가 말없이 앉아 있으니 {아이}이/가 옆에 붙어 앉아 반 애들 얘기를 열 개쯤 해 줬다. 일곱 번째에서 웃음이 났다. 그제야 {아이}이/가 씻으러 갔다.' },
  { act: 'family', lean: 'social', st: [2], place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '?', t: '지난 가족 여행 사진에 모르는 할아버지가 세 장이나 같이 찍혀 있다. {아이}이/가 거기서 사귄 분이란다. 지난주에도 안부 문자가 왔다고 한다.' },
  { act: 'friend', lean: 'social', st: [2], place: 'dinner', who: 'me', face: 'home', run: 'talk', emote: '♪', t: '울면서 전화한 {친구} 얘기를 {아이}이/가 한 시간 동안 들어 줬다. 방에서 나오더니 밥을 한 그릇만 더 퍼 달라고 한다. {친구}이/가 지금 온단다.' },

  // ── 혼자 있어야 쉬는 아이
  { act: 'weekend', lean: '-social', st: [0], place: 'playground', face: 'focus', run: 'rest', emote: '♪', light: 'day', t: '놀이터에 애들이 열 명쯤 있었는데 {아이}은/는 모래밭 구석에서 혼자 댐을 만들었다. 집에 오면서 오늘이 제일 재미있었다고 한다.' },
  { act: 'family', lean: '-social', st: [0], place: 'grandma', who: 'partner', face: 'quiet', run: 'rest', emote: '!', t: '친척이 열두 명 모인 날 {아이}이/가 안 보여서 찾아다녔다. 끝 방에서 혼자 책을 읽고 있었다. 그 옆에 {짝}도 숨어 있었다.' },
  { act: 'rest', lean: '-social', st: [0], place: 'shutDoor', who: 'me', face: 'home', run: 'rest', emote: '♥', fx: '신뢰+1', t: '{아이}이/가 방문에 ‘혼자 있는 중’이라고 써 붙였다. 간식만 두고 가려는데 종이를 뒤집어 놓는다. 뒤에는 ‘{나}은/는 들어와도 됨’이라고 쓰여 있다.' },
  { act: 'school', lean: '-social', st: [1, 2], if: (s) => on(s, 'phone'), place: 'chat', face: 'home', run: 'phone', emote: '...', t: '조별 과제 단톡방에 말이 이백 개 올라왔다. {아이}이/가 쓴 말은 ‘응’ 하나다. 그런데 맡은 자료는 {아이}이/가 제일 먼저 올렸다.' },
  { act: 'weekend', lean: '-social', st: [1], place: 'living', face: 'uneasy', run: 'talk', emote: '땀', t: '미용실에서 말을 시킬까 봐 {아이}이/가 눈을 감고 있다가 정말 잠들었단다. 깨 보니 앞머리가 이마 끝까지 짧아져 있었다고 한다.' },
  { act: 'weekend', lean: '-social', st: [1], place: 'busStop', who: 'me', face: 'quiet', run: 'ride', emote: '♪', light: 'dusk', fx: '스트레스-1', t: '{아이}과/와 둘이 버스를 타고 오면서 40분 동안 한마디도 안 했다. 내가 뭘 잘못했나 했는데 내리면서 {아이}이/가 오늘 편하고 좋았다고 한다.' },
  { act: 'morning', lean: '-social', st: [2], place: 'elevator', who: 'partner', face: 'startled', run: 'walk', emote: '!', t: '엘리베이터에 누가 있으면 {아이}은/는 꼭 다음 걸 탄다. 오늘도 고개를 숙이고 그냥 보냈는데 안에 타고 있던 사람은 {짝}이다.' },
  { act: 'friend', lean: '-social', st: [2], place: 'room', who: 'friend', face: 'home', run: 'rest', emote: 'zzz', t: '{친구}이/가 놀러 왔는데 두 시간 동안 말소리가 안 난다. 들어가 보니 하나는 만화책을 보고 하나는 잔다. 갈 때는 둘 다 재미있었다고 한다.' },

  // ── 마음이 여린 아이
  { act: 'weekend', lean: 'sensitive', st: [0], place: 'store', who: 'me', face: 'quiet', run: 'walk', emote: '...', light: 'day', t: '마트에서 {아이}이/가 찌그러진 참치 캔을 골랐다. 아무도 안 데려갈 것 같단다. 집에 그런 캔이 벌써 네 개 있다.' },
  { act: 'family', lean: 'sensitive', st: [0], place: 'living', who: 'partner', face: 'uneasy', run: 'rest', emote: '...', t: '만화 영화에서 아기 곰이 길을 잃자 {아이}이/가 울기 시작했다. 휴지를 갖다 주러 갔더니 옆에서 {짝}이/가 더 울고 있다.' },
  { act: 'sleep', lean: 'sensitive', st: [0], place: 'room', who: 'me', face: 'home', run: 'talk', emote: '♥', fx: '신뢰+1', t: '불을 끄려는데 {아이}이/가 오늘 {나} 목소리가 평소랑 달랐다고 한다. 좀 힘든 날이었다고 하니까 자기 베개를 반 내준다.' },
  { act: 'friend', lean: 'sensitive', st: [1], place: 'shutDoor', who: 'meOnly', run: 'phone', emote: '...', t: '무슨 일 있냐고 물으니 {아이}이/가 “괜찮아” 했다. 그러고는 {친구}한테 전화해서 왜 안 괜찮은지를 한 시간 동안 얘기한다.' },
  { act: 'family', lean: 'sensitive', st: [1, 2], if: (s) => on(s, 'phone'), place: 'chat', who: 'me', face: 'uneasy', run: 'phone', emote: '?', t: '내가 ‘그래.’ 하고 카톡을 보냈더니 {아이}이/가 집에 와서 화났냐고 묻는다. 마침표 때문이란다. 그 뒤로는 답장마다 물결표를 두 개씩 붙인다.' },
  { act: 'family', lean: 'sensitive', st: [1], place: 'dinner', who: 'family', face: 'home', run: 'rest', emote: '땀', t: '{짝}이/가 오늘 찌개가 좀 짜다고 했다. 끓인 내가 서운할까 봐 {아이}이/가 맛있다며 두 그릇을 먹었다. 그러고는 물을 세 잔 마셨다.' },
  { act: 'rest', lean: 'sensitive', st: [2], place: 'door', who: 'partner', face: 'quiet', run: 'talk', emote: '...', t: '다 떨어진 가방을 버리려고 현관에 내놨더니 {아이}이/가 그동안 고마웠다고 가방에 인사를 했다. 그 말을 들은 {짝}이/가 가방을 도로 들여놨다.' },
  { act: 'family', lean: 'sensitive', st: [2], place: 'kitchen', who: 'me', face: 'home', run: 'talk', emote: '♥', fx: '신뢰+1', t: '밤에 들어온 {아이}이/가 나를 보더니 오늘 무슨 일 있었냐고 묻는다. 저녁 내내 같이 있던 {짝}이/가 그제야 내 얼굴을 쳐다본다.' },

  // ── 금방 풀리는 아이
  { act: 'family', lean: '-sensitive', st: [0], place: 'kitchen', who: 'me', face: 'home', run: 'talk', emote: '?', t: '아침에 나랑 다시는 말을 안 한다던 {아이}이/가 오후에 간식이 뭐냐고 묻는다. 말 안 하는 거 아니었냐고 했더니 그건 아침 얘기란다.' },
  { act: 'friend', lean: '-sensitive', st: [0], place: 'desk', who: 'friend', face: 'giggle', run: 'write', emote: '♪', t: '{아이}이/가 그린 자기 얼굴을 보고 {친구}이/가 감자 같다고 했다. {아이}은/는 진짜 그렇다며 옆에 고구마를 그리고 {친구} 이름을 썼다.' },
  { act: 'family', lean: '-sensitive', st: [0], place: 'dinner', who: 'family', face: 'home', run: 'rest', emote: '♪', fx: '부부+1', t: '{짝}과/와 말다툼을 하고 둘 다 입을 다물고 있었다. {아이}이/가 가운데 앉아 하나 남은 만두를 셋으로 잘랐다. 만두소가 다 쏟아져서 셋이 웃었다.' },
  { act: 'rest', lean: '-sensitive', st: [1], place: 'shutDoor', who: 'meOnly', run: 'rest', emote: '?', t: '혼나고 방에 들어간 {아이}이/가 5분 만에 노래를 부른다. 너무 심했나 하고 사과하러 간 나만 방문 앞에 서 있었다.' },
  { act: 'school', lean: '-sensitive', st: [1, 2], place: 'busStop', face: 'giggle', run: 'talk', emote: '!', light: 'day', t: '버스에서 넘어졌는데 다들 쳐다봐서 {아이}이/가 손을 흔들어 줬단다. 듣는 내가 더 창피한데 {아이}은/는 아저씨 한 분이 같이 흔들어 줬다고 좋아한다.' },
  { act: 'family', lean: '-sensitive', st: [1], place: 'living', who: 'me', face: 'home', run: 'talk', emote: '♪', fx: '신뢰+1', t: '어제 말이 심했던 것 같아서 {아이}한테 미안하다고 했다. {아이}은/는 무슨 말이었는지 한참 생각한다. 그러더니 사과는 떡볶이로 받겠단다.' },
  { act: 'sleep', lean: '-sensitive', st: [2], place: 'kitchenNight', who: 'couple', run: 'rest', emote: '...', light: 'night', t: '시험을 망쳤다던 {아이}은/는 밥을 두 그릇 먹고 아홉 시에 잠들었다. 새벽 한 시에 잠이 안 와서 부엌에 나와 앉은 사람은 {짝}과/와 나다.' },
  { act: 'family', lean: '-sensitive', st: [2], place: 'kitchen', who: 'me', face: 'home', run: 'talk', emote: '♪', fx: '신뢰+1', t: '하루 종일 실수만 하고 왔다고 했더니 {아이}이/가 자기도 어제 그랬다며 달걀을 부쳐 줬다. 노른자가 터졌는데 그걸 보고 둘이 웃었다.' },

  // ── 이기고 싶은 아이
  { act: 'rest', lean: 'competitive', st: [0], place: 'living', who: 'partner', face: 'focus', run: 'rest', emote: '욱', t: '{아이}과/와 {짝}이/가 누가 더 오래 양치하나 내기를 했다. 10분이 지나도 둘 다 안 나온다. 가 보니 입에 거품을 물고 서로 노려보고 있다.' },
  { act: 'family', lean: 'competitive', st: [0], place: 'living', who: 'me', face: 'sulky', run: 'rest', emote: '욱', t: '오목에서 진 {아이}이/가 삼세판이라고 했다. 세 판을 지니까 원래 열 판이란다. 졸려서 내가 져 줬더니 일부러 진 거 안다고 다시 하자고 한다.' },
  { act: 'grandma', lean: 'competitive', st: [0], place: 'grandma', who: 'grandma', face: 'cheer', run: 'rest', emote: '♪', t: '윷놀이에서 할머니가 계속 지시자 {아이}이/가 할머니 편으로 옮겨 앉았다. 그러고는 {짝}과/와 나를 세 판 내리 이겼다. 할머니가 제일 크게 웃으셨다.' },
  { act: 'school', lean: 'competitive', st: [1], place: 'outside:1', who: 'meOnly', run: 'walk', emote: '땀', light: 'night', t: '줄넘기 수행 평가에서 두 개 차이로 2등을 한 {아이}이/가 밤에 나가 줄넘기를 하고 있다. 수행 평가는 오늘 끝났다.' },
  { act: 'friend', lean: 'competitive', st: [1], place: 'fridge', who: 'me', face: 'proud', run: 'rest', emote: '♪', t: '{친구}이/가 키가 1센티 더 크다는 걸 안 뒤로 {아이}이/가 우유를 국그릇에 따라 마신다. 오늘 다시 쟀는데 양말을 세 켤레 신고 왔다.' },
  { act: 'weekend', lean: 'competitive', st: [1, 2], place: 'gym', who: 'partner', face: 'cheer', run: 'cheer', emote: '!', t: '배드민턴에서 {아이}이/가 처음으로 {짝}을/를 이겼다. 소리를 지르며 한 바퀴 돌더니 {짝}이/가 주저앉아 있는 걸 보고 얼른 물을 떠다 줬다.' },
  { act: 'family', lean: 'competitive', st: [2], place: 'living', who: 'partner', face: 'focus', run: 'walk', emote: '땀', light: 'night', t: '오늘 걸은 걸음 수가 {짝}보다 이백 걸음 모자란다고 {아이}이/가 밤 열한 시 반에 거실을 돈다. 그 소리를 듣고 {짝}도 일어나서 안방을 돈다.' },
  { act: 'school', lean: 'competitive', st: [2], months: [5], place: 'field', face: 'home', run: 'talk', emote: '♥', t: '체육 대회 이어달리기에서 {아이}이/가 역전해서 이겼단다. 친구들이 보내 준 사진에는 넘어진 옆 반 애를 일으키는 {아이}이/가 찍혀 있다. 그 얘기는 안 했다.' },

  // ── 이기고 지는 데 별 관심이 없는 아이
  { act: 'school', lean: '-competitive', st: [0], place: 'field', face: 'home', run: 'walk', emote: '♪', light: 'day', t: '달리기에서 여섯 명 중에 5등을 했단다. 6등 한 애랑 얘기하면서 뛰느라 늦었다고 한다. {아이}은/는 그 애랑 내일 놀기로 했다며 좋아한다.' },
  { act: 'family', lean: '-competitive', st: [0], place: 'living', who: 'family', face: 'giggle', run: 'rest', emote: '♪', t: '보드게임에서 다 이긴 {아이}이/가 자꾸 말을 뒤로 물린다. 왜 그러냐고 했더니 끝나면 자야 되지 않냐고 한다.' },
  { act: 'school', lean: '-competitive', st: [0], place: 'classroom', face: 'home', run: 'talk', emote: '♪', t: '학교 퀴즈 대회에서 {아이}이/가 옆 팀에 답을 알려 줬단다. 너무 모르는 것 같아서 그랬다고 한다. 이긴 팀이 고맙다고 준 사탕을 받아 왔다.' },
  { act: 'rest', lean: '-competitive', st: [1], if: (s) => on(s, 'phone'), place: 'room', who: 'partner', face: 'home', run: 'phone', emote: '♪', t: '싸우는 게임이라는데 {아이}은/는 며칠째 게임 속 연못에서 낚시만 한다. 옆에서 보던 {짝}이/가 저기 큰 거 있다고 소리를 질렀다.' },
  { act: 'school', lean: '-competitive', st: [1], place: 'field', face: 'home', run: 'rest', emote: '♪', light: 'day', t: '피구 시합에서 {아이}이/가 제일 먼저 공에 맞았단다. 아깝겠다고 했더니 밖이 그늘이라 시원했다고 한다. 다음에도 빨리 나갈 거란다.' },
  { act: 'weekend', lean: '-competitive', st: [1, 2], place: 'street', who: 'me', face: 'home', run: 'walk', emote: '♥', t: '{아이}이/가 뽑기에서 1등 인형을 뽑았는데, 꽝이 나와서 우는 꼬마의 고무장갑이랑 바꿔 왔다. 우리 집 고무장갑에 구멍이 났더라며 나한테 준다.' },
  { act: 'school', lean: '-competitive', st: [2], place: 'classroom', face: 'uneasy', run: 'rest', emote: '땀', t: '반 대표를 뽑는데 아무도 손을 안 들었단다. 창문을 열려고 손을 뻗은 {아이}이/가 뽑혔다. 다들 박수까지 쳤다고 한다.' },
  { act: 'friend', lean: '-competitive', st: [2], place: 'kitchen', who: 'me', face: 'cheer', run: 'talk', emote: '♪', t: '{친구}이/가 이번 시험을 아주 잘 봤다고 {아이}이/가 신나서 말한다. 너는 어땠냐고 물으니 “아 맞다, 나도 봤지” 한다.' },

  // ── 정해 두면 마음이 편한 아이
  { act: 'weekend', lean: 'order', st: [0], place: 'living', who: 'partner', face: 'focus', run: 'talk', emote: '!', t: '{아이}이/가 짠 일요일 계획표에 ‘다 같이 쉬기 10분’이 있다. 딱 10분이 지나자 소파에서 자던 {짝}을/를 흔들어 깨웠다. 다음은 대청소란다.' },
  { act: 'rest', lean: 'order', st: [0], place: 'desk', who: 'me', face: 'sulky', run: 'talk', emote: '욱', t: '{아이} 책상에는 색연필이 키 순서로 줄을 서 있다. 하나를 쓰고 아무 데나 꽂았더니 10분도 안 돼서 “{나}!” 하고 부른다.' },
  { act: 'weekend', lean: 'order', st: [0], place: 'door', who: 'me', face: 'home', run: 'write', emote: '♥', fx: '신뢰+1', t: '할머니 댁에 가는 날 {아이}이/가 챙길 것을 적어 왔다. 맨 밑에 ‘{나} 멀미약’이라고 쓰여 있다. 지난번에 내가 멀미한 걸 기억하고 있었다.' },
  { act: 'morning', lean: 'order', st: [1, 2], if: (s) => on(s, 'phone'), place: 'chat', who: 'partner', face: 'focus', run: 'phone', emote: '!', t: '{아이}이/가 아침 욕실 시간표를 가족 단톡방에 올렸다. {짝}은/는 6시 40분부터 47분까지다. 48분에 나왔다가 한 소리 들었다.' },
  { act: 'morning', lean: 'order', st: [1], place: 'door', who: 'me', face: 'startled', run: 'walk', emote: '땀', light: 'day', t: '준비물을 세 번이나 확인한 {아이}이/가 오늘은 완벽하다며 나갔다. 돌아보니 그 가방이 현관에 그대로 있다.' },
  { act: 'family', lean: 'order', st: [1], place: 'dinner', who: 'family', face: 'home', run: 'rest', emote: '♪', t: '일이 늦어져서 저녁이 한 시간 밀렸다. 일곱 시면 꼭 밥을 먹는 {아이}이/가 안 먹고 기다렸다. 배에서 나는 소리가 텔레비전보다 컸다.' },
  { act: 'weekend', lean: 'order', st: [2], place: 'room', face: 'sleepy', run: 'rest', emote: 'zzz', light: 'day', t: '{아이} 일요일 계획표에 두 시부터 네 시까지는 ‘아무것도 안 하기’라고 쓰여 있다. 두 시 정각에 눕더니 네 시에 알람을 끄고 일어났다.' },
  { act: 'morning', lean: 'order', st: [2], place: 'kitchen', who: 'me', face: 'startled', run: 'talk', emote: '!', light: 'day', t: '{아이}이/가 달력에 내 건강 검진 날을 적어 놨다. 아침에 일찍 일어나 아무것도 먹으면 안 된다고 알려 줬다. 나는 벌써 사과를 반 쪽 먹었다.' },

  // ── 그때그때 하는 아이
  { act: 'rest', lean: '-order', st: [0], place: 'room', who: 'me', face: 'uneasy', run: 'talk', emote: '땀', t: '방을 다 치웠다고 해서 가 보니 바닥이 정말 깨끗하다. {아이}이/가 옷장 앞을 막고 서 있다. 옷장 문이 안 닫힌다.' },
  { act: 'weekend', lean: '-order', st: [0], place: 'door', who: 'me', face: 'cheer', run: 'talk', emote: '!', t: '식초 심부름을 보낸 {아이}이/가 30분 만에 와서 길에서 본 강아지 얘기부터 한다. 식초는 어디 있냐고 했더니 도로 신발을 신는다.' },
  { act: 'weekend', lean: '-order', st: [0], place: 'busStop', who: 'family', face: 'cheer', run: 'ride', emote: '♪', light: 'day', fx: '스트레스-1', t: '도서관에 가다가 {아이}이/가 저 버스를 타 보자고 했다. 종점에서 셋이 핫도그를 먹었다. 반납할 책은 그대로 들고 왔는데 {짝}이/가 다음 주에 또 가자고 한다.' },
  { act: 'rest', lean: '-order', st: [1], place: 'desk', face: 'proud', run: 'write', emote: '반짝', t: '{아이}이/가 색깔 펜으로 주말 계획표를 두 시간 동안 만들었다. 첫 줄이 ‘계획표 만들기’다. 벌써 하나 했다며 누웠다.' },
  { act: 'school', lean: '-order', st: [1], place: 'room', who: 'me', face: 'startled', run: 'talk', emote: '!', t: '한 달 동안 찾던 체육복이 {아이} 이불 밑에서 나왔다. 못 찾아서 새로 산 게 그저께다. 새 체육복은 어디 있냐고 했더니 {아이}이/가 이불을 또 들춰 본다.' },
  { act: 'family', lean: '-order', st: [1], place: 'street', who: 'family', face: 'cheer', run: 'walk', emote: '♪', t: '비가 그치자 {아이}이/가 지금 나가면 무지개가 있을 거라고 했다. 셋이 저녁을 먹다 말고 뛰어나갔다. 무지개는 없었다. 다들 남의 슬리퍼를 신고 있어서 웃었다.' },
  { act: 'family', lean: '-order', st: [2], place: 'living', who: 'me', face: 'home', run: 'talk', emote: '♥', light: 'night', fx: '신뢰+1', t: '내 생일인 걸 깜빡한 {아이}이/가 밤 열 시에 뛰어나갔다. 빵집이 닫혀서 초코빵에 초를 하나 꽂아 왔다. 초가 하나니까 {나}은/는 한 살이란다.' },
  { act: 'rest', lean: '-order', st: [2], place: 'room', who: 'me', face: 'home', run: 'talk', emote: '?', t: '방에 티셔츠가 여섯 장이나 널려 있다. {아이}은/는 한 번 더 입을 것과 빨 것을 나눠 놓은 거란다. 어느 쪽이 어느 쪽이냐고 하니 냄새를 맡아 본다.' },
].map((r) => ({ ...r, own: 0.3 }))
feedLines.push(...linesKid)
