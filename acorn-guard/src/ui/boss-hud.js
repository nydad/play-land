import {ENEMIES} from '../data/enemies.js';
import {STORY,LEADER_RULES,LEADER6,HUNT,bearRule,enemyName} from '../data/text.js';
import {v6Of} from '../data/v6/index.js';
import {leaderRule} from './wild.js';
import {el,flag,label,number,visible} from './dom.js';
import {icon} from './icons.js';
import {DISABLE_LOOK,leaderLook,lookOf} from '../view/disable-looks.js';
import {SKILL_CHAPTER,LAST_STAND} from '../data/constants.js';
import {ENDLESS_PAY} from '../data/endless-pay.js';
import {marking} from '../sim/hunt.js';
import {BARS} from '../data/bars.js';

// The list a boss without warnings or dark circles reads (shared, so the per-tower checks allocate nothing).
const NONE=Object.freeze([]);

// 3.6.0 (owner, a leader of the endless forest past wave 120: "체력이 안 다는 거 같아"): the HUD's bars moved in whole percents (dom.js bar) and its
// numbers read whole 억 from 10억 (data/units.js compact), so a leader of 80억 losing a few 천만 a second looked untouched for seconds at a time. The
// leader's bars now move in tenths of a percent (LEADER_BAR_STEPS a bar) and its health reads with three significant digits (leaderHp: 82.9억, 1.24조,
// 8290억), here only: every other count keeps compact's rule, which the number labels and the tests read. The writes still follow the HUD's rule (a
// style or a text is written only when its value changed), and the HUD refreshes 8 times a second (clock.js), so a bar moves at most that often.
export const LEADER_BAR_STEPS=1000;
// The share of a bar as a whole number of steps (0 to LEADER_BAR_STEPS): 0.8294 is 829, 0.1%-steps.
export const fineFill=fraction=>Math.round(Math.max(0,Math.min(1,fraction || 0))*LEADER_BAR_STEPS);
// A leader bar's fill, written only when its step changes. node._agFill keeps the share in percent (82.9), as dom.js bar keeps it in whole ones.
function fineBar(node,fraction) {
  const v=fineFill(fraction),pct=v*100/LEADER_BAR_STEPS;
  if(node._agFill!==pct) {
    node._agFill=pct;
    node.style.transform='scaleX('+v/LEADER_BAR_STEPS+')';
  }
}
// A leader's health in Korean units with three significant digits (four from 1000 of a unit, as 1234억 reads): under 1만 the whole count ('9,999', an
// alive leader never reads 0), then 1.23만, 12.3만, 123만, 1235만, 1.24억, 82.9억, 8290억, 1.24조. The unit is chosen after the rounding (9999.96만 is 1억);
// a value that is not a number, or not above zero, reads 0.
const PRECISE=[[1e4,'만'],[1e8,'억'],[1e12,'조']];
const threeDigits=x=>{const d=x<10 ? 100 : x<100 ? 10 : 1;return Math.round(x*d)/d;};
export function leaderHp(value) {
  const v=Number.isFinite(value) ? value : 0;
  if(v<=0) return '0';
  let at=PRECISE.length-1;
  while(at>=0 && v<PRECISE[at][0]) at--;
  if(at<0) return number(Math.ceil(v));
  let r=threeDigits(v/PRECISE[at][0]);
  if(r>=1e4 && at<PRECISE.length-1) r=threeDigits(v/PRECISE[++at][0]);
  return r+PRECISE[at][1];
}

