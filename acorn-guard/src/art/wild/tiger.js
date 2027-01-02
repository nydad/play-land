// 6.0.0 호랑이 대장, a leader's rig (art/bosses.js builders) and its poses (ANIMALS.md section 5, 모습): the round, big-headed, rather silly tiger of a folk painting. Yellow saucer eyes,
// white brows, paws too big for it, a tail with a mind of its own; never a fierce cat. It takes the rig's helpers as `k`, so this file never imports bosses.js.
import { joint, oval, sweep, sides, rod } from '../geo.js';

const FUR = '#f28d2e', DEEP = '#d96f1f', BELLY = '#fff3d8', INK = '#3b2420', GOLD = '#ffe27a';
// A stripe that lies over the back at z: thick on top, gone at the flanks. (cy, ry, rx: the body's own curve there.)
function stripe(p, z, cy, rx, ry, w, reach = 1.9) {
  for (const s of sides) {
    const ring = [];
    for (let i = 0; i <= 5; i++) { const a = i / 5 * reach, k = 1 - i / 5; ring.push([s * Math.sin(a) * (rx + .012), cy + Math.cos(a) * (ry + .012), z + .1 * i / 5, .012 + w * (.35 + .65 * k) * (i === 5 ? .2 : 1), .03]); }
    sweep(p, INK, ring, 6, [0, 0, 1]);
  }
}
const face = (head, name) => joint(head, name, 0, .05, .36);
export function tiger(body, parts, k) {
  body.scale.setScalar(1.2);
  sweep(body, FUR, [[0, .96, -.92, .22, .2], [0, 1.0, -.8, .42, .4], [0, 1.02, -.3, .58, .52], [0, 1.1, .35, .6, .54], [0, 1.1, .74, .44, .42]], 14);
  oval(body, BELLY, 0, .76, .2, .44, .32, .74, 12, 6);
  stripe(body, -.66, 1.0, .48, .45, .085); stripe(body, -.3, 1.02, .58, .52, .1); stripe(body, .06, 1.06, .59, .53, .09); stripe(body, .4, 1.1, .6, .54, .075, 1.6);
  const head = joint(body, 'head', 0, 1.44, .9);
  head.scale.setScalar(1.5);
  oval(head, FUR, 0, 0, .04, .48, .41, .38, 16, 10);
  for (const s of sides) {
    oval(head, BELLY, s * .4, -.1, .1, .15, .19, .2, 9, 6);          // whiskers of a folk tiger: two white cheeks
    oval(head, BELLY, s * .135, -.14, .34, .175, .14, .13, 10, 6);
    for (const y of [-.02, -.13]) sweep(head, INK, [[s * .36, y, .3, .004, .004], [s * .45, y - .02, .17, .04, .03], [s * .49, y - .03, .02, .004, .004]], 5, [0, 1, 0]);
    for (const [a, w] of [[.12, .035], [.34, .03]]) sweep(head, INK, [[s * a * .5, .25, .31, .006, .006], [s * a, .33, .2, w, .03], [s * a * 1.2, .405, .02, .008, .008]], 5);
    const ear = joint(head, s < 0 ? 'earR' : 'earL', s * .33, .3, -.02);
    oval(ear, DEEP, 0, .1, -.02, .155, .16, .08, 10, 6); oval(ear, BELLY, 0, .09, .045, .09, .1, .04, 8, 5);
    parts[ear.name] = ear;
    for (const y of [-.1, -.17]) rod(head, INK, [s * .2, y, .44], [s * .5, y + .02 + (y + .1) * .8, .4], .008, .004, 4);
  }
  sweep(head, INK, [[0, .26, .32, .006, .006], [0, .34, .21, .036, .03], [0, .415, .02, .008, .008]], 5);
  oval(head, '#d4574f', 0, -.06, .47, .08, .055, .05, 8, 5);
  // Four faces, one of them shown (tigerPose): the stare, wide open with fright, swirling, shut with pleasure.
  const look = face(head, 'eyeStare'), wide = face(head, 'eyeWide'), dizzy = face(head, 'eyeDizzy'), glad = face(head, 'eyeGlad');
  for (const s of sides) {
    oval(look, BELLY, s * .185, .15, -.06, .1, .05, .05, 8, 4);
    for (const [g, r, pupil] of [[look, .115, .052], [wide, .16, .035]]) {
      oval(g, INK, s * .17, .01, -.03, r + .018, r + .018, .05, 12, 7); oval(g, g === wide ? '#fffdf5' : GOLD, s * .17, .01, -.005, r, r, .055, 12, 7);
      oval(g, INK, s * .155, .005, .045, pupil, pupil * 1.25, .02, 8, 5); oval(g, '#ffffff', s * .155 - .02, .035, .06, .016, .018, .01, 5, 4);
    }
    for (const a of [.78, -.78]) rod(dizzy, INK, [s * .17 - .075 * Math.cos(a), -.075 * Math.sin(a), .03], [s * .17 + .075 * Math.cos(a), .075 * Math.sin(a), .03], .02, .02, 5);
    sweep(glad, INK, [[s * .17 - .1, -.02, .0, .012, .012], [s * .17 - .05, .05, .04, .024, .02], [s * .17 + .05, .05, .04, .024, .02], [s * .17 + .1, -.02, .0, .012, .012]], 5, [0, 1, 0]);
  }
  Object.assign(parts, { eyeStare: look, eyeWide: wide, eyeDizzy: dizzy, eyeGlad: glad });
  k.jaw(head, parts, -.24, .2, .15);
  const tongue = joint(head, 'tongue', .05, -.25, .4);
  sweep(tongue, '#ef8f93', [[0, 0, 0, .07, .02], [.01, -.06, .08, .075, .022], [.03, -.17, .1, .07, .02], [.04, -.24, .085, .03, .014]], 7);
  const fruit = joint(head, 'fruit', .02, .42, .04);
  oval(fruit, '#ff6a1f', 0, .1, 0, .2, .15, .2, 10, 6); oval(fruit, '#7a8f3c', 0, .235, 0, .12, .035, .12, 6, 3); for (const s of sides) oval(fruit, '#ff8a3c', s * .17, -.02, .1, .09, .05, .08, 7, 4);
  Object.assign(parts, { tongue, fruit });
  const tail = joint(body, 'tail', 0, 1.08, -.9);
  sweep(tail, FUR, [[0, 0, 0, .12, .12], [0, .08, -.45, .125, .125], [0, .3, -.8, .13, .13], [0, .68, -.98, .135, .135], [0, 1.08, -.95, .14, .14], [0, 1.36, -.78, .15, .15, INK], [0, 1.52, -.64, .1, .1, INK], [0, 1.58, -.58, .02, .02, INK]], 9);
  for (const [y, z, r] of [[.19, -.63, .145], [.5, -.93, .15], [.9, -1.0, .155]]) { const o = oval(tail, INK, 0, y, z, r, .05, r, 9, 4); o.rotation.x = y < .3 ? 1.1 : y < .6 ? .5 : 0; }
  parts.tail = tail;
  k.legs(body, parts, .36, .66, [.56, -.64], .17, FUR, BELLY);
  for (const name of ['legR', 'legL', 'hindR', 'hindL']) {
    oval(parts[name], BELLY, 0, -.53, .08, .215, .135, .25, 10, 6);   // paws too big for it, with toes
    for (const s of [-1, 0, 1]) oval(parts[name], INK, s * .1, -.5, .31 - .03 * Math.abs(s), .018, .045, .02, 5, 3);
  }
  parts.head = head;
}

