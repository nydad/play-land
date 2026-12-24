'use strict'
// 고등학교 입시. 어느 학교에 마음이 가고, 얼마나 가까워졌고, 원서를 내면 붙는지, 들어가면 세 해가 어떻게 달라지는지를 여기서만 셈한다.
//
// 갈래(kind)는 여섯이다.
//   sci 영재학교와 과학고 · lang 외고 · jasa 자사고 · art 예고와 체고 · work 마이스터고와 특성화고 · local 추첨으로 가는 일반고
// 원서(key)는 학교마다 따로 센다. gift 은하수영재학교 · sci 새벽별과학고 · lang · jasa · art · work 한결공고 · job 너른들공고
//
// 상태는 s.high 한 칸에 모은다(base.js).
//   want 아이 마음 · hope 부모가 바라는 갈래 · aim 냉장고에 붙은 목표 · from 붙인 달 · prep 준비 0~2
//   log  [달, 붙을 확률, 자르기 전 값] 세 달마다 하나
//   sent { key: { turn, in: null | true | false, gone, edge, more } }. gone 은 접은 원서, edge 는 낸 날의 실력, more 는 그날 일로 더하거나 뺀 확률
//   fee  다달이 나가는 돈 · low 너른들공고면 true · left 일반고로 옮긴 [달, 전에 다닌 갈래]
//
// 이야기의 보기는 high 에 낱말을 적어 여기를 부른다(highDo). fx 나 flag 와 함께 적어도 된다.
//   'aim:want' 아이가 말한 곳을 붙인다 · 'aim:next' 부모가 다른 곳을 말한다 · 'aim:best' 지금 가장 가까운 다른 곳으로 바꾼다
//   'aim:local' 접고 일반고로 · 'aim:off' 목표를 뗀다 · 'aim:sci' 갈래를 바로 적어도 된다(둘이 같이 정한 것으로 친다)
//   'prep+1' 'prep+0.5' 준비 · 'send:gift' 원서를 낸다 · 'drop:jasa' 접는다 · 'more:art-0.03' 그 원서의 확률을 조금 움직인다
//   'enter' 붙은 학교에 들어간다 · 'leave' 일반고로 옮긴다 · 'hired' 회사에 뽑혔다 · 'paper+1' 대학 서류에 남는 연구
const highNames = {
  gift: '은하수영재학교',
  sci: '새벽별과학고',
  lang: '물빛외고',
  jasa: '별마루고',
  art: '노을예고',
  work: '한결공고',
  job: '너른들공고',
  local: '동네 일반고',
}
// 처음 나올 때 붙이는 한마디 풀이
const highAbout = {
  gift: '영재학교: 수학과 과학을 대학생처럼 연구하며 배우는 학교예요. 전국에서 뽑고 다 같이 기숙사에 살아요.',
  sci: '과학고: 수학과 과학을 많이 배우는 학교예요. 우리 시·도에 사는 아이만 뽑아요.',
  lang: '외고: 외국어 하나를 정해 놓고 많이 배우는 학교예요.',
  jasa: '자사고: 등록금을 비싸게 받고, 무엇을 얼마나 가르칠지 학교가 정하는 곳이에요. 별마루고는 전국에서 뽑아요.',
  art: '예고: 그림이나 음악을 전공으로 배우는 학교예요.',
  // 체육 하는 아이가 보는 학교
  sport: '체고: 운동을 전공으로 배우는 학교예요.',
  work: '마이스터고: 기술을 배워서 졸업하면 바로 취업하는 학교예요.',
  job: '특성화고: 기술을 배우는 학교예요. 졸업하면 취업해도 되고 대학에 가도 돼요.',
  local: '일반고: 시험 없이 추첨으로 정해지는 보통 고등학교예요.',
}
// 학교마다 다른 세 해. 과목은 국어 수학 영어 사회 과학 표현, 계열은 인문 자연 의약 예술 차례다.
//   gap 다들 잘해서 성적이 밀리는 점수 · power 배우는 힘 · doc 대학 서류에서 쳐 주는 점수 · stage 실기 전형에서 쳐 주는 점수
//   fee 다달이 나가는 돈 · first 들어갈 때 한 번 내는 돈 · commute 통학(분). 기숙사 학교는 0 · last 일반고로 옮길 수 있는 마지막 달
const highs = {
  local: { name: highNames.local, also: '', gap: [0, 0, 0, 0, 0], power: [1, 1, 1, 1, 1, 1], doc: [0, 0, 0, 0], stage: 0, fee: 0, first: 0, commute: 12, dorm: false, last: null },
  jasa: { name: highNames.jasa, also: '', gap: [4, 4, 4, 4, 4], power: [1.12, 1.12, 1.12, 1.12, 1.12, 1], doc: [2, 2, 2, 0], stage: 0, fee: 70, first: 60, commute: 48, dorm: false, last: 113 },
  sci: { name: highNames.sci, also: highNames.gift, gap: [5, 13, 5, 4, 13], power: [0.75, 1.25, 0.75, 0.75, 1.25, 1], doc: [-2, 8, -9, 0], stage: 0, fee: 45, first: 60, commute: 0, dorm: true, last: 101 },
  lang: { name: highNames.lang, also: '', gap: [4, 2, 9, 3, 1], power: [1.12, 1, 1.25, 1.1, 0.92, 1], doc: [7, -2, -2, 0], stage: 0, fee: 70, first: 80, commute: 48, dorm: false, last: 101 },
  art: { name: highNames.art, also: '노을체고', gap: [0, -2, 0, 0, -2], power: [0.95, 0.9, 0.95, 0.95, 0.9, 1.3], doc: [0, -3, -3, 2], stage: 5, fee: 65, first: 80, commute: 48, dorm: false, last: 101 },
  work: { name: highNames.work, also: highNames.job, gap: [-3, -3, -3, -3, -3], power: [0.7, 0.7, 0.7, 0.7, 0.7, 1.05], doc: [-3, -3, -6, -3], stage: -3, fee: 0, first: 20, commute: 28, dorm: false, last: 93 },
}
const highKinds = Object.keys(highs)
// 원서마다 어느 갈래에 드는지. 영재학교는 과학고와, 특성화고는 마이스터고와 한 갈래다.
const highKindOf = (key) => ({ gift: 'sci', job: 'work' })[key] || key
// 체육 하는 아이의 예고는 체고다.
const highName = (s, key) => (key === 'art' && artOf(s) === 2 ? highs.art.also : highNames[key] || '')
// 학교 이름으로 갈래를 안다. 졸업한 뒤에도 나온 학교를 물을 때 쓴다.
const wentTo = (s) => (s.school && highKinds.find((k) => k !== 'local' && [highs[k].name, highs[k].also].includes(s.school))) || 'local'
const highKind = (s) => (year(s) >= 7 && year(s) < 10 ? wentTo(s) : 'local')
// 3.0에서 별마루고에 다니던 집은 그때 낸 대로 한 달에 45만 원이다.
function highOf(s) {
  const kind = highKind(s),
    row = highs[kind]
  return { ...row, kind, fee: kind === 'local' ? 0 : (s.high?.fee ?? (kind === 'jasa' ? 45 : row.fee)) }
}
const highGap = (s, k) => highs[highKind(s)].gap[k] ?? 0,
  highPower = (s, k) => highs[highKind(s)].power[k] ?? 1

