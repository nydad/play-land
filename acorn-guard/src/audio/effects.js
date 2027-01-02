import { clamp, hz } from './synth.js';
import { WILD_EFFECTS } from './wild/index.js';

// Root note (midi) of each leader's entrance sting; a leader with no entry (a new one) takes 51.
const STING_ROOT = { boar: 46, moleking: 47, crowking: 52, kingbeetle: 45, bear: 43, antking: 48, frostfox: 55, owl: 53, hedgeking: 49, tiger: 41 };
function tune(s, notes, step, { at = 0, gain = 0.10, dur = 0.26, wave = 'triangle' } = {}) {
  notes.forEach((m, i) => {
    if (m != null) s.tone(hz(m), dur, gain, { at: at + i * step, wave, lp: 2100 });
  });
}

function bell(s, f, at = 0, gain = 0.105, dur = 0.3) {
  s.tone(f, dur, gain, { at });
  s.tone(f * 2.71, dur * 0.32, gain * 0.2, { at, priority: -1 });
}

function knock(s, at = 0, gain = 0.12) {
  s.tone(375, 0.08, gain, { wave: 'triangle', to: 160, at });
  s.noise(980, 0.032, gain * 0.8, { at, q: 1.8 });
}

function boom(s, weight, at = 0) {
  const dur = 0.15 + weight * 0.22;
  s.tone(174 - 33 * weight, dur, 0.13 + weight * 0.10, { to: 66 - 25 * weight, at });
  s.noise(2000 - 450 * weight, dur * 0.85, 0.21 + weight * 0.15,
    { to: 220, filter: 'lowpass', at });
  s.noise(680, dur * 1.2, 0.14 * weight, { to: 320, at: at + 0.026, priority: -1 });
}

function buzz(s, f, dur) {
  s.tone(f, dur, 0.09, { wave: 'sawtooth', to: f * 0.8, lp: f * 4.6,
    attack: 0.024, hold: 0.35, wobble: [34, 65] });
}

function zap(s, power) {
  s.noise(2900, 0.08 * power, 0.17, { to: 800, q: 1.25 });
  s.tone(980 / power, 0.085 * power, 0.076,
    { wave: 'square', to: 165 / power, lp: 2400, wobble: [58, 105] });
}

function pop(s, f, gain = 0.12, { at = 0, priority = 0 } = {}) {
  s.tone(f, 0.115, gain, { to: f * 0.37, at, priority });
  s.tone(f * 1.45, 0.035, gain * 0.44, { to: f * 1.85, wave: 'triangle', at, priority: priority - 1 });
}

function wing(s, f = 1250) {
  s.noise(f, 0.13, 0.12, { to: 340, attack: 0.025 });
  s.noise(f * 1.5, 0.12, 0.09, { at: 0.085, to: 680 });
}

function brass(s, midi, at, dur, gain) {
  const f = hz(midi);
  s.tone(f * 0.96, dur, gain, { at, wave: 'sawtooth', to: f, lp: f * 4,
    attack: 0.032, hold: 0.48, wobble: [5.6, 9] });
}

function salute(s, melody, step) {
  melody.forEach((n, i) => {
    if (n == null) return;
    brass(s, n, i * step, i === melody.length - 1 ? 0.48 : step * 0.92, 0.092);
  });
  const end = (melody.length - 1) * step;
  bell(s, hz(melody.at(-1) + 12), end + 0.015, 0.07, 0.65);
  s.tone(hz(50), 0.55, 0.085, { at: end, wave: 'triangle' });
}

