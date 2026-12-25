'use strict'
// 고3 봄과 여름에 시작해서 9월 원서로 이어지는 일. 글은 story/affairs-u.js, 꿈꾸던 대학을 다시 꺼내는 장면은 story/stories-u.js 에 있다.
// 큰일 달력(affairs.js 의 planAffairs)은 고2 11월에서 끝나서, 고3의 셋은 여기서 따로 뽑는다. 집마다 많아야 하나, 절반쯤의 집에 온다.
//   seniorYear.pick(s, 될까)   이번 주에 시작할 큰일의 id. 없으면 ''
//   seniorYear.quiet(s)        6월부터 원서 얘기를 피할 집인가
//   seniorYear.full(s)         이 이야기들로 바빠서 보통 이야기가 비킬 달인가
//   seniorYear.close           이 주부터는 조짐도 끝도 기다리지 않는다. 원서를 내는 주(고3 9월 셋째 주) 전에 끝나야 한다
//   seniorYear.letters(s)      올해 쓸 수 있는 수시 원서의 수
//   seniorYear.bars(s, 대학)   이 일 때문에 못 쓰는 까닭. 쓸 수 있으면 ''
//   seniorYear.bonus(s, 대학)  종합 전형 점수에 더하는 몫
//   seniorYear.aid(s)          미리 신청해 둔 장학금(한 학기, 만 원)
//   seniorYear.desk(s)         원서 책상에 적는 줄
//   seniorYear.teacher(s, 대학) 담임이 그 봉투를 얹으며 하는 말
//   seniorYear.lost(s)         꿈꾸던 대학을 수시로 못 가게 된 까닭: rec 추천을 못 받음, gone 추천을 넘기거나 뺏김, fail 떨어짐, far 안 씀
//   seniorYear.sister(s)       추천이 없어도 되는 같은 대학의 다른 과. 없으면 다른 대학의 같은 과
//   seniorYear.wish(s, 정시인가), echo(s, 간 대학)  그 이야기에서 정한 원서 한 장과, 결말의 한 줄
const seniorYear = (() => {
  const odds = 0.56,
    close = 114 * 4 - 1,
    // 여는 이야기가 이 주를 넘기면 9월 전에 못 끝낸다.
    latest = 112 * 4 + 2,
    has = (s, flag) => year(s) === 9 && on(s, flag),
    weigh = (s, id) => ((w) => (typeof w === 'function' ? w(s) : w ?? 1))(affairs[id].weight) * affairLean(s, id),
    ids = () => Object.keys(affairs).filter((id) => affairs[id].senior)
  function pick(s, ready) {
    if (year(s) !== 9 || s.turn > 112 || hiredNow(s) || crux.senior(s) || ids().some((id) => s.affairs?.[id] != null || s.eased?.[id] != null) || roll(s, 'senior', 0) >= odds) return ''
    const lot = ids()
        .map((id) => ({ id, at: roll(s, 'senior/' + id, 0) ** (1 / weigh(s, id)) }))
        .sort((a, b) => b.at - a.at)
    for (const { id } of lot) {
      const [from, to] = spansOf(affairs[id])[0]
      if (s.turn > to) continue
      if (s.turn < from) return ''
      if (ready(id)) return id
      // 추천을 받는 날처럼 그달 안에 형편이 바뀔 수 있어서 첫 달은 기다린다.
      if (s.turn === from) return ''
    }
    return ''
  }
  // 6월에 원서 얘기를 피하기 시작할 집인가. 그런 집에는 아이가 밥상에서 원서를 두고 맞서는 이야기(u-june)가 안 온다.
  function quiet(s) {
    if (year(s) !== 9 || s.turn > 111 || hiredNow(s) || crux.senior(s) || s.affair || ids().some((id) => s.affairs?.[id] != null) || roll(s, 'senior', 0) >= odds) return false
    const at = (id) => roll(s, 'senior/' + id, 0) ** (1 / weigh(s, id))
    return !affairs.rival.when(s) || at('susi') > at('rival')
  }
  // 이 이야기들로 바쁜 달인가. 큰일이 끝난 집도 원서를 내기 전까지는 다른 이야기가 비킨다.
  const full = (s) => year(s) === 9 && s.turn < 114 && (ids().some((id) => s.affair?.id === id || s.affairs?.[id] != null) || s.queue.some((q) => /^u-dream-/.test(q.id)) || ['u-dream-bus', 'u-dream-way'].some((id) => s.seen?.[id] >= s.turn - 1))
  const letters = (s) => (has(s, 'fourOnly') ? 4 : 6)
  function bars(s, c) {
    const left = crux.bars(s, c)
    if (left) return left
    if (c.recommended && has(s, 'recGone')) return tell(s, '추천은 {친구}이/가 받게 됐어요')
    if (has(s, 'homeOnly') && !c.national && !c.free && !offerCosts(s, c).local) return '집에서 다닐 데와 국립대만 쓰기로 했어요'
    return ''
  }
  function bonus(s, c) {
    if (c.kind !== '종합') return 0
    return crux.bonus(s) + (has(s, 'selfWrote') ? 2 : 0) + (has(s, 'recSwap') && hasInterview(c) ? 1.5 : 0) - (has(s, 'momWrote') ? 3 : 0)
  }
  const aid = (s) => (has(s, 'feeSet') ? 40 : 0)
  const desk = (s) =>
    [
      ...crux.desk(s),
      has(s, 'fourOnly') && '{아이}과/와 정한 대로 수시는 네 장만 써요. 봉투 두 장은 비어 있어요.',
      has(s, 'selfWrote') && '{아이}이/가 왜 가고 싶은지 직접 쓴 글이 생활기록부에 들어갔어요. 종합 전형에서 조금 유리해요.',
      has(s, 'momWrote') && '여섯 군데를 내가 대신 골랐어요. 면접에서 {아이}이/가 할 말이 적어서 종합 전형에서 조금 불리해요.',
      has(s, 'recGone') && '추천은 {친구}이/가 받아서, 추천이 있어야 하는 대학은 못 써요.',
      has(s, 'homeOnly') && '{아이}이/가 집에서 다닐 데와 국립대만 쓰겠다고 했어요.',
      has(s, 'dreamWinter') && '정시에 {목표}을/를 쓰려면, 붙어도 안 갈 대학은 수시에 넣지 마세요.',
      has(s, 'feeSet') && '장학금 서류를 미리 내서 어느 대학에 가든 한 학기에 40만 원까지 덜 내요.',
    ]
      .filter(Boolean)
      .map((t) => tell(s, t))
  function teacher(s, c) {
    if (c.recommended && has(s, 'recKept')) return '“{친구}이랑/랑 겨뤄서 받은 자리예요. 이건 꼭 넣으세요.”'
    if (c.kind === '종합' && has(s, 'selfWrote')) return '“{아이}이/가 써 온 글을 제가 두 번 읽었어요. 여기에 맞아요.”'
    if (c.kind === '종합' && has(s, 'momWrote')) return '“왜 여기냐고 물었더니 {아이}이/가 대답을 못 하더라고요.”'
    if (has(s, 'homeOnly')) return '“집에서 다닐 데로만 골랐어요. {아이}이/가 그러자고 해서요.”'
    if (has(s, 'feeSet')) return '“장학금 서류는 벌써 내셨다면서요. 여기도 넣어 보세요.”'
    return ''
  }
  // ── 꿈꾸던 대학 ──
  const dream = (s) => colleges[s.goal?.id]
  function lost(s) {
    const c = dream(s)
    if (!c || year(s) !== 9 || hiredNow(s) || c.special) return ''
    if (c.recommended && has(s, 'recGone')) return 'gone'
    if (c.recommended && s.turn > 110 && !s.recommendations?.includes(c.school)) return 'rec'
    if (s.turn < 117 || !s.outcomes?.length) return ''
    if (s.offers?.includes(c.id)) return ''
    return s.picks?.includes(c.id) ? 'fail' : 'far'
  }
  const sister = (s) => {
    const c = dream(s)
    if (!c) return null
    const far = (x) => (x.school === c.school ? 0 : 50) + Math.abs(x.cut - c.cut)
    // 추천을 못 받은 대학보다 많이 높은 과는 말이 안 된다.
    return colleges
      .filter((x) => x.id !== c.id && (x.school === c.school || x.major === c.major) && x.cut <= c.cut + 2 && !x.recommended && !x.special && suits(s, x) && !canApply(s, x.id, []))
      .sort((a, b) => far(a) - far(b))[0]
  }
  // 정시로 견주면 작년에 붙은 아이들보다 백분위가 얼마나 모자라나. 모의고사를 안 본 집은 null
  function gap(s) {
    const c = dream(s),
      exam = s.sat || s.mock?.at(-1)
    return c && exam ? { need: Math.round(c.pct), mine: Math.round(pctNow(exam)), short: Math.round(c.pct) - Math.round(pctNow(exam)), group: c.group } : null
  }
  // 꿈꾸던 대학 이야기에서 정한 원서 한 장. 원서 식탁에서 아이가 먼저 말한다(aspiration.js 의 childCard).
  function wish(s, regular) {
    if (year(s) !== 9) return null
    if (!regular) return has(s, 'dreamSide') ? sister(s) || null : null
    const c = dream(s)
    return c && has(s, 'dreamWinter') && !eligibility(s, c) ? c : null
  }
  // 결말의 원서 한 줄. 꿈꾸던 대학에 못 가게 된 뒤에 그 얘기를 다시 꺼낸 집에만 나온다.
  function echo(s, finalId) {
    const c = dream(s)
    if (!c || !['u-dream-bus', 'u-dream-way', 'u-dream-winter'].some((id) => s.seen?.[id] != null)) return ''
    if (finalId === c.id && s.admission === '정시') return `“${c.school}에 수시로는 못 넣었잖아. 정시로 다시 쓰자고 한 겨울이 제일 떨렸어.”`
    if (colleges[finalId]?.school === c.school) return `“원래 가려던 과는 아니어도 ${c.school}에 갔잖아. 버스가 정문에 서면 내가 제일 먼저 내렸어.”`
    return `“버스가 ${c.school} 앞에 서면 나 아직도 창밖을 봐. 그래도 지금 다닌 학교에서 만난 애들이 더 많이 생각나.”`
  }
  return { pick, quiet, full, close, latest, letters, bars, bonus, aid, desk, teacher, dream, lost, sister, gap, wish, echo }
})()
// ── 고등학교의 위기(crux) ── 글은 story/stories-hx.js 에 있다.
// 고1과 고2에는 네 달을 끄는 긴 큰일(affairs.js 의 pickLong)이 한 해에 온다. 위기는 긴 큰일이 없는 다른 한 해에 온다. 고3에는 위의 셋이 안 오는 집에 온다.
// 다섯 장면을 한두 주에 하나씩 겪고 여섯 번째에 끝난다. 한 집에 한 해 하나까지다.
//   s.crux     { id, step 다음 장면, from 시작한 주, at 마지막으로 고른 주, how [장면마다 고른 자리], score 고른 것의 몫, k 걸린 과목, told }
//   s.cruxes   { 이름: { end: good · scar · lost, turn 끝난 달, from 시작한 달, k } }     s.cruxPlan [{ y 몇 학년, id, from, to }]
//   s.cruxWake 끝난 뒤 흐를 줄     s.cruxDrop 앞으로 받을 성적표에서 깎일 과목     s.cruxMute 아이가 먼저 말을 안 거는 세 달
// 갈림길에서 아이가 앞에서 한 말에 맞게 고르고 그동안 고른 것도 괜찮았으면 good, 하나만 되면 scar, 둘 다 안 되면 lost 다.
const crux = (() => {
  const book = () => (typeof cruxBook === 'undefined' ? {} : cruxBook),
    past = (s, id) => s.cruxes?.[id]?.end || '',
    // 장면 사이에 쉬는 주. 시험이나 다른 일이 있으면 한 주쯤 더 밀린다.
    gaps = [0, 1, 1, 1, 1, 1],
    // 고3은 원서를 내기 전에 끝나야 한다.
    latest = 113 * 4,
    // 기숙사에 살거나 회사에 가는 아이의 집에서는 장면이 안 맞는다.
    ours = (s) => !highs[highKind(s)].dorm && highKind(s) !== 'work' && !hiredNow(s)
  // 위기마다 시작할 수 있는 달 [처음, 끝]
  const spans = {
    report: [[89, 92]],
    quit: [[90, 92], [97, 99], [102, 104]],
    paper: [[97, 99], [102, 104]],
    empty: [[105, 107]],
    pair: [[110, 111]],
  }
  const longYear = (s) => {
    const open = s.longHigh && affairs[s.longHigh]?.open,
      at = (open && s.seen[open]) ?? longFrom(s)
    return at < 96 ? 7 : 8
  }
  // 고1에 위기가 먼저 오는 집. 이런 집은 긴 큰일이 고2에 온다(affairs.js 의 longFrom).
  const early = (s) => ours(s) && roll(s, 'crux/first', 0) < 0.45
  const senior = (s) => ours(s) && roll(s, 'senior', 0) >= 0.45
  function draw(s, y, list) {
    const at = ({ id }) => roll(s, 'crux/' + id, 0) ** (1 / ((book()[id].lean?.(s) ?? 1) * (s.flags.met?.includes(`hx-${id}-1`) ? 0.25 : 1)))
    const [best] = list
      .filter(({ id }) => book()[id] && !past(s, id) && !s.seen[`hx-${id}-1`])
      .filter(({ id }) => !book()[id].when || y === 7 || book()[id].when(s))
      .sort((a, b) => at(b) - at(a))
    return best ? { y, ...best } : null
  }
  // 그해에 올 위기. 학년이 시작할 때 한 번 정하고, 정한 달을 놓치면 같은 해의 뒷자리로 한 번 옮긴다.
  function planned(s) {
    const y = year(s)
    if (y < 7 || y > 9 || !ours(s)) return null
    // 한 해에 하나까지다. 고2 12월부터 온 것은 고3의 몫이다.
    if (Object.values(s.cruxes || {}).some((r) => (r.from >= 105 ? 9 : year({ turn: r.from })) === y)) return null
    const old = (s.cruxPlan ||= []).find((r) => r.y === y)
    if (old && (old.id === '' || s.turn <= old.to)) return old.id ? old : null
    // 고2 겨울에 시작하는 위기는 고3의 몫이다.
    const rows = (a, b) => Object.keys(spans).flatMap((id) => spans[id].filter(([from, to]) => from >= a && from <= b && to >= s.turn).map(([from, to]) => ({ id, from, to })))
    let row = null
    if (y < 9 && longYear(s) !== y) {
      // 긴 큰일이 고1에 온 집은 그 일이 끝난 고2 2학기에 되도록 온다.
      const list = y === 7 ? rows(84, 95) : rows(roll(s, 'crux/when', 0) < 0.7 || longFrom(s) > 90 ? 101 : 96, 104)
      row = draw(s, y, list.length ? list : rows(s.turn, 104))
    }
    if (y === 9 && senior(s) && !winter(s)) row = draw(s, y, rows(108, 119))
    s.cruxPlan = [...s.cruxPlan.filter((r) => r.y !== y), row || { y, id: '' }]
    return row
  }
  // 고2 12월부터 고3 봄까지 오는 위기. 고3의 위기가 오는 집 가운데 절반쯤이고, 많이 지친 아이의 집에 더 잘 온다.
  const winter = (s) => senior(s) && (s.cruxes?.empty || s.crux?.id === 'empty' || (s.turn < 108 && roll(s, 'crux/empty', 0) < 0.36 * (book().empty?.lean?.(s) ?? 1)))
  function due(s) {
    if (s.turn >= 105 && s.turn <= 107 && book().empty && ours(s) && winter(s) && !past(s, 'empty')) return { y: 9, id: 'empty', from: 105, to: 107 }
    return planned(s)
  }
  // 곧 위기가 올 집에는 다른 큰일을 새로 시작하지 않는다.
  function hold(s) {
    if (year(s) < 7 || year(s) > 9 || !ours(s) || s.sat) return false
    const row = due(s)
    return (!!row && s.turn >= row.from - 3) || (s.turn >= 102 && s.turn < 105 && winter(s))
  }
  const open = (s, id, from) => {
    openTale(s, id, from)
    // 저절로 지나가지 않고 내가 고른다.
    s.queue[0].mine = true
    return true
  }
  // 이 집에서 제일 약한 과목. 등급이 나온 적이 있으면 그 과목이다.
  const weakest = (s) => {
    const rows = (s.marksLog || []).filter((r) => r.turn >= 84).at(-1)?.rows
    return rows ? rows.reduce((a, r, k) => ((r.band ?? 0) > (rows[a].band ?? 0) || (r.band === rows[a].band && r.score < rows[a].score) ? k : a), 0) : Math.max(0, skills.slice(0, 5).reduce((a, n, k) => (s[n] < s[skills[a]] ? k : a), 0))
  }
  function start(s) {
    if (year(s) < 7 || year(s) > 9 || s.sat || s.week > 2 || s.crux) return false
    const row = due(s)
    if (!row || s.turn < row.from || s.turn > row.to || weekNo(s) - (s.affairEnd ?? -99) < 3 || weekTaken(s)) return false
    const { id } = row,
      page = storyOf(`hx-${id}-1`)
    if (!page || !fits(s, page) || (book()[id].when && !book()[id].when(s))) return false
    s.crux = { id, step: 1, from: weekNo(s), at: weekNo(s), how: [], score: 0, k: weakest(s), told: null }
    return open(s, page.id)
  }
  // 벌어지고 있는 위기의 한 주. 때가 되면 다음 장면을 줄에 세운다. 위기가 있으면 true
  function week(s) {
    const c = s.crux
    if (!c) return false
    if (!book()[c.id] || s.sat || finished(s)) {
      s.crux = null
      return false
    }
    if (s.queue.some((q) => String(q.id).startsWith('hx-'))) return true
    // 도움이 되는 카드를 들고 있으면 한 주에 조금씩 보탬이 된다.
    if (s.role === 'near' || helpDirs(c.id).includes(s.dir)) c.score += 0.12
    const id = `hx-${c.id}-${c.step > 5 ? c.end : c.step}`,
      wait = weekNo(s) - c.at - gaps[c.step - 1],
      late = wait > 0 || (year(s) === 9 && c.id !== 'empty' && weekNo(s) > latest - (6 - c.step) * 1.5)
    if (awayNow(s) || examWeek(s) === s.week || (wait < 0 && !late)) return true
    if (late || !weekTaken(s)) open(s, id, c.told)
    return true
  }
  const helpDirs = (id) => book()[id]?.dirs || ['easy']
  // 아이의 속마음은 둘 가운데 하나다. 0 이면 갈림길의 첫째 보기, 1 이면 둘째 보기가 맞는다.
  const side = (s, id) => +(roll(s, 'crux/side/' + id, 0) < 0.5)
  const fits5 = (s, id, i) => i === side(s, id)
  // stories-hx.js 의 보기가 고를 때마다 부른다. step 은 1~5 이거나 끝의 이름이다.
  function chose(s, id, step, i, n, title, say) {
    const c = s.crux
    if (c?.id !== id) return
    if (typeof step === 'string') return finish(s, id, step)
    c.how[step - 1] = i
    c.score += n
    c.step = step + 1
    c.at = weekNo(s)
    c.told = { title, say, turn: s.turn }
    if (step < 5) return
    const total = c.score + (s.신뢰 >= 68 ? 1 : s.신뢰 < 42 ? -1 : 0)
    c.end = fits5(s, id, i) ? (total >= 2 ? 'good' : 'scar') : total >= 1.5 ? 'scar' : 'lost'
  }
  function finish(s, id, end) {
    ;(s.cruxes ||= {})[id] = { end, turn: s.turn, from: Math.floor(s.crux.from / 4), k: s.crux.k }
    s.crux = null
    s.affairEnd = weekNo(s)
    s.affairRest = 8
    s.cruxWake = { id, end, at: weekNo(s) + 2, used: 0 }
    if (end !== 'lost') return
    const drop = (k, left) => (s.cruxDrop = { k, left, from: s.academic.length })
    if (id === 'report') drop(s.cruxes[id].k, 2)
    if (id === 'empty') {
      drop(s.cruxes[id].k, 1)
      for (const name of ['수학', '영어']) adjust(s, name, -3)
    }
    if (id === 'paper') s.cruxMute = { until: s.turn + 3, cap: s.신뢰 }
    // 절교한 단짝의 이름은 이 장면의 글을 다 읽은 다음 주에 바뀐다(tick).
    if (id === 'pair') s.cruxPart = true
  }
  // 매주 한 번. 남은 손해를 옮긴다.
  function tick(s) {
    if (s.cruxPart) {
      s.cruxPart = null
      s.flags.parted = s.turn
      s.palSore = weekNo(s) + 11
    }
    const mute = s.cruxMute
    if (mute) {
      s.신뢰 = Math.min(s.신뢰, mute.cap)
      if (s.turn >= mute.until) s.cruxMute = null
    }
    const d = s.cruxDrop,
      r = d && s.academic.length > d.from && s.academic.at(-1)
    if (!r) return
    const row = r.rows[d.k]
    if (row) {
      const was = r.score
      row.score = Math.max(20, row.score - 9)
      if (row.band) row.band = Math.min(5, row.band + 1)
      r.score = round(mean(r.rows.filter((q) => !q.art).map((q) => q.score)))
      const at = s.marks.lastIndexOf(was)
      if (at >= 0) s.marks[at] = r.score
    }
    s.cruxDrop = d.left > 1 ? { ...d, left: d.left - 1, from: s.academic.length } : null
  }
  // 다섯 장면 사이와 끝난 뒤에 흐르는 한 줄
  function line(s) {
    const now = weekNo(s),
      apart = (r) => on(s, 'separate') && /\{(짝|다른부모)\}/.test(String(r.t)),
      say = (r) => sceneLine(s, 'affair', r, { affair: true })
    if (awayNow(s)) return null
    if (s.crux) {
      const c = s.crux,
        rows = book()[c.id]?.lines || []
      if (c.step < 3 || (c.used || 0) >= rows.length || now - c.at < 1 || now - (c.line ?? -9) < 2) return null
      const r = rows[c.used || 0]
      c.used = (c.used || 0) + 1
      c.line = now
      return apart(r) ? null : say(r)
    }
    const w = s.cruxWake,
      r = book()[w?.id]?.after?.[w.end]?.[w.used]
    if (!w) return null
    if (!r) return void (s.cruxWake = null)
    // late 는 아이가 다시 말을 거는 날의 줄이다. 세 달이 지나야 나온다.
    if (now < w.at || (r.late && s.cruxMute)) return null
    w.used++
    w.at = now + 4
    return apart(r) ? null : say(r)
  }
  const heavy = (s) => !!s.crux && s.crux.step > 2
  const sub = (s) => skills[(s.crux?.k ?? Object.values(s.cruxes || {}).at(-1)?.k) ?? weakest(s)]
  // 계절 화면과 냉장고의 걱정거리. 되돌릴 수 없게 된 것은 여섯 달 동안 적어 둔다.
  function trouble(s) {
    const c = s.crux,
      e = book()[c?.id]
    if (e && c.step > 1) {
      const weeks = Math.max(1, weekNo(s) - c.from + 1)
      return { id: 'crux', kind: 'affair', who: 'child', name: tell(s, e.name), aid: tell(s, e.tip), tip: tell(s, e.tip), help: { role: ['near'], dir: helpDirs(c.id) }, state: 'on', phase: c.step > 3 ? 'hot' : 'mid', weeks, fresh: weeks < 5 }
    }
    const [id, r] = Object.entries(s.cruxes || {}).at(-1) || []
    if (r?.end !== 'lost' || s.turn - r.turn >= (id === 'paper' ? 3 : 6) || !book()[id]) return null
    const left = tell(s, book()[id].left(s))
    return { id: 'crux', kind: 'scar', who: 'child', name: tell(s, book()[id].name), aid: left, tip: left, help: { role: ['near'], dir: [] }, state: 'on' }
  }
  // 이름표에 적을 것. 지금까지 겪은 장면과 고른 말도 같이 준다.
  function note(s, counted = false) {
    const c = s.crux,
      e = book()[c?.id]
    if (!e || c.step < 2) return null
    const did = c.how.map((i, n) => {
      const page = storyOf(`hx-${c.id}-${n + 1}`)
      return { title: tell(s, page.title), say: tell(s, page.pick[i]?.say || '') }
    })
    return { name: tell(s, e.name), tip: tell(s, e.tip), weeks: Math.max(1, weekNo(s) - c.from + (counted || s.unsaid ? 0 : 1)), step: c.step - 1, did }
  }
  // ── 원서에 남는 것 ──
  function bars(s, c) {
    if (year(s) !== 9) return ''
    if (past(s, 'quit') === 'lost') {
      if (c.recommended) return '무단결석이 있어서 학교 추천은 못 받아요'
      if (c.kind === '종합' && s.성실 < 65) return '무단결석이 많아서 못 써요. 꾸준함이 65를 넘으면 쓸 수 있어요'
    }
    if (past(s, 'paper') === 'lost' && c.kind === '종합' && hasInterview(c) && s.신뢰 < 60) return '면접에서 할 말이 없어서 못 써요. 나와의 사이가 60을 넘으면 쓸 수 있어요'
    if (past(s, 'pair') === 'lost' && c.id === s.goal?.id) return tell(s, '{아이}이/가 수시에는 거기를 안 쓰겠대요')
    return ''
  }
  const bonus = (s) => (past(s, 'paper') === 'good' ? 2 : past(s, 'paper') ? -1.5 : 0) + (past(s, 'quit') === 'good' ? 1 : past(s, 'quit') ? -1.5 : 0)
  const desk = (s) => [
    past(s, 'paper') === 'good' && '{아이}이/가 직접 채운 진로 칸 덕분에 종합 전형에서 조금 유리해요.',
    ...Object.entries(s.cruxes || {}).map(([id, r]) => r.end === 'lost' && book()[id]?.left(s)),
  ]
  // 졸업 편지에 돌아오는 한 문장. 되돌리지 못한 일, 후련하게 풀린 일, 상처가 남은 일 차례로 꺼낸다. 고2 때 쓴 서랍 편지에는 그 뒤의 일이 안 나온다.
  function echo(s, sad) {
    const rows = Object.entries(s.cruxes || {}).filter(([id, r]) => book()[id] && (!sad || (r.turn < 105 && r.end !== 'good')))
    for (const end of sad ? ['lost', 'scar'] : ['lost', 'good', 'scar']) {
      const row = rows.find(([, r]) => r.end === end)
      if (row) return book()[row[0]].letter[end]
    }
    return ''
  }
  return { start, week, hold, early, tick, line, heavy, senior, side, sub, fits: fits5, chose, trouble, note, bars, bonus, desk, echo, past }
})()
