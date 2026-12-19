// Render the real offline game at a deterministic 60 Hz, retaining alternate
// frames for the movie. Web Audio schedules the original soundtrack and hits
// against the same presentation clock in an OfflineAudioContext.
import path from 'node:path'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import { bot } from '../tests/sim.mjs'
import { chaseBot } from '../src/chase.js'

const tmp = 'output/preview'
// --check runs the cut list and verifies coverage without writing a movie.
const check = process.argv.includes('--check')
fs.mkdirSync(tmp, { recursive: true })
const source = tmp + '/game.html'
if (!process.argv.includes('--snapshot') || !fs.existsSync(source))
  fs.copyFileSync('release/GhostSlugger.html', source)
const dir = process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'ms-playwright')
const shell =
  dir &&
  fs.existsSync(dir) &&
  fs
    .readdirSync(dir)
    .filter((s) => s.startsWith('chromium_headless_shell-'))
    .sort()
    .at(-1)
const executablePath =
  process.env.CHROME_PATH ||
  (shell ? path.join(dir, shell, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe') : undefined)
const browser = await chromium.launch({ executablePath })
const video = check
  ? null
  : spawn(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '30',
        '-c:v',
        'mjpeg',
        '-i',
        'pipe:0',
        '-vf',
        'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-color_range',
        'tv',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-c:v',
        'libx264',
        '-threads',
        '4',
        '-preset',
        'veryfast',
        '-crf',
        '18',
        '-maxrate',
        '3450k',
        '-bufsize',
        '6M',
        '-pix_fmt',
        'yuv420p',
        '-an',
        tmp + '/frames.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true }
    )
const done = video && once(video, 'exit')
let count = 0
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('console', (m) => console.log(m.text().slice(0, 240)))
  page.on('pageerror', (e) => console.error(e))
  await page.exposeFunction('writeFrames', async (batch) => {
    const images = batch.map((raw) => Buffer.from(raw, 'base64'))
    for (const image of images) {
      if (count % 15 === 0)
        fs.writeFileSync(tmp + '/shot-' + String(count / 15).padStart(3, '0') + '.jpg', image)
      count++
    }
    if (!video.stdin.write(Buffer.concat(images))) await once(video.stdin, 'drain')
  })
  await page.addInitScript(() => {
    window.requestAnimationFrame = (cb) => {
      window.renderMovie = cb
      return 1
    }
    window.clockTime = 0
    window.AudioContext = class {
      constructor() {
        const ctx = (window.offline = new OfflineAudioContext(2, 74 * 48000, 48000))
        return new Proxy(ctx, {
          get(target, key) {
            if (key === 'currentTime') return window.clockTime
            if (key === 'state') return 'running'
            const prop = target[key]
            return typeof prop === 'function' ? prop.bind(target) : prop
          },
        })
      }
    }
  })
  await page.goto(process.env.GHOST_TEST_URL || pathToFileURL(path.resolve(source)).href)
  await page.waitForFunction(() => window.__game && window.renderMovie, null, { polling: 50, timeout: 10000 })
  const audio = await page.evaluate(
    async ({ brain, chase, check }) => {
      const chaseBot = Function('return (' + chase + ')')()
      const bot = Function('chaseBot', 'return (' + brain + ')')(chaseBot)
      const { a, advance } = __game,
        canvas = document.querySelector('canvas')
      canvas.width = 1280
      canvas.height = 720
      const fire = (code, on) =>
        dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, cancelable: true }))
      const tap = (k) => {
        fire(k, true)
        fire(k, false)
      }
      const rng = Math.random
      const start = () => {
        Math.random = () => 1 / 4294967296
        tap('Enter')
        Math.random = rng
      }
      const skipScenes = () => {
        for (let j = 0; j < 6 && a.page === 'story'; j++) {
          for (let k = 0; k < 45 && a.page === 'story' && a.story.elapsed < 0.65; k++) advance()
          if (a.page === 'story') tap('Escape')
        }
        if (a.page === 'story') throw Error('Stuck at a cinematic')
      }
      const held = new Set()
      const keys = [
        ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyL', 'KeyI', 'KeyK', 'KeyU'],
        [
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
          'Comma',
          'Slash',
          'Semicolon',
          'Period',
          'Numpad4',
        ],
      ]
      const release = () => {
        for (const key of held) fire(key, false)
        held.clear()
      }
      let step = 0,
        batch = []
      let opening = true
      const shown = new Set()
      function play() {
        if (a.page === 'game') {
          const g = a.run
          for (const p of g.players) {
            let i = g.transit ? {} : g.go ? g.nav : bot(g, p, 2)
            if (opening && !p.id) {
              const opponent = g.enemies[0]
              if (p.grab?.phase === 'throw' || opponent?.flying?.thrown) opening = false
              else if (p.grab) i = { x: 1, attack: p.grab.phase === 'hold' && p.grab.t > 0.12 }
              else if (opponent) i = { x: 1, grab: opponent.x - p.x < 155 }
            }
            if (g.phase === 'bonus') {
              const b = g.derby
              i = b.kind === 'chase' ? chaseBot(g, p) : { attack: b.flight && b.ball.x < 309 && !b.swing }
            }
            const buttons = [
              i.x < 0,
              i.x > 0,
              i.y < 0,
              i.y > 0,
              i.attack || i.pressed,
              i.dodge,
              i.special,
              i.jump,
              i.grab,
            ]
            keys[p.id].forEach((key, n) => {
              if (!!buttons[n] === held.has(key)) return
              if (buttons[n]) held.add(key)
              else held.delete(key)
              fire(key, !!buttons[n])
            })
          }
        } else release()
        advance()
      }
      function fast(match, max = 9000) {
        a.data.mute = true
        for (let j = 0; j < max && !match(); j++) {
          if (a.page === 'story') {
            skipScenes()
            continue
          }
          if (a.page !== 'game') break
          play()
        }
        a.data.mute = false
        if (!match())
          throw Error('Could not reach ' + match + ': ' + [a.page, a.run.stage, a.run.phase, a.run.wave])
        release()
      }
      async function clip(name, frames, at = () => {}) {
        console.log(name, step / 60, a.page, a.run?.stage, a.run?.phase)
        for (let n = 0; n < frames; n++) {
          window.clockTime = step / 60
          at(n)
          play()
          window.clockTime = (step + 1) / 60
          play()
          const g = a.run
          if (a.page === 'story') shown.add('story')
          if (a.page === 'map') shown.add('map')
          if (a.page === 'route') shown.add('fork')
          if (a.page === 'pick') shown.add('charm')
          if (a.page === 'game') {
            if (g.players[0].grab?.phase === 'hold') shown.add('lift')
            if (g.enemies.some((e) => e.flying?.thrown)) shown.add('throw')
            if (g.transit && g.stage === 0) shown.add('door')
            if (g.stage === 0 && g.interior && g.wave === 2 && !g.transit && !g.go) shown.add('indoor')
            if (g.stage === 0 && g.west && g.go && g.nav?.x < 0) shown.add('west')
            if (g.warden?.hp && !g.warden.entry) shown.add('warden-' + g.stage)
            if (g.players.some((p) => p.ult > 0.1)) shown.add('tiger')
            if (g.boss && g.enemies.some((e) => e.mode === 'wind')) shown.add('boss')
            if (g.daily && g.players.length === 1) shown.add('daily')
            if (g.derby?.kind === 'chase') {
              if (g.derby.riders.some((r) => r.burst > 0)) shown.add('bike')
              if (g.derby.effects.some((f) => f.kind === 'hit')) shown.add('drone')
            } else if (g.derby?.hits) shown.add('derby')
            if (g.road?.events.length) shown.add('hazard')
          }
          // Only the game clock above advances. The original frame callback
          // still does its normal music scheduling, input polling and drawing.
          if (!check || n % 15 === 0) window.renderMovie(1000)
          if (!check) batch.push(canvas.toDataURL('image/jpeg', 0.94).split(',')[1])
          step += 2
          if (batch.length === 5) {
            await window.writeFrames(batch)
            batch = []
          }
        }
      }
      tap('ShiftLeft')
      await clip('Title', 66)
      tap('Enter')
      await clip('Ready', 32)
      start()
      if (a.page !== 'story') throw Error('The release build is missing the prologue')
      await clip('Opening scene', 120, (n) => {
        if (n === 60) tap('KeyJ')
      })
      skipScenes()
      await clip('Grab, throw and enter the market', 198)
      if (!shown.has('door')) {
        fast(() => a.run.go)
        await clip('Market doorway', 90)
      }
      if (!shown.has('tiger')) fast(() => a.run.players[0].ult > 0 || (a.run.go && a.run.wave === 2))
      await clip('Inside the market', 54)
      if (!shown.has('west')) {
        fast(() => a.run.go && a.run.wave === 2)
        await clip('West exit', 75)
      }
      const wardenReady = () => a.run.warden?.hp > 0 && !a.run.warden.entry
      fast(wardenReady)
      await clip('Market warden', 90)
      fast(() => a.page === 'pick')
      await clip('Three charms', 62, (n) => {
        if (n === 17) tap('ArrowRight')
        if (n === 41) tap('ArrowLeft')
      })
      tap('Enter')
      await clip('Risk and reward', 48, (n) => {
        if (n === 17) tap('ArrowRight')
      })
      tap('Enter')
      skipScenes()
      fast(() => a.run.road?.events.length)
      await clip('Rooftop crossfire', 84)
      fast(() => a.page === 'pick')
      tap('Digit1')
      skipScenes()
      await clip('Stadium boss', 105)
      fast(() => a.run.derby?.kind === 'chase' && a.run.derby.t > 4.64)
      await clip('Han River bike chase', 171)
      // Jump to a daily exhibition via the same title and setup commands.
      release()
      a.data.mute = true
      tap('Escape')
      tap('ArrowUp')
      tap('Enter')
      tap('ArrowDown')
      tap('Enter')
      tap('ArrowDown')
      tap('Enter')
      start()
      skipScenes()
      a.data.mute = false
      if (!a.run?.daily || a.run.players.length !== 1) throw Error('Daily input failed')
      // Exhibition cuts change only the start arena. Enemies, damage, items,
      // timing, camera and all actions are still handled by the game.
      a.run.enter(3)
      fast(wardenReady)
      await clip('Station warden', 99)
      release()
      a.run.enter(4, true)
      tap('KeyG')
      await clip('Seoul mission map', 50)
      tap('KeyG')
      if (a.page !== 'game') throw Error('Could not return from the map')
      fast(() => a.run.elapsed > 1.2)
      await clip('Daily on the pier', 99)
      release()
      a.run.enter(5)
      await clip('Moonlit pavilion', 95)
      release()
      a.run.beginDerby()
      fast(() => a.run.phase === 'bonus' && a.run.derby.t > 1.72)
      await clip('Home run', 90)
      release()
      a.run.enter(6)
      fast(wardenReady)
      await clip('Skyline warden', 102)
      release()
      a.run.enter(7, true)
      fast(() => a.run.road?.events.length)
      await clip('Thunder altar', 90)
      release()
      a.run.enter(8)
      await clip('Final showdown', 156)
      release()
      a.data.mute = true
      tap('Escape')
      tap('ArrowUp')
      tap('Enter')
      tap('ArrowDown')
      tap('Enter')
      if (a.page !== 'title') throw Error('End card was not reached')
      a.data.mute = false
      await clip('End card', 45)
      const required = [
        'story',
        'lift',
        'throw',
        'door',
        'indoor',
        'west',
        'warden-0',
        'warden-3',
        'warden-6',
        'bike',
        'drone',
        'tiger',
        'boss',
        'derby',
        'charm',
        'fork',
        'map',
        'hazard',
        'daily',
      ]
      const missing = required.filter((k) => !shown.has(k))
      if (missing.length) throw Error('Missing shots: ' + missing.join(', '))
      if (step < 55 * 60 || step > 72 * 60) throw Error('Check the length of the preview')
      console.log('Captured', step / 60, 'seconds:', [...shown].join(', '))
      if (batch.length) await window.writeFrames(batch)
      if (check) return ''
      const rendered = await offline.startRendering()
      const samples = new Int16Array(step * 800 * 2)
      for (let ch = 0; ch < 2; ch++) {
        const data = rendered.getChannelData(ch)
        for (let i = 0; i < step * 800; i++)
          samples[i * 2 + ch] = Math.min(32767, Math.max(-32768, Math.round(data[i] * 32767)))
      }
      const bytes = new Uint8Array(samples.buffer)
      let s = ''
      for (let j = 0; j < bytes.length; j += 8192) s += String.fromCharCode(...bytes.subarray(j, j + 8192))
      return btoa(s)
    },
    { brain: bot.toString(), chase: chaseBot.toString(), check }
  )
  if (!check) fs.writeFileSync(tmp + '/sound.raw', Buffer.from(audio, 'base64'))
} finally {
  video?.stdin.end()
  await browser.close()
}
if (check) process.exit(0)
const [status] = await done
if (status !== 0) throw Error('Video encoding failed')
const duration = count / 30
execFileSync(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-y',
    '-i',
    tmp + '/frames.mp4',
    '-f',
    's16le',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-i',
    tmp + '/sound.raw',
    '-map',
    '0:v',
    '-map',
    '1:a',
    '-c:v',
    'copy',
    '-af',
    'loudnorm=I=-16:TP=-1.9:LRA=8,afade=t=out:st=' + (duration - 0.66) + ':d=0.65',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-movflags',
    '+faststart',
    'release/Gameplay.mp4',
  ],
  { windowsHide: true }
)
console.log('Gameplay.mp4', count, 'frames', duration, 'seconds')