const PENTA = [0, 2, 4, 7, 9];
// 3.6.0 the 777's coin cascade: down the pentatonic scale from a high D.
const SLOT_COINS = [98, 93, 91, 88, 86, 81, 79, 74];
// 3.6.0 the coin bells after a caught toad's cue, and a king's.
const TOAD_BELLS = [93, 90, 86, 81], TOAD_KING_BELLS = [93, 90, 86, 81, 78];
// 3.4.0 짚 허수아비: the decoy's knock, lower and fuller than knock().
function thump(s, at = 0, gain = 0.1) {
  s.tone(300, 0.1, gain, { wave: 'triangle', to: 120, at });
  s.noise(760, 0.04, gain * 0.8, { at, q: 1.6 });
}
// 3.4.0 n: a count the caller keeps (the bursts so far, a tower's id), so the bells walk the pentatonic scale with no random draw.
const pentaBell = (s, root, n, k, at, gain, dur) => bell(s, hz(root + PENTA[(n + k) % 5]), at, gain, dur);
// 6.0.0 the run of a sweep: the pentatonic scale climbed a step at a time, three octaves and a bit.
const climb = n => 67 + PENTA[n % 5] + 12 * Math.floor(n / 5);
export const effects = {
  // ---- docs/V6.md section 12: a block a worker. The calls are audio/index.js's ----
  // dust: the balls roll (a beat each call, every .3 s; k 0..1: how many of them): a soft tumbling drum and the scurry over the dirt.
  dustRun(s, k = 0) {
    for (let i = 0; i < 3; i++) s.tone(118 - 14 * i, 0.09, 0.03 + 0.045 * k, { to: 62, wave: 'triangle', at: i * 0.1 });
    s.noise(900, 0.3, 0.10 + 0.10 * k, { to: 600, q: 0.8, attack: 0.05, hold: 0.4 });
    s.noise(3100, 0.05, 0.03 + 0.03 * k, { q: 1.4, at: 0.06 }); s.noise(2600, 0.05, 0.03 + 0.03 * k, { q: 1.4, at: 0.19 });
  },
  // A ball bursts (k: which of its horde, 0 the first): each one a step higher than the one before, so a horde goes pop, pop, pop up the scale.
  dustOpen(s, k = 0) {
    const f = hz(62 + PENTA[Math.min(4, k + (k > 1 ? 1 : 0))]);
    boom(s, 0.5); s.tone(f * 1.6, 0.2, 0.28, { to: f * 0.5 }); pop(s, f * 2, 0.155);
    s.noise(1700 + 260 * k, 0.24, 0.28, { to: 420, attack: 0.004 });
    s.noise(4200, 0.16, 0.045, { to: 1500, at: 0.05, q: 0.8 });
    bell(s, f * 4, 0.02, 0.035, 0.18);
  },
  // A mass of heavy bodies walks: one thud a beat (k 0..1: how many).
  massStep(s, k = 0) { s.tone(84, 0.16, 0.08 + 0.1 * k, { to: 44, wave: 'triangle' }); s.noise(190, 0.14, 0.08 + 0.08 * k, { to: 110, filter: 'lowpass' }); s.noise(700, 0.05, 0.1 + 0.1 * k, { to: 380, q: 1.2 }); },
  // hands: the crowd knocks against him (n: how many he holds, the knock climbs with them; -1: his strength is going, two quick ticks), the whole row goes over
  // (k 0..1: the strength he had used: the longer he dared, the more bells), they bowl him over, a pot on n animals, teeth in the door (k 0..1: how near the
  // bite), the bite that did not come.
  holdOn(s, n = 0) {
    if (n < 0) { [0, 0.075].forEach(at => { s.tone(1180, 0.045, 0.085, { to: 940, wave: 'triangle', at }); s.noise(2400, 0.02, 0.06, { at, q: 2 }); }); return; }
    const k = Math.min(1, n / 80), f = hz(59 + PENTA[Math.floor(n / 12) % 5] + 12 * Math.floor(Math.floor(n / 12) / 5));
    s.tone(f, 0.075, 0.2 + 0.05 * k, { wave: 'triangle', to: f * 0.52 });
    s.noise(820 + 500 * k, 0.035, 0.17, { q: 1.7 });
    if (k > 0.25) s.tone(f * 1.34, 0.06, 0.1, { wave: 'triangle', to: f * 0.7, at: 0.045 });
  },
  topple(s, k = 0) {
    const n = 5 + Math.round(4 * k);
    for (let i = 0; i < n; i++) {
      const at = 0.055 * i * (1 - 0.035 * i), f = 420 - 34 * i + 60 * (i % 2);
      s.tone(f, 0.085, 0.13 - 0.005 * i, { wave: 'triangle', to: f * 0.42, at });
      s.noise(1250 - 90 * i, 0.04, 0.12, { to: 420, at, q: 1.3, priority: i % 2 ? -1 : 0 });
    }
    boom(s, 0.5 + 0.5 * k, 0.05);
    [81, 86, 90, 93].slice(0, 2 + Math.round(2 * k)).forEach((m, i) => bell(s, hz(m), 0.3 + 0.07 * i, 0.07, 0.42));
  },
  bowledOver(s) {
    s.tone(1250, 0.46, 0.1, { to: 250, wave: 'sine', wobble: [13, 90], attack: 0.015, hold: 0.5 });
    s.noise(700, 0.3, 0.08, { to: 240, filter: 'lowpass', at: 0.08 });
    thump(s, 0.44, 0.13); pop(s, 620, 0.06);
  },
  potBig(s, n = 20) {
    const k = Math.min(1, n / 80);
    pop(s, 390 + 90 * k, 0.15);
    s.tone(390, 0.34, 0.13, { to: 138, wobble: [11, 140], at: 0.03 });
    s.noise(780, 0.3, 0.16, { to: 240, filter: 'lowpass', at: 0.05 });
    if (k > 0.3) boom(s, 0.9 * k, 0.02);
    [74, 78, 81, 86, 90, 93].slice(0, 2 + Math.round(4 * k)).forEach((m, i) => bell(s, hz(m), 0.16 + 0.06 * i, 0.06 + 0.03 * k, 0.4));
  },
  gnaw(s, k = 0) {
    const n = k > 0.55 ? 3 : 2, gap = k > 0.55 ? 0.066 : 0.1;
    for (let i = 0; i < n; i++) s.noise(2500 - 420 * (i % 2) + 500 * k, 0.05, 0.55 + 0.25 * k, { to: 1250, at: i * gap, q: 1.9 });
    knock(s, 0, 0.09 + 0.07 * k);
  },
  doorStart(s) { [0, 0.12].forEach(at => knock(s, at, 0.2)); s.noise(1900, 0.09, 0.16, { to: 900, at: 0.02, q: 1.6 }); },
  doorSaved(s) {
    knock(s, 0, 0.1);
    [74, 78, 81].forEach((m, i) => brass(s, m, 0.05 + i * 0.07, i === 2 ? 0.26 : 0.065, 0.06));
    bell(s, hz(93), 0.22, 0.06, 0.4);
  },
  // combine: the gift opens, two halves meet, one card follows another.
  // (Paper torn in two short pulls, the knot's pop, three bells on their way up.)
  giftOpen(s) {
    s.noise(3600, 0.09, 0.1, { to: 5200, q: 0.8 }); s.noise(2600, 0.16, 0.13, { to: 5600, q: 0.7, at: 0.1 });
    pop(s, 620, 0.1);
    [81, 86, 90].forEach((n, i) => bell(s, hz(n), 0.22 + 0.085 * i, 0.085, i === 2 ? 0.7 : 0.3));
  },
  // The card's high note falls and the tower's low one climbs while the card flies (0.46 s and the squat); they meet with a boom in a third note, a wide
  // bright chord over it. As long as the moment: view/form-fx.js.
  combine(s, late = 0) {
    s.tone(hz(93), 0.56 + late, 0.085, { to: hz(81), wave: 'triangle', attack: 0.02, hold: 0.4 });
    s.tone(hz(57), 0.56 + late, 0.12, { to: hz(69), wave: 'triangle', attack: 0.05, hold: 0.45 });
    s.noise(700, 0.56 + late, 0.09, { to: 4200, attack: 0.5 + late });
    const at = 0.62 + late;
    boom(s, 1.25, at); knock(s, at + 0.03, 0.16);
    [62, 69, 74, 78].forEach((n, i) => brass(s, n, at + 0.02 * i, 0.5, 0.072));
    [86, 90, 93, 98].forEach((n, i) => bell(s, hz(n), at + 0.07 + 0.06 * i, 0.075, 0.75));
    s.tone(hz(38), 0.8, 0.14, { at, wave: 'triangle' });
  },
  // A step of the sweep's scale and its fifth, a beat after the card that set it off.
  cardLink(s) { const n = climb(8); pop(s, hz(n) * 0.5, 0.06); bell(s, hz(n), 0.18, 0.07, 0.3); bell(s, hz(n + 7), 0.27, 0.065, 0.45); },
  // A combined card at work: a soft thud and a rising pair of notes, another step of the scale for every card (n: its place in the list).
  cardBig(s, n = 0) {
    const low = climb(n % 6);
    thump(s, 0, 0.11); s.noise(900, 0.16, 0.08, { to: 260, filter: 'lowpass' });
    s.tone(hz(low - 12), 0.14, 0.07, { wave: 'triangle' }); bell(s, hz(low), 0.05, 0.055, 0.22); bell(s, hz(low + 7), 0.11, 0.05, 0.32);
  },
  // feel: a second of quiet, then the felled leader's weight and the acorns coming down; the long breath out when he got in; a wave dared early.
  lastThud(s) { s.tone(74, 0.5, 0.34, { to: 30, wave: 'sine', at: 1.0 }); s.noise(160, 0.35, 0.22, { to: 60, filter: 'lowpass', at: 1.0 }); },
  acornRain(s) { for (let i = 0; i < 16; i++) s.tone(1180 + 190 * ((i * 7) % 5), 0.07, 0.045, { to: 820, wave: 'triangle', at: 1.18 + 0.078 * i + 0.02 * ((i * 3) % 4) }); },
  lastSigh(s) { s.noise(520, 0.9, 0.07, { to: 180, filter: 'lowpass', attack: 0.25, at: 0.15 }); s.tone(330, 0.5, 0.05, { to: 247, wave: 'triangle', at: 0.2 }); },
  // late: the last leader calls (a horn of his own, low and then up, and a stamp); he falls and the field goes over after him for `time` s (wooden blocks that
  // tumble faster and higher, over a roll that swells); the last one is down: the chord everybody knows from the sweep, twice as wide, and acorn bells.
  finaleCall(s) { brass(s, 45, 0, 0.3, 0.12); brass(s, 50, 0.26, 0.2, 0.11); brass(s, 57, 0.44, 0.6, 0.12); boom(s, 1, 0.44); s.noise(300, 0.7, 0.13, { to: 130, filter: 'lowpass', attack: 0.08, hold: 0.4, at: 0.44 }); },
  finaleRoll(s, time = 1) {
    boom(s, 1.3); s.tone(62, 0.6, 0.22, { to: 32 });
    s.noise(240, time + 0.25, 0.17, { to: 1500, filter: 'lowpass', attack: 0.7 * time, hold: 0.2, at: 0.05 });
    const n = Math.round(9 + 8 * time);
    for (let i = 0; i < n; i++) { const u = i / n, at = 0.08 + time * (1 - (1 - u) ** 1.5); s.tone(hz(climb(Math.floor(u * 11)) - 12), 0.1, 0.05 + 0.03 * u, { wave: 'triangle', at }); s.noise(900 + 1100 * u, 0.035, 0.07 + 0.05 * u, { q: 1.6, at }); }
  },
  finaleEnd(s, n = 30) {
    const k = Math.min(1, n / 90);
    boom(s, 0.9 + 0.5 * k); knock(s, 0.02, 0.15);
    [62, 69, 74, 78, 81].forEach((m, i) => brass(s, m, 0.015 * i, 0.55 + 0.3 * k, 0.07));
    [86, 90, 93, 98, 102].slice(0, 3 + Math.round(2 * k)).forEach((m, i) => bell(s, hz(m), 0.06 + 0.06 * i, 0.07, 0.7));
  },
  dare(s) { for (let i = 0; i < 4; i++) s.tone([392, 494, 587, 784][i], 0.11, 0.085, { wave: 'triangle', at: i * 0.055 }); },
  // ---- 6.0.0 떼 ----
  // The burrow rumbles before a horde (a beat of low drums that quickens: n 0..), the horde breaks out.
  hordeRumble(s, n = 0) {
    for (let i = 0; i < 3 + n; i++) s.tone(92 - 4 * (i % 2), 0.13, 0.075 + 0.02 * n, { to: 48, wave: 'triangle', at: i * (0.17 - 0.025 * n) });
    s.noise(210, 0.5, 0.11 + 0.03 * n, { to: 120, filter: 'lowpass', attack: 0.06, hold: 0.3 });
    for (let i = 0; i < 3 + n; i++) s.noise(620, 0.07, 0.13 + 0.03 * n, { to: 360, q: 1.1, at: i * (0.17 - 0.025 * n) });
  },
  hordeStart(s) {
    boom(s, 0.7);
    s.noise(420, 0.7, 0.2, { to: 150, filter: 'lowpass', attack: 0.04, hold: 0.35, at: 0.05 });
    brass(s, 57, 0.06, 0.16, 0.08); brass(s, 62, 0.24, 0.3, 0.085);
  },
  // The falls of a sweep: one bright step of the scale for every few bodies, higher and fuller as the count climbs (n: the step).
  sweepStep(s, n = 0) {
    const k = Math.min(15, n), f = hz(climb(k));
    pop(s, f * 0.5, 0.07); bell(s, f, 0.005, 0.07 + 0.002 * k, 0.24);
    if (k > 6) bell(s, hz(climb(k) + 7), 0.03, 0.035, 0.2);
  },
  // The count passes 20, 40, 80: a chord, wider each time, over a soft boom.
  sweepTier(s, tier = 1) {
    boom(s, 0.35 + 0.25 * tier);
    tune(s, [74, 78, 81, 86, 90].slice(0, 2 + tier), 0.035, { gain: 0.075, dur: 0.42 });
    if (tier > 1) bell(s, hz(93), 0.16, 0.055, 0.5);
  },
  // Swept clean: a short rising call and a shower of acorn bells.
  // (late: after the chord of its own last tier.)
  sweptClean(s, late = 0) {
    [69, 74, 78, 81].forEach((n, i) => brass(s, n, late + i * 0.07, i === 3 ? 0.42 : 0.07, 0.078));
    SLOT_COINS.slice(0, 7).forEach((n, i) => bell(s, hz(n), late + 0.24 + i * 0.05, 0.045, 0.24));
  },
  // 휘청!: a dry crack, a heavy thud under it, three acorn bells flying out, then the head going round (two slow wobbles, lower the more quarters are gone).
  bossStagger(s, n = 1) {
    const low = 1 - 0.06 * Math.min(3, n - 1);
    s.noise(3400, 0.07, 0.26, { to: 900, q: 1.2 }); s.noise(1500, 0.12, 0.2, { to: 300, at: 0.03, filter: 'lowpass' });
    boom(s, 1.1, 0.05);
    [88, 91, 95].forEach((m, i) => bell(s, hz(m), 0.14 + 0.055 * i, 0.055, 0.3));
    for (let i = 0; i < 2; i++) s.tone(620 * low, 0.34, 0.05, { to: 430 * low, wave: 'triangle', at: 0.34 + 0.32 * i, wobble: [7, 40], lp: 2400 });
  },
  // A fallen leader hits the ground: the deepest thump of the field, and what it shook loose.
  bossThud(s) {
    boom(s, 1.35); s.tone(70, 0.5, 0.2, { to: 34 });
    thump(s, 0.13, 0.11); s.noise(520, 0.5, 0.13, { to: 160, filter: 'lowpass', attack: 0.03, at: 0.06 });
  },
  // A tower wakes: a breath in, a low bloom and five bells going up.
  awakening(s, tier = 1) {
    s.noise(600, 0.34, 0.09, { to: 3600, attack: 0.28 });
    s.tone(hz(50), 0.7, 0.11, { at: 0.2, wave: 'triangle' });
    (tier > 1 ? [69, 74, 78, 81, 86, 90] : [69, 74, 78, 81, 86]).forEach((n, i) => bell(s, hz(n), 0.18 + i * 0.055, 0.07, 0.55));
    brass(s, 74, 0.2, 0.4, 0.06); brass(s, 78, 0.26, 0.4, 0.05);
  },
  // An ordinary crowd stands at the barn's door: two dry knocks on its boards and a short worried note (k 0..1: how many of them).
  barnNear(s, k = 0) {
    knock(s, 0, 0.1 + 0.05 * k); knock(s, 0.13, 0.085 + 0.05 * k);
    s.tone(hz(69), 0.11, 0.055 + 0.03 * k, { to: hz(68), wave: 'triangle', at: 0.05 });
    s.tone(hz(66), 0.14, 0.055 + 0.03 * k, { to: hz(64), wave: 'triangle', at: 0.2 });
  },
  // A leader bit the barn, by the size of its bite (0 to 2, view/danger.js).
  barnBite(s, k = 0) { if (k) boom(s, 0.6 + 0.5 * k); else knock(s, 0, 0.16); effects.leak(s); if (k > 1) { brass(s, 50, 0.3, 0.3, 0.1); brass(s, 46, 0.58, 0.5, 0.11); } },
  // A rule card did its thing: a small cheerful plink. And the cards that knock somebody over, and the barn's kick.
  card(s, n = 0) { pop(s, 760, 0.05); pentaBell(s, 79, n, 0, 0.02, 0.045, 0.2); },
  cardThump(s) { thump(s, 0, 0.13); s.noise(500, 0.14, 0.1, { to: 170, filter: 'lowpass' }); },
  cardKick(s) { boom(s, 0.8); s.tone(300, 0.3, 0.1, { to: 980, wave: 'triangle', at: 0.04 }); bell(s, hz(86), 0.2, 0.06, 0.4); },
  // ---- 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘") ----
  // 쇠똥구리: the snowball bursts (a crunch of packed snow) or melts (a short hiss).
  crunch(s) {
    s.noise(1100, 0.15, 0.15, { to: 240, filter: 'lowpass' });
    s.noise(2600, 0.06, 0.06, { q: 1.4, at: 0.012 });
  },
  hiss: s => s.noise(5200, 0.3, 0.045, { to: 3000, attack: 0.05, q: 0.9 }),
  // 지렁이: the "뽁" of a split, a pop pitched up.
  wormPop: s => pop(s, 1350, 0.085),
  // 고라니: the squeaky bleat when it is held.
  bleat(s) {
    s.tone(1150, 0.15, 0.045, { to: 1480, wave: 'triangle', wobble: [26, 45], lp: 3200 });
    s.tone(1480, 0.11, 0.032, { to: 1080, wave: 'triangle', at: 0.13, lp: 3200 });
  },
  // 오소리: claws in the dirt while it digs, and the deep thump of breaking out at the barn's door.
  scratch(s) {
    s.noise(3000, 0.06, 0.04, { to: 1300, q: 2 });
    s.noise(2300, 0.055, 0.032, { to: 1000, q: 2, at: 0.085 });
  },
  breach(s) {
    thump(s, 0, 0.13);
    s.tone(112, 0.32, 0.14, { to: 50 });
    s.noise(520, 0.26, 0.12, { to: 150, filter: 'lowpass', at: 0.02 });
  },
  // 청개구리: "개굴" as it takes a tower's colour, a step higher for each family along the build bar (TOWER_ORDER).
  croak(s, k = 0) {
    const f = hz(50 + 2 * Math.max(0, k));
    s.tone(f, 0.075, 0.07, { wave: 'sawtooth', lp: f * 5, to: f * 1.3 });
    s.tone(f * 1.2, 0.1, 0.07, { wave: 'sawtooth', lp: f * 5, to: f * 0.9, at: 0.1 });
  },
  // ---- 3.4.0 민들레 홀씨포 (owner: "초소 2종류 발굴해봐") ----
  // The launch: a soft breathy "fff" and a tiny pip.
  puff(s) {
    s.noise(2400, 0.12, 0.09, { to: 900, attack: 0.02, q: 1.2 });
    s.tone(880, 0.06, 0.05, { to: 1320, wave: 'triangle' });
  },
  // The burst: an airy "fwoof" and two quiet pentatonic bells an octave up; fluff's is louder with three.
  puffBurst(s, n = 0) {
    s.noise(3500, 0.18, 0.08, { to: 700, filter: 'lowpass' });
    for (let k = 0; k < 2; k++) pentaBell(s, 84, n, k, 0.04 + 0.07 * k, 0.035, 0.3);
  },
  fluffBurst(s, n = 0) {
    s.noise(3500, 0.18, 0.104, { to: 700, filter: 'lowpass' });
    for (let k = 0; k < 3; k++) pentaBell(s, 84, n, k, 0.04 + 0.07 * k, 0.045, 0.3);
  },
  // 홀씨 그물: a bird glued down whistles down and lands with a knock; taking off again is a short rising flutter.
  grounded(s) {
    s.tone(900, 0.25, 0.06, { to: 300, wave: 'triangle' });
    knock(s, 0.24, 0.06);
  },
  unground: s => s.noise(1800, 0.1, 0.05, { to: 3000 }),
  // 홀씨 소나기: a bell arpeggio over the burst.
  seedShower(s, n = 0) { for (let k = 0; k < 4; k++) pentaBell(s, 79, n, k, 0.05 * k, 0.05, 0.32); },
  // ---- 3.4.0 짚 허수아비 ----
  // The rattle: three quick wooden knocks and a dry rattle; the decoy's is lower and fuller with a tin-can clink; the chime's is three
  // soft bells in its own order (the tower's id) with a long release.
  rattle(s) {
    knock(s, 0, 0.08); knock(s, 0.05, 0.07); knock(s, 0.1, 0.06);
    s.noise(2200, 0.09, 0.07, { q: 2 });
  },
  decoyRattle(s) {
    thump(s, 0, 0.096); thump(s, 0.05, 0.084); thump(s, 0.1, 0.072);
    s.noise(1700, 0.11, 0.08, { q: 1.6 });
    s.tone(1650, 0.05, 0.04, { wave: 'square', lp: 3000, at: 0.03 });
  },
  chimeRattle(s, id = 0) { for (let k = 0; k < 3; k++) pentaBell(s, 79, id, k, 0.07 * k, 0.05, 0.6); },
  // It takes a stop and falls: a straw whump and a comic slide whistle down; standing up is the whistle back up and a rustle.
  fall(s) {
    s.noise(420, 0.3, 0.12, { to: 150, filter: 'lowpass' });
    s.tone(520, 0.35, 0.06, { to: 180, wave: 'triangle' });
  },
  standUp(s) {
    s.tone(200, 0.25, 0.05, { to: 520, wave: 'triangle' });
    s.noise(2600, 0.12, 0.04, { at: 0.08 });
  },
  // 풍경: the ring wakes a tower (a rising three-bell arpeggio), and 종소리 응원 hastes them (one bright bell an octave up).
  ringWake(s) { [76, 79, 84].forEach((m, k) => bell(s, hz(m), 0.06 * k, 0.06, 0.4)); },
  bellCheer: s => bell(s, hz(91), 0, 0.08, 0.5),
  sling(s) {
    s.tone(480, 0.083, 0.15, { wave: 'triangle', to: 128, wobble: [41, 90] });
    s.noise(1100, 0.066, 0.115, { to: 2850, at: 0.012 });
  },
  // 3.2.3 the acorn boomerang: a whoosh out, a second one coming home (the flight is 0.8 s, constants.js BOOMERANG) and a soft pat when it is caught.
  boomerang(s) {
    s.noise(1500, 0.17, 0.085, { to: 620, attack: 0.025, q: 1.3 });
    s.tone(420, 0.2, 0.075, { to: 250, wave: 'triangle', wobble: [22, 55] });
    s.noise(1250, 0.17, 0.06, { to: 520, attack: 0.03, at: 0.44, q: 1.3 });
    s.tone(270, 0.2, 0.05, { to: 400, wave: 'triangle', wobble: [22, 45], at: 0.44 });
    knock(s, 0.76, 0.05);
  },
  sniper(s) {
    knock(s, 0, 0.17);
    s.noise(3200, 0.076, 0.25, { to: 780, at: 0.015 });
    s.tone(230, 0.12, 0.082, { to: 89, wave: 'square', lp: 940 });
  },
  rapid(s) {
    for (const at of [0, 0.037, 0.078]) {
      s.tone(410 + at * 850, 0.044, 0.105, { to: 175, wave: 'triangle', at });
    }
    s.noise(1750, 0.055, 0.10, { to: 3300 });
  },
  cannon(s) {
    s.tone(182, 0.23, 0.24, { to: 55 });
    s.noise(1250, 0.11, 0.27, { to: 260, filter: 'lowpass' });
  },
  mortar(s) {
    s.tone(280, 0.14, 0.21, { to: 78, wave: 'triangle' });
    s.noise(620, 0.11, 0.18, { to: 300 });
    s.tone(610, 0.30, 0.077, { to: 1160, at: 0.055, attack: 0.038 });
  },
  spike(s) {
    [1090, 1440, 850].forEach((f, i) => s.tone(f, 0.065, 0.06,
      { wave: 'triangle', to: f * 0.87, at: i * 0.028 }));
  },
  smallBlast: s => boom(s, 0.25),
  mediumBlast: s => boom(s, 0.67),
  bigBlast: s => boom(s, 1.15),
  splash(s) {
    s.noise(2500, 0.24, 0.28, { to: 450, filter: 'lowpass', attack: 0.021 });
    s.tone(550, 0.105, 0.076, { to: 880, at: 0.055 });
  },
  freeze(s) {
    s.noise(2700, 0.16, 0.13, { to: 1100 });
    [1460, 2010, 1220].forEach((f, i) => bell(s, f, i * 0.037, 0.048, 0.10));
  },
  jet(s) {
    s.noise(560, 0.24, 0.27, { to: 2950, hold: 0.24 });
    s.tone(345, 0.12, 0.081, { to: 720, wave: 'triangle' });
  },
  bee: s => buzz(s, 260, 0.135),
  hornet: s => buzz(s, 152, 0.23),
  owl(s) { wing(s); s.tone(660, 0.13, 0.055, { to: 530, at: 0.035 }); },
  lightning: s => zap(s, 1),
  storm(s) { zap(s, 1.18); s.noise(1860, 0.1, 0.14, { at: 0.09, to: 460 }); },
  coil(s) { zap(s, 1.8); s.tone(178, 0.22, 0.15, { to: 61, at: 0.06 }); },
  // v2.1 leaf trap: a leafy flick as the arm throws a trap; '퐁' when one pops (step climbs along a carpet row);
  // a hollow knock when a beetle is turned on its back (the perk card already owns 'flip'); a mole's squeak.
  trapLay(s) { s.noise(1500, 0.07, 0.05, { to: 600 }); s.tone(330, 0.07, 0.035, { to: 520, wave: 'triangle' }); },
  trapPop(s, step = 0) {
    const f = 520 * 1.12 ** step;
    s.tone(f, 0.09, 0.10, { to: f * 1.5 });
    s.tone(f * 2, 0.03, 0.03, { at: 0.02, wave: 'triangle' });
    s.noise(2400, 0.05, 0.04, { to: 900 });
  },
  // 각성 cue: a short rising chime; the storm's bolt and the jet's wave (step 1) add a low thump.
  awaken(s, step = 0) {
    s.tone(660, 0.12, 0.07, { to: 990, wave: 'triangle' });
    s.tone(1320, 0.08, 0.035, { at: 0.05, wave: 'triangle' });
    if (step) s.noise(420, 0.16, 0.1, { to: 140 });
  },
  awakenCue(s, step = 0) {
    s.tone(660, 0.14, 0.14, { to: 990, wave: 'triangle' });
    s.tone(1320, 0.1, 0.07, { at: 0.05, wave: 'triangle' });
    if (step) s.noise(420, 0.16, 0.16, { to: 140 });
  },
  flipOver(s) { knock(s, 0, 0.10); s.tone(120, 0.12, 0.09, { to: 80, at: 0.03 }); },
  peek(s) { s.tone(880, 0.05, 0.03, { to: 1180, wave: 'square', lp: 2400 }); },
  hit(s, weight) {
    s.tone(weight ? 210 : 285, 0.051, weight ? 0.079 : 0.045, { to: 115, wave: 'triangle' });
    s.noise(800, 0.027, 0.041, { to: 420 });
  },
  armor: s => bell(s, 1180, 0, 0.065, 0.105),
  crit(s) { bell(s, 1320, 0, 0.10, 0.17); s.tone(690, 0.06, 0.076, { to: 995 }); },
  pop: (s, pitch) => pop(s, pitch),
  // n bodies of one blow: a run of pops up the scale as long as the picture's ripple (view/crowd-look.js most), one for every four.
  popRun(s, n) {
    const m = Math.min(9, 2 + Math.floor(n / 5));
    for (let i = 0; i < m; i++) pop(s, hz(67 + PENTA[i % 5] + 12 * Math.floor(i / 5)), 0.10 + 0.012 * Math.min(5, n / 10), { at: i * Math.min(0.045, 0.36 / m), priority: i < 3 ? 2 : 0 });
  },
  multiKill(s) {
    pop(s, hz(69), 0.10);
    tune(s, [74, 78, 81], 0.014, { dur: 0.15, gain: 0.052 });
  },
  bigPop(s, pitch) { pop(s, pitch, 0.18); tune(s, [78, 81], 0.063, { at: 0.073, gain: 0.055 }); },
  coin(s, streak) {
    const i = clamp(Math.floor(streak || 1) - 1, 0, 10);
    bell(s, hz(74 + PENTA[i % 5] + 12 * Math.floor(i / 5)), 0, 0.085, 0.20);
  },
  gold(s, streak) {
    effects.coin(s, streak);
    tune(s, [86, 90, 93], 0.052, { at: 0.055, gain: 0.047, wave: 'sine' });
  },
  goldDrop(s) {
    bell(s, hz(86), 0, 0.091, 0.23);
    bell(s, hz(93), 0.075, 0.08, 0.38);
  },
  jackpot: (s, tier) => salute(s, tier === 'mega' ? [69, 74, 78, 81, 86] : [74, 78, 81, 86], 0.074),
  luckyStar(s) {
    for (const [i, note] of [86, 93, 98].entries()) bell(s, hz(note), i * 0.071, 0.068, 0.36);
  },
  basket(s) { knock(s,0,.055); s.noise(820,.16,.045,{at:.09,to:1450}); },
  'reward-shower': s => tune(s, [86, 81, 78, 86], .045),
  'reward-ult': s => { brass(s, 69, 0, .12, .09); brass(s, 81, .10, .24, .10); },
  'reward-fever': s => tune(s, [66, 73, 78, 85], .057),
  'reward-xp': s => tune(s, [66, 69, 74], .09, {gain:.086}),
  'reward-rain': s => { for (const [i, n] of [93, 90, 86, 81].entries()) bell(s, hz(n), i*.085, .062); },
  // v2.2: a star upgrade's roulette lands on a stat: a bright rising sparkle.
  'reward-starJackpot': s => salute(s,[74,78,81,86,90,93],0.075),
  'reward-starSpin': s => { for (const at of [0,.05,.12,.22,.34]) knock(s,at,.037); },
  'reward-starUp': s => { for (const [i, n] of [81, 86, 90].entries()) bell(s, hz(n), i * .055, .06, .3); },
  // 3.6.0 진짜 보급 슬롯: each reel of the slot stops with a short wooden click; a 777's seven locks with that click and a bright bell over it
  // (reelLock: the plan's 'each 7 locks with a click'); a 777 lands with a three-note fanfare and a cascade of coin bells, each voice no louder
  // than the star roulette's jackpot salute (its brass at .092, its bell at .07).
  'reward-reelStop': s => knock(s, 0, .05),
  'reward-reelLock': s => { knock(s, 0, .05); bell(s, hz(86), .01, .05, .16); },
  'reward-slotJackpot': s => {
    for (const [i, n] of [74, 79, 86].entries()) brass(s, n, i * .12, i === 2 ? .5 : .11, .086);
    SLOT_COINS.forEach((n, i) => bell(s, hz(n), .3 + i * .055, .045, .22));
  },
  feverStart: s => tune(s, [62, 69, 74, 78, 81], .065, {gain:.082}),
  feverChime: s => bell(s, hz(81), 0, .065, .18),
  auto: s => bell(s, hz(74), 0, 0.043, 0.24),
  pay(s, progress) {
    const f = 520 * 2 ** (1.4 * clamp(progress || 0, 0, 1));
    s.tone(f, 0.077, 0.072, { wave: 'triangle' });
    s.tone(f * 1.49, 0.045, 0.036, { at: 0.033 });
  },
  build(s) { knock(s); s.tone(270, 0.21, 0.15, { to: 790, at: 0.065, wave: 'triangle' }); },
  upgrade(s, level) {
    const notes = level >= 5 ? [62, 66, 69, 74, 78, 81] : level === 4 ? [62, 66, 69, 74, 78] : [66, 69, 74];
    tune(s, notes, 0.072);
    if (level >= 4) knock(s);
    bell(s, hz(notes.at(-1)), notes.length * 0.072, level >= 4 ? 0.085 : 0.058, 0.52);
  },
  sell: s => tune(s, [86, 81, 74], 0.065, { gain: 0.085 }),
  level: s => salute(s, [66, 69, 74, null, 78], 0.108),
  flip(s) {
    for (const at of [0, 0.11, 0.22]) s.noise(1600, 0.082, 0.11, { at, to: 3200, attack: 0.016 });
  },
  pick(s) { knock(s, 0, 0.067); tune(s, [74, 81], 0.095, { at: 0.02 }); },
  ready: s => tune(s, [69, 76, 81], 0.082, { gain: 0.082 }),
  // 3.6.0 the throw's whoosh, rising to the landing (FEEL.throwFlight, 0.18 s, is the noise's attack); the burst is logBurst's.
  ult(s) {
    s.noise(280, 0.44, 0.31, { to: 3300, attack: 0.18 });
    s.tone(150, 0.34, 0.10, { to: 1050, wave: 'triangle', attack: 0.04 });
  },
  // 3.6.0 손맛 한 방: the thrown log bursts where it lands (the view hands its 'ult' over as the log is seen to land: audio/index.js): a big boom and
  // the crackle of the fire it lights.
  logBurst(s) {
    boom(s, 1.15);
    s.noise(2700, 0.02, 0.05, { at: 0.09, to: 1500, q: 2 });
    s.noise(1900, 0.016, 0.04, { at: 0.13, to: 1100, q: 2 });
    s.noise(3200, 0.013, 0.035, { at: 0.18, to: 1800, q: 2 });
  },
  falling: s => s.tone(950, 0.16, 0.050, { to: 410, attack: 0.022 }),
  crateDrop: s => s.tone(1240, 0.63, 0.09, { to: 480, wobble: [7, 55], attack: 0.054 }),
  land(s) { knock(s, 0, 0.15); s.tone(145, 0.14, 0.12, { to: 72 }); },
  crateOpen(s) { pop(s, 800); tune(s, [74, 78, 81], 0.073, { at: 0.09 }); },
  toad(s) { pop(s, 360); tune(s, [81, 86, 90, 88, 93], 0.082, { at: 0.05, gain: 0.083, wave: 'sine' }); },
  // 3.6.0 겨울 황금 두꺼비: a slick toad's leap is a soft two-note '개굴' (the 청개구리's croak, quieter and a step up); the leader's catch is the toad's
  // cue (its pop a little softer) and a cascade of coin bells after it (a king's one bell longer), at the boss sting's gain (0.105) or below.
  ribbit(s) {
    const f = hz(57);
    s.tone(f, 0.07, 0.05, { wave: 'sawtooth', lp: f * 4, to: f * 1.3 });
    s.tone(f * 1.26, 0.09, 0.05, { wave: 'sawtooth', lp: f * 4, to: f * 0.92, at: 0.11 });
  },
  toadCatch(s, king = 0) {
    pop(s, 360, 0.1); tune(s, [81, 86, 90, 88, 93], 0.082, { at: 0.05, gain: 0.083, wave: 'sine' });
    (king ? TOAD_KING_BELLS : TOAD_BELLS).forEach((n, i) => bell(s, hz(n), 0.45 + i * 0.07, 0.07));
  },
  // 3.8.0 봄숲 아기 다람쥐: one quiet call as it is lost, three quick high chirps, the last falling (under the toad's cue).
  squirrel(s) {
    s.tone(hz(91), 0.05, 0.034, { to: hz(96), wave: 'sine', attack: 0.008 });
    s.tone(hz(93), 0.05, 0.034, { to: hz(98), wave: 'sine', attack: 0.008, at: 0.1 });
    s.tone(hz(95), 0.09, 0.03, { to: hz(88), wave: 'sine', attack: 0.01, at: 0.2 });
  },
  horn(s) { brass(s, 62, 0, 0.17, 0.12); brass(s, 69, 0.19, 0.34, 0.13); },
  rally(s) { brass(s, 67, 0, 0.12, 0.12); brass(s, 74, 0.14, 0.4, 0.14); },
  logRoll(s, seconds) {
    const span=clamp(seconds,0.32,1.8);
    s.noise(240,span,0.22,{to:100,filter:'lowpass',attack:0.035});
    for (let at=0;at<span;at+=0.18)
      s.tone(126,0.14,0.13,{at,to:64,wave:'triangle'});
  },
  waveClear: s => tune(s, [69, 73, 74, null, 78], 0.094),
  call(s) { bell(s, 880); bell(s, 1320, 0.075); },
  // '와삭' + a falling two-note '뿌-우' and a low thud: a leak must be heard over a busy fight.
  // (left: the barn's health, 0..1: a run of bites sinks, so it says by itself how near the end is.)
  leak(s, left = 1) {
    const low = 2 ** (-7 * (1 - left) / 12);
    [0, 0.03, 0.068, 0.1].forEach((at, i) => s.noise(2300 - i * 260, 0.05, 0.24, { to: 520, at, q: 1.4 }));
    s.tone(118 * low, 0.2, 0.17, { to: 58 * low, at: 0.02 });
    s.tone(hz(72) * low, 0.17, 0.12, { wave: 'square', lp: 1500, at: 0.12, to: hz(71) * low });
    s.tone(hz(66) * low, 0.34, 0.13, { wave: 'square', lp: 1300, at: 0.29, to: hz(62) * low, hold: 0.3 });
  },
  // A sniff and a quick scuffle when an animal smells the barn and starts to run.
  rush(s) {
    s.noise(3100, 0.07, 0.07, { to: 1500, q: 2.2 });
    s.noise(2700, 0.06, 0.06, { to: 1300, q: 2.2, at: 0.085 });
    [0.16, 0.2, 0.24].forEach(at => s.noise(700, 0.03, 0.08, { to: 300, at }));
  },
  // '꿀렁': a heavy, wobbling glide into a sticky splat, then two lazy bubbles.
  honey(s) {
    s.tone(260, 0.32, 0.16, { to: 92, wave: 'sine', wobble: [11, 140], attack: 0.02 });
    s.noise(520, 0.26, 0.2, { to: 160, filter: 'lowpass', attack: 0.03, at: 0.05 });
    s.tone(140, 0.2, 0.12, { to: 70, wave: 'triangle', at: 0.06 });
    [0.3, 0.44].forEach((at, i) => s.tone(300 + i * 90, 0.07, 0.07, { to: 620 + i * 140, at }));
  },
  honeyReady: s => { s.tone(hz(76), 0.09, 0.045, { wave: 'sine', to: hz(81) }); bell(s, hz(88), 0.06, 0.03, 0.22); },
  // Evolutions arrive with a level-up: wait for its fanfare, then a brighter rising call.
  evolve(s) {
    const at = 0.62;
    [62, 69, 74, 78, 81].forEach((n, i) => brass(s, n, at + i * 0.085, i === 4 ? 0.46 : 0.08, 0.086));
    bell(s, hz(93), at + 0.36, 0.07, 0.6);
    bell(s, hz(98), at + 0.45, 0.05, 0.5);
  },
  alarm(s) { bell(s, 554, 0, 0.083, 0.36); bell(s, 494, 0.24, 0.066, 0.43); },
  dizzy: s => s.tone(450, 0.29, 0.115, { to: 268, wave: 'triangle', wobble: [9, 170] }),
  wake: s => pop(s, 920),
  roar(s) {
    s.noise(880, 0.69, 0.33, { to: 260, filter: 'lowpass', attack: 0.065, hold: 0.31 });
    s.tone(154, 0.67, 0.17, { to: 62, wave: 'sawtooth', lp: 620, wobble: [19, 84], attack: 0.05, hold: 0.36 });
  },
  grr: s => s.tone(310, 0.16, 0.05, { to: 190, wave: 'sawtooth', lp: 1400, wobble: [26, 70], attack: 0.02 }),
  charge(s) { [0, 0.145, 0.245].forEach(at => boom(s, 0.33, at)); },
  burrow(s) {
    s.noise(510, 0.52, 0.31, { to: 145, filter: 'lowpass', hold: 0.3 });
    s.tone(101, 0.42, 0.12, { to: 70, wave: 'triangle', wobble: [23, 95] });
  },
  surface(s) { s.noise(250, 0.22, 0.33, { to: 1700 }); knock(s, 0.11); },
  swoop(s) { wing(s, 2200); s.tone(920, 0.27, 0.088, { to: 250, attack: 0.032 }); },
  shell(s) {
    s.noise(3100, 0.11, 0.23, { to: 630 });
    [840, 520, 370].forEach((f, i) => s.tone(f, 0.089, 0.095, { at: i * 0.04, to: f * 0.48, wave: 'triangle' }));
  },
  summon: s => tune(s, [59, 66, 71], 0.085, { gain: 0.096 }),
  // 3.3.0 a leader walks in: a three-note brass sting under its roar, pitched by who it is (STING_ROOT: the boar low and blunt, the owl and the
  // fox higher), then a bell on top. A crowned champion's entrance is just the bell pair.
  sting(s, type) {
    const root = STING_ROOT[type] ?? 51;
    brass(s, root, 0, 0.15, 0.085);
    brass(s, root + 3, 0.16, 0.15, 0.085);
    brass(s, root + 7, 0.32, 0.46, 0.105);
    bell(s, hz(root + 19), 0.34, 0.05, 0.5);
  },
  champion(s) { bell(s, hz(79), 0, 0.05, 0.2); bell(s, hz(86), 0.085, 0.045, 0.32); },
  slam(s) { boom(s, 1.3); knock(s, 0.14); },
  bossDefeat(s) { boom(s, 1.05); salute(s, [62, 66, 69, null, 74, 78], 0.12); },
  chapterClear: s => salute(s, [69, 74, 78, 76, null, 74], 0.14),
  victory(s) {
    salute(s, [62, 66, 69, 74, null, 78, 76, 74, 81, null, 86], 0.15);
    [54, 57, 62].forEach((n, i) => brass(s, n, 0.75 + 0.3 * i, 0.29, 0.065));
  },
  lost: (s, late = 0) => tune(s, [74, 71, 69, null, 66, 62], 0.225, { gain: 0.15, wave: 'triangle', dur: 0.46, at: late }),
  chapter: s => tune(s, [62, 69, 78], 0.15, { gain: 0.096, dur: 0.4 }),
  combo: (s, count) => tune(s, count >= 50 ? [74, 78, 81, 86] : [74, 78], 0.065, { gain: 0.075 }),
  click: s => s.tone(650, 0.065, 0.095, { to: 445, wave: 'triangle' }),
  open: s => tune(s, [69, 74], 0.059, { gain: 0.079, dur: 0.13 }),
  close: s => tune(s, [74, 69], 0.054, { gain: 0.068, dur: 0.12 }),
  error: s => tune(s, [62, 60], 0.11, { dur: 0.115, gain: 0.085 }),
  rustle: s => s.noise(1150, 0.09, 0.055, { to: 460, attack: 0.019 }),
  drip: s => s.tone(420, 0.07, 0.033, { to: 640 }),
  // 3.8.0 봄숲 '첨벙': the 수달 대장's dive that failed (it is wet): a soft slap of water and one low bloop, quiet. Its dive and surfacing: a lower bloop.
  plunge(s) {
    s.noise(1300, 0.12, 0.05, { to: 420, filter: 'lowpass', attack: 0.005 });
    s.tone(300, 0.09, 0.04, { at: 0.03, to: 170, wave: 'sine' });
  },
  dive: s => s.tone(260, 0.14, 0.035, { to: 120, wave: 'sine' }),
  // 3.2.0 the ember patch: three tiny dry ticks of noise, quiet (the burn is a texture under the fight, not a hit).
  crackle(s) {
    s.noise(2700, 0.02, 0.04, { to: 1500, q: 2 });
    s.noise(1900, 0.016, 0.03, { at: 0.034, to: 1100, q: 2 });
    s.noise(3200, 0.013, 0.026, { at: 0.075, to: 1800, q: 2 });
  },
  heal: s => s.tone(622, 0.13, 0.03, { to: 830, attack: 0.022 }),
  // 3.3.0 손님. 산토끼: the soft pad of paws where a leap ends. 스컹크: a long sour hiss with a wet gurgle under it. 박쥐: a thin double chirp over a flutter.
  hop(s) { s.noise(760, 0.05, 0.07, { to: 300, filter: 'lowpass' }); s.tone(215, 0.07, 0.055, { to: 118, wave: 'triangle' }); },
  musk(s) {
    s.noise(3400, 0.42, 0.12, { to: 1200, q: 1.1, attack: 0.03 });
    s.tone(132, 0.3, 0.07, { to: 82, wave: 'triangle', wobble: [17, 60] });
    s.noise(520, 0.22, 0.08, { at: 0.12, to: 210, filter: 'lowpass' });
  },
  flutter(s) {
    s.tone(3100, 0.045, 0.04, { to: 4200, wave: 'sine' });
    s.tone(3500, 0.04, 0.035, { at: 0.07, to: 4700, wave: 'sine' });
    s.noise(2400, 0.06, 0.05, { at: 0.02, to: 900, attack: 0.01 });
  },
  transform(s) { wing(s); tune(s, [74, 78], 0.078, { gain: 0.064 }); },
  steal: s => tune(s, [78, 72], 0.05, { dur: 0.11, gain: 0.064 }),
  seeds: s => { knock(s, 0, 0.04); knock(s, 0.047, 0.029); },
  // wild: the new things (audio/wild).
  ...WILD_EFFECTS,
};