// 3.2.0 the lines across a leader's bar, so the bar reads as a race: where its health changes the fight (the king beetle's three shells, the half-health
// phases of the mole king, the ant king, the frost fox, the owl and the hedgehog king, the bear's rage) and where it makes its last stand (LAST_STAND, every
// leader but the bear, whose rage is its own and sits on the same line). [{at, kind}] from the empty to the full end: 'shell' a shell breaking, 'phase' a change
// of its habits, 'stand' the last stand (or the bear's rage). 3.7.0: a master (the eagle) has no last stand (sim/enemies.js lastStand), so no stand line.
const PHASE_AT=['flankAt','callAt','cloneAt','huntAt','rainAt'];
export function phaseLines(type) {
  const a=ENEMIES[type]?.ability??{},lines=[];
  for(const at of a.thresholds??[]) lines.push({at,kind:'shell'});
  for(const key of PHASE_AT) if(a[key] && !lines.some(l=>l.at===a[key])) lines.push({at:a[key],kind:'phase'});
  if(a.enrageAt) lines.push({at:a.enrageAt,kind:'stand'});
  else if(ENEMIES[type]?.boss && !ENEMIES[type].master && !LAST_STAND.except.includes(type)) lines.push({at:LAST_STAND.at,kind:'stand'});
  return lines.sort((x,y)=>x.at-y.at);
}
// 3.7.0 숲의 우두머리 (docs/SEQUEL.md F6): the lines where a leader's three-segment bar breaks (data/bars.js; sim/phase.js breaks it there), for
// `bar`, the BARS row its HUD record draws (a winter leader in a king beetle's seat draws the beetle's). [{at, kind: 'break'}] from the empty end;
// none for a species without a row. Drawn as cream .ag-notch.ag-break lines (style.css), never gold: gold is the quick-hunt notch.
// 3.8.0: '<species>/visit' is a 2부 visit's bar (sim/phase.js), which breaks only at its row's story.visitLines.
export function breakLines(bar) {
  const [id,part]=String(bar).split('/'), lines=(part==='visit' ? BARS[id]?.story?.visitLines : BARS[id]?.lines) ?? NONE;
  return lines.map(at=>({at,kind:'break'})).sort((x,y)=>x.at-y.at);
}
// 6.0.0 the stagger (data/v6/stagger.js, a new run only): a leader is dazed each time it has lost another of these shares of its health, and its bar shows
// where. The bars draw them as thin cream lines under the other marks, and shine while it is dazed (bossHud.daze, the bossStagger event).
const QUARTERS=Object.freeze([0.25,0.5,0.75]);
export function staggerLines(s) {
  const rules=v6Of(s);
  return !rules ? NONE : rules.stagger===undefined ? QUARTERS : rules.stagger?.lines ?? NONE;
}
// The same line drawn once: the share as the bar places it, in whole percents.
const notchAt=at=>Math.round(at*100);
// One bar's extras: its lines (rebuilt when the leader it shows changes) and the marker of the road its leader still has to walk. The marker sits at the
// share of the road left, the fill at the share of health left: a marker left of the fill's end is a leader that gets through with health to spare.
// 3.6.0 빠른 사냥: a leader that leaves marks (an endless leader of wave 25 on, sim/hunt.js marking) has a gold notch on its bar at the quick line of
// its road (ENDLESS_PAY.mark.quickRoad) while it is still before that line: felled while the notch shows, it leaves two marks (sim/economy.js
// markLeader reads the same road share against the same line). The notch goes the moment the road marker reaches it, so it reads as the road's
// line, never as a health line, and a bar no longer carries it once the chance has passed. Made once with the bar, under the marker (appended before
// it: an acorn on the card; on the barn pill's short bar and, 3.6.0 review, on the rows, whose whole quick window is about one marker wide on a
// phone, a thin gold line drawn over the marker, pale on a running leader's gold bar, style.css), and shown or hidden only when that changes; a
// fallen row hides it with the other notches.
export const QUICK_ROAD=ENDLESS_PAY.mark.quickRoad, QUICK_AT=Math.round(QUICK_ROAD*100);
// Is the quick chance still open for a leader that leaves marks (`hunts`) with `left` of its road ahead? Strictly over the line, as the sim counts it.
export const quickOpen=(hunts,left)=>!!hunts && (left ?? 1)>QUICK_ROAD;
// The rule the leader's card says as it comes in (and the notch's own title): a phone has no hover.
export const QUICK_RULE=HUNT.quickRule(ENDLESS_PAY.mark.quick);
function makeRace(track) {
  const mark=el('b','ag-road-mark'),gold=el('u','ag-notch ag-quick'),notches=[];
  mark.title='남은 길';
  gold.title=QUICK_RULE;gold.style.left=QUICK_AT+'%';gold.hidden=true;
  track.append(gold,mark);
  let type='',drawn=null,cuts=NONE,road=-1,open=false;
  const notch=(at,kind)=>{
    const n=el('u','ag-notch '+kind);
    n.style.left=notchAt(at)+'%';
    track.append(n);
    notches.push(n);
  };
  return {
    // quick: the leader leaves marks (its bar shows the quick line while the chance is open).
    // bar (3.7.0): the BARS row of a leader whose live record has a bar (sim/phase.js): its break lines (breakLines) take the place of a shell,
    // phase or stand line at the same place, so no line is drawn twice.
    // quarters (6.0.0): the shares a new run's leader staggers at (staggerLines).
    show(species,left,quick=false,bar=null,quarters=NONE) {
      const chance=quickOpen(quick,left);
      if(open!==chance) {open=chance;visible(gold,open);}
      if(type!==species || drawn!==bar || cuts!==quarters) {
        type=species;drawn=bar;cuts=quarters;
        for(const n of notches.splice(0)) n.remove();
        const breaks=bar ? breakLines(bar) : NONE,own=phaseLines(type);
        for(const at of quarters) if(!breaks.some(b=>notchAt(b.at)===notchAt(at)) && !own.some(l=>notchAt(l.at)===notchAt(at))) notch(at,'ag-quarter');
        for(const {at,kind} of own) if(!breaks.some(b=>notchAt(b.at)===notchAt(at))) notch(at,kind);
        for(const {at} of breaks) notch(at,'ag-break');
      }
      const v=Math.round(Math.max(0,Math.min(1,left ?? 1))*100);
      if(road!==v) {road=v;mark.style.left=v+'%';}
    },
  };
}

