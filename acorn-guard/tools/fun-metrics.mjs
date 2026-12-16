import { TARGETS, stageMinutesOf, campaignMinutes, fullCampaignMinutes, killWeight, continuousBitten, middle, CONTINUOUS_STAGES, CONTINUOUS_BITTEN } from './targets.mjs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { BUFF_KEYS, starUps } from '../src/sim/luck.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES, TIERS, TRANSFORMS, frostResistOf } from '../src/data/enemies.js';
import { MAP } from '../src/data/map.js';
import { PERKS } from '../src/data/perks.js';
import { PERK_RULE, SLOT, STAR, STATUS, TOAD } from '../src/data/constants.js';
import { STORY_STAGES } from '../src/data/late.js';
import { levelCost } from '../src/data/towers.js';
import { machineState } from '../scripts/monitor.mjs';
import { CAMPAIGNS, boardOf, runOver } from '../src/data/campaigns.js';
import { WAVES } from '../src/data/waves.js';
import { isVisitor } from '../src/data/visitors.js';
import { TARGETS_SPRING, GATE_SEEDS, springBarnPass, windowText } from './targets-spring.mjs';

const skills = ['normal', 'good', 'lazy'];
// 3.6.0 겨울 황금 두꺼비: the share (%) of the slick toads of stage TOAD.storyFrom on that the normal bot must catch.
const TOAD_CATCH_MIN = 60;
// 3.8.0 M2 멈춤 (docs/SEQUEL.md §8, --stops): held as tools/hold-check.mjs reads it (it imports heldNow), so the 1부 baseline and the 2부 line
// agree. A body is held in a tick when it is frozen or stunned, or the slow it feels (STATUS.maxSlow at most, times its colour's frost
// resistance, as moveEnemies applies it; a hare in the air feels none) leaves it half its pace or less. It counts once its held ticks add up
// to more than STOPS.over s (hold-check's `total`). Every body but a look-alike counts, in its own wave; a retried wave counts as last played.
const STOPS = { slow: 0.5, over: 10 };
export const heldNow = e => e.frozen > 0 || e.stunned > 0 ||
  (!e.airborne && Math.min(STATUS.maxSlow, e.slow) * frostResistOf(TIERS[e.tier]?.trait) >= STOPS.slow);
const stopLabels = { stopsWave: '멈춤 몫 웨이브 중앙(%)', stopsMax: '멈춤 몫 웨이브 최대(%)', stopsAll: '멈춤 몫 전체(%)' };
// 3.8.0 봄숲 (--campaign=spring --continuous, M2-build §3.7 item 5): the per-stage lines of a 2부 run. The otter's dives, the wet fails, the
// visit, the story bars and the event are track (a)'s: the stand-ins have none, so those lines read n/a until they come.
const springLabels = { heroLevel: '클리어 때 대장 레벨', cards: '고른 카드', leaderKilled: '대장 문 앞 처치(0/1)', leaderRoadLeft: '대장 죽을 때 남은 길(%)',
  leaderFight: '대장 싸움 길이(초)', 'comp.winterHp': '1부 친구 체력 몫(%)', 'comp.friendHp': '이 막 친구 체력 몫(%)',
  'comp.friendBodies': '이 막 친구 마리 몫(%)', 'comp.guestHp': '손님 체력 몫(%)', headLeak: '가장 짧은 굴 샘 ÷ 중앙' };
const SPRING_NA = ['잠수 시도/구간', '첨벙!', '찾아온 대장 (잠수·첨벙·물러남)', '막대 깨짐', '이벤트 구함/나옴'];
// 1부's species: every one its waves send, and what they turn into (a caterpillar's butterfly). The rest that is not a guest is the act's own.
const WINTER_SPECIES = new Set([...WAVES.flat().flatMap(w => w.groups.map(g => g.enemy)), ...Object.values(TRANSFORMS)]);
const STAGES = Array.from({ length: STORY_STAGES }, (_, i) => i + 1);
const step = 1 / 60;
// Phases that end a decision's six ticks early (a perk to pick, the stage over), and those that end a run of one stage.
export const PAUSED = new Set(['perk', 'lost', 'victory', 'chapterClear']);
export const STAGE_END = new Set(['lost', 'victory', 'chapterClear']);
const actionEvents = new Set(['build', 'upgrade', 'sell', 'perkPick', 'ult', 'wake', 'crateOpen']);
const investmentEvents = new Set(['build', 'upgrade', 'pay', 'sell']);
const shareFamilies = ['sling', 'cannon', 'fountain', 'hive', 'shroom', 'mirror', 'trap'];
const outcomes = {
  jackpot: ['gold', 'mega', 'toad'],
  crateRoll: [...SLOT.symbols, 'jackpot'],
  waveMod: ['gold', 'swarm', 'rush', 'surge'],
};
const labels = {
  minutes: '시간(분)', losses: '패배', retries: '재시도', killsMin: '처치/분', hitsSec: '타격/초',
  peak: '동시 적 최대', concurrent: '동시 적 중앙', firstKill: '첫 웨이브 첫 처치(초)',
  buysMin: '구매/분', buyGap: '구매 간격 중앙(초)', buyMax: '구매 간격 최대(초)', actionsMin: '행동/분',
  levels: '레벨업', levelGap: '레벨업 간격 중앙(초)', ults: '폭격', charge: '폭격 충전 중앙(초)',
  moving: '이동 시간(%)', metersMin: '이동 m/분', hp: '종료 곳간(%)', damaged: '피해 웨이브 수',
  fever: '피버 시작', feverSec: '피버 시간(초)', stars: '행운 별', rerolls: '다시 뽑기',
  toads: '두꺼비 등장', toadKills: '두꺼비 처치', toadCatch: '두꺼비 잡음 (잡음/나옴)', luckMin: '행운 순간/분', bigMin: '큰 순간/분',
  bigMax: '큰 순간 간격 최대(초)', earned: '도토리 수입', spent: '도토리 지출', wallet: '종료 지갑',
  opening: '시작 지갑', spentPct: '시작 지갑+수입 대비 지출(%)',
  tailMin: '마지막 구매 뒤(분)', maxablePct: '모든 터 다음 단계 가능 시간(%)', feverPct: '피버 시간(%)',
  bossProgress: '처치한 보스의 길 진행률(%)', bossKilled: '보스 처치 여부(0/1)', ultBossPct: '보스 피해 중 폭격(%)',
  bossMargin: '보스 처치 여유(초)', bossSlowPct: '보스 느려진 시간(%)', honeyWave: '꿀단지/웨이브',
  depthP50: '처치 위치 중앙(길 %)', depthP90: '처치 위치 90번째(길 %)', farPct: '길 절반 넘어 죽거나 샌 동물(%)',
  hpPerAcorn: '보드 도토리 1개당 동물 체력',
  honeyEffWave: '효과 본 꿀단지/웨이브', leakWave: '샌 웨이브 평균 피해', leakEarly: '첫 4웨이브 웨이브당 피해',
  'share.sling': '피해 비중 새총(%)', 'share.cannon': '피해 비중 대포(%)', 'share.fountain': '피해 비중 분수(%)',
  'share.hive': '피해 비중 벌집(%)', 'share.shroom': '피해 비중 버섯(%)', 'share.mirror': '피해 비중 거울(%)',
  'share.trap': '피해 비중 낙엽 덫(%)',
  'buff.dmg': '슬롯 버프 피해', 'buff.rate': '슬롯 버프 공속', 'buff.range': '슬롯 버프 사거리(m)', 'buff.cheap': '슬롯 버프 할인 남은 횟수',
};

