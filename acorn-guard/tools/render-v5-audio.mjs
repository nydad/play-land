// 5.0.0 본편의 소리를 진짜로 렌더해서 잰다: 크로미엄의 OfflineAudioContext에 createAudio를 그대로 물리고 시계를 23ms씩 민다.
//   node tools/render-v5-audio.mjs effects            소리마다 길이, 꼭대기, 크기(LUFS 비슷한 RMS), 무게중심, 전화기 스피커(300Hz 위)에서 남는 몫
//   node tools/render-v5-audio.mjs music              판 다섯 × 층 다섯
//   node tools/render-v5-audio.mjs play <1-5> [초]    봇이 한 판을 하고 그 이벤트로 한 판을 통째로 렌더한다: 꼭대기, 목소리 수, 넘침
// 뒤에 --wav=폴더를 붙이면 들어 볼 wav를 쓴다.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url)), [what = 'effects', ...rest] = process.argv.slice(2).filter(a => !a.startsWith('--')), out = process.argv.find(a => a.startsWith('--wav='))?.slice(6);
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(req.url.split('?')[0]);
  if (path === '/') { res.setHeader('content-type', 'text/html'); return res.end('<meta charset=utf8>'); }
  try { const body = await readFile(join(root, path)); res.setHeader('content-type', { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' }[extname(path)] ?? 'application/octet-stream'); res.end(body); } catch { res.statusCode = 404; res.end(); }
}).listen(0);
await new Promise(ok => server.once('listening', ok));
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('pageerror', e => console.error('ERR', e.message)); page.on('console', m => { if (m.type() === 'error') console.error(m.text()); });
await page.goto('http://localhost:' + server.address().port + '/');
await page.evaluate(async () => {
  const RATE = 32000, STEP = 768;
  const [{ createAudio }, fx, v5, music] = await Promise.all(['index', 'v5-effects', 'v5', 'v5-music'].map(n => import('/src/audio/' + n + '.js')));
  // drive(k, t)는 23ms마다 불린다. audio는 진짜 createAudio이고 시계만 가짜다.
  async function render(seconds, drive, { sound = true, song = false } = {}) {
    const off = new OfflineAudioContext(2, Math.ceil(seconds * RATE / 128) * 128, RATE), ticks = new Set(), voices = { peak: 0, sum: 0, n: 0 };
    let live = [];
    const ctx = new Proxy(off, { get(o, k) {
      if (k === 'state') return 'running';
      if (k === 'resume' || k === 'suspend') return () => Promise.resolve();
      if (k === 'addEventListener') return () => {};
      const v = o[k];
      if (k === 'createOscillator' || k === 'createBufferSource') return () => { const n = v.call(o), start = n.start.bind(n), stop = n.stop.bind(n), row = { a: 0, b: Infinity }; n.start = (...a) => { row.a = a[0] ?? o.currentTime; live.push(row); start(...a); }; n.stop = (...a) => { row.b = a[0] ?? o.currentTime; stop(...a); }; return n; };
      return typeof v === 'function' ? v.bind(o) : v;
    } });
    const real = [window.AudioContext, window.setInterval, window.clearInterval];
    window.AudioContext = function () { return ctx; }; window.setInterval = f => { ticks.add(f); return f; }; window.clearInterval = f => ticks.delete(f);
    try {
      const audio = createAudio(); audio.setSettings({ sound, music: song }); audio.unlock();
      const total = off.length / STEP;
      const turn = i => { const t = off.currentTime; drive(audio, t, i); for (const f of ticks) f(); live = live.filter(r => r.b > t); let n = 0; for (const r of live) if (r.a <= t) n++; voices.peak = Math.max(voices.peak, n); voices.sum += n; voices.n++; };
      for (let i = 1; i < total; i++) off.suspend(i * STEP / RATE).then(() => { turn(i); off.resume(); });
      turn(0);
      const buf = await off.startRendering();
      return { buf, voices: { peak: voices.peak, mean: +(voices.sum / voices.n).toFixed(1) } };
    } finally { [window.AudioContext, window.setInterval, window.clearInterval] = real; }
  }
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
    for (let len = 2; len <= n; len <<= 1) { const w = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(w * k), s = Math.sin(w * k), a = i + k, b = a + len / 2, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
  }
  function measure(buf, from = 0) {
    const L = buf.getChannelData(0), R = buf.getChannelData(1), a = Math.floor(from * RATE), N = 2048, spec = new Float64Array(N / 2);
    let peak = 0, over = 0, first = -1, last = 0;
    for (let i = a; i < L.length; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > peak) peak = v; if (v >= 1) over++; if (v > 0.004) { if (first < 0) first = i; last = i; } }
    if (first < 0) return { peak: 0, over: 0, dur: 0, rms: -99, centroid: 0, phone: 0, spec: [] };
    let loud = 0, energy = 0, frames = 0;
    for (let i = first; i < last; i += N / 2) {
      const re = new Float64Array(N), im = new Float64Array(N); let e = 0;
      for (let k = 0; k < N; k++) { const v = ((L[i + k] ?? 0) + (R[i + k] ?? 0)) / 2; e += v * v; re[k] = v * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / N)); }
      loud = Math.max(loud, e / N); energy += e / N; frames++;
      fft(re, im); for (let k = 0; k < N / 2; k++) spec[k] += re[k] * re[k] + im[k] * im[k];
    }
    let num = 0, den = 0, high = 0; const bands = new Array(8).fill(0);
    for (let k = 1; k < N / 2; k++) { const f = k * RATE / N, m = spec[k]; num += f * m; den += m; if (f > 300) high += m; bands[Math.min(7, Math.max(0, Math.floor(Math.log2(f / 60))))] += m; }
    const db = v => +(10 * Math.log10(v + 1e-12)).toFixed(1);
    return { peak: +peak.toFixed(3), over, dur: +((last - first) / RATE).toFixed(2), rms: db(loud), mean: db(energy / frames), centroid: Math.round(num / den), phone: db(loud * high / den), spec: bands.map(b => +(b / den).toFixed(3)) };
  }
  function wav(buf) {
    const n = buf.length, v = new DataView(new ArrayBuffer(44 + n * 4)), put = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    put(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, n * 4, true);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) v.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true); }
    let s = ''; const u = new Uint8Array(v.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s);
  }
  const board = (over = {}) => ({ mode: 'story', run: { campaign: 'v5' }, chapter: 1, stage5: 1, phase: 'wave', t: 1, hero: { x: 0, z: -5 }, barn: { hp: 100, maxHp: 100 }, wave: { running: [{}] }, bosses: [], enemies: [], towers: [{ id: 7, plotId: 'A', type: 'sling', level: 3, form: 'gale', x: 0, z: -5 }], ...over });
  window.lab = { RATE, render, measure, wav, board, fx, v5, music };
});
const save = async (name, b64) => { if (!out || !b64) return; await mkdir(out, { recursive: true }); await writeFile(join(out, name.replace(/[^\w.-]/g, '_') + '.wav'), Buffer.from(b64, 'base64')); };
const line = (name, m) => console.log(name.padEnd(24), String(m.dur).padStart(5) + 's', 'peak ' + m.peak.toFixed(2), 'loud ' + String(m.rms).padStart(6), 'phone ' + String(m.phone).padStart(6), String(m.centroid).padStart(5) + 'Hz', m.over ? 'CLIP ' + m.over : '');

