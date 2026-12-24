'use strict'
// 지난번에 무엇을 골랐는지 적어 두고, 같은 일이 또 오면 꺼내 준다. 첫째가 두고 간 일기도 여기서 찾는다.
//   recall.keep(s, id, 자리, 새 보기인가, 결과)  고른 것과 어떻게 됐는지를 적는다(flow.js)
//   recall.picks(s, 이야기, 누가)               이 집에서 고를 수 있는 보기. 겪어 본 집에는 새 보기 하나가 들어 있다
//   recall.past(s, 이야기)                      지난번에 고른 것 { who, say, got, i }. 처음이면 null
//   recall.onPick(v, 보기) recall.onTop(v)      그것을 보기 안이나 제목 밑에 적는 글
//   recall.unlike(s, 방식)                      첫째와 다르게 움직인 날의 한 줄
//   recall.find(s, beat)                        방에서 일기 한 쪽을 찾은 주면 종이 한 장, 아니면 null
//   recall.hint(s, 이야기)                      읽은 일기 가운데 이 일에 떠오르는 한 문장
//   recall.page(id, 줄) recall.days()           앨범에서 읽는 쪽. recall.count() 는 [읽을 수 있는 쪽, 모두]
const recall = (() => {
  // { 이야기 id: [[회차, 보기 자리, 탈이 났나, 어떻게 됐나], …] } 새것이 앞이고 둘까지만 남긴다. 자리 9 는 두 번째 겪는 집의 새 보기다.
  const picksKey = 'kipsi-picks-1',
    diaryKey = 'kipsi-diary-1',
    freshSeat = 9,
    // 글자 수로 잰 크기. 한 판에 6천 자쯤 는다. 브라우저의 저장 자리 5백만 자를 앨범과 나눠 쓴다.
    most = 60000,
    from = (key, def) => (typeof read === 'function' ? read(key, def) : null) ?? def,
    acting = () => typeof preview !== 'undefined' && !!preview,
    roundNow = (s) => s.round || (typeof roundOf === 'function' ? roundOf(s) : 1)

  // ── 고른 것 적기 ──
  // 따옴표 안에서는 문장을 끊지 않는다.
  function sentences(text) {
    const out = []
    let now = '',
      deep = 0
    for (const ch of text) {
      now += ch
      if ('“‘'.includes(ch)) deep++
      if ('”’'.includes(ch)) deep = Math.max(0, deep - 1)
      if (!deep && /[.!?]/.test(ch)) {
        out.push(now.trim())
        now = ''
      }
    }
    if (now.trim()) out.push(now.trim())
    return out
  }
  // 결과의 첫 문장. 너무 짧으면 다음 문장까지, 길면 말이 끊기는 데서 자른다.
  function brief(text) {
    const list = sentences(String(text || ''))
    let out = list.shift() || ''
    while (list.length && out.length < 16 && out.length + list[0].length < 44) out += ' ' + list.shift()
    if (out.length <= 48) return out
    const cut = out.slice(0, 46).lastIndexOf(' ')
    return out.slice(0, cut > 20 ? cut : 46).replace(/[,.“‘]$/, '') + '…'
  }
  // 자리가 넘치면 두 번 전에 고른 것, 오래된 회차의 결과 글, 오래된 회차의 순서로 버린다.
  function trimmed(book) {
    const big = () => JSON.stringify(book).length > most,
      rounds = [...new Set(Object.values(book).map((rows) => rows[0][0]))].sort((a, b) => a - b),
      steps = [
        () => Object.keys(book).forEach((id) => (book[id] = book[id].slice(0, 1))),
        ...rounds.map((n) => () => Object.values(book).forEach(([row]) => row[0] === n && row.splice(3))),
        ...rounds.map((n) => () => Object.keys(book).forEach((id) => book[id][0][0] === n && delete book[id])),
      ]
    for (const step of steps) if (big()) step()
    return book
  }
  function keep(s, id, i, fresh, r) {
    if (acting() || typeof put !== 'function' || !r) return
    const now = roundNow(s),
      book = from(picksKey, {}),
      row = [now, fresh ? freshSeat : i, r.slipped ? 1 : 0, brief(r.then)]
    // 한 집에서 여러 번 오는 고비는 마지막 것만 남긴다. 저장해 둔 때로 돌아가도 앞 회차의 것은 그대로다.
    book[id] = [row, ...(book[id] || []).filter((v) => v[0] < now)].slice(0, 2)
    put(picksKey, trimmed(book))
  }
  // 밖에서 넣은 저장은 모양이 맞는 줄만 받는다. 글은 화면에 그대로 나오므로 태그를 못 넣게 한다.
  const whole = (n, top) => Number.isInteger(n) && n >= 0 && n <= top,
    checked = (book) =>
      trimmed(
        Object.fromEntries(
          Object.entries(book && typeof book === 'object' && !Array.isArray(book) ? book : {}).slice(0, 2000).flatMap(([id, rows]) => {
            const good = (Array.isArray(rows) ? rows : [])
              .filter((r) => Array.isArray(r) && whole(r[0], 9999) && whole(r[1], freshSeat) && whole(r[2], 1))
              .slice(0, 2)
              .map(([n, i, bad, got]) => [n, i, bad, ...(typeof got === 'string' ? [got.replace(/[<>&"]/g, '').slice(0, 60)] : [])])
            return /^[\w-]{1,60}$/.test(id) && !/^__/.test(id) && good.length ? [[id, good]] : []
          }),
        ),
      ),
    checkedPages = (list) => (Array.isArray(list) ? list : []).filter((k) => diaryKeys().includes(k)),
    // 회차가 같은 줄은 이 기기의 것을 남긴다.
    merged = (mine, theirs) => {
      const out = { ...(mine || {}) }
      for (const [id, rows] of Object.entries(theirs || {}))
        out[id] = [...(out[id] || []), ...rows].filter((r, i, all) => all.findIndex((v) => v[0] === r[0]) === i).sort((a, b) => b[0] - a[0]).slice(0, 2)
      return trimmed(out)
    }
  // 이 이야기를 앞 회차에 겪었나. 이 표가 없던 때에 읽은 것은 겪은 줄만 안다.
  function pastRow(s, id) {
    if (acting() || s.seen?.[id] != null) return null
    const now = roundNow(s)
    if (now < 2) return null
    const row = from(picksKey, {})[id]?.find((v) => v[0] < now)
    if (row) return { round: row[0], i: row[1] === freshSeat ? -1 : row[1], fresh: row[1] === freshSeat, slipped: !!row[2], got: row[3] || '' }
    const read = from('kipsi-read-1', {})[id]
    return read != null && read < now ? { round: read, i: -1, fresh: false, slipped: false, got: '' } : null
  }

  // ── 두 번째로 겪는 집의 보기 ──
  // {지난번에는} 우진이 때는 · 지난번에는 · 예전에는. 바로 앞 회차가 아니면 이름을 부르지 않는다.
  // 그 아이가 자라 부모가 된 집은 직접 겪은 것이 아니라 보고 자란 것이다.
  const kin = (s, past) => (s.elder?.name && past.round === (s.elder.round ?? past.round) ? s.elder.kind : ''),
    since = (s, past) => ({ second: calledName(s.elder?.name || '') + ' 때', next: '예전에' })[kin(s, past)] || '지난번에',
    words = (s, past, text) => String(typeof text === 'function' ? text(s, past) : text).replaceAll('{지난번에는}', since(s, past) + '는').replaceAll('{지난번에}', since(s, past)).replaceAll('겪어 봐서', kin(s, past) === 'next' ? '보고 자라서' : '겪어 봐서'),
    weighed = new WeakSet()
  function made(s, e, row, past) {
    // 같은 이야기의 다른 보기와 같은 무게로 움직인다.
    if (!weighed.has(row)) {
      weighed.add(row)
      weighStory({ pick: [row] }, isLight(e) ? 0.78 : 1.1)
    }
    const { over, if: _, ...p } = row,
      worded = (r) => ({ ...r, then: (z) => words(z, past, r.then) })
    return { ...worded(p), say: words(s, past, p.say), again: true, ...(p.risk && { risk: worded(p.risk) }) }
  }
  // 따로 지내는 집에서는 짝이 집에 있는 보기를 넣지 않는다.
  const bothTold = (row) => /[{](짝|다른부모)[}]|셋이|셋 다/.test(row.say + row.then)
  // 짝이나 아이가 알아서 한 날은 하던 대로 한다. 새 보기는 내가 고를 때만 있다.
  function picks(s, e, by = '') {
    const row = (!by || by === 'me') && typeof againPicks !== 'undefined' && againPicks[e.id],
      past = row && pastRow(s, e.id)
    if (!past || (row.if && !row.if(s, past)) || (on(s, 'separate') && bothTold(row))) return e.pick
    // 보기는 늘 셋이라 화면이 안 넘친다. 지난번에 고른 것은 견줄 수 있게 남겨 둔다.
    const at = e.pick.length < 3 ? e.pick.length : (row.over.find((i) => i !== past.i) ?? row.over[0]),
      list = [...e.pick]
    list[at] = made(s, e, row, past)
    return list
  }
  function past(s, e) {
    const row = pastRow(s, e.id)
    if (!row) return null
    const p = row.fresh ? againPicks?.[e.id] : e.pick[row.i],
      name = kin(s, row) === 'second' ? s.elder.name : '',
      // 그때 그 집의 이름을 모르는 사람은 이름 없이 부른다.
      names = { 아이: name ? calledName(name) : '아이', 이름: name || '아이', 친구: '친구', 친구이름: '친구', 그애: '그 애', 이웃: '옆집' }
    return { who: kin(s, row) === 'next' ? '내가 클 때' : since(s, row), how: kin(s, row) === 'next' ? '보고 자라서 아는 방법' : '겪어 봐서 아는 방법', say: p ? tell(s, typeof p.say === 'function' ? '' : p.say, names) : '', got: row.got, slipped: row.slipped, i: row.fresh ? -1 : row.i }
  }
  // 보기 안에 붙는 줄. 지난번에 고른 보기에는 그래서 어떻게 됐는지, 새 보기에는 어디서 온 방법인지를 적는다.
  const same = (v, p) => !!v.past && (p.again ? v.past.i < 0 : p.i === v.past.i),
    onPick = (v, p) =>
      !v.past
        ? ''
        : same(v, p)
          ? `<small class="rc-past"><b>${v.past.who} 고른 것</b>${v.past.got ? ` <span>${v.past.got}</span>` : ''}</small>`
          : p.again
            ? `<small class="rc-past new"><b>${v.past.how}</b></small>`
            : '',
    // 지난번에 고른 보기가 이번에는 없는 집에서만 제목 밑에 적는다.
    onTop = (v) => (v.past?.say && !v.picks.some((p) => same(v, p)) ? `${v.past.who} 고른 것: ${v.past.say}` : '')
  // 같은 방식에 첫째와 둘째가 다르게 움직인 날. 방식마다 처음 알게 된 날 한 번이다.
  function unlike(s, mark) {
    const old = s.elder
    if (old?.kind !== 'second' || !old.temper || typeof old.temper.social !== 'boolean' || typeof unlikeLines === 'undefined') return ''
    const now = likes(s, mark),
      then = likes(old, mark)
    return now && then && now !== then ? tell(s, unlikeLines[mark]?.[now > 0 ? 1 : 0] || '') : ''
  }

  // ── 일기 ──
  // 쪽의 열쇠: 큰일은 ‘이름/good’ ‘이름/bad’, 해마다 오는 날은 ‘day/이야기 id’. 글에서 [[ ]] 로 묶은 데가 나중에 떠오르는 문장이다.
  const bare = (text) => text.replace(/\[\[|\]\]/g, ''),
    diaryKeys = () => [
      ...Object.keys(affairs).flatMap((id) => ['good', 'bad'].filter((how) => diaryPages[id]?.[how]).map((how) => id + '/' + how)),
      ...diaryDays.map((d) => 'day/' + d.id),
    ],
    textOf = (key) => {
      const [id, how] = key.split('/')
      return id === 'day' ? diaryDays.find((d) => d.id === how)?.text : diaryPages[id]?.[how]
    },
    // 일기를 쓴 아이의 집. 아이가 부르는 {나}가 그때의 엄마나 아빠로 나온다.
    writer = (name, family) => recordFamily({ origin: { name, family: { mom: 0, diff: 1, ...family } } }),
    say = (z, key) => tell(z, bare(textOf(key) || '')),
    rowsOf = (match) =>
      Object.entries(from('kipsi-lived-1', {}).affairs || {}).flatMap(([id, homes]) =>
        Object.entries(homes)
          .filter(([mark, r]) => diaryPages[id]?.[r.how] && match(r, mark))
          .map(([, r]) => ({ key: id + '/' + r.how, turn: r.turn, child: r.child, family: r.family })),
      ),
    metDays = () => {
      const met = from('kipsi-met-2', [])
      return diaryDays.filter((d) => met.includes(d.id))
    }
  // 첫째가 두고 간 일기에서 읽을 수 있는 쪽
  function elderPages(s) {
    const { name, girl, mom, round: at } = s.elder,
      family = { girl: +girl, mom: +mom }
    return [
      ...rowsOf((r, mark) => r.child === name && (at == null || mark.endsWith('-' + at))),
      ...metDays().map((d) => ({ key: 'day/' + d.id, turn: d.turn, child: name })),
    ].map((r) => ({ ...r, family }))
  }
  // 한 해에 한두 번. 봄과 가을에 달을 하나씩 정해 두고, 그 주에 다른 종이가 있거나 집안이 무거우면 다음 주로 미룬다.
  function findDue(s) {
    const y = year(s),
      m = monthInSchool(s),
      seats = [y === 2 ? 1 : 1 + Math.floor(roll(s, 'diary/spring' + y, 0) * 4), ...(roll(s, 'diary/twice' + y, 0) < 0.7 ? [7 + Math.floor(roll(s, 'diary/fall' + y, 0) * 3)] : [])],
      found = (s.diary?.at || []).filter((t) => Math.floor(t / 12) === y).length
    return found < seats.filter((seat) => m >= seat).length
  }
  function find(s, beat) {
    if (!s.elder?.name || acting() || year(s) > 9 || s.hush > 0 || affairHeavy(s) || !findDue(s)) return null
    if (beat && (beat.slips?.length || beat.month)) return null
    // 앞 회차에서 읽은 쪽은 다시 안 나온다. 다른 아이가 똑같은 일기를 쓴 것처럼 보이면 안 된다.
    const mine = s.diary?.read || [],
      done = [...mine, ...from(diaryKey, [])],
      left = elderPages(s).filter((r) => !done.includes(r.key))
    if (!left.length) return null
    // 지금 이 아이와 나이가 비슷할 때 쓴 쪽부터 편다.
    const near = left.map((r) => [Math.abs((r.turn ?? s.turn) - s.turn) + roll(s, 'diary/' + r.key) * 14, r]).sort((a, b) => a[0] - b[0])[0][1],
      first = !mine.length,
      lines = diaryFinds[s.elder.kind === 'next' ? 'next' : first ? (s.elder.far ? 'far' : 'first') : 'more'],
      // next 의 첫 줄은 일기장을 처음 찾은 날에만 쓴다.
      used = [...(s.elder.kind === 'next' && !first ? [0] : []), ...(s.diary?.lines || [])].filter((n) => n < lines.length),
      open = lines.map((_, n) => n).filter((n) => !used.includes(n)),
      n = first ? 0 : open.length ? pickOne(s, 'diary/line', open) : mine.length % lines.length
    s.diary = { at: [...(s.diary?.at || []), s.turn], read: [...mine, near.key], lines: first ? [] : open.length > 1 ? [...used, n] : [] }
    marked(near.key)
    return { kind: 'note', diary: true, title: tell(s, lines[n]), when: whenOf(near, s.elder.kind === 'next'), text: say(writer(near.child, near.family), near.key) }
  }
  const whenOf = (r, own) => `${own ? '내' : calledName(r.child)} 일기${r.turn == null ? '' : ', ' + stamp({ turn: r.turn })}`
  function marked(key) {
    const all = from(diaryKey, [])
    if (typeof put === 'function' && !acting() && !all.includes(key)) put(diaryKey, [...all, key])
  }
  // 종이의 모양. 글은 이미 이름까지 바뀐 것이다.
  const slip = (v) => `<div class="yr-slip diarySlip"><p class="diaryLead">${v.title}</p><small>${v.when}</small><p class="diaryText">${v.text}</p></div>`
  // 읽은 일기에 적혀 있던 말이 그 일이 다시 왔을 때 떠오른다.
  function hint(s, e) {
    const id = affairIdOf(e.id)
    if (!id || !diaryPages[id] || affairs[id].good === e.id || affairs[id].bad === e.id) return null
    const key = from(diaryKey, []).find((k) => k.startsWith(id + '/')),
      line = key && /\[\[(.+?)\]\]/.exec(textOf(key))?.[1],
      row = key && rowsOf((r) => true).find((r) => r.key === key)
    if (!line || !row) return null
    return { mark: 'diary', text: `${s.elder?.kind === 'next' && s.elder.name === row.child ? '어릴 때 내 일기에 이렇게 써 놨다.' : calledName(row.child) + ' 일기에 이렇게 적혀 있었다.'} ‘${tell(writer(row.child, row.family), line)}’`, ago: 0 }
  }
  // 앨범: 큰일 한 장의 일기. 아직 다 키우지 않은 집의 것은 못 읽는다. 졸업하는 날 아이가 준다.
  function page(id, r) {
    const key = id + '/' + r.how
    if (!textOf(key)) return null
    const now = typeof s !== 'undefined' && s
    if (now && !acting() && now.seed === r.seed && now.name === r.child && !now.end) return { locked: true }
    return { key, turn: r.turn, when: whenOf(r), text: say(writer(r.child, r.family), key) }
  }
  // 앨범: 해마다 오는 날의 일기. 마지막에 졸업한 아이의 것으로 읽는다.
  function days() {
    const last = from('kipsi-album-2', [])[0]
    if (!last?.origin) return []
    const z = writer(last.origin.name, last.origin.family)
    return metDays().map((d) => ({ key: 'day/' + d.id, name: d.name, turn: d.turn, when: whenOf({ child: z.name, turn: d.turn }), text: say(z, 'day/' + d.id) }))
  }
  // [읽을 수 있는 쪽, 모두]
  function count() {
    const now = typeof s !== 'undefined' && !acting() ? s : null,
      open = new Set(rowsOf((r) => !(now && now.seed === r.seed && now.name === r.child && !now.end)).map((r) => r.key))
    for (const d of days()) open.add(d.key)
    return [open.size, diaryKeys().length]
  }
  return { picksKey, diaryKey, keep, picks, past, onPick, onTop, unlike, find, hint, page, days, count, slip, marked, brief, trimmed, checked, checkedPages, merged, diaryKeys, most }
})()
