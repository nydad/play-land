'use strict'
// 냉장고에 붙인 배치표. 이대로 자라면 원서 쓰는 가을에 어디쯤일지 어림하고, 아직 불이 켜진 칸을 고른다.
// 화면은 fridge.js 가 그린다. 여기서는 셈만 한다.
const rungs = [
  ['전문대', 0],
  ['지방', 47],
  ['수도권', 64],
  ['거점 국립', 70],
  ['서울', 76],
  ['서울 상위', 81],
  ['최상위', 85],
]
const rungOf = (score) => rungs.reduce((best, [, from], i) => (score >= from ? i : best), 0)
// 다섯 과목이 같은 학년 보통보다 몇 점 앞서나
const aheadBy = (s) => mean([0, 1, 2, 3, 4].map((k) => s[skills[k]])) - normOf(s)
// 석 달에 pace 점씩 늘면 months 달 뒤 또래보다 얼마나 더 앞서 있나. 또래도 그동안 자란다.
const gainOn = (s, pace, months) =>
  pace == null ? 0 : (pace * months) / 3 + normOf(s) - normOf({ ...s, turn: s.turn + months })
// 한 학년 삼백 명 가운데 몇 번째쯤인지. pace 를 주면 그 빠르기로 months 달을 보낸 뒤의 자리다.
// 백 명으로 세면 석 달에 한두 등밖에 안 움직여서, 어느 카드를 눌러도 같은 등수로 보인다.
const crowd = 300
const rankOf = (s, pace, months = 3) =>
  limit(Math.round(crowd / (1 + Math.exp((aheadBy(s) + gainOn(s, pace, months)) / 4.6))), 1, crowd - 1)
// 고3 9월에 대학이 볼 점수의 어림(대학 기준 점수와 같은 자). 예순네 집을 끝까지 돌려 맞춘 식이다.
// pace 는 석 달에 한 과목이 몇 점씩 느는지. 방향을 바꾸면 여기가 바뀐다.
function outlook(s, pace = s.pace ?? 1.5) {
  const t = s.turn,
    again = year(s) >= 10
  let mid, left
  // 수능을 본 뒤로는 시험 점수가 말한다. 재수하는 해에는 올해 본 모의고사가 먼저다.
  const exam =
    (again || s.sat) && ([...s.mock].reverse().find((m) => again && m.turn >= 120) || s.sat || s.mock.at(-1))
  if (exam) {
    // 정시 기준은 수시보다 석 점쯤 높다.
    mid = mean(colleges.filter((c) => c.regular === '수능').map((c) => regularScore(s, c, exam))) - 3.5
    left = again && !finished(s) ? Math.max(0, 128 - t) : 0
    return { mid, high: mid + 1 + left * 1.3, low: mid - 1 - left * 0.5, left }
  }
  left = Math.max(0, 114 - t)
  if (s.marks.length) mid = 73 - Math.max(0, t - 93) * 0.2 + 1.95 * (mean(s.marks) - 73) + 0.8 * (pace - 1.3)
  else
    mid =
      65.8 +
      (t - 24) * 0.035 +
      aheadBy(s) +
      (6.6 - (t - 24) * 0.055) * ((s.성실 - 55) / 10) +
      (3.6 - (t - 24) * 0.015) * (pace - 1.5)
  // 어릴수록 위아래로 멀리까지 열려 있다.
  return { mid, high: mid + 1.5 + left * 0.25, low: mid - 1.5 - left * 0.17, left }
}
// 자석을 지금보다 몇 칸 위에 붙였나. 한 칸 위가 제일 힘이 나고, 멀어질수록 아이가 눌린다.
const wishRung = (s) => s.magnet ?? 4
// 배치표는 초5 4월에 냉장고에 붙는다.
const pinned = (s) => s.flags.chart != null || s.turn > START + 3
function greedOf(s) {
  if (finished(s) || !pinned(s)) return 0
  return limit(wishRung(s) - rungOf(outlook(s).mid), -2, 4)
}
const greedStress = [-4, -2, 0, 2, 5, 9, 12],
  greedWill = [-4, -2, 0, 3, 0, -4, -7],
  greedPower = [0.97, 0.985, 1, 1.02, 1.035, 1.045, 1.05]
