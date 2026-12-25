'use strict'
// 선 아래로 내려간 사이와 의욕의 글. 셈은 affairs.js 가 한다.
//   slides      내리막 셋: couple(부부 사이) bond(아이와 나 사이) will(아이 의욕)
//   slideTalk   계절 화면과 냉장고 쪽지에 붙는 말
//   edgeNotes   수치가 위험한 선을 넘은 주에 흐르는 줄 밑에 붙는 내레이션
//   clingLines  중학생이 된 뒤 일 년 넘게 옆에만 있어 준 집의 줄. clingWhy 는 그 밑의 내레이션
//
// slides[이름] = {
//   key 수치 · edge 이 아래로 내려가면 시작 · safe 이 위로 올라가면 끝 · drop 한 주에 내려가는 폭 · rise 챙기는 동안 한 주에 오르는 폭의 위아래
//   role · dir 이것을 고르고 있으면 멈춘다                if 이 집에 맞을 때만
//   start more hold over deep   벌어진 일 한 줄씩. 집마다 차례를 섞고, 한 판에 한 번만 나온다. 다 썼으면 내레이션만 그 주의 다른 줄에 붙는다
//   low        바닥에 닿은 집의 줄(한 해에 한 번)          apart 따로 사는 동안의 줄(couple 만)
//   startWhy heldWhy moreWhy holdWhy freeWhy overWhy lowWhy   그 밑에 붙는 내레이션. {값}은 지금, {앞값}은 지난번에 말한 수치다
//              첫 번째는 까닭과 할 일을 다 적고, 두 번째는 줄여 적고, 세 번째부터는 brief 의 숫자만 보인다
//   deepWhy apartWhy   드물게 오는 큰 경고라 늘 다 적는다
//   brief      세 번째부터 보이는 짧은 글. free 는 카드가 아니라 얼마 전 이야기 덕에 멈춘 때다
// }
// 내레이션은 글 여럿의 묶음이거나 (s) => 글 이다.
// 휴대폰 그림 밑에 세 줄로 들어가야 한다. 이름과 수를 넣어 85자, 두 문장까지. 앞 문장은 무엇이 어떻게 됐나, 뒤 문장은 무엇을 하면 되나.
// 선까지 올리면 매주 내려가던 것은 끝나지만, 몇 달을 또 안 챙기면 다시 시작된다. ‘이제 괜찮다’고 적지 않는다.

// 기숙 학원에 들어간 아이는 집에 없다. 캠프나 연수를 간 주도 그렇다.
const slideBoards = (s) => year(s) === 10 && s.repeatMode === 3
const slideHome = (s) => !slideBoards(s) && !awayNow(s)
const slideSchool = (s) => year(s) < 10 && !finished(s) && !isVacation(s) && !schoolOut(s)
// 줄마다 붙는 형편: 고등학생인 집, 돈이 빠듯한 집, 아이가 큰일을 겪는 집
const slideHigh = (s) => year(s) >= 7 && slideSchool(s)
const slidePoor = (s) => s.현금 < 200
const slideHurt = (s) => affairOf(s)?.who === 'child'
// 지금 내리막을 멈춘 카드의 이름. 고른 카드가 아니라 얼마 전 이야기 덕에 멈췄으면 빈 글이다.
const slideCard = (s, id) =>
  slides[id].role?.includes(s.role) ? meRoles[s.role].name : slides[id].dir?.includes(s.dir) ? childDirs[s.dir].name : ''
// 부부가 지금 어떻게 사나. 가족 판의 이름표가 읽는다. 보통 집이면 빈 글이다.
// rooms 각방(h-rooms 에서 켜지고 h-bed 에서 풀린다) · posted 파견을 떠난 달(h-post) · separate 따로 사는 동안
const slideRooms = (s) => on(s, 'rooms') && !on(s, 'separate')
const slidePosted = (s) => s.turn - (s.flags.posted ?? -99) < 5 && !(s.seen['h-post-back'] >= s.flags.posted)
const coupleState = (s) => (on(s, 'separate') ? (slidePosted(s) ? '파견 가 있다' : '따로 산다') : on(s, 'rooms') ? '각방을 쓴다' : '')
// 부부가 어디까지 갔나: 0 아직 · 1 크게 싸웠다 · 2 짝이 나갔다 왔다 · 3 두 번 나갔다 왔다
const slideRift = (s) =>
  s.count['h-separate'] ? Math.min(3, 1 + s.count['h-separate']) : s.count['h-fight'] > 1 || s.turn - (s.seen['h-fight'] ?? -99) < 24 ? 1 : 0

