import { MAP } from '../data/map.js';
import { walkable } from './world.js';

const cell = 0.5;
const terrain = new WeakMap();
const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];

// Binary min-heap. Duplicate entries are discarded when a cell has already settled.
function push(heap, item) {
  let i = heap.length;
  heap.push(item);
  while (i) {
    const parent = (i-1) >> 1;
    if (heap[parent].f <= item.f) break;
    heap[i] = heap[parent];
    i = parent;
  }
  heap[i] = item;
}
function pop(heap) {
  const first = heap[0], last = heap.pop();
  if (heap.length) {
    let i = 0;
    while (2*i+1 < heap.length) {
      let k = 2*i+1;
      if (k+1 < heap.length && heap[k+1].f < heap[k].f) k++;
      if (heap[k].f >= last.f) break;
      heap[i] = heap[k];
      i = k;
    }
    heap[i] = last;
  }
  return first.i;
}

// 3.4.0: `forest` (the sim handle: its openRegions and forestK getters) lets the walk grid follow the endless forest's clearings as they open;
// without it (or off the growing forest, where both read null) the map's own regions by chapter, as before.
export function navigator(s, map = MAP, forest = null) {
  const { minX, minZ, maxX, maxZ } = map.bounds;
  const width = 1 + Math.round((maxX-minX)/cell), height = 1 + Math.round((maxZ-minZ)/cell);
  const size = width*height;
  const indexAt = (x,z) => Math.round((x-minX)/cell) + width*Math.round((z-minZ)/cell);
  const point = i => ({ x:minX + (i%width)*cell, z:minZ + Math.floor(i/width)*cell });
  if (!terrain.has(map)) terrain.set(map,new Map());
  const chapters=terrain.get(map);
  let open, layout;
  const geography={ data:{MAP:map}, foot:map.footprint, s:{chapter:s.chapter,towers:[]} };
  const cost = new Float64Array(size), parent = new Int32Array(size);
  const visited = new Uint32Array(size), closed = new Uint32Array(size);
  let search = 0;
  function update() {
    const regions = forest?.openRegions ?? null;
    const key = s.chapter + '/' + (forest?.forestK ?? '') + '/' + s.gen + '/' + s.towers.map(t => t.plotId).join(',');
    if (key === layout) return;
    layout = key;
    geography.s.chapter=s.chapter;
    geography.openRegions=regions;
    // The clearings open in a fixed order (data/endless-forest.js `from`), so how many regions are open names the ground.
    const ground = regions ? s.chapter + '/' + regions.length : s.chapter;
    if (!chapters.has(ground)) {
      const grid=new Uint8Array(size);
      for (let i=0;i<size;i++) {
        const {x,z}=point(i);
        grid[i]=walkable(geography,x,z);
      }
      chapters.set(ground,grid);
    }
    open = chapters.get(ground).slice();
    const radius = map.footprint.tower + map.footprint.hero + 0.15;
    for (const t of s.towers) {
      const center = indexAt(t.x,t.z);
      for (let dz=-4; dz<=4; dz++) for (let dx=-4; dx<=4; dx++) {
        const i = center + dz*width + dx, p = point(i);
        if ((p.x-t.x)**2 + (p.z-t.z)**2 <= radius**2) open[i] = 0;
      }
    }
  }
  function nearest(p) {
    const cx = Math.max(0,Math.min(width-1,Math.round((p.x-minX)/cell)));
    const cz = Math.max(0,Math.min(height-1,Math.round((p.z-minZ)/cell)));
    const center = cx+cz*width;
    if (open[center]) return center;
    let best = -1, distance = Infinity;
    for (let r=1; r<Math.max(width,height); r++) {
      for (let z=Math.max(0,cz-r); z<=Math.min(height-1,cz+r); z++) {
        for (let x=Math.max(0,cx-r); x<=Math.min(width-1,cx+r); x++) {
          if (Math.abs(x-cx)!==r && Math.abs(z-cz)!==r) continue;
          const i = z*width+x;
          if (!open[i]) continue;
          const d = (minX+x*cell-p.x)**2+(minZ+z*cell-p.z)**2;
          if (d<distance) { best=i; distance=d; }
        }
      }
      if (best>=0 && (r-0.5)*cell >= Math.sqrt(distance)) break;
    }
    return best;
  }
  function clear(a,b) {
    const dx=b.x-a.x, dz=b.z-a.z;
    // A smooth shortcut between free cell centers can graze a circular
    // footprint. Check its closest point analytically before steering along it.
    const squared=dx*dx+dz*dz;
    function grazes(body,radius) {
      const t=squared?Math.max(0,Math.min(1,((body.x-a.x)*dx+(body.z-a.z)*dz)/squared)):0;
      return (a.x+t*dx-body.x)**2+(a.z+t*dz-body.z)**2 < radius*radius;
    }
    if (grazes(map.barn,map.footprint.barn+map.footprint.hero)) return false;
    for (const t of s.towers) if (grazes(t,map.footprint.tower+map.footprint.hero)) return false;
    const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/(0.45*cell));
    for (let k=1; k<=steps; k++) {
      const x=a.x+dx*k/steps, z=a.z+dz*k/steps;
      if (!open[indexAt(x,z)] || !walkable(geography,x,z)) return false;
    }
    return true;
  }
  function route(from,to) {
    update();
    const start=nearest(from), goal=nearest(to);
    if (start<0 || goal<0) return [];
    const end=point(goal);
    if (clear(from,end)) return [end];
    const gx=goal%width, gz=Math.floor(goal/width);
    const heap=[];
    search++;
    visited[start]=search; cost[start]=0; parent[start]=-1;
    push(heap,{i:start,f:0});
    while (heap.length) {
      const i=pop(heap);
      if (closed[i]===search) continue;
      if (i===goal) {
        const reverse=[];
        for (let n=i; n!==start; n=parent[n]) reverse.push(point(n));
        reverse.reverse();
        const corners=[];
        let anchor=from;
        for (let k=0; k<reverse.length; k++) {
          if (k && !clear(anchor,reverse[k])) { anchor=reverse[k-1]; corners.push(anchor); }
        }
        corners.push(end);
        return corners;
      }
      closed[i]=search;
      const x=i%width, z=Math.floor(i/width);
      for (const [dx,dz] of dirs) {
        const n=i+dx+dz*width, diagonal=dx && dz;
        if (x+dx<0 || x+dx>=width || !open[n] || closed[n]===search) continue;
        if (diagonal && (!open[i+dx] || !open[i+dz*width])) continue;
        const nextCost=cost[i]+(diagonal?Math.SQRT2:1);
        if (visited[n]===search && cost[n]<=nextCost) continue;
        visited[n]=search; cost[n]=nextCost; parent[n]=i;
        const ax=Math.abs(x+dx-gx), az=Math.abs(z+dz-gz);
        push(heap,{ i:n, f:nextCost+Math.max(ax,az)+(Math.SQRT2-1)*Math.min(ax,az) });
      }
    }
    return [];
  }
  return { route };
}
