// 5.0.0 본편의 음악 (docs/V5-DIRECTION.md F6, F7). 판마다 악기, 조, 빠르기, 북 장단이 다르고 가락은 phrases.js의 책에서 단조로 고른다.
// 층 여섯을 위험이 연다. 숨 돌리는 틈은 현 하나와 낮은 자리만, 웨이브는 북과 가락, 곳간이 가까울수록 재촉하는 층, 보스는 국면마다 북이 는다.
// 마지막 종이 울리면 가락이 빠지고, 곳간이 10 아래거나 보스가 문 앞이면 북만 남는다.
import { hz } from './synth.js';
import { planBar, NO_BASS } from './phrases.js';

// 층: 0 낮은 자리(받침과 바닥음) 1 가락 2 북 3 재촉 4 보스 북 5 쉬는 틈의 현
const BODY = 0, LEAD = 1, DRUMS = 2, RUSH = 3, WAR = 4, REST = 5;
// lead: 파형, 저역 문, 길이(초), 크기, 어택, 옥타브(반음), 윗소리(배수, 크기, 길이), 떨림. pad, bass도 같다. rest는 쉬는 틈의 현.
// 장단은 열여섯 칸. K 큰북 k 작은 큰북 | T 낮은 톰 t 높은 톰 | s 나무 테 | h 마른 씨앗.
const STAGES = [
  // 1판 갈림목: 하프, 느긋한 행군.
  { key: 0, bpm: 104, lead: { wave: 'triangle', lp: 2500, len: 0.5, gain: 0.115, attack: 0.002, shift: 0, over: [2, 0.034, 0.14] },
    pad: { wave: 'triangle', lp: 900, gain: 0.042, attack: 0.3 }, bass: { wave: 'triangle', lp: 620, gain: 0.15 }, rest: { wave: 'triangle', lp: 2100, gain: 0.062, len: 1.5 },
    drum: { kick: 118, tom: 150, rim: 1500, seed: 4300 },
    beats: [['K.....k.K.......', '..........T...t.', '....s.......s...', '..h...h...h...h.'], ['K.......K..k....', '......t.......T.', '....s.......s..s', '..h...h.h.....h.']],
    rush: { cell: '0.2.0.2.0.2.1.2.', wave: 'triangle', lp: 1500, len: 0.12, gain: 0.05, shift: -12 } },
  // 2판 두 갈래 능선: 마른 톱니 현, 앞으로 기우는 장단.
  { key: 2, bpm: 114, lead: { wave: 'sawtooth', lp: 1750, len: 0.27, gain: 0.088, attack: 0.012, shift: 0, over: [1.005, 0.03, 0.2] },
    pad: { wave: 'sawtooth', lp: 620, gain: 0.034, attack: 0.25 }, bass: { wave: 'sawtooth', lp: 520, gain: 0.13 }, rest: { wave: 'sawtooth', lp: 1050, gain: 0.04, len: 0.9 },
    drum: { kick: 132, tom: 178, rim: 1850, seed: 5200 },
    beats: [['K..k..K...K.....', '..............T.', '....s..s....s...', 'h.h.h.h.h.h.h.h.'], ['K..K....K.K.....', '......T.......t.', '....s.......s.s.', 'h.h.h.h.h.h.h.h.']],
    rush: { cell: '00.00.0.00.00.1.', wave: 'sawtooth', lp: 1150, len: 0.08, gain: 0.04, shift: -12 } },
  // 3판 안개 늪길: 밤 피리, 물먹은 북. 가장 느리고 비어 있다.
  { key: -5, bpm: 94, lead: { wave: 'sine', lp: 1500, len: 0.95, gain: 0.115, attack: 0.07, shift: 0, over: [2, 0.016, 0.5], breath: 0.02, wobble: [4.6, 14] },
    pad: { wave: 'sawtooth', lp: 430, gain: 0.044, attack: 0.55 }, bass: { wave: 'sine', lp: 400, gain: 0.19 }, rest: { wave: 'sine', lp: 1300, gain: 0.05, len: 2.4 },
    drum: { kick: 96, tom: 118, rim: 900, seed: 2700 },
    beats: [['K...........k...', '......T.........', '..........s.....', '....h.......h...'], ['K.........k.....', '...T..........t.', '........s.......', '....h.......h.h.']],
    rush: { cell: '0..1..0..1..0.1.', wave: 'sine', lp: 900, len: 0.2, gain: 0.075, shift: -12 } },
  // 4판 검은 솔밭: 유리 종, 언 테두리 소리.
  { key: -3, bpm: 110, lead: { wave: 'sine', lp: 4600, len: 0.85, gain: 0.082, attack: 0.003, shift: 12, over: [2.76, 0.03, 0.3] },
    pad: { wave: 'triangle', lp: 700, gain: 0.05, attack: 0.4 }, bass: { wave: 'triangle', lp: 420, gain: 0.17 }, rest: { wave: 'sine', lp: 3600, gain: 0.045, len: 2 },
    drum: { kick: 108, tom: 196, rim: 2600, seed: 6400 },
    beats: [['K.......k.K.....', '...........t....', 's.....s.....s...', '..h.h...h.h...h.'], ['K..k......K.....', '.............t.t', 's.....s...s.....', '..h.h...h.h...h.']],
    rush: { cell: '4.3.4.2.4.3.4.1.', wave: 'sine', lp: 4200, len: 0.1, gain: 0.034, shift: 0 } },
  // 5판 마지막 곳간: 낮은 톱니 금관, 쉬지 않는 북.
  { key: 4, bpm: 126, lead: { wave: 'sawtooth', lp: 1150, len: 0.36, gain: 0.12, attack: 0.03, shift: -12, over: [1.5, 0.035, 0.3] },
    pad: { wave: 'sawtooth', lp: 520, gain: 0.042, attack: 0.2 }, bass: { wave: 'sawtooth', lp: 400, gain: 0.17 }, rest: { wave: 'sawtooth', lp: 620, gain: 0.06, len: 1.2 },
    drum: { kick: 104, tom: 138, rim: 1300, seed: 3600 },
    beats: [['K.k.K...K.k.K...', '......T.......T.', '....s.......s...', '.h.h.h.h.h.h.h.h'], ['K...K.k.K...K.k.', '..T.......T...T.', '....s.......s..s', '.h.h.h.h.h.h.h.h']],
    rush: { cell: '0.0.0.0.0.0.1.0.', wave: 'sawtooth', lp: 820, len: 0.09, gain: 0.055, shift: -24 } },
].map(p => ({ ...p,
  leadOpts: { wave: p.lead.wave, lp: p.lead.lp, attack: p.lead.attack, ...(p.lead.wobble && { wobble: p.lead.wobble }) }, padOpts: { wave: p.pad.wave, lp: p.pad.lp, attack: p.pad.attack, hold: 0.78 },
  bassOpts: { wave: p.bass.wave, lp: p.bass.lp, attack: 0.014 }, restOpts: { wave: p.rest.wave, lp: p.rest.lp, attack: p.lead.attack }, rushOpts: { wave: p.rush.wave, lp: p.rush.lp, attack: 0.003 } }));
