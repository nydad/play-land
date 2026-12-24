'use strict'
// 앞 회차에서 무엇을 물려받는지. 졸업 기록 한 권(endings.js 의 epilogue)만 보고 다음 집을 만든다.
//   heirOf(r)              s.elder 에 들어갈 앞 회차의 아이. 이어 갈 수 없는 기록이면 null
//   heir.kindOf(r)         다음 회차의 꼴. second 둘째를 키운다, next 그 아이가 부모가 된다. 둘을 번갈아 한다
//   heir.family(r, 고른 것)  이어받은 새 집. 고른 것은 { name, girl }
//   heir.inherit(s)        갓 만든 집에 물려받은 것을 얹는다. startFamily 가 부른다
//   heir.month(s)          달이 바뀔 때 부른다. 첫째한테 보내던 돈이 끝난 달에 종이 한 장을 띄운다
//   heir.check(e)          넣은 저장에 든 elder 가 쓸 만하면 그대로, 아니면 null
//   heir.upkeep(s)         첫째한테 다달이 보내는 돈(만 원). 둘째를 키우는 집에서만 든다
// 저장 칸은 읽지 않는다. 어느 기록을 이을지는 화면(relay.js)이 정한다.
// 물려받는 값은 elder.left 에 다 들어 있다. 그래서 같은 집을 다시 시작해도(books.js returnTo) 처음과 똑같이 시작한다.
const { heirOf, heir } = (() => {
  // 결말의 제목이 일의 이름이 아니라 한때의 장면인 것들. 여기 없으면 제목이 곧 하는 일이다(careers.js).
  const jobs = {
    '두 해 늦게 한 취직': '회사원',
    '구독자 십만 명이 된 날': '영상 만드는 사람',
    '퇴근하고 배우는 목공': '회사원',
    '아이들한테 공 가르치는 일': '회사원',
    '직접 만든 기계': '기계 만드는 사람',
    '첫 월급으로 산 소고기': '공사 현장에서 하는 일',
    '주말에만 여는 가게': '가게 주인',
    '친구랑 같이 빌린 가게': '가게 주인',
    '정류장 앞 가게 사장': '정류장 앞 가게 사장',
    '공사 현장에서 하는 일': '공사 현장에서 하는 일',
    '전공과 상관없는 회사': '회사원',
    '퇴근하고 가는 대학': '회사원',
    '세 번째로 들어간 회사': '엘리베이터 고치는 회사',
    '멈춘 기계 고치러 다니는 일': '멈춘 기계 고치러 다니는 일',
  }
  const jobTitles = new Set(Object.values(workingLives).flatMap((list) => list.map(([title]) => title)))
  const jobOf = (r) => jobs[r.headline] || (jobTitles.has(r.headline) ? r.headline : '회사원')
  // 기록에는 화면에 보이는 이름(endings.js 의 wayText)이 남는다. 이야기에서 쓰는 이름으로 되돌린다.
  const wayOf = {
    '직접 나서기': '나서기',
    밀어붙이기: '밀기',
    '쉬게 하기': '쉬게',
    '돈으로 풀기': '돈',
    '같이 하기': '함께',
    '약속 정하기': '규칙',
    웃기기: '웃기',
    물어보기: '묻기',
    알아보기: '정보',
  }
  const styleOf = (r) => {
    const name = r.style?.top?.[0]?.[0] || ''
    return wayOf[name] || (Object.hasOwn(tastes, name) ? name : '')
  }
  const kindOf = (r) => (!r?.origin?.family || !Number.isFinite(r.origin.seed) ? '' : r.origin.elder?.kind === 'second' ? 'next' : 'second')
  // 졸업한 아이의 성격. 예전 기록에는 없어서 그 집의 씨앗으로 다시 만든다.
  const bornAs = (r) => (r.temper && r.affinity != null ? r : makeFamily({ ...r.origin.family, random: false, area: r.origin.area }, r.origin.seed))
  const made = (r) => r.made ?? r.id >= 0
  const whole = (v, or) => (Number.isFinite(v) ? Math.round(v) : or)

  // 의사 집안이 다시 넉넉해지고, 빚으로 졸업한 아이가 빠듯하게 시작한다. 나머지는 맞벌이다.
  const richMajors = ['의예과', '치의예과', '한의예과', '약학과', '반도체공학']
  function meansOf(r) {
    const major = colleges[r.id]?.major
    if (made(r) && richMajors.includes(major)) return 0
    if (r.loan >= 400 || (!made(r) && !r.hired) || ['가게 주인', '공사 현장에서 하는 일'].includes(jobOf(r))) return 2
    return 1
  }

  // 둘째가 물려받는 살림. 첫째 때 모은 것이 많아도 처음 돈의 1.6배까지만 받아서 처음 집보다 쉬워지지 않게 하고,
  // 통장이 빈 집은 적금을 깨서 처음 집과 비슷하게 채운다. 첫째 때 돈을 다 쓴 집이 많고 첫째한테 보내는 돈도 있어서,
  // 덜 채우면 똑같이 키워도 마이너스인 달이 처음 집의 두 배가 된다.
  const debtMost = [200, 200, 150],
    keep = [24, 16, 8],
    fill = [1, 1, 0.9]
  function leftFor(r) {
    const { diff } = r.origin.family,
      { bank, area: usual } = presets[diff],
      area = towns[r.origin.area] ? r.origin.area : usual,
      had = whole(r.money?.cash, Math.round(bank * 0.6)),
      cash = limit(had, 0, Math.round(bank * 1.6)),
      saved = Math.max(0, Math.round(bank * fill[diff]) - cash),
      // 첫 등록금으로 빌린 돈은 첫째가 벌어서 갚는다.
      owed = Math.max(0, whole(r.money?.debt, 0) - whole(r.loan, 0)),
      debt = Math.min(owed, debtMost[diff]),
      deposit = towns[area][1],
      before = whole(r.metrics?.bond, 55),
      parted = !!r.apart || r.tie === 'twohomes'
    return {
      cash: cash + saved,
      saved,
      debt,
      // 빚이 너무 많으면 나머지는 할머니가 갚아 주신다.
      gift: owed - debt,
      deposit,
      lent: limit(whole(r.money?.lent, Math.max(0, deposit - towns[usual][1])), 0, deposit),
      // 멀어진 채로 졸업한 부부도 조금은 가까워져서 시작한다. 그대로 물려받으면 첫 달부터 갈라설 얘기가 나온다.
      bond: parted ? 40 : limit(Math.round(42 + before * 0.4), 44, 74),
      before,
      parted,
      // 첫째 학원비를 많이 쓴 집일수록 그동안 둘째를 덜 봤다.
      trust: 62 - limit(Math.round(whole(r.money?.lessons, 3000) / 1300), 0, 6),
      info: 8 + limit(Math.round(whole(r.info, 50) / 7), 0, 12),
      // 첫째한테 보내는 용돈과 방값. 바로 취직한 아이한테는 안 보낸다.
      cost: r.hired ? 0 : made(r) ? keep[diff] : Math.round(keep[diff] * 0.6),
    }
  }

  function heirOf(r) {
    const kind = kindOf(r)
    if (!kind) return null
    const { origin } = r,
      born = bornAs(r),
      temper = { ...born.temper },
      last = r.keepsakes?.at(-1),
      college = made(r) ? String(r.title || '').replace(/ 입학$/, '') : ''
    return {
      kind,
      name: origin.name || '우리 아이',
      girl: +!!origin.family.girl,
      mom: +!!origin.family.mom,
      tie: endings[r.tie] ? r.tie : 'repair',
      far: endingBook.far(r),
      college,
      major: made(r) ? colleges[r.id]?.major || college.split(' ').at(-1) : '',
      hired: !!r.hired,
      // 초5 첫날 ‘부모님이 바라는 장래 희망’ 칸에 쓴 말
      hope: r.hope || '',
      job: jobOf(r),
      area: towns[origin.area] ? origin.area : presets[origin.family.diff].area,
      style: styleOf(r),
      // 성향마다 어느 쪽 아이였는지. natureWords[key][natures[key]] 가 그 이름이다.
      natures: Object.fromEntries(natures.map((n) => [n.key, +n.is({ temper, affinity: born.affinity })])),
      temper,
      // 초5 첫날 신발을 나란히 벗어 놓은 아이였는지. 처음 집의 아이는 누구나 한 짝을 날린다(relay.js 의 첫날).
      tidy: !!origin.elder && !!temper.order,
      photo: last ? { turn: last.turn, title: last.title, place: last.place, who: last.who, face: last.face, line: last.line || '' } : null,
      runId: r.runId || '',
      round: r.round || 1,
      // 고3 한 해만 키운 집이면 어디서부터였는지
      from: origin.rewind || '',
      // 재수한 해까지 치면 아홉 살 터울이다.
      gap: r.years?.some((y) => y.label === '재수') ? 9 : 8,
      // 앞 회차가 둘째를 키운 집이었으면 그 위의 첫째. 다음 세대의 이모나 삼촌이다.
      // 네 번째 집처럼 다시 둘째를 키우는 집에서는 origin.elder 가 나 자신이다. 형제로 적으면 안 된다.
      sib: kind === 'next' ? { name: origin.elder.name, girl: +!!origin.elder.girl } : null,
      own: kind === 'second' ? origin.elder?.name || '' : '',
      diff: kind === 'next' ? meansOf(r) : origin.family.diff,
      left: kind === 'second' ? leftFor(r) : null,
    }
  }

  // 둘째는 첫째와 다른 아이여야 한다. 같은 답이 또 통하면 두 번째 판이 확인하는 일이 된다.
  // 다음 세대는 부모를 닮되 똑같지는 않다.
  const unlike = (a, b) => Object.keys(a).filter((k) => a[k] !== b[k]).length
  function seedOf(r, elder, girl) {
    const from = Math.floor(randomAt(r.origin.seed, 'heir/' + elder.runId + elder.kind + girl) * 2 ** 30),
      fits = elder.kind === 'second' ? (n) => n >= 4 : (n) => n > 1 && n < 4
    for (let i = 0; i < 400; i++) {
      const seed = from + i * 7919,
        z = makeFamily({ girl, mom: 1, diff: elder.diff }, seed)
      if (fits(unlike(z.temper, elder.temper)) && (elder.kind === 'next' || z.affinity !== elder.natures.love)) return seed
    }
    return from
  }
  // 이름을 안 지으면 첫째와 다른 이름을 하나 고른다.
  function nameFor(r, girl, i = 0) {
    const elder = heirOf(r),
      taken = [elder?.name, elder?.sib?.name, elder?.own],
      names = givenNames[girl].filter((n) => !taken.includes(n) && !taken.some((t) => t?.[0] === n[0]))
    return names[(Math.floor(randomAt(r.origin.seed, 'heir/name' + girl) * names.length) + i) % names.length]
  }
  function plan(r, { name = '', girl = 1 } = {}) {
    const elder = heirOf(r)
    if (!elder) return null
    girl = +!!girl
    return {
      seed: seedOf(r, elder, girl),
      options: {
        girl,
        mom: elder.kind === 'next' ? elder.girl : elder.mom,
        diff: elder.diff,
        area: elder.kind === 'next' ? homeOf(elder, r.origin.seed) : elder.area,
        name: name || nameFor(r, girl),
        elder,
      },
    }
  }
  // 어른이 된 아이는 자란 동네에 다시 산다. 다달이 드는 돈이 형편에 버거운 동네면 더 싼 데서 시작한다.
  // 맞벌이는 중계동과 은평구 가운데 하나다. 늘 은평구로 가면 3회차 집이 다 똑같아 보인다.
  const rentMost = [220, 130, 110]
  const homeOf = (elder, seed) =>
    towns[elder.area][2] <= rentMost[elder.diff] ? elder.area : elder.diff === 1 && randomAt(seed, 'heir/town') < 0.5 ? towns.findIndex((v) => v[0] === '중계동') : presets[elder.diff].area
  function family(r, chosen) {
    const p = plan(r, chosen)
    return p && startFamily(p.options, p.seed)
  }

  function inherit(s) {
    const left = s.elder?.left
    if (!left) return s
    s.현금 = left.cash
    s.debt = left.debt
    s.보증금 = left.deposit - left.lent
    if (left.lent) s.flags.lent = left.lent
    else delete s.flags.lent
    s.부부 = left.bond
    s.신뢰 = left.trust
    s.정보 = left.info
    return s
  }
  // 첫째가 대학 4년을 마치는 중2 겨울까지. 아들은 군대에 다녀와서 한 해 늦고, 가 있는 동안에는 안 보낸다(stories-n.js 의 bigArmy).
  // 대학에 안 간 아이한테는 일자리를 구할 때까지 1년만 보낸다.
  const upkeepEnds = (s) => (!s.elder?.college ? 36 : s.elder.girl ? 72 : 84)
  const upkeep = (s) => (elderKid(s) && s.turn < upkeepEnds(s) && !on(s, 'bigArmy') ? s.elder.left?.cost || 0 : 0)
  // 다 보낸 달에 알린다. 말없이 통장만 달라지면 왜 살 만해졌는지 모른다. course.js 가 달을 넘길 때마다 부른다.
  function month(s) {
    if (!elderKid(s) || !s.elder.left?.cost || s.turn !== upkeepEnds(s)) return
    ;(s.papers ||= []).push({
      kind: 'note',
      title: tell(s, s.elder.college ? '{첫째}이/가 대학을 졸업했다' : '{첫째}이/가 일자리를 구했다'),
      text: tell(s, `이번 달부터 {첫째}한테 돈을 안 보낸다. 다달이 ${s.elder.left.cost}만 원이 통장에 남는다.`),
    })
  }
  // 남이 준 저장에서 온 것일 수 있다. 셈과 글에 쓰는 칸이 다 제 꼴일 때만 쓴다(keepsafe.js).
  function check(e) {
    const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi,
      word = (v) => typeof v === 'string'
    if (!e || typeof e !== 'object' || !['second', 'next'].includes(e.kind) || !word(e.name) || !e.name) return null
    const ok =
      Object.hasOwn(endings, e.tie) &&
      ['college', 'major', 'job', 'style', 'runId', 'hope', 'from'].every((k) => word(e[k] ?? '')) &&
      Number.isInteger(e.area) && !!towns[e.area] &&
      Number.isInteger(e.diff) && !!presets[e.diff] &&
      num(e.gap, 1, 20) &&
      !!e.temper && !!e.natures && natures.every((n) => !!natureWords[n.key][e.natures[n.key]]) &&
      (!e.sib || word(e.sib.name)) &&
      (e.kind === 'next'
        ? e.left == null
        : !!e.left && ['cash', 'debt', 'deposit', 'lent', 'saved', 'gift', 'cost'].every((k) => num(e.left[k], 0, 1e5)) && ['bond', 'trust', 'info'].every((k) => num(e.left[k], 0, 100)))
    return ok ? { ...e, sib: e.kind === 'next' ? e.sib || null : null, own: word(e.own) ? e.own : '', girl: +!!e.girl, mom: +!!e.mom } : null
  }
  return { heirOf, heir: { kindOf, plan, family, inherit, upkeep, month, nameFor, check } }
})()
