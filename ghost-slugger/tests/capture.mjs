import { chromium } from 'playwright-core'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'

// Keep menu tests tied to the game's clickable regions at any CSS scale.
export async function activate(page, i, command = 'ok', touch = false) {
  const handle = await page.waitForFunction(
    ([i, command]) => window.__game.a.hot.find((b) => (b.i ?? null) === i && b.command === command),
    [i, command],
    { timeout: 3000 }
  )
  const button = await handle.jsonValue(),
    r = await page.locator('canvas').boundingBox()
  const x = r.x + ((button.x + button.w / 2) * r.width) / 960
  const y = r.y + ((button.y + button.h / 2) * r.height) / 540
  if (touch) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
}

export async function skipStory(page, key = 'Escape') {
  for (let n = 0; n < 6; n++) {
    const scene = await page.evaluate(() => {
      const { a, advance } = window.__game
      if (a.page !== 'story') return false
      for (let i = 0; i < 45 && a.page === 'story' && a.story.elapsed < 0.65; i++) advance()
      return a.page === 'story'
    })
    if (!scene) return
    await page.keyboard.press(key)
  }
  throw Error('Cinematic did not release control')
}

// Place a target in the correct belt lane. All action timing and physics
// still run through the production input and combat code.
export async function setupGrab(page, id = 0) {
  await page.evaluate((id) => {
    const g = __game.a.run
    g.enter(0)
    const p = g.players[id],
      e = g.enemies[0]
    e.x = p.x + 70
    e.y = p.y
    e.cd = 1
  }, id)
}

export async function verifyGrab(page, id = 0) {
  await page.waitForFunction((id) => __game.a.run.players[id].grab?.target?.mode === 'grabbed', id, {
    timeout: 1800,
  })
  await page.waitForFunction(() => __game.a.run.enemies.some((e) => e.flying?.thrown), null, {
    timeout: 2400,
  })
}

export async function launch() {
  fs.mkdirSync('output', { recursive: true })
  const dirs = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'ms-playwright') : ''
  const shell =
    dirs &&
    fs.existsSync(dirs) &&
    fs
      .readdirSync(dirs)
      .filter((f) => f.startsWith('chromium_headless_shell-'))
      .sort()
      .reverse()[0]
  const executablePath =
    process.env.CHROME_PATH ||
    (shell ? path.join(dirs, shell, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe') : undefined)
  const browser = await chromium.launch({ executablePath })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.log('ERROR', e)
    errors.push(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 300))
  })
  const url = process.env.GHOST_TEST_URL || pathToFileURL(path.resolve('release/GhostSlugger.html')).href
  await page.goto(url)
  await page.waitForFunction(() => window.__game && window.__game.a.hot.length, null, { timeout: 8000 })
  const snap = async (s) => {
    await page.waitForTimeout(110)
    if (!process.env.QA_NO_CAPTURE) await page.screenshot({ path: 'output/' + s + '.png' })
  }
  const key = (k) => page.keyboard.press(k)
  return { page, key, browser, errors, snap, url }
}
if (process.argv[1] === path.resolve('tests/capture.mjs')) {
  const { page, key, browser, snap } = await launch()
  await snap('title')
  await key('Enter')
  await snap('setup')
  await key('Enter')
  await snap('story')
  await skipStory(page)
  await snap('intro')
  await page.waitForTimeout(2350)
  await snap('play')
  await key('Escape')
  await snap('pause')
  await key('ArrowDown')
  await key('Enter')
  await snap('help')
  await key('Escape')
  await key('Escape')
  await page.evaluate(() => {
    window.__game.a.run.enter(8)
  })
  await page.waitForTimeout(2400)
  await snap('boss')
  await page.evaluate(() => {
    const g = window.__game.a.run
    g.enter(3)
    g.phase = 'clear'
    g.clearTime = 1.57
  })
  await page.waitForTimeout(130)
  await skipStory(page)
  await snap('pick')
  await browser.close()
}
