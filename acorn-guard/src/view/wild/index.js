// 6.0.0 the new things on the field (sim/wild, docs/V6.md section 20): one layer a thing, one file a layer, this one door. view/index.js calls it in a flagged run only.
// A layer: class { constructor(kit), event(e, s, clock), update(rows, s, dt, routes, clock, source), reset() }. `rows` are the thing's live rows (s.wild[key], possibly []).
// It is made the first time its thing is on the field or says something, and only if the thing is on.
import { THINGS, wildOn } from '../../data/v6/wild/index.js';
import { v6Of } from '../../data/v6/index.js';
import { Kit } from './kit.js';
import { BallFx } from './ball.js';
import { PlankFx } from './plank.js';
import { SpiderFx } from './spider.js';
import { FoxFx } from './fox.js';
import { TigerFx } from './tiger.js';
import { TreeFx } from './tree.js';
import { IceFx } from './ice.js';

const LAYERS = { ball: BallFx, plank: PlankFx, spider: SpiderFx, fox: FoxFx, tiger: TigerFx, tree: TreeFx, ice: IceFx };
// Whose event is it: the first word of its name.
const WHOSE = { ball: 'ball', plank: 'plank', thread: 'spider', spiderling: 'spider', tangle: 'spider', fox: 'fox', tiger: 'tiger', tree: 'tree', ice: 'ice' };
const NONE = [];

export class WildFx {
  constructor(at) { this.kit = new Kit(at); this.made = new Map(); }
  of(key) { let l = this.made.get(key); if (!l) this.made.set(key, l = new LAYERS[key](this.kit)); return l; }
  reset() { for (const l of this.made.values()) l.reset(); this.kit.clear(); }
  event(e, s, clock) {
    const key = WHOSE[e.type] ?? WHOSE[/^[a-z]+/.exec(e.type)?.[0]];
    if (key && wildOn(v6Of(s), key)) this.of(key).event(e, s, clock);
  }
  update(s, dt, routes, clock, source) {
    const v6 = v6Of(s);
    if (!this.made.size && !s.wild) return;
    for (const key of THINGS) {
      const rows = s.wild?.[key];
      if (wildOn(v6, key) && (rows || this.made.has(key))) this.of(key).update(rows ?? NONE, s, dt, routes, clock, source);
    }
    this.kit.update(dt);
    this.kit.flush();
  }
  dispose() { this.kit.dispose(); }
}
