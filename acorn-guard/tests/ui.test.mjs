import { runRecord, recordLink } from '../src/ui/share.js';
import { stageNotices } from '../src/ui/wave-hints.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { emitSnow } from '../src/view/weather.js';
import { Feel, FEEL } from '../src/view/feel.js';
import { createScore } from '../src/audio/music.js';
import { hz } from '../src/audio/synth.js';
import { Numbers } from '../src/view/numbers.js';
import { createSim } from '../src/sim/index.js';
import { TOWERS } from '../src/data/towers.js';
import { makeTray, TARGETS, mirrorAdvice } from '../src/ui/tray.js';
import { recommendedBuild, strongLine } from '../src/ui/counters.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { DT, FEVER, SLOT } from '../src/data/constants.js';
import { readFileSync } from 'node:fs';
import { PERKS } from '../src/data/perks.js';
import { WAVES } from '../src/data/waves.js';
import { group, terminalForest } from '../src/sim/_fixtures/forest.js';
import { briefCounter, chapterBrief } from '../src/ui/briefing.js';
import { towerWarning, makeBossHud } from '../src/ui/boss-hud.js';
import { feverFill, feverNotice, makeLuckHud, makeSlot, makeBuffChips, slotArt, slotBadge, slotCaption, slotDetail, prizeLine, chipTip, STOPS, HOLD } from '../src/ui/luck.js';
import { perkCopy } from '../src/ui/perk-effects.js';
import { makeScreens, stageProgress } from '../src/ui/screens.js';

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
    this.style={setProperty() {}};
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
    const chapter=stage.id, early=chapter<5;
    const line=early ? '' : sides[chapter-5]+' 굴이 커졌어요! 양쪽 구멍에서 땅과 하늘 동물이 더 몰려와요.';
    const brief=chapterBrief(chapter);
    assert.equal(brief.growthLine,line);
    for(const wave of WAVES[chapter-1]) {
      assert.equal(wave.groups.some(g=>g.enemy==='glider'),!early);
      const escorts=wave.groups.filter(g=>g.escort);
      assert.equal(escorts.length,2*Math.max(0,chapter-4));
      for (const path of 'NEWS'.slice(0,Math.max(0,chapter-4))) {
        assert.deepEqual(escorts.filter(g=>g.path===path).map(g=>g.escort),['ground','air']);
      }
    }
    if(early) continue;
    Object.assign(sim.state,{chapter,phase:'chapterIntro',unlocked:CHAPTERS.slice(0,chapter).flatMap(ch=>ch.unlock)});
    const {overlay}=screensFor(sim);
    assert.ok(overlay.find(n=>n.children.includes(line)));
    const glider=brief.animals.find(a=>a.id==='glider');
    assert.equal(glider.isNew,chapter===5);
    if(chapter===5) assert.match(briefCounter(brief,sim.state.unlocked).text,/날다람쥐.*새총/);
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
    assert.ok(buttons[i].find(n=>n.textContent===desc));
    assert.equal(desc.match(/[.!?](?:\s|$)/g)?.length,1,p.id);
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
  child(banner,'span');child(banner,'b');child(banner,'em');child(banner,'i');child(banner,'strong','ag-boss-rule');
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