// 지금 이대로 시험을 보면 몇 등급쯤인지. 고비 옆에 붙는 짧은 말이라 등급을 매기는 시험이 있는 때만 적는다.
function paceWord(s) {
  if (finished(s) || stage(s) < 2 || !s.mock.length) return ''
  const grade = Math.round(mean(s.mock.slice(-2).flatMap((m) => m.scores.slice(0, 5).map((r) => r.grade))))
  return '요즘 모의고사로는 ' + grade + '등급쯤이에요'
}
// 지금 칸 안에서 어디쯤인지(0~7). 원서 쓸 때의 어림에 앞으로 months 달 동안 또래보다 앞서는 만큼을 더한다.
// 카드를 바꿔도 칸 이름은 좀처럼 안 바뀌지만, 이 자리는 등수와 같은 쪽으로 조금씩 움직인다.
function spotOf(s, mid, pace, months) {
  const i = rungOf(mid),
    from = i ? rungs[i][1] : 30,
    to = rungs[i + 1]?.[1] ?? 91
  return i + limit((mid + gainOn(s, pace, months) - from) / (to - from), 0.1, 0.9)
}
// 화면에 그릴 일곱 칸. 정보가 모자라면 지금 자리는 흐릿하다.
function ladder(s, pace, months) {
  const { mid, high, low, left } = outlook(s, pace),
    now = rungOf(mid),
    top = rungOf(high),
    // 원서를 낸 뒤로는 낸 곳과 붙은 곳이 보인다.
    sent = (year(s) >= 10 && s.regular?.length ? s.regular : [...(s.picks || []), ...(s.regular || [])])
      .map((id) => colleges[id])
      .filter(Boolean),
    home = colleges[s.registered]
  return {
    mid,
    now: home ? rungOf(home.bar) : now,
    top,
    left,
    rank: rankOf(s),
    then: rankOf(s, pace, months),
    spot: spotOf(s, mid, pace, months),
    wish: wishRung(s),
    greed: greedOf(s),
    dream: s.goal ? rungOf(colleges[s.goal.id].bar) : -1,
    clear: s.정보 >= 20 || year(s) >= 9,
    near: s.정보 >= 45 || year(s) >= 9,
    // 다음 칸까지 몇 점
    gap: now < 6 ? Math.max(1, Math.round(rungs[now + 1][1] - mid)) : 0,
    cells: rungs.map(([name, from], i) => ({
      name,
      mail: sent.filter((c) => rungOf(c.bar) === i).length,
      won: !!home && rungOf(home.bar) === i,
      state: home
        ? rungOf(home.bar) === i
          ? 'lit'
          : 'off'
        : i > top
          ? 'off'
          : (rungs[i + 1]?.[1] ?? 200) <= low
            ? 'safe'
            : 'lit',
    })),
  }
}
// 달이 바뀔 때 맨 위의 불이 꺼지거나 다시 켜지면 그 주에 한 줄로 알린다.
function checkLamps(s) {
  if (finished(s) || year(s) >= 10 || !pinned(s)) return
  const top = rungOf(outlook(s).high),
    was = s.lamp ?? top
  // 두 칸 사이에서 다달이 깜박이는 집이 있다. 한 번 알린 불은 넉 달 뒤에도 달라져 있을 때만 다시 알린다.
  s.lamp = was
  if (top === was || s.turn - (s.lampTold ?? -9) < 4) return
  s.lamp = top
  s.lampTold = s.turn
  s.lampNews = { from: was, to: top, turn: s.turn }
}
// [글, 표정, 옆에 선 사람, 이 집에 맞을 때만(s, 칸)]. ‘또’, ‘다시’가 든 줄은 그런 적이 있는 집에서만 나온다.
const lampOnce = (s, way) => (s.count['lamp/' + way] || 0) > 0
const lampLines = {
  off: [
    ['냉장고 배치표에서 ‘{칸}’ 칸의 불이 꺼졌다. 지금대로면 못 간다는 뜻이다. 내 자석이 붙어 있는 칸인데 떼야 하나 고민이다.', 'worry', 'me', (s, k) => wishRung(s) === k],
    ['냉장고 배치표에서 ‘{칸}’ 칸의 불이 꺼졌다. 지금대로면 못 간다는 뜻이라 냉장고를 열 때마다 마음이 무겁다.', 'worry', 'me'],
    ['갈 수 있는 대학이 줄었다. 배치표에서 ‘{칸}’ 불이 꺼졌는데, {짝}이/가 보더니 학원을 하나 더 알아봐야 하나 했다.', 'tired', 'partner'],
    ['배치표에서 ‘{칸}’ 칸이 어두워졌다. 지금 성적으로는 어렵다는 뜻이다. {아이}한테 말을 할지 말지 며칠째 고민 중이다.', 'worry', 'me'],
    ['갈 수 있는 대학이 줄어서 배치표 ‘{칸}’ 칸이 어두워졌다. {아이}이/가 먼저 보고는 아무 말 없이 물만 마시고 들어갔다.', 'calm', 'child'],
    ['배치표에서 ‘{칸}’ 불이 꺼졌다. 지금대로면 어렵다는 뜻이다. {짝}도 봤을 텐데 저녁 먹는 내내 우리 둘 다 딴 얘기만 했다.', 'calm', 'partner'],
    ['배치표의 ‘{칸}’ 칸이 또 어두워졌다. 지금 성적으로는 어렵다는 뜻이다. 저번에도 이러다 다시 켜졌으니 좀 기다려 보기로 했다.', 'worry', 'me', (s) => lampOnce(s, 'on')],
    ['지금 성적으로는 어렵다고 배치표에서 ‘{칸}’ 불이 꺼졌다. 배치표를 떼 버릴까 하다가, 안 본다고 성적이 오르는 것도 아니라서 그냥 뒀다.', 'tired', 'me'],
    ['성적이 제자리라 배치표에서 ‘{칸}’ 불이 꺼졌다. 이대로면 못 간다는 뜻이다. 학원비를 이만큼 쓰는데 왜 이러나 싶어 속이 상했다.', 'worry', 'me', (s) => has(s, 'academy')],
    ['원서 쓸 날이 얼마 안 남았는데 지금 성적으로는 어렵다고 배치표에서 ‘{칸}’ 불이 꺼졌다. 다른 학교도 알아보느라 밤늦게까지 못 잤다.', 'worry', 'me', (s) => year(s) === 9],
    ['아직 초등학생인데 이대로면 ‘{칸}’은 어렵다고 배치표 불이 꺼지니 속이 상한다. 벌써 이럴 일인가 하면서도 자꾸 눈이 간다.', 'worry', 'me', (s) => year(s) < 4],
    ['{아이}이/가 배치표를 보더니 ‘{칸}’ 불은 왜 꺼졌냐고 물었다. 또래들이 더 빨리 늘어서 그렇다고 말해 주기가 참 어려웠다.', 'calm', 'child'],
  ],
  on: [
    ['배치표에 ‘{칸}’ 불이 다시 켜졌다. 아직 갈 수 있다는 뜻이다. 그동안 속을 끓였는데 한시름 놨다.', 'cheer', 'me', (s) => lampOnce(s, 'off')],
    ['배치표 ‘{칸}’ 칸에 불이 들어왔다. 지금대로면 거기도 해 볼 만하다는 뜻이다. {짝}한테 사진을 찍어 보냈더니 바로 전화가 왔다.', 'cheer', 'me'],
    ['배치표에 ‘{칸}’ 불이 다시 켜진 걸 {아이}이/가 먼저 봤다. “{나}, 이거 고장 난 거 아니지?”', 'cheer', 'child', (s) => lampOnce(s, 'off')],
    ['배치표 ‘{칸}’ 칸에 불이 켜졌다. 지금대로면 해 볼 만하다는 뜻이다. {아이}한테는 부담될까 봐 오늘 저녁에 고기나 먹자고만 했다.', 'cheer', 'me'],
    ['배치표에서 ‘{칸}’ 불이 돌아왔다. 지금대로면 거기까지는 해 볼 만하다. 그동안 고생한 게 헛일은 아니었다.', 'cheer', 'me', (s) => lampOnce(s, 'off')],
    ['{짝}이/가 배치표를 보더니 이제 ‘{칸}’도 해 볼 만하다고, 불이 들어왔다고 나를 불렀다. 둘이 냉장고 앞에 서서 좋아했다.', 'cheer', 'partner'],
    ['배치표에 ‘{칸}’ 불이 켜졌다. 지난번에도 켜졌다가 도로 꺼진 적이 있어서 이번에는 덜 좋아하기로 했다.', 'calm', 'me', (s) => lampOnce(s, 'on') && lampOnce(s, 'off')],
    ['배치표 ‘{칸}’ 칸이 밝아졌다. {아이}이/가 그거 보라면서 으스댄다. 오늘은 실컷 으스대게 뒀다.', 'cheer', 'child'],
    ['‘{칸}’까지 배치표 불이 켜졌다. 또래보다 조금 더 늘었다는 뜻이라는데, 고3까지 이대로만 갔으면 좋겠다.', 'cheer', 'me', (s) => year(s) < 9],
  ],
}
function lampLine(s) {
  const news = s.lampNews
  if (!news || s.turn !== news.turn) return null
  s.lampNews = null
  const up = news.to > news.from,
    way = up ? 'on' : 'off',
    cell = up ? news.to : news.from,
    told = ((s.lampUsed ||= {})[way] ||= []),
    // 한 판에 같은 말은 한 번만. 다 쓴 뒤에는 말없이 불만 바뀐다.
    row = pickOne(
      s,
      'lamp/' + cell,
      lampLines[way].filter(([t, , , ok], i) => !told.includes(i) && (!ok || ok(s, cell)) && !(on(s, 'separate') && t.includes('{짝}'))),
    )
  s.count['lamp/' + way] = (s.count['lamp/' + way] || 0) + 1
  if (!row) return null
  told.push(lampLines[way].indexOf(row))
  const [t, face, who] = row
  return {
    act: 'lamp',
    text: tell(s, t, { 칸: rungs[cell][0] }),
    out: null,
    day: null,
    key: '',
    place: 'kitchen',
    who,
    face,
    run: up ? 'cheer' : 'walk',
    emote: up ? '반짝' : '',
    light: '',
    moved: [],
  }
}