// ── 붙을 확률 ──
// 문턱. 12월 25일의 코드로 방식 열한 가지를 마흔여덟 집씩 중3까지 돌려서 맞췄다. 성적표나 난이도를 고치면 다시 잰다(tests/highs.mjs 1번과 3번).
//   [이만큼부터 열린다, 이만큼 더 가면 1이 는다, 준비 없이 오를 수 있는 끝, 준비까지 해서 오를 수 있는 끝]
const highDoors = {
  gift: [13, 60, 0.25, 0.33],
  sci: [84, 16, 0.45, 0.55],
  lang: [84, 32, 0.75, 0.75],
  jasa: [72, 22, 0.75, 0.75],
  art: [66, 32, 0.75, 0.75],
}
// 외고와 전국에서 뽑는 자사고, 과학고는 중2와 중3 1학기 성적을 본다.
const highCards = ['중2 1학기 성적표', '중2 2학기 성적표', '중3 1학기 성적표']
// 아직 안 나온 성적표는 지금 실력이 또래보다 얼마나 앞서는지로 어림한다. 또래만큼이면 78점쯤이고, 앞설수록 천천히 오른다.
const guessMark = (s, k) => {
  const ahead = s[skills[k]] - normOf(s)
  return limit(ahead < 0 ? 78 + 1.7 * ahead : 100 - 22 * Math.exp(-ahead / 13))
}
const highMark = (s, subs) =>
  mean(
    highCards.map((name) => {
      const card = (s.flags.reports || []).find((r) => r.name === name)
      return mean(subs.map((k) => card?.rows.find((r) => r.sub === skills[k])?.score ?? guessMark(s, k)))
    }),
  )
