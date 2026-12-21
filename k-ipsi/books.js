'use strict'
// 자동 저장과 책갈피를 분리한다. 새 경로에서도 타고난 성향과 같은 달의 난수는 보존한다.
const bookmarkKey = 'kipsi-bookmarks-1',
  previousKey = 'kipsi-previous-1'
function canMakeCopy() {
  return (
    !preview &&
    view !== 'start' &&
    s &&
    !s.end &&
    (view === 'plan' || ['event', 'apply', 'regular', 'end'].includes(s.queue[0]?.kind))
  )
}
function summaryOf(z) {
  return z.name + ' · ' + parents(z)[0] + ' · ' + presets[z.family.diff].name + ' · ' + towns[z.area][0]
}
function returnTo(z, fromStart = false) {
  const old = read(slot)
  const resume = () => {
    if (old) put(previousKey, old)
    const copy = fromStart ? makeFamily(z.family, z.seed) : structuredClone(z)
    if (fromStart) issueMonth(copy)
    // 판을 구분하는 번호만 다르다. 한 앨범 안에서 여러 결말을 비교할 수 있다.
    copy.edition = String(Date.now())
    copy.rewind = stamp(copy)
    s = copy
    setup = { ...copy.family, random: false }
    view = 'game'
    preview = false
    miniRun = null
    render()
  }
  const where = fromStart ? '초3 3월 첫 공연' : stamp(z)
  if (old)
    ask(
      '수첩을 바꿀까요?',
      where +
        '부터 다른 선택을 해 봅니다. 현재 자동 저장은 ‘직전 수첩’으로 옮깁니다. 책갈피 세 개와 졸업 앨범은 남아요.',
      resume,
      '이때부터 시작',
    )
  else resume()
}
function bookmarks(info = '') {
  if (preview) return
  const pinned = read(bookmarkKey, [null, null, null]),
    previous = read(previousKey)
  const can = canMakeCopy()
  const keep = (i) => {
    const pin = () => {
      pinned[i] = structuredClone(s)
      put(bookmarkKey, pinned)
      bookmarks(problem || stamp(s) + '을 ' + (i + 1) + '번에 보관했어요.')
    }
    if (pinned[i])
      ask(
        '책갈피 바꾸기',
        i + 1 + '번의 ' + stamp(pinned[i]) + '을 지금 장면으로 바꿉니다.',
        pin,
        '덮어쓰기',
      )
    else pin()
  }
  const list = pinned
    .map((v, i) => {
      const q = i + 1 + '번'
      return (
        '<div class="bookmark">' +
        (v
          ? '<b>' +
            q +
            '　' +
            stamp(v) +
            '</b><small>' +
            summaryOf(v) +
            ' · ' +
            v.현금.toLocaleString('ko-KR') +
            '만</small>'
          : '<b>' + q + '　빈 책갈피</b>') +
        row(
          (can ? btn(v ? '지금으로 변경' : '여기에 보관', () => keep(i), v ? 'pale' : 'mint') : '') +
            (v ? btn('여기서 계속', () => returnTo(v), 'gold') : ''),
        ) +
        '</div>'
      )
    })
    .join('')
  modal(
    '우리 집 책갈피',
    (info ? noteBox(info, 'tip') : '') +
      noteBox(
        can
          ? '지금 수첩을 복사해 두세요. 나중에 이 달부터 같은 아이와 다른 선택을 할 수 있어요.'
          : '가족 달력, 일상 사건, 원서 접수 또는 마지막 가족회의에서 새 책갈피를 남길 수 있어요.',
        'post',
      ) +
      list +
      (previous
        ? btn(
            '직전 수첩으로 돌아가기 <small>' +
              stamp(previous) +
              ' · ' +
              summaryOf(previous) +
              '</small>',
            () => returnTo(previous),
            'wide',
          )
        : '') +
      '<p class="sub">기기에 저장된 세 칸은 새 가족을 시작해도 남습니다. 자동 저장을 바꿀 때 직전 수첩 한 권도 따로 남겨요. 브라우저 데이터를 지우면 사라집니다.</p>',
  )
}
function lineage(r) {
  const o = r.origin
  return o
    ? o.name +
        ' · ' +
        (o.family.mom ? '엄마' : '아빠') +
        ' · ' +
        presets[o.family.diff].name +
        ' · ' +
        (o.rewind ? o.rewind + '부터' : '첫 달부터')
    : '이전 기록'
}
function sameBeginning(a, b) {
  return (
    a.origin &&
    b.origin &&
    a.origin.seed === b.origin.seed &&
    ['girl', 'mom', 'diff'].every((k) => a.origin.family[k] === b.origin.family[k])
  )
}
// 실제로 두 번 플레이한 사례는 사용자 앨범과 구별한다. 관람만 할 때는 아무것도 저장하지 않는다.
function springIntro() {
  const bookmark = springBookmark()
  const own = read(archiveKey, []).filter((r) => sameBeginning(r, springStories[0]))
  modal(
    '고2 3월의 갈림길',
    noteBox(
      '<b>서윤 · 아빠 · 중급</b><br>' +
        bookmark.school +
        ' 2학년, 새 반에 들어간 첫 달입니다. 초3부터 함께 보낸 여덟 해가 냉장고에 남아 있어요.',
      'tip',
    ) +
      noteBox(
        '“아빠, ' +
          wantedLine(bookmark) +
          '”<br><br>과외 선생님은 이번 학기부터 복습을 늘려도 좋겠다고 합니다. 엄마가 메모를 남겼어요. “' +
          partnerLine(bookmark) +
          '” 오늘 저녁은 어떻게 보낼까요?',
        'post',
      ) +
      childStats(bookmark) +
      '<p class="sub">고3 졸업까지 24개월. 이전 성적과 가족의 약속이 이어집니다. 원하는 진학과 진로를 직접 고르세요. 재수와 비진학도 열려 있습니다.</p>' +
      btn('내가 고2부터 해 보기', () => returnTo(bookmark), 'gold primary wide') +
      '<hr><b>결말을 먼저 봐도 괜찮다면</b><p class="sub">같은 날부터 다른 대화 습관으로 끝까지 진행한 게임 기록입니다. 두 편지를 읽고 신뢰·성실·스트레스의 변화를 비교해 보세요.</p>' +
      btn('두 번의 플레이 비교', () => springCompare(), 'mint wide') +
      (own.length
        ? btn('내 졸업 기록과 비교 · ' + own.length + '권', () => springCompare(own[0]), 'wide')
        : '') +
      btn('장면 목록으로', samples, 'text wide'),
  )
}
function springCompare(selected) {
  const own = read(archiveKey, []).filter((r) => sameBeginning(r, springStories[0]))
  const entries = [
    { ...springStories[0], guide: '말 끊지 않기' },
    { ...springStories[1], guide: '다른 집 소식' },
    ...own.map((r, i) => ({ ...r, guide: '내 기록 ' + (own.length - i) })),
  ]
  const index = selected ? entries.findIndex((r) => r.runId === selected.runId) : -1
  compareLetters(entries, index >= 2 ? index : 0, index >= 2 ? 0 : 1)
}
function albumView() {
  const entries = read(archiveKey, [])
  const open = (r, i) =>
    modal(
      '우리 집의 후일담',
      noteBox(lineage(r), 'tip') +
        archiveStory(r) +
        (sameBeginning(r, springStories[0])
          ? btn('고2 갈림길 기록과 비교', () => springCompare(r), 'mint wide')
          : '') +
        (entries.length > 1
          ? btn('두 기록 나란히 보기', () => compareLetters(entries, i), 'mint wide')
          : '') +
        (r.origin ? btn('같은 가족으로 다시 시작', () => returnTo(r.origin, true), 'wide') : '') +
        btn('목록으로', albumView, 'text wide'),
    )
  modal(
    '졸업 앨범',
    entries.length
      ? (entries.length > 1
          ? btn('두 기록 나란히 보기', () => compareLetters(entries, 0), 'mint wide')
          : '') +
          stack(
            entries
              .map((r, i) =>
                btn(
                  '제' +
                    (entries.length - i) +
                    '권　' +
                    r.title +
                    '<small>' +
                    lineage(r) +
                    '<br>' +
                    r.headline +
                    ' · ' +
                    endings[r.tie][0] +
                    '</small>',
                  () => open(r, i),
                  'option',
                ),
              )
              .join(''),
          )
      : '<p>최근 열두 번의 졸업 이야기를 보관해요. 같은 가족으로 두 번 완주하면 서로 다른 선택의 흔적을 나란히 볼 수 있습니다.</p>',
  )
}
function compareLetters(entries, left = 0, right = -1, key = 'trust') {
  const a = entries[left]
  if (right === -1) right = entries.findIndex((r, i) => i !== left && sameBeginning(a, r))
  if (right === -1) right = left === 0 ? 1 : 0
  const b = entries[right]
  if (!a || !b || left === right) return
  const same = sameBeginning(a, b)
  const isSpring = !!a.guide
  const names = {
    trust: '나와 신뢰',
    other: '배우자와 신뢰',
    stress: '스트레스',
    diligence: '성실',
    drive: '열정',
    tired: '피로',
    bond: '부부',
  }
  const selectBook = (id, tag, selected, omit) =>
    select(
      id,
      tag,
      entries.flatMap((r, i) =>
        i === omit
          ? []
          : [[i, r.guide || '제' + (entries.length - i) + '권 · ' + (r.origin?.name || r.title)]],
      ),
      selected,
    )
  const refreshChart = (next) => {
    // 작은 화면에서 지표만 바꿔도 열어 본 표와 읽던 위치는 유지한다.
    const offset = $('pop').scrollTop
    const expanded = Array.from($('inside').querySelectorAll('details'), (el) => el.open)
    compareLetters(entries, left, right, next)
    $('inside')
      .querySelectorAll('details')
      .forEach((el, i) => {
        el.open = expanded[i]
      })
    $('pop').scrollTop = offset
    $('inside').querySelector('button.on')?.focus({ preventScroll: true })
  }
  const changes = Object.entries(names)
    .map(([k, n]) => btn(n, () => refreshChart(k), key === k ? 'on' : ''))
    .join('')
  const overview = (r) =>
    '<div class="comparison">' +
    (r.guide ? '<strong>' + (r === a ? 'A' : 'B') + ' · ' + r.guide + '</strong>' : '') +
    albumImage(r.place) +
    '<b>' +
    r.title +
    '</b><small>' +
    r.headline +
    '</small><strong>' +
    endings[r.tie][0] +
    '</strong><p>' +
    lineage(r) +
    '</p></div>'
  const table = (title, items) =>
    '<table><thead><tr><th>' +
    title +
    '</th><th>A</th><th>B</th></tr></thead><tbody>' +
    items
      .map(
        ([t, x, y]) =>
          '<tr><th>' + t + '</th><td>' + (x ?? '—') + '</td><td>' + (y ?? '—') + '</td></tr>',
      )
      .join('') +
    '</tbody></table>'
  const byGrade = Array.from(new Set([...(a.years || []), ...(b.years || [])].map((y) => y.label)))
  const series = byGrade.map((label) => ({
    label,
    a: a.years?.find((y) => y.label === label)?.[key],
    b: b.years?.find((y) => y.label === label)?.[key],
  }))
  const lines = [
    ['a', 'A · ' + (a.guide || '제' + (entries.length - left) + '권'), '#126758', ''],
    ['b', 'B · ' + (b.guide || '제' + (entries.length - right) + '권'), '#904171', '5 3'],
  ]
  const actions = [
    ['들어준 바람', 'pledges'],
    ['지키지 못한 약속', 'broken'],
    ['픽업 횟수', 'rides'],
    ['말 끊지 않기', 'listen'],
    ['다른 집 소식', 'news'],
    ['아이의 제안 수용', 'agreed'],
  ]
  const together = actions
    .map(([label, k]) => [label, a.counts?.[k], b.counts?.[k]])
    .filter(([, x, y]) => x != null || y != null)
  const chart = series.length
    ? '<div class="chips">' +
      changes +
      '</div><h3>학년별 ' +
      names[key] +
      '</h3>' +
      drawHistory(series, lines) +
      '<details><summary>학년별 수치 보기</summary>' +
      table(
        '학년',
        series.map((y) => [y.label, y.a, y.b]),
      ) +
      '</details>'
    : ''
  modal(
    '두 기록 나란히 보기',
    (entries.length > 2
      ? '<div class="two">' +
        selectBook('which-a', '기록 A', left, right) +
        selectBook('which-b', '기록 B', right, left) +
        '</div>'
      : '') +
      noteBox(
        isSpring
          ? '두 완주 사례는 고2 3월부터 대화 습관이 달라졌어요. 같은 원칙으로 공부해도 그날의 몸과 마음에 따라 시간표가 바뀝니다.'
          : same
            ? '같은 아이, 같은 출발이에요. 어느 해부터 두 집의 기억이 달라졌나요?'
            : '서로 다른 가족의 기록입니다. 이름이 같아도 출발점과 성향이 다를 수 있어요.',
        'tip',
      ) +
      '<div class="two">' +
      overview(a) +
      overview(b) +
      '</div>' +
      chart +
      (isSpring
        ? '<details><summary>두 통의 안부 편지</summary>' +
          [a, b]
            .map((r, i) =>
              noteBox(
                '<b>' + (i ? 'B' : 'A') + ' · ' + endings[r.tie][0] + '</b><br>' + endings[r.tie][1],
                'post',
              ),
            )
            .join('') +
          '</details>'
        : '') +
      (together.length ? table('함께 보낸 날들', together) : '') +
      '<p class="sub">그래프는 학년별 월말 평균이에요. 재수는 그해를 보낸 쪽만 표시해요. 진학 학교와 가족의 안부는 별도로 결정됩니다.</p>' +
      (isSpring
        ? btn('고2 3월의 갈림길로', springIntro, 'mint wide')
        : btn('앨범으로', albumView, 'wide')),
  )
  if (entries.length <= 2) return
  $('which-a').onchange = (ev) => compareLetters(entries, +ev.target.value, right, key)
  $('which-b').onchange = (ev) => compareLetters(entries, left, +ev.target.value, key)
}
