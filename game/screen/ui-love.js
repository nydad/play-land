'use strict'
// ‘누구일까’의 화면. 셈과 글은 engine/play-love.js
eventPlays.view('love', (item) => {
  const { pick, save, board, intro, close, odds, fresh } = playKit,
    { t, sfx } = miniKit
  if (!item.play?.odd) save(item, crushPlay.start(s, item.id))
  const at = playKit.at(item),
    text = (key) => crushPlay.text(s, at, key),
    seen = at.seen || [],
    cards = crushPlay.cards(s, at),
    people = crushPlay.who(s, at),
    left = crushPlay.left(s, at, seen),
    room = { place: 'living', who: 'child', face: 'shy' }
  const go = (bits) => {
    save(item, bits)
    eventPlays.open('love', item)
  }
  const finish = (how) => fresh(item) && close(item, crushPlay.result(s, item.play, how))
  const top = (word, right = '') => `<div class="pl-top"><b>${word}</b>${right ? `<span>${right}</span>` : ''}</div>`
  const notes = () =>
    `<ul class="pl-seen">${seen
      .map((key) => cards.find((c) => c.key === key))
      .map((c, i) => `<li${i === seen.length - 1 && at.step === 'look' ? ' data-fresh' : ''}><b>${c.name}</b> ${c.text}${c.more ? ` <em>사이가 좋아서 한마디를 더 했다.</em> ${c.more}` : ''}</li>`)
      .join('')}</ul>`
  // 단서 하나를 본다. 세 번째부터는 들킬 수 있고, 들키면 그 자리에서 끝난다.
  const peek = (key) => () => {
    const list = [...seen, key]
    if (list.length > 2 && roll(s, 'love/look/' + key) < crushPlay.risk(s)) {
      sfx('bad')
      save(item, { seen: list })
      return finish('caught')
    }
    sfx('page')
    go({ step: 'look', seen: list, more: false })
  }
  const steps = {
    look() {
      const rest = cards.filter((c) => !seen.includes(c.key)),
        asks = seen.length < 2 || at.more
      board({
        scene: room,
        pic: true,
        html:
          `<div class="pl pl-love">${top(text('ask'), seen.length < 2 ? `단서 ${seen.length}/2` : '')}` +
          `<ul class="pl-who">${people.map((v) => `<li><b>${v.name}</b> ${v.line}</li>`).join('')}</ul>` +
          notes() +
          (asks
            ? (at.more ? `<p class="pl-odds">하나 더 보면 ${odds(crushPlay.risk(s))}은 들켜요.</p>` : '') +
              `<div class="pl-cards">${rest.map((c, i) => pick(c.name, peek(c.key), 'pl-card', !at.more && i === 0)).join('')}</div>`
            : '') +
          `<div class="pl-foot${rest.length && !at.more ? ' two' : ''}">${
            seen.length < 2
              ? ''
              : pick('이제 알 것 같다', () => go({ step: 'guess' }), 'gold', true) +
                (rest.length && !at.more ? pick(`하나 더 본다<small>${odds(crushPlay.risk(s))}은 들켜요</small>`, () => go({ more: true }), 'pale') : '')
          }</div></div>`,
      })
    },
    guess() {
      board({
        scene: room,
        pic: true,
        html:
          `<div class="pl pl-love">${top(text('ask'))}` +
          notes() +
          `<div class="pl-picks">${people.map((v) => pick(`${v.name}<small>${v.line}</small>`, () => (sfx('pick'), go({ step: 'tell', guess: v.key })), '', v.key === left[0])).join('')}</div></div>`,
      })
    },
    tell() {
      const name = calledName(crushPlay.nameOf(s, at, at.guess))
      board({
        scene: { ...room, face: 'home' },
        pic: true,
        html:
          `<div class="pl pl-love">${top('알아낸 걸 어떻게 할까?')}` +
          `<p class="pl-say">내 생각에는 ${name}${hasTail(name) ? '이다' : '다'}. {아이}은/는 아직 아무 말도 안 했다.</p>`.replace(/\{아이\}은\/는/, t('{아이}은/는')) +
          `<div class="pl-picks">${pick('모르는 척한다<small>말하고 싶을 때까지 기다린다</small>', () => finish('quiet'), '', true)}${pick('이름을 슬쩍 꺼내 본다<small>맞으면 얘기를 들을 수 있다. 틀리면 웃음거리가 된다</small>', () => finish('say'))}</div></div>`,
      })
    },
  }
  if (steps[at.step]) return steps[at.step]()
  intro(item, {
    scene: { ...room, place: at.plot === 'refuse' ? 'street' : 'room', face: at.plot === 'refuse' ? 'uneasy' : 'shy' },
    tag: '요즘 우리 집',
    title: text('title'),
    name: '{나}',
    line: text('line'),
    rule: text('rule') + ` 두 개까지는 괜찮고, 세 개째부터는 ${odds(crushPlay.risk(s))}은 들켜요.`,
    start: '슬쩍 알아본다',
    skip: '모르는 척 넘어간다',
    go: () => go({ step: 'look', seen: [] }),
  })
})
