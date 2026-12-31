// 5.0.0 the evolved towers of 본편 v5: nine stage-1 forms, eighteen branches, eighteen finales (docs/V5.md §2, §4).
//   makeEvolved(family, form | null, level, rigidParts) -> { root, parts, update } exactly like makeTower (art/towers.js): the same joints
//   (model > frame > head > recoil > muzzle, lampN), the same update(dt, state), the same material batching (one enamel surface).
// The outlines live in evolved-forms-a.js and -b.js, the masonry in evolved-kit.js. Rules: stage 1 is rope and raw wood and stands low; stage 2
// puts on a stone collar, one iron strap and the family's cloth; stage 3 is either tall or wide, never both, with one crown and one glow. The
// two branches of a family always take opposite outlines. No guard doll, pennant, basket or face anywhere.
import { instance, pack } from './rig.js';
import { group, joint, bake, MAT, GLOW } from './geo.js';
import { HUE } from './evolved-kit.js';
import { evolvePose } from './evolved-motion.js';
import { sling, cannon, trap, fountain } from './evolved-forms-a.js';
import { hive, shroom, mirror, dandelion, scarecrow } from './evolved-forms-b.js';

const BUILD = { sling, cannon, trap, fountain, hive, shroom, mirror, dandelion, scarecrow };
export const EVOLVED_FAMILIES = Object.freeze(Object.keys(BUILD));
// form id -> { family, level, branch: 0|1, other }. `other` is the same branch at the other stage (longbow <-> lance).
export const EVOLVED_FORMS = {};
for (const [family, branches] of Object.entries({
  sling: [['longbow', 'lance'], ['repeater', 'gale']], cannon: [['mortar', 'siege'], ['scatter', 'shrapnel']],
  trap: [['flip', 'upend'], ['carpet', 'mineline']], fountain: [['frost', 'glacier'], ['torrent', 'surge']],
  hive: [['queen', 'legion'], ['hornet', 'venom']], shroom: [['storm', 'skybolt'], ['coil', 'overload']],
  mirror: [['lens', 'sunlance'], ['prism', 'spectrum']], dandelion: [['skyburst', 'petalfall'], ['net', 'dragnet']],
  scarecrow: [['sentinel', 'twin'], ['chime', 'belfry']],
})) branches.forEach(([two, three], branch) => {
  EVOLVED_FORMS[two] = Object.freeze({ family, level: 2, branch, other: three });
  EVOLVED_FORMS[three] = Object.freeze({ family, level: 3, branch, other: two });
});
Object.freeze(EVOLVED_FORMS);
// The build that stands for (family, form, level). Either id of a branch works at either stage, so a caller may keep the stage-2 id at stage 3.
export function evolvedKey(family, form, level) {
  if (!Object.hasOwn(BUILD, family)) throw new RangeError('Unknown family ' + family);
  if (level <= 1 || !form) return 'base';
  const row = EVOLVED_FORMS[form];
  if (row?.family !== family) throw new RangeError('Unknown form ' + family + '/' + form);
  return row.level === level ? form : row.other;
}

