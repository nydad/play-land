import * as THREE from 'three';
import { cached } from './rig.js';
import { PAL as P } from './palette.js';
import { group, oval, rod, sweep, leaf, piece, profile, geometryOf, sides, TAU } from './geo.js';
import { face, stamp, cutout, sack, crown } from './details.js';

const blob=(p,c,x,y,z,w,h,d)=>oval(p,c,x,y,z,w,h,d,8,4);
const bead=(p,c,x,y,z,w,h,d)=>oval(p,c,x,y,z,w,h,d,6,3);
function feet(p,c,width,zs,r=.12) {
  for(const z of zs) for(const s of sides) bead(p,c,s*width,r*.65,z,r,r*.66,r*1.35);
}
function roundEar(p,s,x,y,z,r,c) {
  const g=group(p,s*x,y,z);
  g.rotation.z=-s*.35;
  blob(g,c,0,0,0,r,r*1.05,r*.51);
  stamp(g,P.cheek,0,.009,r*.44,r*.68,r*.72);
}
function mouse(p) {
  const fur='#a79bbd';
  sweep(p,'#d49099',[[0,.19,-.15,.053,.052],[.10,.18,-.56,.045,.043],[.28,.25,-.72,.036,.033],[.39,.36,-.7,.016,.016]],6);
  blob(p,fur,0,.32,-.09,.34,.31,.4);
  blob(p,fur,0,.48,.17,.36,.32,.32);
  for(const s of sides) roundEar(p,s,.265,.7,.11,.17,fur);
  blob(p,'#e9d6db',0,.4,.4,.22,.145,.15);
  face(p,.16,.52,.438,.066);
  bead(p,'#755768',0,.446,.54,.065,.047,.051);
  feet(p,'#c7929d',.21,[-.21,.18],.10);
}
function weasel(p) {
  const fur='#d4a16d';
  sweep(p,fur,[[0,.24,-.37,.12,.11],[.06,.27,-.62,.17,.12],[.13,.4,-.83,.12,.09],[.21,.46,-.97,.025,.025,P.barkDark]],7);
  oval(p,fur,0,.31,-.12,.28,.26,.54,9,5);
  blob(p,P.cream,0,.29,.29,.235,.23,.18);
  blob(p,fur,0,.56,.32,.30,.26,.29);
  for(const s of sides) roundEar(p,s,.19,.74,.24,.095,fur);
  blob(p,P.cream,0,.493,.524,.22,.13,.16);
  face(p,.132,.59,.55,.055);
  bead(p,P.barkDark,0,.529,.67,.061,.04,.046);
  feet(p,P.bark,.17,[-.38,.24],.094);
}
function glider(p,spread) {
  const fur='#b57856', membrane='#eab98a';
  sweep(p,fur,[[0,.23,-.22,.10,.10],[.04,.29,-.50,.16,.13],
    [.10,spread?.34:.49,-.73,.18,.14],[.14,spread?.38:.69,-.85,.10,.09,P.cream]],8);
  blob(p,fur,0,.29,-.06,.25,.24,.41);
  blob(p,fur,0,.47,.22,.30,.27,.26);
  blob(p,P.cream,0,.40,.39,.23,.15,.14);
  for(const s of sides) {
    roundEar(p,s,.20,.66,.14,.105,fur);
    const wing=group(p,s*.14,.24,0);
    wing.scale.x=s*(spread?1:.27);
    wing.rotation.z=s*(spread?.09:-.72);
    const skin=cutout(wing,membrane,[[0,-.32],[.61,-.39],[.48,-.05],[.55,.31],[0,.26]],.04);
    skin.rotation.x=Math.PI/2;
    for(const z of [-.36,.29]) bead(wing,P.bark,.56,.01,z,.075,.06,.09);
  }
  face(p,.15,.50,.436,.075);
  bead(p,P.barkDark,0,.44,.526,.055,.038,.034);
}
// soldier (v3.1.6 전투개미): the same ant built 1.3x larger in darker red-black, a broader head, big curved mandibles, a steel
// helmet with a centre ridge and cheek plates, and a small back plate. Same part count as the ant plus the helmet, so the shape stays light.
function ant(p,soldier=false) {
  const body=soldier?group(p):p;
  if(soldier) body.scale.setScalar(1.3);
  const gaster=soldier?'#47202a':'#963d29', waist=soldier?'#7a2c2c':'#be5230', head=soldier?'#a83a2f':'#ca5838', leg=soldier?'#34202a':'#793729';
  // A narrow waist separates the shiny gaster from the thorax.
  oval(body,gaster,0,.235,-.32,.208,.19,.292,11,6).rotation.x=-.17;
  oval(body,waist,0,.216,.025,.118,.126,.165,9,5);
  if(soldier) oval(body,head,0,.322,.28,.248,.215,.228,11,6); else oval(body,head,0,.325,.285,.216,.195,.202,11,6);
  for(const side of sides){
    for(let i=-1;i<=1;i++){
      const z=.027+i*.078;
      sweep(body,leg,[[side*.079,.205,z,.025,.024],[side*(.23+.044*(1-Math.abs(i))),.151,z+i*.065,.026,.023],[side*(.316+.035*(1-Math.abs(i))),.018,z+i*.14,.014,.013]],5,[0,0,1]);
    }
    sweep(body,soldier?'#4b2a2c':'#70392e',[[side*.09,.458,.303,.024,.024],[side*.155,.607,.283,.022,.021],[side*.207,.619,.424,.018,.018],[side*.222,.601,.476,.014,.015]],6,[1,0,0]);
    bead(body,soldier?'#6b3430':'#8c422d',side*.222,.601,.476,.029,.024,.030);
    stamp(body,P.cream,side*.099,.355,soldier?.46:.452,.070,.080,side*.40,8);
    stamp(body,P.eye,side*.101,.359,soldier?.478:.470,.046,.056,side*.40,7);
    stamp(body,P.white,side*.099-.012,.381,soldier?.49:.482,.014,.018,side*.40,6);
    if(soldier){
      // Mandibles: curved pincers closing in front of the face.
      sweep(body,'#2a1a1f',[[side*.085,.285,.47,.034,.03],[side*.15,.262,.565,.03,.026],[side*.12,.25,.665,.02,.018],[side*.045,.248,.715,.008,.008]],5,[1,0,0]);
      // Cheek plates of the helmet hang beside the eyes.
      const cheek=group(body,side*.205,.34,.33);
      cheek.rotation.set(0,side*.5,side*.25);
      oval(cheek,'#7d8799',0,0,0,.07,.115,.045,7,4);
    }
  }
  if(soldier){
    // The helmet caps the top and the front of the head: a steel dome tipped forward, a ridge along it and a nose guard between the eyes.
    const helmet=group(body,0,.47,.255);
    helmet.rotation.x=-.05;
    profile(helmet,'#8d97a9',0,0,0,[[.245,-.02],[.225,.05],[.17,.11],[.09,.148],[0,.158]],10);
    rod(helmet,'#566174',[0,.168,-.12],[0,.16,.12],.022,.026,5);
    rod(helmet,'#566174',[0,.15,.13],[0,.0,.235],.02,.013,5);
    oval(body,'#6e788b',0,.375,.04,.115,.05,.12,8,4);
  }
}
function snail(p,cracked) {
  const mint='#a5c987', shell='#b46fae';
  blob(p,mint,0,.148,0,.27,.15,.54);
  blob(p,mint,0,.29,.37,.24,.22,.21);
  for(const s of sides){
    rod(p,mint,[s*.115,.41,.39],[s*.162,.56,.47],.043,.056,6);
    bead(p,P.cream,s*.16,.577,.47,.085,.09,.082);
  }
  face(p,.16,.583,.533,.05);
  const center=group(p,0,cracked?.43:.51,-.12);
  if(cracked){
    // The broken edge cuts across the top/front, exposing a scalloped pink lip
    // and a low inner whorl even when the animal walks directly at the camera.
    const shellGeo=new THREE.SphereGeometry(1,12,5,0,TAU,.98,Math.PI-.98);
    piece(center,shellGeo.scale(.32,.37,.41),shell,0,0,0);
    oval(center,'#e0a1ba',0,.198,0,.269,.032,.344,10,4);
    oval(center,'#845d82',0,.218,0,.215,.026,.275,10,4);
    for(let i=0;i<7;i++){
      if(i===0||i===2)continue;
      const a=i*TAU/7;
      const shard=group(center,.235*Math.sin(a),.185,.306*Math.cos(a));
      shard.rotation.set(-.32,a,0,'YXZ');
      cutout(shard,i%2?'#d491b2':shell,[[-.125,-.021],[.135,-.021],[.07,.082],[0,.15+(i%3)*.049]],.034);
    }
  } else {
    piece(center,new THREE.SphereGeometry(1,12,6).scale(.32,.41,.43),shell,0,0,0);
  }
  center.rotation.y=-.16;
  for(const s of sides){
    const rings=[];
    for(let i=0;i<11;i++){
      const a=i*.53+.3, r=.027+i*.021;
      rings.push([s*(.335-r*r*.79),Math.sin(a)*r*(cracked?.75:1),Math.cos(a)*r,.034,.035]);
    }
    sweep(center,'#f1b3cf',rings,4,[1,0,0]);
  }
}
function raccoon(p) {
  const fur='#90969e', ink='#424452';
  sweep(p,ink,[[0,.22,-.25,.095,.1],[.13,.28,-.45,.15,.15,fur],[.27,.38,-.56,.16,.17,fur],[.37,.48,-.63,.16,.17,ink],[.41,.60,-.65,.143,.15,ink],[.41,.68,-.65,.12,.13,fur],[.4,.77,-.64,.09,.10,fur],[.37,.83,-.62,.024,.025,ink]],8);
  blob(p,fur,0,.39,-.09,.37,.35,.37);
  blob(p,fur,0,.65,.19,.40,.32,.30);
  for(const s of sides){
    const e=group(p,s*.255,.84,.12);
    e.rotation.z=-s*.40;
    cutout(e,ink,[[-.13,-.05],[.135,-.05],[0,.235]],.095);
    cutout(e,P.cream,[[-.069,.028],[.069,.028],[0,.16]],.045).position.z=.059;
    const mask=stamp(p,ink,s*.178,.666,.432,.18,.106,s*.48);
    mask.rotation.z=s*.19;
    stamp(p,P.cream,s*.166,.68,.466,.064,.067,s*.4);
    stamp(p,P.eye,s*.164,.684,.481,.042,.049,s*.4);
  }
  blob(p,P.cream,0,.566,.401,.188,.115,.133);
  bead(p,ink,0,.602,.521,.068,.044,.045);
  feet(p,ink,.23,[-.22,.18],.12);
  sack(p,-.35,.07,-.03,.21).rotation.z=.2;
}
function mole(p) {
  const fur='#635666';
  blob(p,fur,0,.32,-.10,.35,.31,.43);
  blob(p,fur,0,.43,.18,.345,.28,.29);
  blob(p,'#b9a3a4',0,.366,.403,.20,.143,.166);
  bead(p,P.cheek,0,.393,.549,.11,.075,.079);
  face(p,.156,.491,.426,.053);
  for(const s of sides){
    blob(p,'#e6a0a5',s*.32,.15,.21,.165,.113,.19);
    for(let i=0;i<3;i++) rod(p,P.cream,[s*(.25+.06*i),.154,.313],[s*(.257+.061*i),.11,.46-.026*i],.034,.004,4);
  }
}
function mound(p) {
  blob(p,P.pathDark,0,.10,-.05,.43,.21,.49);
  for(let i=0;i<7;i++){
    const a=i*TAU/7;
    bead(p,i%2 ? P.path : '#ae7950',Math.sin(a)*.34,.06,Math.cos(a)*.39,.15,.1+(i%3)*.02,.15);
  }
  face(p,.084,.197,.37,.026,false);
  leaf(p,P.leaf,.08,.29,-.07,.17,.062,-.5);
}
export function crowWing(p,s,c='#39415f') {
  const wing=group(p);
  const primary=cutout(wing,c,[[0,.11],[.25,.30],[.66,.38],[.91,.34],[.81,.13],[.97,.16],[.84,-.02],[.64,-.12],[.7,-.13],[.52,-.24],[.26,-.22],[0,-.13]],.083);
  primary.rotation.x=-Math.PI/2;
  for(let i=0;i<2;i++){
    const feather=cutout(wing,i ? '#4d5673' : '#586382',[[.12,.0],[.39,.15],[.65,.12],[.49,-.01],[.22,-.08]],.024);
    feather.rotation.x=-Math.PI/2;
    feather.position.set(i*.12,.057-i*.022,-i*.10);
  }
  wing.scale.x=s;
  return wing;
}
function crow(p) {
  blob(p,'#30354d',0,.235,-.04,.236,.216,.40);
  blob(p,'#3e425d',0,.416,.22,.253,.241,.24);
  for(const s of sides) {
    crowWing(p,s).position.set(s*.14,.34,-.095);
    stamp(p,P.cream,s*.14,.454,.399,.066,.068,s*.6);
    stamp(p,P.eye,s*.143,.46,.417,.039,.046,s*.6);
    const tail=blob(p,'#39415f',s*.074,.192,-.39,.09,.06,.26);
    tail.rotation.y=s*.23;
  }
  sweep(p,'#efbb50',[[0,.403,.39,.12,.063],[0,.38,.53,.11,.053],[0,.353,.659,.008,.008]],7);
  feet(p,P.brass,.11,[.03],.075);
}
function caterpillar(p) {
  for(let i=0;i<5;i++){
    const z=-.45+i*.196, y=.211+.055*Math.sin(i*1.7);
    blob(p,i%2 ? '#8dca50' : '#75b756',0,y,z,.227,.20,.21);
    for(const s of sides) {
      bead(p,'#e9d359',s*.177,y+.075,z,.069,.067,.065);
      bead(p,P.bark,s*.145,.054,z,.061,.052,.07);
    }
  }
  blob(p,'#9aca61',0,.336,.37,.255,.25,.22);
  face(p,.104,.372,.563,.057);
  for(const s of sides) rod(p,P.pine,[s*.095,.54,.34],[s*.146,.695,.37],.02,.033,5);
}
function butterfly(p) {
  for(const s of sides) {
    const wing=group(p,s*.05,.175,0);
    wing.scale.x=s;
    wing.rotation.x=-Math.PI/2;
    for(const [shape,inner,c] of [
      [[[0,0],[.32,-.32],[.64,-.42],[.73,-.28],[.68,-.04],[.47,.09],[.19,.08]], [.34,-.14], '#7bd2ed'],
      [[[0,.015],[.34,.015],[.58,.17],[.51,.39],[.37,.47],[.18,.36]], [.29,.22], '#edc650'],
    ]){
      cutout(wing,'#40527b',shape,.025);
      const fill=shape.map(([x,y])=>[inner[0]+(x-inner[0])*.82,inner[1]+(y-inner[1])*.79]);
      cutout(wing,c,fill,.022).position.z=.026;
    }
    stamp(wing,P.cream,.51,-.225,.051,.079,.110,0,6);
    rod(p,P.eye,[s*.04,.235,.212],[s*.126,.36,.34],.012,.018,4);
  }
  bead(p,'#4b4765',0,.16,-.025,.085,.09,.305);
  bead(p,'#665b77',0,.226,.214,.116,.106,.105);
  face(p,.055,.249,.301,.029,false);
}
export function horn(p,x,y,z,k=1) {
  const g=group(p,x,y,z);
  sweep(g,'#38445a',[[0,0,0,.17,.10],[0,.025,.20,.145,.1],[0,.16,.38,.10,.075],[0,.38,.47,.065,.055],[0,.48,.46,.014,.016]],8);
  rod(g,'#4e627b',[0,.30,.44],[.025,.41,.59],.061,.009,6);
  g.scale.setScalar(k);
  return g;
}
function beetle(p) {
  for(const s of sides) for(let i=0;i<3;i++){
    const z=-.28+i*.21;
    sweep(p,'#4b4c62',[[s*.17,.20,z,.041,.041],[s*.36,.15,z-.043,.042,.042],[s*.47,.025,z+.03,.015,.016]],4,[0,0,1]);
  }
  blob(p,'#2a3348',0,.24,-.06,.33,.22,.45);
  for(const s of sides) {
    const elytron=blob(p,'#414f76',s*.146,.33,-.16,.18,.23,.37);
    elytron.rotation.z=-s*.2;
    stamp(p,'#8599b8',s*.20,.50,.0,.027,.08,s*.46).rotation.x=-.8;
  }
  blob(p,'#354158',0,.33,.251,.29,.205,.235);
  horn(p,0,.355,.38,.76);
  for(const s of sides){
    stamp(p,P.cream,s*.169,.366,.431,.061,.064,s*.6);
    stamp(p,P.eye,s*.171,.372,.449,.036,.043,s*.6);
  }
}
function hedgehog(p,ball) {
  const y=ball ? .40 : .32;
  blob(p,P.barkDark,0,y,-.07,.36,ball ? .39 : .29,ball ? .39 : .43);
  for(let i=0;i<32;i++){
    const dy=ball ? .98-1.70*i/32 : 1-.99*i/32;
    const a=i*2.4, lat=Math.sqrt(1-dy*dy), x=Math.cos(a)*lat,z=Math.sin(a)*lat;
    if(z>.62 && dy<.63) continue;
    const vx=x*.34, vy=dy*(ball ? .36 : .27), vz=z*.37;
    sweep(p,'#694b41',[[vx*.83,y+vy*.84,-.07+vz*.83,.082,.081],[vx*1.1,y+vy*1.1,-.085+vz*1.1,.069,.065],[vx*1.41,y+vy*1.39+.013,-.15+vz*1.34,.005,.005,'#f0cda2']],4);
  }
  const z=ball ? .232 : .316;
  const mask=group(p,0,y-.043,z);
  if(ball){mask.scale.setScalar(.67);mask.rotation.x=.20;}
  blob(mask,'#f4d8b1',0,0,0,.271,.209,.251);
  blob(mask,P.cream,0,-.039,.17,.161,.115,.149);
  bead(mask,P.eye,0,-.011,.304,.059,.046,.04);
  face(mask,.128,.046,.209,.05);
  if(!ball) feet(p,P.wood,.20,[-.19,.20],.082);
}
function ladybug(p) {
  blob(p,P.eye,0,.18,-.06,.32,.16,.365);
  for(const s of sides) {
    const half=blob(p,'#dc4944',s*.125,.268,-.1,.198,.218,.32);
    half.rotation.z=-s*.20;
    for(let i=0;i<3;i++){
      const dot=bead(p,'#392f3d',s*(i===1?.253:.136),i===1?.397:.438,-.284+i*.155,.061,.033,.07);
      dot.rotation.z=-s*.43;
    }
  }
  blob(p,'#484453',0,.241,.205,.223,.17,.173);
  for(const s of sides){
    stamp(p,P.cream,s*.098,.274,.353,.062,.064,s*.4);
    stamp(p,P.eye,s*.099,.279,.37,.037,.043,s*.4);
  }
  feet(p,P.eye,.201,[-.19,.115],.054);
  const badge=leaf(p,'#56a75a',-.16,.418,-.082,.203,.087,.7);
  badge.rotation.x=.55;
  stamp(badge,P.cream,0,.093,.078,.016,.054);
  stamp(badge,P.cream,0,.093,.08,.05,.016);
}
function toad(p) {
  blob(p,'#e7ad40',0,.30,-.07,.405,.282,.42);
  blob(p,'#ffce62',0,.39,.219,.391,.206,.291);
  blob(p,'#ffe5a0',0,.287,.278,.328,.124,.241);
  for(const s of sides){
    blob(p,P.gold,s*.235,.546,.235,.139,.145,.126);
    stamp(p,P.cream,s*.242,.569,.329,.092,.088,s*.35);
    stamp(p,P.eye,s*.242,.575,.35,.051,.064,s*.35);
    blob(p,'#d99c39',s*.312,.18,-.181,.195,.161,.218);
    for(const z of [-.20,.223]) bead(p,'#ffcf68',s*.28,.061,z,.143,.064,.14);
  }
  stamp(p,P.ruby,0,.57,.30,.08,.097,0,6).rotation.x=-.64;
}
// 3.3.0 손님 (data/visitors.js). 산토끼: a long-eared tan hare with a cotton tail and long hind feet (the view stretches it through a leap). 스컹크: a
// low black skunk with two white stripes down its back, a white blaze, and a bushy tail curled up over it. 박쥐: a small violet bat, pointed ears and two
// scalloped wings; `down` is the wing beat's other pose (the view swaps the two by the clock, as the glider's spread wings).
function hare(p) {
  const fur='#c79d73', pale='#f2e3c8', dark='#8f6e4f';
  blob(p,P.white,0,.31,-.52,.12,.12,.12);
  blob(p,fur,0,.32,-.20,.27,.27,.40);
  blob(p,fur,0,.42,.16,.23,.23,.28);
  blob(p,pale,0,.27,.23,.16,.13,.19);
  for(const s of sides){
    blob(p,fur,s*.2,.24,-.24,.1,.17,.2);
    blob(p,dark,s*.2,.075,-.30,.085,.07,.27);
    bead(p,pale,s*.1,.07,.31,.06,.065,.105);
  }
  blob(p,fur,0,.58,.38,.19,.18,.23);
  blob(p,pale,0,.51,.55,.11,.08,.1);
  bead(p,'#d9776b',0,.54,.645,.042,.032,.032);
  for(const s of sides){
    const ear=group(p,s*.08,.69,.3);
    ear.rotation.set(-.4,0,-s*.17);
    blob(ear,fur,0,.2,0,.062,.21,.04);
    blob(ear,P.cheek,0,.2,.026,.032,.15,.02);
  }
  face(p,.097,.625,.545,.045);
}
function skunk(p) {
  const fur='#3d3945', stripe='#f5f1e6';
  sweep(p,fur,[[0,.3,-.4,.08,.08],[0,.46,-.6,.13,.12],[0,.68,-.62,.17,.15],[0,.88,-.5,.15,.13],[0,.96,-.36,.05,.05]],8);
  blob(p,stripe,0,.84,-.56,.05,.17,.07).rotation.x=-.5;
  blob(p,fur,0,.29,-.12,.3,.27,.45);
  blob(p,fur,0,.34,.3,.23,.21,.24);
  for(const s of sides){
    blob(p,stripe,s*.115,.51,-.12,.05,.035,.44);
    roundEar(p,s,.13,.54,.37,.075,fur);
  }
  blob(p,fur,0,.36,.5,.19,.17,.2);
  blob(p,stripe,0,.46,.5,.045,.04,.14);
  blob(p,'#e4dfe8',0,.3,.64,.1,.075,.09);
  bead(p,'#2a2630',0,.335,.72,.04,.03,.03);
  face(p,.09,.4,.62,.04);
  feet(p,'#2c2833',.17,[-.3,.22],.1);
}
function bat(p,down) {
  const body='#4c4068', wingC='#6a5a8c', rib='#3b3052';
  blob(p,body,0,.34,-.02,.12,.12,.2);
  blob(p,body,0,.38,.2,.12,.11,.12);
  for(const s of sides){
    const wing=group(p,s*.07,.38,-.02);
    wing.scale.x=s;
    wing.rotation.z=s*(down ? -.5 : .6);
    const skin=cutout(wing,wingC,[[0,.12],[.3,.34],[.62,.36],[.92,.2],[.78,.05],[.9,-.12],[.62,-.04],[.56,-.2],[.3,-.06],[0,-.14]],.03);
    skin.rotation.x=Math.PI/2;
    rod(wing,rib,[0,0,.02],[.9,0,.2],.02,.012,4);
    rod(wing,rib,[0,0,-.02],[.78,0,-.12],.018,.012,4);
    const ear=group(p,s*.065,.5,.22);
    ear.rotation.z=-s*.25;
    cutout(ear,body,[[-.045,0],[.045,0],[0,.14]],.035);
    stamp(p,'#ffe27a',s*.05,.405,.3,.032,.036,s*.4,6);
  }
  bead(p,'#2a2438',0,.36,.31,.035,.028,.026);
  bead(p,P.white,-.014,.325,.322,.011,.017,.01);
  bead(p,P.white,.014,.325,.322,.011,.017,.01);
}
const models={mouse,weasel,ant,hare,skunk,bat:p=>bat(p,false),bat_down:p=>bat(p,true),soldierAnt:p=>ant(p,true),snail:p=>snail(p,false),snail_cracked:p=>snail(p,true),raccoon,mole,mound,crow,caterpillar,butterfly,glider:p=>glider(p,false),glider_spread:p=>glider(p,true),beetle,hedgehog:p=>hedgehog(p,false),hedgehog_ball:p=>hedgehog(p,true),ladybug,toad};
// Body radii exclude long tails, outstretched wings and digging claws.
const bodyRadius={hare:.46,skunk:.5,bat:.3,bat_down:.3,mouse:.50,weasel:.53,ant:.31,soldierAnt:.40,snail:.49,snail_cracked:.49,raccoon:.50,mole:.46,mound:.46,crow:.43,caterpillar:.47,butterfly:.32,glider:.44,glider_spread:.44,beetle:.48,hedgehog:.49,hedgehog_ball:.42,ladybug:.36,toad:.47};
function buildEnemyGeometry(type) {
  const p=group();
  if(!Object.hasOwn(models,type)) throw new RangeError('Unknown forest animal '+type);
  models[type](p);
  const geometry=geometryOf(p), bounds=geometry.boundingBox;
  return {geometry,size:bodyRadius[type],height:bounds.max.y};
}
export function makeEnemyGeometry(type) {
  return cached('enemy:'+type,()=>buildEnemyGeometry(type));
}
function buildCrown() {
  const p=group();
  crown(p,0,0,0,.19);
  return geometryOf(p);
}
export function makeCrownGeometry() { return cached('crown',buildCrown); }

