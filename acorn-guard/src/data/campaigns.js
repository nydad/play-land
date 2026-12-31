// 3.8.0 the campaign frame (SEQUEL F1): 1부 '겨울 곳간' and 2부 '봄숲 이야기' are two campaigns of the story mode. 2부 is s.mode === 'story' with
// s.run.campaign === 'spring'; there is no third mode. Pure data and accessors: the sim reads c.rules (createSim sets it), the UI and the view read
// rulesOf(s) and boardOf(s). Every winter value is the constant it names, and its data are the live 1부 objects, so a 1부 or endless run reads
// exactly what it read before (tests/campaign-freeze.test.mjs). This file is 1부 input on every winter run: freeze-check hashes it.
import { mix } from './mix.js';   // the data-layer mix, not sim/world.js (an import cycle: see mix.js)
import { MAP } from './map.js';
import { ENDLESS_MAP } from './endless-forest.js';
import { WAVES } from './waves.js';
import { CHAPTERS } from './chapters.js';
import { TUNING } from './tuning.js';
import { TOAD, WAVE, PERK_RULE } from './constants.js';
import { STORY_STAGES, actTitle } from './late.js';
import { SURPRISE_FROM } from './omens.js';
import { SPRING_MAPS, SPRING_SALT, boardOfPaths } from './spring/layout.js';
import { SPRING_WAVES } from './spring/waves.js';
import { SPRING_CHAPTERS, springActTitle } from './spring/chapters.js';
import { SPRING_TUNING } from './spring/tuning.js';
import { SPRING_STRENGTH } from './spring/standin.js';
import { V5_RULES } from './v5/tuning.js';
import { stageOf } from './v5/stages.js';
import { HOARD_MAP, HOARD_WAVES, HOARD_CHAPTERS, HOARD_TUNING, HOARD } from './hoard.js';

