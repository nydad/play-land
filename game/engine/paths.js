'use strict'
// 친구 넷의 길과 부모 자신의 여덟 해.
//   paths.four(s)              이 집 아이가 초5 때 같이 놀던 넷. 저마다 길 하나(swim, cram …)
//   paths.pal(길, 부터, 까지)    그 길을 가는 친구가 있는 집에서 그 사이에만 오는 이야기와 줄의 조건
//   paths.way(s, 길)            그 친구가 간 쪽('a' 'b'). 이야기에서 고른 것이 정하고, 못 만난 집은 뽑아 둔 쪽
//   paths.road(s, 이야기)       그 친구의 갈림길에서 고른 날 결과 화면에 붙는 한 줄. 갈림길이 아니면 빈 글
//   paths.line(s)              흐르는 줄 하나. 친구 얘기와 내 얘기가 한 해에 두어 번씩 끊기지 않게 부른다
//   paths.tenYears(s, m, tie)  결말의 ‘10년 뒤’. 내가 무엇을 하고 사는지, 아이와 어떤지, 넷이 어디 있는지
// 이 넷은 큰일에서 부딪히는 아이({상대}, {셋째})와 겹치지 않게 이름을 따로 둔다. 신고한 아이가 몇 해 뒤에 자고 가면 말이 안 된다.
// 단짝({친구})은 전학을 가거나 절교하면 다른 아이로 바뀌므로 여기에 넣지 않는다.
const paths = (() => {
  const names = [
    ['규현', '동하', '찬영', '석진', '로운', '인호', '범수', '명우'],
    ['규리', '라희', '은별', '주하', '해인', '아린', '보미', '연우'],
  ]
  // 한 집에 비슷한 아이가 둘 오지 않게 네 묶음에서 하나씩 뽑는다.
  const groups = [['swim', 'dance'], ['cram', 'sci'], ['dad', 'eldest', 'party'], ['tool', 'late', 'move']]
  // 이야기와 줄에서 부르는 이름표
  const tags = { swim: '수영친구', dance: '춤친구', cram: '학원친구', sci: '과학친구', dad: '도시락친구', eldest: '맏이친구', party: '생일친구', tool: '공구친구', late: '지각친구', move: '이사친구' }
  const kinds = groups.flat()
  const storyFor = (kind) => 'r-' + kind
  function four(s) {
    // 앞 회차에서 만난 친구의 길은 뒤로 미룬다.
    const met = s.flags?.met || [],
      rank = (k) => randomAt(s.seed, 'path/' + k) + (met.includes(storyFor(k)) ? 1 : 0)
    return groups.map((g) => g.reduce((a, b) => (rank(b) < rank(a) ? b : a)))
  }
  function nameOf(s, kind) {
    const taken = [s.name, s.elder?.name].filter(Boolean).map((n) => n[0]),
      pool = names[s.family.girl ? 1 : 0].filter((n) => !taken.includes(n[0])),
      from = Math.floor(randomAt(s.seed, 'pals') * pool.length),
      mine = four(s),
      at = mine.indexOf(kind)
    return pool[(from + (at < 0 ? 4 + (kinds.indexOf(kind) % (pool.length - 4)) : at)) % pool.length]
  }
  for (const [kind, tag] of Object.entries(tags)) nameTags[tag] = (s) => calledName(nameOf(s, kind))
  nameTags.짝아버지 = (s) => (s.family.mom ? '시아버지' : '장인어른')
  // 내 고등학교 친구 둘과, 갈라서겠다는 친구의 짝
  nameTags.내친구 = (s) => calledName(s.family.mom ? '수정' : '성호')
  nameTags.다른내친구 = (s) => calledName(s.family.mom ? '영미' : '동철')
  nameTags.내친구짝 = (s) => (s.family.mom ? '남편' : '아내')
  const turnAt = (text) => {
    const [grade, m] = text.split('-')
    return grades.indexOf(grade) * 12 + ((+m + 9) % 12)
  }
  const pal = (kind, from, to, also) => {
    const a = turnAt(from),
      b = turnAt(to)
    return (s) => s.turn >= a && s.turn <= b && four(s).includes(kind) && (!also || !!also(s))
  }
  // 남해에 사는 집에는 ‘이쪽 대학’이 없어서 강릉으로 간 친구는 거기 남는다.
  const way = (s, kind) =>
    kind === 'move' && s.area === 5 ? 'b' : on(s, `pal-${kind}-a`) ? 'a' : on(s, `pal-${kind}-b`) ? 'b' : randomAt(s.seed, 'way/' + kind) < 0.5 ? 'a' : 'b'
  // 그 친구의 갈림길을 이미 봤나. 뒤의 줄은 이걸 보고서야 나온다.
  const after = (s, kind, months = 2) => s.seen?.[storyFor(kind)] != null && s.turn - s.seen[storyFor(kind)] >= months
  // 초등이나 중학교 때 전학을 갔거나 먼 도시로 이사한 집은 넷을 길에서 마주칠 수 없다. 이런 집에는 흐르는 줄이 쉰다.
  const near = (s) => s.flags?.movedFar == null && !(s.flags?.newSchool < 84)
  // 흐르는 줄의 조건. before 는 갈림길을 만나기 전, after 는 만난 뒤, a 와 b 는 그쪽으로 간 뒤다.
  function heard(s, kind, from, to, state) {
    if (s.seen?.['r-class'] == null || !near(s) || !pal(kind, from, to)(s)) return false
    if (state === 'before') return s.seen[storyFor(kind)] == null
    return after(s, kind) && (state === 'after' || way(s, kind) === state)
  }

  // ── 흐르는 줄 ──
  let shelf = null
  const mine = () => (shelf ||= feedLines.map((r, i) => [r, i]).filter(([r]) => r.act === 'pal' || r.act === 'life'))
  const lastOf = (s, ok) => Math.max(-99, ...mine().filter(([r, i]) => ok(r) && s.feed?.[i] != null).map(([, i]) => s.feed[i]))
  // 친구 얘기는 네 달, 내 얘기는 다섯 달을 비우고 부른다. 큰일이 한창이거나 시험 주이거나 조짐이 보이는 동안에는 비킨다.
  function line(s, only) {
    if (year(s) >= 10 || s.hush > 0 || s.omen || affairHeavy(s) || examPhase(s) === 0) return null
    const pals = four(s)
      .map((kind) => [kind, Math.max(lastOf(s, (r) => r.pal === kind), s.seen?.[storyFor(kind)] ?? -99)])
      .sort((a, b) => a[1] - b[1])
    if (s.seen?.['r-class'] != null && s.turn - Math.max(...pals.map(([, t]) => t)) >= 4)
      for (const [kind] of pals) {
        const r = feedLine(s, 'pal', { only: (r) => r.pal === kind && (!only || only(r)) })
        if (r) return r
      }
    if (s.turn - Math.max(START, lastOf(s, (r) => r.act === 'life')) >= 5) return feedLine(s, 'life', only ? { only } : {})
    return null
  }

  // ── 졸업하고 10년 ──
  // 넷이 졸업 때 간 곳(단톡방에 스스로 적는 말)과 10년 뒤
  const ends = {
    swim: {
      a: ['나 물리치료학과. 4년 뒤에 어깨 봐 줄게', '물리치료사가 됐다. 내 허리도 두 달 동안 봐 줬다.'],
      b: ['나 바다에서 인명 구조 해. 놀러 와', '구민 체육센터에서 어린이 수영을 가르친다. 여름에는 바다로 나간다.'],
    },
    dance: {
      a: ['나 무용과 추가 합격! 안 믿김', '동네에서 춤 학원을 한다. 수강생 제일 많은 반이 주부 반이란다.'],
      b: ['나 경영학과. 춤은 노래방에서만', '화장품 회사에 다닌다. 회식 때 춤을 시키면 못 춘다고 한다.'],
    },
    cram: {
      a: ['나 체육 교육과! 배드민턴 치자', '중학교 체육 선생님이다. 수업 끝나면 바로 퇴근한다.'],
      b: ['난 재수. 이번엔 내가 하고 싶어서', '한 해 늦게 대학에 갔고 지금은 도서관 사서다. 조용한 게 좋단다.'],
    },
    sci: {
      a: ['나 공대. 꼴찌에서 중간까지 옴', '연구소에 다닌다. 밤을 새운 날은 {아이}한테 전화해서 졸린다고 한다.'],
      b: ['나 국문과. 과학고 다니던 애 맞음', '고등학교 국어 선생님이다. 시험지에 별을 많이 그려 준단다.'],
    },
    dad: {
      a: ['나 소방관 시험. 아빠가 도시락 싸 준대', '소방관이다. 비번인 날에는 아직도 아빠와 둘이 밥을 먹는다.'],
      b: ['나 아빠 세탁소에서 일해. 옷 가져와', '아빠 세탁소를 물려받았다. 우리 집 겨울 이불은 다 거기로 간다.'],
    },
    eldest: {
      a: ['나 유아 교육과. 애 보기 14년 차', '유치원 선생님이다. 막냇동생 등록금도 보탰다고 한다.'],
      b: ['나 세무 회계과. 동생 용돈은 내가 줌', '세무사 사무실에 다닌다. 5월마다 {아이} 세금 신고를 봐 준다.'],
    },
    party: {
      a: ['나 간호학과! 장학금도 받았어', '큰 병원 간호사다. 밤 근무가 끝나면 아침에 냉면을 먹는단다.'],
      b: ['나 취직! 초5 때 생일잔치 한 뷔페야', '호텔 뷔페의 조장이 됐다. {아이}이/가 가면 제일 좋은 자리를 준다.'],
    },
    tool: {
      a: ['난 회사 다녀. 엘리베이터 네 대 고침', '엘리베이터를 고친다. 동생 둘을 거느린 조장이고 집도 제일 먼저 샀다.'],
      b: ['나 기계공학과. 이제 돈 내고 뜯는다', '자동차 회사에서 브레이크를 만든다. 우리 집 선풍기도 아직 봐 준다.'],
    },
    late: {
      a: ['나 대학 붙음. 1교시는 다 뺄 거야', '빵집 새벽 조에서 일한다. 날마다 지각하던 애가 네 시에 출근한다.'],
      b: ['나 조선소. 출근 버스가 여섯 시래', '조선소에서 용접을 한다. 배에 이름을 못 새기게 한다고 아쉬워한다.'],
    },
    move: {
      a: ['나 그쪽으로 대학 가! 이제 자주 봐', '우리 동네에서 회사에 다닌다. {아이}보다 우리 집에 더 자주 온다.'],
      b: ['난 강릉. 해양경찰 시험 볼 거야', '강릉에서 해양경찰로 일한다. 겨울마다 오징어를 한 상자 보낸다.'],
    },
  }
  // 갈림길에서 내가 한 말을 기억하는 친구가 단톡방에 적는 말. 보기 차례대로 셋이다. 간 곳은 위의 ends 와 같다.
  const said = {
    swim: [
      '나 물리치료학과. 화요일마다 밥 준 너네 {나} 허리부터 봐 준다고 전해 줘',
      '나 바다에서 인명 구조 해. 너네 {나}이/가 알려 준 학원에서 분수부터 다시 배운 덕',
      '나 바다에서 인명 구조 해. 그때 같이 공부는 못 했지만 여름에 놀러 와',
    ],
    dance: [
      '나 무용과 추가 합격! 그날 너랑 떡볶이 먹고 다시 추고 싶어졌어',
      '나 경영학과. 네가 보낸 네 줄짜리 문자 아직 안 지웠어',
      '나 경영학과. 연습생 그만뒀을 때 너한테 연락이 안 와서 좀 서운했다',
    ],
    cram: [
      '나 체육 교육과! 그때 우리 엄마가 한 달 안 깨운 덕에 살았어',
      '난 재수. 이번엔 내가 하고 싶어서. 그때 우리 엄마한테 안 일러 줘서 고마웠어',
      '나 체육 교육과! 너네 {나}이/가 준 용돈으로 친 배드민턴이 시작이야',
    ],
    sci: [
      '나 공대. 너네 집 닭볶음탕 먹고 학교로 돌아가길 잘했어',
      '나 국문과. 너네 {나}이/가 전학 가는 방법 안 알려 줬으면 큰일 날 뻔',
      '나 공대. 그때 우리 엄마 얘기 다 들어 준 사람이 너네 {나}라며. 고맙다',
    ],
    dad: [
      '나 소방관 시험. 실수로 두 개 쌌다는 김밥, 거짓말인 거 다 알고 먹었어',
      '나 소방관 시험. 너네 집에서 배운 김밥은 이제 우리 아빠보다 내가 잘 싸',
      '나 아빠 세탁소에서 일해. 편의점 김밥 나눠 먹던 날 생각난다',
    ],
    eldest: [
      '나 유아 교육과. 너네 {나}이/가 동생들 봐 준 날 그 영화, 제목도 기억나',
      '나 유아 교육과. 다섯이 만화 영화 본 얘기를 우리 막내는 아직도 해',
      '나 세무 회계과. 그날 못 본 영화는 내가 쏠게. 이번엔 동생들 안 데려가',
    ],
    party: [
      '나 간호학과! 장학금도 받았어. 내 책상 서랍은 아직도 뻑뻑해?',
      '나 간호학과! 우리 엄마는 그때 너네 {나}이/가 준 봉투 얘기를 아직도 해',
      '나 취직! 초5 때 생일잔치 한 뷔페야. 이번엔 너네 {나}도 그냥 가지 말고 들어오시라고 해',
    ],
    tool: [
      '난 회사 다녀. 너네 {나}이/가 우리 아빠한테 전화해 준 덕이야',
      '난 회사 다녀. 너네 집 선풍기 다음으로 엘리베이터 네 대 고침',
      '나 기계공학과. 특성화고 못 간 건 아직도 좀 아까워',
    ],
    late: [
      '나 대학 붙음. 너네 {나}이/가 날짜 안 알려 줬으면 검정고시도 놓칠 뻔했어',
      '나 조선소 취직. 너네 {나}이/가 사 준 편의점 도시락, 월급 타면 갚을게',
      '나 대학 붙음. 문제집 같이 사러 가 줘서 고맙고 그날 40분 늦은 건 미안',
    ],
    move: [
      '나 그쪽으로 대학 가! 이번에는 일주일 말고 4년이야',
      '난 강릉. 해양경찰 시험 볼 거야. 또 혼자 버스 타고 와',
      '난 강릉. 해양경찰 시험 볼 거야. 다음엔 2박 3일 말고 오래 있다 가',
    ],
  }
  const chosen = (s, kind) => [1, 2, 3].find((n) => on(s, `pal-${kind}-${n}`))
  // 남해에 사는 집처럼 고른 쪽으로 못 간 친구는 간 곳만 적는다.
  const told = (s, kind) => {
    const n = chosen(s, kind)
    return n && on(s, `pal-${kind}-${way(s, kind)}`) ? said[kind][n - 1] : ends[kind][way(s, kind)][0]
  }
  const chat = (s) => four(s).map((kind) => [`{${tags[kind]}}`, told(s, kind)])
  // 고른 날에는 무엇이 달라지는지 알려 준다. 어디로 가는지는 미리 말하지 않는다.
  const road = (s, id) => {
    const kind = kinds.find((k) => storyFor(k) === id)
    return kind ? tell(s, `이날 고른 말로 {${tags[kind]}}이/가 갈 길이 달라진다. 어디로 갔는지는 고3 겨울에 듣는다.`) : ''
  }
  // 내가 고르라고 세우는 갈림길. 이 이야기들은 다른 이야기의 자리를 안 가져간다(calendar.js 의 pathSeats).
  const roads = new Set([...kinds.map(storyFor), 'r-stall', 'r-run', 'r-race'])

  // 그동안 고른 계절의 할 일 가운데 이 몫이 얼마나 되나
  const share = (s, role) => (s.history || []).filter((h) => h.role === role).length / Math.max(1, (s.history || []).length)
  const picked = (s, id) => s.seen?.[id] != null
  // 앞의 것일수록 이 집에서만 있던 일이다. 맞는 것 가운데 맨 위의 하나를 쓴다.
  const works = [
    [(s) => on(s, 'r-shop'), '토요일마다 빵을 배우던 내가 시장 끝에 네 평짜리 빵집을 한다. 새벽 다섯 시에 문을 열고 식빵은 열 시면 다 나간다. 박 부장이 정년을 하고 단골이 됐다.'],
    [(s) => on(s, 'r-shop-later'), '회사를 정년까지 다니고 나서 빵집을 냈다. {아이}이/가 고3이던 봄에 미뤄 둔 그 가게다. 자리는 그때보다 비싸졌고 내 허리도 전 같지 않아서 일주일에 4일만 연다.'],
    [(s) => on(s, 'r-stall'), '나는 회사 정년이 2년 남았다. 토요일에는 아직 장터에 빵을 들고 나간다. 가게를 낼까 하다가 접었는데, 지금도 빈 가게를 보면 전화번호를 찍어 온다.'],
    [(s) => on(s, 'r-bread'), '나는 회사 정년이 2년 남았다. 토요일마다 배운 빵은 식구들 생일에만 굽는다. 회사 사람들 케이크도 몇 번 해 줬는데 값을 받아 본 적은 없다.'],
    [(s) => on(s, 'r-branch'), '나는 회사 정년이 2년 남았다. 월요일마다 지사에 내려가 자던 2년 덕분에 본부장까지 했다. 그때 못 본 {아이}의 월요일들은 {짝}한테 들어서 안다.'],
    [(s) => on(s, 'raise'), '팀장을 오래 하다가 작년에 자리를 후배한테 넘겼다. 이제 화요일과 목요일에도 여섯 시에 퇴근한다. 막상 일찍 들어오니 할 일이 없어서 화분을 열한 개로 늘렸다.'],
    [(s) => share(s, 'info') >= 0.3, '회사는 정년까지 1년 남았다. 입시 설명회를 하도 다녀서 요즘도 회사 후배들이 애 학교 얘기를 물어본다. 다 옛날얘기라고 해도 점심을 사 준다.'],
    [(s) => share(s, 'work') >= 0.34, '남들이 안 하는 야근을 도맡은 덕에 회사에 오래 남았다. 정년까지 1년이다. 퇴근이 빨라진 뒤로는 저녁에 뭘 해야 할지 몰라서 집 앞 마트를 돈다.'],
    [(s) => share(s, 'us') >= 0.3 && !on(s, 'separate'), '나는 회사 정년이 2년 남았다. 금요일에는 {짝}과/와 시외버스를 타고 아무 데나 내린다. 지난달에는 옥천에서 묵밥을 먹고 왔다.'],
    [(s) => on(s, 'jobless') || picked(s, 'f-threepm'), '{짝}이/가 희망퇴직을 한 뒤로 나 혼자 회사에 남아 끝까지 버텼다. 이제 정년이 1년 남았다. {짝}은/는 도서관에서 책 정리하는 일을 한다.'],
    [(s) => share(s, 'near') >= 0.45, '나는 회사 정년이 2년 남았다. 학원 앞에서 {아이}을/를 기다리던 저녁이 통째로 비어서, 요즘은 그 시간에 동네 도서관에서 문을 닫을 때까지 잡지를 본다.'],
    [() => true, '아직 같은 회사에 다닌다. 정년이 2년 남았다. 박 부장이 나간 자리에 앉아 보니 왜 그렇게 한숨을 쉬었는지 알겠다.'],
  ]
  const bodies = [
    [(s) => on(s, 'r-race'), '10km 대회에는 해마다 나간다. 기록은 늦어지는데 {아이}이/가 결승선에서 찍어 준 사진은 늘었다.'],
    [(s) => on(s, 'r-run'), '저녁마다 동네를 걷는 버릇이 아직 있다. 의사 선생님이 혈압약을 반으로 줄여 줬다.'],
    [(s) => on(s, 'r-trip'), '고등학교 친구들과는 봄마다 여행을 간다. 이제는 다들 약봉지부터 꺼내 놓고 밥을 먹는다.'],
    [(s) => on(s, 'r-trip-lost'), '고등학교 친구들 모임은 두 번 빠진 뒤로 연락이 끊겼다. 작년에 한 명한테 문자를 보냈는데 답이 왔다. 다음 달에 만난다.'],
    [(s) => s.체력 < 40, '무릎은 결국 주사를 맞는다. 계단을 내려갈 때 난간을 잡는데, {아이}이/가 보면 걱정할까 봐 뒤에서 걷는다.'],
  ]
  // 결말의 ‘몇 년 뒤’ 글과 이어지게 끝 이름(tie)마다 하나씩 적는다.
  const bonds = {
    home: '{아이}은/는 이제 금요일마다는 못 온다. 대신 올 때 고기를 사 온다. 굽는 것도 {아이}이/가 한다.',
    listener: '이제는 {아이}이/가 운전하고 내가 뒷자리에 탄다. 힘든 얘기는 요즘도 차에서 한다. 듣다가 내가 먼저 존다.',
    table: '{아이}은/는 일이 자리를 잡고 나서도 일요일이면 온다. 갈비찜 간은 이제 {아이}이/가 본다. 내가 하면 짜단다.',
    couple: '{아이}은/는 우리한테 전화하기 전에 문자로 먼저 묻는다. 둘이 놀러 나가고 없을 때가 많아서 그렇단다.',
    separate: '{아이}은/는 여전히 한 달에 한 번 온다. 달라진 건 자고 간다는 거다. 아침에 북엇국을 끓여 주면 두 그릇을 먹는다.',
    debt: '빚은 3년 전에 다 갚았다. 마지막 달에 {아이}이/가 밥을 샀다. 그 집 메뉴판을 보고 나는 두 번이나 다른 데로 가자고 했다.',
    breath: '{아이}은/는 회사가 힘들면 아직도 우리 집에 자러 온다. 와서 열 시간씩 자고 간다. 이불은 일부러 안 바꾼다.',
    comeback: '집을 나갔던 날 얘기를 {아이}이/가 작년에 먼저 꺼냈다. 그날 놀이터 미끄럼틀 밑에 있었단다. 우리가 두 번 지나갔다고 한다.',
    twohomes: '{아이}은/는 이달에는 나한테, 다음 달에는 {짝}한테 간다. {짝}이/가 아팠을 때는 셋이 병원에서 만나 같이 밥을 먹었다.',
    sameroof: '{아이}은/는 전화하면 나한테 한 번, {짝}한테 한 번 따로 한다. 같은 집에 있는데도 그런다. 그 얘기를 하면서 {짝}과/와 오랜만에 웃었다.',
    myside: '{아이}이/가 결혼할 사람 얘기를 나한테 먼저 했다. {짝}한테도 직접 말하라고 했더니 두 달이 걸렸다.',
    uneven: '{아이}은/는 아직도 {짝}한테 먼저 전화한다. 그래도 요즘은 끊기 전에 나를 바꿔 달라고 한다. 5분쯤 얘기한다.',
    repair: '{아이}과/와 하는 일요일 통화가 이제 20분을 넘긴다. 성적 얘기 말고 뭘 물어야 하는지 배우는 데 몇 년이 걸렸다.',
    quiet: '{아이}이/가 재작년에 처음으로 안 괜찮다고 전화했다. 버스를 타고 가서 옆에 앉아 있다가 왔다. 그 뒤로는 가끔 먼저 말한다.',
    trophy: '{아이}은/는 명절에 하루 왔다 간다. 답장은 여전히 짧다. 작년 생일에 보낸 미역국 사진에는 “맛있겠다”라고 왔다.',
    distance: '{아이}은/는 2년째 설에 안 왔다. 사는 데는 {친구}한테 들어서 안다. 반찬을 부치면 통은 깨끗이 씻겨서 돌아온다.',
  }
  const first = (s, list) => list.find(([ok]) => ok(s))?.[1] || ''
  function tenYears(s, m, tie) {
    // 따로 사는 집에서는 {짝}과 다니는 글을 쓰지 않는다.
    const alone = tie === 'twohomes' || on(s, 'separate'),
      work = first(s, alone ? works.filter(([, t]) => !t.includes('{짝}')) : works)
    return {
      me: tell(s, work),
      body: tell(s, first(s, bodies)),
      kid: tell(s, bonds[tie] || bonds.repair),
      pals: four(s).map((kind) => [nameOf(s, kind), tell(s, ends[kind][way(s, kind)][1])]),
    }
  }
  return { four, pal, heard, way, after, near, line, chat, road, roads, said, share, tenYears, nameOf, tags, kinds, ends, works, bodies, bonds }
})()
