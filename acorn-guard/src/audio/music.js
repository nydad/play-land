import { hz } from './synth.js';
import { actOf } from '../data/late.js';

const chapters = [
  { transpose: 0, bpm: 106 }, { transpose: 2, bpm: 110 }, { transpose: -3, bpm: 112 },
  { transpose: 5, bpm: 115 }, { transpose: 7, bpm: 118 },
  { transpose: 3, bpm: 120 }, { transpose: -2, bpm: 122 }, { transpose: 7, bpm: 124 },
];
// 3.2.0 the four acts of stages 9-20 (late.js ACTS) each have a key none of stages 1-8 uses, a tempo of their own, and read the phrase
// book from their own place (`start`, in two-bar steps of the arrangement), so the late stages stop repeating the winter keys of stages
// 5-8: 1막 a calm step up, 2막 a bright cold key, 3막 the slowest and lowest (the long night), 4막 the highest and quickest (the last winter).
export const ACT_KEYS = Object.freeze([
  Object.freeze({ transpose: 1, bpm: 110, start: 1 }), Object.freeze({ transpose: 4, bpm: 118, start: 3 }),
  Object.freeze({ transpose: -5, bpm: 100, start: 5 }), Object.freeze({ transpose: 9, bpm: 128, start: 7 }),
]);
// Bass, two pad notes and five melody tones. Keep the upper voices close as the
// harmony moves. The boss answer starts and resolves on B minor (D's relative minor).
const MAJOR = [
  [50, 62, 66, [69, 71, 74, 76, 78]], [45, 61, 64, [69, 71, 73, 76, 78]],
  [47, 62, 66, [66, 69, 71, 74, 78]], [43, 59, 62, [67, 69, 71, 74, 76]],
  [50, 62, 66, [69, 73, 74, 78, 81]], [54, 61, 66, [66, 69, 73, 76, 78]],
  [43, 59, 62, [67, 69, 71, 74, 78]], [45, 61, 64, [69, 71, 73, 76, 81]],
];
const MINOR = [
  [47, 62, 66, [66, 69, 71, 74, 78]], [43, 59, 62, [67, 69, 71, 74, 78]],
  [50, 62, 66, [66, 69, 74, 76, 78]], [45, 61, 64, [64, 69, 71, 73, 76]],
  [47, 62, 66, [66, 69, 71, 74, 78]], [40, 59, 64, [67, 71, 74, 76, 79]],
  [42, 58, 61, [66, 68, 70, 73, 76]], [47, 59, 62, [66, 69, 71, 74, 78]],
];
// Each hand-written two-bar phrase has a question, a breath and a reply.
const PHRASES = [
  [[2, -1, 0, 1, 2, -1, 4, -1], [3, -1, -1, 2, 0, -1, -1, 1]],
  [[0, -1, 2, -1, -1, 1, 3, 2], [1, -1, 0, -1, 2, -1, -1, -1]],
  [[4, -1, 3, 2, -1, 0, 1, -1], [2, -1, -1, 0, 1, -1, 2, -1]],
  [[-1, 0, 2, -1, 3, -1, 2, 0], [1, -1, -1, 2, 0, -1, -1, -1]],
];
const ARRANGEMENT = [0, 1, 0, 2, 3, 0, 2, 1, 0, 3, 1, 2];
const LAYERS = {
  calm:    [1, 0, 0, 0, 0],
  wave:    [1, 0, 1, 0, 0],
  boss:    [0, 1, 1, 1, 0],
  finale:  [1, 0, 0.82, 0, 1],
};

