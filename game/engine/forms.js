'use strict'
// 큰일의 네 가지 꼴. 어느 큰일이나 ‘까닭 둘 찾기, 몇 달 버티기, 마무리’이면 이름만 다른 같은 일이 된다.
//   why    까닭을 찾는 일. 까닭을 둘 알아야 고르기 전에 결과가 보인다. 아무것도 안 적은 일은 이 꼴이다
//   clock  시간과 다투는 일. 마감까지 며칠이 남았고, 그 안에 할 일 셋을 해야 한다. 한 주에 한 장면씩 온다. 못 하면 못 막은 끝으로 간다
//   side   편이 갈리는 일. 누구 말을 들었는지 센다. 한쪽 말만 들으면 다른 쪽이 서운해서 찾아온다(hurt)
//   wait   아이가 스스로 푸는 일. 맡기면 천천히 낫고 아이 힘이 자란다. 내가 나서면 빨리 낫고 아이 힘은 그대로다
// 글은 affairs-r(clock) · affairs-s(side) · affairs-t(wait).js 에 있고 bigForms.add 로 넣는다.
//   clock  { days 며칠, end 무엇이 끝나나, after 늦으면 어떻게 되나, todo [할 일 셋], last 마지막 날 이야기의 id }
//   side   { names [둘], hurt [서운해서 찾아오는 이야기 둘], cost [끝까지 서운할 때 잃는 것 둘], both 둘 다 덜 서운할 때 얻는 것 }
//   wait   { own 아이가 제 힘으로 해 보는 날의 id, step 도중에 내가 나서면 벌어지는 일, gain 끝났을 때 한 칸마다 얻는 것 }
// 보기마다 적는 것(이야기 id: [보기 차례대로])
//   clock  { d 며칠 걸리나, does 몇 번째 할 일을 하나(여럿이면 목록, 사정마다 다르면 (s) => …) }
//   side   0 앞사람 말을 듣는다, 1 뒷사람 말을 듣는다, 2 둘 다 듣는다, null 아무 말도 안 듣는다
//   wait   1 아이에게 맡긴다, -1 내가 나선다, 0 옆에 있기만 한다, null 모른 척한다
// s.affair 에 남는 것: form, days(남은 날), got(한 일의 번호), final(마지막 날을 겪었나), sore([0~3, 0~3]), due(찾아올 사람), grow(아이 힘 0~4), stepped
// 5.0을 만들던 때에 시작한 큰일에는 form 이 없다. 그런 일은 끝날 때까지 까닭을 찾는 꼴로 간다.
const bigForms = (() => {
  const marks = {},
    // 이만큼 심하면 아이 혼자서는 버겁다. 이때 맡기면 더 커진다.
    tooMuch = 66,
    count = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟']
  function add(id, form, way, rows) {
    Object.assign(affairs[id], { form, way, extra: [way.last, way.own, ...(way.hurt || [])].filter(Boolean) })
    Object.assign(marks, rows)
  }
  const wayOf = (s) => affairOf(s)?.way
  // 이야기 하나를 어느 꼴로 보여 줄까. 여는 이야기는 아직 큰일이 아니라서 적힌 꼴을 따른다.
  const at = (s, id) => {
    const home = affairIdOf(id)
    if (!home) return ''
    if (s.affair) return s.affair.id === home ? s.affair.form || 'why' : ''
    return affairs[home].open === id ? affairs[home].form || 'why' : ''
  }
  const markOf = (id, i) => marks[id]?.[i] ?? null
  const doesOf = (s, m) => {
    const v = typeof m?.does === 'function' ? m.does(s) : m?.does
    return v == null ? [] : [v].flat()
  }
  // 맡기는 일과 나서는 일은 같은 세기라도 다르게 움직인다. pickNow 가 부르므로 화면에 적히는 것과 셈이 같다.
  function heatOf(s, e, i, heat) {
    if (at(s, e.id) !== 'wait' || !heat) return heat
    const m = markOf(e.id, i)
    if (m === 1 && heat < 0) return !s.affair || s.affair.heat < tooMuch ? Math.min(-2, Math.round(heat * 0.45)) : 5
    if (m === -1 && heat < 0) return heat - 7
    return heat
  }
  // 큰일이 열린 날
  function open(s, a, e) {
    if (!e.form) return
    a.form = e.form
    if (e.form === 'clock') Object.assign(a, { days: e.way.days, got: [] })
    if (e.form === 'side') a.sore = [0, 0]
    // 전에 스스로 풀어 본 아이는 한 칸을 갖고 시작한다.
    if (e.form === 'wait') a.grow = s.selfDone ? 1 : 0
  }
  // 이야기에서 고른 뒤. 화면이 보여 줄 것을 돌려준다.
  function chose(s, a, e, i) {
    const way = affairs[a.id].way,
      m = markOf(e.id, i)
    if (a.form === 'clock') {
      const fresh = doesOf(s, m).filter((n) => !a.got.includes(n)),
        d = m?.d || 0
      a.got.push(...fresh)
      a.days = Math.max(0, a.days - d)
      return { form: 'clock', d, days: a.days, fresh: fresh.map((n) => tell(s, way.todo[n])), have: a.got.length, need: way.todo.length }
    }
    if (a.form === 'side') {
      if (m == null) return { form: 'side', to: null, sore: [...a.sore] }
      if (m === 2) a.sore = a.sore.map((n) => Math.max(0, n - 1))
      else {
        a.sore[m] = Math.max(0, a.sore[m] - 1)
        a.sore[1 - m] = Math.min(3, a.sore[1 - m] + 1)
        const from = way.hurt[1 - m]
        if (a.sore[1 - m] && s.seen[from] == null && e.id !== from) a.due = 1 - m
      }
      return { form: 'side', to: m, sore: [...a.sore] }
    }
    if (a.form === 'wait') {
      const was = a.grow
      a.grow = limit(was + (m === 1 ? 1 : m === -1 ? -1 : 0), 0, 4)
      return { form: 'wait', way: m, was, grow: a.grow }
    }
    return null
  }
  // 한 주에 세기가 더 움직이는 만큼. 서운한 사람이 있으면 커지고, 아이 힘이 자라면 저절로 준다.
  const drift = (s) => {
    const a = s.affair
    return a.form === 'side' ? (a.sore[0] + a.sore[1]) * 0.6 : a.form === 'wait' ? -0.9 * a.grow : 0
  }
  // 두 갈래 이야기 말고 이 꼴이라서 오는 이야기. 올 것이 없으면 ''.
  function due(s) {
    const a = s.affair,
      way = wayOf(s),
      ok = (id) => id && s.seen[id] == null && fits(s, storyOf(id))
    if (a.form === 'side' && a.due != null) {
      if (a.sore[a.due] && ok(way.hurt[a.due])) return way.hurt[a.due]
      a.due = null
    }
    if (a.form === 'wait' && a.grow >= 2 && a.heat < tooMuch && ok(way.own)) return way.own
    return ''
  }
  // 할 일이 남았는데 지금 올 장면은 없고 개학하면 올 장면은 있나. 7월과 8월에만 묻는다.
  function waitsSchool(s) {
    const a = s.affair,
      e = affairOf(s),
      on = (z) => e.beats.some((b) => s.seen[b.id] == null && (!b.if || b.if(z, a)) && fits(z, storyOf(b.id) || {}))
    if (a.final || a.days < 1 || a.got.length >= e.way.todo.length || ![7, 8].includes(month(s)) || !(isVacation(s) || schoolOut(s))) return false
    return !on(s) && on({ ...s, turn: s.turn + 9 - month(s), week: 1 })
  }
  // 시간과 다투는 일의 한 주. 할 일을 다 했으면 끝을 보고, 날이 다 갔으면 늦은 끝을 본다.
  // call(id) 는 이야기를 줄에 세우고, end(how) 는 끝 이야기를 부른다.
  function clockWeek(s, call, end) {
    const a = s.affair,
      e = affairOf(s),
      lost = e.way.todo.length - a.got.length
    if (!lost) return end('good')
    const beat = a.days > 0 && !a.final && (e.beats || []).find((b) => s.seen[b.id] == null && (!b.if || b.if(s, a)) && fits(s, storyOf(b.id) || {}))
    if (beat) {
      a.count = (a.count || 0) + 1
      return call(beat.id)
    }
    // 하나가 모자라면 마지막 날에 한 번 더 해 볼 수 있다.
    if (lost === 1 && !a.final && fits(s, storyOf(e.way.last) || {})) {
      a.final = true
      a.days = Math.min(1, a.days)
      return call(e.way.last)
    }
    return end('bad')
  }
  const lacks = (s) => {
    const a = s.affair,
      todo = wayOf(s)?.todo || []
    return todo.findIndex((_, n) => !(a?.got || []).includes(n))
  }
  // ‘지유네이/가’는 조사가 잘못 풀려서 이름을 먼저 읽고 조사를 붙인다.
  const named = (s, name) => ((x) => x + particle(x, '이/가'))(tell(s, name))
  // 큰일이 끝난 날 이 꼴이라서 얻거나 잃는 것
  function ended(s, a, how) {
    const e = affairs[a.id]
    if (how === 'moved') return null
    if (a.form === 'side') {
      const k = a.sore[1] > a.sore[0] ? 1 : 0
      if (a.sore[k] >= 2) return { why: `${named(s, e.way.names[k])} 끝까지 서운해해서`, moved: applyEffects(s, e.way.cost[k]) }
      if (how === 'good') return { why: '둘 다 크게 서운해하지 않아서', moved: applyEffects(s, e.way.both) }
    }
    if (a.form === 'wait' && a.grow) {
      if (a.grow > 2) s.selfDone = (s.selfDone || 0) + 1
      const more = readEffects(e.way.gain).map(([k, n]) => k + '+' + Math.round((n * a.grow) / (how === 'good' ? 1 : 2)))
      return { why: tell(s, `{아이}이/가 스스로 푸는 힘이 ${count[a.grow]} 칸 자라서`), moved: applyEffects(s, more.join(' ')) }
    }
    return null
  }
  // 맡겨 두던 일에 지금 나선다. 한 번만 할 수 있다.
  const canStep = (s) => s.affair?.form === 'wait' && s.affair.stepped == null && !awayNow(s) && !s.queue.some((q) => q.affair)
  function stepIn(s) {
    if (!canStep(s)) return null
    const a = s.affair,
      was = a.heat
    a.stepped = weekNo(s)
    a.last = weekNo(s)
    a.heat = limit(a.heat - 20)
    const less = a.grow > 0
    a.grow = Math.max(0, a.grow - 1)
    const moved = applyEffects(s, '체력-6 자율-3'),
      text = tell(s, wayOf(s).step)
    keepTurn(a, '내가 바로 나섰다', a.heat - was)
    note(s, tell(s, `‘${tell(s, affairOf(s).name)}’에 내가 나섰다`), text, 'living')
    return { text, moved, less }
  }
  // 무엇이 이 일을 가장 크게 움직였나. 끝난 날 까닭으로 적는다.
  function keepTurn(a, say, n) {
    if (Math.abs(n) >= 1) (a.turns ||= []).push({ say, n: Math.round(n) })
  }
  function reason(s, a, how) {
    const list = a.turns || [],
      good = how === 'good',
      best = list.reduce((x, y) => ((good ? y.n < (x?.n ?? 0) : y.n > (x?.n ?? 0)) ? y : x), null),
      // 통째로 한 말이면 따옴표를 벗기고, 말 뒤에 글이 이어지면 어디까지가 말인지 보이게 그대로 둔다.
      say = best && best.say.replace(/^“([^“”]*)”$/, '$1')
    if (a.form === 'clock') return good ? '정해진 날이 오기 전에 할 일을 다 했다.' : `할 일 ${count[affairs[a.id].way.todo.length]} 가지 가운데 ${count[a.got.length] || '한'} 가지${a.got.length ? '밖에' : '도'} 못 했는데 정해진 날이 와 버렸다.`
    if (good) return best ? `‘${say}’ 쪽을 고른 날 제일 많이 나아졌다.` : '매주 조금씩 가라앉았다.'
    if (a.slid > Math.max(12, best?.n || 0)) return '도움이 되는 카드를 안 고른 동안 매주 조금씩 더 심해졌다.'
    return best ? `‘${say}’ 쪽을 고른 날 제일 크게 나빠졌다.` : '크게 나빠진 날은 없었지만 끝까지 가라앉지 않았다.'
  }
  // 얼마나 힘든지는 숫자가 아니라 말로 한다.
  const words = [
    [15, '거의 가라앉았다'],
    [36, '많이 나아졌다'],
    [56, '아직 힘들다'],
    [76, '많이 힘들다'],
    [101, '너무 힘들다'],
  ]
  const wordOf = (heat) => words.find(([n]) => heat < n)[1]
  // 막과 자세한 창에 적는 꼴의 이름
  const kinds = {
    clock: ['날짜가 정해진 일', '그날까지 할 일을 다 하면 잘 끝나요. 고를 때마다 며칠씩 지나가요.'],
    side: ['편이 갈리는 일', '한쪽 말만 들으면 다른 쪽이 서운해해요. 서운함이 쌓이면 일이 커져요.'],
    wait: ['아이가 풀어 볼 만한 일', '맡기면 천천히 풀리지만 아이가 스스로 푸는 힘이 자라요. 내가 나서면 빨리 풀리지만 그 힘은 줄어요.'],
    why: ['까닭을 알아야 하는 일', '까닭을 두 가지 알아내면 고르기 전에 결과가 보여요.'],
  }
  // 이름표, 이야기 위의 줄, 자세한 창이 함께 읽는다. 여는 이야기에서는 아직 고르기 전의 모습이다.
  function look(s, id = '') {
    const a = s.affair,
      key = id ? affairIdOf(id) : a?.id,
      form = id ? at(s, id) : a?.form || 'why',
      way = affairs[key]?.way
    if (!form || form === 'why' || !way) return { form: form || 'why' }
    if (form === 'clock') {
      const got = a?.got || []
      return { form, days: a?.days ?? way.days, end: tell(s, way.end), after: tell(s, way.after), last: !!a?.final, todo: way.todo.map((t, n) => ({ text: tell(s, t), done: got.includes(n) })) }
    }
    if (form === 'side') return { form, names: way.names.map((n) => tell(s, n)), sore: a?.sore || [0, 0] }
    return { form, grow: a ? a.grow : s.selfDone ? 1 : 0, heavy: (a?.heat ?? affairs[key].heat) >= tooMuch, can: canStep(s) }
  }
  // 보기에 붙는 말. 고르기 전에 이 꼴에서 무엇이 달라지는지 적는다.
  function pickSays(s, id, i) {
    const form = at(s, id),
      m = markOf(id, i)
    if (form === 'clock') {
      const got = s.affair?.got || [],
        fresh = doesOf(s, m).filter((n) => !got.includes(n)),
        todo = affairs[affairIdOf(id)].way.todo
      return { form, d: m?.d || 0, does: fresh.map((n) => tell(s, todo[n])), again: !fresh.length && doesOf(s, m).length > 0 }
    }
    if (form === 'side') {
      const names = affairs[affairIdOf(id)].way.names.map((n) => tell(s, n))
      return { form, to: m, sore: s.affair?.sore || [0, 0], name: m === 0 || m === 1 ? names[m] : '', other: m === 0 || m === 1 ? names[1 - m] : '' }
    }
    if (form === 'wait') return { form, way: m, grow: s.affair?.grow || 0 }
    return null
  }
  return { add, at, markOf, heatOf, open, chose, drift, due, clockWeek, waitsSchool, lacks, ended, canStep, stepIn, keepTurn, reason, wordOf, kinds, look, pickSays, tooMuch }
})()
