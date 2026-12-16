// 3.8.0 봄숲: the bots' build orders for 2부 (sim/bot.js buildOrders), [plotId, family, branch] per board and stage, on the sites each stage opens on
// that board (data/garrisons.js is 1부's). A first value, tuned at the gates. A stage plays a 1부 strength stage, so by its end the bot holds the
// orders 1부's bot holds there: stage 2 (strength 3) takes four, 1부 stage 2's pair and stage 3's, on sites the stage's open heads pass (the
// brief's C2 fountain answers no head before the south road, so it went); stages 3 and 4 take two each. The bot skips an order whose site rests.
import { CROSSING_PLOT } from './layout.js';
import { GARRISONS as ACT2 } from './acts/act2.js';
import { GARRISONS as ACT3 } from './acts/act3.js';
import { GARRISONS as ACT4 } from './acts/act4.js';

const STAGE1 = [['N3', 'sling', 'B'], [CROSSING_PLOT.N, 'shroom', 'B']];
const STAGE4 = [['S2', 'shroom', 'A'], ['H3', 'fountain', 'A']];
export const SPRING_GARRISONS = Object.freeze({
  ew: Object.freeze({ 1: STAGE1, 2: [['H1', 'sling', 'A'], ['A1', 'trap', 'B'], ['F1', 'cannon', 'A'], ['W2', 'hive', 'B']],
    3: [['B1', 'hive', 'B'], ['W3', 'shroom', 'A']], 4: STAGE4, ...ACT2.ew, ...ACT3.ew, ...ACT4.ew }),
  we: Object.freeze({ 1: STAGE1, 2: [['W3', 'sling', 'A'], ['B1', 'hive', 'B'], ['F1', 'cannon', 'A'], ['W2', 'cannon', 'A']],
    3: [['H1', 'sling', 'A'], ['C1', 'shroom', 'A']], 4: STAGE4, ...ACT2.we, ...ACT3.we, ...ACT4.we }),
});
