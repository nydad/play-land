import { instance,pack } from './rig.js';
import { PAL as P } from './palette.js';
import { group, joint, oval, rod, profile, sweep, eyes, sides, TAU, bake, MAT } from './geo.js';
import { ear, stamp, cutout } from './details.js';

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
  const scarf=joint(body,'scarf',.163,.69,-.035);
  oval(body,P.scarf,0,.683,.023,.273,.096,.256,20,8);
  const bib=group(body,.125,.654,.217);
  bib.rotation.set(-.27,.28,-.20);
  cutout(bib,P.scarf,[[-.09,.057],[.096,.065],[.119,-.147],[.052,-.194],[.009,-.165],[-.047,-.20]],.030);
  const seam=cutout(bib,P.white,[[-.062,-.084],[.107,-.066],[.113,-.098],[-.055,-.117]],.005);
  seam.position.z=.027;
  oval(body,P.scarf,.158,.69,.174,.092,.078,.085);
  sweep(scarf,P.scarf,[[0,0,0,.066,.034],[.11,-.068,-.06,.082,.038],[.208,-.091,-.13,.078,.035],[.266,-.084,-.18,.077,.029,P.white],[.294,-.092,-.204,.072,.026,P.white],[.356,-.098,-.243,.061,.018,P.scarf],[.40,-.086,-.26,.018,.009]],8,[0,1,0]);
  const tail=joint(body,'tail',0,.275,-.163);
  // Overlapping tapered tufts keep the curl closed at both animated pivots.
  sweep(tail,P.furShade,[[0,0,0,.09,.09],[.013,.035,-.14,.16,.13],[.036,.115,-.278,.188,.17],[.066,.26,-.378,.20,.185],[.10,.42,-.404,.166,.15]],12);
  const plume=joint(tail,'tailPlume',.078,.264,-.353);
  sweep(plume,P.fur,[[0,-.085,.027,.139,.15],[.022,.06,-.07,.22,.20],[.066,.25,-.12,.247,.221],[.132,.447,-.13,.252,.221],[.202,.60,-.09,.23,.201],[.25,.698,-.02,.19,.167],[.267,.72,.009,.148,.13]],16);
  const tip=joint(plume,'tailTip',.235,.68,-.038);
  sweep(tip,'#d9864e',[[-.035,-.065,-.047,.181,.154],[.003,.001,.004,.200,.175],[.049,.071,.076,.174,.154,'#ecb57c'],[.064,.102,.145,.149,.124,P.cream],[.054,.113,.216,.119,.102,P.cream],[.025,.090,.291,.079,.069,P.cream],[-.010,.044,.34,.042,.036,P.cream],[-.027,.009,.367,.009,.008,P.cream]],16);
  const parts={body,head,tail,tailPlume:plume,tailTip:tip,scarf};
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
    if(s<0) {
      parts.sling=joint(arm,'sling',-.097,-.155,.187);
      parts.sling.rotation.set(.26,-.22,.52);
      parts.sling.scale.setScalar(1.18);
      fork(parts.sling);
    }
  }
  bake(root);
  pack(root);
  return {root,parts};
}
export function makeHero(){
  const {root,parts}=instance('hero',buildHero);
  const {body,head,tail,tailPlume:plume,tailTip:tip,scarf}=parts;
  let phase=0,clock=0;
  return {root,parts,update(dt,{speed=0,throwT=Infinity,cheering=false,onPad=false,t}={}){
    clock=t ?? clock+dt;
    const run=Math.min(1,Math.max(0,speed/5.2));
    phase+=dt*(4+run*10);
    const stride=Math.sin(phase)*run, idle=Math.sin(clock*2.8), cheer=Math.sin(clock*10);
    const whip=throwT<.15 ? Math.sin(Math.PI*(.22+.78*throwT/.15)) : 0;
    body.position.y=.008+.009*idle+.052*Math.abs(stride);
    body.rotation.z=.04*stride;
    head.rotation.x=.035*idle-.04*Math.abs(stride);
    head.rotation.y=.07*Math.sin(clock*1.6)*(1-run);
    parts.legL.rotation.x=.79*stride+(onPad?.21*Math.max(0,cheer):0);
    parts.legR.rotation.x=-.79*stride;
    parts.armR.rotation.x=cheering ? -2.54+.27*cheer : -.18+.65*stride-1.60*whip;
    parts.armL.rotation.x=cheering ? -2.52-.28*cheer : -.1-.65*stride;
    parts.armL.rotation.z=cheering ? .46 : .09;
    parts.armR.rotation.z=cheering ? -.46 : -.12;
    tail.rotation.x=.06*idle+.12*stride;
    plume.rotation.z=-.14+.095*Math.sin(clock*2.2-.5);
    tip.rotation.x=.08*Math.sin(phase-.65)*run+.045*idle;
    scarf.rotation.x=.11*Math.sin(clock*5+stride)+run*.36;
  }};
}
