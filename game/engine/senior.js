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
    if (year(s) !== 9 || s.turn > 112 || hiredNow(s) || ids().some((id) => s.affairs?.[id] != null || s.eased?.[id] != null) || roll(s, 'senior', 0) >= odds) return ''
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
    if (year(s) !== 9 || s.turn > 111 || hiredNow(s) || s.affair || ids().some((id) => s.affairs?.[id] != null) || roll(s, 'senior', 0) >= odds) return false
    const at = (id) => roll(s, 'senior/' + id, 0) ** (1 / weigh(s, id))
    return !affairs.rival.when(s) || at('susi') > at('rival')
  }
  // 이 이야기들로 바쁜 달인가. 큰일이 끝난 집도 원서를 내기 전까지는 다른 이야기가 비킨다.
  const full = (s) => year(s) === 9 && s.turn < 114 && (ids().some((id) => s.affair?.id === id || s.affairs?.[id] != null) || s.queue.some((q) => /^u-dream-/.test(q.id)) || ['u-dream-bus', 'u-dream-way'].some((id) => s.seen?.[id] >= s.turn - 1))
  const letters = (s) => (has(s, 'fourOnly') ? 4 : 6)
  function bars(s, c) {
    if (c.recommended && has(s, 'recGone')) return tell(s, '추천은 {친구}이/가 받게 됐어요')
    if (has(s, 'homeOnly') && !c.national && !c.free && !offerCosts(s, c).local) return '집에서 다닐 데와 국립대만 쓰기로 했어요'
    return ''
  }
  function bonus(s, c) {
    if (c.kind !== '종합') return 0
    return (has(s, 'selfWrote') ? 2 : 0) + (has(s, 'recSwap') && hasInterview(c) ? 1.5 : 0) - (has(s, 'momWrote') ? 3 : 0)
  }
  const aid = (s) => (has(s, 'feeSet') ? 40 : 0)
  const desk = (s) =>
    [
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
