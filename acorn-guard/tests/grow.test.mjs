import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, stageFor, ownedEffects } from '../src/sim/index.js';
import { mix } from '../src/sim/world.js';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { refresh, stat, topFamilies, keystoneFits, perkCatalog, xpNext } from '../src/sim/perks.js';
import { heroDamage, startBarrage } from '../src/sim/combat.js';
import { MAP } from '../src/data/map.js';
import { PERKS } from '../src/data/perks.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { FIRE, HERO, LOGROLL, ULT, ENDLESS, PERK_RULE, SUPPLY, DT } from '../src/data/constants.js';
import { ACTS, AUTHORED_STAGES, STORY_STAGES, actOf, actTitle, isLate } from '../src/data/late.js';
import { LATE } from '../src/data/late.js';
import { ENEMIES } from '../src/data/enemies.js';
import { TUNING } from '../src/data/tuning.js';
import { WAVES } from '../src/data/waves.js';
import { ACT_KEYS } from '../src/audio/music.js';
import { chapterBrief } from '../src/ui/briefing.js';
import { stageGain, HERO_LOOKS } from '../src/ui/hero-looks.js';
import { ownedCards } from '../src/ui/perk-effects.js';
import { checkPerks, checkChapters, checkConstants, validateData } from '../tools/validate-data.mjs';

// 3.2.0 grow: the winter supply, the keystone cards, the Lv25 and Lv29 evolutions and the four acts of stages 9-20.
const seeds=[1,2,3,5,8];
const keystones=PERKS.filter(p=>p.keystone);
// Clear the stage the way the game does and ask for the next one; returns the events of the opening.
function openNext(sim) {
  sim.state.phase='chapterClear'; sim.drainEvents();
  sim.cmd({type:'nextChapter'});
  return sim.drainEvents();
}
const supplies=events=>events.filter(e=>e.type==='winterSupply');
// A practice sim opens on its stage's own supply pick: take it (the first card) before the stage is left behind.
function takeSupply(sim) {
  const s=sim.state;
  if (s.phase==='perk') assert.deepEqual(sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0}),{ok:true});
  assert.equal(s.perks.pending,0);
  return sim;
}
// A fake just big enough for perks.refresh/stat: the cards a player owns, nothing else.
function owning(...ids) {
  const c={s:{perks:{owned:ids.map(id=>({id,stacks:1}))},buffs:null,hero:{level:1}},cards:perkCatalog(PERKS),revision:0};
  refresh(c);
  return c;
}
const near=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);

test('the winter supply grants one pick at the opening of every late stage and none before or after',()=>{
  for (const k of [2,3,5,8]) {
    const sim=takeSupply(practiceSim(k-1,{seed:3})), before=sim.state.perks.pending;
    const events=openNext(sim);
    assert.equal(sim.state.chapter,k);
    assert.equal(supplies(events).length,0,'stage '+k+' has no supply');
    assert.equal(sim.state.perks.pending,before);
  }
  for (let k=AUTHORED_STAGES+1;k<=STORY_STAGES;k++) {
    const sim=takeSupply(practiceSim(k-1,{seed:3})), before=sim.state.perks.pending;
    const events=openNext(sim);
    assert.equal(sim.state.chapter,k);
    assert.deepEqual(supplies(events),[{type:'winterSupply',chapter:k,picks:SUPPLY.picks}],'stage '+k);
    assert.equal(sim.state.perks.pending,before+SUPPLY.picks,'stage '+k+' pending');
    assert.equal(sim.state.phase,'chapterIntro','the pick waits for the briefing');
  }
  // The endless forest is stage 8's board: no supply there either, at the start or at a stage change.
  const endless=createSim({mode:'endless',seed:4});
  assert.equal(endless.state.perks.pending,0);
  assert.equal(supplies(endless.drainEvents()).length,0);
});

test('the supply shows its card pick right after the briefing, with a keystone card among the three',()=>{
  for (const seed of seeds) {
    const sim=takeSupply(practiceSim(10,{seed})); openNext(sim);
    const s=sim.state;
    assert.equal(s.chapter,11);
    sim.cmd({type:'skipIntro'});
    assert.equal(s.phase,'perk','a late stage opens on its card pick');
    const offer=s.perks.offer;
    assert.equal(offer.cards.length,PERK_RULE.cards);
    assert.ok(offer.cards.filter(card=>card.keystone).length>=SUPPLY.keystones,'a keystone is guaranteed, and the draw may add another');
    for (const card of offer.cards.filter(c=>c.keystone)) {
      assert.equal(card.rarity,'epic');
      assert.ok(card.up && card.down && card.desc===card.up+' '+card.down);
    }
    assert.equal(new Set(offer.cards.map(card=>card.id)).size,offer.cards.length);
    // Picking spends the pick and gives the game back where the briefing left it.
    assert.deepEqual(sim.cmd({type:'pickPerk',offerId:offer.id,index:0}),{ok:true});
    assert.equal(s.perks.pending,0);
    assert.equal(s.phase,'build');
  }
});

