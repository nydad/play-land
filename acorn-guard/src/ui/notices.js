import {stageNotices} from './wave-hints.js';

// The strip over the field says one thing at a time; the rest wait here, the most pressing first.
export const NOTICE_PRIORITY=Object.freeze({toast:1,intro:1,banner:2,ability:2,modifier:3,lucky:3,resist:4,boss:7,fever:5,jackpot:4,evolve:4,bite:6,ambush:6});
// 3.2.2 (D12): the 눈보라 rule is told once, in the countdown before its wave, and was a plain toast (priority 1, waiting at most 4 s): two
// resistance notices back to back kept it off the strip for the whole countdown. It now outranks everything but the boss, the bites and the
// ambush, and may wait for most of that 17 s countdown (5 s of countdown after the 12 s breather: data/omens.js twistPhase).
export const TWIST_NOTICE=Object.freeze({overModal:true,priority:5,duration:3600,ttl:15000});

// 3.2.2: the line that says 이어가기 or a retry starts the wave over (the wallet is smaller than at quit time: sim.restore's `replay`) is told once at the
// resume, when the strip is busiest (the leader rules, the hints), so it gets the twist's priority and may wait as long as the first of them takes.
export const REPLAY_NOTICE=Object.freeze({overModal:true,priority:5,duration:3600,ttl:12000});
export const REPLAY_LINE='웨이브를 처음부터 다시 해요 · 도토리도 그때부터';
export const REPLAY_LINE6='이 웨이브를 처음부터 다시 해요. 도토리도 그때로 돌아가요';

// 3.5.0 review: a guest's first sighting (its ENEMY_INTRO, an 'intro' of priority 1 that waited 3 s at most) and the toast of its rule (sim/guests.js
// tell, a resist notice that waited 8 s) came in the crowded late waves among resist, plated and elite notices that wait for ever and the fever: on
// phones the intro was lost in 4 runs of 4 and the frog's rule in one. Both are the one teaching line of that guest: they outrank the crowd (as the
// twist does) and wait until they are seen.
export const GUEST_INTRO_NOTICE=Object.freeze({priority:5,duration:3600,ttl:Infinity});
export const GUEST_RULE_NOTICE=Object.freeze({priority:5,duration:3000,ttl:Infinity});
// 3.6.0 겨울 황금 두꺼비 review: the first slick toad's rule ('두꺼비가 반질반질해졌어요!', told once a run in place of its spawn line) is the one line that
// says why no tower touches it. It was an 'intro' of priority 1 that waited 6 s at most, below the banner it replaces, in the crowded stage-9 waves
// (resist, jackpot, crate, modifier and combo lines): like a guest's first sighting it outranks the crowd and waits until it is seen.
export const TOAD_RULE_NOTICE=GUEST_INTRO_NOTICE;

// 3.6.0 손맛 한 방: a leader's own lines say what it is doing now (its abilities' warnings, the ability words, its last stand's), so they are stale
// once it falls: they are enqueued with `leader` (its type) and the HUD drops them (the queue's drop) when no other leader of that type is left.
// The lines that stay true after its fall carry no `leader` and stay: the mole king's flank warning (its moles still come), a buried tower's
// dig-out line (the tower stays buried) and the roar's rule (said once a run, for every leader).
export const leaderLines=type=>n=>n.leader===type;

// 6.0.0 an animal's first line in a new run: its name and the first thing to know of it (the friend book keeps the whole entry). Sentences are kept whole.
export function shortIntro(message,most=34) {
  const at=message.indexOf(' · ');
  if(at<0) return message;
  const parts=message.slice(at+3).split(/(?<=\.) /);
  let line=parts[0];
  for(let i=1;i<parts.length && line.length+1+parts[i].length<=most;i++) line+=' '+parts[i];
  return message.slice(0,at+3)+line.replace(/\.$/,'');
}

// The queue of notices: enqueue() adds one (a title already showing or waiting is not added twice), update() shows the most pressing one
// the screen allows, a notice that is pushed aside by a more pressing one comes back for the rest of its time, and one that waited past its
// ttl is dropped. least (6.0.0): one pushed aside with less than this left (ms) does not come back for it. tag: what it is about, for the style. `show` and `hide` draw the strip; `now`, `schedule` and `cancel` are the clock (a test passes its own).
export function makeNoticeQueue({allowed,stale=()=>false,least=()=>0,show,hide,now=()=>performance.now(),schedule=(fn,ms)=>setTimeout(fn,ms),cancel=id=>clearTimeout(id)}) {
  const waiting=[];
  let current=null,timer;
  const order=()=>waiting.sort((a,b)=>b.priority-a.priority);
  // 3.6.0 leader: the leader type whose fall takes the notice with it (leaderLines); once: the key of a line said once (a waiting one that is
  // dropped unseen may be said again: drop's `gone`).
  function enqueue(title,desc,id,kind='banner',{overModal=false,duration=1600,ttl=3000,priority=NOTICE_PRIORITY[kind],leader=null,once=null,tag=''}={}) {
    const t=now();
    if(current?.title===title || waiting.some(n=>n.title===title && t<n.expires)) return;
    waiting.push({title,desc,id,kind,priority,overModal,duration,expires:t+ttl,leader,once,tag});
    order();
    // Batch events from the same tick before choosing the next caption.
    if(waiting.length===1) queueMicrotask(update);
  }
  function hideCurrent() {
    cancel(timer);
    current=null;
    hide();
  }
  function suspend(t) {
    const n=current;
    if(n && t<n.expires && t<n.ends-least()) {
      n.duration=n.ends-t;
      waiting.push(n);
      order();
    }
    hideCurrent();
  }
  function finish() {
    hideCurrent();
    update();
  }
  function update() {
    if(!current && !waiting.length) return;
    const t=now();
    for(let i=waiting.length-1;i>=0;i--) {
      const n=waiting[i];
      if(t>=n.expires || stale(n)) waiting.splice(i,1);
    }
    const next=waiting.find(allowed);
    if(current) {
      if(allowed(current) && (!next || current.priority>=next.priority)) return;
      suspend(t);
    }
    if(!next) return;
    const [n]=waiting.splice(waiting.indexOf(next),1);
    current=n;
    show(n);
    n.ends=t+n.duration;
    timer=schedule(finish,n.duration);
  }
  // 3.4.0: take back every notice `match` picks, the one showing included (it ends at once and the next one shows): a request the game has just
  // answered, such as the forest hold's toast once the forest has changed. 3.6.0 gone(n, shown): told of each one taken back, and whether it was showing.
  function drop(match,gone=null) {
    for(let i=waiting.length-1;i>=0;i--) if(match(waiting[i])) { gone?.(waiting[i],false); waiting.splice(i,1); }
    if(current && match(current)) { gone?.(current,true); finish(); }
  }
  // A new stage or a retry clears the strip; the level and resistance notices of the stage carry over (stageNotices). `between` runs after
  // the strip is hidden and before the carried notices are queued again.
  function clear(keepLevels=false,between=()=>{}) {
    const carry=keepLevels ? stageNotices(waiting,current,now()) : [];
    waiting.length=0;
    hideCurrent();
    between();
    waiting.push(...carry);
  }
  return {enqueue,update,clear,drop,get current() {return current;},get waiting() {return waiting;}};
}
