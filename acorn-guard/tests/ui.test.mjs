import { runRecord, recordLink, loadSettings, saveSetting, paceOf, PACES, checkAdminPassword } from '../src/ui/share.js';
import { stageNotices } from '../src/ui/wave-hints.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { emitSnow } from '../src/view/weather.js';
import { Feel, FEEL } from '../src/view/feel.js';
import { createScore } from '../src/audio/music.js';
import { hz } from '../src/audio/synth.js';
import { Numbers } from '../src/view/numbers.js';
import { createSim } from '../src/sim/index.js';
import { TOWERS, TOWER_ORDER } from '../src/data/towers.js';
import { SYNERGIES } from '../src/data/synergies.js';
import { makeTray, TARGETS, mirrorAdvice } from '../src/ui/tray.js';
import { recommendedBuild, strongLine } from '../src/ui/counters.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { DT, FEVER, SLOT } from '../src/data/constants.js';
import { LEADER_RULES } from '../src/data/text.js';
import { readFileSync } from 'node:fs';
import { PERKS } from '../src/data/perks.js';
import { WAVES } from '../src/data/waves.js';
import { group, terminalForest } from '../src/sim/_fixtures/forest.js';
import { briefCounter, chapterBrief, siteLine } from '../src/ui/briefing.js';
import { towerWarning, makeBossHud, phaseLines } from '../src/ui/boss-hud.js';
import { feverFill, feverNotice, makeLuckHud, makeSlot, makeBuffChips, slotArt, slotBadge, slotCaption, slotDetail, prizeLine, chipTip, STOPS, HOLD } from '../src/ui/luck.js';
import { perkCopy } from '../src/ui/perk-effects.js';
import { makeScreens, stageProgress } from '../src/ui/screens.js';
import { wayRow, forecastLoad, roadsFit, loadClass, FOLD_LOADS, FOLD_REACH } from '../src/ui/forecast.js';
import { firstGlobal, waveCount, preview as wavePreview } from '../src/sim/waves.js';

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
    const chapter=stage.id, early=chapter<5, grown=Math.min(4,Math.max(0,chapter-4));
    const levelLines={9:'굴이 3단계가 되었어요: 마지막 웨이브에 왕관 쓴 굴지기가 나와요.',13:'굴이 4단계가 되었어요: 호위가 한 마리씩 더 나오고 굴지기가 갑옷을 입어요.',
      17:'굴이 5단계가 되었어요: 웨이브마다 굴지기가 나오고 호위가 빨라져요.'};
    const line=early ? '' : chapter>8 ? levelLines[chapter] ?? '' : sides[chapter-5]+' 굴이 커졌어요! 양쪽 구멍에서 땅과 하늘 동물이 더 몰려와요.';
    const brief=chapterBrief(chapter);
    assert.equal(brief.growthLine,line);
    for(const [j,wave] of WAVES[chapter-1].entries()) {
      assert.equal(wave.groups.some(g=>g.enemy==='glider'),!early);
      const escorts=wave.groups.filter(g=>g.escort && !g.guard);
      assert.equal(escorts.length,2*Math.min(4,grown));
      for (const path of 'NEWS'.slice(0,Math.min(4,grown))) {
        assert.deepEqual(escorts.filter(g=>g.path===path).map(g=>g.escort),['ground','air']);
      }
      // The crowned guards of the later levels: one a mouth on the finale (levels 3 and 4), on every wave but the first (level 5).
      const guards=wave.groups.filter(g=>g.guard);
      assert.equal(guards.length,chapter>=17 ? (j ? 4 : 0) : chapter>=9 && j===5 ? 4 : 0,'guards in stage '+chapter+' wave '+(j+1));
    }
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
  assert.match(line,/8% 빨라져요/); assert.match(line,/30% 아래/); assert.match(line,/2\.2배/);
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

