import * as THREE from 'three';
import { FieldCamera } from './camera.js';
import { Stage } from './renderer.js';
import { SceneryFade } from './scenery-fade.js';
import { Assets, RigBatches } from './art.js';
import { PortableRigs } from './portable.js';
import { Feel } from './feel.js';
import { Terrain, U_PER_M } from './terrain.js';
import { Ambient } from './ambient.js';
import { Village } from './village.js';
import { Enemies } from './enemies.js';
import { Effects } from './effects.js';
import { Numbers } from './numbers.js';
import { COMBAT } from '../content/combat.js';
import { place } from './instances.js';

const statusColor={wet:0x71d7f5,slow:0x8bddf4,frozen:0xb5efff,stun:0xffcf73,revealed:0xa5e6a4,
  shield:0x93a9d1,shellBroken:0xb79583,enraged:0xec7952,rolling:0xc5996d,poison:0x9cca60};
const point3=p=>({x:p.xU/U_PER_M,y:.55,z:p.zU/U_PER_M});

export function createView(canvas,options={}) {
  const field=new FieldCamera(canvas),scenery=new SceneryFade(),feel=new Feel(options.reducedMotion);
  const stage=new Stage(canvas,field.camera,options,scenery.uniforms), assets=new Assets();
  const batches=stage.renderer.extensions.has('WEBGL_multi_draw')?new RigBatches(stage.scene,scenery):new PortableRigs(stage.scene,scenery);
  const fx=new Effects(stage.scene,assets,field,feel),terrain=new Terrain(stage.scene,assets,batches,fx);
  const ambient=new Ambient(stage.scene,terrain,fx,scenery);
  const enemies=new Enemies(stage.scene,assets,batches,terrain,fx,field.camera,feel);
  const village=new Village(stage.scene,assets,batches,terrain,fx),numbers=new Numbers(canvas,field);
  const focus=new THREE.Vector3();
  let latest=null,run=null,epoch=null,clock=0,frameDt=0,disposed=false,reduced=!!options.reducedMotion;
  let pending=[],contextLost=false,restoreBoard=false,lastRevision=-1,lastIndex=-1,trial=null;

  function setQuality() {
    const low=stage.quality==='low'||stage.level>=4;
    fx.limit=low?72:204;
    numbers.quality(low);
    return low;
  }
  function init(board) {
    if(disposed) return;
    enemies.reset(); village.reset(); ambient.reset(); fx.reset(); feel.reset(); scenery.reset(); numbers.reset();
    terrain.init(board);
    field.fit(terrain.board?terrain.bounds:null,true);
    stage.lightAt(field.point,field.distance);
    lastRevision=lastIndex=-1; trial=null; clock=0;
  }
  function resize(w=canvas.clientWidth,h=canvas.clientHeight) {
    if(disposed) return;
    w=Math.max(1,Math.round(w)); h=Math.max(1,Math.round(h));
    stage.resize(w,h); field.resize(w,h); scenery.resize(w,h); numbers.resize(w,h);
  }
  function setFieldRect(r) {
    const old=field.requested;
    if((!r && !old) || (old && r && ['left','top','width','height'].every(k=>r[k]===old[k]))) return;
    field.setRect(r?{left:r.left,top:r.top,width:r.width,height:r.height}:null);
  }
  function setSettings(settings) {
    reduced=!!(settings.reducedMotion??settings.reduceMotion??reduced);
    numbers.reduced=reduced;
    feel.motion=reduced?.5:1; feel.settings(settings);
    if(settings.quality && stage.quality!==settings.quality) stage.setQuality(settings.quality);
    if(reduced) terrain.finishGrowth();
    setQuality();
  }
  function gate(line) {
    const p=terrain.sample(line),yaw=Math.atan2(p.dx,p.dz);
    for(const side of [-1,1]) {
      const x=p.x+p.dz*side*.95,z=p.z-p.dx*side*.95;
      fx.pieces.plank.add(place(x,.36,z,.12,.72,.12),0x8a5838);
      fx.pieces.confetti.add(place(x,.66,z,.23,.21,.16,yaw),0xf18a61);
      fx.pieces.confetti.add(place(x,.52,z,.21,.07,.15,yaw),0xffe6ac);
    }
    for(let i=-3;i<=3;i++) fx.pieces.confetti.add(place(p.x+p.dz*i*.24,.036,p.z-p.dx*i*.24,.14,.016,.08,yaw),0xffcf99);
  }
  function resolve(p,s) {
    const attack=village.attacks.get(p.attackId),at=point3(p.point);
    const tower=s.towers.find(t=>t.id===p.ownerId);
    const source=attack?.from??village.muzzle(p.ownerId,tower?.point??p.point);
    village.attacks.delete(p.attackId);
    if(p.kind==='chain') {
      fx.chain([[source.x,source.y,source.z],...p.points.map(q=>[q.xU/U_PER_M,.68,q.zU/U_PER_M])],'storm',source);
    } else if(p.kind==='beam') {
      p.points.forEach((q,i)=>{
        const pos=enemies.positions.get(p.targetIds[i]);
        fx.bolts.push({x:source.x,y:source.y,z:source.z,xx:q.xU/U_PER_M,yy:pos?.y??.67,zz:q.zU/U_PER_M,r:.082,age:0,color:0xffce68});
      });
    } else if(p.kind==='pulse') fx.ring(at.x,at.z,p.radiusU/U_PER_M,0x8fe5ff,.40);
    else if(p.kind==='blast') fx.explode({x:at.x,z:at.z,r:Math.max(.34,p.radiusU/U_PER_M),power:.42,kind:'blast'});
    else fx.burst('chip',at.x,.38,at.z,2,0xd9aa78,1.2);
  }
  function event(e,s) {
    const p=e.payload,at=p.point?point3(p.point):null,door=terrain.door,burrow=terrain.burrow.rig.root.position;
    switch(e.type) {
      case 'phaseChanged':
        if(p.to!=='wave' && p.to!=='prep') trial=null;
        break;
      case 'wavePrepared': trial=p.judgement; break;
      case 'waveStarted':
        trial=p.judgement;
        fx.ring(burrow.x,burrow.z,1.63,0xdcb471,.48);
        break;
      case 'spinOpened': fx.burst('leaf',door.x,.75,door.z,3,0xcbb55c,1.1); break;
      case 'supplyClaimed':
        fx.sparkles(door.x,.7,door.z,Math.min(6,1+p.cards.length),1.4,true);
        break;
      case 'towerPlaced': case 'towerMerged': case 'seedsFed': case 'starChosen': {
        const evolve=e.type==='starChosen',seed=e.type==='seedsFed';
        if(!reduced) village.grow(e.type,p);
        if(evolve) {
          fx.levelUp(at.x,at.z);
          fx.transient('flash',at.x,1.9,at.z,1.8,0xffdc74,.94);
        } else {
          const placing=e.type==='towerPlaced';
          numbers.card(p.family,p.point,p.sourcePoint,placing?.65:seed?.4:.48,placing?'place':seed?'leaf':'merge');
          fx.ring(at.x,at.z,placing?1.4:1.1,seed?0xa5cd64:0xffd681,.52);
          fx.burst(seed?'leaf':'dust',at.x,.14,at.z,6,seed?0x88ab47:0xd6a775,1.35);
        }
        break;
      }
      case 'targetChanged': {
        const tower=s.towers.find(t=>t.id===p.towerId);
        if(tower) {const q=point3(tower.point);fx.ring(q.x,q.z,.94,0x8fdcc9,.3);}
        break;
      }
      case 'logStarted': case 'logEnded':
        fx.burst('chip',at.x,.4,at.z,e.type==='logStarted'?6:10,0xab7545,1.8);
        fx.ring(at.x,at.z,1.26,0xd09d64,.42); break;
      case 'rallyStarted':
        for(const tower of s.towers) {const q=point3(tower.point);fx.ring(q.x,q.z,1.2,0xffcf72,.56);}
        fx.burst('note',door.x,1.25,door.z,6,0xf3c764,1.7); break;
      case 'rallyEnded': fx.ring(door.x,door.z,1.1,0xd4ad79,.35); break;
      case 'skillReady': fx.sparkles(door.x,1,door.z,3,1.2); break;
      case 'enemySpawned':
        fx.burst('dust',at.x,.16,at.z,p.boss?12:2,0xc19165,p.boss?2.4:.7);
        if(p.boss) {
          feel.bossIntro(); fx.ring(at.x,at.z,2.35,0xce6a41,.86);
          enemies.intro={id:p.id,start:enemies.clock};
        }
        break;
      case 'bossActed':
        enemies.actions.set(p.id,{name:p.action,until:enemies.clock+.95});
        fx.ring(at.x,at.z,p.action==='slam'?3:2.1,0xe79461,.56);
        fx.burst('leaf',at.x,.45,at.z,10,0xae6232,2.3);
        break;
      case 'statusChanged':
        fx.burst(p.status==='frozen'?'chip':'drop',at.x,.66,at.z,p.on?4:2,statusColor[p.status]??0xffcf8c,1.1);
        break;
      case 'healed': fx.transient('flash',at.x,.8,at.z,.69,0x9ee78c,.35); break;
      case 'attackFired': village.fire(p); break;
      case 'attackResolved': resolve(p,s); break;
      case 'hit': {
        enemies.hits.set(p.id,enemies.clock);
        const height=enemies.positions.get(p.id)?.y??.63;
        fx.hit({...p,x:at.x,z:at.z},height);
        numbers.add(p.id,BigInt(p.damageM),at.x,height,at.z,p.blocked?'blocked':p.crit?'crit':p.by==='dot'?'poison':'normal',
          p.blocked,0,p.dtype==='blast');
        break;
      }
      case 'knocked': fx.burst('dust',at.x,.12,at.z,5,0xc2a07c,1.8); break;
      case 'enemyKilled': enemies.kill(p); break;
      case 'barnLeaked':
        village.barnHit=village.clock; enemies.leak(p);
        fx.ring(at.x,at.z,1.67,0xff684e,.49);
        numbers.add('barn',BigInt(p.bite),at.x,1,at.z,'bite'); break;
      case 'judgementAnnounced':
        trial={lineU:p.lineU,until:clock+2.4};
        {const q=terrain.sample(p.lineU);fx.ring(q.x,q.z,1.38,0xff9867,.72);}
        break;
      case 'judgementProgress': case 'judgementResolved': {
        const q=trial?terrain.sample(trial.lineU):door;
        fx.sparkles(q.x,.55,q.z,5,1.4,p.passed===false);
        break;
      }
      case 'waveCleared': case 'victory':
        fx.ring(door.x,door.z,e.type==='victory'?2.7:1.62,0xffd275,.7);
        fx.burst('leaf',door.x,2,door.z,e.type==='victory'?22:9,0xe79835,2.35);
        if(e.type==='victory') {fx.finale=true;fx.firework=fx.festivalAge=0;}
        break;
      case 'lost': fx.burst('dust',door.x,.64,door.z,12,0xa9886c,1.4); break;
      case 'endlessEntered': fx.finale=false;fx.burst('snow',burrow.x,1.8,burrow.z,9,0xfff5dc,1.3); break;
      case 'pathExtended':
        if(p.revision<=terrain.board.revision) break;
        if(terrain.extend(p,!reduced)) field.fit(terrain.bounds,reduced);
        else init(s.board??s.path);
        break;
    }
  }
  function update(s,combatDt=0,realDt=0) {
    if(disposed || contextLost || !s) return;
    const board=s.board??s.path,events=pending;
    pending=[]; latest=s;
    const current=events.filter(e=>e.runId===s.run.id && e.epoch===s.run.epoch);
    let reset=-1;
    for(let i=current.length-1;i>=0;i--) if(current[i].type==='reset') {reset=i;break;}
    if(!terrain.board || run!==s.run.id || epoch!==s.run.epoch || reset>=0 || restoreBoard) {
      init(board); run=s.run.id; epoch=s.run.epoch; restoreBoard=false;
    }
    if(!terrain.board) return;
    for(let i=Math.max(0,reset+1);i<current.length;i++) {
      const e=current[i];
      if(e.revision<lastRevision || (e.revision===lastRevision && e.index<=lastIndex)) continue;
      event(e,s); lastRevision=e.revision; lastIndex=e.index;
    }
    if(board.revision!==terrain.board.revision) init(board);
    const low=setQuality(),dt=Math.max(0,Math.min(.18,realDt||0)); frameDt=dt;
    clock+=dt; feel.update(dt); numbers.update(dt); field.update(dt,!!terrain.selection);
    stage.lightAt(field.point,field.distance); terrain.update(dt);
    if(s.wave.judgement) gate(s.wave.judgement.lineU);
    else if(trial?.until>clock) gate(trial.lineU);
    enemies.update(s,combatDt,s.run.combatTick/COMBAT.ticksPerSecond,dt);
    village.update(s,combatDt,dt,reduced?0:clock,enemies);
    const boss=s.enemies.find(e=>e.boss), pos=boss && enemies.positions.get(boss.id);
    scenery.focus(scenery.uniforms.bossFocus,field.camera,pos?focus.set(pos.x,pos.y,pos.z):null,.75,dt);
    const lead=s.enemies[0],front=lead && enemies.positions.get(lead.id);
    scenery.focus(scenery.uniforms.heroFocus,field.camera,front?focus.set(front.x,front.y,front.z):null,.3,dt);
    ambient.update(s,reduced?0:clock,field.point,low);
    fx.update(dt,{mode:s.run.mode,barn:terrain.barn.rig.root.position},field.point);
    batches.present?.(field.camera);
    stage.watchPerf(realDt);
  }
  function onLost(e) {e.preventDefault();contextLost=true;}
  function onRestored() {contextLost=false;restoreBoard=true;pending=[];}
  canvas.addEventListener('webglcontextlost',onLost);
  canvas.addEventListener('webglcontextrestored',onRestored);
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>resize());
  observer?.observe(canvas);
  resize();setSettings(options);
  return {
    init,handle(events) {if(!disposed) pending.push(...events);}, update,
    render() {if(!disposed && !contextLost) {stage.render(frameDt);numbers.draw(latest?.towers??[],terrain,stage.level>=4,village.growth);}},
    resize,setFieldRect,worldToScreen:(x,y,z)=>field.project(x,y,z),pick:(x,y)=>terrain.pick(field,x,y),
    setSelection(selection) {terrain.setSelection(selection);},
    setOverview(on) {if(field.overview!==!!on) {field.overview=!!on;field.fit(terrain.bounds,true);}},
    setSettings,
    dispose() {
      if(disposed) return;
      disposed=true;observer?.disconnect();
      canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);
      enemies.dispose();village.dispose();ambient.dispose();terrain.dispose();fx.dispose();numbers.dispose();
      batches.dispose();assets.dispose();scenery.dispose();stage.dispose();pending=[];latest=null;
    },
  };
}
