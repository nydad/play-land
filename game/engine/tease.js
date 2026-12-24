'use strict'
// 이어질 장면 한 컷. 저장에 벌써 잡힌 일만 말하고, 없는 일은 지어내지 않는다. 글은 story/soonlines.js 에 있다.
//   tease.of(s)         지금 말할 수 있는 예고 하나 { key, id, src, text, scene } 또는 null. 저장을 안 건드린다
//                       src  due 고른 일의 뒷이야기 · affair 벌어진 큰일 · omen 보이는 조짐 · plan 곧 올 큰일 · heart 첫사랑 · day 시험과 학교의 날
//   tease.row(s)        계절 화면 맨 아래에 넣을 HTML. 쓴 것으로 적어 둔다. 같은 달에 다시 그리면 같은 것이 나온다. 없으면 빈 글
//   tease.after(s, r)   방금 고른 일의 뒷이야기 한 줄. 글이 없으면 빈 글
//   tease.half(s)       그만하려고 할 때 아이가 문 앞에서 하는 반만 한 말 { id, say, rest: [나머지 두 줄], scene }. 다 들을 때까지 s.half 에 남는다
//   tease.heard(s)      나머지를 들었다
//   tease.last(s)       마지막으로 보여 준 예고 가운데 아직 안 끝난 것. 첫 화면이 쓴다
//   tease.used(s, id)   큰일 id 의 조짐 가운데 예고로 벌써 보여 준 번호들. affairs.js 가 같은 줄을 두 번 안 쓰게 읽는다
// 저장
//   s.teased = [{ key, at(달), src, id, n(조짐 번호), text, scene, done }]     s.half = { id, at, say, rest, scene }
{
  // 이만큼 안에 올 일만 말한다.
  const reach = 3
  // 눈길을 끄는 데 쓰지 않는 일들. 벌어진 뒤에는 말하지만, 오기 전에 미리 비치지 않는다.
  const heavy = new Set('left accused sick debt granny skip insult punch boss bet meme voice'.split(' '))
  const kept = (s) => (Array.isArray(s.teased) ? s.teased : []),
    had = (s, key) => kept(s).some((t) => t.key === key),
    lines = () => (typeof soonLines === 'undefined' ? { due: {}, affairs: {}, hearts: {}, days: [], halves: [] } : soonLines)
  // 글 한 칸은 글이거나 (s) => 글이거나 [글, '장소|누구|얼굴|빛'] 이다.
  function read(s, row) {
    const [text, scene = ''] = Array.isArray(row) ? row : [row],
      said = typeof text === 'function' ? text(s) : text
    return said ? { text: tell(s, said), scene: typeof scene === 'function' ? scene(s) : scene } : null
  }
  // 따로 지내는 집에 짝이 나오는 줄은 안 맞는다.
  const apart = (s, text) => on(s, 'separate') && /[{](짝|다른부모)[}]|셋이|셋 다|세 식구/.test(String(text))
  // 이 둘은 떨어져 지내는 짝 이야기라 그런 집에서 더 맞는다.
  const alone = new Set(['h-return', 'h-post-back'])
  const suits = (s, row, id) => !!row && !(!alone.has(id) && apart(s, Array.isArray(row) ? row[0] : row))

  // 1. 고른 일의 뒷이야기. 이달에 줄을 선 것도 아직 안 왔으면 앞으로 올 일이다.
  // 줄은 [고른 날 줄, 계절이 끝날 때 줄] 이다. 고른 날 줄을 안 썼으면 계절 끝에는 둘째 줄만 쓴다. 첫 줄은 그날에만 맞을 수 있다.
  const waiting = (s) =>
    [...(s.queue || []).filter((q) => q.kind === 'story' && q.from?.say && !q.from.sign).map((q) => ({ ...q, turn: s.turn })), ...(s.due || []).filter((d) => d.from?.say && d.turn <= s.turn + reach + 1)].sort((a, b) => a.turn - b.turn)
  function ofDue(s) {
    for (const d of waiting(s)) {
      const row = lines().due[d.id]?.[1],
        key = 'due/' + d.id
      if (!suits(s, row, d.id) || had(s, key)) continue
      const got = read(s, row)
      if (got) return { key, src: 'due', id: d.id, ...got }
    }
    return null
  }
  // 2. 벌어진 큰일. 처음에는 그 일에만 있는 한 줄, 그다음부터는 아직 안 나온 흐르는 줄을 쓴다.
  function ofAffair(s) {
    const a = s.affair,
      e = a && affairs[a.id]
    if (!e || s.sat) return null
    const own = lines().affairs[a.id],
      key = 'affair/' + a.id
    if (suits(s, own) && !had(s, key)) {
      const got = read(s, own)
      if (got) return { key, src: 'affair', id: a.id, ...got }
    }
    const phase = affairPhase(s),
      mutes = affairMutes(s, a.id)
    const at = (e.lines || []).findIndex((r, i) => (r.when || 'mid') === phase && !(a.used || []).includes(i) && (!r.if || r.if(s)) && !apart(s, r.t) && !mutes.some((m) => m.test(String(r.t))) && (a.id === 'skip' || !amiss(s, String(r.t))))
    return at < 0 ? null : { key: key + '/' + at, src: 'affair', id: a.id, n: at, text: tell(s, e.lines[at].t), scene: sceneOf(e.lines[at]) }
  }
  const sceneOf = (r) => [r.place || 'living', r.who || 'child', r.face || '', r.light || ''].join('|')
  // 3과 4. 조짐. 흐르는 화면이 고르는 차례(affairs.js 의 signLine)와 같은 차례로 고른다.
  function sign(s, id, gone) {
    const [best] = (affairs[id].signs || [])
      .map((r, i) => ({ r, i, at: roll(s, 'sign/' + id + i, 0) }))
      .filter(({ r, i }) => !gone.includes(i) && !used(s, id).includes(i) && (!r.if || r.if(s)) && !apart(s, r.t))
      .sort((a, b) => !!b.r.first - !!a.r.first || a.at - b.at)
    // 다른 아이 이름은 큰일마다 다르다. 그 일이 벌어진 것으로 보고 이름을 부른다.
    return best ? besides(id, () => ({ key: `sign/${id}/${best.i}`, id, n: best.i, text: tell(s, best.r.t), scene: sceneOf(best.r) })) : null
  }
  function ofOmen(s) {
    const o = s.omen
    if (!o || !affairs[o.id]) return null
    const got = sign(s, o.id, o.used || [])
    return got && { ...got, src: 'omen' }
  }
  function ofPlan(s) {
    const next = !s.affair && !s.omen && !s.nap && (s.affairPlan || []).find((p) => affairs[p.id] && s.affairs?.[p.id] == null)
    // 먼저 온 큰일이 있으면 쉬는 몇 주가 있어서 적힌 달보다 늦는다. 그만큼 앞의 것만 말한다.
    if (!next || next.turn > s.turn + reach || heavy.has(next.id) || affairBarred(s, next.id)) return null
    // 앞의 큰일이 끝난 지 얼마 안 됐으면 아직 멀었다.
    if (weekNo(s) + 14 < (s.affairEnd ?? -99) + (s.affairRest ?? 12)) return null
    // 벌써 하나 비쳤으면 그 일이 올 때까지 더 말하지 않는다.
    if (used(s, next.id).length) return null
    const e = affairs[next.id]
    // 조짐은 그달에 시작하고 일은 한 달쯤 뒤에 벌어진다. 두 때에 다 맞는 일만 미리 비친다.
    const [start, burst] = [0, 1].map((n) => ({ ...s, turn: Math.max(s.turn, next.turn) + n, week: 1 })),
      opens = (z) => fits(z, storyOf(e.open)) && (!e.when || e.when(z))
    if (!affairMay(start, next.id) || dormMisses(start, storyOf(e.open)) || !opens(start) || !opens(burst)) return null
    const got = sign(s, next.id, [])
    return got && { ...got, src: 'plan' }
  }
  const used = (s, id) => kept(s).filter((t) => (t.src === 'plan' || t.src === 'omen') && t.id === id).map((t) => t.n)

  // 5. 첫사랑. 앞으로 다섯 달 가운데 네 달은 다음 편이 올 수 있을 때만 말한다.
  function ofHeart(s) {
    const id = s.heart?.id
    if (!id || typeof storiesL === 'undefined' || ['gone', ''].includes(hearts.state(s)) || s.sat) return null
    const seen = storiesL.filter((e) => e.id.startsWith(`l-${id}-`) && s.seen[e.id] != null).sort((a, b) => s.seen[b.id] - s.seen[a.id])[0],
      key = 'heart/' + seen?.id,
      row = lines().hearts[seen?.id]
    // 여섯 달 넘게 소식이 없는 줄거리는 언제 이어질지 모른다.
    if (!row || had(s, key) || !suits(s, row) || s.turn - s.seen[seen.id] > 6) return null
    const comes = [1, 2, 3, 4, 5].filter((n) => {
      const z = { ...s, turn: s.turn + n, week: 0 }
      return storiesL.some((e) => e.id.startsWith(`l-${id}-`) && s.seen[e.id] == null && z.turn >= turnOf(e.from) && z.turn <= turnOf(e.to) && (!e.months || e.months.includes(month(z))) && (!e.if || e.if(z)))
    }).length > 3
    const got = comes && read(s, row)
    return got ? { key, src: 'heart', id, ...got } : null
  }
  // 6. 시험, 발표, 방학처럼 달력에 있는 날
  function ofDay(s) {
    const row = lines().days.find((r) => !had(s, 'day/' + r.id) && r.if(s) && suits(s, r.t))
    const got = row && read(s, [row.t, row.scene])
    return got ? { key: 'day/' + row.id, src: 'day', id: row.id, ...got } : null
  }
  const ways = [ofDue, ofAffair, ofOmen, ofPlan, ofHeart, ofDay]
  function of(s) {
    if (!s || s.end) return null
    for (const way of ways) {
      const got = way(s)
      if (got) return got
    }
    return null
  }

  // 예고한 일이 왔거나 앞으로도 올 수 있나
  function open(s, t) {
    if (t.src === 'due') return !!waiting({ ...s, turn: s.turn + 2 }).find((d) => d.id === t.id)
    if (t.src === 'affair') return s.affair?.id === t.id
    if (t.src === 'heart') return s.seen && hearts.state(s) !== 'gone' && s.heart?.id === t.id && s.heart.turn < t.at
    if (t.src === 'day') return s.turn - t.at < reach
    return s.omen?.id === t.id || (s.affairs?.[t.id] == null && !!s.affairPlan?.some((p) => p.id === t.id))
  }
  // 조짐까지 비쳤는데 안 온 일은 별일 없이 지나갔다고 한 줄 해 준다. 그 줄은 affairs.js 가 갖고 있다.
  function close(s) {
    for (const t of kept(s)) {
      if (t.done || t.at >= s.turn - 1 || open(s, t)) continue
      t.done = true
      if ((t.src === 'plan' || t.src === 'omen') && s.affairs?.[t.id] == null && s.eased?.[t.id] == null && !s.affair && !s.omen && !s.calm) s.calm = { id: t.id, asked: 0 }
    }
  }
  function keep(s, t) {
    if (!Array.isArray(s.teased)) s.teased = []
    const row = { ...t, at: s.turn }
    s.teased.push(row)
    // 조짐과 큰일의 줄은 흐르는 화면이 다시 안 쓰게 그쪽에도 적는다.
    if (t.src === 'omen') {
      s.omen.used.push(t.n)
      Object.assign(s.omen, { line: weekNo(s), seen: t.text })
    }
    if (t.src === 'affair' && t.n != null) {
      ;(s.affair.used ||= []).push(t.n)
      s.affair.line = weekNo(s)
    }
    return row
  }
  function shown(s) {
    const now = kept(s).find((t) => t.at === s.turn && !t.after)
    if (now) return now
    close(s)
    const got = of(s)
    return got ? keep(s, got) : null
  }
  function row(s) {
    const t = shown(s)
    if (!t) return ''
    return typeof visit !== 'undefined' && visit.coming ? visit.coming(s, t) : `<p class="sm-next"><span>${t.text}</span></p>`
  }
  const last = (s) =>
    kept(s)
      .filter((t) => !t.done && s.turn - t.at < reach && open(s, t))
      .at(-1) || null

  function after(s, r) {
    const d = r?.later === false ? null : (s.due || []).filter((x) => x.from && x.from.turn === s.turn).at(-1),
      row = d && lines().due[d.id]?.[0]
    if (!suits(s, row, d?.id)) return ''
    const key = 'after/' + d.id + '/' + d.from.title,
      was = kept(s).find((t) => t.key === key)
    // 화면을 다시 그리면 같은 글이고, 두 번째로 겪는 일이면 같은 말을 또 하지 않는다.
    if (was) return was.at === s.turn ? was.text : ''
    const got = read(s, row)
    return got ? keep(s, { key, src: 'due', id: d.id, after: true, ...got }).text : ''
  }

  // 반만 한 말. 안 들은 것 가운데 이 집 형편에 맞는 것. 다 들었으면 제일 오래전에 들은 것부터 다시 쓴다.
  function half(s) {
    if (!s || s.end) return null
    if (s.half?.say && s.half.at === s.turn) return s.half
    const when = (id) => kept(s).findLast((t) => t.key === 'half/' + id)?.at ?? -1,
      pool = lines()
        .halves.filter((h) => (!h.if || h.if(s)) && ![h.say, ...h.rest].some((t) => apart(s, t)))
        .map((h) => ({ h, at: when(h.id), by: roll(s, 'half/' + h.id, 0) }))
        .sort((a, b) => a.at - b.at || (b.h.first || 0) - (a.h.first || 0) || a.by - b.by),
      h = pool[0]?.h
    if (!h) return null
    return (s.half = { id: h.id, at: s.turn, say: tell(s, h.say), rest: h.rest.map((t) => tell(s, t)), scene: h.scene || '' })
  }
  function heard(s) {
    if (!s?.half) return
    if (!Array.isArray(s.teased)) s.teased = []
    s.teased = [...s.teased.filter((t) => t.key !== 'half/' + s.half.id), { key: 'half/' + s.half.id, src: 'half', id: s.half.id, at: s.turn, after: true, done: true }]
    s.half = null
  }
  globalThis.tease = { of, row, after, half, heard, last, used, shown }
}
