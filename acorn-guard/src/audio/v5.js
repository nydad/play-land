// 5.0.0 본편의 소리를 부리는 곳 (docs/V5-DIRECTION.md F, 이름은 I절). audio/index.js가 v5 판일 때만 여기로 넘긴다. 1부·봄숲·끝없는 숲은 여기를 지나지 않는다.
// 이벤트마다 V5_CUES에 한 줄이 있거나 V5_SILENT에 이름이 있다 (tests/v5-audio.test.mjs). 아직 안 오는 필드는 없는 대로 돈다.
//
// 우선순위: 0-1 결, 2 쏘기와 보통 죽음, 3-4 거드는 소리, 5 짓기와 알림, 6 도둑, 7 보스 예고와 판의 물건, 8 진화와 등장, 9 보스 죽음·종·이김·짐.
// 우물은 목소리 열일곱이다 (synth.js). 0-2는 0.1초에 여덟까지만 새로 나고, 붐빌수록 작아진다. 높은 것이 낮은 것의 자리를 뺏는다.
import { clamp } from './synth.js';
import { v5effects, blowOf, THROAT } from './v5-effects.js';
import { createV5Score, keyOf } from './v5-music.js';
import { ENEMIES } from '../data/enemies.js';
import { V5_FORMS } from '../data/v5/towers.js';
import { stageOf } from '../data/v5/stages.js';
import { waveOf } from '../data/v5/climb.js';
import { secretGroup } from '../art/v5-secrets.js';

// [창 안에 몇 번, 창(초)]
const LIMITS = {
  antFall: [4, 0.08], fall: [3, 0.1], heavyFall: [1, 0.15], hit: [2, 0.08], armor: [1, 0.09], crit: [1, 0.12], coin: [1, 0.25], incoming: [1, 0.5], crowned: [1, 0.6],
  sling: [2, 0.1], rapid: [1, 0.14], sniper: [2, 0.12], cannon: [2, 0.1], mortar: [2, 0.12], shard: [1, 0.1], jet: [1, 0.18], bee: [1, 0.16], hornet: [1, 0.2], puff: [2, 0.12], throwAcorn: [1, 0.12], falling: [1, 0.15],
  blastSmall: [2, 0.1], blast: [2, 0.12], blastBig: [2, 0.14], burstAir: [2, 0.12], bolt: [2, 0.12], splash: [1, 0.3], frost: [1, 0.25], rattle: [1, 0.25], chime: [1, 0.4], trapLay: [1, 0.15], trapSnap: [3, 0.1],
  pierce: [1, 0.25], volley: [1, 0.4], ember: [1, 0.5], shards: [2, 0.12], ice: [1, 0.4], tide: [1, 0.6], swarm: [1, 0.6], venom: [1, 0.35], thunder: [1, 0.35], glare: [1, 0.6], seeds: [1, 0.35], tollWake: [1, 0.5],
  hold: [1, 0.25], peek: [2, 0.25], dive: [1, 0.3], shell: [1, 0.2], drip: [1, 0.35], crackle: [1, 0.5], mend: [1, 0.8], tumble: [1, 0.3], net: [1, 0.25], sniff: [1, 0.8],
  thief: [1, 0.45], tick: [1, 0.09], grab: [1, 0.5], sackWhole: [1, 0.3], sackSpilt: [1, 0.3], sackLost: [1, 0.7], bossTell: [2, 0.25], bossBlow: [1, 0.22], bossPhase: [1, 0.8], bossOpen: [1, 0.5], bossBite: [1, 0.6], bossDrum: [1, 0.3],
  evolveForm: [1, 0.12], resonanceOn: [1, 0.5], resonanceOff: [1, 0.5], lines: [1, 0.35], asleep: [1, 0.6], boost: [1, 4], place: [2, 0.2], sell: [1, 0.2], refuse: [1, 0.15], towerStop: [1, 0.35], towerWake: [1, 0.3],
  heroLevel: [1, 0.4], draftOffer: [1, 0.5], draftTaken: [1, 0.3], secretBurst: [1, 0.16], secretSteam: [1, 0.3], secretShards: [1, 0.2], secretHoney: [1, 0.4], secretFire: [1, 0.4], secretLight: [1, 0.25],
  sweepLow: [1, 1], sweepMid: [1, 1.2], sweepBig: [1, 2], streak: [1, 1], rushDrums: [1, 1.5], debut: [1, 0.6], braced: [1, 0.2], bossCrack: [1, 0.8], bossBurst: [1, 1.5], stay: [1, 1], climbOver: [1, 1],
  secretSpores: [1, 0.3], secretAfterglow: [1, 0.4], secretBackroll: [1, 0.6], secretLone: [1, 2.5], secretMarks: [1, 0.3], secretTrapjam: [1, 0.3], latched: [1, 1], made: [1, 0.3], wear: [1, 0.15], takeOff: [1, 0.15], barnUp: [1, 1], record: [1, 1],
  waveHorn: [1, 0.5], waveCalled: [1, 0.5], waveDone: [1, 0.6], breather: [1, 2], heart: [1, 0.7], rockRoll: [1, 0.3], pileRoll: [1, 0.3], rollHit: [1, 0.35], tap: [2, 0.1],
};
const DEFAULT_LIMIT = [1, 0.2];
// 조가 있는 소리는 음을 흔들지 않는다. 나머지는 높이를 4%까지 흔들어 같은 소리가 되풀이되지 않는다.
const TUNED = new Set(['evolveForm', 'resonanceOn', 'resonanceOff', 'lines', 'asleep', 'grab', 'sackWhole', 'sackLost', 'bossEnter', 'bossPhase', 'bossOpen', 'bossDeath', 'lastBell', 'stillHere', 'win', 'loss', 'stage', 'waveHorn', 'waveCalled',
  'waveDone', 'breather', 'crowned', 'riskOffer', 'riskTaken', 'fenceHeld', 'logReady', 'chime', 'tollWake', 'boost', 'tick', 'heart', 'coin',
  'heroLevel', 'draftOffer', 'draftTaken', 'secretLight', 'sweepBig', 'streak', 'rushDrums', 'debut', 'braced', 'bossCrack', 'stay', 'climbOver', 'secretLone', 'made', 'wear', 'takeOff', 'barnUp', 'record']);
