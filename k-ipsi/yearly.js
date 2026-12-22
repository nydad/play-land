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
    root.classList.toggle('yr-lowest', !narrow() && tall <= 730)
  }
  addEventListener('resize', () => requestAnimationFrame(measure))
  let visit = 0
  // 화면을 통째로 쓴다. 모양은 data-view 를 보고 yearly.css 가 바꾼다.
  function enter(name, scene, date) {
    visit++
    measure()
    $('book').style.removeProperty('--yr-cut')
    show(scene, '', '', '', { view: 'yr-' + name, date })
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
  // 캠프는 마지막 날 연극을 하는 강당 사진을 쓴다. 교실 사진은 창밖에 벚꽃이 피어 있어 7월과 안 맞는다.
  const summers = [
    {
      ad: ['입장료 0원, 준비물 없음', '늦잠 무료, 낮잠도 무료', '고등학생은 눈치 별도'],
      yes: '“그래, 쉬자.”',
      face: 'cheer',
    },
    {
      ad: ['선착순 30명, 9시 1분 마감', '중학생 환영 (작년에 0명)'],
      yes: '“알람 맞췄어.”',
      place: 'hall',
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
      // 지금 있는 할머니 댁 그림은 창밖에 눈이 온다. 명절 그림이 새로 오기 전에는 밥상을 보여 준다.
      until: 'outing',
      spare: 'dinner',
      look: '--yr-zoom:1.36;--yr-at:62% 100%',
    },
    {
      ad: ['에어컨 공짜, 만화책 무제한', '열람실 바로 옆이 매점', '아침 7시면 자리 있음 (거의)'],
      yes: '“회원증 챙겨.”',
      face: 'giggle',
    },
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
  // 해마다 아이가 하는 말. 방학은 갈수록 짧아지고 부탁은 갈수록 짧지 않다.
  const summerAsk = {
    2: '방학 때 뭐 해? 하나만 골라 줘!',
    3: '초등학교 마지막 방학이야. 잘 골라야 돼.',
    4: '중학교는 방학이 더 짧대. 나만 몰랐어?',
    5: '또 학원이야? 하나만 해.',
    6: '고등학교 가면 방학도 없다던데. 이번에 놀아야 돼.',
    7: '방학 3주래. 하나밖에 못 해.',
    8: '내년엔 고3이잖아. 그럼 이게 마지막 방학 아니야?',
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
      .map(({ kind, turn }) => {
        const look = summers[kind]
        return `<i>${pic(summerPlace(look, vacationTypes[kind].place), stoodIn(look) ? look.look : '')}<b>${grades[year({ turn })]}</b></i>`
      })
      .join('')}</span>`
  function holidayView(item = {}) {
    if (item.taken) return holidayPhoto(item)
    enter('fridge', { place: 'fridge', who: 'child', face: 'cheer' })
    write(
      `<div class="yr-top">${say('child', 'giggle', narrow() ? 52 : 72, summerAsk[year(s)] || summerAsk[8])}${summerWall()}` +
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
      `<i class="yr-magnet"></i>${didBefore(h.i)}${pic(summerPlace(look, h.place), stoodIn(look) ? look.look : '')}` +
        `<span class="yr-cost">${h.cost ? `<b>${comma(h.cost)}</b>만 원` : '<b>공짜</b>'}</span>` +
        `<span class="yr-body"><span class="yr-ad">${look.ad?.[Math.min(level(), look.ad.length - 1)] || ''}</span><b>${h.title}</b><small>${h.hint}</small>` +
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
      lines = aftermath[r.i] || [''],
      // 같은 여름을 두 번 보내도 뒷이야기는 다르다.
      nth = level() + pastSummers().filter((h) => h.kind === r.i && stage(h) === stage(s)).length
    enter('photo', {
      place: summerPlace(look, r.place),
      who: look.who || 'child',
      face: look.face || 'cheer',
      tone: 'smile',
    })
    $('time').textContent = grades[year(s)] + ' 여름, ' + r.title
    $('caption').innerHTML =
      `<div class="yr-said">${face('child', look.face || 'cheer', narrow() ? 52 : 64)}<q>${r.text}</q></div>` +
      `<p>${quote(tell(s, lines[nth % lines.length]))}</p>`
    $('under').innerHTML = movedRow(r.moved) + btn(sign('album', 22) + '앨범에 끼우기', () => done(), 'yr-go')
    later(180, () => sound('tick'))
  }

  // ── 남들 앞에 서는 날 ─────────────────────────────────
  // 신청서 → 집에서 하는 연습 → 그날의 순서지 → 부모석 → 첫 박수 → 결과. 부모석에서 하는 일은 해마다 다르다.
  // 초등학생은 봐 달라고 하고, 중학생은 보지 말라고 하고, 고등학생은 다시 옆자리를 내준다. 놀이의 규칙이 그대로 그 이야기다.
  // paper 신청서가 온 날, sheet 순서지(셋째 줄이 우리 아이), just 바로 앞 순서, hush 끝난 직후의 객석
  const falls = {
    2: {
      paper:
        '{아이} 가방 밑에서 젖은 종이가 나왔다. 학예회 신청서였다. 받은 건 2주 전이고 내는 건 내일이다. 물병 뚜껑은 내일부터 잘 닫겠다고 한다.',
      sheet: [
        ['여는 말씀', '교장 선생님'],
        ['나비 춤', '1학년 열두 명'],
        ['리코더 합주', '4학년 전체'],
      ],
      just: '바로 앞이 1학년 나비 춤이었다. 열두 마리 중에 세 마리가 울었고 객석은 난리가 났다. 하필 그다음이다.',
      sit: '자리에 앉기',
      seat: 'shoot',
      tip: ['앞사람 태블릿이 무대를 다 가려요', '비킬 때 찰칵!'],
      hit: '찰칵',
      hush: '끝났다. 강당이 조용하다. 아무도 먼저 안 움직인다.',
    },
    3: {
      paper:
        '마지막 운동회라 6학년은 다 하나씩 맡아야 한다. {아이}이/가 신청서를 내밀면서 연필까지 깎아 왔다. 연필 깎는 건 처음 봤다.',
      sheet: [
        ['준비 체조', '전교생과 교감 선생님'],
        ['교장 선생님 말씀', '짧게'],
        ['박 터뜨리기', '어른도 나오세요'],
      ],
      just: '순서지에 ‘짧게’라고 적힌 말씀이 11분 만에 끝났다. 돗자리마다 박수가 나왔다. 끝나서 치는 박수였다.',
      sit: '돗자리에서 일어나기',
      seat: 'shout',
      tip: ['운동장이 너무 시끄러워서 안 들려요', '마구 눌러서 목청껏!'],
      hit: '소리 지르기',
      hush: '끝났다. 운동장이 잠깐 조용해졌다.',
    },
    4: {
      paper:
        '빨래를 널다가 교복 주머니에서 종이를 찾았다. 발표회 신청서였는데 글씨가 반은 날아갔다. 그래서 칸이 세 개만 보인다.',
      sheet: [
        ['꽃 이름 40개 외우기', '2반'],
        ['구구단 랩', '3반'],
        ['내가 만든 의자', '앉지 마세요'],
      ],
      just: '바로 앞이 구구단 랩이었다. 칠 단에서 막히자 부모들이 대신 외워 줬다. 제일 크게 외운 사람은 {짝}이다/다.',
      sit: '교실 맨 뒤에 서기',
      seat: 'word',
      tip: ['{아이}이/가 할 말을 자꾸 까먹어요', '맞는 말을 입모양으로!'],
      hit: '…',
      hush: '끝났다. 교실이 조용하다. 뒤에서 의자가 삐걱했다.',
    },
    5: {
      ago: 3,
      paper:
        '밤 열 시에 방문 밑으로 종이가 한 장 나왔다. 축제 신청서였다. 맨 아래에 연필로 쓰여 있었다. ‘골라 줘. 들어오지는 말고.’',
      at: 'shutDoor',
      who: 'meOnly',
      sheet: [
        ['교가, 록 버전', '선생님 밴드'],
        ['댄스부', '앙코르 두 번'],
        ['경품 뽑기', '1등 문화상품권'],
      ],
      just: '바로 앞 댄스부가 앙코르를 두 번 받고 내려갔다. {짝}이/가 모자를 더 눌러썼다. “우리 애가 다음이지? 하필.”',
      sit: '기둥 뒤로 숨기',
      seat: 'peek',
      tip: ['누르고 있으면 보여요', '이쪽을 보면 손을 떼세요!'],
      hit: '고개 내밀기',
      hush: '끝났다. 체육관이 조용하다. 지금 손뼉을 치면 들킨다.',
      clap: '에라, 박수 치기',
    },
    6: {
      paper:
        '{아이}이/가 양말을 한 짝만 신고 물었다. “나 합창 대회 때 뭐 할까?” 나한테 뭘 물어본 건 여름 뒤로 처음이다. 아침밥 푸던 주걱을 내려놨다.',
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
      tip: ['울기 금지라고 했어요', '눈물이 차면 꾹 눌러 천장 보기'],
      hit: '천장 보기',
      hush: '끝났다. 강당이 조용하다. 코 푸는 소리가 세 군데서 났다.',
    },
    7: {
      paper:
        '“이거 하면 생기부에 들어간대.” {아이}이/가 먼저 말했다. 그건 내가 하려던 말이다. 할 말이 없어져서 신청서만 들여다봤다.',
      sheet: [
        ['천문부', '별 사진, 구름 많음'],
        ['로봇부', '인사하는 로봇'],
        ['바둑부', '한 판 두실 분, 두 시간'],
      ],
      just: '바로 앞은 로봇이었다. 로봇이 허리를 굽히길래 {짝}도 같이 숙였다. 로봇은 벌써 들어갔는데 {짝}은/는 아직 숙이고 있었다.',
      sit: '{짝} 옆에 바짝 앉기',
      seat: 'sit',
      few: true,
      tip: ['{짝}이/가 자꾸 일어나려고 해요', '일어나는 순간 붙잡기!'],
      hit: '붙잡기',
      hush: '끝났다. 부모 여섯 명이 서로 눈치를 본다.',
    },
    8: {
      paper:
        '{아이}이/가 밥상에 신청서를 펴 놓고 세 번을 지웠다 썼다. 김치에 지우개 가루가 떨어졌다. “이번이 마지막이란 말이야.”',
      at: 'dinner',
      sheet: [
        ['타로 보는 교실', '연애운만 봐 드림'],
        ['식혜 가게', '한 컵 천 원'],
        ['마지막 청소', '쓰레기는 각자 집으로'],
      ],
      just: '옆 반 식혜 가게는 벌써 줄이 계단까지 섰다. 한 컵 사서 들고 왔더니 {아이}이/가 말했다. “거기 거를 사 왔어?”',
      sit: '내준 의자에 앉기',
      seat: 'three',
      few: true,
      tip: ['셋이 나오는 사진, 딱 석 장만', '셋 다 눈을 떴을 때 찰칵!'],
      hit: '찰칵',
      hush: '끝났다. {아이}이/가 의자를 하나씩 접는다.',
      clap: '혼자라도 박수 치기',
    },
  }
  const outdoor = ['field', 'playground', 'river', 'riverBike', 'beach', 'gate', 'hallway']
  const skinOf = (place) =>
    outdoor.includes(place) ? 'field' : ['hall', 'gym'].includes(place) ? 'curtain' : 'door'
  const fallOf = (day) => falls[day.year] || falls[2]
  // 무대에 서기까지 집에서 벌어진 일. [글, 단추, 장소, 누가, 얼굴]
  const rehearsals = {
    song: [
      '두 달 동안 욕실에서 같은 노래가 나왔다. 2절까지 부르느라 샤워가 30분이 됐다. 이제 {짝}도 2절까지 따라 부른다.',
      '같이 2절 불러 주기',
      'living',
      'couple',
    ],
    magic: [
      '집에서 동전이 자꾸 없어졌다. 사라지게 하는 건 다 된다고 한다. 도로 나오게 하는 건 아직 배우는 중이다. 지금까지 2,300원이 사라졌다.',
      '2,300원은 모르는 척하기',
      'dinner',
      'child',
      'giggle',
    ],
    skit: [
      '토요일마다 {친구}이/가 와서 둘이 방문을 닫았다. 웃는 소리만 두 시간씩 났다. 대사는 언제 외우느냐고 물었더니 웃는 게 대사라고 한다.',
      '문 앞에 과자 놓고 오기',
      'room',
      'friend',
      'cheer',
    ],
    relay: [
      '아침마다 학교까지 뛰어갔다. 안 늦었는데도 뛰었다. 실내화 가방이 바통이라고 한다. 그 바통을 집에 두 번 놓고 갔다.',
      '바통 들고 따라 뛰기',
      'gate',
      'child',
      'cheer',
    ],
    cheer: [
      '호루라기를 사 달라고 해서 사 줬다. 천 원이었다. 사흘 뒤에 아랫집에서 올라왔다. 호루라기를 뺏었더니 입으로 “삐익” 하기 시작했다.',
      '아랫집에 귤 갖다주기',
      'living',
      'child',
      'cheer',
    ],
    mic: [
      '저녁을 먹는데 숟가락을 들고 중계를 시작했다. “아, {나} 선수, 김치를 집습니다. 놓칩니다!” 두 달째 반찬을 마음 편히 못 집는다.',
      '김치 다시 집어 보기',
      'dinner',
      'family',
      'giggle',
    ],
    bake: [
      '주말마다 부엌에서 밀가루를 반죽했다. 실험이라 먹으면 안 된다고 했다. 먹고 싶게 생기지도 않아서 다행이었다.',
      '밀가루 한 봉지 더 사 두기',
      'kitchen',
      'child',
      'school',
    ],
    map: [
      '토요일마다 지도를 그린다고 나갔다. 점심 먹고 나가면 저녁때 왔다. 들어올 때는 꼭 입가가 빨갰다.',
      '말없이 휴지 건네기',
      'door',
      'child',
      'giggle',
    ],
    play: [
      '밥 먹다 말고 영어로 중얼거렸다. 무슨 역할이냐고 물었더니 스포일러라 말 못 한다고 했다. 그 말만 한국말이었다.',
      '알아들은 척 끄덕이기',
      'dinner',
      'family',
      'school',
    ],
    drum: [
      '식탁에서 젓가락으로 드럼을 쳤다. 냄비 뚜껑이 심벌이다. 시끄럽다고 했더니 냄비 뚜껑을 하나 더 꺼내 왔다. 석 달째 국이 식는다.',
      '국 한 번 더 데우기',
      'dinner',
      'family',
      'giggle',
    ],
    ghost: [
      '밤마다 {아이} 방에서 비명이 났다. 연습이라고 한다. 세 번은 뛰어갔고 네 번째부터는 안 갔다. 네 번째는 진짜 벌레였다.',
      '벌레 잡아 주고 나오기',
      'shutDoor',
      'meOnly',
    ],
    mc: [
      '거울 앞에서 칫솔을 들고 사회를 봤다. “자, 다음 순서는요!” 하고 입을 헹궜다. 나한테는 여전히 “어”, “아니”, “몰라” 셋만 한다.',
      '나도 “어.” 하고 지나가기',
      'living',
      'child',
      'cheer',
    ],
    baton: [
      '젓가락을 쥐면 먹지는 않고 저었다. 하도 저어서 {짝}도 따라서 고개를 흔들었다. 생선은 두 번 데웠다.',
      '젓가락 대신 숟가락 주기',
      'dinner',
      'family',
      'school',
    ],
    piano: [
      '밤 아홉 시가 넘으면 식탁을 건반처럼 쳤다. 아랫집에는 안 들리는 연습이다. 식탁을 못 치워서 두 달 동안 서서 커피를 마셨다.',
      '서서 마저 마시기',
      'dinner',
      'child',
      'school',
    ],
    lyrics: [
      '공책을 들여다보면서 혼자 웃었다. 뭐냐고 물으면 덮었다. 세 번 물었고 세 번 덮었다. {짝}이/가 물어봐도 덮길래 조금 안심했다.',
      '네 번째는 안 물어보기',
      'room',
      'child',
      'giggle',
    ],
    foam: [
      '토요일마다 과학실에 갔다. 집에 오면 소매에서 세제 냄새가 났다. 빨래를 도와준 줄 알고 칭찬할 뻔했다.',
      '그래도 칭찬하기',
      'lab',
      'child',
      'school',
    ],
    court: [
      '말끝마다 “이의 있습니다”라고 했다. 설거지에도, 용돈에도, 그만 자라는 말에도. 판사는 나인데 지는 것도 나다.',
      '“기각합니다.” 하기',
      'dinner',
      'family',
      'school',
    ],
    lunch: [
      '급식표를 열두 장 모아서 벽에 붙이고 돈가스에만 빨간 동그라미를 쳤다. 내가 붙여 둔 입시 일정표 위였다. 뗄 수가 없었다.',
      '일정표 새로 뽑아 오기',
      'room',
      'child',
      'giggle',
    ],
    food: [
      '주말마다 떡볶이를 만들었다. 연습이라고 했다. 두 달 동안 주말마다 먹었다. 나 매운 거 못 먹는다는 말을 아직 못 했다.',
      '한 그릇 더 달라고 하기',
      'kitchen',
      'child',
      'cheer',
    ],
    radio: [
      '방에서 낮은 목소리가 들렸다. 누구랑 통화하나 싶어 문 앞에 한참 서 있었다. “지금까지 {아이}이었습니다.” 방송 연습이었다. 발소리를 죽이고 돌아왔다.',
      '못 들은 척하기',
      'shutDoor',
      'meOnly',
    ],
    cafe: [
      '물 좀 달라고 했더니 영어로 주문하라고 했다. “워터, 플리즈.” 물 받는 데 3분 걸렸다. {짝}은/는 그 뒤로 직접 떠다 마신다.',
      '“땡큐.” 하고 받기',
      'kitchen',
      'family',
      'cheer',
    ],
  }
  // stageHint 는 말로만 알려 주므로 그 말에서 얼굴과 자신감 칸을 고른다.
  const nerves = {
    '자신 있어 보여요': [3, 'cheer', ['이건 눈 감고도 해.', '나 이거 잘하는 거 알지?', '연습 안 해도 될걸?']],
    '해 볼 만해요': [2, 'school', ['연습하면 될 것 같은데.', '틀려도 티 안 나겠지?', '이거면 뭐, 해 볼게.']],
    '많이 떨려 해요': [1, 'uneasy', ['벌써 배 아파.', '이거 하면 {나}은/는 오지 마.', '…나 진짜 이거 해?']],
  }
  function stageDayView(item = {}) {
    const day = stageDayOf(s)
    if (!day) return done()
    if (!item.show) return formView(item, day)
    return item.show.shot ? bowView(item, day) : dayView(item, day)
  }
  // 식탁에 놓인 신청서. 무대까지 두 달이 남은 때로 잠깐 돌아간다.
  function formView(item, day) {
    const fall = fallOf(day)
    const ago = fall.ago || 2
    enter(
      'form',
      {
        place: fall.at || 'living',
        who: fall.who || 'child',
        face: ['cheer', 'school', 'school'][level()],
        turn: s.turn - ago,
      },
      counts[ago] + ' 달 전',
    )
    $('caption').innerHTML = `<p>${quote(tell(s, fall.paper))}</p>${wall()}`
    write(
      `<div class="yr-form"><h1>${tell(s, day.name)} 신청서</h1><p class="yr-rule"><b>하나만 고르세요</b></p>` +
        day.acts.map((act, n) => actCard(act, n, () => signUp(item, day, act, n))).join('') +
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
        (by ? face('child', by.face, 40, { ...s, turn: old.turn }) : `<i>${now ? '?' : ''}</i>`) +
        `<small>${by ? by.seal : grades[y]}</small></span>`
      )
    }
    return `<div class="yr-wall" aria-label="그동안 선 무대">${stageDays.map(cell).join('')}</div>`
  }
  // 이 순서를 위해 해 둔 일. 저녁에 시킨 달은 여덟 달까지 쌓이고, 과목은 다섯 단계로 본다.
  function prepOf(act) {
    if (act.hob) {
      const n = s.history.slice(-12).filter((h) => h.board?.includes('hobby:' + act.hob)).length
      return [`저녁에 ${hobbies[act.hob][0]}`, Math.min(8, n), 8, n + '달']
    }
    const at = skills.indexOf(act.stat),
      now = at < 0 ? { level: 2, word: '보통이에요' } : standing(s, at)
    return [`${at < 0 ? act.stat : subjectName(at)} 실력`, now.level + 1, 5, now.word]
  }
  function actCard(act, k, fn) {
    const hint = stageHint(s, act),
      [n, mood, lines] = nerves[hint] || nerves['해 볼 만해요'],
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
  function signUp(item, day, act, n) {
    if (item.show) return
    const r = playStage(s, act.key)
    if (!r) return done()
    // 결과는 여기서 정해진다. 부모석은 보는 사람의 몫이고, 도중에 창을 닫아도 무대에 두 번 서지 않는다.
    item.show = { ...r, key: act.key, act: tell(s, act.name), flair: flairOf(act) }
    save()
    $('paper')
      .querySelectorAll('.yr-act')
      .forEach((card, k) => card.classList.add(k === n ? 'yr-signed' : 'yr-passed'))
    sound('stamp')
    later(still() ? 0 : 780, () => homeView(item, day))
  }
  function homeView(item, day) {
    const [text, go, place, who, look] = rehearsals[item.show.key] || []
    if (!text) return dayView(item, day)
    enter('home', { place, who, face: look || 'smile', turn: s.turn - 1 }, '그동안 집에서는')
    $('caption').innerHTML = `<p>${quote(tell(s, text))}</p>`
    $('under').innerHTML = btn(go, () => dayView(item, day), 'yr-go')
  }
  // 그날. 왼쪽은 부모가 본 것, 오른쪽은 손에 든 순서지다.
  function dayView(item, day) {
    const fall = fallOf(day),
      [first, just, after] = fall.sheet
    enter('day', { place: day.place, who: 'none' })
    $('caption').innerHTML = `<h1>${tell(s, day.name)}</h1><p>${quote(tell(s, day.text))}</p>`
    const row = ([what, who], cls = '') => `<li class="${cls}"><b>${what}</b><span>${who}</span></li>`
    const mine = [item.show.act, fall.group ? tell(s, '{아이}네 반') : s.name]
    write(
      `<div class="yr-program"><h2>순서지</h2><ol>${row(first)}${row(just)}${row(mine, 'yr-mine')}${row(after)}</ol>` +
        `<p>${quote(tell(s, fall.just))}</p>${btn(tell(s, fall.sit), () => seatView(item, day), 'yr-go')}</div>`,
    )
    squeeze()
    sound('schoolbell')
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
      best: ['{짝}이/가 이 사진으로 프로필을 바꿨다. 10분 만이었다.', '부부+2'],
      clear: ['옆에 있는 {짝}에게 보냈더니 하트가 세 개 왔다. 말로 해도 되는데.', '부부+1'],
      half: ['반은 {아이}, 반은 앞사람 태블릿이다.'],
      head: ['앞사람 태블릿이 아주 선명하다. 자세히 보면 그 안에 {아이}이/가 있다.'],
      late: ['언제 누를지 재다가 끝났다. 그래도 눈으로는 다 봤다.'],
      eyes: ['사진은 한 장도 없다. “{나}만 폰 안 들고 있더라. 찾기 쉬웠어.” {아이}이/가 말했다.', '신뢰+2'],
    },
    shout: {
      loud: ['운동장 끝까지 들렸다. {아이}은/는 손은 안 흔들고 턱만 한 번 더 들었다. 귀가 빨갰다.', '신뢰+2'],
      half: ['옆 돗자리까지는 들렸다. 그 집 할아버지가 {아이} 이름을 같이 불러 줬다.', '신뢰+1'],
      low: ['소리를 지른다고 질렀는데 바로 옆 {짝}도 못 들었다.'],
      mute: ['한 번도 못 질렀다. 대신 {짝} 목이 다 쉬었다.'],
    },
    word: {
      all: ['세 번 까먹었고 세 번 다 알려 줬다. 집에 와서 {아이}이/가 말했다. “{나} 입 되게 크더라.”', '신뢰+2'],
      wrong: [
        '{번} 번은 내가 엉뚱한 말을 알려 줬다. {아이}은/는 믿고 그대로 말했다. 박수는 거기서 제일 크게 나왔다.',
        '신뢰+1',
      ],
      joke: ['세 번 다 엉뚱한 말이었다. {짝}은/는 웃다가 복도로 나갔다. 선생님이 개그반이냐고 물으셨다.', '부부+1'],
      late: ['{번} 번은 늦었다. {아이}은/는 “그거 있잖아요”로 넘어갔다. 신기하게 다들 알아들었다.', '신뢰+1'],
      none: ['입만 벌리고 있다가 끝났다. “{나}, 아까 하품했어?” {아이}이/가 물었다.'],
    },
    peek: {
      safe: ['끝날 때까지는 안 들켰다. 저녁에 {아이}이/가 물었다. “기둥 뒤에 모자 쓴 사람, {다른부모}지?”', '신뢰+2'],
      once: ['한 번 들켰다. 얼른 기둥에 붙은 종이를 읽는 척했다. ‘기대지 마시오’였다. 기대고 있었다.', '신뢰+1'],
      seen: ['{번} 번 들켰다. 마지막에는 {아이}이/가 그냥 손을 흔들어 줬다.', '부부+1'],
      wall: ['거의 기둥만 봤다. 페인트를 두 번 칠한 기둥이다.'],
    },
    tears: {
      dry: ['안 울었다. 대신 강당 천장에 전등이 열네 개라는 걸 알게 됐다. 하나는 나갔다.', '신뢰+2'],
      once: ['딱 한 방울이었는데 {아이}이/가 봤다. “울기 금지라고 했지.” 하품이라고 했다.', '신뢰+1'],
      wet: ['휴지 한 통을 {짝}이랑/랑 다 썼다. 누가 먼저 울었는지는 아직도 서로 우긴다.', '부부+2'],
      lamp: ['안 울려고 천장만 봤다. 노래는 다 들었다. 얼굴은 {짝}이/가 찍어 둔 걸로 봤다.'],
    },
    sit: {
      firm: ['{짝}은/는 끝까지 못 일어났다. 셔츠 한쪽 소매가 늘어났다. 아직도 그 셔츠를 입는다.', '신뢰+2'],
      once: ['딱 한 번 놓쳤다. “우리 애예요!” 온 부모가 여섯 명뿐이라 아주 잘 들렸다.', '신뢰+1'],
      loose: ['{번} 번이나 일어났다. 마지막에는 선생님이 {짝} 의자를 맨 앞으로 옮겨 주셨다.', '부부+1'],
    },
    three: {
      best: ['셋 다 눈을 떴다. {아이}이/가 한참 보더니 자기한테도 보내 달라고 했다.', '신뢰+2'],
      me: ['나만 눈을 감았다. {아이}은/는 그 사진이 제일 좋다고 한다. 이유는 안 알려 준다.', '신뢰+1'],
      mate: ['{짝}만 눈을 감았다. 다시 찍자니까 {아이}이/가 그냥 두라고 했다. “원래 저 표정이잖아.”', '신뢰+1'],
      kid: ['{아이}만 눈을 감았다. 지워 달라고 해서 지웠다고 했다. 아직 있다.', '부부+1'],
      two: ['셋 중에 둘이 눈을 감았다. 이렇게 찍기가 더 어려운 거라고 {짝}이/가 우긴다.', '부부+1'],
      late: ['찍자는 말을 언제 할까 재다가 끝났다. 대신 의자에 앉아서 끝까지 봤다.'],
    },
    still: ['아무것도 안 하고 끝까지 봤다. “{나} 오늘 얌전하더라.” {아이}이/가 말했다. 칭찬이었다.', '신뢰+1'],
  }
  const outcomeOf = ({ seat, kind }) => outcomes[seat]?.[kind] || outcomes.still
  const crowdLines = {
    open: ['“거기 태블릿 좀 내려 주세요.”', '“안 보여요, 앞에!”', '“배터리 3퍼센트야, 어떡해.”'],
    mid: ['“쟤가 누구 집 애야?”', '“어머, 많이 컸다.”', '“쉿, 시작했어.”'],
    win: ['“와아아아!”', '“쟤 누구야? 너무 잘한다.”'],
    ok: ['“잘한다!”', '“아이고, 예뻐라.”'],
    fail: ['“괜찮아! 괜찮아!”', '“괜찮아, 다시 해!”'],
  }
  const shotNames = {
    best: '인생 사진',
    clear: '건졌다',
    half: '반쪽',
    head: '태블릿',
    me: '나 감음',
    mate: '{짝} 감음',
    kid: '{아이} 감음',
    two: '둘 감음',
  }
  const shotSound = { best: 'success', clear: 'good', head: 'bad' }
  const yells = {
    relay: ['{이름}아/야!', '뛰어!', '다 왔어!', '더 빨리!'],
    cheer: ['{이름}아/야!', '멋있다!', '이쪽 봐!', '한 번 더!'],
    mic: ['{이름}아/야!', '잘한다!', '목소리 좋다!', '더 크게!'],
  }
  // 중1이 까먹는 말. [아이가 하다 만 말, 맞는 말, 입모양이 비슷한 엉뚱한 말]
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
            kind = shotKind(c.lens, x, t)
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
        heard = 0
      return {
        press(t) {
          power = Math.min(1, power + 0.095)
          top = Math.max(top, power)
          const loud = power > 0.75
          c.fly(loud && n % 2 ? '{이름}아/야아아아!' : words[n % words.length], power, [0.2, 0.8, 0.26, 0.74][n % 4])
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
        look: (t) => ({ chin: heard ? t - heard : 0 }),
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
        look: (t) => ({ ask: asking(), mood: asking() || t - doneAt > 1.5 ? '' : got[on] === 'late' ? 'quiet' : 'cheer' }),
        gauge: () => ['입모양', starts.map((_, i) => (got[i] === 'good' ? 'good' : got[i] ? 'miss' : ''))],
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
    enter('show', { place: day.place, who: 'none' })
    write(
      `<div class="yr-cam ${film ? 'yr-phone' : 'yr-seat'}" data-seat="${fall.seat}" data-skin="${skinOf(day.place)}" data-phase="wait"` +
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
      c.fly('짝!', 0.45, 0.5, 1.12)
      if (late) c.say('옆 사람이 먼저 쳤다.')
      const many = { win: 11, ok: 7, fail: 4 }[show.grade] || 7
      later(620, () => {
        show.loud = show.grade
        sound((bows[show.grade] || bows.ok).noise)
        c.say(pick(crowdLines[show.grade] || crowdLines.ok, 'cry'))
      })
      for (let i = 0; i < many; i++)
        later(640 + i * 105, () => {
          sound('tick')
          // 양옆에서만 올라온다. 가운데는 아이 얼굴이다.
          c.fly('짝', Math.random() * 0.3, (i % 2 ? 0.04 : 0.8) + Math.random() * 0.16, 0.9)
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
        const label = cue === 'stop' ? (fall.seat === 'peek' ? '손 떼기!' : '이제 떼기') : fall.hit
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
        if (watched) stagePic(g, at, show)
        else paints[fall.seat](g, at, { ...play.look(at), behind: words }, show)
        if (watched || fall.seat !== 'shout') words()
      } else {
        // 끝나고 꾸벅 인사한다.
        const bend = phase === 'hush' && !still() ? Math.sin(Math.min(1, Math.max(0, rest - 0.25)) * Math.PI) : 0
        const mood = phase !== 'hush' && rest > 0.6 && show.grade !== 'fail' ? 'cheer' : 'kids'
        stagePic(g, at, { ...show, mood }, { hop: -bend * 60, dark: phase === 'hush' })
        crowd(g, clock, show.loud, show.few)
        if (fall.seat === 'peek') pillar(g, clock, 1)
        if (phase !== 'hush') myHands(g, clock - clapAt)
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
  const kidBox = (w, h) => ({ size: Math.min(w * 0.86, h * 0.7), bottom: h * 0.9 })
  const square = ({ width: w, height: h }) => {
    const k = kidBox(w, h),
      size = Math.min(w, h, k.size * 1.16)
    return [(w - size) / 2, Math.max(0, k.bottom - k.size * 1.05), size, size]
  }
  // 셋이 찍은 사진은 옆으로 길게 다 들어가야 한다.
  const together = ({ width: w, height: h }) => {
    const wide = Math.min(w, h * 1.7),
      tall = Math.min(h, wide)
    return [(w - wide) / 2, h - tall, wide, tall]
  }
  function shotKind({ width: w, height: h }, x, t) {
    const cover = Math.max(0, Math.min(1, (0.57 - Math.abs(x)) / 0.42))
    if (cover > 0.6) return 'head'
    if (cover > 0.12) return 'half'
    return t > POSE[0] && t < POSE[1] + 0.2 ? 'best' : 'clear'
  }
  function moodAt(t, { grade, mood }) {
    if (mood) return mood
    if (t < CRISIS[0]) return 'kids'
    if (t < CRISIS[1]) return grade === 'win' ? 'kids' : 'quiet'
    return grade === 'fail' && t < POSE[1] ? 'kids' : 'cheer'
  }
  const paints = {
    shoot(g, t, { x }, show) {
      stagePic(g, t, show)
      crowd(g, t, show.loud, show.few)
      tablet(g, t, x, show)
    },
    shout(g, t, { chin, cry, behind }, show) {
      const { width: w, height: h } = g.canvas
      // 다 들린 순간, 손은 안 흔들고 턱만 한 번 든다. 외침은 아이 뒤로 지나간다.
      stagePic(g, t, show, { behind, hop: chin > 0 && chin < 0.5 ? Math.sin(chin * 6.28) * 34 : 0 })
      crowd(g, t, show.loud, show.few)
      if (cry) {
        const big = cry > 0.98
        inkText(g, tell(s, big ? '{이름}아/야아아아!' : '{이름}아/야!'), w / 2, h * 0.17, h * (big ? 0.13 : 0.09))
      }
    },
    word(g, t, { ask, mood, cry }, show) {
      const { width: w, height: h } = g.canvas,
        { size, bottom } = kidBox(w, h)
      // 말이 막히면 몸을 돌려 뒤에 선 나를 찾는다.
      stagePic(g, t, show, { mood, flip: ask })
      crowd(g, t, show.loud, show.few)
      if (ask) inkText(g, '…?', w / 2 + size * 0.3, bottom - size * 0.76, size * 0.22)
      if (cry) inkText(g, `“${cry}”`, w / 2, h * 0.17, h * 0.1)
    },
    peek(g, t, { out, look, warn, mad }, show) {
      const { width: w, height: h } = g.canvas,
        { size, bottom } = kidBox(w, h)
      stagePic(g, t, show, { mood: mad ? 'mad' : '', flip: look })
      crowd(g, t, show.loud, show.few)
      pillar(g, t, out)
      // 기둥 뒤에 있어도 언제 다시 내다봐도 되는지는 보여야 한다.
      if (look || warn) inkText(g, look ? '!' : '…?', w / 2 + size * 0.3, bottom - size * 0.76, size * 0.24)
    },
    tears(g, t, { up, tear, drop }, show) {
      const { width: w, height: h } = g.canvas
      g.save()
      g.translate(0, Math.round(up * h))
      if (up > 0.02) ceiling(g, t)
      stagePic(g, t, show)
      crowd(g, t, show.loud, show.few)
      g.restore()
      if (tear > 0.02) water(g, t, tear)
      if (drop < 1) stampDots(g, floats.sweat, w * 0.8, h * (0.2 + drop * 0.7), Math.round(h / 60))
    },
    sit(g, t, { rise, mad, grab = 9 }, show) {
      const { width: w, height: h } = g.canvas,
        size = Math.min(h * 0.86, w * 0.84),
        x = w / h > 1.5 ? w * 0.03 : -size * 0.14,
        y = h - size * (0.27 + rise * 0.6)
      stagePic(g, t, show, { mood: mad ? 'mad' : '', flip: mad })
      crowd(g, t, show.loud, show.few)
      drawSprite(g, 'family', parentNo(false), x, y, size)
      if (rise > 0.3) phoneUp(g, x + size * 0.93, y + size * 0.42, size * 0.3)
      // 어깨를 꾹 누르는 내 손
      if (grab < 0.5) myHand(g, x + size * 0.66, h - size * 0.3, size / 32, 1, -0.7)
    },
    three(g, t, { eyes, boxes }, show) {
      const { width: w, height: h } = g.canvas,
        size = Math.min(h * 0.66, w * 0.56),
        y = h - size * 0.86,
        // 좁은 화면에서는 어깨를 화면 밖으로 밀어 가운데 아이 얼굴을 비워 둔다.
        edge = w / h > 1.5 ? w * 0.02 : -size * 0.17,
        kid = stagePic(g, t, show, { shut: eyes[2] })
      drawSprite(g, 'family', parentNo(true), edge, y, size, { shut: eyes[0] })
      drawSprite(g, 'family', parentNo(false), w - edge - size, y, size, { shut: eyes[1], flip: true })
      if (!boxes) return
      frameMarks(g, eyes.some(Boolean) ? '#fffdf3' : '#8ff0b8')
      faceBox(g, kid.x + kid.size * 0.39, kid.y + kid.size * 0.24, kid.size * 0.4, eyes[2])
      faceBox(g, edge + size * 0.42, y + size * 0.26, size * 0.4, eyes[0])
      faceBox(g, w - edge - size * 0.82, y + size * 0.26, size * 0.4, eyes[1])
    },
  }
  // 무대와 아이. 여기까지는 어느 해나 같고, 부모석마다 그 위에 덧그린다.
  function stagePic(g, t, show, { mood = '', flip = false, shut = false, hop = 0, dark = false, behind } = {}) {
    const { width: w, height: h } = g.canvas,
      { grade, flair } = show,
      place = $('stage'),
      calmly = still(),
      zoom = 1.16 + (calmly ? 0 : Math.min(1, t / SHOW) * 0.06),
      tense = dark || (t > CRISIS[0] && t < CRISIS[1])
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
    behind?.()
    const kid = { x: w / 2 + sway - size / 2, y: bottom - size - bob - hop, size }
    drawKid(g, mood || moodAt(t, show), kid.x, kid.y, size, { flip, shut })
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
    if (t > POSE[0] && !dark && grade !== 'fail') sparkle(g, w, h, t, grade === 'win' ? 18 : 7)
    return kid
  }
  // 네 칸 두 줄짜리 인물 시트에서 한 사람. shut 이면 눈을 감긴다.
  function drawSprite(g, sheet, i, x, y, size, { flip = false, shut = false } = {}) {
    const from = typeof gallery === 'undefined' ? null : gallery[sheet]
    if (!from?.naturalWidth) return false
    const cw = from.naturalWidth / 4,
      ch = from.naturalHeight / 2,
      // focus 아랫줄은 윗줄 그림이 번져 있어 조금 더 내려 자른다.
      skip = sheet === 'focus' && i > 3 ? 16 : 6
    g.save()
    g.translate(flip ? x + size : x, y)
    g.scale(((flip ? -1 : 1) * size) / 436, size / 434)
    g.drawImage(from, (i % 4) * cw + 4, Math.floor(i / 4) * ch + skip, cw - 8, ch - skip - 4, 0, 0, 436, 434)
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
    quiet: { 3: twoEyes('217 157 259 183 299 148 329 172'), 7: twoEyes('222 145 266 163 304 164 330 183') },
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
  function drawKid(g, mood, x, y, size, look = {}) {
    const col = year(s) < 4 ? 1 : year(s) < 7 ? 2 : 3,
      no = col + (s.family.girl ? 0 : 4)
    // 팔짱 낀 그림은 중학생부터 있다.
    if (mood === 'mad' && col > 1 && drawSprite(g, 'phone', col + (s.family.girl ? 2 : 4), x, y, size, look)) return
    // 그 표정 그림이 아직 안 왔으면 먼저 온 얼굴로 그린다. 무대에 아무도 없는 것보다 낫다.
    ;[mood, 'kids', 'cheer'].some((name) => drawSprite(g, name, no, x, y, size, look))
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
      many = w > h * 1.2 ? 7 : 4,
      r = lw / many / 2.7,
      calmly = still()
    for (let i = 0; i < many + 1; i++) {
      if (few && (i < many * 0.42 || i > many - 0.5)) continue
      const cx = (i + 0.02 + (i % 2) * 0.1) * (lw / many),
        top = lh * 0.83 + ((i * 7) % 5) + (calmly ? 0 : Math.sin(t * 1.4 + i * 1.9) * 1.6),
        dark = i % 2 ? '#1c1433' : '#231a3e'
      if (loud === 'win' || (loud === 'ok' && i % 2) || (loud === 'fail' && i === 1)) {
        p.fillStyle = dark
        const wave = calmly ? 0 : Math.round(Math.sin(t * 13 + i * 2) * r * 0.3)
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
      person(p, cx, top, r, ['perm', '', 'bun', '', 'perm', 'bun', '', ''][i], dark, '#7f6bb0')
    }
    g.drawImage(p.canvas, 0, 0, lw, lh, 0, 0, w, h)
  }
  // 태블릿을 든 앞사람. 그 화면에는 우리 아이가 아주 잘 찍히고 있다.
  function tablet(g, t, x, show) {
    const { width: w, height: h } = g.canvas,
      lw = Math.round(w / DOT),
      lh = Math.round(h / DOT),
      kid = kidBox(w, h).size / DOT,
      cx = lw / 2 + x * kid,
      tw = Math.round(kid * 0.74),
      th = Math.round(tw * 0.66),
      tx = Math.round(cx - tw / 2),
      ty = Math.round(lh * 0.44 - th / 2 + (still() ? 0 : Math.sin(t * 2.3) * 1.5)),
      r = lw / (w > h * 1.2 ? 7 : 4) / 2.7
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
    g.drawImage($('stage'), 240, 110, 640, 420, mx, my, mw, mh)
    drawKid(g, moodAt(t, show), mx + mw * 0.26, my + mh * 0.28, mh * 0.74)
    g.fillStyle = 'rgba(190,220,255,.14)'
    g.fillRect(mx, my, mw, mh)
    g.fillStyle = '#e4543f'
    g.fillRect(mx + 9, my + 9, 12, 12)
    g.restore()
  }
  // 내 손 하나. 파란 소매는 늘 나다.
  function myHand(g, x, y, k, side, turn) {
    g.save()
    g.translate(x, y)
    g.rotate(turn)
    g.scale(side, 1)
    g.fillStyle = ink.k
    g.fillRect(-k * 3.4, k * 8, k * 6.8, k * 14)
    g.fillStyle = '#5f7fb8'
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
  // 객석에서 제일 먼저 부딪히는 두 손. since 는 마지막으로 친 뒤 지난 시간이다.
  function myHands(g, since) {
    const { width: w, height: h } = g.canvas,
      k = Math.round(Math.min(w, h) / 46),
      gap = Math.min(1, since / 0.14)
    for (const side of [-1, 1])
      myHand(g, w / 2 + side * k * (3.6 + gap * 5), h - k * 15, k, side, side * (0.12 + gap * 0.2))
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
      go: ['“잘했어!” 세 번 말하기', '“뭐, 잘하던데?” 하기', '“고생했어.” 한마디만 하기'],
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
  function bowView(item, day) {
    const r = item.show,
      shot = r.shot || { seat: 'shoot', kind: 'late', t: 5.3, x: 9 },
      by = bows[r.grade] || bows.ok,
      eyes = shot.kind === 'eyes',
      [line] = outcomeOf(shot)
    enter('bow', { place: day.place, who: 'none' })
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
      if (eyes || !paints[shot.seat]) stagePic(g, shot.t, r)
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
      return '<p class="yr-next"><b>내년 가을에는 무대가 없어요</b><span>고3이라서요. 이게 마지막이었어요.</span></p>'
    const hobs = [...new Set(next.acts.filter((a) => a.hob).map((a) => hobbies[a.hob][0]))].join(', '),
      subs = [...new Set(next.acts.filter((a) => !a.hob).map((a) => subjectName(skills.indexOf(a.stat))))].join(', ')
    const ways = [
      hobs && `저녁에 ${particleOn(hobs)} 해 두${subs ? '거나' : '면'}`,
      subs && `${particleOn(subs)} 잘하면`,
    ].filter(Boolean)
    return (
      `<p class="yr-next"><b>내년 가을은 ${tell(s, next.name)}</b>` + `<span>${ways.join(' ')} 덜 떨어요.</span></p>`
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
      // 보증금을 돌려받으면 은행이 먼저 줄을 선다. 이 줄이 빠지면 남는 돈이 안 맞아 보인다.
      (cash.repaid > 0 ? line('남은 대출 갚기', signed(-cash.repaid)) : '') +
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
    `<p>${quote(yearLines[year(z)] || '새 학년이 됐다').replace('. ', '.<br>')}</p></div></div>`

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
