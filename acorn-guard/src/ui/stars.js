// v2.2 star upgrades (별 강화): the roulette each star spins, shown where the player looks while upgrading.
//
// A star's reel opens over the tower panel's title row (the panel is where the upgrade button was pressed). It is not a
// notice: no notice can suspend, shorten or drop it. Every starRoll waits its turn in a queue of its own, and a roll whose
// panel closes (the player walks off, or steps to another plot) finishes in the top strip, landed, with its caption. Several
// stars bought in a row spin faster. With reduced motion the reel does not spin: it lands at once.
// v3: while a screen covers the game (pause, a card pick, the chapter card) the reel holds: its spin and its clock stop and
// go on where they were once the screen closes, so no result lands unseen behind a modal. A jackpot (대박) shows three
// equal icons in the window on a gold reel; the sim pays the whole price back.
import {isStarTrait,starGain} from '../data/text.js';
import {art,el,flag,label,visible,number} from './dom.js';

// The reel's pictures, from the game's own icon set: a pinecone for damage, a bolt for attack speed, a target for range,
// a flame for crits, an ice fountain for slows, a fruiting tree for the harvest and an acorn for the refund.
export const STAR_ICONS={dmg:'ult',rate:'rush',range:'target',crit:'fever',slow:'freeze',yield:'goldtree',refund:'coin',
  preyDamage:'sling',blastRadius:'cannon',clearReward:'tree',trapStock:'trap',wetTime:'fountain',swarmSize:'hive',chainTargets:'shroom',beamHeat:'mirror'};

// "공격 +20%", "도토리 270개 돌려받기".
export function starCaption(e) {
  const reward=e.result==='refund' ? '도토리 '+number(e.amount)+'개 환급' : starGain(e.result,e.amount);
  if(!e.jackpot) return isStarTrait(e.result) ? '특성! '+reward : reward;
  return '대박! '+reward+(e.result==='refund' ? '' : ' · '+number(e.cost)+'개 환급');
}
// Seconds: spinning, then landed with its caption. Rolls waiting behind it go faster.
const TIME={spin:0.95,land:1.25,quickSpin:0.5,quickLand:0.75,still:1.4,quickStill:0.9,handover:1.2};

function reelNode(where) {
  const node=el('div','ag-star-reel '+where);
  node.setAttribute('role','status');
  node.hidden=true;
  const badge=el('b','ag-star-num'),win=el('span','ag-star-window'),strip=el('span','ag-star-strip'),caption=el('span','ag-star-caption');
  win.setAttribute('aria-hidden','true');
  win.append(strip);
  node.append(badge,win,caption);
  return {node,badge,strip,caption,track:''};
}

