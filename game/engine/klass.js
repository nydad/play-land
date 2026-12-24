'use strict'
// 반 배정. 2월에 다음 학년의 반과, 아는 아이 셋이 같은 반인지가 정해진다. 화면은 yearturn.js 에 있다.
//   klass.deal(s)       2월에 한 번 정한다. 학교가 바뀌는 해(초6, 중3)와 고3에는 없다
//   klass.push(s)       단짝과 같은 반이면 그해 친구 사이가 가는 곳이 조금 높고, 다르면 낮다(course.js 의 pressure)
//   klass.say(s, row)   이름표를 뒤집었을 때의 한 줄
// s.klass 는 { turn, y, cls, list: [{ who, name, cls, same }] } 이고 y 는 그 반에서 지낼 학년이다.
{
  const dealt = [2, 4, 5, 7, 8]
  const counts = [6, 8, 9]
  // 아는 아이라고 부를 수 있는 아이만 넣는다. 지금 다투는 중이거나 전학으로 멀어진 아이는 뺀다.
  function mates(s) {
    const y = year(s),
      list = [],
      taken = new Set([s.name]),
      add = (who, name, odds) => {
        if (!name || taken.has(name) || list.length > 2) return
        taken.add(name)
        list.push({ who, name, odds })
      }
    if (!(s.affair && affairFaces[affairNow(s)]?.with === '단짝')) add('buddy', buddyName(s), 0.45)
    const heart = hearts.state(s)
    if (['like', 'dating'].includes(heart)) add('crush', crushName(s), 0.35)
    if (y < 6 ? s.flags?.moved == null : yearDays.together(s)) add('neighbor', neighborName(s), 0.35)
    if (y < 6 && s.seen?.['r-class'] != null && paths.near(s)) add('pal', paths.nameOf(s, pickOne(s, 'klass/pal', paths.four(s), y)), 0.4)
    return list
  }
  function deal(s) {
    const y = year(s)
    if (!dealt.includes(y)) return null
    if (s.klass?.y === y + 1) return s.klass
    const total = counts[stage(s)],
      cls = 1 + Math.floor(roll(s, 'klass/no', y) * total)
    const list = mates(s).map(({ who, name, odds }) => {
      const same = roll(s, 'klass/' + who, y) < odds,
        step = 1 + Math.floor(roll(s, 'klass/far/' + who, y) * (total - 1))
      return { who, name, same, cls: same ? cls : ((cls - 1 + step) % total) + 1 }
    })
    s.klass = { turn: s.turn, y: y + 1, cls, list }
    return s.klass
  }
  const buddyIn = (s) => (s.klass?.y === year(s) ? s.klass.list.find((r) => r.who === 'buddy' && r.name === buddyName(s)) : null)
  function push(s) {
    const row = buddyIn(s)
    return row ? (row.same ? 4 : -3) : 0
  }
  globalThis.klass = { deal, push, mates, buddyIn, dealt, say: (s, row) => klassTalk(s, row) }
}
