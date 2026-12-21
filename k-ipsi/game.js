'use strict'
const $ = (id) => document.getElementById(id)
const slot = 'kipsi-diaries-2',
  archiveKey = 'kipsi-album-2'
let s = null,
  setup = { girl: 1, mom: 0, diff: 1 },
  preview = false,
  view = 'start',
  H = [],
  timer = null,
  miniRun = null,
  problem = '',
  locked = false
// 저장 공간이 잠겨도 현재 창을 열어 둔 동안은 홈과 앨범을 오갈 수 있다.
const volatileCopies = new Map()
function read(k, def = null) {
  if (volatileCopies.has(k)) return structuredClone(volatileCopies.get(k))
  try {
    return JSON.parse(localStorage.getItem(k)) ?? def
  } catch {
    return def
  }
}
function put(k, obj) {
  try {
    localStorage.setItem(k, JSON.stringify(obj))
    volatileCopies.delete(k)
    if (!volatileCopies.size) problem = ''
  } catch {
    volatileCopies.set(k, structuredClone(obj))
    problem =
      '이 브라우저의 저장이 제한됐어요. 창을 닫거나 새로고침하면 일부 진행 내용이 사라질 수 있어요.'
  }
}
function save() {
  if (!preview && s && view !== 'start') put(slot, s)
}
function btn(text, fn, cls = '', disabled = false, title = '') {
  const n = H.push(fn) - 1
  return `<button type="button" data-click="${n}" class="${cls}" ${disabled ? 'disabled' : ''} ${title ? 'title="' + title + '"' : ''}>${text}</button>`
}
function select(key, name, values, current) {
  return `<label>${name}<select id="${key}">${values
    .map((v, i) => {
      const [num, title] = Array.isArray(v) ? v : [i, v]
      return (
        '<option value="' + num + '" ' + (num === current ? 'selected' : '') + '>' + title + '</option>'
      )
    })
    .join('')}</select></label>`
}
const noteBox = (v, cls = 'note') => `<div class="${cls}">${v}</div>`
const stack = (text) => '<div class="stack">' + text + '</div>'
const row = (text) => '<div class="row">' + text + '</div>'
const times = (v) => (v > 0 ? '+' : '') + round(v)
const diff = (v) => '<b class="' + (v >= 0 ? 'positive' : 'negative') + '">' + times(v) + '</b>'
const field = (name, content) => `<div class="space"><span>${name}</span><b>${content}</b></div>`
function header(tag, title) {
  return '<div class="tag">' + tag + '</div><h1>' + title + '</h1>'
}
function compactEffects(str) {
  return (
    str
      ?.replaceAll('기분', '열정')
      .replaceAll('수리', '수학')
      .replaceAll('언어', '국어')
      .replaceAll('탐구', '과학')
      .replace(
        /([가-힣]+)([+-]\d+)/g,
        (_, k, v) => k + ' ' + v + (k === '현금' ? '만' : k.endsWith('시간') ? 'h' : ''),
      ) || ''
  )
}
function resetView(type = 'game', top = true) {
  H = []
  view = type
  clearInterval(timer)
  timer = null
  if ($('pop').open) $('pop').close()
  $('paper').className = ''
  if (top) window.scrollTo(0, 0)
}
function write(html) {
  $('paper').innerHTML = html
}
function modal(title, body) {
  $('inside').innerHTML =
    '<div class="space"><h2>' + title + '</h2>' + btn('닫기', () => setClose(), 'icon') + '</div>' + body
  if (!$('pop').open) $('pop').showModal()
  miniRun?.clock?.sync()
  $('pop').scrollTop = 0
}
function setClose() {
  if ($('pop').open) $('pop').close()
}
function ask(title, text, fn, ok = '확인') {
  modal(
    title,
    '<p>' +
      text +
      '</p>' +
      row(
        btn('취소', setClose) +
          btn(
            ok,
            () => {
              setClose()
              fn()
            },
            'gold',
          ),
      ),
  )
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-click]')
  if (!b || b.disabled || locked || !b.isConnected) return
  const handle = H[+b.dataset.click]
  if (!handle) return
  locked = true
  try {
    handle()
    if (!b.isConnected && view !== 'race') chime([520])
  } finally {
    locked = false
  }
})
function meter(label, n, shade = '') {
  return `<div>${label} <b>${Math.round(n)}</b><div class="meter"><span class="${shade}" style="width:${limit(n)}%"></span></div></div>`
}
const familyIndicators = [
  ['열정', '열정', 'sun'],
  ['피로', '피로', 'hot'],
  ['스트레스', '스트레스', 'hot'],
  ['신뢰', '신뢰'],
  ['성실', '성실'],
  ['체력', '내 기력', 'cool'],
  ['배우자', '배우자 기력', 'cool'],
  ['부부', '부부', 'sun'],
]
function childStats(values = s) {
  return (
    '<div class="stats">' +
    familyIndicators
      .map(([k, label, shade]) => meter(k === '배우자' ? '배우자' : label, values[k], shade))
      .join('') +
    '</div>'
  )
}
// 달력을 넘기면 다음 달의 돌봄·약속이 먼저 적용된다. 지난달 보고서에는 실행 직후의 값만 남긴다.
function planSnapshot() {
  return Object.fromEntries([...familyIndicators.map(([key]) => [key, s[key]]), ['현금', s.현금]])
}
function planChanges(before, after) {
  return familyIndicators
    .flatMap(([key, label]) => {
      const difference = Math.round(after[key]) - Math.round(before[key])
      return difference ? [(label + ' ' + times(difference)).replaceAll(' ', '\u00a0')] : []
    })
    .join(' · ')
}
function familyLog() {
  if (!s) return
  const members = parents(s)
  const hist = s.log
    .map(
      (v) =>
        `<div class="entry">${albumImage(v.place)}<div><small>${v.stamp}</small><br><b>${v.title}</b><p>${v.body}</p></div></div>`,
    )
    .join('')
  const memories = s.album
    .slice()
    .reverse()
    .map(
      (v) =>
        `<div class="entry">${albumImage(v.place)}<div><small>${v.stamp}</small><br><b>${v.title}</b><p>${v.body}</p></div></div>`,
    )
    .join('')
  const route = roadmap(s)
  const traits =
    '<div class="stats3">' +
    skills.map((k) => meter(k, s[k])).join('') +
    meter('집중', s.집중) +
    meter('자율', s.자율) +
    meter('또래 관계', s.친구) +
    meter('행운', s.행운, 'sun') +
    meter('예민함', s.예민, 'hot') +
    meter(members[1] + '와 신뢰', s.다른신뢰) +
    '</div>'
  modal(
    s.name + '의 가족 수첩',
    noteBox(
      stamp(s) +
        ' · ' +
        towns[s.area][0] +
        ' · ' +
        (s.school || '가족 달력') +
        '<br>요즘 관심은 ' +
        trackText(s) +
        '<br>들어준 바람 ' +
        s.pledges +
        '회 · 지키지 못한 약속 ' +
        s.broken +
        '회',
      'tip',
    ) +
      (preview ? '' : btn('책갈피 보관과 불러오기', bookmarks, 'mint wide')) +
      childStats() +
      yearChart(schoolYears(s)) +
      receiptBook(s) +
      '<hr>' +
      traits +
      '<p class="sub">내 기력과 배우자는 두 보호자의 체력입니다. 신뢰는 나와 아이의 관계예요. 수치는 이 게임 안에서만 쓰는 지표입니다.</p>' +
      (year(s) >= 7
        ? noteBox(
            `<b>${route.hint}</b><br>교과 기록 ${route.내신} · 학종 준비 ${route.학종} · ${route.ready ? '모평 흐름' : '실전 예상'} ${route.정시}<br>학점 ${s.credits} / 192 · ${s.subjects.map((i) => menus[i].name).join(', ') || '공통과목'}<br><small>가상 준비도입니다. 모평은 최근 2회까지 반영합니다.</small>`,
          )
        : '') +
      '<details><summary>냉장고에 붙인 자석</summary>' +
      keepsakesPanel(s.keepsakes) +
      '</details>' +
      districtBox(s) +
      '<details><summary>가계 기록과 월 지출</summary>' +
      finance(s) +
      '</details><details><summary>학교 · 성적표 · 모의평가</summary>' +
      reportCards() +
      '</details><details open><summary>앨범에 남은 날들　' +
      s.album.length +
      '</summary>' +
      (memories || '기억에 남을 날이 여기에 쌓입니다.') +
      '</details><details><summary>최근 가족 일지</summary>' +
      hist +
      '</details>',
  )
}
function finance(z) {
  const b = budget(z),
    flow = monthlyCash(z, b)
  const recent = z.history
    .filter((r) => Number.isFinite(r.cash))
    .slice(-12)
    .reverse()
  const won = (v) => v.toLocaleString('ko-KR') + '만'
  const record = recent.length
    ? '<details class="cashHistory"><summary>지난 ' +
      recent.length +
      '개월 통장 · 만 원</summary>' +
      '<p class="small">수지는 월초에서 월말까지 실제로 변한 금액이에요. 수업료는 매월 낸 수업과 재수 비용만 따로 적었어요.</p>' +
      '<table><thead><tr><th>기간</th><th>수업료</th><th>수지</th><th>잔액</th></tr></thead><tbody>' +
      recent
        .map(
          (r) =>
            `<tr><td>${stamp(r)}</td><td>${r.tuition}</td><td>${diff(r.change)}</td><td>${r.cash.toLocaleString('ko-KR')}</td></tr>`,
        )
        .join('') +
      '</tbody></table></details>'
    : ''
  const current = field('지금 잔액', won(z.현금))
  const final = year(z) >= 9 && month(z) === 2
  const monthEntries = final
    ? current +
      '<p class="small">2월은 가족회의와 등록만 남았어요. 급여와 생활비 정산은 지난달에 끝났습니다.</p>'
    : field('월초 잔액', won(flow.start)) +
      (flow.paid ? field('이미 받은 부업비', times(flow.paid) + '만') : '') +
      (flow.other ? field('사건·이사 등 변동', times(flow.other) + '만') : '') +
      current +
      '<hr>' +
      field(parents(z)[0] + ' 급여', '+' + won(z.salary[0])) +
      field(parents(z)[1] + ' 급여와 수당', '+' + won(z.salary[1] + z.partner.money)) +
      field('정기 생활비', '−' + won(b.fixed)) +
      field('주거·대출 원리금', '−' + won(flow.housing)) +
      field('수업 · 재수 추가비', '−' + won(flow.tuition)) +
      field('이동 · 여가', '−' + won(flow.rides)) +
      field('월말에 들어오고 나갈 돈', diff(b.net) + '만') +
      '<hr>' +
      field('한 달 전체 수지', diff(flow.change) + '만') +
      field('예상 잔액', won(flow.end)) +
      (b.blocked ? '<p class="negative">일정 조정 전의 예상 금액이에요.</p>' : '') +
      (flow.end < 0
        ? '<p class="negative">예상 부족분 ' +
          won(-flow.end) +
          ' 원이 다음 달로 넘어가요. 교내 수업·쉬어 가기와 저녁 부업을 살펴보세요.</p>'
        : '')
  return (
    '<div class="note ledger">' +
    monthEntries +
    '<hr>' +
    field('보증금 / 남은 대출', won(z.보증금) + ' / ' + won(z.debt)) +
    (year(z) === 0 ? field('방과후 이용권 잔액', remainingCare(z) + '만') : '') +
    field('현재 순자산', won(z.현금 + z.보증금 - z.debt)) +
    '<p class="sub">부업·사건·이사비는 선택한 날에 반영됩니다. 대출 이자는 월 0.4%, 원금 상환은 월 최대 20만 원입니다.</p></div>' +
    record
  )
}
function reportCards() {
  return (
    s.academic
      .map(
        (v, i) =>
          '<details><summary>고' +
          (Math.floor(i / 2) + 1) +
          ' · ' +
          ((i % 2) + 1) +
          '학기　' +
          v.score +
          '점</summary>' +
          termTable(v) +
          '</details>',
      )
      .join('') +
    [...(s.lastMock || []), ...s.mock]
      .map((t) =>
        noteBox(
          (t.turn >= 120 ? '재수' : '고3') + ' ' + (((t.turn + 2) % 12) + 1) + '월 모평' + scoreTable(t),
        ),
      )
      .join('') +
    (s.lastExam
      ? noteBox('고3 수능 · ' + weatherDB[s.lastExam.type].name + scoreTable(s.lastExam))
      : '') +
    (s.sat && month(s) !== 11 ? scoreTable(s.sat) : '') +
    (!s.academic.length ? '고등학교 진학 뒤 기록이 열립니다.' : '')
  )
}
function help() {
  modal(
    '우리 집 달력 쓰는 법',
    `<div class="note"><b>한 달에 내 행동 세 번</b><p>먼저 아이의 쪽지와 배우자 일정을 살피세요. 부모 행동은 선택한 즉시 반영되고, 수업과 돌봄은 월말에 정산해요. 바빠도 세 칸을 다 채울 필요는 없어요.</p><b>시간은 어떻게 읽나요?</b><p>정규 수업과 일상에 필요한 시간을 제외한 월별 여유분입니다. 학교·학원 이동, 수업, 복습, 돌봄, 취미를 여기에서 씁니다. 부모와 아이의 시간은 따로 계산해요.</p><b>빠르게 진행하기</b><p>‘월말 결산만 한 줄로 보기’를 켜면 한 달씩 살면서 지난달 결과를 다음 달력과 수첩에서 읽어요. ‘다음 사건까지’는 같은 계획을 최대 네 달 반복하되 약속, 사건, 과로와 예산 부족 앞에서 멈춰요.</p><b>같은 아이의 다른 봄</b><p>수첩에서 책갈피를 꽂으면 그 달부터 다시 선택할 수 있어요. 두 번 졸업하면 앨범에서 학년별 변화와 편지를 나란히 봅니다.</p><b>아이와 대화하기</b><p>같은 말도 다르게 받아들여요. 피곤한 아이는 먼저 쉬고 싶어 합니다. 미룬 약속은 다음 달에 돌아옵니다. 성적이나 대학이 부모와의 관계를 직접 바꾸지는 않아요.</p><b>학교와 입시</b><p>가상 연도의 일반고와 일반대 진학을 다뤄요. 2028학년도 주요 원칙을 바탕으로 전형을 줄였습니다. 대학과 학교, 지명, 합격선, 생활비, 확률은 창작이며 실제 지원을 예측할 수 없습니다.</p><b>저장</b><p>기기와 브라우저에 한 가족을 자동 저장합니다. 체험은 본편을 덮지 않아요. 진행 중인 미니게임을 다시 열면 해당 판 안내에서 재개합니다. 소리는 기본으로 꺼져 있어요.</p></div><details><summary>만든 방식 · 글꼴</summary><p>독자적인 도트 원화, 캔버스 효과, 합성음으로 만든 play land 게임입니다. 배경과 초상은 생성 도구로 제작했습니다. 조사 출처는 개발 문서에 있습니다.</p><small>Galmuri © 2019–2025 Lee Minseo (quiple@quiple.dev) · SIL OFL 1.1</small></details>`,
  )
}
function goHome() {
  save()
  home()
}
function soundToggle() {
  hasSound = !hasSound
  put('k-sound', hasSound)
  if (hasSound) chime([523, 659, 784])
  $('sound-toggle').textContent = hasSound ? '소리 켬' : '소리 끔'
}
function navBar() {
  const sound = btn(
    '<span id="sound-toggle">' + (hasSound ? '소리 켬' : '소리 끔') + '</span>',
    soundToggle,
  )
  $('nav').innerHTML =
    (view === 'start'
      ? btn('하는 법', help)
      : btn('수첩', familyLog) + btn(preview ? '체험 종료' : '저장·홈', goHome)) + sound
  $('foot').innerHTML =
    '<span>' +
    (problem ||
      (preview
        ? s?.sample === 'letters'
          ? '결말 비교용 가상 기록 · 저장하지 않음'
          : '한 장면 미리보기 · 본편 저장과 별개'
        : view === 'start'
          ? 'PLAY LAND　 /　두 번째 봄'
          : '이 기기에 자동 저장 · 가상 전형')) +
    '</span>' +
    btn('게임 안내', help)
}
function show(scene, who, line, extra = '', opts = {}) {
  resetView(opts.view || 'game', !opts.still)
  navBar()
  setScene(s, scene)
  $('time').textContent = opts.date || stamp(s)
  $('book').dataset.view = view
  const quick = btn(
    (view === 'plan' ? '달력' : view === 'start' ? '시작 설정' : '선택') + ' ↓',
    () => {
      $('paper').scrollIntoView({ block: 'start' })
      $('paper').focus({ preventScroll: true })
    },
    'jump',
  )
  $('caption').innerHTML = `<div class="capHead">${who} ${quick}</div>${line}`
  $('under').innerHTML = extra
}
function home(still = false) {
  preview = false
  miniRun = null
  s = makeFamily(setup, 2701)
  clearMonth(s)
  const old = read(slot)
  show(
    { place: 0, who: 'all', tag: '우리 집 · 토요일 오후' },
    s.name + ' · ' + familyName(s),
    '“' + parents(s)[0] + ', 나 토요일에 뭐 있는지 기억하지?”',
    '<div class="paperMini small">냉장고에 종이가 두 장 붙었다. 합창단 첫 공연과 회사 대체 근무표. 같은 날, 같은 시간이다.</div>',
    { view: 'start', date: '초3 · 새 학기', still },
  )
  $('under').insertAdjacentHTML(
    'beforeend',
    btn(
      '고2부터 시작하기　·　서윤과 아빠<small>졸업까지 24개월　/　두 번의 플레이 비교</small>',
      springIntro,
      'wide',
    ),
  )
  const choice = (key, arr) =>
    row(
      arr
        .map((name, i) =>
          btn(
            name,
            () => {
              setup[key] = i
              home(true)
              $('paper')
                .querySelector('[data-setup="' + key + i + '"]')
                ?.focus({ preventScroll: true })
            },
            setup[key] === i ? 'on' : '',
          ).replace(
            '<button ',
            '<button data-setup="' + key + i + '" aria-pressed="' + (setup[key] === i) + '" ',
          ),
        )
        .join(''),
    )
  const d = presets[setup.diff]
  write(
    header('새 가족 수첩　/　3월', '우리 집에 온 열 번의 봄') +
      (old?.version === 2
        ? btn(
            '이어하기　·　' + old.name + ' ' + stamp(old) + (old.end ? ' 후일담' : ''),
            () => {
              s = old
              view = 'game'
              render()
            },
            'mint wide',
          )
        : '') +
      '<div class="two"><div><div class="subhead">아이</div>' +
      choice('girl', ['아들', '딸']) +
      '</div><div><div class="subhead">내 역할</div>' +
      choice('mom', ['아빠', '엄마']) +
      '</div></div><div class="subhead">살림 난이도</div>' +
      choice(
        'diff',
        presets.map((v) => v.name),
      ) +
      noteBox(
        '<b>' +
          d.tag +
          '</b>　' +
          towns[d.area][0] +
          '<br>월수입 ' +
          sum(d.salary) +
          '만 · 시작 현금 ' +
          d.bank.toLocaleString('ko-KR') +
          '만<br><small>한 달 한 턴 · 초3부터 고3, 원하면 재수까지</small>',
        'post',
      ) +
      stack(
        btn('우리 가족 시작', () => launch(false), 'gold primary') +
          btn('어떤 집에서 시작할까?　무작위', () => launch(true), 'pale'),
      ) +
      '<hr>' +
      row(
        btn('한 장면 먼저', samples, 'deep') +
          btn('졸업 앨범　' + read(archiveKey, []).length, albumView, 'deep'),
      ) +
      (old || read(bookmarkKey)?.some(Boolean)
        ? btn('책갈피 · 다른 달부터 이어하기', bookmarks, 'text wide')
        : ''),
  )
}
function launch(random) {
  const run = () => {
    const old = read(slot)
    if (old) put(previousKey, old)
    preview = false
    view = 'game'
    s = makeFamily({ ...setup, random }, Math.floor(Math.random() * 4294967296))
    issueMonth(s)
    chime([392, 494, 588, 784], true)
    render()
  }
  if (read(slot))
    ask(
      '새 수첩을 쓸까요?',
      '진행 중인 가족 한 칸을 새 가족으로 바꿉니다. 완성된 졸업 앨범은 남습니다.',
      run,
      '새로 시작',
    )
  else run()
}
const samplesList = [
  ['첫 공연과 대체 근무', 0, 'intro'],
  ['화요일의 돌봄', 1, 'care'],
  ['아이의 반대 제안', 92, 'pushback'],
  ['과외 첫날', 13, 'tutor'],
  ['피부과와 학원', 52, 'acne'],
  ['선생님의 전화', 66, 'smoke'],
  ['첫사랑의 약속', 61, 'crush'],
  ['학교가 달라진 첫사랑', 91, 'lateTrain'],
  ['식탁에서 한 약속', 74, 'myStory'],
  ['점심 방송의 7초', 55, 'radioDay'],
  ['부부의 저녁 당번', 69, 'spat'],
  ['수행평가 실험실', 87, 'experiment'],
  ['간식과 학원 픽업', 79, 'route'],
  ['방학과 어학연수', 64, 'holiday'],
  ['배우자가 들은 정보', 87, 'lead'],
  ['단톡방 팩트 체크', 113, 'notice'],
  ['현강 광클', 101, 'rush'],
  ['수능 전 기도', 115, 'pray'],
  ['수능 마지막 12분', 116, 'exam'],
  ['원서 마감 연습', 114, 'deadline'],
  ['수시 6장부터 졸업까지', 114, 'apply'],
  ['정시 의예과 면접', 118, 'winterStage'],
]
function samples() {
  modal(
    '한 장면 먼저',
    '<p class="small">선택한 가족으로 한 장면을 체험합니다. 첫사랑과 병원 이야기 등은 다음 장면도 미리 볼 수 있어요.</p><div class="two">' +
      samplesList.map(([name, turn, k]) => btn(name, () => sample(k, turn), '')).join('') +
      '</div><hr>' +
      btn('고2 3월의 갈림길 · 직접 이어 하기', springIntro, 'gold wide') +
      btn('결말 비교 · 같은 의예과, 다른 편지', examples, 'mint wide'),
  )
}
function sample(k, turn) {
  setClose()
  preview = true
  view = 'game'
  s = makeFamily(setup, Math.floor(Math.random() * 4294967296))
  s.turn = turn
  s.sample = k
  if (turn >= 84) {
    s.recommendations = ['영세대', '고람대']
    s.school = towns[s.area][5][0]
    s.schoolArea = s.area
    skills.forEach((x, i) => (s[x] = [84, 90, 87, 81, 91, 86][i]))
    s.subjects = [2, 6]
    s.성실 = 80
    s.자율 = 74
    s.집중 = 75
    s.portfolio = 5
    s.examPractice = 3
    if (turn >= 114) {
      for (const t of [88, 93, 100, 105, 112]) {
        s.turn = t
        recordTerm(s)
      }
      s.turn = 113
      mockTest(s)
      s.turn = turn
    }
  }
  // 장면 체험은 현재 집에서 중학교 입학 때부터 계속 거주한 가상 가족을 사용한다.
  if (turn >= 48) {
    for (s.turn = 48; s.turn < turn; s.turn++) recordLocation(s)
    s.turn = turn
  }
  if (k === 'acne' || k === 'route') s.plan.lesson = 1
  clearMonth(s)
  if (k === 'pushback') {
    s.피로 = 82
    s.스트레스 = 74
    s.plan = { ...s.plan, pace: 2, lesson: 2, hobby: 6 }
    s.wish = 0
  }
  if (k === 'intro') issueMonth(s)
  else if (k === 'apply') s.queue.push({ kind: 'apply' })
  else if (k === 'deadline') s.queue.push(submissionPractice(s, false))
  else if (k === 'winterStage') {
    s.turn = 117
    recordTerm(s)
    s.turn = turn
    s.admission = '정시'
    s.regular = [1]
    s.winterFreeze = { 1: { type: '단계형', invited: true, test: 94, file: 88, threshold: 89 } }
    queueKey(s, k)
  } else if (k === 'lead') s.queue.push(dynamicArticle(s))
  else if (k === 'notice') return takeAction(actions.find((a) => a.key === 'verify'))
  else queueKey(s, k)
  render()
}
function finishSample() {
  show(
    { place: 6, who: 'self', mood: 'cheer' },
    '한 장면의 끝',
    '이 결정은 본편의 가족 기록에는 남지 않습니다.',
  )
  write(
    header('한 장면 먼저', '이번에 함께한 일들') +
      s.log
        .slice(0, 4)
        .map((v) => noteBox('<b>' + v.title + '</b><br>' + v.body))
        .join('') +
      row(btn('다른 장면', samples, 'mint') + btn('처음으로', home, 'gold')),
  )
}
function done(front) {
  s.queue.shift()
  if (front) s.queue.unshift(typeof front === 'string' ? { kind: front } : front)
  s.activity = null
  miniRun = null
  render()
}
function complete(
  title,
  body,
  fx = '',
  scene = { place: 0, who: 'self' },
  next = null,
  saveNote = true,
) {
  if (saveNote) note(s, title, body, scene.place || 0)
  if (next) s.queue.splice(1, 0, typeof next === 'string' ? { kind: next } : next)
  s.queue[0] = { kind: 'receipt', title, body, fx, scene }
  render()
}
function render() {
  if (view === 'start') view = 'game'
  save()
  if (s.end) return endingView()
  let item = s.queue[0]
  if (!item && preview && s.sample !== 'apply') {
    if (s.due.length) {
      s.turn = s.due[0].turn
      clearMonth(s)
      item = s.due.shift()
      if (item.id === 'dateResolve') item.id = roll(s, 'ourFuture') < 0.46 ? 'part' : 'stay'
      s.queue.push(item)
    } else if (s.holiday && s.holiday.turn > s.turn) {
      s.turn++
      clearMonth(s)
      item = { kind: 'holidayResult' }
      s.queue.push(item)
    } else return finishSample()
  }
  if (!item) return planner()
  const views = {
    boxes: boxesView,
    notice: verificationView,
    deadline: deadlineView,
    care: careView,
    winterStage: winterStageView,
    pushback: offerView,
    keep: keepView,
    event: eventView,
    receipt: receiptView,
    holiday: holidayView,
    holidayResult: holidayResult,
    dream: dreamView,
    school: schoolView,
    placement: placementView,
    course: courseView,
    term: termView,
    mock: mockView,
    apply: applyView,
    regular: regularView,
    exam: examView,
    decisions: decisionsView,
    end: endChoice,
    retake: retakeView,
    clash: clashView,
    additional: additionalView,
    recommend: recommendView,
    audition: auditionView,
    shortlist: shortlistView,
    pray: prayView,
    clinic: clinicView,
    talk: talkView,
    route: routeView,
    rubric: rubricView,
    experiment: experimentView,
    rush: rushView,
    interview: interviewView,
    essay: essayView,
    wait: waitView,
  }
  if (!views[item.kind]) throw Error('누락된 장면 ' + item.kind)
  if (item.kind === 'pray' && Number.isInteger(item.site)) calmView(item.site)
  else views[item.kind](item)
}
function eventView(item) {
  const e = article(s, item)
  show(
    e,
    ['partner', 'parents', 'partnerOnly'].includes(e.who) ? parents(s)[1] : s.name + '의 하루',
    e.text,
    '<div class="paperMini">' + childStats() + '</div>',
  )
  const a = e.options
    .map(([text, fx], i) => {
      const costs = fx.match(/현금-\d+|부모시간\+\d+|시간\+\d+/g) || []
      const spend = Number(fx.match(/현금-(\d+)/)?.[1] || 0)
      return btn(
        text + (costs.length ? '<small>' + compactEffects(costs.join('　')) + '</small>' : ''),
        () => {
          const reply = chooseArticle(s, item, i)
          if (!reply) return
          const mood =
            e.mood === 'shy' && item.id !== 'dateExam'
              ? 'shy'
              : /스트레스\+[4-9]/.test(reply.effect)
                ? 'quiet'
                : e.mood === 'quiet'
                  ? 'kids'
                  : /열정\+|친구\+/.test(reply.effect)
                    ? 'cheer'
                    : e.mood
          complete(
            e.title,
            reply.body,
            reply.effect,
            { ...e, mood, upset: false },
            item.id === 'tutor2' ? 'boxes' : null,
            false,
          )
        },
        'option',
        (item.id === 'loan' && i === 0 && s.현금 < 80) ||
          (spend > 0 && spend > s.현금 && e.options.some((a) => !a[1].includes('현금-'))),
      )
    })
    .join('')
  const verify = actions.find((a) => a.key === 'verify')
  const check =
    item.source === 'tip'
      ? s.flags.checked >= s.turn
        ? noteBox('최근 공고와 날짜를 대조했어요.', 'tip')
        : btn(
            '결정 전 공고 확인 · 부모 행동 1회 / 3h',
            () => takeAction(verify),
            'text wide',
            !!actionReason(s, verify),
          )
      : ''
  write(
    header(
      item.source === 'tip' ? '가족 대화방　/　들어온 소식' : stamp(s) + '　/　오늘의 일',
      e.title,
    ) +
      stack(a) +
      check +
      '<hr>' +
      balanceLine(),
  )
}
function balanceLine(amount = s.현금) {
  return (
    '<div class="space small"><span>가족 통장</span><b>' +
    amount.toLocaleString('ko-KR') +
    '만 원</b></div>'
  )
}
function receiptView(item) {
  show(
    item.scene,
    '그날의 기억',
    item.body,
    '<div class="paperMini">' + childStats(item.snapshot) + '</div>',
    {
      date: item.period,
    },
  )
  write(
    header(item.period || stamp(s), item.title) +
      (item.fx ? noteBox(compactEffects(item.fx), 'tip') : '') +
      (item.changes ? noteBox('<b>계획을 실행한 뒤</b><br>' + item.changes, 'note') : '') +
      balanceLine(item.snapshot?.현금) +
      btn(
        s.queue.length > 1
          ? '다음 이야기'
          : preview && s.sample !== 'apply'
            ? '계속 보기'
            : '이번 달 계획',
        () => done(),
        'gold primary wide',
      ),
  )
}

