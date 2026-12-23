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
//   wake     { good: [줄], bad: [줄] } 끝난 뒤 석 달 동안 서너 주에 하나씩 흐르는 줄. 모양은 lines 와 같다
//   scar     [이름, 한 문장] 못 막은 일이 한 해 동안 남기는 자리. 가족 판과 냉장고에 붙는다
//   away     이사해서 전학하면 오는 끝 이야기의 id
//   clash    이 일이 벌어지는 동안 오면 말이 안 되는 이야기의 id 들
//   season   { hot, mid, ease } 계절 화면의 첫 글. photo 여름 사진의 한마디, stage 가을 무대 신청서의 글
//   letter   { good, bad } 졸업 편지에 들어가는 한 문장
// }
// 이야기의 보기에는 heat: -14 처럼 세기를 얼마나 움직이는지 적는다. 일이 틀어졌을 때 다르면 risk 안에 따로 적는다.
const affairs = {}
const affairStories = []
const afterBook = {}
const affairOf = (s) => (s.affair && affairs[s.affair.id]) || null
const affairPhase = (s) => (s.affair.heat >= 60 ? 'hot' : s.affair.heat >= 30 ? 'mid' : 'ease')
// 못 막은 일은 한 해 동안 자리를 남긴다. 처음에는 세기 50만큼 밀고 달마다 약해진다.
const scarOf = (s) => (s.scar && s.turn < s.scar.until && affairs[s.scar.id]) || null
const scarHeat = (s) => (scarOf(s) ? (50 * (s.scar.until - s.turn)) / 12 : 0)
// 무거운 일이 한창이거나 막 못 막고 끝난 집에는 신난 줄과 반가운 고비가 끼어들지 않는다.
const affairHeavy = (s) => (affairOf(s) ? s.affair.heat >= 42 : !!scarOf(s) && weekNo(s) - (s.affairEnd ?? -99) < 8)
// 큰일이 이어지는 동안에는 말이 안 되는 이야기(clash)를 부르지 않는다.
// 한창일 때는 신난 이야기도, 아이가 겪는 일이면 친구랑 노는 이야기도 지나갈 때까지 기다린다.
const affairHushes = (s, e) => {
  const now = affairOf(s) || (affairHeavy(s) && scarOf(s))
  if (!now || e.must || affairStories.includes(e)) return false
  if (now.clash?.includes(e.id)) return true
  return affairHeavy(s) && !e.big && (sunny(e) || (now.who === 'child' && ['친구', '놀이', '사랑'].includes(e.topic)))
}
const affairHelp = (s) => {
  const help = affairOf(s)?.help
  return help ? +(help.role || []).includes(s.role) + +(help.dir || []).includes(s.dir) : 0
}
const affairPush = (s, key) => ((affairOf(s)?.push?.[key] || 0) * (s.affair?.heat || 0) + (scarOf(s)?.push?.[key] || 0) * scarHeat(s)) / 100
// 도움이 되는 카드를 하나라도 들고 있어야 더 커지지 않는다. 그래도 정말로 가라앉히는 것은 이야기에서 고른 일이다.
const affairCool = [0, 3, 3.9]
const affairByOpen = (id) => Object.keys(affairs).find((k) => affairs[k].open === id) || ''
// 벌써 한 가지 일이 벌어진 집에 다른 큰일을 또 열지 않는다. 한 번 겪은 일도 다시 오지 않는다.
const affairShut = (s, id) => {
  const k = affairByOpen(id)
  return !!k && (!!s.affair || s.affairs?.[k] != null)
}
const affairEnds = (e) => [e.good, e.bad, e.away]
// 아무 일도 없는 집에서 새 일이 시작될 때
function startAffair(s) {
  if (s.sat || weekNo(s) - (s.affairEnd ?? -99) < (early(s) ? 36 : 24) || s.week > 2 || examWeek(s) === s.week) return
  if (s.queue.some((q) => q.kind !== 'season' && q.week === s.week)) return
  for (const [id, e] of Object.entries(affairs)) {
    if (!e.when || s.affairs?.[id] != null || s.seen[e.open] != null || !storyOf(e.open)) continue
    if (roll(s, 'affair/' + id, 0) >= (typeof e.odds === 'function' ? e.odds(s) : (e.odds ?? 1)) || !e.when(s)) continue
    s.queue.unshift({ kind: 'story', id: e.open, week: s.week, affair: true })
    return
  }
}
// 달이 정해진 이야기(수학여행 준비물)는 한 달까지만 미룬다. 그보다 늦으면 철이 지난 얘기가 된다.
const staleBy = (e, turn) => !!e.at && turn > Math.max(...[e.at].flat().map(turnOf)) + 1
// 달을 열 때 잡아 둔 이야기라도 그사이 큰일이 커졌거나 막 못 막고 끝났으면 다음 달로 미룬다.
function hushQueue(s, now) {
  const shifted = s.queue.filter((q) => q.kind === 'story' && q.id !== now && !q.affair && !q.crisis && storyOf(q.id) && affairHushes(s, storyOf(q.id)))
  if (!shifted.length) return
  s.queue = s.queue.filter((q) => !shifted.includes(q))
  s.due.push(...shifted.filter((q) => !staleBy(storyOf(q.id), s.turn + 1)).map((q) => ({ id: q.id, turn: s.turn + 1, from: q.from })))
}
// 한 주가 지날 때마다 부른다. 세기를 옮기고, 때가 된 다음 이야기를 줄에 세운다.
function affairWeek(s) {
  if (!s.affair) {
    hushQueue(s)
    return startAffair(s)
  }
  const a = s.affair,
    e = affairOf(s)
  // 대학에 가거나 글이 없어진 일은 접는다.
  if (!e || s.sat) return closeAffair(s, 'gone')
  const now = weekNo(s),
    weeks = now - a.from
  a.heat = limit(a.heat + (e.creep ?? 1) - affairCool[affairHelp(s)])
  a.peak = Math.max(a.peak, a.heat)
  hushQueue(s)
  // 끝 이야기를 줄에 세웠으면 고를 때까지 기다린다. 줄에서 사라졌으면 다시 부른다.
  if (s.queue.some((q) => q.affair) || awayNow(s)) return
  // 끝낼 때가 지났으면 같은 주에 다른 일이 있어도 끝부터 본다.
  // 앞 이야기를 한 지 여섯 주가 넘었으면 다음 이야기도 더 미루지 않는다. 저절로 지나가는 작은 일은 바쁜 것으로 치지 않는다.
  const late = weeks >= (e.max ?? 28) || (a.over != null && now - a.over >= 2) || now - a.last >= 6,
    busy = s.queue.some((q) => q.kind !== 'season' && q.week === s.week && !passesBy(s, q))
  if ((busy && !late) || examWeek(s) === s.week) return
  const call = (id) => {
    if (!storyOf(id) || s.seen[id] != null) return false
    s.queue.unshift({ kind: 'story', id, week: s.week, affair: true, from: a.told })
    if (s.stops?.length) s.stops[s.stops.length - 1]++
    return true
  }
  if (a.moved) return call(e.away) ? undefined : closeAffair(s, 'moved')
  const told = a.step >= (e.beats || []).length,
    // 이야기를 다 했으면 한 달쯤 지켜보고 맺는다. 아무 일 없이 두 달을 끌지 않는다.
    done = told && now - a.last >= 4
  // 더 할 이야기가 없거나 다 가라앉았으면 정해 둔 때보다 일찍 맺는다.
  const ending = weeks < (e.min ?? 8) && !((a.heat <= 4 || done) && weeks >= 8) ? '' : a.heat <= 12 ? 'good' : a.heat >= 92 ? 'bad' : done || weeks >= (e.max ?? 28) ? (a.heat < 46 ? 'good' : 'bad') : ''
  if (ending) {
    a.over ??= now
    if (now - a.last < 2 || busy) if (!late) return
    a.ending = ending
    if (!call(e[ending])) closeAffair(s, ending)
    return
  }
  while (e.beats?.[a.step]) {
    const beat = e.beats[a.step]
    if (now - a.last < beat.after) return
    const story = storyOf(beat.id) || {},
      open = (z) => (!beat.if || beat.if(z, a)) && fits(z, story)
    // 방학이라 못 오는 학교 이야기는 버리지 않고 개학할 때까지 기다린다.
    if (!open(s) && (isVacation(s) || schoolOut(s)) && open({ ...s, turn: s.turn + { 7: 2, 8: 1, 1: 2, 2: 1 }[month(s)], week: 1 })) return
    a.step++
    if (open(s) && call(beat.id)) return
  }
}
// 이사해서 전학하면 그 학교의 일은 거기서 끝난다. 새 학교 첫 주의 이야기로 맺는다.
function affairMoved(s) {
  const e = affairOf(s)
  if (!e?.away) return
  s.affair.moved = true
  s.affair.heat = limit(s.affair.heat - 20)
  s.queue = s.queue.filter((q) => !q.affair)
}
// 2.0 에서 하던 집. 따돌림을 막 겪고 있었으면 이어지는 일로 옮기고, 오래전에 겪은 일은 다시 열지 않는다.
function adoptAffairs(s) {
  s.nearFrom = s.role === 'near' ? s.turn : null
  for (const [id, e] of Object.entries(affairs)) {
    const seen = s.seen?.[e.open]
    if (seen == null) continue
    if (id === 'left' && s.turn - seen < 6 && s.turn < 47) {
      const echo = (s.due || []).find((d) => d.id?.startsWith('a-left-'))?.from
      s.affair = { id, from: seen * 4 + 2, last: weekNo(s) - 1, heat: 55, peak: 55, step: 0, told: echo || { title: tell(s, storyOf(e.open)?.title || e.name), say: '', turn: seen } }
      s.due = (s.due || []).filter((d) => !d.id?.startsWith('a-left-'))
      s.queue = (s.queue || []).filter((q) => !q.id?.startsWith('a-left-'))
    } else s.affairs[id] = 'gone'
  }
}
function closeAffair(s, how) {
  const id = s.affair?.id,
    e = affairs[id]
  s.affair = null
  s.affairEnd = weekNo(s)
  ;(s.affairs ||= {})[id] = how
  if (!e || how === 'gone') return
  if (how === 'bad') s.scar = { id, from: s.turn, until: s.turn + 12 }
  if (e.wake?.[how]?.length) s.wake = { id, how, at: weekNo(s) + 2, used: 0 }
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
    hushQueue(s, e.id)
    const shock = applyEffects(s, blow.map(([key, n]) => key + (n > 0 ? '+' : '') + n).join(' '))
    return { name: affairs[id].name, was: null, now: Math.round(heat), aid: tell(s, affairs[id].aid || ''), shock }
  }
  const a = s.affair,
    def = affairOf(s)
  if (!def) return null
  if (affairEnds(def).includes(e.id)) {
    const how = e.id === def.good ? 'good' : e.id === def.away ? 'moved' : 'bad'
    closeAffair(s, how)
    hushQueue(s, e.id)
    return { name: def.name, was: Math.round(a.heat), now: how === 'bad' ? Math.round(a.heat) : 0, over: how }
  }
  if (!r.heat) return null
  const was = Math.round(a.heat)
  a.heat = limit(a.heat + r.heat)
  a.last = weekNo(s)
  a.told = told
  hushQueue(s, e.id)
  return { name: def.name, was, now: Math.round(a.heat), turn: Math.sign(r.heat) }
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
    // 흐르는 동안에는 벌써 한 주를 셈한 뒤다. 화면에 보이는 주는 그 앞 주다.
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
const slideDeep = { couple: 30, bond: 28, will: 22 }
const slideHeld = (s, id) =>
  !!slides[id].role?.includes(s.role) || !!slides[id].dir?.includes(s.dir) || (s.slides?.[id]?.care ?? -1) >= weekNo(s)
