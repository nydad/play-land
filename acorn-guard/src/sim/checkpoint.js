import { MAP } from '../data/map.js';
import { ENDLESS_MAP, forestLayout, plotFrom } from '../data/endless-forest.js';
import { TOWERS } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { COIN, DIFFICULTY, DT, WAVE, ENDLESS, PERK_RULE, FEVER, LUCK, PAD, HONEY, RALLY, LOGROLL, STAR, SKILL_CHAPTER, SLOT, retryGiftOf } from '../data/constants.js';
import { STORY_ADAPT } from '../data/story-adapt.js';
import { endlessStage } from '../data/late.js';
import { chapter, nextChapter, resetBurrows, featuresReset, waveCount, lastIndex, firstGlobal, finishIntro, finishVictory, preview, callState, earlyBonus, championWave, championEligible, groupCount, surgeLane } from './waves.js';
import { shuffledWave } from './roads.js';
import { MAX_ID, MAX_MONEY, MAX_COUNTER, clone, startPoint } from './world.js';
import { levels, refresh, xpNext, stageFor } from './perks.js';
import { auras, towerMemory, GROWTH_KEYS } from './towers.js';
import { countdownBefore, breatherBefore } from './omen.js';
import { validRain, crateMaxPurse, giftOwed } from './economy.js';
import { honeyCooldown, rallyCooldown } from './combat.js';
import { starPool, starUps, BUFF_KEYS, noBuffs } from './luck.js';
import { growing, resetForest, springBoard, springGroups } from './forest.js';
import { strengthAt } from '../data/campaigns.js';
import { ENDLESS_PAY } from '../data/endless-pay.js';
import { retryGiftFor } from '../data/v6/index.js';
import { COMBINE } from '../data/v6/combine.js';
import { milestoneAt } from './hunt.js';
import { hordesReset } from './horde.js';
import { aimAllowed, openingTime, retryIn } from './feel.js';

// 9 (v1.2): hero stage and honey cooldown, previewed champions, per-chapter fever, new bites and level data.
// 10 (v2.0): surge modifier, retries re-roll luck, overlap call premium, lane-identity waves and retuned data.
// 11 (v2.1): acorns never expire, flyers follow the roads, more plots and high ground, tiers, the rally horn, the leaf
// trap replaces the lantern, moles bob on one beat.
// 12 (v2.2): roads merge into one stem (Y), star upgrades.
// 13: eight six-wave stages on the compact four-road map.
// 14: the junction garrisons. 3.0.9 grew the story to twenty stages (late.js) without a new version:
// stages 1-8 and the endless forest are unchanged, so every rule-14 save, an old stage-8 clear included (it now continues
// into stage 9), still loads.
export const RULES_VERSION=14;
// 3.0.9 (no new rules version): checkpoints may carry `buffs` (the supply slot's run-wide buffs); a save without them has none.
// 3.6.0: and a leader's mark's fever in the endless forest (ENDLESS_PAY.mark.fever).
// 3.6.0 진짜 보급 슬롯: and `slotPity` {jackpotIn} (sim/luck.js rollSlot), once the run has opened a crate under the new slot table.
const MAX_FEVER=Math.max(FEVER.duration,SLOT.feverTime*Math.max(...SLOT.tiers.map(t=>t.mul)),ENDLESS_PAY.mark.fever);
// The RNG state a retry resumes from (v2): fixed by the checkpoint's state and the run's retry count.
export const retrySeed=(rng,retries)=>(Math.imul((rng^Math.imul(retries,0x9e3779b1))>>>0,2246822519)^0x5bd1e995)>>>0 || 1;
export { MAX_COUNTER };
export const validRecordSeconds = value => Number.isFinite(value) && value >= 0 && value <= MAX_COUNTER * DT;
export const validEndlessWave = value => Number.isSafeInteger(value) && value >= 0 && value <= MAX_COUNTER;
const statCounters = ['kills', 'leaks', 'collected', 'autoCollected', 'stolen', 'combo', 'bestCombo'];
const chapterCounters = ['kills', 'leaks', 'collected'];

