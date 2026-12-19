import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { launch, skipStory } from '../tests/capture.mjs'

const root = path.resolve(
  process.argv.slice(2).find((arg) => arg !== '--campaign') || 'sites/ghost-slugger/dist'
)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}
const server = createServer(async (req, res) => {
  const raw = req.url?.split('?')[0] || ''
  const pathname = raw.replace(/^\/arcade\//, '/')
  const file = pathname === '/' ? 'index.html' : pathname.slice(1)
  if (!/^(index\.html|assets\/[a-z0-9-]+\.(webp|woff2|js|ttf))$/.test(file)) {
    res.writeHead(404)
    res.end()
    return
  }
  try {
    const payload = await readFile(path.join(root, file))
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)],
      'Cache-Control': file === 'index.html' ? 'no-cache' : 'public, max-age=86400',
      'Content-Length': payload.length,
    })
    res.end(payload)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port + '/'
process.env.GHOST_TEST_URL = url
const { page, browser, errors } = await launch()
try {
  const misses = [],
    contacts = new Set()
  page.on('response', (r) => {
    if (r.status() >= 400) misses.push([r.url(), r.status()])
    contacts.add(r.url())
  })
  page.on('requestfailed', (r) => misses.push([r.url(), r.failure()?.errorText]))
  for (const base of [url, url + 'arcade/']) {
    contacts.clear()
    const response = await page.goto(base)
    assert.equal(response.status(), 200)
    await page.waitForFunction(() => window.__game?.a.hot?.length && !document.querySelector('#boot'), null, {
      timeout: 25000,
    })
    assert.equal(await page.title(), '귀문타자 · 사라진 9회 말')
    assert.equal(await page.evaluate(() => window.__game.a.page), 'title')
    const urls = [...contacts]
    assert.ok(urls.every((s) => s.startsWith(base) || s.startsWith('data:')))
    assert.equal(urls.filter((s) => s.endsWith('.webp')).length, 39)
    assert.equal(urls.filter((s) => /ttf$|woff2$/.test(s)).length, 2)
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await skipStory(page)
    await page.keyboard.down('KeyD')
    await page.keyboard.down('KeyJ')
    await page.waitForFunction(() => __game.a.run?.combo > 0, null, { timeout: 10000 })
    await page.keyboard.up('KeyD')
    await page.keyboard.up('KeyJ')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => __game.a.page === 'pause')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => __game.a.page === 'game')
    console.log('HTTP 200, all assets loaded, title → story → first hit → pause/resume', base)
  }
  assert.deepEqual(misses, [])
  assert.deepEqual(errors, [])
  const phone = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  })
  await phone.goto(url)
  await phone.waitForFunction(() => window.__game?.a.hot?.length, null, { timeout: 25000 })
  const { activate } = await import('../tests/capture.mjs')
  await activate(phone, 0, 'ok', true)
  assert.equal(await phone.evaluate(() => __game.a.page), 'setup')
  await phone.close()
  console.log('Mobile touch launch passed')
  if (process.argv.includes('--campaign')) {
    process.env.GHOST_TEST_URL = url + 'arcade/'
    process.env.QA_NO_CAPTURE = '1'
    await import('../tests/browser.mjs')
  }
} finally {
  await browser.close()
  server.close()
}
