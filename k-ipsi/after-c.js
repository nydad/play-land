'use strict'
// 그 뒤(셋째 묶음). 고비(h-)와 c·d·e·f·u·z 이야기에서 고른 일이 두세 주 뒤 한 줄로 돌아온다. 규격은 affairs.js 위쪽 주석에 있다.
// 한 달 안에 뒷이야기가 오는 보기는 null 이다. 한 집에 두 번 오는 고비는 두 번째 줄을 따로 둔다(s.count).
Object.assign(afterBook, {
  // ── 몇 번이고 오는 고비 ──
  'h-flu': [
    {
      t: (s) =>
        s.count['h-flu'] > 1
          ? '아파서 또 쉬었더니 올해 연차가 두 개 남았다. {아이}이/가 달력에서 연말까지 빨간 줄을 그었다. “여기 안에서는 아프지 마.”'
          : '수액을 맞고 다 나았는데 {아이}은/는 아직도 자기 전에 내 이마를 한 번 짚고 간다. 손이 차서 그때마다 잠이 깬다. 자는 척하고 있다.',
      place: 'living', who: 'me', face: 'home', run: 'rest', light: 'night', fx: '신뢰+1',
    },
    {
      t: (s) =>
        s.count['h-flu'] > 1
          ? '해열제로 버티면서 쓴 보고서가 통과됐다. 오늘 다시 읽어 보니 똑같은 문장이 두 번 있다. 아무도 못 본 모양이다. 나도 쓴 기억이 없다.'
          : '해열제를 먹고 출근한 지 보름이 지났는데 기침이 안 떨어진다. 회의 때 박 부장이 의자를 한 칸 옆으로 옮겼다. 후배는 마스크를 밀어 줬다.',
      place: 'office', who: 'boss', face: 'uneasy', run: 'rest', emote: '땀', fx: '체력-1',
    },
    {
      t: (s) =>
        s.count['h-flu'] > 1
          ? '할머니가 저녁마다 전화해서 열부터 물으신다. 다 나은 지 보름째다. 내가 안 받으면 {짝}한테 거신다. {짝}은/는 “36도 5부요” 하고 받는다.'
          : '할머니가 다녀가신 뒤로 부엌 가위를 못 찾겠다. {짝}이/가 전화로 여쭤봤다. 냉장고 옆 서랍 맨 밑에, 키친타월에 싸여 있었다. 칼도 거기 있었다.',
      place: 'kitchen', who: 'couple', face: 'uneasy', run: 'walk', emote: '?',
    },
  ],
  'h-yell': [
    {
      t: (s) =>
        s.count['h-yell'] > 1
          ? '또 소리를 지를까 봐 현관 앞에서 숨을 고르고 들어간다. 오늘은 {아이}이/가 문 안쪽에 서 있었다. “숨소리 다 들려. 회사에서 무슨 일 있었지?”'
          : '내가 소리 지르고 사과한 날부터 {아이}이/가 저녁마다 묻는다. “오늘은 회사 괜찮았어?” 괜찮다고 했다. {아이}이/가 내 얼굴을 조금 더 봤다.',
      place: 'door', who: 'me', face: 'home', run: 'talk', light: 'dusk',
    },
    {
      t: (s) =>
        s.count['h-yell'] > 1
          ? '또 잔소리를 한 뒤로 {아이} 방이 깨끗하다. 떨어진 연필을 줍다가 침대 밑을 봤다. 옷이 한 무더기 밀어 넣어져 있었다. 못 본 척하고 나왔다.'
          : '내가 잔소리한 뒤로 {아이} 책상이 보름째 반듯하다. 칭찬하러 들어갔더니 {아이}이/가 의자에서 벌떡 일어났다. “왜? 나 또 뭐 잘못했어?”',
      place: 'roomDay', who: 'me', face: 'startled', run: 'rest', emote: '!', fx: '신뢰-1',
    },
    {
      t: (s) =>
        s.count['h-yell'] > 1
          ? '지난번에 화나서 앉아 있던 화단 턱에 {이웃} 아빠가 먼저 와 있었다. 캔 커피 하나를 옆자리에 놓아 줬다. 오늘은 화가 안 났는데도 앉았다.'
          : '화가 나서 걷던 길을 요즘은 그냥도 걷는다. 운동화를 신으면 {아이}이/가 방에서 묻는다. “또 화났어?” 아니라고 해도 창문으로 내다본다.',
      place: 'street', who: 'meOnly', face: 'quiet', run: 'walk', light: 'night',
    },
  ],
  'h-silent': [
    {
      t: (s) =>
        s.count['h-silent'] > 1
          ? '{아이}이/가 달력에 ‘먼저 사과한 사람’ 칸을 만들었다. 내 이름만 있다. {짝}이/가 들여다보더니 볼펜을 달래서 다음 줄에 자기 이름을 미리 적었다.'
          : '우리 대신 말을 전해 주던 {아이}이/가 심부름값 장부를 안 버린다. {짝}이/가 그건 왜 두냐고 물었다. “또 싸우면 이어서 적으려고.”',
      place: 'living', who: 'family', face: 'home', run: 'write', fx: '부부+1',
    },
    {
      t: (s) =>
        s.count['h-silent'] > 1
          ? '{아이}한테 밥 먹으라고 했다. {아이}은/는 앞에 있는 나를 두고 {짝}한테 말했다. “지금 간다고 전해 줘.” 우리가 시키던 말투 그대로였다.'
          : '{아이}이/가 말을 안 전해 주니 {짝}하고 나는 냉장고에 종이를 붙인다. ‘간장 떨어짐.’ 그 밑에 ‘알아.’ 이틀 동안 나눈 말이 그게 다다.',
      place: 'kitchen', who: 'family', face: 'quiet', run: 'rest', emote: '...', fx: '부부-1',
    },
    {
      t: (s) =>
        s.count['h-silent'] > 1
          ? '{아이}을/를 시켜서 사과한 지 보름이다. 설거지하던 {짝}이/가 말했다. “생각해 보니까 당신 입으로는 못 들었어.” {아이}도 옆에서 고개를 끄덕였다.'
          : '저녁을 차려 준 {짝}한테 고맙다고 하려는데 {아이}이/가 손을 내밀었다. “전해 줘? 천 원.” 지난번 사과도 {아이}이/가 전했다. 이번에는 내가 말했다.',
      place: 'kitchenNight', who: 'family', face: 'uneasy', run: 'talk',
    },
  ],
  'h-fight': [
    {
      t: (s) =>
        s.count['h-fight'] > 1
          ? '애가 듣는다고 덮은 얘기가 설거지하다 또 나왔다. {짝}이/가 수세미를 든 채 말했다. “이건 애 없을 때 해.” 그런데 애가 없는 날이 없다.'
          : '{짝}과/와 목소리가 커지려고 하면 둘 다 {아이} 방 쪽을 본다. 어제는 노랫소리가 안 났다. 듣고 있는 것 같아서 둘 다 입을 다물었다.',
      place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...',
    },
    {
      t: (s) =>
        s.count['h-fight'] > 1
          ? '새벽까지 싸운 뒤로 {짝}이/가 저녁마다 카드값을 한 줄씩 적어 온다. “오늘은 이것만 얘기하자.” 그 한 줄을 얘기하는 데 한 시간이 걸린다.'
          : '새벽까지 싸우다 들은 말 하나가 안 잊힌다. {짝}도 그런 게 있는지, 요즘은 내가 부르면 한 박자 늦게 대답한다. 밥은 같이 먹는다.',
      place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'rest', fx: '부부-1',
      slip: { t: '싸운 날 밤에 한 심한 말을 둘 다 다시 꺼내지 않는다. 밥상에서 {짝}이/가 소금을 달라고 할 때 나를 안 본다. {아이}이/가 소금을 건네준다.', place: 'dinner', who: 'family', face: 'quiet', run: 'rest', emote: '...', fx: '스트레스+2' },
    },
    {
      t: (s) =>
        s.count['h-fight'] > 1
          ? '요즘은 싸울 일이 생기면 {짝}과/와 나가서 걷는다. 종아리가 당겨서 서로 파스를 붙여 줬다. {짝}이/가 꾹 누르며 말했다. “나 아직 다 안 풀렸어.”'
          : '{짝}이/가 저녁을 먹다 말고 운동화를 신었다. “나가서 얘기해.” {아이}이/가 물었다. “또 걸으면서 싸워? 올 때 식빵 좀.” 식빵은 사 왔다.',
      place: 'living', who: 'couple', face: 'home', run: 'walk',
    },
  ],
  'h-minus': [
    {
      t: (s) =>
        s.count['h-minus'] > 1
          ? '통장을 같이 본 뒤로 일요일 밤마다 {짝}과/와 잔액을 확인한다. 지난주보다 4천 원이 늘었다. {짝}이/가 달력에 ‘+4,000’이라고 적었다.'
          : '팔려고 내놓은 {짝} 골프채에 문자가 왔다. ‘반값에 안 되나요?’ {짝}이/가 답을 세 번 썼다 지우더니 휴대폰을 나한테 줬다. “당신이 해.”',
      place: 'living', who: 'couple', face: 'quiet', run: 'phone', emote: '돈', light: 'night',
    },
    {
      t: (s) =>
        s.count['h-minus'] > 1
          ? '은행에서 문자가 왔다. ‘우수 고객님, 한도가 올랐습니다.’ 500만 원을 빌린 지 보름 만이다. {짝}이/가 옆에서 읽었다. “뭐가 우수한 건데?”'
          : '빌린 500만 원의 첫 이자가 나갔다. {짝}이/가 통장을 보다가 물었다. “이 2만 얼마는 뭐야?” 내일 말해 준다고 했다. {짝}은/는 더 안 물었다.',
      place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'rest', emote: '땀', fx: '부부-1',
    },
    {
      t: (s) =>
        s.count['h-minus'] > 1
          ? '토요일 새벽마다 상자를 나르는 내 장갑을 {아이}이/가 빨아 널었다. 손가락 끝이 다 해져 있었다. 빨래집게가 손가락마다 하나씩, 열 개다.'
          : '토요일 새벽 일을 마치고 소파에 누웠다가 눈을 뜨니 점심때다. {아이}이/가 차려 놓은 시리얼이 우유에 다 불어 있었다. {아이}은/는 나가고 없다.',
      place: 'living', who: 'meOnly', face: 'sleepy', run: 'sleep', emote: 'zzz', fx: '체력-1',
    },
  ],
  'h-broke': [
    { t: '방을 줄인 뒤로 거실 책장 뒤가 우리 방이다. 밤에 {짝}이/가 “그거 얼마예요” 하고 잠꼬대를 했다. 아침에 {아이}이/가 물었다. “또 이사 가?”', place: 'living', who: 'child', face: 'quiet', run: 'rest', emote: '?' },
    {
      t: (s) =>
        s.count['h-broke'] > 1
          ? '셋이 같이 앉는 시간은 일요일 밤뿐이다. {아이}이/가 한 주 동안 있었던 일을 몰아서 말했다. 듣다가 {짝}도 나도 잠들었다. {아이}이/가 불을 껐다.'
          : '주말 일을 마치고 셋이 모이면 일요일 밤 아홉 시다. {짝}은/는 앉자마자 졸고, 나는 {아이}한테 반찬을 덜어 주다가 물었다. “봉투 필요하세요?”',
      place: 'dinner', who: 'family', face: 'sleepy', run: 'doze', light: 'night', fx: '신뢰-1',
    },
    {
      t: (s) =>
        s.count['h-broke'] > 1
          ? '가계부 끝줄에 {아이}이/가 ‘남은 돈 3,200원’이라고 썼다. 천 원짜리 아이스크림 셋이면 200원이 남는다. 셋이 거실 불을 끄고 사러 나갔다.'
          : '미용실 값을 지운 뒤로 머리는 {짝}이/가 자른다. 내 뒤통수가 이제 좀 자랐다. 이번 일요일은 {아이} 차례다. {아이}은/는 어제부터 모자를 안 벗는다.',
      place: 'living', who: 'family', face: 'uneasy', run: 'rest',
    },
  ],
  // ── 부부와 집 ──
  'h-separate': [
    { t: '{짝}을/를 데려온 지 보름이다. 싸 갔던 가방을 옷장 맨 위 칸에 올렸다. 의자를 잡아 주던 {아이}이/가 물었다. “거기면 꺼내기 힘들지?”', place: 'living', who: 'family', face: 'quiet', run: 'rest', fx: '스트레스-2' },
    null,
    null,
  ],
  'h-shoes': [
    { t: '집안일을 다 맡은 지 보름, 이번에는 내가 현관에서 신발도 못 벗고 앉았다. {짝}이/가 벗겨 주고 세탁기를 돌리러 갔다. “이제 반씩 해.”', place: 'door', who: 'couple', face: 'sleepy', run: 'rest', emote: 'zzz', light: 'night', fx: '체력-1 부부+1' },
    { t: '집안일을 도와주시는 분이 오는 한 달이 끝났다. 싱크대에 그릇이 이틀 치 쌓였다. {짝}이/가 고무장갑을 끼다가 물었다. “한 달만 더 부를까?”', w: 5, place: 'kitchen', who: 'couple', face: 'uneasy', run: 'rest', emote: '돈' },
    { t: '{짝}이/가 이제 현관에 안 앉는다. 대신 차에서 안 내린다. 창밖을 보니 우리 차에 실내등이 켜져 있다. 벌써 삼십 분째다.', place: 'carsNight', who: 'partnerOnly', face: 'quiet', run: 'rest', emote: '...', light: 'night', fx: '부부-1' },
  ],
  'h-us-3': [
    { t: '아침에 {짝}이/가 등 뒤에서 뭐라고 했다. “응” 하고 나가려다 돌아가서 다시 물었다. 두부 사 오라는 말이었다. 수술 얘기도 그렇게 흘려들었다.', place: 'door', who: 'couple', face: 'startled', run: 'talk', fx: '부부+1' },
    { t: '담임 선생님이 {아이} 조퇴 일로 전화하셨다. {아이}이/가 전화기를 나 말고 {짝}한테 줬다. “{다른부모}이/가 다 아니까.” 사인은 두 번 다 내가 했다.', place: 'living', who: 'family', face: 'quiet', run: 'phone', emote: '...', fx: '신뢰-1' },
    { t: '{짝}이/가 아침부터 저녁에 뭐 먹을 거냐고 세 번 물었다. 무서우면 그런다는 걸 나도 이제 안다. 숟가락을 놓고 물었다. “무슨 일 있어?”', place: 'kitchen', who: 'family', face: 'startled', run: 'talk', emote: '?' },
  ],
  'h-grandma': [
    { t: '할머니가 전화하셨다. “치킨은 시켜 먹었냐?” 주신 300만 원은 카드값으로 다 나갔다. 나는 잘 먹었다고 했다. 옆에서 {아이}이/가 나를 봤다.', place: 'living', who: 'me', face: 'quiet', run: 'phone', emote: '땀', fx: '짜증+1' },
    { t: '할머니가 치과에서 찍은 사진을 보내셨다. 내가 서랍에 도로 넣고 온 돈으로 임플란트를 하신다. 볼이 부었는데 손가락으로 브이를 하고 계신다.', place: 'clinic', who: 'grandma', face: 'home', run: 'rest', fx: '짜증-1' },
  ],
  'h-ring': [
    { t: '안 팔고 남긴 돌반지 하나를 {아이}이/가 겨울 양말 속에 숨겼다. “도둑은 양말은 안 뒤지잖아.” 사흘 뒤에 내가 그 양말을 세탁기에 돌렸다.', place: 'room', who: 'me', face: 'startled', run: 'walk', emote: '!' },
    { t: '건강검진에서 위내시경을 다시 하자고 했다. 괜찮다는 연락이 오기까지 사흘이 걸렸다. {짝}은/는 그동안 깬 암보험 증서를 몇 번이나 꺼내 봤다.', place: 'clinic', who: 'couple', face: 'uneasy', run: 'rest', emote: '...', fx: '짜증+2' },
    { t: '학원을 끊은 뒤로 {아이}이/가 저녁마다 식탁에서 문제집을 편다. 채점은 내가 한다. 답지를 봐도 모르는 문제에 별표를 쳤다. 이번 주만 열두 개다.', place: 'kitchenNight', who: 'me', face: 'uneasy', run: 'write', emote: '?' },
  ],
  'h-fridge': [
    { t: '새 냉장고는 문을 오래 열어 두면 말을 한다. “문이 열려 있습니다.” {아이}은/는 “고르는 중이야” 하고, {짝}은/는 “죄송합니다” 하고 닫는다.', place: 'fridge', who: 'family', face: 'giggle', run: 'rest' },
    { t: '얻어 온 냉장고 문에 {아이}이/가 등을 대고 섰다. 남의 집 아이 키를 잰 맨 위 자국이 손가락 하나만큼 높다. {아이}이/가 우유를 꺼내 마셨다.', place: 'fridge', who: 'me', face: 'sulky', run: 'rest' },
    { t: '김치냉장고에 넣어 둔 사과를 깎았다. {아이}이/가 한 입 먹고 말했다. “이건 깍두기네.” {짝}이/가 그날 밤에 냉장고 값을 다시 찾아보기 시작했다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'rest', emote: '땀' },
  ],
  'h-big-leak': [
    { t: '우리 집 천장에서 {아이}이/가 손바닥만 한 얼룩을 찾았다. “우리도 640만 원 받는 거야?” 관리실 아저씨는 작년부터 있던 얼룩이라고 했다.', place: 'living', who: 'me', face: 'startled', run: 'talk', emote: '돈' },
    { t: '아랫집 아주머니가 이번에는 작은방 벽지도 봐 달라고 하셨다. 천장을 고쳐 드린 뒤로 엘리베이터에서 만나면 {짝}한테 “기사님” 하고 인사하신다.', w: 5, place: 'elevator', who: 'couple', face: 'uneasy', run: 'talk', emote: '땀' },
    {
      t: '보험을 들게 해 준 {짝} 사촌이 서류를 들고 왔다. “더 좋은 게 나왔는데요.” 640만 원을 50만 원으로 막아 준 사람이라 끝까지 들었다.',
      place: 'living', who: 'couple', face: 'uneasy', run: 'rest', emote: '땀',
      slip: { t: '{짝}이/가 보험 증서를 펴 놓고 계산기를 두드렸다. 한 달 2천 원을 아끼려다 640만 원을 냈다. “266년 치네.” 항목을 빼자고 한 건 나다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'write', emote: '돈', fx: '부부-1' },
    },
  ],
  'h-blackout': [
    { t: '정전된 날 다 먹어 치워서 냉동실에 아이스크림이 없다. {아이}이/가 하나만 사자고 했다. {짝}이/가 고개를 저었다. “불 나가면 사 줄게.”', place: 'store', who: 'family', face: 'sulky', run: 'walk' },
    { t: '{아이}이/가 제 방 불을 끄고 손전등을 켰다. “이거 뭐 같아?” 아무리 봐도 냄비였다. 토끼냐고 했더니 신이 나서 하나를 더 보여 줬다.', place: 'room', who: 'me', face: 'giggle', run: 'rest', light: 'night', fx: '신뢰+1' },
    { t: '정전은 하루였는데 셋이 아직도 거실 바닥에서 잔다. 선풍기 앞자리를 두고 저녁마다 가위바위보를 한다. 휴대폰 알람은 이제 다섯 개씩 맞춘다.', place: 'living', who: 'family', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night' },
  ],
  // ── 회사 ──
  'h-work-1': [
    { t: '야근하고 들어오니 {아이} 방문에 종이가 붙어 있다. ‘자리 비움.’ 두드렸더니 안에서 목소리만 났다. “여섯 시 지나서 온 건 내일 볼게요.”', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night', fx: '신뢰-1' },
    { t: '복사기 옆으로 옮긴 뒤로 종이 걸리는 소리만 들어도 몇 번째 칸인지 안다. 새로 온 사람은 나를 복사기 회사에서 나온 기사인 줄 알았다고 한다.', place: 'office', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '?' },
    { t: '‘여섯 시까지만 있음’이라고 써 놨더니 다섯 시에 오던 서류가 세 시부터 온다. 점심을 또 걸렀다. 저녁에 {아이} 앞에서 밥을 두 그릇 먹었다.', place: 'dinner', who: 'me', face: 'home', run: 'rest', light: 'dusk' },
  ],
  'h-work-2': [
    { t: '야근하는 저녁마다 {아이}이/가 영상 통화를 건다. 화면에 빈 밥그릇이 먼저 나온다. “봤지? 다 먹었어.” 뒤에서 박 부장이 불러서 먼저 끊었다.', place: 'office', who: 'meOnly', face: 'home', run: 'phone', light: 'night' },
    { t: '옆자리 후배가 점심을 따로 먹는다. 내가 여섯 시에 일어나면 의자를 모니터 쪽으로 돌린다. 어제는 어린이집 전화를 받고 나보다 먼저 뛰어나갔다.', place: 'office', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '...', fx: '짜증+1' },
    {
      t: '여섯 시에 이번에는 박 부장이 먼저 가방을 들었다. “애가 밥 먹재. 스물여섯 살이.” 후배와 나는 엘리베이터 문이 닫힐 때까지 웃음을 참았다.',
      place: 'office', who: 'boss', face: 'home', run: 'walk', light: 'dusk',
      slip: { t: '박 부장이 말없이 표를 붙였다. 여섯 시 퇴근이 월수금은 후배, 화목은 나다. 부장님네 애들 얘기를 꺼낸 뒤로 나하고는 눈을 안 마주치신다.', place: 'office', who: 'boss', face: 'uneasy', run: 'rest', emote: '땀' },
    },
  ],
  'h-work-3': [
    { t: '야근하고 들어가면 {아이} 방에 불이 켜져 있다. 내가 또 책상에 부딪힐까 봐 켜 놓고 잔다고 했다. 불을 끄고, 벽을 짚으면서 나왔다.', place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night' },
    { t: '저녁을 먹던 {아이}이/가 물었다. “회사 다니는 건 봤어. 근데 통장은 왜 그대로야?” 서랍에 넣은 통장이 식탁에 나와 있었다. 나는 물만 마셨다.', place: 'dinner', who: 'me', face: 'uneasy', run: 'talk', emote: '돈', fx: '짜증+1' },
    {
      t: '회사 식당 아주머니가 {아이} 식판에는 계란을 두 개 얹어 주신다. 박 부장이 자기는 왜 하나냐고 물었다. “부장님은 다 크셨잖아요.”',
      place: 'cafeteria', who: 'cook', face: 'giggle', run: 'talk', fx: '신뢰+1',
      slip: { t: '알람보다 먼저 {아이}이/가 나를 깨웠다. “회사 늦어.” 오늘은 토요일이다. 박 부장이 “아직은 다니지” 하고 농담한 뒤로 하루도 안 빠진다.', place: 'room', who: 'me', face: 'uneasy', run: 'sleep', light: 'dusk', fx: '스트레스+1' },
    },
  ],
  // ── 아이와 나 ──
  'h-lie': [
    { t: '{아이}이/가 나가면서 말했다. “{친구}네서 숙제하고 올게. 이번엔 진짜로.” 그러고는 내 휴대폰을 집어 줬다. “{친구} 엄마한테 물어봐도 돼.”', place: 'door', who: 'me', face: 'uneasy', run: 'talk', fx: '신뢰+1' },
    { t: 'PC방에 같이 간 뒤로 {친구} 엄마와 문자를 자주 한다. ‘집에 왔어요.’ ‘우리 애도요.’ {아이}과/와 {친구}은/는 서로 집에 놀러 가지 않는다.', place: 'chat', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...' },
    { t: '화요일 저녁에 {아이}이/가 신발을 신다가 물었다. “목요일에 놀 거 오늘 당겨 써도 돼?” 된다고 했더니 다음 주 목요일 것까지 당겨 갔다.', place: 'door', who: 'me', face: 'cheer', run: 'walk', emote: '♪' },
  ],
  'h-name': [
    { t: '{아이} 휴대폰에 내가 이제 ‘받아도 됨’으로 떠 있다. 점심 뭐 먹었는지만 물은 지 보름 만이다. 오늘도 어디냐고 물을 뻔하다가 참았다.', place: 'living', who: 'me', face: 'home', run: 'phone', fx: '신뢰+1' },
    { t: '{아이}이/가 {짝} 전화는 두 번 울리기 전에 받는다. 저장된 이름이 ‘용돈’이다. 나는 급한 일이 생기면 {짝}한테 대신 걸어 달라고 한다.', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'phone' },
    { t: '{아이} 휴대폰에 내 이름은 제대로 바뀌었다. 대신 전화를 걸면 꺼져 있다. 배터리가 없었다고 한다. 이번 주에만 네 번 없었다.', place: 'street', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '...', light: 'dusk', fx: '신뢰-1' },
  ],
  'h-echo': [
    { t: '{아이}이/가 {친구}한테 화낼 때 이 말부터 한다. “이건 우리 {나} 말투야.” {친구} 엄마가 전화로 얘기하면서 웃었다. 나는 따라 웃지 못했다.', place: 'living', who: 'me', face: 'giggle', run: 'phone' },
    { t: '잔소리를 하다가 세 마디째에서 멈췄다. {아이}이/가 통화하면서 흉내 내던 내 말투였다. {아이}이/가 물었다. “왜 하다 말아? 그게 더 무서워.”', place: 'kitchen', who: 'me', face: 'startled', run: 'talk', emote: '!' },
  ],
  'h-asked': [
    { t: '그만둔 학원에서 문자가 왔다. ‘빈자리가 났습니다.’ 석 달 기다려서 넣은 데였다. {아이}은/는 그 시간에 낮잠을 잔다. 문자는 이틀 뒤에 지웠다.', place: 'living', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz' },
    { t: '다 그만두라고 했다가 도로 보낸 학원에서 나흘 치 숙제가 한꺼번에 왔다. {아이}이/가 그걸 내 앞에 쌓았다. “이건 그만두라고 한 사람 거.”', place: 'kitchenNight', who: 'me', face: 'sulky', run: 'write', emote: '욱' },
    { t: '앞이 벌어진 운동화를 새로 사 줬다. {아이}이/가 상자를 뒤집어서 값부터 봤다. “이거 반품되지?” 신어 보라고 두 번 말하니 그제야 발을 넣었다.', place: 'door', who: 'me', face: 'uneasy', run: 'rest', emote: '돈', fx: '스트레스+1' },
  ],
  'h-umbrella': [
    { t: '비 오는 저녁, 버스에서 내리니 {아이}이/가 또 서 있었다. 이번에는 우산을 두 개 가져왔다. 하나면 된다고 말하려다가 받아서 폈다.', place: 'busStop', who: 'me', face: 'home', run: 'walk', light: 'rain' },
    { t: '빗속에 분식집까지 뛴 날 젖은 {아이} 운동화가 덜 말랐는지 신발장을 열 때마다 냄새가 난다. 신문지를 구겨 넣었다. 뛰자고 한 사람은 나다.', place: 'door', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '땀' },
    { t: '비 맞고 걸린 내 감기가 이제 {아이}한테 옮았다. {아이}이/가 코를 풀면서 말했다. “그날 우산 같이 썼으면 둘 다 안 걸렸잖아.”', place: 'living', who: 'me', face: 'sulky', run: 'rest', fx: '체력-1' },
  ],
  // ── 초6 · 중학교 ──
  'u-open': [
    { t: '대학 통장에 두 번째 10만 원이 들어갔다. {아이}이/가 통장을 보다가 물었다. “이거 내 거면 지금 찾아도 돼?” {짝}이/가 통장을 도로 가져갔다.', w: 4, place: 'living', who: 'family', face: 'startled', run: 'talk', emote: '돈' },
    { t: '대학 통장에 두 번째 30만 원을 보냈다. 월급날까지 열하루가 남았다. 토요일 점심이 김밥에서 간장 주먹밥으로 바뀌었다. {짝}이/가 잘 뭉쳤다.', w: 4, place: 'kitchen', who: 'couple', face: 'home', run: 'rest', emote: '돈' },
    { t: '서랍을 열 때마다 대학 통장이 먼저 나온다. 아직 첫 줄이 0원이다. {짝}이/가 그 위에 건전지하고 고무줄을 올려놨다. 그래도 또 나온다.', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'rest', emote: '...' },
  ],
  'f-songpyeon': [
    { t: '할머니가 전화로 물으셨다. “이번에도 일등 했냐.” {아이}이/가 대답했다. “이등이요. 4교시가 음악으로 바뀌었어요.” 할머니도 같이 한숨을 쉬셨다.', place: 'living', who: 'child', face: 'sulky', run: 'phone' },
    { t: '할머니 댁 골목에서 앞집 할머니가 {아이}을/를 붙잡았다. “네가 그 전교 일등이냐. 비결이 뭐냐.” {아이}이/가 대답했다. “급식실까지 뛰는 거요.”', place: 'grandma', who: 'grandma', face: 'shy', run: 'talk', emote: '땀' },
    { t: '추석에 영어로 노래하던 사촌이 {아이}한테 전화했다. “그 학교는 오늘 반찬 뭐야?” {아이}이/가 냉장고에 붙은 급식표를 소리 내어 읽어 줬다.', place: 'room', who: 'child', face: 'giggle', run: 'phone', fx: '스트레스-1' },
  ],
  'z-child-no': [
    { t: '새로 받은 분식집 쿠폰에 도장이 벌써 네 개다. 이사 얘기가 나오면 {아이}이/가 그것부터 꺼낸다. 우리 이사는 떡볶이 여섯 번 뒤로 밀려 있다.', place: 'snack', who: 'child', face: 'proud', run: 'rest' },
    { t: '{짝}이/가 부동산 전단지를 또 들고 왔다. {아이}이/가 말없이 서랍에서 각서를 꺼내 식탁에 폈다. 떡볶이 도장 옆에 {짝} 이름이 또박또박 쓰여 있다.', place: 'kitchen', who: 'family', face: 'sulky', run: 'rest', emote: '...' },
    { t: '{아이}이/가 {친구}한테 그 동네까지 버스 타고 오는 법을 알려 준다. “근데 거기 떡볶이는 국물이 없어.” 이사할지도 모른다는 말은 안 했다.', place: 'street', who: 'friend', face: 'quiet', run: 'talk' },
  ],
  'f-leader': [
    { t: '목요일 밤 아홉 시, 들어가자마자 밥솥에서 노래가 나왔다. {아이}이/가 내 퇴근에 맞춰 눌러 뒀다. 물이 모자라서 설익은 밥을 둘이 다 먹었다.', place: 'kitchenNight', who: 'me', face: 'proud', run: 'rest', emote: '♪', fx: '신뢰+1' },
    { t: '박 부장이 회의에서 새 팀장 후보를 불렀다. 내가 거절한 자리에 후배 이름이 나왔다. 여섯 시에 나가는데 그 후배가 엘리베이터를 잡아 줬다.', place: 'office', who: 'boss', face: 'uneasy', run: 'walk', light: 'dusk' },
    { t: '토요일 낮에 택배가 오자 {아이}이/가 맨발로 뛰어나가 벨이 울리기 전에 문을 열었다. {짝}이/가 낮잠에서 깨면 화요일 저녁밥이 없다.', place: 'door', who: 'me', face: 'startled', run: 'walk', emote: '땀', light: 'day' },
  ],
  'f-leftover': [
    {
      t: '수요일에 {단짝}이/가 왔다. 현관에서 둘이 “어.” “어.” 하고 들어갔다. 제육볶음은 두 접시가 다 비었고 나는 김에 밥을 싸 먹었다.',
      place: 'dinner', who: 'friend', face: 'home', run: 'rest',
      slip: { t: '{아이}이/가 {단짝}한테 사과한 얘기를 이제야 했다. “미안하다고 했는데 그냥 ‘알았어’래.” 이번 수요일에도 밥을 한 그릇 더 펐다. 다 식었다.', w: 4, place: 'dinner', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '스트레스+1' },
    },
    { t: '제육볶음을 통에 담아 보낸 뒤로 {단짝}이/가 금요일에도 온다. “오늘 건 안 짜요?” 간장을 반만 넣었더니 이번에는 {짝}이/가 싱겁다고 한다.', place: 'dinner', who: 'friend', face: 'giggle', run: 'talk', fx: '친구+1' },
    { t: '{아이}이/가 저녁상에서 웃긴 얘기를 하나 했다. 애들이 {단짝} 말에만 웃는다더니 연습한 모양이다. 내가 한 박자 늦게 웃었다. {아이}이/가 그걸 봤다.', place: 'dinner', who: 'me', face: 'uneasy', run: 'talk' },
  ],
  'f-three': [
    { t: '특강을 다녀온 {아이}한테 {짝}이/가 물었다. “연금이 영어로 뭐야?” 그건 안 배웠다고 했다. 특강비를 내느라 우리가 석 달 쉬는 게 그 연금이다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk', emote: '돈' },
    { t: '영어 특강을 뺀 {아이}이/가 만화책 대사를 영어로 따라 한다. 어제는 {짝}한테 “너는 이미 졌다”를 영어로 했다. {짝}은/는 고맙다고 했다.', place: 'living', who: 'partner', face: 'giggle', run: 'talk', fx: '영어+1' },
    { t: '커피를 끊은 지 스무 날 만에 박 부장이 한 잔을 샀다. 두 모금에 손이 떨렸다. 저녁에 말했더니 {짝}이/가 바짝 다가앉았다. “무슨 맛이었어?”', place: 'kitchenNight', who: 'couple', face: 'startled', run: 'talk', emote: '!' },
  ],
  'f-busy': [
    { t: '할머니 댁으로 차를 돌린 그날부터 {아이}은/는 데리러 오라는 말을 안 한다. 비가 와도 ‘ㄱㅊ’만 온다. 오늘은 그냥 가서 정류장에 서 있었다.', place: 'busStop', who: 'meOnly', face: 'quiet', run: 'rest', light: 'dusk', fx: '신뢰-1' },
    { t: '{짝}이/가 다녀온 뒤로 할머니는 {짝}한테만 전화하신다. “다리 아픈 건 걔한테 말하지 마라.” {짝}은/는 전화를 끊자마자 나한테 와서 다 말한다.', place: 'living', who: 'couple', face: 'home', run: 'phone' },
    { t: '할머니 깁스에 {아이}이/가 ‘괜찮다 금지’라고 크게 썼다. 할머니가 읽으시더니 “그래, 괜찮다” 하셨다. 나는 요즘 저녁마다 전화를 두 번씩 건다.', place: 'grandma', who: 'grandmaMe', face: 'giggle', run: 'write', fx: '체력-1' },
  ],
  'f-approval': [
    { t: '{아이}이/가 새 서류를 올렸다. ‘제목: 자는 시간 한 시간 늦추는 건.’ 용돈이 3초 만에 통과되더니 자신이 붙었다. ‘급함’이 세 번 있다.', place: 'kitchenNight', who: 'meOnly', face: 'startled', run: 'rest', emote: '!' },
    { t: '{아이}이/가 또 용돈 서류를 올렸다. 지난번에 이유를 고쳐서 통과되더니 이번에는 이유만 석 장이다. 학교 앞 문방구 가격표까지 베껴서 붙였다.', place: 'paper', who: 'child', face: 'focus', run: 'write', fx: '국어+1' },
    {
      t: '목요일이면 박 부장이 다섯 시 반부터 나를 본다. 가방을 들면 손목시계를 두드린다. 집에 가면 {아이}이/가 서류에 ‘처리 완료’를 또 써 준다.',
      place: 'office', who: 'boss', face: 'uneasy', run: 'walk', emote: '땀', light: 'dusk',
      slip: { t: '약속 위반 서류를 받은 뒤로 목요일 네 시마다 {아이}이/가 문자를 보낸다. ‘검토 중?’ 박 부장 서명도 받아 오라는데 아직 말을 못 꺼냈다.', place: 'office', who: 'boss', face: 'uneasy', run: 'phone', emote: '...' },
    },
  ],
  'f-radish': [
    { t: '{단짝}네 가게에서 이번에는 콜라 세 병 값이 다 찍혔다. {단짝} 아빠가 말했다. “저번 건 고마워서고, 오늘은 장사라서요.” 다리는 세 개였다.', place: 'snack', who: 'family', face: 'home', run: 'rest' },
    { t: '{아이}이/가 치킨 무 뚜껑을 이제 한 번에 닫는다. 토요일마다 {단짝}네 가게에 가서 통을 닫고 온다. 집에서는 자기가 마신 물컵도 안 치운다.', place: 'snack', who: 'friend', face: 'proud', run: 'rest', fx: '친구+1' },
    { t: '길에서 만난 {단짝}이/가 고개만 까딱하고 지나갔다. 내가 가게에서 했던 그대로다. 저녁에 {아이}한테 {단짝}이/가 좋아하는 반찬이 뭐냐고 물어봤다.', place: 'street', who: 'friend', face: 'quiet', run: 'walk', emote: '...', light: 'dusk' },
  ],
  'f-offer': [
    { t: '새벽에 나간 {짝}이/가 양말을 짝짝이로 신고 갔다. 식탁에 남은 두 짝을 사진 찍어 보냈다. 답이 왔다. ‘버스가 깜깜해서 아무도 몰라.’', place: 'kitchen', who: 'me', face: 'giggle', run: 'phone', light: 'dusk' },
    { t: '차를 타고 가다가 {짝}이/가 거절한 회사 앞에서 신호에 걸렸다. {짝}도 나도 반대쪽 빵집만 봤다. 뒤에서 {아이}이/가 말했다. “저 회사 되게 크다.”', place: 'carBack', who: 'family', face: 'quiet', run: 'ride', emote: '...', fx: '부부-1' },
    { t: '{짝}이/가 출근 버스에서 읽는 책이 벌써 두 권째다. 책갈피는 밤 아홉 시에 찍힌 회사 식당 영수증이다. 반년 뒤를 달력에 표시하는 걸 또 잊었다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
  ],
  'f-paper': [
    { t: '분리수거하는 날마다 {이웃} 엄마가 종이 상자 앞에 먼저 와 있다. 시험지가 우유갑 밑에 있었다는 말을 아직 못 했다. 이제는 말할 때도 지났다.', place: 'shadows', who: 'moms', face: 'uneasy', run: 'rest', emote: '땀', light: 'night' },
    { t: '우리 집 문고리에 곶감이 한 봉지 걸려 있었다. {이웃} 엄마다. ‘그날 고마웠어요’라고만 써 놨다. {아이}이/가 그날이 언제냐고 세 번 물었다.', place: 'door', who: 'me', face: 'startled', run: 'rest', emote: '?' },
    { t: '{아이}이/가 제 수학 시험지를 잘게 찢어서 버렸다. “그냥 버리면 누가 집에 들고 가서 보잖아.” {짝}과/와 나는 국만 떠먹었다.', place: 'kitchenNight', who: 'family', face: 'sulky', run: 'rest', fx: '신뢰-1' },
  ],
  'f-shampoo': [
    { t: '{아이}이/가 현관 거울 앞에 서면 나는 딴 데를 본다. 좋아하는 애 있냐고 물었다가 문이 쾅 닫혔다. 그래도 “뒤에 머리 떴어?”는 나한테 묻는다.', place: 'door', who: 'me', face: 'shy', run: 'rest' },
    { t: '사다 둔 큰 샴푸를 {짝}도 쓰기 시작했다. 향이 좋다고 했다. {아이}이/가 통에 제 이름을 쓰고 밑에 덧붙였다. ‘두 번 누르지 말 것.’', place: 'hallway', who: 'partner', face: 'sulky', run: 'write' },
    { t: '{짝}이/가 저녁마다 {아이}한테 반 애들 얘기를 묻는다. 티 내지 말라고 식탁 밑에서 발을 밟았다. {아이}이/가 젓가락을 놨다. “지금 둘이 뭐 해?”', place: 'dinner', who: 'family', face: 'startled', run: 'talk', emote: '?' },
  ],
  'f-eraser': [
    { t: '지우개 반쪽을 놀린 뒤로 {아이}이/가 필통을 안 보여 준다. 방을 치우다 필통을 떨어뜨렸다. 반쪽은 휴지에 싸여 있었다. 싸인 그대로 도로 넣었다.', place: 'roomDay', who: 'meOnly', face: 'quiet', run: 'rest', emote: '땀' },
    { t: '우리 집 현관 신발이 전부 문 쪽을 보고 있다. {아이}이/가 {짝} 등산화까지 돌려놨다. 신발을 똑바로 벗는다던 {그애} 얘기는 더 안 한다.', place: 'door', who: 'child', face: 'shy', run: 'rest', fx: '꾸준+1' },
    { t: '텔레비전에 한 우산을 쓴 애들이 나오자 {짝}과/와 내가 동시에 {아이}을/를 봤다. 손가락까지 건 비밀을 둘 다 안다. {아이}이/가 채널을 돌렸다.', place: 'living', who: 'family', face: 'shy', run: 'rest', emote: '♥' },
  ],
  'f-informant': [
    { t: '밥을 다 먹은 {단짝}이/가 목소리를 낮췄다. “새 소식 있는데요. 이번 건 세 접시예요.” 등 뒤에 {아이}이/가 서 있었다. 새 소식은 못 들었다.', place: 'dinner', who: 'friend', face: 'sulky', run: 'talk', emote: '욱' },
    { t: '묻지 않고 밥만 퍼 줬더니 {단짝}이/가 숟가락을 들고 혼잣말처럼 말했다. “{아이}이/가 요즘 체육 시간만 기다려요.” 나는 못 들은 척 밥을 더 펐다.', place: 'kitchen', who: 'friend', face: 'home', run: 'talk', fx: '정보+1' },
    { t: '{아이} 가방에서 떡꼬치 영수증이 나왔다. 이번에는 네 개다. 내가 대놓고 물은 뒤로 {단짝} 입을 막는 값이 하나 올랐다.', place: 'roomDay', who: 'meOnly', face: 'startled', run: 'rest', emote: '돈' },
  ],
  'c-counsel': [
    null,
    { t: '담임 상담 때 적어 온 수첩을 {아이}이/가 읽었다. 내신, 통학, 급식. 끝까지 넘겨 보더니 덮었다. “내가 학교에서 어떤 애냐고는 안 물어봤네.”', place: 'desk', who: 'me', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1' },
  ],
  'c-may': [
    { t: '{아이}이/가 지나간 5월 8일에 뒤늦게 별을 그렸다. 내년 달력이 아직 없어서 올해 것에 그렸다고 한다. 별 옆에는 브로콜리도 한 송이 있다.', place: 'kitchen', who: 'child', face: 'shy', run: 'write' },
    { t: '어버이날 밤에 받은 초코바 껍질을 {짝}이/가 지갑에 넣고 다닌다. 카드보다 그게 먼저 나온다. 마트 직원이 물었다. “이거 버려 드릴까요?”', place: 'store', who: 'couple', face: 'home', run: 'rest', fx: '부부+1' },
    { t: '{친구} 엄마가 고기 잘 먹었다며 깻잎김치를 한 통 보냈다. 이번에는 우리 통에 뭘 담아 돌려줘야 한다. {짝}이/가 말했다. “이거 언제 끝나?”', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'rest', emote: '땀' },
  ],
  'f-who-goes': [
    { t: '퇴원한 할머니가 내 주머니에 병원 식권을 넣어 주셨다. 수술 날 내가 굶고 온 걸 기억하신 거다. 날짜를 보니 어제까지 쓸 수 있는 식권이었다.', place: 'grandma', who: 'grandmaMe', face: 'home', run: 'rest' },
    { t: '간병비를 세 집이 나눈 뒤로 가족 단톡방에 영수증이 올라온다. ‘귤 8천 원은 누가 내?’ 다섯 명이 읽었는데 아무도 답을 안 썼다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '돈' },
    { t: '{아이}이/가 할머니 병실에 문제집을 들고 갔다. 할머니가 옆 침대 분한테 말씀하셨다. “우리 애가 중3이에요. 중3도 쳐 줘야지.” 다 알고 계셨다.', place: 'hospital', who: 'grandma', face: 'proud', run: 'rest', fx: '의욕+1' },
  ],
  'f-envelopes': [
    { t: '양가 봉투를 똑같이 삼십만 원으로 맞췄더니 양쪽에서 전화가 왔다. 하신 말씀도 똑같다. “너희 요새 형편 폈냐.” 통장은 10만 원이 더 줄었다.', place: 'living', who: 'couple', face: 'uneasy', run: 'phone', emote: '돈' },
    { t: '{친정}에서 새 보일러가 뜨끈하다고 전화하셨다. 나를 부르다 말고 {짝}을/를 바꾸라고 하셨다. 봉투에 돈을 더 넣은 사람이 누군지 아신 거다.', place: 'living', who: 'partnerOnly', face: 'shy', run: 'phone', fx: '부부+1' },
    { t: '통장을 보니 {짝}이/가 {시댁}에 따로 십만 원을 보냈다. 보내는 사람 칸에 ‘보일러’라고 적었다. 나도 미리 말하지 않고 넣었던 돈이라 묻지 못했다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', emote: '...', fx: '부부-1' },
  ],
  'c-fork': [
    { t: '자사고에 낼 지원 이유 첫 줄이 네 번 바뀌었다. 급식에서 통학 버스로, 도서관으로 갔다가 도로 급식이 됐다. {짝}이/가 띄어쓰기만 고쳐 줬다.', place: 'editRoom', who: 'family', face: 'focus', run: 'write' },
    { t: '집 앞 고등학교를 고른 {아이}이/가 교문까지 걸리는 시간을 재고 왔다. 6분, 신호에 걸리면 8분이다. {짝}은/는 설명회에서 받은 볼펜만 딸깍거렸다.', place: 'living', who: 'family', face: 'proud', run: 'walk' },
    { t: '돈가스를 사 준 자사고 학생이 {아이}한테 문자를 보냈다. ‘나 이번 내신도 웃김.’ {아이}이/가 화면을 나한테 보여 주고 아무 말도 안 했다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'phone', emote: '...' },
  ],
  // ── 고1 ──
  'c-first-day': [
    {
      t: '학교가 끝날 때마다 {아이}이/가 전화한다. “지금 교문 앞 아니지?” 나는 집에서 콩나물을 다듬고 있었다. 첫날 내가 교문에 간 뒤로 꼭 확인한다.',
      place: 'gate', who: 'child', face: 'uneasy', run: 'phone', light: 'dusk',
      slip: { t: '첫날 교문 방송이 나간 뒤로 {아이} 별명은 ‘교문’이다. 급식 줄에서 모르는 선배가 안내 방송 말투로 불렀다고 한다. “1학년 {이름} 학생.”', place: 'cafeteria', who: 'child', face: 'sulky', run: 'rest', emote: '욱', fx: '신뢰-1' },
    },
    { t: '{아이}이/가 먼저 카톡을 보냈다. ‘오늘 탕수육 나옴.’ 첫날 일곱 개를 보내고 참은 뒤로 처음이다. 썼다 지웠다 하다가 ‘맛있었겠다’만 보냈다.', place: 'office', who: 'meOnly', face: 'home', run: 'phone', fx: '신뢰+1' },
    { t: '학부모 상담을 잡으려고 담임 선생님께 전화드렸다. 이름을 대기도 전에 웃으셨다. “첫날 전화하신 분이죠?” 옆에 있던 {아이}이/가 방으로 들어갔다.', place: 'living', who: 'me', face: 'sulky', run: 'phone', emote: '땀' },
  ],
  'c-goal': [
    { t: '{아이}이/가 ‘{목표}’ 포스트잇 밑에 달력을 붙이고 수능까지 남은 날을 셌다. 사흘은 빼야 한다고 했다. 고2 때 가는 수학여행이다.', place: 'desk', who: 'child', face: 'focus', run: 'write', fx: '의욕+1' },
    { t: '{아이} 책상 밑에 포스트잇이 떨어져 있다. 내가 옆에 붙이자고 한 ‘{가까운목표}’ 쪽이다. 사흘째 그대로다. 나도 {아이}도 안 줍는다.', place: 'roomDay', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...' },
    { t: '책상 앞에 있던 대학 포스트잇이 없어졌다. 가위를 찾다가 봤다. 서랍 안쪽에 붙어 있었다. 할머니 귀에까지 들어간 뒤로 {아이}이/가 그리로 옮겼다.', place: 'roomDay', who: 'meOnly', face: 'startled', run: 'rest', emote: '!', fx: '신뢰-1' },
  ],
  'c-grade3': [
    { t: '케이크에 꽂았던 초를 {아이}이/가 필통에 넣고 다닌다. 크림이 덜 닦여서 자까지 끈적끈적하다. 버리자고 했더니 기말고사 때 또 쓸 거라고 했다.', place: 'desk', who: 'me', face: 'giggle', run: 'rest', fx: '의욕+1' },
    { t: '{아이}이/가 틀린 문제를 공책에 옮겨 적기 시작했다. 옆에 가서 들여다보니 팔로 가렸다. 표지에 ‘{나} 보지 말 것’이라고 쓰여 있다.', place: 'desk', who: 'me', face: 'sulky', run: 'write', fx: '꾸준+1' },
    { t: '등급이 다섯 개라는 걸 배운 뒤로 {아이}은/는 뭐든 다섯으로 자른다. 오늘은 참외다. 제일 얇은 조각을 {짝}한테 줬다. “1등급은 {다른부모} 거.”', place: 'kitchen', who: 'family', face: 'giggle', run: 'rest' },
  ],
  'c-may2': [
    { t: '화병에서 시든 {친구} 카네이션을 {아이}이/가 버리겠다고 나섰다. 얼굴이 밝았다. 색종이 카네이션은 풀이 떨어져서 세 번째 다시 붙이는 중이다.', place: 'living', who: 'child', face: 'proud', run: 'rest' },
    { t: '어버이날이 지나고 우리 카네이션이 왔다. {아이}이/가 떨이로 샀다며 영수증부터 보여 줬다. 반쯤 시든 꽃을 {짝}이/가 화병 한가운데에 꽂았다.', place: 'living', who: 'family', face: 'shy', run: 'rest', emote: '♥', fx: '신뢰+1' },
  ],
  'c-justkids': [
    { t: '‘그냥 애들’ 셋이 또 왔다. 종이컵에 이름을 하나씩 써서 줬다. 저번에 틀린 이름을 또 틀렸다. 그 애는 말없이 그 컵으로 두 잔을 마셨다.', place: 'kitchen', who: 'friend', face: 'giggle', run: 'talk' },
    { t: '아무것도 안 묻는 집이라고 소문이 났는지 ‘그냥 애들’이 일주일에 세 번 온다. 이번 달 과자값이 6만 원이다. 누가 누군지는 아직도 모른다.', place: 'store', who: 'meOnly', face: 'uneasy', run: 'walk', emote: '돈', fx: '친구+1' },
  ],
  'f-threepm': [
    { t: '회사를 그만둔 {짝}이/가 아침마다 {아이}을/를 깨운다. 보름째 한 번도 안 늦었다. {아이}이/가 이불 속에서 말했다. “내일은 5분만 늦게 와 줘.”', place: 'room', who: 'partner', face: 'sleepy', run: 'sleep', light: 'dusk' },
    { t: '빨래를 개던 {아이}이/가 {짝} 셔츠에서 도서관 대출증을 꺼냈다. “{다른부모} 회사 근처에 도서관 있어?” 있다고 했다. 휴가라는 거짓말에 하나를 더 보탰다.', place: 'living', who: 'me', face: 'uneasy', run: 'rest', emote: '?', fx: '짜증+1' },
    { t: '{짝}은/는 이제 밤에 안 뒤척인다. 대신 내가 깬다. 새벽 두 시에 식탁에 앉아 보험료하고 학원비를 한 번 더 더해 봤다. 어제하고 똑같이 나왔다.', place: 'kitchenNight', who: 'meOnly', face: 'uneasy', run: 'write', emote: '돈', light: 'night', fx: '체력-1' },
  ],
  'f-apron': [
    { t: '설거지를 같이 하면 {짝}이/가 면접 얘기를 한 마디씩 한다. 어제는 “왜 그만두셨어요”를 몇 번 들었는지 말해 줬다. 접시보다 많았다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', light: 'night', fx: '부부+1' },
    { t: '박 부장이 소개한 회사에서 {짝}한테 면접을 보러 오라고 했다. {짝}이/가 앞치마를 풀며 물었다. “붙으면 나는 누구한테 고맙다고 해야 돼?”', place: 'kitchen', who: 'couple', face: 'uneasy', run: 'talk' },
    { t: '{짝} 폰에 또 ‘아쉽게도’가 떴다. 이번에는 {짝}이/가 먼저 {아이}한테 보여 줬다. {아이}도 제 폰을 내밀었다. “나도 이번 주에 하나 떨어졌어.”', place: 'dinner', who: 'partner', face: 'home', run: 'phone' },
  ],
  'c-dropout': [
    { t: '{아이}이/가 고쳐 쓴 자퇴 계획표를 냉장고에 붙였다. 정하기로 한 날에 빨간 동그라미가 있다. {짝}도 나도 물을 꺼내면서 그쪽을 안 본다.', place: 'fridge', who: 'family', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{아이} 성적표가 식탁에 있다. 지각 0번, 결석 0번이다. 학교는 다니라는 말대로 했다. 담임 선생님이 ‘말수가 부쩍 줄었습니다’라고 써 주셨다.', place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', fx: '스트레스+2' },
    { t: '담임 선생님이 방학 동안 {아이}한테 도서관 정리를 맡기셨다. 같이 하는 애가 하나 있고 점심도 둘이 먹는다. 저녁에 그 애 이름을 한 번 말했다.', w: 2, place: 'library', who: 'mate', face: 'shy', run: 'rest', fx: '스트레스-2' },
  ],
  'c-dropout2': [
    { t: '학교에 남기로 한 {아이}이/가 새 급식표에 동그라미를 쳤다. 화요일하고 금요일, 두 개다. 작년에는 줄마다 있었다. 자퇴 계획표는 서랍에 있다.', w: 3, place: 'fridge', who: 'child', face: 'quiet', run: 'write' },
    { t: '한 학기만 더 다녀 보겠다던 {아이} 교과서에 이름이 없다. 언제든 돌려줄 수 있게 안 썼다고 한다. {짝}이/가 네임펜을 들고 왔다가 도로 나갔다.', w: 3, place: 'desk', who: 'family', face: 'quiet', run: 'rest', emote: '...', fx: '짜증+1' },
  ],
  'f-newcard': [
    { t: '연금을 다시 넣었더니 안내문이 왔다. 예순다섯부터 한 달에 61만 원이다. {짝}이/가 그 옆에 볼펜으로 나눗셈을 했다. 치킨으로 스물네 마리다.', place: 'kitchenNight', who: 'couple', face: 'home', run: 'write', emote: '돈' },
    { t: '뒤축을 새로 간 구두로 출근한 {짝}이/가 뒤꿈치에 물집이 잡혀서 왔다. 반창고를 두 장 겹쳐 붙였다. 다음 날에도 그 구두를 꺼내 신었다.', place: 'door', who: 'couple', face: 'home', run: 'walk' },
    { t: '{짝}의 두 번째 월급날, {아이}이/가 식당 이름을 세 개 적어 왔다. 월급날마다 자기가 고르는 줄 안다. 그중에 제일 싼 데가 갈빗집이다.', w: 4, place: 'living', who: 'family', face: 'cheer', run: 'talk', emote: '♪' },
  ],
  // ── 고2 ──
  'f-culinary': [
    { t: '{단짝}이/가 들고 왔던 붕어빵 봉지가 {아이} 책상에 반듯하게 접혀 있다. 문제집 표지에 기름이 배었다. 버려도 되냐고 물으니 놔두라고 했다.', place: 'desk', who: 'child', face: 'quiet', run: 'rest', emote: '...' },
    { t: '{단짝}이/가 요리 학교 첫날 사진을 보냈다. 칼 세 자루하고 하얀 앞치마다. {아이}이/가 사진을 키워서 보더니 그날 저녁 제육볶음을 반쯤 남겼다.', w: 4, place: 'dinner', who: 'child', face: 'quiet', run: 'phone' },
    { t: '{아이}이/가 이어폰을 한쪽만 끼고 다닌다. {단짝}이/가 두 번 말한 걸 두 번 다 못 들은 뒤로 그런다. 밥 먹으라는 소리도 이제 한 번에 듣는다.', place: 'wayHome', who: 'child', face: 'quiet', run: 'walk', fx: '스스로+1' },
  ],
  'd-myplan': [
    { t: '“공부해”를 아침에 써 버려서 저녁에는 “양치해”만 세 번 했다. {아이}이/가 계획표를 짚어 보며 말했다. “그건 여기 없으니까 봐줄게.”', place: 'living', who: 'me', face: 'home', run: 'talk' },
    { t: '밤 한 시에 부엌에 있다가 {아이}한테 들켰다. “{나}은/는 무슨 근거로 이 시간까지 있어?” 그 뒤로 우리 집 불은 열두 시에 {아이}이/가 끈다.', place: 'kitchenNight', who: 'me', face: 'proud', run: 'talk', light: 'night', fx: '체력+1' },
    { t: '내가 빨간 펜으로 채운 토요일 칸에 줄이 그어져 있다. 그 위에 {아이} 글씨로 ‘원래 빈칸’이라고 쓰여 있다. 서랍에 있던 빨간 펜도 없어졌다.', place: 'fridge', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '...' },
  ],
  'd-bet': [
    { t: '내신을 버린 {아이}이/가 학교 교과서를 식탁 다리 밑에 괴었다. 흔들리던 식탁이 멈췄다. {짝}은/는 밥을 먹다가 자꾸 발밑을 본다.', place: 'dinner', who: 'family', face: 'proud', run: 'rest', fx: '짜증+1' },
    { t: '기말까지만 보고 버리겠다던 {아이}이/가 내신 문제집을 사 달라고 했다. “어차피 버릴 거니까 싼 걸로.” 서점에서 제일 두꺼운 걸 집었다.', place: 'library', who: 'me', face: 'focus', run: 'walk', fx: '꾸준+1' },
    { t: '모의고사 얘기가 나오면 {아이}이/가 먼저 덧붙인다. “그것도 재수생은 안 봤어.” 내가 했던 말이다. 정시 얘기는 안 한다. 밥도 빨리 먹고 들어간다.', w: 3, place: 'dinner', who: 'me', face: 'quiet', run: 'talk', emote: '...', fx: '의욕-1' },
  ],
  'd-trip': [
    { t: '수학여행 갈 때 산 새 옷이 옷장에 비닐째 걸려 있다. {아이}은/는 평일에는 교복, 주말에는 잠옷이다. 놀이공원용 운동화는 편의점 갈 때만 신는다.', place: 'roomDay', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '돈' },
    {
      t: '짝꿍이 빌려 간 {아이} 셔츠를 안 돌려준다. {아이}도 걔 옷을 입고 나간다. 빨래를 개다 보면 어느 집 옷인지 모르는 게 세 벌이다.',
      place: 'living', who: 'me', face: 'giggle', run: 'rest',
      slip: { t: '짝꿍 어머니가 바람막이를 한 벌 사서 보내셨다. 원래 있던 얼룩인데 새것을 받아 미안하다고 하신다. 이제 똑같은 바람막이가 두 집에 세 벌이다.', place: 'door', who: 'me', face: 'startled', run: 'rest', emote: '!' },
    },
    { t: '지갑을 두고 장을 보러 가서 {아이}한테 돈을 빌렸다. 수학여행비를 아껴서 남긴 그 돈이다. “이자는 하루에 백 원이야.” 오늘이 아흐레째다.', place: 'store', who: 'me', face: 'proud', run: 'talk', emote: '돈' },
  ],
  'd-chuseok': [
    { t: '할머니가 보내신 동그랑땡 상자에 ‘장사 연습용’이라고 쓰여 있다. {짝}이/가 그걸 읽고 냉동실 문을 세게 닫았다. {아이}은/는 두 판을 부쳤다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'rest', emote: '!' },
    { t: '작은아버지가 사촌이 보던 문제집을 한 상자 보내셨다. 추석에 내가 부러워한 걸 기억하신 거다. {아이}은/는 상자를 뜯지 않고 발 받침으로 쓴다.', place: 'desk', who: 'child', face: 'sulky', run: 'rest', emote: '욱', fx: '스트레스+1' },
    { t: '편의점 앞을 지나는데 {아이}이/가 식혜를 두 개 사 왔다. 추석에 내가 샀으니 자기 차례라고 했다. 중간고사를 못 본 얘기는 그걸 마시면서 들었다.', place: 'store', who: 'me', face: 'quiet', run: 'talk', light: 'dusk', fx: '신뢰+1' },
  ],
  'd-winter': [
    { t: '기숙 학원에서 준비물 목록이 왔다. 귀마개, 이름표, 소리 안 나는 시계. {아이}이/가 귀마개부터 껴 봤다. 저녁 먹으라고 불러도 안 나온다.', place: 'room', who: 'me', face: 'quiet', run: 'rest' },
    { t: '회의 중에 모르는 번호가 떠서 뛰어나가 받았다. 윈터스쿨이 아니라 치과 검진 안내였다. 전화한 김에 대기 번호를 물어보니 마흔여섯 번이다.', place: 'office', who: 'meOnly', face: 'startled', run: 'phone', emote: '땀' },
    { t: '반장 엄마가 단톡방에 기숙 학원 책상 사진을 올렸다. 우리 집은 22만 원짜리 독서실이다. {짝}이/가 사진을 키워 보더니 말했다. “책상은 똑같네.”', place: 'chat', who: 'couple', face: 'home', run: 'phone' },
  ],
  'f-autopay': [
    { t: '헬스장을 해지했더니 날마다 문자가 온다. ‘회원님, 보고 싶습니다.’ 열한 달을 다니는 동안에는 한 번도 온 적이 없다.', place: 'office', who: 'meOnly', face: 'home', run: 'phone' },
    { t: '오늘의 운세 앱 값이 만 원에서 만 2천 원으로 올랐다. 카드 명세서를 보던 {짝}이/가 헛기침을 했다. 나는 헬스장이 또 올랐나 보다고 말해 줬다.', place: 'kitchenNight', who: 'couple', face: 'uneasy', run: 'rest', emote: '돈' },
    { t: '헬스장 사물함을 비웠더니 상표도 안 뗀 수건이 네 장 나왔다. {짝}이/가 한 장을 목에 걸고 말했다. “열한 달 다녀서 이거 남았네.”', place: 'living', who: 'couple', face: 'giggle', run: 'rest' },
  ],
  'd-gosam': [
    { t: '일요일 저녁 먹기 2분 전에 {짝}이/가 빈손으로 뛰어 들어왔다. 벌금 만 원을 안 내려고 장바구니를 계산대에 두고 왔다고 한다. 셋이 가지러 갔다.', place: 'door', who: 'family', face: 'giggle', run: 'walk', emote: '땀', light: 'dusk' },
    { t: '등산 모임을 그만둔 {짝}이/가 토요일 새벽마다 눈을 뜬다. 갈 데가 없어서 거실을 왔다 갔다 한다. {아이}이/가 말했다. “그냥 다녀와, 제발.”', place: 'hallway', who: 'partner', face: 'sleepy', run: 'walk', light: 'dusk' },
    { t: '성적표가 나온 날이 하필 목요일이었다. {아이}이/가 리모컨을 들고 앉았다. “예능은 안 건드린다며.” 셋이 끝까지 봤다. 웃긴 데서 아무도 안 웃었다.', place: 'living', who: 'family', face: 'uneasy', run: 'rest', emote: '...', light: 'night', fx: '스트레스-1' },
  ],
  'd-winter-call': [
    { t: '윈터스쿨 버스는 일곱 시 이십 분에 온다. {아이}은/는 타자마자 창문에 이마를 대고 눈을 감는다. 나는 버스가 안 보일 때까지 손을 흔든다.', place: 'street', who: 'child', face: 'sleepy', run: 'ride', light: 'dusk', fx: '스트레스+1' },
    { t: '반장 엄마가 윈터스쿨 급식 사진을 날마다 올린다. 우리가 넘긴 자리다. {아이}은/는 늦게 일어나 그걸 보면서 시리얼을 먹는다. “저기도 콩밥이네.”', place: 'kitchen', who: 'me', face: 'home', run: 'phone', fx: '짜증+1' },
    {
      t: '아침 여덟 시마다 냄비 뚜껑으로 종을 쳤더니 옆집 할아버지가 오셨다. 혼날 줄 알았다. “일요일에도 좀 쳐 줘요. 나 약 먹을 시간이라.”',
      place: 'door', who: 'upstairs', face: 'startled', run: 'talk', emote: '!',
      slip: { t: '자리를 놓친 윈터스쿨에서 또 전화가 왔다. {아이}이/가 먼저 받아서 “갈게요!” 했다. 내년 설명회 안내였다. {아이}이/가 이불을 뒤집어썼다.', place: 'living', who: 'me', face: 'startled', run: 'phone', emote: '!' },
    },
  ],
  // ── 고3 ──
  'd-record': [
    { t: '생기부가 고쳐졌다. {아이}이/가 제 발표가 적힌 칸을 찍어서 할머니한테 보냈다. “글씨가 작아서 안 보인다.” 할머니께 전화로 세 번 읽어 드렸다.', place: 'living', who: 'child', face: 'proud', run: 'phone', fx: '의욕+1' },
    { t: '고친 생기부에는 {아이}이/가 진짜로 한 발표가 적혔다. {짝}하고 나를 앉혀 놓고 면접 연습을 한다. 이제 “열심히 했습니다” 다음 말도 나온다.', place: 'living', who: 'family', face: 'focus', run: 'talk', emote: '땀' },
    { t: '집 앞에서 만난 {이웃} 엄마가 물었다. “저번에 읽어 준 그 발표, 우리 애도 좀 보여 주면 안 돼요?” 남의 거였다고 말하려는데 버스가 왔다.', place: 'street', who: 'moms', face: 'uneasy', run: 'talk', emote: '땀', fx: '짜증+1' },
  ],
  'd-chonghoe': [
    { t: '총회 때 문자로 ‘닭볶음탕’을 보내던 아버지를 마트에서 만났다. 그 집 애도 3월 모의고사를 망쳤다고 한다. 둘이 저녁 얘기만 하다 헤어졌다.', place: 'store', who: 'neighborDad', face: 'home', run: 'talk' },
    { t: '총회에서 받아 적은 여덟 장 뒤에 {아이}이/가 한 장을 끼워 넣었다. ‘저녁 뭐냐는 톡에는 바로 답할 것.’ 밑줄이 두 번 그어져 있다.', place: 'paper', who: 'me', face: 'sulky', run: 'write' },
    { t: '{아이} 방을 치우다가 3월 시험지를 봤다. 학교에 두고 왔다던 그거다. 틀린 문제 옆에 혼자 다시 푼 자국이 있었다. 그 자리에 도로 넣었다.', place: 'roomDay', who: 'meOnly', face: 'quiet', run: 'rest' },
  ],
  'd-cherry': [
    {
      t: '중간고사가 끝난 날 {아이} 휴대폰을 보니 잠금 화면이 벚꽃 사진이다. 구석에 내 엄지가 있다. 시험은 망했다면서 사진은 안 바꿨다.',
      w: 4, place: 'wayHome', who: 'me', face: 'quiet', run: 'phone', fx: '신뢰+1',
      slip: { t: '주차 딱지 4만 원을 내려고 앱을 켰더니 단속 사진이 나왔다. 우리 차 지붕에 벚꽃이 하얗게 앉아 있다. {아이}이/가 그 사진을 보내 달라고 했다.', place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '돈' },
    },
    { t: '시험이 끝나고 약속대로 벚나무 길에 갔다. 꽃은 없고 그늘만 있었다. {아이}이/가 벤치에 눕더니 20분을 잤다. 나는 옆에서 벌레를 쫓았다.', w: 4, place: 'wayHome', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'day', fx: '스트레스-1' },
    { t: '차를 청소하다가 조수석 밑에서 마른 꽃잎을 한 장 봤다. 청소기를 대려니까 {아이}이/가 소리쳤다. 손으로 잡은 건 필통에 있고 이건 예비라고 한다.', place: 'carBack', who: 'me', face: 'startled', run: 'rest', emote: '!', fx: '의욕+1' },
  ],
  'f-formal': [
    { t: '{아이}이/가 금요일마다 {단짝}네 가게에 치킨을 받으러 간다. 안 시킨 날에도 간다. 어제는 빈손으로 들어왔는데 입가에 양념이 묻어 있었다.', place: 'street', who: 'friend', face: 'giggle', run: 'walk', light: 'night', fx: '친구+1' },
    { t: '치킨 봉지에 들어 있던 무 여섯 통이 아직 그대로다. {아이}이/가 {단짝}한테 ‘무 잘 먹었어요’라고 썼다. 또 존댓말이다. 쓰기만 하고 안 보냈다.', place: 'fridge', who: 'child', face: 'quiet', run: 'phone', emote: '...' },
    { t: '{아이}이/가 {단짝}한테 보낸 ‘야’에 답이 왔다. ‘왜.’ 둘이 사흘째 한 글자씩 주고받는다. 답이 올 때마다 {아이}이/가 폰을 엎었다 뒤집는다.', place: 'room', who: 'child', face: 'shy', run: 'phone', emote: '♥' },
  ],
  'd-checkup': [
    { t: '한 달 만에 다시 피를 뽑았다. 수치가 내려갔다. 비결을 묻는 의사 선생님께 {짝}이/가 말했다. “수요일이요.” 프라이팬은 하나 새로 샀다.', w: 4, place: 'hospital', who: 'couple', face: 'home', run: 'talk', fx: '체력+1' },
    { t: '다시 검사한 날 약이 한 알 늘었다. 잠은 몇 시간 주무시냐고 의사 선생님이 물었다. {짝}하고 나는 서로 얼굴만 봤다. 둘 다 눈 밑이 까맸다.', w: 4, place: 'hospital', who: 'couple', face: 'uneasy', run: 'rest', emote: '...', fx: '체력-1' },
  ],
  'f-gram': [
    { t: '{단짝}이/가 잰 대로 간장 38그램을 넣어 제육볶음을 했다. 셋이 한 입씩 먹고 말이 없었다. {아이}이/가 일어나서 간장을 한 번 휙 둘렀다.', place: 'dinner', who: 'family', face: 'giggle', run: 'rest' },
    { t: '간장 때문에 싸운 뒤로 {아이}이/가 {단짝} 문자에 그날그날 답을 한다. 어제는 열두 시까지 했다. 고3 책상 위에서 휴대폰이 자꾸 떨린다.', place: 'desk', who: 'child', face: 'giggle', run: 'phone', light: 'night', fx: '집중-1' },
    { t: '문 앞에 제육볶음 한 통이 놓여 있었다. {단짝}이/가 ‘고3 있어서 그냥 가요’라고 써 놨다. {아이}이/가 슬리퍼를 신고 뛰어나갔다가 혼자 들어왔다.', place: 'door', who: 'child', face: 'startled', run: 'walk', fx: '친구-1' },
  ],
  'd-consult': [
    { t: '원서 마감이 다가오자 상담사가 문자를 보냈다. ‘추가 상담 30만 원.’ {짝}이/가 내 휴대폰을 가져가서 번호를 지웠다. 나는 벌써 외우고 있었다.', place: 'living', who: 'couple', face: 'uneasy', run: 'phone', emote: '돈' },
    { t: '무료 상담에서 처음 듣는 대학 이름을 하나 받아 왔다. {아이}이/가 밤마다 그 학교 지도를 들여다본다. 기숙사에서 편의점까지 4분이라고 한다.', w: 3, place: 'desk', who: 'child', face: 'focus', run: 'rest', light: 'night', fx: '의욕+1' },
    { t: '새벽 한 시에 반장 엄마가 톡을 보냈다. ‘주무세요? 저 그 상담 취소했어요.’ 안 잔다고 답했다. 세 시까지 원서 얘기를 하고 회의에서 졸았다.', place: 'chat', who: 'meOnly', face: 'sleepy', run: 'phone', light: 'night', fx: '체력-1' },
  ],
  'd-laundry': [
    {
      t: '{아이}이/가 욕실 거울 앞에서 {짝}한테 할 말을 연습한다. “나 원서 한 장만….” 내가 지나가면 칫솔을 문다. 나흘째 양치만 하고 나왔다.',
      w: 1, if: (s) => month(s) === 9 && s.week < 3, place: 'hallway', who: 'me', face: 'uneasy', run: 'rest', emote: '땀',
      slip: { t: '욕실 앞에서 한바탕한 뒤로 {짝}이/가 그 과를 몰래 찾아본다. 검색한 걸 안 지워서 알았다. 스물세 번이다. {아이}한테는 아직 한마디도 안 했다.', place: 'screen', who: 'partnerOnly', face: 'quiet', run: 'rest', light: 'night' },
    },
    { t: '{아이}이/가 제 교복을 직접 돌리다가 세제를 반 통 넣었다. 거품이 욕실 문턱을 넘었다. 넣기 전에 주머니마다 손을 넣어 뒤집는 건 잊지 않았다.', place: 'hallway', who: 'me', face: 'startled', run: 'rest', emote: '땀', fx: '스스로+1' },
    { t: '성적표 가루가 묻은 검은 티셔츠를 {짝}이/가 입고 나갔다. 비듬이 심하다는 말을 듣고 왔다. {아이}과/와 나는 샴푸 탓이라고 했다.', place: 'living', who: 'family', face: 'giggle', run: 'rest' },
  ],
  'd-chuseok-again': [
    { t: '사촌이 {아이}한테 안대를 하나 보냈다. {아이}은/는 점심시간마다 그걸 쓰고 엎드려 잔다. 작은아버지는 아직도 둘이 공부 얘기를 한 줄 아신다.', place: 'classroom', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz' },
    { t: '휴학한 사촌이 나한테 문자를 보냈다. ‘저 다음 주부터 빵집에서 일해요. 아빠한테는 비밀이요.’ {짝}한테도 사흘째 말을 못 했다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀', fx: '짜증+1' },
    { t: '밤에 {아이}이/가 사촌이랑 통화하다가 나를 보고 끊었다. 무슨 얘기냐고 물었다. “됐어.” 추석날 베란다에서 불러들였을 때하고 말투가 똑같다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'phone', emote: '...', light: 'night', fx: '신뢰-1' },
  ],
  'd-until': [
    { t: '{아이}이/가 수능 날 계획을 적어 왔다. 데려다줄 사람 {나}, 데리러 올 사람 {다른부모}. 서로 다른 칸이다. {짝}이/가 연필로 두 칸을 이었다.', if: (s) => !s.sat, place: 'paper', who: 'family', face: 'quiet', run: 'write' },
    { t: '저녁을 먹던 {아이}이/가 말했다. “수능 끝나고 셋이 여행 가기로 한 거, 안 가도 돼.” 왜냐고 물었더니 “그냥” 하고 물을 떠서 들어갔다.', if: (s) => !s.sat, place: 'dinner', who: 'family', face: 'quiet', run: 'talk', emote: '...', fx: '스트레스+2' },
    { t: '가족센터 상담실에서 {짝}이/가 먼저 말했다. “애 수능 볼 때까지는 싸울 시간도 없어요.” 상담 선생님은 안 웃고 받아 적으셨다. 50분을 다 썼다.', w: 3, if: (s) => !s.sat, place: 'counsel', who: 'couple', face: 'quiet', run: 'talk', fx: '부부+1' },
  ],
  'e-eve': [
    { t: '수능 날 쓴 보온통에 {아이}이/가 동전을 모은다. 넣을 때마다 뚜껑에서 딸깍 소리가 난다. 전날 밤 셋이 엎드려서 냉장고 밑에서 꺼낸 그 뚜껑이다.', place: 'desk', who: 'child', face: 'home', run: 'rest' },
    { t: '토요일 열한 시에 {아이}을/를 깨우러 가니 코를 곤다. 수능 전날 밤 자는 척하던 {짝}하고 똑같은 코골이다. 이불을 걷으니 웃고 있다.', place: 'roomDay', who: 'child', face: 'giggle', run: 'sleep', emote: 'zzz' },
    { t: '수능 날 안 들고 간 새 보온통을 {짝}이/가 쓴다. 저녁에 국이 그대로 든 채로 돌아왔다. 점심때 뚜껑이 안 열렸다고 한다. {아이}이/가 열어 줬다.', place: 'kitchen', who: 'family', face: 'giggle', run: 'rest', emote: '!' },
  ],
  'e-until': [
    { t: '{짝}과/와 싸우러 놀이터에 나갔다가 추워서 10분 만에 들어왔다. {아이}이/가 시계를 봤다. “오늘은 빨리 끝났네. 호떡은?” 도로 나가서 사 왔다.', place: 'door', who: 'family', face: 'home', run: 'walk', light: 'night' },
    { t: '{아이}은/는 집에 오면 우리 둘이 있는 쪽을 먼저 본다. 어제는 {짝}하고 나란히 앉아 양파를 깠다. {아이}이/가 물었다. “…매워서 우는 거지?”', place: 'kitchenNight', who: 'family', face: 'uneasy', run: 'rest', emote: '?' },
    { t: '{아이}이/가 저녁을 먹고 들어온다고 문자를 보냈다. 이번 주에 네 번째다. {짝}과/와 둘이 앉으니 계란말이가 남는다. 뭘 정했냐고 묻는 사람도 없다.', place: 'dinner', who: 'couple', face: 'quiet', run: 'rest', emote: '...', fx: '신뢰-1' },
  ],
})
