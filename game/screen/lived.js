'use strict'
// 겪은 일 모으기. 큰일이 끝날 때, 성향을 알아낼 때, 고등학교에 갈 때를 판이 끝나기를 기다리지 않고 적어 둔다.
//   keepLived(s, 어떻게)  큰일 하나가 끝난 자리에서 affairs.js 가 부른다. 지금 하는 판만 적는다
//   gatherLived()        예전 저장에서 이미 끝난 큰일까지 주워 담고, 모은 것을 통째로 돌려준다
//   livedOf(s)           이 집이 겪은 큰일 [{ id, how, name, line, bare, turn }]. 겪은 차례대로
//   missedOf(s, 셋)      이 집에는 안 온 큰일의 이름표
//   affairTip(이름표)     안 겪은 큰일의 귀띔 { hint, when }. 이름은 알려 주지 않는다
//   hideName(글, 이름)    이미 이름이 들어간 글에서 아이 이름을 뺀다
// 집은 씨앗과 회차로 가른다. 저장해 둔 때로 돌아가 다시 겪으면 회차가 같아서 그 집 칸을 고쳐 쓰고, 겹쳐 세지 않는다.
const livedKey = 'kipsi-lived-1'
const { keepLived, gatherLived, livedOf, missedOf, affairTip, hideName, homeMark } = (() => {
  const homeMark = (z) => `${z.seed}-${z.round || (typeof roundOf === 'function' ? roundOf(z) : 1)}`
  const blank = () => ({ affairs: {}, kids: {}, highs: {}, loves: {} }),
    book = () => ({ ...blank(), ...read(livedKey, {}) })
  // 한 칸에는 최근에 겪은 집 넷까지 남긴다. 저장 자리가 끝없이 커지지 않게 한다.
  const trimmed = (rows, most = 4) => Object.fromEntries(Object.entries(rows).slice(-most))
  const quietly = (fn, other = '') => {
    try {
      return fn() ?? other
    } catch {
      return other
    }
  }
  const real = (how) => ['good', 'bad', 'moved'].includes(how)
  const bareTags = { 아이: '아이' }

  // 나윤이가 → 아이가. ‘지우개’처럼 이름으로 시작하는 다른 낱말은 건드리지 않는다.
  const after = '가|는|를|와|랑|한테|한테서|네|의|도|만|에게|보다|처럼|하고|까지|부터|한테는|랑은|에게서'
  function hideName(text, name) {
    if (!text || !name || name === '아이') return text || ''
    const swap = (word, to, tail = '') => (text = text.replace(new RegExp(word + '(?=' + tail + '(?![가-힣]))', 'g'), to))
    swap(calledName(name), '아이', `(?:${after})?`)
    swap(name + '[아야]', '얘야')
    swap(name, '아이')
    return text
  }

  // 끝 이야기의 제목이 그대로 ‘우리 집이 어떻게 넘겼는지’ 한 줄이다.
  function rowOf(home, id, how) {
    const e = affairs[id],
      ending = storyOf(how === 'good' ? e.good : how === 'bad' ? e.bad : e.away || ''),
      // 이어받은 저장에서 뒤늦게 적을 때도 그 일이 끝난 달로 돌아가서 적는다. 지금 달로 적으면 친구 이름과 학기가 그때와 달라진다.
      ended = home.seen?.[ending?.id],
      z = ended < home.turn ? { ...home, turn: ended, affair: { id } } : home,
      opening = storyOf(e.open),
      worded = (t, extra) => quietly(() => (typeof t === 'function' || typeof t === 'string' ? tell(z, t, extra) : '')),
      value = (v) => quietly(() => (typeof v === 'function' ? v(z) : v)),
      line = ending?.title || (how === 'moved' ? '이사하면서 끝난 일' : e.name),
      scene = ending || opening || {}
    return {
      how,
      name: worded(e.name),
      line: worded(line),
      bare: hideName(worded(line, bareTags), z.name),
      text: worded(ending?.text),
      bareText: hideName(worded(ending?.text, bareTags), z.name),
      began: worded(opening?.title, bareTags),
      turn: z.seen?.[ending?.id] ?? z.seen?.[e.open] ?? z.turn,
      from: z.seen?.[e.open] ?? z.turn,
      place: value(scene.place) || 'living',
      who: value(scene.who) || 'family',
      face: value(scene.face) || '',
      child: z.name,
      seed: z.seed,
      area: z.area,
      family: { girl: z.family?.girl, mom: z.family?.mom, diff: z.family?.diff },
    }
  }
  // 알아낸 성향, 다니게 된 고등학교, 시작된 첫사랑. 같은 집은 한 번만 적힌다.
  function meet(all, z) {
    const mark = homeMark(z)
    for (const n of natures) {
      if (z.natures?.[n.key] == null) continue
      const rows = (all.kids[n.key] ||= {}),
        side = +n.is(z)
      delete rows[mark]
      // 같은 쪽은 최근 두 아이까지만 남겨서, 드물게 만난 쪽이 밀려나지 않게 한다.
      const same = Object.keys(rows).filter((k) => rows[k].side === side)
      if (same.length > 1) delete rows[same[0]]
      rows[mark] = { side, child: z.name }
    }
    const love = z.heart?.id || (z.seen?.['f-shampoo'] != null ? 'gloves' : '')
    if (hearts.plots[love]) {
      const rows = { ...all.loves[love] }
      delete rows[mark]
      // 어떻게 끝났는지는 졸업한 뒤에 적는다.
      rows[mark] = { child: z.name, line: z.end?.love || '' }
      all.loves[love] = trimmed(rows)
    }
    if (z.school && year(z) >= 7) {
      // 이름을 정해 둔 학교 말고는 다 동네 일반고다. 체고는 예고와 한 칸에 둔다.
      const kind = Object.keys(highNames).find((k) => highNames[k] === z.school) || (z.school === highs.art.also ? 'art' : 'local'),
        rows = { ...all.highs[kind] }
      delete rows[mark]
      rows[mark] = { school: z.school, child: z.name }
      all.highs[kind] = trimmed(rows)
    }
  }
  function write(all, z, id, row) {
    const rows = { ...all.affairs[id] },
      mark = homeMark(z)
    delete rows[mark]
    rows[mark] = row
    all.affairs[id] = trimmed(rows)
  }
  // 지금 하는 판에서 끝난 일만 적는다. 저절로 흘려보낸 해(고등학생부터 시작)와 예시로 지어낸 집은 적지 않는다.
  function keepLived(z, how) {
    const id = z.affair?.id
    if (!real(how) || !affairs[id] || typeof s === 'undefined' || z !== s || typeof put !== 'function') return
    if (typeof preview !== 'undefined' && preview) return
    quietly(() => {
      const all = book()
      // 끝 이야기를 겪는 중이면 그 이야기는 이번 달 일이다.
      write(all, z, id, { ...rowOf(z, id, how), turn: z.turn, weeks: Math.max(1, weekNo(z) - z.affair.from) })
      meet(all, z)
      put(livedKey, all)
    })
  }
  function gatherLived() {
    const all = book(),
      now = typeof s !== 'undefined' && s && !preview ? s : read(slot),
      homes = [read(previousKey), ...read(bookmarkKey, []), now].filter((z) => z?.version === 3 && z.family && z.seen && !z.sample)
    for (const z of homes)
      quietly(() => {
        for (const [id, how] of Object.entries(z.affairs || {}))
          if (affairs[id] && real(how) && z.seen[affairs[id].open] >= (z.jumped || 0) && !all.affairs[id]?.[homeMark(z)]) write(all, z, id, rowOf(z, id, how))
        meet(all, z)
      })
    put(livedKey, all)
    return all
  }
  const livedOf = (z) => {
    const all = read(livedKey, {}).affairs || {}
    return Object.entries(z.affairs || {})
      .filter(([id, how]) => affairs[id] && real(how) && z.seen?.[affairs[id].open] != null)
      .map(([id, how]) => {
        const row = all[id]?.[homeMark(z)],
          { name, line, bare, turn } = row?.how === how ? row : rowOf(z, id, how)
        return { id, how, name, line, bare, turn }
      })
      .sort((a, b) => a.turn - b.turn)
  }

  // ── 안 겪은 일 ──
  const spanWords = (e) => {
    const list = [...new Set((e.span || []).flatMap(([a, b]) => [a.split('-')[0], b.split('-')[0]]))]
    // 새 학기에만 오는 일은 학년을 하나씩 적는다.
    if (e.span?.length > 2) return list.join(', ') + ' 학기 초에'
    return list.length > 1 ? `${list[0]}에서 ${list.at(-1)} 사이에` : `${list[0] || '초5'} 때`
  }
  // 앨범의 좁은 칸에 적는 짧은 꼴. ‘초5~중2, 딸 키울 때’
  const spanShort = (e) => {
    const list = [...new Set((e.span || []).flatMap(([a, b]) => [a.split('-')[0], b.split('-')[0]]))]
    return (list.length > 1 ? `${list[0]}~${list.at(-1)}` : list[0] || '초5') + (e.span?.length > 2 ? ' 학기 초' : '') + (e.girl === true ? ', 딸 키울 때' : e.girl === false ? ', 아들 키울 때' : '')
  }
  function affairTip(id) {
    const e = affairs[id],
      home = e.girl === true ? '딸을 키우면 ' : e.girl === false ? '아들을 키우면 ' : ''
    return {
      hint: quietly(() => tell(recordFamily({}), e.hint, { 아이: '아이', 친구: '단짝', 짝: '배우자' })),
      when: `${home}${spanWords(e)} 생길 수 있어요`,
      short: spanShort(e),
    }
  }
  // 다음 판이 궁금하게 이번 집에 안 온 일을 고른다. 한 번도 못 본 일이 먼저고, 비슷한 갈래가 겹치지 않게 한다.
  function missedOf(z, count = 3) {
    const known = read(livedKey, {}).affairs || {},
      rows = Object.entries(affairs)
        .filter(([id, e]) => e.hint && !real(z.affairs?.[id]) && z.affair?.id !== id && z.nap?.id !== id)
        .map(([id, e]) => ({ id, kind: e.kind, sort: (known[id] ? 2 : 0) + (e.short ? 0.6 : 0) + roll(z, 'missed/' + id, 0) }))
        .sort((a, b) => a.sort - b.sort)
    const picked = []
    for (const fresh of [true, false])
      for (const r of rows)
        if (picked.length < count && !picked.includes(r) && !(fresh && picked.some((p) => p.kind === r.kind))) picked.push(r)
    return picked.map((r) => r.id)
  }
  return { keepLived, gatherLived, livedOf, missedOf, affairTip, hideName, homeMark }
})()
