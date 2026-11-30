import { FEEL, NUMBER_STYLE } from './feel.js';

// A hit a pairing made stronger says which one: 감전 (wet + lightning), 깨짐 (frozen + cannon), 방어↓ (shredded armour), 약점 (flipped).
const SYNERGY_WORD = { shock: '감전! ', shatter: '깨짐! ', sting: '방어↓ ', flip: '약점! ' };
const isSynergy = style => style in SYNERGY_WORD;

const starFont = 'bold 16px Jua, "Malgun Gothic", sans-serif';
function paintStar(pen, text, x, y) {
  pen.font = starFont;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  pen.strokeStyle = '#332333';
  pen.lineWidth = 3.5;
  pen.strokeText(text, x, y);
  pen.fillStyle = '#eae6ff';
  pen.fillText(text, x, y);
}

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
    this.pool = Array.from({ length: FEEL.numberLimit }, () => ({ active: false }));
    this.active = 0;
    this.limit = FEEL.numberLimit;
    this.ratioCap = 1.5;
    this.drawn = false;
    this.el.style.visibility = 'hidden';
    this.fonts = [];
    this.rasters = new Map();
    this.blastTotals = [{ value: 0 }, { value: 0 }];
    this.starMarks = [];
    this.projectedStars = [];
    this.visibleStars = 0;
    this.snap = false;
    this.onlyStars = false;
    document.fonts?.ready.then(() => {
      this.clearRasters();
      this.projectedStars.length = 0;
      this.onlyStars = false;
    });
    this.screenHits = [];
  }
  clearRasters() {
    this.rasters.clear();
    for (const n of this.pool) { n.raster=null; n.font=null; n.dirty=true; }
  }
  setBudget(economy, ratioCap, crowded = false) {
    const limit = crowded ? 12 : economy ? 28 : FEEL.numberLimit;
    if (limit < this.limit) {
      // Let a priority cue finish when auto quality drops in the middle of it.
      for (let i = limit - 6; i < this.pool.length; i++) {
        const n = this.pool[i];
        if (n.active && !n.priority) { n.active = false; this.active--; }
      }
    }
    this.limit = limit;
    this.snap = !!economy;
    if (this.ratioCap === ratioCap) return;
    this.ratioCap = ratioCap;
    if (this.w) this.resize(this.w, this.h);
  }
  resize(w, h) {
    const ratio = Math.min(window.devicePixelRatio || 1, this.ratioCap);
    if (ratio !== this.ratio) {
      this.clearRasters();
      this.projectedStars.length = 0;
    }
    this.onlyStars = false;
    this.ratio = ratio;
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
  // One ordinary total and one critical total per explosion preserve both amounts.
  addBlast(blast, value, y, style, blocked, maxHp, resist) {
    if (this.blast !== blast) {
      this.flushBlasts();
      this.blast = blast;
    }
    const sum = this.blastTotals[style === 'crit' ? 1 : 0];
    if (!sum.value) {
      sum.y = y;
      sum.style = style;
      sum.weight = 0;
      sum.blocked = false;
      sum.resist = true;
    }
    if (style !== 'blocked') sum.style = style;
    sum.value += value;
    sum.weight += maxHp > 0 ? Math.min(1, value / maxHp) : 0;
    sum.blocked ||= blocked;
    sum.resist &&= resist;
  }
  flushBlasts() {
    if (!this.blast) return;
    for (const sum of this.blastTotals) {
      if (!sum.value) continue;
      this.add(this.blast, sum.value, this.blast.x, sum.y, this.blast.z, sum.style, sum.blocked,
        0, true, sum.resist, false, sum.weight);
      sum.value = 0;
    }
    this.blast = null;
  }
  add(id, value, x, y, z, style, blocked = false, maxHp = 0, blast = false, resist = false,
      boss = false, weight = maxHp > 0 ? Math.min(1, value / maxHp) : 0) {
    const label = style === 'upgrade' || style === 'starUp';
    const damage = !label && style !== 'multi' && style !== 'gold';
    const priority = label || style === 'multi' || style === 'gold' || style === 'bite' ? 3
      : boss || style === 'crit' || isSynergy(style) ? 2 : blast ? 1 : 0;
    const end = priority ? this.limit : this.limit - 6;
    let chosen = null, oldest = null;
    for (let i = 0; i < end; i++) {
      const n = this.pool[i];
      if (!n.active) { chosen ??= n; continue; }
      if (label && n.style === style && n.id === id) { chosen = n; break; }
      const age = this.clock - n.born;
      const merge = blast ? n.blast && (style === 'crit') === (n.style === 'crit') &&
        age < FEEL.blastNumberWindow && (x - n.x) ** 2 + (z - n.z) ** 2 <= 1.8 ** 2
        : damage && n.damage && n.id === id && !n.blast && age < FEEL.numberWindow;
      if (merge) {
        n.value += value;
        n.weight += weight;
        n.blocked ||= blocked;
        n.resist = blast ? n.resist && resist : n.resist || resist;
        if (style === 'crit' || (isSynergy(style) && n.style !== 'crit') || (n.style === 'blocked' && style !== 'blocked')) n.style = style;
        if (priority > n.priority) { n.lift = 0; n.priority = priority; }
        n.x = x; n.y = y + 0.35; n.z = z;
        n.popped = this.clock;
        n.dirty = true;
        return;
      }
      if (n.priority <= priority && (!oldest || n.priority < oldest.priority ||
          (n.priority === oldest.priority && n.born < oldest.born))) oldest = n;
    }
    // Let a player read a new ordinary number before another target displaces it.
    if (!chosen && (!oldest || (!priority && this.clock - oldest.born < FEEL.numberWindow))) return;
    const n = chosen || oldest;
    if (!n.active) this.active++;
    n.priority = priority;
    n.id = id;
    n.damage = damage;
    n.value = value;
    n.weight = weight;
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
    const amount = n.damage && n.value < 1 ? Math.round(n.value * 10) / 10 : Math.round(n.value);
    const upgrade = n.style === 'upgrade', starUp = n.style === 'starUp';
    const shown = n.style === 'bite' ? Math.max(0.1, Math.round(n.value * 10) / 10) : amount;
    const [color, base] = upgrade ? (amount===5 ? ['#d6ccff',38] : ['#fff2a0',31]) :
      starUp ? (amount===5 ? ['#d6ccff',40] : ['#c4bcff',34]) : NUMBER_STYLE[n.style];
    const size = upgrade || starUp || n.style === 'multi' ? base : Math.round(base * (0.83 + Math.min(0.70, 0.49 * Math.sqrt(n.weight))));
    const font = this.fonts[size] ??= size + 'px Jua, "Malgun Gothic", sans-serif';
    if (n.font === font && n.shown === shown && n.lastStyle === n.style &&
        n.lastResist === n.resist && n.lastBlocked === n.blocked) return;
    n.font = font; n.shown = shown; n.lastStyle = n.style;
    n.lastResist = n.resist; n.lastBlocked = n.blocked;
    let text = (n.resist ? '▼ ' : n.blocked ? '🛡︎ ' : '') +
      (n.style === 'crit' ? '치명! ' : n.style === 'gold' ? '+' : SYNERGY_WORD[n.style] ?? '') + shown;
    if (n.style === 'multi') text = '×' + shown + '!';
    if (n.style === 'bite') text = '곳간 −' + shown;
    if (upgrade) text = 'Lv ' + shown + '!';
    if (starUp) text = '★' + shown + '!';
    // Hordes repeat amounts across many different pool slots. Share their
    // finished rasters and recycle only a tile no slot still refers to.
    const key=n.style+'/'+size+'/'+text;
    if (n.raster) n.raster.users--;
    let raster=this.rasters.get(key);
    if (!raster) {
      if (this.rasters.size>=this.pool.length+32) {
        for (const [old,tile] of this.rasters) if (!tile.users) {
          this.rasters.delete(old);
          raster=tile;
          break;
        }
      }
      if (!raster) {
        const bitmap=document.createElement('canvas');
        bitmap.width=bitmap.height=1;
        raster={bitmap,pen:bitmap.getContext('2d'),users:0};
      }
      this.paintLabel(raster,text,font,size,color,n.style==='crit');
      this.rasters.set(key,raster);
    }
    raster.users++;
    n.raster=raster;
  }
  paintLabel(raster,text,font,size,color,crit) {
    const { bitmap, pen } = raster;
    pen.font = font;
    raster.width = pen.measureText(text).width + 6;
    raster.height = size + 2;
    const scale = this.ratio * (this.calm ? 1 : 1.23);
    raster.bw = Math.ceil((raster.width + 8) * scale);
    raster.bh = Math.ceil((size * 1.55 + 8) * scale);
    if (bitmap.width < raster.bw) bitmap.width = raster.bw;
    if (bitmap.height < raster.bh) bitmap.height = raster.bh;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    raster.widthDrawn = raster.bw / scale;
    raster.heightDrawn = raster.bh / scale;
    pen.clearRect(0, 0, raster.widthDrawn, raster.heightDrawn);
    pen.font = font;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.lineJoin = 'round';
    pen.strokeStyle = '#332333';
    pen.lineWidth = crit ? 5.5 : 4.5;
    pen.strokeText(text, raster.widthDrawn / 2, raster.heightDrawn / 2);
    pen.fillStyle = color;
    pen.fillText(text, raster.widthDrawn / 2, raster.heightDrawn / 2);
  }
  update(dt) {
    this.flushBlasts();
    this.clock += dt;
  }
  projectStars() {
    let seen = 0, changed = false;
    for (const {x, y, z, count} of this.starMarks) {
      const p = this.camera.project(x, y, z, this.screen);
      if (!p.onScreen) continue;
      const mark = this.projectedStars[seen++] ??= {};
      mark.moved = mark.x !== p.x || mark.y !== p.y;
      if (mark.moved || mark.count !== count) changed = true;
      mark.x = p.x;
      mark.y = p.y;
      mark.count = count;
    }
    changed ||= seen !== this.visibleStars;
    this.visibleStars = seen;
    return changed;
  }
  // Economy tiers (every phone) blit one cached raster of "★N" at whole canvas pixels. The exact path below repaints
  // the stroked text whenever a moving label sits between pixels, which at stage 20 cost a sixth of the frame.
  blitStar(mark) {
    const {x, y, count} = mark, ratio = this.ratio;
    if (mark.snapCount !== count || mark.snapRatio !== ratio) {
      const pen = (mark.snapPen ??= (mark.snapBitmap = document.createElement('canvas')).getContext('2d'));
      pen.font = starFont;
      const w = 2 * Math.ceil((pen.measureText('★' + count).width / 2 + 4) * ratio), h = 2 * Math.ceil(16 * ratio);
      mark.snapBitmap.width = w;
      mark.snapBitmap.height = h;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      paintStar(pen, '★' + count, w / 2 / ratio, h / 2 / ratio);
      mark.snapCount = count;
      mark.snapRatio = ratio;
    }
    const {snapBitmap: bitmap} = mark, w = bitmap.width, h = bitmap.height;
    this.ctx.drawImage(bitmap, (Math.round(x * ratio) - w / 2) / ratio, (Math.round(y * ratio) - h / 2) / ratio, w / ratio, h / ratio);
  }
  drawStar(i) {
    const mark = this.projectedStars[i];
    if (this.snap) return this.blitStar(mark);
    const {x, y, count} = mark, ratio = this.ratio;
    const px = x * ratio, py = y * ratio;
    if (mark.cachedCount !== count) {
      mark.text = '★' + count;
      mark.bitmap ??= document.createElement('canvas');
      mark.pen ??= mark.bitmap.getContext('2d');
      mark.pen.font = starFont;
      mark.bitmap.width = 2 * Math.ceil((mark.pen.measureText(mark.text).width / 2 + 4) * ratio);
      mark.bitmap.height = 2 * Math.ceil(16 * ratio);
      mark.cachedCount = count;
      mark.phaseX = undefined;
    }
    const {bitmap, pen} = mark, w = bitmap.width, h = bitmap.height;
    const left = Math.floor(px) - w / 2, top = Math.floor(py) - h / 2;
    const phaseX = px - Math.floor(px), phaseY = py - Math.floor(py);
    const shifted = phaseX !== mark.phaseX || phaseY !== mark.phaseY;
    // Subpixel motion needs native text antialiasing. Overlapping labels also need the
    // original stroke and fill passes on top of the earlier label.
    if (shifted && mark.moved && mark.phaseX !== undefined) return paintStar(this.ctx, mark.text, x, y);
    for (let j = 0; j < i; j++) {
      const other = this.projectedStars[j];
      if (Math.abs(x - other.x) * ratio <= (w + other.bitmap.width) / 2 + 1 &&
          Math.abs(y - other.y) * ratio <= h + 1) return paintStar(this.ctx, mark.text, x, y);
    }
    if (shifted) {
      mark.phaseX = phaseX;
      mark.phaseY = phaseY;
      pen.setTransform(ratio, 0, 0, ratio, -left, -top);
      pen.clearRect(left / ratio, top / ratio, w / ratio, h / ratio);
      paintStar(pen, mark.text, x, y);
    }
    this.ctx.drawImage(bitmap, left / ratio, top / ratio, w / ratio, h / ratio);
  }
  draw() {
    const c = this.ctx;
    if (!this.active && !this.starMarks.length && !this.drawn) return;
    const changed = this.projectStars();
    if (!this.active && this.onlyStars && !changed) return;
    if (this.drawn) c.clearRect(0, 0, this.w, this.h);
    c.globalAlpha = 1;
    for (let i = 0; i < this.visibleStars; i++) this.drawStar(i);
    let visible = this.visibleStars > 0;
    let placed = 0;
    // Place the bite, purchase and critical labels first so the swarm is displaced around them.
    for (let priority = 3; priority >= 0; priority--) {
      for (const n of this.pool) {
        if (!n.active || n.priority !== priority) continue;
        const k = (this.clock - n.born) / (n.style==='upgrade' || n.style==='starUp' ? 1.15 : FEEL.numberLife);
        if (k >= 1) {
          n.active = false;
          this.active--;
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
        const raster=n.raster;
        n.left = x - raster.width * scale * 0.5;
        n.right = x + raster.width * scale * 0.5;
        const half = raster.height * scale * 0.5;
        let center = y - n.lift;
        // Successive hits on a packed swarm should not look like one long number.
        // Place in descending screen order so one scan finds the next clear row.
        for (let i = 0; i < placed; i++) {
          const other = this.screenHits[i];
          if (n.right < other.left || n.left > other.right) continue;
          if (center + half > other.top && center - half < other.bottom) center = other.top - half - 1;
        }
        n.lift = y - center;
        n.top = center - half;
        n.bottom = center + half;
        let at = placed;
        while (at && this.screenHits[at - 1].top < n.top) at--;
        for (let j = placed; j > at; j--) this.screenHits[j] = this.screenHits[j - 1];
        this.screenHits[at] = n;
        placed++;
        visible = true;
        c.globalAlpha = Math.min(1, (1 - k) * 3.3);
        const w = raster.widthDrawn * scale, h = raster.heightDrawn * scale;
        c.drawImage(raster.bitmap, 0, 0, raster.bw, raster.bh, x - w / 2, center - h / 2, w, h);
      }
    }
    if (visible !== this.drawn) this.el.style.visibility = visible ? '' : 'hidden';
    this.drawn = visible;
    this.onlyStars = placed === 0;
  }
  reset() {
    this.starMarks.length = 0;
    this.visibleStars = 0;
    this.blast = null;
    for (const sum of this.blastTotals) sum.value = 0;
    for (const n of this.pool) n.active = false;
    this.active = this.clock = 0;
    if (this.drawn) this.ctx.clearRect(0, 0, this.w, this.h);
    this.el.style.visibility = 'hidden';
    this.drawn = false;
  }
  dispose() {
    this.el.remove();
  }
}