// v3.1.6 갑옷 변종: one accessory for the armoured mouse, weasel, raccoon and hedgehog, drawn as ONE shared instance layer (like the elite
// crowns): an acorn-cap helmet (scaled cap, ring of bark beads, stem) with two bark shoulder plates hanging at its sides. The origin is the
// helmet's base, so the view sets it on the head of each species (view/enemies.js PLATE_FIT).
function buildPlates() {
  const p=group();
  profile(p,'#93603c',0,0,0,[[.3,0],[.285,.06],[.25,.14],[.19,.21],[.1,.245],[0,.25]],10);
  profile(p,'#5d3b28',0,-.03,0,[[0,-.06],[.25,-.06],[.315,-.025],[.3,0]],10);
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    bead(p,'#c98c58',Math.sin(a)*.275,.07,Math.cos(a)*.275,.055,.045,.055);
  }
  rod(p,'#5a3d2b',[0,.24,0],[.02,.37,-.03],.045,.03,5);
  for(const s of sides){
    const plate=group(p,s*.34,-.1,-.02);
    plate.rotation.z=-s*.5;
    oval(plate,'#c08a58',0,0,0,.12,.17,.08,7,4);
    oval(plate,'#93603c',0,-.08,.015,.09,.09,.07,6,3);
    oval(plate,'#d9a672',0,.05,.06,.05,.06,.03,6,3);
  }
  return geometryOf(p,false);
}
export function makePlateGeometry() { return cached('plates',buildPlates); }
