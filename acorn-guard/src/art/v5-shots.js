// 5.0.0 what the v5 towers throw and what it leaves (docs/V5-DIRECTION.md E11): cut by the towers' own hand, one kind for each form family.
//   shotLook(form | family, kind) -> a shot id, or null where the old model stands (kind: the sim's q.kind, 'spike' for a burst's pieces)
//   makeShotGeometry(id)          flies along +Z, metres; the view draws them at its usual 1.5
//   trapLook(form, great)         -> a trap id for s.traps (great: the third trap of 전복 함정)
//   impactLook(form | family)     -> an impact id or null
//   makeImpactGeometry(id)        stands on the ground, one metre across the radius. The view scales it by the blast, lets it rise in ~80 ms and sink in ~350.
// All are plain painted geometry (position, normal, color) for one instanced layer each: shots 34 to 352 triangles, traps up to 446, impacts up to 614 (few at once).
import { TAU, sides, group, geometryOf } from './geo.js';
import { cached } from './rig.js';
import { C, HUE, block, drum, spool, pole, plate, limb, band, shard, ringOf, spun, hoopUp } from './evolved-kit.js';

const ICE = '#a9deee', FOAM = '#e2f5f4', WATER = '#6cc3d8', HOT = '#ff8a3a', PALE = '#ffe3a4', EARTH = '#6d4c35', EARTH_DARK = '#3b2820';
const wave = n => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
const seeded = (p, r, n, c) => { for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, w = Math.sqrt(1 - y * y), t = i * 2.4, d = [w * Math.cos(t), y, w * Math.sin(t)]; spool(p, c, d.map(v => v * r * .3), d.map(v => v * r), [[.008, 0], [r * .3, r * .5], [r * .22, r * .68], [0, r * .6]], 4); } };
// A shaft with a head and vanes, its point at +z.
function dart(p, { len, r, head, hr, hl, vane, c = C.rawPale, k = .06 }) {
  pole(p, c, [0, 0, -len / 2], [0, 0, len / 2], r, r, 4);
  spool(p, head, [0, 0, len / 2 - hl * .2], [0, 0, len / 2 + hl], [[r * 1.1, 0], [hr, hl * .3], [hr * .7, hl * .5], [0, hl * 1.2]], 4, { foot: true });
  if (vane) for (let i = 0; i < 3; i++) plate(spun(group(p, 0, 0, -len / 2), 0, 0, 0, 0, 0, i * TAU / 3), vane, [[0, 0], [k, -.02], [k, .1], [0, .2]].map(([x, y]) => [x + r, y]), .012, { bevel: 0 }).rotation.x = Math.PI / 2;
}
const SHOTS = {
  stone(p) { drum(p, C.stone, 0, 0, 0, [[0, -.085], [.07, -.05], [.09, .01], [.06, .065], [0, .08]], 6).rotation.x = .4; band(p, C.rope, 0, 0, 0, .092, .013, 6); },
  arrow(p) { dart(p, { len: .74, r: .017, head: C.steel, hr: .055, hl: .17, vane: HUE.sling }); },
  lance(p) { limb(p, C.steel, [[0, 0, -.55, .02, .02], [0, 0, .32, .035, .035], [0, 0, .42, .11, .03], [0, 0, .86, .003, .003]], 4); limb(p, '#bfe6ff', [[0, .03, -.7, .004, .004], [0, .032, -.2, .02, .02], [0, .03, .7, .012, .012]], 4); for (const s of sides) limb(p, '#8fd0ff', [[s * .03, 0, -.35, .02, .02], [s * .1, 0, -.75, .004, .004]], 3); },
  bolt(p) { dart(p, { len: .4, r: .016, head: C.steel, hr: .045, hl: .12, vane: '#6d5a48', k: .04 }); },
  gale(p) { dart(p, { len: .46, r: .017, head: '#dff1ff', hr: .055, hl: .16, vane: C.brass, k: .05 }); limb(p, '#bfe6ff', [[0, 0, -.62, .002, .002], [0, 0, -.3, .03, .012], [0, 0, -.2, .01, .01]], 4); },
  ball(p) { drum(p, C.stoneDark, 0, 0, 0, [[0, -.17], [.13, -.11], [.175, 0], [.13, .11], [0, .17]], 7); band(p, C.rope, 0, 0, 0, .178, .02, 7); },
  shell(p) { drum(p, C.ironDark, 0, 0, 0, [[0, -.25], [.17, -.17], [.24, -.02, C.iron], [.2, .14, C.ironDark], [.09, .22, C.bronze], [.07, .29, C.bronze]], 8); for (const t of [0, 1, 2, 3]) block(spun(p, .23 * Math.sin(t * TAU / 4), -.02, .23 * Math.cos(t * TAU / 4), t * TAU / 4), C.bronze, 0, 0, 0, .07, .13, .04, { bevel: .012 }); drum(p, HOT, 0, .29, 0, [[.03, 0], [.045, .04], [0, .13]], 4); },
  siege(p) { drum(p, C.ironDark, 0, 0, 0, [[0, -.3], [.21, -.2], [.29, 0], [.24, .18], [.1, .28, C.bronze], [0, .34, C.bronze]], 9); ringOf(5, .27, (x, z, t) => block(spun(p, x, .02, z, t, -.1), HOT, 0, 0, 0, .06, .24, .05, { bevel: .015 })); for (let i = 0; i < 3; i++) limb(spun(p, 0, 0, 0, 0, 0, i * TAU / 3), i ? HOT : PALE, [[.06, .02, -.2, .07, .07], [.08, .03, -.44, .05, .05], [.02, .02, -.72, .004, .004]], 4); },
  slug(p) { spool(p, C.iron, [0, 0, -.12], [0, 0, .16], [[.05, 0], [.085, .06], [.08, .17], [0, .3]], 6, { foot: true }); spool(p, HOT, [0, 0, -.13], [0, 0, -.36], [[.05, 0], [.03, .1], [0, .24]], 4); },
  shard(p) { limb(p, C.steel, [[0, 0, -.15, .012, .02], [.02, 0, -.02, .065, .025], [0, .01, .2, .003, .003]], 4); limb(p, HOT, [[0, .015, -.22, .003, .003], [0, .012, -.04, .02, .014], [0, .01, .06, .004, .004]], 3); },
  jet(p) { limb(p, WATER, [[0, 0, -.5, .02, .02], [0, 0, -.1, .1, .09], [0, 0, .3, .14, .12], [0, 0, .52, .03, .03, FOAM]], 5); for (const s of sides) limb(p, FOAM, [[s * .1, .03, .3, .03, .03], [s * .17, .05, .0, .02, .02], [s * .2, .02, -.24, .003, .003]], 3); },
  ice(p) { spool(p, ICE, [0, 0, -.2], [0, 0, .3], [[.03, 0], [.09, .14], [.06, .32], [0, .52]], 5, { foot: true }); for (const s of sides) spool(p, '#79bcdc', [s * .05, .02, -.16], [s * .14, .04, .06], [[.02, 0], [.04, .08], [0, .24]], 4); },
  bee(p) { for (const [z0, c] of [[-.15, '#33271d'], [-.05, '#e2a332'], [.03, '#33271d'], [.1, '#caa04a']]) limb(p, c, [[0, 0, z0 - .03, .045, .04], [0, 0, z0 + .03, .062, .055], [0, 0, z0 + .07, .045, .042]], 5); shard(spun(p, 0, 0, -.18, 0, -Math.PI / 2), '#241b16', .018, .09, 3); for (const s of sides) plate(spun(p, s * .03, .05, .02, 0, -1.25, -s * .5), '#dcebec', [[0, 0], [s * .06, .0], [s * .1, .14], [s * .03, .17]], .008, { bevel: 0 }); },
  wasp(p) { limb(p, '#2c2225', [[0, 0, .02, .05, .05], [0, .01, .14, .075, .07], [0, 0, .24, .05, .05, '#c9803a']], 6); limb(p, '#c9803a', [[0, 0, .02, .018, .018], [0, 0, -.1, .07, .065], [0, -.03, -.24, .055, .05, '#2c2225'], [0, -.1, -.38, .004, .004, '#e2d6bb']], 6); for (const s of sides) { plate(spun(p, s * .04, .06, .12, 0, -1.35, -s * .62), '#e0d3c0', [[0, 0], [s * .06, -.02], [s * .13, .2], [s * .05, .26]], .008, { bevel: 0 }); limb(p, '#e2d6bb', [[s * .03, -.02, .24, .014, .014], [s * .02, -.03, .32, .002, .002]], 3); } },
  venom(p) { SHOTS.wasp(p); drum(p, '#ffc46a', 0, -.06, -.26, [[0, -.05], [.05, 0], [0, .05]], 5); },
  seed(p) { seeded(group(p, 0, .02, -.06), .13, 9, '#e8dfca'); spool(p, '#6d4a34', [0, 0, 0], [0, 0, .2], [[.02, 0], [.035, .08], [0, .2]], 5, { foot: true }); },
  pod(p) { drum(spun(p, 0, 0, 0, 0, Math.PI / 2), C.oakDark, 0, -.1, 0, [[.04, -.06], [.1, 0], [.11, .12], [.07, .24], [0, .34, C.steel]], 7, { foot: true }); band(spun(p, 0, 0, 0, 0, Math.PI / 2), C.brass, 0, 0, 0, .112, .014, 7); for (let i = 0; i < 4; i++) limb(spun(p, 0, 0, -.1, 0, 0, i * TAU / 4), '#efe6d0', [[.03, .03, 0, .03, .01], [.12, .12, -.14, .05, .012], [.15, .15, -.26, .004, .004]], 3); },
  bloom(p) { for (let i = 0; i < 6; i++) limb(spun(p, 0, 0, .06, 0, 0, i * TAU / 6), i % 2 ? '#e6d3a0' : '#f3e9cd', [[0, .02, .1, .02, .014], [0, .12, -.02, .055, .016], [0, .13, -.18, .04, .012], [0, .2, -.32, .004, .004]], 3); drum(p, '#fff2cf', 0, 0, .06, [[0, -.07], [.075, 0], [0, .1]], 6); },
  net(p) { hoopUp(p, C.steel, .2, .018, 9); for (let i = 0; i < 4; i++) { const t = i * TAU / 8; pole(p, '#e9dcb8', [.2 * Math.sin(t), .2 * Math.cos(t), 0], [-.2 * Math.sin(t), -.2 * Math.cos(t), -.0], .009, .009, 3); } hoopUp(group(p, 0, 0, -.03), '#e9dcb8', .11, .01, 8); ringOf(4, .22, (x, y) => drum(p, C.stoneLight, x, y - .02, .01, [[.0, -.02], [.035, .02], [0, .06]], 4)); },
  dragnet(p) { const g = group(p); g.scale.setScalar(1.35); SHOTS.net(g); drum(p, '#fff2cf', 0, 0, 0, [[0, -.07], [.06, 0], [0, .07]], 6); },
};
function jaws(p, r, teeth, { plateC = C.ironDark, core = C.brass, glow = false } = {}) {
  drum(p, plateC, 0, 0, 0, [[r, 0], [r, .05, C.iron], [r * .86, .08, C.iron], [r * .78, .05], [r * .3, .06], [r * .26, .12, core], [0, .14, glow ? '#a5ffbe' : core]], teeth);
  ringOf(teeth, r * .92, (x, z, t, i) => shard(spun(p, x, .05, z, t, -.35), i % 2 ? C.steel : C.bone, r * .11, r * .5, 4, { waist: .15 }));
}
const TRAPS = {
  // A noose, a bent stick, four pegs.
  snare(p) { band(p, C.rope, 0, .05, 0, .3, .028, 9); ringOf(4, .36, (x, z, t) => pole(p, C.oak, [x * .9, 0, z * .9], [x * 1.12, .22, z * 1.12], .035, .02, 5), .4); for (let i = 0; i < 5; i++) limb(spun(p, 0, .02, 0, i * 1.3), i % 2 ? '#7d5a3a' : '#5a4a32', [[0, 0, .05, .05, .01], [.02, .03, .18, .08, .012], [0, .02, .33, .004, .004]], 3); },
  flip(p) { block(p, C.oakDark, 0, .05, 0, .78, .1, .62, { bevel: .025 }); block(p, C.raw, 0, .13, .02, .66, .06, .5, { bevel: .02 }).rotation.x = -.12; for (const s of sides) { block(p, C.iron, s * .26, .16, 0, .09, .05, .6, { bevel: .012 }); drum(spun(p, s * .42, .1, -.26, 0, 0, Math.PI / 2), C.steel, 0, -.06, 0, [[.06, 0], [.08, .06], [.06, .12]], 6, { foot: true }); } limb(p, C.steel, [[-.18, .2, .3, .03, .03], [-.12, .2, .46, .03, .03], [.12, .2, .46, .03, .03], [.18, .2, .3, .03, .03]], 4, [0, 1, 0]); },
  upend(p) { TRAPS.flip(p); ringOf(4, .5, (x, z, t) => limb(spun(p, 0, 0, 0, t), C.steel, [[0, .06, .34, .06, .05], [0, .12, .56, .055, .05], [0, .4, .62, .006, .006]], 4), TAU / 8); drum(p, '#a5ffbe', 0, .16, 0, [[.09, 0], [.06, .04], [0, .05]], 6); },
  great(p) { const g = group(p); g.scale.setScalar(1.7); TRAPS.upend(g); band(g, C.brass, 0, .05, 0, .62, .04, 10); },
  jaw(p) { jaws(p, .32, 8); },
  mine(p) { jaws(p, .36, 9, { glow: true }); band(p, C.brass, 0, .05, 0, .37, .02, 9); },
};
const IMPACTS = {
  // Splinters standing where a shaft went in.
  splinter(p) { for (let i = 0; i < 6; i++) shard(spun(p, .12 * Math.sin(i * 1.05), 0, .12 * Math.cos(i * 1.05), i * 1.05, .75 + .3 * wave(i)), i % 2 ? C.rawPale : EARTH, .07, .5 + .4 * wave(i + 3), 3, { waist: .15 }); },
  pierce(p) { for (let i = 0; i < 7; i++) shard(spun(p, 0, .05, 0, i * TAU / 7, 1.05 + .3 * wave(i)), i % 2 ? '#bfe6ff' : '#f2fbff', .055, .8 + .5 * wave(i + 3), 3, { waist: .12 }); },
  // Thrown earth: slabs tipped outward round a dark hole.
  crater(p) { drum(p, EARTH_DARK, 0, 0, 0, [[.62, .02], [.4, .05], [0, .03]], 8); for (let i = 0; i < 9; i++) { const t = i * TAU / 9 + .2 * wave(i), k = .22 + .16 * wave(i + 2); block(spun(p, .62 * Math.sin(t), .1, .62 * Math.cos(t), t, .7), i % 3 ? EARTH : C.stoneDark, 0, .05, 0, k * 1.3, k * 1.5, .1, { top: [.5, .6], bevel: .02 }); } for (let i = 0; i < 5; i++) shard(spun(p, .2 * Math.sin(i * 1.3), 0, .2 * Math.cos(i * 1.3), i * 1.3, .5), EARTH, .1, .7 + .5 * wave(i), 4, { waist: .2 }); },
  scorch(p) { IMPACTS.crater(p); for (let i = 0; i < 6; i++) limb(spun(p, 0, 0, 0, i * TAU / 6 + .3), i % 2 ? HOT : '#f2541c', [[0, 0, .3, .12, .08], [.05, .4, .42, .13, .08], [0, .9 + .4 * wave(i), .3, .006, .006, PALE]], 3); },
  spall(p) { for (let i = 0; i < 9; i++) limb(spun(p, 0, .06, 0, i * TAU / 9, -.15 - .3 * wave(i)), i % 2 ? C.steel : HOT, [[0, 0, .2, .02, .01], [0, 0, .55, .06, .012], [0, 0, 1.0 + .2 * wave(i), .003, .003]], 3); },
  splash(p) { for (let i = 0; i < 8; i++) limb(spun(p, 0, 0, 0, i * TAU / 8), i % 2 ? WATER : FOAM, [[0, 0, .3, .13, .05], [0, .36, .5, .12, .05], [0, .7 + .3 * wave(i), .78, .06, .04, FOAM], [0, .66 + .3 * wave(i), .96, .006, .006]], 3); band(p, FOAM, 0, .04, 0, .9, .05, 11); },
  frost(p) { for (let i = 0; i < 11; i++) { const t = i * 2.4, r = .85 * Math.sqrt((i + .5) / 11); shard(spun(p, r * Math.sin(t), 0, r * Math.cos(t), t, .3 + .7 * r), i % 3 ? ICE : FOAM, .1, .5 + .5 * wave(i) - .3 * r, 4, { waist: .2 }); } },
  sting(p) { for (let i = 0; i < 6; i++) limb(spun(p, 0, .3, 0, i * TAU / 6, .3 - .6 * (i % 2)), i % 2 ? '#ffc46a' : '#7a8f3a', [[0, 0, .1, .05, .05], [.08, .05, .4, .07, .06], [.0, .16, .72, .004, .004]], 3); },
  spark(p) { for (let i = 0; i < 6; i++) { const g = spun(p, 0, .06, 0, i * TAU / 6 + .2 * wave(i)); plate(spun(g, 0, 0, 0, Math.PI / 2, 0, 0), i % 2 ? '#d9b0ff' : '#f5eaff', [[-.1, 0], [-.42, .1], [-.36, -.02], [-.74, .06 + .2 * wave(i)], [-1.0, .0], [-.66, -.03], [-.68, -.08], [-.3, -.06]], .05, { bevel: 0 }); } },
  burn(p) { for (let i = 0; i < 8; i++) limb(spun(p, 0, .08, 0, i * TAU / 8), i % 2 ? '#fff4c8' : '#ffcb45', [[0, 0, .16, .05, .012], [0, 0, i % 2 ? .6 : 1, .002, .002]], 3); drum(p, '#fff4c8', 0, .1, 0, [[.16, 0], [.08, .1], [0, .12]], 8); },
  bloom(p) { for (let i = 0; i < 9; i++) limb(spun(p, 0, 0, 0, i * TAU / 9), i % 2 ? '#f3e9cd' : '#d9bf86', [[0, .1, .12, .05, .02], [0, .34, .5, .16, .025], [0, .3, .86, .1, .02], [0, .12, 1.06, .004, .004]], 3); for (let i = 0; i < 7; i++) limb(spun(p, 0, .2, 0, i * TAU / 7 + .3), '#fff6de', [[0, .1, .1, .02, .02], [0, .6, .3, .07, .02], [0, .9, .34, .003, .003]], 3); },
  snag(p) { band(p, '#e9dcb8', 0, .1, 0, .95, .035, 10); band(p, '#e9dcb8', 0, .24, 0, .55, .03, 8); for (let i = 0; i < 8; i++) { const t = i * TAU / 8; pole(p, '#e9dcb8', [.95 * Math.sin(t), .1, .95 * Math.cos(t)], [0, .36, 0], .025, .025, 3); if (i % 2) drum(p, C.stoneLight, .98 * Math.sin(t), .02, .98 * Math.cos(t), [[.06, 0], [.1, .08], [.04, .18]], 5); } },
};
const FORM_SHOT = { sling: 'stone', longbow: 'arrow', lance: 'lance', repeater: 'bolt', gale: 'gale', cannon: 'ball', mortar: 'shell', siege: 'siege', scatter: 'slug', shrapnel: 'slug', fountain: 'jet', frost: 'ice', glacier: 'ice', torrent: 'jet', surge: 'jet',
  hive: 'bee', queen: 'bee', legion: 'bee', hornet: 'wasp', venom: 'venom', dandelion: 'seed', skyburst: 'pod', petalfall: 'bloom', net: 'net', dragnet: 'dragnet' };
