import { MAP } from '../data/map.js';
import { FOOTPRINT, HILL } from '../data/constants.js';
import { roadColor, roadsInPlay, SHARED_TINT } from '../data/road-cues.js';
import { roadLegs, routes as routesOf } from '../sim/world.js';
import { icon,towerColors } from './icons.js';
import { el,visible,flag,label } from './dom.js';
import { makePointers, measureKeepOut, edgeSpot } from './pointers.js';

// One sprout silhouette for the screen-space sign and the minimap.
const SPROUT='M-1 10V2Q-12 3 -12 -7Q-3 -8 0 -1Q2 -10 12 -10Q12 0 2 2V10Z';
const SPROUT_ICON='<svg class="ag-icon" viewBox="-15 -15 30 30" aria-hidden="true"><path d="'+SPROUT+'" fill="#a7df77" stroke="#285225" stroke-width="2.4"/></svg>';

function burialTime(bosses,towerId) {
  let time=Infinity;
  for(const boss of bosses) if(boss.burial?.towerIds.includes(towerId)) time=Math.min(time,boss.burial.remaining);
  return time;
}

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
  const forecast=new Set(), live=new Set(), routes=routesOf(MAP), shared='#'+SHARED_TINT.toString(16).padStart(6,'0');
  let cached='', shown=96, legs=[];
  const byFamily=new Map();
  // The map's size on screen (47 px on a phone, 120 px on a desktop), for marks that keep a readable size.
  new ResizeObserver(()=>{ shown=Math.max(40,canvas.clientWidth || 96); }).observe(canvas);
  function area(context,rect,color) {
    context.fillStyle=color;
    context.fillRect(rect[0],rect[1],rect[2]-rect[0],rect[3]-rect[1]);
  }
  function point(x,z,r,color,outline) {
    ctx.beginPath(); ctx.arc(x,z,r,0,Math.PI*2);
    ctx.fillStyle=color; ctx.fill();
    if(outline) { ctx.lineWidth=1; ctx.strokeStyle=outline; ctx.stroke(); }
  }
  // v2.2: one leg of the road tree (view/roads.js roadLegs): route distances [from, to] of one road.
  function road(context,leg) {
    const {route,from,to}=leg;
    let i=1;
    while(i<route.lengths.length-1 && route.lengths[i]<=from) i++;
    const at=(d,j)=>{
      const a=route.points[j-1], b=route.points[j], u=(d-route.lengths[j-1])/(route.lengths[j]-route.lengths[j-1] || 1);
      return [a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u];
    };
    context.beginPath();
    const [x,z]=at(from,i);
    context.moveTo(x,z);
    for(;i<route.lengths.length-1 && route.lengths[i]<to;i++) context.lineTo(route.points[i][0],route.points[i][1]);
    const [ex,ez]=at(to,i);
    context.lineTo(ex,ez);
    context.stroke();
  }
  // v2.1 plot marks, sized in screen pixels (u: map metres per CSS pixel) so they still read on the 47 px phone map.
  const sprout=new Path2D(SPROUT);
  function drawSprout(p,u) {
    ctx.save();
    ctx.translate(p.x,p.z);
    ctx.scale(u/3,u/3);
    ctx.fillStyle='#a7df77'; ctx.strokeStyle='#285225'; ctx.lineWidth=2.4;
    ctx.fill(sprout); ctx.stroke(sprout);
    ctx.restore();
  }
  function hill(x,z,u) {
    ctx.beginPath(); ctx.moveTo(x-3*u,z+1.6*u); ctx.quadraticCurveTo(x,z-3.4*u,x+3*u,z+1.6*u); ctx.closePath();
    ctx.fillStyle='#b38d55'; ctx.fill(); ctx.lineWidth=.8*u; ctx.strokeStyle='#4a3214'; ctx.stroke();
  }
  return function draw(s) {
    const key=s.chapter+'|'+s.openPaths.join(',');
    if(key !== cached) {
      cached=key;
      legs=roadLegs(routes,s.openPaths);
      bg.setTransform(1,0,0,1,0,0);
      bg.fillStyle='#586648'; bg.fillRect(0,0,256,256);
      bg.setTransform(scale,0,0,scale,tx,ty);
      for(const region of MAP.regions) if(region.chapter<=s.chapter || s.mode==='endless') area(bg,region.rect,'#c1c67c');
      for(const water of MAP.water) if(water.chapter<=s.chapter) area(bg,water.rect,'#70bdcb');
      bg.lineJoin='round'; bg.lineCap='round';
      bg.strokeStyle='#a8784b'; bg.lineWidth=2.3;
      for(const leg of legs) road(bg,leg);
      for(const bridge of MAP.bridges) if(bridge.chapter<=s.chapter) area(bg,bridge.rect,'#ad8057');
    }
    ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(terrain,0,0);
    ctx.setTransform(scale,0,0,scale,tx,ty);
    const u=256/(scale*shown);
    // v2.1: the roads in play (the next wave's, the ones with animals now) in their colours, burrow first. v2.2: a
    // road's colour runs down its own branch; the stretch it shares with other roads after they meet is cream, once.
    roadsInPlay(s,forecast,live);
    ctx.lineJoin='round'; ctx.lineCap='round';
    const blink=.78+.22*Math.sin(performance.now()/190);
    for(const leg of legs) {
      let on=false, now=false;
      for(const id of leg.roads) { on||=forecast.has(id) || live.has(id); now||=live.has(id); }
      if(!on) continue;
      const color=leg.roads.length===1 ? roadColor(leg.route.id) : shared;
      ctx.globalAlpha=now ? 1 : blink;
      ctx.strokeStyle='#2a1a10'; ctx.lineWidth=4.4*u; road(ctx,leg);
      ctx.strokeStyle=color; ctx.lineWidth=2.8*u; road(ctx,leg);
    }
    for(const path of MAP.paths) {
      if(!s.openPaths.includes(path.id) || !(forecast.has(path.id) || live.has(path.id))) continue;
      ctx.globalAlpha=forecast.has(path.id) && !live.has(path.id) ? blink : 1;
      const [x,z]=path.points[0];
      point(x,z,3.6*u,roadColor(path.id),'#2a1a10');
    }
    ctx.globalAlpha=1;
    const b=s.barn;
    ctx.fillStyle='#844b32'; ctx.fillRect(b.x-2.3,b.z-2.2,4.6,4.4);
    ctx.beginPath(); ctx.moveTo(b.x-3.6,b.z-1.4); ctx.lineTo(b.x,b.z-5); ctx.lineTo(b.x+3.6,b.z-1.4); ctx.fillStyle='#f8b865'; ctx.fill();
    // The hill sits below the tower mark. The orchard sprout sits above it.
    for(const p of s.plots) {
      if(!p.open) continue;
      if(p.high) hill(p.x,p.z,u);
    }
    // A tower kind without a map colour yet (a new tower) still shows (an unset fillStyle keeps the last one).
    for(const group of byFamily.values()) group.length=0;
    for(const t of s.towers) {
      if(Number.isFinite(burialTime(s.bosses,t.id))) point(t.x,t.z,4*u,'#ffba5a','#5e2a12');
      if(!byFamily.has(t.type)) byFamily.set(t.type,[]);
      byFamily.get(t.type).push(t);
    }
    for(const [family,group] of byFamily) if(group.length) {
      ctx.beginPath();
      for(const t of group) {ctx.moveTo(t.x+1.8,t.z);ctx.arc(t.x,t.z,1.8,0,Math.PI*2);}
      ctx.fillStyle=towerColors[family] ?? '#c9b48a'; ctx.fill();
      ctx.lineWidth=1; ctx.strokeStyle='#473628'; ctx.stroke();
    }
    for(const p of s.plots) if(p.open && p.orchard) drawSprout(p,u);
    if(s.enemies.length) {
      ctx.beginPath();
      for(const e of s.enemies) if(!e.boss) {ctx.moveTo(e.x+1.17,e.z);ctx.arc(e.x,e.z,1.17,0,Math.PI*2);}
      ctx.fillStyle='#df5840'; ctx.fill();
      for(const e of s.enemies) if(e.boss) point(e.x,e.z,3.6,'#b72138','#ffdb72');
    }
    for(const c of s.crates) {ctx.fillStyle='#ffcd3e';ctx.fillRect(c.x-1.9,c.z-1.9,3.8,3.8);}
    point(s.hero.x,s.hero.z,2.5,'#fffdf0','#217aab');
  };
}

