'use strict'
// 원서를 정말 낼 때 접수 번호를 한 번만 만든다. 두 번 부르면 null 이다.
function issueReceipts(s, regular, entries, fee) {
  const group = datesFor(s).year + '학년도 ' + (regular ? '정시' : '수시')
  const records = (s.submissions ??= [])
  if (records.some((x) => x.group === group)) return null
  const receipt = {
    group,
    turn: s.turn,
    amount: entries.length * fee,
    applications: entries.map((id, i) => ({
      id,
      label: colleges[id].title,
      code: 'K' + datesFor(s).year + (regular ? 'B' : 'A') + String(i + 1).padStart(2, '0'),
    })),
  }
  records.push(receipt)
  return receipt
}
// 6.0을 만들던 때까지는 마지막 날 빠진 원서를 찾는 놀이(deadline)가 있었다. 거기서 끈 저장은 고른 원서를 다 낸 것으로 치고 지나간다.
function endDeadline(s, item) {
  const list = s[item.regular ? 'regular' : 'picks'],
    lost = s.flags.missedMail
  // 여섯 시를 넘겼다는 글을 읽다가 끈 집에는 뺀 한 장을 돌려준다.
  if (item.won === false && lost?.year === year(s) && !!lost.regular === !!item.regular) {
    if (!list.includes(lost.id)) list.push(lost.id)
    delete s.flags.missedMail
  }
  s.flags.practiceTurn = s.turn
}