// 수학과 과학이 또래보다 얼마나 앞서나. 영재학교는 성적표보다 시험과 캠프를 본다.
const mathEdge = (s) => (s.수학 + s.과학) / 2 - normOf(s)
// 자르지 않은 값. 아직 0이어도 전보다 가까워졌는지 알 수 있다.
function highRaw(s, key) {
  const [from, wide] = highDoors[key] || [],
    sent = s.high?.sent?.[key]
  if (key === 'gift') return ((sent?.edge ?? mathEdge(s)) - from) / wide
  if (key === 'sci') return (highMark(s, [1, 4]) - from) / wide
  if (key === 'lang') return 0.2 + (highMark(s, [2]) - from) / wide
  if (key === 'jasa') return (highMark(s, [0, 1, 2, 3, 4]) - from) / wide
  if (key === 'art') return (s.표현 - from) / wide
  if (key === 'work') return 0.45 + (s.성실 - 55) * 0.012 + (s.자율 - 70) * 0.006
  return 1
}
// 원서 한 장이 붙을 확률
function highOdds(s, key) {
  const ready = (s.high?.prep || 0) * 0.05,
    more = s.high?.sent?.[key]?.more || 0
  if (key === 'job') return limit(((s.flags.schoolMiss || 0) > 8 ? 0.6 : 0.85) + more, 0, 1)
  if (key === 'work') return limit(highRaw(s, key) + ready + more, 0.15, 0.7)
  if (!highDoors[key]) return 1
  const extra = {
    gift: ready + (on(s, 'gifted') ? 0.04 : 0),
    sci: ready + (on(s, 'gifted') ? 0.04 : 0),
    lang: ready / 2,
    jasa: s.flags.jasadrill != null ? 0.1 : 0,
    art: ready,
  }[key]
  const [, , plain, top] = highDoors[key]
  return limit(Math.min(highRaw(s, key), plain) + extra + more, 0, top)
}
// 갈래마다 원서를 내는 달. 영재학교가 5월이고, 거기에 떨어지면 8월에 과학고가 한 번 더 있다.
const highDue = (s, kind) => (kind === 'sci' ? (s.turn > 74 ? 77 : 74) : kind === 'art' || kind === 'work' ? 79 : 81)
// 영재학교와 과학고는 두 번 쓸 수 있으니 둘 가운데 하나라도 붙을 확률로 말한다.
function sciOdds(s) {
  const sent = s.high?.sent || {},
    left = (key, until) => (sent[key]?.in === false || sent[key]?.gone ? 0 : sent[key]?.in ? 1 : sent[key] || s.turn <= until ? highOdds(s, key) : 0)
  return 1 - (1 - left('gift', 74)) * (1 - left('sci', 77))
}
const highWords = ['아직 멀어요', '조금 멀어요', '해 볼 만해요', '가까워요']
const highLevel = (odds) => (odds <= 0.005 ? 0 : odds < 0.2 ? 1 : odds < 0.45 ? 2 : 3)
const artWord = (s) => ['그림', '음악', '운동'][artOf(s)]
// 가까움. odds 는 0~1 이고 화면에는 word 만 적는다. rows 는 그 학교가 보는 것, lack 은 모자란 것 한 줄이다.
function highNear(s, kind) {
  if (kind === 'local' || !highs[kind])
    return { odds: 1, word: '추첨으로 정해져요', rows: [], lack: '성적은 안 봐요. 집에서 가까운 학교 가운데 추첨으로 정해져요' }
  const odds = kind === 'sci' ? sciOdds(s) : highOdds(s, kind),
    word = highWords[highLevel(odds)]
  // 성적표가 나온 뒤에는 등급으로, 그전에는 또래와 견준 말로 적는다. need 는 그 학교가 바라는 등급이다.
  const card = (s.flags.reports || []).at(-1),
    five = (k, need) => {
      const grade = card?.rows.find((r) => r.sub === skills[k])?.grade,
        { level, word } = standing(s, k)
      return { name: skills[k], now: grade || word, ok: grade ? grade <= need : level >= (need === 'A' ? 4 : 3), grade, mark: highMark(s, [k]) }
    }
  if (kind === 'sci' || kind === 'lang' || kind === 'jasa') {
    const need = kind === 'jasa' ? 'B' : 'A',
      rows = { sci: [1, 4], lang: [2], jasa: [0, 1, 2, 3, 4] }[kind].map((k) => five(k, need)),
      low = (list) => list.sort((a, b) => a.mark - b.mark)[0],
      short = low(rows.filter((r) => !r.ok)),
      next = low([...rows])
    return {
      odds,
      word,
      rows: rows.map(({ name, now, ok }) => ({ name, now, ok })),
      lack:
        highLevel(odds) > 2
          ? '지금처럼만 하면 돼요'
          : !short
            ? next.name + particle(next.name, '은/는') + ' ' + (next.grade ? next.grade + '예요' : '잘하고 있어요') + '. 시험에서 몇 점만 더 받으면 더 가까워져요'
            : short.grade
              ? short.name + particle(short.name, '이/가') + ' ' + short.grade + '예요. ' + need + '가 되면 더 가까워져요'
              : short.name + particle(short.name, '을/를') + ' 더 잘해야 가까워져요',
    }
  }
  if (kind === 'art') {
    const ok = s.표현 >= 80
    return {
      odds,
      word,
      rows: [{ name: artWord(s) + ' 실기', now: standing(s, 5).word, ok }],
      lack: ok ? '지금처럼만 하면 돼요' : '저녁에 ' + artWord(s) + particle(artWord(s), '을/를') + ' 더 하면 가까워져요',
    }
  }
  const keep = s.성실 >= 55,
    self = s.자율 >= 70,
    grade = (n) => (n < 40 ? '모자라요' : n < 60 ? '보통이에요' : '좋아요')
  return {
    odds,
    word,
    rows: [
      { name: '꾸준함', now: grade(s.성실), ok: keep },
      { name: '스스로 하기', now: grade(s.자율), ok: self },
    ],
    lack: !keep
      ? '면접에서 맡은 일을 끝까지 하는지 물어봐요. 꾸준함이 오르면 가까워져요'
      : !self
        ? '면접에서 혼자 해 본 일을 물어봐요. 스스로 하는 힘이 오르면 가까워져요'
        : '지금처럼만 하면 돼요',
  }
}

// ── 아이 마음 ──
// 요 아홉 달 저녁에 그 취미를 세 달 넘게 했나. 번호는 base.js 의 hobbies 차례다.
const hobbyKept = (s, ...list) =>
  s.history.slice(-9).filter((h) => (h.board || []).some((k) => list.includes(Number(k.replace('hobby:', '')) || -1))).length >= 3
