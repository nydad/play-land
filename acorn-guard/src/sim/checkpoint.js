import { TOWERS } from '../data/towers.js';
import { TOWER_TRAITS } from '../data/tower-traits.js';
import { ENEMIES } from '../data/enemies.js';
import { COIN, DIFFICULTY, DT, WAVE, ENDLESS, PERK_RULE, FEVER, LUCK, PAD, HONEY, RALLY, LOGROLL, PRESSURE } from '../data/constants.js';
import { chapter, nextChapter, firstGlobal, chapterRoad, openRoad, finishIntro, preview, callState, earlyBonus, championWave, championEligible, groupCount, surgeLane } from './waves.js';
import { MAX_ID, MAX_MONEY, clone, startPoint } from './world.js';
import { levels, refresh, xpNext, stageFor } from './perks.js';
import { auras, towerMemory } from './towers.js';
import { validRain, cratePurse } from './economy.js';
import { honeyCooldown, rallyCooldown } from './combat.js';

// 9 (v1.2): hero stage and honey cooldown, previewed champions, per-chapter fever, new bites and level data.
// 10 (v2.0): surge modifier, retries re-roll luck, overlap call premium, lane-identity waves and retuned data.
// 11 (v2.1): acorns never expire, flyers follow the roads, more plots and high ground, tiers, the rally horn.
// 12 (v3): one growing road, uncapped upgrades and per-tower roulette progress.
// 13 (v3 hordes): relocated plots, re-tuned hordes, economy and traits.
// 14 (v3.1): re-seated sites, roulette points, the forest's push (wave.pressure).
export const RULES_VERSION=14;
// The RNG state a retry resumes from (v2): fixed by the checkpoint's state and the run's retry count.
export const retrySeed=(rng,retries)=>(Math.imul((rng^Math.imul(retries,0x9e3779b1))>>>0,2246822519)^0x5bd1e995)>>>0 || 1;
export const MAX_COUNTER = 2 ** 40;
export const validRecordSeconds = value => Number.isFinite(value) && value >= 0 && value <= MAX_COUNTER * DT;
export const validEndlessWave = value => Number.isSafeInteger(value) && value >= 0 && value <= MAX_COUNTER;
const statCounters = ['kills', 'leaks', 'collected', 'autoCollected', 'stolen', 'combo', 'bestCombo'];
const chapterCounters = ['kills', 'leaks', 'collected'];

// Combat, economy and perks update these shared rows directly. Bound writes on
// the live rows so events, checkpoint capture and JSON readers see the same value.
const boundedRows = new WeakSet();
function boundFields(row, fields) {
  if (boundedRows.has(row)) return;
  for (const key of fields) {
    let value = row[key];
    Object.defineProperty(row, key, {
      enumerable: true, configurable: true,
      get() { return value; },
      set(next) { value = next === null ? null : Math.min(MAX_COUNTER, next); },
    });
  }
  boundedRows.add(row);
}
export function bindCheckpointCounters(c) {
  const s = c.s;
  boundFields(s.stats, statCounters);
  boundFields(s.stats.chapterStats, chapterCounters);
  boundFields(s.hero, ['level']);
  boundFields(s.perks, ['pending']);
  if (s.mode === 'endless') boundFields(s.wave, ['next']);
  for (const tower of s.towers) {
    boundFields(tower, ['kills', 'invested']);
    boundFields(towerMemory(c, tower), ['pulses']);
  }
}