const FORM_IMPACT = { sling: 'splinter', longbow: 'splinter', repeater: 'splinter', gale: 'splinter', lance: 'pierce', cannon: 'crater', mortar: 'crater', siege: 'scorch', scatter: 'spall', shrapnel: 'spall', trap: 'splinter', carpet: 'spall', mineline: 'spall', flip: 'crater', upend: 'crater',
  fountain: 'splash', torrent: 'splash', surge: 'splash', frost: 'frost', glacier: 'frost', hive: 'sting', queen: 'sting', legion: 'sting', hornet: 'sting', venom: 'sting', shroom: 'spark', storm: 'spark', skybolt: 'spark', coil: 'spark', overload: 'spark', mirror: 'burn', lens: 'burn', sunlance: 'burn', prism: 'burn', spectrum: 'burn',
  dandelion: 'bloom', skyburst: 'bloom', petalfall: 'bloom', net: 'snag', dragnet: 'snag' };
export const shotLook = (form, kind) => kind === 'spike' ? 'shard' : /^(boomerang|ultCone)/.test(kind ?? '') ? null : FORM_SHOT[form] ?? null;
export const trapLook = (form, great = false) => ({ flip: 'flip', upend: great ? 'great' : 'upend', carpet: 'jaw', mineline: 'mine' })[form] ?? 'snare';
export const impactLook = form => FORM_IMPACT[form] ?? null;
export const SHOT_IDS = Object.freeze(Object.keys(SHOTS)), TRAP_IDS = Object.freeze(Object.keys(TRAPS)), IMPACT_IDS = Object.freeze(Object.keys(IMPACTS));
const make = (name, table, ground) => id => cached(name + ':' + id, () => { if (!Object.hasOwn(table, id)) throw new RangeError('Unknown ' + name + ' ' + id); const p = group(); table[id](p); return geometryOf(p, ground); });
export const makeShotGeometry = make('shot5', SHOTS, false);
export const makeTrapGeometry = make('trap5', TRAPS, true);
export const makeImpactGeometry = make('impact5', IMPACTS, false);