// 갈래마다 [점수, 까닭]. 까닭은 그 갈래에서 제일 큰 것 하나다.
function highPulls(s) {
  const love = s.affinity,
    ahead = (subs) => mean(subs.map((k) => s[skills[k]])) - normOf(s),
    is = (key) => !!natures.find((n) => n.key === key)?.is(s)
  const pulls = {
    sci: [
      [love === 1 || love === 4, 1, skills[love] + particle(skills[love], '을/를') + ' 제일 좋아해요'],
      [ahead([1, 4]) > 8, 1, '수학과 과학을 또래보다 잘해요'],
      [on(s, 'gifted'), 0.7, '영재원에 다녔어요'],
      [hobbyKept(s, 2), 0.5, '집에서도 실험을 해요'],
    ],
    lang: [
      [love === 2, 1, '영어를 제일 좋아해요'],
      [ahead([2]) > 8, 1, '영어를 또래보다 잘해요'],
      [hobbyKept(s, 4), 0.3, '책을 많이 읽어요'],
    ],
    jasa: [
      [is('drive'), 0.8, '지기 싫어해서 잘하는 애들 많은 데로 가고 싶어 해요'],
      [ahead([0, 1, 2, 3, 4]) > 5, 0.8, '다섯 과목을 고루 잘해요'],
    ],
    art: [
      [love === 5, 1, artWord(s) + particle(artWord(s), '을/를') + ' 제일 좋아해요'],
      [s.표현 > 50, 1, artWord(s) + particle(artWord(s), '을/를') + ' 또래보다 잘해요'],
      [hobbyKept(s, artOf(s) === 2 ? 3 : 5), 0.5, '저녁마다 ' + artWord(s) + particle(artWord(s), '을/를') + ' 해요'],
    ],
    work: [
      [hobbyKept(s, 2, 5), 0.7, '손으로 만드는 걸 좋아해요'],
      [ahead([0, 1, 2, 3, 4]) < 0, 0.6, '책상에 앉아서 하는 공부를 힘들어해요'],
      [is('detail'), 0.4, '하나하나 꼼꼼하게 해요'],
    ],
    local: [
      [is('people'), 0.6, '친구들이랑 같은 학교에 가고 싶어 해요'],
      [s.친구 > 60, 0.5, '친한 친구들이 많아요'],
    ],
  }
  return Object.fromEntries(
    Object.entries(pulls).map(([kind, rows]) => {
      const hit = rows.filter(([yes]) => yes).sort((a, b) => b[1] - a[1])
      return [kind, [round(sum(hit.map(([, n]) => n))), hit[0]?.[2] || '']]
    }),
  )
}
// 아이가 가고 싶은 갈래. 아직 모르는 아이는 null 이다. 한번 말한 마음은 그대로 간다.
function highWant(s) {
  const pulls = highPulls(s),
    said = s.high?.want
  if (said) return { kind: said, why: pulls[said][1] }
  // 점수가 같으면 좋아하는 과목 쪽으로 간다.
  const loved = { 1: 'sci', 2: 'lang', 4: 'sci', 5: 'art' }[s.affinity],
    [kind, [n, why]] = Object.entries(pulls).sort((a, b) => b[1][0] - a[1][0] || (b[0] === loved) - (a[0] === loved))[0]
  return n >= 1 ? { kind, why } : null
}
// 부모가 아이 말 대신 꺼내는 갈래. 아이 마음이 그다음으로 가는 곳이고, 비슷하면 지금 가까운 곳이다. 추첨으로 가는 일반고는 꺼내지 않는다.
function highNext(s) {
  const pulls = highPulls(s),
    not = highWant(s)?.kind,
    // 만들기를 좋아하지도 공부를 힘들어하지도 않는 아이한테 공고를 먼저 꺼내지는 않는다.
    worth = (k) => (k === 'work' && pulls[k][0] < 0.6 ? 0.01 : pulls[k][0] + highNear(s, k).odds * (k === 'work' ? 0.4 : 1))
  return highKinds.filter((k) => k !== 'local' && k !== not).sort((a, b) => worth(b) - worth(a))[0]
}
// 지금 가장 가까운 갈래. not 은 빼고, 원서가 끝난 갈래도 뺀다. 마음이 전혀 안 가는 공고를 가깝다고 내밀지는 않는다.
function highBest(s, not = '') {
  const skip = [not].flat(),
    pulls = highPulls(s),
    worth = (k) => highNear(s, k).odds * (k === 'work' && pulls[k][0] < 0.7 ? 0.4 : 1) + pulls[k][0] * 0.1
  return highKinds.filter((k) => k !== 'local' && !skip.includes(k) && s.turn <= highDue(s, k)).sort((a, b) => worth(b) - worth(a))[0] || 'local'
}

