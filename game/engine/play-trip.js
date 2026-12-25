'use strict'
// 바다까지 가는 길. 여름 가족 여행 이야기(w-trip-) 앞에서 한 번은 초등학교 때, 한 번은 중학교부터 선다.
// 휴게소 네 곳에서 저마다 다른 일이 벌어진다(events): 잠든 아이, 두고 온 물건, 멀미, 졸음과 노래. 챙기면 늦어지고, 그냥 가면 탈이 날 수 있다.
// 사고는 나지 않는다. 탈이 나면 졸음쉼터에 차를 세우고 시간을 더 쓴다. 고른 것은 숙소에 닿은 뒤의 글에 돌아온다(echoes).
//   tripPlay.start(s)          출발할 때의 상태 { step, n 다음 휴게소, t 집에서 나온 뒤 몇 분, did 고른 것들, bad 난 탈들, … }
//   tripPlay.eventAt(s, at)    지금 휴게소에서 벌어진 일 { name, text, scene, picks }
//   tripPlay.choices(s, at)    고를 수 있는 것 [{ key, name, note }]
//   tripPlay.act(s, at, key)   고르고 다음 휴게소까지 간 상태. at 은 바꾸지 않는다
//   tripPlay.turns(s)          길을 잘못 들었을 때 하는 말. blame(s, at, i) 가 고른 뒤의 상태
//   tripPlay.result(s, at)     숙소에 닿은 뒤의 결과
// 따로 사는 집은 내가 운전하고 {아이}이/가 지도를 본다. 이때는 내가 졸음과 싸운다.
const tripPlay = (() => {
  const leave = 11 * 60 + 45,
    limitAt = 18 * 60,
    legs = 5,
    leg = 58,
    apart = (s) => on(s, 'separate'),
    small = (s) => year(s) < 4,
    sore = (s) => !apart(s) && s.부부 < 45,
    north = ['여주', '횡성', '평창', '강릉'],
    south = ['진영', '함안', '진주', '사천'],
    stops = (s) => ([5, 6].includes(s.area) ? south : north)
  const clock = (at) => {
    const m = leave + at.t,
      h = Math.floor(m / 60)
    return (h > 12 ? h - 12 : h) + '시' + (m % 60 ? ' ' + (m % 60) + '분' : '')
  }
  // 내비가 말하는 도착 시각. 남은 길을 평소 걸리는 시간으로만 센다.
  const eta = (at) => clock({ t: Math.round((at.t + (legs - at.n - 1) * leg) / 5) * 5 })
  const span = (n) => {
    const h = Math.floor(n / 60)
    return [h && h + '시간', n % 60 && (n % 60) + '분'].filter(Boolean).join(' ')
  }
  // 두고 온 물건. 초등학교 때는 안고 자던 인형이고, 중학교부터는 제 용돈으로 산 이어폰이다.
  const leftAt = (at) => (at.bad.includes('pee') ? '아까 그 졸음쉼터 의자' : at.did?.[0] === 'let' ? '아침에 들른 주유소 화장실' : '앞 휴게소 의자')
  // 휴게소 네 곳에서 저마다 다른 일이 벌어진다. 보기도 네 곳이 다 다르다.
  //   text 벌어진 일, picks [{ key, name, note, t 걸리는 분, told 고른 뒤의 글, risk [탈이 날 확률, 무슨 탈], trust, couple, body, spent }]
  const events = [
    // 잠든 아이와 화장실
    (s) => ({
      name: '잠든 {아이}',
      scene: { place: 'moments8:2', who: 'child', face: 'sleepy' },
      text: small(s)
        ? '{아이}이/가 입을 벌리고 잔다. 들떠서 아침에 우유를 두 컵이나 마셨는데 화장실을 안 들렀다. 여기를 지나치면 다음 휴게소까지 한 시간이다.'
        : '{아이}은/는 출발하자마자 잠들었다. 옆에 빈 콜라병이 굴러다닌다. 여기를 지나치면 다음 휴게소까지 한 시간이다.',
      picks: [
        { key: 'wake', name: '깨워서 화장실에 보낸다', note: '15분. 자다 깨서 짜증을 낼 수 있어요', t: 15, trust: -1, told: small(s) ? '{아이}은/는 눈을 반쯤 감고 화장실에 갔다 왔다. “왜 깨웠어.” 입이 나왔는데 차에 타자마자 또 잔다.' : '“안 마렵다니까.” {아이}은/는 투덜대면서 내리더니 제일 오래 있다가 나왔다. 차에 타자마자 또 잔다.' },
        { key: 'smell', name: '호두과자를 사 와서 깨운다', note: '20분, 1만 원. 기분 좋게 깨요', t: 20, spent: 1, trust: 2, told: '코앞에 호두과자 봉지를 대니 {아이}이/가 눈도 안 뜨고 손부터 내밀었다. 두 개를 먹고는 화장실도 알아서 다녀왔다.' },
        { key: 'let', name: '자게 두고 지나간다', note: '0분. 깨면 화장실이 급할 수 있어요', t: 0, risk: [0.6, 'pee'], told: '휴게소 간판이 지나갔다. {아이}은/는 잘 잔다. 자는 동안에는 “언제 도착해?” 소리를 안 들어서 좋다.' },
      ],
    }),
    // 두고 온 물건
    (s, at) => ({
      name: '두고 온 ' + (small(s) ? '인형' : '이어폰'),
      scene: { place: 'moments8:2', who: 'child', face: 'uneasy' },
      text: small(s)
        ? '“몽이가 없어!” {아이}이/가 뒷자리를 다 뒤졌다. 여섯 살 때부터 안고 자던 토끼 인형이다. ' + leftAt(at) + '에 두고 온 것 같단다. {아이} 눈이 벌써 빨갛다.'
        : '{아이}이/가 가방을 다 뒤집어엎었다. 세 달 동안 용돈을 모아서 산 이어폰이 없다. ' + leftAt(at) + '에 두고 온 것 같단다. 말은 안 하는데 얼굴이 하얗다.',
      picks: [
        { key: 'back', name: '차를 돌려서 찾으러 간다', note: '35분. 바로 찾을 수 있어요', t: 35, trust: 4, told: small(s) ? '몽이는 의자 밑에 엎드려 있었다. {아이}이/가 뛰어가서 먼지를 털어 주더니 차에 와서 안전띠까지 채워 줬다. 이제야 다 같이 바다에 간다.' : '이어폰은 거기 그대로 있었다. {아이}은/는 두 손으로 들고 뛰어왔다. “{나}, 고마워.” 고맙다는 말을 들은 게 얼마 만인지 모르겠다.' },
        { key: 'call', name: '전화해서 맡아 달라고 한다', note: '10분. 집으로 택배가 와요', t: 10, trust: 1, told: small(s) ? '전화를 받은 분이 인형을 찾았다며 집으로 부쳐 주겠다고 하셨다. {아이}이/가 전화기에 대고 말했다. “걔 깜깜한 거 무서워해요.” 전화기 너머에서 웃음소리가 났다.' : '전화를 받은 분이 찾았다며 집으로 부쳐 주겠다고 하셨다. {아이}은/는 숨을 크게 내쉬더니 그때서야 안전띠를 맸다.' },
        { key: 'new', name: '“도착하면 새로 사 줄게”', note: '0분, 2만 원. {아이}이/가 서운해해요', t: 0, spent: 2, trust: -2, told: small(s) ? '“새 건 몽이가 아니잖아.” {아이}이/가 창밖만 봤다. 10분쯤 지나니 “거기 문어 인형도 있어?” 하고 묻는다.' : '“됐어. 내 잘못인데 뭐.” {아이}은/는 모자를 푹 눌러썼다. 10분쯤 지나니 바닷가에 이어폰 파는 데가 있냐고 묻는다.' },
      ],
    }),
    // 뒷자리 멀미
    (s) => ({
      name: '멀미하는 {아이}',
      scene: { place: 'moments8:2', who: 'child', face: 'uneasy' },
      text: small(s)
        ? '길이 꼬불꼬불해지자 떠들던 {아이}이/가 조용하다. 돌아보니 얼굴이 하얗다. “{나}, 나 속이 이상해.” 마침 휴게소가 보인다.'
        : '휴대폰을 보던 {아이}이/가 갑자기 고개를 들었다. “나 토할 것 같아.” 봉지를 찾는데 먹다 만 과자 봉지밖에 없다. 마침 휴게소가 보인다.',
      picks: [
        { key: 'walk', name: '차에서 내려 같이 걷는다', note: '20분. 멀미가 다 가라앉아요', t: 20, trust: 2, told: '휴게소 뒤 나무 그늘을 세 바퀴 돌았다. {아이}이/가 트림을 크게 하더니 “이제 살았다” 했다. 나도 허리가 펴졌다.' },
        apart(s)
          ? { key: 'press', name: '찬물을 사 주고 의자를 눕혀 준다', note: '10분, 내 체력 -2', t: 10, trust: 1, body: 2, told: '찬 물병을 이마에 대 주고 의자를 눕혔다. 나는 과속 방지 턱마다 숨을 참고 넘었다. {아이} 얼굴색이 조금씩 돌아왔다.' }
          : { key: 'press', name: '옆에 앉아서 손을 눌러 준다', note: '10분, 내 체력 -2', t: 10, trust: 1, body: 2, told: '{아이}을/를 뒷자리 가운데에 앉혀 앞을 보게 하고, 옆에서 손바닥을 꾹꾹 눌러 줬다. 백 번쯤 누르니 {아이} 얼굴색이 돌아왔다. 이제 내 손이 저리다.' },
        { key: 'air', name: '창문을 열고 그냥 간다', note: '0분. 가다가 토할 수 있어요', t: 0, risk: [0.5, 'sick'], told: '창문을 다 열었다. {아이}은/는 강아지처럼 창밖으로 코를 내밀고 있다. 머리카락이 다 뒤집어졌다.' },
      ],
    }),
    // 졸음과 노래
    (s) => ({
      name: '마지막 한 시간',
      scene: { place: 'moments8:1', who: 'none', tag: '고속도로' },
      text:
        (apart(s) ? '하품이 세 번이나 났다. 이제 한 시간만 더 가면 된다. 잠을 깨려고 노래를 크게 틀기로 했다. ' : sore(s) ? '{짝}이/가 하품을 세 번이나 했다. 한 시간만 더 가면 되는데 둘 다 말이 없다. {짝}이/가 노래라도 틀어 보라고 했다. ' : '{짝}이/가 하품을 세 번이나 했다. 이제 한 시간만 더 가면 된다. “잠 좀 깨게 노래 좀 크게 틀어 봐.” ') +
        (small(s) ? '{아이}이/가 “내가 고를래!” 하고 손을 번쩍 들었다.' : '{아이}이/가 말없이 제 휴대폰을 내밀었다. 자기 노래를 틀라는 거다.'),
      picks: [
        { key: 'mine', name: '내가 학교 다닐 때 듣던 노래를 튼다', note: '0분. 졸음이 덜 깰 수도 있어요', t: 0, couple: 3, risk: [0.3, 'nod'], told: apart(s) ? '첫 소절부터 가사가 다 생각났다. {아이}이/가 “언제 적 노래야” 하더니 두 번째 후렴부터는 발로 박자를 맞췄다.' : '첫 소절이 나오자마자 {짝}이/가 따라 불렀다. 연애할 때 듣던 노래다. {아이}이/가 “언제 적 노래야” 하더니 두 번째 후렴부터는 발로 박자를 맞췄다.' },
        { key: 'theirs', name: '{아이}이/가 고른 노래를 튼다', note: '0분. 졸음이 덜 깰 수도 있어요', t: 0, trust: 3, risk: [0.3, 'nod'], told: '가사를 하나도 못 알아듣겠다. ' + (apart(s) ? '내가' : '{짝}이/가') + ' 아무 말이나 지어서 따라 부르니 {아이}이/가 배를 잡고 웃었다.' },
        { key: 'nap', name: apart(s) ? '여기서 25분 자고 간다' : '{짝}을/를 25분 재우고 간다', note: '25분. 졸음이 다 깨요', t: 25, couple: 2, told: apart(s) ? '의자를 젖히고 25분을 잤다. 눈을 뜨니 {아이}이/가 부채질을 해 주고 있었다. “{나}, 코 골더라.”' : '{짝}은/는 의자를 젖히자마자 코를 골았다. {아이}이랑/랑 나는 그늘에 앉아서 코를 몇 번 고는지 셌다. 마흔두 번이었다.' },
      ],
    }),
  ]
  const eventAt = (s, at) => events[Math.min(at.n, events.length - 1)](s, at)
  // 다음 휴게소까지 간다. 길이 막히는 만큼 늦어지고, 앞에서 미룬 일이 탈이 나면 졸음쉼터에 선다.
  function drive(s, at, trouble = null) {
    at.n++
    at.t += 48 + Math.round(roll(s, 'trip/road' + at.n) * 20)
    at.halt = trouble
    if (trouble) {
      at.t += trouble === 'nod' ? 45 : 25
      at.bad.push(trouble)
    }
    return at
  }
  const start = (s) => {
    const at = drive(s, { step: 'stop', n: -1, t: 0, bad: [], did: [], spent: 0, trust: 0, couple: 0, body: 0 })
    at.told = ''
    return at
  }
  const choices = (s, at) => eventAt(s, at).picks
  function act(s, old, key) {
    const at = { ...old, bad: [...old.bad], did: [...(old.did || [])] },
      p = choices(s, at).find((v) => v.key === key) || choices(s, at)[0]
    at.did[at.n] = p.key
    at.t += p.t
    for (const k of ['trust', 'couple', 'body', 'spent']) at[k] = (at[k] || 0) + (p[k] || 0)
    at.told = p.told
    const trouble = p.risk && roll(s, 'trip/risk' + at.n) < p.risk[0] ? p.risk[1] : null
    // 셋째와 넷째 휴게소 사이에서 길을 한 번 잘못 든다. 멀미가 도지는 것은 그다음이다.
    if (at.n === 2) return { ...at, step: 'lost', next: trouble }
    return go(s, at, trouble)
  }
  function go(s, at, trouble = null) {
    drive(s, at, trouble)
    at.step = at.halt ? 'halt' : at.n >= legs - 1 ? 'end' : 'stop'
    return at
  }
  const after = (at) => ({ ...at, halt: null, step: at.n >= legs - 1 ? 'end' : 'stop' })
  const turns = (s) =>
    apart(s)
      ? [
          { say: '“내가 표지판을 못 봤어.”', note: '12분. {아이}이/가 덜 미안해한다', trust: 2, t: 12, told: '{아이}이/가 “아니야, 내가 늦게 말했어” 했다. 둘이 서로 자기 탓이라고 우기다가 큰길로 나왔다.' },
          { say: '“지도 보고 있었던 거 맞아?”', note: '8분. {아이}이/가 서운해한다', trust: -3, t: 8, told: '{아이}이/가 입을 꾹 닫고 휴대폰을 눈앞까지 들었다. 큰길은 금방 찾았다.' },
          { say: '“이왕 온 거 옥수수나 사 먹자.”', note: '25분. {아이} 기분이 풀린다', trust: 1, t: 25, told: '길가에서 찐 옥수수를 샀다. {아이}이/가 “길 잘못 들길 잘했다” 했다.' },
        ]
      : [
          { say: '“내가 지도를 잘못 봤어.”', note: '12분. {짝} 마음이 풀린다', couple: 2, t: 12, told: '{짝}이/가 “나도 못 봤어” 했다. {아이}이/가 뒤에서 “둘 다 못 봤네” 했다. 12분 만에 큰길로 나왔다.' },
          { say: '“오른쪽으로 빠지라고 했잖아.”', note: '8분. {짝}이/가 기분 상한다', couple: -3, t: 8, told: '“언제? 언제 말했는데?” 5분 동안 아무도 말을 안 했다. 큰길은 금방 나왔는데 차 안은 조용하다.' },
          { say: '“이왕 온 거 옥수수나 사 먹자.”', note: '25분. 다들 기분이 풀린다', couple: 1, trust: 1, t: 25, told: '길가에서 찐 옥수수를 샀다. {아이}이/가 “길 잘못 들길 잘했다” 했다. {짝}은/는 두 개를 먹었다.' },
        ]
  function blame(s, old, i) {
    const v = turns(s)[i],
      at = { ...old, bad: [...old.bad] }
    at.t += v.t
    at.couple += v.couple || 0
    at.trust = (at.trust || 0) + (v.trust || 0)
    at.told = v.told
    return go(s, at, at.next || null)
  }
  const lost = (s) =>
    apart(s)
      ? '“오른쪽! 아니, 다음 오른쪽!” {아이}이/가 지도를 보다가 소리쳤는데 벌써 빠져나왔다. 사방이 옥수수밭이다.'
      : '내비는 오른쪽이라는데 오른쪽 길이 둘이다. 내가 앞의 것이라고 했다. 5분을 가니 사방이 옥수수밭이다.' + (sore(s) ? ' {짝}이/가 한숨을 크게 쉬었다.' : ' {짝}이/가 나를 쳐다본다.')
  const halt = (s, at) =>
    at.halt === 'sick'
      ? { title: '“봉지, 봉지!”', face: 'uneasy', text: '졸음쉼터를 코앞에 두고 {아이}이/가 과자 봉지에 토했다. ' + (apart(s) ? '차를 세우고 등을 두드려 주고 물을 먹였다. ' : '{짝}이/가 등을 두드려 주고 나는 물을 먹였다. ') + '다 토하고 나더니 {아이}이/가 “이제 배고파” 했다. 25분이 지났다.' }
    : at.halt === 'pee'
      ? small(s)
        ? { title: '“더는 못 참아!”', face: 'uneasy', text: '졸음쉼터에 차를 세우자마자 {아이}이/가 뛰었다. 신발 한 짝이 벗겨졌는데 그대로 갔다. 화장실 줄에 선 아주머니들이 다 비켜 줬다. {아이}은/는 나오면서 “나 엄청 빨랐지?” 했다. 25분이 지났다.' }
        : { title: '“세워 줘. 지금.”', face: 'uneasy', text: '두 시간 만에 {아이}이/가 처음 한 말이다. 졸음쉼터 화장실에는 줄이 길었다. 25분 만에 돌아온 {아이}은/는 “이 얘기 아무한테도 하지 마” 하고 이어폰을 꼈다.' }
      : apart(s)
        ? { title: '졸음쉼터에서 45분', face: 'sleepy', text: '{아이}이/가 “신호등이 초록불이야, {나}” 했다. 고속도로에는 신호등이 없다. 내가 졸까 봐 시험한 거란다. 졸음쉼터에 차를 세우고 45분을 잤다.' }
        : { title: '졸음쉼터에서 45분', face: 'sleepy', text: '{짝}이/가 “저 신호만 지나면” 했다. 고속도로에는 신호등이 없다. 얼른 졸음쉼터에 차를 세웠다. {짝}은/는 의자를 젖히기도 전에 코를 골았다. 45분을 재웠다.' }
  // 길에서 고른 것이 숙소에 닿은 뒤에 돌아온다. 두고 온 물건과 마지막 노래 한 줄씩이다.
  const echoes = (s, at) => {
    const [, thing, , song] = at.did || []
    return [
      {
        back: small(s) ? '{아이}은/는 찾아온 몽이를 창가에 앉혀서 바다부터 보여 줬다.' : '{아이}은/는 찾아온 이어폰 한쪽을 나한테 내밀었다. 파도 소리랑 같이 들으면 좋단다.',
        call: small(s) ? '{아이}은/는 몽이한테 보여 준다며 바다 사진을 열 장 찍었다. 집에 가면 택배가 와 있을 거다.' : '{아이}은/는 이어폰이 없어서 저녁 내내 우리랑 떠들었다. 택배가 천천히 와도 되겠다.',
        new: small(s) ? '숙소 앞 가게에서 문어 인형을 사 줬다. {아이}은/는 몽이 동생이라고 이름을 ‘몽구’로 지었다. 몽이 자리는 비워 둔단다.' : '숙소 앞 편의점에서 이어폰을 사 줬다. {아이}은/는 소리가 별로라면서도 잘 때까지 끼고 있었다.',
      }[thing],
      {
        mine: '짐을 나르는데 {아이}이/가 아까 그 옛날 노래를 흥얼거린다. 왜 부르냐고 했더니 안 불렀다고 우긴다.',
        theirs: (apart(s) ? '내가' : '{짝}이/가') + ' {아이} 노래를 틀리게 부르면서 짐을 날랐다. {아이}이/가 쫓아다니면서 가사를 고쳐 줬다.',
        nap: apart(s) ? '{아이}이/가 내 코 고는 소리를 똑같이 따라 했다. 숙소 주인까지 웃었다.' : '{아이}이/가 {짝} 코 고는 소리를 똑같이 따라 했다. 숙소 주인까지 웃었다.',
      }[song],
    ].filter(Boolean)
  }
  function result(s, at) {
    const late = leave + at.t - limitAt,
      hard = at.bad.length > 0,
      how = late > 0 ? 'late' : hard ? 'hard' : 'fine',
      two = apart(s),
      last = eventPlays.last(s, 'trip')
    const fx = { 신뢰: limit(at.trust || 0, -5, 6), 부부: at.couple || 0 }
    const put = (k, n) => (fx[k] = (fx[k] || 0) + n)
    if (how === 'late') put('신뢰', 1), put('체력', -3), two || put('부부', -2)
    else put('신뢰', hard ? 2 : 4), put('스트레스', hard ? -2 : -5), two || put('부부', hard ? 1 : 4)
    if (at.spent) put('현금', -at.spent)
    if (at.body) put('체력', -at.body)
    if (two) delete fx.부부
    const back = ' ' + echoes(s, at).join(' '),
      sick = { pee: '졸음쉼터 화장실까지 뛴 얘기', nod: '졸음쉼터에서 코 곤 얘기', sick: '과자 봉지에 토한 얘기' }[at.bad[0]]
    const pages = {
      fine: {
        title: clock(at) + ', 숙소에 도착했다',
        body:
          span(Math.max(1, -late)) + ' 일찍 왔다. ' +
          (two
            ? '{아이}이/가 “우리 둘이서도 되네” 하고 먼저 차에서 내렸다.'
            : small(s)
              ? '주인이 열쇠를 주면서 “안 막혔어요?” 하고 물었다. {아이}이/가 “우리 {다른부모}이/가 운전을 잘해요” 하고 대답했다.'
              : '주인이 “이 시간에 온 집은 처음이에요” 했다. {아이}이/가 짐을 두 개나 들고 앞장섰다.') + back,
      },
      hard: {
        title: clock(at) + ', 겨우 맞춰 왔다',
        body: '여섯 시는 안 넘겼다. ' + (small(s) ? '{아이}은/는 차에서 내리자마자 숙소 주인한테 ' + sick + '부터 했다. 주인이 음료수를 줬다.' : '숙소 주인이 오느라 힘들었겠다고 하자 ' + (at.bad[0] !== 'nod' ? '{아이}이/가 내 옆구리를 쿡 찔렀다. 그 얘기는 하지 말란다.' : two ? '{아이}이/가 “{나} 코 고는 거 녹음했어요” 했다.' : '{짝}이/가 “아뇨, 하나도요” 했다. 볼에 의자 자국이 있었다.')) + back,
      },
      late: {
        title: '약속한 여섯 시보다 ' + span(Math.max(1, late)) + ' 늦었다',
        body:
          '숙소 주인은 벌써 들어갔다. ‘열쇠는 화분 밑에 있어요’ 하는 문자가 와 있었다. 화분이 일곱 개였다. ' +
          (small(s) ? '{아이}이/가 여섯 번째에서 열쇠를 찾고 만세를 불렀다.' : '휴대폰 불을 켜고 하나씩 들췄다. 일곱 번째에서 {아이}이/가 찾았다.') +
          (two ? ' 저녁은 편의점 김밥이었다.' : sore(s) ? ' {짝}은/는 “그러게 일찍 나가자고 했잖아” 하고 저녁 내내 말이 없었다.' : ' 저녁은 차에서 편의점 김밥을 먹었다. {짝}이/가 다음에는 열 시에 나오자고 했다.') + back,
      },
    }
    const page = pages[how]
    return {
      ...page,
      fx: Object.entries(fx)
        .filter(([, n]) => n)
        .map(([k, n]) => k + (n > 0 ? '+' : '') + n)
        .join(' '),
      scene: { place: 'house:9', tag: '숙소', who: two ? 'me' : 'family', face: how === 'late' ? 'uneasy' : hard ? 'home' : 'cheer', ...(how === 'late' && { light: 'night' }) },
      keep: { how, late: Math.max(0, late), did: at.did || [], times: (last?.times || 0) + 1 },
      album:
        how === 'late'
          ? '바다까지 ' + span(at.t) + ' 걸렸다. 화분 일곱 개를 들춰서 열쇠를 찾았다.'
          : at.did?.[1] === 'back'
            ? '바다까지 ' + span(at.t) + '. 두고 온 ' + (small(s) ? '토끼 인형을' : '이어폰을') + ' 찾으러 차를 돌렸다.'
            : '바다까지 ' + span(at.t) + '. 여섯 시 전에 숙소에 도착했다.',
    }
  }
  // 저절로 하는 집은 시간이 남으면 챙기고 빠듯하면 짧은 쪽을 고른다.
  const guess = (s, at) => (at.n === 0 ? 'wake' : at.n === 1 ? (at.t < 150 && s.신뢰 < 70 ? 'back' : 'call') : at.n === 2 ? 'press' : at.t < 270 ? 'nap' : 'theirs')
  function auto(s) {
    let at = start(s)
    for (let i = 0; i < 12 && at.step !== 'end'; i++) at = at.step === 'stop' ? act(s, at, guess(s, at)) : at.step === 'lost' ? blame(s, at, 0) : after(at)
    return result(s, at)
  }
  function opening(s) {
    const last = eventPlays.last(s, 'trip')
    if (last?.how === 'late') return '지난번 바다 갈 때는 ' + span(last.late) + ' 늦어서 화분 밑에서 열쇠를 찾았다. {아이}은/는 화분 얘기만 나오면 웃는다. 이번에는 더 일찍 나왔는데 벌써 길이 막힌다.'
    if (last?.did?.[1]) return '지난번 바다 가는 길에는 {아이}이/가 인형을 두고 와서 난리가 났다. 이번에는 {아이}이/가 차에 타기 전에 가방을 두 번이나 확인했다. 휴가철이라 큰길부터 막힌다.'
    if (last) return '지난번에 바다 가던 날에는 여섯 시 전에 도착했다. ' + (last.food ? '{아이}이/가 “이번에도 ' + last.food + ' 먹어?” 하고 물었다.' : '오늘도 그럴 줄 알았는데 벌써 길이 막힌다.')
    if (apart(s)) return '{아이}이/가 조수석에 앉아 지도를 켰다. “내가 길 알려 줄게.” 둘이 이렇게 멀리 가는 건 처음이다.'
    return small(s) ? '트렁크에 튜브랑 아이스박스를 넣었다. {아이}은/는 어젯밤부터 수영복을 입고 있다. 휴가철이라 큰길부터 막힌다.' : '{아이}은/는 뒷자리에 타자마자 이어폰을 꼈다. “도착하면 깨워 줘.” 휴가철이라 큰길부터 막힌다.'
  }
  const rule = (s) => '휴게소 네 곳에서 일이 하나씩 생겨요. 시간을 들여 챙길지, 그냥 갈지 골라요.'
  const stake = (s) => '저녁 여섯 시까지 숙소에 가야 해요. 그냥 가면 빠르지만 길에서 탈이 날 수 있어요.'
  const front = (s, id) => {
    if (!id.startsWith('w-trip-')) return false
    const last = eventPlays.last(s, 'trip')
    return !last || ((last.times || 1) < 2 && year({ turn: last.turn }) < 4 && year(s) >= 4)
  }
  return { start, choices, act, after, turns, blame, lost, halt, result, auto, opening, rule, stake, front, eventAt, stops, clock, eta, apart, guess, legs }
})()
eventPlays.add('trip', { name: '바다까지 가는 길', front: tripPlay.front, auto: tripPlay.auto, stop: true })
