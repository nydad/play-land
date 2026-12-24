'use strict'
// 그 뒤(셋째 묶음). 고비(h-)와 c·d·e·f·u·z 이야기에서 고른 일이 두세 주 뒤 한 줄로 돌아온다. 규격은 affairs.js 위쪽 주석에 있다.
// 한 달 안에 뒷이야기가 오는 보기는 null 이다. 한 집에 두 번 오는 고비는 두 번째 줄을 따로 둔다(s.count).
Object.assign(afterBook, {
  // ── 몇 번이고 오는 고비 ──
  'h-flu': [
    {
      t: (s) =>
        s.count['h-flu'] > 1
          ? '아파서 또 쉬었더니 올해 연차가 두 개 남았다. {아이}이/가 연말까지는 아프지 말라고 신신당부한다. 나도 겁이 나서 비타민을 챙겨 먹는다.'
          : '내가 앓아누웠던 뒤로 {아이}은/는 자기 전에 꼭 내 이마를 짚어 보고 간다. 다 나았다고 해도 걱정이 되나 보다. 손이 차서 잠이 깨지만 자는 척한다.',
      place: 'living', who: 'me', face: 'home', run: 'rest', light: 'night', fx: '신뢰+1',
    },
    {
      t: (s) =>
        s.count['h-flu'] > 1
          ? '해열제로 버티면서 쓴 보고서를 오늘 다시 읽어 보니 똑같은 문장이 두 번 있다. 언제 썼는지 기억도 안 난다. 아무도 모르는 것 같아서 얼른 고쳐 놨다.'
          : '해열제를 먹고 출근한 지 보름이 지났는데 기침이 안 떨어진다. 회의 때 박 부장이 자리를 옮겨 앉고, 후배는 마스크를 줬다.',
      place: 'office', who: 'boss', face: 'uneasy', run: 'rest', emote: '땀', fx: '체력-1',
    },
    {
      t: (s) =>
        s.count['h-flu'] > 1
          ? '할머니가 저녁마다 전화해서 열은 없냐고 물으신다. 다 나은 지가 언제인데 안 믿으신다. 내가 못 받으면 {짝}한테 거신다.'
          : '할머니가 다녀가신 뒤로 부엌 가위를 못 찾겠다. {짝}이/가 전화로 여쭤보니 냉장고 옆 서랍에 있다고 하셨다. 가 보니 칼도 키친타월에 싸여 있었다.',
      place: 'kitchen', who: 'couple', face: 'uneasy', run: 'walk', emote: '?',
    },
  ],
  'h-yell': [
    {
      t: (s) =>
        s.count['h-yell'] > 1
          ? '또 소리를 지를까 봐 현관 앞에서 숨을 고르고 들어간다. 오늘은 {아이}이/가 먼저 나와서 회사에서 무슨 일 있었냐고 물었다. 애가 내 눈치를 보게 만들었다.'
          : '내가 소리 지르고 사과한 날부터 {아이}이/가 저녁마다 오늘은 회사 괜찮았냐고 묻는다. 고마우면서도 애가 내 눈치를 보는 것 같아 마음이 아프다.',
      place: 'door', who: 'me', face: 'home', run: 'talk', light: 'dusk',
    },
    {
      t: (s) =>
        s.count['h-yell'] > 1
          ? '또 잔소리를 한 뒤로 {아이} 방이 깨끗하다. 그런데 침대 밑을 보니 옷을 한 무더기 밀어 넣어 놨다. 또 소리 지를까 봐 이번에는 모르는 척하고 나왔다.'
          : '내가 잔소리한 뒤로 {아이} 책상이 보름째 깨끗하다. 칭찬하러 들어갔더니 {아이}이/가 깜짝 놀라 일어났다. “왜? 나 또 뭐 잘못했어?” 아니라고 했는데도 한동안 내 눈치를 봤다.',
      place: 'roomDay', who: 'me', face: 'startled', run: 'rest', emote: '!', fx: '신뢰-1',
    },
    {
      t: (s) =>
        s.count['h-yell'] > 1
          ? '지난번에 화나서 앉아 있던 화단에 {이웃} 아빠가 나와 있었다. 캔 커피를 하나 주기에 옆에 앉아 애들 얘기를 했다. 그 집 애도 방문을 잠근다니 좀 위로가 됐다.'
          : '화가 나서 걷던 길을 요즘은 그냥도 걷는다. 운동화를 신으면 {아이}이/가 또 화났냐고 묻는다. 아니라고 해도 창문으로 내다본다.',
      place: 'street', who: 'meOnly', face: 'quiet', run: 'walk', light: 'night',
    },
  ],
  'h-silent': [
    {
      t: (s) =>
        s.count['h-silent'] > 1
          ? '이번에도 내가 먼저 사과한 게 은근히 억울했는데, {짝}이/가 다음에는 자기가 먼저 하겠다고 했다. 말뿐일지 몰라도 듣기는 좋았다.'
          : '{짝}이랑/랑 목소리가 조금만 커져도 {아이}이/가 또 말 안 할 거냐고 묻는다. 그동안 중간에서 힘들었나 보다. 앞으로는 애를 끼우지 말자고 {짝}과/와 약속했다.',
      place: 'living', who: 'family', face: 'home', run: 'write', fx: '부부+1',
    },
    {
      t: (s) =>
        s.count['h-silent'] > 1
          ? '{아이}한테 밥 먹으라고 했더니 내 앞에서 {짝}한테 “지금 간다고 전해 줘” 한다. 우리가 싸우고 {아이}한테 시키던 그대로다. 애 앞에서 뭘 한 건지 모르겠다.'
          : '{짝}과/와 싸우고 서로 말을 안 한다. {아이}이/가 이제 말도 안 전해 줘서 문자로만 간장 떨어졌다, 알았다 한다. 이틀 동안 나눈 말이 이게 다다.',
      place: 'kitchen', who: 'family', face: 'quiet', run: 'rest', emote: '...', fx: '부부-1',
    },
    {
      t: (s) =>
        s.count['h-silent'] > 1
          ? '지난번에 싸우고 {아이}을/를 시켜서 사과했더니, {짝}이/가 설거지하다가 내 입으로는 못 들었다고 했다. 맞는 말이라 그 자리에서 다시 사과했다.'
          : '저녁을 차려 준 {짝}한테 고맙다고 하려는데 {아이}이/가 “그것도 내가 전해 줘?” 한다. 지난번에 사과를 {아이} 시켜서 했으니 할 말이 없다. 이번에는 직접 말했다.',
      place: 'kitchenNight', who: 'family', face: 'uneasy', run: 'talk',
    },
  ],
  'h-fight': [
    {
      t: (s) =>
        s.count['h-fight'] > 1
          ? '애가 듣는다고 그만둔 말다툼이 설거지하다 또 시작됐다. {짝}이/가 이런 얘기는 애 없을 때 하자고 했다. 그런데 애가 없는 날이 없어서 자꾸 미뤄진다.'
          : '{짝}과/와 목소리가 커지려고 하면 둘 다 {아이} 방 쪽을 본다. 어제는 방이 너무 조용해서 듣고 있는 것 같았다. 그만두긴 했는데 속은 여전히 답답하다.',
      place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...',
    },
    {
      t: (s) =>
        s.count['h-fight'] > 1
          ? '카드값 때문에 새벽까지 싸운 뒤로는 저녁마다 {짝}과/와 명세서를 한 줄씩만 같이 본다. 한 줄 가지고 한 시간을 얘기할 때도 있다.'
          : '새벽까지 싸우다 들은 말 하나가 안 잊힌다. {짝}도 그런 게 있는지 요즘 나랑 말을 잘 안 섞는다. 밥은 같이 먹는데 영 불편하다.',
      place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'rest', fx: '부부-1',
      slip: { t: '싸운 날 밤에 한 심한 말은 둘 다 다시 꺼내지 않는다. 그런데 {짝}이/가 밥상에서 나를 안 본다. {아이}이/가 우리 눈치를 보느라 밥을 빨리 먹는다.', place: 'dinner', who: 'family', face: 'quiet', run: 'rest', emote: '...', fx: '스트레스+2' },
    },
    {
      t: (s) =>
        s.count['h-fight'] > 1
          ? '요즘은 싸울 일이 생기면 {짝}과/와 나가서 걷는다. 많이 걸어서 종아리가 당긴다. {짝}은/는 아직 다 안 풀렸다면서도 파스를 붙여 줬다.'
          : '{짝}이/가 저녁을 먹다 말고 운동화를 신었다. “나가서 얘기해.” {아이}이/가 또 걸으면서 싸우냐고, 올 때 식빵 좀 사 오라고 한다. 우리 싸우는 게 이제 놀랍지도 않은가 보다.',
      place: 'living', who: 'couple', face: 'home', run: 'walk',
    },
  ],
  'h-minus': [
    {
      t: (s) =>
        s.count['h-minus'] > 1
          ? '통장을 같이 본 뒤로 일요일 밤마다 {짝}과/와 잔액을 확인한다. 이번 주에는 4천 원이 늘었다. 얼마 안 되지만 오랜만에 둘이 기분이 좋았다.'
          : '{짝}이/가 팔려고 내놓은 골프채에 반값에 안 되냐는 문자가 왔다. {짝}이/가 답을 못 쓰고 자꾸 지우기에 내가 대신 썼다. 그 돈으로 이번 달 관리비를 냈다.',
      place: 'living', who: 'couple', face: 'quiet', run: 'phone', emote: '돈', light: 'night',
    },
    {
      t: (s) =>
        s.count['h-minus'] > 1
          ? '은행에서 문자가 왔다. ‘우수 고객님, 한도가 올랐습니다.’ 500만 원을 빌렸더니 더 빌려 가라는 소리다. {짝}이/가 옆에서 읽었다. “뭐가 우수한 건데?”'
          : '빌린 500만 원의 첫 이자가 나갔다. {짝}이/가 통장을 보다가 이 2만 얼마는 뭐냐고 물었다. 내일 말해 준다고 했는데 어떻게 꺼내야 할지 모르겠다.',
      place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'rest', emote: '땀', fx: '부부-1',
    },
    {
      t: (s) =>
        s.count['h-minus'] > 1
          ? '토요일 새벽마다 상자를 나르는 내 장갑을 {아이}이/가 빨아 널어 놨다. 손가락 끝이 다 해진 걸 봤을 텐데, 애한테 그런 걸 보인 게 속상하다.'
          : '토요일 새벽 일을 마치고 소파에 누웠다가 점심때 깼다. {아이}이/가 차려 놓은 시리얼이 다 불어 있었다. 같이 먹으려고 기다린 것 같아서 불은 걸 그냥 먹었다.',
      place: 'living', who: 'meOnly', face: 'sleepy', run: 'sleep', emote: 'zzz', fx: '체력-1',
    },
  ],
  'h-broke': [
    { t: '작은 집으로 옮긴 뒤로 {짝}과/와 거실 책장 뒤에서 잔다. {아이}이/가 아침에 또 이사 가냐고 물었다. 밤에 우리가 한 돈 얘기를 다 들은 거다.', place: 'living', who: 'child', face: 'quiet', run: 'rest', emote: '?' },
    {
      t: (s) =>
        s.count['h-broke'] > 1
          ? '셋이 같이 앉는 시간은 일요일 밤뿐이다. {아이}이/가 한 주 동안 있었던 일을 신나게 말하는데 {짝}도 나도 듣다가 잠들어 버렸다.'
          : '주말 일을 마치고 셋이 모이면 일요일 밤 아홉 시다. {짝}은/는 앉자마자 졸고 나는 발이 부어서 주무르기 바쁘다. {아이}은/는 우리를 보다가 일찍 들어갔다.',
      place: 'dinner', who: 'family', face: 'sleepy', run: 'doze', light: 'night', fx: '신뢰-1',
    },
    {
      t: (s) =>
        s.count['h-broke'] > 1
          ? '가계부를 맞춰 보니 3,200원이 남았다. {아이}이/가 천 원짜리 아이스크림을 하나씩 먹자고 해서 셋이 나갔다 왔다. 어쨌든 이번 달도 안 밀리고 넘겼다.'
          : '미용실 값을 줄이려고 머리는 {짝}이/가 자른다. 지난번에 망친 내 뒷머리는 이제 좀 자랐다. 이번 일요일은 {아이} 차례인데 싫다고 어제부터 모자를 쓰고 다닌다.',
      place: 'living', who: 'family', face: 'uneasy', run: 'rest',
    },
  ],
  // ── 부부와 집 ──
  // ── 부부 사이가 바닥인 집의 갈림길 ──
  'h-rooms': [
    { t: '거실에서 자던 {짝}이/가 이제 다시 안방에서 잔다. 할 말이 없는 날은 여전히 많은데 그래도 자기 전에 불 끄냐고는 서로 묻는다.', place: 'living', who: 'couple', face: 'quiet', run: 'sleep', light: 'night', fx: '부부+1' },
    { t: '{짝}과/와 각방을 쓰기 시작하니까 {아이}이/가 싸웠냐고 물었다. 허리 때문이라고 했더니 {다른부모}은/는 코 때문이라고 했다고 한다. 둘이 말을 안 맞췄다.', place: 'kitchen', who: 'me', face: 'uneasy', run: 'talk', emote: '땀', fx: '신뢰-1' },
    { t: '거실로 내놓은 {짝} 옷이 소파 위에 쌓여 있다. {아이} 친구가 놀러 온다고 해서 급하게 방에 넣었다. {아이}이/가 옆에서 같이 옮겼는데 아무 말도 안 했다.', place: 'living', who: 'family', face: 'uneasy', run: 'walk', emote: '땀', fx: '스트레스+1' },
  ],
  'h-counsel': [
    { t: '상담 선생님이 하루에 하나씩 고마웠던 일을 말해 보라고 했다. {짝}한테 분리수거해 줘서 고맙다고 하니 쑥스러운지 텔레비전 소리를 키웠다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', light: 'night', fx: '부부+1' },
    { t: '상담 대신 둘이 얘기하자고 해 놓고 아직 한 번밖에 못 앉았다. 둘 다 매일 늦게 온다. {짝}도 이제 언제 할 거냐고 안 묻는다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '부부-1' },
    { t: '{짝} 휴대폰에 원룸 시세를 보는 화면이 떠 있었다. 부부 상담을 받자던 카톡에 내가 답을 안 해서 그런 것 같다. 왜 보냐고 묻지도 못하고 휴대폰을 뒤집어 놨다.', place: 'living', who: 'meOnly', face: 'startled', run: 'phone', emote: '땀', light: 'night', fx: '짜증+1' },
  ],
  'h-funeral': [
    { t: '장례 때 같이 있어 줘서 고맙다고 {시댁}에서 과일을 보내셨다. {짝}이/가 배를 깎아서 나한테 먼저 줬다. 이런 게 몇 달 만인지 모르겠다.', place: 'kitchen', who: 'couple', face: 'home', run: 'rest', fx: '부부+1' },
    { t: '{짝}이/가 큰아버지 사진을 보고 있길래 옆에 앉았다. 첫날만 있다가 온 게 마음에 걸려서 미안하다고 했다. {짝}은/는 회사 때문인데 어쩌냐고만 했다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', light: 'night' },
    { t: '{시댁}에서 전화가 왔는데 {짝}이/가 방에 들어가서 받았다. 장례에 안 간 뒤로 {시댁} 얘기를 나한테는 안 한다. 무슨 일 있냐고 물어도 없다고 한다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '부부-1' },
  ],
  'h-post': [
    { t: '{짝}이/가 파견을 안 간 대신 새 일을 하나 더 맡았다. 요즘 늦게 오는데 전보다 말은 많이 한다. 회사 얘기를 들어 주느라 같이 늦게 잤다.', place: 'kitchenNight', who: 'couple', face: 'sleepy', run: 'talk', light: 'night', fx: '부부+1 체력-1' },
    null,
    null,
  ],
  'h-post-back': [
    { t: '파견에서 돌아오면서 {짝}이/가 {시댁}에서 받아 온 김치통이 아직 가득하다. 저녁마다 셋이 그걸로 김치찌개를 끓여 먹는다.', place: 'dinner', who: 'family', face: 'home', run: 'rest', fx: '부부+1' },
    { t: '세 달 만에 {짝}이/가 빨래를 맡았는데 {아이} 흰 체육복이 분홍색이 됐다. {아이}이/가 이걸 어떻게 입냐고 했다. 새로 사러 셋이 같이 나갔다.', place: 'store', who: 'family', face: 'giggle', run: 'walk', emote: '땀' },
    { t: '파견에서 돌아온 {짝}이/가 짐 가방을 아직 다 안 풀었다. 거실 구석에 그대로 있는데 내가 치우면 싸울 것 같아서 옆으로 밀어 놓고 청소기만 돌렸다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'walk', emote: '...', fx: '부부-1' },
  ],
  'h-bed': [
    { t: '거실에서 자던 {짝}도 이제 안방에서 잔다. 소파에 두던 이불을 빨아서 장롱에 넣었다. {아이}이/가 이제 소파에 누워도 되냐고 바로 뛰어가서 누웠다.', place: 'living', who: 'family', face: 'giggle', run: 'rest', fx: '스트레스-1' },
    { t: '{짝}이/가 코를 골면 깨우기로 했는데 어젯밤에는 내가 먼저 골았다고 한다. 녹음까지 해 놨다. 아침에 {아이}이/가 듣고 누가 더 크냐고 물었다.', place: 'dinner', who: 'family', face: 'giggle', run: 'rest', emote: '땀' },
    { t: '더 따로 자자고 한 뒤로 {짝}이/가 자기 베개를 아예 새로 샀다. 거실에서 오래 잘 생각인가 보다. 내가 한 말이라 뭐라고 할 수도 없었다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'rest', light: 'night', emote: '...', fx: '부부-1' },
  ],
  'h-separate': [
    { t: '{짝}이/가 {시댁}에 갈 때 싸 갔던 가방을 오늘 옷장 맨 위에 올렸다. {아이}이/가 이제 다시 꺼내서 나가기 힘들겠다며 좋아했다.', place: 'living', who: 'family', face: 'quiet', run: 'rest', fx: '스트레스-2' },
    null,
    null,
  ],
  'h-shoes': [
    { t: '집안일을 혼자 다 맡았더니 이번에는 내가 지쳐서 현관에 주저앉았다. {짝}이/가 보더니 이제 반씩 하자고 했다. 오늘 설거지는 {짝}이/가 하는 중이다.', place: 'door', who: 'couple', face: 'sleepy', run: 'rest', emote: 'zzz', light: 'night', fx: '체력-1 부부+1' },
    { t: '집안일 도와주는 분을 부르기로 한 한 달이 끝났다. 이틀 만에 싱크대에 그릇이 쌓였다. {짝}이/가 한 달만 더 부를까 하는데 한 번에 6만 5천 원이라 우리가 하기로 했다.', w: 5, place: 'kitchen', who: 'couple', face: 'uneasy', run: 'rest', emote: '돈' },
    { t: '{짝}이/가 집에 와서도 차에서 안 내린다. 창밖을 보니 삼십 분째 실내등만 켜 놓고 앉아 있다. 내려가 보려다가 혼자 있고 싶은가 싶어 그냥 뒀다.', place: 'carsNight', who: 'partnerOnly', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '부부-1' },
  ],
  'h-us-3': [
    { t: '아침에 {짝}이/가 뭐라고 하는데 “응” 하고 나가려다 돌아가서 다시 물었다. 두부 사 오라는 말이었다. 전에는 {짝}이/가 손 수술을 한다는 말도 그렇게 흘려들었다.', place: 'door', who: 'couple', face: 'startled', run: 'talk', fx: '부부+1' },
    { t: '담임 선생님이 {아이} 조퇴 일로 전화하셨다. {아이}이/가 “{다른부모}이/가 다 알아” 하면서 전화기를 {짝}한테 줬다. 나한테는 왜 말을 안 하는지 서운했다.', place: 'living', who: 'family', face: 'quiet', run: 'phone', emote: '...', fx: '신뢰-1' },
    { t: '{짝}이/가 아침부터 저녁에 뭐 먹을 거냐고 자꾸 물었다. 무섭거나 걱정이 있으면 그 말만 한다는 걸 나도 이제 안다. 앉혀 놓고 무슨 일이 있냐고 물었다.', place: 'kitchen', who: 'family', face: 'startled', run: 'talk', emote: '?' },
  ],
  'h-grandma': [
    { t: '할머니가 치킨은 시켜 먹었냐고 전화하셨다. 주신 300만 원은 카드값으로 다 나갔다. 잘 먹었다고 했는데 옆에서 듣던 {아이} 얼굴을 못 보겠더라.', place: 'living', who: 'me', face: 'quiet', run: 'phone', emote: '땀', fx: '짜증+1' },
    { t: '할머니가 치과에서 찍은 사진을 보내셨다. 내가 안 받고 도로 드린 돈으로 임플란트를 하셨다. 볼이 부었는데도 웃고 계신다. 전화를 드리니 목소리도 밝으셨다.', place: 'clinic', who: 'grandma', face: 'home', run: 'rest', fx: '짜증-1' },
  ],
  'h-ring': [
    { t: '안 팔고 남긴 돌반지가 장롱에 안 보여서 온 집을 뒤졌다. {아이}이/가 자기 서랍에 옮겨 놨다고 한다. 또 팔까 봐 걱정이 됐나 보다.', place: 'room', who: 'me', face: 'startled', run: 'walk', emote: '!' },
    { t: '건강검진에서 위내시경을 다시 하자고 해서 3일 동안 잠을 못 잤다. 괜찮다는 연락은 받았지만 암보험을 깬 게 후회됐다. {짝}도 같은 생각인 것 같다.', place: 'clinic', who: 'couple', face: 'uneasy', run: 'rest', emote: '...', fx: '짜증+2' },
    { t: '학원을 끊은 뒤로 {아이}이/가 저녁마다 식탁에서 문제집을 푼다. 채점은 내가 하는데 답지를 봐도 모르는 게 많다. 모르는 건 {아이}이/가 학교에 가서 물어 온다.', place: 'kitchenNight', who: 'me', face: 'uneasy', run: 'write', emote: '?' },
  ],
  'h-fridge': [
    { t: '새 냉장고는 문을 오래 열어 두면 삑삑 소리가 난다. {아이}은/는 그래도 문을 붙잡고 서서 뭐 먹을지 고른다. 160만 원짜리라 나만 조마조마하다.', place: 'fridge', who: 'family', face: 'giggle', run: 'rest' },
    { t: '얻어 온 냉장고 문에 전 주인집 아이 키를 잰 자국이 있다. {아이}이/가 등을 대 보더니 자기가 조금 작다고 분해했다. 요즘 우유를 열심히 마신다.', place: 'fridge', who: 'me', face: 'sulky', run: 'rest' },
    { t: '냉장고가 고장 나서 김치냉장고에 넣어 둔 사과에서 김치 맛이 난다. {아이}은/는 한 입 먹고 안 먹는다. {짝}이/가 냉장고 값을 다시 찾아보기 시작했다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'rest', emote: '땀' },
  ],
  'h-big-leak': [
    { t: '아랫집 천장값 640만 원을 물어 준 뒤로 {아이}이/가 우리 집 천장 얼룩을 보고 우리도 윗집에서 돈 받냐고 물었다. 알아보니 물이 샌 자국은 아니었다.', place: 'living', who: 'me', face: 'startled', run: 'talk', emote: '돈' },
    { t: '아랫집 아주머니가 이번에는 작은방 벽지도 봐 달라고 하셨다. 천장을 고쳐 드린 뒤로 자꾸 부탁을 하시는데, 우리가 잘못한 게 있어서 거절도 어렵다.', w: 5, place: 'elevator', who: 'couple', face: 'uneasy', run: 'talk', emote: '땀' },
    {
      t: '{짝} 사촌이 들게 해 준 보험 덕에 아랫집 천장값을 50만 원만 냈다. 그 사촌이 더 좋은 보험이 나왔다고 또 와서, 얘기만 듣고 생각해 본다고 했다.',
      place: 'living', who: 'couple', face: 'uneasy', run: 'rest', emote: '땀',
      slip: { t: '한 달 2천 원을 아끼려고 보험에서 항목 하나를 뺐다가 아랫집 천장값 640만 원을 다 물어줬다. {짝}이/가 한숨을 쉰다. 빼자고 한 사람이 나라서 눈치만 봤다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'write', emote: '돈', fx: '부부-1' },
    },
  ],
  'h-blackout': [
    { t: '정전된 날 다 먹어 치워서 냉동실에 아이스크림이 없다. 마트에서 {아이}이/가 하나만 사자는 걸 {짝}이/가 안 된다고 했다. {아이}은/는 토라져서 집에 올 때까지 말을 안 했다.', place: 'store', who: 'family', face: 'sulky', run: 'walk' },
    { t: '정전된 날 뒤로 {아이}이/가 가끔 방 불을 끄고 손전등으로 그림자를 만든다. 아무리 봐도 냄비인데 토끼냐고 해 줬더니 신이 나서 하나를 더 보여 줬다.', place: 'room', who: 'me', face: 'giggle', run: 'rest', light: 'night', fx: '신뢰+1' },
    { t: '정전은 하루였는데 셋이 아직도 거실 바닥에서 잔다. 선풍기 앞자리는 돌아가면서 쓴다. 허리는 좀 아파도 같이 누워 떠드니까 좋다.', place: 'living', who: 'family', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night' },
  ],
  // ── 회사 ──
  'h-work-1': [
    { t: '야근하고 들어와서 {아이} 방문을 두드렸더니 졸리니까 내일 얘기하자고 한다. 며칠째 저러는 걸 보니 단단히 토라졌다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', fx: '신뢰-1' },
    { t: '복사기 옆으로 자리를 옮긴 뒤로 종이만 걸리면 다들 나를 부른다. 이제 어느 뚜껑을 열면 되는지 다 안다. 그 대신 저녁은 날마다 집에서 먹는다.', place: 'office', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '?' },
    { t: '회사 메신저에 ‘여섯 시까지만 있음’이라고 써 놨더니 다들 일찍부터 서류를 들고 온다. 바빠서 점심을 또 걸렀다. 그래도 저녁은 {아이}과/와 같이 먹었다.', place: 'dinner', who: 'me', face: 'home', run: 'rest', light: 'dusk' },
  ],
  'h-work-2': [
    { t: '야근하는 저녁마다 {아이}이/가 영상 통화를 걸어서 빈 밥그릇을 보여 준다. 다 먹었다는 거다. 박 부장이 불러서 길게도 못 했다.', place: 'office', who: 'meOnly', face: 'home', run: 'phone', light: 'night' },
    { t: '나만 여섯 시에 퇴근하니 옆자리 후배가 나를 쳐다보지도 않는다. 점심도 따로 먹는다. 그 집도 어린이집에 애가 있는데 내가 너무했나 싶다.', place: 'office', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '...', fx: '짜증+1' },
    {
      t: '퇴근 문제로 내가 한마디 한 뒤로 박 부장이 여섯 시 회의는 안 잡는다. 대신 아침 회의가 여덟 시로 당겨졌다. 힘들기는 해도 후배랑 나랑 저녁에는 제시간에 나온다.',
      place: 'office', who: 'boss', face: 'home', run: 'walk', light: 'dusk',
      slip: { t: '박 부장이 여섯 시 퇴근을 번갈아 하라고 표를 붙였다. 월수금은 후배, 화목은 나다. 내가 부장님네 애들 얘기까지 꺼내서 그런지 요즘 말을 잘 안 거신다.', place: 'office', who: 'boss', face: 'uneasy', run: 'rest', emote: '땀' },
    },
  ],
  'h-work-3': [
    { t: '야근하고 들어가면 {아이} 방에 불이 켜져 있다. 내가 어두운 데서 또 부딪힐까 봐 켜 놓고 잔다고 한다. 불을 끄고 이불을 덮어 주고 나왔다.', place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night' },
    { t: '저녁을 먹던 {아이}이/가 {나} 회사는 잘 다닌다면서 야근 수당 넣는 통장에는 왜 돈이 안 느냐고 물었다. 대답할 말이 없어서 밥 식는다고만 했다.', place: 'dinner', who: 'me', face: 'uneasy', run: 'talk', emote: '돈', fx: '짜증+1' },
    {
      t: '야근하는 날은 {아이}이/가 회사 식당으로 와서 나랑 저녁을 먹는다. 아주머니가 계란을 하나 더 주신다고 좋아한다. 내가 일을 끝낼 때까지 옆에서 숙제를 한다.',
      place: 'cafeteria', who: 'cook', face: 'giggle', run: 'talk', fx: '신뢰+1',
      slip: { t: '토요일인데 {아이}이/가 회사 늦는다고 나를 깨웠다. 박 부장이 “아직은 다니지” 하고 농담한 뒤로 날마다 그런다. 농담이라고 몇 번을 말해도 걱정한다.', place: 'room', who: 'me', face: 'uneasy', run: 'sleep', light: 'dusk', fx: '스트레스+1' },
    },
  ],
  // ── 아이와 나 ──
  'h-lie': [
    { t: '{아이}이/가 {친구}네서 숙제하고 오겠다면서 {친구} 엄마한테 물어봐도 된다고 먼저 말했다. 이번엔 진짜인 것 같아서 전화는 안 했다.', place: 'door', who: 'me', face: 'uneasy', run: 'talk', fx: '신뢰+1' },
    { t: '{친구} 엄마랑 같이 PC방에 애들을 찾으러 간 뒤로 둘이 문자를 자주 한다. 애들이 집에 왔는지 서로 알려 준다. {아이}은/는 요즘 {친구}네 간다는 말을 안 한다.', place: 'chat', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...' },
    { t: '목요일에만 놀기로 했는데 {아이}이/가 화요일 저녁에 신발을 신으면서 오늘 미리 놀면 안 되냐고 했다. 된다고 했더니 다음 주에 놀 것까지 미리 놀고 왔다.', place: 'door', who: 'me', face: 'cheer', run: 'walk', emote: '♪' },
  ],
  'h-name': [
    { t: '전화해서 어디냐고 안 묻고 점심 뭐 먹었는지만 물었더니 보름 만에 {아이}이/가 전화를 잘 받는다. 오늘도 어디냐고 물을 뻔했는데, 또 안 받을까 봐 참았다.', place: 'living', who: 'me', face: 'home', run: 'phone', fx: '신뢰+1' },
    { t: '{아이}은/는 내 전화는 안 받으면서 {짝} 전화는 금방 받는다. {짝}을/를 ‘용돈’이라고 저장해 놨다. 나는 급하면 {짝}한테 대신 걸어 달라고 하는데 좀 서운하다.', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'phone' },
    { t: '{아이} 폰에 ‘받지 마’라고 저장돼 있던 내 이름은 바뀌었다. 그런데 이번 주에만 네 번이나 전화기가 꺼져 있었다. 배터리가 없었다는데 믿어야 할지 모르겠다.', place: 'street', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '...', light: 'dusk', fx: '신뢰-1' },
  ],
  'h-echo': [
    { t: '{친구} 엄마가 전화로 그러는데 {아이}이/가 {친구}한테 화낼 때 내 말투를 흉내 낸단다. 웃으면서 하는 말인데 나는 웃음이 안 나왔다.', place: 'living', who: 'me', face: 'giggle', run: 'phone' },
    { t: '잔소리를 하다가 멈췄다. {아이}이/가 통화하면서 흉내 내던 내 말투가 그대로 나왔다. {아이}은/는 왜 하다 마냐며 그게 더 무섭다고 한다.', place: 'kitchen', who: 'me', face: 'startled', run: 'talk', emote: '!' },
  ],
  'h-asked': [
    { t: '그만둔 학원에서 빈자리가 났다고 문자가 왔다. 세 달이나 기다려서 넣은 데였다. {아이}은/는 그 시간에 낮잠을 잔다. 나만 아까워서 문자를 자꾸 본다.', place: 'living', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz' },
    { t: '다 그만두라고 했다가 도로 보낸 학원에서 4일 치 숙제가 한꺼번에 왔다. {아이}이/가 내 탓이라는데 할 말이 없어서 옆에 앉아 채점을 해 줬다.', place: 'kitchenNight', who: 'me', face: 'sulky', run: 'write', emote: '욱' },
    { t: '앞이 벌어진 운동화를 새로 사 줬더니 {아이}이/가 값부터 보고 반품되냐고 물었다. 우리 집 형편을 다 아는 거다. 그런 걱정은 안 시키고 싶었는데.', place: 'door', who: 'me', face: 'uneasy', run: 'rest', emote: '돈', fx: '스트레스+1' },
  ],
  'h-umbrella': [
    { t: '비 오는 저녁에 버스에서 내리니 {아이}이/가 또 마중 나와 있었다. 이번에는 우산도 두 개 챙겨 왔다. 하루 피곤이 다 풀렸다.', place: 'busStop', who: 'me', face: 'home', run: 'walk', light: 'rain' },
    { t: '빗속에 분식집까지 뛴 날 {아이} 운동화가 덜 말랐는지 신발장에서 냄새가 난다. 신문지를 넣어 뒀다. 뛰자고 한 게 나라서 군말 없이 빨았다.', place: 'door', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '땀' },
    { t: '비 맞고 걸린 내 감기가 이제 {아이}한테 옮았다. {아이}이/가 코를 풀면서 말했다. “그날 우산 같이 썼으면 둘 다 안 걸렸잖아.”', place: 'living', who: 'me', face: 'sulky', run: 'rest', fx: '체력-1' },
  ],
  // ── 초6 · 중학교 ──
  'u-open': [
    { t: '대학 통장에 두 번째 10만 원을 넣은 날 {아이}이/가 “내 거면 지금 찾아도 돼?” 하고 물었다. {짝}이/가 통장을 장롱 위로 올렸다.', w: 4, place: 'living', who: 'family', face: 'startled', run: 'talk', emote: '돈' },
    { t: '대학 통장에 두 번째 30만 원을 보냈다. 월급날까지 열하루가 남았는데 벌써 빠듯하다. 토요일 점심은 김밥 대신 간장 주먹밥으로 때웠다.', w: 4, place: 'kitchen', who: 'couple', face: 'home', run: 'rest', emote: '돈' },
    { t: '서랍을 열 때마다 대학 통장이 보인다. 아직 0원이다. 이번 달에는 꼭 넣자고 해 놓고 또 못 넣었다. {짝}도 알면서 말을 안 한다.', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'rest', emote: '...' },
  ],
  'f-songpyeon': [
    { t: '할머니가 전화로 {아이}한테 요즘도 일등 하냐고 또 물으셨다. 급식 줄을 일등으로 선다는 얘기였는데 아직도 공부인 줄 아신다. {아이}이/가 전화기를 나한테 넘겼다.', place: 'living', who: 'child', face: 'sulky', run: 'phone' },
    { t: '앞집 할머니가 {아이}을/를 보더니 네가 그 전교 일등이냐고 하셨다. 급식 줄을 일등으로 선다는 말을 할머니가 공부로 알고 자랑하신 거다. 인사만 하고 얼른 왔다.', place: 'grandma', who: 'grandma', face: 'shy', run: 'talk', emote: '땀' },
    { t: '추석에 영어로 노래하던 사촌이 요즘 {아이}한테 자주 전화한다. 별것도 아닌 얘기로 30분씩 떠든다. 어른들이 비교만 할 줄 알았는데 둘이 친해져서 다행이다.', place: 'room', who: 'child', face: 'giggle', run: 'phone', fx: '스트레스-1' },
  ],
  'z-child-no': [
    { t: '분식집 쿠폰에 도장이 벌써 네 개다. 이사 얘기가 나오면 {아이}이/가 그것부터 꺼내 보인다. 다 채울 때까지는 이사 못 간다고 한다.', place: 'snack', who: 'child', face: 'proud', run: 'rest' },
    { t: '{짝}이/가 부동산 전단지를 또 들고 왔더니 {아이}이/가 안 간다고 약속하지 않았냐고 했다. {짝}도 대답한 게 있어서 이번에도 그냥 넘어갔다.', place: 'kitchen', who: 'family', face: 'sulky', run: 'rest', emote: '...' },
    { t: '{아이}이/가 {친구}한테 이사 갈지도 모르는 동네까지 버스 타고 오는 법을 알려 줬다. 이사한다는 말은 아직 못 했다고 한다. 마음이 짠했다.', place: 'street', who: 'friend', face: 'quiet', run: 'talk' },
  ],
  'f-leader': [
    { t: '목요일 밤 아홉 시, 내 퇴근에 맞춰 {아이}이/가 밥을 해 놨다. 물이 모자라서 설익은 밥을 둘이 한참 씹어 먹었다.', place: 'kitchenNight', who: 'me', face: 'proud', run: 'rest', emote: '♪', fx: '신뢰+1' },
    { t: '박 부장이 회의에서 새 팀장 후보로 후배 이름을 불렀다. 내가 거절한 자리다. 내가 고른 건데도 여섯 시에 나오면서 마음이 좀 복잡했다.', place: 'office', who: 'boss', face: 'uneasy', run: 'walk', light: 'dusk' },
    { t: '토요일 낮에 택배가 오자 {아이}이/가 {짝} 깬다고 벨이 울리기 전에 뛰어나갔다. {짝}이/가 저녁을 맡은 대신 토요일 낮잠은 안 깨우기로 약속했다.', place: 'door', who: 'me', face: 'startled', run: 'walk', emote: '땀', light: 'day' },
  ],
  'f-leftover': [
    {
      t: '{아이}이/가 사과한 뒤로 수요일에 {단짝}이/가 다시 밥을 먹으러 왔다. 처음에는 서먹하더니 금방 떠들기 시작했다. 제육볶음이 모자라서 나는 김에 밥을 싸 먹었다.',
      place: 'dinner', who: 'friend', face: 'home', run: 'rest',
      slip: { t: '{아이}이/가 {단짝}한테 사과했는데 그냥 알았다고만 하더란다. 이번 수요일에도 {단짝}은/는 안 왔다. 혹시 몰라서 밥은 넉넉히 해 뒀다.', w: 4, place: 'dinner', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '스트레스+1' },
    },
    { t: '제육볶음을 통에 담아 보낸 뒤로 {단짝}이/가 금요일에도 온다. 저번 건 짰다고 해서 간장을 반만 넣었더니 이번에는 {짝}이/가 싱겁단다.', place: 'dinner', who: 'friend', face: 'giggle', run: 'talk', fx: '친구+1' },
    { t: '애들이 {단짝} 말에만 웃는다고 속상해하던 {아이}이/가 저녁마다 나한테 웃긴 얘기를 연습한다. 하나도 안 웃긴데 그냥 웃어 주고 있다.', place: 'dinner', who: 'me', face: 'uneasy', run: 'talk' },
  ],
  'f-three': [
    { t: '특강을 다녀온 {아이}이/가 반 애들 절반은 겨울에 특강을 듣는다고 했다. 연금을 쉬어 가며 보내는 건 {아이}은/는 모른다. 말해 봐야 부담만 될 것 같다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '돈' },
    { t: '영어 특강을 뺀 {아이}이/가 만화책 대사를 영어로 따라 한다. 발음은 나보다 나아서, 특강 뺀 걸 후회하지 않기로 했다.', place: 'living', who: 'me', face: 'giggle', run: 'talk', fx: '영어+1' },
    { t: '커피를 끊은 지 스무 날 만에 박 부장이 한 잔을 샀다. 정말 맛있었다. 저녁에 말했더니 같이 끊은 {짝}이/가 배신이라며 맛이 어땠냐고 자꾸 물었다.', place: 'kitchenNight', who: 'couple', face: 'startled', run: 'talk', emote: '!' },
  ],
  'f-busy': [
    { t: '데리러 와 달라던 날 내가 할머니 댁으로 간 뒤로 {아이}은/는 비가 와도 데리러 오라는 말을 안 한다. 마음에 걸려서 오늘은 그냥 정류장에 가서 기다렸다.', place: 'busStop', who: 'meOnly', face: 'quiet', run: 'rest', light: 'dusk', fx: '신뢰-1' },
    { t: '할머니가 다치셨을 때 {짝}이/가 다녀온 뒤로 할머니는 {짝}한테만 전화하신다. “다리 아픈 건 걔한테 말하지 마라.” {짝}은/는 전화를 끊자마자 나한테 와서 다 말한다.', place: 'living', who: 'couple', face: 'home', run: 'phone' },
    { t: '할머니는 아직 깁스를 하고 계신데 전화만 하면 다 나았다고 하신다. 이제는 그 말을 안 믿어서 저녁마다 전화를 드려 자세히 여쭤본다.', place: 'grandma', who: 'grandmaMe', face: 'giggle', run: 'write', fx: '체력-1' },
  ],
  'f-approval': [
    { t: '용돈을 바로 올려 줬더니 {아이}이/가 이번에는 한 시간 늦게 자게 해 달라고 종이에 써 놨다. 너무 쉽게 들어줬나 싶다. 이건 얼굴 보고 얘기해야겠다.', place: 'kitchenNight', who: 'meOnly', face: 'startled', run: 'rest', emote: '!' },
    { t: '{아이}이/가 또 용돈 얘기를 종이에 써 놨다. 지난번에 이유를 길게 써서 통하더니 이번에는 한 장을 꽉 채웠다. 글솜씨가 느는 것 같기는 하다.', place: 'paper', who: 'child', face: 'focus', run: 'write', fx: '국어+1' },
    {
      t: '목요일은 일찍 가기로 {아이}과/와 약속해서 박 부장 눈치가 보여도 여섯 시에 나온다. 집에 가면 {아이}이/가 벌써 수저를 놓고 기다린다.',
      place: 'office', who: 'boss', face: 'uneasy', run: 'walk', emote: '땀', light: 'dusk',
      slip: { t: '일찍 온다고 해 놓고 늦은 뒤로 목요일 네 시마다 {아이}이/가 오늘은 일찍 오냐고 문자를 보낸다. 박 부장한테 말을 꺼내야 하는데 자꾸 미루고 있다.', place: 'office', who: 'boss', face: 'uneasy', run: 'phone', emote: '...' },
    },
  ],
  'f-radish': [
    { t: '{단짝}네 가게에서 이번에는 콜라값을 다 받으셨다. {단짝} 아빠가 저번에는 고마워서 뺀 거라고 하신다. 얻어먹은 것 같아 미안했는데 차라리 편하다.', place: 'snack', who: 'family', face: 'home', run: 'rest' },
    { t: '{아이}이/가 토요일마다 {단짝}네 가게에 가서 치킨 무 담는 걸 돕는다. 이제 뚜껑을 한 번에 닫는다. 집에서는 물컵 하나 안 치우면서 거기서는 잘도 한다.', place: 'snack', who: 'friend', face: 'proud', run: 'rest', fx: '친구+1' },
    { t: '길에서 {단짝}을/를 만났는데 고개만 까딱하고 지나갔다. 저번에 가게에서 내가 모르는 척하고 나온 게 서운했던 거다. 다음에 오면 좋아하는 반찬이라도 해 줘야겠다.', place: 'street', who: 'friend', face: 'quiet', run: 'walk', emote: '...', light: 'dusk' },
  ],
  'f-offer': [
    { t: '먼 회사로 옮겨서 새벽에 나가는 {짝}이/가 양말을 짝짝이로 신고 갔다. 식탁에 남은 두 짝을 사진 찍어 보냈더니 회사에서 신발 벗을 일은 없으니 괜찮다고 한다.', place: 'kitchen', who: 'me', face: 'giggle', run: 'phone', light: 'dusk' },
    { t: '차를 타고 가다가 {짝}이/가 거절한 회사 앞에서 신호에 걸렸다. {아이}이/가 저 회사 크다고 하니까 {짝}은/는 그래도 너무 멀다고 했다. 아깝기는 한가 보다.', place: 'carBack', who: 'family', face: 'quiet', run: 'ride', emote: '...', fx: '부부-1' },
    { t: '먼 회사로 옮긴 {짝}이/가 출근 버스에서 벌써 책을 두 권째 읽는다. 반년만 다녀 보기로 했는데 이대로 계속 다닐 것 같다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
  ],
  'f-paper': [
    { t: '{이웃} 시험지를 보고도 못 봤다고 한 뒤로 분리수거장에서 {이웃} 엄마를 만나면 눈을 못 마주친다. 내가 숨겼다는 말을 아직도 못 했다.', place: 'shadows', who: 'moms', face: 'uneasy', run: 'rest', emote: '땀', light: 'night' },
    { t: '버려진 {이웃} 시험지를 돌려준 게 고마웠는지 {이웃} 엄마가 문고리에 곶감을 걸어 놓고 갔다. {아이}이/가 웬 거냐고 묻는데 시험지 얘기는 못 하고 그냥 받았다고만 했다.', place: 'door', who: 'me', face: 'startled', run: 'rest', emote: '?' },
    { t: '{아이}이/가 제 시험지를 잘게 찢어서 버렸다. “그냥 버리면 누가 들고 가서 보잖아.” {이웃} 시험지를 주워다 본 {짝}과/와 나는 고개를 못 들었다.', place: 'kitchenNight', who: 'family', face: 'sulky', run: 'rest', fx: '신뢰-1' },
  ],
  'f-shampoo': [
    { t: '좋아하는 애 있냐고 물었다가 문이 쾅 닫힌 뒤로 그 얘기는 안 꺼낸다. 그래도 {아이}은/는 나가기 전에 뒤에 머리 떴냐고 꼭 나한테 묻는다.', place: 'door', who: 'me', face: 'shy', run: 'rest' },
    { t: '사다 둔 큰 샴푸를 {짝}도 쓰기 시작했다. {아이}이/가 금방 없어진다고 통에 제 이름을 크게 써 놨다. 하나 더 사야겠다.', place: 'hallway', who: 'partner', face: 'sulky', run: 'write' },
    { t: '{아이}이/가 좋아하는 애가 궁금해서 {짝}이/가 저녁마다 반 애들 얘기를 묻는다. 티 내지 말라고 식탁 밑에서 발을 밟았다가 {아이}한테 들켰다. 당분간은 못 묻게 생겼다.', place: 'dinner', who: 'family', face: 'startled', run: 'talk', emote: '?' },
  ],
  'f-eraser': [
    { t: '{그애}이/가 준 지우개로 놀린 뒤로 {아이}이/가 필통을 안 보여 준다. 방을 치우다 보니 그 지우개를 서랍에 따로 넣어 놨다. 괜히 놀렸다.', place: 'roomDay', who: 'meOnly', face: 'quiet', run: 'rest', emote: '땀' },
    { t: '{아이}이/가 요즘 현관 신발을 전부 가지런히 돌려놓는다. 신발을 똑바로 벗는다던 {그애} 때문인 것 같은데, 나야 현관이 깨끗해서 좋다.', place: 'door', who: 'child', face: 'shy', run: 'rest', fx: '꾸준+1' },
    { t: '텔레비전에 한 우산을 쓴 애들이 나와서 {짝}과/와 내가 동시에 {아이}을/를 봤다. {아이}이/가 바로 채널을 돌렸다. {그애} 얘기를 우리 둘 다 안다는 걸 들킨 것 같다.', place: 'living', who: 'family', face: 'shy', run: 'rest', emote: '♥' },
  ],
  'f-informant': [
    { t: '{단짝}한테 학교 얘기를 또 물어보다가 {아이}한테 들켰다. 궁금하면 자기한테 물어보라는데, 물어봐도 별일 없다는 말뿐이다.', place: 'dinner', who: 'friend', face: 'sulky', run: 'talk', emote: '욱' },
    { t: '학교 얘기를 더 안 캐물었더니 밥 먹으러 온 {단짝}이/가 먼저 말해 준다. {아이}이/가 요즘 체육 시간만 기다린단다. 주말에 운동화를 새로 사 줘야겠다.', place: 'kitchen', who: 'friend', face: 'home', run: 'talk', fx: '정보+1' },
    { t: '내가 대놓고 물은 뒤로 {단짝}이/가 와도 둘이 방으로 쏙 들어가 버린다. 밥 먹을 때나 겨우 얼굴을 본다. 궁금한 건 이제 {아이}한테 직접 물어봐야겠다.', place: 'roomDay', who: 'meOnly', face: 'startled', run: 'rest', emote: '돈' },
  ],
  'c-counsel': [
    null,
    { t: '담임 상담 때 적어 온 수첩을 {아이}이/가 읽었다. 내신이랑 통학 얘기뿐이고 자기 학교생활은 왜 안 물어봤냐고 한다. 미처 생각을 못 했다.', place: 'desk', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1' },
  ],
  'c-may': [
    { t: '{아이}이/가 내년 어버이날에 알림을 맞춰 놨다며 폰을 보여 줬다. 꽃집은 일찍 가야 한다는 것도 이번에 알았다고 한다. 진짜 챙길지는 내년에 봐야 알겠다.', place: 'kitchen', who: 'child', face: 'shy', run: 'write' },
    { t: '마트에서 {짝}이/가 어버이날 밤에 먹은 것과 똑같은 초코바를 한 봉지 집었다. 그게 그렇게 맛있었나 보다. 살찐다고 하면서 나도 두 개나 먹었다.', place: 'store', who: 'couple', face: 'home', run: 'rest', fx: '부부+1' },
    { t: '{친구} 엄마가 고기 잘 먹었다며 깻잎김치를 한 통 보냈다. 빈 통만 돌려주기 뭐해서 이번에는 뭘 담아 보낼지 고민이다.', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'rest', emote: '땀' },
  ],
  'f-who-goes': [
    { t: '할머니가 퇴원하시면서 내 손에 5만 원을 쥐여 주셨다. 수술 날 내가 굶고 온 게 계속 걸리셨던 거다. 안 받겠다고 실랑이를 하다가 결국 받아 왔다.', place: 'grandma', who: 'grandmaMe', face: 'home', run: 'rest' },
    { t: '간병비를 세 집이 나눈 뒤로 가족 단톡방에 영수증이 올라온다. 사과값 8천 원은 누가 내냐는데 아무도 답이 없어서 그냥 내가 보냈다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '돈' },
    { t: '{아이}이/가 할머니 병실에 문제집을 들고 갔다. 할머니가 옆 침대 분한테 우리 애가 중3이라고 자랑하셨다. {아이}은/는 창피하다면서도 그 옆에 앉아 두 쪽을 풀고 왔다.', place: 'hospital', who: 'grandma', face: 'proud', run: 'rest', fx: '의욕+1' },
  ],
  'f-envelopes': [
    { t: '양가 봉투를 똑같이 삼십만 원으로 맞췄더니 양쪽에서 요새 형편이 폈냐고 전화가 왔다. 좋아하시니 됐는데 이번 달은 10만 원이 모자란다.', place: 'living', who: 'couple', face: 'uneasy', run: 'phone', emote: '돈' },
    { t: '{친정}에서 새 보일러가 뜨끈하다고 전화하셨다. {짝}이/가 보태 드리자고 했다고 말씀드렸더니 바꿔 달라고 하셨다. {짝}이/가 쑥스러워하면서도 좋아했다.', place: 'living', who: 'partnerOnly', face: 'shy', run: 'phone', fx: '부부+1' },
    { t: '통장을 보니 {짝}이/가 {시댁}에 보일러값이라고 따로 십만 원을 보냈다. 나도 말 안 하고 넣은 적이 있어서 따지지는 못했다. 마음은 좀 상했다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...', fx: '부부-1' },
  ],
  'c-fork': [
    { t: '{아이}이/가 자사고에 낼 지원 이유를 네 번이나 고쳤다. 도서관 얘기를 쓰더니 결국 도로 급식 얘기다. {짝}은/는 이제 띄어쓰기만 봐준다.', place: 'editRoom', who: 'family', face: 'focus', run: 'write' },
    { t: '집 앞 고등학교를 고른 {아이}이/가 교문까지 걸어 보고 6분 걸린다고 좋아했다. {짝}은/는 아직도 아쉬운지 설명회에서 받은 볼펜만 만지작거린다.', place: 'living', who: 'family', face: 'proud', run: 'walk' },
    { t: '전에 만났던 자사고 학생이 {아이}한테 이번에도 내신을 망쳤다고 문자를 보냈다. {아이}은/는 뭐라고 위로할지 고민하더니 오늘 급식은 뭐였냐고 물었다.', place: 'kitchen', who: 'child', face: 'home', run: 'phone' },
  ],
  'c-fork-lang': [
    { t: '외고에 낸 자기소개서를 {아이}이/가 다시 읽다가 “이건 내 말투가 아닌데” 했다. 내가 넣어 준 줄이다. 면접에서 그걸 물어볼까 봐 둘 다 걱정이다.', place: 'desk', who: 'me', face: 'uneasy', run: 'talk', emote: '땀' },
    { t: '외고에 보낸 엄마 얘기를 들은 뒤로 {아이}이/가 여섯 시에 일어나 보는 중이다. 3일은 일어났고 오늘은 내가 깨웠다. 그 엄마가 대단해 보인다.', place: 'room', who: 'me', face: 'sleepy', run: 'sleep', light: 'day' },
    {
      t: '외고 원서를 안 쓰기로 한 뒤로 {아이}이/가 영어책 말고 만화책만 본다. 푹 쉬게 두려고 했는데 일반고는 언제 쓰냐고 먼저 물어본다.',
      place: 'living', who: 'me', face: 'home', run: 'rest',
      slip: { t: '외고에 못 내게 한 뒤로 {아이}이/가 영어 숙제를 안 해 간다. “어차피 안 쓰잖아.” 일반고에 가자고 한 게 나라서 혼낼 수가 없었다.', place: 'desk', who: 'me', face: 'sulky', run: 'rest', emote: '...' },
    },
  ],
  'c-fork-jasa': [
    { t: '별마루고에 원서를 낸 뒤로 {아이}이/가 자기 전에 면접 대답을 혼자 중얼거린다. 문 앞에서 듣다가 들켜서 화장실에 가던 척했다.', place: 'hallway', who: 'me', face: 'shy', run: 'talk', emote: '땀', light: 'night' },
    { t: '전에 만났던 별마루고 학생한테 {아이}이/가 면접 때 뭘 입고 갔냐고 물어봤다. 교복이라는 답이 왔다. 그걸 못 물어봐서 3일을 고민했단다.', place: 'chat', who: 'child', face: 'shy', run: 'phone' },
    {
      t: '별마루고를 안 쓰기로 한 {아이}이/가 집 앞 고등학교에 다니는 선배한테 몇 시에 일어나냐고 물어봤단다. 8시는 늦는다는 말에 조금 실망했다.',
      place: 'street', who: 'mate', face: 'home', run: 'talk',
      slip: { t: '별마루고에 원서를 못 쓰게 한 뒤로 {아이}이/가 뭘 사 달라는 말을 안 한다. 운동화 밑창이 떨어진 것도 내가 보고 알았다. 우리 집에 돈이 없는 줄 아는 것 같다.', place: 'door', who: 'me', face: 'quiet', run: 'walk', emote: '...' },
    },
  ],
  // 면접을 본 집에는 바로 다음 주에 발표가 온다. 그 앞에 적을 말이 없어서 비워 둔다.
  'c-interview': [
    null,
    null,
    { t: '안 간 면접 때문에 외우던 종이를 버린 줄 알았는데 {아이} 책상에 그대로 있다. 아깝냐고 물으니 뒤에 낙서하는 중이란다. 뒤집어 보니 진짜였다.', place: 'desk', who: 'me', face: 'giggle', run: 'write' },
  ],
  // ── 고1 ──
  'c-first-day': [
    {
      t: '{아이}이/가 학교 끝나면 전화해서 지금 교문 앞 아니냐고 묻는다. 첫날 내가 교문에 간 뒤로 꼭 확인한다. 회사에 있다고 해도 잘 안 믿는다.',
      place: 'gate', who: 'child', face: 'uneasy', run: 'phone', light: 'dusk',
      slip: { t: '고등학교 첫날 내가 교문에 왔다는 방송이 나간 뒤로 {아이} 별명이 ‘교문’이 됐다. 모르는 선배까지 그렇게 부른단다. 집에 와서는 나한테 말도 안 한다.', place: 'cafeteria', who: 'child', face: 'sulky', run: 'rest', emote: '욱', fx: '신뢰-1' },
    },
    { t: '‘오늘 탕수육 나옴.’ 입학 첫날 뒤로 {아이}이/가 처음 먼저 보낸 카톡이다. 옆자리 직원한테 보여 줬더니 자기 애는 답장도 안 한다며 부러워했다.', place: 'office', who: 'meOnly', face: 'home', run: 'phone', fx: '신뢰+1' },
    { t: '학부모 상담을 잡으려고 전화드렸더니 담임 선생님이 첫날 전화하신 분이냐며 웃으셨다. 옆에서 듣던 {아이}은/는 창피하다고 방에 들어가 버렸다.', place: 'living', who: 'me', face: 'sulky', run: 'phone', emote: '땀' },
  ],
  'c-goal': [
    { t: '{아이}이/가 ‘{목표}’ 포스트잇 밑에 달력을 붙였다. 수능까지 하루에 한 칸씩 지우기로 했는데 아직 2년이나 남았다.', place: 'desk', who: 'child', face: 'focus', run: 'write', fx: '의욕+1' },
    { t: '내가 붙이자고 한 ‘{가까운목표}’ 포스트잇이 {아이} 책상 밑에 떨어져 있었다. 뒤집어 보니 볼펜이 나오나 그어 본 자국이 가득하다.', place: 'roomDay', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이} 책상 앞에 있던 대학 포스트잇이 서랍 안쪽으로 옮겨 가 있었다. 할머니 귀에까지 들어간 뒤로 숨긴 모양이다. 비밀을 못 지킨 건 우리라서 뭐라고 할 수가 없다.', place: 'roomDay', who: 'meOnly', face: 'startled', run: 'rest', emote: '!', fx: '신뢰-1' },
  ],
  'c-grade3': [
    { t: '중간고사 끝나고 사 준 케이크의 초를 {아이}이/가 책상 서랍에 넣어 놨다. 버리자고 했더니 기말고사 때 또 쓸 거라고 못 버리게 한다.', place: 'desk', who: 'me', face: 'giggle', run: 'rest', fx: '의욕+1' },
    { t: '{아이}이/가 틀린 문제를 공책에 옮겨 적기 시작했다. 들여다보려니까 팔로 가린다. 내가 실수도 실력이라고 한 말 때문인 것 같아서 요즘은 안 본다.', place: 'desk', who: 'me', face: 'sulky', run: 'write', fx: '꾸준+1' },
    { t: '{아이}이/가 {짝}한테도 등급이 이제 다섯 개라고 설명해 줬다. {짝}은/는 참외를 깎으면서 듣더니 그럼 3등급이면 못한 거냐고 또 묻는다. 나도 가끔 헷갈린다.', place: 'kitchen', who: 'family', face: 'giggle', run: 'rest' },
  ],
  'c-may2': [
    { t: '어버이날에 {친구}이/가 준 카네이션이 시들자 {아이}이/가 자기가 버리겠다고 나섰다. 자기가 사 온 화분에는 아침마다 물을 준다. 며칠이나 갈지 모르겠다.', place: 'living', who: 'child', face: 'proud', run: 'rest' },
    { t: '어버이날이 지나고 {아이}이/가 카네이션을 사 왔다. 떨이라 싸게 샀다고 자랑한다. 반쯤 시들었는데도 {짝}이/가 좋아서 화병에 꽂아 놨다.', place: 'living', who: 'family', face: 'shy', run: 'rest', emote: '♥', fx: '신뢰+1' },
  ],
  'c-justkids': [
    { t: '{아이}이/가 ‘그냥 애들’이라던 친구 셋이 또 왔다. 저번에 내가 이름 하나를 틀렸더니, 이번에는 자기들이 종이컵에 이름을 써서 들고 있다.', place: 'kitchen', who: 'friend', face: 'giggle', run: 'talk' },
    { t: '아무것도 안 묻는 집이라고 소문이 났는지 {아이} 친구들이 일주일에 세 번 온다. 이번 달 과자값만 6만 원이다. 이름도 이제 겨우 외웠다.', place: 'store', who: 'meOnly', face: 'uneasy', run: 'walk', emote: '돈', fx: '친구+1' },
  ],
  'f-threepm': [
    { t: '회사를 그만둔 {짝}이/가 아침마다 {아이}을/를 깨운다. 보름째 한 번도 안 늦었다. 먼저 출근하면서 그걸 보면 기분이 좀 이상하다.', place: 'room', who: 'partner', face: 'sleepy', run: 'sleep', light: 'dusk' },
    { t: '빨래를 개던 {아이}이/가 {짝} 셔츠에서 도서관 대출증을 꺼냈다. {짝} 회사 근처에 도서관이 있냐고 묻기에 그렇다고 했다. 회사 그만둔 걸 숨기느라 거짓말이 자꾸 는다.', place: 'living', who: 'me', face: 'uneasy', run: 'rest', emote: '?', fx: '짜증+1' },
    { t: '{짝}은/는 이제 밤에 잘 자는데 이번에는 내가 잠을 못 잔다. 새벽 두 시에 식탁에 앉아 보험료하고 학원비를 또 더해 봤다. 아무리 더해도 똑같다.', place: 'kitchenNight', who: 'meOnly', face: 'uneasy', run: 'write', emote: '돈', light: 'night', fx: '체력-1' },
  ],
  'f-apron': [
    { t: '설거지를 같이 하면 {짝}이/가 면접 얘기를 한 마디씩 해 준다. 어제는 왜 그만뒀냐는 질문만 몇 번을 들었다고 했다. 듣기만 했는데 고맙다고 한다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', light: 'night', fx: '부부+1' },
    { t: '박 부장이 소개한 회사에서 {짝}한테 면접을 보러 오라고 했다. {짝}은/는 붙어도 누구한테 고마워해야 하냐며 떨떠름해한다. 그러면서도 셔츠는 다려 놨다.', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'talk' },
    { t: '{짝}이/가 면접에서 또 떨어졌다. 이번에는 숨기지 않고 저녁상에서 먼저 말했다. {아이}이/가 자기 계란말이를 {짝} 밥 위에 하나 올려 줬다.', place: 'dinner', who: 'partner', face: 'home', run: 'phone' },
  ],
  'c-dropout': [
    { t: '자퇴를 할지 말지 정하기로 한 날에 {아이}이/가 냉장고 달력에 빨간 동그라미를 쳐 놨다. 물을 꺼낼 때마다 그게 보여서 가슴이 답답하다.', place: 'fridge', who: 'family', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이} 성적표를 보니 지각도 결석도 없다. 학교는 다니라는 말대로 했다. 그런데 담임 선생님이 말수가 부쩍 줄었다고 써 주셔서 걱정이다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', fx: '스트레스+2' },
    { t: '담임 선생님이 방학 동안 {아이}한테 도서관 정리를 맡기셨다. 같이 하는 애가 있어서 점심도 둘이 먹는다. 저녁에 그 애 얘기를 하는데 정말 반가웠다.', w: 2, place: 'library', who: 'mate', face: 'shy', run: 'rest', fx: '스트레스-2' },
  ],
  'c-dropout2': [
    { t: '자퇴를 안 하고 학교에 남기로 한 {아이}이/가 새 급식표에서 맛있는 날 두 군데에 동그라미를 쳤다. 두 달 만에 보는 모습이다. 점심이라도 기다려진다니 다행이다.', w: 3, place: 'fridge', who: 'child', face: 'quiet', run: 'write' },
    { t: '한 학기만 더 다녀 보겠다던 {아이}이/가 새 교과서에 이름을 안 써 놨다. 아직 자퇴할 마음이 남았나 싶어 걱정인데, {짝}이/가 이름을 쓰라고 하려는 걸 내가 말렸다.', w: 3, place: 'desk', who: 'family', face: 'quiet', run: 'rest', emote: '...', fx: '짜증+1' },
  ],
  'f-newcard': [
    { t: '연금을 다시 넣었더니 예순다섯부터 한 달에 61만 원을 받는다고 안내문이 왔다. 그걸로는 모자라겠지만 그래도 다시 넣길 잘했다.', place: 'kitchenNight', who: 'couple', face: 'home', run: 'write', emote: '돈' },
    { t: '뒤축을 새로 간 구두로 출근한 {짝}이/가 뒤꿈치에 물집이 잡혀서 왔다. 반창고를 붙이고 다음 날에도 그 구두를 신고 나갔다.', place: 'door', who: 'couple', face: 'home', run: 'walk' },
    { t: '{짝}의 두 번째 월급날, {아이}이/가 이번에는 제대로 외식을 하자며 식당 이름을 세 개 적어 왔다. 제일 싼 데가 갈빗집이라 다음 달로 미뤘다.', w: 4, place: 'living', who: 'family', face: 'cheer', run: 'talk', emote: '♪' },
  ],
  // ── 고2 ──
  'f-culinary': [
    { t: '{아이}이/가 요즘 {단짝} 얘기를 자주 한다. {단짝}이/가 요리 학교로 가면 이제 밥 먹으러도 못 오냐고 나한테 묻는다. 나도 모르니까 직접 물어보라고 했다.', place: 'desk', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{단짝}이/가 요리 학교 첫날이라고 하얀 앞치마를 입은 사진을 보냈다. {아이}은/는 잘 어울린다면서도 그날 저녁 제육볶음을 반쯤 남겼다.', w: 4, place: 'dinner', who: 'child', face: 'quiet', run: 'phone' },
    { t: '{아이}이/가 요즘 이어폰을 한쪽만 끼고 다닌다. {단짝}이/가 하는 말을 두 번이나 못 듣고 지나친 뒤로 그런다.', place: 'wayHome', who: 'child', face: 'quiet', run: 'walk', fx: '스스로+1' },
  ],
  'd-myplan': [
    { t: '공부하라는 말을 하루 한 번만 하기로 약속했더니 저녁마다 입이 근질근질하다. 대신 과일을 깎아 들고 들어가 보는데 {아이}도 왜 왔는지 다 안다.', place: 'living', who: 'me', face: 'home', run: 'talk' },
    { t: '밤 한 시에 설거지를 하고 있으니 {아이}이/가 “{나}은/는 왜 안 자?” 하고 한 소리 했다. 애한테만 자라고 할 수가 없어서 나머지는 두고 들어가서 잤다.', place: 'kitchenNight', who: 'me', face: 'proud', run: 'talk', light: 'night', fx: '체력+1' },
    { t: '{아이} 계획표에 내가 빨간 펜으로 써 넣은 토요일 공부를 {아이}은/는 한 번도 안 했다. 왜 안 하냐고 했더니 그건 {나}이/가 쓴 거란다. 토요일은 그냥 쉬게 뒀다.', place: 'fridge', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '...' },
  ],
  'd-bet': [
    { t: '저녁을 먹는데 담임 선생님이 전화하셨다. 학교 시험은 버리고 수능만 본다던 {아이}이/가 수행평가도 안 냈다고 한다. 본인은 당당한데 {짝}도 나도 밥이 안 넘어갔다.', place: 'dinner', who: 'family', face: 'proud', run: 'rest', fx: '짜증+1' },
    { t: '기말고사까지만 보고 학교 시험은 버리겠다던 {아이}이/가 내신 문제집을 사 달라고 했다. 서점에 데려갔더니 제일 두꺼운 걸 집길래 얼른 계산했다.', place: 'library', who: 'me', face: 'focus', run: 'walk', fx: '꾸준+1' },
    { t: '모의고사 얘기만 나오면 {아이}이/가 어차피 재수생은 안 본 시험이라며 시큰둥하다. 내가 했던 말 그대로다. 괜히 애 기를 꺾어 놨다.', w: 3, place: 'dinner', who: 'me', face: 'quiet', run: 'talk', emote: '...', fx: '의욕-1' },
  ],
  'd-trip': [
    { t: '수학여행 갈 때 산 새 옷이 옷장에 비닐째 걸려 있다. 놀이공원에서 신는다던 운동화는 편의점 갈 때 신는다. 볼 때마다 돈이 아깝다.', place: 'roomDay', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '돈' },
    {
      t: '수학여행이 끝나고도 {아이}이/가 짝꿍이랑 옷을 바꿔 입고 다닌다. 빨래를 개다 보니 누구 옷인지 모르는 게 세 벌이나 돼서 월요일에 한꺼번에 들려 보냈다.',
      place: 'living', who: 'me', face: 'giggle', run: 'rest',
      slip: { t: '{아이}이/가 수학여행 때 빌린 바람막이에 얼룩이 있어서 새로 사 줬더니, 짝꿍 어머니가 원래 있던 얼룩이라며 또 한 벌을 보내셨다. 서로 미안하다고만 했다.', place: 'door', who: 'me', face: 'startled', run: 'rest', emote: '!' },
    },
    { t: '지갑을 두고 장을 보러 가서 {아이}한테 돈을 빌렸다. 수학여행비를 아껴서 남긴 그 돈이다. 언제 갚을 거냐고 날마다 물어본다.', place: 'store', who: 'me', face: 'proud', run: 'talk', emote: '돈' },
  ],
  'd-chuseok': [
    { t: '할머니가 동그랑땡을 한 상자 보내셨다. 전화로 {아이}이/가 하고 싶다던 게 뭔지 또 물으시는데, 나도 아직 못 들었다고 말씀드렸다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'rest', emote: '!' },
    { t: '작은아버지가 사촌이 보던 문제집을 한 상자 보내셨다. 추석에 내가 부러워한 걸 기억하신 거다. {아이}은/는 뜯지도 않고 방 앞에 그대로 뒀다. 전화드릴 때는 잘 풀고 있다고 했다.', place: 'desk', who: 'child', face: 'sulky', run: 'rest', emote: '욱', fx: '스트레스+1' },
    { t: '추석에 둘이 나갔다 온 뒤로 {아이}이/가 편의점 앞에 앉으면 이 얘기 저 얘기 한다. 오늘은 중간고사 못 본 얘기를 먼저 꺼내길래 식혜나 하나 더 사 줬다.', place: 'store', who: 'me', face: 'quiet', run: 'talk', light: 'dusk', fx: '신뢰+1' },
  ],
  'd-winter': [
    { t: '기숙 학원에서 준비물 목록이 왔다. 이불에 귀마개, 소리 안 나는 시계까지 한 상자다. 마트를 두 번 돌고 나니 정말 보내는구나 싶어 허전하다.', place: 'room', who: 'me', face: 'quiet', run: 'rest' },
    { t: '회의가 끝나자마자 복도에 나가 윈터스쿨(겨울방학 학원)에 전화했다. 50번이던 우리 대기 번호가 이제 21번이란다. 방학 전에 차례가 올지 모르겠다.', place: 'office', who: 'meOnly', face: 'startled', run: 'phone', emote: '땀' },
    { t: '반장 엄마가 단톡방에 기숙 학원 책상 사진을 올렸다. {짝}이/가 우리 22만 원짜리 독서실 책상을 찍어 와서 나란히 놓더니 똑같다고 한다.', place: 'chat', who: 'couple', face: 'home', run: 'phone' },
  ],
  'f-autopay': [
    { t: '헬스장을 해지했더니 날마다 돌아오라고 문자가 온다. 열한 달 동안 안 갈 때는 연락 한 번 없더니 얄밉다.', place: 'office', who: 'meOnly', face: 'home', run: 'phone' },
    { t: '{짝}이/가 몰래 보는 오늘의 운세 앱 값이 만 2천 원으로 올랐다. 나 몰래 카드 명세서를 얼른 덮는데, 나도 아침마다 보고 있어서 모르는 척했다.', place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'rest', emote: '돈' },
    { t: '헬스장 사물함을 비웠더니 상표도 안 뗀 수건이 네 장 나왔다. 당분간 수건은 안 사도 되겠는데 열한 달 치 회비를 생각하니 속이 쓰리다.', place: 'living', who: 'couple', face: 'giggle', run: 'rest' },
  ],
  'd-gosam': [
    { t: '일요일 저녁은 꼭 셋이 먹고 빠지면 벌금 만 원이다. {짝}이/가 벌금이 아깝다고 숨이 턱까지 차게 뛰어왔다. 덕분에 이번 주는 셋이 다 같이 먹었다.', place: 'door', who: 'family', face: 'giggle', run: 'walk', emote: '땀', light: 'dusk' },
    { t: '등산 모임을 그만둔 {짝}이/가 토요일 새벽마다 깨서 거실을 왔다 갔다 한다. {아이}이/가 잠 좀 자게 그냥 다녀오라고 한다. 나도 같은 생각이다.', place: 'hallway', who: 'partner', face: 'sleepy', run: 'walk', light: 'dusk' },
    { t: '목요일 밤은 셋이 예능을 보기로 약속한 날인데 하필 성적표가 나왔다. 분위기는 안 좋았지만 성적 얘기는 안 하고 끝까지 같이 봤다.', place: 'living', who: 'family', face: 'uneasy', run: 'rest', emote: '...', light: 'night', fx: '스트레스-1' },
  ],
  'd-winter-call': [
    { t: '겨울방학 내내 다니는 학원(윈터스쿨) 버스가 아침 일곱 시 이십 분에 온다. {아이}은/는 타자마자 눈을 감는다. 방학인데 더 못 자게 하는 것 같아 볼 때마다 짠하다.', place: 'street', who: 'child', face: 'sleepy', run: 'ride', light: 'dusk', fx: '스트레스+1' },
    { t: '우리가 안 보낸 윈터스쿨 급식 사진을 반장 엄마가 날마다 올린다. 그 시간에 {아이}은/는 이제 일어나 시리얼을 먹는다. 볼 때마다 속이 쓰리다.', place: 'kitchen', who: 'me', face: 'home', run: 'phone', fx: '짜증+1' },
    {
      t: '방학인데 아침 여덟 시마다 {아이}을/를 깨우느라 소리를 질렀더니 옆집 할아버지가 무슨 일 있냐고 물으신다. 창피해서 이제는 방에 들어가서 깨운다.',
      place: 'door', who: 'upstairs', face: 'startled', run: 'talk', emote: '!',
      slip: { t: '자리를 놓친 윈터스쿨에서 또 전화가 와서 {아이}이/가 얼른 받았는데 내년 설명회 안내였다. 할 수 없다더니 속으로는 기다렸나 보다. 그때 그냥 먼저 결제할 걸 그랬다.', place: 'living', who: 'me', face: 'startled', run: 'phone', emote: '!' },
    },
  ],
  // ── 고3 ──
  'd-record': [
    { t: '남의 발표가 잘못 적혔던 생기부가 고쳐졌다. {아이}이/가 자기 발표가 적힌 칸을 찍어서 할머니한테 보냈다. 글씨가 작아서 안 보인다고 하셔서 내가 전화로 읽어 드렸다.', place: 'living', who: 'child', face: 'proud', run: 'phone', fx: '의욕+1' },
    { t: '남의 발표가 적혔던 생기부를 고친 뒤로 {아이}이/가 {짝}하고 나를 앉혀 놓고 면접 연습을 한다. 진짜로 자기가 한 발표라 제법 술술 말한다.', place: 'living', who: 'family', face: 'focus', run: 'talk', emote: '땀' },
    { t: '생기부에 잘못 적힌 남의 발표를 {아이}이/가 한 줄 알고 자랑했더니 {이웃} 엄마가 좀 보여 달란다. 사실대로는 못 말하고 찾아본다고만 했다.', place: 'street', who: 'moms', face: 'uneasy', run: 'talk', emote: '땀', fx: '짜증+1' },
  ],
  'd-chonghoe': [
    { t: '총회 때 옆자리에 앉았던 아버지를 마트에서 만났다. 그 집 애도 3월 모의고사를 망쳤다고 한다. 우리만 그런 게 아니라 조금 위로가 됐다.', place: 'store', who: 'neighborDad', face: 'home', run: 'talk' },
    { t: '총회에서 받아 적은 여덟 장을 정리하는데 {아이}이/가 옆에 와서 그날 답장은 왜 안 했냐고 또 그런다. 어지간히 서운했나 보다.', place: 'paper', who: 'me', face: 'sulky', run: 'write' },
    { t: '{아이} 방을 치우다가 학교에 두고 왔다던 3월 시험지를 봤다. 틀린 문제를 혼자 다시 풀어 놨다. 아는 척하고 싶은 걸 참고 도로 넣어 뒀다.', place: 'roomDay', who: 'meOnly', face: 'quiet', run: 'rest' },
  ],
  'd-cherry': [
    {
      t: '{아이} 휴대폰 바탕 화면이 중간고사 전에 나랑 걸으면서 찍은 벚꽃 사진이다. 내 엄지까지 나와 있다. 시험은 망했다는데 그날 같이 걷길 잘했다.',
      w: 4, place: 'wayHome', who: 'me', face: 'quiet', run: 'phone', fx: '신뢰+1',
      slip: { t: '벚꽃 보다가 떼인 주차 딱지를 냈다. 일찍 내면 20퍼센트 깎아 준다길래 부랴부랴 냈다. 다음부터는 주차장에 대고 걸어야겠다.', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '돈' },
    },
    { t: '시험이 끝나고 약속대로 벚나무 길에 갔다. 꽃은 다 졌고 {아이}은/는 벤치에 눕자마자 잠들었다. 얼마나 피곤했으면 싶어서 20분을 그냥 뒀다.', w: 4, place: 'wayHome', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'day', fx: '스트레스-1' },
    { t: '{아이} 필통을 치워 주다가 마른 벚꽃잎을 버리려니까 {아이}이/가 그냥 두라고 소리쳤다. 떨어질 때 손으로 잡은 거라 수능 날까지 갖고 있으면 붙는단다.', place: 'desk', who: 'me', face: 'startled', run: 'rest', emote: '!', fx: '의욕+1' },
  ],
  'f-formal': [
    { t: '{아이}이/가 금요일마다 {단짝}네 가게에 치킨을 받으러 간다. 어제는 안 시켰는데도 갔다가 먹고 들어왔다. 고3이라도 그 정도는 놔두려고 한다.', place: 'street', who: 'friend', face: 'giggle', run: 'walk', light: 'night', fx: '친구+1' },
    { t: '{단짝}네 가게에서 치킨을 시킬 때마다 딸려 온 무가 여섯 통이나 남아 있다. {아이}이/가 {단짝}한테 잘 먹었다고 존댓말로 문자를 썼다가 안 보냈다. 많이 서먹해졌다.', place: 'fridge', who: 'child', face: 'quiet', run: 'phone', emote: '...' },
    { t: '{아이}이/가 {단짝}한테 보낸 ‘야’에 ‘왜’라고 답이 왔다. 별말도 아닌데 그 뒤로 문자가 가끔 오간다. 답이 올 때마다 {아이} 얼굴이 밝아진다.', place: 'room', who: 'child', face: 'shy', run: 'phone', emote: '♥' },
  ],
  'd-checkup': [
    { t: '높게 나왔던 갑상선 수치가 한 달 만에 내려갔다. 수요일마다 일찍 잤다고 했더니, 의사 선생님이 다른 요일도 그렇게 자라고 하신다.', w: 4, place: 'hospital', who: 'couple', face: 'home', run: 'talk', fx: '체력+1' },
    { t: '갑상선 검사를 다시 했는데 먹는 약이 한 알 늘었다. 의사 선생님이 잠은 몇 시간 자냐고 물으시는데 {짝}도 나도 대답을 못 했다. 이제는 정말 자야겠다.', w: 4, place: 'hospital', who: 'couple', face: 'uneasy', run: 'rest', emote: '...', fx: '체력-1' },
  ],
  'f-gram': [
    { t: '{단짝}이/가 우리 집 제육볶음에는 간장이 38그램 들어간다고 재 줬다. 그대로 넣었더니 뭔가 싱겁다. 나는 그냥 하던 대로 눈대중으로 하기로 했다.', place: 'dinner', who: 'family', face: 'giggle', run: 'rest' },
    { t: '답장이 늦는다고 {단짝}이랑/랑 싸운 뒤로 {아이}이/가 문자에 그날그날 답을 한다. 어제는 열두 시까지 했다. 친한 건 좋은데 고3이라 걱정도 된다.', place: 'desk', who: 'child', face: 'giggle', run: 'phone', light: 'night', fx: '집중-1' },
    { t: '{단짝}이/가 요리 학교 시험 연습으로 만든 제육볶음을 문 앞에 두고 그냥 갔다. {아이}이/가 뛰어나갔다가 못 만나고 와서는 저녁 내내 시무룩했다.', place: 'door', who: 'child', face: 'startled', run: 'walk', fx: '친구-1' },
  ],
  'd-consult': [
    { t: '원서 마감이 다가오자 80만 원 받은 상담사가 추가 상담은 30만 원이라고 문자를 보냈다. 솔직히 흔들렸는데 {짝}이/가 옆에서 보고는 말도 꺼내지 말라고 했다.', place: 'living', who: 'couple', face: 'uneasy', run: 'phone', emote: '돈' },
    { t: '무료 상담에서 처음 듣는 대학 이름을 하나 받아 왔다. {아이}이/가 밤마다 그 학교를 찾아본다. 기숙사 사진까지 저장해 놨다. 표정이 많이 밝아졌다.', w: 3, place: 'desk', who: 'child', face: 'focus', run: 'rest', light: 'night', fx: '의욕+1' },
    { t: '새벽 한 시에 반장 엄마가 80만 원짜리 입시 상담을 취소했다고 톡을 보냈다. 둘 다 잠이 안 와서 세 시까지 원서 얘기를 하다가 다음 날 회의에서 졸았다.', place: 'chat', who: 'meOnly', face: 'sleepy', run: 'phone', light: 'night', fx: '체력-1' },
  ],
  'd-laundry': [
    {
      t: '{아이}이/가 원서 얘기는 {짝}한테 직접 하겠다더니 4일째 말을 못 꺼낸다. 욕실 앞까지 따라갔다가 그냥 돌아온다. 보고 있는 내가 다 답답하다.',
      w: 1, if: (s) => month(s) === 9 && s.week < 3, place: 'hallway', who: 'me', face: 'uneasy', run: 'rest', emote: '땀',
      slip: { t: '{아이}이/가 가고 싶다는 과 때문에 한바탕한 뒤로 {짝}이/가 그 과를 몰래 찾아본다. 검색한 걸 안 지워서 알았다. {아이}한테는 말을 꺼내려다 만다.', place: 'screen', who: 'partnerOnly', face: 'quiet', run: 'rest', light: 'night' },
    },
    { t: '교복을 직접 빨겠다고 해서 맡겼더니 {아이}이/가 세제를 반 통이나 부었다. 욕실 바닥까지 거품이 넘쳤다. 주머니는 먼저 뒤졌다고 동전을 보여 준다.', place: 'hallway', who: 'me', face: 'startled', run: 'rest', emote: '땀', fx: '스스로+1' },
    { t: '{짝}이/가 검은 티셔츠에 붙은 흰 가루를 떼면서 뭘 같이 빨았냐고 투덜댔다. 그게 {아이} 성적표라는 건 나랑 {아이}만 안다.', place: 'living', who: 'family', face: 'giggle', run: 'rest' },
  ],
  'd-chuseok-again': [
    { t: '휴학한 사촌이 {아이}한테 안대를 보내 줬다. {아이}은/는 점심시간마다 그걸 쓰고 엎드려 잔다. 작은아버지는 추석에 둘이 공부 얘기를 한 줄로만 아신다.', place: 'classroom', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz' },
    { t: '휴학한 사촌이 나한테 문자를 보냈다. ‘저 다음 주부터 빵집에서 일해요. 아빠한테는 비밀이요.’ {짝}한테는 말해도 되나 3일째 고민 중이다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀', fx: '짜증+1' },
    { t: '밤에 {아이}이/가 사촌이랑 통화하다가 나를 보고 끊었다. 무슨 얘기냐고 물어도 됐다고만 한다. 추석날 사촌이랑 얘기하는데 공부하라고 부른 게 아직도 서운한 것 같다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'phone', emote: '...', light: 'night', fx: '신뢰-1' },
  ],
  'd-until': [
    { t: '{아이}이/가 달력 수능 날에 데려다줄 사람과 데리러 올 사람을 따로 적어 놨다. {짝}이/가 보더니 둘이 같이 가겠다고 고쳐 썼다.', if: (s) => !s.sat, place: 'paper', who: 'family', face: 'quiet', run: 'write' },
    { t: '저녁을 먹던 {아이}이/가 수능 끝나고 셋이 가기로 한 여행은 안 가도 된다고 했다. 왜냐고 물으니 “그냥” 하고 들어갔다. {짝}과/와 나는 서로 쳐다보기만 했다.', if: (s) => !s.sat, place: 'dinner', who: 'family', face: 'quiet', run: 'talk', emote: '...', fx: '스트레스+2' },
    { t: '가족센터 상담실에서 50분 동안 {짝}과/와 번갈아 얘기했다. 바빠서 싸울 시간도 없다고 했는데 막상 앉으니 할 말이 많았다. 다음에도 가 보려고 한다.', w: 3, if: (s) => !s.sat, place: 'counsel', who: 'couple', face: 'quiet', run: 'talk', fx: '부부+1' },
  ],
  'e-eve': [
    { t: '수능 날 쓴 보온통에 {아이}이/가 동전을 모은다. 전날 밤 냉장고 밑에 들어간 뚜껑을 셋이 엎드려서 꺼낸 얘기를 아직도 한다.', place: 'desk', who: 'child', face: 'home', run: 'rest' },
    { t: '토요일 열한 시에 깨우러 갔더니 {아이}이/가 일어나기 싫어서 코를 골며 자는 척한다. 수능도 끝났는데 더 자라고 이불을 덮어 줬다.', place: 'roomDay', who: 'child', face: 'giggle', run: 'sleep', emote: 'zzz' },
    { t: '수능 날 {아이}이/가 안 가져간 새 보온통은 이제 {짝}이/가 쓴다. 점심에 뚜껑이 안 열려서 국을 그대로 들고 왔고, 저녁에 {아이}이/가 매달려서 열었다.', place: 'kitchen', who: 'family', face: 'giggle', run: 'rest', emote: '!' },
  ],
  'e-until': [
    { t: '싸울 일이 생겨서 {짝}과/와 밖에 나가려는데 {아이}이/가 “춥다, 목도리 하고 가” 했다. 둘 다 웃어 버려서 그날은 안 싸웠다.', place: 'door', who: 'family', face: 'home', run: 'walk', light: 'night' },
    { t: '{아이}은/는 집에 오면 우리 둘 얼굴부터 살핀다. 어제는 {짝}하고 양파를 까다가 눈물이 났는데 싸운 거냐고 물었다. 아니라고 몇 번을 말해 줬다.', place: 'kitchenNight', who: 'family', face: 'uneasy', run: 'rest', emote: '?' },
    { t: '{아이}이/가 저녁을 먹고 들어온다고 문자를 보냈다. 이번 주에 네 번째다. {짝}과/와 둘이 먹으니 할 말도 없어서 텔레비전만 봤다.', place: 'dinner', who: 'couple', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1' },
  ],
})
