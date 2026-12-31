// 5.2.0 the pictures of the workshop (src/ui/v5/workshop.js). Runs in the dev server's page:
//   const m = await import('/tools/v5-shop-sheet.js'); await m.items(); await m.heroes(); await m.barns()  ->  webp data urls
// items(): the seventeen things of data/v5/shop.js and the cone that pays for them, ACROSS a row, PX each (src/ui/v5/shop/items.webp). Drawn here, not from the field's rigs: on a phone
// they are three times as large as on his shoulder.  heroes(): the leader in every pair of clothes, from the model that walks the field (shop/hero.webp).
// barns(): the barn at its six sizes, from the field's own model (shop/barn.webp).
import * as THREE from 'three';
import { makeHero } from '../src/art/hero.js';
import { makeBarn } from '../src/art/village.js';
import { group, oval, box, cyl, rod, profile, hoop, sweep, piece, MAT, TAU } from '../src/art/geo.js';
import { secretArt } from '../src/ui/v5/secret-art.js';
import { SHELVES, WEARS } from '../src/data/v5/shop.js';

export const PX = 168, ACROSS = 6;
const GOLD = '#ffc94e', BRASS = '#d79a3e', WOOD = '#9a6238', DARK = '#5a3620', LEAF = '#7f9a45', IRON = '#6f7480', CREAM = '#fff2d8';
const petal = (p, c, x, y, z, r = .05) => { for (let i = 0; i < 5; i++) oval(p, c, x + r * Math.cos(i * TAU / 5), y, z + r * Math.sin(i * TAU / 5), r * .72, r * .45, r * .72, 10, 6); oval(p, GOLD, x, y + r * .4, z, r * .5, r * .4, r * .5, 8, 6); };
const acorn = (p, x, y, z, k = 1, tilt = 0, nut = '#c9803a') => {
  const g = group(p, x, y, z); g.rotation.set(tilt * .6, 0, tilt); g.scale.setScalar(k);
  profile(g, nut, 0, -.34, 0, [[0, 0], [.05, .02], [.17, .12], [.235, .27], [.235, .38]], 20, MAT.nut);
  profile(g, DARK, 0, .02, 0, [[.275, 0], [.285, .06], [.22, .17], [.09, .235], [0, .24]], 20); rod(g, DARK, [0, .2, 0], [.03, .36, 0], .035, .028, 8); return g;
};
const flame = (p, x, y, z, k = 1) => { const f = (c, r, h, m) => profile(p, c, x, y, z, [[0, 0], [r * .7, h * .1], [r, h * .3], [r * .62, h * .62], [r * .2, h * .86], [0, h]], 14, m); f('#ff6a1c', .19 * k, .56 * k, MAT.clay); f('#ffb02e', .125 * k, .38 * k, MAT.litNut); f('#fff0b0', .07 * k, .2 * k, MAT.amber); };
function log(p, x, y, z, len, r, turn = 0) { const g = group(p, x, y, z); g.rotation.y = turn; const bark = cyl(g, '#7d4c2c', 0, 0, 0, r, r, len, 14); bark.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const e = cyl(g, '#e6b777', 0, 0, s * len / 2, r * .88, r * .88, .02, 14); e.rotation.x = Math.PI / 2; const c = cyl(g, '#c48a4a', 0, 0, s * (len / 2 + .008), r * .45, r * .45, .02, 12); c.rotation.x = Math.PI / 2; } return g; }
const TONE = { lone: '#2f5d8c', backroll: '#a63c22', markshare: '#8a6420', spores: '#4c7a33', afterglow: '#6c2f52' };
function tome(p, id, picture) {
  const c = TONE[id], g = group(p); g.rotation.set(-.12, -.42, .06);
  box(g, CREAM, .02, 0, 0, .66, .9, .2, .02); box(g, c, 0, 0, .125, .78, 1.02, .06, .025); box(g, c, 0, 0, -.125, .78, 1.02, .06, .025);
  const spine = cyl(g, c, -.37, 0, 0, .15, .15, 1.02, 16); spine.scale.z = 1.02; spine.scale.x = .5;
  for (const y of [-.34, .34]) { const b = cyl(g, BRASS, -.375, y, 0, .158, .158, .07, 16, MAT.metal); b.scale.x = .52; }
  for (const x of [.33, -.24]) for (const y of [-.45, .45]) box(g, BRASS, x, y, .16, .12, .12, .02, .008, MAT.metal);
  const t = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), new THREE.MeshBasicMaterial({ map: picture, transparent: true, toneMapped: false })); t.position.set(.045, 0, .165); g.add(t);
  rod(g, '#d2503a', [.12, -.5, .02], [.17, -.66, .1], .03, .03, 6);
}
const THINGS = {
  pin(p) { const g = group(p); g.rotation.set(.1, -.3, .18); acorn(g, 0, 0, 0, 1.35, 0, GOLD).traverse(o => { if (o.isMesh) o.material = MAT.metal; }); hoop(g, GOLD, 0, .06, 0, .4, .03, MAT.metal); oval(g, '#fff6d8', .13, -.1, .27, .05, .09, .03); },
  boots(p) { for (const [x, z, r] of [[-.24, -.1, .22], [.2, .1, -.2]]) { const g = group(p, x, -.42, z); g.rotation.y = r - .35; oval(g, '#2f79d2', 0, .12, .12, .2, .15, .33, 18, 12); box(g, '#1d3a68', 0, .02, .1, .36, .07, .6, .03); profile(g, '#3f8ae6', 0, .1, -.05, [[.17, 0], [.17, .25], [.19, .5]], 20); profile(g, '#f3fbff', 0, .56, -.05, [[.19, 0], [.225, .05], [.21, .14], [.15, .15]], 20); oval(g, '#cfe6ff', -.09, .2, .3, .03, .05, .05); } },
  feather(p) { const g = group(p, 0, -.2, 0); g.rotation.y = -.25; oval(g, '#8a5430', 0, -.06, 0, .34, .2, .3, 20, 12); hoop(g, '#5f371d', 0, -.1, 0, .31, .035); for (const [a, k] of [[-.75, .85], [-.18, 1.1], [.42, 1]]) { const dx = Math.sin(a), dy = Math.cos(a), at = (t, w, c) => [dx * t * k * .86, .02 + dy * t * k * .86, .06 - .12 * t * t, w * k, .02, c]; sweep(g, '#ffffff', [at(0, .03), at(.18, .1), at(.5, .15), at(.72, .13, '#e6f3ff'), at(.78, .125, '#3f86d8'), at(.95, .07, '#3f86d8'), at(1.05, .01, '#2a62ac')], 10, [dy, -dx, .3]); rod(g, '#d9c8a6', [0, .02, .05], [dx * k * .7, dy * k * .7, .03], .014, .008, 5); } oval(g, GOLD, 0, -.02, .28, .085, .085, .05, 14, 10, MAT.metal); },
  basket(p) { profile(p, '#c88f4c', 0, -.52, 0, [[0, 0], [.3, 0], [.38, .2], [.42, .46]], 22); for (let i = 0; i < 4; i++) hoop(p, i % 2 ? '#a86f35' : '#dba864', 0, -.46 + i * .13, 0, .325 + i * .03, .032); hoop(p, '#8a5628', 0, -.04, 0, .43, .055); for (let i = 0; i < 12; i++) { const a = i / 11 * Math.PI, b = (i + 1) / 11 * Math.PI; if (i < 11) rod(p, '#a86f35', [.42 * Math.cos(a), -.04 + .56 * Math.sin(a), 0], [.42 * Math.cos(b), -.04 + .56 * Math.sin(b), 0], .034, .034, 7); }
    for (const [x, z, c, y] of [[-.22, .14, '#ff8fc0', .06], [.2, .18, '#fff', .07], [0, .02, '#ffd84f', .16], [.24, -.12, '#c58bff', .1], [-.2, -.14, '#ff6f5e', .11], [.02, .28, '#8fd0ff', .02]]) petal(p, c, x, y, z, .095); for (const [x, z] of [[-.34, .08], [.36, .05], [.1, .34], [-.1, .32]]) oval(p, LEAF, x, 0, z, .1, .03, .06); },
  pinwheel(p) { const g = group(p); g.rotation.set(.05, -.28, .12); rod(g, WOOD, [0, -.72, -.05], [0, .16, -.05], .035, .03, 8); ['#ff7fb4', '#ffd84f', '#66c4ff', '#93dd6d'].forEach((c, i) => { const v = group(g, 0, .16, 0); v.rotation.z = i * Math.PI / 2 + .3; const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(.5, 0); s.quadraticCurveTo(.52, .26, .3, .34); s.lineTo(0, 0); piece(v, new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .008, bevelThickness: .008 }), c, 0, 0, 0); const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(.5, 0); f.lineTo(.22, .1); f.lineTo(0, 0); piece(v, new THREE.ExtrudeGeometry(f, { depth: .03, bevelEnabled: false }), '#ffffff', 0, 0, .03); }); oval(g, GOLD, 0, .16, .07, .065, .065, .05, 12, 8, MAT.metal); },
  purse1(p) { profile(p, '#b06a35', 0, -.55, 0, [[0, 0], [.3, .02], [.42, .2], [.4, .42], [.24, .62], [.2, .68], [.3, .82]], 22); hoop(p, GOLD, 0, .1, 0, .235, .045, MAT.metal); rod(p, GOLD, [.2, .1, .14], [.32, -.12, .3], .02, .02, 6, MAT.metal); acorn(p, -.1, .38, .06, .6, .35); acorn(p, .16, .4, .02, .55, -.4); acorn(p, .44, -.4, .26, .62, -1.1); acorn(p, -.46, -.42, .2, .56, 1.2); box(p, '#8a4d24', 0, -.22, .41, .26, .24, .03, .02); },
  hammer(p) { const g = group(p); g.rotation.set(.05, -.45, -.62); rod(g, WOOD, [0, -.72, 0], [0, .42, 0], .06, .05, 10); for (const y of [-.58, -.48, -.38]) hoop(g, '#5a2f1a', 0, y, 0, .06, .022); box(g, IRON, 0, .44, 0, .62, .3, .3, .05, MAT.metal); box(g, '#9aa2b2', .33, .44, 0, .08, .34, .34, .03, MAT.metal); box(g, '#9aa2b2', -.33, .44, 0, .08, .34, .34, .03, MAT.metal); hoop(g, GOLD, 0, .27, 0, .07, .03, MAT.metal); },
  early1(p) { const g = group(p, 0, -.28, 0); g.rotation.set(.42, -.18, 0); box(g, '#7a3320', 0, -.06, 0, 1.18, .05, .82, .02); for (const s of [-1, 1]) { const q = group(g, s * .28, .02, 0); q.rotation.z = -s * .16; box(q, CREAM, 0, 0, 0, .54, .09, .74, .03); for (let i = 0; i < 4; i++) box(q, '#c0a67a', 0, .048, -.22 + i * .14, .36, .006, .03); } const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .12 : .28; star[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } const st = piece(p, new THREE.ExtrudeGeometry(star, { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02 }), '#ffd768', 0, .34, .1, MAT.litNut); st.rotation.set(0, -.25, .1); for (const [x, y, r] of [[-.36, .16, .035], [.38, .22, .045], [.26, .58, .028], [-.26, .54, .04]]) oval(p, '#ffe7a0', x, y, .1, r, r, r, 8, 6, MAT.amber); },
  latch(p) { const g = group(p); g.rotation.y = -.35; for (const x of [-.36, 0, .36]) box(g, x ? '#8b5631' : '#9c6439', x, 0, -.08, .34, 1.12, .12, .02); for (const y of [-.4, .4]) { box(g, IRON, 0, y, .01, 1.1, .13, .06, .02, MAT.metal); for (const x of [-.42, 0, .42]) oval(g, '#a9b0bd', x, y, .05, .04, .04, .03, 8, 6, MAT.metal); } box(g, BRASS, -.3, 0, .06, .16, .28, .12, .02, MAT.metal); box(g, BRASS, .34, 0, .06, .16, .28, .12, .02, MAT.metal); const b = cyl(g, GOLD, .02, 0, .1, .06, .06, .98, 14, MAT.metal); b.rotation.z = Math.PI / 2; rod(g, GOLD, [.0, 0, .1], [.0, -.2, .2], .04, .05, 10, MAT.metal); oval(g, GOLD, 0, -.22, .21, .07, .07, .07, 12, 8, MAT.metal); },
  lamp(p) { const g = group(p, 0, -.3, 0); g.rotation.y = -.55; for (const [x, y] of [[-.38, 0], [0, 0], [.38, 0], [-.19, .31], [.19, .31]]) log(g, x, y, 0, .9, .185); for (const z of [-.24, .24]) for (const [a, b] of [[[-.6, -.02], [-.32, .5]], [[-.32, .5], [.32, .5]], [[.32, .5], [.6, -.02]]]) rod(g, '#d8b06a', [...a, z], [...b, z], .03, .03, 7); flame(p, .03, .22, .05, 1.2); },
  bell(p) { const g = group(p); g.rotation.y = -.3; for (const s of [-1, 1]) rod(g, WOOD, [s * .52, -.66, 0], [s * .46, .58, 0], .07, .06, 9); box(g, '#8b5631', 0, .6, 0, 1.24, .14, .18, .03); profile(g, GOLD, 0, -.34, 0, [[.4, 0], [.38, .05], [.28, .24], [.24, .5], [.17, .66], [0, .7]], 26, MAT.metal); hoop(g, BRASS, 0, -.32, 0, .4, .045, MAT.metal); hoop(g, BRASS, 0, .06, 0, .265, .022, MAT.metal); rod(g, IRON, [0, .34, 0], [0, .56, 0], .05, .05, 8, MAT.metal); oval(g, IRON, 0, -.44, 0, .1, .1, .1, 12, 8, MAT.metal); },
  yard(p) { const g = group(p, 0, -.32, 0); g.rotation.y = -.42; cyl(g, '#6c8a3c', 0, -.1, 0, .74, .68, .14, 28, new THREE.MeshLambertMaterial({ vertexColors: true })); cyl(g, '#6a4629', 0, -.2, 0, .68, .56, .12, 28); for (const [z, xs] of [[-.44, [-.4, -.14, .14, .4]], [.0, [-.62, .62]]]) for (const x of xs) { box(g, '#c08a52', x, .14, z, .1, .42, .07, .02); const top = piece(g, new THREE.ConeGeometry(.075, .1, 4), '#a8713f', x, .4, z); top.rotation.y = Math.PI / 4; } for (const y of [.06, .24]) { rod(g, '#a8713f', [-.5, y, -.44], [.5, y, -.44], .03, .03, 7); for (const s of [-1, 1]) rod(g, '#a8713f', [s * .5, y, -.44], [s * .64, y, .1], .03, .03, 7); } for (const [x, z, c] of [[-.3, .3, '#ffd84f'], [.32, .34, '#ff8fc0'], [.02, .46, '#fff']]) petal(g, c, x, .0, z, .06); acorn(g, -.02, .1, .02, .6, .3); },
};
// The coin of the workshop: a pine cone, its scales in rows, each a little open.
THINGS.cone = p => { const g = group(p); g.rotation.set(.12, .2, -.28); oval(g, '#5d3219', 0, 0, 0, .3, .52, .3, 18, 12); const R = 9; for (let r = 0; r < R; r++) { const t = r / (R - 1), y = -.5 + t * 1, w = .44 * Math.sin(.42 + 2.35 * (1 - t) ** .82) + .05, n = r > R - 3 ? 5 : 9; for (let i = 0; i < n; i++) { const a = (i + (r % 2) * .5) * TAU / n, s = group(g, w * Math.sin(a) * .8, y, w * Math.cos(a) * .8); s.rotation.set(0, a, 0); const k = .62 + .5 * w; const o = oval(s, r % 2 ? '#a9672f' : '#b87539', 0, 0, .03, .15 * k, .055, .19 * k, 12, 8); o.rotation.x = -.62; const e = oval(s, '#f0bd72', 0, .062 * k, .175 * k, .085 * k, .032, .06 * k, 10, 6); e.rotation.x = -.62; } } rod(g, DARK, [0, .5, 0], [.05, .74, 0], .05, .04, 8); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = s * (.5 + i * .16); rod(g, i % 2 ? '#6f9a3c' : '#8cb44c', [0, .56, -.05], [.52 * Math.sin(a), .56 + .34 * Math.cos(a), -.12 + .05 * i], .022, .008, 5); } };
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function picture(id) { const c = document.createElement('canvas'); c.width = c.height = 256; const i = await load('data:image/svg+xml,' + encodeURIComponent(secretArt(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '))); c.getContext('2d').drawImage(i, 0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function studio(w, h, k = 3) {
  const canvas = document.createElement('canvas'), gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  gl.setSize(w * k, h * k, false); gl.setClearColor(0, 0); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.25; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; return { canvas, gl };
}
function lit(scene, reach = 1.4) {
  scene.add(new THREE.HemisphereLight(0xffe6c4, 0x4a3a58, 1.35));
  for (const [c, k, x, y, z] of [[0xffdca6, 3.3, -3, 4.4, 4], [0xff9a5a, 2.4, 3.4, 2.5, -4], [0x9db4ff, .7, 4, 1, 3]]) {
    const l = new THREE.DirectionalLight(c, k); l.position.set(x * reach, y * reach, z * reach); scene.add(l);
    if (z === 4) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: .1, far: 20 * reach }); l.shadow.bias = -.0006; l.shadow.normalBias = .02; }
  }
}
const shade = o => o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } });
export async function items() {
  const all = [...SHELVES.flatMap(s => s.items.map(i => ({ id: i.id, shelf: s.id }))), { id: 'cone' }], sheet = document.createElement('canvas'), out = sheet.getContext('2d'), { canvas, gl } = studio(PX, PX, 4); sheet.width = ACROSS * PX; sheet.height = Math.ceil(all.length / ACROSS) * PX; out.imageSmoothingQuality = 'high';
  const cam = new THREE.PerspectiveCamera(20, 1, .1, 50); cam.position.set(0, 1.55, 5.3);
  for (const [n, { id, shelf }] of all.entries()) {
    const scene = new THREE.Scene(), hold = group(scene); lit(scene);
    if (shelf === 'book') tome(hold, id, await picture(id)); else THINGS[id](hold);
    const box3 = new THREE.Box3().setFromObject(hold), mid = box3.getCenter(new THREE.Vector3()), dim = box3.getSize(new THREE.Vector3()); hold.position.sub(mid); const k = 1.5 / Math.max(dim.x, dim.y * 1.02, .1), top = new THREE.Group(); top.add(hold); top.scale.setScalar(k); scene.add(top); shade(top);
    cam.lookAt(0, 0, 0); gl.render(scene, cam); out.drawImage(canvas, (n % ACROSS) * PX, Math.floor(n / ACROSS) * PX, PX, PX);
  }
  gl.dispose(); return sheet.toDataURL('image/webp', .88);
}
// None, each alone, each pair: the order src/ui/v5/faces.js wornArt counts in.
export const DRESS = [[], ...WEARS.map(id => [id]), ...WEARS.flatMap((a, i) => WEARS.slice(i + 1).map(b => [a, b]))];
export async function heroes({ w = 236, h = 240, yaw = -.62, q = .86 } = {}) {
  const across = 4, sheet = document.createElement('canvas'), out = sheet.getContext('2d'), { canvas, gl } = studio(w, h, 3); sheet.width = across * w; sheet.height = Math.ceil(DRESS.length / across) * h; out.imageSmoothingQuality = 'high';
  const cam = new THREE.PerspectiveCamera(17, w / h, .1, 60);
  for (const [n, worn] of DRESS.entries()) {
    const rig = makeHero(), scene = new THREE.Scene(), wear = Object.fromEntries(worn.map(id => [id, true])), at = { t: .4, heroStage: 0, ...wear }; rig.update(1 / 60, at); rig.update(3, at); lit(scene, 1.6);
    // From above he shows it over his head; here it has to lean out from behind him.
    if (wear.pinwheel) { rig.parts.pinwheel.scale.setScalar(0); const j = group(rig.root, -.66, 1.02, -.1); j.rotation.set(0, -yaw, .34); j.scale.setScalar(.6); THINGS.pinwheel(j); }
    rig.root.rotation.y = yaw; scene.add(rig.root); shade(rig.root); cam.position.set(.05, 1.4, 6.25); cam.lookAt(.05, .8, 0); gl.render(scene, cam); out.drawImage(canvas, (n % across) * w, Math.floor(n / across) * h, w, h);
  }
  gl.dispose(); return sheet.toDataURL('image/webp', q);
}
export async function barns({ w = 520, h = 408, q = .82, far = 1.1, look = 3.15, dress = grown } = {}) {
  const across = 3, sheet = document.createElement('canvas'), out = sheet.getContext('2d'), { canvas, gl } = studio(w, h, 2.5); sheet.width = across * w; sheet.height = 2 * h; out.imageSmoothingQuality = 'high';
  const cam = new THREE.PerspectiveCamera(20, w / h, .1, 160);
  for (let n = 0; n < 6; n++) {
    const scene = new THREE.Scene(), rig = makeBarn(), hold = new THREE.Group(); rig.update(1, { hpFrac: 1, t: 0 }); hold.add(rig.root); await dress(hold, n, rig); scene.add(hold); shade(hold); lit(scene, 6);
    cam.position.set(0, look + 5.4 * far, 26 * far); cam.lookAt(0, look, 0); gl.render(scene, cam); out.drawImage(canvas, (n % across) * w, Math.floor(n / across) * h, w, h);
  }
  gl.dispose(); return sheet.toDataURL('image/webp', q);
}
// What each size adds round the barn (data/v5/shop.js BARN_STEPS): a fence, pots and lamps, a loft, a weathervane, gold on the roof.
function grown(p, n) {
  // (Lambert: the light from behind would lie on flat ground as a glare.)
  const soil = new THREE.MeshLambertMaterial({ vertexColors: true });
  cyl(p, '#4c5a2a', 0, -.16, .4, 5.1, 5.3, .3, 48, soil).scale.z = .82; cyl(p, '#8a6038', 0, -.02, 3.4, 1.5, 1.7, .06, 32, soil).scale.z = 1.05;
  if (n >= 1) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = s * (.44 + i * .2), at = r => [r * Math.sin(a), r * Math.cos(a)], [x, z] = at(4.75), post = group(p, x, 0, z * .86); post.rotation.y = a; box(post, '#c9935a', 0, .5, 0, .3, 1.05, .14, .04); const tip = piece(post, new THREE.ConeGeometry(.21, .26, 4), '#b27a45', 0, 1.14, 0); tip.rotation.y = Math.PI / 4;
    if (i < 5) { const b = s * (.44 + (i + 1) * .2); for (const y of [.36, .76]) rod(p, '#a8713f', [x, y, z * .86], [4.75 * Math.sin(b), y, 4.75 * Math.cos(b) * .86], .07, .07, 8); } }
  if (n >= 2) for (const s of [-1, 1]) {
    const post = group(p, s * 1.95, 0, 4.05); rod(post, IRON, [0, 0, 0], [0, 2.1, 0], .08, .06, 10); cyl(post, IRON, 0, .06, 0, .2, .28, .14, 14); cyl(post, '#4a4f5c', 0, 2.12, 0, .2, .2, .08, 12); oval(post, '#ffcf6a', 0, 2.38, 0, .2, .25, .2, 14, 10, MAT.amber); profile(post, '#4f7f6c', 0, 2.58, 0, [[.32, 0], [.2, .16], [.05, .26], [0, .3]], 14);
    const pot = group(p, s * 3.05, 0, 3.75); profile(pot, '#b65f38', 0, 0, 0, [[0, 0], [.34, 0], [.46, .5], [.54, .52], [.54, .66], [.42, .66]], 20); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; petal(pot, ['#ff8fc0', '#ffd84f', '#ffffff', '#ff7a5c'][i % 4], .3 * Math.cos(a), .86 + .12 * (i % 2), .3 * Math.sin(a), .13); oval(pot, LEAF, .42 * Math.cos(a + .4), .7, .42 * Math.sin(a + .4), .2, .06, .12); } petal(pot, '#ffd84f', 0, 1.08, 0, .15);
  }
  if (n >= 3) { const g = group(p, 0, 4.72, 2.72); box(g, '#a8683c', 0, .34, 0, 1.36, 1, 1.3, .05); for (const s of [-1, 1]) { const r = box(g, '#c9553a', s * .44, 1.02, .08, 1.16, .16, 1.66, .05); r.rotation.z = -s * .72; } rod(g, '#7a3324', [0, 1.4, -.7], [0, 1.4, .95], .09, .09, 8); const w = cyl(g, CREAM, 0, .42, .64, .4, .4, .1, 24); w.rotation.x = Math.PI / 2; const l = cyl(g, '#ffd071', 0, .42, .69, .31, .31, .04, 24, MAT.amber); l.rotation.x = Math.PI / 2; box(g, CREAM, 0, .42, .73, .06, .62, .04); box(g, CREAM, 0, .42, .73, .62, .06, .04); box(g, '#7d4c2c', 0, -.2, .74, 1.1, .2, .3, .04); for (const x of [-.36, 0, .36]) petal(g, x ? '#ff8fc0' : '#ffd84f', x, -.06, .82, .11); }
  if (n >= 4) { const g = group(p, 0, 6.2, 0), c = n >= 5 ? GOLD : IRON, m = MAT.metal; rod(g, c, [0, -.3, 0], [0, 1.2, 0], .07, .05, 10, m); for (const [dx, dz] of [[.42, 0], [-.42, 0]]) { rod(g, c, [0, .46, 0], [dx, .46, dz], .035, .035, 7, m); oval(g, c, dx, .46, dz, .08, .08, .08, 10, 8, m); } const v = group(g, 0, 1.05, 0); v.rotation.y = -.25; rod(v, c, [-.95, 0, 0], [.75, 0, 0], .05, .05, 8, m); const tip = piece(v, new THREE.ConeGeometry(.17, .34, 4), c, .9, 0, 0, m); tip.rotation.z = -Math.PI / 2; box(v, c, -.92, 0, 0, .3, .34, .05, .02, m); const a = acorn(v, 0, .46, 0, .92, 0, c); a.traverse(o => { if (o.isMesh) o.material = m; }); }
  if (n >= 5) { for (const [y, r] of [[4.02, 3.24]]) { const h = hoop(p, GOLD, 0, y, 0, r, .1, MAT.metal); h.geometry.dispose(); h.geometry = paintedRing(r); } for (let i = -3; i <= 3; i++) if (i) { const a = i * .24; acorn(p, 3.4 * Math.sin(a), 3.94, 3.4 * Math.cos(a), .6, 0, GOLD).traverse(o => { if (o.isMesh) o.material = MAT.metal; }); } for (const s of [-1, 1]) oval(p, GOLD, s * 1.95, 2.95, 4.05, .1, .14, .1, 10, 8, MAT.metal); }
}
const paintedRing = r => { const o = piece(group(), new THREE.TorusGeometry(r, .09, 10, 96).rotateX(Math.PI / 2), GOLD, 0, 0, 0); return o.geometry; };
