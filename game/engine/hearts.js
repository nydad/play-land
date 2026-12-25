'use strict'
// 이 집 아이의 첫사랑이 언제 누구와 시작되고 어디까지 왔는지, 그리고 소소한 하루가 언제 오는지를 정한다.
//
// 첫사랑   집마다 줄거리 하나가 뽑힌다. 이야기는 stories-l.js 에, 흐르는 줄은 feed-l.js 에 있다.
//   s.heart = {
//     id      줄거리(아래 plots 의 열쇠)          from  시작한 달          turn  마지막으로 겪은 달
//     trust   아이가 나한테 얼마나 말해 주나. 0 이상이면 먼저 말하고, 아래면 입을 닫는다
//     state   like 좋아한다 · dating 사귄다 · friend 친구로 남았다 · over 헤어졌다 · gone 이사 와서 끊겼다
//     step    몇 편째까지 겪었나              note  그 줄거리에서만 쓰는 표시
//   }
//     side    w-love- 이야기(stories-w.js)를 마지막으로 겪은 달, sides 는 그 수
//   gloves 는 예전부터 있던 이야기(stories-f.js 의 f-shampoo 부터)라 s.heart 에 적지 않고 겪은 이야기로 안다.
// 소소한 하루   stories-s.js. 반년에 하나쯤, 집마다 다른 달에 온다. s.small 에 온 달을 적는다. 한 장으로 끝나는 대신 언제나 내가 고른다.
const hearts = (() => {
  const plots = {
    gloves: { w: 1.5, first: 'f-shampoo' },
    eraser: { w: 1, first: 'l-eraser-half' },
    pal: { w: 1, first: 'l-pal-photo' },
    refuse: { w: 1, first: 'l-refuse-letter' },
    secret: { w: 1, first: 'l-secret-hair' },
    breakup: { w: 1, first: 'l-breakup-told' },
    library: { w: 1, first: 'l-library-weekend' },
    silent: { w: 1, first: 'l-silent-piano' },
  }
  // 이 집의 줄거리. 하던 집은 하던 줄거리를 그대로 가고, 앞 판에서 본 줄거리는 다음 판에 거의 안 온다.
  function plotOf(s) {
    if (s.heart?.id) return s.heart.id
    if (s.seen?.['f-shampoo'] != null) return 'gloves'
    const rows = Object.entries(plots).map(([id, p]) => [id, p.w * (s.flags?.met?.includes(p.first) ? 0.05 : 1)])
    let at = roll(s, 'heart', 0) * rows.reduce((n, r) => n + r[1], 0)
    return (rows.find((r) => (at -= r[1]) <= 0) || rows.at(-1))[0]
  }
  const is = (s, ...ids) => ids.includes(plotOf(s)),
    // 아이가 친구 일로 많이 힘든 때에는 이 얘기를 꺼내지 않는다.
    calm = (s) => typeof aching !== 'function' || !aching(s),
    // 멀리 이사하면 하던 얘기가 거기서 끝난다. 같은 학교라서 이어지던 둘(pal, silent)은 전학만 해도 끝난다.
    left = (s) => !!s.heart && (s.flags?.movedFar >= s.heart.from || (['pal', 'silent'].includes(s.heart.id) && s.flags?.newSchool >= s.heart.from)),
    // 첫 편이 올 수 있나
    starts = (s, id) => !s.heart && is(s, id) && calm(s),
    // 그다음 편이 올 수 있나. 앞의 일이 있고 네 달은 지나야 한다.
    goes = (s, id, gap = 4) => s.heart?.id === id && s.turn - s.heart.turn >= gap && !left(s) && s.heart.state !== 'gone' && calm(s),
    // 그 사이에 부모가 고르는 일(stories-w.js 의 w-love-)이 올 수 있나. 아직 좋아하거나 사귀는 동안만 온다.
    side = (s, ids, gap = 3) => !!s.heart && ids.includes(s.heart.id) && ['like', 'dating'].includes(s.heart.state) && s.turn - Math.max(s.heart.turn, s.heart.side ?? -99) >= gap && !left(s) && calm(s),
    tells = (s) => (s.heart?.trust ?? 0) >= 0,
    state = (s) => (left(s) ? 'gone' : s.heart?.state || ''),
    note = (s) => s.heart?.note || ''
  // 보기의 leave 에 적는다. trust 만큼 말문이 열리거나 닫힌다.
  const mark =
    (id, trust, more = {}) =>
    (s) => {
      // 누구인지 몰래 알아보던 날(play-love.js)이 첫 말문을 정한다. 비밀을 지켜 준 집은 한 칸 열려서, 들킨 집은 한 칸 닫혀서 시작한다.
      s.heart ||= { id, from: s.turn, turn: s.turn, trust: s.flags?.plays?.love?.lean || 0, state: 'like', step: 0, note: '' }
      Object.assign(s.heart, { turn: s.turn, step: s.heart.step + 1, trust: limit(s.heart.trust + trust, -2, 2) }, more)
    }
  // w-love- 의 보기가 부른다. 줄거리가 몇 편째인지(turn, step, state)는 안 건드리고 말문만 움직인다.
  const lean = (s, trust) => {
    if (s.heart) Object.assign(s.heart, { side: s.turn, sides: (s.heart.sides || 0) + 1, trust: limit((s.heart.trust || 0) + trust, -2, 2) })
  }
  // 첫 이야기가 오기 전에 흐르는 조짐. 초6 봄부터, 첫 이야기가 올 수 있는 달의 한 해 전부터 두세 달에 한 번 나온다. 이름은 말하지 않는다.
  function omen(s) {
    const first = plots[plotOf(s)].first,
      e = storyOf(first),
      from = turnOf(e?.from || e?.at?.[0] || '')
    if (s.turn < 36 || !from || s.turn < from - 12 || s.seen?.[first] != null || s.turn > turnOf(e.to || e.at.at(-1))) return null
    if (s.affairs?.leak != null || s.hush > 0 || examPhase(s) === 0 || !calm(s) || (early(s) && s.week % 2) || weekNo(s) - (s.flags.heartOmen ?? -99) < 10) return null
    const row = feedLine(s, 'heart')
    if (row) s.flags.heartOmen = weekNo(s)
    return row
  }
  // 흐르는 한 줄. 두 달에 한 번쯤, 그 줄거리의 지금 형편에 맞는 것만 나온다.
  function line(s) {
    if (!s.heart) return omen(s)
    if (left(s) || s.hush > 0 || examPhase(s) === 0 || !calm(s)) return null
    if (weekNo(s) - Math.max(s.heart.line ?? -99, s.heart.turn * 4 + 2) < (early(s) ? 9 : 7) || (early(s) && s.week % 2)) return null
    const row = feedLine(s, 'heart')
    if (row) s.heart.line = weekNo(s)
    return row
  }

  // ── 결말에 남는 한 줄 ──
  // 칸은 상태마다 한 줄. 어디까지 겪었느냐에 따라 말이 달라지는 칸은 함수다.
  const was = (s, id) => s.seen?.[id] != null
  const last = {
    eraser: {
      dating: '초6 때 짝꿍이던 {그애}이랑/랑은 고3 겨울부터 사귄다. 반으로 자른 지우개는 둘 다 아직 필통에 있다.',
      friend: '초6 때 짝꿍이던 {그애}이랑/랑은 지금도 가끔 밥을 먹는다. {아이} 필통에는 그때 받은 반쪽 지우개가 아직 있다.',
      like: '초6 때 짝꿍 {그애}이/가 잘라 준 지우개는 {아이} 책상 서랍에 있다. 방을 치울 때도 그건 못 버리게 했다.',
    },
    pal: {
      dating: '중학교 때 {친구}만 보던 {그애}은/는 고등학교 때 {아이}이랑/랑 사귀었다. 둘은 아직 만나고, {친구}은/는 볼 때마다 자기 덕이라고 한다.',
      friend: '{아이}이/가 좋아하던 {그애}은/는 {친구}을/를 좋아했다. 셋은 졸업하고도 같이 떡볶이를 먹는다. 그 얘기는 아무도 안 꺼낸다.',
      like: '{아이}이/가 좋아하던 {그애}은/는 {친구}을/를 좋아했다. 그 셋이 찍은 사진은 아직 {아이} 폰에 있다.',
    },
    refuse: {
      dating: '중학교 때 {아이}한테 고백했다가 거절당한 {그애}이/가 고3 때는 고백을 받았다. 둘은 지금도 사귄다.',
      friend: (s) => '{아이}은/는 중학교 때 {그애} 고백을 거절했다. ' + (was(s, 'l-refuse-bus') ? '고3 때 버스에서 그 일을 사과했고, 지금은 만나면 밥을 먹는 사이다.' : '한동안 어색했는데 졸업할 때는 둘이 사진도 찍었다.'),
      like: '중학교 때 {그애}이/가 {아이}한테 준 고백 편지는 아직 {아이} 책상 맨 아래 서랍에 있다. 둘이 사귄 적은 없다.',
    },
    secret: {
      dating: '편의점 앞에서 처음 본 노란 머리 {그애}은/는 이제 미용실에서 일한다. {아이} 머리도 내 머리도 {그애}이/가 자른다.',
      friend: '{아이}이/가 숨기고 만나던 {그애}이랑/랑은 친구로 남았다. {그애}이/가 일하는 미용실에서 우리 식구는 반값이다.',
      over: '{아이}이/가 숨기고 만나던 {그애}이랑/랑은 고등학교 때 헤어졌다. 나는 그 얘기를 {친구} 엄마한테 듣고 알았다.',
      like: '편의점 앞에서 본 노란 머리 {그애}이/가 {아이} 첫사랑이었다는 것을 나는 졸업할 때가 돼서야 알았다.',
    },
    breakup: {
      dating: (s) => (was(s, 'l-breakup-end') ? '고2에 헤어진 {그애}이랑/랑은 고3 때 다시 만났다. 이번에는 싸우면 그날 안에 풀기로 했단다.' : '{아이}은/는 고1 때부터 만난 {그애}이랑/랑 아직 사귄다. 해마다 {그애} 생일에는 우리 집 부엌이 밀가루투성이가 된다.'),
      friend: '고2에 헤어진 {그애}이랑/랑은 고3 때 같은 독서실을 다녔다. 졸업식 날 둘이 사진을 한 장 찍었다.',
      over: '{아이}은/는 고2에 {그애}이랑/랑 헤어지고 몇 달을 힘들어했다. 지금은 {그애} 생일이 며칠이었는지 가끔 헷갈린다고 한다.',
    },
    library: {
      dating: '토요일마다 도서관에 같이 다니던 {그애}이랑/랑 {아이}은/는 졸업하고도 만난다. 둘은 아직도 도서관에서 만난다고 한다.',
      friend: (s) => '{아이}이랑/랑 토요일마다 도서관에 다니던 {그애}은/는 ' + (was(s, 'l-library-apply') ? '제주로 갔다. 시험 때마다 컵라면 사진을 서로 보낸다고 한다.' : '친구로 남았다. 어려운 문제가 나오면 아직도 서로 사진을 찍어 보낸다.'),
      over: '{아이}은/는 {그애}이랑/랑 토요일마다 도서관에서 같이 공부했다. 그만 만난 뒤에도 토요일 아침 아홉 시면 일어났다.',
      like: '{아이}은/는 {그애}이랑/랑 토요일마다 도서관에서 같이 공부했다. 그때 쓴 수학 공책에는 {그애} 글씨가 절반이다.',
    },
    silent: {
      like: '{아이}은/는 중1 때부터 좋아한 {그애}한테 끝까지 말을 안 했다. 졸업식 날 찍은 단체 사진에는 둘이 양쪽 끝에 서 있다.',
      friend: '{아이}은/는 중1 때부터 좋아한 {그애}한테 졸업 축하한다는 말만 하고 왔다. 좋아했다는 말은 나한테만 했다.',
    },
    gloves: {
      dating: '{아이}은/는 중학교 때 만난 {그애}이랑/랑 아직 만난다. 한 짝씩 나눠 낀 장갑은 올겨울에도 꺼냈다.',
      over: '{그애}이랑/랑 한 짝씩 나눠 끼던 장갑은 아직 내 양말 서랍에 있다. {아이}은/는 달라고 한 적이 없다.',
      like: '중학교 때 {아이}이/가 좋아하던 {그애}이/가 준 지우개는 비닐도 안 뜯은 채로 서랍에 있다.',
    },
  }
  // 첫사랑이 어떻게 됐는지 한 줄. 그런 일이 없던 집은 빈 글이다.
  function ending(s) {
    if (s.heart) {
      const now = state(s),
        rows = last[s.heart.id],
        row = now === 'gone' ? (s.flags?.movedFar >= s.heart.from ? '이사하면서' : '전학하면서') + ' {그애}이랑/랑은 연락이 끊겼다. 첫사랑이 어디 사는지 {아이}도 이제 모른다고 한다.' : rows?.[now] || rows?.like || rows?.over || ''
      return tell(s, typeof row === 'function' ? row(s) : row)
    }
    if (s.seen?.['f-shampoo'] == null) return ''
    return tell(s, last.gloves[s.seen['f-july'] != null ? 'over' : typeof dating === 'function' && dating(s) ? 'dating' : 'like'])
  }

  // ── 소소한 하루 ──
  // 여기서 부른 이야기의 수. 그만큼 보통 이야기가 자리를 비킨다(calendar.js 의 smallSeats).
  // stories-w.js 의 일은 새로 얹힌 멈춤이라 두 자리로 센다. 그래야 한 판에 멈추는 수가 그대로다.
  const seats = (s) => (s.small?.length || 0) + (s.heart?.step || 0) + 2 * ((s.heart?.sides || 0) + Object.keys(s.seen || {}).filter((id) => id.startsWith('w-trip-')).length)
  // 반년에 하나. 그 반년의 어느 달에 올지는 집마다 다르고, 그달이 안 되면 다음 달로 미룬다.
  // 고등학교에 가기 전에 한 번은 건너뛰고, 고1 무렵에 한 번은 반년에 둘이 온다. 모두 열넷에서 열여섯이다.
  const halfOf = (turn) => Math.floor(turn / 6),
    draw = (s, key, from, n) => from + Math.floor(roll(s, 'small/' + key, 0) * n)
  function smallTurn(s) {
    const half = halfOf(s.turn),
      more = half === draw(s, 'more', 14, 2),
      had = (s.small || []).filter((t) => halfOf(t) === half).length,
      at = draw(s, half + '/' + had, 0, more ? 3 : 5) + (had ? 3 : 0)
    return had <= +more && half !== draw(s, 'none', 5, 9) && s.turn % 6 >= at && s.turn > START && s.turn - (s.small?.at(-1) ?? -9) >= 2
  }
  // now 는 몇 주째 고를 일이 없어서 지금 하나가 있어야 할 때다(calendar.js 의 keepPace). 이때 온 만큼 그 반년의 차례가 준다.
  function small(s, taken, may = () => true, now = false) {
    if (typeof storiesS === 'undefined' || !storiesS.length || !(now || smallTurn(s))) return ''
    // 벌써 멈출 일이 있는 달은 비켜 간다. 조용한 달에 와야 멈추는 횟수가 늘지 않는다. 그 반년의 마지막 달이면 그냥 온다.
    if (!now && s.turn % 6 < 5 && s.queue.some((q) => !['season', 'mock', 'yearend'].includes(q.kind) && !passesBy(s, q))) return ''
    const met = s.flags.met || [],
      ready = storiesS.filter((e) => {
        const a = turnOf(e.from),
          b = turnOf(e.to)
        return s.turn >= a && s.turn <= b && (!e.months || e.months.includes(month(s))) && s.seen[e.id] == null && !taken.includes(e.id) && !affairHushes(s, e) && fits(s, e) && may(e)
      })
    if (!ready.length) return ''
    // 넷에 하나는 내 하루(own)고 나머지는 아이의 하루다. 바로 앞에 온 것과 덜 닮은 것이 먼저 온다. 승부수가 든 날은 조금 더 자주 부른다.
    // 잘 오는 이야기가 집마다 다르다. 절반쯤은 좀처럼 안 온다.
    const mine = ready.filter((e) => e.own),
      kids = ready.filter((e) => !e.own),
      list = mine.length && (!kids.length || roll(s, 'small/own') < 0.24) ? mine : kids
    const w = (e) => (e.months?.length < 6 ? 2.2 : 1) * (met.includes(e.id) ? 0.08 : 1) * (typeof dares !== 'undefined' && dares[e.id] ? 1.4 : 1) * (roll(s, 'mine/' + e.id, 0) < 0.45 ? 0.2 : 1) * 0.3 ** alike(s, e, taken) * (s.topics.at(-1) === e.topic ? 0.4 : 1) * storyLean(s, e)
    let at = roll(s, 'small/pick') * list.reduce((n, e) => n + w(e), 0)
    const e = list.find((x) => (at -= w(x)) <= 0) || list.at(-1)
    ;(s.small ||= []).push(s.turn)
    return e.id
  }
  return { plots, plotOf, is, starts, goes, side, lean, tells, state, note, mark, line, ending, small, seats }
})()
