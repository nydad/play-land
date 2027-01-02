import { runRecord, recordLink, loadSettings, saveSetting, paceOf, PACES, checkAdminPassword } from '../src/ui/share.js';
import { stageNotices, makeWaveHints } from '../src/ui/wave-hints.js';
import { makeNoticeQueue, leaderLines, NOTICE_PRIORITY, TWIST_NOTICE, REPLAY_NOTICE, REPLAY_LINE, GUEST_INTRO_NOTICE, GUEST_RULE_NOTICE, TOAD_RULE_NOTICE } from '../src/ui/notices.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { emitSnow } from '../src/view/weather.js';
import { Feel, FEEL } from '../src/view/feel.js';
import { createScore } from '../src/audio/music.js';
import { hz } from '../src/audio/synth.js';
import { effects } from '../src/audio/effects.js';
import { Numbers } from '../src/view/numbers.js';
import { PRELOAD, SHAPES } from '../src/view/glyphs.js';
import { brotliDecompressSync } from 'node:zlib';
import { createSim } from '../tools/rules4.mjs';
import { practiceSim } from '../tools/rules4.mjs';
import { TOWERS, TOWER_ORDER } from '../src/data/towers.js';
import { SYNERGIES } from '../src/data/synergies.js';
import { makeTray, TARGETS, mirrorAdvice } from '../src/ui/tray.js';
import { recommendedBuild, strongLine } from '../src/ui/counters.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { DT, FEVER, ROAR, SLOT, LAST_STAND, SUPPLY, PERK_RULE, TOAD } from '../src/data/constants.js';
import { ABILITIES } from '../src/data/abilities.js';
import { TILT, TWIST } from '../src/data/omens.js';
import { icon } from '../src/ui/icons.js';
import { LEADER_RULES, TOWER_BOOK, WINTER_BOOK, wardWords, STORY, bearRule, TOAD_TEXT, toadNotice, toadStale, ENEMY_INTRO } from '../src/data/text.js';
import { compact, percent } from '../src/data/units.js';
import { big } from '../src/ui/dom.js';
import { readFileSync } from 'node:fs';
import { PERKS } from '../src/data/perks.js';
import { WAVES } from '../src/data/waves.js';
import { group, terminalForest } from '../src/sim/_fixtures/forest.js';
import { briefCounter, chapterBrief, siteLine, rulesSeen } from '../src/ui/briefing.js';
import { towerWarning, makeBossHud, phaseLines, LEADER_HEAT, LEADER_BEAT_TIME, LEADER_HOLD, leaderHp, fineFill, LEADER_BAR_STEPS, QUICK_AT, QUICK_ROAD, QUICK_RULE, QUICK_BEAT, quickOpen } from '../src/ui/boss-hud.js';
import { feverFill, feverNotice, makeLuckHud, makeSlot, makeBuffChips, slotArt, slotBadge, slotCaption, slotDetail, prizeLine, chipTip, STOPS, HOLD, SHOW, CAPPED_LINE, CAPPED_CAPTION } from '../src/ui/luck.js';
import { perkCopy } from '../src/ui/perk-effects.js';
import { makeScreens, stageProgress, endlessRows } from '../src/ui/screens.js';
import { makeRecordWatch, storedBest, marksOf, markShare, huntBonus, markNotice, quickNotice, leaderMarkNotice, markChip, milestoneNotice, nextMilestone, MILESTONE_EVERY, RECORD_NOTICE, MARK_NOTICE, MARK_RULE_NOTICE, MILESTONE_NOTICE } from '../src/ui/endless.js';
import { ENDLESS_PAY } from '../src/data/endless-pay.js';
import { drawLogAim, LOG_AIM } from '../src/view/log-aim.js';
import { jackpotCue, jackpotFundsPurchase, multiShows, multiBig, MULTI_POP } from '../src/view/reward-cues.js';
import { wayRow, forecastLoad, roadsFit, loadClass, FOLD_LOADS, FOLD_REACH, FOLD_BAR_REACH, BRIEF, MOVED, briefWidth, briefLines } from '../src/ui/forecast.js';
import { firstGlobal, waveCount, preview as wavePreview } from '../src/sim/waves.js';
import { ThrowHold } from '../src/view/hand-feel.js';

// The sheet and screens use plain DOM buttons. Exercise their event handlers without WebGL.
class Element extends EventTarget {
  constructor(tag) {
    super();
    this.tag=tag;
    this.children=[];
    this.hidden=false;
    this.dataset={};
    this.attrs=new Map();
    this.className='';
    this.style={setProperty(name,value) { this[name]=value; }};
    this.classList={
      contains:name=>this.className.split(' ').includes(name),
      add:(...names)=>{ this.className+=' '+names.join(' '); },
      toggle:(name,on)=>{
        this.className=this.className.split(' ').filter(c=>c && c!==name).concat(on?[name]:[]).join(' ');
      },
    };
  }
  get firstChild() { return this.children[0]; }
  get lastChild() { return this.children.at(-1); }
  get childElementCount() { return this.children.length; }
  appendChild(child) { this.append(child); return child; }
  append(...children) {
    for (const child of children) {
      if (typeof child==='object') child.parentElement=this;
      this.children.push(child);
    }
  }
  prepend(...children) { this.children.unshift(...children); }
  replaceChildren(...children) { this.children=[]; this.append(...children); }
  setAttribute(key,value) { this.attrs.set(key,String(value)); }
  getAttribute(key) { return this.attrs.get(key) ?? null; }
  getBoundingClientRect() { return {left:0}; }
  focus() {}
  find(predicate) {
    if (predicate(this)) return this;
    for (const child of this.children) {
      const match=child.find?.(predicate);
      if (match) return match;
    }
  }
  querySelector(selector) {
    return this.find(n=>selector.startsWith('.') ? n.classList.contains(selector.slice(1)) : n.tag===selector);
  }
  remove() { const siblings=this.parentElement?.children; if (siblings?.includes(this)) siblings.splice(siblings.indexOf(this),1); }
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
  cloneNode() { const copy=new Element(this.tag); copy.className=this.className; copy.innerHTML=this.innerHTML; return copy; }
}
function setupDom(t) {
  globalThis.document={createElement:tag=>new Element(tag)};
  globalThis.location={hash:''};
  t.after(()=>{ delete globalThis.document; delete globalThis.location; });
}
function child(parent,tag,cls) {
  const node=new Element(tag);
  node.className=cls ?? '';
  return parent.appendChild(node);
}
function screensFor(sim) {
  const game=new Element('div'),overlay=new Element('div');
  const screens=makeScreens(overlay,game,{state:()=>sim.state,command:cmd=>sim.cmd(cmd),settings:{},clear() {}});
  screens.sync(sim.state);
  return {screens,overlay,game};
}

test('stage briefings name the burrows, animals and an available counter', () => {
  const unlocked=[];
  for(const stage of CHAPTERS) {
    unlocked.push(...stage.unlock);
    const brief=chapterBrief(stage.id), waves=WAVES[stage.id-1];
    for(const wave of waves) for(const g of wave.groups) {
      const road=brief.roads.find(r=>r.id===g.path);
      assert.ok(road);
      assert.equal(road.isNew,stage.newPaths.includes(g.path));
      assert.ok(road.animals.some(a=>a.id===g.enemy));
      if([...brief.finales,...brief.returning].some(b=>b?.id===g.enemy)) continue;
      const animal=brief.animals.find(a=>a.id===g.enemy);
      assert.ok(animal.good && (animal.bad || animal.tip));
    }
    assert.ok(unlocked.includes(briefCounter(brief,unlocked).family));
    assert.equal(stageProgress({chapter:stage.id,wave:{latestIndex:2,total:waves.length}}),stage.id+'스테이지 · 3/'+waves.length);
  }
});

test('the stage briefing announces each newly grown burrow and introduces the glider in stage five',t=>{
  setupDom(t);
  const sim=createSim({holdIntro:true}), sides=['북쪽','동쪽','서쪽','남쪽'];
  for(const stage of CHAPTERS) {
    // Stages 9-20 level the burrows up at stages 9, 13 and 17 (3.1.4): the line says what the level brings, for all four roads at once.
    const chapter=stage.id, early=chapter<5;
    const levelLines={9:'굴이 3단계가 되었어요: 마지막 웨이브에 왕관 쓴 굴지기가 나와요.',13:'굴이 4단계가 되었어요: 호위가 한 마리씩 더 나오고 굴지기가 갑옷을 입어요.',
      17:'굴이 5단계가 되었어요: 웨이브마다 굴지기가 나오고 호위가 빨라져요.'};
    const line=early ? '' : chapter>8 ? levelLines[chapter] ?? '' : sides[chapter-5]+' 굴이 커졌어요! 양쪽 구멍에서 땅과 하늘 동물이 더 몰려와요.';
    const brief=chapterBrief(chapter);
    assert.equal(brief.growthLine,line);
    for(const wave of WAVES[chapter-1]) assert.equal(wave.groups.some(g=>g.enemy==='glider'),!early);
    // The briefing's road rows carry the level of their burrow: 1 before a road's growth stage, 2 from it, then 3, 4 and 5.
    const level=chapter>=17 ? 5 : chapter>=13 ? 4 : chapter>=9 ? 3 : 2;
    assert.deepEqual(brief.roads.map(r=>r.level),brief.roads.map(r=>chapter>=9 || chapter>=5+'NEWS'.indexOf(r.id) ? level : 1),'road levels in stage '+chapter);
    if(early || chapter>8) continue;
    Object.assign(sim.state,{chapter,phase:'chapterIntro',unlocked:CHAPTERS.slice(0,chapter).flatMap(ch=>ch.unlock)});
    const {overlay}=screensFor(sim);
    assert.ok(overlay.find(n=>n.children.includes(line)));
    const glider=brief.animals.find(a=>a.id==='glider');
    assert.equal(glider.isNew,chapter===5);
    if(chapter===5) assert.match(briefCounter(brief,sim.state.unlocked).text,/날다람쥐.*새총/);
  }
});

// Sites open with their clearing (3.0.7): stage 1 now opens a hill (H4) while only the north road exists, so its tip says
// 'beside that road' and the later hills still say 'between two roads'.
test('the briefing says a hill stands beside the only open road in stage 1 and between two roads later',t=>{
  setupDom(t);
  const sim=createSim({holdIntro:true});
  for(const [chapter,pattern] of [[1,/\(북쪽 길 옆\)/],[2,/\(북쪽·동쪽 길 사이\)/],[4,/\(동쪽·남쪽 길 사이\)/]]) {
    Object.assign(sim.state,{chapter,phase:'chapterIntro',unlocked:CHAPTERS.slice(0,chapter).flatMap(ch=>ch.unlock)});
    const {overlay}=screensFor(sim);
    const tip=overlay.find(n=>n.className?.includes('ag-brief-tip') && n.children.some(c=>typeof c==='string' && c.startsWith('언덕 터')));
    assert.ok(tip,'stage '+chapter+' has a hill tip');
    assert.match(tip.children.find(c=>typeof c==='string'),pattern);
  }
});

// 3.4.0 모든 초소를 처음부터: the briefing's '먼저 써 볼 초소' names the stage's spotlight (the towers it used to open); stage 1 then says the rest
// are open too, with the count from the data. No stage says a tower opens later.
test('the briefing names the stage spotlight under 먼저 써 볼 초소, and stage 1 says every other tower is open too',t=>{
  setupDom(t);
  const sim=createSim({holdIntro:true});
  const rest=CHAPTERS[0].unlock.length-CHAPTERS[0].spotlight.length;
  for(const chapter of [1,2,3,5,6]) {
    Object.assign(sim.state,{chapter,phase:'chapterIntro',unlocked:CHAPTERS.slice(0,chapter).flatMap(ch=>ch.unlock)});
    const {overlay}=screensFor(sim), text=words(overlay);
    assert.ok(!text.includes('새 초소'),'stage '+chapter);
    assert.ok(!text.includes('스테이지에 열려요'),'stage '+chapter);
    const spot=CHAPTERS[chapter-1].spotlight ?? [];
    const block=overlay.find(n=>n.className==='ag-brief-list ag-brief-towers');
    assert.equal(text.includes('먼저 써 볼 초소'),spot.length>0,'stage '+chapter);
    if(!spot.length) { assert.ok(!block); continue; }
    const names=block.children.filter(n=>n.className==='ag-brief-row').map(n=>words(n));
    assert.deepEqual(names.map(n=>TOWER_ORDER.find(f=>n.includes(TOWERS[f].name))),spot,'stage '+chapter);
    const line='나머지 '+rest+'종도 처음부터 지을 수 있어요 · 초소 설명에서 하나씩 볼 수 있어요';
    assert.equal(words(block).includes(line),chapter===1,'stage '+chapter);
  }
  // Stage 3 (the crows' debut) puts the hive and, since 3.4.0, the dandelion first.
  assert.deepEqual(CHAPTERS[2].spotlight,['hive','dandelion']);
});

// 3.2.0: every stage has a finale, so every briefing says once what a leader does to its wave and to itself (the numbers are the data's).
test('every stage briefing lists the leaders\' rules once, in the numbers of the data',t=>{
  setupDom(t);
  const sim=createSim({holdIntro:true}), line=LEADER_RULES.briefing();
  for(const chapter of [1,5,9,20]) {
    Object.assign(sim.state,{chapter,phase:'chapterIntro',unlocked:CHAPTERS.slice(0,chapter).flatMap(ch=>ch.unlock)});
    const {overlay}=screensFor(sim);
    const tips=[];
    overlay.find(n=>{ if(n.className?.includes('ag-brief-tip') && n.children.some(c=>typeof c==='string' && c.replace(/\u00a0/g,' ')===line)) tips.push(n); return false; });
    assert.equal(tips.length,1,'stage '+chapter);
  }
  // 3.4.0: and the answer to a leader's stops, the scarecrow beside a tower.
  assert.match(line,/대장이 초소를 멈추려 하면 곁의 짚 허수아비가 대신 맞아요$/);
});

// Every site is open from stage 4 on (3.0.8), so a late stage has no site tip: it says how much tougher the animals are and what to do with the board.
test('a late stage briefing says how much tougher the animals are and opens no new sites',t=>{
  setupDom(t);
  const sim=createSim({holdIntro:true});
  for (const p of sim.state.plots) p.open=true;
  const lateAdvice='빈 터가 있으면 초소를 먼저 채우고, 남는 도토리로 별을 올려요.';
  for(const chapter of [8,9,12,20]) {
    Object.assign(sim.state,{chapter,phase:'chapterIntro',unlocked:CHAPTERS.slice(0,chapter).flatMap(ch=>ch.unlock)});
    const {overlay}=screensFor(sim), line=chapterBrief(chapter).lateLine;
    assert.equal(!!overlay.find(n=>n.children.includes(line)) && !!line,chapter>8);
    assert.equal(siteLine(sim.state),'');
    assert.ok(!/새 터|점선|어디에나/.test(words(overlay)),'stage '+chapter+' names no new site');
    assert.equal(!!overlay.find(n=>n.children.includes(lateAdvice)),chapter>8);
    assert.ok(overlay.find(n=>n.children.includes(CHAPTERS[chapter-1].intro)) || overlay.find(n=>String(n.textContent).includes(CHAPTERS[chapter-1].intro)));
  }
});

test('confirming a briefing immediately returns movement, including with a carried card', t => {
  setupDom(t);
  const data=terminalForest(0);
  data.WAVES=[[{groups:[group('mouse',1,1,0,'L')]},{groups:[group('boar',1,1)]}]];
  const save=createSim({data,seed:4}).save();
  const cp=save.checkpoints.wave;
  cp.perks.pending=1;
  for (const heldCard of [false,true]) {
    const sim=createSim({data,holdIntro:true,...(heldCard && {save})});
    const {screens,overlay,game}=screensFor(sim), s=sim.state;
    assert.equal(screens.screen,'intro');
    overlay.querySelector('.ag-primary').click();
    assert.equal(screens.blocked(),false);
    assert.equal(game.inert,false);
    assert.equal(s.phase,'wave');
    const x=s.hero.x;
    sim.setMove(1,0);sim.step(DT);
    assert.ok(s.hero.x>x);
    if(heldCard) {
      for(let i=0;i<120 && s.phase!=='perk';i++) sim.step(DT);
      assert.equal(s.phase,'perk');
      assert.equal(s.suspended.phase,'countdown');
      assert.equal(s.perks.pending,1);
    }
  }
});

test('each offered card gives its duration and a single effect sentence', t => {
  setupDom(t);
  const sim=createSim({seed:7}),s=sim.state;
  s.chapter=3;s.phase='perk';
  s.perks.offer={id:42,cards:PERKS};
  const {overlay}=screensFor(sim);
  const buttons=overlay.querySelector('.ag-perk-deck').children;
  assert.equal(buttons.length,PERKS.length);
  PERKS.forEach((p,i)=>{
    const {duration,desc}=perkCopy(p,s.chapter);
    assert.equal(buttons[i].querySelector('.ag-duration').textContent,duration);
    // 3.2.0 a keystone card says two things: its upside (the card's words) and its downside (its own line, in red).
    if(p.keystone) {
      assert.equal(desc,p.up+' '+p.down);
      assert.ok(buttons[i].find(n=>n.textContent===p.up));
      assert.equal(buttons[i].querySelector('.ag-down').textContent,p.down);
      assert.equal(p.up.match(/[.!?](?:\s|$)/g)?.length,1,p.id);
      assert.equal(p.down.match(/[.!?](?:\s|$)/g)?.length,1,p.id);
      assert.equal(buttons[i].querySelector('.ag-rarity').textContent,'결단');
    } else {
      assert.ok(buttons[i].find(n=>n.textContent===desc));
      assert.equal(desc.match(/[.!?](?:\s|$)/g)?.length,1,p.id);
    }
    if(p.id==='acornBag') { assert.equal(duration,'즉시'); assert.match(desc,/300개/); }
    else if(p.id==='goldenAcorn') { assert.equal(duration,'즉시 · 이번 판 내내'); assert.match(desc,/900개.*8%/); }
    else assert.equal(duration,'이번 판 내내');
  });
  assert.match(overlay.querySelector('.ag-reroll').textContent,/이번 스테이지 동안/);
});

test('the fever gauge explains charging and counts down the live bonus', t => {
  setupDom(t);
  const root=new Element('div'), gauge=child(root,'div','ag-fever');
  child(gauge,'i');const title=child(gauge,'b'), explanation=child(gauge,'small');
  child(root,'div','ag-gold-edge');
  const hud=makeLuckHud(root,{matches:true});
  hud.sync({t:0,gauge:0.4});
  assert.equal(gauge.getAttribute('aria-valuetext'),feverFill+' · 40%');
  const bonus='초소 공격 속도 +'+Math.round((FEVER.rate-1)*100)+'%, 대장 이동 속도 +'+Math.round((FEVER.speed-1)*100)+'%';
  assert.equal(feverNotice(),FEVER.duration+'초 동안 '+bonus);
  const {banner,hud:bosses}=hudDom();
  const live={phase:'wave',towers:[{id:3}],bosses:[{id:1,type:'moleking',hp:10,maxHp:10,burial:{towerIds:[3],remaining:2}}]};
  for(let elapsed=0;elapsed<FEVER.duration/2;elapsed+=0.25) {
    if(elapsed===1.25) {live.bosses[0].burial=null;bosses.start(1);}
    bosses.update(live,0.25);
    const seconds=FEVER.duration-2*elapsed;
    hud.sync({t:seconds,gauge:0});
    assert.equal(banner.hidden,false);
    assert.equal(title.textContent,'피버 '+Math.ceil(seconds)+'초');
    // 3.2.5 the chip says it in a few words; the long line stays in its aria text and the announcement.
    assert.equal(explanation.textContent,'초소 +'+Math.round((FEVER.rate-1)*100)+'% · 대장 +'+Math.round((FEVER.speed-1)*100)+'%');
    assert.ok(gauge.getAttribute('aria-valuetext').includes(bonus));
  }
});

// The boss HUD's pieces as the page's skeleton builds them: the warning card, the compact line in the barn's box and the three rows. readouts (3.6.0):
// with the health readouts beside the bars (the pill's .ag-boss-num and each row's .ag-leader-hp, after its bar); without them the HUD runs as before.
function hudDom(readouts=false) {
  const banner=new Element('div'),pill=new Element('div'),list=new Element('div');
  child(banner,'span');const title=child(banner,'b');child(banner,'em');const bannerTrack=child(banner,'span','ag-meter');child(bannerTrack,'i');
  const rule=child(banner,'strong','ag-boss-rule'),roar=child(banner,'small','ag-boss-roar');
  const name=child(pill,'small'),track=child(pill,'span','ag-meter');child(track,'i');
  const num=readouts ? child(pill,'span','ag-boss-num') : null;
  const rows=[0,1,2].map(()=>{
    const row=child(list,'div','ag-leader');
    child(row,'span','ag-leader-art');child(row,'b');child(row,'em');child(child(row,'span','ag-meter'),'i');
    if(readouts) child(row,'span','ag-leader-hp');
    return row;
  });
  return {banner,pill,list,title,rule,roar,name,track,bannerTrack,rows,num,hud:makeBossHud(banner,pill,list)};
}
// 3.4.0 review: a burial only scarecrows took (or the owl's circle one took) knocks them down and stops nothing, so the card says so
// in place of "표시된 흙갈색 초소 곁으로!"; a mark on a scarecrow and a tower still sends the player to the tower.
test('the boss banner says a scarecrow takes a mark only scarecrows took', t => {
  setupDom(t);
  const {rule,hud}=hudDom();
  const mole={id:2,type:'moleking',hp:10,maxHp:10,burial:{towerIds:[4],remaining:1.2,ward:{4:[3]}}};
  const s={phase:'wave',towers:[{id:3,type:'sling'},{id:4,type:'scarecrow'}],bosses:[mole]};
  hud.start(2);hud.update(s,0);
  assert.equal(rule.textContent,'허수아비가 대신 맞아요 · 2초 남았어요');
  mole.burial={towerIds:[3,4],remaining:1.2,ward:{4:[5]}};
  hud.update(s,0);
  assert.match(rule.textContent,/흙갈색 초소 곁으로/);
  mole.burial=null;
  const owl={id:5,type:'owl',hp:10,maxHp:10,darkness:[{x:0,z:0,r:1.2,remaining:1.5,left:6,ward:4,spared:[3]}]};
  s.bosses=[owl];hud.update(s,0);
  assert.equal(rule.textContent,'허수아비가 대신 맞아요 · 2초 남았어요');
});
test('the boss banner stays visible while a card holds the field and tracks the marked tower', t => {
  setupDom(t);
  const {banner,pill,list,title,rule,hud}=hudDom();
  const mole={id:2,type:'moleking',hp:10,maxHp:10,burial:{towerIds:[3],remaining:1.2}};
  const s={phase:'perk',towers:[{id:3}],bosses:[{id:1,type:'bear',hp:20,maxHp:20},mole]};
  hud.start(2);hud.update(s,0);
  assert.equal(banner.hidden,false);assert.equal(pill.hidden,true);
  assert.equal(title.textContent,'두더지 왕');assert.match(rule.textContent,/2초/);
  // v3.1.2: the banner and its rule wear the colour of what the boss does (the mole king buries: earth brown).
  assert.equal(banner.style['--boss-color'],'#b8814a');assert.match(rule.textContent,/흙갈색 초소 곁으로/);
  hud.update(s,0);
  assert.equal(banner.hidden,false);
  // The card goes with the warning; two leaders are on the field, so their rows show (and the compact line, for one leader alone, does not).
  s.phase='wave';mole.burial=null;hud.update(s,2.1);
  assert.equal(banner.hidden,true);assert.equal(pill.hidden,true);assert.equal(list.hidden,false);
  const stun={x:0,z:0,r:6,remaining:1.5};
  s.bosses[0].stunWarnings=[stun];
  hud.update(s,0);
  assert.equal(banner.hidden,false);assert.match(rule.textContent,/초소가 멈춰요.*2초/);
  assert.equal(banner.style['--boss-color'],'#ff5c5c');assert.match(rule.textContent,/빨간 원 안의 초소가 멈춰요/);
  assert.equal(towerWarning(s.bosses,{x:6,z:0}),stun);
  assert.equal(towerWarning(s.bosses,{x:6.01,z:0}),null);
  hud.reset();assert.equal(pill.hidden,true);
});

// 3.2.0 round 2: the HUD follows the fight. Every leader alive has a row; the one being fought is on top and stays there while it is hurt.
test('boss rows: the leader being fought is on top and stays there while it is hurt; the warned, coming and running ones come first', t => {
  setupDom(t);
  const {banner,pill,list,rows,hud}=hudDom();
  const a={id:1,type:'boar',hp:100,maxHp:100,road:0.8,stand:0,roar:0}, b={id:2,type:'antking',hp:100,maxHp:100,road:0.3,stand:0,roar:0};
  const s={phase:'wave',towers:[{id:5}],bosses:[a,b]};
  const order=()=>hud.order.map(r=>r.id).join(), names=()=>rows.map(r=>r.hidden?'-':r.children[1].textContent);
  hud.update(s,0.12);
  assert.equal(order(),'2,1','nobody is hurt: the one nearest the door is on top');
  assert.deepEqual(names(),['개미왕','멧돼지 대장','-']);
  assert.ok(rows[0].classList.contains('ag-lead') && !rows[1].classList.contains('ag-lead'));
  a.hp=90; hud.update(s,0.12);
  assert.equal(order(),'1,2','the boar is hurt: it is the one being fought');
  assert.deepEqual(names(),['멧돼지 대장','개미왕','-']);
  assert.equal(rows[0].children[3].children[0]._agFill,90,'its row has its own bar');
  // both under fire: the top row keeps its place, the rows do not trade places hit by hit
  for(let i=0;i<8;i++) {b.hp-=1; hud.update(s,0.12); a.hp-=1; hud.update(s,0.12); assert.equal(order(),'1,2');}
  // the boar is left alone while the ant king is hit hit after hit: its heat cools (LEADER_HEAT.tau) and the ant king takes the top
  let quiet=0;
  while(order()==='1,2' && quiet<80) {b.hp-=1; hud.update(s,0.12); quiet++;}
  assert.equal(order(),'2,1');
  assert.ok(quiet>3 && quiet*0.12<4*LEADER_HEAT.tau,'after a moment of hits, not at once and not never: '+quiet*0.12+' s');
  // a leader in its last stand comes first (running before bracing), and says so
  a.stand=1; hud.update(s,0.12); assert.equal(order(),'1,2'); assert.equal(rows[0].children[2].textContent,'준비!');
  b.stand=2; hud.update(s,0.12); assert.equal(order(),'2,1'); assert.equal(rows[0].children[2].textContent,'질주!');
  a.stand=b.stand=0;
  // a warning outranks all of it, and the card is that leader's: the rows under it are the others
  a.stunWarnings=[{x:0,z:0,r:6,remaining:1.5}]; hud.update(s,0.12);
  assert.equal(order(),'1,2'); assert.equal(banner.hidden,false); assert.equal(pill.hidden,true);
  assert.deepEqual(names(),['개미왕','-','-']);
  a.stunWarnings=null; hud.update(s,0.12);
  assert.equal(banner.hidden,true); assert.deepEqual(names().filter(n=>n!=='-').length,2);
  // a leader coming in is on the card; the rows under it are the others
  hud.start(1); hud.update(s,0.12);
  assert.equal(order()[0],'1'); assert.equal(banner.hidden,false); assert.deepEqual(names(),['개미왕','-','-']);
  hud.update(s,2.1); assert.equal(banner.hidden,true);
});

test('boss rows: a leader the towers only chip is not the one being fought; a big drop is', t => {
  setupDom(t);
  const {hud}=hudDom();
  const near={id:1,type:'boar',hp:1e6,maxHp:1e6,road:0.3,stand:0,roar:0}, far={id:2,type:'owl',hp:1e6,maxHp:1e6,road:0.8,stand:0,roar:0};
  const s={phase:'wave',towers:[],bosses:[near,far]};
  const order=()=>hud.order.map(r=>r.id).join();
  hud.update(s,0.12);
  assert.equal(order(),'1,2','nobody is hurt: the one nearest the door');
  // a chip of 0.05% every second is under the line: nothing is fought, the road decides
  for(let i=0;i<20;i++) {far.hp-=500; hud.update(s,0.5);}
  assert.equal(order(),'1,2');
  // a 6% drop on the far one: it is the one being fought, until the heat cools
  far.hp-=6e4; hud.update(s,0.12);
  assert.equal(order(),'2,1');
  for(let i=0;i<60;i++) hud.update(s,0.12);
  assert.equal(order(),'1,2','a long quiet gives the order back to the road');
  // a leader that is healed is not hot
  far.hp=1e6; hud.update(s,0.12); assert.equal(order(),'1,2');
});

test('boss rows: a leader that falls or reaches the barn keeps its row a moment, and one leader alone is the compact line', t => {
  setupDom(t);
  const {banner,pill,list,rows,hud}=hudDom();
  const mk=(id,type,hp,road)=>({id,type,hp,maxHp:100,road,stand:0,roar:0});
  const a=mk(1,'boar',100,0.9), b=mk(2,'antking',60,0.5), c=mk(3,'owl',100,0.7);
  const s={phase:'wave',towers:[],bosses:[a,b,c]};
  const line=r=>r.hidden?'-':r.children[1].textContent+'|'+r.children[2].textContent+'|'+r.className.split(' ').filter(n=>/^ag-(fell|leak|lead)$/.test(n)).join(',');
  hud.update(s,0.12);
  assert.deepEqual(rows.map(line),['개미왕||ag-lead','수리부엉이||','멧돼지 대장||']);
  assert.equal(pill.hidden,true);
  // the ant king falls (the kill event says so): its row stays, grey, with the word, and the others move up
  s.bosses.splice(1,1); hud.end(2,'down'); hud.update(s,0.12);
  assert.deepEqual(rows.map(line).map(l=>l.split('|').slice(0,2).join('|')),['수리부엉이|','멧돼지 대장|','개미왕|쓰러졌어요']);
  assert.ok(rows[2].classList.contains('ag-fell'));
  assert.equal(rows[2].children[3].children[0]._agFill,0,'its bar is empty');
  // the owl reaches the barn: its row says so, the bar stays where it was
  const owlFrac=c.hp/c.maxHp*100;
  s.bosses.splice(s.bosses.indexOf(c),1); hud.end(3,'leak'); hud.update(s,0.12);
  assert.ok(rows.some(r=>!r.hidden && r.children[2].textContent==='곳간에 닿았어요' && r.classList.contains('ag-leak')));
  const leak=rows.find(r=>r.classList.contains('ag-leak'));
  assert.equal(leak.children[3].children[0]._agFill,owlFrac);
  // the beat ends after LEADER_BEAT_TIME: the boar is alone, so the compact line is back and the rows are gone
  for(let t0=0;t0<LEADER_BEAT_TIME+0.5;t0+=0.12) hud.update(s,0.12);
  assert.equal(list.hidden,true); assert.equal(pill.hidden,false); assert.deepEqual(rows.map(r=>r.hidden),[true,true,true]);
  // the last one falls: its row is the beat alone, then nothing
  s.bosses.length=0; hud.end(1,'down'); hud.update(s,0.12);
  assert.equal(list.hidden,false); assert.deepEqual(rows.map(line).map(l=>l.split('|').slice(0,2).join('|')),['멧돼지 대장|쓰러졌어요','-','-']);
  assert.equal(pill.hidden,true);
  for(let t0=0;t0<LEADER_BEAT_TIME+0.5;t0+=0.12) hud.update(s,0.12);
  assert.equal(list.hidden,true); assert.equal(pill.hidden,true);
  // a leader that goes with no event (a reset, a retry) leaves no beat; an event for a leader never seen is ignored
  s.bosses.push(mk(7,'moleking',50,0.5),mk(8,'owl',50,0.6)); hud.update(s,0.12);
  assert.equal(list.hidden,false);
  s.bosses.length=0; hud.end(99,'down'); hud.update(s,0.12);
  assert.equal(list.hidden,true,'no beat without an event');
  // more leaders than rows: three rows, the last names how many more are alive; a beat takes a row from the lowest leader
  s.bosses.push(mk(11,'boar',100,0.9),mk(12,'antking',100,0.8),mk(13,'owl',100,0.7),mk(14,'moleking',100,0.6)); hud.update(s,0.12);
  assert.deepEqual(rows.map(r=>r.children[1].textContent),['두더지 왕','수리부엉이','개미왕 외 1']);
  s.bosses.splice(0,1); hud.end(11,'down'); hud.update(s,0.12);
  assert.equal(rows.length,3); assert.ok(rows.some(r=>r.classList.contains('ag-fell')));
  assert.ok(rows.every(r=>!r.hidden));
  // a defeat or a victory clears the lot
  s.phase='lost'; hud.update(s,0.12);
  assert.equal(list.hidden,true); assert.equal(banner.hidden,true); assert.equal(pill.hidden,true);
});

// 3.2.0 round 2: a state class on a leader's row is global to the page, so a class another screen already styles (the keystone card's `.ag-down` line was
// one: its `display:block` made the fallen row a block and ran its face, name and word together) must never be one. Every class the HUD toggles on a row is
// styled only through `.ag-leader`, and the row's grid keeps the bar in the word's line.
test('the leader rows\' state classes are styled nowhere but on the row, and the row stays one grid line',()=>{
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  const hudSource=readFileSync(new URL('../src/ui/boss-hud.js',import.meta.url),'utf8');
  const flags=[...hudSource.matchAll(/flag\(row\.node,'([\w-]+)'/g)].map(m=>m[1]);
  assert.deepEqual([...new Set(flags)].sort(),['ag-dazed','ag-fell','ag-lead','ag-leak','ag-sprint','ag-swift'],'the row toggles these six (3.6.0 빠른 사냥: ag-swift; 6.0.0 ag-dazed)');
  assert.ok(!hudSource.includes("'ag-down'"),'ag-down is the keystone card\'s downside line, not a row state');
  const rules=[];
  for (const [,selector,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const sel of selector.split('*/').pop().split(/,(?![^()]*\))/)) rules.push({sel:sel.trim().replace(/\s+/g,' '),body:body.replace(/\s+/g,' ')});
  }
  for (const name of flags) {
    const users=rules.filter(r=>new RegExp('\\.'+name+'(?![\\w-])').test(r.sel));
    assert.ok(users.length>0,name+' is styled');
    // ag-sprint and ag-dazed are shared with the compact pill and the card, which have their own compound selectors; the other three are the row's alone.
    for (const r of users) assert.match(r.sel,name==='ag-sprint' || name==='ag-dazed' ? /^(#ui )?\.ag-(leader|boss-hp|boss)\.ag-(sprint|dazed)\b/ : /^\.ag-leader[.:]/,name+' only inside the row: '+r.sel);
  }
  // The row is a grid; every child of it is on the grid's first line (the bar is placed by column, so without it the word's column, which is
  // higher, sends the bar to a second line); no rule gives a row state another display.
  const own=rules.filter(r=>r.sel==='.ag-leader');
  assert.ok(own.some(r=>/display:\s*grid/.test(r.body)),'.ag-leader is a grid');
  assert.ok(own.every(r=>!/display:\s*(?!grid)/.test(r.body)));
  assert.ok(rules.some(r=>r.sel==='.ag-leader > *' && /grid-row:\s*1/.test(r.body)),'every child on the first line');
  assert.deepEqual(rules.filter(r=>/^\.ag-(fell|leak|lead)$/.test(r.sel)),[],'no bare rule for a row state');
  for (const r of rules.filter(r=>/^\.ag-leader[.:].*\bag-(fell|leak)\b/.test(r.sel))) assert.doesNotMatch(r.body,/display:\s*(?!none)/,'a state may only hide a part: '+r.sel);
});

// 3.2.0 the leader's bar reads as a race: lines at its phases and its last stand, a marker for the road it has left, the last stand's name and the roar.
test('the boss bar has lines at the leader\'s phases and a marker for the road left, says 준비 and 질주 in its last stand, and names the roar',t=>{
  setupDom(t);
  const lines=type=>phaseLines(type).map(l=>l.at+l.kind);
  assert.deepEqual(lines('boar'),['0.3stand']);
  assert.deepEqual(lines('kingbeetle'),['0.25shell','0.3stand','0.5shell','0.75shell']);
  assert.deepEqual(lines('moleking'),['0.3stand','0.5phase']);
  assert.deepEqual(lines('owl'),['0.3stand','0.5phase']);
  assert.deepEqual(lines('bear'),['0.3stand'],'the bear\'s rage is its line');
  // The notches shown (3.6.0: a story leader's bar never shows the hidden 빠른 사냥 notch).
  const notches=bar=>bar.children.filter(n=>n.tag==='u' && !n.hidden).map(n=>n.style.left+' '+n.className.split(' ')[1]);
  const mark=bar=>bar.children.find(n=>n.tag==='b').style.left;
  // One leader alone: the compact line in the barn's box, with the lines and the marker of its road.
  const one=hudDom();
  const kind={id:1,type:'kingbeetle',hp:20,maxHp:40,road:0.4,stand:0,standT:0,roar:12};
  const s={phase:'wave',towers:[],bosses:[kind]};
  one.hud.update(s,0);
  assert.equal(one.pill.hidden,false);assert.equal(one.list.hidden,true);assert.equal(one.banner.hidden,true);
  assert.deepEqual(notches(one.track),['25% shell','30% stand','50% shell','75% shell']);
  assert.equal(mark(one.track),'40%'); kind.road=0.255; one.hud.update(s,0); assert.equal(mark(one.track),'26%');
  assert.equal(one.name.textContent,'대왕 풍뎅이');
  assert.match(one.pill.title,/함성/);
  assert.ok(!one.pill.classList.contains('ag-sprint'));
  kind.stand=1; one.hud.update(s,0); assert.equal(one.name.textContent,'대왕 풍뎅이 준비!'); assert.ok(one.pill.classList.contains('ag-sprint'));
  kind.stand=2; one.hud.update(s,0); assert.equal(one.name.textContent,'대왕 풍뎅이 질주!');
  kind.stand=0; one.hud.update(s,0); assert.equal(one.name.textContent,'대왕 풍뎅이'); assert.ok(!one.pill.classList.contains('ag-sprint'));
  // Two leaders: every leader has its own row (the lines of its own kind, its own road marker); the roar is a word in the row of a roared leader, and the card
  // that a warning or an arrival raises keeps the full line.
  const {banner,pill,list,bannerTrack,roar,rows,hud}=hudDom();
  const kind2={id:1,type:'kingbeetle',hp:20,maxHp:40,road:0.4,stand:0,standT:0,roar:12};
  const owl={id:2,type:'owl',hp:9,maxHp:10,road:0.9,stand:0,standT:0,roar:0};
  const two={phase:'wave',towers:[],bosses:[kind2,owl]};
  hud.update(two,0);
  assert.equal(pill.hidden,true);assert.equal(list.hidden,false);assert.equal(banner.hidden,true);
  const track=row=>row.children[3];
  assert.deepEqual(rows.map(r=>r.hidden),[false,false,true]);
  assert.equal(rows[0].children[1].textContent,'대왕 풍뎅이');assert.equal(rows[1].children[1].textContent,'수리부엉이');
  assert.deepEqual(notches(track(rows[0])),['25% shell','30% stand','50% shell','75% shell']);
  assert.deepEqual(notches(track(rows[1])),['30% stand','50% phase']);
  assert.equal(mark(track(rows[0])),'40%');assert.equal(mark(track(rows[1])),'90%');
  assert.equal(rows[0].children[2].textContent,'함성','a roared leader says so in its row');assert.equal(rows[1].children[2].textContent,'');
  assert.match(rows[0].title,/함성: 같은 무리가 빨라요/);
  // the owl braces and runs: its row is on top, with its state and the gold bar
  owl.stand=1; hud.update(two,0);
  assert.equal(rows[0].children[1].textContent,'수리부엉이');assert.equal(rows[0].children[2].textContent,'준비!');assert.ok(rows[0].classList.contains('ag-sprint'));
  owl.stand=2; hud.update(two,0); assert.equal(rows[0].children[2].textContent,'질주!');
  owl.stand=0; hud.update(two,0); assert.ok(!rows[0].classList.contains('ag-sprint'));
  // a warning raises the card for the leader it is about (the card is that leader's row grown), and the rows under it are the others
  kind2.stunWarnings=[{x:0,z:0,r:6,remaining:2}]; hud.update(two,0);
  assert.equal(banner.hidden,false);assert.equal(roar.hidden,false);assert.equal(roar.textContent,'함성: 같은 무리가 빨라요');
  assert.deepEqual(rows.map(r=>r.hidden),[false,true,true]);assert.equal(rows[0].children[1].textContent,'수리부엉이');
  assert.ok(!rows[0].classList.contains('ag-lead'),'under a card no row is the lead');
  assert.deepEqual(notches(bannerTrack),['25% shell','30% stand','50% shell','75% shell']);
});

// 3.2.0 round 2: a row's tooltip is written when its words change, not at every hit: in the units the string stays the same for thousands of health.
test('a row\'s tooltip is written only when its text changes, and follows the leader the row now shows',t=>{
  setupDom(t);
  const {rows,hud}=hudDom();
  const writes=[];
  for(const [i,row] of rows.entries()) {let v='';Object.defineProperty(row,'title',{get:()=>v,set(x){v=x;writes.push(i+':'+x);},configurable:true});}
  const a={id:1,type:'boar',hp:5e6,maxHp:5e6,road:0.9,stand:0,standT:0,roar:0}, b={id:2,type:'owl',hp:5e6,maxHp:5e6,road:0.5,stand:0,standT:0,roar:0};
  const s={phase:'wave',towers:[],bosses:[a,b]};
  hud.update(s,0.12);
  assert.equal(writes.length,2); assert.match(rows[0].title,/500만\/500만/);
  // hits that stay inside the same unit text: nothing is written
  for(let i=0;i<20;i++) {a.hp-=1;b.hp-=7; hud.update(s,0.12);}
  assert.equal(writes.length,2,'no write while the text is the same');
  // the text changes: one write for that row
  b.hp=4.8e6; hud.update(s,0.12);
  assert.equal(writes.length,3); assert.match(writes[2],/480만\/500만/);
  // the rows swap leaders with the same numbers: each tooltip names its new leader
  b.hp=a.hp=5e6; a.type='owl'; b.type='boar'; a.id=2; b.id=1; hud.update(s,0.12);
  assert.deepEqual(rows.slice(0,2).map(r=>r.title.split(' · ')[0]),rows.slice(0,2).map(r=>r.children[1].textContent));
});

test('a future site shows its opening stage, then offers cards on that stage',t=>{
  setupDom(t);
  const sim=createSim({seed:7,nearTowers:true}), s=sim.state;
  const root=new Element('section'), tray=makeTray(root,()=>s,cmd=>sim.cmd(cmd));
  const p=s.plots.find(p=>p.id==='H1');
  sim.cmd({type:'skipIntro'});
  function visit() {
    Object.assign(s.hero,{x:p.x,z:p.z});
    sim.step(.25);
    tray.refresh(s,sim);
  }
  visit();
  assert.equal(root.querySelector('.ag-tray-title').firstChild.textContent,'터 예정지 · 2스테이지에 열려요');
  assert.equal(root.querySelector('.ag-build-list'),undefined);
  s.phase='chapterClear';
  assert.ok(sim.cmd({type:'nextChapter'}).ok);
  sim.cmd({type:'skipIntro'});
  visit();
  assert.ok(root.querySelector('.ag-build-list'));
});

test('a card tap builds at an empty plot and opens the normal tower sheet at once', t => {
  setupDom(t);
  const sim=createSim({seed:7,manualUpgrade:true,nearTowers:true}), s=sim.state;
  sim.cmd({type:'skipIntro'});
  const p=s.plots.find(p=>p.id===sim.recommendPlotId());
  Object.assign(s.hero,{x:p.x,z:p.z});
  sim.step(.15);
  s.unlocked.push('mirror');
  const root=new Element('section'), range=[];
  const tray=makeTray(root,()=>s,cmd=>sim.cmd(cmd),(...args)=>range.push(args));
  const choices=sim.buildOptions(s.hero.padPlotId);
  const advised=choices.find(o=>o.family===recommendedBuild(choices,s));
  tray.refresh(s,sim);
  const cards=root.querySelector('.ag-build-list').children;
  assert.equal(root.querySelector('.ag-build-confirm'),undefined);
  assert.equal(cards[choices.indexOf(advised)].getAttribute('aria-pressed'),'true');
  // 3.4.0: the family rides along, so the view can draw a scarecrow's guard and chime ring beside its reach.
  assert.deepEqual(range.at(-1),[s.hero.padPlotId,advised.range,advised.family]);
  const mirror=choices.find(o=>o.family==='mirror'), option=cards[choices.indexOf(mirror)];
  assert.equal(mirror.heatTime,TOWERS.mirror.levels[0].beam.rampTime);
  assert.equal(option.querySelector('.ag-role').textContent,mirrorAdvice(mirror.heatTime));
  // 3.2.0: a damage estimate of 10,000 or more reads in Korean units (data/units.js); below it the sheet's grouped format.
  const minute=rate=>compact(Math.round(rate*60),n=>n.toLocaleString('ko-KR',{maximumFractionDigits:0}));
  assert.equal(option.querySelector('.ag-card-damage').textContent,
    '다음 웨이브 · 1분 예상 피해 '+minute(mirror.expectedDps)+' · 도토리 100당 '+minute(mirror.perHundred));
  const money=s.money;
  sim.step(.25);
  assert.equal(p.towerId,null);
  option.click();
  assert.equal(s.towers[0].type,'mirror');
  assert.equal(s.money,money-mirror.cost);
  assert.equal(s.towers.length,1);
  tray.refresh(s,sim);
  // Playtest 3.0.5: a fresh tower shows the same management sheet as a return visit, with no card row.
  assert.equal(root.querySelector('.ag-build-list'),undefined);
  const info=sim.towerInfo(s.towers[0].id);
  assert.equal(info.heatTime,mirror.heatTime);
  assert.equal(root.querySelector('.ag-tray-title').querySelector('button'),undefined);
  const firstUpgrade=root.querySelector('.ag-tower-actions').querySelector('.ag-upgrade');
  assert.equal(firstUpgrade.textContent,'강화 · '+info.nextCost);
  firstUpgrade.click();
  assert.equal(s.towers[0].level,2);
  tray.refresh(s,sim);
  assert.equal(root.querySelector('.ag-build-list'),undefined);
  assert.ok(root.querySelector('.ag-tower-stats').firstChild.textContent.replaceAll('\u00a0',' ').includes(mirrorAdvice(info.heatTime)));
  const stats=root.querySelector('.ag-tower-stats');
  assert.match(stats.firstChild.textContent.replaceAll('\u00a0',' '),/최근 1분 피해 0/);
  assert.ok(root.querySelector('.ag-run-total').hidden);
  tray.refresh(s,{...sim,towerInfo:id=>({...sim.towerInfo(id),recentDamage:13,recentSinceLoad:true,
    chapterDamage:13,chapterKills:1,dmgDealt:26,kills:2})});
  assert.match(stats.firstChild.textContent.replaceAll('\u00a0',' '),/최근 1분 피해 13 · 불러온 뒤부터 집계해요/);
  assert.equal(root.querySelector('.ag-sample-note'),undefined);
  assert.equal(stats.children.find(n=>n.textContent==='이번 스테이지 깎은 체력 13 · 처치 1').hidden,false);
  assert.equal(root.querySelector('.ag-run-total').textContent,'이번 판 전체 · 깎은 체력 26 · 처치 2');
  assert.equal(root.querySelector('.ag-run-total').hidden,false);
  const upgrade=root.find(n=>n.tag==='button' && n.classList.contains('ag-upgrade'));
  s.money=100000;
  tray.refresh(s,sim);upgrade.click();
  tray.refresh(s,sim);
  const levelThree=sim.towerInfo(s.towers[0].id);
  for (const [i,choice] of levelThree.branchChoice.entries()) {
    const card=root.querySelector('.ag-branches').children[i];
    const output=card.querySelector('.ag-branch-output').textContent.replaceAll('\u00a0',' ');
    assert.equal(output,'다음 웨이브 · 1분 예상 피해 '+minute(choice.expectedDps)+' · 도토리 100당 '+
      (choice.gainPerHundred>0?'+':'')+minute(choice.gainPerHundred));
  }
  assert.equal(upgrade.textContent,'강화 · '+levelThree.due.toLocaleString('ko-KR'));upgrade.click();
  tray.refresh(s,sim);upgrade.click();
  tray.refresh(s,sim);
  assert.equal(s.towers[0].level,5);
  assert.equal(upgrade.textContent,'강화 · '+sim.towerInfo(s.towers[0].id).starDue.toLocaleString('ko-KR'));
  assert.equal(root.find(n=>/70%.*27%|세 칸.*3%/.test(n.textContent)),undefined);
  upgrade.click();
  assert.equal(sim.towerInfo(s.towers[0].id).starLevel,1);
  assert.match(PERKS.find(p=>p.id==='chainPop').desc,/적 체력 배율/);
  assert.equal(TARGETS.strong,'최대 체력이 높은 적');
  const occupied=s.hero.padPlotId;
  s.hero.padPlotId=s.plots.find(p=>p.open && !p.towerId).id;
  tray.refresh(s,sim);
  assert.equal(root.querySelector('.ag-build-list').children[0],cards[0]);
  assert.ok(!option.hidden);
  s.hero.padPlotId=occupied;
  tray.refresh(s,sim);
  assert.equal(root.find(n=>n.tag==='button' && n.classList.contains('ag-upgrade')),upgrade);
  assert.equal(root.querySelector('.ag-branches').childElementCount,0);
  assert.equal(TARGETS.first,'곳간에 가까운 적');
  assert.equal(TARGETS.last,'곳간에서 먼 적');
  assert.equal(strongLine(['swarm','armored']),'떼·갑옷에 강해요');
});

test('an unaffordable card shows its shortfall and needs another tap after collecting acorns',t=>{
  setupDom(t);
  const sim=createSim({manualUpgrade:true,nearTowers:true}),s=sim.state;
  sim.cmd({type:'skipIntro'});
  const p=s.plots.find(p=>p.id===sim.recommendPlotId());
  Object.assign(s.hero,{x:p.x,z:p.z});
  sim.step(.15);
  const root=new Element('section'),tray=makeTray(root,()=>s,cmd=>sim.cmd(cmd));
  for(const [money,family] of [[0,'cannon'],[100,'sling']]) {
    s.money=money;tray.refresh(s,sim);
    const options=sim.buildOptions(s.hero.padPlotId), i=options.findIndex(o=>o.family===family);
    const choice=root.querySelector('.ag-build-list').children[i];
    assert.equal(choice.getAttribute('aria-pressed'),'true');
    assert.equal(choice.querySelector('.ag-build-ribbon').hidden,false);
    assert.equal(choice.querySelector('.ag-reason').hidden,!!money);
  }
  const i=sim.buildOptions(p.id).findIndex(o=>o.family==='cannon');
  const cannon=root.querySelector('.ag-build-list').children[i], cost=TOWERS.cannon.baseCost;
  cannon.click();
  tray.close(); tray.refresh(s,sim);
  assert.equal(cannon.getAttribute('aria-pressed'),'true');
  assert.equal(cannon.querySelector('.ag-reason').textContent,'도토리 '+(cost-s.money)+'개 더');
  sim.step(.25); sim.step(.25);
  assert.equal(p.towerId,null);
  s.money=cost;
  sim.step(.25);
  assert.equal(p.towerId,null);
  tray.refresh(s,sim); cannon.click();
  assert.deepEqual([s.towers[0].type,s.money],['cannon',0]);
});

// 3.4.0 unlock-all: on stage 1 the nine cards are all buildable, and both starter cards wear 추천 until two towers stand; then only the
// sheet's own pick does.
test('stage 1: sling and cannon both wear 추천 until two towers stand, then one card does',t=>{
  setupDom(t);
  const sim=createSim({seed:7,manualUpgrade:true,nearTowers:true}),s=sim.state;
  sim.cmd({type:'skipIntro'});
  const root=new Element('section'),tray=makeTray(root,()=>s,cmd=>sim.cmd(cmd));
  const ribbons=p=>{
    Object.assign(s.hero,{x:p.x,z:p.z}); sim.step(.25); tray.refresh(s,sim);
    const cards=root.querySelector('.ag-build-list').children, options=sim.buildOptions(p.id);
    assert.equal(cards.length,TOWER_ORDER.length);
    return options.filter((o,i)=>!cards[i].querySelector('.ag-build-ribbon').hidden).map(o=>o.family).sort();
  };
  const free=()=>s.plots.filter(p=>p.open && !p.towerId);
  assert.deepEqual(ribbons(free()[0]),['cannon','sling']);
  s.money=10000;
  for (const family of ['dandelion','scarecrow']) {
    const p=free()[0];
    Object.assign(s.hero,{x:p.x,z:p.z}); sim.step(.25);
    assert.ok(sim.cmd({type:'build',plotId:p.id,family}).ok,family);
  }
  const after=ribbons(free()[0]);
  assert.equal(after.length,1);
  assert.equal(after[0],recommendedBuild(sim.buildOptions(free()[0].id),s));
});

test('walking away and coming back opens the regular Lv1 upgrade and hold-to-sell sheet',t=>{
  setupDom(t);
  const sim=createSim({nearTowers:true,manualUpgrade:true}),s=sim.state;
  sim.cmd({type:'skipIntro'});
  const p=s.plots.find(p=>p.id==='N3'),root=new Element('section');
  const tray=makeTray(root,()=>s,cmd=>sim.cmd(cmd));
  Object.assign(s.hero,{x:p.x,z:p.z});
  sim.step(.25); sim.step(.15);
  tray.refresh(s,sim);
  const choices=sim.buildOptions(p.id);
  root.querySelector('.ag-build-list').children[choices.findIndex(o=>o.family==='sling')].click();
  [s.hero.x,s.hero.z]=sim.map.heroStart; sim.step(DT); tray.refresh(s,sim);
  assert.ok(root.inert);
  Object.assign(s.hero,{x:p.x+1.5,z:p.z}); sim.step(.15); tray.refresh(s,sim);
  assert.equal(root.querySelector('.ag-build-list'),undefined);
  assert.match(root.querySelector('.ag-sell').firstChild.textContent,/꾹 눌러 팔기/);
  assert.equal(s.towers[0].level,1);
});

test('a mirror heat card shortens the time shown on its build option', () => {
  const save=createSim({seed:7}).save();
  save.checkpoints.wave.perks.owned=[{id:'mirrorHeat',stacks:1}];
  const sim=createSim({save}),plot=sim.state.plots.find(p=>p.open);
  const card=sim.buildOptions(plot.id).find(o=>o.family==='mirror');
  const speed=PERKS.find(p=>p.id==='mirrorHeat').effect.mul;
  assert.equal(card.heatTime,TOWERS.mirror.levels[0].beam.rampTime/speed);
});

test('overlapping splash uses the strongest kick and decays between hits', () => {
  const feel = new Feel(false);
  const blast = { kind:'tower', power:1, r:5 };
  feel.blast(blast);
  const single = feel.frameTrauma;
  assert.ok(single > 0 && single <= FEEL.towerBlastCap);
  for (let frame=0; frame<12; frame++) {
    for (let hit=0; hit<24; hit++) feel.blast(blast);
    feel.update(0);
    assert.equal(feel.trauma, single);
    feel.update(1/60);
    assert.ok(feel.trauma < single);
  }
  feel.blast({...blast, kind:'ult'});
  feel.bump(FEEL.bossHit);
  feel.bump(FEEL.jackpot);
  feel.update(0);
  assert.equal(feel.trauma, FEEL.blastFrameCap);
  feel.bump(10);
  feel.update(0);
  assert.equal(feel.trauma, FEEL.maxFrameTrauma);
  feel.update(1);
  assert.equal(feel.trauma, 0);
});

test('boss and jackpot kicks respect shake and reduced motion settings', () => {
  for (const type of ['hit','jackpot']) {
    for (const [reduced, shake] of [[false,true], [false,false], [true,true]]) {
      const feel = new Feel(reduced);
      feel.settings({shake});
      feel.impact({type,crit:false},true);
      feel.update(1/60);
      assert.equal(Math.hypot(feel.x, feel.z, feel.roll) > 0, shake && !reduced);
    }
  }
});

test('the winter stages retain snow and play their own key and tempo',()=>{
  assert.deepEqual(CHAPTERS.filter(ch=>ch.weather==='snow').map(ch=>ch.id),Array.from({length:CHAPTERS.length-4},(_,i)=>i+5));
  // 3.2.0: stages 9-20 play their act's key and tempo (late.js ACTS, music.js ACT_KEYS), none of them a key of stages 1-8.
  for (const [stage,transpose,bpm] of [[6,3,120],[7,-2,122],[8,7,124],[9,1,110],[11,1,110],[12,4,118],[14,4,118],[15,-5,100],[17,-5,100],[18,9,128],[20,9,128]]) {
    const tones=[];
    const score=createScore({ctx:{state:'running',currentTime:0},bus:()=>({}),clear(){},
      instrument:()=>({tone:(freq,seconds)=>tones.push([freq,seconds])})});
    score.setMode('calm',false,stage);
    try { score.run(true); } finally { score.run(false); }
    assert.equal(tones[0][0],hz(62+transpose));
    // The scheduler eases from the opening tempo into the selected stage.
    assert.ok(Math.abs(tones[0][1]-(0.68*60/106+0.32*60/bpm)*3.8)<1e-8);
  }
});
test('briefing counters name the first scheduled mole and crow roads',()=>{
  for(const [stage,id,road] of [[2,'mole','동쪽'],[3,'crow','서쪽']]) {
    const brief=chapterBrief(stage),unlocked=CHAPTERS.slice(0,stage).flatMap(ch=>ch.unlock);
    assert.ok(brief.animals.find(a=>a.id===id).road.startsWith(road));
    assert.ok(briefCounter(brief,unlocked).text.startsWith(road));
  }
});
test('the arrival banner identifies the arriving boss even with a larger boss on the field',t=>{
  setupDom(t);
  const {title,hud}=hudDom();
  hud.start(8);
  hud.update({bosses:[{id:7,type:'bear',maxHp:90,hp:80},{id:8,type:'moleking',maxHp:20,hp:10}],towers:[],phase:'wave'},0);
  assert.equal(title.textContent,'두더지 왕');
});
test('a duplicate keyboard activation stays on the briefing and a deliberate tap starts it',t=>{
  setupDom(t);const sim=createSim({holdIntro:true}),s=sim.state;s.phase='chapterClear';
  const {screens,overlay}=screensFor(sim);
  assert.equal(overlay.querySelector('.ag-heading').textContent,'스테이지 1 클리어!');
  function press(detail) {const e=new Event('click');Object.assign(e,{detail,clientX:60,clientY:40});overlay.querySelector('.ag-primary').dispatchEvent(e);}
  // The result's button opens the next stage's briefing; its confirm releases the build phase (that the hero then walks: 'confirming a briefing immediately returns movement').
  press(0);screens.sync(s);
  assert.equal(s.chapter,2);assert.equal(screens.screen,'intro');
  press(0);assert.equal(s.phase,'chapterIntro');
  press(1);assert.equal(s.phase,'build');assert.equal(screens.blocked(),false);
});

test('a first resistance explanation survives a boss banner and stage change',()=>{
  const first={kind:'resist',duration:2200};
  const carry=stageNotices([first,{kind:'toast'}],{kind:'boss',ends:3000},500);
  assert.deepEqual(carry,[first]);
  assert.deepEqual(stageNotices([], {...first,ends:3000},1500),[{...first,ends:3000,duration:1500}]);
});

// ---- 3.0.9 supply slot machine ----
const roll=(id,result,tier='normal',prizes=null,reel=['acorns','dmg','rate','range','cheap','fever','jackpot'])=>({type:'crateRoll',id,result,tier,reel,
  prizes:prizes ?? [{kind:result,amount:result==='dmg' ? 0.1 : 1}]});
const shown=(slotNode,i)=>slotNode.children[1].children[i].children[0].children[1].children[0]?.innerHTML;
function slotRig(t,{reduced=false,covered=()=>false,totals=()=>({dmg:0.15}),compact=false,handheld=false,stops=false,opens=false,noFlash=()=>false}={}) {
  setupDom(t);
  const log=[], mq={matches:reduced}, phone={matches:compact};
  const slot=makeSlot({reduced:mq,covered:()=>covered(),totals,compact:phone,phone:{matches:handheld},noFlash,
    onSpin:()=>log.push('spin'),onLand:r=>log.push('land:'+r.id),onOpen:opens ? r=>log.push('open:'+r.id) : undefined,
    onStop:stops ? (i,r)=>log.push('stop'+i+':'+r.id) : undefined});
  return {slot,log,mq,phone,node:slot.node};
}
const spin=(slot,seconds,step=1/60)=>{ for (let t=0;t<seconds-1e-9;t+=step) slot.sync(step); };

test('the slot machine stops its reels one by one on the won symbol, then holds the result and leaves',t=>{
  const {slot,log,node}=slotRig(t), won=roll(7,'dmg','big');
  assert.equal(node.hidden,true);
  slot.push(won);
  assert.equal(node.hidden,false); assert.deepEqual(log,['spin']);
  assert.equal(node.querySelector('.ag-slot-caption').textContent,'슬롯이 돌아가요!');
  const [first,second,third]=STOPS.big, symbol=slotArt('dmg').innerHTML;
  spin(slot,first+0.05);
  assert.equal(shown(node,0),symbol); assert.notEqual(shown(node,1),symbol); assert.ok(!node.classList.contains('landed'));
  spin(slot,second-first);
  assert.equal(shown(node,1),symbol); assert.ok(!node.classList.contains('landed'));
  assert.deepEqual(log,['spin']);
  spin(slot,third-second+0.05);
  assert.ok(node.classList.contains('landed') && node.classList.contains('big'));
  assert.deepEqual([0,1,2].map(i=>shown(node,i)),[symbol,symbol,symbol]);
  assert.deepEqual(log,['spin','land:7']);
  assert.equal(node.querySelector('.ag-slot-badge').textContent,slotBadge('big'));
  assert.equal(node.querySelector('.ag-slot-caption').textContent,slotCaption(won));
  assert.match(node.querySelector('.ag-slot-detail').textContent,/지금 \+15%/);
  spin(slot,HOLD.big-0.1); assert.equal(node.hidden,false);
  spin(slot,0.3); assert.equal(node.hidden,true); assert.equal(slot.busy(),false);
});

test('the slot machine queues crates: none is cut, dropped or doubled, and covered fields wait',t=>{
  let cover=false;
  const {slot,log,node}=slotRig(t,{covered:()=>cover});
  cover=true;
  slot.push(roll(1,'acorns')); slot.push(roll(2,'range','big')); slot.push(roll(1,'acorns'));
  spin(slot,5); assert.equal(node.hidden,true); assert.deepEqual(log,[]); // a card or a menu holds the field
  assert.deepEqual(slot.pending(),{acorns:1,range:1});
  cover=false;
  spin(slot,0.1); assert.equal(node.dataset.roll,'1'); assert.deepEqual(slot.pending(),{acorns:1,range:1}); // a spinning roll is still untold
  spin(slot,STOPS.normal.at(-1)/2.2+0.05); // the backlog speeds the spin, not the result
  assert.deepEqual(log,['spin','land:1']); assert.deepEqual(slot.pending(),{range:1});
  spin(slot,1);
  assert.equal(node.dataset.roll,'2');
  spin(slot,12);
  assert.deepEqual(log,['spin','land:1','spin','land:2']);
  assert.equal(node.hidden,true); assert.deepEqual(slot.pending(),{});
  // A run change drops what was still waiting (its new state carries its own buffs).
  slot.push(roll(3,'rate')); slot.push(roll(4,'cheap')); slot.reset();
  assert.equal(node.hidden,true); assert.equal(slot.busy(),false);
});

test('reduced motion lands the slot at once and still holds the result for reading',t=>{
  const {slot,log,node}=slotRig(t,{reduced:true});
  slot.push(roll(9,'fever','normal',[{kind:'fever',amount:6}]));
  assert.deepEqual(log,['land:9']);
  assert.ok(node.classList.contains('landed'));
  assert.equal(node.querySelector('.ag-slot-caption').textContent,'피버 6초');
  assert.equal(node.hidden,false);
  spin(slot,HOLD.normal+0.2); assert.equal(node.hidden,true);
});

test('every prize has short polite copy; a jackpot lists every part of it',()=>{
  const lines={
    acorns:['도토리 1,234개',{kind:'acorns',amount:1234}],dmg:['모든 초소 공격력 +10%',{kind:'dmg',amount:0.1}],
    rate:['모든 초소 공격 속도 +5%',{kind:'rate',amount:0.05}],range:['모든 초소 사거리 +0.5m',{kind:'range',amount:0.5}],
    cheap:['강화 값 20% 할인 · 다음 3번',{kind:'cheap',amount:3}],fever:['피버 12초',{kind:'fever',amount:12}],
    ult:['불 통나무 충전',{kind:'ult',amount:1}],skills:['대장 기술 모두 준비',{kind:'skills',amount:1}],
  };
  for (const [,[text,prize]] of Object.entries(lines)) assert.equal(prizeLine(prize),text);
  assert.equal(slotBadge('normal'),'당첨!'); assert.equal(slotBadge('big'),'대박! ×2'); assert.equal(slotBadge('jackpot'),'잭팟!! 777');
  const parts=[{kind:'dmg',amount:0.05},{kind:'rate',amount:0.05},{kind:'range',amount:0.5},{kind:'cheap',amount:3},{kind:'fever',amount:6},{kind:'acorns',amount:900}];
  const jackpot=roll(5,'jackpot','jackpot',parts);
  assert.equal(slotCaption(jackpot),'모두 강해져요!');
  assert.equal(slotDetail(jackpot),'공격력 +5% · 공격 속도 +5% · 사거리 +0.5m · 강화 20% 할인 ×3 · 피버 6초 · 도토리 900개');
  assert.equal(slotDetail(roll(1,'range','normal',[{kind:'range',amount:0.5}]),{range:1.5}),'이번 판 내내 · 지금 +1.5m');
  assert.equal(slotDetail(roll(1,'cheap','normal',[{kind:'cheap',amount:3}]),{cheap:5}),'다음 강화부터 · 남은 할인 5번');
  assert.equal(slotDetail(roll(1,'fever','big',[{kind:'fever',amount:12}])),feverNotice(12));
  for (const text of [...Object.values(lines).map(([line])=>line),'슬롯이 돌아가요!']) assert.ok(!/[?]/.test(text) && text.length<=26,text);
});

test('the HUD chips show what the run holds, hold back what the reels have not told, and explain themselves on a tap',t=>{
  setupDom(t);
  const root=new Element('div'), said=[];
  const chips=makeBuffChips(root,{toast:text=>said.push(text),reduced:{matches:true}});
  const rows=Object.fromEntries(root.children.map(c=>[c.dataset.key,c]));
  // 3.6.0: the endless forest's leader marks have the last chip of the row (its own test: 'the leader hunt chip ...').
  assert.equal(root.hidden,true); assert.deepEqual(Object.keys(rows),['dmg','rate','range','cheap','mark']);
  chips.sync({dmg:0,rate:0,range:0,cheap:0});
  assert.equal(root.hidden,true);
  chips.sync({dmg:0.15,rate:0,range:1.5,cheap:2});
  assert.equal(root.hidden,false);
  assert.deepEqual(Object.entries(rows).map(([key,c])=>[key,c.hidden]),[['dmg',false],['rate',true],['range',false],['cheap',false],['mark',true]]);
  assert.equal(rows.dmg.children[2].textContent,'+15%'); assert.equal(rows.range.children[2].textContent,'+1.5m'); assert.equal(rows.cheap.children[2].textContent,'-20% ×2'); assert.equal(rows.dmg.children[1].textContent,'공격');
  assert.equal(rows.dmg.title,'모든 초소 공격력 +15% · 이번 판 내내 · 최대 +'+Math.round(SLOT.cap.dmg*100)+'%');
  assert.equal(rows.range.title,chipTip('range',1.5)); assert.match(rows.range.title,new RegExp('최대 \\+'+SLOT.cap.range+'m'));
  assert.equal(rows.cheap.title,'다음 강화 2번은 20% 싸요');
  assert.ok(rows.dmg.getAttribute('aria-label').includes('공격'));
  // The winning reel has not stopped yet: its chip shows what was there before.
  chips.sync({dmg:0.15,rate:0,range:1.5,cheap:2},{dmg:0.05,rate:0.05});
  assert.equal(rows.dmg.children[2].textContent,'+10%'); assert.equal(rows.rate.hidden,true);
  rows.dmg.click(); assert.deepEqual(said,[chipTip('dmg',0.1)]);
  chips.sync({dmg:0,rate:0,range:0,cheap:0}); assert.equal(root.hidden,true);
  chips.reset(); assert.equal(root.hidden,true);
});

// The wiring in ui/index.js is the only thing that sends a crate roll to the slot (the slot's own queue: 'the slot machine queues crates'); a node test cannot build the page.
test('the slot never joins the notice queue: a crate roll goes straight to its own queue, with no way to be cut',()=>{
  const source=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  assert.match(source,/case 'crateRoll':slot\.push\(e\)/);
  // A slot is also never started over a covered field: the same cover test as the star roulette (one covered() for both).
  assert.match(source,/const covered=\(\)=>game\.inert \|\| game\.hidden \|\| document\.hidden/);
  assert.match(source,/makeSlot\(\{reduced,covered,/);
  assert.match(source,/makeStarReels\(\{reduced,covered,/);
});

// ---- 3.6.0 진짜 보급 슬롯 (owner: "게임도 더 재밌게 해봐 재밌게"): quicker reels, the phone's compact card, the sevens' locks and the 777 show ----
const lockedReels=node=>node.children[1].children.map(reel=>reel.classList.contains('lock'));
test('3.6.0 the slot spins quicker and only a real big prize or 777 slows its third reel; a 777\'s sevens lock one by one',t=>{
  assert.deepEqual(STOPS,{normal:[0.45,0.75,1.05],big:[0.45,0.75,1.7],jackpot:[0.45,0.75,2.6]});
  assert.deepEqual(HOLD,{normal:1.15,big:1.6,jackpot:2.0});
  // No fake near-miss: every tier stops its first two reels at the same moments; only a real big prize or 777 holds the third longer.
  for (const tier of ['big','jackpot']) assert.deepEqual(STOPS[tier].slice(0,2),STOPS.normal.slice(0,2));
  assert.ok(STOPS.normal[2]<STOPS.big[2] && STOPS.big[2]<STOPS.jackpot[2]);
  // Each reel's stop is told in order (the click); an ordinary roll never locks a reel.
  const plain=slotRig(t,{stops:true});
  plain.slot.push(roll(4,'rate','big',[{kind:'rate',amount:0.1}]));
  spin(plain.slot,STOPS.big[2]+0.05);
  assert.deepEqual(plain.log,['spin','stop0:4','stop1:4','stop2:4','land:4']);
  assert.deepEqual(lockedReels(plain.node),[false,false,false]);
  // A 777: the first seven locks at the first stop, the second at the second, the third as it lands.
  const {slot,log,node}=slotRig(t,{stops:true});
  slot.push(roll(5,'jackpot','jackpot',[{kind:'fever',amount:6},{kind:'acorns',amount:900}]));
  spin(slot,STOPS.jackpot[0]+0.03);
  assert.deepEqual(lockedReels(node),[true,false,false]);
  spin(slot,STOPS.jackpot[1]-STOPS.jackpot[0]);
  assert.deepEqual(lockedReels(node),[true,true,false]); assert.ok(!node.classList.contains('landed'));
  spin(slot,STOPS.jackpot[2]-STOPS.jackpot[1]);
  assert.deepEqual(lockedReels(node),[true,true,true]); assert.ok(node.classList.contains('landed') && node.classList.contains('jackpot'));
  assert.deepEqual(log,['spin','stop0:5','stop1:5','stop2:5','land:5']);
  // The next roll starts with every reel unlocked.
  spin(slot,HOLD.jackpot+0.1); slot.push(roll(6,'acorns'));
  assert.deepEqual(lockedReels(node),[false,false,false]);
});

test('3.6.0 on a phone held upright the slot is the compact card (reels and one line, no detail); reduced motion still lands at once',t=>{
  const phone=slotRig(t,{compact:true});
  phone.slot.push(roll(1,'dmg'));
  assert.ok(phone.node.classList.contains('compact'));
  assert.equal(phone.node.getAttribute('role'),'status'); assert.equal(phone.node.getAttribute('aria-atomic'),'true');
  const desk=slotRig(t);
  desk.slot.push(roll(1,'dmg'));
  assert.ok(!desk.node.classList.contains('compact'));
  // Reduced motion: no spin and no reel clicks, the result at once (a 777's sevens locked), still compact on a phone.
  const calm=slotRig(t,{reduced:true,compact:true,stops:true});
  calm.slot.push(roll(2,'jackpot','jackpot',[{kind:'fever',amount:6},{kind:'acorns',amount:900}]));
  assert.deepEqual(calm.log,['land:2']);
  assert.ok(calm.node.classList.contains('landed') && calm.node.classList.contains('compact'));
  assert.deepEqual(lockedReels(calm.node),[true,true,true]);
  // The card tells the HUD when it comes up (ui/index.js places a compact card under the band then), once a roll, before it shows and spins.
  const told=slotRig(t,{compact:true,opens:true});
  told.slot.push(roll(3,'dmg')); told.slot.push(roll(4,'rate','normal',[{kind:'rate',amount:0.05}]));
  const seenHidden=[], first=makeSlot({reduced:{matches:false},covered:()=>false,compact:{matches:true},onOpen:()=>seenHidden.push(first.node.hidden)});
  first.push(roll(5,'dmg'));
  assert.deepEqual(seenHidden,[true],'told before it shows'); assert.equal(first.node.hidden,false);
  assert.deepEqual(told.log,['open:3','spin']);
  // (A waiting roll speeds the first one up, 2.2 times, and shortens its hold to 0.7 s.)
  spin(told.slot,STOPS.normal[2]/2.2+0.7+0.1);
  assert.deepEqual(told.log,['open:3','spin','land:3','open:4','spin']);
  // The wiring: the upright phone's media query (max-width 600 px) is the one the HUD's phone layout uses; the card's rules (style.css).
  const index=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8'), css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(index,/const upright=matchMedia\('\(max-width: 600px\) and \(min-height: 501px\), \(max-width: 600px\) and \(orientation: portrait\)'\)/);
  assert.match(index,/makeSlot\(\{reduced,covered,(?:wait:[^,]*,)?compact:upright,/);
  assert.match(css,/\.ag-slot\.compact \.ag-slot-detail \{display:none;\}/);
  // Its height, from the declarations the card is drawn with (a rule's later declaration wins, as in the browser): the card's borders and padding,
  // the reels' strip (its padding and a reel of 1em at its font size), the row gap and the line under it (the taller of the badge, with its
  // borders, and the caption). The plan's budget: at most 84 px.
  const rule=selector=>{
    const at=css.indexOf(selector+' {');
    assert.ok(at>=0,selector);
    return css.slice(at+selector.length+2,css.indexOf('}',at));
  };
  const prop=(body,name)=>{
    const all=[...body.matchAll(new RegExp('(?:^|[;{\\s])'+name+':([^;]+)','g'))];
    assert.ok(all.length,name);
    return all.at(-1)[1].trim();
  };
  const px=value=>{ assert.match(value,/^(-?[\d.]+px|0)$/); return Number.parseFloat(value); };
  const box=value=>{ const v=value.split(/\s+/).map(px); return {top:v[0],bottom:v[2]??v[0]}; };
  const card=rule('.ag-slot.compact'), reels=rule('.ag-slot.compact .ag-slot-reels'), reel=rule('.ag-slot.compact .ag-slot-reel');
  const badge=rule('.ag-slot.compact .ag-slot-badge, .ag-slot.compact.jackpot .ag-slot-badge');
  const caption=rule('.ag-slot.compact .ag-slot-caption, .ag-slot.compact.jackpot .ag-slot-caption');
  const border=px(prop(card,'border-width')), pad=box(prop(card,'padding')), rowGap=px(prop(card,'gap').split(/\s+/)[0]);
  const strip=box(prop(reels,'padding')), reelSize=px(prop(reel,'font-size'));
  const line=Math.max(px(prop(badge,'line-height'))+2*px(prop(badge,'border-width')),px(prop(caption,'line-height')));
  const height=2*border+pad.top+pad.bottom+strip.top+strip.bottom+reelSize+rowGap+line;
  assert.equal(reelSize,56); assert.equal(px(prop(caption,'font-size')),15); assert.equal(px(prop(badge,'font-size')),15);
  assert.ok(height<=84,'the compact card is '+height+' px tall');
  assert.equal(height,83);
  // The card stands under the band: at least 140 px down, lower when the band's measured bottom (--slot-below) is, never past 45% of the height;
  // with a boss warning up, at least 236 px down. Measured only when the card comes up or the band changes shape (not every frame).
  assert.equal(prop(card,'top'),'clamp(calc(var(--safe-t) + 140px),var(--slot-below,0px),45dvh)');
  assert.match(css,/#ui\.ag-boss-visible \.ag-slot\.compact \{top:max\(calc\(var\(--safe-t\) \+ 236px\),min\(var\(--slot-below,0px\),45dvh\)\);\}/);
  assert.match(index,/onOpen:\(\)=>placeSlot\(true\)/);
  assert.match(index,/function placeSlot\(opening=false\) \{\n    if\(!upright\.matches \|\| \(!opening && slot\.node\.hidden\)\) return;\n    const below=Math\.ceil\(band\.getBoundingClientRect\(\)\.bottom-game\.getBoundingClientRect\(\)\.top\+6\);/);
  assert.match(index,/if\(shape!==bandShape\) \{bandShape=shape;placeSlot\(\);\}/);
  // No transition of its place with reduced motion.
  assert.match(css,/@media \(prefers-reduced-motion:reduce\) \{[^@]*\.ag-slot\.compact \{transition:none;\}/);
});

test('3.6.0 the 777 show runs on the jackpot tier only: its own gold flash, the badge stands, pooled coins fall; the flash setting off flashes nothing',t=>{
  const coinsShown=show=>show.children.filter(n=>n.classList.contains('ag-slot-coin') && !n.hidden).length;
  const parts=[{kind:'fever',amount:6},{kind:'acorns',amount:900}];
  // Each show's flash: the first frame's opacity of the flash layer's animation.
  const watch=rig=>{ const seen=[], flash=rig.slot.show.querySelector('.ag-slot-flash');
    flash.animate=frames=>{ seen.push(frames[0].opacity); return {cancel() {}}; }; return seen; };
  const desk=slotRig(t), deskFlash=watch(desk);
  assert.equal(desk.slot.show.hidden,true);
  assert.equal(desk.slot.show.children.filter(n=>n.classList.contains('ag-slot-coin')).length,SHOW.coins.desktop);
  assert.equal(desk.slot.show.querySelector('.ag-slot-777').textContent,slotBadge('jackpot'));
  // A big prize and an ordinary one: no show.
  desk.slot.push(roll(1,'dmg','big')); spin(desk.slot,STOPS.big[2]+0.05);
  assert.ok(desk.node.classList.contains('landed')); assert.equal(desk.slot.show.hidden,true);
  spin(desk.slot,HOLD.big+0.1);
  assert.deepEqual(deskFlash,[]);
  desk.slot.push(roll(2,'jackpot','jackpot',parts)); spin(desk.slot,STOPS.jackpot[2]-0.05);
  assert.equal(desk.slot.show.hidden,true,'not before the 777 lands');
  spin(desk.slot,0.1);
  assert.equal(desk.slot.show.hidden,false); assert.equal(coinsShown(desk.slot.show),SHOW.coins.desktop);
  assert.deepEqual(deskFlash,[SHOW.edge],'the 777 flashes its own layer');
  spin(desk.slot,Math.max(SHOW.badge,SHOW.fall)+0.05);
  assert.equal(desk.slot.show.hidden,true); assert.equal(coinsShown(desk.slot.show),0);
  // A phone drops fewer coins, held upright or not (a 60 Hz phone held sideways is a phone too: the renderer's test, a coarse pointer or a
  // short side of 600 px at most); the busy look (a 30 Hz phone, or the renderer's crowded rung) fewer still; reduced motion none.
  for (const [setup,want] of [[{compact:true},SHOW.coins.phone],[{handheld:true},SHOW.coins.phone],[{compact:true,handheld:true},SHOW.coins.phone]]) {
    const phone=slotRig(t,setup);
    phone.slot.push(roll(3,'jackpot','jackpot',parts)); spin(phone.slot,STOPS.jackpot[2]+0.05);
    assert.equal(coinsShown(phone.slot.show),want,JSON.stringify(setup));
  }
  for (const busy of ['ag-lean','ag-crowded']) for (const setup of [{},{handheld:true}]) {
    const lean=slotRig(t,setup);
    globalThis.document.documentElement={classList:{contains:name=>name===busy}};
    lean.slot.push(roll(4,'jackpot','jackpot',parts)); spin(lean.slot,STOPS.jackpot[2]+0.05);
    assert.equal(coinsShown(lean.slot.show),SHOW.coins.lean,busy);
  }
  const calm=slotRig(t,{reduced:true}), calmFlash=watch(calm);
  calm.slot.push(roll(5,'jackpot','jackpot',parts));
  assert.equal(calm.slot.show.hidden,false); assert.equal(coinsShown(calm.slot.show),0);
  assert.deepEqual(calmFlash,[SHOW.edgeCalm],'reduced motion flashes faintly');
  const dark=slotRig(t,{noFlash:()=>true}), darkFlash=watch(dark);
  dark.slot.push(roll(6,'jackpot','jackpot',parts)); spin(dark.slot,STOPS.jackpot[2]+0.05);
  assert.equal(dark.slot.show.hidden,false); assert.deepEqual(darkFlash,[],'the flash setting off: no flash');
  // A card or a menu over the field ends the show at once; so does a run change.
  let cover=false;
  const held=slotRig(t,{covered:()=>cover});
  held.slot.push(roll(7,'jackpot','jackpot',parts)); spin(held.slot,STOPS.jackpot[2]+0.05);
  assert.equal(held.slot.show.hidden,false);
  cover=true; held.slot.sync(1/60);
  assert.equal(held.slot.show.hidden,true); assert.equal(coinsShown(held.slot.show),0);
  assert.deepEqual(SHOW,{edge:0.6,edgeCalm:0.28,flash:0.45,fall:1.4,badge:1.6,coins:{desktop:24,phone:14,lean:8}});
  // 3.6.0 review: the 777's fever holds the gold edge at full opacity (.ag-gold-edge.active), so flashing that edge from 0.6 was a dip below what it
  // already showed: the 777 flashes its own layer, a stronger gold than the edge's (its rim more opaque), over it. A big prize still flashes the
  // edge (3.0.9), from 0.87 of the edge's fainter gold: the 777's flash is the brighter one.
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(css,/\.ag-gold-edge\.active \{opacity:1;\}/);
  const rim=selector=>{ const body=css.slice(css.indexOf(selector+' {')); const stops=[...body.slice(0,body.indexOf('}')).matchAll(/#[0-9a-f]{6}([0-9a-f]{2})/g)];
    return Number.parseInt(stops.at(-1)[1],16)/255; };
  // 3.6.0 review: a big prize flashes its own layer too now (.ag-gold-flash, luck.js jackpot), from 0.87 of its gold.
  assert.ok(SHOW.edge*rim('.ag-slot-flash')>0.87*rim('.ag-gold-flash'),'the 777 flash outshines a big prize\'s');
  assert.ok(SHOW.edge*rim('.ag-slot-flash')>rim('.ag-gold-edge'),'and the fever\'s lit edge under it');
  assert.match(css,/\.ag-no-flash \.ag-slot-flash \{display:none;\}/);
  // The wiring: a 777 plays its own fanfare and leaves the edge alone; a big prize keeps 3.0.9's flash; each reel's stop clicks.
  const index=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  assert.match(index,/onCrateResult\?\.\(roll\.tier==='jackpot' \? 'slotJackpot' :/);
  assert.match(index,/if \(roll\.tier==='jackpot'\) haptic\(60\);\n\s*else if \(roll\.tier==='big' && !reduced\.matches\) \{luck\.jackpot\(\);haptic\(36\);\}/);
  assert.match(index,/noFlash:\(\)=>root\.classList\.contains\('ag-no-flash'\)/);
  assert.match(index,/const handheld=matchMedia\('\(pointer: coarse\), \(max-width: 600px\), \(max-height: 600px\)'\);/);
  assert.match(index,/makeSlot\(\{reduced,covered,(?:wait:[^,]*,)?compact:upright,phone:handheld,/);
  // The renderer's own test of a phone is the same one; it marks the crowded rung on the page as it does the lean look.
  const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8'), renderer=readFileSync(new URL('../src/view/renderer.js',import.meta.url),'utf8');
  assert.match(main,/mobile: matchMedia\('\(pointer: coarse\)'\)\.matches \|\| Math\.min\(innerWidth, innerHeight\) <= 600/);
  assert.match(renderer,/const crowded = level === 6;\n\s*if \(crowded !== this\.crowded\) globalThis\.document\?\.documentElement\?\.classList\.toggle\('ag-crowded', crowded\);/);
  assert.match(index,/onStop:\(i,roll\)=>onCrateResult\?\.\(roll\.tier==='jackpot' \? 'reelLock' : 'reelStop'\)/);
  assert.match(index,/game\.append\(starReels\.node,starReels\.mark,slot\.show,slot\.node\)/);
  const audio=readFileSync(new URL('../src/audio/index.js',import.meta.url),'utf8');
  assert.match(audio,/'starJackpot', 'reelStop', 'reelLock', 'slotJackpot'\]\.map/);
  // Plan B: each 7 locks with a click (reelLock: the stop's knock and a bell over it), and no slot voice is louder than the star jackpot's salute.
  const voices=name=>{ const gains=[]; effects[name]({tone:(f,d,g)=>gains.push(g),noise:(f,d,g)=>gains.push(g)}); return gains; };
  const loudest=name=>Math.max(...voices(name));
  assert.equal(voices('reward-reelStop').length,2,'a plain stop is one knock (its tone and its noise)');
  assert.ok(voices('reward-reelLock').length>voices('reward-reelStop').length,'a 7 locking says more than a plain stop');
  for (const name of ['reward-reelStop','reward-reelLock','reward-slotJackpot']) assert.ok(loudest(name)<=loudest('reward-starJackpot'),name);
});

// 3.6.0 review: the sim pays a crate at once, so the fever's gauge, the gold edge, the '피버!' line, the fever's sound and the field's 777 pillar all
// told the prize while the third reel still turned. They wait for the reels now, as the buff chips do (and as a star's result waits for its reel).
test('3.6.0 a fever a slot roll wins, and the field\'s tier burst, wait for its reels to land',t=>{
  const parts=[{kind:'fever',amount:10},{kind:'acorns',amount:900}];
  const {slot}=slotRig(t);
  assert.equal(slot.holds('fever'),false);
  slot.push(roll(1,'jackpot','jackpot',parts)); slot.push(roll(2,'dmg'));
  assert.equal(slot.holds('fever'),true); assert.equal(slot.holds('dmg'),true); assert.equal(slot.holds('rate'),false);
  spin(slot,STOPS.jackpot[2]+0.05);
  assert.equal(slot.holds('fever'),false,'landed: the fever is told'); assert.equal(slot.holds('dmg'),true,'the next roll still waits');
  // The gauge and the edge: a fever that starts with a spinning roll stays dark until it lands; one already lit stays lit.
  const root=new Element('div'), gauge=child(root,'div','ag-fever'), edge=child(root,'div','ag-gold-edge');
  child(gauge,'i'); child(gauge,'b'); child(gauge,'small');
  const hud=makeLuckHud(root,{matches:false}), fever={gauge:0,t:10};
  hud.sync(fever,true);
  assert.ok(!gauge.classList.contains('active') && !edge.classList.contains('active'));
  assert.equal(gauge.getAttribute('aria-valuetext'),feverFill+' · 0%');
  hud.sync(fever,false);
  assert.ok(gauge.classList.contains('active') && edge.classList.contains('active'));
  hud.sync({gauge:0,t:9},true);
  assert.ok(gauge.classList.contains('active'),'a lit fever is not put out by the next crate');
  // The wiring: the notice queue holds a fever line, the HUD syncs the gauge with the hold, the audio leaves a crate's fever to the slot's landing
  // sound, and the view bursts the tier when the reels land (main.js onSlotLand → view.slotLanded), the opening itself with the plain burst.
  const index=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  assert.match(index,/if\(n\.kind==='fever' && slot\.holds\('fever'\)\) return false;/);
  assert.equal(index.match(/luck\.sync\(live\.fever,slot\.holds\('fever'\)\)/g).length,2);
  assert.ok(!/luck\.sync\(live\.fever\)/.test(index));
  // The sim reports a crate's fever before its crateRoll (tests/slot.test.mjs): the fever case only notes it, and the gauge is told after the whole
  // batch, once the slot holds the roll (told at the fever event, it lit before the push, and a lit fever stays lit).
  const feverCase=index.slice(index.indexOf("case 'fever':"),index.indexOf("case 'kill':"));
  assert.ok(!/luck\.sync/.test(feverCase) && /feverSeen=true;/.test(feverCase));
  assert.ok(index.indexOf("case 'crateRoll':slot.push(e);")<index.indexOf("if(feverSeen) luck.sync(live.fever,slot.holds('fever'));"));
  assert.match(index,/\n    if\(feverSeen\) luck\.sync\(live\.fever,slot\.holds\('fever'\)\);\n/);
  assert.match(index,/onSlotLand\?\.\(roll\.tier\);/);
  const audio=readFileSync(new URL('../src/audio/index.js',import.meta.url),'utf8');
  assert.match(audio,/const cue = slotFever\(events\) \? null : feverStarts\.get\(e\);/);
  const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
  assert.match(main,/onSlotLand: tier => \{ if \(!paused && !onTitle\) view\?\.slotLanded\(tier\); \},/);
  const view=readFileSync(new URL('../src/view/index.js',import.meta.url),'utf8');
  const opening=view.slice(view.indexOf("case 'crateOpen':"),view.indexOf("case 'crateExpire':"));
  assert.ok(!/tier|levelUp|ring/.test(opening),'the opening burst does not tell the tier');
  assert.match(view,/if \(slotLand\) \{ slotBurst\(slotLand, s\.hero\); slotLand = null; \}/);
  assert.match(view,/if \(tier === 'jackpot'\) fx\.levelUp\(h\.x, h\.z\);/);
});

test('3.6.0 a 777 that found buffs at their caps says it paid them as acorns, on the caption a phone shows too',()=>{
  const parts=[{kind:'cheap',amount:3},{kind:'fever',amount:6},{kind:'acorns',amount:1050}];
  const capped=roll(5,'jackpot','jackpot',parts);
  capped.capped=3;
  assert.equal(CAPPED_LINE,'버프가 가득해서 도토리로 드려요');
  assert.equal(CAPPED_CAPTION,'넘친 버프는 도토리가 돼요!');
  // 3.6.0 review: with some buffs full the caption said '모두 강해져요!' (the full ones did not grow), and a phone's compact card shows no detail line:
  // the caption says it now, and the detail line no longer repeats it.
  assert.equal(slotCaption(capped),CAPPED_CAPTION);
  assert.equal(slotDetail(capped),'강화 20% 할인 ×3 · 피버 6초 · 도토리 1,050개');
  const one=roll(8,'jackpot','jackpot',[{kind:'dmg',amount:0.05},{kind:'rate',amount:0.05},{kind:'cheap',amount:3},...parts.slice(1)]);
  one.capped=1;
  assert.equal(slotCaption(one),CAPPED_CAPTION);
  // Every buff full: nothing grew, so the caption is the rain, and the detail line says why.
  const full=roll(6,'jackpot','jackpot',[{kind:'fever',amount:6},{kind:'acorns',amount:1200}]);
  full.capped=4;
  assert.equal(slotCaption(full),'도토리 비가 쏟아져요!');
  assert.equal(slotDetail(full),CAPPED_LINE+' · 피버 6초 · 도토리 1,200개');
  // Without `capped` (3.6.0's slot, stages 1-2 and endless waves 1-24, or no buff full) the lines are as they were.
  assert.equal(slotCaption(roll(7,'jackpot','jackpot',parts)),'모두 강해져요!');
  assert.ok(!slotDetail(roll(7,'jackpot','jackpot',parts)).includes(CAPPED_LINE));
  // The captions are short enough for the compact card's one line beside the badge at 15 px (style.css: no wider than the screen less 16 px; 360 px
  // phones); the detail line (desktop and landscape only) has more room.
  for (const text of [CAPPED_CAPTION,'도토리 비가 쏟아져요!','모두 강해져요!']) assert.ok(!/[?]/.test(text) && text.length<=16,text);
  assert.ok(CAPPED_LINE.length<=26);
});

test('3.6.0 an opened crate takes back its waiting 보급 notice: the strip never says "24초 안에" about a crate already open',()=>{
  const index=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  assert.match(index,/const crateNotice=n=>n\.id==='crate';/);
  assert.match(index,/case 'crateRoll':slot\.push\(e\);notices\.drop\(crateNotice\);break;/);
  assert.match(index,/case 'crateDrop': \{\n\s*const known=again\('crate'\),within=Math\.round\(e\.ttl \?\? K\.CRATE\.ttl\)\+'초 안에';\n\s*enqueue\('보급이 떨어졌어요!',known \? within\+' 주워요' : '반짝이는 빛기둥으로 달려가요 · '\+within,'crate','jackpot'/);
  // Through the strip: a boss line shows, the crate's line waits behind it; the crate is opened and its line is gone, the other waiting line stays.
  const shown=[];
  const q=makeNoticeQueue({allowed:()=>true,show:n=>shown.push(n.title),hide() {},now:()=>0,schedule:()=>0,cancel() {}});
  q.enqueue('두더지 왕이 왔어요!','','moleking','boss');
  q.update();
  q.enqueue('보급이 떨어졌어요!','반짝이는 빛기둥으로 달려가요 · 24초 안에','crate','jackpot',{duration:2600,ttl:7000});
  q.enqueue('웨이브 3 시작!','','barn');
  q.drop(n=>n.id==='crate');
  assert.deepEqual(q.waiting.map(n=>n.title),['웨이브 3 시작!']);
  assert.equal(q.current.title,'두더지 왕이 왔어요!');
  // A crate line already on the strip ends at once, and the next one shows.
  const strip=makeNoticeQueue({allowed:()=>true,show:n=>shown.push(n.title),hide() {},now:()=>0,schedule:()=>0,cancel() {}});
  strip.enqueue('보급이 떨어졌어요!','반짝이는 빛기둥으로 달려가요 · 24초 안에','crate','jackpot',{duration:2600,ttl:7000});
  strip.update();
  strip.enqueue('웨이브 3 시작!','','barn');
  assert.equal(strip.current.title,'보급이 떨어졌어요!');
  strip.drop(n=>n.id==='crate');
  assert.equal(strip.current.title,'웨이브 3 시작!');
  assert.deepEqual(strip.waiting,[]);
});

// 3.2.0 round 2: a count of health or damage of 10,000 or more reads in Korean units (data/units.js). One pure formatter, its boundaries, and the places it is used.
test('compact numbers: below 10,000 unchanged, then 만 and 억 with one decimal under ten of the unit and none above', () => {
  const read = (value, plain) => compact(value, plain);
  // below 10,000 the caller's own format, untouched ('9999' in a number label, '9,999' on the sheet)
  assert.equal(read(0), '0');
  assert.equal(read(1), '1');
  assert.equal(read(9999), '9999');
  assert.equal(read(9999, n => n.toLocaleString('ko-KR')), '9,999');
  assert.equal(read(0.3), '0.3');
  // 10,000 and up: 만, one decimal under 10만 (a trailing .0 is dropped)
  assert.equal(read(10000), '1만');
  assert.equal(read(12000), '1.2만');
  assert.equal(read(12345), '1.2만');
  assert.equal(read(60333), '6만');
  assert.equal(read(99949), '10만', 'rounds up into the next step, never 10.0만');
  assert.equal(read(99999), '10만');
  // 100,000 and up: whole 만
  assert.equal(read(100000), '10만');
  assert.equal(read(151721), '15만');
  assert.equal(read(1234567), '123만');
  assert.equal(read(98765432), '9877만');
  assert.equal(read(99999999), '1억', 'rounds into 억, never 10000만');
  // 억: one decimal under 10억, whole above
  assert.equal(read(100000000), '1억');
  assert.equal(read(123456789), '1.2억');
  assert.equal(read(999999999), '10억');
  assert.equal(read(1234567890), '12억');
  assert.equal(read(1.5e12), '1.5조');
  // a fractional value is rounded first: 9,999.5 is the first to read as 1만
  assert.equal(read(9999.4), '9999.4');
  assert.equal(read(9999.5), '1만');
  assert.equal(read(12345.67), '1.2만');
  // negative values keep their sign in front
  assert.equal(read(-12345), '-1.2만');
  assert.equal(read(-100000000), '-1억');
  assert.equal(read(-9999), '-9999');
  // not a number reads as zero
  assert.equal(read(NaN), '0');
  assert.equal(read(Infinity), '0');
  assert.equal(read(undefined), '0');
  // the sheet's variant: grouped below 10,000
  assert.equal(big(9999), '9,999');
  assert.equal(big(60333), '6만');
  assert.equal(big(1234567890), '12억');
});

test('damage numbers, the ember\'s sum and a blast total read in Korean units from 10,000; a bite, an acorn amount and a level keep their format', () => {
  const ns = new Numbers(null, { project: (x, y, z, out) => Object.assign(out, { x: 100 + x, y: 300 + y * 10 - z, onScreen: true }) }, true, stubCanvas());
  ns.resize(390, 844);
  ns.setBudget(false);
  const texts = () => { ns.update(0.016); ns.draw(); return ns.snapshot().filter(l => l.style !== 'star').map(l => l.text); };
  ns.add(1, 60333, 0, 1, 0, 'crit', false, 0, false, false, false, undefined, null);
  ns.add(2, 151721, 5, 1, 0, 'normal');
  ns.add(3, 9999, 10, 1, 0, 'normal');
  ns.add(4, 12345, 15, 1, 0, 'burn', false, 0, false, false, false, 0.2);
  ns.add(5, 123456789, 20, 1, 0, 'normal', false, 0, false, false, true);
  const blast = { x: 30, z: 0 };
  ns.addBlast(blast, 40000, 1, 'crit', false, 1e6, false);
  ns.addBlast(blast, 30000, 1, 'crit', false, 1e6, false);
  ns.add('barn', 25, 40, 1, 0, 'bite');
  ns.add(6, 25000, 45, 1, 0, 'gold');
  ns.add(7, 5, 50, 1, 0, 'upgrade');
  const shown = texts();
  for (const text of ['치명! 6만', '15만', '9999', '불씨 1.2만', '1.2억', '치명! 7만', '곳간 −25', '+25000', 'Lv 5!']) assert.ok(shown.includes(text), text + ' in ' + shown.join(' | '));
  // the glyphs for the units are in the atlas from the start
  for (const ch of '만억조') assert.ok(PRELOAD.includes(ch), ch + ' is painted with the rest, once');
  const counts = {}, painted = new Numbers(null, { project: () => ({ x: 1, y: 1, onScreen: true }) }, true, stubCanvas(counts));
  const before = counts.text;
  painted.resize(390, 844);
  painted.add(1, 60333, 0, 1, 0, 'crit', false, 0, false, false, false, undefined, null);
  painted.update(0.016); painted.draw();
  assert.equal(counts.text, before, 'a first 치명! 6만 paints no glyph');
});

// The characters a woff2 file has a glyph for (its cmap, format 4 or 12), read without a font library: the header, the table directory (the tables are
// one brotli stream, cmap among them), then the cmap's segments.
function woff2Chars(file) {
  const b = readFileSync(new URL(file, import.meta.url)), tables = b.readUInt16BE(12);
  let at = 48;
  const base128 = () => { let v = 0; for (let i = 0; i < 5; i++) { const byte = b[at++]; v = v * 128 + (byte & 127); if (!(byte & 128)) break; } return v; };
  const list = [];
  for (let i = 0; i < tables; i++) {
    const flags = b[at++], index = flags & 63, version = flags >> 6;
    if (index === 63) at += 4;
    const length = base128(), transformed = (index === 10 || index === 11) ? version === 0 : version !== 0;
    list.push({ index, stored: transformed ? base128() : length });
  }
  const data = brotliDecompressSync(b.subarray(at, at + b.readUInt32BE(20)));
  let offset = 0;
  for (const t of list) { if (t.index === 0) break; offset += t.stored; }
  const cmap = data.subarray(offset), has = new Set();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const sub = cmap.subarray(cmap.readUInt32BE(4 + i * 8 + 4)), format = sub.readUInt16BE(0);
    if (format === 4) {
      const n = sub.readUInt16BE(6) / 2, end = 14, start = end + 2 * n + 2, delta = start + 2 * n, range = delta + 2 * n;
      for (let s = 0; s < n; s++) for (let c = sub.readUInt16BE(start + 2 * s); c <= sub.readUInt16BE(end + 2 * s) && c < 0xffff; c++) {
        const r = sub.readUInt16BE(range + 2 * s), g = r ? sub.readUInt16BE(range + 2 * s + r + 2 * (c - sub.readUInt16BE(start + 2 * s))) : 1;
        if (g) has.add(c);
      }
    } else if (format === 12) {
      for (let g = 0; g < sub.readUInt32BE(12); g++) for (let c = sub.readUInt32BE(16 + 12 * g); c <= sub.readUInt32BE(20 + 12 * g); c++) has.add(c);
    }
  }
  return has;
}

test('the HUD font subset has every glyph the number atlas paints that the full Jua has (the canvas has no lazy fallback: 억 was drawn in another font)', () => {
  const full = woff2Chars('../public/jua.woff2'), hud = woff2Chars('../src/ui/jua-hud.woff2');
  assert.ok(full.size > hud.size && hud.size > 300, 'the reader finds the subset inside the full face (' + hud.size + ' of ' + full.size + ')');
  for (const ch of '만억조씨불') assert.ok(hud.has(ch.codePointAt(0)), ch + ' is in the HUD subset');
  const missing = [...PRELOAD].filter(ch => !(ch in SHAPES) && full.has(ch.codePointAt(0)) && !hud.has(ch.codePointAt(0)));
  assert.deepEqual(missing, [], 'rebuild the subset: python3 scripts/subset-font.py');
  // 3.5.0 review: the guests' words (쇠똥구리, 청개구리, 삽, 헐떡여요) were missing, so the phone fetched the whole face mid-run the first time they showed.
  for (const file of ['../src/data/text.js', '../src/data/enemies.js', '../src/ui/world.js', '../src/ui/screens.js']) {
    const gaps = [...new Set(readFileSync(new URL(file, import.meta.url), 'utf8'))].filter(ch => full.has(ch.codePointAt(0)) && !hud.has(ch.codePointAt(0)));
    assert.deepEqual(gaps, [], file + ': rebuild the subset: python3 scripts/subset-font.py');
  }
});

// A canvas whose 2D context only counts what is asked of it: the glyph atlas paints through it, nothing else does.
function stubCanvas(counts = {}) {
  return () => ({
    width: 1, height: 1,
    getContext: () => ({
      clearRect() {}, measureText: text => ({ width: text.length * 12 }), beginPath() {}, moveTo() {}, lineTo() {},
      quadraticCurveTo() {}, closePath() {}, stroke() {}, fill() {},
      strokeText() { counts.text = (counts.text ?? 0) + 1; }, fillText() { counts.text = (counts.text ?? 0) + 1; },
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    }),
  });
}

test('a full mobile number pool preserves blast sums, boss hits, bites, purchases and multi-kills', () => {
  const ns = new Numbers(null, { project: () => ({x: 160, y: 480, onScreen: true}) }, true, stubCanvas());
  ns.setBudget(true);
  ns.resize(390, 844);
  const texts = () => ns.snapshot().map(label => label.text);
  ns.add(999,0.3,1,1,2,'normal');
  ns.update(1/60); ns.draw();
  assert.ok(texts().includes('0.3'));
  ns.update(2); ns.draw();
  assert.equal(ns.glyphs, 0, 'nothing is drawn once every label has faded');
  const blast = {x: 1, z: 2};
  for (let id = 0; id < 250; id++) {
    ns.add(id, 1, 1, 1, 2, 'normal');
    ns.addBlast(blast, 2, 1, id === 249 ? 'crit' : 'normal', false, 100, false);
  }
  ns.add(260, 37, 1, 1, 2, 'normal', false, 150, false, false, true);
  ns.add('barn', 0.5, 1, 1, 2, 'bite');
  ns.add('barn', 1, 1, 1, 2, 'bite');
  ns.add(380, 3, 1, 1, 2, 'starUp');
  ns.add({}, 12, 1, 1, 2, 'multi');
  ns.update(1 / 60);
  ns.draw();
  assert.ok(ns.active <= 28);
  for (const text of ['498', '치명! 2', '37', '곳간 −1.5', '★3!', '×12!']) assert.ok(texts().includes(text), text);
  const first = ns.glyphs;
  assert.ok(first > 0 && first % 2 === 0, 'every glyph is an outline quad and a fill quad');
  ns.draw();
  assert.equal(ns.glyphs, first);
  ns.update(2);
  ns.draw();
  assert.equal(ns.glyphs, 0);
  ns.starMarks.push({x: 1, y: 1, z: 2, count: 4});
  ns.draw();
  assert.deepEqual(texts(), ['★4']);
  assert.equal(ns.glyphs, 4, 'two glyphs, outline and fill');
  ns.reset();
  assert.equal(ns.glyphs, 0);
  // 6.0.0 two animals of one knot sum into one number; two apart keep their own.
  for (const [id,x] of [[700,20],[701,1],[702,30],[703,20]]) ns.add(id,123,x,1,2,'normal');
  ns.draw();
  assert.equal(ns.pool.filter(n=>n.active && n.text==='246').length,1,'the two at one spot');
  const same=ns.pool.filter(n=>n.active && n.text==='123');
  assert.equal(same.length,2,'the two apart each show their own 123');
  assert.equal(same[0].layout,same[1].layout,'and share one glyph layout');
});

test('winter snow emits at normal motion and stays still at reduced motion at both play speeds',()=>{
  for (const chapter of [6,7,8]) for (const speed of [1,2]) for (const reduced of [false,true]) {
    const flakes=[];
    const fx={feel:new Feel(reduced),particle:kind=>flakes.push(kind)};
    for (let i=0;i<60;i++) emitSnow(fx,{chapter},speed/60,{x:0,z:0});
    assert.deepEqual(flakes,Array(reduced ? 0 : 15*speed).fill('snow'));
  }
});

test('a late practice split displays stage eight in both the victory panel and the received card',t=>{
  setupDom(t);
  const s=createSim().state;
  Object.assign(s,{chapter:8,phase:'victory'});
  Object.assign(s.run,{practice:true,practiceStart:8});
  s.stats.chapterTimes=[251];
  const api={state:()=>s,settings:{},clear(){},mvp:{chapters:{8:{family:'sling'}}}};
  const overlay=new Element('div'), screens=makeScreens(overlay,new Element('div'),api);
  screens.sync(s,60);
  assert.match(overlay.querySelector('.ag-splits').firstChild.textContent,/스테이지 8 · 4:11/);
  location.hash=new URL(recordLink(runRecord(s,''),'https://example.test')).hash;
  const received=new Element('div');
  makeScreens(received,new Element('div'),api).showTitle({});
  assert.ok(received.find(n=>n.textContent==='스테이지 8'));
  assert.ok(!received.find(n=>n.textContent==='스테이지 1'));
});

// ---- 3.0.7: admin mode, the 초소 설명 panel, and the site lines of the briefing ----
const words=node=>typeof node==='string' ? node : [node.textContent,...node.children.map(words)].filter(Boolean).join(' ');
const press=(code,target={})=>({code,target,repeat:false,preventDefault() {}});
function storage(t,initial) {
  const data=new Map(initial ? Object.entries(initial) : []);
  globalThis.localStorage={getItem:k=>data.get(k) ?? null,setItem:(k,v)=>{data.set(k,String(v));},removeItem:k=>{data.delete(k);}};
  t.after(()=>{ delete globalThis.localStorage; });
  return data;
}
function menuFor(sim,t,settings={}) {
  setupDom(t);
  const calls=[], game=new Element('div'), overlay=new Element('div'), toasts=[];
  const screens=makeScreens(overlay,game,{state:()=>sim.state,command:cmd=>sim.cmd(cmd),settings,clear() {},toast:m=>toasts.push(m),
    setting:(key,value)=>saveSetting(settings,key,value),menu:m=>{calls.push(m.action);if(m.action==='resume') screens.setPaused(false);}});
  return {screens,overlay,game,calls,toasts,settings};
}
const buttonNamed=(overlay,name)=>overlay.find(n=>n.tag==='button' && n.textContent===name);

test('only admin mode plays at 2×: 1.5× is gone and a saved fast pace falls back to 1 without it',t=>{
  assert.deepEqual([...PACES],[1,2]);
  const data=storage(t);
  assert.deepEqual([loadSettings().pace,loadSettings().admin],[1,false]);
  for (const [saved,pace] of [[{pace:1.5},1],[{pace:2},1],[{pace:2,admin:false},1],[{pace:1.5,admin:true},1],[{pace:2,admin:true},2],[{pace:7,admin:true},1]]) {
    data.set('acorn-guard-settings-v1',JSON.stringify(saved));
    const loaded=loadSettings();
    assert.equal(loaded.pace,pace,JSON.stringify(saved));
    assert.equal(paceOf(loaded),pace);
  }
  assert.equal(paceOf({pace:2}),1);
  assert.equal(paceOf({admin:true,pace:2}),2);
  assert.equal(paceOf({admin:true,pace:1.5}),1);
  assert.equal(paceOf(undefined),1);
  // Saving: the pace setting needs admin mode, and turning admin off puts it back to 1×, on this device.
  data.clear();
  const settings=loadSettings();
  saveSetting(settings,'pace',2);
  assert.equal(settings.pace,1);
  saveSetting(settings,'admin',true);
  saveSetting(settings,'pace',2);
  assert.deepEqual([settings.admin,settings.pace],[true,2]);
  assert.deepEqual(loadSettings(),{...settings,nick:''});
  saveSetting(settings,'pace',1.5);
  assert.equal(settings.pace,1);
  saveSetting(settings,'pace',2);
  saveSetting(settings,'admin',false);
  assert.deepEqual([settings.admin,settings.pace],[false,1]);
  const saved=JSON.parse(data.get('acorn-guard-settings-v1'));
  assert.deepEqual([saved.admin,saved.pace],[false,1]);
  assert.deepEqual([checkAdminPassword('0512'),checkAdminPassword(' 0512 '),checkAdminPassword('0513'),checkAdminPassword(''),checkAdminPassword(null),checkAdminPassword(512)],
    [true,true,false,false,false,false]);
});

test('settings: the admin row takes 0512, says so when the password is wrong, and shows the speed row only while on',t=>{
  storage(t);
  const sim=createSim({seed:1}), settings=loadSettings();
  const {screens,overlay,toasts}=menuFor(sim,t,settings);
  screens.setPaused(true);
  buttonNamed(overlay,'설정').click();
  assert.equal(screens.screen,'settings');
  const rows=()=>overlay.querySelector('.ag-settings-grid').children;
  assert.ok(!words(overlay).includes('빠르기'),'speed is not offered without admin mode');
  const admin=overlay.querySelector('.ag-admin'), field=admin.find(n=>n.tag==='input');
  assert.ok(words(admin).includes('관리자 모드'));
  assert.equal(field.type,'password');
  field.value='1234';
  buttonNamed(overlay,'켜기').click();
  assert.equal(settings.admin,false);
  assert.equal(overlay.querySelector('.ag-admin-note').textContent,'비밀번호가 달라요');
  assert.equal(field.value,'');
  assert.ok(!words(overlay).includes('빠르기'));
  field.value='0512';
  const enter=new Event('keydown');enter.key='Enter';
  field.dispatchEvent(enter);
  assert.equal(settings.admin,true);
  assert.deepEqual(toasts,['관리자 모드를 켰어요']);
  const pace=rows().find(n=>n.tag==='label' && words(n).includes('빠르기'));
  assert.ok(pace);
  assert.deepEqual(pace.find(n=>n.tag==='select').children.map(o=>o.textContent),['1배','2배']);
  assert.ok(words(overlay.querySelector('.ag-admin')).includes('켜짐'));
  // The choice sticks to this device.
  assert.equal(loadSettings().admin,true);
  settings.pace=2;
  buttonNamed(overlay,'끄기').click();
  assert.deepEqual([settings.admin,settings.pace],[false,1]);
  assert.ok(!words(overlay).includes('빠르기'));
  assert.ok(overlay.querySelector('.ag-admin').find(n=>n.tag==='input'));
});

test('the tower guide names every family with its roles, both branches and the synergy table, with nothing locked from stage 1',t=>{
  const sim=createSim({seed:1,holdIntro:true}), s=sim.state;
  const {screens,overlay}=menuFor(sim,t);
  s.phase='wave';
  screens.setPaused(true);
  screens.towerGuide('run');
  assert.equal(screens.screen,'towers');
  assert.equal(overlay.querySelector('.ag-heading').textContent,'초소 설명');
  const entries=overlay.querySelector('.ag-book-list').children;
  assert.equal(entries.filter(n=>n.classList.contains('ag-tower-entry')).length,TOWER_ORDER.length);
  for (const family of TOWER_ORDER) {
    const f=TOWERS[family], entry=entries.find(n=>n.classList.contains('ag-tower-entry') && words(n).includes(f.name));
    assert.ok(entry,f.name);
    const text=words(entry);
    assert.ok(text.includes(f.role),f.name+' says what it is for');
    assert.match(text,/에 강해요/);assert.match(text,/에 약해요/);
    for (const b of Object.values(f.branches)) assert.ok(text.includes(b.name+' · '+b.desc),b.name);
    // 3.4.0: the two new families say a little more (TOWER_BOOK); the old seven keep their card line.
    assert.equal(!!entry.find(n=>n.classList.contains('ag-book-more') && words(n).includes(TOWER_BOOK[family])),['dandelion','scarecrow'].includes(family),family);
    // 3.4.0 모든 초소를 처음부터: every family is open at stage 1, so no entry is dimmed or names a stage that opens it.
    assert.ok(s.unlocked.includes(family),family);
    assert.ok(!entry.classList.contains('locked'),family);
    assert.ok(!text.includes('스테이지에 열려요'),family);
  }
  const pairs=entries.filter(n=>n.classList.contains('ag-synergy'));
  assert.equal(pairs.length,SYNERGIES.length);
  SYNERGIES.forEach((syn,i)=>{assert.ok(words(pairs[i]).includes(syn.name));assert.ok(words(pairs[i]).includes(syn.text));});
  assert.ok(SYNERGIES.some(syn=>/감전/.test(syn.name)) && words(pairs.at(-1)).length>0);
  // 3.4.0 texts-codex: the 추락 (홀씨 그물) and 허수아비 지킴 (짚 허수아비) pairings close the table.
  const [drop,ward]=pairs.slice(-2).map(words);
  assert.ok(drop.includes('추락') && drop.includes('홀씨 그물'),drop);
  assert.ok(ward.includes('허수아비 지킴') && ward.includes('짚 허수아비'),ward);
  assert.ok(!overlay.find(n=>n.classList.contains('locked')),'a stage 1 run dims nothing');
  assert.ok(!words(overlay).includes('스테이지에 열려요'));
});

// 3.4.0 texts-codex: a scarecrow's panel says what it keeps and when it stands (from its model), and while it lies fallen, how long is left.
test('the tower panel says what a scarecrow keeps, how long it lies fallen, and counts down while it lies',()=>{
  const sim=createSim({seed:4242}), s=sim.state;
  sim.cmd({type:'skipIntro'});
  s.money=5000;
  const p=s.plots.find(q=>q.open && !q.towerId);
  Object.assign(s.hero,{x:p.padX,z:p.padZ});
  for (let k=0;k<120;k++) sim.step(DT);
  assert.equal(sim.cmd({type:'build',plotId:p.id,family:'scarecrow'})?.ok,true);
  const t=s.towers.find(q=>q.type==='scarecrow'), lv1=TOWERS.scarecrow.levels[0];
  assert.equal(sim.towerInfo(t.id).utility,wardWords(lv1).join(' · '));
  assert.match(sim.towerInfo(t.id).nextPreview.desc,/곁 6m 안의 초소 2곳을 지켜요 · 쓰러지면 14초 뒤 일어나요/);
  t.straw=6.4;
  assert.equal(sim.towerInfo(t.id).utility,'쓰러졌어요 · 7초 뒤 일어나요 · 수비대장이 곁에 가면 바로 일어나요');
});

test('closing the tower guide resumes a run it paused, and goes back to the menu when the player had paused',t=>{
  const sim=createSim({seed:1}), s=sim.state;
  const run=menuFor(sim,t);
  s.phase='wave';
  run.screens.setPaused(true);
  run.screens.towerGuide('run');
  run.screens.key(press('Escape'));
  assert.deepEqual(run.calls,['resume']);
  assert.equal(run.screens.screen,'');
  for (const code of ['KeyH','KeyP']) {
    run.calls.length=0;
    run.screens.setPaused(true);
    run.screens.towerGuide('run');
    run.screens.key(press(code));
    assert.deepEqual(run.calls,['resume'],code);
  }
  run.screens.setPaused(true);
  run.screens.towerGuide('run');
  buttonNamed(run.overlay,'닫고 이어서 지켜요').click();
  assert.equal(run.calls.at(-1),'resume');
  // Paused beforehand: H opens the guide from the pause menu; closing returns to that menu.
  run.calls.length=0;
  run.screens.setPaused(true);
  assert.equal(run.screens.screen,'pause');
  run.screens.key(press('KeyH'));
  assert.equal(run.screens.screen,'towers');
  assert.ok(buttonNamed(run.overlay,'돌아가기'));
  run.screens.key(press('Escape'));
  assert.equal(run.screens.screen,'pause');
  run.screens.key(press('KeyH'));buttonNamed(run.overlay,'돌아가기').click();
  assert.equal(run.screens.screen,'pause');
  assert.deepEqual(run.calls,[]);
  // The pause menu's own 안내서 carries the same book under the new name; its keyboard page names a number key for every family (3.4.0).
  buttonNamed(run.overlay,'하는 법 · 상성표 · 도감 · 겨울 규칙').click();
  assert.match(words(run.overlay),new RegExp('1~'+TOWER_ORDER.length+'로 초소 카드를 고르고'));
  buttonNamed(run.overlay,'초소 설명').click();
  assert.ok(run.overlay.find(n=>n.classList.contains('ag-synergy')));
  assert.equal(run.screens.screen,'guide');
});

// 3.2.2 (audit D14): the 안내서 has a page for what the late stages and the winter added, written from the data.
test('the guide\'s 겨울 규칙 page lists the ember, the roar, the last stand, the twist, the four rules, the supply and the keystones from the data',t=>{
  const sim=createSim({seed:1}), {screens,overlay}=menuFor(sim,t);
  screens.setPaused(true);
  buttonNamed(overlay,'하는 법 · 상성표 · 도감 · 겨울 규칙').click();
  buttonNamed(overlay,'겨울 규칙').click();
  assert.equal(screens.screen,'guide');
  const titles=[];
  overlay.find(n=>{ if(n.className==='ag-book-entry') titles.push(n.children.find(c=>c.tag==='h3')?.textContent ?? n.children.find(c=>c.tag==='h3')?.children?.[0]); return false; });
  assert.deepEqual(titles,WINTER_BOOK.map(w=>w.title));
  for (const name of ['불씨 포탄','대장의 함성','마지막 질주','눈보라','하늘 안개','철갑 눈','떼 지은 밤','녹는 길','겨울 보급','결단 카드']) assert.ok(titles.some(t=>t.includes(name)),name);
});
test('the 겨울 규칙 entries are built from the data constants and name real icons',()=>{
  const by=Object.fromEntries(WINTER_BOOK.map(w=>[w.title,w.body]));
  assert.match(by['불씨 포탄'],new RegExp(ABILITIES.mortar.text[0].replace(/[()·+.]/g,'\\$&')));
  assert.ok(by['대장의 함성'].includes(percent(ROAR.mult-1)+'%'));
  for (const n of [percent(LAST_STAND.at)+'%',LAST_STAND.brace+'초',LAST_STAND.run+'초',LAST_STAND.mult+'배','초속 '+LAST_STAND.cap+'m']) assert.ok(by['마지막 질주'].includes(n),n);
  assert.ok(by['겨울 징조와 눈보라'].includes(TWIST.wave+'번째') && by['겨울 징조와 눈보라'].includes(TWIST.breather+'초'));
  assert.ok(by['하늘 안개'].includes('+'+percent(TILT.skyHp-1)+'%') && by['철갑 눈'].includes('+'+TILT.ironArmor) && by['떼 지은 밤'].includes('+'+percent(TILT.swarmHp-1)+'%') && by['녹는 길'].includes(percent(TILT.meltRate)+'%'));
  assert.ok(by['겨울 보급'].includes(SUPPLY.picks+'장') && by['결단 카드'].includes('스테이지 '+PERK_RULE.keystoneFrom));
  for (const w of WINTER_BOOK) { assert.ok(w.body.length>20 && w.icon); if (w.icon!=='acorn') assert.notEqual(icon(w.icon),icon('acorn'),w.title+' icon '+w.icon); }
});

test('the arrow and page keys scroll the tower guide body',t=>{
  const sim=createSim({seed:1}), {screens,overlay}=menuFor(sim,t);
  screens.setPaused(true);screens.towerGuide('run');
  const body=overlay.querySelector('.ag-tg-body'), moves=[];
  body.scrollBy=(x,y)=>moves.push(y);
  for (const code of ['ArrowDown','ArrowUp','PageDown','PageUp']) screens.key(press(code));
  assert.deepEqual(moves,[56,-56,280,-280]);
  assert.equal(screens.screen,'towers');
});

test('H does not open the guide over a briefing, and the briefing still opens with the guide closed',t=>{
  const sim=createSim({seed:1,holdIntro:true}), s=sim.state;
  const {screens,overlay}=menuFor(sim,t);
  screens.sync(s);
  assert.equal(screens.screen,'intro');
  screens.key(press('KeyH'));
  assert.equal(screens.screen,'intro');
  assert.ok(buttonNamed(overlay,'확인하고 시작'));
});

test('the briefing and the site marks read the sim: no 예정지 or 점선 when every site is open',t=>{
  setupDom(t);
  const sim=createSim({seed:1,holdIntro:true}), s=sim.state;
  assert.match(siteLine(s),/점선은 앞으로 열릴 터예요/);
  assert.match(siteLine(s),new RegExp('터 '+s.plots.filter(p=>p.open).length+'곳'));
  s.chapter=2;
  for (const p of s.plots) p.open=p.chapter<=2;
  assert.equal(siteLine(s),'새 터 '+s.plots.filter(p=>p.chapter===2).length+'곳이 열렸어요');
  for (const p of s.plots) p.open=true;
  assert.equal(siteLine(s),'');
  s.chapter=1;
  assert.equal(siteLine(s),'터 '+s.plots.length+'곳 어디에나 초소를 지을 수 있어요.');
  s.phase='chapterIntro';
  const {overlay}=screensFor(sim);
  const text=words(overlay);
  assert.ok(text.includes('어디에나 초소를 지을 수 있어요'));
  assert.ok(!/점선|예정|새 터/.test(text));
  // Nothing planned: the tray never opens a 'future site' sheet, wherever the hero stands.
  const root=new Element('section'), tray=makeTray(root,()=>s,cmd=>sim.cmd(cmd));
  for (const p of s.plots) {
    Object.assign(s.hero,{x:p.x,z:p.z});
    sim.step(.25);
    tray.refresh(s,sim);
    assert.ok(!/예정지/.test(words(root)),p.id);
  }
});

test('a briefing leaves out advice about a site that is not open in this run',t=>{
  setupDom(t);
  for (const chapter of [2,5]) {
    const sim=createSim({seed:1,holdIntro:true}), s=sim.state;
    Object.assign(s,{chapter,phase:'chapterIntro',unlocked:CHAPTERS.slice(0,chapter).flatMap(ch=>ch.unlock)});
    for (const p of s.plots) p.open=true;
    const open=words(screensFor(sim).overlay);
    for (const p of s.plots) p.open=false;
    const closed=words(screensFor(sim).overlay);
    const site=/[(][A-Z]\d/;
    assert.match(open,site,'stage '+chapter+' names a site when all are open');
    assert.doesNotMatch(closed,/[(][A-Z]\d[·)]/,'stage '+chapter+' names none when none is open');
  }
});

// 3.1.9: the wave forecast's roads wrapped under the call card and past the panel's edge on a phone (3.1.6's "갑옷 N" and 3.1.8's
// affix and wanted marks made them longer). A road is now its sign and a wrapping list; the style sheet lets the list wrap.
test('a forecast road lists its crowns, marks and animals beside its sign, and keeps each animal with its escort count and armour tag',t=>{
  setupDom(t);
  const row={pathId:'W',enemies:['beetle','ladybug','snail'],champions:3,affixes:['barrier'],wanted:true,surge:true,
    escorts:[{enemy:'ladybug',count:4}],plated:{beetle:6,snail:2}};
  const {way,words,burrow}=wayRow(row,15);
  const [sign,items]=way.children;
  assert.equal(way.className,'ag-way surge');
  assert.equal(sign.className,'ag-way-sign');
  assert.equal(items.className,'ag-way-items');
  assert.equal(way.children.length,2,'nothing else sits in the road: the sign and one list');
  const kinds=items.children.filter(n=>n.className==='ag-kind');
  assert.equal(items.children.length-kinds.length,3+1+1+1,'three crowns, the affix badge and the wanted ring come first, the armoured total last');
  assert.ok(items.children.slice(0,5).every(n=>n.className==='ag-art'));
  assert.equal(kinds.length,3);
  // The armoured total (6 + 2) is the road's brief: the short landscape panel shows it in place of the animals.
  const armor=items.children.at(-1);
  assert.equal(armor.className,'ag-plated ag-way-armor');
  assert.equal(armor.textContent,'갑옷 8');
  // Each animal is one group (a face, then its tags), so a wrapped line never parts a face from its "+4" or "갑옷 6".
  const tags=kinds.map(k=>k.children.slice(1).map(n=>n.className+':'+n.textContent));
  assert.ok(kinds.every(k=>k.children[0].className.includes('ag-face')));
  assert.deepEqual(tags,[['ag-plated:갑옷 6'],[':+4'],['ag-plated:갑옷 2']]);
  assert.equal(way.title,words);
  assert.equal(way.getAttribute('aria-label'),words);
  assert.match(words,/왕관 쓴 정예 3마리 \(방벽·현상수배\)/);
  assert.match(words,/갑옷 6마리/);
  assert.match(burrow,/^커진 서쪽 굴 .*무당벌레 4마리 추가$/);
  // A plain road has no tags and no burrow line.
  const plain=wayRow({pathId:'N',enemies:['beetle'],champions:0},15);
  assert.equal(plain.burrow,'');
  assert.deepEqual(plain.way.children[1].children.map(n=>n.className),['ag-kind'],'no armour, no total');
  assert.equal(plain.way.children[1].children[0].children.length,1);
});

// 3.3.0 길 섞기: a road that carries another burrow's animals than the stage's plan has it says so in the next-wave panel.
test('a moved road wears a 바뀜 tag where the animals are listed and a ringed sign everywhere; the stage 4 briefing says so once',t=>{
  setupDom(t);
  const row=(over={})=>({pathId:'S',enemies:['beetle','snail'],champions:0,...over});
  const plain=wayRow(row(),4),moved=wayRow(row({moved:true}),4);
  assert.ok(!plain.way.querySelector('.ag-moved') && !plain.way.classList.contains('moved'));
  const tag=moved.way.querySelector('.ag-moved');
  assert.equal(tag.textContent,'바뀜');
  assert.ok(moved.way.classList.contains('moved'));
  assert.equal(moved.way.children[1].children[0],tag,'the tag comes first, before the crowns and the animals');
  assert.match(moved.words,/바뀜/);
  assert.equal(forecastLoad([row({moved:true})]),forecastLoad([row()])+MOVED.width,'the list is as long as the tag');
  assert.equal(briefWidth(row({moved:true})),briefWidth(row()),'the collapsed brief has no width for it: the sign is ringed instead');
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(css,/\.ag-way \.ag-moved \{ display: var\(--kind-d, inline-flex\);/,'the tag shows exactly where the animals do');
  assert.match(css,/\.ag-way\.moved \.ag-way-sign \{ box-shadow: 0 0 0 1\.5px #ffb15c; \}/);
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  assert.match(ui,/r\.wanted,r\.moved,/,'a road that turns moved rebuilds the forecast');
  assert.equal(chapterBrief(4).roadLine,'굴에서 나오는 길이 웨이브마다 바뀔 수 있어요 · 다음 웨이브 판을 보세요');
  for(const stage of [1,2,3,5,9,20]) assert.equal(chapterBrief(stage).roadLine,'','stage '+stage);
});
// 3.3.0 손님: a road that brings a visitor squad lists the species with its "×N" and, in the folded panel, one mark of its face.
test('a forecast road with a visitor squad shows the face with its count, one mark for the folded panel, and says so in its words',t=>{
  setupDom(t);
  const row={pathId:'E',enemies:['beetle','hare'],champions:0,squads:[{enemy:'hare',count:9}]};
  const {way,words}=wayRow(row,7);
  const items=way.children[1];
  const kinds=items.children.filter(n=>n.className==='ag-kind'), marks=items.children.filter(n=>n.className.includes('ag-guest-mark'));
  assert.equal(kinds.length,2);
  assert.deepEqual(kinds.map(k=>k.children.slice(1).map(n=>n.className+':'+n.textContent)),[[],['ag-visit:×9']]);
  assert.equal(marks.length,1,'the folded panel has one mark for the squad');
  assert.equal(marks[0].title,'산토끼 9마리');
  assert.match(words,/산토끼 \(손님 9마리\)/);
  assert.equal(briefWidth(row),BRIEF.sign+BRIEF.mark,'the folded road is its sign and one mark');
  assert.ok(forecastLoad([row])>forecastLoad([{...row,squads:undefined}]));
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(css,/\.ag-way \.ag-guest-mark \{ display: var\(--armor-d, none\); \}/,'the mark shows only where the animals are folded away');
});

test('the forecast panel wraps instead of clipping: roads wrap beside their sign, the call button is the foot of a narrow panel',()=>{
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  // Every plain rule by its selector (a comment before it is dropped); a selector may repeat inside media blocks.
  const rules=new Map();
  for (const [,selector,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const key=selector.split('*/').pop().trim().replace(/\s+/g,' ');
    rules.set(key,(rules.get(key) ?? '')+';'+body.replace(/\s+/g,' '));
  }
  const body=sel=>{assert.ok(rules.has(sel),sel+' is styled');return rules.get(sel);};
  // The label line and the road list wrap; nothing in the forecast hides its overflow or refuses to wrap, except the chip line below.
  assert.match(body('.ag-preview'),/flex-wrap: wrap/);
  assert.doesNotMatch(body('.ag-preview'),/overflow: hidden|white-space: nowrap/);
  assert.match(body('.ag-forecast-art'),/flex-wrap: wrap/);
  assert.doesNotMatch(body('.ag-forecast-art'),/overflow: hidden|white-space: nowrap/);
  // A road is a sign beside a wrapping list, never wider than the panel; an animal and its tags stay together.
  assert.match(body('.ag-way'),/inline-grid/);
  assert.match(body('.ag-way'),/max-width: 100%/);
  assert.match(body('.ag-way-items'),/flex-wrap: wrap/);
  assert.match(body('.ag-kind'),/flex: none/);
  // An animal and the road's armoured total take the form the panel asks for: the animals by default, the total only where the style
  // sheet sets --armor-d (the short landscape panel's brief).
  assert.match(body('.ag-kind'),/display: var\(--kind-d, inline-flex\)/);
  assert.match(body('.ag-way .ag-way-armor'),/display: var\(--armor-d, none\)/);
  // The threat chips are whole or absent: a second line is pushed out of the clipped box instead of cutting a chip.
  assert.match(body('.ag-forecast-threats'),/flex-wrap: wrap/);
  assert.match(body('.ag-forecast-threats'),/max-height: 21px/);
  assert.match(body('.ag-forecast-threats'),/overflow: hidden/);
  assert.match(body('.ag-forecast-threats'),/gap: 22px 3px/);
  // Where the band is narrow (an upright phone, a tablet's band under 560 px) the roads are one row each and the call button is a bar under
  // the panel, not a card beside it. A short landscape screen keeps the card.
  const narrowQuery='@media (max-width: 600px) and (min-height: 501px), (max-width: 600px) and (orientation:portrait), (min-width: 601px) and (max-width: 991px) and (min-height: 501px) {';
  const narrow=css.indexOf(narrowQuery,css.indexOf('3.1.9: where the band is narrow'));
  assert.ok(narrow>0,'the narrow-panel block exists');
  assert.ok(!css.includes('(max-width: 600px) and (orientation:portrait), (max-height: 500px) and (orientation:landscape) {'),'a short landscape screen is not in the bar block');
  const block=css.slice(narrow,css.indexOf('\n}\n',narrow));
  assert.match(block,/\.ag-forecast-art \{flex:1 0 100%;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:2px;\}/);
  assert.match(block,/\.ag-way \{display:grid;\}/);
  assert.match(block,/\.ag-wave-row \{flex-direction:column;align-items:stretch;\}/);
  assert.match(block,/#ui \.ag-call \{display:flex;[^}]*max-width:none;/);
  // The block ends where the band, from the counters' column (284 px) to the map's side (115 px up to 950 px of width, 148 px above), reaches
  // 560 px: the card beside the roads (about 200 px) then leaves them 350 px, about a dozen animals to a line; narrower, the bar gives them the whole width.
  const narrowMax=991, leftInset=284, rightInset=w=>w<=950?115:148, bandWidth=w=>w-leftInset-rightInset(w);
  assert.ok(bandWidth(narrowMax)<560 && bandWidth(narrowMax+1)>=560,'the narrow block ends where the band reaches 560 px');
  // A tablet or small laptop keeps the panel clear of the counters' column: the column is --streak-width wide (the fourth buff chip wraps
  // under the others), the band starts 12 px right of it and, on a wide screen, keeps its 148 px inset (the panel, 640 px at most, is then
  // centred and starts at 284 px at the soonest).
  const mid=css.slice(css.indexOf('@media (min-width: 601px) and (min-height: 501px) {'));
  const midBlock=mid.slice(0,mid.indexOf('\n}\n'));
  assert.match(midBlock,/#ui \{--streak-width:256px;\}/);
  assert.match(midBlock,/\.ag-streak \{max-width:var\(--streak-width\);\}/);
  assert.match(midBlock,/\.ag-band \{left:calc\(var\(--safe-l\) \+ clamp\(148px, 1356px - 100vw, 16px \+ var\(--streak-width\) \+ 12px\)\);max-height:none;\}/,'the band is as tall as its content: a cap clipped the call button');
  // 16 px of margin + the column + 12 px of air is the 284 px the panel has to clear; the buff row (3 chips, 80 px each, 3 px apart) fits it.
  assert.equal(16+256+12,leftInset);
  assert.ok(3*81+2*3<=256,'three buff chips stay on one row of the column');
  // The clamp keeps a centred 640 px panel from the column: left inset L, right inset 148, so the panel starts at (L+W-148)/2-320 >= 284.
  for (const W of [1072,1100,1150,1180,1207,1208,1280,1920]) {
    const L=Math.min(Math.max(148,1356-W),leftInset);
    assert.ok((L+(W-148))/2-640/2>=leftInset-1e-9,'the 640 px panel clears the column at '+W+' px');
    assert.ok(W<1208||L===148,'the inset is the base 148 px from 1208 px of width');
  }
  // On a short screen the roads give way to a notice or the open build sheet, which the UI reports on the band.
  assert.match(css,/\.ag-band:is\(\.ag-has-event,\.ag-tray-up\) \.ag-context\[aria-expanded\] \.ag-forecast-art \{display:none;\}/);
  assert.match(ui,/flag\(band,'ag-tray-up',trayNode\.classList\.contains\('open'\)\)/);
  // The band may grow to the roads: the old cap (22% of the screen) cut the call button off, and 52% still did on a 320 px phone.
  assert.match(css,/\.ag-band \{max-height:calc\(66dvh - var\(--band-top\)\);\}\n  \.ag-bottom \{--skills-w:0px;\}/);
  assert.doesNotMatch(css,/min\(22dvh, calc\(33\.333dvh/);
  // A short landscape screen (the hero stands at its middle, the skill pad fills the lower right): the band ends left of the pad, the
  // call stays a card at the side, and the roads are one line of animals or, when that is too long, a brief per road; a tap lists every road whole.
  const land=css.indexOf('@media (max-height: 500px) and (orientation:landscape) {\n  .ag-streak');
  const landBlock=css.slice(land,css.indexOf('\n}\n',land));
  assert.match(landBlock,/\.ag-band \{right:calc\(var\(--safe-r\) \+ 162px\);max-height:calc\(68dvh - var\(--band-top\)\);container:ag-band\/inline-size;\}/);
  assert.match(landBlock,/#ui \.ag-call \{max-width:118px;white-space:normal;text-align:center;\}/);
  // The tapped panel lists every road whole, so its cap is higher than the resting panel's (it must never cut the last road or the hint).
  assert.match(landBlock,/\.ag-band\.ag-hint-open:not\(\.ag-has-event\) \{max-height:calc\(88dvh - var\(--band-top\)\);\}/);
  assert.match(ui,/flag\(band,'ag-hint-open',context\.getAttribute\('aria-expanded'\)==='true'\)/);
  assert.match(ui,/context\.addEventListener\('click',relate\)/);
  // The threat chips share the label's line (a chip that does not fit is hidden, never cut): the panel stays two or three lines tall.
  assert.match(landBlock,/\.ag-forecast-threats \{flex:1 1 0;min-width:40px;\}/);
  // The skill pad is 126 px from the screen's edge on a phone this small, so the band stops that far from it (and never a card's width less).
  assert.match(css,/@media \(max-height: 500px\) and \(orientation:landscape\) and \(max-width:600px\) \{\n  \.ag-band \{right:calc\(var\(--safe-r\) \+ 126px\);\}/);
  assert.match(landBlock,/\.ag-context\[aria-expanded="true"\] \.ag-preview \.ag-forecast-art \{display:flex;\}/);
  assert.match(landBlock,/\.ag-context\[aria-expanded="true"\] \.ag-preview \{display:flex;--kind-d:inline-flex;--armor-d:none;\}/,'the tapped panel lists the animals, not the brief');
  // Beside a notice the panel is too narrow for a chip next to the label: the chips give way (none is cut at its box's edge).
  assert.match(landBlock,/\.ag-band\.ag-has-event \.ag-forecast-threats \{display:none;\}/);
  // A tap with a notice up lays the notice above the panel, so the hint keeps a readable width and the call card stays inside the band.
  assert.match(landBlock,/\.ag-band\.ag-has-event\.ag-hint-open \{flex-direction:column;align-items:center;max-height:calc\(88dvh - var\(--band-top\)\);\}/);
  assert.match(landBlock,/\.ag-band\.ag-has-event\.ag-hint-open \.ag-notice-slot \{max-width:100%;\}/);
  // The band is the container the unfold rules ask (its insets already leave out the skill pad and a notch). A road list that is too long for
  // the line is shown as a brief per road (the default: a browser without container queries gets it too); a load class j lists the animals
  // while the band is wider than FOLD_LOADS[j] + FOLD_REACH, class 0 on every screen, and the last class never.
  const fold=css.slice(css.indexOf('@media (max-height: 500px) and (orientation:landscape) {\n  .ag-preview {--kind-d:none;'));
  assert.ok(fold.startsWith('@media (max-height: 500px) and (orientation:landscape) {\n  .ag-preview {--kind-d:none;--armor-d:inline-flex;}\n'),'the brief is the default');
  assert.ok(fold.includes('\n  .ag-preview.ag-load-0 {--kind-d:inline-flex;--armor-d:none;}\n'),'a short forecast lists its animals everywhere');
  FOLD_LOADS.slice(0,-1).forEach((_,i)=>
    assert.ok(fold.includes('  @container ag-band (min-width:'+(FOLD_LOADS[i+1]+FOLD_REACH+1)+'px) {.ag-preview.ag-load-'+(i+1)+' {--kind-d:inline-flex;--armor-d:none;}}\n'),'unfold rule '+(i+1)));
  assert.doesNotMatch(css,new RegExp('\\.ag-load-'+FOLD_LOADS.length+' \\{--kind-d:inline-flex'),'the last class is a brief on every screen');
  assert.doesNotMatch(css,/\.ag-preview\.ag-load-\d+ \.ag-forecast-art \{display:none;\}/,'no class folds the roads away');
  assert.doesNotMatch(css,/min-width:(601px|700px|800px)\) (and \(max-width:\d+px\) )?\{\n  \.ag-preview\.ag-load/,'no media-width rules are left');
  assert.match(ui,/for\(let i=0;i<=FOLD_LOADS\.length;i\+\+\) flag\(preview,'ag-load-'\+i,i===klass\)/);
  // The wave row is a wrapping list in the markup too: the chips sit on the label's line, the roads below them.
  assert.match(ui,/<span class="ag-forecast-mod"><\/span><span class="ag-forecast-threats"><\/span><span class="ag-forecast-art"><\/span>/);
});

// Every real wave's forecast (stages 1-20, seeds 1-3, the sim's own preview as the countdown shows it), built once for the forecast tests below.
let realForecastsMemo=null;
function realForecasts() {
  if(realForecastsMemo) return realForecastsMemo;
  const out=[];
  for(let stage=1;stage<=20;stage++) for(const seed of [1,2,3]) {
    let k;createSim({seed,practice:true},x=>{k=x;});
    k.s.chapter=stage;
    const first=firstGlobal(k),total=waveCount(k);
    for(let local=0;local<total;local++) {
      k.s.wave={latest:first+local-1,next:first+local,nextMod:undefined,nextChampions:undefined,preview:[],total,running:[]};
      wavePreview(k);
      out.push({stage,seed,local,rows:k.s.wave.preview});
    }
  }
  return realForecastsMemo=out;
}

// 3.1.9: a short landscape screen keeps the forecast panel to the size it had; roads that do not fit one line show as a brief per road.
test('the forecast load tells which waves list their animals on one line of a short landscape screen, and the rest show a brief',t=>{
  setupDom(t);
  const row=(over={})=>({pathId:'N',enemies:['beetle','snail'],champions:0,...over});
  const plain=forecastLoad([row()]);
  assert.ok(plain>0 && plain<=FOLD_LOADS[1],'one short road is a small load: '+plain);
  assert.ok(forecastLoad([row({champions:2})])>plain,'crowns take room');
  assert.ok(forecastLoad([row({affixes:['barrier'],wanted:true})])>plain,'an affix badge and the wanted ring take room');
  assert.ok(forecastLoad([row({plated:{beetle:4}})])>plain+30,'an armour tag takes room');
  assert.ok(forecastLoad([row({escorts:[{enemy:'snail',count:3}]})])>plain,'an escort count takes room');
  assert.ok(forecastLoad([row(),row({pathId:'E'})])>2*plain,'each road adds its sign and a gap');
  assert.deepEqual(FOLD_LOADS,[...FOLD_LOADS].sort((a,b)=>a-b),'a wider band has a longer line');
  // roadsFit: the band's content width against the load's class (a 740 px screen leaves the band 424 px, 667 px 351, 568 px 432, 844 px 528).
  assert.ok(roadsFit(plain,300),'a short road fits a narrow band');
  assert.ok(roadsFit(270,FOLD_LOADS[4]+FOLD_REACH+1),'a load at a class limit fits the band that class needs');
  assert.ok(!roadsFit(271,FOLD_LOADS[4]+FOLD_REACH+1),'one px more is the next class, which needs a wider band');
  assert.ok(roadsFit(271,FOLD_LOADS[5]+FOLD_REACH+1));
  assert.ok(!roadsFit(FOLD_LOADS.at(-1)+1,5000),'the last class never fits');
  // The class is the number of limits the load is over, the number the UI puts on the forecast as .ag-load-N.
  assert.equal(loadClass(0),0);
  assert.equal(loadClass(FOLD_LOADS[0]),0,'a load at a limit is still in the class below');
  assert.equal(loadClass(FOLD_LOADS[0]+1),1);
  assert.equal(loadClass(FOLD_LOADS.at(-1)+1),FOLD_LOADS.length);
  // The real waves: stage 1 and 2 forecasts fit a line on a 740 px screen; from stage 9 (four roads, armour, crowns) none fits any line.
  const loads=stage=>realForecasts().filter(w=>w.stage===stage).map(w=>forecastLoad(w.rows));
  for(const stage of [1,2]) assert.ok(loads(stage).every(n=>roadsFit(n,424)),'stage '+stage+' keeps its roads on a 740 px screen');
  for(const stage of [9,12,15,18,20]) assert.ok(loads(stage).every(n=>!roadsFit(n,5000)),'stage '+stage+' shows its roads as a brief on every landscape width');
  // The brief (its sign, crowns, badges, wanted ring, visitor marks and armoured total: briefWidth) is short enough that even the densest real
  // wave's roads take about two lines of the narrowest short landscape panel (a 667 px phone leaves 225 px beside the call card).
  let road=0,wave=0,armoured=0;
  for(const {stage,seed,local,rows} of realForecasts()) {
    road=Math.max(road,...rows.map(r=>briefWidth(r)));
    wave=Math.max(wave,rows.reduce((n,r)=>n+briefWidth(r)+BRIEF.gap,0));
    for(const r of rows) {
      // The brief's total is the sum of the tags the full list shows, and a road with armour shows it.
      const total=r.enemies.reduce((n,id)=>n+(r.plated?.[id] ?? 0),0),tag=wayRow(r,stage).way.querySelector('.ag-way-armor');
      assert.equal(tag?.textContent ?? null,total?'갑옷 '+total:null,'stage '+stage+' seed '+seed+' wave '+local+' road '+r.pathId);
      armoured+=total?1:0;
    }
  }
  assert.ok(road<=150,'longest road brief: '+road);
  assert.ok(wave<=420,'longest wave brief: '+wave);
  assert.ok(armoured>0,'the real waves do bring armoured roads');
});

// 3.2.2 (owner, testing 3.2.1: "다음 웨이브 설명창이 화면을 너무 다 가려"): the forecast panel is collapsed by default. The title line, one brief per road
// and a slim call bar; the hint waits for a tap, and while a wave runs so do the roads. A tap lists every road whole, capped so the call and the skill pad
// stay reachable. These are the style sheet's rules, pinned; the next test is the node model of what they add up to.
test('the collapsed forecast is a title, a brief per road and a slim call: the hint, and while a wave runs the roads, wait for a tap',()=>{
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  const block=(query,from)=>{const at=css.indexOf(query,css.indexOf(from));assert.ok(at>0,query);return css.slice(at,css.indexOf('\n}\n',at));};
  // An upright phone: the brief is the default, the first load class always lists its animals and the others while the whole forecast fits
  // one line of the panel (the band less the panel's padding, FOLD_BAR_REACH), the briefs sit side by side and never wrap inside a road.
  const phone=block('@media (max-width:600px) and (min-height:501px), (max-width:600px) and (orientation:portrait) {','3.2.2 compact panel');
  assert.match(phone,/\.ag-band \{container:ag-band\/inline-size;\}/);
  assert.match(phone,/\.ag-preview \{--kind-d:none;--armor-d:inline-flex;\}/,'the brief is the default');
  assert.match(phone,/\.ag-preview\.ag-load-0 \{--kind-d:inline-flex;--armor-d:none;\}/,'a short forecast lists its animals');
  FOLD_LOADS.slice(0,-1).forEach((_,i)=>
    assert.ok(phone.includes('  @container ag-band (min-width:'+(FOLD_LOADS[i+1]+FOLD_BAR_REACH+1)+'px) {.ag-preview.ag-load-'+(i+1)+' {--kind-d:inline-flex;--armor-d:none;}}\n'),'phone unfold rule '+(i+1)));
  assert.match(phone,/\.ag-forecast-art \{flex-direction:row;flex-wrap:wrap;/,'the briefs sit side by side');
  assert.match(phone,/\.ag-way-items \{flex-wrap:nowrap;\}/,'a brief is one line');
  // The hint waits while a label shows, and the roads wait while a wave runs (ui/index.js flags the band).
  assert.match(phone,/\.ag-context:not\(\[aria-expanded="true"\]\) \.ag-preview:not\(\[hidden\]\) ~ \.ag-lesson \{display:none;\}/);
  assert.match(phone,/\.ag-band\.ag-fighting \.ag-context:not\(\[aria-expanded="true"\]\) \.ag-forecast-art \{display:none;\}/);
  assert.match(ui,/flag\(band,'ag-fighting',s\?\.phase==='wave'\)/);
  // The call is a slim bar on one line (the overlap's note is cut by an ellipsis until a tap).
  assert.match(phone,/#ui \.ag-call \{flex-wrap:nowrap;white-space:nowrap;gap:0 7px;min-height:28px;/);
  assert.match(phone,/\.ag-call small \{min-width:0;overflow:hidden;text-overflow:ellipsis;\}/);
  assert.match(phone,/#ui \.ag-call::before \{content:'';position:absolute;inset:-3px -2px;\}/,'28 px to the eye, 34 px to the thumb');
  // A tap lists every road whole (one row each, the animals, wrapping beside the sign); the band's cap holds, the label button scrolls its roads and the
  // call bar stays under them, and an open build sheet lowers the cap to the skill row above it (--sheet-h is set on the UI root, so the band reads it).
  assert.match(phone,/\.ag-context\[aria-expanded="true"\] \.ag-preview \{display:flex;--kind-d:inline-flex;--armor-d:none;\}/);
  assert.match(phone,/\.ag-context\[aria-expanded="true"\] \.ag-forecast-art \{flex-direction:column;flex-wrap:nowrap;align-items:stretch;\}/);
  assert.match(phone,/\.ag-context\[aria-expanded="true"\] \.ag-way-items \{flex-wrap:wrap;\}/);
  assert.match(phone,/#ui \.ag-band\.ag-hint-open \.ag-context \{flex:0 1 auto;min-height:0;overflow-y:auto;touch-action:pan-y;align-content:start;\}/);
  assert.match(phone,/\.ag-band\.ag-hint-open\.ag-tray-up \{max-height:calc\(100dvh - var\(--band-top\) - var\(--safe-b\) - var\(--sheet-h,180px\) - 85px\);\}/);
  assert.match(ui,/root\.style\.setProperty\('--sheet-h',h\+'px'\)/);
  assert.doesNotMatch(css,/\.ag-context\[aria-expanded="true"\] \.ag-preview \{ display: none; \}/,'a tap no longer swaps the roads for the hint');
  // A short landscape screen: the same, with the card at the side (a slim one), and from load class 5 the label and the briefs share one flow.
  const land=block('@media (max-height: 500px) and (orientation:landscape) {\n  .ag-streak','@media (min-width:601px) and (max-width:950px) and (max-height:500px)');
  assert.match(land,/\.ag-context:not\(\[aria-expanded="true"\]\) \.ag-preview:not\(\[hidden\]\) ~ \.ag-lesson \{display:none;\}/);
  assert.match(land,/\.ag-band\.ag-fighting \.ag-context:not\(\[aria-expanded="true"\]\) \.ag-forecast-art \{display:none;\}/);
  assert.match(land,/#ui \.ag-call \{min-height:36px;padding:1px 6px;\}/);
  assert.match(land,/\.ag-context:not\(\[aria-expanded="true"\]\) \.ag-way-items > \.ag-art \{width:14px;height:14px;\}/,'the briefs use the phone\'s compact glyphs');
  assert.match(land,/\.ag-preview \{gap:1px 3px;\}/);
  assert.match(land,/\.ag-wave-row \{padding:1px 2px;\}/);
  assert.match(land,/\.ag-call small \{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\}/);
  const dense=FOLD_LOADS.map((_,i)=>'.ag-load-'+(i+1)).slice(4).join(',');
  assert.ok(land.includes('.ag-preview:is('+dense+') .ag-forecast-art {display:contents;}'),'a forecast over load class 4 shares its title line with the briefs');
  assert.ok(land.includes('.ag-preview:is('+dense+') .ag-forecast-threats {display:none;}'),'and gives up its chips');
  // The notice and the open build sheet still hide the roads: their rules come after the flow, which would otherwise win the tie.
  assert.ok(land.indexOf('{display:contents;}')<land.indexOf('.ag-band.ag-fighting')&&land.indexOf('.ag-band.ag-fighting')<land.indexOf('.ag-band:is(.ag-has-event,.ag-tray-up)'));
  assert.match(css,/@media \(min-width:601px\) and \(max-width:950px\) and \(max-height:500px\) and \(orientation:landscape\) \{\n  \.ag-band:not\(\.ag-hint-open\) \{right:calc\(var\(--safe-r\) \+ 118px\);\}/);
  // A chevron after the label says the panel opens on a tap.
  assert.match(css,/@media \(max-width:340px\) and \(min-height:501px\), \(max-width:340px\) and \(orientation:portrait\) \{\n  \.ag-context:not\(\[aria-expanded="true"\]\) \.ag-forecast-mod:not\(:empty\) ~ \.ag-forecast-threats \{display:none;\}/,'on a 320 px phone the modifier takes the chips\' room, collapsed');
  assert.match(css,/\.ag-preview > b::after \{content: ''; display: inline-block;/);
});

// 3.2.2: the label button is what a tap lists the roads with, so it taps whenever the forecast shows, hint or none.
test('the forecast button taps whenever the forecast shows, with a hint to read or without; a tap opens it and a second one closes it',t=>{
  setupDom(t);
  const button=document.createElement('button'),preview=document.createElement('span'),hint=document.createElement('span');
  const hints=makeWaveHints(button,preview,hint);
  preview.hidden=false;preview.title='다음 웨이브 · 북쪽 길';
  hints.update(3,[]);
  assert.equal(button.hidden,false,'the forecast shows');
  assert.equal(button.disabled,false,'and it is tappable although there is no hint to read');
  assert.equal(hint.hidden,true,'with no hint line');
  button.onclick();
  assert.equal(button.getAttribute('aria-expanded'),'true');
  assert.match(button.getAttribute('aria-label'),/접기$/);
  button.onclick();
  assert.equal(button.getAttribute('aria-expanded'),'false');
  assert.match(button.getAttribute('aria-label'),/펼쳐 보기$/);
  preview.hidden=true;hints.update(4,[]);
  assert.equal(button.hidden,true,'no forecast and no hint: no button');
  hints.update(4,['초소 옆에서 강화 비용을 확인해요.']);
  assert.equal(button.hidden,false);
  assert.equal(button.disabled,false,'a hint alone is a button as before');
});

// The node model of the collapsed panel on an upright phone: the panel's lines are the briefs wrapped by road (or one line of animals while the
// whole forecast fits it), the same sums the style sheet's container queries make. Its bottom edge is the band's top, the title line, the call bar
// and the paddings (measured in a browser: 125 px at 320x568 for one line of roads, 17 px more for each line more, 107 px while a wave runs) plus those
// lines. Every real wave of stages 1-20 stays within 22% of the screen's height on a phone of 667 px or more; a 320x568 has 68 px under the HUD for the
// panel, so it keeps 22% for the waves of one line (half of them) and ends at 25% for two lines and 28% for the three-line few.
test('the collapsed forecast of every real wave ends within 22% of an upright phone (a 320x568: one line of roads in 22%)',t=>{
  setupDom(t);
  const row=(over={})=>({pathId:'N',enemies:['beetle'],champions:0,...over});
  assert.equal(briefWidth(row()),BRIEF.sign,'a plain road is its sign');
  assert.equal(briefWidth(row({champions:2,affixes:['barrier'],wanted:true,plated:{beetle:3,snail:2}})),BRIEF.sign+4*BRIEF.mark+BRIEF.armor,'crowns, badge and ring are marks, the armour is one tag');
  assert.equal(briefLines([],200),0);
  assert.equal(briefLines([row(),row()],200),1);
  assert.equal(briefLines([row(),row(),row()],BRIEF.sign*3+BRIEF.gap*2),1,'a line that holds them all');
  assert.equal(briefLines([row(),row(),row()],BRIEF.sign*3+BRIEF.gap*2-1),2,'a road never splits: one px less and the third goes down');
  assert.equal(briefLines([row()],120,100),2,'a label that leads the line takes its room');
  const BAND_TOP=57,BAR=108,LINE=17,share=(lines,H)=>(BAR+LINE*lines)/H;
  assert.equal(BAND_TOP+(BAR-BAND_TOP)+LINE,125,'one line of roads ends at 125 px');
  const phones=[[390,844],[360,780],[375,667],[320,568]];
  const stats=new Map(phones.map(([W,H])=>[W+'x'+H,{worst:0,within:0,lines:0,n:0,four:0}]));
  for(const {rows} of realForecasts()) {
    const load=forecastLoad(rows);
    for(const [W,H] of phones) {
      // The band is the screen less 4 px at the left and the streak column's 118 px; its content is 6 px less, the panel's line 18 px less again.
      const container=W-122-6,line=container-18;
      const lines=roadsFit(load,container,FOLD_BAR_REACH) ? 1 : briefLines(rows,line);
      const st=stats.get(W+'x'+H);
      st.n++;st.lines=Math.max(st.lines,lines);st.worst=Math.max(st.worst,share(lines,H));st.four+=lines>=4 ? 1 : 0;
      if(share(lines,H)<=.2201) st.within++;
    }
  }
  for(const [name,st] of stats) {
    assert.equal(st.n,360,name+' covers every real wave');
    if(name==='320x568') {
      assert.ok(st.within>=170,name+' waves within 22%: '+st.within);
      // 3.3.0: a visitor squad adds one mark to its road, which pushes one wave of the 360 (stage 18's, with two crowns and a badge on a road beside the squad's)
      // to a fourth line on this smallest phone; every other wave ends where it did.
      assert.ok(st.lines<=4 && st.four<=1 && st.worst<=.31+1e-9,name+' worst '+st.worst.toFixed(3)+' in '+st.lines+' lines, '+st.four+' waves of four');
    } else if(name==='375x667') {
      // 3.5.0 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the guest chance of 0.45 puts a 오소리 squad on stage 18's armoured three-crown north road
      // (seed 2, wave 3), and that one wave of the 360 takes a third line on this phone (23.8%); every other wave ends within 22%.
      assert.ok(st.within>=359 && st.lines<=3 && st.worst<=(BAR+LINE*3)/667+1e-9,name+' worst '+st.worst.toFixed(3)+', within '+st.within);
    } else assert.ok(st.within===360 && st.worst<=.2201,name+' worst '+st.worst.toFixed(3)+', within '+st.within);
  }
});

// ---- 3.2.0 grow: the supply screen, the keystone face, the acts and what a late stage gave ----
const keystoneCard=id=>{const p=PERKS.find(card=>card.id===id);return {id:p.id,name:p.name,desc:p.desc,rarity:p.rarity,owned:0,max:1,keystone:true,up:p.up,down:p.down};};
const headingOf=overlay=>overlay.querySelector('.ag-heading').textContent;
test('the card pick at a late stage opening is the winter supply: its own banner, a keystone face with the downside in its own line',t=>{
  setupDom(t);
  const sim=createSim({seed:7}),s=sim.state;
  Object.assign(s,{chapter:11,phase:'perk'});
  s.wave.latestIndex=-1;
  s.perks.offer={id:9,cards:[keystoneCard('trapMaster'),{id:'allDmg',name:'수비대 훈련',desc:'x',rarity:'common',owned:0,max:3},keystoneCard('barnKeeper')]};
  const {overlay}=screensFor(sim);
  assert.equal(headingOf(overlay),'겨울 보급이 왔어요');
  assert.equal(overlay.querySelector('.ag-supply').textContent,'카드 한 장을 골라요');
  const deck=overlay.querySelector('.ag-perk-deck').children;
  assert.equal(deck.length,3);
  const trap=PERKS.find(p=>p.id==='trapMaster');
  assert.ok(deck[0].classList.contains('keystone'));
  assert.equal(deck[0].querySelector('.ag-rarity').textContent,'결단');
  assert.ok(deck[0].find(n=>n.textContent===trap.up));
  assert.equal(deck[0].querySelector('.ag-down').textContent,trap.down);
  assert.ok(!deck[1].classList.contains('keystone') && !deck[1].querySelector('.ag-down'));
  // A level-up pick later in the stage, or in a stage before 9, is the ordinary pick.
  for (const [chapter,latestIndex] of [[11,0],[8,-1],[3,-1]]) {
    Object.assign(s,{chapter,phase:'perk'}); s.wave.latestIndex=latestIndex; s.perks.offer={id:chapter*10+latestIndex+2,cards:[...s.perks.offer.cards]};
    const again=screensFor(sim);
    assert.equal(headingOf(again.overlay),'수비 카드 한 장을 골라요',chapter+' '+latestIndex);
    assert.equal(again.overlay.querySelector('.ag-supply'),undefined);
  }
});

// A clock the test moves by hand: the sheet's tap-through guard reads performance.now().
function fakeClock(t) {
  const clock={now:1000};
  t.mock.method(performance,'now',()=>clock.now);
  return clock;
}
test('a second tap on the card button lands on no card: a pick right after a mid-wave sheet opens is ignored, one after 400 ms picks',t=>{
  setupDom(t);
  const clock=fakeClock(t);
  const sim=practiceSim(8,{seed:7}),s=sim.state;
  sim.cmd({type:'skipIntro'});
  if (s.phase==='perk') sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0});
  sim.cmd({type:'callWave'});
  for (let i=0;i<600;i++) sim.step(DT);
  s.hero.xp=s.hero.xpNext; sim.step(DT);
  assert.equal(s.phase,'wave'); assert.equal(s.perks.pending,1);
  assert.deepEqual(sim.cmd({type:'openPerks'}),{ok:true});
  const {screens,overlay}=screensFor(sim), time=s.t;
  // The sheet over a running wave says the fight waits (and it does: the clock stands still until the pick).
  assert.equal(headingOf(overlay),'수비 카드 한 장을 골라요');
  assert.equal(overlay.querySelector('.ag-supply').textContent,'싸움은 잠깐 멈춰 있어요');
  const deck=overlay.querySelector('.ag-perk-deck').children, reroll=overlay.querySelector('.ag-reroll'), id=s.perks.offer.id;
  assert.equal(s.perks.rerolls,1);
  // The thumb that opened the sheet taps again 0, 60, 150, 300 and 399 ms later: nothing is picked or rerolled.
  for (const late of [0,60,150,300,399]) {
    clock.now=1000+late;
    for (const card of deck) card.click();
    reroll.click();
    assert.equal(s.phase,'perk',late+' ms'); assert.equal(s.perks.pending,1); assert.equal(s.perks.offer.id,id); assert.equal(s.perks.rerolls,1);
  }
  // After 400 ms the reroll works; the fresh sheet it deals guards its own first moment again.
  clock.now=1000+400;
  reroll.click();
  assert.equal(s.perks.rerolls,0); assert.notEqual(s.perks.offer.id,id);
  screens.sync(s);
  const fresh=overlay.querySelector('.ag-perk-deck').children;
  fresh[0].click();
  assert.equal(s.phase,'perk','the new hand is as unread as the first');
  clock.now+=399; fresh[1].click();
  assert.equal(s.phase,'perk');
  clock.now+=1; fresh[1].click();
  assert.equal(s.phase,'wave'); assert.equal(s.perks.pending,0); assert.equal(s.perks.offer,null); assert.equal(s.t,time);
});
test('a card picked at a quiet phase (no wave behind the sheet) takes a tap at once',t=>{
  setupDom(t);
  fakeClock(t);
  const sim=practiceSim(3,{seed:7}),s=sim.state;
  sim.cmd({type:'skipIntro'});
  Object.assign(s,{phase:'perk',suspended:{phase:'countdown',phaseT:0}}); s.perks.pending=1;
  s.perks.offer={id:99,cards:[{id:'allDmg',name:'수비대 훈련',desc:'x',rarity:'common',owned:0,max:3}]};
  const {overlay}=screensFor(sim);
  assert.equal(overlay.querySelector('.ag-supply'),undefined,'no "the fight waits" line at a quiet phase');
  overlay.querySelector('.ag-perk-deck').children[0].click();
  assert.equal(s.perks.pending,0);
});

test('a late briefing and result screen carry the act title, and the result says what the stage gave in one line',t=>{
  setupDom(t);
  const sim=createSim({holdIntro:true}),s=sim.state;
  for (const [chapter,title] of [[9,'1막 · 깊어지는 겨울'],[14,'2막 · 얼어붙은 길'],[16,'3막 · 긴 밤'],[20,'4막 · 마지막 겨울']]) {
    Object.assign(s,{chapter,phase:'chapterIntro',unlocked:CHAPTERS.slice(0,chapter).flatMap(ch=>ch.unlock)});
    const {overlay}=screensFor(sim);
    assert.equal(overlay.querySelector('.ag-act').textContent,title);
    assert.ok(overlay.find(n=>String(n.textContent).includes(CHAPTERS[chapter-1].name)));
    assert.ok(overlay.find(n=>n.children.includes(chapterBrief(chapter).supplyLine)),'the briefing says the supply');
  }
  for (const chapter of [3,8]) {
    Object.assign(s,{chapter,phase:'chapterIntro'});
    const {overlay}=screensFor(sim);
    assert.equal(overlay.querySelector('.ag-act'),undefined,'stage '+chapter+' has no act');
    assert.ok(!overlay.find(n=>String(n.children?.[0]).includes?.('겨울 보급 ·')));
  }
  // The result of stage 12: its act, its own clear line, and the supply card with the new look.
  Object.assign(s,{chapter:12,phase:'chapterClear',mode:'story'});
  const {screens,overlay}=screensFor(sim);
  screens.chapterClear({chapter:12,time:200,stats:{kills:300,leaks:0,collected:0,dmgDealt:1,picks:['trapMaster','allDmg'],mvp:null},hero:{from:4,to:5}});
  screens.sync(s,.1); screens.sync(s,2);
  assert.equal(overlay.querySelector('.ag-act').textContent,'2막 · 얼어붙은 길');
  assert.ok(overlay.find(n=>n.textContent===CHAPTERS[11].clear || n.children?.includes(CHAPTERS[11].clear)));
  assert.equal(overlay.querySelector('.ag-gain').textContent,'겨울 보급 「덫 장인」 · 대장의 새 모습 「겨울 털망토」');
  // Stage 8 and a late stage that gave nothing new say nothing extra.
  Object.assign(s,{chapter:8});
  const old=screensFor(sim);
  old.screens.chapterClear({chapter:8,time:200,stats:{kills:1,leaks:0,collected:0,dmgDealt:1,picks:['allDmg'],mvp:null},hero:{from:3,to:4}});
  old.screens.sync(s,.1); old.screens.sync(s,2);
  assert.ok(old.overlay.find(n=>n.textContent==='스테이지 8 클리어!'));
  assert.equal(old.overlay.querySelector('.ag-gain'),undefined);
  assert.equal(old.overlay.querySelector('.ag-act'),undefined);
  Object.assign(s,{chapter:13});
  const quiet=screensFor(sim);
  quiet.screens.chapterClear({chapter:13,time:200,stats:{kills:1,leaks:0,collected:0,dmgDealt:1,picks:[],mvp:null},hero:{from:4,to:4}});
  quiet.screens.sync(s,.1); quiet.screens.sync(s,2);
  assert.equal(quiet.overlay.querySelector('.ag-gain'),undefined,'a late stage that gave nothing to say says nothing');
});

// ---- 3.2.2 the notice strip (D12): the 눈보라 rule is always told ----
// A strip on a fake clock: update() is called by the test instead of the microtask, a timer fires when advance() passes it.
function strip(allowed=()=>true,stale=()=>false) {
  let t=0,timers=[];
  const shownTitles=[];
  const q=makeNoticeQueue({now:()=>t,allowed,stale,show:n=>shownTitles.push(n.title),hide() {},
    schedule:(fn,ms)=>{const timer={at:t+ms,fn};timers.push(timer);return timer;},cancel:timer=>{timers=timers.filter(x=>x!==timer);}});
  function advance(ms) {
    const end=t+ms;
    for(;;) {
      timers.sort((a,b)=>a.at-b.at);
      const next=timers[0];
      if(!next || next.at>end) break;
      timers.shift();t=next.at;next.fn();
    }
    t=end;q.update();
  }
  return {q,advance,shownTitles};
}
// The strip the owner's phone sees at the twist's countdown: a boss rule, a fever and three first-time resistance lines, the way ui/index.js queues them.
function crowd(strip) {
  const {q}=strip;
  q.enqueue('대장의 함성','',null,'boss',{duration:2800,ttl:8000});
  q.enqueue('피버!','',null,'fever',{duration:2000,ttl:Infinity});
  for(const name of ['A','B','C']) q.enqueue('resist '+name,'',null,'resist',{duration:2200,ttl:Infinity});
}
test('the 눈보라 toast shows even behind a boss rule, a fever and three resistance lines',()=>{
  const run=strip();
  crowd(run);
  run.q.enqueue('눈보라: 철갑 눈','방어가 단단해져요',null,'toast',TWIST_NOTICE);
  run.q.update();
  run.advance(15000);
  assert.ok(run.shownTitles.includes('눈보라: 철갑 눈'),'shown: '+run.shownTitles.join(' | '));
  // It is told before the resistance lines (it is the one-time line of that countdown) and after the boss, who outranks everything.
  const order=run.shownTitles;
  assert.equal(order[0],'대장의 함성');
  assert.ok(order.indexOf('눈보라: 철갑 눈')<order.indexOf('resist A'));
});
test('the line that says a resumed wave starts over is told too, behind the same crowd, and before the resistance lines',()=>{
  const run=strip();
  crowd(run);
  run.q.enqueue(REPLAY_LINE,'',null,'toast',REPLAY_NOTICE);
  run.q.update();
  run.advance(12000);
  assert.ok(run.shownTitles.includes(REPLAY_LINE),'shown: '+run.shownTitles.join(' | '));
  assert.ok(run.shownTitles.indexOf(REPLAY_LINE)<run.shownTitles.indexOf('resist A'));
  assert.equal(REPLAY_LINE,'웨이브를 처음부터 다시 해요 · 도토리도 그때부터');
});
// 3.4.0 review: the hold's toast waited (ttl 20 s) behind the crowd and played after the forest had changed, saying the forest would change and
// holding the change's banner back for its 3.2 s. ui/index.js marks it stale once the hold is over and drops it, showing or waiting, at the
// forestShift: the banner follows at once and the toast never comes after it.
test('3.4.0 the forest hold toast is dropped at the change and never plays after it; the banner shows at once',()=>{
  let holding=true;
  const holdToast=n=>n.id==='forest' && n.kind==='toast';
  const run=strip(()=>true,n=>holdToast(n) && !holding);
  crowd(run);
  run.q.enqueue(FOREST_HOLD.toast,'','forest','toast',{priority:5,duration:3200,ttl:20000});
  run.q.update();
  run.advance(1000);
  assert.equal(run.shownTitles.at(-1),'대장의 함성','the toast waits behind the boss');
  holding=false;run.q.drop(holdToast);
  run.q.enqueue('숲이 움직였어요!','',null,'banner',{overModal:true,priority:5,duration:3600,ttl:12000});
  run.advance(20000);
  assert.ok(!run.shownTitles.includes(FOREST_HOLD.toast),'shown: '+run.shownTitles.join(' | '));
  assert.ok(run.shownTitles.includes('숲이 움직였어요!'));
  // Showing when the change comes: it ends at once and the banner takes the strip.
  holding=true;
  const lone=strip(()=>true,n=>holdToast(n) && !holding);
  lone.q.enqueue(FOREST_HOLD.toast,'','forest','toast',{priority:5,duration:3200,ttl:20000});
  lone.q.update();
  assert.deepEqual(lone.shownTitles,[FOREST_HOLD.toast]);
  holding=false;lone.q.drop(holdToast);
  lone.q.enqueue('숲이 넓어졌어요!','',null,'banner',{overModal:true,priority:5,duration:3600,ttl:12000});
  lone.advance(10);
  assert.deepEqual(lone.shownTitles,[FOREST_HOLD.toast,'숲이 넓어졌어요!']);
});
// 3.5.0 review: on phones (stages 7, 15, 17) a guest's intro never showed and the frog's rule toast expired behind a fever and resist lines.
test('3.5.0 a guest\'s intro and its rule toast show behind the crowd, a long fever and later resist lines, and before the waiting resist lines',()=>{
  const run=strip();
  crowd(run);
  run.q.enqueue('청개구리 · 마지막으로 맞힌 초소의 색으로 물들어요','','treeFrog','intro',GUEST_INTRO_NOTICE);
  run.q.enqueue('청개구리가 새총 색으로 물들었어요','같은 종류 초소는 35%만','treeFrog','resist',GUEST_RULE_NOTICE);
  run.q.update();
  run.advance(6000);
  for(const name of ['D','E','F']) run.q.enqueue('resist '+name,'',null,'resist',{duration:2200,ttl:Infinity});
  run.q.enqueue('피버 2!','',null,'fever',{duration:2000,ttl:Infinity});
  run.advance(60000);
  const order=run.shownTitles, intro=order.indexOf('청개구리 · 마지막으로 맞힌 초소의 색으로 물들어요'), rule=order.indexOf('청개구리가 새총 색으로 물들었어요');
  assert.ok(intro>=0 && rule>=0,'shown: '+order.join(' | '));
  assert.ok(intro<order.indexOf('resist A') && rule<order.indexOf('resist A'),'ahead of the resist lines: '+order.join(' | '));
  assert.ok(GUEST_INTRO_NOTICE.ttl===Infinity && GUEST_RULE_NOTICE.ttl===Infinity && GUEST_INTRO_NOTICE.priority>NOTICE_PRIORITY.resist);
});
test('the 눈보라 toast shows over a modal sheet that holds the other notices back',()=>{
  const run=strip(n=>n.overModal || n.kind==='boss');
  crowd(run);
  run.q.enqueue('눈보라: 철갑 눈','',null,'toast',TWIST_NOTICE);
  run.q.update();
  run.advance(8000);
  assert.ok(run.shownTitles.includes('눈보라: 철갑 눈'));
  assert.ok(!run.shownTitles.includes('resist A'),'the sheet still holds the others back');
});
test('the twist notice outranks the notices that crowd it and may wait most of the 17 s countdown',()=>{
  const {priority,ttl,duration,overModal}=TWIST_NOTICE;
  for(const kind of ['toast','banner','ability','modifier','lucky','resist','jackpot','evolve']) assert.ok(priority>NOTICE_PRIORITY[kind],kind);
  for(const kind of ['boss','bite','ambush']) assert.ok(priority<NOTICE_PRIORITY[kind],kind);
  assert.ok(ttl>=15000 && ttl<=17000 && duration>=3000 && overModal);
});
test('a notice pushed aside by a more pressing one comes back for the rest of its time, and a stale one is dropped',()=>{
  const run=strip();
  run.q.enqueue('resist A','',null,'resist',{duration:2200,ttl:Infinity});
  run.q.update();
  run.advance(1000);
  run.q.enqueue('boss','',null,'boss',{duration:2800,ttl:8000});
  run.q.enqueue('late','',null,'banner',{duration:1000,ttl:500});
  run.q.update();
  assert.deepEqual(run.shownTitles,['resist A','boss']);
  run.advance(2800);
  assert.deepEqual(run.shownTitles,['resist A','boss','resist A'],'the resistance line returns, the 0.5 s banner expired');
  run.q.enqueue('resist A','',null,'resist',{});
  assert.equal(run.q.waiting.length,0,'a title that is showing is not queued twice');
});

// ---- 3.2.2 the briefing keeps the road list near the top (audit D13) ----
// The briefing's parts in the order a phone reads them: the rule cards above the roads, the roads, and what waits in the details.
function briefingOrder(overlay) {
  const order=[];
  const walk=(node,inDetails)=>{
    if(typeof node!=='object') return;
    if(node.className?.includes('ag-roads')) order.push({kind:'roads',inDetails});
    if(node.className?.includes('ag-brief-tip')) order.push({kind:'tip',inDetails,text:node.children.filter(c=>typeof c==='string').join('')});
    for(const child of node.children ?? []) walk(child,inDetails || node.tag==='details');
  };
  walk(overlay,false);
  return order;
}
test('the first late stage explains the winter\'s rules above the roads; the next ones fold them, so the road list stays near the top',t=>{
  setupDom(t);
  const sim=createSim({holdIntro:true});
  for (const p of sim.state.plots) p.open=true;   // every site has been open since stage 4
  const read=chapter=>{
    Object.assign(sim.state,{chapter,phase:'chapterIntro',unlocked:CHAPTERS.slice(0,chapter).flatMap(ch=>ch.unlock)});
    const order=briefingOrder(screensFor(sim).overlay), roads=order.findIndex(p=>p.kind==='roads');
    return {above:order.slice(0,roads).filter(p=>p.kind==='tip').map(p=>p.text),folded:order.filter(p=>p.inDetails && p.kind==='tip').map(p=>p.text),roads};
  };
  const brief9=chapterBrief(9), brief10=chapterBrief(10);
  assert.equal(rulesSeen(8),false); assert.equal(rulesSeen(9),false); assert.equal(rulesSeen(10),true); assert.equal(rulesSeen(20),true);
  const first=read(9);
  assert.ok(first.above.some(t=>t.startsWith('겨울 보급')) && first.above.some(t=>t.startsWith('눈보라')) && first.above.some(t=>t.startsWith('겨울 징조')),'new there: '+first.above.join(' | '));
  assert.ok(!first.above.some(t=>t.startsWith('정예 특성')||t.startsWith('매복')||t.startsWith('현상수배')),'the three surprises wait in the details');
  assert.equal(first.folded.filter(t=>/정예 특성|매복|현상수배/.test(t)).length,3);
  const later=read(10);
  assert.deepEqual(later.above.filter(t=>t.startsWith('겨울 보급')||t.startsWith('눈보라')),[],'seen in stage 9');
  assert.ok(later.above.some(t=>t.startsWith('겨울 징조 · '+brief10.omen.name)),'the stage\'s own rule stays in view');
  assert.ok(later.folded.some(t=>t.startsWith('겨울 보급')) && later.folded.some(t=>t.startsWith('눈보라')),'folded, not gone');
  // Fewer cards above the roads than the seven of 3.2.0 (stage 9) and the six of its second stage.
  assert.ok(first.above.length<=5 && later.above.length<=3,first.above.length+' / '+later.above.length+' :: '+first.above.join(' | ')+' :: '+later.above.join(' | '));
  assert.ok(brief9.omen && brief9.twist && brief9.surprises.length===3);
  // Stages before the winter are as they were.
  assert.equal(read(8).folded.some(t=>t.startsWith('겨울')),false);
});

test('3.2.3 the skill pad is the horn\'s gauge, honey and the burning log: no log button, no horn button, no C or V key, every refusal in words',()=>{
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8'), css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(ui,/<div class="ag-rally" role="progressbar"/,'the horn is a gauge, not a button');
  assert.doesNotMatch(ui,/class="ag-skill ag-rally"|ag-log|KeyC|KeyV/);
  assert.match(ui,/class="ag-ult" aria-label="불 통나무" aria-keyshortcuts="Space"/);
  // 3.6.0: the log is thrown at what is within reach, so 'noTarget' (nothing within LOGROLL.throwReach) replaces 'noRoad' (no road beside the hero).
  for (const reason of ['phase','notReady','noTarget','busy']) assert.match(ui,new RegExp(reason+':\'불 통나무'));
  assert.match(ui,/noTarget:'[^']*'\+K\.LOGROLL\.throwReach\+'m 안으로 다가가요'/,'it says how near to come');
  assert.doesNotMatch(ui,/noRoad/);
  assert.match(ui,/rally:\{auto:'응원 나팔은 저절로 울려요'\}/); assert.match(ui,/logRoll:\{retired:'통나무는 불 통나무로 합쳐졌어요'\}/);
  assert.match(css,/\.ag-skills > :nth-child\(1\) \{ grid-area: 1\/1\/2\/3;/,'the gauge spans the pad above the two buttons');
  assert.match(css,/#ui \.ag-rally \{[^}]*pointer-events: none;/,'the gauge takes no touch');
});

// 3.6.0 불 통나무, one throw: a full gauge with nothing within LOGROLL.throwReach rests ('멀어요', the 'far' class: no glow) and the button lights
// ('불!') once the sim has an aim (h.logPreview). The HUD's own lines (src/ui/index.js) run here on a stand-in button, fed by a real sim's hero.
test('3.6.0 the burning log button reads 멀어요 and rests (far) while its gauge is full and nothing is within reach, 불! once something is',()=>{
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8'), css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  const block=ui.match(/const pct=Math\.floor\(Math\.min\(1,h\.ult\)\*100\);[\s\S]*?ult\.setAttribute\('aria-disabled',String\(!h\.ultReady\)\);\n\s*\}/)?.[0];
  assert.ok(block,'the ult button block');
  const button=()=>({vars:{},attrs:{},classes:new Set(),lastChild:{text:''},style:{setProperty(k,v){ button.last.vars[k]=v; }},setAttribute(k,v){ this.attrs[k]=v; }});
  const table=ui.match(/const ULT_STATE=(Object\.freeze\(\{[^\n]*\}\));/)?.[1];
  assert.ok(table,'the button\'s words');
  const sync=new Function('label','flag','const ULT_STATE='+table+';let lastPct=-1,lastReady=null,lastAim=null;return (h,ult,live)=>{'+block+'};')(
    (el,text)=>{ el.text=text; },(el,cls,on)=>{ if (on) el.classes.add(cls); else el.classes.delete(cls); });
  const show=(h,live=s)=>{ const ult=button.last=button(); sync(h,ult,live); return {text:ult.lastChild.text,aria:ult.attrs['aria-label'],classes:[...ult.classes].sort(),charge:ult.vars['--charge']}; };
  // A wave of one (tough) mouse on the north road; the hero far from it, then beside it.
  const stage=3, data={WAVES:WAVES.map((waves,i)=>i===stage-1 ? [{groups:[group('mouse',1,1)]}] : waves)};
  const ticksFor=seconds=>Math.ceil(seconds/DT-1e-9);
  const sim=practiceSim(stage,{seed:5,data}), s=sim.state, h=s.hero;
  if (s.phase==='chapterIntro') sim.cmd({type:'skipIntro'});
  if (s.phase==='build') sim.cmd({type:'ready'});
  const away=()=>Object.assign(h,{x:30,z:30});
  for (let i=0;i<ticksFor(20) && !s.enemies.some(e=>e.d>4);i++) { away(); sim.step(DT); for (const e of s.enemies) e.hp=e.maxHp=1e6; }
  const mouse=s.enemies.find(e=>e.d>4);
  away(); sim.step(DT); Object.assign(h,{ult:0.42,ultReady:false});
  assert.equal(h.logPreview,null);
  assert.deepEqual(show(h),{text:'42%',aria:'불 통나무 · 42%',classes:[],charge:'42%'});
  Object.assign(h,{ult:1,ultReady:true});
  for (let i=0;i<ticksFor(0.2);i++) { away(); sim.step(DT); }
  assert.equal(h.logPreview,null);
  assert.deepEqual(show(h),{text:'멀어요',aria:'불 통나무 · 던질 적이 멀어요',classes:['far','ready'],charge:'100%'});
  Object.assign(h,{x:mouse.x+3,z:mouse.z});
  for (let i=0;i<ticksFor(0.2);i++) sim.step(DT);
  assert.equal(h.logPreview?.id,mouse.id);
  assert.deepEqual(show(h),{text:'불!',aria:'불 통나무 · 던질 수 있어요',classes:['ready'],charge:'100%'});
  // The aim is never saved: a reload starts without one (the sim aims again once its gauge is full in a wave).
  const saved=sim.save();
  assert.ok(!JSON.stringify(saved).includes('logPreview'));
  assert.equal(createSim({data,save:saved}).state.hero.logPreview,null);
  // Outside a wave the press is refused for the phase: '준비', at rest.
  assert.deepEqual(show(h,{...s,phase:'build'}),{text:'준비',aria:'불 통나무 · 적이 오면 쓸 수 있어요',classes:['far','ready'],charge:'100%'});
  assert.deepEqual(sim.cmd({type:'ult'}),{ok:true});
  // The throw in the air, then the log rolling: a full gauge (a leader's mark, the slot's prize) reads '굴러요' and the sim shows no aim, since a press
  // would be refused 'busy'.
  Object.assign(h,{ult:1,ultReady:true});
  assert.ok(h.casting>0);
  sim.step(DT);
  assert.equal(h.logPreview,null);
  assert.deepEqual(show(h),{text:'굴러요',aria:'불 통나무 · 통나무가 구르고 있어요',classes:['far','ready'],charge:'100%'});
  for (let i=0;i<ticksFor(0.6) && h.casting>0;i++) sim.step(DT);
  assert.ok(s.logs.length>0,'the log still rolls');
  assert.equal(h.logPreview,null);
  assert.equal(h.casting,0);
  show(h,{...s,phase:'build'});
  assert.equal(show(h).text,'굴러요','the rolling log alone keeps the button resting');
  assert.equal(sim.cmd({type:'ult'}).reason,'busy');
  // The rest: no glow, a dimmer button (the ready glow and its ring are the 'in reach' look).
  assert.match(css,/#ui \.ag-ult\.ready\.far \{ animation: none;/);
  assert.match(css,/#ui \.ag-ult\.ready\.far::after \{ animation: none;/);
});

// ---- 3.4.0 자라는 끝없는 숲 (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고", "끝없는숲 모드에서는 숲모양 변형을 좀 주고
// 주기적으로 구멍 위치도"): eight roads on a phone, the change told two waves ahead, the hold, the resting towers, the minimap from the sim's board ----
import { register as registerLoader } from 'node:module';
import { ENDLESS, PAD } from '../src/data/constants.js';
import { ENDLESS_MAP, FOREST, LOGICAL, SITE_BASE, CLEARINGS, RESTING, forestChange, changesAt, forestAhead } from '../src/data/endless-forest.js';
import { ROAD_SIDES, ROAD_TINTS, roadColor } from '../src/data/road-cues.js';
import { road as roadOf, roadNames, byRoad, endlessBrief, FOREST_LINE, SCOUT_TIP } from '../src/ui/briefing.js';
import { forestTag, forestChip, forestDetail, forestBanner, foldBriefs, forestPending, forestHolding, FOREST_HOLD, FOREST_RESTORED, FOREST_TAGS, BRIEF_LINES } from '../src/ui/forecast.js';
import { IDLE, STAR_TOP } from '../src/ui/tray.js';
import { STAR } from '../src/data/constants.js';
import { ENDLESS_INTRO } from '../src/ui/screens.js';
import { FOREST_TODO } from '../src/sim/todo.js';
import { number } from '../src/ui/dom.js';
import { driver as endlessDriver } from './_fixtures/endless-driver.mjs';
import { MAP as STORY_MAP } from '../src/data/map.js';

const FOREST_OFF=ENDLESS.offset,STAR_CAP=STAR.saveMax;
const endlessFixture=name=>JSON.parse(readFileSync(new URL('./_fixtures/endless-330-'+name+'.json',import.meta.url),'utf8'));
// A 3.3.0 save at the start of endless wave 37 moved on to the start of wave k (as tests/endless-forest.test.mjs does).
function endlessAt(k) {
  const out=endlessFixture('k37-start'),cp=out.checkpoints.wave;
  Object.assign(cp.wave,{latest:FOREST_OFF+k-1,latestIndex:k-2,next:FOREST_OFF+k});
  cp.waveStart={called:false,bonus:0};cp.skippedCountdown=0;
  cp.endless={current:k-1,wave:k-1};out.run.endlessBest=Math.max(out.run.endlessBest,k-1);
  cp.tick+=(k-37)*3600;cp.t=cp.tick*DT;
  return createSim({save:out,manualUpgrade:true});
}
// The forecast of endless wave k for a seed (the sim's own preview, as the countdown shows it).
function endlessPreview(c,seed,k) {
  c.s.run.seed=seed;
  c.s.wave={...c.s.wave,latest:FOREST_OFF+k-1,next:FOREST_OFF+k,nextMod:undefined,nextChampions:undefined,preview:[],running:[]};
  wavePreview(c);
  return c.s.wave;
}

test('3.4.0 every road row of the endless forest has a name, a short, a tint and an arrow; the logical roads sort N E W S NE SW NW SE',()=>{
  const SHORTS={N:'북',E:'동',W:'서',S:'남',NE:'솔',SW:'꽃',NW:'풍',SE:'버'};
  assert.equal(ENDLESS_MAP.paths.length,18);
  for(const {id} of ENDLESS_MAP.paths) {
    const base=SITE_BASE[id],r=roadOf(id);
    assert.ok(base,id+' belongs to a logical road');
    assert.equal(r.side,base,id);
    assert.equal(r.short,SHORTS[base],id+' short');
    assert.equal(r.name,ROAD_SIDES[base]+' 길',id+' name');
    assert.equal(ROAD_SIDES[id],ROAD_SIDES[base],id+' alias');
    assert.equal(roadColor(id),roadColor(base),id+' tint');
    assert.notEqual(roadColor(id),'#fff1cd',id+' has a tint of its own road');
  }
  assert.deepEqual(['NE','SW','NW','SE'].map(id=>ROAD_SIDES[id]),['솔숲','꽃밭','풍차','버섯']);
  assert.equal(roadNames(['Nx','NE']),'북쪽·솔숲');
  assert.equal(roadNames(['SEb','Ss','NEb','En']),'동쪽·남쪽·솔숲·버섯');
  assert.deepEqual(['SE','NW','S','NE','W','SW','E','N'].sort(byRoad),['N','E','W','S','NE','SW','NW','SE']);
  assert.deepEqual(LOGICAL.map(r=>r.id),['N','E','W','S','NE','SW','NW','SE']);
  // The style sheet: an arrow for each corner, and the four tints as variables (road-cues.js is the truth).
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  for(const [side,deg] of [['NE',45],['SE',135],['SW',-135],['NW',-45]]) assert.ok(css.includes(':is(.ag-road-sign,.ag-way) [data-side="'+side+'"] {rotate:'+deg+'deg;}'),side);
  for(const id of ['NE','SW','NW','SE']) assert.ok(css.includes('--road-'+id.toLowerCase()+': #'+ROAD_TINTS[id].toString(16).padStart(6,'0')+';'),id+' tint variable');
  // The edge pointers wear the road's short (솔 꽃 풍 버 for the new roads), read from the sim's board.
  const pointers=readFileSync(new URL('../src/ui/pointers.js',import.meta.url),'utf8');
  assert.match(pointers,/roadName\(road\)\.short/);
  assert.match(pointers,/for \(const b of map\.burrows\)/);
});

test('3.4.0 the endless forecast keeps two lines at 360 px through wave 240 (seeds 1-20), and its tags are the sites the change digs',t=>{
  setupDom(t);
  let c;createSim({seed:1,mode:'endless',practice:true},x=>{c=x;});
  // The upright 360 px phone's line for the briefs (the band less the streak column, the panel's padding: the 3.2.2 model above).
  const LINE=360-122-6-18;
  let worst=0,tagged=0,changes=0,missing=0;
  for(let seed=1;seed<=20;seed++) for(let k=1;k<=240;k++) {
    const w=endlessPreview(c,seed,k),ahead=w.forestNext,tagOf=row=>forestTag(row,ahead);
    const rows=[...w.preview].sort((a,b)=>byRoad(a.pathId,b.pathId)),folded=foldBriefs(rows,LINE,tagOf);
    // The briefs left, and the "+N" chip when some fold (a brief of its own width).
    const shown=rows.filter(r=>!folded.includes(r));
    const lines=briefLines([...shown,...(folded.length ? [{pathId:'more',enemies:[],champions:0}] : [])],LINE,0,tagOf);
    worst=Math.max(worst,lines);
    assert.ok(lines<=BRIEF_LINES,'seed '+seed+' wave '+k+': '+lines+' lines');
    // The warning ladder: two waves ahead, one wave ahead, then the wave itself (w.forestNext).
    const next=[k,k+1,k+2].find(changesAt);
    if(next) assert.deepEqual([ahead?.k,ahead?.in],[next,next-k],'seed '+seed+' wave '+k);
    else assert.equal(ahead,null,'seed '+seed+' wave '+k+' has no change ahead');
    const tags=rows.filter(tagOf);
    if(!changesAt(k)) {assert.equal(tags.length,0);continue;}
    // The forestShift of wave k digs change.to (opened): every dug site the wave sends animals down wears the tag, and nothing else does.
    const change=forestChange(seed,k),dug=new Set(change.to),present=new Set(rows.map(r=>r.pathId));
    assert.deepEqual(tags.map(r=>r.pathId).sort(),[...dug].filter(id=>present.has(id)).sort(),'seed '+seed+' wave '+k);
    // 4.0.0: k97 opens SE while k94's extra burrow move (풍차 언덕) goes back: the new road's site says 'open', the returning one 'move'.
    const isNew=id=>change.kind==='open' && SITE_BASE[id]===LOGICAL[change.opened].id;
    for(const r of tags) assert.equal(tagOf(r),isNew(r.pathId) ? 'open' : 'move');
    tagged+=tags.length;changes++;missing+=[...dug].filter(id=>!present.has(id)).length;
    // An opening's new road sends its scouts at once: the tag is always on the forecast.
    if(change.kind==='open') assert.ok(change.to.some(id=>isNew(id) && present.has(id)),'the new road is on the forecast of wave '+k);
  }
  assert.equal(worst,2,'some waves take both lines');
  // 4.0.0: 36 regular changes a seed through k240, and 풍차 언덕's eight extra moves (k76-94, k196-214).
  assert.ok(changes===20*44 && tagged>=changes,'tags at '+changes+' changes: '+tagged+' rows ('+missing+' dug sites send no file that wave)');
});

test('3.4.0 a crowded brief folds escort-only roads first, then plain ones, behind one +N chip; tagged and surge roads stay',()=>{
  const LINE=214;
  const plain=id=>({pathId:id,enemies:['ant'],champions:0});
  const crowned=(id,n)=>({pathId:id,enemies:['beetle'],champions:n,affixes:['barrier']});
  const escorts=id=>({pathId:id,enemies:['ant'],champions:0,escorts:[{enemy:'ant',count:3}]});
  const rows=[crowned('N',3),crowned('E',2),crowned('W',3),escorts('S'),plain('NE'),crowned('SW',2),escorts('NW'),crowned('SE',3)];
  const ahead={k:97,in:0,kind:'open',to:['SE']},tagOf=row=>forestTag(row,ahead);
  assert.ok(briefLines(rows,LINE,0,tagOf)>BRIEF_LINES,'the whole brief would need '+briefLines(rows,LINE,0,tagOf)+' lines');
  const folded=foldBriefs(rows,LINE,tagOf),shown=rows.filter(r=>!folded.includes(r));
  assert.deepEqual(folded.slice(0,2).map(r=>r.pathId),['NW','S'],'the escort-only roads go first, the last first');
  assert.ok(!folded.some(r=>r.pathId==='SE'),'the road the forest opens keeps its brief');
  assert.ok(briefLines(shown,LINE,0,tagOf)<=BRIEF_LINES,'two lines or fewer');
  assert.deepEqual(foldBriefs(rows.slice(0,3),LINE),[],'a brief that fits folds nothing');
  // The tags' widths: the brief model counts them, as measured.
  assert.equal(briefWidth(plain('N'),'move'),BRIEF.sign+FOREST_TAGS.move.width);
  assert.equal(briefWidth(plain('N'),'open'),BRIEF.sign+FOREST_TAGS.open.width);
  // The style sheet hides the folded roads only in the collapsed upright form, and shows the chip there.
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  const phone=css.indexOf('3.4.0: the collapsed panel keeps to two lines');
  assert.ok(phone>css.indexOf('@media (max-width:600px) and (min-height:501px), (max-width:600px) and (orientation:portrait) {\n  .ag-band {container:ag-band/inline-size;}'),'inside the upright phone block');
  assert.ok(css.includes('.ag-context:not([aria-expanded="true"]) .ag-way.ag-folded {display:none;}'));
  assert.match(css,/\.ag-way-more \{ display: none; \}/);
});

test('3.4.0 the tree chip counts down two waves ahead, says 곧 while the change waits, and the banners and notices name what changed',t=>{
  setupDom(t);
  let c;createSim({seed:1,mode:'endless',practice:true},x=>{c=x;});
  for(const [k,kind] of [[25,'open'],[31,'move']]) {
    const two=endlessPreview(c,1,k-2).forestNext,one=endlessPreview(c,1,k-1).forestNext;
    assert.equal(forestChip(two,false).text,'숲 변화 · 2웨이브 뒤');
    assert.equal(forestChip(one,false).text,'숲 변화 · 1웨이브 뒤');
    const now=endlessPreview(c,1,k).forestNext;
    assert.equal(forestChip(now,true).text,'숲 변화 · 곧','the wave of the change, before it happens');
    assert.equal(forestChip(now,false),null,'once it has happened the tags say it');
    assert.equal(now.kind,kind);
  }
  // 3.4.0 review: the detail names just the road, so it reads whole on the hint line (cut past 22 characters) and says 길 once.
  assert.equal(forestDetail(forestAhead(1,23)),'2웨이브 뒤 솔숲\u00a0길이 열려요');
  assert.equal(forestDetail(forestAhead(1,30)),'1웨이브 뒤 북쪽 굴 이사');
  assert.equal(forestDetail(forestAhead(1,25)),'곧 솔숲\u00a0길이 열려요');
  for(let seed=1;seed<=20;seed++) for(let next=FOREST.from-FOREST.warnAhead;next<=300;next++) {
    const ahead=forestAhead(seed,next);
    if(ahead) assert.ok(Array.from(forestDetail(ahead)).length<=22,seed+'/'+next+': '+forestDetail(ahead));
  }
  assert.deepEqual(forestBanner({kind:'open',road:'NE',plots:['G1','G2','G3','G4','G5']}),['숲이 넓어졌어요!','솔숲 길이 열렸어요 · 새 초소 자리 5곳']);
  assert.deepEqual(forestBanner({kind:'move',moved:['S','N']}),['숲이 움직였어요!','북쪽·남쪽 굴이 자리를 옮겼어요 · 새 굴에서 와요']);
  assert.deepEqual(FOREST_RESTORED,['숲이 그새 바뀌었어요','끝없는 숲이 커지고 굴이 옮겨 갔어요. 지도를 확인해요']);
  assert.equal(FOREST_HOLD.toast,'남은 동물을 모두 돌려보내면 숲이 바뀌어요');
  assert.equal(FOREST_HOLD.breather,'숲이 바뀐 뒤 정비 시간');
  // The briefing: the endless start line and the schedule, the opening road's 열려요 and its scouts, a moved burrow's 이사.
  assert.equal(FOREST_LINE,'끝없는 숲은 자라요: 25·49·73·97웨이브에 새 길이 열리고, 6웨이브마다 굴이 옮겨 가요.');
  assert.deepEqual(CLEARINGS.map(r=>r.from),[25,49,73,97]);
  endlessPreview(c,1,25);
  let brief=endlessBrief(c.s);
  assert.equal(brief.forestLine,FOREST_LINE);assert.equal(brief.scoutLine,SCOUT_TIP);
  assert.deepEqual(brief.roads.filter(r=>r.isNew).map(r=>r.id),['NE']);
  assert.deepEqual(brief.roads.map(r=>r.side),['N','E','W','S','NE']);
  endlessPreview(c,1,31);brief=endlessBrief(c.s);
  assert.equal(brief.scoutLine,'');
  assert.deepEqual(brief.roads.filter(r=>r.moved).map(r=>r.id),['Nx']);
  assert.equal(ENDLESS_INTRO,'무리가 끝없이 와요. 몇 번째 무리까지 지킬 수 있을까요?');
  // The notices: a hold toast, a banner for each change, the restore notice once per load (ui/index.js).
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  assert.match(ui,/case 'forestHold':enqueue\(FOREST_HOLD\.toast,/);
  assert.match(ui,/case 'forestShift':\{const \[title,line\]=forestBanner\(e\);notices\.drop\(holdToast\);enqueue\(title,line,'forest','banner',FOREST_NOTICE\)/);
  // 3.4.0 review: a hold toast still waiting when the forest changes is dropped (stale once the hold is over), so the banner comes at once.
  assert.match(ui,/stale:n=>\(n\.kind==='fever' && !state\(\)\?\.fever\.t\) \|\| \(holdToast\(n\) && !forestHolding\(state\(\),getSim\(\)\)\)/);
  // While the chip shows, its detail leads the hint line (a tap on an upright phone opens on the road's name).
  assert.match(ui,/waveHints\.update\(w\.next,\[forestLead,twistLine,tip,\.\.\.lines,\.\.\.forecastCounters\]\)/);
  assert.match(ui,/case 'forestRestored':if\(told\(surprisesSaid,'forestRestored:'\+live\.gen\)\) enqueue\(FOREST_RESTORED\[0\],FOREST_RESTORED\[1\],'forest','banner'/);
  assert.match(ui,/<b><\/b><span class="ag-forest-chip" hidden><\/span><span class="ag-forecast-mod">/);
  assert.ok(icon('forest')!==icon('nothing-like-it'),'the chip has a tree of its own');
});

test('3.4.0 during the hold the call bar reads 숲 정리 중 and cannot call; the hint line says why; the countdown after it is the breather',t=>{
  const sim=createSim({save:endlessFixture('k24-countdown'),manualUpgrade:true}),drive=endlessDriver(sim),s=sim.state;
  sim.drainEvents();
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  assert.match(ui,/label\(call\.firstElementChild,holding\?FOREST_HOLD\.call:/,'the call label while holding');
  assert.match(ui,/visible\(call,\(\(w\.canCall \|\| live\.phase==='build'\) && w\.next!=null\) \|\| holding\);/);
  assert.equal(FOREST_HOLD.call,'숲 정리 중');
  let held=0,before=0,shift=null,todoSeen=false;
  for(let i=0;i<60*60*8 && !shift;i++) {
    drive();sim.step(DT);
    const events=sim.drainEvents();
    if(forestHolding(s,sim)) {
      held++;
      assert.equal(forestPending(s,sim),true);
      if(held===30) todoSeen=sim.todo().includes(FOREST_TODO.hold);
    } else if(!held) before++;
    shift=events.find(e=>e.type==='forestShift') ?? null;
  }
  assert.ok(before>0 && held>0,'the hold came after the wave: '+before+' ticks before, '+held+' held');
  assert.ok(todoSeen,'the hint line says '+FOREST_TODO.hold);
  assert.ok(shift,'the forest changed');
  assert.equal(forestHolding(s,sim),false,'the change has happened');
  assert.equal(forestPending(s,sim),false);
  assert.equal(s.wave.forestNext.in,0);
  assert.equal(forestChip(s.wave.forestNext,forestPending(s,sim)),null);
});

test('3.4.0 a resting tower wears 쉬는 초소 and sells for every acorn (제값에 팔기); a resting card says so; a 256-star tower shows 최고',t=>{
  setupDom(t);
  // 3.4.0 review: a tower rests only when its own reach misses every open road. Wave 37 digs NE, 7.2 m from G5: a leaf trap there rests, a
  // sling does not (tests/endless-forest.test.mjs).
  const sim=endlessAt(37),s=sim.state;
  const root=new Element('section'),tray=makeTray(root,()=>s,cmd=>sim.cmd(cmd));
  const p=s.plots.find(q=>q.id==='G5');
  const stand=()=>{Object.assign(s.hero,{x:p.padX,z:p.padZ});sim.setMove(0,0);for(let i=0;i<30;i++) sim.step(DT);tray.refresh(s,sim);};
  stand();
  const note=root.querySelector('.ag-site-note');
  assert.equal(note.textContent,IDLE.site);
  assert.equal(note.parentElement.firstChild,note,'above the cards, where a phone\'s sheet does not scroll it away');
  // The note follows the card: on for a card that would rest here, off for one that reaches a road.
  assert.equal(sim.cmd({type:'select',plotId:'G5',family:'trap'}).ok,true);tray.refresh(s,sim);
  assert.equal(note.hidden,false,'the trap card on G5 says it may rest');
  assert.equal(sim.cmd({type:'select',plotId:'G5',family:'sling'}).ok,true);tray.refresh(s,sim);
  assert.equal(note.hidden,true,'a sling on G5 reaches NE: no note');
  assert.equal(sim.cmd({type:'build',plotId:'G5',family:'trap'}).ok,true);
  stand();
  const trap=s.towers.find(q=>q.plotId==='G5'),info=sim.towerInfo(trap.id);
  assert.equal(info.idle,true);assert.equal(info.expectedDps,0);
  const chip=root.querySelector('.ag-idle-chip');
  assert.equal(chip.hidden,false);assert.equal(chip.textContent,'쉬는 초소');
  assert.equal(root.querySelector('.ag-sell').firstChild.textContent,IDLE.sell+number(trap.invested));
  assert.equal(info.sellValue,trap.invested);
  assert.equal(root.querySelector('.ag-lanes').textContent,IDLE.line);
  assert.equal(root.querySelector('.ag-compare').textContent,'','no damage line beside the chip');
  assert.ok(sim.todo().includes(FOREST_TODO.idle),'the hint line says a resting tower sells for its price');
  // 3.4.0 review safety net: a tower the forecast expects to hit never wears the chip or the full-price label, whatever idle says.
  tray.refresh(s,{...sim,towerInfo:id=>({...sim.towerInfo(id),expectedDps:3.5})});
  assert.equal(chip.hidden,true);
  assert.match(root.querySelector('.ag-sell').firstChild.textContent,/^꾹 눌러 팔기 · /);
  assert.notEqual(root.querySelector('.ag-lanes').textContent,IDLE.line);
  tray.refresh(s,sim);assert.equal(chip.hidden,false);
  // 최고: a Lv5 tower with STAR.saveMax stars buys no more star (towerInfo starMax, the economy's cap).
  tray.refresh(s,{...sim,towerInfo:id=>({...sim.towerInfo(id),level:5,starLevel:256,starMax:256,starCost:null,starDue:null,nextCost:0,branchChoice:null,next:null})});
  const badge=root.querySelector('.ag-starup-badge');
  assert.equal(badge.textContent,'★256 '+STAR_TOP);assert.ok(badge.classList.contains('top'));
  const button=root.find(n=>n.tag==='button' && n.className.includes('ag-upgrade'));
  assert.equal(button.textContent,STAR_TOP);assert.equal(button.disabled,true);assert.equal(button.hidden,false);
  // Seed 1 at wave 43 digs NEb: G4's nominal circle misses it but a sling's reach does not. No chip, the usual share, no note on any card.
  const k43=endlessAt(43),s43=k43.state,root43=new Element('section'),tray43=makeTray(root43,()=>s43,cmd=>k43.cmd(cmd));
  const g4=s43.plots.find(q=>q.id==='G4');
  Object.assign(s43.hero,{x:g4.padX,z:g4.padZ});k43.setMove(0,0);for(let i=0;i<30;i++) k43.step(DT);
  assert.ok(s43.openPaths.includes('NEb'));
  for(const o of k43.buildOptions('G4')) {
    assert.equal(k43.cmd({type:'select',plotId:'G4',family:o.family}).ok,true);tray43.refresh(s43,k43);
    assert.equal(root43.querySelector('.ag-site-note').hidden,true,o.family+' on G4');
  }
  assert.equal(k43.cmd({type:'build',plotId:'G4',family:'sling'}).ok,true);
  for(let i=0;i<2;i++) k43.step(DT);
  tray43.refresh(s43,k43);
  const sling=s43.towers.find(q=>q.plotId==='G4');
  assert.equal(root43.querySelector('.ag-idle-chip').hidden,true);
  assert.match(root43.querySelector('.ag-sell').firstChild.textContent,/^꾹 눌러 팔기 · /);
  assert.equal(k43.towerInfo(sling.id).sellValue,Math.floor(sling.invested*PAD.refund));
  // Off the endless forest nothing rests: the resting sites are not story sites.
  assert.ok(RESTING.every(id=>!s.plots.some(q=>q.id===id && q.chapter<5)));
});

// 3.4.0 integration (the economy track's cap meets the HUD track's label; the test above stubs towerInfo): a real tower at STAR.saveMax bought
// stars in the grown forest reads 최고 from the sim's own towerInfo.starMax, its button is off, and the sim refuses a star however rich.
test('3.4.0 a real tower at the star cap wears 최고 in the tray, from the sim\'s own towerInfo, and buys no further star',t=>{
  setupDom(t);
  const save=endlessFixture('k37-start'),cp=save.checkpoints.wave,row=cp.towers.find(q=>q.plotId==='N3');
  assert.deepEqual([row.type,row.level,row.starUps.length],['sling',5,5]);
  const rolls=['dmg','rate','range','crit'];
  row.starUps=Array.from({length:STAR_CAP},(_,i)=>row.starUps[i] ?? {result:rolls[i%4],jackpot:false});
  const sim=createSim({save,manualUpgrade:true}),s=sim.state;
  const root=new Element('section'),tray=makeTray(root,()=>s,cmd=>sim.cmd(cmd));
  const p=s.plots.find(q=>q.id==='N3');
  Object.assign(s.hero,{x:p.padX,z:p.padZ});sim.setMove(0,0);
  for(let i=0;i<30;i++) sim.step(DT);
  assert.equal(s.hero.padPlotId,'N3');
  const capped=s.towers.find(q=>q.plotId==='N3'),info=sim.towerInfo(capped.id);
  assert.deepEqual([info.starLevel,info.starMax,info.starCost],[STAR_CAP,STAR_CAP,null]);
  tray.refresh(s,sim);
  const badge=root.querySelector('.ag-starup-badge');
  assert.equal(badge.textContent,'★'+STAR_CAP+' '+STAR_TOP);assert.ok(badge.classList.contains('top'));
  const button=root.find(n=>n.tag==='button' && n.className.includes('ag-upgrade'));
  assert.equal(button.textContent,STAR_TOP);assert.equal(button.disabled,true);
  s.money=1e12;
  assert.deepEqual(sim.cmd({type:'upgrade',plotId:'N3'}),{ok:false,reason:'maxed'});
  assert.equal(capped.starUps.length,STAR_CAP);
  // A tower below the cap keeps its price (the endless ENDLESS_PAY.starPrice step past ★5) and no 최고.
  const below=sim.towerInfo(s.towers.find(q=>q.plotId==='N1').id);
  assert.ok(below.starCost>0);assert.equal(below.starMax,null);
});

registerLoader('data:text/javascript,'+encodeURIComponent(`export async function load(url, context, next) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return next(url, context);
}`));
const { makeMap, minimapBounds } = await import('../src/ui/world.js');
// A canvas context that logs its fills and strokes (with the circles of the path, the style and whether a dash was set) and its rectangles.
function recording(log) {
  const state={arcs:[],fillStyle:'',strokeStyle:'',lineWidth:1,dash:false};
  return new Proxy(state,{
    get(target,key) {
      if(key in target) return target[key];
      switch(key) {
        case 'beginPath':return ()=>{target.arcs=[];};
        case 'arc':return (x,z,r)=>{target.arcs.push({x,z,r});};
        case 'setLineDash':return d=>{target.dash=d.length>0;};
        case 'fillRect':return (x,z,w,h)=>log.push({op:'rect',style:target.fillStyle,arcs:[],rect:[x,z,w,h]});
        case 'fill':return ()=>log.push({op:'fill',style:target.fillStyle,arcs:target.arcs.slice(),dash:target.dash});
        case 'stroke':return ()=>log.push({op:'stroke',style:target.strokeStyle,arcs:target.arcs.slice(),dash:target.dash});
        default:return ()=>{};
      }
    },
    set(target,key,value) {target[key]=value;return true;},
  });
}

test('3.4.0 the minimap frames the open regions (it grows at waves 25 and 49) and draws the sim\'s board: no closed site, a dashed ring at the mouth to come',()=>{
  // The frame by the regions open at each wave: the story forest's until the 솔숲 opens, north to -44 then, south to 24 with the 꽃밭.
  const frameAt=k=>JSON.stringify(minimapBounds(ENDLESS_MAP,ENDLESS_MAP.regions.filter(r=>(r.from ?? 1)<=k)));
  const changes=[];
  for(let k=2;k<=200;k++) if(frameAt(k)!==frameAt(k-1)) changes.push(k);
  assert.deepEqual(changes,[25,49]);
  assert.equal(frameAt(1),JSON.stringify(STORY_MAP.bounds),'waves 1-24 frame the story forest exactly');
  assert.equal(frameAt(97),JSON.stringify({minX:-24,maxX:25,minZ:-44,maxZ:24}));
  // The paint, on the sim's own board.
  const paint=(sim)=>{
    const log=[],bg=[],terrain={width:0,height:0,getContext:()=>recording(bg)};
    const canvas={width:0,height:0,clientWidth:96,getContext:()=>recording(log)};
    const before={ResizeObserver:globalThis.ResizeObserver,document:globalThis.document,performance:globalThis.performance};
    globalThis.ResizeObserver=class {constructor(f) {this.f=f;} observe() {this.f();}};
    globalThis.document={createElement:()=>terrain};
    try {makeMap(canvas)(sim.state,sim);return {log,bg};}
    finally {for(const [key,value] of Object.entries(before)) if(value===undefined) delete globalThis[key]; else globalThis[key]=value;}
  };
  const k24=createSim({save:endlessFixture('k24-countdown'),manualUpgrade:true});
  assert.equal(k24.map,ENDLESS_MAP);
  const {log,bg}=paint(k24),arcs=log.flatMap(p=>p.arcs.map(a=>({...a,op:p.op,style:p.style,dash:p.dash})));
  const closed=k24.state.plots.filter(p=>!p.open);
  assert.ok(closed.length===14,'the fourteen clearing sites are closed at wave 24');
  for(const p of closed) assert.ok(!arcs.some(a=>a.x===p.x && a.z===p.z),p.id+' is not drawn');
  // The wave after next opens the 솔숲: its mouth (beyond the frame) is a dashed ring in its colour on the frame's north edge.
  const ahead=k24.state.wave.forestNext;
  assert.deepEqual([ahead.k,ahead.in,ahead.to],[25,1,['NE']]);
  const ring=arcs.filter(a=>a.op==='stroke' && a.style===roadColor('NE') && a.dash);
  assert.equal(ring.length,1,'one dashed ring');
  assert.ok(ring[0].z-ring[0].r>=-32-1e-9 && ring[0].z-ring[0].r<-31.9,'inside the north edge: '+ring[0].z);
  assert.equal(ring[0].x,16,'above the mouth');
  // Only the open regions are ground: four story rectangles and the chapter 5 one, no clearing.
  const ground=log=>log.filter(p=>p.op==='rect' && p.style==='#c1c67c').length;
  assert.equal(ground(bg),STORY_MAP.regions.length);
  const k100=createSim({save:endlessFixture('k100-start'),manualUpgrade:true});
  assert.equal(ground(paint(k100).bg),STORY_MAP.regions.length+4,'every clearing is open at wave 100');
});

// 3.4.0 (owner: "처음부터 초소 제한없이 다 설치할수있게 해주고"): stage 1 shows all nine cards, the two new ones with their own pictures, keys 8 and 9 pick them,
// and the cards scroll inside their own row (the page never grows sideways; tools/shot check at 320 and 360 px measures the real one).
test('3.4.0 the stage-1 build list has the nine cards in order, keys 8 and 9 build the dandelion and the scarecrow, and the row scrolls inside itself', t => {
  setupDom(t);
  const sim=createSim({seed:7,manualUpgrade:true,nearTowers:true}), s=sim.state;
  sim.cmd({type:'skipIntro'});
  assert.equal(s.chapter,1);
  const p=s.plots.find(p=>p.id===sim.recommendPlotId());
  Object.assign(s.hero,{x:p.x,z:p.z});
  sim.step(.15);
  const root=new Element('section'), previews=[];
  const tray=makeTray(root,()=>s,cmd=>sim.cmd(cmd),(...args)=>previews.push(args));
  tray.refresh(s,sim);
  const cards=[...root.querySelector('.ag-build-list').children];
  assert.equal(cards.length,9);
  assert.equal(TOWER_ORDER.length,9);
  assert.deepEqual(TOWER_ORDER.slice(7),['dandelion','scarecrow']);
  cards.forEach((card,i)=>{
    assert.ok(card.querySelector('b').textContent.includes(TOWERS[TOWER_ORDER[i]].name) || card.textContent.includes(TOWERS[TOWER_ORDER[i]].name),TOWER_ORDER[i]+' card '+i);
  });
  for (const family of ['dandelion','scarecrow']) assert.notEqual(icon(family),icon('acorn'),family+' has its own picture');
  const input=readFileSync(new URL('../src/ui/input.js',import.meta.url),'utf8');
  assert.match(input,/'Digit8','Digit9'\]/);
  s.money=99999;
  tray.selectAt(8);
  const built=s.towers.find(t=>t.plotId===p.id);
  assert.equal(built?.type,'scarecrow','key 9 builds the scarecrow at the plot');
  assert.deepEqual(previews.at(-1).slice(2),['scarecrow'],'its preview names the family (the guard circle)');
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(css,/\.ag-build-list \{ display: flex; gap: 6px; overflow-x: auto;/,'the row is its own scroller');
  assert.ok(css.includes('#ui .ag-build-card {flex-basis:104px;}'),'a narrow phone keeps the cards at 104 px');
  // 3.4.1 (owner: the sheet did not scroll down to a card's price): a card stands taller than the phone's sheet, so a vertical swipe on it
  // scrolls the sheet (pan-y beside the row's pan-x) and the price and shortfall sit under the name, in view without scrolling.
  assert.match(css,/\.ag-build-list \{[^}]*touch-action: pan-x pan-y;[^}]*overscroll-behavior-x: contain;/,'the row hands vertical swipes to the sheet');
  assert.match(css,/#ui \.ag-build-card \{[^}]*touch-action: pan-x pan-y;/,'a card takes vertical swipes');
  assert.ok(css.includes('.ag-build-card > :is(.ag-art,b,.ag-price,.ag-reason) {order:-1;}'),'the price stands under the name');
  const panelAt=css.indexOf('@media (max-height:500px) and (orientation:landscape) {\n  #ui {--side-w');
  assert.ok(panelAt>0,'the side panel block is where this test expects it');
  const sheet=css.slice(0,panelAt);
  assert.doesNotMatch(sheet,/\.ag-build-(list|card) \{[^}]*touch-action: ?pan-x;/,'no bottom-sheet rule takes the vertical swipe away again');
});

// ---- 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘") ----
const { ENEMIES: GUEST_ROWS, GUESTS } = await import('../src/data/enemies.js');
const { GUEST_RULES, GUEST_BREACH, VISITOR_HINTS: HINTS } = await import('../src/data/text.js');
const { guestLine } = await import('../src/ui/briefing.js');
const { digPins, digSpotAt, SOIL_CSS, sacColor } = await import('../src/view/guest-looks.js');
const { digCaption, DIG_LOOK } = await import('../src/ui/world.js');
const { routes: storyRoutes } = await import('../src/sim/world.js');
const { digSpot } = await import('../src/sim/guests.js');
const { debutIn } = await import('../src/data/visitors.js');

test('3.5.0 a guest\'s debut briefing says what it does and how to answer it, every guest has its words, and the rule toasts name the frog\'s colour', () => {
  let debuts = 0;
  for (let chapter = 1; chapter <= CHAPTERS.length; chapter++) {
    const id = debutIn(chapter);
    if (!id || !GUESTS.includes(id)) continue;
    debuts++;
    // 3.5.0 review: the forecast hint's "rule: answer" (not the counter's second half alone, which said what to do and never why).
    const good = HINTS[id].split(' · ').slice(1).join(' · '), line = guestLine(chapter);
    assert.ok(good.includes(': ') && line.text.includes(GUEST_ROWS[id].name + ' 무리') && line.text.includes(' · ' + good + ' · 예보에 미리 나와요'), chapter + ': ' + line.text);
    assert.notEqual(icon(id), icon('acorn'), id + ' has its own face');
  }
  assert.equal(debuts, GUESTS.length, 'each of the five debuts in the story');
  for (const id of GUESTS) assert.ok(GUEST_RULES[id], id + ' has a rule toast');
  const [title] = GUEST_RULES.treeFrog(TOWERS.cannon.name);
  assert.ok(title.includes(TOWERS.cannon.name));
  assert.match(GUEST_BREACH(4)[0] + GUEST_BREACH(4)[1], /곳간 −4/);
  assert.notEqual(icon('dig'), icon('acorn'), 'the 삽 pin has its own picture');
  // The frog's sac wears its family's map colour; before a tower paints it, the pale throat.
  assert.equal(sacColor('cannon'), 0x78667c);
  assert.equal(sacColor(null), 0xd8f5b0);
});

test('3.5.0 a forecast badger squad pins its dig spot on the minimap and over the field, where the sim will dig, and a digging badger counts down', () => {
  const sim = createSim({ seed: 5, manualUpgrade: true }), s = sim.state, routes = storyRoutes(STORY_MAP);
  sim.cmd({ type: 'skipIntro' });
  s.wave.preview = [{ pathId: 'N', air: false, enemies: ['mouse', 'badger'], traits: [], threats: [], champions: 0, squads: [{ enemy: 'badger', count: 3 }] }];
  const out = [];
  assert.equal(digPins(s, routes, out), 1, 'one pin for the forecast squad');
  const spot = digSpot({ paths: routes, s, plotById: { values: () => s.plots } }, 'N');
  assert.deepEqual([out[0].x, out[0].z, out[0].live, out[0].digging], [spot.x, spot.z, false, false]);
  assert.equal(digSpotAt(routes, s, 'N'), digSpotAt(routes, s, 'N'), 'kept per road and open set');
  // The sim's own preview row carries the spot (sim/waves.js) once it does: the pin takes it as it is.
  s.wave.preview[0].squads[0].dig = { d: 9, x: 1.5, z: -20 };
  digPins(s, routes, out);
  assert.deepEqual([out[0].x, out[0].z], [1.5, -20]);
  delete s.wave.preview[0].squads[0].dig;
  // A walking badger on the same road adds no second pin; digging, it counts down to the breakout.
  s.enemies.push({ id: 9001, type: 'badger', pathId: 'N', x: 0, z: -30, digging: true, dig: 0.5 });
  assert.equal(digPins(s, routes, out), 1);
  assert.deepEqual([out[0].live, out[0].digging, out[0].dig], [true, true, 0.5]);
  assert.equal(digCaption(out[0]), '땅굴 파는 중 · ' + Math.ceil(GUEST_ROWS.badger.ability.digTime * 0.5) + '초');
  assert.equal(digCaption({ digging: false, dig: 0 }), '삽 · 오소리 땅굴 자리');
  s.enemies.pop();
  // The minimap paints a soil disc with a cream rim at the spot.
  const log = [], bg = [], terrain = { width: 0, height: 0, getContext: () => recording(bg) };
  const canvas = { width: 0, height: 0, clientWidth: 96, getContext: () => recording(log) };
  const before = { ResizeObserver: globalThis.ResizeObserver, document: globalThis.document };
  globalThis.ResizeObserver = class { constructor(f) { this.f = f; } observe() { this.f(); } };
  globalThis.document = { createElement: () => terrain };
  try { makeMap(canvas)(s, sim); }
  finally { for (const [key, value] of Object.entries(before)) if (value === undefined) delete globalThis[key]; else globalThis[key] = value; }
  const disc = log.filter(p => p.op === 'fill' && p.style === SOIL_CSS && p.arcs.some(a => a.x === spot.x && a.z === spot.z));
  assert.equal(disc.length, 1, 'one soil disc at the dig spot');
  assert.ok(log.some(p => p.op === 'stroke' && p.style === DIG_LOOK.ink && p.arcs.some(a => a.x === spot.x && a.z === spot.z)), 'with a cream rim');
});

// ---- 3.6.0 끝없는 숲의 목표들, the HUD's side (ui/endless.js): a new record told once, the leader hunt's marks, the milestones, the result grid, the
// leader HUD read closely and the log's aim on the ground. The sim's side (s.endless.marks, the leaderMark and milestone events, the log's x/z) comes on
// its own branch: everything here holds with or without it.
const ui=file=>readFileSync(new URL('../src/ui/'+file,import.meta.url),'utf8');

test('3.6.0 a new record is told once a run, and only past a previous best', () => {
  const w=makeRecordWatch();
  w.start(30,0);
  assert.equal(w.pass(29),null); assert.equal(w.pass(30),null,'equalling the best is not a record');
  const told=w.pass(31);
  assert.deepEqual(told,['새 기록! 웨이브 31','지난 최고 30']);
  assert.equal(told.join(' · '),'새 기록! 웨이브 31 · 지난 최고 30');
  assert.equal(w.pass(31),null,'once a run'); assert.equal(w.pass(32),null); assert.equal(w.pass(60),null);
  assert.equal(w.prev,30,'the result screen still reads the best the run started from');
  // No previous best (a first forest, or a run that keeps no record): nothing to pass, ever.
  for (const stored of [0,null,undefined]) { w.start(stored,0); assert.equal(w.armed,false); assert.equal(w.pass(1),null); assert.equal(w.pass(500),null); }
  // A resumed run that already holds the record (the book saves every endless wave start) has nothing to pass; one behind another run's best has.
  w.start(40,40); assert.equal(w.pass(41),null); assert.equal(w.prev,40);
  w.start(40,32); assert.equal(w.pass(40),null); assert.deepEqual(w.pass(41),['새 기록! 웨이브 41','지난 최고 40']);
  // The book's best for the group the run's record goes to; a practice run (never saved) and the story keep none.
  const book={fair:{endless:30},assisted:{endless:55}};
  const run=(extra={})=>({mode:'endless',run:{assisted:false,practice:false,...extra}});
  assert.equal(storedBest(run(),book),30); assert.equal(storedBest(run({assisted:true}),book),55);
  assert.equal(storedBest(run({practice:true}),book),null); assert.equal(storedBest({mode:'story',run:{}},book),null);
  assert.equal(storedBest(run(),{fair:{endless:0}}),0); assert.equal(storedBest(run(),null),0);
  // The wiring: a new run or a load starts the watch (a retry keeps it: same sim), each endless wave start asks it, and the line outranks the wave's own.
  const index=ui('index.js');
  assert.match(index,/if\(simRef!==getSim\(\)\) \{cheerShown=false;surprisesSaid\.clear\(\);record\.start\(live\?\.mode==='endless' \? storedBest\(live,records\(\)\) : null,live\?\.run\?\.endlessBest\);\}/);
  assert.match(index,/case 'waveStart': \{\n[^\n]*\n\s*if\(live\.mode==='endless'\) \{const line=record\.pass\(live\.endless\.wave\);if\(line\) \{enqueue\(line\[0\],line\[1\],'star','jackpot',RECORD_NOTICE\)/);
  assert.ok(RECORD_NOTICE.priority>NOTICE_PRIORITY.banner && RECORD_NOTICE.overModal && RECORD_NOTICE.ttl>=12000,'the forest notices\' rank');
  // Through the strip: the record shows before the wave's own line queued in the same tick.
  const shown=[];
  const q=makeNoticeQueue({allowed:()=>true,show:n=>shown.push(n.title),hide(){},now:()=>0,schedule:()=>0,cancel(){}});
  w.start(10,0);
  q.enqueue('웨이브 11 시작!','','barn');
  const line=w.pass(11);
  q.enqueue(line[0],line[1],'star','jackpot',RECORD_NOTICE);
  q.update();
  assert.deepEqual(shown,['새 기록! 웨이브 11']);
});

test('3.6.0 the endless loss card: wave, best with its 새 기록 tag, time held, kills, marks, the highest star tower and the next milestone', t => {
  const bonus=n=>'+'+Math.round(n*markShare()*100)+'%';
  const stars=n=>Array.from({length:n},()=>({}));
  const s={mode:'endless',t:3725,run:{practice:false,assisted:false},endless:{wave:52,current:51,marks:3},wave:{latest:99},stats:{kills:12345},
    towers:[{type:'sling',starUps:stars(3),dmgDealt:5},{type:'cannon',starUps:stars(12),dmgDealt:9},{type:'shroom',starUps:stars(12),dmgDealt:99},{type:'trap',dmgDealt:1e9}]};
  const view=rows=>rows.map(r=>[r.key,r.value,r.tag ?? r.note ?? '']);
  assert.deepEqual(view(endlessRows(s,{prev:40,stored:52})),[
    ['웨이브','51',''],['최고 기록','웨이브 52','새 기록'],['지킨 시간','1:02:05',''],['처치 수','12,345',''],
    ['사냥 표식','3개','대장 피해 '+bonus(3)],['가장 높은 별 초소',TOWERS.shroom.name+' ★12',''],['다음 이정표까지','24웨이브','']]);
  assert.equal(endlessRows(s,{prev:40,stored:52})[4].note,'대장 피해 '+bonus(3),'a note, not the record\'s gold tag');
  // The book already holds more (another run went further): the best is the book's, with no tag; a best only equalled is no record either.
  assert.deepEqual(endlessRows(s,{prev:60,stored:60})[1],{key:'최고 기록',value:'웨이브 60',tag:''});
  assert.equal(endlessRows(s,{prev:52,stored:52})[1].tag,'');
  // No previous best (a first forest): the best is this run's, untagged. A run that keeps no record (practice) has no best row.
  assert.deepEqual(endlessRows(s,{prev:0,stored:0})[1],{key:'최고 기록',value:'웨이브 52',tag:''});
  assert.ok(!endlessRows({...s,run:{practice:true}},{prev:0,stored:null}).some(r=>r.key==='최고 기록'));
  // No marks (a run before wave 25, or before the sim keeps them) and no star bought: those rows are not there.
  const bare={...s,endless:{wave:12,current:12},towers:[{type:'sling',dmgDealt:3}]};
  assert.deepEqual(endlessRows(bare,{stored:20}).map(r=>r.key),['웨이브','최고 기록','지킨 시간','처치 수','다음 이정표까지']);
  assert.equal(endlessRows(bare,{stored:20}).at(-1).value,'13웨이브');
  // The milestones: every 25 waves; on one, the whole stretch to the next.
  assert.equal(MILESTONE_EVERY,25);
  assert.deepEqual([0,1,24,25,26,49,50,74,75,120].map(k=>nextMilestone(k)),[[25,25],[25,24],[25,1],[50,25],[50,24],[50,1],[75,25],[75,1],[100,25],[125,5]].map(([at,left])=>({at,left})));
  // The screen: the grid of the stage result's cells under the cheer, its tag a pill in the cell, the share button after it.
  setupDom(t);
  const sim=createSim({seed:7,mode:'endless',holdIntro:true});
  Object.assign(sim.state,{phase:'lost',t:3725});
  Object.assign(sim.state.endless,{wave:52,current:51,marks:3});
  sim.state.stats.kills=12345;
  const game=new Element('div'),overlay=new Element('div');
  const screens=makeScreens(overlay,game,{state:()=>sim.state,command:()=>{},settings:{},clear() {},endlessRecord:()=>({prev:40})});
  screens.sync(sim.state);
  const panel=overlay.children[0],grid=panel.find(n=>n.className.includes('ag-endless-stats'));
  assert.ok(grid && grid.className.split(' ').includes('ag-stats'),'the stage result\'s grid, a size smaller');
  const cells=grid.children.map(c=>c.children.map(n=>n.textContent).join('|'));
  assert.deepEqual(cells.slice(0,4),['웨이브|51','최고 기록|웨이브 52|새 기록','지킨 시간|1:02:05','처치 수|12,345']);
  assert.ok(cells.includes('사냥 표식|3개|대장 피해 '+bonus(3)));
  assert.equal(grid.children[1].children[2].className,'ag-stat-tag');
  assert.equal(grid.children[4].children[2].className,'ag-stat-note');
  assert.equal(panel.children[panel.children.indexOf(grid)+1].textContent,'기록 자랑하기');
  // 390 px: a cell may shrink below its text and its value wraps inside it.
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(css,/\.ag-endless-stats \.ag-stat \{min-width:0;/);
  assert.match(css,/\.ag-endless-stats \.ag-stat > b \{[^}]*overflow-wrap:anywhere/);
});

test('3.6.0 the leader hunt: a notice for each mark, a chip in the buff row while marks are held, and the milestone banner', t => {
  setupDom(t);
  assert.equal(markShare(),ENDLESS_PAY.mark?.boss ?? 0.08);
  const pct=n=>'+'+Math.round(huntBonus(n)*100)+'%';
  // The marks: the sim's s.endless.marks in the endless forest, 0 elsewhere and before the field exists (an older save, a run before wave 25).
  assert.equal(marksOf({mode:'endless',endless:{wave:30,current:30}}),0);
  assert.equal(marksOf({mode:'endless',endless:{wave:30,marks:4}}),4);
  assert.equal(marksOf({mode:'story',endless:{wave:0,marks:4}}),0);
  assert.equal(marksOf(null),0); assert.equal(huntBonus(0),0);
  // The notice: the event's bonus when it brings one, else the marks times the share.
  assert.deepEqual(markNotice(3,0.24),['대장 사냥 표식 3개!','이제 모든 대장이 24% 더 아파해요 · 피버 · 불 통나무 가득']);
  assert.equal(markNotice(2).join(' · '),'대장 사냥 표식 2개! · 이제 모든 대장이 '+pct(2).slice(1)+' 더 아파해요 · 피버 · 불 통나무 가득');
  assert.deepEqual(markNotice(5,undefined),markNotice(5));
  // The first mark of a run says the rule (HUNT.firstMark) whatever the count.
  assert.deepEqual(markNotice(1,0.08,true),['대장 사냥 표식!','대장을 쓰러뜨릴 때마다 표식이 쌓여요 · 다음 대장들이 '+Math.round(markShare()*100)+'%씩 더 아파해요']);
  // The chip: the last of the buff row, shown while marks are held, its text and tooltip from the count.
  const root=new Element('div'),said=[];
  const chips=makeBuffChips(root,{toast:text=>said.push(text),reduced:{matches:true}});
  const chip=root.children.at(-1);
  assert.equal(chip.dataset.key,'mark');
  chips.sync({},{},0); assert.equal(chip.hidden,true); assert.equal(root.hidden,true);
  chips.sync({},{},3);
  assert.equal(root.hidden,false); assert.equal(chip.hidden,false);
  assert.equal(chip.children[1].textContent,'×3'); assert.equal(chip.children[2].textContent,pct(3));
  assert.equal(chip.title,'대장 사냥 표식 3개 · 대장이 받는 피해 '+pct(3)+' · 이번 판 내내');
  assert.deepEqual(markChip(3),{name:'×3',value:pct(3),tip:chip.title});
  chip.click(); assert.deepEqual(said,[chip.title]);
  chips.sync({},{},4); assert.equal(chip.children[1].textContent,'×4'); assert.equal(chip.children[2].textContent,pct(4));
  // A phone's streak column is 106 px and a chip never wraps: the longest likely chip stays 9 characters.
  assert.ok(markChip(15).name.length+markChip(15).value.length<=9);
  chips.sync({dmg:0.1},{},0); assert.equal(chip.hidden,true); assert.equal(root.hidden,false,'the other chips keep the row');
  chips.sync({},{},7); chips.reset(); assert.equal(chip.hidden,true); assert.equal(root.hidden,true);
  // The milestone: "25웨이브 이정표 · 숲의 선물! 결단 카드가 든 카드 한 장을 골라요 · 카드 버튼을 눌러요" (HUNT.milestone).
  assert.equal(milestoneNotice(25).join(' '),'25웨이브 이정표 · 숲의 선물! 결단 카드가 든 카드 한 장을 골라요 · 카드 버튼을 눌러요');
  assert.deepEqual(milestoneNotice(50),['50웨이브 이정표 · 숲의 선물!','결단 카드가 든 카드 한 장을 골라요 · 카드 버튼을 눌러요']);
  // The wiring: the events (absent on a sim without them: nothing shows), the chip's count from the state, the notices' ranks.
  const index=ui('index.js');
  assert.match(index,/case 'leaderMark': \{\n\s*const notice=live\.mode==='endless' \? leaderMarkNotice\(e,surprisesSaid\) : null;\n\s*if\(notice\) \{\n\s*enqueue\(notice\[0\],notice\[1\],'wanted','jackpot',notice\[2\]\)/);
  assert.match(index,/case 'milestone':\n\s*if\(live\.mode==='endless' && e\.k>0\) \{const \[title,desc\]=milestoneNotice\(e\.k\);enqueue\(title,desc,'forest','banner',MILESTONE_NOTICE\)/);
  assert.match(index,/chips\.sync\(live\.buffs,slot\.pending\(\),marksOf\(live\)\)/);
  assert.ok(MILESTONE_NOTICE.overModal,'the milestone comes with its card pick'); assert.equal(MILESTONE_NOTICE.priority,5);
  assert.equal(MARK_NOTICE.priority,NOTICE_PRIORITY.jackpot);
  // Every new word is in the HUD font's subset (the canvas and the first paint have no lazy fallback).
  const full=woff2Chars('../public/jua.woff2'),hud=woff2Chars('../src/ui/jua-hud.woff2');
  const gaps=[...new Set(ui('endless.js')+ui('boss-hud.js')+ui('luck.js'))].filter(ch=>full.has(ch.codePointAt(0)) && !hud.has(ch.codePointAt(0)));
  assert.deepEqual(gaps,[],'rebuild the subset: python3 scripts/subset-font.py');
});

// 3.6.0 빠른 사냥 (data/endless-pay.js mark.quick, quickRoad; sim/economy.js markLeader): a leader of endless wave 25 on felled while the gold notch
// on its bar still shows (its road marker has not reached the quick line) leaves two marks. Its bars (the card, the compact line, its row) carry the
// notch while the chance is open, the card says the rule as the leader comes in, its row's beat says "쓰러졌어요 · 빠른 사냥!" in gold, and the
// notice says "빠른 사냥! 표식 +2" (the first of a run why, with the mark rule).
test('3.6.0 빠른 사냥: the gold notch only on an endless leader of wave 25 on while its road is before the quick line; the card says the rule as it comes in', t => {
  setupDom(t);
  const OFF=48, MARK=ENDLESS_PAY.mark;
  assert.deepEqual([QUICK_ROAD,QUICK_AT],[MARK.quickRoad,Math.round(MARK.quickRoad*100)]);
  // "표식 두 개!" never splits over the card's two lines (no-break spaces).
  assert.equal(QUICK_RULE,'금빛 눈금이 사라지기 전에 쓰러뜨리면 표식\u00a0두\u00a0개!');
  // Strictly over the line, as the sim counts it (sim/economy.js markLeader), and never for a leader that leaves no marks.
  assert.deepEqual([quickOpen(true,MARK.quickRoad+1e-9),quickOpen(true,MARK.quickRoad),quickOpen(true,undefined),quickOpen(false,1)],[true,false,true,false]);
  const before=(1+MARK.quickRoad)/2, past=MARK.quickRoad-0.05;
  const gold=bar=>bar.children.find(n=>n.tag==='u' && n.className.split(' ').includes('ag-quick'));
  const shown=bar=>gold(bar).hidden===false;
  const mk=(id,type,road)=>({id,type,hp:100,maxHp:100,road,stand:0,standT:0,roar:0});
  const state=(mode,waves,road=before)=>({mode,phase:'wave',towers:[],bosses:waves.map(([id,type])=>mk(id,type,road)),enemies:waves.map(([id,type,k])=>({id,type,wave:OFF+k}))});
  // One leader alone (the compact line), then with a card: the gold notch at the quick line, made before the road marker, with the rule as its title.
  const one=hudDom(), s=state('endless',[[1,'boar',25]]);
  one.hud.update(s,0);
  const nut=gold(one.track);
  assert.ok(nut && shown(one.track),'an endless leader of wave 25 has it');
  assert.deepEqual([nut.style.left,nut.title,nut.className],[QUICK_AT+'%',QUICK_RULE,'ag-notch ag-quick']);
  const order=one.track.children.map(n=>n.tag);
  assert.ok(order.indexOf('u')<order.indexOf('b'),'made before the road marker (under it on the rows and the card)');
  // It comes in: the card shows the notch too and says the rule (a phone has no hover), not the leak rule the to-do lines keep.
  one.hud.start(1); one.hud.update(s,0);
  assert.equal(one.banner.hidden,false); assert.ok(shown(one.bannerTrack),'the card shows it too');
  assert.equal(one.rule.textContent,QUICK_RULE);
  // The road marker reaches the line: the notch goes on every bar (the chance has passed), and the card says the leak rule again.
  s.bosses[0].road=MARK.quickRoad+1e-6; one.hud.update(s,0); assert.ok(shown(one.track) && shown(one.bannerTrack));
  s.bosses[0].road=MARK.quickRoad; one.hud.update(s,0);
  assert.equal(shown(one.track),false); assert.equal(shown(one.bannerTrack),false);
  assert.equal(one.rule.textContent,STORY.bossRule);
  // Before wave 25, and in the story (the same leader, the same wave numbers): none, on any bar, and the card keeps the leak rule.
  for (const [mode,k] of [['endless',24],['story',25],['story',30]]) {
    const h=hudDom(), st=state(mode,[[1,'boar',k]],1);
    h.hud.update(st,0);
    assert.equal(shown(h.track),false,mode+' '+k);
    h.hud.start(1); h.hud.update(st,0); assert.equal(shown(h.bannerTrack),false,mode+' '+k+' card');
    assert.equal(h.rule.textContent,STORY.bossRule,mode+' '+k);
  }
  // The bear's card keeps its own rule (its bite); its bar still shows the notch.
  const bear=hudDom(), bs=state('endless',[[1,'bear',40]],1);
  bear.hud.start(1); bear.hud.update(bs,0);
  assert.equal(bear.rule.textContent,bearRule('endless')); assert.ok(shown(bear.bannerTrack));
  // A state without bodies (an older caller) shows none.
  const bare=hudDom(); bare.hud.update({mode:'endless',phase:'wave',towers:[],bosses:[mk(1,'boar',1)]},0); assert.equal(shown(bare.track),false);
  // The rows: each leader by its own wave (a leader of wave 24 still walking while 25 runs leaves no mark, sim/hunt.js marking) and its own road.
  const {rows,hud}=hudDom(), two=state('endless',[[1,'boar',24],[2,'owl',30],[3,'moleking',31]]);
  two.bosses[2].road=past;
  hud.update(two,0);
  const byName=name=>rows.find(r=>!r.hidden && r.children[1].textContent.startsWith(name));
  assert.equal(shown(byName('멧돼지 대장').children[3]),false);
  assert.equal(shown(byName('수리부엉이').children[3]),true);
  assert.equal(shown(byName('두더지 왕').children[3]),false,'past the line: the chance has passed');
  // The owl walks past the line: its notch goes. Made once a bar: a hundred updates, the notch shown and hidden (and the rows reordered by the road
  // left), add no node: each row holds one gold notch, one marker and its leader's lines.
  const nodes=()=>rows.map(r=>r.children[3].children.length).reduce((a,b)=>a+b,0), count=nodes();
  for (let i=0;i<100;i++) { two.bosses[1].road=i%2 ? past : before; hud.update(two,0.12); }
  assert.equal(shown(byName('수리부엉이').children[3]),false);
  assert.equal(nodes(),count);
  assert.ok(rows.every(r=>r.children[3].children.filter(n=>n.className.includes('ag-quick')).length===1));
  // A leader falls: its row keeps the beat, greyed (ag-fell hides every notch of the row, the gold one with them: style.css).
  two.bosses[1].road=before; hud.update(two,0);
  two.bosses.splice(1,1); hud.end(2,'down'); hud.update(two,0);
  const fell=rows.find(r=>r.classList.contains('ag-fell'));
  assert.ok(fell && gold(fell.children[3]),'the fallen row still has its notch node');
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(css,/\.ag-leader:is\(\.ag-fell,\.ag-leak\) :is\(\.ag-notch,\.ag-road-mark\) \{display:none;\}/);
  assert.match(css,/\.ag-notch\.ag-quick \{top:-2px; bottom:auto; width:7px; height:9px;/);
  // The barn pill's bar is 14-30 px on a phone: there the notch is a thin line drawn over the 7 px road marker, so the marker never hides it.
  assert.match(css,/\.ag-boss-hp \.ag-notch\.ag-quick, \.ag-leader \.ag-notch\.ag-quick \{z-index:1; top:-3px; height:11px; width:3px; margin-left:-1\.5px;/);
});

test('3.6.0 빠른 사냥: the row\'s beat says 빠른 사냥 in gold only after a quick fall; the notice says +2, the first of a run why and the mark rule', t => {
  setupDom(t);
  const {rows,hud}=hudDom();
  const mk=(id,type,road)=>({id,type,hp:100,maxHp:100,road,stand:0,standT:0,roar:0});
  const s={mode:'endless',phase:'wave',towers:[],bosses:[mk(1,'boar',0.95),mk(2,'owl',0.7),mk(3,'moleking',0.3)],enemies:[1,2,3].map(id=>({id,wave:48+30}))};
  hud.update(s,0.12);
  const row=id=>rows.find(r=>!r.hidden && r.children[1].textContent.startsWith({1:'멧돼지',2:'수리부엉이',3:'두더지'}[id]));
  // The mole king falls past the line: a plain beat. The boar falls quick (its kill, then its leaderMark): the gold beat.
  s.bosses.splice(2,1); hud.end(3,'down'); hud.update(s,0.12);
  assert.equal(row(3).children[2].textContent,'쓰러졌어요'); assert.ok(!row(3).classList.contains('ag-swift'));
  s.bosses.splice(0,1); hud.end(1,'down'); hud.quick(1); hud.update(s,0.12);
  assert.equal(QUICK_BEAT,'쓰러졌어요 · 빠른 사냥!');
  assert.equal(row(1).children[2].textContent,QUICK_BEAT); assert.ok(row(1).classList.contains('ag-swift') && row(1).classList.contains('ag-fell'));
  assert.ok(!row(3).classList.contains('ag-swift'),'the plain beat stays plain');
  // A leader that reached the barn never turns quick; an id never seen is ignored.
  s.bosses.length=0; hud.end(2,'leak'); hud.quick(2); hud.quick(99); hud.update(s,0.12);
  assert.equal(row(2).children[2].textContent,'곳간에 닿았어요'); assert.ok(!row(2).classList.contains('ag-swift'));
  // After the beat the record goes, with its flag: the row a later leader takes is plain.
  for (let t0=0;t0<LEADER_BEAT_TIME+0.5;t0+=0.12) hud.update(s,0.12);
  s.bosses.push(mk(4,'boar',0.9),mk(5,'owl',0.8)); s.enemies.push({id:4,wave:78},{id:5,wave:78}); hud.update(s,0.12);
  assert.ok(rows.every(r=>!r.classList.contains('ag-swift')));
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(css,/\.ag-leader\.ag-swift em \{[^}]*background:#ffd54a;/);
  // The notices: "빠른 사냥! 표식 +2" with the sum every leader now takes; the first quick fall of a run says why, and the mark rule with it.
  const MARK=ENDLESS_PAY.mark, share=Math.round(markShare()*100);
  const why='금빛 눈금이 사라지기 전이라 두\u00a0개예요 · 표식마다 대장이 '+share+'%씩 더 아파해요';
  // 3.6.0 review: a later quick fall's title carries the run's count (the strip never queues a title twice).
  assert.deepEqual(quickNotice(2,6,0.48),['빠른 사냥! 표식 +2 · 모두 6개','이제 모든 대장이 48% 더 아파해요']);
  assert.deepEqual(quickNotice(MARK.quick,4),['빠른 사냥! 표식 +'+MARK.quick+' · 모두 4개','이제 모든 대장이 '+Math.round(huntBonus(4)*100)+'% 더 아파해요']);
  assert.deepEqual(quickNotice(2,2,0.16,true),['빠른 사냥! 표식 +2',why]);
  assert.deepEqual(quickNotice(3,3,0.24,true)[1],'금빛 눈금이 사라지기 전이라 세\u00a0개예요 · 표식마다 대장이 '+share+'%씩 더 아파해요','the count follows add');
  assert.deepEqual(quickNotice(undefined,2,0.16),quickNotice(MARK.quick,2,0.16),'an event without add reads the data');
  // The notice a leaderMark event brings (ui/endless.js leaderMarkNotice, what ui/index.js calls with the run's surprisesSaid): [title, line, how it
  // is queued]. A run whose first mark is quick hears why and the rule at once (a teaching line, MARK_RULE_NOTICE), then the count: its first plain
  // fall says the count, not the rule as news.
  const said=new Set(), tell=e=>leaderMarkNotice(e,said);
  const quickFirst=[{marks:2,bonus:0.16,quick:true,add:2},{marks:4,bonus:0.32,quick:true,add:2},{marks:5,bonus:0.4},{marks:6,bonus:0.48}].map(tell);
  assert.deepEqual(quickFirst,[['빠른 사냥! 표식 +2',why,MARK_RULE_NOTICE],[...quickNotice(2,4,0.32),MARK_NOTICE],[...markNotice(5,0.4),MARK_NOTICE],[...markNotice(6,0.48),MARK_NOTICE]]);
  assert.equal(quickFirst[2][0],'대장 사냥 표식 5개!');
  assert.deepEqual(tell({marks:8,bonus:0.64,quick:true,add:2}),['빠른 사냥! 표식 +2 · 모두 8개','이제 모든 대장이 64% 더 아파해요',MARK_NOTICE],'not the first again');
  // A run whose first mark is plain hears the rule, then the first quick fall still says why (both teaching lines).
  const plain=new Set(), tellPlain=e=>leaderMarkNotice(e,plain);
  assert.deepEqual([{marks:1,bonus:0.08},{marks:3,bonus:0.24,quick:true,add:2},{marks:5,bonus:0.4,quick:true,add:2}].map(tellPlain),
    [[...markNotice(1,0.08,true),MARK_RULE_NOTICE],['빠른 사냥! 표식 +2',why,MARK_RULE_NOTICE],[...quickNotice(2,5,0.4),MARK_NOTICE]]);
  assert.deepEqual([leaderMarkNotice({marks:0},new Set()),leaderMarkNotice(undefined,new Set())],[null,null]);
  // The wiring: index.js asks leaderMarkNotice with the run's set (cleared when a new sim starts), and the row's beat follows the kill's.
  const index=ui('index.js');
  assert.match(index,/leaderMarkNotice\(e,surprisesSaid\)/);
  assert.match(index,/if\(simRef!==getSim\(\)\) \{cheerShown=false;surprisesSaid\.clear\(\);/);
  assert.match(index,/if\(e\.quick\) bossHud\.quick\(e\.id\);/);
  assert.match(index,/case 'kill':\s*if\(e\.boss && !e\.decoy\) \{?\s*bossHud\.end\(e\.id,'down'\);/,'the kill gives the row its beat first');
});

test('3.6.0 a huge leader reads closely in its HUD: bars in 0.1% steps and its health in three significant digits, there only', t => {
  assert.equal(leaderHp(8.29e9),'82.9억'); assert.equal(leaderHp(1.24e12),'1.24조');
  assert.deepEqual([0,-3,NaN,0.4,9999,12345,123456,1234567,12345678,99999999.9,1.24e8,8.2949e9,8.29e11,9.99996e11,1.2e12,3.456e14].map(leaderHp),
    ['0','0','0','1','9,999','1.23만','12.3만','123만','1235만','1억','1.24억','82.9억','8290억','1조','1.2조','346조']);
  // Everything else keeps the units' rule (the number labels, the tooltips of towers): whole 억 from 10억.
  assert.equal(compact(8.29e9),'83억'); assert.equal(big(1.24e12),'1.2조');
  assert.equal(LEADER_BAR_STEPS,1000);
  assert.deepEqual([0.8294,0.82951,1.5,-1,NaN,0.0004,0.0005].map(fineFill),[829,830,1000,0,0,0,1]);
  // One leader alone: the compact line's bar moves by 0.1% and its readout follows; a change under a step writes nothing.
  setupDom(t);
  const {track,num,rows,hud}=hudDom(true),fill=track.children[0];
  let writes=0,shown='';
  Object.defineProperty(fill.style,'transform',{get:()=>shown,set:v=>{shown=v;writes++;}});
  const bear={id:1,type:'bear',hp:8.29e9,maxHp:1e10,road:0.6,stand:0,roar:0},s={phase:'wave',towers:[],bosses:[bear]};
  hud.update(s,0.12);
  assert.equal(fill._agFill,82.9); assert.equal(shown,'scaleX(0.829)'); assert.equal(num.textContent,'82.9억');
  assert.equal(writes,1);
  bear.hp-=4e6; hud.update(s,0.12); hud.update(s,0.12);
  assert.equal(writes,1,'0.04% is under a step: no style write'); assert.equal(num.textContent,'82.9억');
  bear.hp-=1e7; hud.update(s,0.12);
  assert.equal(writes,2); assert.equal(fill._agFill,82.8); assert.equal(shown,'scaleX(0.828)'); assert.equal(num.textContent,'82.8억');
  assert.match(hud.order[0] && track.parentElement.title,/곰 · 82\.8억\/100억/);
  // Two leaders: each row's bar moves by 0.1% and its readout sits beside it; the row of a leader that fell hides it (style.css).
  const boar={id:2,type:'boar',hp:1.24e12,maxHp:2e12,road:0.3,stand:0,roar:0};
  s.bosses.push(boar); hud.update(s,0.12);
  const row=rows.find(r=>r.children[1].textContent==='멧돼지 대장');
  assert.equal(row.children[3].children[0]._agFill,62); assert.equal(row.children[4].textContent,'1.24조');
  assert.match(row.title,/1\.24조\/2조/);
  boar.hp=1.2388e12; hud.update(s,0.12);
  assert.equal(row.children[3].children[0]._agFill,61.9); assert.equal(row.children[4].textContent,'1.24조');
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(css,/\.ag-leader:is\(\.ag-fell,\.ag-leak\) \.ag-leader-hp \{display:none;\}/);
  // The page builds the readouts (aria-hidden: the rows' and the pill's titles say the health), and the HUD never calls dom.js bar on a leader bar.
  const index=ui('index.js'),source=ui('boss-hud.js');
  assert.match(index,/<span class="ag-meter"><i><\/i><\/span><span class="ag-boss-num" aria-hidden="true"><\/span><\/span>/);
  assert.match(index,/<span class="ag-meter"><i><\/i><\/span><span class="ag-leader-hp" aria-hidden="true"><\/span><\/div>'\.repeat\(LEADER_ROWS\)/);
  assert.doesNotMatch(source,/\bbar\(/); assert.doesNotMatch(source,/\bbig\(/);
});

test('3.6.0 the log aim: a pulsing cream ring over a dark outline where 불 통나무 would land, wider for a leader, lighter on the cheaper rungs, nothing without a place', () => {
  const calls=[];
  const fx={crowded:false,economy:false,mark:(...a)=>calls.push(['mark',...a]),glow:(...a)=>calls.push(['glow',...a])};
  const ground=(x,z)=>x*0+z*0+0.5;
  const hero={ultReady:true,logPreview:{pathId:'N',at:3,dist:8}};
  assert.equal(drawLogAim(fx,hero,ground,0),false,'the preview before 3.6.0 has no place'); assert.equal(calls.length,0);
  for (const aim of [null,undefined,{pathId:'N',at:3,x:2},{pathId:'N',at:3,x:NaN,z:1},{pathId:'N',at:3,x:'2',z:'1'}]) {
    hero.logPreview=aim; assert.equal(drawLogAim(fx,hero,ground,1),false); assert.equal(calls.length,0);
  }
  hero.logPreview={pathId:'N',at:3,id:7,boss:false,count:4,x:2,z:-3};
  hero.ultReady=false; assert.equal(drawLogAim(fx,hero,ground,0),false,'only while the gauge is full'); assert.equal(calls.length,0);
  assert.equal(drawLogAim(fx,null,ground,0),false);
  hero.ultReady=true;
  assert.equal(drawLogAim(fx,hero,ground,0),true);
  // 3.6.0 손맛 한 방: the dark outline first (under the ring, a little lower, LOG_AIM.edgeR × its radius), then the cream ring.
  const [edge,ring]=calls;
  assert.deepEqual(ring.slice(0,4),['mark',2,0.5+LOG_AIM.lift,-3]); assert.equal(ring[5],LOG_AIM.ring);
  assert.ok(ring[4]>=LOG_AIM.r && ring[4]<=LOG_AIM.r*1.06,'about the log\'s width: '+ring[4]);
  assert.deepEqual(edge.slice(0,2),['mark',2]); assert.ok(edge[2]<ring[2]); assert.equal(edge[5],LOG_AIM.edge); assert.equal(edge[6],LOG_AIM.edgeAlpha);
  assert.ok(Math.abs(edge[4]-ring[4]*LOG_AIM.edgeR)<1e-9,'the outline is 1.08 times the ring');
  assert.deepEqual(calls.map(c=>c[0]),['mark','mark','mark','glow']);
  // It breathes: the ring's size and strength follow the clock (half as deep with reduced motion), its strength from 0.70 to 0.92.
  const at=(time,motion=1)=>{calls.length=0;drawLogAim(fx,hero,ground,time,motion);return calls[1];};
  const low=at(-Math.PI/2/LOG_AIM.rate),high=at(Math.PI/2/LOG_AIM.rate);
  assert.ok(high[4]>low[4] && high[6]>low[6]);
  assert.ok(Math.abs(low[6]-0.7)<1e-9 && Math.abs(high[6]-0.92)<1e-9,low[6]+' '+high[6]);
  assert.ok(at(Math.PI/2/LOG_AIM.rate,0.5)[6]<high[6],'half as deep with reduced motion');
  // A leader target: wider, a stronger core and a gold outer ring.
  calls.length=0; drawLogAim(fx,hero,ground,0); const core=calls[2];
  calls.length=0; hero.logPreview={...hero.logPreview,boss:true};
  drawLogAim(fx,hero,ground,0);
  assert.deepEqual(calls.map(c=>c[0]),['mark','mark','mark','mark','glow']);
  assert.ok(calls[1][4]>ring[4]*1.2 && calls[2][6]>core[6]);
  assert.equal(calls[3][5],LOG_AIM.hot);
  // The rungs: the crowded frame draws the outline and the ring alone, the phone's economy rung adds the core; no glow on either.
  calls.length=0; fx.crowded=true; drawLogAim(fx,hero,ground,0); assert.deepEqual(calls.map(c=>[c[0],c[5]]),[['mark',LOG_AIM.edge],['mark',LOG_AIM.ring]]);
  calls.length=0; fx.crowded=false; fx.economy=true; drawLogAim(fx,hero,ground,0); assert.deepEqual(calls.map(c=>c[0]),['mark','mark','mark']);
  // The view draws it every frame of a wave or its countdown through the effects (no layer of its own); no arrow returns to the road.
  const view=readFileSync(new URL('../src/view/index.js',import.meta.url),'utf8'),aim=readFileSync(new URL('../src/view/log-aim.js',import.meta.url),'utf8');
  assert.match(view,/if \(s\.phase === 'wave' \|\| s\.phase === 'countdown'\) drawLogAim\(fx, s\.hero, groundAt, clock, feel\.motion, feel\.flash\);/);
  assert.doesNotMatch(aim,/^import /m,'pure: no three.js, no layer');
});

// ---- 3.6.0 손맛 한 방 (owner: "게임도 더 재밌게 해봐 재밌게"): the common pops are quieter, a mega jackpot always says 대박, a fallen leader's lines go ----
// The HUD's own lines (src/ui/index.js) run here on stand-ins, as above.
const uiCase=(source,type)=>source.match(new RegExp("\\n      case '"+type+"':[\\s\\S]*?\\n        break;"))?.[0];
test('3.6.0 the ×N pill pops only for a real sweep: ×6 and up in stages 1-3, ×12 and up from stage 4 and in the endless forest; ×30 and up is gold', () => {
  const story=chapter=>({mode:'story',chapter}), endless={mode:'endless',chapter:20};
  assert.equal(multiShows(story(2),5),false); assert.equal(multiShows(story(2),6),true,'×6 pops at stage 2');
  assert.equal(multiShows(story(3),6),true); assert.equal(multiShows(story(1),4),false,'the sim\'s smallest sweep (WAVE.multiKillMin) stays quiet');
  assert.equal(multiShows(story(4),5),false,'×5 does not pop at stage 4'); assert.equal(multiShows(story(4),11),false);
  assert.equal(multiShows(story(4),12),true,'×12 does'); assert.equal(multiShows(story(20),12),true);
  assert.equal(multiShows(endless,6),false); assert.equal(multiShows(endless,12),true);
  assert.deepEqual(MULTI_POP,{early:6,earlyStages:3,late:12,big:30});
  assert.equal(multiBig(29),false); assert.equal(multiBig(30),true);
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8'), css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(ui,/case 'multiKill':if\(multiShows\(live,e\.count\) && !v6Of\(live\) && e\.count<CROWD_COUNT\) multiPop\(e\.count\);break;/);
  assert.match(ui,/flag\(multi,'ag-multi-big',multiBig\(count\)\)/);
  assert.match(css,/\.ag-multi\.ag-multi-big \{[^}]*background:[^}]*\}/);
  // The world's ×N word, its ring and its freeze follow the same rule.
  const view=readFileSync(new URL('../src/view/index.js',import.meta.url),'utf8');
  assert.match(view,/case 'multiKill':[\s\S]{0,700}?if \(!multiShows\(s, e\.count\)\) break;[\s\S]{0,400}?feel\.hitStop\(FEEL\.multiStop\)/);
});

test('3.6.0 a mega jackpot says 대박! +N with every site at Lv5 (nothing left to buy); a gold or toad one keeps the gate', () => {
  const sim=practiceSim(4,{seed:7}), s=sim.state;
  for (const p of s.plots) if (p.towerId==null) p.open=false;
  for (const t of s.towers) t.level=5;
  assert.ok(s.towers.length>0);
  const amount=123456;
  assert.equal(jackpotFundsPurchase(s,amount),false,'every site is at Lv5');
  assert.equal(jackpotCue(s,{type:'jackpot',tier:'mega',amount}),true);
  assert.equal(jackpotCue(s,{type:'jackpot',tier:'gold',amount}),false);
  assert.equal(jackpotCue(s,{type:'jackpot',tier:'toad',amount}),false);
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8'), block=uiCase(ui,'jackpot');
  assert.ok(block,'the HUD\'s jackpot case');
  const run=(e,live)=>{
    const said=[];
    new Function('jackpotCue','luck','enqueue','number','live','e','switch(e.type){'+block+'}')(jackpotCue,{jackpot(){}},(...a)=>said.push(a),n=>n.toLocaleString('ko-KR'),live,e);
    return said;
  };
  assert.deepEqual(run({type:'jackpot',tier:'mega',amount,x:0,z:0},s),[['대박! +123,456','','gold','jackpot']]);
  assert.deepEqual(run({type:'jackpot',tier:'gold',amount,x:0,z:0},s),[]);
  // The burst on the field and the chime follow the banner.
  const view=readFileSync(new URL('../src/view/index.js',import.meta.url),'utf8'), audio=readFileSync(new URL('../src/audio/index.js',import.meta.url),'utf8');
  assert.match(view,/if \(jackpotCue\(s, e\)\) \{\n\s*fx\.jackpot\(e, y\);/);
  assert.match(audio,/if \(jackpotCue\(state, e\)\) play\('jackpot', e, 6, e\.tier\);/);
});

test('3.6.0 a leader\'s fall takes its own waiting and showing lines with it, once no other leader of its kind is on the field; the lines still true stay', () => {
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8'), block=uiCase(ui,'kill');
  assert.ok(block,'the HUD\'s kill case');
  // The lines a leader's fall takes are the ones tagged with it (leader): its abilities' warnings, the ability words and its last stand's.
  assert.match(ui,/enqueue\(title,desc,id,'boss',\{duration:2800,ttl:8000,leader:id\}\);/,'bossToast');
  assert.match(ui,/enqueue\(LEADER_RULES\.standToast\(live\.chapter\),'',id,'boss',\{duration:2800,ttl:8000,leader:id,once:'lastStand'\}\);/);
  assert.match(ui,/enqueue\(e\.ability==='roar' && roarWords\[id\] \|\| abilities\[e\.ability\],'',id,'ability',\{leader:id\}\);/);
  // The ones still true after it falls carry no leader: the roar's rule (said once a run), a buried tower's dig-out line, the mole king's flank.
  assert.match(ui,/enqueue\(six \? LEADER6\.roar\[0\] : LEADER_RULES\.roarToast,six \? LEADER6\.roar\[1\] : '',id,'boss',\{duration:2800,ttl:9000\}\);/);
  assert.match(ui,/type,'boss',\{duration:2600,ttl:2600\}\);/);
  assert.match(ui,/'moleking','boss',\{duration:2800,ttl:8000\}\);/);
  const fresh=(standFirst=false)=>{
    const shown=[];
    const q=makeNoticeQueue({allowed:()=>true,show:n=>shown.push(n.title),hide(){},now:()=>0,schedule:()=>0,cancel(){}});
    const stand=()=>q.enqueue(LEADER_RULES.standToast(6),'','hedgeking','boss',{duration:2800,ttl:8000,leader:'hedgeking',once:'lastStand'});
    if (standFirst) stand();
    q.enqueue('가시 비가 내려요!','','hedgeking','boss',{duration:2800,ttl:8000,leader:'hedgeking'});
    if (!standFirst) stand();
    q.enqueue('가시를 세웠어요!','','hedgeking','ability',{leader:'hedgeking'});
    q.enqueue(LEADER_RULES.roarToast,'','hedgeking','boss',{duration:2800,ttl:9000});
    q.enqueue('곰이 화났어요!','','bear','boss',{duration:2800,ttl:8000,leader:'bear'});
    q.enqueue('왼쪽 길로 두더지 3마리!','두더지 왕이 보냈어요 · 땅속으로 숨어서 와요','moleking','boss',{duration:2800,ttl:8000});
    q.enqueue('초소가 묻혔어요!','두더지 초소 곁에 2초 서서 파내요','moleking','boss',{duration:2600,ttl:2600});
    q.enqueue('대박! +10','','gold','jackpot');
    q.update();
    return {q,shown};
  };
  const all=q=>[q.current,...q.waiting].filter(Boolean).map(n=>n.title);
  const run=(q,e,bosses,said=new Set(['lastStand','roar']))=>{
    const ended=[];
    new Function('bossHud','notices','leaderLines','surprisesSaid','live','e','switch(e.type){'+block+'}')({end:(...a)=>ended.push(a)},q,leaderLines,said,{bosses},e);
    return {ended,said};
  };
  const kill={type:'kill',id:41,enemy:'hedgeking',boss:true,by:'tower',x:0,y:0,z:0};
  {
    const {q,shown}=fresh();
    assert.equal(shown[0],'가시 비가 내려요!','the leader\'s line is showing');
    const {ended,said}=run(q,kill,[]);
    assert.deepEqual(ended,[[41,'down']]);
    assert.ok(!all(q).some(t=>t==='가시 비가 내려요!' || t==='가시를 세웠어요!' || t===LEADER_RULES.standToast(6)),'no line of what the fallen leader does is left: '+all(q));
    for (const t of [LEADER_RULES.roarToast,'곰이 화났어요!','왼쪽 길로 두더지 3마리!','초소가 묻혔어요!','대박! +10']) assert.ok(all(q).includes(t),t+' stays');
    assert.deepEqual([...said],['roar'],'the last stand\'s line went unseen: it may be said at the next brace; the roar\'s rule stays said');
  }
  {
    // Its last stand's line was showing as it fell: it was seen, so it stays said.
    const {q,shown}=fresh(true);
    assert.equal(shown[0],LEADER_RULES.standToast(6));
    assert.deepEqual([...run(q,kill,[]).said],['lastStand','roar']);
    assert.ok(!all(q).includes(LEADER_RULES.standToast(6)));
  }
  {
    // The mole king falls: its flank and a buried tower's line are still true (its moles still come, the tower is still under).
    const {q}=fresh();
    run(q,{...kill,id:43,enemy:'moleking'},[]);
    assert.ok(all(q).includes('왼쪽 길로 두더지 3마리!') && all(q).includes('초소가 묻혔어요!'));
  }
  {
    // Another hedgehog king still walks (an endless seat): its lines stay.
    const {q}=fresh();
    run(q,kill,[{id:42,type:'hedgeking'}]);
    assert.ok(all(q).includes('가시를 세웠어요!') && all(q).includes(LEADER_RULES.standToast(6)));
  }
  {
    // A frost fox's look-alike is no leader: nothing goes.
    const {q}=fresh(), before=all(q).length;
    assert.deepEqual(run(q,{...kill,enemy:'frostfox',boss:false,decoy:true},[]).ended,[]);
    assert.equal(all(q).length,before);
  }
  assert.equal(leaderLines('owl')({kind:'boss',id:'owl',leader:'owl'}),true);
  assert.equal(leaderLines('owl')({kind:'ability',id:'owl',leader:'owl'}),true);
  assert.equal(leaderLines('owl')({kind:'boss',id:'owl',leader:null}),false,'an untagged line of the same id stays');
  assert.equal(leaderLines('owl')({kind:'boss',id:'bear',leader:'bear'}),false);
});

// ---- 3.6.0 겨울 황금 두꺼비 (data/constants.js TOAD): from stage 9 and forest wave 25 the toad is slick and the leader catches it ----
test('3.6.0 the golden toad\'s notices: the plain, slick, first-slick and king spawn lines, the first leap, the catch and the escape', () => {
  // 3.6.0 review: the towers' attacks slip off it (no tower shoots acorns: 도토리 is the purse).
  const firstSlick = ['두꺼비가 반질반질해졌어요!', '초소 공격이 미끄러져요 · 대장이 손으로 잡아요'];
  // The spawn event's lines (the event carries slick and king only when they are true).
  assert.deepEqual(toadNotice({ type: 'toad', id: 4 }, false), ['황금 두꺼비가 왔어요!', '초소가 잡으면 도토리가 쏟아져요']);
  assert.deepEqual(toadNotice({ type: 'toad', id: 4 }, true), toadNotice({ type: 'toad', id: 4 }, false), 'a plain toad never says the rule');
  assert.deepEqual(toadNotice({ slick: true }, false), ['황금 두꺼비가 왔어요!', '초소는 못 맞혀요 · 대장이 달려가 잡아요']);
  assert.deepEqual(toadNotice({ slick: true, king: true }, false), ['왕두꺼비가 왔어요!', '잡으면 도토리 세 배 · 대장이 달려가 잡아요']);
  assert.equal(TOAD.king, 3, '세 배');
  // The first slick toad of a run says the rule in its line's place, a king as well (its crown shows it).
  assert.deepEqual(toadNotice({ slick: true }, true), firstSlick);
  assert.deepEqual(toadNotice({ slick: true, king: true }, true), firstSlick);
  assert.equal(TOAD_TEXT.leap, '폴짝! 앞질러 가서 잡아요');
  assert.deepEqual(TOAD_TEXT.caught('1,234', false), ['개굴! 두꺼비를 잡았어요', '도토리 +1,234']);
  assert.deepEqual(TOAD_TEXT.caught('3,702', true), ['왕두꺼비를 잡았어요!', '도토리 +3,702']);
  assert.equal(TOAD_TEXT.escape, '두꺼비가 집으로 갔어요 · 다음엔 먼저 달려가요');
  assert.equal(ENEMY_INTRO.toad, '황금 두꺼비 · 도토리를 가득 품었어요 · 9스테이지와 끝없는 숲 25웨이브부터는 반질반질해서 대장이 달려가 손으로 잡아요.');
  // Short enough for a 360 px strip: a title of at most 16 characters, a line of at most 30.
  for (const [title, line] of [TOAD_TEXT.spawn, TOAD_TEXT.slick, firstSlick, TOAD_TEXT.king, TOAD_TEXT.caught('123,456', true), TOAD_TEXT.caught('123,456', false)])
    assert.ok(title.length <= 16 && line.length <= 30, title + ' / ' + line);
  assert.ok(TOAD_TEXT.leap.length <= 16 && TOAD_TEXT.escape.length <= 30);
  // The wiring (ui/index.js): the spawn line, the rule told once a run (an intro), the first leap's toast once a run, the catch always shown as a
  // jackpot with the gold edge and a 40 ms buzz, the escape a toast. The old line ('도망가기 전에 찾아봐요') promised a chase the towers made.
  const index = ui('index.js');
  assert.doesNotMatch(index, /도망가기 전에 찾아봐요/);
  assert.match(index, /case 'toad': \{\n\s*const first=e\.slick && told\(surprisesSaid,'slickToad'\), \[title,desc\]=toadNotice\(e,first\);\n\s*enqueue\(title,again\('toad'\) && !first \? '' : desc,'toad',first\?'intro':undefined,first\?TOAD_RULE_NOTICE:undefined\);break;/);
  assert.match(index, /case 'status':if\(e\.toad && e\.status==='leap' && told\(surprisesSaid,'toadLeap'\)\) enqueue\(TOAD_TEXT\.leap,'','toad','toast',\{duration:2000,ttl:3000\}\);break;/);
  assert.match(index, /case 'toadCatch': \{\n\s*const \[title,desc\]=TOAD_TEXT\.caught\(number\(e\.amount\),e\.king\);\n\s*toadGone\(e\);luck\.jackpot\(\);enqueue\(title,desc,'toad','jackpot',\{duration:2600,ttl:5000\}\);haptic\(40\);break;/);
  assert.match(index, /case 'toadEscape':toadGone\(e\);enqueue\(e\.plain \? TOAD_TEXT\.home : TOAD_TEXT\.escape,'','toad','toast',\{duration:2200,ttl:6000\}\);break;/);
  // A toad caught or gone home takes back its stale lines unless another slick toad is still out; the first toad of a run that is already slick is
  // not introduced twice (the encyclopedia line and the rule in the same tick).
  assert.match(index, /function toadGone\(e\) \{\n\s*if\(!state\(\)\?\.enemies\.some\(o=>o\.slick===true && o\.hp>0 && o\.id!==e\.id\)\) notices\.drop\(n=>n\.id==='toad' && toadStale\(n\.title\)\);/);
  assert.match(index, /case 'newEnemy':if\(!ENEMIES\[e\.enemy\]\?\.boss && !\(e\.enemy==='toad' && events\.some\(o=>o\.type==='toad' && \(six \|\| o\.slick\)\)\) && !\(six && e\.enemy==='mouse'\)\) enemyNotice\(e\.enemy\);break;/);
  // On the strip the catch outranks a toast and a banner that came with it, and shows its amount.
  const run = strip();
  run.q.enqueue(TOAD_TEXT.escape, '', 'toad', 'toast', { duration: 2200, ttl: 6000 });
  run.q.enqueue('웨이브 12 시작!', '', 'barn');
  const [title, desc] = TOAD_TEXT.caught('2,160', true);
  run.q.enqueue(title, desc, 'toad', 'jackpot', { duration: 2600, ttl: 5000 });
  run.q.update();
  assert.equal(run.q.current.title, '왕두꺼비를 잡았어요!'); assert.equal(run.q.current.desc, '도토리 +2,160');
  assert.equal(run.q.current.priority, NOTICE_PRIORITY.jackpot);
  run.advance(9000);
  assert.deepEqual(run.shownTitles, ['왕두꺼비를 잡았어요!', '웨이브 12 시작!', TOAD_TEXT.escape]);
});

// 3.6.0 review: the first leap's toast ('폴짝! 앞질러 가서 잡아요') lands 0.05-0.12 s before the catch. Pushed aside by the catch, it came back for the rest
// of its time once the catch ended (notices.js suspend) and sent the player after a toad already caught. The catch now takes it back (toadGone).
test('3.6.0 the first leap\'s toast does not come back after the catch, nor a spawn line after the toad went home; the rule stays', () => {
  const leap = () => { const run = strip(); run.q.enqueue(TOAD_TEXT.leap, '', 'toad', 'toast', { duration: 2000, ttl: 3000 }); run.q.update(); return run; };
  const caught = TOAD_TEXT.caught('2,160', false);
  // Without the drop (what the build did): the strip showed the toast, the catch and the toast again.
  const before = leap();
  before.advance(120);
  before.q.enqueue(caught[0], caught[1], 'toad', 'jackpot', { duration: 2600, ttl: 5000 }); before.q.update();
  before.advance(6000);
  assert.deepEqual(before.shownTitles, [TOAD_TEXT.leap, caught[0], TOAD_TEXT.leap]);
  // With it (ui/index.js toadGone): the toast, the catch, and nothing after.
  const after = leap();
  after.advance(120);
  after.q.drop(n => n.id === 'toad' && toadStale(n.title));
  after.q.enqueue(caught[0], caught[1], 'toad', 'jackpot', { duration: 2600, ttl: 5000 }); after.q.update();
  after.advance(6000);
  assert.deepEqual(after.shownTitles, [TOAD_TEXT.leap, caught[0]]);
  // What goes stale: the spawn lines and the leap's toast; the rule and the catch and escape lines do not.
  for (const title of [TOAD_TEXT.leap, TOAD_TEXT.slick[0], TOAD_TEXT.king[0]]) assert.ok(toadStale(title), title);
  for (const title of [TOAD_TEXT.firstSlick[0], caught[0], TOAD_TEXT.caught('1', true)[0], TOAD_TEXT.escape]) assert.ok(!toadStale(title), title);
  // A spawn line still waiting behind a boss line when the toad goes home is taken back; the escape toast plays.
  const home = strip();
  home.q.enqueue('대장의 함성', '', null, 'boss', { duration: 2800, ttl: 8000 });
  home.q.enqueue(TOAD_TEXT.king[0], TOAD_TEXT.king[1], 'toad'); home.q.update();
  home.advance(1000);
  home.q.drop(n => n.id === 'toad' && toadStale(n.title));
  home.q.enqueue(TOAD_TEXT.escape, '', 'toad', 'toast', { duration: 2200, ttl: 6000 });
  home.advance(8000);
  assert.deepEqual(home.shownTitles, ['대장의 함성', TOAD_TEXT.escape]);
});
// 3.6.0 review: the first slick toad's rule was an 'intro' of priority 1 (below the banner it replaces) that waited 6 s at most, told once a run when
// queued: in a crowded stage-9 wave it could expire unseen, and the rule was never said.
test('3.6.0 the first slick toad\'s rule outranks a crowded stage-9 strip and waits until it is seen', () => {
  assert.equal(TOAD_RULE_NOTICE, GUEST_INTRO_NOTICE);
  assert.ok(TOAD_RULE_NOTICE.ttl === Infinity && TOAD_RULE_NOTICE.priority > NOTICE_PRIORITY.jackpot && TOAD_RULE_NOTICE.priority > NOTICE_PRIORITY.banner);
  const run = strip();
  crowd(run);
  run.q.enqueue('보급이 떨어졌어요!', '반짝이는 빛기둥으로 달려가요', 'crate', 'jackpot', { duration: 2600, ttl: 7000 });
  run.q.enqueue('대박! +1,200', '', 'gold', 'jackpot');
  run.q.enqueue(TOAD_TEXT.firstSlick[0], TOAD_TEXT.firstSlick[1], 'toad', 'intro', TOAD_RULE_NOTICE);
  run.q.update();
  run.advance(9000);
  for (const name of ['D', 'E']) run.q.enqueue('resist ' + name, '', null, 'resist', { duration: 2200, ttl: Infinity });
  run.advance(30000);
  const order = run.shownTitles, rule = order.indexOf(TOAD_TEXT.firstSlick[0]);
  assert.ok(rule >= 0 && rule < order.indexOf('resist A'), 'shown ahead of the resist lines: ' + order.join(' | '));
  // The 안내서's 겨울 규칙 page has the toad's rule too, from the data.
  const entry = WINTER_BOOK.find(w => w.icon === 'toad');
  assert.ok(entry && entry.title === '반질반질 황금 두꺼비');
  for (const n of ['스테이지 ' + TOAD.storyFrom + '부터', TOAD.endlessFrom + '번째 웨이브', TOAD.catchMul + '배', '그 ' + TOAD.king + '배', '앞질러'])
    assert.ok(entry.body.includes(n), n);
  assert.doesNotMatch(entry.body, /도토리가 미끄러/);
});
// 3.6.0 review: a caught toad's kill (by:'hero', caught) must not get a fall's cues on top of its catch (손맛 한 방 puts a white '퐁!' on every kill by the
// hero's hand): the view's kill case turns it away first. The catch shows the big gold '퐁!' (손맛's numbers.pong, pongBig), or stars until that is in.
test('3.6.0 the view turns a caught toad away at the top of its kill case and gives the catch the big \'퐁!\' or stars', () => {
  const view = readFileSync(new URL('../src/view/index.js', import.meta.url), 'utf8');
  assert.match(view, /case 'kill': \{\n(\s*\/\/[^\n]*\n)*\s*if \(e\.caught\) break;/);
  assert.match(view, /if \(!numbers\.pong\?\.\(e\.id, e\.x, y \+ 1\.1, e\.z, true\)\) fx\.burst\('star'/);
  const audio = readFileSync(new URL('../src/audio/index.js', import.meta.url), 'utf8');
  assert.match(audio, /case 'kill': if \(!e\.caught\) defeat\(/);
});

// ---- 3.6.0 review fixes: 손맛 한 방's held falls and the boss HUD, 빠른 사냥's notices and its notch on the rows, the toad catch's flash ----
// 3.6.0 손맛 한 방 review: the thrown log's falls reach the HUD at its landing (view/hand-feel.js ThrowHold), but the sim lets the leader go at its death
// tick: the HUD's refresh in between dropped the record (a leader that left without a word), so the landing's end() found nothing and the row never
// said 쓰러졌어요 (the pill just vanished mid-flight). While a log is in the air (hold) a leader that leaves with no word keeps its place as it was; the
// landing (land) lets go of the rest; LEADER_HOLD bounds it, so a landing that never comes leaves no ghost row.
test('3.6.0 review: a leader the thrown log fells keeps its place until the log lands, then says 쓰러졌어요 with the 퐁; no ghost row', t => {
  setupDom(t);
  const mk=(id,type,road=0.6)=>({id,type,hp:100,maxHp:100,road,stand:0,roar:0});
  const beats=rows=>rows.filter(r=>!r.hidden && r.classList.contains('ag-fell')).map(r=>r.children[1].textContent+'|'+r.children[2].textContent);
  const shownRows=rows=>rows.filter(r=>!r.hidden).length;
  // The regression: without hold(), the refresh between the death tick and the landing drops the record, and the late kill finds nothing.
  {
    const {pill,list,rows,hud}=hudDom(), s={phase:'wave',towers:[],bosses:[mk(1,'boar')]};
    hud.update(s,0.12); s.bosses.length=0; hud.update(s,0.12);
    hud.end(1,'down'); hud.update(s,0.12);
    assert.deepEqual([pill.hidden,list.hidden,beats(rows)],[true,true,[]],'without hold(): no beat');
  }
  // One leader (the pill): the log leaves the hands (hold), the burst fells the leader (the sim lets it go), and the log flies (0.18 s of game time,
  // longer under a hit-stop, a leader's fall or an intro's slow motion): the pill stays as it was.
  // (up: dt seconds of game time pass, s.t, and the HUD looks; the hold's bound counts game time, as the flight does.)
  const {pill,name,list,rows,hud}=hudDom(), s={phase:'wave',towers:[],bosses:[mk(1,'boar')],t:0}, up=dt=>{s.t+=dt;hud.update(s,dt);};
  hud.update(s,0.12);
  hud.hold(); s.bosses.length=0;
  for (let i=0;i<8;i++) {
    up(0.12);
    assert.deepEqual([pill.hidden,name.textContent,list.hidden],[false,'멧돼지 대장',true],'the pill stays while the log is in the air ('+i+')');
  }
  // A hitch (a phone's first throw building its fire): seconds of the HUD's time, a capped step of the game's; the log is still in the air.
  s.t+=0.05; hud.update(s,2.5);
  assert.deepEqual([pill.hidden,name.textContent],[false,'멧돼지 대장'],'a hitch does not spend the hold');
  assert.deepEqual(hud.order.map(r=>r.id),[1],'still in the order (the world layer finds no body for it, so no pointer)');
  // The landing: its batch brings the kill (end), then land: the beat at once, the pill gone with it, then nothing.
  hud.end(1,'down'); hud.land(); up(0);
  assert.deepEqual([pill.hidden,list.hidden,beats(rows)],[true,false,['멧돼지 대장|쓰러졌어요']]);
  for (let t0=0;t0<LEADER_BEAT_TIME+0.3;t0+=0.12) up(0.12);
  assert.deepEqual([pill.hidden,list.hidden],[true,true]);
  // Two leaders: the log fells the owl quick. Its leaderMark plays at the death tick, before its held kill: the row keeps its place (no beat yet),
  // and the landing gives it the gold beat. The mole king's row is untouched.
  s.bosses.push(mk(2,'owl',0.95),mk(3,'moleking',0.5)); up(0.12);
  hud.hold(); s.bosses.splice(0,1); hud.quick(2); up(0.12);
  assert.deepEqual([beats(rows),shownRows(rows)],[[],2],'the owl\'s row waits for the landing');
  hud.end(2,'down'); hud.land(); up(0);
  assert.deepEqual(beats(rows),['수리부엉이|'+QUICK_BEAT]); assert.ok(rows.some(r=>r.classList.contains('ag-swift')));
  // A fall the towers made while a log flies is heard at once (its kill is not held): its beat does not wait for the landing.
  for (let t0=0;t0<LEADER_BEAT_TIME+0.3;t0+=0.12) up(0.12);
  s.bosses.push(mk(4,'boar',0.8)); up(0.12);
  hud.hold(); s.bosses.splice(s.bosses.findIndex(b=>b.id===3),1); hud.end(3,'down'); up(0.12);
  assert.deepEqual(beats(rows),['두더지 왕|쓰러졌어요']);
  // A landing that brings no word for a leader that left (none in the game, where every leaving leader is told by an event) lets go of it at once.
  s.bosses.length=0; up(0.12);
  assert.equal(hud.order.length,1,'the boar is kept while the log is in the air');
  hud.land(); up(0.12);
  assert.deepEqual([hud.order.length,pill.hidden],[0,true]); assert.ok(!beats(rows).some(b=>b.startsWith('멧돼지')),'no beat without a word');
  for (let t0=0;t0<LEADER_BEAT_TIME+0.3;t0+=0.12) up(0.12);
  assert.deepEqual([list.hidden,pill.hidden],[true,true]);
  // A landing that never comes: LEADER_HOLD s of game time, then the leader goes like any leader without a word (no ghost row)...
  s.bosses.push(mk(5,'boar')); up(0.12);
  hud.hold(); s.bosses.length=0;
  let kept=0;
  while (!pill.hidden && kept<100) { up(0.1); kept++; }
  assert.ok(kept*0.1>LEADER_HOLD-1e-9 && kept*0.1<LEADER_HOLD+0.25,'kept '+kept*0.1+' s (counted from the first look after the throw)'); assert.deepEqual([list.hidden,beats(rows)],[true,[]]);
  // ...unless its quick mark said it fell: then the gold beat comes at the bound.
  s.bosses.push(mk(6,'owl',0.95)); up(0.12);
  hud.hold(); s.bosses.length=0; hud.quick(6);
  for (let t0=0;t0<LEADER_HOLD+0.25;t0+=0.1) up(0.1);
  assert.deepEqual(beats(rows),['수리부엉이|'+QUICK_BEAT]);
  // A reset (a retry, a new stage) lets go of the log with everything else.
  hud.reset(); s.bosses.push(mk(7,'boar')); up(0.12);
  hud.hold(); hud.reset(); s.bosses.length=0; up(0.12);
  assert.deepEqual([hud.order.length,pill.hidden,list.hidden],[0,true,true]);
  // The flight is FEEL.throwFlight s of game time whatever slows it on screen; the bound is the view's own HELD_MAX, many flights long.
  assert.ok(LEADER_HOLD>=4*FEEL.throwFlight && LEADER_HOLD>FEEL.throwFlight/FEEL.introScale,'far longer than the flight');
});

// The same on the sim's own batches: the real ThrowHold takes a story leader's fall by the burst ('ult') or by the rolling log ('log'), and the
// HUD wired as ui/index.js and main.js wire it (logRoll with `from`: hold; kill: end; the landing: its batch, then land and a refresh) keeps the
// pill until the landing frame and starts the beat on that frame, with the '퐁!'.
test('3.6.0 review: on the sim\'s own batches, a leader felled by the burst or by the rolling log keeps its pill until the log lands and gets its beat on that frame', t => {
  setupDom(t);
  const stage=4, open=practiceSim(stage,{seed:19}).state.openPaths, road=STORY_MAP.paths.find(p=>open.includes(p.id) && !p.air);
  const data={WAVES:WAVES.map((w,i)=>i===stage-1 ? [{groups:[{enemy:'boar',path:road.id,count:1,interval:1,delay:0},{enemy:'mouse',path:road.id,count:3,interval:1,delay:40}]}] : w)};
  for (const [share,by] of [[0.05,'ult'],[0.15,'log']]) {
    const save=practiceSim(stage,{seed:19,data}).save(), cp=save.checkpoints.wave;
    cp.towers=[]; for (const plot of cp.plots) plot.towerId=null; save.checkpoints.chapter=cp;
    const sim=createSim({data,save}), s=sim.state, h=s.hero;
    if (s.phase==='chapterIntro') sim.cmd({type:'skipIntro'});
    sim.cmd({type:'ready'});
    for (let i=0;i<60/DT && !s.enemies.some(e=>e.boss && e.d>4);i++) { Object.assign(h,{x:30,z:30}); sim.step(DT); }
    const boss=s.enemies.find(e=>e.boss);
    boss.hp=boss.maxHp*share;
    Object.assign(h,{x:boss.x+3,z:boss.z,ult:1,ultReady:true,casting:0});
    for (let i=0;i<Math.ceil(0.1/DT) && !h.logPreview;i++) sim.step(DT);
    sim.drainEvents();
    const {hud,rows,pill}=hudDom(), hold=new ThrowHold();
    const heard=evs=>{ for (const e of evs) {
      if (e.type==='logRoll' && e.from) hud.hold();
      if (e.type==='kill' && e.boss && !e.decoy) hud.end(e.id,'down');
      if (e.type==='leaderMark' && e.quick) hud.quick(e.id);
    } };
    const deliver=()=>{ const evs=sim.drainEvents(); let k=0; for (let i=0;i<evs.length;i++) if (!hold.take(evs,i)) evs[k++]=evs[i]; evs.length=k; heard(evs); };
    hud.update(s,0);
    assert.equal(sim.cmd({type:'ult'})?.ok,true);
    let killBy=null,gone=null,landed=null,beatAt=null,pillGone=null,clock=0,due=0;
    for (let f=0;f<40;f++) {
      if (f>0) sim.step(DT);
      deliver();
      let force=f===0;
      if (gone===null && !s.bosses.some(b=>b.id===boss.id)) gone=f;
      if (hold.tick(DT)) {
        landed=f; const batch=hold.release();
        killBy=batch.find(e=>e.type==='kill' && e.boss)?.by ?? null;
        heard(batch); hud.land(); force=true;
      }
      clock+=DT;
      if (force || clock>=due) { hud.update(s,DT); due=clock+0.12; }
      if (beatAt===null && rows.some(r=>!r.hidden && r.classList.contains('ag-fell'))) beatAt=f;
      if (pillGone===null && pill.hidden) pillGone=f;
    }
    assert.deepEqual({killBy,gone,pillGone,beatAt},{killBy:by,gone:1,pillGone:landed,beatAt:landed},by+': the pill until the landing, the beat on it');
    assert.ok(landed>=Math.ceil(FEEL.throwFlight/DT)-1,'the log flew: '+landed);
  }
  // The wiring: the log's logRoll holds, the landing (main.js onLand → ui.land) lets go after its batch and refreshes the HUD at once.
  const index=ui('index.js');
  assert.match(index,/case 'logRoll':if\(e\.from\) bossHud\.hold\(\);/);
  assert.match(index,/function land\(events\) \{\n\s*handle\(events\);\n\s*bossHud\.land\(\);clock\.force\('hud'\);\n\s*\}/);
  assert.match(index,/return \{move:input\.move,measure:world\.measureKeep,update,handle,land,/);
  assert.match(readFileSync(new URL('../src/main.js',import.meta.url),'utf8'),/ui\.land\(events\);/);
  assert.match(ui('boss-hud.js'),/if\(!r\.how && held>0\) \{place\(r,coming\);continue;\}/);
});

// 3.6.0 review (verification): "as it last was" includes the card. A leader the thrown log fells while its card is up (a burial or stun warning,
// common when the player throws at a leader mid-ability, or its arrival: 빠른 사냥 asks for early falls) kept its place but lost the card for the
// flight (the warning cleared, the arrival's count reset with an empty s.bosses), so the card turned into the pill for 0.18 s before the beat. And
// a quick mark heard during the flight (it is not held) gilded the standing row's word ('함성', '질주!') before the fall.
test('3.6.0 review: a leader the thrown log fells keeps its card (a warning, an arrival) through the flight, and its row turns gold only with its beat', t => {
  setupDom(t);
  const {banner,pill,list,rows,rule,hud}=hudDom();
  const s={phase:'wave',towers:[{id:3,type:'sling'}],bosses:[],t:0}, up=dt=>{s.t+=dt;hud.update(s,dt);};
  const shown=()=>[banner.hidden,pill.hidden,list.hidden];
  // A burial warning: the card, through the flight, then the beat.
  s.bosses.push({id:1,type:'moleking',hp:10,maxHp:100,road:0.6,stand:0,roar:0,burial:{towerIds:[3],remaining:1.6}}); up(0.12);
  assert.deepEqual(shown(),[false,true,true],'the burial card');
  const said=rule.textContent;
  hud.hold(); s.bosses.length=0;
  for (let i=0;i<2;i++) { up(0.06); assert.deepEqual([...shown(),rule.textContent],[false,true,true,said],'the card stays while the log flies ('+i+')'); }
  hud.end(1,'down'); hud.land(); up(0);
  assert.deepEqual(shown(),[true,true,false],'the beat at the landing');
  assert.equal(rows[0].children[2].textContent,'쓰러졌어요');
  for (let t0=0;t0<LEADER_BEAT_TIME+0.3;t0+=0.12) up(0.12);
  // An arrival (hud.start: the card for 2 s): felled by the log within it, it keeps the card until the landing too.
  s.bosses.push({id:2,type:'boar',hp:5,maxHp:100,road:0.97,stand:0,roar:0}); hud.start(2); up(0.12);
  assert.deepEqual(shown(),[false,true,true],'the arrival card');
  hud.hold(); s.bosses.length=0; up(0.06); up(0.06);
  assert.deepEqual(shown(),[false,true,true],'the arrival card stays while the log flies');
  hud.end(2,'down'); hud.land(); up(0);
  assert.deepEqual(shown(),[true,true,false]);
  for (let t0=0;t0<LEADER_BEAT_TIME+0.3;t0+=0.12) up(0.12);
  // Two leaders, the roaring owl felled quick by the log: its mark comes at the death tick, its kill at the landing. Its row says '함성' plainly
  // until then, and the gold '쓰러졌어요 · 빠른 사냥!' with the beat.
  s.bosses.push({id:4,type:'owl',hp:5,maxHp:100,road:0.95,stand:0,roar:2},{id:5,type:'moleking',hp:90,maxHp:100,road:0.5,stand:0,roar:0}); up(0.12);
  const owlRow=()=>rows.find(r=>!r.hidden && r.children[1].textContent==='수리부엉이');
  hud.hold(); s.bosses.splice(0,1); hud.quick(4); up(0.06);
  assert.deepEqual([owlRow().children[2].textContent,owlRow().classList.contains('ag-swift'),owlRow().classList.contains('ag-fell')],['함성',false,false]);
  hud.end(4,'down'); hud.land(); up(0);
  assert.deepEqual([owlRow().children[2].textContent,owlRow().classList.contains('ag-swift'),owlRow().classList.contains('ag-fell')],[QUICK_BEAT,true,true]);
});

// 3.6.0 빠른 사냥 review: the strip never queues a title twice (notices.js enqueue), and the quick notice's title had no count, so a second quick fall
// while the first's notice still showed or waited (a two-leader wave) was swallowed: the player was told +2 while getting +4. A later quick fall's
// title now carries the run's count, as the plain mark's does.
test('3.6.0 review: two quick falls a few seconds apart are both told (the title carries the count), plain marks too; the strip still never queues a title twice', () => {
  const run=strip(), said=new Set();
  const mark=e=>{ const n=leaderMarkNotice(e,said); run.q.enqueue(n[0],n[1],'wanted','jackpot',n[2]); run.q.update(); };
  // The review's wave: the run's first two marks are quick, 1.5 s apart (0 → 2 → 4); then two more quick ones 1.5 s apart, then a plain one.
  mark({marks:2,bonus:0.16,quick:true,add:2}); run.advance(1500);
  mark({marks:4,bonus:0.32,quick:true,add:2}); run.advance(20000);
  mark({marks:6,bonus:0.48,quick:true,add:2}); run.advance(1500);
  mark({marks:8,bonus:0.64,quick:true,add:2}); run.advance(1000);
  mark({marks:9,bonus:0.72}); run.advance(20000);
  assert.deepEqual(run.shownTitles,['빠른 사냥! 표식 +2','빠른 사냥! 표식 +2 · 모두 4개','빠른 사냥! 표식 +2 · 모두 6개','빠른 사냥! 표식 +2 · 모두 8개','대장 사냥 표식 9개!']);
  // The queue's rule is unchanged: the same title twice is queued once.
  const again=strip();
  for (let i=0;i<2;i++) again.q.enqueue(...quickNotice(2,6,0.48),'wanted','jackpot',MARK_NOTICE);
  again.q.update(); again.advance(20000);
  assert.deepEqual(again.shownTitles,['빠른 사냥! 표식 +2 · 모두 6개']);
});

// 3.6.0 빠른 사냥 review: the first quick fall's notice (why two, 8% a mark) and the first mark's (the rule) are the hunt's only telling of its rule, but
// they were queued like any mark (priority 4, ttl 8 s) and told once when queued: behind the fever the same fall starts, a burial line, a guest rule
// and the resist lines that wait for ever, one expired unseen and never came back. They are teaching lines now (MARK_RULE_NOTICE).
test('3.6.0 review: the first mark and the first quick fall of a run are teaching lines: they outrank the crowd of a leader\'s fall and wait until they are seen', () => {
  assert.ok(MARK_RULE_NOTICE.ttl===Infinity && MARK_RULE_NOTICE.priority>MARK_NOTICE.priority && MARK_RULE_NOTICE.priority>=NOTICE_PRIORITY.fever);
  assert.equal(MARK_RULE_NOTICE.priority,GUEST_RULE_NOTICE.priority);
  assert.ok(MARK_NOTICE.ttl<Infinity,'the later marks still do not pile up');
  // The crowd of the review's endless fall: a resist line already waiting, then the death tick's burial line, its fever and the mark, a guest's rule
  // 1.5 s later, and a leader's card over the strip for 2 s (no notice shows under it).
  const fall=(teaching,quick)=>{
    let card=false;
    const run=strip(n=>!card || n.overModal), said=new Set();
    // The HUD asks the queue every frame (ui/index.js step): here every 100 ms.
    const wait=ms=>{ for (let i=0;i<ms/100;i++) run.advance(100); };
    run.q.enqueue('resist line','',null,'resist',{duration:2200,ttl:Infinity});
    run.q.enqueue('초소가 흙에 묻혔어요!','','moleking','boss',{duration:2600,ttl:2600});
    run.q.enqueue('피버!','','fever','fever',{duration:2000,ttl:Infinity});
    const n=leaderMarkNotice(quick ? {marks:2,bonus:0.16,quick:true,add:2} : {marks:1,bonus:0.08},said);
    run.q.enqueue(n[0],n[1],'wanted','jackpot',teaching ? n[2] : MARK_NOTICE);
    run.q.update(); wait(1500);
    run.q.enqueue('눈덩이가 깨졌어요!','','dung','resist',GUEST_RULE_NOTICE);
    card=true; wait(2000); card=false; wait(30000);
    return {shown:run.shownTitles,title:n[0],said:[...said].sort()};
  };
  for (const quick of [true,false]) {
    const before=fall(false,quick);
    assert.ok(!before.shown.includes(before.title),'as a plain mark it expired unseen: '+before.shown.join(' | '));
    assert.deepEqual(before.said,quick ? ['leaderMark','quickMark'] : ['leaderMark'],'and was spent');
    const now=fall(true,quick), at=now.shown.indexOf(now.title);
    assert.ok(at>=0,'shown: '+now.shown.join(' | '));
    assert.ok(at<now.shown.indexOf('resist line'),'ahead of the resist lines');
  }
});

// 3.6.0 빠른 사냥 review: on a leader row (69-86 px on a 360-390 px phone) the whole quick window is about one road marker wide, and the acorn drawn
// under the 7 px marker showed as a 2 px crescent; on a running leader's gold bar it was gold on gold. The rows now draw the pill's thin line over the
// marker (a little taller than it, the top row's 12 px marker too, in every layout), pale gold in its dark outline on a running bar.
test('3.6.0 review: on the leader rows the gold quick line is drawn over the road marker, the top row\'s taller one too, and stays readable on a running leader\'s gold bar', t => {
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  const px=(source,re)=>[...source.matchAll(re)].map(m=>Number(m[1]));
  // The rows' line: over the marker (z-index; the marker has none) and 1 px past it at each end: the plain rows' 9 px marker at -2 px...
  assert.match(css,/\.ag-boss-hp \.ag-notch\.ag-quick, \.ag-leader \.ag-notch\.ag-quick \{z-index:1; top:-3px; height:11px; width:3px; margin-left:-1\.5px; border-top:0; border-radius:2px;\}/);
  const mark=css.match(/\.ag-road-mark \{position:absolute; top:(-?\d+)px; height:(\d+)px;/);
  assert.ok(mark && !/\.ag-road-mark \{[^}]*z-index/.test(css));
  assert.deepEqual([-3,-3+11],[Number(mark[1])-1,Number(mark[1])+Number(mark[2])+1]);
  // ...and the top row's taller marker in each layout (12 px, 11 px on a short landscape screen, 10 px on a narrow one): the line is 2 px taller.
  const leadMark=px(css,/\.ag-leader\.ag-lead \.ag-road-mark \{height:(\d+)px;\}/g), leadLine=px(css,/\.ag-leader\.ag-lead \.ag-notch\.ag-quick \{height:(\d+)px;\}/g);
  assert.deepEqual(leadMark,[12,11,10]); assert.deepEqual(leadLine,leadMark.map(h=>h+2));
  for (const [media,h] of [['@media (max-height:500px) and (orientation:landscape) {',11],['@media (max-height:500px) and (orientation:landscape) and (max-width:600px) {',10]]) {
    const block=css.slice(css.indexOf(media),css.indexOf('\n}\n',css.indexOf(media)));
    assert.ok(block.includes('.ag-leader.ag-lead .ag-road-mark {height:'+h+'px;}') && block.includes('.ag-leader.ag-lead .ag-notch.ag-quick {height:'+(h+2)+'px;}'),media);
  }
  // A running leader's bar is #f2b02e: there the line is pale gold, lighter than the gold line and the bar, in a dark outline and a light halo.
  const sprint=css.match(/\.ag-boss-hp\.ag-sprint \.ag-notch\.ag-quick, \.ag-boss\.ag-sprint \.ag-notch\.ag-quick, \.ag-leader\.ag-sprint \.ag-notch\.ag-quick \{background:(#[0-9a-f]{6}); box-shadow:0 0 0 1px #3a2414, 0 0 0 2px #fff6df;\}/);
  assert.ok(sprint,'the running bars\' line');
  const lum=hex=>{ const c=[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; };
  const contrast=(a,b)=>(Math.max(lum(a),lum(b))+0.05)/(Math.min(lum(a),lum(b))+0.05);
  assert.ok(css.includes('.ag-leader.ag-sprint .ag-meter > i {background:#f2b02e;}'));
  assert.ok(contrast(sprint[1],'#f2b02e')>1.6 && contrast('#ffcf3f','#f2b02e')<1.4,'pale on the running bar: '+contrast(sprint[1],'#f2b02e').toFixed(2));
  // The line is still made before the marker (so the card's acorn stays under it) and toggled by quickOpen; a fallen row hides it.
  setupDom(t);
  const {rows,hud}=hudDom(), mk=(id,type,road)=>({id,type,hp:100,maxHp:100,road,stand:0,roar:0});
  hud.update({mode:'endless',phase:'wave',towers:[],bosses:[mk(1,'boar',0.95),mk(2,'owl',0.5)],enemies:[{id:1,wave:78},{id:2,wave:78}]},0);
  const bar=rows.find(r=>r.children[1].textContent==='멧돼지 대장').children[3], order=bar.children.map(n=>n.tag);
  assert.ok(order.indexOf('u')<order.indexOf('b')); assert.equal(bar.children.find(n=>n.className==='ag-notch ag-quick').hidden,false);
  assert.match(css,/\.ag-leader:is\(\.ag-fell,\.ag-leak\) :is\(\.ag-notch,\.ag-road-mark\) \{display:none;\}/);
});

// 3.6.0 겨울 황금 두꺼비 review: the catch's gold flash (luck.jackpot) animated the fever's own edge, which a fever holds at full opacity: during a fever
// (from wave 25 every leader's fall starts one, and the catch feeds one) the flash was a dip nobody saw. The 777 had the same and got its own layer;
// now every gold flash (the catch, a big prize, a star jackpot, a mega jackpot) has one, .ag-gold-flash, over the edge.
test('3.6.0 review: the gold flash of a toad\'s catch has its own layer over the fever\'s edge, so it shows during a fever; faint with reduced motion, none with flashes off', t => {
  setupDom(t);
  const rig=(reduced=false,noFlash=false)=>{
    const root=new Element('div'), gauge=child(root,'div','ag-fever'); child(gauge,'i'); child(gauge,'b'); child(gauge,'small');
    const edge=child(root,'div','ag-gold-edge'), glow=child(root,'div','ag-gold-flash'), seen={edge:[],glow:[]};
    if (noFlash) root.classList.add('ag-no-flash');
    edge.animate=frames=>{ seen.edge.push(frames); return {cancel() {}}; };
    glow.animate=(frames,options)=>{ seen.glow.push([frames[0].opacity,frames.at(-1).opacity,options.duration]); return {cancel() {}}; };
    return {hud:makeLuckHud(root,{matches:reduced}),edge,seen};
  };
  // A fever is lit (the edge at full opacity): the catch flashes the layer from 0.87 to nothing and leaves the lit edge alone.
  const lit=rig(); lit.hud.sync({t:10,gauge:0});
  assert.ok(lit.edge.classList.contains('active'));
  lit.hud.jackpot(); lit.hud.jackpot();
  assert.deepEqual(lit.seen,{edge:[],glow:[[0.87,0,450],[0.87,0,450]]});
  const calm=rig(true); calm.hud.jackpot(); assert.deepEqual(calm.seen.glow,[[0.28,0,450]],'reduced motion: faint');
  const dark=rig(false,true); dark.hud.jackpot(); assert.deepEqual(dark.seen,{edge:[],glow:[]},'flashes off: none');
  // The layer is the page's, just over the edge, and hidden with flashes off. Its rim at the peak shows plainly over a lit edge (over-compositing
  // the alphas), faintly with reduced motion, and the 777's own flash stays the brightest.
  const index=ui('index.js'), css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  assert.match(index,/<div class="ag-gold-edge" aria-hidden="true"><\/div>\n\s*<div class="ag-gold-flash" aria-hidden="true"><\/div>/);
  assert.match(css,/\.ag-no-flash :is\(\.ag-gold-edge,\.ag-gold-flash\) \{display:none;\}/);
  assert.match(css,/\.ag-gold-flash \{ position:absolute; inset:0; pointer-events:none; opacity:0;/);
  const rim=selector=>{ const body=css.slice(css.indexOf(selector+' {')); const stops=[...body.slice(0,body.indexOf('}')).matchAll(/#[0-9a-f]{6}([0-9a-f]{2})/g)];
    return Number.parseInt(stops.at(-1)[1],16)/255; };
  const over=(under,alpha)=>1-(1-under)*(1-alpha), edge=rim('.ag-gold-edge'), glow=rim('.ag-gold-flash');
  assert.ok(over(edge,0.87*glow)-edge>0.2,'a fever\'s rim brightens by '+(over(edge,0.87*glow)-edge).toFixed(3));
  assert.ok(over(edge,0.28*glow)-edge>0.05,'faintly with reduced motion');
  assert.ok(SHOW.edge*rim('.ag-slot-flash')>0.87*glow,'the 777 stays the brightest');
  // The catch calls it every time (and so do a big prize, a star jackpot and a mega jackpot).
  assert.match(index,/toadGone\(e\);luck\.jackpot\(\);enqueue\(title,desc,'toad','jackpot'/);
  assert.doesNotMatch(ui('luck.js'),/edge\.animate/,'nothing flashes the edge itself');
});

// ---- 3.7.0 숲의 한 해, the HUD's side (data/forest-year.js, ui/endless.js, ui/forecast.js): the calendar and the zone chip on the forecast, the
// zone's chips in the omen row, the band, the refund and festival lines, the load notice and the records' year ----
import { zoneChips, zoneBand, refundNotice, festivalNotice, yearNotice, yearNoticeDue, yearRecord, YEAR_NOTICE_KEY, ZONE_NOTICE, FESTIVAL_NOTICE } from '../src/ui/endless.js';
import { winterOmen, ZONE_TEXT } from '../src/data/forest-year.js';
import { OMENS } from '../src/data/omens.js';
const yearFixture=name=>JSON.parse(readFileSync(new URL('./_fixtures/'+name+'.json',import.meta.url),'utf8'));

test('3.7.0 the forecast chip: the calendar to the first zone, then the zone two waves ahead (the k24 countdown), the burrows\' news behind it',()=>{
  // The k24 countdown: the next wave is 24, one before 솔숲.
  const k24=createSim({save:yearFixture('endless-330-k24-countdown'),manualUpgrade:true}),s=k24.state,next=s.wave.next-FOREST_OFF;
  assert.equal(next,24);
  const chip=forestChip(s.wave.forestNext,forestPending(s,k24),next);
  assert.equal(chip.text,'숲 변화 · 1웨이브 뒤 · 솔숲');
  assert.equal(chip.detail,'1웨이브 뒤 솔숲 · 솔숲 길이 열려요');
  assert.ok(Array.from(chip.detail).length<=22,'the road\'s news is within the hint line\'s cut (wave-hints.js)');
  assert.equal(chip.zone,'pine');
  // Waves 1-22: the calendar, which leaves the hint line alone; 23 and 24: the zone; 25: 곧 while the change waits, then nothing.
  assert.deepEqual(forestChip(null,false,20),{text:'다음 숲까지 5웨이브',detail:'다음 숲까지 5웨이브',quiet:true});
  assert.equal(forestChip(null,false,1).text,'다음 숲까지 24웨이브');
  let c;createSim({seed:1,mode:'endless',practice:true},x=>{c=x;});
  const at=k=>forestChip(endlessPreview(c,1,k).forestNext,false,k)?.text ?? null;
  assert.deepEqual([22,23,24,25].map(at),['다음 숲까지 3웨이브','숲 변화 · 2웨이브 뒤 · 솔숲','숲 변화 · 1웨이브 뒤 · 솔숲',null]);
  assert.equal(forestChip(endlessPreview(c,1,25).forestNext,true,25).text,'숲 변화 · 곧 · 솔숲');
  // Winter (k121) and the second year's 솔숲 (k145); a wave between keeps 3.4.0's chip; off the endless forest (k null) as 3.4.0.
  assert.equal(at(119),'숲 변화 · 2웨이브 뒤 · 겨울숲');
  assert.equal(at(144),'숲 변화 · 1웨이브 뒤 · 솔숲');
  assert.equal(at(29),'숲 변화 · 2웨이브 뒤');
  assert.equal(forestChip(endlessPreview(c,1,23).forestNext,false).text,'숲 변화 · 2웨이브 뒤');
  const syllables=part=>(part.match(/[가-힣0-9]/g) ?? []).length;
  for(let k=1;k<=300;k++) {
    const chip=forestChip(endlessPreview(c,1,k).forestNext,true,k);
    if(!chip) continue;
    for(const part of chip.text.split('·')) assert.ok(syllables(part)<=16,k+': '+chip.text);
    assert.ok(Array.from(chip.text).length<=22,k+': '+chip.text+' fits the forecast\'s title line');
  }
  // The wiring: the chip is asked with the forecast's endless wave, and a quiet one leads no hint line.
  const index=ui('index.js');
  assert.match(index,/chip=forestChip\(ahead,pending,live\.mode==='endless' \? w\.next-K\.ENDLESS\.offset : null\);\n\s*forestLead=chip && !chip\.quiet \? chip\.detail : '';/);
});

test('3.7.0 the omen row in the endless forest: 송진 in 솔숲 (the k31 board), 겨울숲\'s omen of the epoch and the next one two waves ahead',()=>{
  const k31=createSim({save:yearFixture('endless-360-k31-marks'),manualUpgrade:true}),s=k31.state;
  assert.equal(s.endless.current,30);
  const {now,next}=zoneChips(s);
  assert.deepEqual(now,{id:'zone:pine',name:'송진',icon:'forest',line:'송진 자리에선 동물이 느려져요 · 그 위의 불은 두 배 오래 타요',head:'솔숲'});
  assert.equal(next,null);
  const state=(current,k)=>({mode:'endless',run:{seed:s.run.seed},endless:{current},wave:{next:FOREST_OFF+k}});
  // Before winter: nothing, then the first omen from two waves ahead (in the twist's place), then it rules, and the next one comes two waves ahead.
  assert.deepEqual(zoneChips(state(117,118)),{now:null,next:null});
  const first=winterOmen(s.run.seed,121),second=winterOmen(s.run.seed,127);
  assert.deepEqual([119,120,121].map(k=>zoneChips(state(k-1,k)).next?.in),[2,1,0]);
  assert.equal(zoneChips(state(119,120)).next.id,first);
  assert.equal(zoneChips(state(119,120)).next.head,'다음 징조');
  assert.deepEqual([zoneChips(state(121,122)).now.id,zoneChips(state(121,122)).now.head,zoneChips(state(121,122)).next],[first,'겨울 징조',null]);
  assert.deepEqual([zoneChips(state(124,125)).now.id,zoneChips(state(124,125)).next.id],[first,second]);
  assert.deepEqual(zoneChips(state(144,145)),{now:{...zoneChips(state(144,145)).now},next:null});
  assert.equal(zoneChips(state(145,146)).now.id,'zone:pine');
  assert.deepEqual(zoneChips(state(60,61)),{now:null,next:null},'an unbuilt zone shows nothing');
  assert.deepEqual(zoneChips({mode:'story',chapter:12}),{now:null,next:null});
  // The HUD uses them in the omen row (omenHud): the head names the chip, the story's twist toast is the story's alone.
  const index=ui('index.js');
  assert.match(index,/zone=live\.mode==='endless' \? zoneChips\(live\) : null/);
  assert.match(index,/showOmenChip\(omenChip,omen,omen\.head \?\? '겨울 징조'\)/);
  assert.match(index,/if\(!zone && phase===TWIST_NEXT\) enqueue\(twistTitle\(twist\)/);
  // A next omen alone (k119-120) takes the first chip, so the row's two-chip class still means two chips (arc.test's short landscape rule).
  assert.match(index,/first=zone \? zone\.now \?\? zone\.next : null,second=zone\?\.now \? zone\.next : null/);
});

test('3.7.0 the wheel\'s notices: the zone band, the refund line, the festival, the load notice once a device, the records\' year; short for a 360 px strip',()=>{
  assert.deepEqual(zoneBand({zone:'pine',year:1}),['솔숲에 들어왔어요!','송진에선 느려지고 불이 오래 타요']);
  assert.deepEqual(zoneBand({zone:'winter',year:1}),['겨울숲에 들어왔어요!','겨울 징조가 돌아왔어요']);
  // 3.9.0 꽃밭 is built: its band. 4.0.0 풍차 언덕 too.
  assert.deepEqual(zoneBand({zone:'flower',year:1}),['꽃밭에 들어왔어요!','꽃 앞에서 친구들이 줄을 서요']);
  assert.deepEqual(zoneBand({zone:'windmill',year:1}),['풍차 언덕에 들어왔어요!','굴이 자주 이사를 가요']);
  assert.deepEqual(refundNotice(),['숲이 바뀌기 전이에요','초소 셋까지 제값에 팔아요']);
  assert.deepEqual(festivalNotice({year:1}),['숲지기 1년 잔치!','황금 보급이에요 · 빛기둥으로 달려가요']);
  assert.deepEqual(festivalNotice({year:12}),['숲지기 12년 잔치!','황금 보급이에요 · 빛기둥으로 달려가요']);
  assert.deepEqual(yearNotice(),['끝없는 숲에 계절이 돌아요','지나온 숲의 선물을 받았어요']);
  assert.equal(YEAR_NOTICE_KEY,'acorn-guard-forest-year-notice');
  // A 360x740 strip: a title of at most 16 characters and a line of at most 30 keep a notice within three lines.
  for(const [title,line] of [zoneBand({zone:'pine'}),zoneBand({zone:'winter'}),zoneBand({zone:'windmill'}),refundNotice(),festivalNotice({year:99}),yearNotice()])
    assert.ok(title.length<=16 && line.length<=30,title+' / '+line);
  // The 송진 chip's tap says its rule as an omen chip's tap says an omen's (the same toast): no longer than the longest omen line.
  assert.ok(ZONE_TEXT.pine.rule.length<=Math.max(...Object.values(OMENS).map(o=>o.line.length)));
  // The load notice: a load whose next wave is past k48, an endless run, once (the key); never on a retry, a new run or the admin's board.
  const at=(k,reason='load',run={})=>yearNoticeDue({mode:'endless',run,endless:{current:k-1},wave:{next:FOREST_OFF+k}},reason);
  assert.deepEqual([at(48),at(49),at(130),at(130,'retry'),at(130,'load',{admin:true})],[false,true,true,false,false]);
  assert.equal(yearNoticeDue({mode:'story',wave:{next:100}},'load'),false);
  // The records: the best wave's year, and its zone when built.
  // 3.9.0 꽃밭 (k49-72 of a year) is built: its name too; 4.0.0 풍차 언덕 (k73-96) too.
  assert.deepEqual([yearRecord(0),yearRecord(24),yearRecord(25),yearRecord(60),yearRecord(80),yearRecord(130),yearRecord(150),yearRecord(300)],
    [null,null,'1년째 · 솔숲','1년째 · 꽃밭','1년째 · 풍차 언덕','1년째 · 겨울숲','2년째 · 솔숲','3년째 · 꽃밭']);
  // A run the record book never sees has no best to pass: the admin's board.
  assert.equal(storedBest({mode:'endless',run:{admin:true}},{fair:{endless:200}}),null);
  // The wiring.
  const index=ui('index.js'),screens=ui('screens.js');
  // 4.0.0 셋째 해: an overlapping zone's second band (overlapBand) right after its own.
  assert.match(index,/case 'zoneEnter':if\(live\.mode==='endless'\) \{const band=zoneBand\(e\),both=overlapBand\(e\);if\(band\) \{enqueue\(band\[0\],band\[1\],'forest','banner',ZONE_NOTICE\)/);
  assert.match(index,/if\(both\) enqueue\(both\[0\],both\[1\],'forest','banner',ZONE_NOTICE\);\}break;/);
  assert.match(index,/case 'festival':if\(live\.mode==='endless'\) \{const \[title,line\]=festivalNotice\(e\);notices\.drop\(crateNotice\);enqueue\(title,line,'crate','jackpot',FESTIVAL_NOTICE\)/);
  assert.match(index,/told\(gimmicksSaid,'zoneRefund:'\+live\.wave\.next\)\) \{const \[title,line\]=refundNotice\(\);enqueue\(title,line,'coin','toast',REFUND_NOTICE\);\}/);
  assert.match(index,/if\(yearNoticeDue\(live,e\.reason\) && !storedFlag\(YEAR_NOTICE_KEY\)\) \{storeFlag\(YEAR_NOTICE_KEY\);/);
  assert.match(screens,/row\('숲의 해',groups\.map\(\(\[,r\]\)=>yearRecord\(r\.endless\)\),year=>year\);/);
  assert.match(screens,/button\('끝없는 숲 130웨이브 판 열어 보기',board,'ag-admin-btn ag-admin-board'\)/);
  assert.match(screens,/open\('adminBoard','지금 판을 덮어요 · 괜찮아요\?'\);/);
  // A run in the slot: the safe 돌아가기 comes before the danger button (focus lands on it), and the opening tap cannot press 열어 보기 (doubleTap).
  assert.match(screens,/open\('adminBoard',[^\n]*\n\s*panel\.append\(el\('p','','웨이브 '\+endlessSave\(\)\.wave\+' 저장 기록이 사라져요\.'\),goButton\('돌아가기',preferences\),\n\s*button\('열어 보기',\(\)=>\{if\(performance\.now\(\)-opened>=doubleTap\) go\(\);\},'ag-danger-btn'\)\);focus\(\);/);
  assert.match(ui('../main.js'),/catch \{ ui\.toast\('연결되면 열 수 있어요'\); return; \}/);
  assert.ok(FESTIVAL_NOTICE.priority>ZONE_NOTICE.priority,'the festival outranks the band it comes with');
  // Every word of the wheel (the HUD's and the barn sign's canvas) is in the HUD font's subset.
  const full=woff2Chars('../public/jua.woff2'),hud=woff2Chars('../src/ui/jua-hud.woff2');
  const words=readFileSync(new URL('../src/data/forest-year.js',import.meta.url),'utf8');
  assert.deepEqual([...new Set(words)].filter(ch=>full.has(ch.codePointAt(0)) && !hud.has(ch.codePointAt(0))),[],'rebuild the subset: python3 scripts/subset-font.py');
});

// ---- 3.7.0 verify D3, D4: the gear's toast once a device, and the eagle's silent wind. The HUD's own lines (src/ui/index.js) run here on
// stand-ins, as above: a page load is a fresh copy of its gear helpers (their told set), and the device's storage is a stub that outlives it. ----
import { gearNotice } from '../src/ui/hero-looks.js';
test('3.7.0 the feather\'s toast shows at the first gain, once a device: not at a second gain or after a reload, and once a page load without storage',t=>{
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  const helpers=ui.match(/\nconst storedList=[\s\S]*?\nconst gearFirst=[\s\S]*?\n\};\n/)?.[0], line=ui.match(/\n      case 'gearGain':[^\n]*\n/)?.[0];
  assert.ok(helpers && line,'the gear helpers and the HUD\'s gearGain case');
  assert.match(helpers,/const GEAR_SEEN_KEY='acorn-guard-gear-seen-v1'/);
  const said=[];
  const load=()=>new Function('gearNotice','enqueue','haptic',helpers+'return e=>{switch(e.type){'+line+'}};')(gearNotice,(...a)=>said.push(a.slice(0,4)),()=>{});
  // The sim's own gains: a run loaded past k49 tells the gear on its first tick, again at every load.
  const save=yearFixture('endless-330-k100-start');
  // 3.9.0 꽃밭: the basket comes at k193 (data/gear.js), so a k100 run gains the feather (4.0.0: and the pinwheel, from k97); this test follows the
  // feather.
  const all=()=>{ const sim=createSim({save,manualUpgrade:true}); sim.drainEvents(); sim.step(DT); return sim.drainEvents().filter(e=>e.type==='gearGain'); };
  assert.deepEqual(all().map(e=>e.id),['feather','pinwheel']);
  const gains=()=>all().filter(e=>e.id==='feather');
  const first=gains();
  assert.deepEqual(first,[{type:'gearGain',id:'feather'}]);
  const data=new Map();
  globalThis.localStorage={getItem:k=>data.get(k) ?? null,setItem:(k,v)=>{data.set(k,String(v));},removeItem:k=>{data.delete(k);}};
  t.after(()=>{ delete globalThis.localStorage; });
  const toast=['깃털 어깨받이를 달았어요!','꿀 위를 나는 동물이 잠깐 떨어져요','evolve','evolve'];
  assert.deepEqual(gearNotice('feather'),toast.slice(0,2));
  let page=load();
  for(const e of first) page(e);
  assert.deepEqual(said,[toast],'the first gain');
  assert.deepEqual(JSON.parse(data.get('acorn-guard-gear-seen-v1')),['feather']);
  page({type:'gearGain',id:'feather'});
  assert.equal(said.length,1,'a second gain');
  page=load();
  for(const e of gains()) page(e);
  assert.equal(said.length,1,'a gain after a reload');
  // The list keeps other ids (M2's boots), and an unreadable value is written over.
  data.set('acorn-guard-gear-seen-v1','["boots"]');
  load()({type:'gearGain',id:'feather'});
  assert.equal(said.length,2);
  assert.deepEqual(JSON.parse(data.get('acorn-guard-gear-seen-v1')),['boots','feather']);
  data.set('acorn-guard-gear-seen-v1','{oops');
  load()({type:'gearGain',id:'feather'});
  assert.equal(said.length,3);
  assert.deepEqual(JSON.parse(data.get('acorn-guard-gear-seen-v1')),['feather']);
  // Storage blocked (every read and write throws): once a page load, never twice in one.
  globalThis.localStorage={getItem(){ throw Error('blocked'); },setItem(){ throw Error('blocked'); }};
  said.length=0;
  page=load();
  page({type:'gearGain',id:'feather'}); page({type:'gearGain',id:'feather'});
  assert.equal(said.length,1);
  load()({type:'gearGain',id:'feather'});
  assert.equal(said.length,2,'told again on a later load rather than never');
  // An id with no toast says nothing.
  load()({type:'gearGain',id:'nothing'});
  assert.equal(said.length,2);
});

// 3.8.0 봄숲 (M2-build §3.c.2): the boots' toast goes through the same seen-gear key; a load that brings more than one unseen gear in one batch
// (endless past k121: the feather and the boots on the same first tick) says one combined line in the single toasts' place.
import { gearBoth } from '../src/ui/hero-looks.js';
test('3.8.0 the boots\' toast shows once a device; a load bringing two unseen gears says one combined line, a second load nothing',async t=>{
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  const helpers=ui.match(/\nconst storedList=[\s\S]*?\nconst gearFirst=[\s\S]*?\n\};\n/)?.[0], line=ui.match(/\n      case 'gearGain':[^\n]*\n/)?.[0];
  assert.ok(helpers && line);
  const said=[];
  // The queue's drop over what is said and not yet shown (the toasts of one batch wait for a microtask before one shows: notices.js).
  const notices={drop(match){ for(let i=said.length-1;i>=0;i--) if(match({title:said[i][0]})) said.splice(i,1); }};
  const load=()=>{
    const one=new Function('gearNotice','gearBoth','enqueue','haptic','notices',helpers+'return e=>{switch(e.type){'+line+'}};')(gearNotice,gearBoth,(...a)=>said.push(a.slice(0,4)),()=>{},notices);
    return async batch=>{ for(const id of batch) one({type:'gearGain',id}); await new Promise(r=>setImmediate(r)); };
  };
  const data=new Map();
  globalThis.localStorage={getItem:k=>data.get(k) ?? null,setItem:(k,v)=>{data.set(k,String(v));},removeItem:k=>{data.delete(k);}};
  t.after(()=>{ delete globalThis.localStorage; });
  const boots=['물장화를 신었어요!','꿀 웅덩이에 든 친구가 젖어요','evolve','evolve'], both=['수비대장 장비','깃털 어깨받이, 물장화','evolve','evolve'];
  // A fresh device loads an endless run past k121: one line for both.
  await load()(['feather','boots']);
  assert.deepEqual(said,[both]);
  assert.deepEqual(JSON.parse(data.get('acorn-guard-gear-seen-v1')),['feather','boots']);
  // A second load toasts nothing.
  await load()(['feather','boots']);
  assert.equal(said.length,1);
  // The feather seen in 3.7.0, the boots new: the boots' own line.
  data.set('acorn-guard-gear-seen-v1','["feather"]');said.length=0;
  await load()(['feather','boots']);
  assert.deepEqual(said,[boots]);
  // 2부: the boots alone at the stage-4 clear, then not again on that page (the sim tells them once; a load tells them again: no toast).
  data.clear();said.length=0;
  const page=load();
  await page(['boots']);
  await page(['boots']);
  assert.deepEqual(said,[boots]);
  await load()(['boots']);
  assert.equal(said.length,1);
  // Two gears in two different batches are two lines.
  data.clear();said.length=0;
  const other=load();
  await other(['feather']);
  await other(['boots']);
  assert.deepEqual(said.map(n=>n[0]),['깃털 어깨받이를 달았어요!','물장화를 신었어요!']);
});

// 3.8.0 봄숲 (M2-build §3.c.2: '...pop onto his feet; then the toast'): at a live stage-4 clear the boots' toast waits in the queue until the share
// beat is done (its longest flight: the barn's, after the pickup's wait); other notices show meanwhile, and a load (no celebration) shows it at once.
test('3.8.0 the boots\' toast waits for the share beat inside the clear\'s celebration',()=>{
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8'),view=readFileSync(new URL('../src/view/index.js',import.meta.url),'utf8');
  const screensSrc=readFileSync(new URL('../src/ui/screens.js',import.meta.url),'utf8');
  const body=ui.match(/\n  const BOOTS_TOAST=[^\n]*\n  function noticeAllowed\(n\) \{[\s\S]*?\n  \}\n/)?.[0];
  assert.ok(body);
  assert.match(screensSrc,/get celebrating\(\)\{return celebrationLeft;\}/);
  const left=Number(ui.match(/BOOTS_TOAST_LEFT=([\d.]+)/)[1]),[,wait,flight]=view.match(/BOOTS_BEAT = Object\.freeze\(\{ wait: ([\d.]+), flight: ([\d.]+)/).map(Number);
  // The gear stage's celebration is 3.0 s (screens.js chapterClear); the beat ends at most wait + flight into it.
  assert.match(screensSrc,/\?\.gear \? 3 : 1\.2/);
  assert.ok(3-left>=wait+flight-1e-9,`the toast at ${3-left} s, the beat done by ${wait+flight} s`);
  const screens={celebrating:0,blocked:()=>true,screen:'celebration'};
  const allowed=new Function('gearNotice','boss','slot','screens','v6Of','state',body+'return noticeAllowed;')(gearNotice,{hidden:true},{holds:()=>false},screens,()=>null,()=>({}));
  const boots={title:'물장화를 신었어요!',kind:'evolve',overModal:true},level={title:'대장 Lv.9',kind:'evolve',overModal:true};
  for(const [celebrating,shows] of [[3,false],[1.2,false],[0.61,false],[0.6,true],[0,true]]) {
    screens.celebrating=celebrating;
    assert.equal(allowed(boots),shows,'celebration left '+celebrating);
    assert.equal(allowed(level),true);
  }
});

test('3.7.0 the eagle\'s wind is silent: no haptic for its bossAbility, every other ability keeps it',()=>{
  const ui=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  assert.match(ui,/\n      case 'bossAbility': \{[\s\S]*?\n        if\(e\.ability!=='wind'\) haptic\(38\);\n        break;\n      \}/);
  assert.equal((ui.match(/haptic\(38\)/g) ?? []).length,1);
});

// ---- 3.7.0 review: the HUD's new lines, run on stand-ins from src/ui/index.js's own source as above ----
import { ENEMIES as SPECIES, tierName as speciesName } from '../src/data/enemies.js';
import { VISITORS as VISIT_ROWS } from '../src/data/visitors.js';
import { EAGLE_WIND } from '../src/data/text.js';
const hudSource=()=>readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');

test('3.7.0 review: the swallow\'s first sighting is a guest\'s ("새 친구! 제비" over the rest of its line, the guest\'s rank); others keep the plain intro',()=>{
  const fn=hudSource().match(/\n  function enemyNotice\(id,who\) \{[\s\S]*?\n  \}\n/)?.[0];
  assert.ok(fn,'enemyNotice in the HUD');
  const said=[];
  const notice=new Function('ENEMY_INTRO','ENEMIES','VISITORS','GUEST_INTRO_NOTICE','tierName','eliteIntro','nameOf','state','enqueue','v6Of',fn+'return enemyNotice;')(
    ENEMY_INTRO,SPECIES,VISIT_ROWS,GUEST_INTRO_NOTICE,speciesName,()=>'',id=>SPECIES[id] ? speciesName(id,8) : '',()=>({chapter:8}),(...a)=>said.push(a),()=>null);
  notice('swallow');
  assert.deepEqual(said,[['새 친구! 제비','빠르게 날다가 5초마다 내려와요 · 내려올 땐 대포도 덫도 닿아요.','swallow','intro',GUEST_INTRO_NOTICE]]);
  const syllables=part=>(part.match(/[가-힣0-9]/g) ?? []).length;
  for(const part of said[0][1].split('·')) assert.ok(syllables(part)<=16,part);
  said.length=0;
  notice('crow');
  assert.equal(said.length,1);
  assert.equal(said[0][4],undefined,'a plain intro keeps its rank');
  assert.ok(!said[0][0].startsWith('새 친구!'));
});

test('3.7.0 review: a paid bar break buzzes and the first of a run says what it gave; a later one only buzzes, an unpaid one is quiet',()=>{
  const line=hudSource().match(/\n      case 'phaseBreak':[^\n]*\n/)?.[0];
  assert.ok(line,'the HUD\'s phaseBreak case');
  const said=[],buzz=[],surprisesSaid=new Set(),told=(set,key)=>!set.has(key) && !!set.add(key);
  const live={mode:'endless'};
  const page=new Function('live','haptic','told','surprisesSaid','enqueue','return e=>{switch(e.type){'+line+'}};')(live,ms=>buzz.push(ms),told,surprisesSaid,(...a)=>said.push(a));
  page({type:'phaseBreak',id:7,enemy:'bear',phase:1,pay:false});
  assert.deepEqual([buzz,said],[[],[]],'an unpaid break');
  page({type:'phaseBreak',id:7,enemy:'bear',phase:1,pay:true});
  assert.deepEqual(buzz,[25]);
  assert.deepEqual(said,[['대장 막대가 깨졌어요!','도토리 비가 와요 · 멈춘 초소도 깨어나요','bear','boss',{duration:2800,ttl:6000}]]);
  assert.ok(said[0][0].length<=16 && said[0][1].length<=30);
  page({type:'phaseBreak',id:7,enemy:'bear',phase:2,pay:true});
  assert.deepEqual([buzz,said.length],[[25,25],1],'a second paid break buzzes and says nothing');
  page({type:'phaseBreak',id:8,enemy:'eagle',phase:1,pay:false});
  assert.deepEqual([buzz.length,said.length],[2,1]);
  live.mode='story';
  page({type:'phaseBreak',id:9,enemy:'bear',phase:1,pay:true});
  assert.deepEqual([buzz.length,said.length],[2,1],'off the endless forest');
});

test('3.7.0 review: the eagle\'s first gust in a fight says its rule (silent, and not a BOSS_PHASE row), short for a 360 px strip',()=>{
  const [title,line]=EAGLE_WIND(SPECIES.eagle.ability);
  assert.deepEqual([title,line],['독수리 대장이 바람을 불러요!','뒤의 동물이 '+SPECIES.eagle.ability.wind.time+'초 빨라져요 · 홀씨 그물로 떨어뜨려요']);
  assert.ok(title.length<=16 && line.length<=30,title+' / '+line);
  const syllables=part=>(part.match(/[가-힣0-9]/g) ?? []).length;
  for(const part of [title,...line.split('·')]) assert.ok(syllables(part)<=16,part);
  assert.match(hudSource(),/\} else if\(e\.ability==='wind' && firstTime\(e\.id,'wind'\)\) \{\n[^\n]*\n\s*bossToast\(\.\.\.EAGLE_WIND\(ENEMIES\.eagle\.ability\),id\);\n\s*\} else if\(BOSS_PHASE\[e\.ability\]/);
});

test('3.7.0 review: 겨울숲\'s next omen chip says when it comes (2웨이브 뒤, 1웨이브 뒤, 곧) and is drawn apart; the ruling one is not',()=>{
  const fn=hudSource().match(/\n  function showOmenChip\(node,omen,head\) \{[\s\S]*?\n  \}\n/)?.[0];
  assert.ok(fn,'showOmenChip in the HUD');
  const show=new Function('art','el','flag','visible','enqueue',fn+'return showOmenChip;')(icon=>({icon}),(tag,cls,text)=>({tag,cls,text}),
    (node,cls,on)=>{ node.flags[cls]=on; },()=>{},()=>{});
  const chip=()=>({children:[],flags:{},replaceChildren(...c) { this.children=c; },append(...c) { this.children.push(...c); },setAttribute() {}});
  const state=(current,k)=>({mode:'endless',run:{seed:1},endless:{current},wave:{next:FOREST_OFF+k}});
  const label=(current,k)=>{ const node=chip(),{next}=zoneChips(state(current,k)); show(node,next,next.head); return [node.children.find(c=>c.cls==='ag-omen-in')?.text,node.flags['ag-omen-next']]; };
  assert.deepEqual([label(118,119),label(119,120),label(120,121)],[['2웨이브 뒤',true],['1웨이브 뒤',true],['곧',true]]);
  const node=chip(),{now}=zoneChips(state(121,122));
  show(node,now,now.head);
  assert.deepEqual([node.children.length,node.flags['ag-omen-next']],[2,false],'the omen that rules now: its icon and name');
  // The row asks again as the count moves: the chip's key holds it.
  assert.match(hudSource(),/chipKey=o=>o \? o\.head\+':'\+o\.id\+\(o\.in!=null \? ':'\+o\.in : ''\) : ''/);
});

// 6.0.0 the HUD of a new run (docs/V6.md 8): the quarters on a leader's bar and its shine while it is dazed, and the loss screen.
import { V6 } from '../src/data/v6/index.js';
import { createSim as newSim } from '../src/sim/index.js';
import { staggerLines } from '../src/ui/boss-hud.js';
import { LEADER6, LOSS_TEXT } from '../src/data/text.js';

test('6.0.0 a new run\'s leader bar is marked at the quarters and shines while it is dazed; an old run\'s and the endless forest\'s are not', t => {
  setupDom(t);
  const fight=run=>{
    const dom=hudDom(),s={mode:run.mode ?? 'story',run,t:10,phase:'wave',towers:[],bosses:[{id:1,type:'boar',hp:90,maxHp:100,road:.5,stand:0,roar:0}]};
    dom.hud.update(s,.12);
    return {...dom,s,quarters:()=>dom.track.children.filter(n=>n.className.includes('ag-quarter')).map(n=>n.style.left)};
  };
  const now=fight({v6:true});
  assert.deepEqual(now.quarters().sort(),['25%','50%','75%']);
  assert.equal(now.pill.classList.contains('ag-dazed'),false);
  now.hud.daze(1,12.5);now.hud.update(now.s,.12);
  assert.ok(now.pill.classList.contains('ag-dazed'));assert.equal(now.name.textContent,LEADER6.dazed);
  assert.equal(now.hud.left(1),.9);assert.equal(now.hud.left(99),null);
  now.s.t=12.6;now.hud.update(now.s,.12);
  assert.equal(now.pill.classList.contains('ag-dazed'),false);assert.equal(now.name.textContent,'멧돼지 대장');
  assert.deepEqual(fight({}).quarters(),[]);assert.deepEqual(fight({v6:true,mode:'endless'}).quarters(),[]);
  assert.deepEqual([...staggerLines({mode:'story',run:{v6:true}})].sort(),[...(V6.stagger===undefined ? [.25,.5,.75] : V6.stagger?.lines ?? [])].sort());
});

test('6.0.0 the loss screen of a new run puts what took the most of the barn first, with a leader\'s own reason; an old run keeps its list by heads', t => {
  setupDom(t);
  const lose=sim=>{
    const {screens,overlay}=screensFor(sim),s=sim.state;
    for(let i=0;i<30;i++) screens.recordLeak('weasel',.5);
    screens.recordLeak('ant',.5);screens.recordLeak('boar',69.2,.83);
    s.money=100;s.phase='lost';screens.recordLoss('barn');screens.sync(s);
    const rows=[];(function walk(n){if(n.className==='ag-loss-row') rows.push(n.children.slice(1).map(c=>c.textContent).join(' | ').replaceAll('\u00a0',' '));n.children?.forEach(walk);})(overlay);
    return {rows,tip:overlay.find(n=>n.className==='ag-loss-tip')?.textContent.replaceAll('\u00a0',' ')};
  };
  const now=lose(newSim({seed:5}));
  assert.equal(now.rows[0],'멧돼지 대장 · 곳간 −69 | '+LOSS_TEXT.leader(83));
  assert.match(now.rows[1],/^족제비 30마리 · 곳간 −15 \| /);assert.match(now.rows[2],/^개미 1마리 · 곳간 −1 \| /);
  assert.equal(now.tip,LOSS_TEXT.few(0));
  const old=lose(createSim({seed:5}));
  assert.match(old.rows[0],/^족제비 · 30마리/);assert.equal(old.tip,undefined);
});

test('6.0.0 a leader\'s bite in the clear\'s own moment is seen first: the banner waits for the hold, and without one it comes at once', t => {
  setupDom(t);
  const sim=newSim({seed:5}),{screens}=screensFor(sim),s=sim.state;
  sim.cmd({type:'skipIntro'});s.phase='chapterClear';
  screens.sync(s);
  screens.chapterClear({chapter:1,time:1,stats:s.stats.chapterStats},1.5);
  for(let i=0;i<14;i++) {screens.sync(s,.1);assert.notEqual(screens.screen,'celebration');}
  screens.sync(s,.2);assert.equal(screens.screen,'celebration');
  screens.reset();screens.chapterClear({chapter:1,time:1,stats:s.stats.chapterStats});screens.sync(s,.05);
  assert.equal(screens.screen,'celebration');
});
