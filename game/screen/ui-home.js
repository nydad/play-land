'use strict'
// ‘큰일이 풀리는 날’의 화면. 셈과 글은 engine/play-home.js
eventPlays.view('thanks', (item) => {
  const { pick, save, board, intro, close, face, bar, fresh } = playKit,
    { t, sfx } = miniKit,
    at = playKit.at(item),
    night = { place: 'kitchenNight', who: 'child', face: 'home', light: 'night' },
    list = thanksPlay.cards(s)
  // 카드로 쓸 일이 없어진 저장이면 놀이 없이 이야기로 간다.
  if (!list) return playKit.skip(item)
  const go = (bits) => {
    save(item, bits)
    eventPlays.open('thanks', item)
  }
  const top = (left, right = '') => `<div class="pl-top"><b>${t(left)}</b>${right ? `<span>${right}</span>` : ''}</div>`
  const said = (text, mood) => `<div class="pl-talk">${face('child', mood, 60)}<p class="pl-say" aria-live="polite">${t(text)}</p></div>`
  const card = (r) => `<small>${stamp(r)}, ${r.title}</small><span>${r.say}</span>`
  const steps = {
    ask() {
      const wrong = at.wrong || [],
        // 도움이 안 됐던 날을 고르면 아이가 그렇게 말한다.
        no = wrong.length ? (list[wrong[0]].n > 0 ? '“그날은 더 힘들었는데. 다른 거.”' : '“아니, 그것도 좋았는데 그거 말고.”') : ''
      const guess = (i) => () => {
        const done = list[i].right ? (wrong.length || at.hint ? 'late' : 'first') : wrong.length ? 'miss' : ''
        sfx(list[i].right ? 'success' : 'bad')
        go(done ? { step: 'end', how: done } : { step: 'ask', wrong: [i] })
      }
      board({
        pic: true,
        scene: { ...night, face: wrong.length ? 'giggle' : 'shy' },
        html:
          `<div class="pl pl-thanks">${top('제일 고마웠던 것은?', wrong.length ? '한 번 더' : '')}` +
          said([no, `“${at.hint ? thanksPlay.hint(s, list) : thanksPlay.remark(s, list) + (no ? '' : ' 뭐게?')}”`].filter(Boolean).join(' '), wrong.length ? 'giggle' : 'shy') +
          `<div class="pl-cards">${list
            .map((r, i) => (wrong.includes(i) ? `<button type="button" class="pl-flip" data-open data-state="off" disabled>${card(r)}</button>` : pick(card(r), guess(i), 'pl-flip', i === list.findIndex((_, n) => !wrong.includes(n))).replace('<button', '<button data-open')))
            .join('')}</div>` +
          `<div class="pl-foot">${at.hint ? '' : pick('힌트 하나만 줘', () => go({ step: 'ask', hint: true }), 'pale wide')}</div></div>`,
      })
    },
    end() {
      const how = at.how,
        right = list.find((r) => r.right),
        heat = thanksPlay.heat(s),
        text =
          how === 'miss'
            ? '“이거야. {나}은/는 까먹었지?” 정말 까먹고 있었다. 나한테는 그냥 지나간 날이었다.'
            : '“맞아. 그거.” {아이}이/가 웃다가 눈을 비볐다. “그날 진짜 다 싫었거든. 근데 그거 하나는 좋았어.”'
      board({
        pic: true,
        scene: { ...night, face: how === 'miss' ? 'giggle' : 'home' },
        html:
          `<div class="pl pl-thanks">${top('제일 고마웠던 것')}` +
          `<div class="pl-big"><div class="pl-flip" data-open data-fresh>${card(right)}</div></div>` +
          `<p class="pl-text">${t(text)}</p>` +
          `<div class="pl-heat">${bar('제일 힘들던 때', s.affair.peak, heat.worst, 'low')}${bar('오늘', s.affair.heat, heat.now)}</div>` +
          `<div class="pl-foot">${pick('확인', () => fresh(item) && close(item, thanksPlay.result(s, how)), 'gold wide', true)}</div></div>`,
      })
    },
  }
  if (steps[at.step]) return steps[at.step]()
  intro(item, {
    scene: night,
    tag: t(affairOf(s).name),
    title: t(affairOf(s).name) + ', 그 뒤',
    name: '{이름}',
    line: '밤에 물을 마시러 나온 {아이}이/가 방에 안 들어가고 식탁에 앉았다. “{나}, 나 요즘은 좀 괜찮아. {나}한테 고마웠던 게 몇 개 있는데 제일 고마운 건 하나야. ' + thanksPlay.remark(s, list) + '”',
    rule: '내가 해 준 것 가운데 {아이}이/가 제일 고마웠던 것을 맞혀요.',
    start: '옆에 앉는다',
    go: () => go({ step: 'ask' }),
  })
})
