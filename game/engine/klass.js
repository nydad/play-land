'use strict'
// 반 배정. 2월에 다음 학년의 반과, 아는 아이 셋이 같은 반인지가 정해진다. 화면은 yearturn.js 에 있다.
//   klass.deal(s)       2월에 한 번 정한다. 학교가 바뀌는 해(초6, 중3)와 고3에는 없다
//   klass.push(s)       단짝과 같은 반이면 그해 친구 사이가 가는 곳이 조금 높고, 다르면 낮다(course.js 의 pressure)
//   klass.far(s)        올해 단짝과 다른 반인가
//   klass.again(s, 글)   네 달 넘게 안 나온 친구의 이름표 앞에 누구인지 짧게 붙인 글. 이름표를 바꾸기 전에 부른다
//   klass.spoke(s, 글)   화면에 나간 글에 이름이 나온 친구를 s.named = { 이름: 달 } 에 적는다. 예전 저장에는 없다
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
  // 올해 단짝과 반이 갈렸나. 반을 안 정한 집은 갈리지 않은 것으로 본다.
  const far = (s) => buddyIn(s)?.same === false
  // ── 오랜만에 나온 친구 ──
  const old = (s) => (stage(s) ? '초등학교 때 같은 반이던' : year(s) > 2 ? '작년에 같은 반이던' : '')
  // 이름표마다 붙일 말. 빈 글이면 안 붙인다.
  const intros = {
    ...Object.fromEntries(Object.values(paths.tags).map((tag) => [tag, old])),
    친구: (s) => (palGone(s) ? '' : '단짝'),
    이웃: () => '옆집 사는',
    // 말문을 닫은 집의 부모는 아직 누구를 좋아하는지 모른다.
    그애: (s) => (!s.heart || !hearts.tells(s) || [affairNow(s), s.omen?.id].includes('leak') ? '' : s.heart.id === 'eraser' ? '초등학교 때 짝꿍이던' : { like: s.heart.id === 'refuse' ? '' : '{아이}이/가 좋아하는', dating: '{아이}이/가 사귀는', over: '{아이}이/가 전에 사귀던' }[hearts.state(s)] || ''),
  }
  const tagged = new RegExp('\\{(' + Object.keys(intros).join('|') + ')\\}')
  // ‘강릉에 사는 {이사친구}’처럼 글이 벌써 누구인지 말하면 그대로 둔다.
  const told = /((는|던|은|한|된|간|온|긴|둔|진|인)|단짝|짝꿍|친구|옆자리|옆집) $/,
    // ‘{아이}은/는’이나 ‘아침에는’은 꾸미는 말이 아니다.
    topic = /(\}은\/는|에는|에서는|오늘은) $/
  function again(s, raw) {
    const text = String((typeof raw === 'function' ? raw(s) : raw) ?? ''),
      at = tagged.exec(text)
    if (!at) return text
    const before = text.slice(0, at.index),
      name = nameTags[at[1]](s),
      last = s.named?.[name] ?? (at[1] in { 친구: 1, 이웃: 1, 그애: 1 } ? s.turn : s.seen?.['r-class'] ?? s.turn),
      // ‘재이가 재이가 좋아하는 유나’가 되지 않게, 같은 문장에 아이가 벌써 나왔으면 이름을 뺀다.
      full = s.turn - last > 4 ? intros[at[1]](s) : '',
      who = before.split(/[.?!”]/).at(-1).includes('{아이}') ? full.replace('{아이}이/가 ', '') : full
    // 아이가 한 말 안에서는 아이가 친구를 그렇게 부르지 않는다.
    const quoted = (before.match(/[“‘]/g) || []).length > (before.match(/[”’]/g) || []).length
    return !who || quoted || (told.test(before) && !topic.test(before)) || text.includes(who) || (/^(초|작)/.test(who) && /초[56]|초등학교|작년/.test(text)) ? text : before + who + ' ' + text.slice(at.index)
  }
  function spoke(s, text) {
    for (const tag of Object.keys(intros)) {
      const name = nameTags[tag](s)
      if (text.includes(name)) (s.named ||= {})[name] = s.turn
    }
  }
  globalThis.klass = { again, spoke, deal, push, mates, buddyIn, far, dealt, say: (s, row) => klassTalk(s, row) }
}
