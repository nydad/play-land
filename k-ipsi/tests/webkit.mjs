// 사파리와 같은 엔진(WebKitGTK)으로 게임을 열어 보는 뒷받침과 짧은 시험.
//   node tests/webkit.mjs            휴대폰과 옆으로 돌린 휴대폰과 PC 크기로 몇 화면을 열어 콘솔 오류와 넘친 화면을 찾는다
//   node tests/webkit.mjs --old      iOS 15.8(아이폰 6s, 7 의 마지막)에 없는 기능을 지우고 같은 화면을 연다. --old 15.0 이면 더 지운다
//   node tests/webkit.mjs --shots 폴더
// 우분투라면 webkit2gtk-driver, libwebkit2gtk-4.1-0, xvfb 를 깐 뒤에 돈다. 없으면 건너뛴다.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serve, survey } from './browser.mjs'
import { flaws, ledger } from './kit.mjs'

const driverPath = '/usr/bin/WebKitWebDriver'
const miniBrowser = () => {
  for (const base of ['/usr/lib', '/usr/libexec'])
    for (const mid of existsSync(base) ? ['', ...readdirSync(base).filter((n) => /-linux-gnu$/.test(n))] : [])
      for (const kind of ['webkit2gtk-4.1', 'webkit2gtk-4.0', 'webkitgtk-6.0']) {
        const path = join(base, mid, kind, 'MiniBrowser')
        if (existsSync(path)) return path
      }
  return ''
}
export const missing = () =>
  [[driverPath, existsSync(driverPath)], ['MiniBrowser', !!miniBrowser()], ['Xvfb', existsSync('/usr/bin/Xvfb')]].filter(([, ok]) => !ok).map(([name]) => name)

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
const freePort = () =>
  new Promise((ok) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => ok(port))
    })
  })

// 오래된 iOS 에 없는 것을 지운 소스. 모르는 선택자가 하나라도 있으면 그 규칙이 통째로 버려지는 것까지 똑같이 흉내 낸다.
// 어느 판부터 되는지는 @mdn/browser-compat-data 에서 찾았다. 15.4 에 온 것은 15.0 을 흉내 낼 때만 지운다.
const newer = /subgrid|text-wrap|overflow(-[xy])?: ?clip|overscroll-behavior|container(-type)?:|[\d.]cq[a-z]+\b|scrollbar-(width|gutter|color)|color-mix/,
  first = /[\d.][sdl]v([hwbi]|min|max)\b|accent-color|^\s*(appearance|mask-image)\s*:/
