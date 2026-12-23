// 귀로 듣는 대신 숫자와 그림으로 소리를 살핀다. sound.js 를 그대로 읽어 화면 밖에서 녹음하고 기준에서 벗어난 것을 알린다.
//   node tools/sound_check.mjs [이름 …] [--wav 폴더] [--pic 폴더] [--score] [--notes]
// 이름을 적으면 그 곡과 효과음만 본다. --wav 는 들어 볼 파일을, --pic 은 스펙트로그램을 남긴다.
// --score 는 브라우저 없이 악보만 보고(1초), --notes 는 부딪히는 음을 하나씩 적는다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { root } from '../web.mjs'

// 이만큼이면 괜찮다고 보는 선. 고칠 때는 여기 숫자를 바꾸지 말고 소리를 바꾼다.
export const line = {
  spread: 2, // 곡끼리 크기 차이(LU)
  songPeak: -6, // 곡의 가장 높은 곳(dBTP)
  sfxPeak: -3, // 효과음의 가장 높은 곳(dBTP)
  under: [6, 12], // 이야기를 알리는 소리가 그 순간의(줄여 놓은) 배경보다 이만큼(LU) 크다
  top: 7, // 아무리 큰 소리도 보통 때 배경보다 이보다 크지 않다(LU)
  soft: -1, // 몇 초마다 나는 소리는 배경보다 이보다 크지 않다
  bright: 12, // 곡에서 2~5kHz 가 차지하는 몫(%)
  hiss: 2, // 곡에서 8kHz 위가 차지하는 몫(%)
  phone: 9, // 휴대폰 스피커로 들을 때 이보다 더 작아지는 대목이 없다(LU, 곡 평균에 견줘)
  gap: 0.45, // 되돌아가는 이음매에서 비는 시간(초). 마지막 음이 길게 잦아드는 것은 그 곡의 다른 마디와 견준다
  tour: 150, // 같은 편곡이 다시 나올 때까지 걸리는 시간(초)
  bars: 36, // 그동안 서로 다른 마디의 수
  rub: 3, // 가락이 반음으로 부딪히며 울리는 시간(%)
  off: 6, // 가락이 화음 밖의 음을 센박에 길게 누르는 시간(%)
}
// 몇 초에 한 번씩 나는 소리. 크면 지친다.
const often = ['tap', 'turn', 'tick', 'up', 'down', 'page', 'pick', 'pop', 'coin', 'spend', 'whoosh', 'type', 'step']
// 부를 때마다 모양을 바꾸는 소리. 세 번 이어 내어 모두 잰다
const shifting = ['turn', 'tick', 'good', 'bad', 'talk']
// 흐르던 화면이 서고 이야기가 왔다고 알리는 소리
const calls = ['talk', 'bell', 'phone', 'chat', 'letter', 'knock', 'calendar', 'pay', 'academy', 'alert']

