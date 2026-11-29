import * as THREE from 'three';
import { cached,instance,pack } from './rig.js';
import { PAL as P } from './palette.js';
import { group,joint,oval,cyl,rod,profile,hoop,sweep,box,leaf,piece,sides,TAU,bake,seatOnGround,MAT } from './geo.js';
import { acorn,cutout,stamp } from './details.js';
import { acornBasket,stoneRing,stripedAwning,lantern } from './tower-details.js';

function archedSlab(p,color,w,straight,depth,bevel) {
  const s=new THREE.Shape();
  s.moveTo(-w,0); s.lineTo(w,0); s.lineTo(w,straight);
  s.absarc(0,straight,w,0,Math.PI,false);
  s.closePath();
  return piece(p,new THREE.ExtrudeGeometry(s,{depth,curveSegments:8,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2}),color,0,bevel,0);
}
export function doorway(p,w=.75,h=1.3) {
  archedSlab(p,P.barkDark,w,h,.17,.046);
  const inset=group(p,0,.035,.18);
  archedSlab(inset,'#bd8157',w*.80,h*.90,.055,.028);
  for(let i=-2;i<=2;i++){
    const x=i*w*.268, top=h*.90+Math.sqrt((w*.80)**2-x*x);
    box(inset,P.bark,x,top*.50,.092,.021,top-.032,.018);
  }
  for(const y of [.24,h*.87]) box(inset,P.woodLight,0,y,.11,w*1.53,.094,.071,.021);
  oval(inset,P.gold,w*.43,h*.61,.151,.063,.069,.054,9,5,MAT.metal);
}
export function windowRound(p,x,y,z,r) {
  const win=group(p,x,y,z);
  const rim=hoop(win,P.heartwood,0,0,0,r,.083*r/.36);
  rim.rotation.x=Math.PI/2;
  oval(win,'#718e94',0,0,-.016,r*.96,r*.96,.064);
  oval(win,'#f6cd89',0,0,.024,r*.79,r*.79,.045);
  for(const rot of [0,Math.PI/2]){
    box(win,P.bark,0,0,.077,r*.12,r*1.7,.061,.023).rotation.z=rot;
  }
  return win;
}
// Lift the trunk's bottom perimeter around each doorway to form four real openings.
function hollowOak(p) {
  const positions=[],indices=[],colors=[], shade=new THREE.Color();
  const n=96;
  for(let i=0;i<=n;i++){
    const a=i*TAU/n, local=((a+Math.PI/4)%(Math.PI/2))-Math.PI/4;
    const x=2.65*Math.sin(local), w=.847;
    const low=Math.abs(x)<w ? 1.20+Math.sqrt(w*w-x*x) : 0;
    for(const [row,h] of [low,low+(4.22-low)*.22,low+(4.22-low)*.72,4.26].entries()){
      const r=[2.67,2.63,2.59,2.58][row]+.083*Math.cos(12*a)+.048*Math.sin(7*a+row*.31);
      positions.push(r*Math.sin(a),h,r*Math.cos(a));
      shade.set('#b57848').multiplyScalar(.80+.14*Math.cos(a*17+.4)+.12*Math.cos(a*29+row*.49));
      colors.push(shade.r,shade.g,shade.b);
      if(i<n&&row<3){
        const j=i*4+row;
        indices.push(j,j+4,j+1,j+4,j+5,j+1);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  piece(p,g,null,0,0,0);
}
// Mushroom flesh curls under the scarlet cuticle. The spots follow the
// dome's surface normal, so their edges sit flush at every viewing angle.
function mushroomRoof(house) {
  const cap=group(house,0,4.19,0);
  cap.rotation.z=-.055;
  const radius=3.16,rise=2.12;
  profile(cap,'#ffdbab',0,0,0,[[0,-.42],[1.7,-.42],[2.62,-.35],[3.04,-.27],[3.16,-.10],[3.14,.10]],48);
  for(let i=0;i<34;i++){
    const a=TAU*i/34;
    const gill=group(cap);gill.rotation.y=a;
    sweep(gill,i%3?'#dfb284':'#ffe0a8',[[0,-.42,1.88,.034,.026],[0,-.37,2.53,.075,.048],[0,-.27,2.98,.074,.043],[0,-.11,3.12,.012,.008]],6);
  }
  const dome=Array.from({length:18},(_,i)=>{
    const a=i*Math.PI/34;
    return [radius*Math.cos(a),rise*Math.sin(a)];
  });
  profile(cap,'#da3d30',0,0,0,[[3.10,-.115],[3.165,-.04],...dome],48,MAT.nut);
  for(const [n,latitude,offset,size] of [[8,.39,.21,.37],[6,.84,.65,.41],[3,1.23,.34,.29]]){
    for(let i=0;i<n;i++){
      const a=i*TAU/n+offset+.09*Math.sin(i*1.85),lat=latitude+.095*Math.sin(i*4);
      const pos=group(cap,radius*Math.cos(lat)*Math.sin(a),rise*Math.sin(lat)-.014,radius*Math.cos(lat)*Math.cos(a));
      pos.rotation.set(Math.atan2(rise*Math.cos(lat),radius*Math.sin(lat)),a,0,'YXZ');
      const r=size*(1+.22*Math.sin(i*2.7));
      oval(pos,'#fff0cd',0,0,0,r,.073,r*.81,14,6);
    }
  }
  oval(cap,P.cream,-.14,2.106,.045,.26,.055,.22,14,5);
  // A fallen maple leaf rests on the upper slope.
  const leafBed=group(cap,.64,1.92,.96);
  leafBed.rotation.set(-1.27,.16,-.42);
  cutout(leafBed,'#efaa36',[[0,-.31],[-.12,-.17],[-.39,-.12],[-.30,-.04],[-.46,.17],[-.24,.14],[-.28,.34],[-.09,.23],[0,.52],[.09,.25],[.28,.36],[.24,.12],[.46,.20],[.31,-.05],[.38,-.12],[.12,-.16]],.028);
  rod(leafBed,P.woodLight,[0,-.43,.021],[0,.28,.026],.025,.010,6);
}
function storedAcorn(p,x,y,z,r,tilt,lit=false) {
  const nut=acorn(p,x,y,z,r);
  nut.rotation.set(.32+.45*Math.cos(x*8+tilt),x*1.2,tilt);
  nut.children[0].material=lit?MAT.litNut:MAT.nut;
  nut.children[1].material=MAT.nut;
}
function openDoor(front) {
  // The chamber is recessed behind the actual opening in the trunk mesh.
  const door=group(front,0,0,2.02);
  archedSlab(door,'#704024',.92,1.24,.06,.025);
  const inner=group(door,0,.02,.075);
  archedSlab(inner,'#513020',.77,1.16,.03,.016);
  box(door,P.woodLight,0,.075,.50,1.85,.15,.83,.068);
  const arch=[[-.91,.07,2.52,.16,.18],[-.91,1.21,2.52,.15,.17]];
  for(let j=1;j<=16;j++){
    const a=Math.PI-j*Math.PI/16;
    arch.push([.91*Math.cos(a),1.21+.91*Math.sin(a),2.54,.15,.17]);
  }
  arch.push([.91,.06,2.52,.16,.18]);
  sweep(front,P.woodLight,arch,9,[0,0,1]);
  for(const side of sides) {
    const shutter=group(front,side*.82,.09,2.53);
    shutter.rotation.y=side*1.02;
    for(let i=0;i<3;i++){
      const h=1.31+.11*i;
      box(shutter,i%2?P.woodLight:'#ad7043',side*(i+.5)*.125,h/2,0,.121,h,.09,.032);
    }
    for(const y of [.27,1.04]) box(shutter,P.bark,side*.18,y,.061,.40,.086,.06,.018);
  }
}
function buntingArc(p) {
  const y=i=>3.80-.32*Math.sin(i*Math.PI/8), point=i=>{
    const a=(i/8-.5)*1.48;
    return [2.78*Math.sin(a),y(i),2.78*Math.cos(a)];
  };
  for(let i=0;i<8;i++){
    rod(p,P.straw,point(i),point(i+1),.022,.022,5);
    const [x,h,z]=point(i+.5);
    const flag=cutout(p,[P.scarf,P.gold,P.ruby,P.teal][i%4],[[-.165,0],[.16,0],[.022,-.29]],.024);
    flag.position.set(x,h,z);flag.rotation.y=(i/8-.5)*1.48;
  }
}
function buildBarn() {
  const root=group(),house=joint(root,'house'),pile=joint(house,'pile'),parts={pile};
  const stores=joint(house,'stores');
  hollowOak(house);
  for(let i=0;i<4;i++){
    const front=group(house);
    front.rotation.y=i*Math.PI/2;
    let entrance=front;
    if(i===0){
      parts.door=joint(front,'door',0,0,2.49);
      entrance=group(parts.door,0,0,-2.49);
    }
    openDoor(entrance);
    const store=joint(stores,'store'+i,2.41*Math.sin(front.rotation.y),.13,2.41*Math.cos(front.rotation.y));
    store.rotation.y=front.rotation.y;
    for(let row=0;row<3;row++)for(let n=0;n<4-row;n++){
      const x=(n-(3-row)*.5)*.35;
      storedAcorn(store,x,.20+row*.30,-.1*row+.07*Math.sin(n*3),.236,.48*Math.sin(n*3.8+row),true);
    }
    stripedAwning(front,0,2.42,2.59,1.99,.63,P.scarf);
    const sign=group(front,0,2.87,2.69);
    box(sign,P.barkDark,0,0,0,.89,.48,.12,.085);
    box(sign,P.heartwood,0,0,.064,.78,.37,.066,.064);
    acorn(sign,0,0,.17,.16);
    buntingArc(front);
    const corner=group(front);corner.rotation.y=Math.PI/4;
    windowRound(corner,0,2.35,2.64,.47);
    // Low clusters of oak leaves tuck beneath the eaves, clear of the flags.
    for(let j=0;j<6;j++){
      const a=(j-2.5)*.115,stem=group(corner);
      stem.rotation.y=a;
      const sprig=leaf(stem,[P.leaf,'#94ab47','#c2bc50'][j%3],0,3.90,2.70,.36+.09*(j%2),.16,.55*Math.sin(j));
      sprig.rotation.x=2.39+.22*Math.cos(j);
    }
    sweep(corner,P.bark,[[0,.03,3.14,.39,.14],[-.10,.26,2.84,.32,.24],[-.31,.85,2.61,.23,.17],[-.53,1.68,2.54,.17,.14],[-.56,3.94,2.60,.082,.054]],10);
    for(const side of sides){
      const bark=group(front);bark.rotation.y=side*.46;
      sweep(bark,'#956244',[[0,.03,2.94,.18,.13],[side*.13,.63,2.66,.13,.11],[side*.09,1.64,2.66,.09,.06],[0,3.03,2.64,.052,.044],[side*.095,4.15,2.68,.027,.019]],8);
    }
    const bracket=group(front);bracket.rotation.y=-.42;
    rod(bracket,P.iron,[0,2.40,2.56],[0,2.40,2.93],.044,.038,7);
    rod(bracket,P.iron,[0,2.40,2.92],[0,2.26,2.92],.028,.025,7);
    lantern(bracket,0,1.70,2.92,.28);
    oval(bracket,P.honey,0,1.96,2.92,.123,.164,.123,9,6,MAT.amber);
    const jar=group(corner,-.48,0,2.71);
    profile(jar,i%2?'#ad704a':'#7da493',0,0,0,[[0,0],[.29,0],[.38,.18],[.37,.50],[.29,.63],[.34,.69],[.35,.78],[.26,.78],[.24,.68]],14,MAT.nut);
    hoop(jar,P.straw,0,.67,0,.305,.035);
    storedAcorn(jar,.014,.79,.013,.19,.26);
  }
  mushroomRoof(house);
  pile.position.set(1.44,0,2.38);
  for(let row=0;row<4;row++){
    const count=[9,7,4,1][row],radius=[.56,.41,.24,0][row];
    for(let i=0;i<count;i++){
      const a=i*TAU/count+row*.74;
      storedAcorn(pile,radius*Math.cos(a)+row*.026,.266+row*.28+.03*Math.sin(i*4),radius*.74*Math.sin(a),.27+.025*Math.sin(i*3),.80*Math.cos(a));
    }
  }
  bake(root);
  seatOnGround(house);seatOnGround(pile);
  pack(root,[parts.door,pile,stores]);
  return {root,parts};
}
export function makeBarn() {
  const {root,parts}=instance('barn',buildBarn);
  const house=root.getObjectByName('house'),pile=parts.pile;
  const stores=Array.from({length:4},(_,i)=>root.getObjectByName('store'+i));
  return {root,parts,update(dt,{hpFrac=1,hitT=Infinity,t=0}={}){
    const shake=Math.max(0,1-hitT/.38);
    house.rotation.z=shake*Math.sin((shake*8+t)*3.4)*.044;
    const fill=Math.cbrt(Math.max(0,Math.min(1,hpFrac)));
    pile.scale.setScalar(fill);
    for(const store of stores)store.scale.setScalar(fill);
  }};
}
function roundedPlate(p,color,y,w,h,r) {
  const s=new THREE.Shape(), a=w/2-r,b=w/2;
  s.moveTo(-a,-b);s.lineTo(a,-b);s.absarc(a,-a,r,-Math.PI/2,0);
  s.lineTo(b,a);s.absarc(a,a,r,0,Math.PI/2);
  s.lineTo(-a,b);s.absarc(-a,a,r,Math.PI/2,Math.PI);
  s.lineTo(-b,-a);s.absarc(-a,-a,r,Math.PI,Math.PI*1.5);
  s.closePath();
  const geo=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelThickness:.019,bevelSize:.023,bevelSegments:2,curveSegments:4}).rotateX(-Math.PI/2);
  return piece(p,geo,color,0,y,0);
}
function buildPad() {
  const root=group();
  roundedPlate(root,P.bark,.022,1.57,.096,.21);
  roundedPlate(root,P.cream,.114,1.54,.056,.20);
  const panel=roundedPlate(root,'#dcab74',.178,1.34,.026,.168);
  panel.material=MAT.clay.clone();
  const ring=piece(root,new THREE.RingGeometry(.475,.539,48).rotateX(-Math.PI/2),P.white,0,.230,0,MAT.clay.clone());
  ring.material.color.set(P.gold);
  ring.name='ring';panel.name='panel';
  panel.removeFromParent();ring.removeFromParent();
  const mark=group(root,0,.228,0);
  mark.rotation.x=-Math.PI/2;
  const foot=cutout(mark,P.heartwood,[[-.16,-.08],[-.13,.07],[0,.133],[.13,.07],[.16,-.08],[0,-.13]],.009);
  foot.position.y=-.045;
  for(let i=-1;i<=1;i++) stamp(mark,P.heartwood,i*.109,.126-.034*Math.abs(i),0,.05,.065);
  bake(root);
  root.add(panel,ring);
  return {root,parts:{panel,ring},update(){}};
}
export function makePad() {
  const rig=instance('pad',buildPad);
  rig.update=()=>{};
  return rig;
}
function buildPlotBase() {
  const p=group();
  stoneRing(p,0,0,0,.96,.17,10);
  oval(p,'#976950',0,.116,0,.77,.088,.77,14,5);
  const plus=group(p,0,.212,0);
  for(const yaw of [0,Math.PI/2]) box(plus,P.cream,0,0,0,.44,.041,.125,.018).rotation.y=yaw;
  leaf(p,P.leaf,.24,.18,-.19,.244,.073,-.63);
  leaf(p,P.leafLight,.254,.18,-.20,.171,.058,.71);
  return bake(p);
}
export function makePlotBase() {return cached('plotBase',buildPlotBase).clone();}
// v2 orchard plot: a tilled mound with a sapling inside a low picket fence, so a tree plot reads as
// one from across the map before its '+ 나무 터' tag is in range.
function buildOrchardBase() {
  const p=group();
  oval(p,'#8a5a3c',0,.06,0,.86,.09,.86,16,5);
  oval(p,'#6f4630',0,.12,0,.5,.07,.5,14,4);
  for(let i=0;i<5;i++) {
    const a=i*TAU/5+.3;
    oval(p,'#5c3a29',.32*Math.sin(a),.165,.32*Math.cos(a),.05,.022,.05,6,3);
  }
  rod(p,P.bark,[0,.13,0],[.02,.66,.01],.036,.022);
  for(const [yaw,c,y,len,tilt] of [[0,P.leaf,.6,.36,-.85],[0,P.leafLight,.63,.34,.9],[Math.PI/2,P.leaf,.52,.3,-1],[Math.PI/2,P.leafLight,.55,.28,1.05]]) {
    const g=group(p,.02,0,.01);
    g.rotation.y=yaw;
    leaf(g,c,0,y,0,len,.16,tilt);
  }
  oval(p,P.leafLight,.02,.68,.01,.08,.1,.08,10,6);
  const posts=12, r=.98;
  for(let i=0;i<posts;i++) {
    const a=i*TAU/posts;
    box(p,P.woodLight,r*Math.sin(a),.17,r*Math.cos(a),.07,.34,.07,.015).rotation.y=a;
  }
  for(const y of [.13,.27]) hoop(p,P.wood,0,y,0,r,.018);
  return bake(p);
}
export function makeOrchardBase() {return cached('orchardBase',buildOrchardBase).clone();}
// v2.1 high-ground plot (언덕 터): a raised mound behind a dry-stone wall, with a step on the pad side and
// a red pennant. The tower, or the empty plot's marker, stands on its flat top HILL.top above the field,
// so high ground reads as higher beside an ordinary plot and from across the map. `side` turns the step
// toward the pad in quarter turns from +Z; the pennant always faces the camera.
// rim: where the flat top starts to fall away; foot: the edge of the grassy apron (for the view's ground height).
export const HILL = Object.freeze({ top:.7, rim:1.2, foot:1.86 });
function buildHillBase(side) {
  const p=group(), top=HILL.top;
  oval(p,'#86995a',0,0,0,HILL.foot,.15,HILL.foot,18,5);
  stoneRing(p,0,0,0,1.52,top*.8,13);
  // A second, narrower course so the wall steps in toward the top.
  const upper=group(p);upper.rotation.y=TAU/26;
  stoneRing(upper,0,top*.42,0,1.36,top*.42,11);
  profile(p,'#93a659',0,0,0,[[1.36,top*.74],[1.33,top*.9],[1.19,top],[0,top]],20);
  oval(p,'#a9b96c',0,top-.012,0,.93,.03,.93,16,4);
  const step=group(p);step.rotation.y=side*Math.PI/2;
  box(step,'#c2c1b1',0,.32,1.5,.76,.16,.36,.045);
  for(const [a,len,tilt] of [[.75,.3,-.5],[1.02,.24,.55],[2.5,.28,-.6],[3.75,.3,.5],[4.1,.22,-.45],[5.45,.26,.6]]){
    const tuft=group(p,1.27*Math.sin(a),top*.9,1.27*Math.cos(a));
    tuft.rotation.y=a;
    leaf(tuft,a%2>1?P.leaf:P.leafLight,0,0,0,len,.07,tilt);
  }
  for(const [x,z,r] of [[-1.62,.72,.17],[1.5,1.02,.13],[-.86,-1.6,.15]]) oval(p,'#a2aca7',x,.07,z,r,r*.7,r*.85,7,4);
  rod(p,P.wood,[1.02,top*.7,-.98],[1.02,top+2,-.98],.048,.032);
  box(p,'#e2553f',1.28,top+1.8,-.98,.48,.29,.03,.01);
  box(p,'#f7c552',1.28,top+1.8,-.98,.21,.1,.036,.01);
  oval(p,P.gold,1.02,top+2.02,-.98,.06,.06,.06,8,5);
  return bake(p);
}
export function makeHillBase(side=0) {return cached('hillBase:'+side,()=>buildHillBase(side)).clone();}
function buildCrate() {
  const root=group(),chute=joint(root,'chute',0,.52,0);
  acornBasket(root,0,0,0,.48);
  // A folded leaf canopy, with side veins converging at the stem.
  const leafTop=group(chute,0,1.13,0);
  const verts=[],idx=[],colors=[];
  const sections=[[-.94,.018,0],[-.66,.47,.156],[-.24,.82,.285],[.20,.77,.30],[.60,.52,.21],[.96,.025,.068]];
  for(const [z,width,height] of [sections[1],sections[4]])for(const side of sides){
    rod(chute,P.straw,[side*.31,-.106,Math.sign(z)*.31],[side*width,1.13+height-2**1.4*.12,z],.014,.019,5);
  }
  const tint=new THREE.Color();
  for(let j=0;j<sections.length;j++){
    const [z,w,h]=sections[j];
    for(let k=-2;k<=2;k++){
      const x=k*w/2;
      verts.push(x,h-Math.abs(k)**1.4*.12,z);
      tint.set(k===0?'#afc965':(j+k)%2?'#7ca758':'#91b45e');
      colors.push(tint.r,tint.g,tint.b);
      if(j<sections.length-1&&k<2){
        const a=j*5+k+2;
        idx.push(a,a+5,a+1,a+1,a+5,a+6);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();
  const twoSided=MAT.clay.clone();twoSided.side=THREE.DoubleSide;
  piece(leafTop,geo,null,0,0,0,twoSided);
  for(let i=0;i<sections.length-1;i++) {
    const [z,,y]=sections[i],[next,,yn]=sections[i+1];
    rod(leafTop,'#ced887',[0,y+.008,z],[0,yn+.008,next],.023,.016,6);
    if(i>0) for(const s of sides) rod(leafTop,'#adc479',[0,y+.008,z],[s*sections[i][1]*.73,y-.12,z+.16],.015,.009,5);
  }
  bake(root);
  return {root,parts:{chute}};
}
export function makeCrate() {
  const {root,parts}=instance('crate',buildCrate),{chute}=parts;
  let clock=0;
  return {root,parts,update(dt,{t}={}){clock=t??clock+dt;chute.rotation.z=.063*Math.sin(clock*2.15);}};
}
