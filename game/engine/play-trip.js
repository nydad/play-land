'use strict'
// 바다까지 가는 길. 여름 가족 여행 이야기(w-trip-) 앞에서 한 번은 초등학교 때, 한 번은 중학교부터 선다.
// 휴게소 네 곳에 들를지 말지 정한다. 들르면 늦어지고, 안 들르면 {아이}은/는 화장실이 급해지고 {짝}은/는 졸려진다.
// 사고는 나지 않는다. 너무 급하거나 졸리면 졸음쉼터에 차를 세우고 시간을 더 쓴다.
//   tripPlay.start(s)          출발할 때의 상태 { step, n 다음 휴게소, t 집에서 나온 뒤 몇 분, pee, nod, … }
//   tripPlay.choices(s, at)    지금 휴게소에서 고를 수 있는 것 [{ key, name, note }]
//   tripPlay.act(s, at, key)   고르고 다음 휴게소까지 간 상태. at 은 바꾸지 않는다
//   tripPlay.turns(s)          길을 잘못 들었을 때 하는 말. blame(s, at, i) 가 고른 뒤의 상태
//   tripPlay.result(s, at)     숙소에 닿은 뒤의 결과
// 따로 사는 집은 내가 운전하고 {아이}이/가 지도를 본다. 이때 nod 는 내 졸음이다.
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
  const level = (v) => (v < 28 ? 0 : v < 52 ? 1 : v < 76 ? 2 : 3)
  const childLines = {
    small: [
      ['창문에 이마를 대고 소를 센다. “열두 마리!”', '“노래 틀어 줘!” 발을 까딱거린다.'],
      ['음료수를 쪽쪽 빨아 마신다. “물도 마셔도 돼?”', '과자를 먹다가 “바다 아직이야?” 한다.'],
      ['다리를 꼬고 앉아 말이 줄었다.', '노래를 따라 부르다 말고 자꾸 고쳐 앉는다.'],
      ['“다음 휴게소까지 몇 분이야?”를 세 번 물었다.', '“나 괜찮아” 하는데 두 다리를 꼭 붙이고 있다.'],
    ],
    big: [
      ['이어폰을 끼고 창밖을 본다.', '창문에 머리를 기대고 휴대폰을 본다.'],
      ['콜라를 반쯤 마시고 하품을 한다.', '“얼마나 남았어?” 하고 도로 눈을 감는다.'],
      ['이어폰을 빼고 자꾸 고쳐 앉는다.', '휴대폰을 내려놓고 창밖만 본다. 말이 없다.'],
      ['“휴게소 언제 나와?” 목소리가 급하다.', '“괜찮다니까” 하면서 안전띠를 꼭 쥐고 있다.'],
    ],
  }
  const driverLines = {
    fine: [
      ['콧노래를 부르며 운전한다.', '옛날에 둘이 갔던 바다 얘기를 한다.'],
      ['말이 조금 줄었다. 어깨를 한 번 돌린다.', '껌을 하나 달라고 한다.'],
      ['창문을 내리고 바람을 쐰다. “안 졸려.”', '하품을 참느라 눈에 눈물이 고였다.'],
      ['껌 세 개를 한꺼번에 씹는다. 눈이 자꾸 감긴다.', '제 뺨을 두 번 때렸다. “아, 왜 이러지.”'],
    ],
    sore: [
      ['앞만 보고 운전한다. 내 쪽은 안 본다.', '라디오 소리를 키운다.'],
      ['“말 좀 시켜 줘. 옆에서 뭐 해.”', '“지도는 보고 있는 거야?” 한다.'],
      ['“안 졸려. 그만 물어봐.” 하고 창문을 내린다.', '하품을 하고는 못 본 척하란 얼굴을 한다.'],
      ['껌 세 개를 한꺼번에 씹는다. 눈이 자꾸 감긴다.', '제 뺨을 두 번 때렸다. 말도 안 한다.'],
    ],
    mine: [
      ['아직 눈이 말똥말똥하다.', '노래를 따라 부를 만큼 기운이 있다.'],
      ['어깨가 뻐근하다. 커피가 다 식었다.', '같은 노래가 두 번 나왔는데 이제 알았다.'],
      ['하품이 자꾸 난다. 창문을 내렸다.', '눈이 뻑뻑하다. {아이}한테 말을 시켜 달라고 했다.'],
      ['눈이 자꾸 감긴다. 껌을 세 개째 씹는다.', '방금 지나온 길이 잘 생각나지 않는다.'],
    ],
  }
  const say = (s, at) => ({
    child: pickOne(s, 'trip/child/' + at.n, childLines[small(s) ? 'small' : 'big'][level(at.pee)]),
    driver: pickOne(s, 'trip/driver/' + at.n, driverLines[apart(s) ? 'mine' : sore(s) ? 'sore' : 'fine'][level(at.nod)]),
  })
  // 다음 휴게소까지 간다. 길이 막히는 만큼 늦어지고, 두 사람이 못 버티면 졸음쉼터에 선다.
  function drive(s, at) {
    const r = (key) => roll(s, 'trip/' + key + at.n)
    at.n++
    at.t += 48 + Math.round(r('road') * 20)
    at.pee += 20 + Math.round(r('pee') * 40)
    at.nod += 16 + Math.round(r('nod') * 32) + (sore(s) ? 5 : 0)
    at.halt = null
    if (at.nod >= 100) {
      at.halt = 'nod'
      at.t += 45
      at.nod = 5
      at.pee = 0
    } else if (at.pee >= 100) {
      at.halt = 'pee'
      at.t += 25
      at.pee = 0
      at.nod = Math.max(0, at.nod - 15)
    }
    if (at.halt) at.bad.push(at.halt)
    return at
  }
  const start = (s) => {
    const at = drive(s, { step: 'stop', n: -1, t: 0, pee: 0, nod: 0, bad: [], snack: 0, spent: 0, couple: 0, pass: 0 })
    at.told = '한 시간쯤 왔다. 첫 휴게소가 보인다.'
    return at
  }
  const choices = (s, at) => [
    { key: 'pass', name: '그냥 지나간다', note: '0분' },
    { key: 'toilet', name: '화장실만 들른다', note: '10분' },
    { key: 'snack', name: '간식을 먹는다', note: '25분, 1만 원' },
    { key: 'nap', name: apart(s) ? '내가 눈을 붙인다' : '{짝}을/를 재운다', note: '40분' },
    ...(!apart(s) && !at.swap && s.체력 > 60 ? [{ key: 'swap', name: '내가 운전한다', note: '10분, 내 체력 -4' }] : []),
  ]
  const snacks = ['소떡소떡', '호두과자', '알감자', '핫도그']
  const eaten = (what) => what + (hasTail(what) ? '을' : '를')
  const food = (s, at) => snacks[(Math.floor(roll(s, 'trip/food') * 4) + at.snack) % 4]
  function act(s, old, key) {
    const at = { ...old, bad: [...old.bad] }
    if (key === 'pass') {
      at.pass++
      at.told = pickOne(s, 'trip/pass/' + at.n, ['휴게소 간판이 휙 지나갔다.', '{아이}이/가 지나가는 휴게소를 끝까지 돌아봤다.', '그냥 지나쳤다. 앞차가 잘 빠진다.'])
    }
    if (key === 'toilet') {
      at.t += 10
      at.pee = 0
      at.nod = Math.max(0, at.nod - 15)
      at.told = small(s) ? '{아이}이/가 손을 덜 닦고 뛰어왔다. 딱 10분 걸렸다.' : '화장실만 다녀왔다. {아이}이/가 제일 먼저 차에 와 있었다.'
    }
    if (key === 'snack') {
      const what = food(s, at)
      at.t += 25
      at.pee = 0
      at.nod = Math.max(0, at.nod - 38)
      at.food ||= what
      at.snack++
      at.told = small(s) ? what + ' 두 개를 샀는데 {아이}이/가 하나 반을 먹었다.' : '{아이}이/가 ' + eaten(what) + ' 두 개째 먹었다. “바다 안 가고 여기 있어도 되겠다.”'
    }
    if (key === 'nap') {
      at.t += 40
      at.pee = 0
      at.nod = 0
      at.told = at.slept ? (apart(s) ? '또 40분을 잤다. {아이}이/가 “{나} 어제 잠 안 잤어?” 했다.' : '{짝}이/가 또 40분을 잤다. {아이}이/가 “또?” 했다.') : apart(s) ? '의자를 젖히고 40분을 잤다. 눈을 뜨니 {아이}이/가 부채질을 해 주고 있었다.' : '{짝}이/가 의자를 젖히자마자 코를 골았다. {아이}이랑/랑 나는 그늘에서 40분을 앉아 있었다.'
      at.slept = true
    }
    if (key === 'swap') {
      at.t += 10
      at.pee = 0
      at.nod = 0
      at.swap = true
      at.told = '내가 한 시간을 운전했다. {짝}은/는 옆에서 입을 벌리고 잤다.'
    }
    // 셋째와 넷째 휴게소 사이에서 길을 한 번 잘못 든다.
    if (at.n === 2) return { ...at, step: 'lost' }
    return go(s, at)
  }
  function go(s, at) {
    drive(s, at)
    at.step = at.halt ? 'halt' : at.n >= legs - 1 ? 'end' : 'stop'
    return at
  }
  const after = (at) => ({ ...at, halt: null, step: at.n >= legs - 1 ? 'end' : 'stop' })
  const turns = (s) =>
    apart(s)
      ? [
          { say: '“내가 표지판을 못 봤어.”', note: '{아이}이/가 덜 미안해한다', trust: 2, t: 12, told: '{아이}이/가 “아니야, 내가 늦게 말했어” 했다. 둘이 서로 자기 탓이라고 우기다가 큰길로 나왔다.' },
          { say: '“지도 보고 있었던 거 맞아?”', note: '{아이}이/가 더 열심히 본다', trust: -3, t: 8, told: '{아이}이/가 입을 꾹 닫고 휴대폰을 눈앞까지 들었다. 큰길은 금방 찾았다.' },
          { say: '“이왕 온 거 옥수수나 사 먹자.”', note: '15분 늦는다. 잠이 깬다', nod: 30, t: 25, told: '길가에서 찐 옥수수를 샀다. {아이}이/가 “길 잘못 들길 잘했다” 했다.' },
        ]
      : [
          { say: '“내가 지도를 잘못 봤어.”', note: '{짝} 마음이 풀린다', couple: 2, t: 12, told: '{짝}이/가 “나도 못 봤어” 했다. {아이}이/가 뒤에서 “둘 다 못 봤네” 했다. 12분 만에 큰길로 나왔다.' },
          { say: '“오른쪽으로 빠지라고 했잖아.”', note: '{짝}이/가 정신이 번쩍 든다', couple: -3, nod: 25, t: 8, told: '“언제? 언제 말했는데?” 5분 동안 아무도 말을 안 했다. 그래도 {짝}은/는 잠이 싹 달아난 얼굴이다.' },
          { say: '“이왕 온 거 옥수수나 사 먹자.”', note: '15분 늦는다. 잠이 깬다', couple: 1, nod: 30, t: 25, told: '길가에서 찐 옥수수를 샀다. {아이}이/가 “길 잘못 들길 잘했다” 했다. {짝}은/는 두 개를 먹었다.' },
        ]
  function blame(s, old, i) {
    const v = turns(s)[i],
      at = { ...old, bad: [...old.bad] }
    at.t += v.t
    at.couple += v.couple || 0
    at.trust = (at.trust || 0) + (v.trust || 0)
    at.nod = Math.max(0, at.nod - (v.nod || 0))
    at.told = v.told
    return go(s, at)
  }
  const lost = (s) =>
    apart(s)
      ? '“오른쪽! 아니, 다음 오른쪽!” {아이}이/가 지도를 보다가 소리쳤는데 벌써 빠져나왔다. 사방이 옥수수밭이다.'
      : '내비는 오른쪽이라는데 오른쪽 길이 둘이다. 내가 앞의 것이라고 했다. 5분을 가니 사방이 옥수수밭이다.' + (sore(s) ? ' {짝}이/가 한숨을 크게 쉬었다.' : ' {짝}이/가 나를 쳐다본다.')
  const halt = (s, at) =>
    at.halt === 'pee'
      ? small(s)
        ? { title: '“더는 못 참아!”', face: 'uneasy', text: '졸음쉼터에 차를 세우자마자 {아이}이/가 뛰었다. 신발 한 짝이 벗겨졌는데 그대로 갔다. 화장실 줄에 선 아주머니들이 다 비켜 줬다. {아이}은/는 나오면서 “나 엄청 빨랐지?” 했다. 25분이 지났다.' }
        : { title: '“세워 줘. 지금.”', face: 'uneasy', text: '두 시간 만에 {아이}이/가 처음 한 말이다. 졸음쉼터 화장실에는 줄이 길었다. 25분 만에 돌아온 {아이}은/는 “이 얘기 아무한테도 하지 마” 하고 이어폰을 꼈다.' }
      : apart(s)
        ? { title: '졸음쉼터에서 45분', face: 'sleepy', text: '{아이}이/가 “신호등이 초록불이야, {나}” 했다. 고속도로에는 신호등이 없다. 내가 졸까 봐 시험한 거란다. 졸음쉼터에 차를 세우고 45분을 잤다.' }
        : { title: '졸음쉼터에서 45분', face: 'sleepy', text: '{짝}이/가 “저 신호만 지나면” 했다. 고속도로에는 신호등이 없다. 얼른 졸음쉼터에 차를 세웠다. {짝}은/는 의자를 젖히기도 전에 코를 골았다. 45분을 재웠다.' }
  function result(s, at) {
    const late = leave + at.t - limitAt,
      hard = at.bad.length > 0,
      how = late > 0 ? 'late' : hard ? 'hard' : 'fine',
      two = apart(s),
      last = eventPlays.last(s, 'trip')
    const fx = { 신뢰: at.trust || 0, 부부: at.couple }
    const put = (k, n) => (fx[k] = (fx[k] || 0) + n)
    if (how === 'late') put('신뢰', 1), put('체력', -3), two || put('부부', -2)
    else put('신뢰', hard ? 2 : 4), put('스트레스', hard ? -2 : -5), two || put('부부', hard ? 1 : 4)
    if (at.snack) put('현금', -at.snack)
    if (at.swap) put('체력', -4)
    if (two) delete fx.부부
    const ate = at.food ? ' 옷에서는 아직 ' + at.food + ' 냄새가 난다.' : '',
      sick = { pee: '졸음쉼터 화장실까지 뛴 얘기', nod: '졸음쉼터에서 코 곤 얘기' }[at.bad[0]]
    const pages = {
      fine: {
        title: clock(at) + ', 숙소에 도착했다',
        body:
          span(Math.max(1, -late)) + ' 일찍 왔다. ' +
          (two
            ? '{아이}이/가 “우리 둘이서도 되네” 하고 먼저 차에서 내렸다.'
            : small(s)
              ? '주인이 열쇠를 주면서 “안 막혔어요?” 하고 물었다. {아이}이/가 “우리 {다른부모}이/가 운전을 잘해요” 하고 대답했다.'
              : '주인이 “이 시간에 온 집은 처음이에요” 했다. {아이}이/가 짐을 두 개나 들고 앞장섰다.') + ate,
      },
      hard: {
        title: clock(at) + ', 겨우 맞춰 왔다',
        body: '여섯 시는 안 넘겼다. ' + (small(s) ? '{아이}은/는 차에서 내리자마자 숙소 주인한테 ' + sick + '부터 했다. 주인이 음료수를 줬다.' : '숙소 주인이 오느라 힘들었겠다고 하자 ' + (at.bad[0] === 'pee' ? '{아이}이/가 내 옆구리를 쿡 찔렀다. 그 얘기는 하지 말란다.' : two ? '{아이}이/가 “{나} 코 고는 거 녹음했어요” 했다.' : '{짝}이/가 “아뇨, 하나도요” 했다. 볼에 의자 자국이 있었다.')) + ate,
      },
      late: {
        title: '약속한 여섯 시보다 ' + span(Math.max(1, late)) + ' 늦었다',
        body:
          '숙소 주인은 벌써 들어갔다. ‘열쇠는 화분 밑에 있어요’ 하는 문자가 와 있었다. 화분이 일곱 개였다. ' +
          (small(s) ? '{아이}이/가 여섯 번째에서 열쇠를 찾고 만세를 불렀다.' : '휴대폰 불을 켜고 하나씩 들췄다. 일곱 번째에서 {아이}이/가 찾았다.') +
          (two ? ' 저녁은 편의점 김밥이었다.' : sore(s) ? ' {짝}은/는 “그러게 일찍 나가자고 했잖아” 하고 저녁 내내 말이 없었다.' : ' 저녁은 차에서 편의점 김밥을 먹었다. {짝}이/가 다음에는 열 시에 나오자고 했다.'),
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
      keep: { how, late: Math.max(0, late), food: at.food || '', times: (last?.times || 0) + 1 },
      album:
        how === 'late'
          ? '바다까지 ' + span(at.t) + ' 걸렸다. 화분 일곱 개를 들춰서 열쇠를 찾았다.'
          : at.food
            ? '바다까지 ' + span(at.t) + '. 휴게소에서 ' + eaten(at.food) + ' 먹었다.'
            : '바다까지 ' + span(at.t) + '. 여섯 시 전에 숙소에 도착했다.',
    }
  }
  // 저절로 하는 집은 두 사람 얼굴을 보고 웬만큼 맞게 고른다.
  const guess = (s, at) => (at.nod > 58 ? (at.n >= 2 ? 'snack' : 'nap') : at.pee > 45 ? 'toilet' : 'pass')
  function auto(s) {
    let at = start(s)
    for (let i = 0; i < 12 && at.step !== 'end'; i++) at = at.step === 'stop' ? act(s, at, guess(s, at)) : at.step === 'lost' ? blame(s, at, 0) : after(at)
    return result(s, at)
  }
  function opening(s) {
    const last = eventPlays.last(s, 'trip')
    if (last?.how === 'late') return '지난번 바다 갈 때는 ' + span(last.late) + ' 늦어서 화분 밑에서 열쇠를 찾았다. {아이}은/는 화분 얘기만 나오면 웃는다. 이번에는 더 일찍 나왔는데 벌써 길이 막힌다.'
    if (last) return '지난번에 바다 가던 날에는 여섯 시 전에 도착했다. ' + (last.food ? '{아이}이/가 “이번에도 ' + last.food + ' 먹어?” 하고 물었다.' : '오늘도 그럴 줄 알았는데 벌써 길이 막힌다.')
    if (apart(s)) return '{아이}이/가 조수석에 앉아 지도를 켰다. “내가 길 알려 줄게.” 둘이 이렇게 멀리 가는 건 처음이다.'
    return small(s) ? '트렁크에 튜브랑 아이스박스를 넣었다. {아이}은/는 어젯밤부터 수영복을 입고 있다. 휴가철이라 큰길부터 막힌다.' : '{아이}은/는 뒷자리에 타자마자 이어폰을 꼈다. “도착하면 깨워 줘.” 휴가철이라 큰길부터 막힌다.'
  }
  const rule = (s) => '휴게소에 들르면 늦어지고, 그냥 가면 {아이}은/는 화장실이 급해지고 ' + (apart(s) ? '나는' : '{짝}은/는') + ' 졸려요.'
  const stake = (s) => '저녁 여섯 시까지 숙소에 가야 해요. 간식을 먹으면 졸음이 좀 깨고, 40분 ' + (apart(s) ? '자면' : '재우면') + ' 다 깨요.'
  const front = (s, id) => {
    if (!id.startsWith('w-trip-')) return false
    const last = eventPlays.last(s, 'trip')
    return !last || ((last.times || 1) < 2 && year({ turn: last.turn }) < 4 && year(s) >= 4)
  }
  return { start, choices, act, after, turns, blame, lost, halt, result, auto, opening, rule, stake, front, say, stops, clock, eta, apart, guess, legs }
})()
eventPlays.add('trip', { name: '바다까지 가는 길', front: tripPlay.front, auto: tripPlay.auto, stop: true })
