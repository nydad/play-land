// 배경음: 단계와 바다마다 다른 곡. 음표는 전부 여기 있고, 소리는 audio.js가 준 오디오 엔진으로 그 자리에서 짓는다(파일 0개).
// 한 칸은 8분음표, 한 마디는 8칸. 곡은 마디 묶음(가락 8마디)을 form 차례로 돈다. 곡이 바뀌면 다음 마디 머리에서 넘어간다.
// 열기(heat 0~1): 사건·대왕 친구를 만난 동안 북과 높은 결이 얹힌다.
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// 화음: [근음, 세 음]
const C = [48, [60, 64, 67]];
const Am = [45, [57, 60, 64]];
const F = [41, [57, 60, 65]];
const G = [43, [55, 59, 62]];
const Em = [40, [55, 59, 64]];
const Dm = [50, [57, 62, 65]];
const Bb = [46, [58, 62, 65]];
const Gm = [43, [55, 58, 62]];
const D = [50, [57, 62, 66]];
const Bm = [47, [59, 62, 66]];
const A = [45, [57, 61, 64]];

const _ = 0;
const SONGS = {
  // 새벽 캠프: 마림바와 셰이커
  camp: {
    bpm: 104,
    form: 'AABA',
    lead: 'mallet',
    A: { ch: [C, Am, F, G, C, Am, F, G], tune: [[76, _, 79, _, 76, 74, 72, _], [69, _, 72, _, 76, _, 74, 72], [69, _, 72, _, 77, _, 76, 74], [74, _, 67, _, 71, _, 74, _], [76, _, 79, _, 84, _, 79, 76], [81, _, 79, _, 76, _, 72, _], [77, _, 76, _, 72, _, 69, 72], [74, _, _, _, 71, _, 67, _]] },
    B: { ch: [C, Am, F, G, C, Am, F, G], tune: [[72, _, _, 76, _, _, 79, _], [76, _, _, 72, _, _, 69, _], [77, _, _, 72, _, _, 69, _], [71, _, 74, _, 79, _, 74, _], [72, _, _, 76, _, _, 79, _], [84, _, _, 81, _, _, 76, _], [77, _, 76, _, 72, _, 69, _], [67, _, 71, _, 74, _, _, _]] },
    bass: 'two',
    shaker: 1,
  },
  // 한낮 시장: 빨라지고 손뼉과 걷는 베이스가 붙는다
  market: {
    bpm: 114,
    form: 'AABB',
    lead: 'mallet',
    A: { ch: [C, F, G, C, C, F, G, C], tune: [[72, _, 76, 79, _, 76, 72, _], [77, _, 76, _, 72, _, 69, _], [71, _, 74, 79, _, 74, 71, _], [72, _, 76, _, 79, _, _, _], [72, _, 76, 79, _, 76, 72, _], [77, _, 81, _, 77, _, 72, _], [74, _, 79, _, 77, _, 74, 71], [72, _, _, 72, 72, _, _, _]] },
    B: { ch: [Am, F, C, G, Am, F, G, G], tune: [[81, _, _, 76, _, _, 72, _], [81, _, _, 77, _, _, 72, _], [79, _, _, 76, _, _, 72, _], [74, _, 76, _, 74, _, 71, _], [81, _, _, 76, _, _, 72, _], [81, _, 84, _, 81, _, 77, _], [79, _, 77, _, 74, _, 71, _], [79, _, _, _, 83, _, _, _]] },
    bass: 'walk',
    shaker: 1,
    clap: 1,
  },
  // 노을 왕국: 하프와 부드러운 나팔
  kingdom: {
    bpm: 98,
    form: 'AABA',
    lead: 'horn',
    A: { ch: [F, C, Dm, Bb, F, C, Bb, C], tune: [[77, _, _, _, 81, _, 84, _], [79, _, _, _, 76, _, 72, _], [77, _, _, 81, _, _, 77, _], [74, _, _, _, _, _, _, _], [77, _, _, _, 81, _, 84, _], [86, _, 84, _, 81, _, 79, _], [77, _, _, 74, _, _, 70, _], [72, _, _, _, 76, _, _, _]] },
    B: { ch: [Bb, F, Gm, C, Bb, F, Gm, C], tune: [[86, _, _, _, 82, _, _, _], [84, _, _, _, 81, _, 77, _], [82, _, 81, _, 79, _, 74, _], [76, _, _, _, 79, _, _, _], [86, _, _, _, 89, _, 86, _], [84, _, _, _, 81, _, _, _], [79, _, 81, _, 82, _, 79, _], [84, _, _, _, _, _, _, _]] },
    bass: 'long',
    harp: 1,
    pad: 1,
    tamb: 1,
  },
  // 밤의 참치랜드: 오르골. 친구가 늘수록(heat) 북이 붙는다
  park: {
    bpm: 102,
    form: 'AB',
    lead: 'box',
    A: { ch: [C, Em, F, G, C, Em, F, C], tune: [[79, _, 76, _, 72, _, 76, _], [79, _, _, _, 83, _, _, _], [81, _, 77, _, 72, _, 77, _], [79, _, _, _, _, _, 74, _], [79, _, 76, _, 72, _, 76, _], [83, _, _, _, 86, _, _, _], [84, _, 81, _, 77, _, 74, _], [72, _, _, _, _, _, _, _]] },
    B: { ch: [F, G, Em, Am, F, G, C, G], tune: [[81, _, _, 84, _, _, 81, _], [83, _, _, 79, _, _, 74, _], [79, _, _, 83, _, _, 79, _], [84, _, _, _, 76, _, _, _], [81, _, _, 84, _, _, 88, _], [86, _, 83, _, 79, _, 83, _], [84, _, _, _, 79, _, 76, _], [79, _, _, _, 74, _, _, _]] },
    bass: 'two',
    pad: 1,
    shaker: 0.7,
  },
  // 햇살 바다: 뱃노래
  sea: {
    bpm: 122,
    form: 'AABA',
    lead: 'reed',
    A: { ch: [D, C, G, D, D, C, G, D], tune: [[74, _, _, 74, 76, _, 78, _], [79, _, 78, _, 76, _, 72, _], [71, _, _, 74, _, _, 79, _], [78, _, 76, _, 74, _, _, _], [74, _, _, 74, 76, _, 78, _], [79, _, 81, _, 84, _, 81, _], [83, _, 81, _, 79, _, 78, _], [74, _, _, _, 74, _, _, _]] },
    B: { ch: [Bm, G, D, A, Bm, G, A, A], tune: [[78, _, _, 81, _, _, 78, _], [79, _, _, 83, _, _, 79, _], [81, _, 78, _, 74, _, 78, _], [76, _, _, _, 73, _, 76, _], [78, _, _, 81, _, _, 83, _], [86, _, 83, _, 79, _, 83, _], [81, _, _, _, 85, _, _, _], [81, _, _, _, _, _, _, _]] },
    bass: 'gallop',
    kick: 1,
    tamb: 1,
  },
  // 폭풍 바다: 같은 뱃노래를 단조로, 큰북이 받친다
  storm: {
    bpm: 132,
    form: 'AA',
    lead: 'reed',
    A: { ch: [Dm, Bb, C, Dm, Dm, Bb, C, Dm], tune: [[74, _, _, 74, 76, _, 77, _], [82, _, 81, _, 77, _, 74, _], [76, _, _, 79, _, _, 84, _], [81, _, 79, _, 77, _, _, _], [74, _, _, 74, 76, _, 77, _], [82, _, 86, _, 82, _, 77, _], [79, _, 76, _, 72, _, 76, _], [74, _, _, _, _, _, _, _]] },
    bass: 'gallop',
    kick: 1,
    tom: 1,
  },
  // 별 바다: 종소리와 긴 화음
  stars: {
    bpm: 108,
    form: 'AA',
    lead: 'box',
    A: { ch: [F, G, Em, Am, F, G, C, Am], tune: [[84, _, _, _, 81, _, _, _], [83, _, _, _, 79, _, _, _], [83, _, 79, _, 76, _, _, _], [84, _, _, _, _, _, 76, _], [84, _, _, _, 88, _, _, _], [86, _, _, _, 83, _, _, _], [88, _, 84, _, 79, _, _, _], [81, _, _, _, _, _, _, _]] },
    bass: 'long',
    harp: 1,
    pad: 1,
    kick: 1,
  },
};
export const THEMES = Object.keys(SONGS);

