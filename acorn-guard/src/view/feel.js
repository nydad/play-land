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
  ultimate: 0.86,
  leak: 0.48,
  stopTime: 0.045,
  stopScale: 0.05,
  deathHold: 0.25,
  deathScale: 0.25,
  deathEase: 0.5,
  introTime: 1.2,
  introScale: 0.3,
  // The tour of a stage's new road, in seconds unless the stage's data says otherwise. A road that runs
  // into an older one: the camera reaches the new burrow at tourOut of the time (the road draws itself
  // ahead of it) and turns home at tourBack. A first road: burrow → road → barn, the road drawn by revealLead.
  tourTime: 5,
  tourOut: 0.46,
  tourBack: 0.56,
  revealLead: 0.8,
  // A burrow digging itself out at the end of its new road.
  digTime: 0.5,
  // The camera distance the snowfall's volume was sized for (an upright phone's play view); from further
  // away it falls wider with bigger flakes.
  snowView: 53,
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
  popTime: 0.105,
  popSize: 1.35,
  tumbleTime: 0.45,
  escapeTime: 0.6,
  leakTime: 1.2,
  jarLiftTime: 0.19,
  leakLandingTime: 0.25,
  leakRunDistance: 7.2,
  dustInterval: 0.14,
  logRadius: 0.59,
  logTrailGap: 0.72,
  festivalTime: 20,
  starsMin: 6,
  starsMax: 10,
  buildTime: 0.46,
  buildStart: 0.6,
  buildPeak: 1.15,
  chainTime: 0.12,
  numberWindow: 0.4,
  blastNumberWindow: 0.15,
  numberLife: 0.83,
  numberLimit: 60,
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
  reelTime: 0.8,
  blastFlashTime: 0.15,
  blastRingTime: 0.44,
  scorchTime: 2.7,
  beamFlicker: 0.055,
  ultimateFall: 0.19,
});
export const SHAKING_ABILITIES = new Set(['slam', 'roar', 'surface', 'charge', 'takeoff', 'swoop']);
export const HIT_PARTICLES = {
  phys: ['chip', 0xe1ab65],
  pierce: ['star', 0xffde93],
  blast: ['chip', 0x995b39],
  frost: ['drop', 0x7fe1ff],
  elec: ['star', 0x87cfff],
  poison: ['drop', 0xa5de49],
  beam: ['star', 0xffdf85],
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
  snow: [0.052, 2.7, 0],
  coin: [1.5, 0.88, 9],
  note: [0.15, 0.68, -0.6],
};
export const NUMBER_STYLE = {
  normal: ['#fff9ee', 22],
  crit: ['#ffda4b', 32],
  multi: ['#fff082', 38],
  gold: ['#ffdb54', 34],
  poison: ['#c3ee70', 17],
  blocked: ['#d5d6d8', 17],
  bite: ['#ff6b4f', 27],
};
const unit = (v) => Math.max(0, Math.min(1, Number(v)));
export class Feel {
  constructor(reduced) {
    this.motion = reduced ? 0.5 : 1;
    this.shake = this.flash = this.motion;
    this.reset();
  }
  settings(s) {
    if (s.shake != null) this.shake = unit(s.shake) * this.motion;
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
  blast({ kind, power, r }) {
    const ult = kind === 'ult';
    const radius = unit(r / FEEL.blastFullRadius);
    const kick = ult
      ? FEEL.ultImpact + FEEL.ultExplosion * unit(power) + 0.12 * radius
      : FEEL.blastFloor + FEEL.explosion * unit(power) + 0.05 * radius;
    // Repeated tower splash never builds past a light tremor; only the barrage may shake hard.
    const cap = ult ? FEEL.blastFrameCap : FEEL.towerBlastCap;
    this.bump(Math.min(kick, Math.max(0, cap - this.trauma)));
  }
  hitStop(duration = FEEL.stopTime) {
    // A horde crits all the time: after one stop the march runs free for a moment, or it stutters.
    if (this.stopRest > 0) return;
    this.stop = Math.max(this.stop, duration);
    this.stopRest = 0.7;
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
    this.stopRest = Math.max(0, (this.stopRest ?? 0) - dt);
    this.trauma = Math.min(1, this.trauma + this.frameTrauma);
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
