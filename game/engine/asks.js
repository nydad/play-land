'use strict'
// 해마다 3월에 아이와 짝과 담임이 냉장고에 붙이는 부탁. 화면은 yearturn.js, 글은 asklines.js 에 있다.
//   asks.tasks(s, turn)       그달에 놓을 일감 [{ kind: 'asks', week }]
//   asks.offers(s)            올해의 부탁 [{ who, key, lv, need, line, was, per, sub }]. 그 집이 그냥 살면 되는 만큼보다 조금 위를 낸다
//   asks.take(s, 몇째)         별을 붙이고 한 해를 시작한다
//   asks.month(s)             달을 닫을 때. 다 채운 달에 종이 한 장과 한 걸음 더(up), 2월에는 도장
//   asks.line(s)              모자라거나 거의 다 된 달에 그 사람이 하는 말 한 줄(course.js 의 weekTick)
//   asks.now(s)               별 붙인 부탁이 어디까지 왔나 { row, text, brief, state, hot }. 없으면 null
//   asks.strip(s)             계절 화면 맨 위의 한 줄
//   asks.settle(s)            한 해의 끝. [{ who, key, need, got, ok, star … }]. 여러 번 불러도 한 번만 준다
//   asks.tag(s, 'dir', 카드)   계절 카드가 별 붙인 부탁에 맞으면 꼬리표
//   asks.leak(s, 살림, 값)     별 붙인 통장 부탁이 있을 때 그 살림으로 세 달에 몇 달이나 적자(또는 마이너스)인가
//   asks.slip(s, 드는 돈)      그 돈을 쓰면 이번 달을 놓치나. 놓치면 이번 달에 써도 되는 돈 { room }, 아니면 null
//   asks.memo(s, r) rule words fact said   부탁 한 장에 적을 글
//   asks.thanks(s)            작년에 별 붙인 부탁을 해낸 집에서 그 사람이 3월에 하는 말
//   asks.record(s)            결말에 남길 여덟 해의 도장
// 못 해내도 깎이는 것은 없다. 지난 달들은 s.history 와 s.record 에 있어서 저장에는 부탁과 결과만 적는다.
{
  const lessonsIn = (board) => lessonCount(board || []),
    nightsOf = (board, ok) => (board || []).filter(ok).length,
    // 한 달은 네 주다. 같은 저녁을 한 달 보내면 네 번이다.
    weeks = 4,
    dorm = (s) => !!highs[highKind(s)].dorm,
    vowed = (s, ...keys) => (s.vows || []).some((v) => !v.broke && keys.includes(v.key)),
    apart = (s) => on(s, 'separate'),
    hobbyOf = (rows) => {
      const n = [1, 2, 3, 4, 5].map((k) => sum(rows.map((r) => nightsOf(r.board, (x) => x === 'hobby:' + k) * weeks)))
      return { n: Math.max(...n), k: indexMax(n) + 1 }
    }
  // 중학교와 고등학교에 막 간 해. 학원이 늘고 쉬는 저녁과 취미가 줄어서, 작년 것을 그대로 바라면 아무도 못 한다.
  const fresh = (y) => [4, 7].includes(y),
    high = (y) => +(y > 6)
  // ── 얼마를 부탁하나 ──
  // 어려움(lv) 1 쉬움, 2 보통, 3 어려움. 부탁을 잊고 살아도 되는 집이 열에 다섯, 셋, 하나쯤이 되게 여든네 집을 굴려서 맞췄다.
  // 자동 부모보다 사람이 잘하니 거기서 한 걸음 더 올렸다. 작년에 그보다 많이 했으면 작년보다 위를 부른다.
  const climb = (base, by, top) => (c) => {
    const old = fresh(c.y) ? null : c.old
    if (old != null && old >= top) return null
    return Math.min(top, Math.max(base[c.lv - 1], old == null ? 0 : old + by[c.lv - 1]))
  }
  const five = (n) => Math.round(n / 5) * 5
  // 의욕이나 피곤함처럼 0부터 100까지인 것은 선을 집마다 다르게 긋는다. 작년과 지금의 가운데에서 그 학년에 흔히 움직이는 만큼을 옮긴다.
  // shift 는 초5부터 고3까지. 좋아지는 쪽이 양수다.
  function mark(c, { stat, shift, step, down = false, from, to }) {
    const now = c.s[stat],
      last = c.was ? mean(c.was.map((r) => r[c.k.field])) : now,
      way = down ? -1 : 1,
      line = five((last + now) / 2 + way * (shift[c.y - 2] + step * (c.lv - 2)))
    // 벌써 그만큼 좋은 집에는 부탁할 것이 없다.
    if (down ? line < from : line > to) return null
    return { need: c.y === 9 ? 7 : 8, line: limit(line, from, to) }
  }
  // who 누가, about 무엇을 보나(같은 것을 보는 부탁은 한 해에 하나만), unit 세는 말
  // set 이 해 이 어려움의 목표 { need, line(선), per(일주일에) } 또는 수 하나. null 이면 낼 것이 없다
  // each 그 달을 셀까, count 한 해를 한꺼번에 셈하는 부탁, may 이 집에 낼 수 있나, vow 다짐과 같은 내용
  // help 계절 카드 가운데 무엇이 도움이 되나. 저녁으로 세는 부탁은 시간표를 직접 견준다(fits)
  const kinds = {
    table: { who: 'child', about: 'table', art: 'family', unit: '번', set: climb([40, 60, 84], [4, 8, 20], 104), count: (s, rows) => sum(rows.map((r) => nightsOf(r.board, (k) => k === 'family') * weeks)), may: (s) => !dorm(s) && !apart(s), fits: (b) => nightsOf(b, (k) => k === 'family'), vow: 'table' },
    light: { who: 'child', about: 'load', art: 'academy', unit: '달', set: (c) => ({ need: [7, 8, 10][c.lv - 1] - (c.y === 9), per: limit(Math.ceil(c.avg.lessons - 0.4) - 1, 1, 4) }), each: (r, a) => lessonsIn(r.board) <= a.per, may: (s, avg) => !dorm(s) && avg.lessons >= 1.6, fits: (b, a) => +(lessonsIn(b) <= a.per), vow: 'two none' },
    hobby: { who: 'child', about: 'hobby', art: 'hobby', unit: '번', set: (c) => climb(high(c.y) ? [40, 56, 76] : [48, 72, 92], [4, 12, 20], 132)(c), count: (s, rows) => hobbyOf(rows).n, may: (s) => !dorm(s), fits: (b) => Math.max(...[1, 2, 3, 4, 5].map((k) => nightsOf(b, (x) => x === 'hobby:' + k))) },
    drive: { who: 'child', about: 'drive', art: '열정', unit: '달', field: 'drive', set: (c) => mark(c, { stat: '열정', shift: [4, 0, -2, -2, -2, 0, 0, 2], step: 5, from: 35, to: 90 }), each: (r, a) => r.drive >= (a.line ?? 55), help: { dir: ['like'] } },
    us: { who: 'partner', about: 'couple', art: '부부', unit: '달', set: (c) => climb([4, 6, 9].map((n) => n - (c.y === 9)), [1, 2, 3], 12 - (c.y === 9))(c), each: (r) => r.role === 'us', may: (s) => !apart(s), help: { role: ['us'] }, vow: 'us' },
    bond: { who: 'partner', about: 'couple', art: '부부', unit: '달', field: 'bond', set: (c) => mark(c, { stat: '부부', shift: [-3, -4, -3, 3, 0, 1, 2, 2], step: 5, from: 35, to: 85 }), each: (r, a) => r.bond >= (a.line ?? 50), may: (s) => !apart(s) && s.부부 >= 35, help: { role: ['us'] }, vow: 'us' },
    black: { who: 'partner', about: 'money', art: '현금', unit: '달', set: (c) => (c.old == null || c.old > 9 ? null : Math.min(12 - (c.y === 9), Math.max([6, 7, 9][c.lv - 1], c.old + c.lv))), each: (r) => r.cash >= 0, may: (s) => s.현금 >= 0, help: { role: ['work'], dir: ['save'] }, vow: 'red' },
    even: { who: 'partner', about: 'money', art: '현금', unit: '달', set: (c) => limit(Math.max(Math.round(((c.old ?? 7) + 6) / 2) + c.lv - 1, (c.old ?? 0) + c.lv - 2) - (fresh(c.y) ? 2 : 0) - (c.lv < 3), 4, 12 - (c.y === 9)), count: (s, rows, a) => rows.filter((r, i) => (i ? rows[i - 1].cash : (a.from?.cash ?? 1e9)) <= r.cash).length, help: { role: ['work'], dir: ['save'] } },
    save: { who: 'partner', about: 'money', art: '현금', unit: '돈', set: (c) => (c.s.family.diff === 2 ? [50, 150, 300] : [100, 300, 500])[c.lv - 1], count: (s, rows, a) => Math.round(s.현금 - a.from.cash), may: (s) => ![3, 4, 7].includes(year(s)), help: { role: ['work'], dir: ['save'] } },
    tired: { who: 'teacher', about: 'load', art: '피로', unit: '달', field: 'tired', set: (c) => mark(c, { stat: '피로', shift: [0, 0, -6, -1, -1, -5, 3, -5], step: 6, down: true, from: 25, to: 65 }), each: (r, a) => r.tired < (a.line ?? 55), help: { dir: ['easy'] }, vow: 'tired' },
    stress: { who: 'teacher', about: 'stress', art: '스트레스', unit: '달', field: 'stress', set: (c) => mark(c, { stat: '스트레스', shift: [1, -3, -6, -1, 2, -7, 4, 1], step: 5, down: true, from: 25, to: 70 }), each: (r, a) => r.stress < (a.line ?? 60), help: { dir: ['easy'] } },
    subject: { who: 'teacher', about: 'study', art: 'self', unit: '점', set: (c) => { const n = [9, 9, 9, 8, 7, 11, 10, 6][c.y - 2] + [-3, 0, 2][c.lv - 1]; return Math.max(n, Math.round((n + (c.old ?? 0)) / 2)) }, count: (s, rows, a) => Math.floor((s.asks?.sat?.[a.sub] ?? s[skills[a.sub]]) - a.from.skills[a.sub]), help: { dir: ['study'] } },
    rest: { who: 'teacher', about: 'load', art: 'rest', unit: '달', set: (c) => ({ need: [5, 7, 9][c.lv - 1], per: limit(Math.floor(c.avg.rest) + 1, 1, 3) }), each: (r, a) => nightsOf(r.board, (k) => k === 'rest') >= a.per, may: (s, avg) => !dorm(s) && avg.rest < 2.5, fits: (b, a) => +(nightsOf(b, (k) => k === 'rest') >= a.per), vow: 'rest' },
  }
  const people = ['child', 'partner', 'teacher'],
    askTurn = (y) => (y === 2 ? START + 1 : y * 12),
    // 고3은 2월에 결말이 온다. 1월을 닫으면서 도장을 찍는다.
    lastOf = (y) => (y === 9 ? 118 : y * 12 + 11),
    monthsOf = (y) => lastOf(y) - y * 12 + 1,
    inMonths = (a) => kinds[a.key].unit === '달',
    counted = (a) => inMonths(a) || kinds[a.key].unit === '번'

  // ── 달마다 남은 것 ──
  const rowAt = (h, r) => ({ ...r, board: h.board, role: h.role, cash: h.cash, turn: h.turn })
  const liveRow = (s) => ({ turn: s.turn, board: s.board, role: s.role, cash: s.현금, tired: s.피로, stress: s.스트레스, drive: s.열정, bond: s.부부 })
  // 그 학년의 달들. live 면 아직 안 닫은 이번 달도 지금 값으로 넣는다.
  function rowsOf(s, y, live = false) {
    const rows = s.history.filter((h) => Math.floor(h.turn / 12) === y && h.turn <= lastOf(y)).map((h) => rowAt(h, s.record.find((r) => r.turn === h.turn) || {}))
    if (live && year(s) === y && s.turn <= lastOf(y) && !rows.some((r) => r.turn === s.turn)) rows.push(liveRow(s))
    return rows
  }
  const countOf = (s, a, rows) => (kinds[a.key].count ? kinds[a.key].count(s, rows, a) : rows.filter((r) => kinds[a.key].each(r, a)).length)

  // ── 3월의 부탁 ──
  function tasks(s, turn) {
    const y = year({ turn })
    if (turn !== s.turn || y < 2 || y > 9 || turn !== askTurn(y) || s.asks?.y === y) return []
    return [{ kind: 'asks', week: y === 2 ? 2 : 0 }]
  }
  const start = (s) => ({ cash: Math.round(s.monthStart ?? s.현금), skills: skills.map((k) => s[k]) })
  // 세 장의 어려움은 서로 다르고, 누구 것이 어려운지는 해마다 돌아간다.
  const levelOf = (s, who, y) => 1 + ((((people.indexOf(who) * (s.seed % 2 ? 2 : 1) + y + s.seed) % 3) + 3) % 3)
  function offers(s) {
    const y = year(s),
      before = rowsOf(s, y - 1),
      was = before.length >= 6 ? before : null,
      boards = (was || [{ board: s.board }]).map((r) => r.board),
      avg = { lessons: mean(boards.map(lessonsIn)), rest: mean(boards.map((b) => nightsOf(b, (k) => k === 'rest'))) },
      log = s.askLog || [],
      last = log.at(-1)?.y === y - 1 ? log.at(-1) : null,
      from = start(s),
      taken = [],
      out = []
    for (const who of people) {
      const lv = levelOf(s, who, y),
        rows = Object.entries(kinds)
          .filter(([key, k]) => k.who === who && (!k.may || k.may(s, avg)) && !(k.vow && vowed(s, ...k.vow.split(' '))) && !taken.includes(k.about))
          .map(([key, k]) => {
            const a = { who, key, from }
            if (key === 'subject') a.sub = weakOrder(s)[0]
            // 작년 값. 돈과 점수는 지난 3월에 적어 둔 것이 있어야 안다.
            const tally = (z) => (key === 'save' || key === 'subject' ? (last?.from ? countOf(s, { ...z, from: last.from }, []) : null) : was ? countOf(s, { ...z, from: last?.from }, was) : null)
            // 어려운 것을 낼 자리가 없으면 한 단계씩 낮춘다.
            for (let n = lv; n && a.need == null; n--) {
              const got = k.set({ s, k, y, lv: n, was, avg, get old() { return tally(a) } })
              if (got == null) continue
              Object.assign(a, { lv: n }, typeof got === 'number' ? { need: got } : got)
            }
            const old = a.need == null ? null : tally(a)
            if (old != null) a.was = old
            return a
          })
          // 작년에 벌써 끝까지 해낸 것은 부탁이 안 된다.
          .filter((a) => a.need != null)
      // 요 두 해 사이에 한 부탁은 뒤로 미룬다. 네 가지가 돌아가며 온다.
      const late = (a) => log.reduce((n, r) => (r.list.some((x) => x.key === a.key) ? r.y : n), -9),
        // 세 장의 어려움이 서로 달라야 고를 맛이 난다. 정한 어려움으로 낼 수 있는 것이 먼저다.
        wait = (a) => (lv - a.lv) * 20 + (y - late(a) > 2 ? 0 : 9 - (y - late(a))),
        best = rows.sort((a, b) => wait(a) - wait(b) || roll(s, 'asks/' + a.key, y) - roll(s, 'asks/' + b.key, y))[0]
      if (!best) continue
      taken.push(kinds[best.key].about)
      out.push(best)
    }
    return out
  }
  function take(s, star, list = offers(s)) {
    if (!list.length) return null
    s.asks = { y: year(s), star: limit(star, 0, list.length - 1), list: list.map(({ from, ...a }) => a), from: start(s) }
    return s.asks
  }
  function auto(s, item) {
    if (s.asks?.y !== year(s)) {
      const list = offers(s)
      take(s, Math.floor(roll(s, 'asks/auto') * list.length), list)
    }
    s.queue = s.queue.filter((q) => q !== item)
  }

  // ── 어디까지 왔나 ──
  const full = (s, a) => ({ ...a, from: s.asks.from })
  function standingOf(s, a) {
    const y = s.asks.y,
      rows = rowsOf(s, y),
      got = countOf(s, full(s, a), rows),
      // 고3 과목은 수능 본 달의 실력으로 센다. 그 뒤로는 남은 달이 없다.
      left = a.key === 'subject' && y === 9 ? Math.max(0, 117 - s.turn) : monthsOf(y) - rows.length,
      months = inMonths(a),
      more = Math.max(0, a.need - got),
      // 돈은 한 달에 250만 원을 넘게 모아야 하면 안 되는 것으로 본다.
      far = months ? more > left : more > left * { 번: 7 * weeks, 점: 6, 돈: left < 4 ? 250 : 1e9 }[kinds[a.key].unit]
    return { got, more, left, state: !more && (counted(a) || !left) ? 'done' : far ? 'lost' : months && more === left ? 'tight' : 'on' }
  }
  function now(s) {
    if (!s.asks || s.asks.y !== year(s) || s.asks.done || s.turn > lastOf(s.asks.y)) return null
    const row = s.asks.list[s.asks.star],
      at = standingOf(s, row),
      up = s.asks.up
    // 다 채운 뒤에는 한 걸음 더 간 자리까지 본다.
    if (up && !at.more) Object.assign(at, { up, more: Math.max(0, up - at.got), state: at.got >= up ? 'top' : 'up' })
    // 못 채우게 된 해에는 줄여 준 만큼을 본다.
    const { cut } = s.asks
    if (cut && at.state === 'lost') Object.assign(at, { cut, more: Math.max(0, cut - at.got) }, cut - at.got <= at.left * (inMonths(row) ? 1 : 7 * weeks) && { state: at.got >= cut ? 'half' : 'cut' })
    // 몇 달 안 남았는데 아직 모자라거나 코앞이면 다른 말보다 먼저 보인다.
    at.hot = ['on', 'tight', 'cut'].includes(at.state) && at.more > 0 && (at.left < 4 || at.state === 'tight' || nearly(row, at))
    return { row, ...at, ...askTalk.now(s, row, at) }
  }
  // 한 달만 더 하면 되는 만큼
  const nearly = (a, at) => at.got > 0 && at.more <= { 달: 1, 번: 8, 점: 2, 돈: 50 }[kinds[a.key].unit]
  // 지금 시간표와 내 할 일로 이번 달을 보내면 얼마나 채우나. 알 수 없는 것은 null 이다.
  function pace(s, a) {
    const k = kinds[a.key]
    if (k.unit === '번') return k.fits(s.board) * weeks
    return k.each ? +!!k.each(liveRow(s), a) : null
  }
  // 거의 다 됐거나, 모자라거나, 마지막 달인 때. 한 해에 한 번씩만 말한다.
  function moment(s) {
    const at = now(s)
    if (!at || at.up || (!at.more && !at.cut)) return null
    const said = s.asks.said || []
    const kind =
      at.state === 'lost' || (at.cut && !said.includes('lost')) ? 'lost' : !at.more ? '' : at.left === 1 ? 'last' : at.left > 9 ? '' : at.state === 'tight' ? 'tight' : nearly(at.row, at) ? 'close' : at.left < 4 ? 'late' : ''
    return kind && !said.includes(kind) ? { ...at, kind } : null
  }
  function line(s) {
    if (s.hush > 0 || s.week > 1 || finished(s) || awayNow(s) || affairHeavy(s)) return null
    const at = moment(s)
    if (!at || (at.row.who === 'child' && dormWeek(s))) return null
    ;(s.asks.said ||= []).push(at.kind)
    const by = pace(s, at.row),
      can = by == null ? null : by * at.left
    return { act: 'ask', out: null, day: null, key: '', run: 'talk', emote: '', light: '', moved: [], ...askTalk.near(s, at.row, { ...at, by, can }) }
  }

  // ── 달을 닫을 때와 한 해의 끝 ──
  // 다 채운 뒤에 한 걸음 더. 여태 하던 만큼 하면 닿을 듯 말 듯한 데에 둔다.
  function beyond(a, at, passed) {
    if (at.left < 2) return null
    const unit = kinds[a.key].unit
    if (unit === '달') return at.got + Math.max(1, Math.round(at.left * 0.8))
    if (unit === '번') return at.got + Math.max(4, Math.round((at.got / Math.max(1, passed)) * at.left * 0.3) * 4)
    return unit === '점' ? at.got + Math.max(2, Math.round(at.left * 0.7)) : Math.ceil((at.got + 100) / 50) * 50
  }
  function month(s) {
    if (s.asks?.y === year(s) && !s.asks.done) {
      // 수능을 보고 나면 공부를 놓는다. 고3 과목은 수능 본 달의 실력으로 센다.
      if (s.turn === 116) s.asks.sat = skills.map((k) => s[k])
      const row = s.asks.list[s.asks.star],
        at = standingOf(s, row)
      // 올해 안에 못 채우게 됐는데 달이 세 달 넘게 남았으면, 남은 달에 할 만큼으로 줄여 준다. 상은 쉬움의 절반쯤이다.
      if (at.state === 'lost' && !s.asks.cut && at.left > 2 && counted(row)) s.asks.cut = at.got + (inMonths(row) ? Math.ceil(at.left * 0.6) : Math.round(at.left * 1.5) * weeks)
      // 별 붙인 부탁을 미리 다 채운 달에는 냉장고 앞에서 한 장면을 보고, 남은 달에 할 것을 하나 더 받는다.
      if (!s.asks.told && !at.more && !s.asks.cut && at.left > 1 && at.got > 0 && s.turn < lastOf(s.asks.y) - 1) {
        s.asks.told = s.turn
        s.asks.up = beyond(row, at, monthsOf(s.asks.y) - at.left)
        ;(s.papers ||= []).push({ kind: 'note', title: '별 붙인 부탁을 다 채웠다', text: askTalk.full(s, { ...full(s, row), up: s.asks.up, got: at.got }) })
      }
      if (s.turn === lastOf(s.asks.y)) {
        const list = settle(s)
        // 고3은 학년 끝 화면이 없다. 결과는 종이 한 장으로 본다.
        if (s.asks.y === 9) (s.papers ||= []).push({ kind: 'note', title: '올해의 부탁', text: askTalk.closing(s, list) })
      }
    }
    if (typeof klass !== 'undefined' && s.turn % 12 === 11) klass.deal(s)
  }
  // 1년을 지킨 값이라 하루의 고르기(보통 5~6)보다 커야 한다. 차례는 쉬움, 보통, 어려움이다.
  const gifts = { child: ['신뢰+4 의욕+3', '신뢰+7 의욕+6', '신뢰+11 의욕+9'], partner: ['부부+4 체력+3', '부부+7 체력+6', '부부+11 체력+9'], teacher: ['꾸준+4 스스로+3', '꾸준+7 스스로+6', '꾸준+11 스스로+9'] },
    alone = ['체력+6', '체력+10', '체력+15'],
    // 고3은 결말이 코앞이라 공부 버릇이 늘어도 쓸 데가 없다.
    grad = ['신뢰+4 체력+3', '신뢰+7 체력+6', '신뢰+11 체력+9'],
    small = { child: '신뢰', partner: '부부', teacher: '꾸준' },
    far = { child: '신뢰+4 의욕+3', partner: '부부+4 체력+3', teacher: '꾸준+4 스스로+3' }
  const giftOf = (s, who, star, lv = 2) => {
    const lone = who === 'partner' && apart(s),
      end = who === 'teacher' && year(s) === 9
    if (star === 'half') return giftOf(s, who, false, 2)
    if (star === 'far') return lone ? '체력+6' : end ? grad[0] : far[who]
    if (star) return (lone ? alone : end ? grad : gifts[who])[lv - 1]
    return (lone ? '체력' : end ? '신뢰' : small[who]) + '+' + lv
  }
  // 3월에 쪽지 밑에 적어 준 숫자 그대로 준다. 90을 넘는 몫만 덜 오른다.
  const give = (s, fx) =>
    readEffects(fx).map(([key, n]) => {
      const was = s[key],
        flat = Math.min(n, Math.max(0, 90 - was))
      s[key] = limit(was + flat + (n > flat ? risen({ ...s, [key]: was + flat }, key, n - flat) : 0))
      return [key, Math.round(s[key] - was)]
    }).filter(([, n]) => n)
  function settle(s) {
    const a = s.asks
    if (!a || a.y !== year(s)) return null
    if (a.done) return a.done
    const rows = rowsOf(s, a.y, true)
    a.done = a.list.map((x, i) => {
      const got = countOf(s, full(s, x), rows),
        ok = got >= x.need,
        star = i === a.star,
        r = { ...x, got, ok, star }
      if (x.key === 'hobby') r.sub = hobbyOf(rows).k
      if (ok && star && a.up) r.up = a.up
      // 줄여 준 만큼은 한 해
      if (!ok && star && a.cut) {
        r.cut = a.cut
        r.half = got >= a.cut
        if (r.half) r.moved = give(s, giftOf(s, x.who, 'half'))
      }
      if (!ok && kinds[x.key].each) r.worst = worstOf(rows, x)
      if (ok) r.moved = give(s, giftOf(s, x.who, star, x.lv))
      // 한 걸음 더 간 상
      if (r.up && got >= r.up) {
        r.far = r.up
        r.moved = joinedMoves(r.moved, give(s, giftOf(s, x.who, 'far')))
      }
      return r
    })
    ;(s.askLog ||= []).push({ y: a.y, from: a.from, list: a.done.map(({ who, key, need, got, ok, star, lv, far }) => ({ who, key, need, got, ok, star, ...(lv && { lv }), ...(far && { far }) })) })
    return a.done
  }
  // 어느 계절에 제일 많이 빠졌나. 두 계절이 똑같이 빠졌으면 말하지 않는다.
  function worstOf(rows, a) {
    const miss = [0, 1, 2, 3].map((k) => rows.filter((r) => seasonOf(r) === k && !kinds[a.key].each(r, a)).length),
      most = Math.max(...miss)
    return miss.filter((n) => n === most).length === 1 ? miss.indexOf(most) : null
  }

  // ── 계절 카드의 꼬리표 ──
  // 저녁으로 세는 부탁은 그 카드의 추천 시간표를 짜 보고, 다른 카드보다 나을 때만 붙인다. 모든 카드에 붙는 별은 아무 말도 아니다.
  let kept = null
  function boardsOf(s, at) {
    const k = kinds[at.row.key],
      id = s.seed + '/' + s.turn + '/' + at.row.key
    if (kept?.id !== id) {
      const z = { ...s, flags: { ...s.flags } },
        fits = Object.fromEntries(Object.keys(childDirs).map((dir) => [dir, k.fits(planBoard({ ...z, dir }, dir), at.row)])),
        top = Math.max(...Object.values(fits))
      kept = { id, fits, dirs: top > Math.min(...Object.values(fits)) ? Object.keys(fits).filter((dir) => fits[dir] === top) : [] }
    }
    return kept
  }
  function helps(s, kind, key) {
    const at = now(s)
    if (!at || ['done', 'lost', 'top', 'half'].includes(at.state)) return false
    const k = kinds[at.row.key]
    if (!k.fits) return !!k.help?.[kind]?.includes(key)
    if (kind !== 'dir') return false
    const { dirs } = boardsOf(s, at)
    return dirs.length < 4 && dirs.includes(key)
  }
  // ── 통장 부탁 ──
  // 달마다 통장을 보는 부탁은 큰돈 한 번에 그 달을 통째로 놓친다. 쓰기 전에 알려 줘야 한다.
  const purse = (s) => {
    const at = now(s)
    return at && ['even', 'black'].includes(at.row.key) && !['done', 'lost', 'top', 'half'].includes(at.state) ? at : null
  }
  const closedCash = (s) => rowsOf(s, s.asks.y).at(-1)?.cash ?? s.asks.from?.cash ?? 0
  function leak(s, plan = {}, price = 0) {
    const at = purse(s)
    if (!at) return 0
    const z = { ...s, ...plan, flags: { ...s.flags }, meter: null }
    let cash = s.현금 - price,
      floor = closedCash(s),
      lost = 0
    for (let i = 0; i < Math.min(3, at.left); i++) {
      z.turn = s.turn + i
      z.현금 = cash
      cash += monthMoney(z).net
      lost += +(cash < (at.row.key === 'even' ? floor : 0))
      floor = cash
    }
    return lost
  }
  function slip(s, cost) {
    const at = cost > 0 && purse(s)
    if (!at) return null
    const room = Math.floor(s.현금 + monthMoney(s).net - (at.row.key === 'even' ? closedCash(s) : 0))
    return room >= 0 && cost > room ? { room, row: at.row } : null
  }
  // 그 카드로 세 달을 보내면 얼마가 채워지는지까지 적는다. 셈으로 알 수 있는 것만 적는다.
  function tag(s, kind, key, lost = 0, price = 0) {
    if (lost) return `<em class="ye-tag ye-miss">${askTalk.short(now(s).row, lost)}</em>`
    if (price && now(s)?.row.key === 'save') return `<em class="ye-tag ye-miss">통장 ${price}만 원 줄어요</em>`
    if (!helps(s, kind, key)) return ''
    const at = now(s),
      { row } = at,
      months = Math.min(3, at.left),
      n = kinds[row.key].unit === '번' ? boardsOf(s, at).fits[key] * weeks * months : row.key === 'us' || (kinds[row.key].fits && boardsOf(s, at).fits[key]) ? months : 0
    return `<em class="ye-tag">★ ${!n ? '부탁에 도움' : kinds[row.key].unit === '번' ? `${askTalk.name(s, row)} ${askTalk.amount(row, n)}` : `부탁 ${askTalk.amount(row, n)} 지킴`}</em>`
  }
  function strip(s) {
    const at = now(s)
    return !at || at.state === 'lost' ? '' : askTalk.strip(s, at.row, { ...at, tagged: Object.keys(childDirs).some((k) => helps(s, 'dir', k)) || Object.keys(meRoles).some((k) => helps(s, 'role', k)) })
  }

  function thanks(s) {
    const last = (s.askLog || []).at(-1),
      row = last?.y === year(s) - 1 && last.list.find((r) => r.star && r.ok)
    return row ? askTalk.thanks(s, row) : ''
  }
  const record = (s) => (s.askLog || []).map((r) => ({ y: r.y, list: r.list.map(({ who, key, ok, star }) => ({ who, key, ok, star: !!star })) }))

  globalThis.asks = { kinds, people, tasks, offers, take, auto, now, line, strip, leak, slip, standing: standingOf, month, settle, giftOf, helps, tag, thanks, record, askTurn }
}