test('the boss banner stays visible while a card holds the field and tracks the marked tower', () => {
  const banner=new Element('div'),pill=new Element('div');
  child(banner,'span');const title=child(banner,'b');child(banner,'em');child(banner,'i');
  const rule=child(banner,'strong','ag-boss-rule');child(pill,'small');child(pill,'i');
  const hud=makeBossHud(banner,pill);
  const mole={type:'moleking',hp:10,maxHp:10,burial:{towerIds:[3],remaining:1.2}};
  const s={phase:'perk',towers:[{id:3}],bosses:[{type:'bear',hp:20,maxHp:20},mole]};
  hud.start();hud.update(s,0);
  assert.equal(banner.hidden,false);assert.equal(pill.hidden,true);
  assert.equal(title.textContent,'두더지 왕');assert.match(rule.textContent,/2초/);
  hud.update(s,0);
  assert.equal(banner.hidden,false);
  s.phase='wave';mole.burial=null;hud.update(s,2.1);
  assert.equal(banner.hidden,true);assert.equal(pill.hidden,false);
  const stun={x:0,z:0,r:6,remaining:1.5};
  s.bosses[0].stunWarnings=[stun];
  hud.update(s,0);
  assert.equal(banner.hidden,false);assert.match(rule.textContent,/초소가 멈춰요.*2초/);
  assert.equal(towerWarning(s.bosses,{x:6,z:0}),stun);
  assert.equal(towerWarning(s.bosses,{x:6.01,z:0}),null);
  hud.reset();assert.equal(pill.hidden,true);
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
  assert.deepEqual(CHAPTERS.filter(ch=>ch.weather==='snow').map(ch=>ch.id),[5,6,7,8]);
  for (const [stage,transpose,bpm] of [[6,3,120],[7,-2,122],[8,7,124]]) {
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
test('the arrival banner identifies the arriving boss even with a larger boss on the field',()=>{
  const banner=new Element('div'),pill=new Element('div');
  child(banner,'span');const title=child(banner,'b');child(banner,'em');child(banner,'i');
  child(banner,'strong','ag-boss-rule');child(pill,'small');child(pill,'i');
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
  assert.equal(rows.dmg.title,'모든 초소 공격력 +15% · 이번 판 내내 · 최대 +50%');
  assert.equal(rows.range.title,chipTip('range',1.5)); assert.match(rows.range.title,/최대 \+3m/);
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
  // A slot is also never started over a covered field: the same cover test as the star roulette.
  assert.match(source,/makeSlot\(\{reduced,covered:\(\)=>game\.inert \|\| game\.hidden \|\| document\.hidden/);
});

test('a full mobile number pool preserves blast sums, boss hits, bites, purchases and multi-kills', t => {
  const labels = [];
  let clears = 0;
  const makeCanvas = () => ({
    style: {}, width: 1, height: 1, setAttribute() {}, after() {},
    getContext: () => ({
      setTransform() {}, drawImage() {}, fillText() {},
      clearRect(x, y, width, height) { if (width === 390 && height === 844) clears++; },
      measureText: text => ({ width: text.length * 12 }),
      strokeText: text => labels.push(text),
    }),
  });
  globalThis.document = { createElement: makeCanvas };
  globalThis.window = { devicePixelRatio: 3 };
  t.after(() => { delete globalThis.document; delete globalThis.window; });
  const ns = new Numbers(makeCanvas(), { project: () => ({x: 160, y: 480, onScreen: true}) }, true);
  ns.setBudget(true, 1);
  ns.resize(390, 844);
  assert.equal(ns.el.width, 390);
  ns.add(999,0.3,1,1,2,'normal');
  ns.update(1/60); ns.draw();
  assert.ok(labels.includes('0.3'));
  ns.update(2); ns.draw();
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
  for (const text of ['498', '치명! 2', '37', '곳간 −1.5', '★3!', '×12!']) assert.ok(labels.includes(text), text);
  const first = labels.length;
  ns.draw();
  assert.equal(labels.length, first);
  ns.update(2);
  ns.draw();
  assert.equal(ns.el.style.visibility, 'hidden');
  const last = clears;
  for (let i = 0; i < 60; i++) ns.draw();
  assert.equal(clears, last);
  ns.starMarks.push({x: 1, y: 1, z: 2, count: 4});
  ns.draw();
  assert.equal(labels.at(-1), '★4');
  assert.equal(ns.el.style.visibility, '');
  ns.reset();
  for (const id of [701,702]) ns.add(id,123,1,1,2,'normal');
  ns.draw();
  assert.equal(labels.filter(label=>label==='123').length,1,'matching damage on two animals shares a raster');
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