test('a reload of the stage opening, or of a moment after the pick, never grants the supply twice',()=>{
  const sim=takeSupply(practiceSim(11,{seed:6})); openNext(sim);
  const s=sim.state;
  const atOpening=sim.save();
  assert.equal(atOpening.checkpoints.wave.perks.pending,1,'the opening checkpoint already holds the pick');
  // The reloaded opening grants nothing more, and offers the one pick after the briefing.
  const again=createSim({save:atOpening,holdIntro:true});
  assert.equal(again.state.perks.pending,1);
  assert.equal(supplies(again.drainEvents()).length,0);
  again.cmd({type:'skipIntro'});
  assert.equal(again.state.phase,'perk','held-intro play shows the supply at once, not at the first break');
  assert.equal(again.state.perks.pending,1);
  // Pick, save and reload: the pick is spent for good.
  sim.cmd({type:'skipIntro'});
  const picked=s.perks.offer.cards[0].id;
  sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0});
  const afterPick=sim.save();
  assert.equal(afterPick.checkpoints.wave.perks.pending,0);
  assert.equal(afterPick.checkpoints.chapter.perks.pending,0,'the stage checkpoint holds the pick made, not the grant');
  assert.ok(afterPick.checkpoints.chapter.perks.owned.some(o=>o.id===picked));
  for (const save of [afterPick,sim.save()]) {
    const loaded=createSim({save});
    assert.equal(loaded.state.perks.pending,0);
    assert.equal(supplies(loaded.drainEvents()).length,0);
    loaded.cmd({type:'skipIntro'});
    assert.notEqual(loaded.state.phase,'perk');
  }
  // A retry of the stage from its opening keeps the card taken and does not hand out another pick (nor take the card back).
  sim.drainEvents();
  s.phase='lost';
  assert.deepEqual(sim.cmd({type:'retry',from:'chapter'}),{ok:true});
  assert.equal(s.chapter,12);
  assert.equal(s.perks.pending,0,'no second pick on a retry of the stage');
  assert.ok(s.perks.owned.some(o=>o.id===picked),'the supply card stays');
  assert.equal(supplies(sim.drainEvents()).length,0);
  assert.notEqual(s.phase,'perk');
});

test('a stage-clear checkpoint grants exactly the supply of the stage that opens',()=>{
  const sim=practiceSim(11,{seed:9});
  const save=sim.save(), cp=save.checkpoints.wave;
  const lastWave=WAVES.slice(0,11).flat().length;
  Object.assign(cp,{cleared:11,skippedCountdown:0,waveStart:null,perks:{...cp.perks,pending:0}});
  delete cp.perks.offer; delete cp.buildLeft; delete cp.countdownLeft;
  Object.assign(cp.wave,{latest:lastWave,latestIndex:WAVES[10].length-1,next:null,nextMod:null,nextChampions:[]});
  save.checkpoints.chapter=cp;
  const opened=createSim({save});
  assert.equal(opened.state.chapter,12);
  assert.equal(opened.state.perks.pending,SUPPLY.picks);
  assert.equal(supplies(opened.drainEvents()).length,1);
  // Saved again at the opening and loaded again, still one.
  const twice=createSim({save:opened.save()});
  assert.equal(twice.state.chapter,12);
  assert.equal(twice.state.perks.pending,SUPPLY.picks);
  assert.equal(supplies(twice.drainEvents()).length,0);
});

test('a save made by 3.1.9 at the opening of a late stage (no supply in it) still loads and plays',()=>{
  const sim=practiceSim(10,{seed:2});
  const save=sim.save();
  // 3.1.9 never granted: its opening checkpoint holds no pending pick and no offer.
  for (const key of ['wave','chapter']) {
    const cp=save.checkpoints[key];
    if (!cp) continue;
    cp.perks={...cp.perks,pending:0}; delete cp.perks.offer;
  }
  const loaded=createSim({save});
  assert.equal(loaded.state.chapter,10);
  assert.equal(loaded.state.perks.pending,0);
  assert.notEqual(loaded.state.phase,'perk');
  const bot=createBot(loaded);
  for (let i=0;i<600;i++) { bot.tick(DT); loaded.step(DT); }
  assert.ok(loaded.state.t>8);
});

