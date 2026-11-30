import { FEEL, NUMBER_STYLE } from './feel.js';
export class Numbers {
  // calm (reduced motion): numbers neither pop nor drift sideways, and rise less.
  constructor(canvas, camera, calm = false) {
    this.camera = camera;
    this.calm = !!calm;
    this.screen = {};
    this.clock = 0;
    this.el = document.createElement('canvas');
    this.el.id = 'fx2d';
    this.el.setAttribute('aria-hidden', 'true');
    Object.assign(this.el.style, {
      position: 'absolute',
      pointerEvents: 'none',
      left: '0',
      top: '0',
      zIndex: '1',
    });
    canvas.after(this.el);
    this.canvas = canvas;
    this.ctx = this.el.getContext('2d');
    this.pool = Array.from({ length: FEEL.numberLimit }, () => ({ active: false, targets: new Set() }));
    this.screenHits = [];
    this.starMarks = [];
  }
  resize(w, h) {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.el.width = Math.round(w * ratio);
    this.el.height = Math.round(h * ratio);
    Object.assign(this.el.style, {
      width: w + 'px',
      height: h + 'px',
      left: this.canvas.offsetLeft + 'px',
      top: this.canvas.offsetTop + 'px',
    });
    this.w = w;
    this.h = h;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  // resist: the matchup left half or less (weasels under cannon fire, rolling hedgehogs): a ▼ mark.
  add(id, value, x, y, z, style, blocked = false, maxHp = 0, blast = false, resist = false) {
    let chosen = null,
      oldest = null;
    let merge = null;
    // 'upgrade' ("Lv 3!") and v2.2 'starUp' ("★2!") are a tower's own label: one at a time, never merged with damage.
    const label = style === 'upgrade' || style === 'starUp';
    const damage = style !== 'multi' && style !== 'gold' && !label;
    for (const n of this.pool) {
      if (label && n.active && n.style===style && n.id===id) {
        chosen=n;
        break;
      }
      if (damage && n.active) {
        const age = this.clock - n.born;
        if (age < FEEL.numberWindow && n.targets.has(id)) {
          merge = n;
          break;
        }
        if (blast && n.blast && age < FEEL.blastNumberWindow && (x - n.x) ** 2 + (z - n.z) ** 2 <= 1.8 ** 2)
          merge ??= n;
      }
      if (!n.active && !chosen) chosen = n;
      if (n.style !== 'multi' && n.style !== 'gold' && n.style !== 'upgrade' && n.style !== 'starUp' && (!oldest || n.born < oldest.born)) oldest = n;
    }
    if (merge) {
      // ▼ marks a number that only resisted hits went into: one weasel in a blast of mice is not.
      const fresh = !merge.targets.has(id);
      merge.targets.add(id);
      merge.value += value;
      merge.weight += maxHp > 0 ? Math.min(1, value / maxHp) : 0;
      merge.blocked ||= blocked;
      merge.resist = fresh ? merge.resist && resist : merge.resist || resist;
      if (style === 'crit' || (merge.style === 'blocked' && style !== 'blocked')) merge.style = style;
      if (merge.targets.size === 1) {
        merge.x = x;
        merge.y = y + 0.35;
        merge.z = z;
      }
      merge.popped = this.clock;
      merge.dirty = true;
      return;
    }
    const n = chosen || oldest || this.pool[0];
    n.targets.clear();
    if (damage) n.targets.add(id);
    n.id = id;
    n.value = value;
    n.weight = maxHp > 0 ? Math.min(1, value / maxHp) : 0;
    n.blast = blast;
    n.x = x;
    n.y = y + 0.35;
    n.z = z;
    n.style = style;
    n.blocked = blocked;
    n.resist = resist;
    n.born = this.clock;
    n.popped = this.clock;
    n.active = true;
    n.lift = 0;
    n.drift = style === 'multi' || this.calm ? 0 : (Math.random() - 0.5) * 20;
    n.dirty = true;
  }
  label(n) {
    n.dirty = false;
    const amount = Math.max(1, Math.round(n.value));
    n.text = (n.resist ? '▼ ' : n.blocked ? '🛡︎ ' : '') + (n.style === 'crit' ? '치명! ' : n.style === 'gold' ? '+' : '') + amount;
    if (n.style === 'multi') n.text = '×' + amount + '!';
    // Barn bites merge per 0.4 s into one red "곳간 −N" (bites may be fractional, e.g. ants 0.5).
    if (n.style === 'bite') n.text = '곳간 −' + Math.max(0.1, Math.round(n.value * 10) / 10);
    const upgrade=n.style==='upgrade', starUp=n.style==='starUp';
    if (upgrade) n.text='Lv '+amount+'!';
    // v3: a bought star reads violet like its mark over the tower ("★3!"); the fifth one is bigger.
    if (starUp) n.text='★'+amount+'!';
    const [color, base] = upgrade ? (amount===5 ? ['#d6ccff',38] : ['#fff2a0',31]) :
      starUp ? (amount===5 ? ['#d6ccff',40] : ['#c4bcff',34]) : NUMBER_STYLE[n.style];
    const size = upgrade || starUp || n.style === 'multi' ? base : Math.round(base * (0.83 + Math.min(0.70, 0.49 * Math.sqrt(n.weight))));
    n.color = color;
    n.font = size + 'px Jua, "Malgun Gothic", sans-serif';
    this.ctx.font = n.font;
    n.width = this.ctx.measureText(n.text).width + 6;
    n.height = size + 2;
  }
  update(dt) {
    this.clock += dt;
  }
  draw() {
    const c = this.ctx;
    c.clearRect(0, 0, this.w, this.h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = '#332333';
    if (this.starMarks.length) {
      c.font='bold 16px Jua, "Malgun Gothic", sans-serif';
      c.fillStyle='#eae6ff';
      c.lineWidth=3.5;
      for (const {x,y,z,count} of this.starMarks) {
        const p=this.camera.project(x,y,z,this.screen);
        if (!p.onScreen) continue;
        c.strokeText('★'+count,p.x,p.y);
        c.fillText('★'+count,p.x,p.y);
      }
    }
    this.screenHits.length = 0;
    for (const n of this.pool) {
      if (!n.active) continue;
      const k = (this.clock - n.born) / (n.style==='upgrade' || n.style==='starUp' ? 1.15 : FEEL.numberLife);
      if (k >= 1) {
        n.active = false;
        continue;
      }
      const v = this.camera.project(n.x, n.y, n.z, this.screen);
      if (!v.onScreen) continue;
      if (n.dirty) this.label(n);
      const popAge = n.popped === n.born ? k : (this.clock - n.popped) / FEEL.numberLife;
      const scale = this.calm ? 1 : popAge < 0.12
        ? 0.78 + 0.45 * Math.sin((popAge / 0.12) * Math.PI * 0.68)
        : 1 + 0.16 * Math.max(0, 1 - (popAge - 0.12) * 5);
      const x = v.x + n.drift * k, y = v.y - 10 - (this.calm ? 14 : 39) * k;
      n.left = x - n.width * scale * 0.5;
      n.right = x + n.width * scale * 0.5;
      const half = n.height * scale * 0.5;
      let center = y - n.lift;
      // Successive hits on a packed swarm should not look like one long number.
      // Place in descending screen order so one scan finds the next clear row.
      for (const other of this.screenHits) {
        if (n.right < other.left || n.left > other.right) continue;
        if (center + half > other.top && center - half < other.bottom) center = other.top - half - 1;
      }
      n.lift = y - center;
      n.top = center - half;
      n.bottom = center + half;
      let at = this.screenHits.length;
      while (at && this.screenHits[at - 1].top < n.top) at--;
      for (let j = this.screenHits.length; j > at; j--) this.screenHits[j] = this.screenHits[j - 1];
      this.screenHits[at] = n;
      c.save();
      c.translate(x, center);
      c.scale(scale, scale);
      c.globalAlpha = Math.min(1, (1 - k) * 3.3);
      c.font = n.font;
      c.lineWidth = n.style === 'crit' ? 5.5 : 4.5;
      c.strokeText(n.text, 0, 0);
      c.fillStyle = n.color;
      c.fillText(n.text, 0, 0);
      c.restore();
    }
  }
  reset() {
    this.starMarks.length=0;
    for (const n of this.pool) n.active = false;
    this.clock = 0;
    this.ctx.clearRect(0, 0, this.w, this.h);
  }
  dispose() {
    this.el.remove();
  }
}