const source = () => {
  const text = readFileSync(resolve(root, 'sound.js'), 'utf8'),
    open = text.replace(/\n {2}return \{\n(?= {4}on:)/, '\n  return {\n    inner: { songs, arrange, clock, chordOf, midi, manner, kit },\n')
  if (open === text) throw new Error('sound.js 끝의 돌려주는 자리를 찾지 못했다')
  return open
}
export const score = () => chordsOf(new Function(source() + '\nreturn Sound')())

// ---------- 악보 ----------
const names = ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시']
const said = (n) => names[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1)
// 마디줄 사이의 길이가 모자라거나 넘치면 그 뒤의 가락이 통째로 밀린다. 악보를 고치다 가장 자주 하는 실수다
export function miscounted(sound, name) {
  const { songs, arrange } = sound.inner,
    song = songs[name],
    faults = []
  song.turns.forEach((turn, i) => {
    const t = { bar: 16, ...song, ...turn },
      all = arrange(song, i).total / t.bar
    let len = 0
    const bars = t.lead.split('|').map((b) =>
      b.split(/\s+/).filter((w) => w && w[0] !== '@').reduce((sum, w) => sum + (len = +(w.split(':')[1] || len)), 0),
    )
    bars.forEach((n, k) => n % t.bar && faults.push(`${name}: ${i + 1}바퀴 ${k + 1}째 마디 칸이 ${n}칸`))
    const sung = bars.reduce((a, b) => a + b, 0) / t.bar
    if (sung !== all || t.dyn.length !== all) faults.push(`${name}: ${i + 1}바퀴 화음 ${all}마디, 가락 ${sung}마디, 세기 ${t.dyn.length}마디`)
  })
  return [...new Set(faults)]
}
export function readScore(sound, name) {
  const { songs, arrange, clock } = sound.inner,
    song = songs[name],
    turns = song.turns.map((_, i) => arrange(song, i)),
    long = turns.map((t) => clock(song, t.total)),
    rubs = [],
    offs = []
  let sung = 0,
    rub = 0,
    off = 0,
    low = 0,
    all = 0
  turns.forEach((turn, n) => {
    const notes = turn.list.filter((e) => e.note),
      lead = notes.filter((e) => e.ch === 'lead'),
      rest = notes.filter((e) => e.ch !== 'lead')
    for (const e of lead) {
      sung += e.len
      const where = `${n + 1}바퀴 ${Math.floor(e.at / turn.bar) + 1}마디 ${(e.at % turn.bar) + 1}째`
      // 반음이나 단9도로 붙은 음. 장7도는 이 게임 화음의 빛깔이라 세지 않는다.
      let worst = 0
      for (const o of rest) {
        const gap = Math.abs(e.note - o.note),
          both = Math.min(e.at + e.len, o.at + o.len) - Math.max(e.at, o.at)
        if ((gap === 1 || gap === 13) && both >= 1 && both > worst) {
          worst = both
          rubs.push(`${where} 가락 ${said(e.note)} / ${o.ch} ${said(o.note)} ${both}칸`)
        }
      }
      rub += worst
      const chord = song.of(song.turns[n], e.at)
      // 센박에 네 칸 넘게 누르는 음이 화음에도 없고 9도, 13도 같은 덧붙임 음도 아니면 틀린 음처럼 들린다.
      const from = (((e.note - chord.root) % 12) + 12) % 12
      if (e.len >= 4 && e.at % 8 === 0 && !chord.tones.includes(from) && !chord.colors.includes(from)) {
        off += e.len
        offs.push(`${where} ${chord.name} 위의 ${said(e.note)} ${e.len}칸`)
      }
    }
    for (const e of notes) {
      all++
      if (e.note < 57) low++
    }
  })
  const bars = new Set(
    turns.flatMap((t, n) => {
      const list = []
      for (let at = 0; at < t.total; at += t.bar)
        list.push(
          t.list
            .filter((e) => e.at >= at && e.at < at + t.bar && e.ch !== 'drum')
            .map((e) => `${e.at - at}${e.kind}${e.note}`)
            .join(),
        )
      return list
    }),
  )
  return { long, tour: long.reduce((a, b) => a + b, 0), bars: bars.size, rub: (rub / sung) * 100, off: (off / sung) * 100, low: (low / all) * 100, rubs, offs }
}
// 화음 이름을 몇 번째 칸에 무엇이 울리는지로 푼다
function chordsOf(sound) {
  const { songs, chordOf } = sound.inner
  for (const song of Object.values(songs)) {
    const memo = new Map()
    song.of = (turn, at) => {
      const text = turn.chords || song.chords
      if (!memo.has(text)) {
        let p = 0,
          len = song.bar || 16
        memo.set(
          text,
          text.split(/[\s|]+/).filter(Boolean).map((w) => {
            const [name, n] = w.split(':')
            if (n) len = +n
            const { tones } = chordOf(name),
              root = chordOf(name.split('/')[0]).bass,
              minor = /^[A-G][#b]?m(?!aj)/.test(name)
            const row = {
              at: p,
              name,
              root,
              // 네 음 화음은 셈할 때 5음을 빼기도 한다. 들을 때는 어울리는 음이다
              tones: [0, /m7b5/.test(name) ? 6 : /aug/.test(name) ? 8 : 7, ...tones.map((t) => (((t - root) % 12) + 12) % 12)],
              colors: /m7b5/.test(name) ? [5, 8] : /^[A-G][#b]?7/.test(name) ? [2, 9, 8, 1] : minor ? [2, 5, 10] : [2, 9, 11],
            }
            p += len
            return row
          }),
        )
      }
      const list = memo.get(text)
      return list.findLast((c) => c.at <= at % (list.at(-1).at + len0(song)))
    }
  }
  return sound
}
const len0 = (song) => song.bar || 16

// 눌러서 넘기며 두 달쯤 보내는 흉내. [초, 무엇, 이름]. 곡이 바뀌는 자리와 소리가 겹치는 자리를 여기서 본다.
const evening = (() => {
  const acts = [],
    put = (at, what, name) => acts.push([at, what, name]),
    press = (from, to, gap) => { for (let t = from, i = 0; t < to; t += gap + ((i++ * 7) % 5) * 0.3) put(t, 'sfx', 'turn') }
  const call = (t, name, tune) => {
    put(t, 'sfx', name)
    put(t + 0.01, 'duck', 900)
    put(t + 0.8, 'bgm', tune)
  }
  put(0, 'bgm', 'spring')
  press(3, 26, 3.6)
  put(9, 'sfx', 'up')
  put(17, 'sfx', 'good')
  call(28, 'talk', 'spring')
  put(38, 'sfx', 'tap')
  put(38.1, 'sfx', 'good')
  press(46, 60, 0.7)
  put(61, 'sfx', 'coin')
  call(66, 'phone', 'tense')
  put(82, 'sfx', 'tap')
  put(82.1, 'sfx', 'bad')
  put(92, 'bgm', 'night')
  press(94, 116, 4)
  put(118, 'sfx', 'schoolbell')
  put(119, 'bgm', 'spring2')
  press(124, 146, 3.2)
  call(148, 'letter', 'sad')
  put(162, 'sfx', 'fail')
  put(170, 'bgm', 'apart')
  put(184, 'sfx', 'success')
  put(184.1, 'bgm', 'warm')
  return acts
})()

// ---------- 녹음 ----------
// 페이지 안에서 돈다. 시계를 우리가 돌려 몇 분짜리 곡도 몇 초 만에 굽는다. acts 는 [초, 무엇, 이름] 이다.
async function studio({ source, seconds, acts, only, seed = 1, beat = 0.05 }) {
  const rate = 48000,
    room = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate),
    go = room.resume.bind(room),
    stopAt = room.suspend.bind(room)
  Object.defineProperty(room, 'state', { get: () => 'running' })
  room.resume = room.suspend = () => Promise.resolve()
  let x = seed * 7919 + 1,
    jobs = [],
    id = 0
  const luck = Object.create(Math, { random: { value: () => (x = (x * 48271) % 2147483647) / 2147483647 } }),
    now = () => room.currentTime * 1000,
    later = (fn, ms, every) => (jobs.push({ id: ++id, fn, at: now() + ms, every }), id),
    drop = (n) => (jobs = jobs.filter((j) => j.id !== n))
  const Sound = new Function(
    'window', 'document', 'navigator', 'localStorage', 'performance', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'Math',
    source + '\nreturn Sound',
  )(
    { AudioContext: function () { return room }, addEventListener() {} },
    { hidden: false, addEventListener() {} },
    {},
    { getItem: () => null, setItem() {} },
    { now },
    (fn, ms) => later(fn, ms, 0),
    (fn, ms) => later(fn, ms, ms),
    drop,
    drop,
    luck,
  )
  // 한 악기만 따로 들을 때
  if (only)
    for (const song of Object.values(Sound.inner.songs))
      for (const t of [song, ...song.turns]) {
        if (!only.includes('drum') && 'drum' in t) t.drum = ''
        if (!only.includes('harm') && t.parts) t.parts = []
      }
  const todo = acts.toSorted((a, b) => a[0] - b[0])
  const step = () => {
    for (; todo.length && todo[0][0] <= room.currentTime + 0.001; ) {
      const [, what, name] = todo.shift()
      Sound[what](name)
    }
    for (const j of jobs.filter((j) => j.at <= now() + 1)) {
      if (j.every) j.at += j.every
      else drop(j.id)
      j.fn()
    }
  }
  Sound.set(1)
  step()
  for (let t = beat; t < seconds; t += beat) stopAt(t).then(() => (step(), go()))
  const done = await room.startRendering()
  // 한 악기만 뽑은 것은 딱 소리와 빈틈만 보므로 한쪽이면 된다
  if (only) return void (window.kept = new Blob([done.getChannelData(0)]))
  const out = new Float32Array(done.length * 2)
  out.set(done.getChannelData(0))
  out.set(done.getChannelData(1), done.length)
  window.kept = new Blob([out.buffer])
}
// 여러 녹음을 한 장에 그린다. 위에는 높낮이(세로는 로그 눈금 60Hz~16kHz), 아래에는 크기가 흐르는 모양.
async function draw({ rows, wide, high, cols }) {
  const pad = 26,
    c = document.createElement('canvas'),
    lines = Math.ceil(rows.length / cols)
  c.width = cols * (wide + 46) + 10
  c.height = lines * (high + 60 + pad)
  const g = c.getContext('2d')
  g.fillStyle = '#14151a'
  g.fillRect(0, 0, c.width, c.height)
  const size = 2048,
    win = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size))
  function fft(re, im) {
    for (let i = 1, j = 0; i < size; i++) {
      let bit = size >> 1
      for (; j & bit; bit >>= 1) j ^= bit
      j ^= bit
      if (i < j) [re[i], re[j]] = [re[j], re[i]]
    }
    for (let n = 2; n <= size; n <<= 1) {
      const a = (-2 * Math.PI) / n
      for (let i = 0; i < size; i += n)
        for (let k = 0; k < n / 2; k++) {
          const wr = Math.cos(a * k), wi = Math.sin(a * k), u = i + k, v = u + n / 2,
            tr = re[v] * wr - im[v] * wi, ti = re[v] * wi + im[v] * wr
          re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti
        }
    }
  }
  for (const [n, row] of rows.entries()) {
    const x = new Float32Array(await (await fetch('/wave/' + n)).arrayBuffer()),
      left = (n % cols) * (wide + 46) + 40,
      top = Math.floor(n / cols) * (high + 60 + pad) + pad,
      pic = g.createImageData(wide, high)
    for (let px = 0; px < wide; px++) {
      const at = Math.floor((px / wide) * Math.max(1, x.length - size)),
        re = new Float32Array(size),
        im = new Float32Array(size)
      let sum = 0
      for (let i = 0; i < size; i++) {
        const v = x[at + i] || 0
        re[i] = v * win[i]
        sum += v * v
      }
      fft(re, im)
      for (let py = 0; py < high; py++) {
        const lo = 60 * (16000 / 60) ** (1 - (py + 1) / high), hi = 60 * (16000 / 60) ** (1 - py / high)
        let best = 0
        for (let b = Math.floor((lo * size) / 48000); b <= Math.ceil((hi * size) / 48000); b++) best = Math.max(best, re[b] ** 2 + im[b] ** 2)
        const v = Math.max(0, Math.min(1, (10 * Math.log10(best / size + 1e-12) + 60) / 62)), o = (py * wide + px) * 4
        pic.data[o] = 255 * Math.min(1, v * 1.7); pic.data[o + 1] = 255 * Math.max(0, v * 1.5 - 0.35); pic.data[o + 2] = 255 * (0.12 + 0.5 * Math.sin(Math.PI * Math.min(1, v * 1.2))); pic.data[o + 3] = 255
      }
      const db = 10 * Math.log10(sum / size + 1e-9), h = Math.max(0, Math.min(44, ((db + 60) / 50) * 44))
      g.fillStyle = '#7fc6a4'
      g.fillRect(left + px, top + high + 48 - h, 1, h)
    }
    g.putImageData(pic, left, top)
    g.fillStyle = '#eee'
    g.font = '13px sans-serif'
    g.fillText(row.name, left, top - 8)
    g.font = '10px sans-serif'
    for (const hz of [100, 500, 2000, 5000, 8000]) {
      const y = top + high * (1 - Math.log(hz / 60) / Math.log(16000 / 60))
      g.fillText(hz >= 1000 ? hz / 1000 + 'k' : hz, left - 28, y + 3)
      g.fillStyle = '#ffffff30'
      g.fillRect(left, y, wide, 1)
      g.fillStyle = '#eee'
    }
    g.fillStyle = '#fff'
    for (const s of row.marks || []) g.fillRect(left + (s / (x.length / 48000)) * wide, top, 1, high + 48)
  }
  window.kept = await new Promise((ok) => c.toBlob(ok, 'image/png'))
}
async function openStudio() {
  const { launch } = await import('../tests/browser.mjs')
  let waves = []
  const server = createServer((req, res) =>
    req.url.startsWith('/wave/') ? res.end(waves[+req.url.slice(6)]) : res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html>'),
  )
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  const browser = await launch(),
    page = await browser.newPage(),
    code = source()
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  // 몇 분짜리 녹음을 한 번에 넘기면 playwright 가 넘친다. 조각으로 나눠 가져온다.
  const fetchKept = async () => {
    const size = await page.evaluate('kept.size'),
      parts = []
    for (let at = 0; at < size; at += 2.4e7)
      parts.push(
        Buffer.from(
          await page.evaluate(
            (at) =>
              new Promise((ok) => {
                const r = new FileReader()
                r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1))
                r.readAsDataURL(window.kept.slice(at, at + 2.4e7))
              }),
            at,
          ),
          'base64',
        ),
      )
    return Buffer.concat(parts)
  }
  return {
    async record(seconds, acts, more = {}) {
      await page.evaluate(studio, { source: code, seconds, acts, ...more })
      const got = await fetchKept(),
        all = new Float32Array(new Uint8Array(got).buffer),
        half = all.length / 2
      if (more.only) return [all, all]
      return [all.subarray(0, half), all.subarray(half)]
    },
    async picture(file, rows, shape) {
      waves = rows.map(({ wave: [l, r] }) => Buffer.from(l.map((v, i) => (v + r[i]) / 2).buffer))
      await page.evaluate(draw, { rows: rows.map(({ name, marks }) => ({ name, marks })), ...shape })
      writeFileSync(file, await fetchKept())
    },
    async close() {
      await browser.close()
      server.close()
    },
  }
}

