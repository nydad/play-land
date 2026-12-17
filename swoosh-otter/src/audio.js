// 소리: 파일 없이 WebAudio로 만든다. 효과음(조개, 패드, 점프, 착지, 꽈당, 풍덩…)과 세계마다 다른 배경 음악.
// 처음 손을 대기 전에는 브라우저가 소리를 막으므로 unlock()을 입력에서 부른다.

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// 세계별 노래: 템포, 화음(근음 midi, 단조?), 선율 씨앗
const SONGS = [
  { bpm: 128, chords: [[60, 0], [67, 0], [69, 1], [65, 0]], seed: 11, lead: 'square', bright: 0.9 }, // 언덕: C G Am F
  { bpm: 136, chords: [[62, 0], [69, 0], [71, 1], [67, 0]], seed: 23, lead: 'triangle', bright: 1.0 }, // 호수: D A Bm G
  { bpm: 124, chords: [[65, 0], [62, 1], [70, 0], [72, 0]], seed: 37, lead: 'square', bright: 0.8 }, // 지붕: F Dm Bb C
  { bpm: 118, chords: [[69, 1], [65, 0], [60, 0], [67, 0]], seed: 41, lead: 'sine', bright: 0.7 }, // 오로라: Am F C G
  { bpm: 96, chords: [[60, 0], [65, 0], [69, 1], [67, 0]], seed: 5, lead: 'triangle', bright: 0.6 }, // 시작 화면
];

function melody(seed, chords) {
  let a = seed;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const out = [];
  for (let bar = 0; bar < 8; bar++) {
    const [root, minor] = chords[bar % 4];
    const tones = [0, minor ? 3 : 4, 7, 12, minor ? 15 : 16];
    for (let k = 0; k < 8; k++) {
      // 8분음표: 강박에는 화음 음, 가끔 쉼
      if (k % 2 === 1 && rnd() < 0.35) { out.push(null); continue; }
      const t = tones[Math.floor(rnd() * (k % 2 ? 5 : 3))];
      out.push(root + 12 + t - (rnd() < 0.2 ? 12 : 0));
    }
  }
  return out;
}

