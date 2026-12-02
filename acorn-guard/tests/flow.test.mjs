import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { DT } from '../src/data/constants.js';
import { readFileSync } from 'node:fs';
import { MAP } from '../src/data/map.js';
import { routes } from '../src/sim/world.js';
import { CameraFollow } from '../src/view/camera.js';
import { trayShift } from '../src/ui/tray.js';

// 3.2.0 flow: the card earned mid-stage is picked mid-stage (the openPerks command), the star-roll reel never holds the field, and the
// tray leaves a short landscape field open. The sim part is here; the star reel's and the tray's parts have their own tests below.
const seed=7;
const run=(sim,seconds)=>{ for (let i=0;i<Math.round(seconds/DT);i++) sim.step(DT); };
// A late stage (stage 8: its waves never pause) with the hero a level-up away, played into a running wave.
function midWave(stage=8,opts={}) {
  const sim=practiceSim(stage,{seed,...opts}), s=sim.state;
  sim.cmd({type:'skipIntro'});
  // The practice stage opens with its own pick (the winter supply from stage 9): take it so only the earned card is pending.
  if (s.phase==='perk') sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0});
  sim.cmd({type:'callWave'});
  run(sim,20);
  assert.equal(s.phase,'wave');
  assert.ok(s.wave.running.length>0 && s.enemies.length>0,'a wave is running with animals on the field');
  return sim;
}
// The real path of a mid-stage card: the hero's xp crosses the level price during a wave.
function earnLevel(sim) {
  const s=sim.state, before=s.perks.pending;
  s.hero.xp=s.hero.xpNext;
  sim.step(DT);
  assert.equal(s.perks.pending,before+1,'the level-up banked one card');
  assert.equal(s.phase,'wave','a running wave offers nothing by itself: the card waits');
  assert.equal(s.perks.offer,null);
}
const digest=sim=>{
  const s=sim.state;
  return JSON.stringify([s.t,s.phase,s.money,s.barn.hp,s.hero.level,s.hero.xp,s.perks.owned,s.perks.pending,s.perks.nextBoundary,s.perks.offer?.cards.map(c=>c.id),
    s.enemies.map(e=>[e.id,e.type,Math.round(e.hp)]),s.towers.map(t=>[t.id,t.kills]),s.stats.kills,s.stats.picks]);
};

test('openPerks is allowed in the wave phase with a pick pending, and refused with a reason everywhere else',()=>{
  const sim=midWave(), s=sim.state;
  // Nothing pending: refused, and the wave runs on.
  assert.deepEqual(sim.cmd({type:'openPerks'}),{ok:false,reason:'noPick'});
  assert.equal(s.phase,'wave');
  assert.ok(sim.drainEvents().some(e=>e.type==='reject' && e.cmd==='openPerks' && e.reason==='noPick'));
  earnLevel(sim);
  // Every other phase says 'phase', pending or not.
  for (const phase of ['chapterIntro','build','countdown','chapterClear','lost','victory']) {
    const keep=s.phase;
    s.phase=phase;
    assert.deepEqual(sim.cmd({type:'openPerks'}),{ok:false,reason:'phase'},phase);
    s.phase=keep;
  }
  assert.equal(s.perks.offer,null,'no refused command left an offer behind');
  assert.equal(s.perks.pending,1);
  assert.deepEqual(sim.cmd({type:'openPerks'}),{ok:true});
  assert.equal(s.phase,'perk');
  assert.ok(s.perks.offer && s.perks.offer.cards.length>0 && s.perks.offer.cards.length<=3);
  // An offer already up (the perk phase) is not opened twice: the same hand stays.
  const offer=s.perks.offer;
  assert.deepEqual(sim.cmd({type:'openPerks'}),{ok:false,reason:'phase'});
  assert.equal(s.perks.offer,offer);
  assert.ok(sim.drainEvents().filter(e=>e.type==='perkOffer').length===1);
});

