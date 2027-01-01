import test from 'node:test';
import assert from 'node:assert/strict';
import { makeStarReels, starCaption, starDetail, STRIP } from '../src/ui/stars.js';
import { readFileSync } from 'node:fs';
import { makeTray } from '../src/ui/tray.js';
import { createSim } from '../tools/rules4.mjs';
import { DT } from '../src/data/constants.js';

// Only the DOM operations the reel and the tower tray use. Time advances through the real HUD entry point.
class Element extends EventTarget {
  children=[]; dataset={}; style={}; attributes={}; hidden=false; className=''; textContent=''; offsetWidth=0;
  classList={
    contains:key=>this.className.split(' ').includes(key),
    toggle:(key,on)=>{
      const words=new Set(this.className.split(' ').filter(Boolean));
      if(on) words.add(key); else words.delete(key);
      this.className=[...words].join(' ');
    },
  };
  constructor(tag) {super();this.tag=tag;}
  cloneNode() {return Object.assign(new Element(this.tag),{className:this.className,innerHTML:this.innerHTML});}
  setAttribute(k,v) {this.attributes[k]=v;}
  getAttribute(k) {return this.attributes[k];}
  append(...nodes) {this.children.push(...nodes);}
  replaceChildren(...nodes) {this.children=nodes;}
  get firstChild() {return this.children[0];}
  get childElementCount() {return this.children.length;}
  getBoundingClientRect() {return {left:145,top:150,width:100,height:36};}
  find(predicate) {
    if(predicate(this)) return this;
    for(const child of this.children) {
      const found=child.find(predicate);
      if(found) return found;
    }
  }
}
function dom(t) {
  const document=globalThis.document;
  globalThis.document={createElement:tag=>new Element(tag)};
  t.after(()=>{if(document) globalThis.document=document; else delete globalThis.document;});
}
const dmg={key:'dmg',before:40,after:48};
const event={towerId:8,star:1,name:'연발 새총',result:'dmg',effect:dmg,growth:dmg,
  reel:['dmg','range','refund','preyDamage'],jackpot:false,refund:0,x:4,z:7};

// 3.2.0 flow: an ordinary roll is a strip over its tower; only a jackpot is the big card (with its flight to the tower).
const screen=(w=390,h=844)=>{globalThis.innerWidth=w;globalThis.innerHeight=h;};
const spot={x:180,y:400,onScreen:true};
function strips(t,extra={}) {
  dom(t);screen();
  t.after(()=>{delete globalThis.innerWidth;delete globalThis.innerHeight;});
  const state={covered:false,landings:[],spins:0,projected:[],point:spot};
  const reels=makeStarReels({reduced:{matches:false},covered:()=>state.covered,onSpin:()=>state.spins++,
    onLand:e=>state.landings.push(e.star),project:(...p)=>{state.projected.push(p);return state.point;},...extra});
  reels.node.offsetWidth=200;
  return {reels,state};
}

test('an ordinary roll is a compact strip over its tower: no card, no flight, a short hold',t=>{
  const {reels,state}=strips(t);
  const {node,mark,push,sync}=reels;
  const [title,window,caption,detail]=node.children;
  push(event);
  assert.equal(node.hidden,false); assert.equal(node.classList.contains('big'),false);
  assert.equal(reels.bigShown(),false,'a strip never moves the HUD aside');
  assert.match(title.textContent,/★1/);
  // It rides the tower: the projected point (a little above its head), anchored by its bottom centre, 6 px clear.
  assert.deepEqual(state.projected.at(-1),[4,STRIP.lift,7]);
  assert.equal(node.style.transform,'translate(180px,394px) translate(-50%,-100%)');
  assert.equal(caption.textContent,'룰렛이 돌아요');
  sync(STRIP.spin*.94); assert.deepEqual(state.landings,[]);
  sync(STRIP.spin*.07); assert.deepEqual(state.landings,[1]);
  assert.equal(caption.textContent,'공격력 40 → 48');
  assert.equal(detail.hidden,true);
  assert.equal(node.classList.contains('landed'),true);
  // Held for a glance, then gone: no flight mark ever shows, and the next roll can start at once.
  sync(STRIP.hold-.05); assert.equal(node.hidden,false);
  sync(.06); assert.equal(node.hidden,true); assert.equal(mark.hidden,true);
  assert.equal(reels.pending(8),0);
  // The whole of it is under 2 s (the card it replaces took 2.5): spin + hold.
  assert.ok(STRIP.spin+STRIP.hold<2);
});

