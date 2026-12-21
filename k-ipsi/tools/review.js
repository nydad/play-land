'use strict'
const node = (id) => document.getElementById(id)
const db = JSON.parse(node('db').textContent)
const labels = { tasks: '요청', refs: '조사', scenes: '사건' }
const hints = {
  tasks:
    '42개 요청을 게임에서 확인한 기준과 결과로 정리했다. 요청 번호를 펼치면 직접 해 볼 장면이나 검증한 코드를 찾을 수 있다.',
  refs: '자료별로 할 일과 적용 범위를 연결했다. 카페 10건은 공개 검색 제목과 요약만 활용했다. 요청 번호를 누르면 해당 검사를 볼 수 있다.',
  scenes:
    '224개 사건의 두 갈래를 살펴볼 수 있다. 시점과 효과는 실제로 확인한 한 가정의 예시다. 번호는 사건 지도 기준이다. 펼치면 이야기의 뒷부분이 보인다.',
}
const repo = 'https://github.com/nydad/play-land/blob/ec71177737f37a7afda8472f51a18fff59539151/k-ipsi/'
const copy = (txt) =>
  String(txt ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
function link(label, url) {
  return (
    '<a href="' + copy(url) + '" rel="noreferrer noopener" target="_blank">' + copy(label) + ' ↗</a>'
  )
}
function jump(tab, id) {
  return (
    '<button class="jump" type="button" data-to="' +
    tab +
    '" data-id="' +
    id +
    '">' +
    labels[tab] +
    ' ' +
    id +
    '</button>'
  )
}
const games = (id) => db.samples.filter((s) => s[0] === id).map((s) => s[1])
// 요청 ID와 사건 ID가 겹친다. 한 요청의 내용을 보여 주는 실제 사례만 연결한다.
const examples = {
  A05: 'A01 A03 A08 A17 A29 A46',
  B01: 'B20 C19 C25 C42 B80',
  B02: 'C41 C42 C69 C70 C71',
  B03: 'A11 B42 B66 C65 C66 C67 C68',
  B04: 'D01 D02 D03 D04 D05 D06 D10 D13 D16 D19 D23 D24',
  B05: 'C17 C18 C19 C20 C21 C39 C40 C69 C70 C71',
  B06: 'A13 A14 A15 C15 C16 C25 C26',
  B07: 'B09 B40 C31 C32 D06 C69 C70 C71',
  B08: 'C65 C66 C67 C68',
  C01: 'A02 A03 A08 D17 D18',
  C02: 'A09 B39 C47 C57 C58',
  C03: 'A08 A12 D07 D09 D18',
  C04: 'B11 B30 C22 C43 C44',
  C05: 'C01 C02 C03',
  C06: 'C04 C05 C06 C53',
  C07: 'C07 C08 C09 C10 C11 C12 C13 C14 C59 C60 C61 C62 C63 C64',
  C09: 'B05 B23 B35 B37 B41 B52 B64 B75',
  D01: 'A18 C43 C44 C72 C73 C74 D12',
  D02: 'A25 A26 A27 A28 D14',
  D03: 'A22 A23 A30 A32 B43 B53 B57 C33 C34 D19',
  D04: 'A31 A33 A39 B54 B58 C45 D15 D21 D22',
  D05: 'A37 A38 B61 B71 D16',
  D06: 'C47 D02 D04',
  D07: 'A29 A38 A41 A43 B65 B67 C54',
  D09: 'A25 A37 B69 D05',
  D10: 'A37 A39 D05 D16',
  D11: 'A40 D24',
  D13: 'A42 A43 A44 A45 A46 B73 B76 B80 C55 C56 D23',
  E02: 'B27 B63 C22 C23 C24 C72 C73 C74',
}
const related = (id) => Object.keys(examples).filter((k) => examples[k].split(' ').includes(id))
const topicsFor = {
  B03: '비교 잘된 소식 안된 소식',
  B04: '학부모 모임 배우자 정보',
  B05: '부부 갈등 당번',
  B06: '이사',
  B07: '라이딩 픽업',
  C01: '돌봄',
  C05: '여드름 피부과',
  C06: '흡연 담배 금연',
  C07: '첫사랑 연애',
  D03: '수행평가',
  E02: '동영상 유튜버',
}
function cell(kind, row) {
  const [id, group] = row
  let caption = group,
    title,
    body
  if (kind === 'tasks') {
    const [, , name, goal, status, proof, result, file] = row
    caption = group + '　·　' + status
    title = name
    const sources = db.refs
      .filter((item) => item[6].split(' · ').includes(id))
      .map((x) => jump('refs', x[0]))
    const samples = games(id)
    const cases = examples[id]?.split(' ').map((key) => jump('scenes', key))
    const url =
      file === 'docs/fieldnotes.md'
        ? repo.replace('ec71177737f37a7afda8472f51a18fff59539151', 'feature/k-ipsi-road-to-univ') + file
        : new URL(file, repo).href
    body =
      '<p>' +
      copy(goal) +
      '</p><p class="outline"><b>확인 결과</b>' +
      copy(result) +
      '</p>' +
      (samples.length ? '<p class="sample">한 장면 먼저 → ' + copy(samples.join(' / ')) + '</p>' : '') +
      '<p class="minor">' +
      copy(proof) +
      '　·　' +
      link(file, url) +
      '</p>' +
      (cases?.length ? '<div class="links">관련 사건 ' + cases.join(' ') + '</div>' : '') +
      (sources.length ? '<div class="links">관련 자료 ' + sources.join(' ') + '</div>' : '')
  } else if (kind === 'refs') {
    const [, , chapter, name, task, answer, ids, scope, url] = row
    title = name
    caption = group + '　·　플레이북 ' + chapter
    body =
      '<p>' +
      copy(task) +
      '</p><p class="outline"><b>반영한 곳</b>' +
      copy(answer) +
      '</p>' +
      '<p class="minor">' +
      copy(scope.replace('재접속 200', '공개 링크 응답 확인')) +
      '　·　' +
      link('출처 열기', url) +
      '</p>' +
      '<div class="links">' +
      ids
        .split(' · ')
        .map((x) => jump('tasks', x))
        .join(' ') +
      '</div>'
  } else {
    const [, , when, name, base, who, story, , , date, seed, place, mood, choices] = row
    caption = group + '　·　' + when
    title = name
    body =
      '<p class="minor">' +
      [date, place, who, mood].map(copy).join('　·　') +
      '</p><p>' +
      copy(story) +
      '</p>' +
      '<div class="choices">' +
      choices
        .map(([label, reply, fx, other, next, cash], i) => {
          const notes = [other, next].filter((v) => v && v !== '—')
          return (
            '<div class="story"><b>' +
            (i ? 'B' : 'A') +
            '　' +
            copy(label) +
            '</b><p>' +
            copy(reply) +
            '</p>' +
            '<small>' +
            copy(fx) +
            '</small>' +
            (notes.length ? '<p class="minor">' + notes.map(copy).join(' · ') + '</p>' : '') +
            '</div>'
          )
        })
        .join('') +
      '</div>' +
      '<p class="minor">검사 시작값 ' +
      copy(seed) +
      '　·　두 선택 모두 320px와 1280px에서 확인' +
      (base !== place ? '　·　기본 배경 ' + copy(base) : '') +
      '</p>' +
      (related(id).length
        ? '<div class="links">관련 요청 ' +
          related(id)
            .map((k) => jump('tasks', k))
            .join(' ') +
          '</div>'
        : '')
  }
  return (
    '<details class="row ' +
    kind +
    '" id="' +
    kind +
    '-' +
    id +
    '"><summary><span class="code">' +
    id +
    '</span><span><span class="cat">' +
    copy(caption) +
    '</span><strong>' +
    copy(title) +
    '</strong></span></summary><div class="content">' +
    body +
    '</div></details>'
  )
}
const norm = (str) => str.normalize('NFC').toLocaleLowerCase('ko-KR').replace(/\s+/g, '')
const lists = {}
for (const kind in labels) {
  lists[kind] = db[kind].map((row) => {
    const words = [...row, kind === 'tasks' ? games(row[0]) : []].flat(Infinity).join(' ')
    const topics =
      kind === 'scenes'
        ? related(row[0])
            .map((k) => topicsFor[k] || '')
            .join(' ')
        : kind === 'tasks'
          ? topicsFor[row[0]] || ''
          : ''
    return { group: row[1], html: cell(kind, row), text: norm(words + ' ' + topics) }
  })
}
const tabs = [...document.querySelectorAll('#tabs button')]
let tab = 'tasks'
function groups() {
  node('group').replaceChildren(
    new Option('전체 분류', ''),
    ...[...new Set(lists[tab].map((x) => x.group))].map((x) => new Option(x, x)),
  )
}
function expanded() {
  const open = document.querySelectorAll('#items .row[open]').length
  const all = !!open && open === node('items').childElementCount
  node('expand').textContent = all ? '모두 접기' : '모두 펼치기'
  node('expand').setAttribute('aria-expanded', String(all))
}
function draw() {
  const words = node('q').value.trim().split(/\s+/).filter(Boolean).map(norm)
  const hits = {}
  for (const b of tabs) {
    const k = b.dataset.tab
    hits[k] = lists[k].filter((x) => words.every((t) => x.text.includes(t)))
    b.setAttribute('aria-pressed', String(k === tab))
    b.querySelector('b').textContent = hits[k].length
  }
  const g = node('group').value
  const found = hits[tab].filter((x) => !g || g === x.group)
  node('hint').textContent = hints[tab]
  node('total').textContent = labels[tab] + ' ' + found.length + ' / ' + lists[tab].length
  node('items').innerHTML =
    found.map((x) => x.html).join('') ||
    '<p class="empty">이 목록에는 일치하는 항목이 없습니다.<br>다른 목록을 보거나 검색어와 분류를 바꿔 보세요.</p>'
  node('expand').disabled = !found.length
  expanded()
}
for (const b of tabs)
  b.addEventListener('click', () => {
    tab = b.dataset.tab
    groups()
    draw()
  })
node('q').addEventListener('input', draw)
node('group').addEventListener('change', draw)
node('reset').addEventListener('click', () => {
  node('q').value = ''
  groups()
  draw()
  node('q').focus()
})
node('items').addEventListener('click', (e) => {
  const button = e.target.closest('.jump')
  if (!button) return
  tab = button.dataset.to
  node('q').value = ''
  groups()
  draw()
  const row = node(tab + '-' + button.dataset.id)
  row.open = true
  row.querySelector('summary').focus({ preventScroll: true })
  row.scrollIntoView({ block: 'start' })
})
let frame = 0
node('items').addEventListener(
  'toggle',
  () => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        expanded()
      })
  },
  true,
)
node('expand').addEventListener('click', () => {
  const value = node('expand').getAttribute('aria-expanded') !== 'true'
  for (const row of document.querySelectorAll('#items details')) row.open = value
  expanded()
})
groups()
draw()
