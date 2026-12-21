// 전체 캠페인 회귀용. 실제 UI 버튼과 선택창을 통해 월과 이야기를 진행한다.
// 테스트 도중에는 화면을 그릴 때마다 다음 버튼을 다시 검색한다.
function playFamily({
  mode = 'full',
  seed = 123,
  yr = 0,
  diff = 1,
  side = 0,
  switchMonth = 96,
  mom = 0,
  girl = 1,
  bookmark = false,
  resume = false,
  goal = '',
}) {
  const trace = [],
    states = {}
  const pop = () => document.getElementById('pop').open
  const clean = (x) => x.replace(/\s+/g, ' ')
  const buttons = () => [
    ...document.querySelectorAll(
      pop() ? '#inside button:not(:disabled)' : '#paper button:not(:disabled)',
    ),
  ]
  const head = () => clean((pop() ? $('inside') : $('paper')).querySelector('h1,h2')?.textContent || '')
  const fail = (msg) => {
    throw Error(
      [
        msg,
        stamp(s),
        s.queue[0]?.kind,
        head(),
        buttons()
          .map((x) => clean(x.textContent))
          .join('/'),
        trace.slice(-8),
      ].join(' | '),
    )
  }
  const click = (target) => {
    const set = buttons(),
      visible = set.map((v) => clean(v.textContent))
    const item =
      typeof target === 'number'
        ? set.at(target)
        : set.find((v, i) =>
            target instanceof RegExp ? target.test(visible[i]) : visible[i].includes(target),
          )
    if (!item) fail('못 찾은 버튼 ' + target)
    trace.push(clean(item.textContent))
    item.click()
  }
  const medical = mode === 'paired'
  const film = goal === 'video' || goal === 'videoWithoutCollege'
  const pharmacy = goal === 'pharmacy'
  let planned = -1,
    aid = 0,
    storiesTold = 0
  const chooseField = (key, value) => {
    const element = $(key)
    if (!element || ![...element.options].some((o) => o.value === String(value)))
      fail('선택 불가 ' + key + ' ' + value)
    if (+element.value !== value) {
      element.value = String(value)
      element.dispatchEvent(new Event('change'))
    }
  }
  const parent = (label) => {
    const entry = [...document.querySelectorAll('#under button')].find((b) =>
      b.textContent.includes('부모 행동'),
    )
    if (!entry) fail('부모 메뉴 없음')
    entry.click()
    if (!buttons().some((b) => b.textContent.includes(label))) {
      click('닫기')
      return
    }
    click(label)
    if (pop()) click('소식만 전하고')
    if (s.queue[0]?.kind !== 'receipt') fail('부모 행동 결과 누락')
    click(0)
    if (label === '말 끊지') aid++
    if (label === '잘된 집' || label === '아쉬운 사례') storiesTold++
  }
  // UI에 보이는 과목과 컨디션만 사용한다. 고정 기질, 난수와 내부 판정은 읽지 않는다.
  function planForMedicine() {
    const t = s.turn,
      comparing = side === 1 && t >= switchMonth
    if (planned === t) return
    planned = t
    if (t === switchMonth && bookmark) {
      document.querySelector('#nav button').click()
      click('책갈피 보관')
      click('여기에 보관')
      click('닫기')
      if (read(bookmarkKey)[0]?.turn !== t) fail('책갈피가 저장되지 않음')
    }
    if (t % 3 === 1) parent('함께 문제 보기')
    if (comparing) {
      parent('잘된 집')
      if (t % 3 === 0) parent('아쉬운 사례')
    } else if (t % 3 === 0 || Math.round(s.스트레스) > 43) parent('말 끊지')
    const ratings = skills.slice(0, 5).map((k) => Math.round(s[k]))
    const goal = t % 4 === 0 && ratings[4] < 90 ? 4 : ratings.indexOf(Math.min(...ratings))
    chooseField('subject', goal)
    chooseField('lesson', 2)
    chooseField('pace', Math.round(s.피로) < 25 && Math.round(s.스트레스) < 40 ? 2 : 1)
    chooseField('hobby', Math.round(s.피로) > 23 ? 0 : s.wish)
    if (buttons().some((b) => b.textContent.includes('무리 없는'))) click('무리 없는')
  }
  if (mode === 'full' || (medical && !resume)) {
    preview = false
    view = 'game'
    s = makeFamily({ girl, mom, diff }, seed)
    issueMonth(s)
    render()
  }
  if (mode === 'senior') sample('apply', 114)
  for (let n = 0; n < 2300; ++n) {
    const k = s.queue[0]?.kind
    if (s.end) {
      if (medical)
        return {
          seed,
          side,
          id: s.end.id,
          route: s.admission,
          rel: s.end.tie,
          work: s.end.headline,
          senior: s.end.years.at(-1),
          metrics: s.end.metrics,
          aid,
          storiesTold,
          n,
          marks: s.marks,
          scores: s.sat.mean,
          offers: s.offers,
        }
      if (s.regular.length && s.admission !== '정시') fail('정시 판정 누락')
      if (mode === 'full' && states.decisions !== 2 * (yr + 1)) fail('수시·정시 횟수 오류')
      click('몇 해 뒤의 소식')
      click('부모에게')
      if (!head().includes(endings[s.end.tie][0])) fail('가족 결말')
      return {
        n,
        comp: s.turn,
        admit: s.admission,
        id: s.end.id,
        tie: s.end.tie,
        score: s.credits,
        states,
        finish: head(),
        name: s.name,
      }
    }
    if (preview && s.sample !== 'apply' && head() === '이번에 함께한 일들')
      return { n, states, finish: head(), log: s.log.map((v) => v.title) }
    if (!s || !document.querySelector('#stage')) fail('빈 화면')
    if (/undefined|NaN|\bnull\b|aptitude|IQ|아이큐/.test(document.querySelector('main').textContent))
      fail('데이터 표시 오류')
    if (n % 11 === 0 && document.body.scrollWidth > innerWidth + 1) fail('가로 넘침')
    if (pop()) {
      if (head().includes('거점학교')) click('거점학교 대면')
      else click(-1)
      continue
    }
    states[k ?? 'planner'] = (states[k ?? 'planner'] || 0) + 1
    if (medical) {
      if (!k) {
        planForMedicine()
        click('한 달 살기')
        continue
      }
      if (k === 'holiday') {
        click('집중반')
        continue
      }
      if (k === 'dream') {
        click('약사')
        continue
      }
      if (k === 'course') {
        click(s.subjects.length ? '화학 반응' : '세포와')
        continue
      }
      if (k === 'interview') {
        click(head().includes('다시 한다면') ? '시작 온도' : '뚜껑이')
        continue
      }
      if (k === 'experiment') {
        click(/시작 온도와|시간\(분\)|원자료와|실험 노트 보관/)
        continue
      }
      if (k === 'event') {
        click(0)
        continue
      }
      if (k === 'keep' || k === 'pushback' || k === 'clinic') {
        click(0)
        continue
      }
      if (pharmacy && k === 'apply') {
        click('수시 건너뛰기')
        continue
      }
      if (pharmacy && k === 'regular') {
        if (s.regular.length) click('검토')
        else {
          const row = Array.from(document.querySelectorAll('.college')).find((el) =>
            el.textContent.includes('영세대 약학과'),
          )
          if (row) row.querySelector('button').click()
          else click('다음')
        }
        continue
      }
      if (k === 'apply' && s.picks.length < 2) {
        document.querySelectorAll('.college')[s.picks.length * 2].querySelector('button').click()
        continue
      }
      if (k === 'wait' && s.registered === 0 && head().includes('등록을 바꿀까')) {
        click('이번 충원 등록 포기')
        continue
      }
      if (k === 'regular') {
        click('정시 건너뛰기')
        continue
      }
    }
    switch (k) {
      case 'boxes':
        click('연필 넘기기')
        break
      case 'care':
        click('두 칸 확정')
        break
      case 'pushback':
      case 'keep':
        click(side)
        break
      case 'recommend':
        click('이번엔 신청하지')
        break
      case 'notice':
      case 'winterStage':
      case 'shortlist':
        click(0)
        break
      case 'additional':
        click(0)
        break
      case 'event':
        click(Math.min(side, buttons().length - 1))
        break
      case 'receipt':
        click(0)
        break
      case 'clinic':
        click(side)
        break
      case 'talk':
        click(0)
        break
      case 'route':
        click('일정 확정')
        break
      case 'rubric': {
        const b = buttons().find((v) => !v.classList.contains('on'))
        if (!b) fail('수행')
        b.click()
        break
      }
      case 'experiment':
      case 'dream':
      case 'term':
      case 'course':
      case 'school':
      case 'placement':
      case 'mock':
      case 'clash':
      case 'holiday':
      case 'holidayResult':
      case 'interview':
        click(0)
        break
      case 'essay':
        if (buttons().some((v) => v.textContent.includes('제출하기'))) click('제출하기')
        else click(0)
        break
      case 'rush':
        click('지금 일정 유지')
        break
      case 'pray':
        click('지금은 넘어')
        break
      case 'exam':
        click('시간 배분')
        break
      case 'apply':
        if (mode === 'senior' && s.picks.length < 2) {
          click('담기')
        } else click(/수시.*(검토|건너뛰기)/)
        break
      case 'decisions':
        click(0)
        break
      case 'wait':
        if (head().includes('무엇을 확인')) click('입학처 공고')
        else click(0)
        break
      case 'regular':
        if ((year(s) === 9 && yr === 1) || goal === 'videoWithoutCollege') {
          click('정시 건너뛰기')
          break
        }
        if (!s.regular.length) {
          if (
            !buttons().some((v) => v.textContent.includes('모래울대')) &&
            !$('paper').textContent.includes('모래울대')
          ) {
            click('다음')
            break
          }
          const candidate = Array.from(document.querySelectorAll('.college')).find((v) =>
            v.textContent.includes('모래울대'),
          )
          candidate.querySelector('button').click()
        } else click('검토')
        break
      case 'end':
        if (year(s) === 9 && yr === 1) click('재수 방법')
        else if (Number.isInteger(s.registered)) click('입학하기')
        else click('다른 길 선택')
        break
      case 'retake':
        click(side ? '기숙 학원' : '집에서')
        break
      default:
        if (k) fail('새 장면')
        if (!document.querySelector('#lesson')) fail('달력 없음')
        if (film) {
          if (planned !== s.turn) {
            planned = s.turn
            if (s.turn % 3 === 0 || s.스트레스 > 43) parent('말 끊지')
            if (s.turn % 3 === 1) parent('함께 문제 보기')
            const ratings = skills.slice(0, 5).map((key) => Math.round(s[key]))
            chooseField('subject', ratings.indexOf(Math.min(...ratings)))
            chooseField('hobby', s.turn % 3 === 0 ? 5 : s.wish)
            chooseField('pace', 1)
            chooseField('lesson', 0)
          }
          if (buttons().some((v) => v.textContent.includes('무리 없는'))) click('무리 없는')
          else click('한 달 살기')
        } else if (buttons().some((v) => v.textContent.includes('무리 없는'))) click('무리 없는')
        else {
          if (mode === 'full' && s.turn % 5 === 0 && s.turn < 112) {
            const subject = document.querySelector('#subject')
            subject.value = String(Math.floor(s.turn / 5) % 5)
            subject.dispatchEvent(new Event('change'))
          }
          click('다음 사건까지')
        }
    }
  }
  fail('반복 초과')
}
