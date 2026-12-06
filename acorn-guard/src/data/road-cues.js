import { SITE_BASE } from './endless-forest.js';
// v2.1 road colours (북 blue, 동 pink, 서 mint, 남 violet; playtest: "어느 쪽에서 오는지"). The ground
// chevrons, the burrow markers, the minimap and the edge arrows paint a road the same colour, so "the blue
// road" means one thing everywhere.
// The side of the barn each road's burrow is on: the one place its name is written (the briefing, the notices, the minimap pins,
// the todo line and a wave's tip all read it).
// 3.4.0 the endless forest's four new roads take the landmark beside their clearing (솔숲 pines, 꽃밭 flowers, 풍차 the windmill, 버섯 the mushroom
// rings) and a tint of their own (lime, peach, teal, bark: CIE76 ΔE ≥ 22 from each other, from the story four, the animals' red, the crate's gold
// and the trunk's cream). Then one alias row per other burrow site (Nx and Nn are the north road's: 북쪽), from SITE_BASE, so every reader that
// looks a road up by its path id (the notices, the minimap pins, the todo line) names and paints a moved burrow as its road. The key order is
// N, E, W, S, NE, SW, NW, SE, then the aliases.
const ROAD_NAMES = { N: '북쪽', E: '동쪽', W: '서쪽', S: '남쪽', NE: '솔숲', SW: '꽃밭', NW: '풍차', SE: '버섯' };
const TINTS = { N: 0x4db8ff, E: 0xff6fae, W: 0x3fd6a8, S: 0xa98bff, NE: 0xb6e35a, SW: 0xffb07a, NW: 0x35b9c9, SE: 0xb98a5e };
const withSites = table => Object.freeze({ ...table, ...Object.fromEntries(Object.entries(SITE_BASE).filter(([id]) => !(id in table)).map(([id, road]) => [id, table[road]])) });
export const ROAD_SIDES = withSites(ROAD_NAMES);
export const ROAD_TINTS = withSites(TINTS);
const ROAD_CSS = Object.fromEntries(Object.entries(ROAD_TINTS).map(([id, c]) => [id, '#' + c.toString(16).padStart(6, '0')]));
// The CSS colour of a road (the minimap redraws it several times a second: no new strings).
export const roadColor = id => ROAD_CSS[id] ?? '#fff1cd';
// v2.2: a stretch that several roads share after they meet wears chevrons of this colour (no single road's).
export const SHARED_TINT = 0xfff1cd;

// v2.1: the roads in play. `forecast` gets the roads of the next wave while it is on its way (build,
// countdown, the briefing, or its countdown running during a fight); `live` the roads animals are on now
// (the gold toad is a bonus, not a threat). Both are caller-owned Sets, refilled on every call.
export function roadsInPlay(s, forecast, live) {
  forecast.clear();
  live.clear();
  const phase = s.phase === 'perk' ? s.suspended?.phase : s.phase, w = s.wave;
  if (phase === 'build' || phase === 'countdown' || phase === 'chapterIntro' || (phase === 'wave' && w.nextIn != null))
    for (const row of w.preview) forecast.add(row.pathId);
  if (phase === 'wave' || phase === 'countdown')
    for (const e of s.enemies) if (e.hp > 0 && e.type !== 'toad') live.add(e.pathId);
}
