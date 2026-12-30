// Discrete quality rungs with hysteresis. Drop detail quickly while the
// countdown is running. A long, stable window is required to increase it.
// Loading, window changes and single anomalous frames do not count as load.
export class FrameBudget {
  constructor(max = 4) {
    this.max = max;
    this.level = 0;
    this.reset();
  }
  reset() {
    this.settle = 4;
    this.slowTime = 0;
    this.crawl = 0;
    this.unplayable = false;
    this.clear();
  }
  clear() {
    this.count = 0;
    this.time = 0;
    this.late = 0;
    this.longest = 0;
    this.atThirty = 0;
  }
  sample(ms) {
    if (!Number.isFinite(ms) || ms < 4 || ms > 800) {
      this.crawl = 0;
      return false;
    }
    // Detect sustained overload even when a full 9-frame window would take
    // longer than the countdown. Backgrounding and isolated stalls are ignored.
    if (ms > 110) this.crawl++;
    else this.crawl = 0;
    if (this.crawl >= 6) this.unplayable = true;
    if (this.settle > 0) {
      this.settle--;
      return false;
    }
    this.count++;
    this.time += ms;
    if (ms > 25) this.late++;
    if (ms >= 31 && ms < 36) this.atThirty++;
    this.longest = Math.max(this.longest, ms);
    if (this.time < 680 || this.count < 9) return false;
    const avg = (this.time - this.longest) / (this.count - 1),
      late = (this.late - 1) / (this.count - 1);
    const old = this.level;
    // Mobile power saving can cap requestAnimationFrame at 30 Hz. Once a
    // probe at a lower resolution still gets *exactly* 30 Hz, keep detail.
    // An uneven 30 Hz mean, or repeated missed frames, still counts as load.
    const capped = this.atThirty >= this.count - 1 && avg >= 32 && avg < 35.1 && (this.menuCapped || old > 0);
    if (capped) {
      this.slowTime = 0;
    } else if (avg > 24 || late > 0.34) {
      if (old === this.max && avg > 58 && late > 0.85) this.unplayable = true;
      this.level = Math.min(this.max, old + (avg > 43 ? 2 : 1));
      this.slowTime = 0;
    } else if (avg < 17.65 && late < 0.071) {
      this.slowTime += this.time;
      if (this.slowTime >= 4000 && old > 0) {
        this.level--;
        this.slowTime = 0;
      }
    } else this.slowTime = 0;
    this.clear();
    if (this.level === old) return false;
    this.settle = 6;
    return true;
  }
}
// Consult only idle title frames to distinguish device-level caps from
// missed frames in the race renderer. Store a rolling half-second sample.
export class MenuCadence {
  constructor() {
    this.thirties = 0;
  }
  sample(ms) {
    if (ms >= 31 && ms < 36) this.thirties = Math.min(this.thirties + 1, 20);
    else this.thirties = Math.max(this.thirties - 3, 0);
  }
  get capped() {
    return this.thirties >= 12;
  }
}
export const handheld = () => matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;

// Frame time on the page measures the cost of compositing the HUD. A
// worker that takes time to draw a frame isn't necessarily a slow HUD.
// Avoid switching on a single loading hitch or on devices capped at 30 Hz.
export class VisorBudget {
  debt = 0;
  requested = false;
  sample(ms, first, level) {
    if (this.requested) return false;
    if (!first || level < 2 || !(ms > 0 && ms < 250)) {
      this.debt = 0;
      return false;
    }
    this.debt = Math.max(0, this.debt + (ms > 36 ? 2 : -1));
    if (this.debt < 12) return false;
    this.requested = true;
    return true;
  }
}
