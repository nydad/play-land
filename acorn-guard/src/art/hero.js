import * as THREE from 'three';
import { instance,pack } from './rig.js';
import { PAL as P } from './palette.js';
import { group, joint, piece, oval, rod, profile, sweep, eyes, sides, TAU, bake, MAT } from './geo.js';
import { ear, stamp, cutout } from './details.js';

// 3.1.3 hero looks (3.2.0: stage 0 to 6 at levels 1, 5, 10, 15, 20, 25, 29). The hero level and the season add parts on extra
// joints of the same skinned mesh and the same enamel material, so they cost no draw call. A part is shown by
// scaling its joint 1 and hidden by scaling it 0 (a hidden joint collapses its vertices to a point).
const RED='#d63a48', SNOW='#f6fbff', SNOW_SHADE='#d6e6f2', CAPE='#4a9a52', GLINT='#ffd86a', ICE='#8ec5ef', FUR='#f1f5f8';
const POP=.55, POSE=1.3, HOP=.5, OVERSHOOT=1.70158;
// easeOutBack: 0 to 1 with a small overshoot, so a new part pops onto the hero.
const pop=u=>1+(OVERSHOOT+1)*(u-1)**3+OVERSHOOT*(u-1)**2;

function fork(p) {
  rod(p,P.bark,[0,-.055,0],[0,.15,0],.039,.036);
  for(const s of sides) {
    rod(p,P.woodLight,[0,.12,0],[s*.088,.269,0],.04,.029);
    rod(p,P.cream,[s*.087,.236,0],[s*.088,.269,0],.036,.035);
    rod(p,'#664345',[s*.088,.251,.018],[0,.19,.038],.014,.014,6);
  }
  oval(p,P.barkDark,0,.19,.038,.033,.022,.019,8,4);
}
function helmet(p) {
  const hat=group(p,0,.147,-.02);
  hat.rotation.x=-.17;
  hat.scale.z=.86;
  profile(hat,'#936047',0,0,0,[[0,-.01],[.394,-.012],[.403,.034],[.38,.115],[.313,.19],[.203,.246],[.074,.269],[0,.268]],20);
  profile(hat,P.gold,0,0,0,[[.387,-.021],[.413,-.011],[.415,.017],[.4,.028]],20,MAT.metal);
  for(let j=0;j<2;j++) for(let i=0;i<10;i++){
    const angle=(i+j*.5)*TAU/10, rr=j ? .330 : .391;
    const scale=group(hat,rr*Math.sin(angle),j ? .166 : .08,rr*Math.cos(angle));
    scale.rotation.set(-(.35+j*.35),angle,0,'YXZ');
    cutout(scale,j ? '#b68051' : '#80513b',[[-.108,.034],[-.088,-.014],[0,-.055],[.088,-.014],[.108,.034],[0,.052]],.026);
  }
  sweep(hat,P.barkDark,[[0,.245,0,.046,.044],[.021,.321,-.019,.040,.038],[.07,.354,-.035,.028,.027]],8);
}
// The scarf is drawn twice, blue (levels 1 to 4) and red (level 5 up), each on its own joint. Static pieces sit on a
// joint at the neck ring's centre, so a part that pops in grows from where it lives.
const SCARF_AT=[0,.683,.023], SCARF_TAIL_AT=[.163,.69,-.035];
function scarfCollar(p,color,seg=20,rows=8) {
  const [ox,oy,oz]=SCARF_AT;
  oval(p,color,0,0,0,.273,.096,.256,seg,rows);
  const bib=group(p,.125-ox,.654-oy,.217-oz);
  bib.rotation.set(-.27,.28,-.20);
  cutout(bib,color,[[-.09,.057],[.096,.065],[.119,-.147],[.052,-.194],[.009,-.165],[-.047,-.20]],.030);
  const seam=cutout(bib,P.white,[[-.062,-.084],[.107,-.066],[.113,-.098],[-.055,-.117]],.005);
  seam.position.z=.027;
  oval(p,color,.158-ox,.69-oy,.174-oz,.092,.078,.085);
}
function scarfTail(p,color) {
  sweep(p,color,[[0,0,0,.066,.034],[.11,-.068,-.06,.082,.038],[.208,-.091,-.13,.078,.035],[.266,-.084,-.18,.077,.029,P.white],[.294,-.092,-.204,.072,.026,P.white],[.356,-.098,-.243,.061,.018,color],[.40,-.086,-.26,.018,.009]],8,[0,1,0]);
}
// Level 5: an acorn medal pinned on the chest over a red ribbon.
function buildMedal(p) {
  for(const s of sides) {
    const tail=group(p,s*.034,-.1,-.004);
    tail.rotation.z=s*.2;
    cutout(tail,RED,[[-.03,.05],[.03,.05],[.032,-.052],[0,-.026],[-.032,-.052]],.012);
  }
  oval(p,P.gold,0,0,.004,.074,.074,.02,10,4,MAT.metal);
  const nut=group(p,0,-.004,.018);
  profile(nut,'#c98148',0,-.04,0,[[0,-.045],[.036,-.026],[.043,.014]],7);
  profile(nut,P.bark,0,-.04,0,[[.045,.01],[.042,.04],[.02,.058],[0,.06]],7);
}
// Level 10: a bark-and-plank breastplate (the plate is an ellipsoid hugging the chest) and a red feather on the helmet.
const PLATE={rx:.215,ry:.21,rz:.16};
function buildPlate(p) {
  oval(p,P.wood,0,0,0,PLATE.rx,PLATE.ry,PLATE.rz,14,8);
  const surface=(x,y)=>PLATE.rz*Math.sqrt(Math.max(0,1-(x/PLATE.rx)**2-(y/PLATE.ry)**2))+.006;
  for(const x of [-.075,.075]) {
    const rings=[.15,.06,-.04,-.12].map(y=>[x,y,surface(x,y),.011,.008]);
    sweep(p,P.barkDark,rings,5,[1,0,0]);
  }
  const band=[-.12,0,.12].map((x,i)=>{const y=-.06-.02*(1-Math.abs(i-1));return [x,y,surface(x,y),.036,.007];});
  sweep(p,P.woodLight,band,5,[0,1,0]);
}
function buildFeather(p) {
  const rings=[[0,0,0,.03,.012,RED],[0,.075,-.04,.048,.013,RED],[0,.15,-.115,.056,.013,'#f08a7e'],[0,.205,-.2,.05,.012,'#fff0ce'],[0,.222,-.292,.03,.009,P.white]];
  sweep(p,RED,rings,6,[0,0,1]);
}
// Level 15: a green cape with a gold hem. Two curved shells hang on hinged joints behind the shoulders (hinge at the
// cape's back surface, so the hem swings out instead of lifting).
const CAPE_AXIS=-.014, CAPE_JOINT=[.70,-.22], CAPE_HEM=[.57,-.22], CAPE_ARC=1.42;
const bodyRadius=y=>.258*Math.sqrt(Math.max(.05,1-((y-.51)/.34)**2));
function capeShell(p,at,y0,y1,flare0,flare1,color) {
  const rows=[0,.5,1].map(k=>{const y=y0+(y1-y0)*k;return [y,bodyRadius(y)+.05+flare0+(flare1-flare0)*k];});
  const outer=rows.map(([y,r])=>[r,y]), inner=[...rows].reverse().map(([y,r])=>[r-.02,y]);
  const points=[...outer,...inner,outer[0]].map(([r,y])=>new THREE.Vector2(r,y));
  const cloth=piece(p,new THREE.LatheGeometry(points,12,Math.PI-CAPE_ARC,CAPE_ARC*2),color,0,-at[0],CAPE_AXIS-at[1]);
  cloth.scale.z=.84;
  // Gold edging down both front edges.
  for(const side of sides) {
    const edge=rows.map(([y,r])=>{
      const a=Math.PI+side*CAPE_ARC;
      return [r*Math.sin(a)-side*.004,y-at[0],CAPE_AXIS-at[1]+.84*r*Math.cos(a),.013,.013];
    });
    sweep(p,P.gold,edge,5,[0,0,1],MAT.metal);
  }
}
function capeTrim(p,at,y,flare) {
  const r=bodyRadius(y)+.05+flare;
  const points=[[r-.006,y-.018],[r+.014,y-.018],[r+.014,y+.02],[r-.006,y+.02],[r-.006,y-.018]].map(([a,b])=>new THREE.Vector2(a,b));
  const band=piece(p,new THREE.LatheGeometry(points,12,Math.PI-CAPE_ARC,CAPE_ARC*2),P.gold,0,-at[0],CAPE_AXIS-at[1],MAT.metal);
  band.scale.z=.84;
}
// Level 20: a golden acorn crown around the helmet. The hat joints keep the helmet's tilt; the squash sits outside them.
function hatJoint(head,name) {
  const j=joint(head,name,0,.147,-.02);
  j.rotation.x=-.17;
  const inner=group(j);
  inner.scale.z=.86;
  return [j,inner];
}
function buildCrown(p) {
  // A ring that follows the dome near its top and five tall prongs with gold bead tips.
  profile(p,P.gold,0,0,0,[[.292,.19],[.262,.222],[.236,.252],[.224,.246],[.252,.218],[.28,.188],[.292,.19]],14,MAT.metal);
  for(let i=0;i<5;i++) {
    const a=i*TAU/5, r=.255;
    const prong=group(p,r*Math.sin(a),.225,r*Math.cos(a));
    prong.rotation.set(-.12,a,0,'YXZ');
    cutout(prong,'#ffcf54',[[-.09,-.02],[.09,-.02],[.04,.2],[-.04,.2]],.024,MAT.metal);
    oval(prong,'#fff0af',0,.225,0,.043,.056,.043,5,3,MAT.metal);
  }
}
// Level 25: a winter fur cloak. A snow-white fur mantle hangs over the green cape's shoulders (it is a child of the cape joint, so it swings
// with it), a fluffy ruff rings the neck, and the red scarf gives way to an icy blue one.
function buildMantle(p) {
  // Positions are written in body space, as capeShell does, and moved to the cape joint they hang from.
  capeShell(p,CAPE_JOINT,.60,.745,.05,.07,FUR);
  for(let i=0;i<9;i++) {
    const a=Math.PI+(i/8-.5)*2*CAPE_ARC*.92, r=bodyRadius(.62)+.13;
    oval(p,i%2?FUR:SNOW_SHADE,r*Math.sin(a),.606-CAPE_JOINT[0],CAPE_AXIS-CAPE_JOINT[1]+.84*r*Math.cos(a),.056,.05,.056,5,3);
  }
}
function buildRuff(p) {
  for(let i=0;i<10;i++) {
    const a=(i+.2)*TAU/10, r=.288;
    oval(p,i%2?FUR:SNOW_SHADE,r*Math.sin(a),.02*Math.sin(i*2.1),r*Math.cos(a)*.92,.074,.062,.07,5,3);
  }
}
// Level 29: a golden acorn on the crown, a soft halo over it and three motes of light circling the hero.
function buildJewel(p) {
  oval(p,'#ffcf54',0,.38,0,.118,.138,.118,10,6,MAT.metal);
  oval(p,'#c98a3a',0,.468,0,.128,.058,.128,10,4,MAT.metal);
  sweep(p,P.barkDark,[[0,.5,0,.017,.017],[.01,.56,0,.013,.013]],5);
  oval(p,'#fff0af',-.04,.4,.095,.032,.044,.026,5,3,MAT.metal);
}
const HALO_Y=.82, MOTE_AT=[[.58,.32,0,.05],[-.3,.54,.5,.042],[-.32,.76,-.48,.046]];
// A flat ring (a lathe of a four-sided strip: cheaper than a torus), lying over the head.
function buildHalo(p) { profile(p,GLINT,0,0,0,[[.30,-.022],[.36,-.022],[.36,.022],[.30,.022],[.30,-.022]],16,MAT.litNut); }
function buildMotes(p) { for(const [x,y,z,r] of MOTE_AT) oval(p,GLINT,x,y,z,r,r,r,5,3,MAT.litNut); }
// Snow weather on the last stage: a tiny cap of snow on the helmet.
function buildSnowCap(p) {
  profile(p,SNOW,0,0,0,[[.353,.15],[.362,.172],[.335,.2],[.285,.236],[.205,.266],[.08,.286],[0,.289]],12);
  for(let i=0;i<5;i++) {
    const a=(i+.3)*TAU/5, r=.352;
    oval(p,i%2?SNOW:SNOW_SHADE,r*Math.sin(a),.16-.01*(i%3),r*Math.cos(a),.044,.058,.042,5,3);
  }
}
// Snow weather: a fluffy white cuff around each ear.
function buildEarmuff(p) {
  oval(p,SNOW,0,0,0,.15,.078,.118,8,5);
  for(let i=0;i<4;i++) {
    const a=(i+.4)*TAU/4;
    oval(p,i%2?SNOW:SNOW_SHADE,.13*Math.sin(a),.012*Math.sin(i*2),.1*Math.cos(a),.05,.044,.05,5,3);
  }
}
// 3.7.0 깃털 어깨받이 (data/gear.js, the endless forest from wave 49): a leather pad on the left shoulder, three cream feathers with tan tips fanned
// up and out from it (broad faces turned half to the front, half to the side, leaning a little back: the fan reads above the shoulder at play
// zoom from either), and a gold pin. On the arm's joint, so it rides the shoulder when the arm swings or goes up.
function buildFeatherPad(p) {
  // 3.7.0 review: K times the first cut, white feathers with blue tips, so the fan reads apart from the hero's cream and orange at play zoom. The
  // geometry grows, not the joint: it rests at scale 1 (tests/hero-looks.test.mjs).
  const K=1.5;
  oval(p,'#9a6340',0,0,0,.1*K,.048*K,.1*K,10,5);
  for(const a of [-.2,.3,.8]) {
    const dx=Math.sin(a), dy=Math.cos(a), at=(t,w,h,c)=>[(.03+.29*t*dx)*K,(.03+.29*t*dy)*K,(-.02-.07*t*t)*K,w*K,h*K,...(c ? [c] : [])];
    sweep(p,'#ffffff',[at(0,.02,.01),at(.35,.062,.013),at(.75,.054,.012,'#4f86c6'),at(1,.01,.006,'#4f86c6')],6,[dy,-dx,.9]);
  }
  oval(p,P.gold,0,.045*K,.05*K,.026*K,.022*K,.026*K,5,3,MAT.metal);
}
// 3.8.0 물장화 (data/gear.js: 2부 from the stage-4 clear, endless from k121 with the brook built): a blue rubber shell over each foot, a shaft
// up the shin and a white cuff that closes on the fur. One joint a foot (a joint has one transform and cannot follow both legs), at the foot's
// centre, so a boot grows from where it lives; the leg's swing carries it.
const BOOT='#3f86d8', BOOT_CUFF='#eef7ff', FOOT_AT=[0,-.237,.049];
function buildBoot(p) {
  const [x,y,z]=FOOT_AT;
  oval(p,BOOT,0,-.002,.004,.129,.084,.175,8,4);
  profile(p,BOOT,-x,-y,-z,[[.117,-.26],[.118,-.19],[.123,-.14]],8);
  profile(p,BOOT_CUFF,-x,-y,-z,[[.127,-.15],[.133,-.118],[.106,-.1]],8);
}
// 3.9.0 꽃 바구니 (data/gear.js: 2부 from the stage-12 clear, endless from k193 with 꽃밭 built): a small woven basket on the left hip, a strap up
// over the body and a few flowers brimming out of it. On the body's joint at the hip (it rides the body's bob, not a leg's swing).
// A little behind the hip and half again its drawn size, so the arm and the feather pad do not hide it (art.html's side view).
const BASKET_AT=[.27,.35,-.05], BASKET_SIZE=1.5;
function buildBasket(p) {
  profile(p,'#c98f4e',0,-.07,0,[[.05,0],[.075,.02],[.085,.09],[.088,.12]],8);
  profile(p,'#9b6532',0,-.07,0,[[.09,.11],[.096,.125],[.082,.135]],8);
  for(const [x,z,c] of [[-.03,.02,'#ff8fc0'],[.03,-.015,'#ffd84f'],[0,.04,'#ffffff'],[.03,.035,'#c58bff']]) oval(p,c,x,.075,z,.03,.022,.03,5,3);
  rod(p,'#9b6532',[-.06,.06,0],[-.2,.42,.04],.012,.012,4);
}
// 4.0.0 풍차 언덕 바람개비 (data/gear.js: 2부 from the stage-15 clear, endless from k97 with 풍차 언덕 built): a paper pinwheel on a stick tucked
// in at the back, its four vanes facing up round the stick, so one joint turns them all (the stick turns on its own axis, which does not show)
// and the top-down camera sees the wheel whole. It spins while the hero walks.
const PINWHEEL_AT=[-.16,.5,-.2];
function buildPinwheel(p) {
  rod(p,P.wood,[0,0,0],[0,.56,0],.018,.015,5);
  for(const [i,c] of ['#ff8fc0','#ffd84f','#7fd0ff','#9be07a'].entries()){
    const vane=group(p,0,.56,0); vane.rotation.set(-1.2,i*Math.PI/2,0,'YXZ');
    cutout(vane,c,[[0,0],[.15,.03],[.1,.14]],.015);
  }
  oval(p,'#ffffff',0,.57,0,.025,.02,.025,5,3);
}
// 3.8.0 봄숲: the gold acorn pin for a player who finished 1부 (ui/hero-looks.js heroPin; the title's veteran card says '목도리에 금빛 도토리 핀').
// It sits on the scarf's front flap below the knot, which the blue, red and ice scarves all draw at the same spot (scarfCollar's bib): the knot
// itself is under the head from the game's camera (screenshots at play and wheel zoom), the flap shows, and the level-25 ruff does not reach it.
const PIN_AT=[.14,.595,.262];
function buildPin(p) {
  oval(p,'#ffcf54',0,-.02,0,.056,.066,.034,7,4,MAT.metal);
  profile(p,'#b97a34',0,.017,0,[[.065,0],[.06,.024],[.026,.041],[0,.043]],6,MAT.metal);
}
function buildHero(){
  const root=group(), body=joint(root,'body'), head=joint(body,'head',0,.91,.036);
  oval(body,P.fur,0,.51,-.014,.258,.34,.217,14,9);
  oval(body,P.cream,0,.505,.14,.195,.258,.092);
  oval(head,P.fur,0,.012,0,.368,.31,.292,16,10);
  for(const s of sides){
    ear(head,s*.266,.145,-.033,.209,P.furShade).rotation.z=-s*.22;
    const cheek=oval(head,P.cream,s*.116,-.074,.188,.185,.137,.139,12,7);
    cheek.rotation.z=s*.12;
    stamp(head,P.cheek,s*.237,-.066,.299,.050,.029,s*.58);
  }
  eyes(head,.160,.047,.256,.065);
  oval(head,P.barkDark,0,-.013,.314,.060,.043,.037);
  for(const s of sides) {
    sweep(head,'#995f49',[[0,-.04,.320,.009,.008],[s*.009,-.064,.321,.011,.009],[s*.039,-.071,.32,.01,.008],[s*.061,-.061,.321,.005,.005]],5,[0,1,0]);
  }
  helmet(head);
  const scarfBlue=joint(body,'scarfBlue',...SCARF_AT), scarfRed=joint(body,'scarfRed',...SCARF_AT);
  scarfCollar(scarfBlue,P.scarf);
  scarfCollar(scarfRed,RED,16,6);
  const scarf=joint(body,'scarf',...SCARF_TAIL_AT), scarfRedTail=joint(body,'scarfRedTail',...SCARF_TAIL_AT);
  scarfTail(scarf,P.scarf);
  scarfTail(scarfRedTail,RED);
  const tail=joint(body,'tail',0,.275,-.163);
  // Overlapping tapered tufts keep the curl closed at both animated pivots.
  sweep(tail,P.furShade,[[0,0,0,.09,.09],[.013,.035,-.14,.16,.13],[.036,.115,-.278,.188,.17],[.066,.26,-.378,.20,.185],[.10,.42,-.404,.166,.15]],12);
  const plume=joint(tail,'tailPlume',.078,.264,-.353);
  sweep(plume,P.fur,[[0,-.085,.027,.139,.15],[.022,.06,-.07,.22,.20],[.066,.25,-.12,.247,.221],[.132,.447,-.13,.252,.221],[.202,.60,-.09,.23,.201],[.25,.698,-.02,.19,.167],[.267,.72,.009,.148,.13]],16);
  const tip=joint(plume,'tailTip',.235,.68,-.038);
  sweep(tip,'#d9864e',[[-.035,-.065,-.047,.181,.154],[.003,.001,.004,.200,.175],[.049,.071,.076,.174,.154,'#ecb57c'],[.064,.102,.145,.149,.124,P.cream],[.054,.113,.216,.119,.102,P.cream],[.025,.090,.291,.079,.069,P.cream],[-.010,.044,.34,.042,.036,P.cream],[-.027,.009,.367,.009,.008,P.cream]],16);
  const parts={body,head,tail,tailPlume:plume,tailTip:tip,scarf,scarfBlue,scarfRed,scarfRedTail};
  // Look parts (hero levels 5 to 29, winter, the fever tail glow), hidden at scale 0 until makeHero().update shows them.
  parts.medal=joint(body,'medal',-.105,.52,.225);
  parts.medal.rotation.y=-.3;
  buildMedal(parts.medal);
  parts.plate=joint(body,'plate',0,.46,.10);
  buildPlate(parts.plate);
  parts.crest=joint(head,'crest',0,.395,-.075);
  buildFeather(parts.crest);
  parts.cape=joint(body,'cape',0,CAPE_JOINT[0],CAPE_JOINT[1]);
  parts.capeHem=joint(parts.cape,'capeHem',0,CAPE_HEM[0]-CAPE_JOINT[0],0);
  capeShell(parts.cape,CAPE_JOINT,.575,.715,0,0,CAPE);
  capeShell(parts.capeHem,CAPE_HEM,.395,.575,.15,0,CAPE);
  capeTrim(parts.capeHem,CAPE_HEM,.41,.15*(1-.083));
  const [crown,crownInner]=hatJoint(head,'crown'), [snowCap,snowInner]=hatJoint(head,'snowCap');
  buildCrown(crownInner);
  buildSnowCap(snowInner);
  Object.assign(parts,{crown,snowCap});
  for(const s of sides) {
    const muff=joint(head,'muff'+(s<0?'R':'L'),s*.325,.41,-.033);
    muff.rotation.z=-s*.22;
    buildEarmuff(muff);
    parts[muff.name]=muff;
  }
  // Levels 25 and 29 (stages 5 and 6): the fur mantle hangs from the cape joint, the ruff and the ice scarf sit where the scarf does.
  parts.furMantle=joint(parts.cape,'furMantle',0,0,0);
  buildMantle(parts.furMantle);
  parts.furRuff=joint(body,'furRuff',...SCARF_AT);
  buildRuff(parts.furRuff);
  parts.iceScarf=joint(body,'iceScarf',...SCARF_AT);
  scarfCollar(parts.iceScarf,ICE,16,6);
  parts.iceScarfTail=joint(body,'iceScarfTail',...SCARF_TAIL_AT);
  scarfTail(parts.iceScarfTail,ICE);
  const [jewel,jewelInner]=hatJoint(head,'acornJewel');
  buildJewel(jewelInner);
  parts.acornJewel=jewel;
  parts.halo=joint(head,'halo',0,HALO_Y,-.02);
  buildHalo(parts.halo);
  parts.aura=joint(body,'aura',0,.3,0);
  buildMotes(parts.aura);
  parts.tipGlow=joint(tip,'tipGlow',-.01,.04,.375);
  oval(parts.tipGlow,GLINT,0,0,0,.085,.085,.085,8,5,MAT.amber);
  for(const s of sides){
    const side=s<0?'R':'L';
    const arm=joint(body,'arm'+side,s*.205,.653,.024);
    oval(arm,P.fur,s*.047,-.09,.017,.092,.132,.094);
    oval(arm,P.woodLight,s*.067,-.188,.058,.090,.091,.096);
    const leg=joint(body,'leg'+side,s*.121,.311,-.005);
    oval(leg,P.furShade,0,-.11,0,.108,.143,.106);
    oval(leg,P.fur,0,-.237,.049,.117,.074,.162);
    parts[arm.name]=arm;
    parts[leg.name]=leg;
    const boot=joint(leg,'boot'+side,...FOOT_AT);
    buildBoot(boot);
    parts[boot.name]=boot;
    if(s>0) {
      parts.featherPad=joint(arm,'featherPad',.035,.03,-.005);
      parts.featherPad.rotation.z=-.35;
      buildFeatherPad(parts.featherPad);
    }
    if(s<0) {
      parts.sling=joint(arm,'sling',-.097,-.155,.187);
      parts.sling.rotation.set(.26,-.22,.52);
      parts.sling.scale.setScalar(1.18);
      fork(parts.sling);
    }
  }
  parts.basket=joint(body,'basket',...BASKET_AT);
  buildBasket(parts.basket);
  parts.pinwheel=joint(body,'pinwheel',...PINWHEEL_AT);
  buildPinwheel(parts.pinwheel);
  parts.acornPin=joint(body,'acornPin',...PIN_AT);
  parts.acornPin.rotation.set(-.2,.28,0);
  buildPin(parts.acornPin);
  bake(root);
  pack(root);
  return {root,parts};
}
// Joints that appear at hero stage 1 to 6 (levels 5, 10, 15, 20, 25, 29). Winter and fever have their own joints. From stage 5 the ice
// scarf takes the red one's place (update() hides the red pair).
const STAGE_PARTS=[[],['scarfRed','scarfRedTail','medal'],['plate','crest'],['cape'],['crown'],['furMantle','furRuff','iceScarf','iceScarfTail'],
  ['acornJewel','halo','aura']];