const SHOTS = { pinecone: 'sling', sniper: 'sniper', rapid: 'rapid', chestnut: 'cannon', mortar: 'mortar', spike: 'shard', jet: 'jet', bee: 'bee', hornet: 'hornet', ultCone: 'falling', boomerang: 'throwAcorn', boomerang2: 'throwAcorn', boomerang3: 'throwAcorn',
  puff: 'puff', fluff: 'puff', seednet: 'puff' };
const PULSES = { fountain: 'splash', jet: 'splash', freeze: 'frost', scarecrow: 'rattle', decoy: 'rattle', chime: 'chime' };
const PUFFS = new Set(['puff', 'fluff', 'seednet']);
// 완성형의 새 능력 -> 소리 (sim/awaken.js의 id).
const ABILITIES = { vital: 'pierce', shower: 'volley', ember: 'ember', chainSpike: 'shards', giantTrap: 'blastBig', minefield: 'trapLay', iceField: 'ice', tsunami: 'tide', legion: 'swarm', lethal: 'venom', bolt: 'thunder', overcharge: 'bolt',
  focus: 'glare', rainbow: 'glare', seedShower: 'seeds', stickySeed: 'net', strawTwin: 'strawFall', bellCheer: 'tollWake' };
const STATUS = { frozen: 'hold', stun: 'hold', wet: 'drip', revealed: 'peek', rolling: 'tumble', bare: 'shell', shellBreak: 'shell', shell: 'shell', burrow: 'dive', surface: 'peek' };
// 판의 물건 (I절 set {kind, state}). null은 일부러 조용한 상태다.
export const SET_CUES = {
  fence: { whole: null, crack: ['fenceCrack'], hit1: ['fenceHit', { n: 1 }], hit2: ['fenceHit', { n: 2 }], broken: ['fenceBreak'], held: ['fenceHeld'] },
  rock: { locked: null, ready: ['rockReady'], rolling: ['rockPush'], gone: ['rockGone'] },
  mound: { still: null, stir: ['moundStir'], crack: ['moundCrack'], open: ['moundOpen'] },
  pines: { standing: null, choose: ['pinesChoose'], felled: ['pineFall'], creak: ['pineCreak'], cleared: ['pineCleared'] },
  pile: { locked: null, ready: ['pileReady'], rolling: ['pilePush'], gone: ['pileGone'] },
};
const HEAVY = new Set(['fence/broken', 'mound/open', 'pines/felled', 'rock/rolling', 'pile/rolling']);
// 일부러 조용한 이벤트. 곁에 소리 나는 이벤트가 있거나 화면만의 일이다. levelUp, multiKill, combo, jackpot은 옛 본편의 잔치라 뺐다.
export const V5_SILENT = new Set(['checkpoint', 'phase', 'newEnemy', 'newElite', 'newPlated', 'waveSpawned', 'waveMod', 'coinSpawn', 'coinAuto', 'levelUp', 'perkOffer', 'perkPick', 'heroEvolve', 'multiKill', 'combo', 'jackpot', 'milestone', 'fever', 'logEnd',
  'barnEmpty', 'chapterStats', 'rushWarn', 'bossCue', 'flank', 'queenCall', 'clone', 'transform', 'split', 'knock', 'resist', 'shieldBreak', 'leaderMark', 'muskClear', 'slime', 'slimeWash', 'zoneEnter', 'guestRule', 'waiting', 'starRoll', 'starSeen', 'adminMoney',
  'decoyGone', 'rallyEnd', 'rallyReady', 'bossRetreat', 'crateDrop', 'crateRoll', 'crateOpen', 'crateExpire', 'pay', 'targetMode', 'upgrade', 'undoEvolve', 'victory',
  // 5.1.0: 떼가 나오는 순간은 흙먼지가 말하고(북은 4초 앞에서 쳤다), 표식과 끊긴 연달아는 화면의 일이다.
  'rushStart', 'notch', 'streakEnd', 'climbTwist', 'wary']);
