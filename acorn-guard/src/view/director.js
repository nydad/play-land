// 5.0.0 연출 문지기 (docs/V5-DIRECTION.md E1). 화면의 카메라, 느린 시간, 어둠, 큰 글은 모두 여기 한 줄로 선다. three도 DOM도 모르므로 Node에서 검사한다
// (tests/director.test.mjs). 시간은 모두 실제 시간이고, 부탁은 ms로 적는다.
//   등급 4  짐, 이김               전부 쓴다. 줄을 비우고, 끝날 때까지 아래 등급은 안 나온다
//        3  우두머리 등장·죽음, 완성형   전부. 한 번에 하나. 둘째는 WAIT까지 기다렸다가 2등급으로 낮춰 나온다. 줄 길이는 1
//        2  2단, 짝, 추격, 종, 국면    카메라나 시간 중 하나와 작은 글. 느려짐 사이는 SLOW_GAP
//        1  짓기, 자루, 웨이브 시작     한 줄. 다른 글이 있으면 안 나온다
//        0  쏘기, 맞기               여기 오지 않는다
// 부탁 하나:
//   ask({ grade, key, ms, camera, slow, dim, text, every, force })
//     camera { x, z 또는 at() , zoom = 1, raise = 0, in = 300, hold = 400, out = 400, force }     zoom < 1이면 다가간다. raise는 화면 높이의 몇 할만큼 위에 두나
//     camera { shots: [{ x, z, zoom, raise, ms }], ... }                                       여러 자리를 차례로 (첫 화면). glide: 자리 사이를 건너는 ms
//     slow   { stop = 0, to, hold = 0, back = 0, long }   stop은 HIT_STOP까지의 짧은 멈춤, to는 FLOOR 아래로 안 간다. long이 아니면 SLOW_MAX까지
//     dim    { to, in = 100, hold = 300, out = 300, stay }  text { title, line, tone, ms, at = 0, ... }
//     every  같은 key 사이에 둘 ms. force는 엄지가 움직여도 카메라를 쥔다 (짐뿐이다)
//   돌려주는 값: 'play' | 'wait' | 'drop'
// update(dt, { thumb }) 는 이번 프레임의 { camera: { x, z, zoom, raise, w } | null, slow, dim, grade }.
export const WAIT = 1.2, RELEASE = 0.18, FLOOR = 0.2, HIT_STOP = 0.1, FROZEN = 0.05, SLOW_MAX = 0.7, SLOW_GAP = 8;

const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = v => { const k = clamp(v); return k * k * (3 - 2 * k); };
const sec = ms => (ms ?? 0) / 1000;

function cameraLength(c) {
  return c.shots ? c.shots.reduce((n, s) => n + sec(s.ms), 0) + sec(c.out ?? 0) : sec(c.in ?? 300) + sec(c.hold ?? 400) + sec(c.out ?? 400);
}
// t초의 자리와 무게. 여러 자리면 앞 자리에서 GLIDE 동안 건너간다.
const GLIDE = 0.26;
function cameraAt(c, t, out) {
  if (c.shots) {
    let from = 0, i = 0;
    while (i < c.shots.length - 1 && t >= from + sec(c.shots[i].ms)) from += sec(c.shots[i++].ms);
    const b = c.shots[i], a = i ? c.shots[i - 1] : b, k = i ? ease((t - from) / (c.glide ? sec(c.glide) : GLIDE)) : 1, total = cameraLength(c), tail = sec(c.out ?? 0);
    out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k;
    out.zoom = (a.zoom ?? 1) + ((b.zoom ?? 1) - (a.zoom ?? 1)) * k; out.raise = (a.raise ?? 0) + ((b.raise ?? 0) - (a.raise ?? 0)) * k;
    out.w = tail ? 1 - ease((t - total + tail) / tail) : 1;
    return out;
  }
  const at = c.at?.() ?? c, rise = sec(c.in ?? 300), hold = sec(c.hold ?? 400), fall = sec(c.out ?? 400);
  if (at) { out.x = at.x; out.z = at.z; }
  out.zoom = c.zoom ?? 1; out.raise = c.raise ?? 0;
  out.w = t < rise ? ease(t / rise) : c.stay || t < rise + hold ? 1 : 1 - ease((t - rise - hold) / (fall || 1e-6));
  return out;
}
function slowAt(s, t) {
  const stop = Math.min(HIT_STOP, sec(s.stop)), to = Math.max(FLOOR, s.to ?? 1);
  if (t < stop) return FROZEN;
  let hold = sec(s.hold), back = sec(s.back);
  if (!s.long && stop + hold + back > SLOW_MAX) { const k = (SLOW_MAX - stop) / (hold + back); hold *= k; back *= k; }
  t -= stop;
  if (t < hold) return to;
  return t < hold + back ? to + (1 - to) * ease((t - hold) / back) : 1;
}
function dimAt(d, t) {
  const rise = sec(d.in ?? 100), hold = sec(d.hold ?? 300), fall = sec(d.out ?? 300);
  return d.to * (t < rise ? t / rise : d.stay || t < rise + hold ? 1 : clamp(1 - (t - rise - hold) / (fall || 1e-6)));
}