// 3.2.0 round 2: the HUD follows the fight, not the biggest number. Every leader alive has a row (up to three) with its own bar, lines and road marker; the one
// whose bar is falling fastest (or that braces or runs, or is nearest the door) is on top and wears a frame; a leader that falls or reaches the barn keeps its row
// a moment with a word ("쓰러졌어요", "곳간에 닿았어요"). One leader alone keeps the compact pill in the barn's box; the rows (a list under the band's top) come
// when there are two, or while a beat shows. The warning card (a stun circle, a burial, a leader coming in) is the top row grown: it names the leader the
// warning is about, and the rows under it are the others.
// 3.8.0: a 2부 visit that broke its bar and went home (sim/phase.js bossRetreat).
export const LEADER_BEAT = {down:'쓰러졌어요',leak:'곳간에 닿았어요',retreat:'돌아갔어요'};
// 3.6.0 빠른 사냥: the beat of a leader that fell before the quick line (its leaderMark says quick: hud.quick): "쓰러졌어요 · 빠른 사냥!", in gold.
export const QUICK_BEAT=LEADER_BEAT.down+' · '+HUNT.quickBeat;
// How the fight is read: a leader's heat is the share of its health it lost in the last moments (a drop adds to it, `tau` seconds of quiet take most of it
// away), so a leader the towers merely chip is not the one being fought. A heat of `min` or more counts as being fought; the leader on top keeps the top
// until another is `swap` times hotter, so two leaders under fire do not trade places hit by hit. How long a beat stays, and how many rows there are.
export const LEADER_HEAT={tau:2,min:0.004,swap:1.5};
export const LEADER_BEAT_TIME=2.6, LEADER_ROWS=3;
// 3.6.0 손맛 한 방 review: a leader the thrown log fells (the burst's 'ult' or the rolling log's 'log') leaves s.bosses at its death tick, but its
// 'kill' waits with the log in the air (view/hand-feel.js ThrowHold) and reaches the HUD at the landing, FEEL.throwFlight s of game time later
// (longer on screen while a hit-stop, a leader's fall or an intro slows the game). The HUD was told nothing meanwhile, so its refresh took the leader for
// one that left without a word and dropped it, and the landing's end() found no record: no '쓰러졌어요', the pill gone before the body fell.
// While a log is in the air (hold(), from its 'logRoll'; every leaving leader is told by an event, and only the log's falls wait), a leader that
// leaves the field with no word yet keeps its place as it last was (the view still shows its body standing), and the landing (land(), after its
// batch, whose kill gave it its word) lets go of the rest: the beat comes with the '퐁!'. At most LEADER_HOLD s of game time (s.t, the clock the
// flight and the view's own HELD_MAX run on, view/enemies.js: a held body falls on its own by then; a hitch, a slow motion or a pause does not
// spend it), so a landing that never comes leaves no ghost row.
export const LEADER_HOLD=1.5;

