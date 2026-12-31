// The board as a small drawing: roads, sites, the barn, and one dot (the loss card's 'here', D1). Pure: map in, svg markup out. Also the picture of a
// stage card until its painted strip is in the tree.
const n = v => Math.round(v * 10) / 10;
export function roadMap(map, { at = null, open = null, plots = true, late = map?.lateRoads ?? [] } = {}) {
  if (!map?.paths?.length) return '';
  const xs = map.paths.flatMap(p => p.points.map(q => q[0])).concat(-3, 3), zs = map.paths.flatMap(p => p.points.map(q => q[1])).concat(-3, 3), pad = 3;
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad;
  const shut = id => late.includes(id) && !(open ?? []).includes(id);
  const road = (p, w, cls) => `<path class="${cls}" d="M${p.points.map(q => n(q[0]) + ' ' + n(q[1])).join('L')}" fill="none" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const lit = map.paths.filter(p => !shut(p.id)), dim = map.paths.filter(p => shut(p.id));
  return `<svg class="v-map" viewBox="${n(x0)} ${n(z0)} ${n(x1 - x0)} ${n(z1 - z0)}" aria-hidden="true" focusable="false">` +
    dim.map(p => road(p, .8, 'late')).join('') + lit.map(p => road(p, 3.2, 'bed')).join('') + lit.map(p => road(p, 2, 'way')).join('') +
    (plots ? map.plots.map(p => `<circle class="site" cx="${n(p.x)}" cy="${n(p.z)}" r=".9"/>`).join('') : '') +
    `<path class="barn" d="M-3 .4 0-2.6 3 .4V3H-3z"/>` + (at ? `<circle class="halo" cx="${n(at.x)}" cy="${n(at.z)}" r="3.6"/><circle class="here" cx="${n(at.x)}" cy="${n(at.z)}" r="1.7"/>` : '') + '</svg>';
}
