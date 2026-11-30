import { cached,pack } from './rig.js';
import { PAL as P } from './palette.js';
import { group,joint,oval,cyl,rod,profile,hoop,sweep,box,leaf,sides,TAU,bake,seatOnGround,MAT } from './geo.js';
import { cutout,acorn,flag,stamp } from './details.js';
import { windowRound,doorway } from './village.js';
import { stoneRing,mushroom,stripedAwning } from './tower-details.js';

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
    const pennant=cutout(p,[P.ruby,P.gold,P.scarf,P.cream,P.teal][i%5],[[-.14,0],[.14,0],[.025,-.28]],.018);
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
function burrow(p) {
  const mound=group(p,0,0,-.24);
  oval(mound,'#977458',0,.36,0,1.24,.74,.78,12,6);
  const opening=group(p,0,.043,.35);
  oval(opening,P.barkDark,0,.30,0,.764,.54,.20);
  oval(opening,'#453b40',0,.255,.105,.651,.462,.126);
  for(const s of sides){
    sweep(p,P.bark,[[s*1.05,.025,.75,.224,.152],[s*.81,.24,.55,.205,.17],[s*.76,.61,.39,.17,.151],[s*.53,.86,.26,.151,.133],[s*.13,.97,.16,.087,.079]],8);
    leaf(p,P.leaf,s*.87,.35,.205,.47,.145,-s*.67);
  }
  oval(p,P.pathDark,0,.037,.64,.68,.041,.41,12,4);
}
function grownBurrow(p) {
  burrow(p);
  // Uneven clods with exposed seams form a broken lip around each entrance.
  for (let i=0;i<11;i++) {
    const angle=TAU*i/11, x=.87*Math.sin(angle), z=.61+.49*Math.cos(angle);
    const clod=oval(p,i%3===0 ? P.pathDark : '#b38157',x,.05,z,.21,.09+(i%3)*.02,.11,5,3);
    clod.rotation.y=angle;
  }
}
function bridge(p,foot) {
  const w=foot?.94:3,half=2.50,h=x=>.23+.17*(1-(x/half)**2);
  if(foot) {
    const trunk=group(p,0,.35,0);
    trunk.rotation.z=-Math.PI/2;
    cyl(trunk,P.bark,0,0,0,.36,.36,half*2,12);
    for(const s of sides){
      cyl(trunk,P.heartwood,0,s*half,0,.338,.338,.012,12);
      hoop(trunk,P.woodLight,0,s*(half+.009),0,.215,.018);
    }
    box(p,P.woodLight,0,.59,0,4.96,.14,.67,.055);
    for(let i=-4;i<=4;i++) box(p,P.wood,i*.49,.664,0,.026,.009,.37,.003);
  } else {
    for(const s of sides) rod(p,P.bark,[-half,.16,s*w*.37],[half,.16,s*w*.37],.147,.134,9);
    for(let i=0;i<15;i++){
      const x=(i-7)*.335;
      const plank=box(p,i%3===0?P.woodLight:'#c89767',x,h(x),0,.322,.165,w,.044);
      plank.rotation.z=-.054*x;
    }
  }
  for(const s of foot?[1]:sides){
    for(let i=0;i<4;i++){
      const x=-2.34+i*1.56,z=s*w*(foot?.36:.464),base=foot?.54:h(x);
      rod(p,P.bark,[x,base-.23,z],[x,base+.82,z],.087,.068,8);
      cyl(p,P.straw,x,base+.66,z,.087,.087,.115,8);
      if(i===3)continue;
      const end=foot?.54:h(x+1.56);
      if(foot) sweep(p,P.straw,[[x,base+.72,z,.033,.033],[x+.78,base+.54,z,.034,.034],[x+1.56,end+.72,z,.033,.033]],6,[0,0,1]);
      else rod(p,P.woodLight,[x,base+.71,z],[x+1.56,end+.71,z],.069,.066);
    }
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
  flag(p,1.55,2.48,-.84,.62,P.gold);
  box(p,P.woodLight,0,.096,1.22,1.77,.19,.48,.047);
}
function buildProp(kind,v) {
  const p=group();
  if(Object.hasOwn(mapleColors,kind)) maple(p,v,kind);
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
    case 'bridge': bridge(p,false);break;
    case 'footbridge': bridge(p,true);break;
    case 'stage': stage(p);break;
    case 'cloudPuff':
      for(let i=0;i<5;i++) oval(p,i%2?'#faf4e5':'#fffaf2',(i-2)*.23,.19+.10*Math.sin(i),Math.cos(i)*.098,.35,.19+.088*Math.sin(i*.8),.26,10,6);
      break;
    default: throw new RangeError('Unknown village prop '+kind);
  }
  return pack(seatOnGround(bake(p)));
}
const varied=new Set([...Object.keys(mapleColors),'pine','bush','rock','mushroom','bigMushroom','leafPile','hut','flowers','stump']);
export function makeProp(kind,variant=0) {
  const v=varied.has(kind)?((Math.floor(variant)%3)+3)%3:0;
  const root=cached('prop:'+kind+':'+v,()=>buildProp(kind,v)).clone();
  return kind==='windmill'?animateWindmill(root):root;
}
