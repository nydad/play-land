'use strict'
// 힘을 어디에 쓸지 고르는 날. 취미 저녁이 아흔여섯 번 쌓여 2단계가 된 달에 한 번 멈춘다. 셈과 글은 gifts.js, giftlines.js 에 있다.
//   giftDay(item)          game.js 의 화면 표가 부른다
//   giftDay.stamp(힘)      단계가 오른 주와 별명이 생긴 주에 그림 위에 찍는 도장(flow.js)
//   giftDay.pips(단계)     세 칸짜리 눈금. 계절 화면과 가족 판, 금색 보기가 같이 쓴다
{
  const pips = (lv) => `<i class="gd-pips" aria-hidden="true">${[1, 2, 3].map((n) => `<u${n <= lv ? ' class="on"' : ''}></u>`).join('')}</i>`,
    art = (hobby, size) => icon(slotIcon('hobby:' + hobby), size)
  function giftDay(item) {
    const v = gifts.open(s, item)
    if (!v) return done()
    resetView('story')
    navBar()
    $('book').dataset.mood = 'big'
    setScene(s, { ...v.scene, big: true, text: v.text })
    $('time').textContent = stamp(s) + ' ' + weekNames[s.week]
    $('week').innerHTML = ''
    $('stamp').innerHTML = mark({ ...v, lv: 2 })
    $('caption').innerHTML = `<div class="capHead"><span>${v.title}</span></div><p class="fl-text">${quoted(v.text)}</p>`
    $('under').innerHTML =
      '<div class="fl-picks gd-picks" style="--wait:0ms">' +
      `<p class="gd-ask">${tell(s, '이 힘을 {아이}이/가 어디에 쓰면 좋을까?')}</p>` +
      v.picks
        .map((p, n) =>
          btn(
            `<span class="fl-n">${n + 1}</span><span class="fl-body"><small class="gd-way">${p.name}</small><b>${quoted(p.say)}</b><span class="gd-gain"><i>▲</i> ${p.gain}</span>${p.loss ? `<span class="gd-gain loss"><i>▼</i> ${p.loss}</span>` : ''}</span>`,
            () => take(item, p.which),
            'fl-pick gd-pick',
          ),
        )
        .join('') +
      '</div>'
    write(typeof familyPanel === 'function' ? familyPanel(s) : '')
    if (innerWidth <= 810) setStep('pick')
    tune(seasonTune(s))
    sfx('success')
    flowSync()
  }
  function take(item, which) {
    const r = gifts.settle(s, item, which)
    if (!r) return done()
    const at = s.queue.indexOf(item)
    if (at >= 0) s.queue.splice(at, 1)
    const { gain, loss, nick, scene } = r
    tellResult({
      ...{ title: r.title, say: r.say, then: r.then, moved: r.moved },
      ...{ place: scene.place, who: scene.who, face: scene.face, light: scene.light || '', tone: '', tag: '' },
      tip: `<span><b>앞으로는</b> ${gain}${loss ? ' ' + loss : ''}${nick ? `<br><b>별명이 생겼다</b> ${nick.text}` : ''}</span>`,
    })
  }
  const mark = ({ hobby, name, lv, did, n, nick }) =>
    nick
      ? `<div class="gd-stamp">${icon('letter', 36)}<span><small>${tell(s, '{아이} 별명')}</small><b>${nick}</b></span></div>`
      : `<div class="gd-stamp">${art(hobby, 40)}<span><small>${did} ${n}번</small><b>${tell(s, '{이름}')} ${name} ${lv}단계</b>${pips(lv)}</span></div>`
  giftDay.stamp = mark
  giftDay.pips = pips
  giftDay.art = art
  globalThis.giftDay = giftDay
}