// The game HUD is inert or hidden while a screen covers it (ui/screens.js open()); the panel reel lives in it, in the tray.
const behindScreen=node=>{
  const game=node.closest?.('.ag-game');
  return !!game && (game.inert || game.hidden);
};
// panelTower(): the tower id the open tower panel shows, or null. onLand(e): the roll's result is on screen (sound).
// covered(): a screen hides the game (the reel holds). clock(): milliseconds, for the reel's own timers.
export function makeStarReels({reduced,panelTower,onLand,covered=null,clock=()=>performance.now()}) {
  const panel=reelNode('in-panel'),band=reelNode('in-band');
  const queue=[];
  const held=covered ?? (()=>behindScreen(panel.node));
  let current=null,host=null,timer=0,spin=null,landed=false,wait=null;
  // after(seconds, then): run `then` once the reel has been in view that long. Polls every 200 ms for a covering screen.
  function after(seconds,then) {
    wait={left:seconds*1000,at:clock(),held:held(),then};
    pump();
  }
  function pump() {
    clearTimeout(timer);timer=0;
    if(!wait) return;
    const now=clock(),hold=held();
    if(!wait.held) wait.left-=now-wait.at;
    wait.at=now;wait.held=hold;
    if(spin?.playState==='running' && hold) spin.pause();
    else if(spin?.playState==='paused' && !hold) spin.play();
    if(!hold && wait.left<=0) {
      const then=wait.then;wait=null;
      then();
      return;
    }
    timer=setTimeout(pump,hold ? 200 : Math.min(200,Math.max(0,wait.left)));
  }
  function cancel() {clearTimeout(timer);timer=0;wait=null;}
  function strip(reel,order,stop) {
    const end=2*order.length+stop;
    const key=order.join(',')+(current.jackpot ? '/'+stop : '');
    if(reel.track!==key) {
      reel.track=key;
      reel.strip.replaceChildren();
      for(let i=0;i<4*order.length;i++) {
        const id=current.jackpot && Math.abs(i-end)<=1 ? order[stop] : order[i%order.length];
        reel.strip.append(art(STAR_ICONS[id]));
      }
    }
    // Three slots show; the middle one is the result. Laps 1-2 roll past, lap 3 holds the stop.
    return {start:order.length,end};
  }
  const offset=i=>'translateX('+(1-i)+'em)';
  function stopAll() {
    cancel();
    spin?.cancel();spin=null;
    for(const reel of [panel,band]) {visible(reel.node,false);flag(reel.node,'landed',false);delete reel.node.dataset.roll;}
  }
  function land() {
    if(!current) return;
    landed=true;
    spin?.cancel();spin=null;
    const {end}=strip(host,current.reel,Math.max(0,current.reel.indexOf(current.result)));
    host.strip.style.transform=offset(end);
    flag(host.node,'landed',true);
    flag(host.node,'refund',current.result==='refund');flag(host.node,'trait',isStarTrait(current.result));
    label(host.caption,starCaption(current));
    onLand?.(current);
  }
  function finish() {
    stopAll();current=null;host=null;landed=false;
    next();
  }
  // Show `e` in `reel`: spin, then land, then the next roll. `still`: already landed (a handover to the strip).
  function show(reel,still) {
    const quick=queue.length>0,e=current;
    host=reel;
    flag(reel.node,'jackpot',!!e.jackpot);
    // Which roll this is ('7-3': tower 7's third star), for the browser checks that count landings.
    reel.node.dataset.roll=e.towerId+'-'+e.star;
    const stop=Math.max(0,e.reel.indexOf(e.result)),{start,end}=strip(reel,e.reel,stop);
    label(reel.badge,'★'+e.star);
    visible(reel.node,true);
    const stay=still ? TIME.handover : quick ? TIME.quickStill : TIME.still;
    if(landed) {
      reel.strip.style.transform=offset(end);flag(reel.node,'landed',true);flag(reel.node,'refund',e.result==='refund');
      flag(reel.node,'trait',isStarTrait(e.result));
      label(reel.caption,starCaption(e));
      after(stay,finish);
      return;
    }
    flag(reel.node,'landed',false);flag(reel.node,'refund',false);flag(reel.node,'trait',false);
    label(reel.caption,'별 강화 · 룰렛!');
    // Reduced motion: no spin. It lands at once, or as soon as a covering screen has closed.
    if(still || reduced.matches) {
      reel.strip.style.transform=offset(end);
      after(0,()=>{land();after(stay,finish);});
      return;
    }
    reel.strip.style.transform=offset(end);
    const time=quick ? TIME.quickSpin : TIME.spin;
    spin=reel.strip.animate?.([{transform:offset(start)},{transform:offset(end)}],{duration:time*1000,easing:'cubic-bezier(.18,.64,.19,1)'}) ?? null;
    after(time,()=>{
      land();
      after(queue.length ? TIME.quickLand : TIME.land,finish);
    });
  }
  function next() {
    if(current || !queue.length) return;
    current=queue.shift();landed=false;
    show(panelTower()===current.towerId ? panel : band,false);
  }
  return {
    panel:panel.node,band:band.node,
    push(e) {
      if(!e || !Array.isArray(e.reel)) return;
      queue.push(e);
      next();
    },
    // Called every frame: a roll whose panel has closed (or now shows another tower) finishes in the top strip.
    sync() {
      if(current && host===panel && panelTower()!==current.towerId) {
        cancel();spin?.cancel();spin=null;
        visible(panel.node,false);delete panel.node.dataset.roll;
        show(band,true);
      } else if(wait && wait.held!==held()) pump();
    },
    // Rolls of this tower still to land: the panel keeps their results hidden until they do.
    pending(towerId) {
      return queue.filter(e=>e.towerId===towerId).length+(current?.towerId===towerId && !landed ? 1 : 0);
    },
    busy:()=>!!current,
    reset() {queue.length=0;stopAll();current=null;host=null;landed=false;},
  };
}
