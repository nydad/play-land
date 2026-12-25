'use strict'
// 앞 회차의 아이가 부모가 된 집의 흐르는 줄. 줄 번호가 저장에 남으므로 뒤에만 덧붙인다.
// who 에 elder(아이와 나를 키운 분), elderMe(나와 나를 키운 분)라고 적으면 할머니 줄과 할아버지 줄 둘로 나뉜다.
// 맨 앞의 셋은 앞 회차에서 제일 많이 고른 방식(s.elder.style)마다 글이 다르다.
const linesY = (() => {
  const my = (s) => s.elder || {},
    byStyle = (texts, other) => ({ ...texts, '': other }),
    far = (s) => !!my(s).far,
    near = (s) => !my(s).far,
    split = (s) => my(s).tie === 'twohomes',
    both = (s) => !split(s),
    sib = (s) => !!my(s).sib,
    here = (s) => !grewElsewhere(s) && s.area !== 5
  const rows = [
    // 나를 키운 분은 지금도 그대로시다
    { act: 'me', place: 'living', who: 'meOnly', face: 'giggle', run: 'phone', emote: '♪',
      t: byStyle({
        기다리기: '{동네어른}한테서 전화가 왔는데 아무 말씀이 없다. 왜 그러냐고 했더니 네가 먼저 말할 때까지 기다리는 중이라고 하신다.',
        밀기: '{동네어른}이/가 운동은 하냐고 물으셨다. 일주일에 한 번 한다니까 이왕 하는 거 세 번은 하라고 하신다. 이 나이에도 그러신다.',
        나서기: '회사에서 속상했던 얘기를 했더니 {동네어른}이/가 박 부장 번호를 대라고 하신다. 말리느라 내 화는 다 풀렸다.',
        쉬게: '{동네어른}이/가 토요일 아침에 전화해서 아직 자냐고 물으셨다. 깼다고 하니까 그럼 더 자라고 하고 끊으셨다.',
        돈: '몸살이 났다고 했더니 {동네어른}이/가 치킨을 보내셨다. 어릴 때도 아프면 치킨이었다. 목이 부어서 {아이}이/가 다 먹었다.',
        아끼기: '{동네어른}이/가 우리 집에 오시면 불을 끄고 다니신다. 오늘은 내가 화장실에 있는데 불이 꺼졌다.',
        함께: '{동네어른}이/가 할 말은 다 했는데 전화를 안 끊으신다. 설거지하는 소리라도 같이 듣고 있겠다고 하신다.',
        규칙: '{동네어른}하고 전화는 일요일 저녁 여덟 시에 하기로 했다. 오늘 10분 늦었더니 벌써 부재중 전화가 와 있었다.',
        웃기: '건강 검진이 걱정이라고 했더니 {동네어른}이/가 코에 빨대를 꽂고 영상 통화를 거셨다. 회사 복도에서 받았다.',
        묻기: '{동네어른}이/가 저녁에 뭘 먹었냐고 물으셨다. 김치찌개라고 했더니 누가 끓였냐, 짜냐, {아이}도 먹었냐고 물으신다.',
        정보: '{동네어른}이/가 오려 둔 건강 기사를 봉투에 담아 보내셨다. 밑줄까지 그어져 있다. 옛날에는 전부 입시 기사였다.',
        맡기기: '차를 바꿀까 하고 여쭤봤더니 {동네어른}이/가 네가 알아서 하라고 하신다. 어릴 때 학원을 물어봐도 똑같이 말씀하셨다.',
      }, '{동네어른}이/가 전화해서 밥은 먹었냐고 물으셨다. 먹었다고 했는데 뭘 먹었는지까지 들으셔야 끊으신다.') },
    // 내가 그분처럼 하고 있다
    { act: 'family', place: 'living', who: 'me', face: 'home', run: 'talk', emote: '땀',
      t: byStyle({
        기다리기: '{아이} 방문 앞에서 말할 때까지 기다리다가 다리가 저렸다. {내부모}이/가 밤마다 다리를 주무르시던 이유를 이제 알겠다.',
        밀기: '{아이}한테 하나만 더 풀라고 하려다가 입을 막았다. 내가 어릴 때 제일 듣기 싫던 말이다. {아이}이/가 왜 그러냐고 묻는다.',
        나서기: '{아이}이/가 친구랑 다퉜다길래 그 집에 전화하려다가 폰을 내려놨다. {내부모}이/가 그랬을 때 나도 창피했다.',
        쉬게: '{아이}이/가 졸려 보여서 10분 더 자라고 했다. {내부모}도 나를 그렇게 더 재우셨다. 그래서 나는 자주 지각했다.',
        돈: '{아이} 얼굴이 안 좋길래 뭐 먹고 싶냐고 물었다. 나도 {내부모}처럼 먹을 걸로 풀어 주려고 한다. 떡볶이를 시켰다.',
        아끼기: '아무도 없는 방의 불을 끄고 다니다가 {아이}한테 걸렸다. “방금 {동네어른} 같았어.” 하면서 도로 켠다.',
        함께: '숙제하는 {아이} 옆에 앉아 있다가 내가 먼저 졸았다. 깨 보니 어깨에 {아이} 잠바가 덮여 있다. 침 자국도 있다.',
        규칙: '냉장고에 약속을 한 줄 적어 붙였다. 글씨까지 {내부모}하고 똑같다. {아이}은/는 읽지도 않고 우유만 꺼내 갔다.',
        웃기: '시무룩한 {아이} 앞에서 {내부모}이/가 추시던 춤을 췄다. {아이}은/는 안 웃고 방문을 닫았다. 나도 그때 안 웃었다.',
        묻기: '{아이}한테 오늘 어땠냐고 물었더니 “{나}, 지금 다섯 번째 물어봤어.” 한다. 내가 {내부모}한테 자주 하던 말이다.',
        정보: '{아이} 학원을 비교하느라 식탁에 종이를 가득 펴 놨다. {내부모} 식탁도 늘 이랬다. {아이}은/는 과자만 집어 갔다.',
        맡기기: '{아이}이/가 뭘 입을지 묻길래 알아서 입으라고 했다. 나는 그 말을 듣고 한겨울에 반바지로 나간 적이 있다. 잠바를 챙겨 줬다.',
      }, '{아이}한테 잔소리를 하다가 중간에 멈췄다. {내부모}이/가 나한테 하던 말을 한 글자도 안 틀리고 똑같이 하고 있었다.') },
    // 손주한테는 다르시다
    { act: 'weekend', place: 'grandma', who: 'elder', face: 'giggle', run: 'talk', emote: '♥',
      t: byStyle({
        기다리기: '{동네어른}은/는 {아이} 방문을 그냥 벌컥 여신다. 나 어릴 때는 내가 열 때까지 방문 앞에서 기다리시던 분이다.',
        밀기: '{동네어른}이/가 {아이}한테 공부 그만하고 자라고 하신다. 내가 어릴 때는 한 번도 못 들어 본 말이다.',
        나서기: '{아이}이/가 친구하고 다퉜다는데 {동네어른}은/는 그냥 두라고 하신다. 내 친구 집에는 다 전화하시던 분이다.',
        쉬게: '{동네어른}이/가 {아이}한테 숙제는 했냐고 물으신다. 나한테는 쉬라는 말밖에 안 하시던 분이다. {아이}이/가 나를 째려본다.',
        돈: '{동네어른}이/가 {아이}하고 종일 종이접기를 하셨다. 나한테는 장난감을 쥐여 주고 바로 나가시던 분이다.',
        아끼기: '{동네어른}이/가 {아이}한테 12만 원짜리 운동화를 사 주셨다. 나는 어릴 때 8만 원짜리도 안 된다고 하셨다.',
        함께: '{아이}이/가 배드민턴을 치자고 하니 {동네어른}은/는 무릎이 아파서 구경만 하겠다고 하신다. 나하고는 늘 같이 뛰시던 분이다.',
        규칙: '{동네어른} 댁에서 {아이}이/가 밤 열두 시까지 텔레비전을 봤다. 내가 어릴 때는 아홉 시면 끄시던 분이다.',
        웃기: '{동네어른}이/가 나한테 하시던 농담을 {아이}한테 똑같이 하셨다. {아이}은/는 배를 잡고 웃는데 나는 백 번도 더 들었다.',
        묻기: '{동네어른}이/가 {아이}한테 뭐 먹고 싶냐고 묻고 정말 그걸 해 주셨다. 나한테는 묻기만 하고 된장찌개를 끓이셨다.',
        정보: '{아이}이/가 요즘 입시를 여쭤보니 {동네어른}은/는 또 바뀌었냐며 하나도 모르겠다고 하신다. 내가 고3일 때는 줄줄 외우시던 분이다.',
        맡기기: '{동네어른}이/가 {아이} 신발 끈까지 묶어 주신다. 나는 일곱 살 때부터 혼자 묶었다고 했더니 그게 미안해서 이러는 거라고 하신다.',
      }, '{동네어른}이/가 {아이}한테 밥 먹기 전에 과자를 주신다. 내가 어릴 때는 절대 안 된다고 하시던 분이다.') },

    // 두 할머니
    { act: 'grandma', st: [0, 1], if: (s) => raisedByMom(s) && !on(s, 'separate'), place: 'living', who: 'me', face: 'giggle', run: 'talk', emote: '♪',
      t: '{아이}은/는 {짝}네 할머니는 할머니, 우리 엄마는 {동네어른}라고 부른다. 그런데 “할머니!” 하면 두 분이 다 대답하신다.' },
    { act: 'grandma', st: [0, 1], if: near, place: 'door', who: 'elder', face: 'cheer', run: 'talk', emote: '♥',
      t: '{동네어른}이/가 오셔서 {아이}을/를 내 이름으로 부르셨다. {아이}은/는 “저 {이름}인데요” 하고, 나는 옆에서 “왜?” 하고 대답했다.' },
    { act: 'grandma', st: [0, 1, 2], if: near, place: 'door', who: 'elderMe', face: 'home', run: 'talk', emote: '땀',
      t: '{동네어른}이/가 현관 비밀번호를 또 잊으셨다. 내 생일이라고 알려 드렸더니 생일은 안 잊는데 번호는 헷갈린다고 하신다.' },
    { act: 'grandma', st: [0, 1, 2], if: near, place: 'kitchen', who: 'meOnly', face: 'giggle', run: 'phone', emote: '땀',
      t: '{동네어른}한테서 전화가 세 통이나 왔다. 반찬 통을 돌려 달라는 얘기다. 찾아보니 우리 집에 열한 개나 있었다.' },
    { act: 'grandma', st: [0, 1], if: both, place: 'playground', who: 'child', face: 'cheer', run: 'ride', emote: '♪', light: 'day',
      t: '{다른어른}이/가 {아이}한테 두발자전거를 가르쳐 주셨다. 나한테 가르쳐 주실 때는 도랑에 빠뜨렸는데 이번에는 안 빠뜨렸다고 자랑하신다.' },
    { act: 'grandma', if: both, place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '땀',
      t: '{동네어른}하고 {다른어른}이/가 텔레비전 소리 때문에 또 다투셨다. 번갈아 나한테 전화해서 이르신다. {아이}이/가 “애들 같아” 하고 웃었다.' },
    { act: 'grandma', if: split, place: 'kitchen', who: 'me', face: 'home', run: 'rest', emote: '♪',
      t: '우리 {내부모}하고 {다른어른}은/는 따로 사신다. 생신이 일주일 차이라 케이크를 두 번 산다. {아이}은/는 두 번 먹으니 신났다.' },
    { act: 'grandma', st: [1, 2], place: 'grandma', who: 'elder', face: 'giggle', run: 'cheer', emote: '♪',
      t: '{아이}이/가 {동네어른} 댁 옷장에서 내 고등학교 교복을 찾아 입고 나왔다. {집어른}이/가 사진을 찍자며 나까지 옆에 세우셨다.' },
    { act: 'grandma', st: [0, 1], place: 'grandma', who: 'elder', face: 'proud', run: 'talk', emote: '반짝',
      t: '{동네어른} 댁 문틀에 어릴 때 내 키를 잰 눈금이 남아 있다. {아이}을/를 세워 보니 같은 나이 때 나보다 손가락 하나만큼 크다.' },
    { act: 'grandma', lean: 'social', st: [1, 2], if: near, place: 'chat', who: 'child', face: 'giggle', run: 'phone', emote: '♪',
      t: '{아이}이/가 {동네어른}한테 휴대폰 게임을 가르쳐 드렸다. 어제는 {집어른}이/가 먼저 한 판 하자고 전화하셨다. {아이}이/가 숙제하는 중이라 나는 안 바꿔 드렸다.' },

    // 집에서
    { act: 'morning', st: [0, 1, 2], months: [11, 12, 1, 2], place: 'room', who: 'me', face: 'sleepy', run: 'sleep', emote: 'zzz',
      t: '“해가 중천이다!” 하고 {아이}을/를 깨웠다. {내부모}이/가 나를 깨우던 말이다. {아이}이/가 창문을 보더니 “아직 깜깜한데?” 했다.' },
    { act: 'morning', lean: '-order', st: [0, 1], place: 'door', who: 'child', face: 'uneasy', run: 'walk', emote: '땀',
      t: '{아이}이/가 아침마다 양말 한 짝을 못 찾는다. {동네어른}께 말씀드렸더니 나도 그랬다며 똑같은 양말을 열 켤레 보내셨다.' },
    { act: 'sleep', st: [0, 1, 2], place: 'room', who: 'child', face: 'sleepy', run: 'sleep', emote: 'zzz', light: 'night',
      t: '{아이}이/가 이불을 다 걷어차고 잔다. {내부모}한테 ‘나도 이불 찼어?’ 하고 문자를 보냈더니 ‘지금도 찰걸’ 하고 답이 왔다.' },
    { act: 'sleep', st: [1, 2], place: 'kitchenNight', who: 'meOnly', face: 'quiet', run: 'rest', emote: '...', light: 'night',
      t: '{아이}이/가 안 들어와서 식탁에 앉아 기다렸다. 내가 늦던 날 {내부모}은/는 늘 안 자고 있었으면서 자다 깬 척을 하셨다.' },
    { act: 'rest', st: [0, 1, 2], if: near, place: 'living', who: 'elder', face: 'home', run: 'rest', emote: '♪',
      t: '{아이}한테 누워서 과자 먹지 말라고 하려는데, {동네어른}이/가 그 옆에 똑같이 누워서 드시고 계셨다. 청소기를 가져왔다.' },
    { act: 'family', st: [0, 1, 2], if: near, place: 'places:4', who: 'elder', face: 'shy', run: 'walk', emote: '돈',
      t: '밥을 먹고 {동네어른}하고 서로 돈을 내겠다고 카드를 밀었다. {아이}은/는 창피하다며 먼저 나갔다. 결국 {집어른}이/가 내셨다.' },
    { act: 'weekend', st: [0, 1, 2], months: [1, 2], place: 'grandma', who: 'elder', face: 'proud', run: 'talk', emote: '♪',
      t: '{동네어른} 댁에서 만두를 빚었다. 내가 만든 건 옆구리가 다 터졌고 {아이} 것만 멀쩡하다. {집어른}이/가 {아이}만 칭찬하신다.' },
    { act: 'weekend', lean: 'love3', st: [0, 1], place: 'river', who: 'me', face: 'home', run: 'walk', emote: '...', light: 'day',
      t: '{아이}이/가 {나}은/는 어릴 때 주말에 뭐 했냐고 묻는다. {내부모}하고 싸우고 자전거를 탔다니까 누가 이겼냐고 물었다. 기억이 안 난다.' },
    { act: 'partner', if: (s) => !on(s, 'separate'), place: 'dinner', who: 'family', face: 'giggle', run: 'talk', emote: '땀',
      t: '{짝}이/가 {동네어른}한테 내가 어릴 때 제일 안 먹던 반찬이 뭐냐고 물었다. 오늘 저녁에 가지나물이 나왔다. {아이}도 안 먹는다.' },
    { act: 'partner', if: (s) => !on(s, 'separate'), place: 'kitchen', who: 'couple', face: 'home', run: 'talk', emote: '♪',
      t: '{짝}이/가 {아이} 고집은 누구를 닮았냐고 했다. 우리 {내부모}한테 여쭤봤더니 끝까지 듣지도 않고 나를 닮았다고 하셨다. {짝}만 신이 났다.' },
    { act: 'me', if: (s) => !!my(s).girl === raisedByMom(s), place: 'elevator', who: 'meOnly', face: 'startled', run: 'walk', emote: '!',
      t: '엘리베이터 거울을 보다가 {내부모}이/가 서 있는 줄 알고 놀랐다. {아이}한테 말했더니 자기는 벌써부터 알고 있었다고 한다.' },
    { act: 'me', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', emote: '♥',
      t: '내 생일에 {동네어른}이/가 미역국을 보내셨다. 하나도 안 짜서 여쭤보니 혈압 때문에 싱겁게 드신 지 1년이 됐다고 하신다.' },
    { act: 'me', st: [0, 1, 2], place: 'living', who: 'me', face: 'sulky', run: 'phone', emote: '땀',
      t: '{내부모}한테 전화해서 {아이} 흉을 20분이나 봤다. 끊고 보니 {아이} 방문이 열려 있었다. {아이}이/가 “다 들었어” 한다.' },

    // 학교와 학원
    { act: 'school', lean: '-order', st: [0, 1], place: 'paper', who: 'me', face: 'uneasy', run: 'write', emote: '땀',
      t: '{아이}이/가 안내문을 일주일 늦게 줘서 한 소리 했다. 저녁에 {동네어른}한테 그 얘기를 했더니 내가 어릴 때는 한 달 치를 모아서 줬다고 하신다.' },
    { act: 'study', st: [1, 2], place: 'desk', who: 'me', face: 'focus', run: 'write', emote: '땀',
      t: '{아이}이/가 수학 문제를 물어보길래 설거지할 게 있다고 하고 나왔다. {내부모}도 수학만 물어보면 설거지를 하러 가셨다.' },
    { act: 'academy', st: [0, 1, 2], place: 'paper', who: 'meOnly', face: 'uneasy', run: 'phone', emote: '돈',
      t: '{아이} 학원비를 보내고 {내부모}한테 ‘나 때는 한 달에 얼마 들었어?’ 하고 문자를 보냈다. ‘묻지 마라’ 하고 답이 왔다.' },
    { act: 'academy', st: [0, 1, 2], if: here, place: 'street', who: 'me', face: 'home', run: 'walk', emote: '♪',
      t: '{아이}이/가 다니는 학원은 옛날에 내가 다니던 그 건물이다. 간판은 여러 번 바뀌었는데 2층 화장실 문은 아직도 안 잠긴다.' },
    { act: 'ride-me', st: [1, 2], place: 'carBack', who: 'child', face: 'sleepy', run: 'doze', emote: 'zzz', light: 'night',
      t: '{아이}이/가 차에서 자길래 동네를 한 바퀴 더 돌았다. {내부모}이/가 밤마다 길을 잘못 들었다고 하던 게 이거였다.' },
    { act: 'exam', st: [1, 2], when: -1, place: 'kitchen', who: 'me', face: 'home', run: 'rest', emote: '♪',
      t: '{아이} 시험 전날이라고 {동네어른}이/가 찹쌀떡을 보내셨다. 내 시험 때도 이 떡이었다. {아이}은/는 하나 먹고 나는 네 개를 먹었다.' },
    { act: 'exam', st: [1, 2], when: 0, place: 'living', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...',
      t: '{동네어른}이/가 {아이} 시험은 어떻게 됐냐고 나한테 물으셨다. {아이}한테는 안 물어보신다. 내가 그 질문을 싫어했던 걸 기억하신다.' },
    { act: 'exam', st: [1, 2], when: 1, place: 'living', who: 'meOnly', face: 'home', run: 'phone', emote: '♥',
      t: '{아이} 시험이 끝난 날 {동네어른}이/가 고생했다고 전화하셨다. {아이}을/를 바꿔 드리려고 했더니 “너 고생했다고” 하신다.' },

    // 방학과 날씨
    { act: 'vacation', st: [0, 1], place: 'grandma', who: 'elder', face: 'cheer', run: 'talk', emote: '♪',
      t: '{아이}이/가 {동네어른} 댁에서 며칠 자고 오더니 말투가 똑같아졌다. 나보고 국은 식기 전에 먹으라고 한 소리 한다.' },
    { act: 'vacation', st: [0, 1, 2], place: 'roomDay', who: 'child', face: 'giggle', run: 'rest', emote: '♪',
      t: '{아이}이/가 {동네어른} 댁에서 내가 읽던 만화책을 한 상자 들고 왔다. 둘이 번갈아 읽느라 저녁 설거지가 아침까지 있었다.' },
    { act: 'weather', months: [12, 1, 2], place: 'office', who: 'meOnly', face: 'home', run: 'phone', emote: '♪', light: 'snow',
      t: '눈이 온다고 {동네어른}이/가 미끄러우니 나가지 말라고 전화하셨다. 나는 벌써 회사다. 끊자마자 {아이}한테 똑같은 전화를 했다.' },
    { act: 'weather', st: [0, 1, 2], months: [6, 7, 8, 9], place: 'umbrella', who: 'me', face: 'cheer', run: 'walk', emote: '땀', light: 'rain',
      t: '우산을 안 가져간 {아이}을/를 데리러 갔더니 벌써 다 젖어서 웃고 있다. 어릴 때 나도 저랬다. 그날 {내부모}은/는 안 웃으셨다.' },

    // 동네와 옛날 사람들
    { act: 'neighbor', if: here, place: 'elevator', who: 'me', face: 'startled', run: 'talk', emote: '!',
      t: '엘리베이터에서 만난 할머니가 나를 보고 “너 {첫째} 아니니?” 하셨다. 어릴 때 아랫집에 사시던 분이다. {아이}이/가 옆에서 신기해한다.' },
    { act: 'friend', st: [0, 1], if: (s) => !!my(s).girl === !!s.family.girl, place: 'street', who: 'me', face: 'shy', run: 'talk', emote: '♪',
      t: '길에서 만난 동창이 {아이}을/를 보더니 “너 초등학교 때랑 얼굴이 똑같다” 했다. {아이}은/는 별로 안 좋아하는 눈치다.' },
    { act: 'friend', lean: 'social', st: [0, 1, 2], place: 'roomDay', who: 'friend', face: 'giggle', run: 'talk', emote: '땀',
      t: '{아이}이/가 놀러 온 친구한테 {나} 어릴 때 얘기를 해 준다. 다 {동네어른}한테 들은 거다. 간식을 들고 갔다가 못 들어갔다.' },

    // 내가 고3이던 때
    { act: 'study', st: [2], if: (s) => !!my(s).college, place: 'living', who: 'me', face: 'giggle', run: 'talk', emote: '땀',
      t: '{아이}한테 내 대학교 1학년 때 학점을 말해 줬다. {동네어른}은/는 아직 모르시는 얘기다. 말하지 말라고 치킨을 사 줬다.' },
    { act: 'study', lean: 'love3', st: [2], if: (s) => !!my(s).hired, place: 'living', who: 'me', face: 'home', run: 'talk', emote: '♪',
      t: '{아이}이/가 {나}은/는 열아홉에 받은 첫 월급으로 뭘 했냐고 묻는다. {동네어른} 내복을 사고 남은 돈으로 내 운동화를 샀다고 했다.' },
    { act: 'exam', st: [2], place: 'desk', who: 'me', face: 'sleepy', run: 'talk', emote: '...',
      t: '{아이}이/가 내 고등학교 졸업 앨범을 보다가 {나}은/는 왜 사진마다 졸려 보이냐고 묻는다. 고3이라 그랬다니까 앨범을 덮었다.' },

    // 멀어진 집
    { act: 'me', if: far, place: 'chat', who: 'meOnly', face: 'quiet', run: 'phone', emote: '...', light: 'night',
      t: '{동네어른}한테서 ‘감기 조심해라’ 하고 문자가 왔다. 길게 썼다가 지우고 ‘네’만 보냈다. {아이}한테 ‘ㅇㅇ’을 받고 서운해하던 게 어제다.' },
    { act: 'me', if: far, place: 'chat', who: 'meOnly', face: 'home', run: 'phone', emote: '♥',
      t: '{아이} 사진을 {내부모}한테 보냈다. 바로 읽으셨는데 답이 없다. 저녁에 보니 {내부모} 프로필 사진이 그 사진으로 바뀌어 있었다.' },
    { act: 'weekend', if: far, place: 'living', who: 'me', face: 'quiet', run: 'phone', emote: '...',
      t: '명절도 아닌데 {동네어른}께 전화를 드렸다. 2분을 통화했다. 끊고 나니 {아이}이/가 {나}은/는 왜 회사 전화 받듯이 하냐고 묻는다.' },
    { act: 'grandma', if: (s) => far(s) && on(s, 'yWent'), place: 'living', who: 'me', face: 'home', run: 'phone', emote: '...',
      t: '{아이}이/가 {동네어른}하고 영상 통화를 한다. 나는 화면에 안 나오게 앉아 있었다. {집어른}이/가 “네 {나}도 거기 있지?” 하셨다.' },

    // 같이 자란 형제
    { act: 'me', if: sib, place: 'living', who: 'me', face: 'giggle', run: 'phone', emote: '♪',
      t: '{형제}하고 통화하면서 {내부모} 흉을 30분이나 봤다. {아이}이/가 자기는 나중에 {나} 흉을 누구랑 보냐고 한다.' },
    { act: 'friend', st: [0, 1, 2], if: sib, place: 'door', who: 'child', face: 'cheer', run: 'cheer', emote: '♥',
      t: '{이모}이/가 {아이} 생일에 신발을 보냈다. 크기를 안 물어보고 샀는데 딱 맞는다. 내가 {아이} 나이 때 신던 크기로 골랐단다.' },
    { act: 'money', if: sib, place: 'paper', who: 'meOnly', face: 'home', run: 'phone', emote: '돈',
      t: '{형제}하고 {내부모} 검진비를 반씩 내기로 했다. {형제}이/가 자기가 더 내겠다는 걸 말렸다. 말이 끝나자마자 계좌 번호가 왔다.' },

    // 전에 고른 일의 뒷이야기
    { act: 'sleep', if: (s) => on(s, 'yNote'), place: 'kitchenNight', who: 'meOnly', face: 'home', run: 'write', emote: '♪', light: 'night',
      t: '내 공책에 ‘{아이}이/가 밥을 두 그릇 먹었다’라고 썼다. 쓸 게 없는 날은 반찬만 적는다. {내부모} 공책에 반찬 얘기가 많던 게 이래서였다.' },
    { act: 'me', st: [2], if: (s) => on(s, 'yNote'), place: 'desk', who: 'meOnly', face: 'startled', run: 'write', emote: '!',
      t: '내 공책 끝에 {아이} 글씨로 ‘양말 이제 안 뒤집음’이라고 쓰여 있다. 언제 읽었는지 모르겠다. 오늘 빨래에도 뒤집힌 양말이 나왔다.' },
    { act: 'weekend', if: (s) => on(s, 'yAsk'), place: 'dinner', who: 'me', face: 'home', run: 'talk', emote: '땀',
      t: '{아이}한테 미안했던 일을 하나 말해 줬다. 유치원 재롱 잔치에 늦어서 노래를 못 들은 일이다. {아이}은/는 그건 잊었다며 다른 일을 세 개 말했다.' },
  ]
  // 방식마다 한 줄, 할머니와 할아버지마다 한 줄로 펼친다. 흐르는 줄의 글과 배역은 글자여야 한다.
  const pair = { elder: ['grandma', 'grandpa'], elderMe: ['grandmaMe', 'grandpaMe'] },
    also = (r, test) => ({ ...r, if: (s) => (!r.if || r.if(s)) && test(s) })
  return rows
    .flatMap((r) =>
      typeof r.t === 'string'
        ? [r]
        : Object.entries(r.t).map(([style, t]) => also({ ...r, t }, (s) => (r.t[my(s).style] ? my(s).style : '') === style)),
    )
    .flatMap((r) =>
      pair[r.who] ? [also({ ...r, who: pair[r.who][0] }, raisedByMom), also({ ...r, who: pair[r.who][1] }, (s) => !raisedByMom(s))] : [r],
    )
    // own 은 이 집에서만 나오는 줄이 먼저 뽑히게 하는 몫이다(feed-n.js 와 같다).
    .map((r) => ({ ...r, own: 0.3, if: (s) => nextKid(s) && (!r.if || r.if(s)) }))
})()
feedLines.push(...linesY)
