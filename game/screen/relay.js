'use strict'
// 결말에서 다음 회차로 넘어가는 장면. 졸업 사진을 뒤집으면 사진을 찍은 아이가 있다.
//   relay.open(r, 어디부터)  졸업 기록 r 을 잇는다. 'name' 이면 이미 본 장면은 건너뛰고 이름부터 짓는다
//   relay.card()             첫 화면에 놓을 단추. 이어 갈 집이 없으면 빈 글
//   relay.deed(r)            졸업 앨범 한 권에 놓을 단추, relay.label(r) 결말 마지막 장의 단추에 쓸 말
//   relay.tale(z, 짧게)      이어받은 집의 초5 첫날. start.js 의 prologue 가 읽는다
//   relay.opening(z)         두 번째 집부터 첫 주에 나오는 한 줄. 처음 하는 사람의 안내 자리다(flow.js)
// 무엇을 물려받는지는 engine/heir.js 가 정한다. 이 장면을 보기 전에는 어디에도 둘째 얘기를 적지 않는다.
const relayKey = 'kipsi-heir-1'
const relay = (() => {
  // 적어 두는 것: 이 장면을 본 적이 있나(second, next), 나중에 하겠다고 한 기록과 지어 둔 이름
  const memo = () => read(relayKey, {}) || {},
    keep = (v) => put(relayKey, { ...memo(), ...v })
  const childOf = (r) => recordFamily(r)
  const say = (r, text) => tell(childOf(r), text)
  const ages = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉']

  // ── 사진 ──
  const W = 1120,
    H = 630
  const board = () => Object.assign(document.createElement('canvas'), { width: W, height: H })
  const later = (r) => ({ ...makeFamily({ ...childOf(r).family, name: childOf(r).name, area: childOf(r).area }, childOf(r).seed), turn: 109 })
  // 졸업식 그림 가운데의 뒷모습은 단발머리 여학생이다. 아들이면 강당에 셋을 세운다(endings.js 의 dayPage 와 같다).
  const gradShot = (r) => {
    const z = { ...later(r), turn: 119 },
      far = endingBook.far(r)
    return sceneShot(z, { place: z.family.girl ? 'graduation' : 'hall', who: 'family', face: far ? 'quiet' : 'cheer', tone: far ? 'awkward' : 'smile' })
  }
  const grownShot = (r) => sceneShot(later(r), { place: 'living', who: 'later', job: r.job })
  // 초4 아이. kids 그림에서 맨 앞의 어린 칸을 쓴다.
  // holding 은 1 이 사진을 찍는 중, 2 가 휴대폰을 내리고 나를 보는 모습이다.
  async function kidShot(girl, place, holding) {
    const back = await sceneShot({ ...makeFamily({ girl, mom: 1 }, 7), turn: 119 }, { place, who: 'none', light: 'day' }),
      c = board(),
      g = c.getContext('2d')
    g.drawImage(back, 0, 0, W, H)
    // second 는 휴대폰을 든 둘째 그림이다(docs/art-request.md). 들어오기 전까지는 kids 에 손과 휴대폰을 그려 넣는다.
    const drawn = holding && extraArt.includes('second'),
      sheet = drawn ? 'second' : 'kids'
    await new Promise((done) => startKit.ready([sheet], done))
    const size = 640
    g.drawImage(startKit.sprite(sheet, (girl ? 0 : 4) + (drawn && holding === 2 ? 1 : 0)), W / 2 - size * 0.55, H - size + 4, size, size)
    if (holding && !drawn) phone(g, W / 2 - 6, H - 66)
    return c
  }
  // 임시: 휴대폰을 든 손. second 그림이 들어오면 이 함수째 뺀다.
  function phone(g, x, y) {
    const u = 6,
      box = (col, a, b, w, h) => {
        g.fillStyle = col
        g.fillRect(Math.round(x + a * u), Math.round(y + b * u), w * u, h * u)
      }
    // 휴대폰 뒷면
    box('#2a1b33', -22, -13, 44, 24)
    box('#2a1b33', -23, -12, 46, 22)
    box('#5d6aa6', -22, -12, 44, 22)
    box('#7e8bc4', -21, -12, 42, 2)
    box('#46518a', -21, 8, 42, 2)
    // 렌즈
    box('#2a1b33', 8, -9, 10, 10)
    box('#8f9bd0', 9, -8, 8, 8)
    box('#241a30', 10, -7, 3, 3)
    box('#241a30', 13, -4, 3, 3)
    box('#dff1ff', 10, -7, 1, 1)
    box('#ffe9a0', 14, -7, 2, 2)
    // 양쪽에서 잡은 손
    for (const side of [-1, 1]) {
      const at = (a, w) => (side < 0 ? -a - w : a)
      box('#6d2f2a', at(17, 14), -4, 14, 19)
      box('#f0b083', at(18, 12), -3, 12, 18)
      box('#ffcfa3', at(18, 11), -3, 11, 3)
      for (const v of [1, 5, 9]) {
        box('#c57f5a', at(17, 7), v, 7, 1)
        box('#ffcfa3', at(17, 7), v + 1, 7, 2)
      }
    }
  }

  // ── 넘기는 틀 ──
  // view 를 start 로 둔다. 그래야 뒤로 가기와 저장이 첫 화면과 똑같이 움직이고, 졸업한 집의 저장을 건드리지 않는다.
  function sheet(cls, body, back) {
    if (view !== 'start') {
      save()
      resetView('start')
    } else setClose()
    const el = startKit.paint(
      `<div class="st rl ${cls}">${btn('◀ 뒤로', back || (() => home(true)), 'st-small st-back-step rl-back')}${body}</div>`,
    )
    startKit.fence()
    return el
  }
  const put1 = (box, shot) => shot.then((c) => box.isConnected && box.replaceChildren(c)).catch(() => {})

  // 한 번 누르면 글이 하나 넘어간다. turn 이 있는 줄에서 사진이 뒤집힌다.
  function open(r, from = '') {
    const kind = heir.kindOf(r)
    if (!kind) return home(true)
    if (from === 'name') return naming(r)
    const young = kind === 'second',
      lines = (young ? secondLines : nextLines)(r)
    const el = sheet(
      'rl-photo',
      `<div class="rl-pic"><div class="rl-flip"><div class="rl-face"><i></i><p>${say(r, '{아이} 졸업식 날')}</p></div>` +
        `<div class="rl-face rl-behind"><i></i><p>${young ? '사진을 찍은 아이' : say(r, '어른이 된 {아이}')}</p></div></div></div>` +
        '<button type="button" class="rl-tell"><span aria-live="polite"></span><em aria-hidden="true">▼</em></button>',
    )
    const [front, behind] = el.querySelectorAll('.rl-face i'),
      text = el.querySelector('.rl-tell span')
    const shown = put1(front, gradShot(r))
    put1(behind, young ? kidShot(girlOf(r), 'gate', 1) : grownShot(r))
    tune('warm')
    let at = -1
    const next = () => {
      at++
      if (at >= lines.length) {
        keep({ [kind]: true })
        return naming(r)
      }
      const [words, flip] = lines[at]
      text.textContent = words
      text.className = ''
      void text.offsetWidth
      text.className = 'in'
      // 마지막 말은 휴대폰을 내리고 한다. 그 그림이 있을 때만 바꾼다.
      if (young && at === lines.length - 1 && extraArt.includes('second')) put1(behind, kidShot(girlOf(r), 'gate', 2))
      if (flip) {
        el.classList.add('turned')
        sfx('page')
      }
    }
    el.addEventListener('click', (e) => !e.target.closest('.rl-back') && next())
    el.querySelector('.rl-tell').focus({ preventScroll: true })
    // 빈 사진을 두고 글부터 나오지 않게 그림을 기다린다. 오래 걸리면 그냥 시작한다.
    Promise.race([shown, new Promise((done) => setTimeout(done, 1500))]).then(() => el.isConnected && at < 0 && next())
  }
  const secondLines = (r) => {
    const e = heirOf(r)
    return [
      [say(r, '졸업식 날 셋이 찍은 사진이다.')],
      ['그런데 이 사진은 누가 찍어 줬을까?'],
      [say(r, `{아이} 동생이 찍었다. {아이}보다 ${ages[e.gap]} 살 어리고, 다음 주면 5학년이 된다.`), true],
      [say(r, e.from ? '내 일기에는 이 아이 얘기가 한 번도 안 나온다. {아이} 챙기느라 정신이 없었다.' : `${e.gap}년 동안 쓴 내 일기에 이 아이 얘기가 한 번도 안 나온다. {아이} 챙기느라 정신이 없었다.`)],
      [say(r, '“{나}, 이제 내 차례야?”')],
    ]
  }
  const nextLines = (r) => {
    const e = heirOf(r)
    return [
      [say(r, '{아이} 졸업식 날 찍은 사진이다.')],
      [say(r, '그 뒤로 20년이 넘게 지났다. {아이}은/는 결혼해서 아이를 낳았다.')],
      [say(r, `${e.far ? '{아이}한테서 오랜만에 전화가 왔다.' : '일요일 저녁에 {아이}한테서 전화가 왔다.'} “{나}, 우리 애가 내일부터 5학년이야.”`), true],
      [
        say(
          r,
          e.tidy
            ? '“너는 5학년 되던 날 신발을 나란히 벗어 놓고 들어왔어.” 그 말을 했더니 {아이}은/는 기억이 안 난다면서, 자기 애는 어떻게 벗어 놓는지 내일 보고 알려 주겠다고 했다.'
            : '“너는 5학년 되던 날 신발 한 짝을 거실까지 날렸어.” 그 말을 했더니 {아이}은/는 자기 애는 안 그럴 거라고 했다.',
        ),
      ],
    ]
  }

  // ── 이름 ──
  const girlOf = (r) => {
    const m = memo()
    return m.runId === r.runId && m.girl != null ? +m.girl : +(randomAt(r.origin.seed, 'heir/girl') > 0.5)
  }
  const roundNo = () => roundOf(null)
  function naming(r) {
    const e = heirOf(r),
      young = e.kind === 'second',
      m = memo(),
      mine = m.runId === r.runId ? m : {}
    let girl = girlOf(r),
      dice = 0
    const ask = young ? '둘째 이름을 지어 주세요' : say(r, `이번에는 {아이}이/가 ${e.girl ? '엄마' : '아빠'}예요. 아이 이름을 지어 주세요`)
    const el = sheet(
      'rl-name',
      `<div class="rl-pic"><div class="rl-face"><i></i></div></div>
      <div class="rl-form"><h1>${ask}</h1>
        <div class="rl-line"><input type="text" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="아이 이름" />
          <button type="button" class="rl-dice">다른 이름</button></div>
        <div class="st-pair" role="group" aria-label="아이는"><i>아이는</i><button type="button" data-girl="1">딸</button><button type="button" data-girl="0">아들</button></div>
        ${btn(`<b>학부모 ${roundNo()}회차 시작하기</b>`, () => go(), 'st-go st-next')}
        <div class="rl-row">${btn('나중에 할게요', () => wait(), 'rl-soft')}${btn('다른 집에서 처음부터', () => startKit.fresh(), 'rl-soft')}</div></div>`,
    )
    const input = el.querySelector('input'),
      box = el.querySelector('.rl-face i')
    const tidy = () => input.value.replace(/[^가-힣a-zA-Z]/g, '').slice(0, 6)
    const chosen = () => ({ girl, name: tidy() || input.placeholder })
    const draw = () => {
      input.placeholder = heir.nameFor(r, girl, dice)
      for (const b of el.querySelectorAll('[data-girl]')) b.setAttribute('aria-pressed', +b.dataset.girl === girl)
      put1(box, kidShot(girl, young ? 'gate' : 'door', young ? 2 : 0))
    }
    const wait = () => {
      keep({ runId: r.runId, ...chosen() })
      home(true)
    }
    const go = () => {
      const c = chosen()
      // 첫째와 이름이 같으면 이야기에서 누가 누구인지 알 수 없다.
      if ([e.name, e.sib?.name, e.own].includes(c.name)) {
        input.focus()
        el.querySelector('h1').textContent = `${calledName(c.name)}${particle(calledName(c.name), '은/는')} ${c.name === (young ? e.own : e.name) ? '부모 이름이에요' : '벌써 우리 집에 있어요'}. 다른 이름으로 지어 주세요`
        return
      }
      keep({ runId: r.runId, ...c })
      ledger(r, c)
    }
    if (mine.name) input.value = mine.name
    for (const b of el.querySelectorAll('[data-girl]'))
      b.addEventListener('click', () => {
        girl = +b.dataset.girl
        sfx('tick')
        draw()
      })
    el.querySelector('.rl-dice').addEventListener('click', () => {
      dice++
      input.value = ''
      sfx('page')
      draw()
    })
    input.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter' || ev.isComposing || ev.keyCode === 229) return
      ev.preventDefault()
      input.blur()
    })
    draw()
  }

  // ── 물려받은 것 ──
  const won = (v) => Math.round(v).toLocaleString('ko-KR') + '만 원'
  function rowsOf(z) {
    const e = z.elder,
      t = (text) => tell(z, text),
      home = towns[z.area][0],
      lent = z.flags.lent || 0,
      place = [home, `보증금 ${won(z.보증금 + lent)}`, lent ? `그중 ${won(lent)}은 할머니 돈` : '']
    if (e.kind === 'next')
      return [
        ['사는 곳', ...place],
        [t('{나}가 하는 일'), e.job, ''],
        ['통장', won(z.현금), ''],
        [e.mom ? '할머니' : '할아버지', `${towns[e.area][0]}에 사신다`, e.far ? '명절에만 뵙는다' : '전화를 자주 하신다'],
      ]
    const left = e.left,
      // 등록금을 낼 때는 집에서 다닌다고 했던 집이다. 왜 나가 사는지 적어 준다.
      went = colleges.find((c) => c.title === e.college),
      closeBy = !!went && offerCosts(z, went).local
    return [
      ['통장', won(z.현금), left.saved ? `${won(left.saved)}은 적금을 깨서 넣은 돈` : ''],
      ['집', ...place],
      ...(left.debt ? [['갚을 빚', won(left.debt), left.gift ? '나머지는 할머니가 갚아 주셨다' : '한 달에 20만 원씩 갚는다']] : []),
      e.hired
        ? [t('{첫째}한테 보내는 돈'), '없다', '회사에 다녀서 자기가 번다']
        : [t('{첫째}한테 보내는 돈'), `한 달에 ${won(left.cost)}`, e.college ? (closeBy ? '집에서도 다닐 만한데 혼자 살아 보겠다고 학교 앞에 방을 얻었다. 졸업할 때까지 용돈을 보탠다' : '학교 앞에 방을 얻어 나갔다. 졸업할 때까지 방값과 용돈을 보낸다') : '용돈. 일자리를 구할 때까지 1년'],
      ['우리 부부 사이', `100 가운데 ${z.부부}`, left.parted ? t(z.elder.tie === 'twohomes' ? '따로 살자는 얘기는 {아이}이/가 클 때까지 미뤘다' : '따로 지내다가 다시 한집에 산다') : ''],
      [t('{아이}과/와 나 사이'), `100 가운데 ${z.신뢰}`, t('{첫째}만 챙겨서 조금 서운해한다')],
    ]
  }
  function ledger(r, chosen) {
    const z = heir.family(r, chosen),
      e = z.elder,
      n = roundNo(),
      drive = natureWords.drive[e.natures.drive].name
    const el = sheet(
      'rl-book',
      `<div class="rl-paper"><h1>학부모 <span class="rl-roll" aria-label="${n}"><i>${n - 1}</i><i>${n}</i></span>회차</h1>
        <h2>${e.kind === 'next' ? '새로 시작하는 살림' : '물려받은 살림'}</h2>
        <ul>${rowsOf(z)
          .map(([k, v, why]) => `<li><span>${k}</span><b>${v}</b>${why ? `<small>${why}</small>` : ''}</li>`)
          .join('')}</ul>
        <p>${tell(z, `${calledName(e.name)}${particle(calledName(e.name), '은/는')} ${drive}였다. {아이}은/는 어떤 아이인지 아직 모른다.`)}</p></div>
      <div class="rl-foot">${btn('<b>초5 첫날로 가기</b>', () => startKit.firstDay(() => z), 'st-go st-next')}</div>`,
      () => naming(r),
    )
    // 숫자가 한 칸 넘어가고 도장 소리가 난다.
    setTimeout(() => {
      if (!el.isConnected) return
      el.classList.add('rolled')
      sfx('stamp')
    }, 700)
  }

  // ── 이어 갈 집 ──
  function heirRecord() {
    const books = read(archiveKey, []),
      m = memo(),
      // 이름을 지어 둔 집이라도 이미 이어서 졸업까지 시켰으면 또 권하지 않는다. 그 아이의 졸업 기록이 다음 차례다.
      done = new Set(books.map((r) => r.origin?.elder?.runId))
    return books.find((r) => r.runId === m.runId && m.name && !done.has(r.runId) && heir.kindOf(r)) || (heir.kindOf(books[0]) ? books[0] : null)
  }
  // 장면을 본 적이 있으면 바로 이름부터 짓는다.
  const known = (r) => !!memo()[heir.kindOf(r)]
  const resume = (r) => open(r, known(r) ? 'name' : '')
  // 결말 마지막 장의 단추
  const label = (r) => (!heir.kindOf(r) ? '' : known(r) ? `${roundNo()}회차로 이어 하기` : '졸업 사진 다시 보기')
  function card() {
    const r = heirRecord()
    if (!r) return ''
    const m = memo(),
      named = m.runId === r.runId && m.name
    const [title, line] = named
      ? [`${roundNo()}회차 시작하기`, `${calledName(m.name)}${particle(calledName(m.name), '이/가')} 기다려요`]
      : known(r)
        ? [`${roundNo()}회차 시작하기`, say(r, heir.kindOf(r) === 'second' ? '성격이 다른 {아이} 동생을 키워요' : '{아이}이/가 부모가 됐어요')]
        : ['졸업 사진 다시 보기', say(r, '{아이}네 이야기가 더 있어요')]
    // 다음 판에서 달라지는 것 한 줄. 무엇이 남았는지는 앨범과 같은 수로 적는다.
    const { ends, trials } = leftOver(),
      more = [trials && `안 겪은 큰일 ${trials}`, ends && `못 본 결말 ${ends}`].filter(Boolean).join(', ')
    const girl = girlOf(r)
    return btn(
      `${named || known(r) ? avatar({ ...makeFamily({ girl, mom: 1 }, 7), turn: 24 }, 'child', 'cheer', 52) : icon('album', 40)}<span><b>${title}</b><small>${line}</small>${more ? `<small>${more}</small>` : ''}</span>`,
      () => resume(r),
      'st-go st-resume rl-card',
    )
  }
  const deed = (r) =>
    heir.kindOf(r)
      ? btn(known(r) ? say(r, heir.kindOf(r) === 'second' ? '{아이} 동생 키우기' : '{아이}이/가 부모가 된 집') : '졸업 사진 다시 보기', () => resume(r), 'gold')
      : ''

  // ── 초5 첫날 ── 글 하나하나의 꼴은 start.js 의 tale 과 같다.
  const major = (v) => v + (/(과|학부|전공)$/.test(v) ? '' : '과')
  function tale(z, brief) {
    const e = z.elder,
      young = e.kind === 'second',
      t = (text) => tell(z, text),
      old = e.mom ? '할머니' : '할아버지',
      hope = e.hope || '건강하게만',
      cast = [
        ['years', 'me', 'left'],
        ['family', 'partner', 'right'],
      ],
      tidyKid = z.temper.order
    // 앞 회차 첫날에 신발을 나란히 벗은 아이였는지(e.tidy)까지 맞춘다.
    const same = !!e.tidy === !!tidyKid
    const shoe = young
      ? tidyKid
        ? same
          ? `${e.gap}년 전에 {첫째}도 똑같은 말을 했다. 신발을 나란히 벗어 놓는 것까지 똑같다.`
          : `${e.gap}년 전에 {첫째}은/는 이 말을 하면서 신발 한 짝을 거실까지 날렸다. {아이}은/는 두 짝을 나란히 벗어 놨다.`
        : same
          ? `${e.gap}년 전에 {첫째}도 똑같은 말을 했다. 이번에도 신발 한 짝이 거실까지 날아왔다.`
          : '신발 한 짝이 거실까지 날아왔다. {첫째}은/는 이날 신발을 나란히 벗어 놨었다.'
      : tidyKid
        ? same
          ? `신발 두 짝이 가지런했다. ${old}한테 전화로 말했더니 나도 어릴 때 그랬다고 하신다.`
          : `신발 두 짝이 가지런했다. 나는 5학년 되던 날 신발을 거실까지 날렸다. 누구를 닮았는지 모르겠다.`
        : same
          ? `신발 한 짝이 거실까지 날아왔다. ${old}한테 전화로 말했더니 나도 어릴 때 그랬다고 하신다.`
          : '신발 한 짝이 거실까지 날아왔다. 나는 5학년 때도 신발을 나란히 벗었다. 누구를 닮았는지 모르겠다.'
    const past = !young
      ? `내가 5학년 때 ${old}는 이 칸에 ‘${hope}’${particle(hope, '이라고/라고')} 쓰셨다.`
      : e.hope && (e.major || e.hired)
        ? `{첫째} 때는 ‘${e.hope}’${particle(e.hope, '이라고/라고')} 썼는데 {첫째}은/는 ${e.hired ? '회사에 취직했다' : major(e.major) + '에 갔다'}.`
        : '{첫째} 때도 이 칸에 뭘 쓸지 몰라서 다음 날 아침에야 냈다.'
    const rows = [
      {
        art: ['town', 0],
        cast: [['cheer', 'kid', 'mid']],
        shoe: +!tidyKid,
        noise: 'bell',
        turns: ['mid'],
        text: `“{나}, 나 이제 5학년이야!”\n${shoe}`,
      },
      {
        art: ['after', 1],
        form: 1,
        noise: 'page',
        text: `가정통신문에 장래 희망 칸이 ${young ? '또 ' : ''}있다.\n${past} 뭐라고 쓸까?`,
        peek: 'kids',
        picks: [
          [
            '본인한테 물어본다',
            '“내가 정해? 그럼 고양이 카페 사장.”\n“너 고양이 알레르기 있잖아.” “약 먹고 하면 돼.”',
            '너 고양이 알레르기 있잖아.',
            '{아이}한테 물어보고 ‘고양이 카페 사장’이라고 적었다. 알레르기가 있는데 약 먹고 하면 된다고 한다.',
            '고양이 카페 사장',
          ],
          [
            young ? t('{첫째} 때랑 똑같이') : `${old}가 쓰신 대로`,
            young ? `“{형} 거 베낀 거지?”\n“…선생님은 모르실 거야.”` : `“${old}가 쓴 거랑 똑같네.”\n“…쓰다 보니까 그렇게 됐어.”`,
            young ? '선생님은 모르실 거야.' : '쓰다 보니까 그렇게 됐어.',
            young ? '{첫째} 때 쓴 말을 그대로 썼다가 {아이}한테 들켰다.' : `${old}가 쓰셨던 말을 나도 그대로 써서 냈다.`,
            hope,
          ],
          [
            '밥 잘 먹는 어른',
            '“그건 벌써 됐는데?”\n“시금치 먹으면 인정.”',
            '시금치 먹으면 인정.',
            '‘밥 잘 먹는 어른’이라고 썼더니 {아이}은/는 벌써 됐다고 한다. 시금치는 아직 안 먹는다.',
          ],
        ],
      },
      {
        art: ['daily', 1],
        cast,
        turns: ['left', 'right', 'left'],
        text: young
          ? '“여보, {첫째} 풀던 문제집 {아이} 줄까?”\n“어디까지 풀었는데?” “…세 장.”'
          : `“여보, 이제 우리가 학부모야.”\n“${e.mom ? '어머니' : '아버지'}한테 좀 물어볼까?” “벌써 세 번 전화했어.”`,
      },
    ]
    if (brief) return rows
    return [
      ...rows,
      {
        art: ['daily', 1],
        cast,
        years: 1,
        both: young ? { left: '또 8년이네.', right: '이번에는 금방 갈걸.' } : { left: '8년 뒤면 우리 몇 살이지?', right: '세지 마.' },
        text: '고3까지 몇 년인지 손가락으로 세어 봤다.\n둘 다 한마디씩 했다.',
      },
      {
        art: ['rooms', 0, 3],
        night: 1,
        cast: [['uneasy', 'kid', 'mid']],
        noise: 'knock',
        turns: ['mid'],
        text:
          '밤 열 시에 방문이 열렸다. “{나}, 나 내일 리코더 가져가야 돼.”\n' +
          (young ? '{첫째} 때 산 리코더가 서랍에 있어서 꺼내 줬다. 불어 보니 아직 소리가 난다.' : `나도 5학년 때 이 시간에 똑같은 말을 해서 ${old}가 이웃집 벨을 누르셨다.`),
      },
    ]
  }
  // 두 번째 집부터 첫 주에 나오는 한 줄. 넘기는 법 대신 이번 집이 지난 집과 무엇이 다른지 적는다.
  function opening(z) {
    const e = z.elder
    if (e?.kind === 'second')
      return tell(z, '아침 식탁에 수저를 넷 놓았다가 한 벌을 도로 넣었다. 방을 얻어 나간 {첫째} 자리에 {아이}이/가 옮겨 앉았다.')
    if (e) return tell(z, e.mom ? '5학년 첫 주부터 {내부모}한테서 전화가 왔다. 아침은 먹여 보냈냐고 물으신다. {나}이/가 되고 나니 그 말이 무슨 뜻인지 알겠다.' : '5학년 첫 주부터 {내부모}한테서 전화가 왔다. 학교까지 몇 분 걸리냐고 물으신다. 벌써 세 번째다.')
    return tell(z, '{아이}은/는 이번 주부터 5학년이다. 냉장고에 새 시간표를 붙였다.')
  }
  return { open, card, deed, label, tale, opening }
})()
