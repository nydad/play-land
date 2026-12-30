import { SoftScene, softFiles } from './soft-scene.js';
import { FrameBudget, handheld, VisorBudget } from '../quality.js';
import { pictures } from './regions.js';
import { bakeGloves } from './visor.js';

export class WingLite {
  static async create(canvas, w, kit, opt, progress, onLost, allowWorker = true) {
    const a = new WingLite();
    a.canvas = canvas;
    a.settings = opt;
    a.world = w;
    a.kit = kit;
    a.budget = new FrameBudget(4);
    a.visorBudget = new VisorBudget();
    a.touch = handheld();
    a.budget.level = a.touch && (navigator.hardwareConcurrency || 4) < 5 ? 1 : 0;
    const assets = await pictures(softFiles(w.theme, kit));
    if (!canvas.isConnected) throw Error('View removed');
    progress(0.36);
    const threaded =
      __WING_WORKER__ &&
      allowWorker &&
      window.Worker &&
      window.createImageBitmap &&
      typeof canvas.transferControlToOffscreen === 'function' &&
      !(__TEST__ && window.forceSync);
    try {
      if (threaded) {
        try {
          await a.setup(assets, progress, onLost);
        } catch (error) {
          a.worker?.terminate();
          a.worker = null;
          if (!canvas.isConnected) throw Error('View removed');
          if (a.transferred) {
            a.canvas = canvas.cloneNode(false);
            canvas.replaceWith(a.canvas);
          }
          if (__TEST__) console.warn('Joining main thread', error);
        }
      }
      if (!a.worker) a.scene = await SoftScene.create(a.canvas, w, kit, assets, progress);
      a.resize();
      return a;
    } catch (e) {
      a.dispose();
      throw e;
    }
  }
  async setup(assets, progress, onLost) {
    const url = URL.createObjectURL(new Blob([__WING_WORKER__], { type: 'text/javascript' }));
    const files = {};
    try {
      const worker = (this.worker = new Worker(url));
      this.onLost = onLost;
      await Promise.all(
        Object.keys(assets).map(async (key) => {
          files[key] = await createImageBitmap(assets[key]);
        }),
      );
      if (!this.canvas.isConnected) throw Error('View removed');
      const screen = this.canvas.transferControlToOffscreen();
      this.transferred = true;
      await new Promise((resolve, reject) => {
        let online = false;
        const fail = (e) => {
          if (online) {
            if (this.worker) onLost(this);
          } else reject(e);
          clearTimeout(timeout);
        };
        const timeout = setTimeout(() => fail(Error('Worker start timeout')), 10500);
        worker.onerror = (e) => {
          e.preventDefault();
          fail(Error(e.message));
        };
        worker.onmessage = ({ data: q }) => {
          if (q.error) fail(Error(q.error));
          else if (q.progress) progress(q.progress);
          else if (q.ready) {
            online = true;
            clearTimeout(timeout);
            resolve();
          } else if (q.frame) {
            clearTimeout(this.watch);
            this.drawMs = q.ms;
            this.gloves = q.gloves;
            this.busy = false;
            if (this.waiting) {
              this.waiting = false;
              this.draw(this.latest);
            } else this.flush();
          }
        };
        worker.postMessage({ screen, course: this.world.theme, kit: this.kit, files }, [
          screen,
          ...Object.values(files),
        ]);
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  flush() {
    this.notify?.();
    this.notify = this.pending = null;
  }
  settled() {
    if (!this.busy) return;
    return (this.pending ??= new Promise((r) => (this.notify = r)));
  }
  resize() {
    const a = this.budget.level;
    const w = Math.max(1, this.canvas.clientWidth),
      h = Math.max(1, this.canvas.clientHeight);
    const cap = (this.touch ? [463000, 335000, 224000, 148000, 96000] : [598000, 416000, 293000, 201000, 132000])[a];
    const k = Math.min(1.65, devicePixelRatio || 1, Math.sqrt(cap / (w * h)));
    this.w = Math.max(1, Math.round(w * k));
    this.h = Math.max(1, Math.round(h * k));
    if (this.worker) this.worker.postMessage({ resize: [this.w, this.h, a, this.touch] });
    else this.scene.resize(this.w, this.h, a, this.touch);
  }
  // Defer baking until slow first-person frames are sustained. The vector
  // overlay stays sharp on fast devices and is always available on failure.
  async combine() {
    try {
      const hands = await bakeGloves(this.kit);
      if (this.disposed) return;
      if (!this.worker) {
        Object.assign(this.scene.assets, hands);
        this.gloves = true;
        return;
      }
      const [leftHand, rightHand] = await Promise.all([
        createImageBitmap(hands.leftHand),
        createImageBitmap(hands.rightHand),
      ]);
      if (this.disposed) {
        leftHand.close();
        rightHand.close();
        return;
      }
      this.worker.postMessage({ hands: { leftHand, rightHand } }, [leftHand, rightHand]);
    } catch (err) {
      if (__TEST__) console.warn('Using vector gloves', err);
    }
  }
  draw(f) {
    this.first = f.cam.first;
    if (!this.worker) return this.scene.draw(f);
    if (this.busy) {
      this.waiting = true;
      this.latest = f;
    } else {
      this.busy = true;
      // Recover from a worker that initialized but could not present a
      // frame. The deadline is not a performance target.
      this.watch = setTimeout(() => {
        if (this.worker && this.busy) this.onLost(this);
      }, 5500);
      this.worker.postMessage({ f });
    }
  }
  adaptive(ms) {
    if (this.visorBudget.sample(ms, this.first, this.budget.level)) this.combine();
    if (this.budget.sample(this.worker ? Math.max(ms, this.drawMs || 0) : ms)) this.resize();
    return false;
  }
  dispose() {
    this.disposed = true;
    clearTimeout(this.watch);
    this.worker?.terminate();
    this.worker = null;
    this.flush();
    this.scene?.dispose();
    this.scene = null;
  }
}