if (what === 'effects') {
  const rows = await page.evaluate(async want => {
    const { render, measure, wav, board, fx, v5 } = lab, jobs = [];
    const fam = Object.keys(fx.ENDINGS);
    const args = { place: fam.map(f => ['place ' + f, { family: f }]), bossTell: Object.keys(fx.TELLS).map(m => ['tell ' + m, { move: m }]), bossBlow: Object.keys(fx.BLOWS).map(m => ['blow ' + m, { move: m, throat: 128 }]), bossEnter: Object.keys(fx.THROAT).map(e => ['enter ' + e, { enemy: e }]),
      evolveForm: fam.flatMap(f => [['form ' + f, { family: f, level: 2 }], ['finale ' + f, { family: f, level: 3 }]]), resonanceOn: [['resonanceOn', { family: 'sling', pair: 'shroom' }]], resonanceOff: [['resonanceOff', { family: 'sling', pair: 'shroom' }]], tick: [['tick far', { near: 0, size: 1, n: 0 }], ['tick near', { near: 1, size: 1, n: 0 }]],
      fenceHit: [['fenceHit 1', { n: 1 }], ['fenceHit 2', { n: 2 }]], fall: [['fall small', { f: 138 }], ['fall big', { f: 95 }]], bolt: [['bolt', { n: 1 }], ['bolt coil', { n: 1.8 }]], rollHit: [['rollHit', { n: 8 }], ['rollHit boss', { n: 8, big: true, throat: 82 }]], bossPhase: [['bossPhase 2', { n: 2, enemy: 'boar' }], ['bossPhase 3', { n: 3, enemy: 'bear' }]], thief: [['thief', { n: 4 }], ['thief ant', { n: 1 }]], lines: [['lines', { n: 3 }]],
      heroLevel: [['grow level 2', { level: 2 }], ['grow level 6', { level: 6 }], ['grow level 9 body', { level: 9, evolved: true }]], draftOffer: [['grow offer', {}]], draftTaken: [['grow taken', { rank: 1 }], ['grow taken 2', { rank: 2 }]], secretLight: [['grow light', {}], ['grow light big', { big: true }]],
      ...Object.fromEntries(['secretBurst', 'secretSteam', 'secretShards', 'secretHoney', 'secretFire', 'sweepLow', 'sweepMid', 'sweepBig', 'rushDrums', 'bossCrack', 'bossBurst', 'stay', 'climbOver'].map(n => [n, [['grow ' + n, { n: 3 }]]])), streak: [1, 2, 3, 4].map(step => ['grow streak ' + step, { step }]), braced: [1, 2, 3].map(step => ['grow braced ' + step, { step }]), debut: [['grow debut', { family: 'sling' }]] };
    for (const name of Object.keys(fx.v5effects)) for (const [label, arg] of args[name] ?? [[name, {}]]) if (!want || label.includes(want)) jobs.push([name, label, arg]);
    const rows = [];
    for (const [name, label, arg] of jobs) {
      const { buf, voices } = await render(3.6, (audio, t, i) => { if (!i) { audio.update(board(), 0);} if (i === 4) audio.v5cue(name, arg); });
      rows.push([label, { ...measure(buf), voices: voices.peak }, wav(buf)]);
      if (label.startsWith('finale')) rows.push(['ending ' + arg.family, { ...measure(buf, 1.14), voices: voices.peak }, null]);
    }
    return rows;
  }, rest[0] ?? '');
  for (const [name, m, w] of rows) { line(name, m); await save(name, w); }
  // 헷갈릴 만큼 가까운 두 소리: 여덟 옥타브의 몫과 길이로 잰다.
  const far = (a, b) => a.spec.reduce((n, v, i) => n + Math.abs(v - b.spec[i]), 0) / 2 + Math.abs(Math.log2(a.dur / b.dur)) * 0.35;
  for (const group of [/^ending /, /^tell /, /^place /, /^enter /]) { const g = rows.filter(r => group.test(r[0])), near = g.flatMap((a, i) => g.slice(i + 1).map(b => [far(a[1], b[1]).toFixed(2), a[0], b[0]])).sort((a, b) => a[0] - b[0]).slice(0, 4); if (near.length) console.log('closest', group.source, near.map(x => x.join(' ')).join(' | ')); }
}
if (what === 'music') for (const stage of [1, 2, 3, 4, 5]) for (const [name, look] of [['rest', { phase: 'countdown' }], ['wave', {}], ['danger', { near: 14 }], ['boss', { boss: 1 }], ['boss3', { boss: 3 }], ['bell', { hp: 24, bellUsed: true, near: 6 }], ['stand', { hp: 8, bellUsed: true, near: 6 }]]) {
  const [m, voices, w] = await page.evaluate(async ([stage, look]) => {
    const { render, measure, wav, board } = lab, enemies = Array.from({ length: look.near ?? 0 }, (_, i) => ({ id: i, type: 'mouse', hp: 9, maxHp: 9, x: i % 4, z: -7 }));
    if (look.boss) enemies.push({ id: 99, type: 'boar', boss: true, hp: 5, maxHp: 10, phase: look.boss, x: 0, z: -22 });
    const { buf, voices } = await render(20, (audio, t) => { audio.update(board({ stage5: stage, phase: look.phase ?? 'wave', t: 1 + t, enemies, bellUsed: look.bellUsed, barn: { hp: look.hp ?? 100, maxHp: 100 } }), 0.02); }, { song: true, sound: false });
    return [measure(buf, 2), voices, wav(buf)];
  }, [stage, look]);
  line('stage ' + stage + ' ' + name, m); if (voices.peak > 10) console.log('  voices', voices); await save('music-' + stage + '-' + name, w);
}
if (what === 'play') {
  const stage = +(rest[0] ?? 1), span = +(rest[1] ?? 400);
  const r = await page.evaluate(async ([stage, span]) => {
    const { render, measure, wav } = lab, { play, planner } = await import('/tools/v5-bots.mjs');
    const ticks = []; let batch = [], state = null;
    const snap = s => ({ mode: s.mode, run: { campaign: 'v5' }, chapter: 1, stage5: s.stage5, phase: s.phase, t: s.t, hero: { x: s.hero.x, z: s.hero.z }, barn: { ...s.barn }, wave: { running: s.wave.running.map(() => 1) }, bosses: [],
      enemies: s.enemies.map(e => ({ id: e.id, type: e.type, x: e.x, z: e.z, d: e.d, hp: e.hp, maxHp: e.maxHp, boss: e.boss, elite: e.elite, home: e.home, sack: e.sack, pathId: e.pathId })), towers: s.towers.map(t => ({ id: t.id, plotId: t.plotId, type: t.type, level: t.level, form: t.form, x: t.x, z: t.z, stunned: t.stunned, disabled: t.disabled, beams: t.beams?.map(b => ({ heat: b.heat })) })) });
    // 봇은 매 초 생각하며 상태를 읽는다. 그때마다, 그리고 이벤트마다 사진을 찍는다.
    const think = planner(), watch = (e, s) => { if (!state || s.t !== state.t) { if (state) ticks.push([state, batch]); state = snap(s); batch = []; } batch.push(e); };
    const log = play({ stage, seed: 3, think: (s, sim, bag) => { if (!state || s.t - state.t > 0.09) { if (state) ticks.push([state, batch]); state = snap(s); batch = []; } return think(s, sim, bag); }, watch, limit: span });
    ticks.push([state, batch]);
    const count = {}; for (const [, b] of ticks) for (const e of b) count[e.type] = (count[e.type] ?? 0) + 1;
    let i = 0, cur = ticks[0][0];
    const seconds = Math.min(span, ticks.at(-1)[0].t + 5), levels = [];
    const { buf, voices } = await render(seconds, (audio, t) => { const pack = []; while (i < ticks.length && ticks[i][0].t <= t) { cur = ticks[i][0]; pack.push(...ticks[i][1]); i++; } audio.handle(pack, cur); audio.update({ ...cur, t: Math.max(cur.t, t) }, 0.023); }, { song: true });
    const L = buf.getChannelData(0), R = buf.getChannelData(1), W = lab.RATE * 10;
    for (let a = 0; a < L.length; a += W) { let p = 0, e = 0; for (let k = a; k < Math.min(L.length, a + W); k++) { p = Math.max(p, Math.abs(L[k]), Math.abs(R[k])); e += L[k] * L[k]; } levels.push([a / lab.RATE, +p.toFixed(2), +(10 * Math.log10(e / W + 1e-12)).toFixed(1)]); }
    return { log: [log.won, log.barn, log.wave, log.t, log.forms.length], count, m: measure(buf), voices, levels, wav: wav(buf) };
  }, [stage, span]);
  console.log(JSON.stringify(r.log), JSON.stringify(r.count)); line('stage ' + stage, r.m); console.log('voices', r.voices, '(27 + the beam is the ceiling)'); console.log(r.levels.map(l => l.join('/')).join('  ')); await save('play-' + stage, r.wav);
}
// 개미 예순에 초소 열다섯, 그 위에 진화와 보스와 도둑을 한 틱에 얹는다. 제일 시끄러울 수 있는 5초.
if (what === 'crowd') {
  const [m, voices, w] = await page.evaluate(async () => {
    const { render, measure, wav, board } = lab, enemies = Array.from({ length: 60 }, (_, i) => ({ id: i, type: 'ant', hp: 9, maxHp: 9, x: i % 7 - 3, z: -9 - i % 5 })), kinds = ['chestnut', 'mortar', 'rapid', 'sniper', 'bee', 'puff', 'jet', 'pinecone'];
    enemies.push({ id: 99, type: 'bear', boss: true, hp: 9, maxHp: 10, x: 0, z: -14 });
    const { buf, voices } = await render(8, (audio, t, i) => {
      const s = board({ stage5: 5, t: 1 + t, enemies }), e = [];
      if (t > 1 && t < 6) { for (let k = 0; k < 4; k++) e.push({ type: 'shot', kind: kinds[(i + k) % 8], owner: 7, x: k, z: -8 }, { type: 'hit', id: k, x: k, z: -9 }, { type: 'kill', id: 1000 + i * 9 + k, enemy: k ? 'ant' : 'mouse', x: k, z: -9 }); e.push({ type: 'explode', r: 2.6, power: 1, x: 0, z: -9 }, { type: 'chain', kind: 'coil', points: [[0, 0, -9]] }, { type: 'pulse', kind: 'chime', x: 0, z: -9 }, { type: 'trapPop', x: 0, z: -9 }); }
      if (i === 90) e.push({ type: 'evolve', towerId: 7, family: 'cannon', level: 3 }, { type: 'resonance', towerId: 7, on: true }, { type: 'thief', id: 3, sack: 4, x: 0, z: 0 }, { type: 'spawn', enemy: 'bear', boss: true, id: 99, x: 0, z: -14 }, { type: 'set', kind: 'pines', state: 'felled', x: 0, z: -9 }, { type: 'lastBell' }, { type: 'rollHit', count: 12, bossId: 99 });
      audio.handle(e, s); audio.update(s, 0.023);
    }, { song: true });
    return [measure(buf), voices, wav(buf)];
  });
  line('crowd', m); console.log('voices', voices); await save('crowd', w);
}
await browser.close(); server.close();
