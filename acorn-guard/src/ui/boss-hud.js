import {ENEMIES} from '../data/enemies.js';
import {STORY} from '../data/text.js';
import {bar,label,number,visible} from './dom.js';
import {icon} from './icons.js';

// The warning sits outside the modal. Read live targets even while the field and its controls are paused.
export function makeBossHud(banner,pill) {
  const title=banner.querySelector('b'),count=banner.querySelector('em'),meter=banner.querySelector('i');
  const rule=banner.querySelector('.ag-boss-rule'),name=pill.querySelector('small'),hp=pill.querySelector('i');
  let intro=0,arrival=null,last='';
  function update(s,dt) {
    if(s.phase==='lost' || s.phase==='victory') {
      intro=0;visible(banner,false);visible(pill,false);
      return;
    }
    intro=s.bosses.length ? Math.max(0,intro-dt) : 0;
    let warned=null,largest=null;
    for(const b of s.bosses) {
      if(!largest || b.maxHp>largest.maxHp) largest=b;
      if(b.burial && (!warned || b.burial.remaining<warned.burial.remaining) &&
          b.burial.towerIds.some(id=>s.towers.some(t=>t.id===id))) warned=b;
    }
    const arriving=intro>0 && s.bosses.find(b=>b.id===arrival);
    const boss=warned || arriving || largest, prominent=!!(warned || arriving);
    visible(banner,prominent);visible(pill,!!boss && !prominent);
    if(!boss) return;
    const who=ENEMIES[boss.type].name;
    if(last!==boss.type) {last=boss.type;banner.firstChild.innerHTML=icon(last);label(title,who);}
    if(prominent) label(rule,warned ? '표시된 초소 곁으로! · '+Math.max(1,Math.ceil(boss.burial.remaining-1e-9))+'초 남았어요' :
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
