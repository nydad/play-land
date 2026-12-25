'use strict'
// 아이의 성향. 집마다 다르게 태어나고, 처음에는 부모도 플레이어도 모른다. 지내면서 하나씩 알아낸다.
//
// 1. 단서    흐르는 주에 아이가 어떤 때 기운이 나고 어떤 때 말을 안 하는지가 한 줄 보인다. (clueLine)
// 2. 떠올리기 그 단서를 쓸 수 있는 이야기가 오면, 고르는 화면에 그 일이 다시 떠오른다. (hintOf)
// 3. 알아내기 아이에게 맞는 보기를 고르면 크게 좋아지고 ‘이런 걸 좋아하더라’가 수첩에 남는다. (learn, calendar.js)
// 4. 성향    그렇게 알게 된 것이 모이면 성향 하나가 드러난다. (seeNature)
//            그때부터 아이에게 맞춰 말하는 집이 되어 공부도 조금 더 잘되고 사이도 덜 벌어진다.
//
// 단서는 clues-a.js … clues-e.js 가 clueBook 에 넣는다.
//   { mark, like, st, t, say, if, place, who, face, run, emote, light }
//   mark  보기의 방식(tastes 의 이름) 또는 '좋아하는것'
//   like  1 이면 좋아하는 아이에게, -1 이면 싫어하는 아이에게 나온다. '좋아하는것'은 0~5(국어 수학 영어 사회 과학 표현)
//   st    나올 수 있는 때 [0 초등, 1 중학교, 2 고등학교, 3 재수]
//   t     흐르는 줄. 부모가 아닌 사람이나 다른 일에 아이가 어떻게 했는지 본 대로 적는다.
//   say   고르는 화면에 다시 떠오르는 짧은 한 문장
const clueBook = []