const isLit = m => m === MAT.amber || m === MAT.spark || Object.values(GLOW).includes(m);
// Ground dirt and shade painted into the lowest half metre: the footing sits in the field instead of on it.
function weather(root) {
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || isLit(o.material)) return;
    const pos = o.geometry.attributes.position, col = o.geometry.attributes.color, e = o.matrixWorld.elements;
    for (let i = 0; i < pos.count; i++) {
      const y = e[1] * pos.getX(i) + e[5] * pos.getY(i) + e[9] * pos.getZ(i) + e[13], u = Math.min(1, Math.max(0, y / .55)), k = .66 + .34 * u;
      col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * (k + .04 * (1 - u)));
    }
  });
}
// The weapon outgrows its footing: the footing is a foot, the weapon is the outline.
// A few are held back so none stands over the site behind it (4.1 high, 3.6 wide before the view's own scale).
const SIZE = { upend: .92, skybolt: 1.02, sunlance: 1.14, flip: 1.08, spectrum: 1, surge: 1.06, gale: 1.12, shrapnel: 1.14 };
function build(family, key, rigidParts) {
  const root = group(), parts = {}, model = joint(root, 'model');
  let frame, recoil;
  BUILD[family][key]({
    base: model, parts, joint, hue: HUE[family], glow: GLOW[family],
    frame(y) { frame = joint(model, 'frame', 0, y, 0); frame.scale.setScalar(SIZE[key] ?? (key === 'base' ? 1.1 : EVOLVED_FORMS[key].level === 2 ? 1.24 : 1.2)); return frame; },
    swivel(y) { parts.head = joint(frame, 'head', 0, y, 0); return recoil = joint(parts.head, 'recoil'); },
    tip(x, y, z) { parts.muzzle = joint(recoil, 'muzzle', x, y, z); },
  });
  bake(root, true);
  weather(root);
  // Each lit piece gets its own pivot at its centre, so a shot can make it swell (as makeTower does).
  const lights = [];
  recoil.traverse(o => {
    if (!o.isMesh || !isLit(o.material)) return;
    o.geometry.computeBoundingBox();
    o.geometry.boundingBox.getCenter(o.position);
    o.geometry.translate(-o.position.x, -o.position.y, -o.position.z);
    lights.push(o);
  });
  lights.forEach((mesh, i) => {
    const lamp = joint(mesh.parent, 'lamp' + i, ...mesh.position.toArray());
    lamp.add(mesh); mesh.position.set(0, 0, 0);
  });
  pack(root, [parts.head], rigidParts);
  return { root, parts };
}

