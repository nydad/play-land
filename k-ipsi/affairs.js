'use strict'
// 앞일과 뒷일을 잇는다. 세 가지가 여기 산다.
//   이어지는 일(affairs)  따돌림, 숨긴 빚처럼 몇 달을 끄는 큰일. 세기(heat 0~100)가 있고, 한 번에 하나만 벌어진다.
//   내리막(slides)        사이나 의욕이 선 아래로 내려가면 챙길 때까지 매주 더 내려간다.
//   그 뒤(afterBook)      고른 일이 몇 주 뒤 흐르는 한 줄로 돌아온다.
// 글은 affairs-a ~ d.js 와 after-a ~ c.js 에 있다. 셈은 course.js 의 weekTick 과 calendar.js 의 choose 가 부른다.
//
// affairs[이름] = {
//   name     화면에 붙는 이름표(열두 글자 안쪽)          who   child · me · couple. 누구에게 벌어진 일인가
//   open     첫 이야기의 id. at 이 적힌 이야기면 그달에 저절로 오고, 아니면 when 이 참인 주에 온다
//   when     (s) => 시작해도 되는 주인가                odds  이 집에 올 확률. 숫자나 (s) => 숫자
//   heat     시작할 때의 세기                          creep 내버려 두면 한 주에 오르는 세기
//   push     세기가 100일 때 마음과 몸이 어디로 기우는가. 세기만큼 줄여서 매주 민다
//   help     { role: [...], dir: [...] } 이 가운데 하나를 하고 있으면 매주 식는다
//   aid      무엇을 하면 잦아드나(해요체 한 문장)         why   시작한 주에 내레이션으로 붙는 한두 문장
//   say      { hot, mid, ease } 겪는 사람의 말풍선
//   lines    [{ when: 'hot' | 'mid' | 'ease', t, place, who, face, run, emote, light, fx, if }]
//   beats    [{ id, after: 앞 이야기 뒤로 몇 주, if: (s, a) => 올까 }]
//   good · bad  잘 넘긴 끝과 못 막은 끝의 이야기 id       min · max  아무리 빨라도, 아무리 끌어도 몇 주
//   later    { good: [id, 몇 달 뒤], bad: [id, 몇 달 뒤] }
//   letter   { good, bad } 졸업 편지에 들어가는 한 문장
// }
// 이야기의 보기에는 heat: -14 처럼 세기를 얼마나 움직이는지 적는다. 일이 틀어졌을 때 다르면 risk 안에 따로 적는다.
const affairs = {}
const affairStories = []
const afterBook = {}
const affairOf = (s) => (s.affair && affairs[s.affair.id]) || null
const affairPhase = (s) => (s.affair.heat >= 60 ? 'hot' : s.affair.heat >= 30 ? 'mid' : 'ease')
// 무거운 일이 한창인 집에는 신난 줄과 반가운 고비가 끼어들지 않는다.
const affairHeavy = (s) => !!affairOf(s) && s.affair.heat >= 42
const affairHelp = (s) => {
  const help = affairOf(s)?.help
  return help ? +(help.role || []).includes(s.role) + +(help.dir || []).includes(s.dir) : 0
}
const affairPush = (s, key) => ((affairOf(s)?.push?.[key] || 0) * (s.affair?.heat || 0)) / 100
const affairByOpen = (id) => Object.keys(affairs).find((k) => affairs[k].open === id) || ''
// 벌써 한 가지 일이 벌어진 집에 다른 큰일을 또 열지 않는다. 한 번 겪은 일도 다시 오지 않는다.
const affairShut = (s, id) => {
  const k = affairByOpen(id)
  return !!k && (!!s.affair || s.affairs?.[k] != null)
}
const affairEnds = (e) => [e.good, e.bad]
// 아무 일도 없는 집에서 새 일이 시작될 때
function startAffair(s) {
  if (s.sat || weekNo(s) - (s.affairEnd ?? -99) < 14 || s.week > 2 || examWeek(s) === s.week) return
  if (s.queue.some((q) => q.kind !== 'season' && q.week === s.week)) return
  for (const [id, e] of Object.entries(affairs)) {
    if (!e.when || s.affairs?.[id] != null || !storyOf(e.open)) continue
    if (roll(s, 'affair/' + id, 0) >= (typeof e.odds === 'function' ? e.odds(s) : (e.odds ?? 1)) || !e.when(s)) continue
    s.queue.unshift({ kind: 'story', id: e.open, week: s.week, affair: true })
    return
  }
}
// 한 주가 지날 때마다 부른다. 세기를 옮기고, 때가 된 다음 이야기를 줄에 세운다.
function affairWeek(s) {
  if (!s.affair) return startAffair(s)
  const a = s.affair,
    e = affairOf(s)
  // 대학에 가거나 글이 없어진 일은 접는다.
  if (!e || s.sat) return closeAffair(s, 'gone')
  const now = weekNo(s),
    weeks = now - a.from
  a.heat = limit(a.heat + (e.creep ?? 1) - affairHelp(s) * 2.3)
  a.peak = Math.max(a.peak, a.heat)
  // 끝 이야기를 줄에 세웠으면 고를 때까지 기다린다. 줄에서 사라졌으면 다시 부른다.
  if (s.queue.some((q) => q.affair) || awayNow(s)) return
  if (s.queue.some((q) => q.kind !== 'season' && q.week === s.week) || examWeek(s) === s.week) return
  const call = (id) => {
    if (!storyOf(id) || s.seen[id] != null) return false
    s.queue.unshift({ kind: 'story', id, week: s.week, affair: true, from: a.told })
    if (s.stops?.length) s.stops[s.stops.length - 1]++
    return true
  }
  const ending = weeks < (e.min ?? 8) ? '' : a.heat <= 12 ? 'good' : a.heat >= 92 ? 'bad' : weeks >= (e.max ?? 28) ? (a.heat < 46 ? 'good' : 'bad') : ''
  if (ending && now - a.last > 1) {
    a.ending = ending
    if (!call(e[ending])) closeAffair(s, ending)
    return
  }
  while (e.beats?.[a.step]) {
    const beat = e.beats[a.step]
    if (now - a.last < beat.after) return
    a.step++
    if ((!beat.if || beat.if(s, a)) && fits(s, storyOf(beat.id) || {}) && call(beat.id)) return
  }
}
function closeAffair(s, how) {
  const id = s.affair?.id,
    e = affairs[id]
  s.affair = null
  s.affairEnd = weekNo(s)
  ;(s.affairs ||= {})[id] = how
  if (!e || how === 'gone') return
  const [next, months] = e.later?.[how] || []
  if (next && storyOf(next)) s.due.push({ turn: s.turn + months, id: next, from: { title: e.name, say: '', turn: s.turn } })
}
// 이야기 하나를 고른 뒤에 부른다. 큰일을 열고, 세기를 옮기고, 끝을 닫는다. 화면이 보여 줄 앞뒤 세기를 돌려준다.
function affairChoice(s, e, r, title, say) {
  const told = { title, say, turn: s.turn }
  const id = affairByOpen(e.id)
  if (id && !s.affair && s.affairs?.[id] == null) {
    const heat = limit(affairs[id].heat + (r.heat || 0), 20, 88)
    s.affair = { id, from: weekNo(s), last: weekNo(s), heat, peak: heat, step: 0, told }
    // 터진 날의 충격. 앞으로 매주 밀 방향으로 한 걸음 먼저 간다. 무엇을 골랐든 없던 일이 되지는 않는다.
    const blow = Object.entries(affairs[id].push || {})
      .map(([key, n]) => [key, Math.round((n * heat) / 100 / 4)])
      .filter(([, n]) => Math.abs(n) > 1)
    const shock = applyEffects(s, blow.map(([key, n]) => key + (n > 0 ? '+' : '') + n).join(' '))
    return { name: affairs[id].name, was: null, now: Math.round(heat), aid: tell(s, affairs[id].aid || ''), shock }
  }
  const a = s.affair,
    def = affairOf(s)
  if (!def) return null
  if (affairEnds(def).includes(e.id)) {
    const how = e.id === def.good ? 'good' : 'bad'
    closeAffair(s, how)
    return { name: def.name, was: Math.round(a.heat), now: how === 'good' ? 0 : Math.round(a.heat), over: how }
  }
  if (!r.heat) return null
  const was = Math.round(a.heat)
  a.heat = limit(a.heat + r.heat)
  a.last = weekNo(s)
  a.told = told
  return { name: def.name, was, now: Math.round(a.heat) }
}
// 흐르는 화면과 가족 판에 붙는 이름표
const heatWords = { hot: '지금이 제일 힘들어요', mid: '아직 안 끝났어요', ease: '조금씩 잦아들어요' }
function affairNote(s, flowing = false) {
  const e = affairOf(s)
  if (!e) return null
  const phase = affairPhase(s)
  return {
    id: s.affair.id,
    name: tell(s, e.name),
    who: e.who,
    heat: Math.round(s.affair.heat),
    // 흐르는 화면은 한 주를 셈한 뒤에 그려진다. 그 주는 아직 지나간 주가 아니다.
    weeks: Math.max(1, weekNo(s) - s.affair.from + (flowing ? 0 : 1)),
    phase,
    word: heatWords[phase],
    aid: tell(s, e.aid || ''),
    help: e.help || {},
    helped: affairHelp(s) > 0,
  }
}
function affairSays(s, who) {
  const e = affairOf(s)
  if (!e || who !== (e.who === 'couple' ? ['me', 'partner'][s.week % 2] : e.who)) return ''
  const list = e.say?.[affairPhase(s)] || []
  return list.length ? list[Math.floor(roll(s, 'affair/say') * list.length)] : ''
}