export function parseOptions(argv, allowSkill = true) {
  // --from=N starts the seeds at N (validation runs use 11–15, D20); reports still number them 1…seeds.
  const options = { ...(allowSkill && { skill: 'normal' }), seeds: 3, from: 1, chapters: [...STAGES], json: null };
  for (const arg of argv) {
    const m = /^--(skill|seeds|from|chapters|json)=(.+)$/.exec(arg);
    if (!m || !Object.hasOwn(options, m[1])) throw Error('옵션을 확인해 주세요. ' + arg);
    const [, key, value] = m;
    if (key === 'from') {
      options.from = Number(value);
      if (!/^\d+$/.test(value) || options.from < 1) throw Error('시작 씨앗은 양의 정수로 입력해 주세요.');
    } else if (key === 'seeds') {
      options.seeds = Number(value);
      if (!/^\d+$/.test(value) || !Number.isSafeInteger(options.seeds) || options.seeds < 1)
        throw Error('씨앗 수는 양의 정수로 입력해 주세요.');
    } else if (key === 'chapters') {
      const range = parseRange(value, STORY_STAGES);
      if (!range) throw Error('스테이지 범위는 1-'+STORY_STAGES+'처럼 입력해 주세요.');
      options.chapters = STAGES.filter(n => n >= range.from && n <= range.end);
    } else options[key] = value;
  }
  if (allowSkill && ![...skills, 'all'].includes(options.skill)) throw Error('솜씨는 normal, good, lazy, all 중 하나로 골라 주세요.');
  return options;
}

function chapter(id, start, opening) {
  return { id, start, opening, ticks: 0, kills: 0, hits: 0, moved: 0, meters: 0, actions: 0,
    maxableTicks: 0, bosses: [], honey: 0, honeyEffective: 0, waveIds: new Set(), bites: {},
    bossTicks: 0, bossSlowTicks: 0, margins: [], depths: [], spawnHp: 0, capital: null,
    ults: 0, retries: 0, losses: 0, earned: 0, spent: 0, feverTicks: 0,
    firstWave: null, firstWaveAt: null, firstKill: null, hp: null, wallet: null, clear: false,
    buys: [], ups: [], big: [], charges: [], luck: new Set(), waves: new Set(), crowd: [], counts: {} };
}
export function bump(obj, key, n = 1) { obj[key] = (obj[key] ?? 0) + n; }
// The acorns a crate roll's prizes paid.
export const crateAcorns = e => e.prizes.filter(p => p.kind === 'acorns').reduce((n, p) => n + p.amount, 0);
// One decision of a stage run: the bot looks (0.1 s), then up to six ticks of the sim; onEvents gets each tick's events and a pause ends the decision early.
export function decide(sim, bot, onEvents) {
  bot.tick(0.1);
  for (let tick = 0; tick < 6; tick++) {
    sim.step(step);
    onEvents(sim.drainEvents());
    if (PAUSED.has(sim.state.phase)) break;
  }
}
// '--chapters=a-b' (or one number): { from, end } within 1..max, else null.
export function parseRange(value, max) {
  const m = /^(\d+)(?:-(\d+))?$/.exec(value);
  if (!m) return null;
  const from = Number(m[1]), end = Number(m[2] ?? m[1]);
  return from >= 1 && from <= end && end <= max ? { from, end } : null;
}

const pathLengths = new Map(MAP.paths.map(({ id, points }) => [id, points.slice(1).reduce(
  (sum, [x, z], i) => sum + Math.hypot(x - points[i][0], z - points[i][1]), 0)]));
const cards = new Map(PERKS.map(card => [card.id, card]));

// The acorns that buy the next step on every open site at once (the maxablePct row): existing families stay put, a tower below Lv5
// counts its levels up to Lv5, a Lv5 tower its next star, and an empty pad the cheapest legal Lv5 build (no family has a count limit).
// Only levels 2–5 and stars receive the perk discount. The star is the upgrade button's price (towerInfo().starDue: sim/towers.js
// starPrice less what the pad holds, 0 at the STAR.saveMax cap; story prices), so the row keeps asking about inflation once every site
// is Lv5. Like the levels it leaves out the slot machine's coupon (SLOT cheap, a few purchases at a fifth off).
export function nextStepCost(s) {
  let adjustment = 0;
  function apply(effect, stacks) {
    if (effect?.kind === 'multi') effect.effects.forEach(e => apply(e, stacks));
    if (effect?.kind === 'eco' && effect.stat === 'upgradeCost')
      adjustment += stacks * ((effect.mul ?? 1) - 1 + (effect.add ?? 0));
  }
  for (const p of s.perks.owned) apply(cards.get(p.id)?.effect, p.stacks);
  const discount = Math.max(PERK_RULE.minPrice, 1 + adjustment);
  function upgrades(family, level) {
    let sum = 0;
    for (let l = level + 1; l <= 5; l++) sum += Math.round(levelCost(family, l) * discount);
    return sum;
  }
  function star(t) {
    const n = starUps(t).length;
    if (n >= STAR.saveMax) return 0;
    let cost = Math.round(levelCost(t.type, 5) * STAR.priceMul[Math.min(n, STAR.max - 1)] * discount);
    for (let i = STAR.max; i <= n; i++) cost = Math.round(cost * (i >= STAR.lateFrom ? STAR.latePrice : STAR.laterPrice));
    return cost;
  }
  const owned = new Map(s.towers.map(t => [t.id, t]));
  let empty = 0, total = 0;
  for (const p of s.plots) {
    if (!p.open) continue;
    const t = owned.get(p.towerId);
    if (t) total += Math.max(0, (t.level === 5 ? star(t) : upgrades(t.type, t.level)) - p.paid);
    else empty++;
  }
  if (!empty) return total;
  const cheapest = Math.min(Infinity, ...s.unlocked.map(family => levelCost(family, 1) + upgrades(family, 1)));
  return total + empty * cheapest;
}

export function bossTracker() {
  const active=new Map();
  return {
    spawn(e,enemy,row) {
      const fight={type:e.enemy,result:'interrupted',damage:0,ultDamage:0,progress:null};
      active.set(e.id,{enemy,fight}); row.bosses.push(fight);
    },
    hit(e,explosion) {
      const fight=active.get(e.id)?.fight;
      if (!fight) return;
      fight.damage+=e.dmg;
      if ((e.by ?? (e.dtype==='blast' ? explosion : null))==='ult') fight.ultDamage+=e.dmg;
    },
    finish(id,result,row,chapter) {
      const entry=active.get(id);
      if (!entry) return;
      const {fight,enemy}=entry;
      fight.result=result;
      if (result==='kill' && enemy) {
        const length=pathLengths.get(enemy.pathId), speed=ENEMIES[enemy.type].speed*(TUNING.speedMul?.[chapter-1]??1);
        fight.progress=100*enemy.d/length;
        row.margins.push((length-enemy.d)/speed);
      }
      active.delete(id);
    },
    sample(row,n) {
      for (const {enemy} of active.values()) if (enemy?.hp>0) {
        row.bossTicks+=n;
        if (enemy.slow>0) row.bossSlowTicks+=n;
      }
    },
    reset() { active.clear(); },
  };
}

