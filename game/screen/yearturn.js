'use strict'
// 한 해를 여닫는 장면. 3월의 부탁, 2월의 도장과 반 배정, 3월 2일 아침 현관.
//   yearTurn.asks(item)        부탁 세 장 가운데 하나에 별을 붙인다(game.js 의 viewTable)
//   yearTurn.pages(s)          학년 끝 화면의 장 ['year', 'stamps', 'klass']. 첫 장은 yearly.js 의 yearEndView 가 그린다
//   yearTurn.page(item)        둘째 장부터 그린다. 몇째 장인지는 줄에 선 일(item.page)에 적혀서 껐다 켜도 그 장이 열린다
//   yearTurn.foot(item)        장 밑의 단추. 마지막 장에서만 3월로 넘어간다
//   yearTurn.door(s, next)     해가 바뀐 3월 첫 주. 장면을 띄웠으면 true 이고 누르면 next 로 넘어간다(flow.js 의 endWeek)
//   yearTurn.years(s, r)       결말 편지 앞. 여덟 해의 신발이 지나가고, 그 밑에 부탁의 도장 한 줄이 남는다
{
  const { enter, later, movedRow, face, sound, music, still, narrow } = yearTools
  // 말은 <q>, 앞뒤의 글은 그대로 둔다.
  const quote = (text) => String(text).replace(/“[^”]*”/g, (q) => `<q>${q}</q>`)
  const whose = (r) => ({ child: tell(s, '{아이}'), partner: tell(s, '{짝}'), teacher: '담임 선생님' })[r.who]
  const mood = (r) => ({ child: r.ok === false ? 'home' : 'cheer', partner: r.ok === false ? 'listen' : 'smile', teacher: '' })[r.who]
  const starShape = '<svg class="ye-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 17.8l-6.3 3.5L7 14.1l-5.2-5 7.1-.9z"/></svg>'

  // ── 신발 ── 점을 찍어 그린, 위에서 내려다본 한 켤레다. 발이 해마다 크므로 그림 파일로 두지 않는다.
  const forms = {
    // 끈이 있는 운동화와 끈이 없는 어른 구두
    kid: '..kkkkk../.kwwwwwk./kwwwwwwwk/kwcccccwk/kccccccck/kccwwwcck/kcckkkcck/kccwwwcck/kcckkkcck/kccwwwcck/kcdddddck/kcdddddck/kcdddddck/kcdddddck/kccdddcck/.kccccck./.kwwwwwk./..kkkkk..',
    adult: '..kkkkk../.kccccck./kccclccck/kccclccck/kccccccck/kccccccck/kllllllck/kccccccck/kccdddcck/kcdddddck/kcdddddck/kcdddddck/kcdddddck/kcdddddck/kccdddcck/.kccccck./.kccccck./..kkkkk..',
  }
  const colors = { kid: [{ c: '#d9573f' }, { c: '#e08a2e' }, { c: '#e7e3da' }, { c: '#4a6fb5' }, { c: '#6a9a86' }, { c: '#3d4660' }, { c: '#8a8fa3' }, { c: '#2f3346' }], me: { c: '#7a4a33', l: '#a87350' }, partner: { c: '#3a3440', l: '#6d6476' } }
  function one(form, tint) {
    const fill = { k: '#2a2031', w: '#fffaf0', d: '#574a5c', ...tint }
    return forms[form]
      .split('/')
      .flatMap((line, y) => [...line.matchAll(/([a-z])\1*/g)].map((m) => `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1.04" fill="${fill[m[1]]}"/>`))
      .join('')
  }
  // 아이 발은 해마다 큰다. 1이 엄마 신발이고 아빠 신발은 조금 더 크다.
  const mine = (z) => (z.family.mom ? 1 : 1.12),
    kidSize = (z, y) => (z.family.girl ? [0.74, 0.79, 0.86, 0.93, 0.98, 1, 1, 1] : [0.74, 0.8, 0.89, 0.97, 1.05, 1.1, 1.12, 1.12])[limit(y - 2, 0, 7)]
  // neat 0 한 짝이 날아가 있다, 1 조금 비뚤다, 2 나란하다
  const neatOf = (z) => (z.자율 < 45 ? 0 : z.자율 < 60 ? 1 : 2)
  function pair(form, tint, size, x, floor, neat = 2) {
    const u = 3.3 * size,
      foot = (dx, dy, turn) => `<g transform="translate(${x + dx * size} ${floor + dy - 18 * u}) rotate(${turn} ${4.5 * u} ${9 * u}) scale(${u})">${one(form, tint)}</g>`
    return foot(-32, 0, [-8, -6, 0][neat]) + (neat ? foot(2, 0, neat === 1 ? 9 : 0) : foot(16, -26, 78))
  }
  const kidTint = (y) => colors.kid[limit(y - 2, 0, 7)]
  function hall(z, inDorm) {
    const y = year(z),
      size = kidSize(z, y),
      neat = neatOf(z)
    if (inDorm) {
      const box = (x, i) => `<rect x="${x}" y="14" width="96" height="104" fill="#8d9bb0"/><rect x="${x + 5}" y="19" width="86" height="94" fill="#3c4660"/><rect x="${x + 24}" y="4" width="48" height="16" fill="${i === 1 ? '#fff6d8' : '#c4cddb'}"/>`
      return (
        `<svg class="ye-hall" viewBox="66 0 190 130" shape-rendering="crispEdges" role="img" aria-label="${tell(z, '기숙사 신발장에 넣은 {아이} 운동화')}"><rect width="320" height="130" fill="#b9c4d4"/>` +
        [10, 112, 214].map(box).join('') +
        pair('kid', kidTint(y), size * 1.1, 160, 111, neat) +
        `<text x="160" y="16.5" text-anchor="middle" font-size="13" fill="#2a2031">${z.name}</text></svg>`
      )
    }
    const tile = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 40}" y="${20 + (i % 2) * 55}" width="40" height="55" fill="#cbb9a3"/>`).join('')
    return (
      `<svg class="ye-hall" viewBox="66 8 190 122" shape-rendering="crispEdges" role="img" aria-label="${tell(z, '현관에 놓인 {아이} 신발과 {나} 신발')}"><rect width="320" height="130" fill="#d8c8b2"/>${tile}` +
      `<rect width="320" height="20" fill="#a8713f"/><rect y="17" width="320" height="4" fill="#7c4f2c"/>` +
      pair('kid', kidTint(y), size, 112, 118, neat) +
      pair('adult', colors.me, mine(z), 210, 118) +
      `</svg>`
    )
  }
  // 결말 편지 앞. 초5부터 고3까지 한 켤레씩 지나가고, 마지막에 어른 신발만 남는다.
  function shoes(z) {
    // 고3 한 해만 한 집은 그해 신발만 지나간다.
    const first = z.jumped != null ? 9 : 2,
      wait = (9 - first) * 0.7 + 1.2
    const ways = new Map((z.door || []).map((d) => [d.y, d.neat])),
      step = (y) => {
        const i = y - first
        return `<g class="ye-pass" style="--i:${i}">${pair('kid', kidTint(y), kidSize(z, y), 160, 112, ways.get(y) ?? 2)}<text x="160" y="16" text-anchor="middle" font-size="15" fill="#5a4334">${grades[y]}</text></g>`
      }
    const apart = on(z, 'separate')
    return (
      `<figure class="ye-years"><svg viewBox="40 0 240 130" shape-rendering="crispEdges" role="img" aria-label="${tell(z, (first > 2 ? '고3 때 신던' : '초5부터 고3까지') + ' {아이} 신발이 지나가고 현관에 어른 신발이 놓여 있다')}"><rect width="320" height="130" fill="#d8c8b2"/>` +
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 40}" y="${20 + (i % 2) * 55}" width="40" height="55" fill="#cbb9a3"/>`).join('') +
      [2, 3, 4, 5, 6, 7, 8, 9].filter((y) => y >= first).map(step).join('') +
      `<g class="ye-stay" style="animation-delay:${wait.toFixed(1)}s">${pair('adult', colors.me, mine(z), apart ? 160 : 110, 118)}${apart ? '' : pair('adult', colors.partner, z.family.mom ? 1.12 : 1, 212, 118)}</g></svg>` +
      `<figcaption style="animation-delay:${(wait + 0.4).toFixed(1)}s">${tell(z, '이제 현관에 {아이} 신발이 없다.')}</figcaption></figure>`
    )
  }

  // ── 3월의 부탁 ────────────────────────────────────────
  // 누르면 별이 붙고, 그 부탁이 무엇을 세는지와 해냈을 때 좋아지는 것이 바로 아래에 나온다.
  const memo = (r, i, extra = '', under = '') =>
    `<span class="ye-face">${face(r.who, mood(r), 44)}</span><span class="ye-words"><small>${whose(r)}의 부탁${extra}</small><b>“${askTalk.why(s, r)}”</b><span class="ye-goal">${askTalk.goal(s, r)}</span>${under}</span>`
  // 어려움과 상. 세 장을 견주고 별을 고르라고 누르기 전부터 쪽지마다 적어 둔다.
  const prizeNames = { 신뢰: '나와 사이', 열정: '의욕', 부부: '부부 사이', 체력: '내 체력', 성실: '꾸준함', 자율: '스스로 하기' }
  const prize = (r) =>
    `<span class="ye-prize"><em data-lv="${r.lv}">${askTalk.level(r)}</em>${readEffects(asks.giftOf(s, r.who, true, r.lv)).map(([k, n]) => `<i>${prizeNames[k] || k} <b>+${n}</b></i>`).join('')}</span>`
  function askView(item) {
    const list = s.asks?.y === year(s) ? null : asks.offers(s)
    if (!list?.length) return done()
    let star = -1
    enter('asks', { place: 'kitchen', who: 'none' })
    const pick = (i) => {
      star = i
      const r = list[i],
        box = $('paper')
      box.querySelectorAll('.ye-memo').forEach((n, k) => {
        n.classList.toggle('on', k === i)
        n.setAttribute('aria-pressed', k === i)
      })
      box.querySelector('.ye-tell').innerHTML =
        `<p>${askTalk.rule(s, r)}</p><small>${askTalk.due(s, r)}예요. 별을 안 붙이면 상은 ${readEffects(asks.giftOf(s, r.who, false, r.lv)).map(([k, n]) => `${prizeNames[k] || k} +${n}`).join(', ')}뿐이에요.</small>`
      const go = box.querySelector('.yr-go')
      go.disabled = false
      go.textContent = '이 부탁에 별 붙이기'
      sound('stamp')
    }
    const go = () => {
      if (star < 0) return
      asks.take(s, star, list)
      s.queue = s.queue.filter((q) => q !== item)
      sound('success')
      render()
    }
    write(
      `<div class="ye-fridge"><h1>${s.askLog?.length ? '올해의 부탁' : '냉장고에 붙은 부탁 ' + ['', '한', '두', '세'][list.length] + ' 장'}</h1>` +
        `<p class="ye-lead">별 붙인 부탁은 상이 더 커요.${s.askLog?.length ? '' : ' 못 해도 깎이지 않아요.'}</p>` +
        `<div class="ye-memos">${list
          .map((r, i) => btn(memo(r, i, askTalk.was(r) ? `<em>${askTalk.was(r)}</em>` : '', prize(r)) + starShape, () => pick(i), `ye-memo ye-${r.who}`))
          .join('')}</div>` +
        '<div class="ye-tell"><p>어느 부탁을 제일 먼저 들어줄까요?</p></div>' +
        btn('별 붙일 부탁을 눌러 주세요', go, 'yr-go gold', true) +
        '</div>',
    )
    music('warm')
    sound('page')
  }

  // ── 한 학년 끝 ────────────────────────────────────────
  const pages = (z = s) => ['year', ...(z.asks?.y === year(z) ? ['stamps'] : []), ...(typeof klass !== 'undefined' && klass.dealt.includes(year(z)) ? ['klass'] : [])]
  function foot(item) {
    if ((item.page || 0) < pages().length - 1)
      return btn(
        { stamps: '부탁 쪽지 보기', klass: '반 배정 보기' }[pages()[(item.page || 0) + 1]],
        () => {
          item.page = (item.page || 0) + 1
          render()
        },
        'yr-go',
      )
    return (
      btn(year(s) === 9 ? '다음으로' : '3월 2일로', () => done(), 'yr-go') +
      btn(
        '오늘은 여기까지',
        () => {
          s.queue.shift()
          save()
          // 아이 말을 더 듣고 하던 데로 돌아오면 이 장이 다시 열린다. 첫 화면으로 나오면 홈 화면에 붙이기를 한 번 권한다.
          visit.rest(
            () => {
              s.queue.unshift(item)
              render()
            },
            () => setTimeout(() => typeof keepsafe !== 'undefined' && !$('pop').open && keepsafe.offer(), 700),
          )
        },
        'yr-alt',
      )
    )
  }
  // 하나씩 뒤집는 장. 카드를 눌러도 되고 아래 단추를 되풀이해 눌러도 된다. 다 뒤집으면 단추가 바뀐다.
  function flips(item, { title, lead, cards, word, cls, after }) {
    // 다 뒤집어 보고 ‘오늘은 여기까지’에서 돌아온 장은 뒤집힌 채로 둔다.
    const seen = item.seen === item.page
    let open = seen ? cards.length : 0
    enter('end', { place: 'living', who: 'none' })
    const draw = () => {
      $('paper').querySelector('.ye-end').dataset.open = open
      $('paper').querySelector('.ye-foot').innerHTML = open < cards.length ? btn(word, next, 'yr-go') : foot(item)
    }
    const flip = (i) => {
      const n = $('paper').querySelectorAll('.ye-card')[i]
      if (!n || n.classList.contains('open')) return
      $('paper').querySelectorAll('.ye-card.now').forEach((c) => c.classList.remove('now'))
      n.classList.add('open', 'now')
      n.innerHTML = cards[i].back
      sound(cards[i].good ? 'stamp' : 'page')
      if (cards[i].star && cards[i].good) later(260, () => sound('success'))
      open = $('paper').querySelectorAll('.ye-card.open').length
      if (open === cards.length) item.seen = item.page
      if (open === cards.length && after) $('paper').querySelector('.ye-after').innerHTML = after
      draw()
    }
    const next = () => flip([...$('paper').querySelectorAll('.ye-card')].findIndex((n) => !n.classList.contains('open')))
    write(
      `<div class="ye-end ${cls}"><h1>${title}</h1>${lead ? `<p class="ye-lead">${lead}</p>` : ''}` +
        `<div class="ye-cards">${cards.map((c, i) => btn(seen ? c.back : c.front, () => flip(i), 'ye-card ' + (c.cls || '') + (seen ? ' open' : ''))).join('')}</div>` +
        `<p class="ye-after">${(seen && after) || ''}</p><div class="ye-foot yr-two"></div></div>`,
    )
    draw()
    music('warm')
  }
  const seal = (r) => `<span class="ye-seal${r.ok ? '' : ' ye-no'}">${r.ok ? '해냈<br>어요' : r.half ? '줄여서<br>해냄' : ['달', '번'].includes(asks.kinds[r.key].unit) ? `${r.got}<i>/${r.cut || r.need}</i>` : '못<br>해냄'}</span>`
  function stampPage(item) {
    const list = asks.settle(s),
      good = list.filter((r) => r.ok).length
    save()
    const cards = list.map((r, i) => ({
      good: r.ok,
      star: r.star,
      cls: `ye-${r.who}${r.star ? ' ye-starred' : ''}`,
      front: memo(r, i) + (r.star ? starShape : ''),
      back:
        `<span class="ye-face">${face(r.who, mood(r), 44)}</span><span class="ye-words"><small>${r.star ? '별 붙인 부탁, ' : ''}${askTalk.name(s, r)}</small><strong>${askTalk.fact(s, r)}</strong>` +
        `<b>${quote(askTalk.said(s, r))}</b>${r.moved ? `<span class="ye-moved">${movedRow(r.moved)}</span>` : ''}</span>${seal(r)}`,
    }))
    flips(item, {
      cls: 'ye-stamps',
      title: '올해의 부탁, 어떻게 됐나',
      lead: year(s) === 2 ? '4월에 냉장고에 붙인 쪽지를 하나씩 뒤집어 보세요.' : '3월에 냉장고에 붙인 쪽지를 하나씩 뒤집어 보세요.',
      word: '쪽지 뒤집기',
      cards,
      after: good === list.length ? `${['', '한', '두', '세'][good]} 장 다 해냈어요!` : good ? `${list.length === 3 ? '세' : '두'} 장 가운데 ${['', '한', '두'][good]} 장을 해냈어요.` : '올해는 못 해냈어요. 나빠지는 건 없어요.',
    })
  }
  function klassPage(item) {
    const k = klass.deal(s),
      room = `${grades[k.y]} ${k.cls}반`,
      buddy = k.list.find((r) => r.who === 'buddy'),
      kind = { buddy: '단짝', crush: s.heart?.state === 'dating' ? '사귀는 아이' : '좋아하는 아이', neighbor: '옆집 아이', pal: '같이 노는 친구' }
    save()
    flips(item, {
      cls: 'ye-klass',
      title: `${room}이 됐어요`,
      lead: year(s) === 8 ? tell(s, '{아이}이/가 학교 앱에서 먼저 보고 문자를 보냈어요. 담임 선생님은 3월 2일에 알려 준대요.') : '학교에서 문자가 왔어요. 담임 선생님은 3월 2일에 알려 준대요.',
      word: '이름표 뒤집기',
      cards: k.list.map((r) => ({
        good: r.same,
        star: r.who === 'buddy',
        cls: 'ye-tag-card',
        front: `<span class="ye-words"><small>${kind[r.who]}</small><b>${r.name}</b></span><span class="ye-room">?</span>`,
        back: `<span class="ye-words"><small>${kind[r.who]} ${r.name}</small><b>${quote(klass.say(s, r))}</b></span><span class="ye-room${r.same ? ' ye-same' : ''}">${r.cls}반</span>`,
      })),
      after: buddy ? tell(s, buddy.same ? '단짝과 같은 반이라 {아이} 친구 사이가 새 학년 내내 조금 더 좋아져요.' : '단짝과 반이 달라서 {아이} 친구 사이가 새 학년에 조금 멀어져요.') : '',
    })
  }
  function page(item) {
    const now = pages()[item.page]
    if (now === 'stamps') return stampPage(item)
    if (now === 'klass') return klassPage(item)
    done()
  }

  // ── 결말에 남는 도장 ── 해마다 쪽지 세 장. 해낸 것은 붉은 도장, 별 붙인 것은 별 모양이다.
  function stampRow(r) {
    const list = r.asks || [],
      all = list.flatMap((y) => y.list),
      done = all.filter((a) => a.ok).length
    if (!all.length) return ''
    const kept = `부탁 ${all.length}장 가운데 ${done ? done + '장을 들어줬어요' : '들어준 것이 없어요'}`
    return (
      `<div class="ye-log" role="img" aria-label="${kept}"><b>${r.short ? '고3 때' : '해마다'} 냉장고에 붙은 부탁</b><ol>` +
      list.map((y) => `<li><span>${y.list.map((a) => `<i class="${a.ok ? 'on' : ''}${a.star ? ' star' : ''}">${a.star ? '★' : '●'}</i>`).join('')}</span><small>${grades[y.y]}</small></li>`).join('') +
      `</ol><p>${kept}.</p></div>`
    )
  }

  // ── 3월 2일 아침 현관 ──────────────────────────────────
  function door(z, next) {
    if (z.turn % 12 !== 0 || year(z) < 3 || year(z) > 9 || flow.yearShown === z.turn) return false
    flow.yearShown = z.turn
    const inDorm = year(z) >= 7 && !!dormTerm(z),
      line = doorTalk.line(z),
      last = (z.askLog || []).at(-1),
      kept = gloomy(z) || on(z, 'separate') ? '' : asks.thanks(z),
      who = kept && last.list.find((r) => r.star).who
    z.door = [...(z.door || []).filter((d) => d.y !== year(z)), { y: year(z), way: doorTalk.way(z), neat: neatOf(z) }]
    const near = doorTalk.way(z) === 'near' && !gloomy(z)
    $('time').textContent = stamp(z) + ' ' + weekNames[0]
    flowRoad()
    flow.lines = []
    showLine({ text: line, place: inDorm ? 'dorm' : 'door', who: 'child', face: near ? 'cheer' : 'school', run: 'walk', light: 'day' })
    // 신발은 장면 한쪽에 작은 사진으로 붙는다. 아이는 그대로 보인다.
    $('stamp').innerHTML = `<div class="fl-year ye-door"><b>3월 2일, ${grades[year(z)]}</b>${hall(z, inDorm)}</div>`
    sound('schoolbell')
    const wait = (text, fn) => flowPause(Math.max(readSpan(text), 1200), fn, { ready: 450, hold: 350 })
    // 작년에 별 붙인 부탁을 해낸 집에는 그 사람의 말이 한마디 더 온다.
    wait(line, () => {
      if (!kept) return next()
      const text = who === 'partner' ? tell(z, '{짝}이/가 말했다. ') + `“${kept}”` : tell(z, '{아이}이/가 문 앞에서 돌아봤다. ') + `“${kept}”`
      showLine({ text, place: inDorm ? 'dorm' : 'door', who: who === 'partner' ? 'couple' : 'child', face: near ? 'giggle' : 'home', run: 'talk', light: 'day' })
      wait(text, next)
    })
    return true
  }

  globalThis.yearTurn = { asks: askView, pages, page, foot, door, years: (z, r) => `<div class="ye-last">${shoes(z)}${stampRow(r)}</div>` }
}
