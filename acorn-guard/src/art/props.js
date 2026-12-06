import { cached,pack } from './rig.js';
import { PAL as P } from './palette.js';
import { group,joint,oval,cyl,rod,profile,hoop,sweep,box,leaf,sides,TAU,bake,seatOnGround,MAT } from './geo.js';
import { cutout,cloth,acorn,flag,stamp } from './details.js';
import { windowRound,doorway } from './village.js';
import { stoneRing,mushroom,stripedAwning } from './tower-details.js';
import { roadColor } from '../data/road-cues.js';

const mapleColors={
  mapleOrange:['#c16538',P.mapleOrange,'#f6aa49','#df7a32'],
  mapleRed:['#a84d42',P.mapleRed,'#ed7350','#cc5940'],
  mapleYellow:['#c1933d',P.mapleYellow,'#f8d465','#e7ae42'],
};
function mapleLeaf(p,c,x,y,z,k,turn=0) {
  const g=group(p,x,y,z);
  cutout(g,c,[[0,-.43],[-.11,-.17],[-.41,-.14],[-.31,-.035],[-.54,.28],[-.29,.22],[-.31,.44],[-.097,.32],[0,.71],[.11,.36],[.30,.46],[.29,.21],[.56,.29],[.34,-.036],[.44,-.14],[.109,-.17]],.055);
  g.scale.setScalar(k);g.rotation.y=turn;
  return g;
}
function maple(p,v,kind) {
  const colors=mapleColors[kind], lean=[-.21,.23,.03][v];
  const h=[1.97,2.28,1.73][v], w=[1.02,.88,1.12][v];
  sweep(p,P.bark,[[0,0,0,.37,.32],[-.064,.22,0,.272,.243],[lean,.88,.10,.211,.196],[lean*.55,1.53,.04,.173,.16],[lean+.12,h+.41,-.11,.112,.098]],10);
  for(let i=0;i<4;i++){
    const a=i*TAU/4+v*.73;
    sweep(p,P.bark,[[.044,.56,.036,.22,.178],[.2*Math.cos(a),.137,.2*Math.sin(a),.18,.14],[.59*Math.cos(a),.021,.59*Math.sin(a),.027,.036]],7);
  }
  const canopy=group(p,lean,h,0);
  canopy.scale.set(w,1.05,w);
  for(let i=0;i<6;i++){
    const a=i*TAU/6+v*.57,x=Math.cos(a)*.74,z=Math.sin(a)*.70,y=.12+.16*Math.sin(i*2+v);
    rod(canopy,P.bark,[-.04,-.96,.04],[x,y+.10,z],.16,.086);
    const crown=oval(canopy,colors[i%3===0?0:3],x,y+.13,z,.71,.58,.65,9,6);
    crown.rotation.y=a;
    oval(canopy,colors[i%2?1:2],x*.89,y+.48,z*.86,.72,.64,.65,10,6);
    const outer=mapleLeaf(canopy,colors[i%2?2:1],x*1.63,y+.12,z*1.63,.47,Math.atan2(x,z));
    outer.rotation.x=-.25;outer.rotation.z=.29*Math.sin(a);
  }
  oval(canopy,colors[1],0,.62,0,.96,.77,.93,10,7);
  oval(canopy,colors[2],lean,.97,-.05,.69,.56,.67,10,6);
}
function pine(p,v){
  const h=1+v*.12;
  cyl(p,P.bark,0,.53*h,0,.193,.26,1.06*h,9);
  for(let i=0;i<3;i++){
    const r=1.12-i*.234, y=(.58+i*.72)*h;
    const skirt=profile(p,[P.pine,'#4d7951','#608858'][i],0,y,0,[[.26,0],[r*.84,.07],[r,.16],[r*.96,.27],[r*.55,.76],[r*.16,1.23],[.024,1.40]],10);
    skirt.rotation.y=i*.29;
    for(let j=0;j<6;j++){
      const a=(i*.31+j)*TAU/6;
      const sprig=group(p,Math.cos(a)*r*.71,y+.18,Math.sin(a)*r*.71);
      sprig.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));
      cutout(sprig,i%2?'#578052':'#49764e',[[-r*.3,.16],[r*.3,.16],[r*.14,-.046],[0,-.12],[-r*.14,-.052]],r*.12);
    }
  }
}
function bush(p,v){
  for(let i=0;i<6;i++){
    const a=i*2.4+v,r=i===0?0:.33;
    oval(p,[P.leaf,P.pine,'#709655'][i%3],r*Math.cos(a),i===0?.36:.258,r*Math.sin(a),.405,.29+i%2*.073,.37,9,5);
    if(i%2) for(let j=0;j<3;j++) oval(p,j%2?P.ruby:'#e88e71',r*Math.cos(a)+.087*j,.47+.036*(j%2),r*Math.sin(a)+.21,.059,.059,.057,6,4);
  }
}
function rock(p,v){
  for(let i=0;i<3;i++) {
    const a=i*2.4+v, k=i===0?.63:.34;
    const r=oval(p,[P.stone,'#b4b8ae',P.stoneShade][i],i*.24*Math.cos(a),k*.47,i*.24*Math.sin(a),k,k*.66,k*.83,7,4);
    r.rotation.y=a;
  }
}
function leafPile(p,v) {
  oval(p,'#bc8045',0,.094,0,.71,.14,.48,9,5);
  for(let i=0;i<18;i++){
    const a=i*2.4+v, r=Math.sqrt(i/18)*.56;
    const l=mapleLeaf(p,[P.mapleYellow,P.mapleOrange,'#c76542','#e5b25b'][i%4],r*Math.cos(a),.205+.06*(1-r/.56),.69*r*Math.sin(a),.30+.072*(i%3),a);
    l.rotation.x=-1.06-.2*Math.sin(a);
  }
}
function fence(p,w=2,barricade=false) {
  const count=barricade?8:3,h=barricade?1.30:.91;
  for(let i=0;i<count;i++){
    const x=(i/(count-1)-.5)*(w-.22),d=.036*Math.sin(i*3);
    const stake=group(p,x,0,d);
    stake.rotation.z=Math.sin(i*2)*.055;
    profile(stake,i%2?P.wood:P.bark,0,0,0,[[.124,0],[.137,h*.86],[.125,h],[.035,h+.13],[0,h+.15]],7);
    cyl(stake,P.straw,0,h*.64,0,.143,.142,.086,8);
  }
  for(const y of [.28,.62]) box(p,P.woodLight,0,y,.017,w,.124,.115,.036).rotation.z=.023;
  if(barricade){
    for(const s of sides) rod(p,P.bark,[s*.1,.14,.066],[s*2.36,.86,.066],.072,.071);
    const sign=group(p,.18,.86,.155);
    sign.rotation.z=-.095;
    box(sign,P.teal,0,0,0,1.10,.58,.139,.09);
    box(sign,'#84b69a',0,0,.069,.97,.46,.06,.061);
    acorn(sign,0,0,.143,.153);
    for(const s of sides) stamp(sign,P.cream,s*.364,0,.111,.037,.037);
  }
}
function hut(p,v) {
  const wall=['#deb587','#d8a77c','#deb997'][v];
  profile(p,wall,0,0,0,[[0,0],[.92,0],[1.05,.26],[1.05,1.02],[.91,1.50],[.85,1.66]],16);
  cyl(p,P.stoneShade,0,.095,0,1.024,.98,.19,16);
  const door=group(p,0,.025,.966); doorway(door,.326,.60);
  for(const s of sides){
    const win=group(p);win.rotation.y=s*1.07;
    windowRound(win,0,.86,1.047,.245);
  }
  const cap=group(p,0,1.33,0);
  cap.rotation.z=[-.065,.036,-.025][v];
  profile(cap,'#936346',0,0,0,[[.82,0],[1.19,.04],[1.28,.16],[1.24,.34],[1.1,.52],[.80,.77],[.42,.90],[0,.95]],18);
  for(let row=0;row<2;row++)for(let i=0;i<11;i++){
    const a=(i+.5*row)*TAU/11,r=row?.93:1.20;
    const shingle=group(cap,r*Math.sin(a),row?.55:.275,r*Math.cos(a));
    shingle.rotation.set(row?-.90:-.48,a,0,'YXZ');
    cutout(shingle,row?'#b28256':i%2?'#9c6947':'#a5744e',[[-.32,.11],[-.26,-.10],[0,-.21],[.24,-.11],[.32,.11],[0,.24]],.077);
  }
  rod(cap,P.barkDark,[0,.88,0],[.19,1.23,-.09],.11,.083);
  leaf(cap,P.leaf,.067,.98,-.034,.434,.16,-1.01);
  box(p,P.woodLight,0,.076,1.24,.80,.14,.44,.04);
}
function windmill(p) {
  profile(p,'#e3c49d',0,0,0,[[.64,0],[.76,.12],[.72,.31],[.53,2.11],[.48,2.25]],12);
  stoneRing(p,0,0,0,.77,.23);
  cyl(p,'#9e5c49',0,2.38,0,.08,.83,.64,12);
  for(const s of sides) rod(p,P.wood,[s*.45,.23,.44],[s*.313,1.96,.36],.043,.038);
  const door=group(p,0,0,.678);doorway(door,.217,.43);
  const blades=joint(p,'blades',0,1.94,.555);
  for(let i=0;i<4;i++){
    const sail=group(blades);sail.rotation.z=i*Math.PI/2+.21;
    rod(sail,P.bark,[0,.049,0],[0,1.22,0],.049,.034);
    const fabric=cutout(sail,i%2?'#e6c58e':P.cream,[[.01,.28],[.22,.36],[.33,1.13],[.014,1.20]],.035);
    fabric.position.z=.01;
    for(const y of [.43,.74,1.04]) rod(sail,P.woodLight,[0,y,.041],[.18+.08*y,y-.042,.041],.021,.014,5);
  }
  rod(blades,P.brass,[0,0,-.10],[0,0,.16],.142,.132,10,MAT.metal);
  bake(p);
  pack(p,[blades]);
  return p;
}
function animateWindmill(p){
  const blades=p.getObjectByName('blades');
  p.parts={blades};
  Object.defineProperty(p,'root',{get(){return this;}});
  p.update=(dt)=>{blades.rotation.z+=dt*.76;};
  return p;
}
function flowers(p,v) {
  for(let i=0;i<6;i++){
    const a=i*2.4+v, r=.16*Math.sqrt(i),x=r*Math.cos(a),z=r*Math.sin(a),h=.24+.10*Math.sin(i*1.6);
    rod(p,P.pine,[x,0,z],[x+.043,h,z],.021,.015,5);
    const bloom=group(p,x+.043,h,z);
    bloom.rotation.x=-.90;
    for(let j=0;j<5;j++){
      const b=j*TAU/5;
      oval(bloom,[P.cream,'#f3c774','#f2aca5'][i%3],.071*Math.sin(b),.071*Math.cos(b),0,.046,.06,.032,6,3).rotation.z=-b;
    }
    oval(bloom,P.honey,0,0,.025,.043,.044,.029,6,3);
  }
}
function festivalLamp(p) {
  rod(p,P.bark,[0,0,0],[0,1.94,0],.083,.063);
  sweep(p,P.woodLight,[[0,1.84,0,.064,.064],[.08,2.04,0,.058,.058],[.36,2.05,0,.054,.054],[.46,1.95,0,.041,.044]],7,[0,0,1]);
  rod(p,P.straw,[.445,1.96,0],[.445,1.81,0],.017,.019);
  oval(p,'#e97e52',.444,1.51,0,.256,.305,.247,12,7);
  for(const y of [1.35,1.49,1.64]) hoop(p,'#dc975e',.444,y,0,y===1.49?.254:.226,.016);
  for(const y of [1.245,1.78]) cyl(p,P.brass,.444,y,0,.151,.151,.067,10);
  oval(p,P.cream,.444,1.52,.23,.061,.074,.031,7,4,MAT.amber);
  rod(p,P.ruby,[.444,1.24,0],[.444,1.08,0],.026,.044);
}
function bunting(p,w=3.6,h=1.64) {
  for(const s of sides) rod(p,P.bark,[s*w/2,0,0],[s*w/2,h+.11,0],.059,.045);
  const sag=x=>h-.28*(1-(x/(w/2))**2);
  for(let i=0;i<8;i++){
    const x=w*(i/8-.5),next=x+w/8,mid=(x+next)/2;
    rod(p,P.straw,[x,sag(x),0],[next,sag(next),0],.018,.018,4);
    const pennant=cloth(p,[P.ruby,P.gold,P.scarf,P.cream,P.teal][i%5],[[-.14,0],[.14,0],[.025,-.28]],.018,{len:.28,amp:.05,axis:'y'});
    pennant.position.set(mid,sag(mid),.006);
    pennant.rotation.z=Math.atan2(sag(next)-sag(x),next-x);
  }
}
function stump(p,v) {
  profile(p,P.bark,0,0,0,[[.46,0],[.53,.085],[.43,.28],[.379,.61],[.392,.67],[0,.67]],10);
  cyl(p,P.heartwood,0,.664,0,.365,.371,.024,10);
  for(const r of [.124,.247]) hoop(p,P.woodLight,-.011,.681,0,r,.012);
  if(v===1) mushroom(p,.33,.13,.14,.167,'#bd7954');
}
function log(p){
  const axis=group(p,0,.29,0);
  axis.rotation.z=-Math.PI/2;
  cyl(axis,P.bark,0,0,0,.28,.30,1.66,10);
  for(const s of sides){
    cyl(axis,P.heartwood,0,s*.834,0,.251,.255,.018,10);
    hoop(axis,P.woodLight,0,s*.845,0,.16,.014);
  }
  rod(p,P.wood,[.18,.47,0],[.27,.73,-.16],.113,.076,8);
}
// The mound colours of a burrow's levels: the plain hole and the twin mouths (levels 1 and 2) as they always were, then darker.
const MOUND={
  1:{mound:'#977458',clod:'#b38157',clodDark:P.pathDark,root:P.bark,leaf:P.leaf},
  3:{mound:'#85674f',clod:'#9d7a55',clodDark:'#7d5a3c',root:'#6d4a33',leaf:'#a89a55'},
  4:{mound:'#6d5547',clod:'#85644a',clodDark:'#5d4333',root:'#4b3340',leaf:'#7d6a58'},
  5:{mound:'#554541',clod:'#463836',clodDark:'#2f2625',root:'#3a2b2c',leaf:'#5c4a40'},
};
MOUND[2]=MOUND[1];
function burrow(p,look=MOUND[1],thick=1) {
  const mound=group(p,0,0,-.24);
  oval(mound,look.mound,0,.36,0,1.24,.74,.78,12,6);
  const opening=group(p,0,.043,.35);
  oval(opening,P.barkDark,0,.30,0,.764,.54,.20);
  oval(opening,'#453b40',0,.255,.105,.651,.462,.126);
  for(const s of sides){
    sweep(p,look.root,[[s*1.05,.025,.75,.224*thick,.152*thick],[s*.81,.24,.55,.205*thick,.17*thick],[s*.76,.61,.39,.17*thick,.151*thick],[s*.53,.86,.26,.151*thick,.133*thick],[s*.13,.97,.16,.087*thick,.079*thick]],8);
    leaf(p,look.leaf,s*.87,.35,.205,.47,.145,-s*.67);
  }
  oval(p,P.pathDark,0,.037,.64,.68,.041,.41,12,4);
}
// Height of the mound's surface at (x,z): the rim, ribs, thorns and embers sit on it.
const moundTop=(x,z)=>.36+.74*Math.sqrt(Math.max(0,1-(x/1.24)**2-((z+.24)/.78)**2));
function grownBurrow(p,level=2) {
  const look=MOUND[level];
  burrow(p,look,level>=4 ? 1.3 : 1);
  // Uneven clods with exposed seams form a broken lip around each entrance.
  for (let i=0;i<11;i++) {
    const angle=TAU*i/11, x=.87*Math.sin(angle), z=.61+.49*Math.cos(angle);
    const rim=level===3 && i%2===0;
    const clod=oval(p,rim ? [P.stone,P.cream,P.stoneShade][(i/2|0)%3] : i%3===0 ? look.clodDark : look.clod,x,.05+(rim?.03:0),z,rim?.23:.21,rim?.12:.09+(i%3)*.02,rim?.13:.11,5,3);
    clod.rotation.y=angle;
  }
  if (level===3) boneRim(p);
  else if (level===4) thorns(p);
  else if (level===5) horns(p);
}
// Level 3: bone arcs poking out of the mound like a buried ribcage (short, each its own way, so none reads as a post from any side)
// and white bone ends among the rim stones.
function boneRim(p) {
  const arcs=[[-.78,-.1,.5,.7,.3],[.8,-.14,-.6,.66,.28],[-.38,-.5,1.2,.62,.3],[.34,-.55,-1.1,.6,.26],[-.12,.12,.15,.5,.22],[.5,.18,.8,.5,.22]];
  for (const [x,z,yaw,len,rise] of arcs) {
    const dx=Math.cos(yaw), dz=Math.sin(yaw), pts=[0,1,2,3,4].map(i=>{
      const t=i/4, px=x+dx*(t-.5)*len, pz=z+dz*(t-.5)*len;
      return [px,moundTop(px,pz)-.04+rise*4*t*(1-t),pz];
    });
    for (let i=1;i<pts.length;i++) {
      rod(p,P.cream,pts[i-1],pts[i],.062,.056,5);
      oval(p,P.cream,...pts[i],.075,.075,.075,5,4);
    }
  }
  for (const [x,z,yaw] of [[-1.02,.42,.6],[1.04,.38,-.5],[-.45,1.08,.2],[.52,1.1,-.3]]) {
    const a=[x-.17*Math.cos(yaw),.1,z-.17*Math.sin(yaw)], b=[x+.17*Math.cos(yaw),.11,z+.17*Math.sin(yaw)];
    rod(p,P.cream,a,b,.055,.055,5);
    for (const e of [a,b]) oval(p,P.cream,...e,.09,.07,.09,5,3);
  }
}
// Level 4: thorns along the ridge and thorny roots (the arches are thicker and violet-dark: grownBurrow thick).
function thorns(p) {
  const dark='#2f2230', tip='#e8dcc0';
  for (let i=0;i<7;i++) {
    const x=-.9+i*.3, z=-.45+.34*Math.sin(i*1.9), y=moundTop(x,z)-.04, lean=(i%2?1:-1)*.16;
    rod(p,dark,[x,y,z],[x+lean,y+.5+.1*(i%3),z-.08],.085,.03,5);
    rod(p,tip,[x+lean*.85,y+.4+.08*(i%3),z-.07],[x+lean*1.05,y+.62+.1*(i%3),z-.09],.032,.004,4);
  }
  for (const s of sides) for (const t of [.2,.45,.7]) {
    const x=s*(1.02-.9*t), y=.05+.9*Math.sin(t*1.6), z=.75-.58*t;
    rod(p,dark,[x,y,z],[x+s*.12,y+.2,z+.16],.055,.004,4);
  }
}
// Level 5: curved horns on every mound and glowing embers in its cracks.
function horns(p) {
  for (const s of sides) {
    sweep(p,'#e9dcc2',[[s*.5,.9,-.5,.14,.11],[s*.66,1.38,-.56,.11,.09],[s*.8,1.8,-.46,.065,.055],[s*.78,2.06,-.28,.012,.01]],7);
  }
  for (const [x,z,r] of [[-.9,-.2,.07],[-.55,.12,.05],[-.2,-.62,.075],[.3,-.5,.06],[.78,-.1,.08],[.55,.2,.05],[-.05,-.12,.05],[.98,.3,.05]]) {
    const y=moundTop(x,z)-.04;
    oval(p,'#ffb347',x,y,z,r*1.4,r*.8,r*1.3,6,4,MAT.amber);
    oval(p,'#2b2221',x,y-.01,z,r*2.1,r*.6,r*1.9,6,3);
  }
}
// A skull tipped back (about 30 degrees) so that its face and eyes read from the high camera.
function skull(p,y,r,c='#f1e6c9') {
  const g=group(p,0,y,0);
  g.rotation.x=-.52;
  oval(g,c,0,0,0,.48*r,.4*r,.44*r,10,7);
  oval(g,c,0,-.1*r,.4*r,.2*r,.16*r,.26*r,8,5);
  for (const s of sides) {
    oval(g,'#2c2630',s*.2*r,.06*r,.34*r,.14*r,.16*r,.09*r,7,5);
    box(g,P.cream,s*.09*r,-.27*r,.5*r,.06*r,.07*r,.04*r,0);
  }
  oval(g,'#2c2630',0,-.04*r,.62*r,.05*r,.07*r,.03*r,5,3);
}
// The middle of a twin pair (world yaw 0 so it faces the camera). Level 3: a cairn that carries a skull; its eyes are lit in the
// road's colour by the view (roads.js eyes).
function burrowSkull(p) {
  for (const [x,y,z,rx,ry,rz,c] of [[0,.55,0,.8,.7,.7,P.stone],[.18,1.15,-.05,.62,.5,.55,P.stoneShade],[-.1,1.62,0,.5,.4,.46,P.stone]]) oval(p,c,x,y,z,rx,ry,rz,7,5);
  skull(p,2.2,.88);
  for (const [x,z] of [[-.7,.3],[.62,.38]]) { oval(p,P.stoneShade,x,.2,z,.3,.22,.26,6,4); }
}
function burrowFlag(p,color) {
  rod(p,'#4b3340',[0,0,0],[0,4.4,0],.17,.1,7);
  oval(p,P.gold,0,4.5,0,.15,.15,.15,6,4);
  for (const y of [.5,1.2,2.0]) hoop(p,'#2f2230',0,y,0,.17-.012*y,.04);
  // 3.3.0 the banner waves: the cloth, its trim and its crest share one swing (1.7 m long, swinging 0.3 m at its free edge).
  const wave={len:1.7,amp:.3};
  const banner=cloth(p,color,[[0,0],[1.7,0],[1.7,-2.5],[.85,-2.0],[0,-2.5]],.04,wave);
  banner.position.set(.12,4.2,.08);
  const trim=cloth(p,P.cream,[[.18,-.2],[1.52,-.2],[1.52,-.36],[.18,-.36]],.015,wave);
  trim.position.set(.12,4.2,.13);
  const crest=cloth(p,'#2f2230',[[.85,-.8],[1.18,-1.2],[.85,-1.7],[.52,-1.2]],.015,wave);
  crest.position.set(.12,4.2,.13);
  for (const s of sides) rod(p,'#4b3340',[0,.0,0],[s*.7,.5,.45],.08,.03,5);
}
// Level 5: a stake with a horned skull and cords of teeth, coals at its feet.
function burrowTotem(p) {
  rod(p,'#3a2b2c',[0,0,0],[0,3.1,0],.19,.13,8);
  for (const y of [.7,1.5,2.3]) hoop(p,'#8a6a48',0,y,0,.16,.04);
  const head=group(p,0,3.5,0);
  skull(head,0,1.05,'#efe3c8');
  for (const s of sides) {
    sweep(head,'#efe3c8',[[s*.5,.2,-.1,.18,.15],[s*.9,.55,-.1,.14,.12],[s*1.18,1.12,-.05,.08,.07],[s*1.1,1.62,.08,.012,.01]],7);
    oval(head,'#ffb347',s*.236,.07,.5,.11,.13,.05,6,4,MAT.amber).rotation.x=-.52;
  }
  for (const s of sides) for (const [x,y] of [[.34,2.6],[.5,2.1]]) {
    rod(p,P.straw,[s*.12,y+.3,.1],[s*x,y,.12],.015,.015,4);
    oval(p,P.cream,s*x,y-.07,.12,.045,.09,.04,5,3);
  }
  for (const s of sides) {
    oval(p,P.stoneShade,s*.85,.18,.35,.34,.24,.3,6,4);
    oval(p,'#ffb347',s*.85,.36,.35,.2,.08,.18,6,4,MAT.amber);
  }
}
function stage(p) {
  box(p,P.bark,0,.215,0,3.64,.43,2.23,.09);
  for(let i=0;i<10;i++) box(p,i%2?P.woodLight:'#d3a374',(i-4.5)*.36,.442,0,.348,.092,2.21,.026);
  for(const s of sides) for(const z of [-.87,.85]) rod(p,P.bark,[s*1.58,.43,z],[s*1.58,2.27,z],.094,.079);
  stripedAwning(p,0,2.33,0,3.77,2.44,P.ruby);
  const crest=group(p,0,1.47,-.88);
  box(crest,P.teal,0,0,0,.94,1.0,.081,.081);
  acorn(crest,0,0,.079,.29);
  flag(p,1.55,2.48,-.84,.62,P.gold,true);
  box(p,P.woodLight,0,.096,1.22,1.77,.19,.48,.047);
}
// 3.4.0 the endless forest: a young tree on an abandoned spur (a thin stem, two tufts of leaves and a few new maple leaves at the top; the
// variant picks the leaf colour), 0.9 m tall at scale 1.
function sapling(p,v) {
  const tuft=['#7aa255','#8aac4f','#6f9a58'][v], leafy=[P.mapleOrange,P.mapleYellow,P.mapleRed][v];
  rod(p,P.bark,[0,0,0],[.05,.62,.02],.045,.026,6);
  rod(p,P.bark,[.03,.36,.01],[.2,.52,.06],.02,.014,5);
  oval(p,tuft,.04,.66,.02,.2,.17,.19,8,5);
  oval(p,tuft,.2,.55,.07,.14,.12,.13,7,4);
  for(let i=0;i<3;i++) mapleLeaf(p,leafy,.05+.1*Math.cos(i*2.1),.79+.03*i,.03+.1*Math.sin(i*2.1),.2,i*2.1).rotation.x=-.9;
  oval(p,'#977458',0,.03,0,.26,.05,.24,8,3);
}
// 3.4.0 the dig cue: a fresh molehill where a burrow is about to open (loose earth, darker clods, a few torn grass blades), about 1.1 m across.
function moleMound(p) {
  oval(p,'#8d6a4d',0,.16,0,.62,.36,.55,11,6);
  oval(p,'#a7805a',.05,.34,-.02,.36,.18,.32,9,5);
  for(let i=0;i<9;i++) {
    const a=i*TAU/9+.3, r=.55+.12*(i%3);
    const clod=oval(p,i%3===0?P.pathDark:'#9b7552',r*Math.cos(a),.06,r*Math.sin(a),.13+.03*(i%2),.08,.11,5,3);
    clod.rotation.y=a;
  }
  for(const s of sides) leaf(p,'#7aa255',s*.5,.12,.35,.3,.09,s*.8);
}
// The road a level-4 flag flies the colour of: 3.4.0 `burrowFlag:<id>` (the whole id: NE is 솔숲's lime, not E's pink); the 3.3.0 form
// burrowFlag<letter> (the gallery, the measure list) still reads its last letter.
export const burrowFlagColor = kind => roadColor(kind.includes(':') ? kind.slice(kind.indexOf(':') + 1) : kind.slice(-1));
function buildProp(kind,v) {
  const p=group();
  if(Object.hasOwn(mapleColors,kind)) maple(p,v,kind);
  else if(kind.startsWith('burrowFlag')) burrowFlag(p,burrowFlagColor(kind));
  else switch(kind){
    case 'pine': pine(p,v);break;
    case 'bush': bush(p,v);break;
    case 'rock': rock(p,v);break;
    case 'mushroom': mushroom(p,0,0,0,.30+v*.04,['#d46f53','#ca8258','#e39066'][v]);break;
    case 'bigMushroom':
      mushroom(p,0,0,0,1.15+v*.16,['#aa70aa','#c96660','#876da8'][v]).scale.y*=1.27;
      mushroom(p,.79,0,.40,.38,'#c687a8');break;
    case 'leafPile': leafPile(p,v);break;
    case 'fence': fence(p);break;
    case 'barricade': fence(p,6,true);break;
    case 'hut': hut(p,v);break;
    case 'windmill': return windmill(p);
    case 'flowers': flowers(p,v);break;
    case 'lantern': festivalLamp(p);break;
    case 'bunting': bunting(p);break;
    case 'stump': stump(p,v);break;
    case 'log': log(p);break;
    case 'burrow': burrow(p);break;
    case 'grownBurrow': grownBurrow(p);break;
    case 'grownBurrow3': grownBurrow(p,3);break;
    case 'grownBurrow4': grownBurrow(p,4);break;
    case 'grownBurrow5': grownBurrow(p,5);break;
    case 'burrowSkull': burrowSkull(p);break;
    case 'burrowTotem': burrowTotem(p);break;
    case 'stage': stage(p);break;
    case 'sapling': sapling(p,v);break;
    case 'moleMound': moleMound(p);break;
    case 'cloudPuff':
      for(let i=0;i<5;i++) oval(p,i%2?'#faf4e5':'#fffaf2',(i-2)*.23,.19+.10*Math.sin(i),Math.cos(i)*.098,.35,.19+.088*Math.sin(i*.8),.26,10,6);
      break;
    default: throw new RangeError('Unknown village prop '+kind);
  }
  return pack(seatOnGround(bake(p)));
}
const varied=new Set([...Object.keys(mapleColors),'pine','bush','rock','mushroom','bigMushroom','leafPile','hut','flowers','stump','sapling']);
export function makeProp(kind,variant=0) {
  const v=varied.has(kind)?((Math.floor(variant)%3)+3)%3:0;
  const root=cached('prop:'+kind+':'+v,()=>buildProp(kind,v)).clone();
  return kind==='windmill'?animateWindmill(root):root;
}
