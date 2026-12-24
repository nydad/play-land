'use strict'
// 휴대폰 앱(안드로이드, 아이폰)과 게임 사이의 다리. 웹 브라우저에서는 nativeApp.on 이 false 이고 아무 일도 하지 않는다.
// 게임 파일 가운데 older.js 바로 다음, base.js 보다 먼저 부른다. 저장을 건드리는 코드보다 앞서야 한다.
//   nativeApp.on            앱 안에서 돌고 있나
//   nativeApp.keep(file)    그림을 사진첩에 저장한다. 화면에 띄울 한 줄을 돌려준다
//   nativeApp.flush()       기기에 두는 저장 사본을 지금 끝까지 쓴다
// 하는 일: 저장 사본, 뒤로 가기, 보내기와 저장, 앱이 뒤로 갈 때 저장, 앱다운 손맛. 손에 오는 떨림은 thump.js 가 앱의 도구를 바로 부른다.
const nativeApp = (() => {
  const cap = globalThis.Capacitor
  if (!cap?.isNativePlatform?.()) return { on: false, keep: async () => '', flush: async () => {} }
  const { App, Filesystem, Share, Gallery } = cap.Plugins || {},
    droid = cap.getPlatform() === 'android'

  // 홈 화면에 붙인 앱과 같은 것으로 친다. keepsafe.js 가 이것을 보고 ‘홈 화면에 붙이기’를 권하지 않는다.
  Object.defineProperty(navigator, 'standalone', { value: true, configurable: true })
  document.documentElement.classList.add('app')
  // 글자를 길게 눌러도 복사 막대가 뜨지 않고, 끝까지 밀어도 화면이 출렁이지 않게 한다. 이름을 쓰는 칸은 그대로 둔다.
  const look = document.createElement('style')
  look.textContent = `html.app, html.app body { overscroll-behavior: none }
html.app body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent }
html.app :is(input, textarea) { -webkit-user-select: text; user-select: text }`
  document.head.append(look)

  // ── 저장 사본 ─────────────────────────────────────────
  // 게임은 localStorage 에 저장한다. 웹뷰의 localStorage 는 휴대폰 자리가 모자라면 지워질 수 있어서 앱 폴더의 파일로 한 벌 더 둔다.
  //   save/<이름>-<번호>.txt   저장 하나. 바뀐 것만 새 번호로 쓴다
  //   save/index-0, index-1    어느 파일이 살아 있는지 적은 목록. 번갈아 쓴다. 쓰다가 꺼져도 앞의 것이 남는다
  // localStorage 의 kipsi-copy 에는 마지막으로 쓴 번호를 둔다. 파일의 번호가 더 크면 localStorage 쪽을 잃은 것이다.
  const countKey = 'kipsi-copy',
    ours = (k) => /^kipsi-|^k-sound$/.test(k) && k !== countKey && k !== 'kipsi-try',
    plain = { directory: 'DATA', encoding: 'utf8' },
    box = Object.getPrototypeOf(localStorage),
    raw = { set: box.setItem, remove: box.removeItem, clear: box.clear },
    dirty = new Set()
  let list = { n: 0, files: {} },
    spare = [],
    timer = 0,
    job = null,
    mute = false
  const kept = () => Object.keys(localStorage).filter(ours)
  const touched = (k) => {
    if (mute || !ours(k)) return
    dirty.add(k)
    timer ||= setTimeout(flush, 800)
  }
  box.setItem = function (k, v) {
    raw.set.call(this, k, v)
    if (this === localStorage) touched(String(k))
  }
  box.removeItem = function (k) {
    raw.remove.call(this, k)
    if (this === localStorage) touched(String(k))
  }
  box.clear = function () {
    const all = this === localStorage ? kept() : []
    raw.clear.call(this)
    all.forEach(touched)
  }
  const readText = async (path) => (await Filesystem.readFile({ path, ...plain })).data
  const writeText = (path, data) => Filesystem.writeFile({ path, data, recursive: true, ...plain })
  async function newest() {
    const all = []
    for (const i of [0, 1])
      try {
        const v = JSON.parse(await readText(`save/index-${i}.json`))
        if (v.n > 0 && v.files) all.push(v)
      } catch {}
    return all.sort((a, b) => b.n - a.n)
  }
  // 어느 목록에도 없는 파일을 치운다. 쓰다가 앱이 꺼지면 남는다.
  async function tidy() {
    const known = (await newest()).flatMap((v) => Object.values(v.files).map(([name]) => name))
    try {
      const { files } = await Filesystem.readdir({ path: 'save', directory: 'DATA' })
      for (const { name } of files)
        if (!/^index-/.test(name) && !known.includes(name)) await Filesystem.deleteFile({ path: 'save/' + name, directory: 'DATA' })
    } catch {}
  }
  // 앱을 켤 때 한 번. 잃은 저장이 있으면 도로 넣고 화면을 다시 연다. 저장을 다시 쓰지 못하면 다시 열지도 않는다.
  async function restore() {
    const mine = +localStorage.getItem(countKey) || 0
    for (const found of await newest()) {
      if (found.n <= mine) {
        list = found
        break
      }
      const back = new Map()
      try {
        for (const [k, [name, size]] of Object.entries(found.files)) {
          const text = await readText('save/' + name)
          if (text.length !== size) throw Error('덜 쓰인 파일 ' + name)
          back.set(k, text)
        }
        mute = true
        for (const k of kept()) if (!back.has(k)) raw.remove.call(localStorage, k)
        for (const [k, text] of back) raw.set.call(localStorage, k, text)
        raw.set.call(localStorage, countKey, String(found.n))
        location.reload()
        return new Promise(() => {})
      } catch (e) {
        // 가장 새 목록을 못 읽으면 그 앞의 목록을 본다.
        mute = false
        console.warn('저장 사본을 되살리지 못했다', e)
      }
    }
    // 번호는 되돌아가지 않는다.
    list.n = Math.max(list.n, mine)
    await tidy()
    // 앱이 갑자기 꺼져 사본에 못 옮긴 것이 있으면 이번에 옮긴다. 하던 판은 늘 다시 옮긴다.
    for (const k of kept())
      if (k === 'kipsi-diaries-3' || list.files[k]?.[1] !== localStorage.getItem(k).length) touched(k)
  }
  const ready = Filesystem ? restore().catch((e) => console.warn('저장 사본을 살피지 못했다', e)) : Promise.resolve()
  function flush() {
    clearTimeout(timer)
    timer = 0
    return (job ||= pour().finally(() => (job = null)))
  }
  async function pour() {
    await ready
    while (Filesystem && dirty.size && !mute) {
      const now = [...dirty],
        n = list.n + 1,
        files = { ...list.files },
        old = []
      dirty.clear()
      try {
        for (const k of now) {
          const text = localStorage.getItem(k)
          if (files[k]) old.push(files[k][0])
          delete files[k]
          if (text === null) continue
          files[k] = [`${k}-${n}.txt`, text.length]
          await writeText('save/' + files[k][0], text)
        }
        await writeText(`save/index-${n % 2}.json`, JSON.stringify({ n, files }))
      } catch (e) {
        // 자리가 없어서 못 썼다. 다음에 저장할 때 다시 해 본다.
        now.forEach((k) => dirty.add(k))
        return console.warn('저장 사본을 쓰지 못했다', e)
      }
      list = { n, files }
      raw.set.call(localStorage, countKey, String(n))
      // 바로 앞의 목록이 가리키는 파일은 한 번 더 남겨 둔다.
      const gone = spare
      spare = old
      for (const name of gone) await Filesystem.deleteFile({ path: 'save/' + name, directory: 'DATA' }).catch(() => {})
    }
  }

  // ── 뒤로 가기 단추 ────────────────────────────────────
  // 게임 안에서 뒤로 가는 일은 start.js 가 맡는다. 열린 창을 닫거나 제목으로 간다. 제목에서 누르면 끝낼지 묻는다.
  function back() {
    if (history.state?.kipsi) return history.back()
    if (document.getElementById('pop')?.open) return setClose()
    const mid = read('kipsi-diaries-3')
    ask(
      '게임을 끝낼까요?',
      mid && !mid.end ? '하던 데까지 저장해 뒀어요. 다시 켜면 이어서 할 수 있어요.' : '앱을 닫아요.',
      () => flush().finally(() => App.exitApp()),
      '끝내기',
    )
  }
  if (droid) App?.addListener('backButton', back)

  // ── 앱이 뒤로 갈 때 ───────────────────────────────────
  // 소리는 sound.js 가 화면이 가려진 것을 보고 멈춘다.
  const away = () => {
    try {
      if (typeof save === 'function') save()
    } catch (e) {
      console.warn(e)
    }
    flush()
  }
  App?.addListener('pause', away)
  document.addEventListener('visibilitychange', () => document.hidden && away())

  // ── 보내기와 저장 ─────────────────────────────────────
  // 안드로이드 웹뷰에는 navigator.share 가 없다. 게임은 웹에서와 똑같이 부르고, 여기서 휴대폰의 보내기 창을 연다.
  const base64 = (file) =>
    new Promise((done, fail) => {
      const r = new FileReader()
      r.onload = () => done(String(r.result).split(',')[1] || '')
      r.onerror = () => fail(r.error)
      r.readAsDataURL(file)
    })
  const clean = (name) => (name || '학부모1회차').replace(/[\\/:*?"<>|#%\s]+/g, '-')
  async function share({ files = [], title = '학부모 1회차', text, url } = {}) {
    const uris = []
    for (const file of files) {
      const put = await Filesystem.writeFile({ path: 'share/' + clean(file.name), data: await base64(file), directory: 'CACHE', recursive: true })
      uris.push(put.uri)
    }
    try {
      await Share.share({ title, dialogTitle: '어디로 보낼까요?', ...(text ? { text } : {}), ...(url ? { url } : {}), ...(uris.length ? { files: uris } : {}) })
    } catch (e) {
      // 보내기 창을 그냥 닫은 것은 웹과 같은 이름의 오류로 알린다.
      throw /cancel/i.test(e?.message) ? new DOMException('보내기를 그만뒀다', 'AbortError') : e
    }
  }
  if (Share && Filesystem) {
    Object.defineProperty(navigator, 'canShare', { value: (d) => !!(d?.files?.length || d?.text || d?.url), configurable: true })
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    // 지난번에 보내느라 만든 파일은 켤 때 치운다.
    Filesystem.rmdir({ path: 'share', directory: 'CACHE', recursive: true }).catch(() => {})
  }
  async function keep(file) {
    if (Gallery)
      try {
        await Gallery.save({ name: clean(file.name), type: file.type || 'image/png', data: await base64(file) })
        return '사진첩의 ‘학부모 1회차’ 앨범에 저장했어요.'
      } catch (e) {
        console.warn('사진첩에 바로 넣지 못했다', e)
      }
    // 아이폰과 안드로이드 9 까지는 보내기 창에서 저장할 곳을 고른다.
    try {
      await share({ files: [file] })
      return '열린 창에서 고른 곳에 저장했어요.'
    } catch (e) {
      return e?.name === 'AbortError' ? '저장하지 않았어요.' : '저장하지 못했어요. 화면을 캡처해 주세요.'
    }
  }
  // 웹뷰는 <a download> 를 눌러도 아무 일이 없다. 게임이 파일을 내려받으려 하면 대신 저장한다.
  const held = new Map(),
    { createObjectURL, revokeObjectURL } = URL
  URL.createObjectURL = (v) => {
    const at = createObjectURL.call(URL, v)
    held.set(at, v)
    return at
  }
  URL.revokeObjectURL = (at) => {
    held.delete(at)
    revokeObjectURL.call(URL, at)
  }
  document.addEventListener(
    'click',
    (e) => {
      const a = e.target.closest?.('a[download]'),
        v = a && held.get(a.href)
      if (!v) return
      e.preventDefault()
      const file = new File([v], a.download || v.name, { type: v.type })
      if (/^image\//.test(v.type)) keep(file)
      else share({ files: [file] }).catch(() => {})
    },
    true,
  )
  return { on: true, keep, flush, ready }
})()
