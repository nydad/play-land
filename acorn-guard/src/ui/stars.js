// v2.2 star upgrades (별 강화): the roulette each star spins, shown where the player looks while upgrading.
//
// A star's reel opens over the tower panel's title row (the panel is where the upgrade button was pressed). It is not a
// notice: no notice can suspend, shorten or drop it. Every starRoll waits its turn in a queue of its own, and a roll whose
// panel closes (the player walks off, or steps to another plot) finishes in the top strip, landed, with its caption. Several
// stars bought in a row spin faster. With reduced motion the reel does not spin: it lands at once.
import {STAR_RESULT} from '../data/text.js';
import {art,el,flag,label,visible,number} from './dom.js';

// The reel's pictures, from the game's own icon set: a pinecone for damage, a bolt for attack speed, a target for range,
// a flame for crits, an ice fountain for slows, a fruiting tree for the harvest and an acorn for the refund.
export const STAR_ICONS={dmg:'ult',rate:'rush',range:'target',crit:'fever',slow:'freeze',yield:'goldtree',refund:'coin'};
const percent=value=>Math.round(value*100);
// "공격 +20%", "도토리 270개 돌려받기".
export function starCaption(e) {
  return e.result==='refund' ? '도토리 '+number(e.amount)+'개 돌려받기' : (STAR_RESULT[e.result] ?? e.result)+' +'+percent(e.amount)+'%';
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

// panelTower(): the tower id the open tower panel shows, or null. onLand(e): the roll's result is on screen (sound).
export function makeStarReels({reduced,panelTower,onLand}) {
  const panel=reelNode('in-panel'),band=reelNode('in-band');
  const queue=[];
  let current=null,host=null,timer=0,spin=null,landed=false;
  function strip(reel,order,stop) {
    const key=order.join(',');
    if(reel.track!==key) {
      reel.track=key;
      reel.strip.replaceChildren();
      for(let lap=0;lap<4;lap++) for(const id of order) reel.strip.append(art(STAR_ICONS[id] ?? 'star'));
    }
    // Three slots show; the middle one is the result. Laps 1-2 roll past, lap 3 holds the stop.
    return {start:order.length,end:2*order.length+stop};
  }
  const offset=i=>'translateX('+(1-i)+'em)';
  function stopAll() {
    clearTimeout(timer);timer=0;
    spin?.cancel();spin=null;
    for(const reel of [panel,band]) {visible(reel.node,false);flag(reel.node,'landed',false);}
  }
  function land() {
    if(!current) return;
    landed=true;
    spin?.cancel();spin=null;
    const {end}=strip(host,current.reel,Math.max(0,current.reel.indexOf(current.result)));
    host.strip.style.transform=offset(end);
    flag(host.node,'landed',true);
    flag(host.node,'refund',current.result==='refund');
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
    const stop=Math.max(0,e.reel.indexOf(e.result)),{start,end}=strip(reel,e.reel,stop);
    label(reel.badge,'★'+e.star);
    visible(reel.node,true);
    if(still || reduced.matches) {
      if(!landed) land();
      else {
        reel.strip.style.transform=offset(end);flag(reel.node,'landed',true);flag(reel.node,'refund',e.result==='refund');
        label(reel.caption,starCaption(e));
      }
      timer=setTimeout(finish,1000*(still ? TIME.handover : quick ? TIME.quickStill : TIME.still));
      return;
    }
    flag(reel.node,'landed',false);flag(reel.node,'refund',false);
    label(reel.caption,'별 강화 · 룰렛!');
    reel.strip.style.transform=offset(end);
    const time=quick ? TIME.quickSpin : TIME.spin;
    spin=reel.strip.animate([{transform:offset(start)},{transform:offset(end)}],{duration:time*1000,easing:'cubic-bezier(.18,.64,.19,1)'});
    timer=setTimeout(()=>{
      land();
      timer=setTimeout(finish,1000*(queue.length ? TIME.quickLand : TIME.land));
    },time*1000);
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
      if(!current || host!==panel || panelTower()===current.towerId) return;
      clearTimeout(timer);spin?.cancel();spin=null;
      visible(panel.node,false);
      show(band,true);
    },
    // Rolls of this tower still to land: the panel keeps their results hidden until they do.
    pending(towerId) {
      return queue.filter(e=>e.towerId===towerId).length+(current?.towerId===towerId && !landed ? 1 : 0);
    },
    busy:()=>!!current,
    reset() {queue.length=0;stopAll();current=null;host=null;landed=false;},
  };
}
