// 바다의 소리. 녹음 파일 없이 audio.js의 tone·noise로만 짓는다. 다장조 오음계라 배경 음악(C-Am-F-G)과 늘 어울린다.
// 잡을수록 음이 오르고 잠깐 쉬면 처음으로 돌아온다: 귀로도 '이어지고 있다'가 들린다.
import { quiet } from './fx.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const PENTA = [0, 2, 4, 7, 9];
const note = (i) => hz(60 + 12 * Math.floor(i / 5) + PENTA[((i % 5) + 5) % 5]);
// 연속이 길어질수록 화음이 오른다
const CHORDS = [
  [60, 64, 67],
  [65, 69, 72],
  [67, 71, 74],
  [69, 72, 76],
  [72, 76, 79],
  [77, 81, 84],
];
const STEP = 60 / 104 / 2;

export class SeaSound {
  constructor(audio) {
    this.a = audio;
    this.i = 0; // 오름 계단
    this.idle = 0;
    this.washT = 0;
    this.creakT = 0;
    this.step = null;
  }

  tone(o) {
    this.a.tone(o);
  }

  // audio.noise는 시작 자리를 Math.random으로 고른다: 소리가 게임 난수를 밀지 않게 한다
  noise(o) {
    quiet(() => this.a.noise(o));
  }

  update(dt, { speed = 0, turn = 0, near = 9, beat = 0 }) {
    this.idle += dt;
    if (this.idle > 1.6) this.i = 0;
    // 뱃전의 물소리
    this.washT -= dt;
    if (speed > 1.5 && this.washT <= 0) {
      this.washT = 0.17;
      this.noise({ dur: 0.34, gain: 0.012 * Math.min(1, speed / 8) * (1 + turn * 1.4), freq: 900 + speed * 90 + turn * 700, q: 0.7, attack: 0.1 });
    }
    // 묶을 자리가 가까워지면 밧줄이 점점 높게 삐걱인다
    this.creakT -= dt;
    if (near < 5 && this.creakT <= 0) {
      const k = 1 - near / 5;
      this.creakT = 0.15 - 0.07 * k;
      this.tone({ freq: 190 + 260 * k, type: 'triangle', dur: 0.07, gain: 0.05 + 0.05 * k, slide: 50 });
    }
    this.drums(beat);
  }

  // 배경 음악의 8분음표에 맞춰 북과 흔들이를 얹는다. beat 0: 없음, 1: 사냥, 2: 거인
  drums(beat) {
    const a = this.a;
    if (!beat || a.mNext === undefined || !a.live()) return;
    if (this.step === null || a.mStep - this.step > 8 || a.mStep < this.step) this.step = a.mStep;
    for (; this.step < a.mStep; this.step++) {
      const n = this.step % 16;
      const delay = a.mNext - (a.mStep - this.step) * STEP - a.now();
      if (delay < 0) continue;
      if (n % 8 === 0 || n % 8 === 3 || (beat > 1 && n % 8 === 6)) this.tone({ freq: 118, dur: 0.16, gain: 0.1, slide: -62, delay });
      if (n % 4 === 2) this.noise({ dur: 0.09, gain: 0.032, freq: 2300, q: 0.9, delay });
      this.noise({ dur: 0.04, gain: n % 2 ? 0.012 : 0.02, freq: 6800, q: 1.2, delay });
      if (beat > 1 && n % 8 === 7) this.tone({ freq: hz(48 + (n > 8 ? 7 : 5)), type: 'triangle', dur: 0.2, gain: 0.05, delay });
    }
  }

  rise(gain = 0.13, type = 'triangle') {
    this.idle = 0;
    this.tone({ freq: note(this.i), type, dur: 0.16, gain });
    this.i = Math.min(14, this.i + 1);
  }

  cast() {
    this.noise({ dur: 0.1, gain: 0.05, freq: 1500, to: 3200, q: 1.4 });
  }

  hit() {
    this.tone({ freq: 90, dur: 0.1, gain: 0.2, slide: -45 });
    this.rise();
  }

  // 갑판에 톡
  deck(gold) {
    this.tone({ freq: 210, type: 'triangle', dur: 0.05, gain: 0.1, slide: -60 });
    this.noise({ dur: 0.04, gain: 0.05, freq: 1100, q: 2 });
    if (gold) [76, 79, 84, 88].forEach((m, i) => this.tone({ freq: hz(m), dur: 0.35, gain: 0.09, delay: i * 0.06 }));
  }