const REST_PHASES = new Set(['build', 'countdown', 'chapterIntro', 'chapterClear', 'victory', 'lost', 'perk']);
const OVER = new Set(['chapterClear', 'victory', 'lost']);
const HOME = '~';
// 5.2.0: 갈래의 소리 대신 제 소리가 있는 비법.
const OWN_SOUND = { spores: 'secretSpores', afterglow: 'secretAfterglow', backroll: 'secretBackroll', lone: 'secretLone', markshare: 'secretMarks', trapjam: 'secretTrapjam' };

// 집에 가는 놈이 굴까지 남긴 미터. 길 길이는 판의 지도에서 잰다.
const LENGTHS = new Map();
function roadLength(stage, id) {
  const key = stage + '/' + id;
  if (!LENGTHS.has(key)) {
    const path = stageOf(stage).data.MAP.paths.find(p => p.id === id);
    LENGTHS.set(key, path ? path.points.reduce((n, p, i, a) => i ? n + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) : 0, 0) : null);
  }
  return LENGTHS.get(key);
}
export function leftHome(state, e) {
  if (!e?.home) return Infinity;
  const id = String(e.pathId), length = roadLength(state.stage5, id.endsWith(HOME) ? id.slice(0, -1) : id);
  return length === null ? Infinity : Math.max(0, length - (e.d ?? 0));
}
// 곳간이 얼마나 급한가 (0-1): 문 가까이 온 것의 자루와 도둑, 줄어든 곳간.
export function dangerOf(state) {
  let n = 0;
  for (const e of state.enemies ?? []) {
    if (!(e.hp > 0)) continue;
    if (e.home) { n += 0.1; continue; }
    const d = Math.hypot(e.x, e.z);
    if (d < 15) n += (1 - d / 15) * (e.boss ? 1.6 : e.elite ? 0.7 : e.type === 'ant' || e.type === 'bat' ? 0.09 : 0.32);
  }
  return clamp(1 - Math.exp(-n) + 0.3 * (1 - clamp((state.barn?.hp ?? 100) / (state.barn?.maxHp || 100), 0, 1)), 0, 1);
}
const phaseOf = e => e.phase > 0 ? Math.min(3, e.phase) : e.hp < e.maxHp * 0.3 ? 3 : e.hp < e.maxHp * 0.62 ? 2 : 1;
// 음악의 모습: 쉬는 틈 / 웨이브 / 보스 국면 / 마지막 버티기. rung: 마지막 종이 울렸나.
export function lookOf(state, rung = false) {
  const hp = state.barn?.hp ?? 100, resting = REST_PHASES.has(state.phase) || state.wave?.breather === true;
  let phase = 0, atDoor = false;
  for (const e of state.enemies ?? []) if (e.boss && !e.decoy && e.hp > 0) { phase = Math.max(phase, phaseOf(e)); if (!e.home && Math.hypot(e.x, e.z) < 9) atDoor = true; }
  const bell = (rung || state.bellUsed === true) && hp < 30, stand = !resting && (hp < 10 && hp > 0 || atDoor) ? 2 : bell ? 1 : 0;
  return { stage: clamp(state.stage5 | 0, 1, 5), mode: resting && !phase ? 'rest' : 'wave', danger: resting ? 0 : dangerOf(state), phase, stand };
}
// 이 웨이브에 보스가 나오는 때 (초). 북 셋이 그 3초 앞에서 시작한다.
export function bossTimes(state, index) {
  const groups = waveOf(state.stage5, state.run?.seed ?? 1, index + 1)?.groups ?? [];
  return groups.filter(g => ENEMIES[g.enemy]?.boss).map(g => state.night && state.stage5 === 5 && g.enemy === 'bear' ? 3 : g.delay ?? 0).sort((a, b) => a - b);
}

