import { MAP, ORCHARD_IDS } from '../data/map.js';
import { icon,towerColors } from './icons.js';
import { el,visible,flag,label } from './dom.js';
import { openRoads,pathOf,roadHead,spawnD } from './roads.js';

export function makeMap(canvas) {
  // Draw the terrain once per chapter. Fixed internal resolution is crisp at both HUD sizes.
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  const terrain=document.createElement('canvas');
  terrain.width=terrain.height=256;
  const bg=terrain.getContext('2d');
  const bounds=MAP.bounds;
  const scale=211/Math.max(bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ);
  const tx=128-scale*(bounds.maxX+bounds.minX)/2, ty=128-scale*(bounds.maxZ+bounds.minZ)/2;
  let cached='';
  function area(context,rect,color) {
    context.fillStyle=color;
    context.fillRect(rect[0],rect[1],rect[2]-rect[0],rect[3]-rect[1]);
  }
  function point(x,z,r,color,outline) {
    ctx.beginPath(); ctx.arc(x,z,r,0,Math.PI*2);
    ctx.fillStyle=color; ctx.fill();
    if(outline) { ctx.lineWidth=1; ctx.strokeStyle=outline; ctx.stroke(); }
  }
  return function draw(s) {
    // Every open road from its burrow to the barn (the shared trunk is simply drawn over), then a burrow
    // mark at the head of each.
    const roads=openRoads(s);
    const key=s.mode+'|'+s.chapter+'|'+roads.join(',');
    if(key !== cached) {
      cached=key;
      bg.setTransform(1,0,0,1,0,0);
      bg.fillStyle='#586648'; bg.fillRect(0,0,256,256);
      bg.setTransform(scale,0,0,scale,tx,ty);
      for(const region of MAP.regions) if(region.chapter<=s.chapter || s.mode==='endless') area(bg,region.rect,'#c1c67c');
      bg.lineJoin='round'; bg.lineCap='round';
      const holes=[];
      for(const id of roads) {
        const path=pathOf(id), head=roadHead(id,s.chapter);
        bg.setLineDash(path.air ? [1.2,2] : []);
        bg.strokeStyle=path.air ? '#ffefd0' : '#986b45'; bg.lineWidth=path.air ? 0.9 : 2.3;
        bg.beginPath(); bg.moveTo(head.x,head.z);
        for(let i=head.from+1;i<path.points.length;i++) bg.lineTo(path.points[i][0],path.points[i][1]);
        bg.stroke();
        if(!path.air) holes.push(head);
      }
      bg.setLineDash([]);
      for(const hole of holes) {
        bg.fillStyle='#513c2d'; bg.beginPath(); bg.arc(hole.x,hole.z,2.3,Math.PI,0);
        bg.closePath(); bg.fill(); bg.lineWidth=0.7; bg.strokeStyle='#f5d19a'; bg.stroke();
      }
    }
    ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(terrain,0,0);
    ctx.setTransform(scale,0,0,scale,tx,ty);
    const b=s.barn;
    ctx.fillStyle='#844b32'; ctx.fillRect(b.x-2.3,b.z-2.2,4.6,4.4);
    ctx.beginPath(); ctx.moveTo(b.x-3.6,b.z-1.4); ctx.lineTo(b.x,b.z-5); ctx.lineTo(b.x+3.6,b.z-1.4); ctx.fillStyle='#f8b865'; ctx.fill();
    for(const p of s.plots) if(p.open && p.towerId===null && ORCHARD_IDS.has(p.id)) {
      ctx.fillStyle='#785734'; ctx.fillRect(p.x-0.6,p.z,1.2,2.2);
      point(p.x,p.z-0.6,1.9,'#54944f','#e3efb0');
    }
    // Posts, the marching animals, crates and the hero: where the wave is on the long road.
    for(const t of s.towers) point(t.x,t.z,1.8,towerColors[t.type],'#473628');
    for(const e of s.enemies) point(e.x,e.z,e.boss?3.6:1.17,e.boss?'#b72138':'#df5840',e.boss?'#ffdb72':null);
    for(const c of s.crates) {ctx.fillStyle='#ffcd3e';ctx.fillRect(c.x-1.9,c.z-1.9,3.8,3.8);}
    point(s.hero.x,s.hero.z,2.5,'#fffdf0','#217aab');
  };
}

