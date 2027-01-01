// 6.0.0 합체 (sim/combine.js, docs/V6.md section 13): what an awakened tower puts on when its family's rule card makes it a bigger thing. One dress a card,
// standing round or over the tower of any branch of the family, in the towers' own clay, gold and lamps (no new material: it is drawn in the towers'
// batch). Lengths are the tower's own before the view's scale (a Lv5 tower is about 1.5 wide and 2.9 tall).
// parts.spin turns about the tower's axis, parts.roll about its own x; the view moves both (view/card-fx.js dress).
import * as THREE from 'three';
import { instance,pack } from './rig.js';
import { PAL as P } from './palette.js';
import { group,joint,oval,cyl,rod,hoop,leaf,piece,sides,TAU,bake,MAT } from './geo.js';
import { burr,cutout,pinecone,stamp } from './details.js';
import { mushroom } from './tower-details.js';
import { bee } from './items.js';

const around=(n,f,from=0)=>{for(let i=0;i<n;i++){const a=from+i*TAU/n;f(a,i,Math.cos(a),Math.sin(a));}};
const RAINBOW=['#ef5f55','#f79a3c','#f7d34a','#77c860','#5fb8ea','#9a7fdc'];
// A cone with its point up, its foot at (x, y, z), leaning out by `lean`.
function spike(p,c,x,y,z,r,h,lean=0,yaw=0,mat) {
  const g=group(p,x,y,z);
  g.rotation.set(0,yaw,0);
  const tip=group(g);tip.rotation.x=lean;
  piece(tip,new THREE.ConeGeometry(r,h,6),c,0,h/2,0,mat);
  return g;
}
const DRESS={
  // 솔방울 부채: a peacock's fan of big pinecones opens behind the sling.
  splitCone({root}) {
    const fan=group(root,0,1.25,-.62);fan.rotation.x=-.42;
    const at=i=>{const a=(i-3)*.43;return [Math.sin(a),Math.cos(a)];};
    const edge=[];for(let i=0;i<=12;i++){const [x,y]=at(i/2);edge.push([x*1.42,y*1.42]);}
    cutout(fan,'#f2b35a',[[0,-.1],...edge],.05);
    cutout(fan,P.ruby,[[0,-.12],...edge.map(([x,y])=>[x*.62,y*.62])],.09);
    for(let i=0;i<7;i++){
      const [x,y]=at(i);
      rod(fan,P.heartwood,[0,0,.05],[x*1.5,y*1.5,.07],.05,.045,5);
      pinecone(fan,x*1.72,y*1.72,.08,.3,true).rotation.z=-(i-3)*.43;
    }
    oval(fan,P.gold,0,0,.13,.2,.2,.1,10,5,MAT.metal);
  },
  // 눈덩이 밤송이: a snowy chestnut as big as the gun turns in a cradle behind it.
  rollNut({root,roll}) {
    const ball=roll(0,2.02,-.86);
    burr(ball,0,0,0,.74);
    for(let i=0;i<11;i++){const h=1-2*(i+.5)/11,l=Math.sqrt(1-h*h),a=i*2.4+.5;oval(ball,P.white,l*Math.sin(a)*.6,h*.6,l*Math.cos(a)*.6,.27,.25,.27,7,5);}
    for(const s of sides){
      rod(root,P.wood,[s*.86,.1,-.95],[s*.84,2.04,-.86],.1,.085,7);
      oval(root,P.gold,s*.86,2.05,-.86,.15,.15,.15,8,5,MAT.metal);
    }
    rod(root,P.brass,[-.86,2.03,-.86],[.86,2.03,-.86],.055,.055,6,MAT.metal);
    around(9,(a,i,c,s)=>oval(root,i%2?P.white:'#dff1fb',c*1.34,.14,s*1.34,.24,.15,.24,7,4));
  },
  // 덫 줄줄이: a ring of eight big leaf bundles on a rope goes round and round.
  trapDomino({root,spin}) {
    const ring=spin(0,1.02,0);ring.rotation.z=.07;
    hoop(ring,P.straw,0,0,0,1.5,.055);
    around(8,(a,i,c,s)=>{
      const g=group(ring,c*1.5,0,s*1.5);g.rotation.y=-a+Math.PI/2;
      oval(g,P.brass,0,0,0,.13,.13,.13,8,5,MAT.metal);
      for(let k=-1;k<2;k++){const l=leaf(g,[P.mapleRed,P.mapleOrange,P.mapleYellow][(i+k+3)%3],0,.03,0,.72,.25,k*.72);l.rotation.x=.35;}
    });
    around(4,(a,i,c,s)=>rod(root,P.wood,[c*1.3,0,s*1.3],[c*1.46,1.06,s*1.46],.06,.05,6),.4);
  },
  // 꽁꽁 웅덩이: a crown of icicles round the basin, a snowflake over it.
  puddle({root,spin}) {
    around(10,(a,i,c,s)=>spike(root,i%2?'#a9e0fb':'#e6f8ff',s*1.26,.02,c*1.26,.2,i%2?.78:1.28,.3,a));
    around(10,(a,i,c,s)=>oval(root,P.white,c*1.42,.06,s*1.42,.24,.11,.24,7,4),.3);
    const flake=spin(0,3.05,0);
    around(6,(a,i,c,s)=>{
      const g=group(flake);g.rotation.z=a;
      rod(g,'#d8f4ff',[0,0,0],[0,.72,0],.065,.055,6);
      for(const k of sides) rod(g,'#9fdcfa',[0,.4,0],[k*.2,.6,0],.045,.035,5);
      oval(g,P.white,0,.74,0,.09,.09,.09,6,4);
    });
    oval(flake,P.white,0,0,0,.15,.15,.13,8,5);
  },
  // 쿵쿵 소나기: a pinwheel of long feathers turns over the globe.
  birdFall({root,spin}) {
    const wheel=spin(0,3.02,0);
    around(6,(a,i)=>{
      const g=group(wheel);g.rotation.y=a;
      const f=group(g,0,0,.24);f.rotation.x=Math.PI/2-.2;f.scale.setScalar(.84);
      cutout(f,i%2?P.white:'#ffdf8f',[[-.05,0],[-.25,.45],[-.27,.95],[-.1,1.38],[.1,1.42],[.24,1],[.2,.45],[.05,0]],.05);
      cutout(f,i%2?P.scarf:P.ruby,[[-.2,1.05],[-.09,1.44],[.12,1.47],[.2,1.05]],.08);
      rod(f,P.brass,[0,-.1,0],[0,1.3,0],.03,.015,5);
    });
    oval(wheel,P.gold,0,0,0,.22,.17,.22,10,5,MAT.metal);
    rod(root,P.wood,[0,2.2,-.1],[0,3,0],.05,.05,6);
  },
  // 으라차차 춤: a festival hoop of flags and ribbons swings round its waist.
  strawDance({root,spin}) {
    // (The camera looks down on it: the flags stand out like a skirt in full swing, not hang.)
    const ring=spin(0,1.5,0);ring.rotation.set(.13,0,.1);
    hoop(ring,P.straw,0,0,0,1.02,.1);
    around(9,(a,i,c,s)=>{
      const g=group(ring,c*1.02,0,s*1.02);g.rotation.set(Math.PI/2-.42,0,0);
      const turn=group(ring,c*1.02,.02,s*1.02);turn.rotation.y=-a+Math.PI/2;turn.add(g);g.position.set(0,0,0);
      cutout(g,[P.ruby,P.gold,P.scarf][i%3],[[-.33,0],[.33,0],[.22,.52],[0,.92],[-.22,.52]],.06);
      cutout(g,P.cream,[[-.2,.1],[.2,.1],[.13,.2],[-.13,.2]],.1);
      oval(g,P.gold,0,.96,0,.11,.11,.11,8,5,MAT.metal);
    });
  },
  // 아기벌 대가족: three baby hives at its foot, six fat bees round it.
  babyBee({root,spin}) {
    around(3,(a,i,c,s)=>{
      const g=group(root,s*1.28,.06,c*1.28);
      for(const [y,r] of [[.14,.3],[.33,.36],[.53,.31],[.7,.2]]) oval(g,y===.33?'#ffc04a':P.honey,0,y,0,r,.155,r,10,5);
      const door=group(g);door.rotation.y=a;stamp(door,P.barkDark,0,.3,.37,.11,.12);
    },.5);
    const ring=spin(0,0,0);
    around(6,(a,i,c,s)=>{const g=group(ring,c*1.62,1.5+.42*(i%3),s*1.62);g.rotation.y=-a;bee(g,.26);});
  },
  // 찌릿찌릿 번짐: green caps sprout round its foot, sparks run round its hat.
  venomZap({root,spin}) {
    around(5,(a,i,c,s)=>{const g=group(root,c*1.3,0,s*1.3);g.rotation.set(s*.22,0,-c*.22);g.scale.setScalar(i%2?1.35:1);mushroom(g,0,0,0,.3,i%2?'#8ed34c':'#b6e85e',P.cream);},.2);
    // (A crown of lightning: a zigzag bolt closed on itself.)
    const ring=spin(0,2.35,0),at=i=>{const a=i*TAU/14,r=i%2?1.12:1.5;return [r*Math.cos(a),i%2?.2:-.12,r*Math.sin(a)];};
    for(let i=0;i<14;i++) rod(ring,i%2?'#fff3a0':'#d9ff8a',at(i),at(i+1),.075,.055,5,MAT.spark);
    around(7,(a,i,c,s)=>oval(ring,'#f4ffb8',c*1.52,-.12,s*1.52,.13,.13,.13,8,5,MAT.spark));
  },
  // 무지개 빛줄: a rainbow stands over the mirror, a cloud at each foot.
  mirrorLink({root,spin}) {
    const arch=group(root,0,.35,-.5);arch.rotation.x=-.14;
    RAINBOW.forEach((c,i)=>piece(arch,new THREE.TorusGeometry(2.05-.155*i,.085,5,22,Math.PI),c,0,0,0));
    for(const s of sides) for(const [x,y,r] of [[-.34,0,.3],[0,.13,.4],[.36,.02,.31]]) oval(arch,P.white,s*1.66+x,y,.1,r,r*.8,r*.8,8,5);
    const ring=spin(0,3,-.3);
    around(3,(a,i,c,s)=>oval(ring,'#fff',c*.7,0,s*.7,.1,.1,.1,7,4,MAT.amber));
  },
};
function buildForm(card,rigidParts) {
  const root=group(),parts={};
  const turn=name=>(x,y,z)=>parts[name]=joint(root,'form-'+name,x,y,z);
  DRESS[card]({root,spin:turn('spin'),roll:turn('roll')});
  bake(root,true);
  pack(root,Object.values(parts),rigidParts);
  return {root,parts};
}
export const FORM_DRESSES=Object.keys(DRESS);
export function makeForm(card,rigidParts=false) {
  if(!Object.hasOwn(DRESS,card)) throw new RangeError('Unknown form '+card);
  return instance(['form',card,rigidParts].join(':'),()=>buildForm(card,rigidParts));
}
