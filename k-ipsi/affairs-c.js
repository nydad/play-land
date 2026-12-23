'use strict'
// 이어지는 큰일 둘. 짝이 말 안 한 빚(중2 가을부터)과 내 재검사(고1 가을부터). 모양은 affairs.js 맨 위에 적혀 있다.
{
  // ── 짝의 말 안 한 빚 ──
  // 빚과 달마다 낼 돈은 집 형편마다 다르다. 넉넉, 보통, 빠듯 순서다.
  const won = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',') + '만 원'
  const owed = (s) => won([4200, 2400, 1500][s.family.diff])
  // 적금을 깨서 6백만 원을 갚은 집은 달마다 낼 돈도 준다.
  const dues = [[100, 86], [57, 43], [36, 22]]
  const monthly = (s) => won(dues[s.family.diff][+on(s, 'debtPaid')])
  // 적금을 깼는지, 할머니한테 빌렸는지에 따라 남은 빚이 달라진다.
  const leftOver = (s) =>
    won([3900, 2230, 1390][s.family.diff] - (on(s, 'debtPaid') ? 600 : 0) - (on(s, 'debtGran') ? 500 : 0))
  const apart = (s) => on(s, 'separate')
  const earning = (s) => !on(s, 'jobless')
  const granKnows = (s) => on(s, 'debtGran') || on(s, 'debtGranKnows')
  // 빚을 갚은 줄은 집마다 나가는 돈이 다르다. 글은 같고 돈만 다른 줄을 만들어 그 집 것 하나만 나오게 한다.
  const paid = (r) =>
    dues.flatMap((pair, d) => pair.map((n, k) => ({ ...r, fx: '현금-' + n, if: (s) => s.family.diff === d && +on(s, 'debtPaid') === k })))

  affairs.debt = {
    name: '말 안 한 빚',
    who: 'couple',
    open: 'w-debt',
    when: (s) => s.turn >= 66 && s.turn <= 82 && !on(s, 'separate') && !on(s, 'jobless'),
    odds: 0.5,
    heat: 68,
    creep: 2.6,
    push: { 부부: -46, 예민: 30, 체력: -14, 배우자: -18, 스트레스: 16 },
    help: { role: ['us', 'work'], dir: ['save'] },
    aid: '‘우리 둘을 챙긴다’, ‘돈을 더 번다’, ‘돈을 아낀다’ 가운데 하나를 고르면 잦아들어요.',
    why: '{짝}이/가 나 몰래 진 빚이 나왔다. 빚 때문에 부부 사이가 매주 나빠진다. 둘이 마주 앉거나, 돈을 더 벌거나, 아끼면 싸우는 날이 줄어든다.',
    say: {
      hot: ['“돈 얘기 지금 하지 마.”', '“그걸 왜 이제 말해?”', '문자가 오면 서로 얼굴부터 본다', '“나 할 말 없어.”'],
      mid: ['“이번 달 건 냈어.”', '영수증을 안 버리고 모은다', '밥 먹으라는 말만 한다'],
      ease: ['“산책이나 갈까?”', '“이번 달은 좀 남았네.”', '영수증을 같이 더한다'],
    },
    lines: [
      // 한창일 때
      { when: 'hot', t: '{짝}이/가 전화를 받으러 베란다로 나갔다. 들어와서는 보험 광고였다고 했다. 광고 전화를 4분이나 받고 있었다.', place: 'living', who: 'partnerOnly', face: 'uneasy', run: 'phone' },
      { when: 'hot', t: '우편함을 하루에 두 번 열어 본다. 오늘은 피자 전단지 두 장뿐이었다. 그걸 들고 계단에 앉아 있다가 올라왔다.', place: 'door', who: 'meOnly', face: 'uneasy', run: 'walk' },
      { when: 'hot', t: '새벽 한 시에 깨서 물을 마시러 나갔다. {짝}이/가 불도 안 켜고 식탁에 앉아 있었다. 나는 물을 안 마시고 도로 들어왔다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
      { when: 'hot', t: '마트에서 {짝}이/가 고기를 담길래 비싸다고 내가 도로 꺼냈다. {짝}은/는 아무 말도 안 하고 두부를 담았다.', place: 'store', who: 'couple', face: 'quiet', run: 'walk' },
      ...paid({ when: 'hot', t: '저녁을 먹는데 이번 달 빚이 빠져나갔다는 문자가 왔다. {짝}도 나도 숟가락을 놓았다. {아이}만 계속 먹었다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'phone', emote: '돈' }),
      { when: 'hot', t: '“그 돈이면 {아이} 학원을 몇 년은 보냈어.” 내가 말하자 {짝}이/가 밥그릇을 들고 일어났다. 밥이 반 넘게 남아 있었다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', emote: '욱', light: 'night' },
      { when: 'hot', t: '{짝}이/가 휴대폰을 엎어 놓고 씻으러 갔다. 물소리가 나는 동안 나는 그 휴대폰만 봤다. 뒤집어 보지는 않았다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'rest', light: 'night' },
      { when: 'hot', t: '통장 비밀번호를 서로 알려 주기로 했다. {짝} 비밀번호는 우리 결혼기념일이었다. 나는 그 네 자리를 한 번 틀리게 눌렀다.', place: 'living', who: 'couple', face: 'quiet', run: 'phone' },
      { when: 'hot', t: '친구들이 모임 회비를 보내라고 했다. ‘돈이 없어서’라고 썼다가 지우고 ‘{아이} 시험이라서’라고 고쳐 보냈다.', place: 'chat', who: 'meOnly', face: 'quiet', run: 'phone' },
      { when: 'hot', t: '저녁을 먹던 {아이}이/가 우리를 번갈아 봤다. “둘이 싸웠어?” 안 싸웠다고 둘이 동시에 대답했다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk' },
      { when: 'hot', t: '회사에서 달력을 보며 월급날까지 며칠인지 셌다. 박 부장이 뭘 그렇게 세느냐고 물었다. 회의 날짜를 센다고 했다.', place: 'office', who: 'boss', face: 'uneasy', run: 'down' },
      { when: 'hot', t: '빨래를 꺼내는데 {짝} 바지 주머니에서 물에 불은 종이가 나왔다. 펴 보니 대출 상담 전화번호가 적혀 있었다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'down' },
      { when: 'hot', t: '{짝} 손에 결혼반지가 없었다. 팔았느냐고 물었다. 살이 쪄서 안 들어간다고 했다. 서랍을 열어 보니 반지가 있기는 했다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk' },
      { when: 'hot', t: '“왜 말 안 했어?” 내가 또 물었다. “말하면 이럴 줄 알았으니까.” {짝}이/가 또 그렇게 대답했다. 어제도 똑같이 했던 말이다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', emote: '욱', light: 'night' },
      { when: 'hot', t: '뉴스에 코인이 올랐다는 얘기가 나왔다. {짝}이/가 얼른 채널을 돌렸다. 홈쇼핑에서 프라이팬을 팔고 있었다. 둘이 그걸 끝까지 봤다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
      { when: 'hot', t: '내 겨울 코트를 중고 장터에 올렸다. {짝}이/가 보더니 자기 걸 팔겠다고 했다. 서로 자기 걸 팔겠다고 하다가 언성이 높아졌다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', emote: '욱' },
      ...paid({ when: 'hot', t: '이번 달 낼 돈이 이틀 늦었다고 전화가 왔다. {짝}은/는 전화를 받는 내내 “죄송합니다”만 했다. 나는 부엌 불을 켰다가 껐다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'phone', emote: '돈', light: 'night' }),
      { when: 'hot', t: '{아이}이/가 방문을 닫으면서 말했다. “싸울 거면 나 이어폰 끼고 나서 해.” 우리는 그때 그냥 앉아 있었다.', place: 'shutDoor', who: 'child', face: 'sulky', run: 'rest', light: 'night' },
      // 아직 남아 있을 때
      { when: 'mid', t: '{짝}이/가 기름값을 아낀다고 자전거로 출근한다. 바지 끝에 까만 기름이 묻어 왔다. 바지를 양말 안에 넣고 타라고 말해 줬다.', place: 'door', who: 'partnerOnly', face: 'home', run: 'ride', if: earning },
      ...paid({ when: 'mid', t: '이번 달 빚을 보내고 나서 {짝}이/가 종이에 줄을 하나 그었다. 앞으로 그을 줄이 그 밑에 쉰 개쯤 남았다.', place: 'paper', who: 'couple', face: 'quiet', run: 'write', emote: '돈' }),
      { when: 'mid', t: '외식 대신 집에서 삼겹살을 구웠다. {짝}이/가 제 고기를 {아이} 밥 위에 올려놨다. {아이}이/가 그걸 {짝} 밥 위로 돌려놨다.', place: 'dinner', who: 'family', face: 'home', run: 'rest' },
      { when: 'mid', t: '{짝}이/가 아끼던 카메라를 중고로 팔았다. 산 사람이 가방째 메고 골목을 돌아갈 때까지 둘이 서서 봤다.', place: 'street', who: 'couple', face: 'quiet', run: 'walk', fx: '현금+28' },
      { when: 'mid', t: '마트에서 시식 만두를 하나씩 먹었다. “하나 더 먹을까?” {짝}이/가 물었다. 이번 주에 {짝}이/가 나한테 먼저 건 첫 말이다.', place: 'store', who: 'couple', face: 'home', run: 'walk' },
      { when: 'mid', t: '“오늘은 코인 앱 안 열어 봤어.” 묻지도 않았는데 {짝}이/가 말했다. 나는 “알았어” 하고 빨래를 마저 갰다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', if: (s) => !on(s, 'debtAppOff') },
      { when: 'mid', t: '은행에서 문자가 왔다. {짝}이/가 나를 불러서 같이 열었다. 이번 달 이자를 잘 받았다는 문자였다.', place: 'chat', who: 'couple', face: 'quiet', run: 'phone' },
      { when: 'mid', t: '회식에서 누가 코인으로 차를 바꿨다고 했다. 다들 어떤 코인이냐고 물었다. 나는 물컵을 들고 화장실에 갔다.', place: 'snack', who: 'meOnly', face: 'quiet', run: 'walk', light: 'night' },
      { when: 'mid', t: '달마다 저절로 나가는 돈을 찾아봤다. 안 보는 영화 앱이 세 개였다. {짝}도 나도 자기가 신청한 게 아니라고 했다.', place: 'screen', who: 'couple', face: 'home', run: 'phone' },
      { when: 'mid', t: '편의점에서 {아이}이/가 삼각김밥을 들었다가 놓았다. “집에 가서 먹을래.” 빚 얘기를 안 뒤로 자꾸 그런다. 내가 두 개를 집었다.', place: 'store', who: 'me', face: 'quiet', run: 'walk', if: (s) => on(s, 'debtTold') },
      { when: 'mid', t: '“요즘 둘이 왜 작게 말해?” {아이}이/가 물었다. 아무것도 아니라고 했다. 설거지하던 {짝}이/가 물을 더 세게 틀었다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'talk', if: (s) => !on(s, 'debtTold') && s.seen['w-debt-kid'] == null },
      { when: 'mid', t: '박 부장이 요즘은 왜 커피를 안 사 마시느냐고 물었다. 속이 안 좋다고 했다. 내 서랍에는 집에서 가져온 커피 믹스가 들어 있다.', place: 'office', who: 'boss', face: 'home', run: 'talk' },
      { when: 'mid', t: '밤에 둘이 영수증을 더했다. {짝}이/가 금액을 부르고 내가 적었다. 지난달보다 19만 원을 덜 썼다. {짝}이/가 볼펜 뚜껑을 닫았다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'write', light: 'night', fx: '현금+19' },
      { when: 'mid', t: '할머니가 반찬을 한 상자 보내셨다. 받는 사람 자리에 {짝} 이름이 아니라 내 이름이 적혀 있다. 맨 위는 {짝}이/가 좋아하는 멸치볶음이다.', place: 'kitchen', who: 'couple', face: 'quiet', run: 'walk', if: granKnows },
      { when: 'mid', t: '학원에 갈 시간인데 {아이}이/가 놀이터 그네에 앉아 있었다. 끊은 걸 깜빡하고 가방을 메고 나왔다고 한다. 같이 걸어 들어왔다.', place: 'playground', who: 'me', face: 'quiet', run: 'walk', light: 'dusk', if: (s) => on(s, 'debtCut') },
      { when: 'mid', t: '“나도 힘들어.” {짝}이/가 말했다. “누구 때문인데?” 내가 말했다. 그 뒤로 이틀 동안은 둘 다 밥 먹으라는 말만 했다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', emote: '...', light: 'night' },
      ...paid({ when: 'mid', t: '빚 갚는 날이 토요일이라 돈은 월요일에 나간다고 한다. {짝}이/가 통장에 돈을 넣어 두고 주말 내내 그대로 있는지 들여다봤다.', place: 'bank', who: 'partnerOnly', face: 'uneasy', run: 'phone', emote: '돈' }),
      { when: 'mid', t: '옆집이 차를 바꿨다. 주차장에서 {짝}이/가 비닐도 안 뜯은 새 차를 한 바퀴 돌아봤다. 우리 차 문은 두 번 당겨야 열린다.', place: 'carFront', who: 'couple', face: 'quiet', run: 'walk' },
      { when: 'mid', t: '{짝} 생일이었다. 미역국을 끓이고 선물은 안 샀다. {아이}이/가 물었다. “선물은?” {짝}이/가 국을 가리켰다. “이거 받았잖아.”', place: 'dinner', who: 'family', face: 'quiet', run: 'talk' },
      { when: 'mid', t: '자다가 {짝} 휴대폰이 울렸다. 둘 다 벌떡 일어났다. 배터리가 없다는 소리였다. {짝}이/가 휴대폰을 나한테 주고 도로 누웠다.', place: 'living', who: 'couple', face: 'startled', run: 'sleep', light: 'night' },
      // 잦아들 때
      { when: 'ease', t: '{짝}이/가 걷자고 했다. 돈 얘기를 하려나 했는데 동네를 다 돌 때까지 안 나왔다. 꽈배기를 사서 하나씩 먹었다.', place: 'street', who: 'couple', face: 'home', run: 'walk', light: 'dusk' },
      { when: 'ease', t: '마트에서 {짝}이/가 고기를 담았다. 나는 두부를 담았다. 이번에는 둘 다 계산대에 올렸다.', place: 'store', who: 'couple', face: 'home', run: 'walk' },
      { when: 'ease', t: '“다음 달부터 이자가 2만 원 줄어.” {짝}이/가 문자를 보여 줬다. 나는 달력에 ‘2만 원’이라고 적고 동그라미를 쳤다.', place: 'chat', who: 'couple', face: 'home', run: 'phone' },
      { when: 'ease', t: '새벽에 깨서 부엌에 나가 봤다. 식탁에 아무도 없었다. {짝}은/는 안방에서 코를 골고 있었다. 물을 한 컵 다 마시고 누웠다.', place: 'kitchenNight', who: 'meOnly', face: 'home', run: 'rest', light: 'night' },
      { when: 'ease', t: '우편함을 나흘 만에 열었다. 가스 요금 고지서하고 {아이} 학교에서 온 안내문이 있었다. 안내문부터 뜯었다.', place: 'door', who: 'meOnly', face: 'home', run: 'walk' },
      { when: 'ease', t: '“우리 여행 갈 돈 따로 모을까?” {짝}이/가 물었다. 한 달에 3만 원씩 넣기로 했다. 어디로 갈지는 {아이}한테 맡겼다.', place: 'kitchen', who: 'couple', face: 'home', run: 'talk', fx: '현금-3' },
      { when: 'ease', t: '할머니가 {짝} 밥을 꾹꾹 눌러 담으셨다. “너도 먹어라.” 그다음에 내 밥도 똑같이 꾹꾹 눌러 담으셨다.', place: 'grandma', who: 'family', face: 'home', run: 'rest', if: granKnows },
      { when: 'ease', t: '친구 모임에 몇 달 만에 나갔다. 그동안 왜 안 왔느냐고들 했다. 집에 일이 좀 있었다고 했다. 회비는 내가 제일 먼저 냈다.', place: 'snack', who: 'meOnly', face: 'home', run: 'talk', light: 'night' },
      { when: 'ease', t: '뉴스에 코인 얘기가 나왔다. {짝}이/가 텔레비전에 대고 “하지 마세요” 했다. {아이}이/가 먼저 웃었고 나도 웃었다.', place: 'living', who: 'family', face: 'giggle', run: 'rest', light: 'night', if: (s) => on(s, 'debtTold') },
      ...paid({ when: 'ease', t: '빚 갚는 날인데 싸우지 않고 지나갔다. {짝}이/가 “냈어” 했고 나는 “응” 했다. 그러고 셋이 귤을 까먹었다.', place: 'living', who: 'family', face: 'home', run: 'rest', emote: '돈' }),
    ],
    beats: [
      { id: 'w-debt-pay', after: 3 },
      { id: 'w-debt-again', after: 3, if: (s, a) => a.heat >= 44 },
      { id: 'w-debt-cut', after: 3 },
      { id: 'w-debt-kid', after: 3, if: (s) => !on(s, 'debtTold') },
      { id: 'w-debt-gran', after: 3, if: (s, a) => a.heat >= 26 },
    ],
    good: 'w-debt-good',
    bad: 'w-debt-bad',
    min: 13,
    max: 24,
    letter: {
      good: '우리 집에 빚 있을 때 {나}이랑/랑 {다른부모}이/가 월급날마다 식탁에 같이 앉아 있던 거, 나 방에서 다 봤어. 그래서 덜 무서웠어.',
      bad: '냉장고에 붙어 있던 반으로 나눈 종이 말이야. 내 이름을 어느 쪽에 쓰나, 나 그거 매일 봤어.',
    },
  }

  affairStories.push(
    {
      id: 'w-debt',
      chain: true,
      topic: '돈',
      place: 'kitchen',
      tag: '저녁 식탁',
      who: 'meOnly',
      face: 'startled',
      tone: 'upset',
      alarm: 'letter',
      form: 'letter',
      title: '우편함에 온 모르는 은행 봉투',
      lines: (s) => [
        '{짝} 고객님의 신용대출 안내입니다.',
        '남은 대출금: ' + owed(s),
        '이번 달 내실 돈: ' + monthly(s),
        '아직 이번 달 돈이 들어오지 않았습니다.',
      ],
      text: '우리 집은 이 은행을 안 쓴다. 그런데 받는 사람이 {짝}이다. 봉투는 내가 벌써 뜯었고, {짝}은/는 욕실에서 머리를 말리고 있다.',
      pick: [
        {
          say: '욕실 문을 열고 바로 묻는다',
          mark: '묻기',
          fx: '부부-6 짜증+4 스트레스+5',
          heat: -7,
          then: '“등록금 좀 불려 보려고 했어.” {짝}이/가 젖은 머리로 욕조에 걸터앉았다. 주식으로 잃고, 그걸 메우려고 대출을 받아 코인을 샀다고 했다. {아이} 방에서 의자 끄는 소리가 났다. 둘 다 거기서 말을 멈췄다.',
          who: 'couple',
          place: 'living',
          light: 'night',
        },
        {
          say: '봉투를 식탁에 두고 말해 주길 기다린다',
          mark: '기다리기',
          fx: '체력-6 짜증+6 스트레스-2',
          heat: 4,
          then: '이튿날 아침에 봉투가 없어졌다. {짝}은/는 아무 말도 안 했다. 나흘째 밤, 불을 끄고 누웠는데 {짝}이/가 천장을 보고 말했다. “주식으로 잃었어. 그거 메우려고 대출받아서 코인을 샀어.” 나는 나흘을 못 잤다.',
          who: 'couple',
          place: 'living',
          tag: '안방',
          light: 'night',
          face: 'quiet',
        },
        {
          say: '{아이}이/가 잠들면 통장을 다 꺼내 놓는다',
          mark: '함께',
          fx: '체력-8 부부-4 짜증+3',
          heat: -11,
          then: '{짝}이/가 주식으로 잃은 돈부터 말했다. 그걸 메우려고 대출을 받아 코인을 샀고, 그것도 잃었다고 했다. 나는 숫자를 하나씩 받아 적었다. 다 적으니 새벽 두 시였다. 종이를 어디에 둬야 할지 몰라서 손에 들고 있었다.',
          who: 'couple',
          place: 'kitchenNight',
          light: 'night',
          face: 'quiet',
        },
      ],
    },
    {
      id: 'w-debt-pay',
      chain: true,
      if: (s) => !on(s, 'separate'),
      topic: '돈',
      place: 'bank',
      who: 'couple',
      face: 'uneasy',
      tone: 'awkward',
      alarm: 'calendar',
      title: '은행 창구에 둘이 나란히 앉았다',
      text: (s) =>
        '“지금대로면 달마다 ' +
        monthly(s) +
        '씩 5년을 갚으셔야 해요.” 은행 직원이 계산기를 우리 쪽으로 돌렸다. {짝}이/가 나 몰래 코인을 사느라 진 빚이 ' +
        owed(s) +
        '이다. {짝}은/는 번호표를 접고 또 접는다.',
      pick: [
        {
          say: '여행 적금을 깨서 6백만 원을 갚는다',
          mark: '돈',
          fx: '현금-600 부부+4 의욕-3',
          heat: -15,
          flag: 'debtPaid',
          then: '적금 이름이 ‘셋이 제주도’였다. 직원이 그 이름을 소리 내어 읽고 정말 깨겠느냐고 물었다. 둘 다 고개만 끄덕였다. 집에 오는 버스에서 {짝}이/가 창밖을 보고 말했다. “{아이}한테는 내가 말할게. 제주도 못 간다고.”',
          face: 'quiet',
        },
        {
          say: '신용회복위원회에 가서 상담을 받는다',
          mark: '정보',
          fx: '체력-7 짝체력-6 부부+3',
          heat: -10,
          then: '번호표를 뽑고 두 시간을 기다렸다. 우리 또래가 많았다. 상담해 주는 분이 이자를 낮춰 나눠 갚는 길을 짚어 주고, 카드부터 줄이라고 했다. {짝}이/가 지갑에서 카드 네 장을 꺼내 책상에 놓았다. 나는 그중에 두 장을 처음 봤다.',
          place: 'office',
          tag: '상담 창구',
          tone: 'listen',
        },
        {
          say: '“그냥 5년 동안 나눠 낼게요”',
          mark: '기다리기',
          fx: '체력+4 짜증+4 부부-3',
          heat: 5,
          then: '서명 두 번에 끝났다. 직원이 종이컵에 물을 떠 줬는데 둘 다 안 마셨다. 집에 와서 계산기를 두드려 봤다. 첫 달에 내는 돈은 반이 이자다. {짝}이/가 “그래도 숨은 쉬겠다” 했다. 나는 계산기를 껐다.',
          tone: 'tired',
        },
      ],
    },
    {
      id: 'w-debt-again',
      chain: true,
      if: (s) => !on(s, 'separate') && !on(s, 'jobless'),
      topic: '부부',
      place: 'living',
      tag: '새벽 두 시, 안방',
      who: 'couple',
      face: 'startled',
      tone: 'upset',
      alarm: 'phone',
      light: 'night',
      title: '새벽 두 시에 온 대출 문자',
      text: '‘고객님, 대출금 300만 원이 입금됐습니다.’ {짝} 휴대폰이 켜져서 잠이 깼다. 코인으로 진 빚을 나한테 들킨 지 두 달도 안 됐는데 또 빌렸다. {짝}이/가 눈을 떴다. “이번에 오르면 지난번 거 다 메울 수 있어.”',
      pick: [
        {
          say: '그 자리에서 300만 원을 돌려보내게 한다',
          mark: '나서기',
          fx: '부부-5 체력-6 짜증+5',
          heat: -11,
          flag: 'debtAppOff',
          then: '빌린 지 2주 안이면 물릴 수 있다고 쓰여 있었다. {짝}이/가 비밀번호를 세 번 틀렸다. 네 번째에 돈이 돌아갔다. 코인 앱도 지우게 했다. 앱이 있던 자리로 {아이} 급식 앱이 한 칸 당겨져 왔다. 둘이 그 화면을 보고 있었다.',
          face: 'quiet',
        },
        {
          say: '{짝} 월급 통장을 내가 맡겠다고 한다',
          mark: '규칙',
          fx: '부부-9 짜증-4 짝체력-4',
          heat: -14,
          then: '아침에 300만 원을 도로 갚고 {짝} 통장과 카드를 내 서랍에 넣었다. {짝}은/는 출근할 때마다 나한테 만 원을 받아 간다. 목요일에는 손을 안 내밀고 그냥 나갔다. 그날 저녁에 {짝}은/는 회사에서 집까지 걸어왔다.',
          place: 'door',
          face: 'quiet',
          light: 'day',
        },
        {
          say: '못 본 척하고 돌아눕는다',
          mark: '기다리기',
          fx: '현금-210 부부+3 짜증-2',
          heat: 13,
          then: '300만 원은 열하루 만에 90만 원이 됐다. 모자란 돈은 우리 통장에서 나갔다. {짝}은/는 그동안 반찬을 자꾸 내 앞으로 밀어 줬다. 설거지도 다 했다. 일주일이 지나서야 {짝}이/가 물었다. “그날 안 잤지?” 안 잤다고 했다.',
          place: 'kitchenNight',
          face: 'quiet',
        },
      ],
    },
    {
      id: 'w-debt-cut',
      chain: true,
      if: (s) => !on(s, 'separate') && has(s, 'academy'),
      topic: '학원',
      place: 'kitchenNight',
      who: 'couple',
      face: 'uneasy',
      tone: 'awkward',
      title: '{짝}이/가 학원을 끊자고 한다',
      text: (s) =>
        '“{아이} 학원 하나만 끊으면 안 될까?” {짝}이/가 물었다. {짝}이/가 몰래 진 빚을 갚느라 달마다 ' +
        monthly(s) +
        '이 나간다. 말을 꺼낸 {짝}은/는 고개를 못 든다. 방에서는 {아이}이/가 바로 그 학원 숙제를 하고 있다.',
      pick: [
        {
          say: '학원을 끊고 {아이}한테 까닭을 말한다',
          mark: '함께',
          board: '-academy',
          fx: '신뢰+4 스트레스+7 의욕-3',
          heat: -10,
          flag: 'debtTold',
          then: '{아이}이/가 끝까지 듣고 물었다. “얼마인데?” 말해 줬다. {아이}은/는 {다른부모}을/를 보고, 나를 보고, 하던 숙제를 덮었다. “그럼 이건 안 해도 되네.” 학원 책은 일주일이 지나도 책상에 그대로 있었다.',
          who: 'family',
          face: 'quiet',
          tone: 'listen',
        },
        {
          say: '“당분간 쉬자”고만 하고 학원을 끊는다',
          mark: '규칙',
          board: '-academy',
          fx: '신뢰-5 부부+4 의욕-2',
          heat: -7,
          flag: 'debtCut',
          then: '“나 뭐 잘못했어?” {아이}이/가 처음 한 말이다. 그런 거 아니라고 했다. 왜 끊느냐고 또 물어서 학원이 멀어서 그런다고 했다. 걸어서 7분 거리다. {아이}은/는 더 안 묻고 내 얼굴만 보다가 방으로 들어갔다.',
          place: 'door',
          who: 'me',
          face: 'uneasy',
        },
        {
          say: '학원은 두고 내가 토요일에도 일한다',
          mark: '밀기',
          fx: '체력-10 부부-4 현금+60 의욕+3',
          heat: -3,
          then: '토요일마다 {짝}이/가 도시락을 싸 준다. 고맙다고 하면 되는데 그 말이 안 나온다. 셋째 주에는 도시락 밑에서 쪽지가 나왔다. ‘미안해.’ 뚜껑을 덮고 앉아 있다가 식은 밥을 먹었다. 쪽지는 버리지 않고 지갑에 넣었다.',
          place: 'office',
          who: 'meOnly',
          face: 'quiet',
          tone: 'tired',
          light: 'day',
        },
      ],
    },
    {
      id: 'w-debt-kid',
      chain: true,
      if: (s) => !on(s, 'separate'),
      topic: '가족',
      place: 'kitchenNight',
      who: 'family',
      face: 'uneasy',
      tone: 'awkward',
      title: '{아이}이/가 빚 얘기를 들었다',
      text: (s) =>
        (on(s, 'debtCut') ? '“학원 끊은 거, 돈 때문이었어?”' : '“' + owed(s) + '이 뭐야?”') +
        ' {아이}이/가 물컵을 들고 부엌 앞에 서 있다. 우리는 {짝}이/가 코인으로 진 빚 얘기를 하던 중이었다. 목소리를 낮춘다고 낮췄다. 언제부터 들었는지 컵이 벌써 비어 있다.',
      pick: [
        {
          say: '앉히고 얼마인지까지 다 말해 준다',
          mark: '함께',
          fx: '신뢰+6 스트레스+8 체력-3',
          heat: -9,
          flag: 'debtTold',
          then: (s) =>
            '“그럼 나 ' +
            (year(s) >= 7 ? '대학은' : '고등학교는') +
            ' 갈 수 있어?” {아이}이/가 물었다. {짝}이/가 그제야 고개를 들었다. “갈 수 있어. 갚는 건 내가 할 일이고.” {아이}은/는 대답을 안 했다. 물컵을 씻어서 엎어 놓고 방으로 들어갔다.',
          tone: 'listen',
        },
        {
          say: '“어른들 일이야. 들어가서 자”',
          mark: '기다리기',
          fx: '짜증-3 신뢰-7 부부+2 스트레스+4',
          heat: 6,
          then: (s) =>
            '“응.” {아이}이/가 들어갔다. 이튿날 충전기를 빌리러 갔다가 {아이} 휴대폰 화면을 봤다. ‘빚 ' +
            owed(s) +
            '이면 집 망하나요’라고 검색해 놓았다. 답이 열한 개 달려 있었다. 나는 충전기를 안 가지고 나왔다.',
          place: 'room',
          who: 'me',
        },
        {
          say: '{짝}한테 직접 말하라고 하고 비켜 준다',
          mark: '맡기기',
          fx: '짝신뢰-6 신뢰+3 부부-3 스트레스+4',
          heat: -11,
          flag: 'debtTold',
          then: '방에 들어가 있었다. 벽 너머로 {짝} 목소리가 세 번 끊겼다. {아이}은/는 한마디만 했다. “왜 그랬어?” 그 뒤로는 아무 소리도 안 났다. 나가 보니 둘이 식탁 양쪽 끝에 앉아 있고, {짝} 앞에 휴지가 쌓여 있었다.',
          face: 'quiet',
          tone: 'tears',
        },
      ],
    },
    {
      id: 'w-debt-gran',
      chain: true,
      if: (s) => !on(s, 'separate'),
      topic: '할머니',
      place: 'living',
      who: 'couple',
      face: 'uneasy',
      tone: 'call',
      alarm: 'phone',
      title: '“너희 집에 무슨 일 있지?”',
      text: '“걔가 지난주에 나한테 이자가 몇 퍼센트냐고 묻더라.” {짝}의 어머니, 그러니까 {아이} 할머니가 전화하셨다. {짝}이/가 코인으로 빚을 진 얘기는 아직 안 드렸다. 옆에서 {짝}이/가 두 팔로 엑스 자를 만든다.',
      pick: [
        {
          say: '사실대로 말씀드리고 돈을 빌린다',
          mark: '나서기',
          fx: '부부-8 짝체력-5 짜증-5',
          heat: -15,
          flag: 'debtGran',
          then: '이튿날 할머니가 보내신 5백만 원이 들어왔고, 그날로 빚을 갚는 데 다 나갔다. {짝}은/는 며칠 동안 나하고 눈을 안 맞췄다. 그 뒤로 할머니는 전화를 끊을 때마다 물으신다. “밥은 먹고 사냐?”',
          face: 'quiet',
        },
        {
          say: '“아무 일 없어요” 하고 끊는다',
          mark: '기다리기',
          fx: '부부+6 체력-5 짜증+4',
          heat: 5,
          then: '“그래, 없으면 됐다.” 전화를 끊자 {짝}이/가 고맙다고 했다. 이틀 뒤에 쌀 20킬로하고 김치 두 통이 왔다. 상자에 할머니 글씨로 ‘아껴 먹어라’라고 쓰여 있었다. 늘 많이 먹으라고만 하시던 분이다.',
          place: 'kitchen',
          tone: 'awkward',
        },
        {
          say: '{짝}한테 전화기를 넘긴다',
          mark: '맡기기',
          fx: '부부-4 짝체력-7 체력+3',
          heat: -10,
          flag: 'debtGranKnows',
          then: '{짝}이/가 전화기를 두 손으로 받았다. “엄마, 나 사고 쳤어.” 그 말만 하고 다음 말을 못 했다. 할머니 목소리가 나한테까지 들렸다. “애는 아냐?” 할머니가 제일 먼저 물으신 건 돈이 아니라 {아이}이었다.',
          tone: 'tears',
        },
      ],
    },
    {
      id: 'w-debt-good',
      chain: true,
      topic: '부부',
      place: 'kitchenNight',
      who: 'couple',
      face: 'home',
      tone: 'listen',
      light: 'night',
      title: '{짝}이/가 통장을 먼저 보여 줬다',
      text: (s) =>
        '“이번 달 것도 냈어. 볼래?” ' +
        (apart(s) ? '따로 지내는 {짝}이/가 집에 들렀다가' : '밤에 {짝}이/가') +
        ' 통장 앱을 켜서 내 앞에 놓았다. 나 몰래 졌던 빚이 이제 ' +
        leftOver(s) +
        ' 남았다. 요즘 {짝}은/는 휴대폰을 내려놓을 때 화면이 위로 오게 놓는다.',
      pick: [
        {
          say: '“이제 다달이 안 보여 줘도 돼”',
          mark: '맡기기',
          fx: '부부+9 스트레스-4 짜증+4',
          then: (s) =>
            apart(s)
              ? '“그래도 보여 줄게.” 다음 달에는 {짝}이/가 통장 화면을 찍어 보냈고, 그다음 달에는 깜빡했다. 나는 그날 밤 {짝} 번호를 눌렀다가 끊고, 또 눌렀다가 끊었다. 아침에 문자가 왔다. ‘어제 냈어. 말하는 걸 잊었네.’'
              : '“그래도 보여 줄게.” 다음 달에는 정말 보여 줬고, 그다음 달에는 깜빡했다. 나는 그날 밤 {짝} 휴대폰을 집었다가 놓고, 또 집었다가 놓았다. 아침에 {짝}이/가 양말을 신으면서 말했다. “어제 냈어. 말하는 걸 잊었네.”',
          tone: 'smile',
        },
        {
          say: '“다 갚을 때까지 같이 보자”',
          mark: '함께',
          fx: '부부+6 짜증-6 체력-3',
          then: '달마다 한 번은 둘이 식탁에 앉기로 했다. {짝}이/가 종이에 남은 달만큼 네모를 그리고 첫 칸을 까맣게 칠했다. 칸이 모자라서 뒷장까지 넘어갔다. 종이는 냉장고 옆면에 붙였다. 며칠 뒤에 보니 {아이}이/가 그 앞에서 남은 칸을 세고 있었다.',
          place: 'fridge',
        },
      ],
    },
    {
      id: 'w-debt-bad',
      chain: true,
      topic: '부부',
      place: 'fridge',
      who: 'couple',
      face: 'quiet',
      tone: 'tired',
      light: 'night',
      title: '각자 벌어서 각자 쓰기로 했다',
      text: (s) =>
        '“앞으로 돈은 각자 벌어서 각자 쓰자.” 내가 말했고 {짝}이/가 그러자고 했다. ' +
        (apart(s) ? '따로 지내는 중이라 전화로 한 얘기다. ' : '') +
        '코인 빚 때문에 몇 달을 싸운 끝이다. 종이를 반으로 접어 전기세는 내 쪽, 관리비는 {짝} 쪽에 적고 냉장고에 붙였다. {아이} 이름은 아직 못 적었다.',
      pick: [
        {
          say: '{아이} 이름을 가운데 접힌 줄에 적는다',
          mark: '함께',
          fx: '신뢰+3 부부-6 스트레스+6',
          then: '{아이}한테 들어가는 돈은 반씩 내기로 했다. 문제집 한 권을 사도 둘이 반씩 보낸다. {아이}이/가 통장을 보고 물었다. “8,500원이 왜 두 번 들어왔어?” 다음 달부터 {아이}은/는 영수증을 두 장씩 달라고 해서 받아 왔다.',
          who: 'family',
        },
        {
          say: '{아이} 이름을 내 쪽에 적는다',
          mark: '나서기',
          fx: '신뢰+5 부부-10 체력-5 짜증-4',
          then: (s) =>
            apart(s)
              ? '{짝}은/는 전화로 “알았어” 하고 끊었다. 그달부터 {아이} 학교에서 오는 돈 얘기는 나한테만 온다. {아이}이/가 냉장고 앞에 서서 종이를 읽었다. 우유를 꺼내러 왔다면서 우유는 안 꺼내고 들어갔다.'
              : '{짝}은/는 아무 말도 안 했다. 그날부터 저녁을 먹으면 {짝}은/는 자기 그릇만 씻는다. 나도 내 그릇만 씻는다. {아이} 그릇은 마지막에 일어나는 사람이 씻었는데, 며칠 뒤부터는 {아이}이/가 셋 다 씻어 놓고 들어간다.',
          place: 'kitchen',
        },
      ],
    },
  )

  // ── 내 재검사 ──
  // 혹을 떼기 앞과 뒤는 하는 일이 다르다. 흐르는 줄도 갈라 둔다.
  const cut = (s) => s.seen['w-sick-ward'] != null
  const before = (s) => !cut(s)
  // {짝}이/가 혹 얘기를 알게 된 뒤. 사진을 안 보낸 집은 큰 병원에 가는 날 아침에 말한다.
  const told = (s) => before(s) && (on(s, 'sickSaw') || s.seen['w-sick-wait'] != null)
  // 회사에 다시 나가기 전과 뒤
  const fresh = (s) => cut(s) && s.seen['w-sick-work'] == null,
    resting = (s) => fresh(s) || on(s, 'sickRest'),
    working = (s) => cut(s) && (on(s, 'sickHalf') || on(s, 'sickBack'))
  const schoolDay = (s) => !isVacation(s) && !schoolOut(s)
  // 보험금은 수술비를 낸 줄이 나온 집에만 들어온다.
  const billed = (s) => cut(s) && !!s.affair?.used?.includes(affairs.sick.lines.findIndex((r) => r.fx === '현금-118'))

  affairs.sick = {
    name: '내 재검사',
    who: 'me',
    open: 'w-sick',
    when: (s) => s.turn >= 90 && s.turn <= 94 && !on(s, 'separate'),
    odds: 0.45,
    heat: 55,
    creep: 1.8,
    push: { 체력: -36, 예민: 24, 부부: -26, 스트레스: 20, 배우자: -16 },
    help: { role: ['us'], dir: ['easy'] },
    aid: '‘우리 둘을 챙긴다’나 ‘쉬엄쉬엄 간다’를 고르면 빨리 나아요.',
    why: '위에 혹이 나왔다. 떼어 내고 아물 때까지 내 체력이 매주 떨어지고 식구들도 지친다. 우리 둘을 챙기거나 온 집이 쉬엄쉬엄 가야 빨리 낫는다.',
    say: {
      hot: ['“괜찮아. 조금만 누울게.”', '명치를 손으로 누르고 있다', '“오늘은 죽 먹을래.”'],
      mid: ['밥을 반 공기만 먹는다', '“병원에서 연락 왔어?”', '휴대폰에 병원 앱을 깔았다'],
      ease: ['“이제 밥 먹어도 된대.”', '한 정거장 먼저 내려 걷는다', '“커피는 반 잔만.”'],
    },
    lines: [
      // 떼기 전, 한창 걱정될 때
      { when: 'hot', t: '밤마다 휴대폰으로 ‘위 용종’을 찾아본다. 괜찮다는 글은 열 개를 한 번씩 읽고, 큰일 난다는 글은 하나를 열 번 읽는다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', light: 'night', if: before },
      { when: 'hot', t: '점심에 동료들이 매운탕을 먹으러 가자고 했다. 약속이 있다고 했다. 빈 회의실에서 두유를 하나 마셨다.', place: 'office', who: 'meOnly', face: 'quiet', run: 'rest', if: before },
      { when: 'hot', t: '{짝}이/가 보험 증서를 찾느라 서랍을 다 꺼냈다. 증서는 찾았는데 글씨가 작아서 둘 다 못 읽었다. 휴대폰으로 찍어서 키워 봤다.', place: 'living', who: 'couple', face: 'uneasy', run: 'write', if: told },
      { when: 'hot', t: '회의하는데 병원에서 문자가 왔다. 한 손으로 책상을 잡고 열어 봤다. 주차장을 공사한다는 안내였다.', place: 'office', who: 'meOnly', face: 'startled', run: 'phone', emote: '땀', if: before },
      { when: 'hot', t: '검사비를 냈다. 영수증에 모르는 말이 여덟 줄 적혀 있다. {짝}한테 사진을 보냈다. ‘비싸도 돼. 다 해.’ 바로 답이 왔다.', place: 'hospital', who: 'meOnly', face: 'quiet', run: 'phone', emote: '돈', fx: '현금-34', if: told },
      { when: 'hot', t: '새벽에 속이 쓰려서 부엌에 앉아 있었다. {짝}이/가 나와서 등을 두드려 줬다. 체한 게 아닌데 그냥 있었다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', light: 'night', if: before },
      { when: 'hot', t: '{아이}이/가 학교에 가면서 “갔다 올게”를 두 번 했다. 두 번 다 “응” 했다. 문이 닫히고 나서야 잘 다녀오라는 말이 나왔다.', place: 'door', who: 'me', face: 'uneasy', run: 'walk', if: (s) => before(s) && schoolDay(s) },
      { when: 'hot', t: '옷장을 정리했다. 버릴 옷과 놔둘 옷을 나눴다. {짝}이/가 왜 갑자기 그런 걸 하느냐면서 버릴 옷을 도로 걸어 놓았다.', place: 'living', who: 'couple', face: 'quiet', run: 'walk', if: told },
      // 떼고 난 뒤, 한창 힘들 때
      { when: 'hot', t: '퇴원하고 나서 머리를 감다가 어지러워 욕조에 앉았다. {짝}이/가 들어와서 남은 거품을 헹궈 줬다. 물이 좀 뜨거웠다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', if: fresh },
      { when: 'hot', t: '내가 미음을 먹는데 {아이}이/가 제 밥을 물에 말았다. “나도 오늘은 이게 편해.” 고기반찬에는 손도 안 댔다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', if: fresh },
      { when: 'hot', t: '부엌에서 그릇 깨지는 소리가 났다. 일어나려는데 {짝}이/가 “나오지 마!” 하고 소리쳤다. 빗자루 소리가 두 번 더 났다.', place: 'kitchen', who: 'partnerOnly', face: 'uneasy', run: 'walk', emote: '!', if: cut },
      { when: 'hot', t: '집에서 누워 있는데 박 부장이 파일을 세 개 보냈다. ‘급한 건 아니고’라고 쓰여 있었다. 하나를 고쳐서 보냈더니 네 개가 더 왔다.', place: 'screen', who: 'meOnly', face: 'uneasy', run: 'phone', if: resting },
      { when: 'hot', t: '{짝}이/가 빨래 바구니를 안고 소파에 앉은 채로 잠들었다. 내가 양말 한 짝을 주워서 바구니에 넣었다. {짝}은/는 안 깼다.', place: 'living', who: 'couple', face: 'sleepy', run: 'doze', emote: 'zzz', light: 'night', if: cut },
      { when: 'hot', t: '“그러게 진작 좀 쉬랬잖아.” {짝}이/가 약봉지를 놓으면서 말했다. 나는 벽 쪽으로 돌아누웠다. 약은 {짝}이/가 나간 뒤에 먹었다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', emote: '욱', if: cut },
      { when: 'hot', t: '아침에 일어나니 {아이}은/는 벌써 학교에 갔다. 식탁에 시리얼 그릇 하나가 씻겨서 엎어져 있었다. 물기가 아직 있었다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', if: (s) => cut(s) && schoolDay(s) },
      { when: 'hot', t: '계단을 한 층 올라가고 난간을 잡았다. 내려오시던 3층 할머니가 내 장바구니를 뺏어서 우리 집 앞까지 들어다 주셨다.', place: 'elevator', tag: '계단', who: 'meOnly', face: 'uneasy', run: 'walk', emote: '땀', if: cut },
      { when: 'hot', t: '“밥 먹었어?” 회사에서 {아이}한테 전화했다. “{나}은/는?” 하고 {아이}이/가 되물었다. 저녁 여덟 시였다. 둘 다 아직이었다.', place: 'office', who: 'meOnly', face: 'quiet', run: 'phone', light: 'night', if: (s) => cut(s) && on(s, 'sickBack') },
      { when: 'hot', t: '{아이} 준비물을 {짝}한테 말한다는 걸 잊었다. {아이}은/는 짝꿍 것을 같이 썼다고 했다. {짝}이/가 “왜 말 안 했어” 하고 문을 닫았다.', place: 'kitchen', who: 'family', face: 'sulky', run: 'talk', if: (s) => cut(s) && schoolDay(s) },
      // 떼기 전, 견딜 만할 때
      { when: 'mid', t: '병원 대기실 번호표가 214번인데 지금 171번이다. 옆에 앉은 할아버지가 사탕을 주셨다. 굶고 온 날이라 주머니에 넣었다.', place: 'hospital', who: 'meOnly', face: 'home', run: 'rest', if: before },
      { when: 'mid', t: '{짝}이/가 양배추즙을 한 상자 사 왔다. 한 모금씩 마시고 둘이 얼굴을 찡그렸다. 그래도 {짝}은/는 아침저녁으로 따라 준다.', place: 'kitchen', who: 'couple', face: 'home', run: 'rest', if: told },
      { when: 'mid', t: '{아이}이/가 라면을 하나만 끓였다. “{나}은/는 매운 거 안 되잖아.” 냄새가 날까 봐 창문도 열어 놓고 먹었다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', if: (s) => before(s) && s.seen['w-sick-wait'] != null },
      { when: 'mid', t: '박 부장한테 병원에 다녀오겠다고 했다. 어디가 아프냐길래 “그냥 검사요” 했다. 자리에 오니 후배가 내 일 하나를 가져갔다.', place: 'office', who: 'boss', face: 'uneasy', run: 'talk', if: before },
      { when: 'mid', t: '보험 회사에 전화했다. 번호를 일곱 번 누르고 20분을 기다렸다. 상담원이 어디가 편찮으시냐고 물어서 처음부터 또 말했다.', place: 'living', who: 'meOnly', face: 'sleepy', run: 'phone', if: before },
      { when: 'mid', t: '{아이}이/가 위에 좋은 것을 종이에 적어 왔다. 감자, 양배추, 마. 맨 밑에 ‘화 안 내기’가 있었다. 냉장고에 붙였다.', place: 'fridge', who: 'me', face: 'home', run: 'write', if: (s) => before(s) && on(s, 'sickTold') },
      { when: 'mid', t: '“{나}, 토했어?” 화장실 앞에서 {아이}이/가 물었다. 양치하다가 그랬다고 했다. {아이}은/는 문 앞에 그대로 서 있었다.', place: 'shutDoor', who: 'meOnly', face: 'uneasy', run: 'talk', if: (s) => before(s) && !on(s, 'sickTold') },
      { when: 'mid', t: '할머니께는 병원 얘기를 안 하기로 했다. 전화를 끊으려는데 할머니가 목소리가 왜 그러냐고 물으셨다. 감기라고 했다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'phone', if: before },
      // 떼고 난 뒤, 아물 때
      { when: 'mid', t: '수술비 118만 원이 카드값으로 나갔다. 보험금은 서류를 여섯 장 내야 나온다고 한다. 한 장을 빠뜨려서 병원에 또 갔다.', place: 'hospital', who: 'meOnly', face: 'quiet', run: 'write', emote: '돈', fx: '현금-118', if: cut },
      { when: 'mid', t: '보험금 84만 원이 들어왔다. “이 보험 들 때 당신이 반대했잖아.” {짝}이/가 말했다. 맞는 말이라 물만 마셨다.', place: 'chat', who: 'couple', face: 'home', run: 'phone', emote: '돈', fx: '현금+84', if: billed },
      { when: 'mid', t: '{짝}이/가 {아이} 교복 셔츠를 다렸다. 소매에 줄이 두 개 생겼다. {아이}은/는 겉옷을 하루 종일 안 벗었다고 한다.', place: 'living', who: 'partnerOnly', face: 'home', run: 'walk', if: (s) => cut(s) && schoolDay(s) && (month(s) > 9 || month(s) < 5) },
      { when: 'mid', t: '하루에 세 번 약 먹으라는 알람이 울린다. 요즘은 알람이 울리기 전에 {아이}이/가 물컵을 들고 온다.', place: 'kitchen', who: 'me', face: 'home', run: 'walk', if: cut },
      { when: 'mid', t: '의사 선생님이 동네를 한 바퀴만 걸으라고 했다. {짝}이/가 따라 나왔다. 반 바퀴 돌고 둘이 벤치에 앉았다가 돌아왔다.', place: 'playground', who: 'couple', face: 'quiet', run: 'walk', light: 'dusk', if: cut },
      { when: 'mid', t: '장바구니를 들려는데 {아이}이/가 먼저 들었다. “무거운 거 들지 말랬잖아.” 파 한 단하고 두부 한 모가 들어 있었다.', place: 'store', who: 'me', face: 'home', run: 'walk', if: cut },
      { when: 'mid', t: '며칠 만에 회사 메일을 열었더니 340통이 와 있었다. 제목만 보고 지웠다. 지우고 나서 하나가 생각나 휴지통을 뒤졌다.', place: 'screen', who: 'meOnly', face: 'uneasy', run: 'phone', if: resting },
      { when: 'mid', t: '{짝}이/가 설거지를 하고 고무장갑을 뒤집어서 널어 놓았다. 내가 늘 그렇게 한다. 그걸 언제 봤는지 모르겠다.', place: 'kitchen', who: 'partnerOnly', face: 'home', run: 'walk', if: cut },
      { when: 'mid', t: '일요일에 {짝}이/가 “나도 좀 눕자” 하더니 낮부터 저녁까지 잤다. 저녁은 {아이}이/가 시켰다. 내 몫으로 죽도 시켜 놨다.', place: 'living', who: 'partnerOnly', face: 'sleepy', run: 'sleep', emote: 'zzz', if: cut },
      { when: 'mid', t: '떼어 낸 혹을 검사한 결과가 나왔다. 나쁜 세포가 없다고 한다. {짝}이/가 종이를 두 번 읽고 네 번 접어서 지갑에 넣었다.', place: 'hospital', who: 'couple', face: 'quiet', run: 'write', if: (s) => cut(s) && s.turn - s.seen['w-sick-ward'] < 2 },
      { when: 'mid', t: '회사에서 휴게실 소파에 10분만 누우려고 했다. 눈을 뜨니 한 시간이 지났다. 누가 내 위에 무릎 담요를 덮어 놓았다.', place: 'office', who: 'meOnly', face: 'sleepy', run: 'sleep', if: working },
      { when: 'mid', t: '동네 정육점 사장님이 “요즘 낮에 자주 오시네요” 하셨다. 아파서 회사를 한 달 쉰다고 했다. 사장님이 국거리를 한 줌 더 얹어 주셨다.', place: 'store', who: 'meOnly', face: 'home', run: 'talk', if: (s) => cut(s) && on(s, 'sickRest') },
      // 잦아들 때
      { when: 'ease', t: '점심을 안 남기고 다 먹었다. 후배가 내 식판을 보고 “오늘은 다 드셨네요” 했다. 그동안 보고 있었던 모양이다.', place: 'cafeteria', tag: '회사 식당', who: 'meOnly', face: 'home', run: 'rest', if: (s) => !cut(s) || working(s) },
      { when: 'ease', t: '{짝}이랑/랑 저녁에 걸었다. 어디까지 갈지 안 정했는데 다리 끝까지 갔다 왔다. 올 때는 내가 앞에서 걸었다.', place: 'river', who: 'couple', face: 'home', run: 'walk', light: 'dusk' },
      { when: 'ease', t: '죽 말고 밥을 먹었다. 김치는 물에 씻어 먹었다. “그게 무슨 맛이야?” 하던 {아이}도 하나 씻어 먹어 봤다.', place: 'dinner', who: 'me', face: 'home', run: 'rest', if: cut },
      { when: 'ease', t: '바지가 커져서 허리띠에 구멍을 하나 더 뚫었다. {짝}이/가 송곳을 잡고 {아이}이/가 망치를 들었다. 나는 바지만 잡고 서 있었다.', place: 'living', who: 'family', face: 'giggle', run: 'rest', if: cut },
      { when: 'ease', t: '커피를 한 모금 마시고 {짝}한테 넘겼다. {짝}이/가 나머지를 마셨다. 요즘 {짝}은/는 내 커피를 물처럼 연하게 탄다.', place: 'kitchen', who: 'couple', face: 'home', run: 'rest' },
      { when: 'ease', t: '저녁을 오랜만에 내가 차렸다. “이 맛이지.” {아이}이/가 말했다. 두 달 동안 밥을 한 {짝}이/가 숟가락을 든 채 {아이}을/를 봤다.', place: 'dinner', who: 'family', face: 'giggle', run: 'rest', if: cut },
      { when: 'ease', t: '한 정거장 먼저 내려서 집까지 걸었다. 전에는 15분이면 오던 길인데 20분이 걸렸다. 거의 다 왔을 때 {아이}이/가 어디냐고 전화했다.', place: 'wayHome', who: 'meOnly', face: 'home', run: 'walk', light: 'dusk' },
      { when: 'ease', t: '다음 진료 날을 달력에 적었다. 저녁에 보니 그 옆에 {짝} 글씨로 ‘같이’라고 쓰여 있었다.', place: 'kitchen', who: 'couple', face: 'home', run: 'write' },
      { when: 'ease', t: '{짝}이/가 해 둔 반찬통마다 날짜가 붙어 있다. 멸치는 화요일, 콩자반은 목요일. 나는 제일 오래된 것부터 꺼내 먹는다.', place: 'fridge', who: 'meOnly', face: 'home', run: 'rest', if: cut },
    ],
    beats: [
      { id: 'w-sick-wait', after: 2 },
      { id: 'w-sick-date', after: 2 },
      { id: 'w-sick-ward', after: 2 },
      { id: 'w-sick-work', after: 3 },
    ],
    good: 'w-sick-good',
    bad: 'w-sick-bad',
    min: 13,
    max: 18,
    letter: {
      good: '{나} 병원에 있을 때 {다른부모}이랑/랑 나랑 둘이 계란말이를 네 번 태웠어. 집에 {나}이/가 있는 게 당연한 줄 알았는데 아니더라.',
      bad: '응급실에서 {나} 신발 들고 서 있던 거, 나 아직도 가끔 생각나. 이제 나 없다고 밤늦게까지 일하면 안 돼.',
    },
  }

  affairStories.push(
    {
      id: 'w-sick',
      chain: true,
      topic: '몸',
      place: 'office',
      who: 'meOnly',
      face: 'uneasy',
      tone: 'awkward',
      alarm: 'letter',
      form: 'letter',
      title: '검진 결과지의 ‘재검 요망’',
      lines: ['위내시경: 위에 용종(혹) 한 개, 크기 2.3cm', '종합 판정: 재검 요망', '큰 병원에서 다시 검사를 받으시기 바랍니다.'],
      text: (s) =>
        s.seen['b-recheck'] != null
          ? '회사로 온 내 건강검진 결과다. {아이}이/가 중학생 때 나는 재검 안내문을 서랍에 숨겼다가 {아이}한테 들켰다. 그때는 간이었고, 이번에는 위에 생긴 혹이다.'
          : '회사로 온 내 건강검진 결과다. ‘재검 요망’에 빨간 줄이 그어져 있다. 저녁에 {짝}이/가 물을 거다. “검진 어떻게 나왔어?”',
      pick: [
        {
          say: '{짝}한테 사진을 찍어 보낸다',
          mark: '함께',
          fx: '부부+5 스트레스+4 짝체력-3',
          heat: -7,
          flag: 'sickSaw',
          then: '2분 만에 전화가 왔다. {짝}은/는 “괜찮을 거야”를 세 번 하고 끊었다. 저녁에 보니 {짝} 노트북에 창이 열 개 떠 있었다. 열 개 다 ‘위 용종 2.3cm’였다. 숙제하려고 노트북을 연 {아이}이/가 나를 봤다.',
          place: 'screen',
          who: 'family',
        },
        {
          say: '아무한테도 말 안 하고 병원부터 예약한다',
          mark: '나서기',
          fx: '부부-4 짜증+4 체력+3',
          heat: -5,
          then: '제일 빠른 날로 잡아 달라고 했다. 저녁에 {짝}이/가 검진은 어땠느냐고 물었다. “살 빼래.” 자려고 누웠는데 {짝}이/가 이불을 덮어 주면서 또 물었다. “진짜 그게 다야?” 나는 자는 척했다.',
          place: 'living',
          tag: '안방',
          who: 'couple',
          light: 'night',
        },
        {
          say: '바쁜 일부터 끝내려고 결과지를 가방에 넣는다',
          mark: '밀기',
          fx: '현금+40 체력-5 짜증+3',
          heat: 8,
          then: '교통카드를 꺼낼 때마다 봉투 모서리가 손에 닿았다. 일주일 내내 야근하고 수당 40만 원을 받은 날에야 병원에 전화했다. 간호사가 결과지를 언제 받으셨느냐고 물었다. 나는 어제라고 했다.',
          place: 'subway',
        },
      ],
    },
    {
      id: 'w-sick-wait',
      chain: true,
      topic: '몸',
      place: 'dinner',
      who: 'me',
      face: 'uneasy',
      tone: 'listen',
      title: '검사 결과를 기다리는 열흘',
      text: (s) =>
        (on(s, 'sickSaw') ? '“노트북에 떠 있던 거, {나} 얘기지?”' : '“{나}, 왜 오늘 죽 먹어?”') +
        ' 저녁상에서 {아이}이/가 물었다. 낮에 큰 병원에서 위에 난 혹을 조금 떼어 검사를 맡겼다. ' +
        (on(s, 'sickSaw') ? '' : '{짝}한테도 오늘 아침에야 말했다. ') +
        '결과는 열흘 뒤에 나온다. 나쁜 혹인지 아닌지 아직 모른다고 한다.',
      pick: [
        {
          say: '위에 혹이 있어서 검사했다고 말한다',
          mark: '나서기',
          fx: '신뢰+7 스트레스+8 체력+2',
          heat: -8,
          flag: 'sickTold',
          then: '{아이}이/가 숟가락을 놓았다. “암이야?” 아직 모른다고 했다. 그 말밖에 할 수 없었다. 이튿날부터 {아이}은/는 학교에서 오면 가방을 멘 채로 부엌부터 들여다본다. 내가 서 있는 걸 보고 나서 방으로 들어간다.',
          face: 'quiet',
        },
        {
          say: '“속이 좀 안 좋아서” 하고 넘어간다',
          mark: '기다리기',
          fx: '스트레스-3 신뢰-5 짜증+4',
          heat: 7,
          then: '{아이}은/는 “응” 하고 밥을 먹었다. 그런데 그 주에 나한테 세 번을 물었다. “약은 먹었어?” “병원은 갔어?” “오늘은 밥 먹어?” 세 번 다 “응” 했다. 내가 들어도 대답이 너무 빨랐다.',
          tone: 'awkward',
        },
        {
          say: '{짝}한테 대신 말해 달라고 한다',
          mark: '맡기기',
          fx: '짝신뢰+5 부부+3 신뢰-3 스트레스+5',
          heat: -5,
          flag: 'sickTold',
          then: '{짝}이/가 {아이} 방에 들어갔다가 금방 나왔다. “뭐래?” “왜 {나}이/가 직접 말 안 하냐는데.” 그날 밤 {아이} 방문 밑으로 두 시까지 불빛이 새어 나왔다. 나는 문 앞까지 갔다가 그냥 돌아왔다.',
          place: 'shutDoor',
          who: 'couple',
          face: 'quiet',
          light: 'night',
        },
      ],
    },
    {
      id: 'w-sick-date',
      chain: true,
      topic: '몸',
      place: 'hospital',
      who: 'doctor',
      face: 'quiet',
      tone: 'listen',
      alarm: 'calendar',
      title: '혹을 떼는 날짜를 잡았다',
      text: '“암은 아닙니다. 그래도 2센티가 넘으면 떼는 게 좋아요. 내시경으로 떼고 사나흘 입원하시죠.” 의사 선생님이 달력을 돌려 다음 주 화요일을 짚었다. 하필 회사에서 내가 발표하는 날이다. 석 달 동안 준비했다.',
      pick: [
        {
          say: '발표를 후배한테 넘기고 화요일에 뗀다',
          mark: '맡기기',
          fx: '체력+6 짜증+6 부부+3',
          heat: -9,
          then: '박 부장이 “몸이 먼저지” 했다. 그러고는 발표 자료를 오늘까지 다듬어 달라고 했다. 밤 열 시에 보냈다. 후배가 맨 앞장에서 내 이름을 지우고 제 이름을 썼다. 발표하던 시간에 나는 병원 침대에서 천장을 보고 있었다.',
          place: 'office',
          who: 'boss',
          tone: 'tired',
        },
        {
          say: '발표부터 하고 그다음 주에 뗀다',
          mark: '밀기',
          fx: '현금+60 체력-8 부부-4',
          heat: 8,
          then: '발표가 잘돼서 상금으로 60만 원을 받았다. 박수 소리가 나는 동안 나는 의자 등받이를 잡고 서 있었다. 회식에서는 사이다만 마셨다. {짝}이/가 전화로 물었다. “그 사람들, 당신 다음 주에 입원하는 거 알아?”',
          place: 'office',
          who: 'meOnly',
          face: 'uneasy',
          tone: 'call',
        },
      ],
    },
    {
      id: 'w-sick-ward',
      chain: true,
      topic: '가족',
      place: 'hospital',
      tag: '병실 침대',
      who: 'meOnly',
      face: 'sleepy',
      tone: 'tired',
      alarm: 'chat',
      form: 'chat',
      title: '입원한 사흘 동안 온 메시지',
      lines: [
        ['{짝}', '{아이} 이불 빨았는데 안 말랐어'],
        ['{아이}', '드라이기로 말리는 중'],
        ['{짝}', '당신은 신경 쓰지 말고 자'],
        ['{아이}', '근데 {나}, 김치통 어디 있어?'],
      ],
      text: '내시경으로 혹을 떼어 냈다. 사흘은 물하고 미음만 먹어야 한다. 눈 좀 붙이려는데 휴대폰이 5분에 한 번씩 울린다.',
      pick: [
        {
          say: '김치통부터 하나하나 답해 준다',
          mark: '나서기',
          fx: '체력-7 신뢰+6 짝체력+3',
          heat: 5,
          then: '김치통은 냉장고 맨 아래 칸, 다른 이불은 안방 옷장 위 칸. 링거 바늘을 꽂은 손으로 스물한 개를 답했다. 옆 침대 할머니가 물으셨다. “회사에서 자꾸 연락이 오나 봐?” “집이에요.”',
        },
        {
          say: '“알아서들 해” 하고 휴대폰을 끈다',
          mark: '쉬게',
          fx: '체력+8 짝체력-6 스트레스+5',
          heat: -11,
          then: '이틀을 내리 잤다. 휴대폰을 켜니 안 읽은 메시지가 마흔 개였다. 앞에 것은 다 묻는 말이고, 뒤로 갈수록 사진이었다. 탄 계란말이, 아직 덜 마른 이불, 둘이 먹은 라면. 맨 끝은 깨끗한 싱크대 사진이었다.',
          face: 'home',
        },
        {
          say: '할머니께 며칠만 와 달라고 부탁드린다',
          mark: '묻기',
          fx: '체력+6 부부-6 짜증+4 스트레스-3',
          heat: -7,
          then: '할머니가 그날로 오셔서 집을 싹 치워 놓으셨다. 그러고는 {짝}한테 식구가 이렇게 아픈 걸 왜 이제 말하느냐고 하셨다. 퇴원해서 오니 할머니와 {짝}이/가 부엌 양쪽 끝에 서 있었다. 국을 따로 끓여서 두 냄비였다.',
          place: 'kitchen',
          who: 'grandma',
          face: 'uneasy',
          tone: 'awkward',
        },
      ],
    },
    {
      id: 'w-sick-work',
      chain: true,
      topic: '직장',
      place: 'living',
      who: 'couple',
      face: 'uneasy',
      tone: 'call',
      alarm: 'phone',
      title: '“다음 주엔 나올 수 있지?”',
      text: '“다음 주엔 나올 수 있지? 자네 자리가 비니까 티가 나네.” 위에 난 혹을 떼고 집에서 쉬는데 박 부장이 전화했다. 의사 선생님은 아물려면 두 달은 걸린다고 했다. 옆에서 듣던 {짝}이/가 고개를 젓는다.',
      pick: [
        {
          say: '한 달 휴직을 내고 집에서 쉰다',
          mark: '쉬게',
          fx: '현금-260 체력+10 부부+3',
          heat: -14,
          flag: 'sickRest',
          then: '그달은 월급이 안 나온다. 낮에 집에 있으니 위층이 몇 시에 청소기를 돌리는지도 알게 됐다. 학교에서 온 {아이}이/가 현관에 놓인 내 신발을 보고 말했다. “오늘도 있네.” 그 말을 날마다 한다.',
          place: 'door',
          who: 'me',
          face: 'home',
          tone: 'smile',
        },
        {
          say: '한 달은 오전에만 일하겠다고 한다',
          mark: '규칙',
          fx: '체력+4 짜증+7 짝체력-3',
          heat: -7,
          flag: 'sickHalf',
          then: '한 시에 가방을 들면 다들 모니터만 본다. 밥 먹고 들어오던 후배가 “좋으시겠어요” 했다. 지하철역 의자에 앉아서 속이 가라앉기를 기다렸다가 집에 왔다. 두 시부터는 박 부장이 전화를 건다.',
          place: 'subway',
          who: 'meOnly',
          face: 'quiet',
          tone: 'tired',
        },
        {
          say: '“네, 월요일부터 나갈게요”',
          mark: '밀기',
          fx: '현금+50 체력-10 부부-5',
          heat: 13,
          flag: 'sickBack',
          then: '책상에 ‘어서 와요’라고 쓴 쪽지가 있고 그 밑에 서류가 한 뼘 쌓여 있었다. 첫날부터 밤 아홉 시에 나왔다. {짝}이/가 싸 준 죽은 뚜껑도 못 열고 도로 들고 왔다. {짝}은/는 그걸 말없이 개수대에 부었다.',
          place: 'office',
          who: 'meOnly',
          tone: 'tired',
          light: 'night',
        },
      ],
    },
    {
      id: 'w-sick-good',
      chain: true,
      topic: '몸',
      place: 'hospital',
      who: 'couple',
      face: 'home',
      tone: 'listen',
      alarm: 'calendar',
      title: '혹을 뗀 자리를 다시 본 날',
      text: '“깨끗하게 아물었네요. 1년 뒤에 봅시다.” 내시경 화면을 보니 혹을 뗀 자리에 하얀 줄이 남았다. 대기실로 나왔더니 {짝}이/가 번호표를 쥐고 서 있다. {아이}한테서는 벌써 세 번째 문자가 왔다. ‘뭐래?’',
      pick: [
        {
          say: '{아이}한테 바로 전화를 건다',
          mark: '나서기',
          fx: '신뢰+7 스트레스-6 짜증+2',
          then: (s) =>
            '신호가 한 번 가기도 전에 받았다. “깨끗하대.” 전화기 너머에서 아무 소리도 안 났다. “듣고 있어?” “응. 나 지금 ' +
            (schoolDay(s) ? '학교' : '도서관') +
            ' 복도야. 끊어.” 저녁에 보니 {아이} 눈이 부어 있었다. 졸려서 그렇다고 했다.',
          place: 'hallway',
          who: 'child',
          face: 'quiet',
        },
        {
          say: '{짝}이랑/랑 병원 앞에서 국수부터 먹는다',
          mark: '함께',
          fx: '부부+8 체력+4 스트레스+4 현금-2',
          then: '몇 달 만에 먹는 빨간 국물이었다. {짝}이/가 “반만 먹어” 하면서 덜어 갔다. 먹다 보니 {아이}한테 답을 안 했다. 네 번째 문자가 왔다. ‘왜 대답이 없어?’ 젓가락을 놓고 가게 밖으로 나가 전화를 걸었다.',
          place: 'snack',
          tag: '병원 앞 국숫집',
          tone: 'smile',
        },
      ],
    },
    {
      id: 'w-sick-bad',
      chain: true,
      topic: '몸',
      place: 'er',
      who: 'me',
      face: 'uneasy',
      tone: 'tired',
      alarm: 'alert',
      title: '회사 화장실에서 주저앉았다',
      text: (s) =>
        (cut(s) ? '혹을 뗀 자리가 덜 아물어서 피가 났다고 한다. ' : '떼기로 한 혹에서 피가 났다고 한다. ') +
        (!on(s, 'sickRest') && !on(s, 'sickHalf')
          ? '몇 주 동안 제대로 쉰 날이 하루도 없었다.'
          : s.turn > s.seen['w-sick-work'] + 1
            ? '한 달이 지나자 밀린 일이 몰려와서 이번 주 내내 밤 열 시에 퇴근했다.'
            : on(s, 'sickRest')
              ? '쉬는 달인데 급한 서류가 있다고 해서 잠깐 나온 길이었다.'
              : '오전만 일하기로 해 놓고 이번 주 내내 저녁까지 붙잡혀 있었다.') +
        ' 후배가 119를 불렀다. 눈을 뜨니 응급실이고, ' +
        (schoolDay(s) ? '교복 입은' : '슬리퍼를 신고 온') +
        ' {아이}이/가 내 신발을 들고 서 있다.',
      pick: [
        {
          say: '회사에 석 달 휴직을 낸다',
          mark: '쉬게',
          fx: '현금-450 체력+9 신뢰+3',
          then: '박 부장이 내 책상 물건을 상자에 담아 보냈다. 머그컵하고 슬리퍼, 가족사진이 들어 있었다. 언제 돌아오라는 말은 없었다. {아이}이/가 사진을 꺼내서 식탁에 세워 놓았다. 셋 다 밥을 먹다가 한 번씩 그쪽을 본다.',
          place: 'living',
          who: 'family',
          face: 'quiet',
        },
        {
          say: '야근이 없는 부서로 옮겨 달라고 한다',
          mark: '규칙',
          fx: '체력+5 짜증+7 신뢰+2',
          then: '다음 달부터 3층 자료실에서 일한다. 여섯 시면 복도 불이 저절로 꺼지는 데다. 내가 앉던 자리에는 후배가 앉았다. 화분은 두고 왔는데, 올라가 보니 후배가 물을 주고 있었다. 인사만 하고 내려왔다.',
          place: 'office',
          who: 'meOnly',
          face: 'quiet',
        },
        {
          say: '일주일만 입원하고 다시 출근한다',
          mark: '밀기',
          fx: '짜증-4 현금+50 체력-6 부부-6',
          then: '병실에서 노트북을 열었더니 {아이}이/가 와서 덮었다. 퇴원하는 날 {짝}이/가 의사 선생님 말을 받아 적어 냉장고에 붙였다. ‘야근 금지. 커피 금지. 무거운 것 들지 말기.’ 지금 내가 지키는 건 맨 끝에 있는 것 하나다.',
          place: 'fridge',
          who: 'family',
          face: 'sulky',
        },
      ],
    },
  )
}
