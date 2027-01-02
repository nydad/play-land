import { clamp, createBeam, createSynth } from './synth.js';
import { effects } from './effects.js';
import { WILD_LIMITS, wildHeard, wildLoops } from './wild/index.js';
import { createScore } from './music.js';
import { campaignOf, rulesOf } from '../data/campaigns.js';
import { feverCues, jackpotCue, multiShows } from '../view/reward-cues.js';
import { ENDLESS_MAP } from '../data/endless-forest.js';
import { builtZoneAt } from '../data/forest-year.js';
import { TOWER_ORDER } from '../data/towers.js';
import { DANGER, biteSize, spentSoon } from '../view/danger.js';
import { v6Of } from '../data/v6/index.js';
import { cardCode } from '../data/v6/combine.js';

// 3.4.0: where each burrow site of the endless forest is (a forest change sounds from its new mouth).
const FOREST_MOUTHS = new Map(ENDLESS_MAP.burrows.map(b => [b.pathId, b]));
// The phases a full panel covers the field in (view/forest.js waits them out too).
const BEHIND = new Set(['perk', 'chapterIntro', 'chapterClear']);

// [maximum starts, rolling window in seconds]. Simultaneous copies share an
// attack. Their gain rises at most 26%, even if an entire swarm is struck.
const LIMITS = {
  hit: [3, 0.06], popRun: [2, 0.25], pop: [4, 0.08], bigPop: [2, 0.12], sling: [3, 0.1],
  rapid: [1, 0.13], boomerang: [2, 0.2], sniper: [2, 0.10], bee: [2, 0.14], hornet: [2, 0.16],
  armor: [2, 0.10], crit: [1, 0.16], multiKill: [1, 0.45], spike: [1, 0.09], coin: [3, 0.11],
  pay: [1, 0.072], auto: [1, 0.28], gold: [2, 0.19], seeds: [1, 0.23],
  rustle: [1, 0.35], hop: [2, 0.2], musk: [1, 0.4], flutter: [1, 0.2], heal: [1, 0.8], drip: [1, 0.32], crackle: [1, 0.5], freeze: [1, 0.18],
  lightning: [2, 0.12], splash: [1, 0.13], roar: [1, 0.75], grr: [1, 0.5], slam: [1, 0.38],
  falling: [1, 0.15], alarm: [1, 5.8], shell: [1, 0.20], land: [1, 0.14], sting: [1, 1.5], champion: [1, 0.6],
  goldDrop: [1, 1.5],
  // v2.1 leaf trap: a carpet row may pop several traps a tick; a whole mole column peeks on one beat.
  trapPop: [3, 0.1], trapLay: [2, 0.12], flipOver: [1, 0.2], peek: [1, 0.3],
  // 3.1.5 an awakened tower's ability: one bright chime per cue, at most two a tick and rarely louder than a hit.
  awaken: [2, 0.2], awakenCue: [1, 0.35],
  // A leaking column is one clear alarm per beat, not a machine gun; rush sniffs are sparse.
  leak: [1, 0.22], rush: [1, 0.7], honey: [1, 0.3], honeyReady: [1, 1], evolve: [1, 1],
  // 3.4.0 the dandelion: at most three puffs at once in a dense wave (as the rapid sling is capped), their bursts and the birds coming down;
  // the scarecrow: its rattles, its fall (one each 0.3 s, on the boss warnings' priority lane so it is heard over the fight), its getting up.
  puff: [3, 0.12], puffBurst: [2, 0.12], fluffBurst: [2, 0.12], grounded: [2, 0.2], unground: [2, 0.2], seedShower: [1, 0.3],
  rattle: [2, 0.15], decoyRattle: [2, 0.15], chimeRattle: [1, 0.2], fall: [1, 0.3], standUp: [1, 0.25], ringWake: [1, 0.3], bellCheer: [1, 0.3],
  // 3.5.0 the guests (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): six worm pops and four frog croaks a second, one deer bleat a second, the
  // badgers' scratching two at a time (update()), a snowball's crunch or hiss and a badger breaking out.
  wormPop: [6, 1], croak: [4, 1], bleat: [1, 1], scratch: [2, 0.5], crunch: [2, 0.2], hiss: [2, 0.3], breach: [1, 0.4],
  // 3.6.0 손맛 한 방: the thrown log's burst, one a landing.
  logBurst: [1, 0.3],
  // 3.6.0 겨울 황금 두꺼비: a slick toad's '개굴' as it leaps from the leader, and the catch (one at a time).
  ribbit: [2, 0.3], toadCatch: [1, 0.5],
  // 3.8.0 봄숲 아기 다람쥐: its one call.
  squirrel: [1, 1],
  // 6.0.0 the hordes: a rumble a beat, the steps of a sweep's scale; the alarm of a crowd at the door keeps its own beat (update()).
  hordeRumble: [1, 0.6], hordeStart: [1, 0.5], sweepStep: [2, 0.09], sweepTier: [1, 0.25], sweptClean: [1, 1], awakening: [1, 0.5],
  // 6.0.0 휘청!: a leader's broken quarter, and a leader hitting the ground.
  bossStagger: [1, 0.4], bossThud: [1, 0.4],
  barnNear: [1, 1], barnBite: [1, 0.4], card: [2, 0.3], cardThump: [1, 0.25], cardKick: [1, 0.4],
  // docs/V6.md section 12: a block a worker.
  // dust
  dustRun: [1, 0.3], dustOpen: [3, 0.4], massStep: [1, 0.5],
  // hands
  holdOn: [1, 0.1], topple: [1, 0.4], bowledOver: [1, 0.5], potBig: [1, 0.4], gnaw: [1, 0.21], doorStart: [1, 0.6], doorSaved: [1, 0.5],
  // combine
  giftOpen: [1, 1], combine: [1, 0.6], cardLink: [1, 0.5], cardBig: [2, 0.4],
  // feel
  lastThud: [1, 0.5], acornRain: [1, 0.5], lastSigh: [1, 0.5], dare: [1, 0.3],
  // late
  finaleCall: [1, 1], finaleRoll: [1, 1], finaleEnd: [1, 1],
  // wild
  ...WILD_LIMITS,
};
// 6.0.0 the sweep heard: a step of the scale every STEP falls once SWEEP.from fell within SWEEP.window s (view/crowd.js counts the same way).
const SWEEP = { window: 1.5, from: 8, step: 6, endless: 16 };
const CARD_VOICES = { birdFall: 'cardThump', bigFall: 'cardThump', threeHits: 'cardThump', bowling: 'cardThump', barnKick: 'cardKick', angryBarn: 'cardThump' };
// A big moment asks the everyday sounds to step back: [their share, seconds].
const SPEAK = { dustOpen: [0.45, 0.35], sweepTier: [0.4, 0.5], sweptClean: [0.3, 0.9], topple: [0.35, 0.7], bowledOver: [0.35, 0.6], potBig: [0.45, 0.5], awakening: [0.3, 0.9],
  combine: [0.25, 1.5], bossStagger: [0.3, 0.8], sting: [0.35, 0.9], bossDefeat: [0.25, 1], finaleCall: [0.3, 1], finaleRoll: [0.3, 1.6], bossThud: [0.2, 0.7], barnBite: [0.3, 0.8], lost: [0.1, 2.4], leak: [0.45, 0.5], doorStart: [0.45, 0.45], gnaw: [0.6, 0.24] };
