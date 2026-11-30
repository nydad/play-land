import { instance,pack } from './rig.js';
import { PAL as P } from './palette.js';
import { group,joint,oval,box,cyl,rod,hoop,profile,sweep,leaf,sides,TAU,bake,MAT } from './geo.js';
import { basket,burr,pinecone,flag,cutout,crown,acorn,stamp } from './details.js';
import { foundation,guard,stoneRing,stripedAwning,mushroom,acornBasket } from './tower-details.js';

const colors={sling:P.scarf,cannon:P.ruby,fountain:P.sky,hive:P.honey,shroom:P.lilac,mirror:P.gold,trap:P.teal,tree:P.leaf};
function post(p,h,r=.22) {
  profile(p,P.wood,0,0,0,[[r*1.3,0],[r*1.37,.12],[r*1.15,.22],[r*.91,h*.8],[r,h]],10);
  cyl(p,P.heartwood,0,h-.036,0,r*1.08,r*1.05,.085,10);
}
function sling(ctx) {
  const {p,branch,swivel,level,parts}=ctx;
  const tall=branch==='A', rotor=branch==='B', h=tall?1.29:.76;
  if(tall){
    for(const s of sides) for(const z of [-.32,.32]) rod(p,P.wood,[s*.39,.015,z],[s*.32,h,z*.82],.081,.079);
    for(const s of sides) rod(p,P.woodLight,[s*.37,.23,.29],[-s*.34,h-.12,.29],.055,.056);
    box(p,P.bark,0,h,0,1.02,.15,.9,.06);
  } else post(p,h,.235);
  if(level>=3&&!tall){
    for(const y of [.22,.62]) cyl(p,P.iron,0,y,0,.263,.268,.084,10,MAT.metal);
  }
  const head=swivel(h);
  if(tall){
    box(head,P.barkDark,0,.275,.02,.23,.21,1.58,.07).rotation.x=-.09;
    rod(head,P.brass,[0,.39,-.34],[0,.51,.84],.047,.038);
    for(const s of sides){
      sweep(head,P.woodLight,[[0,.32,.48,.086,.066],[s*.35,.34,.43,.083,.058],[s*.62,.39,.18,.056,.045],[s*.70,.43,-.02,.041,.032]],7,[0,1,0]);
      rod(head,P.cream,[s*.70,.43,-.02],[0,.37,-.52],.017,.017,5);
    }
    rod(head,P.iron,[0,.56,-.40],[0,.60,.08],.094,.108,10,MAT.metal);
    stamp(head,P.sky,0,.604,.084,.081,.081);
    ctx.tip(0,.50,.85);
  } else {
    cyl(head,P.bark,0,.06,0,.19,.29,.21,10);
    const band=joint(head,'band');
    parts.band=band;
    const count=rotor?3:1;
    for(let i=0;i<count;i++){
      const local=group(head), elastic=group(band);
      if(rotor){
        local.position.y=elastic.position.y=.48;
        local.rotation.z=elastic.rotation.z=i*TAU/3;
      }
      const lift=rotor?.62:.98, spread=rotor?.30:.52;
      rod(local,P.wood,[0,0,0],[0,lift*.42,0],.115,.098);
      for(const s of sides){
        sweep(local,P.woodLight,[[0,lift*.28,0,.105,.102],[s*spread*.72,lift*.72,-.015,.093,.086],[s*spread,lift,.04,.079,.075]],8);
        cyl(local,level>=3?P.brass:P.straw,s*spread,lift-.045,.042,.091,.094,.12,9);
        rod(elastic,P.barkDark,[s*spread,lift-.037,.038],[s*.052,lift-.19,-.28],.031,.025,7);
      }
      oval(elastic,'#b76e4a',0,lift-.19,-.269,.099,.067,.081);
    }
    if(rotor) {
      rod(head,P.brass,[0,.47,-.24],[0,.47,.30],.16,.14,10);
      basket(head,0,.32,-.40,.30);
      pinecone(head,.02,.60,-.40,.15);
    }
    ctx.tip(0,rotor?.85:.86,.09);
  }
  basket(p,-.42,.04,.30,.23);
  pinecone(p,-.43,.29,.30,.129);
  guard(p,.39,.06,.22,level>=3?.85:.72);
}
function cannon(ctx) {
  const {p,branch,swivel,level}=ctx, mortar=branch==='A', burst=branch==='B';
  post(p,.74,.42);
  if(mortar) stoneRing(p,0,.20,0,.64,.36);
  for(const s of sides) oval(p,P.barkDark,s*.31,.53,0,.112,.29,.265);
  const head=swivel(.88);
  const barrel=group(head,0,0,0);
  barrel.rotation.x=mortar?.41:1.14;
  const r=mortar?.47:.343, length=mortar?.78:.82;
  profile(barrel,mortar?P.iron:P.wood,0,0,0,[[0,-.52],[r*.79,-.5],[r*1.08,-.30],[r,.18],[r*.84,length*.78],[r*1.04,length*.87],[r*1.04,length],[r*.72,length],[r*.70,length-.28],[0,length-.29]],14);
  cyl(barrel,'#39323b',0,length-.195,0,r*.745,r*.72,.025,14);
  for(const y of [-.34,.12]) cyl(barrel,level>=3?P.brass:P.barkDark,0,y,0,r*1.09,r*1.09,.082,14,MAT.metal);
  profile(barrel,level>=3?P.brass:P.barkDark,0,length-.11,0,[[r,.0],[r*1.09,0],[r*1.09,.13],[r*.73,.13],[r*.73,.06]],14,MAT.metal);
  if(burst) for(let i=0;i<12;i++){
    const a=i*TAU/12;
    rod(barrel,P.heartwood,[r*Math.cos(a),length-.13,r*Math.sin(a)],[(r+.16)*Math.cos(a),length+.057,(r+.16)*Math.sin(a)],.068,.005,5);
  }
  ctx.tip(0,length*Math.cos(barrel.rotation.x),length*Math.sin(barrel.rotation.x));
  basket(p,-.39,.035,.30,.22);
  burr(p,-.425,.291,.31,.14);
  guard(p,.39,.05,.255,.77);
}
function fountain(ctx){
  const {p,branch,swivel,level}=ctx, jet=branch==='B';
  if(level===1){
    profile(p,P.woodLight,0,0,0,[[.52,0],[.64,.03],[.71,.32],[.60,.32],[.55,.09]],12);
    hoop(p,P.bark,0,.09,0,.66,.029);
    hoop(p,P.straw,0,.27,0,.70,.026);
  } else stoneRing(p,0,0,0,.72,.33,10);
  profile(p,'#86dbea',0,.25,0,[[0,0],[.60,0],[.624,.024],[.55,.046],[0,.05]],16,MAT.water);
  oval(p,P.leaf,.39,.312,.22,.164,.026,.106);
  oval(p,'#f3b2bf',.42,.353,.215,.057,.039,.06);
  const h=swivel(.30);
  if(jet){
    profile(h,'#ad7857',0,0,0,[[.34,0],[.46,.12],[.50,.33],[.5,1.04],[.44,1.22],[.28,1.27],[0,1.27]],14);
    for(const y of [.20,.63,1.09]) hoop(h,P.iron,0,y,0,.494,.045,MAT.metal);
    rod(h,P.brass,[0,.99,.18],[0,1.17,.80],.205,.145,12,MAT.metal);
    rod(h,P.iron,[0,1.17,.80],[0,1.19,.85],.102,.101,10);
    ctx.tip(0,1.19,.87);
  } else if(branch==='A'){
    for(let i=0;i<6;i++){
      const a=i*2.4,r=i===0?0:.37,k=i===0?1.61:.72+(i%3)*.18;
      const crystal=group(h,Math.sin(a)*r,0,Math.cos(a)*r);
      crystal.rotation.set(.25*Math.cos(a)*r*2,0,-.25*Math.sin(a)*r*2);
      sweep(crystal,i%2?'#90cfe5':'#a6e3ea',[[0,0,0,.14,.13],[0,k*.23,0,.229,.198],[0,k*.79,0,.151,.136],[.043,k,0,.006,.006]],5);
      rod(crystal,P.white,[.145,k*.79,.015],[.044,k,.002],.018,.004,4,MAT.spark);
    }
    ctx.tip(0,1.45,0);
  } else {
    profile(h,'#78aaa7',0,0,0,[[.286,0],[.314,.12],[.162,.31],[.14,.52],[.388,.59],[.406,.70],[.128,.72],[.12,.85]],12);
    sweep(h,P.sky,[[0,.64,0,.121,.121],[0,.97,-.024,.11,.108],[0,1.19,.018,.09,.088],[0,1.29,.12,.071,.068],[0,1.19,.225,.05,.049],[0,1.02,.256,.026,.025]],9,undefined,MAT.water);
    oval(h,P.sky,0,.87,.262,.049,.083,.05,8,5);
    ctx.tip(0,1.27,.10);
  }
}
function hive(ctx){
  const {p,branch,swivel}=ctx, queen=branch==='A', hornet=branch==='B';
  sweep(p,P.bark,[[-.36,0,-.14,.192,.17],[-.42,.68,-.15,.148,.14],[-.39,1.35,-.12,.12,.115],[-.30,1.62,-.08,.107,.1],[.06,1.69,0,.085,.076],[.34,1.66,0,.039,.041]],9);
  leaf(p,P.leaf,-.36,1.46,-.10,.34,.106,.84);
  const g=swivel(.43);
  const shade=hornet?'#b65a3c':'#edaf47', dark=hornet?'#74463f':'#d28c39';
  rod(g,P.straw,[.06,1.05,0],[.06,1.27,0],.046,.044);
  for(let i=0;i<5;i++){
    const r=[.24,.39,.48,.424,.29][i]*(queen?1.13:1);
    oval(g,i%2?dark:shade,.06,.19+i*.184,0,r,.209,r*.95,14,6);
  }
  stamp(g,'#794e37',.073,.42,.375,.143,.154);
  stamp(g,P.barkDark,.073,.42,.398,.103,.116);
  if(queen){
    crown(g,.06,1.01,0,.318);
    for(const s of sides) {
      cyl(g,P.gold,s*.47,.33,0,.174,.183,.55,8);
      cyl(g,P.honey,s*.47,.73,0,.018,.235,.36,8);
    }
  }
  if(hornet) for(let i=0;i<12;i++){
    const a=i*2.4,y=.17+(i%4)*.18;
    rod(g,P.woodLight,[.06+.33*Math.cos(a),y, .33*Math.sin(a)],[.06+.59*Math.cos(a),y-.17,.59*Math.sin(a)],.068,.006,5);
  }
  ctx.tip(.07,.42,.49);
}
function shroom(ctx){
  const {p,branch,swivel}=ctx;
  post(p,.31,.33);
  const h=swivel(.22);
  const k=branch==='A'?.62:.81;
  mushroom(h,0,0,0,k,'#7b68b0','#bceaff',true);
  for(const y of [.19,.31,.43]) hoop(h,P.brass,0,y,0,k*.30+.022,.043,MAT.metal);
  if(branch==='A'){
    for(const s of sides) mushroom(h,s*.44,.08,s*.12,.39,s<0?'#6b78b7':'#9c74be',P.sky,true);
    for(let i=0;i<4;i++) oval(h,'#ccdbea',(i-1.5)*.151,1.27+.12*Math.sin(i),-.054,.22,.18,.184);
    const bolt=cutout(h,P.gold,[[-.09,.18],[.06,.18],[.005,.029],[.105,.029],[-.067,-.20],[-.013,-.026],[-.139,-.026]],.027,MAT.amber);
    bolt.position.set(.13,1.14,.098);
  } else if(branch==='B'){
    const coil=[];
    for(let i=0;i<44;i++){
      const a=i*TAU/13,r=.41+Math.sin(i/43*Math.PI)*.10;
      coil.push([r*Math.cos(a),.11+i*.035,r*Math.sin(a),.044,.044]);
    }
    sweep(h,'#cc8352',coil,6,[0,1,0],MAT.metal);
    hoop(h,P.brass,0,.93,0,.79,.048,MAT.metal);
    rod(h,P.brass,[0,1.19,0],[0,1.58,0],.085,.071);
    oval(h,P.sky,0,1.62,0,.19,.194,.19,12,7,MAT.spark);
  }
  ctx.tip(0,branch==='B'?1.66:1.32,0);
}
function mirror(ctx){
  const {p,branch,swivel}=ctx;
  post(p,.77,.185);
  const h=swivel(.76);
  for(const s of sides) rod(h,P.woodLight,[s*.11,0,0],[s*.48,.57,0],.093,.074);
  const face=group(h,0,.68,.016);
  face.rotation.x=-.24;
  if(branch==='B'){
    for(let i=0;i<5;i++){
      const petal=group(face);
      petal.rotation.z=i*TAU/5;
      const c=['#7ccacb','#f0a4a7','#ac99d1','#7bb5df','#f5d88e'][i];
      sweep(petal,c,[[0,.035,0,.071,.079],[0,.27,0,.185,.133],[0,.49,0,.156,.112],[0,.67,0,.012,.014]],5);
    }
    oval(face,P.cream,0,0,.14,.134,.136,.063,10,5,MAT.amber);
  } else {
    const r=branch==='A'?.62:.455;
    const ring=hoop(face,branch==='A'?P.brass:P.wood,0,0,0,r,.065,MAT.metal);
    ring.rotation.x=Math.PI/2;
    oval(face,branch==='A'?'#a4e0e0':'#a3ced5',0,0,0,r,r,.087,18,8);
    const glint=oval(face,P.white,-r*.29,r*.32,.069,r*.31,.028,.02,9,5,MAT.spark);
    glint.rotation.z=.68;
    if(branch==='A') rod(face,P.barkDark,[.31,-.48,0],[.54,-.78,-.02],.092,.123);
    else for(let i=0;i<10;i++){
      const a=i*TAU/10;
      rod(face,P.gold,[Math.cos(a)*r,Math.sin(a)*r,0],[Math.cos(a)*(r+.133),Math.sin(a)*(r+.133),0],.051,.009,5);
    }
  }
  ctx.tip(0,.68,.21);
}
// v2.1 leaf trap: a stump with a basket of maple leaves and a bent-branch catapult arm that flicks leaf-covered
// spring traps onto the road. The flip stands on a plank seesaw with an upturned beetle on the basket rim; the carpet
// has a wide, overflowing basket and two arms. (A fifth larger than first drawn: beside the other towers it read as a
// stray stump on a phone.)
function heap(p,x,y,z,r,colors,count=7){
  for(let i=0;i<count;i++){
    const a=i*2.4, d=r*Math.sqrt((i+.5)/count);
    const g=leaf(p,colors[i%colors.length],x+d*Math.cos(a),y+.024*(i%3),z+d*Math.sin(a),.24,.09);
    g.rotation.set(-1.05+.25*(i%2),a,0,'YXZ');
  }
}
function catapult(h,name,x,cup){
  const arm=joint(h,name,x,.19,.1);
  rod(arm,P.wood,[0,0,0],[0,.7,.31],.072,.054);
  oval(arm,P.woodLight,0,.72,.36,.156,.06,.156);
  oval(arm,cup,0,.79,.36,.108,.084,.108);
  return arm;
}
function snare(ctx){
  const {p,branch,swivel,level,parts}=ctx, flip=branch==='A', carpet=branch==='B';
  if(flip){
    // The seesaw: a plank tilted on a sideways log.
    cyl(p,P.bark,0,.14,0,.14,.14,.74,10).rotation.z=Math.PI/2;
    box(p,P.woodLight,0,.4,0,1.2,.11,.36,.036).rotation.z=.12;
  }
  post(p,.48,.3);
  const h=swivel(.5);
  const leaves=flip?['#a3402c',P.mapleRed,'#c75a2e']:carpet?[P.mapleYellow,P.mapleYellow,P.mapleOrange]:[P.mapleRed,P.mapleOrange,P.mapleYellow];
  if(carpet){
    basket(h,0,.07,-.24,.5);
    heap(h,0,.53,-.24,.36,leaves,10);
  } else {
    basket(h,0,.07,-.29,.36);
    heap(h,0,.36,-.29,.24,leaves);
  }
  if(flip){
    // A small belly-up beetle on the basket rim, legs in the air.
    oval(h,'#5b3a6e',.31,.43,-.29,.11,.06,.13);
    for(const s of sides) for(const z of [-.05,.05]) rod(h,P.barkDark,[.31+s*.06,.47,-.29+z],[.31+s*.11,.56,-.29+z*1.6],.014,.01,4);
  }
  const coil=flip?P.iron:P.brass;
  if(level>=2) for(const y of [.19,.25]) hoop(h,flip?P.iron:P.straw,0,y,.1,.13,.034);
  if(level>=3) for(let i=0;i<3;i++) hoop(h,coil,0,.1+i*.06,-.02,.11,.026,MAT.metal);
  const cup=flip?'#a3402c':P.mapleOrange;
  if(carpet){
    parts.arm=catapult(h,'arm',-.26,cup);
    parts.arm2=catapult(h,'arm2',.26,P.mapleYellow);
  } else parts.arm=catapult(h,'arm',0,cup);
  ctx.tip(0,.79,.36);
}
function tree(ctx){
  const {p,branch,swivel,level}=ctx, golden=branch==='A', market=branch==='B';
  const count=[0,3,4,6,7,7][level],h=swivel(.02);
  sweep(h,P.bark,[[0,0,0,.213,.196],[-.068,.35,0,.194,.161],[-.095,.72,-.025,.145,.137],[.031,1.11,-.035,.133,.128],[.09,1.41,-.048,.06,.067]],9);
  for(let i=0;i<count;i++){
    const a=i*2.4, r=i===0?0:.37, x=Math.cos(a)*r,z=Math.sin(a)*r;
    const y=(i===0?1.48:1.21+Math.sin(i*1.9)*.19)+(level-1)*.038;
    rod(h,P.bark,[-.064,.66,0],[x,y,z],.116,.071);
    const palette=golden?['#efb842','#f8d35c','#e9a944']:[P.leaf,'#87ad54','#a1b95c'];
    oval(h,palette[i%3],x,y,z,.354+(level-1)*.026,.32+(i%2)*.05,.354,10,6);
    if(level>=2) {
      const fruitX=x*1.24,fruitZ=z*1.26+.11;
      rod(h,P.bark,[x,y-.18,z],[fruitX,y-.31,fruitZ],.027,.021,5);
      acorn(h,fruitX,y-.397,fruitZ,.124,golden).rotation.z=Math.sin(a)*.32;
    }
  }
  if(golden) for(let i=0;i<5;i++){
    const a=i*2.4;
    oval(h,P.gold,.47*Math.cos(a),1.27+.14*Math.sin(a),.47*Math.sin(a),.062,.081,.065,8,4,MAT.amber);
  }
  if(market){
    for(const s of sides) rod(p,P.wood,[s*.425,.035,.49],[s*.425,.96,.49],.05,.047);
    stripedAwning(p,0,.94,.50,1.07,.46,P.teal);
    box(p,P.woodLight,0,.27,.51,1.0,.117,.36,.03);
    for(const s of sides) acornBasket(p,s*.237,.32,.52,.164);
  }
  ctx.tip(0,1.35,0);
}
const builders={sling,cannon,fountain,hive,shroom,mirror,trap:snare,tree};
function buildTower(type,level,branch,rigidParts) {
  if(!Object.hasOwn(builders,type)) throw new RangeError('Unknown tower '+type);
  const root=group(),parts={},model=joint(root,'model');
  model.scale.setScalar([0,.90,1,1.10,1.15,1.25][level]);
  const deck=foundation(model,level,colors[type]);
  const p=joint(model,'frame',0,deck,0);
  let recoil;
  function swivel(y) {
    parts.head=joint(p,'head',0,y,0);
    recoil=joint(parts.head,'recoil');
    return recoil;
  }
  function tip(x,y,z){parts.muzzle=joint(recoil,'muzzle',x,y,z);}
  builders[type]({p,level,branch:level>3?branch:null,parts,swivel,tip});
  if(level===5){
    const h=type==='sling'&&branch==='A'?2.40:2.23;
    const standard=group(p,-.58,0,-.24);
    standard.scale.x=-.77;
    flag(standard,0,0,0,h,colors[type]);
    oval(p,P.gold,-.58,h,-.24,.063,.067,.064,7,4,MAT.amber);
    hoop(p,P.gold,0,.038,0,.59,.039,MAT.metal);
  }
  const stars=joint(model,'stars',0,deck+1.85,0);
  for(let i=0;i<3;i++){
    const pts=Array.from({length:10},(_,j)=>{
      const a=j*TAU/10+Math.PI/2,r=j%2?.042:.093;
      return [r*Math.cos(a),r*Math.sin(a)];
    });
    const star=cutout(stars,P.gold,pts,.022,MAT.amber);
    star.position.set(.42*Math.cos(i*TAU/3),0,.42*Math.sin(i*TAU/3));
  }
  stars.visible=false;
  bake(root,true);
  const lights=[];
  recoil.traverse(o=>{
    if(o.material===MAT.amber||o.material===MAT.spark){
      // The view batches identical materials. Animate each lamp's mesh locally.
      o.geometry.computeBoundingBox();
      o.geometry.boundingBox.getCenter(o.position);
      o.geometry.translate(-o.position.x,-o.position.y,-o.position.z);
      lights.push(o);
    }
  });
  lights.forEach((mesh,i)=>{
    const lamp=joint(mesh.parent,'lamp'+i,...mesh.position.toArray());
    lamp.add(mesh);mesh.position.set(0,0,0);
  });
  pack(root,[parts.head],rigidParts);
  stars.scale.setScalar(0);
  return {root,parts};
}
export function makeTower(type,level=1,branch=null,rigidParts=false) {
  const {root,parts}=instance(['tower',type,level,level>3?branch:'',rigidParts].join(':'),()=>buildTower(type,level,branch,rigidParts));
  const p=root.getObjectByName('frame'),recoil=parts.head.getObjectByName('recoil'),stars=root.getObjectByName('stars');
  const lamps=[];
  recoil.traverse(o=>{if(/^lamp\d+$/.test(o.name)) lamps.push(o);});
  let clock=0;
  return {root,parts,update(dt,{yaw=0,fireT=Infinity,active=false,stunned=0,disabled=0,heat=0,t}={}){
    clock=t??clock+dt;
    const kick=Math.max(0,1-fireT/.20)**2;
    parts.head.rotation.y=yaw;
    p.rotation.z=disabled?.22:stunned?.055*Math.sin(clock*12):0;
    stars.visible=!!stunned;
    stars.scale.setScalar(stunned?1:0);
    if(stunned) stars.rotation.y=clock*3;
    recoil.position.z=type==='cannon'?-.14*kick:0;
    recoil.rotation.x=type==='cannon'?-.13*kick:0;
    recoil.rotation.z=(type==='tree'||type==='hive'||type==='shroom')?Math.sin(clock*2.5)*.021+kick*.13:0;
    if(parts.band) parts.band.scale.z=1+kick*1.65;
    // v2.1 leaf trap: the arm rests cocked back over the basket and flicks forward as a trap is laid (fireT resets).
    for(const arm of [parts.arm,parts.arm2]) if(arm) arm.rotation.x=-.45+1.25*kick;
    if(type==='fountain'||type==='mirror'||type==='shroom'){
      const pulse=1+kick*.065+(active?.02:0)*Math.sin(clock*6)+Math.min(4,heat)*.012;
      recoil.scale.setScalar(pulse);
    } else if(type==='trap') recoil.scale.setScalar(1+.015*Math.sin(clock*2));
    for(const lamp of lamps) lamp.scale.setScalar(1+kick*.07+Math.min(4,heat)*.012);
  }};
}
