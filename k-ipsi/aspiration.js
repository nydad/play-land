'use strict'
// 입학 결과를 모르는 시점의 희망 원서. 추첨된 경쟁선, 합격 판정, 진학 후 결과는 참조하지 않는다.
const wishLines = {
  의예과: [
    '병원에서 다음 사람 부르는 소리가 들려도, 아직 할 말이 남은 사람을 알아보는 의사가 되고 싶어.',
    '몸이 아픈 이유를 그림으로 설명해 주던 선생님 있잖아. 나도 그만큼 알고 싶어.',
  ],
  약학과: [
    '약국에서 설명 듣고도 집에 와서 자꾸 봉투를 뒤집어 보잖아. 그런 걸 바꿔 보고 싶어.',
    '같은 성분인데 한 알은 물에 녹고 한 알은 한참 걸려. 그걸 만드는 일이 궁금해.',
  ],
  치의예과: [
    '치과 갈 때 바늘보다 소리가 더 무서웠어. 치료 순서를 먼저 설명해 주는 사람이 되고 싶어.',
    '이를 본뜨고 나면 윗니랑 아랫니가 어떻게 딱 맞게 만들어지는지 궁금했어.',
  ],
  한의예과: [
    '아픈 날 뭘 먹었는지 어떻게 잤는지 물어보는 게 좋았어. 그런 질문을 배워 보고 싶어.',
    '한약재 이름이 같은데 어느 부분을 쓰느냐에 따라 달라진대. 들어 보고 싶은 수업이 있어.',
  ],
  간호학: [
    '새벽에 아픈 사람이 다시 혼자가 된 기분이 안 들었으면 좋겠어.',
    '교대할 때 뭘 말해야 다음 사람이 놓치지 않을까. 그게 궁금해서 수업표를 찾아봤어.',
  ],
  컴퓨터공학: [
    '우리 학교 시간표 앱 있잖아. 진짜 쓰는 친구들이랑 다시 만들어 보고 싶어.',
    '한 시간 동안 안 되던 게 한 줄 고치니까 되더라. 그날 저녁도 잊어버렸어.',
  ],
  경영학: [
    '축제 때 줄이 더 긴 반이 꼭 돈을 많이 버는 건 아니었어.',
    '재료가 남으면 잘 팔아도 손해더라. 장부랑 행사 사진을 같이 보니까 재밌었어.',
  ],
  언론영상: [
    '인터뷰를 해 보니까 질문 한 줄을 바꿀 때마다 대답도 달라져.',
    '같은 장면 순서만 바꿨는데 주인공이 달라 보여. 편집을 더 해 보고 싶어.',
  ],
  국어국문: [
    '친구랑 같은 소설을 읽었는데 밑줄 친 데가 하나도 안 겹쳤어.',
    '할머니가 쓰는 말 중에 사전에서 못 찾은 게 있어. 직접 모아 보고 싶어.',
  ],
  경제학: [
    '어떤 날은 버스 한 대 늘리는 게 요금을 낮추는 것보다 낫대. 왜 그런지 알고 싶어.',
    '우리 동네 월세랑 가게 수를 표로 만들어 봤는데, 같이 움직이다가 딱 한 번 어긋나.',
  ],
  반도체공학: [
    '부품을 나눠 만들고 마지막에 맞춰 보는 과정에 끼고 싶어.',
    '작은 먼지 하나 때문에 얼마나 많은 게 달라지는지 실습해 보고 싶어.',
  ],
  기계공학: [
    '고장 난 선풍기를 고쳐 줬을 때 엄청 뿌듯했어. 이번엔 직접 만들고 싶어.',
    '자전거 변속할 때 소리가 나면 꼭 내려서 들여다보게 돼.',
  ],
  사회복지: [
    '도움받을 수 있는데 그걸 몰라서 못 받는 일부터 줄이고 싶어.',
    '우리 동네에 복지관은 있는데 올라가는 길에 계단이 많아. 그 길부터 확인하고 싶어.',
  ],
  시각디자인: [
    '축제 안내판을 새로 붙였더니 길 물어보는 사람이 진짜 줄었어.',
    '글자를 똑같이 써도 간격 때문에 전혀 다른 목소리로 읽히더라.',
  ],
  콘텐츠제작: [
    '엔딩 자막에 같이 만든 사람 이름이 올라가는 게 아직도 좋아.',
    '가족 영상에 현관문 소리만 남겨 봤더니 그날이 더 잘 생각나더라.',
  ],
  체육교육: [
    '팀 뽑을 때 늘 마지막에 남는 애도 같이 뛰게 하고 싶어.',
    '같은 설명을 다른 시범으로 보여 주면 금방 알아듣는 친구가 있어.',
  ],
  환경공학: [
    '비 온 뒤 하천에 거품이 왜 생기는지 직접 재서 동네에 알려 주고 싶어.',
    '물이 지나가는 길을 지도에 그렸는데, 우리 동네가 생각보다 넓더라.',
  ],
  자율전공: [
    '처음부터 하나만 골라야 한다면 못 가 본 수업이 계속 생각날 것 같아.',
    '관심 있는 두 전공이 딱 붙어 있어. 같이 들을 수 있는 시간표를 벌써 그려 봤어.',
  ],
  소프트웨어: [
    '급식 메뉴를 읽어 주는 기능 하나가 친구한테 제일 편했대.',
    '지난주에 쓴 코드를 다시 보니까 더 짧게 만들 수 있겠더라.',
  ],
  문화기획: [
    '동네 작은 무대에 올릴 팀을 직접 찾아보고 싶어.',
    '책 한 권 소개하는 행사에도 조명하고 의자 간격이 중요하대.',
  ],
  식품영양: [
    '밥을 같이 못 먹는 친구까지 생각해서 식단을 짜 보고 싶어.',
    '급식에 같은 재료가 또 나왔는데 씹는 느낌이 완전히 달라. 왜 그런지 알고 싶어.',
  ],
  AI융합: [
    '우리 집 목소리를 잘 못 알아듣는 기계가 있어. 누구 목소리로 배웠는지 궁금해.',
    '표본을 바꿨더니 결과가 거꾸로 나왔어. 왜 그런지 끝까지 확인하고 싶어.',
  ],
  초등교육: [
    '어떤 애들은 질문하고 싶을 때 손을 못 들어. 예전의 내가 그랬거든.',
    '나눗셈을 처음 가르칠 때 어떤 물건을 세어 보면 좋을지 벌써 생각했어.',
  ],
  심리학: [
    '고개를 끄덕이는 게 항상 동의한다는 뜻은 아니잖아. 제대로 듣는 법을 더 배우고 싶어.',
    '설문 문항 한 단어를 바꾸면 대답이 바뀌는 이유를 알아보고 싶어.',
  ],
  실용음악: [
    '혼자 맞춘 박자가 합주 때 한 번에 딱 맞는 순간을 또 느끼고 싶어.',
    '반주에 소리 하나를 빼니까 듣고 싶던 선율이 그제야 들려.',
  ],
}
function currentApplicationTalk(s, regular) {
  return s.conversations?.find((v) => v.year === year(s) && v.regular === regular)
}
function childCard(s, regular) {
  const existing = currentApplicationTalk(s, regular)
  if (existing) return colleges[existing.id]
  const t = s.temper
  const choices = colleges.filter(
    (c) => c.field === mainTrack(s) && (regular ? !eligibility(s, c) : !canApply(s, c.id, [])),
  )
  const wish = (c) => {
    const estimate = regular ? regularScore(s, c) : earlyScore(s, c)
    const delta = estimate - (regular ? c.cut : c.bar)
    const commute = nearby(s.area, c.area)
    const cost = offerCosts(s, c)
    // 관심 계열 안에서 도전 성향, 집에서 통학할 수 있는지, 요즘 활동과 닮았는지로 순서를 정한다.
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
    return (
      -Math.min(8, Math.abs(delta - target) * 0.32) +
      (commute ? (s.피로 >= 55 || t.sensitive ? 4 : 1.5) : 0) +
      (s.현금 < cost.total && cost.fee < 350 ? 2 : 0) +
      Math.min(recent * 0.65, 3) +
      roll(s, '내가 접은 원서' + c.id) * 5
    )
  }
  return choices.map((c) => [c, wish(c)]).sort((a, b) => b[1] - a[1])[0]?.[0]
}
function discussApplication(s, regular, promise) {
  if (currentApplicationTalk(s, regular) || s.extra.부모시간 + 2 > s.personalHours) return null
  const c = childCard(s, regular)
  if (!c) return null
  const row = { year: year(s), regular, id: c.id, promise, when: stamp(s) }
  ;(s.conversations ??= []).push(row)
  s.extra.부모시간 += 2
  const words = promise
    ? '“꼭 합격하겠다는 건 아니야. 한 장은 내가 고르게 해 줘서 고마워.”'
    : s.temper.order
      ? '“왜 이 수업이 듣고 싶은지부터 적어 볼게. 비교할 때 그 줄부터 보자.”'
      : '“아직 바뀔 수도 있어. 그래도 여길 왜 고른 건지 이제 알겠지?”'
  applyEffects(s, promise ? '열정+2' : '스트레스-2')
  note(s, c.title + ' 이야기를 나눴다', words, 21, true)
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
  const line = t.sent
    ? '“접수증이 진짜 나왔네.” 지원 목록의 한 줄을 아이가 직접 표시했다.'
    : '“빠진 거 알아. 안 될 수도 있다고 미리 얘기해 줬으면 좋았을 텐데.”'
  note(s, t.sent ? '직접 고른 한 장' : '접수증에 없는 이름', line, 21, true)
  return line
}
function applicationEcho(s, finalId) {
  const history = s.conversations || []
  const v =
    history.findLast((r) => r.id === finalId && r.resolved && r.sent) ||
    history.findLast((r) => r.resolved)
  if (!v) return ''
  const name = colleges[v.id].title
  if (!v.sent && v.promise)
    return (
      '“' + name + ' 지원 얘기 기억해? 그때 못 한 얘기가 아직 있어. 언제 한 번 같이 앉아서 해 보자.”'
    )
  if (v.sent && v.id === finalId)
    return '“' + name + ' 얘기를 제일 먼저 꺼냈던 날 기억하지? 그땐 수업표를 열 번도 더 봤어.”'
  if (v.sent)
    return (
      '“' +
      name +
      ' 원서에 내 이름을 쓴 건 잘한 것 같아. 다른 길로 와서도 그때 하려던 일은 종종 생각해.”'
    )
  return '“' + name + ' 수업표 펴고 같이 고민하던 거 기억해? 내 생각을 끝까지 얘기한 날이었어.”'
}
