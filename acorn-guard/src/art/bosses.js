import { instance,pack } from './rig.js';
import { PAL as P } from './palette.js';
import { group,joint,oval,rod,cyl,profile,hoop,eyes,sweep,sides,bake,MAT } from './geo.js';
import { ear,stamp,cutout,crown,sack,acorn } from './details.js';
import { crowWing,horn } from './enemies.js';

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
  const fur='#9f654a';
  oval(body,fur,0,1.08,-.155,.81,.77,1.12,16,10);
  const head=joint(body,'head',0,1.38,.60);
  oval(head,fur,0,.041,.175,.678,.617,.557,16,10);
  const neck=group(body,0,1.37,.445);
  neck.rotation.x=.32;
  oval(neck,P.ruby,0,0,0,.738,.65,.24,14,8);
  const bib=cutout(neck,'#d8524c',[[-.55,.18],[.51,.13],[.35,-.4],[.03,-.71],[-.37,-.41]],.145);
  bib.position.set(0,-.195,.35);
  for(const s of sides){
    ear(head,s*.435,.39,.04,.25,fur).rotation.z=-s*.74;
    sweep(head,P.cream,[[s*.32,-.23,.48,.12,.115],[s*.46,-.15,.57,.116,.108],[s*.52,.015,.59,.077,.071],[s*.51,.19,.574,.013,.01]],9);
    const brow=oval(head,'#754839',s*.286,.238,.608,.145,.045,.052);
    brow.rotation.z=s*.19;
  }
  eyes(head,.259,.137,.643,.099);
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
  const fur='#655868';
  oval(body,fur,0,1.08,-.12,.82,.93,.66,16,10);
  oval(body,'#aa9291',0,.98,.403,.60,.62,.28);
  const head=joint(body,'head',0,1.78,.054);
  oval(head,fur,0,-.02,.026,.70,.574,.54,16,9);
  oval(head,'#baa1a3',0,-.208,.441,.402,.26,.242);
  oval(head,P.cheek,0,-.14,.643,.202,.14,.125);
  eyes(head,.273,.036,.504,.087);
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
  const navy='#393c58';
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
  eyes(head,.25,.087,.481,.086);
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
  eyes(head,.363,.14,.373,.078);
  for(let i=0;i<3;i++) for(const s of sides){
    const limb=joint(body,'foot'+i+(s<0?'R':'L'),s*.50,.79,.43-i*.48);
    sweep(limb,'#394158',[[0,0,0,.113,.105],[s*.28,-.14,-.073,.119,.109],[s*.49,-.67,.02,.07,.059],[s*.565,-.77,.16,.024,.024]],7,[0,0,1]);
    parts[limb.name]=limb;
  }
  parts.head=head;
}
function bear(body,parts) {
  const fur='#a66c4c';
  oval(body,fur,0,1.26,-.063,.909,1.031,.72,18,11);
  oval(body,'#e4b483',0,1.19,.449,.681,.735,.357,16,9);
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
  eyes(head,.278,.073,.523,.08);
  const cap=group(head,-.012,.43,-.048);
  cap.rotation.z=.10;
  sweep(cap,'#487fb8',[[0,0,0,.609,.478],[.016,.145,-.022,.54,.416],[.10,.263,-.051,.449,.356,P.cream],[.16,.337,-.057,.40,.310,P.cream],[.263,.413,-.063,.339,.259,'#558ac2'],[.405,.444,-.068,.267,.196],[.526,.41,-.047,.192,.14,P.cream],[.60,.369,-.03,.15,.113,P.cream],[.699,.289,0,.11,.093,'#558ac2'],[.761,.133,.042,.025,.025]],14,[0,0,1]);
  oval(cap,P.cream,0,.004,0,.629,.095,.497,16,6);
  oval(cap,P.white,.755,.112,.044,.145,.145,.145);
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
const builders={boar,moleking,crowking,kingbeetle,bear};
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
export function makeBoss(type) {
  const {root,parts}=instance('boss:'+type,()=>buildBoss(type));
  const {body}=parts;
  if(type==='kingbeetle')bindWings(root,parts);
  let clock=0,phase=0,slamTime=0;
  const legs=Object.values(parts).filter(o=>/^(leg|hind|foot)/.test(o.name));
  return {root,parts, update(dt,{speed=0,ability='',abilityT=0,hpFrac=1,flying=false,hitT=Infinity,t}={}){
    clock=t??clock+dt;
    slamTime=ability==='slam'?slamTime+dt:0;
    const charge=ability==='charge', roar=ability==='roar', dig=ability==='burrow'||ability==='dig';
    const sit=type==='bear' && hpFrac<=0;
    const intensity=sit?0:Math.min(1,Math.max(speed*.8,charge?1:0));
    phase+=dt*(charge?18:6+intensity*2);
    const stride=Math.sin(phase)*intensity;
    const idle=Math.sin(clock*2.6);
    body.position.y=sit?-.35:.014*(1+idle)+.059*Math.abs(stride);
    body.rotation.z=.029*stride+.045*Math.max(0,1-hitT/.18);
    body.rotation.x=sit?-.16:charge?.115:0;
    parts.head.rotation.x=roar?-.37:charge?.32:sit?.16:.035*idle;
    if(parts.jaw) parts.jaw.rotation.x=roar?.68+.09*Math.sin(clock*15):.02;
    legs.forEach((leg,i)=>{leg.rotation.x=sit?-1.16:((i%4===1||i%4===2)?-1:1)*stride*.55;});
    if(parts.armR){
      const slam=ability==='slam';
      const lift=Math.min(1,slamTime/.24)*Math.max(0,Math.min(1,(.58-slamTime)/.15));
      for(const [arm,s] of [[parts.armR,-1],[parts.armL,1]]){
        arm.rotation.x=sit?-.76+.13*Math.sin(clock*3+s):slam?-.35-2.46*lift:dig?-.68+s*.75*Math.sin(clock*13):.42*stride*s;
        arm.rotation.z=sit?-s*(.77+.1*Math.cos(clock*3+s)):s*(slam?.36:.075);
      }
    }
    if(parts.wingL) for(const [wing,s] of [[parts.wingL,1],[parts.wingR,-1]]){
      wing.visible=type==='crowking'||flying;
      const tucked=ability==='swoop';
      wing.rotation.y=s*(tucked?1.04:.09);
      wing.rotation.z=s*(tucked?.38:.16+.43*Math.sin(clock*(type==='crowking'?5.2:18)));
    }
  }};
}
