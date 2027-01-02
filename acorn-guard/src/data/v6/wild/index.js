// 6.0.0 새 동물과 숲의 장난감 (docs/V6.md section 20; the binding spec is ANIMALS.md of the study). One door, one file a thing, so that whoever builds one never
// touches the lines of another. Read only under s.run.v6, as c.v6.wild in the sim and v6Of(s).wild in the view and the UI.
//   on     false: the thing does not exist. No wave brings it (data/v6/wild/places.js), no rule asks it, nothing of it is drawn. It is set to true by the change
//          that finishes the thing; a test turns it on by itself: createSim({ data: { V6: { wild: { ...V6.wild, ball: { ...V6.wild.ball, on: true } } } } }).
//   text   every word a player can read about it.
//   row    (an animal) its row of data/enemies.js; the sim knows its rules by row.wild.
import { BALL } from './ball.js';
import { PLANK } from './plank.js';
import { SPIDER } from './spider.js';
import { FOX } from './fox.js';
import { TIGER } from './tiger.js';
import { TREE } from './tree.js';
import { ICE } from './ice.js';
import { PLACES } from './places.js';

// ball, plank: what a horde does together (a group's `trick`). spider, fox, tiger: species. tree, ice: things of the forest that stand on a road (`spots`).
export const THINGS = ['ball', 'plank', 'spider', 'fox', 'tiger', 'tree', 'ice'];
export const WILD = Object.freeze({ ball: BALL, plank: PLANK, spider: SPIDER, fox: FOX, tiger: TIGER, tree: TREE, ice: ICE, places: PLACES });
// Is thing `key` played under the rule set v6?
export const wildOn = (v6, key) => v6?.wild?.[key]?.on === true;