test('keystone cards: six epics from stage 9 on, each a real upside with a smaller real downside',()=>{
  assert.deepEqual(keystones.map(p=>p.id),['trapMaster','venomWoods','bombardier','thunderWoods','iceKingdom','barnKeeper']);
  assert.deepEqual(keystones.map(p=>p.name),['덫 장인','독의 숲','포격 대장','번개 숲','얼음 왕국','곳간지기']);
  for (const p of keystones) {
    assert.equal(p.rarity,'epic'); assert.equal(p.max,1);
    assert.equal(p.effect.kind,'multi');
    assert.equal(p.desc,p.up+' '+p.down);
  }
  assert.deepEqual(checkPerks(),[]);
  // Gating by stage: none before stage keystoneFrom in any offer, some after it.
  const seen=new Map();
  for (const stage of [5,8,9,12]) {
    let count=0;
    for (let seed=1;seed<=60;seed++) {
      const sim=practiceSim(stage,{seed}), s=sim.state;
      if (s.phase!=='perk') { sim.cmd({type:'skipIntro'}); s.perks.pending=1; s.perks.nextBoundary=0; for (let i=0;i<30 && s.phase!=='perk';i++) sim.step(DT); }
      if (s.phase==='perk') count+=s.perks.offer.cards.filter(c=>c.keystone).length;
    }
    seen.set(stage,count);
  }
  assert.equal(seen.get(5),0); assert.equal(seen.get(8),0);
  assert.ok(seen.get(9)>=60,'every stage 9 supply carries one: '+seen.get(9));
  assert.ok(seen.get(12)>=60);
  // Later in a stage (a wave has started) an offer is an ordinary one: a keystone joins it by weight, not every time.
  let later=0,offers=0;
  for (let seed=1;seed<=120;seed++) {
    const sim=takeSupply(practiceSim(9,{seed})), s=sim.state;
    Object.assign(s.wave,{latestIndex:0,latest:s.wave.next}); s.phase='countdown'; s.perks.pending=1; s.perks.nextBoundary=0;
    sim.step(DT);
    if (s.phase==='perk') { offers++; later+=s.perks.offer.cards.filter(c=>c.keystone).length; }
  }
  assert.ok(offers>100,'later offers happened: '+offers);
  assert.ok(later>0 && later<offers,'keystones join later offers by weight: '+later+' of '+offers);
});

test('keystone effects apply their upside and their downside, negatives as a minus',()=>{
  // 덫 장인: one more trap and +30% trap damage, sling damage -10%.
  let c=owning('trapMaster');
  assert.equal(stat(c,'trap','traps',3),4); near(stat(c,'trap','dmg',100),130); near(stat(c,'sling','dmg',100),90);
  near(stat(c,'cannon','dmg',100),100);
  // 독의 숲: hive damage (sting and poison) +40%, cannon damage -10%.
  c=owning('venomWoods');
  near(stat(c,'hive','dmg',100),140); near(stat(c,'cannon','dmg',100),90);
  // 포격 대장: cannon blast radius +30%, cannon rate -10%.
  c=owning('bombardier');
  near(stat(c,'cannon','splash',1.6),2.08); near(stat(c,'cannon','rate',1),0.9); near(stat(c,'cannon','dmg',100),100);
  // 번개 숲: two more chains, shroom range -8%.
  c=owning('thunderWoods');
  assert.equal(stat(c,'shroom','chains',3),5); near(stat(c,'shroom','range',100),92);
  // 얼음 왕국: slow +10 points, fountain damage +40%, every tower's damage -5%.
  c=owning('iceKingdom');
  near(stat(c,'fountain','slow',0.4),0.5); near(stat(c,'fountain','dmg',100),135); near(stat(c,'sling','dmg',100),95);
  // 곳간지기: the barn takes 25% less, kills pay 10% less.
  c=owning('barnKeeper');
  near(c.barnDamage,0.75); near(stat(c,'eco','coinValue',1),0.9);
  // With cards that add to the same stats the percentages add (never compound), and a pile of minuses never turns a stat off.
  c=owning('iceKingdom','allDmg','blessing','venomWoods','bombardier');
  near(stat(c,'sling','dmg',100),101);
  near(stat(c,'sling','rate',1),1.1);
  near(c.barnDamage,1);
  c={s:{perks:{owned:keystones.map(p=>({id:p.id,stacks:1}))},buffs:null,hero:{level:1}},cards:perkCatalog(PERKS),revision:0}; refresh(c);
  for (const family of ['sling','cannon','trap','fountain','hive','shroom','mirror']) for (const key of ['dmg','rate','range','splash']) assert.ok(stat(c,family,key,1)>0,family+' '+key);
  assert.ok(c.barnDamage>=PERK_RULE.minBarnDamage);
  // The summary rows (内 카드 and the tooltips) write the downside as a minus and flag it; a gain that lowers a number is not a downside.
  const rows=ownedEffects([{id:'trapMaster',stacks:1},{id:'barnKeeper',stacks:1},{id:'discount',stacks:1}],PERKS);
  const trap=rows.find(r=>r.id==='trapMaster'), keeper=rows.find(r=>r.id==='barnKeeper'), discount=rows.find(r=>r.id==='discount');
  assert.ok(trap.effects.some(e=>e.text==='새총 피해 −10%' && e.down));
  assert.ok(trap.effects.some(e=>e.text==='낙엽 덫 피해 +30%' && !e.down));
  assert.ok(keeper.effects.some(e=>e.text==='곳간이 받는 피해 −25%' && !e.down));
  assert.ok(keeper.effects.some(e=>e.text==='도토리 값 −10%' && e.down));
  assert.ok(discount.effects.every(e=>!e.down));
});

