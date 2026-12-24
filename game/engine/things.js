'use strict'
// 물건과 동물이 집에 들어오고 남는 셈. 글은 story/thinglist.js, 그림은 screen/shelf.js 에 있다.
//   homeThings.fromStory(s, 이야기, 보기, 탈)  고른 일에서 물건이나 동물이 생기면 { id, name, got } 을 돌려준다
//   homeThings.line(s)                       이번 주에 흐를 물건, 동물 줄 하나. 없으면 null
//   homeThings.rows(s)                       집에 있는 물건 [{ id, name, turn, say, at, pin }], 새것이 앞이다
//   homeThings.set(s, 방, 자리 목록)           그 방에 보일 것 [{ id, slot }]. 한 자리에 하나씩만 놓는다
//   homeThings.petFor(s)                     이 집이 만날 동물. 없으면 ''
//   homeThings.petOf(s)                      같이 사는 동물 { kind, name, word, turn, age, look }
//   homeThings.petCalm, petCost, petWalk     아이의 스트레스와 한 달 돈, 산책이 부모에게 주는 것
// 저장: s.things = [{ id, turn, say, told, pin }], s.pet = { kind, name, turn, say, lines }
const homeThings = (() => {
  const most = { room: 5, living: 5 }
  const slotsIn = { room: ['wall', 'hook', 'sill', 'shelf', 'bed', 'desk', 'floor', 'lean'], living: ['case', 'coffee', 'dining', 'glass', 'pot'] }
  const ready = () => typeof thingList !== 'undefined'
  const byId = (id) => thingList.find((t) => t.id === id)
  const owns = (s, id) => (s.things || []).some((t) => t.id === id)
  const turnAt = (text) => {
    const [g, m] = text.split('-')
    return grades.indexOf(g) * 12 + ((+m + 9) % 12)
  }
  // 고등학교 원서의 결과. 발표를 연 뒤에만 안다.
  const highRow = (s, won) => {
    const sent = s.high?.sent || {}
    return Object.keys(sent).find((k) => sent[k]?.open != null && sent[k].in === won)
  }
  function keep(s, thing, from = '') {
    const say = typeof thing.got === 'string' ? thing.got : thing.got[from] || Object.values(thing.got)[0]
    const row = { id: thing.id, turn: s.turn, say: tell(s, say, schools(s)) }
    ;(s.things ||= []).push(row)
    return { id: thing.id, name: thing.name, got: row.say }
  }
  const schools = (s) => {
    const won = highRow(s, true),
      lost = highRow(s, false)
    return { 붙은학교: won ? highName(s, won) : '고등학교', 떨어진학교: lost ? highName(s, lost) : '고등학교' }
  }
  function fromStory(s, id, i, slipped) {
    if (!ready()) return null
    for (const [kind, pet] of Object.entries(petKinds))
      if (pet.from[id + ':' + i] && !petOf(s)) {
        s.pet = { kind, name: pet.name, turn: s.turn, say: tell(s, pet.from[id + ':' + i]) }
        return { pet: kind, name: pet.word + ' ' + pet.name, got: s.pet.say }
      }
    const keys = [`${id}:${i}`, `${id}:*`].flatMap((k) => (slipped ? [k + '!'] : [k, k + '!']))
    const thing = thingList.find((t) => t.from?.some((f) => keys.includes(f)) && !owns(s, t.id) && (!t.if || t.if(s)))
    if (!thing) return null
    return keep(s, thing, thing.from.find((f) => keys.includes(f)))
  }
  // 고르지 않아도 생기는 물건이 이번 주에 올 차례인가
  function due(s, t) {
    if (!t.come || owns(s, t.id) || (t.come.if && !t.come.if(s))) return false
    if (!t.come.from)
      return t.from.some((f) => {
        const [what, n] = f.split(':')
        if (what === 'trip') return (s.holidayHistory || []).some((h) => h.kind === +n && s.turn > h.turn + 1 && s.turn - h.turn < 5) // 8월 끝에 여름 사진을 찍고 나서 온다
        if (what === 'stage') return (s.flags.stages || []).some((r) => r.grade === n && s.turn - r.turn < 3)
        const key = what === 'high' && highRow(s, n === 'won')
        return !!key && s.turn - s.high.sent[key].open < 4
      })
    if (roll(s, 'thing/' + t.id, 0) >= t.come.odds) return false
    const from = turnAt(t.come.from),
      to = turnAt(t.come.to)
    if (s.turn < from || s.turn > to || (t.come.months && !t.come.months.includes(month(s)))) return false
    // 달을 집마다 다르게 하되, 창이 닫히기 전에는 온다.
    return t.come.months || s.turn >= from + Math.floor(roll(s, 'thing/when/' + t.id, 0) * (to - from) * 0.7)
  }
  // 아이가 집에 없는 주: 기숙사, 캠프, 기숙학원
  const gone = (s) => (dormTerm(s) && dormWeek(s)) || awayNow(s) || (s.repeatMode === 3 && year(s) === 10 && !s.sat)
  // 지금 집 형편에 말이 되는 줄인가
  function fitting(s, r) {
    if (r.if && !r.if(s)) return false
    if (gone(s) && !r.alone) return false
    if (r.dorm && !(dormTerm(s) && dormWeek(s))) return false
    if (!!r.apart !== on(s, 'separate') && (r.apart || /\{(짝|다른부모)\}/.test(r.t))) return false
    // 큰일이 한창인 집에서는 웃는 줄을 쉰다.
    return !(gloomy(s) && ['cheer', 'giggle', 'proud'].includes(r.face))
  }
  // 아이가 기숙사나 캠프에 가 있으면 그림에도 어른만 선다.
  const without = { me: 'meOnly', partner: 'partnerOnly', family: 'couple' },
    castNow = (s, r) => (gone(s) && without[r.who]) || r.who,
    say = (s, act, r, more) => ({ ...sceneLine(s, act, { ...r, t: tell(s, r.t, schools(s)), who: (on(s, 'separate') && alone[castNow(s, r)]) || castNow(s, r) }), ...more })
  // 새 물건이 먼저고, 그다음이 몇 해 지난 물건과 동물이다. 살림 얘기와 번갈아 나오게 사이를 띄운다.
  function line(s) {
    if (!ready() || s.omen || s.hush > 0 || examPhase(s) === 0 || finishedAll(s)) return null
    const now = weekNo(s),
      since = now - (s.thingAt ?? -99)
    if (since < 3) return null
    const come = thingList.find((t) => due(s, t) && fitting(s, t.come) && !(affairLow(s) && sunny(t.come)))
    if (come) {
      s.thingAt = now
      const got = keep(s, come)
      return say(s, 'family', come.come, { thing: got })
    }
    if (since < (early(s) ? 5 : 7)) return null
    const old = (s.things || []).find((row) => {
      const later = byId(row.id)?.later
      return later && !row.told && s.turn - row.turn >= later.after && fitting(s, later)
    })
    if (old && (!petOf(s) || roll(s, 'thing/turn/' + s.week) < 0.55)) {
      s.thingAt = now
      old.told = s.turn
      return say(s, 'family', byId(old.id).later, { kept: true })
    }
    const row = petLine(s)
    if (row) s.thingAt = now
    return row
  }
  const finishedAll = (s) => s.sat && s.turn >= 118
  function petLine(s) {
    const pet = petOf(s)
    if (!pet || weekNo(s) - (s.pet?.at ?? -99) < (early(s) ? 14 : 17)) return null
    const with_ = s.turn - pet.turn,
      told = s.pet.lines || [],
      inside = ([a, b], n) => n >= a && n <= b
    let best = null
    petLines.forEach((r, i) => {
      if (r.kind !== pet.kind || told.includes(i) || (r.age && !inside(r.age, pet.age)) || (r.with && !inside(r.with, with_))) return
      if ((r.st && !r.st.includes(stage(s))) || (r.months && !r.months.includes(month(s))) || !fitting(s, r)) return
      // 형편이나 나이가 맞아야만 나오는 줄이 먼저다. 그때를 놓치면 못 본다.
      const score = roll(s, `pet/${s.week}/${i}`) + (r.dorm || r.apart ? 1 : 0) + (r.age || r.with ? 0.5 : 0) + (r.months ? 0.4 : 0)
      if (!best || score > best.score) best = { r, i, score }
    })
    if (!best) return null
    s.pet.lines = [...told, best.i]
    s.pet.at = weekNo(s)
    return say(s, 'family', best.r, { pet: pet.kind })
  }

  const rows = (s) =>
    (ready() ? s.things || [] : [])
      .filter((row) => byId(row.id))
      .map((row) => ({ ...row, name: byId(row.id).name, at: byId(row.id).at }))
      .sort((a, b) => b.turn - a.turn)
  const roomOf = (row) => (slotsIn.room.includes(row.at[0]) ? 'room' : 'living')
  // 꺼내 놓은 것이 먼저고 그다음이 새것이다. 앞자리가 찼으면 다음 자리, 다 찼으면 서랍에 있다.
  function set(s, room, open = slotsIn[room]) {
    const taken = {}
    let left = most[room]
    const list = rows(s)
        .filter((row) => row.pin !== false)
        .sort((a, b) => (b.pin || 0) - (a.pin || 0)),
      put = (row, slot) => {
        taken[slot] = row.id
        left--
      }
    // 제 방에 있을 물건부터 놓고, 자리가 남으면 다른 방 물건도 놓는다.
    for (const row of [...list.filter((r) => roomOf(r) === room), ...list.filter((r) => roomOf(r) !== room && !r.pin)]) {
      if (left <= 0) break
      if (roomOf(row) !== room && placed(s, roomOf(row)).includes(row.id)) continue
      const slot = row.at.find((a) => open.includes(a) && !taken[a])
      if (slot) put(row, slot)
    }
    return Object.entries(taken).map(([slot, id]) => ({ id, slot }))
  }
  // 제 방에서 자리를 얻은 것
  const placed = (s, room) => {
    const taken = {}
    let left = most[room]
    for (const row of rows(s).sort((a, b) => (b.pin || 0) - (a.pin || 0)).filter((r) => roomOf(r) === room)) {
      const slot = left > 0 && row.at.find((a) => slotsIn[room].includes(a) && !taken[a])
      if (slot) {
        taken[slot] = row.id
        left--
      }
    }
    return Object.values(taken)
  }
  // 서랍에 있던 것을 꺼내 놓는다. 그 자리에 있던 것은 서랍으로 간다.
  function pin(s, id) {
    const row = (s.things || []).find((t) => t.id === id)
    if (!row) return false
    row.pin = 1 + Math.max(0, ...s.things.map((t) => +t.pin || 0))
    return true
  }

  // ── 같이 사는 동물 ──
  function petFor(s) {
    const x = roll(s, 'pet', 0)
    return x < 0.3 ? 'cat' : x < 0.56 ? 'dog' : x < 0.74 ? 'turtle' : x < 0.9 ? 'hamster' : ''
  }
  function petOf(s) {
    if (!ready()) return null
    // 4.0 에서 이어 온 집에는 s.pet 이 없고 고양이 표시만 있다.
    if (!s.pet && on(s, 'cat')) s.pet = { kind: 'cat', name: petKinds.cat.name, turn: s.seen?.['a-cat'] ?? s.turn, say: tell(s, Object.values(petKinds.cat.from)[0]) }
    if (!s.pet || !petKinds[s.pet.kind]) return null
    const kind = petKinds[s.pet.kind],
      age = kind.born + s.turn - s.pet.turn
    return { ...s.pet, word: kind.word, age, look: age >= kind.old ? 'old' : age < kind.grown ? 'young' : 'grown' }
  }
  const kindOf = (s) => (s.pet || on(s, 'cat') ? petKinds?.[petOf(s)?.kind] : null)
  const petCalm = (s) => kindOf(s)?.calm || 0
  const petCost = (s) => kindOf(s)?.cost || 0
  const petWalk = (s) => kindOf(s)?.walk || 0
  return { fromStory, line, rows, set, pin, petFor, petOf, petCalm, petCost, petWalk, slotsIn, byId, roomOf }
})()