// 3.5.0 오소리: one scratch every DIG_BEAT s of sim time from each digging badger, at most DIG_VOICES of them.
const DIG_BEAT = 0.6, DIG_VOICES = 2;
const DEFAULT_LIMIT = [2, 0.12];
// Whether a crate opened in this batch paid a fever (sim/economy.js openCrate: its 'fever' event comes before the crateRoll). Plain loops.
function slotFever(events) {
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (e.type !== 'crateRoll') continue;
    for (let j = 0; j < e.prizes.length; j++) if (e.prizes[j].kind === 'fever') return true;
  }
  return false;
}
// What the slot machine and the star roulette tell the UI to sound (main.js onCrateResult).
// 3.6.0 진짜 보급 슬롯: a reel's stop (reelStop), a 777's seven locking (reelLock) and the slot's 777 (slotJackpot, which takes the star jackpot's lane).
const REWARDS = ['shower', 'ult', 'fever', 'xp', 'rain', 'starSpin', 'starUp', 'starJackpot', 'reelStop', 'reelLock', 'slotJackpot'].map(name => 'reward-' + name);
const MELODIC = new Set([
  'gold', 'coin', 'pay', 'upgrade', 'sell', 'level', 'pick', 'ready', 'toad', 'toadCatch',
  'horn', 'rally', 'waveClear', 'call', 'alarm', 'bossDefeat', 'sting', 'chapterClear', 'victory', 'lost', 'chapter', 'combo',
  'holdOn', 'combine', 'giftOpen', 'cardLink', 'cardBig', 'card', 'cardKick', 'dare', 'hordeStart', 'dustOpen', 'sweepStep', 'sweepTier', 'sweptClean', 'finaleCall', 'finaleRoll', 'finaleEnd', 'topple', 'potBig', 'doorSaved', 'awakening', 'goldDrop', 'jackpot', 'luckyStar', 'feverStart', 'feverChime', ...REWARDS, 'evolve', 'leak', 'honeyReady',
]);
const UI = new Set(['click', 'open', 'close', 'error', ...REWARDS]);
const SHOTS = {
  sniper: 'sniper', rapid: 'rapid', chestnut: 'cannon', mortar: 'mortar', spike: 'spike', jet: 'jet',
  bee: 'bee', hornet: 'hornet', ultCone: 'falling',
  // 3.2.3 the hero's acorn boomerangs, one sound for the three looks.
  boomerang: 'boomerang', boomerang2: 'boomerang', boomerang3: 'boomerang',
  // 3.4.0 the dandelion's puffs (every level and branch): a breathy "fff" (effects.puff).
  puff: 'puff', fluff: 'puff', seednet: 'puff',
};
// 3.4.0 the scarecrow's rattle by its pulse kind. play() has no guard, so every pulse kind needs a name here or in effects.
const PULSES = { fountain: 'splash', scarecrow: 'rattle', decoy: 'decoyRattle', chime: 'chimeRattle' };
// 3.4.0 the puff kinds whose 'explode' is a seed burst, not a blast, and its voice.
const PUFF_BURSTS = { puff: 'puffBurst', fluff: 'fluffBurst', seednet: 'puffBurst' };
// 3.4.0 awakening cues with a voice of their own (every other ability plays 'awaken').
const ABILITY_VOICES = { seedShower: 'seedShower', bellCheer: 'bellCheer' };
const BOSS = {
  roar: 'roar', charge: 'charge', burrow: 'burrow', surface: 'surface', dig: 'burrow',
  swoop: 'swoop', summon: 'summon', shell: 'shell', takeoff: 'swoop', slam: 'slam', enrage: 'roar',
  // 3.1.7 the late leaders: the ant king's acid and call, the fox's crouch, leap and freeze and its look-alikes, the owl's dark and night hunt,
  // the hedgehog king's curl, thorns and thorn rain.
  acid: 'drip', call: 'summon', crouch: 'rustle', blink: 'swoop', freeze: 'freeze', clone: 'summon', dark: 'owl', hunt: 'swoop',
  curl: 'charge', thorns: 'slam', rain: 'roar',
  // 3.2.0 마지막 질주: the shout as the leader braces and the charge as it sets off.
  brace: 'roar', sprint: 'charge',
  // 3.8.0 봄숲: the 수달 대장's failed dive (wet).
  splash: 'plunge',
  // 3.9.0 꽃밭: the 꽃사마귀 여왕's stop, the petals where it will land, its leap and its hold in honey.
  stop: 'slam', petals: 'rustle', leap: 'swoop', stuck: 'drip',
  // 4.0.0 풍차 언덕: the 큰뿔 사슴's charge, its fall ('콰당'), its slip in honey; the 봄곰's howl.
  horns: 'charge', down: 'slam', slip: 'drip', howl: 'roar',
};
const STATUS = {
  frozen: 'freeze', stun: 'dizzy', wet: 'drip', revealed: 'peek', rolling: 'rustle', bare: 'flipOver',
  shellBreak: 'shell', enrage: 'roar', burrow: 'burrow', surface: 'surface', fly: 'owl', land: 'hop',
  // 3.5.0 a 고라니 held (winded): its bleat.
  winded: 'bleat',
  // 3.8.0 the 수달 대장 going under and coming up.
  dive: 'dive',
  // 4.0.0 풍차 언덕: a 거북 drawing into its shell.
  shell: 'shell',
};
const REST = new Set(['perk', 'chapterIntro', 'chapterClear', 'victory', 'lost']);
const EMPTY = [];
const SWARM_SOUNDS = ['hit','armor','crit','rustle'];

