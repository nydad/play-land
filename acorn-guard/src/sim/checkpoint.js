import { TOWERS } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { DIFFICULTY, WAVE, ENDLESS } from '../data/constants.js';
import { firstGlobal, preview, callState } from './waves.js';
import { clone, startPoint } from './world.js';
import { refresh, xpNext } from './perks.js';
import { auras, towerMemory } from './towers.js';

export const RULES_VERSION=2;

// cp.wave.next is the global wave to replay; cp.wave.latestIndex is the
// zero-based index preceding it in this chapter. Money already includes the
// chapter gift. The upcoming call bonus, tree harvest and spawn RNG rolls
// all happen after capture. gen/tick/chapterTick, autoCarry, crateT, seen
// and everUpgrade preserve the clock, economy and first-time cues.
function freeze(value) {
  if (value && typeof value==='object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
export function capture(c,next) {
  const s=c.s,w=s.wave;
  const cp=freeze({
    gen:s.gen,t:s.t,tick:c.tick,chapterTick:c.chapterTick,rng:c.rng,nextId:c.nextId,chapter:s.chapter,mode:s.mode,difficulty:s.difficulty,
    money:s.money,barn:{hp:s.barn.hp,maxHp:s.barn.maxHp},hero:{level:s.hero.level,xp:s.hero.xp,ult:s.hero.ult},
    towers:s.towers.map(t=>({ id:t.id,plotId:t.plotId,type:t.type,level:t.level,branch:t.branch,branchId:t.branchId,invested:t.invested,
      dmgDealt:t.dmgDealt,kills:t.kills,targetMode:t.targetMode,cooldown:towerMemory(c,t).cooldown,pulses:towerMemory(c,t).pulses,
      chapterDamage:towerMemory(c,t).chapterDamage })),
    plots:s.plots.map(p=>({id:p.id,towerId:p.towerId,paid:p.paid,payCarry:p.payCarry})),
    perks:{owned:clone(s.perks.owned),rerolls:s.perks.rerolls},wave:{latest:w.latest,latestIndex:w.latestIndex,next,hpMul:w.hpMul},
    stats:clone(s.stats),endless:clone(s.endless),unlocked:[...s.unlocked],openPaths:[...s.openPaths],seen:[...c.seen],
    autoCarry:c.autoCarry,crateT:c.crateT,everUpgrade:c.everUpgrade,
  });
  c.cp.wave=cp; c.emit('checkpoint',{kind:'wave'});
  if (next===firstGlobal(c) && (!c.cp.chapter || c.cp.chapter.chapter!==s.chapter)) {
    c.cp.chapter=cp; c.emit('checkpoint',{kind:'chapter'});
  }
}

function need(ok) { if (!ok) throw Error('badSave'); }
const whole=(value,min=0)=>Number.isSafeInteger(value)&&value>=min;
const num=(value,min=0)=>Number.isFinite(value)&&value>=min;
const has=(obj,key)=>typeof key==='string' && Object.hasOwn(obj,key);
function json(value,seen) {
  if (value===null || typeof value==='boolean'||typeof value==='string') return;
  if (typeof value==='number') { need(Number.isFinite(value)); return; }
  need(typeof value==='object' && !seen.has(value) && (Array.isArray(value)||Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null));
  seen.add(value);
  for (const child of Object.values(value)) json(child,seen);
  seen.delete(value);
}
function uniqueStrings(values,valid) {
  need(Array.isArray(values) && new Set(values).size===values.length && values.every(valid));
}
function validateCheckpoint(c,cp) {
  need(cp && (cp.mode==='story'||cp.mode==='endless') && whole(cp.chapter,1) && cp.chapter<=c.data.CHAPTERS.length);
  need(has(DIFFICULTY,cp.difficulty) && whole(cp.gen) && whole(cp.tick) && num(cp.t) && whole(cp.chapterTick) && cp.chapterTick<=cp.tick);
  need(whole(cp.nextId,1) && whole(cp.rng) && cp.rng<=0xffffffff && whole(cp.money));
  need(num(cp.barn.hp) && num(cp.barn.maxHp,1) && cp.barn.hp<=cp.barn.maxHp);
  need(whole(cp.hero.level,1) && num(cp.hero.xp) && cp.hero.xp<xpNext(c,cp.hero.level) && num(cp.hero.ult) && cp.hero.ult<=1);
  need(num(cp.autoCarry) && cp.autoCarry<1 && num(cp.crateT) && typeof cp.everUpgrade==='boolean');
  need(whole(cp.endless.wave) && whole(cp.perks.rerolls) && cp.perks.rerolls<=1);
  const first=cp.mode==='endless'?ENDLESS.offset+1:1+c.data.WAVES.slice(0,cp.chapter-1).reduce((n,ch)=>n+ch.length,0);
  const w=cp.wave;
  need(whole(w.next,first) && whole(w.latest) && whole(w.latestIndex,-1) && w.latestIndex===w.next-first-1 && num(w.hpMul,Number.MIN_VALUE));
  need(cp.mode==='endless'?cp.chapter===c.data.CHAPTERS.length:w.next<first+c.data.WAVES[cp.chapter-1].length);
  need(w.latest===w.next-1 || (w.latest===0 && w.latestIndex===-1));
  uniqueStrings(cp.seen,id=>has(ENEMIES,id)); uniqueStrings(cp.unlocked,id=>has(TOWERS,id));
  uniqueStrings(cp.openPaths,id=>c.paths.has(id));
  const plotIds=new Set(c.data.MAP.plots.map(p=>p.id)), towerIds=new Set();
  need(Array.isArray(cp.plots) && cp.plots.length===plotIds.size);
  const plots=new Map();
  for (const p of cp.plots) {
    need(plotIds.has(p.id) && !plots.has(p.id) && whole(p.paid) && num(p.payCarry) && p.payCarry<1);
    plots.set(p.id,p);
  }
  need(Array.isArray(cp.towers));
  for (const t of cp.towers) {
    const p=plots.get(t.plotId);
    need(p && p.towerId===t.id && whole(t.id,1) && t.id<cp.nextId && !towerIds.has(t.id));
    towerIds.add(t.id);
    need(cp.unlocked.includes(t.type) && has(TOWERS,t.type) && whole(t.level,1) && t.level<=5 && whole(t.invested));
    need(t.branch===null || ((t.branch==='A'||t.branch==='B') && t.level>=3));
    need(t.level>=4 ? t.branch && t.branchId===TOWERS[t.type].branches[t.branch].id : t.branchId===null);
    need(num(t.dmgDealt) && num(t.chapterDamage) && whole(t.kills) && num(t.cooldown) && whole(t.pulses) && ['first','strong','close','last'].includes(t.targetMode));
  }
  for (const p of cp.plots) need(p.towerId===null ? p.paid===0 && p.payCarry===0 : cp.towers.some(t=>t.plotId===p.id && t.id===p.towerId));
  need(Array.isArray(cp.perks.owned));
  uniqueStrings(cp.perks.owned.map(o=>o.id),id=>c.cards.has(id));
  for (const o of cp.perks.owned) need(whole(o.stacks,1) && o.stacks<=c.cards.get(o.id).max);
  const stats=cp.stats;
  for (const k of ['kills','leaks','collected','autoCollected','stolen','dmgDealt','combo','bestCombo']) need(num(stats[k]));
  for (const k of ['kills','leaks','collected','dmgDealt']) need(num(stats.chapterStats[k]));
  need(Array.isArray(stats.chapterTimes) && stats.chapterTimes.every(t=>num(t)));
  for (const picks of [stats.picks,stats.chapterStats.picks]) need(Array.isArray(picks) && picks.every(id=>id==='acornBag'||c.cards.has(id)));
  const mvp=stats.chapterStats.mvp;
  if (mvp!==null) need(mvp && whole(mvp.towerId,1) && has(TOWERS,mvp.family) && num(mvp.dmgDealt));
}
export function readSave(c,save) {
  try {
    json(save,new Set());
    need(save.v===1 && save.rules===RULES_VERSION);
    const r=save.run;
    need(whole(r.seed) && r.seed<=0xffffffff && has(DIFFICULTY,r.startDifficulty) && has(DIFFICULTY,r.difficulty));
    need(typeof r.assisted==='boolean' && typeof r.practice==='boolean' && whole(r.retries) && DIFFICULTY[r.difficulty].rank<=DIFFICULTY[r.startDifficulty].rank);
    need(r.endlessBest===undefined || whole(r.endlessBest));
    const cp=save.checkpoints;
    need(cp && (cp.wave||cp.chapter));
    for (const value of [cp.wave,cp.chapter]) if (value!==null) validateCheckpoint(c,value);
    if (cp.chapter && cp.wave) need(cp.chapter.mode===cp.wave.mode && cp.chapter.chapter===cp.wave.chapter);
    c.cp={wave:freeze(clone(cp.wave)),chapter:freeze(clone(cp.chapter))}; c.s.run=clone(r);
  } catch { throw Error('badSave'); }
}
export function restore(c,cp,reason) {
  const s=c.s,run=s.run,gen=Math.max(s.gen,cp.gen)+1;
  c.events.length=0; c.emit('reset',{gen,reason});
  c.acc=0; c.mx=c.mz=0; c.padId=null; c.heroCooldown=0; c.cast=null; c.deaths.length=0;
  c.tick=cp.tick; c.chapterTick=cp.chapterTick; c.rng=cp.rng; c.nextId=cp.nextId; c.crateT=cp.crateT;
  c.autoCarry=cp.autoCarry; c.everUpgrade=cp.everUpgrade; c.comboT=0; c.pickT=0; c.streak=0; c.seen=new Set(cp.seen);
  c.enemyById.clear(); c.towerById.clear(); c.waveById.clear(); c.grid.clear(); c.coinGrid.clear();
  s.gen=gen; s.t=cp.t; s.chapter=cp.chapter; s.mode=cp.mode; s.difficulty=run.difficulty;
  s.barn.maxHp=s.mode==='endless'?ENDLESS.barn:DIFFICULTY[s.difficulty].barn;
  s.barn.hp=Math.min(s.barn.maxHp,cp.barn.hp+Math.max(0,s.barn.maxHp-cp.barn.maxHp)); s.barn.hitT=null;
  s.money=cp.money; s.stats=clone(cp.stats); s.endless=clone(cp.endless);
  if (s.mode==='endless') s.endless.wave=Math.max(s.endless.wave,run.endlessBest??0);
  s.unlocked=[...cp.unlocked]; s.openPaths=[...cp.openPaths];
  s.enemies.length=s.bosses.length=s.projectiles.length=s.coins.length=s.crates.length=s.towers.length=0;
  const [x,z]=startPoint(c);
  Object.assign(s.hero,{...cp.hero,x,z,yaw:0,speed:0,moving:false,xpNext:xpNext(c,cp.hero.level),ultReady:cp.hero.ult>=1,
    casting:0,throwT:99,padPlotId:null,padDwell:0,armT:0});
  s.perks={...clone(cp.perks),pending:0,offer:null}; s.suspended=null;
  for (const row of cp.plots) {
    const p=c.plotById.get(row.id);
    p.towerId=row.towerId; p.paid=row.paid; p.payCarry=row.payCarry; p.open=s.mode==='endless'||p.chapter<=s.chapter;
  }
  refresh(c);
  for (const saved of cp.towers) {
    const { cooldown,pulses,chapterDamage,...row }=saved, p=c.plotById.get(row.plotId);
    const t={...row,x:p.x,z:p.z,yaw:0,targetId:null,fireT:99,beams:[],stunned:0,disabled:0,wakeDwell:0,cheered:false,buffed:false,overdrive:0,range:0,buildT:1};
    s.towers.push(t); c.towerById.set(t.id,t);
    Object.assign(towerMemory(c,t),{cooldown,pulses,chapterDamage});
  }
  auras(c);
  s.wave={...clone(cp.wave),total:s.mode==='endless'?null:c.data.WAVES[s.chapter-1].length,nextIn:WAVE.retry,running:[],canCall:false,callBonus:0,preview:[]};
  if (reason==='retry') { run.retries++; c.cp.wave=cp; }
  c.phase('countdown'); preview(c); callState(c);
}
