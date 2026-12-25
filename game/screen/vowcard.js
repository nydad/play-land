'use strict'
// 다짐 고르기, 이번 주의 집, 가계도. 셈은 engine/vows.js 와 lastyear.js 에 있다.
//   vowCard.gate(s)      새 판을 막 연 2회차 집이면 다짐 고르는 화면을 띄우고 true. 1회차 집에는 안 나온다
//   vowCard.slip(종이)   깨진 다짐 한 장. 찢어진 쪽지다(flow.js 의 showSlip)
//   vowCard.spot()       흐르는 화면의 그림 왼쪽 위에 다짐이 몇 장 붙어 있는지 둔다. 누르면 다짐 창이 열린다
//   vowCard.flag(다짐들)  계절 카드에 붙일 말. vowCard.warns(s, 고를 것) 은 정하기 직전에 알려 줄 줄
//   vowCard.story(r)     결말과 앨범에 놓을 다짐 이야기, vowCard.keep(r) 는 앨범에 모아 둔다
//   vowCard.rows()       앨범 차례에 더할 줄(가계도, 지킨 다짐)
//   vowCard.week()       이번 주의 집
const vowKey = 'kipsi-vows-1'
const vowCard = (() => {
  const book = vows.book,
    keys = Object.keys(book),
    hardWords = ['', '쉬워요', '보통이에요', '어려워요'],
    tint = ['#fff2a8', '#ffd9d0', '#d3efd9', '#d9e4ff']
  const kept = () => read(vowKey, {}) || {}
  const note = (key, cls = '', more = '') => `<span class="vw-note ${cls}" style="--c:${tint[keys.indexOf(key) % 4]}">${icon(book[key].icon, 24)}<b>${book[key].name}</b>${more}</span>`

  // 상 한 줄. ‘신뢰+4’를 ‘나와 사이 +4’로 읽는다.
  const goodNames = { 신뢰: '나와 사이', 부부: '부부 사이', 의욕: '의욕', 꾸준: '꾸준함', 스스로: '스스로 하기', 체력: '내 체력' }
  const good = (fx) => {
    const [k, n] = fx.split('+')
    return `${goodNames[k] || k} +${n}`
  }

  // ── 고르는 화면 ──
  // 냉장고 문에 쪽지가 열두 장 놓여 있다. 누르면 바로 붙고, 한 번 더 누르면 떨어진다.
  function gate(z) {
    if (z.flags.vowed != null || z.turn !== START || z.week || z.seasonAt >= START || z.jumped || preview || roundOf(z) < 2) return false
    // 끝까지 맡겨 둔 집은 다짐을 고를 사람이 없다.
    if (autoOn()) return false
    if (z.flags.fronted) draw(z)
    else front(z)
    return true
  }
  // 다시 하는 판의 첫 장. 지난번 집과 무엇이 다른지 한 장에 보여 주고, 단추 한 번이면 첫 달이 시작된다.
  const hints = {
    people: ['친구들이 놀다 간 날은 방에서 한참 혼자 있다.', '방에 혼자 두면 금방 거실로 나온다.'],
    heart: ['싸우고 들어가도 저녁밥 먹을 때는 다 잊고 있다.', '속상한 일이 있으면 며칠 뒤에야 말한다.'],
    drive: ['“빨리해”라고 하면 하던 것도 멈춘다.', '“하나만 더 해 볼래?” 하면 눈이 반짝인다.'],
    order: ['방학 계획표를 짜 주면 이틀을 못 간다.', '가방을 전날 밤에 싸 놔야 잠이 온다.'],
    reason: ['기분이 좋아야 말을 듣는다.', '뭘 시키면 “왜?”부터 묻는다.'],
    detail: ['과자 하나 고르는 데 3초면 된다.', '과자 하나를 사도 값을 다 비교한다.'],
  }
  // 형편 칸에는 돈과 어른들 얘기만 적는다. 아이 성격은 아래 ‘아이’ 칸이 말한다.
  const purseSaid = [
    '학원을 셋 다녀도 통장이 버텨요. 그 대신 주위에서 기대를 많이 해요.',
    '달마다 조금은 남아요. 그 대신 둘 다 회사에 다녀서 우리 부부가 빨리 지쳐요.',
    '학원을 하나만 늘려도 통장이 비어요. 큰돈 쓸 일은 미리 따져 봐야 해요.',
  ]
  function front(z) {
    const last = read(archiveKey, [])[0],
      was = last?.origin && { ...recordFamily(last), ...last.origin },
      town = towns[z.area],
      home = presets[z.family.diff],
      // 지난번 아이와 다른 데를 먼저 보여 준다.
      side = (k, who) => +natures.find((n) => n.key === k).is(who),
      keys = Object.keys(hints).sort((a, b) => randomAt(z.seed, 'front/' + a) - randomAt(z.seed, 'front/' + b)),
      other = was?.temper && Object.keys(was.temper).length ? keys.filter((k) => side(k, z) !== side(k, was)) : [],
      clue = [...other, ...keys.filter((k) => !other.includes(k))].slice(0, 2),
      left = Object.values(affairs).length - Object.keys(read(livedKey, {}).affairs || {}).length,
      row = (pic, name, now, old, text) => `<li>${icon(pic, 30)}<div><small>${name}</small><b>${now}</b>${old ? `<em>${old}</em>` : ''}<p>${text}</p></div></li>`,
      go = (after) => {
        z.flags.fronted = true
        sfx('good')
        after()
      }
    resetView('yr-vow')
    navBar()
    flowRoad()
    $('stamp').innerHTML = $('caption').innerHTML = $('under').innerHTML = ''
    write(`<section class="vw vw-front"><h1>${roundOf(z)}회차, 이번에는 이런 집이에요</h1>
      <div class="vw-kid">${avatar(z, 'child', 'smile', 84)}<p><b>${z.name}</b><span>${tell(z, '초5 {딸}, 나는 {나}')}</span></p></div>
      <ul class="vw-news">
        ${row('home', '동네', town[0], !was ? '' : was.area === z.area ? '지난번과 같은 동네' : `지난번은 ${towns[was.area]?.[0]}`, town[6])}
        ${row('현금', '형편', home.name, !was ? '' : was.family.diff === z.family.diff ? '지난번과 같은 형편' : `지난번은 ${presets[was.family.diff]?.name}`, purseSaid[z.family.diff])}
        ${row('heart', '아이', other.length ? tell(was, '{아이}과/와는 다른 아이') : '어떤 아이일까', '', clue.map((k) => hints[k][side(k, z)]).join('<br>'))}
        ${row('bookmark', '새로 열린 것', '냉장고에 붙이는 다짐', '', `지키면 해마다 2월에 상을 받아요.${left > 0 ? ` 아직 못 겪은 큰일도 ${left}가지 남았어요.` : ''}`)}
      </ul>
      <div class="vw-foot">${btn('다짐부터 붙이기', () => go(() => draw(z)))}${btn('바로 시작하기', () => go(() => (vows.start(z, []), save(), render())), 'gold vw-go')}</div></section>`)
  }
  function draw(z) {
    const done = kept(),
      on = []
    let shown = ''
    resetView('yr-vow')
    navBar()
    flowRoad()
    $('stamp').innerHTML = ''
    $('caption').innerHTML = ''
    $('under').innerHTML = ''
    write(`<section class="vw"><h1>다짐을 두 장까지 붙일 수 있어요</h1>
      <div class="vw-door">${keys
        .map((k) => `<button type="button" class="vw-pick" data-vow="${k}" aria-pressed="false">${note(k, '', done[k] ? `<i title="지켜 본 다짐">${icon('행운', 16)}</i>` : '')}</button>`)
        .join('')}</div>
      <div class="vw-tell" aria-live="polite"></div>
      <div class="vw-foot">${btn('안 붙이고 시작하기', () => go([]), 'vw-none')}${btn('붙이고 시작하기', () => go(on), 'gold vw-go', true)}</div></section>`)
    const box = $('paper').querySelector('.vw'),
      tellBox = box.querySelector('.vw-tell')
    const say = (key, extra = '') => {
      shown = key
      const v = book[key]
      tellBox.innerHTML = key
        ? `<p class="vw-name"><b>${v.name}</b><em data-hard="${v.hard}">${hardWords[v.hard]}</em></p>${extra ? `<p class="vw-no">${extra}</p>` : ''}<p><i>깨질 때</i><span>${v.rule}</span></p><p><i>바뀔 것</i><span>${v.life}</span></p><p><i>받을 상</i><span>지킨 해마다 2월에 ${good(vows.worth(z, { key }, 1))}, 다음 해에는 +${vows.worth(z, { key }, 2).split('+')[1]}. 오래 지킬수록 커져요.</span></p>`
        : '<p class="vw-first">쪽지를 누르면 언제 깨지는지 나와요. 지킨 해마다 2월에 상이 있고 오래 지킬수록 커져요. 깨지면 그때부터는 상이 없어요. 이미 받은 상은 그대로예요.</p>'
    }
    const paint = () => {
      for (const b of box.querySelectorAll('.vw-pick')) {
        const k = b.dataset.vow
        b.setAttribute('aria-pressed', on.includes(k))
        b.classList.toggle('off', !on.includes(k) && (on.length >= vows.most || !!vows.shut(z, k, on)))
      }
      const go = box.querySelector('.vw-go')
      go.disabled = !on.length
      go.textContent = on.length === 2 ? '두 장 붙이고 시작하기' : on.length ? '한 장 붙이고 시작하기' : '붙이고 시작하기'
    }
    box.querySelector('.vw-door').addEventListener('click', (e) => {
      const k = e.target.closest('.vw-pick')?.dataset.vow
      if (!k) return
      const at = on.indexOf(k),
        no = at < 0 && (vows.shut(z, k, on) || (on.length >= vows.most ? '벌써 두 장이에요. 붙인 쪽지를 누르면 떨어져요.' : ''))
      if (at >= 0) on.splice(at, 1)
      else if (!no) on.push(k)
      sfx(no ? 'tick' : at >= 0 ? 'page' : 'stamp')
      say(at >= 0 ? on.at(-1) || '' : k, no || '')
      paint()
    })
    const go = (list) => {
      vows.start(z, list)
      save()
      sfx('good')
      render()
    }
    say(shown)
    paint()
  }

  // ── 노는 동안 ──
  // 찢어진 쪽지. 두 조각이 벌어지며 떨어진다.
  const torn = (key) => `<div class="vw-torn">${note(key, 'l')}${note(key, 'r')}</div>`
  const slip = (p) => {
    const rest = s ? vows.live(s) : []
    return `<div class="yr-slip vw-slip"><h3>다짐이 깨졌어요</h3>${torn(p.key)}<p>${tell(s, p.why)}</p>${
      p.lost ? `<p class="vw-lost">${p.years ? `<b>${p.years}년</b> 지킨 다짐이에요. ` : ''}${year(s) === 9 ? '1월' : '2월'}에 받을 상 <s>${good(p.lost)}</s>${particle(p.lost.split('+')[1], '이/가')} 없어졌어요.${p.years ? ' 그동안 받은 것은 그대로예요.' : ''}</p>` : ''
    }<small>${
      rest.length ? `‘${book[rest[0].key].name}’${particle(book[rest[0].key].name, '은/는')} 그대로 붙어 있어요.` : '깎이는 것은 없어요. 이어서 키우면 돼요.'
    }</small></div>`
  }
  function spot() {
    let box = document.getElementById('vow-spot')
    const list = s ? vows.mine(s) : [],
      live = list.filter((v) => !v.broke).length,
      // 제일 오래 지킨 햇수
      long = Math.max(0, ...list.filter((v) => !v.broke).map((v) => vows.years(s, v)))
    if (!list.length || year(s) > 9) return box?.remove()
    if (!box) {
      box = document.createElement('div')
      box.id = 'vow-spot'
      document.querySelector('.frame').append(box)
    }
    box.innerHTML = btn(`${icon('bookmark', 22)}<span>다짐 ${live}${long ? `<small> ${long}년</small>` : ''}</span>`, () => sheet(), live ? '' : 'none', false, '냉장고에 붙인 다짐 보기')
  }
  function sheet() {
    modal(
      '냉장고에 붙인 다짐',
      `<ul class="vw-list">${vows
        .mine(s)
        .map((v) => `<li class="${v.broke ? 'broke' : ''}">${note(v.key)}<div><p class="vw-now">${tell(s, vows.state(s, v))}</p>${paid(v)}<p>${v.broke ? tell(s, v.broke.why) : book[v.key].rule}</p></div></li>`)
        .join('')}</ul>`,
    )
  }
  // 몇 년을 지켰고 2월에 무엇을 받나. 깨진 것은 몇 년에서 멈췄는지 적는다.
  const paid = (v) => {
    const n = vows.years(s, v),
      fx = vows.prize(s, v)
    if (v.broke) return n ? `<p class="vw-paid">${n}년을 지켰어요</p>` : ''
    return `<p class="vw-paid">${n ? `<b>${n}년</b> 지켰어요` : '올해가 첫해예요'}${fx ? ` · ${year(s) === 9 ? '1월' : '2월'}까지 지키면 <b>${good(fx)}</b>` : ''}</p>`
  }
  // 계절 카드에 붙이는 말
  const flag = (kind, c) => {
    if (!vows.live(s).length) return ''
    const pick = kind === 'role' ? { role: c.key } : { dir: c.only ? c.base : c.key },
      { breaks, need } = vows.card(s, { ...pick, heard: kind === 'dir' ? () => seasonHeart(s, { dir: c.only ? c.base : c.key, once: c.only?.key }).heard : null })
    // ‘올해 다짐’은 그 카드를 골라야 지켜지는 것이다. 다른 카드에 깨진다고 적는 것은 이번이 마지막일 때뿐이다.
    return breaks.length ? '<em class="vw-tag">다짐이 깨져요</em>' : need.length ? '<em class="vw-tag need">올해 할 다짐</em>' : ''
  }
  const warns = (choice) => {
    const { breaks } = vows.card(s, choice)
    return breaks.map((k) => {
      const v = vows.on(s, k),
        fx = v && vows.prize(s, v),
        n = v ? vows.years(s, v) : 0
      return `이대로 하면 ${n ? n + '년 지킨 ' : ''}‘${book[k].name}’${particle(book[k].name, '이/가')} 깨져요.${fx ? ` ${year(s) === 9 ? '1월' : '2월'}에 받을 상(${good(fx)})도 없어져요.` : ''}`
    })
  }

  // ── 결말과 앨범 ──
  function story(r, title = '<h3>냉장고에 붙였던 다짐</h3>') {
    if (!r.vows?.length) return ''
    return `${title}${r.vows
      .filter((v) => book[v.key])
      .map((v) => `<div class="vw-end">${v.kept ? note(v.key, 'done', `<u>지켰다</u>`) : torn(v.key)}<p>${v.kept ? v.last : `<b>${v.years ? `${v.years}년을 지키고 ` : ''}${v.when}에 찢어졌어요.</b> ${v.why}`}</p></div>`)
      .join('')}`
  }
  const stamps = (r) => (r.vows || []).filter((v) => v.kept && book[v.key]).map((v) => `<em class="vw-seal">지킨 다짐: ${book[v.key].name}</em>`).join('')
  function keep(r) {
    const all = kept()
    let new1 = false
    for (const v of r.vows || [])
      if (v.kept && !all[v.key]?.runs?.includes(r.runId)) {
        const was = all[v.key] || { name: '', runs: [] }
        all[v.key] = { name: r.origin?.name || '', runs: [...was.runs, r.runId].slice(-20) }
        new1 = true
      }
    if (new1) put(vowKey, all)
    if (r.origin?.weekly) {
      const list = weeks()
      list[r.origin.weekly.n] = { tie: r.tie, title: r.title, version: r.origin.weekly.version }
      put(weekKey, list)
    }
  }
  const back = () => (innerWidth <= 810 ? albumView : null)
  function shelf() {
    const all = kept()
    shelfLeaf(
      '지킨 다짐',
      `<ul class="vw-shelf">${keys
        .map((k) => `<li class="${all[k] ? '' : 'empty'}">${note(k)}<small>${all[k] ? `${calledName(all[k].name)}네에서 지켰어요${all[k].runs.length > 1 ? `. 모두 ${all[k].runs.length}번` : ''}` : '아직 못 지켰어요'}</small></li>`)
        .join('')}</ul>`,
      'vows',
    )
  }
  let shelfLeaf = () => {}
  function rows(leaf) {
    shelfLeaf = (title, body, tab, more = {}) => leaf(title, body, { back: back(), tab, ...more })
    const books = read(archiveKey, []),
      lines = chains(books),
      n = Object.keys(kept()).filter((k) => book[k]).length,
      // 다짐이 있다는 것은 다짐을 한 번 본 사람에게만 보인다.
      met = n || books.some((r) => r.vows?.length) || s?.vows?.length
    return {
      first: lines.length ? [['tree', '가계도', `${Math.max(...lines.map((l) => l.length))}명`, 'family', () => tree()]] : [],
      last: met ? [['vows', '지킨 다짐', `${n} / ${keys.length}`, 'bookmark', shelf]] : [],
    }
  }

  // ── 가계도 ──
  // 한 줄기는 이어서 키운 아이들이다. 둘째는 앞 아이의 동생, 다음 세대는 앞 아이의 아이다(heir.js).
  // 오래된 기록이 앨범에서 밀려나도 뒤 아이의 기록에 앞 아이 이름이 남아 있어서 빈자리 없이 이어진다.
  function chains(books) {
    const by = new Map(books.filter((r) => r.runId && r.origin).map((r) => [r.runId, r])),
      has = new Set([...by.values()].map((r) => r.origin.elder?.runId).filter(Boolean))
    return [...by.values()]
      .filter((r) => !has.has(r.runId) && r.origin.elder)
      .map((r) => {
        const line = []
        let at = r
        while (at) {
          const e = at.origin.elder
          line.unshift({ r: at, name: at.origin.name, girl: at.origin.family.girl, mom: at.origin.family.mom, how: e?.kind || '', job: jobOf(at) })
          const up = e && by.get(e.runId)
          if (e && !up) {
            line.unshift({ name: e.name, girl: e.girl, mom: e.mom, how: e.sib ? 'second' : '', job: e.job || '' })
            if (e.sib) line.unshift({ name: e.sib.name, girl: e.sib.girl, mom: e.mom, how: '', job: '' })
          }
          at = up
        }
        return line
      })
  }
  const jobOf = (r) => r.title || ''
  function tree(n = 0) {
    const lines = chains(read(archiveKey, [])),
      line = lines[n]
    if (!line) return
    // 형제끼리 한 층에 놓는다.
    const floors = []
    for (const p of line) {
      if (p.how === 'next' || !floors.length) floors.push([])
      floors.at(-1).push(p)
    }
    const kid = (p, i) => {
      const z = { ...makeFamily({ girl: p.girl, mom: p.mom, diff: 1 }, p.r?.origin.seed || 7), turn: 119, name: p.name },
        inner = `${avatar(z, 'child', 'smile', 56)}<b>${p.name}</b><small>${p.job || '옛날 앨범에 있던 아이'}</small>`
      return `<li data-at="${line.indexOf(p)}">${p.r ? btn(inner, () => openRecord(p.r), '', false, `${calledName(p.name)}네 이야기 보기`) : `<div>${inner}</div>`}<em>${p.how === 'second' ? `${floors[i][0].name} ${floors[i][0].girl ? (p.girl ? '여동생' : '남동생') : p.girl ? '여동생' : '남동생'}` : ''}</em></li>`
    }
    const first = line[0],
      z0 = { ...makeFamily({ girl: first.girl, mom: first.mom, diff: 1 }, first.r?.origin.seed || 7), turn: 24 }
    const duo = `<div class="vw-duo" data-at="me">${avatar(z0, 'me', 'smile', 46)}<b>나</b>${icon('heart', 18)}<b>${first.mom ? '남편' : '아내'}</b>${avatar(z0, 'partner', 'smile', 46)}</div>`
    shelfLeaf(
      '가계도',
      `<div class="vw-tree"><svg aria-hidden="true"></svg>${duo}${floors
        .map((f, i) => `${i ? `<p class="vw-kid-of">${calledName(floors[i - 1].at(-1).name)}의 아이${f.length > 1 ? '들' : ''}</p>` : ''}<ul>${f.map((p) => kid(p, i)).join('')}</ul>`)
        .join('')}</div>`,
      'tree',
      { n, all: lines.length, go: tree },
    )
    join(floors, line)
    // 글씨가 늦게 오면 칸 높이가 달라진다.
    document.fonts?.ready?.then(() => join(floors, line))
  }
  const openRecord = (r) => {
    const all = read(archiveKey, [])
    openBook(all, all.findIndex((o) => o.runId === r.runId))
  }
  // 부모 칸 아래에서 아이들 칸 위로 줄을 긋는다.
  function join(floors, line) {
    const box = document.querySelector('.vw-tree')
    if (!box) return
    const svg = box.querySelector('svg'),
      home = box.getBoundingClientRect(),
      at = (key) => {
        const b = box.querySelector(`[data-at="${key}"]`).getBoundingClientRect()
        return { x: Math.round(b.left + b.width / 2 - home.left), top: Math.round(b.top - home.top), low: Math.round(b.bottom - home.top) }
      }
    svg.setAttribute('width', home.width)
    svg.setAttribute('height', home.height)
    svg.innerHTML = floors
      .map((f, i) => {
        const up = at(i ? line.indexOf(floors[i - 1].at(-1)) : 'me'),
          kids = f.map((p) => at(line.indexOf(p))),
          bus = kids[0].top - 9
        return `<path d="M${up.x} ${up.low}V${bus}${kids.map((k) => `M${up.x} ${bus}H${k.x}V${k.top}`).join('')}"/>`
      })
      .join('')
  }

  // ── 이번 주의 집 ──
  const weekKey = 'kipsi-week-1'
  const weeks = () => read(weekKey, {}) || {}
  let grown = null
  function week() {
    const w = lastYear.week(),
      { desk, growing } = startKit,
      done = weeks()[w.n]
    const past = Object.entries(weeks())
      .filter(([n]) => +n !== w.n)
      .sort((a, b) => b[0] - a[0])[0]
    // 키우던 집이 없어지는 줄 알고 못 누르지 않게, 어디에 남는지 적는다.
    const old = read(slot),
      kept = old?.version === 3 && !old.end && (old.turn > START || old.week > 0)
    const words = `<p class="vw-week-say">월요일마다 다른 집이 나와요. 이번 주에는 이 게임을 하는 사람 모두 같은 집을 키워요. ${kept ? tell(old, '하던 {아이}네는 ‘바로 전 저장’에 남아요.') : '안 해도 괜찮아요.'}</p>`
    const page = (body, foot) => desk('st-past st-week', () => startKit.stepYear(), `이번 주의 집, ${w.n}주째`, words + body, foot)
    if (grown?.n !== w.n) {
      const el = page('<div class="vw-grow"><b>초5</b><i></i><small>고3까지 키우는 중이에요</small></div>', ''),
        label = el.querySelector('.vw-grow b'),
        bar = el.querySelector('.vw-grow i')
      return growing(
        lastYear.grower(w),
        (part) => {
          label.textContent = grades[2 + Math.min(6, Math.floor(part * 7))]
          bar.style.setProperty('--part', Math.round(part * 100) + '%')
        },
        (r) => {
          grown = { n: w.n, ...r }
          week()
        },
      )
    }
    const { z, kind } = grown,
      v = lastYear.words(z, kind),
      ending = (row) => (endings[row.tie] || endings.repair)[0]
    page(
      `<div class="vw-home"><span class="st-scene">${photoWithUs({ place: v.place, who: v.who, face: v.face, turn: z.turn }, z)}</span>
        <span class="st-who"><b>${v.name}</b><small>${z.name}, ${v.home}</small><small>${tell(z, '나는 {나}, 아이는 {딸}')}</small><span class="st-facts">${v.facts.map(([k, x]) => `<i>${k} <u>${x}</u></i>`).join('')}</span></span></div>
      <ul class="st-lines">${v.lines.map(([when, text]) => `<li><b>${when}</b><span>${text}</span></li>`).join('')}</ul>
      ${done ? `<p class="vw-done">이번 주에 한 번 키웠어요. 우리 집 결말은 ‘${ending(done)}’${particle(ending(done), '이었어요/였어요')}.</p>` : past ? `<p class="vw-done">${past[0]}주째 집은 ‘${ending(past[1])}’${particle(ending(past[1]), '으로/로')} 끝났어요.</p>` : ''}`,
      btn(`<b>${calledName(z.name) + particle(calledName(z.name), '과/와')} 고3 ${done ? '다시 ' : ''}시작하기</b>`, () => {
        const mine = structuredClone(z)
        mine.weekly = { n: w.n, version: gameVersion }
        lastYear.settle(mine)
        mine.edition = String(crypto.getRandomValues(new Uint32Array(1))[0])
        moveInto(mine)
      }, 'st-go st-next'),
    )
  }
  const weekButton = () => btn('이번 주의 집', () => week(), 'st-again vw-week')

  return { gate, slip, spot, sheet, flag, warns, story, stamps, keep, rows, tree, week, weekButton }
})()
