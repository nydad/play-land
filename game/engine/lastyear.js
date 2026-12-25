'use strict'
// 고3 한 해만 하는 짧은 판. 앞의 일곱 해는 엔진이 화면 없이 흘려보내고, 고3 3월부터 직접 고른다.
// 카드에 적는 말은 지어내지 않는다. 다 굴려 본 집의 값을 보고 그 말이 맞는 집만 내놓는다.
//   lastYear.deal(번호, 쓴 것)  서로 다른 집 세 채의 씨앗 [{ kind, options, seed }]
//   lastYear.grower(씨앗)      조금씩 굴리는 손잡이. step(밀리초) 를 부르다 보면 { z, kind } 가 나온다
//   lastYear.words(z, kind)   카드와 다음 화면에 적을 말
//   lastYear.week(때)         이번 주의 집 { n, kind, options, seed }. 날짜만 보고 정해서 누구에게나 같은 집이다
//   lastYear.own(z)           고3 한 해만 한 집에서 내가 겪은 한 해만 남긴 것. 결말은 이것만 보고 말한다. 다른 집은 그대로 돌려준다
//   lastYear.settle(z)        이제부터 내가 고른다. 저절로 고른 것을 내가 골랐다고 하지 않게 지난 표시를 지운다
// 화면은 start.js 에 있다.
const lastYear = (() => {
  const from = 108,
    third = (s) => Math.floor(s.turn / 3)
  // 고를 때마다 어느 쪽으로 기우나. 점수가 같으면 집마다 다르게 고른다.
  const lean = (score) => (s, view) => {
    const open = view.picks.filter((p) => !p.why)
    return open.length
      ? open
          .map((p) => [(score[p.mark] || 0) + roll(s, 'last/' + view.id + p.i, s.turn) * 2, p.i])
          .sort((a, b) => b[0] - a[0])[0][1]
      : plainPolicy.pick(s, view)
  }
  const partner = (z) => sinceUnder(z, 'bond', 40),
    grade = (z) => gradeNow(z).toFixed(1) + '등급',
    num = (v) => String(Math.round(v)),
    money = (v) => (v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('ko-KR') + '만 원',
    stampOf = (turn) => stamp({ turn }),
    mean3 = (z, key, a, b) => {
      const rows = z.record.filter((r) => r.turn >= a && r.turn < b)
      return rows.length ? sum(rows.map((r) => r[key])) / rows.length : 50
    }
  // ‘65예요’와 ‘60이에요’처럼 읽는 소리에 맞춘다.
  const be = (word) => word + particle(word, '이에요/예요')
  // 지금까지 학원과 과외에 쓴 돈
  const feeSoFar = (z) => z.costs.학비
  // 지금까지 내리 그 선 아래였으면 언제부터인지. 세 달이 안 됐으면 빈칸이다.
  function sinceUnder(z, key, line) {
    let i = z.record.length
    while (i && z.record[i - 1][key] < line) i--
    return z.record.length - i >= 3 ? z.record[i].turn : null
  }
  const goalWords = (z) => {
    const c = z.goal && colleges[z.goal.id]
    return c ? c.title : ''
  }
  const plainHome = (z) =>
    !on(z, 'separate') && !on(z, 'hired') && !z.affair && !highs[highKind(z)].dorm && highKind(z) !== 'work' && z.academic.length > 1

  // 여섯 가지 집. season 과 pick 은 앞의 일곱 해를 어떻게 키웠는지, is 는 카드의 말이 맞는 집인지 본다.
  const kinds = {
    tired: {
      name: '성적은 좋은데 지친 아이',
      season: () => autoPolicy('study').season,
      pick: () => autoPolicy('study').pick,
      is: (z) => gradeNow(z) <= 2 && lessonsOf(z) >= 3 && (z.스트레스 >= 58 || z.피로 >= 52),
      face: 'sleepy',
      place: 'desk',
      who: 'child',
      facts: (z) => [
        ['내신', grade(z)],
        z.스트레스 >= z.피로 ? ['스트레스', num(z.스트레스)] : ['피곤함', num(z.피로)],
      ],
      now: (z) =>
        `학원과 과외가 일주일에 ${lessonsOf(z)}번이에요. 내신은 ${grade(z)}인데 ` +
        (z.스트레스 >= z.피로 ? `스트레스가 100 가운데 ${num(z.스트레스)}까지 찼어요.` : `피곤함이 100 가운데 ${num(z.피로)}까지 찼어요.`),
    },
    late: {
      name: '이제야 해 보겠다는 아이',
      season: () => (s) =>
        s.turn < 93
          ? { dir: 'easy', role: ['work', 'info', 'us'][third(s) % 3] }
          : { dir: s.wishDir === 'easy' ? 'like' : s.wishDir, role: 'near' },
      pick: () => lean({}),
      is: (z) => mean3(z, 'drive', 84, 93) <= 54 && z.열정 >= mean3(z, 'drive', 84, 93) + 12 && z.열정 >= 62 && gradeNow(z) >= 2.4,
      face: 'focus',
      place: 'roomDay',
      who: 'child',
      facts: (z) => [
        ['내신', grade(z)],
        ['의욕', num(z.열정)],
      ],
      now: (z) =>
        `고1 때는 의욕이 100 가운데 ${num(mean3(z, 'drive', 84, 93))}쯤이었는데 지금은 ${be(num(z.열정))}.` +
        (goalWords(z) ? ` 책상 앞에 ‘${goalWords(z)}’${particle(goalWords(z), '이라고/라고')} 써 붙여 놨어요.` : ''),
    },
    couple: {
      name: '말 안 하는 엄마 아빠',
      season: () => (s) => ({ dir: s.wishDir, role: 'near' }),
      pick: () => lean({ 함께: 0.4, 묻기: 1 }),
      is: (z) => z.부부 >= 4 && z.부부 < 32 && z.신뢰 >= 60 && partner(z) != null,
      face: 'quiet',
      place: 'kitchen',
      who: 'child',
      facts: (z) => [
        ['우리 부부', num(z.부부)],
        ['내신', grade(z)],
      ],
      now: (z) =>
        `{짝}과/와 사이가 ${stampOf(partner(z))}부터 내내 나빠요. 지금은 100 가운데 ${be(num(z.부부))}. {아이}이랑/랑 나는 아직 잘 지내요.`,
    },
    broke: {
      name: '학원비로 통장이 빈 집',
      season: () => (s) => ({ dir: 'study', role: ['near', 'us'][third(s) % 2] }),
      pick: () => lean({ 돈: 3, 쉬게: 1, 아끼기: -3 }),
      is: (z) => z.현금 < 0 && feeSoFar(z) >= 3000,
      face: 'home',
      place: 'kitchenNight',
      who: 'child',
      facts: (z) => [
        ['통장', money(z.현금)],
        ['내신', grade(z)],
      ],
      now: (z) => `지난 일곱 해 동안 학원과 과외에 ${money(feeSoFar(z))}을 썼어요. 통장은 ${money(-z.현금)} 마이너스예요.`,
    },
    silent: {
      name: '집에 오면 말이 없는 아이',
      season: () => (s) => ({ dir: 'study', role: ['work', 'info'][third(s) % 2] }),
      pick: () => lean({ 밀기: 1.5, 규칙: 1 }),
      is: (z) => z.신뢰 >= 10 && z.신뢰 < 38 && sinceUnder(z, 'trust', 46) != null,
      face: 'sulky',
      place: 'shutDoor',
      who: 'child',
      facts: (z) => [
        ['나와 사이', num(z.신뢰)],
        ['내신', grade(z)],
      ],
      now: (z) => `{아이}과/와 나 사이가 ${stampOf(sinceUnder(z, 'trust', 46))}부터 내내 나빠요. 지금은 100 가운데 ${be(num(z.신뢰))}.`,
    },
    close: {
      name: '성적은 낮아도 사이좋은 집',
      season: () => (s) => ({ dir: ['easy', 'like'][third(s) % 2], role: ['near', 'us'][third(s) % 2] }),
      pick: () => lean({ 쉬게: 1, 웃기: 1, 함께: 1 }),
      is: (z) => z.신뢰 >= 74 && z.부부 >= 55 && gradeNow(z) >= 2.7,
      face: 'cheer',
      place: 'living',
      who: 'family',
      facts: (z) => [
        ['나와 사이', num(z.신뢰)],
        ['내신', grade(z)],
      ],
      now: (z) => `{아이}이랑/랑 나도, 우리 부부도 사이가 좋아요. 그런데 내신이 ${grade(z)}이라 갈 만한 대학을 찾아야 해요.`,
    },
  }

  // 미리 굴려 보고 카드의 말과 맞은 집들. ‘씨앗 딸인가 엄마인가 형편 동네’ 차례다. 이야기가 바뀌면 어긋날 수 있어서
  // 화면에 내기 전에 다시 굴려 보고, 안 맞으면 다른 씨앗으로 넘어간다. 목록은 tools/last_year.mjs 로 다시 만든다.
  const homes = {
    tired: '1505 0 1 0 4, 24656 1 1 0 10, 117260 1 1 0 8, 217581 0 0 1 6, 341053 0 0 2 5, 472242 0 0 1 9, 541695 1 1 1 9, 557129 0 0 0 2',
    late: '24555 1 0 0 10, 32272 0 1 1 10, 39989 0 1 2 10, 86291 1 1 2 5, 117159 1 1 0 3, 178895 1 0 2 9, 217480 0 0 1 4, 286933 0 1 1 4',
    couple: '24757 1 0 0 4, 32474 0 0 1 6, 40191 0 1 2 10, 47908 1 1 0 8, 63342 0 1 2 0, 71059 0 1 0 1, 101927 0 1 1 7, 125078 0 1 1 7',
    broke: '9222 0 0 1 9, 32373 0 1 1 10, 55524 1 1 1 10, 78675 1 0 1 6, 533978 0 1 0 6, 580280 1 1 0 1, 657450 0 1 1 10, 680601 0 0 1 9',
    silent: '17040 1 1 2 10, 32474 0 0 1 6, 40191 0 1 2 10, 78776 1 0 1 4, 86493 1 0 2 0, 94210 0 1 0 8, 148229 1 0 1 7, 209965 1 1 0 1',
    close: '9222 0 0 1 9, 16939 1 1 2 9, 55524 1 1 1 10, 86392 1 0 2 5, 101826 0 1 1 9, 178996 1 0 2 10, 186713 0 1 0 8, 209864 1 1 0 9',
  }
  // 세 채는 집의 사정이 서로 다르고 형편도 되도록 다르다. 바로 앞에서 본 사정은 뒤로 미룬다.
  function deal(seed, used = []) {
    const r = (k) => randomAt(seed, 'last/' + k),
      order = Object.keys(kinds)
        .map((k) => [r(k) + (used.includes(k) ? 1 : 0), k])
        .sort((a, b) => a[0] - b[0])
        .slice(0, 3)
        .map((v) => v[1]),
      seen = { diff: [], girl: [], area: [], seed: [] }
    return order.map((kind, i) => {
      // 앞의 두 집과 형편, 성별, 동네가 덜 겹치는 집부터
      const row = homes[kind]
        .split(', ')
        .filter(Boolean)
        .map((v) => v.split(' ').map(Number))
        .map(([z, girl, mom, diff, area]) => ({ seed: z, girl, mom, diff, area }))
        .map((v, k) => [
          // 한 집이 두 가지 사정에 다 맞을 때가 있다. 같은 집을 두 장에 내지 않는다.
          (seen.seed.includes(v.seed) ? 9 : 0) + (seen.diff.includes(v.diff) ? 3 : 0) + (seen.area.includes(v.area) ? 1 : 0) + (seen.girl.filter((g) => g === v.girl).length > 1 ? 2 : 0) + r(kind + k),
          v,
        ])
        .sort((a, b) => a[0] - b[0])[0]?.[1] || { seed: Math.floor(r('seed' + i) * 2 ** 31), girl: i % 2, mom: 1, diff: i, area: presets[i].area }
      for (const k in seen) seen[k].push(row[k])
      const { seed: born, ...rest } = row
      return { kind, seed: born, options: { ...rest, name: givenNames[row.girl][Math.floor(r('name') * 7 + i) % givenNames[row.girl].length] } }
    })
  }
  // 월요일마다 바뀌는 집. 우리나라 시각으로 2026년 12월 21일이 1주째 월요일이다.
  // 여섯 가지 사정을 돌아가며 내고, 마흔여덟 주 뒤에 같은 집이 오면 아이 이름이 달라진다.
  function week(now = Date.now()) {
    const n = Math.max(1, Math.floor((now + 9 * 3600000 - Date.UTC(2026, 11, 21)) / (7 * 86400000)) + 1),
      names = Object.keys(kinds),
      kind = names[(n - 1) % names.length],
      rows = homes[kind].split(', '),
      [seed, girl, mom, diff, area] = rows[Math.floor((n - 1) / names.length) % rows.length].split(' ').map(Number)
    return { n, kind, seed, options: { girl, mom, diff, area, name: givenNames[girl][Math.floor(randomAt(n, 'week/name') * givenNames[girl].length)] } }
  }
  // 한 달씩 굴린다. 다 굴린 집이 카드의 말과 안 맞으면 옆집(다음 씨앗)으로 옮겨 다시 굴린다.
  // 몇 번을 해도 안 맞으면 그 집에 맞는 다른 말을 찾는다. taken 은 옆 카드가 벌써 쓴 말이다.
  // as 가 있으면 벌써 고른 집이다. 이름만 바꿔 그대로 다시 굴린다.
  function grower({ kind, options, seed, as }, taken = () => []) {
    let tries = 0,
      z = null,
      policy = null
    const start = () => {
      z = makeFamily({ ...options, random: false }, (seed + tries * 7919) % 2 ** 31)
      // 전에 본 이야기를 빼고 굴리면 같은 씨앗이 사람마다 다른 집이 된다. 여기서는 비워 두고 다 굴린 뒤에 채운다.
      z.flags.met = []
      z.wish = wants(z)
      z.board = planBoard(z, 'balance')
      issueMonth(z)
      policy = { ...plainPolicy, season: kinds[kind].season(), pick: kinds[kind].pick() }
    }
    return {
      get missed() {
        return tries
      },
      get part() {
        return z ? (z.turn - START) / (from - START) : 0
      },
      step(ms = 14) {
        const until = Date.now() + ms
        do {
          if (!z) start()
          if (z.turn < from) {
            fastForward(z, z.turn + 1, policy)
            continue
          }
          if (as) return { z, kind: as, seed }
          if (plainHome(z)) {
            if (kinds[kind].is(z)) return { z, kind, seed: z.seed }
            const other = tries > 2 && Object.keys(kinds).find((k) => !taken().includes(k) && kinds[k].is(z))
            if (other) return { z, kind: other, seed: z.seed, by: kind }
          }
          tries++
          z = null
        } while (Date.now() < until)
        return null
      },
      grow() {
        for (;;) {
          const r = this.step(1000)
          if (r) return r
        }
      },
    }
  }
  // 같은 씨앗으로 이름만 바꿔 다시 굴린다. 지난 일곱 해의 글에 들어간 이름까지 다 바뀐다.
  const again = (r, options) => ({ kind: r.by || r.kind, seed: r.seed, options, as: r.kind })

  function words(z, kind) {
    const v = kinds[kind],
      lived = (typeof livedOf === 'function' ? livedOf(z) : []).filter((r) => r.name),
      // 가장 최근 것보다 아이가 가장 오래 기억할 것. 안 좋게 끝난 일이 먼저다.
      big = lived.filter((r) => r.how === 'bad').at(-1) || lived.at(-1),
      // 통장이 빈 집은 형편의 이름을 적지 않는다. ‘넉넉한 집’과 마이너스 통장이 나란히 놓이면 헷갈린다.
      home = towns[z.area][0] + (kind === 'broke' ? '에 사는 집' : ' ' + presets[z.family.diff].name),
      // 고등학교에 들어간 뒤에 이사한 집은 학교를 그대로 다닌다.
      far = z.schoolArea !== z.area,
      wish = kind !== 'late' && goalWords(z) ? ` 가고 싶은 대학은 ${be(goalWords(z))}.` : ''
    return {
      name: v.name,
      face: v.face,
      place: v.place,
      who: v.who,
      home,
      facts: v.facts(z),
      lines: [
        [
          '학교',
          tell(
            z,
            (far ? `${towns[z.area][0]}${particle(towns[z.area][0], '으로/로')} 이사했는데 학교는 그대로 {학교}예요.` : `${towns[z.area][0]}에 살고 {학교}에 다녀요.`) + wish,
          ),
        ],
        big && [grades[Math.floor(z.seen[affairs[big.id].open] / 12)], tell(z, `${(typeof visit !== 'undefined' && visit.past(z, big.id)) || `‘${big.name}’ 일을 겪었어요.`} ${big.how === 'good' ? '그때는 잘 넘겼어요.' : big.how === 'moved' ? '이사하면서 끝났어요.' : '끝이 좋지는 않았어요.'}`)],
        ['지금', tell(z, v.now(z))],
      ].filter(Boolean),
    }
  }
  // 앞의 일곱 해는 저절로 흘러간 것이라 결말에서 내가 겪은 일로 세지 않는다. 볼 때마다 새로 만들고 저장하지 않는다.
  function own(z) {
    if (z?.jumped == null || z.short) return z
    const at = z.jumped,
      now = (rows) => (rows || []).filter((r) => (r.turn ?? r.grade * 12 + 11) >= at),
      was = z.before || {},
      part = (now(z.history).length || 1) / Math.max(1, (z.history || []).length),
      // 5.0 전에 시작한 집에는 시작할 때의 숫자가 없다. 지낸 달만큼으로 어림한다.
      less = (all, old) =>
        Object.fromEntries(Object.entries(all || {}).map(([k, v]) => [k, typeof v !== 'number' ? v : z.before ? Math.max(0, v - (old?.[k] || 0)) : Math.round(v * part)])),
      met = Object.fromEntries(Object.entries(z.seen || {}).filter(([, turn]) => turn >= at)),
      mine = ([id]) => affairs[id] && [affairs[id].open, ...affairEnds(affairs[id])].some((k) => met[k] != null),
      // 지금도 이어지는 형편은 남기고, 전에 있던 일의 표시만 뺀다.
      still = /^(debt|rooms|separate|hired|lent|moved|newSchool|parted|partAfter|heard|met)$/
    return {
      ...z,
      short: true,
      history: now(z.history),
      record: now(z.record),
      keepsakes: now(z.keepsakes),
      album: now(z.album),
      log: now(z.log),
      heights: now(z.heights),
      betLog: now(z.betLog),
      passedBy: now(z.passedBy),
      holidayHistory: now(z.holidayHistory),
      residences: [(z.residences || []).filter((r) => r.turn < at).at(-1), ...now(z.residences)].filter(Boolean),
      askLog: (z.askLog || []).filter((r) => r.y * 12 >= at),
      seen: met,
      affairs: Object.fromEntries(Object.entries(z.affairs || {}).filter(mine)),
      costs: less(z.costs, was.costs),
      count: less(z.count, was.count),
      pledges: less({ n: z.pledges || 0 }, { n: was.pledges }).n,
      broken: less({ n: z.broken || 0 }, { n: was.broken }).n,
      known: Object.fromEntries(Object.entries(z.known || {}).filter(([k]) => !was.known?.includes(k))),
      flags: Object.fromEntries(
        Object.entries(z.flags || {})
          .filter(([k, v]) => still.test(k) || !was.flags || !(k in was.flags) || was.flags[k] !== v)
          .map(([k, v]) => [k, k === 'stages' ? now(v) : v]),
      ),
    }
  }
  function settle(z) {
    // 결말에서 이 한 해에 쓴 돈과 겪은 일만 셀 수 있게 지금 숫자를 적어 둔다.
    z.before = {
      costs: { ...z.costs },
      count: { ...z.count },
      pledges: z.pledges || 0,
      broken: z.broken || 0,
      start: { 신뢰: z.신뢰, 부부: z.부부, 스트레스: z.스트레스 },
      known: Object.keys(z.known || {}),
      flags: Object.fromEntries(Object.entries(z.flags).filter(([, v]) => v === null || typeof v !== 'object')),
    }
    // 저절로 붙은 사진에 아이 말이 없으면 그해로 돌아가 다시 고른다. 값은 이미 다 반영됐다.
    if (z.keepsakes.some((r) => !r.line)) {
      const years = z.keepsakes.map((r) => r.grade)
      z.keepsakes = []
      for (const year of years) keepPhoto({ ...z, turn: year * 12 + 11 })
    }
    // 지난 세 달 결과와 ‘지난겨울처럼’은 내가 겪은 계절이 있을 때만 나온다.
    z.since = null
    z.unheard = 0
    z.heardRow = 0
    z.after = []
    // 나는 어떤 부모였나는 내가 고른 것만으로 센다.
    z.style = {}
    for (const v of [...z.due, ...z.queue]) if (v.from) v.from = { ...v.from, say: '', sign: false }
    // 이번 주의 집은 모두에게 똑같아야 해서 이 기기에서 겪은 이야기를 적어 넣지 않는다.
    if (z.weekly) z.flags.met = []
    else if (typeof metStories === 'function') z.flags.met = metStories()
    z.jumped = z.turn
    z.rewind = stamp(z)
    return z
  }
  return { from, kinds, homes, deal, week, grower, again, words, own, settle }
})()