export class Director {
  // calm: 움직임 줄이기. 카메라도 느린 시간도 없고 어두워짐은 반이다. onText(row | null): ui.v5Banner. row = { grade, key, title, line, tone, ms, ... }.
  constructor({ calm = false, onText = null } = {}) {
    this.calm = calm;
    this.onText = onText;
    this.shot = { x: 0, z: 0, zoom: 1, raise: 0, w: 0 };
    this.from = { x: 0, z: 0, zoom: 1, raise: 0, w: 0 };
    this.out = { camera: null, slow: 1, dim: 0, grade: 0 };
    this.clear();
  }
  clear() {
    this.clock = 0;
    this.live = [];
    this.next = null;
    this.held = null;
    this.words = null;
    this.waiting = null;
    this.thumb = false;
    this.lastSlow = -Infinity;
    this.last = new Map();
    this.blend = 1;
    this.shot.w = 0;
    Object.assign(this.out, { camera: null, slow: 1, dim: 0, grade: 0 });
  }
  get busy() { return this.live.length > 0 || !!this.next; }
  playing(key) { return this.live.some(m => m.key === key) || this.next?.key === key; }
  lead() { return this.live.find(m => m.grade >= 3) ?? null; }
  ask(req) {
    if (!req || !(req.grade > 0)) return 'drop';
    if (req.every) {
      const at = this.last.get(req.key);
      if (at !== undefined && this.clock - at < sec(req.every)) return 'drop';
    }
    const lead = this.lead();
    if (lead?.grade === 4 && req.grade < 5) return 'drop';
    if (req.grade >= 4) {
      // 끝은 무엇도 기다리지 않는다.
      this.next = this.waiting = null;
      this.live.length = 0;
      this.silence();
      return this.play(req, 4);
    }
    if (req.grade === 3 && lead) {
      if (this.next) return 'drop';
      this.next = { ...req, waited: 0 };
      return 'wait';
    }
    return this.play(req, req.grade);
  }
  // 줄에 선 것과 하던 것을 key로 거둔다. 카메라는 엄지가 뺏을 때처럼 RELEASE 안에 돌아온다.
  cancel(key) {
    if (this.next?.key === key) this.next = null;
    for (const m of this.live) if (m.key === key) { m.end = Math.min(m.end, m.age + RELEASE); m.slow = m.dim = null; if (m.camera && !m.left) m.left = m.age; }
    if (this.words?.key === key) this.silence();
  }
  play(req, grade, late = false) {
    if (req.key !== undefined) this.last.set(req.key, this.clock);
    const m = { key: req.key, grade, age: 0, camera: null, slow: null, dim: req.dim ?? null, left: 0, force: !!req.force || !!req.camera?.force };
    if (!this.calm) {
      const free = !this.held || this.held.grade < grade;
      if (req.camera && free && (m.force || !this.thumb) && (grade >= 3 || !this.lead())) m.camera = req.camera;
      if (req.slow && (grade >= 3 || (!m.camera && !this.lead() && this.clock - this.lastSlow >= SLOW_GAP))) {
        m.slow = req.slow;
        if (grade === 2) this.lastSlow = this.clock;
      }
    }
    m.end = Math.max(sec(req.ms), m.camera ? cameraLength(m.camera) : 0, m.dim ? sec(m.dim.in ?? 100) + sec(m.dim.hold ?? 300) + sec(m.dim.out ?? 300) : 0, 0.05);
    if (m.camera?.stay || m.dim?.stay) m.end = Infinity;
    this.live.push(m);
    if (m.camera) this.grab(m);
    if (req.text) this.say(req.text, grade, req.key, late);
    return 'play';
  }
  grab(m) {
    // 쥐고 있던 것이 있으면 그 자리에서 이어 간다. 툭 튀지 않는다.
    Object.assign(this.from, this.shot);
    this.blend = this.shot.w > 0.01 ? 0 : 1;
    if (this.held) this.held.camera = null;
    this.held = m;
  }
  say(text, grade, key, late = false) {
    const row = { grade, key, tone: '', ms: 1400, ...text };
    if (text.at) { this.waiting = { row: { ...row, at: 0 }, due: this.clock + sec(text.at), until: Infinity }; return; }
    const now = this.words;
    if (now) {
      if (grade === 1) return;
      if (grade < now.grade + (late ? 0 : 1) && !(late && grade <= now.grade)) {
        // 글은 하나뿐이다. 앞 글이 WAIT 안에 끝나면 이어 나오고, 아니면 안 나온다.
        if (!this.waiting) this.waiting = { row, due: this.clock, until: this.clock + WAIT };
        return;
      }
    }
    this.show(row);
  }
  show(row) {
    this.words = { key: row.key, grade: row.grade, left: sec(row.ms), row };
    this.onText?.(row);
  }
  // 떠 있는 글의 몇 칸만 고친다 (도둑 여럿이 한꺼번에 넘어가면 숫자만 는다). 이미 내려갔으면 false.
  amend(key, patch) {
    if (!this.words || this.words.key !== key) return false;
    this.show({ ...this.words.row, ...patch });
    return true;
  }
  silence() {
    if (!this.words) return;
    this.words = null;
    this.onText?.(null);
  }
  update(dt, { thumb = false } = {}) {
    dt = Math.max(0, dt || 0);
    this.clock += dt;
    this.thumb = !!thumb;
    let n = 0;
    for (const m of this.live) {
      m.age += dt;
      if (m.age < m.end) this.live[n++] = m;
      else if (this.held === m) this.held = null;
    }
    this.live.length = n;
    if (this.next) {
      const next = this.next;
      if (!this.lead()) { this.next = null; this.play(next, 3); }
      else if ((next.waited += dt) >= WAIT) { this.next = null; this.play(next, 2, true); }
    }
    if (this.words && (this.words.left -= dt) <= 0) this.words = null;
    const w = this.waiting;
    if (w && this.clock >= w.due) {
      if (!this.words || w.until === Infinity) { this.waiting = null; this.show(w.row); }
      else if (this.clock > w.until) this.waiting = null;
    }
    const out = this.out, held = this.held;
    out.camera = null; out.slow = 1; out.dim = 0; out.grade = 0;
    for (const m of this.live) {
      out.grade = Math.max(out.grade, m.grade);
      if (m.slow) out.slow = Math.min(out.slow, slowAt(m.slow, m.age));
      if (m.dim) out.dim = Math.max(out.dim, dimAt(m.dim, m.age) * (this.calm ? 0.5 : 1));
    }
    if (held?.camera) {
      const shot = cameraAt(held.camera, held.age, this.shot);
      this.blend = Math.min(1, this.blend + dt / RELEASE);
      if (this.blend < 1) {
        const k = ease(this.blend), f = this.from;
        for (const key of ['x', 'z', 'zoom', 'raise', 'w']) shot[key] = f[key] + (shot[key] - f[key]) * k;
      }
      // 엄지가 이긴다: 움직이는 순간부터 RELEASE 안에 다 돌려주고, 그 순간은 다시 안 뺏는다.
      if (this.thumb && !held.force && !held.left) held.left = Math.max(1e-6, held.age - dt);
      if (held.left) shot.w *= clamp(1 - (held.age - held.left) / RELEASE);
      if (held.left && shot.w <= 0) { held.camera = null; this.held = null; shot.w = 0; } else out.camera = shot;
    } else this.shot.w = 0;
    return out;
  }
}