// Whether record a belongs above record b: a warned leader (the earliest warning first), then the one coming in, then one in its last stand (running before
// bracing), then the ones being fought (the hotter; the top one stays unless the other is `swap` times hotter), then the one nearest the door.
const rank=(r,arrival)=>r.warning ? 3 : r.id===arrival ? 2 : r.stand>0 ? 1 : 0;
// The word of the last stand: "질주!" while it runs, "준비!" while it braces.
const standWord=stand=>stand===2 ? LEADER_RULES.run : LEADER_RULES.brace;
function before(a,b,arrival) {
  const ka=rank(a,arrival), kb=rank(b,arrival);
  if(ka!==kb) return ka>kb;
  if(ka===3 && a.warning.remaining!==b.warning.remaining) return a.warning.remaining<b.warning.remaining;
  if(ka===1 && a.stand!==b.stand) return a.stand>b.stand;
  const ha=a.heat>=LEADER_HEAT.min, hb=b.heat>=LEADER_HEAT.min;
  if(ha!==hb) return ha;
  if(ha && a.top!==b.top) {
    const top=a.top ? a : b, other=a.top ? b : a, stays=top.heat*LEADER_HEAT.swap>=other.heat;
    return a.top ? stays : !stays;
  }
  if(ha && a.heat!==b.heat) return a.heat>b.heat;
  if(a.road!==b.road) return a.road<b.road;
  return a.id<b.id;
}