export const oldest = '15.0'
// raw 는 older.js 가 @container 를 바꿔 끼우려고 따로 받아 가는 본문이다. 그것만 남기고 나머지는 똑같이 지운다.
export function older(path, text, version = '15.8', raw = false) {
  const early = version === oldest,
    lost = (line) => newer.test(raw ? line.replace(/[\d.]cqw\b/g, '') : line) || (early && first.test(line))
  if (path.endsWith('.css')) {
    // 받침이 없는 @container 는 덩어리째 없어진다.
    let out = '',
      rest = text.replace(/\/\*[\s\S]*?\*\//g, '')
    for (let i; !raw && (i = rest.indexOf('@container')) >= 0; ) {
      out += rest.slice(0, i)
      let k = rest.indexOf('{', i),
        deep = 1
      while (deep) deep += { '{': 1, '}': -1 }[rest[++k]] || 0
      rest = rest.slice(k + 1)
    }
    return (out + rest)
      .replace(/([^{};]*)\{([^{}]*)\}/g, (all, head, body) => {
        // :is() 와 :where() 안에 있는 것은 그 하나만 버려진다.
        const bare = head.replace(/:(is|where)\((?:[^()]|\([^()]*\))*\)/g, '')
        if (early && /:has\(|:focus-visible|::backdrop/.test(bare)) return ''
        const kept = early ? head.replace(/:has\(/g, ':never(').replace(/:focus-visible/g, ':never') : head,
          lines = body.split(/;(?![^(]*\))/).filter((line) => !lost(line))
        return `${kept}{${lines.join(';')}}`
      })
  }
  if (!/\/$|\.html$/.test(path)) return text
  const wipe = (early) => {
    for (const name of ['toSorted', 'toReversed', 'toSpliced', 'with']) delete Array.prototype[name]
    for (const name of ['DecompressionStream', 'OffscreenCanvas', 'requestIdleCallback']) delete window[name]
    delete Object.groupBy
    delete CanvasRenderingContext2D.prototype.roundRect
    delete Navigator.prototype.userActivation
    const get = window.fetch.bind(window),
      knows = CSS.supports.bind(CSS)
    window.fetch = (from, ...rest) => get(/\.css$/.test(from) ? from + '?raw' : from, ...rest)
    CSS.supports = (...a) => !/container|subgrid|text-wrap/.test(a[0]) && knows(...a)
    if (!early) return
    for (const kind of [Array, String, Float32Array, Uint8ClampedArray, Object.getPrototypeOf(Int8Array)]) delete kind.prototype.at
    for (const name of ['findLast', 'findLastIndex']) delete Array.prototype[name]
    for (const name of ['structuredClone', 'HTMLDialogElement']) delete window[name]
    delete Object.hasOwn
    // 창은 이름만 다른 보통 상자다.
    const make = () => {
      const pop = document.getElementById('pop')
      for (const name of ['open', 'show', 'showModal', 'close', 'returnValue']) pop[name] = undefined
    }
    new MutationObserver((_, eye) => document.getElementById('pop') && (eye.disconnect(), make())).observe(document, { childList: true, subtree: true })
  }
  return text.replace('<head>', () => `<head><script>(${wipe})(${early})</script>`)
}
// 가짜 화면과 드라이버를 띄우고, 창을 여는 함수를 돌려준다.
export async function webkit() {
  const port = await freePort(),
    kids = []
  // 비어 있는 화면 번호는 Xvfb 가 스스로 고르게 하고, 고른 번호를 셋째 통로로 받는다.
  const screen = spawn('/usr/bin/Xvfb', ['-displayfd', '3', '-screen', '0', '1500x1300x24', '-nolisten', 'tcp'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'] })
  kids.push(screen)
  const display = await new Promise((ok, no) => {
    screen.stdio[3].once('data', (d) => ok(':' + String(d).trim()))
    screen.once('exit', () => no(Error('Xvfb 가 뜨지 않았다.')))
  })
  const env = { ...process.env, DISPLAY: display, LIBGL_ALWAYS_SOFTWARE: '1', NO_AT_BRIDGE: '1', GTK_A11Y: 'none' }
  delete env.WAYLAND_DISPLAY
  // 루트로는 웹킷의 샌드박스(bwrap)가 뜨지 않는다. 시험 기계에서 우리 게임만 여는 동안만 끈다.
  if (process.getuid?.() === 0) env.WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS = '1'
  kids.push(spawn(driverPath, [`--port=${port}`], { env, stdio: 'ignore' }))
  const call = async (method, path, body) => {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, { method, body: body && JSON.stringify(body) })
    const { value } = await res.json()
    if (!res.ok) throw Error(`${value?.error || res.status}: ${value?.message || ''}`)
    return value
  }
  for (let i = 0; ; i++)
    try {
      await call('GET', '/status')
      break
    } catch (e) {
      if (i > 50) throw e
      await wait(100)
    }
  const open = []
  // 시험을 도중에 끊어도 가짜 화면과 드라이버가 남지 않게 한다.
  for (const sign of ['SIGINT', 'SIGTERM'])
    process.once(sign, () => {
      for (const kid of kids) kid.kill()
      process.exit(1)
    })
  return {
    async page(width, height, url) {
      const { sessionId, capabilities } = await call('POST', '/session', {
        capabilities: {
          alwaysMatch: { 'webkitgtk:browserOptions': { binary: miniBrowser(), args: ['--automation'] } },
        },
      })
      const at = `/session/${sessionId}`
      open.push(at)
      const evaluate = async (work, ...args) => {
        const code = typeof work === 'function' ? `return (${work})(...arguments)` : `return (${work})`
        return call('POST', at + '/execute/sync', { script: code, args })
      }
      const resize = async (w, h) => {
        let rect = { width: w, height: h }
        for (let i = 0; i < 6; i++) {
          await call('POST', at + '/window/rect', { x: 0, y: 0, ...rect })
          await wait(150)
          const [iw, ih] = await evaluate('[innerWidth, innerHeight]')
          if (iw === w && ih === h) return
          rect = { width: rect.width + w - iw, height: rect.height + h - ih }
        }
      }
      const press = (x, y, ms = 30, type = 'mouse') =>
        call('POST', at + '/actions', {
          actions: [
            {
              type: 'pointer',
              id: type,
              parameters: { pointerType: type },
              actions: [
                { type: 'pointerMove', duration: 0, x: Math.round(x), y: Math.round(y) },
                { type: 'pointerDown', button: 0 },
                { type: 'pause', duration: ms },
                { type: 'pointerUp', button: 0 },
              ],
            },
          ],
        })
      const self = {
        version: capabilities.browserVersion,
        evaluate,
        resize,
        press,
        wait,
        goto: (to) => call('POST', at + '/url', { url: to }),
        shot: async (path) => writeFileSync(path, Buffer.from(await call('GET', at + '/screenshot'), 'base64')),
        type: (text) =>
          call('POST', at + '/actions', {
            actions: [{ type: 'key', id: 'keys', actions: [...text].flatMap((value) => [{ type: 'keyDown', value }, { type: 'keyUp', value }]) }],
          }),
        close: () => call('DELETE', at),
      }
      // 주소 줄이 있는 창은 447px 아래로 줄지 않아 휴대폰 폭이 나오지 않는다. 주소 줄이 없는 창을 눌러서 열고 그리로 옮긴다.
      const first = await call('GET', at + '/window')
      await evaluate((w, h) => {
        document.documentElement.onclick = () => window.open('about:blank', '_blank', `toolbar=no,width=${w},height=${h}`)
      }, width, height)
      await press(100, 100)
      let second = null
      for (let i = 0; i < 30 && !second; i++) {
        await wait(100)
        second = (await call('GET', at + '/window/handles')).find((h) => h !== first)
      }
      if (!second) throw Error('휴대폰 폭으로 줄일 수 있는 창을 열지 못했다.')
      await call('POST', at + '/window', { handle: second })
      await resize(width, height)
      if (url) await self.goto(url)
      return self
    },
    async close() {
      for (const at of open) await call('DELETE', at).catch(() => {})
      for (const kid of kids.reverse()) kid.kill()
    },
  }
}

// 콘솔을 밖에서 엿들을 길이 없어, 오류를 페이지 안에 적어 두게 한다. ResizeObserver 알림은 크로미움도 내는 해롭지 않은 것이다.
const spy = () => {
  const list = (window['시험 귀'] = []),
    say = (kind, e) => list.push(`${kind}: ${e?.message || e} ${String(e?.stack || '').split('\n')[0]}`.slice(0, 240))
  addEventListener(
    'error',
    (e) => {
      if (e.target !== window) list.push('받지 못한 파일: ' + (e.target.src || e.target.href))
      else if (!/ResizeObserver loop/.test(e.message)) say('오류', e.error || e.message)
    },
    true,
  )
  addEventListener('unhandledrejection', (e) => say('놓친 약속', e.reason))
  const loud = console.error
  console.error = (...all) => {
    say('콘솔 오류', all[0])
    loud(...all)
  }
}
// 한 크기로 처음 화면부터 졸업까지 몇 자리를 열어 본다. 이름 짓기와 넘기기와 수첩은 진짜로 누르고, 먼 달은 셈으로 건너뛴다.
async function tour(kit, url, [name, width, height], shots, faults) {
  const p = await kit.page(width, height, url)
  let count = 0
  const look = async (where, ms) => {
    await wait(ms)
    if (shots) await p.shot(join(shots, `${name}-${String(++count).padStart(2, '0')}-${where}.png`))
    const at = `${name} ${where}`,
      seen = await p.evaluate(survey, width)
    for (const e of await p.evaluate(`window['시험 귀'].splice(0)`)) faults.add(e.replaceAll(url, ''), at)
    for (const flaw of flaws(seen.text || '-')) faults.add('화면에 ' + flaw, at)
    if (seen.over > 1) faults.add(`가로로 ${seen.over}px 넘친다. ${seen.push.join(' ')}`, at)
    for (const n of seen.wide) faults.add('화면 밖으로 나간 글이나 단추: ' + n, at)
  }
  // 눈에 보이는 단추를 이름이나 css 로 찾아 그 자리를 누른다.
  const tap = async (css, said = '') => {
    const spot = await p.evaluate(
      (css, said) => {
        const n = [...document.querySelectorAll(css)].find((n) => n.offsetWidth && !n.disabled && n.innerText.trim().startsWith(said))
        if (!n) return null
        n.scrollIntoView({ block: 'nearest' })
        const box = n.getBoundingClientRect()
        return [box.left + box.width / 2, box.top + box.height / 2]
      },
      css,
      said,
    )
    if (spot) await p.press(...spot, 30, 'touch')
    else faults.add(`누를 것이 없다: ${said || css}`, name)
    return !!spot
  }
  await look('처음', 1500)
  const fonts = await p.evaluate(() => [...document.fonts].map((f) => f.status))
  if (fonts.includes('error')) faults.add('도트 글꼴을 열지 못했다', name)
  await tap('button', '처음부터')
  await look('이름 짓기', 1500)
  await tap('.st-label input')
  await p.type('하람')
  for (let i = 0; i < 8 && (await p.evaluate(`view === 'start'`)); i++) {
    await tap('button.st-go, button.gold')
    await look('가족 만들기 ' + (i + 1), 1400)
  }
  const child = await p.evaluate('s?.name')
  if (child !== '하람') faults.add(`이름 칸에 '하람'을 썼는데 아이 이름이 '${child}' 이다`, name)
  // 흐르는 날. 단추와 글을 번갈아 눌러 날짜가 가는지 본다.
  const jump = (month, kind) =>
    p.evaluate(
      (month, kind) => {
        s = fastForward(startFamily({ name: '하람', girl: 1, mom: 1 }, 14), turnOf(month))
        s.papers = []
        s.week = 0
        s.queue = kind ? [{ kind, week: 0 }] : []
        view = 'game'
        render()
      },
      month,
      kind,
    )
  await jump('고1-10')
  await look('흐르는 날', 2500)
  const week = await p.evaluate('s.week')
  for (let i = 0; i < 14 && (await p.evaluate(`view === 'flow' && s.week === ${week}`)); i++) {
    await tap(i % 2 ? '#caption' : '.fl-go')
    await wait(400)
  }
  if (await p.evaluate(`view === 'flow' && s.week === ${week}`)) faults.add('글과 단추를 눌러도 날짜가 가지 않는다', name)
  await jump('고1-10')
  await wait(800)
  if (await tap('nav button', '수첩')) {
    await look('수첩', 600)
    if (!(await p.evaluate(`$('pop').open`))) faults.add('수첩이 열리지 않는다', name)
    await tap('#pop button', '우리 집')
    await look('수첩 우리 집', 900)
    await tap('#pop button', '닫기')
    await wait(200)
    if (await p.evaluate(`$('pop').open`)) faults.add('수첩이 닫히지 않는다', name)
  }
  for (const [month, kind] of [['고1-9', 'season'], ['고1-10', 'story'], ['고3-9', 'apply'], ['고3-11', 'exam'], ['고3-2', 'end']]) {
    if (kind === 'story')
      await p.evaluate(() => {
        s.queue = [{ kind: 'story', id: 'e-midterm', week: s.week, mine: true }]
        if (!storyOf('e-midterm')) s.queue[0].id = [...storyBook().all.keys()].find((id) => id.startsWith('e-'))
        view = 'game'
        render()
      })
    else await jump(month, kind)
    await look(kind, 1600)
  }
  await p.close()
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const after = (flag) => process.argv[process.argv.indexOf(flag) + 1] || '',
    has = (flag) => process.argv.includes(flag),
    lost = missing()
  if (lost.length) {
    console.log(`! 웹킷 시험을 건너뛴다. 없는 것: ${lost.join(', ')}`)
    process.exit(0)
  }
  const version = has('--old') && (after('--old').match(/^15\.\d$/)?.[0] || '15.8'),
    shots = has('--shots') && after('--shots'),
    faults = ledger(),
    server = await serve(undefined, (path, text, raw) => {
      const page = /\/$|\.html$/.test(path) ? text.replace('<head>', () => `<head><script>(${spy})()</script>`) : text
      return version ? older(path, page, version, raw) : page
    }),
    kit = await webkit()
  if (shots) mkdirSync(shots, { recursive: true })
  try {
    // 390x664 는 사파리의 주소 줄이 보일 때 아이폰에 남는 자리다.
    for (const size of [['휴대폰', 390, 664], ...(version ? [] : [['누운 휴대폰', 844, 390], ['PC', 1280, 800]])])
      await tour(kit, server.url, size, shots, faults).catch((e) => faults.add('시험이 끊겼다: ' + e.message, size[0]))
  } finally {
    await kit.close()
    server.close()
  }
  faults.print()
  console.log(`${version ? `iOS ${version} 흉내` : '웹킷'}: ${faults.size ? `고칠 것 ${faults.size}가지` : '통과'}`)
  if (faults.size) process.exitCode = 1
}
