export const FEEL = Object.freeze({
  flash: 0.07,
  squashTime: 0.12,
  squashY: 0.85,
  squashXZ: 1.1,
  hitOffsetMin: 0.1,
  hitOffsetMax: 0.3,
  hitOffsetRadius: 0.35,
  traumaDecay: 1.6,
  maxShift: 0.6,
  maxRoll: Math.PI / 120,
  explosion: 0.43,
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
  tourTime: 3,
  revealTime: 2.5,
  popTime: 0.15,
  popSize: 1.2,
  tumbleTime: 0.45,
  escapeTime: 0.6,
  starsMin: 4,
  starsMax: 8,
  buildTime: 0.46,
  buildStart: 0.6,
  buildPeak: 1.15,
  chainTime: 0.12,
  numberWindow: 0.15,
  numberLife: 0.83,
  numberLimit: 60,
  sceneryFadeTime: 0.2,
  maxParticles: 3000,
  muzzleTime: 0.095,
  blastFlashTime: 0.15,
  blastRingTime: 0.36,
  scorchTime: 2.7,
  explosionBase: 0.45,
  explosionPower: 0.9,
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
  chip: [0.117, 0.42, 8],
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
  poison: ['#c3ee70', 17],
  blocked: ['#d5d6d8', 17],
  heal: ['#94f29b', 20],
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
    this.trauma = this.stop = this.death = this.intro = this.clock = 0;
    this.x = this.z = this.roll = 0;
  }
  bump(power) {
    this.trauma = Math.min(1, this.trauma + power);
  }
  hitStop() {
    this.stop = FEEL.stopTime;
  }
  bossIntro() {
    this.intro = FEEL.introTime;
  }
  bossDeath() {
    this.death = FEEL.deathHold + FEEL.deathEase;
  }
  scale() {
    const death = this.death > 0 ? 1 - (1 - FEEL.deathScale) * Math.min(1, this.death / FEEL.deathEase) : 1;
    return Math.min(death, this.stop > 0 ? FEEL.stopScale : 1, this.intro > 0 ? FEEL.introScale : 1);
  }
  update(dt) {
    this.clock += dt;
    const a = this.trauma ** 2 * this.shake,
      p = this.clock;
    this.x = FEEL.maxShift * a * (0.65 * Math.sin(81 * p) + 0.35 * Math.sin(137 * p));
    this.z = FEEL.maxShift * a * Math.sin(97 * p + 0.5);
    this.roll = FEEL.maxRoll * a * Math.sin(69 * p);
    this.trauma = Math.max(0, this.trauma - FEEL.traumaDecay * dt);
    this.stop = Math.max(0, this.stop - dt);
    this.death = Math.max(0, this.death - dt);
    this.intro = Math.max(0, this.intro - dt);
  }
}
