// 6.0.0 the new things' shapes (docs/V6.md section 20). One file a thing; this is the one door. `WILD_MODELS` are bodies of art/enemies.js (with their radius), the leader's rig is
// built by art/bosses.js, and everything else is a prop: makeWildGeometry(name), one merged, vertex-coloured geometry, made once and only when it is first asked for.
import { cached } from '../rig.js';
import { group, geometryOf } from '../geo.js';
import { BALL_PROPS } from './ball.js';
import { PLANK_PROPS } from './plank.js';
import { SPIDER_MODELS, SPIDER_PROPS, SPIDER_RADIUS } from './spider.js';
import { FOX_MODELS, FOX_PROPS, FOX_RADIUS } from './fox.js';
import { TIGER_PROPS } from './tiger.js';
import { TREE_PROPS } from './tree.js';
import { ICE_PROPS } from './ice.js';

export { tiger } from './tiger.js';
export const WILD_MODELS = { ...SPIDER_MODELS, ...FOX_MODELS }, WILD_RADIUS = { ...SPIDER_RADIUS, ...FOX_RADIUS };
export const WILD_PROPS = { ...BALL_PROPS, ...PLANK_PROPS, ...SPIDER_PROPS, ...FOX_PROPS, ...TIGER_PROPS, ...TREE_PROPS, ...ICE_PROPS };
function build(name) {
  if (!Object.hasOwn(WILD_PROPS, name)) throw new RangeError('Unknown prop ' + name);
  const p = group();
  WILD_PROPS[name](p);
  return geometryOf(p, false);   // (false: a prop keeps its own origin)
}
export const makeWildGeometry = name => cached('wild:' + name, () => build(name));