const LAST_STAGE=STAGE_PARTS.length-1;
const HIDDEN=[...STAGE_PARTS.flat(),'muffL','muffR','snowCap','tipGlow','featherPad','bootL','bootR','acornPin','basket','pinwheel'];
const mix=(a,b,k)=>a+(b-a)*k;
export function makeHero(){
  const {root,parts}=instance('hero',buildHero);
  const {body,head,tail,tailPlume:plume,tailTip:tip,scarf}=parts;
  // Every look joint is resolved once; update() only writes scalars on them.
  const stages=STAGE_PARTS.map(names=>names.map(name=>parts[name]));
  const {scarfBlue,scarfRed:redCollar,scarfRedTail:redTail,medal,plate,cape,capeHem,muffL,muffR,snowCap,tipGlow,iceScarfTail:iceTail,halo,aura,featherPad,bootL,bootR,acornPin,basket:basketJ,pinwheel:wheel}=parts;
  for(const name of HIDDEN) parts[name].scale.setScalar(0);
  // The clocks live on an object: a number held in a closure variable is boxed anew on every write.
  // boots: -1 before the first update, then whether the boots were on (3.8.0).
  const st={phase:0,clock:0,shown:-1,from:0,age:Infinity,boots:-1,bootsAge:Infinity,spin:0};
  // feather: the 깃털 어깨받이 is on (data/gear.js gearAt; view/village.js). boots: the 물장화 (the same), pin: the 1부 acorn pin (3.8.0), basket:
  // the 꽃 바구니 (3.9.0), pinwheel: the 바람개비 (4.0.0).
  return {root,parts,update(dt,{speed=0,throwT=Infinity,cheering=false,onPad=false,t,heroStage=0,winter=false,snowCap:snowy=false,fever=false,feather=false,boots=false,pin=false,basket=false,pinwheel=false,brace=0}={}){
    const clock=st.clock=t ?? st.clock+dt;
    const stage=heroStage>LAST_STAGE ? LAST_STAGE : heroStage>0 ? heroStage|0 : 0;
    // A level reached while the hero is on show: the new parts pop on, both arms go up and the hero hops once.
    if(st.shown>=0 && stage>st.shown) {st.from=st.shown;st.age=0;}
    else if(stage<st.shown) st.age=Infinity;
    st.shown=stage;
    // 3.8.0: boots put on while the hero is on show (the share beat at the stage-4 clear) pop on, and he raises his arms and hops as at a new
    // level; a loaded game wears them at once.
    const shod=boots ? 1 : 0;
    if(st.boots===0 && shod) {st.bootsAge=0;if(st.age>POSE) {st.from=stage;st.age=0;}}
    else if(!shod) st.bootsAge=Infinity;
    st.boots=shod;
    const age=st.age+=dt, bootsAge=st.bootsAge+=dt;
    const evolving=age<POSE, hop=age<HOP ? .16*Math.sin(Math.PI*age/HOP) : 0;
    const run=Math.min(1,Math.max(0,speed/5.2));
    const phase=st.phase+=dt*(4+run*10);
    const stride=Math.sin(phase)*run, idle=Math.sin(clock*2.8), cheer=Math.sin(clock*10), up=cheering || evolving;
    const whip=throwT<.15 ? Math.sin(Math.PI*(.22+.78*throwT/.15)) : 0;
    body.position.y=.008+.009*idle+.052*Math.abs(stride)+hop;
    body.rotation.z=.04*stride;
    head.rotation.x=.035*idle-.04*Math.abs(stride);
    head.rotation.y=.07*Math.sin(clock*1.6)*(1-run);
    parts.legL.rotation.x=.79*stride+(onPad?.21*Math.max(0,cheer):0);
    parts.legR.rotation.x=-.79*stride;
    parts.armR.rotation.x=up ? -2.54+.27*cheer : -.18+.65*stride-1.60*whip;
    parts.armL.rotation.x=up ? -2.52-.28*cheer : -.1-.65*stride;
    parts.armL.rotation.z=up ? .46 : .09;
    parts.armR.rotation.z=up ? -.46 : -.12;
    tail.rotation.x=.06*idle+.12*stride;
    plume.rotation.z=-.14+.095*Math.sin(clock*2.2-.5);
    tip.rotation.x=.08*Math.sin(phase-.65)*run+.045*idle;
    // 6.0.0 길막 (view/hands.js): feet apart, both palms against the crowd, leaning into it; over 1 his strength goes and he shakes.
    const dig=Math.min(1,brace)*(1-run), strain=Math.max(0,brace-1)*dig, shiver=strain*Math.sin(clock*58);
    body.rotation.x=.30*dig; body.position.x=.018*shiver; body.position.z=-.05*dig-.04*strain;
    parts.legL.rotation.z=.34*dig; parts.legR.rotation.z=-.34*dig;
    if(dig>0) {
      const heave=.05*Math.sin(clock*7);
      body.position.y=mix(body.position.y,-.035+.012*heave,dig);
      body.rotation.z+=.03*shiver;
      head.rotation.x=mix(head.rotation.x,-.20+.10*strain,dig); head.rotation.z=.05*shiver;
      parts.legL.rotation.x=mix(parts.legL.rotation.x,-.42,dig); parts.legR.rotation.x=mix(parts.legR.rotation.x,.40,dig);
      parts.armL.rotation.x=mix(parts.armL.rotation.x,-1.62+heave+.08*shiver,dig); parts.armR.rotation.x=mix(parts.armR.rotation.x,-1.62-heave-.08*shiver,dig);
      parts.armL.rotation.z=mix(parts.armL.rotation.z,.30,dig); parts.armR.rotation.z=mix(parts.armR.rotation.z,-.30,dig);
      tail.rotation.x=mix(tail.rotation.x,-.22+.05*shiver,dig); plume.rotation.z+=.06*shiver;
    } else head.rotation.z=0;
    const wave=.11*Math.sin(clock*5+stride)+run*.36;
    scarf.rotation.x=redTail.rotation.x=iceTail.rotation.x=wave;
    // Looks: a stage's parts show from that stage on; the stage just reached overshoots in.
    const blue=stage<1 ? 1 : 0;
    scarfBlue.scale.setScalar(blue);
    scarf.scale.setScalar(blue);
    for(let i=1;i<stages.length;i++) {
      const k=stage<i ? 0 : i>st.from && age<POP ? pop(age/POP) : 1, list=stages[i];
      for(let j=0;j<list.length;j++) list[j].scale.setScalar(k);
    }
    // From level 25 the icy scarf replaces the red one.
    if(stage>4) {redCollar.scale.setScalar(0);redTail.scale.setScalar(0);}
    medal.position.z=.225+.022*Math.min(1,plate.scale.x);
    const gust=run*(.5+.16*Math.sin(phase*2-1.1));
    cape.rotation.x=.05+.05*idle+.4*run;
    capeHem.rotation.x=.07+.04*idle+gust;
    capeHem.rotation.z=.05*stride;
    const cold=winter ? 1 : 0;
    muffL.scale.setScalar(cold);
    muffR.scale.setScalar(cold);
    snowCap.scale.setScalar(cold && snowy ? 1 : 0);
    featherPad.scale.setScalar(feather ? 1 : 0);
    const shoe=!shod ? 0 : bootsAge<POP ? pop(bootsAge/POP) : 1;
    bootL.scale.setScalar(shoe);
    bootR.scale.setScalar(shoe);
    acornPin.scale.setScalar(pin ? 1 : 0);
    basketJ.scale.setScalar(basket ? BASKET_SIZE : 0);
    wheel.scale.setScalar(pinwheel ? 1 : 0);
    wheel.rotation.y=st.spin=(st.spin+dt*(1.5+run*14))%TAU;
    // Level 29: the halo bobs a little and the motes circle the hero.
    halo.position.y=HALO_Y+.014*idle;
    aura.rotation.y=clock*1.3;
    // The tail tip glows gold in a fever and twinkles now and then once the hero is a level-20 forest king.
    const twinkle=Math.max(0,Math.sin(clock*2.4)-.5)*2;
    tipGlow.scale.setScalar(fever ? 1.05+.22*Math.sin(clock*13) : stage>3 ? .95*twinkle*twinkle : 0);
  }};
}
