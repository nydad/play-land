import { PAL as P } from './palette.js';
import { group, cyl, rod, oval, hoop, leaf, sweep, MAT, sides } from './geo.js';
import { cutout, basket, pinecone, stamp } from './details.js';
import { stoneRing, mushroom, lantern, acornBasket } from './tower-details.js';

export function towerFormKey(family,branch,legacy,band,ornament) {
  return [family,branch||'-',legacy+'.'+band,ornament].join('/');
}

// The only values which cross into the legacy artwork and its template cache.
export function towerForm({family,level,branch,formStars=Math.max(0,level-5)}) {
  const legacy=Math.min(5,level);
  branch=legacy>=4 ? branch : null;
  const band=formStars>=8?8:formStars>=5?5:formStars>=2?2:formStars;
  // Three cuts of the standard per tier. The final crest stays on at any higher level.
  const ornament=band<2?0:Math.min(2,formStars-band);
  return {legacy,branch,band,ornament,key:towerFormKey(family,branch,legacy,band,ornament)};
}
export function dressTower(type,frame,head,band,variant,color) {
  if (band<1) return;
  stoneRing(frame,0,-.10,0,.88,.19,10);
  hoop(frame,P.brass,0,.065,0,.86,.034,MAT.metal);
  if (band<2) return;
  // A short hanging standard leaves the rotating barrel and its muzzle clear.
  const pennant=group(frame,.75,1.02,.20);
  rod(pennant,P.brass,[-.25,.15,0],[.26,.15,0],.035);
  rod(frame,P.bark,[.75,.05,.20],[.75,1.20,.20],.046);
  const cuts=[[[.15,-.16],[0,-.32],[-.15,-.16]],[[.17,-.31],[0,-.14],[-.17,-.31]],[[.18,-.22],[.09,-.15],[0,-.35],[-.09,-.15],[-.18,-.22]]];
  cutout(pennant,color,[[-.2,.13],[.2,.13],...cuts[variant]],.028);
  stamp(pennant,P.gold,0,.006,.03,.068,.068);
  for(let i=0;i<=variant;i++) {
    const ring=hoop(frame,P.woodLight,(i-variant/2)*.14,.01,.74,.048,.012);
    ring.rotation.x=Math.PI/2;
  }
  if (band<5) return;
  hoop(frame,P.gold,0,.12,0,.86,.046,MAT.metal);
  const crest=band>=8;
  if (crest) {
    for (const side of sides) {
      const gem=group(frame,side*.79,.14,.35);
      gem.rotation.z=-side*.28;
      sweep(gem,side<0?P.sky:P.lilac,[[0,0,0,.10,.10],[0,.14,0,.15,.12],[0,.49,0,.006,.006]],5,undefined,MAT.metal);
    }
  }
  if (type==='sling') {
    for (const side of sides) {
      rod(frame,P.woodLight,[side*.64,.1,-.31],[-side*.54,1.03,-.31],.075);
      if (crest) leaf(head,P.brass,side*.56,.63,-.15,.42,.15,-side*.72);
    }
    if (crest) { basket(head,0,.28,-.61,.35); pinecone(head,0,.60,-.58,.20); }
  } else if (type==='cannon') {
    for (const side of sides) {
      oval(frame,P.stone,side*.46,.64,-.03,.19,.39,.33);
      if (!crest) continue;
      const husk=group(head,side*.42,.28,.14);
      husk.rotation.z=-side*.58;
      leaf(husk,'#a67b3f',0,0,0,.65,.24,0);
      for(let i=0;i<3;i++) rod(husk,P.straw,[0,.14*i,.04],[side*.17,.14*i+.15,.12],.048,.005,5);
    }
  } else if (type==='fountain') {
    stoneRing(frame,0,.45,-.12,.47,.19,8);
    for (const side of sides) {
      const chute=leaf(frame,P.teal,side*.38,.56,-.16,crest?.79:.40,.22,-side*.99);
      chute.rotation.x=.36;
      if (crest) sweep(frame,P.sky,[[side*.28,.78,-.2,.055,.055],[side*.63,1.02,-.18,.08,.07],[side*.99,.74,-.16,.038,.038]],7,undefined,MAT.spark);
    }
  } else if (type==='hive') {
    for (let i=0;i<3;i++) oval(head,P.honey,.59,.25+i*.14,-.19,.27,.16,.24);
    if (crest) {
      cyl(head,P.gold,.13,.88,.17,.62,.81,.13,6);
      stamp(head,P.barkDark,.59,.38,.06,.11,.12);
    }
  } else if (type==='shroom') {
    mushroom(frame,-.68,.12,.22,.43,'#986bcc',P.cream,true);
    if (crest) {
      const bolt=cutout(head,P.gold,[[-.12,0],[.08,.37],[0,.37],[.21,.76],[-.13,.38],[-.02,.38]],.065,MAT.spark);
      bolt.position.set(.24,1.37,-.13);
    }
  } else if (type==='mirror') {
    for (const side of sides) {
      sweep(head,P.brass,[[side*.39,.11,0,.09,.1],[side*.72,.43,0,.097,.1],[side*.81,.93,0,.065,.05]],7);
      if (crest) {
        const petal=group(head,side*.76,.54,0);
        petal.rotation.z=-side*.65;
        leaf(petal,P.gold,0,0,0,.85,.22,0);
        leaf(petal,'#a7e5ee',0,.035,.048,.73,.17,0);
      }
    }
  } else if (type==='lantern') {
    const sidesUsed=crest?sides:[-1];
    for (const side of sidesUsed) {
      rod(frame,P.teal,[side*.16,1.48,-.17],[side*.88,1.38,-.14],.10,.066);
      lantern(frame,side*.82,.72,-.14,.26);
    }
    if (crest) cyl(frame,P.teal,0,1.82,-.14,.10,.83,.31,6);
  } else if (type==='tree') {
    for (const side of sides) {
      rod(head,P.bark,[side*.13,.33,0],[side*.71,.87,-.18],.13,.077);
      oval(head,side<0?'#e99f36':'#d78132',side*.68,1.02,-.20,.39,.31,.39);
    }
    if (crest) {
      for (const side of sides) rod(head,P.straw,[side*.63,.89,-.1],[side*.24,.49,.47],.035);
      acornBasket(head,0,.34,.51,.32);
    }
  }
}
