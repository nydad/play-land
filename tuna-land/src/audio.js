// 효과음과 배경음은 전부 Web Audio로 합성한다. 파일 0개.
// 멀리서 나는 소리(레이저, 손님, 물보라, 그릴)는 플레이어와의 거리만큼 작아진다.

const PREF = 'tuna-dock-muted';
const MASTER = 0.9;
// 배경음: C–Am–F–G 위의 마림바 가락(8분음표 8칸 × 8마디, 0은 쉼표). A A B A로 돈다(약 1분 14초에 한 바퀴).
const CHORDS = [
  [48, [60, 64, 67]],
  [45, [57, 60, 64]],
  [41, [57, 60, 65]],
  [43, [55, 59, 62]],
];
const TUNE_A = [
  [76, 0, 79, 0, 76, 74, 72, 0],
  [69, 0, 72, 0, 76, 0, 74, 72],
  [69, 0, 72, 0, 77, 0, 76, 74],
  [74, 0, 67, 0, 71, 0, 74, 0],
  [76, 0, 79, 0, 84, 0, 79, 76],
  [81, 0, 79, 0, 76, 0, 72, 0],
  [77, 0, 76, 0, 72, 0, 69, 72],
  [74, 0, 0, 0, 71, 0, 67, 0],
];
const TUNE_B = [
  [72, 0, 0, 76, 0, 0, 79, 0],
  [76, 0, 0, 72, 0, 0, 69, 0],
  [77, 0, 0, 72, 0, 0, 69, 0],
  [71, 0, 74, 0, 79, 0, 74, 0],
  [72, 0, 0, 76, 0, 0, 79, 0],
  [84, 0, 0, 81, 0, 0, 76, 0],
  [77, 0, 76, 0, 72, 0, 69, 0],
  [67, 0, 71, 0, 74, 0, 0, 0],
];
const SONG = [TUNE_A, TUNE_A, TUNE_B, TUNE_A];
const BPM = 104;
const STEP = 60 / BPM / 2;
const MUSIC_GAIN = 1.3;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
// 계속 나는 지글 소리: 세기 1일 때의 게인(고역만 남긴 흰소음이라 바다 소리 0.045보다 조금 낮게)
const SIZZLE_GAIN = 0.04;
// 양수 세기가 이만큼(ms) 안 들어오면 지글 노드를 멈춘다: 그릴이 한 접시 사이 한 프레임 쉬어도 끊지 않고,
// 메뉴로 멈춰 setSizzle이 안 불려도 소리가 남지 않게
const SIZZLE_HOLD = 400;

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.last = new Map();
    this.sz = null;
    this.szSeen = 0;
    this.szWatch = 0;
    this.muted = false;
    // 듣는 사람(플레이어) 자리. 자리를 넘긴 소리는 여기서 먼 만큼 작아진다
    this.lx = 0;
    this.lz = 0;
    // 오프라인 렌더용: 그때는 진짜 시계 대신 shift초 뒤에 예약한다
    this.offline = false;
    this.shift = 0;
    try {
      this.muted = localStorage.getItem(PREF) === '1';
    } catch {
      /* 저장소가 막혀 있어도 소리는 켜진 채로 */
    }
  }

  // ctx를 주면(오프라인 렌더 테스트) 그것을 쓰고 배경음 시계는 돌리지 않는다(scheduleMusic을 직접 부른다)
  init(ctx = null) {
    // 소리를 끈 사람은 오디오 엔진을 깨우지 않는다
    if (this.muted && !ctx) return;
    if (this.ctx) {
      // iOS는 'interrupted' 상태로도 멈춘다. 'running'이어도 부른다: 방금 건 suspend()가 아직 처리 중일 수 있고,
      // 뒤에 부른 resume()이 그것을 되돌린다(이미 돌고 있으면 아무 일도 없다)
      if (this.ctx.state !== 'closed') {
        try {
          const p = this.ctx.resume();
          if (p && p.catch) p.catch(() => {});
        } catch {
          /* 다음 입력에서 다시 시도 */
        }
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && !AC) return;
    try {
      this.ctx = ctx || new AC();
    } catch {
      return;
    }
    this.offline = !!ctx;
    this.master = this.ctx.createGain();
    this.master.gain.value = MASTER;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 8;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.startOcean();
    this.startMusic();
  }

  setMuted(m) {
    this.muted = m;
    try {
      localStorage.setItem(PREF, m ? '1' : '0');
    } catch {
      /* 무시 */
    }
    clearTimeout(this.muteTimer);
    if (m) {
      if (!this.ctx) return;
      this.stopSizzle();
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      // 배터리: 멈춰 두지 않으면 음악 예약이 계속 노드를 만든다
      this.muteTimer = setTimeout(() => {
        if (this.muted) this.suspend();
      }, 200);
    } else {
      this.init();
      if (this.master) this.master.gain.setTargetAtTime(MASTER, this.ctx.currentTime, 0.05);
    }
  }

  suspend() {
    // 이미 멈춘 상태로 보여도 부른다: 직전에 건 resume()이 아직 처리 중일 수 있고, 뒤에 부른 suspend()가 그것을 되돌린다
    if (!this.ctx || this.ctx.state === 'closed') return;
    // 탭으로 돌아올 때 멈추기 전 세기로 지글 소리가 나지 않게 반복을 먼저 끊는다.
    this.stopSizzle(true);
    try {
      const p = this.ctx.suspend();
      if (p && p.catch) p.catch(() => {});
    } catch {
      /* 무시 */
    }
  }

  resume() {
    this.init();
  }

  // 지금 소리를 낼 수 있나: 엔진이 깨어 있고(첫 입력 뒤), 음소거가 아니고, 시계가 돌고 있다
  live() {
    return !!this.ctx && !this.muted && (this.offline || this.ctx.state === 'running');
  }

  ok(key, ms) {
    // 멈춘 시계에 예약하면 다시 켤 때 한꺼번에 터진다
    if (!this.live()) return false;
    const now = this.offline ? this.shift * 1000 : performance.now();
    const prev = this.last.get(key);
    if (prev !== undefined && now - prev < ms) return false;
    this.last.set(key, now);
    return true;
  }

  now() {
    return this.ctx.currentTime + this.shift;
  }

  // 듣는 사람(플레이어) 자리. game이 매 프레임 넘긴다
  listen(x, z) {
    this.lx = x;
    this.lz = z;
  }

  // 거리 감쇠: 4칸 안은 그대로, 18칸 밖은 열에 하나만 들린다. 자리를 안 넘기면 1(플레이어 곁에서 나는 소리)
  near(x, z) {
    if (x === undefined) return 1;
    const d = Math.hypot(x - this.lx, z - this.lz);
    const k = Math.max(0, Math.min(1, (d - 4) / 14));
    return 1 - 0.9 * k * (2 - k);
  }

  // tone·noise는 소리를 낼 수 없으면(엔진이 안 깼다: 음소거한 채 다시 들어온 판. 음소거, 멈춘 시계) 아무것도 하지 않는다.
  // 부르는 쪽이 ok()·live()로 먼저 거르지만, 거르지 않고 부른 한 줄이 잠든 엔진(ctx null)에서 게임을 세우지 않게 한 번 더 거른다
  tone({ freq = 440, type = 'sine', dur = 0.12, gain = 0.2, slide = 0, attack = 0.005, delay = 0, lp = 0 } = {}) {
    if (!this.live()) return;
    const c = this.ctx;
    const t = this.now() + delay;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    // 지수 곡선은 0에 닿을 수 없다(예외): 멀어서 거의 0이 된 소리도 아주 작은 값으로 건다
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lp;
      o.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noise({ dur = 0.3, gain = 0.2, freq = 1000, q = 1, type = 'bandpass', to = 0, delay = 0, attack = 0.005 } = {}) {
    if (!this.live()) return;
    const c = this.ctx;
    const t = this.now() + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }

  startOcean() {
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 520;
    const g = c.createGain();
    g.gain.value = 0.045;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 0.03;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start();
    lfo.start();
  }

  // 배경음악: 마림바 가락 + 베이스 + 셰이커. 미리 0.3초씩 예약해 끊김 없이.
  startMusic() {
    const c = this.ctx;
    this.music = c.createGain();
    this.music.gain.value = 0.0001;
    this.music.gain.exponentialRampToValueAtTime(MUSIC_GAIN, c.currentTime + 3);
    this.music.connect(this.master);
    this.mNext = c.currentTime + 0.3;
    this.mStep = 0;
    // 오프라인 렌더는 시계가 없다: 테스트가 scheduleMusic(끝 시각)을 한 번 부른다
    if (this.offline) return;
    const tick = () => {
      if (!this.ctx || c.state !== 'running') return;
      if (this.mNext < c.currentTime) {
        // 메인 스레드가 멈췄다 풀려도 밀린 박자를 한꺼번에 몰아 치지 않는다(가락의 자리는 그만큼 건너뛴다)
        const miss = Math.ceil((c.currentTime - this.mNext) / STEP);
        this.mNext += miss * STEP;
        this.mStep += miss;
      }
      this.scheduleMusic(c.currentTime + 0.3);
    };
    setInterval(tick, 40);
    tick();
  }

  scheduleMusic(until) {
    while (this.mNext < until) {
      this.musicStep(this.mStep, this.mNext);
      this.mNext += STEP;
      this.mStep++;
    }
  }

  pluck(m, t, g = 0.06, d = 0.35) {
    const c = this.ctx;
    for (const [mul, type, gg] of [[1, 'sine', g], [4, 'sine', g * 0.18], [2, 'triangle', g * 0.25]]) {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = hz(m) * mul;
      const e = c.createGain();
      e.gain.setValueAtTime(0.0001, t);
      e.gain.exponentialRampToValueAtTime(gg, t + 0.006);
      e.gain.exponentialRampToValueAtTime(0.0001, t + d / mul);
      o.connect(e);
      e.connect(this.music);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  }

  // 한 칸(8분음표)을 시각 t에 예약한다
  musicStep(n, t) {
    const c = this.ctx;
    const bar = Math.floor(n / 8);
    const beat = n % 8;
    const [root, triad] = CHORDS[bar % 4];
    const tune = SONG[Math.floor(bar / 8) % SONG.length][bar % 8];
    if (beat === 0 || beat === 4) {
      // 베이스: 근음, 5도
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = hz(root - 12 + (beat === 4 ? 7 : 0));
      const e = c.createGain();
      e.gain.setValueAtTime(0.0001, t);
      e.gain.exponentialRampToValueAtTime(0.07, t + 0.02);
      e.gain.exponentialRampToValueAtTime(0.0001, t + STEP * 3.5);
      o.connect(e);
      e.connect(this.music);
      o.start(t);
      o.stop(t + STEP * 4);
    }
    if (beat === 0) for (const m of triad) this.pluck(m, t, 0.018, 0.9);
    const m = tune[beat];
    if (m) this.pluck(m, t, 0.046 + (beat === 0 ? 0.008 : 0) + Math.random() * 0.006, 0.44);
    if (beat % 2 === 1) {
      // 셰이커(뒷박을 조금 세게)
      const s = c.createBufferSource();
      s.buffer = this.noiseBuf;
      const f = c.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 7000;
      const e = c.createGain();
      e.gain.setValueAtTime(0.0001, t);
      e.gain.exponentialRampToValueAtTime(beat === 3 || beat === 7 ? 0.014 : 0.009, t + 0.005);
      e.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      s.connect(f);
      f.connect(e);
      e.connect(this.music);
      s.start(t, Math.random());
      s.stop(t + 0.08);
    }
  }

  pick(i) {
    if (!this.ok('pick', 40)) return;
    this.tone({ freq: 560 * Math.pow(2, Math.min(i, 16) / 14), type: 'triangle', dur: 0.09, gain: 0.13 });
  }

  drop(i) {
    if (!this.ok('drop', 40)) return;
    this.tone({ freq: 760 * Math.pow(2, -Math.min(i, 16) / 18), type: 'sine', dur: 0.08, gain: 0.12 });
  }

  // i: 돈다발을 한 번 밟는 동안 몇 번째 소리인가(0부터). 주울수록 반음의 절반씩 올라가 많이 주운 것이 귀로 들린다
  coin(x, z, i = 0) {
    if (!this.ok('coin', 45)) return;
    const k = this.near(x, z);
    const up = Math.pow(2, Math.min(i, 12) / 24);
    this.tone({ freq: 1568 * up, type: 'triangle', dur: 0.07, gain: 0.08 * k });
    this.tone({ freq: 2093 * up, type: 'triangle', dur: 0.12, gain: 0.07 * k, delay: 0.035 });
  }

  // k: 패드가 찬 정도 0~1. 찰수록 음이 올라가고(520 → 1580Hz) 또렷해진다: 다 와 간다는 것이 귀로 들린다
  spend(k = 0.5) {
    if (!this.ok('spend', 70)) return;
    const q = Math.max(0, Math.min(1, k));
    this.tone({ freq: 520 * Math.pow(2, 1.6 * q), type: 'square', dur: 0.05, gain: 0.03 + 0.03 * q, lp: 2400 + 1600 * q });
  }

  whoosh(x, z) {
    if (!this.ok('whoosh', 120)) return;
    this.noise({ dur: 0.28, gain: 0.18 * this.near(x, z), freq: 800, to: 3200, q: 0.8 });
  }

  splash(big = 1, x, z) {
    if (!this.ok('splash', 90)) return;
    const k = this.near(x, z);
    this.noise({ dur: 0.5 * big, gain: 0.22 * big * k, freq: 1800, to: 260, q: 0.7, type: 'lowpass' });
    this.tone({ freq: 420, type: 'sine', dur: 0.12, gain: 0.05 * k, slide: 380, delay: 0.05 });
  }

  reel(x, z) {
    if (!this.ok('reel', 160)) return;
    this.noise({ dur: 0.18, gain: 0.05 * this.near(x, z), freq: 2600, q: 6 });
  }

  // 레이저가 한 토막 써는 소리. 한 판에 수천 번 나는 기계 소리라 곁에 있을 때만 또렷하고 멀면 거의 안 들린다
  chop(x, z) {
    if (!this.ok('chop', 70)) return;
    const k = this.near(x, z);
    this.tone({ freq: 150, type: 'triangle', dur: 0.1, gain: 0.16 * k, slide: -70 });
    this.noise({ dur: 0.05, gain: 0.08 * k, freq: 3200, q: 2 });
    // 150Hz는 폰 스피커가 거의 못 낸다: 그 위 대역에 짧은 몸통을 하나 더 얹는다
    this.tone({ freq: 420, type: 'square', dur: 0.05, gain: 0.04 * k, slide: -180, lp: 1600 });
  }

  zap(x, z) {
    if (!this.ok('zap', 80)) return;
    const k = this.near(x, z);
    this.tone({ freq: 1800, type: 'sawtooth', dur: 0.09, gain: 0.035 * k, slide: -1300, lp: 4200 });
    this.tone({ freq: 2600, type: 'sine', dur: 0.06, gain: 0.03 * k, slide: -1800 });
  }

  pop(x, z) {
    if (!this.ok('pop', 50)) return;
    this.tone({ freq: 700, type: 'sine', dur: 0.08, gain: 0.1 * this.near(x, z), slide: 500 });
  }

  // 눈 밟는 소리(아주 작게)
  step() {
    if (!this.ok('step', 120)) return;
    this.noise({ dur: 0.05, gain: 0.02, freq: 1700 + Math.random() * 500, q: 1.2 });
  }

  // tier: 값에 따라 0(싼 것) · 1(중간) · 2(큰 것). 비쌀수록 아래에 몸통이 붙고, 가장 큰 것은 한 옥타브 위로 한 번 더 올라간다
  unlock(tier = 0) {
    if (!this.ok('unlock', 300)) return;
    // 다 찼다는 딸깍(패드에 돈 들어가던 소리의 끝)
    this.tone({ freq: 2093, type: 'triangle', dur: 0.05, gain: 0.05 });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.32, gain: 0.13, delay: i * 0.075 }));
    this.tone({ freq: 2093, type: 'sine', dur: 0.5, gain: 0.05, delay: 0.32 });
    this.noise({ dur: 0.5, gain: 0.05, freq: 6000, q: 0.5, type: 'highpass', delay: 0.3 });
    if (tier >= 1) this.tone({ freq: 262, type: 'triangle', dur: 0.25, gain: 0.12, slide: -131 });
    if (tier >= 2) [1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.3, gain: 0.09, delay: 0.3 + i * 0.075 }));
    this.crowd(0.6 + 0.2 * tier, 0.25);
  }

  // 인파의 환호: 사람 목소리 대역의 소음이 부풀었다 잦아들고, 그 위로 몇 사람의 "와" 소리가 올라간다.
  // 거르지 않는다(부르는 쪽이 드물게 부른다)
  crowd(amount = 1, delay = 0) {
    if (!this.live()) return;
    for (const [f, q, g] of [[900, 1.4, 0.05], [1700, 1.8, 0.035], [2800, 2.2, 0.02]]) {
      this.noise({ dur: 1.1, gain: g * amount, freq: f, q, attack: 0.18, delay });
    }
    for (let i = 0; i < 4; i++) {
      const f0 = 520 + Math.random() * 380;
      this.tone({ freq: f0, type: 'triangle', dur: 0.32, gain: 0.014 * amount, slide: 260, attack: 0.05, delay: delay + 0.05 + Math.random() * 0.5, lp: 2600 });
    }
  }

  fanfare() {
    if (!this.live()) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.4, gain: 0.14, delay: i * 0.12 }));
    [261.63, 329.63, 392].forEach((f) => this.tone({ freq: f, type: 'sine', dur: 1.6, gain: 0.08, delay: 0.84, attack: 0.05 }));
    this.crowd(1.2, 0.3);
    this.crowd(1.0, 1.2);
  }

  // 이벤트 배너(game.announce): 밝은 두 음 차임과 반짝임. gold면 한 음 더 위로(금빛 물결·황금 고래)
  alert(gold = 0) {
    if (!this.ok('alert', 900)) return;
    const base = gold ? 784 : 659.25;
    this.tone({ freq: base, type: 'triangle', dur: 0.16, gain: 0.11 });
    this.tone({ freq: base * 1.5, type: 'triangle', dur: 0.22, gain: 0.11, delay: 0.12 });
    if (gold) this.tone({ freq: base * 2, type: 'triangle', dur: 0.3, gain: 0.09, delay: 0.26 });
    this.tone({ freq: base * 3, type: 'sine', dur: 0.35, gain: 0.03, delay: 0.14 });
  }

  horn() {
    if (!this.ok('horn', 600)) return;
    this.tone({ freq: 311, type: 'square', dur: 0.3, gain: 0.05, lp: 1400 });
    this.tone({ freq: 392, type: 'square', dur: 0.3, gain: 0.05, lp: 1400 });
    this.tone({ freq: 311, type: 'square', dur: 0.35, gain: 0.05, lp: 1400, delay: 0.38 });
    this.tone({ freq: 392, type: 'square', dur: 0.35, gain: 0.05, lp: 1400, delay: 0.38 });
  }

  // 수출선 뱃고동(2단계 항구): 썰매 나팔(horn)과 같은 사각파를 낮게, 길게 두 번(뒤엣것이 조금 낮다). 바닷바람 소리와 갈매기를 얹는다
  shipHorn(x, z) {
    if (!this.ok('shipHorn', 1500)) return;
    const k = 0.4 + 0.6 * this.near(x, z);
    for (const [f, d, at] of [[98, 0.9, 0], [87.3, 1.3, 1.05]]) {
      this.tone({ freq: f, type: 'sawtooth', dur: d, gain: 0.07 * k, lp: 520, attack: 0.08, delay: at });
      this.tone({ freq: f * 2, type: 'square', dur: d, gain: 0.025 * k, lp: 700, attack: 0.1, delay: at });
    }
    this.noise({ dur: 1.6, gain: 0.03 * k, freq: 300, to: 700, q: 0.5, type: 'lowpass', attack: 0.5 });
    this.gullCall(1.9);
  }

  full() {
    if (!this.ok('full', 900)) return;
    this.tone({ freq: 240, type: 'square', dur: 0.1, gain: 0.04, lp: 900 });
    this.tone({ freq: 200, type: 'square', dur: 0.12, gain: 0.04, lp: 900, delay: 0.11 });
  }

  sparkle() {
    if (!this.ok('sparkle', 400)) return;
    this.sparkleNotes();
  }

  gull() {
    if (!this.ok('gull', 3000)) return;
    this.gullCall();
  }

  // 아래 둘은 겹침 거르기 없이 소리만 낸다(tide가 sparkle·gull의 거르기에 걸려 반쪽만 나지 않게).
  // 밖에서도 부른다(큰돈을 주웠을 때, 축제 준비가 끝났을 때)
  sparkleNotes(delay = 0) {
    [1760, 2349, 2794, 3520].forEach((f, i) => this.tone({ freq: f, type: 'sine', dur: 0.25, gain: 0.05, delay: delay + i * 0.06 }));
  }

  gullCall(delay = 0) {
    this.tone({ freq: 1500, type: 'sine', dur: 0.22, gain: 0.025, slide: -600, delay });
    this.tone({ freq: 1400, type: 'sine', dur: 0.25, gain: 0.025, slide: -650, delay: delay + 0.26 });
  }

  // ───────────── 요리 마당·주문·물때 ─────────────
  // 고기가 석쇠에 닿거나 뒤집힐 때 한 번: 치익 + 기름 튀는 딱딱 소리
  sizzle(x, z) {
    if (!this.ok('sizzle', 120)) return;
    const k = this.near(x, z);
    this.noise({ dur: 0.35, gain: 0.05 * k, freq: 5200, q: 0.7, type: 'highpass' });
    for (let i = 0; i < 3; i++) this.noise({ dur: 0.02, gain: 0.06 * k, freq: 3000 + Math.random() * 4000, q: 6, delay: Math.random() * 0.3 });
  }

  // 계속 나는 지글 소리. level 0~1(굽는 중 × 플레이어와의 거리 감쇠)을 매 프레임 넘긴다.
  // 소리를 못 내는 동안(첫 입력 전, 음소거, 탭 숨김으로 멈춘 시계)에는 노드를 하나도 만들지 않는다
  setSizzle(level) {
    // NaN·음수와 들리지 않을 만큼 작은 값은 0으로(소리 없는 노드가 계속 살아 있지 않게)
    const v = level > 0.02 ? Math.min(1, level) : 0;
    if (!this.live()) {
      // 음소거는 setMuted가 이미 줄여 멈췄다. 여기 오는 건 멈춘 시계(iOS 'interrupted' 등)라 바로 끊는다
      this.stopSizzle(true);
      return;
    }
    const c = this.ctx;
    if (v > 0) {
      this.szSeen = performance.now();
      if (!this.sz) this.startSizzle();
    }
    const z = this.sz;
    if (!z) return;
    // 같은 값을 매 프레임 예약하면 AudioParam 일정표만 쌓인다: 눈에 띄게 바뀔 때만 다시 건다
    if (Math.abs(v - z.level) < 0.02 && !(v === 0 && z.level > 0)) return;
    z.level = v;
    z.gain.gain.setTargetAtTime(v * SIZZLE_GAIN, c.currentTime, v > 0 ? 0.08 : 0.05);
  }

  startSizzle() {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3500;
    hp.Q.value = 0.7;
    const gain = c.createGain();
    gain.gain.value = 0;
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.master);
    src.start(c.currentTime, Math.random() * 1.5);
    this.sz = { src, hp, gain, level: 0 };
    // 감시: 양수 세기가 SIZZLE_HOLD 동안 안 들어오면 끈다(세기 0이 와도 바로 끊지 않고 이걸로 끈다)
    clearInterval(this.szWatch);
    this.szWatch = setInterval(() => {
      if (performance.now() - this.szSeen > SIZZLE_HOLD) this.stopSizzle();
    }, 200);
  }

  // 지글 노드를 짧게 줄여 멈추고 끝나면 연결을 끊는다. 노드가 없으면 아무 일도 없다.
  // hard: 시계가 곧 멈추거나 이미 멈췄을 때. 줄이는 꼬리를 예약하면 멈춘 시계에 걸려 있다가 돌아올 때 나니 바로 끊는다
  stopSizzle(hard = false) {
    clearInterval(this.szWatch);
    this.szWatch = 0;
    const z = this.sz;
    if (!z) return;
    this.sz = null;
    if (hard) {
      z.gain.disconnect();
      z.src.stop();
      z.src.disconnect();
      z.hp.disconnect();
      return;
    }
    const t = this.ctx.currentTime;
    z.gain.gain.cancelScheduledValues(t);
    z.gain.gain.setTargetAtTime(0, t, 0.015);
    z.src.onended = () => {
      z.src.disconnect();
      z.hp.disconnect();
      z.gain.disconnect();
    };
    z.src.stop(t + 0.1);
  }

  // 덮밥이 다 지어졌을 때: 비조화 배음(1 : 2.76 : 5.4) 사인파 종
  bell() {
    if (!this.ok('bell', 250)) return;
    const f = 1568;
    this.tone({ freq: f, type: 'sine', dur: 0.9, gain: 0.09 });
    this.tone({ freq: f * 2.76, type: 'sine', dur: 0.45, gain: 0.035 });
    this.tone({ freq: f * 5.4, type: 'sine', dur: 0.2, gain: 0.015 });
    this.tone({ freq: f * 2, type: 'triangle', dur: 0.12, gain: 0.03, attack: 0.002 });
  }

  // 솥이 보글: 낮은 사인파가 위로 미끄러지는 방울
  blub(x, z) {
    if (!this.ok('blub', 90)) return;
    // 250Hz 아래로 내리면 폰 스피커에서 솥이 안 들린다
    this.tone({ freq: 340 + Math.random() * 120, type: 'sine', dur: 0.08, gain: 0.05 * this.near(x, z), slide: 200 });
  }

  // 주문 완료: 두 음 올라가는 차임(동전 소리와 같은 음이지만 길고 뒤에 반짝임이 붙는다)
  orderDone(delay = 0) {
    if (!this.ok('orderDone', 200)) return;
    this.tone({ freq: 1568, type: 'triangle', dur: 0.2, gain: 0.09, delay });
    this.tone({ freq: 2093, type: 'triangle', dur: 0.42, gain: 0.08, delay: delay + 0.09 });
    this.tone({ freq: 784, type: 'sine', dur: 0.5, gain: 0.05, delay: delay + 0.09, attack: 0.02 });
  }

  // 금빛 물결이 온다: 반짝임 + 갈매기 + 낮게 밀려오는 물결
  tide() {
    if (!this.ok('tide', 1500)) return;
    this.noise({ dur: 1.2, gain: 0.07, freq: 380, to: 1300, q: 0.6, type: 'lowpass', attack: 0.4 });
    this.sparkleNotes(0.25);
    this.gullCall(0.6);
  }

  // 금빛 물결이 정말 시작한 순간(예고 10초 뒤): 밀려오는 물결 + 한 옥타브 위 반짝임 + 갈매기
  tideOn() {
    if (!this.live()) return;
    this.noise({ dur: 1.2, gain: 0.08, freq: 380, to: 1500, q: 0.6, type: 'lowpass', attack: 0.3 });
    [3520, 4698, 5588, 7040].forEach((f, i) => this.tone({ freq: f, type: 'sine', dur: 0.25, gain: 0.03, delay: 0.15 + i * 0.06 }));
    this.sparkleNotes(0.1);
    this.gullCall(0.5);
  }

  // 금빛 물결이 끝났다: 반짝임이 조용히 내려간다
  tideOff() {
    if (!this.live()) return;
    [3520, 2794, 2349, 1760].forEach((f, i) => this.tone({ freq: f, type: 'sine', dur: 0.25, gain: 0.03, delay: i * 0.07 }));
  }

  // 그물이 황금 참치를 하나씩 쏟을 때: i번째(0부터)마다 장3도씩 올라가는 한 음
  goldNote(i, x, z) {
    if (!this.live()) return;
    this.tone({ freq: 1760 * Math.pow(2, (Math.min(i, 6) * 4) / 12), type: 'sine', dur: 0.22, gain: 0.05 * this.near(x, z) });
  }

  // 놓쳤다(미식가가 그냥 돌아갔다, 주문 시간이 다 됐다): 두 음이 힘없이 내려간다. 벌은 없지만 조용히 지나가지는 않는다
  miss() {
    if (!this.ok('miss', 400)) return;
    this.tone({ freq: 660, type: 'sine', dur: 0.16, gain: 0.05, slide: -166 });
    this.tone({ freq: 494, type: 'sine', dur: 0.16, gain: 0.05, slide: -102, delay: 0.16 });
  }

  // 미식가의 인내심이 얼마 안 남았다: 짧게 두 번 두드린다
  nudge(x, z) {
    if (!this.ok('nudge', 500)) return;
    const k = this.near(x, z);
    this.tone({ freq: 1046, type: 'triangle', dur: 0.06, gain: 0.06 * k });
    this.tone({ freq: 1318, type: 'triangle', dur: 0.06, gain: 0.06 * k, delay: 0.09 });
  }

  // 주문 시간이 5초 안으로 들어오면 초마다 한 번
  tick() {
    if (!this.ok('tick', 300)) return;
    this.tone({ freq: 1400, type: 'triangle', dur: 0.03, gain: 0.04 });
  }

  // 축제 불꽃 하나: 터지는 소리(낮게 깔리는 소음) + 반짝임
  firework() {
    if (!this.ok('firework', 120)) return;
    this.noise({ dur: 0.5, gain: 0.18, freq: 2400, to: 300, q: 0.7, type: 'lowpass' });
    this.sparkleNotes(0.05);
  }
}
