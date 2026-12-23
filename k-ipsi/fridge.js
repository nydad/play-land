'use strict'
// 냉장고 문. 배치표에는 아직 갈 수 있는 칸에만 불이 켜져 있고, 하트 자석은 부모의 욕심이다.
// 옆에는 요즘 우리 집이 어떤 철인지 적은 쪽지가 붙는다.
const { fridgeDoor, ladderRow, ladderStrip, fridgeRefresh, fridgeSheet, slideNote, caresOf } = (() => {
  // 자석이 지금 자리에서 얼마나 떨어져 있나: [어디에, 그래서 아이가 어떤지]
  const words = {
    '-2': ['지금 자리보다 한참 아래', '{아이} 마음은 편한데 의욕이 떨어져요.'],
    '-1': ['지금 자리보다 한 칸 아래', '{아이} 마음은 편한데 의욕이 조금 떨어져요.'],
    0: ['지금 자리와 같은 칸', '{아이}은/는 편하지도 급하지도 않아요.'],
    1: ['지금 자리보다 딱 한 칸 위', '{아이} 의욕이 가장 잘 올라요.'],
    2: ['지금 자리보다 두 칸 위', '{아이}이/가 조금 더 배우는 대신 스트레스가 쌓여요.'],
    3: ['지금 자리보다 세 칸 위', '{아이}이/가 부담을 느껴서 의욕이 떨어져요.'],
    4: ['지금 자리에서 너무 먼 칸', '{아이} 스트레스가 많이 쌓이고 의욕이 뚝 떨어져요.'],
  }
  const place = (look) => rungs[look.now][0]
  // 표 위에 붙는 한마디
  function headline(s, look = ladder(s)) {
    if (s.registered != null) return `갈 곳은 <b>${colleges[s.registered].title}</b>`
    if (look.cells.some((c) => c.mail)) return '봉투가 붙은 칸에 원서를 냈어요'
    if (finished(s)) return '이제 기다리는 일만 남았어요'
    if (!look.clear) return '이대로면 어디쯤인지 아직 몰라요'
    return `지금 이대로면 <b>${place(look)}</b>쯤`
  }
  // 자석과 스티커가 누구 것인지 적은 줄. 칸이 좁아 이름을 못 붙이는 휴대폰에서만 보인다.
  const key = (s, look) =>
    finished(s) || s.registered != null
      ? ''
      : `<span class="fr-key"><i class="fr-magnet">♥</i>내 욕심${
          look.dream >= 0 ? '<i class="fr-dream">꿈</i>아이 꿈' : ''
        }<small>${tail(s, look)}</small></span>`
  const tail = (s, look = ladder(s)) =>
    s.registered != null || finished(s)
      ? ''
      : !look.clear
        ? '입시 정보를 모으면 보여요'
        : look.near && look.gap && look.now < look.top
          ? `${rungs[look.now + 1][0]}까지 ${look.gap}점 더`
          : `또래 ${crowd}명 중 ${look.rank}등쯤`
  function ladderRow(s, pace) {
    if (!pinned(s)) return ''
    const look = ladder(s, pace),
      over = finished(s) || s.registered != null
    const said = look.cells.map((c, i) => c.name + (c.state === 'off' ? ' 꺼짐' : '') + (look.clear && !over && i === look.now ? ' 지금 이대로면 여기' : '') + (i === look.wish ? ' 내 욕심' : '') + (i === look.dream ? ' 아이의 꿈' : ''))
    return (
      `<span class="fr-rungs" role="img" aria-label="${said.join(', ')}"${look.clear ? '' : ' data-hazy'}>` +
      look.cells
        .map(
          (c, i) =>
            `<span class="fr-cell" data-state="${c.state}"${look.clear && !over && i === look.now ? ' data-now' : ''}${c.won ? ' data-won' : ''}>` +
            `<b>${c.name.replace(' ', '<br>')}</b>` +
            (i === look.wish && !over ? '<i class="fr-magnet" title="내 욕심">♥<u>욕심</u></i>' : '') +
            (i === look.dream && !over ? `<i class="fr-dream" title="${tell(s, '{아이}이/가 가고 싶은 곳')}">꿈</i>` : '') +
            (c.mail ? `<i class="fr-mail">✉${c.mail > 1 ? c.mail : ''}</i>` : '') +
            '</span>',
        )
        .join('') +
      '</span>'
    )
  }
  // 아이가 건 약속. 그 과목 저녁을 늘려서 보낸 주마다 바를 정(正) 자가 한 획씩 그어진다.
  const promised = (s) => (typeof betNote === 'function' ? betNote(s) : null)
  const strokes = ['M3 3H21', 'M12 3V20', 'M12 11H19', 'M6 11V20', 'M2 20H22']
  const tally = (n) =>
    n
      ? `<svg class="fr-tally" viewBox="0 0 24 23" role="img" aria-label="저녁을 늘려 보낸 ${n}주">` +
        strokes.slice(0, n).map((d) => `<path d="${d}"/>`).join('') +
        '</svg>'
      : ''
  function betTag(s) {
    const bet = promised(s)
    return bet ? `<span class="fr-bet"><b>${bet.name}</b>${bet.near}${tally(bet.weeks)}</span>` : ''
  }
  // 휴대폰의 접힌 가족 판에 들어가는 두 줄. 칸만 있으면 무슨 표인지 모른다.
  function ladderStrip(s) {
    if (!pinned(s)) return ''
    const look = ladder(s)
    // 약속을 걸어 둔 동안에는 그 쪽지가 자석 설명 자리에 붙는다.
    return `<span class="fr-head"><span>${headline(s, look)}</span>${betTag(s) || key(s, look)}</span>${ladderRow(s)}`
  }
  // 배치표가 붙기 전 한 달은 급식표가 그 자리에 있다.
  const lunch = (s) =>
    `<span class="fr-head"><i>${month(s)}월 급식표</i></span><span class="fr-lunch">${tell(s, s.turn % 2 ? '수요일 가지볶음에 엑스가 쳐져 있다. 그날은 밥만 먹고 올 게 뻔하다.' : '금요일 돈가스에 동그라미가 세 개 쳐져 있다. {아이}이/가 그렸다.')}</span>`
  const chart = (s, pace) => {
    if (!pinned(s)) return lunch(s)
    const look = ladder(s, pace)
    return `<span class="fr-head"><i>배치표</i><span>${headline(s, look)}</span><small>${tail(s, look)}</small></span>${ladderRow(s, pace)}${key(s, look)}`
  }
  // 달 수를 읽는 대로 적는다.
  const months = ['', '한', '두', '석', '넉', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두']
  const promisesOf = (s) => (typeof rulesOf === 'function' ? rulesOf(s) : [])
  const until = ({ left }) => (left <= 1 ? '이번 달까지예요' : `${months[left] ? months[left] + ' 달' : left + '달'} 남았어요`)

  // ── 요즘 챙길 것 ──
  // 벌어진 큰일, 큰일이 남긴 자리, 내리막, 힘든 철. 냉장고 쪽지와 가족 판과 계절 화면이 같은 말을 쓴다.
  // 무엇을 하면 되나. 내가 할 일은 언제든 바꿀 수 있으니 그것부터 말한다. 이름은 계절 화면의 카드 이름이다.
  const ways = {
    role: { near: '아이 옆에 있어 주면', us: '우리 둘을 챙기면', work: '돈을 더 벌면', info: '정보를 모으면' },
    dir: { like: '좋아하는 걸 밀어주면', easy: '쉬엄쉬엄 가면', balance: '골고루 하면', save: '돈을 아끼면', study: '공부에 힘주면' },
  }
  const ends = { affair: '잦아들어요', slide: '멈춰요', spell: '빨리 끝나요', scar: '나아져요' }
  // 내리막인 사이와 의욕이 지금 어디이고, 얼마나 더 올라와야 끝나는지. 내리막이 아니면 null 이다.
  const bottom = 15
  function slideNote(s, id) {
    const e = slides[id],
      now = Math.round(s[e.key]),
      mark = slideMark(s, e.key)
    if (!mark) return null
    const state = mark === 'held' ? 'held' : now <= bottom ? 'floor' : 'down',
      fall = id === 'will' ? '떨어' : '멀어'
    return {
      ...{ id, key: e.key, now, edge: e.edge, safe: e.safe, state, fall },
      word: { held: `더는 안 ${fall}져요`, floor: '바닥이에요', down: `▼ 매주 ${fall}져요` }[state],
      left: `${e.safe}까지 ${Math.max(1, e.safe - now)} 남았어요`,
    }
  }
  // troublesOf 에 지금 잘 챙기고 있는지(ok)와 한 줄로 줄인 말(brief)을 붙인다.
  function caresOf(s) {
    if (finished(s) || s.registered != null) return []
    return troublesOf(s).map((t) => {
      const slide = t.kind === 'slide' ? slideNote(s, t.id) : null,
        { role = [], dir = [] } = t.help || {},
        ok = slide ? slide.state === 'held' : role.includes(s.role) || dir.includes(s.dir),
        way = ways.role[role[0]] || ways.dir[dir[0]]
      const kept = { affair: '챙긴 덕분에 더 안 커져요', scar: '챙긴 덕분에 나아지고 있어요', spell: '챙긴 덕분에 곧 지나가요' }
      return {
        ...{ ...t, slide, ok, hot: t.phase || slide?.state || '' },
        brief: ok ? (slide ? `멈췄어요. ${slide.left}` : kept[t.kind]) : way ? `${way} ${ends[t.kind]}` : t.tip,
      }
    })
  }
  // 요즘 어떤 철인지. 힘든 철이 없으면 식구들이 정한 약속을, 그것도 없으면 오래 미룬 일을 적어 둔다.
  const title = (t) => (['affair', 'scar'].includes(t.kind) ? '' : '요즘 ') + t.name
  function memo(s) {
    const [note, other] = caresOf(s),
      bet = promised(s)
    if (bet)
      return (
        `<b class="fr-goal"${bet.name.length > 11 ? ' data-long' : ''}>${bet.name}</b><span>${bet.left}${tally(bet.weeks)}</span>` +
        (note ? `<small>${title(note)}</small>` : '')
      )
    // 둘이 겹친 집은 둘 다 한 줄씩 적는다. 하나만 적으면 나머지를 까먹는다.
    if (other) return [note, other].map((t) => `<b>${t.name}</b><span>${t.brief}</span>`).join('')
    if (note)
      return `<b>${title(note)}</b><span>${note.ok ? note.brief : note.slide ? `지금 ${note.slide.now}. ${note.brief}` : note.tip}</span>`
    if (finished(s) || s.registered != null) return ''
    const rule = promisesOf(s).at(-1)
    if (rule) return `<b>${rule.say}</b><span>우리 집 약속, ${until(rule)}</span>`
    const late = [
      ['us', monthsSince(s, 'us'), tell(s, '{짝}과/와 단둘이 밥 먹기')],
      ['near', monthsSince(s, 'near'), tell(s, '{아이} 옆에 앉기')],
      ['info', monthsSince(s, 'info'), '설명회 가 보기'],
    ]
      .filter(([k, n]) => n >= 6 && k !== s.role && !on(s, 'separate'))
      .sort((a, b) => b[1] - a[1])[0]
    return late ? `<b>${late[2]}</b><span>${late[1]}달째 못 했어요</span>` : ''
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
  const schools = (i) => {
    const list = [...new Set(colleges.filter((c) => !c.special && rungOf(c.bar) === i).map((c) => c.school))]
    if (i === 0) return '집에서 다니는 전문대 세 곳'
    // 셋째는 넓은 화면에서만 보인다.
    return list.slice(0, 2).join(', ') + (list[2] ? `<u>, ${list[2]}</u>` : '') + (list.length > 3 ? ' 등' : '')
  }
  function rows(s) {
    const look = ladder(s),
      known = s.정보 >= 55 || year(s) >= 9,
      still = !finished(s) && s.registered == null
    return look.cells
      .map((c, i) => {
        const here = look.clear && still && i === look.now
        const word = !still
          ? c.won
            ? '여기로 가요'
            : c.mail
              ? `원서 ${c.mail}장을 냈어요`
              : ''
          : here
            ? '이대로면 여기쯤이에요'
            : c.state === 'off'
              ? '지금은 멀어요'
              : c.state === 'safe'
                ? '여기보다는 위예요'
                : i > look.now || !look.clear
                  ? '아직 갈 수 있어요'
                  : '성적이 떨어지면 여기예요'
        const mine = i === look.wish
        return (
          `<li class="fr-row" data-state="${c.state}"${here || c.won ? ' data-now' : ''}><span class="fr-lamp"></span>` +
          `<span class="fr-name"><b>${c.name}${i === look.dream && still ? '<i class="fr-dream">꿈</i>' : ''}</b><em>${word}</em>${
            c.mail && still ? `<em>원서 ${c.mail}장을 냈어요</em>` : ''
          }` +
          `${known ? `<small>${schools(i)}</small>` : ''}</span>` +
          (still
            ? `<button type="button" class="fr-put" data-fr="wish:${i}" aria-pressed="${mine}" aria-label="${c.name}에 내 자석 붙이기">` +
              `${mine ? '♥<span>내 욕심</span>' : '붙이기'}</button>`
            : '') +
          '</li>'
        )
      })
      .reverse()
      .join('')
  }
  const chips = (s, fx) => (typeof chipRow === 'function' ? chipRow(effectChips(s, fx)) : '')
  const rules = (s) => {
    const list = promisesOf(s)
    return list.length
      ? '<div class="fr-rules"><h3>우리 집 약속</h3>' +
          list
            .map((r) => `<p><b>${r.say}</b><small>${until(r)}. 달마다 이만큼 달라져요.</small>${chips(s, r.fx)}</p>`)
            .join('') +
          '</div>'
      : ''
  }
  const sheet = (s) => {
    const look = ladder(s),
      still = !finished(s) && s.registered == null,
      sent = look.cells.some((c) => c.mail),
      [spot, mood] = words[look.greed]
    return (
      `<div class="fr-sheet"><div class="fr-side"><p class="fr-now">${headline(s, look)}${
        look.clear && still && !sent ? `이에요. 또래 ${crowd}명 중 ${look.rank}등쯤 해요.` : ''
      }</p>` +
      (still
        ? `<p class="fr-wish"><i class="fr-magnet">♥</i><span>하트 자석은 <b>내 욕심</b>이에요. ${
            look.clear
              ? `${spot}에 붙어 있어요. ${tell(s, mood)}`
              : '이대로면 어디쯤인지 아직 몰라서, 내 욕심이 큰지 작은지도 몰라요.'
          }</span></p>`
        : '') +
      (s.goal && still
        ? `<p class="fr-wish fr-hope"><i class="fr-dream">꿈</i><span>${tell(s, '{아이}은/는 ')}<b>${
            colleges[s.goal.id].title
          }</b>에 가고 싶대요.${s.goal.near != null ? ` 그 옆에 ${colleges[s.goal.near].title}도 적어 놨어요.` : ''}</span></p>`
        : '') +
      rules(s) +
      (still
        ? '<p class="fr-help">불이 켜진 칸은 아직 갈 수 있는 곳이에요. 학년이 오를수록 하나씩 꺼지고, 성적이 오르면 다시 켜지기도 해요. ‘붙이기’를 누르면 하트 자석이 그 칸으로 가요.</p>'
        : '') +
      `</div><ol class="fr-list">${rows(s)}</ol></div>`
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
  return { fridgeDoor, ladderRow, ladderStrip, fridgeRefresh, fridgeSheet, slideNote, caresOf }
})()