test('the next stage opens its briefing and its confirm button releases the build phase', t => {
  setupDom(t);
  const sim=createSim({holdIntro:true}),s=sim.state;
  s.phase='chapterClear';
  const {screens,overlay}=screensFor(sim);
  assert.equal(overlay.querySelector('.ag-heading').textContent,'스테이지 1 클리어!');
  overlay.querySelector('.ag-primary').click();
  screens.sync(s);
  assert.equal(s.chapter,2);assert.equal(screens.screen,'intro');
  overlay.querySelector('.ag-primary').click();
  assert.equal(screens.blocked(),false);assert.equal(s.phase,'build');
  const start={x:s.hero.x,z:s.hero.z};
  sim.setMove(1,0);sim.step(DT);
  assert.ok(Math.hypot(s.hero.x-start.x,s.hero.z-start.z)>0);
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
  const banner=new Element('div'),pill=new Element('div');
  child(banner,'span');child(banner,'b');child(banner,'em');child(banner,'i');child(banner,'strong','ag-boss-rule');child(banner,'small','ag-boss-roar');
  child(pill,'small');child(pill,'i');
  const bosses=makeBossHud(banner,pill);
  const live={phase:'wave',towers:[{id:3}],bosses:[{id:1,type:'moleking',hp:10,maxHp:10,burial:{towerIds:[3],remaining:2}}]};
  for(let elapsed=0;elapsed<FEVER.duration/2;elapsed+=0.25) {
    if(elapsed===1.25) {live.bosses[0].burial=null;bosses.start(1);}
    bosses.update(live,0.25);
    const seconds=FEVER.duration-2*elapsed;
    hud.sync({t:seconds,gauge:0});
    assert.equal(banner.hidden,false);
    assert.equal(title.textContent,'피버 '+Math.ceil(seconds)+'초');
    assert.equal(explanation.textContent,bonus);
    assert.ok(gauge.getAttribute('aria-valuetext').includes(bonus));
  }
});

