'use strict'
// 잠깐 하고 끄고 며칠 뒤에 다시 켜는 사람을 위한 것들. 앞으로 올 일과 걸려 있는 일을 한곳에서 묻고, 다시 켠 사람을 맞는다.
//   visit.nextUp(s, 몇 개)  그 집에 정말 오는 일 [{ name, months, when, line }]. 가까운 것부터. when 은 '다음 달', '세 달 뒤' 같은 말, line 은 한 문장
//   visit.hanging(s)        지금 걸려 있는 일 하나 { name, line, who, weeks } 또는 null
//   visit.rest(again, then) 여기까지 하고 첫 화면으로 간다. 저장은 저절로 된다. 휴대폰에서는 아이가 문 앞에서 반만 한 말을 먼저 보여 준다
//                           again 은 ‘다음 날 하는 말 바로 듣기’로 다 듣고 하던 데로 돌아갈 때, then 은 첫 화면으로 나온 다음에 부른다
//   visit.coming(s, 예고)   계절 화면 맨 아래의 이어질 장면 한 컷(HTML). 무엇을 보여 줄지는 tease.js 가 고른다
//   visit.now(s)            그 집의 지금을 보여 줄 장면 { place, who, face, light }. 첫 화면의 그림이 쓴다
//   visit.line(s)           첫 화면의 이어하기 단추에 붙는 한 줄
//   visit.back(s, go)       이어하기를 눌렀을 때. 보여 줄 쪽지나 지난 이야기가 있으면 보여 주고 나서 go 를 부른다
//   visit.notes()           지금까지 받은 쪽지. 먼저 받은 것부터
//   visit.noteHtml(쪽지)    쪽지 한 장. visit.noteAll 은 모두 몇 장인지
// 맞이하는 화면은 휴대폰에만 있다. 수치는 하나도 바꾸지 않는다.
const visit = (() => {
  const phone = () => innerWidth <= 810

  // ── 앞으로 올 일 ──────────────────────────────────────
  const counts = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한'],
    whenOf = (n) => (n < 1 ? '이번 달' : n < 2 ? '다음 달' : counts[n] ? counts[n] + ' 달 뒤' : n % 12 ? n + '달 뒤' : n / 12 + '년 뒤')
  // 일의 종류마다 [같은 달에 여럿일 때 먼저 말할 차례, 한 문장, 다른 이름]. 문장 앞에는 ‘다음 달에’가 붙는다.
  const kinds = {
    exam: [10, '{아이}이/가 수능을 봐요'],
    apply: [10, '수시 원서를 써요'],
    decisions: [9, '수시 합격자 발표가 나요'],
    regular: [9, '정시 원서를 써요'],
    highday: [9],
    end: [9, '마지막 가족회의를 해요'],
    school: [8, '고등학교 지망을 적어서 내요'],
    placement: [8, '{아이}이/가 다닐 고등학교가 정해져요'],
    interview: [7, '{아이}이/가 대학 면접을 봐요', '대학 면접'],
    essay: [7, '{아이}이/가 논술 시험을 봐요', '논술 시험'],
    audition: [7, '{아이}이/가 실기 시험을 봐요', '실기 시험'],
    test: [6],
    mock: [6, '{아이}이/가 모의고사를 봐요'],
    course: [5, '{아이}이/가 고등학교에서 들을 과목을 골라요'],
    recommend: [5, '학교장 추천을 쓸 대학을 정해요'],
    stageday: [5, '{아이}이/가 가을 무대에 올라요'],
    holiday: [4, '여름방학 계획을 세워요'],
    term: [4, '학기말 성적표가 나와요'],
    rubric: [4, '{아이}이/가 수행평가 발표를 해요'],
    experiment: [4, '{아이}이/가 과학 실험 수행평가를 해요'],
    rush: [3, '인기 강의를 신청해요'],
    route: [3, '학원 끝난 {아이}을/를 밤에 데리러 가요'],
    pray: [3, '수능을 앞두고 기도를 해요'],
    photo: [3, '올해의 사진을 한 장 골라요'],
    stageform: [2, '가을 무대 신청서를 써요'],
    summer: [1, '여름방학 사진을 앨범에 끼워요'],
    grad: [4, '{아이}이/가 졸업 앨범 사진을 찍어요'],
    uniform: [6, '{아이} 중학교 교복을 맞춰요'],
  }
  // 기다리는 날이 아니거나(학년 끝, 단톡방) 시험 이름으로 이미 말한 것(시험 전날 밤, 점수 나온 날)
  const quiet = ['story', 'season', 'receipt', 'yearend', 'notice', 'talk', 'eve', 'marks', 'asks', 'gift']
  // 할 일 목록에는 없지만 어느 집에나, 또는 원서를 낸 집에 꼭 오는 날. 달력(calendar.js)의 이름으로 찾는다.
  // 달력에는 화면에 아무 일도 없는 날(봄방학, 고1의 모의고사)도 있어서 여기 적힌 것만 말한다.
  const days = [
    [/^중학교 배정$/, 8, '{아이}이/가 다닐 중학교가 정해져요'],
    [/^초등학교 졸업식$/, 7, '{아이}이/가 초등학교를 졸업해요'],
    [/^졸업식$/, 8, '{아이}이/가 고등학교를 졸업해요'],
    [/^현장 실습 첫 주$/, 8, '{아이}이/가 회사로 현장 실습을 나가요'],
    [/ 원서$/, 8, (n) => n + '를 써요', /^(수시|정시|두 번째)/],
    [/^(외고|자사고) 면접$/, 8, (n) => `{아이}이/가 ${n}을 봐요`],
    [/^실기 시험$/, 8, '{아이}이/가 예고 실기 시험을 봐요'],
  ]
  // 원서를 내고 발표를 기다리거나 다른 고등학교를 노리는 집은 일반고 지망을 안 적을 수도 있다.
  const elsewhere = (s) => year(s) < 7 && !highTaken(s) && !!(s.high?.aim || Object.values(s.high?.sent || {}).some((row) => row && !row.gone && row.open == null))
  function sure(s, kind, turn) {
    // 정시 원서는 수시에 다 떨어진 집만 쓴다. 발표가 나기 전에는 쓰게 될지 모른다.
    if (kind === 'regular') return turn === s.turn || (turn === s.turn + 1 && !s.queue?.some((q) => q.kind === 'decisions'))
    if (kind === 'school') return turn === s.turn || !elsewhere(s)
    return true
  }
  function daysOf(s, turn) {
    const now = turn === s.turn,
      list = [],
      add = (kind, name, line, rank = kinds[kind]?.[0] ?? 4) => {
        name = kinds[kind]?.[2] || name
        if (name && !list.some((v) => v.name === name)) list.push({ name, rank, line: line || kinds[kind]?.[1] || `${name}${particle(name, '이/가')} 있어요` })
      }
    const test = examName({ turn })
    // 첫째 주에 보는 기말고사는 계절 화면에 서 있을 때 아직 안 본 시험이다.
    const left = examWeek(s) > s.week || (examWeek(s) === s.week && current(s)?.kind === 'season')
    if (test && (!now || (left && !s.sat))) add('test', test, `{아이}이/가 ${test}를 봐요`)
    // 이번 달 일은 줄에 서 있는 것만 남았다. 지금 하고 있는 일은 앞으로 올 일이 아니다.
    const at = now && current(s),
      tasks = now ? (s.queue || []).filter((q) => q !== at && !quiet.includes(q.kind)) : scheduledTasks(s, turn).filter((q) => !quiet.includes(q.kind))
    for (const t of tasks) {
      if (t.kind === 'highday') add(t.kind, highName(s, t.key) + ' 발표', `${highName(s, t.key)} 합격자 발표가 나요`)
      else if (sure(s, t.kind, turn)) add(t.kind, agendaNames[t.kind])
    }
    if (turn === lastTurn(s) && at?.kind !== 'end') add('end', agendaNames.end)
    for (const [t, name, week] of milestonesOf(s)) {
      if (t !== turn || (now && week <= s.week)) continue
      const row = days.find(([find, , , but]) => find.test(name) && !but?.test(name))
      // 영재학교와 과학고는 원서 쓰는 달이 되기 전에 마음을 바꾸는 집이 있다.
      if (/^(영재학교|과학고) 원서/.test(name) && turn > s.turn + 1) continue
      if (row) add('', name, typeof row[2] === 'function' ? row[2](name) : row[2], row[1])
    }
    // 한 달에 여럿이면 큰 것 둘만. 사진 고르기는 2월마다 있어서 다른 일이 있으면 말하지 않는다.
    return list.filter((v) => list.length < 2 || v.name !== agendaNames.photo).sort((a, b) => b.rank - a.rank).slice(0, 2)
  }
  function nextUp(s, count = 2) {
    const list = []
    if (!s || s.end) return list
    for (let turn = s.turn; turn <= lastTurn(s) && list.length < count; turn++)
      for (const { name, line } of daysOf(s, turn)) {
        const months = turn - s.turn,
          when = whenOf(months)
        list.push({ name, months, when, line: tell(s, `${when}에 ${line}`) })
      }
    return list.slice(0, count)
  }

  // ── 걸려 있는 일 ──────────────────────────────────────
  // 큰일마다 ‘무엇이 어떻게 된 지’까지. 뒤에 몇 주째인지가 붙는다. 속사정은 아직 모를 수 있으니 처음에 알게 된 것만 적는다.
  const since = {
    left: '애들이 단톡방에서 {아이}을/를 놀리는 걸 안 지',
    night: '{아이}이/가 새벽까지 폰을 하는 걸 안 지',
    accused: '{아이}이/가 친구를 놀린 일로 학교 조사를 받은 지',
    debt: '{짝}이/가 숨긴 빚을 알게 된 지',
    sick: '건강검진에서 재검사를 받으라는 말을 들은 지',
    skip: '{아이}이/가 아침마다 학교에 안 가겠다고 한 지',
    ai: '{아이}이/가 보고서를 AI로 썼다고 의심받은 지',
    lend: '{아이}이/가 친구한테 빌려준 돈을 못 받은 걸 안 지',
    cut: '{아이}이/가 단짝이랑 절교한 지',
    party: '친구들이 {아이}만 빼고 놀러 간 걸 안 지',
    three: '늘 셋이 다니던 {아이}이/가 친구들이랑 다툰 지',
    leak: '{아이}이/가 누구를 좋아하는지 반에 다 퍼진 지',
    talk: '{아이}이/가 뒷말 때문에 친구랑 크게 싸운 지',
    copy: '{아이}이/가 친구랑 필통이 똑같다고 다툰 지',
    punch: '{아이}이/가 친구를 때렸다는 말을 들은 지',
    team: '친구들 게임 팀에서 {아이}만 빠진 지',
    boss: '{아이}이/가 다른 애 PC방비를 대신 내 주는 걸 안 지',
    account: '{아이}이/가 빌려준 게임 계정에 못 들어간 지',
    bet: '{아이}이/가 친구한테 빚진 걸 알게 된 지',
    bike: '브레이크 없는 자전거 때문에 경찰이 집에 전화한 지',
    lost: '{아이}이/가 친구 이어폰을 가져갔다고 의심받은 지',
    meme: '{아이}의 웃긴 사진이 반 단톡방에 도는 걸 안 지',
    scam: '{아이}이/가 모르는 사람한테 돈만 보내고 물건을 못 받은 지',
    newkid: '{아이}이/가 새 반에서 혼자 다니는 걸 안 지',
    vote: '{아이}이/가 회장 선거에서 떨어진 지',
    breakup: '{아이}이/가 사귀던 애랑 헤어진 지',
    notes: '{아이}이/가 필기를 나눠 주다가 스터디 친구들이랑 틀어진 지',
    insult: '{아이}이/가 욕 문자 때문에 학폭 신고를 당한 지',
    moms: '학부모 모임 단톡방에서 엄마 셋이 나가 버린 지',
    hakwon: '{아이}이/가 다니던 학원이 갑자기 문을 닫은 지',
    voice: '{아이}이랑/랑 똑같은 목소리로 돈을 보내라는 전화를 받은 지',
    granny: '할머니가 집에 오는 길을 잊으신 지',
    floor: '아랫집에서 시끄럽다고 인터폰이 온 지',
    group: '{아이}이/가 모둠 과제를 혼자 다 한 걸 안 지',
    cast: '{아이}이/가 오른팔을 다친 지',
    scold: '{아이}이/가 선생님이 자기만 혼낸다고 말한 지',
    parttime: '{아이}이/가 말 안 하고 알바한 걸 알게 된 지',
    susi: '{아이}이/가 원서 얘기만 나오면 일어난 지',
    rival: '{아이}이/가 {친구}이랑/랑 학교 추천 한 자리를 두고 겨루게 된 지',
    fee: '{짝} 회사가 그만둘 사람을 받기 시작한 지',
  }
  // 다 지난 일로 말할 때. ‘절교한 지’가 ‘절교한 일이 있었어요’가 된다. 고3 한 해만 하는 판(lastyear.js)에서 쓴다.
  const past = (s, id) => (since[id] ? tell(s, since[id].replace(/( 걸 (안|알게 된))? 지$/, ' 일이 있었어요.')) : '')
  // 챙기지 않으면 매주 내려가는 세 가지(slides.js)와 몇 달 가는 힘든 때(spells.js)
  const sinking = {
    couple: '우리 부부 사이가 매주 조금씩 멀어지고 있어요',
    bond: '{아이}이랑/랑 나 사이가 매주 조금씩 멀어지고 있어요',
    will: '{아이} 의욕이 매주 조금씩 떨어지고 있어요',
  }
  const rough = {
    friend: '{아이}이/가 요즘 학교에서 같이 놀 친구가 없어요',
    money: '{짝} 회사가 수당을 안 줘서 월급이 줄었어요',
    teen: '{아이}이/가 방문을 닫고 잘 안 나와요',
    tired: '{짝}도 나도 많이 지쳐 있어요',
    first: '{아이}이/가 고등학교 첫 시험을 망쳐서 풀이 죽어 있어요',
    slump: '{아이}이/가 성적이 안 올라서 힘들어해요',
    body: '{아이}이/가 아침마다 배가 아프다고 해요',
    left: '친구들은 대학에 가고 {아이}만 남아서 힘들어해요',
  }
  const weeksWord = (n) => (n < 2 ? '일주일째' : n + '주째')
  function hanging(s) {
    // 덜 읽은 줄이 남은 집은 벌써 한 주를 셈한 뒤다. 화면에 보이던 주에 맞춘다.
    const a = affairNote(s, !!s.unsaid)
    if (a) return { name: a.name, who: a.who, weeks: a.weeks, line: tell(s, (since[a.id] || `‘${a.name}’ 일이 생긴 지`) + `\u00a0${weeksWord(a.weeks)}예요`).replace(/( 된)? 지\u00a0/, (m) => m.replace(/ /g, '\u00a0')) }
    const t = troublesOf(s).find((x) => (x.kind === 'slide' && !slideHeld(s, x.id)) || x.kind === 'spell')
    if (!t) return null
    return { name: t.name, who: t.who, weeks: 0, line: tell(s, (t.kind === 'slide' ? sinking : rough)[t.id] || `‘${t.name}’${particle(t.name, '이/가')} 아직 안 끝났어요`) }
  }

  // ── 하던 일 ───────────────────────────────────────────
  // 꺼진 자리에서 무엇을 하고 있었나. big 은 걸린 일보다 먼저 말할 만큼 큰일이다.
  const doings = {
    exam: '{아이}이/가 수능을 보는 날이에요',
    apply: '수시 원서를 쓰던 중이에요',
    regular: '정시 원서를 쓰던 중이에요',
    decisions: '수시 합격자 발표를 보던 중이에요',
    wait: '추가 합격 전화를 기다리던 중이에요',
    additional: '추가 합격 전화를 기다리던 중이에요',
    end: '마지막 가족회의를 하던 중이에요',
    retake: '재수를 어떻게 할지 정하던 중이에요',
    school: '고등학교 지망을 적던 중이에요',
    placement: '{아이}이/가 다닐 고등학교가 나온 날이에요',
    highday: '고등학교 합격자 발표가 난 날이에요',
    interview: '{아이}이/가 대학 면접을 보는 날이에요',
    essay: '{아이}이/가 논술 시험을 보는 날이에요',
    audition: '{아이}이/가 실기 시험을 보는 날이에요',
    mock: '모의고사 성적표를 보던 중이에요',
    course: '고등학교에서 들을 과목을 고르던 중이에요',
    recommend: '학교장 추천을 쓸 대학을 고르던 중이에요',
    term: '학기말 성적표를 보던 중이에요',
    marks: '시험 점수가 나온 날이에요',
    eve: '시험 전날 밤이에요',
    holiday: '여름방학 계획을 세우던 중이에요',
    summer: '여름방학 사진을 앨범에 끼우던 중이에요',
    stageform: '가을 무대 신청서를 쓰던 중이에요',
    stageday: '{아이}의 가을 무대를 보던 중이에요',
    photo: '올해의 사진을 고르던 중이에요',
    rubric: '{아이}의 수행평가 발표를 봐 주던 중이에요',
    experiment: '{아이}의 과학 실험을 거들던 중이에요',
    notice: '학부모 단톡방을 보던 중이에요',
    rush: '인기 강의를 신청하던 중이에요',
    route: '밤에 {아이}을/를 데리러 가던 중이에요',
    talk: '{아이}이/가 하는 말을 듣던 중이에요',
    pray: '수능을 앞두고 기도를 하던 중이에요',
    season: '이번 {철}을/를 어떻게 보낼지 정하던 중이에요',
  }
  const mainKinds = new Set('exam apply regular decisions wait additional end retake school placement highday interview essay audition mock course recommend term'.split(' '))
  const plainTitle = (title) => title.replace(/[“”‘’]/g, '').replace(/\.$/, '')
  function doing(s) {
    const item = s.unsaid ? null : current(s)
    if (!item) return null
    if (item.kind === 'story') {
      const e = storyOf(item.id)
      if (!e || passesBy(s, item)) return null
      return { line: `‘${plainTitle(tell(s, e.title))}’ 이야기에서 고르던 중이에요`, big: !(item.affair && s.affair) }
    }
    const line = doings[item.kind]
    return line ? { line: tell(s, line, { 철: seasons[seasonOf(s)] }), big: mainKinds.has(item.kind) } : null
  }
  // 어제 반만 하고 만 말. 그 뒤로 PC 에서 몇 달을 더 했으면 지난 말이다.
  const fresh = (s) => (typeof tease !== 'undefined' && s.half?.rest?.length && s.half.at === s.turn ? s.half : null)
  // 이어질 장면의 첫 문장. 단추가 좁아 한 문장만 넣는다.
  function hint(s) {
    const t = typeof tease !== 'undefined' && safely(() => tease.last(s) || tease.of(s))
    return t ? (t.text.match(/^(?:“[^”]*”|‘[^’]*’|[^.“‘])*\.(?=\s|$)/) || [t.text])[0] : ''
  }
  // 이어하기 단추에 적을 한 문장. 하던 큰일, 어제 하다 만 말, 이어질 장면, 걸린 일, 하던 작은 일, 다음에 올 일 순서로 하나만.
  function lineOf(s) {
    const now = doing(s),
      hang = hanging(s),
      next = nextUp(s, 1)[0]
    if (now?.big) return { line: now.line }
    const half = fresh(s),
      said = half ? `“${half.say}”` : hint(s)
    return said ? { line: said } : hang ? { line: hang.line } : now ? { line: now.line } : next ? { line: next.line, next: true } : null
  }
  // 옛 저장에서 셈이 틀어져도 이어하기 단추는 떠야 한다.
  const safely = (fn, or) => {
    try {
      return fn()
    } catch (error) {
      console.error(error)
      return or
    }
  }
  const line = (s) => {
    lookBack()
    // 3.1 까지 하던 집의 줄에 남은 옛 놀이는 이어하기를 누르면 이야기로 바뀌거나 빠진다. 바뀐 줄을 보고 말한다.
    const row = s && !s.end && safely(() => (renewDays(s), lineOf(s)))
    return row ? `<small class="vs-line">${row.line}</small>` : ''
  }

  // ── 여기까지 하고 첫 화면으로 ─────────────────────────
  function rest(again, then) {
    const z = s,
      h = phone() && z && !z.end && typeof tease !== 'undefined' && safely(() => tease.half(z))
    if (!h) return leave(then)
    // 여기서 앱을 꺼 버려도 다음에 켜면 나머지를 듣는다.
    save()
    halfPage(z, h, () => (setClose(), leave(then)), () => {
      tease.heard(z)
      save()
      setClose()
      again?.()
    })
  }
  function leave(then) {
    const z = s
    goHome()
    then?.()
    // 저장이 막힌 창에서는 ‘저장했어요’가 거짓말이 된다. 첫 화면에 이미 막혔다는 안내가 있다.
    if (!phone() || !z || z.end || problem) return
    const at = document.querySelector('.st-resume'),
      row = safely(() => lineOf(z)),
      next = safely(() => nextUp(z, 1)[0])
    // 단추에 벌써 다음 일이 적혀 있으면 같은 말을 두 번 하지 않는다.
    at?.insertAdjacentHTML(
      'afterend',
      `<p class="vs-rest" role="status"><b>${icon('bookmark', 20)}여기까지 저장했어요</b>${next && !row?.next ? `<span>${next.line}</span>` : '<span>이어하기를 누르면 여기부터 이어서 해요</span>'}</p>`,
    )
  }

  // ── 아이가 반만 하고 만 말 ────────────────────────────
  // 문 앞에 선 아이. 기숙사에 있으면 전화로 한 말이다.
  const sceneOf = (t) => {
    const [place, who, face, light] = String(t || '').split('|')
    return { place: place || 'living', who: who || 'child', face: face || '', light: light || '' }
  }
  const doorway = (z, h) => (dormTerm(z) ? { place: 'dorm', who: 'child', face: h.scene || 'home', light: 'night' } : { place: 'room', who: 'child', face: h.scene || 'home', light: 'night' })
  const morning = (z, h) => ({ ...doorway(z, h), place: dormTerm(z) ? 'dorm' : 'kitchen', light: '' })
  const speech = (z, list) => list.map((t) => `<p class="vs-say"><small>${z.name}</small>“${t}”</p>`).join('')
  function halfPage(z, h, off, back) {
    const paint = (told) => {
      open(
        `<div class="vs-page vs-half"><div class="vs-pic"></div>
        <div class="vs-talk">${told ? `<p class="vs-was">“${h.say}”</p>` : ''}${speech(z, told ? h.rest : [h.say])}</div>
        ${told ? btn('하던 데로 돌아간다', back, 'gold wide vs-go') : btn('<b>내일 듣기로 한다</b><small>저장하고 첫 화면으로</small>', off, 'gold wide vs-go') + btn('다음 날 하는 말 바로 듣기', () => paint(true), 'vs-alt')}</div>`,
      )
      // 나머지는 다음 날 하는 말이다(‘어제 하려던 말’). 밤 그림 그대로면 앞뒤가 안 맞는다.
      picture(z, told ? morning(z, h) : doorway(z, h))
    }
    paint(false)
  }
  function restPage(z, h, next) {
    open(
      `<div class="vs-page vs-half"><div class="vs-pic"></div>
        <div class="vs-talk"><p class="vs-was">“${h.say}”</p>${speech(z, h.rest)}</div>
        ${btn('이어서 한다', next, 'gold wide vs-go')}</div>`,
    )
    // 이번에는 밝은 데서 말한다.
    picture(z, morning(z, h))
  }

  // ── 이어질 장면 한 컷 ─────────────────────────────────
  // 계절 화면은 자주 다시 그려진다. 한 번 그린 그림은 갖고 있다가 바로 붙인다.
  let shot = { key: '' }
  // 위에 긴 글이 있어 자리가 모자라면 그림을 접고 글만 남긴다. 글은 단추에 가려지면 안 된다.
  function roomFor(row) {
    const foot = $('under')
    if (!row || !foot?.offsetHeight) return
    const over = () => row.getBoundingClientRect().bottom > foot.getBoundingClientRect().top - 2
    row.hidden = false
    row.classList.remove('bare')
    if (over()) row.classList.add('bare')
    // 글도 다 안 들어가면 접는다. 첫 화면의 이어하기 단추에서 다시 보인다.
    if (over()) row.hidden = true
  }
  addEventListener('resize', () => roomFor(document.querySelector('.vs-soon')))
  function coming(z, t) {
    const key = z.seed + '/' + t.key,
      put = () => {
        const box = document.querySelector('.vs-soon i')
        roomFor(box?.parentNode)
        if (box && shot.key === key && shot.canvas && shot.canvas.parentNode !== box) box.replaceChildren(shot.canvas)
      }
    if (shot.key !== key && typeof sceneShot === 'function') {
      shot = { key }
      sceneShot(z, sceneOf(t.scene))
        .then((c) => {
          if (shot.key !== key) return
          c.setAttribute('aria-hidden', 'true')
          shot.canvas = c
          put()
        })
        .catch(() => {})
    }
    requestAnimationFrame(put)
    return `<div class="vs-soon"><i></i><p>${t.text}</p></div>`
  }
  function now(z) {
    const h = fresh(z),
      t = !h && safely(() => tease.last(z) || tease.of(z))
    return h ? doorway(z, h) : t ? sceneOf(t.scene) : { place: 'living', who: 'child', face: 'home' }
  }

  // ── 언제 다녀갔나 ─────────────────────────────────────
  const seenKey = 'kipsi-seen-1',
    noteKey = 'kipsi-notes-1',
    longAway = 6 * 60 * 60 * 1000
  let looked = false,
    gap = 0, // 비웠다 온 시간. 지난 이야기를 보여 주고 나면 0 이 된다
    newDay = false // 날이 바뀌고 처음 켰나
  const dayOf = (at) => {
    const d = new Date(at)
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
  }
  const mark = () => put(seenKey, { at: Date.now() })
  function measure() {
    const was = read(seenKey, null)?.at
    // 처음 온 사람과 이 칸이 없던 판에서 온 사람은 얼마나 비웠는지 모른다. 모르면 아무것도 끼워 넣지 않는다.
    if (Number.isFinite(was)) {
      gap = Math.max(gap, Date.now() - was)
      newDay ||= dayOf(was) !== dayOf(Date.now())
    }
    mark()
  }
  function lookBack() {
    if (looked) return
    looked = true
    measure()
    // 휴대폰은 창을 닫지 않고 다른 앱으로 가 버린다. 가려질 때 적어 두고, 켜 놓은 동안에도 일 분마다 적는다.
    setInterval(() => document.hidden || mark(), 60000)
    addEventListener('pagehide', mark)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return mark()
      measure()
      // 게임을 켜 둔 채로 며칠 만에 돌아온 때도 맞이한다. 손으로 하는 놀이 중이거나 창이 떠 있으면 방해하지 않는다.
      if (s && !preview && !miniRun && !$('pop').open && !['start', 'prologue', 'race'].includes(view) && !taken()) back(s, () => {})
    })
  }

  // ── 다시 온 사람 맞이하기 ─────────────────────────────
  function back(z, go) {
    lookBack()
    const pages = []
    if (phone() && z && !z.end) {
      const h = fresh(z)
      if (h)
        pages.push((next) =>
          restPage(z, h, () => {
            // 첫 화면에 있는 동안에는 save() 가 안 적는다. 이어하기가 저장을 다시 읽으므로 여기서 적어 둔다.
            tease.heard(z)
            put(slot, z)
            next()
          }),
        )
      const note = newDay && safely(() => draw(z))
      if (note) pages.push((next) => notePage(z, note, next))
      // 하다 만 말을 들은 날에는 이틀 넘게 비웠을 때만 지난 이야기까지 보여 준다.
      if (gap >= (h ? 8 : 1) * longAway) pages.push((next) => pastPage(z, next))
    }
    gap = 0
    newDay = false
    const next = () => {
      const page = pages.shift()
      // 한 장이 잘못돼도 하던 게임은 이어진다.
      if (page && safely(() => (page(next), true))) return
      if (pages.length) return next()
      setClose()
      go()
    }
    next()
  }
  function open(html) {
    $('inside').innerHTML = html
    $('pop').classList.add('vs-pop')
    if (!$('pop').open) $('pop').showModal()
    $('pop').addEventListener('close', () => $('pop').classList.remove('vs-pop'), { once: true })
    $('pop').scrollTop = 0
    miniRun?.clock?.sync?.()
    flowSync()
  }
  // 그림은 장소 사진부터 깔고, 사람까지 선 장면이 마련되면 그 위에 얹는다.
  function picture(z, scene) {
    const box = $('inside').querySelector('.vs-pic')
    if (!box || typeof sceneShot !== 'function') return
    sceneShot(z, scene)
      .then((c) => {
        if (!box.isConnected) return
        c.setAttribute('aria-hidden', 'true')
        box.prepend(c)
      })
      .catch(() => {})
  }
  // 최근에 있었던 일. 수첩에 적힌 것 가운데 새것 셋을 있었던 차례로 놓는다. 반년이 넘은 일은 최근이 아니다.
  function lately(z) {
    return (z.log || [])
      .filter((r) => z.turn - r.turn < 7 && r.title && r.body)
      .slice(0, 3)
      .reverse()
      .map((r) => {
        const [say, then] = r.body.split(' → ')
        const first = (r.body.match(/^.*?[.?!]”?(?=\s|$)/) || [r.body])[0]
        // 성적표처럼 숫자만 줄줄이 적힌 것은 제목만 놓는다.
        return { ...r, said: then ? `내가 고른 것: ${say}` : (first.match(/\d+/g) || []).length > 2 ? '' : first }
      })
  }
  function pastPage(z, next) {
    const list = lately(z),
      last = z.log?.[0],
      hang = hanging(z),
      now = doing(z),
      soon = nextUp(z, 1)[0],
      e = (z.recent || []).map((id) => storyOf(id)).find((x) => x && tell(z, x.title) === last?.title),
      place = e?.place || last?.place || 'living',
      rows = [hang ? ['지금 걸린 일', hang.line] : now && ['하던 일', now.line], soon && ['다음에 올 일', soon.line]].filter(Boolean)
    open(
      `<div class="vs-page vs-past"><div class="vs-pic">${photo(place, z)}<span class="vs-date">${stamp(z)}</span></div>
        <h2>${tell(z, '{아이}네 지난 이야기')}</h2>
        ${list.length ? `<ol>${list.map((r) => `<li><i>${r.stamp}</i><b>${quoted(r.title)}</b>${r.said ? `<small>${quoted(r.said)}</small>` : ''}</li>`).join('')}</ol>` : ''}
        <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        ${btn('이어서 한다', next, 'gold wide vs-go')}</div>`,
    )
    picture(z, { place, who: e ? castOf(z, e) : last?.who || 'child', face: e?.face || last?.face || (affairHeavy(z) ? 'uneasy' : 'home'), tone: e?.tone, light: e?.light })
  }
  // ── 아이가 남긴 쪽지 ──────────────────────────────────
  // 날이 바뀌고 처음 켠 날에 한 장씩 온다. 초등·중학교·고등학교에 열두 장씩. 읽을거리라 수치는 안 바뀐다.
  // [이름, 종이(paper)인가 문자(text)인가, 어디서 봤나, [쪽지 글], 조건, 어떤 때 안 오나, 장소]
  //   both  배우자가 집에 있어야 맞는 글   sunny 큰일이 한창이거나 나랑 사이가 나쁜 집에는 안 오는 밝은 글
  //   home  기숙사에 있는 동안에는 못 남기는 글   class 학교에 가는 주에만   again 재수하는 해에도 맞는 글
  //   not   이 큰일이 벌어지는 동안에는 안 맞는 글
  const inSchool = (s) => !isVacation(s) && !schoolOut(s) && !finished(s)
  const letters = [
    [
      ['egg', 'paper', '아침에 부엌에 나가 보니 식탁에 쪽지가 있었다.', ['계란 내가 부쳐 먹었어.', '하나는 타서 그것도 내가 먹음.', '프라이팬은 뜨거워서 안 씻었어.'], { home: 1, not: 'cast', place: 'kitchen' }],
      ['tooth', 'paper', '세면대 옆에 뭉친 휴지랑 쪽지가 있었다.', ['어금니 빠졌어!!', '휴지에 싼 거 버리지 마.', '학교 가서 애들 보여 줄 거야.'], { home: 1, class: 1, sunny: 1, not: 'left newkid', if: (s) => s.seen['a-tooth'] == null, place: 'living' }],
      ['form', 'paper', '내 신발 위에 종이가 한 장 놓여 있었다.', ['체험 학습 신청서에 사인해 줘. 가방 앞주머니에 있어.', '내일까지 내야 돼.', '선생님이 또 까먹으면 안 된대.'], { home: 1, class: 1, not: 'skip', place: 'door' }],
      ['cat', 'paper', '방에 가 보니 아이는 없고 책상에 쪽지만 있었다.', ['경비실 앞에 고양이 또 왔대.', '보고만 올게. 안 만질게.', '다섯 시 반까지 옴.'], { home: 1, sunny: 1, place: 'room' }],
      ['ramen', 'paper', '저녁에 와 보니 라면 한 봉지 밑에 쪽지가 깔려 있었다.', ['라면 끓여 먹으려다가 참았어.', '혼자 있을 때 가스 켜지 말랬잖아.', '그러니까 저녁에 이거 끓여 줘.'], { home: 1, place: 'kitchen' }],
      ['gym', 'paper', '세탁기 위에 쪽지가 있었다.', ['체육복 빨아 달라고 말하는 걸 깜빡했어.', '오늘 체육이라 빨래통에서 꺼내 입고 감.', '냄새 조금밖에 안 나.'], { home: 1, class: 1, not: 'skip cast', place: 'living' }],
      ['gift', 'paper', '지갑 옆에 두 번 접은 종이가 있었다.', ['{다른부모} 생일 선물 사게 이천 원만 보태 줘.', '저금통 다 세 봤는데 만 삼천 원이야.', '{다른부모}한테는 말하지 마.'], { home: 1, both: 1, sunny: 1, not: 'debt scam', place: 'living' }],
      ['door', 'paper', '자려고 누웠는데 문 밑으로 종이가 들어왔다.', ['아까 문 쾅 닫힌 거 바람 아니야.', '내가 그랬어. 미안.', '근데 숙제는 진짜 다 했어.'], { home: 1, place: 'shutDoor' }],
      ['tomato', 'paper', '베란다 화분에 종이가 꽂혀 있었다.', ['토마토 물 좀 줘. 나 오늘 늦게 와.', '컵으로 반만 줘. 많이 주면 죽는대.', '이름은 토순이야.'], { home: 1, months: [4, 5, 6, 7], place: 'living' }],
      ['curry', 'text', '학교 끝날 시간에 문자가 왔다.', ['학교 끝남', '오늘 저녁 뭐야?', '카레면 뛰어갈게'], { class: 1, sunny: 1, if: (s) => on(s, 'phone'), place: 'gate' }],
      ['drawing', 'paper', '냉장고에 못 보던 종이가 하나 더 붙어 있었다.', ['옆에 있는 그림 떼지 마.', '손이 이상한 건 나도 알아.', '그래도 색칠하는 데 이틀 걸렸어.'], { home: 1, not: 'cast', place: 'kitchen' }],
      ['library', 'paper', '소파에 책 한 권이랑 쪽지가 놓여 있었다.', ['이 책 오늘까지 반납이래.', '어제 갖다준다고 하고 또 까먹었어.', '늦으면 한 달 동안 못 빌려. 부탁해!'], { home: 1, place: 'living' }],
    ],
    [
      ['hands', 'text', '네 시 반쯤 문자가 왔다.', ['집 비번 바꿨어?', '문 안 열려', '아 됐다', '손 시려서 잘못 누름'], { months: [12, 1, 2], place: 'door' }],
      ['hoodie', 'paper', '세탁기에 종이가 붙어 있었다.', ['내 후드티 뜨거운 물로 빨지 마.', '저번 거 줄어서 배꼽 보여.', '이건 내 용돈으로 산 거란 말이야.'], { home: 1, place: 'living' }],
      ['sleep', 'paper', '토요일 아침에 보니 방문에 종이가 붙어 있었다.', ['자는 중. 깨우지 마세요.', '밥은 일어나서 먹을게요.', '청소기도 이따가 돌려 주세요.'], { home: 1, not: 'skip night', place: 'shutDoor' }],
      ['umbrella', 'text', '비 오는 날 점심때 학교에 간 아이한테서 문자가 왔다.', ['우리 집에 우산 없지', '그거 다 학교에 있어. 세 개', '오늘 두 개 갖고 갈게'], { class: 1, months: [5, 6, 7, 9], place: 'classroom' }],
      ['uniform', 'text', '점심때 문자가 왔다.', ['체육복 잃어버림', '다시 사야 되는데 이만 구천 원이래', '화내지 마. 나도 지금 나한테 짜증 나'], { class: 1, not: 'lost', place: 'classroom' }],
      ['pudding', 'paper', '냉장고 문에 종이가 붙어 있었다.', ['푸딩 하나 남은 거 내 거.', '뚜껑에 이름도 써 놨음.', '{다른부모}한테도 말해 줘.'], { home: 1, both: 1, place: 'kitchen' }],
      ['nextdoor', 'text', '자려는데 바로 옆방에서 문자가 왔다.', ['아까 들어오지 말라고 한 거', '통화 중이라 그런 거야', '이제 들어와도 돼', '올 때 물 좀'], { home: 1, not: 'night', place: 'shutDoor' }],
      ['sky', 'text', '집에 오는 길에 찍었다며 사진을 보내왔다.', ['이거 봐', '@riverBike', '보정 안 한 거야'], { sunny: 1, place: 'living' }],
      ['walk', 'text', '다섯 시쯤 문자가 왔다.', ['버스 카드에 돈이 없대', '그래서 걸어가는 중. 삼십 분쯤 걸려', '오늘 안에 충전 좀'], { place: 'busStop' }],
      ['quiet', 'paper', '거실 텔레비전에 종이가 붙어 있었다.', ['나 시험공부 한다고 티비 끄고 있지 마.', '너무 조용하니까 더 졸려.', '대신 소리는 작게 틀어 줘.'], { home: 1, if: (s) => !!examName(s) && examWeek(s) >= s.week, place: 'living' }],
      ['rice', 'paper', '밥솥 뚜껑에 종이가 붙어 있었다.', ['밥이 없어서 내가 해 놨어.', '물을 맞게 넣었는지는 모르겠음.', '질면 미안.'], { home: 1, not: 'cast', place: 'kitchen' }],
      ['bangs', 'text', '미용실에 간다더니 문자가 왔다.', ['앞머리 망했어', '나 집에 들어가면 아무 말도 하지 마', '웃지도 마'], { sunny: 1, place: 'street' }],
    ],
    [
      ['snack', 'text', '밤 열 시에 문자가 왔다.', ['야자 끝남', '밥은 안 먹어도 되는데', '떡볶이는 먹을 수 있어'], { home: 1, class: 1, sunny: 1, not: 'skip', if: (s) => !on(s, 'hired'), place: 'gate' }],
      ['laundry', 'text', '목요일 밤에 기숙사에서 문자가 왔다.', ['내일 빨래 갖고 가', '2주 치라 좀 많아', '냄새나도 놀라지 마'], { dorm: 1, place: 'dorm' }],
      ['kimchi', 'text', '저녁 먹을 시간에 기숙사에서 문자가 왔다.', ['오늘 급식 맛있었어', '근데 집 김치찌개 먹고 싶다', '금요일에 끓여 줄 수 있어?'], { dorm: 1, place: 'dorm' }],
      ['sofa', 'paper', '소파에서 깨 보니 덮은 적 없는 담요 위에 종이가 있었다.', ['여기서 자면 허리 아프잖아.', '이제 나 기다리지 말고 먼저 자.', '요즘 계속 한 시 넘어서 와.'], { home: 1, again: 1, trust: 40, if: (s) => !finished(s), place: 'living' }],
      ['pencil', 'text', '아침 여덟 시 반에 문자가 왔다.', ['필통 집에 두고 옴', '안 갖다줘도 돼', '앞자리 애한테 샤프 빌렸어'], { home: 1, again: 1, if: inSchool, not: 'skip', place: 'classroom' }],
      ['coffee', 'paper', '냉장고에 종이가 붙어 있었다.', ['{나} 커피 내가 마셨어.', '잠 깨려고 마셨는데 그래도 졸려.', '이따 하나 사다 놓을게.'], { home: 1, again: 1, if: (s) => !finished(s), place: 'kitchen' }],
      ['report', 'paper', '식탁에 성적표가 엎어져 있고 그 위에 종이가 있었다.', ['봐도 되는데 보고 나서 아무 말 안 해 줬으면 좋겠어.', '저녁에 내가 먼저 말할게.'], { home: 1, if: (s) => [7, 12].includes(month(s)) && s.week === 3 && !finished(s) && !on(s, 'hired'), place: 'kitchen' }],
      ['missed', 'text', '저녁에 뭐 먹을지 물어보려고 전화했더니 한참 뒤에 문자가 왔다.', ['전화를 왜 세 통이나 했어', '무슨 일 난 줄 알고 놀랐잖아', '저녁은 아무거나 줘'], { home: 1, again: 1, place: 'screen' }],
      ['nurse', 'text', '점심때 학교에 간 아이한테서 문자가 왔다.', ['목 아파서 보건실 갔다 왔어', '약 먹었으니까 전화 안 해도 돼', '조퇴는 안 할래'], { class: 1, not: 'skip', place: 'classroom' }],
      ['shoes', 'paper', '현관에 젖은 운동화가 있고 그 안에 종이가 꽂혀 있었다.', ['운동화가 덜 말라서 {나} 거 신고 갔어.', '이제 나한테 딱 맞아.', '좀 신기했음.'], { home: 1, class: 1, sunny: 1, if: (s) => !!s.family.girl === !!s.family.mom, place: 'door' }],
      ['flower', 'paper', '식탁에 카네이션 한 송이랑 종이가 있었다.', ['편의점에서 산 거라 좀 시들었어.', '물에 꽂으면 살아난대.', '고맙다는 말은 부끄러워서 여기다 써.'], { home: 1, again: 1, trust: 45, months: [5], place: 'kitchen' }],
      ['lastbus', 'text', '밤 열한 시에 문자가 왔다.', ['버스에서 졸다가 종점까지 갔어', '다시 타고 가는 중', '데리러 안 와도 돼. 이번엔 서서 갈게'], { home: 1, again: 1, place: 'busStop' }],
    ],
  ]
  const noteAll = letters.flat().length
  const box = () => ({ day: '', list: [], ...read(noteKey, null) })
  const notes = () => box().list
  function fitsNow(s, [, by, , lines, { home, dorm, both, sunny, months, again, trust = 0, not = '', if: when, ...o }]) {
    const away = !!highs[highKind(s)].dorm && !finished(s),
      now = [s.affair?.id, s.omen?.id, s.scar?.id]
    return (
      !(home && away) &&
      !(dorm && !dormTerm(s)) &&
      !(both || lines.some((v) => v.includes('{다른부모}')) ? on(s, 'separate') || s.부부 < 35 : false) &&
      // 큰일이 한창인 집, 나랑 사이가 나쁜 집에 신난 쪽지가 오면 앞뒤가 안 맞는다.
      !(sunny && (affairHeavy(s) || s.신뢰 < 45 || s.스트레스 > 70)) &&
      s.신뢰 >= trust &&
      !(o.class && !inSchool(s)) &&
      !(months && !months.includes(month(s))) &&
      !(year(s) > 9 && !again) &&
      // 폰을 맡아 둔 동안에는 아이가 문자를 못 보낸다.
      !(by === 'text' && on(s, 'nightTook')) &&
      !not.split(' ').some((id) => id && now.includes(id)) &&
      (!when || when(s))
    )
  }
  // 오늘 올 한 장. 아직 안 받은 것 가운데 지금 형편에 맞는 것에서 고르고, 맞는 것이 없으면 아무것도 안 온다.
  function draw(s) {
    const got = box(),
      today = dayOf(Date.now())
    if (got.day === today) return null
    const level = Math.min(2, stage(s)),
      had = new Set(got.list.map((n) => n.id)),
      open = letters[level].filter((n) => !had.has(n[0]) && fitsNow(s, n))
    if (!open.length) return null
    const [id, by, seen, lines, { place }] = open[Math.floor(randomAt(s.seed, 'note/' + today) * open.length)],
      note = { id, stage: level, by, seen, place, lines: lines.map((v) => tell(s, v)), name: calledName(s.name), stamp: stamp(s), day: today }
    put(noteKey, { day: today, list: [...got.list, note] })
    return note
  }
  // 쪽지 한 장. @ 로 시작하는 줄은 보내온 사진이다.
  const noteHtml = (n) =>
    `<div class="vs-note" data-by="${n.by}" data-look="${(n.id.length + n.stage) % 3}">${n.by === 'text' ? `<b>${n.name}</b>` : ''}${n.lines
      .map((v) => (v[0] === '@' ? `<p class="vs-shot">${photo(v.slice(1))}</p>` : `<p>${v}</p>`))
      .join('')}</div>`
  function notePage(z, n, next) {
    const paper = n.by === 'paper'
    open(
      `<div class="vs-page vs-letter" data-by="${n.by}"><div class="vs-pic">${photo(n.place, z)}</div>
        <p class="vs-seen">${n.seen}</p>${noteHtml(n)}
        <small class="vs-count">${icon('letter', 18)}받은 쪽지 ${notes().length}장. 졸업 앨범에서 다시 볼 수 있어요</small>
        ${btn(paper ? '서랍에 넣어 둔다' : '지우지 않고 둔다', next, 'gold wide vs-go')}</div>`,
    )
    sfx('page')
  }
  return { nextUp, hanging, past, rest, coming, now, line, back, notes, noteHtml, noteAll }
})()