export class Music {
  // out: 음악이 모이는 게인, noise: 흰소음 버퍼
  constructor(ctx, out, noise) {
    this.c = ctx;
    this.out = out;
    this.noise = noise;
    this.song = SONGS.camp;
    this.want = 'camp';
    this.name = 'camp';
    this.heat = 0;
    this.n = 0;
    this.seed = 0x1f83d9ab;
  }

  r() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  get step() {
    return 60 / this.song.bpm / 2;
  }

  // 악기 하나의 소리: 파형, 음높이, 시작, 길이, 세기, { 여는 시간, 저역 통과, 음 내림 }
  osc(type, f, t, d, g, { a = 0.006, lp = 0, slide = 0, det = 0 } = {}) {
    const c = this.c;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    if (det) o.detune.value = det;
    const e = c.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(g, t + a);
    e.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(d, a + 0.02));
    let node = o;
    if (lp) {
      const q = c.createBiquadFilter();
      q.type = 'lowpass';
      q.frequency.value = lp;
      o.connect(q);
      node = q;
    }
    node.connect(e);
    e.connect(this.out);
    o.start(t);
    o.stop(t + d + 0.06);
  }

  hiss(t, d, g, f, type = 'highpass') {
    const c = this.c;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const q = c.createBiquadFilter();
    q.type = type;
    q.frequency.value = f;
    const e = c.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(g, t + 0.004);
    e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(q);
    q.connect(e);
    e.connect(this.out);
    s.start(t, this.r());
    s.stop(t + d + 0.03);
  }

  lead(kind, m, t, len, strong) {
    const g = 0.046 + (strong ? 0.008 : 0) + this.r() * 0.005;
    const f = hz(m);
    if (kind === 'horn') {
      this.osc('sawtooth', f / 2, t, len * 0.95, g * 0.5, { a: 0.05, lp: 900 });
      this.osc('triangle', f / 2, t, len * 0.95, g * 0.9, { a: 0.04 });
      this.osc('sine', f, t, len * 0.8, g * 0.35, { a: 0.05 });
    } else if (kind === 'box') {
      this.osc('sine', f * 2, t, 0.9, g * 0.55);
      this.osc('sine', f * 4, t, 0.5, g * 0.14);
      this.osc('triangle', f, t, 0.7, g * 0.4);
    } else if (kind === 'reed') {
      const d = Math.max(0.16, len * 0.86);
      this.osc('square', f / 2, t, d, g * 0.32, { a: 0.025, lp: 1700, det: -6 });
      this.osc('sawtooth', f / 2, t, d, g * 0.34, { a: 0.025, lp: 1900, det: 7 });
      this.osc('triangle', f, t, d * 0.7, g * 0.55);
    } else {
      this.osc('sine', f, t, 0.44, g);
      this.osc('sine', f * 4, t, 0.11, g * 0.18);
      this.osc('triangle', f * 2, t, 0.22, g * 0.25);
    }
  }

  // 한 칸을 시각 t에 예약하고 그 길이(초)를 돌려준다
  play(t) {
    let beat = this.n % 8;
    if (beat === 0 && this.want !== this.name) {
      this.name = this.want;
      this.song = SONGS[this.name];
      this.n = 0;
      beat = 0;
    }
    const S = this.song;
    const bar = Math.floor(this.n / 8);
    const part = S[S.form[Math.floor(bar / 8) % S.form.length]];
    const [root, triad] = part.ch[bar % 8];
    const row = part.tune[bar % 8];
    const st = this.step;
    const hot = this.heat;
    this.n++;
    // 베이스
    const low = root - 12;
    if (S.bass === 'two') {
      if (beat === 0 || beat === 4) this.osc('triangle', hz(low + (beat === 4 ? 7 : 0)), t, st * 3.5, 0.07, { a: 0.02 });
    } else if (S.bass === 'walk') {
      const w = { 0: 0, 2: 4, 4: 7, 6: 9 }[beat];
      if (w !== undefined) this.osc('triangle', hz(low + w), t, st * 1.7, 0.07, { a: 0.012 });
    } else if (S.bass === 'long') {
      if (beat === 0) this.osc('triangle', hz(low), t, st * 7, 0.07, { a: 0.05 });
    } else if (beat % 4 !== 1) this.osc('triangle', hz(low + (beat === 6 ? 7 : 0)), t, st * 0.9, beat % 4 === 0 ? 0.08 : 0.05, { a: 0.008 });
    // 화음
    if (S.pad) {
      if (beat === 0) for (const m of triad) this.osc('triangle', hz(m), t, st * 8.4, 0.013, { a: 0.35, lp: 1400 });
    } else if (beat === 0) for (const m of triad) this.osc('triangle', hz(m), t, 0.9, 0.016, { a: 0.01 });
    if (S.harp) this.osc('triangle', hz(triad[[0, 1, 2, 1, 0, 1, 2, 1][beat]] + 12), t, 0.5, 0.013);
    // 가락: 다음 음까지 울린다
    const m = row[beat];
    if (m) {
      let len = 1;
      while (beat + len < 8 && !row[beat + len]) len++;
      this.lead(S.lead, m, t, len * st, beat === 0);
      if (hot > 0.6 && beat % 2 === 0) this.osc('sine', hz(m + 12), t, 0.2, 0.012);
    }
    // 두드림
    if (S.shaker && beat % 2 === 1) this.hiss(t, 0.06, (beat % 4 === 3 ? 0.014 : 0.009) * S.shaker, 7000);
    if (S.tamb && beat % 4 === 2) this.hiss(t, 0.11, 0.012, 6000);
    if (S.clap && beat % 4 === 2) this.hiss(t, 0.09, 0.028, 1500, 'bandpass');
    const kick = S.kick || hot > 0.35;
    if (kick && (beat === 0 || beat === 4)) this.osc('sine', 118, t, 0.16, 0.085 + 0.05 * hot, { slide: 42, a: 0.004 });
    if (S.tom && (beat === 3 || beat === 6 || beat === 7)) this.osc('sine', beat === 3 ? 150 : 190, t, 0.18, 0.06, { slide: 80, a: 0.004 });
    if (hot > 0.35) {
      if (beat % 4 === 2) this.hiss(t, 0.12, 0.03 * hot, 2200, 'bandpass');
      this.hiss(t, 0.03, 0.009 * hot, 9000);
      if (hot > 0.75) this.osc('triangle', hz(triad[beat % 3] + 12), t, 0.12, 0.012);
    }
    return st;
  }
}
