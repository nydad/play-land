'use strict'
// 해마다 한 번씩 오는 일. 여름방학, 남들 앞에 서는 날, 이사, 그리고 무대 위에 잠깐 떴다 사라지는 종이.
const {
  holidayView,
  summerView,
  stageFormView,
  stageDayView,
  moveView,
  yearCard,
  monthSlip,
  examSlip,
  noteSlip,
  heightSlip,
} = (() => {
  // ── 함께 쓰는 도우미 ──────────────────────────────────
  // 다른 담당의 함수가 아직 없어도 화면은 열린다.
  const sound = (name) => typeof sfx === 'function' && sfx(name)
  const music = (name) => typeof tune === 'function' && tune(name)
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const narrow = () => innerWidth <= 810
  // 큰일이 한창이거나 부부가 몇 주째 말을 안 하는 집에서는 아무도 활짝 웃지 않는다.
  const heavy = () => !finished(s) && gloomy(s)
  const soft = (mood) =>
    !heavy() ? mood : /home|school/.test(mood) && aching(s) ? 'quiet' : /cheer|giggle|proud/.test(mood) ? (aching(s) ? 'quiet' : 'home') : mood
  // 셋이 함께 나오는 그림에서는 아이가 웃으면 부모도 따라 웃는다.
  const soften = (scene) =>
    !heavy() || !scene?.face
      ? scene
      : { ...scene, face: scene.who === 'family' ? 'quiet' : soft(scene.face), ...(scene.tone === 'smile' && { tone: 'listen' }) }
  const face = (who, mood, size, z = s) =>
    `<span class="yr-face">${typeof avatar === 'function' ? avatar(z, who, who === 'child' && z.turn === s.turn ? soft(mood) : mood, size) : ''}</span>`
  const sign = (name, size = 18) => (typeof icon === 'function' ? icon(name, size) : '')
  const pic = (place) => `<span class="yr-pic">${typeof photo === 'function' ? photo(place, s) : ''}</span>`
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
    root.classList.toggle('yr-lowest', !narrow() && tall <= 730)
  }
  addEventListener('resize', () => requestAnimationFrame(measure))
  let visit = 0
  // 화면을 통째로 쓴다. 모양은 data-view 를 보고 yearly.css 가 바꾼다.
  function enter(name, scene, date) {
    visit++
    measure()
    $('book').style.removeProperty('--yr-cut')
    show(soften(scene), '', '', '', { view: 'yr-' + name, date })
    $('caption').innerHTML = ''
    write('')
  }
  // 휴대폰에서 글이 길면 그림을 그만큼 낮춰 단추까지 한 화면에 넣는다. 낮출 만큼은 CSS 가 --yr-cut 으로 읽는다.
  function squeeze() {
    const over = document.documentElement.scrollHeight - innerHeight
    if (narrow() && over > 0) $('book').style.setProperty('--yr-cut', over + 'px')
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
    if (at === 'yr-show' && grip && (e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('.yr-skip')) {
      e.preventDefault()
      if (!e.repeat) grip(true)
      return
    }
    // 말이 두 개인 해에는 왼쪽 오른쪽 화살표와 1, 2 로도 고른다.
    const side = ['ArrowLeft', 'ArrowRight'].indexOf(e.key) % 2
    if (at === 'yr-show' && grip && /^(Arrow(Left|Right)|[12])$/.test(e.key)) {
      if (!e.repeat) grip(true, side < 0 ? e.key - 1 : side)
      return
    }
    if (/^[1-9]$/.test(e.key)) document.querySelectorAll('.yr-flyer, .yr-act')[e.key - 1]?.click()
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON')
      document.querySelector('#shell .yr-go')?.click()
  })
  document.addEventListener('keyup', (e) => {
    if ((e.key !== ' ' && e.key !== 'Enter') || !grip || $('book').dataset.view !== 'yr-show') return
    if (e.target.closest?.('.yr-skip')) return
    // 스페이스를 뗄 때 단추가 한 번 더 눌리지 않게 한다.
    e.preventDefault()
    grip(false)
  })

  // ── 여름방학 ──────────────────────────────────────────
  // 번호는 calendar.js 의 vacationTypes 와 같다. ad 는 전단지의 허풍(초·중·고), yes 는 부모의 대답.
  // 캠프는 마지막 날 연극을 한 강당 사진을 쓴다.
  const summers = [
    {
      ad: ['입장료 0원, 준비물 없음', '늦잠 무료, 낮잠도 무료', '고등학생은 눈치 좀 보임'],
      yes: '“그래, 쉬자.”',
      face: 'cheer',
    },
    {
      ad: ['선착순 30명, 9시 1분 마감', '중학생 환영 (아직 0명)'],
      yes: '“알람 맞췄어.”',
      place: 'gym',
      who: 'friend',
      face: 'cheer',
    },
    {
      ad: ['3주째 마감 임박!', '2학기를 8월에 끝냅니다', '밥 먹는 시간 빼고 다 합니다'],
      yes: '“등록할게요.”',
      face: 'sleepy',
    },
    {
      ad: ['2주면 귀가 뚫려요 (개인차)', '한국말 쓰면 벌금 1달러'],
      yes: '“여권부터 찾자.”',
      face: 'cheer',
    },
    {
      ad: ['오션뷰 (화장실 창문 기준)', '사춘기 동반 가능', '셋이 시간 되는 날, 딱 사흘'],
      yes: '“짐 싸자.”',
      who: 'family',
      face: 'cheer',
    },
    {
      ad: ['하루 네 끼, 간식 별도', '와이파이 없음, 고기 있음'],
      yes: '“할머니, 저희 가요.”',
      who: 'grandma',
      face: 'cheer',
    },
    {
      ad: ['에어컨 공짜, 만화책 무제한', '열람실 바로 옆이 매점', '아침 7시면 자리 있음 (거의)'],
      yes: '“회원증 챙겨.”',
      face: 'giggle',
    },
  ]
  // 고른 날에 아이가 하는 말과 내 대답. 다녀온 얘기는 8월 넷째 주 사진(summerView)에서 한다. 초·중·고 순서다.
  const setOff = [
    [
      [
        '내일부터 나 깨우는 사람은 벌금이야. 천 원.',
        '알람 다 지웠어. 개학 날 거는 {나}이/가 걸어 줘.',
        '나 찾지 마. 어차피 방에 있을 거야.',
      ],
      '“알았어, 푹 자.”',
    ],
    [
      ['준비물이 왜 이렇게 많아? 이거 오늘 다 사야 돼.', '셔틀에 나보다 큰 애가 없대. 나만 중학생이면 어떡해.'],
      '“잘 다녀와.”',
    ],
    [
      [
        '도시락 가방이 왜 두 개야? …저녁도 거기서 먹어?',
        '방학식 하자마자 특강이야? 하루만 놀고 가면 안 돼?',
        '갔다 올게. 개학하면 봐.',
      ],
      '“잘 다녀와.”',
    ],
    [
      ['여권 사진이 나 안 닮았다고 하면 어떡해? 앞머리가 다른데.', '2주야, 2주. …{나}, 지금 우는 거 아니지?'],
      '“도착하면 전화해.”',
    ],
    [
      [
        '나 창문 쪽! 튜브는 내가 안고 탈게.',
        '이어폰 챙겼어. 엄마 아빠 길 찾다가 싸우면 귀에 꽂으려고.',
        '수영복이 중학교 때 거야. 나는 발만 담글래.',
      ],
      '“자, 출발!”',
    ],
    [
      [
        '할머니가 뭐 먹고 싶냐고 전화했어. 다섯 개 말했는데 다 해 준대.',
        '할머니 댁 와이파이 되지? …되지?',
      ],
      '“자, 출발!”',
    ],
    [
      [
        '수영 모자 어디 있어? 나 집에서부터 쓰고 갈래.',
        '열람실 자리 맡으려면 일곱 시에 가야 된대. 깨워 줄 거지?',
        '아침엔 수영, 낮엔 도서관. 계획은 진짜 완벽해.',
      ],
      '“잘 다녀와.”',
    ],
  ]
  // 사진 밑에 붙는 뒷이야기. 초·중·고 순서이고, 두 개뿐이면 돌려 쓴다.
  const aftermath = [
    [
      '냉동실에 넣어 둔 하드 열두 개가 사흘 만에 없어졌다.',
      '오후에 일어나는 날이 많았다. 깨울까 하다가 방학이니까 그냥 뒀다.',
      '하루는 나도 옆에 누웠다가 박 부장 전화를 두 통 못 받았다.',
    ],
    [
      '집에 와서도 이틀은 영어 이름 ‘제이’로 불러야 대답했다.',
      '마지막 날 영어 연극을 했다. 대사는 “예스” 하나였는데 목소리는 제일 컸다.',
    ],
    [
      '특강 공책은 세 권이나 늘었는데 어디 놀러 간 날은 하루도 없었다. 하루쯤 데리고 나갈걸 그랬다.',
      '개학 날 {친구}이/가 {아이}한테 방학 때 어디 갔다 왔냐고 물었다. “학원. 너는?” “학원.” 얘기가 거기서 끝났다.',
      '마지막 날 최 실장이 말했다. “이제 다음 학년 진도 시작하셔야죠.”',
    ],
    [
      '공항에서 나를 보고 영어로 “하이”라고 했다. 640만 원이나 들었는데 영어가 늘기는 했나 싶었다.',
      '제일 많이 쓴 영어가 “디스 원 플리즈”란다. 그래도 밥은 안 굶고 다녔다.',
    ],
    [
      '사진은 많이 찍었는데 셋이 같이 나온 건 이 한 장이다. 나머지는 거의 음식이다.',
      '{짝}이/가 찾은 맛집에 40분을 줄 섰는데, 알고 보니 옆 가게 줄이었다.',
      '오는 길이 막혀서 다섯 시간이 걸렸다. {아이}은/는 내내 자다가 호두과자를 사 오니까 일어났다.',
    ],
    [
      '할머니가 김치에 참기름까지 싸 주셔서 돌아오는 차가 꽉 찼다.',
      '할머니가 용돈을 주시면서 {나} 주지 말고 꼭 너 쓰라고 하셨다.',
    ],
    [
      '도서관에서 책을 잔뜩 빌려 왔는데 거의 다 만화책이었다.',
      '수영 모자 자국이 개학 날까지 이마에 남았다.',
      '{아이}은/는 열람실에 자리만 맡아 놓고 매점에 있었다. 거기서 {친구}도 만났다.',
    ],
  ]
  // 따돌림처럼 학교 아이들과 얽힌 일이 벌어진 여름. 순서는 summers 와 같다. 아이는 아는 애를 만날까 봐 걱정한다.
  const hushOff = [
    ['나 방학 동안 집에만 있어도 돼?', '“그래. 그래도 돼.”'],
    ['거기 우리 학교 애는 없지? 그럼 갈게.', '“없대. 잘 다녀와.”'],
    ['같은 학교 애 없는 반이래. 갔다 올게.', '“끝나면 데리러 갈게.”'],
    ['거기 가면 나 아는 사람 한 명도 없는 거지? 그게 좋아.', '“도착하면 전화해.”'],
    ['나 뒷자리에 누워서 가도 돼? 휴게소에서 깨워 줘.', '“그래. 누워서 가.”'],
    ['할머니 댁에서는 휴대폰 안 봐도 되지?', '“그럼. 안 봐도 돼.”'],
    ['도서관은 문 열자마자 갈래. 그때는 사람이 없대.', '“잘 다녀와.”'],
  ]
  // 집에 웃을 일이 없던 여름의 뒷이야기
  const hushAfter = [
    '방학 동안 {아이}은/는 슬리퍼를 신고 편의점까지만 나갔다. 나는 퇴근길에 거기 들러서 같이 걸어왔다.',
    '마지막 날 영어 연극에서 {아이}은/는 대사 없는 나무를 맡았다. 끝나고 나와서 재미있었냐고 물으니 “그냥 그랬어.” 했다.',
    '특강은 하루도 안 빠졌는데 머리에 잘 안 들어온다고 했다. 마음이 딴 데 가 있으니 그럴 만하다.',
    '공항에서 {아이}을/를 보자마자 가방부터 받아 들었다. 나갈 때보다 얼굴이 좀 밝아 보여서 돈이 안 아까웠다.',
    '사진은 많이 찍었는데 셋이 같이 나온 건 이 한 장이다. 웃으면서 찍은 건 아니지만 뽑아서 거실에 두었다.',
    '할머니는 아무것도 안 묻고 밥만 자꾸 더 주셨다. {아이}이/가 며칠 만에 잠을 푹 잤다.',
    '{아이}은/는 도서관에 문 여는 시간에 갔다가 사람이 많아지기 전에 왔다. 빌려 온 책은 방에서 읽었다.',
  ]
  const hushAsk = ['나는 아무 데도 안 가도 돼.', '학교 안 가는 거면 다 좋아. {나}이/가 골라.', '아는 애 없는 데로 가면 안 돼?']
  // 해마다 아이가 하는 말. 방학은 갈수록 짧아지고 부탁은 갈수록 짧지 않다.
  const summerAsk = {
    2: '방학 때 뭐 해? 하나만 골라 줘!',
    3: '초등학교 마지막 여름방학이야. 잘 골라야 돼.',
    4: '중학교는 방학이 더 짧대. 나만 몰랐어?',
    5: '셋 다 귀찮아. 제일 덜 귀찮은 걸로 해.',
    6: '고등학교 가면 방학도 없다던데. 이번에 놀아야 돼.',
    7: '방학이 한 달도 안 된대. 하나밖에 못 해.',
    8: '내년엔 고3이잖아. 그럼 이게 마지막 여름방학 아니야?',
  }
  // 지난여름들. 냉장고에 작은 사진으로 남아 있고, 한 번 해 본 전단지에는 아이가 한마디 써 놓는다.
  const pastSummers = () => (s.holidayHistory || []).filter((h) => summers[h.kind] && h.turn < s.turn)
  function didBefore(i) {
    const last = pastSummers().findLast((h) => h.kind === i)
    if (!last) return ''
    const y = year(last)
    return `<span class="yr-again">${y === year(s) - 1 ? '작년에도 했잖아' : grades[y] + ' 때 했잖아'}</span>`
  }
  const summerWall = () =>
    `<span class="yr-past">${pastSummers()
      .map(({ kind, turn }) => `<i>${pic(summerPlace(kind))}<b>${grades[year({ turn })]}</b></i>`)
      .join('')}</span>`
  function holidayView(item = {}) {
    if (item.taken) return leaveView(item)
    enter('fridge', { place: 'fridge', who: 'child', face: 'cheer' })
    write(
      `<div class="yr-top">${say('child', 'giggle', narrow() ? 52 : 72, shunned(s) ? tell(s, hushAsk[year(s) % 3]) : summerAsk[year(s)] || summerAsk[8])}${summerWall()}` +
        `<span class="yr-memo">통장에<b>${man(s.현금)}</b></span></div>` +
        `<div class="yr-flyers">${holidayChoices(s)
          .map((h, n) => flyer(h, () => pickHoliday(item, h.i, n)))
          .join('')}</div>`,
    )
  }
  // 가족 여행은 해운대 바다로 간다. 해운대에 사는 집은 남해로 간다.
  const summerPlace = (i) =>
    i === 4 ? (s.area === 6 ? 'regions:9' : 'regions:8') : summers[i]?.place || vacationTypes[i].place
  function flyer(h, fn) {
    const look = summers[h.i] || {}
    return btn(
      `<i class="yr-magnet"></i>${didBefore(h.i)}${pic(summerPlace(h.i))}` +
        `<span class="yr-cost">${h.cost ? `<b>${comma(h.cost)}</b>만 원` : '<b>공짜</b>'}</span>` +
        `<span class="yr-body"><span class="yr-ad">${look.ad?.[Math.min(level(), look.ad.length - 1)] || ''}</span><b>${vacationOf(s, h.i).title}</b><small>${h.hint}</small>` +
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
    later(still() ? 0 : 620, () => leaveView(item))
  }
  // 떠나는 날. 고른 전단지만 냉장고에 남고, 그 옆 쪽지에 아이의 한마디와 방학 동안 달라질 것이 적힌다.
  function leaveView(item) {
    const { i, title, moved } = item.taken,
      look = summers[i] || {},
      [lines, answer] = setOff[i] || [['방학이다!'], '“그래, 방학이다.”'],
      sofar = pastSummers().filter((h) => h.kind === i).length,
      [hush, reply] = (shunned(s) && hushOff[i]) || []
    enter('fridge', { place: 'fridge', who: 'child', face: 'cheer' })
    write(
      `<div class="yr-leave"><div class="yr-ticket"><i class="yr-magnet"></i>${pic(summerPlace(i))}` +
        `<b>${title}</b><small>${grades[year(s)]} 여름</small><em>방학<br>시작</em></div>` +
        '<div class="yr-bye"><div class="yr-said">' +
        face('child', look.face === 'sleepy' ? 'sulky' : 'giggle', narrow() ? 56 : 72) +
        `<q>“${tell(s, hush || lines[Math.min(lines.length - 1, Math.max(level(), sofar ? 1 : 0))])}”</q></div>` +
        `<p>방학 동안 이렇게 달라져요</p>${movedRow(moved)}` +
        `${btn(reply || answer, () => done(), 'yr-go')}</div></div>`,
    )
    later(180, () => sound('whoosh'))
  }
  // 8월 넷째 주, 다녀온 사진. 앨범에 끼우는 셈은 calendar.js 의 endHoliday 가 한 번만 한다.
  function summerView(item = {}) {
    const r = typeof endHoliday === 'function' ? endHoliday(s) : null
    if (!r) return done()
    save()
    const look = summers[r.i] || {},
      lines = r.quiet ? [hushAfter[r.i] || ''] : aftermath[r.i] || [''],
      mood = r.quiet ? 'quiet' : look.face || 'cheer',
      // 같은 여름을 두 번 보내도 뒷이야기는 다르다.
      nth =
        level() +
        pastSummers().filter((h) => h.kind === r.i && h.turn < s.turn - 1 && stage(h) === stage(s)).length
    enter('photo', {
      place: summerPlace(r.i),
      // 따로 지내는 동안에는 셋이 선 사진이 나올 수 없다. 나와 아이만 선다.
      who: look.who === 'family' && on(s, 'separate') ? 'me' : look.who === 'friend' && r.quiet ? 'child' : look.who || 'child',
      face: mood,
      tone: r.quiet ? 'listen' : 'smile',
    })
    $('time').textContent = grades[year(s)] + ' 여름, ' + r.title
    $('caption').innerHTML =
      `<div class="yr-said">${face('child', mood, narrow() ? 52 : 64)}<q>${r.text}</q></div>` +
      `<p>${quote(tell(s, lines[nth % lines.length]))}</p>`
    $('under').innerHTML = btn(sign('album', 22) + '앨범에 끼우기', () => done(), 'yr-go')
    later(180, () => sound('tick'))
  }

  // ── 남들 앞에 서는 날 ─────────────────────────────────
  // 신청서 → 집에서 하는 연습 → 그날의 순서지 → 부모석 → 첫 박수 → 결과. 부모석에서 하는 일은 해마다 다르다.
  // 초등학생은 봐 달라고 하고, 중학생은 보지 말라고 하고, 고등학생은 다시 옆자리를 내준다. 놀이의 규칙이 그대로 그 이야기다.
  // paper 신청서가 온 날, sheet 순서지(셋째 줄이 우리 아이), just 바로 앞 순서, hush 끝난 직후의 객석
  const falls = {
    2: {
      paper:
        '{아이} 가방 맨 밑에서 젖은 종이가 나왔다. 방학 전에 받은 학예회 신청서인데 내일까지 내야 한다. 왜 이제 말하냐고 했더니 까먹었다고 한다.',
      sheet: [
        ['여는 말씀', '교장 선생님'],
        ['나비 춤', '1학년 열두 명'],
        ['리코더 합주', '4학년 전체'],
      ],
      just: '바로 앞이 1학년 나비 춤이었다. 몇 명이 무대에서 울음을 터뜨렸는데 그게 귀여워서 박수가 크게 나왔다. 그다음이 {아이} 차례다.',
      sit: '자리에 앉기',
      seat: 'shoot',
      tip: ['앞사람 태블릿이 무대를 다 가려요', '비킬 때 찰칵!'],
      hit: '찰칵',
      hush: '끝났다. 강당이 조용하다. 아무도 먼저 손뼉을 안 친다.',
    },
    3: {
      paper:
        '마지막 운동회라 6학년은 다 하나씩 맡아야 한다. {아이}이/가 신청서를 식탁에 펴 놓고 내 손에 연필을 쥐여 줬다. “{나}이/가 골라. 나는 다 하고 싶어서 못 고르겠어.”',
      sheet: [
        ['준비 체조', '전교생과 교감 선생님'],
        ['교장 선생님 말씀', '짧게'],
        ['박 터뜨리기', '어른도 나오세요'],
      ],
      just: '순서지에는 ‘짧게’라고 적혀 있었는데 교장 선생님 말씀이 10분이 넘게 걸렸다. 끝나니까 다들 크게 박수를 쳤다.',
      sit: '돗자리에서 일어나기',
      seat: 'shout',
      tip: ['시끄러워서 {아이}한테 안 들려요', '마구 눌러서 목청껏!'],
      hit: '소리 지르기',
      hush: '끝났다. 운동장 스피커에서 삐 소리만 난다.',
    },
    4: {
      paper:
        '교복을 빨려다가 주머니에서 구겨진 발표회 신청서를 찾았다. 하나는 꼭 해야 한다고 적혀 있는데 {아이}은/는 아무거나 상관없단다. 나더러 고르라는 소리다.',
      sheet: [
        ['꽃 이름 40개 외우기', '2반'],
        ['구구단 랩', '3반'],
        ['내가 만든 의자', '7반'],
      ],
      just: '바로 앞이 구구단 랩이었다. 칠 단에서 막히니까 부모들이 대신 외워 줬다. {짝}도 신이 나서 따라 외웠다.',
      sit: '교실 맨 뒤에 서기',
      seat: 'word',
      tip: ['{아이}이/가 할 말을 자꾸 까먹어요', '맞는 말을 입 모양으로 알려 주기!'],
      hit: '…',
      hush: '끝났다. 교실이 조용하다. 다들 서로 눈치만 본다.',
    },
    5: {
      paper:
        '밤 열 시에 {아이}이/가 축제 신청서를 내밀더니 아무거나 골라 달라고 하고 방문을 닫았다. 뭐가 하고 싶냐고 물어봐도 대답이 없어서 문 앞에 서서 읽어 봤다.',
      at: 'shutDoor',
      who: 'meOnly',
      sheet: [
        ['교가, 록 버전', '선생님 밴드'],
        ['댄스부', '앙코르 두 번'],
        ['경품 뽑기', '1등 문화상품권'],
      ],
      just: '바로 앞 댄스부가 앙코르를 두 번 받고 내려갔다. {짝}이/가 모자를 더 눌러쓰면서 하필 우리 애가 그다음이냐고 했다.',
      sit: '기둥 뒤로 숨기',
      seat: 'peek',
      tip: ['누르고 있으면 무대가 보여요', '{아이}이/가 이쪽을 보면 손을 떼세요!'],
      hit: '고개 내밀기',
      hush: '끝났다. 지금 손뼉을 치면 들킨다.',
      clap: '에라, 박수 치기',
    },
    6: {
      paper:
        '아침밥을 푸는데 {아이}이/가 물었다. “나 합창 대회 때 뭐 할까?” 나한테 뭘 물어본 게 하도 오랜만이라 밥을 푸다 말고 신청서부터 읽었다.',
      at: 'kitchen',
      sheet: [
        ['1반', '보라색 나비넥타이'],
        ['2반', '금색 나비넥타이'],
        ['심사 결과', '급식 먹고 나서'],
      ],
      group: 1,
      just: '바로 앞 2반이 너무 잘했다. {짝}이/가 작게 물었다. “합창도 학원이 있어?”',
      sit: '휴지부터 꺼내 놓기',
      seat: 'tears',
      tip: ['{아이}이/가 울기 금지라고 했어요', '눈물이 차면 꾹 눌러 천장 보기'],
      hit: '천장 보기',
      hush: '끝났다. 강당이 조용하다. 여기저기서 코 푸는 소리가 난다.',
    },
    7: {
      paper:
        '“이거 하면 생기부에 들어간대.” {아이}이/가 먼저 그렇게 말하니까 나는 할 말이 없었다. 이왕이면 하고 싶은 걸로 했으면 좋겠다.',
      sheet: [
        ['천문부', '여름에 찍은 별 사진'],
        ['로봇부', '인사하는 로봇'],
        ['바둑부', '한 판 두고 가세요'],
      ],
      just: '바로 앞은 로봇이었다. 로봇이 허리를 굽히길래 {짝}도 같이 인사를 했다. 부모가 몇 명 안 와서 다들 봤다.',
      sit: '{짝} 옆에 바짝 앉기',
      seat: 'sit',
      few: true,
      tip: ['{짝}이/가 자꾸 일어나려고 해요', '일어나는 순간 붙잡기!'],
      hit: '붙잡기',
      hush: '끝났다. 부모 여섯 명이 서로 눈치를 본다.',
    },
    8: {
      paper:
        '{아이}이/가 밥상에 신청서를 펴 놓고 몇 번이나 지웠다 썼다. 고3 되기 전 마지막이라 그런지 이번에는 신중하다.',
      at: 'kitchen',
      sheet: [
        ['타로 보는 교실', '한 번에 천 원'],
        ['식혜 가게', '한 컵 천 원'],
        ['마지막 청소', '쓰레기는 각자 집으로'],
      ],
      just: '옆 반 식혜 가게는 벌써 줄이 계단까지 섰다. 나도 한 컵 사서 들고 왔더니 {아이}이/가 거기 걸 왜 사 오냐고 했다.',
      sit: '{아이}이/가 내준 의자에 앉기',
      seat: 'three',
      few: true,
      tip: ['셋이 나오는 사진, 딱 석 장만', '셋 다 눈을 떴을 때 찰칵!'],
      hit: '찰칵',
      hush: '끝났다. {아이}이/가 의자를 하나씩 접는다.',
      clap: '혼자라도 박수 치기',
    },
  }
  const fallOf = (day) => falls[day.year] || falls[2]
  // 큰일이 벌어진 가을에는 아이가 신청서를 내미는 모습부터 다르다.
  const paperOf = (day) => affairTalk(s, 'stage') || tell(s, fallOf(day).paper)
  // 단짝과 둘이 서는 무대는 그 사이가 틀어진 가을에 내밀지 않는다.
  function actsOf(day) {
    const alone = shunned(s) ? day.acts.filter((a) => !/\{친구\}/.test(a.name)) : day.acts
    return alone.length > 1 ? alone : day.acts
  }
  // 무대에 서기까지 집에서 벌어진 일. [글, 단추, 장소, 누가, 얼굴]
  const rehearsals = {
    song: [
      '요즘 욕실에서 같은 노래만 나온다. 샤워가 길어져서 물값이 걱정이다. 하도 들어서 이제 {짝}도 2절까지 따라 부른다.',
      '같이 2절 불러 주기',
      'living',
      'couple',
    ],
    magic: [
      '마술 연습을 한다고 집에 있는 동전을 가져갔다. 사라지게 하는 건 되는데 도로 나오게 하는 건 아직 못 한다. 지금까지 2,300원이 없어졌다.',
      '2,300원은 모르는 척하기',
      'kitchen',
      'child',
      'cheer',
    ],
    skit: [
      '토요일마다 {친구}이/가 와서 둘이 방문을 닫고 연습했다. 웃는 소리만 나길래 연습이 되나 싶었는데 물어보면 대사는 다 외웠다고 큰소리를 친다.',
      '문 앞에 과자 놓고 오기',
      'roomDay',
      'friend',
      'cheer',
    ],
    relay: [
      '이어달리기 연습이라고 아침마다 학교까지 뛰어갔다. 실내화 가방을 바통처럼 들고 뛰는데, 그 가방을 집에 놓고 간 날도 있다.',
      '바통 들고 따라 뛰기',
      'area',
      'child',
      'cheer',
    ],
    cheer: [
      '호루라기를 사 달라고 해서 사 줬더니 하루 종일 불었다. 결국 옆집에서 찾아와 죄송하다고 했다. 이제 밖에서만 불라고 했는데 몇 번이나 까먹는다.',
      '옆집에 사과 갖다주기',
      'living',
      'child',
      'cheer',
    ],
    mic: [
      '저녁을 먹는데 숟가락을 들고 중계를 시작했다. “아, {나} 선수, 김치를 집습니다. 놓칩니다!” 요즘은 반찬을 마음 편히 못 집는다.',
      '김치 다시 집어 보기',
      'kitchenNight',
      'family',
      'cheer',
    ],
    bake: [
      '발효 실험을 한다고 주말마다 부엌에서 밀가루를 반죽했다. 치우는 건 다 내 몫이지만 스스로 뭘 해 보겠다는 건 처음이라 그냥 뒀다.',
      '밀가루 한 봉지 더 사 두기',
      'kitchen',
      'child',
      'school',
    ],
    map: [
      '동네 지도를 그린다고 토요일마다 나갔다. 점심 먹고 나가면 저녁때나 왔는데, 입가에 떡볶이 국물이 묻어 있는 날이 많았다.',
      '휴지 건네주기',
      'door',
      'child',
      'cheer',
    ],
    play: [
      '연극 대사를 외운다고 밥 먹다 말고 영어로 중얼거렸다. 무슨 역할이냐고 물었더니 와서 보라고만 했다. 학원비가 헛돈은 아니었는지 발음이 꽤 좋다.',
      '알아들은 척 끄덕이기',
      'kitchen',
      'family',
      'school',
    ],
    drum: [
      '밥 먹다가도 젓가락으로 식탁을 두드렸다. 시끄럽다고 하면 알았다고 하고 또 두드린다. 저렇게 좋아하는 걸 못 하게 할 수도 없다.',
      '살살 치라고 하기',
      'kitchen',
      'family',
      'cheer',
    ],
    ghost: [
      '귀신의 집 연습이라고 밤마다 {아이} 방에서 비명이 났다. 처음에는 놀라서 뛰어갔는데 나중에는 그러려니 했다. 그런데 하루는 진짜 벌레 때문이었다.',
      '벌레 잡아 주고 나오기',
      'shutDoor',
      'meOnly',
    ],
    mc: [
      '거울 앞에서 칫솔을 들고 사회 보는 연습을 했다. 밖에서 듣기에는 제법이었다. 잘한다고 했더니 듣지 말라면서 문을 닫았다.',
      '알았다고 하고 비켜 주기',
      'living',
      'child',
      'cheer',
    ],
    baton: [
      '젓가락만 쥐면 밥은 안 먹고 지휘를 했다. 보고 있던 {짝}도 박자에 맞춰 고개를 까딱거렸다. 그러느라 저녁상을 통 못 치운다.',
      '젓가락 대신 숟가락 주기',
      'kitchenNight',
      'family',
      'school',
    ],
    piano: [
      '밤에는 피아노를 못 치니까 식탁을 건반처럼 치면서 연습했다. 손가락이 아프다면서도 그만두지를 않는다. 이렇게 열심인 건 오랜만에 본다.',
      '식탁 비워 주기',
      'kitchenNight',
      'child',
      'school',
    ],
    lyrics: [
      '공책을 들여다보면서 혼자 웃길래 뭐냐고 물었더니 얼른 덮었다. 나한테만 그러나 했는데 {짝}한테도 안 보여 줬다니 그나마 덜 서운했다.',
      '더 안 물어보기',
      'room',
      'child',
      'cheer',
    ],
    foam: [
      '토요일마다 과학실에 가서 거품 실험을 준비했다. 옷을 버려서 올 때마다 빨래가 늘었는데, 신이 나서 얘기하는 걸 보니 뭐라고 못 하겠다.',
      '옷 빨아 놓기',
      'lab',
      'child',
      'school',
    ],
    court: [
      '모의재판 연습을 한다고 말끝마다 “이의 있습니다”라고 했다. 설거지하라고 해도, 그만 자라고 해도 그런다. 처음에는 웃겼는데 이제 좀 그만했으면 좋겠다.',
      '“기각합니다.” 하기',
      'kitchen',
      'family',
      'school',
    ],
    lunch: [
      '급식표를 모아서 벽에 잔뜩 붙이고 돈가스에 빨간 동그라미를 쳤다. 내가 붙여 둔 입시 일정표가 그 밑에 깔렸다. 축제가 끝나면 떼라고 해야겠다.',
      '일정표 새로 뽑아 오기',
      'room',
      'child',
      'cheer',
    ],
    food: [
      '축제 때 팔 떡볶이를 주말마다 만들어 봤다. 맛은 늘 내가 봤다. 나는 매운 걸 잘 못 먹는데 저렇게 열심히 하니까 말을 못 하겠다.',
      '한 그릇 더 달라고 하기',
      'kitchen',
      'child',
      'cheer',
    ],
    radio: [
      '방에서 말소리가 들리길래 누구랑 통화하나 했더니 “지금까지 {이름}이었습니다” 하고 끝났다. 방송 연습이었다. 평소에도 저렇게 또박또박 말하면 좀 좋을까.',
      '못 들은 척하기',
      'shutDoor',
      'meOnly',
    ],
    cafe: [
      '물 좀 달라고 했더니 영어로 주문해야 준다고 한다. 하루 이틀은 맞춰 줬는데 이제 {짝}도 나도 그냥 직접 떠다 마신다.',
      '“땡큐.” 하고 받기',
      'kitchen',
      'family',
      'cheer',
    ],
  }
  // stageHint 는 말로만 알려 주므로 그 말에서 얼굴과 자신감 칸을 고른다.
  const nerves = {
    '자신 있어 보여요': [3, 'cheer', ['이건 눈 감고도 해.', '나 이거 잘하는 거 알지?', '연습 안 해도 될걸?']],
    '해 볼 만해요': [2, 'school', ['연습하면 될 것 같은데.', '망해도 놀리지 마.', '이거면 뭐, 해 볼게.']],
    '많이 떨고 있어요': [1, 'uneasy', ['벌써 배 아파.', '이거 하면 {나}은/는 오지 마.', '…나 진짜 이거 해?']],
  }
  // 학교에서 힘든 일을 겪는 아이가 무대를 앞두고 하는 말
  const hushNerves = {
    '자신 있어 보여요': ['이건 할 수 있어.', '이거면 할게.', '이건 혼자 연습해도 되니까.'],
    '해 볼 만해요': ['이거 하면 되지?', '이거면 그냥 할게.', '이거는 그래도 해 볼게.'],
    '많이 떨고 있어요': ['나 안 나가면 안 돼?', '사람들이 다 나만 볼 텐데.', '…나 진짜 이거 해?'],
  }
  // 신청서는 9월 첫째 주에 오고 무대는 10월에 선다. 그 사이 저녁에 무엇을 시켰는지가 그대로 연습이 된다.
  const signedAct = (day) => {
    const kept = s.flags.stagePick
    return kept && Math.floor(kept.turn / 12) === year(s) && day.acts.find((a) => a.key === kept.key)
  }
  function stageFormView(item = {}) {
    const day = stageDayOf(s)
    if (!day) return done()
    const act = signedAct(day)
    return act ? pinnedForm(day, act) : formView(item, day)
  }
  function stageDayView(item = {}) {
    const day = stageDayOf(s)
    if (!day) return done()
    artLoad([kidMini(), 'home', ...cast])
    // 무대 그림을 줄 맨 앞에 세운다. 순서지 옆 사진이 열릴 때 이미 와 있어야 한다.
    photo.css(setOf().place, s)
    if (item.show) return item.show.shot ? bowView(item, day) : dayView(item, day)
    const act = signedAct(day)
    // 9월에 신청서를 못 받은 집(고1부터 시작했거나 예전에 저장한 집)은 이날 그때로 잠깐 돌아가 고른다.
    if (!act) return formView(item, day)
    return goOn(item, day, act) ? homeView(item, day) : done()
  }
  // 식탁에 놓인 신청서
  function formView(item, day) {
    const fall = fallOf(day),
      late = month(s) === 10
    enter(
      'form',
      {
        place: fall.at || 'living',
        who: fall.who || 'child',
        face: ['cheer', 'school', 'school'][level()],
        turn: s.turn - late,
      },
      grades[year(s)] + ' 9월 첫째 주',
    )
    $('caption').innerHTML = `<p>${quote(paperOf(day))}</p>${wall()}`
    write(
      `<div class="yr-form"><h1>${tell(s, day.name)} 신청서</h1><p class="yr-rule"><b>하나만 고르세요</b></p>` +
        actsOf(day).map((act, n) => actCard(act, n, () => signUp(item, day, act, n))).join('') +
        '</div>',
    )
    squeeze()
    sound('page')
  }
  // 지난 무대가 해마다 한 장씩 붙는 벽. 비어 있는 칸이 다음 가을을 기다린다.
  function wall() {
    const past = s.flags.stages || []
    const cell = ({ year: y }) => {
      const old = past.filter((r) => Math.floor(r.turn / 12) === y).at(-1),
        now = y === year(s)
      const by = old && bows[old.grade]
      return (
        `<span class="yr-peg"${by ? ` data-grade="${old.grade}"` : ''}${now ? (by ? ' data-new' : ' data-now') : ''}` +
        `${by ? ` title="${tell(s, old.name)}, ${tell(s, old.act)}"` : ''}>` +
        (by ? face('child', old.calm && by.face === 'cheer' ? 'home' : by.face, 40, { ...s, turn: old.turn }) : `<i>${now ? '?' : ''}</i>`) +
        `<small>${by ? by.seal : grades[y]}</small></span>`
      )
    }
    return `<div class="yr-wall" aria-label="그동안 선 무대">${stageDays.map(cell).join('')}</div>`
  }
  // 이 순서를 위해 해 둔 일. 저녁에 시킨 달은 여덟 달까지 쌓이고, 과목은 다섯 단계로 본다.
  function prepOf(act) {
    if (act.hob) {
      const n = s.history.slice(-12).filter((h) => h.board?.includes('hobby:' + act.hob)).length
      return [`저녁에 ${hobbies[act.hob][0]}`, Math.min(8, n), 8, n ? n + '달 했어요' : '안 했어요']
    }
    const at = skills.indexOf(act.stat),
      now = at < 0 ? { level: 2, word: '보통이에요' } : standing(s, at)
    return [`${at < 0 ? act.stat : subjectName(at)} 실력`, now.level + 1, 5, now.word]
  }
  function actCard(act, k, fn) {
    const hint = stageHint(s, act),
      [n, mood, plain] = nerves[hint] || nerves['해 볼 만해요'],
      lines = (heavy() && aching(s) && hushNerves[hint]) || plain,
      // 셋이 같은 표정이어도 같은 말을 두 번 하지는 않는다.
      said = lines[(Math.floor(roll(s, 'yr/act') * lines.length) + k) % lines.length],
      [what, have, most, word] = prepOf(act)
    return btn(
      face('child', mood, narrow() ? 48 : 60) +
        `<span class="yr-body"><b>${tell(s, act.name)}</b><q>“${tell(s, said)}”</q>` +
        `<span class="yr-prep"><small>${what}</small><i data-of="${most}" style="--n:${have}"></i>` +
        `<small>${word}</small></span></span>` +
        `<span class="yr-nerve" data-n="${n}"><i></i><i></i><i></i><small>${hint}</small></span>`,
      fn,
      'yr-act',
    )
  }
  // 결과는 무대에 서는 날 정해진다. 부모석은 보는 사람의 몫이고, 도중에 창을 닫아도 무대에 두 번 서지 않는다.
  function goOn(item, day, act) {
    const r = playStage(s, act.key)
    if (!r) return false
    // 앨범과 냉장고에도 그날 그 얼굴로 남긴다.
    if (heavy() && s.log[0]?.face === 'cheer') s.log[0].face = 'home'
    if (heavy()) s.flags.stages.at(-1).calm = true
    item.show = { ...r, key: act.key, act: tell(s, act.name), flair: flairOf(act) }
    save()
    return true
  }
  function signUp(item, day, act, n) {
    if (item.show || signedAct(day)) return
    const late = month(s) === 10
    s.flags.stagePick = { turn: s.turn, key: act.key }
    if (late && !goOn(item, day, act)) return done()
    save()
    $('paper')
      .querySelectorAll('.yr-act')
      .forEach((card, k) => card.classList.add(k === n ? 'yr-signed' : 'yr-passed'))
    sound('stamp')
    later(still() ? 0 : 780, () => (late ? homeView(item, day) : pinnedForm(day, act)))
  }
  // 고른 신청서는 냉장고로 간다. 무대가 언제인지, 그때까지 무엇을 하면 덜 떠는지 여기서 알려 준다.
  function pinnedForm(day, act) {
    const fall = fallOf(day),
      week = weekNames[scheduledTasks(s, s.turn + 1).find((t) => t.kind === 'stageday')?.week ?? 3],
      // 가리키는 이름은 흐르는 화면의 단추 이름과 같아야 찾는다.
      way = act.hob
        ? s.board.includes('hobby:' + act.hob)
          ? `지금처럼 저녁에 ${particleOn(hobbies[act.hob][0])} 계속하면 {아이}이/가 무대에서 덜 떨어요.`
          : `그때까지 ‘시간표 바꾸기’에서 저녁에 ${particleOn(hobbies[act.hob][0])} 넣어 두면 {아이}이/가 무대에서 덜 떨어요.`
        : skills.includes(act.stat)
          ? `그때까지 ${subjectName(skills.indexOf(act.stat))} 실력이 오르면 {아이}이/가 무대에서 덜 떨어요.`
          : '{아이}이/가 너무 지친 채로 무대에 서지 않게만 해 주면 돼요.'
    enter(
      'form',
      { place: fall.at || 'living', who: fall.who || 'child', face: ['cheer', 'school', 'school'][level()] },
      grades[year(s)] + ' 9월 첫째 주',
    )
    $('caption').innerHTML = `<p>${quote(paperOf(day))}</p>${wall()}`
    write(
      `<div class="yr-form yr-done"><h1>${tell(s, day.name)} 신청서</h1>` +
        actCard(act, day.acts.indexOf(act), () => {}).replace('yr-act', 'yr-act yr-signed') +
        `<p class="yr-next"><b>무대는 10월 ${week}예요</b><span>${tell(s, way)}</span></p>` +
        btn('냉장고에 붙이기', () => done(), 'yr-go') +
        '</div>',
    )
    squeeze()
  }
  // 아이가 힘든 일을 겪는 가을에는 집에서 하는 연습도 떠들썩하지 않다. 밖에서 하는 연습과 방에서 하는 연습.
  const hushPractice = [
    [
      '{아이}이/가 저녁마다 혼자 나가서 연습하고 왔다. 같이 가 줄까 하고 물었더니 고개를 저었다. 어두운데 혼자 보내는 게 걱정돼서 올 때까지 현관에 나와 있었다.',
      '현관에서 기다리기',
      'door',
      'child',
      'quiet',
    ],
    [
      '밤마다 {아이} 방에서 연습하는 소리가 작게 났다. 요즘 힘들 텐데 그만두지 않는 게 대견하기도 하고 안쓰럽기도 했다. 방해될까 봐 우유만 놓고 나왔다.',
      '우유 놓고 나오기',
      'shutDoor',
      'meOnly',
      'quiet',
    ],
  ]
  function homeView(item, day) {
    const hush = heavy() && aching(s) && hushPractice[/relay|cheer|map|foam|food/.test(item.show.key) ? 0 : 1]
    const [text, go, place, who, look] = hush || rehearsals[item.show.key] || []
    if (!text) return dayView(item, day)
    // area 는 지금 사는 동네의 길이다.
    const at = place === 'area' ? 'area:' + s.area : place
    enter('home', { place: at, who, face: look || 'smile', turn: s.turn - 1 }, '그동안 집에서는')
    $('caption').innerHTML = `<p>${quote(tell(s, text))}</p>`
    $('under').innerHTML = btn(go, () => dayView(item, day), 'yr-go')
  }
  // 그날. 왼쪽은 부모가 본 것, 오른쪽은 손에 든 순서지다.
  function dayView(item, day) {
    const fall = fallOf(day),
      [first, just, after] = fall.sheet
    enter('day', { place: setOf().place, who: 'none' })
    $('caption').innerHTML = `<h1>${tell(s, day.name)}</h1><p>${quote(tell(s, day.text))}</p>`
    const row = ([what, who], cls = '') => `<li class="${cls}"><b>${what}</b><span>${who}</span></li>`
    const mine = [item.show.act, fall.group ? tell(s, '{아이}네 반') : s.name]
    write(
      `<div class="yr-program"><h2>순서지</h2><ol>${row(first)}${row(just)}${row(mine, 'yr-mine')}${row(after)}</ol>` +
        `<p>${quote(tell(s, fall.just))}</p>${btn(tell(s, fall.sit), () => seatView(item, day), 'yr-go')}</div>`,
    )
    squeeze()
    sound('schoolbell')
    waitView(item.show)
  }
  // 막이 오르기 전의 객석. 그날 사진 위에 겹쳐 그리고, 다른 화면에서는 CSS 가 감춘다.
  function waitView(show) {
    const frame = $('stage').parentNode,
      from = performance.now()
    let c = frame.querySelector('.yr-wait')
    if (!c) {
      ;[c] = leaf(960, 540)
      c.className = 'yr-wait'
      c.setAttribute('aria-hidden', 'true')
      frame.append(c)
    }
    const g = c.getContext('2d')
    // 부모석에서 쓸 얼굴도 이때 한 장씩 오려 둔다. 막이 오른 뒤에 하면 그 순간 멈칫한다.
    let n = 0
    const draw = () => {
      // 휴대폰에서는 사진 위쪽이 잘려서 현수막이 반만 남는다.
      waiting(g, (performance.now() - from) / 1000, { ...show, plain: narrow() })
      const [sheet, i] = faces()[n++] || []
      if (sheet) cut(sheet, i)
      later(still() ? 300 : 50, draw)
    }
    draw()
  }
  const cast = 'startled uneasy sulky cheer momdad1 momdad2 momdad3 buddy buddy2'.split(' ')
  const faces = () => {
    const kid = level() + (s.family.girl ? 0 : 4)
    return [
      ...['startled', 'uneasy', 'sulky'].map((name) => [name, kid]),
      ...Object.values(looks).flatMap(([name, row]) => [true, false].map((me) => [name, parentNo(me) + row])),
      ...[5, 2, 7, 3].map((i) => [kidMini(), i]),
    ]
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

  // ── 부모석 ────────────────────────────────────────────
  // 무대는 6.6초. 위기에서 멈칫하고, 그다음에 결과가 얼굴로 먼저 드러난다.
  const SHOW = 6.6,
    CRISIS = [3.9, 4.7],
    POSE = [4.7, 5.9]
  const pick = (list, key) => list[Math.floor(roll(s, 'yr/' + key) * list.length)]
  // 해마다 조금씩 다른 때에 벌어지게 흩는다. 다시 열어도 같은 때다.
  const spread = (times, key, wide) => times.map((at, i) => at + (roll(s, `yr/${key}/${i}`) - 0.5) * wide)
  const counts = ['', '한', '두', '세', '네', '다섯']
  // 부모석에서 한 일이 남긴 것. [사진 밑에 붙는 글, 덤]. 무대의 결과에 견주면 아주 작게만 움직인다.
  const outcomes = {
    shoot: {
      best: ['사진이 정말 잘 나왔다. {짝}이/가 바로 프로필 사진을 이걸로 바꿨다.', '부부+2'],
      clear: ['한 장은 제대로 건졌다. {짝}한테 보내 줬더니 옆에 앉아서 하트를 세 개나 보냈다.', '부부+1'],
      half: ['반은 {아이}이/가 나왔고 반은 앞사람 태블릿이 나왔다. 그래도 지우지는 않기로 했다.'],
      head: ['{아이}은/는 안 나오고 앞사람 태블릿만 찍혔다. 일찍 와서 앞자리에 앉을걸 그랬다.'],
      late: ['언제 누를지 재다가 끝났다. 사진은 없지만 눈으로는 다 봤다.'],
      eyes: ['폰은 넣어 두고 끝까지 눈으로 봤다. 다들 폰을 들고 있어서 {아이}이/가 {나}을/를 금방 찾았단다.', '신뢰+2'],
    },
    shout: {
      loud: ['운동장 끝까지 들리게 소리를 질렀다. {아이}은/는 창피한지 귀가 빨개졌는데 그래도 웃고 있었다.', '신뢰+2'],
      half: ['옆 돗자리까지는 들렸다. 그 집 할아버지가 누가 그 집 애냐고 물으셔서 신나서 알려 드렸다.', '신뢰+1'],
      low: ['소리를 지른다고 질렀는데 목소리가 작아서 바로 옆 {짝}도 못 들었다.'],
      mute: ['막상 하려니 쑥스러워서 한 번도 못 질렀다. {짝}이/가 내 몫까지 질러서 목이 다 쉬었다.'],
    },
    word: {
      all: ['까먹을 때마다 입 모양으로 다 알려 줬다. 집에 와서 {아이}이/가 덕분에 안 막혔다고 했다.', '신뢰+2'],
      wrong: [
        '{번} 번은 내가 엉뚱한 말을 알려 줬다. {아이}이/가 믿고 그대로 말해서 다들 웃었다. 집에 와서 엄청 혼났다.',
        '신뢰+1',
      ],
      joke: ['세 번 다 엉뚱한 말을 알려 줬다. {짝}은/는 웃다가 복도로 나갔다. 다행히 {아이}도 같이 웃었다.', '부부+1'],
      late: ['{번} 번은 알려 주는 게 늦었다. 그래도 {아이}이/가 “그거 있잖아요” 하고 알아서 넘어갔다.', '신뢰+1'],
      none: ['나도 같이 떨려서 입만 벌리고 있다가 끝났다. 집에 와서 {아이}이/가 왜 하나도 안 알려 줬냐고 따졌다.'],
    },
    peek: {
      safe: ['끝날 때까지 안 들켰다. 저녁에 잘 봤다고 했더니 {아이}이/가 어디 있었냐면서 놀랐다.', '신뢰+2'],
      once: ['한 번 들켰다. 얼른 기둥에 붙은 종이를 읽는 척했다. {아이}이/가 모르는 척해 줬다.', '신뢰+1'],
      seen: ['{번} 번 들켰다. 나중에는 그냥 {짝}이랑/랑 둘이 손을 흔들었다. {아이}도 포기하고 흔들어 줬다.', '부부+1'],
      wall: ['들킬까 봐 거의 기둥만 보고 왔다. 이럴 줄 알았으면 조금 더 내다볼걸 그랬다.'],
    },
    tears: {
      dry: ['끝까지 안 울었다. 집에 와서 {아이}한테 자랑했더니 안 믿는다. {짝}이/가 진짜라고 말해 줬다.', '신뢰+2'],
      once: ['참는다고 참았는데 한 번 울었다. {아이}이/가 그걸 보고 울지 말라고 했지 않냐고 뭐라고 하길래 하품한 거라고 우겼다.', '신뢰+1'],
      wet: ['노래가 시작되자마자 눈물이 났다. {짝}이랑/랑 둘이 휴지를 다 썼다. {아이}은/는 창피하다면서도 휴지를 더 가져다줬다.', '부부+2'],
      lamp: ['안 울려고 천장만 보느라 {아이} 얼굴을 거의 못 봤다. 나중에 {짝}이/가 찍어 둔 영상으로 봤다.'],
    },
    sit: {
      firm: ['{짝}이/가 끝까지 자리에 앉아 있었다. 소매를 하도 붙잡고 있어서 옷이 늘어났다.', '신뢰+2'],
      once: ['딱 한 번 놓쳤다. {짝}이/가 벌떡 일어나서 “우리 애예요!”라고 했다. 부모가 여섯 명밖에 없어서 아주 잘 들렸다.', '신뢰+1'],
      loose: ['{짝}이/가 {번} 번이나 벌떡 일어났다. 보다 못한 선생님이 우리 자리를 맨 앞으로 옮겨 주셨다. 덕분에 잘 보였다.', '부부+1'],
    },
    three: {
      best: ['셋 다 잘 나왔다. 사진 찍기 싫어하던 {아이}이/가 자기한테도 보내 달라고 했다.', '신뢰+2'],
      me: ['나만 눈을 감았다. 다시 찍자고 했는데 {아이}이/가 그냥 이게 좋다고 했다.', '신뢰+1'],
      mate: ['{짝}만 눈을 감았다. 다시 찍자니까 {아이}이/가 그냥 두라고 했다. “원래 저 표정이잖아.”', '신뢰+1'],
      kid: ['{아이}만 눈을 감았다. 지워 달라고 하는데 아까워서 안 지웠다. 셋이 찍은 사진이 몇 장 없다.', '부부+1'],
      two: ['셋 중에 둘이 눈을 감았다. 그래도 다들 웃고 있어서 그냥 갖고 있기로 했다.', '부부+1'],
      late: ['누르는 걸 놓쳐서 한 장도 못 찍었다. {아이}이/가 괜찮다고, 집에 가서 찍자고 했다.'],
    },
    // 가만히 보기만 하는 부모도 해마다 다른 말을 듣는다.
    still: [
      '사진은 안 찍고 눈으로만 봤다. 옆자리 아버지는 찍느라 제대로 못 봤다고 아쉬워했다.',
      '사진 찍자는 말을 안 하고 보기만 했다. 나올 때 {아이}이/가 먼저 한 장 찍자고 했다.',
      '아무것도 안 하고 끝까지 봤다. 집에 와서 {아이}이/가 “{나} 오늘은 얌전하더라” 했다.',
      '손을 무릎에 올리고 끝까지 봤다. 끝나고 보니 손에 땀이 흥건했다.',
      '소리도 안 지르고 가만히 봤더니 {아이}이/가 화났냐고 물었다. 긴장해서 그런 거라고 했다.',
      '끝까지 앉아서 봤다. 저녁에 {아이}이/가 어디가 좋았냐고 물어서 하나하나 다 말해 줬다.',
    ],
  }
  const outcomeOf = ({ seat, kind }) =>
    outcomes[seat]?.[kind] || [outcomes.still[year(s) % outcomes.still.length], '신뢰+1']
  const crowdLines = {
    open: ['“거기 태블릿 좀 내려 주세요.”', '“안 보여요, 앞에!”', '“배터리 3퍼센트야, 어떡해.”'],
    mid: ['“쟤가 누구 집 애야?”', '“어머, 많이 컸다.”', '“쉿, 시작했어.”'],
    win: ['“와아아아!”', '“쟤 누구야? 너무 잘한다.”'],
    ok: ['“잘한다!”', '“아이고, 예뻐라.”'],
    fail: ['“괜찮아! 괜찮아!”', '“괜찮아, 다시 해!”'],
  }
  const shotNames = {
    best: '인생 사진',
    clear: '한 장 건짐',
    half: '반만 나옴',
    head: '태블릿 찍힘',
    me: '나 눈 감음',
    mate: '{짝} 눈 감음',
    kid: '아이 눈 감음',
    two: '둘이나 눈 감음',
  }
  const shotSound = { best: 'success', clear: 'good', head: 'bad' }
  const yells = {
    relay: ['{이름}아/야!', '뛰어!', '다 왔어!', '더 빨리!'],
    cheer: ['{이름}아/야!', '멋있다!', '이쪽 봐!', '한 번 더!'],
    mic: ['{이름}아/야!', '잘한다!', '목소리 좋다!', '더 크게!'],
  }
  // 중1이 까먹는 말. [아이가 하다 만 말, 맞는 말, 입 모양이 비슷한 엉뚱한 말]
  const prompts = {
    bake: [
      ['빵을 부풀게 하는 건 바로…', '효모', '효자'],
      ['그런데 너무 뜨거우면 효모가…', '죽어요', '졸려요'],
      ['그래서 물은 꼭…', '미지근하게', '미안하게'],
    ],
    map: [
      ['지도에서 위쪽은 언제나…', '북쪽', '부엌'],
      ['그리고 진짜 동네를 작게…', '줄였어요', '졸였어요'],
      ['건널목을 건널 때는 꼭…', '손 들고', '소 들고'],
    ],
    play: [
      ['헬로! 하우\u00a0아…', '유?', '우유?'],
      ['투 비, 오어 낫\u00a0투…', '비!', '비누!'],
      ['굿바이, 마이…', '프렌드!', '프라이팬!'],
    ],
  }
  // 앞사람이 움직이는 길. [초, 비켜난 만큼]. 0 이면 아이를 다 가린다. 거리는 아이 그림 크기를 1로 센다.
  function blockerPath() {
    const side = roll(s, 'yr/side') < 0.5 ? 1 : -1,
      wait = roll(s, 'yr/wait') * 0.25,
      gap = 0.72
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
  // 무대 하나에 부모석 하나. press 누름, lift 뗌, step 흐르는 시간, look 지금 보이는 것, gauge 눈금, end 남은 것.
  // cue 가 'go' 면 지금 누를 때, 'stop' 이면 손을 뗄 때다. c 는 화면 쪽 손잡이.
  const seats = {
    shoot(c) {
      const path = blockerPath(),
        shots = []
      return {
        press(t) {
          if (shots.length > 2) return
          const x = path(t),
            kind = shotKind(x, t)
          shots.push({ t, x, kind })
          c.snap(shots.length - 1, kind)
        },
        // 석 장을 다 쓰면 나머지는 빨리 지나간다.
        rate: () => (shots.length > 2 ? 1.8 : 1),
        look: (t) => ({ x: path(t) }),
        end: () => bestOf(shots, ['best', 'clear', 'half', 'head']) || { kind: 'late', t: 5.3, x: 9 },
      }
    },
    shout(c) {
      const words = yells[c.show.key] || yells.mic
      let power = 0,
        top = 0,
        n = 0,
        heard = 0,
        last = -9
      return {
        press(t) {
          last = t
          power = Math.min(1, power + 0.095)
          top = Math.max(top, power)
          const loud = power > 0.75
          const cry = loud && n % 2 ? '{이름}아/야아아아!' : words[n % words.length]
          c.fly(cry, power, [0.3, 0.42, 0.24, 0.36][n % 4], 0.62)
          n++
          sound('up')
          if (power < 1 || heard) return
          heard = t
          sound('cheer')
          c.say('운동장이 다 돌아봤다.')
        },
        step(dt) {
          power = Math.max(heard ? 0.8 : 0, power - dt * 0.26)
        },
        look: (t) => ({ chin: heard ? t - heard : 0, yell: t - last < 0.3 }),
        gauge: () => ['목청', power, power < 0.45 ? '모기 소리' : power < 0.85 ? '옆 돗자리까지' : '운동장 끝까지'],
        cue: () => 'go',
        end: () => ({ kind: top > 0.98 ? 'loud' : top > 0.45 ? 'half' : n ? 'low' : 'mute', t: 5.2, cry: top }),
      }
    },
    // 신호를 보고 누르는 놀이가 아니라 말을 고르는 놀이다. 틀리면 아이가 믿고 그대로 크게 말한다.
    word(c) {
      const starts = [0.3, 2.3, 4.3],
        WIDE = 1.4,
        list = prompts[c.show.key] || prompts.bake,
        got = [],
        sides = starts.map((_, i) => +(roll(s, 'yr/word/' + i) < 0.5))
      let on = -1,
        doneAt = -9,
        cry = ''
      const asking = () => on >= 0 && !got[on]
      function answer(kind, word, t) {
        got[on] = kind
        doneAt = t
        c.line(list[on][0], word, kind)
        c.words()
        if (kind === 'good') return sound('good')
        sound(kind === 'wrong' ? 'bad' : 'tap')
        if (kind !== 'wrong') return
        cry ||= word
        later(260, () => {
          sound('cheer')
          c.fly('푸하하', 0.5, 0.1, 0.8)
          c.fly('하하하', 0.5, 0.9, 0.86)
        })
      }
      return {
        press(t, side) {
          if (!asking() || side < 0) return
          const right = side === sides[on],
            word = list[on][right ? 1 : 2]
          answer(right ? 'good' : 'wrong', word, t)
        },
        step(dt, t) {
          const i = starts.findLastIndex((at) => t >= at)
          if (i !== on) {
            on = i
            c.line(list[i][0])
            c.words(sides[i] ? [list[i][2], list[i][1]] : [list[i][1], list[i][2]])
            sound('pop')
          } else if (asking() && t > starts[i] + WIDE) answer('late', '그거 있잖아요', t)
        },
        // 읽고 고르는 동안은 무대도 천천히 간다.
        rate: () => (asking() ? 0.6 : 1.2),
        // 엉뚱한 말도 아이는 맞는 줄 알고 씩씩하게 한다.
        look: (t) => ({
          ask: asking(),
          since: t - starts[Math.max(0, on)],
          mood: asking() || t - doneAt > 1.5 ? '' : got[on] === 'late' ? 'quiet' : 'cheer',
          talk: !asking() && t - doneAt < 0.6 && got[on] !== 'late',
        }),
        gauge: () => ['입 모양', starts.map((_, i) => (got[i] === 'good' ? 'good' : got[i] ? 'miss' : ''))],
        end() {
          const n = (kind) => got.filter((x) => x === kind).length,
            wrong = n('wrong'),
            late = 3 - n('good') - wrong
          return {
            kind: wrong > 2 ? 'joke' : wrong ? 'wrong' : late > 2 ? 'none' : late ? 'late' : 'all',
            n: wrong || late,
            t: 5.2,
            mood: 'cheer',
            cry,
          }
        },
      }
    },
    peek(c) {
      const turns = spread([1.7, 3.4, 5.2], 'turn', 0.4),
        WIDE = 0.8,
        WARN = 0.4
      let out = 0,
        want = 0,
        seen = 0,
        caught = 0,
        by = -1,
        madAt = -9
      const now = (t) => turns.findIndex((at) => t >= at && t < at + WIDE),
        soon = (t) => turns.some((at) => t >= at - WARN && t < at)
      return {
        press: () => (want = 1),
        lift: () => (want = 0),
        step(dt, t) {
          out += (want - out) * Math.min(1, dt * 10)
          const i = now(t)
          if (i < 0) seen += out > 0.6 ? dt : 0
          else if (out > 0.4 && t > turns[i] + 0.12 && by !== i) {
            by = i
            caught++
            madAt = t
            sound('bad')
            c.say(['“…아는 척하지 말랬지.”', '“{나}, 다 보여.”', '“…안녕.”'][caught - 1])
          }
        },
        look: (t) => ({ out, look: now(t) >= 0, warn: soon(t), mad: t - madAt < 0.9 && caught < 3 }),
        gauge: () => ['들킴', turns.map((_, i) => (i < caught ? 'miss' : '')), `${seen.toFixed(1)}초 봤다`],
        cue: (t) => (now(t) >= 0 || soon(t) ? 'stop' : 'go'),
        end: () => ({
          kind: caught > 1 ? 'seen' : caught ? 'once' : seen < 1 ? 'wall' : 'safe',
          n: caught,
          t: 5.2,
          out: caught || seen >= 1 ? 1 : 0.12,
          look: caught > 0,
          mad: caught === 1,
        }),
      }
    },
    tears(c) {
      let tear = 0.1,
        up = 0,
        want = 0,
        seen = 0,
        spilled = 0,
        drop = 9
      return {
        press: () => (want = 1),
        lift: () => (want = 0),
        step(dt, t) {
          up += (want - up) * Math.min(1, dt * 8)
          drop += dt
          if (up < 0.4) seen += dt
          tear = Math.max(0, tear + dt * (up > 0.5 ? -0.95 : t > CRISIS[0] ? 0.52 : 0.33))
          if (tear < 1) return
          tear = 0.5
          drop = 0
          sound('heart')
          c.say(['“하품이야, 하품.”', '“눈에 뭐가 들어갔어.”', '“…그래, 운다.”'][Math.min(2, spilled++)])
        },
        look: () => ({ up, tear, drop }),
        gauge: () => ['눈물', tear, tear > 0.72 ? '넘친다, 천장!' : up > 0.5 ? '전등 세는 중' : '아직 괜찮다'],
        cue: () => (up > 0.5 ? (tear < 0.15 ? 'stop' : '') : tear > 0.72 ? 'go' : ''),
        end: () => ({
          kind: seen < 2.6 ? 'lamp' : spilled > 1 ? 'wet' : spilled ? 'once' : 'dry',
          t: 5.2,
          up: seen < 2.6 ? 0.9 : 0,
          tear: spilled > 1 ? 0.92 : spilled ? 0.5 : 0,
          drop: spilled ? 0.35 : 9,
        }),
      }
    },
    sit(c) {
      const ups = spread([0.9, 2.1, 3.3, 4.45, 5.55], 'up', 0.3),
        fake = 1 + Math.floor(roll(s, 'yr/fake') * 3),
        held = []
      let lost = 0,
        last = -9,
        from = 0,
        madAt = -9
      // 엉덩이만 들썩이고 마는 때가 한 번 있다.
      const rise = (t) => {
        const i = ups.findIndex((at) => t >= at && t < at + 1.4)
        if (i < 0) return [-1, 0]
        const k = t - ups[i],
          full = k < 0.62 ? (k / 0.62) ** 0.8 : k < 1.05 ? 1 : 1 - (k - 1.05) / 0.35
        if (held[i] > 0) return [i, Math.max(0, from * (1 - (t - held[i]) / 0.16))]
        return [i, full * (i === fake ? 0.24 : 1)]
      }
      return {
        press(t) {
          if (t - last < 0.42) return
          last = t
          const [i, high] = rise(t)
          if (i >= 0 && i !== fake && held[i] == null && high > 0.1) {
            held[i] = t
            from = high
            sound('stamp')
            c.fly('꾹!', 0.45, 0.14, 0.96)
          } else if (!(held[i] > 0)) {
            sound('pop')
            c.say('“나 안 일어났어.”')
          }
        },
        step(dt, t) {
          const [i] = rise(t)
          if (i < 0 || i === fake || held[i] != null || t < ups[i] + 0.72) return
          held[i] = 0
          lost++
          madAt = t
          sound('alert')
          c.say(['“우리 애예요!”', '“저기, 쟤가 우리 애!”', '“여기야, 여기!”'][(lost - 1) % 3])
        },
        look: (t) => ({ rise: rise(t)[1], mad: t - madAt < 0.8, grab: t - Math.max(...held.filter(Boolean), -9) }),
        gauge: () => ['놓침', [0, 1, 2].map((i) => (i < lost ? 'miss' : ''))],
        cue(t) {
          const [i, high] = rise(t)
          return i >= 0 && i !== fake && held[i] == null && high > 0.1 ? 'go' : ''
        },
        end: () => ({
          kind: lost > 1 ? 'loose' : lost ? 'once' : 'firm',
          n: lost,
          t: 5.2,
          rise: lost > 1 ? 1 : lost ? 0.5 : 0.06,
          mad: lost > 0,
        }),
      }
    },
    three(c) {
      const wide = spread([1.4, 3.1, 4.95], 'wide', 0.4).map((at, i) => [at, at + (i > 1 ? 0.85 : 0.66)]),
        shots = []
      // 0.45초마다 누군가는 눈을 감는다. 셋 다 뜨는 때가 세 번 온다. 차례는 나, 짝, 아이.
      const shut = (t) => {
        if (wide.some(([a, b]) => t > a && t < b)) return [0, 0, 0]
        const n = Math.floor(t / 0.45),
          who = (n + Math.floor(roll(s, 'yr/shut') * 3)) % 3,
          too = roll(s, 'yr/shut2/' + n) < 0.4 ? (who + 1) % 3 : who
        return [0, 1, 2].map((k) => +(k === who || k === too))
      }
      return {
        press(t) {
          if (shots.length > 2) return
          const eyes = shut(t),
            n = eyes[0] + eyes[1] + eyes[2],
            kind = n > 1 ? 'two' : eyes[2] ? 'kid' : eyes[1] ? 'mate' : eyes[0] ? 'me' : 'best'
          shots.push({ t, eyes, kind })
          // 사진에는 네모가 안 찍힌다.
          paints.three(c.lens.getContext('2d'), t, { eyes }, c.show)
          c.snap(shots.length - 1, kind)
        },
        rate: () => (shots.length > 2 ? 1.8 : 1),
        look: (t) => ({ eyes: shut(t), boxes: true }),
        end: () => bestOf(shots, ['best', 'kid', 'me', 'mate', 'two']) || { kind: 'late', t: 5.2, eyes: [0, 0, 0] },
      }
    },
  }
  const bestOf = (shots, order) => [...shots].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0]
  // 스페이스와 엔터도 손가락과 똑같이 눌렸다 떼어진다.
  let grip = null

  function seatView(item, day) {
    const fall = fallOf(day),
      show = { ...item.show, loud: '', mood: '', few: fall.few },
      tall = narrow(),
      film = ['shoot', 'three'].includes(fall.seat),
      pair = fall.seat === 'word'
    enter('show', { place: setOf().place, who: 'none' })
    write(
      `<div class="yr-cam ${film ? 'yr-phone' : 'yr-seat'}" data-seat="${fall.seat}" data-skin="${setOf().skin}" data-phase="wait"` +
        ` aria-live="off"><div class="yr-view">` +
        `<canvas class="yr-lens" width="${tall ? 720 : 960}" height="${tall ? 1008 : 540}" role="img" ` +
        `aria-label="${tell(s, '무대에 선 {아이}')}"></canvas>` +
        '<i class="yr-wing"></i><i class="yr-wing"></i><i class="yr-flash"></i>' +
        '<div class="yr-hud"><span class="yr-beat"><i></i><b>86</b><small>내 심장</small></span>' +
        '<span class="yr-clock"><i></i></span><span class="yr-gauge"></span></div><p class="yr-say"></p>' +
        `<p class="yr-tip"><small>${tell(s, fall.tip[0])}</small><b>${tell(s, fall.tip[1])}</b><i>누르면 시작해요</i></p>` +
        (pair ? '<p class="yr-gap"></p>' : '') +
        '</div>' +
        '<div class="yr-keys">' +
        (film
          ? `<div class="yr-shots">${'<span><canvas width="132" height="132"></canvas><b></b></span>'.repeat(3)}</div>`
          : '') +
        `<button type="button" class="yr-hit"><b>${fall.hit}</b></button>`.repeat(pair ? 2 : 1) +
        `${btn(film ? '폰 내리고<br>그냥 보기' : '가만히 보기', watch, 'yr-skip')}</div></div>`,
    )
    music('wait')
    const root = $('paper').firstElementChild,
      find = (q) => root.querySelector(q),
      lens = find('.yr-lens'),
      g = lens.getContext('2d'),
      hits = [...root.querySelectorAll('.yr-hit')],
      hit = hits[0],
      mine = visit,
      left = new AbortController(),
      signal = left.signal
    let phase = 'wait',
      t = -6,
      last = 0,
      rest = 0,
      clock = 0,
      beatAt = -1,
      clapAt = -9,
      watched = false,
      held = false,
      said = 0,
      flying = []
    const again = (node, name) => {
      node.classList.remove(name)
      void node.offsetWidth
      node.classList.add(name)
    }
    const c = {
      show,
      lens,
      say(text) {
        const bubble = find('.yr-say')
        bubble.textContent = tell(s, text)
        again(bubble, 'yr-now')
      },
      // 아이가 하는 말. 막힌 자리는 빈칸으로 두었다가 고른 말로 채운다.
      line(text, word = '', kind = '') {
        const bubble = find('.yr-gap'),
          cut = text.lastIndexOf(' ') + 1
        bubble.dataset.kind = kind
        // 빈칸이 바로 앞말과 떨어져 줄이 바뀌면 읽다가 걸린다.
        bubble.innerHTML = `“${text.slice(0, cut)}<span>${text.slice(cut)} <b>${word || '&nbsp;'}</b>”</span>`
        again(bubble, 'yr-now')
      },
      // 두 단추에 적히는 말. 비우면 다음 말을 기다린다.
      words(pair) {
        root.dataset.ask = pair ? '1' : ''
        hits.forEach((n, i) => (n.firstChild.textContent = pair ? pair[i] : '…'))
      },
      // 내 자리에서 무대 쪽으로 날아가는 글자. power 가 클수록 크고 멀리 간다.
      fly(text, power, x = 0.36 + Math.random() * 0.28, y = 0.92) {
        flying.push({
          text: tell(s, text),
          at: clock,
          life: 0.75,
          x,
          y,
          up: 0.2 + power * 0.42,
          size: 0.055 + power * 0.07,
        })
      },
      snap(n, kind) {
        const slot = find('.yr-shots').children[n]
        const [x, y, w, h] = fall.seat === 'three' ? together(lens) : square(lens),
          tall = (132 * h) / w
        slot.firstChild.getContext('2d').drawImage(lens, x, y, w, h, 0, (132 - tall) / 2, 132, tall)
        slot.dataset.kind = kind
        slot.lastChild.textContent = tell(s, fall.seat === 'three' && kind === 'best' ? '셋 다!' : shotNames[kind])
        again(root, 'yr-snapped')
        sound('tick')
        setTimeout(() => sound(shotSound[kind] || 'pop'), 110)
      },
    }
    const play = seats[fall.seat](c)
    const lines = fall.seat === 'shoot' ? ['open', 'mid'] : []
    function to(next) {
      phase = root.dataset.phase = next
      rest = 0
    }
    // side 는 두 단추 가운데 어느 쪽인지. 단추가 아닌 데를 눌렀으면 -1.
    function press(side = -1) {
      held = true
      // 첫 손길은 시작 신호로만 쓴다.
      if (phase === 'wait') t = Math.max(t, -0.35)
      else if (phase === 'open' && !watched) play.press(t, side)
      else if (phase === 'hush' && rest > 0.8) clap()
      else if (phase === 'clap') clapAt = clock
    }
    function lift() {
      held = false
      if (phase === 'open' && !watched) play.lift?.(t)
    }
    function watch() {
      if (phase !== 'wait' && phase !== 'open') return
      watched = root.dataset.idle = true
      t = Math.max(t, -0.35)
    }
    function finish() {
      const end = watched ? { kind: 'eyes', t: 5.3, x: 9 } : play.end(),
        [, gain] = outcomeOf((item.show.shot = { seat: fall.seat, ...end }))
      if (gain) item.show.moved = joined(item.show.moved, applyEffects(s, gain))
      save()
      flying = []
      to('hush')
      find('.yr-tip').innerHTML = `<b>${tell(s, fall.hush)}</b>`
      hit.innerHTML = `<b>${fall.clap || '내가 먼저 박수 치기'}</b>`
      root.dataset.cue = ''
    }
    // 첫 박수는 부모가 친다. 그다음에야 객석이 따라오고 결과가 들린다.
    function clap(late) {
      to('clap')
      clapAt = clock
      sound('knock')
      c.fly('짝!', 0.45, tall ? 0.5 : 0.27, tall ? 0.72 : 0.62)
      if (late) c.say('옆 사람이 먼저 손뼉을 쳤다.')
      const many = { win: 11, ok: 7, fail: 4 }[show.grade] || 7
      later(620, () => {
        show.loud = show.grade
        sound((bows[show.grade] || bows.ok).noise)
        c.say(pick(crowdLines[show.grade] || crowdLines.ok, 'cry'))
      })
      for (let i = 0; i < many; i++)
        later(640 + i * 105, () => {
          sound('tick')
          // 우리 얼굴과 아이 얼굴을 비켜 오른쪽 객석에서 올라온다.
          c.fly('짝', Math.random() * 0.3, 0.62 + Math.random() * 0.34, tall ? 0.7 : 0.96)
        })
    }
    function hud(now) {
      const at = Math.max(0, t),
        tense = phase === 'open' && at > CRISIS[0] && at < CRISIS[1]
      // 심장은 위기까지 빨라졌다가 풀리고, 아무도 박수를 안 치는 동안 다시 뛴다.
      const bpm = Math.round(
        phase === 'hush' ? 112 + rest * 5 : 84 + at * 3 + Math.max(0, 1 - Math.abs(at - 4.4) / 2.4) * 34,
      )
      if (Math.floor(now / 120) === beatAt) return
      beatAt = Math.floor(now / 120)
      find('.yr-beat b').textContent = bpm
      root.style.setProperty('--beat', (60 / bpm).toFixed(2) + 's')
      if (tense && !root.dataset.tense) sound('heart')
      root.dataset.tense = tense ? '1' : ''
      find('.yr-clock i').style.transform = `scaleX(${Math.max(0, 1 - at / SHOW)})`
      if (phase === 'open' && !watched && !pair) {
        const cue = play.cue?.(t) || ''
        if (root.dataset.cue !== cue) root.dataset.cue = cue
        const label = cue === 'stop' ? (fall.seat === 'peek' ? '손 떼기!' : '이제 손 떼기') : fall.hit
        if (hit.firstChild.textContent !== label) hit.firstChild.textContent = label
      }
      const gauge = play.gauge?.()
      if (gauge) dial(find('.yr-gauge'), gauge)
      if (phase === 'open' && said < lines.length && t > [0.4, 2.6][said])
        c.say(pick(crowdLines[lines[said]], 'say/' + said++))
    }
    function draw() {
      const at = Math.max(0, t)
      const words = () => flying.forEach((f) => flyText(g, f, (clock - f.at) / f.life))
      flying = flying.filter((f) => clock - f.at < f.life)
      if (phase === 'wait' || phase === 'open') {
        if (watched) quietly(g, at, show)
        else paints[fall.seat](g, at, { ...play.look(at), behind: words }, show)
        if (watched || fall.seat !== 'shout') words()
      } else {
        // 끝나고 꾸벅 인사한다. 박수가 터지면 아이가 뛰어오르고 객석의 우리도 따라 웃는다.
        const quiet = phase === 'hush',
          act = acts[show.key] || acts.song,
          bend = quiet && !still() ? Math.sin(Math.min(1, Math.max(0, rest - 0.25)) * Math.PI) : 0,
          glad = !quiet && rest > 0.6 && show.grade !== 'fail' && !heavy(),
          pose = glad ? 'hop' : act.sit ? (bend > 0.2 ? 'nod' : 'desk') : 'up'
        stagePic(g, at, show, { pose, mood: glad ? 'cheer' : 'kids', squat: bend, dark: quiet, face: [] })
        crowd(g, clock, show.loud, show.few)
        if (fall.seat === 'peek') pillar(g, clock, 1)
        const mine = quiet || rest < 0.6 ? 'watch' : { win: 'cry', ok: 'smile' }[show.grade] || 'sorry',
          me = ours(g, mine, mine, quiet ? 0 : Math.min(1, rest * 4) * lens.height * 0.05)
        if (!quiet) myHands(g, clock - clapAt, me)
        words()
      }
    }
    function frame(now) {
      if (mine !== visit || $('book').dataset.view !== 'yr-show') {
        left.abort()
        grip = null
        return
      }
      // 느린 기계에서도 무대는 제시간에 끝난다. 다른 창에 갔다 온 시간만 잘라 낸다.
      const dt = last ? Math.min(0.2, (now - last) / 1000) : 0
      last = now
      if (!$('pop').open && !document.hidden) {
        clock += dt
        if (phase === 'wait' || phase === 'open') {
          t += dt * (watched ? 2.4 : phase === 'open' ? play.rate?.() || 1 : 1)
          if (t >= 0 && phase === 'wait') {
            to('open')
            sound('whoosh')
            if (held && play.lift) play.press(0, -1)
          }
          if (phase === 'open' && !watched) play.step?.(dt, t)
          if (t >= SHOW) finish()
        } else {
          rest += dt
          root.dataset.ready = rest > 0.8 ? '1' : ''
          if (phase === 'hush' && rest > 7) clap(true)
          if (phase === 'clap' && clock - clapAt > 0.28 && rest < 1.7) clapAt = clock
          if (phase === 'clap' && rest > 2.1) {
            to('shut')
            sound('whoosh')
            later(still() ? 0 : 520, () => bowView(item, day))
          }
        }
        draw()
        hud(now)
      }
      requestAnimationFrame(frame)
    }
    // 눌리는 순간에 듣는다. 손가락을 뗄 때까지 기다리면 한 박자씩 늦는다.
    let touched = -9999
    root.addEventListener('pointerdown', (e) => {
      if (e.button || !e.target.closest('.yr-hit, .yr-view')) return
      e.preventDefault()
      touched = performance.now()
      press(hits.indexOf(e.target.closest('.yr-hit')))
    })
    for (const name of ['pointerup', 'pointercancel', 'blur']) addEventListener(name, lift, { signal })
    root.addEventListener('contextmenu', (e) => e.preventDefault())
    // 화면 읽어 주는 도구는 누름 없이 click 만 보낸다.
    hits.forEach((n, side) =>
      n.addEventListener('click', () => {
        if (performance.now() - touched < 900) return
        press(side)
        later(700, lift)
      }),
    )
    grip = (down, side = hits.indexOf(document.activeElement)) => {
      touched = performance.now()
      down ? press(side) : lift()
    }
    hit.focus({ preventScroll: true })
    requestAnimationFrame(frame)
  }
  // 눈금. 값이 숫자면 막대, 줄이면 칸이다.
  function dial(box, [name, value, word = '']) {
    const pips = Array.isArray(value)
    box.dataset.kind = pips ? 'pips' : 'bar'
    if (!box.firstChild)
      box.innerHTML =
        `<small>${name}</small>` +
        (pips ? value.map(() => '<i class="yr-pip"></i>').join('') : '<i class="yr-bar"><b></b></i>') +
        '<em></em>'
    if (pips) box.querySelectorAll('.yr-pip').forEach((n, i) => (n.dataset.v = value[i]))
    else box.querySelector('b').style.transform = `scaleX(${Math.min(1, value).toFixed(2)})`
    if (box.lastChild.textContent !== word) box.lastChild.textContent = word
  }
  // 같은 수치가 두 번 움직였으면 한 칩으로 합친다.
  function joined(a, b) {
    const all = new Map(a)
    for (const [k, d] of b || []) all.set(k, round((all.get(k) || 0) + d))
    return [...all]
  }

  // ── 부모석에서 보이는 것 ──────────────────────────────
  // 결과 화면의 사진도 이 함수로 다시 그리므로 저장에는 숫자 몇 개만 남는다.
  const DOT = 3
  const within = (v, a, b) => Math.max(a, Math.min(b, v))
  // 해마다 다른 곳에 선다. at 은 배경에서 볼 곳 [가운데 x, 높이], kid 는 아이가 선 자리 [x, 바닥]이고, 배경 그림의
  // 너비와 높이를 1로 센다. low 는 그 바닥이 화면 어디쯤에 오는지, dim 은 둘레를 덮는 어둠, pit 은 객석 쪽 바닥색이다.
  // bust 는 실험대 뒤에 서는 해라 윗몸만 크게, pan 은 달리기를 따라 옆으로 움직이는 폭, hide 는 기둥이 가리는 폭이다.
  const sets = {
    2: {
      place: 'hall',
      skin: 'curtain',
      at: [0.5, 0.8],
      kid: [0.55, 0.672],
      dim: 0.5,
      pit: '#1d1638',
      sign: ['학예회', 0.31, 0.27],
    },
    3: {
      place: 'field',
      skin: 'field',
      at: [0.44, 0.76],
      kid: [0.52, 0.85],
      pan: 0.16,
      dim: 0.1,
      pit: '#5b4660',
    },
    4: {
      place: 'classroom',
      skin: 'door',
      at: [0.7, 0.62],
      kid: [0.79, 0.7],
      low: 0.92,
      dim: 0.24,
      pit: '#3a2a48',
    },
    5: {
      place: 'works:4',
      skin: 'curtain',
      at: [0.6, 0.78],
      kid: [0.66, 0.69],
      hide: 0.17,
      dim: 0.36,
      pit: '#150f2c',
    },
    6: {
      place: 'gym',
      skin: 'curtain',
      at: [0.7, 0.6],
      kid: [0.73, 0.54],
      dim: 0.42,
      pit: '#221838',
      sign: ['합창 대회', 0.74, 0.16],
    },
    7: {
      place: 'lab',
      skin: 'door',
      at: [0.45, 0.84],
      kid: [0.38, 0.7],
      low: 0.68,
      bust: true,
      dim: 0.2,
      pit: '#33284c',
    },
    8: {
      place: 'hallway',
      skin: 'door',
      at: [0.42, 0.8],
      kid: [0.47, 0.83],
      dim: 0.24,
      pit: '#33284c',
    },
  }
  const setOf = () => sets[year(s)] || sets[2]
  // 배경의 어디를 얼마나 크게 볼지. 세워 든 휴대폰에서는 위가 무대, 아래가 객석이다.
  function camera({ width: w, height: h }, t = 0) {
    const set = setOf(),
      calmly = still(),
      tall = h > w,
      deep = tall ? h * 0.64 : h,
      // 납작한 사진에서는 배경 너비를 넘지 않게 그만큼 당겨 본다.
      near = calmly ? 1 : 1 + Math.min(1, t / SHOW) * 0.06,
      high = Math.min(set.at[1] * (tall ? 0.92 : 1), (deep * 16) / 9 / w) / near,
      wide = (high * w * 9) / 16 / deep,
      pan = calmly ? 0 : (set.pan || 0) * (Math.min(1, t / POSE[0]) - 0.5),
      left = within((tall ? set.kid[0] : set.at[0]) + pan - wide / 2, 0, 1 - wide),
      // 위쪽에 눈금이 두 줄 놓이는 휴대폰에서는 아이를 조금 낮춰 세운다.
      top = within(set.kid[1] - high * ((set.low || 0.83) + (tall ? 0.07 : 0)), 0, 1 - high)
    const x = (v) => ((v - left) / wide) * w,
      y = (v) => ((v - top) / high) * deep
    return { tall, deep, left, top, wide, high, pan, x, y }
  }
  // 화면에서 아이가 선 자리. size 는 아이 그림 한 칸의 크기, face 는 얼굴 가운데의 높이다.
  function kidAt(canvas, t = 0) {
    const { bust, kid } = setOf(),
      cam = camera(canvas, t),
      size = Math.min(cam.deep * (bust ? 0.6 : 0.86), canvas.width * 0.78),
      floor = cam.y(kid[1]),
      // 반짝임이 얼굴을 덮지 않고 둘러설 만큼의 크기
      halo = size * (bust ? 1.7 : 1)
    return { cam, x: cam.x(kid[0] + cam.pan), floor, size, halo, face: floor - size * 0.55 }
  }
  // 찰칵 하고 남는 네모. 아이가 가운데 온다.
  const square = (lens) => {
    const { x, floor, size } = kidAt(lens)
    return [x - size * 0.42, floor - size * 0.8, size * 0.84, size * 0.84]
  }
  // 셋이 찍은 사진은 옆으로 길게 다 들어가야 한다.
  const together = ({ width: w, height: h }) => {
    const wide = Math.min(w, h * 1.7),
      tall = Math.min(h, wide)
    return [(w - wide) / 2, h - tall, wide, tall]
  }
  function shotKind(x, t) {
    const cover = within((0.57 - Math.abs(x)) / 0.42, 0, 1)
    if (cover > 0.6) return 'head'
    if (cover > 0.12) return 'half'
    return t > POSE[0] && t < POSE[1] + 0.2 ? 'best' : 'clear'
  }
  const paints = {
    shoot(g, t, { x }, show) {
      stagePic(g, t, show, { face: [] })
      crowd(g, t, show.loud, show.few)
      tablet(g, t, x, show)
    },
    shout(g, t, { chin, cry, yell, behind }, show) {
      const { width: w, height: h } = g.canvas
      // 다 들린 순간, 손은 안 흔들고 턱만 한 번 든다. 외침은 아이 뒤로 지나간다.
      stagePic(g, t, show, { behind, lift: chin > 0 && chin < 0.5 ? Math.sin(chin * 6.28) * 34 : 0 })
      crowd(g, t, show.loud, show.few)
      ours(g, yell || cry ? 'call' : 'smile', 'smile')
      if (cry) {
        const big = cry > 0.98,
          size = Math.min(h, w * 0.9) * (big ? 0.12 : 0.09)
        inkText(g, tell(s, big ? '{이름}아/야아아아!' : '{이름}아/야!'), w * 0.46, h * 0.16, size)
      }
    },
    word(g, t, { ask, since = 9, mood, talk, cry }, show) {
      const { width: w, height: h } = g.canvas,
        { cam, x, size } = kidAt(g.canvas, t)
      // 말이 막히면 몸을 돌려 뒤에 선 나를 찾는다.
      const face = ask ? ['uneasy', since / 0.2, true] : mood ? [mood, 1] : cry ? ['cheer', 1] : []
      stagePic(g, t, show, { flip: ask, face })
      crowd(g, t, show.loud, show.few)
      const mate = ask || mood === 'quiet' ? 'watch' : 'smile'
      ours(g, talk ? 'call' : mate, mate)
      if (ask) inkText(g, '…?', x - size * 0.3, cam.deep * (cam.tall ? 0.4 : 0.3), size * 0.16)
      if (cry) inkText(g, `“${cry}”`, w / 2, h * 0.17, h * 0.1)
    },
    peek(g, t, { out, look, warn, mad }, show) {
      const kid = kidAt(g.canvas, t)
      stagePic(g, t, show, { flip: look, face: mad ? ['sulky', 1, true] : [] })
      crowd(g, t, show.loud, show.few)
      pillar(g, t, out)
      // 기둥 뒤에 있어도 언제 다시 내다봐도 되는지는 보여야 한다.
      if (look || warn)
        inkText(g, look ? '!' : '…?', kid.x + kid.size * 0.24, kid.floor - kid.size * 0.72, kid.size * 0.2)
    },
    tears(g, t, { up, tear, drop }, show) {
      const { width: w, height: h } = g.canvas
      g.save()
      g.translate(0, Math.round(up * h))
      if (up > 0.02) ceiling(g, t)
      stagePic(g, t, show)
      crowd(g, t, show.loud, show.few)
      ours(g, '', t > CRISIS[0] ? 'cry' : 'smile')
      g.restore()
      if (tear > 0.02) water(g, t, tear)
      if (drop < 1) stampDots(g, floats.sweat, w * 0.8, h * (0.2 + drop * 0.7), Math.round(h / 60))
    },
    sit(g, t, { rise, mad, grab = 9 }, show) {
      const { width: w, height: h } = g.canvas,
        size = Math.min(h * 0.8, w * 0.8),
        x = w > h ? w * 0.01 : -size * 0.14,
        y = h - size * (0.3 + rise * 0.56)
      stagePic(g, t, show, { mood: mad ? 'startled' : '', flip: mad })
      crowd(g, t, show.loud, show.few)
      drawSprite(g, ...looksOf(mad ? 'call' : 'smile', false), x, y, size)
      if (rise > 0.3) phoneUp(g, x + size * 0.93, y + size * 0.42, size * 0.3)
      // 어깨를 꾹 누르는 내 손
      if (grab < 0.5) myHand(g, x + size * 0.66, h - size * 0.3, size / 32, 1, -0.7)
    },
    three(g, t, { eyes, boxes }, show) {
      const { width: w, height: h } = g.canvas,
        size = Math.min(h * 0.66, w * 0.56),
        y = h - size * 0.86,
        // 좁은 화면에서는 어깨를 화면 밖으로 밀어 가운데 아이 얼굴을 비워 둔다.
        edge = w > h ? w * 0.02 : -size * 0.17,
        big = Math.min(w * 0.86, h * 0.68),
        [kx, ky] = [(w - big) / 2, h * 0.93 - big]
      setting(g, t, show, 0.3)
      drawFlair(g, t, show.flair, { x: w / 2, size: big, floor: h * 0.93 })
      // 사진을 찍을 때는 놀라지 않는다. 눈을 감긴 그림도 웃는 얼굴 두 장에만 있다.
      drawKid(g, t < CRISIS[1] ? 'kids' : 'cheer', kx, ky, big, { shut: eyes[2] })
      drawSprite(g, 'family', parentNo(true), edge, y, size, { shut: eyes[0] })
      drawSprite(g, 'family', parentNo(false), w - edge - size, y, size, { shut: eyes[1], flip: true })
      if (!boxes) return
      frameMarks(g, eyes.some(Boolean) ? '#fffdf3' : '#8ff0b8')
      faceBox(g, kx + big * 0.39, ky + big * 0.24, big * 0.4, eyes[2])
      faceBox(g, edge + size * 0.42, y + size * 0.26, size * 0.4, eyes[0])
      faceBox(g, w - edge - size * 0.82, y + size * 0.26, size * 0.4, eyes[1])
    },
  }
  // 윗몸을 크게 그리는 고등학생의 얼굴. 시무룩한 그림은 집에서 입는 옷이라 교복 입은 얼굴만 쓴다.
  function moodAt(t, { grade }) {
    if (t > CRISIS[0] && t < CRISIS[1] && grade !== 'win') return 'startled'
    return t < CRISIS[1] || (grade === 'fail' && t < POSE[1]) ? 'kids' : 'cheer'
  }
  // 온몸 그림의 몸짓. up 은 두 팔 들고 서기, hop 은 뛰어오르기, desk 는 책상 앞, nod 는 고개 숙이기, down 은 웅크리기다.
  function poseAt(t, { grade }, act) {
    const work = act.sit ? 'desk' : act.run ? 'hop' : 'up'
    if (t < CRISIS[0]) return work
    if (grade === 'fail' && t < POSE[1]) return act.sit && !act.fall ? 'nod' : 'down'
    return t < POSE[0] || heavy() ? work : 'hop'
  }
  // 크게 끼워 넣는 얼굴. [표정, 얼마나 열렸는지]
  function faceAt(t, { grade }) {
    if (t < POSE[0]) return grade === 'win' ? [] : ['startled', (t - CRISIS[0]) / 0.16]
    return [grade === 'fail' ? 'uneasy' : 'cheer', Math.min((t - POSE[0]) / 0.16, (POSE[1] + 0.3 - t) / 0.16)]
  }
  // 그해의 무대. 배경과 걸린 글씨, 뒤에 선 것까지 그리고 아이 둘레만 환하게 남긴다.
  function setting(g, t, show, dim) {
    const { width: w, height: h } = g.canvas,
      kid = kidAt(g.canvas, t),
      { cam } = kid,
      place = $('stage'),
      { pit, sign: hung } = setOf()
    g.imageSmoothingEnabled = false
    g.fillStyle = pit
    g.fillRect(0, 0, w, h)
    g.drawImage(
      place,
      ...[cam.left * place.width, cam.top * place.height, cam.wide * place.width, cam.high * place.height],
      ...[0, 0, w, cam.deep],
    )
    ;(acts[show.key] || acts.song).back?.(g, kid, t, show)
    const { x, face, size } = kid,
      light = g.createRadialGradient(x, face, size * 0.2, x, face, Math.max(w, cam.deep) * 0.72)
    light.addColorStop(0, 'rgba(255,226,160,.2)')
    light.addColorStop(0.4, `rgba(60,34,80,${dim * 0.2})`)
    light.addColorStop(1, `rgba(20,14,40,${dim})`)
    g.fillStyle = light
    g.fillRect(0, 0, w, cam.deep)
    // 세워 든 휴대폰에서는 눈금이 놓이는 자리라 걸지 않는다.
    const hang = (acts[show.key] || acts.song).sign || hung || [],
      [text, bx, by, cloth = '#fff6e4', col = '#a83a33'] = hang
    if (text && !cam.tall && !show.plain) banner(g, text, cam.x(bx), cam.y(by), cam.deep * 0.075, cloth, col)
    return kid
  }
  // 무대 위의 아이까지 그린다. 부모석마다 그 위에 덧그린다. face 는 [표정, 열린 정도, 뒤집기]이고 비우면 때를 보고 고른다.
  function stagePic(g, t, show, look = {}) {
    let { pose, mood, face, flip = false, lift = 0, squat = 0, dark = false, behind } = look
    const { width: w, height: h } = g.canvas,
      { grade, flair } = show,
      { bust, dim, pit } = setOf(),
      act = acts[show.key] || acts.song,
      calmly = still(),
      tense = dark || (t > CRISIS[0] && t < CRISIS[1]),
      kid = setting(g, t, show, tense ? 0.88 : dim),
      { cam, x, floor, size } = kid
    if (!tense) drawFlair(g, t, flair, kid)
    behind?.()
    face ||= dark || bust ? [] : faceAt(t, show)
    if (face[0] && face[1] > 0) cutIn(g, t, kid, face[0], calmly ? 1 : Math.min(1, face[1]), face[2])
    pose ||= poseAt(t, show, act)
    const beat = calmly || tense ? 0 : Math.abs(Math.sin(t * (act.run ? 8 : pose === 'hop' ? 4.4 : 5))),
      up = lift + beat * size * ({ hop: 0.07, up: 0.016, desk: 0.008 }[pose] || 0)
    if (bust)
      drawKid(g, mood || moodAt(t, show), x - size / 2, floor - size - lift - beat * 6, size, { flip })
    const low = pose === 'down'
    if (low) act.front?.(g, kid, t, show, 0)
    if (!bust) {
      body(g, pose, low && act.sit ? { ...kid, x: x - size * 0.12 } : kid, { flip, lift: up, squat })
      if (!low) act.hold?.(g, kid, t, pose === 'hop' ? up : -size * 0.025, flip)
    }
    if (!low) act.front?.(g, kid, t, show, up)
    // 실수한 뒤에는 땀방울 두 개로 머쓱해진다.
    if (grade === 'fail' && t > CRISIS[0])
      for (const [side, k, late] of [
        [0.2, 6, 0.82],
        [-0.24, 4, 0.3],
      ]) {
        const slide = calmly ? 0.4 : (t * 0.8 + late) % 1
        g.globalAlpha = Math.min(1, (1 - slide) * 3)
        stampDots(g, floats.sweat, x + side * size, kid.face - size * (0.08 - slide * 0.14), k)
        g.globalAlpha = 1
      }
    const shade = g.createLinearGradient(0, cam.deep * 0.72, 0, cam.tall ? cam.deep : h)
    shade.addColorStop(0, pit + '00')
    shade.addColorStop(1, pit + 'f2')
    g.fillStyle = shade
    g.fillRect(0, cam.deep * 0.72, w, h)
    if (t > POSE[0] && !dark && grade !== 'fail') sparkle(g, t, grade === 'win' ? 18 : 7, kid)
    return kid
  }
  // 아이의 온몸. 시트에는 가방 없이 선 그림이 없어서, 만세 하는 윗몸에 책상 밑 두 다리를 이어 붙여 세운다.
  const kidMini = () => `mini-${s.family.girl ? 'girl' : 'boy'}${year(s) < 4 ? 1 : year(s) < 7 ? 2 : 3}`
  // 윗옷이나 치마가 끝나는 높이와, 그 아래에서 뒤로 찬 발을 잘라 낼 왼쪽 끝
  const hems = {
    'mini-girl1': [307, 0],
    'mini-girl2': [338, 176],
    'mini-girl3': [336, 174],
    'mini-boy1': [310, 0],
    'mini-boy2': [307, 0],
    'mini-boy3': [310, 169],
  }
  function stood(sheet) {
    const key = sheet + ':up'
    if (cuts.has(key)) return cuts.get(key)
    const top = cut(sheet, 5),
      legs = cut(sheet, 2)
    if (!top || !legs) return null
    const [hem, left] = hems[sheet],
      skirt = hem > 330,
      from = skirt ? 364 : 350,
      [c, g] = leaf(436, 434),
      at = hem + 6
    g.drawImage(legs, 197, from, 82, 387 - from, 202, at, 82, 387 - at)
    g.drawImage(legs, 197, 387, 82, 31, 202, 387, 82, 31)
    g.drawImage(top, 0, 0, 436, Math.min(hem, 304), 0, 11, 436, Math.min(hem, 304))
    if (hem > 304) g.drawImage(top, left, 304, 436, hem - 304, left, 315, 436, hem - 304)
    cuts.set(key, c)
    return c
  }
  const FOOT = 0.963
  function body(g, pose, { x, floor, size }, { flip = false, lift = 0, squat = 0 } = {}) {
    const sheet = kidMini(),
      seated = pose === 'desk' || pose === 'nod',
      img = pose === 'up' ? stood(sheet) : cut(sheet, { hop: 5, desk: 2, nod: 3, down: 7, walk: 0 }[pose])
    // 온몸 그림이 아직 안 왔으면 먼저 온 얼굴로 그린다. 무대에 아무도 없는 것보다 낫다.
    if (!img) return drawKid(g, 'kids', x - size * 0.4, floor - size * 0.8 - lift, size * 0.8, { flip })
    // 책상은 앞에 놓는 물건이 가리므로 윗몸만 그린다.
    const part = seated ? 0.69 : 1,
      high = size * (1 - squat * 0.1)
    if (!seated) {
      const thin = 1 - Math.min(0.5, (lift / size) * 4)
      g.fillStyle = 'rgba(20,12,36,.36)'
      g.beginPath()
      g.ellipse(x, floor, size * 0.16 * thin, size * 0.024 * thin, 0, 0, 7)
      g.fill()
    }
    g.save()
    g.translate(Math.round(x), Math.round(floor - lift))
    if (pose === 'up' && !still()) g.rotate(Math.sin(performance.now() / 420) * 0.02)
    if (flip) g.scale(-1, 1)
    g.drawImage(img, 0, 0, 436, 434 * part, -size * 0.52, -high * FOOT, size, high * part)
    g.restore()
  }
  // 결정적인 순간에 얼굴을 크게 끼워 넣는다. 아이 뒤로 비스듬히 들어온다.
  function cutIn(g, t, { x, size, cam }, mood, open, flip) {
    const joy = mood === 'cheer',
      right = x - size * (cam.tall ? 0.02 : 0.16),
      // 기둥 뒤에서 보는 해에는 기둥이 가린 만큼 비켜 앉힌다.
      hid = setOf().hide && !cam.tall ? g.canvas.width * setOf().hide : 0,
      top = cam.deep * (cam.tall ? 0.2 : 0.14),
      high = cam.deep * 0.4,
      lean = high * 0.14,
      mid = [hid + (right - hid) * 0.46, top + high * 0.55]
    const frame = () => {
      g.beginPath()
      g.moveTo(-40, top)
      g.lineTo(right + lean, top)
      g.lineTo(right - lean, top + high)
      g.lineTo(-40, top + high)
      g.closePath()
    }
    g.save()
    g.translate((open - 1) * (right + lean + 30), 0)
    frame()
    g.fillStyle = joy ? '#f2a23a' : '#33245a'
    g.fill()
    g.save()
    g.clip()
    g.fillStyle = joy ? '#ffd36e' : '#4d3a86'
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (still() ? 0 : t * 0.4)
      g.beginPath()
      g.moveTo(...mid)
      g.lineTo(mid[0] + Math.cos(a) * right * 1.5, mid[1] + Math.sin(a) * right * 1.5)
      g.lineTo(mid[0] + Math.cos(a + 0.17) * right * 1.5, mid[1] + Math.sin(a + 0.17) * right * 1.5)
      g.fill()
    }
    drawKid(g, mood, mid[0] - high * 0.74, top + high * 0.04, high * 1.48, { flip })
    g.restore()
    g.lineJoin = 'miter'
    for (const [col, line] of [
      [ink.k, 16],
      ['#fffdf3', 8],
    ]) {
      g.strokeStyle = col
      g.lineWidth = (line * cam.deep) / 560
      frame()
      g.stroke()
    }
    g.restore()
  }
  // 객석의 우리 둘. 짝이 바깥, 내가 무대 쪽에 앉는다. 비워 둔 사람은 그리지 않는다.
  const looks = {
    smile: ['family', 0],
    watch: ['momdad1', 0],
    cry: ['momdad2', 4],
    sorry: ['momdad2', 0],
    call: ['momdad3', 0],
  }
  // 그 얼굴이 아직 안 왔으면 늘 있는 얼굴로 대신한다.
  function looksOf(name, me) {
    const [sheet, row] = looks[name],
      no = parentNo(me)
    return cut(sheet, no + row) ? [sheet, no + row] : ['family', no]
  }
  function ours(g, mine, mate, up = 0) {
    const { width: w, height: h } = g.canvas,
      size = h > w ? h * 0.36 : Math.min(h * 0.5, w * 0.3),
      y = h - size * 0.92
    if (mate) drawSprite(g, ...looksOf(mate, false), -size * 0.16, y, size)
    if (mine) drawSprite(g, ...looksOf(mine, true), size * 0.5, y - up, size)
    return { x: size * 1.02, y: y - up, size }
  }
  // ── 무대에 놓는 것 ────────────────────────────────────
  // 작은 판에 그려 키운다. 배경 그림의 도트와 굵기가 맞는다.
  function dotted(g, draw) {
    const { width: w, height: h } = g.canvas,
      p = dots(Math.round(w / DOT), Math.round(h / DOT))
    p.save()
    p.scale(1 / DOT, 1 / DOT)
    draw(p)
    p.restore()
    g.imageSmoothingEnabled = false
    g.drawImage(p.canvas, 0, 0, p.canvas.width, p.canvas.height, 0, 0, w, h)
  }
  const fill = (p, col, ...box) => {
    p.fillStyle = col
    p.fillRect(...box)
  }
  // 검은 테두리를 두른 네모와 동그라미
  const slab = (p, col, x, y, w, h) => {
    fill(p, ink.k, x - DOT, y - DOT, w + DOT * 2, h + DOT * 2)
    fill(p, col, x, y, w, h)
  }
  const disc = (p, col, x, y, rx, ry = rx) => {
    for (const [c, grow] of [
      [ink.k, DOT],
      [col, 0],
    ]) {
      p.fillStyle = c
      p.beginPath()
      p.ellipse(x, y, rx + grow, ry + grow, 0, 0, 7)
      p.fill()
    }
  }
  function print(g, text, x, y, size, col) {
    g.font = `700 ${Math.round(size)}px Gal, monospace`
    g.textAlign = 'center'
    g.fillStyle = col
    g.fillText(text, x, y)
  }
  // 천을 씌운 책상. 아이가 앉은 책상과 공책을 다 가린다. wide 는 오른쪽으로 뻗는 길이다.
  function table(p, { x, floor, size: u }, col, lip = '#fff3d0', wide = 0.54) {
    const left = x - u * 0.25,
      top = floor - u * 0.285
    slab(p, col, left, top, u * wide, u * 0.285)
    for (let i = 1; i < wide * 13; i++)
      fill(p, '#0000001f', left + u * 0.078 * i, top + u * 0.05, u * 0.02, u * 0.235)
    slab(p, lip, left - u * 0.015, top - u * 0.015, u * (wide + 0.03), u * 0.035)
  }
  function micStand(p, x, y, high, lean = 0.05) {
    fill(p, ink.k, x - 5, y - high * 0.94, 10, high * 0.94)
    fill(p, '#8d86a8', x - 2, y - high * 0.94, 4, high * 0.94)
    disc(p, '#4b4465', x, y - 4, high * 0.13, 5)
    disc(p, '#d8d3e6', x - high * lean, y - high, high * 0.045, high * 0.055)
    fill(p, '#8d86a8', x - high * lean - high * 0.045, y - high * 0.985, high * 0.09, 4)
  }
  // 책상 위에 놓는 마이크
  function deskMic(p, x, y, u) {
    fill(p, ink.k, x - 4, y - u * 0.1, 8, u * 0.1)
    disc(p, '#4b4465', x, y - 3, u * 0.045, 5)
    disc(p, '#d8d3e6', x - u * 0.01, y - u * 0.12, u * 0.026, u * 0.034)
  }
  // 현수막. 무대 뒷벽에 줄로 매단다.
  function banner(g, text, x, y, size, cloth, col) {
    g.font = `700 ${Math.round(size)}px Gal, monospace`
    const half = g.measureText(text).width / 2 + size * 0.7
    dotted(g, (p) => {
      for (const side of [-1, 1]) fill(p, '#00000066', x + side * half * 0.86, y - size * 2.4, 4, size * 1.5)
      slab(p, cloth, x - half, y - size * 1.06, half * 2, size * 1.5)
      for (const up of [-0.98, 0.3]) fill(p, col + '55', x - half + 6, y + size * up, half * 2 - 12, 4)
    })
    print(g, text, x, y + size * 0.06, size, col)
  }
  // 칠판 글씨. 칠판이 비스듬해서 글씨도 같이 기운다.
  function chalk(g, { cam }, lines) {
    const x = cam.x(0.845),
      size = Math.min(cam.deep * 0.085, g.canvas.width * 0.07)
    g.save()
    g.transform(1, -0.1, 0, 1, x, cam.y(0.262))
    print(g, lines[0], 0, 0, size, '#f4fbef')
    print(g, lines[1], 0, size * 1.2, size * 0.72, '#ffe9a8')
    g.restore()
  }
  // 팻말 뒤에 줄지어 선 같은 반 아이들. 윗몸만 보인다.
  const singers = [
    ['buddy2', 2],
    ['buddy', 1],
    ['buddy2', 0],
    ['buddy', 5],
    ['buddy2', 2],
    ['buddy', 1],
  ]
  function choir(g, { cam, floor, size: u }, t) {
    const [from, to] = [cam.x(0.53), cam.x(0.95)],
      size = u * 0.46,
      step = (to - from) / 5
    singers.forEach(([sheet, i], n) => {
      const up = still() ? 0 : Math.max(0, Math.sin(t * 3.4 + n * 0.5)) * size * 0.035
      drawSprite(g, sheet, i, from + step * n - size / 2, floor - u * 0.17 - size - up, size, { flip: n > 2 })
    })
    dotted(g, (p) => {
      slab(p, '#f7ead0', from - size * 0.45, floor - u * 0.2, to - from + size * 0.9, u * 0.19)
      fill(p, '#d5472f', from - size * 0.45, floor - u * 0.03, to - from + size * 0.9, u * 0.02)
    })
    for (const at of [0.6, 0.875]) print(g, '3학년 3반', cam.x(at), floor - u * 0.08, u * 0.075, '#a83a33')
  }
  // 앞에서 본 드럼. 큰북, 작은북 둘, 심벌 둘
  function drums(p, { x, floor: y, size: u }, t) {
    const cx = x + u * 0.05,
      shake = still() ? 0 : Math.sin(t * 26) * u * 0.006
    for (const [side, high] of [
      [-0.33, 0.45],
      [0.33, 0.5],
    ]) {
      fill(p, ink.k, cx + side * u - 4, y - high * u, 8, high * u)
      disc(p, '#f0b84a', cx + side * u, y - high * u + shake, u * 0.11, u * 0.017)
    }
    for (const side of [-0.27, 0.24]) {
      slab(p, '#c8432f', cx + side * u - u * 0.075, y - u * 0.23, u * 0.15, u * 0.17)
      disc(p, '#f6ecd8', cx + side * u, y - u * 0.23, u * 0.078, u * 0.024)
    }
    for (const side of [-0.095, 0.095]) {
      slab(p, '#c8432f', cx + side * u - u * 0.075, y - u * 0.36, u * 0.15, u * 0.09)
      disc(p, '#f6ecd8', cx + side * u, y - u * 0.36, u * 0.078, u * 0.026)
    }
    disc(p, '#c8432f', cx, y - u * 0.145, u * 0.145)
    disc(p, '#f6ecd8', cx, y - u * 0.145, u * 0.115)
  }
  // 먹을거리 가게. 줄무늬 천막 아래에 판매대가 있다.
  function booth(p, k, cols, front) {
    const { x, floor: y, size: u } = k,
      left = x - u * 0.42
    for (const side of [0, 0.86]) slab(p, '#a96c3c', left + u * side - 4, y - u * 0.84, 8, u * 0.84)
    for (let i = 0; i < 9; i++) {
      const at = left - u * 0.03 + u * 0.1022 * i
      slab(p, cols[i % 2], at, y - u * 0.9, u * 0.1022, u * 0.1)
      disc(p, cols[i % 2], at + u * 0.051, y - u * 0.8, u * 0.05, u * 0.03)
    }
    slab(p, front, left, y - u * 0.285, u * 0.86, u * 0.285)
    slab(p, '#fff3d0', left - u * 0.02, y - u * 0.3, u * 0.9, u * 0.035)
  }
  // 두 손의 자리. 만세 하는 그림에서 [왼손, 오른손] 이다. up 은 떠오른 만큼.
  const handsOf = ({ x, floor, size: u }, up, flip) =>
    [-0.21, 0.19].map((side) => [x + (flip ? -side : side) * u, floor - u * 0.595 - up])
  const label = (text, col = '#5b3a2c', size = 0.075) => (g, { x, floor, size: u }) =>
    print(g, text, x + u * 0.02, floor - u * 0.14, u * size, col)
  // 순서마다 앞뒤에 놓는 것과 손에 든 것. sit 은 책상 앞에 앉아서 하고, fall 은 실수하면 바닥에 쪼그려 앉는다.
  const acts = {
    song: { front: (g, k) => dotted(g, (p) => micStand(p, k.x + k.size * 0.13, k.floor, k.size * 0.46)) },
    magic: {
      sit: 1,
      fall: 1,
      front(g, k) {
        const { x, floor: y, size: u } = k
        dotted(g, (p) => {
          table(p, k, '#5b3fa6', '#ffd977')
          for (const [a, b] of [
            [-0.18, 0.2],
            [-0.02, 0.1],
            [0.13, 0.18],
            [0.23, 0.08],
          ]) {
            fill(p, '#ffe58a', x + u * a - 3, y - u * b - 9, 6, 18)
            fill(p, '#ffe58a', x + u * a - 9, y - u * b - 3, 18, 6)
          }
          slab(p, '#2f2748', x + u * 0.14, y - u * 0.43, u * 0.11, u * 0.13)
          fill(p, '#d5472f', x + u * 0.14, y - u * 0.345, u * 0.11, u * 0.025)
          slab(p, '#2f2748', x + u * 0.1, y - u * 0.318, u * 0.19, u * 0.018)
        })
      },
    },
    skit: {
      sit: 1,
      front(g, k, t) {
        const { x, floor: y, size: u } = k,
          nod = still() ? 0 : Math.max(0, Math.sin(t * 4)) * u * 0.02
        const no = s.family.girl ? 0 : 4
        drawSprite(g, 'buddy', no, x + u * 0.24, y - u * 0.7 - nod, u * 0.46, { flip: true })
        dotted(g, (p) => {
          table(p, k, '#fff6e4', '#e98a78', 1)
          for (let i = 1; i < 13; i += 2)
            fill(p, '#e98a78', x - u * (0.25 - i * 0.077), y - u * 0.24, u * 0.077, u * 0.03)
        })
      },
    },
    relay: {
      run: 1,
      hold(g, k, t, up, flip) {
        const [, [x, y]] = handsOf(k, up, flip)
        dotted(g, (p) => {
          slab(p, '#fffdf3', x - 5, y - k.size * 0.1, 10, k.size * 0.14)
          fill(p, '#d5472f', x - 5, y - k.size * 0.06, 10, k.size * 0.06)
        })
      },
      // 결승선 끈
      front(g, k, t, show, up) {
        if (t < CRISIS[1] || show.grade === 'fail') return
        const { x, floor: y, size: u } = k,
          at = y - u * 0.36 - up
        dotted(g, (p) => {
          for (let i = -9; i < 10; i++) {
            const far = Math.max(0, Math.abs(i) - 1),
              drop = far * u * 0.012 + (far && !still() ? Math.sin(t * 14 + i) * 4 : 0)
            slab(p, i % 2 ? '#fffdf3' : '#d5472f', x + i * u * 0.052, at + drop, u * 0.052, u * 0.045)
          }
        })
      },
    },
    cheer: {
      hold(g, k, t, up, flip) {
        const u = k.size,
          shake = still() ? 0 : Math.sin(t * 18) * 0.25
        // 응원 수술. 짙은 가닥을 먼저 깔고 밝은 가닥을 얹는다.
        dotted(g, (p) =>
          handsOf(k, up, flip).forEach(([x, y], n) => {
            for (const [line, cols] of [
              [15, [ink.k]],
              [8, [['#ffd34d', '#fff1a8', '#f2a03d'], ['#5b9bea', '#a5dcff', '#3f6fc4']][n]],
            ])
              for (let i = 0; i < 17; i++) {
                const a = i * 2.4 + shake,
                  far = u * (0.05 + ((i * 7) % 5) * 0.009)
                p.strokeStyle = cols[i % cols.length]
                p.lineWidth = line
                p.beginPath()
                p.moveTo(x, y)
                p.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far)
                p.stroke()
              }
          }),
        )
      },
    },
    mic: {
      sit: 1,
      front(g, k) {
        dotted(g, (p) => {
          table(p, k, '#3f76b8')
          deskMic(p, k.x + k.size * 0.17, k.floor - k.size * 0.3, k.size)
        })
        label('방송석', '#fffdf3')(g, k)
      },
    },
    bake: {
      sit: 1,
      back: (g, k) => chalk(g, k, ['빵은 왜', '부풀까?']),
      front(g, k, t, { grade }) {
        const { x, floor: y, size: u } = k,
          // 반죽은 천천히 부풀고, 망치면 푹 꺼진다.
          risen = 0.035 + within(t / POSE[0], 0, 1) * (grade === 'win' ? 0.075 : 0.045),
          swell = grade === 'fail' && t > CRISIS[0] ? 0.02 : risen
        dotted(g, (p) => {
          disc(p, '#fff6e4', x + u * 0.17, y - u * 0.37, u * 0.075, u * swell)
          slab(p, '#7fb8d8', x + u * 0.085, y - u * 0.37, u * 0.17, u * 0.07)
          table(p, k, '#fffaf0', '#e0a94b')
        })
        label('발효 실험')(g, k)
      },
    },
    map: {
      sit: 1,
      back(g, k) {
        const { cam } = k,
          [x, y, w, h] = [cam.x(0.745), cam.y(0.235), cam.x(0.9) - cam.x(0.745), cam.y(0.44) - cam.y(0.235)]
        dotted(g, (p) => {
          slab(p, '#f7e6bf', x, y, w, h)
          for (const [a, b, c, d] of [
            [0, 0.3, 1, 0.07],
            [0, 0.68, 1, 0.07],
            [0.26, 0, 0.06, 1],
            [0.7, 0, 0.06, 1],
          ])
            fill(p, '#fffdf3', x + w * a, y + h * b, w * c, h * d)
          fill(p, '#8fc8a0', x + w * 0.36, y + h * 0.42, w * 0.3, h * 0.2)
          fill(p, '#8fc8e8', x, y + h * 0.84, w, h * 0.16)
          for (const [a, b] of [
            [0.28, 0.3],
            [0.72, 0.68],
            [0.72, 0.3],
          ])
            disc(p, '#d5472f', x + w * a, y + h * b, w * 0.045)
        })
      },
      front(g, k) {
        dotted(g, (p) => table(p, k, '#b98a5c', '#d9ad78'))
        label('우리 동네 지도', '#fff6e4', 0.06)(g, k)
      },
    },
    play: {
      back: (g, k) => chalk(g, k, ['ENGLISH', 'DRAMA']),
      hold(g, k, t, up) {
        const { x, floor: y, size: u } = k
        // 금종이 왕관
        dotted(g, (p) => {
          const at = y - u * 0.71 - up
          for (const side of [-0.075, -0.02, 0.035]) {
            p.fillStyle = ink.k
            p.beginPath()
            p.moveTo(x + u * side - 6, at + 4)
            p.lineTo(x + u * (side + 0.0275), at - u * 0.09)
            p.lineTo(x + u * (side + 0.055) + 6, at + 4)
            p.fill()
            p.fillStyle = '#ffd34d'
            p.beginPath()
            p.moveTo(x + u * side, at)
            p.lineTo(x + u * (side + 0.0275), at - u * 0.07)
            p.lineTo(x + u * (side + 0.055), at)
            p.fill()
          }
          slab(p, '#f0b02a', x - u * 0.075, at - 2, u * 0.165, u * 0.03)
        })
      },
    },
    drum: {
      sit: 1,
      front(g, k, t) {
        dotted(g, (p) => drums(p, k, t))
        print(g, '밴드', k.x + k.size * 0.05, k.floor - k.size * 0.165, k.size * 0.06, '#c8432f')
      },
    },
    ghost: { sign: ['귀신의 집', 0.5, 0.3, '#2a1430', '#ff9d86'] },
    mc: {
      sit: 1,
      fall: 1,
      front(g, k) {
        dotted(g, (p) => {
          table(p, k, '#8a5a3c', '#c98f55')
          deskMic(p, k.x + k.size * 0.17, k.floor - k.size * 0.3, k.size)
        })
        label('사회', '#ffe9b8', 0.085)(g, k)
      },
    },
    baton: {
      back: choir,
      hold(g, k, t, up, flip) {
        const [, [x, y]] = handsOf(k, up, flip),
          sway = still() ? 0 : Math.sin(t * 5) * 0.4
        g.strokeStyle = ink.k
        g.lineCap = 'round'
        for (const [col, line] of [
          [ink.k, 10],
          ['#fffdf3', 5],
        ]) {
          g.strokeStyle = col
          g.lineWidth = line
          g.beginPath()
          g.moveTo(x, y)
          g.lineTo(x + k.size * 0.13 * Math.cos(sway - 0.9), y + k.size * 0.13 * Math.sin(sway - 0.9))
          g.stroke()
        }
      },
    },
    piano: {
      sit: 1,
      back: choir,
      front(g, k) {
        const { x, floor: y, size: u } = k
        dotted(g, (p) => {
          slab(p, '#4a2f3c', x - u * 0.3, y - u * 0.29, u * 0.62, u * 0.27)
          slab(p, '#5f3f4c', x - u * 0.25, y - u * 0.235, u * 0.52, u * 0.16)
          slab(p, '#7a5162', x - u * 0.33, y - u * 0.315, u * 0.68, u * 0.03)
        })
      },
    },
    lyrics: { back: choir, front: (g, k) => acts.song.front(g, k) },
    foam: {
      front(g, k, t, { grade }) {
        const { cam } = k,
          [x, y] = [cam.x(0.711), cam.y(0.505)],
          from = { win: 4.4, ok: 5 }[grade] || 99,
          high = within((t - from) / 0.45, 0, 1) * (y - cam.y(0.1))
        if (!high) return
        dotted(g, (p) => {
          for (let i = 0; i < 26; i++) {
            const up = i / 26,
              side = Math.sin(i * 2.4 + t * 3) * (0.25 + up) * k.size * 0.17
            disc(p, i % 3 ? '#fffdf8' : '#ffd6ea', x + side, y - up * high, k.size * (0.05 + up * 0.035))
          }
        })
      },
    },
    court: {
      front(g, k) {
        const { x, floor: y, size: u } = k
        dotted(g, (p) => slab(p, '#fffdf3', x - u * 0.26, y - u * 0.02, u * 0.52, u * 0.17))
        print(g, '변호인', x, y + u * 0.105, u * 0.12, '#5b3a2c')
      },
    },
    lunch: {
      back(g, { cam }) {
        const [x, y, w, h] = [cam.x(0.56), cam.y(0.15), cam.x(0.86) - cam.x(0.56), cam.y(0.5) - cam.y(0.15)]
        dotted(g, (p) => {
          slab(p, '#fffdf8', x, y, w, h)
          ;[0.59, 0.28, 0.38, 0.18].forEach((v, i) =>
            fill(p, i ? '#9fa6c8' : '#e4543f', x + w * (0.1 + i * 0.22), y + h * (0.92 - v), w * 0.14, h * v),
          )
          fill(p, ink.k, x + w * 0.05, y + h * 0.92, w * 0.9, 4)
        })
        print(g, '돈가스 28번', x + w * 0.64, y + h * 0.24, w * 0.1, '#c8432f')
      },
    },
    food: { sit: 1, front: stall('떡볶이 2,000원', ['#d5472f', '#fff6e4'], '#e4a04a', 'cup') },
    radio: {
      sit: 1,
      front(g, k) {
        dotted(g, (p) => {
          table(p, k, '#2b6b78')
          deskMic(p, k.x + k.size * 0.17, k.floor - k.size * 0.3, k.size)
        })
        label('복도 라디오', '#fffdf3')(g, k)
      },
    },
    cafe: { sit: 1, front: stall('ENGLISH ONLY', ['#1f7a68', '#fff6e4'], '#c98f55', 'coffee') },
  }
  function stall(text, cols, front, item) {
    return (g, k) => {
      const { x, floor: y, size: u } = k
      dotted(g, (p) => booth(p, k, cols, front))
      for (const at of [0.2, 0.32])
        stampDots(g, floats[item], x + u * at, y - u * 0.355, Math.max(3, Math.round(u / 92)))
      print(g, text, x + u * 0.01, y - u * 0.1, u * 0.085, '#4a2a20')
    }
  }
  // 시트에서 쓸 칸만 오려 둔다. 큰 시트에서 바로 그리면 휴대폰이 버벅인다.
  const cuts = new Map()
  const leaf = (w, h) => {
    const c = document.createElement('canvas')
    ;[c.width, c.height] = [w, h]
    return [c, c.getContext('2d')]
  }
  function cut(sheet, i) {
    const key = sheet + ':' + i
    if (cuts.has(key)) return cuts.get(key)
    const from = typeof gallery === 'undefined' ? null : gallery[sheet]
    if (!from?.naturalWidth) return null
    const cw = from.naturalWidth / 4,
      ch = from.naturalHeight / 2,
      [c, g] = leaf(436, 434)
    g.drawImage(from, (i % 4) * cw + 4, Math.floor(i / 4) * ch + 6, cw - 8, ch - 10, 0, 0, 436, 434)
    cuts.set(key, c)
    return c
  }
  // 네 칸 두 줄짜리 인물 시트에서 한 사람. shut 이면 눈을 감긴다.
  function drawSprite(g, sheet, i, x, y, size, { flip = false, shut = false } = {}) {
    const from = cut(sheet, i)
    if (!from) return false
    g.save()
    g.imageSmoothingEnabled = size < 640
    g.translate(flip ? x + size : x, y)
    g.scale(((flip ? -1 : 1) * size) / 436, size / 434)
    g.drawImage(from, 0, 0)
    if (shut) for (const eye of lids[sheet]?.[i] || []) shutEye(g, eye)
    g.restore()
    return true
  }
  // 감길 두 눈의 자리. 부모는 시트 윗줄 넷, 아이는 셋이 사진을 찍는 고등학생만 있으면 된다.
  const twoEyes = (text) => {
    const n = text.split(' ').map(Number)
    return [n.slice(0, 4), n.slice(4)]
  }
  const lids = {
    family: {
      0: twoEyes('217 162 259 194 298 152 326 182'),
      1: twoEyes('220 169 260 197 296 154 324 183'),
      2: twoEyes('214 155 253 175 293 145 320 164'),
      3: twoEyes('215 155 252 177 291 144 318 168'),
    },
    kids: { 3: twoEyes('200 136 245 166 287 136 316 165'), 7: twoEyes('203 134 246 157 288 145 319 165') },
    cheer: { 3: twoEyes('177 134 224 168 269 116 302 142'), 7: twoEyes('187 132 230 168 278 118 313 151') },
  }
  function shutEye(g, [a, b, c, d]) {
    const x = (a + c) / 2 - 4,
      y = (b + d) / 2 - 6,
      rx = (c - a) / 2
    g.fillStyle = '#fbbe98'
    g.beginPath()
    g.ellipse(x, y, rx + 5, (d - b) / 2 + 5, 0, 0, 7)
    g.fill()
    g.strokeStyle = '#23131a'
    g.lineWidth = 7
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x - rx, y + 1)
    g.quadraticCurveTo(x, y + 14, x + rx, y)
    g.stroke()
  }
  // 나와 짝이 시트의 몇 번째 칸인지
  const parentNo = (me) => (me === !!s.family.mom ? 0 : 2) + (year(s) >= 5 ? 1 : 0)
  // 먼저 있던 표정 세 장은 맨 앞에 초등학교 3학년 칸이 하나 더 있다. 그 표정이 아직 안 왔으면 먼저 온 얼굴로 그린다.
  function drawKid(g, mood, x, y, size, look = {}) {
    const no = level() + (s.family.girl ? 0 : 4)
    // 잘했어도 활짝 웃지는 않는 가을이 있다. 입꼬리만 올라간 얼굴로 그린다. 교복 입은 얼굴은 kids 가 그렇다.
    if (/cheer|kids/.test(mood) && heavy()) mood = level() ? 'kids' : 'home'
    ;[mood, 'kids', 'cheer'].some((name) =>
      drawSprite(g, name, no + ['kids', 'cheer', 'quiet'].includes(name), x, y, size, look),
    )
  }
  function inkText(g, text, x, y, size, col = '#ffe58a') {
    g.font = `700 ${Math.round(size)}px Gal, monospace`
    g.textAlign = 'center'
    g.lineJoin = 'round'
    g.lineWidth = size / 4
    g.strokeStyle = ink.k
    // 큰 글자도 화면 밖으로 잘리지 않는다.
    const half = g.measureText(text).width / 2 + size / 6,
      at = Math.max(half, Math.min(g.canvas.width - half, x))
    g.strokeText(text, at, y)
    g.fillStyle = col
    g.fillText(text, at, y)
  }
  function flyText(g, { text, x, y, up, size }, k) {
    const { width: w, height: h } = g.canvas,
      far = 1 - (1 - k) ** 3
    g.globalAlpha = Math.min(1, (1 - k) * 3)
    inkText(g, text, w * (x + (0.5 - x) * far * 0.25), h * (y - up * far), Math.min(w, h) * size * (0.75 + far * 0.4))
    g.globalAlpha = 1
  }
  // 체육관 기둥. 고개를 내밀면 왼쪽으로 물러난다. 모자 쓴 짝이 뒤에 같이 붙어 있다.
  function pillar(g, t, out) {
    const { width: w, height: h } = g.canvas,
      wide = w > h,
      pw = w * (wide ? 0.58 : 0.86),
      x = (w - pw) / 2 - out * w * (wide ? 0.62 : 0.84)
    const p = dots(Math.round(w / DOT), Math.round(h / DOT)),
      r = h / DOT / (wide ? 9 : 14)
    person(p, (x + pw) / DOT + r * 0.35, h / DOT - r * 3.1 + (still() ? 0 : Math.sin(t * 2) * 1.5), r, 'cap', '#1a1230', '#9a84cf')
    g.drawImage(p.canvas, 0, 0, p.canvas.width, p.canvas.height, 0, 0, w, h)
    for (const [a, b, col] of [
      [0, 1, '#8b84a6'],
      [0, 0.07, '#bdb6d4'],
      [0.07, 0.12, '#a39cbc'],
      [0.8, 1, '#6c6589'],
      [0.94, 1, '#4c4668'],
    ]) {
      g.fillStyle = col
      g.fillRect(x + pw * a, 0, pw * (b - a), h)
    }
    // 아래쪽은 페인트를 한 번 더 칠했다.
    g.fillStyle = '#3f6f7a59'
    g.fillRect(x, h * 0.72, pw, h * 0.28)
    const u = Math.min(pw, h) / 20,
      cx = x + pw * 0.46,
      cy = h * 0.42
    g.fillStyle = '#4c466880'
    g.fillRect(cx - u * 5.6 + 6, cy + 8, u * 11.2, u * 5.8)
    g.fillStyle = '#fffdf3'
    g.fillRect(cx - u * 5.6, cy, u * 11.2, u * 5.8)
    g.fillStyle = '#c9b48d'
    g.fillRect(cx - u * 1.3, cy - u * 0.5, u * 2.6, u)
    g.fillStyle = '#a83a33'
    g.textAlign = 'center'
    g.font = `700 ${Math.round(u * 1.45)}px Gal, monospace`
    g.fillText('기대지 마시오', cx, cy + u * 2.7)
    g.fillStyle = '#6d5a6b'
    g.font = `400 ${Math.round(u * 0.95)}px Gal, monospace`
    g.fillText('페인트 덜 말랐음', cx, cy + u * 4.5)
  }
  // 고개를 젖히면 보이는 강당 천장. 전등은 열네 개이고 하나는 나갔다.
  function ceiling(g, t) {
    const { width: w, height: h } = g.canvas
    g.fillStyle = '#231d42'
    g.fillRect(0, -h, w, h)
    g.fillStyle = '#191433'
    for (let i = 0; i <= 7; i++) g.fillRect((w * i) / 7 - 3, -h, 6, h)
    for (let j = 1; j < 5; j++) g.fillRect(0, -h * j * 0.24, w, 6)
    for (let i = 0; i < 14; i++) {
      const lw = w * 0.085,
        lh = h * 0.045,
        x = (w * ((i % 7) + 0.5)) / 7 - lw / 2,
        y = -h * (i < 7 ? 0.72 : 0.36),
        off = i === 9
      if (!off) {
        g.fillStyle = 'rgba(255,240,190,.13)'
        g.fillRect(x - lw * 0.3, y - lh * 0.9, lw * 1.6, lh * 2.8)
        g.fillRect(x - lw * 0.14, y - lh * 0.45, lw * 1.28, lh * 1.9)
      }
      // 나가기 전에 가끔 깜빡인다.
      g.fillStyle = off ? (Math.sin(t * 9) > 0.93 ? '#d8cfa4' : '#4a4368') : '#fff3c4'
      g.fillRect(x, y, lw, lh)
    }
  }
  // 차오르는 눈물. 물에 잠긴 줄만 좌우로 흔들어 앞이 흐려 보이게 한다.
  function water(g, t, tear) {
    const { width: w, height: h } = g.canvas,
      top = h * (1 - Math.min(1, tear)),
      sway = 5 + tear * 16,
      step = 8
    if (!still())
      for (let y = Math.max(0, Math.floor(top / step) * step); y < h; y += step)
        g.drawImage(g.canvas, 0, y, w, step, Math.sin(y * 0.035 + t * 4) * sway, y, w, step)
    const blue = g.createLinearGradient(0, top, 0, h)
    blue.addColorStop(0, 'rgba(190,226,255,.5)')
    blue.addColorStop(1, 'rgba(96,150,226,.62)')
    g.fillStyle = blue
    g.beginPath()
    g.moveTo(0, h)
    for (let x = 0; x <= w; x += 24) g.lineTo(x, top + (still() ? 0 : Math.sin(x * 0.014 + t * 3) * 9))
    g.lineTo(w, h)
    g.fill()
    g.fillStyle = '#ffffffb0'
    for (let x = 0; x < w; x += 24) g.fillRect(x, top + (still() ? 0 : Math.sin(x * 0.014 + t * 3) * 9) - 3, 16, 6)
  }
  // 짝이 치켜든 휴대폰
  function phoneUp(g, x, y, k) {
    g.fillStyle = '#d99c80'
    g.fillRect(x - k * 0.16, y + k * 0.7, k * 0.5, k * 0.5)
    g.fillStyle = '#17122a'
    g.fillRect(x - k * 0.3, y - k * 0.3, k * 0.62, k * 1.15)
    g.fillStyle = '#8fc8e8'
    g.fillRect(x - k * 0.23, y - k * 0.2, k * 0.48, k * 0.92)
    g.fillStyle = '#e4543f'
    g.fillRect(x - k * 0.17, y - k * 0.13, k * 0.1, k * 0.1)
  }
  // 휴대폰이 얼굴을 찾아 두르는 네모. 눈을 감으면 붉어지고 '감음'이 붙는다.
  function faceBox(g, x, y, k, shut) {
    const col = shut ? '#ff6b52' : '#8ff0b8',
      line = Math.max(4, k * 0.035)
    for (const [cx, cy, sx, sy] of [
      [x, y, 1, 1],
      [x + k, y, -1, 1],
      [x, y + k, 1, -1],
      [x + k, y + k, -1, -1],
    ]) {
      g.fillStyle = col
      g.fillRect(Math.min(cx, cx + sx * k * 0.24), Math.min(cy, cy + sy * line), k * 0.24, line)
      g.fillRect(Math.min(cx, cx + sx * line), Math.min(cy, cy + sy * k * 0.24), line, k * 0.24)
    }
    if (shut) inkText(g, '감음', x + k / 2, y - k * 0.06, k * 0.24, '#ffb7a4')
  }
  // 셋이 들어가는지 재는 네 귀퉁이
  function frameMarks(g, col) {
    const { width: w, height: h } = g.canvas,
      m = Math.min(w, h) * 0.05,
      k = m * 1.6
    g.fillStyle = col
    for (const [x, y, sx, sy] of [
      [m, m, 1, 1],
      [w - m, m, -1, 1],
      [m, h - m, 1, -1],
      [w - m, h - m, -1, -1],
    ]) {
      g.fillRect(Math.min(x, x + sx * k), Math.min(y, y + sy * 6), k, 6)
      g.fillRect(Math.min(x, x + sx * 6), Math.min(y, y + sy * k), 6, k)
    }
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
  function drawFlair(g, t, kind, { x: cx, size: u, floor: bottom }) {
    const { width: w } = g.canvas,
      size = u * 0.8,
      top = bottom - size * 0.72,
      // 세워 든 휴대폰은 옆이 좁다. 화면 밖으로 나가지 않을 만큼만 퍼진다.
      reach = Math.min(size * 0.34, w - cx - size * 0.42 - 34)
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
  function sparkle(g, t, n, kid) {
    for (let i = 0; i < n; i++) {
      const life = (t * 1.3 + i * 0.37) % 1,
        a = i * 2.4,
        r = (0.24 + life * 0.36) * kid.halo,
        x = kid.x + Math.cos(a) * r * 1.3,
        y = kid.face + Math.sin(a) * r,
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
  let board = null
  function dots(w, h) {
    board ??= document.createElement('canvas')
    if (board.width !== w || board.height !== h) [board.width, board.height] = [w, h]
    const p = board.getContext('2d')
    p.clearRect(0, 0, w, h)
    return p
  }
  // 무대 빛이 머리 위쪽에만 한 줄 걸린다.
  function person(p, cx, top, r, hair, dark, rim) {
    const blob = (x, y, a, b) => {
      p.beginPath()
      p.ellipse(x, y, a, b, 0, 0, 7)
      p.fill()
    }
    for (const [col, up] of [
      [rim, -1.5],
      [dark, 0],
    ]) {
      p.fillStyle = col
      if (hair === 'perm')
        for (let i = -2; i < 3; i++)
          blob(cx + i * r * 0.4, top + r * (0.62 + Math.abs(i) * 0.2) + up, r * 0.44, r * 0.46)
      if (hair === 'bun') blob(cx + r * 0.1, top - r * 0.24 + up, r * 0.4, r * 0.38)
      if (hair === 'cap') p.fillRect(cx + r * 0.3, top + r * 0.55 + up, r * 1.25, r * 0.3)
      blob(cx, top + r + up, r * 0.9, r * 1.05)
      blob(cx, top + r * 3.5 + up, r * 1.7, r * 1.5)
    }
  }
  // loud 는 결과다. 잘하면 다 같이 손을 들고, 얼어붙었으면 한 사람만 먼저 손을 든다.
  // few 는 몇 명 안 온 해다. 앞자리 네 명만 남긴다.
  function crowd(g, t, loud, few) {
    const { width: w, height: h } = g.canvas,
      lw = Math.round(w / DOT),
      lh = Math.round(h / DOT),
      p = dots(lw, lh),
      tall = h > w,
      many = tall ? 6 : 7,
      r = lw / many / 2.7,
      calmly = still(),
      // 낮에 하는 해에는 뒤통수도 덜 어둡다.
      bright = setOf().dim < 0.3,
      [one, two, rim] = bright ? ['#3b2f55', '#463862', '#b79ac4'] : ['#1c1433', '#231a3e', '#7f6bb0']
    for (let i = 0; i < many + 1; i++) {
      if (few && (i < many * 0.42 || i > many - 0.5)) continue
      const cx = (i + 0.02 + (i % 2) * 0.1) * (lw / many),
        nod = calmly ? 0 : Math.sin(t * 1.4 + i * 1.9) * 1.6,
        top = lh * (tall ? 0.61 : 0.83) + ((i * 7) % 5) + nod,
        dark = i % 2 ? one : two
      if (loud === 'win' || (loud === 'ok' && i % 2) || (loud === 'fail' && i === 1)) {
        p.fillStyle = dark
        const wave = calmly ? 0 : Math.round(Math.sin(t * 13 + i * 2) * r * 0.3)
        for (const side of [-1, 1]) {
          const hx = Math.round(cx + side * r * 0.95 + wave),
            hy = Math.round(top - r * 0.95)
          for (const [col, up] of [
            [rim, 1],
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
      person(p, cx, top, r, ['perm', '', 'bun', '', 'perm', 'bun', '', ''][i], dark, rim)
    }
    g.drawImage(p.canvas, 0, 0, lw, lh, 0, 0, w, h)
  }
  // 태블릿을 든 앞사람. 그 화면에는 우리 아이가 아주 잘 찍히고 있다.
  function tablet(g, t, x, show) {
    const { width: w, height: h } = g.canvas,
      lw = Math.round(w / DOT),
      lh = Math.round(h / DOT),
      kid = kidAt(g.canvas, t),
      far = Math.min(w * 0.86, h * 0.7) / DOT,
      cx = kid.x / DOT + x * far,
      tw = Math.round(far * 0.62),
      th = Math.round(tw * 0.66),
      tx = Math.round(cx - tw / 2),
      ty = Math.round((kid.floor - kid.size * 0.44) / DOT - th / 2 + (still() ? 0 : Math.sin(t * 2.3) * 1.5)),
      r = lw / (h > w ? 4 : 7) / 2.7
    if (tx > lw + 4 || tx + tw < -4) return
    const p = dots(lw, lh)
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
    person(p, cx, lh * 0.76, r * 1.2, '', '#140e28', '#9a84cf')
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
    g.drawImage($('stage'), 400, 110, 480, 316, mx, my, mw, mh)
    const pose = poseAt(t, show, acts[show.key] || acts.song)
    body(g, pose, { x: mx + mw / 2, floor: my + mh * 1.02, size: mh * 1.25 })
    g.fillStyle = 'rgba(190,220,255,.14)'
    g.fillRect(mx, my, mw, mh)
    g.fillStyle = '#e4543f'
    g.fillRect(mx + 9, my + 9, 12, 12)
    g.restore()
  }
  // 내 손 하나. 소매는 그때 입고 있는 내 옷이다.
  function myHand(g, x, y, k, side, turn) {
    g.save()
    g.translate(x, y)
    g.rotate(turn)
    g.scale(side, 1)
    g.fillStyle = ink.k
    g.fillRect(-k * 3.4, k * 8, k * 6.8, k * 14)
    g.fillStyle = ['#a2553b', '#e08a35', '#2f7f6a', '#2f4f7c'][parentNo(true)]
    g.fillRect(-k * 2.6, k * 9, k * 5.2, k * 14)
    for (const [col, grow] of [
      [ink.k, k * 0.55],
      ['#f3c19a', 0],
    ]) {
      g.fillStyle = col
      palm.forEach((row, j) =>
        [...row].forEach((c, i) => {
          if (c > ' ') g.fillRect((i - 4) * k - grow, j * k - grow, k + grow * 2 + 0.6, k + grow * 2 + 0.6)
        }),
      )
    }
    g.restore()
  }
  // 객석에서 제일 먼저 부딪히는 내 두 손. since 는 마지막으로 친 뒤 지난 시간, me 는 내가 앉은 자리다.
  function myHands(g, since, me) {
    const k = me.size / 40,
      gap = Math.min(1, since / 0.14)
    for (const side of [-1, 1])
      myHand(g, me.x + side * k * (3.6 + gap * 5), me.y + me.size * 0.7, k, side, side * (0.12 + gap * 0.2))
  }

  // 막이 내린 뒤. 제목은 객석에서 들린 소리이고, 단추는 부모가 하는 말이다. 클수록 모르는 척해 줘야 한다.
  const bows = {
    win: {
      seal: '환호',
      face: 'cheer',
      title: '“와아아아!”',
      go: ['“우리 {딸}이에요/예요!” 하고 자랑하기', '모르는 척 엄지만 들기', '“고생했어.” 한마디만 하기'],
      noise: 'cheer',
    },
    ok: {
      seal: '박수',
      face: 'smile',
      title: '짝짝짝짝짝!',
      go: ['“잘했어!” 세 번 말하기', '“뭐, 잘하던데?” 하기', '“배 안 고파?” 물어보기'],
      noise: 'success',
    },
    fail: {
      seal: '토닥',
      face: 'quiet',
      title: '“괜찮아! 괜찮아!”',
      go: ['떡볶이 먹고 들어가기', '아무 말 없이 치킨 시키기', '“뭐 먹고 싶어?” 하기'],
      noise: 'heart',
    },
  }
  // 시작하기 전. 아이는 커튼 틈이나 운동장 끝에서 우리를 찾고, 고등학생은 벌써 자리에 있다.
  function waiting(g, t, show) {
    const { height: h } = g.canvas,
      y = year(s),
      kid = setting(g, 0, show, setOf().dim * 0.8),
      { cam } = kid
    if (y === 2) {
      const peep = still() ? 1 : within(Math.sin(t * 1.25 + 0.4) * 1.7 + 0.5, 0, 1)
      g.save()
      // 오른쪽 막의 앞자락. 이 선 왼쪽으로 나온 만큼만 보인다.
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(cam.x(0.828), 0)
      g.lineTo(cam.x(0.862), cam.y(0.72))
      g.lineTo(0, cam.y(0.72))
      g.clip()
      body(g, 'walk', { ...kid, x: cam.x(0.85) + kid.size * (0.24 - peep * 0.22) }, { flip: true })
      g.restore()
    }
    if (y === 3) body(g, 'walk', { x: cam.x(0.66), floor: cam.y(0.69), size: h * 0.3 }, { flip: true })
    if (y > 6) {
      const act = acts[show.key] || acts.song
      if (setOf().bust) drawKid(g, 'kids', kid.x - kid.size / 2, kid.floor - kid.size, kid.size)
      else body(g, 'desk', kid)
      act.front?.(g, kid, 0, { ...show, grade: 'fail' }, 0)
    }
    crowd(g, t, '', fallOf({ year: y }).few)
    if (y === 5) pillar(g, t, 1)
    else ours(g, 'smile', 'smile')
  }
  // 아무것도 안 하고 끝까지 본 무대
  function quietly(g, t, show) {
    stagePic(g, t, show)
    crowd(g, t, show.loud, show.few)
    ours(g, t > POSE[0] ? 'cry' : t > CRISIS[0] ? 'watch' : 'smile', t > CRISIS[0] ? 'watch' : 'smile')
  }
  function bowView(item, day) {
    const r = item.show,
      shot = r.shot || { seat: 'shoot', kind: 'late', t: 5.3, x: 9 },
      by = bows[r.grade] || bows.ok,
      eyes = shot.kind === 'eyes',
      [line] = outcomeOf(shot)
    enter('bow', { place: setOf().place, who: 'none' })
    write(
      `<div class="yr-bow" data-grade="${r.grade}">` +
        (r.grade === 'win' && !still()
          ? `<div class="yr-confetti" aria-hidden="true">${confetti()}</div>`
          : '') +
        `<figure class="yr-shot"${eyes ? ' data-eyes' : ''}><canvas width="640" height="${narrow() ? 370 : 470}" role="img" ` +
        `aria-label="${tell(s, '무대에 선 {아이}')}"></canvas><b class="yr-seal">${by.seal}</b>` +
        `<figcaption>${quote(tell(s, line, { 번: counts[shot.n] || '몇' }))}</figcaption></figure>` +
        wall() +
        `<div class="yr-news"><div class="yr-lead"><div class="tag">${r.name}, ${r.act}</div><h1>${by.title}</h1></div>` +
        `<p>${quote(r.text)}</p>${movedRow(r.moved)}${nextFall(day)}` +
        `${btn(tell(s, by.go[level()]), () => done(), 'yr-go')}</div></div>`,
    )
    const g = $('paper').querySelector('canvas').getContext('2d')
    // 휴대폰에서는 단추까지 한 화면에 넣는다. 글이 아주 길면 글과 여백을 먼저 조이고, 남은 만큼 사진을 낮춘다.
    const over = () => document.documentElement.scrollHeight - innerHeight
    if (narrow() && over() > g.canvas.clientHeight - 140) $('paper').firstElementChild.classList.add('yr-tight')
    if (narrow() && over() > 0) {
      const tall = Math.max(104, g.canvas.clientHeight - over())
      g.canvas.height = Math.floor((g.canvas.width * tall) / g.canvas.clientWidth)
      g.canvas.style.height = tall + 'px'
    }
    // 그림이 늦게 오는 휴대폰을 위해 몇 번 다시 그린다.
    const develop = (again) => {
      if (eyes || !paints[shot.seat]) quietly(g, shot.t, r)
      else paints[shot.seat](g, shot.t, shot, { ...r, loud: r.grade, few: fallOf(day).few })
      if (again) later(260, () => develop(again - 1))
    }
    develop(14)
    music('warm')
    sound(by.noise)
  }
  // 다음 가을을 미리 알려 준다. 한 해 동안 저녁에 무엇을 시킬지 이때부터 달라진다.
  function nextFall(day) {
    const next = stageDays.find((d) => d.year === day.year + 1)
    if (!next)
      return '<p class="yr-next"><b>내년 가을에는 무대가 없어요</b><span>고3이라서요. 이번이 마지막 무대였어요.</span></p>'
    const hobs = [...new Set(next.acts.filter((a) => a.hob).map((a) => hobbies[a.hob][0]))].join(', '),
      subs = [...new Set(next.acts.filter((a) => !a.hob).map((a) => subjectName(skills.indexOf(a.stat))))].join(', ')
    const ways = [
      hobs && `‘시간표 바꾸기’에서 저녁에 ${particleOn(hobs)} 넣어 두${subs ? '거나' : '면'}`,
      subs && `${particleOn(subs)} 잘하면`,
    ].filter(Boolean)
    return (
      `<p class="yr-next"><b>내년 가을은 ${tell(s, next.name)}</b>` + `<span>${ways.join(' ')} ${tell(s, '{아이}이/가 무대에서 덜 떨어요.')}</span></p>`
    )
  }
  const particleOn = (word) => word + particle(word, '을/를')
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
  const townPic = (i) => pic(townPics[i])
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
      ours || (leaving() && to[2] >= towns[s.area][2]),
    )
  }
  // 집을 비워 줘야 하는 달에는 월세가 더 싼 집만 고를 수 있고, 안 가겠다는 단추가 없다.
  const leaving = () => on(s, 'evict')
  const moveAsk = (size) =>
    leaving()
      ? say('partner', 'uneasy', size, '여기보다 월세 싼 데로만 보자. 오늘은 정하고 가야 돼.')
      : say('partner', 'smile', size, '한 집만 물어보고 가자. 묻는 건 공짜잖아.')
  const stayHere = (cls) => (leaving() ? '' : btn('“그냥 여기 살자.”', () => render(), cls))
  const moveFear = [
    '이사 가면 {친구}이랑/랑 학교 같이 못 가?',
    '전학은 아니지? {친구}한테는 뭐라고 말해?',
    '전학은 싫어. 급식 같이 먹을 애들 이제 겨우 생겼어.',
  ]
  const dealIntro = () =>
    moveAsk(64) +
    say('child', 'uneasy', 64, tell(s, moveFear[level()]), 'yr-back') +
    '<p class="yr-blank">유리창에서 동네를 하나 눌러 보세요.<br>이사하면 통장에 얼마가 남는지 바로 나와요.</p>' +
    stayHere('pale wide')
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
    showDown()
  }
  function closeTown() {
    const deal = pressTown(-1)
    deal.innerHTML = dealIntro()
    delete deal.dataset.open
    showDown()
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
      // 보증금을 돌려받으면 은행이 먼저 줄을 선다. 이 줄이 빠지면 남는 돈이 안 맞아 보인다.
      (cash.repaid > 0 ? line('남은 대출 갚기', signed(-cash.repaid)) : '') +
      line('새 집 보증금', signed(-towns[i][1])) +
      line('이사비와 복비', signed(-cash.cost)) +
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
      stayHere('text wide')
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
  const months = ['', '한', '두', '석', '넉', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
  function laterMonth(i, deal) {
    const after = structuredClone(s)
    Object.assign(after, { area: i, debt: deal.debt, 현금: deal.after })
    delete after.flags.small
    delete after.flags.rentCut
    const m = monthMoney(after, true),
      last = m.net < 0 ? Math.floor(deal.after / -m.net) : 99
    m.warn =
      last > 24
        ? ''
        : `이대로면 통장이 ${last ? (months[last] ? months[last] + ' 달' : last + '달') + ' 만에 바닥나요' : '한 달을 못 버텨요'}.`
    return m
  }
  const laterLines = (m, deal, line) =>
    line(
      '매달 남는 돈',
      `${signed(monthMoney(s, true).net)} → <span class="yr-${m.net < 0 ? 'worse' : 'better'}">${signed(m.net)}</span>`,
    ) +
    (deal.debt
      ? line(`은행에 다달이 갚는 돈 <small>이자 ${m.interest}만</small>`, comma(m.repay + m.interest) + '만')
      : '') +
    (m.warn ? `<p class="yr-worse">${m.warn}</p>` : '')
  function blockedMove(cash, loan) {
    if (s.flags.moved === s.turn) return '이번 달에 벌써 한 번 이사했어요.'
    if (leaving() && !loan.eligible) return '여기보다 월세가 비싸서 지금은 못 가요.'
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
      tell(s, '{아이}은/는 {친구}과/와 멀어지고, 도장을 찍으면 되돌릴 수 없어요.') +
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
    '여기 내 방이야? {나}, 침대는 창문 쪽!',
    '그래서 와이파이 비밀번호 뭐야?',
    '학교까지 몇 분 걸려? 더 일찍 일어나야 돼?',
  ]
  function noodleView(moved) {
    // 이삿날 그림의 창밖에는 남산타워가 있다. 서울과 가까운 동네가 아니면 거실 그림을 쓴다.
    const place = [0, 1, 2, 7].includes(s.area) ? 'moving' : 'living'
    enter('noodle', { place, who: 'family', face: 'cheer', tone: 'smile' })
    $('stamp').innerHTML =
      `<div class="yr-table" aria-hidden="true">${['가위', '가위', '진짜 가위'].map((t) => `<span>${bowl()}<b>${t}</b></span>`).join('')}</div>`
    $('caption').innerHTML =
      '<p>이삿짐 상자를 밥상 삼아 짜장면을 비볐다. 포장을 뜯을 가위가 없어서 손으로 뜯었다. ‘가위’라고 쓴 상자가 세 개나 되는데 다 열어 봐도 없었다.</p>' +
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
    3: '이제 초등학교에서 제일 높은 학년이다',
    4: '교복을 크게 샀다. 3년은 입혀야 한다',
    5: '방문을 열면 “노크 좀”부터 한다',
    6: '크다던 교복이 벌써 짧아졌다',
    7: '고등학교 교복을 새로 샀다. 이제 진짜 입시다',
    8: '고2가 됐다. 학교 시험을 정말 잘 봐야 하는 해다',
    9: '고3이 됐다. 집에서 다들 조심조심 다닌다',
    10: '한 해 더 해 보기로 했다. 교복은 이제 안 입는다',
  }
  const yearCard = (z) =>
    `<div class="yr-year">${face('child', year(z) < 9 ? 'cheer' : 'school', narrow() ? 64 : 84, z)}` +
    `<div><small>${year(z) > 9 ? '다시 3월' : '3월, 새 학년'}</small><b>${year(z) > 9 ? '재수' : grades[year(z)]}</b>` +
    `<p>${quote(yearLines[year(z)] || '새 학년이 됐다').replace('. ', '.<br>')}</p></div></div>`

  // ── 떴다 사라지는 종이 ────────────────────────────────
  function monthSlip(m) {
    if (m.small) return cashLine(m)
    const now = month(m),
      only = typeof yearlyBills !== 'undefined' && yearlyBills[now],
      rows = m.rows || [],
      cost = (name) => -(rows.find(([k]) => k === name)?.[1] || 0),
      // 야근과 주말 일로 더 들어온 돈
      extra = rows.filter(([k, v]) => /야근|주말 일/.test(k) && v > 0),
      extraName = extra.length > 1 ? '야근과 주말 일' : tell(s, extra[0]?.[0] || ''),
      more = extra.length && `${extraName} ${comma(sum(extra.map(([, v]) => v)))}만`
    // 나간 돈을 덩어리로 나눈다. 빠듯한 집은 학원비가 아니라 월세가 범인일 때가 많다.
    const rent = cost('월세와 관리비'),
      living = cost('생활비'),
      lesson = (m.tuition || 0) + (m.repeat || 0),
      fees = cost('고등학교 등록금'),
      debt = cost('대출 갚기') + cost('이자'),
      fund = cost('대학 통장에 넣기'),
      // ‘설날 세뱃돈과 차례상’은 칸이 좁아 ‘설날’만 적는다.
      extraBill = only ? [only[0].split(/과 |와 | 세뱃| 차례/)[0], only[1]] : ['', 0]
    const rest = m.spent - rent - living - lesson - fees - debt - fund - extraBill[1]
    const parts = [
      ['월세', rent],
      // 생활비는 동네를 고를 때 본 그 숫자다. 취미와 차비를 섞으면 첫 달부터 다른 돈이 된다.
      ['생활비', living],
      ['학원비', lesson],
      ['등록금', fees],
      // 칸이 여덟이면 긴 이름이 한 줄에 못 선다.
      [fees && debt && fund ? '그 밖에' : '취미와 차비', rest],
      ['대학 통장', fund],
      ['빚 갚기', debt],
      extraBill,
    ].filter(([k, v]) => v || k === '학원비')
    const part = ([k, v]) => `<li><small>${k}</small><b>${v ? comma(v) + '만' : '0원'}</b></li>`
    const line = (name, n, cls = '') => `<p class="${cls}"><span>${name}</span><b>${signed(n)}</b></p>`
    return (
      `<div class="yr-slip yr-cash" data-n="${parts.length}"><h3>${now}월 가계부</h3>` +
      line(`들어온 돈${more ? ` <small>${more}</small>` : ''}`, m.income) +
      line('나간 돈', -m.spent) +
      (rows.length ? `<ul>${parts.map(part).join('')}</ul>` : '') +
      line(m.net < 0 ? '모자란 돈' : '남은 돈', m.net, 'yr-total ' + (m.net < 0 ? 'yr-minus' : 'yr-plus')) +
      '</div>'
    )
  }
  // 별일 없는 달의 가계부는 한 줄이면 된다. 큰 것은 flow.js 가 달라진 달에만 편다.
  function cashLine(m) {
    const n = Math.round(m.net),
      word = n > 0 ? '남았다' : n < 0 ? '모자랐다' : '딱 맞게 썼다'
    return (
      `<div class="yr-slip yr-line-slip" data-n="${Math.sign(n)}">${sign('현금', 22)}<p>${month(m)}월 살림, ` +
      `${n ? `<b>${comma(n)}만 원</b> ${word}` : `<b>${word}</b>`}</p></div>`
    )
  }
  // 지난번과의 차이는 점수 아래에 도장으로 하나씩 찍히고, 많이 움직였으면 큰 도장이 마지막에 찍힌다.
  // 시험은 지난 시험과, 학기말 성적표는 지난 학기와 견준다. 무엇과 견줬는지(slip.than)를 안 적으면 앞뒤가 안 맞아 보인다.
  function examSlip(slip) {
    const gap = Math.round(slip.diff || 0),
      seal =
        gap >= 4 || slip.mean >= 92 ? '참 잘<br>했어요' : gap <= -4 || slip.mean < 50 ? '부모님<br>확인' : ''
    const rows = slip.rows || []
    const mark = (d, i) =>
      d
        ? `<em class="yr-${d > 0 ? 'up' : 'down'}" style="--i:${i}">${d > 0 ? '▲' : '▼'}${round(Math.abs(d))}</em>`
        : ''
    const than = gap && slip.than ? `<small>${slip.than}</small>` : ''
    return (
      `<div class="yr-slip yr-exam"><h3>${slip.name || '성적표'}</h3>` +
      (slip.mean == null
        ? ''
        : `<p class="yr-mean"><i>평균</i> <b>${Math.round(slip.mean)}</b>` +
          `<span>${mark(gap, rows.length)}${than}</span></p>`) +
      (seal ? `<i class="yr-ink"${gap < 0 || slip.mean < 50 ? ' data-low' : ''}>${seal}</i>` : '') +
      `<ul>${rows
        .map((r, i) => {
          const sub = typeof r.sub === 'number' ? subjectName(r.sub) : r.sub
          // 시험은 그대로인데 성적이 내린 까닭이 수행평가인 때가 많다.
          const parts =
            r.paper != null && r.work != null
              ? `<small class="yr-parts">시험 ${Math.round(r.paper)}<br>수행 ${Math.round(r.work)}</small>`
              : ''
          // 등급은 과목 이름 옆에, 오르내린 점수는 점수 옆에 적는다. 줄이 늘면 낮은 그림 밖으로 종이가 잘린다.
          const unit = r.grade === '등급',
            grade = r.grade ? `<small>${String(r.grade).replace('쯤', '')}</small>` : ''
          return (
            `<li><span>${sub}${unit ? '' : ' ' + grade}</span>` +
            `<p><b>${r.score}</b>${unit ? grade : ''}${mark(r.diff, i)}</p>${parts}</li>`
          )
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

  return {
    holidayView,
    summerView,
    stageFormView,
    stageDayView,
    moveView,
    yearCard,
    monthSlip,
    examSlip,
    noteSlip,
    heightSlip,
  }
})()