const rotations=Array.from({length:361},(_,i)=>'rotate('+(i-180)+'deg)');
// Hill labels appear nearby. The orchard remains labelled at every distance.
const FIELD_R=4.5;
// The 언덕 터 mark: the mound, its stone wall and red pennant, as the 3D plot has them.
const HILL_ICON='<svg class="ag-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">'+
  '<path d="M3 35q2-14 17-15 15 1 17 15z" fill="#93a659" stroke="#3a291f" stroke-width="2"/>'+
  '<path d="M6 30h28" stroke="#c2c1b1" stroke-width="4"/><path d="M6 30h28" stroke="#757f84" stroke-width="1.2" stroke-dasharray="4 3"/>'+
  '<path d="M25 20V4" stroke="#3a291f" stroke-width="2.2"/><path d="m25 4 10 3.5L25 11z" fill="#e2553f" stroke="#3a291f" stroke-width="1.6"/></svg>';
export function makeWorld(layer, tray, safe, project) {
  const pixels=[];
  const tags=[], pins=[], alerts=[], near=[], targets=[], towerMap=new Map(), fields=[], fieldTags=[];
  // The HUD controls edge arrows keep clear of, and the edge spots taken this frame.
  const keepOut=[], taken=[], spot={x:0,y:0}, box={x0:0,x1:0,y0:0,y1:0}, pinSpots=[];
  const inside=p=>p.onScreen && p.x>=box.x0 && p.x<=box.x1 && p.y>=box.y0+20 && p.y<=box.y1;
  // #ui: the controls to keep clear of live beside the world layer and in the band above it.
  const root=layer.parentElement?.parentElement ?? document;
  let tagCount=0, pinCount=0, alertCount=0, fieldCount=0, width=0,height=0,left=0,right=0,top=0,bottom=0,trayHeight=0,measured=0;
  let remeasure=false;
  const keepNodes=root.querySelectorAll('.ag-wallet,.ag-level,.ag-barn-pill,.ag-tools > button,.ag-skills > button,.ag-map,.ag-streak > *,.ag-wave-row > *,.ag-notice-slot > *');
  const measureKeep=()=>{ remeasure=false; measureKeepOut(keepNodes,keepOut); };
  function measure() {
    width=window.innerWidth; height=window.innerHeight;
    for(let i=pixels.length;i<=Math.max(width,height);i++) pixels.push(i+'px');
    const style=getComputedStyle(safe);
    left=parseFloat(style.paddingLeft)||0; right=parseFloat(style.paddingRight)||0;
    top=parseFloat(style.paddingTop)||0; bottom=parseFloat(style.paddingBottom)||0;
    // (The skill row above the sheet on an upright phone follows its height too: ui/index.js sets --sheet-h.)
    trayHeight=Math.ceil(tray.getBoundingClientRect().height);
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
  const pointers=makePointers(layer,project,place);
  // Whether a field tag whose bottom centre is at (x, y) would lie under a HUD control (about 76 × 26 px).
  function underHud(x,y) {
    for(const b of keepOut) if(x+38>b.left && x-38<b.right && y>b.top && y-26<b.bottom) return true;
    return false;
  }
  function reset() {
    for(const n of tags) visible(n,false);
    for(const n of pins) visible(n,false);
    for(const n of alerts) visible(n,false);
    for(const n of fieldTags) visible(n,false);
    pointers.reset();
    near.length=targets.length=fields.length=0; tagCount=pinCount=alertCount=fieldCount=0; towerMap.clear();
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
  function fieldAt(i) {
    if(fieldTags[i]) return fieldTags[i];
    const n=el('div','ag-world-tag ag-field-tag');
    n.append(el('b'));
    layer.append(n); return fieldTags[i]=n;
  }
  function refresh(s,sim,recommended,overview) {
    near.length=targets.length=fields.length=0;
    towerMap.clear();
    for(const t of s.towers) {
      towerMap.set(t.id,t);
      const seconds=burialTime(s.bosses,t.id);
      if(Number.isFinite(seconds)) {
        targets.push({obj:t,art:'target',y:3.6,near:true,caption:Math.max(1,Math.ceil(seconds-1e-9))+'초 뒤 묻혀요'});
      } else if(t.stunned>0 || t.disabled>0) {
        targets.push({obj:t,art:'warn',y:3,near:(t.x-s.hero.x)**2+(t.z-s.hero.z)**2<=196,caption:t.disabled?'곁에서 파내기':'!'});
      }
    }
    for(const p of s.plots) {
      const suggested=p.id===recommended;
      const distance=(p.x-s.hero.x)**2+(p.z-s.hero.z)**2;
      const field=p.open && (p.orchard || (p.high && !p.towerId && distance<=FIELD_R**2 && s.hero.padPlotId!==p.id));
      if(field) fields.push(p);
      if(!p.open || (!suggested && (overview ? s.hero.padPlotId!==p.id : distance>196))) continue;
      const t=towerMap.get(p.towerId);
      const info=t ? sim.towerTag(t.id) : null;
      const n=tagAt(near.length);
      // Lv5 pads are everywhere late in the game: a short tag, the full hint only right next to it.
      const close=(p.x-s.hero.x)**2+(p.z-s.hero.z)**2<=16;
      let tag=p.orchard ? '+ 나무 터' : p.high ? '+ 언덕 터' : '+ 짓기';
      // Up close show the next purchase. A distant mark shows the paid star count.
      if(info?.level===5 && info.starCost!=null) tag=close?'별 강화 ★'+(info.starLevel+1)+' · '+info.starDue:'★'+info.starLevel;
      else if(info?.family==='tree' && info.level===5) tag='★'+info.starLevel+' · 다 자랐어요';
      else if(info?.level===5) tag='최고 단계';
      else if(info?.branchPending) tag='갈래 선택';
      else if(info) {
        // "강화 240 · 초당 피해 +56%" up close, "강화 240 · +56%" from afar (§20.12).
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
      visible(n.children[1],!field || info?.level===5);
      flag(n,'boost-pad',!!info?.boostable);
      flag(n,'star-pad',info?.level===5 && info.starCost!=null);
      visible(n.children[0],suggested);
      near.push(p);
    }
    for(let i=near.length;i<tagCount;i++) visible(tags[i],false);
    tagCount=near.length;
    for(let i=0;i<fields.length;i++) {
      const p=fields[i], n=fieldAt(i), t=towerMap.get(p.towerId);
      const caption=p.orchard ? (t ? '도토리 나무 Lv'+t.level : '나무 심는 곳') : '언덕 터';
      if(n._agCaption!==caption) {
        n._agCaption=caption;
        flag(n,'hill',!!p.high);
        n.firstChild.innerHTML=(p.orchard ? SPROUT_ICON : HILL_ICON)+caption;
      }
    }
    for(let i=fields.length;i<fieldCount;i++) visible(fieldTags[i],false);
    fieldCount=fields.length;
    for(const e of s.enemies) if(e.boss || e.type==='toad') targets.push({obj:e,art:e.type,y:1.5});
    for(const c of s.crates) targets.push({obj:c,art:'crate',y:1});
    if(s.barn.hp<30) targets.push({obj:s.barn,art:'barn',y:1});
    // v2.1: the recommended pad and the forecast burrows point from the screen edge (pointers.js).
    pointers.refresh(s,recommended);
    // The HUD controls move (the tray opens, skill buttons come and go): re-measure them now and then, at the
    // start of the next frame. Read here, after this frame's DOM writes, the rects forced a layout of the whole
    // HUD, a frame-time spike twice a second (profile: the costliest UI call).
    if(++measured%4===1 && !remeasure) { remeasure=true; requestAnimationFrame(measureKeep); }
  }
  function position() {
    // CONTRACT-GAP: projection result allocation belongs to worldToScreen. The UI
    // consumes each result immediately, so the view can safely reuse one object.
    const x0=left+23,x1=width-right-23,y0=top+68;
    const y1=Math.max(y0+32,height-bottom-23-(tray.classList.contains('open')?trayHeight:0));
    box.x0=x0; box.x1=x1; box.y0=y0; box.y1=y1;
    taken.length=0;
    for(let i=0;i<near.length;i++) {
      // v2.1.1: the tag stands at the front of the plot's ring (the camera looks from +z), where the pad was.
      const p=near[i], n=tags[i], pos=project(p.x,.42,p.z+FOOTPRINT.nearRadius);
      visible(n,n.firstChild.hidden ? pos.onScreen && !n.children[1].hidden : inside(pos));
      if(pos.onScreen) place(n,pos.x,pos.y);
    }
    for(let i=0;i<fields.length;i++) {
      const p=fields[i], n=fieldTags[i], base=p.high?HILL.top:0;
      let pos=project(p.x,base+2.2,p.z), below=false;
      // On a short landscape screen a plot north of the hero puts its tag under the forecast row or a notice:
      // then it hangs below the plot instead (v2.1 review).
      if(pos.onScreen && underHud(pos.x,pos.y)) { pos=project(p.x,base,p.z); below=true; }
      visible(n,pos.onScreen);
      if(n._agBelow!==below) { n._agBelow=below; flag(n,'below',below); }
      if(pos.onScreen) place(n,pos.x,below?pos.y+14:pos.y);
    }
    let count=0,warnings=0;
    const cx=width/2,cy=height/2;
    for(let i=0;i<targets.length;i++) {
      const target=targets[i], p=target.obj, pos=project(p.x,target.y,p.z);
      if(pos.onScreen) {
        if(target.near) {
          let bubble=alerts[warnings];
          if(!bubble) {
            bubble=el('div','ag-world-tag');
            bubble.append(el('span','ag-alert'));
            layer.append(bubble);alerts[warnings]=bubble;
          }
          label(bubble.firstChild,target.caption);
          flag(bubble.firstChild,'burial',target.caption!=='!');
          visible(bubble,true);place(bubble,pos.x,pos.y);warnings++;
        }
        continue;
      }
      if(!Number.isFinite(pos.x) || !Number.isFinite(pos.y)) continue;
      // v2.1: a point behind the camera projects mirrored; the same edge rules as the pointers.
      const flip=pos.behind?-1:1, dx=(pos.x-(x0+x1)/2)*flip, dy=(pos.y-(y0+y1)/2)*flip;
      // The pin's pointer reaches 22 px from its centre (style.css .ag-pin > i).
      if(!edgeSpot(dx,dy,box,keepOut,taken,17,spot,22)) continue;
      const n=pinAt(count++);
      visible(n,true);
      if(n._art!==target.art) {
        n._art=target.art;
        n.lastChild.innerHTML=icon(target.art);
        flag(n,'danger',target.art==='target'||target.art==='warn'||target.art==='barn');
      }
      place(n,spot.x,spot.y);
      const used=pinSpots[count] ?? (pinSpots[count]={x:0,y:0});
      used.x=n._agX; used.y=n._agY; taken.push(used);
      const angle=Math.round(Math.atan2((pos.y-cy)*flip,(pos.x-cx)*flip)*180/Math.PI);
      if(n._angle!==angle) {n._angle=angle;n.firstChild.style.transform=rotations[angle+180];}
    }
    for(let i=count;i<pinCount;i++) visible(pins[i],false);
    for(let i=warnings;i<alertCount;i++) visible(alerts[i],false);
    pinCount=count;
    alertCount=warnings;
    pointers.position(box,inside,keepOut,taken);
  }
  return {refresh,position,reset};
}
