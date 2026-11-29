import {MAP} from '../data/map.js';

// Roads and burrows as the UI reads them. v4: every road has one burrow that never moves, and the run
// lists its open roads in `s.roads` / `s.openPaths`. A state with a single `s.road` (and a map whose one
// road gets a new burrow every stage) reads the same way, so the UI works with either.
export const pathOf=id=>MAP.paths.find(p=>p.id===id);
// Ids of the open roads, the first road first.
export function openRoads(s) {
  const known=ids=>(ids ?? []).filter(pathOf);
  const listed=known(s?.roads?.map(r=>r?.pathId));
  if(listed.length) return listed;
  const open=known(s?.openPaths);
  return open.length ? open : known([s?.road?.pathId]);
}
// The same from the data alone: path.chapter is the stage that opens a road.
export const roadsAt=stage=>MAP.paths.filter(p=>(p.chapter ?? 1)<=stage).map(p=>p.id);
// Distance along a road at which its animals appear.
export function spawnD(s,id) {
  const row=s?.roads?.find(r=>r.pathId===id) ?? (s?.road?.pathId===id ? s.road : null);
  return row?.spawnD ?? 0;
}
// Where a road starts: its burrow (the latest one opened on it by `stage`), else its first point.
// `from` is the path point the head sits on.
export function roadHead(id,stage=Infinity) {
  let hole=null;
  for(const b of MAP.burrows ?? [])
    if(b.pathId===id && (b.chapter ?? 1)<=stage && (!hole || (b.chapter ?? 1)>(hole.chapter ?? 1))) hole=b;
  if(hole) return {x:hole.x,z:hole.z,from:hole.entryPointIndex ?? 0};
  const first=pathOf(id)?.points[0];
  return first ? {x:first[0],z:first[1],from:0} : null;
}
// "왼쪽" / "오른쪽": the side each open burrow is on. Empty while one burrow is open, so a lone road is
// never called the left one.
export function burrowSides(ids,stage) {
  const sides=new Map(),heads=[];
  for(const id of ids) {
    const head=pathOf(id)?.air ? null : roadHead(id,stage);
    if(head) heads.push([id,head]);
  }
  if(heads.length<2) return sides;
  const span=key=>{
    const values=heads.map(([,head])=>head[key]);
    return [Math.min(...values),Math.max(...values)];
  };
  const [x0,x1]=span('x'),[z0,z1]=span('z'),wide=x1-x0>=z1-z0,mid=wide?(x0+x1)/2:(z0+z1)/2;
  for(const [id,head] of heads) {
    const d=(wide?head.x:head.z)-mid;
    sides.set(id,Math.abs(d)<0.5?'가운데':wide?(d<0?'왼쪽':'오른쪽'):d<0?'위쪽':'아래쪽');
  }
  return sides;
}
export const burrowName=side=>side ? side+' 굴' : '';
// The side of the barn a road comes from (N is the top of the map): turns the briefing's arrow.
export function compass(id,stage) {
  const head=roadHead(id,stage);
  if(!head) return 'N';
  const dx=head.x-MAP.barn.x,dz=head.z-MAP.barn.z;
  return Math.abs(dx)>=Math.abs(dz) ? (dx>0?'E':'W') : dz>0?'S':'N';
}
// The stage that opens a second road (0: the map has a single road).
export function secondRoadStage() {
  const later=MAP.paths.filter(p=>!p.air && p.chapter>1).map(p=>p.chapter);
  return later.length ? Math.min(...later) : 0;
}
