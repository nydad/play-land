import { instance,pack } from './rig.js';
import { PAL as P } from './palette.js';
import { group,joint,oval,box,cyl,rod,hoop,profile,sweep,leaf,sides,TAU,bake,MAT } from './geo.js';
import { basket,burr,pinecone,flag,cutout,crown,stamp } from './details.js';
import { foundation,guard,stoneRing,mushroom } from './tower-details.js';
import { starJoints,STAR_UNITS } from './tower-stars.js';

// 3.4.0 the dandelion's pennant is the seed globe's cream, the scarecrow's its straw.
const colors={sling:P.scarf,cannon:P.ruby,fountain:P.sky,hive:P.honey,shroom:P.lilac,mirror:P.gold,trap:P.teal,dandelion:P.cream,scarecrow:P.straw};
function post(p,h,r=.22) {
  profile(p,P.wood,0,0,0,[[r*1.3,0],[r*1.37,.12],[r*1.15,.22],[r*.91,h*.8],[r,h]],10);
  cyl(p,P.heartwood,0,h-.036,0,r*1.08,r*1.05,.085,10);
}
function sling(ctx) {
  const {p,branch,swivel,level,parts,six}=ctx;
  const tall=branch==='A', rotor=branch==='B', h=tall?1.29:.76, top=six&&level===5;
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
    if(top){
      // 6.0.0 Lv5: a second, wider bow over the first and a longer bolt.
      sweep(head,P.ruby,[[0,.47,.60,.07,.06],[-.52,.50,.50,.066,.052],[-.90,.58,.16,.047,.036],[-1.0,.63,-.06,.035,.028]],7,[0,1,0]);
      sweep(head,P.ruby,[[0,.47,.60,.07,.06],[.52,.50,.50,.066,.052],[.90,.58,.16,.047,.036],[1.0,.63,-.06,.035,.028]],7,[0,1,0]);
      for(const s of sides) rod(head,P.cream,[s*1.0,.63,-.06],[0,.50,-.60],.017,.017,5);
      rod(head,P.brass,[0,.50,-.60],[0,.58,1.16],.05,.04);
      cyl(head,P.iron,0,.59,1.20,.0,.10,.22,6,MAT.metal).rotation.x=Math.PI/2;
    }
    rod(head,P.iron,[0,.56,-.40],[0,.60,.08],.094,.108,10,MAT.metal);
    stamp(head,P.sky,0,.604,.084,.081,.081);
    ctx.tip(0,.50,.85);
  } else {
    cyl(head,P.bark,0,.06,0,.19,.29,.21,10);
    const band=joint(head,'band');
    parts.band=band;
    // 6.0.0: two forks side by side at Lv2, three at Lv3; the rapid's wheel has three arms, and five at Lv5.
    const count=rotor?top?5:3:six?level:1;
    for(let i=0;i<count;i++){
      const local=group(head), elastic=group(band);
      if(six&&!rotor&&count>1){
        const x=(i-(count-1)/2), k=count===2?.84:.76;
        for(const g of [local,elastic]){g.position.set(x*(count===2?.56:.50),count===3&&i===1?.14:0,count===3&&i===1?-.10:0);g.rotation.z=-x*.30;g.scale.setScalar(k);}
      }
      if(rotor){
        local.position.y=elastic.position.y=.48;
        local.rotation.z=elastic.rotation.z=i*TAU/count;
        if(top) for(const g of [local,elastic]) g.scale.setScalar(.94);
      }
      const lift=rotor?.62:.98, spread=rotor?.30:.52;
      rod(local,P.wood,[0,0,0],[0,lift*.42,0],.115,.098);
      for(const s of sides){
        sweep(local,P.woodLight,[[0,lift*.28,0,.105,.102],[s*spread*.72,lift*.72,-.015,.093,.086],[s*spread,lift,.04,.079,.075]],8);
        cyl(local,level>=3?P.brass:P.straw,s*spread,lift-.045,.042,.091,.094,.12,9);
        rod(elastic,P.barkDark,[s*spread,lift-.037,.038],[s*.052,lift-.19,-.28],.031,.025,7);
      }
      oval(elastic,six&&level>=2?P.scarf:'#b76e4a',0,lift-.19,-.269,.099,.067,.081);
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
  const {p,branch,swivel,level,six}=ctx, mortar=branch==='A', burst=branch==='B', top=six&&level===5;
  post(p,.74,.42);
  if(six&&level>=2&&!mortar) for(const s of sides){
    // 6.0.0 from Lv2: a wheel on each side.
    const wheel=group(p,s*.56,.38,0);
    hoop(wheel,P.bark,0,0,0,.33,.055).rotation.set(0,0,Math.PI/2);
    for(let i=0;i<3;i++){const a=i*Math.PI/3;rod(wheel,P.woodLight,[0,.3*Math.cos(a),.3*Math.sin(a)],[0,-.3*Math.cos(a),-.3*Math.sin(a)],.028,.028,5);}
    oval(wheel,level>=3?P.brass:P.iron,s*.03,0,0,.07,.085,.085,8,5,MAT.metal);
  }
  if(mortar) stoneRing(p,0,.20,0,.64,.36);
  for(const s of sides) oval(p,P.barkDark,s*.31,.53,0,.112,.29,.265);
  const head=swivel(.88);
  // 6.0.0: a longer barrel at Lv2, two at Lv3; the mortar's bowl widens and the thorn bomb gets three barrels at Lv5.
  const tilt=mortar?.41:1.14, r=mortar?top?.60:.47:burst?top?.27:.343:six&&level===3?.26:.343, length=mortar?top?.88:.78:six&&level===2?1.10:six&&level===3?.96:.82;
  const places=top&&burst?[[-.33,0],[.33,0],[0,.36]]:six&&level===3?[[-.30,0],[.30,0]]:[[0,0]];
  for(const [bx,by] of places){
  const barrel=group(head,bx,by,0);
  barrel.rotation.x=tilt;
  profile(barrel,mortar?P.iron:P.wood,0,0,0,[[0,-.52],[r*.79,-.5],[r*1.08,-.30],[r,.18],[r*.84,length*.78],[r*1.04,length*.87],[r*1.04,length],[r*.72,length],[r*.70,length-.28],[0,length-.29]],14);
  cyl(barrel,'#39323b',0,length-.195,0,r*.745,r*.72,.025,14);
  for(const y of [-.34,.12]) cyl(barrel,level>=3?P.brass:P.barkDark,0,y,0,r*1.09,r*1.09,.082,14,MAT.metal);
  profile(barrel,level>=3?P.brass:P.barkDark,0,length-.11,0,[[r,.0],[r*1.09,0],[r*1.09,.13],[r*.73,.13],[r*.73,.06]],14,MAT.metal);
  if(burst) for(let i=0;i<12;i++){
    const a=i*TAU/12;
    rod(barrel,P.heartwood,[r*Math.cos(a),length-.13,r*Math.sin(a)],[(r+.16)*Math.cos(a),length+.057,(r+.16)*Math.sin(a)],.068,.005,5);
  }
  }
  if(top&&mortar){
    hoop(head,P.gold,0,.30,.12,.66,.05,MAT.metal).rotation.x=tilt;
    for(let i=0;i<3;i++) burr(p,.52-.14*i,.13+.02*i,.50+.1*(i%2),.155);
  }
  ctx.tip(0,length*Math.cos(tilt),length*Math.sin(tilt));
  basket(p,-.39,.035,.30,.22);
  burr(p,-.425,.291,.31,.14);
  guard(p,.39,.05,.255,.77);
}
function fountain(ctx){
  const {p,branch,swivel,level,six}=ctx, jet=branch==='B', top=six&&level===5;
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
    for(const x of top?[-.27,.27]:[0]){
      rod(h,P.brass,[x,.99,.18],[x*1.1,1.17,.80],top?.175:.205,top?.125:.145,12,MAT.metal);
      rod(h,P.iron,[x*1.1,1.17,.80],[x*1.1,1.19,.85],.09,.09,10);
    }
    if(top){
      // 6.0.0 Lv5: two nozzles and a glass of water on the barrel.
      profile(h,P.sky,0,1.27,-.05,[[.30,0],[.33,.10],[.30,.42],[.16,.54],[0,.56]],12,MAT.water);
      hoop(h,P.brass,0,1.30,-.05,.33,.04,MAT.metal);hoop(h,P.brass,0,1.70,-.05,.28,.03,MAT.metal);
    }
    ctx.tip(0,1.19,.87);
  } else if(branch==='A'){
    for(let i=0;i<(top?11:6);i++){
      const a=i*2.4,r=i===0?0:i<6?.37:.52,k=i===0?(top?2.05:1.61):i<6?.72+(i%3)*.18+(top?.22:0):.55+(i%2)*.16;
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
    if(six&&level>=2){
      // 6.0.0: a second bowl with the water running over its rim at Lv2, and three big jets at Lv3.
      profile(h,'#8fc0bb',0,.36,0,[[.10,0],[.46,.06],[.57,.15],[.53,.17],[.42,.10],[0,.09]],14);
      profile(h,P.sky,0,.47,0,[[0,0],[.48,0],[.50,.02],[0,.04]],14,MAT.water);
      for(let i=0;i<(level>=3?6:4);i++){const a=i*TAU/(level>=3?6:4)+.4;sweep(h,P.sky,[[.50*Math.cos(a),.50,.50*Math.sin(a),.05,.05],[.62*Math.cos(a),.40,.62*Math.sin(a),.045,.045],[.64*Math.cos(a),.10,.64*Math.sin(a),.03,.03]],6,undefined,MAT.water);}
    }
    if(six&&level>=3) for(let i=0;i<3;i++){
      const a=i*TAU/3+.5,c=Math.cos(a),n=Math.sin(a);
      sweep(h,P.sky,[[.05*c,1.0,.05*n,.07,.07],[.22*c,1.50,.22*n,.066,.066],[.44*c,1.56,.44*n,.058,.058],[.58*c,1.22,.58*n,.045,.045],[.60*c,.86,.60*n,.022,.022]],7,undefined,MAT.water);
    }
    ctx.tip(0,1.27,.10);
  }
}
function hive(ctx){
  const {p,branch,swivel,level,six}=ctx, queen=branch==='A', hornet=branch==='B', top=six&&level===5;
  sweep(p,P.bark,[[-.36,0,-.14,.192,.17],[-.42,.68,-.15,.148,.14],[-.39,1.35,-.12,.12,.115],[-.30,1.62,-.08,.107,.1],[.06,1.69,0,.085,.076],[.34,1.66,0,.039,.041]],9);
  leaf(p,P.leaf,-.36,1.46,-.10,.34,.106,.84);
  const g=swivel(.43);
  const shade=hornet?'#b65a3c':'#edaf47', dark=hornet?'#74463f':'#d28c39';
  rod(g,P.straw,[.06,1.05,0],[.06,1.27,0],.046,.044);
  if(six&&(level===2||level===3||top)) {
    // 6.0.0: a small hive on the other branch at Lv2, one more at Lv3; the queen's and the hornet's nest get a pair at Lv5.
    for(const [x,y,z,k] of level===2?[[.50,.66,.12,.62]]:level===3?[[.54,.72,.10,.66],[-.44,.55,.34,.60]]:[[.64,.86,-.10,.62],[-.52,.66,.36,.58]]){
      const g2=group(g,x,y,z); g2.scale.setScalar(k);
      rod(g2,P.straw,[0,.60,0],[0,1.0,0],.05,.05);
      for(let i=0;i<4;i++) oval(g2,i%2?dark:shade,0,.06+i*.17,0,[.22,.36,.35,.22][i],.19,[.21,.34,.33,.21][i],11,5);
      stamp(g2,'#794e37',0,.22,.335,.11,.12);stamp(g2,P.barkDark,0,.22,.352,.078,.088);
      if(hornet) for(let i=0;i<6;i++){const a=i*TAU/6;rod(g2,P.woodLight,[.28*Math.cos(a),.2+.16*(i%2),.28*Math.sin(a)],[.52*Math.cos(a),.1+.16*(i%2),.52*Math.sin(a)],.06,.006,5);}
    }
  }
  for(let i=0;i<5;i++){
    const r=[.24,.39,.48,.424,.29][i]*(queen?1.13:1)*(six&&!branch&&level===1?.9:1);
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
  const {p,branch,swivel,level,six}=ctx, top=six&&level===5;
  post(p,.31,.33);
  const h=swivel(.22);
  const k=branch==='A'?.62:.81*(six&&!branch?[1,.86,.90,.96][level]:1);
  mushroom(h,0,0,0,k,'#7b68b0','#bceaff',true);
  // 6.0.0: a child mushroom at Lv2, another at Lv3: as many as its jumps.
  if(six&&!branch&&level>=2) mushroom(h,.52,-.05,.30,.42,'#6b78b7',P.sky,true);
  if(six&&!branch&&level>=3) mushroom(h,-.55,-.05,.22,.50,'#9c74be',P.sky,true);
  for(const y of [.19,.31,.43]) hoop(h,P.brass,0,y,0,k*.30+.022,.043,MAT.metal);
  if(branch==='A'){
    for(const s of sides) mushroom(h,s*.44,.08,s*.12,.39,s<0?'#6b78b7':'#9c74be',P.sky,true);
    for(let i=0;i<(top?8:4);i++) oval(h,'#ccdbea',(i-(top?3.5:1.5))*(top?.165:.151),1.27+.12*Math.sin(i)+(top&&i>2&&i<6?.14:0),-.054,.22,.18,.184);
    if(top) for(const s of sides){
      const more=cutout(h,P.gold,[[-.09,.18],[.06,.18],[.005,.029],[.105,.029],[-.067,-.20],[-.013,-.026],[-.139,-.026]],.027,MAT.amber);
      more.position.set(.13+s*.40,1.08,.098);more.scale.setScalar(.85);
    }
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
    if(top){
      hoop(h,P.brass,0,1.34,0,.50,.045,MAT.metal);
      for(let i=0;i<4;i++){const a=i*TAU/4+.4;rod(h,P.brass,[.08*Math.cos(a),1.30,.08*Math.sin(a)],[.56*Math.cos(a),1.46,.56*Math.sin(a)],.04,.035,6);oval(h,P.sky,.58*Math.cos(a),1.53,.58*Math.sin(a),.115,.115,.115,9,6,MAT.spark);}
    }
  }
  ctx.tip(0,branch==='B'?1.66:1.32,0);
}
function mirror(ctx){
  const {p,branch,swivel,level,six}=ctx, top=six&&level===5;
  post(p,.77,.185);
  const h=swivel(.76);
  for(const s of sides) rod(h,P.woodLight,[s*.11,0,0],[s*.48,.57,0],.093,.074);
  const face=group(h,0,.68,.016);
  face.rotation.x=-.24;
  if(branch==='B'){
    const petals=top?9:5;
    for(let i=0;i<petals;i++){
      const petal=group(face);
      petal.rotation.z=i*TAU/petals;
      if(top) petal.scale.set(.86,1.26,1);
      const c=['#7ccacb','#f0a4a7','#ac99d1','#7bb5df','#f5d88e'][i%5];
      sweep(petal,c,[[0,.035,0,.071,.079],[0,.27,0,.185,.133],[0,.49,0,.156,.112],[0,.67,0,.012,.014]],5);
    }
    oval(face,P.cream,0,0,.14,.134,.136,.063,10,5,MAT.amber);
  } else {
    const r=branch==='A'?top?.74:.62:six?[0,.40,.52,.52][level]:.455;
    const ring=hoop(face,branch==='A'?P.brass:P.wood,0,0,0,r,.065,MAT.metal);
    ring.rotation.x=Math.PI/2;
    oval(face,branch==='A'?'#a4e0e0':'#a3ced5',0,0,0,r,r,.087,18,8);
    const glint=oval(face,P.white,-r*.29,r*.32,.069,r*.31,.028,.02,9,5,MAT.spark);
    glint.rotation.z=.68;
    if(six&&!branch&&level>=3) for(const s of sides){
      // 6.0.0 Lv3: a small mirror on each side throws its light in.
      const wing=group(face,s*.80,-.10,.12);wing.rotation.y=-s*.55;
      hoop(wing,P.brass,0,0,0,.24,.04,MAT.metal).rotation.x=Math.PI/2;
      oval(wing,'#a3ced5',0,0,0,.24,.24,.05,12,6);
      oval(wing,P.white,-.07,.08,.04,.07,.02,.012,7,4,MAT.spark).rotation.z=.68;
      rod(face,P.woodLight,[s*.48,-.16,0],[s*.66,-.14,.08],.05,.04);
    }
    if(top){
      // 6.0.0 Lv5: a second, smaller glass before the first.
      const lens=group(face,0,-.02,.42);
      hoop(lens,P.gold,0,0,0,.36,.05,MAT.metal).rotation.x=Math.PI/2;
      oval(lens,'#c9f3ee',0,0,0,.35,.35,.06,16,7);
      oval(lens,P.white,-.10,.12,.045,.10,.022,.016,8,5,MAT.spark).rotation.z=.68;
      for(const s of sides) rod(face,P.brass,[s*.62,-.28,.02],[s*.30,-.18,.42],.045,.04);
    }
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
  const {p,branch,swivel,level,parts,six}=ctx, flip=branch==='A', carpet=branch==='B', top=six&&level===5;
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
  // 6.0.0: the ready traps lie round the stump, two more at each level, a second arm from Lv3, a third (and for the flip its pair) at Lv5.
  if(six&&!branch) for(let i=0;i<level*2;i++){const a=i*TAU/6+.5;heap(p,.60*Math.cos(a),.05,.60*Math.sin(a),.13,leaves,4);hoop(p,coil,.60*Math.cos(a),.05,.60*Math.sin(a),.11,.02,MAT.metal);}
  if(top) for(let i=0;i<7;i++){const a=i*TAU/7+.3;heap(p,.66*Math.cos(a),.05,.66*Math.sin(a),.15,leaves,3);if(flip) hoop(p,P.iron,.66*Math.cos(a),.06,.66*Math.sin(a),.13,.026,MAT.metal);}
  if(carpet){
    parts.arm=catapult(h,'arm',-.26,cup);
    parts.arm2=catapult(h,'arm2',.26,P.mapleYellow);
    if(top) parts.arm3=catapult(h,'arm3',0,P.mapleRed);
  } else if((six&&level===3)||top){
    parts.arm=catapult(h,'arm',-.22,cup);
    parts.arm2=catapult(h,'arm2',.22,cup);
  } else parts.arm=catapult(h,'arm',0,cup);
  ctx.tip(0,.79,.36);
}
// 3.4.0 민들레 홀씨포 (owner: "초소 2종류 발굴해봐"): a seed globe on a curved stem in a mossy stump pot. The globe is a pale core with
// `count` radial pappus spokes, each tipped with a flared white tuft (a seed's umbrella), laid on a Fibonacci sphere so no two crowd.
// Every spoke and tuft of a globe is baked into the globe's own joint: a globe of 24-32 seeds is one mesh, the same draw cost as one
// part (docs/PERFORMANCE.md: the "instanced" spokes are one merged geometry). net: seednet's strands from each tip to its two nearest
// neighbours (1), and at Lv5 a net half wrapped round the globe (2). gold: every fourth tuft in fluff's warm gold.
const GOLDEN=Math.PI*(3-Math.sqrt(5));
function seedGlobe(parts,parent,name,x,y,z,r,count,{tuft=P.white,core=P.cream,gold=null,net=0}={}){
  const g=joint(parent,name,x,y,z);
  parts[name]=g;
  oval(g,core,0,0,0,r*.3,r*.3,r*.3,8,5);
  const dirs=[];
  for(let i=0;i<count;i++){
    const h=1-2*(i+.5)/count, w=Math.sqrt(1-h*h), a=i*GOLDEN;
    dirs.push([w*Math.cos(a),h,w*Math.sin(a)]);
  }
  const at=(d,k)=>[d[0]*r*k,d[1]*r*k,d[2]*r*k];
  dirs.forEach((d,i)=>{
    rod(g,P.cream,at(d,.26),at(d,.84),.012,.008,3);
    rod(g,gold&&i%4===1?gold:tuft,at(d,.82),at(d,1),.008,r*.25,5);
  });
  if(net){
    const strand=net>1?'#f0cf8a':'#e8b45a';
    dirs.forEach((d,i)=>{
      const near=dirs.map((o,j)=>[j,(o[0]-d[0])**2+(o[1]-d[1])**2+(o[2]-d[2])**2]).filter(([j])=>j>i).sort((a,b)=>a[1]-b[1]).slice(0,2);
      for(const [j] of near) rod(g,strand,at(d,.9),at(dirs[j],.9),.006,.006,3);
    });
  }
  if(net>1){
    // Lv5 홀씨 그물: the lower half of the globe wrapped in a pale net (three rings and six ribs), as if the seeds were caught in it.
    for(const k of [-.25,-.55,-.82]) hoop(g,P.heartwood,0,k*r*1.05,0,Math.sqrt(1-k*k)*r*1.05,.009);
    for(let i=0;i<6;i++){
      const a=i*TAU/6+.3, rib=[];
      for(let s=0;s<=4;s++){
        const v=-Math.PI/2+s*Math.PI/8, c=Math.cos(v)*r*1.05;
        rib.push([c*Math.cos(a),Math.sin(v)*r*1.05,c*Math.sin(a)]);
      }
      for(let s=0;s<4;s++) rod(g,P.heartwood,rib[s],rib[s+1],.009,.009,3);
    }
  }
  return g;
}
// A dandelion leaf: long, with the backward-pointing teeth that give it its name (dent de lion), lying out from the pot.
function toothLeaf(p,x,y,z,yaw,length){
  const pts=[[0,0]];
  for(let i=1;i<=5;i++) pts.push([.05+.02*i,length*(i/5.6)],[.025+.01*i,length*(i/5.6)+.05]);
  pts.push([0,length*1.06]);
  for(let i=5;i>=1;i--) pts.push([-.025-.01*i,length*(i/5.6)+.05],[-.05-.02*i,length*(i/5.6)]);
  const g=group(p,x,y,z);
  g.rotation.set(0,yaw,0);
  const blade=cutout(g,P.leaf,pts,.012);
  blade.rotation.x=1.25;
  rod(g,P.leafLight,[0,0,0],[0,.3*length,.95*length],.012,.006,4);
  return g;
}
// The stem: two or three green segments curving up; `bend` leans its top toward the globe.
function stalk(p,from,to,r,bend=[0,0,0]){
  const mid=[(from[0]+to[0])/2+bend[0],(from[1]+to[1])/2+bend[1],(from[2]+to[2])/2+bend[2]];
  return sweep(p,'#6f9a45',[[...from,r,r],[...mid,r*.93,r*.93],[...to,r*.86,r*.86]],6);
}
function dandelion(ctx){
  const {p,level,branch,parts,swivel}=ctx, fluff=branch==='A', seednet=branch==='B';
  // The mossy stump pot.
  profile(p,P.bark,0,0,0,[[.31,0],[.37,.05],[.35,.24],[.31,.30],[.27,.29],[0,.29]],10);
  hoop(p,P.heartwood,0,.29,0,.22,.022);
  oval(p,P.leaf,0,.3,0,.28,.06,.28,10,4);
  for(let i=0;i<4;i++){
    const a=i*1.7+.4;
    oval(p,i%2?P.leafLight:P.leaf,.26*Math.cos(a),.24,.26*Math.sin(a),.09,.06,.08,7,4);
  }
  if(level>=2) for(const s of sides) toothLeaf(p,s*.2,.3,.02,s*1.35,.5);
  if(fluff&&level===5) for(let i=0;i<12;i++){
    // Lv5 솜털 폭죽: a collar of yellow petals round the pot, the flower the globes came from.
    const a=i*TAU/12, petal=group(p,.33*Math.cos(a),.27,.33*Math.sin(a));
    petal.rotation.set(0,-a+Math.PI/2,0);
    oval(petal,i%2?P.mapleYellow:'#ffd84d',0,.02,.1,.06,.025,.13,7,4).rotation.x=-.35;
  }
  if(level===3&&!branch){
    // Lv3: a closed yellow bud on a short side stem, the next flower to come.
    stalk(p,[.16,.28,-.08],[.3,.72,-.14],.024,[.06,0,0]);
    oval(p,'#ffd84d',.3,.8,-.14,.065,.1,.065,8,5);
    for(const s of sides) leaf(p,P.leaf,.3+s*.03,.72,-.14,.13,.04,-s*.5);
  }
  // The stem sways with the wind from the pot up (the rig's 'stem' joint); the aim part above it turns to the target and nods.
  const stem=joint(p,'stem',0,.29,0);
  parts.stem=stem;
  stalk(stem,[0,0,0],[0,.48,0],.05,[.03,0,-.02]);
  const head=swivel(.77);
  stem.add(parts.head);
  parts.head.position.y=.48;
  const tufts=fluff?{tuft:'#fff4d2',core:P.gold,gold:'#ffd35c'}:seednet?{tuft:'#f6e3b5',core:P.cream,gold:'#e9a23b',net:level===5?2:1}:{};
  const twin=level>=3, triple=fluff;
  const r=fluff?.27:seednet?.32:level===1?.3:level===2?.36:.3;
  const count=fluff?26:seednet?24:level>=3?26:level===2?28:24, apart=r+.02;
  if(triple){
    for(const [name,x,y,z] of [['globe',0,.84,.14],['globe2',-.34,.46,.05],['globe3',.34,.46,.05]]){
      stalk(head,[0,0,0],[x,y-r*.8,z],.04,[x*.2,0,.05]);
      seedGlobe(parts,head,name,x,y,z,r,count,tufts);
    }
  } else if(twin){
    for(const [name,s] of [['globe',1],['globe2',-1]]){
      stalk(head,[0,0,0],[s*apart,.5-r*.8,.1],.04,[s*.05,0,.04]);
      seedGlobe(parts,head,name,s*apart,.5,.1,r,count,tufts);
    }
  } else {
    stalk(head,[0,0,0],[0,.58-r*.8,.14],.043,[0,0,.04]);
    seedGlobe(parts,head,'globe',0,.58,.14,r,count,tufts);
  }
  const top=parts.globe.position;
  ctx.tip(top.x,top.y,top.z);
}
// 3.4.0 짚 허수아비: a straw figure on a post with a crossbar, a patched shirt, a burlap sack head with a stitched face (two dark dot eyes and
// a smile of tiny boxes, no texture) and a floppy straw hat. The whole figure stands in the 'body' joint, pivoted at the post's foot, so
// it can topple backwards when it takes a leader's stop; 'armL' and 'armR' jerk up on a rattle and 'clappers' (two wooden clappers and a
// tin can on strings) swing from the crossbar. Lv1 is a small figure on a bare post, Lv2 adds the hat and shirt, Lv3 stands taller with
// the clappers. 큰 허수아비 (decoy): 1.35 times the size in a wide patched coat with a clapper set on each arm, and at Lv5 a cape and a
// faint second straw figure behind it (the 'twin' joint, 짚 분신's second charge). 풍경 허수아비 (chime): slimmer, holding a pole of
// 3 (Lv4) or 5 (Lv5) hanging chime tubes ('chimes', they swing on every rattle), with a small bell crown at Lv5.
const BURLAP='#c9a26b', SHIRT='#5f8fc4', COAT='#7d8f55';
// A bunch of straw ends sticking out of (x, y, z) along the axis `dir` (a unit axis: x or y), splayed `spread` round it.
function strawTufts(p,x,y,z,dir,n,len,spread=.5){
  const u=dir[0]?[0,1,0]:[1,0,0], v=[0,0,1];
  for(let i=0;i<n;i++){
    const a=i*TAU/n+.3, c=spread*Math.cos(a), s=spread*Math.sin(a);
    const d=[dir[0]+c*u[0]+s*v[0],dir[1]+c*u[1]+s*v[1],dir[2]+c*u[2]+s*v[2]], k=len/Math.hypot(...d);
    rod(p,i%2?P.straw:'#f2d08c',[x,y,z],[x+d[0]*k,y+d[1]*k,z+d[2]*k],.018,.006,3);
  }
}
function clapperSet(parts,parent,name,x,y){
  const g=joint(parent,name,x,y,0);
  parts[name]=g;
  for(const [dx,len,c] of [[-.06,.2,P.woodLight],[.06,.24,P.heartwood]]){
    rod(g,P.barkDark,[0,0,0],[dx,-len,0],.006,.006,3);
    box(g,c,dx,-len-.06,0,.07,.12,.025,.01);
  }
  rod(g,P.barkDark,[0,0,0],[0,-.3,.02],.006,.006,3);
  cyl(g,P.iron,0,-.35,.02,.045,.045,.09,8,MAT.metal);
  return g;
}
// The sack head and its face, centred at (0, y, 0) of `p`, facing +z.
function sackHead(p,y,hat,bells){
  oval(p,BURLAP,0,y,0,.19,.21,.18,10,6);
  hoop(p,P.barkDark,0,y-.17,0,.075,.02);
  for(const s of sides) stamp(p,P.eye,s*.068,y+.04,.172,.03,.032,s*.3,6);
  // The stitched smile: five tiny boxes along an arc, with a cross stitch at each end.
  for(let i=0;i<5;i++){
    const a=(i-2)*.28, st=box(p,P.barkDark,.11*Math.sin(a),y-.06+.045*(1-Math.cos(a))*2,.155+.02*Math.cos(a),.034,.009,.012);
    st.rotation.z=a*.9; st.rotation.y=a*.5;
  }
  for(const s of sides) box(p,P.barkDark,s*.135,y-.005,.135,.009,.04,.012).rotation.y=s*.6;
  stamp(p,P.cheek,0,y-.005,.183,.022,.018,0,5);
  if(hat){
    // The floppy straw hat: a wide brim tipped to one side, a low crown and a red band.
    const brim=cyl(p,'#e3b565',0,y+.17,0,.32,.34,.035,12);
    brim.rotation.set(.1,0,.14);
    profile(p,'#d9a95b',0,y+.17,0,[[.18,0],[.17,.13],[.12,.19],[0,.2]],10);
    hoop(p,P.ruby,0,y+.215,0,.17,.022);
    if(bells){
      // Lv5 풍경: a small crown of bells on the hat.
      for(let i=0;i<5;i++){
        const a=i*TAU/5, b=group(p,.14*Math.cos(a),y+.36,.14*Math.sin(a));
        profile(b,P.gold,0,0,0,[[0,.07],[.035,.06],[.05,0],[.045,-.01],[0,-.005]],7,MAT.metal);
      }
      hoop(p,P.gold,0,y+.38,0,.13,.018,MAT.metal);
    }
  } else strawTufts(p,0,y+.18,0,[0,1,0],5,.12,.9);
}
function scarecrow(ctx){
  const {p,level,branch,parts,swivel}=ctx, decoy=branch==='A', chime=branch==='B';
  // What stays when it falls: the stake hole and a little straw.
  oval(p,P.barkDark,0,.01,0,.13,.03,.13,8,3);
  for(let i=0;i<4;i++){
    const a=i*1.9+.5;
    rod(p,i%2?P.straw:'#f2d08c',[.2*Math.cos(a),.02,.2*Math.sin(a)],[.36*Math.cos(a+.4),.02,.36*Math.sin(a+.4)],.014,.01,3);
  }
  const yaw=swivel(0), body=joint(yaw,'body',0,0,0);
  parts.body=body;
  const fig=group(body);
  if(decoy) fig.scale.setScalar(1.35);
  else if(chime) fig.scale.set(.86,1,.86);
  const H=level===1?1.18:level===2?1.3:1.42, S=H-.32;
  rod(fig,P.wood,[0,-.02,0],[0,H-.12,0],.06,.05,7);
  rod(fig,P.woodLight,[-.62,S,0],[.62,S,0],.045,.045,6);
  // The straw body (a cone and a cylinder) with tufts at the hem and the neck.
  profile(fig,P.straw,0,0,0,[[.05,S-.6],[.17,S-.56],[.24,S-.36],[.22,S-.04],[.12,S+.07],[.05,S+.1]],10);
  strawTufts(fig,0,S-.56,0,[0,-1,0],8,.16,.9);
  strawTufts(fig,0,S+.08,0,[0,1,0],6,.1,.9);
  const dressed=level>=2, shirt=decoy?COAT:SHIRT;
  if(decoy){
    // The wide patched coat, flaring to the knee.
    profile(fig,COAT,0,0,0,[[.36,S-.8],[.33,S-.6],[.27,S-.3],[.26,S-.02],[.16,S+.06]],12);
    for(const [x,y,c] of [[.12,S-.22,'#c9845a'],[-.16,S-.5,'#d7b45f'],[.2,S-.62,'#8a6aa0']]) stamp(fig,c,x,y,.29+.06*(y<S-.4?1:0),.06,.055,x*1.2,4);
    for(let i=0;i<3;i++) stamp(fig,P.barkDark,0,S-.12-i*.16,.27,.022,.022,0,6);
  } else if(dressed){
    profile(fig,shirt,0,0,0,[[.19,S-.46],[.255,S-.38],[.245,S-.04],[.15,S+.06]],10);
    hoop(fig,'#3f6d9c',0,S-.3,0,.25,.016);
    stamp(fig,'#d9a95b',.1,S-.22,.25,.06,.055,.3,4);
    stamp(fig,'#c9845a',-.12,S-.34,.235,.05,.05,-.4,4);
  }
  sackHead(fig,H,dressed,chime&&level===5);
  // The arms: sleeves along the crossbar with straw sticking out of the cuffs.
  for(const [name,s] of [['armL',-1],['armR',1]]){
    const arm=joint(fig,name,s*.12,S,0);
    parts[name]=arm;
    rod(arm,dressed?shirt:P.straw,[0,0,0],[s*.46,0,0],.07,.06,7);
    strawTufts(arm,s*.46,0,0,[s,0,0],6,.12,.7);
    if(chime&&s>0){
      // The chime pole, held up in the right hand, with its tubes hanging from a short bar.
      rod(arm,P.wood,[s*.4,-.2,.06],[s*.5,.9,.06],.028,.024,6);
      rod(arm,P.woodLight,[s*.3,.82,.06],[s*.68,.82,.06],.02,.02,5);
      const tubes=joint(arm,'chimes',s*.49,.8,.06);
      parts.chimes=tubes;
      const n=level===5?5:3;
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*.07, len=.22+.05*((i*3)%n);
        rod(tubes,P.barkDark,[x,0,0],[x,-.06,0],.004,.004,3);
        rod(tubes,'#bfe3ee',[x,-.06,0],[x,-.06-len,0],.02,.02,6,MAT.metal);
      }
      oval(tubes,P.gold,0,-.2,0,.03,.012,.03,6,3,MAT.metal);
    }
  }
  if(level>=3&&!chime){
    clapperSet(parts,fig,'clappers',.5,S-.02);
    if(decoy) clapperSet(parts,fig,'clappers2',-.5,S-.02);
  }
  if(decoy&&level===5){
    // The cape behind it, and the faint second figure (짚 분신) standing back and to the side.
    const cape=cutout(fig,P.ruby,[[-.24,0],[.24,0],[.3,-.62],[0,-.7],[-.3,-.62]],.02);
    cape.position.set(0,S+.04,-.22); cape.rotation.x=.12;
    const twin=joint(yaw,'twin',.42,0,-.5);
    parts.twin=twin;
    const ghost=group(twin);
    ghost.scale.setScalar(1.05);
    rod(ghost,'#d8c7a0',[0,-.02,0],[0,1.3,0],.05,.04,6);
    rod(ghost,'#efe0bb',[-.5,1.1,0],[.5,1.1,0],.04,.04,5);
    profile(ghost,'#f3e2b8',0,0,0,[[.05,.5],[.16,.55],[.21,.75],[.19,1.05],[.1,1.15],[.04,1.18]],8);
    oval(ghost,'#f6ead0',0,1.42,0,.17,.19,.16,8,5);
    cyl(ghost,'#f3e2b8',0,1.59,0,.28,.3,.03,10);
  }
  ctx.tip(0,(decoy?1.35:1)*(H+.05),.25);
}
const builders={sling,cannon,fountain,hive,shroom,mirror,trap:snare,dandelion,scarecrow};
// six (6.0.0): a new run's model, whose every level and star shows (docs/V6.md section 12); without it 4.0.0's own, which old runs and the endless forest keep.
function buildTower(type,level,branch,rigidParts,six) {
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
  builders[type]({p,level,branch:level>3?branch:null,parts,swivel,tip,six});
  if(level===5){
    const h=type==='sling'&&branch==='A'?2.40:2.23;
    const standard=group(p,-.58,0,-.24);
    standard.scale.x=-.77;
    flag(standard,0,0,0,h,colors[type]);
    oval(p,P.gold,-.58,h,-.24,.063,.067,.064,7,4,MAT.amber);
    hoop(p,P.gold,0,.038,0,.59,.039,MAT.metal);
  }
  // 3.1.5 awakening (data/abilities.js): a Lv5 tower carries two hidden joints of gold trim, shown by the update's `awaken` tier (1:
  // 각성 the first ring, 2: 각성 II the second as well). Gold metal and amber gems only: the same materials as the rest of the
  // tower, so they cost no draw call and no new material, only a few triangles.
  if(level===5){
    const r=.83,first=joint(model,'awaken1',0,0,0),second=joint(model,'awaken2',0,0,0);
    hoop(first,P.gold,0,.07,0,r*1.2,.05,MAT.metal);
    for(let i=0;i<6;i++){
      const a=i*TAU/6+.26;
      oval(first,i%2?P.cream:P.gold,Math.cos(a)*r*1.2,.1,Math.sin(a)*r*1.2,.085,.075,.085,7,4,MAT.amber);
    }
    if(six) starJoints(model,type,branch,r,second);
    else hoop(second,P.gold,0,.09,0,r*1.5,.045,MAT.metal);
    if(!six) for(let i=0;i<8;i++){
      const a=i*TAU/8;
      oval(second,P.gold,Math.cos(a)*r*1.5,.12,Math.sin(a)*r*1.5,.07,.1,.07,7,4,MAT.amber);
    }
  }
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
  for(const name of ['awaken1','awaken2',...STAR_UNITS]){
    const trim=root.getObjectByName(name);
    if(trim){trim.visible=false;trim.scale.setScalar(0);}
  }
  return {root,parts};
}
// 3.4.0 how far a fallen scarecrow lies back (radians).
const FALL=80*Math.PI/180;
export function makeTower(type,level=1,branch=null,rigidParts=false,six=false) {
  const {root,parts}=instance(['tower',type,level,level>3?branch:'',rigidParts,...(six?['six']:[])].join(':'),()=>buildTower(type,level,branch,rigidParts,six));
  const p=root.getObjectByName('frame'),recoil=parts.head.getObjectByName('recoil'),rest=p.position.y;
  const lamps=[],trims=[root.getObjectByName('awaken1'),root.getObjectByName('awaken2')],units=STAR_UNITS.map(name=>root.getObjectByName(name)).filter(Boolean);
  recoil.traverse(o=>{if(/^lamp\d+$/.test(o.name)) lamps.push(o);});
  let clock=0;
  // 3.4.0 the dandelion's globes take turns (shots counts the releases: fireT drops back to 0 on each) and the stem winds up before a
  // shot by the last interval it measured (period); the scarecrow remembers when it went down (fallAt) or stood back up (riseAt).
  const globes=[parts.globe,parts.globe2,parts.globe3].filter(Boolean), stem=parts.stem??null, body=parts.body??null;
  const clappers=[parts.clappers,parts.clappers2].filter(Boolean);
  let lastFire=Infinity,lastShot=-9,period=0,shots=0,down=false,fallAt=-9,riseAt=-9,side=1;
  // The stem leans with the gust. Before a shot the head nods back for 0.12 s (once the interval between shots is known), then flicks forward
  // on the release and springs back; the globe that fired swells and settles (the twins and the three heads take turns).
  function dandelionPose(gust,fireT,active){
    stem.rotation.z=-.045*gust;
    stem.rotation.x=.015*Math.sin(clock*2+root.position.x);
    const toGo=period-fireT, windUp=active&&period>.3&&toGo>0&&toGo<.12 ? 1-toGo/.12 : 0;
    recoil.rotation.x=fireT<.6 ? .36*Math.exp(-fireT*10)*Math.cos(fireT*22) : -.2*windUp;
    const n=globes.length, swell=fireT<.3 ? Math.sin(fireT/.3*Math.PI)*.2 : 0;
    for(let i=0;i<n;i++) globes[i].scale.setScalar(i===(shots+n-1)%n ? 1+swell : 1);
  }
  // Standing: a slow sway; on a rattle the arms jerk up and the clappers (and chime tubes) swing. Taking a stop (straw > 0) it topples
  // backwards 80 degrees over 0.35 s (an ease-out), lies there, and springs back up in 0.4 s when straw returns to 0. 짚 분신's second
  // figure topples in its place when the awakening's charge takes a stop (twinT: seconds since), and is up again a second later.
  function scarecrowPose(gust,fireT,straw,twinT){
    // It falls back and to one side (which side by where it stands), so from the field camera it reads as lying down whichever way it
    // faced (straight back, a figure facing away from the camera fell towards it and looked only foreshortened: the 3.4.0 screenshots).
    if(straw>0&&!down){down=true;fallAt=clock;side=Math.sin(root.position.x*12.9898+root.position.z*78.233)>0?1:-1;}
    else if(!(straw>0)&&down){down=false;riseAt=clock;}
    const sway=.03*gust;
    let tilt;
    if(down) tilt=FALL*(1-(1-Math.min(1,(clock-fallAt)/.35))**3);
    else {
      const u=(clock-riseAt)/.4;
      tilt=u>=0&&u<1 ? FALL*Math.exp(-u*4.5)*Math.cos(u*Math.PI*1.25) : 0;
    }
    body.rotation.x=-.72*tilt+(tilt?0:.25*sway);
    body.rotation.z=.7*side*tilt+(tilt?0:sway);
    const jerk=!down&&fireT<.45 ? Math.sin(Math.min(1,fireT/.45)*Math.PI)*(1-fireT/.45*.5) : 0;
    if(parts.armL) parts.armL.rotation.z=-.65*jerk-.04-.02*gust;
    if(parts.armR) parts.armR.rotation.z=.65*jerk+.04+.02*gust;
    const ring=!down&&fireT<1.6 ? Math.exp(-fireT*2.6)*Math.sin(fireT*17) : 0;
    for(const c of clappers){c.rotation.x=.8*ring+.1*gust;c.rotation.z=.25*ring;}
    if(parts.chimes) parts.chimes.rotation.z=.55*ring+.07*gust;
    if(parts.twin){
      const u=twinT/1.2;
      parts.twin.rotation.x=u>=0&&u<1 ? -FALL*Math.sin(Math.min(1,u*3)*Math.PI/2)*(u<.7?1:1-(u-.7)/.3) : -.2*sway;
      parts.twin.rotation.z=sway*.8;
    }
  }
  return {root,parts,update(dt,{yaw=0,fireT=Infinity,active=false,stunned=0,disabled=0,heat=0,awaken=0,stars=0,t,straw=0,twinT=Infinity}={}){
    clock=t??clock+dt;
    if(fireT<lastFire){
      if(lastFire!==Infinity){ shots++; if(clock-lastShot<4) period=clock-lastShot; lastShot=clock; }
    }
    lastFire=fireT;
    // Gold trim by tier (0 none, 1 the first ring, 2 both); only Lv5 towers have the joints.
    for(let i=0;i<2;i++) if(trims[i]){
      const on=awaken>i;
      trims[i].visible=on;
      trims[i].scale.setScalar(on?1:0);
    }
    // 6.0.0: one of the branch's own things stands on the rim for each star bought, and 각성 II's crest turns over the tower.
    for(let i=0;i<units.length;i++){const on=stars>i;units[i].visible=on;units[i].scale.setScalar(on?1:0);}
    if(six&&trims[1]&&awaken>1){trims[1].rotation.y=clock*.9;trims[1].position.y=.06*Math.sin(clock*2.1);}
    const kick=Math.max(0,1-fireT/.20)**2;
    parts.head.rotation.y=yaw;
    // A buried tower leans and sinks into its mound. The icons over a stopped tower are the view's (view/disable-marks.js).
    p.rotation.z=disabled?.22:stunned?.055*Math.sin(clock*12):0;
    p.position.y=rest-(disabled?.14:0);
    recoil.position.z=type==='cannon'?-.14*kick:0;
    recoil.rotation.x=type==='cannon'?-.13*kick:0;
    recoil.rotation.z=(type==='hive'||type==='shroom')?Math.sin(clock*2.5)*.021+kick*.13:0;
    if(parts.band) parts.band.scale.z=1+kick*1.65;
    // v2.1 leaf trap: the arm rests cocked back over the basket and flicks forward as a trap is laid (fireT resets).
    for(const arm of [parts.arm,parts.arm2,parts.arm3]) if(arm) arm.rotation.x=-.45+1.25*kick;
    if(type==='fountain'||type==='mirror'||type==='shroom'){
      const pulse=1+kick*.065+(active?.02:0)*Math.sin(clock*6)+Math.min(4,heat)*.012;
      recoil.scale.setScalar(pulse);
    } else if(type==='trap') recoil.scale.setScalar(1+.015*Math.sin(clock*2));
    for(const lamp of lamps) lamp.scale.setScalar(1+kick*.07+Math.min(4,heat)*.012);
    // 3.4.0: the two new families sway with the shared wind (view/wind.js's gust, phased by where the tower stands, a small swing).
    if(stem||body){
      const phase=.51*root.position.x+.32*root.position.z, gust=Math.sin(clock*2.8-phase)+.38*Math.sin(clock*4.3+phase*1.7);
      if(stem) dandelionPose(gust,fireT,active);
      if(body) scarecrowPose(gust,fireT,straw,twinT);
    }
  }};
}
