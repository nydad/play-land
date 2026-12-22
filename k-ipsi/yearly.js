'use strict'
// 해마다 한 번씩 오는 일. 여름방학, 남들 앞에 서는 날, 이사, 그리고 무대 위에 잠깐 떴다 사라지는 종이.
const { holidayView, stageDayView, moveView, yearCard, monthSlip, examSlip, noteSlip, heightSlip } = (() => {
  // ── 함께 쓰는 도우미 ──────────────────────────────────
  // 다른 담당의 함수가 아직 없어도 화면은 열린다.
  const sound = (name) => typeof sfx === 'function' && sfx(name)
  const music = (name) => typeof tune === 'function' && tune(name)
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const narrow = () => innerWidth <= 810
  const face = (who, mood, size, z = s) =>
    `<span class="yr-face">${typeof avatar === 'function' ? avatar(z, who, mood, size) : ''}</span>`
  const sign = (name, size = 18) => (typeof icon === 'function' ? icon(name, size) : '')
  const pic = (place, look = '') =>
    `<span class="yr-pic" style="${look}">${typeof photo === 'function' ? photo(place, s) : ''}</span>`
  // 새로 그린 그림이 들어왔는지. 들어오면 대신 쓰던 장소를 저절로 물린다.
  const arrived = (sheet) =>
    typeof packedArt !== 'undefined'
      ? !!packedArt[sheet]
      : typeof extraArt !== 'undefined' && extraArt.includes(sheet)
  const chips = (list) => (list?.length && typeof chipRow === 'function' ? chipRow(list) : '')
  const movedRow = (list) => (typeof movedChips === 'function' ? chips(movedChips(s, list || [])) : '')
  const comma = (n) => Math.abs(Math.round(n)).toLocaleString('ko-KR')
  const man = (n) => (n < 0 ? '−' : '') + comma(n) + '만 원'
  const signed = (n) => (n < 0 ? '−' : n > 0 ? '+' : '') + comma(n) + '만'
  const quote = (text) => String(text).replace(/“[^”]*”/g, (q) => `<q>${q}</q>`)
  const say = (who, mood, size, text, cls = '') =>
    `<div class="yr-ask ${cls}">${face(who, mood, size)}<p><q>“${text}”</q></p></div>`
  // 초등 0, 중학교 1, 고등학교 2. 재수도 고등학교 말투를 쓴다.
  const level = () => Math.min(2, stage(s))
  // 판을 줄여야 할 만큼 낮은 화면인지. 큰 모니터에서는 game.js 가 키운 만큼을 빼고 잰다.
  function measure() {
    const root = document.documentElement,
      tall = innerHeight / (parseFloat(getComputedStyle(root).getPropertyValue('--zoom')) || 1)
    root.classList.toggle('yr-low', !narrow() && tall <= 860)
    root.classList.toggle('yr-lower', !narrow() && tall <= 790)
  }
  addEventListener('resize', () => requestAnimationFrame(measure))
  let visit = 0
  // 화면을 통째로 쓴다. 모양은 data-view 를 보고 yearly.css 가 바꾼다.
  function enter(name, scene, date) {
    visit++
    measure()
    show(scene, '', '', '', { view: 'yr-' + name, date })
    $('caption').innerHTML = ''
    write('')
  }
  // 화면을 떠나면 그 화면이 걸어 둔 예약은 버린다.
  function later(ms, fn) {
    const mine = visit,
      at = $('book').dataset.view
    setTimeout(() => mine === visit && $('book').dataset.view === at && fn(), ms)
  }
  // 숫자를 누르면 그 카드를, 엔터를 누르면 하나뿐인 단추를 누른 것으로 친다.
  document.addEventListener('keydown', (e) => {
    const at = $('book').dataset.view || ''
    if (!at.startsWith('yr-') || e.ctrlKey || e.metaKey || e.altKey || $('pop').open) return
    if (/^[1-9]$/.test(e.key)) document.querySelectorAll('.yr-flyer, .yr-act')[e.key - 1]?.click()
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON')
      document.querySelector('#shell .yr-go')?.click()
  })

  // ── 여름방학 ──────────────────────────────────────────
  // 번호는 calendar.js 의 vacationTypes 와 같다. ad 는 전단지의 허풍, yes 는 부모의 대답.
  // 캠프는 마지막 날 연극을 하는 강당 사진을 쓴다. 교실 사진은 창밖에 벚꽃이 피어 있어 7월과 안 맞는다.
  const summers = [
    { ad: '입장료 0원, 준비물 없음', yes: '“그래, 쉬자.”', face: 'cheer' },
    { ad: '선착순 30명, 9시 1분 마감', yes: '“알람 맞췄어.”', place: 'hall', who: 'friend', face: 'cheer' },
    { ad: '3주째 마감 임박!', yes: '“등록할게요.”', face: 'sleepy' },
    { ad: '2주면 귀가 뚫려요 (개인차)', yes: '“여권부터 찾자.”', face: 'cheer' },
    { ad: '오션뷰 (화장실 창문 기준)', yes: '“짐 싸자.”', who: 'family', face: 'cheer' },
    {
      ad: '하루 네 끼, 간식 별도',
      yes: '“할머니, 저희 가요.”',
      who: 'grandma',
      face: 'cheer',
      // 지금 있는 할머니 댁 그림은 창밖에 눈이 온다. 명절 그림이 새로 오기 전에는 밥상을 보여 준다.
      until: 'outing',
      spare: 'dinner',
      look: '--yr-zoom:1.36;--yr-at:62% 100%',
    },
    { ad: '에어컨 공짜, 만화책 무제한', yes: '“회원증 챙겨.”', face: 'giggle' },
  ]
  // 사진 밑에 붙는 뒷이야기. 초·중·고 순서이고, 두 개뿐이면 돌려 쓴다.
  const aftermath = [
    [
      '냉장고의 하드 열두 개가 사흘 만에 없어졌다.',
      '오후 세 시에 “잘 잤어?” 하고 물었다. 그게 아침 인사였다.',
      '하루는 나도 옆에 누웠다가 박 부장 전화를 두 통 못 받았다.',
    ],
    [
      '집에 와서도 사흘은 ‘제이’라고 불러야 대답했다.',
      '마지막 날 영어 연극을 했다. 대사는 “예스” 하나였는데 제일 컸다.',
    ],
    [
      '{약한과목} 공책이 세 권 늘었고, 아침 알람도 세 개 늘었다.',
      '{친구}이/가 방학 때 어디 갔다 왔냐고 물었다. “학원.” 둘이 같은 대답을 했다.',
      '마지막 날 최 실장이 말했다. “이제 2학기 진도 시작하셔야죠.”',
    ],
    [
      '공항에서 나를 보고 “하이”라고 했다. 640만 원짜리 하이였다.',
      '제일 많이 쓴 영어는 “디스 원 플리즈”였다고 한다. 햄버거는 늘 맞게 나왔다.',
    ],
    [
      '사진 214장 가운데 셋 다 눈을 뜬 건 이 한 장이다.',
      '{짝}이/가 찾은 맛집에 40분을 줄 섰는데, 알고 보니 옆 가게 줄이었다.',
      '고속도로에서 {아이}은/는 네 시간을 잤다. 호두과자 냄새에 딱 한 번 깼다.',
    ],
    [
      '올라오는 차에는 김치 세 통과 참기름 두 병이 같이 탔다.',
      '할머니가 용돈 봉투에 ‘{나} 주지 마라’라고 써 놓으셨다.',
    ],
    [
      '대출증에 만화책만 서른한 권이 찍혔다.',
      '수영 모자 자국이 개학 날까지 이마에 남았다.',
      '자리는 열람실에 맡아 놓고 매점에 있었다. 거기서 {친구}도 만났다.',
    ],
  ]
  const summerAsk = [
    '방학 때 뭐 해? 하나만 골라 줘!',
    '또 학원이야? 하나만 해.',
    '방학 3주래. 하나밖에 못 해.',
  ]
  function holidayView(item = {}) {
    if (item.taken) return holidayPhoto(item)
    enter('fridge', { place: 'fridge', who: 'child', face: 'cheer' })
    write(
      `<div class="yr-top">${say('child', 'giggle', narrow() ? 52 : 72, summerAsk[level()])}` +
        `<span class="yr-memo">통장에<b>${man(s.현금)}</b></span></div>` +
        `<div class="yr-flyers">${holidayChoices(s)
          .map((h, n) => flyer(h, () => pickHoliday(item, h.i, n)))
          .join('')}</div>`,
    )
  }
  const stoodIn = (look) => look.spare && !arrived(look.until)
  const summerPlace = (look, place) => (stoodIn(look) ? look.spare : look.place || place)
  function flyer(h, fn) {
    const look = summers[h.i] || {}
    return btn(
      `<i class="yr-magnet"></i>${pic(summerPlace(look, h.place), stoodIn(look) ? look.look : '')}` +
        `<span class="yr-cost">${h.cost ? `<b>${comma(h.cost)}</b>만 원` : '<b>공짜</b>'}</span>` +
        `<span class="yr-body"><span class="yr-ad">${look.ad || ''}</span><b>${h.title}</b><small>${h.hint}</small>` +
        chips(h.chips.filter((c) => c.key !== '현금')) +
        `</span><span class="yr-yes">${h.why || look.yes || '“이걸로 하자.”'}</span>`,
      fn,
      'yr-flyer',
      !!h.why,
    )
  }
  function pickHoliday(item, i, n) {
    const door = $('paper').querySelector('.yr-flyers')
    if (door.dataset.gone) return
    const r = takeHoliday(s, i)
    if (!r) return
    // 돈과 수치는 이미 움직였다. 창을 닫았다 열어도 두 번 고르지 않게 결과를 일에 적어 둔다.
    item.taken = { i, ...r }
    save()
    door.dataset.gone = '1'
    door.querySelectorAll('.yr-flyer').forEach((c, k) => c.classList.add(k === n ? 'yr-took' : 'yr-fell'))
    sound('pick')
    later(still() ? 0 : 620, () => holidayPhoto(item))
  }
  function holidayPhoto(item) {
    const r = item.taken,
      look = summers[r.i] || {},
      lines = aftermath[r.i] || ['']
    enter('photo', {
      place: summerPlace(look, r.place),
      who: look.who || 'child',
      face: look.face || 'cheer',
      tone: 'smile',
    })
    $('time').textContent = grades[year(s)] + ' 여름, ' + r.title
    $('caption').innerHTML =
      `<div class="yr-said">${face('child', look.face || 'cheer', narrow() ? 52 : 64)}<q>${r.text}</q></div>` +
      `<p>${quote(tell(s, lines[level() % lines.length]))}</p>`
    $('under').innerHTML = movedRow(r.moved) + btn(sign('album', 22) + '앨범에 끼우기', () => done(), 'yr-go')
    later(180, () => sound('tick'))
  }

  // ── 남들 앞에 서는 날 ─────────────────────────────────
  const outdoor = ['field', 'playground', 'river', 'riverBike', 'gate', 'hallway']
  const skinOf = (place) =>
    outdoor.includes(place) ? 'field' : ['hall', 'gym'].includes(place) ? 'curtain' : 'door'
  const stageAsk = [
    '나 뭐 나갈까? 하나만 골라 줘!',
    '뭐가 제일 덜 창피해?',
    '빨리 끝나는 걸로 골라 줘. 농담이고.',
  ]
  // stageHint 는 말로만 알려 주므로 그 말에서 얼굴과 자신감 칸을 고른다.
  const nerves = {
    '자신 있어 보여요': [3, 'cheer', ['이건 눈 감고도 해.', '나 이거 잘하는 거 알지?', '연습 안 해도 될걸?']],
    '해 볼 만해요': [2, 'school', ['연습하면 될 것 같은데.', '틀려도 티 안 나겠지?', '이거면 뭐, 해 볼게.']],
    '많이 떨려 해요': [1, 'uneasy', ['벌써 배 아파.', '이거 하면 {나}은/는 오지 마.', '…나 진짜 이거 해?']],
  }
  function lastStage() {
    const old = (s.flags.stages || []).filter((r) => r.turn < s.turn).at(-1)
    const line = {
      win: '지난번 {무대}에서는 {한일}으로/로 박수를 제일 많이 받았다. 그 얘기를 아직도 한다.',
      ok: '지난번 {무대}의 {한일} 얘기가 나오면 본인은 완벽했다고 한다. 내 기억은 좀 다르다.',
      fail: '지난번 {무대}의 {한일} 얘기는 아직 식탁에서 금지다.',
    }[old?.grade]
    return line ? tell(s, line, { 무대: tell(s, old.name), 한일: tell(s, old.act) }) : ''
  }
  function stageDayView(item = {}) {
    const day = stageDayOf(s)
    if (!day) return done()
    if (item.show) return bowView(item, day)
    // 왼쪽 무대 칸이 그대로 벽보가 된다. 그래야 창밖의 단풍까지 그 달과 맞는다.
    enter('poster', { place: day.place, who: 'none' })
    const old = lastStage()
    $('caption').innerHTML =
      `<h1>${tell(s, day.name)}</h1><p>${quote(tell(s, day.text))}</p>` +
      (old ? `<p class="yr-old">${sign('album', 18)}<span>${old}</span></p>` : '')
    write(
      `<div class="yr-acts">${say('child', 'uneasy', narrow() ? 52 : 64, stageAsk[level()])}` +
        day.acts.map((act, n) => actCard(act, n, () => startShow(item, day, act))).join('') +
        '</div>',
    )
  }
  function actCard(act, k, fn) {
    const hint = stageHint(s, act),
      [n, mood, lines] = nerves[hint] || nerves['해 볼 만해요'],
      // 셋이 같은 표정이어도 같은 말을 두 번 하지는 않는다.
      said = lines[(Math.floor(roll(s, 'yr/act') * lines.length) + k) % lines.length]
    return btn(
      face('child', mood, narrow() ? 48 : 60) +
        `<span class="yr-body"><b>${tell(s, act.name)}</b>` +
        `<q>“${tell(s, said)}”</q></span>` +
        `<span class="yr-nerve" data-n="${n}"><i></i><i></i><i></i><small>${hint}</small></span>`,
      fn,
      'yr-act',
    )
  }
  function startShow(item, day, act) {
    if (item.show) return
    const r = playStage(s, act.key)
    if (!r) return done()
    // 결과는 여기서 정해진다. 사진 찍기는 부모의 몫이고, 도중에 창을 닫아도 무대에 두 번 서지 않는다.
    item.show = { ...r, act: tell(s, act.name), flair: flairOf(act) }
    save()
    sound('schoolbell')
    cameraView(item, day)
  }
  // 아이 둘레에 떠다닐 것. 이름이 없는 순서는 과목을 보고 고른다.
  const flairs = {
    song: 'note',
    drum: 'note',
    baton: 'note',
    piano: 'note',
    lyrics: 'note',
    relay: 'run',
    magic: 'card',
    foam: 'bubble',
    bake: 'bread',
    ghost: 'ghost',
    food: 'cup',
    cafe: 'coffee',
  }
  const flairOf = (act) =>
    flairs[act.key] ||
    (act.hob === 3 || ['체력', '성실'].includes(act.stat)
      ? 'run'
      : act.stat === '과학'
        ? 'bubble'
        : act.stat === '표현'
          ? 'note'
          : 'talk')

  // 부모석. 앞사람이 비킬 때 셔터를 누른다. 석 장뿐이다.
  const SHOW = 6.6,
    CRISIS = [3.9, 4.7],
    POSE = [4.7, 5.9]
  const crowdLines = {
    open: [
      '“거기 태블릿 좀 내려 주세요.”',
      '“안 보여요, 앞에!”',
      '“우리 애 어디 있어?”',
      '“배터리 3퍼센트야, 어떡해.”',
    ],
    mid: ['“쟤가 누구 집 애야?”', '“어머, 많이 컸다.”', '“쉿, 시작했어.”', '“{이웃}은/는 언제 나와요?”'],
    win: ['“와아아아!”', '“쟤 누구야? 너무 잘한다.”'],
    ok: ['“잘한다!”', '“아이고, 예뻐라.”'],
    fail: ['“괜찮아! 괜찮아!”', '“괜찮아, 다시 해!”'],
  }
  const shotNames = { best: '인생 사진', clear: '건졌다', half: '반쪽', head: '태블릿' }
  const shotSound = { best: 'success', clear: 'good', half: 'pop', head: 'bad' }
  // 앞사람이 움직이는 길. [초, 비켜난 만큼]. 0 이면 아이를 다 가린다. 거리는 아이 그림 크기를 1로 센다.
  function blockerPath() {
    const side = roll(s, 'yr/side') < 0.5 ? 1 : -1,
      wait = roll(s, 'yr/wait') * 0.25,
      gap = 0.72 - level() * 0.06
    const keys = [[0, 0]]
    for (const [at, way] of [
      [1 + wait, side],
      [2.8 + wait, -side],
      [POSE[0] + 0.1, side],
    ])
      keys.push([at, way * 0.04], [at + 0.24, way * 0.92], [at + 0.24 + gap, way * 0.92], [at + 0.5 + gap, 0])
    keys.push([SHOW + 1, 0])
    const jump = still()
    return (t) => {
      const i = Math.max(
          1,
          keys.findIndex(([at]) => at >= t),
        ),
        [a, x] = keys[i - 1],
        [b, y] = keys[i],
        k = Math.max(0, Math.min(1, (t - a) / (b - a)))
      if (jump) return k < 0.5 ? x : y
      return x + (y - x) * (k * k * (3 - 2 * k)) + Math.sin(t * 3.1) * 0.02
    }
  }
  // 위기에서 멈칫하고, 그다음에 결과가 얼굴로 먼저 드러난다.
  function moodAt(t, grade) {
    if (t < CRISIS[0]) return 'kids'
    if (t < CRISIS[1]) return grade === 'win' ? 'kids' : 'quiet'
    return grade === 'fail' && t < POSE[1] ? 'kids' : 'cheer'
  }
  function cameraView(item, day) {
    const { grade, act, flair } = item.show,
      tall = narrow()
    enter('show', { place: day.place, who: 'none' })
    write(
      `<div class="yr-cam" data-skin="${skinOf(day.place)}" data-phase="wait" aria-live="off"><div class="yr-view">` +
        `<canvas class="yr-lens" width="${tall ? 720 : 960}" height="${tall ? 1008 : 540}" role="img" ` +
        `aria-label="${tell(s, '무대에 선 {아이}')}"></canvas>` +
        '<i class="yr-wing"></i><i class="yr-wing"></i><i class="yr-flash"></i>' +
        '<div class="yr-hud"><span class="yr-beat"><i></i><b>86</b><small>내 심장</small></span>' +
        '<span class="yr-clock"><i></i></span></div><p class="yr-say"></p>' +
        `<p class="yr-tip"><small>곧 시작해요, ${act}</small><b>앞사람이 비킬 때 찰칵!</b></p></div>` +
        `<div class="yr-keys"><div class="yr-shots">${'<span><canvas width="132" height="132"></canvas><b></b></span>'.repeat(3)}` +
        `</div>${btn('찰칵', () => {}, 'yr-shutter')}` +
        `${btn('폰 내리고<br>그냥 보기', () => finish(true), 'yr-skip')}</div></div>`,
    )
    music('wait')
    const root = $('paper').firstElementChild,
      find = (q) => root.querySelector(q),
      lens = find('.yr-lens'),
      g = lens.getContext('2d'),
      path = blockerPath(),
      shots = [],
      mine = visit
    let t = still() ? -0.6 : -1.4,
      last = 0,
      beatAt = -1,
      said = 0,
      over = false
    const again = (node, name) => {
      node.classList.remove(name)
      void node.offsetWidth
      node.classList.add(name)
    }
    const lines = [
      [0.4, 'open'],
      [2.6, 'mid'],
      [5, grade],
    ]
    function snap() {
      if (over || t < 0 || shots.length > 2) return
      const x = path(t),
        kind = shotKind(lens, x, t)
      shots.push({ t, x, kind })
      const slot = find('.yr-shots').children[shots.length - 1]
      slot.firstChild.getContext('2d').drawImage(lens, ...square(lens), 0, 0, 132, 132)
      slot.dataset.kind = kind
      slot.lastChild.textContent = shotNames[kind]
      again(root, 'yr-snapped')
      sound('tick')
      setTimeout(() => sound(shotSound[kind]), 110)
    }
    function finish(watched = false) {
      if (over) return
      over = true
      const order = ['best', 'clear', 'half', 'head'],
        best = watched ? null : [...shots].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0],
        kind = watched ? 'eyes' : best ? best.kind : 'late'
      // 사진은 덤이다. 무대의 결과에 견주면 아주 작게만 움직인다.
      const extra = { best: '부부+2', clear: '부부+1', eyes: '신뢰+2' }[kind]
      item.show.shot = best || { t: (POSE[0] + POSE[1]) / 2, x: 9, kind }
      if (extra) item.show.moved = joined(item.show.moved, applyEffects(s, extra))
      save()
      root.dataset.phase = 'shut'
      sound('whoosh')
      later(still() ? 0 : 520, () => bowView(item, day))
    }
    function frame(now) {
      if (mine !== visit || $('book').dataset.view !== 'yr-show') return
      // 느린 기계에서도 무대는 제시간에 끝난다. 다른 창에 갔다 온 시간만 잘라 낸다.
      const dt = last ? Math.min(0.2, (now - last) / 1000) : 0
      last = now
      // 석 장을 다 쓰면 나머지는 빨리 지나간다.
      if (!$('pop').open && !document.hidden && !over) t += dt * (shots.length > 2 ? 1.8 : 1)
      if (t >= 0 && root.dataset.phase === 'wait') {
        root.dataset.phase = 'open'
        sound('whoosh')
      }
      const at = Math.max(0, t),
        tense = at > CRISIS[0] && at < CRISIS[1]
      drawStage(g, { t: at, x: path(at), mood: moodAt(at, grade), grade, flair })
      // 심장은 위기까지 빨라졌다가 풀린다.
      const bpm = Math.round(84 + at * 3 + Math.max(0, 1 - Math.abs(at - 4.4) / 2.4) * 34)
      if (Math.floor(now / 250) !== beatAt) {
        beatAt = Math.floor(now / 250)
        find('.yr-beat b').textContent = bpm
        root.style.setProperty('--beat', (60 / bpm).toFixed(2) + 's')
        if (tense && !root.dataset.tense) sound('heart')
        root.dataset.tense = tense ? '1' : ''
      }
      find('.yr-clock i').style.transform = `scaleX(${Math.max(0, 1 - at / SHOW)})`
      if (said < lines.length && t > lines[said][0]) {
        const bubble = find('.yr-say')
        bubble.textContent = tell(s, pickOne(s, 'yr/say/' + said, crowdLines[lines[said][1]]))
        again(bubble, 'yr-now')
        said++
      }
      if (t >= SHOW) finish()
      if (!over) requestAnimationFrame(frame)
    }
    // 눌리는 순간에 찍혀야 억울하지 않다. 손가락은 pointerdown, 자판은 click 으로 받는다.
    const shutter = find('.yr-shutter')
    let touched = -9999
    shutter.addEventListener('pointerdown', () => {
      touched = performance.now()
      snap()
    })
    shutter.addEventListener('click', () => performance.now() - touched > 900 && snap())
    shutter.focus({ preventScroll: true })
    requestAnimationFrame(frame)
  }
  // 같은 수치가 두 번 움직였으면 한 칩으로 합친다.
  function joined(a, b) {
    const all = new Map(a)
    for (const [k, d] of b || []) all.set(k, round((all.get(k) || 0) + d))
    return [...all]
  }

  // 무대 그림. 찍은 사진도 이 함수로 다시 그리므로 저장에는 숫자 몇 개만 남는다.
  const DOT = 3
  const kidBox = (w, h) => ({ size: Math.min(w * 0.86, h * 0.7), bottom: h * 0.9 })
  const square = ({ width: w, height: h }) => {
    const k = kidBox(w, h),
      size = Math.min(w, h, k.size * 1.16)
    return [(w - size) / 2, Math.max(0, k.bottom - k.size * 1.05), size, size]
  }
  function shotKind({ width: w, height: h }, x, t) {
    const cover = Math.max(0, Math.min(1, (0.57 - Math.abs(x)) / 0.42))
    if (cover > 0.6) return 'head'
    if (cover > 0.12) return 'half'
    return t > POSE[0] && t < POSE[1] + 0.2 ? 'best' : 'clear'
  }
  let board = null
  function dots(w, h) {
    board ??= document.createElement('canvas')
    if (board.width !== w || board.height !== h) [board.width, board.height] = [w, h]
    const p = board.getContext('2d')
    p.clearRect(0, 0, w, h)
    return p
  }
  function drawStage(g, { t, x, mood, grade, flair, clean }) {
    const { width: w, height: h } = g.canvas,
      place = $('stage'),
      calmly = still(),
      zoom = 1.16 + (calmly ? 0 : Math.min(1, t / SHOW) * 0.06),
      tense = t > CRISIS[0] && t < CRISIS[1]
    let sw = place.width / zoom,
      sh = (sw * h) / w
    if (sh > place.height / zoom) {
      sh = place.height / zoom
      sw = (sh * w) / h
    }
    g.imageSmoothingEnabled = false
    g.drawImage(place, (place.width - sw) / 2, (place.height - sh) * 0.4, sw, sh, 0, 0, w, h)
    const { size, bottom } = kidBox(w, h),
      bob = calmly || tense ? 0 : Math.abs(Math.sin(t * 5)) * (flair === 'run' ? 18 : 7),
      sway = calmly ? 0 : Math.sin(t * 1.7) * w * 0.012
    // 아이만 환하게 두고 둘레를 한 겹 어둡게 덮는다. 위기에는 빛이 더 좁아진다.
    const light = g.createRadialGradient(w / 2, h * 0.5, size * 0.3, w / 2, h * 0.5, w * 0.72)
    light.addColorStop(0, 'rgba(255,226,160,.26)')
    light.addColorStop(0.42, 'rgba(60,34,80,.12)')
    light.addColorStop(1, `rgba(20,14,40,${tense ? 0.9 : 0.6})`)
    g.fillStyle = light
    g.fillRect(0, 0, w, h)
    if (!tense) drawFlair(g, w, h, t, flair, size, bottom)
    drawKid(g, mood, w / 2 + sway - size / 2, bottom - size - bob, size)
    // 실수한 뒤의 얼굴 그림은 따로 없다. 땀방울 두 개로 머쓱해진다.
    if (grade === 'fail' && t > CRISIS[0])
      for (const [side, k, up] of [
        [0.27, 6, 0.82],
        [-0.33, 4, 0.7],
      ]) {
        const slide = calmly ? 0.4 : (t * 0.8 + up) % 1
        g.globalAlpha = Math.min(1, (1 - slide) * 3)
        stampDots(g, floats.sweat, w / 2 + sway + side * size, bottom - size * (up - slide * 0.12) - bob, k)
        g.globalAlpha = 1
      }
    const shade = g.createLinearGradient(0, h * 0.62, 0, h * 0.93)
    shade.addColorStop(0, 'rgba(18,12,36,0)')
    shade.addColorStop(1, 'rgba(18,12,36,.95)')
    g.fillStyle = shade
    g.fillRect(0, h * 0.6, w, h * 0.4)
    if (t > POSE[0] && grade !== 'fail') sparkle(g, w, h, t, grade === 'win' ? 18 : 7)
    if (!clean) crowd(g, w, h, t, x, grade)
  }
  function drawKid(g, mood, x, y, size) {
    // 그 표정 그림이 아직 안 왔으면 먼저 온 얼굴로 그린다. 무대에 아무도 없는 것보다 낫다.
    const sheet =
      typeof gallery !== 'undefined' &&
      [mood, 'kids', 'cheer'].map((n) => gallery[n]).find((p) => p?.naturalWidth)
    if (!sheet) return
    const cw = sheet.naturalWidth / 4,
      ch = sheet.naturalHeight / 2,
      col = year(s) < 4 ? 1 : year(s) < 7 ? 2 : 3
    g.drawImage(sheet, col * cw + 4, (s.family.girl ? 0 : ch) + 6, cw - 8, ch - 10, x, y, size, size)
  }
  // 아이 둘레에 띄우는 작은 도트. 글자 하나가 도트 하나다.
  const ink = {
    k: '#2a1b33',
    w: '#fffdf3',
    r: '#e4543f',
    o: '#f2a03d',
    t: '#c98a4e',
    T: '#7a4a2b',
    y: '#ffe08a',
    b: '#5b9bea',
    c: '#a5dcff',
  }
  const floats = {
    ghost: [
      '..kkkk..',
      '.kwwwwk.',
      'kwwwwwwk',
      'kwkwwkwk',
      'kwkwwkwk',
      'kwwwwwwk',
      'kwwwwwwk',
      'kwkwwkwk',
      '.k.kk.k.',
    ],
    sweat: [
      '....kk..',
      '...kck..',
      '..kcck..',
      '.kcccck.',
      'kcwccck.',
      'kwccccck',
      'kwccccck',
      'kccccbck',
      '.kcbbck.',
      '..kkkk..',
    ],
    card: ['.kkkkkk.', 'kwwwwwwk', 'kwrwwrwk', 'kwrrrrwk', 'kwrrrrwk', 'kwwrrwwk', 'kwwwwwwk', '.kkkkkk.'],
    bread: ['...kkkk...', '.kkttttkk.', 'kttTttTttk', 'ktTttTtttk', 'kttttttttk', 'kTTTTTTTTk', '.kkkkkkkk.'],
    cup: [
      '......TT..',
      '..kk.TTk..',
      '.krrkTorrk',
      'krrorrrork',
      'krorrrorrk',
      'kwwwwwwwwk',
      '.kwrrrrwk.',
      '.kwwwwwwk.',
      '..kwwwwk..',
      '..kkkkkk..',
    ],
    coffee: ['....kbk.', '....kbk.', 'kkkkkbkk', 'kwwwwwwk', '.kTTTTk.', '.kTTTTk.', '.kTTTTk.', '..kkkk..'],
  }
  function stampDots(g, rows, x, y, k) {
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (!ink[c]) return
        g.fillStyle = ink[c]
        g.fillRect(Math.round(x + (i - row.length / 2) * k), Math.round(y + (j - rows.length / 2) * k), k, k)
      }),
    )
  }
  // 무엇을 하는 중인지 아이 둘레에 띄운다. 노래는 음표, 말은 말풍선, 달리기는 바람.
  function drawFlair(g, w, h, t, kind, size, bottom) {
    const cx = w / 2,
      top = bottom - size * 0.72,
      // 세워 든 휴대폰은 옆이 좁다. 화면 밖으로 나가지 않을 만큼만 퍼진다.
      reach = Math.min(size * 0.26, cx - size * 0.42 - 34)
    g.lineWidth = 8
    g.strokeStyle = ink.k
    g.textAlign = 'center'
    if (kind === 'talk') {
      const turn = Math.floor(t * 4) % 5
      for (const [side, k] of [
        [1, 0],
        [-1, 2],
      ]) {
        if ((turn + k) % 5 < 2) continue
        const x = Math.max(12, Math.min(w - 136, cx + side * size * 0.62 - 62)),
          y = top - 30 + k * 12
        g.fillStyle = ink.k
        g.fillRect(x - 5, y - 5, 134, 74)
        g.fillStyle = ink.w
        g.fillRect(x, y, 124, 64)
        g.fillStyle = '#8a6a78'
        for (let i = 0; i < 3; i++) g.fillRect(x + 14, y + 14 + i * 15, [94, 70, 46][(i + turn) % 3], 6)
      }
      return
    }
    for (let i = 0; i < 6; i++) {
      const life = (t * (kind === 'ghost' ? 0.28 : 0.5) + i / 6) % 1,
        side = i % 2 ? 1 : -1,
        x = cx + side * (size * 0.42 + life * reach) + Math.sin(life * 9 + i) * 10,
        y = top + size * 0.3 - life * size * 0.62
      g.globalAlpha = Math.min(1, (1 - life) * 2.4, life * 8)
      if (floats[kind]) stampDots(g, floats[kind], x, y, i % 3 ? 6 : 8)
      else if (kind === 'note') {
        g.font = `700 ${i % 3 ? 44 : 58}px Gal, monospace`
        g.strokeText('♪', x, y)
        g.fillStyle = ['#ffe58a', '#ffb3c4', '#a8e6cf'][i % 3]
        g.fillText('♪', x, y)
      } else if (kind === 'bubble') {
        const r = 8 + (i % 3) * 7 + life * 8
        g.fillStyle = ['#8fe3c0', '#ff9fc6', '#a9d4ff'][i % 3]
        g.beginPath()
        g.arc(x, y, r, 0, 7)
        g.stroke()
        g.fill()
        g.fillStyle = '#ffffffcc'
        g.fillRect(x - r * 0.4, y - r * 0.5, r * 0.4, r * 0.3)
      } else {
        g.fillStyle = '#fff6d8'
        g.fillRect(
          Math.max(-20, cx - size * 0.95) - life * 40,
          bottom - size * (0.2 + i * 0.11),
          90 + i * 14,
          6,
        )
      }
      g.globalAlpha = 1
    }
  }
  function sparkle(g, w, h, t, n) {
    for (let i = 0; i < n; i++) {
      const life = (t * 1.3 + i * 0.37) % 1,
        a = i * 2.4,
        r = (0.18 + life * 0.3) * Math.min(w, h),
        x = w / 2 + Math.cos(a) * r * 1.3,
        y = h * 0.46 + Math.sin(a) * r,
        k = DOT * (life < 0.5 ? 3 : 2)
      g.fillStyle = ['#ffe58a', '#fff6d8', '#ffb3c4'][i % 3]
      g.globalAlpha = 1 - life * 0.8
      g.fillRect(x - k / 2, y - k * 1.5, k, k * 3)
      g.fillRect(x - k * 1.5, y - k / 2, k * 3, k)
      g.globalAlpha = 1
    }
  }
  const palm = [
    ' x x x  ',
    ' x x x x',
    ' x x x x',
    ' xxxxx x',
    ' xxxxxxx',
    ' xxxxxx ',
    '  xxxx  ',
    '  xxxx  ',
    '  xxxx  ',
  ]
  // 앞줄 부모들의 뒤통수. 작은 판에 그려 키워서 그림의 도트와 굵기를 맞춘다.
  function crowd(g, w, h, t, x, grade) {
    const lw = Math.round(w / DOT),
      lh = Math.round(h / DOT),
      p = dots(lw, lh),
      many = w > h * 1.2 ? 7 : 4,
      r = lw / many / 2.7,
      calmly = still(),
      loud = t > POSE[0] && !calmly
    const blob = (cx, cy, a, b) => {
      p.beginPath()
      p.ellipse(cx, cy, a, b, 0, 0, 7)
      p.fill()
    }
    // 무대 빛이 머리 위쪽에만 한 줄 걸린다.
    const person = (cx, top, r, hair, dark, rim) => {
      for (const [col, up] of [
        [rim, -1.5],
        [dark, 0],
      ]) {
        p.fillStyle = col
        if (hair === 'perm')
          for (let i = -2; i < 3; i++)
            blob(cx + i * r * 0.4, top + r * (0.62 + Math.abs(i) * 0.2) + up, r * 0.44, r * 0.46)
        if (hair === 'bun') blob(cx + r * 0.1, top - r * 0.24 + up, r * 0.4, r * 0.38)
        blob(cx, top + r + up, r * 0.9, r * 1.05)
        blob(cx, top + r * 3.5 + up, r * 1.7, r * 1.5)
      }
    }
    for (let i = 0; i < many + 1; i++) {
      const cx = (i + 0.02 + (i % 2) * 0.1) * (lw / many),
        top = lh * 0.83 + ((i * 7) % 5) + (calmly ? 0 : Math.sin(t * 1.4 + i * 1.9) * 1.6),
        dark = i % 2 ? '#1c1433' : '#231a3e'
      // 잘하면 다 같이 손을 들고, 얼어붙으면 한 사람만 먼저 박수를 친다.
      if (loud && (grade === 'win' || (grade === 'ok' ? i % 2 : i === 1))) {
        p.fillStyle = dark
        const wave = Math.round(Math.sin(t * 13 + i * 2) * r * 0.3)
        for (const side of [-1, 1]) {
          const hx = Math.round(cx + side * r * 0.95 + wave),
            hy = Math.round(top - r * 0.95)
          for (const [col, up] of [
            ['#7f6bb0', 1],
            [dark, 0],
          ]) {
            p.fillStyle = col
            p.beginPath()
            p.moveTo(hx - 3 - up, hy + 5)
            p.lineTo(hx + 3 + up, hy + 5)
            p.lineTo(cx + side * r * 1.75 + 5 + up, lh)
            p.lineTo(cx + side * r * 1.75 - 5 - up, lh)
            p.fill()
            palm.forEach((row, y) =>
              [...row].forEach((c, x) => c > ' ' && p.fillRect(hx - 4 + x, hy - 4 + y - up, 1, 1)),
            )
          }
        }
      }
      person(cx, top, r, ['perm', '', 'bun', '', 'perm', 'bun', '', ''][i], dark, '#7f6bb0')
    }
    // 태블릿을 든 앞사람. 그 화면에는 우리 아이가 아주 잘 찍히고 있다.
    const kid = kidBox(w, h).size / DOT,
      cx = lw / 2 + x * kid,
      tw = Math.round(kid * 0.74),
      th = Math.round(tw * 0.66),
      tx = Math.round(cx - tw / 2),
      ty = Math.round(lh * 0.44 - th / 2 + (calmly ? 0 : Math.sin(t * 2.3) * 1.5))
    if (tx > lw + 4 || tx + tw < -4) return void g.drawImage(p.canvas, 0, 0, lw, lh, 0, 0, w, h)
    for (const side of [-1, 1])
      for (const [col, grow] of [
        ['#9a84cf', 1],
        ['#2b1f49', 0],
      ]) {
        p.fillStyle = col
        p.beginPath()
        p.moveTo(cx + side * r * 1.1 - grow, lh)
        p.lineTo(cx + side * (r * 2.1 + grow), lh)
        p.lineTo(cx + side * (tw * 0.5 + grow), ty + th)
        p.lineTo(cx + side * tw * 0.38 - grow, ty + th)
        p.fill()
      }
    person(cx, lh * 0.76, r * 1.2, '', '#140e28', '#9a84cf')
    p.fillStyle = '#9a84cf'
    p.fillRect(tx - 1, ty - 1, tw + 2, 2)
    p.fillStyle = '#0d0a1c'
    p.fillRect(tx, ty, tw, th)
    p.fillStyle = '#d99c80'
    for (const hx of [tx - 2, tx + tw - 5]) p.fillRect(hx, ty + th - 9, 7, 11)
    g.drawImage(p.canvas, 0, 0, lw, lh, 0, 0, w, h)
    const [mx, my, mw, mh] = [tx + 3, ty + 3, tw - 6, th - 6].map((v) => v * DOT)
    g.save()
    g.beginPath()
    g.rect(mx, my, mw, mh)
    g.clip()
    g.drawImage($('stage'), 240, 110, 640, 420, mx, my, mw, mh)
    drawKid(g, moodAt(t, grade), mx + mw * 0.26, my + mh * 0.28, mh * 0.74)
    g.fillStyle = 'rgba(190,220,255,.14)'
    g.fillRect(mx, my, mw, mh)
    g.fillStyle = '#e4543f'
    g.fillRect(mx + 9, my + 9, 12, 12)
    g.restore()
  }

  // 막이 내린 뒤. 제목은 객석에서 들린 소리이고, 단추는 부모가 하는 말이다. 클수록 모르는 척해 줘야 한다.
  const bows = {
    win: {
      seal: '환호',
      title: '“와아아아!”',
      go: ['“우리 {딸}이에요/예요!” 하고 자랑하기', '모르는 척 엄지만 들기', '“고생했어.” 한마디만 하기'],
      noise: 'cheer',
    },
    ok: {
      seal: '박수',
      title: '짝짝짝짝짝!',
      go: ['“잘했어!” 세 번 말하기', '“뭐, 잘하던데?” 하기', '“고생했어.” 한마디만 하기'],
      noise: 'success',
    },
    fail: {
      seal: '토닥',
      title: '“괜찮아! 괜찮아!”',
      go: ['떡볶이 먹고 들어가기', '아무 말 없이 치킨 시키기', '“뭐 먹고 싶어?” 하기'],
      noise: 'heart',
    },
  }
  const shotLines = {
    best: '{짝}이/가 이 사진으로 프로필을 바꿨다. 10분 만이었다.',
    clear: '옆에 있는 {짝}에게 보냈더니 하트가 세 개 왔다. 말로 해도 되는데.',
    half: '반은 {아이}, 반은 앞사람 태블릿이다.',
    head: '앞사람 태블릿이 아주 선명하다. 자세히 보면 그 안에 {아이}이/가 있다.',
    late: '언제 누를지 재다가 끝났다. 그래도 눈으로는 다 봤다.',
    eyes: '사진은 한 장도 없다. “{나}이/가 박수 제일 먼저 치는 거 다 봤어.” {아이}이/가 말했다.',
  }
  function bowView(item, day) {
    const r = item.show,
      shot = r.shot || { t: 5.4, x: 9, kind: 'late' },
      by = bows[r.grade] || bows.ok,
      eyes = ['eyes', 'late'].includes(shot.kind)
    enter('bow', { place: day.place, who: 'none' })
    write(
      `<div class="yr-bow" data-grade="${r.grade}">` +
        (r.grade === 'win' && !still()
          ? `<div class="yr-confetti" aria-hidden="true">${confetti()}</div>`
          : '') +
        `<figure class="yr-shot"${eyes ? ' data-eyes' : ''}><canvas width="640" height="${narrow() ? 400 : 540}" role="img" ` +
        `aria-label="${tell(s, '무대에 선 {아이}')}"></canvas><b class="yr-seal">${by.seal}</b>` +
        `<figcaption>${quote(tell(s, shotLines[shot.kind]))}</figcaption></figure>` +
        `<div class="yr-news"><div class="yr-lead"><div class="tag">${r.name}, ${r.act}</div><h1>${by.title}</h1></div>` +
        `<p>${quote(r.text)}</p>${movedRow(r.moved)}${btn(tell(s, by.go[level()]), () => done(), 'yr-go')}</div></div>`,
    )
    const g = $('paper').querySelector('canvas').getContext('2d')
    // 그림이 늦게 오는 휴대폰을 위해 몇 번 다시 그린다.
    const develop = (left) => {
      drawStage(g, { ...shot, mood: moodAt(shot.t, r.grade), grade: r.grade, flair: r.flair, clean: eyes })
      if (left) later(260, () => develop(left - 1))
    }
    develop(14)
    music('warm')
    sound(by.noise)
  }
  const confetti = () =>
    Array.from({ length: 34 }, (_, i) => {
      // 같은 색이 줄지어 떨어지지 않게 자리와 때를 흩는다.
      const x = Math.round(((i * 0.7549 + 0.1) % 1) * 95),
        wait = ((i * 0.5698) % 1).toFixed(2),
        col = ['#ffce72', '#f0604a', '#90d4b5', '#8fb6ff', '#ffb3c4'][(i * i + (i >> 1)) % 5]
      return `<i style="left:${x}%;background:${col};animation-delay:${wait}s"></i>`
    }).join('')

  // ── 이사 ──────────────────────────────────────────────
  // 서울에서 남쪽으로 내려가는 차례
  const townOrder = [0, 7, 2, 1, 3, 8, 9, 4, 10, 6, 5]
  const townPics =
    'regions:1 regions:2 regions:3 regions:5 regions:7 regions:9 regions:8 regions:4 regions:6 moments3:8 moments3:9'.split(
      ' ',
    )
  // 동네 그림이 오기 전에는 넉 장을 열한 동네가 나눠 쓴다. 저마다 다른 데를 당겨 보여 같은 사진 같지 않게 한다.
  const townCrops = {
    1: [2.1, '20% 34%'],
    2: [2.3, '55% 84%'],
    3: [2.1, '4% 82%'],
    4: [1.8, '6% 30%'],
    5: [2.4, '80% 48%'],
    6: [2, '100% 34%'],
    7: [2.2, '100% 88%'],
    8: [1.7, '74% 30%'],
    9: [2, '0% 0%'],
    10: [2.1, '96% 62%'],
  }
  function townPic(i) {
    const here = arrived(townPics[i].split(':')[0]),
      [near, at] = (!here && townCrops[i]) || [1, '50% 50%']
    return pic(townPics[i], `--yr-zoom:${near};--yr-at:${at}`)
  }
  function moveView() {
    if (year(s) >= 9) return stayPut()
    enter('town', { place: 'living', who: 'none' })
    // 휴대폰에서는 {짝}의 말이 유리창 위로 올라간다. 무엇을 하면 되는지가 맨 먼저 보여야 한다.
    write(
      `<div class="yr-first">${moveAsk(50)}</div>` +
        '<div class="yr-window"><div class="yr-sign"><b>두꺼비 부동산</b>' +
        `<span>지금 우리 집은 ${townShort(s.area)}, 월 ${rent()}만 원, 학원가까지 ${towns[s.area][3]}분</span></div>` +
        `<div class="yr-houses">${townOrder.map(houseCard).join('')}` +
        '<span class="yr-lunch" aria-hidden="true">점심 먹고<br>올게요<small>2시까지</small></span></div></div>' +
        `<div class="yr-deal">${dealIntro()}</div>`,
    )
  }
  // 같은 동네에서 방을 줄여 옮긴 집은 월세가 싸다. 표에 적힌 월세가 아니라 진짜로 내는 돈을 견준다.
  const rent = () => monthMoney(s, true).housing
  const versus = (n) =>
    n ? `<i class="yr-${n > 0 ? 'worse' : 'better'}">${n > 0 ? '▲' : '▼'}${comma(n)}</i>` : ''
  function houseCard(i) {
    const to = towns[i],
      ours = i === s.area
    return btn(
      `${townPic(i)}<b>${townShort(i)}</b>` +
        (ours
          ? '<span class="yr-line">지금 우리 집</span>'
          : `<span class="yr-line">월 ${to[2]}만${versus(to[2] - rent())}</span><span class="yr-line">학원가 ${to[3]}분</span>`),
      () => openTown(i),
      'yr-house' + (ours ? ' yr-ours' : ''),
      ours,
    )
  }
  const moveAsk = (size) => say('partner', 'smile', size, '한 집만 물어보고 가자. 묻는 건 공짜잖아.')
  const moveFear = [
    '이사 가면 {친구}이랑/랑 학교 같이 못 가?',
    '전학은 아니지? {친구}한테 뭐라 그래.',
    '전학은 싫어. 급식 자리 이제 겨우 잡았어.',
  ]
  const dealIntro = () =>
    moveAsk(64) +
    say('child', 'uneasy', 64, tell(s, moveFear[level()]), 'yr-back') +
    '<p class="yr-blank">유리창에서 동네를 하나 눌러 보세요.<br>이사하면 통장에 얼마가 남는지 바로 나와요.</p>' +
    btn('“그냥 여기 살자.”', () => render(), 'pale wide')
  function pressTown(i) {
    $('paper')
      .querySelectorAll('.yr-house')
      .forEach((n, k) => n.setAttribute('aria-pressed', String(townOrder[k] === i)))
    return $('paper').querySelector('.yr-deal')
  }
  function openTown(i) {
    sound('page')
    const deal = pressTown(i)
    deal.innerHTML = dealPaper(i)
    deal.dataset.open = '1'
    deal.scrollTop = 0
  }
  function closeTown() {
    const deal = pressTown(-1)
    deal.innerHTML = dealIntro()
    delete deal.dataset.open
  }
  function dealPaper(i) {
    const cash = relocation(s, i, false),
      loan = relocation(s, i, true),
      plain = cash.after >= 0,
      deal = plain ? cash : loan,
      why = blockedMove(cash, loan),
      later = why ? null : laterMonth(i, deal)
    const line = (name, n, cls = '') => `<p class="${cls}"><span>${name}</span><b>${n}</b></p>`
    return (
      btn('접기', closeTown, 'yr-close') +
      `<div class="yr-spot">${townPic(i)}<h1>${townShort(i)}</h1></div><p class="yr-word">${towns[i][6]}</p>` +
      '<div class="yr-facts">' +
      line('학원가까지', `${towns[s.area][3]}분 → ${towns[i][3]}분`) +
      line('월세와 관리비', `${rent()}만 → ${towns[i][2]}만`) +
      `<p>${tell(s, moveSchool(i))}</p></div>${why ? '' : moveToll(i, !plain)}` +
      '<div class="yr-sum">' +
      line('지금 통장', signed(s.현금).replace('+', '')) +
      line('돌려받는 보증금', signed(s.보증금)) +
      line('새 집 보증금', signed(-towns[i][1])) +
      line('이삿짐과 복비', signed(-cash.cost)) +
      (deal.draw ? line('은행에서 빌리는 돈', signed(deal.draw)) : '') +
      line(
        deal.after < 0 ? '모자라는 돈' : '이사하고 남는 돈',
        comma(deal.after) + '만',
        'yr-total ' + (deal.after < 0 ? 'yr-minus' : 'yr-plus'),
      ) +
      '</div>' +
      (why
        ? `<p class="yr-why">${why}</p>`
        : `<div class="yr-facts yr-later">${laterLines(later, deal, line)}</div>` +
          btn(
            plain ? '이 집으로 계약하기' : comma(loan.draw) + '만 원 빌려서 계약하기',
            () => sealDeal(i, !plain, later.warn),
            'yr-go',
          )) +
      btn('“그냥 여기 살자.”', () => render(), 'text wide')
    )
  }
  // 이사하면 누가 얼마나 힘든지. 복사본을 먼저 이사시켜 보고 달라진 것만 칩으로 보여 준다.
  const moveKeys = ['현금', '친구', '피로', '체력', '배우자']
  const movedFrom = (old, now) => moveKeys.map((k) => [k, round(now[k] - old[k])]).filter(([, d]) => d)
  function moveToll(i, loan) {
    const copy = structuredClone(s)
    if (typeof effectChips !== 'function' || !relocate(copy, i, loan)) return ''
    const toll = movedFrom(s, copy).filter(([k]) => k !== '현금')
    return chips(effectChips(s, toll.map(([k, d]) => k + (d > 0 ? '+' : '') + d).join(' ')))
  }
  // 이사 뒤의 보통 달. 진짜로 옮기지 않고 복사본에서만 셈한다. 몇 달이나 버티는지가 진짜로 궁금한 것이다.
  const months = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
  function laterMonth(i, deal) {
    const after = structuredClone(s)
    Object.assign(after, { area: i, debt: deal.debt, 현금: deal.after })
    delete after.flags.small
    const m = monthMoney(after, true),
      last = m.net < 0 ? Math.floor(deal.after / -m.net) : 99
    m.warn =
      last > 24
        ? ''
        : `이대로면 통장이 ${last ? (months[last] || last) + ' 달 만에 바닥나요' : '한 달을 못 버텨요'}.`
    return m
  }
  const laterLines = (m, deal, line) =>
    line(
      '그다음부터 다달이',
      `${signed(monthMoney(s, true).net)} → <span class="yr-${m.net < 0 ? 'worse' : 'better'}">${signed(m.net)}</span>`,
    ) +
    (deal.debt
      ? line(`은행에 다달이 갚는 돈 <small>이자 ${m.interest}만</small>`, comma(m.repay + m.interest) + '만')
      : '') +
    (m.warn ? `<p class="yr-worse">${m.warn}</p>` : '')
  function blockedMove(cash, loan) {
    if (s.flags.moved === s.turn) return '이번 달에 벌써 한 번 이사했어요. 이삿짐센터도 말려요.'
    if (cash.after >= 0 || loan.eligible) return ''
    return `은행에서 빌릴 수 있는 만큼 다 빌려도 ${comma(loan.after)}만 원이 모자라요.`
  }
  const moveSchool = (i) =>
    typeof moveConsequence === 'function'
      ? moveConsequence(s, i)
      : nearby(s.area, i)
        ? '학교는 그대로 다녀요.'
        : '전학을 가야 해요.'
  function sealDeal(i, loan, warn) {
    ask(
      tell(s, '{새동네}으로/로 이사할까요?', { 새동네: townShort(i) }),
      tell(s, '{아이}은/는 {친구}과/와 멀어지고, 도장을 찍으면 물릴 수 없어요.') +
        (warn ? ' ' + warn : loan ? ' 빚도 생겨요.' : ''),
      () => moveHouse(i, loan),
      '도장 찍기',
    )
  }
  function moveHouse(i, loan) {
    const before = { ...s }
    if (!relocate(s, i, loan)) return moveView()
    save()
    sound('stamp')
    noodleView(movedFrom(before, s))
  }
  const noodleSaid = [
    '여기 내 방이야? {나}, 나 창문 쪽!',
    '그래서 와이파이 비밀번호 뭐야?',
    '학교까지 몇 분 걸려? 아, 나 방금 {나} 같았다.',
  ]
  function noodleView(moved) {
    enter('noodle', { place: 'moving', who: 'family', face: 'cheer', tone: 'smile' })
    $('stamp').innerHTML =
      `<div class="yr-table" aria-hidden="true">${['가위', '가위', '진짜 가위'].map((t) => `<span>${bowl()}<b>${t}</b></span>`).join('')}</div>`
    $('caption').innerHTML =
      '<p>상자를 밥상 삼아 짜장면을 비볐다. 가위는 끝내 못 찾았다. ‘가위’라고 쓴 상자는 세 개나 있었다.</p>' +
      `<div class="yr-said">${face('child', 'cheer', 52)}<q>“${tell(s, noodleSaid[level()])}”</q></div>`
    $('under').innerHTML = movedRow(moved) + btn('단무지 하나 더 집기', () => render(), 'yr-go')
    music('warm')
  }
  // 짜장면 한 그릇. 글자 하나가 도트 하나다.
  function bowl() {
    const rows = [
      '......kkkkkkkkkkkkkk......',
      '...kkkbbbbbbybbbbbbbkkk...',
      '..kbbybbggbbbbyybbbbbbbk..',
      '.kbyybbbbggbgbbbbyybbbbbk.',
      '.kwbbbyybbbggbbybbbbbybwk.',
      '.kwwwbbbbbbbbbbbbbbbbwwwk.',
      '.kwwwwwwwwwwwwwwwwwwwwwwk.',
      '..kwwwrrwwwrrwwwrrwwwwwk..',
      '..kwwwwwwwwwwwwwwwwwwwwk..',
      '...kwwwwwwwwwwwwwwwwwwk...',
      '....kkwwwwwwwwwwwwwwkk....',
      '......kkkkkkkkkkkkkk......',
    ]
    const col = { k: '#2a1b33', b: '#40221b', y: '#e0a85a', g: '#8fbf5a', w: '#f6f1e4', r: '#c8432f' }
    const cells = rows.flatMap((line, y) =>
      [...line.matchAll(/([a-z])\1*/g)].map(
        (m) => `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1" fill="${col[m[1]]}"/>`,
      ),
    )
    return `<svg viewBox="0 0 26 12" shape-rendering="crispEdges">${cells.join('')}</svg>`
  }
  function stayPut() {
    enter('stay', { place: 'living', who: 'me', face: 'uneasy', tone: 'awkward' })
    $('caption').innerHTML =
      `<div class="yr-said">${face('child', 'uneasy', 60)}` +
      `<q>${year(s) >= 10 ? '“이사? 나 올해 시험 보고 얘기해.”' : '“지금 이사? 나 고3이야. 수능 끝나고 얘기해.”'}</q></div>`
    $('under').innerHTML = btn('“그래, 못 들은 걸로 해.”', () => render(), 'yr-go')
  }

  // ── 새 학년 ───────────────────────────────────────────
  const yearLines = {
    2: '실내화가 또 작아졌다',
    3: '최고 학년이 됐다. 급식도 1등이다',
    4: '교복이 크다. 3년 입을 거라서',
    5: '“노크 좀”이 인사말이 됐다',
    6: '크다던 그 교복이 이제 짧다',
    7: '이번 교복은 딱 맞게 샀다. 우리도 배웠다',
    8: '선배도 후배도 생겼다. 시간만 없다',
    9: '달력을 뒤집어 걸었다',
    10: '교복 없는 3월은 처음이다',
  }
  const yearCard = (z) =>
    `<div class="yr-year">${face('child', year(z) < 9 ? 'cheer' : 'school', narrow() ? 64 : 84, z)}` +
    `<div><small>${year(z) > 9 ? '다시 3월' : '3월, 새 학년'}</small><b>${year(z) > 9 ? '재수' : grades[year(z)]}</b>` +
    `<p>${quote(yearLines[year(z)] || '새 학년이 됐다')}</p></div></div>`

  // ── 떴다 사라지는 종이 ────────────────────────────────
  function monthSlip(m) {
    const now = month(m),
      only = typeof yearlyBills !== 'undefined' && yearlyBills[now]
    const line = (name, n, cls = '') => `<p class="${cls}"><span>${name}</span><b>${signed(n)}</b></p>`
    return (
      `<div class="yr-slip yr-cash"><h3>${now}월 가계부</h3>` +
      line('들어온 돈', m.income) +
      line(`나간 돈${m.tuition ? ` <small>학원비 ${comma(m.tuition)}만</small>` : ''}`, -m.spent) +
      (only ? `<p class="yr-only">${only[0]} ${comma(only[1])}만 원 포함</p>` : '') +
      line(m.net < 0 ? '모자란 돈' : '남은 돈', m.net, 'yr-total ' + (m.net < 0 ? 'yr-minus' : 'yr-plus')) +
      '</div>'
    )
  }
  // 지난번과의 차이는 점수 아래에 도장으로 하나씩 찍히고, 많이 움직였으면 큰 도장이 마지막에 찍힌다.
  function examSlip(slip) {
    const gap = Math.round(slip.diff || 0),
      seal =
        gap >= 4 || slip.mean >= 92 ? '참 잘<br>했어요' : gap <= -4 || slip.mean < 50 ? '부모님<br>확인' : ''
    const rows = slip.rows || []
    const mark = (d, i) =>
      d
        ? `<em class="yr-${d > 0 ? 'up' : 'down'}" style="--i:${i}">${d > 0 ? '▲' : '▼'}${round(Math.abs(d))}</em>`
        : '<em></em>'
    return (
      `<div class="yr-slip yr-exam"><h3>${slip.name || '성적표'}</h3>` +
      (slip.mean == null
        ? ''
        : `<p class="yr-mean">평균 <b>${Math.round(slip.mean)}</b>${mark(gap, rows.length)}</p>`) +
      (seal ? `<i class="yr-ink"${gap < 0 || slip.mean < 50 ? ' data-low' : ''}>${seal}</i>` : '') +
      `<ul>${rows
        .map((r, i) => {
          const sub = typeof r.sub === 'number' ? subjectName(r.sub) : r.sub
          return `<li><span>${sub}</span><b>${r.score}</b><small>${String(r.grade ?? '').replace('쯤', '')}</small>${mark(r.diff, i)}</li>`
        })
        .join('')}</ul>${slip.line ? `<p class="yr-tail">${quote(slip.line)}</p>` : ''}</div>`
    )
  }
  const noteSlip = (slip) =>
    `<div class="yr-slip yr-note"><h3>${slip.title || '선생님 말씀'}</h3><p>${quote(slip.text)}</p></div>`
  const heightSlip = (slip) =>
    `<div class="yr-slip yr-tall"><i></i><div><h3>키 재는 날</h3><p class="yr-cm"><b>${Number(slip.cm).toFixed(1)}</b>cm` +
    (slip.diff > 0 ? `<em class="yr-up" style="--i:1">▲${slip.diff}</em>` : '') +
    `</p>${slip.line ? `<p>${quote(slip.line)}</p>` : ''}</div></div>`

  return { holidayView, stageDayView, moveView, yearCard, monthSlip, examSlip, noteSlip, heightSlip }
})()