const FALL = 80 * Math.PI / 180;
const TALL_FALL = new Set(['chime', 'belfry', 'twin']);
export function makeEvolved(family, form = null, level = 1, rigidParts = false) {
  const key = evolvedKey(family, form, level);
  const { root, parts } = instance(['evolved', family, key, rigidParts].join(':'), () => build(family, key, rigidParts));
  const model = root.getObjectByName('model'), frame = root.getObjectByName('frame'), recoil = parts.head.getObjectByName('recoil');
  const restY = frame.position.y, headY = parts.head.position.y, lamps = [], globes = [parts.globe, parts.globe2, parts.globe3].filter(Boolean);
  recoil.traverse(o => { if (/^lamp\d+$/.test(o.name)) lamps.push(o); });
  const { band, arm, spin, wheel, sun, tail, fan, jawF, jawB, stem, body, twin, armL, armR, chimes } = parts;
  const reach = TALL_FALL.has(key) ? .3 : 1, reso = level >= 3 ? 1 : 0;
  let clock = 0, lastFire = Infinity, lastShot = -9, period = 0, shots = 0, down = false, fallAt = -9, riseAt = -9, side = 1;
  // Taking a leader's blow (straw > 0) a warden goes over backwards and gets up when it is over; a gate or a belfry only reels.
  function wardenPose(gust, fireT, straw, twinT) {
    if (straw > 0 && !down) { down = true; fallAt = clock; side = Math.sin(root.position.x * 12.9898 + root.position.z * 78.233) > 0 ? 1 : -1; }
    else if (!(straw > 0) && down) { down = false; riseAt = clock; }
    let tilt = 0;
    if (down) tilt = FALL * (1 - (1 - Math.min(1, (clock - fallAt) / .35)) ** 3);
    else { const u = (clock - riseAt) / .4; if (u >= 0 && u < 1) tilt = FALL * Math.exp(-u * 4.5) * Math.cos(u * Math.PI * 1.25); }
    const sway = tilt ? 0 : .018 * gust;
    body.rotation.x = -.72 * reach * tilt + .25 * sway;
    body.rotation.z = .7 * reach * side * tilt + sway;
    const jerk = !down && fireT < .45 ? Math.sin(fireT / .45 * Math.PI) * (1 - fireT / .9) : 0;
    if (armL) armL.rotation.z = -.4 * jerk;
    if (armR) armR.rotation.z = .4 * jerk;
    if (chimes) chimes.rotation.x = (!down && fireT < 2 ? .5 * Math.exp(-fireT * 2) * Math.sin(fireT * 9) : 0) + .035 * gust;
    if (twin) {
      const u = twinT / 1.2;
      twin.rotation.x = u >= 0 && u < 1 ? -.9 * Math.sin(Math.min(1, u * 3) * Math.PI / 2) * (u < .7 ? 1 : 1 - (u - .7) / .3) : -.2 * sway;
    }
  }
  function update(dt, { yaw = 0, fireT = Infinity, active = false, stunned = 0, disabled = 0, heat = 0, t, straw = 0, twinT = Infinity, evolveT = Infinity, resonant = false } = {}) {
    clock = t ?? clock + dt;
    if (fireT < lastFire && lastFire !== Infinity) { shots++; if (clock - lastShot < 4) period = clock - lastShot; lastShot = clock; }
    lastFire = fireT;
    const kick = Math.max(0, 1 - fireT / .2) ** 2, idle = disabled || stunned ? 0 : 1, warm = Math.min(4, heat);
    const gust = Math.sin(clock * 2.1 - .51 * root.position.x - .32 * root.position.z);
    const e = evolvePose(evolveT);
    model.scale.set(e.wide, e.squash, e.wide);
    parts.head.position.y = headY + e.rise;
    parts.head.rotation.y = yaw + e.turn;
    frame.rotation.z = disabled ? .22 : stunned ? .055 * Math.sin(clock * 12) : 0;
    frame.position.y = restY - (disabled ? .14 : 0);
    recoil.position.z = family === 'cannon' ? -.16 * kick : 0;
    recoil.rotation.x = family === 'cannon' ? -.1 * kick : family === 'mirror' ? 0 : -.03 * kick;
    if (band) band.scale.z = 1 + kick * .5;
    if (arm) arm.rotation.x = key === 'carpet' ? -.5 * kick : -.5 + 1.35 * kick;
    if (jawF) { jawF.rotation.x = .72 - .62 * kick; jawB.rotation.x = -.72 + .62 * kick; }
    if (spin) { spin.rotation.y = clock * .5 * idle + (key === 'repeater' ? 0 : warm * .4); if (key === 'repeater') { spin.rotation.y = 0; spin.rotation.x = shots * .7 - .7 * kick; } }
    if (wheel) wheel.rotation.x = clock * (active ? 3.2 : .7) * idle;
    if (sun) sun.rotation.z = clock * .12 * idle;
    if (tail) tail.rotation.x = .03 * gust + .42 * kick;
    if (fan) fan.rotation.x = -.62 + .16 * kick;
    if (stem) {
      const toGo = period - fireT, wind = active && period > .3 && toGo > 0 && toGo < .12 ? 1 - toGo / .12 : 0;
      stem.rotation.z = -.028 * gust;
      stem.rotation.x = fireT < .6 ? .2 * Math.exp(-fireT * 10) * Math.cos(fireT * 22) : -.12 * wind;
      const swell = fireT < .3 ? Math.sin(fireT / .3 * Math.PI) * .16 : 0;
      for (let i = 0; i < globes.length; i++) globes[i].scale.setScalar(i === (shots + globes.length - 1) % globes.length ? 1 + swell : 1);
    }
    if (body) wardenPose(gust, fireT, straw, twinT);
    // The one light breathes; it swells on a shot, on the locking frame, and while a partner stands beside the tower.
    const glow = 1 + kick * .14 + warm * .03 + e.hit * .35 + (reso && resonant ? .1 + .05 * Math.sin(clock * 3.2) : 0);
    for (let i = 0; i < lamps.length; i++) lamps[i].scale.setScalar(glow);
  }
  return { root, parts, update };
}