// ---------- 재기 ----------
const rate = 48000,
  dB = (n) => 20 * Math.log10(Math.max(n, 1e-9))
function pass(x, [b0, b1, b2, a1, a2]) {
  const y = new Float32Array(x.length)
  for (let i = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; i < x.length; i++) {
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y[i] = v
  }
  return y
}
function cut(type, hz, q = Math.SQRT1_2) {
  const w = (2 * Math.PI * hz) / rate, c = Math.cos(w), a = Math.sin(w) / (2 * q), k = type === 'high' ? (1 + c) / 2 : (1 - c) / 2
  return [k, type === 'high' ? -2 * k : 2 * k, k, -2 * c, 1 - a].map((n) => n / (1 + a))
}
// ITU-R BS.1770-4 의 K 필터(48kHz)
const kWeight = (x) => pass(pass(x, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621])
const phoneEar = (x) => pass(x, cut('high', 650))
function blocks(wave, span, hop) {
  const n = Math.round(span * rate), h = Math.round(hop * rate), out = []
  const sums = wave.map((x) => {
    const s = new Float64Array(x.length + 1)
    for (let i = 0; i < x.length; i++) s[i + 1] = s[i] + x[i] * x[i]
    return s
  })
  for (let at = 0; at === 0 || at + n <= wave[0].length; at += h)
    out.push(sums.reduce((p, s) => p + (s[Math.min(at + n, s.length - 1)] - s[at]) / n, 0))
  return out
}
const lufs = (power) => -0.691 + 10 * Math.log10(Math.max(power, 1e-12)),
  mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1)
