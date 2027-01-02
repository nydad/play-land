import { MAP } from '../data/map.js';
import { ENDLESS_MAP } from '../data/endless-forest.js';
import { CAMPAIGNS, orderOf } from '../data/campaigns.js';
import { SPRING_MAPS, springRegions } from '../data/spring/layout.js';
import { WAVES } from '../data/waves.js';
import { CHAPTERS } from '../data/chapters.js';
import { PERKS } from '../data/perks.js';
import { TUNING } from '../data/tuning.js';
import { V6, tablesOf } from '../data/v6/index.js';
import { endlessStage } from '../data/late.js';
import { DT, HERO, HONEY, DIFFICULTY, ENDLESS, WAVE, PERK_RULE, SKILL_CHAPTER, RALLY, ADMIN } from '../data/constants.js';
import { initWorld, dec, clone, enemyMemory, towerMemory, shotMemory, coinMemory, addMoney } from './world.js';
import { refresh, levels, pick, openPerks, xpNext, perkCatalog, ownedEffects } from './perks.js';
import { capture, rememberCards, settleBoard, restore, readSave, validRunId, MAX_COUNTER, RULES_VERSION } from './checkpoint.js';
import { prepareCoverage, padCommand, pads, wake, moveHero, auras, reconcilePrices, recommend, info, costOf, towerTag, buildPerHundred, options, towerNeeds, siteCover } from './towers.js';
import { act, projectiles, traps, dots, startUlt, finishCast, startHoney, honeyPools, honeyCooldown, autoRally, rallyCooldown, previewLog, logs } from './combat.js';
import { fieldsTick } from './awaken.js';
import { rulesTick } from './rulecards.js';
import { deaths, leaks, coins, crates, crateInterval, catchToads } from './economy.js';
import { moveEnemies, abilities, reveal } from './enemies.js';
import { chapterStats, chapter, nextChapter, finishIntro, startWave, spawner, complete, finishVictory, callState } from './waves.js';
import { countdownBefore } from './omen.js';
import { holdTimedOut, pendingShift, shiftForest } from './forest.js';
import { todo } from './todo.js';
import { tickFever, noBuffs } from './luck.js';
// 3.7.0 the leaders' bars (named apart from the command table `phases` below).
import { phases as barPhases } from './phase.js';
import { staggers } from './stagger.js';
import { finaleTick } from './finale.js';
import { events } from './events.js';
// hands
import { holdState, potAim, potTick } from './hands.js';
import { wildTick } from './wild/index.js';
// combine
import { formGoal, formHint, formInfo, formLeft } from './combine.js';
// feel
import { callOffer, retryWaits, shopOpen, showShots } from './feel.js';
export { RULES_VERSION };
export { PERK_STATS, ownedEffects, stageFor } from './perks.js';
export { ROLE_TAGS, threatsOf, matchup } from './roles.js';