test('the offer pauses the wave where it stands and the pick gives it back with the same phaseT, clock and animals',()=>{
  const sim=midWave(), s=sim.state;
  earnLevel(sim);
  s.phaseT=1.75;   // wave-phase clocks come back as they were (the sentinel proves the value is carried, not recomputed)
  const before={t:s.t,tick:sim.save().checkpoints.wave.tick,enemies:JSON.stringify(s.enemies.map(e=>[e.id,e.x,e.z,e.hp])),running:JSON.stringify(s.wave.running),
    nextIn:s.wave.nextIn,money:s.money,hero:[s.hero.x,s.hero.z]};
  sim.drainEvents();
  assert.deepEqual(sim.cmd({type:'openPerks'}),{ok:true});
  assert.deepEqual(s.suspended,{phase:'wave',phaseT:1.75});
  const phases=sim.drainEvents().filter(e=>e.type==='phase');
  assert.deepEqual(phases.map(e=>[e.prev,e.phase]),[['wave','perk']]);
  // A frozen phase runs no tick, whatever the frame brings.
  assert.equal(sim.step(0.25),0); assert.equal(sim.step(1),0);
  assert.equal(s.t,before.t);
  assert.equal(JSON.stringify(s.enemies.map(e=>[e.id,e.x,e.z,e.hp])),before.enemies);
  assert.equal(JSON.stringify(s.wave.running),before.running);
  assert.equal(s.wave.nextIn,before.nextIn);
  // The pick is taken the usual way.
  const card=s.perks.offer.cards[0].id;
  assert.deepEqual(sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0}),{ok:true});
  assert.equal(s.phase,'wave'); assert.equal(s.phaseT,1.75); assert.equal(s.suspended,null);
  assert.equal(s.perks.pending,0); assert.equal(s.perks.offer,null);
  assert.ok(s.perks.owned.some(o=>o.id===card));
  assert.deepEqual(sim.drainEvents().filter(e=>e.type==='phase').map(e=>[e.prev,e.phase]),[['perk','wave']]);
  assert.equal(s.t,before.t); assert.equal(s.wave.running.length,JSON.parse(before.running).length);
  assert.equal(JSON.stringify(s.enemies.map(e=>[e.id,e.x,e.z,e.hp])),before.enemies,'the field is the one the offer paused');
  // And the wave plays on: time moves again and the same card is not asked for twice.
  run(sim,1); assert.ok(s.t>before.t); assert.equal(s.phase,'wave');
  assert.deepEqual(sim.cmd({type:'openPerks'}),{ok:false,reason:'noPick'});
});

test('a reroll in a mid-wave offer works as at a countdown, and a second waiting card waits for its own tap',()=>{
  const sim=midWave(), s=sim.state;
  earnLevel(sim); s.hero.xp=s.hero.xpNext; sim.step(DT);
  assert.equal(s.perks.pending,2);
  sim.cmd({type:'openPerks'});
  const first=s.perks.offer;
  assert.deepEqual(sim.cmd({type:'reroll',offerId:first.id}),{ok:true});
  assert.equal(s.phase,'perk'); assert.notEqual(s.perks.offer.id,first.id,'a reroll is a new offer');
  assert.deepEqual(sim.cmd({type:'pickPerk',offerId:first.id,index:0}),{ok:false,reason:'staleOffer'});
  assert.deepEqual(sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0}),{ok:true});
  assert.equal(s.phase,'wave'); assert.equal(s.perks.pending,1);
  run(sim,2);
  assert.equal(s.perks.offer,null,'the second card is not forced on the player');
  assert.deepEqual(sim.cmd({type:'openPerks'}),{ok:true});
  assert.ok(sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0}).ok);
  assert.equal(s.perks.pending,0);
});

test('a run that uses the command replays identically, and differs from the run that waits',()=>{
  const play=()=>{
    const sim=midWave(), s=sim.state;
    earnLevel(sim);
    run(sim,2.5);
    sim.cmd({type:'openPerks'});
    sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:1});
    run(sim,6);
    return sim;
  };
  const a=play(), b=play();
  assert.equal(digest(a),digest(b));
  assert.deepEqual(a.save(),b.save());
  // The card tapped for is a different run from the one that waits: the command changes the game only when used.
  const waiting=midWave(); earnLevel(waiting); run(waiting,2.5); run(waiting,6);
  assert.notEqual(digest(a),digest(waiting));
});

test('the automatic offer at a quiet phase stays: a card earned in a wave that is not tapped for is offered at the next countdown',()=>{
  const sim=practiceSim(3,{seed}), s=sim.state;
  sim.cmd({type:'skipIntro'}); sim.cmd({type:'callWave'});
  run(sim,3);
  assert.equal(s.phase,'wave');
  earnLevel(sim);
  s.barn.hp=s.barn.maxHp=1e6;   // an idle board must not lose before the wave ends
  for (let i=0;i<60*300 && s.phase==='wave';i++) sim.step(DT);
  assert.equal(s.phase,'perk');
  assert.equal(s.suspended.phase,'countdown');
  assert.ok(sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0}).ok);
  assert.equal(s.phase,'countdown');
});