export function loudness(k) {
  const all = blocks(k, 0.4, 0.1).filter((p) => lufs(p) > -70),
    gate = lufs(mean(all)) - 10
  return lufs(mean(all.filter((p) => lufs(p) > gate)))
}
const loudest = (k, span) => lufs(Math.max(...blocks(k, span, span / 8)))
// 표본 사이에 숨은 봉우리까지 본다(네 배로 촘촘히)
function truePeak(wave) {
  const taps = [1, 2, 3].map((p) => Array.from({ length: 24 }, (_, i) => { const t = i - 11.5 + 0.5 - p / 4; return (t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t)) * (0.5 + 0.5 * Math.cos((Math.PI * t) / 12.5)) }))
  let top = 0
  for (const x of wave)
    for (let i = 0; i < x.length; i++) {
      const v = Math.abs(x[i])
      if (v > top) top = v
      if (v < top * 0.7) continue
      for (const t of taps) {
        let s = 0
        for (let j = 0; j < 24; j++) s += (x[i + j - 11] || 0) * t[j]
        if (Math.abs(s) > top) top = Math.abs(s)
      }
    }
  return dB(top)
}
const power = (x) => { let s = 0; for (const v of x) s += v * v; return s }
function bands([l, r]) {
  const x = l.map((v, i) => (v + r[i]) / 2), all = power(x), over = (hz) => power(pass(pass(x, cut('high', hz, 0.541)), cut('high', hz, 1.307)))
  const [a, b, c, d] = [200, 2000, 5000, 8000].map(over)
  return { low: (1 - a / all) * 100, bright: ((b - c) / all) * 100, hiss: (d / all) * 100 }
}
// 딱 소리: 앞뒤보다 갑자기 솟은 아주 높은 소리. 장단이 내는 것은 뺀 녹음으로 본다.
function clicks([l]) {
  const h = pass(pass(l, cut('high', 9000)), cut('high', 9000)), n = 48, e = []
  for (let i = 0; i + n < h.length; i += n) e.push(power(h.subarray(i, i + n)) / n)
  const out = []
  for (let i = 20; i < e.length - 20; i++) {
    if (dB(Math.sqrt(e[i])) < -58) continue
    const near = [...e.slice(i - 20, i - 2), ...e.slice(i + 3, i + 20)].sort((a, b) => a - b)[18]
    if (e[i] > near * 400) out.push({ at: i / 1000, db: dB(Math.sqrt(e[i])) })
  }
  return out
}
function writeWav(file, [l, r]) {
  const n = l.length, b = Buffer.alloc(44 + n * 4)
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22)
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40)
  const put = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767)))
  for (let i = 0; i < n; i++) { b.writeInt16LE(put(l[i]), 44 + i * 4); b.writeInt16LE(put(r[i]), 46 + i * 4) }
  writeFileSync(file, b)
}
const slice = (wave, a, b) => wave.map((x) => x.subarray(Math.max(0, Math.round(a * rate)), Math.round(b * rate)))