test('the strip follows its tower by a pixel at a time, stays inside the screen under the HUD, and falls back to the field when the tower is gone',t=>{
  const {reels,state}=strips(t);
  const {node,push,sync}=reels;
  push({...event,star:2});
  const writes=[];
  const note=()=>{if(writes.at(-1)!==node.style.transform) writes.push(node.style.transform);};
  sync(.3); note();
  state.point={x:180.4,y:400.3,onScreen:true}; sync(.01); note();   // under a pixel: no write
  assert.equal(writes.length,1);
  state.point={x:230,y:380,onScreen:true}; sync(.01); note();
  assert.equal(node.style.transform,'translate(230px,374px) translate(-50%,-100%)');
  // A tower at the screen's edge: the strip's own half width (100 px) plus the margin keeps it whole.
  state.point={x:4,y:380,onScreen:true}; sync(.01);
  assert.equal(node.style.transform,'translate('+(100+STRIP.edge)+'px,374px) translate(-50%,-100%)');
  state.point={x:386,y:380,onScreen:true}; sync(.01);
  assert.equal(node.style.transform,'translate('+(390-100-STRIP.edge)+'px,374px) translate(-50%,-100%)');
  // Near the top it stays below the HUD, near the bottom above the sheet's edge.
  state.point={x:180,y:20,onScreen:true}; sync(.01);
  assert.equal(node.style.transform,'translate(180px,'+STRIP.top+'px) translate(-50%,-100%)');
  state.point={x:180,y:900,onScreen:true}; sync(.01);
  assert.equal(node.style.transform,'translate(180px,'+(844-STRIP.foot)+'px) translate(-50%,-100%)');
  // A tower off the screen, or none: the middle of the field, never off it.
  for (const gone of [{x:900,y:100,onScreen:false},null]) {
    state.point=gone; sync(.01);
    assert.equal(node.style.transform,'translate(195px,'+Math.round(844*.42)+'px) translate(-50%,-100%)');
  }
  // A short landscape screen keeps it whole too.
  screen(568,320); state.point={x:300,y:60,onScreen:true}; sync(.01);
  assert.equal(node.style.transform,'translate(300px,'+STRIP.top+'px) translate(-50%,-100%)');
});

test('a backlog shortens each strip, a covered field waits, an awakening reads longer, and queued rolls keep their order',t=>{
  const {reels,state}=strips(t);
  const {node,push,sync}=reels;
  push(event);
  push({...event,star:2,receipt:2});
  push({...event,star:3,receipt:3,awaken:{tier:1,id:'ember',name:'불씨 포탄',text:'땅에 불씨를 남겨요'}});
  assert.equal(reels.pending(8),3);
  // Behind others the spin and the hold are the short ones.
  sync(STRIP.spinQueued*1.01); assert.deepEqual(state.landings,[1]);
  sync(STRIP.holdQueued*.9); assert.equal(node.hidden,false);
  state.covered=true; sync(9); assert.deepEqual(state.landings,[1]); assert.equal(node.hidden,false);
  state.covered=false;
  sync(STRIP.holdQueued*.2);
  assert.equal(node.dataset.roll,'8-2');
  sync(STRIP.spinQueued*1.01); assert.deepEqual(state.landings,[1,2]);
  sync(STRIP.holdQueued*1.01);
  assert.equal(node.dataset.roll,'8-3');
  // The awakening is the last in line: it spins the full time and holds the long hold, with its line (what the tower learned).
  sync(STRIP.spin*1.01); assert.deepEqual(state.landings,[1,2,3]);
  assert.equal(node.classList.contains('awaken'),true);
  assert.equal(node.classList.contains('tall'),true,'the awakening strip may be wider for its line');
  assert.match(node.children[3].textContent,/불씨 포탄/);
  sync(STRIP.hold+.2); assert.equal(node.hidden,false,'an awakening outlasts an ordinary hold');
  sync(STRIP.holdAwaken-STRIP.hold-.2+.01); assert.equal(node.hidden,true);
});

