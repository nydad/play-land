// 3.3.0 detail: how an animal's body reacts to a hit, to being held still, and what it leaves when it falls. View only (nothing here is read by
// the simulation), and no THREE and no allocation: the poses are written into one shared object so enemies.js can call this for every body
// in sight each frame. tests/detail.test.mjs checks the numbers.

// A hit: a damped spring squashes the body (low and wide), springs it past upright (tall and thin) and settles; the body hops while it does
// and leans the way the blow pushed it. HIT_TIME is how long the pose lasts (enemies.js keeps the hit stamp that long).
export const HIT_TIME = 0.26;
const SQUASH = 0.17, DAMP = 9, RATE = 24;
// Hop height in body heights, the lean in radians; bosses keep their own flinch (enemies.js boss()).
const HOP = 0.13, LEAN = 0.28, HOP_END = 0.2, LEAN_END = 0.22;
export const pose = { sx: 1, sy: 1, hop: 0, rx: 0, rz: 0 };
// age: seconds since the hit; (hx, hz): the way the blow pushed (any length, may be 0); yaw: the body's heading; height: the body's height
// (metres, hop scales with it, capped so a big animal does not leap).
export function hitPose(age, hx, hz, yaw, height) {
  const p = pose;
  p.sx = p.sy = 1;
  p.hop = p.rx = p.rz = 0;
  if (!(age >= 0) || age >= HIT_TIME) return p;
  const q = -SQUASH * Math.exp(-DAMP * age) * Math.cos(RATE * age);
  p.sy = 1 + q;
  p.sx = 1 - 0.55 * q;
  if (age < HOP_END) p.hop = Math.min(0.2, HOP * height) * Math.sin(Math.PI * age / HOP_END);
  const n = Math.hypot(hx, hz);
  if (n > 1e-6) {
    // The blow's direction in the body's own frame (its +Z is where it looks, +X its left): lean the head that way, back to upright by LEAN_END.
    const s = Math.sin(yaw), c = Math.cos(yaw), lx = (hx * c - hz * s) / n, lz = (hx * s + hz * c) / n;
    const lean = LEAN * Math.sin(Math.PI * Math.min(1, age / LEAN_END));
    p.rx = lean * lz;
    p.rz = -lean * lx;
  }
  return p;
}

// Idle fidgets for a body that stands still: stunned animals sway and turn their heads, frozen ones shiver, one held in honey (or any
// other hold) struggles with little hops, one flipped on its back (the leaf trap's flip) kicks. t: the view clock; id: the body's id
// (a phase, so a crowd does not move as one). `out.yaw` is added to its heading, `rz` to its roll, `hop` to its height (body heights).
export const fidgetPose = { sx: 1, sy: 1, yaw: 0, rz: 0, hop: 0 };
export function fidget(e, held, t) {
  const f = fidgetPose;
  f.sx = f.sy = 1;
  f.yaw = f.rz = f.hop = 0;
  const id = e.id;
  if (e.frozen > 0) {
    f.sx = 1 + 0.03 * Math.sin(t * 58 + id * 1.7);
    f.rz = 0.025 * Math.sin(t * 47 + id);
  } else if (e.stunned > 0) {
    f.rz = 0.16 * Math.sin(t * 7.5 + id);
    f.yaw = 0.3 * Math.sin(t * 4.1 + id * 0.7);
    f.sy = 1 - 0.025 * Math.abs(Math.sin(t * 7.5 + id));
  } else if (held) {
    const k = Math.abs(Math.sin(t * 6.2 + id * 1.3));
    f.hop = 0.045 * k;
    f.rz = 0.1 * Math.sin(t * 6.2 + id * 1.3);
    f.sy = 1 - 0.05 * (1 - k);
  }
  if (e.bare > 0 && e.stunned > 0) f.rz = 0.22 * Math.sin(t * 13 + id);
  return f;
}

