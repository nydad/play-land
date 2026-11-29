import * as THREE from 'three';
import { towerForm } from '../art/star-forms.js';
import { U_PER_M } from './terrain.js';
import { Layers, place } from './instances.js';

const projectile={
  sling:['pinecone','sniper','rapid'],cannon:['chestnut','mortar','spike'],tree:['acornCoin','acornCoin','acornCoin'],
  fountain:['jet','jet','jet'],hive:['bee','bee','hornet'],lantern:['acornCoin','acornCoin','owl'],
};
const clamp = THREE.MathUtils.clamp;
export class Village {
  constructor(scene,assets,batches,terrain,fx) {
    Object.assign(this,{assets,batches,terrain,fx});
    this.layers=new Layers(scene);
    this.clay=this.layers.own(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68}));
    this.towers=new Map(); this.logs=new Map(); this.attacks=new Map(); this.growth=new Map();
    this.muzzlePos=new THREE.Vector3(); this.clock=0; this.barnHit=-100;
  }
  reset() {
    for(const r of this.towers.values()) this.batches.remove(r.rec);
    for(const r of this.logs.values()) this.batches.remove(r);
    this.towers.clear(); this.logs.clear(); this.attacks.clear(); this.growth.clear();
    this.layers.clear(); this.clock=0; this.barnHit=-100;
  }
  muzzle(id,point) {
    const model=this.towers.get(id)?.rec.rig;
    if(!model?.parts.muzzle) return {x:point.xU/U_PER_M,y:1.1,z:point.zU/U_PER_M};
    model.parts.muzzle.getWorldPosition(this.muzzlePos);
    return this.muzzlePos.clone();
  }
  fire(p) {
    const t=this.towers.get(p.ownerId);
    if(t) {
      t.fire=this.clock;
      t.yaw=Math.atan2(p.aim.xU-p.from.xU,p.aim.zU-p.from.zU);
      t.rec.rig.parts.head.rotation.y=t.yaw;
    }
    const from=this.muzzle(p.ownerId,p.from);
    this.attacks.set(p.attackId,{from,family:p.family});
    this.fx.shot(p,from,false);
  }
  grow(event,p) {
    this.growth.set(p.towerId,{type:event,start:this.clock,duration:{towerPlaced:.65,towerMerged:.48,seedsFed:.40,starChosen:.95}[event]});
  }
  towersAt(s,dt,time,enemies) {
    const tick=s.run.combatTick;
    for(const t of s.towers) {
      let r=this.towers.get(t.id);
      const plot=this.terrain.plots.get(t.plotId);
      if(!plot) continue;
      if(!r || r.level!==t.level || r.stars!==t.stars || r.branch!==t.branch) {
        const form=towerForm(t);
        if(!r || r.key!==form.key) {
          this.batches.remove(r?.rec);
          const rig=this.assets.rig('makeTower',t.family,form.legacy,t.branch,form.band,form.ornament);
          rig.root.position.copy(plot.rig.root.position);
          r={key:form.key,plot,rec:this.batches.attach(rig,'tower/'+form.key),yaw:r?.yaw??.22,fire:r?.fire??-100};
          this.towers.set(t.id,r);
        }
        Object.assign(r,{level:t.level,stars:t.stars,branch:t.branch});
        if(plot.rig.root.visible) {plot.rig.root.visible=false;this.batches.sync(plot);}
      }
      r.seen=this.frame;
      const rig=r.rec.rig,pos=rig.root.position,growth=this.growth.get(t.id);
      let scale=1,flash=0;
      if(growth) {
        const k=clamp((this.clock-growth.start)/growth.duration,0,1);
        if(growth.type==='towerPlaced') scale=k<.47?.001:Math.min(1,(k-.47)*3.4)+.13*Math.sin(Math.max(0,k-.47)/.53*Math.PI);
        else if(growth.type==='starChosen') {scale=1+.13*Math.sin(k*Math.PI);flash=.43*(1-k);}
        else scale=1+.12*Math.sin(k*Math.PI);
        if(k===1) this.growth.delete(t.id);
      }
      const target=enemies.positions.get(t.targetId);
      if(target) {
        const angle=Math.atan2(target.x-pos.x,target.z-pos.z)-r.yaw;
        r.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*15));
      }
      rig.root.scale.setScalar(scale);
      const disabled=t.disabledUntil>tick;
      rig.update(dt,{yaw:r.yaw,fireT:this.clock-r.fire,active:!!target,stunned:disabled,disabled,
        heat:t.beams?.length||0,t:time});
      this.batches.sync(r.rec,0xffffff,flash,disabled?.68:0);
      if(s.hero.rallyUntil>tick) this.fx.mark(pos.x,.04,pos.z,.93,0xffcb64,.65,.91);
    }
    for(const [id,r] of this.towers) if(r.seen!==this.frame) {
      this.batches.remove(r.rec); this.towers.delete(id); this.growth.delete(id);
      r.plot.rig.root.visible=!s.towers.some(t=>this.terrain.plots.get(t.plotId)===r.plot);
      this.batches.sync(r.plot);
    }
  }
  projectilesAt(s,enemies) {
    for(const p of s.projectiles) {
      const u=clamp((s.run.combatTick-p.firedAt)/Math.max(1,p.dueAt-p.firedAt),0,1);
      const from=this.attacks.get(p.id)?.from??{x:p.from.xU/U_PER_M,y:1.2,z:p.from.zU/U_PER_M};
      const aim=(p.kind==='homing' && enemies.positions.get(p.targetId))||{x:p.aim.xU/U_PER_M,y:.34,z:p.aim.zU/U_PER_M};
      const kind=projectile[p.family]?.[p.branch==='A'?1:p.branch==='B'?2:0]||'pinecone';
      let layer=this.layers.map.get(kind);
      if(!layer) layer=this.layers.layer(kind,this.assets.geometry('makeProjectileGeometry',kind),this.clay);
      const x=from.x+(aim.x-from.x)*u,z=from.z+(aim.z-from.z)*u;
      const arc=p.kind==='blast'?2.6:.36;
      const y=from.y+(aim.y-from.y)*u+Math.sin(u*Math.PI)*arc;
      const scale=kind==='jet'?.62:1.48;
      layer.add(place(x,y,z,scale,scale,scale,Math.atan2(aim.x-from.x,aim.z-from.z),p.kind==='blast'?u*8:0));
    }
    this.layers.flush();
    for(const log of s.effects) {
      if(log.kind!=='log') continue;
      let r=this.logs.get(log.id);
      if(!r) {
        r=this.batches.attach(this.assets.rig('makeProp','log',0),'prop/log/0');
        this.logs.set(log.id,r);
      }
      const p=this.terrain.sample(log.u),root=r.rig.root,angle=log.u/U_PER_M*2;
      root.scale.setScalar(1.18); root.position.set(p.x,.37-.31*Math.cos(angle),p.z);
      root.rotation.set(angle,Math.atan2(-p.dx,-p.dz),0,'YXZ');
      this.batches.sync(r); r.seen=this.frame;
      this.fx.mark(p.x,.04,p.z,.79,0x684637,.38,.0);
    }
    for(const [id,r] of this.logs) if(r.seen!==this.frame) {this.batches.remove(r);this.logs.delete(id);}
  }
  update(s,combatDt,realDt,t,enemies) {
    this.clock+=realDt; this.frame=(this.frame||0)+1;
    this.towersAt(s,combatDt,t,enemies);
    this.projectilesAt(s,enemies);
    const {barn,flag}=this.terrain;
    barn.rig.update(realDt,{t,hpFrac:s.barn.acorns/s.barn.maxAcorns,hitT:this.clock-this.barnHit});
    this.batches.sync(barn);
    if(flag.rig.root.visible!==(s.phase==='victory')) {flag.rig.root.visible=s.phase==='victory';this.batches.sync(flag);}
  }
  dispose() {this.reset();this.layers.dispose();}
}
