'use strict'
// 승부수. 통하면 크게 얻고 안 통하면 조금 잃는 보기. 글은 story/dares.js 의 dares 에 이야기 번호로 모은다.
//   dares['s-jjajang'] = {
//     over   0~2. 본디 있던 보기 가운데 어느 자리와 바꿀까. 제일 안 고르는 자리에 넣는다
//     say    보기에 적힌 말          mark   방식(웃기, 함께 …). 아이가 그 방식을 좋아하는 줄 알아낸 집일수록 잘 통한다
//     to     누구한테 하는 일인가. 안 적으면 아이, 'partner' 면 짝이다. 짝한테 하는 일은 부부 사이를 본다
//     ask    고른 다음 얼굴을 보기 전에 읽는 한 문장. 통했는지 아직 모르는 데까지만 적는다
//     if     (s) => 이 집에서 말이 되나. 없어도 된다
//     win    { fx, then, face, who, place, tone, light, tag }  통한 날. 좋아지는 것의 합이 14 안팎
//     lose   같은 모양. 안 통한 날. 합이 -6 안팎. win 의 who, place 를 이어받지 않는다
//   }
//   bold.pick(s, e, by)   승부수를 넣은 보기 목록. 이 집, 이 이야기에 없으면 null
//   bold.odds(s, p)       { n: 통할 확률(%), say: ‘열 번에 일곱 번은 통해요’, why: 그렇게 보는 까닭 }. 화면에 적은 것과 셈이 같다
//   bold.often(n)         확률을 ‘일곱 번은’, ‘일곱 번 넘게’처럼 읽는다. 탈이 날 수 있는 보기도 이 말을 쓴다
// 셈은 calendar.js 의 choose 가 탈(risk)과 같은 길로 한다. 굴림은 집의 씨앗에서 나와서 껐다 켜도 같다.
{
  // 다섯 단위로 읽는다. 적힌 말을 그대로 믿어도 되게 확률도 다섯 단위로만 움직인다.
  const tries = { 5: '한 번', 10: '한 번', 15: '한두 번', 20: '두 번', 25: '두세 번', 30: '세 번', 35: '서너 번', 40: '네 번', 45: '네다섯 번', 50: '다섯 번', 55: '대여섯 번', 60: '여섯 번', 65: '여섯 번 넘게', 70: '일곱 번', 75: '일곱 번 넘게', 80: '여덟 번', 85: '여덟 번 넘게', 90: '아홉 번', 95: '아홉 번 넘게' }
  const times = (n) => tries[limit(Math.round(n / 5) * 5, 5, 95)],
    // ‘일곱 번은’, ‘일곱 번 넘게’. 넘게 뒤에는 은을 붙이지 않는다.
    often = (n) => times(n).replace(/번$/, '번은')
  // [싫어하는 줄 알아낸 아이, 좋아하는 줄 알아낸 아이]
  const why = {
    나서기: ['{아이}은/는 {나}이/가 나서면 창피해해요', '{아이}은/는 {나}이/가 나서 주면 든든해해요'],
    기다리기: ['{아이}은/는 말없이 기다리면 화난 줄 알아요', '{아이}은/는 기다려 주면 먼저 말을 해요'],
    밀기: ['{아이}은/는 더 하라고 하면 하던 것도 그만둬요', '{아이}은/는 조금 더 해 보라고 하면 신나서 해요'],
    쉬게: ['{아이}은/는 쉬라고 하면 자기가 못해서 그러는 줄 알아요', '{아이}은/는 쉬어도 된다고 하면 좋아해요'],
    돈: ['{아이}은/는 선물로 달래도 잘 안 풀려요', '{아이}은/는 갖고 싶던 걸 받으면 금세 풀려요'],
    아끼기: ['{아이}은/는 아끼자고 하면 시무룩해져요', '{아이}은/는 아끼자고 하면 먼저 싼 걸 찾아봐요'],
    함께: ['{아이}은/는 {나}이/가 붙어 있으면 답답해해요', '{아이}은/는 {나}이/가 옆에 있으면 좋아해요'],
    규칙: ['{아이}은/는 규칙을 정해 주면 더 하기 싫어해요', '{아이}은/는 규칙을 정해 주면 편해해요'],
    웃기: ['{아이}은/는 농담으로 넘기면 속상해해요', '{아이}은/는 농담에 잘 풀려요'],
    묻기: ['{아이}은/는 자꾸 물으면 입을 다물어요', '{아이}은/는 물어봐 주는 걸 좋아해요'],
    정보: ['{아이}은/는 {나}이/가 알아 온 얘기를 지루해해요', '{아이}은/는 {나}이/가 알아 온 걸 꼼꼼히 봐요'],
    맡기기: ['{아이}은/는 혼자 하라고 하면 헤매요', '{아이}은/는 맡겨 두면 더 잘해요'],
  }
  const signed = (list) => list.toSorted((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0]?.[1] || ''
  function odds(s, p) {
    let n = 45
    const says = []
    if (p.to === 'partner') {
      if (s.부부 >= 62) (n += 20), says.push([20, '요즘 우리 부부 사이가 좋아요'])
      if (s.부부 < 42) (n -= 15), says.push([-15, '요즘 우리 부부 사이가 서먹해요'])
      if (s.배우자 < 36) (n -= 10), says.push([-10, '{짝}이/가 많이 지쳐 있어요'])
      if (!says.length) says.push([0, '{짝} 기분에 달렸어요'])
    } else {
      const like = s.known?.[p.mark]
      if (like > 0) (n += 25), says.push([25, why[p.mark]?.[1]])
      if (like < 0) (n -= 20), says.push([-20, why[p.mark]?.[0]])
      if (!like) says.push([12, '{아이}이/가 이런 걸 좋아하는지 아직 몰라요'])
      // 성향을 알아낸 집은 그 방식을 좋아하는지 몰라도 어림이 맞는다.
      const known = natureCount(s)
      if (known > 4) (n += 10), says.push([13, '{아이}이/가 어떤 아이인지 이제 잘 알아요'])
      else if (known > 2) (n += 5), says.push([5, '{아이}이/가 어떤 아이인지 조금 알아요'])
      if (s.신뢰 >= 65) (n += 10), says.push([10, '{아이}과/와 나 사이가 좋아요'])
      if (s.신뢰 < 40) (n -= 10), says.push([-14, '{아이}과/와 나 사이가 서먹해요'])
    }
    n = limit(n, 20, 85)
    return { n, say: `열 번에 ${often(n)} 통해요`, why: tell(s, signed(says)) }
  }
  const both = (row) => /[{](짝|다른부모)[}]|셋이|셋 다/.test([row.say, row.ask, row.win.then, row.lose.then].map(String).join(' '))
  const made = new WeakMap()
  function pickOf(row) {
    if (!made.has(row)) {
      const { over, if: _, win, lose, ...p } = row
      made.set(row, { ...p, ...win, plain: true, dare: true, risk: { word: '안 통하면', ...lose, p: (s) => 1 - odds(s, p).n / 100 } })
    }
    return made.get(row)
  }
  // 짝이나 아이가 알아서 한 날에는 승부수가 없다. 따로 지내는 집에는 짝이 나오는 것을 넣지 않는다.
  function pick(s, e, by = '') {
    const row = (!by || by === 'me') && typeof dares !== 'undefined' && dares[e.id]
    if (!row || !e.pick[row.over] || s.sat || (row.if && !row.if(s)) || (on(s, 'separate') && both(row))) return null
    return e.pick.map((p, i) => (i === row.over ? pickOf(row) : p))
  }
  globalThis.bold = { pick, odds, times, often }
}