  // 동그라미가 묶였다. tier 0~3, chain: 이어 온 수
  loop(tier, chain) {
    this.idle = 0;
    const c = CHORDS[Math.min(CHORDS.length - 1, Math.max(0, chain - 1))];
    c.forEach((m, i) => this.tone({ freq: hz(m), type: 'triangle', dur: 0.5 + tier * 0.12, gain: 0.1, delay: i * 0.035 }));
    this.tone({ freq: hz(c[0] - 12), dur: 0.4, gain: 0.16 });
    this.noise({ dur: 0.3, gain: 0.07, freq: 700, to: 2600, q: 0.8 });
    if (tier > 0) c.forEach((m, i) => this.tone({ freq: hz(m + 12), dur: 0.4, gain: 0.05 + tier * 0.012, delay: 0.12 + i * 0.06 }));
    if (tier > 1) this.tone({ freq: hz(c[2] + 12), type: 'triangle', dur: 0.7, gain: 0.07, delay: 0.32 });
    // 열여섯 마리부터는 합창이 깔린다
    if (tier > 2) for (const m of [...c, c[0] + 12]) this.tone({ freq: hz(m), type: 'sawtooth', dur: 1.7, gain: 0.045, attack: 0.3, lp: 1400 });
  }

  empty() {
    this.noise({ dur: 0.2, gain: 0.05, freq: 900, to: 500, q: 0.8 });
    this.tone({ freq: hz(64), type: 'triangle', dur: 0.14, gain: 0.06 });
  }

  spill() {
    this.tone({ freq: 160, dur: 0.3, gain: 0.24, slide: -95 });
    this.tone({ freq: 233, type: 'triangle', dur: 0.2, gain: 0.09, slide: -50, delay: 0.05 });
    this.noise({ dur: 0.6, gain: 0.16, freq: 1300, to: 420, q: 0.6 });
    this.i = 0;
  }

  bump() {
    this.tone({ freq: 130, dur: 0.14, gain: 0.18, slide: -60 });
    this.noise({ dur: 0.1, gain: 0.07, freq: 2100, q: 1.5 });
  }

  crack() {
    this.noise({ dur: 0.16, gain: 0.14, freq: 3200, to: 1100, q: 1.1 });
    [88, 91, 95].forEach((m, i) => this.tone({ freq: hz(m), dur: 0.12, gain: 0.05, delay: i * 0.03 }));
  }

  near() {
    this.noise({ dur: 0.26, gain: 0.11, freq: 600, to: 3400, q: 1.1, attack: 0.08 });
    this.tone({ freq: hz(84), dur: 0.2, gain: 0.06, delay: 0.1 });
  }

  gift() {
    [67, 72, 76, 79].forEach((m, i) => this.tone({ freq: hz(m), type: 'triangle', dur: 0.24, gain: 0.11, delay: i * 0.055 }));
  }

  // 간식 꿀꺽: 먹을 때마다 높아진다
  gulp(n = 0) {
    this.tone({ freq: 210 + n * 26, dur: 0.13, gain: 0.17, slide: 190 + n * 20 });
  }

  heart() {
    [60, 64, 67, 72, 76].forEach((m, i) => this.tone({ freq: hz(m), type: 'triangle', dur: 0.95, gain: 0.1, delay: i * 0.04 }));
    this.tone({ freq: hz(48), dur: 0.7, gain: 0.2 });
    this.tone({ freq: hz(96), dur: 1.3, gain: 0.07, delay: 0.24 });
    for (const m of [60, 67, 76]) this.tone({ freq: hz(m), type: 'sawtooth', dur: 1.5, gain: 0.035, attack: 0.25, lp: 1300 });
  }

  // 1초가 남을 때마다
  tick(last) {
    this.tone({ freq: hz(last ? 79 : 72), type: 'triangle', dur: 0.08, gain: 0.08 });
  }

  bell() {
    this.a.bell();
  }

  // 큰 것이 온다: 낮게 우르릉
  rumble(sec = 1.6) {
    this.tone({ freq: 46, dur: sec, gain: 0.3, slide: 12, attack: 0.4 });
    this.noise({ dur: sec, gain: 0.13, freq: 160, to: 260, q: 0.6, attack: 0.4 });
  }
}
