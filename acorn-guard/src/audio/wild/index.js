// 6.0.0 the new things, heard (docs/V6.md section 20): one file a thing, this one door. Each: { limits: { name: [starts, window s] }, effects: { name(synth, arg) },
// cues: { eventType(play, e, state) }, loop?(play, rows, state) every frame while it is on the field and the picture moves }. play(name, at { x, z }, priority, arg).
import { THINGS } from '../../data/v6/wild/index.js';
import { BALL_SOUND } from './ball.js';
import { PLANK_SOUND } from './plank.js';
import { SPIDER_SOUND } from './spider.js';
import { FOX_SOUND } from './fox.js';
import { TIGER_SOUND } from './tiger.js';
import { TREE_SOUND } from './tree.js';
import { ICE_SOUND } from './ice.js';

const SOUND = { ball: BALL_SOUND, plank: PLANK_SOUND, spider: SPIDER_SOUND, fox: FOX_SOUND, tiger: TIGER_SOUND, tree: TREE_SOUND, ice: ICE_SOUND };
const all = key => Object.assign({}, ...Object.values(SOUND).map(s => s[key]));
export const WILD_EFFECTS = all('effects'), WILD_LIMITS = all('limits');
const CUES = all('cues');
export const wildHeard = (e, play, state) => { CUES[e.type]?.(play, e, state); };
export const wildLoops = (play, state) => { for (const key of THINGS) if (state.wild?.[key]?.length) SOUND[key].loop?.(play, state.wild[key], state); };