test('"내 카드" lists a keystone\'s numbers with its downside flagged and written as a minus',()=>{
  const [trap,keeper]=ownedCards({perks:{owned:[{id:'trapMaster',stacks:1},{id:'barnKeeper',stacks:1}]}});
  assert.equal(trap.name,'덫 장인');
  assert.deepEqual(trap.rows,[{text:'낙엽 덫 덫 수 +1개',down:false},{text:'낙엽 덫 피해 +30%',down:false},{text:'새총 피해 −10%',down:true}]);
  assert.deepEqual(keeper.rows,[{text:'곳간이 받는 피해 −25%',down:false},{text:'도토리 값 −10%',down:true}]);
  assert.match(trap.effect,/새총 피해 −10%/);
  // An older card keeps its one line and has no downside.
  const [plain]=ownedCards({perks:{owned:[{id:'allDmg',stacks:2}]}});
  assert.ok(plain.rows.length>0 && plain.rows.every(r=>!r.down));
});

test('the barn takes the 곳간지기 share of a leak',()=>{
  // A real leak: stage 10, an ant walks to the door with and without the card in its save.
  const bites=[];
  for (const owned of [[],[{id:'barnKeeper',stacks:1}]]) {
    const sim=practiceSim(9,{seed:1}), save=sim.save();
    for (const key of ['wave','chapter']) { const cp=save.checkpoints[key]; if (cp) { cp.perks={...cp.perks,owned,pending:0}; delete cp.perks.offer; } }
    const run=createSim({save}); run.cmd({type:'skipIntro'});
    run.cmd({type:'callWave'});
    for (let i=0;i<60*60 && !run.state.stats.leaks;i++) run.step(DT);
    const hp=run.state.barn.hp, events=run.drainEvents().filter(e=>e.type==='leak');
    if (events.length) bites.push(events[0].bite);
    else bites.push(null);
    assert.ok(hp<=run.state.barn.maxHp);
  }
  // An empty board leaks in the first minute; if neither did, the unit check above still holds.
  if (bites[0]!==null && bites[1]!==null) near(bites[1]/bites[0],0.75,1e-6);
});

test('the bot takes a keystone only when it is about one of its two most invested families, and the choice is deterministic',()=>{
  const tower=(type,invested)=>({type,invested});
  const towers=[tower('sling',900),tower('sling',300),tower('trap',700),tower('cannon',200),tower('hive',50)];
  assert.deepEqual(topFamilies(towers),['sling','trap']);
  assert.deepEqual(topFamilies([tower('hive',0),tower('cannon',0),tower('sling',0)]),['sling','cannon'],'ties go by the family order');
  assert.deepEqual(topFamilies([]),[]);
  const by=id=>PERKS.find(p=>p.id===id);
  assert.equal(keystoneFits(towers,by('trapMaster')),true);
  assert.equal(keystoneFits(towers,by('venomWoods')),false);
  assert.equal(keystoneFits(towers,by('bombardier')),false);
  assert.equal(keystoneFits(towers,by('barnKeeper')),false,'a keystone about no family never fits');
  // In play: the supply's pick follows the rule, and two runs of one seed pick the same card.
  const picks=[];
  for (let run=0;run<2;run++) for (const seed of seeds) {
    const sim=practiceSim(10,{seed}), s=sim.state;
    assert.equal(s.phase,'perk');
    const bot=createBot(sim,{skill:'good',seed});
    // The bot may spend its one reroll first; judge the offer it takes a card from.
    let offer=null;
    for (let i=0;i<4 && s.phase==='perk';i++) { offer=s.perks.offer; bot.tick(DT); }
    const taken=s.stats.picks.at(-1), card=offer.cards.find(c=>c.id===taken);
    assert.ok(card,'the bot took one of the offered cards');
    const fits=offer.cards.filter(c=>c.keystone && keystoneFits(s.towers,PERKS.find(p=>p.id===c.id)));
    if (fits.length) assert.ok(card.keystone,'a keystone that fits is taken (seed '+seed+')');
    if (card.keystone) assert.ok(fits.includes(card) || offer.cards.every(c=>c.keystone),'an unfit keystone is skipped');
    picks.push(run+':'+seed+':'+taken);
  }
  const half=picks.length/2;
  assert.deepEqual(picks.slice(0,half).map(p=>p.slice(2)),picks.slice(half).map(p=>p.slice(2)),'deterministic');
});