// ── 목표 ──
// 누가 정했나. 둘이 같은 곳을 바라면 둘이 같이 정한 것이다.
const aimBy = (s) => (!s.high?.aim ? '' : s.high.hope !== s.high.aim ? 'child' : s.high.want === s.high.aim ? 'both' : 'parent')
// 목표를 붙이거나(kind) 뗀다(null). 부모가 정하면 아이가 가고 싶던 곳도 함께 적어 둔다.
function setAim(s, kind, by = 'child') {
  if (kind && !highs[kind]) return false
  const h = s.high,
    before = h.aim
  if (kind) {
    h.want = by === 'parent' ? (h.want ?? highWant(s)?.kind ?? null) : kind
    h.hope = by === 'child' ? null : kind
  } else h.hope = null
  h.aim = kind || null
  if (h.aim === before) return false
  h.from = kind ? s.turn : null
  h.prep = 0
  h.log = kind && kind !== 'local' ? [aimRow(s)] : []
  return true
}
const aimRow = (s) => {
  const kind = s.high.aim,
    raw = kind === 'sci' ? Math.max(highRaw(s, 'gift'), highRaw(s, 'sci')) : highRaw(s, kind)
  return [s.turn, Math.round(1000 * highNear(s, kind).odds) / 1000, Math.round(1000 * raw) / 1000]
}
// 아직 원서를 기다리는 목표인가. 갈 학교가 정해졌거나 원서가 끝났으면 쪽지도 셈도 멈춘다.
const aiming = (s) => !!s.high?.aim && year(s) < 7 && !highTaken(s)
// 가까워졌으면 1, 멀어졌으면 -1
const aimMove = (a, b) => (!a || !b ? 0 : b[2] - a[2] > 0.03 ? 1 : b[2] - a[2] < -0.03 ? -1 : 0)
// 계절을 시작할 때 한 번. 얼마나 가까워졌는지 적고 아이 마음을 움직인다.
function aimCheck(s) {
  if (!aiming(s) || s.high.aim === 'local' || s.turn > highDue(s, s.high.aim)) return 0
  const log = s.high.log,
    last = log.at(-1)
  if (last?.[0] === s.turn) return aimMove(log.at(-2), last)
  const row = aimRow(s),
    by = aimBy(s)
  log.push(row)
  if (log.length > 12) log.shift()
  applyEffects(s, by === 'parent' ? '의욕-2 신뢰-1 스트레스+2' : '의욕+2')
  // 원서가 코앞인데 아직 멀면 아이가 먼저 안다.
  if (highDue(s, s.high.aim) - s.turn <= 6 && !highLevel(row[1])) applyEffects(s, '스트레스+3')
  return aimMove(last, row)
}
const dueWords = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한']
// 냉장고 쪽지에 적을 것. move 는 세 달 전보다 가까워졌으면 1, 멀어졌으면 -1 이다.
function aimNote(s) {
  if (!aiming(s)) return null
  const kind = s.high.aim,
    near = highNear(s, kind),
    by = aimBy(s),
    left = highDue(s, kind) - s.turn,
    sent = s.high.sent,
    key = kind === 'sci' && sent.gift && sent.gift.in == null ? 'gift' : kind
  const waiting = sent[key] && sent[key].in == null
  return {
    school: highName(s, key),
    by: tell(s, by === 'both' ? '둘이 같이 정함' : by === 'parent' ? '{나}이/가 정함' : '{아이}이/가 정함'),
    word: near.word,
    move: kind === 'local' ? 0 : aimMove(s.high.log.at(-2), s.high.log.at(-1)),
    lack: kind !== 'local' && s.정보 < 20 ? '설명회에 가면 무엇이 모자란지 보여요' : near.lack,
    left: waiting
      ? '원서를 냈어요. 발표를 기다려요'
      : kind === 'local'
        ? ''
        : left < 0
          ? '올해 원서는 끝났어요'
          : left === 0
            ? '이번 달에 원서를 써요'
            : '원서까지 ' + (left < 12 ? dueWords[left] + ' 달' : left % 12 ? Math.floor(left / 12) + '년 ' + (left % 12) + '달' : Math.floor(left / 12) + '년'),
  }
}
// 추천 시간표 앞자리에 넣을 저녁. 나머지 자리는 planBoard 의 규칙 그대로 채운다.
function aimBoard(s, dir = s.dir) {
  const kind = s.high?.aim
  if (dir === 'easy' || !aiming(s) || s.turn > highDue(s, kind)) return []
  // 아끼는 철에는 학원 대신 인강을 듣는다. 실기는 인강으로 못 배운다.
  const lesson = (k) => (dir === 'save' && k < 5 ? 'online:' : 'academy:') + k,
    weak = (...not) => weakOrder(s).find((k) => !not.includes(k)),
    hobby = artOf(s) === 2 ? 'hobby:3' : 'hobby:5'
  const list = {
    sci: () => [lesson(1), lesson(4), 'self:1', 'self:4', lesson(weak(1, 4))],
    lang: () => [lesson(2), lesson(0), 'self:2', lesson(weak(2, 0))],
    art: () => [lesson(5), ...(dir === 'save' ? [] : [lesson(5)]), hobby, lesson(weak())],
    work: () => [hobbyKept(s, 5) && !hobbyKept(s, 2) ? 'hobby:5' : 'hobby:2', lesson(weak()), 'self:' + weak(weak())],
  }[kind]?.()
  // 좋아하는 걸 밀어주는 철에는 목표 과목 둘만 챙기고 나머지는 아이가 하고 싶은 것으로 둔다.
  return !list ? [] : dir === 'like' ? list.slice(0, 2) : list
}

// ── 원서와 발표 ──
const earlyOnes = ['sci', 'art', 'work', 'job'],
  lateOnes = ['lang', 'jasa']