const slideByKey = { 부부: 'couple', 신뢰: 'bond', 열정: 'will' }
// 부부 사이가 바닥(30 아래)에 있은 지 몇 주인가. 큰 싸움과 별거가 이 수를 본다.
const coldWeeks = (s) => (s.slides?.couple?.coldAt != null ? weekNo(s) - s.slides.couple.coldAt : 0)
// 내리막인 수치는 제자리로 돌아가지 않고 매주 내려간다. 챙기는 동안에는 더디게라도 꼭 오르고, 한꺼번에 낫지는 않는다.
function slideAim(s, key, aim, speed) {
  const id = slideByKey[key],
    e = slides[id]
  if (!s.slides?.[id] || (e.if && !e.if(s))) return aim
  const now = s[key],
    [least, most] = e.rise || [0.35, 1]
  if (e.role?.includes(s.role) || e.dir?.includes(s.dir)) return limit(aim, now + least / speed, now + most / speed)
  if (slideHeld(s, id)) return limit(aim, now, now + most / speed)
  // 바닥에 닿으면 더 잃을 것이 없다.
  if (now <= 14) return now
  return Math.min(aim, now - (e.drop + (now < slideDeep[id] ? 0.25 : 0)) / speed)
}
// 고른 일로 그 수치가 꽤 올랐으면 여섯 주는 멈춘다.
function slideCare(s, moved) {
  for (const [key, n] of moved) {
    const st = s.slides?.[slideByKey[key]]
    if (st && n >= 5) st.care = weekNo(s) + 6
  }
}
// 아직 안 나온 줄 하나. 집마다 차례가 다르다. 이 집 형편에 맞춰 쓴 줄을 먼저 꺼내고, 요즘 나온 물건이 또 나오는 줄은 미룬다. 다 썼으면 null.
function unseenRow(s, key, rows, told) {
  const [best] = rows
    .map((r, i) => ({ r, i }))
    .filter(({ r, i }) => !told.includes(i) && (!r.if || r.if(s)))
    .map((x) => ({ ...x, score: roll(s, key + x.i, 0) + (x.r.if ? 0.3 : 0) - (staleStuff(s, stuffIn(x.r.t)) ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
  if (!best) return null
  told.push(best.i)
  noteStuff(s, stuffIn(best.r.t))
  return best.r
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
// 카드를 골라 멈췄는지(hold), 얼마 전 이야기 덕에 잠깐 멈췄는지(free)에 따라 할 말이 다르다.
const slideWay = (s, id, kind) => (kind === 'hold' && !slideCard(s, id) ? 'free' : kind)
// 내레이션을 고르고 수를 채운다. 월말 셈이 끝난 뒤 같은 차례로 한 번 더 부른다.
// 첫 번째는 까닭과 할 일을 다 적고, 두 번째는 줄이고, 그 뒤로는 숫자만 보인다. 깊은 바닥의 경고와 따로 사는 동안의 말은 드물어서 늘 다 적는다.
function slideSaid(s, { id, kind, n, was, way = slideWay(s, id, kind) }) {
  const e = slides[id],
    why = e[way + 'Why'],
    list = [typeof why === 'function' ? why(s) : why].flat(),
    now = Math.round(s[e.key])
  return { why: tell(s, list[e.brief[way] ? n - 1 : 0] ?? e.brief[way], { 값: now, 앞값: was, 남은: Math.max(1, e.safe - now) }) }
}
// 월말 셈으로 수가 달라졌으면 글의 수도 맞춘다. 그 셈으로 도로 올랐으면 더 멀어졌다는 말은 지운다.
function slideSettle(s, line) {
  const { id, key, kind, was } = line.slide,
    now = Math.round(s[key])
  // 지운 말은 안 한 말이다. 다음에는 그 전에 적은 수에서 이어 간다.
  const drop = kind === 'more' && now >= was
  if (s.slides?.[id]) s.slides[id].said = drop ? was : now
  if (drop) Object.assign(line, { why: '', slide: null })
  else Object.assign(line, slideSaid(s, line.slide))
}
// 내리막이 시작되고, 깊어지고, 멈추고, 끝난 주에 한 줄씩. 사이에는 정말로 더 내려갔을 때만 말한다.
// 같은 줄은 한 판에 한 번만 나온다. 쓸 줄이 없으면 text 없이 내레이션만 돌려주고, weekLines 가 그 주의 다른 줄 밑에 붙인다.
function slideLine(s) {
  if (s.turn < START + 2) return null
  for (const [id, e] of Object.entries(slides)) {
    const now = Math.round(s[e.key]),
      week = weekNo(s)
    let st = s.slides?.[id]
    const tale = (kind, tone) => {
      const shelf = kind === 'held' ? 'start' : kind,
        way = slideWay(s, id, kind),
        mark = 'slide/' + id + (way === 'held' ? 'start' : way),
        n = (s.count[mark] = (s.count[mark] || 0) + 1),
        r = unseenRow(s, 'slide/' + id + shelf, e[shelf], ((s.slideUsed ||= {})[id + shelf] ||= [])),
        was = st?.said ?? now
      if (st) Object.assign(st, { told: week, said: now })
      s.whyAt = week
      const slide = { id, key: e.key, kind, way, n, was },
        said = { ...slideSaid(s, slide), whyTone: tone, slide }
      return r ? sceneLine(s, 'slide', r, said) : said
    }
    // 아이가 집에 없는 주에는 아이 얘기를 하지 않는다.
    if (id !== 'couple' && awayNow(s)) continue
    if (e.if && !e.if(s)) {
      // 따로 사는 동안에도 사이는 움직인다. 두 달에 한 번쯤 그 얘기를 한다.
      if (id === 'couple' && on(s, 'separate') && e.apart && st && week - (st.told ?? st.from) >= 8 && st.said - now >= 2) return tale('apart', 'bad')
      continue
    }
    const held = slideHeld(s, id)
    if (!st) {
      if (now >= e.edge) continue
      st = (s.slides ||= {})[id] = { from: week, held }
      return tale(held && e.heldWhy ? 'held' : 'start', held ? 'good' : 'bad')
    }
    if (s[e.key] >= e.safe) {
      const line = tale('over', 'good')
      delete s.slides[id]
      return line
    }
    if (now < slideDeep[id]) st.coldAt ??= week
    else delete st.coldAt
    const quiet = week - (st.told ?? st.from)
    // 한 주 만에 말을 뒤집지 않는다.
    if (held && !st.held && quiet >= 3) {
      st.held = true
      return tale('hold', 'good')
    }
    if (!held) st.held = false
    if (held) continue
    if (st.coldAt != null && !st.deep && quiet >= 2) {
      st.deep = true
      return tale('deep', 'bad')
    }
    if (week - (s.whyAt ?? -9) < 3) continue
    if (now <= 15 ? e.low && week - (st.lowAt ?? -99) >= 44 : false) {
      st.lowAt = week
      return tale('low', 'bad')
    }
    // 지난번에 말한 것보다 정말로 내려갔을 때만 더 멀어졌다고 한다. 오래 끌수록, 빨리 지나가는 초등과 중학교에서는 더 뜸하게 말한다.
    if (now > 15 && quiet >= (week - st.from > 48 ? 14 : 8) * (early(s) ? 1.5 : 1) && (st.said ?? now) - now >= 2) return tale('more', 'bad')
  }
  return null
}
// 중학생이 된 뒤로 일 년 넘게 곁에만 있으면 아이가 갑갑해한다. 여덟 달에 한 번 그 얘기를 한다.
function clingLine(s) {
  if (typeof clingLines === 'undefined' || clingMonths(s) < 12 || weekNo(s) - (s.clingAt ?? -99) < 32 || awayNow(s) || affairHeavy(s)) return null
  const r = unseenRow(s, 'cling', clingLines, (s.clingUsed ||= [])),
    why = clingWhy[(s.count.cling = (s.count.cling || 0) + 1) - 1]
  s.clingAt = weekNo(s)
  if (!r) return null
  if (why) s.whyAt = weekNo(s)
  return sceneLine(s, 'cling', r, why ? { why: tell(s, why), whyTone: 'bad' } : {})
}
// 가족 판이 하트 옆에 붙이는 표시: 'down' 내려가는 중, 'held' 멈춘 중
const slideMark = (s, key) => {
  const id = slideByKey[key]
  return s.slides?.[id] && !(slides[id].if && !slides[id].if(s)) ? (slideHeld(s, id) ? 'held' : 'down') : ''
}

// 지금 이 집이 챙겨야 할 것. 벌어진 큰일, 내리막, 힘든 철 순서로 많아야 둘. 계절 화면과 냉장고 쪽지가 읽는다.
function troublesOf(s) {
  const list = [],
    a = affairNote(s)
  if (a) list.push({ ...a, kind: 'affair', tip: a.aid, state: 'on', fresh: a.weeks < 5 })
  const scar = !a && scarOf(s)
  if (scar?.scar) {
    const [name, tip] = scar.scar.map((x) => tell(s, x))
    list.push({ id: s.scar.id, kind: 'scar', who: scar.who, name, aid: tip, tip, state: 'on', help: scar.help || {} })
  }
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
function edgeNote(s) {
  if (s.turn < START + 2 || weekNo(s) - (s.whyAt ?? -9) < 2) return ''
  for (const [key, past, text, again] of edgeNotes)
    if (past(s) && s.turn - (s.flags['edge_' + key] ?? -99) >= 18) {
      const first = s.flags['edge_' + key] == null
      s.flags['edge_' + key] = s.turn
      s.whyAt = weekNo(s)
      return tell(s, first ? text : again)
    }
  return ''
}

// ── 그 뒤 ──
// afterBook[이야기 id] = 보기마다 한 줄(없으면 null). w 는 몇 주 뒤인지(기본 두세 주), slip 은 일이 틀어졌을 때의 줄이다.
// by: 내가 멈춰서 고른 것이 아니라 저절로 지나간 일이다. 그런 일을 두고 ‘고른 것’이라고 하지 않는다.
function afterChoice(s, e, i, slipped, title, by = false) {
  const row = afterBook[e.id]?.[i],
    r = slipped ? row?.slip : row
  // 되풀이해 오는 고비는 뒷이야기까지 되풀이하지 않는다.
  if (!r || s.count['after/' + e.id + i]) return
  ;(s.after ||= []).push({ id: e.id, i, slipped: slipped || undefined, at: weekNo(s) + (r.w || 2 + Math.floor(roll(s, 'after/' + e.id) * 2)), from: weekNo(s), title, ...(by && { by }) })
}
const agoWords = (weeks) =>
  weeks < 2 ? '지난주' : weeks < 4 ? weeks + '주 전' : weeks < 7 ? '한 달 전' : '얼마 전'
function afterLine(s) {
  if (!s.after?.length) return null
  const now = weekNo(s)
  // 한 달 넘게 밀린 줄은 버린다. 철이 바뀌면 거짓말이 된다.
  s.after = s.after.filter((x) => now - x.at < 5)
  const heavy = s.hush > 0 || affairHeavy(s)
  for (const x of s.after) {
    if (x.at > now) continue
    const row = afterBook[x.id]?.[x.i],
      r = x.slipped ? row?.slip : row
    if (!r || (r.if && !r.if(s)) || (heavy && sunny(r))) continue
    if (on(s, 'separate') && /\{(짝|다른부모)\}|셋이|셋 다|둘 다|세 식구/.test(r.t)) continue
    s.after.splice(s.after.indexOf(x), 1)
    s.count['after/' + x.id + x.i] = 1
    const ago = agoWords(now - x.from)
    return sceneLine(s, 'after', r, { back: ago + ', ' + x.title, ago, by: x.by, pick: tell(s, storyOf(x.id)?.pick?.[x.i]?.say || '') })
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

// 끝난 큰일은 석 달 동안 서너 주에 한 번씩 되돌아온다. 다 끝난 줄 알았는데 급식실에서 다시 생각나는 식이다.
function wakeLine(s) {
  const w = s.wake,
    rows = affairs[w?.id]?.wake?.[w?.how]
  if (!rows) return null
  const now = weekNo(s)
  if (now < w.at || awayNow(s)) return null
  while (w.used < rows.length) {
    const r = rows[w.used++]
    if ((r.if && !r.if(s)) || (on(s, 'separate') && /\{(짝|다른부모)\}|셋이|세 식구/.test(r.t))) continue
    w.at = now + 3 + Math.floor(roll(s, 'wake/' + w.used) * 2)
    return sceneLine(s, 'wake', r, { affair: true })
  }
  s.wake = null
  return null
}
// 계절 화면, 여름 사진, 가을 무대 신청서가 지금 벌어진 큰일을 모른 척하지 않게 한다.
const affairTalk = (s, where) => {
  const e = affairOf(s)
  if (!e) return ''
  const text = where === 'season' ? e.season?.[affairPhase(s)] : s.affair.heat >= 30 ? e[where] : ''
  // 여름과 가을에 똑같은 글이 나오지 않게 계절마다 번갈아 꺼낸다.
  return text ? tell(s, Array.isArray(text) ? text[(Math.floor(s.turn / 3) + s.seed) % text.length] : text) : ''
}

// ── 고른 일의 무게 ──
// 이야기에 적힌 마음과 사이의 수치는 이만큼 크게 움직인다. 잃는 쪽이 얻는 쪽보다 크다. 돈과 과목 실력은 적힌 그대로다.
// 사이를 잃는 것이 가장 무겁다. 아이 몸과 마음은 매주 셈에서도 움직이므로 조금 덜 싣는다.
const weightOf = { gain: 1.4, loss: 1.75, body: 1.5, heat: 1.6 }
const mindKeys = ['스트레스', '열정', '피로', '집중', '성실', '자율']
const heartKeys = new Set(['신뢰', '다른신뢰', '부부', '스트레스', '열정', '친구', '체력', '배우자', '예민', '피로', '집중', '성실', '자율'])
function heavier(text, by = 1) {
  return readEffects(text)
    .map(([key, n]) => {
      if (!heartKeys.has(key) || !n) return key + (n < 0 ? n : '+' + n)
      const bad = badWhenHigh.includes(key) ? n > 0 : n < 0,
        real = Math.sign(n) * Math.max(1, Math.round(Math.abs(n) * by * (!bad ? weightOf.gain : mindKeys.includes(key) ? weightOf.body : weightOf.loss)))
      return key + (real < 0 ? real : '+' + real)
    })
    .join(' ')
}
function weighStory(e, by = 1) {
  for (const p of e.pick || []) {
    if (typeof p.fx === 'string') p.fx = heavier(p.fx, by)
    if (typeof p.risk?.fx === 'string') p.risk.fx = heavier(p.risk.fx, by)
    // 큰일의 끝은 어느 카드를 들고 있었느냐보다 이야기에서 무엇을 골랐느냐가 정한다.
    if (p.heat) p.heat = Math.round(p.heat * weightOf.heat)
    if (p.risk?.heat) p.risk.heat = Math.round(p.risk.heat * weightOf.heat)
  }
}
