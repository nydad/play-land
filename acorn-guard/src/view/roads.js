// The roads as the view walks them: each path with its running lengths, where two roads run into one
// (the shared trunk), and the open roads of a state with the stretch each of them alone draws.
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
export const smooth = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

export function routesOf(map) {
  const routes = new Map();
  for (const path of map.paths) {
    const lengths = [0],
      points = path.points;
    for (let i = 1; i < points.length; i++)
      lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    routes.set(path.id, { ...path, lengths, length: lengths[lengths.length - 1], joins: new Map() });
  }
  // joins: other road -> the distance along this one where their common way to the barn begins.
  for (const a of routes.values()) {
    if (a.air) continue;
    for (const b of routes.values()) {
      if (a === b || b.air) continue;
      const pa = a.points, pb = b.points;
      let n = 0;
      while (n < pa.length && n < pb.length && same(pa[pa.length - 1 - n], pb[pb.length - 1 - n])) n++;
      if (n >= 2) a.joins.set(b.id, a.lengths[pa.length - n]);
      // Roads that only declare a trunk (the same door, corners written apart) still share it.
      else if (a.trunkD > 0 && a.trunkD < a.length && b.trunkD > 0 && b.trunkD < b.length &&
        Math.hypot(pa.at(-1)[0] - pb.at(-1)[0], pa.at(-1)[1] - pb.at(-1)[1]) < 0.01) a.joins.set(b.id, a.trunkD);
    }
  }
  return routes;
}
// Out contains x,z and the tangent yaw. Distances follow the sim's polyline exactly.
export function sampleRoute(path, d, out) {
  let i = 1;
  while (i < path.lengths.length - 1 && d > path.lengths[i]) i++;
  const a = path.points[i - 1],
    b = path.points[i],
    dx = b[0] - a[0],
    dz = b[1] - a[1];
  const u = Math.min(1, Math.max(0, (d - path.lengths[i - 1]) / (path.lengths[i] - path.lengths[i - 1] || 1)));
  out.x = a[0] + dx * u;
  out.z = a[1] + dz * u;
  out.yaw = Math.atan2(dx, dz);
  return out;
}
// The open ground roads: `s.roads` when the run lists them, else its open path ids with the one road
// whose burrow the old runs moved (`s.road`). Each row is { pathId, route, spawnD, ownEnd, endD, owner }:
// the road draws [spawnD, ownEnd) itself and from ownEnd on it walks the trunk of `owner`, a road listed
// before it. Roads named in `late` (the ones opening right now) are listed last, so they never own a
// trunk that was already there.
export function openRoads(s, routes, out = [], late = null) {
  out.length = 0;
  const rows = [];
  if (Array.isArray(s.roads) && s.roads.length) for (const r of s.roads) rows.push([r.pathId, r.spawnD]);
  else {
    if (Array.isArray(s.openPaths)) for (const id of s.openPaths) rows.push([id, s.road?.pathId === id ? s.road.spawnD : 0]);
    if (s.road) rows.push([s.road.pathId, s.road.spawnD]);
  }
  for (const pass of late?.length ? [false, true] : [null])
    for (const [id, from] of rows) {
      const route = routes.get(id);
      if (!route || route.air || (pass !== null && late.includes(id) !== pass) || out.some((r) => r.pathId === id)) continue;
      const spawnD = Math.min(route.length, Math.max(0, Number(from) || 0));
      let ownEnd = route.length,
        owner = null;
      for (const r of out) {
        const d = route.joins.get(r.pathId);
        if (d !== undefined && d < ownEnd) {
          ownEnd = d;
          owner = r;
        }
      }
      out.push({ pathId: id, route, spawnD, ownEnd: Math.max(spawnD, ownEnd), endD: route.length, owner });
    }
  return out;
}