export const V5_SONGS = Object.freeze(STAGES.map(({ key, bpm, lead }) => Object.freeze({ key, bpm, wave: lead.wave })));
// 보스 북 (국면 1-3): 큰북과 톰. 앞 장단에 뒤 장단이 얹힌다.
const WARS = [['K.......K.......', '......T.......T.'], ['K..K..K.K..K..K.', '..t...T...t...T.'], ['K.K.K.K.K.K.K.K.', '.t.T.t.T.t.T.t.T']];
const songOf = stage => STAGES[Math.min(5, Math.max(1, stage | 0)) - 1];
export const keyOf = stage => songOf(stage).key;

// 판의 모습 -> 층마다 얼마나 열리나. danger 0-1, phase 0(보스 없음)-3, stand: 0 / 1 종이 울렸다 / 2 북만.
export function levelsOf({ mode, danger = 0, phase = 0, stand = 0 }) {
  if (stand === 2) return [0, 0, 0, 0, 1, 0];
  if (mode === 'rest') return [0.62, 0, 0, 0, 0, stand ? 0 : 1];
  const boss = phase > 0;
  return [stand ? 0.6 : 0.85, stand ? 0 : boss ? 0.62 : 0.72 + 0.28 * danger, boss ? 0.45 : 0.5 + 0.35 * danger, Math.max(boss ? 0.45 : 0, danger < 0.12 ? 0 : danger), boss ? 0.8 + 0.1 * phase : 0, 0];
}
const SOFT_LIMIT = 8;