// ---------- 살피기 ----------
async function main(args) {
  const folder = (key) => (args.includes(key) ? resolve(args[args.indexOf(key) + 1]) : ''),
    wav = folder('--wav'),
    pic = folder('--pic'),
    skip = [wav && args[args.indexOf('--wav') + 1], pic && args[args.indexOf('--pic') + 1]],
    asked = args.filter((a) => !a.startsWith('--') && !skip.includes(a)),
    sound = score(),
    want = (n) => !asked.length || asked.includes(n),
    songs = Object.keys(sound.inner.songs).filter(want),
    effects = sound.names.sfx.filter(want),
    faults = [],
    f = (n, w = 6, d = 1) => (Number.isFinite(n) ? n.toFixed(d) : '-').padStart(w)
  const wrong = (bad, text) => bad && faults.push(text)
  for (const d of [wav, pic]) if (d) mkdirSync(d, { recursive: true })

  console.log('악보        한 바퀴(초)      편곡 한 순서  다른 마디  반음부딪힘%  화음밖센박%  낮은음%')
  const sheets = {}
  for (const n of songs) {
    const r = (sheets[n] = readScore(sound, n))
    console.log(`${n.padEnd(9)} ${f(r.long[0])} × ${r.long.length} ${f(r.tour, 14)} ${String(r.bars).padStart(9)} ${f(r.rub, 11)} ${f(r.off, 11)} ${f(r.low, 9)}`)
    faults.push(...miscounted(sound, n))
    wrong(r.bars < line.bars, `${n}: 서로 다른 마디가 ${r.bars}개뿐이다`)
    wrong(r.tour < line.tour, `${n}: ${r.tour.toFixed(0)}초면 같은 편곡이 다시 나온다`)
    wrong(r.rub > line.rub, `${n}: 가락이 반음으로 부딪히는 시간이 ${r.rub.toFixed(1)}%`)
    wrong(r.off > line.off, `${n}: 화음 밖의 음을 센박에 누르는 시간이 ${r.off.toFixed(1)}%`)
    if (args.includes('--notes')) for (const t of [...r.rubs, ...r.offs]) console.log('    ' + t)
  }
  if (args.includes('--score')) return faults

  const room = await openStudio(),
    shots = [],
    loud = {}
  try {
    console.log('\n곡          LUFS  3초최대  3초최소  봉우리dBTP  눌린%  2~5k%  8k+%  200-%  휴대폰LU  휴대폰최악  딱소리  이음매빈틈  평소빈틈')
    for (const n of songs) {
      const { long, tour } = sheets[n],
        // 첫 음은 0.1초 뒤에 난다. 한 순서를 다 돌고 다시 첫 마디로 넘어가는 데까지 담는다.
        ends = long.map((_, i) => 0.1 + long.slice(0, i + 1).reduce((a, b) => a + b, 0)),
        wave = await room.record(tour + 5, [[0, 'bgm', n]], { beat: 0.2 }),
        bare = await room.record(tour + 5, [[0, 'bgm', n]], { only: 'harm', beat: 0.2 }),
        k = wave.map(kWeight),
        ph = wave.map(phoneEar).map(kWeight),
        at = loudness(k),
        short = blocks(k, 3, 0.5).slice(2, -4).map(lufs),
        thin = blocks(ph, 3, 0.5).slice(2, -4).map(lufs),
        phone = loudness(ph),
        b = bands(wave),
        peak = truePeak(wave),
        pop = clicks(bare),
        roofed = (wave[0].reduce((c, v) => c + (Math.abs(v) > 0.7), 0) / wave[0].length) * 100
      // 0.05초씩 재어 평균보다 22LU 넘게 작은 채로 이어지는 가장 긴 시간
      const quiet = (a, z) => {
        let run = 0, most = 0
        for (const p of blocks(slice(k, a, z), 0.05, 0.05)) most = Math.max(most, (run = lufs(p) < at - 22 ? run + 0.05 : 0))
        return most
      }
      const seams = ends.map((e) => quiet(e - 2, e + 2)),
        usual = quiet(3, ends[0] - 3)
      loud[n] = { at, wave }
      console.log(`${n.padEnd(9)} ${f(at)} ${f(Math.max(...short), 8)} ${f(Math.min(...short), 8)} ${f(peak, 10)} ${f(roofed, 7)} ${f(b.bright)} ${f(b.hiss, 5)} ${f(b.low, 6)} ${f(phone - at, 9)} ${f(Math.min(...thin) - phone, 10)} ${String(pop.length).padStart(7)} ${f(Math.max(...seams), 9, 2)} ${f(usual, 9, 2)}`)
      wrong(peak > line.songPeak, `${n}: 봉우리가 ${peak.toFixed(1)}dBTP`)
      wrong(b.bright > line.bright, `${n}: 귀에 따가운 2~5kHz 가 ${b.bright.toFixed(1)}%`)
      wrong(b.hiss > line.hiss, `${n}: 8kHz 위가 ${b.hiss.toFixed(1)}%`)
      wrong(Math.min(...thin) - phone < -line.phone, `${n}: 휴대폰에서 거의 안 들리는 대목이 있다(평균보다 ${(phone - Math.min(...thin)).toFixed(1)}LU 작다. ${(thin.indexOf(Math.min(...thin)) + 2) / 2}초부터)`)
      wrong(pop.length, `${n}: 딱 소리 ${pop.length}번 (${pop.slice(0, 5).map((p) => p.at.toFixed(2) + '초').join(', ')})`)
      wrong(Math.max(...seams) > Math.max(line.gap, usual), `${n}: 되돌아가는 자리가 ${Math.max(...seams).toFixed(2)}초 빈다`)
      if (wav) writeWav(join(wav, `곡-${n}.wav`), slice(wave, 0, tour + 4.5))
      if (pic) shots.push({ name: `${n}  ${at.toFixed(1)} LUFS`, wave: slice(wave, 0, tour + 4), marks: ends })
    }
    const levels = Object.values(loud).map((r) => r.at)
    if (levels.length > 1) {
      const gap = Math.max(...levels) - Math.min(...levels)
      console.log(`곡끼리 차이 ${gap.toFixed(1)}LU, 가운데 ${mean(levels).toFixed(1)} LUFS`)
      wrong(gap > line.spread, `곡끼리 크기가 ${gap.toFixed(1)}LU 벌어져 있다`)
    }
    if (pic && shots.length) await room.picture(join(pic, '곡.png'), shots, { wide: 620, high: 190, cols: 2 })

    if (!asked.length) {
      const wave = await room.record(200, evening),
        tunes = evening.filter((a) => a[1] === 'bgm'),
        bare = await room.record(200, tunes, { only: 'harm' }),
        live = blocks(bare.map(kWeight), 0.05, 0.05).map(lufs),
        pop = clicks(bare),
        peak = truePeak(wave)
      // 곡을 바꾼 뒤 3초 안에 소리가 끊긴 가장 긴 시간
      const holes = tunes.slice(1).map(([t, , n]) => {
        let run = 0, most = 0
        for (const v of live.slice(t * 20, t * 20 + 60)) most = Math.max(most, (run = v < -50 ? run + 0.05 : 0))
        return [n, most]
      })
      console.log(`\n두 달 흉내: 크기 ${loudness(wave.map(kWeight)).toFixed(1)} LUFS, 봉우리 ${peak.toFixed(1)}dBTP, 곡이 바뀔 때 딱 소리 ${pop.length}번, 가장 긴 빈틈 ${Math.max(...holes.map((h) => h[1])).toFixed(2)}초`)
      wrong(peak > line.sfxPeak, `두 달 흉내: 봉우리가 ${peak.toFixed(1)}dBTP`)
      wrong(pop.length, `곡이 바뀔 때 딱 소리: ${pop.map((p) => p.at.toFixed(2) + '초').join(', ')}`)
      for (const [n, gap] of holes) wrong(gap > 0.6, `${n} 곡으로 바뀔 때 ${gap.toFixed(2)}초 조용하다`)
      if (wav) writeWav(join(wav, '두-달-흉내.wav'), wave)
      if (pic) await room.picture(join(pic, '두-달-흉내.png'), [{ name: '눌러서 넘기며 두 달', wave, marks: tunes.map((a) => a[0]) }], { wide: 1500, high: 240, cols: 1 })
    }

    // 배경은 곡들의 가운데 크기를 기준으로 한다. 효과음은 0.4초 창의 가장 큰 값으로 잰다.
    const base = levels.length ? mean(levels) : -25,
      small = []
    console.log(`\n효과음       길이  0.4초최대  배경보다  0.1초최대  봉우리dBTP  2~5k%  8k+%  휴대폰LU  줄여놓은배경보다  여덟번연달아 봉우리/커진만큼`)
    for (const n of effects) {
      const times = shifting.includes(n) ? 3 : 1,
        wave = await room.record(6, Array.from({ length: times }, (_, i) => [0.2 + i * 1.6, 'sfx', n])),
        k = wave.map(kWeight),
        at = loudest(k, 0.4),
        snap = loudest(k, 0.1),
        peak = truePeak(wave),
        b = bands(wave),
        phone = loudest(wave.map(phoneEar).map(kWeight), 0.4),
        live = blocks(k, 0.02, 0.02).map(lufs),
        last = live.findLastIndex((v) => v > snap - 40),
        many = await room.record(4, Array.from({ length: 8 }, (_, i) => [0.2 + i * 0.1, 'sfx', n])),
        pile = truePeak(many),
        more = loudest(many.map(kWeight), 0.4) - at,
        [, hush] = sound.inner.manner[n] || [],
        // 이야기를 알릴 때는 flow.js 가 배경을 한 번 더 낮춘다
        ducked = base + (calls.includes(n) || hush > 600 ? dB(0.35) : hush ? dB(0.62) : 0)
      console.log(`${n.padEnd(11)} ${f(last * 0.02 - 0.2 - (times - 1) * 1.6, 5)} ${f(at, 9)} ${f(at - base, 9)} ${f(snap, 9)} ${f(peak, 10)} ${f(b.bright, 7)} ${f(b.hiss, 5)} ${f(phone - at, 8)} ${f(at - ducked, 14)} ${f(pile, 14)} / +${more.toFixed(1)}`)
      wrong(peak > line.sfxPeak, `${n}: 봉우리가 ${peak.toFixed(1)}dBTP`)
      wrong(pile > line.sfxPeak + 1, `${n}: 연달아 나면 봉우리가 ${pile.toFixed(1)}dBTP`)
      wrong(phone - at < -8, `${n}: 휴대폰에서 ${(at - phone).toFixed(1)}LU 작아진다`)
      wrong(at - base > line.top, `${n}: 배경보다 ${(at - base).toFixed(1)}LU 나 크다`)
      if (often.includes(n)) wrong(at - base > line.soft, `${n}: 몇 초마다 나는데 배경보다 ${(at - base).toFixed(1)}LU 크다`)
      if (calls.includes(n)) {
        const over = at - ducked
        wrong(over < line.under[0] || over > line.under[1], `${n}: 줄여 놓은 배경보다 ${over.toFixed(1)}LU 크다`)
      }
      if (wav) writeWav(join(wav, `효과음-${n}.wav`), slice(wave, 0, Math.min(6, last * 0.02 + 0.5)))
      if (pic) small.push({ name: `${n}  ${at.toFixed(1)}`, wave: slice(wave, 0.1, Math.max(0.8, last * 0.02 + 0.15)) })
    }
    if (pic && small.length) await room.picture(join(pic, '효과음.png'), small, { wide: 230, high: 130, cols: 6 })
  } finally {
    await room.close()
  }
  return faults
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const faults = await main(process.argv.slice(2))
  console.log(faults.length ? `\n기준에서 벗어난 것 ${faults.length}가지\n` + faults.map((t) => '  - ' + t).join('\n') : '\n모두 기준 안에 있다.')
  process.exit(faults.length ? 1 : 0)
}