// cp.wave.next is the global wave to replay; cp.wave.latestIndex is the
// zero-based index preceding it in this chapter. On a cleared card next is
// null, latest is the final wave, and the next chapter's gift is still due.
// The upcoming call bonus, tree harvest and spawn RNG rolls
// all happen after capture. gen/tick/chapterTick, autoCarry, crateT, seen
// and everUpgrade preserve the clock, economy and first-time cues.
function freeze(value) {
  if (value && typeof value==='object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
export function capture(c,next,chapterStart=false) {
  const s=c.s,w=s.wave,phase=s.suspended??s;
  const offer=s.perks.offer ? {id:s.perks.offer.id,cards:s.perks.offer.cards.map(card=>card.id)} : c.savedOffer;
  const cp=freeze({
    ...(next===null ? {cleared:s.chapter} : {}),
    gen:s.gen,t:s.t,tick:c.tick,chapterTick:c.chapterTick,rng:c.rng,nextId:c.nextId,chapter:s.chapter,mode:s.mode,difficulty:s.difficulty,
    road:{...s.road},money:s.money,barn:{hp:s.barn.hp,maxHp:s.barn.maxHp},
    fever:{...s.fever},feverGrace:c.feverGrace,rain:clone(c.rain),skippedCountdown:c.skippedCountdown,
    hero:{level:s.hero.level,xp:s.hero.xp,ult:Math.min(1,s.hero.ult+(c.cast?.crateCharge??0)),stage:s.hero.stage,honeyCd:s.hero.honeyCd,rallyCd:s.hero.rallyCd,logCd:s.hero.logCd},
    towers:s.towers.map(t=>({ id:t.id,plotId:t.plotId,type:t.type,level:t.level,stars:t.stars,branch:t.branch,branchId:t.branchId,invested:t.invested,
      traits:clone(t.traits),rollPity:t.rollPity,traitOffer:clone(t.traitOffer),overdrive:t.overdrive,buildT:t.buildT,
      dmgDealt:t.dmgDealt,kills:t.kills,targetMode:t.targetMode,cooldown:towerMemory(c,t).cooldown,pulses:towerMemory(c,t).pulses,
      chapterDamage:towerMemory(c,t).chapterDamage })),
    plots:s.plots.map(p=>({id:p.id,towerId:p.towerId,paid:p.paid,payCarry:p.payCarry})),
    perks:{owned:clone(s.perks.owned),rerolls:s.perks.rerolls,pending:s.perks.pending,...(offer && {offer})},
    wave:{latest:w.latest,latestIndex:w.latestIndex,next,hpMul:w.hpMul,pressure:w.pressure??1,mod:w.mod,nextMod:w.nextMod,nextChampions:(w.nextChampions??[]).map(slot=>[...slot])},
    waveStart:c.waveStart??null,
    ...(!c.waveStart && phase.phase==='build' && {buildLeft:phase.phaseT}),
    stats:clone(s.stats),endless:clone(s.endless),unlocked:[...s.unlocked],openPaths:[...s.openPaths],seen:[...c.seen],
    autoCarry:c.autoCarry,coinCarry:{...c.coinCarry},crateT:c.crateT,everUpgrade:c.everUpgrade,
  });
  c.cp.wave=cp; c.emit('checkpoint',{kind:'wave'});
  if (chapterStart || next===null || (next===firstGlobal(c) && (!c.cp.chapter || c.cp.chapter.chapter!==s.chapter))) {
    c.cp.chapter=cp; c.emit('checkpoint',{kind:'chapter'});
  }
}

function need(ok) { if (!ok) throw Error('badSave'); }
const whole=(value,min=0)=>Number.isSafeInteger(value)&&value>=min&&value<=MAX_COUNTER;
const num=(value,min=0)=>Number.isFinite(value)&&value>=min;
const has=(obj,key)=>typeof key==='string' && Object.hasOwn(obj,key);
export const validRunId=id=>typeof id==='string' && /^[a-z0-9]{8,40}$/.test(id);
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
const traitCatalog=new Map(TOWER_TRAITS.map(trait=>[trait.id,trait]));
function validateTraits(t,ids) {
  const eligible=id=>{
    const trait=traitCatalog.get(id);
    return trait?.family===t.type && (!trait.branch || (t.level>=4 && trait.branch===t.branch));
  };
  // Earlier rules-12 checkpoints and practice garrisons have no roulette fields.
  const traits=t.traits===undefined ? [] : t.traits;
  need(Array.isArray(traits));
  uniqueStrings(traits.map(row=>row.id),eligible);
  for (const row of traits) need(whole(row.stacks,1) && row.stacks<=traitCatalog.get(row.id).max);
  need(t.rollPity===undefined || (whole(t.rollPity) && t.rollPity<=4));
  if (t.traitOffer==null) return;
  const {offerId,options}=t.traitOffer;
  need(whole(offerId,1) && offerId<=MAX_ID && !ids.has(offerId));
  ids.add(offerId);
  uniqueStrings(options,id=>eligible(id) && (traits.find(row=>row.id===id)?.stacks??0)<traitCatalog.get(id).max);
  need(options.length===2);
}
function validateCheckpoint(c,cp) {
  need(cp && (cp.mode==='story'||cp.mode==='endless') && whole(cp.chapter,1) && cp.chapter<=c.data.CHAPTERS.length);
  need(has(DIFFICULTY,cp.difficulty) && whole(cp.gen) && whole(cp.tick) && validRecordSeconds(cp.t) && whole(cp.chapterTick) && cp.chapterTick<=cp.tick);
  need(whole(cp.nextId,1) && cp.nextId<=MAX_ID && whole(cp.rng) && cp.rng<=0xffffffff && whole(cp.money) && cp.money<=MAX_MONEY);
  need(num(cp.barn.hp) && num(cp.barn.maxHp,1) && cp.barn.hp<=cp.barn.maxHp);
  need(whole(cp.hero.level,1) && num(cp.hero.xp) && cp.hero.xp<xpNext(c,cp.hero.level) && num(cp.hero.ult) && cp.hero.ult<=1);
  // Evolutions follow the level; a saved stage may lag (restore promotes it) but never lead.
  need(whole(cp.hero.stage) && cp.hero.stage<=stageFor(cp.hero.level) && num(cp.hero.honeyCd) && cp.hero.honeyCd<=HONEY.cooldown
    && num(cp.hero.rallyCd) && cp.hero.rallyCd<=RALLY.cooldown && num(cp.hero.logCd) && cp.hero.logCd<=LOGROLL.cooldown);
  need(num(cp.autoCarry) && cp.autoCarry<1 && num(cp.crateT) && typeof cp.everUpgrade==='boolean');
  need(cp.coinCarry && typeof cp.coinCarry==='object' && !Array.isArray(cp.coinCarry) &&
    Object.entries(cp.coinCarry).every(([type,value])=>has(ENEMIES,type) && num(value) && value<1));
  need(num(cp.fever.gauge) && cp.fever.gauge<=1 && num(cp.fever.t) && cp.fever.t<=FEVER.duration);
  need(num(cp.feverGrace) && cp.feverGrace<=FEVER.grace);
  need(validEndlessWave(cp.endless.wave) && whole(cp.perks.rerolls) && cp.perks.rerolls<=1 && whole(cp.perks.pending));
  const first=cp.mode==='endless'?ENDLESS.offset+1:1+c.data.WAVES.slice(0,cp.chapter-1).reduce((n,ch)=>n+ch.length,0);
  const w=cp.wave;
  for (const mod of [w.mod,w.nextMod]) need(mod===null || (cp.chapter>=WAVE.lateModFrom ? WAVE.lateMods : WAVE.mods).includes(mod));
  need(!(w.mod && w.nextMod) && !(w.next===null && w.nextMod));
  need(whole(w.latest) && whole(w.latestIndex,-1) && num(w.hpMul,Number.MIN_VALUE));
  need(w.pressure===undefined || (num(w.pressure,1) && w.pressure<=PRESSURE.cap));
  if (cp.cleared!==undefined) {
    need(cp.mode==='story' && cp.cleared===cp.chapter && cp.chapter<c.data.CHAPTERS.length);
    need(w.next===null && w.latestIndex===c.data.WAVES[cp.chapter-1].length-1 && w.latest===first+w.latestIndex);
  } else {
    const repeated = cp.mode==='endless' && w.latest===MAX_COUNTER && w.next===MAX_COUNTER;
    need(whole(w.next,first) && w.latestIndex===w.next-first-(repeated ? 0 : 1));
    need(cp.mode==='endless'?cp.chapter===c.data.CHAPTERS.length:w.next<first+c.data.WAVES[cp.chapter-1].length);
    need(repeated || w.latest===w.next-1 || (w.latest===0 && w.latestIndex===-1));
  }
  const ch=c.data.CHAPTERS[cp.chapter-1];
  const buildTime=cp.mode==='endless'?ENDLESS.buildTime:(ch.buildTime??WAVE.build);
  const countdown=w.next!==null && w.latestIndex>=0 ? ch.countdown : 0;
  need(num(cp.skippedCountdown) && cp.skippedCountdown<=Math.max(0,countdown-WAVE.autoNext));
  // A rain earned in the previous chapter's last wave can still be falling when the next chapter opens
  // (it pauses on the clear card and lasts CRATE.rainTime s), so an opening allows that chapter's purse too.
  let purse=cratePurse(c,w.latest,cp.chapter);
  if (cp.mode==='story' && cp.cleared===undefined && w.latestIndex===-1 && cp.chapter>1)
    purse=Math.max(purse,cratePurse(c,w.latest,cp.chapter-1));
  need(validRain(cp.rain,purse));
  // The champion plan (D6): at most maxChamps distinct, eligible spawn slots of the next story wave.
  // undefined means not planned yet (a hand-made practice checkpoint); it is planned at the next preview.
  if (w.nextChampions!==undefined) {
    need(Array.isArray(w.nextChampions) && w.nextChampions.length<=WAVE.maxChamps);
    if (w.nextChampions.length) {
      const wave=cp.mode==='story' && w.next!==null ? c.data.WAVES[cp.chapter-1][w.next-first] : null;
      need(championWave(c,w.next,wave,cp.mode));
      const seen=new Set();
      for (const slot of w.nextChampions) {
        need(Array.isArray(slot) && slot.length===2 && whole(slot[0]) && whole(slot[1]) && slot[0]<wave.groups.length);
        const g=wave.groups[slot[0]], key=slot.join(':');
        // The saved run's seed: c.s.run is only replaced after validation.
        const lane=w.nextMod==='surge'?surgeLane(c,w.next,wave.groups,c.validatingSeed):null;
        need(championEligible(g) && slot[1]<groupCount(c,g,w.nextMod,cp.chapter,lane) && !seen.has(key));
        seen.add(key);
      }
    }
  }
  if (cp.buildLeft!==undefined) need(cp.waveStart===null && w.next===first && num(cp.buildLeft) && cp.buildLeft<=buildTime);
  if (cp.waveStart===null) {
    need(cp.skippedCountdown===0);
  } else {
    const {called,bonus}=cp.waveStart;
    need(w.next!==null && typeof called==='boolean' && whole(bonus));
    const skippedBonus=earlyBonus(w,cp.skippedCountdown);
    // An overlap call (v2) may pay COIN.overlapMul× the countdown bonus.
    const maxBonus=Math.floor(earlyBonus(w,w.next===first?buildTime:countdown)*COIN.overlapMul);
    need(called ? bonus>=skippedBonus && bonus<=maxBonus : bonus===skippedBonus);
  }
  need(cp.endless.current===(cp.mode==='endless'?w.latestIndex+1:0) && cp.endless.wave>=cp.endless.current);
  uniqueStrings(cp.seen,id=>has(ENEMIES,id)); uniqueStrings(cp.unlocked,id=>has(TOWERS,id));
  uniqueStrings(cp.openPaths,id=>c.paths.has(id));
  const road=chapterRoad(c,cp.chapter);
  need(cp.road?.pathId===road.pathId && cp.road.spawnD===road.spawnD && cp.road.endD===road.endD && cp.openPaths.includes(road.pathId));
  const plotIds=new Set(c.data.MAP.plots.map(p=>p.id)), ids=new Set();
  need(Array.isArray(cp.plots) && cp.plots.length===plotIds.size);
  const plots=new Map();
  for (const p of cp.plots) {
    need(plotIds.has(p.id) && !plots.has(p.id) && whole(p.paid) && num(p.payCarry) && p.payCarry<1);
    plots.set(p.id,p);
  }
  need(Array.isArray(cp.towers));
  for (const t of cp.towers) {
    const p=plots.get(t.plotId);
    need(p && p.towerId===t.id && whole(t.id,1) && t.id<=MAX_ID && !ids.has(t.id));
    ids.add(t.id);
    need(cp.unlocked.includes(t.type) && has(TOWERS,t.type) && whole(t.level,1) && t.level<=MAX_MONEY && whole(t.invested));
    need(t.stars===undefined || (whole(t.stars) && t.stars<=LUCK.maxStars));
    need(t.overdrive===undefined || (num(t.overdrive) && t.overdrive<=PAD.boostCap));
    need(t.buildT===undefined || num(t.buildT));
    need(t.branch===null || ((t.branch==='A'||t.branch==='B') && t.level>=3));
    need(t.level>=4 ? t.branch && t.branchId===TOWERS[t.type].branches[t.branch].id : t.branchId===null);
    validateTraits(t,ids);
    const limit=t.branch && TOWERS[t.type].branches[t.branch].limit;
    if (limit!=null) need(cp.towers.filter(other=>other.type===t.type && other.branch===t.branch).length<=limit);
    need(num(t.dmgDealt) && num(t.chapterDamage) && whole(t.kills) && num(t.cooldown) && whole(t.pulses) && ['first','strong','close','last'].includes(t.targetMode));
  }
  for (const p of cp.plots) need(p.towerId===null ? p.paid===0 && p.payCarry===0 : cp.towers.some(t=>t.plotId===p.id && t.id===p.towerId));
  need(Array.isArray(cp.perks.owned));
  uniqueStrings(cp.perks.owned.map(o=>o.id),id=>c.cards.has(id));
  for (const o of cp.perks.owned) need(whole(o.stacks,1) && o.stacks<=c.cards.get(o.id).max);
  if (cp.perks.offer!==undefined) {
    const {id,cards}=cp.perks.offer;
    need(cp.perks.pending>0 && whole(id,1) && id<=MAX_ID && !ids.has(id));
    uniqueStrings(cards,key=>c.cards.has(key));
    need(cards.length>0 && cards.length<=PERK_RULE.cards);
  }
  const stats=cp.stats;
  for (const k of statCounters) need(whole(stats[k]));
  for (const k of chapterCounters) need(whole(stats.chapterStats[k]));
  need(num(stats.dmgDealt) && num(stats.chapterStats.dmgDealt));
  need(Array.isArray(stats.chapterTimes) && stats.chapterTimes.every(validRecordSeconds));
  for (const picks of [stats.picks,stats.chapterStats.picks]) need(Array.isArray(picks) && picks.every(id=>id==='acornBag'||c.cards.has(id)));
  const mvp=stats.chapterStats.mvp;
  if (mvp!==null) need(mvp && whole(mvp.towerId,1) && has(TOWERS,mvp.family) && num(mvp.dmgDealt));
}
export function readSave(c,save) {
  try {
    json({v:save.v,rules:save.rules,run:save.run,checkpoints:save.checkpoints},new Set());
    need(save.v===1 && save.rules===RULES_VERSION);
    const r=save.run;
    need(r.id===undefined || validRunId(r.id));
    need(whole(r.seed) && r.seed<=0xffffffff && has(DIFFICULTY,r.startDifficulty) && has(DIFFICULTY,r.difficulty));
    need(typeof r.assisted==='boolean' && typeof r.practice==='boolean' && whole(r.retries) && DIFFICULTY[r.difficulty].rank<=DIFFICULTY[r.startDifficulty].rank);
    need(r.endlessBest===undefined || validEndlessWave(r.endlessBest));
    need(typeof r.seenElite==='boolean');
    const cp=clone(save.checkpoints);
    need(cp && (cp.wave||cp.chapter));
    c.validatingSeed=r.seed;
    for (const value of [cp.wave,cp.chapter]) if (value!==null) {
      // The practice launcher builds a chapter opening from a fresh chapter-one checkpoint.
      if (r.practice && value.tick===0 && value.wave.latestIndex===-1 && value.wave.nextChampions===undefined)
        value.road=chapterRoad(c,value.chapter);
      validateCheckpoint(c,value);
    }
    if (cp.chapter && cp.wave) need(cp.chapter.mode===cp.wave.mode && cp.chapter.chapter===cp.wave.chapter && cp.chapter.cleared===cp.wave.cleared);
    c.cp={wave:freeze(cp.wave),chapter:freeze(cp.chapter)}; c.s.run=clone(r);
  } catch { throw Error('badSave'); }
  finally { c.validatingSeed=undefined; }
}
export function restore(c,cp,reason,from) {
  const s=c.s,run=s.run,gen=Math.min(MAX_COUNTER,Math.max(s.gen,cp.gen)+1);
  c.events.length=0; c.emit('reset',{gen,reason});
  c.acc=0; c.mx=c.mz=0; c.padId=null; c.sellHold=null; c.todoLines=[]; c.heroCooldown=0; c.cast=null; c.deaths.length=0;
  c.killWindow.length=0; c.lastMultiKillTick=null; c.airLeak=null; c.resistSeen={};
  c.tick=cp.tick; c.chapterTick=cp.chapterTick; c.rng=cp.rng; c.nextId=cp.nextId; c.crateT=cp.crateT;
  s.fever={...cp.fever}; c.feverGrace=cp.feverGrace; c.rain=clone(cp.rain);
  c.skippedCountdown=cp.skippedCountdown;
  c.replayCountdown=!cp.cleared && (cp.waveStart!==null || cp.wave.latestIndex>=0);
  c.waveStart=cp.waveStart ?? (c.replayCountdown ? {called:false,bonus:0} : null);
  c.autoCarry=cp.autoCarry; c.coinCarry=Object.assign(Object.create(null),cp.coinCarry); c.everUpgrade=cp.everUpgrade; c.comboT=0; c.pickT=0; c.streak=0; c.seen=new Set(cp.seen);
  c.enemyById.clear(); c.towerById.clear(); c.waveById.clear(); c.grid.clear(); c.coinGrid.clear();
  s.gen=gen; s.t=cp.t; s.chapter=cp.chapter; s.mode=cp.mode; s.difficulty=run.difficulty;
  s.barn.maxHp=s.mode==='endless'?ENDLESS.barn:DIFFICULTY[s.difficulty].barn;
  s.barn.hp=Math.min(s.barn.maxHp,cp.barn.hp+Math.max(0,s.barn.maxHp-cp.barn.maxHp)); s.barn.hitT=null;
  let retryGift=0;
  if (from==='wave' && s.mode==='story') {
    s.barn.hp=Math.max(s.barn.hp,s.barn.maxHp*WAVE.retryBarnFloor);
    // v2.1: supply acorns for the new attempt. Saved with the refill before the replay begins, so a
    // reload of this attempt keeps both and the next retry adds again.
    retryGift=WAVE.retryGift?.[s.chapter-1]??0;
    cp=Object.freeze({...cp,difficulty:s.difficulty,money:Math.min(MAX_MONEY,cp.money+retryGift),
      barn:Object.freeze({hp:s.barn.hp,maxHp:s.barn.maxHp})});
  }
  s.money=cp.money; s.stats=clone(cp.stats); s.endless=clone(cp.endless);
  if (retryGift) c.emit('retryGift',{amount:retryGift});
  if (s.mode==='endless') s.endless.wave=Math.max(s.endless.wave,run.endlessBest??0);
  s.unlocked=[...cp.unlocked]; s.openPaths=[...cp.openPaths];
  openRoad(c,cp.road);
  s.enemies.length=s.bosses.length=s.projectiles.length=s.coins.length=s.crates.length=s.towers.length=s.pools.length=s.logs.length=0;
  // No cone survives a restore, so cast ids restart and a replay matches a fresh load.
  c.ultLedger=c.prevUltLedger=null; c.castSeq=0;
  const opening=cp.wave.latestIndex===-1 && (s.mode==='endless' || s.chapter===1);
  const [x,z]=opening ? c.data.MAP.heroStart : startPoint(c,cp.cleared ? cp.chapter+1 : cp.chapter);
  Object.assign(s.hero,{...cp.hero,x,z,yaw:0,speed:0,moving:false,xpNext:xpNext(c,cp.hero.level),ultReady:cp.hero.ult>=1,
    casting:0,throwT:99,padPlotId:null,padDwell:0,armT:0,stage:stageFor(cp.hero.level),rallyT:0,logCdMax:LOGROLL.cooldown});
  // Earlier rules-12 checkpoints could charge or cast these skills in the opening chapters.
  if (!s.skills.includes('ult')) { s.hero.ult=0; s.hero.ultReady=false; }
  if (!s.skills.includes('rally')) s.hero.rallyCd=0;
  if (!s.skills.includes('logRoll')) s.hero.logCd=0;
  c.savedOffer=cp.perks.offer ?? null;
  s.perks={...clone(cp.perks),offer:null}; s.suspended=null;
  for (const row of cp.plots) {
    const p=c.plotById.get(row.id);
    p.towerId=row.towerId; p.paid=row.paid; p.payCarry=row.payCarry; p.open=s.mode==='endless'||p.chapter<=s.chapter;
  }
  refresh(c); s.hero.honeyCdMax=honeyCooldown(c); s.hero.rallyCdMax=rallyCooldown(c);
  for (const saved of cp.towers) {
    const { cooldown,pulses,chapterDamage,...row }=saved, p=c.plotById.get(row.plotId);
    const t={...row,traits:clone(row.traits??[]),rollPity:row.rollPity??0,traitOffer:clone(row.traitOffer??null),
      stars:row.stars??0,x:p.x,z:p.z,yaw:0,targetId:null,fireT:99,beams:[],stunned:0,disabled:0,wakeDwell:0,cheered:false,buffed:false,
      overdrive:row.overdrive??0,range:0,buildT:row.buildT??PAD.buildGrace};
    s.towers.push(t); c.towerById.set(t.id,t);
    Object.assign(towerMemory(c,t),{cooldown,pulses,chapterDamage});
  }
  auras(c);
  // The surge lanes are derived (seed + wave index); preview() fills nextSurge again.
  s.wave={...clone(cp.wave),total:s.mode==='endless'?null:c.data.WAVES[s.chapter-1].length,nextIn:WAVE.retry,running:[],canCall:false,callBonus:0,preview:[],
    surge:null,nextSurge:null};
  if (reason==='retry') {
    run.retries=Math.min(MAX_COUNTER,run.retries+1); c.cp.wave=cp;
    // v2: a retry is a fresh roll of the dice. The saved wave (its modifier, surge lane and crowned
    // champions) stays; crits, drops, toads, crates and later waves' modifiers roll again.
    c.rng=retrySeed(cp.rng,run.retries);
  }
  if (cp.cleared) {
    nextChapter(c);
  } else if (c.replayCountdown) {
    c.phase('countdown'); preview(c); callState(c);
  } else if (cp.buildLeft!==undefined) {
    c.phase('build',cp.buildLeft); s.wave.nextIn=cp.buildLeft;
    preview(c);
    if (s.perks.pending) levels(c);
    callState(c);
  } else if (opening) {
    chapter(c,true,cp.wave.nextMod,cp.wave.nextChampions);
  } else if (reason==='load' && c.holdIntro && s.run.practice && cp.tick===0) {
    // A fresh ?chapter=N jump starts at that chapter's briefing, before the build timer starts.
    s.wave.nextIn=null; preview(c); c.phase('chapterIntro',WAVE.intro); callState(c);
  } else {
    preview(c); finishIntro(c);
  }
  if (reason==='retry' && !cp.cleared) c.emit('checkpoint',{kind:'wave'});
}
