import {isStarTrait} from '../data/text.js';
import {cachedArt,decimal,el,flag,label,visible,number} from './dom.js';

export const STAR_ICONS={dmg:'ult',rate:'rush',range:'target',crit:'fever',slow:'freeze',yield:'goldtree',refund:'coin',
  preyDamage:'sling',blastRadius:'cannon',clearReward:'tree',trapStock:'trap',wetTime:'fountain',swarmSize:'hive',chainTargets:'shroom',beamHeat:'mirror'};

const stats={
  dmg:['공격력',''],rate:['공격 속도','회/초'],range:['사거리','m'],crit:['치명타 확률','%'],
  slow:['감속','%'],yield:['웨이브 수확','개'],preyDamage:['특화 대상 피해','배'],
  blastRadius:['폭발 반경','m'],clearReward:['웨이브 보너스','%'],trapStock:['설치하는 덫','개'],
  wetTime:['젖음·감속 시간','초'],swarmSize:['출격하는 벌','마리'],
  chainTargets:['번개가 닿는 적','마리'],beamHeat:['최대 가열까지','초'],
};
const statNumber=decimal(2);
function changeText({key,before,after}) {
  const [stat,unit]=stats[key];
  return stat+' '+statNumber(before)+' → '+statNumber(after)+unit;
}
const refundText=e=>'도토리 '+number(e.refund)+'개를 돌려받았어요';
export const starCaption=e=>e.result==='refund' ? refundText(e) : changeText(e.effect);
export const starDetail=e=>e.jackpot ? refundText(e) :
  e.growth.key!==e.effect?.key ? changeText(e.growth) : '';

// Visible UI frames keep reading time independent of game speed. A backlog accelerates only the spin.
export function makeStarReels({reduced,covered,project,onSpin,onLand}) {
  const node=el('div','ag-star-reel field'), title=el('b','ag-star-num');
  const win=el('span','ag-star-window'),strip=el('span','ag-star-strip');
  const caption=el('strong','ag-star-caption'),detail=el('span','ag-star-detail');
  const mark=el('span','ag-star-flight','★');
  node.setAttribute('role','status');
  node.setAttribute('aria-atomic','true');
  win.setAttribute('aria-hidden','true');
  mark.setAttribute('aria-hidden','true');
  win.append(strip);
  node.append(title,win,caption,detail);
  node.hidden=mark.hidden=true;
  const queue=[];
  const reelArt=cachedArt();
  let current=null,phase='',elapsed=0,start=0,stop=0,origin=null;
  const originObserver=globalThis.IntersectionObserver && new IntersectionObserver(([entry])=>{
    if (entry.isIntersecting) origin=entry.boundingClientRect;
  });
  const offset=i=>'translateX('+(1-i)+'em)';

  function land() {
    originObserver?.disconnect();
    originObserver?.observe(win);
    phase='hold';elapsed=0;
    strip.style.transform=offset(stop);
    flag(node,'landed',true);
    flag(node,'trait',isStarTrait(current.result));
    flag(node,'jackpot',current.jackpot);
    const milestone=current.star ? '★'+current.star : 'Lv5';
    const kind=current.jackpot ? '대박!' : isStarTrait(current.result) ? '계열 특성' : '강화';
    label(title,current.name+' · '+milestone+' '+kind);
    label(caption,starCaption(current));
    label(detail,starDetail(current));
    visible(detail,!!detail.textContent);
    onLand?.(current);
  }

  function next() {
    if (current || !queue.length || covered()) return;
    current=queue.shift();phase='spin';elapsed=0;
    const {reel,result,jackpot}=current;
    start=reel.length;
    stop=3*reel.length+reel.indexOf(result);
    strip.replaceChildren();
    for (let i=0;i<=stop+1;i++) {
      const symbol=jackpot && Math.abs(i-stop)<=1 ? result : reel[i%reel.length];
      strip.append(reelArt(STAR_ICONS[symbol]).cloneNode(true));
    }
    node.dataset.roll=current.towerId+'-'+current.star;
    for (const cls of ['jackpot','landed','trait']) flag(node,cls,false);
    label(title,current.name+' · '+(current.star ? '★'+current.star : 'Lv5'));
    label(caption,'강화 룰렛이 돌아요');
    visible(detail,false);
    visible(node,true);
    strip.style.transform=offset(start);
    if (reduced.matches) land();
    else onSpin?.();
  }

  function finish() {
    originObserver?.disconnect();
    origin=null;
    visible(mark,false);visible(node,false);
    delete node.dataset.roll;
    current=null;phase='';
    next();
  }
  function fly() {
    if (reduced.matches) {finish();return;}
    originObserver?.disconnect();
    const box=origin ?? (originObserver ? null : win.getBoundingClientRect());
    if (!box) {finish();return;}
    origin={x:box.left+box.width/2,y:box.top+box.height/2};
    visible(node,false);
    visible(mark,true);
    phase='flight';elapsed=0;
  }
  function sync(dt=0) {
    if (covered()) return;
    if (!current) {next();return;}
    if (phase==='spin') {
      elapsed+=dt/(queue.length ? 0.38 : 0.95);
      if (reduced.matches || elapsed>=1) land();
      else strip.style.transform=offset(start+(stop-start)*(1-(1-elapsed)**2));
    } else if (phase==='hold') {
      elapsed+=dt;
      if (elapsed>=1.25) fly();
    }
    if (phase==='flight') {
      const dest=project(current.x,2.8,current.z);
      if (!dest || reduced.matches) {finish();return;}
      const t=Math.min(1,elapsed/0.32);
      const x=origin.x+(dest.x-origin.x)*t, y=origin.y+(dest.y-origin.y)*t-24*Math.sin(Math.PI*t);
      mark.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+(1-0.55*t)+')';
      elapsed+=dt;
      if (t===1) finish();
    }
  }
  return {
    node,mark,sync,
    push(e) {
      if (e.receipt && (current?.receipt===e.receipt || queue.some(row=>row.receipt===e.receipt))) return;
      queue.push(e); next();
    },
    finishOn(panel) {
      if (document.hidden) return;
      const outstanding=[...(current && phase==='spin' ? [current] : []),...queue];
      queue.length=0; finish();
      for (const e of outstanding) {
        const title=e.name+' · '+(e.star ? '★'+e.star : 'Lv5')+(e.jackpot ? ' 대박!' : '');
        panel.append(el('p','ag-star-result',[title,starCaption(e),starDetail(e)].filter(Boolean).join(' · ')));
        onLand?.(e);
      }
    },
    pending(id) {return queue.filter(e=>e.towerId===id).length+Number(current?.towerId===id && phase==='spin');},
    reset() {queue.length=0;finish();},
  };
}
