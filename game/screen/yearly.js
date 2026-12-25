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
  gradView,
  uniformView,
  yearEndView,
  yearTools,
} = (() => {
  // ── 함께 쓰는 도우미 ──────────────────────────────────
  // 다른 파일의 함수가 빠져도 화면은 열린다.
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
  let turned = 0
  // 화면을 통째로 쓴다. 모양은 data-view 를 보고 yearly.css 가 바꾼다.
  function enter(name, scene, date) {
    turned++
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
    const mine = turned,
      at = $('book').dataset.view
    setTimeout(() => mine === turned && $('book').dataset.view === at && fn(), ms)
  }
  // 숫자를 누르면 그 카드를, 엔터를 누르면 하나뿐인 단추를 누른 것으로 친다.
  document.addEventListener('keydown', (e) => {
    const at = $('book').dataset.view || ''
    if (!at.startsWith('yr-') || e.ctrlKey || e.metaKey || e.altKey || $('pop').open) return
    if (/^[1-9]$/.test(e.key)) document.querySelectorAll('.yr-flyer, .yr-act, .ye-memo, .ye-card')[e.key - 1]?.click()
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON')
      document.querySelector('#shell .yr-go')?.click()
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
      ad: ['오션뷰 (화장실 창문 기준)', '사춘기 동반 가능', '셋이 시간 되는 날, 딱 3일'],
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
      '냉동실에 넣어 둔 하드 열두 개가 3일 만에 없어졌다.',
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
    if (i === 4) artLoad(['moments6', 'moments7'])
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
    // 초6과 중2의 여름은 사진부터 찍는다. 찍기 싫다고 했으면 여기로 돌아온다.
    if (typeof snapDay !== 'undefined' && !item.watched && (item.shot || playDays.summerOn(s))) return snapDay.summer(item)
    const r = typeof endHoliday === 'function' ? endHoliday(s) : null
    if (!r) return done()
    save()
    const look = summers[r.i] || {},
      lines = r.quiet ? [hushAfter[r.i] || '']
        : r.i === 4 && (on(s, 'separate') || s.holiday?.tripScene?.id === 'w-trip-two')
          ? ['둘이 간 여행이라 사진을 번갈아 찍었다. 한 장씩 넘기면 나는 자꾸 나타났다 사라진다.']
          : r.i === 4 && s.holiday?.tripScene
            ? ['짐을 다 풀고 나니 가방 바닥에서 모래가 조금 나왔다. {아이}이/가 손바닥으로 쓸어 모았다.', '집에 와서 사진을 넘기다 둘 다 같은 데서 멈췄다. “그거 나한테도 보내 줘.”']
            : aftermath[r.i] || [''],
      mood = r.quiet ? 'quiet' : look.face || 'cheer',
      // 같은 여름을 두 번 보내도 뒷이야기는 다르다.
      nth =
        level() +
        pastSummers().filter((h) => h.kind === r.i && h.turn < s.turn - 1 && stage(h) === stage(s)).length
    enter('photo', {
      place: r.i === 4 && (s.holiday?.tripScene || on(s, 'separate')) ? r.place : summerPlace(r.i),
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
  // 초5와 중3은 있었던 일과 등수를 한 장으로 본다(rankView).
  // 중1과 고1은 집에서 하는 연습 → 말이 막힌 발표(talkView) → 그날 있었던 일 → 등수.
  // 고2는 집에서 하는 연습 → 부모석 → 박수 → 그날 있었던 일 → 등수 → 셋이 찍는 사진(threeView).
  // 셈과 등수, 발표 글, {이웃}은 yeardays.js 에 있다.
  // paper 신청서가 온 날, sheet 순서지(셋째 줄이 우리 아이), just 바로 앞 순서, watch 보는 동안, ends 끝난 직후
  const falls = {
    2: {
      paper:
        '{아이} 가방 맨 밑에서 젖은 종이가 나왔다. 방학 전에 받은 학예회 신청서인데 내일까지 내야 한다. 왜 이제 말하냐고 했더니 까먹었다고 한다.',
    },
    3: {
      paper:
        '마지막 운동회라 6학년은 다 하나씩 맡아야 한다. {아이}이/가 신청서를 식탁에 펴 놓고 내 손에 연필을 쥐여 줬다. “{나}이/가 골라. 나는 다 하고 싶어서 못 고르겠어.”',
    },
    4: {
      paper:
        '교복을 빨려다가 주머니에서 구겨진 발표회 신청서를 찾았다. 하나는 꼭 해야 한다고 적혀 있는데 {아이}은/는 아무거나 상관없단다. 나더러 고르라는 소리다.',
    },
    5: {
      paper:
        '밤 열 시에 {아이}이/가 축제 신청서를 내밀더니 아무거나 골라 달라고 하고 방문을 닫았다. 뭐가 하고 싶냐고 물어봐도 대답이 없어서 문 앞에 서서 읽어 봤다.',
      at: 'shutDoor',
      who: 'meOnly',
    },
    6: {
      paper:
        '아침밥을 푸는데 {아이}이/가 물었다. “나 합창 대회 때 뭐 할까?” 나한테 뭘 물어본 게 하도 오랜만이라 밥을 푸다 말고 신청서부터 읽었다.',
      at: 'kitchen',
    },
    7: {
      paper:
        '“이거 하면 생기부에 들어간대.” {아이}이/가 먼저 그렇게 말하니까 나는 할 말이 없었다. 이왕이면 하고 싶은 걸로 했으면 좋겠다.',
      few: true,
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
      sit: '{아이}이/가 내준 의자에 앉는다',
      watch: '{아이}이/가 의자를 내주고 얼른 제자리로 돌아갔다. 내년에는 이런 모습을 못 본다고 생각하니 눈을 떼기가 아까웠다.',
      few: true,
      // 셋 다 무대에 서는 일이 아니다. 무엇을 했고 어떻게 끝났는지에 맞춰 [끝난 모습, 단추, 손뼉을 친 뒤]
      ends: {
        food: {
          win: ['마지막 컵이 팔렸다. {아이}이/가 빈 냄비를 들어 보였다.', '손뼉을 친다', '내가 손뼉을 치자 줄 섰던 사람들이 따라 쳤다. “여기 떡볶이 맛있다.”'],
          ok: ['마지막 컵까지 다 팔렸다. {아이}이/가 그제야 국자를 내려놓았다.', '손뼉을 친다', '내가 손뼉을 치자 기다리던 손님들도 따라 쳤다. “기다린 만큼 맛있네.”'],
          fail: ['장사가 끝났다. 냄비에 떡볶이가 반이나 남았다.', '그래도 손뼉을 친다', '내가 손뼉을 치자 같은 반 애들도 따라 쳤다. “괜찮아, 고생했어.”'],
        },
        radio: {
          win: ['마지막 사연까지 다 읽었다. {아이}이/가 마이크를 껐다.', '손뼉을 친다', '내가 손뼉을 치자 복도에 서 있던 부모들이 따라 쳤다. “목소리 참 좋다.”'],
          ok: ['방송이 끝났다. {아이}이/가 마이크를 끄고 머리를 긁었다.', '손뼉을 친다', '내가 손뼉을 치자 애들이 웃으면서 따라 쳤다. “오늘 방송 웃겼어!”'],
          fail: ['방송이 끝났다. 끝까지 남아서 들은 사람은 몇 명 안 된다.', '그래도 손뼉을 친다', '내가 손뼉을 치자 남아 있던 애들도 따라 쳤다. “끝까지 하느라 고생했어.”'],
        },
        cafe: {
          win: ['마지막 주문까지 받았다. {아이}이/가 앞치마를 벗었다.', '손뼉을 친다', '내가 손뼉을 치자 손님들이 따라 쳤다. “영어를 참 잘하네.”'],
          ok: ['카페 문을 닫을 시간이다. 물은 다 팔렸는데 쿠키는 그대로 남았다.', '손뼉을 친다', '내가 손뼉을 치자 손님들이 웃으면서 따라 쳤다. “물 잘 마셨어요.”'],
          fail: ['카페 문을 닫을 시간이다. {아이}이/가 의자를 하나씩 접는다.', '그래도 손뼉을 친다', '내가 손뼉을 치자 늦게 온 손님들도 따라 쳤다. “진작 들어올걸 그랬네.”'],
        },
      },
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
  const soreSkit = [
    '요즘 학교에서는 서먹하다면서도 토요일마다 {친구}이/가 와서 둘이 연습했다. 방문 너머로 누가 틀렸는지 따지는 소리가 나다가, 조금 있으면 또 둘이 웃었다.',
    '문 앞에 과자 놓고 오기',
    'roomDay',
    'friend',
    'home',
  ]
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
    artLoad([kidMini(), 'home', 'grow', ...cast])
    // 무대 그림을 줄 맨 앞에 세운다. 순서지 옆 사진이 열릴 때 이미 와 있어야 한다.
    photo.css(setOf().place, s)
    if (item.show) return playDay(item, day)
    const act = signedAct(day)
    // 9월에 신청서를 못 받은 집(고1부터 시작했거나 예전에 저장한 집)은 이날 그때로 잠깐 돌아가 고른다.
    if (!act) return formView(item, day)
    goOn(item, day, act)
    return quick(day) ? playDay(item, day) : homeView(item, day)
  }
  // 결과 한 장으로 끝나는 해
  const quick = (day) => day.year < 8 && !yearDays.talkOn(day.year)
  // 집에서 하는 연습까지 보고 난 다음. 하다 만 것은 그 자리부터 이어진다.
  function playDay(item, day) {
    if (item.show.shot) return bowView(item, day)
    if (item.show.open && yearDays.talkOn(day.year)) return talkView(item, day)
    if (day.year === 8) return dayView(item, day)
    closeStage(item, { kind: 'eyes' }, year(s) === 2 ? '신뢰+2' : '신뢰+1')
    bowView(item, day)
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
    $('caption').innerHTML = `<p>${quote(paperOf(day))}</p>${narrow() ? '' : wall()}`
    write(
      `<div class="yr-form yr-three"><h1>${tell(s, day.name)} 신청서</h1><p class="yr-rule"><b>하나만 고르세요</b></p>` +
        actsOf(day).map((act, n) => actCard(act, n, () => signUp(item, day, act, n))).join('') +
        '</div>',
    )
    squeeze()
    sound('page')
  }
  // 지난 무대가 해마다 한 장씩 붙는 벽. 실제로 서는 해만 칸이 있다. 예전에 다른 해에 선 무대가 저장에 있으면 그 칸도 연다.
  function wall() {
    const past = s.flags.stages || [],
      of = (y) => past.filter((r) => Math.floor(r.turn / 12) === y).at(-1)
    const cell = ({ year: y }) => {
      const old = of(y),
        now = y === year(s)
      const by = old && bows[old.grade]
      return (
        `<span class="yr-peg"${by ? ` data-grade="${old.grade}"` : ''}${now ? (by ? ' data-new' : ' data-now') : ''}` +
        `${by ? ` title="${tell(s, old.name)}, ${tell(s, old.act)}"` : ''}>` +
        (by ? face('child', old.calm && by.face === 'cheer' ? 'home' : by.face, 40, { ...s, turn: old.turn }) : `<i>${now ? '?' : ''}</i>`) +
        `<small>${by ? yearDays.prizeOf(old) || by.seal : grades[y]}</small></span>`
      )
    }
    return `<div class="yr-wall" aria-label="그동안 선 무대">${stageDays.filter((d) => yearDays.stageOn(d.year) || of(d.year)).map(cell).join('')}</div>`
  }
  // 이 순서를 위해 해 둔 일. 저녁에 시킨 달은 여덟 달까지 쌓이고, 과목은 다섯 단계로 본다.
  function prepOf(act) {
    if (act.hob) {
      const n = yearDays.practiced(s, act)
      return [`저녁에 ${hobbies[act.hob][0]}`, Math.min(8, n), 8, n ? monthsSaid(n) + ' 했어요' : '안 했어요']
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
  // 결과는 무대에 서는 날 정해진다. 도중에 창을 닫아도 무대에 두 번 서지 않는다.
  // 중1과 고1의 발표는 부모석에서 돌아온 뒤에 정한다. 그때까지는 open 이다.
  function goOn(item, day, act) {
    item.show = { key: act.key, act: tell(s, act.name), name: tell(s, day.name), place: day.place, turn: s.turn, flair: flairOf(act), helps: yearDays.helps(s, act), hint: stageHint(s, act) }
    if (yearDays.talkOn(day.year)) Object.assign(item.show, { open: true, grade: 'ok', moved: [] })
    else settle(item)
    save()
  }
  function settle(item, hand = 0) {
    const r = playStage(s, item.show.key, hand)
    Object.assign(item.show, r, { open: false })
    // 앨범과 냉장고에도 그날 그 얼굴로 남긴다.
    if (heavy() && s.log[0]?.face === 'cheer') s.log[0].face = 'home'
    if (heavy()) s.flags.stages.at(-1).calm = true
  }
  function signUp(item, day, act, n) {
    if (item.show || signedAct(day)) return
    const late = month(s) === 10
    s.flags.stagePick = { turn: s.turn, key: act.key }
    if (late) goOn(item, day, act)
    save()
    $('paper')
      .querySelectorAll('.yr-act')
      .forEach((card, k) => card.classList.add(k === n ? 'yr-signed' : 'yr-passed'))
    sound('stamp')
    later(still() ? 0 : 780, () => (late ? (quick(day) ? playDay(item, day) : homeView(item, day)) : pinnedForm(day, act)))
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
    const news = yearDays.rivalNews(s)
    // 휴대폰에서는 방금 읽은 글을 또 적지 않는다.
    $('caption').innerHTML = narrow() ? wall() : `<p>${quote(paperOf(day))}</p>${wall()}`
    write(
      `<div class="yr-form yr-done"><h1>${tell(s, day.name)} 신청서</h1>` +
        actCard(act, day.acts.indexOf(act), () => {}).replace('yr-act', 'yr-act yr-signed') +
        `<p class="yr-next"><b>무대는 10월 ${week}예요</b><span>${tell(s, way)}</span></p>` +
        (news ? `<p class="yr-foe">${face('rival', 'smile', 40)}<span>${news}</span></p>` : '') +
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
    // 단짝과 틀어져 있는 동안에는 웃는 소리만 난다고 하지 않는다.
    const apartPals = !hush && item.show.key === 'skit' && s.affair && ['three', 'cut'].includes(s.affair.id)
    const [text, go, place, who, look] = hush || (apartPals ? soreSkit : rehearsals[item.show.key]) || []
    if (!text) return playDay(item, day)
    // area 는 지금 사는 동네의 길이다.
    const at = place === 'area' ? 'area:' + s.area : place
    enter('home', { place: at, who, face: look || 'smile', turn: s.turn - 1 }, '그동안 집에서는')
    $('caption').innerHTML = `<p>${quote(tell(s, text))}</p>${readiness(item.show)}`
    $('under').innerHTML = btn(go, () => playDay(item, day), 'yr-go')
    squeeze()
  }
  // 세 달 동안 해 둔 것이 무대에 어떻게 닿는지 한 줄씩. 보탬이 된 것과 모자란 것을 색과 말로 가른다.
  const readyWords = { 1: '도움', 0: '보통', '-1': '아쉬움' }
  const readiness = ({ helps, hint }) =>
    !helps
      ? ''
      : `<ul class="yr-ready">${helps.map((h) => `<li data-by="${h.by}"><small>${h.name}</small><b>${tell(s, h.word)}</b><i>${readyWords[h.by]}</i></li>`).join('')}</ul>` +
        `<p class="yr-hint">${tell(s, '무대를 앞둔 {아이}은/는')} <b>${hint}</b></p>`
  // 고2 축제 날. 왼쪽은 부모가 본 것, 오른쪽은 손에 든 순서지다. 휴대폰에서는 순서지 없이 글만 읽는다.
  function dayView(item, day) {
    const fall = fallOf(day),
      [first, just, after] = fall.sheet
    if (narrow())
      return sceneView({
        title: tell(s, day.name),
        text: tell(s, day.text),
        picks: [{ say: tell(s, fall.sit), auto: true, go: () => seatView(item, day) }],
        draw: (g, t) => waiting(g, t, item.show),
      })
    enter('day', { place: setOf().place, who: 'none' })
    $('caption').innerHTML = `<h1>${tell(s, day.name)}</h1><p>${quote(tell(s, day.text))}</p>`
    const row = ([what, who], cls = '') => `<li class="${cls}"><b>${what}</b><span>${who}</span></li>`
    const mine = [item.show.act, s.name]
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
  const cast = 'startled uneasy cheer kids momdad1 momdad2 buddy buddy2'.split(' ')
  const faces = () => {
    const kid = level() + (s.family.girl ? 0 : 4)
    return [
      ...['startled', 'uneasy'].map((name) => [name, kid]),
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

  // ── 한 장면 ───────────────────────────────────────────
  // 그림 한 장과 글, 단추 몇 개. 글은 눌러야 넘어간다. draw(g, 초) 가 그림을 그리고, 화면을 떠나면 저절로 멈춘다.
  // picks 는 [{ say, go, soft, auto }] 이고 auto 는 자동 플레이가 누를 단추다.
  function sceneView({ place = setOf().place, tag = '', title = '', text = '', html = '', picks = [], draw, least = 130, label = '{아이}' }) {
    enter('bow', { place, who: 'none' })
    // 자동 플레이는 맨 앞의 단추를 누른다.
    const list = autoOn() ? [...picks].sort((a, b) => !!b.auto - !!a.auto) : picks
    write(
      `<div class="yr-bow"><figure class="yr-shot" style="transform:none"><div class="yr-print"><canvas width="640" height="${narrow() ? 560 : 500}" role="img" aria-label="${tell(s, label)}"></canvas></div></figure>` +
        `<div class="yr-news">${tag || title ? `<div class="yr-lead">${tag ? `<div class="tag">${tag}</div>` : ''}${title ? `<h1>${title}</h1>` : ''}</div>` : ''}` +
        (text ? `<p class="yr-tale">${quote(text)}</p>` : '') +
        html +
        `<div class="yr-picks">${pickRow(list)}</div></div></div>`,
    )
    const root = $('paper').firstElementChild,
      from = performance.now()
    fitScene(root, least)
    const c = root.querySelector('canvas')
    let last = -99
    const frame = (now) => {
      if (!c.isConnected) return
      if (now - last > (still() ? 300 : 60)) {
        last = now
        draw(c.getContext('2d'), Math.max(0, now - from) / 1000)
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
    return root
  }
  // 앞 장면의 단추를 누르던 손가락이 새 단추까지 누르지 않게 잠깐은 받지 않는다.
  const pickRow = (list, born = performance.now()) => list.map((v) => btn(v.say, () => performance.now() - born > 250 && v.go(), 'yr-go' + (v.soft ? ' yr-soft' : '')).replace('<button', v.auto ? '<button data-auto' : '<button')).join('')
  // 글과 단추가 다 들어가고 남는 자리에 그림을 맞춘다.
  function fitScene(root, least) {
    const c = root.querySelector('canvas')
    root.classList.remove('yr-tight')
    Object.assign(c.style, { height: 'auto' })
    c.height = narrow() ? 560 : 500
    fitShot(least)
  }
  // ── 부모석 ────────────────────────────────────────────
  // POSE 는 결과가 얼굴로 드러나는 때, CRISIS 는 그 앞에서 멈칫하는 때다. 결과를 보기 전의 장면은 CRISIS 전까지만 그린다.
  const SHOW = 6.6,
    CRISIS = [3.9, 4.7],
    POSE = [4.7, 5.9]
  const calmTime = (t) => 3.6 - Math.abs((t % 7.2) - 3.6)
  // 셋이 찍은 사진이 남긴 것. [사진 밑에 붙는 글, 덤]
  const outcomes = {
    three: {
      best: ['셋이 찍은 사진이 잘 나왔다. {아이}이/가 자기한테도 보내 달라고 했다.', '신뢰+2'],
      me: ['셋이 찍은 사진에서 나만 눈을 감았다. 그런데 {아이}이/가 이게 제일 좋다고 한다.', '신뢰+1'],
      mate: ['셋이 찍은 사진에서 {짝}만 눈을 감았다. {아이}이/가 “원래 저 표정이잖아” 하면서 웃었다.', '신뢰+1'],
      kid: ['셋이 찍은 사진에서 {아이}만 눈을 감았다. 지워 달라는데 아까워서 안 지웠다.', '부부+1'],
      two: ['셋이 찍은 사진에서 둘이 눈을 감았다. 다들 웃고 있어서 그냥 갖고 있기로 했다.', '부부+1'],
    },
    // {짝}과 따로 사는 집은 둘이 찍는다.
    pair: {
      best: ['둘이 찍은 사진이 잘 나왔다. {아이}이/가 자기한테도 보내 달라고 했다.', '신뢰+2'],
      me: ['둘이 찍은 사진에서 나만 눈을 감았다. 그런데 {아이}이/가 이게 제일 좋다고 한다.', '신뢰+1'],
      kid: ['둘이 찍은 사진에서 {아이}만 눈을 감았다. 지워 달라는데 아까워서 안 지웠다.', '신뢰+1'],
      two: ['둘이 찍은 사진에서 둘 다 눈을 감았다. 다시 찍자고 했더니 {아이}이/가 이게 더 좋단다.', '신뢰+1'],
    },
  }
  // 예전 저장에는 부모석에서 한 일(seat, kind)만 남은 것이 있다. 모르는 것은 글 없이 지나간다.
  const lineOf = ({ seat, kind, line }) => line || outcomes[seat]?.[kind]?.[0] || ''
  const shotNames = { best: '모두 눈 떴다!', me: '나만 눈 감음', mate: '{짝}만 눈 감음', kid: '{아이}만 눈 감음', two: '둘이나 눈 감음' }

  function seatView(item, day) {
    const r = item.show
    const show = { ...r, few: fallOf(day).few }
    sceneView({
      tag: tell(s, day.name),
      title: r.act,
      text: tell(s, fallOf(day).watch),
      picks: [
        {
          say: '계속 본다',
          auto: true,
          go() {
            // 가까워지는 만큼은 뒤에 찍는 사진 쪽에 있다.
            closeStage(item, { kind: 'eyes' })
            hushView(item, day)
          },
        },
      ],
      draw: (g, t) => quietly(g, calmTime(t), show),
    })
  }
  function closeStage(item, shot, fx = '') {
    item.show.shot = { seat: '', t: 5.3, ...shot }
    if (fx) item.show.moved = joined(item.show.moved, applyEffects(s, fx))
    save()
  }
  // 중1과 고1의 발표. 말이 막힌 자리에서 무엇을 해 줄지 한 번 고른다. 고른 것은 item.show.care 에 남는다.
  function talkView(item, day) {
    const r = item.show,
      act = day.acts.find((a) => a.key === r.key) || day.acts[0],
      show = { ...r, few: fallOf(day).few },
      told = r.care && yearDays.careTold(s, r.care),
      clue = told ? '' : yearDays.careClue(s),
      auto = yearDays.careAuto(s)
    sceneView({
      tag: tell(s, day.name),
      title: r.act,
      text: told ? told.now : yearDays.talkScene(s, act),
      html: told ? '' : (clue ? `<p>${clue}</p>` : '') + `<p><b>${tell(s, '뒤에 앉은 나는 무엇을 해 줄까?')}</b></p>`,
      picks: told
        ? [
            {
              say: '끝까지 본다',
              auto: true,
              go() {
                settle(item, told.hand)
                closeStage(item, { kind: told.went, line: told.later }, told.fx)
                bowView(item, day)
              },
            },
          ]
        : yearDays.cares.map(({ key, say }) => ({
            say,
            soft: true,
            auto: key === auto,
            go() {
              r.care = key
              save()
              sound(yearDays.careTold(s, key).went === 'hit' ? 'good' : 'pop')
              talkView(item, day)
            },
          })),
      draw: (g, t) => paints.word(g, calmTime(t), { ask: !told, mood: told?.went === 'hit' ? 'cheer' : '' }, show),
    })
    if (!told) sound('heart')
  }
  // 고2 축제가 막 끝났다. 첫 박수는 내가 친다. 그다음에야 옆에 있던 사람들이 따라 친다.
  function hushView(item, day) {
    const fall = fallOf(day),
      show = { ...item.show, few: fall.few },
      [hush, go, after] = (fall.ends[show.key] || fall.ends.food)[show.grade]
    let clapped = 0,
      flying = []
    const fly = (text, power, x, y) => flying.push({ text, at: performance.now(), x, y, up: 0.2 + power * 0.42, size: 0.055 + power * 0.07 })
    const root = sceneView({
      tag: tell(s, day.name),
      title: show.act,
      text: tell(s, hush),
      picks: [{ say: go, auto: true, go: clap }],
      draw(g, t) {
        const since = clapped ? (performance.now() - clapped) / 1000 : 0,
          loud = since > 0.5,
          glad = loud && show.grade !== 'fail' && !heavy(),
          // 끝나고 꾸벅 인사한다. 박수가 터지면 아이가 뛰어오르고 객석의 우리도 따라 웃는다.
          bend = !clapped && !still() ? Math.sin(Math.min(1, Math.max(0, t - 0.25)) * Math.PI) : 0,
          mine = loud ? { win: 'cry', ok: 'smile' }[show.grade] || 'sorry' : 'watch'
        stagePic(g, 5.3, show, { pose: glad ? 'hop' : 'up', squat: bend, dark: !clapped, face: [] })
        crowd(g, t, loud ? show.grade : '', show.few)
        ours(g, mine, mine, clapped ? clapHop(since % 0.42) * 0.014 * g.canvas.height : 0)
        flying = flying.filter((f) => performance.now() - f.at < 750)
        flying.forEach((f) => flyText(g, f, (performance.now() - f.at) / 750))
      },
    })
    function clap() {
      if (clapped) return
      clapped = performance.now()
      sound('knock')
      fly('짝!', 0.45, 0.5, 0.72)
      const many = { win: 11, ok: 7, fail: 4 }[show.grade] || 7
      for (let i = 0; i < many; i++)
        later(540 + i * 95, () => {
          sound('tick')
          fly('짝', Math.random() * 0.3, 0.55 + Math.random() * 0.4, 0.85)
        })
      later(520, () => sound((bows[show.grade] || bows.ok).noise))
root.querySelector('.yr-tale').innerHTML = quote(tell(s, after))
      root.querySelector('.yr-picks').innerHTML = pickRow([{ say: '확인', auto: true, go: () => bowView(item, day) }])
    }
  }
  // 고2 축제. 결과를 다 본 다음에 셋이 사진을 찍는다. 셋 가운데 둘은 눈을 감는 버릇이 있다.
  // 첫 장은 그냥 찍어서 다 같이 보고, 나머지 두 장은 찍기 전에 한 사람만 챙길 수 있다.
  // item.show.three 는 { shots: [{ care, eyes, kind }], look 방금 찍은 것을 보는 중, sent 보낸 사진, line, moved } 이다. 차례는 나, 짝, 아이.
  function threeView(item, day, then) {
    const pair = on(s, 'separate'),
      z = (item.show.three ||= { shots: [] }),
      show = { ...item.show, few: true },
      who = pair ? [0, 2] : [0, 1, 2],
      by = (n) => ['나는', tell(s, '{짝}은/는'), tell(s, '{아이}은/는')][n],
      pal = shunned(s) ? '같은 반 아이' : tell(s, '{친구}'),
      // 늘 ‘셋’에 감는 사람과, 웃으면 감는 사람.
      first = who[Math.floor(roll(s, 'three/first') * who.length)],
      rest = who.filter((n) => n !== first),
      second = rest[Math.floor(roll(s, 'three/second') * rest.length)]
    const again = () => {
      save()
      threeView(item, day, then)
    }
    const closed = (i, care) =>
      [0, 1, 2].map((n) => {
        if (n === care || !who.includes(n)) return 0
        if (n === first) return 1
        const dice = roll(s, `three/${i}/${n}`)
        return +(n === second ? dice < 0.6 : n === 0 && s.체력 < 40 && dice < 0.35)
      })
    // care 는 챙긴 사람. 첫 장은 아무도 안 챙긴다.
    function shoot(care) {
      const eyes = closed(z.shots.length, care),
        many = eyes[0] + eyes[1] + eyes[2]
      z.shots.push({ care, eyes, kind: many > 1 ? 'two' : eyes[2] ? 'kid' : eyes[1] ? 'mate' : eyes[0] ? 'me' : 'best' })
      z.look = true
      sound('tick')
      setTimeout(() => sound(many ? 'pop' : 'success'), 130)
      again()
    }
    const same = () => z.shots.every((v) => v.kind === z.shots[0].kind)
    // 아이는 제일 웃기게 나온 것을 가리킨다.
    const funniest = () => {
      const kinds = z.shots.map((v) => v.kind)
      return kinds.indexOf(['two', 'me', 'mate', 'kid', 'best'].find((k) => kinds.includes(k)))
    }
    const send = (i) => {
      const { kind } = z.shots[i],
        [text, gain] = outcomes[pair ? 'pair' : 'three'][kind],
        liked = i === funniest() && kind !== 'best'
      z.sent = i
      z.line = tell(s, text + (liked ? ' 그날 저녁에 보니 휴대폰 첫 화면에 그 사진이 깔려 있었다.' : ' 내년 가을에는 이 축제에 못 온다. 그래서 앨범 맨 앞에 꽂았다.'))
      z.moved = joined(applyEffects(s, gain), liked ? applyEffects(s, '신뢰+1') : [])
      Object.assign(note(s, tell(s, day.name) + (pair ? '에서 둘이 찍은 사진' : '에서 셋이 찍은 사진'), z.line, day.place, true), { who: pair ? 'me' : 'family', face: heavy() ? 'quiet' : 'cheer' })
      sound('stamp')
      again()
    }
    const draw = (shot) => (g, t) => paints.three(g, calmTime(t), { eyes: shot?.eyes || [0, 0, 0], pair }, show)
    if (z.sent != null) {
      const shot = z.shots[z.sent]
      return sceneView({
        tag: tell(s, day.name),
        title: shot.kind === 'best' ? (pair ? '둘 다 눈 뜬 사진' : '셋 다 눈 뜬 사진') : tell(s, shotNames[shot.kind].replace('감음', '감은 사진')),
        text: z.line,
        html: movedRow(z.moved),
        picks: [{ say: '확인', auto: true, go: then }],
        draw: draw(shot),
        label: '축제에서 같이 찍은 사진',
      })
    }
    if (!z.ready)
      return sceneView({
        tag: tell(s, day.name),
        title: pair ? '둘이 찍는 사진' : '셋이 찍는 사진',
        text: `${pal}${particle(pal, '이/가')} ${pair ? '둘이' : '셋이'} 서 보라며 휴대폰을 들었다. “세 장만 찍을게요. 저도 얼른 들어가 봐야 돼요.”`,
        html: '<p><b>첫 장을 같이 보고, 나머지 두 장은 눈을 감을 것 같은 한 사람만 챙겨요.</b></p>',
        picks: [
          {
            say: pair ? '나란히 선다' : '셋이 선다',
            auto: true,
            go() {
              z.ready = true
              shoot(null)
            },
          },
          {
            say: '건너뛰기',
            soft: true,
            go() {
              item.show.moved = joined(item.show.moved, applyEffects(s, '신뢰+1'))
              save()
              then()
            },
          },
        ],
        draw: draw(null),
        label: '축제에서 같이 선 우리 식구',
      })
    const n = z.shots.length,
      shot = z.shots[n - 1]
    if (z.look) {
      // 사진에 보이는 것만 말한다. 누가 왜 감는지는 보고 짐작한다.
      const shut = who.filter((k) => shot.eyes[k]),
        names = ['나', tell(s, '{짝}'), tell(s, '{아이}')],
        seen = shut.map((k) => `${by(k)} ${k === first ? '입은 가만히 있는데 눈만 꼭 감았다.' : k === second ? '크게 웃느라 눈이 안 보인다.' : '눈이 반쯤 감겼다.'}`),
        head = n === 1 ? (pair ? '둘이 휴대폰을 들여다봤다. ' : '셋이 머리를 맞대고 휴대폰을 들여다봤다. ') : '',
        kept = shot.care != null ? `${names[shot.care]}${particle(names[shot.care], '은/는')} 눈을 크게 떴다. ` : '',
        lines = [head + kept + (shut.length ? seen.join(' ') : '이번에는 아무도 안 감았다.'), n === 1 && shut.length ? '다음 장에도 또 감을까?' : '']
      return sceneView({
        tag: `${n} / 3장`,
        title: shot.kind === 'best' ? (pair ? '둘 다 눈을 떴다!' : '셋 다 눈을 떴다!') : tell(s, shotNames[shot.kind]),
        text: lines.join(' ').trim(),
        picks: [
          {
            say: n < 3 ? '다음 장을 찍는다' : same() ? '사진을 받는다' : '사진을 고른다',
            auto: true,
            go() {
              z.look = false
              // 셋 다 똑같이 나왔으면 고를 것이 없다.
              if (n > 2 && same()) return send(0)
              again()
            },
          },
        ],
        draw: draw(shot),
        label: '방금 찍은 사진',
      })
    }
    if (n < 3) {
      const cares = [
        [1, tell(s, '{짝}한테 “눈 크게 떠.”')],
        [2, tell(s, '{아이}한테 “눈 감지 마.”')],
        [0, '내 눈에 힘을 준다'],
      ].filter(([k]) => who.includes(k))
      return sceneView({
        tag: `${n + 1} / 3장`,
        title: '누구를 챙길까?',
        text: '“한 장 더 갑니다. 하나, 둘…”',
        // 자동 플레이는 앞에서 눈만 꼭 감은 사람을 챙긴다.
        picks: cares.map(([k, say]) => ({ say, auto: k === first, go: () => shoot(k) })),
        draw: draw(null),
        label: '사진을 찍으려고 나란히 선 우리 식구',
      })
    }
    const funny = funniest(),
      kinds = z.shots.map((v) => v.kind),
      nth = ['첫', '두', '세'][funny],
      cards = []
    return sceneView({
      tag: tell(s, day.name),
      title: '사진 고르기',
      text: `${pal}${particle(pal, '이/가')} 물었다. “어느 걸로 보내 드릴까요?” ${tell(s, '{아이}은/는')} ${nth} 번째 사진을 가리키며 웃는다.`,
      picks: z.shots.map((v, i) => ({ say: `${i + 1}. ${tell(s, shotNames[v.kind])}`, auto: v.kind === 'best' || (i === funny && !kinds.includes('best')), go: () => send(i) })),
      // 세 장을 나란히 놓는다. 그림 칸이 높으면 위에 둘, 아래에 하나다.
      draw(g, t) {
        const { width: W, height: H } = g.canvas
        g.fillStyle = '#d8c3a0'
        g.fillRect(0, 0, W, H)
        z.shots.forEach((v, i) => {
          const c = (cards[i] ||= leaf(420, 420)[0]),
            tall = H > W * 0.7,
            w = tall ? W * 0.47 : W / 3 - 14,
            h = tall ? H / 2 - 18 : Math.min(H - 24, w * 1.1),
            y = tall ? 12 + (i > 1) * (H / 2) : (H - h) / 2
          c.height = Math.round((420 * (h - 12)) / (w - 12))
          paints.three(c.getContext('2d'), 1, { eyes: v.eyes, pair }, show)
          const x = tall ? [W * 0.02, W * 0.51, W * 0.265][i] : 7 + i * (W / 3)
          g.fillStyle = '#fffdf5'
          g.fillRect(x, y, w, h)
          g.drawImage(c, x + 6, y + 6, w - 12, h - 12)
          inkText(g, String(i + 1), x + 26, y + 40, 32)
        })
      },
      label: '방금 찍은 사진 세 장',
    })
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
  // pan 은 달리기를 따라 옆으로 움직이는 폭이다.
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
    const { kid } = setOf(),
      cam = camera(canvas, t),
      size = Math.min(cam.deep * 0.86, canvas.width * 0.78),
      floor = cam.y(kid[1]),
      floorX = cam.x(kid[0] + cam.pan)
    // 얼굴 가운데와 입의 높이. 아이가 자라면 함께 올라간다.
    const { high, head } = tallness(size, floor)
    return { cam, x: floorX, floor, size, face: floor - high + head * 0.6, mouth: high - head }
  }
  const paints = {
    // 아이만 찍은 사진. 한 장도 안 찍고 끝난 예전 저장에는 서 있는 아이만 그린다.
    snap(g, t, { v }, show) {
      const { width: w, height: h } = g.canvas
      setting(g, t, show, 0.2)
      drawFlair(g, t, show.flair, { x: w / 2, size: Math.min(w, h) * 0.9, floor: h * 0.95 })
      snapDay.paint(g, v || { k: 'calm', m: 'kids', x: 0, y: 0 }, { girl: s.family.girl, turn: s.turn })
    },
    word(g, t, { ask, mood }, show) {
      const { cam, x, size } = kidAt(g.canvas, t)
      // 말이 막히면 몸을 돌려 뒤에 선 나를 찾는다.
      stagePic(g, t, show, { flip: ask, face: ask ? ['uneasy', 1, true] : mood ? [mood, 1] : [] })
      crowd(g, t, show.loud, show.few)
      ours(g, ask ? 'watch' : 'smile', ask ? 'watch' : 'smile')
      if (ask) inkText(g, '…', x - size * 0.3, cam.deep * (cam.tall ? 0.4 : 0.3), size * 0.16)
    },
    three(g, t, { eyes = [0, 0, 0], pair }, show) {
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
      if (!pair) drawSprite(g, 'family', parentNo(false), w - edge - size, y, size, { shut: eyes[1], flip: true })
    },
  }
  // 온몸 그림의 몸짓. up 은 두 팔 들고 서기, hop 은 뛰어오르기, down 은 웅크리기다.
  // 책상이 있는 순서도 책상 뒤에 서서 한다. 앉은 그림은 연필을 쥐고 있어서 공부하는 것으로 보인다.
  function poseAt(t, { grade }, act) {
    const work = act.run ? 'hop' : 'up'
    if (t < CRISIS[0]) return work
    if (grade === 'fail' && t < POSE[1]) return act.sit && !act.fall ? 'up' : 'down'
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
    let { pose, face, flip = false, lift = 0, squat = 0, dark = false } = look
    const { width: w, height: h } = g.canvas,
      { grade, flair } = show,
      { dim, pit } = setOf(),
      act = acts[show.key] || acts.song,
      calmly = still(),
      tense = dark || (t > CRISIS[0] && t < CRISIS[1]),
      kid = setting(g, t, show, tense ? 0.88 : dim),
      { cam, x, floor, size } = kid
    if (!tense) drawFlair(g, t, flair, kid)
    face ||= dark ? [] : faceAt(t, show)
    if (face[0] && face[1] > 0) cutIn(g, t, kid, face[0], calmly ? 1 : Math.min(1, face[1]), face[2])
    pose ||= poseAt(t, show, act)
    const beat = calmly || tense ? 0 : Math.abs(Math.sin(t * (act.run ? 8 : pose === 'hop' ? 4.4 : 5))),
      up = lift + beat * size * ({ hop: 0.07, up: 0.016 }[pose] || 0)
    const low = pose === 'down'
    if (low) act.front?.(g, kid, t, show, 0)
    body(g, pose, low && act.sit ? { ...kid, x: x - size * 0.12 } : kid, { flip, lift: up, squat })
    if (!low) act.hold?.(g, kid, t, pose === 'hop' ? up : -size * 0.025, flip)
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
    // 등신이 맞게 새로 받은 그림은 오려 붙이지 않는다. 만세 하는 칸을 그대로 쓴다.
    if (fitted(sheet)) return cut(sheet, 5)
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
  // 무대에 선 아이의 키와 머리 크기. size 는 아이가 설 칸의 크기다. 학년과 잰 키를 따라 자란다.
  // 그림을 아직 못 받았어도 자리는 같아야 해서 등신은 어림으로 잡는다.
  const kidCm = () => heightNow(s)[0]
  // 바닥이 높은 무대에서는 만세 한 손이 사진 위로 나가지 않을 만큼만 크게 선다.
  function tallness(size, floor = 1e9) {
    const tall = tallOf(kidCm()),
      high = Math.min(size * (0.54 + 0.28 * tall), floor * 0.88)
    return { high, head: high / (3.35 + (tall - 0.76) * 4) }
  }
  // 나이에 맞는 등신으로 늘인 그림(art.js 의 tallPic). 한 번 늘인 것은 두고 쓴다.
  function grownPic(sheet, cell, cm = kidCm()) {
    const key = [sheet, cell, 'tall', cm].join(':'),
      img = cuts.has(key) ? null : cell === 'up' ? stood(sheet) : cut(sheet, cell)
    if (img) cuts.set(key, tallPic(img, sheet, cell, cm, [4, 6]))
    return cuts.get(key)
  }
  function body(g, pose, { x, floor, size }, { flip = false, lift = 0, squat = 0 } = {}) {
    const sheet = kidMini(),
      // 중학생은 가만히 선 모습을 grow 로 세운다. 초6과 고2는 뛰는 그림과 옷이 달라서 쓰지 않는다.
      grown = pose === 'up' && [4, 6].includes(year(s)) ? bodyOf(year(s), s.family.girl) : null,
      own = (grown && grownPic('grow', grown.cell)) || grownPic(sheet, { hop: 5, down: 7, walk: 0, up: 'up' }[pose])
    // 온몸 그림이 아직 안 왔으면 먼저 온 얼굴로 그린다. 무대에 아무도 없는 것보다 낫다.
    if (!own) return drawKid(g, 'kids', x - size * 0.4, floor - size * 0.8 - lift, size * 0.8, { flip })
    const k = tallness(size, floor).high / own.tall,
      thin = 1 - Math.min(0.5, (lift / size) * 4)
    g.fillStyle = 'rgba(20,12,36,.36)'
    g.beginPath()
    g.ellipse(x, floor, size * 0.16 * thin, size * 0.024 * thin, 0, 0, 7)
    g.fill()
    g.save()
    g.translate(Math.round(x), Math.round(floor - lift))
    if (pose === 'up' && !still()) g.rotate(Math.sin(performance.now() / 420) * 0.02)
    if (flip) g.scale(-1, 1)
    g.imageSmoothingEnabled = true
    g.scale(k, k * (1 - squat * 0.1))
    g.drawImage(own.pic, -own.x, -own.foot)
    g.restore()
  }
  // 결정적인 순간에 얼굴을 크게 끼워 넣는다. 아이 뒤로 비스듬히 들어온다.
  function cutIn(g, t, { x, size, cam }, mood, open, flip) {
    const joy = mood === 'cheer',
      right = x - size * (cam.tall ? 0.02 : 0.16),
      top = cam.deep * (cam.tall ? 0.2 : 0.14),
      high = cam.deep * 0.4,
      lean = high * 0.14,
      mid = [right * 0.46, top + high * 0.55]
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
    // 휴대폰은 무대의 양옆이 잘린다. 현수막은 안으로 들여 건다.
    x = Math.max(half + 10, Math.min(g.canvas.width - half - 10, x))
    dotted(g, (p) => {
      for (const side of [-1, 1]) fill(p, '#00000066', x + side * half * 0.86, y - size * 2.4, 4, size * 1.5)
      slab(p, cloth, x - half, y - size * 1.06, half * 2, size * 1.5)
      for (const up of [-0.98, 0.3]) fill(p, col + '55', x - half + 6, y + size * up, half * 2 - 12, 4)
    })
    print(g, text, x, y + size * 0.06, size, col)
  }
  // 칠판 글씨. 칠판이 비스듬해서 글씨도 같이 기운다.
  function chalk(g, { cam }, lines) {
    const size = Math.min(cam.deep * 0.085, g.canvas.width * 0.07)
    g.font = `700 ${Math.round(size)}px Gal, monospace`
    // 휴대폰은 교실의 오른쪽이 잘린다. 칠판 글씨가 끊기지 않게 안으로 들인다.
    const x = Math.min(cam.x(0.845), g.canvas.width - g.measureText(lines[0]).width / 2 - 14)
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
  function handsOf({ x, floor, size: u }, up, flip) {
    const own = grownPic(kidMini(), 'up')
    if (!own) return [-0.21, 0.19].map((side) => [x + (flip ? -side : side) * u, floor - u * 0.595 - up])
    const k = tallness(u, floor).high / own.tall
    return [139, 313].map((at) => {
      const [hx, hy] = own.spot(at, 166)
      return [x + (flip ? -1 : 1) * (hx - own.x) * k, floor - (own.foot - hy) * k - up]
    })
  }
  const label = (text, col = '#5b3a2c', size = 0.075) => (g, { x, floor, size: u }) =>
    print(g, text, x + u * 0.02, floor - u * 0.14, u * size, col)
  // 순서마다 앞뒤에 놓는 것과 손에 든 것. sit 은 책상 앞에 앉아서 하고, fall 은 실수하면 바닥에 쪼그려 앉는다.
  const acts = {
    song: { front: (g, k) => dotted(g, (p) => micStand(p, k.x + k.size * 0.13, k.floor, k.mouth + k.size * 0.04)) },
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
          slab(p, '#7a5162', x - u * 0.33, y - u * 0.36, u * 0.68, u * 0.075)
          // 객석에서도 피아노인 줄 알게 건반을 앞으로 눕혀 보인다.
          slab(p, '#fffdf3', x - u * 0.29, y - u * 0.35, u * 0.6, u * 0.05)
          for (let i = 1; i < 16; i++) fill(p, '#9d93a8', x - u * 0.29 + u * 0.0375 * i, y - u * 0.35, 2, u * 0.05)
          for (let i = 1; i < 16; i++) if (![3, 7, 10, 14].includes(i)) fill(p, ink.k, x - u * 0.3 + u * 0.0375 * i, y - u * 0.35, u * 0.02, u * 0.03)
        })
      },
    },
    lyrics: { back: choir, front: (g, k) => acts.song.front(g, k) },
    foam: {
      sit: 1,
      front(g, k, t, { grade }) {
        const { cam, size: u } = k,
          [x, y] = [k.x + u * 0.25, k.floor - u * 0.42]
        dotted(g, (p) => {
          slab(p, '#bfe4ea', x - u * 0.035, y, u * 0.07, u * 0.13)
          fill(p, '#ff9fc4', x - u * 0.035, y + u * 0.06, u * 0.07, u * 0.07)
          table(p, k, '#f4f1ff', '#7fb0c8')
        })
        label('거품 실험')(g, k)
        const
          from = { win: 4.4, ok: 5 }[grade] || 99,
          high = within((t - from) / 0.45, 0, 1) * (y - cam.y(0.1))
        if (!high) return
        dotted(g, (p) => {
          for (let i = 0; i < 26; i++) {
            const up = i / 26,
              side = Math.sin(i * 2.4 + t * 3) * (0.25 + up) * k.size * 0.1
            // 위로 갈수록 창가 쪽으로 기울어 아이 얼굴을 비켜 간다.
            disc(p, i % 3 ? '#fffdf8' : '#ffd6ea', x + side + up * k.size * 0.1, y - up * high, k.size * (0.05 + up * 0.035))
          }
        })
      },
    },
    court: {
      sit: 1,
      front(g, k) {
        dotted(g, (p) => table(p, k, '#8a5a3c', '#c98f55'))
        label('변호인', '#ffe9b8', 0.085)(g, k)
      },
    },
    lunch: {
      sit: 1,
      front(g, k) {
        dotted(g, (p) => table(p, k, '#fffaf0', '#e0a94b'))
        label('급식 통계')(g, k)
      },
      back(g, { cam }) {
        const [x, y, w, h] = [cam.x(0.56), cam.y(0.15), cam.x(0.86) - cam.x(0.56), cam.y(0.5) - cam.y(0.15)]
        dotted(g, (p) => {
          slab(p, '#fffdf8', x, y, w, h)
          ;[0.59, 0.28, 0.38, 0.18].forEach((v, i) =>
            fill(p, i ? '#9fa6c8' : '#e4543f', x + w * (0.1 + i * 0.22), y + h * (0.92 - v), w * 0.14, h * v),
          )
          fill(p, ink.k, x + w * 0.05, y + h * 0.92, w * 0.9, 4)
        })
        print(g, '돈가스 18번', x + w * 0.64, y + h * 0.24, w * 0.1, '#c8432f')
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
        r = (0.24 + life * 0.36) * kid.size,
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
  // loud 는 결과다. 잘하면 다 같이 들썩이고, 얼어붙었으면 한 사람만 먼저 들썩인다.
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
        glad = loud === 'win' || (loud === 'ok' && i % 2) || (loud === 'fail' && i === 1),
        nod = calmly ? 0 : glad ? -Math.abs(Math.sin(t * 7 + i * 1.3)) * r * 0.34 : Math.sin(t * 1.4 + i * 1.9) * 1.6,
        top = lh * (tall ? 0.61 : 0.83) + ((i * 7) % 5) + nod,
        dark = i % 2 ? one : two
      person(p, cx, top, r, ['perm', '', 'bun', '', 'perm', 'bun', '', ''][i], dark, rim)
    }
    g.drawImage(p.canvas, 0, 0, lw, lh, 0, 0, w, h)
  }
  // 손뼉을 칠 때마다 어깨가 한 번 들썩인다.
  const clapHop = (since) => (still() || since > 0.24 ? 0 : Math.sin((since / 0.24) * Math.PI))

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
  // 축제 날 시작하기 전. 아이는 벌써 자리에 있다.
  function waiting(g, t, show) {
    const kid = setting(g, 0, show, setOf().dim * 0.8),
      act = acts[show.key] || acts.song
    body(g, 'up', kid)
    act.front?.(g, kid, 0, { ...show, grade: 'fail' }, 0)
    crowd(g, t, '', fallOf({ year: year(s) }).few)
    ours(g, 'smile', 'smile')
  }
  // 아무것도 안 하고 끝까지 본 무대
  function quietly(g, t, show) {
    stagePic(g, t, show)
    crowd(g, t, show.loud, show.few)
    ours(g, t > POSE[0] ? 'cry' : t > CRISIS[0] ? 'watch' : 'smile', t > CRISIS[0] ? 'watch' : 'smile')
  }
  // 등수까지 다 본 다음. 고2는 셋이 사진을 찍는다. 부모석에서 이미 찍은 예전 저장은 그대로 끝낸다.
  function afterShow(item, day) {
    const r = item.show
    if (day.year !== 8 || ['snap', 'three'].includes(r.shot?.seat)) return done()
    r.step = 3
    save()
    return threeView(item, day, () => done())
  }
  // 막이 내린 뒤 두 걸음. 먼저 무대에서 있었던 일을 읽고, 그다음에 등수와 {이웃}의 말이 나온다.
  // 등수가 없던 때의 저장은 첫 걸음에서 끝난다.
  function bowView(item, day) {
    const rec = (s.flags.stages || []).findLast((r) => r.turn === s.turn)
    if (item.show.step === 3) return afterShow(item, day)
    if ((item.show.step === 2 || quick(day)) && rec?.rank) return rankView(item, day, rec)
    const r = item.show,
      shot = r.shot || { seat: '', t: 5.3 },
      by = bows[r.grade] || bows.ok,
      line = lineOf(shot)
    enter('bow', { place: setOf().place, who: 'none' })
    write(
      `<div class="yr-bow" data-grade="${r.grade}">` +
        `<figure class="yr-shot"><div class="yr-print"><canvas width="640" height="${narrow() ? 400 : 470}" role="img" ` +
        `aria-label="${tell(s, '무대에 선 {아이}')}"></canvas>` +
        (r.grade === 'win' && !still() ? `<div class="yr-confetti" aria-hidden="true">${confetti()}</div>` : '') +
        `</div><b class="yr-seal">${by.seal}</b>${line ? `<figcaption>${quote(tell(s, line))}</figcaption>` : ''}</figure>` +
        wall() +
        `<div class="yr-news"><div class="yr-lead"><div class="tag">${r.name}, ${r.act}</div><h1>${by.title}</h1></div>` +
        `<p>${quote(r.text)}</p>${movedRow(r.moved)}` +
        (rec?.rank
          ? btn('몇 등인지 본다', () => {
              r.step = 2
              save()
              bowView(item, day)
            }, 'yr-go')
          : nextFall(day) + btn(tell(s, by.go[level()]), () => afterShow(item, day), 'yr-go')) +
        '</div></div>',
    )
    const g = fitShot(150)
    // 그림이 늦게 오는 휴대폰을 위해 몇 번 다시 그린다.
    const develop = (again) => {
      if (paints[shot.seat]) paints[shot.seat](g, shot.t, shot, { ...r, loud: r.grade, few: fallOf(day).few })
      else quietly(g, shot.t, r)
      if (again) later(260, () => develop(again - 1))
    }
    develop(14)
    music('warm')
    sound(by.noise)
  }
  // 휴대폰에서는 단추까지 한 화면에 넣는다. 넘치는 만큼 글과 여백을 먼저 조이고 그다음에 사진을 낮춘다. 사진은 least 보다 낮아지지 않는다.
  function fitShot(least) {
    const box = $('paper').firstElementChild,
      c = box.querySelector('canvas'),
      over = () => document.documentElement.scrollHeight - innerHeight
    if (!narrow()) return c.getContext('2d')
    if (over() > c.offsetHeight - least) box.classList.add('yr-tight')
    if (over() > 0) {
      c.style.height = Math.max(least, c.offsetHeight - over()) + 'px'
      c.height = Math.floor((c.width * c.clientHeight) / c.clientWidth)
    }
    return c.getContext('2d')
  }
  // 등수표. 반 아이와 {이웃}이 한마디씩 한다. 초5와 중3은 그날 있었던 일까지 이 한 장에 적는다.
  function rankView(item, day, rec) {
    const r = item.show,
      by = bows[r.grade] || bows.ok,
      field = yearDays.fieldOf(s),
      rows = yearDays.board(s, rec),
      foe = yearDays.rivalSays(s, rec),
      kid = yearDays.reaction(s, r.grade),
      duel = yearDays.duelLine(s, rec),
      one = quick(day)
    enter('bow', { place: rec.rival?.here === false ? 'playground' : setOf().place, who: 'none' })
    write(
      `<div class="yr-bow yr-ranks" data-grade="${r.grade}">` +
        `<figure class="yr-shot"><div class="yr-print"><canvas width="640" height="${narrow() ? 330 : 470}" role="img" aria-label="${s.name}${foe ? particle(s.name, '과/와') + ' ' + foe.name : ''}"></canvas></div>` +
        (foe && !one ? `<figcaption><b>${foe.name}</b><q>“${foe.text}”</q></figcaption>` : '') +
        '</figure>' +
        (one ? '' : wall()) +
        `<div class="yr-news">` +
        (one ? `<div class="tag">${r.name}, ${r.act}</div><h1>${by.title}</h1><p>${quote(r.text)}</p>${movedRow(r.moved)}` : `<h1>${field.title}</h1>`) +
        (one && !duel ? '' : `<p class="yr-how">${duel ? `<b>${duel}</b>` : field.how}</p>`) +
        `<ol class="yr-board">` +
        rows
          .map(
            (v) =>
              `<li class="${v.mine ? 'yr-mine' : v.rival ? 'yr-foeRow' : ''}"><b>${v.rank}등</b><span>${tell(s, v.act)}</span>` +
              `<small>${v.mine ? face('child', by.face, 26) + v.name : v.rival ? face('rival', 'smile', 26) + v.name : ''}${v.medal ? `<em>${v.medal}</em>` : ''}</small></li>`,
          )
          .join('') +
        '</ol>' +
        (one ? (foe ? `<p class="yr-foe">${face('rival', 'smile', 40)}<span><b>${foe.name}</b> “${foe.text}”</span></p>` : '') : `<p class="yr-cheer"><small>${kid.who || '반 친구'}</small><q>“${kid.text}”</q></p>` + nextFall(day)) +
        `<div class="yr-foot">${pickRow([{ say: tell(s, by.go[level()]), auto: true, go: () => afterShow(item, day) }])}</div></div></div>`,
    )
    const root = $('paper').firstElementChild,
      g = fitShot(innerHeight < 700 ? 96 : 130)
    // 한 장에 다 적는 해에는 글과 등수가 먼저다. 그래도 넘치면 그림을 접는다.
    if (one && narrow() && document.documentElement.scrollHeight > innerHeight) root.querySelector('.yr-shot').style.display = 'none'
    // {이웃}은 옷과 얼굴을 맞춰 그려 주는 art.js 의 얼굴을 통째로 받아 세운다.
    if (foe) {
      const size = Math.round(Math.min(g.canvas.clientHeight * (narrow() ? 0.92 : 0.96), g.canvas.clientWidth * 0.5))
      root.querySelector('.yr-print').insertAdjacentHTML('beforeend', `<span class="yr-foeArt">${avatar(s, 'rival', 'smile', size, true)}</span>`)
    }
    const develop = (again) => {
      duo(g, r, rec, foe)
      if (again) later(260, () => develop(again - 1))
    }
    develop(14)
    if (one) music('warm')
    sound(by.noise)
  }
  // 등수표 위의 그림. 우리 아이와 {이웃}이 나란히 섰다. 다른 학교에 다니면 아파트 놀이터에서 만났다.
  function duo(g, r, rec, foe) {
    const { width: w, height: h } = g.canvas,
      size = Math.min(h * (narrow() ? 0.92 : 0.96), w * 0.5),
      // 휴대폰에서는 아랫단에 {이웃}의 말이 놓인다. 얼굴이 그 위로 다 나오게 올려 세운다.
      y = narrow() ? 0 : h - size,
      mood = r.grade === 'fail' ? 'uneasy' : heavy() ? 'kids' : 'cheer'
    if (rec.rival?.here === false || !foe) {
      const place = $('stage'),
        high = Math.min(1, ((h / w) * place.width) / place.height)
      g.imageSmoothingEnabled = false
      g.drawImage(place, 0, place.height * (1 - high) * 0.6, place.width, place.height * high, 0, 0, w, h)
    } else setting(g, 0, { ...r, plain: true }, 0.34)
    drawKid(g, mood, (foe ? w * 0.26 : w * 0.5) - size / 2, y, size)
  }
  // 다음에 서는 무대를 미리 알려 준다. 무대가 없는 해는 건너뛰고 말한다.
  function nextFall(day) {
    const next = yearDays.nextStage(day.year)
    if (!next)
      return `<p class="yr-next"><b>무대는 이번이 마지막이에요</b><span>${tell(s, '내년에는 {아이}이/가 고3이라 축제에 나가지 않아요.')}</span></p>`
    const hobs = [...new Set(next.acts.filter((a) => a.hob).map((a) => hobbies[a.hob][0]))].join(', ')
    return (
      `<p class="yr-next"><b>다음 무대는 ${grades[next.year]} 10월 ${tell(s, next.name)}</b>` +
      `<span>${tell(s, `그때까지 저녁에 ${particleOn(hobs)} 해 두면 {아이}이/가 덜 떨어요.`)}</span></p>`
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

  // ── 졸업 앨범 ─────────────────────────────────────────
  // 초6 10월. 실을 사진을 고르고, 사진 밑에 적을 말을 고른다. 고른 것은 s.flags.grad 에 남아 2월과 중학교 졸업 때 다시 나온다.
  const albumPage = (i, text = '', to = '', blank = false) =>
    `<figure class="yr-page"><div class="yr-print">${typeof avatar === 'function' ? avatar(s, 'child', yearDays.grad.shots[i].face, !narrow() ? 230 : innerHeight < 620 ? 120 : 160, true) : ''}</div>` +
    `<figcaption><b>${s.name}</b>${text ? `<span><small>${to}</small>${text}</span>` : blank ? '<span class="yr-empty"></span>' : ''}</figcaption></figure>`
  function gradView(item = {}) {
    const { shots, says, lines, take } = yearDays.grad
    enter('grad', { place: 'classroom', who: 'none' })
    if (item.taken) {
      const { i, n, moved, body } = item.taken,
        line = lines(s)[n] || lines(s)[0]
      write(
        `<div class="yr-album">${albumPage(i, line.text, line.to)}<div class="yr-side"><h1>졸업 앨범에 이렇게 실려요</h1>` +
          `<p>${quote(body)}</p>${movedRow(moved)}${btn('선생님께 보내기', () => done(), 'yr-go')}</div></div>`,
      )
      return
    }
    if (item.shot != null) {
      write(
        `<div class="yr-album">${albumPage(item.shot, '', '', true)}<div class="yr-side"><h1>사진 밑에 무슨 말을 적을까요?</h1>` +
          `<div class="yr-lines">${lines(s)
            .map((line, n) =>
              btn(
                `<small>${line.to}</small><b>${line.text}</b>`,
                () => {
                  if (item.taken) return
                  item.taken = take(s, item.shot, n)
                  save()
                  sound('pick')
                  gradView(item)
                },
                'yr-vow',
              ),
            )
            .join('')}</div>${btn('사진 다시 고르기', () => ((item.shot = null), gradView(item)), 'yr-alt')}</div></div>`,
      )
      return
    }
    let now = null
    // 힘든 때에도 사진 속 표정은 찍은 그대로다. face 를 거치면 ‘활짝 웃은 사진’까지 풀 죽은 얼굴이 된다.
    write(
      `<div class="yr-album">${albumPage(0)}<div class="yr-side"><h1>앨범에 어느 사진을 실을까요?</h1>` +
        `<p class="yr-kidSay">${tell(s, '졸업 앨범에 실을 사진이 세 장 나왔다. 하나씩 눌러서 {아이}한테 물어보자.')}</p>` +
        `<div class="yr-films">${shots.map((v, i) => btn(`<span class="yr-face">${typeof avatar === 'function' ? avatar(s, 'child', v.face, narrow() ? 74 : 92) : ''}</span><small>${v.name}</small>`, () => look(i), 'yr-film')).join('')}</div>` +
        `<div class="yr-foot">${btn('사진을 먼저 골라 주세요', () => {}, 'yr-go', true)}</div></div></div>`,
    )
    const root = $('paper').firstElementChild
    function look(i) {
      now = i
      sound('tick')
      root.querySelector('.yr-page').outerHTML = albumPage(i)
      root.querySelectorAll('.yr-film').forEach((n, k) => n.setAttribute('aria-pressed', k === i))
      root.querySelector('.yr-kidSay').innerHTML = `<b>${s.name}</b> <q>“${says(s, i)}”</q>`
      root.querySelector('.yr-foot').innerHTML = btn('이 사진으로 하기', () => {
        item.shot = now
        save()
        gradView(item)
      }, 'yr-go')
    }
  }

  // ── 중학교 교복 ───────────────────────────────────────
  // 초6 2월. 얼마나 크게 살지 입혀 보고 고른다. 딱 맞게 사면 중1에, 크게 사면 중2까지 소매로 돌아온다.
  function uniformView(item = {}) {
    const { sizes, take } = yearDays.uniform,
      { then, now } = yearDays.yearEnd(s),
      grew = then ? Math.round((now - then) * 10) / 10 : 0
    enter('fit', { place: 'places:2', tag: '교복 가게', who: 'none' })
    let at = item.taken?.i ?? 1
    write(
      `<div class="yr-fit${item.taken ? '' : ' yr-picking'}"><figure class="yr-shot"><canvas width="720" height="${narrow() ? 460 : 540}" role="img" aria-label="${tell(s, '교복을 입어 본 {아이}')}"></canvas>` +
        `<figcaption></figcaption></figure><div class="yr-side">` +
        (item.taken
          ? `<h1>${sizes[at].name} 샀어요</h1><p>${quote(item.taken.body)}</p>${movedRow(item.taken.moved)}${btn('확인', () => done(), 'yr-go')}`
          : `<h1>교복을 얼마나 크게 살까요?</h1><p>${tell(s, `중학교에서 3년 입을 옷이다.${grew ? ` {아이}은/는 지난 한 해에 ${grew}cm 컸다.` : ''}${s.family.girl ? '' : ' 겨울에 맞춘 안경까지 쓰니 벌써 중학생 같다.'}`)}</p>` +
            `<div class="yr-sizes">${sizes.map((v, i) => btn(v.name, () => wear(i), 'yr-size')).join('')}</div>` +
            btn('', () => buy(), 'yr-go')) +
        '</div></div>',
    )
    const root = $('paper').firstElementChild,
      say = root.querySelector('figcaption')
    let g = root.querySelector('canvas').getContext('2d')
    function wear(i) {
      at = i
      if (!item.taken) {
        root.querySelectorAll('.yr-size').forEach((n, k) => n.setAttribute('aria-pressed', k === i))
        root.querySelector('.yr-go').textContent = `‘${sizes[i].name}’ 사기`
        say.innerHTML = `<p><b>${s.name}</b> <q>“${tell(s, sizes[i].kid)}”</q></p><p><b>가게 사장님</b> <q>“${sizes[i].shop}”</q></p>`
        sound('tick')
      } else say.innerHTML = `<p><b>${s.name}</b> <q>“${tell(s, sizes[i].kid)}”</q></p>`
      tryOn(g, at)
    }
    function buy() {
      if (item.taken) return
      item.taken = take(s, at)
      save()
      sound('success')
      uniformView(item)
    }
    artLoad(['uniform', 'places', 'startled', 'cheer', 'kids'])
    // 말이 제일 긴 치수에 맞춰 그림 높이를 정한다. 고를 때마다 단추가 오르내리지 않는다.
    if (!item.taken) wear(0)
    wear(at)
    g = fitShot(innerHeight < 620 ? 150 : 180)
    const again = (n) => (tryOn(g, at), n && later(260, () => again(n - 1)))
    again(12)
  }
  // 교복을 입어 보는 아이와 가게 사장님
  function tryOn(g, i) {
    const { width: w, height: h } = g.canvas,
      place = $('stage'),
      // 건물 2층의 치과 간판이 안 보이게 교복 가게 앞만 자른다. 무대는 화면마다 비율이 달라서 그림에서 바로 자른다.
      shops = typeof gallery === 'undefined' ? null : gallery.places,
      wide = (shops?.naturalWidth || 0) / 3,
      high = Math.min(0.66 * 0.5625, (h / w) * 0.5),
      no = 2 + (s.family.girl ? 0 : 4),
      size = Math.min(h * 1.02, w * 0.62)
    g.imageSmoothingEnabled = false
    if (wide) g.drawImage(shops, wide * 1.44, wide * Math.min(0.21, 0.555 - high), wide * 0.5, wide * high, 0, 0, w, h)
    else g.drawImage(place, 0, 0, place.width, place.height, 0, 0, w, h)
    g.fillStyle = '#1d163852'
    g.fillRect(0, 0, w, h)
    if (cut('uniform', i)) {
      const tall = Math.min(h * 0.98, w * 0.56)
      drawSprite(g, 'uniform', i === 1 ? 3 : 7, w * 0.77 - tall * 0.42, h - tall * 0.84, tall * 0.84, { flip: true })
      drawSprite(g, 'uniform', i + (s.family.girl ? 0 : 4), w * 0.32 - tall / 2, h - tall * 0.99, tall)
      return
    }
    // 교복 그림이 아직 안 왔으면 아이 혼자 가운데 선다. 놀란 얼굴은 시트의 칸이 하나 앞이다.
    const worn = [['cheer', no], ['kids', no], ['startled', no - 1]][i]
    for (const [sheet, k] of [worn, ['kids', no]]) if (drawSprite(g, sheet, k, w * 0.5 - size / 2, h - size * 0.99, size)) break
  }

  // ── 한 학년 끝 ────────────────────────────────────────
  // 2월 올해의 사진 뒤. 3월에 잰 키와 지금 키를 나란히 세우고 올해 있었던 일을 적는다. 부탁의 도장과 반 배정은 뒤의 장(yearturn.js)에서 본다.
  // 광고는 첫 장을 열기 전에만 부른다. 장을 넘기는 사이나 3월로 넘어간 뒤에는 끼어들지 않는다.
  function yearEndView() {
    const item = current(s)
    if (item?.page) return yearTurn.page(item)
    if (typeof shop !== 'undefined' && shop.yearEnd()) return
    const r = yearDays.yearEnd(s, narrow()),
      y = year(s)
    enter('end', { place: 'living', who: 'none' })
    write(
      `<div class="yr-yearend"><figure class="yr-shot"><canvas width="720" height="${narrow() ? 470 : 560}" role="img" aria-label="${tell(s, `{아이} 키, 3월 ${r.then ?? r.now}cm 지금 ${r.now}cm`)}"></canvas></figure>` +
        `<div class="yr-side"><h1>${{ 3: '초등학교를 졸업했어요', 6: '중학교를 졸업했어요' }[y] || r.grade + particle(r.grade, '이/가') + ' 끝났어요'}</h1>` +
        (r.things.length ? `<ul class="yr-things">${r.things.map((v) => `<li><small>${v.month}</small><b>${v.text}</b></li>`).join('')}</ul>` : '') +
        (r.extra ? `<p class="yr-extra">${r.extra}</p>` : '') +
        '<div class="yr-two">' +
        yearTurn.foot(item) +
        '</div></div></div>',
    )
    const g = fitShot(innerHeight < 600 ? 120 : 150),
      from = performance.now()
    artLoad([kidMini(), nextMini(y), 'grow', ...(y === 9 ? ['examcrowd'] : [])])
    const develop = () => {
      const k = still() ? 1 : Math.min(1, (performance.now() - from) / 1300)
      growing(g, r, y, 1 - (1 - k) ** 3)
      later(k < 1 ? 40 : 500, develop)
    }
    develop()
    music('warm')
    sound('page')
  }
  // 학교가 바뀌는 2월에는 새 교복을 입고 잰다.
  const nextMini = (y) => `mini-${s.family.girl ? 'girl' : 'boy'}${y < 3 ? 1 : y < 6 ? 2 : 3}`
  // 문틀 앞에 선 아이. 왼쪽이 3월, 오른쪽이 지금이다. 문틀에는 엄마와 아빠의 키도 그어 두어 얼마나 따라왔는지 보인다.
  // 몇 cm 차이는 그대로 그리면 안 보여서 1cm 를 실제보다 조금 크게 그린다.
  function growing(g, { then, now, grade }, y, k) {
    const { width: w, height: h } = g.canvas,
      place = $('stage'),
      share = Math.min(1, ((h / w) * place.width) / place.height),
      floor = h * 0.94,
      [, mom, dad] = heightNow(s),
      most = Math.max(now, mom, dad),
      high = (cm) => h * 0.8 * (1 - (most - cm) * 0.0088)
    g.imageSmoothingEnabled = false
    g.drawImage(place, 0, place.height * (1 - share) * 0.5, place.width, place.height * share, 0, 0, w, h)
    g.fillStyle = '#fff3dc99'
    g.fillRect(0, 0, w, h)
    dotted(g, (p) => {
      fill(p, '#d9ad78', 0, floor - 4, w, h - floor + 4)
      slab(p, '#c68a52', w * 0.43, -10, w * 0.14, floor + 8)
      fill(p, '#dba468', w * 0.443, 0, w * 0.018, floor)
    })
    // 왼쪽에는 올해의 아이, 오른쪽에는 새 학년의 아이가 선다.
    // 고2는 가디건에서 재킷으로, 고3은 교복에서 겨울 패딩으로 갈아입는다.
    const older = [bodyOf(Math.min(8, y), s.family.girl), y === 8 ? {} : bodyOf(Math.min(9, y + 1), s.family.girl)]
    const stand = (mini, x, cm, tall, dim, who) => {
      const own = (older[who].still && grownPic(older[who].sheet, older[who].cell, cm)) || grownPic(mini, 0, cm)
      if (!own) return
      const k = tall / own.tall
      g.save()
      g.globalAlpha = dim
      g.fillStyle = 'rgba(40,20,20,.28)'
      g.beginPath()
      g.ellipse(x, floor, tall * 0.2, tall * 0.03, 0, 0, 7)
      g.fill()
      g.imageSmoothingEnabled = true
      g.drawImage(own.pic, x - own.x * k, floor - own.foot * k, own.pic.width * k, own.pic.height * k)
      g.restore()
    }
    // 부모의 키는 가운데 문틀에 그은 금으로 남아 있다.
    for (const [cm, who] of [[dad, '아빠'], [mom, '엄마']]) {
      const at = floor - high(cm)
      dotted(g, (p) => fill(p, '#5a3418', w * 0.43, at - 2, w * 0.14, 5))
      print(g, `${who} ${Math.round(cm)}`, w * 0.503, at - w * 0.013, w * 0.032, '#3f220f')
    }
    const mark = (x0, x1, tall, text, col) => {
      const at = floor - tall
      dotted(g, (p) => fill(p, col, x0, at - 3, x1 - x0, 6))
      print(g, text, x0 < w * 0.4 ? w * 0.245 : w * 0.775, at - w * 0.018, w * 0.039, col)
    }
    if (then) {
      stand(kidMini(), w * 0.21, then, high(then), 0.75, 0)
      mark(w * 0.08, w * 0.43, high(then), `${grade} 3월 ${then}cm`, '#7a5b4a')
    }
    stand(nextMini(y), then ? w * 0.79 : w * 0.72, now, high(then ? then + (now - then) * k : now), 1, 1)
    if (k > 0.98) {
      mark(w * 0.57, w * 0.92, high(now), `지금 ${now}cm`, '#a8322a')
      if (then) {
        const up = Math.round((now - then) * 10) / 10
        dotted(g, (p) => slab(p, '#fff6d8', w * 0.4, floor - w * 0.15, w * 0.2, w * 0.066))
        print(g, `+${up}cm`, w * 0.5, floor - w * 0.103, w * 0.044, '#a8322a')
      }
    }
  }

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
    const street = narrow(),
      // 휴대폰에서는 갈 수 있는 동네만 한 장씩 넘겨 본다.
      list = street ? townOrder.filter((i) => i !== s.area && !(leaving() && towns[i][2] >= towns[s.area][2])) : townOrder
    write(
      `<div class="yr-first${leaving() ? ' yr-must' : ''}">${moveAsk(50)}</div>` +
        `<div class="yr-window${street ? ' yr-street' : ''}"><div class="yr-sign"><b>두꺼비 부동산</b>` +
        `<span>지금 우리 집은 ${townShort(s.area)}, 월 ${rent()}만 원, 학원가까지 ${towns[s.area][3]}분</span></div>` +
        `<div class="yr-houses">${list.map(street ? streetCard : houseCard).join('')}` +
        (street
          ? `</div><div class="yr-flip">${btn('◀', () => flip(-1), '', false, '앞 동네')}<span></span>${btn('▶', () => flip(1), '', false, '다음 동네')}</div></div>`
          : '<span class="yr-lunch" aria-hidden="true">점심 먹고<br>올게요<small>2시까지</small></span></div></div>') +
        `<div class="yr-deal">${dealIntro()}</div>`,
    )
    if (!street) return
    const row = $('paper').querySelector('.yr-houses'),
      count = $('paper').querySelector('.yr-flip span'),
      now = () => Math.round(row.scrollLeft / Math.max(1, row.clientWidth)),
      tell = () => (count.textContent = `${now() + 1} / ${list.length}`)
    // 끝에서 한 번 더 넘기면 처음으로 돌아온다.
    function flip(by) {
      row.scrollTo({ left: ((now() + by + list.length) % list.length) * (row.clientWidth + 10), behavior: still() ? 'auto' : 'smooth' })
      sound('page')
    }
    row.addEventListener('scroll', tell, { passive: true })
    tell()
  }
  // 휴대폰의 동네 한 장. 계약서를 펴기 전에 견줄 것만 크게 적는다.
  function streetCard(i) {
    const to = towns[i]
    return btn(
      `${townPic(i)}<b>${townShort(i)}</b><span class="yr-word">${to[6]}</span>` +
        `<span class="yr-line">한 달 월세와 관리비<em>${to[2]}만${versus(to[2] - rent())}</em></span>` +
        `<span class="yr-line">학원가까지<em>${to[3]}분</em></span><span class="yr-see">계약서 보기</span>`,
      () => openTown(i),
      'yr-house',
      false,
    ).replace('<button', `<button data-town="${i}"`)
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
      .forEach((n, k) => n.setAttribute('aria-pressed', String(+(n.dataset.town ?? townOrder[k]) === i)))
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
      line('학원가까지', `${towns[s.area][3]}분 → ${towns[i][3]}분`, 'yr-known') +
      line('월세와 관리비', `${rent()}만 → ${towns[i][2]}만`, 'yr-known') +
      `<p>${tell(s, moveSchool(i))}</p></div>${why ? '' : moveToll(i, !plain)}` +
      '<div class="yr-sum">' +
      line('지금 통장', signed(s.현금).replace('+', '')) +
      line('돌려받는 보증금', signed(s.보증금)) +
      // 보증금을 돌려받으면 은행이 먼저 줄을 선다. 이 줄이 빠지면 남는 돈이 안 맞아 보인다.
      (cash.repaid > 0 ? line('남은 대출 갚기', signed(-cash.repaid)) : '') +
      line('새 집 보증금', signed(-towns[i][1])) +
      line('이사비와 복비', signed(-cash.cost)) +
      (deal.draw ? line('빌리는 돈', signed(deal.draw)) : '') +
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
  const months = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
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
      sent = cost('{첫째} 용돈과 방값'),
      lesson = (m.tuition || 0) + (m.repeat || 0),
      fees = cost('고등학교 등록금'),
      debt = cost('대출 갚기') + cost('이자'),
      fund = cost('대학 통장에 넣기'),
      // ‘설날 세뱃돈과 차례상’은 칸이 좁아 ‘설날’만 적는다.
      extraBill = only ? [only[0].split(/과 |와 | 세뱃| 차례/)[0], only[1]] : ['', 0]
    const rest = m.spent - rent - living - sent - lesson - fees - debt - fund - extraBill[1]
    const parts = [
      ['월세', rent],
      // 생활비는 동네를 고를 때 본 그 숫자다. 취미와 차비를 섞으면 첫 달부터 다른 돈이 된다.
      ['생활비', living],
      // 둘째를 키우는 집에서 나가 사는 첫째한테 보내는 돈(heir.js)
      ['첫째한테', sent],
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
    `</p>${slip.why ? `<p class="yr-why">${slip.why}</p>` : ''}${slip.line ? `<p>${quote(slip.line)}</p>` : ''}</div></div>`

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
    gradView,
    uniformView,
    yearEndView,
    // 한 해를 여닫는 장면(yearturn.js)이 빌려 쓴다.
    yearTools: { enter, later, chips, movedRow, face, sound, music, still, narrow, scene: sceneView, fit: fitScene },
  }
})()
