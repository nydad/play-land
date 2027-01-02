import {DT} from '../data/constants.js';
import {isStarTrait} from '../data/text.js';
import {AWAKEN_NAME} from '../data/abilities.js';
import {cachedArt,decimal,el,flag,label,visible,number} from './dom.js';

export const STAR_ICONS={dmg:'ult',rate:'rush',range:'target',crit:'fever',slow:'freeze',refund:'coin',
  preyDamage:'sling',blastRadius:'cannon',trapStock:'trap',wetTime:'fountain',swarmSize:'hive',chainTargets:'shroom',beamHeat:'mirror',
  // 3.4.0: the new families' own symbols (the seed globe, the scarecrow's hat).
  fluffRadius:'dandelion',strawCover:'scarecrow'};

const stats={
  dmg:['공격력',''],rate:['공격 속도','회/초'],range:['사거리','m'],crit:['치명타 확률','%'],
  slow:['감속','%'],preyDamage:['특화 대상 피해','배'],
  blastRadius:['폭발 반경','m'],trapStock:['설치하는 덫','개'],
  wetTime:['젖음·감속 시간','초'],swarmSize:['출격하는 벌','마리'],
  chainTargets:['번개가 닿는 적','마리'],beamHeat:['최대 가열까지','초'],
  // 3.4.0: the dandelion's trait and the scarecrow's (the towers it shelters; its growth line is its rattle's 공격력).
  fluffRadius:['홀씨 터지는 반경','m'],strawCover:['지키는 초소','곳'],
};
// (Big numbers need no cents: 414 → 439 reads, 413.97 → 438.81 does not.)
const fine=decimal(2), short=decimal(1);
const statNumber=n=>n>=100 ? number(Math.round(n)) : n>=20 ? short(n) : fine(n);
export const statName=key=>stats[key][0];
export const changeShort=({key,before,after})=>statNumber(before)+' → '+statNumber(after)+stats[key][1];
function changeText({key,before,after}) {
  const [stat,unit]=stats[key];
  return stat+' '+statNumber(before)+' → '+statNumber(after)+unit;
}
const refundText=e=>'도토리 '+number(e.refund)+'개를 돌려받았어요';
export const starCaption=e=>e.result==='refund' ? refundText(e) : changeText(e.effect);
export const starDetail=e=>e.jackpot ? refundText(e) :
  e.growth.key!==e.effect?.key ? changeText(e.growth) : '';
// The milestone a roll belongs to ("★7", or "Lv5" for the roll the tower's level-up gives) and the word of an awakening roll ("각성!", "각성 II!").
const milestone=e=>e.star ? '★'+e.star : 'Lv5';
const awakenWord=e=>AWAKEN_NAME[e.awaken.tier]+'!';
// 3.1.5 awakening: the star that awakens the tower says so ("각성! · 급소 사격: 4발마다 …").
export const awakenText=e=>e.awaken ? awakenWord(e)+' '+e.awaken.name+' · '+e.awaken.text : '';

