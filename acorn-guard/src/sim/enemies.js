import { ENEMIES, TIERS, TIER_TRAIT, PLATED, tierOf, tierShields, frostResistOf, blurredAt, storyHealth, bossScale } from '../data/enemies.js';
import { AFFIXES, SALT, TILT, WANTED, classHp, omenArmor } from '../data/omens.js';
import { omenFx } from './omen.js';
import { DT, HERO, ENDLESS, WAVE, STATUS, FLIGHT, DIFFICULTY, THREAT, LAST_STAND, ROAR, GROUNDED, WARD, TOAD } from '../data/constants.js';
import { newId, dec, dist2, mix, position, sampleRoute, toadHome } from './world.js';
import { ENDLESS_PAY } from '../data/endless-pay.js';
import { liveSite, headScale } from './forest.js';
import { strengthOf } from '../data/campaigns.js';
import { FOREST } from '../data/endless-forest.js';
import { shelter, fallAll, fall, markTargets, landMarks, isScarecrow, standing } from './ward.js';
import { isGuest, guestMove, digSpot, grow, tell } from './guests.js';
import { ZONE } from '../data/zones.js';
import { resinAt, inResin, shallowsAt, inShallows, flowerAt, bushOf } from './zones.js';
import { slowFor } from './combat.js';
import { beatOf } from './phase.js';
import { BARS, BREAK } from '../data/bars.js';
import { dustPace } from './dust.js';
import { tailPace } from './horde.js';
import { holdCap, holdPace, holdTick } from './hands.js';
import { bossTires } from './feel.js';
import { wildBorn, wildPace, wildPlace } from './wild/index.js';

// v3.1.7 the ant king's pheromone and the hedgehog king's curl read these numbers from the species' own ability rows (data/enemies.js).
const PHER=ENEMIES.antking.ability, PHER_TIME=0.25, CURL=ENEMIES.hedgeking.ability;
// 3.7.0 솔숲: the eagle's gust (a body it reaches walks `mul` times as fast for `time` s; moveEnemies counts m.windT down).
const WIND=ENEMIES.eagle.ability.wind;
// 3.9.0 꽃밭: the salamander's slime (pieces on c.slime; a body on one walks ×SLIME.speed while m.slimeT lasts) and a piece's reach (m).
const SLIME=ENEMIES.salamander.ability.slime, SLIME_R=0.6;
// 4.0.0 풍차 언덕: the 거북's shell and flip (turtleTick), the 큰뿔 사슴's charge (stag), the 봄곰's howl (2부 stage 16: BARS.bear.story).
const SHELL=ENEMIES.turtle.ability.shell, HOWL=BARS.bear.story.howl;
// What a body takes of a hit (a multiplier before armour): 20% less near the ant king (its ants), and only the lightning's full strength
// through a curled hedgehog king. The caller asks only when m.pher or m.curl is set. 4.0.0 풍차 언덕: or m.shell (a 거북 in its shell takes
// `shell.guard` of a hit, but not of venom, fire or its `pass` families) or m.take (a flipped 거북, a fallen or slipped 큰뿔 사슴 takes
// m.takeMul times a hit while it lasts). 1부 bodies never carry either.
export const guardOf=(m,p)=>(m.pher>0 ? PHER.auraGuard : 1)*(m.curl && p.dtype!=='elec' ? CURL.curlGuard : 1)*
  (m.shell>0 && p.by!=='dot' && p.by!=='fire' && !SHELL.pass.includes(p.dtype) ? SHELL.guard : 1)*(m.take>0 ? m.takeMul : 1);
// Is tower t inside one of the owl's dark circles (a zone is `remaining` s from falling, then holds `left` s)? hud.darkness is not saved and goes
// with the owl; a tower's reach is cut there (combat.act).
export function darkened(c,t) {
  const bosses=c.s.bosses;
  for (let i=0;i<bosses.length;i++) {
    const zones=bosses[i].darkness;
    if (!zones) continue;
    for (let j=0;j<zones.length;j++) { const z=zones[j]; if (z.remaining<=0 && z.left>0 && dist2(t,z)<=z.r*z.r) return true; }
  }
  return false;
}

