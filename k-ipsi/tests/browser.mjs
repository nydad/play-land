// 화면 시험들이 함께 쓰는 뒷받침. 게임 폴더를 임시 서버로 띄우고, 화면에서 벌어지는 잘못을 모으고, 사람처럼 단추를 누른다.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, resolve, sep } from 'node:path'
import { root } from '../web.mjs'
import { flaws, ledger, stop } from './kit.mjs'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}
// 폴더 하나를 빈 포트에 띄운다. index.html 이 부르는데 아직 없는 파일은 빈 파일로 대신하고 이름을 적어 둔다.
// change(길, 본문, ?raw 로 불렀나) 를 주면 글 파일을 내보내기 전에 그 함수를 거친다. 오래된 브라우저를 흉내 낼 때 쓴다.
export async function serve(folder = root, change = null) {
  const dir = resolve(folder),
    blanks = new Set()
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname),
      file = resolve(dir, '.' + (path.endsWith('/') ? path + 'index.html' : path))
    const send = (code, body = '') => {
      res.writeHead(code, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' })
      res.end(body)
    }
    if (!file.startsWith(dir + sep)) return send(403)
    if (existsSync(file)) {
      const text = change && /\.(html|css|js)$/.test(file)
      return send(200, text ? change(path, readFileSync(file, 'utf8'), req.url.endsWith('?raw')) : readFileSync(file))
    }
    if (path === '/favicon.ico') return send(204)
    if (!/^\/[\w-]+\.(js|css)$/.test(path)) return send(404)
    blanks.add(path.slice(1))
    send(200)
  })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  return { url: `http://127.0.0.1:${server.address().port}/`, blanks, close: () => server.close() }
}
function playwright() {
  for (const from of [root, resolve(root, '../hub'), resolve(root, '..')])
    try {
      return createRequire(join(from, 'x.js'))('playwright')
    } catch {}
  stop('playwright 를 찾지 못했다. hub 폴더에서 npm ci 를 한 뒤 다시 돌린다.')
}
export const launch = () => playwright().chromium.launch()