// 냉장고 달력. 조절한 값은 미리보기로, 부모 행동은 즉시 반영한다.
function placeForPlan(b) {
  if (s.plan.lesson === 2) return { place: 10, who: 'tutor', mood: 'focus' }
  if (b.boarding) return { place: 17, who: 'child', mood: 'focus' }
  if (b.travel && s.plan.drive === 0) return { place: 7, who: 'self' }
  if (s.plan.lesson === 3) return { place: 29, who: 'child', mood: 'focus' }
  if (s.holiday?.turn === s.turn) return { place: vacationTypes[s.holiday.kind].place, who: 'self' }
  if (s.flags.dateUntil >= s.turn && s.wish === 1) return { place: 1, who: 'child', mood: 'shy' }
  if (s.피로 > 65) return { place: 1, who: 'self', mood: 'quiet' }
  return {
    place: [21, 0, 1, 21, 6, 0][s.turn % 6],
    who: year(s) > 8 ? 'self' : 'all',
    mood: s.열정 > 84 ? 'cheer' : 'kids',
  }
}
function familyAgenda() {
  const next = comingUp(s)
  if (!next.length) return ''
  const summary = next[0]
  const items = next
    .map(
      (d) =>
        '<p><b>' +
        d.month +
        '</b><br>' +
        d.entries.map(([what, how]) => '<strong>' + what + '</strong> · ' + how).join('<br>') +
        '</p>',
    )
    .join('')
  return (
    '<details class="ahead"' +
    (agendaOpen ? ' open' : '') +
    '><summary>다가올 ' +
    summary.month +
    '　' +
    summary.entries.map(([name]) => name).join(' · ') +
    '</summary><div>' +
    items +
    '<small>게임 속 학교 일정입니다. 지원·합격 여부에 따라 다음 일정이 달라져요.</small></div></details>'
  )
}
let agendaOpen = false
function planner(still = false) {
  agendaOpen = still && !!document.querySelector('#paper details.ahead[open]')
  const b = planPreview(s),
    p = s.plan,
    f = parents(s)
  const quote = wantedLine(s)
  const pledge = s.pledge?.turn === s.turn
  show(
    placeForPlan(b),
    s.name + (pledge ? ' · 지난달 약속' : '의 쪽지'),
    '“' + quote + '”' + '<br><small>' + f[1] + '　' + partnerLine(s) + '</small>',
    '<div class="paperMini">' + childStats() + '</div>',
    { view: 'plan', still },
  )
  $('under').innerHTML +=
    `<div class="space" style="margin-top:10px">${btn('부모 행동　' + s.actions.length + '/3', actionSheet, 'gold')}${btn('이사 · 대출', moveView)}${btn('가계부', () => modal('이번 달 가계부', finance(s)))}</div>`
  $('under').innerHTML += magnetStrip()
  $('time').textContent = stamp(s) + ' · ' + s.현금.toLocaleString('ko-KR') + '만'
  const when = monthInSchool(s)
  const grid =
    '<div id="cal">' +
    Array.from(
      { length: 12 },
      (_, i) =>
        '<span class="' +
        (i < when ? 'done' : i === when ? 'current' : '') +
        '">' +
        (((i + 2) % 12) + 1) +
        '</span>',
    ).join('') +
    '</div>'
  const warning = labelReason(b.blocked)
  if (
    !preview &&
    !warning &&
    s.현금 + b.net >= 0 &&
    s.history.length &&
    !pledge &&
    !s.pledge &&
    p.intent !== 2
  ) {
    const cost = times(b.net) + '만'
    const desc = lessons[p.lesson].name + ' · ' + hobbies[p.hobby][0]
    $('under').insertAdjacentHTML(
      'beforeend',
      '<div class="phonePlan">' +
        btn(
          '지금 일정으로 진행　' + cost + '<small>' + desc + '</small>',
          () => advance(false),
          'phoneGo',
        ) +
        btn(
          '조정하기',
          () => {
            $('paper').scrollIntoView({ block: 'start' })
            $('paper').focus({ preventScroll: true })
          },
          'icon',
        ) +
        '</div>',
    )
  }
  const timesRow = `<div class="stats3"><div>아이 시간<br><b class="${b.margin < 0 ? 'negative' : ''}">${b.childHours} / ${b.capacity}h</b></div><div>나 · ${f[0]}<br><b class="${b.spent > b.personalHours ? 'negative' : ''}">${b.spent} / ${b.personalHours}h</b></div><div>배우자 · ${f[1]}<br><b class="${b.shared > s.partner.hours ? 'negative' : ''}">${b.shared} / ${s.partner.hours}h</b></div></div>`
  const calendar = `<div class="space"><span class="tag">${stamp(s)}　/　가족 달력</span><small>${towns[s.area][0]} ${s.school || ''}</small></div>${grid}`
  const lessonsList = availableClasses(s).map((i) => [
    i,
    lessons[i].name + ' ' + (b.boarding ? 0 : lessons[i].cost) + '만',
  ])
  const planFields =
    '<div class="two">' +
    select(
      'subject',
      '집중할 과목',
      skills.map((k) => k + '　' + Math.round(s[k])),
      p.subject,
    ) +
    select('lesson', '배우는 곳', lessonsList, p.lesson) +
    select('pace', '복습 분량', ['가볍게', '평소대로', '집중해서'], p.pace) +
    select(
      'drive',
      '학원 이동',
      [f[0] + ' 픽업', f[1] + ' 픽업', year(s) < 4 ? '셔틀' : '셔틀·버스', '교대 당번표'],
      p.drive,
    ) +
    '</div>'
  const duty = b.travel
    ? btn(p.drive === 3 ? '교대 중 · 주별 당번 바꾸기' : '한 달을 네 주로 나눠 맡기', shiftPanel, 'text')
    : ''
  const hob =
    `<div class="subhead">아이의 시간 <small>${b.honor ? '♥ 이번 달 바람과 같아요' : b.missed ? '지난달 미룬 약속이에요' : b.defer ? '다음 달에 다시 약속해요' : '바람은 ' + hobbies[s.wish][0]}</small></div>` +
    '<div class="two">' +
    select(
      'hobby',
      '실제 일정',
      hobbies.map((h) => h[0] + ' ' + h[1] + '만'),
      p.hobby,
    ) +
    (b.honor
      ? '<span class="tip" style="margin:0;align-self:end">함께 정한 약속</span>'
      : row(
          btn(
            '들어주기',
            () => {
              p.hobby = s.wish
              p.intent = 1
              save()
              planner(true)
            },
            'icon mint',
          ) +
            btn(
              b.defer ? '약속 취소' : '다음 달',
              () => {
                p.intent = b.defer ? 0 : 2
                save()
                planner(true)
              },
              'icon',
              !!pledge,
            ),
        )) +
    '</div>'
  const forecast = noteBox(
    timesRow +
      `<div class="sub">한 달 등하교 ${b.school}h · 수업 이동 ${b.travel}h · ${s.partner.label}</div>
 <div class="space"><span>피로 ${times(estimateTired(s, b, p))} · 열정 ${times(b.spirit)}</span><span>월말 예상 ${diff(b.net)}만</span></div><div class="sub">스트레스 ${times(b.tension - (s.partner.label === '아이와 대화' ? 2 : 0))} · 내 기력 ${times(b.energy)} · 배우자 ${times(b.partnerEnergy)}</div>`,
  )
  const shortage =
    !warning && s.현금 + b.net < 0
      ? noteBox(
          '월말에 ' +
            (-(s.현금 + b.net)).toLocaleString('ko-KR') +
            '만 원이 부족해요. 적자는 다음 달로 넘어갑니다. 가계부에서 내역을 확인하세요.',
          'alert',
        )
      : ''
  const reason = warning
    ? noteBox(
        warning +
          btn(
            '무리 없는 일정으로',
            () => {
              safePlan(s)
              save()
              planner(true)
            },
            'text',
          ),
        'alert',
      )
    : ''
  const noteLine = s.notes.length ? noteBox(s.notes.join('<br>'), 'post') : ''
  write(
    calendar +
      familyAgenda() +
      planFields +
      duty +
      hob +
      forecast +
      shortage +
      reason +
      row(
        btn('한 달 살기', () => advance(false), 'gold primary', !!warning) +
          btn('다음 사건까지', () => advance(true), 'mint', !!warning),
      ) +
      (preview
        ? ''
        : '<label class="receiptSwitch"><input type="checkbox" id="short-mode" ' +
          (read('k-quick', false) ? 'checked' : '') +
          '>월말 결산만 한 줄로 보기</label>') +
      noteLine +
      `<details><summary>시간표와 수입 자세히</summary>${field('등하교와 수업 이동', b.school + b.travel + 'h') + field('수업과 복습', Math.round(b.lesson.hours * b.pace) + 'h') + field(b.hobby[0], b.hobby[2] + 'h') + field('사건과 기타 일정', b.childHours - b.school - b.travel - Math.round(b.lesson.hours * b.pace) - b.hobby[2] + 'h')}<small>여유 시간에는 필수 등하교를 포함합니다. 정규 수업 시간과 수면은 제외했어요. 강사와 학원, 게임 속 가격은 가상입니다.</small>${finance(s)}</details>`,
  )
  for (const key of ['lesson', 'subject', 'pace', 'drive', 'hobby']) {
    $(key).onchange = (e) => {
      if (key === 'drive' && +e.target.value === 3) {
        e.target.value = p.drive
        shiftPanel()
        return
      }
      p[key] = +e.target.value
      if (key === 'hobby') p.intent = 0
      save()
      planner(true)
      $(key).focus({ preventScroll: true })
    }
  }
  if ($('short-mode')) $('short-mode').onchange = (e) => put('k-quick', e.target.checked)
  $('pace').disabled = p.lesson === 5
  $('drive').disabled = !b.travel
}
function actionSheet() {
  const behind = s.actions.length
    ? '<small>이번 달　' + s.actions.map((a) => a.label).join(' · ') + '</small>'
    : '<small>세 칸을 다 쓰지 않아도 됩니다. 행동은 즉시 반영돼요.</small>'
  modal(
    parents(s)[0] + '의 저녁　' + s.actions.length + '/3',
    behind +
      noteBox(
        '남은 시간 ' +
          (budget(s).personalHours - budget(s).spent) +
          'h · 기력 ' +
          Math.round(s.체력) +
          ' · 예민함 ' +
          Math.round(s.예민),
        'tip',
      ) +
      '<div class="two">' +
      actions
        .filter((a) => a.key !== 'luck' || (!s.flags.prayerOffered && year(s) >= 9 && month(s) === 10))
        .map((a) => {
          const reason = actionReason(s, a)
          return btn(
            a.label +
              ' · ' +
              (a.key === 'overtime' ? '6~17' : a.hours) +
              'h<small>' +
              (reason || a.desc) +
              '</small>',
            () => {
              if (a.key === 'overtime') jobPanel()
              else if (['success', 'caution'].includes(a.key)) peerPanel(a)
              else takeAction(a)
            },
            'option',
            !!reason,
          )
        })
        .join('') +
      '</div>',
  )
}
function moveView() {
  const d = towns[s.area],
    loanAvailable = s.debt < 2400
  modal(
    '어디에서 살까?',
    balanceLine() +
      districtBox(s) +
      noteBox(
        `현재 ${d[0]} · 보증금 ${s.보증금}만 · 남은 대출 ${s.debt}만<br><small>반환받은 보증금을 더하고 이사비와 새 보증금을 뺍니다. 다른 생활권으로 전입하면 학교 상담 후 전학하는 경우를 가정합니다.</small>`,
      ) +
      towns
        .map(([name, deposit, rent, dist, zone, pair, text], i) => {
          if (i === s.area) return ''
          const opt = relocation(s, i),
            credit = relocation(s, i, true)
          function move(loan) {
            const future = relocationPreview(s, i, loan)
            if (!future) return
            const { info: x, before, after, commute, school, signUp } = future
            const flows = (old, now, unit = 'h') => old + unit + ' → ' + now + unit
            const effect = noteBox(
              '<b>같은 시간표를 유지한다면</b><br>' +
                (year(s) < 10 ? field(school + ' · 통학 편도', flows(s.commute, commute, '분')) : '') +
                field(
                  '아이 · 등하교와 수업 이동',
                  flows(before.travel + before.school, after.travel + after.school),
                ) +
                field(
                  '부모 픽업 · 두 사람 합계',
                  flows(
                    before.transport.mine + before.transport.other,
                    after.transport.mine + after.transport.other,
                  ),
                ) +
                field('월말 수지', flows(times(before.net), times(after.net), '만')) +
                (after.blocked ? '<small>' + labelReason(after.blocked) + '</small>' : ''),
              'tip',
            )
            const risk =
              signUp == null && s.registered != null
                ? noteBox(colleges[s.registered].title + '의 자격을 잃어 등록이 취소됩니다.', 'alert')
                : ''
            ask(
              name + ' 계약서',
              `이사비 ${x.cost}만, 보증금 ${deposit}만, 대출 증가 ${x.draw}만. 이자는 이달 ${x.interest}만, 원금은 월 최대 20만 원씩 갚습니다. 이사 직후 통장에 ${x.after}만 원이 남습니다.` +
                effect +
                moveConsequence(s, i) +
                risk,
              () => {
                if (!relocate(s, i, loan)) return
                s.notes.push(name + '으로 이사했어요. 다음 달에 아이와 동네를 걸어 보세요.')
                save()
                planner()
              },
              '이사한다',
            )
          }
          return noteBox(
            `<b>${zone} · ${name}</b>　현강 편도 ${dist}분<br>${text}<br><small>${regions[i]} · ${pair.join(' / ')}<br>보증금 ${deposit}만 / 월 ${rent}만 / 잔액 ${opt.after}만</small>` +
              row(
                btn('현금 이사', () => move(false), 'icon', !opt.eligible) +
                  (loanAvailable && credit.draw > 0
                    ? btn('대출 ' + credit.draw + '만 포함', () => move(true), 'icon', !credit.eligible)
                    : ''),
              ),
          )
        })
        .join('') +
      btn('계약 유지', setClose, 'wide'),
  )
}
function advance(fast, discussion = null) {
  let elapsed = 0,
    receipt
  if (s.plan.lesson === 2 && !s.seen.tutor) {
    s.seen.tutor = true
    queueKey(s, 'tutor')
    return render()
  }
  do {
    const ending = year(s) >= 9 && month(s) === 2
    if (ending || budget(s).blocked) break
    if (counterOffer(s)) {
      s.queue.unshift({ kind: 'pushback' })
      break
    }
    const before = !fast && planSnapshot()
    const n = settlePlan(s)
    if (!n) break
    if (discussion) n.message = discussion.message + ' ' + n.message
    if (!fast) {
      n.snapshot = planSnapshot()
      n.changes = planChanges(before, n.snapshot)
    }
    receipt = n
    elapsed++
    s.turn++
    issueMonth(s)
    if (
      s.queue.length ||
      s.pledge?.turn === s.turn ||
      s.체력 < 26 ||
      s.배우자 < 27 ||
      s.피로 > 61 ||
      s.스트레스 > 59 ||
      s.현금 < 100 ||
      budget(s).net < 0 ||
      budget(s).blocked ||
      s.notes.length
    )
      break
  } while (fast && elapsed < 4)
  const brief = !preview && read('k-quick', false) && !discussion
  if (receipt && !fast && !brief) {
    const last = s.history.at(-1)
    const loc = last.lesson === 2 ? 10 : receipt.location
    const wishResult = receipt.honor
      ? '바람을 이뤘어요'
      : s.pledge
        ? '다음 달에 함께하기로'
        : '바람과 다른 일정'
    s.queue.unshift({
      kind: 'receipt',
      period: stamp({ turn: s.turn - 1 }),
      title: receipt.title,
      body: receipt.message,
      snapshot: receipt.snapshot,
      changes: receipt.changes,
      fx:
        (discussion ? discussion.fx + '<br>' : '') +
        `이동 ${receipt.travel}h　·　잔액 변화 ${times(receipt.net)}만<br>${hobbies[last.hobby][0]}　·　${wishResult}`,
      scene: {
        place: loc,
        turn: s.turn - 1,
        who: loc === 10 ? 'tutor' : 'self',
        mood: s.피로 > 68 ? 'quiet' : receipt.honor ? 'cheer' : loc === 6 ? 'kids' : 'focus',
      },
    })
  } else if (receipt) {
    const entry = fast
      ? elapsed + '개월 경과'
      : '지난달 · ' + receipt.title + ' · ' + times(receipt.net) + '만'
    s.notes.push(entry + ' · ' + receipt.message)
  }
  render()
}
function holidayView() {
  const winter = month(s) === 12,
    ideal = s.피로 > 50 ? 0 : pickOne(s, 'vacation', [1, 2, 3, 4, 5, mainTrack(s) === 0 ? 5 : 1])
  show(
    { place: winter ? 12 : 16, who: 'self' },
    '방학을 앞두고',
    '“이번에는 ' + vacationTypes[ideal].title + ' 쪽이 좋아. 내 시간도 좀 있었으면 좋겠어.”',
  )
  write(
    header(winter ? '겨울방학 · 1월' : '여름방학 · 8월', '방학 달력에 뭘 붙일까?') +
      balanceLine() +
      stack(
        vacationTypes
          .map((v, i) =>
            btn(
              v.title +
                '　' +
                v.cost +
                '만' +
                (ideal === i ? '　♥' : '') +
                '<small>다음 달 아이 ' +
                v.time +
                'h · 보호자 ' +
                v.parent +
                'h</small>',
              () => {
                s.holiday = { kind: i, turn: s.turn + 1, ideal }
                s.현금 -= v.cost
                s.costs.여가 += v.cost
                s.holidayHistory.push({ ...s.holiday })
                note(s, v.title + ' 예약', '다음 달 ' + v.time + '시간 · ' + v.cost + '만 원', v.place)
                done()
              },
              ideal === i ? 'mint' : '',
              v.cost > 0 && v.cost > s.현금,
            ),
          )
          .join(''),
      ) +
      '<p class="sub">날짜와 비용은 가상입니다. 해외 일정은 방학 중 인솔자가 동행하는 프로그램입니다.</p>',
  )
}
function holidayResult() {
  const { kind, ideal } = s.holiday,
    v = vacationTypes[kind]
  const fx =
    v.effect +
    (kind === ideal ? ' 열정+5 신뢰+3' : '') +
    (kind === 2 ? ' ' + skills[s.plan.subject] + '+2' : '')
  applyEffects(s, fx)
  note(s, v.title, v.line, v.place, true)
  complete(
    v.title,
    '“' + v.line + '”',
    fx,
    { place: v.place, who: kind === 3 ? 'child' : 'self', mood: ideal === kind ? 'cheer' : 'kids' },
    null,
    false,
  )
}
function dreamView() {
  const prefs = ['도서관 사서·기자', '버스 노선 설계·개발자', '약사·간호사·의사', '무대 연출·그림 작가']
  show(
    { place: 5, who: 'teacher' },
    '진로 시간',
    '“요즘 제일 궁금한 건 ' + trackText(s) + '예요.” 관심은 자랄 때마다 바뀔 수 있다.',
  )
  write(
    header('진로 탐색', '어느 팀을 구경할까?') +
      stack(
        prefs
          .map((p, i) =>
            btn(
              p,
              () => {
                const favorite = mainTrack(s) === i
                s.interests[i] += 4
                s.자율 = limit(s.자율 + 3)
                if (favorite) adjust(s, '열정', 5)
                complete(
                  '진로 체험',
                  favorite
                    ? '“이걸 하는 사람한테 묻고 싶은 게 더 생겼어.”'
                    : '아이는 낯선 직업을 공책에 적었다. 원래 갖고 있던 꿈도 그 옆에 남겨 뒀다.',
                  favorite ? '열정+5 자율+3' : '자율+3',
                  { place: [15, 22, 25, 23][i], who: 'child', mood: favorite ? 'cheer' : 'kids' },
                )
              },
              'option',
            ),
          )
          .join(''),
      ),
  )
}
artLoad()
hasSound = read('k-sound', false)
home()
