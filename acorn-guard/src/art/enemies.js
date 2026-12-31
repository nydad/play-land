import * as THREE from 'three';
import { cached } from './rig.js';
import { PAL as P } from './palette.js';
import { group, oval, rod, sweep, leaf, piece, profile, geometryOf, sides, TAU } from './geo.js';
import { face, glare, stamp, cutout, sack, crown } from './details.js';

const blob=(p,c,x,y,z,w,h,d)=>oval(p,c,x,y,z,w,h,d,8,4);
const bead=(p,c,x,y,z,w,h,d)=>oval(p,c,x,y,z,w,h,d,6,3);
function feet(p,c,width,zs,r=.12) {
  for(const z of zs) for(const s of sides) bead(p,c,s*width,r*.65,z,r,r*.66,r*1.35);
}
function roundEar(p,s,x,y,z,r,c) {
  const g=group(p,s*x,y,z);
  g.rotation.z=-s*.35;
  blob(g,c,0,0,0,r,r*1.05,r*.51);
  stamp(g,'#7d5450',0,.009,r*.44,r*.62,r*.66);
}
function mouse(p) {
  const fur='#8e86a3';
  sweep(p,'#a9717c',[[0,.19,-.15,.053,.052],[.10,.18,-.56,.045,.043],[.28,.25,-.72,.036,.033],[.39,.36,-.7,.016,.016]],6);
  blob(p,fur,0,.32,-.09,.34,.31,.4);
  blob(p,fur,0,.48,.17,.36,.32,.32);
  for(const s of sides) roundEar(p,s,.265,.7,.11,.17,fur);
  blob(p,'#cdbcc4',0,.4,.4,.22,.145,.15);
  face(p,.16,.52,.438,.066);
  bead(p,'#755768',0,.446,.54,.065,.047,.051);
  feet(p,'#c7929d',.21,[-.21,.18],.10);
}
function weasel(p) {
  const fur='#bf8650';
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
  const fur='#9c6446', membrane='#cf9a6c';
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
    glare(body,side,.1,.362,soldier?.474:.466,.066,.40);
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
  const mint='#8aa877', shell='#8f5688';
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
    sweep(center,'#c98fae',rings,4,[1,0,0]);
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
    glare(p,s,.166,.68,.47,.058,.4);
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
  bead(p,'#8d5b5c',0,.393,.549,.11,.075,.079);
  face(p,.156,.491,.426,.053);
  for(const s of sides){
    blob(p,'#b8787a',s*.32,.15,.21,.18,.12,.20);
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
    glare(p,s,.142,.458,.405,.06,.6);
    const tail=blob(p,'#39415f',s*.074,.192,-.39,.09,.06,.26);
    tail.rotation.y=s*.23;
  }
  sweep(p,'#efbb50',[[0,.403,.39,.12,.063],[0,.38,.53,.11,.053],[0,.353,.659,.008,.008]],7);
  feet(p,P.brass,.11,[.03],.075);
}
function caterpillar(p) {
  for(let i=0;i<5;i++){
    const z=-.45+i*.196, y=.211+.055*Math.sin(i*1.7);
    blob(p,i%2 ? '#7aa648' : '#5f944b',0,y,z,.227,.20,.21);
    for(const s of sides) {
      bead(p,'#e9d359',s*.177,y+.075,z,.069,.067,.065);
      bead(p,P.bark,s*.145,.054,z,.061,.052,.07);
    }
  }
  blob(p,'#86ad55',0,.336,.37,.255,.25,.22);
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
    glare(p,s,.17,.37,.437,.058,.6);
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
    glare(p,s,.099,.278,.358,.055,.4);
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
    blob(ear,'#8a5f58',0,.2,.026,.032,.15,.02);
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
// 3.5.0 손님 ("몬스터 종류 4~6개 정도 특색있게 추가해줘"), each told apart by one silhouette. 쇠똥구리: a glossy blue-black dung beetle in a
// handstand, head low at the back (-z) and its hind legs up on the snowball the view rolls ahead of it (+z, at bodyRadius + the ball's radius).
// 지렁이: a pink legless tube with a darker saddle band and pale segment rings (the caterpillar is green and legged). 고라니: a grey-brown deer
// in its winter coat, long thin legs, big round ears, no antlers and the two white fangs. 오소리: low and wide, grey back, black legs and head
// with one white blaze from nose to crown and white cheek stripes (the raccoon's mask runs across, the badger's stripes run along).
// 청개구리: a small lime frog sitting up, two eyes bulging on top and a wide smile; its throat sac is the shared `frogSac` layer.
// Surface points along the top (x = 0) or the side (height y) of an ellipsoid at centre c, radii r, lifted k: the badger's stripes lie on its head.
const over=(c,r,a,k=1.04)=>[0,c[1]+r[1]*Math.sin(a)*k,c[2]+r[2]*Math.cos(a)*k];
const beside=(c,r,s,y,a,k=1.03)=>{const q=Math.sqrt(Math.max(0,1-((y-c[1])/r[1])**2))*k;return [s*r[0]*q*Math.sin(a),y,c[2]+r[2]*q*Math.cos(a)];};
function dungBeetle(p) {
  const ink='#1b1f2e';
  // The domed elytra tip up toward the ball (rear, +z, raised), a seam down the middle and one gloss streak on each half.
  const shell=group(p,0,.34,.02);
  shell.rotation.x=-.32;
  oval(shell,'#2b3350',0,0,0,.29,.23,.33,10,5);
  sweep(shell,ink,[-.29,-.16,0,.16,.29].map(z=>[0,.238*Math.sqrt(1-(z/.33)**2),z,.012,.008]),4);
  for(const s of sides) bead(shell,'#5a6fa8',s*.12,.19,-.02,.035,.04,.17);
  blob(p,'#232a42',0,.27,-.29,.21,.15,.15);
  // The head looks back along -z: built in a turned frame so its own front is +z there. A rake of four teeth (the clypeus) and short clubbed antennae.
  const head=group(p,0,.15,-.45);
  head.rotation.y=Math.PI;
  blob(head,ink,0,0,0,.16,.09,.14);
  const rake=group(head,0,-.035,.1);
  rake.rotation.x=Math.PI/2-.35;
  cutout(rake,ink,[[-.14,0],[.14,0],[.155,.05],[.115,.115],[.075,.07],[.037,.125],[0,.08],[-.037,.125],[-.075,.07],[-.115,.115],[-.155,.05]],.018);
  face(head,.072,.035,.108,.03);
  for(const s of sides){
    rod(head,ink,[s*.06,.05,.08],[s*.15,.12,.16],.014,.012,4);
    bead(head,'#d9a441',s*.155,.125,.165,.035,.03,.04);
  }
  // Six legs: the front pair braces on the ground behind the head, the middle pair stands out at the sides, the hind pair reaches up onto the ball.
  for(const s of sides){
    sweep(p,ink,[[s*.12,.17,-.3,.03,.03],[s*.3,.2,-.4,.03,.028],[s*.33,.015,-.56,.026,.016]],4,[0,0,1]);
    sweep(p,ink,[[s*.15,.18,-.06,.03,.03],[s*.38,.24,-.02,.03,.028],[s*.44,.015,.06,.016,.014]],4,[0,0,1]);
    sweep(p,ink,[[s*.13,.3,.2,.032,.03],[s*.33,.34,.27,.03,.028],[s*.12,.46,.42,.018,.016]],4,[0,0,1]);
    bead(p,ink,s*.12,.46,.42,.035,.03,.03);
  }
}
// The snowball the beetle rolls: lumps of packed snow, specks of twig and one stuck leaf. A ball of radius .5 centred at (0,.5,0) with nothing
// below the ground, so the view spins it about that centre.
function snowball(p) {
  oval(p,'#f4f7fb',0,.5,0,.5,.5,.5,12,6);
  for(const [x,y,z] of [[.55,.35,.76],[-.8,.45,.4],[-.2,.9,-.4],[.7,-.3,-.65],[-.45,-.25,.86]]) {
    const l=Math.hypot(x,y,z);
    blob(p,'#dfe8f3',.46*x/l,.5+.46*y/l,.46*z/l,.11,.09,.11);
  }
  for(const [x,y,z] of [[-.3,.5,.81],[.86,.45,-.2],[-.5,-.1,-.86]]) {
    const l=Math.hypot(x,y,z);
    bead(p,'#6b4f3a',.5*x/l,.5+.5*y/l,.5*z/l,.07,.022,.025).rotation.y=x*2;
  }
  leaf(p,'#86c44e',.16,.96,.1,.24,.075,-.6);
}
function worm(p) {
  const pink='#c0727f', ring='#d9a0a8', saddle='#93475c';
  // One tapered tube with a gentle S. Each pale ring is three close sections (pink, pale, pink) so the band wraps all the way round; the
  // saddle (clitellum) is a swollen darker stretch of the same tube with crisp ends.
  const tube=[[.03,.12,-.55,.055,.05],[.02,.125,-.43,.08,.075],[.012,.127,-.4,.085,.08,ring],[.002,.129,-.37,.088,.084],[-.025,.132,-.23,.1,.096],
    [-.026,.134,-.2,.103,.098,ring],[-.025,.136,-.17,.106,.1],[0,.14,0,.115,.11],[.008,.141,.07,.115,.11],[.01,.141,.085,.127,.122,saddle],
    [.022,.142,.235,.125,.118,saddle],[.024,.141,.25,.112,.102],[.03,.14,.28,.11,.1],[.022,.137,.35,.1,.094],
    [.018,.136,.38,.098,.092,ring],[.013,.135,.41,.094,.09],[0,.13,.5,.08,.078]];
  sweep(p,pink,tube,7);
  bead(p,pink,0,.14,.57,.085,.08,.085);
  face(p,.055,.165,.632,.028);
}
function waterDeer(p) {
  const coat='#9c8670', leg='#6e5c4a', hoof='#3a2f27';
  oval(p,coat,0,.62,-.05,.26,.24,.46,9,5);
  blob(p,'#e8dcc8',0,.52,0,.2,.12,.34);
  for(const s of sides){
    blob(p,coat,s*.13,.6,-.3,.1,.16,.16);
    for(const z of [-.32,.23]){
      rod(p,leg,[s*.13,.56,z],[s*.13,.05,z+.02],.048,.03,6);
      bead(p,hoof,s*.13,.035,z+.03,.04,.035,.05);
    }
  }
  // A short tail with a white underside.
  blob(p,coat,0,.74,-.49,.06,.08,.06).rotation.x=-.5;
  bead(p,'#fffaf0',0,.7,-.52,.04,.05,.035);
  rod(p,coat,[0,.7,.25],[0,.98,.36],.12,.085,7);
  blob(p,coat,0,1.02,.38,.165,.155,.21);
  blob(p,'#d9ccb6',0,.955,.53,.085,.075,.095);
  bead(p,'#2a2420',0,.985,.615,.044,.034,.026);
  for(const s of sides){
    roundEar(p,s,.11,1.16,.31,.115,coat);
    // 고라니's trademark: two small white fangs hanging below the upper lip.
    rod(p,'#fffaf0',[s*.035,.925,.565],[s*.045,.835,.585],.015,.004,4);
  }
  face(p,.085,1.06,.552,.042);
}
function badger(p) {
  const fur='#8f8b84', ink='#2b2826', white='#f5f2ea', foot='#2e2b2a';
  oval(p,fur,0,.3,-.05,.36,.22,.5,9,5);
  oval(p,'#b9b4aa',0,.24,-.05,.37,.13,.45,9,4);
  bead(p,fur,0,.32,-.55,.07,.06,.1).rotation.x=.5;
  // Short black legs, the front paws with pale digging claws.
  for(const s of sides) for(const z of [-.34,.26]){
    bead(p,foot,s*.23,.13,z,.09,.13,.1);
    bead(p,foot,s*.24,.05,z+.04,.09,.05,.12);
    if(z>0) for(let i=-1;i<=1;i++) rod(p,'#e6dccb',[s*.24+i*.045,.035,z+.12],[s*.24+i*.05,.012,z+.19],.02,.004,3);
  }
  // A wedge head: a round skull and a narrow snout.
  const skull=[0,.34,.40], skullR=[.17,.15,.2], snout=[0,.29,.56], snoutR=[.085,.075,.11];
  blob(p,ink,...skull,...skullR);
  blob(p,ink,...snout,...snoutR);
  bead(p,'#141212',0,.315,.668,.042,.033,.03);
  // One white blaze from the nose over the crown, and a white stripe along each cheek under the eye.
  // Each row: the part it lies on, the angle round it (and the cheek's height), and the stripe's half-width there.
  const blaze=[[snout,snoutR,.35,.022],[snout,snoutR,.9,.032],[snout,snoutR,1.35,.04],[skull,skullR,.95,.05],[skull,skullR,1.45,.055],
    [skull,skullR,1.95,.05],[skull,skullR,2.4,.03]];
  const cheek=[[snout,snoutR,.275,.75,.015],[snout,snoutR,.28,1.25,.025],[skull,skullR,.3,.95,.035],[skull,skullR,.31,1.4,.04],[skull,skullR,.32,1.95,.03]];
  sweep(p,white,blaze.map(([c,r,a,w])=>[...over(c,r,a),w,.012]),6);
  for(const s of sides){
    sweep(p,white,cheek.map(([c,r,y,a,w])=>[...beside(c,r,s,y,a),w,.012]),6,[0,1,0]);
    // Small round ears rimmed in white.
    const ear=group(p,s*.12,.47,.34);
    ear.rotation.z=-s*.35;
    blob(ear,white,0,0,0,.07,.072,.035);
    bead(ear,ink,0,-.008,.012,.052,.054,.03);
  }
  face(p,.08,.4,.555,.035);
}
function treeFrog(p) {
  const lime='#86d84a', leg='#74c43c', pad='#b8f07a';
  // Sitting up: the body tips its front up a little; the eyes bulge on top and the smile runs across the front.
  const body=group(p,0,0,0);
  body.rotation.x=-.18;
  oval(body,lime,0,.22,0,.26,.2,.3,10,5);
  blob(body,'#e8f8c8',0,.15,.1,.2,.1,.22);
  for(const s of sides){
    bead(body,lime,s*.13,.36,.15,.09,.08,.09);
    stamp(body,P.white,s*.167,.37,.231,.058,.058,s*.43,8);
  }
  face(body,.169,.372,.236,.043);
  const smile=[-.14,-.07,0,.07,.14].map(x=>{const y=.2+.035*(x/.14)**2, q=1-(x/.26)**2-((y-.22)/.2)**2;return [x,y,.3*Math.sqrt(q)+.004,.009,.007];});
  sweep(body,'#3f7a22',smile,4);
  // Folded hind legs at the sides, long feet forward; small front legs; a pale pad on every toe.
  for(const s of sides){
    blob(p,leg,s*.2,.14,-.12,.12,.1,.17);
    bead(p,leg,s*.25,.035,.02,.07,.03,.14);
    rod(p,leg,[s*.13,.16,.2],[s*.16,.03,.28],.04,.03,5);
    for(const [x,z] of [[.2,.17],[.25,.17],[.3,.14]]) bead(p,pad,s*x,.025,z,.025,.02,.025);
    for(const [x,z] of [[.12,.33],[.165,.34],[.2,.31]]) bead(p,pad,s*x,.025,z,.022,.02,.022);
  }
}
// 3.7.0 솔숲 제비: a slim navy bird in flight, long wings swept back, a forked tail, a white breast and a brick-red face (no feet: it never
// lands). No more vertices than the crow.
function swallow(p) {
  const navy='#283467', wing='#1f2a57';
  blob(p,navy,0,.27,-.04,.15,.13,.34);
  blob(p,'#f3eee4',0,.22,.05,.12,.09,.22);
  blob(p,navy,0,.36,.22,.15,.14,.14);
  stamp(p,'#c8462f',0,.31,.345,.085,.06,0,7);
  for(const s of sides) {
    const w=crowWing(p,s,wing);
    w.position.set(s*.09,.31,-.02);
    w.rotation.y=s*.62;
    w.scale.set(s*.92,1,.62);
    stamp(p,P.cream,s*.085,.395,.32,.04,.042,s*.6,6);
    stamp(p,P.eye,s*.087,.398,.333,.024,.028,s*.6,6);
    rod(p,navy,[s*.025,.25,-.33],[s*.13,.21,-.66],.04,.006,5);
  }
  sweep(p,'#2a2220',[[0,.345,.34,.035,.028],[0,.335,.43,.004,.004]],5);
}
// 3.8.0 봄숲 수달: the weasel's shape stretched long and low, glossy brown with a cream chest and muzzle, small round ears, a dark nose and a broad
// flat tail. Coarse spheres (≤ 300 vertices: a squad of twelve swims in at once).
function otter(p) {
  const fur='#7a4c30', cream='#f1dcb8', low=(c,x,y,z,w,h,d)=>oval(p,c,x,y,z,w,h,d,5,2);
  sweep(p,fur,[[0,.2,-.42,.13,.08],[0,.15,-.7,.12,.05],[0,.11,-.94,.03,.02]],4);
  oval(p,fur,0,.25,-.06,.25,.21,.5,7,4);
  oval(p,cream,0,.22,.27,.18,.15,.16,5,3);
  oval(p,fur,0,.36,.43,.21,.18,.21,7,4);
  oval(p,cream,0,.32,.59,.14,.085,.1,5,3);
  low('#3a2418',0,.36,.69,.045,.035,.035);
  for(const s of sides) { low(fur,s*.15,.49,.38,.06,.055,.035); low(P.bark,s*.15,.08,.22,.07,.06,.1); low(P.bark,s*.15,.08,-.33,.075,.06,.11); }
  face(p,.1,.43,.6,.042,false);
}
// 3.8.0 봄숲: the water boots the otter king leaves on its spot at its exit (view/enemies.js), a pair of yellow rubber boots side by side.
function bootsPickup(p) {
  for(const s of sides){
    const x=s*.17;
    rod(p,'#f0a80c',[x,.08,0],[x,.5,-.02],.1,.11,8);
    oval(p,'#f0a80c',x,.1,.1,.11,.09,.18,8,4);
    oval(p,'#5a3d2b',x,.025,.06,.12,.03,.21,8,3);
    rod(p,'#ffd54a',[x,.48,-.02],[x,.55,-.02],.118,.118,8);
  }
}
// 3.9.0 솔숲: the 깃털 어깨받이 the eagle leaves on its spot at its exit (view/enemies.js): the hero's pad (art/hero.js buildFeatherPad) at pickup
// size, a leather pad and three white feathers with blue tips fanned up from it, leaning back so the fan reads from the play camera.
function featherPickup(p) {
  oval(p,'#9a6340',0,.08,0,.2,.08,.2,10,5);
  for(const a of [-.55,0,.55]) {
    const dx=Math.sin(a),dy=Math.cos(a),at=(t,w,h,c)=>[.62*t*dx,.1+.6*t*dy,-.06-.22*t*t,w,h,...(c ? [c] : [])];
    sweep(p,'#ffffff',[at(0,.04,.02),at(.35,.13,.026),at(.75,.11,.024,'#4f86c6'),at(1,.02,.012,'#4f86c6')],6,[dy,-dx,.9]);
  }
  oval(p,'#ffcf54',0,.15,.12,.055,.05,.055,5,3);
}
// 3.9.0 꽃밭 도롱뇽: a long, low salamander, near black with bright orange spots down its back and tail, a long tail tapering along the ground, four
// splayed legs and a broad flat head (not a snail: no shell, the tail as long as the body).
function salamander(p) {
  const skin='#33292a', spot='#ff8a24', belly='#f0a64a', low=(c,x,y,z,w,h,d)=>oval(p,c,x,y,z,w,h,d,5,2);
  sweep(p,skin,[[0,.13,-.28,.14,.09],[0,.11,-.6,.1,.065],[0,.08,-.88,.055,.04],[0,.06,-1.08,.015,.012]],5);
  oval(p,skin,0,.15,0,.21,.13,.38,7,4);
  oval(p,belly,0,.08,.02,.17,.06,.32,6,3);
  oval(p,skin,0,.16,.42,.18,.1,.18,7,4);
  for(const [x,y,z] of [[.09,.265,.12],[-.1,.26,-.06],[.08,.255,-.22],[-.07,.265,.26],[0,.25,.44],[.05,.18,-.46],[-.04,.14,-.7]]) low(spot,x,y,z,.055,.022,.055);
  for(const s of sides) { low(skin,s*.22,.05,.2,.1,.04,.05); low(skin,s*.22,.05,-.2,.1,.04,.05); low(spot,s*.27,.04,.24,.035,.02,.035); }
  face(p,.09,.22,.52,.035);
}
// 3.9.0 꽃밭: the flower basket the 꽃사마귀 여왕 leaves on its spot at its exit (view/enemies.js), a woven basket brimming with flowers.
function basketPickup(p) {
  profile(p,'#c98f4e',0,0,0,[[.18,0],[.26,.06],[.3,.3],[.31,.36]],10);
  profile(p,'#9b6532',0,0,0,[[.31,.33],[.34,.37],[.3,.4]],10);
  rod(p,'#9b6532',[-.29,.38,0],[0,.72,0],.025,.025,5);
  rod(p,'#9b6532',[0,.72,0],[.29,.38,0],.025,.025,5);
  for(const [x,z,c] of [[-.12,.05,'#ff8fc0'],[.12,-.06,'#ffd84f'],[0,.13,'#ffffff'],[.1,.12,'#c58bff'],[-.08,-.12,'#ff8fc0'],[.02,-.02,'#ff6f9a']]) {
    oval(p,c,x,.42,z,.08,.05,.08,6,3);
    oval(p,'#ffd84f',x,.46,z,.025,.02,.025,4,2);
  }
}
// 4.0.0 풍차 언덕 거북: a low green dome of a shell (a profile, its plates a ring of lighter beads and a pale rim), a round head out front and four
// stubby legs. Shelled (turtle_shell) the head and legs are drawn in: the dome alone, a little lower. Coarse (≤ 300 vertices a pose, as the otter).
function turtle(p,shelled=false) {
  const shell='#4f7d3a', plate='#7fae55', rim='#d9c98a', skin='#8fae6a', low=(c,x,y,z,w,h,d)=>oval(p,c,x,y,z,w,h,d,5,2);
  const y=shelled ? -.06 : 0;
  profile(p,shell,0,.12+y,0,[[.44,0],[.42,.12],[.33,.27],[.17,.36],[0,.38]],8);
  profile(p,rim,0,.08+y,0,[[.4,0],[.46,.03],[.44,.07]],8);
  for(let i=0;i<4;i++){ const a=(i+.5)*TAU/4; low(plate,Math.sin(a)*.22,.42+y,Math.cos(a)*.22,.1,.03,.1); }
  low(plate,0,.5+y,0,.1,.03,.1);
  if (shelled) return;
  oval(p,skin,0,.24,.5,.15,.13,.16,6,3);
  face(p,.08,.29,.61,.035);
  for(const s of sides) for(const z of [.26,-.26]) low(skin,s*.3,.08,z,.09,.08,.1);
}
// 4.0.0 풍차 언덕: the 바람개비 the 큰뿔 사슴 leaves on its spot at its exit (view/enemies.js), a paper pinwheel of four colours on a stick.
function pinwheelPickup(p) {
  rod(p,P.wood,[0,0,0],[0,.72,0],.028,.024,5);
  const wheel=group(p,0,.74,.05);
  for(const [i,c] of ['#ff8fc0','#ffd84f','#7fd0ff','#9be07a'].entries()){
    const vane=group(wheel); vane.rotation.z=i*Math.PI/2;
    cutout(vane,c,[[0,0],[.26,.04],[.18,.24]],.02);
  }
  oval(wheel,'#ffffff',0,0,.03,.035,.035,.03,6,3);
}
// The tree frog's throat sac, a white ball (radius .5, centred at (0,.5,0)) the view tints with the colour of the tower family it last took on.
function frogSac(p) { oval(p,'#ffffff',0,.5,0,.5,.5,.5,10,5); }
const models={mouse,weasel,ant,hare,skunk,bat:p=>bat(p,false),bat_down:p=>bat(p,true),soldierAnt:p=>ant(p,true),snail:p=>snail(p,false),snail_cracked:p=>snail(p,true),raccoon,mole,mound,crow,caterpillar,butterfly,glider:p=>glider(p,false),glider_spread:p=>glider(p,true),beetle,hedgehog:p=>hedgehog(p,false),hedgehog_ball:p=>hedgehog(p,true),ladybug,toad,
  dungBeetle,snowball,worm,waterDeer,badger,treeFrog,frogSac,swallow,otter,bootsPickup,featherPickup,salamander,basketPickup,turtle:p=>turtle(p,false),turtle_shell:p=>turtle(p,true),pinwheelPickup};
// Body radii exclude long tails, outstretched wings and digging claws.
const bodyRadius={hare:.46,skunk:.5,bat:.3,bat_down:.3,mouse:.50,weasel:.53,ant:.31,soldierAnt:.40,snail:.49,snail_cracked:.49,raccoon:.50,mole:.46,mound:.46,crow:.43,caterpillar:.47,butterfly:.32,glider:.44,glider_spread:.44,beetle:.48,hedgehog:.49,hedgehog_ball:.42,ladybug:.36,toad:.47,
  dungBeetle:.45,snowball:.5,worm:.45,waterDeer:.5,badger:.5,treeFrog:.4,frogSac:.5,swallow:.42,otter:.5,bootsPickup:.4,featherPickup:.4,salamander:.42,basketPickup:.4,turtle:.46,turtle_shell:.46,pinwheelPickup:.4};
// 5.0.0 the raiders' stance: a head about an eighth smaller, carried a little lower, over shoulders and forelegs that spread wider. It bends the finished
// mesh (no new part, no new vertex), so the parts that overlap move together. Per species: the head's centre [y, z] and its reach (model units).
const STANCE={mouse:[.52,.20,.42],weasel:[.58,.34,.36],raccoon:[.68,.22,.42],mole:[.45,.22,.38],glider:[.48,.24,.36],glider_spread:[.48,.24,.36],hare:[.62,.36,.40],skunk:[.40,.46,.32],
  crow:[.42,.24,.32],hedgehog:[.29,.40,.32],waterDeer:[1.02,.40,.30],badger:[.33,.44,.30],otter:[.38,.48,.32],beetle:[.35,.32,.30],caterpillar:[.35,.40,.28]};
function brace(geometry,hy,hz,reach) {
  const at=geometry.attributes.position, step=(a,b,v)=>{const k=Math.min(1,Math.max(0,(v-a)/(b-a)));return k*k*(3-2*k);};
  for(let i=0;i<at.count;i++){
    let x=at.getX(i), y=at.getY(i), z=at.getZ(i);
    const head=1-step(reach*.75,reach*1.25,Math.hypot(x*.8,y-hy,z-hz));
    const chest=Math.exp(-(((z-hz+reach*.85)/(reach*.62))**2))*(1-head);
    x*=1-.13*head+.17*chest;
    y=y-(y-hy)*.12*head-.035*head+.05*y*chest;
    z-=(z-hz)*.10*head;
    at.setXYZ(i,x,y,z);
  }
  at.needsUpdate=true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}
function buildEnemyGeometry(type) {
  const p=group();
  if(!Object.hasOwn(models,type)) throw new RangeError('Unknown forest animal '+type);
  models[type](p);
  const geometry=geometryOf(p);
  if(STANCE[type]) brace(geometry,...STANCE[type]);
  const bounds=geometry.boundingBox;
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
