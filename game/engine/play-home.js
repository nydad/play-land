'use strict'
// 큰일이 풀리는 날. 아이가 겪은 큰일이 잘 끝나는 이야기 바로 앞에서, 그동안 내가 해 준 것 가운데 제일 고마웠던 것을 맞힌다.
// 카드는 큰일을 겪는 동안 내가 직접 고른 것(affairs.js 의 keepSay)이고, 정답은 그 가운데 일을 가장 많이 가라앉힌 것이다.
// 끝나는 화면이 까닭으로 적는 것(bigForms.reason)과 언제나 같다.
//   thanksPlay.cards(s)          [{ title, say, turn, n, right }] 겪은 차례대로 셋이나 넷. 놀이를 열 수 없으면 null
//   thanksPlay.remark(s, cards)  처음에 흘리는 한마디. hint(s, cards) 는 물어봤을 때의 힌트
//   thanksPlay.result(s, how)    how: first 한 번에 맞혔다 · late 힌트를 들었거나 두 번째에 맞혔다 · miss 못 맞혔다
const thanksPlay = (() => {
  const least = 3,
    most = 2
  // 날짜가 정해진 일(clock)은 할 일을 다 해서 끝난 것이라 뺀다. 여기 적은 셋은 끝나는 이야기에서야 결과를 알게 된다.
  const late = ['insult', 'rival', 'susi']
  const bare = (say) => say.replace(/^“([^“”]*)”$/, '$1')
  function cards(s) {
    const says = s.affair?.says
    if (!says?.length) return null
    const best = (s.affair.turns || []).reduce((x, y) => (y.n < (x?.n ?? 0) ? y : x), null),
      rows = says.filter((r, i) => says.findIndex((q) => q.say === r.say) === i)
    if (!best || rows.length < least || !rows.some((r) => r.say === best.say)) return null
    const others = rows.filter((r) => r.say !== best.say).slice(-3)
    return rows.filter((r) => r.say === best.say || others.includes(r)).map((r) => ({ ...r, right: r.say === best.say }))
  }
  function front(s, id) {
    const e = affairOf(s)
    return (
      !!e &&
      e.who === 'child' &&
      e.good === id &&
      (s.affair.form || 'why') !== 'clock' &&
      !late.includes(s.affair.id) &&
      s.affair.heat < 56 &&
      !awayNow(s) &&
      (eventPlays.last(s, 'thanks')?.count || 0) < most &&
      !!cards(s)
    )
  }
  // 아이가 하는 말은 모두 카드에 적힌 것으로 짐작할 수 있다: 언제였는지, 내가 한 것이 말인지 일인지.
  const spokenCard = (r) => /^“/.test(r.say)
  // 처음에 흘리는 한마디. 카드를 몇 장은 빼 주지만 하나로 좁히지는 않는다.
  function remark(s, list) {
    const right = list.find((r) => r.right),
      alike = list.filter((r) => spokenCard(r) === spokenCard(right)).length
    if (alike > 1 && alike < list.length) return tell(s, spokenCard(right) ? '{나}이/가 그때 해 준 말이 아직도 생각나.' : '무슨 말을 했는지는 잊어버렸는데, {나}이/가 그날 해 준 건 기억나.')
    return list[0].right ? '요즘 일은 아니고 좀 된 거야.' : '맨 처음에 해 준 건 아니야.'
  }
  // 물어보면 언제쯤이었는지 말한다.
  function hint(s, list) {
    const at = list.findIndex((r) => r.right),
      m = month(list[at])
    if (at === 0) return '나 처음에 제일 힘들어할 때 있잖아. 그때야.'
    if (at === list.length - 1) return '얼마 안 됐어. 이 중에 제일 요즘 일이야.'
    return list.filter((r) => month(r) === m).length === 1 ? `그때가 ${m}월이었어.` : '처음도 아니고 요즘도 아니고, 그 중간쯤이야.'
  }
  const heat = (s) => ({ worst: bigForms.wordOf(s.affair.peak), now: bigForms.wordOf(s.affair.heat) })
  const worth = { first: '신뢰+6 스트레스-5', late: '신뢰+4 스트레스-4', miss: '신뢰+2 스트레스-4' }
  function result(s, how) {
    const say = bare(cards(s).find((r) => r.right).say),
      end = how === 'miss' ? '나는 까맣게 잊고 있었다.' : '나는 별생각 없이 한 일인데, 그날 일을 하나도 안 잊고 있었다.'
    return {
      title: '제일 고마웠던 것',
      body: `‘${say}’. {아이}은/는 그게 제일 고마웠단다. ${end}`,
      album: `‘${affairOf(s).name}’ 일을 겪고 나서 {아이}이/가 제일 고마웠다고 한 것: ‘${say}’`,
      fx: worth[how],
      scene: { place: 'kitchenNight', who: 'child', face: how === 'miss' ? 'giggle' : 'home', tone: 'smile', light: 'night' },
      keep: { how, say, count: (eventPlays.last(s, 'thanks')?.count || 0) + 1 },
    }
  }
  eventPlays.add('thanks', { name: '제일 고마웠던 것', front, auto: (s) => result(s, 'late') })
  return { cards, remark, hint, result, heat, least, front }
})()
