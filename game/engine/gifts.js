'use strict'
// 몸에 붙은 힘. 저녁마다 시킨 취미가 쌓여서 몇 해 뒤 아이에게서 나온다. 화면(DOM)은 모른다.
//   gifts.rows(s)            다섯 힘의 지금 모습 [{ key, hobby, name, n, lv, next, need, side }]
//   gifts.count(s, 취미)     그 취미를 한 저녁 수. gifts.level(s, key) 는 0~3단계
//   gifts.push(s, 수치)      이대로 가면 닿는 곳을 얼마나 옮기나(course.js 의 pressure)
//   gifts.exam(s, 과목)      학교 시험에서 더 나오는 점수. 고등학교 성적표에는 그 절반이 들어간다(school.js)
//   gifts.stage(s) gifts.talk(s) gifts.calm(s) gifts.mend(s)   가을 무대, 면접, 친구 문제, 친구 사이가 풀리는 빠르기
//   gifts.tasks(s, 달) gifts.auto(s, 일) gifts.settle(s, 일, 'a'|'b')   2단계가 되어 멈추는 날
//   gifts.month(s) gifts.line(s) gifts.echo(s)   달이 끝날 때, 단계가 오른 줄, 몇 달에 한 번 그 힘이 보이는 줄
//   gifts.pick(s, 이야기, 누가) gifts.near(s, 이야기)   아이가 나서는 보기, 조금 모자랐던 집의 한 줄
//   gifts.nick(s) gifts.nickRow(s)   반 애들이 부르는 이름
// 저장은 s.gifts(2단계에서 고른 쪽)와 s.giftSeen(보여 준 단계)뿐이다. 단계는 s.history 의 저녁을 세면 나오므로 옛 저장도 된다.
{
  const steps = [36, 96, 168],
    // 표의 차례가 화면에 놓이는 차례다. hobby 는 base.js 의 hobbies 번호, did 는 ‘운동 저녁 41번’에 쓰는 말이다.
    kinds = {
      mix: { hobby: 1, name: '친구 사귀는 힘', did: '친구랑 논 저녁' },
      dig: { hobby: 2, name: '파고드는 힘', did: '실험한 저녁' },
      run: { hobby: 3, name: '버티는 힘', did: '운동한 저녁' },
      read: { hobby: 4, name: '읽는 힘', did: '책 읽은 저녁' },
      make: { hobby: 5, name: '만드는 힘', did: '뭔가 만든 저녁' },
    },
    keys = Object.keys(kinds),
    keyOf = (hobby) => keys.find((k) => kinds[k].hobby === +hobby) || '',
    // 수능이 끝난 뒤에 노는 저녁과 재수하는 해는 세지 않는다.
    lastTurnIn = 116
  // 달이 끝날 때만 늘어나므로 앞에서 센 데부터 이어 센다. 저장에 넣지 않으려고 밖에 둔다.
  const tallies = new WeakMap()
  function tally(s) {
    const list = s.history || []
    let c = tallies.get(list)
    if (!c || c.at > list.length) tallies.set(list, (c = { at: 0, n: {}, from: {} }))
    for (; c.at < list.length; c.at++) {
      const h = list[c.at]
      if (h.turn > lastTurnIn) continue
      for (const slot of h.board || []) {
        if (!slot.startsWith('hobby:')) continue
        const k = slot.slice(6)
        // 저녁 한 칸은 한 달에 네 번이다.
        c.n[k] = (c.n[k] || 0) + 4
        c.from[k] ??= h.turn
      }
    }
    return c
  }
  const count = (s, hobby) => tally(s).n[hobby] || 0,
    stepOf = (n) => steps.filter((x) => n >= x).length,
    level = (s, key) => (kinds[key] ? stepOf(count(s, kinds[key].hobby)) : 0),
    side = (s, key) => (s.gifts || {})[key] || '',
    // 고른 쪽은 2단계가 있는 동안의 것이다.
    has = (s, key, which) => side(s, key) === which && level(s, key) > 1,
    // 그 취미를 저녁에 처음 한 학년
    began = (s, key) => grades[Math.min(9, Math.max(2, Math.floor((tally(s).from[kinds[key].hobby] ?? s.turn) / 12)))],
    words = (s, key) => ({ 언제: began(s, key), 번: String(count(s, kinds[key].hobby)) }),
    row = (s, key) => {
      const { hobby, name, did } = kinds[key],
        n = count(s, hobby),
        lv = stepOf(n),
        next = steps[lv] ?? null
      return { key, hobby, name, did, n, lv, next, need: next == null ? 0 : next - n, side: side(s, key) }
    },
    rows = (s) => keys.map((key) => row(s, key))

  // ── 셈 ──
  const tired = [0, 4, 8, 12],
    calmer = [0, 1, 2, 4],
    willing = [0, 2, 4, 6],
    liked = [0, 5, 10, 15]
  function push(s, key) {
    switch (key) {
      case '피로':
        return -tired[level(s, 'run')] - (has(s, 'run', 'a') ? 3 : 0) + (has(s, 'run', 'b') ? 2 : 0)
      case '스트레스':
        return -calmer[level(s, 'run')] - (has(s, 'mix', 'b') ? 3 : 0)
      case '열정':
        return willing[level(s, 'make')] + (has(s, 'run', 'b') ? 5 : 0)
      case '친구':
        return liked[level(s, 'mix')] + (has(s, 'make', 'b') ? 4 : 0)
      case '집중':
        return has(s, 'make', 'a') ? 4 : 0
    }
    return 0
  }
  // 그 단계가 되면 무엇이 얼마나 좋아지나. 계절 화면과 수첩이 적는다.
  const gain = (key, lv) =>
    lv &&
    {
      run: `피곤함이 ${tired[lv]} 덜 쌓여요`,
      read: `학교 시험에서 국어와 사회가 ${lv}점씩 더 나와요`,
      dig: `학교 시험에서 과학이 ${[0, 1, 3, 4][lv]}점 더 나와요`,
      make: `의욕이 ${willing[lv]} 올라가요`,
      mix: `친구 사이가 ${liked[lv]} 좋아져요`,
    }[key]
  function exam(s, k) {
    if (k === 0 || k === 3) return level(s, 'read') + (has(s, 'read', 'a') ? 1 : 0)
    if (k === 4) return [0, 1, 3, 4][level(s, 'dig')]
    return k === 1 && has(s, 'dig', 'a') ? 1 : 0
  }
  const show = (s) => (has(s, 'run', 'b') ? 6 : 0) + (has(s, 'make', 'b') ? 8 : 0),
    talk = (s) => (has(s, 'read', 'b') ? 0.1 : 0),
    calm = (s) => (has(s, 'mix', 'a') && shunned(s) ? 0.6 : 0),
    mend = (s) => (has(s, 'mix', 'b') ? 2 : 1)

  // ── 2단계가 된 날 ──
  // 고를 것이 남은 힘. 먼저 찬 것부터 하나씩이다.
  const waiting = (s) => keys.filter((key) => level(s, key) > 1 && !side(s, key)).sort((a, b) => count(s, kinds[b].hobby) - count(s, kinds[a].hobby))
  // 9월과 12월은 벌써 바쁘고 2월과 3월에는 한 해를 맺고 여는 일이 있다. 그 달에 찬 힘은 다음 달에 묻는다.
  const full = [2, 3, 9, 12]
  function tasks(s, turn = s.turn) {
    // 친구 일로 시끄러운 동안에는 애들이 모이는 얘기를 미룬다.
    const key = waiting(s).find((k) => k !== 'mix' || !['친구', '단짝'].includes(affairFaces[s.affair?.id]?.with))
    if (turn !== s.turn || full.includes(month(s)) || turn > lastTurnIn || finished(s) || atCamp(s) || !key) return []
    // 기숙사에 사는 아이는 집에 오는 주에 이 얘기를 한다.
    const week = [1, 2, 3].find((w) => w !== examWeek(s) && !dormWeek({ ...s, week: w }))
    return week == null ? [] : [{ kind: 'gift', week, key }]
  }
  function settle(s, item, which) {
    const key = item.key || waiting(s)[0],
      day = key && giftLines[key].day,
      p = day?.[which]
    if (!p || side(s, key)) return null
    ;(s.gifts ||= {})[key] = which
    ;(s.giftSeen ||= {})[key] = level(s, key)
    const moved = applyEffects(s, p.fx)
    // 탐구를 쓴 집은 대학 원서에 넣을 기록이 그날 는다.
    if (key === 'dig' && which === 'b') s.portfolio = (s.portfolio || 0) + 2
    const text = tell(s, p.then, words(s, key)),
      { place, who, face } = p.scene
    Object.assign(note(s, tell(s, day.title), text, place, true), { who, face })
    return { key, title: tell(s, day.title), say: tell(s, p.say), then: text, moved, scene: p.scene, gain: tell(s, p.gain), loss: tell(s, p.loss), nick: callOut(s) }
  }
  // 멈추는 날의 화면에 놓을 것
  function open(s, item) {
    const key = (item.key ||= waiting(s)[0])
    if (!key || side(s, key)) return null
    const { day } = giftLines[key],
      way = (which) => ({ which, name: day[which].name, say: tell(s, day[which].say), gain: tell(s, day[which].gain), loss: tell(s, day[which].loss) })
    return { ...row(s, key), title: tell(s, day.title), text: tell(s, day.text, words(s, key)), scene: day.scene, picks: [way('a'), way('b')] }
  }
  // 자동 부모는 아이 성격을 보고 고른다.
  function autoSide(s, key) {
    const t = s.temper,
      lean = { run: t.competitive ? 0.3 : -0.2, read: s.표현 > s.국어 ? 0.2 : -0.1, dig: t.detail ? 0.2 : -0.1, make: t.social ? 0.3 : -0.2, mix: t.social ? -0.3 : 0.3 }[key]
    return roll(s, 'gift/' + key, 0) < 0.5 + lean ? 'b' : 'a'
  }
  function auto(s, item) {
    const key = item.key || waiting(s)[0],
      r = key && settle(s, { ...item, key }, autoSide(s, key)),
      at = s.queue.indexOf(item)
    if (at >= 0) s.queue.splice(at, 1)
    return r
  }

  // ── 흐르는 줄 ──
  // 학교에서 벌어진 일은 학교에 가는 주에만 나온다.
  const atSchool = /학교|교실|반 |반장|선생님|시간에|체육|모의고사|5교시|수능 국어/,
    suits = (s, r) => (!r.st || r.st.includes(stage(s))) && !(r.home && dormWeek(s)) && !((isVacation(s) || schoolOut(s)) && atSchool.test(r.t)),
    // 아이가 친구 일로 힘들 때 친구가 많다는 말을 하지 않는다.
    quiet = (s, key) => key === 'mix' && shunned(s)
  const lineOf = (s, key, r, more) => ({
    act: 'grew',
    text: tell(s, r.t, words(s, key)),
    ...{ out: null, day: null, key: '', place: r.place || 'living', who: r.who || 'child', face: r.face || '', run: r.run || 'walk', emote: r.emote || '', light: r.light || '', moved: [] },
    ...more,
  })
  function choose(s, list, tag) {
    const told = ((s.giftSeen ||= {}).said ||= []),
      open = list.map((r, i) => ({ r, id: tag + i })).filter(({ r, id }) => !told.includes(id) && suits(s, r))
    if (!open.length) return null
    const got = open[Math.floor(roll(s, 'giftline/' + tag, 0) * open.length)]
    told.push(got.id)
    return got.r
  }
  // 단계가 오른 주의 줄. 2단계는 멈춰서 고르므로 여기서는 1단계와 3단계만 알린다.
  function line(s) {
    if (finished(s) || s.turn > lastTurnIn || s.hush > 0 || affairLow(s)) return null
    const seen = (s.giftSeen ||= {})
    for (const key of keys) {
      const lv = level(s, key)
      if (lv <= (seen[key] || 0) || quiet(s, key)) continue
      if (lv === 2 || (lv === 3 && !side(s, key))) continue
      const r = choose(s, giftLines[key].up[lv], key + lv)
      if (!r) continue
      seen[key] = lv
      const { name, did, n, hobby } = row(s, key),
        text = tell(s, r.t, words(s, key))
      note(s, `${s.name} ${name} ${lv}단계`, text, r.place || 'living')
      return lineOf(s, key, r, { gift: { key, hobby, name, did, n, lv } })
    }
    const nick = callOut(s)
    return nick ? lineOf(s, nick.keys[0], { t: nick.text, place: 'classroom', face: 'shy', run: 'cheer', light: 'day' }, { gift: { nick: nick.name } }) : null
  }
  // 힘이 붙은 아이가 살면서 그 힘을 쓰는 날. 다섯 달에 한 번을 넘지 않고, 고3 가을에는 꼭 한 번 온다.
  function echo(s) {
    if (finished(s) || s.turn > lastTurnIn || s.hush > 0 || affairLow(s) || examPhase(s) === 0) return null
    const seen = (s.giftSeen ||= {}),
      now = s.turn * 4 + s.week,
      fall = year(s) === 9 && s.turn >= 114,
      strong = keys.filter((key) => level(s, key) > 1 && side(s, key) && !quiet(s, key)).sort((a, b) => count(s, kinds[b].hobby) - count(s, kinds[a].hobby))
    if (!strong.length) return null
    // 힘이 막 붙은 집은 두 달쯤 지나서 처음 보인다.
    seen.at ??= now - 12
    if (fall ? seen.fall : now - seen.at < 20) return null
    if (!fall && roll(s, 'gift/echo/' + s.week) > 0.3) return null
    for (const key of strong) {
      const r = choose(s, giftLines[key][fall ? 'last' : 'shown'], key + (fall ? 'last' : 'shown'))
      if (!r) continue
      seen.at = now
      if (fall) seen.fall = 1
      const { did, n, name } = row(s, key)
      return lineOf(s, key, r, { moved: applyEffects(s, giftLines[key].fx), back: `${name}, ${did} ${n}번` })
    }
    return null
  }

  // ── 별명 ──
  // 먼저 고른 힘 둘로 짓는다. 따돌림을 겪는 집은 그 일이 끝난 뒤에 붙는다.
  function nickRow(s) {
    const two = Object.keys(s.gifts || {}).filter((k) => kinds[k]).slice(0, 2)
    if (two.length < 2) return null
    const [a, b] = ['run', 'read', 'dig', 'make', 'mix'].filter((k) => two.includes(k)),
      [name, why] = giftNicks[a + '+' + b],
      part = (k) => `${kinds[k].did} ${count(s, kinds[k].hobby)}번`
    return { keys: [a, b], name, why, nights: `${part(a)}, ${part(b)}`, text: tell(s, `반 애들이 {아이}을/를 ‘${name}’${particle(name, '이라고/라고')} 부른단다. ${why} 붙은 별명이다.`) }
  }
  const nick = (s) => ((s.giftSeen || {}).nick != null ? nickRow(s)?.name || '' : '')
  // 별명이 처음 붙는 날에만 돌려준다.
  function callOut(s) {
    if ((s.giftSeen ||= {}).nick != null || shunned(s)) return null
    const got = nickRow(s)
    if (!got) return null
    s.giftSeen.nick = s.turn
    note(s, '별명이 생겼다', got.text, 'classroom')
    return got
  }

  // ── 아이가 나서는 보기 ──
  const bookOf = (e) => (typeof giftPicks !== 'undefined' && e && giftPicks[e.id]) || null
  // 있던 보기 하나와 자리를 바꾼 새 목록. 넣을 것이 없으면 null 이다. 저절로 지나가는 일(by)에는 안 나선다.
  function pick(s, e, by = '') {
    const book = !by && bookOf(e)
    if (!book) return null
    const able = Object.keys(book)
      .filter((key) => level(s, key) >= (book[key].lv || 1) && (!book[key].if || book[key].if(s)))
      .sort((a, b) => count(s, kinds[b].hobby) - count(s, kinds[a].hobby))
    if (!able.length) return null
    const key = able[0],
      { over, ...p } = book[key]
    return e.pick.map((old, i) => (i === over ? { ...p, gift: tagOf(s, key) } : old))
  }
  const tagOf = (s, key) => {
    const { hobby, name, did, n, lv } = row(s, key)
    return { key, hobby, name, lv, text: `${name} ${lv}단계`, small: `${did} ${n}번` }
  }
  // 열두 번 안쪽으로 모자랐던 집에 한 판 세 번까지 알려 준다.
  function near(s, e) {
    const book = bookOf(e),
      seen = (s.giftSeen ||= {})
    if (!book || (seen.near || 0) >= 3 || finished(s)) return ''
    const miss = Object.keys(book)
      .map((key) => ({ key, need: steps[(book[key].lv || 1) - 1] - count(s, kinds[key].hobby) }))
      .filter(({ need }) => need > 0)
      .sort((a, b) => a.need - b.need)[0]
    if (!miss || miss.need > 12 || pick(s, e)) return ''
    seen.near = (seen.near || 0) + 1
    const what = { mix: '친구랑 노는 저녁', dig: '실험하는 저녁', run: '운동하는 저녁', read: '책 읽는 저녁', make: '그림 그리는 저녁' }[miss.key]
    return tell(s, `${what}이 ${miss.need}번만 더 있었으면 {아이}이/가 ${kinds[miss.key].name}으로 직접 나섰을 일이다.`)
  }

  function passMonth(s) {
    // 글을 쓰게 한 집은 달마다 말하기가 조금씩 는다.
    if (has(s, 'read', 'b') && !finished(s)) adjust(s, '표현', 0.3)
  }
  globalThis.gifts = { steps, kinds, keyOf, count, level, side, row, rows, gain, push, exam, stage: show, talk, calm, mend, tasks, open, settle, auto, line, echo, nick, nickRow, pick, near, month: passMonth }
}