// 성향 일곱 가지. is 는 어느 쪽 아이인지, marks 는 이 성향에서 갈리는 방식, fits 는 이 성향에서 갈리는 공부 방법이다.
const natures = [
  { key: 'people', ask: '힘은 어디서 나나', is: (s) => s.temper.social, marks: ['함께', '나서기'], fits: ['academy', 'tutor', 'study'] },
  { key: 'heart', ask: '서운한 일이 오래 가나', is: (s) => s.temper.sensitive, marks: ['기다리기'], fits: [] },
  { key: 'drive', ask: '더 하라고 하면 어떻게 하나', is: (s) => driven(s.temper), marks: ['밀기', '쉬게'], fits: ['live'] },
  { key: 'order', ask: '미리 정해 두면 어떤가', is: (s) => s.temper.order, marks: ['규칙', '맡기기'], fits: ['self'] },
  { key: 'reason', ask: '무엇에 마음이 움직이나', is: (s) => s.temper.reason, marks: ['묻기', '웃기'], fits: ['online'] },
  { key: 'detail', ask: '고를 때 어떻게 하나', is: (s) => s.temper.detail, marks: ['정보', '돈', '아끼기'], fits: [] },
  { key: 'love', ask: '뭘 할 때 제일 신나나', is: (s) => s.affinity, marks: ['좋아하는것'], fits: [] },
]
// 드러난 성향의 이름과 뜻. clues-e.js 가 natureWords[key] = [아닌 쪽, 맞는 쪽] 으로 채운다. love 는 여섯 가지다.
//   { name: 여덟 자 안팎의 이름, line: 어떤 아이인지, tip: 앞으로 어떻게 하면 되는지 }
const natureWords = {
  people: [
    { name: '혼자 있어야 쉬는 아이', line: '{아이}은/는 혼자 있을 때 기운이 돌아온다.', tip: '혼자 있고 싶어 하면 방문을 열지 않는다.' },
    { name: '같이 있어야 힘나는 아이', line: '{아이}은/는 옆에 누가 있어야 기운이 난다.', tip: '공부할 때도 옆에 앉아 있거나 친구와 같이 하게 한다.' },
  ],
  heart: [
    { name: '금방 풀리는 아이', line: '{아이}은/는 다퉈도 금방 풀리고 먼저 말을 건다.', tip: '다그치지 말고 조금 기다린다.' },
    { name: '오래 담아 두는 아이', line: '{아이}은/는 서운한 말을 오래 기억한다.', tip: '말없이 두지 말고 화난 게 아니라고 먼저 말해 준다.' },
  ],
  drive: [
    { name: '재촉하면 멈추는 아이', line: '{아이}은/는 더 하라고 하면 하던 것도 그만둔다.', tip: '쉬게 해 주면 알아서 다시 앉는다.' },
    { name: '밀어주면 달리는 아이', line: '{아이}은/는 더 해 보라고 하면 신이 나서 한다.', tip: '목표를 조금 높게 잡아 준다.' },
  ],
  order: [
    { name: '그때그때 하는 아이', line: '{아이}은/는 시간표를 짜 주면 안 지키고, 맡겨 두면 한다.', tip: '정해 주지 말고 스스로 정하게 한다.' },
    { name: '정해 두면 잘하는 아이', line: '{아이}은/는 미리 정한 대로 할 때 마음이 편하다.', tip: '무엇을 언제 할지 같이 정해 둔다.' },
  ],
  reason: [
    { name: '마음이 먼저인 아이', line: '{아이}은/는 기분이 풀려야 말도 듣고 공부도 한다.', tip: '따지기 전에 웃게 해 준다.' },
    { name: '이유가 먼저인 아이', line: '{아이}은/는 왜 해야 하는지 알아야 움직인다.', tip: '시키기 전에 이유를 묻고 이유를 말해 준다.' },
  ],
  detail: [
    { name: '마음에 들면 바로 고르는 아이', line: '{아이}은/는 긴 설명을 지루해하고 마음에 드는 걸 바로 고른다.', tip: '자료를 다 보여 주지 말고 둘만 놓고 고르게 한다.' },
    { name: '하나하나 따져 보는 아이', line: '{아이}은/는 값과 차이를 다 비교해 보고 고른다.', tip: '알아본 것을 표로 보여 주면 잘 듣는다.' },
  ],
  love: [
    { name: '이야기를 좋아하는 아이', line: '{아이}은/는 책을 펴면 밥때를 잊는다.', tip: '' },
    { name: '문제 풀기를 좋아하는 아이', line: '{아이}은/는 어려운 문제가 풀릴 때 제일 신나 한다.', tip: '' },
    { name: '외국말을 좋아하는 아이', line: '{아이}은/는 외국 노래와 영화를 듣고 따라 할 때 제일 신나 한다.', tip: '' },
    { name: '사람 사는 얘기를 좋아하는 아이', line: '{아이}은/는 옛날 일과 뉴스 얘기를 할 때 말이 제일 많다.', tip: '' },
    { name: '왜 그런지 궁금한 아이', line: '{아이}은/는 뭐든 뜯어보고 왜 그런지 알아야 잠을 잔다.', tip: '' },
    { name: '만들고 그리는 걸 좋아하는 아이', line: '{아이}은/는 손으로 뭘 만들 때 제일 오래 앉아 있다.', tip: '' },
  ],
}
// 드러나는 날 흐르는 줄. 화면은 이 줄 밑에 성향의 이름표를 붙인다.
const natureSay = (s, key) => tell(s, natureWords[key][+natureOf(key).is(s)].line)
const natureOf = (key) => natures.find((n) => n.key === key)
const natureCard = (s, key) => {
  const w = natureWords[key][+natureOf(key).is(s)]
  return { key, name: w.name, line: tell(s, w.line), tip: tell(s, w.tip || '') }
}
// 알아낸 성향이 몇 가지인가. 배우는 힘과 스트레스, 아이와 내 사이를 셈할 때 쓴다.
const natureCount = (s) => Object.keys(s.natures || {}).length

