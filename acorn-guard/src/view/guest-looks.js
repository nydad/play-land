import { digSpot } from '../sim/guests.js';
import { routes as routesOf } from '../sim/world.js';
import { towerColors } from '../ui/icons.js';

// 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): what the view and the HUD share about the guests' looks. Pure (no THREE, no DOM), so
// the 3D field, the minimap and the world pins read one copy, and tests can call it.

// The soil of a worm's split, a badger's dirt and its tunnel line; the snow of a beetle's ball; the pale lime of a frog's throat before a tower paints it.
export const SOIL = 0x7a5236, SNOW = 0xf4f7fb, SAC_PALE = 0xd8f5b0;
export const SOIL_CSS = '#7a5236';
// 청개구리: its throat sac wears the colour of the tower family it took (e.tint), the family's own map colour (ui/icons.js towerColors), so the sac,
// the minimap dot and the build card agree. A family with no colour (a new tower) keeps the pale throat.
export const SAC = Object.freeze(Object.fromEntries(Object.entries(towerColors).map(([family, css]) => [family, parseInt(css.slice(1), 16)])));
export const sacColor = family => family == null ? SAC_PALE : SAC[family] ?? SAC_PALE;

// The road rows of a board, once per board (sim/world.js routes: what sim/guests.digSpot walks).
const boards = new WeakMap();
export function routesFor(map) {
  let r = boards.get(map);
  if (!r) boards.set(map, r = routesOf(map));
  return r;
}
// 오소리: where a badger on road `pathId` stops to dig ({ d, x, z }), the sim's own sim/guests.digSpot over the roads and sites open now, so the
// field's 삽 mark, the minimap and the world pin stand where the badger will. Kept per road, open roads and open sites (a hash of which are
// open: a few strings a frame at most).
const spots = new WeakMap();
export function digSpotAt(routes, s, pathId) {
  if (!routes?.get(pathId)) return null;
  let open = 0;
  for (let i = 0; i < s.plots.length; i++) if (s.plots[i].open) open = (open * 31 + i + 1) | 0;
  const key = pathId + '|' + s.openPaths.join(',') + '|' + open;
  let memo = spots.get(routes);
  if (!memo) spots.set(routes, memo = new Map());
  let spot = memo.get(key);
  if (!spot) {
    spot = digSpot({ paths: routes, s, plotById: { values: () => s.plots } }, pathId);
    memo.set(key, spot);
  }
  return spot;
}
// The dig spots to show: one per road, of the badgers on the field (live: true; digging and dig, the furthest one's progress 0..1) and of the
// next wave's badger squad (the forecast row's `dig`, sim/waves.js preview, else worked out here). Fills `out` with pooled rows and returns the count.
export function digPins(s, routes, out) {
  let n = 0;
  const add = (pathId, spot, live, digging, dig) => {
    for (let i = 0; i < n; i++) {
      const p = out[i];
      if (p.pathId !== pathId) continue;
      p.live ||= live; p.digging ||= digging; p.dig = Math.max(p.dig, dig);
      return;
    }
    const p = out[n] ?? (out[n] = { pathId: '', x: 0, z: 0, live: false, digging: false, dig: 0 });
    n++;
    p.pathId = pathId; p.x = spot.x; p.z = spot.z; p.live = live; p.digging = digging; p.dig = dig;
  };
  for (const e of s.enemies) {
    if (e.type !== 'badger' || e.breach) continue;
    const spot = digSpotAt(routes, s, e.pathId);
    if (spot) add(e.pathId, spot, true, !!e.digging, e.dig ?? 0);
  }
  for (const row of s.wave?.preview ?? []) for (const g of row.squads ?? []) {
    if (g.enemy !== 'badger') continue;
    const spot = g.dig ?? digSpotAt(routes, s, row.pathId);
    if (spot) add(row.pathId, spot, false, false, 0);
  }
  return n;
}
