'use strict'
// 아이가 보내는 문자. 날짜를 멈추지 않는다. 언제 무엇이 오고, 답하면 무엇이 움직이고, 답을 안 하면 어떻게 되는지가 여기 있다.
//   buzz.week(s)       한 주에 한 번 course.js 의 weekTick 이 부른다. 새 문자나 재촉이 왔으면 그 칸을 돌려준다
//   buzz.picks(s, r)   지금 보낼 수 있는 답. 없으면 빈 줄
//   buzz.reply(s, r, i) 답장. 움직인 수치는 r.moved 에 남는다
//   buzz.line(s)       답을 거듭 안 했을 때 아이가 저녁에 하는 말(흐르는 줄)
//   buzz.back(s, id)   전에 한 답이 몇 번째였나. 안 했으면 null. 이어지는 문자의 if 에서 쓴다
// 받은 문자는 s.buzz 에 이름을 넣은 글째로 남는다. 나중에 단짝이 바뀌거나 글을 고쳐도 지난 대화는 그대로다.
//   { id, turn, week, at 보낸 때, from 보낸 사람, said [[누가, 글]], back 고른 답, sent 처음에 온 말의 수, late 재촉했나, shut 끝났나, seen 열어 봤나, moved, note }
//   누가: 0 아이, 1 나, 2 사진(장소|설명), 3 읽음 표시
//
// buzzTalks 의 한 갈래(story/buzzlines.js)
//   id, st [0 초등, 1 중학교, 2 고등학교, 3 재수], if, months
//   when   -1 시험 앞, 0 시험 치는 주, 1 끝난 뒤 한 주        day  'school' 학교 가는 때, 'break' 방학
//   phone  'any' 폴더폰으로도 보낸다, 'none' 폰이 없는 아이만, 'all' 누구나. 안 적으면 스마트폰이 있어야 한다
//   from   폰이 없을 때 누구 폰으로 보냈나                    at   보낸 때
//   low    무거운 일이 있을 때도 온다        warm  나랑 사이가 괜찮을 때만        far  나랑 멀어졌을 때만
//   dorm   기숙사에서 보낸다                 done  수능을 본 뒤에만              work  고3에 회사에 다니는 아이만
//   soon   때가 되면 다른 문자보다 먼저 온다
//   lines  글이면 아이가 한 말, ['나', 글] 은 내가 한 말, ['사진', 장소, 설명, 나온 사람/표정]
//   back   [{ say, then, fx, mark, not: { then, fx } }] not 은 그 방식(mark)을 싫어하는 아이의 대답이다
//   late   답이 없을 때 아이가 하는 말. false 면 재촉하지 않는다
const buzz = (() => {
  const listOf = (v) => (v == null ? [] : Array.isArray(v) ? v : [v])
  const talkOf = (id) => buzzTalks.find((t) => t.id === id)
  const wordsOf = (() => {
    const kept = new Map()
    return (t) => kept.get(t) ?? kept.set(t, [t.lines, t.from, t.back].map((v) => JSON.stringify(v, (_, x) => (typeof x === 'function' ? String(x) : x))).join(' ')).get(t)
  })()
  // 폰: 0 없다, 1 폴더폰, 2 스마트폰. 중학교 2학년부터는 어느 집이나 스마트폰이 있는 것으로 친다.
  const phoneOf = (s) => (on(s, 'phone') || s.turn >= 60 ? 2 : on(s, 'folder') ? 1 : 0)
  // 문자가 올 수 있는 때인가. 폰을 맡아 두었거나, 기숙 학원과 캠프와 연수에 가 있으면 안 온다.
  const canText = (s) =>
    !(on(s, 'nightTook') || atCamp(s) || (s.holiday?.kind === 3 && s.holiday.turn === s.turn) || (year(s) === 10 && s.repeatMode === 3 && !s.sat))
  // 학년이 오를수록 자주 온다. 한 판에 서른 번쯤이다.
  const gapOf = (s) => (year(s) >= 9 ? [6, 5] : stage(s) > 1 ? [8, 6] : stage(s) ? [10, 7] : [8, 6])
  // 이만큼 답이 없으면 아이가 재촉하고, 그러고도 네 주가 지나면 그 얘기는 끝난다.
  const lateAfter = (s) => (early(s) ? 6 : 4)
  const byRobot = () => typeof autoOn === 'function' && autoOn()

  function fits(s, t) {
    const phone = phoneOf(s),
      when = examPhase(s),
      off = isVacation(s) || schoolOut(s),
      words = wordsOf(t),
      field = highKind(s) === 'work' && on(s, 'hired') && s.turn >= 114
    if (!t.st.includes(stage(s)) || (t.months && !t.months.includes(month(s)))) return false
    if (t.phone === 'none' ? phone : !t.phone ? phone < 2 : t.phone === 'any' && !phone) return false
    if (t.when != null ? ![t.when].flat().includes(when) : when === 0) return false
    if ((t.day === 'school' && (off || field)) || (t.day === 'break' && !isVacation(s))) return false
    if (!!t.done !== finished(s) || !!t.work !== field || (dormTerm(s) && !t.dorm)) return false
    if (on(s, 'separate') && /\{(짝|다른부모)\}/.test(words)) return false
    if (palSoreNow(s) && words.includes('{친구')) return false
    if (on(s, 'hired') && collegeTalk.test(words)) return false
    // 새벽까지 폰을 하는 큰일을 겪는 동안에는 밤에 온 문자가 이상하게 읽힌다.
    if ((s.affair || s.omen)?.id === 'night' && /밤|새벽/.test(t.at)) return false
    if ((t.warm && s.신뢰 < 42) || (t.far && s.신뢰 >= 48)) return false
    if (!t.low && affairHeavy(s)) return false
    return !t.if || !!t.if(s)
  }
  // 앞의 아이 때 본 문자는 되도록 뒤로 미룬다. 그 표는 화면이 이야기와 같은 자리에 적는다(flow.js 의 meetStory).
  const metBefore = (s, id) => !!s.flags.met?.includes?.('buzz:' + id)
  function pick(s) {
    const mutes = affairMutes(s)
    let best = null
    for (const t of buzzTalks) {
      if (s.buzz.some((r) => r.id === t.id) || !fits(s, t) || mutes.some((m) => m.test(wordsOf(t)))) continue
      const score = roll(s, 'buzz/' + s.week + t.id) + (t.soon ? 3 : 0) + (t.far || t.when != null ? 0.6 : 0) + (t.months || t.if ? 0.3 : 0) - (metBefore(s, t.id) ? 1.5 : 0)
      if (!best || score > best.score) best = { t, score }
    }
    return best?.t
  }
  const written = (s, lines) =>
    listOf(typeof lines === 'function' ? lines(s) : lines).map((l) =>
      typeof l === 'string' ? [0, tell(s, l)] : l[0] === '사진' ? [2, l[1] + '|' + tell(s, l[2]) + (l[3] ? '|' + l[3] : '')] : [1, tell(s, l[1])],
    )
  // 내리 두 번 답을 못 받은 아이는 재촉도 잘 안 한다.
  const tired = (s) => s.buzz.length > 2 && s.buzz.slice(-3, -1).every((r) => r.back == null) && roll(s, 'buzz/tired' + s.week) < 0.65
  function week(s) {
    const now = weekNo(s),
      rows = (s.buzz ||= []),
      last = rows.at(-1)
    if (last && last.back == null && !last.shut) {
      if (last.late ? now - last.late >= 4 : now - last.week >= lateAfter(s)) {
        const t = talkOf(last.id)
        if (last.late || !t || t.late === false || byRobot() || !canText(s) || s.hush > 0 || tired(s)) last.shut = true
        else {
          last.late = now
          last.said.push(...written(s, t.late ?? nagWords(s, last.seen)))
          last.seen = false
          return last
        }
      }
      return null
    }
    s.buzzAt ??= now + 2 + Math.floor(roll(s, 'buzz/first') * 5)
    if (now < s.buzzAt || s.hush > 0 || !canText(s)) return null
    const t = pick(s)
    if (!t) return null
    const [least, more] = gapOf(s)
    s.buzzAt = now + least + Math.floor(roll(s, 'buzz/gap' + s.week) * more)
    const row = {
      id: t.id,
      turn: s.turn,
      week: now,
      at: t.at,
      from: !phoneOf(s) && t.from ? tell(s, t.from) : s.name,
      said: written(s, t.lines),
      back: null,
    }
    row.sent = row.said.length
    rows.push(row)
    return row
  }
  // 늦게라도 하는 답. 무슨 얘기였든 통한다.
  const nagWords = (s, seen) => buzzWords.nags[seen ? 'read' : 'unread'][Math.min(2, stage(s))]
  const optionsOf = (s, r) => (r.back != null || r.shut ? [] : r.late ? buzzWords.sorry[Math.min(2, stage(s))] : talkOf(r.id)?.back || [])
  const picks = (s, r) => optionsOf(s, r).map((p) => tell(s, p.say))
  function reply(s, r, i) {
    const p = optionsOf(s, r)[i]
    if (!p) return null
    const like = p.not ? likes(s, p.mark) : 0,
      won = like < 0 ? p.not : p
    let then = won.then,
      fx = won.fx || ''
    r.back = i
    r.seen = true
    r.said.push([1, tell(s, p.say)])
    // 사이가 많이 멀어진 아이는 읽기만 하고 답을 안 할 때가 많다. 그래도 답을 한 만큼은 남는다.
    const cold = s.신뢰 < 34 && /신뢰\+/.test(fx) && roll(s, 'buzz/cold' + r.id) < 0.6
    if (cold) {
      then = null
      fx = fx.replace(/신뢰\+[\d.]+/, '신뢰+1')
      r.said.push([3, '읽음'])
    }
    r.said.push(...written(s, then))
    r.moved = applyEffects(s, fx)
    for (const [k, n] of readEffects(fx))
      if (k === '신뢰') (s.root ||= {}).신뢰 = limit((s.root.신뢰 || 0) + n * 0.25, -22, 14)
    slideCare(s, r.moved)
    // 아이가 어떤 답을 좋아하는지 보인 문자는 단서가 된다. 다음에 고를 때 떠오른다(nature.js 의 hintOf).
    if (like && !cold) {
      const say = tell(s, buzzWords.clues[p.mark][like > 0 ? 1 : 0]),
        clue = ((s.clues ||= {})[p.mark] ||= { n: 0, turn: s.turn, say })
      Object.assign(clue, { n: clue.n + 1, turn: s.turn, say })
      r.note = say
    }
    if (cold) r.note = tell(s, '{아이}이/가 읽고 답을 안 했다. 그래도 내가 보낸 말은 봤다.')
    return r
  }
  // 거듭 답을 안 하면 얼굴을 보고 말한다. 한 판에 세 번까지다.
  function line(s) {
    const rows = s.buzz || [],
      told = (s.buzzTold ||= []),
      late = rows.slice(-2)
    if (late.length < 2 || late.some((r) => !r.shut || r.back != null || told.includes(r.id)) || told.filter((id) => id[0] === '#').length >= 3 || byRobot() || dormTerm(s) || awayNow(s) || s.hush > 0) return null
    const row = pickOne(s, 'buzz/line', buzzWords.lines.filter((r, i) => r.st.includes(stage(s)) && !told.includes('#' + i)))
    if (!row) return null
    // 문자 이름은 이미 말한 문자, #번호는 이미 한 말
    told.push(...late.map((r) => r.id), '#' + buzzWords.lines.indexOf(row))
    return { place: 'dinner', who: 'me', face: 'sulky', run: 'rest', emote: '...', ...row, act: 'buzz', text: tell(s, row.t), moved: [] }
  }
  const back = (s, id) => (s.buzz || []).find((r) => r.id === id)?.back ?? null
  // 아이가 어릴 때 제 폰으로 처음 보낸 문자. 몇 해 뒤에 다시 꺼낸다.
  const first = (s) => (s.buzz || []).find((r) => year(r) < 6 && r.from === s.name && r.said[0][0] === 0)
  // 아직 안 열어 봤거나, 열어 보고 답을 안 한 것
  const waits = (s) => (s.buzz || []).filter((r) => r.back == null && !r.shut)
  const fresh = (s) => (s.buzz || []).filter((r) => !r.seen).length
  return { week, picks, reply, line, back, first, waits, fresh, talkOf, fits, phoneOf }
})()
