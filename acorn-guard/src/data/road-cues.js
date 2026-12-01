// v2.1 road colours (북 blue, 동 pink, 서 mint, 남 violet; playtest: "어느 쪽에서 오는지"). The ground
// chevrons, the burrow markers, the minimap and the edge arrows paint a road the same colour, so "the blue
// road" means one thing everywhere.
// The side of the barn each road's burrow is on: the one place its name is written (the briefing, the notices, the minimap pins,
// the todo line and a wave's tip all read it).
export const ROAD_SIDES = Object.freeze({ N: '북쪽', E: '동쪽', W: '서쪽', S: '남쪽' });
export const ROAD_TINTS = Object.freeze({ N: 0x4db8ff, E: 0xff6fae, W: 0x3fd6a8, S: 0xa98bff });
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
