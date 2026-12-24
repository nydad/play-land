'use strict'
// 저장 꺼내기와 넣기, 홈 화면에 붙이기, 눕힌 휴대폰.
// 두세 시간 키운 아이가 브라우저 하나에만 있다. 아이폰 사파리는 일주일 동안 안 연 곳의 저장을 지우기도 한다.
//   keepsafe.sheet()      저장 꺼내기·넣기 창. sheet('in') 이면 넣는 쪽을 연다
//   keepsafe.offer()      홈 화면에 붙이기를 권한다. 평생 한 번이고, 보여 줬으면 true. offer(true) 는 언제든 연다
//   keepsafe.saved(s)     game.js 가 저장할 때마다 부른다. 첫 계절이 끝난 때와 첫 학년이 끝난 때를 여기서 안다
const keepsafe = (() => {
  const appKey = 'kipsi-app',
    // 받은 쪽지(visit.js), 겪은 일 모음(lived.js), 읽어 본 이야기(flow.js)
    noteKey = 'kipsi-notes-1',
    livedKey1 = 'kipsi-lived-1',
    readKey1 = 'kipsi-read-1',
    // 둘째 장면을 봤는지, 나중에 이어 가기로 한 집과 지어 둔 이름(relay.js)
    heirKey1 = 'kipsi-heir-1',
    // 지난번에 고른 것과 찾아 읽은 일기(recall.js)
    picksKey1 = 'kipsi-picks-1',
    diaryKey1 = 'kipsi-diary-1',
    // 지킨 다짐과 해 본 이번 주의 집(vowcard.js)
    vowKey1 = 'kipsi-vows-1',
    weekKey1 = 'kipsi-week-1',
    // 넘기기와 맡기기. 받는 기기에 이미 고른 것이 있으면 건드리지 않는다.
    habits = ['kipsi-tap', 'kipsi-speed', 'kipsi-hand', 'kipsi-pass', 'kipsi-pass-told', 'kipsi-clue-told', 'kipsi-affair-open', 'kipsi-marks', 'kipsi-big', 'kipsi-week-told', 'kipsi-thump'],
    shelves = { frames: 'kipsi-frames-2', rounds: 'kipsi-rounds-2', awards: 'kipsi-awards-2', met: 'kipsi-met-2' }

  // ── 어떤 기기인가 ─────────────────────────────────────
  const ua = navigator.userAgent,
    // 아이패드는 자기를 맥이라고 하는데, 손가락을 여럿 알아본다.
    apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
    droid = /Android/.test(ua)
  const touch = () => matchMedia('(pointer: coarse)').matches
  const asApp = () =>
    navigator.standalone === true ||
    ['standalone', 'fullscreen', 'minimal-ui'].some((mode) => matchMedia(`(display-mode: ${mode})`).matches)
  // 다른 앱 안에서 열린 화면. 그 앱만의 저장을 쓰고, 홈 화면에 붙일 수도 없다.
  const inside = [
    [/KAKAOTALK/i, '카카오톡'],
    [/NAVER\(inapp/i, '네이버 앱'],
    [/Instagram/i, '인스타그램'],
    [/FBAN|FBAV|FB_IAB/, '페이스북'],
    [/\bLine\//, '라인'],
    [/DaumApps/i, '다음 앱'],
    [/\bBAND\//, '밴드'],
    [/everytimeApp/i, '에브리타임'],
  ].find(([mark]) => mark.test(ua))?.[1]
  const browser = apple ? '사파리' : '크롬',
    toBrowser = apple ? '사파리로' : '크롬으로'

  // ── 담기 ──────────────────────────────────────────────
  // 파일과 복사한 글자가 똑같다. 첫 줄은 사람이 읽고, 둘째 줄은 게임이 읽는다.
  //   KIPSI1z.<눌러 담은 것>.<검사값>   눌러 담지 못하는 브라우저에서는 z 대신 b
  const mark = 'KIPSI1'
  function checksum(bytes) {
    let c = -1
    for (const b of bytes) {
      c ^= b
      for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
    }
    return (~c >>> 0).toString(16).padStart(8, '0')
  }
  // 한꺼번에 넣으면 인자가 너무 많다고 멈추므로 잘라서 바꾼다.
  function toText(bytes) {
    let out = ''
    for (let i = 0; i < bytes.length; i += 8190) out += String.fromCharCode(...bytes.subarray(i, i + 8190))
    return btoa(out).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  const toBytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  const squeeze = async (bytes) =>
    new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
  // 다 풀면 이보다 클 리가 없다. 일부러 부풀린 파일에 브라우저가 멎지 않게 한다.
  const most = 12e6
  async function spread(bytes) {
    if (typeof DecompressionStream === 'undefined') return puff(bytes)
    const parts = [],
      reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if ((size += value.length) > most) throw Error('너무 크다')
      parts.push(value)
    }
    return new Uint8Array(await new Blob(parts).arrayBuffer())
  }
  // 새 휴대폰에서 눌러 담은 것을 푸는 기능이 없는 아이폰(iOS 16.3 까지)에서 풀 때만 쓴다. 눌러 담는 규칙은 RFC 1951 이다.
  function puff(src) {
    if (src[0] !== 31 || src[1] !== 139 || src[3]) throw Error('gzip 이 아니다')
    let at = 10,
      hold = 0,
      kept = 0,
      out = new Uint8Array(1 << 18),
      n = 0
    const bits = (k) => {
      while (kept < k) {
        if (at >= src.length) throw Error('끝이 없다')
        hold |= src[at++] << kept
        kept += 8
      }
      const v = hold & ((1 << k) - 1)
      hold >>>= k
      kept -= k
      return v
    }
    const room = (k) => {
      if (n + k > most) throw Error('너무 크다')
      if (n + k <= out.length) return
      const more = new Uint8Array(Math.max(out.length * 2, n + k))
      more.set(out)
      out = more
    }
    const tree = (lengths) => {
      const counts = new Uint16Array(16),
        starts = new Uint16Array(17),
        symbols = new Uint16Array(lengths.length)
      for (const l of lengths) if (l) counts[l]++
      for (let i = 1; i < 16; i++) starts[i + 1] = starts[i] + counts[i]
      lengths.forEach((l, i) => l && (symbols[starts[l]++] = i))
      return [counts, symbols]
    }
    const next = ([counts, symbols]) => {
      let code = 0,
        first = 0,
        index = 0
      for (let len = 1; len < 16; len++) {
        code |= bits(1)
        if (code - first < counts[len]) return symbols[index + code - first]
        index += counts[len]
        first = (first + counts[len]) << 1
        code <<= 1
      }
      throw Error('모르는 부호')
    }
    const step = (base, group) => {
      const list = [base]
      group.forEach((extra) => list.push(list.at(-1) + (1 << extra)))
      return list
    }
    const longBits = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5],
      longs = [...step(3, longBits).slice(0, 28), 258],
      farBits = Array.from({ length: 30 }, (_, i) => Math.max(0, (i >> 1) - 1)),
      fars = step(1, farBits)
    for (let last = 0; !last; ) {
      last = bits(1)
      const kind = bits(2)
      if (kind === 3) throw Error('모르는 덩어리')
      if (!kind) {
        hold = kept = 0
        const len = src[at] | (src[at + 1] << 8)
        at += 4
        if (at + len > src.length) throw Error('끝이 없다')
        room(len)
        out.set(src.subarray(at, at + len), n)
        n += len
        at += len
        continue
      }
      let near, far
      if (kind === 1) {
        near = tree(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)))
        far = tree(Array(30).fill(5))
      } else {
        const a = bits(5) + 257,
          b = bits(5) + 1,
          c = bits(4) + 4,
          order = Array(19).fill(0),
          list = []
        ;[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15].slice(0, c).forEach((k) => (order[k] = bits(3)))
        const small = tree(order)
        while (list.length < a + b) {
          const v = next(small)
          if (v < 16) list.push(v)
          else {
            const [value, times] = v === 16 ? [list.at(-1), 3 + bits(2)] : [0, v === 17 ? 3 + bits(3) : 11 + bits(7)]
            for (let i = 0; i < times; i++) list.push(value)
          }
        }
        near = tree(list.slice(0, a))
        far = tree(list.slice(a, a + b))
      }
      for (;;) {
        const v = next(near)
        if (v === 256) break
        if (v < 256) {
          room(1)
          out[n++] = v
          continue
        }
        const len = longs[v - 257] + bits(v === 285 ? 0 : longBits[v - 257]),
          d = next(far),
          back = fars[d] + bits(farBits[d])
        if (!(back <= n)) throw Error('없는 자리')
        room(len)
        for (let i = 0; i < len; i++, n++) out[n] = out[n - back]
      }
    }
    return out.subarray(0, n)
  }

  // 지금 이어서 할 집. 1.0 에서 하던 집은 새 달력으로 옮긴 것을 본다.
  const living = () => {
    const z = read(slot)
    return z ? (z.version === 3 ? z : null) : adoptOld(read(oldSlot))
  }
  const worth = (z) => (!z ? 0 : z.end ? 1 : z.turn > START || z.week > 0 ? 2 : 0)
  const pinsOf = () => [0, 1, 2].map((i) => read(bookmarkKey, [])?.[i] || null)
  function gather() {
    const all = { [slot]: living() }
    for (const k of [previousKey, bookmarkKey, archiveKey, noteKey, livedKey1, readKey1, heirKey1, picksKey1, diaryKey1, vowKey1, weekKey1, ...Object.values(shelves), ...habits]) all[k] = read(k)
    for (const k of Object.keys(all)) if (all[k] == null) delete all[k]
    return all
  }
  const nothing = (all) => !all[slot] && !all[previousKey] && !all[bookmarkKey]?.some(Boolean) && !all[archiveKey]?.length
  const dateText = (at) => `${at.getMonth() + 1}월 ${at.getDate()}일`
  async function pack() {
    const all = gather(),
      z = all[slot],
      now = new Date(),
      bytes = new TextEncoder().encode(JSON.stringify({ game: 'kipsi', form: 1, made: now.getTime(), version: gameVersion, all }))
    let kind = 'b',
      body = bytes
    if (typeof CompressionStream !== 'undefined')
      try {
        body = await squeeze(bytes)
        kind = 'z'
      } catch {}
    const who = z ? `${tell(z, '{아이}네')} ${stamp(z)}` : '졸업 앨범'
    return {
      name: `학부모1회차-${z ? `${z.name}-${stamp(z).replace(' ', '-')}` : '앨범'}.txt`,
      text: `학부모 1회차 저장: ${who} (${now.getFullYear()}년 ${dateText(now)}에 꺼냄)\n${mark}${kind}.${toText(body)}.${checksum(body)}\n`,
    }
  }

  // ── 풀기 ──────────────────────────────────────────────
  const refuse = (why) => Object.assign(Error(why), { said: why })
  async function unpack(text) {
    text = String(text || '').replace(/[\u200b-\u200d\u2060\ufeff]/g, '')
    // 메신저가 줄을 나누면 글자 사이 어디에나 줄바꿈이 낀다.
    const found = /KIPSI(\d+)([zb])\.([\w\-\s]+)\.\s*((?:[0-9a-f]\s*){8})/.exec(text)
    let data
    if (found) {
      const [, form, kind, body, sum] = found
      if (form !== '1') throw refuse('게임이 새로 바뀐 뒤에 꺼낸 저장이에요. 이 화면을 새로 고친 다음 다시 넣어 주세요.')
      let bytes
      try {
        bytes = toBytes(body.replace(/\s/g, ''))
      } catch {}
      if (!bytes || checksum(bytes) !== sum.replace(/\s/g, '')) throw refuse('글자가 중간에 빠졌거나 바뀌었어요. 저장을 꺼낼 때 나온 글자를 처음부터 끝까지 다시 복사해 주세요.')
      try {
        data = JSON.parse(new TextDecoder().decode(kind === 'z' ? await spread(bytes) : bytes))
      } catch {
        throw refuse('저장이 망가져서 열 수 없어요. 저장을 다시 꺼내 주세요.')
      }
    } else if (/KIPSI\d/.test(text)) throw refuse('글자가 끝까지 들어 있지 않아요. 저장을 꺼낼 때 나온 글자를 처음부터 끝까지 다시 복사해 주세요.')
    else {
      // 브라우저에 있던 저장을 그대로 떠 온 것도 받는다.
      try {
        data = JSON.parse(text)
      } catch {}
      if (data?.family) data = { game: 'kipsi', form: 1, all: { [slot]: data } }
    }
    if (data?.game !== 'kipsi' || !isRow(data.all)) throw refuse('이 게임에서 꺼낸 저장이 아니에요. ‘학부모 1회차 저장’으로 시작하는 파일이나 글자를 넣어 주세요.')
    if (data.form !== 1) throw refuse('게임이 새로 바뀐 뒤에 꺼낸 저장이에요. 이 화면을 새로 고친 다음 다시 넣어 주세요.')
    return { made: Number.isFinite(data.made) ? new Date(data.made) : null, ...sift(data.all) }
  }

  // ── 모양 검사 ─────────────────────────────────────────
  // 남이 준 파일일 수 있다. 저장에 있는 글은 화면에 그대로 놓이므로, 게임이 쓰는 꾸밈 말고는 태그가 못 들어오게 한다.
  const isRow = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
  const plain = /^<\/?(?:b|i|em|strong|small|span|p|br|div|q|s|u|h3|ul|ol|li)(?: class="[\w가-힣 -]*")? ?\/?>$/
  const cleanText = (text) =>
    /[<>"]/.test(text)
      ? text
          .split(/(<[^<>]*>)/)
          .map((part, i) => (i % 2 ? (plain.test(part) ? part : '') : part.replace(/[<>]/g, '').replace(/"/g, '”')))
          .join('')
      : text
  const badName = /[<>"&]|^(?:__proto__|constructor|prototype)$/
  function clean(v, deep = 0) {
    if (typeof v === 'string') return cleanText(v.slice(0, 6000))
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0
    if (typeof v === 'boolean' || v == null) return v ?? null
    if (deep > 12) return null
    if (Array.isArray(v)) return v.slice(0, 4000).map((x) => clean(x, deep + 1))
    const out = {}
    for (const k of Object.keys(v).slice(0, 4000)) if (!badName.test(k)) out[k] = clean(v[k], deep + 1)
    return out
  }
  const kindOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'list' : typeof v)
  const nameText = (v) =>
    String(v ?? '')
      .replace(/[^가-힣a-zA-Z]/g, '')
      .slice(0, 6)
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi
  // 집 한 채. 새로 만든 집과 칸마다 견주어, 수가 있어야 할 자리에 다른 것이 있으면 새 집의 값으로 둔다.
  function house(raw) {
    if (!isRow(raw) || !isRow(raw.family)) return null
    let z = clean(raw)
    const f = z.family
    for (const k of ['girl', 'mom']) f[k] = +!!f[k]
    if (!whole(f.diff, 0, presets.length - 1) || !Number.isFinite(z.seed)) return null
    z.name = nameText(z.name) || (f.girl ? givenNames[1][0] : givenNames[0][0])
    if (!whole(z.area, 0, towns.length - 1)) z.area = presets[f.diff].area
    if (z.version !== 3) z = adoptOld(z)
    if (!z || !whole(z.turn, 0, 131) || !skills.every((k) => typeof z[k] === 'number')) return null
    z.week = whole(z.week, 0, 5) ? z.week : 0
    const model = makeFamily({ ...z.family, name: z.name, area: z.area }, z.seed)
    for (const [k, v] of Object.entries(model)) {
      if (z[k] === undefined || v === null) continue
      // 비웠다 채웠다 하는 칸은 null 도 맞다. 목록과, 우리말 이름이 붙은 수치(현금, 신뢰 …)는 셈에 바로 쓰이므로 비면 안 된다.
      if (kindOf(z[k]) !== kindOf(v) && (z[k] !== null || Array.isArray(v) || /[가-힣]/.test(k))) z[k] = v
    }
    // 저녁 칸과 내 자리는 이름으로 표를 찾는다. 모르는 이름이 하나라도 있으면 기본 시간표로 둔다.
    const slotOk = (k) => typeof k === 'string' && /^[a-z]+(:\d)?$/.test(k) && Object.hasOwn(acts, k.split(':')[0])
    if (!z.board.every(slotOk)) z.board = []
    if (!z.board.length) z.board = planBoard(z, 'balance')
    if (!Object.hasOwn(meRoles, z.role)) z.role = 'near'
    if (z.elder) z.elder = heir.check(z.elder)
    // 부탁은 아는 것만 남긴다. 하나라도 모르는 것이 섞이면 올해 부탁을 비운다. 다음 3월에 새로 온다.
    const knownAsk = (a) => isRow(a) && a.key in asks.kinds
    if (z.asks && !(Array.isArray(z.asks.list) && z.asks.list.length && z.asks.list.every(knownAsk))) z.asks = null
    z.askLog = (Array.isArray(z.askLog) ? z.askLog : []).filter((r) => isRow(r) && Array.isArray(r.list) && r.list.every(knownAsk))
    for (const k of ['queue', 'due']) z[k] = z[k].filter((q) => isRow(q) && (k === 'due' || typeof q.kind === 'string'))
    for (const k of ['log', 'album', 'history', 'record', 'keepsakes', 'heights', 'residences']) z[k] = z[k].filter(isRow)
    try {
      mendSave(structuredClone(z))
      tell(z, '{아이} {나} {짝} {동네}')
      stamp(z)
    } catch {
      return null
    }
    return z
  }
  function book(raw) {
    const r = clean(raw)
    if (!isRow(r) || typeof r.tie !== 'string' || typeof r.title !== 'string') return null
    if (isRow(r.origin)) {
      if (!isRow(r.origin.family)) return null
      r.origin.name = nameText(r.origin.name) || '아이'
      if (r.origin.elder) r.origin.elder = heir.check(r.origin.elder)
    } else delete r.origin
    if (r.years != null && !(Array.isArray(r.years) && r.years.every(isRow))) return null
    return r
  }
  // 그림 이름처럼 태그 속에 그대로 들어가는 칸은 글자와 숫자만 받는다.
  const word = (v) => (typeof v === 'string' || Number.isInteger(v)) && /^[\w가-힣-]{1,40}$/.test(v)
  function notesIn(raw) {
    const v = clean(raw)
    if (!isRow(v) || !Array.isArray(v.list)) return null
    const list = v.list.filter(
      (n) =>
        isRow(n) &&
        [n.id, n.by, n.place].every(word) &&
        whole(n.stage, 0, 2) &&
        [n.seen, n.stamp].every((t) => typeof t === 'string') &&
        Array.isArray(n.lines) &&
        n.lines.every((t) => typeof t === 'string' && (t[0] !== '@' || word(t.slice(1)))),
    )
    for (const n of list) n.name = nameText(n.name) || '아이'
    return list.length ? { day: /^[\d-]{10}$/.test(v.day) ? v.day : '', list } : null
  }
  function livedIn(raw) {
    const v = clean(raw)
    if (!isRow(v)) return null
    const cells = (group, known, fits) =>
      Object.fromEntries(
        Object.entries(isRow(v[group]) ? v[group] : {})
          .filter(([k, rows]) => known(k) && isRow(rows))
          .map(([k, rows]) => {
            const kept = Object.entries(rows).filter(([mark, r]) => /^[\w.-]+$/.test(mark) && isRow(r) && fits(r))
            for (const [, r] of kept) r.child = nameText(r.child) || '아이'
            return [k, Object.fromEntries(kept)]
          })
          .filter(([, rows]) => Object.keys(rows).length),
      )
    return {
      affairs: cells(
        'affairs',
        (id) => Object.hasOwn(affairs, id),
        (r) =>
          ['good', 'bad', 'moved'].includes(r.how) &&
          ['name', 'line', 'bare', 'text', 'bareText', 'began', 'face'].every((k) => typeof r[k] === 'string') &&
          word(r.place) &&
          word(r.who) &&
          (r.face === '' || word(r.face)) &&
          whole(r.turn, 0, 131) &&
          isRow(r.family),
      ),
      kids: cells('kids', (k) => natures.some((n) => n.key === k), (r) => whole(r.side, 0, 20)),
      highs: cells('highs', word, (r) => typeof r.school === 'string'),
      loves: cells('loves', (k) => Object.hasOwn(hearts.plots, k), (r) => typeof r.line === 'string'),
    }
  }
  const vowsIn = (raw) => {
    const v = clean(raw)
    return Object.fromEntries(
      Object.entries(isRow(v) ? v : {}).flatMap(([k, r]) =>
        k in vows.book && isRow(r) && Array.isArray(r.runs) ? [[k, { name: nameText(r.name) || '아이', runs: r.runs.filter((id) => /^[\w-]{1,80}$/.test(id)).slice(-20) }]] : [],
      ),
    )
  }
  const weeksIn = (raw) => {
    const v = clean(raw)
    return Object.fromEntries(
      Object.entries(isRow(v) ? v : {}).flatMap(([n, r]) =>
        /^\d{1,4}$/.test(n) && isRow(r) && Object.hasOwn(endings, r.tie) ? [[n, { tie: r.tie, title: String(r.title || ''), version: String(r.version || '').slice(0, 20) }]] : [],
      ),
    )
  }
  function heirIn(raw) {
    const v = clean(raw)
    if (!isRow(v)) return null
    const name = nameText(v.name)
    return { ...(v.second === true && { second: true }), ...(v.next === true && { next: true }), ...(name && /^[\w-]{1,80}$/.test(v.runId) && { runId: v.runId, name, girl: +!!v.girl }) }
  }
  function sift(all) {
    const broken = [],
      take = (k, make) => {
        if (all[k] == null) return null
        const v = make(all[k])
        if (!v) broken.push(k)
        return v
      }
    const now = take(slot, house),
      before = take(previousKey, house),
      pins = (Array.isArray(all[bookmarkKey]) ? all[bookmarkKey] : []).slice(0, 3).map(house),
      books = (Array.isArray(all[archiveKey]) ? all[archiveKey] : []).slice(0, 12).map(book).filter(Boolean),
      count = (v) => (whole(v, 1, 9999) ? v : 1),
      row = (v) => (isRow(v) ? v : {})
    // 하던 집이 있었는데 못 읽었으면, 나머지만 넣고 모른 척하지 않는다.
    if (broken.includes(slot)) throw refuse('저장이 망가져서 열 수 없어요. 저장을 다시 꺼내 주세요.')
    if (!now && !before && !pins.some(Boolean) && !books.length) throw refuse('이 저장에는 키우던 집도 졸업 앨범도 없어요.')
    return {
      now,
      before,
      pins,
      books,
      frames: Object.fromEntries(
        Object.entries(row(all[shelves.frames])).flatMap(([tie, v]) =>
          Object.hasOwn(endings, tie) && isRow(v) ? [[tie, { count: count(v.count), name: nameText(v.name) || '아이' }]] : [],
        ),
      ),
      awards: Object.fromEntries(Object.entries(row(all[shelves.awards])).flatMap(([k, v]) => (/^[\w-]+$/.test(k) ? [[k, count(v)]] : []))),
      rounds: whole(all[shelves.rounds], 0, 9999) ? all[shelves.rounds] : 0,
      met: (Array.isArray(all[shelves.met]) ? all[shelves.met] : []).filter((id) => typeof id === 'string' && id.length < 60 && !badName.test(id)).slice(0, 4000),
      notes: notesIn(all[noteKey]),
      lived: livedIn(all[livedKey1]),
      heir: heirIn(all[heirKey1]),
      vows: vowsIn(all[vowKey1]),
      weeks: weeksIn(all[weekKey1]),
      picks: typeof recall === 'undefined' ? null : recall.checked(all[picksKey1]),
      diary: typeof recall === 'undefined' ? null : recall.checkedPages(all[diaryKey1]),
      read: Object.fromEntries(Object.entries(row(all[readKey1])).filter(([id, n]) => id.length < 60 && !badName.test(id) && whole(n, 0, 9999)).slice(0, 4000)),
      habits: Object.fromEntries(habits.flatMap((k) => (['number', 'boolean'].includes(typeof all[k]) ? [[k, all[k]]] : []))),
    }
  }

  // ── 합치기 ────────────────────────────────────────────
  // 하던 집은 바로 전 저장으로 가고, 거기 있던 집은 빈칸으로 옮긴다. 앨범과 모은 것은 더한다. 무엇이 어떻게 되는지 글로도 돌려준다.
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const sameRun = (a, b) => !!a && !!b && a.seed === b.seed && a.name === b.name && (a.edition || '') === (b.edition || '')
  const later = (a, b) => a.turn * 9 + a.week > b.turn * 9 + b.week
  const calledHouse = (z) => `${tell(z, '{아이}네')}(${stamp(z)})`
  function mix(got) {
    const mine = living(),
      before = read(previousKey),
      pins = pinsOf(),
      out = new Map(),
      told = [],
      left = []
    // 되도록 있던 칸에 넣는다. 그 칸이 찼으면 빈칸에, 빈칸도 없으면 못 넣는다(null).
    const pin = (z, want = -1) => {
      if (pins.some((p) => p && same(p, z))) return -1
      const i = pins[want] === null ? want : pins.indexOf(null)
      if (i >= 0) pins[i] = z
      return i < 0 ? null : i
    }
    let previous = before
    if (got.now && !same(mine, got.now)) {
      out.set(slot, got.now)
      if (worth(mine) && worth(mine) >= worth(before)) {
        previous = mine
        told.push(`지금 하던 ${calledHouse(mine)}는 ‘바로 전 저장’에 남아요.`)
        if (worth(before) > 1 && !same(before, mine)) {
          const i = pin(before)
          if (i === null) left.push(`‘바로 전 저장’에 있던 ${calledHouse(before)}는 지워져요. 저장 칸 셋이 다 차 있어서 옮길 데가 없어요.`)
          else if (i >= 0) told.push(`‘바로 전 저장’에 있던 ${calledHouse(before)}는 ${i + 1}번 칸으로 옮겨요.`)
        }
      }
    }
    let lost = 0,
      came = 0
    got.pins.forEach((z, at) => {
      const i = z ? pin(z, at) : -1
      if (i === null) lost++
      else if (i >= 0) came++
    })
    if (got.before && !same(got.before, previous)) {
      if (!previous) previous = got.before
      else if (worth(got.before) > 1 && pin(got.before) === null) lost++
    }
    if (came) told.push(`따로 저장해 둔 것 ${came}개도 함께 들어가요.`)
    if (lost) left.push(`함께 꺼낸 다른 저장 ${lost}개는 넣을 칸이 없어서 빠져요.`)
    if (previous && !same(previous, before)) out.set(previousKey, previous)
    if (!same(pins, pinsOf())) out.set(bookmarkKey, pins)
    const books = read(archiveKey, []),
      fresh = got.books.filter((r) => !books.some((o) => (r.runId ? o.runId === r.runId : same(o, r))))
    if (fresh.length) {
      out.set(archiveKey, [...fresh, ...books].slice(0, 12))
      told.push(`졸업 앨범 ${fresh.length}권도 함께 들어가요.`)
    }
    const wall = read(shelves.frames, {}),
      shelf = read(shelves.awards, {}),
      met = read(shelves.met, [])
    for (const [tie, v] of Object.entries(got.frames)) if (!(wall[tie]?.count >= v.count)) wall[tie] = v
    for (const [k, v] of Object.entries(got.awards)) shelf[k] = Math.max(shelf[k] || 0, v)
    if (!same(wall, read(shelves.frames, {}))) out.set(shelves.frames, wall)
    if (!same(shelf, read(shelves.awards, {}))) out.set(shelves.awards, shelf)
    if (got.rounds > read(shelves.rounds, 0)) out.set(shelves.rounds, got.rounds)
    if (got.met.some((id) => !met.includes(id))) out.set(shelves.met, [...new Set([...met, ...got.met])])
    for (const [k, v] of [[noteKey, got.notes], [livedKey1, got.lived], [readKey1, got.read], [heirKey1, got.heir], [vowKey1, got.vows], [weekKey1, got.weeks]]) {
      const all = v && Object.keys(v).length ? joined(read(k), v) : null
      if (all && !same(all, read(k))) out.set(k, all)
    }
    // 지난번에 고른 것은 회차를 보고 합친다. 더하기만 하면 자리가 넘친다.
    if (typeof recall !== 'undefined') {
      const both = recall.merged(read(picksKey1), got.picks),
        pages = [...new Set([...(read(diaryKey1) || []), ...got.diary])]
      if (Object.keys(both).length && !same(both, read(picksKey1))) out.set(picksKey1, both)
      if (pages.length && !same(pages, read(diaryKey1))) out.set(diaryKey1, pages)
    }
    for (const [k, v] of Object.entries(got.habits)) if (read(k) == null) out.set(k, v)
    return { out, told, left, ahead: got.now && sameRun(mine, got.now) && later(mine, got.now) ? mine : null }
  }
  // 모아 둔 것은 이 기기에 있던 것을 두고, 없는 것만 더한다.
  function joined(mine, theirs) {
    if (mine == null || theirs == null) return mine ?? theirs
    if (Array.isArray(mine) && Array.isArray(theirs)) {
      const id = (v) => (isRow(v) && v.id != null ? String(v.id) : JSON.stringify(v)),
        had = new Set(mine.map(id))
      return [...mine, ...theirs.filter((v) => !had.has(id(v)))]
    }
    if (isRow(mine) && isRow(theirs)) {
      const all = { ...theirs, ...mine }
      for (const k of Object.keys(all)) if (k in mine && k in theirs) all[k] = joined(mine[k], theirs[k])
      return all
    }
    return mine
  }
  // 자리가 모자라 하나라도 못 넣으면 전부 넣기 전으로 되돌린다.
  function pour(out) {
    const shut = !!problem,
      was = [...out.keys()].map((k) => [k, volatileCopies.has(k) ? volatileCopies.get(k) : read(k)])
    for (const [k, v] of out) put(k, v)
    if (shut || ![...out.keys()].some((k) => volatileCopies.has(k))) return true
    for (const [k] of was)
      try {
        localStorage.removeItem(k)
      } catch {}
    for (const [k, v] of was) {
      volatileCopies.delete(k)
      if (v != null) put(k, v)
    }
    if (!volatileCopies.size) problem = ''
    return false
  }

  // ── 창 ────────────────────────────────────────────────
  const face = (z, size = 76) => (typeof avatar === 'function' ? avatar(z, 'child', 'smile', size) : '')
  const money = (z) => `통장에 ${(z.현금 < 0 ? '−' : '') + Math.abs(Math.round(z.현금)).toLocaleString('ko-KR')}만 원`
  const card = (z, more = '') =>
    `<div class="ks-card">${face(z)}<div><b>${tell(z, '{아이}네')}</b><strong>${z.end ? '졸업했어요' : stamp(z)}</strong><small>${tell(
      z,
      '{동네}',
    )}, ${money(z)}</small>${more ? `<small>${more}</small>` : ''}</div></div>`
  const big = (name, line, fn, cls = '', off = false) => btn(`<b>${name}</b><small>${line}</small>`, fn, 'ks-big ' + cls, off)
  const say = (text, cls = 'tip') => (text ? `<div class="${cls} ks-say" role="status">${text}</div>` : '')
  const open = (title, body) => modal(title, `<div class="ks">${body}</div>`)

  let packed = null
  function sheet(how = '', info = '') {
    if (view !== 'start' && !preview) save()
    const all = gather()
    if (how === 'in') return putIn(info)
    if (nothing(all)) return putIn(info || '')
    const z = all[slot],
      books = all[archiveKey]?.length || 0,
      pins = all[bookmarkKey]?.filter(Boolean).length || 0,
      // 바로 전 저장에 있는 집도 같이 나간다(gather). 다른 사람한테 파일을 줄 때 모르고 넘기지 않게 누구네인지 적는다.
      before = all[previousKey]?.family ? all[previousKey] : null,
      more = [before && tell(before, `‘바로 전 저장’에 있는 {아이}네(${stamp(before)})`), books && `졸업 앨범 ${books}권`, pins && `따로 저장해 둔 것 ${pins}개`].filter(Boolean).join(', ')
    // 누른 다음에 눌러 담으면 사파리가 ‘사람이 누른 것이 아니다’라며 막는다. 창을 열 때 미리 담아 둔다.
    packed = null
    const job = pack()
    job.then((v) => (packed = v))
    open(
      '저장 꺼내기와 넣기',
      say(info) +
        (z ? card(z, more && '함께 꺼내는 것: ' + more) : `<div class="ks-card"><div><b>졸업 앨범</b><small>${more}</small></div></div>`) +
        (info
          ? ''
          : problem
            ? `<p class="ks-warn">${nativeApp.on ? '휴대폰에 저장할 자리가 모자라요. 앱을 끄기' : '이 브라우저는 저장을 막고 있어요. 창을 닫기'} 전에 꺼내 두면 나중에 다시 넣어서 이어서 할 수 있어요.</p>`
            : `<p>저장은 지금 이 ${asApp() ? '앱' : '브라우저'}에만 있어요. 꺼내 두면 다른 휴대폰이나 PC에서도 이어서 할 수 있어요.${
              apple && !asApp() && !inside ? ' 사파리에서는 이 게임을 일주일 넘게 안 열면 저장이 지워질 수 있어요.' : ''
            }</p>`) +
        big('파일로 꺼내기', touch() ? '카카오톡이나 메일로 보내거나 휴대폰에 저장해요' : '내려받은 파일을 다른 기기로 옮겨요', () => giveFile(job), 'gold') +
        big('글자로 복사하기', '복사해서 메모나 메일에 붙여 넣어 둬요', () => giveText(job)) +
        big('다른 데서 하던 저장 넣기', '꺼내 둔 파일이나 복사한 글자로 넣어요', () => putIn(), 'pale') +
        (canStick() && !info ? btn(inside ? `${toBrowser} 옮겨서 하기` : '홈 화면에 붙이기', () => offer(true), 'text wide') : ''),
    )
  }
  const guide = '이어서 할 기기에서 이 게임을 열고 첫 화면의 ‘다른 데서 하던 저장 넣기’를 누르세요.'
  async function giveFile(job) {
    const { name, text } = packed || (await job),
      file = new File([text], name, { type: 'text/plain' })
    if (touch() && navigator.canShare?.({ files: [file] }))
      try {
        await navigator.share({ files: [file] })
        return sheet('', `파일을 꺼냈어요. ${guide}`)
      } catch (e) {
        // 보내기 창을 그냥 닫은 것이다.
        if (e.name === 'AbortError') return
      }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = name
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    sheet('', `‘${name}’ 파일을 내려받았어요. ${guide}`)
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {}
    // 오래된 앱 안 브라우저에서는 글 칸을 하나 만들어 옛 방법으로 복사한다. 창이 떠 있으면 그 안에 있어야 고를 수 있다.
    const box = document.createElement('textarea')
    box.value = text
    box.className = 'ks-off'
    box.readOnly = true
    ;($('pop').open ? $('inside') : document.body).append(box)
    box.focus({ preventScroll: true })
    box.setSelectionRange(0, text.length)
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {}
    box.remove()
    return ok
  }
  async function giveText(job) {
    const { text } = packed || (await job)
    if (await copy(text)) return sheet('', `저장을 글자로 복사했어요. 메모나 메일에 붙여 넣어 두세요. ${guide}`)
    open(
      '글자로 복사하기',
      '<p>여기서는 저절로 복사되지 않아요. 아래 글자를 모두 골라 직접 복사해 주세요.</p>' +
        '<textarea class="ks-text" readonly aria-label="저장 글자"></textarea>' +
        btn('모두 고르기', () => $('inside').querySelector('.ks-text').select(), 'gold wide') +
        btn('뒤로', () => sheet(), 'text wide'),
    )
    $('inside').querySelector('.ks-text').value = text
  }

  // 넣기. 파일을 고르거나, 복사해 둔 글자를 붙여 넣는다.
  function putIn(info = '', cls = 'alert', typed = false) {
    const all = gather()
    open(
      '다른 데서 하던 저장 넣기',
      say(info, cls) +
        (typed
          ? '<p>아래 칸을 길게 눌러 ‘붙여넣기’를 고르세요.</p>' +
            '<textarea class="ks-text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="저장 글자를 붙여 넣는 칸"></textarea>' +
            btn('저장 확인하기', () => look(() => $('inside').querySelector('.ks-text').value, true), 'gold wide')
          : `<div class="ks-move" aria-hidden="true">${moving}</div>` +
            '<p>다른 휴대폰이나 PC에서 저장을 꺼내 왔으면 여기서 이어서 할 수 있어요. 넣기 전에 누구네 저장인지 먼저 보여 드려요.</p>' +
            big('파일 고르기', '꺼내 둔 저장 파일(.txt)을 골라요', () => $('inside').querySelector('.ks-file').click(), 'gold') +
            big('복사한 글자 붙여 넣기', '메모나 메일에 둔 저장 글자를 먼저 복사해 오세요', pasteIn) +
            '<input class="ks-file" type="file" accept=".txt,text/plain,.json" hidden />') +
        (nothing(all) ? '' : btn('뒤로', () => sheet(), 'text wide')),
    )
    $('inside').querySelector('.ks-file')?.addEventListener('change', (e) => {
      const file = e.target.files[0]
      e.target.value = ''
      if (file) look(() => (file.size > 9e6 ? '' : file.text()))
    })
    $('inside').querySelector('textarea')?.focus({ preventScroll: true })
  }
  async function pasteIn() {
    let text = null
    try {
      text = await navigator.clipboard.readText()
    } catch {}
    // 붙여 넣기를 허락하지 않았거나 그런 기능이 없으면 손으로 붙여 넣을 칸을 연다.
    if (text === null) return putIn('', '', true)
    look(() => text)
  }
  async function look(from, typed = false) {
    try {
      confirmIn(await unpack(await from()))
    } catch (e) {
      if (!e.said) console.error(e)
      putIn(e.said || '이 저장은 열 수 없어요. 저장을 다시 꺼내 주세요.', 'alert', typed)
    }
  }
  function confirmIn(got) {
    const { out, told, left, ahead } = mix(got),
      z = got.now || got.before || got.pins.find(Boolean)
    if (!out.size) return putIn('이 저장은 이미 이 기기에 있어요.', 'tip')
    const warn = [
      ahead && `이 기기에서 ${tell(ahead, '{아이}네')}를 더 나중까지 했어요. 지금은 ${stamp(ahead)}인데, 넣으면 ${stamp(got.now)}로 돌아가요.`,
      ...left,
    ].filter(Boolean)
    open(
      '이 저장을 넣을까요?',
      (z ? card(z, got.made ? dateText(got.made) + '에 꺼낸 저장' : '') : '') +
        warn.map((t) => say(t, 'alert')).join('') +
        (told.length ? `<ul class="ks-told">${told.map((t) => `<li>${t}</li>`).join('')}</ul>` : '') +
        '<div class="ks-two">' +
        btn('아니요', () => sheet()) +
        btn('넣기', () => settle(got, out), 'gold') +
        '</div>',
    )
  }
  function settle(got, out) {
    if (!pour(out)) return putIn('저장할 자리가 모자라서 넣지 못했어요. 이 기기에 있던 저장은 그대로예요.')
    // 다른 창에서 하고 있었으면 그 창은 멈춘다. 그대로 두면 방금 넣은 저장을 덮어쓴다.
    put(seatKey, windowId)
    seated = false
    home(true)
    // 첫 화면이 뒤로 가기 문(start.js)을 치우는 동안 창을 띄우면 그 창까지 닫힌다. 치운 다음에 띄운다.
    setTimeout(() => view === 'start' && toldIn(got.now), 160)
  }
  function toldIn(z) {
    open(
      '저장을 넣었어요',
      (z ? card(z) : '') +
        `<p>${
          z ? (z.end ? '첫 화면에서 졸업 편지를 다시 볼 수 있어요.' : `${stamp(z)}부터 이어서 할 수 있어요.`) : '첫 화면의 ‘졸업 앨범’과 ‘저장해 둔 때로 가기’에서 볼 수 있어요.'
        }</p>` +
        (problem ? say(problem, 'alert') : '') +
        '<div class="ks-two">' +
        btn('첫 화면 보기', () => setClose(), z ? '' : 'gold') +
        (z && !z.end
          ? btn(
              '이어하기',
              () => {
                setClose()
                // 단추 하나의 일이 끝나기 전에는 다른 단추가 눌리지 않는다(game.js 의 locked).
                setTimeout(() => document.querySelector('.st-resume')?.click())
              },
              'gold',
            )
          : '') +
        '</div>',
    )
  }

  // ── 홈 화면에 붙이기 ──────────────────────────────────
  // 이 기기에서 물어본 적이 있는지, 첫 계절이 언제 끝나는지 적어 둔다. 저장을 꺼낼 때는 담지 않는다.
  let app = null,
    invite = null,
    waiting = 0
  const memo = () => (app ||= read(appKey, null) || {})
  const jot = (more) => put(appKey, Object.assign(memo(), more))
  const canStick = () => touch() && !asApp() && /^http/.test(location.protocol)
  addEventListener('beforeinstallprompt', (e) => {
    if (!touch()) return
    e.preventDefault()
    invite = e
  })
  addEventListener('appinstalled', () => {
    invite = null
    jot({ offered: true })
    lasting(true)
  })
  // 브라우저에게 이 저장은 자리가 모자라도 지우지 말라고 부탁한다. 들어줬으면 다시 묻지 않는다.
  function lasting(again = false) {
    if (memo().lasting === 'yes' || (memo().lasting && !again)) return
    jot({ lasting: 'asked' })
    navigator.storage?.persist?.().then(
      (ok) => ok && jot({ lasting: 'yes' }),
      () => {},
    )
  }
  function saved(z) {
    const a = memo()
    if ((a.lasting && a.offered) || !z || z.end) return
    if (a.seed !== z.seed || z.turn < a.from) jot({ seed: z.seed, from: z.turn })
    const lived = z.turn - a.from
    if (lived >= 3) lasting()
    // 앱 안의 창에서 하는 집에는 첫 학년이 끝나면 밖으로 옮기라고 권한다. 고등학생부터 시작했으면 그 학년이 끝난 때다.
    // 홈 화면에 붙이기는 흐르는 중에 권하지 않는다. ‘오늘은 여기까지’를 누른 다음에만 연다(yearturn.js).
    if (inside && !a.offered && !waiting && lived >= 6 && year(z) > Math.floor(a.from / 12) && canStick())
      waiting = setInterval(() => {
        if (view === 'start' || memo().offered) {
          clearInterval(waiting)
          waiting = 0
        } else if (view === 'flow' && !$('pop').open && !autoOn() && !miniRun && !document.hidden && offer()) {
          // 글을 넘기던 손이 막 뜬 창의 단추까지 누르지 않게 한다.
          $('inside').style.pointerEvents = 'none'
          setTimeout(() => ($('inside').style.pointerEvents = ''), 700)
        }
      }, 1200)
  }
  const appIcon = '<img class="ks-app" src="./icons/icon-192.png" width="84" height="84" alt="" />'
  const steps = (list) => `<ol class="ks-steps">${list.map(([pic, text]) => `<li>${pic}<p>${text}</p></li>`).join('')}</ol>`
  function offer(again = false) {
    if (!canStick() || (memo().offered && !again)) return false
    jot({ offered: true })
    const z = living(),
      later = () => btn(again ? '닫기' : inside ? '여기서 계속하기' : '붙이지 않기', () => setClose(), 'text wide'),
      whose = z ? `${tell(z, '{아이}네')} 저장` : '저장'
    if (inside) {
      const jump = /KAKAOTALK/i.test(ua) ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(address()) : droid ? chromeLink() : ''
      open(
        `${toBrowser} 옮겨서 하기`,
        `<div class="ks-move" aria-hidden="true">${moving}</div>` +
          `<p>지금 ${inside} 안에서 하고 있어요. 여기서 한 것은 ${inside} 안에만 저장돼서, 나중에 ${toBrowser} 열면 처음부터 시작하게 돼요.</p>` +
          steps([
            [numbers[0], z ? `아래 단추를 누르면 ${whose}을 복사${jump ? `하고 ${toBrowser} 열어요` : '해요'}.` : `아래 단추를 누르면 ${jump ? `${toBrowser} 열어요` : '게임 주소를 복사해요'}.`],
            ...(jump ? [] : [[numbers[1], `${inside}의 <b>⋯</b> 단추에서 ‘${toBrowser} 열기’나 ‘다른 브라우저로 열기’를 눌러요.`]]),
            ...(z ? [[numbers[jump ? 1 : 2], `${browser}에서 열린 첫 화면의 ‘다른 데서 하던 저장 넣기’에 붙여 넣으면 이어져요.`]] : []),
          ]) +
          btn(z ? `저장 복사하고 ${jump ? toBrowser + ' 열기' : '옮기기'}` : jump ? `${toBrowser} 열기` : '주소 복사하기', () => goOut(job, jump, z), 'gold wide') +
          later(),
      )
    } else if (apple) {
      open(
        '홈 화면에 붙여 둘까요?',
        `<div class="ks-top">${appIcon}<p>앱처럼 화면을 넓게 쓰고 인터넷이 끊겨도 할 수 있어요. 사파리에서만 하면 일주일 넘게 안 열었을 때 저장이 지워질 수 있어요.</p></div>` +
          steps([
            ...(z ? [[pics.copy, '홈 화면에 붙인 앱에는 저장이 저절로 따라가지 않아요. 먼저 아래 단추로 저장을 복사하세요.']] : []),
            [pics.share, '사파리의 <b>공유</b> 단추를 눌러요. 안 보이면 <b>⋯</b> 단추를 먼저 누르세요.'],
            [pics.plus, `<b>홈 화면에 추가</b>를 눌러요.${z ? ' 새로 생긴 앱을 열면 복사한 저장을 넣을 수 있어요.' : ''}`],
          ]) +
          (z ? btn(`${whose} 복사하기`, () => takeAlong(job), 'gold wide') : '') +
          later(),
      )
    } else {
      open(
        '홈 화면에 붙여 둘까요?',
        `<div class="ks-top">${appIcon}<p>앱처럼 화면을 넓게 쓰고 인터넷이 끊겨도 할 수 있어요. 지금 하던 데서 그대로 이어져요.</p></div>` +
          (invite
            ? btn('홈 화면에 붙이기', stick, 'gold wide')
            : steps([
                [pics.dots, '브라우저의 <b>⋮</b> 단추나 <b>≡</b> 단추를 눌러요.'],
                [pics.plus, '<b>홈 화면에 추가</b>나 <b>앱 설치</b>를 눌러요.'],
              ])) +
          later(),
      )
    }
    const job = z ? pack() : Promise.resolve(null)
    packed = null
    job.then((v) => (packed = v))
    return true
  }
  async function stick() {
    const now = invite
    invite = null
    setClose()
    try {
      await now.prompt()
    } catch {}
  }
  const address = () => location.origin + location.pathname
  const chromeLink = () => `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`
  async function goOut(job, jump, z) {
    const text = z ? (packed || (await job)).text : address(),
      ok = await copy(text)
    if (!ok && z) return sheet('', '이 화면에서는 저장을 저절로 복사하지 못했어요. ‘파일로 꺼내기’로 옮겨 주세요.')
    if (jump) location.href = jump
    else open(`${toBrowser} 옮겨서 하기`, say(`${z ? '저장을' : '주소를'} 복사했어요. 이제 ${inside}의 ⋯ 단추에서 ‘${toBrowser} 열기’를 누르세요.`) + btn('알겠어요', () => setClose(), 'gold wide'))
  }
  async function takeAlong(job) {
    const { text } = packed || (await job)
    if (!(await copy(text))) return sheet('', '저장을 저절로 복사하지 못했어요. ‘파일로 꺼내기’로 옮겨 주세요.')
    const b = $('inside').querySelector('.ks-steps ~ .gold')
    if (!b) return
    b.textContent = '복사했어요'
    b.classList.replace('gold', 'mint')
    $('inside').querySelector('.ks-steps li:first-child')?.classList.add('done')
  }
  // 아이폰 홈 화면 앱을 처음 열면 사파리의 저장이 따라오지 않아 빈 첫 화면이 나온다. 그때 한 번 묻는다.
  function greet() {
    if (!apple || !asApp() || memo().greeted || view !== 'start' || $('pop').open || !nothing(gather())) return
    jot({ greeted: true })
    open(
      '사파리에서 키우던 아이가 있나요?',
      `<div class="ks-move" aria-hidden="true">${moving}</div>` +
        '<p>사파리에서 하던 저장은 이 앱으로 저절로 넘어오지 않아요. 사파리에서 저장을 복사해 왔으면 붙여 넣고 이어서 하세요.</p>' +
        btn('복사한 저장 붙여 넣기', pasteIn, 'gold wide') +
        btn('파일에서 넣기', () => putIn(), 'wide') +
        btn('처음부터 할게요', () => setClose(), 'text wide'),
    )
  }

  // 이 게임만 홈 화면에 붙인 앱에서는 게임 목록으로 가는 단추가 앱 밖으로 나가 버린다. 시작 주소의 ?app 으로 알아보고 감춘다.
  try {
    if (/[?&]app\b/.test(location.search)) sessionStorage.setItem(appKey, '1')
    if (sessionStorage.getItem(appKey) && asApp()) document.documentElement.classList.add('own-app')
  } catch {}

  // ── 눕힌 휴대폰 ───────────────────────────────────────
  // 창이 떠 있으면 날짜도 놀이의 시계도 자동 플레이도 멈춘다. 그래서 따로 덮지 않고 그 창을 빌려 쓰고, 세우면 있던 것을 돌려놓는다.
  const flat = matchMedia('(orientation: landscape) and (min-width: 480px) and (max-height: 430px) and (pointer: coarse)')
  let laid = null,
    lyingOk = false
  // 글을 쓰는 동안 화면이 납작해지는 것은 자판이 올라와서다.
  const typing = () => !!document.activeElement?.matches?.('input, textarea')
  function tilt() {
    const pop = $('pop'),
      box = $('inside'),
      lying = flat.matches && Math.min(screen.width, screen.height) <= 500 && !lyingOk && !typing()
    if (lying === !!laid) return
    if (lying) {
      const page = document.createElement('div')
      page.className = 'ks-up'
      page.innerHTML = `<div class="ks-turn" aria-hidden="true">${pics.phone}</div><h2>세로로 세워 주세요</h2><p>이 게임은 휴대폰을 세워서 하도록 만들었어요. 세우면 하던 데서 이어져요.</p>${btn('눕힌 채로 하기', () => {
        lyingOk = true
        tilt()
      }, 'text')}`
      laid = { page, open: pop.open, top: pop.scrollTop, nodes: [...box.childNodes] }
      box.replaceChildren(page)
      document.documentElement.classList.add('lying')
      if (!pop.open) pop.showModal()
      miniRun?.clock?.sync?.()
      return flowSync()
    }
    const { page, open, top, nodes } = laid
    laid = null
    document.documentElement.classList.remove('lying')
    // 그사이 다른 창이 떴으면 그대로 둔다.
    if (!page.isConnected) return
    box.replaceChildren(...nodes)
    if (open) pop.scrollTop = top
    else if (pop.open) pop.close()
  }
  addEventListener('load', () => {
    const look = () => setTimeout(tilt, 60)
    flat.addEventListener?.('change', look)
    document.addEventListener('focusout', look)
    // 뒤로 가기나 Esc 로 닫으면 눕힌 채로 하겠다는 뜻이다.
    $('pop').addEventListener('close', () => {
      if (!laid) return
      lyingOk = true
      tilt()
    })
    tilt()
    setTimeout(greet, 900)
  })

  // ── 그림 ──────────────────────────────────────────────
  // 휴대폰에서 찾아야 할 단추는 진짜 단추와 닮아야 알아본다. 그래서 도트가 아니라 선으로 그린다.
  const line = (body) =>
    `<svg class="ks-pic" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
  const pics = {
    share: line('<path d="M17 19h-4a2 2 0 0 0-2 2v17a2 2 0 0 0 2 2h22a2 2 0 0 0 2-2V21a2 2 0 0 0-2-2h-4M24 29V7M17 13l7-7 7 7"/>'),
    plus: line('<rect x="9" y="9" width="30" height="30" rx="7"/><path d="M24 17v14M17 24h14"/>'),
    copy: line('<rect x="8" y="8" width="21" height="25" rx="3"/><path d="M34 16h3a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H22a3 3 0 0 1-3-3v-1"/><path d="M13 16h11M13 22h11"/>'),
    dots: line('<path stroke-width="6" d="M24 11v.1M24 24v.1M24 37v.1"/>'),
    phone: line('<rect x="13" y="4" width="22" height="40" rx="4"/><path d="M21 38h6"/>'),
  }
  const numbers = [1, 2, 3].map((n) => `<i class="ks-num">${n}</i>`)
  // 휴대폰 하나에서 다른 휴대폰으로 집이 건너간다.
  const moving = (() => {
    const box = (x, y, w, h, c) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`
    const hut = (x, y) =>
      box(x + 3, y, 6, 2, '#c9432f') + box(x + 1, y + 2, 10, 2, '#c9432f') + box(x, y + 4, 12, 1, '#994235') + box(x + 1, y + 5, 10, 7, '#fff4d7') + box(x + 5, y + 8, 3, 4, '#765443') + box(x + 2, y + 6, 2, 2, '#ffce72')
    const phone = (x, screen) => box(x, 2, 22, 36, '#2a1b33') + box(x + 2, 5, 18, 28, screen) + box(x + 9, 35, 4, 1, '#a59ab5')
    return (
      '<svg viewBox="0 0 100 40" shape-rendering="crispEdges">' +
      phone(8, '#a9daea') +
      hut(13, 13) +
      phone(70, '#a9daea') +
      box(72, 24, 18, 9, '#8cc06c') +
      box(10, 25, 18, 8, '#8cc06c') +
      '<g class="ks-hut">' +
      hut(75, 12) +
      '</g>' +
      [36, 43, 50].map((x) => box(x, 19, 4, 3, '#c49979')).join('') +
      box(56, 15, 2, 11, '#994235') +
      box(58, 17, 2, 7, '#994235') +
      box(60, 19, 2, 3, '#994235') +
      '</svg>'
    )
  })()

  return { sheet, offer, saved, pack, unpack, mix }
})()