test('the bot never asks: its run is the same with and without the command in the table',()=>{
  // The bot's own run (it takes cards at quiet phases only) must not move: two bots on one seed agree to the last animal.
  const playBot=()=>{
    const sim=practiceSim(8,{seed:3}), bot=createBot(sim,{skill:'normal'});
    let asked=0; const cmd=sim.cmd.bind(sim); sim.cmd=c=>{ if (c.type==='openPerks') asked++; return cmd(c); };
    for (let i=0;i<60*60;i++) { bot.tick(DT); sim.step(DT); }
    return [digest(sim),asked];
  };
  const [x,asked]=playBot(), [y]=playBot();
  assert.equal(asked,0);
  assert.equal(x,y);
});

test('the offer opened mid-wave is remembered: a reload keeps the same hand, the pick, the card and the acorns of a card that pays',()=>{
  const sim=midWave(), s=sim.state;
  earnLevel(sim);
  const saveBefore=sim.save().checkpoints.wave.perks;
  assert.equal(saveBefore.pending,1,'the waiting card is already in the saved wave');
  assert.equal(saveBefore.offer,undefined);
  sim.cmd({type:'openPerks'});
  const hand=s.perks.offer;
  // A reload while the sheet is up: a 3.1.9-shaped save (no new field) loads, the wave replays from its countdown, and the card still
  // waits with the same hand (the saved offer id and cards), which the next tap or quiet phase shows again.
  const saved=sim.save();
  assert.deepEqual(Object.keys(saved.checkpoints.wave.perks).sort(),['earnedLevel','nextBoundary','offer','owned','pending','rerolls'].sort());
  assert.deepEqual(saved.checkpoints.wave.perks.offer,{id:hand.id,cards:hand.cards.map(c=>c.id)});
  const back=createSim({save:JSON.parse(JSON.stringify(saved))}), b=back.state;
  assert.equal(b.perks.pending,1); assert.equal(b.perks.offer,null);
  assert.equal(b.phase,'countdown');
  assert.deepEqual(back.cmd({type:'openPerks'}),{ok:false,reason:'phase'},'the replayed countdown is not a wave');
  assert.ok(back.cmd({type:'callWave'}).ok);
  run(back,2);
  assert.equal(b.phase,'wave');
  assert.deepEqual(back.cmd({type:'openPerks'}),{ok:true});
  assert.deepEqual(b.perks.offer,hand,'the same hand, the same id');
  // Pick from the reloaded sheet, save again, reload again: the card is kept and not offered twice.
  const id=hand.cards[0].id;
  assert.ok(back.cmd({type:'pickPerk',offerId:hand.id,index:0}).ok);
  assert.equal(b.phase,'wave');
  assert.ok(b.perks.owned.some(o=>o.id===id)); assert.equal(b.perks.pending,0);
  const again=createSim({save:JSON.parse(JSON.stringify(back.save()))});
  assert.ok(again.state.perks.owned.some(o=>o.id===id)); assert.equal(again.state.perks.pending,0); assert.equal(again.state.perks.offer,null);
  // The live game picks the same card in the wave and its saved wave holds the pick too (a retry or a reload keeps it).
  assert.ok(sim.cmd({type:'pickPerk',offerId:hand.id,index:0}).ok);
  assert.equal(s.phase,'wave');
  const cp=sim.save().checkpoints.wave;
  assert.equal(cp.perks.pending,0); assert.equal(cp.perks.offer,undefined);
  assert.ok(cp.perks.owned.some(o=>o.id===id));
  assert.ok(cp.stats.picks.includes(id));
  const loaded=createSim({save:JSON.parse(JSON.stringify(sim.save()))});
  assert.ok(loaded.state.perks.owned.some(o=>o.id===id));
  assert.equal(loaded.state.perks.pending,0);
  assert.deepEqual(loaded.state.stats.picks,s.stats.picks);
  // Lost in the same wave: the retry keeps the card and does not mint a second one from the replayed xp.
  s.phase='lost'; sim.drainEvents();
  assert.ok(sim.cmd({type:'retry',from:'wave'}).ok);
  assert.ok(s.perks.owned.some(o=>o.id===id)); assert.equal(s.perks.pending,0);
  run(sim,20);
  assert.equal(s.perks.pending,0,'the level watermark holds through the replay');
});