const slides = {
  couple: {
    key: '부부',
    edge: 45,
    safe: 54,
    drop: 0.6,
    rise: [0.5, 0.8],
    role: ['us'],
    if: (s) => !on(s, 'separate'),
    start: [
      { t: '“밥 먹었어?” “응.” “{아이}은/는?” “자.” 오늘 {짝}과/와 한 말이 이게 다다. 싸운 것도 아닌데 요즘 계속 이렇다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', light: 'night', emote: '...', if: slideHome },
      { t: '{짝}이/가 식탁에 앉길래 나는 빨래를 갠다고 일어났다. 급한 것도 아니었는데 마주 앉기가 어색했다.', place: 'kitchen', who: 'couple', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{짝}이/가 저녁 내내 무슨 얘기를 했는데 나는 휴대폰을 보면서 대충 대답했다. 자려고 누우니 무슨 얘기였는지 하나도 생각이 안 난다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
      { t: '저녁을 차려 놓고 안방에 있는 {짝}한테 문자로 밥 먹으라고 했다. 부르러 가기도 귀찮고, {짝}도 문자로 답하니 이제 그러려니 한다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...', if: (s) => !slideRooms(s) },
      { t: '{짝}한테 할 얘기가 있었는데 {아이} 얘기만 삼십 분을 하다가 잤다. 요즘은 둘이 앉아도 늘 {아이} 얘기뿐이다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
      { t: '둘이 자주 가던 국숫집이 문을 닫았다. 마지막으로 같이 간 게 언제냐고 물어보니 {짝}도 기억을 못 한다.', place: 'kitchen', who: 'couple', face: 'quiet', run: 'phone', emote: '...' },
      { t: '결혼기념일이 그저께였다. 둘 다 잊고 지나간 걸 오늘 달력을 보고 알았는데, 이제 와서 챙기자니 그것도 어색하다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
      { t: '이번 주는 나도 {짝}도 늦게 들어와서 서로 자는 얼굴만 봤다. 할 말은 냉장고 앞에서 마주쳤을 때 겨우 한다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', emote: '...', if: (s) => !on(s, 'jobless') && s.family.diff > 0 },
      { t: '카드값을 누가 더 썼냐로 말이 길어졌다. 명세서를 꺼내 한 줄씩 따졌다. 제일 큰 돈은 {아이}한테 쓴 거였고, 거기서 둘 다 조용해졌다.', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'talk', emote: '땀', if: slidePoor },
      { t: '학원을 하나 더 보낼지를 두고 {짝}과/와 목소리가 높아졌다. “그럼 당신이 알아서 해.” 하고 {짝}이/가 먼저 자러 들어갔다.', place: 'living', who: 'couple', face: 'uneasy', run: 'talk', light: 'night', emote: '땀', if: (s) => has(s, 'academy') },
    ],
    startWhy: [
      '부부 사이가 45 아래로 떨어져서 이제 매주 더 멀어진다(지금 {값}). ‘우리 둘을 챙긴다’를 골라서 54까지 올리면 그만 멀어진다.',
      '부부 사이가 또 45 아래다(지금 {값}). 매주 더 멀어지니 ‘우리 둘을 챙긴다’로 54까지 올려야 한다.',
    ],
    heldWhy: [
      '부부 사이가 45 아래로 떨어졌다(지금 {값}). 다행히 지금 ‘우리 둘을 챙긴다’를 하고 있으니, 54가 될 때까지 이어 가면 된다.',
      '부부 사이가 또 45 아래다(지금 {값}). ‘우리 둘을 챙긴다’를 하고 있어서 더 멀어지지는 않는다.',
    ],
    more: [
      { t: '{짝}이/가 회식이라 늦는다고 문자를 보냈다. 달력에는 회식이 다음 주라고 적혀 있다. 물어보면 싸울 것 같아서 알았다고만 했다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'phone', light: 'night', emote: '...', if: (s) => !on(s, 'jobless') },
      { t: '{짝}이/가 바로 옆방에 있는데 {아이}한테 내일 몇 시에 나가는지 물어보라고 시켰다. {아이}이/가 직접 물어보라고 짜증을 냈다.', place: 'living', who: 'family', face: 'uneasy', run: 'talk', if: slideHome },
      { t: '{짝}이/가 자기 셔츠만 다렸다. 예전에는 내 것까지 다려 놓고 생색을 냈는데. 해 달라고 하기도 싫어서 그냥 구겨진 걸 입고 나갔다.', place: 'living', who: 'partnerOnly', face: 'quiet', run: 'rest', emote: '...' },
      { t: '서로 안 물어보고 둘 다 두부를 사 왔다. 전 같으면 웃고 말았을 텐데, 전화 한 통을 못 하냐고 둘 다 짜증부터 냈다.', place: 'kitchen', who: 'couple', face: 'quiet', run: 'rest', emote: '...' },
      { t: '잘 자라는 말도 안 하고 불을 껐다. {짝}도 안 자는 걸 알았지만 말을 걸기가 싫었다. 둘 다 새벽까지 뒤척였다.', place: 'living', who: 'couple', face: 'quiet', run: 'sleep', light: 'night', emote: '...', if: (s) => !slideRooms(s) },
      { t: '어제도 마주 앉아 밥을 먹었는데, {짝}이/가 이틀 전에 머리를 잘랐다는 걸 {아이}이/가 말해 줘서 알았다.', place: 'dinner', who: 'family', face: 'quiet', run: 'rest', emote: '...', if: slideHome },
      { t: '부부 동반 모임이 있다는데 {짝}한테 안 물어보고 바쁘다고 답했다. {짝}이/가 친구한테 듣고 와서 왜 말도 안 했냐고 화를 냈다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀' },
      { t: '{아이}이/가 치과 가는 날을 나한테 말하고 {짝}한테 가서 똑같이 또 말한다. “둘이 서로 얘기 안 하니까 두 번 말하는 거야.”', place: 'living', who: 'family', face: 'uneasy', run: 'talk', emote: '...', if: slideHome },
      { t: '토요일 아침에 일어나니 {짝}이/가 없었다. 저녁에 산에 갔다 왔다면서 들어오는데, 나간다는 말이라도 해 주지 싶어서 서운했다.', place: 'door', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{짝}이/가 3일째 기침을 한다. 병원에 가 보라는 말이 안 나와서 약만 사다 식탁에 뒀는데, 다음 날 보니 봉지도 안 뜯었다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
      { t: '우산 챙겼냐고 {짝}한테 문자를 썼다가 지우는 사이에 {짝}이/가 비를 흠뻑 맞고 들어왔다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'phone', light: 'rain', emote: '...', if: (s) => month(s) > 3 && month(s) < 12 },
      { t: '{짝}이/가 저녁을 밖에서 먹고 들어온 지 보름쯤 됐다. 이제는 아예 밥을 2인분만 한다. 집에 와서 먹으라고 하기도 귀찮다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', emote: '...', if: (s) => slideHome(s) && !on(s, 'jobless') },
      { t: '{짝}과/와 나란히 앉아 텔레비전을 봤다. 홈쇼핑이 나오는데 둘 다 보지도 않으면서 할 말이 없으니까 그냥 틀어 놨다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
      { t: '길에서 {짝} 회사 사람을 만났다. “새 팀은 좀 어떻대요?” {짝}이/가 팀을 옮겼다는 걸 나는 그 말로 처음 알았다.', place: 'street', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '!', if: (s) => !on(s, 'jobless') },
      { t: '휴대폰 사진을 정리했다. {아이} 사진은 천 장이 넘는데 {짝}과/와 둘이 찍은 건 몇 장 안 된다. 그것도 3년 전 거다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'phone', light: 'night', emote: '...' },
      { t: '자다가 깼는데 우리 둘 사이에 긴 베개가 놓여 있었다. {짝}이/가 둔 거다. 섭섭해서 잠이 다시 안 왔다.', place: 'living', who: 'couple', face: 'quiet', run: 'sleep', light: 'night', emote: '...', if: (s) => !slideRooms(s) },
      { t: '{짝}이/가 거실에서 자니까 밤에 물 마시러 나가기도 불편하다. 깰까 봐 불도 못 켜고 걷다가 의자에 발을 찧었다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', emote: '땀', if: slideRooms },
      { t: '아침에 {짝}이/가 거실에서 덮고 잔 이불을 개서 소파 뒤에 넣는다. 도와줄까 하다가 그냥 출근 준비를 했다. 각방을 쓴 뒤로 아침 인사도 안 한다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'day', emote: '...', if: slideRooms },
      { t: '{아이} 일로 둘 다 날이 서 있다. {짝}이/가 그걸 왜 이제 말하냐고 해서 나도 목소리가 커졌다. 힘든 건 {아이}인데 우리끼리 싸우고 있다.', place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'talk', light: 'night', emote: '욱', if: slideHurt },
      { t: '{아이}이/가 고3이라 큰소리도 못 내고 안방 문을 닫고 작은 소리로 다퉜다. 다 듣고 있을 것 같아서 더 답답했다.', place: 'living', who: 'couple', face: 'uneasy', run: 'talk', light: 'night', emote: '땀', if: (s) => year(s) === 9 && !finished(s) },
    ],
    moreWhy: [
      '부부 사이가 {앞값}에서 {값}으로/로 내려갔다. 서로 안 챙기면 매주 멀어지고, ‘우리 둘을 챙긴다’를 고르면 멈춘다.',
      '부부 사이가 {앞값}에서 {값}으로/로 또 내려갔다. 이야기에서 부부 사이가 크게 오르는 답을 고르면 한 달 남짓은 안 내려간다.',
    ],
    deep: [
      { t: '허리가 아프다고 거실에서 자기 시작한 {짝}이/가 일주일이 지나도 안 들어온다. 오늘 보니 소파에 베개하고 충전기까지 다 갖다 놨다.', place: 'living', who: 'partnerOnly', face: 'quiet', run: 'sleep', light: 'night', emote: '...', if: (s) => !slideRooms(s) },
      { t: '국이 짜다는 말로 시작해서 둘 다 목소리가 커졌다. {아이}이/가 밥을 들고 방으로 들어가 버렸다. 애 앞에서 또 싸웠다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '욱', if: slideHome },
      { t: '{아이}이/가 이번 달에만 세 번이나 {친구}네서 잔다. “우리 집은 밥 먹을 때 아무도 말 안 하잖아.” {짝}과/와 나는 서로 얼굴만 봤다.', place: 'kitchen', who: 'family', face: 'quiet', run: 'talk', emote: '...', if: slideHome },
      { t: '{짝}이/가 여행 가방을 꺼내 현관에 세워 뒀다. 먼지를 털려고 꺼냈다는데 3일째 그대로다. 볼 때마다 가슴이 철렁한다.', place: 'door', who: 'partnerOnly', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{짝}한테 주말에 어디 가냐고 물었더니 그냥 나갔다 온다고만 한다. 저녁이 다 되도록 전화도 없어서 몇 번이나 현관 쪽을 쳐다봤다.', place: 'door', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...' },
    ],
    deepWhy: (s) =>
      [
        '부부 사이가 30 아래다(지금 {값}). ‘우리 둘을 챙긴다’를 안 고르고 이대로 세 달이면 크게 싸우고, 그 뒤로는 같이 사는 것도 힘들어진다.',
        '크게 싸운 적이 있는데 부부 사이가 또 30 아래다(지금 {값}). ‘우리 둘을 챙긴다’를 안 고르면 이번에는 각방을 쓰거나 따로 살게 될 수 있다.',
        '{짝}이/가 집을 나갔다 온 뒤에도 부부 사이가 30 아래다(지금 {값}). ‘우리 둘을 챙긴다’를 안 고르면 또 나갈 수 있다.',
        '부부 사이가 다시 30 아래다(지금 {값}). {아이}도 눈치를 보느라 스트레스가 쌓이니 ‘우리 둘을 챙긴다’를 골라야 한다.',
      ][slideRift(s)],
    low: [
      { t: '{짝}과/와 말을 안 한 지 며칠 됐다. 오늘 들은 말은 “택배 왔어.” 하나인데, 그것도 서로 다른 데를 보고 했다.', place: 'door', who: 'couple', face: 'quiet', run: 'rest', emote: '...' },
      { t: '저녁을 먹다가 {아이}이/가 둘이 하루에 한 번은 말 좀 하라고 했다. 둘 다 알았다고는 했는데 애한테 그런 말을 듣는 게 창피했다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '...', if: slideHome },
      { t: '{짝} 회사 서류를 봤더니 비상 연락처에 내 번호 말고 {시댁} 번호가 적혀 있었다. 사이가 이 정도까지 왔나 싶어 서운하고 겁도 났다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', if: (s) => !on(s, 'jobless') },
      { t: '{짝}은/는 안방에 있고 {아이}은/는 제 방에 있고 나는 식탁에 앉아 있다. 셋 다 집에 있는데 나 혼자 사는 집 같다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', emote: '...', if: (s) => !slideRooms(s) && slideHome(s) },
      { t: '산책 나가서 가족사진을 부탁했는데 찍어 주는 사람이 우리 둘한테 자꾸 더 붙으라고 했다. 보다 못한 {아이}이/가 가운데로 들어와서 얼른 찍었다.', place: 'river', who: 'family', face: 'uneasy', run: 'rest', light: 'day', emote: '...', if: slideHome },
      { t: '안방에서 {짝}이/가 통화하는 소리가 들렸다. 우리는 그냥 애 때문에 산다고 하는데, 들어가지도 못하고 거실에 서 있었다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', emote: '...', if: (s) => !slideRooms(s) },
      { t: '할머니가 자고 가신다고 해서 거실에 있던 {짝} 이불을 얼른 안방에 넣었다. 각방 쓰는 걸 들킬까 봐 그날만 같은 방에서 잤다.', place: 'living', who: 'couple', face: 'uneasy', run: 'rest', light: 'night', emote: '땀', if: slideRooms },
      { t: '{아이}이/가 감기 든 {짝}한테 거실은 추우니까 방에서 자라고 했다. {짝}이/가 괜찮다고 하면서 나를 봤는데 나는 아무 말도 안 했다.', place: 'living', who: 'family', face: 'uneasy', run: 'talk', light: 'night', emote: '...', if: (s) => slideRooms(s) && slideHome(s) },
      { t: '{시댁}에서 전화가 와서 별일 없냐고 물으셨다. 잘 지낸다고 하고 끊었는데, 옆에 있던 {짝}이/가 다 들었을 걸 생각하니 더 민망했다.', place: 'living', who: 'couple', face: 'uneasy', run: 'phone', emote: '땀' },
      { t: '상을 다 차리고 나서야 {짝}이/가 밖에서 먹고 왔다는 걸 알았다. 차린 게 아까워서 혼자 두 그릇을 먹었더니 속이 더부룩하다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
      { t: '싸우는 것도 기운이 있을 때나 한다. 요즘은 {짝}이/가 뭘 해도 그냥 넘기게 되는데, 다들 그게 더 안 좋은 거라고 해서 걱정이다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
      { t: '친구가 요즘 어떻게 지내냐고 묻는데 {짝} 얘기를 하다가 목이 메었다. 밖에서는 이렇게 말이 잘 나오는데 집에만 오면 입을 닫게 된다.', place: 'street', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...' },
      { t: '통장에 남은 돈을 보고 {짝}한테 한마디 했다가 한 시간을 싸웠다. 어디서 줄일지는 하나도 못 정하고 목만 쉬었다.', place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'talk', light: 'night', emote: '욱', if: (s) => s.현금 < 0 },
      { t: '{아이}이/가 시험 기간에는 제발 싸우지 말라고 했다. 집이 조용하긴 한데 서로 말을 안 해서 조용한 거라 {아이}도 눈치를 본다.', place: 'dinner', who: 'family', face: 'quiet', run: 'rest', emote: '...', if: slideHigh },
    ],
    // 갈림길에서 {짝}을/를 안 붙잡은 집에는 그 말부터 한다.
    lowWhy: (s) =>
      on(s, 'letgo')
        ? Array(4).fill('부부 사이가 바닥인데(지금 {값}) 지난번에 {짝}을/를 붙잡지도 않았다. ‘우리 둘을 챙긴다’를 안 고르면 곧 {짝}이/가 집을 나갈 수 있다.')
        : [
            '부부 사이가 {값}까지 내려와서 이제 더 멀어질 것도 없다. 저절로 돌아오지는 않지만 ‘우리 둘을 챙긴다’를 고르면 여기서도 매주 오른다.',
            '부부 사이가 바닥이다(지금 {값}). ‘우리 둘을 챙긴다’로 한 계절을 보내야 9점쯤 오른다.',
            '둘 다 먼저 말을 안 거니 부부 사이가 {값}에서 안 올라온다. 이번 계절에 ‘우리 둘을 챙긴다’를 고르면 바로 오르기 시작한다.',
            '부부 사이가 이만큼 나쁘면(지금 {값}) {아이} 스트레스도 같이 쌓인다. ‘우리 둘을 챙긴다’가 {아이}한테도 도움이 된다.',
            '부부 사이가 {값}이다. 바닥이 오래가면 {짝}이/가 집을 나갈 수도 있다. 그 전에 ‘우리 둘을 챙긴다’를 골라야 한다.',
          ],
    apart: [
      { t: '저녁에 {짝}이/가 전화해서 {아이}이/가 밥은 먹었는지, 숙제는 했는지 물었다. 끊기 전에 나도 밥은 먹고 다니냐고 물어봤다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'phone', light: 'night', emote: '...', if: slideHome },
      { t: '토요일 아침에 {아이}을/를 {시댁} 앞에 데려다줬다. {짝}한테 내일 여섯 시에 온다고만 하고 왔는데, 얼굴이 안돼 보여서 신경이 쓰인다.', place: 'grandma', who: 'partner', face: 'quiet', run: 'rest', light: 'day', emote: '...', if: slideHome },
      { t: '{시댁}에서 보낸 반찬을 {아이}이/가 들고 왔다. 내가 좋아하는 깻잎이 있는 걸 보니 {짝}이/가 챙긴 것 같다. 밥을 두 그릇 먹었다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', emote: '...', if: slideHome },
      { t: '보일러가 안 꺼져서 {짝}한테 문자로 물었더니 바로 사진을 보내 줬다. 언제 오냐고 쓰려다가 고맙다고만 보냈다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'phone', light: 'night', emote: '...' },
      { t: '일요일 저녁에 {아이}을/를 데리러 갔다. {짝}이/가 손을 흔들길래 나도 흔들었는데 {아이}한테 한 거였다. 민망해서 얼른 출발했다.', place: 'wayHome', who: 'me', face: 'quiet', run: 'rest', light: 'dusk', emote: '...', if: slideHome },
      { t: '{아이} 학원비를 누가 낼지 {짝}과/와 문자로만 3일을 주고받았다. 얼굴 보고 얘기하면 5분이면 끝날 일이다.', place: 'kitchen', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀', if: (s) => has(s, 'academy') },
      { t: '밥을 하다 보니 또 세 명 먹을 만큼 했다. 남은 밥을 싸서 얼리는데 {짝}은/는 뭘 먹고 지내나 싶다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', emote: '...', if: slideHome },
      { t: '{아이}이/가 {짝}한테 갔다가 체육복을 두고 왔다. 가지러 갈까 했는데 {짝}이/가 문 앞에 걸어 놓고 벨만 누르고 갔다.', place: 'door', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', if: slideSchool },
    ],
    apartWhy: (s) =>
      s.role === 'us'
        ? '따로 사는 동안 부부 사이가 {앞값}에서 {값}으로/로 내려갔다. ‘우리 둘을 챙긴다’를 골라 뒀으니 이제부터는 따로 살아도 다시 오른다.'
        : '따로 사는 동안에도 부부 사이가 {앞값}에서 {값}으로/로 내려갔다. ‘우리 둘을 챙긴다’를 고르면 따로 살아도 다시 오른다.',
    hold: [
      { t: '토요일 아침에 {짝}한테 커피를 내려 줬더니 웬일이냐고 한다. 남아서 주는 거라고 했지만 사실 새로 내린 거다.', place: 'kitchen', who: 'couple', face: 'home', run: 'rest', emote: '♪' },
      { t: '“무슨 일 있어?” 저녁에 언제 오냐고 전화했더니 {짝}이/가 놀라서 묻는다. 그동안은 꼭 무슨 일이 있어야 전화를 했다.', place: 'living', who: 'meOnly', face: 'home', run: 'phone' },
      { t: '둘이 쓰레기를 버리러 나갔다가 {짝}이/가 한 바퀴만 걷자고 해서 동네를 걸었다. 별 얘기는 안 했는데 나오길 잘했다.', place: 'shadows', who: 'couple', face: 'home', run: 'walk', light: 'night' },
      { t: '{짝}이/가 좋아하는 가지볶음을 했다. 맛있다는 말은 안 하면서 접시를 다 비우더니 설거지는 자기가 하겠다고 나섰다.', place: 'dinner', who: 'couple', face: 'home', run: 'rest', emote: '♪' },
      { t: '자려고 불을 끄다가 {짝}한테 오늘 뭐가 제일 힘들었냐고 물었다. “갑자기 왜 그래.” 하더니 불 꺼진 거실에서 한참을 얘기했다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', light: 'night', if: (s) => !slideRooms(s) },
      { t: '{짝}이/가 어깨 치료를 받으러 가는 데 따라갔다. 혼자 가도 된다더니 막상 같이 가니까 좋아한다. 오는 길에 둘이 칼국수도 먹었다.', place: 'clinic', who: 'couple', face: 'home', run: 'rest', emote: '♪', if: (s) => !(s.turn - s.seen['w-sick'] < 9) },
      { t: '{짝}한테 저녁에 뭐 먹고 싶냐고 문자를 보냈더니 김치찌개를 먹자고 한다. 마트 앞에서 만나 같이 장을 봐 왔다.', place: 'office', who: 'meOnly', face: 'home', run: 'rest', light: 'day' },
      { t: '{짝} 양말에 구멍이 났길래 새것을 사다 서랍에 넣어 뒀다. 이튿날 그걸 신고 나오면서 고맙다고 한다. 진작 사 줄걸 그랬다.', place: 'living', who: 'couple', face: 'home', run: 'rest', emote: '♪' },
      { t: '{짝}이/가 기운이 없어 보여서 텔레비전을 끄고 무슨 일 있냐고 물었다. 별일 없다더니 열두 시가 다 돼서야 요즘 회사에서 점심을 혼자 먹는다고 했다.', place: 'living', who: 'couple', face: 'home', run: 'talk', light: 'night', if: (s) => !on(s, 'jobless') },
      { t: '{짝}이/가 좋아하는 드라마를 같이 보기로 했다. 벌써 다 봤다면서 자꾸 뒤 얘기를 미리 말하는데, 그래도 둘이 보니까 재미있다.', place: 'living', who: 'couple', face: 'giggle', run: 'rest', light: 'night', emote: '♪' },
      { t: '{아이} 학원이 끝날 때까지 {짝}과/와 차에서 김밥을 먹었다. 라디오에서 연애할 때 듣던 노래가 나오니까 {짝}이/가 소리를 키웠다.', place: 'carBack', who: 'couple', face: 'home', run: 'talk', light: 'night', if: (s) => has(s, 'academy') },
      { t: '돈이 빠듯해서 {짝}과/와 편의점 앞 의자에서 캔맥주에 과자로 7천 원을 쓰고 두 시간을 놀다 들어왔다.', place: 'store', who: 'couple', face: 'giggle', run: 'rest', light: 'night', emote: '♪', if: slidePoor },
      { t: '내가 설거지하는 동안 {짝}이/가 옆에 서서 오늘 있었던 일을 얘기한다. 전 같으면 바로 거실로 갔을 사람이라 좀 놀랐다.', place: 'kitchen', who: 'couple', face: 'home', run: 'talk' },
      { t: '{짝}한테 요즘 왜 말이 없냐고 먼저 물어봤다. 내가 바빠 보여서 그랬다는데, 그 말을 들으니 할 말이 없어서 어깨를 주물러 줬다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', light: 'night' },
      { t: '{아이} 일로 속이 타던 차에 {짝}이/가 잠깐 나가자고 했다. 동네를 두 바퀴 돌면서 얘기하고 나니 혼자 끙끙댈 때보다는 나았다.', place: 'shadows', who: 'couple', face: 'quiet', run: 'walk', light: 'night', if: slideHurt },
      { t: '수능 볼 때까지는 집에서 큰소리 내지 말자고 {짝}과/와 약속했다. 그 얘기를 하다가 옛날 얘기까지 나와서 맥주를 한 캔씩 더 땄다.', place: 'kitchenNight', who: 'couple', face: 'home', run: 'talk', light: 'night', emote: '♪', if: (s) => year(s) >= 9 && !finished(s) },
      { t: '주말에 장 보러 가는데 {짝}이/가 따라나섰다. 카트를 밀면서 쓸데없는 걸 자꾸 담아도 혼자 다닐 때보다는 낫다.', place: 'wayHome', who: 'couple', face: 'home', run: 'walk', light: 'day', emote: '♪' },
      { t: '올해 {짝} 생일에는 미역국을 끓였다. 작년에는 둘 다 바빠서 그냥 넘어갔다. {짝}이/가 먹기 전에 사진부터 찍어서 자기 어머니한테 보냈다.', place: 'dinner', who: 'couple', face: 'home', run: 'rest', emote: '♪', if: (s) => s.seen['c-miyeok'] == null && [9, 10].includes(month(s)) },
    ],
    holdWhy: [
      '‘우리 둘을 챙긴다’를 골라서 부부 사이가 더 멀어지지 않는다(지금 {값}). 54가 되기 전에 그만두면 다시 내려간다.',
      '부부 사이가 다시 오른다(지금 {값}). 카드만으로는 한 계절에 7점쯤이고, 이야기에서도 {짝}을/를 챙기면 더 빨리 오른다.',
    ],
    freeWhy: [
      '얼마 전 {짝}과/와 가까워진 덕에 한 달쯤은 더 멀어지지 않는다(지금 {값}). 그 뒤에도 안 멀어지려면 ‘우리 둘을 챙긴다’를 골라야 한다.',
      '{짝}과/와 사이가 조금 풀려서 한 달쯤은 더 안 멀어진다(지금 {값}). 그 안에 ‘우리 둘을 챙긴다’를 고르면 이어서 오른다.',
      '지난번 일로 {짝}과/와 마음이 조금 풀렸다(지금 {값}). 한 달쯤 지나면 다시 멀어지니 그사이에 둘이 보낼 시간을 만들어 두는 게 좋다.',
      '이번 달에는 부부 사이가 더 안 나빠진다(지금 {값}). 다음 달부터는 또 내려가니 방향을 정할 때 ‘우리 둘을 챙긴다’를 생각해 두자.',
    ],
    over: [
      { t: '{짝}이/가 자다가 이불을 다 가져가서 도로 당겼더니 {짝}까지 딸려 왔다. 자다 말고 둘이 깨서 실컷 웃었다.', place: 'living', who: 'couple', face: 'giggle', run: 'rest', light: 'night', emote: '♥', if: (s) => !slideRooms(s) },
      { t: '마트에 간 {짝}이/가 집에 두부가 있냐고 전화했다. 이것저것 묻다가 저녁 메뉴까지 같이 정했다. 이런 전화를 오랜만에 받아 본다.', place: 'kitchen', who: 'meOnly', face: 'home', run: 'phone', emote: '♪' },
      { t: '텔레비전을 보던 {짝}이/가 내 어깨에 기대서 잠들었다. 팔이 저렸지만 깨우기가 싫어서 드라마 끝날 때까지 그냥 있었다.', place: 'living', who: 'couple', face: 'sleepy', run: 'doze', light: 'night', emote: '♥' },
      { t: '“또 시작이다.” {짝}과/와 내가 서로 흉을 보기 시작하자 {아이}이/가 웃으면서 국그릇을 들고 소파로 도망갔다.', place: 'dinner', who: 'family', face: 'giggle', run: 'talk', emote: '♪', if: slideHome },
      { t: '{짝}이/가 들어오는 길에 뭐 사 갈까 하고 먼저 물어봤다. 만두나 사 오랬더니 세 봉지를 들고 왔다. 며칠은 만두만 먹게 생겼다.', place: 'door', who: 'couple', face: 'home', run: 'rest', emote: '♪' },
      { t: '토요일에 {아이}을/를 학원에 내려 주고 {짝}과/와 분식집에 갔다. 떡볶이 하나를 놓고 신혼 때 얘기를 하다가 데리러 갈 시간을 넘길 뻔했다.', place: 'snack', who: 'couple', face: 'home', run: 'rest', light: 'day', emote: '♪', if: (s) => has(s, 'academy') },
      { t: '{짝}한테 그동안 서운했던 걸 다 말해 버렸다. {짝}도 쌓인 게 많았는지 새벽까지 얘기했다. 아침에 피곤하긴 해도 속은 시원하다.', place: 'living', who: 'couple', face: 'home', run: 'talk', light: 'night' },
      { t: '{시댁}에 다녀오는 길에 {짝}이/가 휴게소에 차를 세웠다. “고생했어.” 하고 호두과자 봉지를 내 무릎에 올려놓는다.', place: 'carBack', who: 'couple', face: 'home', run: 'rest', light: 'dusk', emote: '♪', if: (s) => s.area !== 5 },
      { t: '빨래를 개는데 {짝}이/가 와서 같이 갰다. 양말 짝을 못 맞춰서 결국 내가 다시 했지만, 얘기하면서 하니까 금방 끝났다.', place: 'living', who: 'couple', face: 'home', run: 'rest', emote: '♪' },
    ],
    overWhy: [
      '부부 사이가 {값}까지 올라와서 매주 멀어지던 것이 끝났다. 그래도 서너 달을 또 안 챙기면 다시 멀어질 수 있다.',
      '부부 사이가 {값}까지 돌아왔다. 45 아래로 다시 떨어지지만 않으면 매주 멀어지지는 않는다.',
    ],
    brief: {
      start: '부부 사이가 다시 45 아래로 내려왔다(지금 {값}).',
      held: '부부 사이가 다시 45 아래로 내려왔다(지금 {값}).',
      more: '부부 사이 {앞값} → {값}',
      low: '부부 사이가 지금 {값}이다.',
      hold: '부부 사이 {값}. {남은}점 더 올려서 54가 되면 이제 안 내려간다.',
      free: ['부부 사이가 지금 {값}이다. 얼마 전에 챙긴 덕분에 한 달쯤은 더 안 내려간다.', '부부 사이가 지금 {값}이다. 다음 달까지는 더 안 내려간다.', '지난번에 챙긴 덕분에 부부 사이가 당분간 {값}에서 그대로다.'],
      over: '부부 사이 {값}. 더는 매주 멀어지지 않는다.',
    },
  },
  bond: {
    key: '신뢰',
    edge: 40,
    safe: 49,
    drop: 0.55,
    rise: [0.35, 0.8],
    role: ['near'],
    dir: ['like'],
    if: (s) => !slideBoards(s),
    start: [
      { t: '{아이}이/가 집에 오자마자 방으로 들어가서 문을 닫았다. 왔냐고 말할 틈도 없었다. 요즘 거의 날마다 이런다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
      { t: '오늘 어땠냐고 물으면 {아이}은/는 “똑같지 뭐.” 한다. 월요일부터 금요일까지 날마다 물었는데 날마다 똑같이 대답했다.', place: 'door', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
      { t: '주말에 영화 보러 가자고 했더니 {아이}이/가 누구랑 가냐고 묻는다. 나랑 가자니까 그날은 바쁘다고 한다. 좀 서운했다.', place: 'living', who: 'me', face: 'quiet', run: 'talk', emote: '...' },
      { t: '{아이}한테 전화했더니 “왜” 하고 받는다. 밥 먹었냐고 물으니 “어” 하고는, 다른 말을 꺼내기도 전에 끊었다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '...' },
      { t: '{아이}이/가 잠깐 나갔다 온다면서 신발을 신는다. 누구랑 가는지, 언제 오는지 물어봐도 대답을 안 해서 늦지만 말라고 했다.', place: 'door', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{아이} 사진을 찍으려고 했더니 찍지 말라고 짜증을 낸다. 얼마 전까지만 해도 자기가 먼저 찍어 달라던 애다.', place: 'living', who: 'me', face: 'sulky', run: 'phone', emote: '땀' },
      { t: '{아이}이/가 요즘은 뭘 물어봐도 “몰라” 아니면 “아니”다. 나도 피곤해서 그냥 두다 보니 하루에 몇 마디 안 하는 날이 많다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
      { t: '학원 앞에 차를 대고 기다렸는데 {아이}이/가 다음부터는 버스 타고 오겠다고 한다. 편하게 해 주려던 건데 섭섭했다.', place: 'carBack', who: 'me', face: 'quiet', run: 'ride', light: 'night', emote: '...', if: (s) => has(s, 'academy') },
      { t: '방학이라 하루 종일 한집에 있는데 {아이} 얼굴은 밥 먹을 때나 본다. 나머지 시간에는 방문 닫히는 소리만 듣는다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'day', emote: '...', if: (s) => isVacation(s) && slideHome(s) },
      { t: '밤늦게 온 {아이}한테 배고프냐고 물었더니 됐다고만 하고 씻으러 들어갔다. 하루 종일 기다려서 본 게 그 뒷모습이다.', place: 'door', who: 'me', face: 'quiet', run: 'rest', light: 'night', emote: '...', if: slideHigh },
      { t: '{아이}이/가 저녁을 먹다가 휴대폰만 본다. 밥 먹을 때는 좀 내려놓으라고 했더니 그대로 들고 방에 들어가 버렸다.', place: 'dinner', who: 'me', face: 'sulky', run: 'phone', emote: '땀', if: (s) => year(s) > 3 || on(s, 'phone') },
    ],
    startWhy: [
      '{아이}이랑/랑 나 사이가 40 아래라 매주 더 멀어진다(지금 {값}). ‘아이 옆에 있어 준다’나 ‘좋아하는 걸 밀어준다’로 49까지 올리면 그만 멀어진다.',
      '{아이}이랑/랑 나 사이가 또 40 아래다(지금 {값}). 매주 더 멀어지니 ‘아이 옆에 있어 준다’로 49까지 올려야 한다.',
    ],
    heldWhy: (s) => [
      `{아이}이랑/랑 나 사이가 40 아래로 떨어졌다(지금 {값}). 다행히 지금 ‘${slideCard(s, 'bond')}’를 하고 있으니, 49가 될 때까지 이어 가면 된다.`,
      `{아이}이랑/랑 나 사이가 또 40 아래다(지금 {값}). ‘${slideCard(s, 'bond')}’를 하고 있어서 더 멀어지지는 않는다.`,
    ],
    more: [
      { t: '{아이}이/가 준비물 얘기를 {짝}한테만 해서 나는 다음 날 영수증을 보고 알았다. 나한테 말하면 잔소리부터 한다는데 틀린 말도 아니다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', if: (s) => !on(s, 'separate') && slideSchool(s) },
      { t: '{아이} 방문을 두드렸다. 이따가 나온다고 해서 기다렸는데 자기 전까지 안 나왔다. 뭐라고 하면 더 안 나올 것 같아서 참았다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
      { t: '{아이} 카톡 사진이 바뀌었길래 어디서 찍은 거냐고 물어봤는데 읽고도 답이 없다. 저녁에 다시 묻기도 뭐해서 그냥 넘어갔다.', place: 'office', who: 'meOnly', face: 'uneasy', run: 'phone', light: 'day', emote: '...', if: (s) => year(s) > 3 || on(s, 'phone') },
      { t: '{아이}이/가 좋아하는 떡볶이를 해 놨는데 먹고 왔다면서 방으로 들어갔다. 미리 물어볼걸. 남은 건 내가 이틀 동안 먹었다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{아이}이/가 칠판 글씨가 안 보인다고 했다면서 담임 선생님이 전화하셨다. 나한테는 그런 말을 한 적이 없다. 바로 안과를 예약했다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '!', if: slideSchool },
      { t: '{아이}이/가 웃으면서 통화하다가 내가 들어가니까 목소리를 낮췄다. 방해한 것 같아서 빈 컵만 들고 나왔다.', place: 'room', who: 'me', face: 'quiet', run: 'phone', emote: '...' },
      { t: '{아이}한테 필요한 거 없냐고 물어도 없다고만 한다. 작년까지는 마트만 가도 이것저것 사 달라고 조르던 애라 허전하다.', place: 'fridge', who: 'me', face: 'quiet', run: 'rest', emote: '...', if: (s) => year(s) < 6 },
      { t: '{아이}이/가 할머니랑 한 시간을 통화했다. 들어 보니 학교에서 있었던 일을 다 얘기한다. 나한테는 별일 없다고만 하더니, 좀 서운했다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
      { t: '차에 탄 {아이}이/가 앞자리를 두고 뒤에 앉았다. 이어폰을 끼고 있어서 말도 못 걸고 집에 올 때까지 라디오만 들었다.', place: 'carBack', who: 'me', face: 'quiet', run: 'ride', emote: '...' },
      { t: '학교에서 온 종이에 아이의 요즘 고민을 쓰는 칸이 있었다. 아무리 생각해도 떠오르는 게 없어서 공부라고 써서 냈다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'write', emote: '...', if: slideSchool },
      { t: '감기약을 사 왔더니 {아이}이/가 3일 전부터 아파서 벌써 먹고 있다고 한다. 같은 집에 살면서 3일을 몰랐다.', place: 'room', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{아이}이/가 방에서 거실에 있는 나한테 운동화 사야 한다고 문자를 보냈다. 돈을 보내니까 ‘ㅇㅇ’ 하고 만다. 나와서 말하면 될 텐데.', place: 'living', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...', if: (s) => year(s) > 3 },
      { t: '저녁을 먹으면서 요즘 누구랑 친하냐고 물었더니 {아이}이/가 말해도 모른다고 한다. 생각해 보니 내가 아는 이름은 {친구} 하나다.', place: 'dinner', who: 'me', face: 'quiet', run: 'talk', emote: '...' },
      { t: '밤에 {아이} 방에서 우는 소리가 났다. 들어가 보니 하품한 거라고 하는데 눈이 빨갰다. 캐물으면 더 숨길 것 같아서 그냥 나왔다.', place: 'room', who: 'me', face: 'uneasy', run: 'rest', light: 'night', emote: '...' },
      { t: '담임 선생님이 {아이}이/가 집에서는 어떠냐고 물으셨다. 요즘 나랑은 말을 안 한다고 하기가 창피해서 잘 지낸다고 해 버렸다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀', if: (s) => slideHurt(s) && slideSchool(s) },
      { t: '고3이라 건드리지 말자고 하다 보니 {아이}이랑/랑 마주 앉아 얘기한 게 언제인지 모르겠다. 독서실에 가는 것도 현관문 닫히는 소리를 듣고서야 안다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', if: (s) => year(s) === 9 && !finished(s) },
    ],
    moreWhy: [
      '{아이}이랑/랑 나 사이가 {앞값}에서 {값}으로/로 내려갔다. ‘아이 옆에 있어 준다’나 ‘좋아하는 걸 밀어준다’를 고르면 멈춘다.',
      '{아이}이랑/랑 나 사이가 {앞값}에서 {값}으로/로 또 내려갔다. 이야기에서 {아이}이랑/랑 사이가 크게 오르는 답을 고르면 한 달 남짓은 안 내려간다.',
    ],
    deep: [
      { t: '{아이}이/가 밥을 같이 안 먹겠다고 해서 방 앞에 갖다 뒀다. 밤에 보니 빈 그릇만 나와 있었다. 오늘은 그릇만 보고 하루가 갔다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
      { t: '{아이}이/가 3일째 안 왔다고 학원에서 전화가 왔다. 어제 저녁에 학원 어땠냐고 물었을 때는 재밌었다고 했는데, 기가 막혔다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '!', if: (s) => has(s, 'academy') },
      { t: '빨래를 하려고 보니 {아이} 주머니에 보건실에 누워 있었다는 확인증이 세 장이나 있었다. 다 이번 달이다. 그렇게 아팠으면서 말을 안 해서 속상했다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '!', if: slideSchool },
      { t: '밤 열 시가 넘어도 {아이}이/가 안 들어왔다. 전화를 세 번이나 안 받더니 오고 있다고 문자만 왔다. 들어와서는 어디 있었는지 묻는 나를 그냥 지나쳐 갔다.', place: 'door', who: 'meOnly', face: 'uneasy', run: 'phone', light: 'night', emote: '땀', if: (s) => year(s) > 3 },
      { t: '{아이}한테 무슨 고민 있냐고 물었더니 말해 봤자 {나}은/는 모른다고 한다. 뭐라고 해야 할지 몰라서 알았다고만 하고 나왔다.', place: 'room', who: 'me', face: 'quiet', run: 'talk', emote: '...' },
    ],
    deepWhy:
      '{아이}이랑/랑 나 사이가 28 아래라 더 빨리 멀어진다(지금 {값}). 무슨 일이 생겨도 내가 늦게 알게 되니 ‘아이 옆에 있어 준다’부터 골라야 한다.',
    low: [
      { t: '현관에서 마주쳤는데 {아이}이/가 고개만 까딱하고 지나갔다. 옆집 어른한테 하는 것 같았다. 불러 세우려다가 말았다.', place: 'door', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
      { t: '이번 주에 {아이}한테 들은 말이 비키라는 말밖에 없다. 혼을 내야 하는데 또 싸울까 봐 그냥 비켜 줬다.', place: 'fridge', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{아이}이/가 휴대폰을 두고 나갔다. 전화해 보니 화면에 내 이름은 없고 번호만 떴다. 저장도 안 해 놓은 걸 보고 하루 종일 속이 상했다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...', if: (s) => year(s) > 3 },
      { t: '부모를 인터뷰하는 숙제를 {아이}이/가 나한테 안 묻고 혼자 다 써 놨다. 내 꿈이 뭐냐는 칸에는 ‘모름’이라고 써 있었다.', place: 'desk', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', if: (s) => slideSchool(s) && year(s) < 7 },
      { t: '밥 먹으라고 세 번을 불러도 {아이}이/가 대답을 안 했다. 문을 열었더니 노크하라고 소리부터 질러서, 나 혼자 먹고 상을 치웠다.', place: 'shutDoor', who: 'meOnly', face: 'uneasy', run: 'rest', light: 'night', emote: '...' },
      { t: '{아이} 생일에 뭘 갖고 싶냐고 물었더니 돈으로 달라고 한다. 저녁이라도 같이 먹자고 했는데 벌써 친구들이랑 약속을 잡아 놨다.', place: 'living', who: 'me', face: 'quiet', run: 'talk', emote: '...', if: (s) => year(s) > 3 && month(s) === 10 },
      { t: '{친구} 엄마한테 {아이} 얘기를 들었다. 요즘 잠을 잘 못 잔다는데 나는 처음 듣는 말이라, 알고 있던 척하느라 진땀을 뺐다.', place: 'street', who: 'meOnly', face: 'uneasy', run: 'talk', emote: '땀' },
      { t: '저녁을 먹다가 {아이}이/가 나중에 집에서 제일 먼 대학에 가겠다고 한다. 웃으면서 농담이냐고 물었는데 대답도 안 하고 일어났다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', emote: '...', if: (s) => year(s) >= 6 && !finished(s) },
      { t: '새벽 한 시가 다 돼서 {아이}을/를 놀이터에서 찾았다. 집에 들어오기 싫어서 앉아 있었다는데, 화부터 낸 걸 나중에 후회했다.', place: 'playground', who: 'me', face: 'uneasy', run: 'rest', light: 'night', emote: '...', if: slideHigh },
    ],
    lowWhy: [
      '{아이}이랑/랑 나 사이가 {값}까지 내려와서 더 멀어질 것도 없다. 저절로 돌아오지는 않지만 ‘아이 옆에 있어 준다’를 고르면 여기서도 매주 오른다.',
      '{아이}이랑/랑 나 사이가 바닥이다(지금 {값}). ‘아이 옆에 있어 준다’를 골라야 매주 다시 오른다.',
    ],
    hold: [
      { t: '{아이} 방 문턱에 앉아서 빵을 먹었다. 아무것도 안 묻고 있었더니 {아이}이/가 자기도 달라고 해서 반을 떼어 줬다.', place: 'room', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
      { t: '{아이}이/가 하는 게임을 옆에서 봤다. 나는 봐도 뭐가 뭔지 모르겠는데 {아이}이/가 여기가 제일 어렵다면서 설명을 해 줬다.', place: 'screen', who: 'me', face: 'focus', run: 'rest' },
      { t: '학원 앞에서 기다렸다가 {아이}을/를 태우고 왔다. 오는 동안 별말이 없더니 내리면서 내일도 오냐고 묻는다. 그 말이 좋아서 내일 저녁 약속을 미뤘다.', place: 'carBack', who: 'me', face: 'quiet', run: 'ride', light: 'night', if: (s) => has(s, 'academy') },
      { t: '{아이}이/가 보는 웹툰을 나도 1화부터 봤다. 저녁에 그 얘기를 했더니 {아이}이/가 어디까지 봤냐고 신이 나서 묻는다.', place: 'room', who: 'me', face: 'home', run: 'talk', emote: '!' },
      { t: '{아이}이랑/랑 같이 설거지를 했다. 내가 닦고 {아이}이/가 헹궜다. 내일 비 온다더라 하는 얘기나 했는데 오랜만이라 좋았다.', place: 'kitchen', who: 'me', face: 'home', run: 'talk' },
      { t: '밤에 과자를 접시에 담아 {아이} 방 앞에 뒀다. 아침에 보니 접시가 비어 있고, 저녁에는 그 과자 더 없냐고 물어보러 나왔다.', place: 'shutDoor', who: 'meOnly', face: 'home', run: 'rest', emote: '♪' },
      { t: '{아이}이/가 가고 싶다는 문구점까지 둘이 걸어갔다. 뭘 사는지 안 묻고 기다렸더니 나오면서 나한테 사탕을 하나 줬다.', place: 'street', who: 'me', face: 'home', run: 'walk', light: 'day' },
      { t: '{아이}이/가 말을 걸면 하던 일을 멈추기로 했다. 오늘은 저녁을 하다 말고 게임 얘기를 끝까지 들었다. 저녁은 좀 늦었다.', place: 'kitchen', who: 'me', face: 'home', run: 'talk' },
      { t: '잔소리를 하려다가 참았더니 {아이}이/가 왜 아무 말도 안 하냐고 묻는다. 참기가 쉽지는 않은데 그날 저녁은 싸우는 일 없이 지나갔다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', light: 'dusk' },
      { t: '{아이}이/가 먹고 싶다는 마라탕을 같이 먹으러 갔다. 나는 매워서 혼났는데 {아이}은/는 내 얼굴을 보고 신나게 웃었다.', place: 'snack', who: 'me', face: 'giggle', run: 'rest', emote: '♪' },
      { t: '퇴근하고 오면 {아이} 방에 먼저 들러서 옆에 좀 앉아 있다 나온다. 귀찮아하더니 요즘은 말없이 의자를 내준다.', place: 'room', who: 'me', face: 'home', run: 'rest', light: 'night' },
      { t: '{아이}이/가 보낸 웃긴 영상을 보고 나도 하나 찾아서 보냈다. 재미없다고 답이 왔는데, 답이 온 것만 해도 어디냐.', place: 'office', who: 'meOnly', face: 'home', run: 'phone', light: 'day', emote: '♪', if: (s) => year(s) > 3 || on(s, 'phone') },
      { t: '일요일 아침에 {아이}이랑/랑 배드민턴을 쳤다. 숨이 차서 내가 먼저 주저앉았는데, 땀을 흘리고 나니 둘 다 말이 많아졌다.', place: 'playground', who: 'me', face: 'cheer', run: 'rest', light: 'day', emote: '♪' },
      { t: '성적 얘기는 당분간 안 꺼내기로 했다. 할 말이 없어서 저녁 내내 어색했지만 {아이}이/가 밥을 끝까지 먹고 일어났다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', light: 'night' },
      { t: '{아이}이/가 늦게 들어온 날 화부터 내지 않고 밥을 데워 줬다. 먹으면서 왜 늦었는지 자기가 먼저 얘기했다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'talk', light: 'night', if: (s) => year(s) > 3 },
      { t: '해 줄 말을 못 찾아서 {아이} 옆에 그냥 앉아 등만 쓸어 줬다. {아이}이/가 조금 있다가 기대 오는데 나도 눈물이 날 뻔했다.', place: 'room', who: 'me', face: 'quiet', run: 'rest', light: 'night', if: slideHurt },
      { t: '돈 드는 건 못 해 줘서 {아이}이랑/랑 집에서 전을 부쳐 먹었다. 뒤집다가 찢어진 걸 서로 먹으라고 미루면서 오랜만에 웃었다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'rest', emote: '♪', if: slidePoor },
      { t: '독서실 끝나는 시간에 맞춰 {아이}을/를 데리러 갔다. 타자마자 잠들어서 집 앞에 와서도 조금 더 자게 뒀다.', place: 'carBack', who: 'me', face: 'sleepy', run: 'ride', light: 'night', if: (s) => year(s) >= 7 && !finished(s) },
      { t: '{아이}이/가 어릴 때 놀던 놀이터 앞을 같이 지나왔다. 여기서 넘어진 거 기억나냐고 했더니 {아이}이/가 그때 얘기를 줄줄이 한다.', place: 'playground', who: 'me', face: 'home', run: 'walk', light: 'dusk', emote: '♪', if: (s) => year(s) > 3 },
      { t: '{아이}이/가 옷을 사는 데 따라갔다. 둘 중에 뭐가 낫냐고 나한테 물어보길래 하나를 골라 줬더니 다른 걸 샀다. 그래도 물어봐 줘서 좋았다.', place: 'street', who: 'me', face: 'home', run: 'walk', light: 'day', if: (s) => year(s) > 3 },
    ],
    holdWhy: (s) => [
      `‘${slideCard(s, 'bond')}’를 골라서 {아이}이/가 더 멀어지지 않는다(지금 {값}). 49가 되기 전에 그만두면 다시 멀어진다.`,
      `{아이}이랑/랑 나 사이가 {값}에서 멈췄다. 가까워지는 데도 멀어질 때만큼 걸리니 ‘${slideCard(s, 'bond')}’를 49까지 이어 가야 한다.`,
    ],
    freeWhy: [
      '얼마 전 {아이}이랑/랑 가까워진 덕에 한 달쯤은 더 멀어지지 않는다(지금 {값}). 그 뒤에도 안 멀어지려면 ‘아이 옆에 있어 준다’를 골라야 한다.',
      '{아이}이/가 마음을 조금 풀어서 한 달쯤은 사이가 더 안 멀어진다(지금 {값}). 그 안에 ‘아이 옆에 있어 준다’를 고르면 이어서 오른다.',
    ],
    over: [
      { t: '{아이}이/가 묻지도 않았는데 급식 얘기를 했다. 돈가스가 얇았다고 투덜대는데, 별 얘기 아니어도 먼저 말해 주니까 반가웠다.', place: 'dinner', who: 'me', face: 'home', run: 'talk', emote: '♪', if: slideSchool },
      { t: '{아이}이/가 방문을 열어 놓고 있다가 내가 지나가니까 먹어 보라면서 과자를 줬다. 마지막 하나 남은 걸 준 거였다.', place: 'room', who: 'me', face: 'home', run: 'rest', emote: '♪' },
      { t: '{아이}이/가 들어오자마자 오늘 망했다면서 얘기를 시작한다. 다 듣느라 저녁이 늦었지만 나한테 말해 줘서 다행이다.', place: 'kitchen', who: 'me', face: 'home', run: 'talk' },
      { t: '{아이}이/가 내 옆에 와서 누웠다. 뭐 하러 왔냐고 했더니 그냥이란다. 둘이 한 시간을 누워서 휴대폰만 봤다.', place: 'living', who: 'me', face: 'home', run: 'rest', emote: '♪' },
      { t: '자려는데 {아이}이/가 내일 여섯 시에 깨워 달라고 한다. 얼마 전까지는 깨우지 말라고 하던 애라 나도 알람을 맞추고 잤다.', place: 'living', who: 'me', face: 'sleepy', run: 'talk', light: 'night' },
      { t: '회사에 있는데 {아이}이/가 고래처럼 생긴 구름 사진을 보냈다. 창가에 가서 하늘을 찍어 보냈더니 ‘그건 그냥 구름’이라고 답이 왔다.', place: 'office', who: 'meOnly', face: 'home', run: 'rest', light: 'day', emote: '♪', if: (s) => year(s) > 3 || on(s, 'phone') },
      { t: '{아이}이/가 친구랑 싸운 얘기를 자기가 먼저 꺼냈다. 편을 들어 줬더니 그건 또 아니라고 한다. 그래도 얼마 만에 듣는 얘기인지.', place: 'kitchen', who: 'me', face: 'home', run: 'talk' },
      { t: '저녁에 산책 나가는데 {아이}이/가 따라 나왔다. 아이스크림 때문인 것 같긴 한데 걸으면서 이런저런 얘기를 많이 했다.', place: 'shadows', who: 'me', face: 'home', run: 'walk', light: 'night', emote: '♪' },
      { t: '시험을 못 봤다고 {아이}이/가 전화로 먼저 말했다. 성적표를 보고서야 알게 될 줄 알았는데, 혼낼 마음이 다 없어졌다.', place: 'office', who: 'meOnly', face: 'quiet', run: 'phone', light: 'day', if: (s) => slideSchool(s) && year(s) > 3 },
      { t: '{아이} 방문이 요즘은 반쯤 열려 있다. 지나가다 들여다봐도 뭐라고 안 하고, 어떤 날은 들어와서 앉으라고 한다.', place: 'room', who: 'me', face: 'home', run: 'rest', light: 'night' },
      { t: '{아이}이/가 신발 사러 같이 가자고 해서 두 시간을 따라다녔다. 신발값은 내 카드로 내고, 음료수는 {아이}이/가 샀다.', place: 'street', who: 'me', face: 'home', run: 'walk', light: 'day', emote: '♪', if: (s) => year(s) > 3 },
    ],
    overWhy: [
      '{아이}이랑/랑 나 사이가 {값}까지 올라와서 매주 멀어지던 것이 끝났다. 그래도 서너 달을 또 못 챙기면 다시 멀어질 수 있다.',
      '{아이}이랑/랑 나 사이가 {값}까지 돌아왔다. 40 아래로 다시 떨어지지만 않으면 매주 멀어지지는 않는다.',
    ],
    brief: {
      start: '{아이}이랑/랑 나 사이가 다시 40 아래로 내려왔다(지금 {값}).',
      held: '{아이}이랑/랑 나 사이가 다시 40 아래로 내려왔다(지금 {값}).',
      more: '{아이}이랑/랑 나 사이 {앞값} → {값}',
      low: '{아이}이랑/랑 나 사이가 지금 {값}이다.',
      hold: '{아이}이랑/랑 나 사이 {값}. {남은}점 더 올려서 49가 되면 이제 안 내려간다.',
      free: ['{아이}이랑/랑 나 사이가 지금 {값}이다. 얼마 전에 챙긴 덕분에 한 달쯤은 더 안 내려간다.', '{아이}이랑/랑 나 사이가 지금 {값}이다. 다음 달까지는 더 안 내려간다.', '지난번에 챙긴 덕분에 {아이}이랑/랑 나 사이가 당분간 {값}에서 그대로다.'],
      over: '{아이}이랑/랑 나 사이 {값}. 더는 매주 멀어지지 않는다.',
    },
  },
  will: {
    key: '열정',
    edge: 34,
    safe: 45,
    drop: 0.55,
    rise: [0.35, 1.2],
    dir: ['like', 'easy'],
    if: (s) => !finished(s) && !slideBoards(s),
    start: [
      { t: '{아이}이/가 책을 펴 놓고 삼십 분째 같은 쪽이다. 모르는 거냐고 물었더니 하기 싫은 거라고 해서 뭐라고 하지도 못했다.', place: 'desk', who: 'me', face: 'sleepy', run: 'rest', emote: '...' },
      { t: '틀린 문제를 다시 풀라고 했는데 {아이}이/가 답지를 보고 그대로 베꼈다. 뭐라고 하니까 어쨌든 다 했지 않냐고 한다.', place: 'desk', who: 'me', face: 'sulky', run: 'write', emote: '땀' },
      { t: '새 문제집을 사다 줬는데 {아이}이/가 펴 보지도 않고 책꽂이에 꽂았다. 지난달에 산 것도 그대로 있다. 돈이 아깝다.', place: 'room', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
      { t: '나중에 뭐 하고 싶냐고 물었더니 {아이}이/가 “없어” 하고 만다. 전에는 안 물어봐도 먼저 떠들던 얘기라 걱정이 된다.', place: 'dinner', who: 'me', face: 'quiet', run: 'talk', emote: '...' },
      { t: '{아이}이/가 한 시간째 책상 정리만 하고 있다. 연필을 색깔별로 꽂고 서랍까지 닦았다. 공부는 언제 하려나 싶다.', place: 'desk', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
      { t: '학교에서 뭘 배웠냐고 물었더니 {아이}이/가 급식 얘기만 한다. 수업 얘기는 정말 생각이 안 나는 얼굴이라 더 묻지도 못했다.', place: 'kitchen', who: 'me', face: 'sulky', run: 'talk', emote: '땀', if: slideSchool },
      { t: '학원 갈 시간인데 {아이}이/가 양말 한 짝만 신고 앉아 있다. 재촉해서 보내기는 했는데 가서 제대로 듣고는 있는지 걱정이다.', place: 'door', who: 'me', face: 'sleepy', run: 'rest', emote: '...', if: (s) => has(s, 'academy') },
      { t: '시험 점수가 떨어졌는데 {아이}이/가 속상해하지도 않는다. 차라리 울기라도 하면 달래 줄 텐데 그냥 그러려니 하는 얼굴이다.', place: 'paper', who: 'me', face: 'quiet', run: 'rest', emote: '...', if: (s) => slideSchool(s) && year(s) > 3 },
      { t: '방학에 뭐 할 거냐고 물어도 {아이}이/가 대답을 안 한다. 종일 누워서 휴대폰만 보길래 산책이라도 가자고 끌고 나왔다.', place: 'living', who: 'me', face: 'sulky', run: 'rest', light: 'day', emote: '...', if: (s) => isVacation(s) && slideHome(s) },
      { t: '원서 쓸 날이 다가오는데 {아이}은/는 책상에 앉아서 멍하니 있을 때가 많다. 뭐라고 하면 더 처질까 봐 간식만 넣어 주고 나온다.', place: 'desk', who: 'me', face: 'quiet', run: 'rest', light: 'night', emote: '...', if: (s) => year(s) >= 9 && s.turn % 12 < 7 && s.turn % 12 > 2 },
      { t: '{아이}이/가 숙제를 미루다 미루다 열한 시에 시작했다. 옆에서 보는 내가 더 졸렸다. 이럴 거면 일찍 하고 놀지.', place: 'desk', who: 'me', face: 'sleepy', run: 'write', light: 'night', emote: 'zzz', if: slideSchool },
    ],
    startWhy: [
      '{아이} 의욕이 34 아래라 매주 더 떨어진다(지금 {값}). ‘좋아하는 걸 밀어준다’나 ‘쉬엄쉬엄 간다’로 45까지 올리면 그만 떨어진다.',
      '{아이} 의욕이 또 34 아래다(지금 {값}). 매주 더 떨어지니 ‘좋아하는 걸 밀어준다’나 ‘쉬엄쉬엄 간다’로 45까지 올려야 한다.',
    ],
    heldWhy: (s) => [
      `{아이} 의욕이 34 아래로 떨어졌다(지금 {값}). 다행히 지금 ‘${slideCard(s, 'will')}’를 하고 있으니, 45가 될 때까지 이어 가면 된다.`,
      `{아이} 의욕이 또 34 아래다(지금 {값}). ‘${slideCard(s, 'will')}’를 하고 있어서 더 떨어지지는 않는다.`,
    ],
    more: [
      { t: '{아이} 문제집을 채점하려고 폈더니 답은 하나도 없고 낙서만 잔뜩 있다. 물고기를 잘 그리긴 했는데 웃을 일이 아니었다.', place: 'desk', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{아이}이/가 책상에 두 시간을 앉아 있었는데 한 문제도 안 풀었다. 조는 것도 아니고 그냥 앉아만 있는다.', place: 'desk', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{아이}이/가 알람을 세 번이나 끄고 도로 잤다. 결국 내가 들어가서 깨웠다. 아침마다 이러니 나도 지친다.', place: 'room', who: 'me', face: 'sleepy', run: 'sleep', light: 'dusk', emote: 'zzz' },
      { t: '공부 계획표를 같이 짜자고 했더니 {아이}이/가 마음대로 하라고 한다. 나 혼자 다 채워 놓고 나니 이게 무슨 소용인가 싶었다.', place: 'desk', who: 'me', face: 'sulky', run: 'write', emote: '...' },
      { t: '{아이}이/가 인강을 틀어 놓고 딴 데를 보고 있다. 하나도 안 듣는 것 같다. 한 달에 얼마짜리인데 싶어서 속이 탔다.', place: 'screen', who: 'child', face: 'sleepy', run: 'rest', emote: '...' },
      { t: '학원 선생님이 {아이}이/가 요즘 질문을 안 한다고 하셨다. 저녁에 {아이}한테 왜 안 묻냐고 했더니 “뭘 알아야 물어보지” 한다.', place: 'dinner', who: 'me', face: 'quiet', run: 'talk', emote: '...', if: (s) => has(s, 'academy') },
      { t: '모르는 문제에 별표를 치라고 했더니 {아이}이/가 전부 다 별표를 쳐 놨다. 정말 다 모르는 건지 보기 싫은 건지, 물어봐도 대답이 없다.', place: 'desk', who: 'child', face: 'sulky', run: 'write', emote: '땀' },
      { t: '{아이}이/가 숙제 공책을 학교에 두고 왔다고 했다. 이번 주에만 세 번째다. 가방을 봤더니 들어 있었다. 거짓말한 게 더 속상했다.', place: 'living', who: 'me', face: 'sulky', run: 'rest', emote: '땀', if: slideSchool },
      { t: '{아이}이/가 영어 문제집 답을 전부 3번으로 찍어 놨다. 그래도 몇 개는 맞았다고 큰소리라 어이가 없어서 혼내다 말았다.', place: 'paper', who: 'me', face: 'quiet', run: 'rest', emote: '...', if: (s) => year(s) > 3 },
      { t: '{아이}이/가 이걸 왜 해야 되냐고 물었다. 좋은 대학 가려고 그런다고 하려다가 말았다. 막상 물으니까 나도 말문이 막혔다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'talk', light: 'night', emote: '...' },
      { t: '{아이}이/가 책상에 엎드려 있어서 깨우러 갔는데 눈을 뜨고 있었다. 아픈 데는 없고 그냥 하기가 싫다고 한다.', place: 'desk', who: 'child', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
      { t: '{아이}이/가 취미로 하던 것까지 그만하겠다고 한다. “재미없어졌어?” “그것도 잘해야 되잖아.” 그 말에 마음이 아팠다.', place: 'room', who: 'me', face: 'quiet', run: 'talk', emote: '...', if: (s) => has(s, 'hobby') },
      { t: '밥을 먹다가 {아이}이/가 자기는 원래 공부 못하는 애라고 한다. 누가 그러더냐고 했더니 자기가 봐도 그렇단다. 그 말을 듣고 밥이 안 넘어갔다.', place: 'dinner', who: 'me', face: 'quiet', run: 'talk', emote: '...' },
    ],
    moreWhy: [
      '{아이} 의욕이 {앞값}에서 {값}으로/로 떨어졌다. ‘좋아하는 걸 밀어준다’나 ‘쉬엄쉬엄 간다’를 고르면 멈춘다.',
      '{아이} 의욕이 {앞값}에서 {값}으로/로 또 떨어졌다. 이야기에서 의욕이 크게 오르는 답을 고르면 한 달 남짓은 안 떨어진다.',
    ],
    deep: [
      { t: '{아이}이/가 책가방을 3일째 열지도 않았다. 이상한 냄새가 나서 열어 봤더니 바나나가 다 썩어 있었다. 가방부터 빨았다.', place: 'room', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
      { t: '깨우러 들어갔더니 {아이}이/가 오늘 하루만 아무것도 안 하면 안 되냐고 묻는다. 얼굴을 보니 꾀병은 아니라서 더 누워 있으라고 했다.', place: 'room', who: 'me', face: 'quiet', run: 'sleep', emote: '...' },
      { t: '지난번 시험지를 같이 보자고 {아이}을/를 불렀는데 다음에 보자고 한다. 시험지가 3일째 식탁에 그대로 있다. 치우기도 뭐하다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', emote: '...', if: (s) => year(s) > 4 },
      { t: '{아이}이/가 요즘은 좋아하던 게임도 안 켠다. 공부 안 하고 게임할 때가 차라리 나았다는 생각까지 든다.', place: 'room', who: 'child', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
    ],
    deepWhy:
      '{아이} 의욕이 22 아래다(지금 {값}). 이대로 세 달이면 책상에 앉아 있어도 배운 것이 거의 안 남으니 ‘쉬엄쉬엄 간다’부터 골라야 한다.',
    low: [
      { t: '{아이}이/가 책상을 싹 치웠길래 웬일인가 했더니 문제집을 전부 재활용 상자에 넣어 놨다. 새 책도 있어서 일단 도로 꺼내 놨다.', place: 'room', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{아이}한테 뭐 먹고 싶냐, 어디 가고 싶냐 물어도 다 아무거나 괜찮다고 한다. 하고 싶은 게 하나도 없는 것 같아 걱정이다.', place: 'living', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
      { t: '{아이}이/가 불도 안 켜고 책상에 앉아 있었다. 뭘 하던 것도 아니라고 해서 데리고 나와 저녁부터 먹였다.', place: 'room', who: 'me', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
      { t: '친구한테 전화가 왔는데 {아이}이/가 안 받는다. 말하기가 귀찮다고 한다. 매일 붙어 다니던 친구인데.', place: 'room', who: 'me', face: 'quiet', run: 'rest', emote: '...', if: (s) => year(s) > 3 },
      { t: '학교에서 온 {아이}이/가 옷도 안 갈아입고 저녁까지 소파에 앉아 있었다. 어디가 아픈 건가 싶어 이마를 짚어 봤는데 열은 없었다.', place: 'living', who: 'child', face: 'quiet', run: 'rest', light: 'dusk', emote: '...', if: slideSchool },
      { t: '치킨을 시켰는데 {아이}이/가 두 조각 먹고 일어났다. 제일 좋아하던 건데, 남은 걸 싸 둬도 안 먹어서 다음 날 내가 먹었다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
      { t: '{아이}한테 학원을 며칠 쉬자고 했더니 좋다는 말도 싫다는 말도 없이 고개만 끄덕인다. 신나 할 줄 알았는데 겁이 덜컥 났다.', place: 'room', who: 'me', face: 'quiet', run: 'talk', emote: '...', if: (s) => has(s, 'academy') },
      { t: '바람이라도 쐬자고 {아이}을/를 차에 태워 나갔다. 경치 좋은 데 세워 줘도 {아이}은/는 안 내리고 차에서 잠만 잤다.', place: 'carBack', who: 'me', face: 'sleepy', run: 'ride', light: 'day', emote: 'zzz' },
      { t: '대학 얘기를 꺼냈더니 {아이}이/가 아무 데나 쓰라고 한다. 남 얘기 하듯 해서 열이 났는데, 풀 죽은 얼굴을 보고 참았다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'talk', light: 'night', emote: '...', if: (s) => year(s) >= 8 },
      { t: '담임 선생님이 전화하셔서 {아이}이/가 수업 시간에 창밖만 본다고 하셨다. 집에서도 그런다고 했더니 선생님도 한숨을 쉬셨다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '...', if: slideSchool },
      { t: '밥 먹으라고 부르면 {아이}이/가 나중에 먹겠다고만 한다. 저녁 늦게까지 안 먹길래 죽을 끓여 줬더니 몇 숟갈 뜨고 만다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
    ],
    lowWhy: [
      '{아이} 의욕이 {값}까지 내려와서 더 떨어질 데도 없다. 공부보다 먼저 ‘쉬엄쉬엄 간다’나 ‘좋아하는 걸 밀어준다’를 골라야 돌아온다.',
      '{아이} 의욕이 바닥이다(지금 {값}). 책상에 앉혀 놓아도 배운 것이 거의 안 남으니 ‘쉬엄쉬엄 간다’로 쉬는 것이 먼저다.',
    ],
    hold: [
      { t: '{아이}한테 요즘 뭐가 제일 재미있냐고 물었더니 좋아하는 노래를 하나 알려 줬다. 자기 전에 둘이 누워서 몇 번을 들었다.', place: 'room', who: 'me', face: 'home', run: 'rest', light: 'night', emote: '♪' },
      { t: '숙제를 반만 하고 자자고 했다. {아이}이/가 진짜 그래도 되냐고 두 번이나 묻는다. 그날은 둘 다 일찍 잤다.', place: 'desk', who: 'me', face: 'home', run: 'talk', light: 'night' },
      { t: '{아이}이/가 만들다 만 모형을 다시 꺼냈다. 풀이 굳어서 못 쓴다길래 얼른 사다 줬더니 만드느라 저녁 먹으라고 불러도 안 나온다.', place: 'room', who: 'child', face: 'home', run: 'write' },
      { t: '토요일에 {아이}을/를 안 깨우고 푹 자게 뒀다. 열한 시에 나와서 왜 안 깨웠냐고 하는데 얼굴이 훨씬 나아 보였다.', place: 'kitchen', who: 'me', face: 'sleepy', run: 'rest', light: 'day' },
      { t: '{아이}이랑/랑 도서관에 가서 만화책만 보다 왔다. 이래도 되나 싶었는데 {아이}이/가 오랜만에 신나 보여서 다음 주에 또 가기로 했다.', place: 'library', who: 'me', face: 'home', run: 'rest', light: 'day', emote: '♪' },
      { t: '{아이}이/가 직접 생각해 낸 라면이라면서 우유랑 치즈랑 깻잎을 넣고 끓여 줬다. 맛은 이상했는데 신이 나 있어서 다 먹었다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'talk', emote: '♪' },
      { t: '저녁에 책을 안 펴고 {아이}이랑/랑 동네를 걸었다. 들어오는 길에 {아이}이/가 내일은 수학을 좀 해 볼까 한다. 그러라고만 했다.', place: 'shadows', who: 'me', face: 'home', run: 'walk', light: 'night' },
      { t: '{아이}이/가 심심하다고 그린 만화를 냉장고에 붙여 줬다. 그걸 왜 붙이냐고 툴툴대더니 다음 날 또 그려 왔다.', place: 'fridge', who: 'me', face: 'home', run: 'rest', emote: '♪', if: (s) => year(s) < 7 },
      { t: '학원을 하루 빠지고 {아이}이랑/랑 영화를 보고 왔다. 영화는 그저 그랬는데 {아이}이/가 오는 내내 주인공 흉내를 냈다.', place: 'wayHome', who: 'me', face: 'giggle', run: 'walk', light: 'night', emote: '♪', if: (s) => has(s, 'academy') },
      { t: '{아이}이/가 영상을 보고 배운 카드 마술을 보여 줬다. 다 보이는데도 속은 척해 줬더니 신이 나서 세 번을 더 한다.', place: 'living', who: 'me', face: 'giggle', run: 'rest', emote: '♪' },
      { t: '공부하라는 말을 일주일째 참고 있다. 입이 근질근질한데 어제는 {아이}이/가 먼저 시험이 언제냐고 물어서 깜짝 놀랐다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', emote: '!', if: slideSchool },
      { t: '{아이}이/가 자전거를 타고 싶다고 해서 토요일에 둘이 강가에 다녀왔다. 나는 엉덩이가 아파 죽겠는데 {아이}은/는 또 가자고 조른다.', place: 'riverBike', who: 'me', face: 'cheer', run: 'ride', light: 'day', emote: '♪', if: (s) => month(s) > 3 && month(s) < 11 },
      { t: '쉬는 날을 하루 정해 줬더니 {아이}이/가 종일 이불 속에서 만화책만 본다. 보고 있으면 답답한데 잔소리는 안 하기로 했으니 참았다.', place: 'room', who: 'child', face: 'home', run: 'rest', light: 'day' },
      { t: '고3한테 쉬라고 하기가 겁났는데, 하루 푹 쉬고 난 {아이}이/가 책상에 더 오래 앉아 있다. 진작 이럴걸 그랬다.', place: 'desk', who: 'child', face: 'focus', run: 'write', light: 'night', if: (s) => year(s) === 9 && !finished(s) },
      { t: '책상에 쌓인 문제집을 반으로 줄여 줬다. {아이}이/가 이것만 하면 되냐고 몇 번을 묻더니 그날 할 걸 다 하고 잤다.', place: 'desk', who: 'me', face: 'home', run: 'write', light: 'night' },
    ],
    holdWhy: (s) => [
      `‘${slideCard(s, 'will')}’를 골라서 {아이} 의욕이 더 떨어지지 않는다(지금 {값}). 45가 되기 전에 다시 공부만 시키면 또 떨어진다.`,
      `{아이} 의욕이 {값}에서 멈췄다. 재미가 먼저 돌아와야 공부도 손에 잡히니 ‘${slideCard(s, 'will')}’를 45까지 이어 가야 한다.`,
    ],
    freeWhy: [
      '얼마 전 일로 기운이 나서 한 달쯤은 {아이} 의욕이 안 떨어진다(지금 {값}). 그 뒤에도 안 떨어지려면 ‘좋아하는 걸 밀어준다’를 골라야 한다.',
      '{아이}이/가 기운을 조금 차려서 한 달쯤은 의욕이 안 떨어진다(지금 {값}). 그 안에 ‘쉬엄쉬엄 간다’를 고르면 이어서 오른다.',
    ],
    over: [
      { t: '{아이}이/가 시키지도 않았는데 책상을 치우고 새 공책을 폈다. 아는 척하면 하기 싫어질까 봐 못 본 척하고 나왔다.', place: 'desk', who: 'child', face: 'focus', run: 'write', emote: '♪' },
      { t: '{아이}이/가 이게 왜 이렇게 되는지 알았다면서 문제집을 들고 나왔다. 설명은 어려웠는데 신나서 말하는 게 좋아서 끝까지 들었다.', place: 'living', who: 'me', face: 'proud', run: 'talk', light: 'night', emote: '!' },
      { t: '{아이}이/가 모르는 문제를 들고 와서 물었다. 나도 몰라서 둘이 휴대폰으로 찾아봤다. 모르는 걸 물으러 온 게 오랜만이라 반가웠다.', place: 'living', who: 'me', face: 'focus', run: 'phone', emote: '!' },
      { t: '{아이}이/가 다음 주에 할 일을 달력에 적어 놨다. 수학 두 쪽, 토요일은 늦잠. 많지는 않아도 자기가 정한 거라 그냥 뒀다.', place: 'fridge', who: 'child', face: 'home', run: 'write', emote: '♪' },
      { t: '저녁을 먹다가 {아이}이/가 아까 그 문제를 알겠다면서 책을 가지러 갔다. 밥이 다 식도록 풀고 있는데 오랜만에 보는 모습이라 얼른 먹으라는 말도 안 나왔다.', place: 'dinner', who: 'me', face: 'proud', run: 'talk', emote: '!' },
      { t: '{아이}이/가 저녁을 먹으면서 학원에서 배운 걸 얘기했다. 반도 못 알아들었지만 물어보면 더 신나서 설명하길래 자꾸 물어봤다.', place: 'dinner', who: 'me', face: 'cheer', run: 'talk', emote: '♪', if: (s) => has(s, 'academy') },
      { t: '깨우러 갔더니 {아이}이/가 벌써 세수까지 하고 양말을 신고 있다. 일찍 일어난 김에 아침을 다 같이 앉아서 먹었다.', place: 'room', who: 'child', face: 'home', run: 'rest', light: 'day', emote: '!' },
      { t: '서점에 갔다가 {아이}이/가 문제집을 한 권 골라 왔다. 사 달라는 말이 하도 오랜만이라 값도 안 보고 계산했다.', place: 'street', who: 'me', face: 'home', run: 'walk', light: 'day', emote: '♪' },
      { t: '{아이}이/가 시험 끝나면 하고 싶은 걸 줄줄이 말한다. 다 들어주려면 돈이 꽤 들겠지만, 아무것도 하기 싫다던 때보다 낫다.', place: 'kitchen', who: 'me', face: 'cheer', run: 'talk', emote: '♪', if: slideSchool },
      { t: '틀린 문제를 다시 풀던 {아이}이/가 맞았다고 소리를 질렀다. 밤중에 시끄럽다고 하면서 나도 가서 채점한 걸 구경했다.', place: 'desk', who: 'me', face: 'proud', run: 'cheer', light: 'night', emote: '!' },
      { t: '{친구}이/가 같이 공부하자고 해서 {아이}이/가 도서관에 갔다. 반은 떠들다 오겠지만 신발 신는 게 신나 보여서 용돈을 줬다.', place: 'door', who: 'child', face: 'cheer', run: 'walk', light: 'day', emote: '♪' },
      { t: '{아이}이/가 이번에는 영어를 좀 올려 보고 싶다고 한다. 얼마나 갈지는 몰라도 먼저 말을 꺼낸 게 반가워서 얼른 책을 사다 줬다.', place: 'desk', who: 'me', face: 'focus', run: 'talk', emote: '!' },
      { t: '{아이}이/가 자기 전에 내일은 뭐부터 할지 중얼거린다. 고3 되고 처음 듣는 소리라 문밖에서 끝까지 듣고 있었다.', place: 'room', who: 'me', face: 'home', run: 'rest', light: 'night', if: (s) => year(s) === 9 && !finished(s) },
    ],
    overWhy: [
      '{아이} 의욕이 {값}까지 올라와서 매주 떨어지던 것이 끝났다. 그래도 다시 공부만 시키면 금방 또 떨어질 수 있다.',
      '{아이} 의욕이 {값}까지 돌아왔다. 공부를 늘리더라도 일주일에 하루 저녁은 좋아하는 걸 하게 해 줘야 이 기운이 오래간다.',
    ],
    brief: {
      start: '{아이} 의욕이 다시 34 아래로 내려왔다(지금 {값}).',
      held: '{아이} 의욕이 다시 34 아래로 내려왔다(지금 {값}).',
      more: '{아이} 의욕 {앞값} → {값}',
      low: '{아이} 의욕이 지금 {값}이다.',
      hold: '{아이} 의욕 {값}. {남은}점 더 올려서 45가 되면 이제 안 떨어진다.',
      free: ['{아이} 의욕이 지금 {값}이다. 얼마 전에 챙긴 덕분에 한 달쯤은 더 안 떨어진다.', '{아이} 의욕이 지금 {값}이다. 다음 달까지는 더 안 떨어진다.', '지난번에 챙긴 덕분에 {아이} 의욕이 당분간 {값}에서 그대로다.'],
      over: '{아이} 의욕 {값}. 더는 매주 떨어지지 않는다.',
    },
  },
}
// [이름표, 계절 화면의 설명, 냉장고 쪽지, 누구 일인가]. 45와 54 사이에서 올라오는 중인 집에서도 맞는 말만 쓴다.
const slideTalk = {
  couple: ['멀어지는 우리 부부', '부부 사이가 54까지 오르기 전에는 안 챙기면 매주 더 멀어져요. ‘우리 둘을 챙긴다’를 고르면 다시 가까워져요.', '우리 둘을 챙기면 멈춰요', 'me'],
  bond: ['나랑 멀어진 {아이}', '{아이}이랑/랑 나 사이가 49까지 오르기 전에는 안 챙기면 매주 더 멀어져요. ‘아이 옆에 있어 준다’나 ‘좋아하는 걸 밀어준다’를 고르면 다시 가까워져요.', '옆에 있어 주거나 좋아하는 걸 밀어주면 멈춰요', 'child'],
  will: ['의욕이 떨어진 {아이}', '{아이} 의욕이 45까지 오르기 전에는 안 챙기면 매주 더 떨어져요. ‘좋아하는 걸 밀어준다’나 ‘쉬엄쉬엄 간다’를 고르면 다시 올라와요.', '좋아하는 걸 밀어주거나 쉬엄쉬엄 가면 멈춰요', 'child'],
}
// [이름, 넘었나, 처음 넘은 주의 글, 한 해 반 뒤에 또 넘은 주의 짧은 글, 반가운 줄이면 good]
const edgeNotes = [
  ['멍', (s) => numb(s) && !finished(s), '{아이}이/가 세 달 넘게 지치고 하기 싫은 채로 앉아 있어서 이제 배운 것이 거의 안 남는다. ‘쉬엄쉬엄 간다’를 골라 쉬게 해야 돌아온다.', '{아이}이/가 또 세 달 넘게 지쳐 있어서 배운 것이 거의 안 남는다. 쉬게 해야 돌아온다.'],
  ['피로', (s) => s.피로 >= 62 && !finished(s), '{아이} 피곤함이 62를 넘어서 배워도 덜 남는다. 72를 넘으면 쓰러질 수 있으니, 그 전에 쉬는 저녁을 하루 넣어야 한다.', '{아이} 피곤함이 또 62를 넘었다. 72를 넘기 전에 쉬는 저녁을 넣어야 한다.'],
  ['스트레스', (s) => s.스트레스 >= 64 && !finished(s), '{아이} 스트레스가 64를 넘었다. 이러다 학원을 빠지거나 방문을 잠글 수 있으니, 쉬는 저녁이나 가족 저녁을 넣어야 한다.', '{아이} 스트레스가 또 64를 넘었다. 쉬는 저녁이나 가족 저녁이 있어야 내려간다.'],
  ['친구', (s) => s.친구 < 32 && !finished(s), '{아이} 친구 사이가 32 아래로 내려갔다. 힘든 날 기댈 친구가 없다는 뜻이니, 저녁 하루는 ‘친구랑 놀기’로 바꿔 줘야 한다.', '{아이} 친구 사이가 또 32 아래다. 저녁 하루는 ‘친구랑 놀기’로 바꿔 줘야 한다.'],
  ['체력', (s) => s.체력 < 32, '내 체력이 32 아래로 내려가서 별일 아닌 말에도 짜증이 먼저 나온다. ‘우리 둘을 챙긴다’를 고르면 가장 빨리 돌아온다.', '내 체력이 또 32 아래다. ‘우리 둘을 챙긴다’를 고르면 가장 빨리 돌아온다.'],
  ['현금', (s) => s.현금 < 0, '통장이 마이너스로 내려가서 돈 얘기로 싸우는 날이 는다. ‘돈을 더 번다’나 ‘돈을 아낀다’를 골라야 부부 사이도 덜 내려간다.', '통장이 또 마이너스로 내려갔다. ‘돈을 더 번다’나 ‘돈을 아낀다’를 골라야 한다.'],
  // 고등학교의 윗 점수에서 막힌 주. 셈은 course.js 의 topRoom 이 하고, 넷 가운데 제일 모자란 것 하나만 말한다. 넷을 합쳐 다섯 달에 한 번만 나온다.
  ...[
    ['열정', '{아이} 성적이 80점대에서 멈췄다. 시켜서 앉아 있는 걸로는 여기까지다. 좋아하는 걸 하는 저녁을 하루 넣어서 의욕부터 올려야 한다.', '의욕이 모자라서 {아이} 성적이 또 80점대에서 멈췄다.'],
    ['피로', '{아이}이/가 늘 피곤해서 성적이 80점대에서 더 안 오른다. 저녁을 더 채울 때가 아니라, 쉬는 저녁을 하루 넣어야 할 때다.', '피곤해서 {아이} 성적이 또 80점대에서 멈췄다.'],
    ['신뢰', '{아이}이/가 모르는 게 있어도 나한테 말을 안 한다. 80점 위로 오르려면 사이부터 풀려야 한다. ‘아이 옆에 있어 준다’나 가족 저녁이 먼저다.', '나와 사이가 멀어서 {아이} 성적이 또 80점대에서 멈췄다.'],
    ['자율', '{아이}이/가 시키는 것만 해서 성적이 80점대에서 멈췄다. 틀린 걸 혼자 다시 풀어 봐야 그 위로 오른다. 혼자 공부하는 저녁이 일주일에 이틀은 있어야 한다.', '스스로 하는 힘이 모자라서 {아이} 성적이 또 80점대에서 멈췄다.'],
  ].map(([key, text, again]) => ['윗점수' + key, (s) => topBlock(s) === key && Object.keys(topNeeds).every((k) => s.turn - (s.flags['edge_윗점수' + k] ?? -99) >= 5), text, again]),
  // 높은 자리에 올라선 주. 왜 전처럼 안 오르고 가만두면 내려오는지 그때 알려 준다. 셈은 course.js 의 letGo 가 한다.
  ['높은신뢰', (s) => s.신뢰 >= 82 && !finished(s), '{아이}이랑/랑 나 사이가 요즘 참 좋다. 이대로 지내려면 가족이 함께하는 저녁이 일주일에 이틀은 있어야 한다.', '{아이}이랑/랑 나 사이가 다시 좋아졌다. 바쁘다고 미루면 또 금방 서먹해진다.', 'good'],
  ['높은열정', (s) => s.열정 >= 82 && !finished(s), '{아이}이/가 요즘 뭐든 해 보겠다고 한다. 이 의욕이 이어지려면 좋아하는 걸 하는 저녁이 일주일에 이틀은 있어야 한다.', '{아이}이/가 다시 뭐든 해 보겠다고 한다. 취미 하는 저녁을 줄이면 이 의욕도 조금씩 식는다.', 'good'],
  ['높은자율', (s) => s.자율 >= 80 && !finished(s), '{아이}이/가 이제 시키지 않아도 책상에 앉는다. 이 습관이 이어지려면 혼자 공부하는 저녁이 일주일에 이틀은 있어야 한다.', '{아이}이/가 다시 시키지 않아도 책상에 앉는다. 혼자 공부하는 저녁이 줄면 이 습관도 흐트러진다.', 'good'],
  ['높은부부', (s) => s.부부 >= 78 && !on(s, 'separate'), '요즘 우리 부부 사이가 참 좋다. 이대로 지내려면 가끔 ‘우리 둘을 챙긴다’를 골라야 한다.', '부부 사이가 다시 좋아졌다. 안 챙기면 또 조금씩 서먹해진다.', 'good'],
]
// 여덟 달에 한 번, 한 판에 한 번씩만. 방학에도, 짝이 따로 사는 집에서도, 고3 겨울에도 맞는 줄만 둔다.
const clingLines = [
  { t: '{아이} 책상 옆에 앉아서 사과를 깎아 줬더니 {아이}이/가 혼자 있어도 된다고 한다. 접시만 두고 나오는데 좀 섭섭했다.', place: 'room', who: 'me', face: 'quiet', run: 'rest', emote: '...' },
  { t: '정류장에 마중을 나갔더니 {아이}이/가 나를 보고도 저만치 앞서 걷는다. 신호등 앞에서는 모르는 사람처럼 나란히 섰다.', place: 'busStop', who: 'me', face: 'sulky', run: 'walk', light: 'night', emote: '땀' },
  { t: '{아이} 휴대폰이 울릴 때마다 누구냐고 물었더니 {아이}이/가 “{나}은/는 친구 안 만나?” 한다. 내가 좀 심했다.', place: 'living', who: 'me', face: 'uneasy', run: 'talk', emote: '땀' },
  { t: '간식을 들고 세 번째 들어갔더니 {아이}이/가 배고프면 자기가 나오겠다고 한다. 너무 자주 들어가긴 했다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
  { t: '{아이}이/가 친구랑 통화하면서 {나}이/가 맨날 옆에 있어서 말을 못 한다고 하는 걸 들었다. 미안해서 얼른 안방으로 들어갔다.', place: 'living', who: 'me', face: 'quiet', run: 'phone', emote: '...' },
  { t: '모임도 빠지고 기다렸는데 {아이}은/는 들어와서 2분 만에 씻고 방으로 가 버려서, 같이 보려던 영화를 혼자 봤다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', emote: '...' },
  { t: '{아이} 옷장을 정리해 줬더니 왜 남의 물건에 손을 대냐고 화를 낸다. 도와준다고 한 건데 좋은 소리는 못 듣고 억울했다.', place: 'room', who: 'me', face: 'sulky', run: 'rest', emote: '욱' },
  { t: '“오늘은 좀 혼자 있고 싶어.” {아이} 말에 거실로 나왔다. 휴대폰 사진을 넘겨 보다가 초등학교 입학식까지 거슬러 올라갔다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'phone', light: 'night', emote: '...' },
  { t: '“어디 가? 누구랑? 몇 시에 와?” 현관에서 한꺼번에 물었더니 {아이}이/가 신발을 신다 말고 “경찰이야?” 한다.', place: 'door', who: 'me', face: 'sulky', run: 'talk', emote: '땀' },
  { t: '오랜만에 친구를 만나러 나가는데 {아이}이/가 늦게까지 놀다 오라고 등을 떠민다. 좀 서운하면서도 나와 보니 편하긴 했다.', place: 'door', who: 'me', face: 'home', run: 'walk', light: 'day' },
]
// 첫 번째는 까닭까지, 두 번째는 짧게. 그 뒤로는 줄만 나온다.
const clingWhy = ['‘아이 옆에 있어 준다’를 일 년 넘게 고르니 효과가 전보다 약해졌다. 한 계절쯤 다른 일을 고르면 효과가 돌아온다.', '‘아이 옆에 있어 준다’의 효과가 약해져 있다. 한 계절쯤 다른 일을 고르면 돌아온다.']
