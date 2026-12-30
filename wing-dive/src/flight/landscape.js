import * as T from 'three';
import { Batch, Solids, Horizon, random } from './terrain-batch.js';
import { landRow, crag, launchRock, stoneSpan } from './terrain-rocks.js';
import { platform, viaduct, tower, portalBeacons, cityBlock } from './terrain-spans.js';
import { grove } from './terrain-wild.js';
import { plan, decorate } from './terrain-district.js';
import { outcrop } from './terrain-outcrops.js';
import { terrainMaterials } from './terrain-materials.js';

// Dominant lighting at midday, sunset, temperate coast, afterglow,
// red sunrise, bright afternoon, maple season, and northern lights.
// The sun points TOWARDS the light source from the flight corridor.
export const LIGHTS = [
  [0.6, 0.67, -0.44, 0xfff1d2, 0xe5f3ff, 0x9eafcc, 0xc4e1fa],
  [-0.8, 0.38, -0.54, 0xffd699, 0xffe4cc, 0xdf8360, 0xffc49b],
  [-0.59, 0.6, -0.48, 0xfff7d8, 0xc7eaff, 0x97b6bd, 0xbeddee],
  [0.53, 0.25, -0.8, 0xffb675, 0xebbfea, 0xaa719b, 0xf6b6ad],
  [-0.71, 0.53, -0.44, 0xffe1b2, 0xffe9fc, 0xc6c4e2, 0xd0dffa],
  [0.68, 0.41, -0.61, 0xffd7a6, 0xffefdd, 0xe2ab80, 0xffd2b1],
  [0.75, 0.5, -0.46, 0xffe3ab, 0xffefd2, 0xc19871, 0xefd3bf],
  [-0.56, 0.58, -0.66, 0xb5ebff, 0xc5cafb, 0x6690c8, 0x6288c6],
].map(([x, y, z, sunColor, sky, ground, fog]) => {
  const len = Math.hypot(x, y, z);
  return { sun: [x / len, y / len, z / len], sunColor, sky, ground, fog };
});

export const TERRAIN_FILES = [
  'wing-terrain-granite.webp',
  'wing-terrain-lichen.webp',
  'wing-terrain-forest.webp',
  'wing-terrain-town.webp',
];

export class Landscape {
  constructor(scene, world, assets, quality = 0, sky = null) {
    const w = world;
    const root = (this.root = new T.Group());
    const light = LIGHTS[w.theme];
    scene.add(root);
    const bake = new Horizon(w, light.sun);
    const paint = (this.paint = terrainMaterials(w, assets, TERRAIN_FILES, light, bake, sky));
    const lean = quality >= 2;
    const city = w.theme === 3;
    const n = w.length;
    // Reserve only the buffers used by this biome. Foliage and buildings
    // use independent quads, while neighbouring rock facets share vertices.
    const bare = w.theme === 1 || w.theme === 7;
    const alpine = w.theme === 0 || w.theme === 6;
    const density = alpine ? 27 : w.theme === 4 ? 6 : w.theme === 2 ? 18 : 10;
    const rocks = (this.rocks = new Batch(city ? 0 : n * (lean ? (bare ? 26 : 24) : bare ? 41 : 36)));
    const river = (this.river = new Batch(city ? 0 : n * 2, false, 5.2));
    const crown = new Batch(city || bare ? 0 : n * (lean ? 7 : density * 1.4), true, 2);
    const flora = (this.flora = new Batch(city || bare ? 0 : n * density * (lean ? 0.72 : 1), false, 1.5));
    const masonry = city ? (lean ? 24 : 31) : bare ? 2 : w.theme === 6 ? (lean ? 8 : 11) : lean ? 5 : 8;
    const town = (this.town = new Solids(n * masonry, false, city ? 1.5 : 2.1));
    const rng = random(110237 + w.theme);
    const sites = plan(w);
    const end = w.length + (city ? 660 : 420);
    const step = city ? 8 : 4;
    let row = null,
      span = 0,
      solid = 0;
    for (let s = -32; s <= end; s += step) {
      if (s === -32 || s % 64 === 0) {
        for (const batch of [rocks, river, flora, town]) batch.station(s);
      }
      if (s === -32) {
        if (!city) launchRock(w, rocks, rng);
        else town.block(0, w.start.y - 95, -23, 35, 93.4, 37, 0xc6c3c1, 5, 0xa99683, 25);
        platform(w, town);
      }
      if (city) cityBlock(w, town, s / step, step, rng, lean);
      else {
        row = landRow(w, rocks, river, s, row, lean);
        const site = sites[Math.round(s / 64)];
        if (s % 8 === 0) grove(w, flora, crown, rocks, s, rng, lean, site);
        if (site && s === site.s) {
          if (site.type === 'stacks' || w.theme === 1 || w.theme === 7) outcrop(w, rocks, site, lean);
          else decorate(w, town, site, lean);
        }
      }
      while (span < w.spans.length && w.spans[span].s < s + step) {
        const a = w.spans[span++];
        if (a.kind === 'arch') {
          stoneSpan(w, rocks, a, rng, lean);
          portalBeacons(town, a);
        } else viaduct(w, town, a, rng, lean);
      }
      while (solid < w.solids.length && w.solids[solid].s < s + step) {
        const a = w.solids[solid++];
        if (a.kind === 'tower') tower(town, a.x, a.y, a.s, a.w, a.h, a.d, a.id, true);
        else crag(rocks, w, rng, a.x, a.y - a.h, a.s, a.w, a.d, a.h, a, lean);
      }
    }
    const meshes = paint.materials;
    const rockGeo = rocks.build(root, meshes.land, true);
    const townGeo = town.build(root, meshes.town);
    bake.bake(rockGeo);
    bake.bake(townGeo);
    if (crown.count)
      bake.bake({
        index: { array: crown.index.subarray(0, crown.count) },
        attributes: { position: { array: crown.xyz.subarray(0, crown.vertices * 3) } },
      });
    river.build(root, meshes.water);
    flora.build(root, meshes.flora);
    this.update(0, 0, null, quality);
  }
  update(s, time, camera, quality = 0) {
    const visibility = [1120, 926, 748, 560][quality] || 840;
    const { uniforms } = this.paint;
    uniforms.clock.value = time;
    uniforms.visibleRange.value = visibility;
    uniforms.quality.value = quality;
    this.rocks.window(s, visibility);
    this.river.window(s, visibility);
    this.town.window(s, visibility);
    this.flora.window(s, visibility * 0.7);
  }
  dispose() {
    this.paint.dispose();
    for (const b of [this.rocks, this.river, this.flora, this.town]) b.dispose();
    this.root.removeFromParent();
    this.root.clear();
  }
}
