import { cached } from './rig.js';
import { PAL as P } from './palette.js';
import { group,oval,rod,box,cyl,sweep,hoop,leaf,geometryOf,sides,TAU } from './geo.js';
import { acorn,burr,pinecone,cutout,stamp } from './details.js';

function insect(p,hornet) {
  const gold=hornet?'#e99045':'#ffd266',r=hornet?.128:.101;
  const insect=group(p);
  insect.scale.setScalar(r);
  sweep(insect,gold,[[0,0,-1.57,.07,.07,P.barkDark],[0,0,-1.25,.47,.46,P.barkDark],[0,0,-.89,.73,.69,gold],[0,0,-.59,.77,.76,gold],[0,0,-.55,.78,.76,P.barkDark],[0,0,-.22,.81,.79,P.barkDark],[0,0,-.18,.81,.79,gold],[0,.02,.30,.70,.70,gold],[0,.04,.55,.38,.40]],8);
  oval(insect,hornet?'#86543e':P.barkDark,0,.09,.57,.59,.58,.56,8,4);
  for(const s of sides){
    const wing=group(insect,s*.35,.43,-.10);
    wing.rotation.set(-1.03,0,-s*.38);
    cutout(wing,'#c8e8ea',[[0,0],[s*.37,-.28],[s*1.19,-.10],[s*1.36,.17],[s*1.12,.48],[s*.56,.41]],.087);
    stamp(insect,P.cream,s*.26,.17,1.01,.18,.185,s*.45,6);
    stamp(insect,P.eye,s*.267,.18,1.05,.097,.117,s*.45,5);
  }
  if(hornet)rod(insect,P.eye,[0,0,-1.17],[0,-.07,-1.99],.16,0,4);
}
// 6.0.0 one bee of half length about r, facing +z (art/forms.js).
export function bee(p,r) {const g=group(p);g.scale.setScalar(r/.16);insect(g,false);return g;}
// v2.1 leaf trap piles: a dark mound under maple leaves with the brass spring peeking out (flip: bigger, dark red,
// an iron coil; carpet: smaller, yellow and orange). Geometry in metres: the view draws them at scale 1.
function trapPile(p,scale,colors,coil) {
  const g=group(p);
  g.scale.setScalar(scale);
  oval(g,'#6b3f24',0,.03,0,.44,.06,.44);
  for(let i=0;i<9;i++){
    const a=i*2.4, d=.34*Math.sqrt((i+.5)/9);
    const l=leaf(g,colors[i%colors.length],d*Math.cos(a),.06+.018*(i%3),d*Math.sin(a),.26,.095);
    l.rotation.set(-1.32+.2*(i%2),a,0,'YXZ');
  }
  hoop(g,coil,0,.08,0,.07,.018);
}
// 3.2.3 도토리 부메랑 (the hero's throw): a flat V of wood in a darker rim with a small acorn at its elbow, about 0.9 m across; it lies in the XZ plane and the
// view spins it about Y. By hero stage: plain wood (Lv1-14), teal rim and a bronze acorn (Lv15-24), gold (Lv25 on).
function boomerang(p,blade,rim,gold) {
  const g=group(p), v=[[-.44,.15],[-.03,-.15],[.03,-.15],[.44,.15],[.37,.30],[0,.075],[-.37,.30]];
  const edge=cutout(g,rim,v.map(([x,y])=>[x*1.14,(y-.07)*1.14+.07]),.035);
  edge.rotation.x=Math.PI/2; edge.position.y=-.012;
  const wing=cutout(g,blade,v,.05);
  wing.rotation.x=Math.PI/2;
  acorn(g,0,.04,-.02,.1,gold,true);
}
// 3.4.0 홀씨 (owner: "초소 2종류 발굴해봐"): seven round tufts in a ball (each a little pale clump; the view's projectile is a 3D
// instance, so the "billboard" tufts of the design are round enough to read the same from every side), a seed core, and three
// seeds trailing behind it, each a dark seed on a stalk under its own small tuft. colors: the tufts; seed: the seeds' colour.
function seedPuff(p,colors,seed){
  oval(p,seed,0,0,0,.05,.05,.05,6,4);
  for(let i=0;i<7;i++){
    const h=1-2*(i+.5)/7, w=Math.sqrt(1-h*h), a=i*2.4, r=.085;
    oval(p,colors[i%colors.length],w*Math.cos(a)*r,h*r,w*Math.sin(a)*r,.075,.07,.075,6,4);
  }
  for(let i=0;i<3;i++){
    const a=i*TAU/3+.4, x=.08*Math.cos(a), y=.06*Math.sin(a), z=-.2-.07*i;
    rod(p,P.cream,[x*.5,y*.5,-.1],[x,y,z],.006,.006,3);
    oval(p,colors[(i+1)%colors.length],x,y,z,.035,.035,.025,5,3);
    oval(p,seed===P.cream?P.barkDark:seed,x*.6,y*.6,-.1-.02*i,.014,.014,.024,4,3);
  }
}
function buildProjectile(kind) {
  const p=group();
  switch(kind){
    case 'pinecone': pinecone(p,0,0,0,.127,true).rotation.x=.98;break;
    case 'boomerang': boomerang(p,P.woodLight,P.barkDark,false);break;
    case 'boomerang2': boomerang(p,P.wood,P.teal,false);break;
    case 'boomerang3': boomerang(p,'#f5c64a',P.brass,true);break;
    case 'ultCone': pinecone(p,0,0,0,.488).rotation.x=.24;break;
    case 'sniper':
      rod(p,P.wood,[0,0,-.39],[0,0,.26],.038,.035,7);
      acorn(p,0,0,.239,.097,false,true).rotation.x=-Math.PI/2;
      for(const s of sides){
        const vane=cutout(p,P.teal,[[0,0],[s*.075,-.12],[s*.07,-.23],[0,-.18]],.018);
        vane.rotation.x=Math.PI/2;vane.position.z=-.15;
      }
      break;
    case 'chestnut': burr(p,0,0,0,.18);break;
    case 'mortar': burr(p,0,0,0,.29);break;
    case 'spike': sweep(p,P.heartwood,[[0,0,-.15,.021,.02],[0,0,-.075,.069,.062],[0,0,.20,.003,.003]],6);break;
    case 'jet': oval(p,'#79cee9',0,0,0,.5,.5,.5,10,6);break;
    // 3.4.0 the dandelion's seed puffs: a fluffy ball of seed tufts with seeds trailing behind (the view flies it along +z).
    case 'puff': seedPuff(p,[P.white,'#f4f0e4',P.white],P.cream);break;
    case 'fluff': seedPuff(p,['#fff4d2',P.white,'#ffd35c'],P.gold);break;
    case 'seednet': seedPuff(p,['#f6e3b5',P.white,'#f0cf8a'],'#e9a23b');break;
    // 3.4.0 the straw a toppling scarecrow sheds (an effects particle): three crossed stalks, about 0.3 m.
    case 'straw':
      for(let i=0;i<3;i++){
        const a=i*1.05;
        rod(p,i%2?P.straw:'#f2d08c',[-.15*Math.cos(a),0,-.15*Math.sin(a)],[.15*Math.cos(a),.02*i,.15*Math.sin(a)],.014,.01,3);
      }
      break;
    case 'bee': insect(p,false);break;
    // 6.0.0 합체 (view/card-fx.js): the snowball chestnut (radius 1), a cluster of ice (1 tall), the sweep's present tied in a cloth (.6 tall).
    case 'snowburr':
      burr(p,0,0,0,.94);
      for(let i=0;i<14;i++){const h=1-2*(i+.5)/14,l=Math.sqrt(1-h*h),a=i*2.4+.5;oval(p,i%3?P.white:'#dcf0fb',l*Math.sin(a)*.66,h*.66,l*Math.cos(a)*.66,.42,.4,.42,8,6);}
      break;
    case 'birdball':   // (a round bird on its way down, wings up: half a metre)
      oval(p,'#4a5390',0,0,0,.25,.23,.25,10,7);oval(p,'#e9dcc4',0,-.06,.07,.19,.17,.2,8,6);
      rod(p,P.mapleOrange,[0,.02,.22],[0,0,.38],.06,.01,6);
      for(const s of sides){const w=rod(p,'#3a4274',[s*.2,.05,0],[s*.46,.34,-.04],.11,.03,5);w.scale.z*=.5;oval(p,P.white,s*.1,.09,.2,.06,.065,.03,7,5);oval(p,P.barkDark,s*.1,.09,.225,.028,.03,.02,6,4);}
      break;
    case 'ice':
      for(const [x,z,r,h,c,tilt] of [[0,0,.17,1,'#dff5ff',0],[.2,.06,.13,.66,'#a4dcf8',-.34],[-.17,.12,.12,.56,'#bfe9fc',.38],[.02,-.2,.11,.5,'#f3fcff',.1]]) rod(p,c,[x,0,z],[x-tilt*h*.6,h,z],r,.01,5);
      break;
    case 'gift':
      oval(p,P.cream,0,.21,0,.27,.22,.25,9,6);
      oval(p,P.mapleOrange,0,.21,0,.285,.06,.265,9,4);
      cyl(p,P.mapleOrange,0,.44,0,.075,.1,.07,8);
      for(const s of sides){const e=sweep(p,P.mapleOrange,[[0,.45,0,.05,.05],[s*.13,.58,0,.1,.06],[s*.27,.6,.02,.02,.02]],6);e.name='ear';}
      acorn(p,0,.6,.02,.1,true,true);
      break;
    case 'hornet': insect(p,true);break;
    case 'trap': trapPile(p,1,[P.mapleRed,P.mapleOrange,P.mapleYellow],P.brass);break;
    case 'trapFlip': trapPile(p,1.25,['#a3402c','#c75a2e'],P.iron);break;
    case 'trapCarpet': trapPile(p,.8,[P.mapleYellow,P.mapleOrange],P.brass);break;
    case 'leafBundle':
      // Three leaves tied at the stem, about 0.3 m: what the arm flicks onto the road.
      for(let i=0;i<3;i++) leaf(p,[P.mapleRed,P.mapleOrange,P.mapleYellow][i],0,0,0,.3,.1,(i-1)*.55);
      oval(p,P.straw,0,.02,0,.035,.03,.035);
      break;
    case 'acornCoin':
    case 'goldCoin': acorn(p,0,0,0,.131,kind==='goldCoin',true);break;
    // 3.8.0 봄숲 아기 다람쥐: a baby squirrel sitting up, facing +z, its big pale tail curled over its back; about 0.5 m, under 200 vertices
    // (the view draws it with the items, instanced).
    case 'squirrel': {
      oval(p,'#d98d55',0,.15,0,.11,.13,.12,6,4);
      oval(p,'#d98d55',0,.31,.05,.095,.085,.09,6,4);
      oval(p,'#f6e7c8',0,.27,-.15,.075,.17,.085,6,4).rotation.x=-.35;
      oval(p,'#fff4e0',0,.44,-.09,.06,.06,.065,5,3);
      for(const s of sides){
        oval(p,'#b9693c',s*.055,.4,.04,.025,.04,.018,4,2);
        oval(p,P.eye,s*.038,.33,.125,.017,.02,.014,4,2);
      }
      break;
    }
    default: throw new RangeError('Unknown projectile '+kind);
  }
  return geometryOf(p);
}
export function makeProjectileGeometry(kind) {
  const model=kind==='rapid'?'pinecone':kind;
  return cached('projectile:'+model,()=>buildProjectile(model));
}
// v2.1 log roll: an oak log lying along X, centred on its own axis so the view can spin it about X.
// Pale sawn ends, bark ridges, branch stubs and a moss patch break the tube so the roll reads from above.
// wide: the size factor of the Lv25 log (3.2.0, constants.js LOGROLL.evolvedWidth over LOGROLL.width, rounded).
export const LOG = Object.freeze({ radius:.5, length:2.3, wide:1.3 });
function buildLog() {
  const p=group(), r=LOG.radius, half=LOG.length/2;
  rod(p,'#a06a42',[-half+.1,0,0],[half-.1,0,0],r,r*.94,12);
  for(const s of sides){
    const x=s*half, cap=s<0?r:r*.94;
    // The sawn end: a pale rim seen from above, growth rings seen from the side.
    rod(p,P.heartwood,[x-s*.1,0,0],[x,0,0],cap*1.02,cap*1.02,12);
    rod(p,P.woodLight,[x,0,0],[x+s*.02,0,0],cap*.72,cap*.7,10);
    rod(p,P.heartwood,[x+s*.02,0,0],[x+s*.035,0,0],cap*.42,cap*.4,8);
    rod(p,P.wood,[x+s*.035,0,0],[x+s*.045,0,0],cap*.14,cap*.12,6);
  }
  // Bark ridges: [along X, angle around the log, length, colour].
  for(const [x,a,len,c] of [[-.38,.3,1.1,P.barkDark],[.36,1.3,.9,'#c58f5e'],[-.1,2.3,1.5,P.barkDark],[.42,3.3,.8,'#c58f5e'],
    [-.5,4.3,.8,P.barkDark],[.12,5.3,1.2,'#c58f5e']]){
    const strip=box(p,c,x,r*.97*Math.cos(a),r*.97*Math.sin(a),len,.07,.17);
    strip.rotation.x=a;
  }
  // Sawn-off branch stubs.
  for(const [x,a,h] of [[-.6,.8,.22],[.62,2.85,.19],[.05,4.8,.16]]){
    const c=Math.cos(a), n=Math.sin(a);
    rod(p,'#8a5a3a',[x,r*.8*c,r*.8*n],[x,(r+h)*c,(r+h)*n],.12,.095,7);
    rod(p,P.heartwood,[x,(r+h)*c,(r+h)*n],[x,(r+h+.015)*c,(r+h+.015)*n],.085,.08,7);
  }
  const moss=oval(p,P.leaf,.3,r*.97*Math.cos(TAU*.6),r*.97*Math.sin(TAU*.6),.34,.05,.22,8,4);
  moss.rotation.x=TAU*.6;
  return geometryOf(p,false);
}
export function makeLogGeometry() { return cached('log',buildLog); }
