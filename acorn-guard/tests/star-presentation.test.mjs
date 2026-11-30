import test from 'node:test';
import assert from 'node:assert/strict';
import { makeStarReels, starCaption, starDetail } from '../src/ui/stars.js';
import { makeTray } from '../src/ui/tray.js';
import { createSim } from '../src/sim/index.js';
import { DT } from '../src/data/constants.js';

// Only the DOM operations the reel and the tower tray use. Time advances through the real HUD entry point.
class Element extends EventTarget {
  children=[]; dataset={}; style={}; attributes={}; hidden=false; className=''; textContent='';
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

test('the field reel names the tower, holds each queued result, then flies to the projected tower',t=>{
  dom(t);
  let covered=false;
  const landings=[],flights=[];
  const reels=makeStarReels({reduced:{matches:false},covered:()=>covered,
    onLand:e=>landings.push(e.star),project:(...point)=>{flights.push(point);return {x:81,y:205};}});
  const {node,mark,push,sync}=reels;
  const [title,window,caption,detail]=node.children;
  push(event);
  assert.match(title.textContent,/연발 새총/);
  sync(.94); assert.deepEqual(landings,[]);
  sync(.011); assert.deepEqual(landings,[1]);
  assert.equal(caption.textContent,'공격력 40 → 48');
  assert.equal(detail.hidden,true);
  push({...event,star:2,jackpot:true,refund:300});
  push({...event,star:3,result:'refund',effect:null,refund:240});
  assert.equal(reels.pending(8),2);
  covered=true;
  sync(5);
  assert.equal(mark.hidden,true);
  covered=false;
  sync(1.24); assert.equal(node.hidden,false);
  sync(.011); assert.equal(mark.hidden,false);
  assert.deepEqual(flights[0],[4,2.8,7]);
  sync(.32);sync(.01);
  sync(.37);assert.deepEqual(landings,[1]);
  sync(.011);assert.deepEqual(landings,[1,2]);
  assert.match(title.textContent,/대박!/);
  assert.equal(node.classList.contains('jackpot'),true);
  assert.equal(detail.textContent,'도토리 300개를 돌려받았어요');
  const middle=3*event.reel.length+event.reel.indexOf(event.result);
  const slots=window.firstChild.children.slice(middle-1,middle+2).map(n=>n.innerHTML);
  assert.equal(slots.length,3);
  assert.equal(new Set(slots).size,1);
  sync(1.25);sync(.33);sync(.01);sync(.96);
  assert.deepEqual(landings,[1,2,3]);
  assert.equal(node.classList.contains('jackpot'),false);
  assert.equal(caption.textContent,'도토리 240개를 돌려받았어요');
  assert.equal(detail.textContent,'공격력 40 → 48');
});

test('reduced motion lands immediately with the same power and refund lines, without a flight',t=>{
  dom(t);
  const roll={...event,result:'swarmSize',jackpot:true,effect:{key:'swarmSize',before:2,after:5},refund:300};
  let spins=0,lands=0;
  const reels=makeStarReels({reduced:{matches:true},covered:()=>false,
    onSpin:()=>spins++,onLand:()=>lands++,project:()=>assert.fail('reduced motion flight')});
  reels.push(roll);
  assert.deepEqual([spins,lands,reels.pending(8)],[0,1,0]);
  assert.equal(starCaption(roll),'출격하는 벌 2 → 5마리');
  assert.equal(starDetail(roll),'도토리 300개를 돌려받았어요');
  reels.sync(1.2);assert.equal(reels.node.hidden,false);
  reels.sync(.06);assert.equal(reels.node.hidden,true);
  assert.equal(reels.mark.hidden,true);
});

test('an unaffordable branch tap previews the card and shortfall, then U buys that branch atomically',t=>{
  dom(t);
  const sim=createSim({seed:1,manualUpgrade:true}), s=sim.state;
  sim.cmd({type:'skipIntro'});
  const plot=s.plots.find(p=>p.open && !p.orchard);
  Object.assign(s.hero,{x:plot.padX,z:plot.padZ});
  for(let i=0;i<30;i++) sim.step(DT);
  const cmd=(type,fields={})=>assert.ok(sim.cmd({type,plotId:plot.id,...fields}).ok);
  s.money=5000;
  cmd('build',{family:'cannon'});cmd('upgrade');cmd('upgrade');
  const tower=s.towers[0], due=sim.towerInfo(tower.id).due;
  s.money=due-13;
  const root=new Element('section'),messages=[],previews=[];
  const tray=makeTray(root,()=>s,command=>sim.cmd(command),null,(...args)=>previews.push(args),msg=>messages.push(msg));
  tray.refresh(s,sim);
  const button=root.find(n=>n.tag==='button' && n.classList.contains('ag-upgrade'));
  assert.equal(button.hidden,false);
  root.find(n=>n.dataset.branch==='B').dispatchEvent(new Event('click'));
  tray.refresh(s,sim);
  assert.equal(root.find(n=>n.dataset.branch==='B').getAttribute('aria-pressed'),'true');
  assert.deepEqual(previews.at(-1),[plot.id,sim.towerInfo(tower.id).branchChoice[1].range]);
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
