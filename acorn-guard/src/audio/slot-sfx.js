/**
 * In index.js, route renewal events through the existing play gate. Inside its
 * synth.effect callback, dispatch with s => createSlotSfx(s)[cue](arg).
 * For chapter tuning, pass { ...s, transpose } with the score's semitone offset.
 * Use melodic pitch variation for tuned cues and the new den's position for pathGrow.
 *
 * Call reelStart once on spin acceptance and reelStop(i) at each moving reel's
 * visual stop (0.64 / 0.84 / 1.04 s). Skip missed stops after a hidden tab.
 * At reveal choose one of line(count), near(), or big(level) when applicable.
 * Route accepted nudge, hold(on), place, merge, evolve(stage), path extension,
 * test-wave warning and barn leak events to their corresponding methods.
 * Duck the score once on judgement or big(3). Group merges by destination.
 */
import { clamp, hz } from './synth.js';

export const SLOT_SFX_NAMES = [
  'reelStart', 'reelStop', 'line', 'near', 'big', 'nudge', 'hold',
  'place', 'merge', 'evolve', 'pathGrow', 'judgement', 'leak',
];

const STOP_NOTES = [62, 66, 69];
// Long lines pick up below the three-note D5 phrase to stay in a wooden register.
const LINE_NOTES = [50, 57, 62, 66, 69, 74, 78, 81];