export function createScore(synth) {
  const { ctx } = synth;
  const outputs = LAYERS.calm.map(gain => synth.bus(synth.duck, gain));
  let mode = 'calm';
  let chapter = chapters[0], fever = false, beatLength = 60 / chapter.bpm;
  let next = 0;
  let step = 0;
  let timer = null;

  // Stages 1-8 keep their own keys; a late stage takes its act's key and tempo (the finale has its own layer mix). Endless plays the stage 8 key.
  const keyOf = n => n <= chapters.length ? chapters[n-1] : ACT_KEYS[(actOf(n)?.id ?? 4) - 1];
  function setMode(value, active = false, chapterNumber = 1) {
    chapter = chapterNumber >= 1 ? keyOf(chapterNumber) : chapters[0];
    fever = active;
    if (value === mode) return;
    mode = value;
    outputs.forEach((out, i) => out.gain.setTargetAtTime(LAYERS[mode][i], ctx.currentTime, 0.18));
  }
  function voice(layer, when, priority) {
    return synth.instrument('music', outputs[layer], when, priority);
  }
  function schedule(n, t) {
    const bar = Math.floor(n / 16);
    const beat = n % 16;
    const boss = mode === 'boss';
    const layer = boss ? 1 : 0;
    const [root, third, fifth, tones] = (boss ? MINOR : MAJOR)[bar % 8];
    const phrase = PHRASES[ARRANGEMENT[(Math.floor(bar / 2) + (chapter.start ?? 0)) % ARRANGEMENT.length]][bar % 2];

    if (beat === 0) {
      const pad = voice(layer, t, 2);
      for (const m of [third, fifth]) {
        pad.tone(hz(m + chapter.transpose), beatLength * 3.8, 0.053, { attack: 0.18, hold: 0.60 });
      }
    }
    if (beat === 0 || beat === 8) {
      const bass = root + (beat === 8 && bar % 4 !== 3 ? 7 : 0);
      voice(layer, t, 5).tone(hz(bass + chapter.transpose), beatLength * 1.65, 0.14, { wave: 'triangle', lp: 570, attack: 0.016 });
    }
    if (beat % 2 === 0) {
      let degree = phrase[beat / 2];
      // A little pickup on alternate cadences. Odd eighths lay back slightly.
      if (degree < 0 && beat === 14 && bar % 4 === 3 && Math.random() < 0.52) degree = 1;
      if (degree >= 0) {
        const f = hz(tones[degree] + chapter.transpose);
        const mallet = voice(layer, t + (beat % 4 ? 0.012 : 0), 6);
        mallet.tone(f, 0.37, 0.115 + Math.random() * 0.016, { wave: 'triangle', lp: fever ? 2600 : 1550 });
        mallet.tone(f * 3.98, 0.060, 0.028, { priority: -5 });
        if (fever) mallet.tone(f * 2, 0.24, 0.047, { at: 0.012, priority: -1 });
      }
    }
    if (mode !== 'calm') {
      const drums = voice(2, t, 4);
      if (beat === 0 || beat === 8 || (beat === 14 && bar % 4 === 2)) {
        drums.tone(151, 0.15, 0.19, { to: 54 });
      }
      if (beat === 4 || beat === 12) {
        drums.noise(1700, 0.105, 0.16, { to: 810 });
        drums.tone(201, 0.064, 0.062, { to: 145 });
      }
      if (beat % 4 === 2) drums.noise(4800, 0.066, 0.075, { to: 3100 });
    }
    if (boss) {
      const accent = voice(3, t, 3);
      if (beat % 2 === 0 || (beat >= 13 && bar % 2)) accent.noise(4200, 0.040, 0.058);
      if (beat === 2 || beat === 10) accent.tone(hz(root + 12 + chapter.transpose), 0.19, 0.10,
        { wave: 'sawtooth', lp: 620, attack: 0.019, hold: 0.32 });
    } else if (mode === 'finale') {
      const festival = voice(4, t, 4);
      if (beat === 6 || (beat === 14 && bar % 2 === 0)) {
        const f = hz(tones[beat === 6 ? 0 : 2] + 12 + chapter.transpose);
        festival.tone(f, 0.43, 0.068);
        festival.tone(f * 2.74, 0.09, 0.014);
      }
      if (beat === 4 || beat === 12) {
        for (const at of [0.009, 0.034]) festival.noise(1220, 0.07, 0.14, { at, q: 0.82 });
      }
    }
  }
  function tick() {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (next < now) {
      const missed = Math.ceil((now - next) / (beatLength / 4));
      next += missed * beatLength / 4;
      step += missed;
    }
    while (next < now + 0.12) {
      beatLength += (60 / chapter.bpm - beatLength) * 0.32;
      schedule(step++, next);
      next += beatLength / 4;
    }
  }
  function run(on) {
    if (on === (timer !== null)) return;
    if (on) {
      next = ctx.currentTime + 0.025;
      tick();
      timer = setInterval(tick, 25);
    } else {
      clearInterval(timer);
      timer = null;
      synth.clear('music');
    }
  }
  function duck() {
    const t = ctx.currentTime;
    const g = synth.duck.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.5, t, 0.018);
    g.setTargetAtTime(1, t + 0.6, 0.13);
  }
  return { setMode, run, duck };
}