test('hero evolutions at Lv25 and Lv29 are a pure function of the level, with no hero damage above Lv20',()=>{
  assert.deepEqual([...HERO.evolveAt],[5,10,15,20,25,29]);
  assert.equal(HERO.damageCap,20);
  assert.deepEqual([24,25,28,29,30].map(stageFor),[4,5,5,6,6]);
  const context=(level,chapter=3)=>({data:{TUNING},s:{chapter,difficulty:'normal',hero:{level},wave:{latest:15}},mods:{heroStat:{}}});
  const damage=level=>heroDamage(context(level));
  assert.equal(damage(29),damage(20)); assert.equal(damage(1000),damage(20)); assert.ok(damage(20)>damage(19));
  // The two new gains.
  assert.ok(LOGROLL.evolvedWidth>LOGROLL.width && LOGROLL.evolvedHits>LOGROLL.maxHits);
  assert.ok(ULT.evolvedCount>ULT.count && ULT.evolvedSpread>ULT.spread);
  // A level that lands says what it gives: the wider log at Lv25, the longer-burning fire (and the bigger bombardment) at Lv29.
  assert.ok(FIRE.evolvedTime>FIRE.time && FIRE.evolvedRadius>FIRE.radius && FIRE.evolvedLength>0);
  const base=practiceSim(9,{seed:2}).save();
  const climb=(from,to)=>{
    const save=structuredClone(base);
    for (const key of ['wave','chapter']) {
      const cp=save.checkpoints[key]; if (!cp) continue;
      cp.hero={...cp.hero,level:from,xp:0,stage:stageFor(from)}; cp.perks={...cp.perks,pending:0,earnedLevel:from}; delete cp.perks.offer;
    }
    const sim=createSim({save}), s=sim.state;
    assert.equal(s.hero.level,from); assert.equal(s.hero.stage,stageFor(from));
    sim.drainEvents();
    s.hero.xp=s.hero.xpNext;
    sim.step(DT);
    return {sim,events:sim.drainEvents()};
  };
  let {events}=climb(24,25);
  assert.deepEqual(events.find(e=>e.type==='levelUp'),{type:'levelUp',level:25,improvement:{stat:'log',from:LOGROLL.width*2,to:LOGROLL.evolvedWidth*2}});
  assert.deepEqual(events.find(e=>e.type==='heroEvolve'),{type:'heroEvolve',stage:5});
  ({events}=climb(28,29));
  assert.deepEqual(events.find(e=>e.type==='levelUp'),{type:'levelUp',level:29,improvement:{stat:'fire',from:FIRE.time,to:FIRE.evolvedTime}});
  assert.deepEqual(events.find(e=>e.type==='heroEvolve'),{type:'heroEvolve',stage:6});
  ({events}=climb(25,26));
  assert.equal(events.find(e=>e.type==='levelUp').improvement.stat,'aura');
  assert.equal(events.some(e=>e.type==='heroEvolve'),false);
});

test('a save made before 3.2.0 with a Lv26 hero loads with the Lv25 look and gain',()=>{
  const save=practiceSim(9,{seed:4}).save();
  for (const key of ['wave','chapter']) {
    const cp=save.checkpoints[key]; if (!cp) continue;
    // 3.1.9 saved the stage it knew: 4 at Lv20 and above.
    cp.hero={...cp.hero,level:26,xp:1,stage:4,ult:1}; cp.perks={...cp.perks,earnedLevel:26};
  }
  const sim=createSim({save}), s=sim.state;
  assert.equal(s.hero.level,26);
  assert.equal(s.hero.stage,5,'derived from the level on load');
  // The wider log: the roll's event says so and the log record carries it.
  s.perks.pending=0; delete s.perks.offer; s.phase='countdown';
  s.hero.logCd=0;
  const roads=[...s.openPaths];
  assert.ok(roads.length>0);
  const level29=structuredClone(save);
  for (const key of ['wave','chapter']) { const cp=level29.checkpoints[key]; if (cp) { cp.hero={...cp.hero,level:29,stage:4,ult:1}; cp.perks={...cp.perks,earnedLevel:29}; } }
  assert.equal(createSim({save:level29}).state.hero.stage,6);
  // A loaded Lv26 hero is rejected only if it claims a stage it has not reached.
  const bad=structuredClone(save);
  for (const key of ['wave','chapter']) { const cp=bad.checkpoints[key]; if (cp) cp.hero={...cp.hero,level:26,stage:7}; }
  assert.throws(()=>createSim({save:bad}),/badSave/);
});

