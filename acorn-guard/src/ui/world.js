import {COMBINE_TEXT} from '../data/text.js';
import { towerWarning, towerDark } from './boss-hud.js';
import { MAP } from '../data/map.js';
import { FOOTPRINT, HILL } from '../data/constants.js';
import { roadColor, roadsInPlay, SHARED_TINT } from '../data/road-cues.js';
import { burrowLevel } from '../data/burrows.js';
import { routes as routesOf } from '../sim/world.js';
import { icon,towerColors } from './icons.js';
import { el,visible,flag,label,number } from './dom.js';
import { mapBackground, road } from './minimap-background.js';
import { makePointers, measureKeepOut, edgeSpot } from './pointers.js';
import { makePan } from './pan.js';
import { DisableBook, leaderLook, lookOf } from '../view/disable-looks.js';
import { AWAKEN_NAME, tierAt } from '../data/abilities.js';
import { awakenAt, v6Of } from '../data/v6/index.js';
import { coverWord } from './cover.js';
import { ENDLESS_MAP, FOREST, plotFrom } from '../data/endless-forest.js';
import { restingSites, rulesOf } from '../data/campaigns.js';
import { slotOnStage } from '../data/spring/layout.js';
import { ENEMIES } from '../data/enemies.js';
import { EVENT } from '../data/events.js';
import { SOIL_CSS, digPins, routesFor } from '../view/guest-looks.js';

