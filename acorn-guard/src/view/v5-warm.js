// 5.0.0 미리 데우기: 진화의 순간과 우두머리의 등장에서 화면이 멎지 않게, 쓸 모형을 하나씩 앞당겨 만든다 (v5 판에서만).
//   want(key, make)   만들어 묶음에 올려 두고 숨긴다. take(key)가 그것을 그대로 꺼내 준다 (우두머리, 떨어진 왕관).
//   prime(key, make)  만들어 올렸다가 바로 내린다. 묶음은 그 모형의 꼴을 기억하므로 다음에 세울 때는 자리만 잡는다 (초소의 다음 단계).
// 한 번에 하나씩, 앞의 일에서 GAP ms 쉬고 한다. 숨긴 모형은 첫 두 프레임 동안 땅속에 그려져 그림판까지 올라간다.
const GAP = 40, DEEP = -60;

export class Warm {
  constructor(batches) {
    this.batches = batches;
    this.held = new Map();
    this.done = new Set();
    this.jobs = [];
    this.timer = 0;
  }
  clear() {
    clearTimeout(this.timer);
    this.timer = 0;
    this.jobs.length = 0;
    for (const h of this.held.values()) this.batches.remove(h.rec);
    this.held.clear();
  }
  want(key, make) { if (!this.held.has(key) && !this.jobs.some(j => j.key === key)) this.push({ key, make, keep: true }); }
  prime(key, make) { if (!this.done.has(key) && !this.jobs.some(j => j.key === key)) this.push({ key, make, keep: false }); }
  // 셈만 데우는 일 (바닥에 깔 물건의 꼴처럼 묶음이 없는 것).
  run(key, fn) { if (!this.done.has(key)) this.push({ key, fn }); }
  push(job) {
    this.jobs.push(job);
    if (!this.timer) this.timer = setTimeout(() => this.step(), GAP);
  }
  step() {
    this.timer = 0;
    const job = this.jobs.shift();
    if (!job) return;
    this.done.add(job.key);
    try {
      if (job.fn) job.fn();
      else {
        const rec = this.batches.attach(job.make(), job.key);
        if (job.keep) { rec.rig.root.position.y = DEEP; this.batches.sync(rec); this.held.set(job.key, { rec, frames: 2 }); }
        else this.batches.remove(rec);
      }
    } catch (error) { console.warn('[Acorn Guard] warm ' + job.key, error); }
    if (this.jobs.length) this.timer = setTimeout(() => this.step(), GAP);
  }
  frame() {
    for (const h of this.held.values()) if (h.frames > 0 && --h.frames === 0) { h.rec.rig.root.visible = false; this.batches.sync(h.rec); }
  }
  take(key) {
    const h = this.held.get(key);
    if (!h) return null;
    this.held.delete(key);
    h.rec.rig.root.visible = true;
    h.rec.rig.root.position.y = 0;
    return h.rec;
  }
  dispose() { this.clear(); }
}