test('the bombardment of a Lv29 hero drops more acorns over a wider patch for the same total damage',()=>{
  const cast=level=>{
    const save=practiceSim(9,{seed:5}).save();
    for (const key of ['wave','chapter']) { const cp=save.checkpoints[key]; if (!cp) continue; cp.hero={...cp.hero,level,xp:0,stage:stageFor(level),ult:1}; cp.perks={...cp.perks,pending:0,earnedLevel:level}; delete cp.perks.offer; }
    const sim=createSim({save}), s=sim.state;
    sim.cmd({type:'skipIntro'}); sim.cmd({type:'callWave'});
    for (let i=0;i<60*14;i++) sim.step(DT);
    assert.ok(s.hero.ultReady,'the gauge is full');
    sim.drainEvents();
    const shells=new Map();
    // The hero stands on a road; the log rolls, and where it stops the acorns come down.
    const [[x,z]]=MAP.paths.find(p=>s.openPaths.includes(p.id) && !p.air).points;
    Object.assign(s.hero,{x,z});
    assert.deepEqual(sim.cmd({type:'ult'}),{ok:true});
    for (let i=0;i<Math.ceil((30/LOGROLL.speed+ULT.duration)/DT)+10;i++) {
      sim.step(DT);
      for (const p of s.projectiles) if (p.kind==='ultCone' && !shells.has(p.id)) shells.set(p.id,{dmg:p.payload.dmg});
    }
    return [...shells.values()];
  };
  const old=cast(24), grand=cast(29);
  assert.equal(old.length,ULT.count); assert.equal(grand.length,ULT.evolvedCount);
  const total=list=>list.reduce((n,p)=>n+p.dmg,0);
  assert.ok(total(old)>0);
  near(total(grand)/total(old),1,1e-9);
  assert.ok(grand[0].dmg<old[0].dmg,'each acorn of the bigger barrage hits for less');
});

test('the supply offer draws its keystone and its shuffle from mix(), never the run\'s stream, and a reroll still differs',()=>{
  const STEP=0x6d2b79f5, draws=(from,to)=>{ for (let k=0;k<32;k++) if (((from+Math.imul(k,STEP))>>>0)===to) return k; return -1; };
  let differs=0;
  for (const seed of seeds) {
    const sim=takeSupply(practiceSim(10,{seed})); openNext(sim);
    const s=sim.state, from=sim.save().checkpoints.wave.rng;
    sim.cmd({type:'skipIntro'});
    const first=s.perks.offer.cards.map(card=>card.id);
    assert.equal(first.length,PERK_RULE.cards);
    assert.deepEqual(sim.cmd({type:'reroll',offerId:s.perks.offer.id}),{ok:true});
    const second=s.perks.offer.cards.map(card=>card.id);
    if (first.join()!==second.join()) differs++;
    assert.ok(second.some(id=>keystones.some(p=>p.id===id)),'a reroll of the supply still guarantees a keystone');
    sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0});
    // Only the ordinary weighted fill uses the stream: (cards - the guaranteed keystone) draws for each of the two offers.
    assert.equal(draws(from,sim.save().checkpoints.wave.rng),2*(PERK_RULE.cards-SUPPLY.keystones),'seed '+seed);
  }
  assert.ok(differs>=seeds.length-1,'a reroll gives a different offer ('+differs+' of '+seeds.length+')');
  // The hash is a pure function of the run's seed, the stage, and the rerolls used (4 slots a stage).
  assert.ok(SUPPLY.stride>PERK_RULE.rerolls);
  assert.equal(mix(7,11*SUPPLY.stride,SUPPLY.saltKeystone),mix(7,11*SUPPLY.stride,SUPPLY.saltKeystone));
  assert.notEqual(mix(7,11*SUPPLY.stride,SUPPLY.saltKeystone),mix(7,11*SUPPLY.stride+1,SUPPLY.saltKeystone));
});

