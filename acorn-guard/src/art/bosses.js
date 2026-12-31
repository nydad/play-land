import { instance,pack } from './rig.js';
import { PAL as P } from './palette.js';
import { group,joint,oval,rod,cyl,profile,hoop,sweep,sides,TAU,bake,MAT } from './geo.js';
import { ear,stamp,cutout,crown,sack,acorn } from './details.js';
import { crowWing,horn } from './enemies.js';

// 5.0.0 a leader's one accent: two ember eyes burning in dark sockets under a heavy brow (they glow by the enamel's own emission, no light and no draw).
function ember(head,x,y,z,r,gleam=true,angle=.3) {
  for(const s of sides){
    const eye=group(head,s*x,y,z);
    eye.rotation.set(0,s*angle,s*.30);
    oval(eye,'#1d1519',0,0,0,r*1.15,r*.86,r*.42,10,6);
    oval(eye,'#ff6a26',-s*r*.06,-r*.08,r*.30,r*.66,r*.36,r*.24,8,5,MAT.litNut);
    oval(eye,'#2b1e22',0,r*.66,r*.22,r*1.42,r*.40,r*.44,8,5);
  }
}
// ... and a broken outline: a ridge of uneven, snapped spikes along the back, each [y, z, length, lean back, sideways].
function ridge(body,color,spikes,width=.13) {
  for(const [y,z,h,lean,side=0] of spikes){
    const spike=group(body,side*.5,y,z);
    spike.rotation.set(-lean,0,-side*.9);
    cutout(spike,color,[[-width,0],[width,0],[width*.62,h*.55],[width*.16,h],[-width*.05,h*.72],[-width*.55,h*.62]],width*.62);
  }
}
function legs(body,parts,x,y,zs,r,c,paw) {
  zs.forEach((z,index)=>{
    for(const s of sides){
      const name=(index===0?'leg':'hind')+(s<0?'R':'L');
      const leg=joint(body,name,s*x,y,z);
      oval(leg,c,0,-y*.36,0,r,y*.61,r*1.13);
      oval(leg,paw,0,-y*.78,r*.25,r*1.04,y*.22,r*1.33);
      parts[name]=leg;
    }
  });
}
function jaw(head,parts,y,z,w) {
  const mouth=joint(head,'jaw',0,y,z);
  oval(mouth,'#623e41',0,-.045,.14,w,.115,.246);
  oval(mouth,'#ed9396',0,.018,.224,w*.66,.054,.165);
  parts.jaw=mouth;
}
function boar(body,parts) {
  const fur='#7c4e3c';
  ridge(body,'#3a2a2c',[[1.72,.42,.50,.35],[1.86,.12,.62,.5,.12],[1.80,-.18,.36,.6,-.14],[1.78,-.44,.58,.75,.08],[1.58,-.76,.34,.9,-.1]],.19);
  oval(body,fur,0,1.08,-.155,.81,.77,1.12,16,10);
  const head=joint(body,'head',0,1.38,.60);
  oval(head,fur,0,.041,.175,.678,.617,.557,16,10);
  const neck=group(body,0,1.37,.445);
  neck.rotation.x=.32;
  oval(neck,'#7d2a2c',0,0,0,.738,.65,.24,14,8);
  const bib=cutout(neck,'#8f3331',[[-.55,.18],[.51,.13],[.35,-.4],[.03,-.71],[-.37,-.41]],.145);
  bib.position.set(0,-.195,.35);
  for(const s of sides){
    ear(head,s*.435,.39,.04,.25,fur).rotation.z=-s*.74;
    sweep(head,P.cream,[[s*.32,-.23,.48,.12,.115],[s*.46,-.15,.57,.116,.108],[s*.52,.015,.59,.077,.071],[s*.51,.19,.574,.013,.01]],9);
    const brow=oval(head,'#754839',s*.286,.238,.608,.145,.045,.052);
    brow.rotation.z=s*.19;
  }
  ember(head,.259,.137,.643,.099);
  jaw(head,parts,-.233,.41,.28);
  oval(head,'#d39580',0,-.102,.644,.326,.217,.216);
  for(const s of sides) stamp(head,'#81524d',s*.126,-.074,.841,.061,.089,s*.21);
  for(let i=0;i<6;i++){
    const h=1.72+.31*Math.sin((i+.6)*.45);
    sweep(body,'#624239',[[0,h-.26,.49-i*.25,.245,.18],[0,h+.04,.45-i*.25,.19,.14],[.016,h+.29,.27-i*.25,.018,.012]],8);
  }
  legs(body,parts,.47,.69,[.52,-.73],.228,fur,'#64453c');
  sweep(body,P.barkDark,[[0,1.04,-1,.064,.056],[.01,1.26,-1.27,.077,.069],[.14,1.39,-1.35,.085,.075],[.22,1.34,-1.30,.045,.039]],7);
  parts.head=head;
}
function moleking(body,parts) {
  const fur='#544a5a';
  ridge(body,'#2f2936',[[1.70,-.52,.44,.8],[1.36,-.70,.52,1.0,.14],[1.02,-.74,.36,1.2,-.12]],.17);
  oval(body,fur,0,1.08,-.12,.82,.93,.66,16,10);
  oval(body,'#aa9291',0,.98,.403,.60,.62,.28);
  const head=joint(body,'head',0,1.78,.054);
  oval(head,fur,0,-.02,.026,.70,.574,.54,16,9);
  oval(head,'#baa1a3',0,-.208,.441,.402,.26,.242);
  oval(head,P.cheek,0,-.14,.643,.202,.14,.125);
  ember(head,.273,.036,.504,.087);
  const hat=group(head,0,.223,-.014);
  profile(hat,'#e3a850',0,0,0,[[0,-.055],[.66,-.055],[.717,-.017],[.714,.056],[.611,.087],[.593,.21],[.49,.353],[.266,.417],[0,.426]],16,MAT.metal);
  cyl(hat,P.barkDark,0,.11,0,.613,.65,.096,16);
  rod(hat,P.iron,[0,.178,.477],[0,.21,.746],.195,.19,12,MAT.metal);
  oval(hat,P.cream,0,.213,.75,.155,.151,.041,12,6,MAT.amber);
  crown(hat,-.171,.38,-.035,.248).rotation.z=.16;
  for(const s of sides){
    const arm=joint(body,'arm'+(s<0?'R':'L'),s*.57,1.48,.03);
    oval(arm,fur,s*.113,-.194,.14,.265,.30,.258);
    oval(arm,'#e2a2a5',s*.162,-.361,.32,.29,.231,.282);
    for(let i=0;i<3;i++) sweep(arm,P.cream,[[s*(.005+i*.154),-.397,.42,.091,.091],[s*(.02+i*.155),-.48,.573,.078,.076],[s*(.038+i*.15),-.58,.68-.035*i,.008,.009]],7);
    parts[arm.name]=arm;
  }
  legs(body,parts,.365,.52,[.04],.237,fur,P.wood);
  parts.head=head;
}
function crowking(body,parts) {
  const navy='#2f3450';
  ridge(body,'#1f2237',[[1.72,-.40,.50,1.0,.2],[1.70,-.42,.36,1.0,-.24],[1.40,-.62,.60,1.25]],.16);
  oval(body,navy,0,1.24,-.064,.67,.791,.72,14,9);
  const cape=profile(body,'#70519b',0,.58,-.18,[[.71,0],[.81,.16],[.658,.64],[.493,1.12],[.44,1.19]],16);
  cape.scale.z=1.01;
  cape.rotation.x=-.25;
  hoop(body,P.cream,0,1.65,.03,.482,.082);
  oval(body,P.gold,0,1.59,.55,.12,.14,.069);
  const head=joint(body,'head',0,1.999,.20);
  oval(head,navy,0,.008,0,.58,.516,.524,14,9);
  for(const s of sides){
    stamp(head,P.cream,s*.255,.079,.453,.145,.151,s*.48);
  }
  ember(head,.25,.087,.481,.086);
  sweep(head,P.honey,[[0,-.044,.376,.239,.119],[0,-.049,.58,.235,.128],[0,-.111,.816,.108,.079],[0,-.18,.91,.012,.014]],9);
  crown(head,0,.458,-.022,.34).rotation.z=-.096;
  for(const s of sides){
    const wing=joint(body,'wing'+(s<0?'R':'L'),s*.44,1.56,-.058);
    const feather=crowWing(wing,s);
    feather.scale.multiplyScalar(1.81);
    parts[wing.name]=wing;
    const tail=oval(body,'#464860',s*.16,.815,-.666,.235,.098,.61);
    tail.rotation.y=s*.30;
  }
  legs(body,parts,.254,.61,[.05],.11,P.brass,P.honey);
  const bag=sack(body,-.49,.33,.29,.435);
  bag.rotation.z=.28;
  acorn(bag,.1,1.73,.01,.29);
  sweep(body,P.straw,[[-.62,1.00,.68,.051,.05],[-.46,1.43,.65,.052,.052],[.12,1.68,.52,.052,.049],[.36,1.66,.30,.051,.053]],6);
  parts.head=head;
}
function kingbeetle(body,parts) {
  body.scale.setScalar(1.23);
  const wings=joint(body,'wings');
  wings.visible=false;
  oval(body,'#445367',0,.90,-.17,.70,.576,1.01,16,9);
  for(const s of sides){
    const wing=joint(wings,'wing'+(s<0?'R':'L'),s*.36,1.05,-.05);
    const sail=group(wing,s*.67,.02,-.195);
    sail.rotation.y=s*.28;
    oval(sail,'#b4dfe1',0,0,0,.87,.071,.345,16,8);
    for(const z of [-.20,0,.20]){
      sweep(sail,'#71abb4',[[-s*.70,.051,0,.018,.015],[-s*.16,.076,z*.42,.019,.015],[s*.34,.067,z*.81,.017,.012],[s*.68,.031,z*.80,.010,.008]],5,[0,0,1]);
    }
    wing.visible=false;
    parts[wing.name]=wing;
  }
  for(let i=0;i<3;i++){
    const plate=joint(body,'shell'+(i+1),0,1.00,-.76+i*.53);
    const width=[.63,.76,.67][i];
    for(const s of sides){
      const shell=oval(plate,['#4c5882','#526795','#586c99'][i],s*width*.41,.13,0,width*.60,.48,.45,14,7,MAT.metal);
      shell.rotation.z=-s*.19;
      const seam=oval(plate,'#95a5c4',s*.30,.569,.02,.032,.022,.231);
      seam.rotation.z=-s*.28;
    }
    // Raised gold piping outlines each transverse armor plate from above.
    const rim=[];
    for(let j=0;j<=16;j++){
      const a=j*Math.PI/16;
      rim.push([width*.97*Math.cos(a),.14+.46*Math.sin(a),.24+.085*Math.sin(a),.043,.035]);
    }
    sweep(plate,P.gold,rim,7,[0,0,1],MAT.metal);
    for(const s of sides) oval(plate,P.honey,s*width*.76,.39,.23,.061,.056,.055,8,5,MAT.metal);
    parts[plate.name]=plate;
  }
  const head=joint(body,'head',0,1.02,.68);
  oval(head,'#374563',0,0,.036,.54,.416,.414);
  const crest=horn(head,0,.075,.26,2.33);
  crest.scale.x*=.63;
  crown(head,0,1.04,1.34,.205).rotation.x=-.12;
  for(const s of sides) stamp(head,P.cream,s*.355,.135,.344,.126,.134,s*.72);
  ember(head,.363,.14,.373,.078);
  for(let i=0;i<3;i++) for(const s of sides){
    const limb=joint(body,'foot'+i+(s<0?'R':'L'),s*.50,.79,.43-i*.48);
    sweep(limb,'#394158',[[0,0,0,.113,.105],[s*.28,-.14,-.073,.119,.109],[s*.49,-.67,.02,.07,.059],[s*.565,-.77,.16,.024,.024]],7,[0,0,1]);
    parts[limb.name]=limb;
  }
  parts.head=head;
}
function bear(body,parts) {
  const fur='#7f5140';
  ridge(body,'#3f2c2a',[[2.02,-.42,.46,.7,.16],[2.0,-.44,.34,.7,-.18],[1.66,-.62,.56,.95],[1.26,-.70,.38,1.15,.1]],.19);
  oval(body,fur,0,1.26,-.063,.909,1.031,.72,18,11);
  oval(body,'#b98a63',0,1.19,.449,.681,.735,.357,16,9);
  const head=joint(body,'head',0,2.25,.09);
  oval(head,fur,0,.005,0,.749,.609,.58,16,10);
  for(const s of sides){
    oval(head,fur,s*.55,.385,-.04,.247,.236,.162);
    stamp(head,'#d69e76',s*.55,.406,.093,.137,.14,s*.36);
    const lid=oval(head,'#794c3f',s*.283,.149,.517,.141,.05,.044);
    lid.rotation.z=s*.13;
  }
  jaw(head,parts,-.226,.312,.281);
  oval(head,'#edc399',0,-.151,.452,.359,.223,.235);
  oval(head,P.barkDark,0,-.066,.665,.134,.087,.072);
  ember(head,.278,.073,.523,.08);
  const cap=group(head,-.012,.43,-.048);
  cap.rotation.z=.10;
  sweep(cap,'#3b3f52',[[0,0,0,.609,.478],[.016,.145,-.022,.54,.416],[.10,.263,-.051,.449,.356,'#9a8a72'],[.16,.337,-.057,.40,.310,'#9a8a72'],[.263,.413,-.063,.339,.259,'#474c62'],[.405,.444,-.068,.267,.196],[.526,.41,-.047,.192,.14,'#9a8a72'],[.60,.369,-.03,.15,.113,'#9a8a72'],[.699,.289,0,.11,.093,'#474c62'],[.761,.133,.042,.025,.025]],14,[0,0,1]);
  oval(cap,'#9a8a72',0,.004,0,.629,.095,.497,16,6);
  oval(cap,'#a99a80',.755,.112,.044,.11,.11,.11);
  for(const s of sides){
    const arm=joint(body,'arm'+(s<0?'R':'L'),s*.694,1.80,.02);
    oval(arm,fur,s*.105,-.34,.022,.259,.47,.272);
    oval(arm,fur,s*.12,-.69,.114,.254,.259,.26);
    oval(arm,'#ce977b',s*.12,-.718,.321,.145,.128,.064);
    parts[arm.name]=arm;
  }
  legs(body,parts,.393,.63,[.062],.291,fur,'#885642');
  parts.head=head;
}
// v3.1.7 the four late leaders. Same budgets as the five above: one skinned mesh per rig, shared enamel, no new material (the frost's
// glints use MAT.spark, which the enamel's emission strip already holds).
// 개미왕: a giant red ant with a gold crown, big ivory mandibles, a pair of antennae and three pairs of legs (foot0R ... foot2L).
function antking(body,parts) {
  body.scale.setScalar(1.22);
  const red='#b83f36', dark='#8b2a2a', shell='#9b3030';
  sweep(body,red,[[0,1.02,-.55,.22,.20],[0,1.06,-.95,.55,.50],[0,1.10,-1.55,.78,.70,'#a8352f'],[0,1.02,-2.15,.62,.56],[0,.90,-2.62,.20,.18,dark],[0,.86,-2.78,.03,.03,'#e8c860']],14);
  for(const z of [-1.28,-1.78]) hoop(body,dark,0,1.08,z,.76-Math.abs(z+1.5)*.14,.045);
  oval(body,'#c9473a',0,1.22,-.12,.52,.50,.66,14,9);
  oval(body,dark,0,1.02,-.64,.17,.17,.17,8,5);
  for(let i=0;i<3;i++) oval(body,shell,0,1.64-i*.045,.18-i*.34,.24-i*.03,.085,.2,8,4);
  const head=joint(body,'head',0,1.34,.74);
  oval(head,red,0,0,.1,.54,.5,.56,14,9);
  oval(head,'#7d2425',0,-.2,.5,.34,.18,.22,10,6);
  ember(head,.33,.12,.45,.105,true,.55);
  for(const s of sides) sweep(head,'#d9a39a',[[s*.2,.34,.28,.045,.045],[s*.34,.78,.52,.04,.04],[s*.5,1.04,.92,.035,.035],[s*.6,1.0,1.28,.028,.028]],6);
  ridge(body,'#4a1b1e',[[1.70,-1.10,.44,.45,.14],[1.80,-1.42,.66,.6],[1.74,-1.78,.38,.75,-.16],[1.60,-2.08,.54,.95,.1]],.17);
  const crown_=crown(head,0,.52,-.02,.32);
  crown_.rotation.z=.1;
  const mouth=joint(head,'jaw',0,-.14,.5);
  for(const s of sides) sweep(mouth,'#f1dca8',[[s*.14,0,0,.10,.08],[s*.30,-.05,.26,.09,.07],[s*.34,-.01,.55,.06,.045],[s*.16,.08,.78,.018,.014]],8,[1,0,0]);
  parts.jaw=mouth;
  for(let i=0;i<3;i++) for(const s of sides){
    const limb=joint(body,'foot'+i+(s<0?'R':'L'),s*.40,.98,.36-i*.50);
    sweep(limb,'#7d2a29',[[0,0,0,.115,.105],[s*.42,.12,-.06,.10,.09],[s*.78,-.35,.0,.075,.065],[s*.94,-.97,.1,.03,.028]],7,[0,0,1]);
    parts[limb.name]=limb;
  }
  parts.head=head;
}
// 서리 여우: a silver fox with a big frosted tail, ice shards along its back and a collar of ice (the glints are lit).
function frostfox(body,parts) {
  body.scale.setScalar(1.18);
  const fur='#d5dde6', shade='#a9b5c4', tipc='#bfe9ff';
  sweep(body,fur,[[0,.98,-.78,.30,.30],[0,1.04,-.2,.48,.46,'#e1e8ef'],[0,1.08,.45,.46,.44],[0,1.02,.85,.34,.34,'#eef3f8']],12);
  oval(body,'#f4f8fb',0,.86,.62,.34,.36,.36,10,6);
  const head=joint(body,'head',0,1.34,.92);
  head.scale.setScalar(1.28);
  oval(head,fur,0,.02,.06,.38,.34,.36,12,8);
  sweep(head,'#f1f5f9',[[0,-.06,.2,.22,.18],[0,-.09,.45,.15,.125],[0,-.1,.66,.075,.062]],8);
  oval(head,P.eye,0,-.08,.72,.07,.055,.06,8,5);
  for(const s of sides){
    ear(head,s*.22,.26,-.02,.24,'#7f8da0','#ffc9da').rotation.z=-s*.28;
    oval(head,'#f4f8fb',s*.27,-.08,.2,.14,.1,.16,8,5);
    oval(head,'#6d7c8f',s*.17,.08,.3,.15,.07,.07,8,5).rotation.z=s*.4;
  }
  ember(head,.17,.07,.32,.06,true,.45);
  for(let i=0;i<7;i++){
    const a=-1.5+i*.5, shard=cutout(body,'#9fe9ff',[[-.1,0],[.1,0],[.025,.46+.06*(i%3)]],.045,MAT.spark);
    shard.position.set(Math.sin(a)*.14,1.5-Math.abs(a)*.08,.55-i*.2);
    shard.rotation.y=a*.5;
  }
  for(let i=0;i<5;i++){
    const a=-1.1+i*.55, c=cutout(body,'#bfeaff',[[-.09,0],[.09,0],[0,.32]],.05,MAT.spark);
    c.position.set(Math.sin(a)*.4,1.1+.2*Math.cos(a),.98);
    c.rotation.z=-a*.7;
  }
  const tail=joint(body,'tail',0,1.0,-.74);
  sweep(tail,fur,[[0,0,0,.17,.17],[0,.14,-.55,.40,.38],[0,.38,-1.2,.52,.48],[0,.74,-1.75,.36,.34,tipc],[0,1.02,-2.02,.07,.07,'#e9fbff']],10);
  parts.tail=tail;
  legs(body,parts,.27,.64,[.62,-.62],.115,fur,'#56636f');
  parts.head=head;
}
// 수리부엉이: a big grey owl, upright, with two round facial discs, amber eyes, ear tufts, a hooked beak and wings that open (wingL, wingR).
function owl(body,parts) {
  const grey='#8a909b', pale='#cfd2d8', slate='#69707d';
  sweep(body,grey,[[0,.62,-.62,.20,.18],[0,1.0,-.46,.6,.56],[0,1.64,-.12,.72,.62],[0,2.12,.12,.52,.46]],14,[1,0,0]);
  oval(body,pale,0,1.46,.34,.46,.7,.34,12,8);
  for(let i=0;i<4;i++) for(const s of sides) stamp(body,'#7a808c',s*(.11+.1*(i%2)),1.12+.2*i,.62-.02*i,.1,.065,s*.35,6);
  const head=joint(body,'head',0,2.28,.18);
  oval(head,grey,0,0,0,.72,.58,.5,16,10);
  for(const s of sides){
    oval(head,'#e9eaec',s*.31,-.01,.34,.31,.32,.12,12,8);
    oval(head,'#f6bd33',s*.31,.0,.43,.19,.2,.06,12,8);
    oval(head,P.eye,s*.31,.0,.475,.1,.115,.04,10,6);
    oval(head,'#4c525e',s*.32,.17,.42,.30,.085,.13,10,5).rotation.z=s*.34;
    sweep(head,slate,[[s*.4,.46,.0,.07,.06],[s*.5,.68,-.03,.1,.07],[s*.54,.98,-.07,.05,.045],[s*.54,1.07,-.08,.01,.01]],6);
  }
  sweep(head,'#f0b845',[[0,-.1,.5,.09,.06],[0,-.16,.62,.075,.06],[0,-.27,.7,.045,.04],[0,-.39,.66,.012,.012]],7);
  const horn_=crown(head,0,.58,-.05,.26);
  horn_.rotation.z=-.06;
  for(const s of sides){
    const wing=joint(body,'wing'+(s<0?'R':'L'),s*.62,1.76,-.14);
    for(const [c,sc] of [[slate,2.7],['#7d8490',2.3],[pale,1.9]]){
      const feather=crowWing(wing,s,c);
      feather.scale.multiplyScalar(sc);
    }
    parts[wing.name]=wing;
    const tail=oval(body,'#6c7380',s*.17,.74,-.82,.17,.06,.62,8,5);
    tail.rotation.y=s*.28;
  }
  legs(body,parts,.28,.62,[.1],.15,'#dcd9cf','#e5b64a');
  parts.head=head;
}
// 고슴도치 대왕: a round hedgehog under a coat of spines with a crown of long thorns; it curls into a rolling ball.
function hedgeking(body,parts) {
  const fur='#876650', belly='#e8cfa7';
  oval(body,fur,0,1.0,-.1,.92,.86,1.08,16,10);
  oval(body,belly,0,.78,.52,.55,.52,.44,12,8);
  const spines=[];
  for(let i=0;i<54;i++){
    const h=1-1.55*(i+.5)/54, l=Math.sqrt(1-h*h), a=i*2.4;
    spines.push([l*Math.sin(a),h,l*Math.cos(a)]);
  }
  spines.forEach(([x,y,z],i)=>{
    if(z>.55 && y<.55) return;
    const base=[x*.88,1.0+y*.82,-.1+z*1.02];
    const len=.62+.2*((i*5)%3)/2, tip=[base[0]+x*len,base[1]+y*len,base[2]+z*len];
    rod(body,i%7===0?'#ff7fb8':i%2?'#5c4033':'#a98562',base,tip,.085,.012,5);
  });
  const head=joint(body,'head',0,.88,.9);
  oval(head,belly,0,0,.02,.44,.38,.4,12,8);
  sweep(head,belly,[[0,-.08,.25,.28,.22],[0,-.1,.55,.2,.16],[0,-.1,.82,.1,.08]],8);
  oval(head,'#ee8fae',0,-.08,.88,.085,.07,.075,8,5);
  for(const s of sides) ear(head,s*.3,.3,-.04,.16,'#6e523f').rotation.z=-s*.5;
  ember(head,.22,.09,.32,.062,true,.4);
  const band=group(head,0,.36,-.02);
  hoop(band,P.gold,0,0,0,.34,.05);
  for(let i=0;i<7;i++){
    const a=i*TAU/7-.9, x=Math.sin(a)*.34, z=Math.cos(a)*.34;
    rod(band,P.gold,[x,.0,z],[x*1.25,.52+.1*(i%2),z*1.25],.055,.012,5,MAT.metal);
    oval(band,'#ff6fb5',x*1.28,.55+.1*(i%2),z*1.28,.045,.045,.045,6,4);
  }
  legs(body,parts,.5,.52,[.5,-.55],.17,'#a98262','#6a4b39');
  parts.head=head;
}
// 3.7.0 솔숲 독수리 대장: a golden eagle, leaning forward, dark brown with a golden nape, a hooked yellow beak, broad fingered wings (wingL, wingR) that
// fan out wide as it raises the wind, a white-banded tail, yellow feet and the leaders' crown.
function eagle(body,parts) {
  const brown='#5e3f28', dark='#432c1d', gold='#d9a54a';
  sweep(body,brown,[[0,.7,-.78,.16,.12],[0,1.0,-.48,.56,.5],[0,1.48,-.02,.66,.6],[0,1.92,.28,.44,.4]],14,[1,0,0]);
  oval(body,'#7a5434',0,1.28,.32,.42,.58,.3,12,8);
  for(let i=0;i<3;i++) for(const s of sides) stamp(body,dark,s*(.12+.08*(i%2)),1.06+.22*i,.58-.04*i,.09,.06,s*.35,6);
  const head=joint(body,'head',0,2.1,.42);
  oval(head,gold,0,0,0,.5,.44,.5,14,9);
  oval(head,'#b98035',0,-.1,-.2,.46,.36,.36,10,6);
  for(const s of sides){
    oval(head,dark,s*.27,.06,.32,.16,.07,.12,8,4).rotation.z=-s*.3;
    stamp(head,'#f6c443',s*.25,.0,.4,.085,.085,s*.5,8);
    stamp(head,P.eye,s*.255,.0,.425,.05,.055,s*.5,7);
  }
  sweep(head,'#f4c63d',[[0,-.08,.36,.16,.13],[0,-.06,.56,.12,.1],[0,-.12,.7,.07,.06],[0,-.26,.72,.02,.02]],8);
  crown(head,0,.4,-.05,.26).rotation.z=-.08;
  for(const s of sides){
    const wing=joint(body,'wing'+(s<0?'R':'L'),s*.55,1.7,-.1);
    for(const [c,sc] of [[dark,3.1],[brown,2.6],['#8a6240',2.0]]){
      const feather=crowWing(wing,s,c);
      feather.scale.multiplyScalar(sc);
    }
    parts[wing.name]=wing;
    const tail=oval(body,s<0?'#3b281b':'#f1ece2',s*.12,.7,-1.05,.2,.06,.56,8,4);
    tail.rotation.y=s*.22;
  }
  legs(body,parts,.26,.58,[.16],.14,'#c9a46a','#f2c443');
  parts.head=head;
}
// 3.8.0 봄숲 수달 대장: a big river otter, long and low, glossy dark brown with a cream chest and face, small round ears, a white whisker crest
// (the long whiskers and a white brow tuft), a necklace of river pebbles, a broad flat tail (`tail`, it sculls) and the leaders' crown. It sits
// up on its tail for its exit (ability 'sit', view/enemies.js) and keeps its head (`head`) and four legs on joints like the others.
function otterking(body,parts) {
  const fur='#6a4028', dark='#4e2e1c', cream='#f1dcb8', white='#fffaf0';
  sweep(body,fur,[[0,.62,-1.05,.3,.24],[0,.82,-.62,.62,.52],[0,.98,-.05,.7,.6],[0,1.16,.46,.54,.5],[0,1.3,.7,.36,.34]],14,[1,0,0]);
  oval(body,cream,0,.96,.52,.44,.46,.3,12,8);
  const tail=joint(body,'tail',0,.62,-1.05);
  sweep(tail,dark,[[0,0,0,.3,.13],[0,-.12,-.5,.36,.09],[0,-.2,-1.0,.26,.07],[0,-.22,-1.3,.06,.03]],10,[1,0,0]);
  parts.tail=tail;
  const head=joint(body,'head',0,1.5,.84);
  oval(head,fur,0,0,0,.52,.42,.5,14,9);
  oval(head,cream,0,-.12,.33,.36,.25,.28,12,7);
  oval(head,'#2a1a14',0,-.02,.6,.11,.08,.07,8,5);
  for(const s of sides){
    oval(head,dark,s*.4,.28,-.1,.13,.12,.07,8,5).rotation.z=-s*.4;
    stamp(head,'#c98d80',s*.4,.28,-.03,.07,.06,s*.3,7);
    // The whiskers: three long white bristles a side, fanned up like a crest.
    for(let i=0;i<3;i++) rod(head,white,[s*.18,-.1+.05*i,.52],[s*.74,.0+.12*i,.4-.06*i],.026,.008,4);
  }
  sweep(head,white,[[0,.3,.2,.2,.06],[0,.42,.06,.15,.05],[0,.48,-.12,.05,.02]],8,[1,0,0]);
  ember(head,.22,.12,.4,.075);
  jaw(head,parts,-.2,.36,.22);
  crown(head,0,.44,-.08,.26).rotation.z=-.06;
  // The pebble necklace: grey-blue river stones on a cord round the neck.
  const pebbles=['#9fb7c2','#c9d6da','#8a9ba3','#b8c8cc'];
  for(let i=0;i<7;i++){
    const a=(i-3)*.42;
    oval(body,pebbles[i%4],Math.sin(a)*.5,1.2-.06*Math.cos(a),.58+Math.cos(a)*.28,.1,.085,.075,7,4);
  }
  legs(body,parts,.42,.52,[.42,-.6],.17,fur,dark);
  parts.head=head;
}
// 3.9.0 꽃밭 꽃사마귀 여왕: a flower mantis standing tall, leaf green with pink petal lobes on its abdomen and legs, a long neck, a triangular head with
// big pale eyes and two antennae, the raptorial forelegs folded before its chest (armL, armR: they rise as it stops towers), folded wings over
// its back and the leaders' crown. Four walking legs on joints like the others.
function mantis(body,parts) {
  const green='#6fc24a', dark='#3f8a2e', pale='#c8ef9a', pink='#ff9fcf';
  sweep(body,green,[[0,.62,-1.0,.18,.14],[0,.78,-.62,.44,.3],[0,.9,-.18,.4,.3],[0,1.0,.12,.22,.2]],12,[1,0,0]);
  for(let i=0;i<3;i++) for(const s of sides) oval(body,pink,s*(.38-.06*i),.8+.04*i,-.7+.25*i,.16,.04,.14,7,3).rotation.z=-s*.5;
  sweep(body,'#9fdc6c',[[0,1.0,.0,.36,.06],[0,.92,-.5,.4,.06],[0,.74,-1.0,.16,.04]],8,[1,0,0]);
  sweep(body,green,[[0,1.0,.12,.2,.18],[0,1.45,.36,.14,.13],[0,1.85,.52,.16,.15]],10,[1,0,0]);
  const head=joint(body,'head',0,2.0,.6);
  sweep(head,green,[[-.38,.02,0,.06,.1],[0,.04,.04,.2,.18],[.38,.02,0,.06,.1]],10,[0,0,1]);
  oval(head,pale,0,-.14,.18,.12,.14,.1,8,5);
  for(const s of sides){
    oval(head,'#e8f6a8',s*.33,.06,.06,.13,.15,.13,10,6);
    oval(head,'#2c3a24',s*.36,.06,.16,.05,.06,.04,6,4);
    rod(head,dark,[s*.08,.16,.08],[s*.42,.78,-.3],.018,.008,4);
  }
  crown(head,0,.16,-.02,.2).rotation.z=-.06;
  for(const s of sides){
    const arm=joint(body,'arm'+(s<0?'R':'L'),s*.16,1.55,.48);
    rod(arm,green,[0,0,0],[s*.06,-.42,.3],.07,.06,6);
    rod(arm,dark,[s*.06,-.42,.3],[s*.05,.02,.56],.05,.03,6);
    for(let i=0;i<3;i++) rod(arm,pale,[s*.06,-.32+.12*i,.36+.06*i],[s*.06,-.36+.12*i,.46+.06*i],.016,.004,4);
    oval(arm,pink,s*.09,-.2,.18,.06,.12,.04,6,3);
    parts[arm.name]=arm;
  }
  legs(body,parts,.36,.62,[.0,-.45],.07,green,dark);
  parts.head=head;
  // Slender, so a third larger than its frame to stand as tall as the other leaders on the field.
  body.scale.setScalar(1.35);
}
// 4.0.0 풍차 언덕 큰뿔 사슴: a tall red-brown deer, a pale belly and rump, a long neck, a slim head with big ears and a dark nose, wide branching
// antlers on the head joint (they lower with it in the charge pose), long thin legs and the leaders' crown between the antlers.
function stag(body,parts) {
  const fur='#a5643a', pale='#f1dcb8', dark='#5a3a24', antler='#efe0bf';
  sweep(body,fur,[[0,1.2,-.8,.36,.34],[0,1.3,-.3,.5,.46],[0,1.36,.3,.48,.46],[0,1.42,.7,.38,.38]],12,[1,0,0]);
  oval(body,pale,0,1.06,0,.36,.2,.7,10,5);
  oval(body,pale,0,1.38,-.86,.2,.22,.1,8,4);
  sweep(body,fur,[[0,1.5,.72,.24,.24],[0,1.86,.9,.2,.2],[0,2.12,1.0,.17,.17]],10,[1,0,0]);
  const head=joint(body,'head',0,2.2,1.06);
  oval(head,fur,0,0,0,.24,.24,.28,10,6);
  sweep(head,fur,[[0,-.04,.14,.18,.16],[0,-.1,.4,.12,.1]],8);
  oval(head,'#2a1a14',0,-.1,.5,.07,.06,.05,6,3);
  ember(head,.15,.06,.2,.05);
  for(const s of sides){
    ear(head,s*.22,.14,-.06,.16,fur).rotation.z=-s*1.1;
    // The antler: a beam up and out, three tines forward and up off it.
    rod(head,antler,[s*.1,.18,-.04],[s*.42,.62,-.16],.045,.035,5);
    rod(head,antler,[s*.42,.62,-.16],[s*.62,1.0,-.1],.035,.02,5);
    for(const [t,len] of [[.3,.3],[.6,.34],[.86,.26]]){
      const x=s*(.1+.52*t), y=.18+.82*t, z=-.04-.08*t;
      rod(head,antler,[x,y,z],[x+s*.04,y+len*.7,z+len*.6],.028,.012,4);
    }
  }
  crown(head,0,.24,-.04,.2).rotation.z=-.06;
  legs(body,parts,.3,1.0,[.62,-.62],.1,fur,dark);
  sweep(body,pale,[[0,1.46,-.92,.08,.06],[0,1.36,-1.06,.05,.04]],6);
  parts.head=head;
}
const builders={boar,moleking,crowking,kingbeetle,bear,antking,frostfox,owl,hedgeking,eagle,otterking,mantis,stag};
function buildBoss(type) {
  if (!Object.hasOwn(builders,type)) throw new RangeError('Unknown boss '+type);
  const root=group(),body=joint(root,'body'),parts={body};
  builders[type](body,parts);
  bake(root);
  const islands=type==='kingbeetle'?[parts.shell1,parts.shell2,parts.shell3,root.getObjectByName('wings')]:[];
  pack(root,islands);
  return {root,parts};
}
// The membranes share one skinned draw. Collapse only the hidden wing's
// vertices when its public pivot is hidden, and skip the draw if both tuck.
function bindWings(root,parts) {
  const wings=root.getObjectByName('wings');
  for(const wing of [parts.wingL,parts.wingR]){
    let shown=wing.visible;
    Object.defineProperty(wing,'visible',{
      configurable:true,enumerable:true,
      get(){return shown;},
      set(value){
        shown=!!value;
        wing.scale.setScalar(shown?1:0);
        wings.visible=parts.wingL.visible||parts.wingR.visible;
      },
    });
    wing.visible=shown;
  }
}
// The abilities that rear the head up with the mouth open (the late leaders' casts, and any leader bracing for its last stand); a summon only for the two that call a crowd.
const REAR=new Set(['acid','call','thorns','rain','freeze','clone','dark','brace']);
export function makeBoss(type) {
  const {root,parts}=instance('boss:'+type,()=>buildBoss(type));
  const {body}=parts;
  if(type==='kingbeetle')bindWings(root,parts);
  let clock=0,phase=0,slamTime=0,curlK=0,roll=0,crouchK=0;
  const legs=Object.values(parts).filter(o=>/^(leg|hind|foot)/.test(o.name));
  // The hedgehog king tucks its head and legs toward the middle of its body while it rolls.
  const tuck=type==='hedgeking' ? [[parts.head,parts.head.position.clone()],...legs.map(leg=>[leg,leg.position.clone()])] : [];
  return {root,parts, update(dt,{speed=0,ability='',abilityT=0,hpFrac=1,flying=false,hitT=Infinity,t}={}){
    clock=t??clock+dt;
    slamTime=ability==='slam'?slamTime+dt:0;
    // 4.0.0 the 큰뿔 사슴 runs its charge in the charge pose, head and antlers low from the warning ('horns'), and lies on its side when put down.
    const charge=ability==='charge'||ability==='horns', dig=ability==='burrow'||ability==='dig', down=type==='stag' && ability==='down';
    const rear=ability==='roar' || REAR.has(ability) || (ability==='summon' && (type==='antking' || type==='owl'));
    // 3.9.0 the 꽃사마귀 여왕 crouches as the fox does while its petals show where it will land.
    const curl=type==='hedgeking' && ability==='curl', crouch=(type==='frostfox' && ability==='crouch') || (type==='mantis' && ability==='petals'), hunt=type==='owl' && ability==='hunt';
    curlK+=((curl?1:0)-curlK)*Math.min(1,dt*9);
    crouchK+=((crouch?1:0)-crouchK)*Math.min(1,dt*12);
    const sit=type==='bear' && hpFrac<=0, sitUp=type==='otterking' && ability==='sit';
    const intensity=sit||down?0:Math.min(1,Math.max(speed*.8,charge||curl?1:0));
    phase+=dt*(charge?18:curl?16:6+intensity*2);
    const stride=Math.sin(phase)*intensity;
    const idle=Math.sin(clock*2.6);
    body.position.y=sit?-.35:down?0:sitUp?.32+.03*idle:.014*(1+idle)+.059*Math.abs(stride)-.3*crouchK;
    body.rotation.z=down?1.25:.029*stride+.045*Math.max(0,1-hitT/.18);
    // 3.8.0 the otter king sits up on its tail, belly to the barn, for its exit.
    body.rotation.x=sit?-.16:sitUp?-.66:charge?.115:hunt?.34:crouchK*.1;
    if(type==='hedgeking'){
      // Rolling: the body turns over about its middle; unrolling eases it back to the nearest upright turn.
      roll+=curl?dt*(10+4*intensity):(Math.round(roll/Math.PI/2)*Math.PI*2-roll)*Math.min(1,dt*7);
      body.rotation.x=roll;
      body.rotation.z=.03*Math.sin(clock*40)*curlK;
      for(const [limb,home] of tuck){
        limb.scale.setScalar(1-.93*curlK);
        limb.position.set(home.x*(1-.7*curlK),home.y+(1-home.y)*.7*curlK,home.z*(1-.7*curlK));
      }
      body.position.y=.014*(1+idle)*(1-curlK)+.04*curlK;
    }
    parts.head.rotation.x=rear?-.37:charge?.32:sit?.16:.035*idle;
    if(parts.jaw) parts.jaw.rotation.x=rear?.68+.09*Math.sin(clock*15):.02;
    if(parts.tail){
      // The fox's tail sways, and rises as it crouches to leap.
      parts.tail.rotation.y=.26*Math.sin(clock*2.1)+.12*stride;
      parts.tail.rotation.x=sitUp?.62:-.18-.55*crouchK+.06*Math.sin(clock*4.3);
    }
    legs.forEach((leg,i)=>{leg.rotation.x=sit?-1.16:sitUp?(i<2?-1.3+.12*Math.sin(clock*6):.75):((i%4===1||i%4===2)?-1:1)*stride*.55;});
    if(parts.armR){
      const slam=ability==='slam';
      const lift=Math.min(1,slamTime/.24)*Math.max(0,Math.min(1,(.58-slamTime)/.15));
      for(const [arm,s] of [[parts.armR,-1],[parts.armL,1]]){
        arm.rotation.x=sit?-.76+.13*Math.sin(clock*3+s):slam?-.35-2.46*lift:dig?-.68+s*.75*Math.sin(clock*13):.42*stride*s;
        arm.rotation.z=sit?-s*(.77+.1*Math.cos(clock*3+s)):s*(slam?.36:.075);
      }
    }
    if(parts.wingL) for(const [wing,s] of [[parts.wingL,1],[parts.wingR,-1]]){
      wing.visible=type==='crowking'||type==='owl'||type==='eagle'||flying;
      const tucked=ability==='swoop';
      // The owl beats slowly, spreads both wings wide when it darkens the field and beats fast on its night hunt. 3.7.0 the eagle soars on slow beats
      // and fans its wings wide as it raises the wind.
      const wide=(type==='owl' && ability==='dark') || (type==='eagle' && ability==='wind'), beat=type==='crowking' ? 5.2 : type==='owl' ? (hunt ? 12 : 4.4) : type==='eagle' ? (wide ? 7 : 2.6) : 18;
      wing.rotation.y=s*(tucked?1.04:hunt?.4:.09);
      wing.rotation.z=s*(wide?.62+.1*Math.sin(clock*3):tucked?.38:.16+(hunt?.55:.43)*Math.sin(clock*beat));
    }
  }};
}
