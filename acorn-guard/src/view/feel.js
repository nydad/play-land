export const FEEL = Object.freeze({
  flash: 0.07,
  squashTime: 0.12,
  bossFlinchTime: 0.18,
  squashY: 0.85,
  squashXZ: 1.1,
  hitOffsetMin: 0.1,
  hitOffsetMax: 0.3,
  hitOffsetRadius: 0.35,
  traumaDecay: 1.6,
  maxShift: 0.6,
  maxRoll: Math.PI / 120,
  maxFrameTrauma: 0.86,
  // Tower splash lands every second or so in big fights: keep it a small, non-stacking kick.
  blastFloor: 0.08,
  explosion: 0.16,
  towerBlastCap: 0.3,
  ultExplosion: 0.36,
  blastFullRadius: 3.2,
  ultImpact: 0.42,
  blastFrameCap: 0.65,
  ultFrameTime: 2.05,
  coneScale: 3.1,
  multiStop: 0.030,
  multiStopGap: 1.2,
  bigCritStop: 0.025,
  levelTime: 0.30,
  levelScale: 0.28,
  bossAbility: 0.55,
  bossHit: 0.18,
  jackpot: 0.24,
  ultimate: 0.86,
  leak: 0.48,
  stopTime: 0.045,
  stopScale: 0.05,
  deathHold: 0.25,
  deathScale: 0.25,
  deathEase: 0.5,
  introTime: 1.2,
  introScale: 0.3,
  tourTime: 3,
  // Threat feedback (§20.5 with D5): a red "!" from 14 m along the route, the red rush glow from the sim flag.
  rushWarn: 14,
  maxWarnings: 28,
  // Honey pool (§20.16 with D11): 4 s, 6 s once evolved; slowed enemies keep their amber tint 1 s after leaving.
  honeyTime: 4,
  honeyEvolvedTime: 6,
  honeyLinger: 1,
  honeyGrow: 0.18,
  // Staggering hero throws (§20.15): dizzy stars for the 1.5 s slow.
  staggerTime: 1.5,
  heroShotWindow: 0.7,
  revealTime: 2.5,
  popTime: 0.105,
  popSize: 1.35,
  tumbleTime: 0.45,
  escapeTime: 0.6,
  leakTime: 1.2,
  jarLiftTime: 0.19,
  leakLandingTime: 0.25,
  leakRunDistance: 7.2,
  dustInterval: 0.14,
  festivalTime: 20,
  starsMin: 6,
  starsMax: 10,
  buildTime: 0.46,
  buildStart: 0.6,
  buildPeak: 1.15,
  chainTime: 0.12,
  numberWindow: 0.6,
  blastNumberWindow: 0.15,
  numberLife: 0.83,
  numberLimit: 24,
  sceneryFadeTime: 0.2,
  maxParticles: 3000,
  muzzleTime: 0.075,
  recoilTime: 0.135,
  sprintInterval: 0.075,
  trailLife: 0.19,
  magnetTail: 0.95,
  starRadius: 0.29,
  twinkleRate: 5.5,
  fountainCoins: 15,
  blastFlashTime: 0.15,
  blastRingTime: 0.44,
  scorchTime: 2.7,
  beamFlicker: 0.055,
  ultimateFall: 0.19,
  // 3.6.0 손맛 한 방: the thrown log's flight from the hero's hands to its spot, in game seconds (all the throw made waits for it, the burst and its
  // falls, their '퐁!', acorns and ×N, the fire, the log on the road and its boom: view/hand-feel.js) and the short freeze as it lands (none with
  // reduced motion).
  throwFlight: 0.18,
  throwStop: 0.05,
});
export const SHAKING_ABILITIES = new Set(['slam', 'roar', 'surface', 'charge', 'takeoff', 'swoop', 'acid', 'call', 'blink', 'freeze', 'hunt', 'thorns', 'rain', 'down', 'howl']);
export const HIT_PARTICLES = {
  phys: ['chip', 0xe1ab65],
  pierce: ['star', 0xffde93],
  blast: ['chip', 0x995b39],
  frost: ['drop', 0x7fe1ff],
  elec: ['star', 0x87cfff],
  poison: ['drop', 0xa5de49],
  beam: ['star', 0xffdf85],
  // v2.1 log roll: bark splinters.
  crush: ['chip', 0xb07a4c],
};
// Radius in metres, lifetime in seconds, downward acceleration in m/s².
export const PARTICLE_PROFILE = {
  dust: [0.18, 0.51, -1.2],
  smoke: [0.34, 0.65, -0.7],
  chip: [0.16, 0.48, 9],
  star: [0.16, 0.43, 5],
  leaf: [0.14, 0.86, 3],
  plank: [0.46, 0.85, 10],
  drop: [0.088, 0.45, 7],
  confetti: [0.11, 1.4, 2.1],
  // 3.3.0 feathers (and the wing scales of a butterfly): a thin plate that sinks slowly, drifting.
  feather: [0.19, 1.15, 1.3],
  snow: [0.052, 2.7, 0],
  coin: [1.5, 0.88, 9],
  note: [0.15, 0.68, -0.6],
  // 3.4.0 straw from a toppling scarecrow (a 0.3 m bunch at size 1).
  straw: [0.9, 0.9, 6],
};
// v3.0.7 pairings (SYNERGY in constants.js): the number of a hit that a partner tower made stronger wears the pairing's word,
// colour and size, and the hit throws sparks of the same colour (view/index.js). Keys are data/synergies.js ids.
export const SYNERGY_HIT = {
  shock: { word: '감전! ', color: '#86e6ff', size: 25 },
  sting: { word: '방어↓ ', color: '#ffb347', size: 25 },
  flip: { word: '약점! ', color: '#c7ecff', size: 25 },
  shatter: { word: '깨짐! ', color: '#e4f8ff', size: 26 },
};
export const NUMBER_STYLE = {
  normal: ['#fff9ee', 22],
  crit: ['#ffda4b', 32],
  multi: ['#fff082', 38],
  gold: ['#ffdb54', 34],
  poison: ['#c3ee70', 17],
  // 3.2.0: the ember patch's burn, summed per patch about once a second (the player's own fire, in amber).
  burn: ['#ffc15a', 23],
  ...Object.fromEntries(Object.entries(SYNERGY_HIT).map(([id, hit]) => [id, [hit.color, hit.size]])),
  blocked: ['#d5d6d8', 17],
  bite: ['#ff6b4f', 27],
  // 3.5.0 the guests: a hit the 쇠똥구리's snowball took (❄ N, snow white) and a 지렁이 splitting (둘로!, soil brown).
  ball: ['#eaf6ff', 21],
  split: ['#e0a878', 27],
  // 3.6.0 손맛 한 방: '퐁!' over an animal the hero's own hand felled (the throw, the log, its fire), and the gold one over a leader's fall.
  pong: ['#ffffff', 30],
  pongBig: ['#ffd34b', 42],
  // 3.7.0 솔숲: '송진' over a resin spot once a zone (view/zones.js) and '송진!' over the log's aim on one (view/log-aim.js), in pine amber.
  resin: ['#ffbe4d', 36],
  resinAim: ['#ffd06a', 30],
  // 3.8.0 봄숲: '여울' over a shallows band once a stage or zone (view/zones.js) and '첨벙!' over the 수달 대장 when a dive fails (it is wet).
  shallows: ['#a6e6ff', 36],
  splash: ['#d2f1ff', 34],
  // 4.0.0 the 큰뿔 사슴 put down.
  thud: ['#ffe2b0', 34],
  // 3.9.0 꽃밭: '꽃' over the bushes once a stage or zone and '냠냠' over a bush holding bodies (at most once per ZONE.flower.yum s), in petal pink.
  flower: ['#ffb3d9', 36],
  yum: ['#ffd1e8', 26],
  // 6.0.0 a leader's bite by its size, a tower that wakes, and the rule cards' words.
  biteBig: ['#ff5a3c', 40],
  biteHuge: ['#ff4630', 56],
  awaken: ['#ffd94f', 44],
  // 6.0.0 a leader's quarter broke, and a leader down.
  stumble: ['#ffe066', 50],
  fallen: ['#ffe2b0', 54],
  stomp: ['#ffe2b0', 27],
  kick: ['#ffd34b', 44],
  slip: ['#ffffff', 22],
  // docs/V6.md section 12.
  // hands
  topple: ['#ffe066', 46],
  toppleBig: ['#ffc93d', 58],
  bowled: ['#ffe2b0', 40],
  potBig: ['#ffc93d', 48],
  saved: ['#a5f0b5', 42],
  // dust
  tail: ['#ffe2b0', 34],
  escort: ['#ffb45a', 36],
  // combine
  linked: ['#ffe9a0', 34],
  linkPair: ['#fff3c4', 20],
  formed: ['#ffd94f', 64],
  cardName: ['#fff0b0', 30],
  chained: ['#ffc06a', 30],
  // feel
  awaken2: ['#fff0a0', 54],
};
const unit = (v) => Math.max(0, Math.min(1, Number(v)));
export class Feel {
  constructor(reduced) {
    this.motion = reduced ? 0.5 : 1;
    this.shakeLimit = reduced ? 0 : 1;
    this.shake = this.shakeLimit;
    this.flash = this.motion;
    this.reset();
  }
  settings(s) {
    if (s.shake != null) this.shake = unit(s.shake) * this.shakeLimit;
    if (s.flash != null) this.flash = unit(s.flash) * this.motion;
  }
  reset() {
    this.trauma = this.stop = this.death = this.intro = this.level = this.clock = 0;
    this.frameTrauma = 0;
    this.x = this.z = this.roll = 0;
  }
  bump(power) {
    this.frameTrauma = Math.min(FEEL.maxFrameTrauma, Math.max(this.frameTrauma, power));
  }
  impact(e,boss=false) {
    if (e.type==='jackpot') this.bump(FEEL.jackpot);
    if (e.type==='hit' && boss) this.bump(FEEL.bossHit);
  }
  blast({ kind, power, r }) {
    const ult = kind === 'ult';
    const radius = unit(r / FEEL.blastFullRadius);
    const kick = ult
      ? FEEL.ultImpact + FEEL.ultExplosion * unit(power) + 0.12 * radius
      : FEEL.blastFloor + FEEL.explosion * unit(power) + 0.05 * radius;
    // Repeated tower splash never builds past a light tremor; only the barrage may shake hard.
    const cap = ult ? FEEL.blastFrameCap : FEEL.towerBlastCap;
    this.bump(Math.min(kick, cap));
  }
  hitStop(duration = FEEL.stopTime) {
    this.stop = Math.max(this.stop, duration);
  }
  bossIntro() {
    this.intro = FEEL.introTime;
  }
  bossDeath() {
    this.death = FEEL.deathHold + FEEL.deathEase;
  }
  scale() {
    const death = this.death > 0 ? 1 - (1 - FEEL.deathScale) * Math.min(1, this.death / FEEL.deathEase) : 1;
    return Math.min(death, this.stop > 0 ? FEEL.stopScale : 1, this.intro > 0 ? FEEL.introScale : 1,
      this.level > 0 ? FEEL.levelScale : 1);
  }
  update(dt) {
    this.clock += dt;
    this.trauma = Math.max(this.trauma, this.frameTrauma);
    this.frameTrauma = 0;
    const a = this.trauma ** 2 * this.shake,
      p = this.clock;
    this.x = FEEL.maxShift * a * (0.65 * Math.sin(81 * p) + 0.35 * Math.sin(137 * p));
    this.z = FEEL.maxShift * a * Math.sin(97 * p + 0.5);
    this.roll = FEEL.maxRoll * a * Math.sin(69 * p);
    this.trauma = Math.max(0, this.trauma - FEEL.traumaDecay * dt);
    this.stop = Math.max(0, this.stop - dt);
    this.death = Math.max(0, this.death - dt);
    this.intro = Math.max(0, this.intro - dt);
    this.level = Math.max(0, this.level - dt);
  }
}
