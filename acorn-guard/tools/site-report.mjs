import { pathToFileURL } from 'node:url';
import { MAP, ROAD_ID } from '../src/data/map.js';
import { coverage, reachOf, routes } from '../src/sim/world.js';

// A fixed Lv1 sling benchmark keeps map comparisons independent of balance changes.
const slingRange = 6.6;

function roadDistance(route, x, z) {
  return Math.min(...route.segments.map(s => {
    const along = Math.max(0, Math.min(s.end - s.start, (x - s.x) * s.dx + (z - s.z) * s.dz));
    return Math.hypot(x - s.x - along * s.dx, z - s.z - along * s.dz);
  }));
}

export function siteRows(map, chapter) {
  const road = routes(map, chapter).get(ROAD_ID);
  return map.plots.filter(p => p.chapter === chapter).map(plot => {
    const { x, z } = plot, spans = [];
    const meters = plot.orchard ? null : coverage(road, x, z, slingRange * reachOf(plot), spans);
    return { plot, roadDistance: roadDistance(road, x, z), meters, spans };
  });
}

export function siteSummary(rows) {
  const values = rows.map(r => r.meters).filter(m => m !== null).sort((a, b) => a - b);
  const count = values.length, middle = Math.floor(count / 2);
  const median = count % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
  return { count, min: values[0], median, at20: values.filter(m => m >= 20).length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const summaries = [];
  for (const { chapter } of MAP.regions) {
    const rows = siteRows(MAP, chapter), { count, min, median, at20 } = siteSummary(rows);
    console.log('Chapter %d (metres)', chapter);
    console.table(rows.map(({ plot, roadDistance, meters }) => ({
      id: plot.id, x: plot.x, z: plot.z, road: roadDistance.toFixed(1), coverage: meters?.toFixed(1) ?? 'orchard',
    })));
    summaries.push({ chapter, sites: count, min: min.toFixed(1), median: median.toFixed(1),
      'at least 20 m': at20 + '/' + count + ' (' + Math.round(100 * at20 / count) + '%)' });
  }
  console.log('Defence sites on their opening chapter’s road (metres)');
  console.table(summaries);
}