function play({ seed: index, skill, from = 1, stops = false, campaign = null }, supported) {
  const seed = index + from - 1;
  // v2: the game buys upgrades with a button, so the bots do too (they press it on their target pad). 3.8.0: `campaign` 'spring' plays 2부.
  const sim = createSim({ seed, mode: 'story', ...(campaign && { campaign }), difficulty: 'normal', practice: true, manualUpgrade: true });
  const s = sim.state;
  const chapters = [], origins = new Map(), retries = new Map(), chapterRestarts = new Set();
  const ledgers = new WeakMap();
  const features = new Set(supported);
  if (typeof s.perks?.rerolls === 'number') features.add('reroll');
  let ticks = 0, row, latest = 0, cast = null, feverOn = false;
  let wallet = s.money, capital = 0, stepCost = 0;
  const fights=bossTracker();
  // 3.4.3 acorn yardstick: every animal but a leader or a toad, from its spawn to its kill or leak (how far down its road it got).
  const lives=new Map();
  // A retry replays from its checkpoint's wave (s.wave.next after the reset): the yardstick rows go back to where they stood when that wave first
  // started, so a stage with a retry is not counted twice.
  const yardMarks=new Map();
  const towerCapital = () => s.towers.reduce((v, t) => v + t.invested, 0) + s.plots.reduce((v, p) => v + p.paid, 0);
  // --stops: each counted body's held seconds (`t`), its wave's tally and the tick it was last on the field (`at`); a body gone from the field is
  // settled into its tally.
  const held = stops ? new Map() : null;
  const settle = r => { if (r.t > STOPS.over) r.tally.held++; };
  // 3.8.0 봄숲: a 2부 run's leader fights (spawn tick by id) and its leaks by head.
  const spring = campaign === 'spring', fightStart = new Map(), headOf = new Map();

  function drain() {
    const events = sim.drainEvents();
    const newChapter = row?.id !== s.chapter;
    if (newChapter) {
      row = chapter(s.chapter, ticks, wallet);
      row.damageStart = new Map(s.towers.map(t => [t.id, t.dmgDealt]));
      if (held) row.stops = new Map();
      if (spring) Object.assign(row, { cards: 0, fightTicks: [], comp: { winterHp: 0, friendHp: 0, guestHp: 0, hp: 0, friendBodies: 0, bodies: 0 }, headLeaks: {},
        heads: s.openPaths.slice(), level: null, seed: s.run.seed });
      chapters.push(row);
    }
    let reset = false, invested = false, sold = false, checkpoint = false, pricesChanged = newChapter;
    let explosion = null;
    for (const e of events) {
      if (actionEvents.has(e.type)) row.actions++;
      if (investmentEvents.has(e.type)) invested = true;
      switch (e.type) {
        case 'checkpoint': checkpoint = true; break;
        case 'reset':
          reset = true;
          fights.reset();
          lives.clear();
          { const mark = yardMarks.get(s.wave.next); if (mark && row) { row.spawnHp = mark.spawnHp; row.depths.length = mark.depths; } }
          cast = null;
          origins.clear();
          latest = s.wave.latest;
          feverOn = (s.fever?.t ?? 0) > 0;
          // The waves from the checkpoint on play again: their tallies start over, a body of an earlier wave is settled as it stood.
          if (held) {
            for (const r of held.values()) if (r.tally.wave < s.wave.next) settle(r);
            held.clear();
            for (const wave of row.stops.keys()) if (wave >= s.wave.next) row.stops.delete(wave);
          }
          break;
        case 'chapterStart':
          origins.clear();
          row.big.push(ticks);
          break;
        case 'waveStart':
          latest = e.globalIndex;
          row.waveIds.add(e.globalIndex);
          yardMarks.set(e.globalIndex, { spawnHp: row.spawnHp, depths: row.depths.length });
          if (e.index === 0 && row.firstWave === null) {
            row.firstWave = latest;
            row.firstWaveAt = ticks;
          }
          if (e.called) row.actions++;
          break;
        case 'spawn': {
          const enemy = s.enemies.find(enemy => enemy.id === e.id);
          const wave = e.wave ?? enemy?.wave ?? latest;
          origins.set(e.id, wave);
          if (e.boss) fights.spawn(e,enemy,row);
          else if (enemy && e.enemy !== 'toad' && !e.decoy) { lives.set(e.id, enemy); row.spawnHp += enemy.maxHp; }
          // 3.8.0 봄숲: a 2부 run's leader fights, leaks by head and composition by health (leaders, the toad and look-alikes apart).
          if (spring) {
            headOf.set(e.id, e.pathId);
            if (e.boss) fightStart.set(e.id, ticks);
            else if (enemy && !e.decoy && e.enemy !== 'toad') {
              const c = row.comp, kind = isVisitor(e.enemy) ? 'guestHp' : WINTER_SPECIES.has(e.enemy) ? 'winterHp' : 'friendHp';
              c[kind] += enemy.maxHp; c.hp += enemy.maxHp; c.bodies++;
              if (kind === 'friendHp') c.friendBodies++;
            }
          }
          if (held && !e.decoy) {
            const tally = row.stops.get(wave) ?? { wave, bodies: 0, held: 0 };
            tally.bodies++; row.stops.set(wave, tally); held.set(e.id, { tally, t: 0, at: ticks });
          }
          if (e.enemy === 'toad') {
            features.add('toad');
            bump(row.counts, 'toads');
            row.luck.add(ticks);
          }
          break;
        }
        case 'explode': explosion = e.kind; break;
        case 'hit': case 'dot':
          if (e.type === 'hit') row.hits++;
          fights.hit(e,explosion);
          break;
        case 'kill':
          row.kills+=killWeight(e.enemy); // ant-equivalents (targets.mjs), so the late density floor stands for the same work as before the squads
          fights.finish(e.id,'kill',row,s.chapter);
          if (spring && fightStart.has(e.id)) { row.fightTicks.push(ticks - fightStart.get(e.id)); fightStart.delete(e.id); }
          if (lives.has(e.id)) {
            const enemy = lives.get(e.id), length = pathLengths.get(enemy.pathId);
            if (length) row.depths.push(100 * Math.min(1, enemy.d / length));
            lives.delete(e.id);
          }
          if (e.enemy === 'toad') bump(row.counts, 'toadKills');
          if (row.firstKill === null && row.firstWave !== null && (e.wave ?? origins.get(e.id)) === row.firstWave)
            row.firstKill = (ticks - row.firstWaveAt) * step;
          break;
        case 'leak':
          if (spring && headOf.has(e.id)) bump(row.headLeaks, headOf.get(e.id));
          if (lives.has(e.id)) { row.depths.push(100); lives.delete(e.id); }
          if (e.bite > 0) {
            const wave = e.wave ?? origins.get(e.id) ?? latest;
            row.waves.add(wave);
            bump(row.bites, wave, e.bite);
          }
          break;
        case 'honey':
          row.honey++;
          if (e.effective) row.honeyEffective++;
          break;
        case 'bossLeak':
          fights.finish(e.id,'leak',row,s.chapter);
          if (spring && fightStart.has(e.id)) { row.fightTicks.push(ticks - fightStart.get(e.id)); fightStart.delete(e.id); }
          break;
        case 'perkPick': pricesChanged = true; if (spring) row.cards++; break;
        case 'sell': sold = true; break;
        case 'build': case 'upgrade': row.buys.push(ticks); break;
        case 'starRoll':
          if (e.star>0) row.buys.push(ticks); // The Lv5 purchase already emitted upgrade.
          row.luck.add(ticks);
          if (e.jackpot) row.big.push(ticks);
          break;
        case 'levelUp': row.ups.push(ticks); row.big.push(ticks); break;
        case 'ult': cast = ticks; row.ults++; row.big.push(ticks); break;
        case 'ultReady':
          if (cast !== null) row.charges.push((ticks - cast) * step);
          cast = null;
          break;
        case 'bossAbility':
          if (e.ability === 'intro') row.big.push(ticks);
          break;
        case 'lost': row.losses++; break;
        case 'chapterClear': case 'victory':
          if (!row.clear) row.big.push(ticks);
          row.clear = true;
          row.hp = 100 * s.barn.hp / s.barn.maxHp;
          row.wallet = s.money;
          if (spring) row.level = s.hero.level;
          row.capital = towerCapital();
          row.buffs = { ...(s.buffs ?? {}) };
          // Tower damage this chapter by family (towers sold during the chapter drop out).
          row.familyDamage = {};
          for (const t of s.towers) bump(row.familyDamage, t.type, Math.max(0, t.dmgDealt - (row.damageStart.get(t.id) ?? 0)));
          break;
        case 'crateDrop': case 'crateExpire': bump(row.counts, 'crate.' + e.type.slice(5).toLowerCase()); break;
        case 'jackpot': case 'crateRoll': case 'waveMod': {
          const kind = e.type === 'crateRoll' ? e.result : e.tier ?? e.result ?? e.kind;
          features.add(e.type);
          bump(row.counts, e.type + '.' + kind);
          if (e.type === 'crateRoll') {
            bump(row.counts, 'crateTier.' + e.tier);
            bump(row.counts, 'crateAcorns', crateAcorns(e));
          }
          row.luck.add(ticks);
          if (e.type === 'crateRoll' || (e.type === 'jackpot' && ['mega', 'toad'].includes(kind)))
            row.big.push(ticks);
          break;
        }
        case 'luckyUpgrade':
          features.add(e.type); bump(row.counts, 'stars'); row.luck.add(ticks);
          break;
        // 3.6.0 겨울 황금 두꺼비: the slick toads that came (stage 9 on) and the ones the leader caught; a catch is a luck moment and a big one.
        case 'toad': if (e.slick) bump(row.counts, 'toadSlick'); break;
        case 'toadCatch':
          features.add(e.type); bump(row.counts, 'toadCaught'); row.luck.add(ticks); row.big.push(ticks);
          break;
        case 'fever':
          features.add(e.type);
          if (e.on && !feverOn) { bump(row.counts, 'fever'); row.luck.add(ticks); row.big.push(ticks); }
          feverOn = e.on;
          break;
      }
    }
    // A purchase and a coin pickup can share a tick. Invested + partly paid
    // captures the real debit including excess returned when a discount lands.
    // Commands drain individually, so a sale cannot hide another purchase.
    let spent = 0;
    if (invested || reset) {
      const next = towerCapital();
      if (!sold && !reset) spent = next - capital;
      capital = next;
    }
    if (!reset) row.spent += spent;
    // The cash ledger follows the retained timeline. Sale proceeds and gifts
    // can finance purchases. A reverted payment cannot fund a second debit.
    row.earned = s.money - row.opening + row.spent;
    if (checkpoint) for (const cp of Object.values(sim.checkpoints)) {
      if (cp && !ledgers.has(cp)) ledgers.set(cp, { spent: row.spent });
    }
    if (reset || pricesChanged || invested) stepCost = nextStepCost(s);
    wallet = s.money;
  }
  drain();
  const driver = Object.create(sim);
  driver.cmd = cmd => {
    const ledger = cmd.type === 'retry' ? ledgers.get(sim.checkpoints[cmd.from]) : null;
    const result = sim.cmd(cmd);
    if (result.ok && ledger) Object.assign(row, ledger);
    drain();
    if (result.ok && cmd.type === 'reroll') {
      features.add('reroll'); bump(row.counts, 'rerolls'); row.actions++;
    }
    return result;
  };
  const bot = createBot(driver, { skill, seed });
  let stalled = 0;
  // 3.8.0: a run plays on until it is over (data/campaigns.js runOver: won, or a 2부 run waiting for the next update; for 1부, victory).
  while (!runOver(s)) {
    if (s.phase === 'lost') {
      const wave = s.wave.latest, n = retries.get(wave) ?? 0;
      if (n >= 5) break;
      const from = n >= 1 && !chapterRestarts.has(s.chapter) ? 'chapter' : 'wave';
      if (from === 'chapter') chapterRestarts.add(s.chapter);
      const result = driver.cmd({ type: 'retry', from });
      if (!result.ok) throw Error('다시 하기에 실패했어요. ' + result.reason);
      retries.set(wave, n + 1);
      row.retries++;
    }
    bot.tick(0.1);
    const before = ticks;
    for (let i = 0; i < 6; i++) {
      const { x, z } = s.hero;
      const activeFever = s.fever ? s.fever.t > 0 : feverOn;
      const maxable = s.money >= stepCost;
      const n = sim.step(step);
      ticks += n;
      if (n) {
        row.ticks += n;
        if (maxable) row.maxableTicks += n;
        if (activeFever) row.feverTicks += n;
        if (s.hero.moving) row.moved += n;
        fights.sample(row,n);
        row.meters += Math.hypot(s.hero.x - x, s.hero.z - z);
        bump(row.crowd, s.enemies.length);
        if (held) {
          for (const e of s.enemies) {
            const r = held.get(e.id);
            if (!r) continue;
            r.at = ticks;
            if (heldNow(e)) r.t += n * step;
          }
          for (const [id, r] of held) if (r.at !== ticks) { settle(r); held.delete(id); }
        }
      }
      drain();
      if (!n || PAUSED.has(s.phase)) break;
    }
    stalled = before === ticks ? stalled + 1 : 0;
    if (stalled > 1000 || ticks > 30000 * 60) throw Error('진행 시간을 초과했어요. ' + skill + '/' + seed);
  }
  if (held) for (const r of held.values()) settle(r);
  const overall = measure(chapters, features);
  return { skill, seed, cleared: runOver(s), stoppedAt: s.chapter, features: [...features],
    chapters: Object.fromEntries(chapters.map(c => [c.id, measure([c], features)])), overall };
}

