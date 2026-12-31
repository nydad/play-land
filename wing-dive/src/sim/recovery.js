// Bounded, branchable checkpoints. The dynamics are advanced at 120 Hz,
// but a checkpoint need only be retained once every quarter second. Keep
// full precision sensor history, time debt and all swept body probes. The
// rendered replay is lossy and must never be used as a physics snapshot.
const BACK = 6,
  STEP = 0.25,
  // Three minutes covers a normal jump including canopy, while placing a
  // fixed cap on a pilot circling in lift. Only allocate occupied slots.
  COUNT = 720;
const skip = new Set(['assist', 'autoDeploy']);
function copyFields(f, state) {
  for (const k in f) {
    const v = f[k];
    if (skip.has(k) || (v !== null && typeof v === 'object')) continue;
    state[k] = v;
  }
}
function slot() {
  return { state: {}, wind: {}, pose: {}, proximity: {}, points: Array.from({ length: 12 }, () => ({})) };
}

// A retry and a rewind both need the complete last contact probes and
// substep history. Keep the live pilot's control settings on restoration.
export function saveCheckpoint(f, saved = slot()) {
  copyFields(f, saved.state);
  Object.assign(saved.wind, f.wind);
  Object.assign(saved.pose, f._previousPose);
  if (f._proximity) copyFields(f._proximity, saved.proximity);
  for (let i = 0; i < f._points.length; i++) Object.assign(saved.points[i], f._points[i]);
  return saved;
}

export function applyCheckpoint(f, snapshot) {
  Object.assign(f, snapshot.state);
  f.impact = f.landing = null;
  f._events.length = 0;
  Object.assign(f._previousPose, snapshot.pose);
  Object.assign(f.wind, snapshot.wind);
  if (f._proximity) Object.assign(f._proximity, snapshot.proximity);
  for (let i = 0; i < f._points.length; i++) Object.assign(f._points[i], snapshot.points[i]);
}

export class Recovery {
  constructor() {
    this.buffer = [];
    this.reset();
  }
  reset() {
    this.size = 0;
    this.next = 0;
    this.a = 0;
    this.count = 0;
  }
  capture(f) {
    if (f.time + 1e-8 < this.next || f.landing || f.impact || f.phase === 'ready') return;
    const k = (this.a + this.size) % COUNT;
    if (this.size < COUNT) this.size++;
    else this.a = (this.a + 1) % COUNT;
    this.buffer[k] = saveCheckpoint(f, this.buffer[k]);
    this.next = (Math.floor((f.time + 1e-8) / STEP) + 1) * STEP;
  }
  find(f, when) {
    if (!f || f.time < 1.25 || f.landing || !this.size) return -1;
    const t = Math.max(0.9, when ?? f.time - BACK);
    let last = -1;
    for (let i = this.size - 1; i >= 0; i--) {
      const { state: s } = this.buffer[(this.a + i) % COUNT];
      if (s.time > t + 1e-6) continue;
      if (last === -1) last = i;
      if (s.time < t - 3) break;
      if (s.stalled || s.phase === 'opening') continue;
      if (s.phase === 'canopy' || (s.phase === 'flight' && s.terrainDistance > 4)) return i;
    }
    return last;
  }
  // An explicit take-over is intentionally different from crash recovery.
  // Find the pose immediately before the chosen frame, including a stall
  // or close pass, and never substitute an older, safer position.
  at(f, when) {
    if (!Number.isFinite(when) || when < 1 || when >= f.time - 0.35) return -1;
    let lo = 0,
      hi = this.size;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.buffer[(this.a + mid) % COUNT].state.time <= when + 1e-6) lo = mid + 1;
      else hi = mid;
    }
    if (!lo) return -1;
    const s = this.buffer[(this.a + lo - 1) % COUNT].state;
    return when - s.time <= 0.41 && (s.phase === 'flight' || s.phase === 'canopy') ? lo - 1 : -1;
  }
  restore(f, trace, when, replay = false) {
    const i = replay ? this.at(f, when) : this.find(f, when);
    if (i === -1) return 0;
    const was = f.time;
    const snapshot = this.buffer[(this.a + i) % COUNT];
    applyCheckpoint(f, snapshot);
    this.size = i + 1;
    this.next = (Math.floor((f.time + 1e-8) / STEP) + 1) * STEP;
    this.count++;
    trace.branch(f);
    return was - f.time;
  }
}