const pendingAt = (s, keys) => keys.some((k) => s.high.sent[k] && s.high.sent[k].in == null)
// 원서를 낸다. 규칙에 어긋나면 false 다.
// 과학고·예고·마이스터고는 그해에 한 곳, 외고와 자사고는 합쳐서 한 곳만 쓴다. 특성화고는 마이스터고에 떨어진 뒤에 한 번 더 쓸 수 있다.
function applyHigh(s, key) {
  if (!highNames[key] || key === 'local' || !s.high || s.high.sent[key] || highTaken(s)) return false
  const sent = s.high.sent
  if (key === 'job' ? sent.sci || sent.art : earlyOnes.includes(key) && earlyOnes.some((k) => sent[k])) return false
  if (lateOnes.includes(key) && (lateOnes.some((k) => sent[k]) || pendingAt(s, earlyOnes))) return false
  if (key === 'job' && pendingAt(s, ['work'])) return false
  sent[key] = { turn: s.turn, in: null, ...(key === 'gift' ? { edge: round(mathEdge(s)) } : {}) }
  return true
}
// 원서를 접는다. 외고와 자사고는 12월에 내므로 그전에 마음을 바꾸면 안 쓴 것이 된다. 그 뒤에 접으면 떨어진 것과 같다.
function dropHigh(s, key) {
  const row = s.high?.sent[key]
  if (!row || row.gone) return false
  if (lateOnes.includes(key) && s.turn < 81 && row.in == null) delete s.high.sent[key]
  else {
    row.gone = true
    if (row.in == null) row.in = false
  }
  return true
}
// 발표. 처음 부를 때 정해서 적어 두고, 다음부터는 적어 둔 것을 읽는다. 내지 않은 원서는 떨어진 것과 같다.
function resultHigh(s, key) {
  const row = s.high?.sent[key]
  if (row && row.in == null) row.in = roll(s, 'high/' + key, 0) < highOdds(s, key)
  return { in: !!row?.in && !row.gone, school: highName(s, key) }
}
// 그 원서의 결과를 식구들이 벌써 들었나. 붙었는지는 그달을 열 때 정해지므로, 흐르는 줄은 이것을 보고 나서 말해야 발표를 앞지르지 않는다.
// 영재학교 결과와 과학고에 떨어진 날은 봉투가 아니라 이야기(p-sci-won, p-sci-aug, p-sci-dec)로 온다.
const highHeard = (s, key) => {
  const row = s.high?.sent?.[key],
    told = { gift: ['p-sci-won', 'p-sci-aug'], sci: ['p-sci-dec'] }[key] || []
  return !!row && row.in != null && (!!row.gone || row.open != null || told.some((id) => s.seen[id] != null) || s.turn >= 82)
}
// 붙은 원서 한 장
const highWon = (s) => Object.keys(s.high?.sent || {}).find((k) => s.high.sent[k].in && !s.high.sent[k].gone) || ''
// 갈 학교가 정해졌으면 그 이름. 지망을 적는 화면과 추첨 화면은 이것이 비었을 때만 뜬다.
const highTaken = (s) => s.school || (highWon(s) ? highName(s, highWon(s)) : on(s, 'jasago') ? highs.jasa.name : '')
// 외고나 자사고에 원서를 낸 집은 떨어져도 일반고 앞쪽 칸을 못 쓴다. 면접 전날 접어도 그렇다.
const shutFirst = (s) => lateOnes.some((k) => !!s.high?.sent[k])
// 입학. key 를 안 적으면 붙은 학교에 들어간다. 들어갈 때 한 번 내는 돈(first)은 이야기에서 낸다.
function enterHigh(s, key = highWon(s)) {
  const kind = highKindOf(key),
    row = highs[kind]
  if (!row || kind === 'local') return false
  s.school = highName(s, key)
  // 예고와 체고에 간 아이는 배우는 쪽으로 대학까지 간다. 목표 학과와 원서가 다른 과로 새지 않게 한다.
  if (kind === 'art') s.interests[3] = Math.max(...s.interests) + (mainTrack(s) === 3 ? 0 : 2)
  s.schoolArea = s.area
  s.commute = row.commute
  // 3.0에서 이미 등록한 별마루고는 그때 들은 등록금을 그대로 낸다(mendHigh).
  s.high.fee = kind === 'jasa' ? (s.high.fee ?? row.fee) : row.fee
  s.high.low = key === 'job'
  // 실험실이 있는 학교인지에 따라 고를 수 있는 과목이 갈린다(school.js).
  s.flags.lab = ['jasa', 'sci', 'work'].includes(kind)
  s.flags.allocation = '원서를 내서 들어간 학교'
  if (kind === 'jasa') s.flags.jasago = true
  recordLocation(s)
  return true
}

// ── 일반고로 옮기기 ──
// 옮길 수 없으면 까닭 한 줄, 옮길 수 있으면 빈 글
function canLeave(s) {
  const kind = highKind(s)
  if (kind === 'local') return '다니는 학교가 일반고예요'
  if (kind === 'work') return [89, 93].includes(s.turn) ? '' : '공고에서 일반고로는 고1 8월과 12월에만 옮길 수 있어요'
  if (s.turn < 85) return '한 달은 다녀야 옮길 수 있어요'
  return s.turn > highs[kind].last ? (kind === 'jasa' ? '고3' : '고2') + ' 8월이 지나서 이제 일반고로 옮길 수 없어요' : ''
}
function leaveHigh(s) {
  if (canLeave(s)) return false
  const kind = highKind(s),
    [near, lab] = towns[s.area][5]
  s.school = vacancyOf(s)
  s.schoolArea = s.area
  s.commute = s.school === near ? 12 : 28
  s.flags.lab = s.school === lab
  // 학교가 바뀌면 단짝도 새로 생긴다(words.js).
  s.flags.newSchool = s.turn
  if (kind === 'jasa') s.flags.leftJasa = s.turn
  Object.assign(s.high, { left: [s.turn, kind], fee: null, low: false })
  recordLocation(s)
  // 옮긴 학교에서는 옛 학교에서 벌어지던 큰일을 새 학교 첫 주로 맺는다. 이사해서 전학한 집과 같다.
  affairMoved(s)
  return true
}

