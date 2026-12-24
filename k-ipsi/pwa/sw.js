// 학부모 1회차의 오프라인 저장. 이 게임 폴더(scope ./)만 다룬다.
// 허브의 서비스 워커(../sw.js)와는 맡은 폴더도 저장 이름도 다르다. 허브는 play-land- 로 시작하는 것만 지우고, 여기서는 kipsi- 로 시작하는 것만 지운다.
//   페이지      네트워크 먼저. 4초 안에 답이 없거나 끊겼으면 담아 둔 것을 연다. 그래서 새 판은 늘 바로 열린다
//   해시 붙은 것 담아 둔 것 먼저. 내용이 바뀌면 이름이 바뀌므로 옛것을 줄 일이 없다
//   나머지      네트워크 먼저
// 설치할 때는 첫 화면에 꼭 있어야 하는 CORE 만 받는다. 그림(REST)은 게임이 부르는 차례대로 지나가면서 담고,
// 게임이 다 부른 뒤에 알려 오면 빠진 것을 하나씩 채운다(pwa/open.js). 데이터 절약 모드에서는 채우지 않는다.
'use strict'
// 아래 두 줄은 web.mjs 가 채운다.
const CORE = ['./']
const REST = []
const CACHE = 'kipsi-app-1'
const SCOPE = new URL('./', self.location).href
const hashed = (url) => /-[a-f0-9]{12}\.\w+$/.test(new URL(url).pathname)
const full = (path) => new URL(path, SCOPE).href

// 같은 파일을 페이지와 여기서 함께 부르면 한 번만 받아 나눠 쓴다.
const going = new Map()
function take(url) {
  if (!going.has(url)) {
    const answer = fetch(new Request(url, { cache: hashed(url) ? 'default' : 'no-cache' })),
      stored = answer.then(async (r) => {
        if (!r.ok || r.redirected) throw Error(url + ' ' + r.status)
        const copy = r.clone()
        await (await caches.open(CACHE)).put(url, copy)
      })
    going.set(url, { answer, stored })
    const over = () => going.delete(url)
    stored.then(over, over)
  }
  const { answer, stored } = going.get(url)
  return { answer: answer.then((r) => r.clone()), stored }
}
// 담겨 있지 않으면 담는다. 허브가 같은 파일을 담아 두었으면 그것을 베끼고 다시 받지 않는다.
async function bring(path) {
  const url = full(path),
    cache = await caches.open(CACHE)
  if (hashed(url)) {
    if (await cache.match(url)) return
    const other = await caches.match(url)
    if (other) return cache.put(url, other)
  }
  await take(url).stored
}

self.addEventListener('install', (e) => {
  // 페이지는 맨 나중에 바꾼다. 도중에 끊겨도 담아 둔 페이지가 부르는 파일은 다 있다.
  // 열려 있는 옛 판이 아직 옛 그림을 부를 수 있어서, 옛 일꾼을 밀어내지 않고 창이 다 닫히기를 기다린다.
  e.waitUntil(Promise.all(CORE.filter((path) => path !== './').map(bring)).then(() => bring('./')))
})
self.addEventListener('activate', (e) => e.waitUntil(tidy().catch(() => {}).then(() => self.clients.claim())))
async function tidy() {
  for (const name of await caches.keys()) if (name.startsWith('kipsi-') && name !== CACHE) await caches.delete(name)
  const cache = await caches.open(CACHE),
    listed = new Set([...CORE, ...REST].map(full)),
    // 담아 둔 페이지가 부르는 것은 목록에 없어도 남긴다. 그사이 더 새로운 판이 담겼을 수 있다.
    page = (await (await cache.match(SCOPE))?.text()) || ''
  for (const { url } of await cache.keys())
    if (hashed(url) && !listed.has(url) && !page.includes(url.split('/').pop())) await cache.delete(url)
}

// 게임이 그림을 다 부른 다음에 온다. first 는 게임이 부른 차례다.
self.addEventListener('message', (e) => {
  if (e.data?.kind === 'fill') e.waitUntil(fill(e.data.first || []).catch(() => {}))
})
async function fill(first) {
  const known = new Set(REST),
    cache = await caches.open(CACHE)
  for (const path of new Set([...first.filter((v) => known.has(v)), ...REST])) {
    if (navigator.connection?.saveData) return
    if (!(await cache.match(full(path)))) await bring(path)
  }
}

async function page(e) {
  // 깃허브 페이지는 열 분 동안 옛 페이지를 다시 써도 된다고 한다. 그사이 새 판이 올라왔을 수 있어서 늘 바뀌었는지 묻는다.
  const asked = fetch(SCOPE, { cache: 'no-cache' }),
    kept = () => caches.open(CACHE).then((cache) => cache.match(SCOPE))
  const answer = asked.then(async (r) => {
    // 서버가 잘못됐다고 하거나 다른 데로 보내면(와이파이 로그인 화면) 담아 둔 것을 연다.
    if (!r.ok || r.redirected) return (await kept()) || fetch(e.request)
    e.waitUntil(renew(r.clone()).catch(() => {}))
    return r
  })
  const late = new Promise((ok) => setTimeout(ok, 4000)).then(kept)
  return (await Promise.race([answer.catch(kept), late.then((hit) => hit || answer)])) || answer
}
// 새 페이지는 그것이 부르는 스타일과 스크립트를 다 담은 다음에 담는다.
async function renew(r) {
  const text = await r.clone().text(),
    cache = await caches.open(CACHE)
  if (!text.includes('name="game-version"')) return
  await Promise.all((text.match(/game-[a-f0-9]{12}\.(?:css|js)/g) || []).map(bring))
  await cache.put(SCOPE, r)
}
async function file(e, url) {
  const cache = await caches.open(CACHE),
    hit = await cache.match(url)
  if (hit && hashed(url)) return hit
  if (hashed(url)) {
    const other = await caches.match(url)
    if (other) {
      e.waitUntil(cache.put(url, other.clone()).catch(() => {}))
      return other
    }
  }
  const { answer, stored } = take(url)
  e.waitUntil(stored.catch(() => {}))
  return answer.then(
    (r) => (r.ok ? r : hit || r),
    (error) => {
      if (hit) return hit
      throw error
    },
  )
}
self.addEventListener('fetch', (e) => {
  const { request } = e
  // 범위를 적은 요청은 fresh.js 가 웹에 있는 판을 물어보는 것이다.
  if (request.method !== 'GET' || request.headers.has('range')) return
  const url = new URL(request.url)
  if (!url.href.startsWith(SCOPE) || url.pathname.endsWith('/sw.js')) return
  if (request.mode === 'navigate') {
    const at = url.origin + url.pathname.replace(/index\.html$/, '')
    if (at === SCOPE) e.respondWith(page(e))
  } else e.respondWith(file(e, url.origin + url.pathname))
})
