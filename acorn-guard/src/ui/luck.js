import { FEVER, SLOT } from '../data/constants.js';
import { bar, el, flag, label, number, visible } from './dom.js';
import { icon } from './icons.js';
import { markChip } from './endless.js';

const feverEffect='초소 공격 속도 +'+Math.round((FEVER.rate-1)*100)+'%, 대장 이동 속도 +'+Math.round((FEVER.speed-1)*100)+'%';
const feverShort='초소 +'+Math.round((FEVER.rate-1)*100)+'% · 대장 +'+Math.round((FEVER.speed-1)*100)+'%';
export const feverNotice=(seconds=FEVER.duration)=>seconds+'초 동안 '+feverEffect;
// 6.0.0 the notice band's line: one short row (the gauge beside it holds the numbers).
export const feverSoon=(seconds=FEVER.duration)=>seconds+'초 동안 모두 빨라져요';
export const feverFill='연속 처치로 채워요';
export const modifiers = {
  gold: ['황금 웨이브', 'gold', '도토리가 두 배예요'],
  swarm: ['떼거리 웨이브', 'ant', '작은 친구들이 떼로 와요'],
  rush: ['급행 웨이브', 'rush', '친구들이 더 빨리 와요'],
  surge: ['몰이 웨이브', 'warn', '한 길로 몰려와요. 그 길 초소를 키워요'],
};

export function makeLuckHud(root, reduced) {
  const gauge = root.querySelector('.ag-fever'), fill = gauge.querySelector('i');
  const gaugeText = gauge.querySelector('b'), description=gauge.querySelector('small');
  const edge = root.querySelector('.ag-gold-edge'), glow = root.querySelector('.ag-gold-flash');
  let ring = -1, duration = FEVER.duration, flash;

  // held (3.6.0 review): a slot roll that wins this fever is still spinning (makeSlot holds): a fever that starts with it waits for its reels to
  // light the gauge and the edge, as the buff chips do, so a 777 is not told before it lands (a fever already showing stays lit).
  function sync(fever, held=false) {
    const active = fever.t > 0 && (!held || gauge._active === true);
    flag(edge, 'active', active);
    flag(gauge, 'active', active);
    flag(gauge, 'near', !active && fever.gauge >= 0.8);
    const remaining = active ? Math.min(100, Math.ceil(100 * fever.t / duration)) : 0;
    const percent = active ? remaining : Math.round(fever.gauge * 100);
    bar(fill, percent / 100);
    const seconds=Math.ceil(fever.t);
    if (gauge._percent !== percent || gauge._active !== active || gauge._seconds !== seconds) {
      gauge._percent = percent; gauge._active = active; gauge._seconds=seconds;
      gauge.setAttribute('aria-valuenow', percent);
      gauge.setAttribute('aria-valuetext', active ? '피버 ' + seconds + '초 · '+feverEffect : feverFill+' · '+percent + '%');
      // 3.2.5 the chip says the effect in a few words while it runs (the long line stays in its title and the announcement).
      label(description,active ? feverShort : feverFill);
      gauge.title=active ? feverEffect : feverFill;
      label(gaugeText, active ? '피버 '+seconds + '초' : '피버');
    }
    if (remaining !== ring) {
      ring = remaining;
      gauge.style.setProperty('--remaining', remaining + '%');
    }
  }
  return {
    sync,
    startFever(dur) { duration = dur || FEVER.duration; },
    // peak: how bright the gold flashes; reduced motion keeps it faint, the flash setting off leaves it out. (3.6.0: the slot's 777 flashes its own
    // layer, makeSlot's show: its fever holds the edge at full opacity, where a flash from a lower peak would be a dip.) 3.6.0 review: so do the
    // rest: a toad's catch (from wave 25 every leader's fall starts a fever, and the catch feeds one), a big prize, a star jackpot and a mega jackpot
    // flash their own layer (.ag-gold-flash) over the edge, from `peak` to nothing, whatever the edge shows.
    jackpot(peak=0.87) {
      if (!glow || root.classList.contains('ag-no-flash')) return;
      flash?.cancel();
      flash = glow.animate([{opacity:reduced.matches ? 0.28 : peak}, {opacity:0}], {duration:450, easing:'ease-out'});
    },
    reset() {
      flash?.cancel(); duration = FEVER.duration;
      flag(edge, 'active', false);
    },
  };
}

