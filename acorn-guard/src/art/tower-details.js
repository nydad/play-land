import { PAL as P } from './palette.js';
import { group,oval,cyl,box,rod,profile,hoop,leaf,sides,TAU,MAT } from './geo.js';
import { ear,face,cutout,stamp,acorn,basket } from './details.js';

export function stoneRing(p,x,y,z,r,h,n=9) {
  cyl(p,P.stoneShade,x,y+h*.43,z,r*.98,r*.95,h*.86,n);
  for(let i=0;i<n;i++) {
    const a=i*TAU/n;
    const stone=box(p,['#b8b9a9','#a2aca7','#b2aea1'][i%3],x+r*.79*Math.sin(a),y+h*.53,z+r*.79*Math.cos(a),r*1.73*Math.sin(Math.PI/n),h,r*.34,.055);
    stone.rotation.y=a;
  }
}
export function guard(p,x,y,z,s) {
  const g=group(p,x,y,z);
  oval(g,P.fur,0,.22,0,.172,.214,.15);
  oval(g,P.scarf,0,.33,0,.173,.052,.154);
  oval(g,P.fur,0,.48,.015,.223,.191,.179);
  for(const side of sides) ear(g,side*.14,.57,-.025,.094,P.fur).rotation.z=-side*.24;
  oval(g,P.cream,0,.43,.135,.16,.099,.081);
  face(g,.088,.495,.166,.039);
  oval(g,P.eye,0,.458,.214,.033,.026,.022,6,3);
  oval(g,P.teal,0,.61,-.014,.194,.06,.161);
  oval(g,P.furShade,.135,.25,-.12,.114,.198,.113).rotation.z=-.44;
  for(const side of sides) oval(g,P.woodLight,side*.14,.216,.095,.061,.08,.066);
  g.scale.setScalar(s);
}
export function stripedAwning(p,x,y,z,w,d,c=P.ruby) {
  const g=group(p,x,y,z);
  g.rotation.x=.20;
  for(let i=0;i<5;i++) {
    const shade=i%2?P.cream:c;
    box(g,shade,(i-2)*w/5,0,0,w/5+.002,.075,d,.023);
    oval(g,shade,(i-2)*w/5,-.057,d*.45,w*.099,.128,.052,8,4);
  }
}
export function mushroom(p,x,y,z,r,capColor,spots=P.cream,glow=false) {
  const g=group(p,x,y,z);
  profile(g,'#f2dfbe',0,0,0,[[0,0],[.34,0],[.37,.17],[.27,.44],[.235,.86],[.30,1.09]],12);
  profile(g,'#f0cba7',0,0,0,[[.22,.88],[.7,.9],[.97,1.01],[.99,1.075]],16);
  profile(g,capColor,0,0,0,[[.94,.99],[1,1.07],[.95,1.23],[.73,1.47],[.38,1.62],[.10,1.65],[0,1.65]],16);
  for(let i=0;i<7;i++){
    const a=i*TAU/7+.19, rad=i%2?.66:.78;
    const patch=oval(g,spots,rad*Math.sin(a),i%2?1.475:1.38,rad*Math.cos(a),.13,i%2?.046:.054,.143,8,4,glow?MAT.spark:MAT.clay);
    patch.rotation.set(.68,a,0,'YXZ');
  }
  oval(g,spots,-.12,1.629,.098,.17,.046,.14,8,4,glow?MAT.spark:MAT.clay);
  g.scale.setScalar(r);
  return g;
}
export function smallOwl(p) {
  oval(p,'#976c50',0,0,0,.295,.29,.243);
  for(const s of sides){
    const tuft=cutout(p,'#825941',[[-.1,-.02],[.08,-.05],[s*.12,.206]],.065);
    tuft.position.set(s*.158,.167,-.012);
    stamp(p,P.cream,s*.111,.014,.204,.141,.143,s*.277);
    stamp(p,P.honey,s*.112,.024,.232,.086,.09,s*.28);
    stamp(p,P.eye,s*.113,.024,.25,.051,.067,s*.28);
    stamp(p,P.white,s*.114-.013,.052,.264,.019,.018,s*.28);
  }
  const bill=cutout(p,P.brass,[[-.052,.035],[.052,.035],[0,-.077]],.056);
  bill.position.set(0,-.05,.253);
}
export function lantern(p,x,y,z,r) {
  const g=group(p,x,y,z);
  profile(g,P.iron,0,0,0,[[0,0],[.81,0],[.99,.15],[.83,.27],[.63,.30]],8,MAT.metal);
  profile(g,'#b7e1d6',0,0,0,[[.67,.23],[.89,.70],[.77,1.42],[.55,1.53]],8,MAT.glass);
  profile(g,P.teal,0,0,0,[[.64,1.39],[1,1.47],[.91,1.62],[.37,1.91],[.17,1.99],[0,1.98]],8);
  for(let i=0;i<4;i++) {
    const a=(i+.5)*TAU/4;
    rod(g,P.brass,[.7*Math.cos(a),.21,.7*Math.sin(a)],[.77*Math.cos(a),1.47,.77*Math.sin(a)],.065,.056,6);
  }
  for(let i=0;i<7;i++){
    const a=i*2.4;
    oval(g,i%2?P.cream:P.gold,.44*Math.cos(a),.40+i*.15,.40*Math.sin(a),.115,.14,.115,7,4,MAT.amber);
  }
  g.scale.setScalar(r);
}
export function acornBasket(p,x,y,z,r) {
  basket(p,x,y,z,r);
  for(let i=0;i<4;i++){
    const a=i*2.4;
    acorn(p,x+r*.5*Math.sin(a),y+r*(i===3?1.27:.95),z+.44*r*Math.cos(a),r*.31).rotation.z=.31*Math.cos(a);
  }
}
export function foundation(p,level,color) {
  // v3: levels have no cap; the pedestal stops growing at Lv5 (star-forms.js adds the rest).
  level=Math.max(0,Math.min(5,level|0));
  const r=[0,.62,.73,.77,.80,.83][level];
  const deck=[0,.20,.36,.46,.49,.53][level];
  if(level>=2) stoneRing(p,0,0,0,r,deck-.11);
  cyl(p,P.barkDark,0,deck-.09,0,r*.94,r*.90,.18,12);
  cyl(p,P.woodLight,0,deck-.023,0,r*.92,r*.96,.075,12);
  for(let i=0;i<3;i++){
    const a=2.1+i*.47;
    const bud=leaf(p,i%2?P.leafLight:P.leaf,Math.sin(a)*r*.8,.04,Math.cos(a)*r*.8,.26,.068,.53+i*.25);
    bud.rotation.y=a;
  }
  if(level>=3){
    // The pennant hangs beside the fixed pedestal, clear of the turning head.
    rod(p,P.bark,[-.63,deck*.4,.28],[-.63,deck+1.14,.28],.057,.046);
    const banner=cutout(p,color,[[-.22,0],[.22,0],[.22,-.60],[0,-.46],[-.22,-.60]],.032);
    banner.position.set(-.63,deck+1.11,.315);
    stamp(p,P.cream,-.63,deck+.91,.348,.069,.090,0,4);
    cyl(p,P.iron,0,deck-.106,0,r*.958,r*.958,.052,12,MAT.metal);
  }
  if(level===5) {
    cyl(p,P.gold,0,deck-.11,0,r*.971,r*.971,.076,12,MAT.metal);
    for(const s of sides) oval(p,P.gold,s*.31,deck-.11,r*.855,.042,.036,.037,7,4,MAT.amber);
  }
  return deck;
}