// cp.wave.next is the global wave to replay; cp.wave.latestIndex is the
// zero-based index preceding it in this chapter. On a cleared card next is
// null, latest is the final wave, and the next chapter's gift is still due.
// The upcoming call bonus and spawn RNG rolls
// all happen after capture. gen/tick/chapterTick, autoCarry, crateT, seen
// and everUpgrade preserve the clock, economy and first-time cues.
function freeze(value) {
  if (value && typeof value==='object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
function savedPerks(c) {
  const {offer, ...rest}=c.s.perks;
  // 3.6.0: the forest's gift's hand says so (gift: its milestone wave), so a reload shows it as the gift's.
  const hand=offer ? {id:offer.id,cards:offer.cards.map(card=>card.id),...(offer.gift && {gift:offer.gift}),...(offer.free && {free:true})} : c.savedOffer;
  return {...clone(rest),...(hand && {offer:hand})};
}

// Older retry points keep earned hands and completed decisions. The level watermark
// prevents replaying the same XP from minting a second entitlement.
export function rememberCards(c, gift=0) {
  const perks=freeze(savedPerks(c)), s=c.s;
  for (const key of ['wave','chapter']) {
    const cp=c.cp[key];
    if (!cp) continue;
    c.cp[key]=freeze({...cp,perks,money:Math.min(MAX_MONEY,cp.money+gift),
      stats:{...cp.stats,picks:[...s.stats.picks],chapterStats:{...cp.stats.chapterStats,picks:[...s.stats.chapterStats.picks]}}});
  }
}
function savedBoard(c) {
  const s=c.s;
  return {
    towers:s.towers.map(t=>{
      const m=towerMemory(c,t);
      return {id:t.id,plotId:t.plotId,type:t.type,level:t.level,stars:t.stars,ordinary:t.ordinary??0,starUps:clone(starUps(t)),
        ...(t.levelRoll && {levelRoll:{...t.levelRoll}}),branch:t.branch,branchId:t.branchId,invested:t.invested,
        overdrive:t.overdrive,buildT:t.buildT,dmgDealt:t.dmgDealt,kills:t.kills,targetMode:t.targetMode,
        cooldown:m.cooldown,pulses:m.pulses,chapterDamage:m.chapterDamage,
        ...(m.chapterDamage || m.chapterKills ? {chapterKills:m.chapterKills} : {})};
    }),
    plots:s.plots.map(p=>({id:p.id,towerId:p.towerId,paid:p.paid,payCarry:p.payCarry,...(p.selectedFamily && {selectedFamily:p.selectedFamily})})),
  };
}
// 3.6.0 진짜 보급 슬롯: a checkpoint carries the slot pity (sim/luck.js rollSlot) once the run has one; a checkpoint without it (before the first crate
// under the new table, or a save from before) restores none.
const slotPityOf=s=>s.slotPity ? {slotPity:{jackpotIn:s.slotPity.jackpotIn}} : {};
// Spins commit the entire purchase (including its branch and prior pad payments) to
// both retry points. Earnings already in this wallet are withheld during wave replay.
export function settleBoard(c) {
  // 3.6.0: the slot pity goes with the buffs it paid (sim/luck.js rollSlot): a 777's buffs committed here keep its spent pity on a retry.
  const update=freeze({...savedBoard(c),buffs:{...noBuffs(),...c.s.buffs},...slotPityOf(c.s),money:c.s.money,rng:c.rng,nextId:c.nextId,
    prepaidIncome:Math.max(c.income??0,c.prepaidIncome??0),everUpgrade:c.everUpgrade});
  for (const key of ['wave','chapter']) if (c.cp[key]) c.cp[key]=Object.freeze({...c.cp[key],...update});
}
export function capture(c,next,chapterStart=false) {
  const s=c.s,w=s.wave,phase=s.suspended??s,owed=c.v6 ? giftOwed(c) : 0;
  const cp=freeze({
    ...(next===null ? {cleared:s.chapter} : {}),
    gen:s.gen,t:s.t,tick:c.tick,chapterTick:c.chapterTick,rng:c.rng,nextId:c.nextId,chapter:s.chapter,mode:s.mode,difficulty:s.difficulty,
    money:Math.min(MAX_MONEY,s.money+owed),income:(c.income??0)+owed,prepaidIncome:c.prepaidIncome??0,barn:{hp:s.barn.hp,maxHp:s.barn.maxHp},
    fever:{...s.fever},buffs:{...noBuffs(),...s.buffs},...slotPityOf(s),feverGrace:c.feverGrace,rain:clone(c.rain),skippedCountdown:c.skippedCountdown,
    hero:{level:s.hero.level,xp:s.hero.xp,ult:Math.min(1,s.hero.ult+(c.cast?.crateCharge??0)),stage:s.hero.stage,honeyCd:s.hero.honeyCd,rallyCd:s.hero.rallyCd,logCd:s.hero.logCd},
    ...savedBoard(c),
    perks:savedPerks(c),
    wave:{latest:w.latest,latestIndex:w.latestIndex,next,hpMul:w.hpMul,mod:w.mod,nextMod:w.nextMod,nextChampions:(w.nextChampions??[]).map(slot=>[...slot])},
    waveStart:c.waveStart??null,
    ...(!c.waveStart && phase.phase==='countdown' && {countdownLeft:w.nextIn}),
    ...(!c.waveStart && phase.phase==='build' && {buildLeft:phase.phaseT}),
    // 3.7.0: 3.6.0's readSave rejects a species it does not know, so the spring rows (data/enemies.js spring: the swallow, the eagle) stay out of
    // a checkpoint. The cost: after a retry or a load the swallow's intro shows once more, and under one acorn of its carry is dropped.
    // 3.8.0 봄숲: a 2부 save keeps them (no older build reads acorn-guard-spring-v1).
    stats:clone(s.stats),endless:clone(s.endless),unlocked:[...s.unlocked],openPaths:[...s.openPaths],seen:[...c.seen].filter(id=>c.rules?.deal || !ENEMIES[id]?.spring),
    autoCarry:c.autoCarry,coinCarry:Object.fromEntries(Object.entries(c.coinCarry).filter(([id])=>c.rules?.deal || !ENEMIES[id]?.spring)),crateT:c.crateT,everUpgrade:c.everUpgrade,
    // v2.1: the same wave saved again during its replay keeps the supply step its retries have reached.
    ...(c.cp.wave?.retried && c.cp.wave.wave.next===next && c.cp.wave.chapter===s.chapter && c.cp.wave.mode===s.mode && {retried:c.cp.wave.retried}),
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
const sameList=(a,b)=>Array.isArray(a) && a.length===b.length && a.every((v,i)=>v===b[i]);
function uniqueStrings(values,valid) {
  need(Array.isArray(values) && new Set(values).size===values.length && values.every(valid));
}
// 4.0.0 풍차 언덕: the local wave (1-based) whose 2부 board a checkpoint shows: the latest board of the waves up to its next one (its stage's last once
// cleared) that opens exactly cp.openPaths (sim/forest.js springBoard: the deal after that wave's burrow moves), named by the wave it came with (1,
// or its move's wave: what the live run's c.springWave holds); 0 when none does. Nothing about a move is saved: a load finds c.springWave here.
export function boardWaveOf(c,cp) {
  const first=1+c.data.WAVES.slice(0,cp.chapter-1).reduce((n,ch)=>n+ch.length,0), upto=cp.wave.next===null ? waveCount(c,cp.chapter) : cp.wave.next-first+1;
  for (let w=upto;w>=1;w--) {
    const board=springBoard(c,cp.chapter,w);
    if (!sameList(cp.openPaths,board.openPaths)) continue;
    while (w>1 && springBoard(c,cp.chapter,w-1)===board) w--;
    return w;
  }
  return 0;
}
// A wave's first global index, as the run counts them.
const firstIndex=(c,cp)=>cp.mode==='endless'?ENDLESS.offset+1:1+c.data.WAVES.slice(0,cp.chapter-1).reduce((n,ch)=>n+ch.length,0);
function championPlan(c,cp,first) {
  const w=cp.wave, spring=!!c.rules?.deal;
  // The champion plan (D6): at most maxChamps distinct, eligible spawn slots of the next story wave.
  // undefined means not planned yet (a hand-made practice checkpoint); it is planned at the next preview.
  if (w.nextChampions!==undefined) {
    need(Array.isArray(w.nextChampions) && w.nextChampions.length<=WAVE.maxChamps);
    if (w.nextChampions.length) {
      const authored=cp.mode==='story' && w.next!==null ? c.data.WAVES[cp.chapter-1][w.next-first] : null;
      need(championWave(c,w.next,authored,cp.mode,cp.chapter));
      // 3.3.0 길 섞기: the wave is read as it will be played (the saved run's seed: c.s.run is only replaced after validation), so its surge lane and
      // the file counts that follow are the shuffled layout's. A plan made by an older build names slots of the authored layout: a slot is valid
      // in either, and the spawner leaves out a slot the played layout has no body for.
      const shuffled=shuffledWave(c,authored,{mode:cp.mode,chapter:cp.chapter,seed:c.validatingSeed??c.s.run?.seed,index:w.next,local:w.next-first});
      // 3.8.0 봄숲: and on 2부's dealt heads (waves.js waveSpec), with the save's own seed (4.0.0: the heads of that wave's board).
      const at=w.next-first+1, wave=spring ? springGroups(c,cp.chapter,shuffled,at) : shuffled, written=spring ? springGroups(c,cp.chapter,authored,at) : authored;
      const seen=new Set();
      for (const slot of w.nextChampions) {
        need(Array.isArray(slot) && slot.length===2 && whole(slot[0]) && whole(slot[1]) && slot[0]<wave.groups.length);
        const g=wave.groups[slot[0]], key=slot.join(':');
        const bodies=(spec)=>groupCount(c,spec.groups[slot[0]],w.nextMod,cp.chapter,w.nextMod==='surge'?surgeLane(c,w.next,spec.groups,c.validatingSeed):null);
        need(championEligible(g) && slot[1]<Math.max(bodies(wave),bodies(written)) && !seen.has(key));
        seen.add(key);
      }
    }
  }
}
// What a checkpoint may hold of each crate's rain: crateMaxPurse of its stage, and of the one before while the stage opens.
function rainPurse(c,cp) {
  const w=cp.wave, purse=crateMaxPurse(c,w.latest,cp.chapter);
  // A rain earned in the previous chapter's last wave can still be falling when the next chapter opens
  // (it pauses on the clear card and lasts CRATE.rainTime s), so an opening allows that chapter's purse too.
  return cp.mode==='story' && cp.cleared===undefined && w.latestIndex===-1 && cp.chapter>1 ? Math.max(purse,crateMaxPurse(c,w.latest,cp.chapter-1)) : purse;
}
// 6.1.0: an update may change the waves of the new rules (data/v6), and three things a save holds were measured on the waves it was written with: the
// experience a level asks, the champions named for the next wave, and the rain of a crate. A save of an older build is fitted to today's waves before it is judged,
// instead of being refused: the hero stands one point short of his next level, the plan is made anew at the next preview, and the rain is at most today's purse.
function fitToWaves(c,cp) {
  const next=xpNext(c,cp.hero.level), fit={...cp,wave:{...cp.wave}};
  if (cp.hero.xp>=next && cp.hero.xp<next*2) fit.hero={...cp.hero,xp:next-1};
  try { championPlan(c,cp,firstIndex(c,cp)); } catch { delete fit.wave.nextChampions; }
  const purse=rainPurse(c,cp);
  if (cp.rain && cp.rain.remaining>purse && cp.rain.remaining<=purse*2) fit.rain={...cp.rain,remaining:purse};
  return fit;
}
function validateCheckpoint(c,cp,sites) {
  need(cp && (cp.mode==='story'||cp.mode==='endless') && whole(cp.chapter,1) && cp.chapter<=c.data.CHAPTERS.length);
  // 3.8.0 봄숲: a 2부 checkpoint is a story stage this version contains (readSave sorted a newer one out), on the board its seed deals. 4.0.0: on
  // one of its stage's boards up to its wave (a burrow move may have happened: boardWaveOf).
  const spring=!!c.rules?.deal;
  if (spring) need(cp.mode==='story' && cp.chapter<=c.rules.built && cp.wave && boardWaveOf(c,cp)>0);
  need(has(DIFFICULTY,cp.difficulty) && whole(cp.gen) && whole(cp.tick) && validRecordSeconds(cp.t) && whole(cp.chapterTick) && cp.chapterTick<=cp.tick);
  need(whole(cp.nextId,1) && cp.nextId<=MAX_ID && whole(cp.rng) && cp.rng<=0xffffffff && whole(cp.money) && cp.money<=MAX_MONEY);
  for (const key of ['income','prepaidIncome']) need(cp[key]===undefined || (Number.isSafeInteger(cp[key]) && cp[key]>=0));
  need(num(cp.barn.hp) && num(cp.barn.maxHp,1) && cp.barn.hp<=cp.barn.maxHp);
  need(whole(cp.hero.level,1) && num(cp.hero.xp) && cp.hero.xp<Math.max(xpNext(c,cp.hero.level),cp.hero.level===1 ? c.legacyOpeningPrice??0 : 0) && num(cp.hero.ult) && cp.hero.ult<=1);
  // Evolutions follow the level; a saved stage may lag (restore promotes it) but never lead.
  need(whole(cp.hero.stage) && cp.hero.stage<=stageFor(cp.hero.level) && num(cp.hero.honeyCd) && cp.hero.honeyCd<=HONEY.cooldown
    && num(cp.hero.rallyCd) && cp.hero.rallyCd<=RALLY.cooldown && num(cp.hero.logCd) && cp.hero.logCd<=LOGROLL.cooldown);
  need(num(cp.autoCarry) && cp.autoCarry<1 && num(cp.crateT) && typeof cp.everUpgrade==='boolean');
  // retried (v2.1): how many supply steps this wave's retries have reached; absent before the first.
  need(cp.retried===undefined || (whole(cp.retried,1) && cp.retried<=WAVE.retryGiftSteps && cp.mode==='story'));
  need(cp.coinCarry && typeof cp.coinCarry==='object' && !Array.isArray(cp.coinCarry) &&
    Object.entries(cp.coinCarry).every(([type,value])=>has(ENEMIES,type) && num(value) && value<1));
  need(num(cp.fever.gauge) && cp.fever.gauge<=1 && num(cp.fever.t) && cp.fever.t<=MAX_FEVER);
  if (cp.buffs!==undefined) {
    need(cp.buffs && typeof cp.buffs==='object' && !Array.isArray(cp.buffs) && Object.keys(cp.buffs).length===BUFF_KEYS.length);
    for (const key of BUFF_KEYS) need(num(cp.buffs[key]) && cp.buffs[key]<=SLOT.legacyCap[key]+1e-9);
    need(Number.isInteger(cp.buffs.cheap));
  }
  // 3.6.0 진짜 보급 슬롯: the crates left before the run's first 777 is given (sim/luck.js rollSlot); absent until the first crate opened under the
  // new table, so a save from before has none.
  need(cp.slotPity===undefined || (cp.slotPity && typeof cp.slotPity==='object' && whole(cp.slotPity.jackpotIn) && cp.slotPity.jackpotIn<=SLOT.firstJackpotBy));
  need(num(cp.feverGrace) && cp.feverGrace<=FEVER.grace);
  need(validEndlessWave(cp.endless.wave) && whole(cp.perks.rerolls) && cp.perks.rerolls<=1 && whole(cp.perks.pending));
  const first=firstIndex(c,cp), w=cp.wave;
  // 3.8.0: the late mods by the stage's strength (c.rules.strength: 2부 stage 3 plays 1부 stage 4's windows).
  for (const mod of [w.mod,w.nextMod]) need(mod===null || ((c.rules ? strengthAt(c.rules,cp.chapter) : cp.chapter)>=WAVE.surgeFrom ? WAVE.lateMods : WAVE.mods).includes(mod));
  need(!(w.mod && w.nextMod) && !(w.next===null && w.nextMod));
  need(whole(w.latest) && whole(w.latestIndex,-1) && num(w.hpMul,Number.MIN_VALUE));
  if (cp.cleared!==undefined) {
    need(cp.mode==='story' && cp.cleared===cp.chapter);
    need(w.next===null && w.latestIndex===lastIndex(c,cp.chapter) && w.latest===first+w.latestIndex);
  } else {
    const repeated = cp.mode==='endless' && w.latest===MAX_COUNTER && w.next===MAX_COUNTER;
    need(whole(w.next,first) && w.latestIndex===w.next-first-(repeated ? 0 : 1));
    need(cp.mode==='endless'?cp.chapter===endlessStage(c.data.CHAPTERS.length):w.next<first+waveCount(c,cp.chapter));
    need(repeated || w.latest===w.next-1 || (w.latest===0 && w.latestIndex===-1));
  }
  const ch=c.data.CHAPTERS[cp.chapter-1];
  const ownTime=cp.mode==='endless'?ENDLESS.buildTime:(ch.buildTime??WAVE.build), buildTime=c.v6 ? openingTime(c,cp.chapter,cp.mode,ownTime) : ownTime;
  // 3.2.0 눈보라: the countdown before a late stage's twist wave is the chapter's own plus the breather (sim/omen.js), and the clear-the-field trim
  // leaves the breather alone, so the bounds below are the old ones plus the breather. A save from before (a countdown of at most the chapter's own)
  // is inside them: the new countdown is longer, never shorter.
  const counting=w.next!==null && w.latestIndex>=0;
  const countdown=counting ? countdownBefore(c,cp.chapter,w.next,cp.mode) : 0, breather=counting ? breatherBefore(c,cp.chapter,w.next,cp.mode) : 0;
  need(num(cp.skippedCountdown) && cp.skippedCountdown<=Math.max(0,countdown-breather-WAVE.autoNext));
  need(validRain(cp.rain,rainPurse(c,cp)));
  championPlan(c,cp,first);
  if (cp.buildLeft!==undefined) need(cp.waveStart===null && w.next===first && num(cp.buildLeft) && cp.buildLeft<=buildTime);
  if (cp.waveStart===null) {
    if (cp.countdownLeft===undefined) need(cp.skippedCountdown===0);
    else need(w.next!==null && w.latestIndex>=0 && num(cp.countdownLeft) && cp.countdownLeft+cp.skippedCountdown<=countdown+1e-8);
  } else {
    need(cp.countdownLeft===undefined);
    const {called,bonus,adapt}=cp.waveStart;
    need(w.next!==null && typeof called==='boolean' && whole(bonus));
    // 3.4.3: the acorn factor the wave first met (sim/waves.js startWave), only on a story stage that adapts.
    const table=c.v6?.curve.adapt ?? STORY_ADAPT;
    need(adapt===undefined || (cp.mode==='story' && num(adapt) && adapt>=1 && (c.v6 || (cp.chapter>=table.from && adapt<=table.cap))));
    const skippedBonus=earlyBonus(w,cp.skippedCountdown);
    // An overlap call (v2) may pay COIN.overlapMul× the countdown bonus.
    const maxBonus=Math.floor(earlyBonus(w,w.next===first?buildTime:countdown)*COIN.overlapMul);
    need(called ? bonus>=skippedBonus && bonus<=maxBonus : bonus===skippedBonus);
  }
  need(cp.endless.current===(cp.mode==='endless'?w.latestIndex+1:0) && cp.endless.wave>=cp.endless.current);
  // 3.6.0 대장 사냥 표식 (sim/hunt.js): absent before the run's first mark (a save from before 3.6.0 loads with none), then a whole number of at most
  // ENDLESS_PAY.mark.perWave a wave the checkpoint's run has reached (the forest sends at most three leaders a wave, and only from wave 25 do they mark;
  // 3.6.0 빠른 사냥: a quick fall leaves two, so six a wave: the bound only widened, and every save 3.6.0 wrote still loads).
  const marks=cp.endless.marks;
  need(marks===undefined || (cp.mode==='endless' && whole(marks) && marks<=ENDLESS_PAY.mark.perWave*cp.endless.wave));
  uniqueStrings(cp.seen,id=>has(ENEMIES,id)); uniqueStrings(cp.unlocked,id=>has(TOWERS,id));
  uniqueStrings(cp.openPaths,id=>c.paths.has(id));
  const towerIds=new Set();
  need(Array.isArray(cp.plots) && cp.plots.length===sites.size);
  const plots=new Map();
  for (const p of cp.plots) {
    need(sites.has(p.id) && !plots.has(p.id) && whole(p.paid) && num(p.payCarry) && p.payCarry<1);
    if (p.selectedFamily!==undefined) need(p.towerId===null && cp.unlocked.includes(p.selectedFamily));
    plots.set(p.id,p);
  }
  need(Array.isArray(cp.towers));
  // 3.4.0: a site of the endless forest's clearings holds a tower only once its clearing has opened in the run. 3.4.0 review: by the furthest
  // wave the run has reached (run.endlessBest; the change before wave best+1 may have happened), not the checkpoint's own wave. settleBoard
  // copies the board a Lv5 spin, a star or a sale leaves into both retry points, so the chapter point (wave 1) and the wave point of the
  // wave before a change (a tower built in the countdown after it) hold such towers; judged by their own wave, the save would not load.
  const forestK=cp.mode==='endless' && c.data.MAP===ENDLESS_MAP && w.next!==null ? Math.max(w.next-first+1,(c.validatingBest??0)+1) : Infinity;
  for (const t of cp.towers) {
    const p=plots.get(t.plotId);
    need(p && p.towerId===t.id && whole(t.id,1) && t.id<=MAX_ID && !towerIds.has(t.id));
    const site=sites.get(t.plotId);
    need(site.chapter<=cp.chapter && plotFrom(site)<=forestK);
    towerIds.add(t.id);
    need(cp.unlocked.includes(t.type) && has(TOWERS,t.type) && whole(t.level,1) && t.level<=5 && whole(t.invested));
    need(t.ordinary===undefined || (whole(t.ordinary) && t.ordinary<=STAR.ordinaryLimit));
    need(t.stars===undefined || (whole(t.stars) && t.stars<=LUCK.maxStars));
    const pool=starPool(t.type);
    const validRoll=roll=>roll && typeof roll==='object' && typeof roll.jackpot==='boolean' &&
      pool.includes(roll.result) && !(roll.jackpot && roll.result==='refund');
    need(t.levelRoll===undefined || (t.level===5 && validRoll(t.levelRoll)));
    need(t.starUps===undefined || (Array.isArray(t.starUps) && t.starUps.length<=STAR.saveMax &&
      (!t.starUps.length || t.level===5) && t.starUps.every(roll=>typeof roll==='string' ? pool.includes(roll) : validRoll(roll))));
    need(t.overdrive===undefined || (num(t.overdrive) && t.overdrive<=PAD.boostCap));
    need(t.buildT===undefined || num(t.buildT));
    need(t.branch===null || ((t.branch==='A'||t.branch==='B') && t.level>=3));
    need(t.level>=4 ? t.branch && t.branchId===TOWERS[t.type].branches[t.branch].id : t.branchId===null);
    need(t.chapterKills==null || (whole(t.chapterKills) && t.chapterKills<=t.kills));
    need(num(t.dmgDealt) && num(t.chapterDamage) && whole(t.kills) && num(t.cooldown) && whole(t.pulses) && (['first','strong','close','last'].includes(t.targetMode) || aimAllowed(c.v6,t.targetMode)));
  }
  for (const p of cp.plots) need(p.towerId===null ? p.paid===0 && p.payCarry===0 : cp.towers.some(t=>t.plotId===p.id && t.id===p.towerId));
  need(Array.isArray(cp.perks.owned));
  uniqueStrings(cp.perks.owned.map(o=>o.id),id=>c.cards.has(id));
  for (const o of cp.perks.owned) need(whole(o.stacks,1) && o.stacks<=c.cards.get(o.id).max);
  need(cp.perks.earnedLevel===undefined || whole(cp.perks.earnedLevel));
  // 3.8.0 봄숲: the lost squirrel's card (perks.found) is found on 2부 stage 2 and kept after it.
  need(cp.perks.found===undefined || (spring && cp.perks.found===2 && cp.chapter>=2));
  // 3.6.0 숲의 선물 (perks.grantGift): the milestone wave whose free pick waits, absent otherwise. Granted as that wave first starts, just before its
  // checkpoint (whose own furthest wave is still the one before: the run's, run.endlessBest, is already it), and kept by every older retry point
  // (rememberCards) while its pick waits.
  const gift=cp.perks.gift;
  need(gift===undefined || (cp.mode==='endless' && milestoneAt(gift) && gift<=Math.max(cp.endless.wave+1,c.validatingBest??0) && cp.perks.pending>0));
  const boundary=cp.perks.nextBoundary;
  need(boundary===undefined || whole(boundary) || (cp.mode==='endless' && boundary===MAX_COUNTER+1));
  if (cp.perks.offer!==undefined) {
    const {id,cards}=cp.perks.offer;
    need(cp.perks.pending>0 && whole(id,1) && id<=MAX_ID && !towerIds.has(id));
    // 3.6.0: a hand dealt for the gift names the gift that waits.
    need(cp.perks.offer.gift===undefined || cp.perks.offer.gift===gift);
    uniqueStrings(cards,key=>c.cards.has(key));
    need(cards.length>0 && cards.length<=PERK_RULE.cards);
    need(cp.perks.offer.free===undefined || (cp.perks.offer.free===true && !!c.v6));
  }
  const stats=cp.stats;
  for (const k of statCounters) need(whole(stats[k]));
  for (const k of chapterCounters) need(whole(stats.chapterStats[k]));
  need(num(stats.dmgDealt) && num(stats.chapterStats.dmgDealt));
  need(Array.isArray(stats.chapterTimes) && stats.chapterTimes.length<=c.data.CHAPTERS.length && stats.chapterTimes.every(validRecordSeconds));
  for (const picks of [stats.picks,stats.chapterStats.picks]) need(Array.isArray(picks) && picks.every(id=>id==='acornBag'||c.cards.has(id)));
  const mvp=stats.chapterStats.mvp;
  if (mvp!==null) need(mvp && whole(mvp.towerId,1) && has(TOWERS,mvp.family) && num(mvp.dmgDealt));
}
// Rules 14 shipped with two older boards, and 3.1.4 added two sites to the 21-site board of 3.0.9-3.1.1. Keep their original
// sites for validation and use their actual positions when an occupied site has retired or opens later; a board is told apart by
// its site count, and the 21 sites of 3.1.1 all stand where they stood, so such a save only gains the two empty new ones.
const legacyBoards=[
  [
    [['N3',-0.25,-11.75], ['N1',-10.75,-26], ['N7',-2.25,-28.75], ['N5',-6.75,-28.75], ['N2',2.75,-15.25], ['F1',-9,-9.25], ['A1',-0.5,-23.25], ['F3',-3.25,-6.25]],
    [['N6',5.75,-19.5], ['E1',23.75,-12.5], ['E2',17.75,-10.25], ['H1',8,-15.5], ['E3',14.25,-23.75], ['E4',7.25,-29.75], ['E5',16.75,-19.75], ['A2',2.75,-28.75]],
    [['W1',-12.25,-2.25], ['W2',-4.25,-20.75], ['W3',-16.75,-8.75], ['W5',-7.25,-2.25], ['W4',-16.5,-4.25], ['B1',-3.25,-15.25]],
    [['N4',3.75,-2.25], ['H4',5.25,2.25], ['H3',18.5,1.25], ['S2',10.25,0.5], ['S3',20,-15.75], ['C1',14.25,-7.25], ['C2',9.75,-7.25]],
    [['F2',10.75,-26.75]],
  ],
  [
    [['N3',-0.25,-12.25], ['F1',-9.5,-8.5], ['A1',-0.5,-22.75], ['N2',3.75,-14.75], ['F3',-3.25,-3.25], ['W2',-4.75,-21.25], ['N1',-11.25,-26.75]],
    [['H1',9,-17], ['N6',11.25,-24.25], ['E1',17.5,-16.5], ['E2',15.75,-23.75]],
    [['B1',-17.5,-11.75], ['W3',-17.75,-7.25], ['W1',-16.5,-2.75], ['W4',-21,-18.25]],
    [['C1',14.75,-6.5], ['C2',10.25,-6.5], ['S2',9.5,0.75], ['H3',16.25,-1.25]],
    [['W5',-8.5,-1.75], ['A2',-8.75,2.75], ['N4',16.25,6.25], ['F2',9.75,-28.75], ['H4',4,-1.75]],
  ],
  [
    [['N3',-0.25,-12.25], ['F1',-9.5,-8.5], ['A1',-0.5,-22.75], ['N2',3.75,-14.75], ['F3',-3.25,-3.25], ['W2',-4.75,-21.25], ['N1',-11.25,-26.75], ['H4',4,-1.75], ['W5',-8.5,-1.75], ['A2',-8.75,2.75], ['W1',-16.5,-2.75]],
    [['H1',9,-17], ['E1',17.5,-16.5], ['C1',14.75,-6.5], ['C2',10.25,-6.5], ['N6',11.25,-24.25], ['E2',15.75,-23.75]],
    [['B1',-17.5,-11.75], ['W3',-17.75,-7.25]],
    [['H3',16.25,-1.25], ['S2',9.5,0.75]],
  ],
].map(stages=>new Map(stages.flatMap((rows,i)=>rows.map(([id,x,z])=>[id,{chapter:i+1,x,z}]))));

function moveOldBoard(cp,sites) {
  const rows=new Map(cp.plots.map(p=>[p.id,p]));
  const open=MAP.plots.filter(p=>p.chapter<=cp.chapter);
  const kept=new Set(cp.towers.filter(t=>open.some(p=>p.id===t.plotId)).map(t=>t.plotId));
  const moved=new Map();
  for (const t of cp.towers) {
    if (kept.has(t.plotId)) continue;
    const {x,z}=sites.get(t.plotId);
    const candidates=open.filter(p=>!kept.has(p.id) && !moved.has(p.id));
    const nearest=candidates.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
    moved.set(nearest.id,rows.get(t.plotId));
    rows.delete(t.plotId);
    t.plotId=nearest.id;
  }
  cp.plots=MAP.plots.map(({id})=>{
    const row=moved.get(id) ?? rows.get(id);
    return row ? {...row,id} : {id,towerId:null,paid:0,payCarry:0};
  });
}

// 3.4.0 the endless forest's board: its first 23 rows are the story sites, then the clearings' 14. An endless save made on the story board (3.3.0
// and before: 23 rows, or a legacy board after moveOldBoard) gains the 14 empty, by id; its openPaths are the layout of its wave (the board it
// resumes on), and the load says so (forestRestored) when they differ from the ones it was saved with.
function growBoard(cp) {
  const rows=new Map(cp.plots.map(p=>[p.id,p]));
  cp.plots=ENDLESS_MAP.plots.map(({id})=>rows.get(id) ?? {id,towerId:null,paid:0,payCarry:0});
}
const points6=cp=>[cp.wave,cp.chapter].every(p=>!p || p.mode==='story');
export function readSave(c,save) {
  try {
    json({v:save.v,rules:save.rules,run:save.run,checkpoints:save.checkpoints},new Set());
    need(save.v===1 && save.rules===RULES_VERSION);
    const count=(save.checkpoints.wave??save.checkpoints.chapter)?.plots?.length;
    // 3.4.0: the endless forest's board reads the old boards too (a 3.3.0 endless save has the story's 23 rows, older ones a legacy board's).
    const forest=c.data.MAP===ENDLESS_MAP, story=forest && count===MAP.plots.length;
    const old=(c.data.MAP===MAP || forest) && legacyBoards.find(board=>board.size===count);
    const sites=old || new Map((story ? MAP : c.data.MAP).plots.map(p=>[p.id,p]));
    const r=save.run;
    need(r.id===undefined || validRunId(r.id));
    need(whole(r.seed) && r.seed<=0xffffffff && has(DIFFICULTY,r.startDifficulty) && has(DIFFICULTY,r.difficulty));
    need(typeof r.assisted==='boolean' && typeof r.practice==='boolean' && whole(r.retries) && DIFFICULTY[r.difficulty].rank<=DIFFICULTY[r.startDifficulty].rank);
    need(r.practiceStart===undefined || (whole(r.practiceStart,1) && r.practiceStart<=c.data.CHAPTERS.length));
    need(r.granted===undefined || (whole(r.granted) && r.assisted));
    need(r.endlessBest===undefined || validEndlessWave(r.endlessBest));
    if (r.starPity!==undefined) {
      const {jackpotIn,streaks=[]}=r.starPity;
      need(whole(jackpotIn) && jackpotIn<=STAR.firstJackpotBy && Array.isArray(streaks) && streaks.length<=3*sites.size);
      const ids=new Set();
      for (const row of streaks) {
        const key=JSON.stringify([row.id,row.plotId,row.type]);
        need(whole(row.id,1) && row.id<=MAX_ID && sites.has(row.plotId) && has(TOWERS,row.type) &&
          whole(row.count,1) && row.count<=STAR.ordinaryLimit && !ids.has(key));
        ids.add(key);
      }
    }
    need(r.starSequence===undefined || (Number.isSafeInteger(r.starSequence) && r.starSequence>=0));
    if (r.starReceipts!==undefined) {
      need(Array.isArray(r.starReceipts));
      // 3.4.0 review: the growth line's key is the family's growthKey (towers.js), the effect's a reel result; the receipt validator
      // took both from STAR.bonus, so a scarecrow's pending 'restraw' growth line failed a save written during its star reel.
      const change=(v,known)=>v && known(v.key) && num(v.before) && num(v.after);
      const growthKey=key=>GROWTH_KEYS.has(key), reelKey=key=>Object.hasOwn(STAR.bonus,key);
      let previous=0;
      for (const e of r.starReceipts) {
        need(Number.isSafeInteger(e.receipt) && e.receipt<=r.starSequence && e.receipt>previous && whole(e.star) && whole(e.towerId,1) && typeof e.name==='string');
        previous=e.receipt;
        need(typeof e.jackpot==='boolean' && whole(e.refund) && Number.isFinite(e.x) && Number.isFinite(e.z));
        need(Array.isArray(e.reel) && e.reel.includes(e.result) && e.reel.every(k=>Object.hasOwn(STAR.bonus,k))
          && change(e.growth,growthKey) && (e.result==='refund' ? e.effect===null : change(e.effect,reelKey)));
      }
    }
    need(typeof r.seenElite==='boolean');
    need(r.platedSeen===undefined || r.platedSeen===true);
    let cp=save.checkpoints;
    need(cp && (cp.wave||cp.chapter));
    // 3.8.0 봄숲 (data/campaigns.js): a run of 2부 says so (run.campaign), and plays on the board of its seed (createSim chose it). A 2부 save past
    // the stages this version contains is a later update's (newerSave: game/save.js keeps it and the title waits with it). run.waitFor: the
    // stage the cleared run waits for, one past its clear.
    // 6.0.0: the new rules' flag is true or absent, and only a story run has it.
    need(r.v6===undefined || (r.v6===true && points6(cp)));
    // 합체 사다리 (sim/combine.js): the cards whose big form the run has made, in order; only a flagged run has the list.
    if (r.forms!==undefined) { need(r.v6===true); uniqueStrings(r.forms,id=>has(COMBINE.forms,id)); }
    need(r.campaign===undefined || r.campaign==='spring');
    need((r.campaign==='spring')===!!c.rules?.deal);
    if (r.campaign==='spring') {
      const points=[cp.wave,cp.chapter].filter(Boolean);
      need(points.every(p=>whole(p.chapter,1) && p.chapter<=c.rules.stages) && (r.waitFor===undefined || (whole(r.waitFor,2) && r.waitFor<=c.rules.final)));
      if (points.some(p=>p.chapter>c.rules.built) || r.waitFor>c.rules.built+1) throw Error('newerSave');
      need(r.waitFor===undefined || points.every(p=>p.cleared===r.waitFor-1));
    } else need(r.waitFor===undefined);
    c.validatingSeed=r.seed; c.validatingBest=r.endlessBest;
    if (r.v6) cp={wave:cp.wave && fitToWaves(c,cp.wave),chapter:cp.chapter && fitToWaves(c,cp.chapter)};
    for (const value of [cp.wave,cp.chapter]) if (value!==null) validateCheckpoint(c,value,sites);
    if (cp.chapter && cp.wave) need(cp.chapter.mode===cp.wave.mode && cp.chapter.chapter===cp.wave.chapter && cp.chapter.cleared===cp.wave.cleared);
    const checkpoints=clone(cp), run=clone(r);
    // Migrate legacy streaks once, before either retry point can be saved or restored again.
    const current=checkpoints.wave??checkpoints.chapter;
    for (const streak of run.starPity?.streaks??[]) {
      const matches=t=>t.level===5 && t.id===streak.id && t.plotId===streak.plotId && t.type===streak.type;
      const owner=current.towers.find(matches);
      if (!owner) continue;
      for (const point of [checkpoints.wave,checkpoints.chapter]) {
        const tower=point?.towers.find(t=>matches(t) && t.branch===owner.branch);
        if (tower) tower.ordinary??=streak.count;
      }
    }
    if (run.starPity) delete run.starPity.streaks;
    // A save from before the caps were halved (3.0.12) may carry up to SLOT.legacyCap: trimmed to SLOT.cap once, here at load.
    for (const point of [checkpoints.wave,checkpoints.chapter]) if (point?.buffs)
      for (const key of BUFF_KEYS) point.buffs[key]=Math.min(point.buffs[key],SLOT.cap[key]);
    if (old) for (const point of [checkpoints.wave,checkpoints.chapter]) if (point) moveOldBoard(point,old);
    c.forestMoved=false;
    if (forest) for (const point of [checkpoints.wave,checkpoints.chapter]) if (point) {
      if (old || story) growBoard(point);
      const open=forestLayout(run.seed,point.wave.next-ENDLESS.offset).open;
      if (point===current && (open.length!==point.openPaths.length || open.some((id,i)=>id!==point.openPaths[i]))) c.forestMoved=true;
      point.openPaths=open;
    }
    c.cp={wave:freeze(checkpoints.wave),chapter:freeze(checkpoints.chapter)}; c.s.run=run;
  } catch (error) { throw Error(error?.message==='newerSave' ? 'newerSave' : 'badSave'); }
  finally { c.validatingSeed=c.validatingBest=undefined; }
}
export function restore(c,cp,reason,from) {
  const s=c.s,run=s.run,gen=Math.min(MAX_COUNTER,Math.max(s.gen,cp.gen)+1);
  c.forestHoldAt=null;
  // 3.2.2: a resume or a retry in the middle of a wave starts that wave over (its checkpoint is the wave's start): `replay` lets the HUD say so,
  // since the wallet then stands where it stood when the wave began (or after the last purchase), not where the player left it.
  const replay=reason!=='start' && !cp.cleared && cp.countdownLeft===undefined && cp.buildLeft===undefined && (cp.waveStart!==null || cp.wave.latestIndex>=0);
  c.events.length=0; c.emit('reset',{gen,reason,...(replay && {replay:true})});
  c.acc=0; c.mx=c.mz=0; c.padId=null; c.sellHold=null; c.todoLines=[]; c.heroCooldown=0; c.cast=null; c.logAim=null; s.hero.logPreview=null; c.deaths.length=0;
  c.killWindow.length=0; c.lastMultiKillTick=null; c.airLeak=null; c.resistSeen={};
  c.tick=cp.tick; c.chapterTick=cp.chapterTick; c.rng=cp.rng; c.nextId=cp.nextId; c.crateT=cp.crateT;
  s.fever={...cp.fever}; s.buffs=Object.fromEntries(BUFF_KEYS.map(key=>[key,cp.buffs?.[key]??0])); c.feverGrace=cp.feverGrace; c.rain=clone(cp.rain);
  s.slotPity=cp.slotPity ? {...cp.slotPity} : undefined;
  c.skippedCountdown=cp.skippedCountdown;
  c.replayCountdown=!cp.cleared && cp.countdownLeft===undefined && (cp.waveStart!==null || cp.wave.latestIndex>=0);
  c.waveStart=cp.waveStart ?? (c.replayCountdown ? {called:false,bonus:0} : null);
  c.autoCarry=cp.autoCarry; c.coinCarry=Object.assign(Object.create(null),cp.coinCarry); c.everUpgrade=cp.everUpgrade; c.comboT=0; c.pickT=0; c.streak=0; c.seen=new Set(cp.seen);
  c.enemyById.clear(); c.towerById.clear(); c.waveById.clear(); c.grid.clear(); c.coinGrid.clear(); c.toads.length=0;
  // 3.9.0 꽃밭: the slime and the bushes' '냠냠' clocks are the live wave's (a retry plays as a reload of the checkpoint).
  c.slime=null; c.bushYum=null;
  // 3.8.0 봄숲: a waiting squirrel is never saved; the restored wave's start brings it again (sim/events.js).
  delete s.event;
  s.gen=gen; s.t=cp.t; s.chapter=cp.chapter; s.mode=cp.mode; s.difficulty=run.difficulty;
  // 3.7.0: a restored countdown (a retry, a reload, a settled sale) counts the zone's refund window as spent, since its checkpoint may already
  // hold the window's sales (settleBoard); the window (sim/towers.js zoneWindow) is runtime only.
  c.zoneSells={at:cp.wave.next,gen,n:Infinity};
  resetBurrows(c);
  s.barn.maxHp=s.mode==='endless'?ENDLESS.barn:DIFFICULTY[s.difficulty].barn;
  s.barn.hp=Math.min(s.barn.maxHp,cp.barn.hp+Math.max(0,s.barn.maxHp-cp.barn.maxHp)); s.barn.hitT=null;
  let retryGift=0;
  if (from==='wave' && s.mode==='story') {
    s.barn.hp=Math.max(s.barn.hp,s.barn.maxHp*WAVE.retryBarnFloor);
    // v2.1: supply acorns for the new attempt. Saved with the refill before the replay begins, so a
    // reload of this attempt keeps both and the next retry adds again.
    // The n-th retry of the same wave brings n times as much (retryGiftSteps at most). The step rides on
    // the wave's checkpoints (capture) until a later wave is saved.
    const retried=Math.min(WAVE.retryGiftSteps,(cp.retried??0)+1);
    retryGift=(WAVE.retryGift ? c.v6 ? retryGiftFor(c.v6,s) : retryGiftOf(s.chapter) : 0)*retried;
    cp=Object.freeze({...cp,difficulty:s.difficulty,money:Math.min(MAX_MONEY,cp.money+retryGift),retried,
      barn:Object.freeze({hp:s.barn.hp,maxHp:s.barn.maxHp})});
  }
  c.income=cp.income??0; c.prepaidIncome=cp.prepaidIncome??0;
  s.money=cp.money; s.stats=clone(cp.stats); s.endless=clone(cp.endless);
  // 3.2.2 (the owner: "이어가기 하거나 할때 도토리가 증가하지 않는 버그"): the saved wallet is restored as it is, never lowered. What a durable
  // purchase (settleBoard) already took from this wave's income is a debt (prepaidIncome - income) that earnMoney repays at half rate, so
  // the wallet grows from the first kill, with or without a retry gift or the admin's acorns, and the same checkpoint always loads the
  // same wallet and debt. 3.2.0 took the debt off the wallet here instead, which left most saves at 0 acorns for a minute.
  if (retryGift) c.emit('retryGift',{amount:retryGift});
  if (s.mode==='endless') s.endless.wave=Math.max(s.endless.wave,run.endlessBest??0);
  // 3.4.0 모든 초소를 처음부터: a save from before 3.4.0 lists only the families its stages had opened (a stage 3 save: five). It resumes with
  // every family the stages up to its own unlock now (stage 1: all of them), so the board matches a new run; no RULES_VERSION bump, as the
  // saved record is unchanged.
  s.unlocked=[...new Set([...cp.unlocked,...c.data.CHAPTERS.slice(0,cp.chapter).flatMap(ch=>ch.unlock)])]; s.openPaths=[...cp.openPaths];
  // 4.0.0 풍차 언덕: the 2부 board's wave, found from the saved open heads (the saved stage is the state's by now).
  if (c.rules?.deal) c.springWave=boardWaveOf(c,cp) || 1;
  s.enemies.length=s.bosses.length=s.projectiles.length=s.coins.length=s.crates.length=s.towers.length=s.pools.length=s.logs.length=s.traps.length=0;
  c.fields.length=0; hordesReset(c); if (c.v6) featuresReset(c);
  // No cone survives a restore, so cast ids restart and a replay matches a fresh load.
  c.ultLedger=c.prevUltLedger=null; c.castSeq=0;
  const opening=cp.wave.latestIndex===-1 && (s.mode==='endless' || s.chapter===1);
  // 3.8.0: a clear of the last stage this version contains (c.rules.built) stays on its own stage's board.
  const [x,z]=opening ? c.data.MAP.heroStart : startPoint(c,cp.cleared && cp.chapter<(c.rules?.built ?? c.data.CHAPTERS.length) ? cp.chapter+1 : cp.chapter);
  // Rules-12 saves can contain charge earned before the barrage is learned.
  const ult=s.chapter>=SKILL_CHAPTER.ult ? cp.hero.ult : 0;
  Object.assign(s.hero,{...cp.hero,x,z,yaw:0,speed:0,moving:false,xpNext:xpNext(c,cp.hero.level),ult,ultReady:ult>=1,
    casting:0,throwT:99,padPlotId:null,padDwell:0,armT:0,swapTowerId:undefined,soldHere:undefined,stage:stageFor(cp.hero.level),rallyT:0,
    // 3.2.3: the log has no cooldown of its own any more (logCd stays in the saved record, always 0 now; a 3.2.x save's wait is dropped).
    logCd:0});
  c.savedOffer=cp.perks.offer ?? null;
  c.deferOpeningOffer=false;
  s.perks={...clone(cp.perks),offer:null}; s.suspended=null;
  for (const row of cp.plots) {
    const p=c.plotById.get(row.id);
    p.towerId=row.towerId; p.paid=row.paid; p.payCarry=row.payCarry; p.open=s.mode==='endless'||p.chapter<=s.chapter;
    p.selectedFamily=row.selectedFamily;
  }
  // 3.4.0: the endless forest shows the layout of the checkpoint's wave (its paths, its open sites and clearings), derived, never read from the save.
  if (growing(c)) resetForest(c,cp.wave.next-ENDLESS.offset);
  refresh(c); s.hero.honeyCdMax=honeyCooldown(c); s.hero.rallyCdMax=rallyCooldown(c);
  for (const saved of cp.towers) {
    // Discard older per-wave display samples when rebuilding the live tower.
    const { cooldown,pulses,chapterDamage,chapterKills,targetTicks,waveStartDamage,lastTicks,lastDamage,...row }=saved, p=c.plotById.get(row.plotId);
    // Earlier saves could reserve a Lv3 branch before it was paid for.
    const t={...row,ordinary:row.ordinary??0,branch:row.level===3 ? null : row.branch,stars:row.stars??0,starUps:clone(row.starUps??[]),
      ...(row.levelRoll && {levelRoll:{...row.levelRoll}}),x:p.x,z:p.z,yaw:0,targetId:null,fireT:99,beams:[],stunned:0,disabled:0,wakeDwell:0,
      // 3.4.0 straw (a scarecrow's seconds until it stands) is not saved: every restored scarecrow stands.
      straw:0,cheered:false,overdrive:row.overdrive??0,range:0,buildT:row.buildT??PAD.buildGrace};
    s.towers.push(t); c.towerById.set(t.id,t);
    Object.assign(towerMemory(c,t),{cooldown,pulses,chapterDamage,
      chapterKills:chapterKills===undefined ? (chapterDamage===t.dmgDealt ? t.kills : chapterDamage===0 ? 0 : null) : chapterKills});
  }
  auras(c);
  // The surge lanes are derived (seed + wave index); preview() fills nextSurge again.
  c.currentChampions=[];
  s.wave={...clone(cp.wave),total:s.mode==='endless'?null:waveCount(c),nextIn:c.v6 ? retryIn(c,reason) : WAVE.retry,running:[],canCall:false,callBonus:0,preview:[],
    surge:null,nextSurge:null};
  if (reason==='retry') {
    run.retries=Math.min(MAX_COUNTER,run.retries+1); c.cp.wave=cp;
    // v2: a retry is a fresh roll of the dice. The saved wave (its modifier, surge lane and crowned
    // champions) stays; crits, drops, toads, crates and later waves' modifiers roll again.
    c.rng=retrySeed(cp.rng,run.retries);
  }
  if (cp.cleared===(c.rules?.final ?? c.data.CHAPTERS.length)) {
    c.phase('chapterClear'); levels(c); finishVictory(c);
  } else if (cp.cleared && cp.cleared>=c.rules.built && cp.cleared<c.rules.final) {
    // 3.8.0: the waiting save (a clear of the last built stage short of the campaign's last) stays on its clear and never opens the next stage.
    c.phase('chapterClear'); levels(c); s.wave.nextIn=null; c.emit('waiting',{next:cp.cleared+1});
  } else if (cp.cleared) {
    nextChapter(c);
  } else if (cp.countdownLeft!==undefined || c.replayCountdown) {
    if (cp.countdownLeft!==undefined) s.wave.nextIn=cp.countdownLeft;
    c.phase('countdown'); preview(c); if (c.savedOffer) levels(c); callState(c);
  } else if (cp.buildLeft!==undefined) {
    c.phase('build',cp.buildLeft); s.wave.nextIn=cp.buildLeft;
    preview(c);
    if (s.perks.pending) levels(c);
    callState(c);
  } else if (opening) {
    chapter(c,true,cp.wave.nextMod,cp.wave.nextChampions);
  } else if (c.holdIntro) {
    s.wave.nextIn=null;
    preview(c); c.phase('chapterIntro', WAVE.intro);
  } else {
    preview(c); finishIntro(c);
  }
  if (reason==='retry' && !cp.cleared) c.emit('checkpoint',{kind:'wave'});
  // 3.4.0: a save from before the forest grew resumes on its wave's forest; the HUD says so once (숲이 그새 바뀌었어요).
  if (c.forestMoved) { c.forestMoved=false; c.emit('forestRestored',{k:c.forestK,openPaths:[...s.openPaths]}); }
}