test('a jackpot is the big card: named, held, then it flies to the projected tower; reduced motion drops the flight',t=>{
  const {reels,state}=strips(t);
  const {node,mark,push,sync}=reels;
  const [title,window,caption,detail]=node.children;
  push({...event,star:2,jackpot:true,refund:300,receipt:2});
  assert.equal(node.classList.contains('big'),true);
  assert.equal(reels.bigShown(),true,'the HUD moves aside only for the big card');
  assert.equal(node.style.transform,'','the big card is placed by the stylesheet, not by the tower');
  assert.match(title.textContent,/연발 새총 · ★2/);
  sync(.94); assert.deepEqual(state.landings,[]);
  sync(.011); assert.deepEqual(state.landings,[2]);
  push({...event,star:3,result:'refund',effect:null,refund:240,receipt:3});
  assert.match(title.textContent,/대박!/);
  assert.equal(node.classList.contains('jackpot'),true);
  assert.equal(detail.textContent,'도토리 300개를 돌려받았어요');
  const middle=3*event.reel.length+event.reel.indexOf(event.result);
  const slots=window.firstChild.children.slice(middle-1,middle+2).map(n=>n.innerHTML);
  assert.equal(slots.length,3);
  assert.equal(new Set(slots).size,1);
  state.covered=true; sync(5); assert.equal(mark.hidden,true);
  state.covered=false;
  sync(1.24); assert.equal(node.hidden,false);
  sync(.011); assert.equal(mark.hidden,false);
  assert.deepEqual(state.projected.filter(p=>p[1]===2.8).at(-1),[4,2.8,7]);
  sync(.32);sync(.01);
  // Then the next roll is an ordinary one again: a strip, with the card's class gone.
  assert.equal(node.hidden,false); assert.equal(mark.hidden,true);
  sync(STRIP.spin+.01);
  assert.deepEqual(state.landings,[2,3]);
  assert.equal(node.classList.contains('big'),false);
  assert.equal(node.classList.contains('jackpot'),false);
  assert.equal(reels.bigShown(),false);
  assert.equal(caption.textContent,'도토리 240개를 돌려받았어요');
  assert.equal(detail.textContent,'공격력 40 → 48');
  assert.match(node.style.transform,/^translate\(\d+px,\d+px\) translate\(-50%,-100%\)$/);
});

test('reduced motion lands at once with the same lines, as a strip or as the card, and never flies',t=>{
  dom(t);screen();t.after(()=>{delete globalThis.innerWidth;delete globalThis.innerHeight;});
  const roll={...event,result:'swarmSize',jackpot:true,effect:{key:'swarmSize',before:2,after:5},refund:300};
  let spins=0,lands=0;
  const reels=makeStarReels({reduced:{matches:true},covered:()=>false,
    onSpin:()=>spins++,onLand:()=>lands++,project:()=>({x:90,y:300,onScreen:true})});
  reels.push(roll);
  assert.deepEqual([spins,lands,reels.pending(8)],[0,1,0]);
  assert.equal(starCaption(roll),'출격하는 벌 2 → 5마리');
  assert.equal(starDetail(roll),'도토리 300개를 돌려받았어요');
  reels.sync(1.2);assert.equal(reels.node.hidden,false);
  reels.sync(.06);assert.equal(reels.node.hidden,true);
  assert.equal(reels.mark.hidden,true);
  // An ordinary roll: landed at once, held for the strip's own hold, then gone without a flight.
  reels.push({...event,receipt:5});
  assert.deepEqual([spins,lands],[0,2]);
  assert.equal(reels.node.classList.contains('big'),false);
  assert.equal(reels.node.children[2].textContent,'공격력 40 → 48');
  reels.sync(STRIP.hold-.05);assert.equal(reels.node.hidden,false);
  reels.sync(.06);assert.equal(reels.node.hidden,true);
  assert.equal(reels.mark.hidden,true);
});

test('the reel takes no input and the game never waits for it',()=>{
  // The stylesheet: the reel (strip and card) lets every tap through, and the strip is small (no 138 px card in the middle of the field).
  const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
  const rule=css.match(/\n\.ag-star-reel \{([^}]*)\}/)[1];
  assert.match(rule,/pointer-events:\s*none/);
  assert.doesNotMatch(rule,/min-height/);
  const big=css.match(/\n\.ag-star-reel\.big \{([^}]*)\}/)[1];
  assert.match(big,/min-height:\s*138px/);
  assert.match(css,/\.ag-star-flight \{[^}]*pointer-events:none/);
  // The simulation: a star roll leaves its receipt waiting for the reel, and play goes on regardless: ticks run, commands are taken.
  const sim=createSim({seed:1,manualUpgrade:true}), s=sim.state;
  sim.cmd({type:'skipIntro'});
  s.run.starReceipts=[{receipt:1,towerId:1,star:1}];
  const before=s.t;
  for (let i=0;i<120;i++) assert.equal(sim.step(DT)>=0,true);
  assert.ok(s.t>before,'time moves with a roll still on the reel');
  assert.equal(sim.cmd({type:'autoBuild',on:true}).ok,true,'a command is taken with a roll still on the reel');
  assert.equal(s.run.starReceipts.length,1);
  sim.acknowledgeStar(1);
  assert.equal(s.run.starReceipts.length,0);
});

