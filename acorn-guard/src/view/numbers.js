import { COMBAT } from '../content/combat.js';
import { ko } from '../content/text.ko.js';
import { FAMILY_ORDER } from '../content/families.js';
import { FEEL, NUMBER_STYLE } from './feel.js';
export class Numbers {
  constructor(canvas, camera) {
    this.camera = camera;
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
    this.cards=[];
    this.sheet=new Image();
    this.sheet.src=new URL('../art/card-marks.svg',import.meta.url).href;
    this.limit=FEEL.numberLimit;
  }
  resize(w, h) {
    const ratio = Math.min(window.devicePixelRatio || 1, this.low?1:1.5);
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
    const damage = style !== 'multi' && style !== 'gold' && style !== 'upgrade';
    for (let i=0;i<this.limit;i++) {
      const n=this.pool[i];
      if (style==='upgrade' && n.active && n.style===style && n.id===id) {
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
      if (n.style !== 'multi' && n.style !== 'gold' && n.style !== 'upgrade' && (!oldest || n.born < oldest.born)) oldest = n;
    }
    if (merge) {
      // ▼ marks a number that only resisted hits went into: one weasel in a blast of mice is not.
      const fresh = !merge.targets.has(id);
      merge.targets.add(id);
      merge.value += value;
      merge.weight += maxHp > 0 ? Math.min(1,Number(value*1000n/BigInt(maxHp))/1000) : 0;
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
    n.weight = maxHp > 0 ? Math.min(1,Number(value*1000n/BigInt(maxHp))/1000) : 0;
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
    n.drift = style === 'multi' ? 0 : (Math.random() - 0.5) * 20;
    n.dirty = true;
  }
  label(n) {
    n.dirty = false;
    const unit=BigInt(COMBAT.milliHpPerHp);
    let amount=n.style==='bite'?n.value:(n.value+unit/2n)/unit;
    if(n.style!=='bite' && n.value>0n && n.value<unit) amount='0.'+String(n.value).padStart(String(unit).length-1,'0').replace(/0+$/,'');
    n.text=n.blocked && !n.value?'◇':(n.style==='crit'?'✦ ':n.style==='bite'?'−':'')+String(amount);
    const [color,base]=NUMBER_STYLE[n.style];
    const size=Math.round(base*(.81+.49*Math.sqrt(Math.min(1,n.weight))));
    n.color = color;
    n.font = size + 'px Jua, "Malgun Gothic", sans-serif';
    this.ctx.font = n.font;
    n.width = this.ctx.measureText(n.text).width + 6;
    n.height = size + 2;
  }
  card(family,point,source,duration,style) {
    this.cards.push({family,x:point.xU/COMBAT.unitsPerMeter,z:point.zU/COMBAT.unitsPerMeter,source,duration,style,start:this.clock});
  }
  quality(low) {
    if(this.low===low) return;
    this.low=low; this.limit=low?12:FEEL.numberLimit;
    if(this.w && this.h) this.resize(this.w,this.h);
    for(let i=this.limit;i<this.pool.length;i++) this.pool[i].active=false;
  }
  project(x,y,z) {
    const v=this.camera.project(x,y,z,this.screen);
    v.x-=this.camera.canvasRect.left; v.y-=this.camera.canvasRect.top;
    return v;
  }
  drawCards() {
    const c=this.ctx, r=this.camera.rect, b=this.camera.canvasRect;
    let n=0;
    for(const a of this.cards) {
      const k=(this.clock-a.start)/a.duration;
      if(k>=1) continue;
      this.cards[n++]=a;
      const p=this.project(a.x,.35,a.z), dx=p.x,dy=p.y;
      let sx=dx,sy=r.top-b.top+r.height-8;
      if(a.source) {
        const q=this.project(a.source.xU/COMBAT.unitsPerMeter,.9,a.source.zU/COMBAT.unitsPerMeter); sx=q.x; sy=q.y;
      }
      const e=this.reduced?1:1-(1-k)**2, x=sx+(dx-sx)*e;
      const y=sy+(dy-sy)*e-(this.reduced?0:Math.sin(k*Math.PI)*19);
      c.save(); c.globalAlpha=Math.min(1,(1-k)*7);
      if(a.style==='leaf') {
        for(let i=0;i<3;i++) {
          c.save(); c.translate(x+i*4-4,y-7*Math.sin(k*Math.PI+i)); c.rotate(k*2+i);
          c.fillStyle=i===1?'#d7e579':'#8eb958'; c.beginPath(); c.ellipse(0,0,3,6,.55,0,2*Math.PI); c.fill(); c.restore();
        }
      } else {
        if(a.style==='merge') this.sticker(a.family,dx,dy,21+5*Math.sin(k*Math.PI));
        this.sticker(a.family,x,y,27-7*k);
      }
      c.restore();
    }
    this.cards.length=n;
  }
  sticker(family,x,y,size) {
    const c=this.ctx;
    c.save();c.translate(x,y);c.fillStyle='#fff2cb';c.strokeStyle='#765032';c.lineWidth=1.7;
    c.beginPath();c.roundRect(-size/2,-size*.61,size,size*1.15,4);c.fill();c.stroke();
    const index=FAMILY_ORDER.indexOf(family);
    if(index>=0 && this.sheet.complete && this.sheet.naturalWidth) c.drawImage(this.sheet,index*40,0,40,40,-size*.46,-size*.50,size*.92,size*.92);
    c.restore();
  }
  labels(towers,terrain,low,growth) {
    const c=this.ctx,field=this.camera;
    c.font='bold 12px Jua, system-ui'; c.textAlign='center'; c.textBaseline='middle';
    const seen=[],candidates=[],rect=field.rect,b=field.canvasRect;
    for(const t of towers) {
      const r=terrain.plots.get(t.plotId);
      if(!r) continue;
      const pos=r.rig.root.position,p=this.project(pos.x,.22,pos.z+.74);
      if(!p.onScreen) continue;
      const text='★'+t.stars, width=Math.min(this.w*.53,Math.ceil(c.measureText(text).width)+10);
      const focus=terrain.selection?.point;
      const selected=focus && focus.xU===Math.round(pos.x*COMBAT.unitsPerMeter) && focus.zU===Math.round(pos.z*COMBAT.unitsPerMeter);
      const dx=p.x+b.left-rect.left-rect.width/2,dy=p.y+b.top-rect.top-rect.height/2;
      candidates.push({x:p.x,y:p.y,w:width,text,priority:selected?2:growth?.has(t.id)?1:0,d:dx*dx+dy*dy});
    }
    candidates.sort((a,b)=>b.priority-a.priority||a.d-b.d);
    for(const p of candidates) {
      if(seen.some(q=>Math.abs(q.x-p.x)<(q.w+p.w)/2+2 && Math.abs(q.y-p.y)<16)) continue;
      if(low && seen.length>=12) break;
      c.fillStyle='#48362c';c.beginPath();c.roundRect(p.x-p.w/2,p.y-7.5,p.w,15,5);c.fill();
      c.fillStyle='#ffe5a0';c.fillText(p.text,p.x,p.y+.3,p.w-4);seen.push(p);
    }
    for(const [key,pos] of [['hud.burrow',terrain.burrow.rig.root.position],['hud.barnName',terrain.door]]) {
      const p=this.project(pos.x,.5,pos.z);
      if(p.onScreen) continue;
      const x=Math.max(rect.left-b.left+24,Math.min(rect.left-b.left+rect.width-24,p.x));
      const y=Math.max(rect.top-b.top+12,Math.min(rect.top-b.top+rect.height-12,p.y));
      const label=(p.y<y?'▲ ':'▼ ')+ko(key),w=c.measureText(label).width+14;
      c.fillStyle='#473829';c.beginPath();c.roundRect(x-w/2,y-9,w,18,8);c.fill();c.fillStyle='#fff1ce';c.fillText(label,x,y);
    }
  }
  update(dt) {
    this.clock += dt;
  }
  draw(towers,terrain,low,growth) {
    const c = this.ctx;
    c.clearRect(0, 0, this.w, this.h);
    const r=this.camera.rect,b=this.camera.canvasRect;
    c.save(); c.beginPath(); c.rect(r.left-b.left,r.top-b.top,r.width,r.height); c.clip();
    if(terrain?.board) this.labels(towers,terrain,low,growth);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.strokeStyle = '#332333';
    this.screenHits.length = 0;
    for (const n of this.pool) {
      if (!n.active) continue;
      const k = (this.clock - n.born) / (n.style==='upgrade' ? 1.15 : FEEL.numberLife);
      if (k >= 1) {
        n.active = false;
        continue;
      }
      const v = this.project(n.x,n.y,n.z);
      if (!v.onScreen) continue;
      if (n.dirty) this.label(n);
      const popAge = n.popped === n.born ? k : (this.clock - n.popped) / FEEL.numberLife;
      const scale = popAge < 0.12
        ? 0.78 + 0.45 * Math.sin((popAge / 0.12) * Math.PI * 0.68)
        : 1 + 0.16 * Math.max(0, 1 - (popAge - 0.12) * 5);
      const x = v.x + n.drift * k, y = v.y - 10 - 39 * k;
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
    this.drawCards(); c.restore();
  }
  reset() {
    for (const n of this.pool) n.active = false;
    this.clock = 0; this.cards.length=0;
    this.ctx.clearRect(0, 0, this.w, this.h);
  }
  dispose() {
    this.el.remove();
  }
}