// A tower's own dot on the map and its outline (map metres): the boss-colour mark behind it has to reach past both.
const FAMILY_R=1.8, FAMILY_LINE=1;
// v3.1.2: the boss-colour disc behind a warned (or stopped) tower's dot. It is sized in screen pixels (u map metres per
// pixel) so it reads on the phone map, but never smaller than a ring of its own around the dot: the desktop and landscape
// maps are 84 to 108 px, where 4*u is smaller than the dot and its outline, which painted over the whole disc.
const MARK_WARNED=FAMILY_R+FAMILY_LINE/2+1.9, MARK_STOPPED=FAMILY_R+FAMILY_LINE/2+1.5;
export const markRadius=(u,warned)=>Math.max((warned?4:3.4)*u,warned?MARK_WARNED:MARK_STOPPED);
// 3.4.0 자라는 끝없는 숲 (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고"): the minimap frames the ground the hero may walk,
// the union of the open regions (sim.openRegions: the story's and the open clearings), not the whole endless board, so it shows the story
// forest's frame until the 솔숲 opens (k25) and grows north, then south (꽃밭, k49). Off the growing forest (story, a test's map) it is the map's
// own bounds, as before. Returns {minX, maxX, minZ, maxZ}.
export function minimapBounds(map,regions) {
  if(!regions?.length) return map.bounds;
  const b={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
  for(const {rect:[x0,z0,x1,z1]} of regions) {
    b.minX=Math.min(b.minX,x0); b.maxX=Math.max(b.maxX,x1); b.minZ=Math.min(b.minZ,z0); b.maxZ=Math.max(b.maxZ,z1);
  }
  return b;
}
// The minimap's transform for some bounds: the longer side spans 211 of the canvas's 256 px, centred.
export function minimapFrame(bounds) {
  const scale=211/Math.max(bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ);
  return {scale,tx:128-scale*(bounds.maxX+bounds.minX)/2,ty:128-scale*(bounds.maxZ+bounds.minZ)/2};
}
// 3.4.0: a mouth the forest digs within FOREST.warnAhead waves (w.forestNext's `to`, until the board shows it) gets a dashed ring in its road's
// colour, the minimap's half of the mole mound the 3D forest puffs there. A mouth beyond the frame (a clearing still closed) is drawn on the
// frame's edge, toward it. The ring's dash, in screen pixels.
const INCOMING_DASH=[2.4,1.8];
// 3.5.0 오소리 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the 삽 mark of a badger's dig spot, on the map and over the field: soil brown with a
// cream rim and ink (the world bubble's --alert and --alert-ink), the spot of each forecast or walking badger (view/guest-looks.js digPins).
export const DIG_LOOK=Object.freeze({css:SOIL_CSS,ink:'#fff4d2'});
// The bubble over a dig spot: where it will dig, or how long until it breaks out under the barn.
export const digCaption=p=>p.digging ? '땅굴 파는 중 · '+Math.max(1,Math.ceil(ENEMIES.badger.ability.digTime*(1-p.dig)-1e-9))+'초' : '삽 · 오소리 땅굴 자리';
export function makeMap(canvas, book=new DisableBook()) {
  // Draw the terrain once per board and frame (and again when the open roads change). Fixed internal resolution is crisp at both HUD sizes.
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  const terrain=document.createElement('canvas');
  terrain.width=terrain.height=256;
  const bg=terrain.getContext('2d');
  const forecast=new Set(), live=new Set(), shared='#'+SHARED_TINT.toString(16).padStart(6,'0'), dash=[0,0], digs=[];
  // The board (sim.map: the story map, or 3.4.0 the endless forest's own board with its 18 road rows) and the frame on it; both are taken
  // again when they change (a new run, a clearing opening), and the background with them.
  let map=null, routes=null, frameKey='', bounds=null, scale=1, tx=0, ty=0, drawBackground=null;
  function frame(board,regions) {
    if(board!==map) { map=board; routes=routesOf(board); frameKey=''; }
    const b=minimapBounds(board,regions), key=b.minX+','+b.maxX+','+b.minZ+','+b.maxZ;
    if(key===frameKey) return;
    frameKey=key; bounds=b;
    ({scale,tx,ty}=minimapFrame(b));
    drawBackground=mapBackground(bg,map,routes,scale,tx,ty);
  }
  let shown=96, digitU=0, digitSmall=false, digitFont='';
  const DIGITS=['','1','2','3','4','5'];
  const byFamily=new Map();
  // The map's size on screen (47 px on a phone, 120 px on a desktop), for marks that keep a readable size.
  new ResizeObserver(()=>{ shown=Math.max(40,canvas.clientWidth || 96); }).observe(canvas);
  function point(x,z,r,color,outline) {
    ctx.beginPath(); ctx.arc(x,z,r,0,Math.PI*2);
    ctx.fillStyle=color; ctx.fill();
    if(outline) { ctx.lineWidth=1; ctx.strokeStyle=outline; ctx.stroke(); }
  }
  // v2.1 plot marks, sized in screen pixels (u: map metres per CSS pixel) so they still read on the 47 px phone map.
  function hill(x,z,u) {
    ctx.beginPath(); ctx.moveTo(x-3*u,z+1.6*u); ctx.quadraticCurveTo(x,z-3.4*u,x+3*u,z+1.6*u); ctx.closePath();
    ctx.fillStyle='#b38d55'; ctx.fill(); ctx.lineWidth=.8*u; ctx.strokeStyle='#4a3214'; ctx.stroke();
  }
  // sim: the running sim (its map, open regions and the forest's board wave); a test may draw a bare state on the story map.
  return function draw(s,sim=null) {
    frame(sim?.map ?? MAP,sim?.openRegions);
    const legs=drawBackground(s,sim?.openRegions);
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
    // 3.9.0 솔숲: a 2부 burrow's level is its opening slot's (layout.js slotOfHead; a head not dealt is a plain hole). 4.0.0: on any board of the
    // stage (slotOnStage), so a burrow that moved keeps its level.
    const rules=rulesOf(s),deal=rules.deal && s.chapter<=rules.built;
    for(const path of map.paths) {
      if(!s.openPaths.includes(path.id) || !(forecast.has(path.id) || live.has(path.id))) continue;
      ctx.globalAlpha=forecast.has(path.id) && !live.has(path.id) ? blink : 1;
      const [x,z]=path.points[0], level=burrowLevel(deal ? slotOnStage(s.run.seed,s.chapter,path.id) : path.id,s.chapter);
      // 3.1.4: a grown burrow wears its level in the disc (2-5; the plain hole stays blank). A bigger disc and an ink digit, sized in
      // screen pixels so it still reads on the 35-47 px phone map (a map under 50 px gets a bigger disc and digit).
      const small=shown<50;
      point(x,z,(level>1 ? (small ? 5.6 : 4.7) : 3.6)*u,roadColor(path.id),'#2a1a10');
      if(level>1) {
        if(digitU!==u || digitSmall!==small) { digitU=u; digitSmall=small; digitFont='bold '+((small ? 9.4 : 7.6)*u)+'px sans-serif'; }
        ctx.font=digitFont; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.lineWidth=1.6*u; ctx.strokeStyle='#fffaf0'; ctx.strokeText(DIGITS[level],x,z+0.3*u);
        ctx.fillStyle='#2a1a10'; ctx.fillText(DIGITS[level],x,z+0.3*u);
      }
    }
    ctx.globalAlpha=1;
    // 3.4.0: the mouths the forest digs next (a dashed ring each, blinking with the forecast roads).
    // 4.0.0 풍차 언덕: a 2부 burrow move's mouth too, until the board shows it (sim.springWave).
    const ahead=s.wave?.forestNext;
    if(ahead && (ahead.spring ? (sim?.springWave ?? 1)<ahead.k : sim?.forestK!=null && sim.forestK!==ahead.k)) {
      dash[0]=INCOMING_DASH[0]*u; dash[1]=INCOMING_DASH[1]*u;
      ctx.setLineDash(dash); ctx.lineWidth=1.3*u; ctx.globalAlpha=blink;
      for(const id of ahead.to) {
        const path=map.paths.find(r=>r.id===id);
        if(!path) continue;
        const r=4.4*u, x=Math.max(bounds.minX+r,Math.min(bounds.maxX-r,path.points[0][0])), z=Math.max(bounds.minZ+r,Math.min(bounds.maxZ-r,path.points[0][1]));
        ctx.beginPath(); ctx.arc(x,z,r,0,Math.PI*2);
        ctx.strokeStyle='#2a1a10'; ctx.lineWidth=2.2*u; ctx.stroke();
        ctx.strokeStyle=roadColor(id); ctx.lineWidth=1.3*u; ctx.stroke();
      }
      ctx.setLineDash([]); ctx.globalAlpha=1;
    }
    // 3.5.0 오소리: its dig spot, a soil disc with a cream rim (blinking while the squad is only forecast) and, while it digs, a dashed line on to
    // the barn's door that fills as it digs (the road's last point).
    const dug=digPins(s,routes,digs);
    for(let i=0;i<dug;i++) {
      const p=digs[i];
      ctx.globalAlpha=p.live ? 1 : blink;
      if(p.digging) {
        const door=routes.get(p.pathId)?.points.at(-1);
        if(door) {
          dash[0]=INCOMING_DASH[0]*u; dash[1]=INCOMING_DASH[1]*u;
          ctx.setLineDash(dash); ctx.lineWidth=1.4*u; ctx.strokeStyle=SOIL_CSS;
          ctx.beginPath(); ctx.moveTo(p.x,p.z); ctx.lineTo(p.x+(door[0]-p.x)*p.dig,p.z+(door[1]-p.z)*p.dig); ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      point(p.x,p.z,2.9*u,SOIL_CSS,DIG_LOOK.ink);
      ctx.lineWidth=1.1*u; ctx.strokeStyle=DIG_LOOK.ink;
      ctx.beginPath(); ctx.moveTo(p.x-1.2*u,p.z+1.2*u); ctx.lineTo(p.x+1.2*u,p.z-1.2*u); ctx.stroke();
    }
    ctx.globalAlpha=1;
    const b=s.barn;
    ctx.fillStyle='#844b32'; ctx.fillRect(b.x-2.3,b.z-2.2,4.6,4.4);
    ctx.beginPath(); ctx.moveTo(b.x-3.6,b.z-1.4); ctx.lineTo(b.x,b.z-5); ctx.lineTo(b.x+3.6,b.z-1.4); ctx.fillStyle='#f8b865'; ctx.fill();
    // The hill sits below the tower mark. 3.8.0 봄숲: a site resting on this 2부 stage's board (쉬는 터) is marked in grey.
    const resting=restingSites(s);
    for(const p of s.plots) {
      if(!p.open) {
        // 3.4.0: the endless forest's closed sites stand in clearings still closed: the map does not show them (story: a later stage's site).
        if(s.mode==='endless') continue;
        ctx.beginPath(); ctx.arc(p.x,p.z,1.25*u,0,Math.PI*2);
        ctx.strokeStyle='#ede5c8'; ctx.lineWidth=.8*u; ctx.stroke();
        continue;
      }
      if(p.high) hill(p.x,p.z,u);
      if(!p.towerId) {
        ctx.strokeStyle=resting.includes(p.id) ? '#6f6a5e' : '#285952'; ctx.lineWidth=1.5*u;
        ctx.beginPath(); ctx.moveTo(p.x-u,p.z); ctx.lineTo(p.x+u,p.z);
        ctx.moveTo(p.x,p.z-u); ctx.lineTo(p.x,p.z+u); ctx.stroke();
        ctx.strokeStyle='#fff3cd'; ctx.lineWidth=.75*u; ctx.stroke();
      }
    }
    // A tower kind without a map colour yet (a new tower) still shows (an unset fillStyle keeps the last one).
    for(const group of byFamily.values()) group.length=0;
    for(const t of s.towers) {
      // v3.1.2: a tower a boss is about to stop, and one it has stopped, wear that boss's colour on the map.
      const warning=towerWarning(s.bosses,t);
      if(warning) point(t.x,t.z,markRadius(u,true),book.warningLook(s.bosses,warning).css,'#2a1a10');
      else if(t.stunned>0 || t.disabled>0) point(t.x,t.z,markRadius(u,false),book.stateOf(t).css,'#2a1a10');
      if(!byFamily.has(t.type)) byFamily.set(t.type,[]);
      byFamily.get(t.type).push(t);
    }
    for(const [family,group] of byFamily) if(group.length) {
      ctx.beginPath();
      for(const t of group) {ctx.moveTo(t.x+FAMILY_R,t.z);ctx.arc(t.x,t.z,FAMILY_R,0,Math.PI*2);}
      ctx.fillStyle=towerColors[family] ?? '#c9b48a'; ctx.fill();
      ctx.lineWidth=FAMILY_LINE; ctx.strokeStyle='#473628'; ctx.stroke();
    }
    if(s.enemies.length) {
      ctx.beginPath();
      for(const e of s.enemies) if(!e.boss) {ctx.moveTo(e.x+1.17,e.z);ctx.arc(e.x,e.z,1.17,0,Math.PI*2);}
      ctx.fillStyle='#df5840'; ctx.fill();
      for(const e of s.enemies) if(e.boss) point(e.x,e.z,3.6,'#b72138','#ffdb72');
    }
    // 3.0.9: a crate pings (an expanding gold ring around a gold diamond) for as long as it lies there.
    for(const c of s.crates) {
      const k=(performance.now()/850)%1, r=4.4*u;
      ctx.globalAlpha=1-k; ctx.strokeStyle='#ffd24a'; ctx.lineWidth=1.7*u;
      ctx.beginPath(); ctx.arc(c.x,c.z,(4+10*k)*u,0,Math.PI*2); ctx.stroke(); ctx.globalAlpha=1;
      ctx.beginPath(); ctx.moveTo(c.x,c.z-r); ctx.lineTo(c.x+r,c.z); ctx.lineTo(c.x,c.z+r); ctx.lineTo(c.x-r,c.z); ctx.closePath();
      ctx.fillStyle='#ffe35c'; ctx.fill(); ctx.lineWidth=1.2*u; ctx.strokeStyle='#5a3206'; ctx.stroke();
    }
    // 3.8.0 봄숲 아기 다람쥐: a waiting squirrel blinks (a cream dot in its fur's rim, a quick ring going out) until it is home.
    if(s.event) {
      const k=(performance.now()/600)%1;
      ctx.globalAlpha=1-k; ctx.strokeStyle='#fff1cd'; ctx.lineWidth=1.5*u;
      ctx.beginPath(); ctx.arc(s.event.x,s.event.z,(3.5+7*k)*u,0,Math.PI*2); ctx.stroke();
      ctx.globalAlpha=blink; point(s.event.x,s.event.z,3.4*u,'#fff1cd','#c4703c'); ctx.globalAlpha=1;
    }
    point(s.hero.x,s.hero.z,2.5,'#fffdf0','#217aab');
  };
}

const rotations=Array.from({length:361},(_,i)=>'rotate('+(i-180)+'deg)');
// 3.2.0 round 2: a leader that is off the screen has a pointer on the edge, in its own colour, with its face and a ring for its health. At most three (the order
// the boss rows show them in), none in the overview. The pointer is information only: it takes a tap (so the tap starts no joystick) and does nothing with it.
export const LEADER_PINS=3;
// The leaders that get a pointer: the first LEADER_PINS of the boss HUD's order whose body is on the field (a look-alike has no record, so none), none in the
// overview, which shows the whole forest. Fills `out` (pooled targets {obj, art, y, leader, frac, color}) and returns how many it filled.
export function leaderPointers(enemies,leaders,overview,out) {
  let n=0;
  for(let i=0;!overview && leaders && i<leaders.length && n<LEADER_PINS;i++) {
    const r=leaders[i];
    let body=null;
    for(const e of enemies) if(e.id===r.id) {body=e;break;}
    if(!body) continue;
    const t=out[n++];
    t.obj=body;t.art=r.type;t.frac=r.frac;t.color=leaderLook(r.type).css;
  }
  return n;
}
// Hill labels appear nearby.
const FIELD_R=4.5;
// A closed site wears its 예정지 tag: a story site of a later stage always; 3.4.0 an endless site only from FOREST.warnAhead waves before its
// clearing opens (sim.forestK, the wave the board shows), so the fourteen sites beyond the forest's edge do not crowd it all run long.
const SITE_FROM=new Map(ENDLESS_MAP.plots.map(p=>[p.id,plotFrom(p)]));
function planned(s,sim,p) {
  if(p.open) return false;
  if(s.mode!=='endless') return true;
  const from=SITE_FROM.get(p.id), k=sim?.forestK;
  return from!=null && k!=null && from-k<=FOREST.warnAhead;
}
// 3.1.5 awakening in a tower's world tag: a star count that awakens ('별 강화 ★5 각성 · 1320') and the state of an awakened one ('★6 각성').
// (`at`: the star counts of the run's rules, data/v6 awakenAt.)
const awakenNext=(n,at)=>{const k=at.indexOf(n);return k<0 ? '' : ' '+AWAKEN_NAME[k+1];};
const awakenNow=(n,at)=>{const t=tierAt(n,at);return t ? ' '+AWAKEN_NAME[t] : '';};
// combine: the next star makes the big form of a card that waits ('별 강화 ★3 합체! · 2100').
const joins=(sim,id)=>sim.formLeft?.(id)===1;
// The 언덕 터 mark: the mound, its stone wall and red pennant, as the 3D plot has them.
const HILL_ICON='<svg class="ag-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">'+
  '<path d="M3 35q2-14 17-15 15 1 17 15z" fill="#93a659" stroke="#3a291f" stroke-width="2"/>'+
  '<path d="M6 30h28" stroke="#c2c1b1" stroke-width="4"/><path d="M6 30h28" stroke="#757f84" stroke-width="1.2" stroke-dasharray="4 3"/>'+
  '<path d="M25 20V4" stroke="#3a291f" stroke-width="2.2"/><path d="m25 4 10 3.5L25 11z" fill="#e2553f" stroke="#3a291f" stroke-width="1.6"/></svg>';
export function makeWorld(layer, tray, safe, project, book=new DisableBook()) {
  const pixels=[];
  const tags=[], pins=[], alerts=[], near=[], targets=[], towerMap=new Map(), fields=[], fieldTags=[], leaderTargets=[], digs=[];
  for(let i=0;i<LEADER_PINS;i++) leaderTargets.push({obj:null,art:'',y:1.5,leader:true,frac:1,color:''});
  // 3.8.0 봄숲 아기 다람쥐: a waiting squirrel off the screen has a leader's pointer with its face, the ring its time left.
  const squirrelTarget={obj:null,art:'squirrel',y:0.6,leader:true,frac:1,color:'#d98d55'};
  // The HUD controls edge arrows keep clear of, and the edge spots taken this frame.
  const keepOut=[], taken=[], spot={x:0,y:0}, box={x0:0,x1:0,y0:0,y1:0}, leaderBox={x0:0,x1:0,y0:0,y1:0}, pinSpots=[];
  const inside=p=>p.onScreen && p.x>=box.x0 && p.x<=box.x1 && p.y>=box.y0+20 && p.y<=box.y1;
  // #ui: the controls to keep clear of live beside the world layer and in the band above it.
  const root=layer.parentElement?.parentElement ?? document;
  let tagCount=0, pinCount=0, alertCount=0, fieldCount=0, width=0,height=0,left=0,right=0,top=0,bottom=0,trayHeight=0,measured=0;
  let remeasure=false, keepShown=0;
  const keepNodes=root.querySelectorAll('.ag-wallet,.ag-level,.ag-barn-pill,.ag-tools > button,.ag-skills > button,.ag-map-control,.ag-streak > *,.ag-wave-row > *,.ag-notice-slot > *,.ag-boss');
  function measureKeep() {
    if (!remeasure) return;
    remeasure=false;
    measureKeepOut(keepNodes,keepOut);
  }
  function measure() {
    width=window.innerWidth; height=window.innerHeight;
    for(let i=pixels.length;i<=Math.max(width,height);i++) pixels.push(i+'px');
    const style=getComputedStyle(safe);
    left=parseFloat(style.paddingLeft)||0; right=parseFloat(style.paddingRight)||0;
    top=parseFloat(style.paddingTop)||0; bottom=parseFloat(style.paddingBottom)||0;
    // (The skill row above the sheet on an upright phone follows its height too: ui/index.js sets --sheet-h.)
    trayHeight=Math.ceil(tray.getBoundingClientRect().height);
    // A new size moves the HUD's controls too: the pointers' keep-out is measured again at the next frame, not at the next cadence (up to a second later).
    remeasure=true;
  }
  window.addEventListener('resize',measure);
  const observer=new ResizeObserver(measure);
  observer.observe(tray); observer.observe(safe);
  measure();
  function place(node,x,y) {
    x=Math.round(x);y=Math.round(y);
    // One write of the translate property: two writes of registered custom properties (--x, --y) each cost a parse and
    // a style invalidation, about 2400 of them in ten seconds at stage 20, and kept every tag on its own 3D layer.
    // A pin that is a pixel off stays where it is: an edge pin follows a target that drifts a pixel or two a frame.
    if(!(Math.abs(node._agX-x)<=1 && Math.abs(node._agY-y)<=1)) {node._agX=x;node._agY=y;node.style.translate=(pixels[x] ?? x+'px')+' '+(pixels[y] ?? y+'px');}
  }
  // Tags that stand on the field ride one panning layer (pan.js); pins and edge arrows stay on the world layer and
  // keep their own writes.
  const pan=el('div','ag-pan');
  layer.append(pan);
  const tagPan=makePan(pan,pixels), put=tagPan.put, flushTags=tagPan.flush;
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
    pan.append(n); return tags[i]=n;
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
    pan.append(n); return fieldTags[i]=n;
  }
  // leaders: the boss HUD's order of the leaders alive (ui/boss-hud.js), the pointers' choice and order.
  // wild: the tags stand back where one of the new things has something to show (a tower too many, a thread over the road): its tail and its line are to be seen.
  const shows=(s,x,z,r)=>!!s.wild && ((s.wild.fox?.some(f=>(f.state==='fake' || f.state==='dizzy') && (f.x-x)**2+(f.z-z)**2<r*r) ?? false) || (s.wild.spider?.some(q=>q.state!=='sling' && (q.x-x)**2+(q.z-z)**2<r*r) ?? false)
    || (s.wild.ice?.some(q=>q.n>=6 && (q.x-x)**2+(q.z-z)**2<r*r) ?? false));
  function refresh(s,sim,recommended,overview,leaders) {
    near.length=targets.length=fields.length=0;
    towerMap.clear();
    const v6=v6Of(s),at=awakenAt(v6);
    for(const t of s.towers) {
      towerMap.set(t.id,t);
      const warning=towerWarning(s.bosses,t);
      if(warning) {
        const look=book.warningLook(s.bosses,warning);
        // 3.4.0 review: a marked scarecrow is never buried or frozen, it falls in the tower's place, so its bubble says so (a child
        // would run over to dig out a tower that is in no danger).
        const verb=t.type==='scarecrow' ? '대신 맞아요' : look.verb;
        targets.push({obj:t,art:'target',y:3.6,near:true,look,caption:Math.max(1,Math.ceil(warning.remaining-1e-9))+'초 뒤 '+verb});
      } else if(t.stunned>0 || t.disabled>0) {
        // v3.1.2: the bubble over a stopped tower is its boss's colour and says what to do.
        const look=book.stateOf(t);
        if(!shows(s,t.x,t.z,3.6)) targets.push({obj:t,art:'warn',y:3,near:(t.x-s.hero.x)**2+(t.z-s.hero.z)**2<=196,look,caption:look.fix});
      } else if(t.type!=='trap') {
        // v3.1.7 the owl's dark circle: the tower works, at half its reach, until the dark lifts by itself.
        const dark=towerDark(s.bosses,t);
        if(dark) {
          const look=lookOf('owl','dark');
          targets.push({obj:t,art:'warn',y:3,near:(t.x-s.hero.x)**2+(t.z-s.hero.z)**2<=196,look,caption:'사거리 절반 · '+Math.max(1,Math.ceil(dark.left-1e-9))+'초'});
        }
      }
    }
    for(const p of s.plots) {
      const suggested=p.id===recommended;
      const distance=(p.x-s.hero.x)**2+(p.z-s.hero.z)**2;
      const field=p.open && p.high && !p.towerId && distance<=FIELD_R**2 && s.hero.padPlotId!==p.id;
      if(field || planned(s,sim,p)) fields.push(p);
      if(!p.open || (!suggested && (overview ? s.hero.padPlotId!==p.id : distance>196))) continue;
      const t=towerMap.get(p.towerId);
      const info=t ? sim.towerTag(t.id) : null;
      // 6.0.0 a tower that has nothing to say wears no tag from afar: only what the purse can buy now and that is worth the walk (a level, a star that wakes it, a 큰 별).
      if(v6 && info && !overview && !suggested && distance>16) {
        const next=info.level<5 ? info.branchPending ? 0 : info.nextCost-info.paid : info.starCost!=null && (joins(sim,t.id) || at.includes(info.starLevel+1) || v6.curve.bigStars.at[info.starLevel+1]) ? info.starDue : Infinity;
        if(!(next<=s.money)) continue;
      }
      if(!suggested && s.hero.padPlotId!==p.id && shows(s,p.x,p.z,4.6)) continue;
      const n=tagAt(near.length);
      // Lv5 pads are everywhere late in the game: a short tag, the full hint only right next to it.
      const close=distance<=16;
      let tag=p.high ? '+ 언덕 터' : '+ 터';
      // 6.0.0 a new run's free site says which roads it covers ('+ 터 · 북·동'), so the choice of ground is the player's to weigh.
      // (A stage with one open road has nothing to weigh.)
      if(v6 && !t && s.openPaths.length>1) {const roads=coverWord(sim.siteCover?.(p.id));if(roads) tag+=' · '+roads;}
      // Up close show the next purchase. A distant mark shows the paid star count.
      // 3.1.5: the star that awakens the tower says so, and an awakened tower wears 각성 beside its stars.
      // (6.0.0: a 큰 별 has one name near and far, and a five-digit price its comma.)
      const big=v6?.curve.bigStars?.at[info?.starLevel+1],price=n=>v6 ? number(n) : n;
      if(info?.level===5 && info.starCost!=null) tag=close?(big ? '큰 별 ★' : '별 강화 ★')+(info.starLevel+1)+(joins(sim,t.id) ? ' '+COMBINE_TEXT.now : awakenNext(info.starLevel+1,at))+' · '+price(info.starDue):v6 && at.includes(info.starLevel+1)?'각성 '+price(info.starDue):big?'큰 별 '+price(info.starDue):'★'+info.starLevel+awakenNow(info.starLevel,at);
      else if(info?.level===5) tag='최고 단계';
      else if(info?.branchPending) tag='갈래 선택';
      else if(info) {
        // "강화 240 · 1분 예상 피해 +56%" up close, "강화 240 · +56%" from afar (§20.12).
        const pct=Math.round((info.next?.dpsGain??0)*100);
        tag='강화 '+price(Math.max(0,info.nextCost-info.paid))+(pct>0?(close?' · 1분 예상 피해 +':' · +')+pct+'%':'');
      }
      label(n.children[1],tag);
      flag(n,'near',close);   // (6.0.0: the one he stands at stays when the rest step back for a count: style)
      visible(n.children[1],!field || info?.level===5);
      flag(n,'star-pad',info?.level===5 && info.starCost!=null);
      visible(n.children[0],suggested);
      near.push(p);
    }
    for(let i=near.length;i<tagCount;i++) visible(tags[i],false);
    tagCount=near.length;
    for(let i=0;i<fields.length;i++) {
      const n=fieldAt(i);
      const p=fields[i], caption=p.open?'언덕 터':'예정지 · '+(s.mode==='endless' ? SITE_FROM.get(p.id)+'웨이브' : p.chapter+'스테이지');
      if(n._agCaption!==caption) {
        n._agCaption=caption;
        flag(n,'hill',p.open); flag(n,'planned',!p.open);
        if(p.open) n.firstChild.innerHTML=HILL_ICON+caption;
        else label(n.firstChild,caption);
      }
    }
    for(let i=fields.length;i<fieldCount;i++) visible(fieldTags[i],false);
    fieldCount=fields.length;
    for(const e of s.enemies) if(e.type==='toad') targets.push({obj:e,art:e.type,y:1.5});
    // wild: off the screen a thread over a road and a tower too many point the way as the toad does.
    if(s.wild && !overview) {
      for(const q of s.wild.spider ?? []) if(q.state==='warn' || q.state==='hang') targets.push({obj:q,art:'spider',y:2});
      for(const f of s.wild.fox ?? []) if(f.state==='fake') targets.push({obj:f,art:'mimicFox',y:1});
    }
    // 6.0.0 a tree birds are sitting in (sim/wild/tree.js): off the screen its pin points the way, like a crate's.
    for(const r of s.wild?.tree ?? []) if(!r.shaken && r.birds>=3 && !overview) targets.push({obj:r,art:'crow',y:3.4});
    // A leader's pointer: a body found by the HUD record's id (a look-alike has no record, so no pointer). The overview shows the whole forest: no pointer.
    const pointed=leaderPointers(s.enemies,leaders,overview,leaderTargets);
    for(let i=0;i<pointed;i++) targets.push(leaderTargets[i]);
    if(s.event && !overview) { squirrelTarget.obj=s.event; squirrelTarget.frac=s.event.until/EVENT.squirrel.stay; targets.push(squirrelTarget); }
    // 3.0.9: a crate lies on the field with its time in a bubble; off the screen its pin points the way (pulsing gold).
    for(const c of s.crates) targets.push({obj:c,art:'crate',y:c.landed ? 2.6 : 1,near:c.landed,late:c.ttl<6,caption:'보급 '+Math.max(1,Math.ceil(c.ttl-1e-9))+'초'});
    if(s.barn.hp<30) targets.push({obj:s.barn,art:'barn',y:1});
    // 3.5.0 오소리: the 삽 bubble over each dig spot on the screen (where it will dig, or the seconds until it breaks out), a pin pointing the way
    // when it is off the screen.
    const dug=digPins(s,routesFor(sim?.map ?? MAP),digs);
    for(let i=0;i<dug;i++) targets.push({obj:digs[i],art:'dig',y:0.9,near:true,look:DIG_LOOK,caption:digCaption(digs[i])});
    // v2.1: the recommended pad and the forecast burrows point from the screen edge (pointers.js).
    pointers.refresh(s,recommended,sim?.map);
    // The HUD controls move (the tray opens, skill buttons come and go): re-measure them at the start of the next
    // frame. Read here, after this frame's DOM writes, the rects forced a layout of the whole HUD, a frame-time
    // spike twice a second (profile: the costliest UI call). Now it runs when a control appears or disappears, and
    // otherwise every few seconds for width changes (a longer wallet number). The sheet opening or closing lifts or drops
    // the skill row on an upright phone, and the row glides for 190 ms: the boxes are read at once and again about half
    // a second later, once they have settled (else they stayed stale for over a second after the sheet closed).
    let shown=tray.classList.contains('open')?2:1;
    for(const n of keepNodes) shown=(shown*3+(n.hidden?1:2))|0;
    if(shown!==keepShown) {keepShown=shown;remeasure=true;measured=12;}
    else if(++measured%16===1) remeasure=true;
  }
  function overlapsSign(x,y,count) {
    for(let i=0;i<count;i++) {
      const other=fieldTags[i];
      if(!other.hidden && Math.abs(x-other._agSX)<84 && Math.abs(y-other._agMidY)<19) return true;
    }
    return false;
  }
  function position() {
    // CONTRACT-GAP: projection result allocation belongs to worldToScreen. The UI
    // consumes each result immediately, so the view can safely reuse one object.
    const x0=left+23,x1=width-right-23,y0=top+68;
    const y1=Math.max(y0+32,height-bottom-23-(tray.classList.contains('open')?trayHeight:0));
    box.x0=x0; box.x1=x1; box.y0=y0; box.y1=y1;
    // A leader's badge and arrow are bigger than a pin's: their spot lies a little further in, so the arrow's tip stays on the screen.
    leaderBox.x0=x0+8; leaderBox.x1=x1-8; leaderBox.y0=y0; leaderBox.y1=y1-8;
    taken.length=0;
    for(let i=0;i<near.length;i++) {
      // v2.1.1: the tag stands at the front of the plot's ring (the camera looks from +z), where the pad was.
      const p=near[i], n=tags[i], pos=project(p.x,.42,p.z+FOOTPRINT.nearRadius);
      visible(n,n.firstChild.hidden ? pos.onScreen && !n.children[1].hidden : inside(pos));
      if(pos.onScreen) put(n,pos.x,pos.y);
    }
    for(let i=0;i<fields.length;i++) {
      const p=fields[i], n=fieldTags[i], base=p.high && p.open?HILL.top:0;
      let pos=project(p.x,base+2.2,p.z);
      const x=p.open ? pos.x : Math.max(left+42,Math.min(width-right-42,pos.x));
      // When two switchbacks project together, hang the later sign below its stake.
      const below=pos.onScreen && (underHud(x,pos.y) || (!p.open && overlapsSign(x,pos.y-9,i)));
      if(below) pos=project(p.x,base,p.z);
      const y=below ? pos.y+14 : pos.y, midY=below ? y+9 : y-9;
      const readable=p.open || (midY>y0 && midY<y1 && !underHud(x,midY+9) && !overlapsSign(x,midY,i));
      visible(n,pos.onScreen && readable);
      if(n._agBelow!==below) { n._agBelow=below; flag(n,'below',below); }
      n._agMidY=midY;
      if(pos.onScreen && readable) put(n,x,y);
    }
    let count=0,warnings=0;
    const cx=width/2,cy=height/2;
    for(let i=0;i<targets.length;i++) {
      const target=targets[i], p=target.obj, pos=project(p.x,target.y,p.z);
      if(pos.onScreen) {
        if(target.near) {
          let bubble=alerts[warnings];
          if(!bubble) {
            bubble=el('div','ag-world-tag near');   // (a warning never steps back)
            bubble.append(el('span','ag-alert'));
            pan.append(bubble);alerts[warnings]=bubble;
          }
          label(bubble.firstChild,target.caption);
          flag(bubble.firstChild,'burial',target.art!=='crate');
          flag(bubble.firstChild,'crate',target.art==='crate');
          const color=target.look?.css ?? '';
          if(bubble.firstChild._agColor!==color) {
            bubble.firstChild._agColor=color;
            bubble.firstChild.style.setProperty('--alert',color);
            bubble.firstChild.style.setProperty('--alert-ink',target.look?.ink ?? '');
          }
          flag(bubble.firstChild,'late',!!target.late);
          visible(bubble,true);put(bubble,pos.x,pos.y);warnings++;
        }
        continue;
      }
      if(!Number.isFinite(pos.x) || !Number.isFinite(pos.y)) continue;
      // v2.1: a point behind the camera projects mirrored; the same edge rules as the pointers.
      const flip=pos.behind?-1:1, dx=(pos.x-(x0+x1)/2)*flip, dy=(pos.y-(y0+y1)/2)*flip;
      // The pin's pointer reaches 22 px from its centre (style.css .ag-pin > i); a leader's is a bigger badge and reaches 28.
      const lead=!!target.leader;
      if(!edgeSpot(dx,dy,lead?leaderBox:box,keepOut,taken,lead?20:17,spot,lead?28:22)) continue;
      const n=pinAt(count++);
      visible(n,true);
      if(n._lead!==lead) {n._lead=lead;flag(n,'leader',lead);n.toggleAttribute('data-widget',lead);}
      if(lead) {
        const hp=Math.round(Math.max(0,Math.min(1,target.frac))*100);
        if(n._hp!==hp) {n._hp=hp;n.style.setProperty('--hp',hp);}
        if(n._color!==target.color) {n._color=target.color;n.style.setProperty('--leader',target.color);}
      }
      if(n._art!==target.art) {
        n._art=target.art;
        n.lastChild.innerHTML=icon(target.art);
        flag(n,'danger',target.art==='target'||target.art==='warn'||target.art==='barn');
        flag(n,'crate',target.art==='crate');
      }
      place(n,spot.x,spot.y);
      const used=pinSpots[count] ?? (pinSpots[count]={x:0,y:0});
      used.x=n._agX; used.y=n._agY; taken.push(used);
      const angle=Math.round(Math.atan2((pos.y-cy)*flip,(pos.x-cx)*flip)*180/Math.PI);
      if(!(Math.abs(n._angle-angle)<=2)) {n._angle=angle;n.firstChild.style.transform=rotations[angle+180];}
    }
    for(let i=count;i<pinCount;i++) visible(pins[i],false);
    for(let i=warnings;i<alertCount;i++) visible(alerts[i],false);
    pinCount=count;
    alertCount=warnings;
    flushTags();
    pointers.position(box,inside,keepOut,taken);
  }
  return {refresh,position,reset,measureKeep};
}