test('an acorn-bag pick in a wave is paid once and the wave\'s saved wallet holds it',()=>{
  const sim=midWave(), s=sim.state;
  earnLevel(sim);
  sim.cmd({type:'openPerks'});
  // Make the first card an acorn bag the way a late offer may hold one, then take it.
  s.perks.offer.cards[0]={...s.perks.offer.cards[0],id:'acornBag',name:'도토리 주머니',desc:'',rarity:'common',owned:0,max:99};
  const cpBefore=sim.save().checkpoints.wave.money, money=s.money;
  assert.ok(sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0}).ok);
  const gain=s.money-money;
  assert.ok(gain>0);
  assert.equal(sim.save().checkpoints.wave.money,cpBefore+gain,'the retry point holds the bag');
  assert.ok(createSim({save:sim.save()}));
});

test('the waiting-card chip is a button only while a wave runs, and says what the tap does',async()=>{
  const { cardWaitLine } = await import('../src/ui/screens.js');
  const sim=midWave(), s=sim.state;
  assert.equal(cardWaitLine(s),null,'nothing waits');
  earnLevel(sim);
  assert.deepEqual(cardWaitLine(s),{pickable:true,text:'카드 1장 고르기'});
  s.perks.pending=2;
  assert.equal(cardWaitLine(s).text,'카드 2장 고르기');
  for (const phase of ['build','countdown','chapterClear','chapterIntro']) {
    const keep=s.phase; s.phase=phase;
    assert.deepEqual(cardWaitLine(s),{pickable:false,text:'카드 2장 대기'},phase);
    s.phase=keep;
  }
  s.perks.pending=1;
  sim.cmd({type:'openPerks'});
  assert.equal(cardWaitLine(s),null,'the sheet is up: the chip steps aside');
  // The winter supply keeps its own words, and is not a wave-time pick (it is due at the stage opening).
  const late=practiceSim(9,{seed}), l=late.state;
  assert.ok(l.perks.pending>0 && l.wave.latestIndex<0);
  assert.deepEqual(cardWaitLine({...l,phase:'build',perks:{...l.perks,offer:null}}),{pickable:false,text:'겨울 보급 대기'});
});

// ---- 3.2.0 flow: the short landscape tray is a side panel ----
const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
// The last stylesheet block of the short landscape media query that sets the panel's measures.
const panelBlock=css.slice(css.indexOf('3.2.0 flow: on a short landscape screen'));
const clamp=(lo,v,hi)=>Math.max(lo,Math.min(hi,v));
// The sizes the owner's phones and the checks use, with the skill pad as measured in the browser (its left edge from the right edge).
const screens=[[740,360,138],[667,375,138],[568,320,118],[844,390,138],[932,430,138]];
// What the stylesheet gives the panel: --side-w, --side-top (the clamp and the two tops are read from the CSS itself).
function panelOf(w,h) {
  const [lo,vw,hi]=panelBlock.match(/--side-w:clamp\((\d+)px,(\d+)vw,(\d+)px\)/).slice(1).map(Number);
  const narrow=panelBlock.match(/max-width:600px\) \{\s*#ui \{--side-w:(\d+)px;--side-top:(\d+)px/);
  const top=w<=600 ? Number(narrow[2]) : Number(panelBlock.match(/--side-top:(\d+)px/)[1]);
  const width=w<=600 ? Number(narrow[1]) : clamp(lo,w*vw/100,hi);
  const gap=panelBlock.match(/- var\(--side-top\) - (\d+)px\)/)[1]*1, foot=7;
  return {width,top,height:h-top-gap-foot+7,right:5+width,bottom:h-7};
}

