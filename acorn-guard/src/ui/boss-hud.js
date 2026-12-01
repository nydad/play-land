import {ENEMIES} from '../data/enemies.js';
import {STORY} from '../data/text.js';
import {bar,label,number,visible} from './dom.js';
import {icon} from './icons.js';
import {DISABLE_LOOK,lookOf} from '../view/disable-looks.js';
import {SKILL_CHAPTER} from '../data/constants.js';

// The list a boss without warnings or dark circles reads (shared, so the per-tower checks allocate nothing).
const NONE=Object.freeze([]);

// The warning sits outside the modal. Read live targets even while the field and its controls are paused.
export function makeBossHud(banner,pill) {
  const title=banner.querySelector('b'),count=banner.querySelector('em'),meter=banner.querySelector('i');
  const rule=banner.querySelector('.ag-boss-rule'),name=pill.querySelector('small'),hp=pill.querySelector('i');
  let intro=0,arrival=null,last='',accent='';
  function update(s,dt) {
    if(s.phase==='lost' || s.phase==='victory') {
      intro=0;visible(banner,false);visible(pill,false);
      return;
    }
    intro=s.bosses.length ? Math.max(0,intro-dt) : 0;
    let warned=null,warning=null,largest=null;
    for(const b of s.bosses) {
      if(!largest || b.maxHp>largest.maxHp) largest=b;
      const burial=b.burial?.towerIds.some(id=>s.towers.some(t=>t.id===id)) ? b.burial : null;
      let stun=b.stunWarnings?.[0];
      for(const z of b.darkness??NONE) if(z.remaining>0 && (!stun || z.remaining<stun.remaining)) stun=z;
      const next=stun && (!burial || stun.remaining<burial.remaining) ? stun : burial;
      if(next && (!warning || next.remaining<warning.remaining)) { warned=b; warning=next; }
    }
    const arriving=intro>0 && s.bosses.find(b=>b.id===arrival);
    const boss=warned || arriving || largest, prominent=!!(warned || arriving);
    visible(banner,prominent);visible(pill,!!boss && !prominent);
    if(!boss) return;
    const who=ENEMIES[boss.type].name;
    if(last!==boss.type) {last=boss.type;banner.firstChild.innerHTML=icon(last);label(title,who);}
    // v3.1.2: the banner wears the colour of what the boss is about to do (its stun circle, or the burial it marked).
    const burying=warned && warning===boss.burial, look=lookOf(boss.type,burying?'bury':warning?.left!==undefined?'dark':'stun');
    if(accent!==look.css) {accent=look.css;banner.style.setProperty('--boss-color',look.css);}
    // v3.1.7: a boss whose marks stop the tower (the ant king's acid, the hedgehog king's thorns) says what lands, not where to stand.
    const sting=burying && !DISABLE_LOOK[boss.type]?.bury, dark=warning?.left!==undefined;
    if(prominent) label(rule,warned ? (sting?'표시된 '+look.name+' 초소가 '+look.verb+'!':burying?'표시된 '+look.name+' 초소 곁으로!':look.name+' 원 안의 초소가 '+look.verb+'!')+' · '+Math.max(1,Math.ceil(warning.remaining-1e-9))+'초 남았어요' :
      boss.type==='bear'?STORY.bearRule:STORY.bossRule);
    label(name,who+(s.bosses.length>1?' ×'+s.bosses.length:''));
    bar(hp,boss.hp/boss.maxHp);bar(meter,boss.hp/boss.maxHp);
    visible(count,s.bosses.length>1);label(count,'×'+s.bosses.length);
    const description=who+' · '+number(boss.hp)+'/'+number(boss.maxHp);
    if(banner.title!==description) banner.title=pill.title=description;
  }
  return {
    update,start(id){intro=2;arrival=id;},
    reset(){intro=0;visible(banner,false);visible(pill,false);},
  };
}

// The warning towerWarning() found is held by one boss: its colour comes from that boss's look.
export function towerWarning(bosses,t) {
  let next=null;
  for(const boss of bosses) {
    const b=boss.burial;
    if(b?.towerIds.includes(t.id) && (!next || b.remaining<next.remaining)) next=b;
    for(const w of boss.stunWarnings??NONE) {
      if((t.x-w.x)**2+(t.z-w.z)**2<=w.r*w.r && (!next || w.remaining<next.remaining)) next=w;
    }
    // v3.1.7 the owl's circle before it falls.
    for(const z of boss.darkness??NONE) {
      if(z.remaining>0 && (t.x-z.x)**2+(t.z-z.z)**2<=z.r*z.r && (!next || z.remaining<next.remaining)) next=z;
    }
  }
  return next;
}
// The owl's dark circle a tower stands in now (it still shoots, at half its reach), or null.
export function towerDark(bosses,t) {
  for(const boss of bosses) for(const z of boss.darkness??NONE) {
    if(z.remaining<=0 && z.left>0 && (t.x-z.x)**2+(t.z-z.z)**2<=z.r*z.r) return z;
  }
  return null;
}

// v2.1 boss gimmicks that stop towers, said the first time in each fight. v3.1.2: the line names the colour of the towers
// that stop (view/disable-looks.js), and the bear says it too. Once the rally horn is unlocked the line says it wakes every
// stopped tower at once, as the burial toast does.
export const stunBoss=id=>!!(ENEMIES[id]?.ability?.stun && DISABLE_LOOK[id]?.stun);
export function stunLine(id,chapter) {
  const a=ENEMIES[id].ability, look=lookOf(id,'stun'), radius=a.roarRadius ?? a.screechRadius ?? a.shock;
  // The ant king's acid and the hedgehog king's thorns hit marked towers, not a circle: the line says what the mark does.
  const body=radius ? radius+'m 안 '+look.name+' 초소가 '+a.stun+'초 멈춰요 · 곁에 가서 깨워요' : '표시된 '+look.name+' 초소가 '+a.stun+'초 '+look.verb+' · '+look.fix;
  return [look.title,body+(chapter>=SKILL_CHAPTER.rally ? ' · 응원 나팔은 모두 깨워요' : '')];
}