export class Sound {
  constructor() {
    this.ctx = null;
    this.sfxOn = true;
    this.musicOn = true;
    this.song = -1;
    this.fever = false;
    this.nextT = 0;
    this.step = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const c = this.ctx;
      this.master = c.createGain();
      this.master.gain.value = 0.8;
      this.comp = c.createDynamicsCompressor();
      this.master.connect(this.comp).connect(c.destination);
      this.sfx = c.createGain();
      this.sfx.gain.value = this.sfxOn ? 1 : 0;
      this.sfx.connect(this.master);
      this.music = c.createGain();
      this.music.gain.value = this.musicOn ? 0.42 : 0;
      this.music.connect(this.master);
      // 하얀 잡음(미끄러지는 소리, 풍덩, 바람)
      const len = c.sampleRate * 2;
      this.noise = c.createBuffer(1, len, c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // 미끄러지는 소리: 잡음 → 띠 거르개 → 크기
      this.slideSrc = c.createBufferSource();
      this.slideSrc.buffer = this.noise;
      this.slideSrc.loop = true;
      this.slideFilter = c.createBiquadFilter();
      this.slideFilter.type = 'bandpass';
      this.slideFilter.frequency.value = 900;
      this.slideFilter.Q.value = 0.7;
      this.slideGain = c.createGain();
      this.slideGain.gain.value = 0;
      this.slideSrc.connect(this.slideFilter).connect(this.slideGain).connect(this.sfx);
      this.slideSrc.start();
      this.timer = setInterval(() => this.schedule(), 50);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setSfx(on) { this.sfxOn = on; if (this.sfx) this.sfx.gain.value = on ? 1 : 0; }
  setMusic(on) { this.musicOn = on; if (this.music) this.music.gain.setTargetAtTime(on ? 0.42 : 0, this.ctx.currentTime, 0.1); }

  // 숨김 탭에서는 쉰다
  pause(p) {
    if (!this.ctx) return;
    if (p) this.ctx.suspend().catch(() => {});
    else this.ctx.resume().catch(() => {});
  }

  get t() { return this.ctx ? this.ctx.currentTime : 0; }

  tone({ f = 440, f2 = null, type = 'sine', dur = 0.15, vol = 0.3, at = 0, attack = 0.005, out = null, curve = 'exp' }) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) {
      if (curve === 'exp') o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
      else o.frequency.linearRampToValueAtTime(f2, t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out || this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  noiseHit({ dur = 0.2, vol = 0.3, f = 1200, q = 1, type = 'bandpass', at = 0, f2 = null, out = null }) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const fl = c.createBiquadFilter();
    fl.type = type;
    fl.frequency.setValueAtTime(f, t);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    fl.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl).connect(g).connect(out || this.sfx);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  // ── 효과음
  slide(speed, on, surf) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const vol = on ? Math.min(0.16, 0.03 + speed * 0.004) : 0;
    this.slideGain.gain.setTargetAtTime(vol, t, 0.06);
    // 얼음은 쉭(높게), 나무 다리는 드르륵(낮게), 눈은 그 사이
    const f = (surf === 2 ? 2400 : surf === 4 ? 600 : surf === 3 ? 1600 : 1100) + speed * 25;
    this.slideFilter.frequency.setTargetAtTime(f, t, 0.1);
  }
  shell(combo) {
    const n = 79 + Math.min(14, combo % 15);
    this.tone({ f: midi(n), type: 'square', dur: 0.09, vol: 0.06 });
    this.tone({ f: midi(n + 7), type: 'sine', dur: 0.14, vol: 0.09, at: 0.04 });
  }
  pad(gold) {
    this.tone({ f: 300, f2: gold ? 1400 : 900, type: 'sawtooth', dur: 0.32, vol: 0.06 });
    this.noiseHit({ dur: 0.35, vol: 0.18, f: 800, f2: 3500, q: 0.8 });
    if (gold) [84, 88, 91, 96].forEach((n, k) => this.tone({ f: midi(n), type: 'triangle', dur: 0.15, vol: 0.12, at: 0.05 + k * 0.05 }));
  }
  jump(ramp) {
    this.tone({ f: ramp ? 220 : 300, f2: ramp ? 660 : 520, type: 'triangle', dur: 0.22, vol: 0.18 });
    this.noiseHit({ dur: 0.25, vol: 0.08, f: 1500, f2: 400, q: 0.6 });
  }
  land(k = 0.5) {
    this.tone({ f: 120, f2: 60, type: 'sine', dur: 0.16, vol: 0.25 + 0.2 * k });
    this.noiseHit({ dur: 0.18, vol: 0.18 + 0.15 * k, f: 700, q: 0.7, type: 'lowpass' });
  }
  flip(n) {
    [0, 4, 7, 12].forEach((d, k) => this.tone({ f: midi(72 + Math.min(12, n * 2) + d), type: 'triangle', dur: 0.14, vol: 0.12, at: k * 0.045 }));
  }
  whoosh() { this.noiseHit({ dur: 0.22, vol: 0.12, f: 600, f2: 2200, q: 1.2 }); }
  crash() {
    this.tone({ f: 180, f2: 50, type: 'square', dur: 0.35, vol: 0.12 });
    this.noiseHit({ dur: 0.4, vol: 0.35, f: 500, q: 0.6, type: 'lowpass' });
    this.tone({ f: 520, f2: 380, type: 'sine', dur: 0.3, vol: 0.12, at: 0.12, curve: 'lin' });
    this.tone({ f: 470, f2: 340, type: 'sine', dur: 0.3, vol: 0.1, at: 0.32, curve: 'lin' });
  }
  splash() {
    this.noiseHit({ dur: 0.7, vol: 0.4, f: 1800, f2: 300, q: 0.5, type: 'lowpass' });
    this.tone({ f: 600, f2: 150, type: 'sine', dur: 0.3, vol: 0.15 });
  }
  fallAway() { this.tone({ f: 700, f2: 120, type: 'triangle', dur: 0.9, vol: 0.14 }); }
  smash() {
    this.noiseHit({ dur: 0.25, vol: 0.35, f: 900, q: 0.5 });
    this.tone({ f: 200, f2: 90, type: 'square', dur: 0.12, vol: 0.08 });
  }
  soft() {
    this.noiseHit({ dur: 0.3, vol: 0.3, f: 500, q: 0.4, type: 'lowpass' });
    this.tone({ f: 300, f2: 150, type: 'sine', dur: 0.2, vol: 0.12 });
  }
  wall() { this.noiseHit({ dur: 0.12, vol: 0.12, f: 900, q: 1 }); }
  pearl() {
    [84, 88, 91, 96, 100].forEach((n, k) => this.tone({ f: midi(n), type: 'sine', dur: 0.5, vol: 0.12, at: k * 0.06 }));
    this.tone({ f: midi(108), type: 'triangle', dur: 0.6, vol: 0.05, at: 0.3 });
  }
  fish() {
    [72, 76, 79, 84, 88].forEach((n, k) => this.tone({ f: midi(n), type: 'square', dur: 0.1, vol: 0.06, at: k * 0.05 }));
  }
  checkpoint() { [76, 81].forEach((n, k) => this.tone({ f: midi(n), type: 'triangle', dur: 0.18, vol: 0.14, at: k * 0.1 })); }
  heart() { this.tone({ f: midi(64), f2: midi(52), type: 'triangle', dur: 0.4, vol: 0.15 }); }
  click() { this.tone({ f: 880, type: 'triangle', dur: 0.05, vol: 0.08 }); }
  // 출발 신호: 3·2·1은 낮게 삑, 출발은 높게 길게
  count(n) { this.tone({ f: midi(n > 0 ? 69 : 81), type: 'square', dur: n > 0 ? 0.16 : 0.45, vol: 0.09 }); }
  perfect() { [76, 83, 88].forEach((n, k) => this.tone({ f: midi(n), type: 'triangle', dur: 0.14, vol: 0.13, at: k * 0.05 })); }
  bump() {
    this.noiseHit({ dur: 0.14, vol: 0.2, f: 700, q: 0.8, type: 'lowpass' });
    this.tone({ f: 240, f2: 160, type: 'sine', dur: 0.12, vol: 0.12 });
  }
  placeUp() { [79, 84].forEach((n, k) => this.tone({ f: midi(n), type: 'triangle', dur: 0.1, vol: 0.1, at: k * 0.06 })); }
  star(k) { this.tone({ f: midi(84 + k * 4), type: 'triangle', dur: 0.35, vol: 0.13 }); this.tone({ f: midi(96 + k * 4), type: 'sine', dur: 0.4, vol: 0.06, at: 0.05 }); }
  buy() { [79, 84, 88].forEach((n, k) => this.tone({ f: midi(n), type: 'square', dur: 0.1, vol: 0.06, at: k * 0.06 })); }
  finish(mult) {
    const base = [72, 76, 79, 84];
    base.forEach((n, k) => this.tone({ f: midi(n), type: 'square', dur: 0.18, vol: 0.08, at: k * 0.11 }));
    this.tone({ f: midi(84 + Math.min(4, mult) * 2), type: 'triangle', dur: 0.9, vol: 0.14, at: 0.5 });
    this.noiseHit({ dur: 0.8, vol: 0.08, f: 6000, q: 0.3, type: 'highpass', at: 0.45 });
  }
  multTick(k) { this.tone({ f: midi(72 + k * 3), type: 'square', dur: 0.08, vol: 0.07 }); }
  fail() { [67, 64, 60, 55].forEach((n, k) => this.tone({ f: midi(n), type: 'triangle', dur: 0.3, vol: 0.12, at: k * 0.16 })); }

  // ── 배경 음악: 50ms마다 0.3초 앞까지 음을 예약한다
  playSong(i) {
    if (this.song === i) return;
    this.song = i;
    this.step = 0;
    if (this.ctx) this.nextT = this.ctx.currentTime + 0.1;
    const s = SONGS[i] ?? SONGS[0];
    this.mel = melody(s.seed, s.chords);
  }
  stopSong() { this.song = -1; }
  setFever(on) { this.fever = on; }

  schedule() {
    if (!this.ctx || this.song < 0 || this.ctx.state !== 'running') return;
    const s = SONGS[this.song];
    const eighth = 60 / s.bpm / 2 / (this.fever ? 1.12 : 1);
    if (this.nextT < this.ctx.currentTime) this.nextT = this.ctx.currentTime + 0.05;
    while (this.nextT < this.ctx.currentTime + 0.3) {
      this.note(s, this.step, this.nextT - this.ctx.currentTime, eighth);
      this.step = (this.step + 1) % 64;
      this.nextT += eighth;
    }
  }
  note(s, step, at, eighth) {
    const out = this.music;
    const bar = Math.floor(step / 8), k = step % 8;
    const [root, minor] = s.chords[bar % 4];
    // 베이스: 1, 3, 5, 7번째 8분음표
    if (k % 2 === 0) this.tone({ f: midi(root - 24 + (k === 4 ? 7 : 0)), type: 'triangle', dur: eighth * 1.6, vol: 0.32, at, out });
    // 화음: 뒷박에 짧게
    if (k % 4 === 2) for (const d of [0, minor ? 3 : 4, 7]) this.tone({ f: midi(root + d), type: 'triangle', dur: eighth * 1.2, vol: 0.05 * s.bright, at, out });
    // 선율
    const n = this.mel[step];
    if (n) this.tone({ f: midi(n + (this.fever ? 12 : 0)), type: s.lead, dur: eighth * 0.9, vol: (s.lead === 'square' ? 0.045 : 0.09) * s.bright, at, out });
    // 북: 쿵(1, 5), 치(짝수), 신바람이면 더 촘촘히
    if (k === 0 || k === 4) this.tone({ f: 130, f2: 45, type: 'sine', dur: 0.14, vol: 0.4, at, out });
    if (k === 2 || k === 6) this.noiseHit({ dur: 0.08, vol: 0.12, f: 1800, q: 0.7, at, out });
    if (this.fever || k % 2 === 1) this.noiseHit({ dur: 0.03, vol: this.fever ? 0.06 : 0.04, f: 8000, q: 0.5, type: 'highpass', at, out });
  }
}

export const audio = new Sound();
