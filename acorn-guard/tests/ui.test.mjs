import test from 'node:test';
import assert from 'node:assert/strict';
import { Feel, FEEL } from '../src/view/feel.js';
import { createSim } from '../src/sim/index.js';
import { TOWERS } from '../src/data/towers.js';
import { makeTray, TARGETS, mirrorAdvice } from '../src/ui/tray.js';
import { recommendedBuild, strongLine } from '../src/ui/counters.js';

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
}
function setupDom(t) {
  globalThis.document={createElement:tag=>new Element(tag)};
  globalThis.location={hash:''};
  t.after(()=>{ delete globalThis.document; delete globalThis.location; });
}

test('a walk-up selects the advised tower, lets you switch freely and buys once', t => {
  setupDom(t);
  const sim=createSim({seed:7,manualUpgrade:true}), s=sim.state;
  sim.cmd({type:'skipIntro'});
  s.hero.padPlotId=sim.recommendPlotId();
  s.unlocked.push('mirror');
  const root=new Element('section'), range=[];
  const tray=makeTray(root,()=>s,cmd=>sim.cmd(cmd),assert.fail,(...args)=>range.push(args));
  const choices=sim.buildOptions(s.hero.padPlotId);
  const advised=choices.find(o=>o.family===recommendedBuild(choices,s));
  tray.refresh(s,sim);
  const buy=root.querySelector('.ag-build-confirm'), cards=root.querySelector('.ag-build-list').children;
  assert.equal(buy.textContent,'짓기 · '+advised.cost);
  assert.equal(cards[choices.indexOf(advised)].getAttribute('aria-pressed'),'true');
  assert.deepEqual(range.at(-1),[s.hero.padPlotId,advised.range]);
  const mirror=choices.find(o=>o.family==='mirror'), option=cards[choices.indexOf(mirror)];
  assert.equal(mirror.heatTime,TOWERS.mirror.levels[0].beam.rampTime);
  assert.equal(option.querySelector('.ag-role').textContent,mirrorAdvice(mirror.heatTime));
  option.click();
  tray.refresh(s,sim);
  assert.equal(s.towers.length,0);
  assert.equal(option.getAttribute('aria-pressed'),'true');
  const money=s.money;
  buy.click(); buy.click();
  assert.equal(s.money,money-mirror.cost);
  assert.equal(s.towers.length,1);
  tray.refresh(s,sim);
  const info=sim.towerInfo(s.towers[0].id);
  assert.equal(info.heatTime,mirror.heatTime);
  assert.ok(root.querySelector('.ag-tower-stats').firstChild.textContent.replaceAll('\u00a0',' ').includes(mirrorAdvice(info.heatTime)));
  assert.equal(buy.hidden,true);
  const upgrade=root.find(n=>n.tag==='button' && n.classList.contains('ag-upgrade'));
  assert.equal(upgrade.textContent,'강화 · '+info.nextCost);
  upgrade.click();
  assert.equal(s.towers[0].level,2);
  assert.equal(TARGETS.first,'곳간에 가까운 적');
  assert.equal(TARGETS.last,'곳간에서 먼 적');
  assert.equal(strongLine(['swarm','armored']),'떼·갑옷에 강해요');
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
  for (const power of [FEEL.bossHit, FEEL.jackpot]) {
    for (const [reduced, shake] of [[false,true], [false,false], [true,true]]) {
      const feel = new Feel(reduced);
      feel.settings({shake});
      feel.bump(power);
      feel.update(1/60);
      assert.equal(Math.hypot(feel.x, feel.z, feel.roll) > 0, shake && !reduced);
    }
  }
});
