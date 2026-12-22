'use strict'
// 냉장고 문. 배치표에는 아직 갈 수 있는 칸에만 불이 켜져 있고, 하트 자석은 부모의 욕심이다.
// 옆에는 요즘 우리 집이 어떤 철인지 적은 쪽지가 붙는다.
const { fridgeDoor, ladderRow, fridgeRefresh, fridgeSheet } = (() => {
  const words = {
    '-2': '아이보다 한참 낮게 붙였어요. 마음은 편한데 의욕이 빠져요.',
    '-1': '아이보다 한 칸 낮아요. 마음은 편한데 의욕이 조금 빠져요.',
    0: '지금 그 자리예요. 편하지도 급하지도 않아요.',
    1: '딱 한 칸 위예요. 의욕이 제일 잘 올라요.',
    2: '두 칸 위예요. 조금 더 배우고, 스트레스도 쌓여요.',
    3: '세 칸 위예요. 아이가 눌려서 의욕이 떨어져요.',
    4: '너무 멀어요. 스트레스가 많이 쌓이고 의욕이 뚝 떨어져요.',
  }
  const place = (look) => rungs[look.now][0]
  // 표 위에 붙는 한마디
  function headline(s, look = ladder(s)) {
    if (s.registered != null) return `<b>${colleges[s.registered].title}</b>`
    if (look.cells.some((c) => c.mail)) return '봉투가 붙은 칸에 원서를 냈어요'
    if (finished(s)) return '이제 기다리는 일만 남았어요'
    if (!look.clear) return '우리 자리는 아직 흐릿해요'
    return `지금 이대로면 <b>${place(look)}</b>쯤`
  }
  const tail = (s, look = ladder(s)) =>
    s.registered != null || finished(s)
      ? ''
      : !look.clear
        ? '입시 정보를 모으면 보여요'
        : look.near && look.gap && look.now < look.top
          ? `${rungs[look.now + 1][0]}까지 ${look.gap}점`
          : `또래 100명 중 ${look.rank}등쯤`
  function ladderRow(s, pace) {
    if (!pinned(s)) return ''
    const look = ladder(s, pace),
      over = finished(s) || s.registered != null
    const said = look.cells.map((c, i) => c.name + (c.state === 'off' ? ' 꺼짐' : '') + (look.clear && !over && i === look.now ? ' 지금 이대로면 여기' : '') + (i === look.wish ? ' 내 자석' : '') + (i === look.dream ? ' 아이의 꿈' : ''))
    return (
      `<span class="fr-rungs" role="img" aria-label="${said.join(', ')}"${look.clear ? '' : ' data-hazy'}>` +
      look.cells
        .map(
          (c, i) =>
            `<span class="fr-cell" data-state="${c.state}"${look.clear && !over && i === look.now ? ' data-now' : ''}${c.won ? ' data-won' : ''}>` +
            `<b>${c.name.replace(' ', '<br>')}</b>` +
            (i === look.wish && !over ? '<i class="fr-magnet">♥</i>' : '') +
            (i === look.dream && !over ? '<i class="fr-dream">꿈</i>' : '') +
            (c.mail ? `<i class="fr-mail">✉${c.mail > 1 ? c.mail : ''}</i>` : '') +
            '</span>',
        )
        .join('') +
      '</span>'
    )
  }
  // 배치표가 붙기 전 한 달은 급식표가 그 자리에 있다.
  const lunch = (s) =>
    `<span class="fr-head"><i>${month(s)}월 급식표</i></span><span class="fr-lunch">${tell(s, '금요일 돈가스에 동그라미가 세 개 쳐져 있다. {아이} 글씨다.')}</span>`
  const chart = (s, pace) => {
    if (!pinned(s)) return lunch(s)
    const look = ladder(s, pace)
    return `<span class="fr-head"><i>배치표</i><span>${headline(s, look)}</span><small>${tail(s, look)}</small></span>${ladderRow(s, pace)}`
  }
  // 요즘 어떤 철인지. 힘든 철이 없으면 오래 미룬 일을 적어 둔다.
  function memo(s) {
    const note = typeof spellNote === 'function' ? spellNote(s) : null
    if (note?.state === 'on') return `<b>요즘 ${note.name}</b><span>${note.aid}</span>`
    if (finished(s)) return ''
    const late = [
      ['us', monthsSince(s, 'us'), tell(s, '{짝}과/와 단둘이')],
      ['near', monthsSince(s, 'near'), tell(s, '{아이} 옆에 앉기')],
      ['info', monthsSince(s, 'info'), '설명회 가 보기'],
    ]
      .filter(([k, n]) => n >= 6 && k !== s.role && !on(s, 'separate'))
      .sort((a, b) => b[1] - a[1])[0]
    return late ? `<b>${late[2]}</b><span>안 한 지 ${late[1]}달째예요</span>` : ''
  }
  // 흐르는 화면의 왼쪽 아래. 휴대폰에서는 가족 판의 접힌 줄에 배치표만 들어간다.
  function fridgeDoor(s) {
    const note = memo(s),
      open = pinned(s) ? 'data-fr="open" title="누르면 자석을 옮길 수 있어요"' : 'disabled'
    return (
      `<section class="fr-door" aria-label="냉장고 문"><button type="button" class="fr-chart" ${open}>${chart(s)}</button>` +
      `<p class="fr-memo"${note ? '' : ' hidden'}>${note}</p></section>`
    )
  }
  const last = new WeakMap()
  const put = (el, html) => {
    if (!el || last.get(el) === html) return
    last.set(el, html)
    el.innerHTML = html
  }
  function fridgeRefresh() {
    if (typeof document === 'undefined' || typeof s === 'undefined' || !s?.family) return
    document.querySelectorAll('.fr-chart').forEach((el) => put(el, chart(s)))
    const note = memo(s)
    document.querySelectorAll('.fr-memo').forEach((el) => {
      put(el, note)
      el.hidden = !note
    })
  }
  // 누르면 열리는 큰 배치표. 자석은 여기서 옮긴다.
  const schools = (s, i) => {
    const list = [...new Set(colleges.filter((c) => !c.special && rungOf(c.bar) === i).map((c) => c.school))]
    return i === 0 ? '집에서 다니는 전문대 세 곳' : list.slice(0, 3).join(', ') + (list.length > 3 ? ' …' : '')
  }
  function rows(s) {
    const look = ladder(s),
      known = s.정보 >= 55 || year(s) >= 9,
      still = !finished(s) && s.registered == null
    return look.cells
      .map((c, i) => {
        const here = look.clear && still && i === look.now,
          word = !still
            ? c.won
              ? '여기로 가요'
              : ''
            : c.state === 'off'
              ? '불이 꺼졌어요'
              : here
                ? '이대로면 여기쯤이에요'
                : c.state === 'safe'
                  ? '이제 여기로 내려갈 일은 없어요'
                  : i > look.now
                    ? '아직 갈 수 있어요'
                    : '흔들리면 여기까지 내려가요'
        return (
          `<li class="fr-row" data-state="${c.state}"${here ? ' data-now' : ''}><span class="fr-lamp"></span>` +
          `<span class="fr-name"><b>${c.name} <em>${word}</em></b>${known ? `<small>${schools(s, i)}</small>` : ''}</span>` +
          (still
            ? `<button type="button" class="fr-put" data-fr="wish:${i}" aria-pressed="${i === look.wish}" aria-label="${c.name}에 자석 붙이기">${i === look.wish ? '♥' : '붙이기'}</button>`
            : '') +
          '</li>'
        )
      })
      .reverse()
      .join('')
  }
  const sheet = (s) => {
    const look = ladder(s),
      still = !finished(s) && s.registered == null
    return (
      `<div class="fr-sheet"><p class="fr-now">${headline(s, look)}${look.clear && still ? `, 또래 100명 중 ${look.rank}등쯤` : ''}</p>` +
      (still
        ? `<p class="fr-wish"><i class="fr-magnet">♥</i><span><b>내 욕심</b> ${look.clear ? words[look.greed] : '우리 자리가 흐릿해서 욕심이 큰지 작은지 아직 몰라요.'}</span></p>`
        : '') +
      (s.goal && still ? `<p class="fr-wish fr-hope"><i class="fr-dream">꿈</i><span>${tell(s, '{아이}이/가 책상 앞에 붙여 둔 곳은 ')}<b>${colleges[s.goal.id].title}</b>${s.goal.near != null ? ', 그 옆은 ' + colleges[s.goal.near].title : ''}</span></p>` : '') +
      `<ol class="fr-list">${rows(s)}</ol>` +
      (still
        ? '<p class="fr-help">불이 켜진 칸은 아직 갈 수 있는 곳이에요. 학년이 오를수록 하나씩 꺼지고, 성적이 오르면 다시 켜지기도 해요.</p>'
        : '') +
      '</div>'
    )
  }
  function fridgeSheet() {
    modal('냉장고에 붙은 배치표', sheet(s))
  }
  if (typeof document !== 'undefined')
    document.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-fr]')
      if (!b || typeof s === 'undefined' || !s?.family) return
      const [what, n] = b.dataset.fr.split(':')
      if (what === 'open') {
        if (typeof sfx === 'function') sfx('page')
        fridgeSheet()
      } else if (what === 'wish') {
        s.magnet = +n
        if (typeof sfx === 'function') sfx('stamp')
        save()
        const box = document.querySelector('.fr-sheet')
        if (box) box.outerHTML = sheet(s)
        document.querySelector(`.fr-sheet [data-fr="wish:${n}"]`)?.focus({ preventScroll: true })
        fridgeRefresh()
        if (typeof panelRefresh === 'function') panelRefresh()
      }
    })
  return { fridgeDoor, ladderRow, fridgeRefresh, fridgeSheet }
})()