const padPhases=['build','countdown','wave','chapterClear'];
const phases={
  autoBuild:[...padPhases,'chapterIntro','perk','lost','victory'],
  build:padPhases,select:padPhases,branch:padPhases,sell:padPhases,holdSell:padPhases,targetMode:padPhases,upgrade:padPhases,
  callWave:['build','countdown','wave'],ready:['build'],ult:['countdown','wave'],honey:['countdown','wave'],rally:['countdown','wave'],logRoll:['countdown','wave'],openPerks:['wave'],pickPerk:['perk'],reroll:['perk'],
  skipIntro:['chapterIntro'],nextChapter:['chapterClear'],retry:['lost'],difficulty:['chapterIntro','build','countdown','wave','chapterClear'],adminMoney:padPhases,
};
const frozen=phase=>phase==='perk'||phase==='lost'||phase==='victory';
const retired={rally:'auto',logRoll:'retired'};
function changeDifficulty(c,value) {
  if (typeof value!=='string' || !Object.hasOwn(DIFFICULTY,value)) return 'badArg';
  const s=c.s,old=DIFFICULTY[s.difficulty],next=DIFFICULTY[value];
  if (next.rank>=old.rank) return 'notLower';
  s.difficulty=s.run.difficulty=value; s.run.assisted=true;
  if (s.mode!=='endless') {
    s.barn.hp+=next.barn-s.barn.maxHp; s.barn.maxHp=next.barn;
  }
  const ratio=next.hp/old.hp;
  for (const e of s.enemies) {
    e.hp*=ratio; e.maxHp*=ratio;
    const hud=c.mob.get(e).hud;
    if (hud) { hud.hp=e.hp; hud.maxHp=e.maxHp; }
  }
  if (s.wave.latestIndex>=0) s.wave.hpMul*=ratio;
}
function command(c,cmd) {
  c.commands++;
  if (!cmd || typeof cmd!=='object' || typeof cmd.type!=='string' || !Object.hasOwn(phases,cmd.type)) return 'badArg';
  if (cmd.type==='holdSell' && cmd.on===false) { c.sellHold=null; return; }
  // 3.2.3: the horn sounds by itself and the log joined the bombardment: the old buttons are refused, politely.
  if (Object.hasOwn(retired,cmd.type)) return retired[cmd.type];
  // (6.0.0: a card owed can be chosen while a lost wave waits for the player.)
  if (!phases[cmd.type].includes(c.s.phase) && !(cmd.type==='openPerks' && c.v6 && c.s.phase==='countdown' && retryWaits(c))) return 'phase';
  if (Object.hasOwn(SKILL_CHAPTER,cmd.type) && c.s.chapter<SKILL_CHAPTER[cmd.type]) return 'skillLocked';
  switch (cmd.type) {
    // The practice dock can hand the same run between a player and a scripted bot.
    case 'autoBuild':
      if (typeof cmd.on!=='boolean') return 'badArg';
      c.autoBuild=cmd.on; break;
    case 'build': case 'select': case 'branch': case 'targetMode': case 'sell': case 'holdSell': case 'upgrade': return padCommand(c,cmd);
    case 'skipIntro': finishIntro(c); break;
    // 3.8.0: a stage this version does not contain is not started (the waiting save: c.rules.built).
    case 'nextChapter': if (c.rules.built<c.rules.final && c.s.chapter>=c.rules.built) return 'notBuilt'; nextChapter(c); break;
    case 'callWave': case 'ready':
      if (!c.s.wave.canCall) return 'noCall';
      if (c.deferOpeningOffer && c.s.phase==='build') {
        c.deferOpeningOffer=false; levels(c); saveEarnedCards(c);
        if (c.s.phase==='perk') break;
      }
      startWave(c,true); break;
    // 3.2.0: the waiting card, picked while the waves run (perks.openPerks); the offer is remembered like one made at a quiet phase.
    case 'openPerks': {
      const reason=openPerks(c);
      if (!reason) saveEarnedCards(c);
      return reason;
    }
    case 'pickPerk': case 'reroll': {
      const cleared=c.s.suspended?.phase==='chapterClear';
      const chapterStart=c.s.suspended?.phase==='build';
      const money=c.s.money;
      const reason=pick(c,cmd);
      if (!reason) {
        rememberCards(c,c.s.money-money);
        reconcilePrices(c); auras(c); callState(c);
        if (cleared) c.checkpoint(null);
        else if (chapterStart || c.s.phase==='countdown' || c.s.suspended?.phase==='countdown') c.checkpoint(c.s.wave.next,chapterStart);
        else c.emit('checkpoint',{kind:'wave'});
        if (cleared && c.s.chapter===c.rules.final) { levels(c); finishVictory(c); if (c.s.phase==='perk') c.checkpoint(null); }
      }
      return reason;
    }
    case 'ult': return startUlt(c,cmd);
    case 'honey': return startHoney(c,cmd);
    case 'difficulty': return changeDifficulty(c,cmd.value);
    // 3.2.1 관리자 모드: ADMIN.money acorns at once, kept by both retry points (a reload or a retry keeps them) and saved at once.
    case 'adminMoney': {
      const before=c.s.money;
      addMoney(c.s,ADMIN.money); c.s.run.assisted=true;
      // 3.4.3: the story's acorn factor leaves these out (sim/waves.js adaptOf), so testing a late stage with them meets it as tuned. The endless
      // forest never adapts, and its saves stay as they were.
      if (c.s.mode==='story') c.s.run.granted=Math.min(MAX_COUNTER,(c.s.run.granted??0)+c.s.money-before);
      rememberCards(c,c.s.money-before);
      c.emit('adminMoney',{amount:c.s.money-before});
      c.emit('checkpoint',{kind:c.cp.wave?'wave':'chapter'});
      break;
    }
    case 'retry': {
      const from=cmd.from;
      if ((from!=='wave' && from!=='chapter') || !c.cp[from]) return 'noCheckpoint';
      restore(c,c.cp[from],'retry',from); break;
    }
  }
}
function saveEarnedCards(c,cleared=false) {
  if (!c.cardsChanged) return;
  c.cardsChanged=false;
  rememberCards(c);
  if (cleared) return;
  if (c.s.suspended?.phase==='countdown' || c.s.suspended?.phase==='build') c.checkpoint(c.s.wave.next);
  else c.emit('checkpoint',{kind:'wave'});
}
function tick(c) {
  const s=c.s;
  c.tick=Math.min(MAX_COUNTER,c.tick+1); s.t=c.tick*DT;
  if (s.barn.hitT!==null) s.barn.hitT+=DT;
  c.comboT=dec(c.comboT,DT); if (!c.comboT) s.stats.combo=0;
  if (s.phase!=='chapterClear' && !c.replayCountdown) tickFever(c);
  // The honey cooldown holds through the replay countdown, like boost, fever and rain.
  if (s.hero.honeyCd && !c.replayCountdown && !(s.hero.honeyCd=dec(s.hero.honeyCd,DT))) c.emit('honeyReady',{});
  if (!c.replayCountdown) {
    if (s.hero.rallyT && !(s.hero.rallyT=dec(s.hero.rallyT,DT))) c.emit('rallyEnd',{});
    if (s.hero.rallyCd && !(s.hero.rallyCd=dec(s.hero.rallyCd,DT))) c.emit('rallyReady',{});
  }
  moveHero(c); wake(c); pads(c,c.autoBuild && padPhases.includes(s.phase));
  spawner(c);
  honeyPools(c);
  auras(c);
  const needsSweep=moveEnemies(c);
  // 3.6.0 겨울 황금 두꺼비: the hero catches a slick toad he reaches (paid in deaths below).
  catchToads(c);
  if (c.v6) wildTick(c);   // wild
  // 3.8.0 봄숲 아기 다람쥐: the hero who reaches a waiting squirrel brings it home (sim/events.js).
  events(c);
  logs(c); abilities(c);
  if (s.bosses.length) auras(c);
  reveal(c);
  if (c.v6) rulesTick(c);
  if (c.v6) showShots(c);   // feel
  autoRally(c); act(c); projectiles(c); traps(c); dots(c); fieldsTick(c);
  barPhases(c);
  staggers(c);
  if (c.v6) finaleTick(c);
  const killed=deaths(c);
  if ((needsSweep || killed || s.barn.hp<=0) && leaks(c)) { levels(c); saveEarnedCards(c); callState(c); return; }
  coins(c); crates(c);
  if (s.hero.casting && !(s.hero.casting=dec(s.hero.casting,DT))) finishCast(c);
  const cleared=complete(c);
  // At the ceiling another endless wave reuses the final index. Wait until the
  // previous wave clears so its living enemies keep their original wave owner.
  if (s.mode==='endless' && s.wave.latest===MAX_COUNTER) {
    if (s.wave.running.length) s.wave.nextIn=null;
    else s.wave.nextIn??=c.data.CHAPTERS[s.chapter-1].countdown;
  }
  // 3.4.0: the endless forest's change waits for a clear field (forest.js holdForest), but not for ever: FOREST.maxWait s after the last spawn it
  // happens with animals still out (a closed burrow's route stays, so they walk on), and the countdown runs with its breather.
  if (holdTimedOut(c)) {
    const k=pendingShift(c);
    if (k) { shiftForest(c,k); s.wave.nextIn=countdownBefore(c,s.chapter,s.wave.next); }
    else c.forestHoldAt=null;
  }
  if (c.deferOpeningOffer && (s.phase==='countdown' || s.phase==='chapterClear' || s.phase==='build')) c.deferOpeningOffer=false;
  levels(c);
  previewLog(c);
  if (c.v6) potTick(c);
  saveEarnedCards(c,cleared);
  if (cleared) { finishVictory(c); if (s.phase!=='victory' || s.run.starReceipts?.length) c.checkpoint(null); }
  callState(c);
}
function seedFor(seed) {
  if (Number.isFinite(seed)) return seed>>>0;
  let hash=2166136261;
  for (const ch of String(seed??1)) hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  return hash>>>0;
}
// manualUpgrade (v2, a play setting, not saved): standing on a pad no longer pours acorns into the
// tower; the `upgrade` command buys the next level or paid star in one go.
// nearTowers (v2.1.1, a play setting, not saved): the hero is at a plot when standing beside it (towers.js plotAt).
// v6 (6.0.0): a NEW story run of either campaign plays the new rules (data/v6, docs/V6.md) and says so in the saved record (s.run.v6 === true); false
// starts one of 4.0.0's. A save plays by its own record whatever the caller passes, and the endless forest never has the flag.
// difficulty (v2.1, the start screen's choice): a DIFFICULTY key, anything else plays 'normal'. An easy run
// counts as a helped one (assisted), as a run lowered to easy by the difficulty command does.
export function createSim({seed=1,runId,mode='story',campaign='winter',difficulty:level='normal',practice=false,save=null,data=null,manualUpgrade=false,holdIntro=false,nearTowers=false,autoBuild=false,v6=true}={}, preparePractice) {
  if (runId!==undefined && !validRunId(runId)) throw Error('badSave');
  // 3.4.0: the endless forest plays on its own board (data/endless-forest.js), so the board is picked before a save is read: by the save's own mode
  // (game/save.js hands no mode in), else by `mode`. A test's injected map wins.
  const runMode=save ? save?.checkpoints?.wave?.mode ?? save?.checkpoints?.chapter?.mode : mode;
  // 3.8.0 봄숲 (data/campaigns.js): a save's own campaign wins, as its mode does. A 2부 run plays its own tables on the board of its stored seed (a save
  // loads on its board whatever seed the caller passes); 1부 and endless keep CAMPAIGNS.winter, every value of which is today's constant.
  const spring=runMode==='story' && (save ? save?.run?.campaign : campaign)==='spring';
  // A test's injected stage table (a fixture of a few stages) ends where it ends, as the run always did (CHAPTERS.length).
  const stages=data?.CHAPTERS?.length, winter=stages && stages!==CAMPAIGNS.winter.final ? Object.freeze({...CAMPAIGNS.winter,stages,built:stages,final:stages}) : CAMPAIGNS.winter;
  const rules=spring ? CAMPAIGNS.spring : winter;
  const board=runMode==='endless' && !data?.MAP ? ENDLESS_MAP : MAP;
  // 6.0.0: the flagged run reads the campaign's tables with the v6 curves laid over them (the same objects while those are neutral). A test or a tool
  // may hand in parts of the rule set as data.V6.
  const ruled=runMode!=='endless' && (save ? save.run?.v6===true : v6===true), rules6=ruled ? (data?.V6 ? {...V6,...data.V6} : V6) : null;
  const laid=rules6 ? tablesOf(rules6,spring ? 'spring' : 'winter',spring ? CAMPAIGNS.spring.data : CAMPAIGNS.winter.data) : null;
  const tables=spring ? {...CAMPAIGNS.spring.data,MAP:SPRING_MAPS[orderOf(save ? save.run?.seed : seedFor(seed))],PERKS,...laid,...data} :
    {MAP:board,WAVES,CHAPTERS,PERKS,TUNING,...laid,...data};
  const c={
    data:tables,rules,v6:rules6,events:[],cp:{wave:null,chapter:null},acc:0,tick:0,chapterTick:0,
    mx:0,mz:0,heroCooldown:0,rng:seedFor(seed),nextId:1,revision:0,commands:0,resistSeen:{},seen:new Set(),cast:null,savedOffer:null,padId:null,deaths:[],
    feverGrace:0,rain:null,skippedCountdown:0,replayCountdown:false,manualUpgrade:!!manualUpgrade,holdIntro:!!holdIntro,nearTowers:!!nearTowers,autoBuild,
    towerMem:towerMemory,shotMem:shotMemory,coinMem:coinMemory,mob:enemyMemory,schedules:new WeakMap(),
    waveStart:null,deferOpeningOffer:false,airLeak:null,validatingSeed:undefined,validatingBest:undefined,coinsLanded:[],occupiedMouths:new Set(),
    ultLedger:null,prevUltLedger:null,castSeq:0,logMem:new WeakMap(),
    comboT:0,killWindow:[],lastMultiKillTick:null,pickT:0,streak:0,autoCarry:0,coinCarry:Object.create(null),everUpgrade:false,sellHold:null,todoLines:[],
    emit(type,fields) { this.events.push({type,...fields}); },
    phase(phase,time=0) {
      const s=this.s,prev=s.phase;
      s.phase=phase; s.phaseT=time;
      if (this.sellHold && !padPhases.includes(phase)) this.sellHold=null;
      if (prev!==phase) this.emit('phase',{phase,prev});
    },
    settleBoard() { settleBoard(this); },
    checkpoint(next,chapterStart) { capture(this,next,chapterStart); },
  };
  initWorld(c); prepareCoverage(c); c.cards=perkCatalog(c.data.PERKS);
  const difficulty=typeof level==='string' && Object.hasOwn(DIFFICULTY,level) ? level : 'normal';
  const endless=mode==='endless', hp=endless?ENDLESS.barn:DIFFICULTY[difficulty].barn;
  const map=c.data.MAP,[x,z]=map.heroStart;
  const s=c.s={
    gen:0,t:0,run:{...(runId !== undefined && {id:runId}),seed:c.rng,startDifficulty:difficulty,difficulty,
      assisted:DIFFICULTY[difficulty].rank<DIFFICULTY.normal.rank,practice:!!practice,retries:0,seenElite:false,...(spring && {campaign:'spring'}),...(ruled && {v6:true})},
    mode:endless?'endless':'story',difficulty,chapter:endless?endlessStage(c.data.CHAPTERS.length):1,phase:'chapterIntro',phaseT:WAVE.intro,suspended:null,wave:null,
    money:endless?ENDLESS.money:(c.data.CHAPTERS[0].startMoney??WAVE.openingMoney),barn:{x:map.barn.x,z:map.barn.z,hp,maxHp:hp,hitT:null},
    hero:{x,z,yaw:0,speed:0,moving:false,level:1,xp:0,xpNext:xpNext(c,1),ult:0,ultReady:false,casting:0,throwT:99,
      magnetR:HERO.magnet,revealR:HERO.reveal,auraR:HERO.auraR,padPlotId:null,padDwell:0,armT:0,swapTowerId:undefined,soldHere:undefined,
      stage:0,honeyCd:0,honeyCdMax:HONEY.cooldown,rallyT:0,rallyCd:0,rallyCdMax:RALLY.cooldown,logCd:0,logPreview:null},
    // traps (v2.1): the leaf traps on the road. Never saved: every wave start lays full stocks again.
    // slotPity (3.6.0 진짜 보급 슬롯, sim/luck.js rollSlot): undefined until the first crate opened under the new slot table (so a run without one
    // serializes as before: tests/sim.test.mjs replay hash); saved in the checkpoints.
    fever:{gauge:0,t:0},buffs:noBuffs(),slotPity:undefined,bosses:[],enemies:[],towers:[],projectiles:[],coins:[],crates:[],pools:[],logs:[],traps:[],
    plots:map.plots.map(p=>({id:p.id,chapter:p.chapter,x:p.x,z:p.z,padX:p.pad[0],padZ:p.pad[1],towerId:null,paid:0,payCarry:0,open:false,selectedFamily:undefined,
      ...(p.high && {high:true})})),
    perks:{owned:[],offer:null,pending:0,rerolls:PERK_RULE.rerolls},unlocked:[],openPaths:[],
    stats:{kills:0,leaks:0,collected:0,autoCollected:0,stolen:0,dmgDealt:0,combo:0,bestCombo:0,chapterTimes:[],chapterStats:chapterStats(),picks:[]},endless:{wave:0,current:0},
  };
  for (const p of s.plots) c.plotById.set(p.id,p);
  refresh(c); s.hero.honeyCdMax=honeyCooldown(c); s.hero.rallyCdMax=rallyCooldown(c);
  if (save!==null) {
    readSave(c,save);
    const assignId=s.run.id===undefined && runId!==undefined;
    if (assignId) s.run.id=runId;
    if (practice) s.run.practice=true;
    restore(c,c.cp.wave??c.cp.chapter,'load');
    if (assignId && !c.events.some(e=>e.type==='checkpoint')) c.emit('checkpoint',{kind:c.cp.wave?'wave':'chapter'});
  }
  else { c.emit('reset',{gen:s.gen,reason:'start'}); c.crateT=crateInterval(c,true); chapter(c,true); }
  if (practice && !save && preparePractice) preparePractice(c);
  return {
    state:s, map,
    manualUpgrade:c.manualUpgrade,
    nearTowers:c.nearTowers,
    get checkpoints() { return Object.freeze({...c.cp}); },
    // 3.2.0: the awakened towers' ground fields (kind 'ember' | 'ice', x, z, r, t): the live list, for the view to draw from and never to change.
    get fields() { return c.fields; },
    // 3.2.2: acorns a replayed wave still holds back (half of each acorn collected) until the wallet is back to what the run without a reload
    // would hold: what a durable purchase already spent of this wave's income, before the reload (world.js earnMoney, restore()).
    get owed() { return Math.max(0,(c.prepaidIncome??0)-(c.income??0)); },
    // The run's income so far (every acorn collected or paid as a bonus, never the gifts), read-only.
    get income() { return c.income??0; },
    // 3.4.0 the endless forest: the endless wave whose layout the board shows (null off the growing forest) and the regions open now (the story's
    // and the open clearings; null off the growing forest: the map's own regions). Read-only: the camera, the minimap and the bot frame on them.
    get forestK() { return c.forestK ?? null; },
    // 4.0.0 풍차 언덕: the 2부 local wave whose board is on the field (sim/forest.js c.springWave; null off a 2부 board).
    get springWave() { return c.rules?.deal ? c.springWave ?? 1 : null; },
    // 3.8.0 봄숲: a 2부 board is the whole forest board, so its open regions (the story's by stage, the woods from theirs) frame it the same way.
    get openRegions() { return c.openRegions ?? (c.rules.deal ? springRegions(map,s.chapter) : null); },
    // 3.8.0: the campaign's rules this run plays by (data/campaigns.js; read-only: CAMPAIGNS.winter in 1부 and endless).
    get rules() { return c.rules; },
    // 6.0.0 (docs/V6.md): the rule set of a flagged run (null on 4.0.0's), the live card catalog (id -> card), what a level of a family costs here,
    // whether the game still points at sites and towers for the player (G6: until the second tower stands), what an open site reaches, whoever stands
    // there, and the largest sweep of the run so far on this page.
    get v6() { return c.v6; },
    get cards() { return c.cards; },
    priceOf:(family,level,towerId=null)=>costOf(c,family,level,false,c.towerById.get(towerId) ?? null),
    get guided() { return !c.v6 || s.towers.length<2; },
    siteCover:id=>siteCover(c,id),
    get sweepBest() { return c.sweep?.best ?? 0; },
    // docs/V6.md section 12: what the screens read of the four features. All of them null, false or absent on an old run.
    // hands
    get hold() { return c.v6 ? holdState(c) : null; },
    potAim:()=>c.v6 ? potAim(c) : null,
    // combine
    formInfo:card=>c.v6 ? formInfo(c,card) : null,
    formHint:towerId=>{ const t=c.v6 ? c.towerById.get(towerId) : null; return t ? formHint(c,t) : null; },
    formLeft:towerId=>{ const t=c.v6 ? c.towerById.get(towerId) : null; return t ? formLeft(c,t) : 0; },
    get formGoal() { return c.v6 ? formGoal(c) : null; },
    // feel
    get callPrize() { return c.v6 ? callOffer(c) : null; },
    get retryWaits() { return !!c.v6 && retryWaits(c); },
    get shopOpen() { return !!c.v6 && shopOpen(c); },
    save() { return clone({v:1,rules:RULES_VERSION,run:s.run,checkpoints:c.cp}); },
    setMove(x,z) {
      if (!Number.isFinite(x)||!Number.isFinite(z)) { c.mx=c.mz=0; return; }
      const scale=Math.max(1,Math.abs(x),Math.abs(z));
      const len=Math.max(1/scale,Math.hypot(x/scale,z/scale));
      c.mx=x/scale/len; c.mz=z/scale/len;
    },
    cmd(cmd) {
      const reason=command(c,cmd);
      if (reason) { c.emit('reject',{cmd:typeof cmd?.type==='string'?cmd.type:null,reason}); return {ok:false,reason}; }
      return {ok:true};
    },
    step(dt) {
      if (!Number.isFinite(dt)||dt<=0||frozen(s.phase)) return 0;
      c.acc+=Math.min(0.25,dt);
      const count=Math.min(15,Math.floor((c.acc+1e-12)/DT));
      for (let n=0;n<count;n++) {
        tick(c);
        if (frozen(s.phase)) { c.acc=0; return n+1; }
      }
      c.acc=Math.max(0,c.acc-count*DT); return count;
    },
    acknowledgeStar(receipt) {
      const pending=s.run.starReceipts;
      if (pending?.[0]?.receipt!==receipt || !pending?.length) return;
      pending.shift(); c.emit('starSeen',{receipt});
    },
    drainEvents() { const batch=c.events; c.events=[]; return batch; },
    towerInfo:id=>info(c,id),buildOptions:id=>options(c,id),recommendPlotId:()=>recommend(c),todo:()=>todo(c),
    towerTag:id=>towerTag(c,id),buildPerHundred:(id,family)=>buildPerHundred(c,id,family),
    // v2: upgrade need per tower id (lane threat still to come per defender level), for hints and bots.
    towerNeeds:()=>Object.fromEntries(towerNeeds(c)),
    // Combined effect of every owned defence card (they last the whole run).
    cardEffects:()=>ownedEffects(s.perks.owned,c.cards),
  };
}
