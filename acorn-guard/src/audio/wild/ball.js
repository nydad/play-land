// 6.0.0 호박 멘 개미 떼, heard (ANIMALS.md section 1, 소리): the crew's 영차 at every second step, the hollow thud, a rumble whose pitch follows the ball, one 'pok' a body and
// each of them a note higher, and the great kick, the biggest sound of stage 1.
import { hz } from '../synth.js';

const POK = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91];
// id -> how many of its bodies have been heard.
const heard = new Map();
export const BALL_SOUND = {
  limits: { ballHup: [1, 0.85], ballHeave: [1, 0.34], ballDrop: [1, 0.3], ballKick: [1, 0.2], ballGreat: [1, 0.3], ballBurst: [1, 0.3], ballRoll: [1, 0.11], ballPok: [2, 0.08], ballLift: [1, 0.4], ballRam: [1, 1] },
  effects: {
    // (영-차: a note and a lower one, through the nose. High enough for a phone's own speaker.)
    ballHup(s, k = 1) { s.tone(292, 0.13, 0.05, { to: 328, wave: 'triangle' }); s.tone(220, 0.2, 0.07 * k, { at: 0.2, to: 184, wave: 'triangle' }); s.noise(480, 0.07, 0.045, { at: 0.2, to: 240, filter: 'lowpass' }); },
    ballHeave(s, k = 0) { s.tone(hz(50 + Math.round(7 * k)), 0.12, 0.07, { to: hz(52 + Math.round(7 * k)), wave: 'triangle' }); },
    ballDrop(s) { s.tone(120, 0.34, 0.22, { to: 46 }); s.noise(420, 0.2, 0.17, { to: 120, filter: 'lowpass' }); s.tone(310, 0.09, 0.07, { at: 0.02, to: 190, wave: 'triangle' }); s.tone(90, 0.14, 0.08, { at: 0.22, to: 60 }); },
    ballKick(s) { s.tone(230, 0.17, 0.19, { to: 84 }); s.noise(1500, 0.06, 0.18, { to: 500 }); s.tone(420, 0.07, 0.06, { to: 240, wave: 'triangle' }); },
    ballGreat(s) {
      s.tone(170, 0.5, 0.27, { to: 44 }); s.noise(2400, 0.1, 0.22, { to: 500 }); s.noise(420, 0.34, 0.14, { at: 0.03, to: 130, filter: 'lowpass' });
      [0, 4, 7, 12].forEach((n, i) => s.tone(hz(67 + n), 0.24, 0.075, { at: 0.06 + 0.05 * i, wave: 'triangle' }));
    },
    ballBurst(s) { s.noise(1100, 0.24, 0.22, { to: 200, filter: 'lowpass' }); s.tone(200, 0.2, 0.14, { to: 70 }); for (let i = 0; i < 4; i++) s.noise(900 + 300 * i, 0.03, 0.06, { at: 0.12 + 0.07 * i, to: 500 }); },
    ballRoll(s, k = 0.5) { s.noise(170 + 200 * k, 0.15, 0.06 + 0.06 * k, { to: 120 + 130 * k, filter: 'lowpass' }); s.noise(640 + 260 * k, 0.04, 0.035 + 0.035 * k, { to: 520, q: 2.5 }); },
    ballPok(s, n = 0) { s.tone(hz(POK[Math.min(POK.length - 1, n / 7 | 0)]), 0.07, 0.085, { to: hz(POK[Math.min(POK.length - 1, n / 7 | 0)] - 5), wave: 'triangle' }); },
    ballLift(s) { for (let i = 0; i < 3; i++) s.tone(330 + 90 * i, 0.08, 0.085, { at: 0.07 * i, wave: 'triangle' }); },
    ballRam(s) { s.tone(95, 0.5, 0.27, { to: 38 }); s.noise(700, 0.34, 0.22, { to: 150, filter: 'lowpass' }); s.tone(260, 0.3, 0.08, { at: 0.12, to: 130, wave: 'triangle' }); },
  },
  cues: {
    ballDrop: (play, e) => play('ballDrop', e, 5), ballKick: (play, e) => { heard.set(e.id, 0); play(e.great ? 'ballGreat' : 'ballKick', e, 5); }, ballBounce: (play, e) => play('ballKick', e, 4),
    ballBurst: (play, e) => play('ballBurst', e, 5), ballLift: (play, e) => play('ballLift', e, 5), ballRam: (play, e) => play('ballRam', e, 6),
  },
  loop(play, rows) {
    for (const b of rows) {
      if (b.state === 'roll') {
        play('ballRoll', b, 3, Math.min(1, Math.abs(b.v) / 13));
        const hits = Math.min(heard.get(b.id) ?? 0, b.hits);
        if (b.hits > hits) { play('ballPok', b, 4, hits); heard.set(b.id, hits + Math.max(1, (b.hits - hits) / 3 | 0)); }
      } else if (b.state === 'carried' && b.crew && !b.held) play('ballHup', b, 2, 0.6 + 0.4 * b.crew / b.of);
      else if (b.state === 'lying' && b.lift > 0.1) play('ballHeave', b, 3, b.lift);
    }
  },
};