// ---- 3.0.9 supply slot machine (보급 슬롯머신) ----
// Pictures: damage, discount and the jackpot seven are drawn here; the others borrow the existing stickers.
const INK='#3a291f';
const sp=(d,fill='none',line=INK,w=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+line+'" stroke-width="'+w+'"/>';
const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+INK+'" stroke-width="1.6"/>';
function burst(points,outer,inner) {
  let d='';
  for (let i=0;i<points*2;i++) {
    const r=i%2 ? inner : outer, a=Math.PI*i/points-Math.PI/2;
    d+=(i ? 'L' : 'M')+(20+r*Math.cos(a)).toFixed(1)+' '+(20+r*Math.sin(a)).toFixed(1);
  }
  return d+'z';
}
const SLOT_ART={
  dmg:sp(burst(9,19,12.5),'#ef7e34')+sp('M20 9l8.5 10H23v11h-6V19h-5.5z','#fff1cd'),
  cheap:sp('M3 21 19 5h17v17L20 37z','#8bd18a')+dot(29,12,2.6,'#fff1cd')+dot(16,19,2.7,'#fff1cd')+dot(23,27,2.7,'#fff1cd')+sp('m26 14-12 14','none',INK,2.6),
  jackpot:sp('M6 6h28l-3 7.5-12 22h-9.5l12-21H6z','#e8473b')+sp('M10 10h20','none','#ffd15c',2.2)+
    sp('m31 22 1.8 4.4 4.4 1.8-4.4 1.8L31 34.4l-1.8-4.4-4.4-1.8 4.4-1.8z','#ffd15c',INK,1.4),
};
// What each symbol of the reel draws (anything not listed is drawn here).
const BORROWED={acorns:'coin',rate:'rush',range:'target',fever:'fever',ult:'fireLog'};
export function slotArt(name) {
  const wrap=el('span','ag-art');
  wrap.innerHTML=SLOT_ART[name]
    ? '<svg class="ag-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">'+SLOT_ART[name]+'</svg>'
    : icon(BORROWED[name] ?? name);
  return wrap;
}
const percent=v=>Math.round(v*100)+'%';
const metres=v=>Number(v.toFixed(1))+'m';
// One line per prize, shared by the slot's caption, the HUD chips' tooltips and the tests.
export function prizeLine({kind,amount}) {
  switch (kind) {
    case 'acorns': return '도토리 '+number(amount)+'개';
    case 'dmg': return '모든 초소 공격력 +'+percent(amount);
    case 'rate': return '모든 초소 공격 속도 +'+percent(amount);
    case 'range': return '모든 초소 사거리 +'+metres(amount);
    case 'cheap': return '강화 값 '+percent(SLOT.cheapOff)+' 할인 · 다음 '+amount+'번';
    case 'fever': return '피버 '+amount+'초';
    case 'ult': return '불 통나무 충전';
    case 'skills': return '대장 기술 모두 준비';
    default: return '';
  }
}
// The jackpot's one line lists its parts in few words.
const SHORT={acorns:p=>'도토리 '+number(p.amount)+'개',dmg:p=>'공격력 +'+percent(p.amount),rate:p=>'공격 속도 +'+percent(p.amount),
  range:p=>'사거리 +'+metres(p.amount),cheap:p=>'강화 '+percent(SLOT.cheapOff)+' 할인 ×'+p.amount,fever:p=>'피버 '+p.amount+'초'};
const TIER_BADGE={normal:'당첨!',big:'대박! ×2',jackpot:'잭팟!! 777'};
export const slotBadge=tier=>TIER_BADGE[tier] ?? TIER_BADGE.normal;
// The second line: where the prize applies and what the whole stack is now (totals: state.buffs).
// 3.6.0 진짜 보급 슬롯: a 777 that found buffs at their caps paid them as acorns (sim/economy.js openCrate, the event's `capped`). The caption says so
// (a phone's compact card shows the caption only): CAPPED_CAPTION when some buffs grew and the full ones turned into acorns, '도토리 비가 쏟아져요!'
// when all of them were full, and then the detail line says why.
export const CAPPED_LINE='버프가 가득해서 도토리로 드려요';
export const CAPPED_CAPTION='넘친 버프는 도토리가 돼요!';
const ALL_CAPPED=Object.keys(SLOT.cap).length;
export function slotDetail(roll,totals={}) {
  const big=roll.tier==='big', first=roll.prizes[0]?.amount ?? 0;
  switch (roll.result) {
    case 'acorns': return big ? '하늘에서 쏟아져요 · 5초 동안 주워요' : '발밑에 쏟아졌어요 · 얼른 주워요';
    case 'dmg': return '이번 판 내내 · 지금 +'+percent(totals.dmg ?? first);
    case 'rate': return '이번 판 내내 · 지금 +'+percent(totals.rate ?? first);
    case 'range': return '이번 판 내내 · 지금 +'+metres(totals.range ?? first);
    case 'cheap': return '다음 강화부터 · 남은 할인 '+(totals.cheap ?? first)+'번';
    case 'fever': return feverNotice(first);
    case 'ult': return big ? '불 통나무 게이지와 대장 기술이 모두 찼어요' : '불 통나무 게이지가 가득 찼어요';
    case 'jackpot': return [roll.capped>=ALL_CAPPED && CAPPED_LINE,...roll.prizes.map(p=>SHORT[p.kind]?.(p) ?? prizeLine(p))].filter(Boolean).join(' · ');
    default: return '';
  }
}
export function slotCaption(roll) {
  if (roll.result==='jackpot') return roll.capped>=ALL_CAPPED ? '도토리 비가 쏟아져요!' : roll.capped>0 ? CAPPED_CAPTION : '모두 강해져요!';
  return roll.prizes.map(prizeLine).filter(Boolean)[0] ?? '';
}
const mod=(n,m)=>((n%m)+m)%m;
// How long each reel spins before it stops (s), how long the result stays (s). A big prize makes the last reel slow down.
// 3.6.0 진짜 보급 슬롯 (the owner's most asked-for "도파민"): a quicker spin and a shorter hold (an ordinary crate held the field 3.7 s, now 2.2 s);
// only a real big prize or 777 slows the third reel (every reel lands on the won symbol: no fake near-miss).
export const STOPS={normal:[0.45,0.75,1.05],big:[0.45,0.75,1.7],jackpot:[0.45,0.75,2.6]};
export const HOLD={normal:1.15,big:1.6,jackpot:2.0};
// The 777 show (jackpot tier only): a gold flash over the screen's edge starts at `edge` (`edgeCalm` with reduced motion, none with the flash
// setting off) and fades in `flash` s, pooled coins fall for `fall` s (as many as `coins` says: a desktop, a phone, the busy look of a 30 Hz phone
// or the renderer's crowded rung), and the badge stands in the middle at twice its size for `badge` s. (3.6.0 review: the flash has its own layer,
// .ag-slot-flash, a stronger gold than the fever's edge: the 777's fever holds .ag-gold-edge at full opacity, so flashing that edge was a dip.)
export const SHOW=Object.freeze({edge:0.6,edgeCalm:0.28,flash:0.45,fall:1.4,badge:1.6,coins:Object.freeze({desktop:24,phone:14,lean:8})});
// Where each pooled coin falls from (a share of the width), when it lets go and how long it falls (s), and how far it turns: fixed, so a show
// draws no random number and allocates nothing.
const COINS=Array.from({length:SHOW.coins.desktop},(_,i)=>{
  const delay=(i*5%9)*0.045;
  return {left:(4+((i*0.6180339887)%1)*92).toFixed(1)+'%',delay:delay*1000,duration:(SHOW.fall-delay)*1000,
    frames:[{translate:'0 0',rotate:'0deg'},{translate:'0 112vh',rotate:(i%2 ? -1 : 1)*(300+i*17)+'deg'}]};
});
// Whether a roll pays a prize of this kind (makeSlot holds: plain loops, called every frame).
function wins(roll,kind) {
  for (let i=0;i<roll.prizes.length;i++) if (roll.prizes[i].kind===kind) return true;
  return false;
}
const BADGE_POP=[{scale:0.4,opacity:0},{scale:1.15,opacity:1,offset:0.14},{scale:1,offset:0.24},{scale:1,opacity:1,offset:0.84},{scale:1,opacity:0}];
const BADGE_STILL=[{opacity:1},{opacity:1,offset:0.84},{opacity:0}];

// The slot machine: three reels stop one by one on the symbol a crate won. Every roll is queued, so a second crate (or any notice,
// a boss, a card) never cuts or drops one: it waits while the field is covered and plays whole. UI time only (the player reads
// at the same speed at any play speed); a backlog speeds up the spin, never the result. Reduced motion lands at once.
// 3.6.0 진짜 보급 슬롯: compact (the phone's upright media query) makes it a short card at the top (style.css .ag-slot.compact: the reels and
// one line, the detail left out); onOpen(roll) tells when the card comes up (ui/index.js places a compact card under the band); onStop(i, roll)
// tells each reel's stop (a 777's sevens lock with a gold glow, .lock); a 777 plays the show (`show`, a layer over the field: SHOW). The show
// runs on its own clock and never holds the queue. phone: the media query of a phone (more coins on a desktop); noFlash: the flash setting is off.
export function makeSlot({reduced,covered,totals,onSpin,onLand,onStop,onOpen,compact,phone,noFlash,wait=null}) {
  const node=el('div','ag-slot'), badge=el('b','ag-slot-badge'), row=el('div','ag-slot-reels');
  const text=el('div','ag-slot-text'), caption=el('strong','ag-slot-caption'), detail=el('span','ag-slot-detail');
  node.setAttribute('role','status'); node.setAttribute('aria-atomic','true');
  row.setAttribute('aria-hidden','true');
  const reels=[0,1,2].map(()=>{
    const reel=el('span','ag-slot-reel'), strip=el('span','ag-slot-strip'), next=el('span','ag-slot-cell'), now=el('span','ag-slot-cell');
    strip.append(next,now); reel.append(strip); row.append(reel);
    return {reel,strip,next,now,base:NaN};
  });
  text.append(caption,detail);
  node.append(badge,row,text);
  node.hidden=true;
  const show=el('div','ag-slot-show'), flash=el('i','ag-slot-flash'), big=el('b','ag-slot-777',slotBadge('jackpot'));
  show.setAttribute('aria-hidden','true');
  show.append(flash);
  const coins=COINS.map(({left})=>{ const coin=el('i','ag-slot-coin'); coin.style.left=left; coin.hidden=true; show.append(coin); return coin; });
  show.append(big);
  show.hidden=true;
  const cache=Object.create(null), queue=[];
  const symbol=key=>(cache[key] ??= slotArt(key)).cloneNode(true);
  let current=null, phase='', elapsed=0, order=[], travel=[], stops=[], stopped=0, showing=0;

  function draw(i,pos) {
    const r=reels[i], base=Math.floor(pos+1e-9), frac=Math.max(0,pos-base);
    if (r.base!==base) {
      r.base=base;
      r.now.replaceChildren(symbol(order[mod(base,order.length)]));
      r.next.replaceChildren(symbol(order[mod(base+1,order.length)]));
    }
    r.strip.style.transform='translateY('+((frac-1)*50)+'%)';
  }
  // The 777 show: the gold flash, the big badge and the coins that fall (busy: the 30 Hz look, style.css .ag-lean, or the renderer's crowded
  // rung, .ag-crowded; phone: the renderer's own test of a phone, a coarse pointer or a short side of 600 px at most, held either way). Reduced
  // motion shows the badge still, flashes faintly and drops no coins. The animations are made once per show, never per frame.
  function startShow() {
    stopShow();
    showing=Math.max(SHOW.badge,SHOW.fall);
    visible(show,true);
    if (!noFlash?.()) flash.animate?.([{opacity:reduced.matches ? SHOW.edgeCalm : SHOW.edge},{opacity:0}],{duration:SHOW.flash*1000,easing:'ease-out',fill:'both'});
    big.animate?.(reduced.matches ? BADGE_STILL : BADGE_POP,{duration:SHOW.badge*1000,fill:'both'});
    if (reduced.matches) return;
    const page=globalThis.document?.documentElement?.classList;
    const busy=page?.contains('ag-lean') || page?.contains('ag-crowded');
    const count=busy ? SHOW.coins.lean : phone?.matches || compact?.matches ? SHOW.coins.phone : SHOW.coins.desktop;
    for (let i=0;i<count;i++) {
      const coin=coins[i], c=COINS[i];
      coin.hidden=false;
      coin.animate?.(c.frames,{duration:c.duration,delay:c.delay,easing:'cubic-bezier(.45,0,.85,.55)',fill:'both'});
    }
  }
  function stopShow() {
    if (!showing && show.hidden) return;
    showing=0;
    for (const coin of coins) if (!coin.hidden) { coin.getAnimations?.().forEach(a=>a.cancel()); coin.hidden=true; }
    flash.getAnimations?.().forEach(a=>a.cancel());
    big.getAnimations?.().forEach(a=>a.cancel());
    visible(show,false);
  }
  // A reel stops: a 777's seven locks with a gold glow.
  function stop(i) {
    stopped=i+1;
    if (current.tier==='jackpot') flag(reels[i].reel,'lock',true);
    onStop?.(i,current);
  }
  function land() {
    phase='hold'; elapsed=0;
    for (let i=0;i<3;i++) draw(i,travel[i]);
    for (const cls of ['big','jackpot']) flag(node,cls,current.tier===cls);
    if (current.tier==='jackpot') for (const r of reels) flag(r.reel,'lock',true);
    flag(node,'compact',!!compact?.matches);
    flag(node,'landed',true);
    label(badge,slotBadge(current.tier));
    label(caption,slotCaption(current));
    label(detail,slotDetail(current,totals?.()));
    visible(detail,!!detail.textContent);
    if (current.tier==='jackpot') startShow();
    onLand?.(current);
  }
  function next() {
    if (current || !queue.length || covered() || wait?.()) return;
    current=queue.shift(); phase='spin'; elapsed=0;
    order=current.reel;
    const stop=Math.max(0,order.indexOf(current.result));
    stops=STOPS[current.tier] ?? STOPS.normal;
    // Each reel runs a whole number of turns and ends on the symbol; the last turns take longer.
    travel=stops.map((_,i)=>order.length*(2+i+(i===2 && current.tier!=='normal' ? 2 : 0))+stop);
    for (const r of reels) { r.base=NaN; flag(r.reel,'lock',false); }
    stopped=0;
    for (const cls of ['landed','big','jackpot']) flag(node,cls,false);
    flag(node,'compact',!!compact?.matches);
    node.dataset.roll=String(current.id);
    label(badge,'보급 슬롯'); label(caption,'슬롯이 돌아가요!'); label(detail,''); visible(detail,false);
    for (let i=0;i<3;i++) draw(i,0);
    // Told while the card is still hidden, so a place set now is where it appears (no slide from where the last card stood).
    onOpen?.(current);
    visible(node,true);
    if (reduced.matches) land(); else onSpin?.();
  }
  function finish() {
    visible(node,false);
    delete node.dataset.roll;
    current=null; phase='';
    next();
  }
  function sync(dt=0) {
    if (showing && (showing-=dt)<=0) stopShow();
    if (covered()) { stopShow(); return; }
    if (!current) { next(); return; }
    elapsed+=dt;
    if (phase==='spin') {
      const speed=queue.length ? 2.2 : 1;
      for (let i=0;i<3;i++) {
        const u=Math.min(1,elapsed*speed/stops[i]);
        draw(i,travel[i]*(1-(1-u)**3));
      }
      while (stopped<2 && elapsed*speed>=stops[stopped]) stop(stopped);
      if (elapsed*speed>=stops[2]) { stop(2); land(); }
    } else if (phase==='hold' && elapsed>=(queue.length ? 0.7 : HOLD[current.tier] ?? HOLD.normal)) finish();
  }
  const waiting=()=>[...(current && phase==='spin' ? [current] : []),...queue];
  return {
    node, show, sync,
    push(roll) {
      if (current?.id===roll.id || queue.some(row=>row.id===roll.id)) return;
      queue.push(roll); next();
    },
    // What is still to be told (queued or spinning): a buff's chip waits for the reel that wins it.
    pending() {
      const sums={};
      for (const roll of waiting()) for (const {kind,amount} of roll.prizes) sums[kind]=(sums[kind] ?? 0)+amount;
      return sums;
    },
    busy() { return !!current || queue.length>0; },
    // Whether a roll not yet landed (spinning or queued) wins a prize of this kind (3.6.0 review: the fever's gauge, edge and notice wait for it).
    // Called every frame: nothing is allocated.
    holds(kind) {
      if (current && phase==='spin' && wins(current,kind)) return true;
      for (let i=0;i<queue.length;i++) if (wins(queue[i],kind)) return true;
      return false;
    },
    // A run change drops whatever was still playing (the new state carries its own buffs).
    reset() { queue.length=0; finish(); stopShow(); },
    // The field is about to be replaced (a defeat or the finale): tell what is waiting without the show.
    flush() { const rolls=waiting(); queue.length=0; finish(); stopShow(); for (const roll of rolls) onLand?.(roll); },
  };
}

// ---- 3.0.9 HUD chips: what the run's buffs add up to ----
const CHIPS=[
  ['dmg','공격',v=>'+'+percent(v)],
  ['rate','속도',v=>'+'+percent(v)],
  ['range','사거리',v=>'+'+metres(v)],
  ['cheap','할인',v=>'-'+percent(SLOT.cheapOff)+' ×'+v],
];
export function chipTip(key,value) {
  const cap=key==='range' ? metres(SLOT.cap.range) : percent(SLOT.cap[key] ?? 0);
  switch (key) {
    case 'dmg': return '모든 초소 공격력 +'+percent(value)+' · 이번 판 내내 · 최대 +'+cap;
    case 'rate': return '모든 초소 공격 속도 +'+percent(value)+' · 이번 판 내내 · 최대 +'+cap;
    case 'range': return '모든 초소 사거리 +'+metres(value)+' · 이번 판 내내 · 최대 +'+cap;
    default: return '다음 강화 '+value+'번은 '+percent(SLOT.cheapOff)+' 싸요';
  }
}
// root: the chip row. A tap on a chip says what it does through toast (a phone has no hover); held: what a spinning slot has
// not told yet, which the chip leaves out until the reels stop.
export function makeBuffChips(root,{toast,reduced}) {
  const rows=[];
  function chipNode(key,art,name) {
    const chip=el('span','ag-chip'), small=el('small',null,name), value=el('b');
    chip.dataset.key=key; chip.tabIndex=0; chip.setAttribute('role','img'); chip.hidden=true;
    chip.append(slotArt(art),small,value);
    const say=()=>{ if (chip._tip) toast?.(chip._tip); };
    chip.addEventListener('click',say);
    chip.addEventListener('keydown',e=>{ if (e.key==='Enter' || e.key===' ') { e.preventDefault(); say(); } });
    root.append(chip);
    return {chip,small,value};
  }
  for (const [key,name,show] of CHIPS) rows.push({key,name,show,...chipNode(key,key,name),last:0});
  // 3.6.0 대장 사냥 (ui/endless.js): the endless forest's leader marks ride the same row, last, while any are held: how many and what they add to
  // the damage a leader takes ("×3 +24%"). Its text is rebuilt only when the count changes; a new mark pops it as a gain does.
  const hunt={...chipNode('mark','wanted',''),marks:0};
  root.hidden=true;
  // The first sync after a start or a restore shows the buffs as they stand; later gains pop.
  let fresh=true;
  function syncHunt(marks) {
    const on=marks>0;
    visible(hunt.chip,on);
    if (!on) { hunt.marks=0; return false; }
    if (hunt.marks!==marks) {
      const c=markChip(marks);
      label(hunt.small,c.name);label(hunt.value,c.value);
      hunt.chip._tip=c.tip; hunt.chip.title=c.tip; hunt.chip.setAttribute('aria-label',c.tip);
      if (!fresh && marks>hunt.marks && !reduced?.matches) hunt.chip.animate?.([{scale:1.45},{scale:1}],{duration:380,easing:'cubic-bezier(.2,.9,.3,1.3)'});
      hunt.marks=marks;
    }
    return true;
  }
  return {
    // marks (3.6.0): the leader marks the run holds (ui/endless.js marksOf: 0 outside the endless forest).
    sync(buffs,held={},marks=0) {
      let any=syncHunt(marks);
      for (const row of rows) {
        const amount=Math.max(0,(buffs?.[row.key] ?? 0)-(held[row.key] ?? 0));
        const on=amount>1e-9;
        any ||= on;
        visible(row.chip,on);
        if (!on) { row.last=0; continue; }
        label(row.value,row.show(amount));
        const tip=chipTip(row.key,amount);
        if (row.chip._tip!==tip) { row.chip._tip=tip; row.chip.title=tip; row.chip.setAttribute('aria-label',row.name+' '+row.show(amount)+' · '+tip); }
        if (!fresh && amount>row.last+1e-9 && !reduced?.matches) row.chip.animate?.([{scale:1.45},{scale:1}],{duration:380,easing:'cubic-bezier(.2,.9,.3,1.3)'});
        row.last=amount;
      }
      visible(root,any);
      fresh=false;
    },
    reset() { for (const row of rows) { row.last=0; row.chip.hidden=true; } hunt.marks=0; hunt.chip.hidden=true; root.hidden=true; fresh=true; },
  };
}