// 휴대폰은 주소창과 아래 단추 줄이 자리를 차지하고 남은 크기로 본다. 390x844 로만 보면 진짜 사파리에서 가려지는 것을 놓친다.
export const sizes = { PC: { width: 1280, height: 800 }, 휴대폰: { width: 390, height: 664 } }
// 따로 부를 때만 보는 크기. 낮은 노트북, 큰 모니터, 가장 작은 휴대폰, 안드로이드 크롬, 홈 화면에 붙여 주소창이 없는 휴대폰.
export const others = {
  낮은PC: { width: 1366, height: 680 },
  큰PC: { width: 1920, height: 1080 },
  작은휴대폰: { width: 360, height: 560 },
  안드로이드휴대폰: { width: 412, height: 780 },
  홈화면휴대폰: { width: 390, height: 844 },
}
// 한 창에서 벌어지는 일을 지켜본다. faults 는 고쳐야 할 것, hints 는 눈으로 확인해 볼 것이다.
export async function watch(browser, name, { shots = '', kind = name } = {}) {
  const size = sizes[kind] || others[kind],
    phone = kind.endsWith('휴대폰'),
    context = await browser.newContext({ viewport: size, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone }),
    page = await context.newPage()
  const faults = ledger(),
    hints = ledger()
  let where = '처음',
    count = 0
  const wrong = (what) => faults.add(what, where)
  const short = (text) => text.replaceAll(/https?:\/\/[^/\s]+\//g, '')
  page.on('pageerror', (e) => wrong('오류: ' + short(String(e.stack || e).split('\n').slice(0, 2).join(' '))))
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) wrong('콘솔 오류: ' + short(m.text()).slice(0, 200))
  })
  page.on('response', (r) => r.status() >= 400 && wrong(`받지 못한 파일: ${new URL(r.url()).pathname} (${r.status()})`))
  page.on('requestfailed', (r) => {
    if (r.failure()?.errorText !== 'net::ERR_ABORTED') wrong(`받지 못한 파일: ${short(r.url())} ${r.failure()?.errorText}`)
  })
  if (shots) mkdirSync(shots, { recursive: true })
  const shoot = async (label) => {
    if (!shots) return
    const file = `${name.replace(/ /g, '-')}-${String(++count).padStart(2, '0')}-${label.replace(/[^\w가-힣]+/g, '-')}.png`
    await page.screenshot({ path: join(shots, file) })
  }
  // 지금 화면의 글과 자리를 살핀다. 날아드는 중인 종이까지 잘못으로 세지 않게, 넘친 것은 움직임이 끝난 뒤에 한 번 더 본다.
  async function inspect() {
    const first = await page.evaluate(survey, size.width)
    for (const flaw of flaws(first.text || '-')) wrong('화면에 ' + flaw)
    if (phone) for (const b of first.small) hints.add('손가락으로 누르기에 작은 단추 ' + b, where)
    for (const b of first.cut) hints.add('글이 잘린 단추 ' + b, where)
    for (const b of first.under) wrong('옆 글자가 덮은 이름 ' + b)
    if (!first.wide.length && first.over <= 1) return
    await page.waitForTimeout(450)
    // waitForFunction 은 페이지 안에서 eval 을 써서 웹 빌드의 보안 정책에 걸린다. 밖에서 거듭 물어본다.
    const moving = () => document.getAnimations().some((a) => a.playState === 'running' && a.effect.getComputedTiming().endTime < 5000)
    for (let i = 0; i < 40 && (await page.evaluate(moving).catch(() => false)); i++) await page.waitForTimeout(100)
    const second = await page.evaluate(survey, size.width)
    const by = `밀고 나간 것: ${(first.push.length ? first : second).push.join(' ') || '알 수 없다'}`
    // 휴대폰은 무언가 잠깐만 밖으로 나가도 그것까지 보이게 페이지 전체를 줄이고, 다음 화면까지 그대로 둔다.
    if (second.inner > size.width + 1) wrong(`화면이 통째로 작아졌다. ${size.width}px 화면에 ${second.inner}px 을 욱여넣었다. ${by}`)
    else if (second.over > 1) wrong(`${size.width}px 에서 가로로 ${second.over}px 넘친다. ${by}`)
    for (const n of second.wide.filter((v) => first.wide.includes(v))) wrong(`${size.width}px 밖으로 나간 글이나 단추: ${n}`)
  }
  return {
    name,
    size,
    page,
    context,
    faults,
    hints,
    shoot,
    inspect,
    wrong,
    tap: (x, y) => (phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)),
    // 누르고 있어야 하는 단추. 손가락은 브라우저의 터치 신호로 흉내 낸다.
    async hold(x, y, ms) {
      if (!phone) {
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.waitForTimeout(ms)
        return page.mouse.up()
      }
      const finger = await context.newCDPSession(page)
      await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await page.waitForTimeout(ms)
      await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await finger.detach()
    },
    at: (text) => (where = `${name} ${text}`),
    hint: (what, more = '') => hints.add(what, where + more),
  }
}
// 페이지 안에서 도는 함수라 바깥 이름을 쓰지 않는다. 눈에 보이는 글, 가로로 넘친 폭, 화면 밖으로 나간 것, 작거나 글이 잘린 단추를 모은다.
export function survey(width) {
  const shown = (n) => {
    const box = n.getBoundingClientRect(),
      look = getComputedStyle(n)
    return box.width > 1 && box.height > 1 && look.visibility !== 'hidden' && +look.opacity > 0.05
  }
  // 옆으로 밀어 보는 칸이나 끝을 … 로 줄인 칸 안에서는 화면 밖에 있어도 보이지 않으니 괜찮다.
  const slides = (n) => {
    for (let p = n.parentElement; p && p !== document.body; p = p.parentElement)
      if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX) && p.getBoundingClientRect().right <= width + 2) return true
    return false
  }
  const tag = (n) => {
    const words = (n.innerText || n.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 24),
      first = typeof n.className === 'string' && n.className.trim().split(/\s+/)[0]
    return `${n.tagName.toLowerCase()}${first ? '.' + first : ''} '${words}'`
  }
  const own = (n) => [...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim())
  const seen = [...document.body.querySelectorAll('button, p, b, span, small, h1, h2, li, q')].filter(
    (n) => (n.tagName === 'BUTTON' || own(n)) && !n.closest('[aria-hidden="true"]') && shown(n),
  )
  const wide = seen.filter((n) => {
    const box = n.getBoundingClientRect()
    return (box.right > width + 2 || box.left < -2) && !slides(n)
  })
  const buttons = seen.filter((n) => n.tagName === 'BUTTON'),
        // 뒤집히는 중인 칸은 잠깐 납작해 보이므로 놓인 자리의 높이로 잰다.
    small = buttons.filter((n) => Math.max(n.offsetHeight, n.getBoundingClientRect().height) < 40),
    cut = buttons.filter((n) => n.scrollWidth > n.clientWidth + 2 && getComputedStyle(n).overflowX === 'hidden')
  // 숫자 칸의 이름이 제 자리보다 길면 옆 숫자와 겹쳐 찍힌다.
  const under = seen.filter((n) => n.matches('[class*="-cap"]') && getComputedStyle(n).whiteSpace === 'nowrap' && n.clientWidth && n.scrollWidth > n.clientWidth + 1)
  // 부모는 안에 있는데 혼자 밖으로 나간 것이 화면을 옆으로 민다.
  const spill = () => document.documentElement.scrollWidth - width,
    over = spill(),
    out = (n) => n.getBoundingClientRect().right > width + 1
  const push = over > 1 ? [...document.body.querySelectorAll('*')].filter((n) => out(n) && !out(n.parentElement) && !slides(n)) : []
  // 테두리 안에서는 안 보이는 것(덧그린 장식, 돌려 놓은 종이)이 밀 때도 있다. 하나씩 감춰 보며 안쪽으로 들어간다.
  if (over > 1 && !push.length) {
    const eases = (n) => {
      const was = n.style.display
      n.style.display = 'none'
      const less = spill() <= 1
      n.style.display = was
      return less
    }
    let at = document.body
    for (let next = at; next; next = [...at.children].find(eases)) at = next
    if (at !== document.body) push.push(at)
  }
  return {
    text: document.body.innerText,
    inner: innerWidth,
    over,
    push: push.slice(0, 4).map(tag),
    wide: wide.slice(0, 5).map(tag),
    small: small.map((n) => `${tag(n)} 높이 ${Math.round(n.getBoundingClientRect().height)}px`),
    cut: cut.map(tag),
    under: under.slice(0, 4).map(tag),
  }
}

