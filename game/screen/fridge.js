'use strict'
// 냉장고 문. 배치표에는 아직 갈 수 있는 칸에만 불이 켜져 있고, 하트 자석은 부모의 욕심이다.
// 옆에는 요즘 우리 집이 어떤 철인지 적은 쪽지가 붙는다.
// 중학생이 가고 싶은 고등학교를 정하면 그 쪽지가 맨 앞에 붙는다. 아이가 학교 쪽으로 얼마나 걸어갔는지가 그림으로 보인다.
const { fridgeDoor, ladderRow, ladderStrip, wayWord, fridgeRefresh, fridgeSheet, slideNote, caresOf, aimOf, aimThen, aimWay, aimMoved, aimSheet, schoolArt } = (() => {
  // 자석이 지금 자리에서 얼마나 떨어져 있나: [어디에, 그래서 아이가 어떤지]
  const words = {
    '-2': ['지금 자리보다 한참 아래', '{아이} 마음은 편한데 의욕이 떨어져요.'],
    '-1': ['지금 자리보다 한 칸 아래', '{아이} 마음은 편한데 의욕이 조금 떨어져요.'],
    0: ['지금 자리와 같은 칸', '{아이}은/는 편하지도 급하지도 않아요.'],
    1: ['지금 자리보다 딱 한 칸 위', '{아이} 의욕이 가장 잘 올라요.'],
    2: ['지금 자리보다 두 칸 위', '{아이}이/가 조금 더 배우는 대신 스트레스가 쌓여요.'],
    3: ['지금 자리보다 세 칸 위', '{아이}이/가 부담을 느껴서 의욕이 떨어져요.'],
    4: ['지금 자리에서 너무 먼 칸', '{아이} 스트레스가 많이 쌓이고 의욕이 뚝 떨어져요.'],
  }
  const place = (look) => rungs[look.now][0]
  // 입시 정보가 모자라 배치표가 안 켜진 집. 무엇이 모자란지는 처음 한 달과, 열을 넘겨 반쯤 온 달에만 길게 적는다. 그 뒤로는 자리를 비운다. 표를 누르면 나오는 큰 배치표에는 늘 적혀 있다.
  function infoWord(s, full = false) {
    const n = Math.round(s.정보),
      step = n >= 10 ? 2 : 1,
      told = (s.flags.infoTold ||= [])
    if (!full && !told[step]) told[step] = s.turn
    return full || told[step] === s.turn ? `입시 정보를 20까지 모으면 갈 만한 대학이 보여요. 지금은 ${n}` : ''
  }
  // 표 위에 붙는 한마디
  function headline(s, look = ladder(s), full = false) {
    if (s.registered != null) return `갈 곳은 <b>${colleges[s.registered].title}</b>`
    if (look.cells.some((c) => c.mail)) return '원서를 낸 칸에 봉투가 붙어 있어요'
    if (s.offers?.length) return '붙은 곳 가운데 갈 곳을 고르는 중이에요'
    // 정시 발표까지 다 끝났는데 갈 곳이 없으면 있는 그대로 적는다.
    if (s.turn >= 119 && !s.queue?.some((q) => q.kind === 'decisions')) return '갈 곳은 아직 정하지 않았어요'
    if (finished(s)) return '이제 기다리는 일만 남았어요'
    if (!look.clear) return infoWord(s, full)
    // 초등과 중학생 집의 자리는 고3까지 자랐을 때를 셈한 것이다. 지금 등수로 거기에 간다는 말로 읽히면 안 된다.
    return `${year(s) < 7 ? '이대로 크면' : '지금 이대로면'} 대학은 <b>${place(look)}</b>쯤`
  }
  // 자석과 스티커가 누구 것인지 적은 줄. 칸이 좁아 이름을 못 붙이는 휴대폰에서만 보인다.
  const key = (s, look) =>
    finished(s) || s.registered != null
      ? ''
      : `<span class="fr-key"><i class="fr-magnet">♥</i>내 욕심${
          look.dream >= 0 ? '<i class="fr-dream">꿈</i>아이 꿈' : ''
        }<small>${tail(s, look)}</small></span>`
  // 고등학생이 다음 칸과 견줄 숫자. 내신(5등급)과 모의고사 백분위 가운데 더 높은 칸에 닿는 쪽으로 적는다.
  // 성적표가 아직 없거나 등급을 안 매기는 영재학교면 null 이다.
  function markOf(s) {
    // 재수하는 집은 첫 모의고사를 보기 전까지 지난 수능이 지금 성적이다.
    // 고3 모의고사를 보기 전까지는 고1과 고2 때 본 모의고사로 견준다.
    const last = year(s) >= 10 && !s.mock.length ? s.lastExam : null,
      exam = s.mock.at(-1) || last || s.trials?.at(-1),
      card = s.academic.at(-1),
      grade = card && !giftedCard(s, card) ? gradeNow(s) : null,
      pct = exam ? pctNow(exam) : null
    const both = { grade, pct, name: last ? '지난 수능' : '모의고사' }
    if (pct != null && (year(s) >= 10 || grade == null || levelOfPct(pct) > levelOfGrade(grade))) return { ...both, regular: true, n: pct }
    return grade == null ? null : { ...both, regular: false, n: grade }
  }
  // 배치표 옆의 짧은 말. 고등학생 집에는 다음 칸의 합격선과 지금 성적을 나란히, 초등·중학생 집에는 이대로 크면 몇 등급쯤일지를 적는다.
  const tail = (s, look = ladder(s)) => {
    if (s.registered != null || finished(s)) return ''
    if (!look.clear) return '입시 정보를 모으면 보여요'
    const mine = markOf(s)
    if (!mine)
      return !look.near || s.school === highNames.gift
        ? `지금은 또래 ${crowd}명 중 ${look.rank}등쯤`
        : year(s) < 7
          ? `이대로 크면 고등학교 내신 ${gradeText(look.grade)}쯤`
          : `이대로면 내신 ${gradeText(look.grade)}쯤`
    const { regular, n, name } = mine,
      line = look.next?.[regular ? 'pct' : 'grade'],
      // 다들 잘하는 학교에서 받은 등급은 일반고 아이들의 합격선과 바로 견줄 수 없다.
      fair = regular || ['local', 'work'].includes(highKind(s))
    return line && fair && look.now < look.top && (regular ? Math.round(n) < line : n > line)
      ? `${look.next.name}${particle(look.next.name, '은/는')} ${regular ? `수능 ${pctText(line)}부터, 지금\u00a0${Math.round(n)}` : `내신 ${gradeText(line)}부터, 지금\u00a0${gradeText(n)}`}`
      : regular
        ? `${name} ${pctText(n)}`
        : `지금 내신 ${gradeText(n)}`
  }
  function ladderRow(s, pace) {
    if (!pinned(s)) return ''
    const look = ladder(s, pace),
      over = finished(s) || s.registered != null
    const said = look.cells.map((c, i) => c.name + (c.state === 'off' ? ' 꺼짐' : '') + (look.clear && !over && i === look.now ? ' 지금 이대로면 여기' : '') + (i === look.wish ? ' 내 욕심' : '') + (i === look.dream ? ' 아이의 꿈' : ''))
    return (
      `<span class="fr-rungs" role="img" aria-label="${said.join(', ')}"${look.clear ? '' : ' data-hazy'}>` +
      look.cells
        .map(
          (c, i) =>
            `<span class="fr-cell" data-state="${c.state}"${look.clear && !over && i === look.now ? ` data-now="${year(s) < 7 ? '예상' : '지금'}"` : ''}${c.won ? ' data-won' : ''}>` +
            `<b>${c.name.replace(' ', '<br>')}</b>` +
            (i === look.wish && !over ? '<i class="fr-magnet" title="내 욕심">♥<u>욕심</u></i>' : '') +
            (i === look.dream && !over ? `<i class="fr-dream" title="${tell(s, '{아이}이/가 가고 싶은 곳')}">꿈</i>` : '') +
            (c.mail ? `<i class="fr-mail">✉${c.mail > 1 ? c.mail : ''}</i>` : '') +
            '</span>',
        )
        .join('') +
      '</span>'
    )
  }
  // 아이가 건 약속. 그 과목 저녁을 늘려서 보낸 주마다 바를 정(正) 자가 한 획씩 그어진다.
  const promised = (s) => (typeof betNote === 'function' ? betNote(s) : null)
  const strokes = ['M3 3H21', 'M12 3V20', 'M12 11H19', 'M6 11V20', 'M2 20H22']
  const tally = (n) =>
    n
      ? `<svg class="fr-tally" viewBox="0 0 24 23" role="img" aria-label="저녁을 늘려 보낸 ${n}주">` +
        strokes.slice(0, n).map((d) => `<path d="${d}"/>`).join('') +
        '</svg>'
      : ''
  function betTag(s) {
    const bet = promised(s)
    return bet ? `<span class="fr-bet"><b>${bet.name}</b>${bet.near}${tally(bet.weeks)}</span>` : ''
  }
  // ── 고등학교 목표 ──
  // 갈래마다 다른 지붕과 깃발 색. 냉장고 쪽지와 발표 봉투와 계절 화면이 같은 학교를 그린다.
  const roofs = {
    sci: ['#2f6f9f', '#a7ddf2'],
    lang: ['#2f7d62', '#a9e0c0'],
    jasa: ['#9c3443', '#f7b5a6'],
    art: ['#7a4a9c', '#dfbdf0'],
    work: ['#a8621f', '#f7cd86'],
    local: ['#5a6580', '#c3cde0'],
  }
  function schoolArt(kind, size = 40) {
    const [roof, flag] = roofs[kind] || roofs.local,
      box = (fill, ...list) => list.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`).join('')
    return (
      `<svg class="fr-school" width="${size}" height="${Math.round((size * 26) / 32)}" viewBox="0 0 32 26" shape-rendering="crispEdges" aria-hidden="true">` +
      box('#26233f', [2, 10, 28, 15], [11, 4, 10, 21], [15, 0, 1, 5]) +
      box('#f3e0b8', [3, 13, 26, 11]) +
      box('#fff3d6', [12, 7, 8, 17]) +
      box(roof, [3, 11, 8, 2], [21, 11, 8, 2], [12, 5, 8, 2], [14, 18, 4, 6]) +
      box(flag, [16, 0, 6, 3]) +
      box('#ffce5c', [5, 15, 2, 3], [8, 15, 2, 3], [22, 15, 2, 3], [25, 15, 2, 3], [5, 20, 2, 2], [8, 20, 2, 2], [22, 20, 2, 2], [25, 20, 2, 2]) +
      box('#26233f', [15, 9, 2, 4], [17, 11, 1, 2]) +
      '</svg>'
    )
  }
  // 발표를 아직 안 들은 원서. 붙었는지는 이야기를 고를 때 벌써 정해지므로, 봉투를 열기 전에 냉장고가 먼저 말하지 않게 가린다.
  const tellAt = { gift: [77, 2], art: [79, 3], work: [80, 0], job: [80, 3], sci: [81, 0], lang: [81, 3], jasa: [81, 3] }
  const heardOf = (s, key) => {
    const [turn, week] = tellAt[key] || [0, 0]
    return s.high.sent[key].open != null || (key === 'gift' && s.seen['p-sci-won'] != null) || s.turn > turn || (s.turn === turn && s.week > week)
  }
  function unopened(s) {
    const sent = Object.fromEntries(Object.entries(s.high.sent).map(([key, r]) => [key, r.in == null || r.gone || heardOf(s, key) ? r : { ...r, in: null }]))
    return { ...s, high: { ...s.high, sent } }
  }
  // 학교까지 가는 길에서 아이가 선 자리(0~100). 길은 네 토막이고, 토막마다 가까움을 말하는 말이 하나씩이다.
  function footing([, odds, raw]) {
    const level = highLevel(odds),
      inside = [raw + 1, odds / 0.2, (odds - 0.2) / 0.25, (odds - 0.45) / 0.35][level]
    return Math.round((level + limit(inside, 0.14, 0.88)) * 25)
  }
  // 냉장고에 붙은 고등학교. 정한 곳이 없으면 null 이다.
  function aimOf(real) {
    if (!real.high || year(real) < 4 || year(real) > 6) return null
    const s = unopened(real),
      key = highWon(s)
    // 붙은 학교는 3월에 들어갈 때까지 합격 도장이 찍힌 채로 붙어 있다.
    if (key) return { won: true, kind: highKindOf(key), school: highName(s, key), word: '합격', at: 91, face: 'proud', left: '3월에 입학해요', lack: '', by: '' }
    const note = aimNote(s)
    if (!note) return null
    const kind = s.high.aim,
      by = aimBy(s),
      row = kind === 'local' ? null : aimRow(s),
      was = s.high.log.at(-2),
      at = row ? footing(row) : 62,
      from = was && Math.sign(at - footing(was)) === note.move ? footing(was) : at
    return {
      ...{ ...note, kind, at, from },
      level: row ? highLevel(row[1]) : -1,
      waiting: /발표를 기다려요/.test(note.left),
      face: by === 'parent' ? (note.move > 0 ? 'home' : 'sulky') : note.move < 0 ? 'uneasy' : row && highLevel(row[1]) > 1 ? 'cheer' : 'focus',
    }
  }
  // 이대로 세 달을 보내면 어디쯤 설까. 는 실력만 얹어서 같은 셈을 한 번 더 한다. 계절 화면(season.js)이 카드마다 부른다.
  // 공고는 성적이 아니라 꾸준함과 스스로 하기를 봐서 세 달 뒤를 미리 말하지 못한다. 그때는 지금 자리만 보여 준다.
  function aimThen(s, growth, months = 3) {
    const a = aimOf(s)
    if (!a || a.won || a.kind === 'local') return null
    const due = highDue(s, a.kind)
    if (a.waiting || a.kind === 'work' || due <= s.turn) return { ...a, from: a.at, move: 0, still: true }
    const z = { ...s, turn: Math.min(s.turn + months, due) }
    skills.forEach((k, i) => (z[k] = limit(s[k] + (growth[i] || 0))))
    const row = aimRow(z),
      move = aimMove(aimRow(s), row)
    return { ...a, from: a.at, at: move ? footing(row) : a.at, move, level: highLevel(row[1]), word: highWords[highLevel(row[1])], face: move < 0 ? 'uneasy' : move > 0 ? 'cheer' : a.face }
  }
  const aimMoved = (move) => (move > 0 ? '▲ 세 달 전보다 가까워졌어요' : move < 0 ? '▼ 세 달 전보다 멀어졌어요' : '')
  // 길 하나. 아이 얼굴이 학교 쪽으로 가 있을수록 붙기 쉽다.
  // 가까움을 적은 말은 아이가 없는 쪽 하늘에 뜬다.
  const arrowOf = (move) => (move ? `<em data-move="${move > 0 ? 'up' : 'down'}">${move > 0 ? '▲' : '▼'}</em>` : '')
  const aimWord = (a) => `<b data-level="${a.won ? 4 : a.level}">${a.word}${arrowOf(a.move)}</b>`
  function aimWay(s, a, kid = 28, size = 40, told = false) {
    return (
      `<span class="fr-way" data-kind="${a.kind}"${a.won ? ' data-won' : ''} data-move="${a.move > 0 ? 'up' : a.move < 0 ? 'down' : ''}" style="--at:${a.at}%;--was:${a.from ?? a.at}%" role="img" aria-label="${a.school}까지 가는 길, ${a.word}">` +
      `<span class="fr-road">${[0, 1, 2, 3].map((n) => `<s${a.won || n <= a.level ? ' data-on' : ''}></s>`).join('')}` +
      (a.from != null && a.from !== a.at ? '<u></u>' : '') +
      (told ? `<span class="fr-sky" data-side="${a.at < 50 ? 'r' : 'l'}">${aimWord(a)}</span>` : '') +
      `<i class="fr-kid">${typeof avatar === 'function' ? avatar(s, 'child', a.face, kid) : ''}</i></span>` +
      `<i class="fr-gate">${schoolArt(a.kind, size)}</i></span>`
    )
  }
  function aimPaper(s, a = aimOf(s)) {
    if (!a) return ''
    const move = aimMoved(a.move)
    return (
      `<span class="fr-ahead"><b>${a.school}</b>${a.by ? `<i>${a.by}</i>` : ''}<small>${a.left}</small></span>` +
      aimWay(s, a, 28, 40, true) +
      (move ? `<span class="fr-went" data-move="${a.move > 0 ? 'up' : 'down'}">${move}</span>` : '') +
      `<span class="fr-lack">${a.won ? '합격 통지서를 여기에 붙여 놨어요' : a.lack}</span>`
    )
  }
  // 휴대폰의 접힌 줄에 배치표 대신 들어간다. 중학생에게는 대학보다 이 학교가 먼저다.
  const aimRowOf = (s, a) =>
    `<span class="fr-go">${aimWay(s, a, 26, 36)}<span class="fr-near"><strong>${a.school}</strong>${aimWord(a)}</span></span>`
  // 휴대폰의 접힌 가족 줄 맨 위에 늘 붙어 있는 한마디. 고등학교를 정한 중학생 집은 그 학교, 나머지 집은 배치표의 자리다.
  // 다섯 눈금. 다음 칸이 가까울수록 많이 찬다.
  const pips = (n) => `<i class="fr-pips" aria-hidden="true">${[1, 2, 3, 4, 5].map((k) => `<u${k <= n ? ' class="on"' : ''}></u>`).join('')}</i>`
  const nearText = (near) => `다섯 과목 합쳐 ${near.gap}점쯤 더 오르면 <b>${near.name}</b>`
  // 별 붙인 부탁, 코앞의 다음 칸, 이대로면 어디쯤인지가 한 달씩 번갈아 온다. 옆에 챙길 일이 붙어 있으면 짧게 적는다.
  function wayWord(s) {
    const ask = typeof asks === 'undefined' ? null : asks.now(s),
      near = nearOf(s),
      crowded = caresOf(s).length > 0,
      star = ask && (crowded ? ask.brief : ask.state === 'lost' ? '' : ask.text),
      next = near && (crowded ? `성적 ${near.gap}점 더 오르면 <b>${near.name}</b>` : nearText(near)),
      // 몇 달 안 남은 부탁은 차례를 안 기다린다.
      hot = ask?.hot && star,
      turns = hot ? [hot] : [star, next || (star ? standing(s) : '')].filter(Boolean)
    return turns.length ? turns[s.turn % turns.length] : crowded && !ladder(s).clear && infoWord(s) ? '갈 대학은 아직 몰라요' : standing(s)
  }
  function standing(s) {
    if (!pinned(s)) return ''
    const a = aimOf(s)
    if (a) return `<b>${a.school}</b> ${a.word}${a.move ? (a.move > 0 ? ' ▲' : ' ▼') : ''}`
    // 접힌 줄에는 칸이 안 보인다. 봉투가 붙은 칸 대신 몇 장 냈는지를 적는다.
    const mails = s.registered == null ? ladder(s).cells.reduce((n, c) => n + (c.mail || 0), 0) : 0
    if (mails) return `원서 <b>${mails}장</b>을 냈어요`
    return headline(s).replace(/^지금 /, '')
  }
  // 휴대폰의 접힌 가족 판에 들어가는 두 줄. 칸만 있으면 무슨 표인지 모른다.
  function ladderStrip(s) {
    if (!pinned(s)) return ''
    const aim = aimOf(s)
    if (aim) return `<span class="fr-head"><span>${aim.won ? '3월부터 다닐 학교' : aim.by ? aim.by.replace(/ 정함$/, ' 정한 고등학교') : '가고 싶은 고등학교'}</span>${betTag(s) || `<span class="fr-key"><small>${aim.left}</small></span>`}</span>${aimRowOf(s, aim)}`
    const look = ladder(s)
    // 약속을 걸어 둔 동안에는 그 쪽지가 자석 설명 자리에 붙는다.
    return `<span class="fr-head"><span>${headline(s, look)}</span>${betTag(s) || key(s, look)}</span>${ladderRow(s)}${goals(s, wayWord(s))}`
  }
  // 배치표 밑에 적는 두 줄. 별 붙인 부탁이 어디까지 왔는지와, 코앞일 때만 다음 칸까지 남은 점수.
  // 가족 줄 맨 위에 이미 붙은 말(top)은 또 적지 않는다.
  function goals(s, top = '') {
    const has = (text) => top === text,
      now = typeof asks === 'undefined' ? null : asks.now(s),
      next = nearOf(s),
      ask = now && !has(now.text) && !has(now.brief) ? now : null,
      near = next && !has(nearText(next)) ? next : null
    if (!ask && !near) return ''
    return `<span class="fr-goals">${ask ? `<span class="fr-near">${ask.text}</span>` : ''}${near ? `<span class="fr-near">${nearText(near)}${pips(near.pips)}</span>` : ''}</span>`
  }
  // 배치표가 붙기 전 한 달은 급식표가 그 자리에 있다.
  const lunch = (s) =>
    `<span class="fr-head"><i>${month(s)}월 급식표</i></span><span class="fr-lunch">${tell(s, s.turn % 2 ? '수요일 가지볶음에 엑스가 쳐져 있다. 그날은 밥만 먹고 올 게 뻔하다.' : '금요일 돈가스에 동그라미가 세 개 쳐져 있다. {아이}이/가 그렸다.')}</span>`
  const chart = (s, pace) => {
    if (!pinned(s)) return lunch(s)
    const look = ladder(s, pace)
    return `<span class="fr-head"><i>배치표</i><span>${look.clear || finished(s) || s.registered != null || look.cells.some((c) => c.mail) || s.offers?.length ? headline(s, look) : !infoWord(s) ? '' : `지금 ${Math.round(s.정보)}, 20이 되면 보여요`}</span><small>${tail(s, look)}</small></span>${ladderRow(s, pace)}${key(s, look)}${goals(s)}`
  }
  // 달 수를 읽는 대로 적는다.
  const months = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두']
  const promisesOf = (s) => (typeof rulesOf === 'function' ? rulesOf(s) : [])
  const until = ({ left }) => (left <= 1 ? '이번 달까지예요' : `${months[left] ? months[left] + ' 달' : left + '달'} 남았어요`)

  // ── 요즘 챙길 것 ──
  // 벌어진 큰일, 큰일이 남긴 자리, 내리막, 힘든 철. 냉장고 쪽지와 가족 판과 계절 화면이 같은 말을 쓴다.
  // 무엇을 하면 되나. 내가 할 일은 언제든 바꿀 수 있으니 그것부터 말한다. 이름은 계절 화면의 카드 이름이다.
  const ways = {
    role: { near: '아이 옆에 있어 주면', us: '우리 둘을 챙기면', work: '돈을 더 벌면', info: '정보를 모으면' },
    dir: { like: '좋아하는 걸 밀어주면', easy: '쉬엄쉬엄 가면', balance: '골고루 하면', save: '돈을 아끼면', study: '공부에 힘주면' },
  }
  const ends = { affair: '잦아들어요', slide: '멈춰요', spell: '빨리 끝나요', scar: '나아져요' }
  // 내리막인 사이와 의욕이 지금 어디이고, 얼마나 더 올라와야 끝나는지. 내리막이 아니면 null 이다.
  const bottom = 15
  function slideNote(s, id) {
    const e = slides[id],
      now = Math.round(s[e.key]),
      mark = slideMark(s, e.key)
    if (!mark) return null
    const state = mark === 'held' ? 'held' : now <= bottom ? 'floor' : 'down',
      fall = id === 'will' ? '떨어' : '멀어'
    return {
      ...{ id, key: e.key, now, edge: e.edge, safe: e.safe, state, fall },
      word: { held: `더는 안 ${fall}져요`, floor: '바닥이에요', down: `▼ 매주 ${fall}져요` }[state],
      left: `${e.safe}까지 ${Math.max(1, e.safe - now)} 더 올려요`,
    }
  }
  // troublesOf 에 지금 잘 챙기고 있는지(ok)와 한 줄로 줄인 말(brief)을 붙인다.
  function caresOf(s) {
    if (finished(s) || s.registered != null) return []
    return troublesOf(s).map((t) => {
      const slide = t.kind === 'slide' ? slideNote(s, t.id) : null,
        { role = [], dir = [] } = t.help || {},
        ok = slide ? slide.state === 'held' : role.includes(s.role) || dir.includes(s.dir),
        way = ways.role[role[0]] || ways.dir[dir[0]]
      const kept = { affair: '챙긴 덕분에 더 안 커져요', scar: '챙긴 덕분에 나아지고 있어요', spell: '챙긴 덕분에 곧 지나가요' }
      return {
        ...{ ...t, slide, ok, hot: t.phase || slide?.state || '' },
        brief: ok ? (slide ? `멈췄어요. ${slide.left}` : kept[t.kind]) : way ? `${way} ${ends[t.kind]}` : t.tip,
      }
    })
  }
  // 요즘 어떤 철인지. 힘든 철이 없으면 식구들이 정한 약속을, 그것도 없으면 오래 미룬 일을 적어 둔다.
  const title = (t) => (['affair', 'scar'].includes(t.kind) ? '' : '요즘 ') + t.name
  function memo(s) {
    const [note, other] = caresOf(s),
      bet = promised(s)
    if (bet)
      return (
        `<b class="fr-goal"${bet.name.length > 11 ? ' data-long' : ''}>${bet.name}</b><span>${bet.left}${tally(bet.weeks)}</span>` +
        (note ? `<small>${title(note)}</small>` : '')
      )
    // 둘이 겹친 집은 둘 다 한 줄씩 적는다. 하나만 적으면 나머지를 까먹는다.
    if (other) return [note, other].map((t) => `<b>${t.name}</b><span>${t.brief}</span>`).join('')
    if (note)
      return `<b>${title(note)}</b><span>${note.ok ? note.brief : note.slide ? `지금 ${note.slide.now}. ${note.brief}` : note.tip}</span>`
    if (finished(s) || s.registered != null) return ''
    const rule = promisesOf(s).at(-1)
    if (rule) return `<b>${rule.say}</b><span>우리 집 약속, ${until(rule)}</span>`
    const late = [
      ['us', putOff(s, 'us'), tell(s, '{짝}과/와 단둘이 밥 먹기')],
      ['near', putOff(s, 'near'), tell(s, '{아이} 옆에 앉기')],
      ['info', putOff(s, 'info'), '설명회 가 보기'],
    ]
      .filter(([k, n]) => n >= 6 && k !== s.role && !on(s, 'separate'))
      .sort((a, b) => b[1] - a[1])[0]
    return late ? `<b>${late[2]}</b><span>${late[1] < 12 ? months[late[1]] + ' 달째' : Math.floor(late[1] / 12) + '년 넘게'} 못 했어요</span>` : ''
  }
  // 흐르는 화면의 왼쪽 아래. 휴대폰에서는 가족 판의 접힌 줄에 배치표만 들어간다.
  function fridgeDoor(s) {
    const note = memo(s),
      goal = aimPaper(s),
      open = pinned(s) ? 'data-fr="open" title="누르면 자석을 옮길 수 있어요"' : 'disabled'
    return (
      `<section class="fr-door" aria-label="냉장고 문"${goal ? ' data-aim' : ''}>` +
      `<button type="button" class="fr-aim" data-fr="aim" title="누르면 이 학교가 무엇을 보는지 나와요"${goal ? '' : ' hidden'}>${goal}</button>` +
      `<button type="button" class="fr-chart" ${open}>${chart(s)}</button>` +
      `<button type="button" class="fr-tiny" ${open}${goal ? '' : ' hidden'}>${tiny(s)}</button>` +
      `<p class="fr-memo"${note ? '' : ' hidden'}>${note}</p></section>`
    )
  }
  // 넓은 화면에서 고등학교 쪽지 옆으로 밀려난 대학 배치표. 불 켜진 칸만 작게 남는다.
  function tiny(s) {
    if (!pinned(s)) return ''
    const look = ladder(s)
    return (
      `<i>대학 배치표</i><span class="fr-lamps">${look.cells.map((c, i) => `<s data-state="${c.state}"${look.clear && i === look.now ? ' data-now' : ''}></s>`).join('')}</span>` +
      `<span>${look.clear ? `${year(s) < 7 ? '이대로 크면' : '이대로면'} <b>${place(look)}</b>쯤` : '아직 몰라요'}</span>`
    )
  }
  const last = new WeakMap()
  const put = (el, html) => {
    if (!el || last.get(el) === html) return
    last.set(el, html)
    el.innerHTML = html
  }
  function fridgeRefresh() {
    if (typeof document === 'undefined' || typeof s === 'undefined' || !s?.family) return
    document.querySelectorAll('.fr-chart').forEach((el) => put(el, chart(s)))
    const note = memo(s),
      goal = aimPaper(s)
    document.querySelectorAll('.fr-aim').forEach((el) => {
      put(el, goal)
      el.hidden = !goal
      el.closest('.fr-door').toggleAttribute('data-aim', !!goal)
    })
    document.querySelectorAll('.fr-tiny').forEach((el) => {
      put(el, tiny(s))
      el.hidden = !goal
    })
    document.querySelectorAll('.fr-memo').forEach((el) => {
      put(el, note)
      el.hidden = !note
    })
  }
  // 누르면 열리는 큰 배치표. 자석은 여기서 옮긴다.
  const schools = (i) => {
    const list = [...new Set(colleges.filter((c) => !c.special && rungAt(c) === i).map((c) => c.school))]
    if (i === 0) return '집에서 다니는 전문대 세 곳'
    // 셋째는 넓은 화면에서만 보인다.
    return list.slice(0, 2).join(', ') + (list[2] ? `<u>, ${list[2]}</u>` : '') + (list.length > 3 ? ' 등' : '')
  }
  // 그 칸에 작년에 붙은 아이들. 낮은 쪽 학과에 닿는 값이라 ‘부터’라고 적는다.
  // 좁은 화면에서 줄이 나뉘어도 ‘백분위’와 숫자는 붙어 다닌다.
  const needOf = (i) => `내신 ${gradeText(rungs[i][2])}이나 수능 ${pctText(rungs[i][3]).replace(' ', '\u00a0')}부터`
  // 큰 배치표 맨 위에서 지금 성적을 풀어 적는다.
  function marksLine(s, look) {
    const mine = markOf(s)
    if (mine) {
      const { grade, pct, name } = mine,
        test = pct == null ? '' : `${name}${particle(name, '은/는')} ${tight(pctText(pct))}${particle(pctText(pct), '이에요/예요')}.`
      if (grade == null || year(s) >= 10) return ' ' + test
      // 두 성적이 닿는 칸보다 위를 가리키는 집에는 왜 그런지 말해 준다.
      const reach = Math.max(rungOf(levelOfGrade(grade) + 0.01), pct == null ? 0 : rungOf(levelOfPct(pct) + 0.01))
      return ` 지금 내신은 ${gradeText(grade)}이${test ? '고 ' + test : '에요.'}${look.now > reach ? ' 원서를 여러 장 쓰니까 조금 높은 데까지 봤어요.' : ''}`
    }
    return look.near && s.school !== highNames.gift ? ` 고등학교 내신으로는 ${gradeText(look.grade)}쯤 받을 것 같아요.` : ''
  }
  function rows(s) {
    const look = ladder(s),
      known = s.정보 >= 55 || year(s) >= 9,
      still = !finished(s) && s.registered == null
    return look.cells
      .map((c, i) => {
        const here = look.clear && still && i === look.now
        const word = !still
          ? c.won
            ? '여기로 가요'
            : c.mail
              ? `원서 ${c.mail}장을 냈어요`
              : ''
          : here
            ? '이대로면 여기쯤이에요'
            : c.state === 'off'
              ? '지금은 멀어요'
              : c.state === 'safe'
                ? '여기보다는 위예요'
                : i > look.now || !look.clear
                  ? '아직 갈 수 있어요'
                  : '성적이 떨어지면 여기예요'
        const mine = i === look.wish
        return (
          `<li class="fr-row" data-state="${c.state}"${here || c.won ? ' data-now' : ''}><span class="fr-lamp"></span>` +
          `<span class="fr-name"><b>${c.name}${i === look.dream && still ? '<i class="fr-dream">꿈</i>' : ''}</b><em>${word}</em>${
            c.mail && still ? `<em>원서 ${c.mail}장을 냈어요</em>` : ''
          }` +
          `${known ? `<small>${schools(i)}</small>` : ''}${i && (known || year(s) >= 7) ? `<small class="fr-need">${needOf(i)}</small>` : ''}</span>` +
          (still
            ? `<button type="button" class="fr-put" data-fr="wish:${i}" aria-pressed="${mine}" aria-label="${c.name}에 내 자석 붙이기">` +
              `${mine ? '♥<span>내 욕심</span>' : '붙이기'}</button>`
            : '') +
          '</li>'
        )
      })
      .reverse()
      .join('')
  }
  const chips = (s, fx) => (typeof chipRow === 'function' ? chipRow(effectChips(s, fx)) : '')
  const rules = (s) => {
    const list = promisesOf(s)
    return list.length
      ? '<div class="fr-rules"><h3>우리 집 약속</h3>' +
          list
            .map((r) => `<p><b>${r.say}</b><small>${until(r)}. 달마다 이만큼 달라져요.</small>${chips(s, r.fx)}</p>`)
            .join('') +
          '</div>'
      : ''
  }
  const sheet = (s) => {
    const look = ladder(s),
      still = !finished(s) && s.registered == null,
      sent = look.cells.some((c) => c.mail),
      [spot, mood] = words[look.greed]
    return (
      `<div class="fr-sheet"><div class="fr-side"><p class="fr-now">${headline(s, look, true)}${
        look.clear && still && !sent
          ? `이에요. ${
              year(s) < 7
                ? `지금은 또래 ${crowd}명 중 ${look.rank}등쯤이고, 요즘 배우는 빠르기로 고3까지 가면 어디쯤일지 셈한 거예요.`
                : `또래 ${crowd}명 중 ${look.rank}등쯤 해요.`
            }${marksLine(s, look)}`
          : ''
      }</p>` +
      (still
        ? `<p class="fr-wish"><i class="fr-magnet">♥</i><span>하트 자석은 <b>내 욕심</b>이에요. ${
            look.clear
              ? `${spot}에 붙어 있어요. ${tell(s, mood)}`
              : '이대로면 어디쯤인지 아직 몰라서, 내 욕심이 큰지 작은지도 몰라요.'
          }</span></p>`
        : '') +
      (s.goal && still
        ? `<p class="fr-wish fr-hope"><i class="fr-dream">꿈</i><span>${tell(s, '{아이}은/는 ')}<b>${
            colleges[s.goal.id].title
          }</b>에 가고 싶대요.${s.goal.near != null ? ` 그 옆에 ${colleges[s.goal.near].title}도 적어 놨어요.` : ''}</span></p>`
        : '') +
      rules(s) +
      (still
        ? '<p class="fr-help">불이 켜진 칸은 아직 갈 수 있는 곳이에요. 학년이 오를수록 하나씩 꺼지고, 성적이 오르면 다시 켜지기도 해요. ‘붙이기’를 누르면 하트 자석이 그 칸으로 가요.</p>' +
          (s.정보 >= 55 || year(s) >= 7
            ? '<p class="fr-help">칸마다 작년에 붙은 아이들의 성적을 적었어요. 내신 등급은 1이 가장 좋고 5까지 있어요. 백분위 75는 100명 가운데 75명보다 잘했다는 뜻이에요.</p>'
            : '')
        : '') +
      `</div><ol class="fr-list">${rows(s)}</ol></div>`
    )
  }
  function fridgeSheet() {
    modal('냉장고에 붙은 배치표', sheet(s))
  }

  // 쪽지를 누르면 열리는 종이. 그 학교가 무엇을 보는지, 우리는 어디까지 왔는지, 붙으면 집이 어떻게 달라지는지 적는다.
  const steps = ['아직 멀어요', '조금 멀어요', '해 볼 만해요', '가까워요']
  const studies = {
    sci: '수학과 과학을 훨씬 많이 배워요. 다들 잘하는 아이들이라 그 두 과목은 등수가 많이 밀려요.',
    lang: '영어가 빨리 늘어요. 다들 영어를 잘해서 등수는 많이 밀리고, 과학 수업은 적어요.',
    jasa: '다섯 과목을 조금씩 더 많이 배워요. 잘하는 아이들이 모여서 등수는 다 조금씩 밀려요.',
    art: '하루에 몇 시간씩 실기를 배워요. 그만큼 수학과 과학은 덜 배워요.',
    work: '기계와 전기를 배워요. 다섯 과목은 덜 배우고, 고3이 되면 회사에 먼저 원서를 낼 수 있어요.',
    local: '다섯 과목을 골고루 배워요. 저녁 학원도 지금처럼 다닐 수 있어요.',
  }
  const rulesOfHigh = (s, kind) =>
    ({
      sci: '영재학교는 붙은 다음에 안 가겠다고 해도 돼요. 과학고는 붙으면 올해 다른 고등학교에 못 가요.',
      art: '붙으면 올해 다른 고등학교에 못 가요. 떨어지면 일반고에 가요.',
      work: '붙으면 올해 다른 고등학교에 못 가요. 떨어지면 특성화고나 일반고에 갈 수 있어요.',
      local: '중3 겨울에 가고 싶은 학교를 적어 내고, 1월 말에 추첨 결과가 나와요.',
    })[kind] ||
    (cityZone(s.area)
      ? '이 원서를 쓰면 일반고는 집 근처 두 곳만 적을 수 있어요. 서울 전체에서 고르는 두 칸은 못 써요.'
      : s.area === 5
        ? '이 원서를 쓰면 읍내 일반고에는 같이 못 내요. 떨어지면 48분 걸리는 학교로 가요.'
        : '이 원서를 쓰면 일반고 1지망은 못 써요. 떨어지면 2지망으로 적은 학교부터 봐요.')
  const facts = (s, kind) => {
    const h = highs[kind]
    return [
      ['돈', h.fee ? `한 달에 <b>${h.fee}만 원</b>${h.dorm ? '(밥값과 기숙사비)' : '을 내요'}. 들어갈 때 ${h.first}만 원이 더 들어요.` : kind === 'work' ? `등록금이 없어요. 들어갈 때 작업복값 ${h.first}만 원쯤만 들어요.` : '등록금이 없어요.'],
      ['다니기', h.dorm ? '<b>기숙사</b>에 살고 주말에 집에 와요. 평일 저녁에는 학원에 못 가요.' : kind === 'local' ? '집에서 가까운 학교로 가요.' : `집에서 <b>${h.commute}분</b>쯤 걸려요.`],
      ['공부', studies[kind]],
      // 벌써 붙은 집에는 원서 얘기가 필요 없다.
      aimOf(s)?.won ? null : ['원서', rulesOfHigh(s, kind)],
    ].filter(Boolean)
  }
  // 원서 이야기가 화면에 떠 있는 동안에는 못 뗀다. 떼면 지금 답하던 이야기가 갈 데가 없어진다.
  const asking = (s) => s.queue?.[0]?.week <= s.week && !!s.queue[0].id?.startsWith('p-')
  // 아이가 정한 목표를 떼면 아이가 서운해하고, 내가 정한 목표를 떼면 아이가 홀가분해한다.
  const offFx = (s) => (aimBy(s) === 'parent' ? '신뢰+2 스트레스-3' : '의욕-5 신뢰-2 스트레스-2')
  function aimPage(s) {
    const a = aimOf(s)
    if (!a) return `<div class="fr-plan"><p>냉장고에 붙은 고등학교 이름을 뗐어요.</p><button type="button" class="gold wide" data-fr="shut">알겠어요</button></div>`
    const near = a.won || a.kind === 'local' ? null : highNear(s, a.kind),
      shown = near && s.정보 >= 20,
      about = a.kind === 'art' && artOf(s) === 2 ? highAbout.sport : highAbout[a.kind === 'sci' && a.school === highNames.gift ? 'gift' : a.kind]
    return (
      `<div class="fr-plan" data-kind="${a.kind}"><p class="fr-about">${about.replace(/^[^:]+: /, '').replace('시·도', '시\u2060·\u2060도')}</p>` +
      `<div class="fr-big">${aimWay(s, a, 44, 68)}${a.level >= 0 && !a.won ? `<ol>${steps.map((w, n) => `<li${n === a.level ? ' aria-current="true"' : ''}>${w}</li>`).join('')}</ol>` : ''}</div>` +
      `<p class="fr-sum"><b>${a.word}</b> ${[aimMoved(a.move), a.left].filter(Boolean).join('. ')}</p>` +
      (shown
        ? `<h3>${tell(s, '이 학교가 보는 {아이}의 성적과 준비')}</h3><ul class="fr-look">${near.rows.map((r) => `<li${r.ok ? ' data-ok' : ''}><i>${r.ok ? '○' : '△'}</i>${r.name}<b>${r.now}</b></li>`).join('')}</ul>`
        : '') +
      (a.lack ? `<p class="fr-want">${a.lack}.</p>` : '') +
      `<h3>${a.won ? '3월부터 달라지는 것' : '이 학교에 가면'}</h3><dl>${facts(s, a.kind)
        .map(([name, text]) => `<dt>${name}</dt><dd>${text}</dd>`)
        .join('')}</dl>` +
      (a.won || a.waiting || asking(s)
        ? ''
        : `<button type="button" class="fr-off" data-fr="off"><span>${tell(s, aimBy(s) === 'parent' ? '“없던 걸로 하자” 하고 뗀다' : '{아이}한테 말하고 냉장고에서 뗀다')}</span>${chips(s, offFx(s))}</button>`) +
      '</div>'
    )
  }
  function aimSheet() {
    const a = aimOf(s)
    if (a) modal(a.school, aimPage(s))
  }
  if (typeof document !== 'undefined')
    document.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-fr]')
      if (!b || typeof s === 'undefined' || !s?.family) return
      const [what, n] = b.dataset.fr.split(':')
      if (what === 'open') {
        if (typeof sfx === 'function') sfx('page')
        fridgeSheet()
      } else if (what === 'aim') {
        if (typeof sfx === 'function') sfx('page')
        aimSheet()
      } else if (what === 'shut') setClose()
      else if (what === 'off') {
        const box = document.querySelector('.fr-plan'),
          school = aimOf(s)?.school
        if (!box || !school) return
        const moved = applyEffects(s, offFx(s))
        setAim(s, null)
        mendQueue(s)
        note(s, '냉장고에서 뗀 고등학교', tell(s, `냉장고에 붙여 둔 ${school} 이름을 뗐다. 어디에 갈지는 다시 생각해 보기로 했다.`), 'fridge')
        if (typeof sfx === 'function') sfx('page')
        save()
        box.outerHTML = aimPage(s)
        fridgeRefresh()
        if (typeof panelRefresh === 'function') panelRefresh()
        if (typeof panelMoved === 'function' && moved.length) panelMoved(moved)
        document.querySelector('.fr-plan button')?.focus({ preventScroll: true })
      } else if (what === 'wish') {
        s.magnet = +n
        if (typeof sfx === 'function') sfx('stamp')
        save()
        const box = document.querySelector('.fr-sheet')
        if (box) box.outerHTML = sheet(s)
        document.querySelector(`.fr-sheet [data-fr="wish:${n}"]`)?.focus({ preventScroll: true })
        fridgeRefresh()
        if (typeof panelRefresh === 'function') panelRefresh()
      }
    })
  return { fridgeDoor, ladderRow, ladderStrip, wayWord, fridgeRefresh, fridgeSheet, slideNote, caresOf, aimOf, aimThen, aimWay, aimMoved, aimSheet, schoolArt }
})()
