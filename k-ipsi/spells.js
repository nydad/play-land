'use strict'
// 힘든 철. 집마다 다른 때에 와서 한두 계절을 머문다. 계절이 바뀔 때 시작하고 계절이 바뀔 때 끝난다.
// 알맞게 챙기면 덜 힘들고 한 계절 만에 지나간다. 모르고 지나치면 두 계절을 간다.
//   turns: 올 수 있는 때(그 집의 씨앗이 하나를 고른다) · who: 누구에게 온 일인가
//   push: 그동안 마음과 몸이 어디로 기우는가 · help: 이 가운데 하나면 힘이 된다
//   open/open2: 시작할 때(3월, 그 밖) · now: 요즘 하는 말 · aid: 무엇을 하면 빨리 지나가나 · tip: 냉장고 쪽지에 적는 짧은 말 · over: 챙겨서 지나갔을 때 · alone: 모르는 사이에 지나갔을 때
//   if: 이런 집에만 온다. 글은 문장이거나, 집을 보고 문장을 고르는 함수다. aid 는 계절 화면 카드에 적힌 말과 같은 말로 쓴다.
// 기숙 학원에 들어간 해에는 전화로만 안다.
const boarded = (s) => year(s) === 10 && s.repeatMode === 3
const spells = {
  friend: {
    turns: [36, 39, 42],
    who: 'child',
    name: '단짝 걱정',
    push: { 스트레스: 40, 열정: -26, 친구: -24 },
    help: { role: ['near'], dir: ['like'] },
    // 막 이사 온 집은 반에 아는 애가 아직 없다.
    open: (s) =>
      s.turn - s.flags.moved < 6
        ? '새 학교에는 아직 급식을 같이 먹을 애가 없다. {아이}은/는 괜찮다고 하는데 급식에 뭐가 나왔냐고 물으면 기억을 못 한다.'
        : '새 반 명단에 {친구} 이름이 없다. {아이}은/는 괜찮다고 하는데 저녁을 반이나 남겼다. 많이 서운한가 보다.',
    // 단톡방 따돌림을 못 막은 집에서는 없던 일처럼 말하지 않는다.
    open2: (s) =>
      s.scar?.id === 'left'
        ? '{아이}이/가 쉬는 시간마다 도서관에 간다고 한다. 단톡방 일을 겪고 나서는 애들이 먼저 말을 걸어도 겁이 난단다. 시간이 지나면 괜찮아질 줄 알았는데 아직 아닌가 보다.'
        : '{아이}이/가 쉬는 시간마다 도서관에 간다고 한다. 같이 다니던 애들이 요즘은 둘이서만 다닌단다. 도서관에서 빌려 온 책이 책상에 일곱 권이나 쌓였다.',
    now: ['쉬는 시간에 같이 놀 애가 없다', '급식을 혼자 빨리 먹고 온다', '“친구? 그냥 그래.”'],
    aid: '아이 옆에 있어 주거나 좋아하는 걸 밀어주면 한 계절 만에 끝나요.',
    tip: '옆에 있어 주거나 좋아하는 걸 밀어주면 빨리 끝나요',
    over: '{아이}이/가 토요일에 친구 셋을 데려왔다. 둘은 처음 보는 애들이다. 시끄러워도 얼마나 반가운지 먹을 걸 잔뜩 내줬다.',
    alone: '{아이}이/가 요즘은 급식을 애들하고 먹는다고 한다. 지난달부터 그랬다는데 나는 그것도 모르고 걱정만 하고 있었다.',
  },
  money: {
    turns: [45, 51, 54],
    if: (s) => !on(s, 'jobless') && !on(s, 'separate'),
    who: 'partner',
    name: '끊긴 수당',
    push: { 예민: 20, 부부: -26, 배우자: -14 },
    pay: [70, 46, 28],
    help: { role: ['work'], dir: ['save'] },
    open: '{짝} 회사가 어려워져서 당분간 수당이 안 나온다고 한다. {짝}은/는 괜히 미안해하고, 나는 저녁에 가계부를 꺼내서 줄일 데를 찾아봤다.',
    now: ['점심값 아끼려고 도시락을 싼다', '회사 얘기를 하다가 만다', '커피를 집에서 타 간다'],
    aid: '내가 돈을 더 벌거나 {아이} 학원비를 아끼면 한 계절 만에 끝나요.',
    tip: '돈을 더 벌거나 학원비를 아끼면 빨리 끝나요',
    over: '{짝} 회사가 다시 수당을 준다. 그날은 셋이 나가서 고기를 먹었다. {짝}이/가 고기를 구우면서 회사 얘기를 많이 했다.',
    alone: '{짝} 회사가 다시 수당을 준다. 첫 달 치 수당은 그동안 밀린 카드값으로 다 나갔다. 다음 달부터는 좀 나을 것 같다.',
  },
  teen: {
    turns: [60, 63, 66, 69],
    who: 'child',
    name: '닫힌 방문',
    push: { 신뢰: -52, 스트레스: 18, 예민: 14 },
    help: { role: ['us'], dir: ['like'] },
    open: '밥 먹으라고 불렀더니 문도 안 열고 “알아서 할게” 한다. 작년까지는 먼저 나와서 수저도 놓던 애다. 국이 다 식고 나서야 나왔다.',
    now: ['“알아서 할게”가 입에 붙었다', '방문이 늘 닫혀 있다', '밥만 먹고 들어간다'],
    aid: '우리 둘을 챙기며 기다려 주거나 좋아하는 걸 밀어주면 한 계절 만에 끝나요.',
    tip: '우리 둘을 챙기거나 좋아하는 걸 밀어주면 빨리 끝나요',
    over: '밤 열한 시에 {아이}이/가 방에서 나와 라면 먹을 거냐고 물었다. 배는 안 고팠지만 우리 둘 다 얼른 먹는다고 했다.',
    alone: (s) =>
      s.slides?.bond
        ? '{아이} 방문이 가끔 열려 있기는 하다. 그런데 내가 들어가면 하던 말을 뚝 그친다. 그동안 무슨 일이 있었는지 진작 물어볼걸 그랬다.'
        : '{아이} 방문이 다시 열려 있다. 그동안 무슨 일이 있었느냐고 물었더니 다 지난 얘기를 왜 하냐고 한다. 결국 끝까지 못 들었다.',
  },
  tired: {
    turns: [72, 75, 78],
    if: (s) => !on(s, 'separate'),
    who: 'me',
    name: '지친 우리 둘',
    push: { 체력: -26, 부부: -44, 배우자: -24, 예민: 12 },
    help: { role: ['us'], dir: ['easy'] },
    open: '텔레비전을 켜 놓고 소파에 앉았다가 그대로 잠들었다. 새벽에 깨 보니 {짝}도 옆에서 자고 있었다. 요즘 둘 다 너무 지쳤다.',
    now: ['앉으면 존다', '양말을 신은 채로 잔다', '저녁만 되면 하품을 한다'],
    aid: '우리 둘을 챙기거나 {아이}을/를 쉬엄쉬엄 가게 하면 한 계절 만에 끝나요.',
    tip: '우리 둘을 챙기거나 쉬엄쉬엄 가게 하면 빨리 끝나요',
    over: '토요일에 둘이 아홉 시까지 푹 잤다. 일어나서 커피를 한 잔씩 마시는데 {짝}이/가 바람 쐬러 나가자는 말을 먼저 꺼냈다.',
    alone: '이제 소파에서는 안 존다. 저마다 불을 끄고 들어가 잔다. 그런데 {짝}이랑/랑 제대로 얘기한 지가 언제인지 모르겠다.',
  },
  first: {
    turns: [87, 90],
    who: 'child',
    name: '첫 시험 충격',
    push: { 열정: -30, 스트레스: 26 },
    help: { role: ['info'], dir: ['balance'] },
    open: (s) =>
      month(s) === 9
        ? '{아이} 가방을 빨려고 비웠더니 1학기 시험지가 나왔다. 앞장은 거의 맞았는데 뒷장은 답을 못 썼다. 방학 내내 말도 못 하고 넣어 뒀을 걸 생각하니 마음이 ' +
          '안 좋다.'
        : '첫 중간고사가 끝나고 {아이}이/가 시험지를 식탁에 펴 놓았다. 앞장은 거의 다 맞았는데 뒷장은 시간이 없어서 답을 못 썼다고 한다. 중학교 때하고는 많이 ' +
          '다른 것 같다.',
    now: ['시험지를 접어서 숨긴다', '“중학교 때는 됐는데.”', '등급 얘기만 나오면 말을 돌린다'],
    aid: '내가 정보를 모으거나 {아이}이/가 골고루 하게 하면 한 계절 만에 끝나요.',
    tip: '정보를 모으거나 골고루 하게 하면 빨리 끝나요',
    over: '{아이}이/가 이번 시험지는 뒷장까지 다 채웠다. 맞았는지는 아직 모르지만 다 쓰고 나온 게 어디냐.',
    alone: '{아이}은/는 이제 시험지를 안 보여 준다. 잘 봤냐고 물으면 “그냥” 한다.',
  },
  slump: {
    turns: [96, 99, 102],
    who: 'child',
    name: '안 오르는 성적',
    push: { 열정: -36, 스트레스: 22, 집중: -14 },
    help: { role: ['near'], dir: ['easy'] },
    open: '저녁 내내 앉아 있었는데 문제집은 네 쪽밖에 못 풀었다고 한다. {아이}이/가 요즘 자꾸 이런다면서 일찍 누웠다. 성적도 몇 달을 제자리다.',
    now: ['책을 펴 놓고 멍하니 있다', '“열심히 하는데 안 올라.”', '연필만 깎고 있다'],
    aid: '아이 옆에 있어 주거나 쉬엄쉬엄 가게 하면 한 계절 만에 끝나요.',
    tip: '옆에 있어 주거나 쉬엄쉬엄 가게 하면 빨리 끝나요',
    over: '{아이} 방 불이 늦게까지 켜져 있어서 들어가 봤다. 지금 잘 풀리니까 나가 있으란다. 쫓겨났는데도 기분이 좋았다.',
    // 의욕이 바닥인 집에서 다 나았다고 하지 않는다.
    alone: (s) =>
      s.slides?.will
        ? '{아이}이/가 성적이 안 오른다는 말은 이제 안 한다. 그런데 책상에 앉는 날도 같이 줄었다. 아예 손을 놓은 건가 싶어서 물어보려다가 말았다.'
        : '{아이}이/가 요즘은 앉으면 그래도 할 건 다 하고 일어난다. 어떻게 넘겼냐고 물었더니 모른다고, 그냥 하는 거라고 한다.',
  },
  body: {
    turns: [108, 111],
    who: 'child',
    name: '아침마다 아픈 배',
    push: { 피로: 24, 스트레스: 20, 열정: -14 },
    help: { role: ['near'], dir: ['easy', 'balance'] },
    open: '{아이}이/가 아침마다 배가 아프다고 한다. 병원에서는 이상이 없고, 고3이면 이런 애들이 많다고 한다. 약만 2주 치를 받아 왔다.',
    now: ['아침마다 화장실에 오래 있다', '가방에 약부터 넣는다', '“배 아파. 아니, 괜찮아.”'],
    aid: '아이 옆에 있어 주거나, 쉬엄쉬엄 또는 골고루 하게 하면 한 계절 만에 끝나요.',
    tip: '옆에 있어 주거나 쉬엄쉬엄 가게 하면 빨리 끝나요',
    over: '{아이}이/가 아침밥을 한 그릇 더 달라고 했다. 배가 아프다는 말이 없어진 지 일주일이다. 약은 가방에서 꺼내 서랍에 넣었다.',
    alone: '배가 아프다는 말은 없어졌다. 그래도 약은 계속 가방에 넣고 다닌다. 시험 날 아플까 봐 불안한 모양이다.',
  },
  left: {
    turns: [123, 126],
    who: 'child',
    name: '혼자 남은 계절',
    push: { 열정: -28, 스트레스: 22, 친구: -12 },
    help: { role: ['near'], dir: ['like', 'balance'] },
    open: (s) =>
      boarded(s)
        ? '기숙 학원에 있는 {아이}이/가 일요일에 전화를 걸더니 힘없이 몇 마디만 하고 끊었다. 같은 방 쓰던 애가 지난주에 나가서 말할 사람이 없단다. 하루 종일 신경이 쓰였다.'
        : '고등학교 때 반 단톡방에 대학 축제 사진이 줄줄이 올라왔다. {아이}은/는 재밌겠다고 한마디 쓰고는 더 보기 싫은지 휴대폰을 냉장고 위에 치워 놓았다.',
    now: (s) =>
      boarded(s)
        ? ['일요일 전화가 짧아졌다', '문자에 “응”만 온다', '“밥은 먹어. 끊을게.”']
        : ['단톡방을 안 보려고 폰을 치워 둔다', '점심을 혼자 먹는다', '“다들 바쁘대.”'],
    aid: '아이 옆에 있어 주거나 좋아하는 걸 밀어주면 한 계절 만에 끝나요.',
    tip: '옆에 있어 주거나 좋아하는 걸 밀어주면 빨리 끝나요',
    over: (s) =>
      boarded(s)
        ? '기숙 학원에서 온 일요일 전화가 안 끝난다. 새로 온 같은 방 애가 코를 골아서 못 자겠단다. 흉보는 목소리가 밝아서 마음이 놓였다.'
        : '{아이}이/가 토요일에 고등학교 때 애들을 만나고 왔다. 대학 간 애들도 과제 때문에 죽겠다더란다. 그 말을 듣고 마음이 좀 편해진 모양이다.',
    alone: (s) =>
      boarded(s)
        ? '기숙 학원에서 오는 일요일 전화가 도로 길어졌다. 저번에는 왜 그렇게 빨리 끊었냐고 물었더니 이제 괜찮다고만 한다. 다음에 만나면 물어봐야겠다.'
        : '{아이}이/가 휴대폰을 다시 들고 다닌다. 단톡방 알림은 봄부터 꺼 뒀다고 한다. 말을 하지, 혼자 속을 끓인 걸 이제야 알았다.',
  },
}
// 그 집에 언제 오는지는 태어날 때 정해진다. 앞의 철과 겹치면 한 계절 뒤로 밀린다.
const spellTurn = (s, id) => spells[id].turns[Math.floor(randomAt(s.seed, 'spell/' + id) * spells[id].turns.length)]
const spellOf = (s) => (s.spell ? spells[s.spell.id] : null)
const spellLine = (s, x) => (typeof x === 'function' ? x(s) : x)
// 지금 고른 방향과 내 일 가운데 몇 가지가 이 철에 힘이 되나
const soothing = (s) => {
  const e = spellOf(s)
  return e ? +e.help.role.includes(s.role) + +e.help.dir.includes(s.dir) : 0
}
// 더 큰 일이 벌어진 동안에는 힘든 철이 뒤로 물러난다.
const spellWeight = (s) => [1, 0.6, 0.4][soothing(s)] * (s.affair ? 0.5 : 1)
// 그 철의 처음(0), 한가운데(1), 풀리기 시작하는 때(2). 흐르는 줄이 이것을 보고 고른다.
const spellPhase = (s) => {
  const months = s.turn - s.spell.from
  return (s.spell.care || 0) > 1 || months > 4 ? 2 : months < 2 ? 0 : 1
}
// 계절이 바뀔 때 부른다. 지나간 철을 접고, 때가 된 철을 연다.
function turnSpell(s) {
  s.spellOver = null
  const now = s.spell
  if (now && ((now.care || 0) > 1 || s.turn - now.from >= 6)) {
    const eased = (now.care || 0) > 1
    ;(s.spells ||= {})[now.id] = eased ? 1 : -1
    s.spellOver = { id: now.id, eased, turn: s.turn }
    s.spell = null
    // 같이 넘긴 철은 아이를 키운다. 혼자 넘긴 철은 조금씩 까먹는다.
    s.spellOver.moved = applyEffects(s, spells[now.id].who === 'child' ? (eased ? '신뢰+4 의욕+6 스트레스-6 집중+4 꾸준+4' : '집중-3 꾸준-3') : eased ? '부부+4 체력+6' : '부부-2')
    return
  }
  if (now || s.sat || s.affair) return
  const id = Object.keys(spells).find(
    (k) => !s.spells?.[k] && s.turn >= spellTurn(s, k) && s.turn < spells[k].turns.at(-1) + 6 && (!spells[k].if || spells[k].if(s)),
  )
  if (id) s.spell = { id, from: s.turn, care: 0 }
}
// 계절을 여는 자리에서 하는 말. 막 시작했거나 막 지나갔을 때만 나온다.
function spellTalk(s) {
  if (s.spell?.from === s.turn) return spellLine(s, s.turn % 12 === 0 || !spellOf(s).open2 ? spellOf(s).open : spellOf(s).open2)
  if (s.spellOver?.turn === s.turn) return spellLine(s, spells[s.spellOver.id][s.spellOver.eased ? 'over' : 'alone'])
  return ''
}
// 가족판 말풍선. 그 철을 겪는 사람이 두 달에 한 번쯤 그 얘기를 한다. 지친 우리 둘은 둘이 번갈아 말한다.
function spellSays(s, who) {
  const e = spellOf(s)
  if (!e) return ''
  const n = s.turn - s.spell.from,
    now = spellLine(s, e.now)
  if (e.who === 'me') return who === (n % 2 ? 'partner' : 'me') ? now[Math.floor(n / 2) % 3] : ''
  return who === e.who && n % 2 === 0 ? now[Math.floor(n / 2) % 3] : ''
}
// 화면에 붙이는 쪽지: 언제 시작된 무슨 철이고, 무엇을 하면 빨리 지나가나
function spellNote(s) {
  const e = spellOf(s)
  if (e) return { id: s.spell.id, who: e.who, name: e.name, aid: month({ turn: s.spell.from }) + '월에 시작됐어요. ' + tell(s, e.aid), tip: e.tip, help: e.help, fresh: s.spell.from === s.turn, state: 'on' }
  const past = s.spellOver?.turn === s.turn && s.spellOver
  return past ? { id: past.id, who: spells[past.id].who, name: spells[past.id].name, state: past.eased ? 'eased' : 'gone', moved: past.moved || [] } : null
}