export function median(values) {
  return values.length ? middle(values) : null;
}
function gaps(times) { return times.slice(1).map((t, i) => (t - times[i]) * step); }
function crowdMedian(hist, ticks) {
  let count = 0, lower;
  for (let n = 0; n < hist.length; n++) {
    count += hist[n] ?? 0;
    if (lower === undefined && count > Math.floor((ticks - 1) / 2)) lower = n;
    if (count > ticks / 2) return (lower + n) / 2;
  }
  return null;
}
function measure(rows, features) {
  const sum = key => rows.reduce((v, r) => v + r[key], 0);
  const list = key => rows.flatMap(r => r[key]);
  const first = rows[0], last = rows.at(-1), ticks = sum('ticks'), minutes = ticks * step / 60;
  const buys = list('buys'), ups = list('ups'), big = list('big'), purchaseGaps = gaps(buys);
  const counts = {}, hist = [], waves = rows.flatMap(r => [...r.waves]).sort((a, b) => a - b);
  for (const r of rows) {
    for (const [key, n] of Object.entries(r.counts)) bump(counts, key, n);
    r.crowd.forEach((n, i) => bump(hist, i, n));
  }
  const earned = sum('earned'), spent = sum('spent'), available = first.opening + earned;
  const fights = list('bosses'), kills = fights.filter(f => f.result === 'kill');
  const bossDamage = fights.reduce((sum, f) => sum + f.damage, 0);
  const stats = { minutes, losses: sum('losses'), retries: sum('retries'),
    killsMin: sum('kills') / minutes, hitsSec: sum('hits') / (ticks * step),
    peak: hist.length - 1, concurrent: crowdMedian(hist, ticks), firstKill: first.firstKill,
    buysMin: buys.length / minutes, buyGap: median(purchaseGaps), buyMax: purchaseGaps.length ? Math.max(...purchaseGaps) : null,
    actionsMin: sum('actions') / minutes, levels: ups.length, levelGap: median(gaps(ups)),
    ults: sum('ults'), charge: median(list('charges')), moving: 100 * sum('moved') / ticks,
    metersMin: sum('meters') / minutes, hp: last.hp, damaged: waves.length,
    luckMin: rows.reduce((n, r) => n + r.luck.size, 0) / minutes,
    bigMin: big.length / minutes, bigMax: Math.max(...gaps([first.start, ...big, last.start + last.ticks])),
    earned, spent, opening: first.opening, wallet: last.wallet,
    spentPct: available > 0 ? 100 * spent / available : null,
    tailMin: last.clear && buys.length ? (last.start + last.ticks - buys.at(-1)) * step / 60 : null,
    maxablePct: 100 * sum('maxableTicks') / ticks, feverPct: features.has('fever') ? 100 * sum('feverTicks') / ticks : null,
    bossProgress: median(kills.map(f => f.progress).filter(Number.isFinite)),
    bossKilled: rows.length === 1 ? Number(kills.length > 0) : null,
    ultBossPct: bossDamage ? 100 * fights.reduce((sum, f) => sum + f.ultDamage, 0) / bossDamage : null,
    bossMargin: median(list('margins')), bossSlowPct: sum('bossTicks') ? 100 * sum('bossSlowTicks') / sum('bossTicks') : null };
  // 3.4.3 acorn yardstick (owner: "도토리 수급대비 강력한 기준 체크해보고"): where on its road an animal dies (a leak counts as 100) and the
  // animals' health against what the board cost when the stage was cleared. The board outgrows a stage when the deaths crowd the burrows.
  const depths = list('depths').sort((a, b) => a - b);
  stats.depthP50 = median(depths);
  stats.depthP90 = depths.length ? depths[Math.min(depths.length - 1, Math.floor(0.9 * depths.length))] : null;
  stats.farPct = depths.length ? 100 * depths.filter(d => d >= 50).length / depths.length : null;
  stats.hpPerAcorn = rows.length === 1 && last.capital ? last.spawnHp / last.capital : null;
  const waveCount = rows.reduce((n, r) => n + r.waveIds.size, 0);
  stats.honeyWave = waveCount ? sum('honey') / waveCount : null;
  stats.honeyEffWave = waveCount ? sum('honeyEffective') / waveCount : null;
  const bites = rows.flatMap(r => Object.values(r.bites));
  stats.leakWave = bites.length ? bites.reduce((a, b) => a + b, 0) / bites.length : 0;
  const early = rows.flatMap(r => [...r.waveIds].sort((a, b) => a - b).slice(0, 4).map(w => r.bites[w] ?? 0));
  stats.leakEarly = early.length ? early.reduce((a, b) => a + b, 0) / early.length : null;
  for (const [feature, keys] of Object.entries(outcomes)) {
    for (const key of keys) {
      const name = feature + '.' + key;
      stats[name] = features.has(feature) ? counts[name] ?? 0 : null;
    }
  }
  Object.assign(stats, counts);
  for (const [key, feature] of Object.entries({ fever: 'fever', feverSec: 'fever', stars: 'luckyUpgrade',
    rerolls: 'reroll', toads: 'toad', toadKills: 'toad' })) {
    stats[key] = features.has(feature) ? (key === 'feverSec' ? sum('feverTicks') * step : counts[key] ?? 0) : null;
  }
  // 3.6.0 the share of the slick toads the leader caught (%), where any came.
  stats.toadCatch = features.has('toadCatch') && counts.toadSlick ? 100 * (counts.toadCaught ?? 0) / counts.toadSlick : null;
  if (!['toad', 'jackpot', 'crateRoll', 'fever', 'luckyUpgrade', 'waveMod', 'toadCatch'].some(k => features.has(k))) stats.luckMin = null;
  // The supply slot's run-wide buffs when the stage was cleared (3.0.12): what a player carries into the next stage.
  if (rows.length === 1 && last.buffs) for (const key of BUFF_KEYS) stats['buff.' + key] = last.buffs[key] ?? 0;
  // Share of tower damage per attacking family (one chapter only).
  if (rows.length === 1 && last.familyDamage) {
    const total = Object.values(last.familyDamage).reduce((a, b) => a + b, 0);
    for (const family of shareFamilies) stats['share.' + family] = total ? 100 * (last.familyDamage[family] ?? 0) / total : 0;
  }
  // 3.8.0 M2 멈춤 (--stops): per wave, the share of its counted bodies held more than STOPS.over s; the stage's median and largest wave, and
  // the share over all its bodies. `stops` keeps each wave's [global index, bodies, held] for --write.
  let stops;
  if (first.stops) {
    stops = rows.flatMap(r => [...r.stops.values()].filter(t => t.bodies).map(t => [t.wave, t.bodies, t.held]));
    const shares = stops.map(([, bodies, n]) => 100 * n / bodies), bodies = stops.reduce((n, w) => n + w[1], 0);
    stats.stopsWave = median(shares);
    stats.stopsMax = shares.length ? Math.max(...shares) : null;
    stats.stopsAll = bodies ? 100 * stops.reduce((n, w) => n + w[2], 0) / bodies : null;
  }
  // 3.8.0 봄숲: the 2부 lines (play's `spring` rows only).
  if (first.comp) {
    const c = rows.reduce((a, r) => { for (const k of Object.keys(a)) a[k] += r.comp[k]; return a; }, { winterHp: 0, friendHp: 0, guestHp: 0, hp: 0, friendBodies: 0, bodies: 0 });
    stats.cards = sum('cards');
    stats['crate.drop'] = counts['crate.drop'] ?? 0;
    if (rows.length === 1) stats.heroLevel = last.level;
    stats.leaderKilled = fights.length ? kills.length / fights.length : null;
    stats.leaderRoadLeft = median(kills.map(f => 100 - f.progress).filter(Number.isFinite));
    stats.leaderFight = median(list('fightTicks').map(n => n * step));
    stats['comp.winterHp'] = c.hp ? 100 * c.winterHp / c.hp : null;
    stats['comp.friendHp'] = c.hp ? 100 * c.friendHp / c.hp : null;
    stats['comp.friendBodies'] = c.bodies ? 100 * c.friendBodies / c.bodies : null;
    stats['comp.guestHp'] = c.hp ? 100 * c.guestHp / c.hp : null;
    if (rows.length === 1) {
      const lengths = new Map(boardOf({ mode: 'story', run: { campaign: 'spring', seed: first.seed } }).paths.map(p => [p.id, pathLength(p)]));
      const heads = first.heads, counts = heads.map(id => first.headLeaks[id] ?? 0), mid = median(counts);
      const shortest = heads.reduce((a, b) => (lengths.get(b) < lengths.get(a) ? b : a), heads[0]);
      stats.headLeak = heads.length > 1 && mid ? (first.headLeaks[shortest] ?? 0) / mid : null;
    }
  }
  return { clear: last.clear, stats, damageWaves: waves, bosses: fights, ...(stops && { stops }) };
}
const pathLength = ({ points }) => points.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - points[i][0], z - points[i][1]), 0);

