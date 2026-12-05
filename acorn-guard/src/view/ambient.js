import * as THREE from 'three';
import { Layers, place } from './instances.js';
import { windMaterial } from './wind.js';
import { snowing } from './weather.js';
import { WorldLife } from './world-life.js';

const TAU = 2*Math.PI;
const leaves = [0xf6ac26,0xd64423,0xffcf56,0xd96a26];
const goldLeaves = [0xffd23a,0xf6b823,0xffe27a,0xf0c24a];
// 3.3.0 winter: the last brown leaves the snow has not buried yet (a few, not the autumn's fall).
const barePalette = [0x8f6f4a,0xa8825a,0x7a6244,0xb89466];
const wrap = (v, width) => v - width * Math.floor(v / width + 0.5);

function meadow(scene, map, store, clock) {
  // A clump has a green foot and sunlit blade tips. All clumps share one draw
  // and static instance matrices; only the wind uniform changes while playing.
  const vertices = [], colors = [];
  for (let i = 0; i < 7; i++) {
    const a = i*2.4, x = .28*Math.cos(a), z = .24*Math.sin(a);
    vertices.push(x-.060,0,z-.022, x+.075,0,z+.025, x+.12*Math.cos(a),.23+.065*(i%3),z+.11*Math.sin(a));
    colors.push(.17,.29,.055, .26,.37,.068, .62,.69,.18);
  }
  const geo = store.own(new THREE.BufferGeometry());
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const material = store.own(windMaterial(new THREE.MeshBasicMaterial({
    vertexColors:true, side:THREE.DoubleSide,transparent:true,opacity:.88,depthWrite:false,
  }),clock,true));
  const {minX,minZ,maxX,maxZ} = map.bounds;
  const samples = Math.ceil((maxX-minX)*(maxZ-minZ)*0.65);
  const mesh = new THREE.InstancedMesh(geo,material,samples);
  let seed = 625300, count = 0;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for (let i=0;i<samples;i++) {
    const x=minX+(maxX-minX)*random(), z=minZ+(maxZ-minZ)*random();
    if (Math.hypot(x-map.barn.x,z-map.barn.z)<map.barn.r+.35 ||
        map.plots.some(p => Math.hypot(x-p.x,z-p.z)<1.3 || Math.hypot(x-p.pad[0],z-p.pad[1])<1.05)) continue;
    let lane=false;
    for (const path of map.paths) {
      if (path.air) continue;
      for (let j=1;j<path.points.length;j++) {
        const [ax,az]=path.points[j-1], [bx,bz]=path.points[j];
        const dx=bx-ax,dz=bz-az;
        const u=THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
        if ((x-ax-u*dx)**2+(z-az-u*dz)**2<1.65**2) {lane=true;break;}
      }
      if (lane) break;
    }
    if (lane) continue;
    const size=.65+random()*.65;
    mesh.setMatrixAt(count++,place(x,.014,z,size,size,size,random()*TAU));
  }
  mesh.count=count;
  mesh.renderOrder=-1;
  scene.add(mesh);
  return mesh;
}