// ── 이야기 고르기 ──
// 그 학교 아이한테 안 맞는 이야기. 첫 등교, 첫 등급, 동아리처럼 학교마다 다른 일은 그 학교 이야기(stories-g.js, stories-q.js)가 대신 온다.
const highSkips = {
  jasa: new Set('c-first-day c-grade3 c-wake c-yaja c-club c-record c-income c-fakephone c-mock c-cheat d-chonghoe'.split(' ')),
  sci: new Set('c-first-day c-grade3 c-yaja c-club c-record c-income c-fakephone c-mock c-cheat d-winter d-chonghoe'.split(' ')),
  lang: new Set('c-first-day c-grade3 c-club c-income c-mock d-elective'.split(' ')),
  art: new Set('c-grade3 c-yaja c-club c-record c-income c-mock'.split(' ')),
  // 첫 추석에는 친척들이 공고 얘기를 하는 날(g-work-cousin)이 온다. 이듬해에도 의대 간 사촌과 견주는 이야기는 보내지 않는다.
  work: new Set('c-first-day c-grade3 c-yaja c-club c-record c-mock c-cheat c-chuseok d-bet d-winter d-chonghoe d-chuseok d-chuseok-again'.split(' ')),
}
// 기숙사에 사는 아이의 학기 중에 와도 되는 이야기와, 회사에 뽑힌 고3에게 와도 되는 이야기. 여기 없으면 안 온다.
// 어른끼리의 이야기(adultsOnly)와 그 학교 이야기는 적지 않아도 온다.
const dormOk = new Set(
    [
      'c-goal c-peer d-lovelaw f-newcard c-christmas c-kimjang c-ticket c-ticket2 c-blood c-nowadays c-oldreport c-music c-haircut c-uniform2',
      'd-chuseok d-trip d-noise d-first-me d-search d-until d-goodnight d-mydream d-poster d-circle',
      'e-eve e-beef e-two-pm e-proof e-until e-until-after e-sea e-sea-late e-profile e-fifteen e-booksout',
      'f-reverse f-yeot f-formal f-dinnerguest f-refill u-raise u-count u-short z-jung-pride z-sus-wifi z-dun-novel z-dun-novel2 o-savings-trip',
      'h-collapse h-birthday h-listless h-secret h-sorry h-home h-hand h-teach h-blackout h-yell-call h-us-1 h-us-2 h-silent h-fight-car h-rooms h-return h-post-back h-teeth h-big-car h-big-teeth h-broke-again',
    ]
      .join(' ')
      .split(' '),
  ),
  jobOk = new Set(
    [
      'd-uniform d-goodnight d-selfworth e-midnight e-graduation f-graduate f-apron f-library f-newcard',
      'h-birthday h-sorry h-home h-hand h-flu h-flu-spin h-blackout h-yell-call h-onion h-fridge h-us-1 h-us-2 h-rooms h-return h-post-back h-teeth h-big-car',
    ]
      .join(' ')
      .split(' '),
  )
// 나 혼자나 어른끼리 겪는 이야기라도 아이가 그 시간에 집이나 동네에 있어야 말이 되는 것. 학기 중인 기숙사 집에는 안 온다.
const homeOnly = new Set('c-remark h-runaway h-lock h-lie h-desk h-cut c-wake c-examover c-pads c-night-ride d-sleepcafe d-umbrella-back d-live-queue d-shiny f-villain z-nam-lastbus z-nam-third2 z-pyeong-snack z-bong-rumor m-grad h-far-office z-child-no d-cat h-terminal z-far-talk'.split(' '))
// 부부의 일이지만 아이가 방에서 듣거나 옆에서 보는 이야기. 기숙사 집에는 아이가 집에 오는 주에 온다(calendar.js 의 dormShift).
const homeWeek = new Set('h-separate h-bed h-fight h-fight-clean h-silent-note f-hangup f-bothmoms z-rent-bill d-translate d-bucket w-granny-kid w-granny-room w-debt-cut w-debt-kid w-debt-bad w-moms-child n-deposit y-side y-sorry y-lunch r-race r-shop r-sci'.split(' '))
// 학교에 다니는 때인가. 방학과 봄방학에는 기숙사 아이도 집에 있다. 수능을 보는 고3 11월에는 짐을 싸 와서 집에서 시험장에 간다.
const suneungMonth = 116
const dormTerm = (s) => highs[highKind(s)].dorm && s.turn !== suneungMonth && !isVacation(s) && !schoolOut(s) && !finished(s)
// 아이가 기숙사에 있는 주. 첫째 주와 셋째 주는 학교에서 지내고, 둘째 주와 넷째 주 금요일에 집에 온다.
const dormWeek = (s) => dormTerm(s) && s.week % 2 === 0
// 이 집에 안 오는 이야기인가
function highMisses(s, e) {
  const kind = highKind(s),
    grown = adultsOnly.has(castOf(s, e))
  if (highSkips[kind]?.has(e.id)) return true
  // 영재학교는 등급을 안 매긴다. 등급을 두고 벌어지는 이야기는 안 온다.
  if (s.school === highNames.gift && ['d-grade-lie', 'd-notes'].includes(e.id)) return true
  // every 는 기숙사에 살거나 회사에 나가도 말이 되는 이야기다.
  if (e.every) return false
  if (on(s, 'hired') && !grown && !jobOk.has(e.id) && !e.id.startsWith('g-work-')) return true
  return dormTerm(s) && (homeOnly.has(e.id) || (!grown && !dormOk.has(e.id) && !e.id.startsWith('g-sci-')))
}