export function createSlotSfx(audio) {
  const { tone, noise, transpose = 0 } = audio;
  const pitch = midi => hz(midi + transpose);

  function knock(freq, at, gain) {
    tone(freq, 0.055, gain, { at, wave: 'triangle', to: freq * 0.55, lp: 1100 });
    noise(930, 0.023, gain * 0.55, { at, to: 570, q: 1.4, priority: -1 });
  }

  function pipe(midi, at, dur, gain, cutoff = 1450) {
    const f = pitch(midi);
    tone(f * 0.99, dur, gain, { at, to: f, wave: 'triangle', lp: cutoff,
      attack: 0.024, hold: 0.43, wobble: [5, 6] });
  }

  return {
    reelStart() {
      tone(154, 0.44, 0.063, { wave: 'triangle', to: 103, lp: 440,
        attack: 0.05, hold: 0.4, priority: -2 });
      for (const [i, at] of [0.16, 0.28, 0.39, 0.49, 0.58].entries()) {
        noise(850, 0.025, 0.035, { at, to: 460, priority: -2 });
        tone(180 + i * 7, 0.045, 0.049, { at, wave: 'triangle', to: 118, priority: -1 });
      }
    },

    reelStop(i = 0) {
      const midi = STOP_NOTES[clamp(Math.trunc(i) || 0, 0, 2)];
      tone(pitch(midi), 0.075, 0.09, { wave: 'triangle', lp: 1200 });
      knock(285, 0, 0.034);
    },

    line(n = 1) {
      const count = clamp(Math.trunc(n) || 1, 1, LINE_NOTES.length);
      const first = Math.min(5, LINE_NOTES.length - count);
      for (let i = 0; i < count; i++) {
        tone(pitch(LINE_NOTES[first + i]), 0.11, 0.07, { at: i * 0.08, wave: 'triangle', lp: 1700 });
      }
      noise(1150, 0.035, 0.046, { at: (count - 1) * 0.08 + 0.11, to: 520, priority: -1 });
    },

    near() {
      // Let the last peg die away before the board catches.
      tone(pitch(64), 0.07, 0.033, { at: 0.12, to: pitch(66), attack: 0.02 });
      noise(450, 0.04, 0.025, { at: 0.12, filter: 'lowpass' });
    },

    big(level = 1) {
      const tier = clamp(Math.trunc(level) || 1, 1, 3);
      pipe(62, 0, 0.14, 0.10);
      pipe(69, 0.16, 0.15, 0.09);
      const reply = tier === 3 ? [78, 76, 74] : tier === 2 ? [76, 74] : [74];
      const answerAt = 0.36;
      const landing = answerAt + (reply.length - 1) * 0.13;
      reply.forEach((midi, i) => pipe(midi, answerAt + i * 0.13,
        i === reply.length - 1 ? 0.23 : 0.12, 0.087));
      tone(pitch(62), 0.15, 0.068, { at: landing, wave: 'triangle', lp: 1100 });
      noise(2200, 0.19, 0.065, { at: landing, to: 950, attack: 0.04, priority: -1 });
      if (tier >= 2) {
        tone(pitch(57), landing + 0.12, 0.048, { wave: 'sawtooth', lp: 680,
          attack: 0.09, hold: 0.6, wobble: [4.8, 8], priority: -1 });
      }
      if (tier === 3) {
        for (const at of [0.75, 0.78]) noise(1220, 0.07, 0.085, { at, q: 0.82, priority: -1 });
      }
    },

    nudge() {
      noise(680, 0.055, 0.075, { to: 1150, attack: 0.01, priority: -1 });
      knock(325, 0.045, 0.085);
    },

    hold(on) {
      knock(on ? 380 : 260, 0, 0.075);
      if (on) knock(205, 0.033, 0.052);
    },

    place() {
      tone(195, 0.12, 0.14, { to: 91, wave: 'triangle' });
      noise(790, 0.048, 0.075, { to: 340, filter: 'lowpass', priority: -1 });
      tone(pitch(76), 0.12, 0.052, { at: 0.058, to: pitch(78), attack: 0.012 });
    },

    merge() {
      noise(580, 0.16, 0.095, { to: 1550, attack: 0.055, priority: -1 });
      knock(340, 0, 0.075);
      knock(300, 0.07, 0.070);
      tone(pitch(57), 0.14, 0.082, { at: 0.13, to: pitch(62), wave: 'triangle', hold: 0.55 });
      const root = pitch(62);
      tone(root, 0.24, 0.086, { at: 0.27 });
      tone(root * 2, 0.09, 0.033, { at: 0.27, priority: -1 });
    },

    evolve(stage = 1) {
      // Open the reed filter with each form while keeping the call in its octave.
      const form = Math.max(1, Math.trunc(stage) || 1);
      const cutoff = 1050 + 2600 * (1 - 1 / form);
      tone(180, 0.10, 0.135, { to: 95, wave: 'triangle' });
      pipe(62, 0.20, 0.14, 0.095, cutoff);
      pipe(69, 0.35, 0.14, 0.095, cutoff);
      pipe(74, 0.50, 0.23, 0.10, cutoff);
      noise(cutoff, 0.18, 0.060, { at: 0.67, to: 700, attack: 0.03, priority: -1 });
    },

    pathGrow() {
      noise(650, 0.45, 0.22, { to: 180, filter: 'lowpass', attack: 0.07, hold: 0.5 });
      tone(138, 0.47, 0.085, { to: 85, wave: 'sawtooth', lp: 530,
        attack: 0.09, hold: 0.43, wobble: [16, 34] });
      knock(210, 0.35, 0.095);
      knock(175, 0.52, 0.083);
      noise(2400, 0.33, 0.13, { at: 0.70, to: 1100, attack: 0.065, priority: -1 });
      pipe(69, 0.91, 0.22, 0.065);
    },

    judgement() {
      for (const at of [0, 0.19]) {
        tone(220, 0.15, 0.15, { at, to: 120, wave: 'triangle', lp: 920 });
        noise(860, 0.03, 0.055, { at, to: 410, priority: -1 });
      }
      pipe(62, 0.40, 0.21, 0.11);
    },

    leak() {
      noise(1550, 0.06, 0.095, { to: 700 });
      noise(1050, 0.045, 0.068, { at: 0.065, to: 530, priority: -1 });
      tone(pitch(66), 0.18, 0.077, { at: 0.078, to: pitch(62), wave: 'triangle',
        lp: 920, attack: 0.018, hold: 0.32 });
    },
  };
}