export function createV5Score(synth) {
  const { ctx } = synth;
  // 층 -> 고비(정적) -> 먹먹함(700Hz) -> 진화 때 낮추는 문(synth.duck은 옛 악보의 것이라 따로 둔다).
  const dim = synth.bus(synth.duck, 1), muffle = ctx.createBiquadFilter(), gate = synth.bus(muffle, 1);
  muffle.type = 'lowpass'; muffle.Q.value = 0.5; muffle.frequency.value = 18000; muffle.connect(dim);
  const layers = Array.from({ length: 6 }, () => synth.bus(gate, 0));
  let song = STAGES[0], stage = 1, seed = 4001, want = { mode: 'rest', danger: 0, phase: 0, stand: 0 }, levels = levelsOf(want), shown = [], beatLen = 60 / 104;
  let next = 0, step = 0, timer = null, plan = null, fresh = true, over = false, dimmed = { until: 0, to: 1 }, hit = 0, silentTo = 0;
  const ends = new Float64Array(64); let booked = 0;
  const book = end => { ends[booked] = end; booked = (booked + 1) % ends.length; };
  const room = t => { let n = 0; for (const e of ends) if (e > t) n++; return n < SOFT_LIMIT; };
  const tone = (layer, t, pri, f, dur, gain, opts) => { synth.instrument('music', layers[layer], t, pri).tone(f, dur, gain, opts); book(t + dur); };
  const noise = (layer, t, pri, f, dur, gain, opts) => { synth.instrument('music', layers[layer], t, pri).noise(f, dur, gain, opts); book(t + dur); };

  function fade(t) {
    levels = levelsOf(want);
    for (let i = 0; i < 6; i++) if (shown[i] !== levels[i]) {
      // 북만 남는 때와 층이 새로 열리는 때는 곧장, 잦아드는 것은 천천히.
      layers[i].gain.setTargetAtTime(levels[i], t, want.stand === 2 && !levels[i] ? 0.1 : levels[i] > (shown[i] ?? 0) ? 0.14 : 0.5);
      shown[i] = levels[i];
    }
  }
  // look: { stage, mode, danger, phase, stand }. 새 모습은 다음 박에 걸린다.
  function set(look) {
    if (look.stage !== stage) { stage = look.stage; song = songOf(stage); seed = 4000 + stage * 613; step = 0; plan = null; beatLen = 60 / song.bpm; fresh = true; }
    if (look.phase > want.phase || (look.mode === 'wave' && want.mode === 'rest')) hit = look.phase ? 2 : 1;
    want = look;
    if (timer === null) fade(ctx.currentTime);
  }
  function kick(layer, t, f, g, dur) { tone(layer, t, 4, f, dur, g, { to: f * 0.42, attack: 0.002 }); if (room(t)) tone(layer, t, 3, f * 4.2, 0.075, g * 0.42, { wave: 'triangle', to: f * 2.9, attack: 0.001 }); if (room(t)) noise(layer, t, 3, 860, 0.045, g * 0.9, { to: 420, q: 0.7, attack: 0.001 }); }
  function schedule(n, t) {
    const beat = n & 15, bar = n >> 4;
    if (!(n & 3)) fade(t);
    if (!plan || plan.bar !== bar) {
      const song4 = planBar(seed, bar, 2), rest = planBar(seed, bar, 0);
      plan = { bar, chord: song4.chord, cell: song4.cell, lift: song4.lift, flip: song4.flip, bass: want.phase ? song4.bass : planBar(seed, bar, 1).bass, arp: rest.arp, drums: song.beats[(bar >> 1) & 1], last: (bar & 3) === 3 };
    }
    const { chord } = plan, tones = chord[3], k = song.key, rest = want.mode === 'rest', on = i => levels[i] > 0.02;
    if (on(BODY)) {
      if (!beat || fresh) {
        const len = beatLen * (16 - beat) * (rest ? 0.31 : 0.265); // 다음 마디에 걸쳐 끊기지 않는다
        for (let i = 1; i < 3; i++) tone(BODY, t, 2, hz(chord[i] + k), len, song.pad.gain, song.padOpts);
      }
      const semi = rest ? (beat ? NO_BASS : 0) : plan.bass.semi[beat];
      if (semi !== NO_BASS) tone(BODY, t, 5, hz(chord[0] + semi + k), beatLen * (rest ? 4.4 : plan.bass.len[beat]), song.bass.gain * (rest ? 0.7 : 1), song.bassOpts);
    }
    fresh = false;
    if (on(LEAD) && !(beat & 1)) {
      let d = plan.cell[beat >> 1];
      if (d >= 0) {
        if (plan.flip) d = 4 - d;
        const L = song.lead, f = hz(tones[d] + k + L.shift + (plan.lift && L.shift < 0 ? 12 : 0));
        tone(LEAD, t, 6, f, L.len, L.gain * (beat & 3 ? 0.86 : 1), song.leadOpts);
        if (room(t)) tone(LEAD, t, 1, f * L.over[0], L.over[2], L.over[1], { attack: L.attack, wave: L.wave === 'sawtooth' ? 'sawtooth' : 'sine', lp: L.lp });
        if (L.breath && room(t)) noise(LEAD, t, 1, f * 2, 0.22, L.breath, { attack: 0.05, q: 2 });
      }
    }
    if (on(REST) && plan.arp[beat] >= 0 && !(beat & 1) && (stage !== 3 || !(beat & 3)) && (n & 31) < 28) tone(REST, t, 3, hz(tones[plan.arp[beat]] + k + (song.lead.shift < 0 ? -12 : 0)), beatLen * song.rest.len * 0.6, song.rest.gain, song.restOpts);
    if (on(RUSH)) {
      const c = song.rush.cell[beat];
      if (c !== '.') tone(RUSH, t, 3, hz(tones[+c] + k + song.rush.shift), song.rush.len, song.rush.gain * (beat & 3 ? 0.75 : 1), song.rushOpts);
    }
    const D = song.drum;
    if (on(DRUMS)) {
      const [K, T, S, H] = plan.drums, roll = plan.last && beat >= 12;
      if (K[beat] !== '.') kick(DRUMS, t, D.kick, K[beat] === 'K' ? 0.2 : 0.12, 0.2);
      const tom = roll ? 'TtTT'[beat - 12] : T[beat];
      if (tom !== '.') tone(DRUMS, t, 4, tom === 'T' ? D.tom : D.tom * 1.45, 0.2, 0.13, { to: D.tom * 0.62, attack: 0.002 });
      if (S[beat] !== '.') noise(DRUMS, t, 4, D.rim, 0.05, 0.12, { to: D.rim * 0.6, q: 1.5, attack: 0.001 });
      if (H[beat] !== '.' && room(t)) noise(DRUMS, t, 1, D.seed, 0.035, 0.05 * (beat & 3 ? 1 : 1.3), { to: D.seed * 0.7, q: 1.2, attack: 0.002 });
    }
    if (on(WAR)) {
      const alone = want.stand === 2, [K, T] = WARS[Math.max(1, want.phase, alone ? 2 + plan.last : 0) - 1];
      if (K[beat] !== '.') kick(WAR, t, 88, alone ? 0.27 : 0.21, 0.3);
      if (T[beat] !== '.') { tone(WAR, t, 4, T[beat] === 'T' ? 142 : 205, 0.17, 0.14, { to: 84, attack: 0.002 }); if (room(t)) noise(WAR, t, 2, 1050, 0.045, alone ? 0.2 : 0.12, { to: 520, q: 0.8, attack: 0.001 }); }
    }
    if (hit && !(n & 3)) { tone(hit === 2 || want.stand === 2 ? WAR : DRUMS, t, 5, 98, 0.5, 0.2, { to: 40, attack: 0.002 }); hit = 0; }
  }
  function tick() {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (next < now) { const missed = Math.ceil((now - next) / (beatLen / 4)); next += missed * beatLen / 4; step += missed; fresh = true; }
    while (next < now + 0.12) { if (over || next < silentTo) { step++; fresh = true; } else schedule(step++, next); next += beatLen / 4; }
  }
  function run(on) {
    if (on === (timer !== null)) return;
    if (on) { next = ctx.currentTime + 0.025; fresh = true; tick(); timer = setInterval(tick, 25); }
    else { clearInterval(timer); timer = null; synth.clear('music'); }
  }
  // 음악을 to까지 낮추고 seconds 뒤에 돌려준다. 겹치면 더 낮은 쪽, 더 늦은 쪽.
  function duck(to = 0.5, seconds = 0.7) {
    const t = ctx.currentTime, still = dimmed.until > t;
    dimmed = { until: Math.max(still ? dimmed.until : 0, t + seconds), to: still ? Math.min(dimmed.to, to) : to };
    dim.gain.cancelScheduledValues(t); dim.gain.setTargetAtTime(dimmed.to, t, 0.025); dim.gain.setTargetAtTime(1, dimmed.until, 0.2);
  }
  // 정적: 지금 끊고 seconds 뒤 다음 박부터 다시 연주한다.
  function silence(seconds, back = 0.12) {
    const t = ctx.currentTime;
    silentTo = Math.max(silentTo, t + seconds);
    gate.gain.cancelScheduledValues(t); gate.gain.setTargetAtTime(0, t, 0.012); gate.gain.setTargetAtTime(1, silentTo, back);
  }
  // 짐: 400ms에 700Hz로 먹먹해지고 2.3초에 잦아든다.
  function drown() { const t = ctx.currentTime; muffle.frequency.cancelScheduledValues(t); muffle.frequency.setValueAtTime(6000, t); muffle.frequency.exponentialRampToValueAtTime(700, t + 0.4); gate.gain.cancelScheduledValues(t); gate.gain.setTargetAtTime(0.55, t, 0.1); gate.gain.setTargetAtTime(0, t + 1.1, 0.45); ending = t + 2.6; }
  let ending = 0;
  // 이김: 음악이 비켜서고 다시 오지 않는다.
  function bow() { const t = ctx.currentTime; gate.gain.cancelScheduledValues(t); gate.gain.setTargetAtTime(0, t, 0.08); ending = t + 0.4; }
  function open() { const t = ctx.currentTime; over = false; ending = silentTo = 0; dimmed = { until: 0, to: 1 }; for (const [p, v] of [[muffle.frequency, 18000], [gate.gain, 1], [dim.gain, 1]]) { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, 0.02); } fresh = true; }
  const settle = () => { if (ending && ctx.currentTime >= ending) over = true; };
  return { set, run, duck, silence, drown, bow, open, settle, get key() { return song.key; } };
}
