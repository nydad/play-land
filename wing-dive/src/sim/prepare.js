import { settlement } from './settlement.js';
import { orthophoto } from './fields.js';
import { buildTerrain } from './mesh.js';
import { World } from './world.js';
import { bindRelief, Relief } from './dem.js';
import { BIOMES } from './biomes.js';

export function surveySite(id, dem, shade) {
  const info = BIOMES[id];
  const world = bindRelief(new World(id), new Relief(dem));
  const mesh = buildTerrain(world.relief, shade);
  const { features, paths } = settlement(world, shade);
  const photo = orthophoto(world, features, paths, info);
  return { world, features, mesh, photo, info };
}
