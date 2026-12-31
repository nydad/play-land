import { spansFor } from './spans.js';
import { read, save } from './session.js';
const key = 'wing.dive.achievements.v1';
// Every target has been flown with ordinary stick input on this site.
// A normal high crossing still leads to a valid landing.
const near = [420, 210, 110, 165, 200, 330, 210, 100];
export const TARGET = 25;
export const goal = (site) => near[site] || near[0];
export const passes = (site) => spansFor({ theme: site }).length;
export const count = (bits) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
export const accuracy = (f) => !!f.landing && f.landing.error <= TARGET && f.landing.vertical <= 4.5;
export const marks = (f) => {
  const id = f.world.theme;
  return Number(f.passes >= passes(id)) | (f.nearDistance >= goal(id) ? 2 : 0) | (accuracy(f) ? 4 : 0);
};
function book() {
  const records = read(key, {});
  return typeof records === 'object' && !Array.isArray(records) ? records : {};
}
export function personal(id, data = book()) {
  const o = data?.[id] || {};
  return {
    mask: Number.isInteger(o.mask) ? o.mask & 7 : 0,
    speed: Number.isFinite(o.speed) && o.speed > 0 ? o.speed : 0,
    perfect: o.perfect === true,
  };
}
export function storeMarks(f) {
  const id = f.world.theme,
    data = book(),
    previous = personal(id, data),
    mask = marks(f);
  const added = f.landing ? mask & ~previous.mask : 0;
  if (f.landing) {
    data[id] = {
      mask: mask | previous.mask,
      speed: Math.max(f.bestPass || f.passSpeed || 0, previous.speed),
      perfect: previous.perfect || mask === 7,
    };
    save(key, data);
  }
  return { mask, added, previous };
}
export function nextSpan(f) {
  const spans = f.world.spans;
  if (spans) for (const b of spans) if (f.z > b.z + b.depth / 2 && !(f.passMask & (1 << b.id))) return b;
  return null;
}
export function observeLine(f) {
  const gap = f.terrainDistance;
  if (gap <= 10) {
    f._line = f.nearDistance - f._lineStart;
    f._latest = f.time;
    f._edge = f.terrainSide;
  } else if (f._line > 0 && f.time - f._latest > 0.36) {
    if (f._line >= 80) f._event('line', { length: f._line, side: f._edge });
    f._lineStart = f.nearDistance;
    f._line = 0;
  } else if (!f._line) f._lineStart = f.nearDistance;
  if (!f._reached && f.nearDistance >= goal(f.world.theme)) {
    f._reached = true;
    f._event('goal', { length: goal(f.world.theme) });
  }
  if (f.previousNear > 0 && !f._record && f.nearDistance >= f.previousNear + 1) {
    f._record = true;
    f._event('record', { length: f.nearDistance, side: f.terrainSide });
  }
}