// The warning sits outside the modal. Read live targets even while the field and its controls are paused.
// banner: the warning card, pill: the compact line in the barn's box, list: the rows (three, built by the page's skeleton).
export function makeBossHud(banner,pill,list) {
  const title=banner.querySelector('b'),count=banner.querySelector('em'),meter=banner.querySelector('i');
  const rule=banner.querySelector('.ag-boss-rule'),roar=banner.querySelector('.ag-boss-roar'),name=pill.querySelector('small'),hp=pill.querySelector('i');
  const races=[makeRace(meter.parentElement),makeRace(hp.parentElement)];
  // 3.6.0: the compact line's health readout (leaderHp), beside its bar; null on a page built without it.
  const pillNum=pill.querySelector('.ag-boss-num');
  let pillHp=NaN;
  // 4.0.0 봄 잔치: the state last shown, so a leader's name follows its campaign (text.js enemyName: 2부's 봄곰).
  let viewed=null;
  const nameOf=type=>enemyName(type,viewed,ENEMIES[type].name);
  const rows=[];
  for(const node of list?.children ?? []) {
    const track=node.querySelector('.ag-meter');
    rows.push({node,art:node.querySelector('.ag-leader-art'),name:node.querySelector('b'),state:node.querySelector('em'),fill:track.querySelector('i'),
      num:node.querySelector('.ag-leader-hp'),race:makeRace(track),type:'',color:'',hp:NaN,max:NaN,roar:NaN,tip:'',id:0});
  }
  // One record per leader seen: its last health and heat, the pieces the order reads, and, once it has left the field, its beat.
  const recs=new Map(),alive=[],gone=[];
  // 6.0.0 dazed: leader id -> the game second its daze ends (bossStagger); quarters: the shares this run's leaders stagger at.
  const dazes=new Map();
  let quarters=NONE;
  const dazed=(id,s)=>(dazes.get(id) ?? -1)>s.t;
  // held: the game seconds a thrown log may still be in the air (hold(), land(); LEADER_HOLD at most), counted from heldAt (s.t at the last look).
  let intro=0,arrival=null,last='',accent='',leader='',tick=0,held=0,heldAt=NaN;
  // hunt: the leader leaves marks when it falls (its bars show the quick line), read once, when the record is made, from its body's wave in the live
  // state (no state of the HUD's own); swift: it fell quick (hud.quick).
  function record(b,s) {
    let r=recs.get(b.id);
    if(!r) recs.set(b.id,r={id:b.id,type:b.type,hp:b.hp,heat:0,top:false,seen:0,how:'',beat:0,warning:null,burying:false,straw:false,stand:0,road:1,roar:0,frac:1,maxHp:b.maxHp,
      hunt:huntsFor(s,b.id),swift:false,bar:null,dazed:false});
    return r;
  }
  function hideAll() {
    visible(banner,false);visible(pill,false);if(list) visible(list,false);
    for(const r of rows) visible(r.node,false);
  }
  function clear() {
    intro=0;held=0;dazes.clear();recs.clear();alive.length=gone.length=0;pillHp=NaN;hideAll();
  }
  // Insertion into the order (a handful of leaders at most, nothing allocated).
  function place(r,coming) {
    let at=alive.length;
    alive.push(r);
    while(at>0 && before(r,alive[at-1],coming)) {alive[at]=alive[at-1];at--;}
    alive[at]=r;
  }
  // One row: the leader's face and name (and how many more are alive but have no row), its bar with its lines and marker, its state (the beat's word, the last
  // stand's, or the roar) and its colour. Every write skips a value that did not change.
  function bindRow(row,r,lead,more) {
    const state=r.how ? (r.swift ? QUICK_BEAT : LEADER_BEAT[r.how]) : r.dazed ? LEADER6.dazed : r.stand>0 ? standWord(r.stand) : r.roar>0 ? '함성' : '';
    if(row.type!==r.type) {row.type=r.type;row.art.innerHTML=icon(r.type);}
    label(row.name,nameOf(r.type)+(more>0 ? ' 외 '+more : ''));
    label(row.state,state);
    fineBar(row.fill,r.how==='down' ? 0 : r.frac);
    row.race.show(r.type,r.road,r.hunt,r.bar,quarters);flag(row.node,'ag-dazed',r.dazed && !r.how);
    const own=leaderLook(r.type).css;
    if(row.color!==own) {row.color=own;row.node.style.setProperty('--leader',own);}
    flag(row.node,'ag-lead',lead);flag(row.node,'ag-sprint',r.stand>0 && !r.how);
    flag(row.node,'ag-fell',r.how==='down');flag(row.node,'ag-leak',r.how==='leak');flag(row.node,'ag-swift',r.swift && !!r.how);
    // The tooltip: who, how much health is left and what the leader's roar does (the numbers in Korean units). The string is built only when a raw value
    // changed and written only when the string did (a heavy fight changes health every tick; the unit text changes a few times a minute).
    // 3.6.0: the health beside the bar (.ag-leader-hp) is built in the same place and written the same way (leaderHp's three digits).
    if(row.hp!==r.hp || row.max!==r.maxHp || row.roar!==r.roar || row.id!==r.id) {
      const health=row.hp!==r.hp || row.id!==r.id;
      row.id=r.id;row.hp=r.hp;row.max=r.maxHp;row.roar=r.roar;
      const now=leaderHp(r.hp);
      if(health && row.num) label(row.num,now);
      const tip=nameOf(r.type)+' · '+now+'/'+leaderHp(r.maxHp)+(r.roar>0 ? ' · '+LEADER_RULES.roar : '');
      if(tip!==row.tip) {row.tip=tip;row.node.title=tip;}
    }
    visible(row.node,true);
  }
  function update(s,dt) {
    if(s.phase==='lost' || s.phase==='victory') {clear();return;}
    viewed=s;quarters=staggerLines(s);
    tick++;
    const cool=dt>0 ? Math.exp(-dt/LEADER_HEAT.tau) : 1;
    if(held>0) {if(Number.isFinite(heldAt)) held=Math.max(0,held-Math.max(0,s.t-heldAt));heldAt=s.t;}
    // An arrival's card counts down while its leader is on the field, or kept for a thrown log's landing (below).
    intro=s.bosses.length || held>0 ? Math.max(0,intro-dt) : 0;
    alive.length=0;gone.length=0;
    const coming=intro>0 ? arrival : null;
    for(const b of s.bosses) {
      const r=record(b,s);
      r.heat=r.heat*cool+(b.hp<r.hp && b.maxHp>0 ? (r.hp-b.hp)/b.maxHp : 0);
      r.hp=b.hp;r.maxHp=b.maxHp;r.seen=tick;r.frac=b.maxHp>0 ? b.hp/b.maxHp : 0;r.type=b.type;r.stand=b.stand>0 ? b.stand : 0;r.road=b.road ?? 1;r.roar=b.roar>0 ? b.roar : 0;r.bar=b.bar ?? null;r.dazed=dazes.size>0 && dazed(b.id,s);
      r.warning=null;r.burying=false;
      const burial=b.burial?.towerIds.some(id=>s.towers.some(t=>t.id===id)) ? b.burial : null;
      let stun=b.stunWarnings?.[0];
      for(const z of b.darkness??NONE) if(z.remaining>0 && (!stun || z.remaining<stun.remaining)) stun=z;
      const next=stun && (!burial || stun.remaining<burial.remaining) ? stun : burial;
      if(next) {r.warning=next;r.burying=next===burial;}
      r.straw=!!next && strawOnly(s.towers,next);
      place(r,coming);
    }
    // A leader that left the field keeps its row for a beat if an event said how (kill, bossLeak), else it simply goes; while a thrown log is in
    // the air, one with no word yet keeps its place as it was, its card too (a warning it was under, its arrival), as the view still shows its
    // body standing (its fall waits for the landing: LEADER_HOLD; the beat clears the warning).
    for(const r of recs.values()) {
      if(r.seen===tick) continue;
      if(!r.how && held>0) {place(r,coming);continue;}
      // A quick mark says the leader fell, even when no log brought its kill (a landing that never came).
      if(!r.how && r.swift) r.how='down';
      if(r.beat===0 && r.how) {r.beat=LEADER_BEAT_TIME;r.warning=null;r.stand=0;}
      else if(r.beat>0) r.beat-=dt;
      if(r.beat>0) gone.push(r);
      else recs.delete(r.id);
    }
    for(const r of alive) r.top=false;
    const lead=alive[0] ?? null;
    if(lead) lead.top=true;
    // The leader the card and the compact line show: the warned one, the one coming in, else the top of the order.
    const warning=lead?.warning ?? null,prominent=!!(warning || (lead && lead.id===coming));
    // The rows: the order (under the card, the others), then the beats; a beat takes the place of the lowest leader when there are more than the rows.
    const shown=prominent ? alive.length-1 : alive.length,room=Math.max(0,LEADER_ROWS-gone.length),first=prominent ? 1 : 0;
    const rowCount=Math.min(LEADER_ROWS,Math.min(shown,room)+gone.length),hidden=Math.max(0,shown-room);
    const useRows=rows.length>0 && (alive.length+gone.length>=2 || (gone.length>0 && !lead)) && rowCount>0;
    const single=!!lead && !prominent && !useRows;
    visible(banner,prominent);visible(pill,single);
    if(list) visible(list,useRows);
    let k=0;
    if(useRows) {
      const take=Math.min(shown,room);
      for(let i=0;i<take;i++) bindRow(rows[k++],alive[first+i],!prominent && i===0,i===take-1 ? hidden : 0);
      for(let i=0;i<gone.length && k<rows.length;i++) bindRow(rows[k++],gone[i],false,0);
    }
    for(let i=k;i<rows.length;i++) visible(rows[i].node,false);
    if(!lead) return;
    const who=nameOf(lead.type);
    if(last!==lead.type) {last=lead.type;banner.firstChild.innerHTML=icon(last);label(title,who);}
    // v3.1.2: the banner wears the colour of what the boss is about to do (its stun circle, or the burial it marked).
    const look=lookOf(lead.type,lead.burying?'bury':warning?.left!==undefined?'dark':'stun');
    if(accent!==look.css) {accent=look.css;banner.style.setProperty('--boss-color',look.css);}
    // v3.1.7: a boss whose marks stop the tower (the ant king's acid, the hedgehog king's thorns) says what lands, not where to stand.
    const burying=lead.burying,sting=burying && !DISABLE_LOOK[lead.type]?.bury;
    // 3.4.0 review: a mark only scarecrows took (sim/ward.js) knocks them down and stops nothing: no "곁으로!" for a tower in no danger.
    // 3.6.0 빠른 사냥: a leader that leaves marks comes in saying the quick rule (QUICK_RULE) over the bar that shows its gold notch, while the
    // chance is open; the bear keeps its own rule, and the leak rule stays in the to-do lines (ui/index.js shows the line the card does not).
    if(prominent) label(rule,warning ? (lead.straw?'허수아비가 대신 맞아요':sting?'표시된 '+look.name+' 초소가 '+look.verb+'!':burying?'표시된 '+look.name+' 초소 곁으로!':look.name+' 원 안의 초소가 '+look.verb+'!')+' · '+Math.max(1,Math.ceil(warning.remaining-1e-9))+'초 남았어요' :
      leaderRule(lead.type) || (lead.type==='bear'?bearRule(s.mode,s):quickOpen(lead.hunt,lead.road)?QUICK_RULE:v6Of(s)?LEADER6.rule:STORY.bossRule));
    // 3.2.0: the pill says what the leader is doing in its last stand ("준비!" while it braces, "질주!" while it runs) in place of the count.
    const stand=lead.stand>0,total=alive.length;
    // (6.0.0 a dazed leader's word stands in the name's place: the pill is short, and the bar is what shines.)
    label(name,lead.dazed?LEADER6.dazed:who+(stand?' '+standWord(lead.stand):''));
    flag(pill,'ag-sprint',stand);flag(banner,'ag-sprint',stand);
    flag(pill,'ag-dazed',lead.dazed);flag(banner,'ag-dazed',lead.dazed);
    fineBar(hp,lead.frac);fineBar(meter,lead.frac);
    if(pillNum && pillHp!==lead.hp) {pillHp=lead.hp;label(pillNum,leaderHp(lead.hp));}
    for(const race of races) race.show(lead.type,lead.road,lead.hunt,lead.bar,quarters);
    // The leader's own colour (the one its disable marks wear) rings the road marker.
    const own=leaderLook(lead.type).css;
    if(own!==leader) {leader=own;pill.style.setProperty('--leader',own);banner.style.setProperty('--leader',own);}
    visible(count,total>1);label(count,'×'+total);
    // The roar line shows while some ordinary animals of the leader's wave are quickened by it (hud.roar counts them).
    visible(roar,lead.roar>0);label(roar,LEADER_RULES.roar);
    const description=who+' · '+leaderHp(lead.hp)+'/'+leaderHp(lead.maxHp)+(lead.roar>0 ? ' · '+LEADER_RULES.roar : '');
    if(banner.title!==description) banner.title=pill.title=description;
  }
  return {
    update,start(id){intro=2;arrival=id;},
    // An event said how a leader left the field: it falls ('down') or reaches the barn ('leak'). The next update gives its row the beat.
    end(id,how){const r=recs.get(id);if(r && !r.how) r.how=how;},
    // 3.6.0 빠른 사냥: the leader fell before the quick line (its leaderMark): its beat says so, in gold. The mark comes right after a kill the
    // HUD has heard; a fall the thrown log made is heard at the landing, after its mark (which plays as it comes), so while a log is in the air the
    // mark only colours the beat its kill will start, with the '퐁!'.
    quick(id){const r=recs.get(id);if(r && r.how!=='leak') r.swift=true;},
    // 3.6.0 손맛 한 방 review (LEADER_HOLD): a thrown log left the hero's hands ('logRoll' with `from`), and it landed (after its batch).
    hold(){held=LEADER_HOLD;heldAt=NaN;},
    // 6.0.0 a leader is dazed until game second `until` (bossStagger); left: the share of health a leader was last seen with (null: never seen).
    daze(id,until){dazes.set(id,until);},
    left(id){return recs.get(id)?.frac ?? null;},
    land(){held=0;},
    // The leaders in the order the rows show them (the first is the one the bar follows): the world layer's edge pointers read it. Alive ones only.
    get order() {return alive;},
    reset:clear,
  };
}

// Does the leader with this id leave marks when it falls (sim/hunt.js marking: an endless leader of wave 25 on)? Its body's wave, from the live
// state's enemies (a plain loop: read once a leader, when its record is made). False when the body is not there (a test's state, a leader gone).
function huntsFor(s,id) {
  const list=s?.enemies;
  if(s?.mode!=='endless' || !list) return false;
  for(let i=0;i<list.length;i++) if(list[i].id===id) return marking(s,list[i].wave);
  return false;
}
// 3.4.0 review: is warning w one that only scarecrows took? A burial or a stun mark whose marked towers are all scarecrows, or the owl's
// circle a scarecrow took (zone.ward, sim/enemies.js owl). A roar's circle is not judged here: who it stops depends on the shelter.
function strawOnly(towers,w) {
  if(w.towerIds) {
    if(!w.towerIds.length) return false;
    for(const id of w.towerIds) { const t=towers.find(o=>o.id===id); if(t && t.type!=='scarecrow') return false; }
    return true;
  }
  return w.ward!==undefined;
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