// 이벤트 -> 소리. q는 부리는 손(createV5Audio 안), e는 이벤트, s는 상태.
export const V5_CUES = {
  reset(q) { q.reset(); },
  chapterStart(q) { q.reset(); q.cue('stage', null, 5); },
  // ---- 진화와 이음 ----
  evolve(q, e, s) {
    const top = e.level >= 3, tower = q.tower(s, e);
    q.duck(0.5, top ? 1.7 : 0.9);
    q.claim(top ? 1.6 : 0.95);
    q.cue('evolveForm', tower, 8, { family: e.family ?? tower?.type, level: e.level });
  },
  resonance(q, e, s) {
    const t = q.tower(s, e), arg = { family: t?.type ?? V5_FORMS[t?.form]?.family, pair: e.partner ?? V5_FORMS[t?.form]?.partner };
    if (!e.on) { q.cue('resonanceOff', t, 4, arg); return; }
    // 진화와 함께 켜지면 진화의 끝소리 뒤에 온다.
    const wait = Math.max(q.turn(), q.batch.evolve === 3 ? 1.6 : q.batch.evolve ? 0.95 : 0); // 같은 틱이면 어느 이벤트가 먼저 와도
    if (wait > 1.8) return;
    q.duck(0.6, wait + 0.9); q.cue('resonanceOn', t, 7, arg, wait); q.claim(wait + 0.8);
  },
  lines(q, e, s) {
    const was = q.lineCount.get(e.towerId) ?? 0, t = q.tower(s, e);
    q.lineCount.set(e.towerId, e.lines ?? 0);
    if (e.asleep) q.cue('asleep', t, 4);
    else if (e.lines > was && !q.batch.evolve) q.cue('lines', t, 3, { n: e.lines });
  },
  boost(q, e, s) { if (e.towerId != null) q.cue('boost', q.tower(s, e), 3); },
  build(q, e, s) { q.cue('place', q.tower(s, e), 5, { family: e.family ?? q.tower(s, e)?.type }); },
  sell(q, e) { q.lineCount.delete(e.towerId); q.cue('sell', null, 5); },
  reject(q, e) { if (e.cmd !== 'holdSell') q.cue('refuse', null, 4); },
  // ---- 도둑 ----
  thief(q, e) { q.cue('thief', e, e.sack > 1 ? 6 : 4, { n: e.sack ?? 1 }); },
  sackBack(q, e) {
    const by = e.by ?? (q.batch.hero.has(e.id) ? 'hero' : 'tower'), left = e.left ?? q.left.get(e.id) ?? Infinity;
    if (by === 'hero' && left <= 3 && q.once('grab', 8)) { q.still(0.16, 6, 0.36); q.duck(0.15, 0.42); q.cue('grab', e, 8); q.claim(1.1); }
    else if (e.value > 0) q.cue(by === 'hero' || !e.spilled ? 'sackWhole' : 'sackSpilt', e, by === 'hero' ? 6 : e.value > 1 ? 4 : 2);
  },
  sackLost(q, e) { if (e.value > 1 || q.once('smallLoss', 2.5)) q.cue('sackLost', e, 6); },
  thiefHome(q, e, s) { V5_CUES.sackLost(q, { value: 2, ...e }, s); },
  // ---- 보스 ----
  bossTell(q, e) { q.cue('bossTell', e, 7, { move: e.move, throat: THROAT[e.enemy], t: e.t }); },
  bossPhase(q, e) { if (!(e.phase > 1)) return; q.duck(0.5, 0.9); q.cue('bossPhase', e, 8, { enemy: e.enemy, n: e.phase }); },
  bossOpen(q, e) { q.duck(0.6, 0.6); q.cue('bossOpen', e, 7); },
  bossDown(q, e) { q.death(e); },
  bossAbility(q, e, s) { const move = blowOf(e.ability); if (move) q.cue('bossBlow', e, 7, { move, throat: THROAT[q.enemy(s, e.id)?.type ?? e.enemy] }); },
  bossLeak(q, e) { q.cue('bossBite', null, 8); },
  leak(q, e) { if (ENEMIES[e.enemy]?.boss) q.cue('bossBite', null, 8); else q.cue('sackLost', e, 6); },
  bossStunWarn(q, e, s) { if (!q.batch.told) q.cue('bossTell', e, 6, { move: 'roar', throat: THROAT[q.enemy(s, e.id)?.type] }); },
  stun(q, e, s) { q.cue('towerStop', q.tower(s, { towerId: e.towerIds?.[0] }), 6); },
  disable(q, e, s) { q.cue('towerStop', q.tower(s, e), 6); },
  wake(q, e, s) { q.cue(e.what === 'straw' ? 'strawUp' : 'towerWake', q.tower(s, e), 4); },
  decoy(q, e) { q.cue('strawFall', e, 6); },
  // ---- 종, 이김, 짐 ----
  lastBell(q) { q.bell(); },
  barnLow(q, e, s) { if (!s.bellUsed || q.batch.bell) q.bell(); },
  chapterClear(q) { q.finish(true); },
  lost(q) { q.finish(false); },
  // ---- 웨이브와 틈 ----
  waveStart(q, e, s) {
    if (!q.batch.called) q.cue('waveHorn', null, 5, { big: e.boss });
    if (typeof e.index === 'number') for (const at of bossTimes(s, e.index)) for (let i = 0; i < 3; i++) q.at(s.t + at - 3 + i * 0.9, at, () => q.cue('bossDrum', null, 8, { n: i }));
  },
  callEarly(q) { q.cue('waveCalled', null, 5); },
  waveClear(q, e, s) {
    if (q.batch.ending) return;
    if (s.barn?.hp > 0 && s.barn.hp < 20) { q.silence(0.7); q.cue('stillHere', null, 6); } else q.cue('waveDone', null, 5, null, q.turn());
  },
  breather(q, e) { q.cue('breather', null, 5, { big: e.before === 7 || e.wave === 7 }, 0.9); },
  riskOffer(q) { q.cue('riskOffer', null, 5); },
  riskTaken(q, e) { q.cue(e.pick ? 'riskTaken' : 'riskPassed', null, 5); },
  spawn(q, e) {
    if (e.boss && !e.decoy) { q.duck(0.35, 1.9); q.claim(1.4); if (!q.drummed(e)) q.cue('bossDrum', null, 8, { n: 2 }); q.cue('bossEnter', e, 8, { enemy: e.enemy }, q.batch.enters++ ? 0.4 : 0.04); }
    else if (e.elite) q.cue('crowned', e, 4); else q.cue('incoming', e, 0);
  },
  rush(q, e, s) { q.cue('sniff', q.enemy(s, e.id), 2); },
  // ---- 판의 물건 ----
  set(q, e) {
    const row = SET_CUES[e.kind]?.[e.state];
    if (!row) return;
    const heavy = HEAVY.has(e.kind + '/' + e.state);
    if (heavy) q.duck(0.4, 1.4);
    q.cue(row[0], e, heavy ? 8 : 7, row[1]);
  },
  rollHit(q, e, s) { const boss = e.bossId != null ? q.enemy(s, e.bossId) : null; q.cue('rollHit', e.x != null ? e : boss ?? s.set?.roll, 8, { n: e.count ?? 1, big: e.bossId != null, throat: THROAT[boss?.type] }); },
  // ---- 대장 ----
  ultReady(q) { q.cue('logReady', null, 5); },
  honeyReady(q) { q.cue('honeyReady', null, 3); },
  honey(q, e) { q.cue('honey', e, 5); },
  logRoll(q, e) { if (e.from) q.cue('logThrow', e, 6); },
  ult(q, e) { q.batch.burst = true; q.cue('logBurst', e, 6); },
  rally(q) { q.cue('waveCalled', null, 5); },
  coinPick(q, e) { q.cue('coin', e, 1); },
  // ---- 자라는 일 (5.1.0, docs/V5-GROWTH.md §7.7) ----
  heroLevel(q, e) { q.duck(0.5, e.evolved ? 1.3 : 0.8); q.cue('heroLevel', null, 7, { level: e.level, evolved: e.evolved }, Math.min(0.9, q.turn())); q.claim(e.evolved ? 0.9 : 0.6); },
  draftOffer(q) { q.duck(0.55, 0.8); q.cue('draftOffer', null, 7, null, Math.min(0.7, q.turn())); },
  draftTaken(q, e) { q.cue('draftTaken', null, 7, { rank: e.rank ?? 1 }); },
  secret(q, e) { if (e.id === 'sticky' && !e.hits) return; const group = secretGroup(e.id); q.cue(OWN_SOUND[e.id] ?? 'secret' + group[0].toUpperCase() + group.slice(1), e, e.id === 'backroll' ? 5 : 3, { n: e.hits ?? 1, big: e.id === 'momentum' }); },
  sweep(q, e) {
    if (e.tier >= 3) { q.duck(0.35, 1.5); q.cue('sweepBig', e, 8, { n: e.count }); q.claim(0.9); }
    else q.cue(e.tier === 2 ? 'sweepMid' : 'sweepLow', e, e.tier === 2 ? 6 : 4, { n: e.count });
  },
  streak(q, e) { q.cue('streak', null, 6, { step: e.step }, Math.min(0.8, q.turn())); },
  rushComing(q, e) { q.duck(0.4, 1.4); q.cue('rushDrums', e.x != null ? e : null, 8, { n: e.count }); },
  debut(q, e, s) { q.duck(0.4, 1.2); q.cue('debut', e, 8, { family: V5_FORMS[e.form]?.family ?? q.tower(s, e)?.type, n: e.count }); q.claim(0.8); },
  braced(q, e, s) { q.cue('braced', q.tower(s, e), 6, { step: e.step }); },
  bossCrack(q, e, s) { q.duck(0.4, 1.1); q.cue('bossCrack', q.enemy(s, e.id) ?? e, 8, { left: e.left }); q.claim(0.7); },
  // 보스의 죽음은 뒤를 비운다(death의 still). 무너지는 떼는 그 위에서 들려야 해서 9다.
  bossBurst(q, e) { q.cue('bossBurst', e, 9, { n: e.count }, 0.12); },
  // 끝난 음악과 짐을 먼저 거둔다: update가 거두면 이 소리까지 끊긴다.
  stay(q) { q.reset(); q.cue('stay', null, 7); q.claim(1.4); },
  climbOver(q, e) { q.held(e.wave); },
  latched(q, e) { q.cue('latched', e, 6); },
  // ---- 싸움의 결 ----
  kill(q, e, s) {
    q.fallen(e, s);
  },
  hit(q, e) { if (!(q.batch.burst && e.by === 'ult')) q.batch.hits[e.crit ? 'crit' : e.blocked ? 'armor' : 'hit'] ??= e; },
  shot(q, e, s) { const name = SHOTS[e.kind] ?? 'sling', t = e.owner === 'hero' ? null : q.tower(s, { towerId: e.owner }); q.cue(name === 'sling' && t?.form && (t.form === 'repeater' || t.form === 'gale') ? 'rapid' : name, e, 2, { lv: t?.level ?? 1 }); },
  explode(q, e) {
    if (e.kind === 'bossSlam') { q.cue('bossBlow', e, 7, { move: 'slam' }); return; }
    if (PUFFS.has(e.kind)) { q.cue('burstAir', e, 2); return; }
    q.cue(e.kind === 'spike' || (e.r <= 1.25 && e.power < 0.5) ? 'blastSmall' : e.kind === 'mortar' || e.r >= 2.5 || e.power >= 0.82 ? 'blastBig' : 'blast', e, 3);
  },
  chain(q, e) { const p = e.points?.[0]; q.cue('bolt', p && { x: p[0], z: p[2] }, 2, { n: e.kind === 'coil' || e.kind === 'overload' ? 1.8 : e.kind === 'storm' || e.kind === 'skybolt' ? 1.2 : 1 }); },
  pulse(q, e) { q.cue(PULSES[e.kind] ?? 'splash', e, 1, { n: q.count++ }); },
  trapLay(q, e) { q.cue('trapLay', e, 0); },
  trapPop(q, e) { q.cue('trapSnap', e, 2, { big: !!e.giant }); },
  ability(q, e) { const name = ABILITIES[e.id]; if (name) q.cue(name, e, name === 'thunder' || name === 'tide' ? 4 : 3, { n: 1.4 }); },
  status(q, e, s) {
    if (e.status === 'grounded') { if (e.on) q.cue('net', e, 1); return; }
    const name = STATUS[e.status];
    if (!name || !e.on) return;
    const body = q.enemy(s, e.id);
    if (body?.boss && (e.status === 'burrow' || e.status === 'surface')) q.cue('bossBlow', body, 7, { move: e.status }); else q.cue(name, body ?? e, 1);
  },
  dot(q, e) { q.cue(e.dtype === 'blast' || e.dtype === 'fire' ? 'crackle' : 'drip', e, 0); },
  heal(q, e) { q.cue('mend', e, 0); },
};