// How it holds itself, by e.trick (sim/wild/tiger.js) or the word of any leader; art/bosses.js calls it once a frame before the daze of 휘청. Every pose is a list of targets that the body
// runs after, `quick` of them a second, so nothing snaps but the leap. L: rig.tigerLook, its own memory.
const TAU = Math.PI * 2, KEYS = ['y', 'rx', 'ry', 'rz', 'sy', 'hx', 'hy', 'hz', 'jaw', 'tx', 'ty', 'ear', 'tongue', 'f0', 'f1', 'h0', 'h1', 'splay'];
const REST = { y: 0, rx: 0, ry: 0, rz: 0, sy: 1, hx: 0, hy: 0, hz: 0, jaw: .02, tx: 0, ty: 0, ear: 0, tongue: 0, f0: 0, f1: 0, h0: 0, h1: 0, splay: 0 };
const sin = Math.sin, cos = Math.cos;
const POSE = {
  // Nose down in his footprints, head from side to side, the big paws one after another.
  sniff(p, t, s) { const g = s * 15; p.y = .05 * Math.abs(sin(g)); p.rx = .12; p.rz = .05 * sin(g); p.hx = .5 + .12 * sin(t * 13); p.hz = .28 * sin(t * 5.2); p.tx = -.55; p.ty = .35 * sin(t * 6); gait(p, g, .75); },
  // Chest down, rump up, and the rump wiggles; once the ring stays it holds its breath.
  crouch(p, t, s) { const set = s > .55; p.y = -.3 - (set ? .1 : 0); p.rx = .3; p.ry = set ? 0 : .17 * sin(s * 26); p.rz = set ? 0 : .09 * sin(s * 26 + 1); p.hx = -.42; p.tx = -.85; p.ty = set ? 0 : .6 * sin(s * 13); p.ear = set ? .9 : .35; p.f0 = p.f1 = -.95; p.h0 = p.h1 = set ? .55 : .3; return 16; },
  // All fours out.
  leap(p, t, s) { const u = Math.min(1, s / .42); p.rx = -.55 + 1.05 * u; p.sy = 1.05; p.hx = .25 - .5 * u; p.jaw = .75; p.tx = .9 - .3 * u; p.ear = .7; p.f0 = p.f1 = -1.7 + .5 * u; p.h0 = p.h1 = 1.7 - .7 * u; p.splay = .35; return 40; },
  slide(p, t, s) { flop(p, s); p.ry = .12 * sin(s * 20); return 40; },
  // On its chin, legs to all four sides, the tongue out.
  lie(p, t, s) { flop(p, s + .2); p.hz = .12 * sin(t * 3.4); p.tongue = 1; p.ty = .2 * sin(t * 2); p.tx = .9 + .1 * sin(t * 3); return 22; },
  // On his bag, like a dog with a shoe: both paws at its mouth, chewing.
  sit(p, t) { p.y = -.24; p.rx = -.62; p.hx = .5 + .08 * sin(t * 14); p.jaw = .22 + .2 * sin(t * 14); p.f0 = -1.25 + .1 * sin(t * 14); p.f1 = -1.25 - .1 * sin(t * 14); p.h0 = p.h1 = -.9; p.splay = .3; p.ty = .8 * sin(t * 5); p.tx = .5; return 12; },
  // It bounds home as if nothing had happened.
  home(p, t, s) { const g = s * 9; p.y = .34 * Math.abs(sin(g)); p.rx = -.24 * cos(2 * g) * Math.sign(1); p.hx = -.15; p.tx = -.5 + .25 * sin(2 * g); bound(p, 2 * g, .9); return 22; },
  // 곶감: ears flat, legs a blur, the persimmon bouncing on its head.
  scared(p, t, s) { const g = s * 34; p.y = .1 + .12 * Math.abs(sin(g / 2)); p.rx = .16; p.hx = -.3 + .1 * sin(g); p.hz = .1 * sin(s * 21); p.jaw = .8; p.ear = 1.5; p.tx = .35 + .25 * sin(s * 30); p.ty = .3 * sin(s * 26); bound(p, g, 1.35); return 40; },
  // Its walk on the road: a swagger, paws lifted high, head rolling as if it had all day.
  road(p, t, s, speed) { const g = t * 5.4; p.y = .07 * Math.abs(sin(g)); p.rz = .085 * sin(g); p.ry = .05 * sin(g); p.hz = -.13 * sin(g); p.hy = .1 * sin(t * 1.1); p.hx = .05 * sin(g * 2); p.tx = -.25 + .1 * sin(t * 2.3); p.ty = .5 * sin(t * 2); if (speed > .05) gait(p, g, .62); },
};
const gait = (p, g, a) => { p.f0 = a * sin(g); p.f1 = -a * sin(g); p.h0 = -a * sin(g); p.h1 = a * sin(g); };
const bound = (p, g, a) => { p.f0 = -.2 + a * sin(g); p.f1 = -.2 + a * sin(g + .35); p.h0 = .2 - a * sin(g); p.h1 = .2 - a * sin(g + .35); };
// It has landed: flat as a rug, a splash of fur that springs back once.
const flop = (p, s) => { const q = Math.exp(-s * 7) * cos(s * 24); p.y = -.5; p.rx = .04; p.sy = .8 - .28 * q; p.hx = -.16; p.jaw = .3; p.ear = .6; p.tx = 1; p.f0 = p.f1 = -1.42; p.h0 = p.h1 = 1.42; p.splay = 1.1; };
const FACE = { leap: 'eyeWide', slide: 'eyeDizzy', lie: 'eyeDizzy', sit: 'eyeGlad', scared: 'eyeWide' };
const p = { ...REST };
export function tigerPose(parts, legs, memory, { ability = '', speed = 0, daze = 0 }, dt, t) {
  const word = Object.hasOwn(POSE, ability) ? ability : 'road';
  if (memory.word !== word) { memory.word = word; memory.s = 0; } else memory.s += dt;
  if (!memory.now) memory.now = { ...REST };
  Object.assign(p, REST);
  const quick = POSE[word](p, t, memory.s, speed) ?? 12, k = 1 - Math.exp(-dt * quick), now = memory.now, { body, head } = parts;
  for (const key of KEYS) now[key] += (p[key] - now[key]) * k;
  body.position.y = now.y; body.rotation.set(now.rx, now.ry, now.rz); body.scale.set(1.2 * (1.5 - .5 * now.sy), 1.2 * now.sy, 1.2 * (1.5 - .5 * now.sy));
  head.rotation.set(now.hx, now.hy, now.hz);
  parts.jaw.rotation.x = now.jaw;
  parts.tail.rotation.set(now.tx, now.ty, 0);
  parts.earL.rotation.set(-now.ear, 0, -.25 - .35 * now.ear); parts.earR.rotation.set(-now.ear, 0, .25 + .35 * now.ear);
  // (Order of the rig's legs: right front, left front, right hind, left hind.)
  legs.forEach((leg, i) => { const s = i % 2 ? 1 : -1; leg.rotation.set(i < 2 ? (i ? now.f1 : now.f0) : i === 2 ? now.h0 : now.h1, 0, s * now.splay); });
  const show = daze > .3 ? 'eyeDizzy' : FACE[word] ?? 'eyeStare';
  for (const name of ['eyeStare', 'eyeWide', 'eyeDizzy', 'eyeGlad']) parts[name].scale.setScalar(name === show ? 1 : .001);
  parts.tongue.scale.setScalar(Math.max(.001, daze > .3 ? 1 : now.tongue));
  // The persimmon stays on its head while it runs, and for a moment after.
  memory.fruit = word === 'scared' ? 1 : Math.max(0, (memory.fruit ?? 0) - dt * 1.6);
  parts.fruit.scale.setScalar(Math.max(.001, Math.min(1, memory.fruit * 2)));
  parts.fruit.position.y = .42 + (word === 'scared' ? .06 * Math.abs(sin(memory.s * 17)) : 0);
}

// Its prints and his (flat on the ground, toes at +z), and the splat of a persimmon.
const print = (c, r) => q => { oval(q, c, 0, .012, -.05 * r, .17 * r, .014, .15 * r, 10, 3); for (const a of [-.75, -.26, .26, .75]) oval(q, c, .2 * r * Math.sin(a), .012, .2 * r * Math.cos(a) - .02, .062 * r, .012, .075 * r, 7, 3); };
export const TIGER_PROPS = { tigerPaw: print('#8a5a34', 1.5), heroPrint: print('#fff3c4', 1.15) };