function musicMode(state) {
  // 3.8.0: the campaign's last stage (rulesOf: 1부 20, 2부 16; a 2부 clear that waits is not a finale).
  if (state.phase === 'victory' || (state.chapter === rulesOf(state).final && state.phase === 'chapterClear')) return 'finale';
  if (REST.has(state.phase)) return 'calm';
  if (state.bosses?.length) return 'boss';
  return state.phase === 'wave' || state.wave?.running?.length ? 'wave' : 'calm';
}

export function createAudio() {
  let synth, score, beam, doc;
  let sound = true;
  let music = true;
  // 3.7.0: zone, the built zone of the endless wave being played (music.js paletteOf), or null.
  // 3.8.0 봄숲: spring, a 2부 run (its acts have palettes of their own: music.js paletteOf).
  let mode = 'calm', chapter = 1, zone = null, spring = false;
  let fever = false;
  // 3.4.0: the new burrow's 'surface' a beat after the old one's 'burrow' ({ at: audio clock, mouth }), or null.
  let surfaceAt = null, forestCue = null;
  let hasState = false;
  let nextAlarm = -Infinity;
  let previousSimTime = -Infinity;
  let heroX = 0;
  let heroZ = 0;
  const gates = new Map();
  const airborne = new Set();
  // v2.1: per trap tower, its last pop (sim time) and the step of its run of pops.
  const pops = new Map();
  // 3.4.0 the scarecrows lying down (ids), to hear one get up (straw back to 0: by itself, the hero or the horn); the puff bursts so far
  // (their bells walk the scale).
  const fallen = new Set();
  let bursts = 0, digBeat = -1;
  // 6.0.0 the falls of the running sweep ([time, count] rows in a ring), the steps it has sounded, the horde warnings still counting, the next
  // beat of the alarm at the barn's door.
  const falls = [], warns = [];
  let six = false;  // 6.0.0 a new run: its big moments have room (SPEAK), an older run and the endless forest keep 4.0.0's mix
  let thin = 1;     // 6.0.0 how much longer the everyday sounds' windows are on a crowded field (update())
  let chordAt = -9; // when the last sweep's chord began: the clean sweep's call waits for it
  let hushed = 0;   // the audio clock until which a horde's hush holds the bed down
  let swept = 0, sweepSteps = 0, nextNear = -Infinity, cardCues = 0;
  function sweepHeard(n, state) {
    const t = state.t ?? 0;
    while (falls.length && (t - falls[0][0] > SWEEP.window || falls[0][0] > t)) swept -= falls.shift()[1];
    if (!falls.length) { swept = 0; sweepSteps = 0; }
    if (!n) return false;
    falls.push([t, n]);
    swept += n;
    const from = state.mode === 'endless' ? SWEEP.endless : SWEEP.from;
    if (swept < from) { sweepSteps = 0; return false; }
    const step = 1 + Math.floor((swept - from) / SWEEP.step);
    if (step > sweepSteps) { sweepSteps = step; play('sweepStep', null, 4, step - 1); }
    return true;
  }
  const batchSounds = { hit: 0, armor: 0, crit: 0, rustle: 0 };
  const sizes = new Map();
  const live = () => synth?.ctx.state === 'running' && !doc?.hidden;

  let rumble=null;
  function logRumble(log) {
    if (!log || !sound || !live()) {
      rumble?.stop(); rumble=null; return;
    }
    if (rumble && synth.ctx.currentTime<rumble.until) return;
    const chunk=.36;
    const voice=synth.effect(log.x-heroX,0.85,5,false,s=>effects.logRoll(s,chunk));
    rumble={stop:voice.stop,until:synth.ctx.currentTime+chunk};
  }
  function quiet() {
    logRumble(null);
    if (!synth) return;
    beam.stop(true);
    synth.clear('sfx');
    gates.clear();
    airborne.clear();
    pops.clear();
    fallen.clear();
  }
  function syncClock() {
    score.run(Boolean(live() && music && hasState));
  }
  function power() {
    const { ctx } = synth;
    if (ctx.state === 'closed') return;
    const sleep = doc?.hidden || (!sound && !music);
    if (sleep) {
      quiet();
      score.run(false);
    }
    // Issue the latest request even if the previous suspend/resume is pending.
    // Mobile autoplay policy can reject a resume until the next user gesture.
    try {
      const pending = sleep ? ctx.suspend() : ctx.resume();
      syncClock();
      return pending?.then(syncClock, () => {});
    } catch {
      syncClock();
    }
  }
  function unlock() {
    if (!synth) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      let ctx;
      try { ctx = new AC(); } catch { return; }
      synth = createSynth(ctx);
      score = createScore(synth);
      beam = createBeam(synth);
      synth.sfx.gain.value = sound ? 1 : 0;
      synth.music.gain.value = music ? 0.62 : 0;
      score.setMode(mode, fever, chapter, zone, spring);
      doc = globalThis.document;
      doc?.addEventListener('visibilitychange', power);
      ctx.addEventListener('statechange', syncClock);
    }
    return power();
  }
  function setSettings(settings = {}) {
    const oldSound = sound;
    const oldMusic = music;
    if (typeof settings.sound === 'boolean') sound = settings.sound;
    if (typeof settings.music === 'boolean') music = settings.music;
    if (!synth || (sound === oldSound && music === oldMusic)) return;
    const t = synth.ctx.currentTime;
    synth.sfx.gain.setTargetAtTime(sound ? 1 : 0, t, 0.014);
    synth.music.gain.setTargetAtTime(music ? 0.62 : 0, t, 0.04);
    if (!sound && oldSound) quiet();
    if (!music && oldMusic) score.run(false);
    power();
  }

  // Priority 0/1 is for surface details, 2/3 for weapons and pickups, 4/5
  // for decisions and warnings, and 6+ for boss and result phrases.
  function play(name, event, priority = 2, arg) {
    const now = synth.ctx.currentTime;
    let gate = gates.get(name);
    if (!gate) {
      gate = { starts: [], boost: null };
      gates.set(name, gate);
    }
    const [limit, window] = LIMITS[name] || DEFAULT_LIMIT;
    const span = priority < 4 ? window * thin : window;
    while (gate.starts.length && gate.starts[0] <= now - span) gate.starts.shift();
    if (gate.starts.length >= limit || now - (gate.starts.at(-1) ?? -Infinity) < 0.009) {
      gate.boost?.();
      return;
    }
    gate.starts.push(now);
    const dx = (event?.x ?? heroX) - heroX;
    const dz = (event?.z ?? heroZ) - heroZ;
    const distance = Math.hypot(dx, dz);
    const volume = 1 - (priority >= 5 ? 0.24 : 0.64) * clamp((distance - 4) / 30, 0, 1);
    const speak = SPEAK[name];
    if (speak && six && !(now < hushed)) synth.bed(speak[0], speak[1]);
    gate.boost = synth.effect(dx, volume, priority, MELODIC.has(name), s => effects[name](s, arg));
  }
  function ui(name) {
    if (UI.has(name) && live() && sound) play(name, null, name==='reward-starJackpot' || name==='reward-slotJackpot' ? 9 : 5);
  }
  function swarmSound(name, event, priority, arg) {
    if (batchSounds[name]++ === 0) play(name, event, priority, arg);
  }
  function alarm(state) {
    play('alarm', null, 5);
    nextAlarm = (state.t ?? 0) + 6.4;
  }
  function defeat(e, ending, combo) {
    if (e.boss) return play(ending ? 'bigBlast' : 'bossDefeat', e, 7);
    // v3.1.7 a frost fox's look-alike pops like a small animal.
    if (e.decoy) return play('pop', e, 2, 900);
    const key = e.elite ? e.enemy + '/elite' : e.enemy;
    const size = sizes.get(key) ?? (
      e.elite ? 1.25 : ['beetle', 'toad', 'snail'].includes(e.enemy) ? 0.96 : e.enemy === 'ant' ? 0.3 : 0.55
    );
    const pitch = (620 / (size + 0.43)) * 2 ** ((Math.random()*2-1)/12 + Math.min(combo,12)/24);
    play(e.elite || size >= 0.85 ? 'bigPop' : 'pop', e, e.elite ? 4 : 2, pitch);
  }
  // late: a batch the view held back and plays now (3.6.0: what a thrown log made while in the air, at its landing, view/hand-feel.js); the stage
  // may have ended meanwhile, which only the state still says.
  function handle(events, state, late = false) {
    if (!events?.length) return;
    const feverStarts = feverCues(events, state);
    if (!live()) { pops.clear(); return; }
    for (const name of SWARM_SOUNDS) batchSounds[name] = 0;
    six = !!state.run?.v6;
    heroX = state.hero?.x ?? 0;
    heroZ = state.hero?.z ?? 0;
    // A chapter-ending hit can close the wave, chapter and story in one drain.
    // Give the longest cadence the downbeat instead of playing three at once.
    const ending = events.some(e => e.type === 'victory' || e.type === 'chapterClear' || e.type === 'lost') ||
      (late && (state.phase === 'victory' || state.phase === 'chapterClear' || state.phase === 'lost'));
    const victory = ending && events.some(e => e.type === 'victory');
    // 3.6.0 손맛 한 방: the throw ('logRoll' with `from`) whooshes at once; the view holds its burst ('ult') and everything the log made until it lands
    // (view/hand-feel.js) and hands them here then (main.js), so the boom comes as the log is seen to land, on the view's clock whatever slows it.
    // The burst's hits (by 'ult', after their 'ult') are the boom, not thuds of their own.
    let burst = false, felled = 0;
    let tier = 0;
    for (const e of events) if (e.type === 'kill' && !e.boss && !e.decoy && !e.caught) felled++; else if (e.type === 'sweep') tier = Math.max(tier, e.tier);
    const sweeping = sound && !ending && sweepHeard(felled, state);
    if (sound && felled >= 8 && state.run?.v6) play('popRun', null, 4, felled);
    for (const e of events) {
      if (music && (e.type === 'ult' || e.type === 'chapterClear' ||
          (e.type === 'spawn' && e.boss) ||
          (e.type === 'bossAbility' && (e.ability === 'roar' || e.ability === 'enrage')))) score.duck();
      // dust: the music holds its breath in the seconds before a horde.
      if (e.type === 'hordeWarn' && e.in > 1 && state.run?.v6) { if (music) score.duck(0.5, e.in); synth.bed(0.5, e.in, 0.3); }
      if (e.type === 'hordeStart' && e.dust) { if (music) score.duck(0.4, 12); synth.bed(0.45, 12, 0.3); hushed = synth.ctx.currentTime + 12; }
      if (e.type === 'dustOpen' && hushed > synth.ctx.currentTime) { hushed = 0; if (music) score.duck(1, 0); }
      if (!sound) continue;
      if (state.run?.v6) wildHeard(e, play, state);   // wild
      switch (e.type) {
        case 'reset':
          quiet();
          hushed = 0; synth.bed(1, 0);
          for (const name of SWARM_SOUNDS) batchSounds[name] = 0;
          // Drop the old run's music tails; syncClock restarts the score from the restored state.
          score.run(false);
          syncClock();
          nextAlarm = -Infinity;
          break;
        case 'reject': if (e.cmd !== 'holdSell') play('error', null, 4); break;
        case 'bossLeak':
          // 6.0.0 the barn's own cry, by how much it lost.
          play('barnBite', null, 7, biteSize(e.bite ?? 0));
          if (!six || biteSize(e.bite ?? 0)) play('roar', e, 6);
          break;
        case 'chapterStart':
          airborne.clear();
          pops.clear();
          nextAlarm = -Infinity;
          play('chapter', null, 6);
          break;
        case 'phase':
          // Other transitions have dedicated events and musical layers.
          if (e.phase === 'build') play('open', null, 3);
          break;
        case 'forestShift':
          // 3.4.0 the forest changes; it sounds as the view plays it, once no panel covers the field (update()).
          forestCue = e;
          break;
        case 'waveStart': play('horn', null, 5); break;
        case 'waveSpawned': if (state.wave?.canCall) play('auto', null, 2); break;
        case 'waveClear': if (!ending) play('waveClear', null, 5); break;
        case 'callEarly': play('call', null, 5); break;
        case 'spawn': {
          const key = e.elite ? e.enemy + '/elite' : e.enemy;
          if (!sizes.has(key)) {
            const size = state.enemies?.find(enemy => enemy.id === e.id)?.size;
            if (size > 0) sizes.set(key, size);
          }
          play(e.boss ? 'roar' : e.enemy === 'bat' ? 'flutter' : 'rustle', e, e.boss ? 6 : 0);
          // 3.3.0 a leader's entrance has its own sting over the roar; a crowned champion's, a bell pair.
          if (e.boss && !e.decoy) play('sting', e, 6, e.enemy);
          else if (e.elite) play('champion', e, 3);
          break;
        }
        case 'newEnemy': play('open', null, 3); break;
        case 'musk': play('musk', e, 3); break;
        case 'shot': {
          let name = SHOTS[e.kind];
          if (e.kind === 'pinecone') {
            const tower = e.owner !== 'hero' && state.towers?.find(t => t.id === e.owner);
            name = tower?.branchId === 'rapid' ? 'rapid' : 'sling';
          }
          if (name) play(name, e, 2);
          break;
        }
        case 'hit':
          if (burst && e.by === 'ult') break;
          swarmSound(e.crit ? 'crit' : e.blocked ? 'armor' : 'hit', e, e.crit ? 3 : 1, e.big);
          break;
        // 3.2.0: the ember's tick (damage type blast) is a soft crackle, not the venom's drip; at most two a second whatever the board.
        case 'dot': play(e.dtype === 'blast' || e.dtype === 'fire' ? 'crackle' : 'drip', e, 0); break;
        case 'heal': play('heal', e, 0); break;
        case 'status': {
          // 3.4.0 홀씨 그물: a bird glued down, and taking off again.
          if (e.status === 'grounded') { play(e.on ? 'grounded' : 'unground', e, 1); break; }
          // 3.6.0 a slick toad leaps from the leader with a soft two-note '개굴' (its landing is the hare's hop).
          if (e.toad === true && e.status === 'leap') { play('ribbit', e, 2); break; }
          if (!e.on || !STATUS[e.status]) break;
          // Moles bob up and down on one beat: a squeak, not the mole king's rumble.
          const dig = (e.status === 'burrow' || e.status === 'surface') && !state.bosses?.some(b => b.id === e.id);
          play(dig ? 'peek' : e.status === 'enrage' && !state.bosses?.some(b => b.id === e.id) ? 'grr' : STATUS[e.status], e, 1);
          break;
        }
        case 'trapLay': play('trapLay', e, 1); break;
        // 3.5.0 the guests: the 지렁이's split (an elite's litter stays silent), the 쇠똥구리's snowball, the 오소리 setting to dig and breaking out,
        // the 청개구리 taking a colour.
        case 'split': if (e.worm) play('wormPop', e, 2); break;
        case 'ballBreak': play('crunch', e, 3); break;
        case 'ballMelt': play('hiss', e, 2); break;
        case 'digStart': play('scratch', e, 2); break;
        case 'breach': play('breach', e, 5); break;
        case 'tint': play('croak', state.enemies?.find(enemy => enemy.id === e.id), 2, TOWER_ORDER.indexOf(e.family)); break;
        case 'ability':
          // (6.0.0: an awakened tower's own stroke is heard: once in a while and plainly, not ten whispers a second.)
          if (six && !ABILITY_VOICES[e.id]) { play('awakenCue', e, 4, e.id === 'bolt' || e.id === 'tsunami' ? 1 : 0); break; }
          play(ABILITY_VOICES[e.id] ?? 'awaken', e, 1, ABILITY_VOICES[e.id] ? bursts++ : e.id === 'bolt' || e.id === 'tsunami' ? 1 : 0);
          // 3.4.0 짚 분신: the second straw figure falls in the scarecrow's place.
          if (e.id === 'strawTwin') play('fall', e, 6);
          break;
        case 'trapPop': {
          // Pops of one tower within 0.3 s climb in pitch, so a carpet row sounds 퐁퐁퐁.
          const last = pops.get(e.towerId), t = state.t ?? 0;
          const step = last && t - last.t <= 0.3 ? Math.min(3, last.step + 1) : 0;
          pops.set(e.towerId, { t, step });
          play('trapPop', e, 2, step);
          break;
        }
        case 'explode': {
          if (e.kind === 'bossSlam') { play('slam', e, 6); break; }
          if (PUFF_BURSTS[e.kind]) { play(PUFF_BURSTS[e.kind], e, 2, bursts++); break; }
          const big = e.kind === 'mortar' || e.r >= 2.5 || e.power >= 0.82;
          const small = e.kind === 'spike' || (e.r <= 1.25 && e.power < 0.5);
          play(small ? 'smallBlast' : big ? 'bigBlast' : 'mediumBlast', e, e.kind === 'ult' ? 5 : 3);
          break;
        }
        case 'chain': {
          const p = e.points?.[0];
          play(e.kind === 'coil' ? 'coil' : e.kind === 'storm' ? 'storm' : 'lightning',
            p && { x: p[0], z: p[2] }, 3);
          break;
        }
        case 'pulse': play(PULSES[e.kind] ?? e.kind, e, 2, e.towerId ?? 0); break;
        // 3.4.0 a scarecrow took a leader's stop and falls (the boss warnings' lane: heard over the fight).
        case 'decoy':
          fallen.add(e.tower);
          play('fall', e, 6);
          break;
        case 'knock': swarmSound('rustle', e, 0); break;
        // 3.6.0 a toad the leader caught sounds its catch (toadCatch), not a fall.
        case 'kill': if (!e.caught) defeat(e, ending, state.stats?.combo ?? 0); break;
        case 'toadCatch': play('toadCatch', e, 6, e.king ? 1 : 0); break;
        case 'eventStart': play('squirrel', e, 3); break;
        // 3.6.0 a mega jackpot always chimes (reward-cues.js jackpotCue).
        case 'jackpot':
          if (jackpotCue(state, e)) play('jackpot', e, 6, e.tier);
          else play('goldDrop', e, 3);
          break;
        case 'fever': {
          // 3.6.0 review: a fever a crate pays is told by the slot when its reels land (reward-fever, or the 777's reward-slotJackpot); its own cue
          // here, at the opening, gave the prize away before the reels stopped.
          const cue = slotFever(events) ? null : feverStarts.get(e);
          if (cue === 'first') play('feverStart', null, 6);
          if (cue === 'repeat') play('feverChime', null, 3);
          break;
        }
        case 'luckyUpgrade': play('luckyStar', null, 6); break;
        // 3.6.0 the common pops are quieter: the chime goes with the ×N pill (reward-cues.js multiShows), not with every sweep of four.
        case 'multiKill': if (!sweeping && multiShows(state, e.count)) play('multiKill', e, 4); break;
        // 6.0.0 the horde (docs/V6.md section 4), a tower waking, the rule cards.
        case 'hordeWarn':
          // (Two masses that leave together are one rumble, as they are one warning.)
          if (!warns.some(w => Math.abs(w.at - (state.t ?? 0) - e.in) <= 2)) warns.push({ at: (state.t ?? 0) + e.in, n: 0, next: state.t ?? 0, x: state.barn?.x, z: state.barn?.z });
          break;
        case 'hordeStart': play('hordeStart', e, 6); break;
        case 'sweep': if (e.tier === tier) { chordAt = synth.ctx.currentTime; play('sweepTier', null, 6, e.tier); } break;
        case 'hordeSwept': if (e.clean && e.count >= 20 && !ending) play('sweptClean', null, 6, tier || synth.ctx.currentTime - chordAt < 0.4 ? 0.45 : 0); break;
        case 'bossStagger': play('bossStagger', null, 7, e.n ?? 1); break;
        case 'bossThud': play('bossThud', null, 6); break;
        case 'awakening': if (!e.form) play('awakening', null, 7, e.tier); break;
        // dust
        case 'dustOpen': play('dustOpen', e, 5, Math.min(3, e.k ?? 0)); break;
        // hands
        case 'holdStart': play('holdOn', e, 5, 0); break;
        case 'holdBeat': play('holdOn', e, 5, spentSoon(v6Of(state).hands.hold, e.left, e.n) ? -1 : e.n); break;
        case 'holdEnd': if (e.n) play(e.over ? 'bowledOver' : 'topple', e, 6, e.over ? e.late ?? 0 : Math.max(e.late ?? 0, Math.min(1, e.n / 80))); break;
        case 'doorStart': play('doorStart', e, 5); break;
        case 'doorSaved': if (e.boss || e.points >= 3) play('doorSaved', e, 5); break;
        // combine
        case 'sweepGift': case 'sweepPay': play('giftOpen', null, 6); break;
        case 'formMade': play('combine', null, 7, Math.min(0.35, 0.012 * Math.hypot((e.x ?? heroX) - heroX, (e.z ?? heroZ) - heroZ))); break;
        case 'cardLink': play('cardLink', e, 4); break;
        // feel: the beat after a stage's last animal (view/beats.js draws it), a wave dared early, a tower bought.
        case 'stageEnd': if (music && e.how !== 'plain') score.duck(); if (e.how === 'felled') { play('lastThud', e, 7); play('acornRain', null, 6); } else if (e.how === 'walked') play('lastSigh', null, 6); break;
        case 'callPrize': play('dare', null, 5); break;
        // (combine: a card in its big form has its own two notes, a pair a card.)
        case 'cardEffect': if (e.form) { play('cardBig', e, 3, cardCode(e.card)); break; } play(CARD_VOICES[e.card] ?? 'card', e, 2, cardCues++); break;
        case 'transform': play('transform', e, 3); break;
        case 'leak': play('leak', null, 6, six ? clamp((state.barn?.hp ?? 100) / (state.barn?.maxHp || 100), 0, 1) : 1); break;
        case 'tailRun': play('rush', e, 3); break;
        case 'escortCall': play('roar', e, 4); break;
        // late
        case 'finaleCall': play('finaleCall', null, 7); break;
        case 'finaleFall': if (e.n) { if (music) score.duck(); play('finaleRoll', null, 8, e.time); } break;
        case 'finaleEnd': if (e.n >= 8) play('finaleEnd', null, 8, e.n); break;
        case 'rout': if (e.n >= 5) play('topple', e, 6, 1); break;
        case 'rush': play('rush', state.enemies?.find(enemy => enemy.id === e.id), 3); break;
        case 'honey': play('honey', e, 5); if (e.refund) play('potBig', e, 6, e.hits); break;
        case 'rally': play('rally', null, 5); break;
        case 'honeyReady': play('honeyReady', null, 2); break;
        case 'heroEvolve': play('evolve', null, 6); break;
        case 'coinSpawn': play('seeds', e, 0); break;
        case 'coinPick': play(e.golden ? 'gold' : 'coin', e, e.golden ? 4 : 3, e.streak); break;
        case 'coinAuto': play('auto', null, 1); break;
        case 'coinSteal': play('steal', null, 3); break;
        case 'pay': play('pay', null, 3, e.progress); break;
        case 'build': play('build', null, 5); break;
        case 'upgrade': if (e.level<5) play('upgrade', null, 5, e.level); break;
        // v2.2 star upgrade: the level-up chime one step above Lv5, and the roulette's clicks (the UI plays its landing).
        // The reel cues play when each queued spin and landing become visible.
        case 'sell':
          // Sale events carry the plot ID. The tower has already left the state at delivery.
          for (const id of pops.keys()) if (!state.towers.some(t => t.id === id)) pops.delete(id);
          play('sell', null, 5);
          break;
        case 'targetMode': play('click', null, 3); break;
        case 'stun': case 'disable': play('dizzy', null, 4); break;
        // 3.4.0 the chime's ring woke a tower: its bells; the horn standing a scarecrow up is heard from update() (standUp).
        case 'wake':
          if (e.what === 'chime') play('ringWake', null, 4);
          else if (e.what !== 'straw') play('wake', null, 4);
          break;
        case 'bossAbility': if (BOSS[e.ability]) play(BOSS[e.ability], e, 6); break;
        // 3.7.0 the bars: a paid break's acorn rain chinks; one that paid nothing is quiet. The 숲지기 festival's crate falls with a mega jackpot.
        case 'phaseBreak': if (e.pay) play('goldDrop', e, 5); break;
        case 'festival': play('jackpot', null, 6, 'mega'); break;
        case 'levelUp': play('level', null, 6); break;
        case 'perkOffer': play('flip', null, 4); break;
        case 'perkPick': play('pick', null, 5); break;
        case 'ultReady': play('ready', null, 5); break;
        case 'logRoll': if (e.from) play('ult', e, 6); break;
        case 'ult': burst = true; play('logBurst', e, 6); break;
        case 'crateDrop': airborne.add(e.id); play('crateDrop', e, 4); break;
        case 'crateRoll': play('basket', null, 4); break;
        case 'crateOpen':
          if (airborne.delete(e.id)) play('land', null, 3);
          break;
        case 'toad': play('toad', null, 5); break;
        // 3.1.8 the ambush is a rush's warning sound, then the burst's roar; a wanted elite's fall is the jackpot's chime.
        case 'ambushWarn': play('rush', null, 6); break;
        case 'ambush': play('roar', null, 5); break;
        case 'wantedKill': play('jackpot', e, 6, 'gold'); break;
        case 'chapterClear': if (!victory) play(e.leader === 'walked' ? 'waveClear' : 'chapterClear', null, 8); break;   // feel: quiet when he got in
        case 'victory': play('victory', null, 9); break;
        case 'lost': play('lost', null, 8, events.some(o => o.type === 'bossLeak' || o.type === 'leak') ? 0.95 : 0); break;
        case 'barnLow': if (!ending) alarm(state); break;
        case 'combo': if (e.count >= 50) play('combo', null, 4, e.count); break;
      }
    }
    for (const name of SWARM_SOUNDS) {
      if (batchSounds[name] > 1) gates.get(name)?.boost?.(batchSounds[name] - 1);
    }
  }
  // danger: how near the barn the crowd is (view/danger.js, the view's own reading), or nothing.
  function update(state, dt, danger = null) {
    if (!state) return;
    mode = musicMode(state);
    chapter = state.chapter;
    zone = state.mode === 'endless' ? builtZoneAt(state.endless?.current)?.id ?? null : null;
    spring = campaignOf(state) === 'spring';
    fever = state.fever?.t > 0 && !REST.has(state.phase);
    hasState = true;
    if (!synth) { forestCue = null; return; }
    score.setMode(mode, fever, chapter, zone, spring);
    syncClock();
    if (!live() || !sound) { forestCue = null; return; }
    thin = state.run?.v6 ? 1 + 1.5 * clamp(((state.enemies?.length ?? 0) - 40) / 60, 0, 1) : 1;
    if (state.t < previousSimTime) {
      nextAlarm = -Infinity;
      airborne.clear();
      fallen.clear();
      falls.length = warns.length = 0;
      nextNear = -Infinity;
    }
    previousSimTime = state.t;
    // 3.4.0 the forest's change (view/forest.js plays it when no card pick, briefing or stage end covers the field): a move sounds the old
    // burrow caving in ('burrow') and, a beat later (TIMES.erupt), the new one bursting open ('surface'), both from the new mouth; an opening
    // gets the stage's sting ('chapter').
    if (forestCue && !BEHIND.has(state.phase)) {
      const mouth = FOREST_MOUTHS.get(forestCue.opened?.[0]);
      if (forestCue.kind === 'open') play('chapter', null, 6);
      else {
        play('burrow', mouth, 5);
        surfaceAt = { at: synth.ctx.currentTime + 0.55, mouth };
      }
      forestCue = null;
    }
    if (surfaceAt && synth.ctx.currentTime >= surfaceAt.at) {
      play('surface', surfaceAt.mouth, 5);
      surfaceAt = null;
    }
    // 3.4.0 a fallen scarecrow gets up (straw back to 0): the slide whistle up.
    for (const t of state.towers || EMPTY) {
      if (t.type !== 'scarecrow') continue;
      if (t.straw > 0) fallen.add(t.id);
      else if (fallen.delete(t.id)) play('standUp', t, 4);
    }
    // 3.5.0 오소리: the digging badgers scratch on a beat of sim time (none while paused), two at most.
    const beat = Math.floor((state.t ?? 0) / DIG_BEAT);
    if (beat !== digBeat) {
      digBeat = beat;
      let n = 0;
      for (const e of state.enemies || EMPTY) if (e.digging === true && n++ < DIG_VOICES) play('scratch', e, 1);
    }
    if (REST.has(state.phase)) beam.stop();
    else beam.update(state.towers || EMPTY);
    for (const crate of state.crates || EMPTY) {
      if (!crate.landed) airborne.add(crate.id);
      else if (airborne.delete(crate.id)) play('land', crate, 3);
    }
    // docs/V6.md section 12: what goes on and on (none of it in an old run).
    if (state.run?.v6 && !REST.has(state.phase)) {
      let dusty = 0, at = null, gnaw = null, mass = 0, near = null;
      for (const e of state.enemies || EMPTY) {
        if (e.dusty) { dusty++; at ??= e; }
        // (A mass of heavy bodies: a thud a beat, where its first one walks.)
        else if (e.mass && !e.flying && e.type !== 'ant' && e.type !== 'mouse') { mass++; if (!near || e.d > near.d) near = e; }
        if (e.gnaw !== undefined && !(gnaw && gnaw.gnaw <= e.gnaw)) gnaw = e;
      }
      // dust
      if (dusty) play('dustRun', at, 4, Math.min(1, dusty / 60));
      if (mass > 2) play('massStep', near, 3, Math.min(1, mass / 20));
      // hands
      if (gnaw) play('gnaw', gnaw, 4, 1 - gnaw.gnaw);
      // wild
      if (state.wild && dt !== 0) wildLoops(play, state);
    }
    // 6.0.0 the burrow rumbles quicker and quicker until its horde is out.
    for (let i = warns.length - 1; i >= 0; i--) {
      const w = warns[i];
      if (state.t >= w.at || REST.has(state.phase)) { warns.splice(i, 1); continue; }
      if (state.t < w.next) continue;
      play('hordeRumble', null, 5, Math.min(3, w.n));
      w.next = state.t + [1.3, 1.05, 0.8, 0.65][Math.min(3, w.n++)];
    }
    // 6.0.0 an ordinary crowd at the door knocks on the barn: louder the more of them there are.
    if (!danger?.on) nextNear = -Infinity;
    else if (state.t >= nextNear && !REST.has(state.phase)) {
      play('barnNear', null, 5, Math.min(1, danger.bite / 14));
      nextNear = state.t + DANGER.every;
    }
    const hp = state.barn?.hp;
    if (hp > 0 && hp < 30 && !REST.has(state.phase)) {
      if (state.t >= nextAlarm) alarm(state);
    } else if (hp >= 30) nextAlarm = -Infinity;
  }
  return { unlock, handle, update, ui, logRumble, setSettings, hush: quiet };
}