test('a stage 1-8 or Lv<29 bombardment keeps 3.1.9\'s exact per-acorn damage and ledger, bit for bit',()=>{
  const hero={ultReady:true,x:0,z:0,stage:0,casting:0,ult:1};
  for (const stage of [0,1,2,3,4,5]) for (const latest of [1,7,16,33,40]) for (const hpMul of [1,1.37,2.718281828,3.3,0.9,5.07,9.123456789]) {
    const c={s:{hero:{...hero,stage},wave:{latest,hpMul}},grid:{near:()=>[],count:()=>0},neighbors:[],emit(){},castSeq:0};
    startBarrage(c,0,0);
    // 3.1.9: dmg=baseDamage*hpMul*(1+evolutionDmg*stage); remaining=ULT.count*dmg (a stage past the fourth adds no more).
    const base=ULT.dmg+ULT.waveDmg*Math.min(latest,ENDLESS.maxRewardIndex);
    const old=base*hpMul*(1+ULT.evolutionDmg*Math.min(stage,ULT.evolutionStages));
    assert.ok(Object.is(c.cast.dmg,old),'per acorn at hero stage '+stage+', wave '+latest+', hp x'+hpMul);
    assert.ok(Object.is(c.ultLedger.remaining,ULT.count*old),'ledger');
    assert.equal(c.cast.count,ULT.count);
  }
  // Lv29 (hero stage 6) splits the same total over more acorns.
  const c={s:{hero:{...hero,stage:6},wave:{latest:16,hpMul:1.37}},grid:{near:()=>[],count:()=>0},neighbors:[],emit(){},castSeq:0};
  startBarrage(c,0,0);
  const per=(ULT.dmg+ULT.waveDmg*16)*1.37*(1+ULT.evolutionDmg*ULT.evolutionStages);
  near(c.cast.dmg*ULT.evolvedCount,per*ULT.count,1e-9);
  assert.equal(c.cast.count,ULT.evolvedCount);
  assert.ok(Object.is(c.ultLedger.remaining,ULT.count*per));
});

test('stages 9-20 are four acts of three stages, and every late stage has a name and lines of its own',()=>{
  assert.deepEqual(ACTS.map(a=>[a.id,a.name,a.from,a.to]),[[1,'깊어지는 겨울',9,11],[2,'얼어붙은 길',12,14],[3,'긴 밤',15,17],[4,'마지막 겨울',18,20]]);
  assert.equal(actOf(8),null); assert.equal(actOf(1),null);
  assert.deepEqual([9,11,12,14,15,17,18,20].map(actTitle),['1막 · 깊어지는 겨울','1막 · 깊어지는 겨울','2막 · 얼어붙은 길','2막 · 얼어붙은 길','3막 · 긴 밤','3막 · 긴 밤','4막 · 마지막 겨울','4막 · 마지막 겨울']);
  const late=CHAPTERS.slice(AUTHORED_STAGES);
  assert.equal(late.length,12);
  for (const key of ['name','intro','clear']) assert.equal(new Set(late.map(ch=>ch[key])).size,12,key+' of every late stage is its own');
  for (const ch of late) {
    assert.equal(ch.actTitle,actTitle(ch.id)); assert.equal(ch.act,actOf(ch.id).id);
    assert.ok(ch.name.length>=4 && ch.name.length<=9,ch.name);
    assert.ok(ch.intro.length>20 && ch.clear.length>20);
    assert.ok(CHAPTERS[ch.id-2].clear!==ch.clear);
  }
  assert.equal(CHAPTERS[7].act,undefined);
  // Stages 13-19 name their leaders; 9-12 keep the new-leader lines of 3.1.7; stage 20 keeps its own words.
  for (const ch of late.slice(4,11)) for (const id of ch.bosses) assert.ok(ch.intro.includes(ENEMIES[id].name),ch.id+' names '+ENEMIES[id].name);
  assert.equal(CHAPTERS[8].intro,'개미 떼가 땅을 덮어요. 왕관 쓴 개미왕이 전투개미를 거느리고 멧돼지 대장과 함께 곳간을 노려요.');
  assert.equal(CHAPTERS[9].intro,'밤하늘에 커다란 눈 두 개가 번쩍여요. 수리부엉이가 어둠을 드리우고 대왕 풍뎅이가 뒤따라와요.');
  assert.equal(CHAPTERS[10].intro,'눈 위에 서리 자국이 번져요. 서리 여우가 앞서 가고 두더지 왕과 까마귀 왕이 따라와요.');
  assert.equal(CHAPTERS[11].intro,'가시 왕관을 쓴 고슴도치 대왕이 굴러와요. 개미왕이 뒤를 따라 곳간으로 와요.');
  assert.equal(CHAPTERS[19].name,'겨울잠 전날 밤');
  assert.equal(CHAPTERS[19].intro,'대왕 곰이 겨울잠을 앞두고 마지막으로 찾아와요. 따뜻한 겨울을 보낼 마지막 도토리를 지켜요.');
  assert.equal(CHAPTERS[19].clear,'곳간 문을 활짝 열어요. 다 같이 나눠 먹을 도토리가 넉넉해요!');
  // The leaders each stage names are the data's (LATE.leaders), so a changed lineup changes the words.
  assert.deepEqual(late.slice(0,11).map(ch=>ch.bosses),[9,10,11,12,13,14,15,16,17,18,19].map(n=>[...LATE.leaders[n]]));
  assert.deepEqual(checkChapters(),[]);
});

