import * as THREE from 'three';
import { ENEMIES, TIERS } from '../content/enemies.js';
import { COMBAT } from '../content/combat.js';
import { U_PER_M } from './terrain.js';
import { Layers, place, pose } from './instances.js';
import { FEEL } from './feel.js';
import { LeakRunners } from './leak-runners.js';

const hitAttributes = [
  ['aFlash', 1],
  ['aTint', 1],
];
function furMaterial(ghost = false) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.83,
    transparent: ghost,
    opacity: ghost ? 0.49 : 1,
    depthWrite: !ghost,
  });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float aFlash,aTint; varying vec2 vHit;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHit=vec2(aFlash,aTint);');
    shader.fragmentShader =
      'varying vec2 vHit;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        float lum=dot(diffuseColor.rgb,vec3(.28,.58,.14));
        if(vHit.y>6.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.2,.12)*(.62+lum),.52);
        else if(vHit.y>5.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.14)*(.55+lum),.6);
        else if(vHit.y>4.5) diffuseColor.rgb=vec3(.12,.074,.068);
        else if(vHit.y>3.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum)*vec3(.94,.89,1.03),.89);
        else if(vHit.y>2.5) diffuseColor.rgb*=vec3(.54,.73,.96);
        else if(vHit.y>1.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.60,.08)*(.45+lum),.58);
        else if(vHit.y>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.78,1.)*(.62+lum),.76);`,
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight=mix(outgoingLight,vec3(1.85,1.79,1.64),vHit.x);\n#include <opaque_fragment>',
        );
  };
  return m;
}
const antLane=id=>((id*.61803398875%1)-.5)*1.14;
const hpFraction=e=>Number(10000n*BigInt(e.hpM)/BigInt(e.maxHpM))/10000;
const artScale=(type,boss)=>boss?.91:type==='ant'?1.17:1.22;

export class Enemies {
  constructor(scene,assets,batches,terrain,fx,camera,feel) {
    Object.assign(this,{assets,batches,terrain,fx,camera,feel});
    this.layers = new Layers(scene);
    this.fur = this.layers.own(furMaterial());
    this.ghost = this.layers.own(furMaterial(true));
    const gold = this.layers.own(
      new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.28, roughness: 0.46 }),
    );
    this.crowns = this.layers.layer('crowns', assets.geometry('makeCrownGeometry'), gold, 32);
    this.runners = new LeakRunners(this, gold);
    this.bars = this.layers.layer(
      'bars',
      this.layers.own(new THREE.PlaneGeometry(1, 1)),
      this.layers.own(new THREE.MeshBasicMaterial()),
      128,
    );
    this.bars.mesh.renderOrder = 3;
    this.hits=new Map(); this.actions=new Map(); this.bosses=new Map();
    this.positions=new Map(); this.dead=[]; this.params={}; this.clock=0;
    this.frustum=new THREE.Frustum(); this.matrix=new THREE.Matrix4(); this.sphere=new THREE.Sphere();
  }
  reset() {
    this.runners.clear();
    for(const r of this.bosses.values()) this.batches.remove(r);
    for(const d of this.dead) this.batches.remove(d.rig);
    this.dead=[]; this.bosses.clear(); this.actions.clear(); this.hits.clear(); this.positions.clear();
    this.layers.clear(); this.clock=0;this.intro=null;
  }
  model(type, ghost = false) {
    const key = ghost ? 'moleGhost' : type;
    let layer = this.layers.map.get(key);
    if (!layer) {
      const art = this.assets.geometry('makeEnemyGeometry', type);
      layer = this.layers.layer(key, art.geometry, ghost ? this.ghost : this.fur, 32, hitAttributes);
      layer.height = art.height;
      layer.radius = art.size;
    }
    return layer;
  }
  // colour: the animal's tier tint (v2.1), multiplied into the model's own colours.
  body(layer, matrix, flash = 0, tint = 0, colour = 0xffffff) {
    const i = layer.add(matrix, colour),
      attr = layer.mesh.geometry.attributes;
    attr.aFlash.setX(i, flash);
    attr.aTint.setX(i, tint);
  }
  // Champions (crowned elites) get a thicker, gold-framed bar (§20.6).
  bar(x, y, z, width, hp, champion = false) {
    pose.quaternion.copy(this.camera.quaternion);
    pose.position.set(x, y, z);
    const tall = champion ? 0.25 : 0.145, inner = champion ? 0.17 : 0.088;
    if (champion) {
      pose.scale.set(width + 0.07, tall + 0.07, 1);
      pose.position.z -= 0.006;
      pose.updateMatrix();
      this.bars.add(pose.matrix, 0xffcf4a);
      pose.position.z += 0.006;
    }
    pose.scale.set(width, tall, 1);
    pose.updateMatrix();
    this.bars.add(pose.matrix, champion ? 0x3c1f26 : 0x503a40);
    const w = (width - 0.038) * Math.min(1, Math.max(0.008, hp));
    pose.position.x += (w - width + 0.038) / 2;
    pose.position.y += 0.004;
    pose.position.z += 0.008;
    pose.scale.set(w, inner, 1);
    pose.updateMatrix();
    this.bars.add(pose.matrix, hp < 0.28 ? 0xff755b : champion ? 0xff9c3a : 0xffc65d);
  }
  takeBoss(id,type) {
    const r=this.bosses.get(id) ?? this.batches.attach(this.assets.rig('makeBoss',type),'boss/'+type);
    this.bosses.delete(id);
    return r;
  }
  update(s,combatDt,t,realDt) {
    this.clock+=realDt;
    this.positions.clear();
    this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.matrix);
    const tick=s.run.combatTick;
    for(const e of s.enemies) {
      const p=this.terrain.sample(e.remainingU),q=e.status,def=ENEMIES[e.type];
      const size=artScale(e.type,e.boss)*(e.radiusU/def.radiusU);
      const yaw=Math.atan2(p.dx,p.dz),side=e.type==='ant'?antLane(e.id):0;
      const x=p.x+p.dz*side,z=p.z-p.dx*side;
      const age=this.clock-(this.hits.get(e.id)??-100);
      const flash=Math.max(0,1-age/FEEL.flash)*this.feel.flash;
      const phase=e.remainingU/U_PER_M*5.6+e.id;
      const walk=Math.sin(phase),fly=e.flying??def.traits.includes('flying');
      const y=fly?1.45+.09*Math.sin(t*6+e.id):Math.abs(walk)*.068;
      this.positions.set(e.id,{x,y:y+.43,z,yaw});
      this.sphere.center.set(x,y+1,z); this.sphere.radius=e.boss?4:2.4;
      if(!e.boss && !this.frustum.intersectsSphere(this.sphere)) continue;
      const hp=hpFraction(e),stunned=q.stunUntil>tick,frozen=q.frozenUntil>tick;
      this.fx.mark(x,.036,z,Math.max(.32,e.radiusU/U_PER_M),0x51342d,fly?.26:.42,0);
      let top;
      if(e.boss) {
        let rec=this.bosses.get(e.id);
        if(!rec) { rec=this.takeBoss(e.id,e.type); this.bosses.set(e.id,rec); }
        const root=rec.rig.root,action=this.actions.get(e.id);
        root.position.set(x,y,z); root.rotation.y=yaw; root.scale.setScalar(size);
        rec.rig.update(combatDt,{speed:stunned||frozen?0:1,t,hpFrac:hp,flying:fly,hitT:age,
          ability:action?.name,abilityT:action?Math.max(0,action.until-this.clock):0});
        const intro=this.intro?.id===e.id?Math.max(0,1-(this.clock-this.intro.start)/.56):0;
        this.batches.sync(rec,intro>.45?0x805a52:0xffffff,flash,stunned?.7:0);
        top=y+def.radiusU/U_PER_M*2.05*size;
        this.bar(x,top+.25,z,Math.max(2.2,size*2.6),hp,true);
      } else {
        const period=def.ability.rollEveryTicks, ageTicks=tick-e.spawnTick;
        const curled=e.rolling??(period>0 && ageTicks>=period && ageTicks%period<def.ability.rollTicks);
        const type=e.hidden?'mound':q.shellBroken&&e.type==='snail'?'snail_cracked':curled&&e.type==='hedgehog'?'hedgehog_ball':e.type;
        const layer=this.model(type),k=Math.max(0,1-age/FEEL.squashTime);
        const rx=curled?phase:0,base=y+(curled?layer.height*size*.5*(1-Math.cos(rx)):0);
        const tint=frozen?1:stunned?4:q.enraged?7:q.poison?.stacks?2:q.wetUntil>tick?3:0;
        this.body(layer,place(x,base,z,size*(1+.10*k),size*(1-.15*k),size,yaw,rx,walk*.045),flash,tint,TIERS[e.tier].tint);
        if(e.hidden && q.revealed) this.body(this.model('mole',true),place(x,.12,z,size,size,size,yaw),flash,tint);
        top=y+layer.height*size;
        if(e.elite) {this.crowns.add(place(x,top,z,size*1.10)); top+=size*.4;}
        if(hp<1 || e.elite) this.bar(x,top+.16,z,Math.max(.81,size*.89),hp,e.elite);
      }
      if(e.marked && e.trialState==='open') this.fx.facingStar(x,top+.49,z,.23,0xff8061);
      if(stunned) for(let i=0;i<3;i++){
        const a=t*6+i*Math.PI*2/3;
        this.fx.facingStar(x+.29*Math.cos(a),top+.2,z+.29*Math.sin(a),.085,0xffdb67);
      }
    }
    for(const [id,rec] of this.bosses) if(!this.positions.has(id)) {this.batches.remove(rec);this.bosses.delete(id);}
    for(const [id,start] of this.hits) if(this.clock-start>.3) this.hits.delete(id);
    for(const [id,a] of this.actions) if(this.clock>a.until) this.actions.delete(id);
    this.updateDead(realDt);
    this.runners.update(realDt);
    this.layers.flush();
  }
  kill(e) {
    const p=e.point,old=this.positions.get(e.id),def=ENEMIES[e.type];
    this.dead.push({type:e.type,x:p.xU/U_PER_M,z:p.zU/U_PER_M,y:old?.y?Math.max(0,old.y-.43):def.traits.includes('flying')?1.45:0,
      yaw:old?.yaw??0,scale:artScale(e.type,e.boss)*(e.elite?COMBAT.elite.radiusBp/COMBAT.bp:1),big:e.elite||e.boss,age:0,
      rig:e.boss?this.takeBoss(e.id,e.type):null});
    if(e.boss) {this.feel.bossDeath();this.fx.sparkles(p.xU/U_PER_M,1,p.zU/U_PER_M,12,3.2,true);}
  }
  updateDead(dt) {
    let n=0;
    for(const d of this.dead) {
      d.age+=dt;
      const u=Math.min(1,d.age/(d.big?FEEL.tumbleTime:FEEL.popTime));
      if(u===1) {
        this.fx.poof(d.x,d.y,d.z,d.big); this.batches.remove(d.rig); continue;
      }
      const k=d.scale*(1+.16*Math.sin(u*Math.PI)), y=d.y+(d.big?Math.sin(u*Math.PI)*.85:0);
      if(d.rig) {
        const r=d.rig.rig.root;
        r.position.set(d.x,y,d.z); r.rotation.set(u*.86,d.yaw,u*1.3); r.scale.setScalar(k); this.batches.sync(d.rig);
      } else this.body(this.model(d.type),place(d.x,y,d.z,k,k*(1-.13*u),k,d.yaw,u*.35));
      this.dead[n++]=d;
    }
    this.dead.length=n;
  }
  leak(e) {
    const def=ENEMIES[e.type], scale=artScale(e.type,e.boss)*(e.elite?COMBAT.elite.radiusBp/COMBAT.bp:1);
    this.runners.start(e,{radiusU:def.radiusU},scale,def.traits.includes('flying')?1.45:0);
  }
  dispose() {this.reset();this.layers.dispose();}
}
