// 6.0.0 the stars of a Lv5 tower, shown on the tower itself (owner: FEEL; docs/V6.md section 12). Each branch has one small thing of its own: a star bought
// sets one more of them on the tower's rim (up to STAR_UNITS, the joints 'star1'...), and 각성 II lifts a crest of four, which turns over the tower's head
// (the joint 'awaken2'). They are baked with the tower in its own materials, so a star costs no draw call and no new texture.
import { PAL as P } from './palette.js';
import { group,joint,oval,box,cyl,rod,profile,sweep,leaf,sides,TAU,MAT,piece } from './geo.js';
import { TorusGeometry } from 'three';
import { burr,pinecone } from './details.js';

// A light hoop: these rings are a hand wide.
const hoop=(p,c,x,y,z,r,tube,mat,seg=9)=>piece(p,new TorusGeometry(r,tube,4,seg).rotateX(Math.PI/2),c,x,y,z,mat);

export const STAR_UNITS=['star1','star2','star3','star4','star5','star6'];
// Each draws its thing on the ground of g, about 0.3 wide.
const UNIT={
  sniper(g){ for(const [x,r] of [[-.06,-.16],[0,0],[.06,.16]]){const a=group(g,x,0,0);a.rotation.z=-r;rod(a,P.woodLight,[0,0,0],[0,.42,0],.02,.02,5);cyl(a,P.iron,0,.47,0,.0,.05,.12,5,MAT.metal);for(const s of sides) box(a,P.scarf,s*.03,.07,0,.05,.1,.012);} hoop(g,P.barkDark,0,.16,0,.08,.025); },
  rapid(g){ pinecone(g,0,.15,0,.15,true); },
  mortar(g){ oval(g,P.iron,0,.16,0,.155,.155,.155,9,6,MAT.metal); cyl(g,P.brass,0,.32,0,.045,.06,.07,7,MAT.metal); oval(g,P.gold,0,.39,0,.04,.055,.04,6,4,MAT.amber); },
  burst(g){ burr(g,0,.16,0,.165); },
  freeze(g){ for(const [x,z,k,t] of [[0,0,.46,0],[.1,.03,.28,-.3],[-.09,.04,.32,.28]]){const c=group(g,x,0,z);c.rotation.z=t;sweep(c,'#a6e3ea',[[0,0,0,.05,.05],[0,k*.3,0,.075,.07],[0,k*.8,0,.05,.045],[0,k,0,.004,.004]],5);} },
  jet(g){ profile(g,'#ad7857',0,0,0,[[.10,0],[.145,.06],[.145,.24],[.10,.30],[0,.30]],9); hoop(g,P.iron,0,.15,0,.148,.018,MAT.metal); sweep(g,P.sky,[[0,.28,0,.05,.05],[0,.42,.02,.045,.045],[0,.46,.10,.03,.03],[0,.38,.15,.015,.015]],6,undefined,MAT.water); },
  queen(g){ profile(g,P.gold,0,0,0,[[.10,0],[.15,.07],[.14,.18],[.10,.23],[.12,.27],[0,.27]],9); oval(g,P.honey,0,.27,0,.10,.05,.10,8,4); },
  hornet(g){ oval(g,'#b65a3c',0,.17,0,.14,.17,.14,9,6); oval(g,'#74463f',0,.17,0,.146,.05,.146,9,4); rod(g,P.woodLight,[0,.32,0],[0,.48,0],.035,.004,5); for(const s of sides) rod(g,P.woodLight,[s*.1,.2,0],[s*.24,.27,0],.03,.004,5); },
  storm(g){ for(let i=0;i<3;i++) oval(g,'#ccdbea',(i-1)*.10,.34+(i===1?.05:0),0,.10,.085,.09,8,5); rod(g,P.gold,[.03,.28,0],[-.04,.16,0],.025,.022,4,MAT.amber); rod(g,P.gold,[-.04,.16,0],[.03,.16,0],.02,.02,4,MAT.amber); rod(g,P.gold,[.03,.16,0],[-.02,0,0],.022,.006,4,MAT.amber); },
  coil(g){ cyl(g,'#cc8352',0,.13,0,.05,.08,.26,7,MAT.metal); for(const y of [.06,.13,.20]) hoop(g,P.brass,0,y,0,.085,.018,MAT.metal); oval(g,P.sky,0,.34,0,.095,.095,.095,9,6,MAT.spark); },
  lens(g){ rod(g,P.brass,[0,0,0],[0,.2,0],.03,.025,5); const f=group(g,0,.34,0);f.rotation.x=-.3; hoop(f,P.gold,0,0,0,.135,.028,MAT.metal).rotation.x=Math.PI/2; oval(f,'#a4e0e0',0,0,0,.13,.13,.03,10,5,MAT.spark); },
  prism(g,i){ sweep(g,['#7ccacb','#f0a4a7','#ac99d1','#7bb5df','#f5d88e','#9ed08a'][i%6],[[0,.0,0,.02,.02],[0,.17,0,.12,.11],[0,.30,0,.09,.085],[0,.44,0,.004,.004]],5); },
  flip(g){ oval(g,'#5b3a6e',0,.10,0,.12,.09,.15,9,5); rod(g,P.barkDark,[0,.15,-.14],[0,.19,.14],.008,.008,4); oval(g,'#3f2a4d',0,.10,.15,.06,.055,.05,7,4); for(const s of sides) for(const z of [-.07,.02,.10]) rod(g,P.barkDark,[s*.09,.07,z],[s*.18,.0,z*1.3],.012,.008,4); },
  carpet(g,i){ for(let k=0;k<4;k++){const a=k*2.4+i;const l=leaf(g,[P.mapleRed,P.mapleOrange,P.mapleYellow,P.mapleOrange][k],.07*Math.cos(a),.05+.05*k,.07*Math.sin(a),.26,.11);l.rotation.set(-1.05,a,0,'YXZ');} },
  fluff(g){ rod(g,'#6f9a45',[0,0,0],[0,.26,0],.02,.018,5); for(let k=0;k<8;k++){const a=k*TAU/8;oval(g,k%2?P.mapleYellow:'#ffd84d',.085*Math.cos(a),.29,.085*Math.sin(a),.06,.03,.06,6,4);} oval(g,P.gold,0,.31,0,.06,.05,.06,7,4); },
  seednet(g){ rod(g,'#6f9a45',[0,0,0],[0,.2,0],.02,.018,5); oval(g,P.cream,0,.33,0,.05,.05,.05,6,4); for(let k=0;k<12;k++){const h=1-2*(k+.5)/12,w=Math.sqrt(1-h*h),a=k*2.4;rod(g,'#f6e3b5',[.04*w*Math.cos(a),.33+.04*h,.04*w*Math.sin(a)],[.15*w*Math.cos(a),.33+.15*h,.15*w*Math.sin(a)],.006,.035,4);} },
  decoy(g){ rod(g,P.wood,[0,0,0],[0,.30,0],.022,.02,5); rod(g,P.woodLight,[-.16,.24,0],[.16,.24,0],.018,.018,4); profile(g,'#7d8f55',0,0,0,[[.10,.08],[.08,.2],[.04,.28]],7); oval(g,'#c9a26b',0,.36,0,.075,.08,.07,8,5); cyl(g,'#e3b565',0,.43,0,.12,.13,.02,9); oval(g,'#d9a95b',0,.46,0,.06,.04,.06,7,4); },
  chime(g){ rod(g,P.wood,[0,0,0],[0,.46,0],.02,.018,5); rod(g,P.woodLight,[0,.44,0],[.15,.44,0],.016,.016,4); profile(g,P.gold,.13,.22,0,[[0,.17],[.05,.15],[.075,.02],[.085,0],[0,.01]],8,MAT.metal); oval(g,P.brass,.13,.20,0,.025,.03,.025,6,4,MAT.metal); },
};
// The branch of a Lv5 tower, by its family and its key (data/towers.js branches' ids, which the art keeps no import of).
const ID={sling:['sniper','rapid'],cannon:['mortar','burst'],fountain:['freeze','jet'],hive:['queen','hornet'],shroom:['storm','coil'],mirror:['lens','prism'],
  trap:['flip','carpet'],dandelion:['fluff','seednet'],scarecrow:['decoy','chime']};