test('the short landscape tray is a left side panel that leaves most of the field, the hero and the skill pad clear',()=>{
  assert.match(panelBlock,/@media \(max-height:500px\) and \(orientation:landscape\) \{/);
  assert.match(panelBlock,/\.ag-tray \{[^}]*left:0;[^}]*width:var\(--side-w\)/);
  assert.match(panelBlock,/\.ag-tray\.open \{transform:none;\}/);
  for (const [w,h,pad] of screens) {
    const p=panelOf(w,h);
    assert.ok(p.width/w<=0.45,w+'x'+h+': the panel is at most 45% of the width ('+p.width+')');
    assert.ok(p.width*p.height/(w*h)<=0.36,w+'x'+h+': it covers at most a third of the screen ('+Math.round(p.width*p.height/(w*h)*100)+'%)');
    assert.ok(w-p.right>=w*0.5,w+'x'+h+': at least half the width is field');
    assert.ok(p.top>=57,'it starts below the wallet');
    // The hero: his place with the camera's carry is the middle of the free ground, 80 px or more from both the panel and the pad.
    const padLeft=w-5-pad, shift=trayShift(p.right,padLeft,w), hero=w/2+shift;
    assert.ok(hero-p.right>=80,w+'x'+h+': hero '+hero+' is '+(hero-p.right)+' px from the panel');
    assert.ok(padLeft-hero>=80,w+'x'+h+': and '+(padLeft-hero)+' px from the skill pad');
    // Without the carry he stays at the middle, as before: the panel never reaches him.
    assert.ok(w/2-p.right>=40,w+'x'+h+': even uncarried the panel leaves '+(w/2-p.right)+' px beside him');
  }
  assert.equal(trayShift(0,100,740),0,'no panel, no carry');
});

test('the tray panel lays its views out in one scrolling column with the buttons at its foot',()=>{
  // Build cards are rows, not a horizontal strip that a vertical drag cannot scroll; every touch surface in the panel pans vertically.
  assert.match(panelBlock,/\.ag-build-list \{[^}]*flex-direction:column;[^}]*touch-action:pan-y/);
  assert.match(panelBlock,/#ui \.ag-build-card \{[^}]*touch-action:pan-y/);
  assert.doesNotMatch(panelBlock,/pan-x/);
  assert.match(panelBlock,/\.ag-tray-body[^{]*\{flex:1 1 auto;min-height:0;max-height:none;\}/);
  assert.match(panelBlock,/\.ag-branches \{flex-direction:column;\}/);
  assert.match(panelBlock,/\.ag-tower-actions \{display:grid;grid-template-columns:1fr 1fr;/);
  // The summary's upgrade block spans the panel (a third grid column does not exist in it).
  assert.match(panelBlock,/\.ag-tower-summary > \.ag-upgrade \{grid-column:1\/-1;/);
  // The sticky action rule of the short landscape block still pins them (not over a branch choice).
  assert.match(css,/\.ag-tray-body:not\(\.ag-has-branches\) > \.ag-tower-actions \{position:sticky;bottom:0;/);
  // The forecast band steps right of the panel while it is open (the UI flags the band ag-tray-up).
  assert.match(panelBlock,/\.ag-band\.ag-tray-up \{left:calc\(var\(--safe-l\) \+ 5px \+ var\(--side-w\) \+ 8px\);\}/);
});

test('the camera carries the hero toward the free ground while the panel is open, and only then',()=>{
  const cam=new CameraFollow(MAP,routes(MAP));
  cam.resize(740,360);
  const [hx,hz]=MAP.heroStart;
  const state={hero:{x:hx,z:hz,moving:false,speed:0,casting:false},enemies:[],chapter:8,mode:'story',phase:'wave',bosses:[],barn:MAP.barn};
  const feel={level:0,x:0,z:0,roll:0};
  const settle=(seconds=3)=>{ for (let t=0;t<seconds;t+=0.05) cam.update(state,0.05,feel); return cam.project(hx,0,hz).x; };
  const middle=settle();
  assert.ok(Math.abs(middle-370)<2,'the hero is at the middle: '+middle);
  cam.sideShift=58;
  const carried=settle();
  assert.ok(Math.abs(carried-(370+58))<2,'carried 58 px to the right: '+carried);
  // The carry eases in rather than jumping.
  cam.sideShift=0; settle();
  cam.sideShift=58; cam.update(state,0.05,feel);
  assert.ok(cam.project(hx,0,hz).x<370+58-8,'the first frame has not arrived');
  settle(); cam.sideShift=0;
  assert.ok(Math.abs(settle()-370)<2,'and the hero comes back when the panel closes');
  // The overview and the victory frame place the picture themselves: no carry.
  cam.sideShift=58; cam.overview=true;
  const before=settle(); cam.sideShift=0; const after=settle();
  assert.ok(Math.abs(before-after)<1,'the overview ignores the carry');
});
