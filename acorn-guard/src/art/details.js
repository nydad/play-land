import * as THREE from 'three';
import { PAL as P } from './palette.js';
import { group, oval, cyl, rod, profile, hoop, sweep, piece, sides, TAU, MAT } from './geo.js';

// Raised, bevelled silhouette for wings, feathers, flags and painted markings.
// Coordinates run counterclockwise in the local XY plane with +Z facing out.
export function cutout(p,c,outline,depth=.035,mat,back=true) {
  const n=outline.length;
  const center=outline.reduce(([x,y],[u,v])=>[x+u/n,y+v/n],[0,0]);
  const verts=[...center,depth,...center,-depth], index=[];
  const winding=outline.reduce((a,[x,y],i)=>a+x*outline[(i+1)%n][1]-y*outline[(i+1)%n][0],0);
  const ordered=winding<0 ? [...outline].reverse() : outline;
  for(const [x,y] of ordered) verts.push(x,y,0);
  for(let i=0;i<n;i++){
    index.push(0,2+i,2+(i+1)%n);
    if(back)index.push(1,2+(i+1)%n,2+i);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  g.setIndex(index);
  g.computeVertexNormals();
  return piece(p,g,c,0,0,0,mat);
}
// 3.3.0 a piece of cloth that waves (the view's flutter shader moves its vertices by `aFlutter`): the same cutout, in the cloth material, with
// each vertex's swing set by how far it is from the part that is held: along x from the pole at x = 0 over `len` (a flag), or down y from the
// top over `len` (a pennant on a string); `amp` is the swing at the free end in metres. The pieces laid on a flag (a trim, a crest) use the same
// `len` and frame so they move with it.
export function cloth(p,c,outline,depth=.035,{len=.5,amp=.06,axis='x'}={}) {
  const m=cutout(p,c,outline,depth,MAT.cloth);
  const n=outline.length,pos=m.geometry.attributes.position,weights=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const along=axis==='x' ? pos.getX(i) : -pos.getY(i);
    weights[i]=amp*Math.min(1,Math.max(0,along/len))**1.3;
  }
  m.geometry.setAttribute('aFlutter',new THREE.BufferAttribute(weights,1));
  return m;
}
export function stamp(p,c,x,y,z,w,h,yaw=0,n=8) {
  const m=cutout(p,c,Array.from({length:n},(_,i)=>[w*Math.cos(TAU*i/n),h*Math.sin(TAU*i/n)]),Math.min(w,h)*.22);
  m.position.set(x,y,z);
  m.rotation.y=yaw;
  return m;
}
// 5.0.0 a raider's face: narrow dark eyes slanting down to the nose, an amber glint, and a heavy brow over each (the old one was a round plush eye with a
// white spark). `glare` alone sets one eye: the animals that wore a cream eyeball use it too.
export const GLINT='#ffb547', BROW='#2a2027';
export function glare(p,s,x,y,z,r,yaw=.43,spark=true) {
  const eye=stamp(p,P.eye,s*x,y,z,r*.96,r*.62,s*yaw,7);
  eye.rotation.z=s*.42;
  if(spark) stamp(p,GLINT,s*x-s*r*.12,y-r*.06,z+r*.17,r*.36,r*.30,s*yaw,5);
  const lid=stamp(p,BROW,s*x,y+r*.52,z+r*.08,r*1.24,r*.36,s*yaw,6);
  lid.rotation.z=s*.46;
}
export function face(p,x,y,z,r,spark=true) {
  for (const s of sides) glare(p,s,x,y,z,r,.43,spark);
}
export function acorn(p,x,y,z,r,gold=false,small=false) {
  const g=group(p,x,y,z);
  const nut=small?[[0,-1],[.82,-.54],[.93,.30]]:[[0,-1],[.65,-.74],[.90,-.25],[.92,.29],[.70,.44]];
  const cap=small?[[.89,.22],[1.02,.36],[.83,.69],[0,.88]]:[[.84,.22],[1,.27],[1.02,.48],[.78,.76],[.3,.87],[0,.86]];
  profile(g,gold ? P.gold : '#c98148',0,0,0,nut,small?7:9);
  profile(g,gold ? '#ffe190' : P.bark,0,0,0,cap,small?8:10);
  const glint=stamp(g,gold?'#fff0af':'#eab481',-.33,-.20,.822,.071,.206,-.35,6);
  glint.rotation.z=-.26;
  rod(g,gold ? P.brass : P.barkDark,[0,.81,0],[.15,1.14,-.05],.13,.095,5);
  g.scale.setScalar(r);
  return g;
}
export function crown(p,x,y,z,r) {
  const g=group(p,x,y,z);
  profile(g,P.gold,0,0,0,[[.77,0],[.97,0],[1,.17],[.9,.32],[.87,.43],[.71,.39],[.77,0]],12,MAT.metal);
  for(let i=0;i<6;i++) {
    const a=i*TAU/6;
    const tip=group(g,Math.sin(a)*.85,.19,Math.cos(a)*.85);
    tip.rotation.y=a;
    cutout(tip,'#ffcf54',[[-.47,0],[.47,0],[.10,.76],[-.08,.76]],.17,MAT.metal);
    oval(tip,'#ffe99a',0,.73,0,.105,.105,.105,6,4);
  }
  stamp(g,P.ruby,0,.32,.99,.17,.22,0,6);
  g.scale.setScalar(r);
  return g;
}
export function sack(p,x,y,z,r) {
  const g=group(p,x,y,z);
  profile(g,'#d5a169',0,0,0,[[.28,0],[.85,.13],[1,.64],[.85,1.26],[.28,1.49],[.44,1.79],[.2,1.72]],8);
  cyl(g,P.barkDark,0,1.47,0,.35,.34,.14,8);
  for(const s of sides) rod(g,P.heartwood,[s*.55,.38,.72],[s*.39,.93,.83],.04,.031,4);
  g.scale.setScalar(r);
  return g;
}
export function basket(p,x,y,z,r) {
  const g=group(p,x,y,z);
  profile(g,P.wood,0,0,0,[[0,0],[.75,0],[1,.92],[.86,.94],[.74,.22],[0,.22]],12);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    rod(g,P.heartwood,[.74*Math.sin(a),.02,.74*Math.cos(a)],[.98*Math.sin(a+.1),.91,.98*Math.cos(a+.1)],.048,.054,4);
  }
  for(const h of [.12,.43,.75,.94]) hoop(g,P.straw,0,h,0,.75+.25*h,.06);
  g.scale.setScalar(r);
  return g;
}
export function pinecone(p,x,y,z,r,small=false) {
  const g=group(p,x,y,z);
  const core=small?[[0,-1.18],[.61,-.52],[.59,.44],[0,.94]]:[[0,-1.18],[.42,-.81],[.63,-.16],[.57,.47],[.32,.79],[.09,.92],[0,.94]];
  profile(g,'#94613f',0,0,0,core,small?6:8);
  for(let j=0;j<4;j++) for(let i=0;i<5;i++){
    const a=(i+j*.5)*TAU/5, rr=[.39,.64,.625,.409][j];
    const scale=group(g,Math.sin(a)*rr,-.79+j*.45,Math.cos(a)*rr);
    scale.rotation.y=a;
    scale.rotation.x=.26;
    cutout(scale,['#b27750','#cf945e','#bb8152','#e0a970'][j],[[-.39,.22],[-.42,-.04],[0,-.35],[.42,-.04],[.39,.22],[0,.30]],.245,undefined,!small);
  }
  g.scale.setScalar(r);
  return g;
}
export function burr(p,x,y,z,r) {
  const g=group(p,x,y,z);
  oval(g,'#865c3d',0,0,0,.83,.86,.83,8,4);
  for(let i=0;i<16;i++) {
    const h=1-2*(i+.5)/16, l=Math.sqrt(1-h*h), a=i*2.4;
    const v=[l*Math.sin(a),h,l*Math.cos(a)];
    const spine=piece(g,new THREE.ConeGeometry(.17,.45,4,1,true),i%3===0?P.straw:P.woodLight,...v.map(k=>k*.945));
    spine.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...v));
  }
  g.scale.setScalar(r);
  return g;
}
export function flag(p,x,y,z,h,c=P.ruby,wave=false) {
  rod(p,P.bark,[x,y,z],[x,y+h,z],.032,.023,6);
  const outline=[[0,0],[.36,.02],[.48,.16],[.21,.23],[0,.21]];
  const pennant=wave ? cloth(p,c,outline,.025,{len:.48,amp:.07}) : cutout(p,c,outline,.025);
  pennant.position.set(x,y+h-.25,z);
  oval(p,P.gold,x,y+h,z,.048,.057,.048,6,4);
}
export function ear(p,x,y,z,r,c,inside=P.cheek) {
  const g=group(p,x,y,z);
  sweep(g,c,[[0,0,0,.66,.42],[0,.64,0,.72,.46],[0,1.37,-.05,.41,.26],[.02,1.88,-.12,.045,.04]],8);
  stamp(g,inside,0,.79,.38,.37,.63);
  g.scale.setScalar(r);
  return g;
}