export class Ambient {
  constructor(scene, terrain, fx, scenery) {
    this.terrain=terrain;
    this.fx=fx;
    this.clock=scenery.wind;
    this.layers=new Layers(scene);
    this.meadow=meadow(scene,terrain.map,this.layers,this.clock);
    const clay=this.layers.own(new THREE.MeshStandardMaterial({roughness:.88}));
    const geo=this.layers.own(new THREE.SphereGeometry(1,9,7));
    this.round=this.layers.layer('villagers',geo,clay,128);
    const wing=new THREE.Shape();
    wing.moveTo(0,0); wing.quadraticCurveTo(.22,.18,.79,.19);
    wing.lineTo(.52,-.07); wing.lineTo(.55,-.15); wing.quadraticCurveTo(.24,-.18,0,-.09);
    this.wings=this.layers.layer('birdWings',this.layers.own(new THREE.ShapeGeometry(wing).rotateX(-Math.PI/2)),
      this.layers.own(new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),12);
    this.local=new THREE.Matrix4();
    this.partMatrix=new THREE.Matrix4();
    this.huts=terrain.props.filter(p=>p.d.kind==='hut');
    const pipe=new THREE.LatheGeometry([[.21,0],[.21,.8],[.29,.81],[.29,.98],[.18,.98],[.18,.79]]
      .map(([r,y])=>new THREE.Vector2(r,y)),10);
    this.chimney=new THREE.Mesh(this.layers.own(pipe), this.layers.own(new THREE.MeshStandardMaterial({
      color:0x895a43,side:THREE.DoubleSide,
    })));
    this.chimney.position.set(terrain.map.barn.x-1.48,5.85,terrain.map.barn.z+.28);
    scene.add(this.chimney);
    this.life=new WorldLife(this);
  }
  part(x,y,z,w,h,d,color,lean=0) {
    this.partMatrix.multiplyMatrices(this.local,place(x,y,z,w,h,d,0,0,lean));
    this.round.add(this.partMatrix,color);
  }
  villager(x,z,yaw,t,scarf) {
    const bob=.025*Math.sin(t*2.9);
    this.local.copy(place(x,.02+bob,z,.88,.88,.88,yaw));
    const fur=0xb96734, cream=0xffdfa2;
    this.part(.30,.55,-.28,.25,.49,.23,fur,-.34);
    this.part(.47,.92,-.24,.21,.24,.20,0xe39452,-.47);
    this.part(.50,1,-.13,.14,.13,.14,cream);
    this.part(0,.39,0,.25,.31,.21,fur);
    this.part(0,.42,.15,.18,.21,.1,cream);
    this.part(0,.60,0,.255,.075,.22,scarf);
    this.part(0,.81,.025,.315,.253,.246,fur);
    for (let side=-1;side<=1;side+=2) {
      this.part(side*.20,1.03,0,.085,.146,.065,fur,-side*.25);
      this.part(side*.20,1.04,.044,.048,.099,.032,0xf0b288,-side*.25);
      this.part(side*.095,.76,.214,.125,.102,.087,cream);
      this.part(side*.126,.86,.239,.038,.049,.025,0x392b29);
      this.part(side*.13,.88,.26,.012,.014,.009,0xffffff);
      this.part(side*.13,.078,.06,.12,.08,.14,fur);
    }
    this.part(0,.80,.29,.051,.036,.033,0x563528);
    this.part(-.23,.43,.08,.083,.15,.078,fur,-.28);
    const wave=Math.max(0, Math.sin(t*.69))**2;
    this.part(.245+.077*wave,.48+.18*wave,.10,.082,.15,.08,fur,-.30-wave*(.44+.34*Math.sin(t*12)));
    this.fx.mark(x,.037,z,.47,0x4b382e,.42,0);
  }
  fireflies(x,y,z,t) {
    // 3.2.0 밤: at night the lamps' fireflies glow bigger and warmer (the same four sprites a lamp always had).
    const lamp=this.mood?.lamp ?? 0, size=1+1.1*lamp, tint=lamp>.5 ? 0xffb85a : 0xffec77;
    for (let i=0;i<4;i++) {
      const a=t*(.9+.11*i)+i*2.4+x;
      const xx=x+.70*Math.sin(a), yy=y+.33*Math.cos(a*1.6), zz=z+.57*Math.cos(a);
      const pulse=.5+.5*Math.sin(t*3.2+i*2.2);
      this.fx.glow(xx,yy,zz,(.10+.10*pulse)*size,tint,1);
    }
  }
  update(s,t,focus,crowded = false) {
    this.clock.value=t;
    // Wrap in world space, so running under a leaf doesn't drag it with the camera.
    // 3.2.0 풍년: the same leaves turn gold and grow (a recolour and a scale, no new leaf).
    // 3.3.0 seasons: the autumn stages (1-4) let the leaves fall thick; in the snow stages only a few brown ones are left and the snow does the falling.
    const gold=this.mood?.gold ?? 0, winter=snowing(s), grow=(1+.45*gold)*(winter ? .85 : 1), palette=winter ? barePalette : gold>.5 ? goldLeaves : leaves;
    const fall=winter ? (crowded ? 6 : 16) : crowded ? 20 : 100;
    for (let i=0;i<fall;i++) {
      const phase=i*2.39996, size=.14+.105*(.5+.5*Math.sin(i*47.7));
      const x=focus.x+wrap(i*13.79+t*.98+.58*Math.sin(t*1.7+phase)-focus.x,25);
      const z=focus.z+wrap(i*i*3.71+t*.31+.47*Math.sin(t*1.2+phase)-focus.z,30);
      const y=4+wrap(i*.83-t*(.62+.08*Math.cos(i)),8);
      const taper=Math.min(1,y*3,(8-y)*2)*size;
      this.fx.pieces.leaf.add(place(x,y,z,taper*grow,taper*grow,taper*grow,phase+t*1.9,
        .64*Math.sin(phase+t*2.5),phase+.9*t),palette[i%palette.length]);
    }
    const b=s.barn, lamp=this.mood?.lamp ?? 0, rich=this.mood?.rich ?? true;
    this.villager(b.x-2.1,b.z-3.05,.62,t,0x689c8c);
    for (const hut of this.huts) {
      if (!hut.record.rig.root.visible) continue;
      const d=hut.d;
      this.villager(d.x+1.52*Math.sin(d.yaw+.44),d.z+1.52*Math.cos(d.yaw+.44),d.yaw-.38,t+d.x,0xe4a644);
    }
    for(let i=0;i<4;i++) {
      const a=i*Math.PI/2-.42;
      this.fireflies(b.x+2.92*Math.sin(a),1.96,b.z+2.92*Math.cos(a),t+i);
      // 3.2.0 밤: a warm halo round each barn lamp (the festival's glow, on the stages that are dark; not on the phone tier).
      if (lamp>.02 && rich) this.fx.glow(b.x+2.92*Math.sin(a),1.96,b.z+2.92*Math.cos(a),.62*lamp+.05*Math.sin(t*2+i),0xffa850);
    }
    for (const p of this.terrain.lanterns) if (p.record.rig.root.visible) {
      this.fireflies(p.d.x,1.65*p.scale.y,p.d.z,t);
      if (lamp>.02 && rich) this.fx.glow(p.d.x,1.55*p.scale.y,p.d.z,.5*lamp,0xffa850);
    }
    // 3.3.0 the chimney's smoke leans with the stage's wind, rises thicker and whiter on a cold stage, and glows warm at its foot at night.
    const c=this.chimney.position, wind=this.mood?.drift ?? 0, cold=winter ? 1.25 : 1;
    for(let i=0;i<6;i++) {
      const u=(t*.49+i/6)%1;
      this.fx.cloud(c.x+1.14*u+.12*Math.sin(t*2+i)*u+.28*wind*u*u,c.y+.96+2.3*u,c.z+.23*u,
        (.19+.47*u)*cold,winter ? 0xf6f0e8 : 0xffebcf,Math.min(1,u*12)*.66*(1-u)*(winter ? 1.1 : 1));
    }
    if (lamp>.3 && rich) this.fx.glow(c.x,c.y+1,c.z,.34+.04*Math.sin(t*6),0xff9a4a,.8*lamp);
    const cycle=Math.floor((t+3)/17), pass=(t+3)%17;
    if (cycle!==this.cycle) {this.cycle=cycle;this.flockX=focus.x;this.flockZ=focus.z;}
    if (pass<6.5) for(let i=0;i<5;i++) {
      const row=Math.ceil(i/2),side=i%2?1:-1;
      const x=this.flockX-15+pass*4.9-row*.82,z=this.flockZ-1.5+row*.77*side-pass*.35;
      const y=4.5+.17*Math.sin(t*4+i),flap=.60*Math.sin(t*9+i);
      this.round.add(place(x,y,z,.28,.105,.105),0x5a514b);
      for(let wing=-1;wing<=1;wing+=2)
        this.wings.add(place(x,y,z,.64,.64,.64,wing*Math.PI/2,0,flap),0x61595a);
      this.fx.mark(x+.35,.039,z+.5,.44,0x443729,.42,0);
    }
    // 3.3.0 the small lives (view/world-life.js): perched birds, butterflies, fireflies, snow blown along the ground.
    this.life.update(s,t,focus,s.hero,s.enemies);
    this.layers.flush();
  }
  reset(){this.cycle=-1;this.life.reset();}
  dispose(){
    this.meadow.removeFromParent();
    this.meadow.dispose();
    this.chimney.removeFromParent();
    this.layers.dispose();
  }
}
