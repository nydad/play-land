'use strict'
// 잠깐 하고 끄고 며칠 뒤에 다시 켜는 사람을 위한 것들. 앞으로 올 일과 걸려 있는 일을 한곳에서 묻는다.
//   visit.nextUp(s, 몇 개)  앞으로 올 일 [{ name, months, when }]. 가까운 것부터. when 은 '다음 달', '석 달 뒤' 같은 말
//   visit.hanging(s)        지금 걸려 있는 일 하나 { name, line } 또는 null
//   visit.rest()            여기까지 하고 첫 화면으로 간다. 저장은 저절로 된다
const visit = (() => {
  const later = ['이번 달', '다음 달', '두 달 뒤', '석 달 뒤', '넉 달 뒤']
  const whenOf = (months) => later[months] || months + '달 뒤'
  function nextUp(s, count = 2) {
    const list = [],
      add = (name, months) => name && !list.some((v) => v.name === name) && list.push({ name, months, when: whenOf(months) })
    const big = milestone(s)
    for (const month of comingUp(s, count + 1)) for (const name of month.names) add(name, month.turn - s.turn)
    if (big) add(big.name, big.months)
    return list.sort((a, b) => a.months - b.months).slice(0, count)
  }
  function hanging(s) {
    const a = affairNote(s)
    return a ? { name: a.name, line: a.word } : null
  }
  const rest = () => goHome()
  return { nextUp, hanging, rest }
})()
