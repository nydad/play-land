import { FEVER, SLOT } from '../data/constants.js';
import { bar, el, flag, label, number, visible } from './dom.js';
import { icon } from './icons.js';
import { markChip } from './endless.js';

const feverEffect='초소 공격 속도 +'+Math.round((FEVER.rate-1)*100)+'%, 대장 이동 속도 +'+Math.round((FEVER.speed-1)*100)+'%';
const feverShort='초소 +'+Math.round((FEVER.rate-1)*100)+'% · 대장 +'+Math.round((FEVER.speed-1)*100)+'%';
export const feverNotice=(seconds=FEVER.duration)=>seconds+'초 동안 '+feverEffect;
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
  const edge = root.querySelector('.ag-gold-edge');
  let ring = -1, duration = FEVER.duration, flash;

  function sync(fever) {
    const active = fever.t > 0;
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
    jackpot() {
      if (root.classList.contains('ag-no-flash')) return;
      flash?.cancel();
      flash = edge.animate([{opacity:reduced.matches ? 0.28 : 0.87}, {}], {duration:450});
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
    case 'jackpot': return roll.prizes.map(p=>SHORT[p.kind]?.(p) ?? prizeLine(p)).filter(Boolean).join(' · ');
    default: return '';
  }
}
export function slotCaption(roll) {
  if (roll.result==='jackpot') return '모두 강해져요!';
  return roll.prizes.map(prizeLine).filter(Boolean)[0] ?? '';
}
const mod=(n,m)=>((n%m)+m)%m;
// How long each reel spins before it stops (s), how long the result stays (s). A big prize makes the last reel slow down.
export const STOPS={normal:[0.9,1.4,1.9],big:[0.9,1.5,2.5],jackpot:[0.9,1.7,3.3]};
export const HOLD={normal:1.8,big:2.4,jackpot:3.4};

// The slot machine: three reels stop one by one on the symbol a crate won. Every roll is queued, so a second crate (or any notice,
// a boss, a card) never cuts or drops one: it waits while the field is covered and plays whole. UI time only (the player reads
// at the same speed at any play speed); a backlog speeds up the spin, never the result. Reduced motion lands at once.
export function makeSlot({reduced,covered,totals,onSpin,onLand}) {
  const node=el('div','ag-slot'), badge=el('b','ag-slot-badge'), row=el('div','ag-slot-reels');
  const text=el('div','ag-slot-text'), caption=el('strong','ag-slot-caption'), detail=el('span','ag-slot-detail');
  node.setAttribute('role','status'); node.setAttribute('aria-atomic','true');
  row.setAttribute('aria-hidden','true');
  const reels=[0,1,2].map(()=>{
    const reel=el('span','ag-slot-reel'), strip=el('span','ag-slot-strip'), next=el('span','ag-slot-cell'), now=el('span','ag-slot-cell');
    strip.append(next,now); reel.append(strip); row.append(reel);
    return {strip,next,now,base:NaN};
  });
  text.append(caption,detail);
  node.append(badge,row,text);
  node.hidden=true;
  const cache=Object.create(null), queue=[];
  const symbol=key=>(cache[key] ??= slotArt(key)).cloneNode(true);
  let current=null, phase='', elapsed=0, order=[], travel=[], stops=[];

  function draw(i,pos) {
    const r=reels[i], base=Math.floor(pos+1e-9), frac=Math.max(0,pos-base);
    if (r.base!==base) {
      r.base=base;
      r.now.replaceChildren(symbol(order[mod(base,order.length)]));
      r.next.replaceChildren(symbol(order[mod(base+1,order.length)]));
    }
    r.strip.style.transform='translateY('+((frac-1)*50)+'%)';
  }
  function land() {
    phase='hold'; elapsed=0;
    for (let i=0;i<3;i++) draw(i,travel[i]);
    for (const cls of ['big','jackpot']) flag(node,cls,current.tier===cls);
    flag(node,'landed',true);
    label(badge,slotBadge(current.tier));
    label(caption,slotCaption(current));
    label(detail,slotDetail(current,totals?.()));
    visible(detail,!!detail.textContent);
    onLand?.(current);
  }
  function next() {
    if (current || !queue.length || covered()) return;
    current=queue.shift(); phase='spin'; elapsed=0;
    order=current.reel;
    const stop=Math.max(0,order.indexOf(current.result));
    stops=STOPS[current.tier] ?? STOPS.normal;
    // Each reel runs a whole number of turns and ends on the symbol; the last turns take longer.
    travel=stops.map((_,i)=>order.length*(2+i+(i===2 && current.tier!=='normal' ? 2 : 0))+stop);
    for (const r of reels) r.base=NaN;
    for (const cls of ['landed','big','jackpot']) flag(node,cls,false);
    node.dataset.roll=String(current.id);
    label(badge,'보급 슬롯'); label(caption,'슬롯이 돌아가요!'); label(detail,''); visible(detail,false);
    for (let i=0;i<3;i++) draw(i,0);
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
    if (covered()) return;
    if (!current) { next(); return; }
    elapsed+=dt;
    if (phase==='spin') {
      const speed=queue.length ? 2.2 : 1;
      for (let i=0;i<3;i++) {
        const u=Math.min(1,elapsed*speed/stops[i]);
        draw(i,travel[i]*(1-(1-u)**3));
      }
      if (elapsed*speed>=stops[2]) land();
    } else if (phase==='hold' && elapsed>=(queue.length ? 0.7 : HOLD[current.tier] ?? HOLD.normal)) finish();
  }
  const waiting=()=>[...(current && phase==='spin' ? [current] : []),...queue];
  return {
    node, sync,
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
    // A run change drops whatever was still playing (the new state carries its own buffs).
    reset() { queue.length=0; finish(); },
    // The field is about to be replaced (a defeat or the finale): tell what is waiting without the show.
    flush() { const rolls=waiting(); queue.length=0; finish(); for (const roll of rolls) onLand?.(roll); },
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
