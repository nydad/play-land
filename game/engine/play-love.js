'use strict'
// 첫사랑, 누구일까. 첫사랑의 첫 이야기 바로 앞에서 단서를 보고 아이가 마음에 둔 애를 셋 가운데서 맞힌다.
// 이름 셋: 가(odd), 나(far), 그애(yes). 단서 하나는 가와 나 가운데 한쪽만 뺀다. 서로 다른 쪽을 빼는 단서 둘을 보면 한 명이 남는다.
// 샴푸 줄거리(gloves)만 두 번째 이야기(f-eraser) 앞에 선다. 첫 이야기는 누구인지 모르는 채로 지나가는 이야기다.
// 뒤 이야기의 비밀은 단서로 쓰지 않는다: 짝꿍은 지우개와 우유, 단짝은 {그애}이/가 {친구}을/를 보는 것, 도서관은 도시락 2인분, 합창은 피아노 반주, 샴푸는 지우개.
//   crushPlay.start(s, id)         놀이를 여는 날 한 번 정하는 것 { plot, odd, far, order }
//   crushPlay.cards(s, at)         단서 [{ key, name, text, more, out: 'odd'|'far', caught }]. 다 읽는 자리에서 쓸 이름표까지 풀어 놓는다
//   crushPlay.risk(s)              세 번째 단서부터 들킬 확률
//   crushPlay.result(s, at, how)   how: quiet 모르는 척했다 · say 이름을 꺼냈다 · caught 들켰다
const crushPlay = (() => {
  // who [가의 소개, 나의 소개, 그애의 소개]. 단서는 [누구를 빼나, 글]. photo 의 이름은 줄거리마다 다르다.
  const plots = {
    eraser: {
      story: 'l-eraser-half',
      line: (s) => '{아이}이/가 요즘은 깨우지 않아도 일어난다. 학교에 가기 전에 거울을 세 번 본다. ' + (on(s, 'separate') ? '철이 든 줄 알았는데 다른 까닭이 있는 것 같다.' : '{짝}은/는 철이 들었다고 하는데, 나는 다른 까닭이 있는 것 같다.'),
      who: ['같은 반이고 키가 제일 크다', '옆 반이고 축구를 한다', '같은 반이고 지금 짝꿍이다'],
      photo: ['far', '{아이}이/가 반 단체 사진을 한참 들여다본다. {아이}네 반 애들만 찍은 사진이다.'],
      dinner: ['odd', '“걔 진짜 웃겨. 키는 나보다 작으면서.” 그러고는 급식 얘기로 말을 돌렸다.'],
      more: '“{나}한테만 말하는 거야. 우리 반이야.”',
      call: ['far', '“아니, 걔 축구 안 해” 하더니 목소리가 작아졌다.'],
      friend: ['odd', '“저는 말 못 해요. 근데 키 크다고 다 좋은 건 아니잖아요” 하고 도망갔다.'],
      gate: ['odd', '{가}이/가 손을 흔드는데 {아이}은/는 고개만 까딱했다. 누가 또 나오는지 자꾸 뒤를 돌아봤다.'],
      quiet: '저녁을 먹는데 {아이} 입에서 {그애} 이름이 세 번 나왔다. 나는 국을 뜨는 척하고 아무것도 안 물었다. {아이}이/가 혼자 웃었다.',
      missed: '며칠 동안 엉뚱하게 {짚은애} 이름에만 귀를 세웠다. 어젯밤에 {아이}이/가 잠꼬대로 부른 이름은 {그애}이었다.',
    },
    pal: {
      story: 'l-pal-photo',
      line: '{아이}이/가 휴대폰 사진을 넘기다가 혼자 웃는다. 뭐가 그렇게 웃기냐고 물으면 얼른 화면을 끈다. 웃긴 사진은 아닌 것 같다.',
      who: ['같은 반이고 안경을 썼다', '같은 반이고 방송부다', '같은 반이고 점심을 자주 같이 먹는다'],
      photo: ['odd', '{아이}이/가 반 단체 사진을 크게 키워서 본다. 안경 쓴 애들 쪽은 그냥 넘기고 다른 데서 한참 멈춘다.'],
      dinner: ['far', '“점심 방송에 이상한 노래가 나온 날, 걔랑 둘이 엄청 웃었어.” 방송하는 애는 그 시간에 방송실에 있다.'],
      more: '“안경? 걔 눈 되게 좋아.”',
      call: ['odd', '“눈 안 나쁘대. 안경도 안 써” 하더니 목소리가 작아졌다.'],
      // 이 줄거리의 {친구}은/는 아무것도 모른다.
      friend: ['far', '“좋아하는 애요? 처음 들어요. 방송부 애들이랑은 말도 안 하는데요?” {친구}이/가 더 놀랐다.'],
      gate: ['far', '방송부 애들이 우르르 지나가는데 {아이}은/는 쳐다보지도 않았다. 아직 안 나온 애를 기다리는 것 같았다.'],
    },
    refuse: {
      story: 'l-refuse-letter',
      title: '{아이}이/가 먼 길로 다닌다',
      ask: '누구를 피하는 걸까?',
      rule: '단서를 보고 {아이}이/가 누구를 피하는지 맞혀요.',
      line: '{아이}이/가 4일째 후문으로 돌아서 집에 온다. 그 길은 10분이 더 걸린다. 싸웠냐고 물었더니 싸운 건 아니라고 한다.',
      who: ['같은 반이고 탁구부다', '옆 반이고 같은 학원에 다닌다', '같은 반이고 정문 쪽에 산다'],
      photoName: '집에 오는 시간',
      photo: ['odd', '탁구부는 다섯 시까지 연습을 한다. {아이}은/는 세 시에도 후문으로 나온다. 그 시간에 집에 가는 애를 피하는 것 같다.'],
      dinner: ['far', '학원은 어땠냐고 하니 재밌었단다. 학원에 가는 날에는 얼굴이 편하다.'],
      more: '“탁구부 애들? 걔네는 착해. 아무 일도 없어.”',
      call: ['odd', '“체육관 앞은 괜찮아. 거기서 만나자.” 탁구부가 연습하는 데가 체육관이다.'],
      friend: ['far', '“저는 말 못 해요. 근데 학원에서는 아무 일도 없어요” 하고 도망갔다.'],
      gate: ['far', '학원 차를 타는 애들한테는 {아이}이/가 먼저 손을 흔들었다. 그러고는 정문을 보더니 후문으로 돌아갔다.'],
      quiet: '장을 보고 오다가 {그애}을/를 봤다. 정문 앞에서 누구를 기다리는 것 같았다. {아이}한테는 아무 말도 안 했다. 저녁에 {아이}이/가 내 옆에 와서 앉았다.',
      said: '“어떻게 알았어?” {아이}이/가 숟가락을 내려놓았다. 걔가 잘못한 건 하나도 없다는 말만 하고 밥을 마저 먹었다.',
      wrong: '“{짚은애}? 걔랑은 아무 일도 없어.” {아이}이/가 어이없다는 얼굴로 웃었다. 그러다가 제 입으로 말해 버렸다. “{그애} 때문이야.”',
      missed: '며칠 동안 엉뚱하게 {짚은애} 이름에만 귀를 세웠다. 장을 보고 오다가 정문 앞에 서 있는 {그애}을/를 보고서야 알았다.',
    },
    library: {
      story: 'l-library-weekend',
      line: (s) => '{아이}이/가 시키지도 않은 수학 문제집을 제 용돈으로 사 왔다. 나가기 전에는 옷을 두 번 갈아입는다. ' + (on(s, 'separate') ? '중3이라 철이 들었나 했는데, 다른 까닭이 있는 것 같다.' : '{짝}은/는 중3이라 철이 들었다고 하는데, 나는 다른 까닭이 있는 것 같다.'),
      who: ['같은 반이고 반장이다', '옆 반이고 춤을 잘 춘다', '같은 반이고 늘 문제집을 들고 다닌다'],
      photo: ['far', '서랍에 있던 반 단체 사진이 책상 위로 올라왔다. {아이}네 반 애들만 찍은 사진이다.'],
      dinner: ['odd', '“오늘 반장이 걔 이름을 적었어. 떠들지도 않았는데.” {아이}이/가 걔 대신 억울해했다.'],
      more: '“우리 반이야. 이제 그만 물어봐.”',
      call: ['far', '“아니, 걔는 춤 못 춰” 하더니 목소리가 작아졌다.'],
      friend: ['odd', '“저는 말 못 해요. 근데 반장은 아니에요” 하고 도망갔다.'],
      gate: ['odd', '반장이 인사를 하는데 {아이}은/는 고개만 까딱했다. 누가 또 나오는지 자꾸 뒤를 돌아봤다.'],
    },
    silent: {
      story: 'l-silent-piano',
      line: '{아이}이/가 요즘 밥을 먹다가 자꾸 창밖을 본다. 무슨 일 있냐고 물으면 없다고 하는데 귀가 빨갛다.',
      who: ['같은 반이고 육상부다', '옆 반이고 웃긴 말을 잘한다', '같은 반이고 말이 별로 없다'],
      photo: ['far', '교과서 사이에 반 단체 사진이 끼워져 있다. {아이}네 반 애들만 찍은 사진이다.'],
      dinner: ['odd', '“오늘 달리기에서 걔랑 나랑 꼴찌 했어.” 꼴찌를 했다는데 기분이 좋아 보인다.'],
      more: '“같은 반이니까 같이 뛰었지.”',
      call: ['odd', '“아니, 달리기 잘하는 애 말고” 하더니 목소리가 작아졌다.'],
      // 이 줄거리는 끝까지 나만 안다.
      friend: ['far', '“좋아하는 애요? 처음 들어요. 옆 반 애들이랑은 말도 안 하는데요?” {친구}이/가 더 놀랐다.'],
      gate: ['far', '옆 반 애들이 우르르 지나가는데 {아이}은/는 쳐다보지도 않았다. 아직 안 나온 애를 기다리는 것 같았다.'],
      quiet: '설거지를 하는데 {아이}이/가 “{그애} 오늘 결석했어” 하고 지나가듯 말했다. 나는 물을 더 세게 틀고 못 들은 척했다.',
      missed: '며칠 동안 엉뚱하게 {짚은애} 이름에만 귀를 세웠다. {아이} 공책 구석에 작게 적힌 이름은 {그애}이었다.',
    },
    gloves: {
      story: 'f-eraser',
      line: '{아이}은/는 요즘도 거울을 오래 본다. 좋아하는 애가 생긴 것 같은데, 누구냐고 물으면 그런 거 없다고 한다.',
      who: ['같은 반이고 제일 웃기다', '옆 반이고 방송부다', '같은 반이고 조용한 편이다'],
      photo: ['far', '휴대폰 배경이 반 단체 사진으로 바뀌었다. {아이}네 반 애들만 찍은 사진이다.'],
      dinner: ['odd', '“걔는 말이 별로 없어. 근데 할 말은 다 해.” 그러고는 급식 얘기로 말을 돌렸다.'],
      more: '“우리 반이야. 이제 그만 물어봐.”',
      call: ['odd', '“아니, 걔는 안 웃겨. 내가 웃기지” 하더니 목소리가 작아졌다.'],
      friend: ['far', '“저는 말 못 해요. 근데 옆 반은 아니에요” 하고 도망갔다.'],
      gate: ['far', '옆 반 애들이 우르르 지나가는데 {아이}은/는 쳐다보지도 않았다. 아직 안 나온 애를 기다리는 것 같았다.'],
      quiet: '텔레비전을 보다가 {아이}이/가 {그애} 얘기를 꺼내려다 말았다. “아니야, 아무것도.” 나는 더 안 묻고 과일을 깎았다.',
      missed: '며칠 동안 엉뚱하게 {짚은애} 이름에만 귀를 세웠다. {아이}이/가 텔레비전을 보다가 꺼낸 이름은 {그애}이었다.',
    },
  }
  const shared = {
    quiet: '설거지를 하는데 {아이} 휴대폰에 {그애} 이름이 떴다. 나는 물을 더 세게 틀었다. {아이}이/가 전화를 들고 방으로 뛰어갔다.',
    said: '“어떻게 알았어?” {아이}이/가 귀까지 빨개졌다. 누가 말했냐고 저녁 내내 물었다.',
    wrong: '“{짚은애}? 걔는 진짜 아니야.” {아이}이/가 어이없다는 얼굴로 웃었다. 그러다가 제 입으로 말해 버렸다. “{그애}거든.”',
    missed: '며칠 동안 엉뚱하게 {짚은애} 이름에만 귀를 세웠다. {아이} 휴대폰에 뜬 이름은 {그애}이었다.',
  }
  const names = { photo: '반 단체 사진', dinner: '저녁 먹으면서 한 얘기', call: '통화하는 소리', friend: '{친구}한테 물어보기', gate: '학교 앞에서 본 것' },
    caught = {
      photo: '“지금 내 거 봐?” {아이}이/가 문 앞에 서 있었다.',
      dinner: '“왜 자꾸 물어봐?” {아이}이/가 숟가락을 내려놓았다.',
      call: '“지금 듣고 있어?” 방문이 벌컥 열렸다.',
      friend: '“{친구}한테 물어봤어?” {아이}이/가 들어오자마자 물었다.',
      gate: '“여기서 뭐 해?” {아이}이/가 내 뒤에 서 있었다.',
    }
  const plotAt = (id) => Object.keys(plots).find((key) => plots[key].story === id)
  function front(s, id) {
    const key = plotAt(id)
    return (
      !!key &&
      !eventPlays.last(s, 'love') &&
      !s.heart &&
      // 짝사랑이 소문나는 일을 겪는 동안에는 {그애}이/가 다른 아이다.
      s.affair?.id !== 'leak' &&
      // 방학에는 학교 얘기가 안 맞는다. 단짝과 도서관 줄거리는 겨울에도 시작하므로 어느 때나 맞는 말로 적었다.
      (!(isVacation(s) || schoolOut(s)) || (['pal', 'library'].includes(key) && s.flags.parted == null)) &&
      // 좋아하는 애가 소문난 적 있는 집은 샴푸 줄거리의 그 애가 누구인지 벌써 안다.
      !(key === 'gloves' && s.affairs?.leak != null)
    )
  }
  function start(s, id) {
    const plot = plotAt(id),
      yes = crushName(s),
      taken = [s.name, yes, buddyName(s), neighborName(s)],
      side = s.family.girl ? 1 : 0,
      pool = [...crushNames[side], ...castNames[side].filter((n) => n[0] !== yes[0])].filter((n) => n[0] !== s.name[0] && !taken.includes(n)),
      odd = pool[0],
      far = pool.find((n) => n[0] !== odd[0] && n !== odd)
    return { plot, odd, far, order: ['odd', 'far', 'yes'].map((k) => [roll(s, 'love/' + k), k]).sort((a, b) => a[0] - b[0]).map((v) => v[1]) }
  }
  const say = (s, at, text) => tell(s, text, { 가: calledName(at.odd), 나머지: calledName(at.far), 짚은애: calledName(nameOf(s, at, at.guess)) })
  const nameOf = (s, at, key) => (key === 'odd' ? at.odd : key === 'far' ? at.far : crushName(s))
  const who = (s, at) => at.order.map((key) => ({ key, name: nameOf(s, at, key), line: plots[at.plot].who[['odd', 'far', 'yes'].indexOf(key)] }))
  // 단짝과 멀어진 집은 물어볼 애가 없어서 학교 앞에 가 본다. 짝사랑이 소문난 적 있는 집은 다른 애한테 묻지 않는다.
  function cards(s, at) {
    const p = plots[at.plot],
      keys = ['photo', 'dinner', 'call', ...(s.affairs?.leak != null ? [] : [s.flags.parted != null ? 'gate' : 'friend'])]
    return keys.map((key) => ({
      key,
      name: say(s, at, (key === 'photo' && p.photoName) || names[key]),
      text: say(s, at, p[key][1]),
      // 사이가 좋은 아이는 저녁을 먹으면서 한마디를 더 한다. 그 한마디까지 들으면 그 자리에서 한 명이 남는다.
      more: key === 'dinner' && s.신뢰 >= 60 ? say(s, at, p.more) : '',
      out: p[key][0],
      caught: say(s, at, caught[key]) + ' 그날 방문에 ‘노크하세요’라고 붙었다.',
    }))
  }
  const text = (s, at, key) => {
    const v = plots[at.plot][key]
    return say(s, at, typeof v === 'function' ? v(s) : v || { title: '요즘 {아이}이/가 이상하다', ask: '누구일까?', rule: '단서를 보고 {아이}이/가 누구를 좋아하는지 맞혀요.' }[key])
  }
  // 사이가 좋은 집은 옆에 있어도 덜 경계한다.
  const risk = (s) => (s.신뢰 >= 60 ? 0.4 : 0.6)
  // 지금까지 본 단서로 남는 애들. 자동 플레이와 시험이 쓴다.
  const left = (s, at, seen) => {
    const list = cards(s, at).filter((c) => seen.includes(c.key)),
      gone = new Set(list.flatMap((c) => (c.more ? ['odd', 'far'] : [c.out])))
    return at.order.filter((k) => !gone.has(k))
  }
  function result(s, at, how) {
    const right = at.guess === 'yes',
      scene = (place, face, who = 'child', more = {}) => ({ place, who, face, ...more })
    if (how === 'caught')
      return {
        title: '알아보다가 들켰다',
        body: cards(s, at).find((c) => c.key === at.seen.at(-1)).caught,
        fx: '신뢰-4 짜증+3',
        scene: scene('shutDoor', 'sulky'),
        keep: { how, lean: -1 },
      }
    const key = right ? (how === 'say' ? 'said' : 'quiet') : how === 'say' ? 'wrong' : 'missed',
      body = say(s, at, plots[at.plot][key] || shared[key])
    return {
      title: right ? '역시 {그애}이었다' : '알고 보니 {그애}이었다',
      body,
      fx: { quiet: '신뢰+4', said: '신뢰+2 의욕+2', wrong: '스트레스-3 신뢰+1', missed: '' }[key],
      scene: right && how === 'quiet' ? scene('kitchen', 'home', 'me') : scene(key === 'missed' ? 'living' : 'kitchenNight', { said: 'shy', wrong: 'giggle', missed: 'home', quiet: 'home' }[key]),
      keep: { how, right, lean: key === 'quiet' ? 1 : 0 },
      album: key === 'wrong' || key === 'said' ? body : '',
    }
  }
  // 알아보지 않고 넘어간 집. 건너뛰기와 화면 없이 지나갈 때 함께 쓴다.
  const auto = () => ({
    title: '모르는 척 넘어갔다',
    body: '궁금했지만 안 물어봤다. 말하고 싶을 때 말하겠지.',
    fx: '신뢰+1',
    scene: { place: 'living', who: 'me', face: 'home' },
    keep: { how: 'skip', lean: 0 },
  })
  eventPlays.add('love', { name: '누구일까', front, auto, stop: true })
  return { plots, start, who, cards, text, risk, left, result, nameOf, front }
})()
