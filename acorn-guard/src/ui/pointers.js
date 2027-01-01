import { MAP } from '../data/map.js';
import { roadColor, roadsInPlay } from '../data/road-cues.js';
import { road as roadName } from './briefing.js';
import { el, visible, flag, label } from './dom.js';
import './pointers.css';

// v2.1 edge arrows (TODO §4). When the recommended pad is off screen, a gold arrow on the screen edge points
// at it; while a wave is on its way, a small arrow in each forecast road's colour points at that road's
// burrow. Arrows keep clear of the HUD controls (`keepOut`: skill buttons, minimap, wave row) and of each
// other. The world layer's own pins (boss, crate, ...) share edgeSpot() so nothing piles up on an edge.

const rotations = Array.from({ length: 361 }, (_, i) => 'rotate(' + (i - 180) + 'deg)');
// The HUD an edge arrow must not cover, measured a few times a second (it moves: the tray opens, skill
// buttons come and go, notices drop in): the top row (acorns, level, barn, sound and pause), the skill buttons
// (not the tray's own), the minimap, the streak gauges, the wave row and the notices.
export function measureKeepOut(nodes, out) {
  out.length = 0;
  for (const n of nodes) {
    const r = n.getBoundingClientRect();
    if (r.width && r.height) out.push(r);
  }
  return out;
}
// An arrow's footprint around its badge's centre: the badge (radius r) and the arrowhead, whose tip reaches
// `reach` px toward the target. The head lies under the HUD when only the badge keeps clear (v2.1 review:
// an arrow under the forecast row pointed nowhere), so every test below uses the whole footprint.
const foot = { l: 0, r: 0, t: 0, b: 0 };
function footprint(dx, dy, r, reach) {
  const len = Math.hypot(dx, dy) || 1, tx = dx / len * reach, ty = dy / len * reach;
  foot.l = Math.min(-r, tx - 6); foot.r = Math.max(r, tx + 6);
  foot.t = Math.min(-r, ty - 6); foot.b = Math.max(r, ty + 6);
}
function blocked(x, y, keepOut, taken, r) {
  for (const b of keepOut)
    if (x + foot.r > b.left && x + foot.l < b.right && y + foot.b > b.top && y + foot.t < b.bottom) return true;
  for (const p of taken) if (Math.abs(x - p.x) < 2 * r + 2 && Math.abs(y - p.y) < 2 * r + 2) return true;
  return false;
}
// The free spot nearest `want` on an edge line (horizontal: y = at, x in [lo, hi]; else x = at, y in
// [lo, hi]): `want` itself or the first clear spot just past a keep-out rect or a taken spot. NaN if none.
function nearestFree(want, lo, hi, at, horizontal, keepOut, taken, r) {
  const n = keepOut.length, count = 2 * (n + taken.length);
  let best = NaN, gap = Infinity;
  for (let c = -1; c < count; c++) {
    let v = want;
    if (c >= 0) {
      const k = c >> 1, low = (c & 1) === 0;
      if (k < n) {
        const b = keepOut[k];
        v = horizontal ? (low ? b.left - foot.r : b.right - foot.l) : (low ? b.top - foot.b : b.bottom - foot.t);
      } else v = (horizontal ? taken[k - n].x : taken[k - n].y) + (low ? -2 * r - 2 : 2 * r + 2);
    }
    if (v < lo || v > hi || Math.abs(v - want) >= gap) continue;
    if (!blocked(horizontal ? v : at, horizontal ? at : v, keepOut, taken, r)) { best = v; gap = Math.abs(v - want); }
  }
  return best;
}
// Where the ray from the box centre toward (dx, dy) leaves the box [x0, x1] × [y0, y1], moved to a spot where
// the arrow (badge radius r, head reaching `reach` toward the target) clears every keep-out rect and the spots
// already taken: along that edge if a free spot lies within 30% of its length, else on a line just inside
// the controls that block it (the forecast row along the top of a phone, the minimap and the sound buttons
// on a landscape one), so the arrow stays near the side it points to. `out` receives { x, y }; returns false
// when there is no direction or no room.
export function edgeSpot(dx, dy, box, keepOut, taken, r, out, reach = r) {
  const { x0, x1, y0, y1 } = box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const k = Math.min(dx > 0 ? (x1 - cx) / dx : dx < 0 ? (x0 - cx) / dx : Infinity,
    dy > 0 ? (y1 - cy) / dy : dy < 0 ? (y0 - cy) / dy : Infinity);
  if (!Number.isFinite(k)) return false;
  footprint(dx, dy, r, reach);
  let x = Math.max(x0, Math.min(x1, cx + dx * k)), y = Math.max(y0, Math.min(y1, cy + dy * k));
  // A side edge runs vertically, the top and bottom edges horizontally.
  const side = Math.abs(dx) * (y1 - y0) >= Math.abs(dy) * (x1 - x0), slide = 0.3 * (side ? y1 - y0 : x1 - x0);
  for (let pass = 0; pass < 3; pass++) {
    const want = side ? y : x;
    const v = side ? nearestFree(y, y0, y1, x, false, keepOut, taken, r) : nearestFree(x, x0, x1, y, true, keepOut, taken, r);
    if (!Number.isNaN(v) && (pass === 2 || Math.abs(v - want) <= slide)) {
      if (side) y = v; else x = v;
      out.x = x;
      out.y = y;
      return true;
    }
    // Step inside past the rects that block this spot.
    let inward = side ? x : y;
    for (const b of keepOut) {
      if (x + foot.r <= b.left || x + foot.l >= b.right || y + foot.b <= b.top || y + foot.t >= b.bottom) continue;
      if (side) inward = dx > 0 ? Math.min(inward, b.left - foot.r) : Math.max(inward, b.right - foot.l);
      else inward = dy > 0 ? Math.min(inward, b.top - foot.b) : Math.max(inward, b.bottom - foot.t);
    }
    // Past the middle of the screen an arrow no longer reads as an edge marker.
    if (side ? (dx > 0 ? inward < cx : inward > cx) : (dy > 0 ? inward < cy : inward > cy)) return false;
    if (side) x = inward; else y = inward;
  }
  return false;
}