// stages: how many a campaign has; built: the last stage this version contains (3.8.0 builds 2부 act 1; 3.9.0 sets 12, 4.0.0 16); final: the stage
// whose clear wins the run.
export const CAMPAIGNS = Object.freeze({
  winter: Object.freeze({ id: 'winter', stages: STORY_STAGES, built: STORY_STAGES, final: STORY_STAGES,
    data: Object.freeze({ MAP, WAVES, CHAPTERS, TUNING }),
    late: true, adapt: true, omens: true, visitors: true, gifts: 'winter', toadFrom: TOAD.storyFrom,
    champ: Object.freeze({ wave: WAVE.champFrom }), keystoneFrom: PERK_RULE.keystoneFrom,
    surprises: Object.freeze({ wanted: SURPRISE_FROM, ambush: SURPRISE_FROM, affix: SURPRISE_FROM }),
    deal: false, zones: false, bars: false, events: false, snow: true, strength: null }),
  spring: Object.freeze({ id: 'spring', stages: 16, built: 16, final: 16,
    acts: Object.freeze([[1, 4], [5, 8], [9, 12], [13, 16]]),
    data: Object.freeze({ WAVES: SPRING_WAVES, CHAPTERS: SPRING_CHAPTERS, TUNING: SPRING_TUNING, adapt: false }),
    late: false, adapt: false, omens: false, visitors: false,
    gifts: Object.freeze({ stages: Object.freeze([5, 9, 13]), keystone: Object.freeze([9, 13]) }), keystoneFrom: 10,
    toadFrom: 6, champ: Object.freeze({ stage: 6 }), surprises: Object.freeze({ wanted: 10, ambush: 11, affix: 14 }),
    deal: true, zones: true, bars: true, events: true, gear: true, snow: false,
    strength: SPRING_STRENGTH }),
  hoard: Object.freeze({ id: 'hoard', stages: 1, built: 1, final: 1,
    data: Object.freeze({ MAP: HOARD_MAP, WAVES: HOARD_WAVES, CHAPTERS: HOARD_CHAPTERS, TUNING: HOARD_TUNING, adapt: false, jackpots: false }),
    late: false, adapt: false, omens: false, visitors: false, gifts: null, toadFrom: 99, champ: Object.freeze({ stage: 99 }), keystoneFrom: 99,
    surprises: Object.freeze({ wanted: 99, ambush: 99, affix: 99 }), deal: false, zones: false, bars: false, events: false, snow: false, strength: null,
    // The one-stage trial (data/hoard.js): the acorns in the barn are the purse and the life, and a thief runs home with what it took.
    hoard: HOARD, look: 'hoard:dusk', levels: Object.freeze([1, 1.5]), sells: false, rush: false, fever: false, lucky: false, stars: false, waveBonus: false, advice: false,
    skills: Object.freeze({ ult: 99 }) }),
  // 5.0.0 본편 (docs/V5.md): 다섯 판이 저마다 한 판이다. data는 첫 판의 것이고 createSim이 고른 판의 것을 쓴다 (v5/stages.js stageOf).
  v5: Object.freeze({ id: 'v5', stages: 1, built: 1, final: 1, data: stageOf(1).data,
    late: false, adapt: false, omens: false, visitors: false, gifts: null, toadFrom: 99, champ: Object.freeze({ stage: 99 }), keystoneFrom: 99,
    surprises: Object.freeze({ wanted: 99, ambush: 99, affix: 99 }), deal: false, zones: false, bars: false, events: false, snow: false, strength: null,
    v5: V5_RULES, rush: false, fever: false, lucky: false, stars: false, advice: false, skills: Object.freeze({ ult: 1, honey: 1 }) }),
});
export const campaignOf = s => s?.mode !== 'story' ? null : ['spring', 'hoard', 'v5'].includes(s.run?.campaign) ? s.run.campaign : 'winter';
export const rulesOf = s => CAMPAIGNS[campaignOf(s) ?? 'winter'];
// The barn's alarm (the red edge, the pin to the barn, the bell): below 30 of its health; in the trial, a low stock with an animal on its last stretch.
export const barnDanger = s => { const h = rulesOf(s).hoard; return h ? s.money < h.low && s.enemies.some(e => !e.home && e.hp > 0 && e.d > h.near) : s.barn.hp < 30; };
// The 1부 stage whose tiers, story health and windows a stage plays (SEQUEL §4 F5, §5): the stage itself in 1부 and endless.
export const strengthAt = (rules, chapter) => rules.strength ? rules.strength[chapter - 1] : chapter;
export const strengthOf = s => strengthAt(rulesOf(s), s.chapter);
// `runSeed` is the stored s.run.seed (seedFor(seed)), never createSim's argument.
export const orderOf = runSeed => mix(runSeed, 0, SPRING_SALT.order) < 0.5 ? 'ew' : 'we';
export const boardOf = s => s.mode === 'endless' ? ENDLESS_MAP : campaignOf(s) === 'spring' ? SPRING_MAPS[orderOf(s.run.seed)] : campaignOf(s) === 'hoard' ? HOARD_MAP : campaignOf(s) === 'v5' ? stageOf(s.stage5).data.MAP : MAP;
// The act line of a stage: 1부's (data/late.js actTitle: '3막 · …', none for stages 1-8) or 2부's ('2부 · 1막 · 눈 녹는 개울').
export const actTitleOf = (s, stage = s.chapter) => campaignOf(s) === 'spring' ? springActTitle(stage) : actTitle(stage);
// 3.8.0 봄숲: the sites that rest on the board a 2부 stage plays (dealOf: no dealt head in reach), drawn grey; none elsewhere. 4.0.0: the live board,
// found by the state's open heads (layout.js boardOfPaths: a burrow move changes them mid-stage; memoised).
const NONE = Object.freeze([]);
export const restingSites = s => campaignOf(s) === 'spring' && s.chapter <= rulesOf(s).built ? boardOfPaths(s.run.seed, s.chapter, s.openPaths).resting : NONE;
// The end of a 3.8.0 run: victory, or a stage clear that waits for the next update (s.run.waitFor). The bot and every tool stop on it.
export const runOver = s => s.phase === 'victory' || (s.phase === 'chapterClear' && !!s.run?.waitFor);
