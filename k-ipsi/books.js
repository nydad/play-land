'use strict'
// 졸업 앨범, 저장해 두는 자리, 두 이야기 견주기, 고등학생부터 시작하기.
// 1.0 저장은 학년과 규칙이 달라 이어 할 수 없다. 앨범만 그대로 이어 쓴다.
const bookmarkKey = 'kipsi-bookmarks-2',
  previousKey = 'kipsi-previous-2'
const { keepRecord, wallCount, albumView, canMakeCopy, bookmarks, returnTo, compareLetters, jumpIntro } =
  (() => {
    // 앨범에는 최근 열두 권만 남는다. 한 번 본 결말은 따로 적어 두어 액자가 도로 비지 않게 한다.
    const frameKey = 'kipsi-frames-2'
    const wonText = (v) => (v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('ko-KR') + '만 원'
    // 저장한 때를 구분하는 번호. 같은 아이로 다시 시작해도 앨범에서 다른 권이 된다.
    const freshNumber = () => crypto.getRandomValues(new Uint32Array(1))[0]
    const childOf = (r) => recordFamily(r).name

    // ── 졸업 앨범 ──
    function frames() {
      const wall = read(frameKey, {})
      for (const r of read(archiveKey, []))
        if (endings[r.tie] && !wall[r.tie]) wall[r.tie] = { count: 1, name: childOf(r) }
      return wall
    }
    function wallCount() {
      const wall = frames(),
        ties = Object.keys(endings)
      return { found: ties.filter((k) => wall[k]).length, all: ties.length }
    }
    function keepRecord(r) {
      const old = read(archiveKey, []).filter((o) => o.runId !== r.runId)
      const wall = frames()
      wall[r.tie] = { count: (wall[r.tie]?.count || 0) + 1, name: childOf(r) }
      put(archiveKey, [r, ...old].slice(0, 12))
      put(frameKey, wall)
    }
    // 어떤 집에서 어디서부터 산 이야기인지
    function lineage(r) {
      if (!r.origin) return '예전에 남긴 이야기'
      const z = recordFamily(r)
      return (
        `${tell(z, '{나}과/와 {딸}')}, ${presets[z.family.diff]?.name || '우리 집'}` +
        (z.rewind ? `. ${z.rewind}부터 함께` : '')
      )
    }
    function sameBeginning(a, b) {
      return (
        a.origin &&
        b.origin &&
        a.origin.seed === b.origin.seed &&
        ['girl', 'mom', 'diff'].every((k) => a.origin.family[k] === b.origin.family[k])
      )
    }
    const bookRow = (r, go) =>
      btn(
        `${endingBook.workShot(r)}<span><b>${childOf(r)}, ${r.title}</b><small>${
          (endings[r.tie] || endings.repair)[0]
        }</small><small>${lineage(r)}</small></span>`,
        go,
        'bookRow',
      )
    function openBook(entries, i) {
      const r = entries[i]
      modal(
        tell(recordFamily(r), '{아이}네 이야기'),
        `<p class="small bookWide">${lineage(r)}</p>` +
          endingBook(r) +
          '<hr><div class="bookDeeds">' +
          (entries.length > 1 ? btn('다른 이야기와 견줘 보기', () => pickPair(entries, i), 'mint') : '') +
          (r.origin ? btn('같은 아이 다시 키우기', () => returnTo(r.origin, true)) : '') +
          '</div>' +
          btn('앨범으로', albumView, 'text wide'),
      )
    }
    // 아이가 준 상장. 이름만 모아 두고, 못 받은 것은 몇 장인지만 알려 준다.
    function awardRow() {
      if (typeof awardShelf !== 'function') return ''
      const { found, all, names } = awardShelf()
      if (!found) return ''
      return (
        `<h3>아이가 준 상장 ${found} / ${all}</h3><ul class="wallAwards">` +
        names
          .filter((v) => v.got)
          .map((v) => `<li>${v.name}${v.got > 1 ? `<small>${v.got}번</small>` : ''}</li>`)
          .join('') +
        '</ul>'
      )
    }
    function albumView() {
      const entries = read(archiveKey, []),
        wall = frames(),
        { found, all } = wallCount()
      const frame = ([tie, row]) => {
        const seen = wall[tie]
        if (!seen)
          return (
            '<li class="wallFrame empty"><span class="wallPicture" aria-label="아직 못 본 결말">?</span>' +
            `<small>${row[2]}</small></li>`
          )
        const at = entries.findIndex((r) => r.tie === tie)
        // 액자 속 달은 결말 화면의 우리 집과 같다.
        const home = { ...recordFamily(entries[at]), turn: row[6] || 109 }
        const inside = `<span class="wallPicture">${albumImage(row[3], home)}</span><b>${row[0]}</b><small>${
          seen.count > 1
            ? seen.count + '번 봤어요'
            : tell({ ...recordFamily({}), name: seen.name }, '{아이}네 집')
        }</small>`
        // 오래된 권은 사라졌어도 액자는 남는다. 그때는 결말 글만 다시 읽는다.
        return `<li class="wallFrame">${btn(inside, () =>
          at >= 0
            ? openBook(entries, at)
            : modal(
                row[0],
                `<p>${tell({ ...recordFamily({}), name: seen.name }, row[1])}</p>` +
                  btn('앨범으로', albumView, 'text wide'),
              ),
        )}</li>`
      }
      modal(
        '졸업 앨범',
        `<p class="wallTop bookWide"><b>모은 결말 ${found} / ${all}</b><span class="wallBar"><i style="width:${
          (found / all) * 100
        }%"></i></span></p>` +
          (found < all
            ? '<p class="small">새로운 결말을 볼 때마다 액자가 하나씩 채워져요. 빈 액자 밑에 단서를 적어 뒀어요.</p>'
            : '') +
          `<ul class="wall">${Object.entries(endings).map(frame).join('')}</ul>` +
          awardRow() +
          (entries.length
            ? '<h3>졸업한 아이들</h3><p class="small">최근 열두 명까지 남아요.</p><div class="stack bookRows">' +
              entries.map((r, i) => bookRow(r, () => openBook(entries, i))).join('') +
              '</div>' +
              (entries.length > 1 ? btn('두 이야기 견줘 보기', () => pickPair(entries), 'mint wide') : '')
            : ''),
      )
    }

    // ── 저장해 두는 자리 ──
    // 놀이를 하는 중에는 화면에만 있는 값이 있어 저장하지 않는다.
    const canMakeCopy = () => !preview && view !== 'start' && !!s && !s.end && !miniRun
    const summaryOf = (z) => `${tell(z, '{아이}네, {동네}')}. 통장에 ${wonText(z.현금)}`
    // 시작 화면이 마지막으로 고른 집을 기억한다. 다른 가족으로 옮겨 갈 때 함께 바꿔 둔다.
    const planOf = () => (typeof setup === 'undefined' ? {} : setup)
    // ‘바로 전 저장’에는 한 집만 남는다. 1.0 에서 하던 집도 지켜야 할 집이고,
    // 막 만들고 만 집이나 졸업한 집이 한창 키우던 집을 밀어내면 안 된다(start.js 와 같은 규칙).
    function living() {
      const z = read(slot)
      return z ? (z.version === 3 ? z : null) : adoptOld(read(oldSlot))
    }
    const worth = (z) => (!z ? 0 : z.end ? 1 : z.turn > START || z.week > 0 ? 2 : 0)
    const houseOf = (z) => `${tell(z, '{아이}네')}(${stamp(z)})`
    // 다른 집으로 옮겨 가면 영영 지워지는 집
    function lostHouse() {
      const before = read(previousKey)
      return worth(living()) > 1 && worth(before) > 1 ? before : null
    }
    // sure 는 지워지는 집을 이미 알려 줬거나, 바로 전 저장과 자리를 바꾸는 때다.
    function moveInto(z, sure = false) {
      const old = living(),
        lost = !sure && lostHouse()
      if (lost)
        return ask(
          tell(lost, '{아이}네 저장이 지워져요'),
          `‘바로 전 저장’에는 한 집만 남길 수 있어요. ${houseOf(old)}를 남기면 ` +
            `${houseOf(lost)}로는 다시 돌아갈 수 없어요.`,
          () => moveInto(z, true),
          '그래도 시작하기',
        )
      if (worth(old) && worth(old) >= worth(read(previousKey))) put(previousKey, old)
      // 같은 아이를 다시 키울 때 지난 판의 마지막 줄이 첫 화면에 남지 않게 한다.
      if (typeof flow !== 'undefined') flow.seed = null
      s = mendSave(z)
      if (typeof setup !== 'undefined')
        setup = { ...setup, ...z.family, name: z.name, area: z.area, random: false }
      view = 'game'
      preview = false
      miniRun = null
      setClose()
      render()
    }
    function returnTo(z, fromStart = false, swap = false) {
      const old = living(),
        lost = swap ? null : lostHouse()
      const resume = () => {
        const copy = fromStart
          ? startFamily({ ...z.family, name: z.name, area: z.area }, z.seed)
          : structuredClone(z)
        copy.edition = String(freshNumber())
        copy.rewind = fromStart ? '' : stamp(copy)
        moveInto(copy, true)
      }
      if (!worth(old)) return resume()
      ask(
        fromStart ? '처음부터 다시 키울까요?' : stamp(z) + '로 돌아갈까요?',
        (worth(old) >= worth(read(previousKey))
          ? `지금 하던 ${tell(old, '{아이}네')} 이야기(${stamp(old)})는 ‘바로 전 저장’으로 옮겨 둬요. `
          : '') +
          (lost ? `‘바로 전 저장’에 있던 ${houseOf(lost)}는 지워져요. ` : '') +
          '저장해 둔 세 칸과 졸업 앨범은 그대로 남아요.',
        resume,
        fromStart ? '처음부터 시작' : '이때로 가기',
      )
    }
    function bookmarks(info = '') {
      if (preview) return
      const pinned = read(bookmarkKey, [null, null, null]),
        previous = read(previousKey),
        can = canMakeCopy()
      const keep = (i) => {
        const pin = () => {
          pinned[i] = structuredClone(s)
          put(bookmarkKey, pinned)
          bookmarks(problem || `${i + 1}번 칸에 ${stamp(s)}을 저장했어요.`)
        }
        if (!pinned[i]) return pin()
        ask(
          `${i + 1}번 칸을 바꿀까요?`,
          `여기 있던 ${tell(pinned[i], '{아이}네')} ${stamp(pinned[i])}은 지워져요.`,
          pin,
          '지금으로 바꾸기',
        )
      }
      const slots = pinned
        .map(
          (v, i) =>
            `<div class="slotCard${v ? '' : ' empty'}"><em>${i + 1}</em>` +
            `<div><b>${v ? stamp(v) : '빈칸'}</b><small>` +
            (v ? summaryOf(v) : can ? '지금 이 순간을 넣어 둘 수 있어요.' : '게임 중에만 저장할 수 있어요.') +
            '</small></div>' +
            row(
              (v ? btn('이때로 가기', () => returnTo(v), 'gold') : '') +
                (can ? btn(v ? '지금으로 바꾸기' : '여기에 저장', () => keep(i), v ? 'pale' : 'mint') : ''),
            ) +
            '</div>',
        )
        .join('')
      modal(
        can ? '여기서 저장해 두기' : '저장해 둔 때',
        (info ? noteBox(info, 'tip') : '') +
          '<p class="small">큰 결정을 앞두고 저장해 두면, 나중에 그때로 돌아가 다르게 해 볼 수 있어요.</p>' +
          slots +
          (previous
            ? btn(
                `바로 전 저장으로 돌아가기<small>${stamp(previous)}, ${summaryOf(previous)}</small>`,
                () => returnTo(previous, false, true),
                'wide',
              )
            : '') +
          '<p class="sub">이 기기에만 저장돼요. 브라우저 기록을 지우면 함께 사라져요.</p>',
      )
    }

    // ── 두 이야기 견주기 ──
    // 아이가 둘뿐이면 고를 것 없이 바로 나란히 놓는다.
    function pickPair(entries, left = -1) {
      if (entries.length === 2) return compareLetters(entries, Math.max(0, left), left === 1 ? 0 : 1)
      const first = entries[left]
      modal(
        first ? tell(recordFamily(first), '{아이} 옆에 누구를 놓을까요?') : '먼저 볼 이야기를 골라 주세요',
        '<div class="stack bookRows bookWide">' +
          entries
            .map((r, i) =>
              i === left
                ? ''
                : bookRow(r, () => (first ? compareLetters(entries, left, i) : pickPair(entries, i))),
            )
            .join('') +
          '</div>' +
          btn('앨범으로', albumView, 'text wide'),
      )
    }
    const measures = [
      ['trust', '나와 아이 사이'],
      ['other', '{짝}과/와 아이 사이'],
      ['bond', '부부 사이'],
      ['stress', '아이 스트레스'],
      ['tired', '아이 피곤함'],
      ['drive', '아이 의욕'],
      ['diligence', '아이 꾸준함'],
    ]
    // 해마다의 평균을 선 두 줄로. 색을 못 가려도 알아보게 한 줄은 끊어 그리고 끝에 이름과 숫자를 단다.
    function twoLines(rows, names) {
      const W = 360,
        H = 172,
        right = 262
      const X = (i) => (rows.length < 2 ? 140 : 26 + (i * (right - 26)) / (rows.length - 1)),
        Y = (v) => 138 - v * 1.24
      const grid = [0, 50, 100]
        .map(
          (v) => `<path class="grid" d="M22 ${Y(v)}H${right + 6}"/><text x="0" y="${Y(v) + 4}">${v}</text>`,
        )
        .join('')
      const ends = [],
        dots = []
      const lines = ['a', 'b'].map((k, n) => {
        const list = rows.flatMap((r, i) => (Number.isFinite(r[k]) ? [[X(i), Y(r[k]), r.label, r[k]]] : []))
        if (!list.length) return ''
        const [x, y, , v] = list.at(-1)
        ends.push({ n, x, y, at: y, v })
        dots.push(
          ...list.map(
            ([x, y, label, v]) =>
              `<g><circle class="spot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13"/>` +
              `<circle class="dot v${n}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>` +
              `<title>${names[n]}, ${label} ${v}</title></g>`,
          ),
        )
        return `<polyline class="line v${n}" points="${list
          .map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1))
          .join(' ')}"/>`
      })
      // 두 선이 가까운 데서 끝나면 이름을 위아래로 벌리고 가는 선으로 잇는다.
      ends.sort((a, b) => a.y - b.y)
      if (ends.length === 2 && ends[1].y - ends[0].y < 17) {
        const mid = (ends[0].y + ends[1].y) / 2
        ends[0].at = mid - 9
        ends[1].at = mid + 9
      }
      const tags = ends
        .map(
          (e) =>
            `<path class="lead" d="M${(e.x + 6).toFixed(1)} ${e.y.toFixed(1)}` +
            `L${(e.x + 14).toFixed(1)} ${e.at.toFixed(1)}"/>` +
            `<text class="end" x="${(e.x + 18).toFixed(1)}" y="${(e.at + 4.5).toFixed(1)}">` +
            `${names[e.n]} ${e.v}</text>`,
        )
        .join('')
      const labels = rows
        .map((r, i) => `<text x="${X(i).toFixed(1)}" y="162" text-anchor="middle">${r.label}</text>`)
        .join('')
      const spoken = names
        .map((name, n) => `${name}: ` + rows.map((r) => `${r.label} ${r['ab'[n]] ?? '없음'}`).join(', '))
        .join('. ')
      return (
        `<svg class="vsChart" viewBox="-7 0 ${W + 7} ${H}" role="img" aria-label="${spoken}">` +
        [grid, labels, ...lines, ...dots, tags].join('') +
        '</svg>'
      )
    }
    // 가운데 이름을 두고 두 집의 값을 양쪽으로 뻗는다.
    function twoBars(list) {
      return (
        '<ul class="vsRows">' +
        list
          .map(([name, x, y, show = (v) => v]) => {
            const most = Math.max(1, Math.abs(x || 0), Math.abs(y || 0))
            const side = (v, n) =>
              `<b>${v == null ? '없음' : show(v)}</b><i><em class="v${n}" style="width:${Math.round(
                (Math.abs(v || 0) / most) * 100,
              )}%"></em></i>`
            return `<li><div>${side(x, 0)}</div><span>${name}</span><div>${side(y, 1)}</div></li>`
          })
          .join('') +
        '</ul>'
      )
    }
    function compareLetters(entries, left = 0, right = -1, key = 'trust') {
      const a = entries[left]
      if (right === -1) right = entries.findIndex((r, i) => i !== left && sameBeginning(a, r))
      if (right === -1) right = left === 0 ? 1 : 0
      const b = entries[right]
      if (!a || !b || left === right) return
      const both = [a, b],
        same = childOf(a) === childOf(b)
      // 같은 아이를 두 번 키웠으면 이름 대신 순서로 부른다.
      const names = both.map((r, i) => (same ? ['왼쪽', '오른쪽'][i] : childOf(r)))
      const together = recordFamily(a).family.mom === recordFamily(b).family.mom
      // 무엇을 볼지만 바꿔도 읽던 자리는 그대로 둔다.
      const redraw = (next) => {
        const at = $('pop').scrollTop
        compareLetters(entries, left, right, next)
        $('pop').scrollTop = at
        $('inside').querySelector('.chips .on')?.focus({ preventScroll: true })
      }
      const labels = grades.filter((g) => both.some((r) => r.years?.some((y) => y.label === g)))
      const rows = labels.map((label) => ({
        label,
        a: a.years?.find((y) => y.label === label)?.[key],
        b: b.years?.find((y) => y.label === label)?.[key],
      }))
      const grown = (r) => (r.heights?.length > 1 ? round(r.heights.at(-1).cm - r.heights[0].cm) : null)
      const deeds = [
        ['아이 뜻대로 정한 계절', (r) => (r.counts?.seasons ? r.counts.pledges : null), (v) => v + '번'],
        ['데리러 간 달', (r) => r.counts?.rides, (v) => v + '달'],
        ['통장이 마이너스였던 달', (r) => r.counts?.red, (v) => v + '달'],
        ['학원과 과외', (r) => r.money?.lessons, wonText],
        ['그동안 자란 키', grown, (v) => v + 'cm'],
      ]
        .map(([t, get, show]) => [t, get(a), get(b), show])
        .filter(([, x, y]) => x != null || y != null)
      modal(
        '두 이야기 견줘 보기',
        `<p class="small bookWide">${
          sameBeginning(a, b)
            ? '같은 아이로 시작한 두 이야기예요. 어느 해부터 달라졌는지 보세요.'
            : '서로 다른 아이라서 처음부터 성격이 달라요.'
        }</p>` +
          '<div class="vs">' +
          both
            .map(
              (r, i) =>
                `<div class="vsCard v${i}">${same ? `<em>${names[i]}</em>` : ''}${endingBook.workShot(r)}` +
                `<b>${childOf(r)}, ${r.title}</b><strong>${(endings[r.tie] || endings.repair)[0]}</strong>` +
                (r.style ? `<span>${r.style.alias}</span>` : '') +
                `<small>${lineage(r)}</small></div>`,
            )
            .join('') +
          '</div>' +
          '<div class="vsWide">' +
          (rows.length
            ? '<div><h3>해마다 이렇게 달라졌어요</h3><div class="chips">' +
              measures
                .map(([k, name]) =>
                  btn(
                    together || k !== 'other' ? tell(recordFamily(a), name) : '남편·아내와 아이 사이',
                    () => redraw(k),
                    key === k ? 'on' : '',
                  ),
                )
                .join('') +
              '</div>' +
              twoLines(rows, names) +
              '</div>'
            : '') +
          (deeds.length ? '<div><h3>그동안 있었던 일</h3>' + twoBars(deeds) + '</div>' : '') +
          '</div>' +
          (a.letter && b.letter
            ? '<h3>편지의 마지막 줄</h3><div class="vs">' +
              both.map((r) => `<div class="finLetter"><p>${r.letter.lines.at(-1)}</p></div>`).join('') +
              '</div>'
            : '') +
          (entries.length > 2 ? btn('다른 이야기로 바꾸기', () => pickPair(entries), 'wide') : '') +
          btn('앨범으로', albumView, 'text wide'),
      )
      for (const b of $('inside').querySelectorAll('.chips button'))
        b.setAttribute('aria-pressed', b.classList.contains('on'))
    }

    // ── 고등학생부터 시작하기 ──
    // 앞의 몇 해는 엔진이 저절로 흘려보낸다. 그동안의 사진과 성적과 통장을 그대로 물려받는다.
    const jumps = [
      [84, '고1 3월부터', '졸업까지 3년이에요. 첫 내신 시험과 과목 고르기부터 함께해요.'],
      [96, '고2 3월부터', '졸업까지 2년이에요. 원서 쓰는 날까지 1년 반 남았어요.'],
    ]
    const gauges = ['신뢰', '열정', '성실', '피로', '스트레스']
    function grownFamily(plan, turn) {
      const z = startFamily({ girl: 1, mom: 1, diff: 1, area: 0, ...plan, random: false }, freshNumber())
      fastForward(z, turn)
      // 저절로 붙은 사진에 아이 말이 없으면 그해로 돌아가 다시 고른다. 값은 이미 다 반영됐다.
      if (z.keepsakes.some((r) => !r.line)) {
        const years = z.keepsakes.map((r) => r.grade)
        z.keepsakes = []
        for (const grade of years) keepPhoto({ ...z, turn: grade * 12 + 11 })
      }
      z.rewind = stamp(z)
      z.edition = String(freshNumber())
      return z
    }
    function jumpReady(plan, turn) {
      const z = grownFamily(plan, turn),
        old = living(),
        poor = (k) => (badWhenHigh.includes(k) ? z[k] >= 55 : z[k] < 42)
      modal(
        tell(z, `{아이}의 지난 ${['', '한', '두', '세', '네', '다섯', '여섯', '일곱'][year(z) - 2]} 해`),
        `<div class="film bookWide" style="--n:${z.keepsakes.length}">${keepsakesPanel(z.keepsakes, z)}</div>` +
          `<div class="jumpInfo"><div><p>${tell(
            z,
            `{아이}은/는 이제 ${grades[year(z)]}이고 {학교}에 다녀요. {강한과목}은/는 자신 있어 하고 {약한과목}은/는 책을 펴기까지 오래 걸려요. `,
          )}${
            z.현금 < 0 ? `통장은 ${wonText(-z.현금)} 마이너스예요.` : `통장에는 ${wonText(z.현금)}이 있어요.`
          }</p>` +
          `<p>${tell(z, '{아이}은/는 {나}을/를 이렇게 불러요.')}<br><b>‘${parentStyle(z).alias}’</b></p></div>` +
          '<ul class="finWays gauge">' +
          gauges
            .map(
              (k) =>
                `<li><span>${statName(z, k)}</span>` +
                `<i><b class="${poor(k) ? 'bad' : ''}" style="width:${Math.round(z[k])}%"></b></i>` +
                `<em>${Math.round(z[k])}</em></li>`,
            )
            .join('') +
          '</ul></div>' +
          '<div class="bookDeeds">' +
          btn('지난 이야기 다시 뽑기', () => jumpReady(plan, turn)) +
          btn('여기서부터 시작하기', () => moveInto(z), 'gold primary') +
          '</div>' +
          (worth(old) > 1
            ? `<p class="sub">하던 ${tell(old, '{아이}네')} 이야기(${stamp(old)})는 ‘바로 전 저장’에 남아요.</p>`
            : '') +
          btn('학년 다시 고르기', () => jumpIntro(plan), 'text wide'),
      )
    }
    function jumpIntro(plan = planOf()) {
      const z = recordFamily({ origin: { family: { girl: 1, mom: 1, diff: 1, ...plan } } })
      modal(
        '고등학생부터 시작하기',
        `<p>${tell(
          { ...z, name: plan.name || '아이' },
          plan.name
            ? '초등학교와 중학교는 저절로 지나가요. {아이}이/가 그동안 어떻게 지냈는지는 사진으로 보여 드릴게요.'
            : '초등학교와 중학교는 저절로 지나가요. 아이가 그동안 어떻게 지냈는지는 사진으로 보여 드릴게요.',
        )}</p>` +
          stack(
            jumps
              .map(([turn, name, info]) =>
                btn(`<b>${name}</b><small>${info}</small>`, () => jumpReady(plan, turn), 'jumpCard'),
              )
              .join(''),
          ),
      )
    }

    return { keepRecord, wallCount, albumView, canMakeCopy, bookmarks, returnTo, compareLetters, jumpIntro }
  })()