// place(node, x, y): the world layer's positioner (one write of the translate property, cached pixel strings).
export function makePointers(layer, project, place) {
  const arrows = [], spots = [], targets = [], forecast = new Set(), live = new Set(), inner = { x0: 0, x1: 0, y0: 0, y1: 0 };
  let count = 0;
  for (let i = 0; i < 5; i++) spots.push({ x: 0, y: 0 });
  function arrow(i) {
    if (arrows[i]) return arrows[i];
    const n = el('div', 'ag-pointer');
    n.append(el('i'), el('span'));
    layer.append(n);
    return arrows[i] = n;
  }
  // map: the board the sim plays (sim.map; 3.4.0: the endless forest's has a burrow row for every site, and only the dug ones are in openPaths).
  function refresh(s, recommended, map = MAP) {
    targets.length = 0;
    if (recommended != null)
      for (const p of s.plots) if (p.id === recommended) { targets.push({ x: p.x, y: 0.42, z: p.z, road: null }); break; }
    roadsInPlay(s, forecast, live);
    for (const b of map.burrows)
      if (forecast.has(b.pathId) && s.openPaths.includes(b.pathId)) {
        // dust (6.0.0): while a horde runs in its dust, its road's arrow points at the first ball and not at the empty burrow.
        let lead = null;
        if (s.run?.v6) for (const e of s.enemies) if (e.dusty && e.pathId === b.pathId && !(lead && lead.d >= e.d)) lead = e;
        targets.push({ x: lead?.x ?? b.x, y: 0.6, z: lead?.z ?? b.z, road: b.pathId });
      }
  }
  // box: the edge rectangle; inside(pos): whether a projected point counts as seen; taken: spots used by
  // the world pins (extended here).
  function position(box, inside, keepOut, taken) {
    const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
    let n = 0;
    for (const target of targets) {
      const pos = project(target.x, target.y, target.z);
      if (inside(pos) || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) continue;
      const flip = pos.behind ? -1 : 1, dx = (pos.x - cx) * flip, dy = (pos.y - cy) * flip, road = target.road;
      const spot = spots[n] ?? (spots[n] = { x: 0, y: 0 });
      // Room for the arrowhead (with its nudge it reaches 38 px from a gold badge's centre, 30 from a road's)
      // on the sides and the bottom; along the top it keeps clear of the HUD row (edgeSpot's footprint).
      const pad = road ? 5 : 13;
      inner.x0 = box.x0 + pad; inner.x1 = box.x1 - pad; inner.y0 = box.y0; inner.y1 = box.y1 - pad;
      if (!edgeSpot(dx, dy, inner, keepOut, taken, road ? 16 : 21, spot, road ? 30 : 38)) continue;
      const node = arrow(n++);
      visible(node, true);
      if (node._agRoad !== road) {
        node._agRoad = road;
        flag(node, 'road', !!road);
        node.style.setProperty('--road', road ? roadColor(road) : '');
        // The road's one-syllable short (북 동 서 남, 3.4.0 솔 꽃 풍 버): a burrow site is its road's (briefing.js road()).
        label(node.lastChild, road ? roadName(road).short : '추천');
      }
      place(node, spot.x, spot.y);
      const angle = Math.round(Math.atan2(dy, dx) * 180 / Math.PI);
      if (!(Math.abs(node._agAngle - angle) <= 2)) {
        node._agAngle = angle;
        node.firstChild.style.transform = rotations[angle + 180];
      }
      taken.push(spot);
    }
    for (let i = n; i < count; i++) visible(arrows[i], false);
    count = n;
  }
  function reset() {
    for (const n of arrows) visible(n, false);
    targets.length = count = 0;
  }
  return { refresh, position, reset };
}
