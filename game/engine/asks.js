'use strict'
// 해마다 3월에 아이와 짝과 담임이 냉장고에 붙이는 부탁. 화면은 yearturn.js, 글은 asklines.js 에 있다.
//   asks.tasks(s, turn)       그달에 놓을 일감 [{ kind: 'asks', week }]
//   asks.offers(s)            올해의 부탁 [{ who, key, need, was, per, sub, art }]. 작년에 해낸 것보다 한 걸음 위를 낸다
//   asks.take(s, 몇째)         별을 붙이고 한 해를 시작한다
//   asks.month(s)             달을 닫을 때. 다 채운 달에 종이 한 장, 2월에는 도장
//   asks.now(s)               별 붙인 부탁이 어디까지 왔나 { row, text, brief, state }. 없으면 null
//   asks.settle(s)            한 해의 끝. [{ who, key, need, got, ok, star … }]. 여러 번 불러도 한 번만 준다
//   asks.tag(s, 'dir', 카드)   계절 카드가 별 붙인 부탁에 맞으면 꼬리표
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
    grows = (s) => fresh(year(s)),
    // 통장이 제일 많이 주는 해. 초6, 중1, 고1에는 늘리자고 하지 않고 마이너스만 막자고 한다.
    costly = (y) => [3, 4, 7].includes(y)
  // who 누가, about 무엇을 보나(같은 것을 보는 부탁은 한 해에 하나만), unit 세는 말
  // from 첫해, by 한 걸음, top 꼭대기(초5부터 고3까지 학년마다)
  // keep 그 해에는 작년 것을 안 보고 첫해만큼 다시 부탁한다
  // each 그 달을 셀까, count 한 해를 한꺼번에 셈하는 부탁, may 이 집에 낼 수 있나, vow 다짐과 같은 내용
  // help 계절 카드 가운데 무엇이 도움이 되나. 저녁으로 세는 부탁은 시간표를 직접 견준다(fits)
  const kinds = {
    table: { who: 'child', about: 'table', art: 'family', unit: '번', from: 36, by: 12, top: [48, 48, 48, 48, 48, 48, 48, 44], count: (s, rows) => sum(rows.map((r) => nightsOf(r.board, (k) => k === 'family') * weeks)), may: (s) => !dorm(s) && !apart(s), fits: (b) => nightsOf(b, (k) => k === 'family'), vow: 'table' },
    light: { who: 'child', about: 'load', art: 'academy', unit: '달', from: 5, by: 1, top: 9, per: (s, avg) => limit(Math.round(avg.lessons - 0.3) + (grows(s) ? 1 : 0), 1, 4), each: (r, a) => lessonsIn(r.board) <= a.per, may: (s, avg) => !dorm(s) && avg.lessons >= 1.6, fits: (b, a) => +(lessonsIn(b) <= a.per), vow: 'two none' },
    hobby: { who: 'child', about: 'hobby', art: 'hobby', unit: '번', from: 28, by: 8, top: 48, keep: fresh, count: (s, rows) => hobbyOf(rows).n, may: (s) => !dorm(s), fits: (b) => Math.max(...[1, 2, 3, 4, 5].map((k) => nightsOf(b, (x) => x === 'hobby:' + k))) },
    drive: { who: 'child', about: 'drive', art: '열정', unit: '달', from: 3, by: 1, top: [11, 11, 10, 9, 8, 8, 7, 7], each: (r) => r.drive >= 55, help: { dir: ['like'] } },
    us: { who: 'partner', about: 'couple', art: '부부', unit: '달', from: 6, by: 1, top: 9, each: (r) => r.role === 'us', may: (s) => !apart(s), help: { role: ['us'] }, vow: 'us' },
    bond: { who: 'partner', about: 'couple', art: '부부', unit: '달', from: 3, by: 1, top: [10, 9, 7, 6, 6, 6, 6, 6], each: (r) => r.bond >= 50, may: (s) => !apart(s) && s.부부 >= 40, help: { role: ['us'] }, vow: 'us' },
    black: { who: 'partner', about: 'money', art: '현금', unit: '달', from: 11, by: 1, top: [12, 12, 12, 12, 12, 12, 12, 11], keep: costly, each: (r) => r.cash >= 0, may: (s) => s.현금 >= 0, help: { role: ['work'], dir: ['save'] }, vow: 'red' },
    save: { who: 'partner', about: 'money', art: '현금', unit: '돈', step: (old) => (old < 50 ? 50 : old < 100 ? 100 : old < 200 ? 200 : null), first: 50, count: (s, rows, a) => Math.round(s.현금 - a.from.cash), may: (s) => !costly(year(s)), help: { role: ['work'], dir: ['save'] } },
    tired: { who: 'teacher', about: 'load', art: '피로', unit: '달', from: 6, by: 1, top: 11, each: (r) => r.tired < 55, help: { dir: ['easy'] }, vow: 'tired' },
    stress: { who: 'teacher', about: 'stress', art: '스트레스', unit: '달', from: 3, by: 1, top: [11, 11, 10, 9, 8, 8, 7, 6], each: (r) => r.stress < 60, help: { dir: ['easy'] } },
    subject: { who: 'teacher', about: 'study', art: 'self', unit: '점', from: 5, by: 1, top: 9, count: (s, rows, a) => Math.floor((s.asks?.sat?.[a.sub] ?? s[skills[a.sub]]) - a.from.skills[a.sub]), help: { dir: ['study'] } },
    rest: { who: 'teacher', about: 'load', art: 'rest', unit: '달', from: 5, by: 1, top: 9, per: (s, avg) => limit(Math.ceil(avg.rest + (grows(s) ? -0.6 : 0.1)), 1, 3), each: (r, a) => nightsOf(r.board, (k) => k === 'rest') >= a.per, may: (s, avg) => !dorm(s) && avg.rest < 2.5, fits: (b, a) => +(nightsOf(b, (k) => k === 'rest') >= a.per), vow: 'rest' },
  }
  // 작년보다 한 걸음 위. 학년이 오르면 어려워지는 것은 꼭대기(top)를 낮춘다. 작년에 벌써 꼭대기까지 갔으면 부탁이 안 된다.
  function stepOf(k, y, old) {
    if (k.keep?.(y)) return k.from
    if (k.step) return old == null ? k.first : k.step(old)
    const top = Array.isArray(k.top) ? k.top[limit(y - 2, 0, 7)] : k.top
    return old == null ? Math.min(k.from, top) : old >= top ? null : limit(old + k.by, Math.min(k.from, top), top)
  }
  const people = ['child', 'partner', 'teacher'],
    askTurn = (y) => (y === 2 ? START + 1 : y * 12),
    // 고3은 2월에 결말이 온다. 1월을 닫으면서 도장을 찍는다.
    lastOf = (y) => (y === 9 ? 118 : y * 12 + 11),
    monthsOf = (y) => lastOf(y) - y * 12 + 1

  // ── 달마다 남은 것 ──
  const rowAt = (h, r) => ({ ...r, board: h.board, role: h.role, cash: h.cash, turn: h.turn })
  // 그 학년의 달들. live 면 아직 안 닫은 이번 달도 지금 값으로 넣는다.
  function rowsOf(s, y, live = false) {
    const rows = s.history.filter((h) => Math.floor(h.turn / 12) === y && h.turn <= lastOf(y)).map((h) => rowAt(h, s.record.find((r) => r.turn === h.turn) || {}))
    if (live && year(s) === y && s.turn <= lastOf(y) && !rows.some((r) => r.turn === s.turn))
      rows.push({ turn: s.turn, board: s.board, role: s.role, cash: s.현금, tired: s.피로, stress: s.스트레스, drive: s.열정, bond: s.부부 })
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
      const rows = Object.entries(kinds)
        .filter(([key, k]) => k.who === who && (!k.may || k.may(s, avg)) && !(k.vow && vowed(s, ...k.vow.split(' '))) && !taken.includes(k.about))
        .map(([key, k]) => {
          const a = { who, key, from }
          if (k.per) a.per = k.per(s, avg)
          if (key === 'subject') a.sub = weakOrder(s)[0]
          // 작년 값. 돈과 점수는 지난 3월에 적어 둔 것이 있어야 안다.
          const old = k.count ? (key === 'save' || key === 'subject' ? last?.from && countOf(s, { ...a, from: last.from }, []) : was && countOf(s, a, was)) : was && countOf(s, a, was)
          if (old != null) a.was = old
          a.need = stepOf(k, y, old)
          return a
        })
        // 작년에 벌써 끝까지 해낸 것은 부탁이 안 된다.
        .filter((a) => a.need != null)
      // 요 두 해 사이에 한 부탁은 뒤로 미룬다. 네 가지가 돌아가며 온다.
      const late = (a) => log.reduce((n, r) => (r.list.some((x) => x.key === a.key) ? r.y : n), -9),
        best = rows.sort((a, b) => (y - late(a) > 2 ? 0 : 9 - (y - late(a))) - (y - late(b) > 2 ? 0 : 9 - (y - late(b))) || roll(s, 'asks/' + a.key, y) - roll(s, 'asks/' + b.key, y))[0]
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
    if (s.asks?.y !== year(s)) take(s, 0)
    s.queue = s.queue.filter((q) => q !== item)
  }

  // ── 어디까지 왔나 ──
  const full = (s, a) => ({ ...a, from: s.asks.from })
  function standingOf(s, a) {
    const y = s.asks.y,
      rows = rowsOf(s, y),
      got = countOf(s, full(s, a), rows),
      left = monthsOf(y) - rows.length,
      months = !!kinds[a.key].each,
      more = Math.max(0, a.need - got)
    return { got, more, left, state: !more && (months || kinds[a.key].unit === '번') ? 'done' : months && more > left ? 'lost' : months && more === left ? 'tight' : 'on' }
  }
  function now(s) {
    if (!s.asks || s.asks.y !== year(s) || s.asks.done || s.turn > lastOf(s.asks.y)) return null
    const row = s.asks.list[s.asks.star],
      at = standingOf(s, row)
    return { row, ...at, ...askTalk.now(s, row, at) }
  }

  // ── 달을 닫을 때와 한 해의 끝 ──
  function month(s) {
    if (s.asks?.y === year(s) && !s.asks.done) {
      // 수능을 보고 나면 공부를 놓는다. 고3 과목은 수능 본 달의 실력으로 센다.
      if (s.turn === 116) s.asks.sat = skills.map((k) => s[k])
      const row = s.asks.list[s.asks.star]
      // 별 붙인 부탁을 미리 다 채운 달에는 냉장고 앞에서 한 장면을 본다.
      if (!s.asks.told && standingOf(s, row).state === 'done' && s.turn < lastOf(s.asks.y) - 1) {
        s.asks.told = s.turn
        ;(s.papers ||= []).push({ kind: 'note', title: '별 붙인 부탁을 다 채웠다', text: askTalk.full(s, full(s, row)) })
      }
      if (s.turn === lastOf(s.asks.y)) {
        const list = settle(s)
        // 고3은 학년 끝 화면이 없다. 결과는 종이 한 장으로 본다.
        if (s.asks.y === 9) (s.papers ||= []).push({ kind: 'note', title: '올해의 부탁', text: askTalk.closing(s, list) })
      }
    }
    if (typeof klass !== 'undefined' && s.turn % 12 === 11) klass.deal(s)
  }
  // 1년을 지킨 값이라 하루의 고르기(보통 5~6)보다 커야 한다.
  const gifts = { child: '신뢰+8 의욕+5', partner: '부부+8 의욕+5', teacher: '꾸준+7 의욕+5' },
    apartGift = '체력+8 의욕+5',
    small = { child: '신뢰+2', partner: '부부+2', teacher: '꾸준+2' }
  const giftOf = (s, who, star) => (who === 'partner' && apart(s) ? (star ? apartGift : '체력+2') : (star ? gifts : small)[who])
  // 3월에 쪽지 밑에 적어 준 숫자 그대로 준다. 꽉 찬 수치만 덜 오른다.
  const give = (s, fx) =>
    readEffects(fx).map(([key, n]) => {
      const was = s[key]
      s[key] = limit(was + n)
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
      if (!ok && kinds[x.key].each) r.worst = worstOf(rows, x)
      if (ok) r.moved = give(s, giftOf(s, x.who, star))
      return r
    })
    ;(s.askLog ||= []).push({ y: a.y, from: a.from, list: a.done.map(({ who, key, need, got, ok, star }) => ({ who, key, need, got, ok, star })) })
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
  function helps(s, kind, key) {
    const at = now(s)
    if (!at || ['done', 'lost'].includes(at.state)) return false
    const k = kinds[at.row.key]
    if (!k.fits) return !!k.help?.[kind]?.includes(key)
    if (kind !== 'dir') return false
    const id = s.seed + '/' + s.turn + '/' + at.row.key
    if (kept?.id !== id) {
      const z = { ...s, flags: { ...s.flags } },
        list = Object.entries(childDirs).map(([dir]) => [dir, k.fits(planBoard({ ...z, dir }, dir), at.row)]),
        top = Math.max(...list.map(([, n]) => n))
      kept = { id, dirs: top > Math.min(...list.map(([, n]) => n)) ? list.filter(([, n]) => n === top).map(([dir]) => dir) : [] }
    }
    return kept.dirs.length < 4 && kept.dirs.includes(key)
  }
  const tag = (s, kind, key) => (helps(s, kind, key) ? '<em class="ye-tag">★ 부탁</em>' : '')

  function thanks(s) {
    const last = (s.askLog || []).at(-1),
      row = last?.y === year(s) - 1 && last.list.find((r) => r.star && r.ok)
    return row ? askTalk.thanks(s, row) : ''
  }
  const record = (s) => (s.askLog || []).map((r) => ({ y: r.y, list: r.list.map(({ who, key, ok, star }) => ({ who, key, ok, star: !!star })) }))

  globalThis.asks = { kinds, people, tasks, offers, take, auto, now, standing: standingOf, month, settle, giftOf, helps, tag, thanks, record, askTurn }
}