// 어느 성향인지 얼마나 감이 왔나. 골라 봐서 알게 된 것은 둘, 눈으로 본 단서와 공부 방법은 하나로 센다. 다섯이면 드러난다.
const natureNeed = 5
function natureSense(s, n) {
  if (n.key === 'love') return (s.clues?.좋아하는것?.n || 0) * 2.5
  const seen = n.marks.map((m) => (s.known[m] ? 2 : 0) + (s.clues?.[m] ? 1 : 0))
  // 볼 데가 한 군데뿐인 성향(서운한 일이 오래 가나)은 그만큼 크게 친다.
  return sum(seen) * (n.marks.length > 1 ? 1 : 1.75) + n.fits.filter((k) => s.known['fit:' + k]).length
}
// 새로 드러난 성향 하나. 그 성향에서 갈리는 다른 방식도 이때 함께 알게 된다.
function seeNature(s) {
  const n = natures.find((n) => !s.natures?.[n.key] && natureSense(s, n) >= natureNeed)
  if (!n) return null
  ;(s.natures ||= {})[n.key] = s.turn
  for (const m of n.marks) if (tastes[m] && !s.known[m] && likes(s, m)) s.known[m] = likes(s, m)
  return natureCard(s, n.key)
}

// ── 기울기 ──
// 같은 일도 그런 아이에게 조금 더 자주 온다. 아예 안 오는 일은 없다.
// 말은 story/leans.js 의 두 표와 흐르는 줄, 계절 카드의 lean 칸에 적는다. 'social', '-social', 'love1' 처럼 하나나 둘이다.
const leanNature = { social: 'people', sensitive: 'heart', competitive: 'drive', resilient: 'drive', order: 'order', reason: 'reason', detail: 'detail' }
// 흐르는 줄은 때와 조건에 맞는 몫이 따로 더해져서 같은 세기로는 덜 느껴진다. 이야기보다 조금 세게 둔다.
const leanStory = [1.6, 0.7],
  leanLine = [1.8, 0.65],
  leanAffair = [1.35, 0.8]
// 아이마다 제일 두드러진 성향 둘. 씨앗에서 셈하므로 저장에 적지 않는다. 이 둘은 기울기가 조금 더 세게 듣는다.
const boldNatures = (s) =>
  natures
    .map((n) => [n.key, randomAt(s.seed, 'born/bold/' + n.key)])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([key]) => key)
// 이 말이 이 아이에게 맞으면 1보다 크고, 반대면 1보다 작다. 빈 말은 1이다.
function leanOf(s, words, [up, down] = leanStory) {
  if (!words) return 1
  const bold = boldNatures(s),
    list = words.split(' '),
    loves = list.filter((w) => w.startsWith('love')),
    // 하나로는 두 배를 넘지 않는다.
    push = (n, key) => Math.min(2, n ** (bold.includes(key) ? 1.35 : 1))
  let n = 1
  for (const w of list) {
    if (loves.includes(w)) continue
    const key = w.replace('-', '')
    n *= push(!!s.temper[key] === !w.startsWith('-') ? up : down, leanNature[key])
  }
  // 좋아하는 것은 여섯 가운데 하나라 반대쪽이 없다. 둘을 적으면 하나만 맞아도 맞는 것이고, 안 맞는 다섯은 아주 조금만 덜 온다.
  if (loves.length) n *= loves.includes('love' + s.affinity) ? push(up, 'love') : down ** 0.35
  return limit(n, 0.5, 2.2)
}