// ── 내리막 ──
// key 가 edge 아래로 내려가면 시작한다. 챙기지 않으면 한 주에 drop 씩 내려가고, 깊을수록 빨라진다.
// role · dir 을 고르고 있거나, 고른 일로 그 수치가 크게 오르면(그 뒤 여섯 주) 멈춘다. safe 를 넘으면 끝난다.
// 한 줄마다 t 는 벌어진 일, why 는 그 밑에 붙는 내레이션이다. {값}은 지금 수치다.
const slides = {
  couple: {
    key: '부부',
    edge: 45,
    safe: 54,
    drop: 0.6,
    role: ['us'],
    if: (s) => !on(s, 'separate'),
    start: [
      { t: '오늘 {짝}과/와 나눈 말을 세어 봤다. “밥은?” “먹었어.” “{아이}은/는?” “자.” 네 마디였다.', place: 'kitchenNight', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
      { t: '{짝}이/가 식탁에 앉았는데 내가 빨래를 개러 일어났다. 갤 빨래는 세 장이었다.', place: 'kitchen', who: 'couple', face: 'quiet', run: 'walk' },
    ],
    startWhy: '부부 사이가 45 아래로 내려갔다(지금 {값}). 여기부터는 가만히 두면 매달 두세 점씩 더 멀어진다. ‘우리 둘을 챙긴다’를 고르거나, 이야기에서 부부 사이가 좋아지는 쪽을 고르면 멈춘다.',
    more: [
      { t: '{짝}이/가 회사 회식이라고 했다. 달력에는 다음 주라고 적혀 있다. 묻지 않았고, {짝}도 말하지 않았다.', place: 'door', who: 'me', face: 'quiet', run: 'rest', light: 'night', if: (s) => !on(s, 'jobless') },
      { t: '{짝}한테 할 말을 {아이}한테 시켰다. “{다른부모}한테 밥 먹으라고 해.” {짝}은/는 바로 옆방에 있었다.', place: 'dinner', who: 'family', face: 'uneasy', run: 'talk' },
      { t: '텔레비전 소리만 난다. 광고가 다 끝날 때까지 {짝}도 나도 채널을 안 돌렸다.', place: 'living', who: 'couple', face: 'quiet', run: 'rest', light: 'night' },
      { t: '{짝}이/가 자기 셔츠만 다렸다. 예전에는 내 것까지 다려 놓고 생색을 냈다. 그 생색이 그립다.', place: 'living', who: 'partner', face: 'quiet', run: 'rest' },
      { t: '장을 따로 봐 왔다. 두부가 네 모다. 둘 다 아무 말 없이 냉장고에 넣었다.', place: 'kitchen', who: 'couple', face: 'quiet', run: 'walk' },
    ],
    moreWhy: '먼저 말을 거는 사람이 없어서 이번 달에도 더 멀어졌다. 부부 사이 {값}.',
    deep: [
      { t: '{짝}이/가 거실에서 잔 지 일주일째다. 허리가 아파서 그런다고 한다. 소파가 침대보다 짧다.', place: 'living', who: 'partnerOnly', face: 'quiet', run: 'sleep', light: 'night' },
    ],
    deepWhy: '부부 사이가 30 아래다(지금 {값}). 이제는 더 빨리 멀어지고, 큰 싸움이나 별거로 번질 수 있다. {아이}도 집 공기를 읽고 스트레스를 받는다.',
    hold: [
      { t: '토요일 아침에 {짝}한테 커피를 한 잔 더 내려 줬다. “웬일이야.” “남아서.” 안 남았다.', place: 'kitchen', who: 'couple', face: 'home', run: 'rest' },
    ],
    holdWhy: '더 멀어지던 것은 멈췄다(지금 {값}). 이대로 챙기면 조금씩 가까워진다.',
    over: [
      { t: '{짝}이/가 자기 전에 회사 얘기를 했다. 부장님 흉이었다. 둘이 이불 속에서 십 분을 웃었다. 오랜만이다.', place: 'living', who: 'couple', face: 'giggle', run: 'talk', light: 'night' },
    ],
    overWhy: '부부 사이가 {값}까지 올라왔다. 이제 가만히 있어도 저절로 멀어지지는 않는다.',
  },
  bond: {
    key: '신뢰',
    edge: 40,
    safe: 49,
    drop: 0.55,
    role: ['near'],
    dir: ['like'],
    start: [
      { t: '{아이}한테 오늘 어땠냐고 물었다. “그냥.” 어제도, 그저께도 “그냥”이었다.', place: 'door', who: 'me', face: 'quiet', run: 'walk' },
    ],
    startWhy: '{아이}이랑/랑 나 사이가 40 아래로 내려갔다(지금 {값}). 여기부터는 가만히 두면 매주 조금씩 더 멀어지고, 무슨 일이 생겨도 나한테 말하지 않는다. ‘아이 옆에 있어 준다’나 ‘좋아하는 걸 밀어준다’를 고르면 멈춘다.',
    more: [
      { t: '{아이}이/가 학교 준비물 얘기를 {짝}한테만 했다. 나는 다음 날 식탁에 놓인 영수증을 보고 알았다.', place: 'kitchen', who: 'me', face: 'quiet', run: 'rest', if: (s) => !on(s, 'separate') },
      { t: '{아이} 방문을 두드렸다. 음악 소리가 줄었다. 문은 안 열리고 “왜”만 나왔다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
      { t: '{아이} 카톡 사진이 바뀌었다. 어디냐고 문자를 보냈다. 읽었다는 표시만 떴다.', place: 'chat', who: 'meOnly', face: 'uneasy', run: 'phone' },
      { t: '담임 선생님이 {아이}이/가 요즘 이를 닦다가 피가 난다더라고 하셨다. 나는 몰랐다.', place: 'counsel', who: 'teacherMe', face: 'uneasy', run: 'talk', if: (s) => year(s) < 10 },
    ],
    moreWhy: '{아이}이/가 나한테 말을 안 하는 채로 한 달이 또 갔다. {아이}이랑/랑 나 사이 {값}.',
    deep: [
      { t: '{아이}이/가 밥을 방으로 들고 들어갔다. 그릇은 밤에 문 앞에 나와 있었다. 깨끗이 비운 것만 봤다.', place: 'shutDoor', who: 'meOnly', face: 'quiet', run: 'rest', light: 'night' },
    ],
    deepWhy: '{아이}이랑/랑 나 사이가 28 아래다(지금 {값}). 이제 학원을 빠지거나 거짓말을 해도 내가 먼저 알기 어렵다.',
    hold: [
      { t: '학원 앞에 차를 대고 기다렸다. {아이}이/가 뒷자리에 탔다. 라디오만 들으며 왔다. 내리면서 “내일도 와?” 했다.', place: 'carFront', who: 'me', face: 'quiet', run: 'ride', light: 'night' },
    ],
    holdWhy: '더 멀어지던 것은 멈췄다(지금 {값}). 아이가 마음을 여는 데는 멀어질 때보다 오래 걸린다.',
    over: [
      { t: '{아이}이/가 묻지도 않았는데 급식 얘기를 했다. 돈가스가 얇았다고 한다. 나는 국을 두 번 데우면서 다 들었다.', place: 'dinner', who: 'me', face: 'home', run: 'talk' },
    ],
    overWhy: '{아이}이랑/랑 나 사이가 {값}까지 올라왔다. 이제 저절로 멀어지지는 않는다.',
  },
  will: {
    key: '열정',
    edge: 34,
    safe: 45,
    drop: 0.55,
    dir: ['like', 'easy'],
    if: (s) => !finished(s),
    start: [
      { t: '{아이}이/가 책을 펴 놓고 삼십 분째 같은 쪽이다. “모르는 거야?” “아니. 하기 싫은 거야.”', place: 'desk', who: 'child', face: 'sleepy', run: 'doze' },
    ],
    startWhy: '{아이} 의욕이 34 아래로 내려갔다(지금 {값}). 여기부터는 다그칠수록 매주 더 내려가고, 학원에 보내도 머리에 남는 것이 적다. ‘좋아하는 걸 밀어준다’나 ‘쉬엄쉬엄 간다’를 고르면 멈춘다.',
    more: [
      { t: '{아이} 문제집에 낙서가 늘었다. 답 칸마다 물고기가 한 마리씩 있다. 채점은 할 수가 없었다.', place: 'paper', who: 'child', face: 'quiet', run: 'rest' },
      { t: '알람이 세 번 울렸다. {아이}은/는 세 번 다 껐다. 네 번째는 나였다.', place: 'room', who: 'me', face: 'sleepy', run: 'sleep', light: 'dusk' },
      { t: '“내가 이걸 왜 해야 돼?” {아이}이/가 물었다. 대답을 준비해 둔 줄 알았는데 막상 나오지 않았다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'talk', light: 'night' },
    ],
    moreWhy: '앉아는 있는데 하고 싶은 마음이 더 줄었다. {아이} 의욕 {값}.',
    deep: [
      { t: '{아이}이/가 책가방을 사흘째 같은 자리에 뒀다. 지퍼도 안 열었다. 안에서 바나나 냄새가 났다.', place: 'room', who: 'child', face: 'quiet', run: 'rest' },
    ],
    deepWhy: '{아이} 의욕이 22 아래다(지금 {값}). 이대로 두면 공부를 아예 손에서 놓을 수 있다.',
    hold: [
      { t: '{아이}한테 요즘 뭐가 제일 재밌냐고 물었다. 한참 있다가 노래 제목 하나를 말했다. 둘이 세 번 들었다.', place: 'room', who: 'me', face: 'home', run: 'rest' },
    ],
    holdWhy: '더 내려가던 것은 멈췄다(지금 {값}). 재미가 돌아오면 공부도 뒤따라온다.',
    over: [
      { t: '{아이}이/가 시키지도 않았는데 지우개 가루를 치우고 새 공책을 폈다. 첫 줄에 날짜를 썼다.', place: 'desk', who: 'child', face: 'focus', run: 'write' },
    ],
    overWhy: '{아이} 의욕이 {값}까지 올라왔다. 이제 저절로 내려가지는 않는다.',
  },
}
const slideDeep = { couple: 30, bond: 28, will: 22 }
const slideHeld = (s, id) =>
  !!slides[id].role?.includes(s.role) || !!slides[id].dir?.includes(s.dir) || (s.slides?.[id]?.care ?? -1) >= weekNo(s)
const slideByKey = { 부부: 'couple', 신뢰: 'bond', 열정: 'will' }
// 내리막인 수치는 제자리로 돌아가지 않고 매주 drop 씩 내려간다. 한 달 챙긴 동안에는 그 자리에서 버틴다.
function slideAim(s, key, aim, speed) {
  const id = slideByKey[key],
    e = slides[id]
  if (!s.slides?.[id] || (e.if && !e.if(s))) return aim
  if (slideHeld(s, id)) return Math.max(aim, s[key] + (e.role?.includes(s.role) || e.dir?.includes(s.dir) ? 0.35 / speed : 0))
  // 바닥에 가까울수록 더 잃을 것이 없어 느려진다.
  if (s[key] <= 14) return Math.max(aim, s[key])
  return s[key] - (e.drop + (s[key] < slideDeep[id] ? 0.25 : 0)) / speed
}
// 고른 일로 그 수치가 꽤 올랐으면 여섯 주는 멈춘다.
function slideCare(s, moved) {
  for (const [key, n] of moved) {
    const st = s.slides?.[slideByKey[key]]
    if (st && n >= 5) st.care = weekNo(s) + 6
  }
}
const sceneLine = (s, act, r, more) => ({
  act,
  text: tell(s, r.t),
  out: null,
  day: null,
  key: '',
  place: (s.area === 5 && seaside[r.place]) || r.place || 'living',
  who: r.who || 'child',
  face: r.face || '',
  run: r.run || 'walk',
  emote: r.emote || '',
  light: r.light || '',
  moved: r.fx ? applyEffects(s, r.fx) : [],
  ...more,
})
// 내리막이 시작되고, 깊어지고, 멈추고, 끝난 주에 한 줄씩. 사이사이에는 네댓 주에 한 번만 나온다.
function slideLine(s) {
  if (s.turn < START + 2) return null
  for (const [id, e] of Object.entries(slides)) {
    const now = s[e.key],
      st = s.slides?.[id],
      tale = (kind, tone) => {
        const list = e[kind].filter((r) => !r.if || r.if(s)),
          n = (s.count['slide/' + id + kind] = (s.count['slide/' + id + kind] || 0) + 1)
        if (s.slides[id]) s.slides[id].told = weekNo(s)
        s.whyAt = weekNo(s)
        return sceneLine(s, 'slide', list[(n - 1) % list.length], {
          why: tell(s, e[kind + 'Why'], { 값: Math.round(now) }),
          whyTone: tone,
          slide: { id, key: e.key, kind },
        })
      }
    if (e.if && !e.if(s)) continue
    if (!st) {
      if (Math.round(now) >= e.edge) continue
      ;(s.slides ||= {})[id] = { from: weekNo(s), held: slideHeld(s, id) }
      return tale('start', 'bad')
    }
    if (now >= e.safe) {
      const line = tale('over', 'good')
      delete s.slides[id]
      return line
    }
    const held = slideHeld(s, id)
    if (held && !st.held && weekNo(s) > st.from) {
      st.held = true
      return tale('hold', 'good')
    }
    st.held = held
    if (Math.round(now) < slideDeep[id] && !st.deep) {
      st.deep = true
      return tale('deep', 'bad')
    }
    // 내레이션이 한 달에 여러 번 붙지 않게 사이를 띄운다.
    if (!held && weekNo(s) - (st.told ?? st.from) >= 6 && weekNo(s) - (s.whyAt ?? -9) >= 3) return tale('more', 'bad')
  }
  return null
}
// 가족 판이 하트 옆에 붙이는 표시: 'down' 내려가는 중, 'held' 멈춘 중
const slideMark = (s, key) => {
  const id = slideByKey[key]
  return s.slides?.[id] && !(slides[id].if && !slides[id].if(s)) ? (slideHeld(s, id) ? 'held' : 'down') : ''
}

// 지금 이 집이 챙겨야 할 것. 벌어진 큰일, 내리막, 힘든 철 순서로 많아야 둘. 계절 화면과 냉장고 쪽지가 읽는다.
const slideTalk = {
  couple: ['멀어지는 우리 둘', '부부 사이가 매주 더 멀어지고 있어요. ‘우리 둘을 챙긴다’를 고르면 멈춰요.', '우리 둘을 챙기면 멈춰요', 'me'],
  bond: ['말이 없어진 {아이}', '{아이}이랑/랑 나 사이가 매주 더 멀어지고 있어요. ‘아이 옆에 있어 준다’나 ‘좋아하는 걸 밀어준다’를 고르면 멈춰요.', '옆에 있어 주거나 좋아하는 걸 밀어주면 멈춰요', 'child'],
  will: ['하기 싫어진 {아이}', '{아이} 의욕이 매주 더 내려가고 있어요. ‘좋아하는 걸 밀어준다’나 ‘쉬엄쉬엄 간다’를 고르면 멈춰요.', '좋아하는 걸 밀어주거나 쉬엄쉬엄 가면 멈춰요', 'child'],
}
function troublesOf(s) {
  const list = [],
    a = affairNote(s)
  if (a) list.push({ ...a, kind: 'affair', tip: a.aid, state: 'on', fresh: a.weeks < 5 })
  for (const id of ['couple', 'bond', 'will'])
    if (s.slides?.[id] && !(slides[id].if && !slides[id].if(s))) {
      const [name, aid, tip, who] = slideTalk[id].map((t) => tell(s, t))
      list.push({ id, kind: 'slide', who, name, aid, tip, state: 'on', help: { role: slides[id].role || [], dir: slides[id].dir || [] } })
    }
  const spell = spellNote(s)
  if (spell?.state === 'on') list.push({ ...spell, kind: 'spell' })
  return list.slice(0, 2)
}

// ── 처음 선을 넘은 수치 ──
// 흐르는 줄 밑에 내레이션으로 한 번 알려 준다. 한 해 반이 지나면 다시 알려 줄 수 있다.
const edgeNotes = [
  ['피로', (s) => s.피로 >= 62 && !finished(s), '{아이} 피곤함이 62를 넘었다. 여기부터는 학원에서 배운 것을 절반쯤 흘려듣는다. 쉬는 저녁을 하루 넣으면 내려간다.'],
  ['스트레스', (s) => s.스트레스 >= 64 && !finished(s), '{아이} 스트레스가 64를 넘었다. 여기부터는 학원을 빠지거나 문을 잠그는 날이 생긴다. 노는 저녁이나 가족 저녁이 약이 된다.'],
  ['친구', (s) => s.친구 < 32 && !finished(s), '{아이} 친구 사이가 32 아래로 내려갔다. 학교에서 기댈 사람이 없으면 작은 일에도 크게 다친다. 친구랑 노는 저녁을 하루 넣어 볼 만하다.'],
  ['체력', (s) => s.체력 < 32, '내 체력이 32 아래로 내려갔다. 여기부터는 별일 아닌 말에도 짜증이 먼저 나온다. ‘우리 둘을 챙긴다’를 고르면 가장 빨리 돌아온다.'],
  ['현금', (s) => s.현금 < 0, '통장이 마이너스로 내려갔다. 돈 때문에 싸우는 날이 늘어서 부부 사이도 같이 내려간다.'],
]
function edgeNote(s) {
  if (s.turn < START + 2 || weekNo(s) - (s.whyAt ?? -9) < 2) return ''
  for (const [key, past, text] of edgeNotes)
    if (past(s) && s.turn - (s.flags['edge_' + key] ?? -99) >= 18) {
      s.flags['edge_' + key] = s.turn
      s.whyAt = weekNo(s)
      return tell(s, text)
    }
  return ''
}

// ── 그 뒤 ──
// afterBook[이야기 id] = 보기마다 한 줄(없으면 null). w 는 몇 주 뒤인지(기본 두세 주), slip 은 일이 틀어졌을 때의 줄이다.
function afterChoice(s, e, i, slipped, title) {
  const row = afterBook[e.id]?.[i],
    r = slipped ? row?.slip : row
  if (!r) return
  ;(s.after ||= []).push({ id: e.id, i, slipped: slipped || undefined, at: weekNo(s) + (r.w || 2 + Math.floor(roll(s, 'after/' + e.id) * 2)), from: weekNo(s), title })
}
const agoWords = (weeks) =>
  weeks < 2 ? '지난주' : weeks < 4 ? ['두', '세'][weeks - 2] + ' 주 전' : weeks < 7 ? '한 달 전' : '얼마 전'
function afterLine(s) {
  if (!s.after?.length) return null
  const now = weekNo(s)
  s.after = s.after.filter((x) => now - x.at < 8)
  const heavy = s.hush > 0 || affairHeavy(s)
  for (const x of s.after) {
    if (x.at > now) continue
    const row = afterBook[x.id]?.[x.i],
      r = x.slipped ? row?.slip : row
    if (!r || (r.if && !r.if(s)) || (heavy && sunny(r))) continue
    if (on(s, 'separate') && /\{(짝|다른부모)\}|셋이|세 식구/.test(r.t)) continue
    s.after.splice(s.after.indexOf(x), 1)
    return sceneLine(s, 'after', r, { back: agoWords(now - x.from) + ', ' + x.title })
  }
  return null
}
// 큰일이 벌어지는 동안의 흐르는 한 줄. 두 주를 넘겨 잠잠하지 않게 한다.
function affairLine(s) {
  const e = affairOf(s),
    a = s.affair
  if (!e) return null
  const now = weekNo(s)
  if (now - (a.line ?? a.from - 1) < 2 && roll(s, 'affair/line/' + s.week) > 0.5) return null
  const phase = affairPhase(s)
  const pool = (e.lines || [])
    .map((r, i) => ({ r, i }))
    .filter(({ r, i }) => (r.when || 'mid') === phase && !(a.used || []).includes(i) && (!r.if || r.if(s)))
    .filter(({ r }) => !(on(s, 'separate') && /\{(짝|다른부모)\}|셋이|세 식구/.test(r.t)))
  if (!pool.length) return null
  const { r, i } = pool[Math.floor(roll(s, 'affair/pick/' + s.week) * pool.length)]
  ;(a.used ||= []).push(i)
  a.line = now
  const first = !a.why
  a.why = true
  if (first && e.why) s.whyAt = now
  return sceneLine(s, 'affair', r, { affair: true, ...(first && e.why ? { why: tell(s, e.why), whyTone: 'bad' } : {}) })
}

// ── 고른 일의 무게 ──
// 이야기에 적힌 마음과 사이의 수치는 이만큼 크게 움직인다. 잃는 쪽이 얻는 쪽보다 크다. 돈과 과목 실력은 적힌 그대로다.
const weightOf = { gain: 1.35, loss: 1.75 }
const heartKeys = new Set(['신뢰', '다른신뢰', '부부', '스트레스', '열정', '친구', '체력', '배우자', '예민', '피로', '집중', '성실', '자율'])
function heavier(text) {
  return readEffects(text)
    .map(([key, n]) => {
      if (!heartKeys.has(key) || !n) return key + (n < 0 ? n : '+' + n)
      const bad = badWhenHigh.includes(key) ? n > 0 : n < 0,
        real = Math.sign(n) * Math.max(1, Math.round(Math.abs(n) * (bad ? weightOf.loss : weightOf.gain)))
      return key + (real < 0 ? real : '+' + real)
    })
    .join(' ')
}
function weighStory(e) {
  for (const p of e.pick || []) {
    if (typeof p.fx === 'string') p.fx = heavier(p.fx)
    if (typeof p.risk?.fx === 'string') p.risk.fx = heavier(p.risk.fx)
  }
}