test('an unaffordable branch tap previews the card and shortfall, then U buys that branch atomically',t=>{
  dom(t);
  const sim=createSim({seed:1,manualUpgrade:true}), s=sim.state;
  sim.cmd({type:'skipIntro'});
  const plot=s.plots.find(p=>p.open);
  Object.assign(s.hero,{x:plot.padX,z:plot.padZ});
  for(let i=0;i<30;i++) sim.step(DT);
  const cmd=(type,fields={})=>assert.ok(sim.cmd({type,plotId:plot.id,...fields}).ok);
  s.money=5000;
  cmd('build',{family:'cannon'});cmd('upgrade');cmd('upgrade');
  const tower=s.towers[0], due=sim.towerInfo(tower.id).due;
  s.money=due-13;
  assert.deepEqual(sim.cmd({type:'branch',plotId:plot.id,branch:'B'}),{ok:false,reason:'money'},'the sim refuses an unaffordable branch');
  const root=new Element('section'),messages=[],previews=[];
  const tray=makeTray(root,()=>s,command=>sim.cmd(command),(...args)=>previews.push(args),msg=>messages.push(msg));
  tray.refresh(s,sim);
  const button=root.find(n=>n.tag==='button' && n.classList.contains('ag-upgrade'));
  assert.equal(button.hidden,false);
  root.find(n=>n.dataset.branch==='B').dispatchEvent(new Event('click'));
  tray.refresh(s,sim);
  assert.equal(root.find(n=>n.dataset.branch==='B').getAttribute('aria-pressed'),'true');
  // 3.4.0: the branch preview names the family, level 4 and the branch (a scarecrow's ring differs by branch).
  assert.deepEqual(previews.at(-1),[plot.id,sim.towerInfo(tower.id).branchChoice[1].range,'cannon',4,'B']);
  assert.equal(messages.at(-1),'도토리 13개 더 필요해요');
  assert.ok(root.find(n=>n.textContent==='도토리 13개 더 필요해요'));
  assert.deepEqual([tower.level,tower.branch,s.money],[3,null,due-13]);
  s.money=due;
  tray.refresh(s,sim);
  assert.equal(button.disabled,false);
  tray.buyUpgrade();
  assert.deepEqual([tower.level,tower.branch,s.money],[4,'B',0]);
});

test('defeat and victory panels settle every still-spinning receipt exactly once',t=>{
  dom(t);
  for(const end of ['lost','victory']) {
    const seen=[],panel=new Element(end),reels=makeStarReels({covered:()=>false,reduced:{matches:false},onLand:e=>seen.push(e.receipt)});
    reels.push({...event,receipt:1});
    reels.push({...event,receipt:2,star:2,jackpot:true,refund:300});
    document.hidden=true;
    reels.finishOn(panel);
    assert.deepEqual(seen,[]);
    document.hidden=false;
    reels.finishOn(panel);
    assert.deepEqual(seen,[1,2]);assert.match(panel.children[1].textContent,/대박!.*300개/);
    reels.finishOn(panel);reels.reset();assert.equal(panel.children.length,2);
    assert.deepEqual(seen,[1,2]);
  }
});

test('6.0.0 the strip of a star that woke its tower waits for the word on the field, also on a phone whose frames are slow',t=>{
  const {reels}=strips(t),{node,push,sync}=reels;
  push({...event,after:1.6});
  // the word lives 1.5 s on the game's clock, which takes at most three steps a frame
  let word=0;
  for(let i=0;word<1.5;i++) {word+=Math.min(.25,3/60);sync(.25);assert.equal(node.hidden,true,'still the word: '+word);}
  for(let i=0;i<4;i++) sync(.25);
  assert.equal(node.hidden,false);
});