// 이 이야기에서 아이마다 갈리는 방식들
const marksIn = (s, e) => [...new Set(e.pick.filter((p) => childCares(s, e, p) && likes(s, p.mark)).map((p) => p.mark))]
const clueGap = [1, 2, 3, 3]
const blankLine = { act: 'clue', out: null, day: null, key: '', place: 'living', who: 'child', face: '', run: 'walk', emote: '', light: '', moved: [] }
// 단서 한 줄. 이번 달에 곧 올 이야기에서 쓸 단서가 먼저고, 없으면 몇 달에 한 번 아직 모르는 것을 보여 준다.
function clueLine(s, soonOnly = false) {
  if (!clueBook.length || s.hush > 0 || s.clueAt === s.turn || awayNow(s) || finished(s)) return null
  // 이미 알 만큼 겪은 집(3.0부터 하던 집이나 공부 방법으로 알게 된 집)은 조용한 주에 성향이 드러난다.
  const late = soonOnly ? null : seeNature(s)
  if (late) return { ...blankLine, text: natureSay(s, late.key), nature: late, moved: applyEffects(s, natureGift) }
  const clues = (s.clues ||= {}),
    open = (m) => (m === '좋아하는것' ? !s.natures?.love : !s.known[m]) && (clues[m]?.n || 0) < 2 && s.turn - (clues[m]?.turn ?? -99) >= 5
  const soon = s.queue
    .filter((q) => q.kind === 'story' && (q.week ?? 0) > s.week)
    .flatMap((q) => (storyOf(q.id) ? marksIn(s, storyOf(q.id)) : []))
    .filter((m) => open(m) && !clues[m])
  let mark = soon.length ? pickOne(s, 'clue/soon', soon) : null
  if (!mark) {
    if (soonOnly || s.turn - (s.clueAt ?? s.turn - 9) < clueGap[stage(s)] || roll(s, 'clue/' + s.week) > 0.6) return null
    const rest = [...Object.keys(tastes), '좋아하는것'].filter((m) => open(m) && (m === '좋아하는것' || likes(s, m)))
    if (!rest.length) return null
    mark = pickOne(s, 'clue/any', rest)
  }
  const like = mark === '좋아하는것' ? s.affinity : likes(s, mark),
    told = (s.cluesTold ||= []),
    // 큰일이 벌어진 동안에는 그 사람이 나오는 단서와 신난 단서를 미뤄 둔다. 흐르는 줄을 고를 때와 같다.
    mutes = affairMutes(s),
    heavy = affairHeavy(s)
  const rows = clueBook
    .map((r, i) => [r, i])
    .filter(([r, i]) => r.mark === mark && r.like === like && r.st.includes(stage(s)) && !told.includes(i) && !(heavy && sunny(r)) && !mutes.some((m) => m.test(r.t)) && !amiss(s, r.t) && (!r.if || r.if(s)))
  if (!rows.length) return null
  const [r, i] = pickOne(s, 'clue/row', rows)
  told.push(i)
  s.clueAt = s.turn
  clues[mark] = { n: (clues[mark]?.n || 0) + 1, turn: s.turn, say: tell(s, r.say) }
  const line = {
    ...blankLine,
    clue: mark,
    text: tell(s, r.t),
    place: (s.area === 5 && seaside[r.place]) || r.place || '',
    who: (on(s, 'separate') && alone[r.who]) || r.who || 'child',
    face: r.face || '',
    run: r.run || 'walk',
    emote: r.emote || '',
    light: r.light || '',
  }
  // 좋아하는 것은 고를 일 없이 보기만 해도 안다. 두 번 보면 드러난다.
  const found = seeNature(s)
  if (found) {
    line.nature = found
    line.moved = applyEffects(s, natureGift)
  }
  return line
}
// 성향 하나가 드러난 날. 아이도 부모가 자기를 안다는 걸 느낀다.
const natureGift = '신뢰+3 의욕+3'
// 고르는 화면에 떠오르는 일. 아직 골라 보지 않은 방식 가운데 제일 최근에 본 단서다.
function hintOf(s, e) {
  const [mark] = marksIn(s, e)
    .filter((m) => !s.known[m] && s.clues?.[m] && ((s.clues[m].on || []).length < 2 || s.clues[m].on.includes(e.id)))
    .sort((a, b) => s.clues[b].turn - s.clues[a].turn)
  if (!mark) return null
  // 같은 일이 몇 년 내내 떠오르면 뜻 모를 말이 된다. 한 가지는 이야기 두 편에서만 떠올린다.
  const on = (s.clues[mark].on ||= [])
  if (!on.includes(e.id) && on.length >= 2) return null
  if (!on.includes(e.id)) on.push(e.id)
  return { mark, text: s.clues[mark].say, ago: s.turn - s.clues[mark].turn }
}