// Visible UI frames keep reading time independent of game speed. A backlog accelerates only the spin.
// 3.2.0 flow: an ordinary roll is a compact strip over the tower it rolled for (the mini reel, then the stat it changed): no card in the
// middle of the field, no flight, and it holds only as long as a glance needs, less while others wait behind it. An awakening (각성) keeps
// its strip longer, with the line that says what the tower learned. Only a jackpot (대박) is the big card at the field's top as before.
// None of it takes input (pointer-events:none in style.css) and nothing waits for it: the simulation never reads the reel.
export const STRIP={spin:.55,spinQueued:.22,hold:1.1,holdQueued:.4,holdAwaken:2.4,lift:3.4,gap:6,top:118,foot:60,edge:8};
// The field's words run on the game's clock, which takes at most three steps a frame (main.js): the wait below counts the same way, so a slow
// phone does not lay the strip over `각성!` either.
const FRAME=3*DT;
const BIG={spin:.95,spinQueued:.38,hold:1.25};
export function makeStarReels({reduced,covered,project,onSpin,onLand}) {
  const node=el('div','ag-star-reel'), title=el('b','ag-star-num');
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
  let current=null,phase='',elapsed=0,start=0,stop=0,origin=null,big=false,shownBig=false;
  let px=NaN,py=NaN,half=0;
  const offset=i=>'translateX('+(1-i)+'em)';

  // The strip rides the tower's projected head: written only when it moved a pixel, clamped inside the screen (and under the HUD).
  function place() {
    const w=globalThis.innerWidth||390,h=globalThis.innerHeight||844,dest=project?.(current.x,STRIP.lift,current.z);
    let x=w/2,y=h*.42;
    if (dest && dest.onScreen!==false) {x=dest.x;y=dest.y-STRIP.gap;}
    x=Math.min(w-half-STRIP.edge,Math.max(half+STRIP.edge,x));
    y=Math.min(h-STRIP.foot,Math.max(STRIP.top,y));
    if (Math.abs(x-px)<1 && Math.abs(y-py)<1) return;
    px=x;py=y;
    node.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)';
  }

  function land() {
    phase='hold';elapsed=0;
    strip.style.transform=offset(stop);
    flag(node,'landed',true);
    flag(node,'trait',isStarTrait(current.result));
    flag(node,'jackpot',current.jackpot);
    flag(node,'awaken',!!current.awaken);
    flag(node,'tall',!!current.awaken && !big);
    const kind=current.awaken ? awakenWord(current) : current.jackpot ? '대박!' : current.big ? '큰 별!' : isStarTrait(current.result) ? '계열 특성' : '강화';
    label(title,big ? current.name+' · '+milestone(current)+' '+kind : milestone(current)+' '+kind);
    label(caption,starCaption(current));
    label(detail,[awakenText(current),starDetail(current)].filter(Boolean).join(' · '));
    visible(detail,!!detail.textContent);
    // The strip's width settles with its text: one measure per roll, then it is re-placed.
    if (!big) {half=(node.offsetWidth||0)/2;px=NaN;place();}
    onLand?.(current);
  }

  function next() {
    // 6.0.0: a roll whose star woke the tower waits `after` seconds, so its strip does not lie over the awakening's own word.
    if (current || !queue.length || queue[0].after>0 || covered()) return;
    current=queue.shift();phase='spin';elapsed=0;
    big=!!current.jackpot;
    const {reel,result,jackpot}=current;
    start=reel.length;
    stop=3*reel.length+reel.indexOf(result);
    strip.replaceChildren();
    for (let i=0;i<=stop+1;i++) {
      const symbol=jackpot && Math.abs(i-stop)<=1 ? result : reel[i%reel.length];
      strip.append(reelArt(STAR_ICONS[symbol]).cloneNode(true));
    }
    node.dataset.roll=current.towerId+'-'+current.star;
    for (const cls of ['jackpot','landed','trait','awaken','tall']) flag(node,cls,false);
    flag(node,'big',big);shownBig=big;
    if (big) {node.style.transform='';px=py=NaN;}
    label(title,big ? current.name+' · '+milestone(current) : milestone(current));
    label(caption,big ? '강화 룰렛이 돌아요' : '룰렛이 돌아요');
    visible(detail,false);
    visible(node,true);
    strip.style.transform=offset(start);
    if (!big) {half=(node.offsetWidth||0)/2;px=NaN;place();}
    if (reduced.matches) land();
    else onSpin?.();
  }

  function finish() {
    visible(mark,false);visible(node,false);
    delete node.dataset.roll;
    current=null;phase='';shownBig=false;
    next();
  }
  function fly() {
    if (reduced.matches || !big) {finish();return;}
    const box=win.getBoundingClientRect();
    origin={x:box.left+box.width/2,y:box.top+box.height/2};
    visible(node,false);
    visible(mark,true);
    phase='flight';elapsed=0;
  }
  function sync(dt=0) {
    if (covered()) return;
    if (!current) {if (queue[0]?.after>0) queue[0].after-=Math.min(dt,FRAME);next();return;}
    if (phase==='spin') {
      const span=big ? BIG : STRIP;
      elapsed+=dt/(queue.length ? span.spinQueued : span.spin);
      if (reduced.matches || elapsed>=1) land();
      else strip.style.transform=offset(start+(stop-start)*(1-(1-elapsed)**2));
    } else if (phase==='hold') {
      elapsed+=dt;
      if (elapsed>=(big ? BIG.hold : current.awaken ? STRIP.holdAwaken : queue.length ? STRIP.holdQueued : STRIP.hold)) fly();
    }
    if (current && !big && phase!=='flight') place();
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
    // The big card (a jackpot) is on the field: the HUD moves what it would cover (style.css .ag-reel-visible). A strip never is.
    bigShown:()=>shownBig && !node.hidden,
    push(e) {
      if (e.receipt && (current?.receipt===e.receipt || queue.some(row=>row.receipt===e.receipt))) return;
      queue.push(e); next();
    },
    // fold: how many there were is all that is asked (the loss card of a new run says one line for them).
    finishOn(panel,fold=false) {
      if (document.hidden) return 0;
      const outstanding=[...(current && phase==='spin' ? [current] : []),...queue];
      queue.length=0; finish();
      for (const e of fold ? outstanding : []) onLand?.(e);
      for (const e of fold ? [] : outstanding) {
        const title=e.name+' · '+milestone(e)+(e.jackpot ? ' 대박!' : e.big ? ' 큰 별!' : '')+(e.awaken ? ' '+awakenWord(e) : '');
        panel.append(el('p','ag-star-result',[title,starCaption(e),starDetail(e),awakenText(e)].filter(Boolean).join(' · ')));
        onLand?.(e);
      }
      return outstanding.length;
    },
    pending(id) {return queue.filter(e=>e.towerId===id).length+Number(current?.towerId===id && phase==='spin');},
    reset() {queue.length=0;finish();},
  };
}