test('the boss banner stays visible while a card holds the field and tracks the marked tower', t => {
  setupDom(t);
  const banner=new Element('div'),pill=new Element('div');
  child(banner,'span');const title=child(banner,'b');child(banner,'em');child(banner,'i');
  const rule=child(banner,'strong','ag-boss-rule');child(banner,'small','ag-boss-roar');child(pill,'small');child(pill,'i');
  const hud=makeBossHud(banner,pill);
  const mole={type:'moleking',hp:10,maxHp:10,burial:{towerIds:[3],remaining:1.2}};
  const s={phase:'perk',towers:[{id:3}],bosses:[{type:'bear',hp:20,maxHp:20},mole]};
  hud.start();hud.update(s,0);
  assert.equal(banner.hidden,false);assert.equal(pill.hidden,true);
  assert.equal(title.textContent,'두더지 왕');assert.match(rule.textContent,/2초/);
  // v3.1.2: the banner and its rule wear the colour of what the boss does (the mole king buries: earth brown).
  assert.equal(banner.style['--boss-color'],'#b8814a');assert.match(rule.textContent,/흙갈색 초소 곁으로/);
  hud.update(s,0);
  assert.equal(banner.hidden,false);
  s.phase='wave';mole.burial=null;hud.update(s,2.1);
  assert.equal(banner.hidden,true);assert.equal(pill.hidden,false);
  const stun={x:0,z:0,r:6,remaining:1.5};
  s.bosses[0].stunWarnings=[stun];
  hud.update(s,0);
  assert.equal(banner.hidden,false);assert.match(rule.textContent,/초소가 멈춰요.*2초/);
  assert.equal(banner.style['--boss-color'],'#ff5c5c');assert.match(rule.textContent,/빨간 원 안의 초소가 멈춰요/);
  assert.equal(towerWarning(s.bosses,{x:6,z:0}),stun);
  assert.equal(towerWarning(s.bosses,{x:6.01,z:0}),null);
  hud.reset();assert.equal(pill.hidden,true);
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
  const banner=new Element('div'),pill=new Element('div');
  child(banner,'span');child(banner,'b');child(banner,'em');const bannerTrack=child(banner,'span','ag-meter');child(bannerTrack,'i');
  child(banner,'strong','ag-boss-rule');const roar=child(banner,'small','ag-boss-roar');
  const name=child(pill,'small'),track=child(pill,'span','ag-meter');child(track,'i');
  const hud=makeBossHud(banner,pill);
  const kind={id:1,type:'kingbeetle',hp:20,maxHp:40,road:0.4,stand:0,standT:0,roar:12};
  const owl={id:2,type:'owl',hp:9,maxHp:10,road:0.9,stand:0,standT:0,roar:0};
  const s={phase:'wave',towers:[],bosses:[kind,owl]};
  hud.update(s,0);
  const notches=bar=>bar.children.filter(n=>n.tag==='u').map(n=>n.style.left+' '+n.className.split(' ')[1]);
  assert.deepEqual(notches(track),['25% shell','30% stand','50% shell','75% shell']);
  assert.deepEqual(notches(bannerTrack),notches(track));
  const mark=bar=>bar.children.find(n=>n.tag==='b').style.left;
  assert.equal(mark(track),'40%'); kind.road=0.255; hud.update(s,0); assert.equal(mark(track),'26%');
  assert.equal(name.textContent,'대왕 풍뎅이 ×2'); assert.equal(roar.hidden,false); assert.equal(roar.textContent,'함성: 같은 무리가 빨라요');
  assert.ok(!pill.classList.contains('ag-sprint'));
  // the owl braces and runs: the bar follows it, with the lines of the owl and its state in place of the count
  owl.stand=1; hud.update(s,0);
  assert.equal(name.textContent,'수리부엉이 준비!'); assert.ok(pill.classList.contains('ag-sprint')); assert.deepEqual(notches(track),['30% stand','50% phase']);
  assert.equal(roar.hidden,true,'no animal of its wave is roared');
  owl.stand=2; hud.update(s,0); assert.equal(name.textContent,'수리부엉이 질주!');
  owl.stand=0; hud.update(s,0); assert.equal(name.textContent,'대왕 풍뎅이 ×2'); assert.ok(!pill.classList.contains('ag-sprint'));
  assert.match(pill.title,/함성/);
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
  assert.deepEqual(range.at(-1),[s.hero.padPlotId,advised.range]);
  const mirror=choices.find(o=>o.family==='mirror'), option=cards[choices.indexOf(mirror)];
  assert.equal(mirror.heatTime,TOWERS.mirror.levels[0].beam.rampTime);
  assert.equal(option.querySelector('.ag-role').textContent,mirrorAdvice(mirror.heatTime));
  const minute=rate=>(rate*60).toLocaleString('ko-KR',{maximumFractionDigits:0});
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
  const banner=new Element('div'),pill=new Element('div');
  child(banner,'span');const title=child(banner,'b');child(banner,'em');child(banner,'i');
  child(banner,'strong','ag-boss-rule');child(banner,'small','ag-boss-roar');child(pill,'small');child(pill,'i');
  const hud=makeBossHud(banner,pill);
  hud.start(8);
  hud.update({bosses:[{id:7,type:'bear',maxHp:90,hp:80},{id:8,type:'moleking',maxHp:20,hp:10}],towers:[],phase:'wave'},0);
  assert.equal(title.textContent,'두더지 왕');
});
test('a duplicate keyboard activation stays on the briefing and a deliberate tap starts it',t=>{
  setupDom(t);const sim=createSim({holdIntro:true}),s=sim.state;s.phase='chapterClear';
  const {screens,overlay}=screensFor(sim);
  function press(detail) {const e=new Event('click');Object.assign(e,{detail,clientX:60,clientY:40});overlay.querySelector('.ag-primary').dispatchEvent(e);}
  press(0);screens.sync(s);press(0);assert.equal(s.phase,'chapterIntro');
  press(1);assert.equal(s.phase,'build');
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
function slotRig(t,{reduced=false,covered=()=>false,totals=()=>({dmg:0.15})}={}) {
  setupDom(t);
  const log=[], mq={matches:reduced};
  const slot=makeSlot({reduced:mq,covered:()=>covered(),totals,onSpin:()=>log.push('spin'),onLand:r=>log.push('land:'+r.id)});
  return {slot,log,mq,node:slot.node};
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
    ult:['폭격 충전',{kind:'ult',amount:1}],skills:['대장 기술 모두 준비',{kind:'skills',amount:1}],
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
  assert.equal(root.hidden,true); assert.deepEqual(Object.keys(rows),['dmg','rate','range','cheap']);
  chips.sync({dmg:0,rate:0,range:0,cheap:0});
  assert.equal(root.hidden,true);
  chips.sync({dmg:0.15,rate:0,range:1.5,cheap:2});
  assert.equal(root.hidden,false);
  assert.deepEqual(Object.entries(rows).map(([key,c])=>[key,c.hidden]),[['dmg',false],['rate',true],['range',false],['cheap',false]]);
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

test('the slot never joins the notice queue: a crate roll goes straight to its own queue, with no way to be cut',()=>{
  const source=readFileSync(new URL('../src/ui/index.js',import.meta.url),'utf8');
  assert.match(source,/case 'crateRoll':slot\.push\(e\)/);
  assert.ok(!/kind:\s*'reel'|'reel'/.test(source));
  assert.ok(!/roll=null/.test(source) && !/n\.roll/.test(source),'notices carry no roll');
  // A slot is also never started over a covered field: the same cover test as the star roulette (one covered() for both).
  assert.match(source,/const covered=\(\)=>game\.inert \|\| game\.hidden \|\| document\.hidden/);
  assert.match(source,/makeSlot\(\{reduced,covered,/);
  assert.match(source,/makeStarReels\(\{reduced,covered,/);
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
  for (const id of [701,702]) ns.add(id,123,1,1,2,'normal');
  ns.draw();
  const same=ns.pool.filter(n=>n.active && n.text==='123');
  assert.equal(same.length,2,'two animals each show their own 123');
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
});

test('the pace setting needs admin mode and turning admin off puts it back to 1×, on this device',t=>{
  const data=storage(t), settings=loadSettings();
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

test('the tower guide names every family with its roles, both branches, the unlock stage and the synergy table',t=>{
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
    const locked=!s.unlocked.includes(family);
    assert.equal(entry.classList.contains('locked'),locked,family);
    assert.equal(text.includes(f.unlockChapter+'스테이지에 열려요'),locked,family);
  }
  assert.ok(entries.some(n=>n.classList.contains('locked')) && entries.some(n=>n.classList.contains('ag-tower-entry') && !n.classList.contains('locked')));
  const pairs=entries.filter(n=>n.classList.contains('ag-synergy'));
  assert.equal(pairs.length,SYNERGIES.length);
  SYNERGIES.forEach((syn,i)=>{assert.ok(words(pairs[i]).includes(syn.name));assert.ok(words(pairs[i]).includes(syn.text));});
  assert.ok(SYNERGIES.some(syn=>/감전/.test(syn.name)) && words(pairs.at(-1)).length>0);
  // A synergy waits for the tower it needs: the shock pair needs the mushroom.
  const shock=pairs[SYNERGIES.findIndex(syn=>syn.id==='shock')];
  assert.equal(shock.classList.contains('locked'),!s.unlocked.includes('shroom') || !s.unlocked.includes('fountain'));
  s.unlocked=[...TOWER_ORDER];
  screens.setPaused(false);screens.setPaused(true);screens.towerGuide('run');
  assert.ok(!overlay.find(n=>n.classList.contains('locked')),'a fully unlocked run dims nothing');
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
  // The pause menu's own 안내서 carries the same book under the new name.
  buttonNamed(run.overlay,'하는 법 · 상성표 · 도감').click();
  buttonNamed(run.overlay,'초소 설명').click();
  assert.ok(run.overlay.find(n=>n.classList.contains('ag-synergy')));
  assert.equal(run.screens.screen,'guide');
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

// 3.1.9: a short landscape screen keeps the forecast panel to the size it had; roads that do not fit one line show as a brief per road.
test('the forecast load tells which waves list their animals on one line of a short landscape screen, and the rest show a brief',()=>{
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
  const loads=stage=>{
    const out=[];
    for(const seed of [1,2,3]) {
      let k;createSim({seed,practice:true},x=>{k=x;});
      k.s.chapter=stage;
      const first=firstGlobal(k),total=waveCount(k);
      for(let local=0;local<total;local++) {
        k.s.wave={latest:first+local-1,next:first+local,nextMod:undefined,nextChampions:undefined,preview:[],total,running:[]};
        wavePreview(k);
        out.push(forecastLoad(k.s.wave.preview));
      }
    }
    return out;
  };
  for(const stage of [1,2]) assert.ok(loads(stage).every(n=>roadsFit(n,424)),'stage '+stage+' keeps its roads on a 740 px screen');
  for(const stage of [9,12,15,18,20]) assert.ok(loads(stage).every(n=>!roadsFit(n,5000)),'stage '+stage+' shows its roads as a brief on every landscape width');
});

// 3.1.9: the brief of a road (its sign, crowns, affix badges, wanted ring and armoured total) is short enough that even the densest real
// wave's four roads take about two lines of the narrowest short landscape panel (a 667 px phone leaves 225 px beside the call card).
test('a road brief is short: no real road needs more than 150 px of it and no real wave more than 420 px',t=>{
  setupDom(t);
  const px=row=>{
    const marks=Math.min(9,row.champions|0)+(row.affixes?.length ?? 0)+(row.wanted?1:0);
    const armour=row.enemies.reduce((n,id)=>n+(row.plated?.[id] ?? 0),0);
    return 30+marks*17+(armour?42:0);
  };
  let road=0,wave=0,armoured=0;
  for(let stage=1;stage<=20;stage++) for(const seed of [1,2,3]) {
    let k;createSim({seed,practice:true},x=>{k=x;});
    k.s.chapter=stage;
    const first=firstGlobal(k),total=waveCount(k);
    for(let local=0;local<total;local++) {
      k.s.wave={latest:first+local-1,next:first+local,nextMod:undefined,nextChampions:undefined,preview:[],total,running:[]};
      wavePreview(k);
      const rows=k.s.wave.preview;
      road=Math.max(road,...rows.map(px));
      wave=Math.max(wave,rows.reduce((n,r)=>n+px(r)+3,0));
      for(const r of rows) {
        // The brief's total is the sum of the tags the full list shows, and a road with armour shows it.
        const {way}=wayRow(r,stage);
        const total=r.enemies.reduce((n,id)=>n+(r.plated?.[id] ?? 0),0),tag=way.querySelector('.ag-way-armor');
        assert.equal(tag?.textContent ?? null,total?'갑옷 '+total:null,'stage '+stage+' seed '+seed+' wave '+local+' road '+r.pathId);
        armoured+=total?1:0;
      }
    }
  }
  assert.ok(road<=150,'longest road brief: '+road);
  assert.ok(wave<=420,'longest wave brief: '+wave);
  assert.ok(armoured>0,'the real waves do bring armoured roads');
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
