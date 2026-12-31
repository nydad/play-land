export const FOV = 34;
export const PITCH = 55 * Math.PI / 180;

// Temporary boss framing expires without changing the selected camera.
export function framingMode(s,rig,feel) {
  if (s.phase==='victory') return 'victory';
  if (rig.bossTime>0) return 'boss';
  if (rig.overview) return 'overview';
  if (feel.level>0) return 'hero';
  if (rig.ultTime>0 || (s.hero.casting && rig.ultRadius)) return 'barrage';
  return 'follow';
}

// Project the eight corners of the open clearing (ground to canopy). Positive z
// is closer to the camera, so the near edge needs extra room in perspective.
export function clearingFrame(regions, chapter, aspect) {
  let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity;
  for (const r of regions) if (r.chapter<=chapter) {
    left=Math.min(left,r.rect[0]); right=Math.max(right,r.rect[2]);
    top=Math.min(top,r.rect[1]); bottom=Math.max(bottom,r.rect[3]);
  }
  const x=(left+right)/2, z=(top+bottom)/2;
  const tan=Math.tan(FOV*Math.PI/360), sin=Math.sin(PITCH), cos=Math.cos(PITCH);
  let distance=0;
  for (const dz of [top-z,bottom-z]) for (const y of [0,6]) {
    const depth=dz*cos+y*sin;
    distance=Math.max(distance,depth+(right-x)/(tan*aspect*0.88),
      depth+Math.abs(y*cos-dz*sin)/(tan*0.68));
  }
  return {x,z,distance:Math.ceil(distance)};
}

// 5.0.0: a v5 stage seen whole: its roads, sites and barn from edge to edge, not the meadow around them. The top strip and the note below keep their room.
export function roadFrame(map, open, aspect) {
  const at = map.paths.filter(p => !open || open.includes(p.id)).flatMap(p => p.points).concat(map.plots.map(p => [p.x, p.z]), [[-4, 3], [4, 3]]);
  const xs = at.map(p => p[0]), zs = at.map(p => p[1]), rect = [Math.min(...xs) - 1.5, Math.min(...zs) - 1.5, Math.max(...xs) + 1.5, Math.max(...zs) + 1];
  const frame = clearingFrame([{ chapter: 1, rect }], 1, aspect);
  return { ...frame, distance: Math.ceil(frame.distance * 1.03) };
}

// 3.4.0: the box around a list of regions (the endless forest's open ground: the camera keeps to it, the overview frames it).
export function regionBounds(regions) {
  let minX=Infinity, minZ=Infinity, maxX=-Infinity, maxZ=-Infinity;
  for (const { rect: [x0,z0,x1,z1] } of regions) {
    minX=Math.min(minX,x0); minZ=Math.min(minZ,z0); maxX=Math.max(maxX,x1); maxZ=Math.max(maxZ,z1);
  }
  return { minX, minZ, maxX, maxZ };
}

// Playtest 3.0.0 ("바닥에 화살표가 너무 거슬린다 맵에 초반에만 보여주고"): the ground arrows guide only the
// start of a stage, its briefing, build time and first wave, then fade out. Burrow markers stay.
export const roadGuide = s => s.mode !== 'endless' && s.wave.latestIndex < 1;
