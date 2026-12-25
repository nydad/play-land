'use strict'
// ‘바다까지 가는 길’의 화면. 셈과 글은 engine/play-trip.js
eventPlays.view('trip', (item) => {
  const { pick, save, board, intro, close, at: saved, face } = playKit,
    { t, sfx } = miniKit,
    at = saved(item),
    apart = tripPlay.apart(s),
    scene = { place: 'moments8:2', who: apart ? 'me' : 'family', face: 'home', light: 'day' }
  const go = (next) => {
    save(item, next)
    if (next.step === 'end') {
      sfx('good')
      return close(item, tripPlay.result(s, next))
    }
    eventPlays.open('trip', item)
  }
  const road = () =>
    `<div class="pl-road" aria-hidden="true"><span style="--at:${Math.min(1, (at.n + 1) / tripPlay.legs)}">${face('child', '', 38)}</span></div>`
  const top = (name) => `<div class="pl-top"><b>${name}</b><span>${tripPlay.clock(at)}</span></div>`
  const steps = {
    stop() {
      const says = tripPlay.say(s, at),
        list = tripPlay.choices(s, at),
        best = tripPlay.guess(s, at)
      board({
        scene,
        html:
          `<div class="pl">${top(tripPlay.stops(s)[at.n] + ' 휴게소')}${road()}` +
          `<p class="pl-odds">내비로는 ${tripPlay.eta(at)} 도착, 약속은 여섯 시예요.</p>` +
          (at.told ? `<p class="pl-text">${t(at.told)}</p>` : '') +
          `<ul class="pl-seen"><li><b>${t('{아이}')}</b> ${t(says.child)}</li><li><b>${t(apart ? '{나}' : '{짝}')}</b> ${t(says.driver)}</li></ul>` +
          `<div class="pl-cards">${list
            .map((c) => pick(`${t(c.name)}<small>${t(c.note)}</small>`, () => (sfx(c.key === 'pass' ? 'tap' : 'pick'), go(tripPlay.act(s, at, c.key))), 'pl-card', c.key === best))
            .join('')}</div></div>`,
      })
    },
    lost() {
      board({
        scene: { ...scene, ...(apart ? {} : { place: 'moments8:1', who: 'none' }), face: 'uneasy' },
        html:
          `<div class="pl">${top('길을 잘못 들었다')}` +
          `<p class="pl-text">${t(at.told)}</p><p class="pl-text">${t(tripPlay.lost(s))}</p>` +
          `<div class="pl-picks">${tripPlay
            .turns(s)
            .map((v, i) => pick(`${v.say}<small>${t(v.note)}</small>`, () => (sfx('chat'), go(tripPlay.blame(s, at, i))), '', i === 0))
            .join('')}</div></div>`,
      })
    },
    halt() {
      const page = tripPlay.halt(s, at)
      board({
        scene: { ...scene, face: page.face },
        html:
          `<div class="pl">${top(page.title)}<p class="pl-text">${t(at.told)}</p><p class="pl-text">${t(page.text)}</p>` +
          `<div class="pl-foot">${pick('다시 출발한다', () => go({ ...tripPlay.after(at), told: '' }), 'gold', true)}</div></div>`,
      })
    },
  }
  if (steps[at.step]) return steps[at.step]()
  intro(item, {
    scene: { ...scene, place: 'living', tag: '출발하는 날', light: 'day' },
    tag: '여름 가족 여행',
    title: '바다까지 가는 길',
    name: '{나}',
    line: tripPlay.opening(s),
    rule: tripPlay.rule(s),
    stake: tripPlay.stake(s),
    start: '출발한다',
    skip: '도착할 때까지 건너뛴다',
    go: () => go(tripPlay.start(s)),
  })
})