// 3.2.3 how much the endless forest has grown since its first wave (WAVE.growth a wave): the leaders' health follows it in full (enemyHp).
export const endlessGrowth = wave => Math.min(ENDLESS.maxMultiplier, WAVE.growth ** Math.min(400, Math.max(0, wave-ENDLESS.offset-1)));
// 3.4.2 (owner, endless wave 65: "몹들이 나오자마자 다 녹아버려") how much tougher than that growth the forest's animals and leaders are: 1 for endless
// waves 1-knee (as before), then each ENDLESS_PAY.hpRise band's rise for every wave of it reached (3.4.3: 1.06 over 31-64, 1 over 65-80, 1.04 from 81),
// the count stopping 400 waves past the knee as before. waveHp and enemyHp apply it inside ENDLESS.maxMultiplier; the pay never reads it. 3.6.0: a leader
// takes it to the power ENDLESS_PAY.leaderRise (enemyHp).
export const endlessRise = wave => {
  const k=Math.min(wave-ENDLESS.offset, ENDLESS_PAY.knee+400), bands=ENDLESS_PAY.hpRise;
  let rise=1;
  for (let i=0;i<bands.length;i++) rise*=bands[i][1] ** Math.max(0, Math.min(k, (bands[i+1]?.[0] ?? Infinity)-1)-bands[i][0]+1);
  return rise;
};
// 3.4.0 what a kill's bounty follows instead (economy.baseBounty; owner: "도토리 나오는양이 말도안되게 많이나와 몇억씩나와 120탄넘어가니까"):
// the same growth for the first ENDLESS_PAY.knee waves after the first (exactly endlessGrowth there, so endless waves 1-31 pay as in 3.3.0),
// then ENDLESS_PAY.follow of each further wave's growth. Health keeps the full growth, so a board that stops buying still falls behind.
export const endlessPay = wave => {
  const w=Math.min(400, Math.max(0, wave-ENDLESS.offset-1)), { knee, follow }=ENDLESS_PAY;
  return Math.min(ENDLESS.maxMultiplier, WAVE.growth ** (Math.min(w, knee)+follow*Math.max(0, w-knee)));
};
export function waveHp(c,index,mod=c.waveById?.get(index)?.mod) {
  const endless = c.s.mode==='endless', exponent = endless ? index-ENDLESS.offset+ENDLESS.hpOffset : index-1;
  const swarm=mod==='swarm';
  return Math.min(ENDLESS.maxMultiplier,WAVE.growth ** Math.min(400,exponent) * c.data.TUNING.chapterHpMul[c.s.chapter-1] * (endless ? endlessRise(index) : 1)) * DIFFICULTY[c.s.difficulty].hp*(swarm?0.6:1);
}
// 3.6.0 the share of a wave-scaled hit an endless leader takes. The hero's throw, the burning log, its burst and its fire and a chain pop follow the
// animals' whole rise (w.hpMul, combat.heroScale, economy chainPop: they keep their share of an animal); a leader rises only by
// endlessRise**ENDLESS_PAY.leaderRise (enemyHp), so against a leader those hits follow the leader's rise instead and keep their share of a leader.
// Without it the hero alone melted the leaders of the late forest (the measurement: from endless wave 150 every leader's damage was the hero's).
// 1 in the story and to endless wave 30 (the rise is 1 there), so nothing recorded moves.
export const leaderShare=(c,wave)=>c.s.mode==='endless' ? endlessRise(wave)**(ENDLESS_PAY.leaderRise-1) : 1;
// 3.8.0: exported for sim/phase.js (a 2부 visit's bar retreats at its break; a finale's plays on).
export function visitingBoss(c,wave) {
  return c.s.mode==='story' && c.data.WAVES &&
    wave!==c.data.WAVES.slice(0,c.s.chapter).reduce((n,w)=>n+w.length,0);
}
// How fast a leader of this wave walks, as a multiple of its species' pace: a visiting leader's stage entry (returnBossSpeed) or a finale leader's by
// species (finaleBossSpeed); 1 when the table has none (a fixture's tuning, the endless forest's leaders). 3.1.9 LIFT.pace, 3.2.0 LEADER_PACE. The
// spawn record keeps it as m.bossPace and the damage forecast prices a leader's time on the road with it.
export function leaderPace(c,type,wave) {
  const tuning=c.data.TUNING;
  return (visitingBoss(c,wave) ? tuning.returnBossSpeed?.[c.s.chapter-1] : tuning.finaleBossSpeed?.[c.s.chapter]?.[type]) ?? 1;
}
// 3.4.3 a running story wave's acorn factor (sim/waves.js adaptOf, kept on its row while anything of it is out): 1 for any other wave. A body
// takes it when it is spawned (spawn), and the hero's throw, the ult, the log and the chain pop follow it (w.hpMul, combat.heroScale,
// economy chainPop; heroScale reads the newest running row), so they keep their share of an animal. Planning (enemyHp: the wave's plan, visitors, surprise prices, lane weights and the
// damage forecast) never reads it: every wave of a stage is priced as tuned.
export const waveAdapt=(c,wave)=>c.s.mode==='story' ? c.waveById?.get(wave)?.adapt ?? 1 : 1;
export function enemyHp(c,type,pathId,wave,elite=false,mod=c.waveById?.get(wave)?.mod,hpScale=1) {
  const a=ENEMIES[type], boss=!!a.boss;
  let mul = waveHp(c,wave,mod);
  // 3.1.8 풍년: the stage's animals (not its leaders) are tougher; the coin side is economy.baseBounty. 3.2.0: the rule of the animal's own
  // wave (the twist joins at wave 4), and the class rules (하늘 안개, 떼 지은 밤) below, after the story health cap.
  const omen=boss ? null : omenFx(c,wave);
  if (omen) mul *= omen.hp;
  if (boss) {
    // v2.1: a boss of an earlier chapter that returns mid-chapter uses returnBossHp (its own base HP scaled
    // to this chapter); the chapter's own boss and endless bosses keep bossHpMul.
    const own=!visitingBoss(c,wave);
    mul = bossScale(c.data.TUNING,c.s.chapter,own,type)*DIFFICULTY[c.s.difficulty].hp;
    // 3.6.0: an endless leader rises by endlessRise to the power ENDLESS_PAY.leaderRise (the animals keep the whole rise, waveHp): 1 to endless wave 30.
    if (c.s.mode==='endless') mul *= Math.min(ENDLESS.maxMultiplier, endlessGrowth(wave)*endlessRise(wave)**ENDLESS_PAY.leaderRise);
  }
  // v2.1: a returning species wears the chapter's tier (colour in the view) and is tougher for it. 3.8.0: the strength stage's tier and story health
  // (data/campaigns.js; the stage itself in 1부), and in 2부 the dealt head's length in place of 1부's roadFactor (forest.js headScale).
  const strength = strengthOf(c.s), tier = boss ? 0 : tierOf(type,strength);
  const spring=!!c.rules?.deal && c.s.mode==='story';
  const campaign=spring || (c.s.mode==='story' && c.data.TUNING.roadFactor?.[pathId]!==undefined);
  const factor=spring ? headScale(c,pathId) : campaign ? c.data.TUNING.roadFactor[pathId] : 1;
  const hp=campaign && !boss ? storyHealth(type,strength,factor,mul,elite,WAVE.eliteHp) :
    a.hp*mul*factor*(elite ? WAVE.eliteHp : 1)*TIERS[tier].hp;
  return hp*hpScale*(omen ? classHp(omen,type) : 1);
}
// A transformation, a split elite's litter and a fox's look-alikes start at a road distance; direct combat fixtures can also place a body at
// one; the wave spawner releases all arrivals at distance zero.
// plated (v3.1.6 갑옷 변종): wears the PLATED armour and health; the entity (and its spawn event) carries `plated` only then.
// armor and pace (v3.1.4 burrow guards): extra armour on top of the species', and a speed factor kept on the private record.
// decoy (v3.1.7 the frost fox's look-alikes): a boss body with no HUD, no bite and no bounty; the entity and its events carry `decoy` only then.
// affix and wanted (v3.1.8 a crowned elite's 정예 특성 id and its 현상수배 ring): the entity and its spawn event carry them only then; the numbers
// live on the private record (pace for a dash, barrier hits, a dig beat, the road distance a wanted body must not pass).
// seat (3.6.0 겨울 대장 넷이 숲으로): the species whose endless seat a winter leader took (data/endless-leaders.js), on the private record only: its kill
// pays that species' bounty (economy.deaths) and a frost fox's look-alikes take their share of the seat's health (clones).
export function spawn(c,type,pathId,wave,elite=false,d=0,lateral=0,origin='scheduled',fromId=null,hpScale=1,plated=false,armor=0,pace=1,decoy=false,affix=null,wanted=false,seat=null) {
  const a = ENEMIES[type], boss = !!a.boss;
  const tier=boss ? 0 : tierOf(type,strengthOf(c.s));
  const row=c.waveById.get(wave);
  const lanes=c.schedules?.get(row)?.lanes;
  if (fromId===null && d===0 && lanes?.has(pathId)) {
    lateral=lanes.get(pathId);
    lanes.set(pathId,-lateral);
  }
  const maxHp=enemyHp(c,type,pathId,wave,elite,row.mod,plated ? hpScale*PLATED.hp : hpScale)*(row.adapt ?? 1), flying=a.traits.includes('flying');
  // 3.1.8 서릿발: the stage's frost armour on the species it names (a mouse or an ant in stage 12 and 16). 3.2.0 철갑 눈: and on every animal
  // that has armour already (its species', its variant's plates, a guard's), by the rule of its own wave.
  const plates=(plated ? a.armor+PLATED.armor : a.armor)+armor;
  const frost=boss ? 0 : omenArmor(omenFx(c,wave),type,plates);
  const e = { id:fromId ?? newId(c),type,wave,x:0,y:flying?FLIGHT.height:0,z:0,yaw:0,hp:maxHp,maxHp,armor:plates+frost,size:a.size*(elite?WAVE.eliteSize:1),
    elite,boss,flying,hidden:a.traits.includes('hidden'),revealed:false,rolling:false,rushWarn:false,rush:false,frozen:0,stunned:0,slow:0,wet:0,poison:0,
    hitT:99,hitX:0,hitZ:0,pouch:0,ability:null,abilityT:0,pathId,d,spawnT:0,tier,bare:0,
    // Tier trait state (v2.1): a black animal starts shielded; angry and healing are set while they hold.
    shield:tierShields(TIERS[tier].trait),angry:false,healing:false,
    // New fields exist only where they are used: a plated body, and a 그림자 body's blur flag.
    ...(plated && { plated:true }),...(TIERS[tier].trait==='shadow' && { blur:false }),...(decoy && { decoy:true }),
    ...(affix && { affix }),...(wanted && { wanted:true }),
    // 3.3.0 산토끼: true while it is in the air of a leap (see moveEnemies); only a hare carries it.
    ...(a.ability.leap && { airborne:false }),
    // 3.5.0 the guests (sim/guests.js), each field only on its species: ball the 쇠똥구리's snowball as a share of its health (the view's size), gen a
    // 지렁이's split generation, winded a 고라니 that takes full damage now, digging and dig an 오소리 at its dig spot and its progress 0..1 (the view's
    // dig line), tint the tower family a 청개구리 wears (null: none yet).
    ...(type==='dungBeetle' && { ball:a.ability.start }),...(type==='worm' && { gen:0 }),...(type==='waterDeer' && { winded:false }),
    // 6.0.0 the seconds a leader of a flagged run stays dazed (sim/stagger.js).
    ...(boss && !decoy && c.v6?.stagger && { staggerT:0 }),
    // 6.0.0 what the view reads of a body that one of the new things moves (sim/wild).
    ...(c.v6?.wild && { trick:null }),
    ...(type==='badger' && { digging:false, dig:0 }),...(type==='treeFrog' && { tint:null }),
    // 6.0.0 what an animal may be given later, named at once like the private record below (undefined reads as absent).
    slick:undefined, king:undefined, grounded:undefined, shelled:undefined, flipped:undefined, shred:undefined };
  if (c.v6) e.mass=e.dusty=e.gnaw=undefined;   // (an old run's animals have none of these)
  const m = { segment:0, lateral, bossPace:boss ? leaderPace(c,type,wave) : 1, pace, timer:0, timer2:0, threshold:0, charge:0, enrage:false, swoop:false, pouchCount:0,
    reveal:0, surfaceT:0, slows:[], knock:0, mark:0, markValue:0, under:0, underValue:0, heal:0, healSum:0, controlImmune:0, sheetStop:false, stopT:0, flinch:0, knockLog:[],
    pool:{stacks:0,dps:0,shred:0,melt:0,t:0,max:0,owner:null,lethal:null,clock:0,cut:0}, lastBy:'hero',lastTower:null, dead:false,
    species:a, route:c.paths.get(pathId), tierRow:TIERS[tier], hud:null, summonT:0, flanked:false,
    // v3.1.7 boss state: pher (ant king aura seconds left), hold (fox crouch seconds), curl (hedgehog king curled).
    // v3.2.0 stand: the last stand (0 waiting, 1 bracing, 2 running, 3 spent); the seconds left of the brace or the run are the HUD record's standT.
    pher:0, hold:0, curl:false, stand:0, seat, staggers:0,
    // 3.8.0 봄숲: the bounty's head factor (economy.deaths), on 2부 boards only.
    coinScale:c.rules?.deal ? headScale(c,pathId) : undefined,
    // v3.1.8: the elite affix (null: none), a barrier's hits left, a burrower's dig beat (or null) and the road distance a wanted body must
    // not pass (0: none).
    affix, barrier:0, dig:null, wanted:0,
    // 3.3.0 스컹크: the tick before which it does not spray again (visitors.js spray).
    sprayAt:0,
    // 3.5.0 the guests (sim/guests.js): guest (one of the five: the hooks ask it first), ball (the 쇠똥구리's snowball in health), winded (the seconds a
    // 고라니 stays winded after it is let go), digAt and digT (an 오소리's dig spot on its road, guests.digSpot, and its seconds of digging so far).
    guest:isGuest(type), ball:type==='dungBeetle' ? a.ability.start*maxHp : 0, winded:0, digAt:type==='badger' ? digSpot(c,pathId).d : 0, digT:0,
    // 3.4.0 홀씨 그물: seconds a seed-glued bird stays down on the road, then seconds it cannot be glued again (combat.hit, moveEnemies).
    grounded:0, groundImmune:0,
    // 6.0.0 what dust, hands, the tail and the rule cards write here later. Named from the start (undefined, as if absent), so every private record keeps one
    // shape: a horde of three hundred bodies in twenty shapes made every read of them slow.
    firm:undefined, horde:undefined, inBall:undefined, dustBall:undefined, ballK:undefined, held:undefined, holdSlot:undefined, holdPaid:undefined, holdRun:undefined,
    door:undefined, doorOn:undefined, doorAge:undefined, doorBite:undefined, src:undefined, depth:undefined, pct:undefined, poolSeen:undefined,
    zapRest:undefined, dominoRest:undefined, bowlRest:undefined, danceRest:undefined, slipRest:undefined, burnAt:undefined,
    splashRest:undefined, frozeAt:undefined, lenses:undefined, sharded:undefined, staggerGap:undefined, upImmune:undefined, trio:undefined, trioAt:undefined, trioRest:undefined,
    // (2부: the bushes, the gust, the slime, the turtle's shell)
    bushWait:undefined, bushSeen:undefined, bushCut:undefined, bushKey:undefined, bushX:undefined, bushZ:undefined, windT:undefined, slimeT:undefined,
    shell:undefined, shellRest:undefined, lastHp:undefined, lossNow:undefined, lossT:undefined, lossPast:undefined, take:undefined, takeMul:undefined, flipT:undefined,
    wild:undefined, w:undefined };   // (sim/wild: the thing that moves it, and that thing's record of it)
  if (affix) {
    if (affix==='dash') m.pace*=AFFIXES.dash.speed;
    else if (affix==='barrier') m.barrier=AFFIXES.barrier.hits;
    else if (affix==='burrow') m.dig=AFFIXES.burrow;
  }
  if (wanted) m.wanted=WANTED.escape*m.route.length;
  // 3.6.0 겨울 황금 두꺼비 (TOAD): a toad under the winter rule is slick (no tower, trap, pool or fire finds it: it never joins c.grid, and combat.hit
  // and poison turn it away) and a king for TOAD.kingShare of the waves (a hash of the run's seed and the wave, so a retry and a reload agree; no
  // random draw). It sits on c.toads for the hero's catch (economy.catchToads); its leaps live on the private record, and `home`, the road
  // distance where it turns home before the trunk the open roads share (world.toadHome: the leader who waits where he starts a stage catches none).
  if (type==='toad' && toadRule(c,wave)) {
    e.slick=true;
    if (mix(c.s.run.seed,wave,SALT.kingToad)<TOAD.kingShare) { e.king=true; e.size*=TOAD.kingSize; }
    m.leapT=0; m.leaps=0; m.leapCd=0; m.caught=false; m.home=toadHome(c.paths,m.route,c.s.openPaths,TOAD.homeGap);
  }
  position(e,m.route,m);
  if (type==='moleking') m.timer=a.ability.burrow;
  c.mob.set(e,m); c.enemyById.set(e.id,e); c.s.enemies.push(e);
  if (e.slick) c.toads.push(e); else c.grid.add(e);
  row.alive++;
  if (c.v6 && a.wild) wildBorn(c,e,m);   // wild
  if (!c.seen.has(type)) { c.seen.add(type); c.emit('newEnemy',{enemy:type}); }
  // Told once per run like the first elite: the flag is written only when set and saved with the run record (a reload does not tell it again).
  if (plated && !c.s.run.platedSeen) { c.s.run.platedSeen=true; c.emit('newPlated',{enemy:type}); }
  if (fromId===null) c.emit('spawn',{id:e.id,enemy:type,pathId,x:e.x,z:e.z,elite,boss:boss && !decoy,origin,...(plated && { plated:true }),...(decoy && { decoy:true }),
    ...(affix && { affix }),...(wanted && { wanted:true })});
  else c.emit('transform',{fromId,toIds:[e.id],enemy:type,pathId,x:e.x,z:e.z});
  if (elite && !c.s.run.seenElite) {
    c.s.run.seenElite=true;
    c.emit('newElite',{});
    // Persist the run flag even if this spawn was delayed past the wave checkpoint.
    c.emit('checkpoint',{kind:'wave'});
  }
  if (boss && !decoy) {
    // stand and standT: the last stand (0 none, 1 bracing, 2 running; seconds left of the brace or the run), reach: metres the sprint covers in LAST_STAND.warn s (the
    // telegraph's length, set when it braces), road: the share of its road still ahead of it (the bar's race marker),
    // roar: how many ordinary animals of its wave its roar quickens now (ROAR).
    const hud = { id:e.id,type,hp:e.hp,maxHp:e.maxHp,phase:0,stand:0,standT:0,road:1,roar:0,reach:0 };
    m.hud = hud; c.s.bosses.push(hud); bossEvent(c,e,'intro',0);
  }
  if (type==='toad') c.emit('toad',{id:e.id,...(e.slick && { slick:true }),...(e.king && { king:true })});
  return e;
}
// 3.6.0 겨울 황금 두꺼비: whether a toad of `wave` is slick (TOAD): story stage TOAD.storyFrom on, endless wave TOAD.endlessFrom on.
export const toadRule=(c,wave)=>c.s.mode==='story' ? c.s.chapter>=(c.rules?.toadFrom ?? TOAD.storyFrom) : wave-ENDLESS.offset>=TOAD.endlessFrom;
export function status(c,e,status,on) { c.events.push({type:'status',id:e.id,status,on}); }
function bossEvent(c,e,ability,r) {
  e.ability=ability; e.abilityT=1.2; c.emit('bossAbility',{id:e.id,ability,x:e.x,z:e.z,r});
}
// Ownership stays with the calling wave even if the boss dies before release.
const reinforcementGap=Math.ceil(0.25/DT);
export function queueReinforcements(c,wave,type,pathId,count,origin='summon') {
  if (count<=0) return;
  // 3.4.0 review: a site the endless forest closed under a walking leader (the hold's fallback) sends nothing more; its road's open site does.
  pathId=liveSite(c,pathId);
  const row=c.waveById.get(wave), mouths=row.reinforcements??=new Map();
  const group={type,count,origin,next:null};
  const mouth=mouths.get(pathId);
  if (mouth) { mouth.tail.next=group; mouth.tail=group; }
  else mouths.set(pathId,{head:group,tail:group,ready:(c.burrowTick??c.tick??0)+reinforcementGap});
}
export function releaseReinforcements(c,row,occupied,fieldLimit=WAVE.fieldLimit) {
  const mouths=row.reinforcements;
  if (!mouths) return;
  const now=c.burrowTick??c.tick??0;
  for (const [path,mouth] of mouths) {
    if (c.s.enemies.length>=fieldLimit) break;
    if (now<mouth.ready || now<(c.reinforcementRelease?.get(path)??0) || occupied.has(path)) continue;
    const g=mouth.head;
    spawn(c,g.type,path,row.globalIndex,false,0,0,g.origin);
    occupied.add(path);
    (c.reinforcementRelease??=new Map()).set(path,now+reinforcementGap);
    if (--g.count===0) {
      mouth.head=g.next;
      if (!mouth.head) mouths.delete(path);
    }
  }
}
// The open roads an animal can walk (not the air lane), in the stage's order.
export const groundRoads=c=>c.s.openPaths.filter(id=>!c.paths.get(id)?.air);
// The flank comes out of the burrow of the next open ground road after the boss's own.
function flank(c,e,a) {
  const roads=groundRoads(c), at=roads.indexOf(liveSite(c,e.pathId));
  if (roads.length<2) return;
  const pathId=roads[(at+1)%roads.length];
  bossEvent(c,e,'flank',0);
  queueReinforcements(c,e.wave,a.flank,pathId,a.flankCount);
  c.emit('flank',{by:e.id,enemy:a.flank,pathId,count:a.flankCount});
}
function summon(c,e,a) {
  bossEvent(c,e,'summon',0);
  queueReinforcements(c,e.wave,a.summon,e.pathId,a.count);
}
export function thresholds(c,e) {
  const m=c.mob.get(e), a=ENEMIES[e.type].ability, ratio=e.hp/e.maxHp;
  if (m.hud) m.hud.hp=e.hp;
  if (e.type==='snail' && !m.threshold && ratio<a.threshold) {
    m.threshold++; e.armor=0; status(c,e,'shellBreak',true);
  }
  if (e.type==='kingbeetle') {
    while (m.threshold<a.thresholds.length && ratio<=a.thresholds[m.threshold]) {
      e.armor=a.armor[m.threshold]; m.hud.phase=++m.threshold;
      bossEvent(c,e,'shell',0); status(c,e,'shellBreak',true);
      if (a.shock) warnStun(c,e,a.shock);
      if (!e.flying && ratio<=a.takeoffAt && a.thresholds[m.threshold-1]<=a.takeoffAt) {
        e.flying=true; e.y=FLIGHT.height; bossEvent(c,e,'takeoff',0); status(c,e,'fly',true);
      }
      summon(c,e,a);
    }
  }
  if (e.type==='bear' && !m.enrage && ratio<=a.enrageAt) {
    m.enrage=true; m.hud.phase=1; m.summonT=a.summonEvery;
    bossEvent(c,e,'enrage',0); status(c,e,'enrage',true);
  }
  // v3.1.7 the half-health phases of the four late leaders (m.hud is null for a fox's look-alike). Each happens once.
  if (m.hud && !m.hud.phase) {
    if (e.type==='antking' && ratio<=a.callAt) { m.hud.phase=1; queenCall(c,e,a); }
    else if (e.type==='frostfox' && ratio<=a.cloneAt) { m.hud.phase=1; clones(c,e,a,m); }
    else if (e.type==='owl' && ratio<=a.huntAt) { m.hud.phase=1; m.huntWait=0; }
    else if (e.type==='hedgeking' && ratio<=a.rainAt) {
      m.hud.phase=1; bossEvent(c,e,'rain',0);
      // A curl in progress keeps its pose (the cry is only the event and its sound).
      if (m.curl) { e.ability='curl'; e.abilityT=m.charge; }
    }
  }
}
// 개미왕 at half health: every open burrow sends `callCount` ants (the whole stage's mouths, not only its own).
function queenCall(c,e,a) {
  let roads=groundRoads(c);
  // 3.4.0: in the grown endless forest (up to eight roads) the call reaches its own road and the next three open ones after it, in the forest's
  // order, so eight burrows do not pour out twice the ants the four-road forest was tuned for. Four roads or fewer: every one, as before.
  if (c.s.mode==='endless' && roads.length>4) {
    const at=Math.max(0,roads.indexOf(liveSite(c,e.pathId)));
    roads=[0,1,2,3].map(i=>roads[(at+i)%roads.length]);
  }
  bossEvent(c,e,'call',0);
  for (const pathId of roads) queueReinforcements(c,e.wave,a.call,pathId,a.callCount);
  c.emit('queenCall',{by:e.id,enemy:a.call,count:a.callCount,pathIds:roads});
}
// 서리 여우 at half health: `clones` look-alikes join it on the road, behind and ahead (a pair CLONE_GAP m out, a second pair
// CLONE_STEP m further). The fox rig is about 4 m long with its tail, so a closer twin would overlap it into one smeared animal.
const CLONE_GAP=3.6, CLONE_STEP=1.8;
function clones(c,e,a,m) {
  bossEvent(c,e,'clone',0);
  const length=m.route.length;
  for (let k=0;k<a.clones;k++) {
    // 3.1.9: a look-alike needs room on the field like every other body (the field limit is a ceiling: stage-check read 301 and 302 at the
    // fox's half health in the crowded stages 11 and 17).
    if (c.s.enemies.length>=WAVE.fieldLimit) break;
    const d=Math.max(0,Math.min(length-0.5,e.d+(k%2 ? 1 : -1)*(CLONE_GAP+CLONE_STEP*Math.floor(k/2))));
    // 3.6.0: a fox in an endless seat (data/endless-leaders.js) has the seat's health, and its look-alikes their share of it.
    spawn(c,e.type,e.pathId,e.wave,false,d,0,'decoy',null,a.cloneHp*(m.seat ? ENEMIES[m.seat].hp/m.species.hp : 1),false,0,1,true);
  }
  c.emit('clone',{by:e.id,count:a.clones});
}
// 3.5.0 지렁이 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): called by combat.hit with a hit's `net` (after matchups and armour, before the cap at its
// health); true when the hit split the worm instead of landing. A direct hit of at least wormCut (a big hit for its wave) cuts it in two where it stands: it
// keeps half its health and half its max health, a generation more and `shrink` of its size, and a twin as big comes out beside it through spawn() (the
// wave row counts it alive, as a split elite's litter; the twin starts with no venom, slow or mark of its own). A quarter (`gens`) takes hits as they
// come; nor does a venom or fire tick, the burning log's crush or the acorn bombardment split it, nor a hit while it has `floor` of its health or less
// (the big hit lands: a chipped worm dies), nor one while the field is full. The hit deals nothing ('hit' with dmg 0 and split, the view's "둘로!"),
// still counts as the tower's last hit on it, and the rule is told once.
export function splitWorm(c,e,m,p,net,x,z) {
  const a=m.species.ability;
  if (p.by==='dot' || p.by==='fire' || p.by==='log' || p.by==='ult') return false;
  if (e.gen>=a.gens || net<wormCut(c,e.wave,e.gen) || e.hp<=a.floor*e.maxHp || c.s.enemies.length>=WAVE.fieldLimit) return false;
  const hp=e.hp/2, maxHp=e.maxHp/2, gen=e.gen+1, size=e.size*a.shrink, ox=e.x, oz=e.z;
  m.lateral-=a.gap; position(e,m.route,m); c.grid.moved(e,ox,oz);
  Object.assign(e,{hp,maxHp,gen,size,hitT:0,hitX:e.x-x,hitZ:e.z-z});
  const twin=spawn(c,e.type,e.pathId,e.wave,e.elite,e.d,m.lateral+2*a.gap,'split'), tm=c.mob.get(twin);
  // A shield the twin's tier would give it was the parent's, and it is spent (combat.hit takes it before a split).
  Object.assign(twin,{hp,maxHp,gen,size,shield:false,hitT:0,hitX:twin.x-x,hitZ:twin.z-z});
  m.lastBy=tm.lastBy=p.by; m.lastTower=tm.lastTower=typeof p.owner==='number' ? p.owner : null; tm.twin=true;
  c.events.push({type:'hit',id:e.id,dmg:0,dtype:p.dtype,crit:p.crit,blocked:false,resist:false,x:e.x,y:e.y,z:e.z,big:false,by:p.by,split:true,...p.contact});
  c.emit('split',{id:e.id,x:e.x,z:e.z,count:2,worm:true});
  tell(c,'worm');
  return true;
}
// 3.5.0 review: the hit that cuts a 지렁이 of generation `gen`: `cut` of a plain worm of its wave (the species' health × waveHp, halved per generation),
// not of the body's own health. A stage-13 worm wears its road's factor, its tier, the omen and the 3.4.3 acorn factor on top (69-136k), so at `cut` of
// that (0.25 then) no tower's hit (an L5 cannon's 1-3k) ever cut one and the rule stayed unseen. The yardstick is what the stage plans and towers
// meet; the damage forecast prices the same number (damage-forecast.js traffic).
export const wormCut=(c,wave,gen=0,mod)=>ENEMIES.worm.ability.cut*ENEMIES.worm.hp*waveHp(c,wave,mod)*0.5**gen;
export function addSlow(m,amount,duration) {
  if (!amount || !duration) return;
  for (const slow of m.slows) if (slow.amount===amount) { slow.t=Math.max(slow.t,duration); return; }
  m.slows.push({amount,t:duration});
}
// The hero startles underground animals within HERO.reveal (they stay revealed revealLinger s after). v2.1: a leaf trap
// popping under a burrowed boss reveals it for TRAP.bossReveal s; the larger reveal wins.
export function reveal(c) {
  // 3.1.8 밤: the stage's night doubles the circle the hero startles underground animals out of.
  const nearby=c.grid.near(c.s.hero.x,c.s.hero.z,HERO.reveal*(omenFx(c)?.reveal ?? 1),c.neighbors);
  for (let i=0;i<nearby.length;i++) {
    const m=c.mob.get(nearby[i]); m.reveal=Math.max(m.reveal,HERO.revealLinger);
  }
  const enemies=c.s.enemies;
  for (let i=0;i<enemies.length;i++) {
    const e=enemies[i], m=c.mob.get(e);
    // 3.8.0 a diving 수달 대장 is under water, not underground: the hero's circle and a trap show it nothing (area damage still reaches it).
    // 6.0.0 nor a body in its dust (sim/dust.js).
    const revealed=e.hidden && m.reveal>0 && !e.diving && !e.dusty;
    if (revealed!==e.revealed) { e.revealed=revealed; status(c,e,'revealed',revealed); }
    m.reveal=dec(m.reveal,DT);
  }
}
// 마지막 질주 (v3.2.0, constants.js LAST_STAND): the first time a leader's health is at or below `at` of its maximum it braces for `brace` s (speed
// 0: the view marks the road ahead), then runs for `run` s at `mult` times its pace. m.stand: 0 waiting, 1 bracing, 2 running, 3 spent (the HUD
// record's stand maps spent to 0); hud.standT is the one clock, the seconds left of the brace or the run, for the bar and the view. Returns the leader's speed multiplier
// for the tick: `boost` (what its own ability gives: charge, curl, hunt, enrage), 0 while it braces, and `mult` when that is more than `boost` while
// it runs (the two never stack). The bear (LAST_STAND.except) and a look-alike (no HUD) never stand. Everything is a function of the tick: no draw.
// 3.2.2: a sprint never exceeds LAST_STAND.cap m/s, or the leader's own walk when that is above it (sprintOf); `walk` is the leader's pace in m/s.
export const sprintOf = walk => Math.min(walk * LAST_STAND.mult, Math.max(walk, LAST_STAND.cap));
function lastStand(c,e,m,boost,walk) {
  // 3.7.0 a master (data/enemies.js `master`: the eagle) has its bar's breaks instead (sim/phase.js): no last stand.
  if (m.species.master) return boost;
  const hud=m.hud;
  if (m.stand===0) {
    if (!(e.hp>0) || e.hp>e.maxHp*LAST_STAND.at+1e-9 || LAST_STAND.except.includes(e.type)) return boost;
    // A leader that walks as fast as a sprint may go has nothing to speed up (the stage 19 mole king): no brace and no telegraph.
    if (walk>=LAST_STAND.cap) { m.stand=3; return boost; }
    m.stand=1; hud.standT=LAST_STAND.brace; hud.stand=1; hud.reach=sprintOf(walk)*LAST_STAND.warn;
    bossEvent(c,e,'brace',0);
    return 0;
  }
  if (m.stand===3) return boost;
  hud.standT=dec(hud.standT,DT);
  if (m.stand===1) {
    if (hud.standT) return 0;
    m.stand=2; hud.standT=LAST_STAND.run; hud.stand=2;
    bossEvent(c,e,'sprint',0);
    return Math.max(boost,LAST_STAND.mult);
  }
  if (!hud.standT) { m.stand=3; hud.stand=0; return boost; }
  return Math.max(boost,LAST_STAND.mult);
}
// 박쥐: a flier zigzags across its road, `amp` m to each side over `length` m of the road (a phase of its own by id; it eases in over the first 3 m, so a
// body leaves the burrow on the road's line). The heading follows the weave. Called right after position(), which has just set e.x, e.z and e.yaw.
const WEAVE_EASE=3;
// 3.7.0 제비: seconds its dip takes to go down and to come back up (moveEnemies).
const DIP_EASE=0.3;
function weave(e,a) {
  const k=Math.PI*2/a.length, ease=Math.min(1,e.d/WEAVE_EASE), turn=e.d*k+e.id*2.399963;
  const side=Math.sin(turn)*a.amp*ease;
  e.x+=side*Math.cos(e.yaw); e.z-=side*Math.sin(e.yaw);
  e.yaw+=Math.atan(Math.cos(turn)*a.amp*k*ease);
}
// The waves that have a leader alive on the road this tick (the roar, ROAR), how many ordinary animals each roars, and the wave of each HUD record's
// leader (-1: not roaring): module scratch, rebuilt by every moveEnemies.
const roaring=[], roared=[], hudWaves=[];
// What healer `e` (a ladybug, a 치유 후광 elite: row `a`) mends a leader a second: `bossHeal` of the leader's own health. 3.6.0 (the measurement: past endless
// wave 120 a ladybug's half percent of a leader's huge health a second cancelled most of what a board dealt it) the endless forest, from wave FOREST.from,
// mends a leader at most ENDLESS_PAY.leaderHeal of the healer's own health a second, what it mends a friend its own size: an escort is a nuisance, not a
// wall. The story keeps its rule.
function leaderHeal(c,e,leader,a) {
  const heal=a.bossHeal*leader.maxHp;
  return c.s.mode==='endless' && leader.wave-ENDLESS.offset>=FOREST.from ? Math.min(heal,ENDLESS_PAY.leaderHeal*e.maxHp) : heal;
}
// ---- 3.9.0 꽃밭 (docs/SEQUEL.md F4): the bushes' hold ----
// A ground body that is not a leader (nor a flyer, a hare in the air, a hidden body or a slick toad) walking into a bush waits for the bush's next
// release: the releases fall every ZONE.flower.beat s from the bush's first (table.beats, a mix of the seed), so every body waiting there leaves on
// the same tick. A crowned elite leaves after ZONE.flower.eliteWait s at most. Once a bush (m.bushSeen: a bit per table bush; m.poolSeen the
// basket's pools by id); no stun, no controlImmune, no draw. m.bushWait the seconds left, m.bushKey/bushX/bushZ the bush (the release's event).
export const holdable=e=>!e.boss && !e.flying && !e.airborne && !e.hidden && !e.slick;
export function waitAtBush(c,e,m,key,x,z,first) {
  const F=ZONE.flower, u=((c.s.t-first)%F.beat+F.beat)%F.beat, cut=e.elite && F.beat-u>F.eliteWait;
  m.bushWait=cut ? F.eliteWait : F.beat-u; m.bushCut=cut; m.bushKey=key; m.bushX=x; m.bushZ=z;
  // '냠냠' over the bush, at most once in ZONE.flower.yum s a bush (view only: no sound).
  const yum=c.bushYum??=new Map();
  if (!(c.s.t<(yum.get(key) ?? -Infinity)+F.yum)) { yum.set(key,c.s.t); c.emit('bushYum',{x,z}); }
}
// The releases of this tick, by bush (module scratch, emitted once a bush at the end of moveEnemies): [key, x, z, n] runs.
const released=[];
function release(m) {
  if (m.bushCut) return;
  for (let i=0;i<released.length;i+=4) if (released[i]===m.bushKey) { released[i+3]++; return; }
  released.push(m.bushKey,m.bushX,m.bushZ,1);
}
// ---- 3.9.0 도롱뇽's slime: the pieces age here once a tick, before the grid is rebuilt (so it is last tick's): a ground body (no leader, no
// salamander) within SLIME_R m of one walks faster for SLIME.after s. A piece is {x, z, t, owner} (owner: the salamander's record, which counts its
// own); freed pieces are kept for reuse. ----
function slimeTick(c) {
  const list=c.slime;
  let keep=0;
  for (let i=0;i<list.length;i++) {
    const p=list[i];
    if (!(p.t=dec(p.t,DT))) { p.owner.slimes--; p.owner=null; c.slimeFree.push(p); continue; }
    list[keep++]=p;
    const near=c.grid.near(p.x,p.z,SLIME_R,c.neighbors);
    for (let j=0;j<near.length;j++) { const o=near[j]; const om=o.hp>0 && o.type!=='salamander' && holdable(o) && c.mob.get(o); if (om) om.slimeT=SLIME.after; }
  }
  list.length=keep;
}
// A salamander that has walked SLIME.every m since its last piece leaves one where it stands (none past its own SLIME.perBody or the field's cap).
function dropSlime(c,e,m) {
  if (m.slimeD===undefined) { m.slimeD=e.d; m.slimes=0; return; }
  if (e.d-m.slimeD<SLIME.every) return;
  m.slimeD=e.d;
  const list=c.slime??=[];
  if (m.slimes>=SLIME.perBody || list.length>=SLIME.cap) return;
  const p=(c.slimeFree??=[]).pop() ?? {};
  p.x=e.x; p.z=e.z; p.t=SLIME.life; p.owner=m; m.slimes++;
  list.push(p);
  c.emit('slime',{x:e.x,z:e.z});  // view/zones.js draws the piece for its life (view only)
}
// A fountain's water washes the pieces within r m of (x, z) (combat.js: a pulse).
export function washSlime(c,x,z,r) {
  const list=c.slime;
  if (!list?.length) return;
  let keep=0, n=0;
  for (let i=0;i<list.length;i++) {
    const p=list[i];
    if ((p.x-x)**2+(p.z-z)**2<=r*r) { p.owner.slimes--; p.owner=null; c.slimeFree.push(p); n++; }
    else list[keep++]=p;
  }
  list.length=keep;
  if (n) c.emit('slimeWash',{x,z,r,n});
}
export function moveEnemies(c) {
  if (c.v6) holdTick(c);
  const chapterSpeed=c.data.TUNING.speedMul?.[c.s.chapter-1]??WAVE.speedMul;
  const speedMul=chapterSpeed*DIFFICULTY[c.s.difficulty].speed;
  // 3.1.8 겨울 징조: 질풍 (the animals' pace) and 얼음 길 (how much of a slow an animal feels), neutral without an omen. 3.2.0: read for the animal's
  // own wave (a twist joins at wave 4), once per run of animals of the same wave with the wave's modifier below; 녹는 길 (`melt`) also.
  let gale=1, thaw=1, melt=0, dusk=1, tail=1;
  const enemies=c.s.enemies, healers=c.healers, healed=c.healed;
  let healerCount=0, healedCount=0, needsSweep=false, modWave=-1, modRush=1, modRoar=1, modSlot=-1;
  // 대장의 함성 (v3.2.0, ROAR): the waves of the leaders that are alive and have not reached the door (a look-alike has no HUD record).
  roaring.length=0; hudWaves.length=0;
  // 4.0.0 봄 잔치: while a 봄곰's howl lasts (its m.howl, howl), every other animal walks HOWL.pace times as fast.
  let howling=1;
  for (const hud of c.s.bosses) {
    const leader=c.enemyById.get(hud.id), alive=!!leader && leader.hp>0 && leader.d<c.mob.get(leader).route.length;
    hudWaves.push(alive ? leader.wave : -1);
    if (alive && !roaring.includes(leader.wave)) roaring.push(leader.wave);
    if (alive && leader.type==='bear') { const n=c.mob.get(leader); if (n.howl>0) { n.howl=dec(n.howl,DT); howling=HOWL.pace; } }
  }
  roared.length=roaring.length; roared.fill(0);
  // 3.7.0 솔숲 송진 (sim/zones.js): the spots of the board on show, read once a tick (null outside a resin zone). 3.8.0: and the 여울 bands.
  const resin=resinAt(c), shallow=shallowsAt(c);
  // 3.9.0 꽃밭: the bushes (null outside a flower ground) and the slime, before the grid is rebuilt.
  const flower=flowerAt(c);
  if (c.slime?.length) slimeTick(c);
  c.grid.clear();
  for (let i=0;i<enemies.length;i++) {
    const e=enemies[i], m=c.mob.get(e), a=m.species;
    m.knock=dec(m.knock,DT); m.mark=dec(m.mark,DT);
    // 3.4.0 review: a weaker mark that waited under a stronger one (combat.markFor) takes over when the stronger ends.
    if (m.under>0) { m.under=dec(m.under,DT); if (!(m.mark>0)) { m.markValue=m.underValue; m.mark=m.under; m.under=0; } }
    if (e.bare && !(e.bare=dec(e.bare,DT))) status(c,e,'bare',false);
    // v2.1 mole beat: one beat on sim time for every digging animal on the map, so whole columns duck for `dig` s and
    // peek for `peek` s together (s.t is restored, so retries and reloads keep the phase). A trap pop throws one up for
    // its surfaceT. The mole king keeps its own cycle (it has no dig field).
    // v3.1.8 a 굴파기 elite keeps the same beat (m.dig is its own row, null for every other body).
    const dig=e.boss ? null : a.ability?.dig ? a.ability : m.dig;
    if (dig) {
      m.surfaceT=dec(m.surfaceT,DT);
      const cycle=dig.dig+dig.peek;
      const hidden=!m.surfaceT && (c.s.t%cycle)<dig.dig;
      if (hidden!==e.hidden) { e.hidden=hidden; status(c,e,hidden?'burrow':'surface',true); }
    }
    e.slow=0; m.heal=0;
    let kept=0;
    for (const slow of m.slows) {
      e.slow=Math.max(e.slow,slow.amount); slow.t=dec(slow.t,DT);
      if (slow.t) m.slows[kept++]=slow;
    }
    m.slows.length=kept;
    const trait=m.tierRow.trait;
    let speed=a.speed*m.tierRow.speed;
    if (trait==='enrage') {
      const angry=e.hp<e.maxHp*TIER_TRAIT.enrageAt;
      if (angry!==e.angry) { e.angry=angry; status(c,e,'enrage',angry); }
      if (angry) speed*=TIER_TRAIT.enrageSpeed;
    } else if (trait==='regen') {
      const healing=e.hitT>=TIER_TRAIT.regenAfter && e.hp<e.maxHp;
      if (healing) e.hp=Math.min(e.maxHp,e.hp+e.maxHp*TIER_TRAIT.regen*DT);
      e.healing=healing;
    } else if (trait==='shadow') {
      e.blur=blurredAt(e.id,e.spawnT);
    }
    // 3.2.0 녹는 길: an animal (not a leader, and not a purple one, which has its own faster mending) not hit for TILT.meltAfter s heals `melt`
    // of its health a second, the red-tier path (a venom tick is not a hit). The wave's rule is read below, so the test comes after it.
    if (e.wave!==modWave) {
      modWave=e.wave; modRush=c.waveById.get(e.wave)?.mod==='rush'?THREAT.modRushSpeed:1;
      modSlot=roaring.indexOf(e.wave); modRoar=modSlot<0?1:ROAR.mult;
      const omen=omenFx(c,e.wave);
      if (c.v6) tail=tailPace(c,e.wave);
      gale=omen?.speed ?? 1; thaw=omen?.frost ?? 1; melt=omen?.regen ?? 0; dusk=omen?.dusk ?? 1;
    }
    if (melt && !e.boss && trait!=='regen') {
      const healing=e.hitT>=TILT.meltAfter && e.hp<e.maxHp && e.hp>0;
      if (healing) e.hp=Math.min(e.maxHp,e.hp+e.maxHp*melt*DT);
      e.healing=healing;
    }
    if (e.type==='snail' && m.threshold) speed=a.ability.crackedSpeed;
    // 3.4.0 홀씨 그물: a grounded bird glides down to GROUNDED.y and walks the road as a ground body. Its time runs out only while it can
    // move (a freeze or a stun holds the clock too); then it takes off again (flying, back up to FLIGHT.height) and cannot be glued for
    // GROUNDED.immune s. The sim moves e.y; the view only reads it.
    if (m.grounded>0) {
      if (!e.frozen && !e.stunned) m.grounded=dec(m.grounded,DT);
      e.y+=(GROUNDED.y-e.y)*Math.min(1,DT*8);
      // 3.7.0: the immunity the grounding set (combat.groundFlyer: the eagle's net is longer), GROUNDED.immune before any.
      if (!m.grounded) { e.flying=true; e.grounded=false; m.groundImmune=m.upImmune ?? GROUNDED.immune; status(c,e,'grounded',false); }
    } else if (e.grounded===false && e.y<FLIGHT.height) e.y=Math.min(FLIGHT.height,e.y+(FLIGHT.height-e.y)*Math.min(1,DT*5)+1e-3);
    if (m.groundImmune) m.groundImmune=dec(m.groundImmune,DT);
    if (e.type==='glider') {
      const {interval,duration}=a.ability;
      const phase=(e.spawnT+DT+1e-9)%interval-(interval-duration);
      const flying=phase>=0;
      if (e.flying!==flying) { e.flying=flying; status(c,e,'fly',flying); }
      e.y=flying ? FLIGHT.height*Math.min(1,(phase+DT)/0.25,(duration-phase)/0.35) : 0;
    }
    // 3.7.0 솔숲 제비: `time` s of every `every` (a phase of its own, (id*0.37) % every) it flies low on the road, a ground body (no `grounded` status
    // and no immunity after); dipWarn the `warn` s before (the view's shadow). Its height is a function of the phase: down over the warning's last
    // DIP_EASE s, up over the first DIP_EASE s after (below the seed net's climb, which eases e.y up after a grounding). A grounded one waits.
    if (a.ability.dip && !(m.grounded>0)) {
      const {every,time,warn}=a.ability.dip, u=(e.spawnT+DT+(e.id*0.37)%every+1e-9)%every, low=u>=every-time;
      e.dipWarn=!low && u>=every-time-warn; e.dipped=low; e.flying=!low;
      const k=low ? 1 : Math.max(0,1-(every-time-u)/DIP_EASE,1-u/DIP_EASE), y=FLIGHT.height-(FLIGHT.height-GROUNDED.y)*k;
      e.y=e.grounded===false ? Math.min(e.y,y) : y;
    }
    if (e.type==='hedgehog') {
      const rolling=(e.spawnT+DT+1e-9)>=a.ability.interval && ((e.spawnT+DT+1e-9)%a.ability.interval)<a.ability.duration;
      if (rolling!==e.rolling) { e.rolling=rolling; status(c,e,'rolling',rolling); }
      if (rolling) speed*=a.ability.speedMul;
    }
    // 3.3.0 산토끼: a leap (a.ability.air s of every a.ability.interval, a phase of its own by id) is `leap` times its pace and arcs through the air; the
    // rest of the cycle it crouches at `rest` times it. 박쥐: a night rule (밤, 떼 지은 밤) quickens the animals that fly by night (dusk).
    if (e.type==='hare') {
      const {interval,air,leap,rest,height}=a.ability;
      // A frozen or stunned hare stays on the ground (it neither hops in place nor dodges a trap while held).
      const phase=(e.spawnT+DT+(e.id*0.61803398875%1)*interval+1e-9)%interval, up=phase<air && !e.frozen && !e.stunned;
      if (up!==e.airborne) { e.airborne=up; status(c,e,up ? 'leap' : 'land',true); }
      e.y=up ? height*Math.sin(Math.PI*phase/air) : 0;
      speed*=up ? leap : rest;
    } else if (dusk>1 && a.traits.includes('nocturnal')) speed*=dusk;
    // 3.5.0 a guest's rule for the tick (sim/guests.js), once its slows are rebuilt above: the 고라니's winded clock, the 오소리's dig.
    if (m.guest) speed*=guestMove(c,e,m,a.ability,m.route);
    // 3.7.0 솔숲 송진: a ground body on a stretch of resin walks ZONE.resin.slow slower (a leader half of it, combat.slowFor), refreshed while it stays.
    // A slick toad is off every ground rule (it walks no honey either). 독수리 대장's gust: ×WIND.mul while m.windT lasts (a new gust only refreshes it).
    if (resin && !e.flying && !e.slick && inResin(resin,e)) {
      const amount=slowFor(e,ZONE.resin.slow);
      addSlow(m,amount,ZONE.resin.refresh); e.slow=Math.max(e.slow,amount);
    }
    // 3.8.0 버섯 개울 여울 (sim/zones.js inShallows): a ground body in a band walks its species' ability.shallows times its pace (the otter 1.6), the
    // 수달 대장 its own and every other ZONE.shallows.pace, and is wet in it and ZONE.shallows.wet s after it leaves. A pace, not a slow: honey and a
    // fountain do not stack with it.
    if (shallow && inShallows(shallow,e)) {
      speed*=a.ability?.shallows ?? (e.type==='otterking' ? 1 : ZONE.shallows.pace);
      if (!e.wet) status(c,e,'wet',true);
      e.wet=Math.max(e.wet,ZONE.shallows.wet);
    }
    if (m.windT>0) { speed*=WIND.mul; m.windT=dec(m.windT,DT); }
    // 3.9.0 꽃밭: a body on the salamander's slime walks faster; a body in a bush waits for its release (holdable, waitAtBush).
    if (m.slimeT>0) { speed*=SLIME.speed; m.slimeT=dec(m.slimeT,DT); }
    if (m.bushWait>0) { if (!(m.bushWait=dec(m.bushWait,DT))) release(m); }
    else if (flower && holdable(e)) {
      const i=bushOf(flower,e);
      if (i>=0 && !((m.bushSeen ?? 0)>>i&1)) { m.bushSeen=(m.bushSeen ?? 0)|1<<i; waitAtBush(c,e,m,i,flower.spots[i].x,flower.spots[i].z,flower.beats[i]); }
    }
    if (m.bushWait>0) speed=0;
    // 4.0.0 풍차 언덕: a 거북 in its shell or on its back stands (turtleTick); a 큰뿔 사슴 stands in its warning, a fall or a slip and runs its charge
    // at charge.pace (stag). The 봄곰's howl quickens every other animal.
    if (e.type==='turtle') { if (turtleTick(c,e,m,a)) speed=0; }
    else if (e.type==='stag') speed*=m.warnT>0 || m.downT>0 ? 0 : m.runTo>0 ? a.ability.charge.pace : 1;
    if (howling>1 && !e.boss) speed*=howling;
    let boost=m.enrage || m.charge>0 ? a.ability.speedMul : 1;
    const own=boost;
    // 6.0.0 a dazed leader stands (sim/stagger.js), and its last stand's clock with it.
    const dazed=e.staggerT>0;
    if (dazed) speed=0;
    if (e.boss && m.hud && !dazed) boost=lastStand(c,e,m,boost,speed*speedMul*Math.max(1,modRush)*m.bossPace*own);
    speed*=boost;
    // v3.1.7: ants near the ant king run faster; the fox stands still while it crouches on its frost mark.
    if (m.pher>0) { speed*=PHER.auraSpeed; m.pher=dec(m.pher,DT); }
    if (m.hold>0) speed=0;
    const route=m.route, left=route.length-e.d;
    // Barn rush (from global wave rushFrom): flagged at warnDistance, ×rushSpeed for the last
    // rushDistance meters, once per animal. Bosses keep their pace.
    // 3.5.0: an 오소리 that broke out under the barn (guestMove) is at the door already; it never smells the barn on the way. 3.6.0 a slick toad
    // bites nothing and turns home before the trunk (m.home): it never smells the barn either (no sprint, no 'rush' alarm).
    if (!e.boss && !e.breach && !e.slick && e.wave>=THREAT.rushFrom) {
      if (!e.rushWarn && left<=THREAT.warnDistance+1e-9) { e.rushWarn=true; c.emit('rushWarn',{id:e.id}); }
      if (!e.rush && left<=THREAT.rushDistance+1e-9) { e.rush=true; c.emit('rush',{id:e.id}); }
    }
    // A rush wave and the barn rush do not stack; the larger multiplier wins. Non-boss speed is capped.
    // The wave's modifier, roar slot and rules are looked up once per run of animals of the same wave (above), not once per animal.
    if (modSlot>=0 && !e.boss) roared[modSlot]++;
    const rush=Math.max(modRush,e.rush?THREAT.rushSpeed:1);
    let nominal=e.boss ? speed*speedMul*rush*m.bossPace : Math.min(THREAT.maxSpeed,speed*speedMul*rush*m.pace*gale*modRoar);
    // The sprint stops at LAST_STAND.cap, or at the leader's own pace when that is above it (the multiplier is in `boost`, the rest of the pace is not).
    if (boost>own) nominal=Math.min(nominal,Math.max(nominal/boost*own,LAST_STAND.cap));
    if (e.slick) nominal+=toadLeap(c,e,m);
    // 6.0.0 the dust's run, the run after an over-hold, a leader's last breath (sim/dust.js, hands.js, feel.js).
    if (c.v6) {
      nominal=dustPace(c,e,m,route,nominal);
      if (m.held) nominal=holdPace(c,e,m,nominal);
      if (m.wild!==undefined) nominal=wildPace(c,e,m,route,nominal);   // wild
      m.firm=(tail>1 || m.w?.firm===true) && !e.boss && !e.slick;   // 꼬리 뛰기: twice the pace, and no shove takes it back (nor one of a file of boards, sim/wild/plank.js)
      if (e.boss) nominal=bossTires(c,e,m,route,nominal); else if (m.firm) nominal*=tail;
    }
    if (!e.frozen && !e.stunned) {
      // An airborne hare feels no slow (honey, water, ice are ground things); a freeze or a stun still holds it.
      const held=e.airborne ? 0 : Math.min(STATUS.maxSlow,e.slow), before=e.d;
      // 3.6.0 a slick toad stops where it turns home (m.home): the end of its walk, an escape (economy.leaks).
      const to=Math.min(e.slick ? m.home : route.length,e.d+DT*nominal*(1-held*frostResistOf(trait)*(e.boss ? 1 : thaw)));
      e.d=c.hold?.on ? holdCap(c,e,m,to) : to;
      position(e,route,m);
      // 3.5.0 쇠똥구리: its snowball grows by the metres it walks, while it has one (sim/guests.js grow). 오소리: it walks no further than its dig
      // spot (guestMove digs there from the next tick).
      if (m.ball>0 && e.d>before) grow(e,m,a.ability,e.d-before);
      if (m.digAt && !e.breach && e.d>m.digAt) { e.d=m.digAt; position(e,route,m); }
      if (a.ability.amp) weave(e,a.ability);
      if (a.ability.slime) dropSlime(c,e,m);
    }
    if (m.wild!==undefined) wildPlace(c,e,m);   // wild
    if (m.hud) m.hud.road=1-e.d/route.length;
    // v3.1.8 현상수배: past its escape distance the ring goes out (told once); the bounty is only paid before it.
    if (m.wanted>0 && e.d>=m.wanted) { m.wanted=0; e.wanted=false; c.emit('wantedLost',{id:e.id,x:e.x,z:e.z}); }
    // Knockback later in the tick can only move a body away from the door.
    if (e.d>=(e.slick ? m.home : route.length) || e.hp<=0) needsSweep=true;
    // Control recovery (D3): a thaw or a stun ending grants controlImmune s against both.
    m.controlImmune=dec(m.controlImmune,DT); m.flinch=dec(m.flinch,DT);
    if (e.frozen || e.stunned) m.stopT+=DT;
    if (e.frozen && !(e.frozen=dec(e.frozen,DT))) { status(c,e,'frozen',false); m.controlImmune=STATUS.controlImmune; }
    if (e.stunned && !(e.stunned=dec(e.stunned,DT))) { status(c,e,'stun',false); m.controlImmune=STATUS.controlImmune; }
    if (e.wet && !(e.wet=dec(e.wet,DT))) status(c,e,'wet',false);
    m.charge=dec(m.charge,DT); e.hitT=Math.min(99,e.hitT+DT); e.spawnT+=DT;
    e.abilityT=dec(e.abilityT,DT); if (!e.abilityT) e.ability=null;
    if (!e.slick) c.grid.add(e);
    if ((e.type==='ladybug' || m.affix==='heal') && e.hp>0 && !e.frozen && !e.stunned) healers[healerCount++]=e;
  }
  // 3.9.0 꽃밭: each bush that let its waiters go this tick (the view shakes it and lets a few petals fly).
  if (released.length) { for (let i=0;i<released.length;i+=4) c.emit('bushRelease',{x:released[i+1],z:released[i+2],n:released[i+3]}); released.length=0; }
  // The HUD records say how many animals of the leader's wave its roar quickens (the bar's line shows only while some are).
  for (let i=0;i<hudWaves.length;i++) c.s.bosses[i].roar=hudWaves[i]<0 ? 0 : roared[roaring.indexOf(hudWaves[i])];
  healers.length=healerCount;
  // Each ladybug tends at most STATUS.healNeighbours wounded friends (grid order), bounding dense clusters
  // (D24). Healers scan an index of wounded animals only, so a healthy crowd costs nothing to skip; it is
  // filled in enemy order like the main grid, so the chosen friends are the same.
  if (healerCount) {
    const wounded=c.wounded;
    wounded.clear();
    for (let i=0;i<enemies.length;i++) {
      const e=enemies[i];
      if (e.hp>0 && e.hp<e.maxHp) wounded.add(e);
    }
    for (let i=0;i<healerCount;i++) {
      const e=healers[i];
      // A ladybug and a 치유 후광 elite tend the same way (the elite's row has the ladybug's three numbers).
      const a=e.type==='ladybug' ? ENEMIES.ladybug.ability : AFFIXES.heal;
      const friends=wounded.near(e.x,e.z,a.radius,c.neighbors,STATUS.healNeighbours,other=>other!==e);
      for (let j=0;j<friends.length;j++) {
        const other=friends[j], m=c.mob.get(other);
        if (!m.heal) healed[healedCount++]=other;
        m.heal=Math.max(m.heal,(other.boss ? leaderHeal(c,e,other,a) : a.heal*other.maxHp)*DT);
      }
    }
  }
  healed.length=healedCount;
  for (let i=0;i<healedCount;i++) {
    const e=healed[i], m=c.mob.get(e);
    const amount=Math.min(e.maxHp-e.hp,m.heal); e.hp+=amount; m.healSum+=amount;
    if (m.hud) m.hud.hp=e.hp;
  }
  // A patient remembers healing from earlier ticks. Report in spawn order,
  // including patients that have moved out of reach since their last heal.
  if (c.tick%15===0) for (let i=0;i<enemies.length;i++) {
    const e=enemies[i], m=c.mob.get(e);
    if (m.healSum) { c.events.push({type:'heal',id:e.id,amount:m.healSum}); m.healSum=0; }
  }
  return needsSweep;
}
// 3.6.0 겨울 황금 두꺼비: a slick toad the hero comes within TOAD.startle m of leaps TOAD.leap m ahead along its road over TOAD.leapTime s (the
// pace it adds this tick), in an arc of TOAD.hop m (e.y); at most TOAD.leaps times, TOAD.leapGap s after each landing. moveEnemies clamps it where
// it turns home (m.home: an escape, economy.leaks) and the hero may catch it in the air. A function of the tick: no random draw. The 'leap' and
// 'land' statuses carry `toad` (the hare's carry nothing) for the HUD's first-leap line and the croak.
function toadLeap(c,e,m) {
  m.leapCd=dec(m.leapCd,DT);
  if (!(m.leapT>0) && m.leaps<TOAD.leaps && !m.leapCd && dist2(e,c.s.hero)<=TOAD.startle**2) {
    m.leapT=TOAD.leapTime; m.leaps++;
    c.events.push({type:'status',id:e.id,status:'leap',on:true,toad:true});
  }
  if (!(m.leapT>0)) return 0;
  m.leapT=dec(m.leapT,DT);
  e.y=TOAD.hop*Math.sin(Math.PI*(1-m.leapT/TOAD.leapTime));
  if (!m.leapT) { e.y=0; m.leapCd=TOAD.leapGap; c.events.push({type:'status',id:e.id,status:'land',on:true,toad:true}); }
  return TOAD.leap/TOAD.leapTime;
}
function warnStun(c,e,r) {
  const hud=c.mob.get(e).hud, remaining=1.5;
  const warning={x:e.x,z:e.z,r,remaining};
  (hud.stunWarnings??=[]).push(warning);
  c.emit('bossStunWarn',{id:e.id,...warning});
}
function advanceStuns(c,e,hud,dur) {
  const warnings=hud.stunWarnings;
  if (!warnings?.length) return;
  for (const w of warnings) {
    w.remaining=dec(w.remaining,DT);
    if (w.remaining>1e-9) continue;
    e.ability='roar'; e.abilityT=1.2;
    c.emit('bossAbility',{id:e.id,ability:'roar',x:w.x,z:w.z,r:w.r});
    // 3.4.0 a standing scarecrow takes the stun for the towers it shelters, and falls (sim/ward.js); it is never stunned itself.
    const {hit,spent}=shelter(c,c.s.towers,t=>dist2(t,w)<=w.r*w.r), towerIds=[];
    for (const t of hit) {
      t.stunned=Math.max(t.stunned,dur);
      towerIds.push(t.id);
    }
    if (towerIds.length) c.emit('stun',{towerIds,dur,by:e.id});
    fallAll(c,spent,e);
  }
  while (warnings.length && warnings[0].remaining<=1e-9) warnings.shift();
}
function warnBurial(c,e,hud,remaining,radius,count) {
  if (remaining>ENEMIES[e.type].ability.warn+1e-9) return;
  // 3.4.0: a scarecrow is never a target, and a sheltered target's mark is drawn on the scarecrow that will take it (sim/ward.js).
  if (!hud.burial) hud.burial={...markTargets(c,e,radius,count),remaining};
  hud.burial.remaining=Math.max(0,remaining);
}
function bury(c,e,hud,dur) {
  // Resolve the marked identities even if the boss has moved or a tower was sold and rebuilt. 3.4.0: a marked scarecrow falls instead.
  if (hud.burial) landMarks(c,e,hud.burial,t=>{
    t.disabled=Math.max(t.disabled,dur);
    c.emit('disable',{towerId:t.id,dur,by:e.id});
  });
  hud.burial=null;
}
export function abilities(c) {
  for (const hud of c.s.bosses) {
    const e=c.enemyById.get(hud.id);
    if (!e || e.hp<=0 || e.staggerT>0) continue;
    const a=ENEMIES[e.type].ability, m=c.mob.get(e);
    if (e.type==='moleking') {
      // v2.1: at half health the mole king sends a flank down another open road (once).
      if (!m.flanked && a.flankAt && e.hp<=e.maxHp*a.flankAt) { m.flanked=true; flank(c,e,a); }
      m.timer=dec(m.timer,DT);
      if (e.hidden) warnBurial(c,e,hud,m.timer,a.radius,a.bury);
      if (!m.timer) {
        e.hidden=!e.hidden;
        m.timer=e.hidden?a.burrow:a.surface; hud.phase=e.hidden?0:1;
        const name=e.hidden?'burrow':'surface'; bossEvent(c,e,name,0); status(c,e,name,true);
        if (!e.hidden) { bossEvent(c,e,'dig',a.radius); bury(c,e,hud,a.disable); summon(c,e,a); }
      }
      continue;
    }
    advanceStuns(c,e,hud,a.stun);
    m.timer+=DT; m.timer2+=DT;
    if (e.type==='boar' && m.timer>=a.interval-1e-9) {
      m.timer=0; m.charge=a.duration; warnStun(c,e,a.roarRadius); bossEvent(c,e,'charge',0); e.abilityT=a.duration;
    } else if (e.type==='crowking') {
      if (m.timer>=a.swoopEvery-1e-9) {
        m.timer=0; m.swoop=true; bossEvent(c,e,'swoop',a.radius);
        if (a.screechRadius) warnStun(c,e,a.screechRadius);
      }
      if (m.timer2>=a.summonEvery-1e-9) { m.timer2=0; summon(c,e,a); }
    } else if (e.type==='bear') {
      howl(c,e,m);
      if (m.timer>=a.roarEvery-1e-9) { m.timer=0; warnStun(c,e,a.roarRadius); }
      warnBurial(c,e,hud,a.slamEvery-m.timer2,Infinity,a.slamCount);
      if (m.timer2>=a.slamEvery-1e-9) {
        m.timer2=0; bossEvent(c,e,'slam',0); bury(c,e,hud,a.disable);
        c.emit('explode',{x:e.x,z:e.z,r:a.roarRadius,kind:'bossSlam',power:1});
      }
      if (m.enrage && !(m.summonT=dec(m.summonT,DT))) { m.summonT=a.summonEvery; summon(c,e,a); }
    } else if (e.type==='antking') antking(c,e,hud,a,m);
    else if (e.type==='frostfox') frostfox(c,e,hud,a,m);
    else if (e.type==='owl') owl(c,e,hud,a,m);
    else if (e.type==='hedgeking') hedgeking(c,e,hud,a,m);
    else if (e.type==='eagle') eagle(c,e,hud,a,m);
    else if (e.type==='otterking') otterking(c,e,hud,a,m);
    else if (e.type==='mantis') mantis(c,e,hud,a,m);
    else if (e.type==='stag') stag(c,e,a,m);
  }
}
// The marked towers stop `dur` s (the acid's burn, the thorns' sting): the same marks as a burial, a stun at the impact.
function stunMarked(c,e,hud,dur,name) {
  // 3.4.0: as at a burial, a marked scarecrow falls instead of being stunned.
  const hit=hud.burial ? landMarks(c,e,hud.burial,t=>{ t.stunned=Math.max(t.stunned,dur); }) : [];
  hud.burial=null;
  bossEvent(c,e,name,0);
  if (hit.length) c.emit('stun',{towerIds:hit,dur,by:e.id});
}
function antking(c,e,hud,a,m) {
  if (m.timer>=a.summonEvery-1e-9) { m.timer=0; summon(c,e,a); }
  // Pheromone: ants within `aura` m keep their boost for PHER_TIME s after they leave it.
  const near=c.grid.near(e.x,e.z,a.aura,c.neighbors);
  for (let i=0;i<near.length;i++) if (near[i].type==='ant' || near[i].type==='soldierAnt') c.mob.get(near[i]).pher=PHER_TIME;
  warnBurial(c,e,hud,a.acidEvery-m.timer2,a.acidRadius,a.acidCount);
  if (m.timer2>=a.acidEvery-1e-9) { m.timer2=0; stunMarked(c,e,hud,a.stun,'acid'); }
}
function frostfox(c,e,hud,a,m) {
  if (m.hold>0) {
    m.hold=dec(m.hold,DT);
    hud.blink.remaining=m.hold;
    if (!m.hold) blink(c,e,hud,m);
  } else if (m.timer>=a.blinkEvery-1e-9 && m.route.length-e.d>a.blinkDist+2) {
    // Crouch on the spot; the frost mark shows where it will land (a fixed point blinkDist m ahead on its road).
    m.timer=0; m.hold=a.blinkWarn; m.blinkD=e.d+a.blinkDist;
    const mark=sampleRoute(m.route,m.blinkD,{});
    hud.blink={x:mark.x,z:mark.z,remaining:m.hold,span:a.blinkWarn};
    bossEvent(c,e,'crouch',0);
  }
  warnBurial(c,e,hud,a.freezeEvery-m.timer2,a.radius,a.bury);
  if (m.timer2>=a.freezeEvery-1e-9) { m.timer2=0; bossEvent(c,e,'freeze',a.radius); bury(c,e,hud,a.disable); }
}
function blink(c,e,hud,m) {
  const fromX=e.x, fromZ=e.z;
  e.d=Math.max(e.d,m.blinkD); position(e,m.route,m); c.grid.moved(e,fromX,fromZ);
  hud.blink=null;
  bossEvent(c,e,'blink',0);
  c.emit('blink',{id:e.id,fromX,fromZ,x:e.x,z:e.z});
}
function owl(c,e,hud,a,m) {
  if (m.timer>=a.darkEvery-1e-9) {
    m.timer=0;
    // The circle falls on the tower nearest the owl (within reach of it), so the towers that are shooting it are the ones that dim.
    // 3.4.0: never on a scarecrow; a sheltered tower's circle shrinks to WARD.darkR m on its scarecrow, which falls when it lands.
    let at=null, best=14*14;
    for (const t of c.s.towers) { const d=dist2(t,e); if (!isScarecrow(t) && (d<best || (d===best && at && t.id<at.id))) { best=d; at=t; } }
    const {spent}=at ? shelter(c,[at]) : {spent:[]}, ward=spent[0];
    const zone=ward ? {x:ward.s.x,z:ward.s.z,r:WARD.darkR,remaining:a.warn,left:a.darkDur,ward:ward.s.id,spared:ward.spared}
      : {x:(at??e).x,z:(at??e).z,r:a.darkRadius,remaining:a.warn,left:a.darkDur};
    (hud.darkness??=[]).push(zone);
    bossEvent(c,e,'dark',0);
    c.emit('bossDarkWarn',{id:e.id,x:zone.x,z:zone.z,r:zone.r,remaining:zone.remaining,dur:zone.left});
  }
  if (m.timer2>=a.summonEvery-1e-9) { m.timer2=0; summon(c,e,a); }
  const zones=hud.darkness;
  if (zones?.length) {
    let keep=0;
    for (let i=0;i<zones.length;i++) {
      const z=zones[i];
      if (z.remaining>0) {
        z.remaining=dec(z.remaining,DT);
        // 3.4.0 the circle a scarecrow took lands: it falls if it still stands (one that fell meanwhile is passed over).
        if (!z.remaining && z.ward!==undefined) { const s=c.towerById.get(z.ward); if (s && standing(s)) fall(c,s,e,z.spared); }
      } else z.left=dec(z.left,DT);
      if (z.remaining>0 || z.left>0) zones[keep++]=z;
    }
    zones.length=keep;
  }
  // The night hunt (from half health, every huntEvery s): up high for huntDur s, faster (m.charge * speedMul in moveEnemies), and out of the
  // reach of everything that does not aim at the sky (the hero's throws, lightning arcs, the ultimate).
  if (hud.phase>0) {
    m.huntWait=dec(m.huntWait??0,DT);
    if (!m.huntWait && !(m.charge>0)) { m.charge=a.huntDur; m.huntWait=a.huntEvery; bossEvent(c,e,'hunt',0); e.abilityT=a.huntDur; }
  }
  const high=m.charge>0;
  if (high!==!!e.high) e.high=high;
  const lift=FLIGHT.height*(high ? 1.9 : 1), gap=lift-e.y;
  if (gap) e.y=Math.abs(gap)<1e-3 ? lift : e.y+gap*Math.min(1,DT*5);
}
function hedgeking(c,e,hud,a,m) {
  const long=hud.phase>0, length=long ? a.curl2 : a.curl, count=long ? a.thorns2 : a.thorns;
  if (!m.curl && m.timer>=a.curlEvery-1e-9) { m.timer=0; m.curl=true; m.charge=length; bossEvent(c,e,'curl',0); e.abilityT=length; }
  if (!m.curl) return;
  // The thorns' targets are marked a warn before the unrolling.
  warnBurial(c,e,hud,m.charge,a.thornRadius,count);
  if (!(m.charge>0)) { m.curl=false; stunMarked(c,e,hud,a.stun,'thorns'); }
}
// 3.7.0 솔숲 독수리 대장 (docs/SEQUEL.md F5): a gust every `wind.every[beat]` s (sim/phase.js beatOf: its bar's cadence), the first `wind.first` s after
// it comes in; a bar's break (e.phaseCue, sim/phase.js) casts one at once. A cast shows on its road (`bossCue`: the stretch `back` m behind it, `warn` s
// ahead, a break's BREAK.cue s ahead (F6: the next move after a break); the wind has no sound) and lands that much later: every body behind it within
// `back` m, on its road or a road walking the same stretch, walks `mul` times as fast for `time` s (m.windT, moveEnemies). A break while a gust is
// already shown casts no second one: the shown gust is its answer. m.timer counts from the last cast; m.windHeld is how far the seed net has put the
// next back (holdWind). A function of the tick: no draw.
function eagle(c,e,hud,a,m) {
  const w=a.wind, cue=e.phaseCue>0, broke=cue && !m.cued;
  m.cued=cue;
  if (m.gust>0) { if (!(m.gust=dec(m.gust,DT))) gust(c,e,m,w); return; }
  if (!broke && m.timer<(m.winds ? w.every[beatOf(c,e)] : w.first)-1e-9) return;
  const lead=broke ? BREAK.cue : w.warn;
  m.timer=0; m.windHeld=0; m.winds=(m.winds??0)+1; m.gust=lead;
  bossEvent(c,e,'wind',0); e.abilityT=lead+0.5;
  c.emit('bossCue',{id:e.id,kind:'wind',path:e.pathId,d0:Math.max(0,e.d-w.back),d1:e.d,t:lead});
}
function gust(c,e,m,w) {
  const way=m.route.length-e.d;
  for (const o of c.s.enemies) {
    if (o===e || o.hp<=0) continue;
    const n=c.mob.get(o), left=n.route.length-o.d;
    // Behind it within `back` m, where its own road walks: the same road, or a stretch both roads share to the door.
    if (left>way && left<=way+w.back && (o.pathId===e.pathId || (m.route.shared.get(o.pathId) ?? 0)>=left-1e-9)) n.windT=Math.max(n.windT ?? 0,w.time);
  }
}
// A seed net caught the eagle (combat.hit): its next gust waits `delay` s more, at most one period in all since its last cast.
export function holdWind(c,e,m,delay) {
  const w=m.species.ability.wind, push=Math.min(delay,Math.max(0,w.every[beatOf(c,e)]-(m.windHeld ?? 0)));
  m.timer-=push; m.windHeld=(m.windHeld ?? 0)+push;
}
// 3.8.0 버섯 개울 수달 대장 (docs/SEQUEL.md F6, M2-build §3.a.2): a dive `dive.every[beat]` s after the last try (sim/phase.js beatOf: its bar's
// segment; a visit's always 1), the first `dive.first` s in. A finale's clock runs from its spawn; a visit's (`visitFirst`) starts at its first hit,
// or VISIT_LEAD s of its nominal walk before its 여울 band, so its first try is seen near the towers. `dive.warn` s ahead the try shows on its road
// (bossCue 'ripple' over the `swim` m it would swim). When it comes: wet (a band, a fountain, the boots' honey) it cannot dive (bossAbility
// 'splash': '첨벙!'), the next try a period later; frozen or stunned it tries again RETRY s later; else it dives: hidden for `time[beat]` s (reveal
// shows no diving body; area damage reaches it at STATUS.hiddenAreaDamage), it swims exactly `swim` m on its road, slows and pace aside (m.hold
// keeps moveEnemies off it), and comes up (status 'dive' off). A function of the tick: no draw.
const RETRY=1, VISIT_LEAD=2;
function otterking(c,e,hud,a,m) {
  const v=a.dive;
  if (e.diving>0) {
    e.diving=dec(e.diving,DT);
    const step=e.diving ? Math.min(v.swim-m.swum,v.swim/m.diveTime*DT) : v.swim-m.swum;
    m.swum+=step; e.d=Math.min(m.route.length,e.d+step); position(e,m.route,m);
    m.hold=e.diving;
    if (!e.diving) { e.hidden=false; m.timer=0; status(c,e,'dive',false); }
    return;
  }
  if (!m.diveOn) {
    if (visitingBoss(c,e.wave)) {
      const list=shallowsAt(c)?.byPath.get(e.pathId), sp=m.species.speed*(c.data.TUNING.speedMul?.[c.s.chapter-1]??WAVE.speedMul)*
        DIFFICULTY[c.s.difficulty].speed*m.bossPace, near=!!list && list.some((d0,i)=>!(i%2) && d0-e.d<=VISIT_LEAD*sp+1e-9 && e.d<=list[i+1]);
      if (!(e.hitT<99) && !near) { m.timer=0; return; }
      m.timer=0;
    }
    m.diveOn=true;
  }
  const due=m.dives ? v.every[beatOf(c,e)] : v.first;
  if (!m.cued && m.timer>=due-v.warn-1e-9) {
    m.cued=true;
    c.emit('bossCue',{id:e.id,kind:'ripple',path:e.pathId,d0:e.d,d1:Math.min(m.route.length,e.d+v.swim),t:v.warn});
  }
  if (m.timer<due-1e-9) return;
  if (e.frozen || e.stunned) { m.timer=due-RETRY; return; }
  m.dives=(m.dives??0)+1; m.timer=0; m.cued=false;
  if (e.wet>0) { bossEvent(c,e,'splash',0); return; }
  m.swum=0; m.diveTime=v.time[beatOf(c,e)]; e.diving=m.diveTime; m.hold=e.diving; e.hidden=true;
  status(c,e,'dive',true);
}
// 3.9.0 꽃밭 꽃사마귀 여왕 (docs/SEQUEL.md F6, M3-build §1.2.4): a stop every `stop.every[beat]` s (beatOf; a visit's always 1), the first `stop.first`
// s in. `stop.warn` s ahead it marks the `towers` towers nearest it within `radius` m (markTargets: a scarecrow takes the mark for the towers it
// shelters and falls at the stop), and they stop `time` s (stunMarked). With no tower within reach the clock waits at the warning. A bar's break
// (e.phase up; a visit retreats at its break instead) makes it leap `leap.metres` m on its road: the landing shows `preview` s ahead (hud.blink,
// the fox's mark in its own colour) and m.hold keeps it on the spot meanwhile; standing in a honey pool at the break it is held `honeyHold` s
// instead (bossAbility 'stuck'). Near the door it does not leap. Its bossAbility names: 'stop' (the towers stop), 'petals' (the landing shows),
// 'leap', 'stuck' (none of them a BOSS_PHASE row: ui/index.js says them from MANTIS_TEXT). A function of the tick: no draw.
const inHoney=(c,e)=>!!c.s.pools?.some(p=>dist2(p,e)<=p.r*p.r);
function mantis(c,e,hud,a,m) {
  const st=a.stop, lp=a.leap;
  if (m.hold>0) {
    m.hold=dec(m.hold,DT);
    if (hud.blink) hud.blink.remaining=m.hold;
    if (!m.hold && hud.blink) {
      const fromX=e.x, fromZ=e.z;
      e.d=Math.max(e.d,m.blinkD); position(e,m.route,m); c.grid.moved(e,fromX,fromZ);
      hud.blink=null; bossEvent(c,e,'leap',0);
      c.emit('blink',{id:e.id,fromX,fromZ,x:e.x,z:e.z,petals:true});
    }
  } else if ((e.phase ?? 0)>(m.broke ?? 0)) {
    m.broke=e.phase;
    if (inHoney(c,e)) { m.hold=lp.honeyHold; bossEvent(c,e,'stuck',0); }
    else if (m.route.length-e.d>lp.metres+2) {
      m.hold=lp.preview; m.blinkD=e.d+lp.metres;
      const mark=sampleRoute(m.route,m.blinkD,{});
      hud.blink={x:mark.x,z:mark.z,remaining:m.hold,span:lp.preview,petals:true};
      bossEvent(c,e,'petals',0);
    }
  }
  const due=m.stops ? st.every[beatOf(c,e)] : st.first;
  if (m.timer<due-st.warn-1e-9) return;
  if (!hud.burial) {
    const marks=markTargets(c,e,st.radius,st.towers);
    if (!marks.towerIds.length) { m.timer=due-st.warn; return; }
    hud.burial={...marks,remaining:st.warn,span:st.warn};
  }
  hud.burial.remaining=Math.max(0,due-m.timer);
  if (m.timer>=due-1e-9) { m.timer=0; m.stops=(m.stops ?? 0)+1; stunMarked(c,e,hud,st.time,'stop'); }
}
export function removeEnemy(c,e) {
  // 3.6.0 a slick toad is on c.toads, never on the grid.
  if (e.slick) { const at=c.toads.indexOf(e); if (at>=0) c.toads.splice(at,1); }
  else c.grid.remove(e);
  c.enemyById.delete(e.id); c.waveById.get(e.wave).alive--; c.mob.get(e).dead=true;
  if (e.boss && !e.decoy) c.s.bosses.splice(c.s.bosses.findIndex(b=>b.id===e.id),1);
}
// 4.0.0 풍차 언덕 거북 (docs/SEQUEL.md F4, M4-build §3.a.2): what it lost over the last `shell.window` s sits in two half-window buckets (m.lossNow,
// m.lossPast: no allocation). At `shell.lose` of its health, not resting, it hides in its shell for `shell.time` s (status 'shell'; hits × `shell.guard`
// but venom, fire and the `pass` families: guardOf), then cannot for `shell.rest` s. A leaf trap or a log on the shell flips it (flipTurtle). The first
// shell of a run is told (guests.tell: GUEST_RULES.turtle). True while it stands (in its shell or on its back). A function of the tick: no draw.
function turtleTick(c,e,m,a) {
  const sh=a.ability.shell;
  if (m.take>0) m.take=dec(m.take,DT);
  if (m.flipT>0) {
    if ((m.flipT=dec(m.flipT,DT))) return true;
    e.flipped=false; m.shellRest=sh.rest; m.lastHp=e.hp;
    return false;
  }
  if (m.shell>0) {
    if ((m.shell=dec(m.shell,DT))) return true;
    e.shelled=false; status(c,e,'shell',false); m.shellRest=sh.rest; m.lastHp=e.hp;
    return false;
  }
  if (m.shellRest>0) m.shellRest=dec(m.shellRest,DT);
  const lost=Math.max(0,(m.lastHp ?? e.maxHp)-e.hp);
  m.lastHp=e.hp; m.lossNow=(m.lossNow ?? 0)+lost; m.lossT=(m.lossT ?? 0)+DT;
  if (m.lossT>=sh.window/2-1e-9) { m.lossPast=m.lossNow; m.lossNow=0; m.lossT=0; }
  if (m.shellRest>0 || !(e.hp>0) || m.lossNow+(m.lossPast ?? 0)<sh.lose*e.maxHp-1e-9) return false;
  m.shell=sh.time; m.lossNow=m.lossPast=0; e.shelled=true;
  status(c,e,'shell',true); tell(c,'turtle');
  return true;
}
// A leaf trap's pop (dtype 'spring') or a log on a 거북 in its shell (combat.hit, before the hit lands): the shell ends and it lies on its back
// `flip.time` s, bare (its armour counts nothing) and taking `flip.take` times every hit (m.take: guardOf), the hit that flipped it too.
export function flipTurtle(c,e,m) {
  const f=m.species.ability.flip;
  m.shell=0; e.shelled=false; status(c,e,'shell',false);
  m.flipT=f.time; m.take=f.time; m.takeMul=f.take; e.flipped=true;
  if (!(e.bare>0)) status(c,e,'bare',true);
  e.bare=Math.max(e.bare,f.time);
}
// 4.0.0 풍차 언덕 큰뿔 사슴 (docs/SEQUEL.md F4-F6, M4-build §3.a.3): a charge every `charge.every[beat]` s (sim/phase.js beatOf: its bar's segment; a
// visit's always 1). It lowers its horns and stands `warn` s (bossAbility 'horns'; bossCue 'charge' over the `run` m ahead), then runs those metres at
// × `pace` (moveEnemies). A log or the ult in the warning or the run puts it down (stagDown, combat.hit); a run due while it stands in live honey
// slips instead (`slip`: bossAbility 'slip', no run); frozen or stunned when the run is due, it is put off STAG_RETRY s. m.timer counts from the
// last charge's end. A function of the tick: no draw.
const STAG_RETRY=1;
function stag(c,e,a,m) {
  const v=a.charge;
  if (m.take>0) m.take=dec(m.take,DT);
  if (m.downT>0) { if (!(m.downT=dec(m.downT,DT))) { e.down=false; m.timer=0; } return; }
  if (m.runTo>0) { if (e.d>=Math.min(m.runTo,m.route.length)-1e-9) { m.runTo=0; e.charging=false; m.timer=0; } return; }
  if (m.warnT>0) {
    if ((m.warnT=dec(m.warnT,DT))) return;
    e.horns=false;
    if (inHoney(c,e)) { lieDown(e,m,a.slip); bossEvent(c,e,'slip',0); return; }
    if (e.frozen || e.stunned) { m.timer=v.every[beatOf(c,e)]-STAG_RETRY; return; }
    m.runTo=e.d+v.run; e.charging=true;
    return;
  }
  if (m.timer<v.every[beatOf(c,e)]-1e-9) return;
  m.timer=0; m.warnT=v.warn; e.horns=true;
  bossEvent(c,e,'horns',0); e.abilityT=v.warn;
  c.emit('bossCue',{id:e.id,kind:'charge',path:e.pathId,d0:e.d,d1:Math.min(m.route.length,e.d+v.run),t:v.warn});
}
// Down for `row.time` s (moveEnemies stands it), taking `row.take` times every hit meanwhile (guardOf).
function lieDown(e,m,row) { m.downT=row.time; m.take=row.time; m.takeMul=row.take; e.down=true; }
// A log or the ult (combat.hit, before the hit lands) on a 큰뿔 사슴 in its warning or its run: the charge ends and it falls (bossAbility 'down': the
// view's '콰당!'), the hit that felled it taking `down.take` too.
export function stagDown(c,e,m) {
  if (!(m.warnT>0 || m.runTo>0)) return;
  m.warnT=0; m.runTo=0; e.horns=e.charging=false;
  lieDown(e,m,m.species.ability.down); m.timer=0;
  bossEvent(c,e,'down',0);
}
// 4.0.0 봄 잔치 (M4-build §3.a.4): at its first break in a 2부 stage (sim/phase.js storyPhases: e.phase) the 봄곰 howls (bossAbility 'howl'): for
// `howl.time` s every other animal walks `howl.pace` times as fast (moveEnemies counts its m.howl down). Once a fight; 1부 and the endless forest
// never (c.rules.bars, story mode: the bars' own test).
function howl(c,e,m) {
  if (m.howled || !((e.phase ?? 0)>=1) || c.s.mode!=='story' || !c.rules?.bars) return;
  m.howled=true; m.howl=HOWL.time;
  bossEvent(c,e,'howl',0);
}
