'use strict'
// 아이가 직접 고른 원서 한 장. 붙을지 떨어질지 모르는 때의 이야기라 결과를 정하는 값은 보지 않는다.
// 전공마다 아이가 하는 말 두 가지. 부르는 쪽에서 따옴표를 붙인다.
const wishLines = {
  의예과: [
    '할머니가 무릎 아프다고 할 때마다 내가 검색해서 읽어 주잖아. 근데 나도 잘 모르니까 답답해. 제대로 배워 보고 싶어.',
    '나 피 보면 어지러운데 그래도 하고 싶어. 그거 연습하면 된대. 벌써 찾아봤어.',
  ],
  약학과: [
    '약 봉투에 식후 30분이라고 적혀 있잖아. 왜 그런지 찾아보다가 재밌어서 계속 읽었어. 나 이런 거 맞는 것 같아.',
    '감기약 먹으면 왜 졸린지 찾다가 새벽 두 시가 됐어. 하나도 안 졸리더라.',
  ],
  치의예과: [
    '나 치과 제일 무서워하잖아. 근데 저번에 그 선생님이 하나씩 설명해 주니까 안 무섭더라. 나도 그렇게 해 주고 싶어.',
    '이를 새로 씌우면 위아래가 딱 맞물리잖아. 그걸 사람 손으로 맞춘대. 나 손재주는 있잖아.',
  ],
  한의예과: [
    '한의원 가면 잠은 잘 자냐, 밥은 먹었냐부터 묻잖아. 나 그거 되게 좋았어.',
    '쓴 약을 안 쓰게 만드는 연구도 있대. 나 어릴 때 한약 먹다가 맨날 토했잖아. 그런 거 해 보고 싶어.',
  ],
  간호학: [
    '나 가만히 앉아 있는 일은 못 할 것 같아. 간호사는 힘들다고 하는데 그래도 나는 몸 움직이는 게 나아.',
    '병원 가면 간호사 선생님들이 제일 바빠 보이더라. 그래도 아픈 사람 옆에 있어 주는 일이니까 나는 좋아 보였어.',
  ],
  컴퓨터공학: [
    '밤새 안 되던 게 점 하나 고치니까 되더라. 화나는데 자꾸 또 하고 싶어.',
    '우리 학교 시간표 앱 있잖아. 진짜 엉망이야. 내가 다시 만들고 싶어.',
  ],
  경영학: [
    '축제 때 우리 반 떡볶이가 제일 많이 팔렸는데 남은 돈은 별로 없었거든. 왜 그런지 계산해 보니까 재밌더라. 그런 거 배우고 싶어.',
    '편의점은 왜 삼각김밥을 딱 눈높이에 둘까? 다 이유가 있대. 나 그런 거 배우고 싶어.',
  ],
  언론영상: [
    '나 사람들한테 이것저것 물어보는 거 좋아하잖아. 그런 걸 영상으로 찍어 보고 싶어.',
    '영상 순서만 바꿨는데 완전히 다른 얘기가 되더라. 밤새 그거 하느라 숙제를 못 했어. 근데 하나도 안 힘들었어.',
  ],
  국어국문: [
    '나 소설 읽는 건 안 지겨워. 문제집 지문도 뒷얘기가 궁금해서 찾아 읽거든. 취직 안 된다고 하는데 그래도 그게 제일 좋아.',
    '할머니가 쓰는 말 중에 사전에 없는 게 꽤 많아. 뜻 물어보면 할머니도 웃으셔. 나 그런 거 적는 거 좋아해.',
  ],
  경제학: [
    '학교 앞 떡볶이 값이 또 올랐어. 왜 자꾸 오르는지 뉴스 찾아보다가 좀 재밌어졌어. 나 경제 쪽 써 볼까 해.',
    '우리 동네 가게는 왜 1년마다 바뀌어? 장사가 왜 되고 왜 안 되는지 배워 보고 싶어.',
  ],
  반도체공학: [
    '반도체는 먼지 하나만 앉아도 다 버린대. 그런 걸 도대체 어떻게 만드는지 그 공장에 한번 가 보고 싶어.',
    '반도체 영상 봤는데 손톱만 한 데다가 길을 엄청 많이 낸대. 이해는 다 못 했는데 계속 보게 되더라.',
  ],
  기계공학: [
    '나 선풍기 고쳤을 때 있잖아. 나사가 하나 남긴 했는데 그래도 돌아갔잖아. 그런 거 할 때는 시간이 금방 가.',
    '나 자전거에서 이상한 소리 나면 그냥 못 타겠어. 뜯어 봐야 돼. 기계 쪽이면 재밌게 할 수 있을 것 같아.',
  ],
  사회복지: [
    '받을 수 있는 돈인데 신청하는 법을 몰라서 못 받는 사람이 많대. 그건 너무 억울하잖아.',
    '우리 동네 복지관 앞에 계단이 엄청 많아. 다리 아픈 사람이 오는 데인데. 그런 거 바꾸고 싶어.',
  ],
  시각디자인: [
    '축제 때 안내판을 내가 그렸잖아. 애들이 보기 편하다고 해서 기분 좋았어. 그런 거 계속하고 싶어.',
    '글씨체만 바꿔도 느낌이 확 다르잖아. 맨날 혼자 해 봤는데 제대로 배우고 싶어.',
  ],
  콘텐츠제작: [
    '영상 끝에 같이 만든 사람 이름 올라가는 거 있잖아. 거기에 내 이름도 올려 보고 싶어.',
    '밥 먹는 소리만 모아서 영상을 만들었거든. 다들 배고프다고 난리였어. 그게 진짜 좋았어.',
  ],
  체육교육: [
    '체육 못하는 애들은 체육 시간 진짜 싫어하잖아. 그런 애들도 같이 하게 해 주는 선생님이면 좋을 것 같아.',
    '나 달리기는 별로인데 애들 가르쳐 주는 건 재밌어. 저번에 {친구}도 나한테 배우고 기록 좋아졌어.',
  ],
  환경공학: [
    '비 온 다음 날 개천에 거품이 떠. 구청에 전화했더니 왜 그런지 아직 모른대. 그래서 내가 물을 떠다가 조사해 보려고.',
    '우리 분리수거 열심히 하잖아. 근데 그게 다 재활용되는 게 아니래. 그거 보고 좀 충격받아서 계속 찾아봤어.',
  ],
  자율전공: [
    '나 메뉴판 볼 때도 엄청 오래 걸리잖아. 전공도 좀 들어 보고 정하면 안 돼?',
    '하고 싶은 게 두 개인데 하나만 쓰래. 여기는 일단 들어가서 1년 있다가 전공을 정해도 된대.',
  ],
  소프트웨어: [
    '급식 메뉴 읽어 주는 거 내가 만들었잖아. 우리 반 애들이 진짜로 써. 그게 제일 재밌었어.',
    '작년에 내가 짠 코드 보니까 진짜 엉망이더라. 다시 짜 보고 있는데 자꾸 새벽 돼.',
  ],
  문화기획: [
    '동네 공연에 갔는데 사람이 일곱 명밖에 없었어. 재밌는데 아까워. 그런 거 알리는 일 하고 싶어.',
    '공연 보는 것도 좋은데 그걸 준비하는 게 더 재밌어 보여. 나는 뒤에서 만드는 쪽 하고 싶어.',
  ],
  식품영양: [
    '급식에 나물 나오면 다 버리거든. 아까워. 맛있게 만들면 먹을 텐데. 나 그런 거 해 보고 싶어.',
    '알레르기 때문에 혼자 도시락 먹는 애가 있어. 걔도 같은 거 먹게 해 주고 싶어.',
  ],
  AI융합: [
    '음성 인식이 할머니 말을 하나도 못 알아들어. 할머니도 편하게 쓰게 만들어 주고 싶어.',
    '챗봇한테 숙제 물어보면 틀린 말도 진짜 당당하게 하잖아. 왜 그러는지 궁금해서 좀 찾아봤어.',
  ],
  초등교육: [
    '나 {친구} 수학 알려 줄 때 재밌었어. 걔가 이해했다고 하면 되게 뿌듯해. 선생님 하면 어떨까?',
    '명절에 사촌 동생들이 나만 따라다니잖아. 힘들긴 한데 나는 그게 싫지 않아.',
  ],
  심리학: [
    '애들이 고민 있으면 나한테 많이 얘기해. 듣기만 하는데도 괜찮아졌다고 하더라. 나 그런 거 제대로 배워 보고 싶어.',
    '수행평가로 설문 조사 했잖아. 질문을 조금만 바꿔도 대답이 다르게 나와서 신기했어. 이거 더 해 보고 싶어.',
  ],
  실용음악: [
    '합주하다가 넷이 동시에 딱 맞을 때가 있어. 진짜 잠깐인데 그때 기분이 너무 좋아.',
    '그동안 이불 뒤집어쓰고 노래 불렀잖아. 이제 제대로 배워서 부르고 싶어.',
  ],
}
// 고1 봄, 책상 앞에 붙은 종이. 지금 자리보다 한두 칸 위에서 고르고, 옆에 붙이는 한 장은 지금 자리에서 고른다.
function dreamCollege(s, from, to) {
  const { mid } = outlook(s),
    // 미술을 배우는 아이는 미술 쪽에서만 고른다. 음악과 체육도 그렇다(school.js 의 artOf).
    mine = colleges.filter((c) => c.field === mainTrack(s) && !c.special && suits({ ...s, goal: null }, c)),
    near = mine.filter((c) => levelOf(c) >= mid + from && levelOf(c) <= mid + to),
    far = (c) => Math.abs(levelOf(c) - mid - (from + to) / 2),
    list = near.length ? near : [...mine].sort((a, b) => far(a) - far(b)).slice(0, 1)
  return list[Math.floor(roll(s, '책상 앞 종이' + from) * list.length)].id
}
const goalOf = (s) => s.goal?.id ?? dreamCollege(s, 5, 14)
// 옆에 붙이는 한 장은 처음 붙인 대학보다 꼭 낮아야 한다. 같은 쪽에 더 낮은 데가 없으면 다른 과에서 고른다.
function nearGoal(s) {
  if (s.goal?.near != null) return s.goal.near
  const far = colleges[goalOf(s)],
    now = dreamCollege(s, -4, 3)
  if (levelOf(colleges[now]) < levelOf(far)) return now
  const easier = colleges.filter((c) => levelOf(c) < levelOf(far) && !c.special && suits({ ...s, goal: null }, c)),
    same = easier.filter((c) => c.field === far.field),
    gap = (c) => Math.abs(levelOf(c) - levelOf(far) + 5)
  return (same.length ? same : easier).sort((a, b) => gap(a) - gap(b))[0]?.id ?? now
}
function currentApplicationTalk(s, regular) {
  return s.conversations?.find((v) => v.year === year(s) && v.regular === regular)
}
function childCard(s, regular) {
  const existing = currentApplicationTalk(s, regular)
  if (existing) return colleges[existing.id]
  // 꿈꾸던 대학을 다시 노려 보기로 한 집(senior.js)
  const again = typeof seniorYear === 'undefined' ? null : seniorYear.wish(s, regular)
  if (again) return again
  // 9월 첫 주에 세탁기에서 나온 종이와 셋째 주 원서 식탁의 말이 같아야 한다. 그 한 달은 마음을 붙들어 둔다.
  const kept = s.flags?.autumnWish
  if (!regular && kept?.turn === s.turn && !canApply(s, kept.id, [])) return colleges[kept.id]
  const t = s.temper
  const choices = colleges.filter(
    (c) =>
      c.field === mainTrack(s) && suits(s, c) && (regular ? !eligibility(s, c) : !canApply(s, c.id, [])),
  )
  const wish = (c) => {
    const estimate = regular ? regularScore(s, c) : earlyScore(s, c)
    const delta = estimate - (regular ? c.cut : c.bar)
    const cost = offerCosts(s, c)
    // 관심 계열 안에서 도전 성향, 집에서 다닐 수 있는지, 요즘 활동과 닮았는지로 순서를 정한다.
    const target = t.competitive ? -2 : t.order ? 4 : 0
    const ownWork = {
      콘텐츠제작: 5,
      언론영상: 5,
      실용음악: 5,
      시각디자인: 5,
      국어국문: 4,
      체육교육: 3,
      식품영양: 2,
      환경공학: 2,
    }[c.major]
    const recent = s.history.slice(-18).filter((r) => r.hobby === ownWork).length
    // 통장이 모자란 집 아이는 말하지 않아도 등록금부터 본다. 싼 학교에 마음이 더 간다.
    const short = s.현금 + s.대학통장 < (cost.either?.room ?? cost.total)
    const thrift = !short || cost.fee > 410 ? 0 : c.free ? 3 : 1.5
    // 꿈이라도 점수에서 너무 먼 곳은 좀처럼 입 밖에 내지 않는다.
    return (
      -Math.min(16, Math.abs(delta - target) * 0.42) -
      Math.max(0, Math.abs(delta) - 38) * 0.15 +
      (cost.local ? (s.피로 >= 55 || t.sensitive ? 4 : 1.5) : 0) +
      thrift +
      Math.min(recent * 0.65, 3) +
      roll(s, '내가 접은 원서' + c.id) * 5
    )
  }
  const best = choices.map((c) => [c, wish(c)]).sort((a, b) => b[1] - a[1])[0]?.[0]
  if (best && !regular && year(s) >= 9 && month(s) === 9) s.flags.autumnWish = { turn: s.turn, id: best.id }
  return best
}
function discussApplication(s, regular, promise) {
  if (currentApplicationTalk(s, regular)) return null
  const c = childCard(s, regular)
  if (!c) return null
  const row = { year: year(s), regular, id: c.id, promise, when: stamp(s) }
  ;(s.conversations ??= []).push(row)
  const words = promise
    ? '“꼭 붙겠다는 말은 아니야. 그래도 한 장은 내가 고른 데 써 보고 싶어.”'
    : s.temper.order
      ? '“왜 가고 싶은지 세 줄로 써 올게. 비교는 그거 보고 해.”'
      : '“또 바뀔 수도 있어. 근데 지금은 여기 가고 싶어.”'
  applyEffects(s, promise ? '열정+2' : '스트레스-2')
  note(s, c.title + ' 얘기를 한 날', words + ' 그날 밤 셋이 라면을 네 개 끓였다.', 'kitchenNight', true)
  return words
}
function resolveApplicationTalk(s, regular, entries) {
  const t = currentApplicationTalk(s, regular)
  if (!t || t.resolved) return ''
  t.resolved = true
  t.sent = entries.includes(t.id)
  if (!t.promise) return ''
  if (!t.sent) s.broken++
  applyEffects(s, t.sent ? '신뢰+3 열정+1' : '신뢰-5 스트레스+3')
  const line = tell(
    s,
    t.sent
      ? entries.length > 1
        ? '“진짜 넣었네.” {아이}이/가 접수증에서 자기가 고른 대학을 한참 들여다봤다.'
        : '“진짜 넣었네.” {아이}이/가 접수증을 캡처했다. 안 넣어 줄 줄 알았나 보다.'
      : '“내가 고른 데 빠진 거 봤어. 안 되면 안 된다고 그때 말하지.” 약속해 놓고 말도 안 한 게 부끄러워서 미안하다고 했다.',
  )
  note(s, t.sent ? '약속대로 낸 원서' : '약속하고 안 낸 원서', line, 'paper', true)
  return line
}
// 몇 년 뒤에 아이가 꺼내는 그때 그 원서 얘기
function applicationEcho(s, finalId) {
  const night = nightEcho(s, finalId)
  if (night) return night
  const dream = typeof seniorYear === 'undefined' ? '' : seniorYear.echo(s, finalId)
  if (dream) return dream
  const history = s.conversations || []
  const v =
    history.findLast((r) => r.id === finalId && r.resolved && r.sent) ||
    history.findLast((r) => r.resolved)
  if (!v) return dreamEcho(s, finalId)
  const name = '“' + colleges[v.id].title
  if (!v.sent && (v.promise || v.turnedDown))
    return name + ' 원서 안 낸 거 기억나? 나 그때 서운했어. 이제는 아닌데 그래도 한 번은 말하고 싶었어.”'
  if (v.sent && v.id === finalId)
    return name + ', 내가 원서 넣자고 했잖아. 그때 학교 지도를 하도 봐서 입학하는 날 아무한테도 길을 안 물어봤어.”'
  // 붙었는데 안 간 대학과 넣었다가 떨어진 대학은 할 말이 다르다.
  if (v.sent && v.year === Math.min(year(s), 10) && s.offers?.includes(v.id))
    return name + ', 내가 넣자고 해서 붙었는데 결국 안 갔잖아. 지금도 거기 갔으면 어땠을지 가끔 궁금해.”'
  if (v.sent) return name + ', 그때 원서 넣어 봐서 후회는 없어. 지금도 그 앞을 지나가면 괜히 한 번 보긴 해.”'
  return name + ' 얘기하다가 새벽 한 시 넘긴 날 있잖아. 그때 같이 고민해 줘서 고마웠어.”'
}

