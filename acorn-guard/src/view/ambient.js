import * as THREE from 'three';
import { Layers, place } from './instances.js';
import { COMBAT } from '../content/combat.js';
import { windMaterial } from './wind.js';

const TAU = 2*Math.PI;
const leaves = [0xf6ac26,0xd64423,0xffcf56,0xd96a26];
const wrap = (v, width) => v - width * Math.floor(v / width + 0.5);

export class Ambient {
  constructor(scene, terrain, fx, scenery) {
    this.terrain=terrain;
    this.fx=fx;
    this.clock=scenery.wind;
    this.layers=new Layers(scene);
    const blades=[], colors=[];
    for(let i=0;i<7;i++) {
      const a=i*2.4,x=.21*Math.cos(a),z=.20*Math.sin(a);
      blades.push(x-.05,0,z,x+.06,0,z+.02,x+.11*Math.cos(a),.17+.04*(i%3),z+.09*Math.sin(a));
      colors.push(.17,.29,.055,.26,.37,.068,.62,.69,.18);
    }
    const grass=this.layers.own(new THREE.BufferGeometry());
    grass.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));
    grass.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    this.tufts=this.layers.layer('meadow',grass,this.layers.own(windMaterial(new THREE.MeshBasicMaterial({
      vertexColors:true,side:THREE.DoubleSide}),this.clock,true)));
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
    for (let i=0;i<4;i++) {
      const a=t*(.9+.11*i)+i*2.4+x;
      const xx=x+.70*Math.sin(a), yy=y+.33*Math.cos(a*1.6), zz=z+.57*Math.cos(a);
      const pulse=.5+.5*Math.sin(t*3.2+i*2.2);
      this.fx.glow(xx,yy,zz,.10+.10*pulse,0xffec77,1);
    }
  }
  update(s,t,focus,low) {
    this.clock.value=t;
    // Wrap in world space, so running under a leaf doesn't drag it with the camera.
    for (let i=0;i<(low?9:21);i++) {
      const phase=i*2.39996, size=.14+.105*(.5+.5*Math.sin(i*47.7));
      const x=focus.x+wrap(i*13.79+t*.98+.58*Math.sin(t*1.7+phase)-focus.x,25);
      const z=focus.z+wrap(i*i*3.71+t*.31+.47*Math.sin(t*1.2+phase)-focus.z,30);
      const y=4+wrap(i*.83-t*(.62+.08*Math.cos(i)),8);
      const taper=Math.min(1,y*3,(8-y)*2)*size;
      this.fx.pieces.leaf.add(place(x,y,z,taper,taper,taper,phase+t*1.9,
        .64*Math.sin(phase+t*2.5),phase+.9*t),leaves[i%leaves.length]);
    }
    const b=this.terrain.barn.rig.root.position;
    this.villager(b.x+.53,b.z+1.56,.42,t,0x689c8c);
    this.fireflies(b.x-.8,1.4,b.z+.8,t);
    for(const tower of s.towers) if(tower.family==='lantern' && tower.point)
      this.fireflies(tower.point.xU/COMBAT.unitsPerMeter,1.7,tower.point.zU/COMBAT.unitsPerMeter,t);
    const road=this.terrain.board,step=low?3:2,m=this.terrain.tileM;
    for(let i=1;i<road.tiles.length-1;i+=step) {
      const p=road.tiles[i],q=road.tiles[i-1],side=i%3===0?-1:1;
      const x=(p.x+(p.z-q.z)*side*.61)*m,z=(p.z-(p.x-q.x)*side*.61)*m;
      this.tufts.add(place(x,.016,z,.7,.8,.7,i*1.37));
    }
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
    this.layers.flush();
  }
  reset(){this.cycle=-1;}
  dispose(){
    this.layers.dispose();
  }
}
