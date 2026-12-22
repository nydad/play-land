'use strict'
// 힘든 철. 집마다 다른 때에 와서 한두 계절을 머문다. 계절이 바뀔 때 시작하고 계절이 바뀔 때 끝난다.
// 알맞게 챙기면 덜 힘들고 한 계절 만에 지나간다. 모르고 지나치면 두 계절을 간다.
//   turns: 올 수 있는 때(그 집의 씨앗이 하나를 고른다) · who: 누구에게 온 일인가
//   push: 그동안 마음과 몸이 어디로 기우는가 · help: 이 가운데 하나면 힘이 된다
//   open/open2: 시작할 때(3월, 그 밖) · now: 요즘 하는 말 · aid: 무엇이 힘이 되나 · over: 챙겨서 지나갔을 때 · alone: 모르는 사이에 지나갔을 때
const spells = {
  friend: {
    turns: [36, 39, 42],
    who: 'child',
    name: '단짝 걱정',
    push: { 스트레스: 40, 열정: -26, 친구: -24 },
    help: { role: ['near'], dir: ['like'] },
    open: '새 반 명단에 {친구} 이름이 없다. “괜찮아.” {아이}이/가 말했다. 묻기도 전이었다.',
    open2: '{아이}이/가 쉬는 시간마다 도서관에 간다고 한다. 책이 좋아서가 아니다. 같이 다니던 애들이 요즘은 둘이서만 다닌다.',
    now: ['쉬는 시간이 제일 길다고 한다', '급식을 혼자 빨리 먹고 온다', '“친구? 그냥 그래.”'],
    aid: '옆에 있어 주거나 좋아하는 걸 하게 해 주면 빨리 지나가요.',
    over: '{아이}이/가 토요일에 친구 셋을 데려왔다. 둘은 처음 보는 얼굴이다. 현관에 신발이 꽉 찼다.',
    alone: '{아이}이/가 요즘은 쉬는 시간에 도서관에 안 간다고 한다. 언제부터냐고 물었다. 한참 됐다고 한다.',
  },
  money: {
    turns: [45, 51, 54],
    who: 'partner',
    name: '끊긴 수당',
    push: { 예민: 20, 부부: -26, 배우자: -14 },
    pay: [70, 46, 28],
    help: { role: ['work'], dir: ['save'] },
    open: '{짝} 회사가 어려워졌다고 한다. “당분간 수당이 안 나온대.” {짝}이/가 카레에 고기 대신 감자를 더 넣었다.',
    now: ['점심을 도시락으로 바꿨다', '회사 얘기를 하다가 만다', '커피를 집에서 타 간다'],
    aid: '내가 일을 더 하거나 학원비를 아끼면 버틸 만해요.',
    over: '{짝} 회사가 다시 수당을 준다. 그날 저녁 카레에는 감자보다 고기가 많았다.',
    alone: '{짝} 회사가 다시 수당을 준다. 통장은 아직 모르는 눈치다. 그대로 비어 있다.',
  },
  teen: {
    turns: [60, 63, 66, 69],
    who: 'child',
    name: '닫힌 방문',
    push: { 신뢰: -52, 스트레스: 18, 예민: 14 },
    help: { role: ['us'], dir: ['like'] },
    open: '밥 먹으라고 불렀다. “알아서 할게.” 방문 너머에서 대답이 왔다. 작년까지는 먼저 나와서 수저를 놓던 아이다.',
    now: ['“알아서 할게”가 입에 붙었다', '방문이 늘 닫혀 있다', '대답이 두 글자를 안 넘는다'],
    aid: '한 발 물러나 부부끼리 지내거나, 아이 뜻대로 해 주면 빨리 지나가요.',
    over: '밤 열한 시에 {아이}이/가 방에서 나왔다. “라면 먹을 사람.” 우리 둘 다 손을 들었다. 배는 안 고팠다.',
    alone: '{아이} 방문이 다시 열려 있다. 그동안 무슨 일이 있었는지는 아무도 말해 주지 않았다.',
  },
  tired: {
    turns: [72, 75, 78],
    who: 'me',
    name: '지친 우리 둘',
    push: { 체력: -26, 부부: -44, 배우자: -24, 예민: 12 },
    help: { role: ['us'], dir: ['easy'] },
    open: '소파에 앉아 텔레비전을 켰다. 눈을 떠 보니 새벽이었다. 옆에서 {짝}도 똑같이 자고 있었다.',
    now: ['앉으면 존다', '양말을 신은 채로 잔다', '하품이 하품을 부른다'],
    aid: '둘이 쉬는 시간을 만들거나 {아이} 저녁을 쉬엄쉬엄 가게 하면 빨리 지나가요.',
    over: '토요일에 둘이 아홉 시까지 잤다. {짝}이/가 커피를 내리면서 콧노래를 불렀다. 무슨 노래인지는 끝까지 몰랐다.',
    alone: '요즘은 소파에서 안 잔다. 저마다 들어가서 잔다. 할 말이 있었는데 둘 다 잊어버렸다.',
  },
  first: {
    turns: [87, 90],
    who: 'child',
    name: '고등학교 첫 시험',
    push: { 열정: -30, 스트레스: 26 },
    help: { role: ['info'], dir: ['balance'] },
    open: '“고등학교는 시험지가 달라.” {아이}이/가 첫 시험지를 식탁에 펴 놓았다. 앞장은 동그라미인데 뒷장은 비어 있다.',
    now: ['시험지를 접어서 숨긴다', '“중학교 때는 됐는데.”', '등급 얘기만 나오면 물을 마신다'],
    aid: '고등학교 성적표 읽는 법을 알아보거나, 골고루 가게 하면 빨리 지나가요.',
    over: '{아이}이/가 시험지를 뒷장까지 채웠다. 맞았는지는 아직 모른다. “일단 다 썼어.”',
    alone: '{아이}은/는 이제 시험지를 안 보여 준다. 잘 봤냐고 물으면 “그냥” 한다.',
  },
  slump: {
    turns: [96, 99, 102],
    who: 'child',
    name: '제자리걸음',
    push: { 열정: -36, 스트레스: 22, 집중: -14 },
    help: { role: ['near'], dir: ['easy'] },
    open: '세 시간을 앉아 있었는데 문제집은 네 쪽 넘어갔다. {아이}이/가 스탠드를 끄고 말했다. “나 요즘 왜 이러지?”',
    now: ['책을 펴 놓고 천장을 본다', '“열심히 하는데 안 올라.”', '연필만 여섯 자루 깎았다'],
    aid: '옆에 있어 주거나 조금 쉬게 하면 빨리 지나가요.',
    over: '{아이} 방 스탠드가 늦게까지 켜져 있었다. 들어가 보니 자고 있지 않았다. “나가. 지금 잘 풀려.”',
    alone: '{아이}이/가 다시 책상에 앉는다. 표정이 조금 달라졌다. 무슨 마음인지는 말하지 않는다.',
  },
  body: {
    turns: [108, 111],
    who: 'child',
    name: '아침마다 아픈 배',
    push: { 피로: 24, 스트레스: 20, 열정: -14 },
    help: { role: ['near'], dir: ['easy', 'balance'] },
    open: '{아이}이/가 아침마다 배가 아프다고 한다. 병원에서는 아무 이상이 없다고 한다. 의사 선생님이 달력을 보더니 고3이냐고 물으셨다.',
    now: ['아침마다 화장실이 길다', '가방에 약부터 넣는다', '“배 아파. 아니, 괜찮아.”'],
    aid: '옆에 있어 주거나 잠을 늘리면 빨리 지나가요.',
    over: '{아이}이/가 아침을 두 그릇 먹었다. 배는 괜찮냐고 물으려다 말았다. 말하면 다시 아플까 봐.',
    alone: '배가 아프다는 말은 없어졌다. 책가방 앞주머니에는 아직 약봉지가 들어 있다.',
  },
  left: {
    turns: [123, 126],
    who: 'child',
    name: '혼자 남은 계절',
    push: { 열정: -28, 스트레스: 22, 친구: -12 },
    help: { role: ['near'], dir: ['like', 'balance'] },
    open: '{친구}이/가 대학 축제 사진을 올렸다. {아이}은/는 좋아요를 누르고 휴대폰을 냉장고 위에 올려놓았다.',
    now: ['휴대폰을 냉장고 위에 둔다', '점심을 서서 먹는다', '“다들 바쁘대.”'],
    aid: '옆에 있어 주거나 하루쯤 좋아하는 걸 하게 해 주면 빨리 지나가요.',
    over: '{아이}이/가 {친구}을/를 만나고 왔다. “걔도 힘들대. 과제가 산이래.” 그날은 노래를 부르면서 씻었다.',
    alone: '{아이}이/가 휴대폰을 다시 들고 다닌다. 알림은 꺼 두었다고 한다.',
  },
}
// 그 집에 언제 오는지는 태어날 때 정해진다. 앞의 철과 겹치면 한 계절 뒤로 밀린다.
const spellTurn = (s, id) => spells[id].turns[Math.floor(randomAt(s.seed, 'spell/' + id) * spells[id].turns.length)]
const spellOf = (s) => (s.spell ? spells[s.spell.id] : null)
// 지금 고른 방향과 내 일 가운데 몇 가지가 이 철에 힘이 되나
const soothing = (s) => {
  const e = spellOf(s)
  return e ? +e.help.role.includes(s.role) + +e.help.dir.includes(s.dir) : 0
}
const spellWeight = (s) => [1, 0.6, 0.4][soothing(s)]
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
  if (now || s.sat) return
  const id = Object.keys(spells).find((k) => !s.spells?.[k] && s.turn >= spellTurn(s, k) && s.turn < spells[k].turns.at(-1) + 6)
  if (id) s.spell = { id, from: s.turn, care: 0 }
}
// 계절을 여는 자리에서 하는 말. 막 시작했거나 막 지나갔을 때만 나온다.
function spellTalk(s) {
  if (s.spell?.from === s.turn) return s.turn % 12 === 0 || !spellOf(s).open2 ? spellOf(s).open : spellOf(s).open2
  if (s.spellOver?.turn === s.turn) return spells[s.spellOver.id][s.spellOver.eased ? 'over' : 'alone']
  return ''
}
// 가족판 말풍선. 그 철을 겪는 사람이 두 달에 한 번쯤 그 얘기를 한다. 지친 우리 둘은 둘이 번갈아 말한다.
function spellSays(s, who) {
  const e = spellOf(s)
  if (!e) return ''
  const n = s.turn - s.spell.from
  if (e.who === 'me') return who === (n % 2 ? 'partner' : 'me') ? e.now[Math.floor(n / 2) % 3] : ''
  return who === e.who && n % 2 === 0 ? e.now[Math.floor(n / 2) % 3] : ''
}
// 화면에 붙이는 쪽지: 요즘 무슨 철이고 무엇이 힘이 되나
function spellNote(s) {
  const e = spellOf(s)
  if (e) return { id: s.spell.id, who: e.who, name: e.name, aid: tell(s, e.aid), help: e.help, fresh: s.spell.from === s.turn, state: 'on' }
  const past = s.spellOver?.turn === s.turn && s.spellOver
  return past ? { id: past.id, who: spells[past.id].who, name: spells[past.id].name, state: past.eased ? 'eased' : 'gone', moved: past.moved || [] } : null
}
