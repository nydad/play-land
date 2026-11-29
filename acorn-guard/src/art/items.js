import { cached } from './rig.js';
import { PAL as P } from './palette.js';
import { group,oval,rod,sweep,hoop,leaf,geometryOf,sides } from './geo.js';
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
function buildProjectile(kind) {
  const p=group();
  switch(kind){
    case 'pinecone': pinecone(p,0,0,0,.127,true).rotation.x=.98;break;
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
    case 'bee': insect(p,false);break;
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
    default: throw new RangeError('Unknown projectile '+kind);
  }
  return geometryOf(p);
}
export function makeProjectileGeometry(kind) {
  const model=kind==='rapid'?'pinecone':kind;
  return cached('projectile:'+model,()=>buildProjectile(model));
}