// model: the scaled tower; r: the rim's radius; second: the joint of 각성 II, here the crest.
export function starJoints(model,type,branch,r,second){
  const draw=UNIT[ID[type][branch==='B'?1:0]];
  STAR_UNITS.forEach((name,i)=>{
    // From the front round both sides, so the first star already stands where the camera sees it.
    const a=[.35,-.35,.95,-.95,1.6,-1.6][i], g=joint(model,name,Math.sin(a)*r*1.06,0,Math.cos(a)*r*1.06);
    g.userData.light=true;   // (small things: they take shadow, they cast none. A late board has over a hundred of them: view/art.js attach)
    cyl(g,P.stoneShade,0,.035,0,.17,.19,.07,8);
    const unit=group(g,0,.07,0);unit.rotation.y=a;unit.scale.setScalar(.85);
    draw(unit,i);
  });
  const high=type==='fountain'||type==='sling'||type==='shroom'?2.95:2.75;
  second.userData.light=true;
  hoop(second,P.gold,0,high,0,.60,.035,MAT.metal,20);
  for(let i=0;i<4;i++){
    const a=i*TAU/4, g=group(second,.60*Math.cos(a),high+.02,.60*Math.sin(a));
    g.rotation.y=-a+Math.PI/2;g.scale.setScalar(.95);
    draw(g,i);
    const gem=group(second,.60*Math.cos(a+TAU/8),high,.60*Math.sin(a+TAU/8));
    oval(gem,P.cream,0,0,0,.055,.075,.055,7,4,MAT.amber);
  }
}