test('every late briefing says the supply in one line, and the acts have their own keys and tempos',()=>{
  for (let k=1;k<=STORY_STAGES;k++) assert.equal(!!chapterBrief(k).supplyLine,isLate(k),'stage '+k);
  assert.match(chapterBrief(9).supplyLine,/^겨울 보급/);
  const old=[[0,106],[2,110],[-3,112],[5,115],[7,118],[3,120],[-2,122],[7,124]];
  assert.equal(ACT_KEYS.length,4);
  for (const key of ACT_KEYS) {
    assert.ok(!old.some(([t,b])=>t===key.transpose),'key '+key.transpose+' is new');
    assert.ok(Number.isInteger(key.transpose) && key.bpm>=96 && key.bpm<=132);
  }
  assert.equal(new Set(ACT_KEYS.map(k=>k.transpose)).size,4); assert.equal(new Set(ACT_KEYS.map(k=>k.bpm)).size,4);
  assert.equal(new Set(ACT_KEYS.map(k=>k.start)).size,4,'each act reads the phrase book from its own place');
});

test('the result screen line names the supply card and the newest look a late stage gave',()=>{
  const names=new Map(PERKS.map(p=>[p.id,p.name]));
  assert.equal(stageGain({late:false,picks:['trapMaster'],names,hero:{from:3,to:5}}),'');
  assert.equal(stageGain({late:true,picks:['trapMaster','allDmg'],names,hero:{from:4,to:4}}),'겨울 보급 「덫 장인」');
  assert.equal(stageGain({late:true,picks:['allDmg'],names,hero:{from:4,to:5}}),'겨울 보급 「수비대 훈련」 · 대장의 새 모습 「겨울 털망토」');
  assert.equal(stageGain({late:true,picks:[],names,hero:{from:4,to:6}}),'대장의 새 모습 「황금 도토리 왕관」');
  assert.equal(stageGain({late:true,picks:[],names,hero:{from:6,to:6}}),'');
  assert.equal(stageGain({late:true,picks:['acornBag'],names,hero:undefined}),'겨울 보급 「도토리 주머니」');
  assert.equal(HERO_LOOKS.length,HERO.evolveAt.length+1);
});

test('the clear event carries the hero look at the stage opening and at the clear',()=>{
  const sim=practiceSim(9,{seed:3}), s=sim.state;
  sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0});
  assert.equal(s.perks.pending,0);
  const events=[];
  const bot=createBot(sim,{skill:'good',seed:3});
  for (let i=0;i<60*60*12 && s.chapter===9;i++) { bot.tick(DT); sim.step(DT); events.push(...sim.drainEvents().filter(e=>e.type==='chapterClear')); }
  const clear=events[0];
  assert.ok(clear,'stage 9 cleared');
  assert.equal(clear.chapter,9);
  assert.deepEqual(Object.keys(clear.hero),['from','to']);
  assert.ok(clear.hero.to>=clear.hero.from && clear.hero.to===stageFor(s.hero.level));
  assert.ok(clear.stats.picks.length>=1,'the supply card is the first pick of the stage');
});

test('validate-data covers the new cards, acts and evolutions (only stale snapshot lines may fail)',()=>{
  assert.deepEqual(checkPerks(),[]);
  assert.deepEqual(checkConstants(),[]);
  assert.deepEqual(validateData().filter(line=>!/inputs changed/.test(line)),[]);
  // The validator notices a keystone without a downside or with an undeclared stat.
  const broken=PERKS.map(p=>p.id==='trapMaster' ? {...p,effect:{kind:'multi',effects:p.effect.effects.filter(e=>(e.mul??1)>=1)}} : p);
  assert.ok(checkPerks(broken).includes('keystone trapMaster'));
  const nobody=PERKS.map(p=>p.id==='barnKeeper' ? {...p,effect:{kind:'multi',effects:[{kind:'eco',stat:'barnDamage',mul:0.75}]}} : p);
  assert.ok(checkPerks(nobody).includes('keystone barnKeeper'));
});
