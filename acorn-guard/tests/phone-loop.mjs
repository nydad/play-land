// Exercise the shipping main loop against a manual display clock, without a GPU or a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const window=new EventTarget(), document=new EventTarget(), canvas=new EventTarget();
const overlay={hidden:true,dataset:{}}, cover={hidden:true}, controls={};
const classes={toggle(){},remove(){}};
Object.assign(document,{hidden:false,body:{classList:classes},querySelector:()=>overlay,
  getElementById:id=>({game:canvas,ui:controls,loading:cover})[id]});
const settings={pace:1,admin:true,quality:'auto',sound:false,music:false};
const callbacks=new Map(), order=[], steps=[], samples=[];
let now=0,id=0,nDraw=0,menu,uiHooks,initial=true,paceHz=60;
const noop=()=>{}, clock=()=>new Promise(resolve=>setImmediate(resolve));
const context=vm.createContext({window,document,URLSearchParams,location:{search:'?nosave'},navigator:{},
  console,crypto:webcrypto,innerWidth:390,innerHeight:844,matchMedia:()=>({matches:true}),
  requestAnimationFrame:fn=>{callbacks.set(++id,fn);return id;},cancelAnimationFrame:key=>callbacks.delete(key),
  performance:{now:()=>now},queueMicrotask,setTimeout:fn=>{queueMicrotask(fn);}});
function tick(ms) {
  now+=ms;
  const pending=[...callbacks.values()];callbacks.clear();
  for (const fn of pending) fn(now);
}
const sim={state:{phase:'wave',mode:'story',run:{}},cmd:noop,setMove:noop,step:dt=>steps.push(dt),
  drainEvents:()=>initial?(initial=false,[{type:'reset'}]):[]};
const view={resize:noop,setSettings:noop,timeScale:()=>1,setRecommend:noop,paceHz:()=>paceHz,
  init:()=>order.push('init'),warmup:async()=>{assert.equal(cover.hidden,false);order.push('warm');},
  handle:()=>order.push('events'),introAnimating:()=>false,render:()=>{nDraw++;},update:(s,dt,real,perf)=>samples.push(perf)};
const ui={setLogo:noop,setPaused:noop,showTitle:noop,hideTitle:noop,handle:noop,update:noop,move:{x:0,z:0}};
const modules={
  './data/chapters.js':{CHAPTERS:[1]}, './data/constants.js':{ENDLESS:{},DT:1/60}, './data/campaigns.js':{rulesOf:()=>({built:1})},
  './site.js':{PLAY_LAND:false,HUB_URL:'/',TRIAL:'',registerSiteWorker:noop},
  './sim/index.js':{createSim:()=>sim}, './game/practice.js':{practiceSim:()=>sim},
  './sim/bot.js':{createBot:()=>({tick:noop})}, './view/index.js':{createView:()=>view},
  './ui/share.js':{makeMvpBook:()=>({}),records:()=>({}),springRecords:()=>({}),endlessOpen:()=>false,paceOf:s=>s.admin&&s.pace===2?2:1},
  './game/save.js':{createSaveStore:()=>({readEntry:()=>null,retry:noop,setRunning:noop,persist:noop}),slotOf:()=>'story',springSlot:()=>null},
  './audio/index.js':{createAudio:()=>({setSettings:noop,hush:noop,handle:noop,update:noop})},
  './ui/v5/shell.js':{createShell:front=>front},
  './ui/v5/glyphs.js':{setFormArt:noop},
  './ui/form-icons.js':{formIcon:()=>''},
  './ui/index.js':{createUI:(root,hooks)=>{uiHooks=hooks;menu=hooks.onMenu;hooks.onSettings(settings);return ui;}},
};
function link(key) {
  const values=modules[key];
  return new vm.SyntheticModule(Object.keys(values),function(){
    for (const [name,value] of Object.entries(values)) this.setExport(name,value);
  },{context});
}
const main=new vm.SourceTextModule(source,{context,importModuleDynamically:async key=>{
  const mod=link(key);await mod.link(link);await mod.evaluate();return mod;
}});
await main.link(link);await main.evaluate();
menu({action:'newGame'});
tick(1000/60);await clock();
assert.deepEqual(order,['events','init','warm']);
assert.ok(cover.hidden && !controls.inert);
for (const hz of [120,90,60,30]) {
  nDraw=0;samples.length=0;
  for (let i=0;i<hz*2;i++) tick(1000/hz);
  assert.ok(Math.abs(nDraw-2*Math.min(hz,60))<=1,`${hz} Hz drew ${nDraw} frames`);
  if (hz>=90) assert.ok(samples.slice(2).every(dt=>dt < .018),'intentional skips count as missed deadlines');
}
// Graphics that cannot hold 60 Hz present a steady 30 on any display, and the frame time they report is the 33 ms they took.
paceHz=30;
for (const hz of [120,60,30]) {
  nDraw=0;samples.length=0;
  for (let i=0;i<hz*2;i++) tick(1000/hz);
  assert.ok(Math.abs(nDraw-60)<=1,`${hz} Hz display drew ${nDraw} frames at 30 Hz pacing`);
  assert.ok(samples.slice(2).every(dt=>dt>.0333 && dt<.0336),'a 30 Hz frame reports 33 ms, not an overrun');
}
paceHz=60;
for (const [pace,max] of [[1,3],[2,5]]) {
  settings.pace=pace;
  tick(250);assert.ok(Math.abs(steps.at(-1)-max/60)<1e-9);
}
menu({action:'pause'});tick(20);
const pausedDraws=nDraw;
for(let i=0;i<120;i++) tick(1000/60);
assert.equal(nDraw,pausedDraws);
window.dispatchEvent(new Event('resize'));tick(20);assert.equal(nDraw,pausedDraws+1);
uiHooks.onSettings(settings);tick(20);assert.equal(nDraw,pausedDraws+2);
document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
assert.equal(callbacks.size,0);
tick(1000);
document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));
menu({action:'resume'});tick(1000/60);
assert.ok(steps.at(-1)<.04,'hidden time entered the simulation');
overlay.hidden=false;overlay.dataset.screen='perk';sim.state.phase='perk';tick(20);
const perkDraws=nDraw;for(let i=0;i<60;i++) tick(1000/60);
assert.equal(nDraw,perkDraws);
overlay.dataset.screen='festival';sim.state.phase='victory';tick(20);assert.equal(nDraw,perkDraws+1);