// audio.ui(이름): 화면이 부르는 소리. 뒤의 다섯은 공방의 것 (5.2.0): 만들었다, 입었다, 벗었다, 곳간이 커졌다, 새 기록이다.
export const UI_CUES = Object.freeze({ click: 'tap', open: 'panelOpen', close: 'panelClose', error: 'refuse', made: 'made', wear: 'wear', takeOff: 'takeOff', barnUp: 'barnUp', record: 'record' });
const TICK_FROM = 20;

// synth: synth.js. live(): 문맥이 돌고 화면이 보인다. sound(): 소리가 켜져 있다. beam: 거울의 빛.
export function createV5Audio({ synth, beam, live, sound }) {
  const score = createV5Score(synth), gates = new Map(), recent = [], onceAt = new Map(), timers = [], dead = new Set(), clock = () => synth.ctx.currentTime;
  let key = 0, heroX = 0, heroZ = 0, rung = false, finished = false, busy = 0, hushed = { from: 0, to: 0, below: 0 }, simT = -Infinity, nextTick = 0, ticks = 0, nextHeart = 0, nextRoll = 0, nextLook = 0, rolls = 0, lookKey = '', drums = [];
  const q = {
    batch: null, count: 0, lineCount: new Map(), left: new Map(),
    // 한 소리. at: 자리({x, z}) 또는 null(가운데), delay: 몇 초 뒤.
    cue(name, at, priority = 2, arg = null, delay = 0) {
      if (!sound() || !live()) return false;
      const now = clock(), [limit, span] = LIMITS[name] ?? DEFAULT_LIMIT, when = now + delay;
      if (when < hushed.to && when >= hushed.from && priority < hushed.below) return false;
      let gate = gates.get(name);
      if (!gate) gates.set(name, gate = []);
      while (gate.length && gate[0] <= now - span) gate.shift();
      if (gate.length >= limit) return false;
      let crowd = 1;
      if (priority <= 2) {
        while (recent.length && recent[0] <= now - 0.5) recent.shift();
        let burst = 0;
        for (const t of recent) if (t > now - 0.1) burst++;
        if (burst >= 8) return false;
        crowd = 1 / (1 + 0.035 * recent.length);
        recent.push(now);
      }
      gate.push(now);
      const dx = (at?.x ?? heroX) - heroX, dz = (at?.z ?? heroZ) - heroZ, volume = crowd * (1 - (priority >= 5 ? 0.24 : 0.62) * clamp((Math.hypot(dx, dz) - 4) / 30, 0, 1));
      synth.effect(dx, volume, priority, TUNED.has(name), s => v5effects[name](s, { key, lv: 1, n: 1, ...arg }), delay);
      return true;
    },
    tower: (s, e) => s.towers?.find(t => t.id === e.towerId || (e.plotId !== undefined && t.plotId === e.plotId)) ?? null,
    enemy: (s, id) => s.enemies?.find(e => e.id === id) ?? null,
    duck: (to, seconds) => score.duck(to, seconds),
    silence: seconds => score.silence(seconds),
    // 큰 소리는 차례를 기다린다: claim은 그만큼 자리를 잡고, turn은 남은 초.
    claim(seconds) { busy = Math.max(busy, clock() + seconds); },
    turn: () => Math.max(0, busy - clock()),
    once(name, seconds) { if (clock() - (onceAt.get(name) ?? -Infinity) < seconds) return false; onceAt.set(name, clock()); return true; },
    // from초 뒤부터 for초 동안 below보다 낮은 소리를 비운다. 울리던 것도 그때 끊긴다.
    still(from, below, seconds) { const t = clock(); hushed = { from: t + from, to: t + from + seconds, below }; synth.still(t + from, below); },
    at(t, born, fn) { timers.push({ t, fn }); drums.push(born); },
    drummed: () => drums.length > 0 && !!drums.splice(0, 3).length,
    fallen(e, s) {
      if (e.boss && !e.decoy) { q.death(e); return; }
      const n = q.batch.falls++;
      if (n > 5) return;
      const delay = n * 0.017;
      if (e.elite) q.cue('heavyFall', e, 4);
      else if (e.enemy === 'ant' || e.enemy === 'bat' || e.decoy) q.cue('antFall', e, 2, { n: q.count++ }, delay);
      else { const hp = q.size(e.enemy); q.cue(hp > 300 ? 'heavyFall' : 'fall', e, 2, { f: 140 - 50 * clamp((hp - 40) / 200, 0, 1) }, delay); }
    },
    size: type => ({ mouse: 48, weasel: 52, soldierAnt: 95, snail: 190, raccoon: 190, mole: 95, crow: 80, beetle: 460, hedgehog: 150, ladybug: 90 })[type] ?? 100,
    death(e) {
      if (dead.has(e.id)) return;
      dead.add(e.id);
      beam.stop(true);
      // 쿵(0.52초) 뒤 300ms는 아무것도 없다. 음악은 금관이 끝난 뒤 돌아온다.
      q.still(0, 9, 0.98);
      score.silence(2.3, 0.3);
      q.cue('bossDeath', e, 9);
      busy = clock() + 2.4;
    },
    bell() {
      if (rung) return;
      rung = true; nextHeart = clock() + 2.6;
      q.still(0, 8, 0.08); score.silence(0.9, 0.5); q.cue('lastBell', null, 9, null, 0.08); q.claim(1.6);
    },
    finish(won) {
      if (finished) return;
      finished = true; timers.length = 0;
      const wait = q.turn();
      beam.stop(true);
      if (won) { score.bow(); q.cue('win', null, 9, null, wait > 0.5 ? wait : 0.35); }
      else { q.still(0.02, 9, 0.9); score.drown(); q.cue('loss', null, 9, null, 0.2); }
    },
    // 더 버티기가 끝났다: 진 것이 아니다. 음악은 이긴 때처럼 인사하고 물러난다.
    held(wave) {
      if (finished) return;
      finished = true; timers.length = 0;
      beam.stop(true); q.still(0.02, 7, 0.5); score.bow(); q.cue('climbOver', null, 9, { wave }, 0.12);
    },
    reset() {
      gates.clear(); recent.length = timers.length = drums.length = 0; onceAt.clear(); dead.clear(); q.lineCount.clear(); q.left.clear();
      rung = finished = false; busy = nextTick = nextHeart = nextRoll = nextLook = 0; hushed = { from: 0, to: 0, below: 0 }; simT = -Infinity; lookKey = '';
      synth.clear('sfx'); score.open();
    },
  };
  const at = state => { heroX = state.hero?.x ?? 0; heroZ = state.hero?.z ?? 0; key = keyOf(state.stage5); };
  function handle(events, state, late = false) {
    if (!events?.length || !live()) return;
    at(state);
    const types = new Set(events.map(e => e.type));
    q.batch = { evolve: types.has('evolve') ? events.find(e => e.type === 'evolve').level >= 3 ? 3 : 2 : 0, bell: types.has('lastBell'), told: types.has('bossTell'), called: types.has('callEarly'), ending: types.has('chapterClear') || types.has('lost') || (late && OVER.has(state.phase)),
      hero: new Set(events.filter(e => e.type === 'kill' && ['hero', 'ult', 'log', 'honey'].includes(e.by)).map(e => e.id)), hits: {}, falls: 0, enters: 0, burst: false };
    for (const e of events) if (Object.hasOwn(V5_CUES, e.type)) V5_CUES[e.type](q, e, state);
    const { hits } = q.batch;
    if (hits.crit) q.cue('crit', hits.crit, 2);
    if (hits.armor) q.cue('armor', hits.armor, 1);
    if (hits.hit) q.cue('hit', hits.hit, 0);
  }
  function update(state) {
    at(state);
    const now = clock(), t = state.t ?? 0;
    // 되돌아간 판(다시): 끝난 판의 짐이 남지 않는다.
    if (finished && !OVER.has(state.phase)) { q.reset(); at(state); }
    if (state.bellUsed && !rung) rung = true;
    score.settle();
    if (now >= nextLook) {
      nextLook = now + 0.2;
      const look = lookOf(state, rung);
      look.danger = Math.round(look.danger * 10) / 10;
      const id = Object.values(look).join();
      if (id !== lookKey) { lookKey = id; score.set(look); }
    }
    const moving = t > simT, over = OVER.has(state.phase);
    simT = t;
    if (!sound() || !live()) return;
    if (over) beam.stop(); else beam.update(state.towers ?? []);
    if (!moving || over) return;
    for (let i = 0; i < timers.length;) if (t >= timers[i].t) timers.splice(i, 1)[0].fn(); else i++;
    // 굴에 가장 가까운 도둑 하나만 똑딱인다. 20m에서 초에 셋, 굴 앞에서 일곱.
    let near = null, left = Infinity;
    q.left.clear();
    for (const e of state.enemies ?? []) if (e.home && e.hp > 0) { const d = leftHome(state, e); q.left.set(e.id, d); if (d < left) { left = d; near = e; } }
    if (left <= TICK_FROM && now >= nextTick) {
      const close = 1 - left / TICK_FROM;
      nextTick = now + 1 / (3 + 4 * close);
      q.cue('tick', near, 6, { n: ticks++, near: close, size: near.sack > 1 ? 1 : 0.55 });
    }
    // 종이 울린 뒤의 심장: 1.5초에 한 번, 곳간 10 아래면 1초.
    const hp = state.barn?.hp ?? 100;
    if (rung && hp > 0 && hp < 30 && now >= nextHeart) { nextHeart = now + (hp < 10 ? 1 : 1.5); q.cue('heart', null, 6); }
    // 구르는 동안 이어지는 소리. 놈의 자리에서 난다.
    if (state.set?.state === 'rolling' && now >= nextRoll) { nextRoll = now + 0.38; q.cue(state.set.kind === 'rock' ? 'rockRoll' : 'pileRoll', state.set.roll ?? state.set, 7, { n: rolls++ }); }
  }
  // 멈춤, 소리 끔: 울리던 것과 기다리던 것을 버린다. 웨이브 시계에 걸린 북은 남는다.
  function quiet() { gates.clear(); recent.length = 0; hushed = { from: 0, to: 0, below: 0 }; busy = 0; }
  const ui = name => { if (UI_CUES[name]) q.cue(UI_CUES[name], null, 5); };
  return { handle, update, quiet, ui, run: score.run, score, cue: q.cue };
}