const rotations=Array.from({length:361},(_,i)=>'rotate('+(i-180)+'deg)');
export function makeWorld(layer, tray, safe, project) {
  const pixels=[];
  const tags=[], pins=[], alerts=[], near=[], targets=[], towerMap=new Map(), sending=new Map();
  let tagCount=0, pinCount=0, alertCount=0, width=0,height=0,left=0,right=0,top=0,bottom=0,trayHeight=0;
  function measure() {
    width=window.innerWidth; height=window.innerHeight;
    for(let i=pixels.length;i<=Math.max(width,height);i++) pixels.push(i+'px');
    const style=getComputedStyle(safe);
    left=parseFloat(style.paddingLeft)||0; right=parseFloat(style.paddingRight)||0;
    top=parseFloat(style.paddingTop)||0; bottom=parseFloat(style.paddingBottom)||0;
    const measured=Math.ceil(tray.getBoundingClientRect().height);
    if(measured!==trayHeight) {
      trayHeight=measured;
      tray.parentElement.style.setProperty('--sheet-h',measured+'px');
    }
  }
  window.addEventListener('resize',measure);
  const observer=new ResizeObserver(measure);
  observer.observe(tray); observer.observe(safe);
  measure();
  function place(node,x,y) {
    x=Math.round(x);y=Math.round(y);
    if(node._agX!==x) {node._agX=x;node.style.setProperty('--x',pixels[x] ?? x+'px');}
    if(node._agY!==y) {node._agY=y;node.style.setProperty('--y',pixels[y] ?? y+'px');}
  }
  function reset() {
    for(const n of tags) visible(n,false);
    for(const n of pins) visible(n,false);
    for(const n of alerts) visible(n,false);
    near.length=targets.length=0; tagCount=pinCount=alertCount=0; towerMap.clear(); sending.clear();
  }
  function tagAt(i) {
    if(tags[i]) return tags[i];
    const n=el('div','ag-world-tag');
    n.append(el('span','ag-tag-band','추천'),el('b','ag-tag-text'));
    layer.append(n); return tags[i]=n;
  }
  function pinAt(i) {
    if(pins[i]) return pins[i];
    const n=el('div','ag-pin');
    n.append(el('i'),el('span'));
    layer.append(n); return pins[i]=n;
  }
  function refresh(s,sim,recommended) {
    near.length=targets.length=0;
    towerMap.clear();
    for(const t of s.towers) {
      towerMap.set(t.id,t);
      if(t.stunned>0 || t.disabled>0) targets.push({obj:t,art:'warn',y:3,near:(t.x-s.hero.x)**2+(t.z-s.hero.z)**2<=196});
    }
    for(const p of s.plots) {
      const suggested=p.id===recommended;
      if(!p.open || (!suggested && (p.x-s.hero.x)**2+(p.z-s.hero.z)**2>196)) continue;
      const t=towerMap.get(p.towerId);
      const info=t ? sim.towerInfo(t.id) : null;
      // v3: fewer labels. An empty site is its "+" marker (only the recommended one is named); a post is
      // labelled when it waits for a choice or when its next upgrade can be paid right now. The site the
      // hero stands by has its panel open and needs no label.
      const due=info ? Math.max(0,info.nextCost-info.paid) : 0;
      const waiting=!!(info?.traitOffer || info?.branchChoice);
      if(!suggested && (!info || p.id===s.hero.padPlotId || (!waiting && !(info.nextCost>0 && s.money>=due)))) continue;
      const n=tagAt(near.length);
      const close=(p.x-s.hero.x)**2+(p.z-s.hero.z)**2<=25;
      let tag=ORCHARD_IDS.has(p.id) ? '+ 나무 터' : '+ 짓기';
      if(info?.traitOffer) tag='특성 선택';
      else if(info?.branchChoice) tag='갈래 선택';
      else if(info) {
        // "강화 240 · 초당 피해 +56%" next to the pad, "강화 240 · +56%" from afar (§20.12).
        const nextDps=Number.isFinite(info.next?.dps) ? info.next.dps : info.nextPreview?.dps;
        const pct=!(info.dps>0) ? 0 : Number.isFinite(info.next?.dpsGain) ? Math.round(info.next.dpsGain*100) :
          nextDps>0 ? Math.round((nextDps/info.dps-1)*100) : 0;
        tag='강화 '+Math.max(0,info.nextCost-info.paid)+(pct>0?(close?' · 초당 피해 +':' · +')+pct+'%':'');
        // Trees: what the next level adds to each wave's harvest (§20.10), only up close.
        const more=info.family==='tree' && Number.isFinite(info.next?.yieldPerWave) && Number.isFinite(info.yieldPerWave) ?
          Math.round(info.next.yieldPerWave-info.yieldPerWave) : 0;
        if(close && more>0) tag+=' · 웨이브마다 +'+more;
      }
      label(n.children[1],tag);
      visible(n.children[0],suggested);
      if(suggested) targets.push({obj:{x:p.x,z:p.z},art:'build',y:.42,suggested:true});
      near.push(p);
    }
    for(let i=near.length;i<tagCount;i++) visible(tags[i],false);
    tagCount=near.length;
    for(const e of s.enemies) if(e.boss || e.type==='toad') targets.push({obj:e,art:e.type,y:1.5});
    for(const c of s.crates) targets.push({obj:c,art:'crate',y:1});
    if(s.barn.hp<30) targets.push({obj:s.barn,art:'barn',y:1});
    // Where the animals come from: an arrow to every open burrow the next wave is about to leave, or
    // that animals have just left. It holds for a few seconds so gaps in a wave do not make it blink.
    const w=s.wave, soon=w.next!=null && (s.phase==='build' || s.phase==='countdown' || w.nextIn!=null);
    for(const id of openRoads(s)) {
      if(pathOf(id).air) continue;
      let coming=soon && !!w.preview?.some(row=>row.pathId===id);
      if(!coming) {
        const mouth=spawnD(s,id);
        for(const e of s.enemies)
          if(e.pathId===id && e.spawnT<2 && e.d-mouth<12 && !(e.hidden && !e.revealed)) {coming=true;break;}
      }
      if(coming) sending.set(id,s.t+6);
      if(sending.get(id)>s.t) targets.push({obj:roadHead(id,s.chapter),art:'burrow',y:1});
    }
  }
  function position() {
    // CONTRACT-GAP: projection result allocation belongs to worldToScreen. The UI
    // consumes each result immediately, so the view can safely reuse one object.
    const x0=left+23,x1=width-right-23,y0=top+68;
    const y1=Math.max(y0+32,height-bottom-23-(tray.classList.contains('open')?trayHeight:0));
    const inside=p=>p.onScreen && p.x>=x0 && p.x<=x1 && p.y>=y0+20 && p.y<=y1;
    for(let i=0;i<near.length;i++) {
      // In front of the site (toward the camera), at its foot.
      const p=near[i], n=tags[i], pos=project(p.x,.3,p.z+(p.towerId!=null ? 1.5 : 1.15));
      visible(n,n.firstChild.hidden ? pos.onScreen : inside(pos));
      if(pos.onScreen) place(n,pos.x,pos.y);
    }
    let count=0,warnings=0;
    const cx=width/2,cy=height/2;
    for(let i=0;i<targets.length;i++) {
      const target=targets[i], p=target.obj, pos=project(p.x,target.y,p.z);
      if(target.suggested ? inside(pos) : pos.onScreen) {
        if(target.near) {
          let bubble=alerts[warnings];
          if(!bubble) {
            bubble=el('div','ag-world-tag');
            bubble.append(el('span','ag-alert','!'));
            layer.append(bubble);alerts[warnings]=bubble;
          }
          visible(bubble,true);place(bubble,pos.x,pos.y);warnings++;
        }
        continue;
      }
      if(!Number.isFinite(pos.x) || !Number.isFinite(pos.y)) continue;
      const dx=pos.x-cx,dy=pos.y-cy;
      const k=Math.min(dx>0?(x1-cx)/dx:dx<0?(x0-cx)/dx:Infinity,
        dy>0?(y1-cy)/dy:dy<0?(y0-cy)/dy:Infinity);
      if(!Number.isFinite(k)) continue;
      const n=pinAt(count++);
      visible(n,true);
      if(n._art!==target.art) {
        n._art=target.art;
        if(target.suggested) n.lastChild.textContent='추천';
        else n.lastChild.innerHTML=icon(target.art);
        flag(n,'suggested',target.suggested);
        flag(n,'danger',target.art==='warn'||target.art==='barn');
        flag(n,'burrow',target.art==='burrow');
      }
      let x=Math.max(x0,Math.min(x1,cx+dx*k)), y=Math.max(y0,Math.min(y1,cy+dy*k));
      // Spread co-located edge targets along the same edge.
      for(let j=0;j<count-1;j++) {
        if(Math.abs(x-pins[j]._agX)<28 && Math.abs(y-pins[j]._agY)<28) {
          if(x===x0 || x===x1) y=pins[j]._agY+30<=y1?pins[j]._agY+30:pins[j]._agY-30;
          else x=pins[j]._agX+30<=x1?pins[j]._agX+30:pins[j]._agX-30;
        }
      }
      place(n,Math.max(x0,Math.min(x1,x)),Math.max(y0,Math.min(y1,y)));
      const angle=Math.round(Math.atan2(dy,dx)*180/Math.PI);
      if(n._angle!==angle) {n._angle=angle;n.firstChild.style.transform=rotations[angle+180];}
    }
    for(let i=count;i<pinCount;i++) visible(pins[i],false);
    for(let i=warnings;i<alertCount;i++) visible(alerts[i],false);
    pinCount=count;
    alertCount=warnings;
  }
  return {refresh,position,reset};
}