// ── 대학 원서 ──
// 의대, 치대, 한의대, 약대. 간호학과는 들지 않는다.
const doctorish = (c) => /의예|약학/.test(c.major)
// 대학이 서류를 볼 때 그 학교에서 배운 것을 쳐 주는 점수. 종합 전형은 계열마다, 실기 전형은 stage 다. 나머지 전형에는 안 붙는다.
function highDoc(s, c) {
  const kind = wentTo(s),
    row = highs[kind]
  if (c.kind === '실기') return row.stage
  if (c.kind !== '종합') return 0
  // 영재학교와 과학고에서 의대 쪽을 쓰면 크게 깎인다. 간호학과처럼 의약 계열이라도 의대가 아니면 덜하다.
  if (kind === 'sci' && c.field === 2 && !doctorish(c)) return row.doc[0]
  // 특성화고에서 배운 쪽(공학)으로 가면 여섯 점을 더 쳐 준다.
  if (kind === 'work' && s.high?.low && c.field === 1) return row.doc[1] + 6
  return row.doc[c.field]
}
// 그 원서를 못 쓰는 까닭. 쓸 수 있으면 빈 글
function highBars(s, c) {
  const kind = wentTo(s)
  if (kind === 'sci' && s.school === highNames.gift && c.kind === '교과') return '영재학교 성적표에는 등급이 없어서 못 써요'
  if (!c.recommended || !['sci', 'lang', 'jasa'].includes(kind)) return ''
  if (kind === 'sci' && doctorish(c)) return '우리 학교는 의대와 약대에 추천서를 안 써 줘요'
  return c.tier === 0 ? '특목고와 자사고는 학교장 추천을 못 써요' : ''
}
// 등록하면 돌려줘야 하는 돈(만 원). 졸업하면서 바로 의대 쪽으로 갈 때만 낸다.
const highOwes = (s, c) => (wentTo(s) !== 'sci' || year(s) >= 10 || !doctorish(c) ? 0 : s.school === highNames.gift ? 600 : 150)

// ── 이야기의 보기에서 부르기 ──
// 무엇이든 바뀌었으면 true
function highDo(s, words) {
  let done = false
  for (const word of String(words || '')
    .split(/\s+/)
    .filter(Boolean)) {
    const [, act, what = '', n] = /^([a-z]+)(?::([a-z]+))?([+-][\d.]+)?$/.exec(word) || []
    const did = {
      aim: () =>
        what === 'want'
          ? setAim(s, highWant(s)?.kind ?? null, 'child')
          : what === 'next'
            ? setAim(s, highNext(s), 'parent')
            : what === 'best'
              ? setAim(s, highBest(s, s.high.aim), 'both')
              : setAim(s, what === 'off' ? null : what, 'both'),
      prep: () => ((s.high.prep = limit(s.high.prep + Number(n), 0, 2)), true),
      send: () => applyHigh(s, what),
      drop: () => (what ? dropHigh(s, what) : Object.keys(s.high.sent).map((k) => dropHigh(s, k)).some(Boolean)),
      more: () => !!s.high.sent[what] && ((s.high.sent[what].more = (s.high.sent[what].more || 0) + Number(n)), true),
      enter: () => enterHigh(s, what || undefined),
      leave: () => leaveHigh(s),
      hired: () => (s.flags.hired = true),
      // 학교에서 한 연구는 종합 전형이 보는 활동 기록(school.js 의 portfolio)에 남는다.
      paper: () => ((s.portfolio = limit(s.portfolio + Number(n))), true),
    }[act]
    if (!did) throw Error('알 수 없는 입시 낱말 ' + word)
    done = !!did() || done
  }
  return done
}

// ── 3.0에서 온 저장 ──
// 고등학교 칸이 처음 생길 때 한 번만 부른다. 중3 가을에 자사고 원서를 쓰기로 한 집은 그대로 별마루고에 낸 것으로 이어 간다.
function mendHigh(s) {
  const f = s.flags,
    told = f.jasa != null && s.seen['c-fork'] != null
  if (year(s) !== 6 || s.school || !(told || on(s, 'jasago'))) return s
  const gone = s.seen['c-pass'] != null && !on(s, 'jasago')
  s.high.aim = s.high.want = 'jasa'
  s.high.from = s.seen['c-fork'] ?? s.turn
  if (on(s, 'jasago')) s.high.fee = 45
  s.high.sent.jasa = { turn: s.seen['c-fork'] ?? s.turn, in: on(s, 'jasago') || gone ? true : s.seen['c-fail'] != null ? false : null, ...(gone ? { gone } : {}) }
  return s
}