// The sim has no event registry. Literal emitters distinguish a supported but
// rare outcome (zero) from an older build without the event (null). drain() also
// recognizes dynamically emitted events as soon as one is observed.
async function supportedEvents() {
  const dir = new URL('../src/sim/', import.meta.url);
  const files = (await readdir(dir)).filter(name => name.endsWith('.js'));
  const sources = await Promise.all(files.map(name => readFile(new URL(name, dir), 'utf8')));
  const names = new Set();
  for (const source of sources)
    for (const match of source.matchAll(/\.emit\s*\(\s*['"](\w+)['"]/g)) names.add(match[1]);
  return ['jackpot', 'crateRoll', 'waveMod', 'fever', 'luckyUpgrade', 'toad', 'toadCatch'].filter(k => names.has(k));
}

export async function checkMonitor() {
  const state = await machineState();
  if (state !== 'OK') throw Error('공유 PC 상태가 ' + state + '라서 측정을 시작할 수 없어요.');
}

export async function runJobs(url, jobs, data, maxWorkers = 6) {
  // AG_WORKERS lets concurrent measurement runs share the machine's 6-thread budget.
  const cap = Math.max(1, Math.min(maxWorkers, Number(process.env.AG_WORKERS) || maxWorkers));
  const count = Math.min(cap, availableParallelism(), jobs.length);
  const workers = [], results = [];
  let next = 0;
  try {
    await Promise.all(Array.from({ length: count }, () => {
      const worker = new Worker(url, { workerData: data });
      workers.push(worker);
      return new Promise((resolve, reject) => {
        let index;
        function dispatch() {
          index = next++;
          worker.postMessage(index < jobs.length ? jobs[index] : null);
        }
        worker.once('error', reject);
        worker.on('message', result => { results[index] = result; dispatch(); });
        worker.once('exit', code => {
          if (code === 0 && index >= jobs.length) resolve();
          else reject(Error('측정 작업이 중단됐어요. ' + code));
        });
        dispatch();
      });
    }));
    return results;
  } finally {
    await Promise.all(workers.map(w => w.terminate()));
  }
}

export function serveJobs(run) {
  parentPort.on('message', job => {
    if (job === null) parentPort.close();
    else parentPort.postMessage(run(job));
  });
}

async function simulate(options) {
  await checkMonitor();
  const supported = await supportedEvents();
  const selected = options.skill === 'all' ? skills : [options.skill];
  // 3.8.0: a 2부 run takes its seeds as given (`seedList`: the gate seeds unless --seeds or --from).
  const jobs = selected.flatMap(skill => (options.seedList ? options.seedList.map(seed => ({ seed, from: 1 })) :
    Array.from({ length: options.seeds }, (_, i) => ({ seed: i + 1, from: options.from }))).map(job => ({ skill, ...job,
    ...(options.stops && { stops: true }), ...(options.campaign && { campaign: options.campaign }) })));
  return runJobs(new URL(import.meta.url), jobs, { fun: true, supported });
}

function summary(runs, chapters) {
  const result = {};
  for (const skill of new Set(runs.map(r => r.skill))) {
    const peers = runs.filter(r => r.skill === skill);
    const columns = {};
    for (const ch of [...chapters, 'overall']) {
      const entries = peers.map(r => ch === 'overall' ? r.overall : r.chapters[ch]).filter(Boolean);
      const keys = new Set([...Object.keys(labels), ...entries.flatMap(r => Object.keys(r.stats))]);
      const stats = {};
      for (const key of keys) {
        const values = entries.map(r => r.stats[key]).filter(Number.isFinite);
        stats[key] = values.length ? { n: values.length, median: median(values), min: Math.min(...values), max: Math.max(...values) } : null;
      }
      columns[ch] = { reached: entries.length, clears: entries.filter(r => r.clear).length, stats };
    }
    result[skill] = columns;
  }
  return result;
}

const fmt = n => Number.isFinite(n) ? String(Number(n.toFixed(2))) : 'n/a';
function range(stat) {
  if (!stat) return 'n/a';
  const center = fmt(stat.median);
  return stat.min === stat.max ? center : center + ' [' + fmt(stat.min) + '–' + fmt(stat.max) + ']';
}

function targets(runs, summary, chapters, campaign = null) {
  const checks = [];
  const normal = runs.filter(r => r.skill === 'normal'), good = runs.filter(r => r.skill === 'good');
  function check(name, target, values, applies, skill = 'normal') {
    checks.push({ name, skill, target, values, status: !applies ? 'n/a' : values.every(v => v.pass) ? 'PASS' : 'FAIL' });
  }
  function metric(name, key, limits, scope = chapters, eachSeed = false) {
    const selected = scope.filter(ch => ch === 'overall' || chapters.includes(ch));
    if (!selected.length) return;
    const bounds = selected.map(ch => limits(ch));
    const describe = ([lo, hi]) => lo === null ? '≤' + hi : hi === null ? '≥' + lo : lo + '–' + hi;
    const values = selected.map((ch, i) => {
      const col = summary.normal?.[ch], stat = col?.stats[key];
      const [lo, hi] = bounds[i];
      const value = eachSeed && stat ? range(stat) : stat?.median ?? null;
      return { ch, value, pass: !!stat && stat.n === normal.length && col.clears === normal.length &&
        (lo === null || (eachSeed ? stat.min : stat.median) >= lo) &&
        (hi === null || (eachSeed ? stat.max : stat.median) <= hi) };
    });
    const descriptions = bounds.map(describe);
    check(name, new Set(descriptions).size === 1 ? descriptions[0] : descriptions.join('/'), values, normal.length);
  }
  // 3.8.0 봄숲: a 2부 run's lines (targets-spring.mjs and M2-build gate 6 where the stand-ins have the mechanics; the rest is track (a)'s).
  if (campaign === 'spring') {
    metric('처치/분', 'killsMin', ch => [TARGETS_SPRING[ch-1].killsMin, null]);
    metric('종료 곳간(%) · 연속 판 교차 확인', 'hp', ch => TARGETS_SPRING[ch-1].barn);
    metric('스테이지 시간(분)', 'minutes', () => [3.3, 4.8], [2, 3, 4]);
    metric('상자/스테이지', 'crate.drop', () => [null, 2.5], chapters, true);
    const reached = (name, skill, peers, target, predicate) => {
      const passed = peers.filter(predicate).length;
      check(name, target, [{ ch: 'overall', value: peers.length ? passed + '/' + peers.length : null, pass: passed === peers.length }], peers.length, skill);
    };
    reached('보통 끝까지 (runOver)', 'normal', normal, '모든 판 · 재시도 허용', r => r.cleared);
    reached('잘함 무패', 'good', good, '모든 판 패배 0', r => r.cleared && !r.overall.stats.losses);
    return checks;
  }
  metric('처치/분', 'killsMin', ch => [TARGETS[ch-1].killsMin, null]);
  metric('타격/초', 'hitsSec', ch => [ch === 1 ? 6 : 10, null], [1, 2]);
  metric('동시 적 최대', 'peak', () => [null, 300], chapters, true);
  metric('첫 처치(초)', 'firstKill', () => [null, 25], [1]); // §20.D D21
  metric('구매 간격 중앙(초)', 'buyGap', () => [null, 20], [1]);
  metric('구매 간격 최대(초)', 'buyMax', () => [null, 60], [1]);
  metric('레벨업', 'levels', () => [4, 6]);
  metric('폭격 충전(초)', 'charge', () => [35, 60]);
  metric('행운 순간/분', 'luckMin', () => [1, null]);
  metric('큰 순간 간격 최대(초)', 'bigMax', () => [null, 60], [...chapters, 'overall']);
  metric('스테이지 시간(분)', 'minutes', ch => stageMinutesOf(ch));
  metric('전체 시간(분)', 'minutes', () => chapters.length===STORY_STAGES ? fullCampaignMinutes : campaignMinutes, ['overall']);
  metric('종료 곳간(%)', 'hp', ch => {
    return TARGETS[ch-1].barn;
  });
  metric('피버 시간(%)', 'feverPct', () => [10, 20], chapters, true);
  metric('종료 지갑', 'wallet', () => [null, 3000], [1, 2, 3, 4], true);
  metric('시작 지갑+수입 대비 지출(%)', 'spentPct', () => [80, null], chapters, true);
  metric('마지막 구매 뒤(분)', 'tailMin', () => [null, 1.5], chapters, true);
  metric('모든 터 다음 단계 가능 시간(%)', 'maxablePct', () => [null, 20], chapters, true);
  metric('보스 처치 위치(%)', 'bossProgress', () => [60, 85], [1, 2, 5], true);
  metric('보스 처치 여유(초)', 'bossMargin', () => [6, null], [1, 2, 5], true);
  metric('보스 느려진 시간(%)', 'bossSlowPct', () => [25, null]);
  metric('효과 본 꿀단지/웨이브', 'honeyEffWave', () => [1, null], ['overall']);
  metric('피해 웨이브 수', 'damaged', () => [2, null]);
  metric('첫 4웨이브 웨이브당 피해', 'leakEarly', () => [null, 20], [1]);
  const birdsAndBeetles = chapters.filter(ch => ch === 3 || ch === 4);
  if (birdsAndBeetles.length) check('보스 처치 판(%)', '≥50', birdsAndBeetles.map(ch => {
    const wins = normal.filter(r => r.chapters[ch]?.stats.bossKilled).length;
    const value = normal.length ? 100 * wins / normal.length : null;
    return { ch, value, pass: value !== null && value >= 50 };
  }), normal.length);
  metric('보스 피해 중 폭격(%)', 'ultBossPct', () => [null, 30], chapters, true);
  function allSeeds(name, skill, peers, target, predicate) {
    const passed = peers.filter(predicate).length;
    check(name, target, [{ ch: 'overall', value: peers.length ? passed + '/' + peers.length : null, pass: passed === peers.length }],
      peers.length, skill);
  }
  // 3.1.9: in continuous play most of the stages 13-19 end bitten (median of the seeds' barn below 100 in at least four of seven).
  // The row shows each stage's median; only the overall column judges.
  const [firstBitten, lastBitten] = CONTINUOUS_STAGES, bittenStages = chapters.filter(ch => ch >= firstBitten && ch <= lastBitten);
  if (normal.length && bittenStages.length === lastBitten - firstBitten + 1) {
    const medians = bittenStages.map(ch => summary.normal?.[ch]?.stats.hp?.median ?? 100), verdict = continuousBitten(medians);
    check('연속 판 곳간 100 미만 스테이지', '≥' + CONTINUOUS_BITTEN + '/' + bittenStages.length, [
      ...bittenStages.map((ch, i) => ({ ch, value: medians[i], pass: true })),
      { ch: 'overall', value: verdict.bitten + '/' + verdict.of, pass: verdict.ok }], normal.length);
    checks.at(-1).bitten = verdict;
  }
  // 3.6.0 겨울 황금 두꺼비: the normal bot catches at least TOAD_CATCH_MIN% of the slick toads of stage 9 on (all seeds and stages together;
  // each stage's column shows its median for reading).
  const toadStages = chapters.filter(ch => ch >= TOAD.storyFrom);
  if (normal.length && toadStages.length) {
    let came = 0, caught = 0;
    for (const r of normal) for (const ch of toadStages) {
      const stats = r.chapters[ch]?.stats;
      came += stats?.toadSlick ?? 0; caught += stats?.toadCaught ?? 0;
    }
    const share = came ? 100 * caught / came : null;
    check('두꺼비 잡음 (잡음/나옴)', '≥' + TOAD_CATCH_MIN, [
      ...toadStages.map(ch => ({ ch, value: summary.normal?.[ch]?.stats.toadCatch?.median ?? null, pass: true })),
      { ch: 'overall', value: share === null ? null : fmt(share) + ' (' + caught + '/' + came + ')', pass: share !== null && share >= TOAD_CATCH_MIN }],
      normal.length);
  }
  allSeeds('보통 완주', 'normal', normal, '모든 판 완주 · 재시도 ≤1', r => r.cleared && r.overall.stats.retries <= 1);
  allSeeds('잘함 무패', 'good', good, '모든 판 패배 0', r => r.cleared && !r.overall.stats.losses);
  return checks;
}

function print(report) {
  const { chapters } = report.options;
  console.log('규칙 ' + report.rules + (report.options.seedList ? ' · 씨앗 ' + report.options.seedList.join(',') : ' · 씨앗 1–' + report.options.seeds) +
    ' · 중앙값 [최소–최대] · 두 값이 같으면 한 번만 표시해요.');
  const columnIds = [...chapters, 'overall'];
  const heading = ch => ch === 'overall' ? '전체' : '스테이지 ' + ch;
  for (const [skill, columns] of Object.entries(report.summary)) {
    const peers = report.runs.filter(r => r.skill === skill);
    console.log('\n' + skill + ' | ' + columnIds.map(heading).join(' | '));
    console.log('통과한 판 | ' + columnIds.map(ch => columns[ch].clears + '/' + peers.length).join(' | '));
    const extra = new Set(Object.values(columns).flatMap(c => Object.keys(c.stats).filter(k => !Object.hasOwn(labels, k))));
    for (const key of [...Object.keys(labels), ...extra]) {
      console.log((labels[key] ?? stopLabels[key] ?? springLabels[key] ?? key) + ' | ' + columnIds.map(ch => {
        const stat = columns[ch].stats[key];
        return range(stat) + (stat && stat.n !== peers.length ? ' (n=' + stat.n + ')' : '');
      }).join(' | '));
    }
    for (const r of peers) {
      console.log('피해 웨이브 · 씨앗 ' + r.seed + ' | ' + columnIds.map(ch => {
        const data = ch === 'overall' ? r.overall : r.chapters[ch];
        return data ? data.damageWaves.join(',') || '없음' : 'n/a';
      }).join(' | '));
    }
  }
  console.log('\nv1.2 목표 | 기준 | ' + columnIds.map(heading).join(' | ') + ' | 판정');
  for (const row of report.checks) {
    console.log([row.name, row.target, ...columnIds.map(ch => {
      const v = row.values.find(v => v.ch === ch);
      if (!v) return '·';
      if (v.value === null) return 'n/a';
      return (typeof v.value === 'number' ? fmt(v.value) : v.value) + (v.pass ? '' : ' ×');
    }), row.status].join(' | '));
  }
  if (report.options.campaign === 'spring') {
    console.log('\n2부 (대역 1막): ' + SPRING_NA.join(', ') + ' | n/a: 대역 스테이지에는 수달·여울·막대·이벤트가 없어요 (트랙 (a))');
    console.log('곳간 창 | ' + chapters.map(ch => '스테이지 ' + ch + ' ' + windowText(ch)).join(' | '));
  }
  const bitten = report.checks.find(row => row.bitten)?.bitten;
  if (bitten) console.log('Continuous play, stages ' + CONTINUOUS_STAGES.join('-') + ': normal median barn below 100 in ' + bitten.bitten + ' of ' + bitten.of + (bitten.ok ? ' PASS' : ' MISS'));
}

// 3.8.0 M2 멈춤 (--stops --write=<json>): the normal bot's per-wave held shares on the reported stages, with their median, 90th percentile and
// largest wave, per stage and over all (tools/stops-baseline-1bu.json: 1부 stages 9-14, the baseline of the 2부 멈춤 line, M2-build.md gate 6).
async function writeStops(file, report) {
  const waves = [], stages = {};
  for (const r of report.runs.filter(r => r.skill === 'normal'))
    for (const ch of report.options.chapters) for (const [wave, bodies, n] of r.chapters[ch]?.stops ?? [])
      waves.push({ seed: r.seed, stage: ch, wave, bodies, held: n, share: +(100 * n / bodies).toFixed(2) });
  const sumUp = list => {
    const shares = list.map(w => w.share).sort((a, b) => a - b), bodies = list.reduce((n, w) => n + w.bodies, 0);
    return { waves: list.length, bodies, held: list.reduce((n, w) => n + w.held, 0),
      share: bodies ? +(100 * list.reduce((n, w) => n + w.held, 0) / bodies).toFixed(2) : null, median: median(shares),
      p90: shares.length ? shares[Math.min(shares.length - 1, Math.floor(0.9 * shares.length))] : null, max: shares.at(-1) ?? null };
  };
  for (const ch of report.options.chapters) stages[ch] = sumUp(waves.filter(w => w.stage === ch));
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }).trim();
  let rev = null;
  try { rev = git('rev-parse', '--short', 'HEAD') + (git('status', '--porcelain', '--', 'src') ? '-dirty' : ''); } catch { /* not a checkout */ }
  const version = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8')).version;
  const out = { note: 'tools/fun-metrics.mjs --stops --write: per wave, the share of bodies held over ' + STOPS.over + ' s (heldNow, as tools/hold-check.mjs `total`; docs/SEQUEL.md §8 멈춤)',
    version, rev, rules: report.rules, args: process.argv.slice(2), skill: 'normal', seeds: [...new Set(waves.map(w => w.seed))],
    held: { ...STOPS, maxSlow: STATUS.maxSlow }, all: sumUp(waves), stages, waves };
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(out, null, 1) + '\n');
  console.log('\n멈춤 기준선을 적었어요: ' + file + ' (' + version + ' ' + rev + ', 웨이브 ' + waves.length + '개, 중앙 ' + out.all.median +
    '% · 90번째 ' + out.all.p90 + '% · 최대 ' + out.all.max + '%)');
}

// 3.8.0 봄숲: --campaign=spring --continuous plays 2부 from stage 1 to the end of the run (runOver), the normal bot by default, over the gate
// seeds (targets-spring.mjs GATE_SEEDS) unless --seeds or --from, with the stops columns on; the existing retry rule (five a wave) holds.
export function springRun(argv) {
  const spring = argv.includes('--campaign=spring'), continuous = argv.includes('--continuous');
  const rest = argv.filter(a => a !== '--campaign=spring' && a !== '--continuous');
  if (!spring) {
    if (continuous || argv.some(a => a.startsWith('--campaign='))) throw Error('--continuous는 --campaign=spring과 함께 써 주세요.');
    return { rest, spring: null };
  }
  if (!continuous) throw Error('2부는 --continuous로 처음부터 끝까지 이어서 재요.');
  if (rest.some(a => a.startsWith('--chapters='))) throw Error('2부는 스테이지 1-' + CAMPAIGNS.spring.built + '를 이어서 재요.');
  const own = rest.some(a => a.startsWith('--seeds=') || a.startsWith('--from='));
  return { rest, spring: { campaign: 'spring', stops: true, chapters: Array.from({ length: CAMPAIGNS.spring.built }, (_, i) => i + 1),
    ...(!own && { seedList: [...GATE_SEEDS], seeds: GATE_SEEDS.length }) } };
}
export async function runFunMetrics(argv = []) {
  // --stops and --write are this tool's own (parseOptions is shared with strategy-probe).
  const { rest, spring } = springRun(argv);
  const stops = rest.includes('--stops'), write = rest.find(a => a.startsWith('--write='))?.slice('--write='.length);
  if (write && !stops) throw Error('--write는 --stops와 함께 써 주세요.');
  const options = { ...parseOptions(rest.filter(a => a !== '--stops' && !a.startsWith('--write='))), ...(stops && { stops }), ...spring };
  const runs = await simulate(options);
  const totals = summary(runs, options.chapters);
  const report = { schema: 2, rules: RULES_VERSION, tuning: TUNING, options, runs, summary: totals,
    checks: targets(runs, totals, options.chapters, options.campaign) };
  print(report);
  if (options.json) {
    await mkdir(dirname(options.json), { recursive: true });
    await writeFile(options.json, JSON.stringify(report, null, 2) + '\n');
  }
  if (write) await writeStops(resolve(write), report);
  return report;
}

if (!isMainThread && workerData?.fun) {
  serveJobs(job => play(job, workerData.supported));
} else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { await runFunMetrics(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