// 페이지의 시계. 새 집의 번호는 시계에서 오므로 같은 집을 다시 불러낼 수 있게 날짜를 세워 두고,
// 재촉하면 기다리는 시간과 놀이의 제한 시간이 여덟 배로 빨리 간다. 셈과 순서는 그대로다.
export function clockwork(seed) {
  const now = performance.now.bind(performance)
  let k = 1,
    base = 0,
    since = 0
  Date.now = () => 1772323200000 + seed
  performance.now = () => base + (now() - since) * k
  for (const name of ['setTimeout', 'setInterval']) {
    const real = window[name].bind(window)
    window[name] = (work, ms = 0, ...rest) => real(work, ms / k, ...rest)
  }
  // 게임의 이름과 겹치지 않게 window 에만 달아 둔다.
  window['시험 시계'] = (n) => {
    base = performance.now()
    since = now()
    k = n
  }
}
export const hurry = (page, times = 8) => page.evaluate((n) => window['시험 시계'](n), times)

// 게임 규칙을 모르는 사람처럼 눈에 보이는 단추만 보고 누른다. 이것저것 눌러 보다가 앞으로 가는 단추를 누른다.
const onward = /^(다음|계속|이대로|이렇게|시작|확인|끝|좋아)|보낸다|할게요|시작하기|끼우기|정했어/
const leave = /^(◀|바뀌는 것 모두|큰 것 둘만|고르러 내려가기|아래에 더|뒤로|처음으로|처음 화면|수첩|메뉴|하는 법|소리|아래로|닫기|접기|멈춤|계속 가기|넘기기|눌러서|천천히|보통|빠르게|아주 빠르게|끼어들기|시간표 바꾸기|그냥 시작|오늘은 여기까지)/
export function player(w, seed = 7) {
  const { page } = w
  let x = seed
  const dice = () => (x = (x * 16807) % 2147483647) / 2147483647
  const tried = new Map(),
    blocked = new Map()
  let steps = 0
  // 지금 누를 수 있는 단추들. 창이 떠 있으면 그 안의 것만 보고, 이야기가 나올 때는 옆에 붙은 가족 판을 뺀다.
  const buttons = () =>
    page.evaluate(() => {
      const pop = document.querySelector('dialog[open]'),
        away = 'header, footer' + (view === 'story' || view === 'flow' ? ', #paper' : '')
      return [...document.querySelectorAll('button')].flatMap((n, i) => {
        n.dataset.try = i
        const box = n.getBoundingClientRect(),
          look = getComputedStyle(n)
        if (n.disabled || n.getAttribute('aria-disabled') === 'true' || (pop ? !pop.contains(n) : n.closest(away))) return []
        if (box.width < 2 || box.height < 2 || look.visibility === 'hidden' || look.pointerEvents === 'none') return []
        return {
          i,
          text: (n.innerText || n.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim(),
          big: /\b(gold|primary|wide)\b|-(pick|card|main|next|go)\b/.test(n.className),
          main: /\b(gold|primary)\b|-(main|next|go)\b/.test(n.className),
          below: Math.round(box.bottom - innerHeight),
          inside: !!pop,
          hold: n.hasAttribute('data-hold') || /누르고 있으면/.test(n.innerText),
        }
      })
    })
  const choices = async () => (await buttons()).filter((b) => !leave.test(b.text))
  return {
    buttons,
    choices,
    forget() {
      tried.clear()
      blocked.clear()
      steps = 0
    },
    // 이름이 똑같은 단추를 바로 누른다. 흐르는 화면은 금방 바뀌므로 기다리지 않는다.
    // css 를 주면 그 가운데 nth 번째를 이름에 상관없이 누른다. 없으면 false, 꺼져 있으면 null.
    async tapOn(name, css = 'button', nth = 0) {
      const spot = await page.evaluate(([name, css, nth]) => {
        const said = (n) => n.innerText.trim() || n.getAttribute('aria-label')
        const n = [...document.querySelectorAll(css)].filter((n) => n.offsetWidth && (!name || said(n) === name))[nth]
        if (!n || n.disabled) return n ? null : false
        n.scrollIntoView({ block: 'nearest', behavior: 'instant' })
        const box = n.getBoundingClientRect()
        return [box.left + box.width / 2, box.top + box.height / 2]
      }, [name, css, nth])
      if (spot) await w.tap(...spot)
      return spot && true
    },
    // 단추가 아직 없을 때 글이 있는 자리를 눌러 재촉한다.
    async hurry() {
      const spot = await page.evaluate(() => {
        const box = ['caption', 'paper', 'stage']
          .map((id) => document.getElementById(id)?.getBoundingClientRect())
          .find((b) => b?.height > 20 && b.top < innerHeight - 20 && b.bottom > 20)
        if (!box) return null
        const top = Math.max(4, box.top)
        return [box.left + box.width / 2, top + (Math.min(box.bottom, innerHeight) - top) / 2]
      })
      if (spot) await w.tap(...spot)
      await page.waitForTimeout(90)
    },
    // 하나를 골라 누르고, 누른 단추의 글을 돌려준다. 누를 것이 없으면 null.
    async press(prefer = null) {
      // 휴대폰에서 펼쳐진 가족 판은 단추를 가린다. 사람처럼 먼저 접는다.
      if (await this.tapOn('', '.fp-strip[aria-expanded="true"]')) await page.waitForTimeout(350)
      const all = await buttons(),
        list = all.filter((b) => !leave.test(b.text)),
        liked = prefer ? list.filter((b) => prefer.test(b.text)) : []
      // 더 고를 것이 없는 창은 닫고 나온다.
      const pool = (liked.length ? liked : list.length ? list : all.filter((b) => b.inside)).map((b) => ({
        ...b,
        weight: ((b.big ? 5 : 1) + (onward.test(b.text) || b.main ? steps * 8 : 0)) / (1 + 3 * (tried.get(b.text) || 0)),
      }))
      if (!pool.length) return null
      steps++
      let at = dice() * pool.reduce((n, b) => n + b.weight, 0)
      const pick = pool.find((b) => (at -= b.weight) <= 0) || pool.at(-1)
      tried.set(pick.text, (tried.get(pick.text) || 0) + 1)
      // 사람처럼 화면을 밀어 그 자리를 진짜로 누른다.
      const spot = await page.evaluate((i) => {
        const n = document.querySelector(`[data-try="${i}"]`)
        if (!n) return null
        const now = n.getBoundingClientRect()
        if (now.top < 60 || now.bottom > innerHeight * 0.8) n.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
        const box = n.getBoundingClientRect(),
          at = [box.left + box.width / 2, box.top + box.height / 2],
          top = document.elementFromPoint(...at),
          free = !top || n.contains(top) || top.contains(n)
        const other = top?.closest?.('button')
        return {
          at,
          cover: free ? '' : top.tagName.toLowerCase() + '.' + (top.getAttribute('class') || '').split(' ')[0],
          crowd: !!other && other.className === n.className && getComputedStyle(n).position === 'absolute',
          sheet: !!top?.closest('.yr-deal[data-open]') && !n.closest('.yr-deal'),
        }
      }, pick.i)
      if (!spot) return pick.text
      // 휴대폰에서 올라온 계약서가 동네를 덮고 있으면 사람처럼 접고 나서 다른 동네를 누른다.
      if (spot.sheet && (await this.tapOn('', '.yr-close'))) {
        steps--
        await page.waitForTimeout(300)
        return pick.text
      }
      // 화면이 바뀔 때 잠깐 덮였다 걷히는 막은 사람도 기다렸다 누른다. 3초가 지나도 덮여 있으면 누를 수 없는 단추다.
      if (spot.cover) {
        if (!blocked.has(pick.text)) blocked.set(pick.text, Date.now())
        // 떼 지어 걸어 나오는 아이들처럼 저희끼리 겹치는 것은 놀이의 일부다.
        if (spot.crowd) {
          await w.tap(...spot.at)
          await page.waitForTimeout(120)
          return pick.text
        }
        if (Date.now() - blocked.get(pick.text) < 3000) {
          steps--
          await page.waitForTimeout(120)
          return pick.text
        }
        w.wrong(`${spot.cover} 가 덮고 있어 누를 수 없는 단추 '${pick.text.slice(0, 24)}'`)
        await w.shoot('덮인-단추')
        await page.evaluate((i) => document.querySelector(`[data-try="${i}"]`)?.click(), pick.i)
        return pick.text
      }
      blocked.delete(pick.text)
      await (pick.hold ? w.hold(...spot.at, 700) : w.tap(...spot.at))
      return pick.text
    },
  }
}