// What an animal leaves when it pops: the family decides the pieces (enemies.js asks for it by species). `kind` is a particle kind of
// view/feel.js PARTICLE_PROFILE, `tints` the palette, `bits` and `big` how many pieces a small and a big animal throws, `speed` how far
// they fly. A species with no entry here (a new one) falls back to the leaf puff, so adding an animal never needs a change in this file.
export const FAMILIES = Object.freeze({
  leaf: { kind: 'leaf', tints: [0x86c44e, 0xb6dc62, 0xe6903c, 0xf6ac26], bits: 4, big: 8, speed: 2.1, smoke: 0xe9dcc4 },
  feather: { kind: 'feather', tints: [0x3b3642, 0x5d5766, 0x8c8794, 0xf2efe9], bits: 6, big: 11, speed: 1.9, smoke: 0xd8d3dc },
  wing: { kind: 'feather', tints: [0xffb347, 0xff7f9b, 0xfff0a3, 0x9fd7ff], bits: 6, big: 10, speed: 1.6, smoke: 0xfff0d6 },
  shell: { kind: 'chip', tints: [0x8a5a3a, 0xc9964f, 0x4a2f22, 0xe8cf9b], bits: 5, big: 11, speed: 2.4, smoke: 0xd9c3a2 },
});
export const DEATH_FAMILY = Object.freeze({
  mouse: 'leaf', weasel: 'leaf', raccoon: 'leaf', mole: 'leaf', hedgehog: 'leaf', glider: 'leaf', ant: 'leaf', toad: 'leaf',
  crow: 'feather', butterfly: 'wing', caterpillar: 'leaf',
  beetle: 'shell', snail: 'shell', ladybug: 'shell', soldierAnt: 'shell',
  boar: 'leaf', moleking: 'leaf', crowking: 'feather', kingbeetle: 'shell', bear: 'leaf',
  antking: 'shell', frostfox: 'leaf', owl: 'feather', hedgeking: 'leaf',
  // 3.3.0's guests had none (the leaf fallback; the bat's pieces now are violet feathers), and 3.5.0's five (owner: "몬스터 종류 4~6개 정도 특색있게
  // 추가해줘"): the 쇠똥구리 breaks into shell bits, the others into a puff in their own colours.
  hare: 'leaf', skunk: 'leaf', bat: 'feather',
  dungBeetle: 'shell', worm: 'leaf', waterDeer: 'leaf', badger: 'leaf', treeFrog: 'leaf',
  // 3.7.0 솔숲: the 제비 and the 독수리 대장 break into feathers in their own colours.
  swallow: 'feather', eagle: 'feather',
  // 3.8.0 봄숲: the 수달 and 수달 대장 break into a puff of their wet brown fur.
  otter: 'leaf', otterking: 'leaf',
  // 3.9.0 꽃밭: the 도롱뇽 breaks into a dark, orange-flecked puff; 꽃사마귀 여왕 into green and pink leaves.
  salamander: 'leaf', mantis: 'leaf',
  // 6.0.0 the new animals (data/v6/wild).
  spider: 'leaf', spiderling: 'leaf', mimicFox: 'leaf', tiger: 'leaf',
});
// The species-specific shell and feather colours (the shell of a ladybug is red, a beetle's brown): [palette] replaces the family's.
export const DEATH_TINTS = Object.freeze({
  ladybug: [0xd8372a, 0xe9503f, 0x1e1a1a, 0xf4e6d6],
  beetle: [0x5a3a22, 0xa8742f, 0x2e2118, 0xd9b26a],
  kingbeetle: [0x5a3a22, 0xa8742f, 0x2e2118, 0xe0c27c],
  snail: [0xd7a35e, 0xf2dba5, 0x8f5d3b, 0xfff1d0],
  soldierAnt: [0x9a3a22, 0x4a1e16, 0x2e1410, 0xc9794a],
  crow: [0x2f2b36, 0x4c4756, 0x6d6878, 0x201d26],
  crowking: [0x2f2b36, 0x4c4756, 0x6d6878, 0xffd24a],
  owl: [0x8a8070, 0xb5a98f, 0xe0d7c0, 0x5a5144],
  butterfly: [0xffb347, 0xff7f9b, 0xfff0a3, 0x9fd7ff],
  bat: [0x4c4068, 0x6a5a8c, 0x3b3052, 0xb9a8d8],
  dungBeetle: [0x2b3350, 0x5a6fa8, 0x1b1f2e, 0xd9a441],
  worm: [0xe8909f, 0xc4607a, 0xf6c2cb, 0x7a5236],
  waterDeer: [0x9c8670, 0xe8dcc8, 0x6e5c4a, 0xf4f7fb],
  badger: [0x8f8b84, 0x2b2826, 0xf5f2ea, 0x7a5236],
  treeFrog: [0x86d84a, 0xe8f8c8, 0x74c43c, 0xb8f07a],
  swallow: [0x1f2a57, 0x283467, 0xf3eee4, 0xc8462f],
  eagle: [0x5e3f28, 0x8a6240, 0xf1ece2, 0xf2c443],
  otter: [0x7a4c30, 0x9a6a46, 0xf1dcb8, 0x8fd0ef],
  otterking: [0x6a4028, 0x8a5a3a, 0xfffaf0, 0x9fb7c2],
  salamander: [0x33292a, 0x4a3b3a, 0xff8a2a, 0xffb24a],
  mantis: [0x6cc24a, 0x9fe07a, 0xff9fcf, 0xfff0f6],
  spider: [0x7c5ab8, 0x4c3580, 0xffd95e, 0xfffdf4],
  spiderling: [0x9a7ad0, 0x4c3580, 0xffd95e, 0xfffdf4],
  mimicFox: [0xf0762b, 0xfff0dc, 0x3a2620, 0xffb26a],
  tiger: [0xf08a2c, 0x3a2620, 0xfff0d2, 0xffc46a],
});
const made = new Map();
export function deathOf(type) {
  let d = made.get(type);
  if (!d) {
    const family = FAMILIES[DEATH_FAMILY[type]] ?? FAMILIES.leaf, tints = DEATH_TINTS[type];
    d = tints ? { ...family, tints } : family;
    made.set(type, d);
  }
  return d;
}