// ── 붙은 곳이 둘 이상이고 아이와 내 마음이 다른 밤 ──
// 화면은 admissions.js 의 waitView 가 그린다. s.collegeNight = { year, turn, week, mine, kid, final, how }
//   how  gave 바로 아이 말대로 · agreed 아이가 내 말을 받아들임 · yielded 아이가 버텨서 내가 보내 줌 · forced 내가 정함
// 아이가 왜 거기에 가고 싶은가. 고1 때 적어 붙인 대학, 직접 고른 원서, 배우고 싶은 과 순서로 본다.
function kidReason(s, kid, mine) {
  const c = colleges[kid],
    m = colleges[mine],
    goal = colleges[s.goal?.id],
    talk = currentApplicationTalk(s, s.admission === '정시')
  if (goal?.id === kid) return `“${c.school}${particle(c.school, '은/는')} 고1 때 내가 책상 앞에 이름 적어서 붙인 데잖아. 3년 동안 가고 싶었는데 이제 붙었어.”`
  if (goal?.school === c.school) return `“${c.school}이잖아. 고1 때부터 가고 싶던 학교야. 그때 적은 과는 아니어도 나는 여기 갈래.”`
  if (talk?.id === kid) return `“${c.title} 원서는 내가 넣자고 한 거잖아. 그냥 넣은 거 아니야. 진짜 다니고 싶어서 넣었어.”`
  if (c.major !== m.major) return `“나 ${c.major} 배우고 싶어. ${m.major}${particle(m.major, '은/는')} 엄마 아빠가 좋다고 한 거지 내가 좋다고 한 적은 없어.”`
  return `“붙은 날부터 ${c.school}만 생각했어. 학교도 가 봤는데 거기 다니는 내가 상상이 돼.”`
}
// 내가 다른 대학을 권하는 까닭. 화면에 적힌 돈과 통학과 맞아야 한다.
function myReason(s, kid, mine) {
  const a = offerCosts(s, colleges[mine]),
    b = offerCosts(s, colleges[kid])
  if (a.local && !b.local) return '집에서 다닐 수 있어서 방값이 안 들어'
  if (b.total - a.total >= 30) return '등록금이 덜 들어'
  if (colleges[mine].cut > colleges[kid].cut) return '점수가 더 높은 대학이라 나중에 도움이 될 거야'
  return `${colleges[mine].major} 쪽이 일자리 구하기가 낫대`
}
// 까닭을 듣고 아이가 마음을 바꿀까. 꿈꾸던 대학이면 좀처럼 안 바꾼다.
const kidYields = (s, kid) => s.신뢰 >= (colleges[s.goal?.id]?.school === colleges[kid].school ? 80 : 62)
function keepNight(s, row) {
  s.collegeNight = { year: year(s), turn: s.turn, week: weekNo(s), ...row }
}
function nightEcho(s, finalId) {
  const n = s.collegeNight
  if (!n || n.final !== finalId) return ''
  const kid = colleges[n.kid].title,
    mine = colleges[n.mine].title
  return tell(
    s,
    {
      gave: `“둘 다 붙은 날 밤에 {나}는 ${mine} 가라고 하려다가 내 말 듣고 바로 ${kid} 보내 줬잖아. 내가 고른 데라서 힘들 때도 남 탓을 못 했어.”`,
      agreed: `“나 원래 ${kid} 가고 싶었잖아. 그날 밤에 {나}가 왜 ${mine}인지 얘기해 줘서 마음 바꾼 거야. 가끔 ${kid} 갔으면 어땠을까 하긴 해.”`,
      yielded: `“{나}는 ${mine} 가라고 했는데 내가 끝까지 버텨서 ${kid} 갔잖아. 그날 밤에 등록 버튼 같이 누른 거 아직도 기억나.”`,
      forced: `“나 ${kid}도 붙었는데 그날 밤에 {나}가 ${mine}으로/로 정했잖아. 학교는 잘 다녔어. 근데 그 일은 꽤 오래 서운했어.”`,
    }[n.how],
  ).replace(/([가-힣])으로\/로/g, (_, w) => w + particle(w, '으로/로'))
}
// 원서를 두고 따로 한 이야기가 없는 집은 발표 뒤에 이야기한 꿈의 대학이 남는다.
function dreamEcho(s, finalId) {
  const c = colleges[s.goal?.id]
  if (!c || !['q2-dream-go', 'q2-dream-won', 'q2-dream-lost'].some((id) => s.seen?.[id] != null)) return ''
  if (finalId === c.id) return `“고1 때 책상 앞에 ${c.school} 적어서 붙였잖아. 입학하는 날 그 종이 사진부터 다시 봤어.”`
  if (s.seen['q2-dream-won'] != null) return `“나 ${c.school}도 붙었는데 안 갔잖아. 그 합격 화면 아직도 안 지웠어.”`
  return tell(s, `“${c.school} 못 간 거 {나}한테 얘기한 날 있잖아. 그날 말 안 했으면 더 오래 속상했을 거야.”`)
}
// ── 고1 때 책상 앞에 적어 붙인 대학이 어떻게 됐나 ──
//   go 그 대학에 간다 · won 붙었는데 안 간다 · near 같은 학교 다른 과에 간다 · fail 냈는데 떨어졌다 · none 원서를 못 냈다 · '' 아직 모른다
function dreamEnd(s) {
  const c = colleges[s.goal?.id]
  if (!c || year(s) !== 9 || s.turn < 117 || !s.outcomes || hiredNow(s)) return ''
  if (s.queue.some((q) => ['decisions', 'wait'].includes(q.kind))) return ''
  if (s.offers?.includes(c.id)) return s.registered === c.id ? 'go' : 'won'
  // 수시에 다 떨어진 집은 정시 발표까지 남았다.
  if (s.registered == null && !s.offers?.length && !juniorWon(s) && s.turn < 119) return ''
  if (colleges[s.registered]?.school === c.school) return 'near'
  return s.picks?.includes(c.id) || s.regular?.includes(c.id) ? 'fail' : 'none'
}
// 발표가 다 난 다음 주부터 한 주에 하나씩 연다. 달력에 없는 이야기라 여기서 줄에 세운다(story/stories-q2.js).
function collegeNights(s) {
  if (year(s) !== 9 || s.turn < 117 || s.end || s.queue.some((q) => q.kind === 'story' && q.id.startsWith('q2-'))) return
  const n = s.collegeNight,
    open = (id) => {
      if (!storyOf(id) || s.seen[id] != null) return false
      s.queue.unshift({ kind: 'story', id, week: s.week })
      if (s.stops?.length) s.stops[s.stops.length - 1]++
      return true
    },
    end = dreamEnd(s),
    told = ['q2-dream-go', 'q2-dream-won', 'q2-dream-lost'].some((id) => s.seen[id] != null)
  if (end && !told && open({ go: 'q2-dream-go', won: 'q2-dream-won' }[end] || 'q2-dream-lost')) return
  // 그 밤의 일은 2월에 한 번 더 나온다. 정시 발표가 난 집은 그다음 주다.
  if (n && n.year === year(s) && s.turn === 119 && weekNo(s) > n.week && s.registered === n.final)
    open({ gave: 'q2-night-kid', yielded: 'q2-night-kid', agreed: 'q2-night-mine', forced: 'q2-night-forced' }[n.how])
}
