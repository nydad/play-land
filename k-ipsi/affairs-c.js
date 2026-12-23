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
  // 계절 화면의 첫 글. 빚을 갚는 동안 따로 살게 된 집은 문자로만 얘기한다.
  const both = (t) => (s) =>
    apart(s) ? '{짝}은/는 따로 지내면서 빚 갚는 날에만 ‘냈어’ 하고 문자를 보낸다. 나도 ‘응’ 하고 만다. 옆에서 그걸 본 {아이}이/가 별말을 안 하는데 그게 더 미안했다.' : t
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
    why: '{짝}이/가 몰래 진 빚 때문에 부부 사이가 매주 나빠진다. 둘이 마주 앉거나, 돈을 더 벌거나 아끼면 싸우는 날이 준다.',
    say: {
      hot: ['“돈 얘기 지금 하지 마.”', '“그걸 왜 이제 말해?”', '문자가 오면 서로 얼굴부터 본다', '“나 할 말 없어.”'],
      mid: ['“이번 달 건 냈어.”', '영수증을 안 버리고 모은다', '밥 먹으라는 말만 한다'],
      ease: ['“산책이나 갈까?”', '“이번 달은 좀 남았네.”', '영수증을 같이 더한다'],
    },
    lines: [
      // 한창일 때
      { when: 'hot', t: '{짝}이/가 베란다에 나가서 전화를 받고는 보험 광고였다고 했다. 광고 전화를 4분이나 받을 리가 없는데 그냥 넘어갔다.', place: 'living', who: 'partnerOnly', face: 'uneasy', run: 'phone' },
      { when: 'hot', t: '우편함을 하루에 두 번씩 열어 본다. 오늘은 피자 전단지뿐이었는데도 열기 전까지 가슴이 두근거렸다.', place: 'door', who: 'meOnly', face: 'uneasy', run: 'walk' },
      { when: 'hot', t: '새벽 한 시에 물을 마시러 나갔더니 {짝}이/가 불도 안 켜고 식탁에 앉아 있었다. 말을 걸면 또 싸울 것 같아서 물만 마시고 들어왔다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
      { when: 'hot', t: '마트에서 {짝}이/가 고기를 담길래 지금 고기 먹을 때냐고 도로 꺼냈다. 대신 두부를 샀다. 오는 길에 내가 좀 심했다는 생각은 들었다.', place: 'store', who: 'couple', face: 'quiet', run: 'walk' },
      ...paid({ when: 'hot', t: '저녁을 먹는데 이번 달 빚이 빠져나갔다는 문자가 왔다. 둘 다 입맛이 떨어졌는데 {아이}이/가 옆에 있어서 억지로 먹었다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'phone', emote: '돈' }),
      { when: 'hot', t: '“그 돈이면 {아이} 학원을 몇 년은 보냈어.” 참다가 한마디 했더니 {짝}이/가 밥을 먹다 말고 일어났다. 말하고 나니 속만 더 답답했다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', emote: '욱', light: 'night' },
      { when: 'hot', t: '{짝}이/가 휴대폰을 엎어 놓고 씻으러 갔다. 뒤집어 볼까 말까 하다가 안 봤다. 이렇게까지 의심하는 내가 싫었다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'rest', light: 'night' },
      { when: 'hot', t: '통장 비밀번호를 서로 알려 주기로 했다. {짝} 비밀번호는 우리 결혼기념일이었다. 평소 같으면 웃었을 텐데 그냥 받아 적기만 했다.', place: 'living', who: 'couple', face: 'quiet', run: 'phone' },
      { when: 'hot', t: '친구들이 모임 회비를 보내라고 했다. {아이} 시험이라서 못 간다고 했지만 사실은 돈이 없어서다. 몇만 원이 이렇게 클 줄 몰랐다.', place: 'chat', who: 'meOnly', face: 'quiet', run: 'phone' },
      { when: 'hot', t: '저녁을 먹던 {아이}이/가 둘이 싸웠냐고 물었다. 아니라고 얼른 대답하기는 했는데 애도 눈치는 챘을 거다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk' },
      { when: 'hot', t: '회사에서 달력을 보며 월급날까지 며칠 남았는지 셌다. 박 부장이 뭘 그렇게 세냐고 묻길래 회의 날짜를 센다고 둘러댔다.', place: 'office', who: 'boss', face: 'uneasy', run: 'down' },
      { when: 'hot', t: '빨래를 꺼내는데 {짝} 바지 주머니에서 대출 상담 전화번호가 적힌 종이가 나왔다. 또 빌리려는 건가 싶어 화부터 났다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'down' },
      { when: 'hot', t: '{짝} 손에 결혼반지가 없길래 혹시 팔았냐고 물었다. 살이 쪄서 안 들어간단다. 서랍에 반지가 있는 걸 내 눈으로 보고 나서야 믿었다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk' },
      { when: 'hot', t: '왜 말을 안 했냐고 또 물었더니 말하면 이럴 줄 알아서 그랬다고 한다. 어제도 한 얘기다. 같은 말로 몇 번째 싸우는지 모르겠다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', emote: '욱', light: 'night' },
      { when: 'hot', t: '뉴스에 코인이 올랐다는 얘기가 나왔다. {짝}이/가 얼른 홈쇼핑으로 돌렸다. 둘 다 할 말이 없어서 프라이팬 파는 걸 끝까지 봤다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
      { when: 'hot', t: '내 겨울 코트를 중고 장터에 올렸더니 {짝}이/가 자기 걸 팔겠다고 했다. 서로 자기 걸 팔겠다고 하다가 또 싸웠다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', emote: '욱' },
      ...paid({ when: 'hot', t: '이번 달 낼 돈이 이틀 늦었다고 전화가 왔다. {짝}은/는 전화를 받는 내내 죄송하다고만 했다. 밉다가도 그걸 듣고 있으니 힘들었다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'phone', emote: '돈', light: 'night' }),
      { when: 'hot', t: '둘이 또 언성이 높아지니까 {아이}이/가 시끄럽다며 방문을 쾅 닫았다. 애한테 부끄러워서 그날은 거기서 그만뒀다.', place: 'shutDoor', who: 'child', face: 'sulky', run: 'rest', light: 'night' },
      // 아직 남아 있을 때
      { when: 'mid', t: '{짝}이/가 기름값을 아낀다고 자전거로 출근한다. 바지에 까만 기름이 묻어 왔길래 바지 끝을 양말에 넣고 타라고 말해 줬다.', place: 'door', who: 'partnerOnly', face: 'home', run: 'ride', if: earning },
      ...paid({ when: 'mid', t: '이번 달 빚을 보내고 나서 {짝}이/가 남은 달을 세어 봤다. {아이}이/가 대학에 갈 때까지도 다 못 갚는다고 하니 한숨부터 나왔다.', place: 'paper', who: 'couple', face: 'quiet', run: 'write', emote: '돈' }),
      { when: 'mid', t: '외식 대신 집에서 삼겹살을 구웠다. {짝}이/가 {아이} 밥에 고기를 올려 주니까 {아이}도 하나 올려 줬다. 빚 얘기 없이 밥을 먹은 게 오랜만이다.', place: 'dinner', who: 'family', face: 'home', run: 'rest' },
      { when: 'mid', t: '{짝}이/가 아끼던 카메라를 중고로 팔았다. 산 사람이 가방째 메고 가는 걸 둘이 서서 봤다. 자업자득이라고 생각하면서도 좀 안됐다.', place: 'street', who: 'couple', face: 'quiet', run: 'walk', fx: '현금+28' },
      { when: 'mid', t: '마트에서 시식 만두를 먹다가 {짝}이/가 하나 더 먹겠냐고 물었다. 이번 주에 먼저 말을 건 게 처음이라 그러자고 했다.', place: 'store', who: 'couple', face: 'home', run: 'walk' },
      { when: 'mid', t: '“오늘은 코인 앱 안 열어 봤어.” 묻지도 않았는데 {짝}이/가 말했다. 당연한 소리를 한다 싶다가도 애쓰는 것 같아서 알았다고 했다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', if: (s) => !on(s, 'debtAppOff') },
      { when: 'mid', t: '은행에서 문자가 오자 {짝}이/가 나를 불러서 같이 열어 봤다. 이번 달 이자를 잘 받았다는 문자였다. 그래도 문자 소리만 나면 아직 가슴이 철렁한다.', place: 'chat', who: 'couple', face: 'quiet', run: 'phone' },
      { when: 'mid', t: '회식에서 누가 코인으로 차를 바꿨다고 했다. 다들 어떤 코인이냐고 묻는데 나는 듣기 싫어서 화장실에 갔다.', place: 'snack', who: 'meOnly', face: 'quiet', run: 'walk', light: 'night' },
      { when: 'mid', t: '달마다 저절로 나가는 돈을 찾아봤더니 안 보는 영화 앱이 세 개나 있었다. 서로 자기가 신청한 게 아니라고 우겼다.', place: 'screen', who: 'couple', face: 'home', run: 'phone' },
      { when: 'mid', t: '편의점에서 {아이}이/가 삼각김밥을 들었다가 그냥 집에 가서 먹겠다고 했다. 빚 얘기를 안 뒤로 자꾸 그런다. 미안해서 두 개를 사 줬다.', place: 'store', who: 'me', face: 'quiet', run: 'walk', if: (s) => on(s, 'debtTold') },
      { when: 'mid', t: '“요즘 둘이 왜 소곤소곤 말해?” {아이}이/가 물었다. 아무것도 아니라고 했지만 안 믿는 것 같다. 언제까지 숨길 수 있을지 모르겠다.', place: 'kitchen', who: 'family', face: 'uneasy', run: 'talk', if: (s) => !on(s, 'debtTold') && s.seen['w-debt-kid'] == null },
      { when: 'mid', t: '박 부장이 요즘은 왜 커피를 안 사 마시냐고 물었다. 속이 안 좋다고 하고 집에서 가져온 커피 믹스를 타 마셨다.', place: 'office', who: 'boss', face: 'home', run: 'talk' },
      { when: 'mid', t: '밤에 둘이 영수증을 더해 보니 지난달보다 19만 원을 덜 썼다. {짝}이랑/랑 뭘 같이 해서 잘된 게 오랜만이었다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'write', light: 'night', fx: '현금+19' },
      { when: 'mid', t: '빚 때문에 {짝}한테 화가 난 할머니가 반찬을 내 이름으로 보내셨다. 그래도 {짝}이/가 좋아하는 멸치볶음이 제일 많았다.', place: 'kitchen', who: 'couple', face: 'quiet', run: 'walk', if: granKnows },
      { when: 'mid', t: '저녁에 {아이}이/가 놀이터에 앉아 있었다. 빚 때문에 학원을 끊은 걸 깜빡하고 가방을 메고 나왔다고 한다. 떡볶이를 사 먹여서 데리고 들어왔다.', place: 'playground', who: 'me', face: 'quiet', run: 'walk', light: 'dusk', if: (s) => on(s, 'debtCut') },
      { when: 'mid', t: '{짝}이/가 자기도 힘들다고 하길래 누구 때문이냐고 쏘아붙였다. 그 뒤로 이틀 동안은 둘 다 밥 먹으라는 말만 했다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'talk', emote: '...', light: 'night' },
      ...paid({ when: 'mid', t: '빚 갚는 날이 토요일이라 돈은 월요일에 나간다고 한다. {짝}은/는 그사이에 돈이 없어질까 봐 주말 내내 통장을 들여다봤다.', place: 'bank', who: 'partnerOnly', face: 'uneasy', run: 'phone', emote: '돈' }),
      { when: 'mid', t: '옆집이 차를 바꿨다. {짝}이/가 주차장에서 한 바퀴 돌아보고 왔다. 문도 잘 안 열리지만 우리 차도 아직 탈 만하다고 둘이 큰소리를 쳤다.', place: 'carFront', who: 'couple', face: 'quiet', run: 'walk' },
      { when: 'mid', t: '{짝} 생일인데 선물 없이 미역국만 끓였다. {아이}이/가 선물은 없냐고 묻자 {짝}이/가 미역국을 받지 않았냐고 했다. 내년에는 챙겨 줘야겠다.', place: 'dinner', who: 'family', face: 'quiet', run: 'talk', if: (s) => [9, 10].includes(month(s)) },
      { when: 'mid', t: '자다가 {짝} 휴대폰이 울려서 둘 다 벌떡 일어났다. 배터리가 없다는 소리였다. 이러다 내가 먼저 병나겠다.', place: 'living', who: 'couple', face: 'startled', run: 'sleep', light: 'night' },
      // 잦아들 때
      { when: 'ease', t: '{짝}이/가 걷자고 했다. 돈 얘기를 하려나 했는데 그냥 동네를 돌고 꽈배기를 사 먹었다. 별 얘기 안 해도 오랜만에 좋았다.', place: 'street', who: 'couple', face: 'home', run: 'walk', light: 'dusk' },
      { when: 'ease', t: '마트에서 {짝}은/는 고기를 담고 나는 두부를 담았다. 이번에는 아무것도 안 빼고 둘 다 샀다.', place: 'store', who: 'couple', face: 'home', run: 'walk' },
      { when: 'ease', t: '다음 달부터 이자가 2만 원 준다고 {짝}이/가 문자를 보여 줬다. 2만 원에 이렇게 기분이 좋을 줄은 몰랐다.', place: 'chat', who: 'couple', face: 'home', run: 'phone' },
      { when: 'ease', t: '빚 걱정에 새벽마다 식탁에 나와 앉아 있던 {짝}이/가 오늘은 코를 골며 잤다. 그걸 보니 나도 마음이 놓여서 푹 잤다.', place: 'kitchenNight', who: 'meOnly', face: 'home', run: 'rest', light: 'night' },
      { when: 'ease', t: '우편함을 나흘 만에 열었더니 가스 요금 고지서가 와 있었다. 전에는 하루에 두 번씩 보던 걸 이제는 잊어버리고 산다.', place: 'door', who: 'meOnly', face: 'home', run: 'walk' },
      { when: 'ease', t: '“우리 여행 갈 돈 따로 모을까?” {짝}이/가 물어서 한 달에 3만 원씩 넣기로 했다. 어디로 갈지는 {아이}한테 맡겼다.', place: 'kitchen', who: 'couple', face: 'home', run: 'talk', fx: '현금-3' },
      { when: 'ease', t: '할머니 댁에 갔더니 {짝} 밥을 꾹꾹 눌러 담아 주시고 내 밥도 똑같이 담아 주셨다. 돈 얘기는 안 꺼내셨다.', place: 'grandma', who: 'family', face: 'home', run: 'rest', if: granKnows },
      { when: 'ease', t: '친구 모임에 몇 달 만에 나갔다. 왜 안 왔냐고들 하길래 집에 일이 좀 있었다고만 했다. 실컷 떠들고 오니 살 것 같았다.', place: 'snack', who: 'meOnly', face: 'home', run: 'talk', light: 'night' },
      { when: 'ease', t: '뉴스에 코인 얘기가 나오자 {짝}이/가 텔레비전에 대고 “하지 마세요” 했다. {아이}이/가 먼저 웃고 나도 따라 웃었다.', place: 'living', who: 'family', face: 'giggle', run: 'rest', light: 'night', if: (s) => on(s, 'debtTold') },
      ...paid({ when: 'ease', t: '빚 갚는 날인데 싸우지 않고 지나갔다. {짝}이/가 냈다고 하길래 수고했다고 했다. 그러고 셋이 귤을 까먹었다.', place: 'living', who: 'family', face: 'home', run: 'rest', emote: '돈' }),
    ],
    beats: [
      { id: 'w-debt-pay', after: 3 },
      { id: 'w-debt-again', after: 3, if: (s, a) => a.heat >= 36 },
      { id: 'w-debt-cut', after: 3 },
      { id: 'w-debt-kid', after: 3, if: (s) => !on(s, 'debtTold') },
      { id: 'w-debt-gran', after: 3, if: (s, a) => a.heat >= 14 },
    ],
    good: 'w-debt-good',
    bad: 'w-debt-bad',
    min: 13,
    max: 24,
    later: { good: ['w-debt-letter', 3], bad: ['w-debt-half', 3] },
    // 남는 돈으로 놀러 가거나 남에게 빌려주는 얘기는 이 빚을 모르는 집처럼 들린다.
    clash: ['c-trip', 'm-market', 'm-market-down', 'm-market-up', 'm-grad', 'm-rent', 'u-raise', 'u-uncle', 'h-big-loan', 'f-rooftop', 'a-lent', 'o-savings-trip'],
    scar: ['따로 쓰는 통장', '돈을 각자 쓰면서 부부 사이가 서먹해요. ‘우리 둘을 챙긴다’를 고르면 덜 멀어져요.'],
    season: {
      hot: [
        both('{짝}이/가 진 빚이 나온 뒤로는 저녁을 먹어도 할 말이 없다. {짝}은/는 베란다로 나가고 나는 부엌에 있다. 거실에 혼자 앉아 있는 {아이} 보기가 미안하다.'),
        both('달력을 새 장으로 넘겼다. {짝}이/가 진 빚이 빠져나가는 날에만 동그라미가 있다. 예전에는 놀러 갈 날도 적어 두고 했는데 요즘은 달력만 봐도 한숨이 난다.'),
      ],
      mid: [
        both('밤마다 둘이 영수증을 펴 놓고 {짝}이/가 진 빚을 어떻게 갚을지 얘기한다. 싸우는 날은 줄었다. 그래도 말을 안 하고 지나가는 날이 아직 있다.'),
        both('철이 바뀌었지만 올해는 아무도 새 옷을 안 사기로 했다. {짝}이/가 작년 옷을 꺼내 단추를 다시 달았다. 빚 얘기는 안 해도 서로 애쓰는 건 안다.'),
      ],
      ease: [
        both('{짝}이/가 장을 봐 오면서 내가 좋아하는 두유를 사 왔다. 빚을 갚기 시작하고는 제일 싼 것만 사던 사람이라, 두유 한 상자가 뭐라고 고마웠다.'),
        both('저녁에 {짝}이랑/랑 이번 달에 쓴 돈을 적었다. 적다 보니 다른 얘기를 하고 있었다. {아이}이/가 방에서 나와 옆에 앉았다.'),
      ],
    },
    wake: {
      good: [
        { t: '월급날 아침에 {짝}이/가 오늘이 빚 빠져나가는 날이라고 먼저 말했다. 전에는 내가 문자를 보고 물어야 나오던 말이다.', place: 'kitchen', who: 'couple', face: 'home', run: 'talk', if: earning },
        { t: '마트 계산대에서 {짝}이/가 카드를 꺼내다가 내 눈치를 봤다. 세제 한 통 사는 건데, 그 정도는 그냥 사라고 했다.', place: 'store', who: 'couple', face: 'quiet', run: 'walk' },
        { t: '회사 사람들이 코인 얘기를 하길래 {짝}이/가 해 봐서 아는데 하지 말라고 말렸다고 한다. 이제 그런 얘기를 웃으면서 한다.', place: 'dinner', who: 'couple', face: 'home', run: 'talk', if: earning },
      ],
      bad: [
        { t: '돈을 각자 쓰기로 한 뒤로 {짝}이/가 빈방마다 불을 끄고 다닌다. 전기세를 내가 내서 그런단다. 아껴 주는 건지 따지는 건지 모르겠다.', place: 'living', who: 'couple', face: 'quiet', run: 'walk', light: 'night' },
        { t: '냉장고 위 칸에는 내가 산 것, 아래 칸에는 {짝}이/가 산 것이 들어 있다. {아이}이/가 우유를 꺼내다가 이건 누구 거냐고 물어서, 그런 건 그냥 먹으라고 했다.', place: 'fridge', who: 'child', face: 'uneasy', run: 'rest' },
        { t: '셋이 갈비탕을 먹고 {짝}이랑/랑 반씩 계산했다. 가족끼리 밥값을 나눠 내고 있으니 사장님 보기에 좀 민망했다.', place: 'snack', who: 'family', face: 'quiet', run: 'rest' },
        { t: '할머니 생신에 {짝}도 나도 봉투를 따로 준비했다. 할머니가 왜 두 개냐고 물으시는데 둘 다 대답을 얼버무렸다.', place: 'grandma', who: 'grandma', face: 'uneasy', run: 'talk' },
        { t: '휴지가 떨어졌는데 {짝}도 나도 이번에는 자기가 살 차례가 아니라고 했다. 결국 {아이}이/가 편의점에서 비싼 걸 사 왔다.', place: 'fridge', who: 'meOnly', face: 'quiet', run: 'rest', if: (s) => !apart(s) },
      ],
    },
    letter: {
      good: '우리 집에 빚 있을 때 {나}이랑/랑 {다른부모}이/가 월급날마다 식탁에 같이 앉아 있던 거, 나 방에서 다 봤어. 그래서 덜 무서웠어.',
      bad: '냉장고에 전기세랑 관리비를 누가 낼지 나눠 적은 종이 붙어 있었잖아. 내 학원비는 누가 내나 해서 나 그거 매일 봤어.',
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
          fx: '짜증-5 부부-6 스트레스+5',
          heat: -4,
          then: '“등록금 좀 불려 보려고 했어.” {짝}이/가 머리를 말리다 말고 털어놨다. 주식으로 잃고, 그걸 메우려고 대출을 받아 코인을 샀다고 했다. 소리를 지르고 싶었지만 {아이}이/가 방에 있어서 참았다. 밤새 천장만 보다가 출근했다.',
          who: 'couple',
          place: 'living',
          light: 'night',
        },
        {
          say: '봉투를 식탁에 두고 말해 주길 기다린다',
          mark: '기다리기',
          fx: '체력+6 부부+3 현금-9',
          heat: 8,
          then: '이튿날 보니 봉투가 없어졌다. {짝}은/는 저녁마다 밥을 하고 설거지까지 하면서도 말을 안 했다. 나흘째 밤에야 주식으로 잃고, 그거 메우려고 대출받아서 코인을 샀다고 했다. 기다리는 동안 내 속은 속대로 타고 연체 이자도 9만 원이나 붙었다.',
          who: 'couple',
          place: 'living',
          tag: '안방',
          light: 'night',
          face: 'quiet',
        },
        {
          say: '{아이}이/가 잠들면 통장을 다 꺼내 놓는다',
          mark: '함께',
          fx: '체력-6 부부-3 짜증+2',
          heat: -8,
          then: '{짝}이/가 주식으로 잃은 돈부터 말했다. 그걸 메우려고 대출을 받아 코인을 샀는데 그것도 잃었다고 했다. 하나씩 받아 적고 나니 새벽 두 시였다. 기가 막혔지만, 얼마인지 다 알고 나니 이제 뭐라도 할 수 있을 것 같았다.',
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
        '{짝}이/가 나 몰래 코인을 사느라 진 빚이 ' +
        owed(s) +
        '이다. 둘이 반차를 내고 은행에 갔더니 지금대로면 달마다 ' +
        monthly(s) +
        '씩 5년을 갚아야 한다고 했다. 5년이면 {아이}이/가 대학에 가고도 남는다. 머리가 멍해졌다.',
      pick: [
        {
          say: '여행 적금을 깨서 6백만 원을 갚는다',
          mark: '돈',
          fx: '현금-600 부부+4 의욕-3',
          heat: -10,
          flag: 'debtPaid',
          then: '셋이 제주도에 가려고 몇 년을 모은 적금이다. 직원이 정말 깨겠냐고 묻는데 대답이 잘 안 나왔다. 그래도 6백만 원을 갚고 나니 다달이 낼 돈이 줄었다. 집에 오는 버스에서 {짝}이/가 제주도 못 간다는 말은 자기가 {아이}한테 하겠다고 했다.',
          face: 'quiet',
        },
        {
          say: '신용회복위원회에 가서 상담을 받는다',
          mark: '정보',
          fx: '체력-7 짝체력-6 부부+3',
          heat: -7,
          then: '번호표를 뽑고 두 시간을 기다렸는데 우리 또래가 많았다. 상담해 주는 분이 이자를 낮춰 나눠 갚는 길을 짚어 주고, 카드부터 줄이라고 했다. {짝}이/가 꺼낸 카드 네 장 가운데 두 장은 내가 모르는 거였다. 화가 났지만 그래도 길이 있다니 다행이었다.',
          place: 'office',
          tag: '상담 창구',
          tone: 'listen',
        },
        {
          say: '“그냥 5년 동안 나눠 낼게요”',
          mark: '기다리기',
          fx: '체력+7 스트레스-3 부부-4',
          heat: 9,
          then: '서명 두 번에 끝났다. {짝}은/는 그래도 숨은 쉬겠다고 했다. 집에 와서 계산해 보니 첫 달에 내는 돈은 반이 이자다. 남의 일처럼 말하는 {짝}이/가 얄미웠지만, 당장 목돈이 없으니 어쩔 수 없다.',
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
      text: '자다가 {짝} 휴대폰이 켜져서 봤더니 대출금 300만 원이 들어왔다는 문자였다. 코인으로 진 빚을 나한테 들킨 지 두 달도 안 됐는데 또 빌렸다. {짝}이/가 눈을 떴다. “이번에 오르면 지난번 거 다 메울 수 있어.”',
      pick: [
        {
          say: '그 자리에서 300만 원을 돌려보내게 한다',
          mark: '나서기',
          fx: '부부-4 체력-6 짜증+4',
          heat: -8,
          flag: 'debtAppOff',
          then: '빌린 지 2주 안이면 물릴 수 있다고 해서 그 자리에서 돈을 돌려보냈다. 코인 앱도 내 앞에서 지우게 했다. {짝}은/는 다시는 안 그러겠다고 하는데 이제 그 말도 잘 안 믿긴다. 둘 다 아침까지 못 자고 출근했다.',
          face: 'quiet',
        },
        {
          say: '{짝} 월급 통장을 내가 맡겠다고 한다',
          mark: '규칙',
          fx: '부부-9 짜증-4 짝체력-4',
          heat: -11,
          then: '아침에 300만 원을 도로 갚고 {짝} 통장과 카드를 내 서랍에 넣었다. {짝}은/는 출근할 때마다 나한테 만 원을 받아 간다. 목요일에는 달라는 말도 안 하고 나가더니 저녁에 회사에서 집까지 걸어왔다. 이렇게까지 해야 하나 싶다가도, 안 그러면 내가 불안하다.',
          place: 'door',
          face: 'quiet',
          light: 'day',
        },
        {
          say: '못 본 척하고 돌아눕는다',
          mark: '기다리기',
          fx: '현금-210 부부+6 체력+6',
          heat: 13,
          then: '{짝}은/는 그 300만 원을 또 코인에 넣어 열하루 만에 210만 원을 잃었고, 그 돈은 우리 통장에서 나갔다. 그동안 설거지를 다 하면서 내 눈치를 보더니, 그날 안 자고 있었냐고 묻길래 그렇다고 했다. 그때 못 본 척한 내 탓도 있는 것 같아서 크게 화도 못 냈다.',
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
        '{짝}이/가 몰래 진 빚을 갚느라 달마다 ' +
        monthly(s) +
        '이 나간다. 저녁에 {짝}이/가 {아이} 학원을 하나만 끊으면 안 되겠냐고 했다. 틀린 말은 아닌데 왜 하필 애 학원부터냐 싶어 화가 났다. 방에서는 {아이}이/가 그 학원 숙제를 하고 있다.',
      pick: [
        {
          say: '학원을 끊고 {아이}한테 까닭을 말한다',
          mark: '함께',
          board: '-academy',
          fx: '신뢰+4 스트레스+7 의욕-3',
          heat: -7,
          flag: 'debtTold',
          then: '{아이}이/가 끝까지 듣더니 얼마냐고 물어서 말해 줬다. 화를 낼 줄 알았는데 “그럼 이건 안 해도 되네” 하고 하던 숙제를 덮었다. 그러고도 학원 책은 일주일이 지나도 못 치우고 있다. 애한테 이런 걸 겪게 해서 미안하다.',
          who: 'family',
          face: 'quiet',
          tone: 'listen',
        },
        {
          say: '“당분간 쉬자”고만 하고 학원을 끊는다',
          mark: '규칙',
          board: '-academy',
          fx: '신뢰-5 부부+4 의욕-2',
          heat: -4,
          flag: 'debtCut',
          then: '“나 뭐 잘못했어?” {아이}이/가 제일 먼저 한 말이 그거였다. 그런 거 아니라고, 학원이 멀어서 그런다고 둘러댔다. 걸어서 7분 거리인데 누가 믿겠나. {아이}은/는 더 안 묻고 방으로 들어갔다. 차라리 사실대로 말할걸 그랬다.',
          place: 'door',
          who: 'me',
          face: 'uneasy',
        },
        {
          say: '학원은 두고 내가 토요일에도 일한다',
          mark: '밀기',
          fx: '체력-9 부부-3 현금+60 의욕+3',
          heat: 3,
          then: '{짝}이/가 토요일마다 도시락을 싸 준다. 고맙다고 하면 되는데 그 말이 안 나온다. 현관에서 미안하다고 하는데도 다녀온다고만 하고 나왔다. 6일을 일하니 일요일은 하루 종일 잔다. 그래도 학원은 안 끊었으니 {아이}은/는 아직 아무것도 모른다.',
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
        '{아이}이/가 자는 줄 알고 {짝}이/가 코인으로 진 빚 얘기를 하고 있었다. 물을 마시러 나온 {아이}이/가 부엌 앞에 서서 다 듣고 있었다. ' +
        (on(s, 'debtCut') ? '“학원 끊은 거, 돈 때문이었어?”' : '“' + owed(s) + '이 뭐야?”'),
      pick: [
        {
          say: '앉히고 얼마인지까지 다 말해 준다',
          mark: '함께',
          fx: '신뢰+6 스트레스+8 체력-3',
          heat: -6,
          flag: 'debtTold',
          then: (s) =>
            '“그럼 나 ' +
            (year(s) >= 7 ? '대학은' : '고등학교는') +
            ' 갈 수 있어?” {아이}은/는 그것부터 물었다. {짝}이/가 갈 수 있다고, 갚는 건 자기가 할 일이라고 말해 줬다. {아이}은/는 알았다고 하고 방으로 들어갔다. 숨기던 걸 말하니 속은 편한데, 괜히 애한테까지 걱정을 시킨 것 같기도 하다.',
          tone: 'listen',
        },
        {
          say: '“어른들 일이야. 들어가서 자”',
          mark: '기다리기',
          fx: '짜증-5 체력+4 신뢰-7 스트레스+3',
          heat: 9,
          then: (s) =>
            '{아이}은/는 알았다고 하고 들어갔다. 그런데 이튿날 충전기를 빌리러 갔다가 {아이} 휴대폰을 보니 ‘빚 ' +
            owed(s) +
            '이면 집 망하나요’라고 검색해 놓았다. 얘가 혼자 얼마나 걱정했을지 생각하니 눈물이 핑 돌았다.',
          place: 'room',
          who: 'me',
        },
        {
          say: '{짝}한테 직접 말하라고 하고 비켜 준다',
          mark: '맡기기',
          fx: '짝신뢰-6 신뢰+3 부부+3 스트레스+5',
          heat: -8,
          flag: 'debtTold',
          then: '방에 들어가 있는데 {짝}이/가 우는 소리가 났다. 나중에 들으니 {아이}은/는 왜 그랬냐고 한마디만 묻고 더는 말을 안 했다고 한다. {짝}은/는 화를 내는 것보다 그게 더 힘들었는지 다음 날까지 눈이 부어 있었다.',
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
      text: '{짝}의 어머니, 그러니까 {아이} 할머니가 전화하셨다. 지난주에 {짝}이/가 이자가 몇 퍼센트냐고 묻더라며 무슨 일 있는 거 아니냐고 하신다. 코인으로 빚을 진 얘기는 아직 안 드렸다. 옆에서 {짝}이/가 말하지 말라고 손을 젓는다.',
      pick: [
        {
          say: '사실대로 말씀드리고 돈을 빌린다',
          mark: '나서기',
          fx: '부부-8 짝체력-5 짜증-5',
          heat: -11,
          flag: 'debtGran',
          then: '이튿날 할머니가 보내신 5백만 원이 들어왔고, 그날로 빚을 갚는 데 다 나갔다. {짝}은/는 왜 말했냐며 며칠 동안 나를 안 봤다. 할머니는 전화하실 때마다 밥은 먹고 사냐고 물으신다. 급한 불은 껐는데 전화 받기가 겁난다.',
          face: 'quiet',
        },
        {
          say: '“아무 일 없어요” 하고 끊는다',
          mark: '기다리기',
          fx: '부부+7 체력-4 짜증+4',
          heat: 9,
          then: '“그래, 없으면 됐다.” 전화를 끊자 {짝}이/가 고맙다고 했다. 이틀 뒤에 할머니가 쌀 20킬로하고 김치 두 통을 보내셨다. 잘 받았다고 전화드리니 별일 없으면 됐다고만 하셨다. 말은 안 하셔도 다 아시는 것 같아 얼굴이 화끈거렸다.',
          place: 'kitchen',
          tone: 'awkward',
        },
        {
          say: '{짝}한테 전화기를 넘긴다',
          mark: '맡기기',
          fx: '부부-4 짝체력-7 체력+3',
          heat: -7,
          flag: 'debtGranKnows',
          then: '“엄마, 나 사고 쳤어.” {짝}은/는 그 말만 하고 다음 말을 못 했다. 할머니는 돈 얘기보다 {아이}도 아느냐고 먼저 물으셨다. {짝}은/는 30분을 혼나고 나서 진작 말할걸 그랬다고 했다. 나도 이제 안 숨겨도 되니까 편하다.',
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
        (apart(s) ? '따로 지내는 {짝}이/가 집에 들렀다가' : '밤에 {짝}이/가') +
        ' 이번 달 것도 냈다면서 통장 앱을 켜서 내 앞에 놓았다. 나 몰래 졌던 빚이 이제 ' +
        leftOver(s) +
        ' 남았다. 몇 달 전만 해도 문자만 와도 감추던 사람이라 좀 놀랐다.',
      pick: [
        {
          say: '“이제 다달이 안 보여 줘도 돼”',
          mark: '맡기기',
          fx: '부부+9 스트레스-4 짜증+4',
          then: (s) =>
            apart(s)
              ? '“그래도 보여 줄게.” 다음 달에는 {짝}이/가 통장 화면을 찍어 보냈는데 그다음 달에는 안 보냈다. 또 무슨 일인가 싶어 밤새 전화를 할까 말까 했다. 아침에 ‘어제 냈어. 말하는 걸 잊었네’ 하고 문자가 왔다. 마음을 놓으려면 아직 시간이 걸릴 것 같다.'
              : '“그래도 보여 줄게.” 다음 달에는 정말 보여 줬는데 그다음 달에는 말이 없었다. 또 무슨 일인가 싶어 밤에 {짝} 휴대폰을 집었다 놓았다 했다. 아침에야 {짝}이/가 어제 냈는데 말하는 걸 잊었다고 했다. 아직은 연락이 조금만 늦어도 가슴이 뛴다.',
          tone: 'smile',
        },
        {
          say: '“다 갚을 때까지 같이 보자”',
          mark: '함께',
          fx: '부부+6 짜증-6 체력-3',
          then: '달마다 한 번은 둘이 앉아서 같이 보기로 했다. 첫 달에는 둘 다 할 말이 없어서 통장만 쳐다봤다. 그래도 남은 돈이 지난달보다 줄어든 걸 보니 좀 낫다. {짝}이/가 다 갚으면 고기를 먹으러 가자고 하길래 그 전에도 좀 먹자고 했다.',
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
        '코인 빚 때문에 몇 달을 싸우다가 앞으로 돈은 각자 벌어서 각자 쓰기로 했다. 내가 먼저 말했고 {짝}도 그러자고 했다. ' +
        (apart(s) ? '따로 지내는 중이라 전화로 한 얘기다. ' : '') +
        '종이를 반으로 나눠서 전기세는 내 쪽, 관리비는 {짝} 쪽에 적어 냉장고에 붙였다. {아이}한테 드는 돈은 어떻게 할지 아직 못 정했다.',
      pick: [
        {
          say: '{아이}한테 드는 돈은 반씩 내기로 한다',
          mark: '함께',
          fx: '신뢰+2 부부-6 스트레스+6',
          then: '학원비도 반, 급식비도 반이다. 문제집 한 권을 사도 둘이 반씩 보낸다. {아이}은/는 돈 들 일이 생기면 누구한테 먼저 말해야 하냐고 묻는다. 공평하기는 한데 애한테 못 할 짓 같다.',
          who: 'family',
        },
        {
          say: '{아이}한테 드는 돈은 내가 다 내겠다고 한다',
          mark: '나서기',
          fx: '신뢰+3 부부-10 체력-5 짜증-2',
          then: (s) =>
            apart(s)
              ? '{짝}은/는 전화로 “알았어” 하고 끊었다. 그달부터 {아이}한테 드는 돈은 내가 다 낸다. {아이}이/가 냉장고에 붙은 종이를 보더니 {다른부모}은/는 이제 자기한테 돈을 안 쓰냐고 물었다. 그런 거 아니라고 했는데, 종이에는 정말 그렇게 적혀 있다.'
              : '그날부터 {짝}은/는 저녁을 먹으면 자기 그릇만 씻는다. 나도 지기 싫어서 내 그릇만 씻었다. 하루는 {아이}이/가 셋 다 씻어 놓고 들어갔다. 애 보기 부끄러운데도 둘 다 먼저 숙이지를 못한다.',
          place: 'kitchen',
        },
      ],
    },
    // 석 달 뒤. 잘 넘긴 집에는 똑같은 봉투가 또 오고, 돈을 가른 집에는 체험학습비를 누가 낼지가 온다.
    {
      id: 'w-debt-letter',
      chain: true,
      if: (s) => !on(s, 'separate'),
      topic: '부부',
      place: 'door',
      tag: '우편함 앞',
      who: 'meOnly',
      face: 'uneasy',
      tone: 'awkward',
      alarm: 'letter',
      title: '{짝} 앞으로 또 온 은행 봉투',
      text: '우편함에 그때하고 똑같은 은행 봉투가 와 있다. 받는 사람이 또 {짝}이다. 나 몰래 진 빚을 들킨 뒤로 {짝}은/는 통장을 먼저 보여 줬다. 그래도 봉투를 쥔 손에 땀이 난다. {짝}은/는 한 시간 뒤에 들어온다.',
      pick: [
        {
          say: '지금 바로 뜯어 본다',
          mark: '나서기',
          fx: '짜증-6 부부-7',
          then: '다달이 내는 이자가 만 2천 원 오른다는 안내였다. 봉투를 도로 붙이려고 풀을 찾는데 {짝}이/가 들어왔다. “물어보면 보여 줄 텐데.” 서운해하는 게 보여서 미안하다고 했다. 그래도 이런 봉투가 또 오면 나는 또 뜯어 볼 것 같다.',
          who: 'couple',
          face: 'quiet',
          place: 'living',
        },
        {
          say: '식탁에 올려 두고 {짝}을/를 기다린다',
          mark: '기다리기',
          fx: '부부+7 체력-5 짜증+3',
          then: '저녁을 차리면서도 자꾸 봉투에 눈이 갔다. {짝}이/가 들어와 가방도 안 내리고 봉투부터 뜯더니 나한테 먼저 보여 줬다. 다달이 내는 이자가 만 2천 원 오른다는 안내였다. 평소 같으면 투덜댔을 텐데 그 정도면 다행이라고 둘 다 웃었다.',
          who: 'couple',
          face: 'home',
          place: 'kitchen',
        },
        {
          say: '{짝}한테 전화해서 뭐냐고 묻는다',
          mark: '묻기',
          fx: '부부+3 짜증-2 짝체력-6',
          then: '“나 이번에는 진짜 아무것도 안 했어.” {짝}이/가 버스 안에서 작게 말했다. 그러고는 뛰어왔는지 평소보다 20분이나 일찍 들어와 같이 뜯었다. 다달이 내는 이자가 만 2천 원 오른다는 안내였다. {짝}은/는 땀을 닦으면서 자기도 겁났다고 했다.',
          who: 'couple',
          face: 'uneasy',
          place: 'living',
        },
      ],
    },
    {
      id: 'w-debt-half',
      chain: true,
      week: 1,
      if: (s) => !on(s, 'separate') && schoolDay(s),
      topic: '가족',
      place: 'kitchen',
      who: 'family',
      face: 'quiet',
      tone: 'awkward',
      alarm: 'letter',
      title: '체험학습비 28만 원을 누가 낼까',
      text: '{아이}이/가 체험학습비 28만 원을 내라는 안내문을 식탁에 놓았다. {짝}이/가 진 빚으로 싸우다가 돈을 각자 쓰기로 한 지 석 달째라, 둘 다 누가 낼지 말을 못 했다. 눈치를 보던 {아이}이/가 14만 원씩 반반 내면 되지 않냐고 했다.',
      pick: [
        {
          say: '28만 원을 내가 다 낸다',
          mark: '돈',
          fx: '현금-28 신뢰+4 스트레스-3 부부-4',
          then: '내가 다 냈더니 {짝}이/가 {아이} 몫이라며 14만 원을 보냈다. 도로 보냈더니 또 왔다. 서로 고집을 부리다가 그 돈은 {아이} 통장에 넣었다. {아이}은/는 가게 된 것만 좋아서 벌써 뭘 입고 갈지 고른다.',
          who: 'meOnly',
          place: 'living',
        },
        {
          say: '“{아이} 돈만이라도 같이 모으자”',
          mark: '함께',
          fx: '부부+7 현금-14 체력-4 짜증+5',
          then: '{짝}도 바로 그러자고 했다. 다음 날 같이 은행에 가서 {아이} 이름으로 통장을 하나 만들었다. 전기세하고 관리비는 아직 각자 낸다. 그래도 {아이} 일로 둘이 같이 나갔다 온 게 몇 달 만이다.',
          who: 'couple',
          place: 'bank',
        },
        {
          say: '{아이} 말대로 14만 원만 낸다',
          mark: '규칙',
          fx: '짜증-5 현금-14 신뢰-6 스트레스+4',
          then: '돈은 이튿날 둘 다 냈다. {아이}은/는 나한테도 {짝}한테도 따로 고맙다고 했다. 그 뒤로는 안내문이 나오면 사진을 찍어서 우리 둘한테 따로 보낸다. 애한테 중간에서 이런 것까지 챙기게 만들었다.',
          who: 'me',
          place: 'chat',
        },
      ],
    },
  )
  Object.assign(afterBook, {
    'w-debt-letter': [
      { t: '{짝}이/가 우편함을 먼저 보고 온다. 자기 앞으로 온 봉투는 안 뜯고 식탁에 올려 둔다. 같이 보자는 뜻인 것 같아 고맙다.', w: 3, place: 'kitchen', who: 'couple', face: 'quiet', run: 'walk' },
      { t: '이자가 만 2천 원 올라서 어디서 줄일지 둘이 얘기했다. {짝}은/는 점심 커피를 끊고 나는 택시를 안 타기로 했다.', w: 3, place: 'kitchenNight', who: 'couple', face: 'home', run: 'write', light: 'night' },
      { t: '{짝}이/가 버스에서 은행 문자를 찍어 보냈다. 내가 묻기 전에 먼저 보낸 건 처음이라 봤다고 바로 답해 줬다.', w: 3, place: 'chat', who: 'meOnly', face: 'home', run: 'phone' },
    ],
    'w-debt-half': [
      { t: '{아이}이/가 돈 들 데가 생기면 나한테만 말한다. 이번 주에는 실내화값이었다. 옆에서 듣던 {짝}이/가 좀 서운해했다.', w: 3, place: 'living', who: 'family', face: 'uneasy', run: 'talk' },
      { t: '{아이} 이름으로 만든 통장에 첫 달 돈이 들어왔다. 내가 넣으려고 보니 {짝} 것이 먼저 와 있었다. 이건 안 밀리고 낼 것 같다.', w: 4, place: 'bank', who: 'couple', face: 'home', run: 'phone' },
      { t: '체험학습을 다녀온 {아이}이/가 {짝} 것하고 내 것 열쇠고리를 하나씩 사 왔다. 요즘은 이런 것만 봐도 애한테 미안하다.', w: 3, place: 'living', who: 'family', face: 'quiet', run: 'rest' },
    ],
  })

  // ── 내 재검사 ──
  // 혹을 떼기 앞과 뒤는 하는 일이 다르다. 흐르는 줄도 갈라 둔다.
  const cut = (s) => s.seen['w-sick-ward'] != null
  const before = (s) => !cut(s)
  // 떼는 날짜를 잡기 전. 날짜를 잡은 날 박 부장도 알게 된다.
  const undated = (s) => before(s) && s.seen['w-sick-date'] == null
  // {짝}이/가 혹 얘기를 알게 된 뒤. 사진을 안 보낸 집은 큰 병원에 가는 날 아침에 말한다.
  const told = (s) => before(s) && (on(s, 'sickSaw') || s.seen['w-sick-wait'] != null)
  // 회사에 다시 나가기 전과 뒤
  const fresh = (s) => cut(s) && s.seen['w-sick-work'] == null,
    resting = (s) => fresh(s) || on(s, 'sickRest'),
    working = (s) => cut(s) && (on(s, 'sickHalf') || on(s, 'sickBack'))
  const schoolDay = (s) => !isVacation(s) && !schoolOut(s)
  // 계절 화면의 첫 글. 아직 {짝}한테 말을 못 한 집, 혹을 떼기 전, 떼고 난 뒤가 다르다.
  const ailing = (first, then) => (s) =>
    apart(s)
      ? cut(s)
        ? '혹을 뗀 자리가 아직 욱신거린다. {짝}은/는 따로 지내면서도 저녁마다 밥은 먹었냐고 전화를 한다. {아이}이/가 옆에서 나 대신 먹었다고 대답해 준다.'
        : '위에 난 혹을 떼야 한다. {짝}은/는 따로 지내고 있어서 병원 가는 날은 {아이}이/가 챙긴다. 냉장고에 날짜를 큼직하게 써 붙여 놨다.'
      : cut(s) ? then : told(s) ? first : '위에 혹이 있다는 검진 결과지를 가방에 숨겨 두고 밤마다 꺼내 본다. {짝}한테 말해야 하는데 걱정할까 봐 아직 못 했다. 혼자 알고 있으니 잠이 안 온다.'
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
    why: '위에 난 혹 때문에 내 체력이 매주 떨어지고 식구들도 지친다. 우리 둘을 챙기거나 온 집이 쉬엄쉬엄 가면 빨리 낫는다.',
    say: {
      hot: ['“괜찮아. 조금만 누울게.”', '명치를 손으로 누르고 있다', '“오늘은 죽 먹을래.”'],
      mid: ['밥을 반 공기만 먹는다', '“병원에서 연락 왔어?”', '휴대폰에 병원 앱을 깔았다'],
      ease: ['“이제 밥 먹어도 된대.”', '한 정거장 먼저 내려 걷는다', '“커피는 반 잔만.”'],
    },
    lines: [
      // 떼기 전, 한창 걱정될 때
      { when: 'hot', t: '밤마다 휴대폰으로 ‘위 용종’을 찾아본다. 괜찮다는 글도 많은데 꼭 큰일 난다는 글만 눈에 들어온다.', place: 'living', who: 'meOnly', face: 'uneasy', run: 'phone', light: 'night', if: before },
      { when: 'hot', t: '동료들이 점심에 매운탕을 먹으러 가자고 했다. 아프다고 하기 싫어서 약속이 있다고 둘러대고 편의점에서 두유를 마셨다.', place: 'office', who: 'meOnly', face: 'quiet', run: 'rest', if: undated },
      { when: 'hot', t: '{짝}이/가 서랍을 다 뒤져서 보험 증서를 찾았다. 글씨가 너무 작아서 둘 다 못 읽고 휴대폰으로 찍어서 키워 봤다.', place: 'living', who: 'couple', face: 'uneasy', run: 'write', if: told },
      { when: 'hot', t: '회의하는데 병원에서 문자가 왔다. 결과가 나온 줄 알고 가슴이 덜컥했는데 주차장 공사 안내였다.', place: 'office', who: 'meOnly', face: 'startled', run: 'phone', emote: '땀', if: undated },
      { when: 'hot', t: '검사비를 냈는데 생각보다 비쌌다. {짝}한테 영수증 사진을 보냈더니 돈 걱정 말고 하라는 건 다 하라고 바로 답이 왔다.', place: 'hospital', who: 'meOnly', face: 'quiet', run: 'phone', emote: '돈', fx: '현금-34', if: told },
      { when: 'hot', t: '새벽에 속이 쓰려서 부엌에 앉아 있었더니 {짝}이/가 나와서 등을 두드려 줬다. 체한 건 아니지만 그러고 있으니 좀 나았다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', light: 'night', if: before },
      { when: 'hot', t: '{아이}이/가 학교에 가면서 “갔다 올게”를 두 번이나 했다. 애도 내가 신경 쓰이는 것 같아 현관까지 나가서 배웅해 줬다.', place: 'door', who: 'me', face: 'uneasy', run: 'walk', if: (s) => before(s) && schoolDay(s) },
      { when: 'hot', t: '큰 병이면 어쩌나 싶어 내 옷을 미리 정리했더니 {짝}이/가 죽을 사람처럼 왜 그러냐고 화를 내며 도로 다 걸어 놓았다.', place: 'living', who: 'couple', face: 'quiet', run: 'walk', if: told },
      // 떼고 난 뒤, 한창 힘들 때
      { when: 'hot', t: '퇴원하고 머리를 감다가 어지러워서 주저앉았다. {짝}이/가 들어와서 남은 거품을 헹궈 줬다. 혼자 머리도 못 감는 게 서러웠다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', if: fresh },
      { when: 'hot', t: '내가 미음을 먹으니까 {아이}도 오늘은 이게 편하다며 밥을 물에 말아 먹었다. 나 때문에 고기반찬도 마음 놓고 못 먹는다.', place: 'dinner', who: 'me', face: 'quiet', run: 'rest', if: fresh },
      { when: 'hot', t: '부엌에서 그릇 깨지는 소리가 나서 일어나려는데 {짝}이/가 나오지 말라고 소리쳤다. 누워 있어도 귀는 자꾸 부엌으로 간다.', place: 'kitchen', who: 'partnerOnly', face: 'uneasy', run: 'walk', emote: '!', if: cut },
      { when: 'hot', t: '집에서 누워 있는데 박 부장이 급한 건 아니라며 파일을 세 개 보냈다. 하나를 고쳐서 보냈더니 네 개가 더 왔다.', place: 'screen', who: 'meOnly', face: 'uneasy', run: 'phone', if: resting },
      { when: 'hot', t: '{짝}이/가 빨래 바구니를 안고 소파에서 잠들었다. 요즘 집안일을 혼자 다 하니 힘들 거다. 깨우지 않고 이불을 덮어 줬다.', place: 'living', who: 'couple', face: 'sleepy', run: 'doze', emote: 'zzz', light: 'night', if: cut },
      { when: 'hot', t: '{짝}이/가 약봉지를 놓으면서 그러게 진작 좀 쉬지 그랬냐고 했다. 맞는 말인데도 아픈 사람한테 할 소린가 싶어 서운했다.', place: 'living', who: 'couple', face: 'quiet', run: 'talk', emote: '욱', if: cut },
      { when: 'hot', t: '아침에 일어나니 {아이}은/는 혼자 시리얼을 먹고 벌써 학교에 갔다. 그릇까지 씻어 놓고 간 걸 보니 대견하면서도 짠했다.', place: 'kitchen', who: 'meOnly', face: 'quiet', run: 'rest', if: (s) => cut(s) && schoolDay(s) },
      { when: 'hot', t: '계단을 한 층 올라가고 숨이 차서 난간을 잡았다. 내려오시던 3층 할머니가 장바구니를 우리 집 앞까지 들어다 주셨다.', place: 'elevator', tag: '계단', who: 'meOnly', face: 'uneasy', run: 'walk', emote: '땀', if: cut },
      { when: 'hot', t: '저녁 여덟 시에 회사에서 {아이}한테 밥 먹었냐고 전화했더니 나는 먹었냐고 되물었다. 나도 아직이라 얼른 들어간다고 했다.', place: 'office', who: 'meOnly', face: 'quiet', run: 'phone', light: 'night', if: (s) => cut(s) && on(s, 'sickBack') },
      { when: 'hot', t: '{아이} 준비물을 {짝}한테 말한다는 걸 깜빡했다. {짝}은/는 왜 말을 안 했냐고 하고, 나는 아픈 사람이 그것까지 챙겨야 하냐고 해서 싸웠다.', place: 'kitchen', who: 'family', face: 'sulky', run: 'talk', if: (s) => cut(s) && schoolDay(s) },
      // 떼기 전, 견딜 만할 때
      { when: 'mid', t: '병원 대기실 번호표가 214번인데 지금 171번이다. 아침부터 굶고 왔더니 배도 고프고 슬슬 짜증이 난다.', place: 'hospital', who: 'meOnly', face: 'home', run: 'rest', if: before },
      { when: 'mid', t: '{짝}이/가 위에 좋다고 양배추즙을 한 상자 사 왔다. 정말 맛이 없는데 아침저녁으로 따라 주니 안 마실 수도 없다.', place: 'kitchen', who: 'couple', face: 'home', run: 'rest', if: told },
      { when: 'mid', t: '{아이}이/가 라면을 끓이면서 나는 매운 거 안 된다고 하나만 끓였다. 냄새가 날까 봐 창문까지 열어 놓고 먹는다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', if: (s) => before(s) && s.seen['w-sick-wait'] != null },
      { when: 'mid', t: '박 부장한테 병원에 다녀오겠다고 했더니 어디가 아프냐고 물었다. 그냥 검사라고 했는데 후배가 알아서 내 일 하나를 가져가 줬다.', place: 'office', who: 'boss', face: 'uneasy', run: 'talk', if: undated },
      { when: 'mid', t: '보험 회사에 전화해서 20분을 기다렸다. 겨우 연결됐더니 담당이 아니라며 다른 데로 돌려서 처음부터 또 말했다.', place: 'living', who: 'meOnly', face: 'sleepy', run: 'phone', if: before },
      { when: 'mid', t: '{아이}이/가 위에는 감자랑 양배추가 좋고 화를 내면 안 된다고 했다. 화낼 일이나 좀 만들지 말지.', place: 'fridge', who: 'me', face: 'home', run: 'write', if: (s) => before(s) && on(s, 'sickTold') },
      { when: 'mid', t: '양치하다가 헛구역질을 했더니 {아이}이/가 토했냐고 물었다. 아니라고 했지만 안 믿는 눈치다. 말을 하기는 해야 하는데 입이 안 떨어진다.', place: 'shutDoor', who: 'meOnly', face: 'uneasy', run: 'talk', if: (s) => before(s) && !on(s, 'sickTold') },
      { when: 'mid', t: '할머니께는 병원 얘기를 안 하기로 했다. 그런데 전화를 받자마자 목소리가 왜 그러냐고 물으셔서 감기라고 했다.', place: 'living', who: 'meOnly', face: 'quiet', run: 'phone', if: before },
      // 떼고 난 뒤, 아물 때
      { when: 'mid', t: '수술비 118만 원이 카드값으로 나갔다. 보험금을 받으려면 서류를 여섯 장이나 내야 한다. 한 장을 빠뜨려서 병원에 또 갔다.', place: 'hospital', who: 'meOnly', face: 'quiet', run: 'write', emote: '돈', fx: '현금-118', if: cut },
      { when: 'mid', t: '보험금 84만 원이 들어왔다. {짝}이/가 이 보험 들 때 내가 반대했던 얘기를 또 꺼냈다. 틀린 말은 아니라서 이번에는 듣고만 있었다.', place: 'chat', who: 'couple', face: 'home', run: 'phone', emote: '돈', fx: '현금+84', if: billed },
      { when: 'mid', t: '{짝}이/가 {아이} 교복 셔츠를 다렸는데 소매에 줄이 두 개 생겼다. {아이}은/는 창피하다고 하루 종일 겉옷을 입고 있었단다.', place: 'living', who: 'partnerOnly', face: 'home', run: 'walk', if: (s) => cut(s) && schoolDay(s) && (month(s) > 9 || month(s) < 5) },
      { when: 'mid', t: '하루에 세 번 약 먹으라는 알람이 울린다. 요즘은 알람이 울리기 전에 {아이}이/가 물컵을 들고 온다.', place: 'kitchen', who: 'me', face: 'home', run: 'walk', if: cut },
      { when: 'mid', t: '의사 선생님이 동네를 한 바퀴만 걸으라고 해서 {짝}이랑/랑 나갔다. 반 바퀴 돌고 힘들어서 벤치에 앉아 있다가 왔다.', place: 'playground', who: 'couple', face: 'quiet', run: 'walk', light: 'dusk', if: cut },
      { when: 'mid', t: '장바구니를 들려는데 {아이}이/가 무거운 거 들지 말라며 먼저 들었다. 파 한 단하고 두부 한 모가 다인데 그런다.', place: 'store', who: 'me', face: 'home', run: 'walk', if: cut },
      { when: 'mid', t: '며칠 만에 회사 메일을 열었더니 340통이 와 있었다. 제목만 보고 다 지웠는데, 하나가 마음에 걸려서 휴지통을 뒤졌다.', place: 'screen', who: 'meOnly', face: 'uneasy', run: 'phone', if: resting },
      { when: 'mid', t: '{짝}이/가 설거지를 하고 고무장갑을 내가 하던 대로 뒤집어서 널어 놓았다. 안 보는 줄 알았는데 다 보고 있었다.', place: 'kitchen', who: 'partnerOnly', face: 'home', run: 'walk', if: cut },
      { when: 'mid', t: '일요일에 {짝}이/가 낮부터 저녁까지 내리 잤다. 그동안 많이 힘들었을 거다. 저녁은 {아이}이/가 내 죽까지 알아서 시켰다.', place: 'living', who: 'partnerOnly', face: 'sleepy', run: 'sleep', emote: 'zzz', if: cut },
      { when: 'mid', t: '떼어 낸 혹에 나쁜 세포가 없다는 결과가 나왔다. {짝}이/가 결과지를 몇 번이나 다시 읽었다. 이제 한시름 놨다.', place: 'hospital', who: 'couple', face: 'quiet', run: 'write', if: (s) => cut(s) && s.turn - s.seen['w-sick-ward'] < 2 },
      { when: 'mid', t: '회사 휴게실에서 10분만 누우려다가 한 시간을 잤다. 일어나 보니 누가 무릎 담요를 덮어 줬다. 고맙기도 하고 민망하기도 했다.', place: 'office', who: 'meOnly', face: 'sleepy', run: 'sleep', if: working },
      { when: 'mid', t: '정육점 사장님이 요즘 낮에 자주 오신다고 하셨다. 아파서 회사를 한 달 쉰다고 했더니 국거리를 한 줌 더 얹어 주셨다.', place: 'store', who: 'meOnly', face: 'home', run: 'talk', if: (s) => cut(s) && on(s, 'sickRest') },
      // 잦아들 때
      { when: 'ease', t: '점심을 오랜만에 안 남기고 다 먹었다. 후배가 오늘은 다 드셨다며 나보다 더 좋아했다.', place: 'cafeteria', tag: '회사 식당', who: 'meOnly', face: 'home', run: 'rest', if: (s) => !cut(s) || working(s) },
      { when: 'ease', t: '{짝}이랑/랑 저녁에 다리 끝까지 걸어갔다 왔다. 지난달만 해도 못 걷던 거리라 힘들어도 기분이 좋았다.', place: 'river', who: 'couple', face: 'home', run: 'walk', light: 'dusk' },
      { when: 'ease', t: '죽 말고 밥을 먹었다. 김치는 맵지 않게 물에 씻어 먹었다. 그것도 맛있어서 한 그릇을 다 비웠다.', place: 'dinner', who: 'me', face: 'home', run: 'rest', if: cut },
      { when: 'ease', t: '살이 빠져서 바지가 자꾸 흘러내린다. {짝}이/가 허리띠에 구멍을 하나 더 뚫어 줬다. 그렇게 빼고 싶던 살인데 이렇게 빠지니 하나도 안 반갑다.', place: 'living', who: 'family', face: 'giggle', run: 'rest', if: cut },
      { when: 'ease', t: '{짝}이/가 커피를 연하게 반 잔만 타 줬다. 맛은 거의 없지만 몇 달 만에 마시니 그것도 좋았다.', place: 'kitchen', who: 'couple', face: 'home', run: 'rest' },
      { when: 'ease', t: '오랜만에 내가 저녁을 차렸더니 {아이}이/가 “이 맛이지” 했다. 두 달 동안 밥을 한 {짝}이/가 서운하다고 한마디 했다.', place: 'dinner', who: 'family', face: 'giggle', run: 'rest', if: cut },
      { when: 'ease', t: '한 정거장 먼저 내려서 집까지 걸었다. 전보다 시간은 더 걸려도 이제 중간에 안 쉬고 온다.', place: 'wayHome', who: 'meOnly', face: 'home', run: 'walk', light: 'dusk' },
      { when: 'ease', t: '다음 진료 날을 달력에 적었더니 {짝}이/가 그날 같이 가겠다고 했다. 혼자 가도 되는데 그래도 좋았다.', place: 'kitchen', who: 'couple', face: 'home', run: 'write' },
      { when: 'ease', t: '{짝}이/가 반찬을 해 놓고 통마다 날짜를 붙여 놨다. 나보다 꼼꼼하다. 덕분에 며칠은 반찬 걱정을 안 한다.', place: 'fridge', who: 'meOnly', face: 'home', run: 'rest', if: cut },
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
    later: { good: ['w-sick-offer', 3], bad: ['w-sick-early', 3] },
    // 내가 멀쩡하다가 갑자기 앓아눕는 얘기, 놀러 가는 얘기, 다른 병 검사 얘기는 이 일과 어긋난다.
    clash: ['h-flu', 'c-trip', 'd-checkup', 'b-recheck-late', 'c-sleep', 'c-kimjang'],
    scar: ['덜 회복된 몸', '쓰러진 뒤로 내 체력이 쉽게 떨어져요. ‘우리 둘을 챙긴다’나 ‘쉬엄쉬엄 간다’를 고르면 빨리 돌아와요.'],
    season: {
      hot: [
        ailing('식구들이 다 내 위에 난 혹 얘기를 피한다. 밥을 먹을 때도 {짝}이/가 내가 얼마나 먹는지만 본다. 다들 걱정하니 나까지 더 불안해진다.', '혹을 뗀 뒤로 기운이 없어서 해가 높이 떴는데도 누워 있다. {아이}이/가 문밖에서 자냐고 묻는데 대답할 힘도 없었다. 애한테 이런 모습을 보이는 게 싫다.'),
        ailing('저녁상에서 나만 죽을 먹는다. 위에 난 혹을 아직 못 뗐다. {짝}도 {아이}도 말은 안 하지만 자꾸 나를 본다. 빨리 떼고 편하게 밥을 먹고 싶다.', '혹을 떼고 온 뒤로 계단 한 층에도 숨이 찬다. {짝}이/가 저녁마다 밥하고 빨래까지 한다. 저녁 여덟 시면 둘 다 지쳐서 눕는다.'),
      ],
      mid: [
        ailing('위에 난 혹 때문에 커피를 끊었다. {짝}이/가 아침마다 보리차를 따라 준다. 커피 생각이 간절하지만 혹을 뗄 때까지는 참기로 했다.', '혹을 뗀 자리가 아물고 있다. 장바구니는 {아이}이/가 들고 저녁은 {짝}이/가 한다. 나만 빈손으로 다니니 편하면서도 어색하다.'),
        ailing('위에 혹이 있다는 말을 들은 뒤로 {짝}이/가 잠을 잘 못 잔다. 내가 뒤척이기만 해도 아프냐고 묻는다. 걱정해 주는 건 고마운데 둘 다 피곤하다.', '혹을 떼고 나서 약을 하루에 세 번씩 먹는다. 내가 잊어버리면 {짝}이/가 챙긴다. 그래도 남은 약봉지가 하루하루 줄어드는 게 보인다.'),
      ],
      ease: [
        ailing('위에 난 혹을 떼는 날까지 술도 야근도 안 하기로 했다. 여섯 시에 집에 와서 셋이 저녁을 먹는다. 아파서 그런 거지만 셋이 이러고 있으니 좋다.', '혹을 떼고 나서 밥 한 공기를 다 먹는 날이 점점 늘고 있다. 계단은 아직 난간을 잡고 오르지만 전처럼 숨이 차지는 않는다. {짝}도 이제 잔소리가 좀 줄었다.'),
        ailing('혹을 떼는 날짜를 잡고 나니 오히려 잠이 잘 온다. {아이}이/가 물을 많이 마셔야 한다며 저녁마다 따라 준다. 마시기는 하는데 화장실을 너무 자주 간다.', '병원 가는 날이 한 달에 한 번으로 줄었다. {아이}은/는 그날이면 학교에서 바로 온다고 한다. 이제 괜찮다고 해도 꼭 결과를 보고 학원에 간다.'),
      ],
    },
    wake: {
      good: [
        { t: '{짝}이/가 아직도 내 밥을 덜 담는다. 다 나았다고 해도 속이 부대낄까 봐 안 된단다. 결국 내가 한 숟갈 더 퍼 먹었다.', place: 'dinner', who: 'couple', face: 'home', run: 'rest' },
        { t: '혹을 뗀 뒤로 {아이}은/는 집에 오면 내가 있는지부터 봤는데, 오늘은 배고프다는 말부터 했다. 라면이라도 끓여 주려고 바로 일어났다.', place: 'kitchen', who: 'me', face: 'home', run: 'walk', if: schoolDay },
        { t: '하루에 세 번 울리던 약 알람을 지웠다. 그런데 이튿날 그 시간이 되니까 나도 모르게 물컵을 들고 있었다.', place: 'living', who: 'couple', face: 'quiet', run: 'phone', light: 'night' },
      ],
      bad: [
        { t: '자다가 눈을 떠 보니 {짝}이/가 숨소리가 안 들려서 그런다며 나를 보고 있었다. 내가 쓰러진 뒤로 밤마다 잠을 설친다.', place: 'living', who: 'couple', face: 'uneasy', run: 'sleep', light: 'night' },
        { t: '{아이} 휴대폰을 보니 내 회사하고 병원 번호가 맨 위에 있다. 내가 또 쓰러질까 봐 저장해 둔 거다. 못 본 척하고 도로 내려놨다.', place: 'chat', who: 'me', face: 'quiet', run: 'phone' },
        { t: '버스에서 속이 쓰려 중간에 내렸다. 정류장에 앉아서 좀 쉬었다가 다시 탔다. 회사에 늦는다고 전화하는데 눈치가 보였다.', place: 'busStop', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '땀' },
        { t: '씻느라 {짝} 전화를 못 받았더니 열한 통이 와 있었다. 다시 걸었더니 놀라서 집으로 뛰어오는 중이라고 했다.', place: 'living', who: 'meOnly', face: 'startled', run: 'phone' },
        { t: '병원에 {아이}이/가 따라왔다. 피 수치가 아직 낮으니 밥을 꼭 챙기라고 하는데 {아이}이/가 나보다 더 열심히 들었다.', place: 'hospital', who: 'me', face: 'quiet', run: 'write' },
      ],
    },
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
          then: '바로 전화가 왔다. {짝}은/는 괜찮을 거라고 몇 번이나 말하고 끊었는데, 저녁에 보니 노트북에 ‘위 용종 2.3cm’를 검색한 창이 잔뜩 떠 있었다. 하필 숙제하려고 노트북을 켠 {아이}도 그걸 봤다. 그래도 {짝}한테 말하고 나니 덜 무서웠다.',
          place: 'screen',
          who: 'family',
        },
        {
          say: '아무한테도 말 안 하고 병원부터 예약한다',
          mark: '나서기',
          fx: '부부-4 짜증+4 체력+3',
          heat: -5,
          then: '제일 빠른 날로 잡아 달라고 했다. 저녁에 {짝}이/가 검진은 어땠냐고 묻길래 살 빼라는 말만 들었다고 했다. 자려고 누웠는데 진짜 그게 다냐고 또 물어서 자는 척했다. 걱정할까 봐 말을 안 했는데 혼자 알고 있으려니 더 무섭다.',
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
          then: '가방에 든 결과지가 자꾸 생각났지만 바쁘다고 미뤘다. 일주일 내내 야근하고 수당 40만 원을 받은 날에야 병원에 전화했다. 결과지를 언제 받으셨냐고 묻길래 창피해서 어제라고 했다.',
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
        '낮에 큰 병원에서 위에 난 혹을 조금 떼어 검사를 맡겼다. ' +
        (on(s, 'sickSaw') ? '' : '{짝}한테도 오늘 아침에야 말했다. ') +
        '나쁜 혹인지 아닌지는 열흘 뒤에 나온다고 한다. 저녁을 먹는데 {아이}이/가 내 그릇을 보더니 물었다. ' +
        (on(s, 'sickSaw') ? '“노트북에 떠 있던 거, {나} 얘기지?”' : '“{나}, 왜 오늘 죽 먹어?”'),
      pick: [
        {
          say: '위에 혹이 있어서 검사했다고 말한다',
          mark: '나서기',
          fx: '신뢰+7 스트레스+8 체력+2',
          heat: -8,
          flag: 'sickTold',
          then: '“암이야?” {아이}이/가 바로 물었다. 아직 모른다는 말밖에 할 수가 없었다. 이튿날부터 {아이}은/는 학교에서 오면 가방도 안 내려놓고 나부터 찾는다. 괜히 말했나 싶다가도, 나중에 알면 더 놀랐을 거라고 생각하기로 했다.',
          face: 'quiet',
        },
        {
          say: '“속이 좀 안 좋아서” 하고 넘어간다',
          mark: '기다리기',
          fx: '스트레스-4 체력+3 신뢰-5 짜증+3',
          heat: 9,
          then: '{아이}은/는 알았다고 하고 밥을 먹었다. 그런데 그 주 내내 약은 먹었냐, 병원은 갔냐, 밥은 먹냐고 자꾸 물었다. 그때마다 괜찮다고 했더니 나중에는 짜증을 내며 방으로 들어갔다.',
          tone: 'awkward',
        },
        {
          say: '{짝}한테 대신 말해 달라고 한다',
          mark: '맡기기',
          fx: '짝신뢰+5 부부+3 신뢰-3 스트레스+5',
          heat: -5,
          flag: 'sickTold',
          then: '{짝}이/가 {아이} 방에 들어갔다가 금방 나왔다. “왜 {나}이/가 직접 말 안 하냐는데.” 그날 밤 {아이} 방은 두 시까지 불이 켜져 있었다. 문 앞까지 갔다가 뭐라고 해야 할지 몰라서 그냥 돌아왔다. 내가 말하는 게 맞았는데 겁이 났다.',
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
      text: '다행히 암은 아니었다. 그래도 2센티가 넘어서 내시경으로 떼고 사나흘 입원하는 게 좋다고 한다. 의사 선생님이 달력을 보더니 다음 주 화요일로 하자고 하셨다. 하필 석 달 동안 준비한 발표를 하는 날이다.',
      pick: [
        {
          say: '발표를 후배한테 넘기고 화요일에 뗀다',
          mark: '맡기기',
          fx: '체력+4 부부+2 짜증+8',
          heat: -7,
          then: '박 부장이 몸이 먼저라면서도 발표 자료는 오늘까지 다듬어 달라고 했다. 밤 열 시에 겨우 보냈다. 맨 앞장에는 내 이름 대신 후배 이름이 들어갔다. 병원 침대에 누워서도 지금쯤 발표가 끝났겠다는 생각만 났다.',
          place: 'office',
          who: 'boss',
          tone: 'tired',
        },
        {
          say: '발표부터 하고 그다음 주에 뗀다',
          mark: '밀기',
          fx: '현금+150 짜증-6 체력-3 부부-4',
          heat: 7,
          then: '발표가 잘돼서 상금으로 150만 원을 받았다. 기분은 좋은데 서 있기도 힘들 만큼 지쳤다. 그러고도 회식까지 갔다가 {짝}한테 혼났다. “그 사람들, 당신 다음 주에 입원하는 거 알아?” 그러고 보니 아무한테도 말을 안 했다.',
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
          fx: '체력-6 신뢰+6 짝체력+4',
          heat: 7,
          then: '김치통은 냉장고 맨 아래 칸, 다른 이불은 안방 옷장 위 칸에 있다고 하나하나 답해 줬다. 답을 하면 또 다른 걸 묻는다. 옆 침대 할머니가 회사에서 자꾸 연락이 오냐고 물으셔서 집이라고 했다.',
        },
        {
          say: '“알아서들 해” 하고 휴대폰을 끈다',
          mark: '쉬게',
          fx: '체력+8 짝체력-6 스트레스+5',
          heat: -11,
          then: '이틀을 내리 잤다. 휴대폰을 켜니 안 읽은 메시지가 마흔 개나 있었다. 처음에는 다 뭐가 어디 있냐는 말인데, 뒤로 갈수록 탄 계란말이 사진이랑 라면 먹는 사진이었다. 맨 끝에는 깨끗이 치운 싱크대 사진도 있었다. 나 없이도 어떻게든 하는구나 싶었다.',
          face: 'home',
        },
        {
          say: '할머니께 며칠만 와 달라고 부탁드린다',
          mark: '묻기',
          fx: '체력+6 부부-6 짜증+4 스트레스-3',
          heat: -7,
          then: '할머니가 그날로 오셔서 집을 싹 치워 놓으셨다. 그러고는 {짝}한테 식구가 이렇게 아픈 걸 왜 이제 말하느냐고 혼을 내셨다. 퇴원해서 오니 둘이 서로 말도 안 하고 있었다. 집은 깨끗하고 몸도 편한데 중간에서 눈치가 보였다.',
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
      text: '위에 난 혹을 떼고 집에서 쉬는데 박 부장이 전화했다. 몸은 좀 어떠냐고 하더니 내 일이 밀려 있으니 다음 주부터 나오라고 한다. 의사 선생님은 아물려면 두 달은 걸린다고 했다. 옆에서 듣던 {짝}이/가 고개를 젓는다.',
      pick: [
        {
          say: '한 달 휴직을 내고 집에서 쉰다',
          mark: '쉬게',
          fx: '현금-260 체력+7 부부+2 짜증+5',
          heat: -11,
          flag: 'sickRest',
          then: '그달은 월급이 안 나온다. 누워 있어도 회사 단톡방이 자꾸 울려서 처음에는 마음이 안 편했다. 그래도 {아이}이/가 학교에서 올 때마다 “오늘도 있네” 하고 좋아한다. 카드값 나가는 날만 빼면 쉬길 잘한 것 같다.',
          place: 'door',
          who: 'me',
          face: 'home',
          tone: 'smile',
        },
        {
          say: '한 달은 오전에만 일하겠다고 한다',
          mark: '규칙',
          fx: '현금-90 체력+6 짜증+4',
          heat: -6,
          flag: 'sickHalf',
          then: '그달 월급은 90만 원이 빠졌다. 한 시에 퇴근하려면 눈치가 보인다. 후배는 좋겠다고 하는데, 나는 속이 안 좋아서 지하철역에 앉아 쉬었다가 집에 온다. 그런데도 두 시부터는 박 부장이 전화를 건다. 이럴 거면 아예 다 쉬는 게 나았겠다.',
          place: 'subway',
          who: 'meOnly',
          face: 'quiet',
          tone: 'tired',
        },
        {
          say: '“네, 월요일부터 나갈게요”',
          mark: '밀기',
          fx: '현금+180 짜증-6 체력-6 부부-3',
          heat: 10,
          flag: 'sickBack',
          then: '밀린 일을 맡아 그달에 수당이 180만 원 나왔다. 박 부장은 회의 때마다 나부터 찾는다. 대신 첫날부터 밤 아홉 시에 퇴근했다. {짝}이/가 싸 준 죽도 못 먹고 도로 가져갔더니 {짝}이/가 화를 냈다. 아직 속이 쓰린데 잘하는 짓인지 모르겠다.',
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
      text: '“깨끗하게 아물었네요. 1년 뒤에 봅시다.” 혹을 뗀 자리를 내시경으로 다시 보고 나오는 길이다. 대기실로 나왔더니 {짝}이/가 번호표를 쥐고 서 있다. {아이}한테서는 벌써 세 번째 문자가 왔다. ‘뭐래?’',
      pick: [
        {
          say: '{아이}한테 바로 전화를 건다',
          mark: '나서기',
          fx: '신뢰+7 스트레스-6 짜증+2',
          then: (s) =>
            '신호가 한 번 가기도 전에 받았다. “깨끗하대.” 전화기 너머에서 아무 소리도 안 났다. “듣고 있어?” “응. 나 지금 ' +
            (schoolDay(s) ? '학교' : '도서관') +
            ' 복도야. 끊어.” 저녁에 보니 {아이} 눈이 부어 있었다. 울었냐고 물으니 졸려서 그렇다고 한다.',
          place: 'hallway',
          who: 'child',
          face: 'quiet',
        },
        {
          say: '{짝}이랑/랑 병원 앞에서 국수부터 먹는다',
          mark: '함께',
          fx: '부부+8 체력+4 스트레스+4 현금-2',
          then: '몇 달 만에 먹는 빨간 국물이라 정말 맛있었다. {짝}이/가 반만 먹으라고 덜어 가는 바람에 실랑이를 했다. 그러느라 {아이}한테 답하는 걸 잊어버렸다. 왜 대답이 없냐고 또 문자가 와서 얼른 밖에 나가 전화를 걸었다.',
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
          fx: '현금-450 체력+5 신뢰+2',
          then: '박 부장은 알았다고만 하고, 내 자리에는 바로 다른 사람이 앉았다고 한다. 몸만 생각하자고 마음먹었는데도 서운했다. 석 달 치 월급도 걱정이다. {아이}은/는 학교에서 오면 내가 집에 있으니까 좋다고 했다.',
          place: 'living',
          who: 'family',
          face: 'quiet',
        },
        {
          say: '야근이 없는 부서로 옮겨 달라고 한다',
          mark: '규칙',
          fx: '체력+3 짜증+7 신뢰+1',
          then: '다음 달부터 3층 자료실에서 일한다. 여섯 시면 다들 퇴근하는 데다. 내가 앉던 자리에는 후배가 앉았다. 두고 온 화분에 물을 주고 있는 걸 보니 좀 허전했다. 그래도 저녁을 집에서 먹으니 몸은 훨씬 낫다.',
          place: 'office',
          who: 'meOnly',
          face: 'quiet',
        },
        {
          say: '일주일만 입원하고 다시 출근한다',
          mark: '밀기',
          fx: '짜증-2 현금+25 체력-6 부부-6',
          then: '병실에서 노트북을 열었더니 {아이}이/가 와서 덮었다. 퇴원하는 날 {짝}이/가 의사 선생님 말을 받아 적어 냉장고에 붙였다. ‘야근 금지. 커피 금지. 무거운 것 들지 말기.’ 지금 내가 지키는 건 무거운 것 안 드는 것 하나다.',
          place: 'fridge',
          who: 'family',
          face: 'sulky',
        },
      ],
    },
    // 석 달 뒤. 다 나은 집에는 박 부장이 큰일을 맡기고, 쓰러졌던 집에서는 {아이}이/가 일찍 들어온다.
    {
      id: 'w-sick-offer',
      chain: true,
      if: (s) => !on(s, 'separate'),
      topic: '직장',
      place: 'office',
      who: 'boss',
      face: 'uneasy',
      tone: 'awkward',
      alarm: 'talk',
      title: '“이제 다 나았다며?”',
      text: '박 부장이 나를 부르더니 큰일을 하나 맡아 보라고 했다. 석 달짜리 일이고 수당 320만 원이 먼저 나온다. 대신 그동안은 밤에 퇴근한다. 위에 난 혹을 떼고 깨끗하다는 말을 들은 지 석 달밖에 안 됐는데, 320만 원이라니 바로 거절이 안 나왔다.',
      pick: [
        {
          say: '내가 맡겠다고 한다',
          mark: '밀기',
          fx: '현금+320 체력-7 부부-3',
          then: '첫 주부터 저녁을 회사에서 먹었다. {짝}은/는 말리지는 않고 아침마다 죽을 보온병에 담아 준다. 회의가 길어진 날은 그것도 못 먹고 도로 가져온다. 돈이 들어온 건 좋은데 속이 벌써 안 좋다. 딱 석 달만 하고 말아야겠다.',
          who: 'meOnly',
          tone: 'tired',
          light: 'night',
        },
        {
          say: '여섯 시에 퇴근하는 조건으로 맡는다',
          mark: '규칙',
          fx: '현금+120 체력-4 짜증+3',
          then: '박 부장이 “그게 되겠나?” 하면서 수당을 120만 원으로 깎았다. 여섯 시에 일어서면 다들 벽시계를 봐서 눈치가 보인다. 남은 일은 집에 가져와서 하는데, 열한 시가 되면 {아이}이/가 그만하라고 노트북을 덮는다.',
          place: 'kitchenNight',
          who: 'me',
          face: 'home',
          light: 'night',
        },
        {
          say: '“이번에는 못 하겠습니다”',
          mark: '쉬게',
          fx: '체력+5 부부+2 짜증+8',
          then: '그 일은 후배한테 갔다. 이튿날부터 박 부장은 나한테 급한 일을 안 맡긴다. 섭섭하면서도 몸은 편하다. 여섯 시에 나오는데 후배만 남아 있길래, 미안한 마음에 두유를 하나 사다 줬다.',
          who: 'meOnly',
          face: 'quiet',
          light: 'dusk',
        },
      ],
    },
    {
      id: 'w-sick-early',
      chain: true,
      topic: '가족',
      place: 'kitchen',
      who: 'me',
      face: 'quiet',
      tone: 'listen',
      alarm: 'talk',
      title: '독서실을 그만두고 일찍 오는 {아이}',
      text: '{아이}이/가 요즘 저녁 여섯 시면 집에 온다. 밤까지 있던 독서실은 그만뒀다고 한다. “왜?” “또 쓰러지면 집에 누가 있어야 되잖아.” {아이}이/가 냉장고에서 반찬을 꺼내며 말했다. 내가 회사에서 쓰러진 지 석 달이 지났다.',
      pick: [
        {
          say: '“내 걱정은 말고 가서 공부해”',
          mark: '밀기',
          fx: '꾸준+5 신뢰-5 스트레스+5',
          then: '{아이}은/는 독서실에 다시 나갔다. 대신 아홉 시마다 뭐 하냐고 문자를 보낸다. 하루는 깜빡 잠이 들어서 답을 못 했더니 10분 만에 뛰어 들어왔다. 이래서야 독서실에 보내 놓은 보람이 없다.',
          place: 'door',
          face: 'startled',
          light: 'night',
        },
        {
          say: '저녁만 같이 먹고 나가라고 한다',
          mark: '함께',
          fx: '신뢰+6 체력+2 꾸준-4',
          then: '여섯 시에 같이 저녁을 먹고 {아이}은/는 일곱 시에 다시 나간다. 나가면서도 약은 먹었냐, 전화 소리는 켜 놨냐고 꼭 묻는다. 한 시간이라도 공부를 덜 하는 게 아깝기는 하지만 같이 밥 먹는 건 좋다.',
          place: 'dinner',
          face: 'home',
        },
        {
          say: '병원에 데려가 의사 말을 직접 듣게 한다',
          mark: '정보',
          fx: '스트레스-6 신뢰+3 체력-4 현금-9',
          then: '“많이 좋아지셨어요. 무리만 안 하시면 돼요.” 의사 선생님한테 직접 듣고 나니 {아이}도 안심하는 눈치였다. 다음 날 독서실에 다시 등록했다. 그래도 여덟 시면 들어온다. 비싼 돈 내고 두 시간 앉아 있다 오는 셈이다.',
          place: 'hospital',
          who: 'doctor',
        },
      ],
    },
  )
  Object.assign(afterBook, {
    'w-sick-offer': [
      { t: '수당을 받고 맡은 석 달짜리 일이 한 달째다. 점심을 먹다가 명치가 뻐근해서 약을 먹었다. 이러다 또 병원에 가는 거 아닌가 싶어 겁이 났다.', w: 4, place: 'office', who: 'meOnly', face: 'uneasy', run: 'rest', emote: '땀' },
      { t: '여섯 시에 퇴근하면 아직도 뒤통수가 따갑다. 그래도 요즘은 후배 하나가 같이 나와서 지하철역까지 같이 간다.', w: 3, place: 'office', who: 'boss', face: 'uneasy', run: 'walk' },
      { t: '박 부장이 점심을 사면서 속은 좀 어떠냐고 물었다. 석 달짜리 일을 거절한 뒤로 처음 건 말이라 완전히 찍힌 건 아닌 것 같아 다행이었다.', w: 3, place: 'cafeteria', who: 'boss', face: 'home', run: 'rest' },
    ],
    'w-sick-early': [
      { t: '{아이}이/가 독서실에서 아홉 시마다 보내던 문자가 며칠에 한 번으로 줄었다. 오늘은 약 먹었냐는 것만 물었다. 서운한 것 같기도 하고 편하기도 하다.', w: 3, place: 'chat', who: 'me', face: 'home', run: 'phone', light: 'night' },
      { t: '저녁을 먹고 나갔던 {아이}이/가 두고 간 게 있다며 여덟 시에 도로 들어왔다. 물만 마시고 나가는 걸 보니 내가 괜찮은지 보러 온 거였다.', w: 3, place: 'door', who: 'me', face: 'quiet', run: 'walk', light: 'night' },
      { t: '여섯 시가 넘으니까 {아이}이/가 전화해서 왜 아직 회사냐고 했다. 옆자리 후배가 듣고는 얼른 들어가라고 등을 떠민다.', w: 3, place: 'office', who: 'meOnly', face: 'home', run: 'phone', light: 'dusk' },
    ],
  })
}
