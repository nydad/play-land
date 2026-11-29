import { PATH, pathPiece } from '../content/path.js';

const pathDefs=new WeakMap();
const xy = v => Array.isArray(v) ? v : [v.x, v.z];
const tile = (x,z) => ({id:`t/${x}/${z}`,x,z});
const plot = (v,openedAt) => {
  const [x,z]=xy(v);
  return {id:`p/${x}/${z}`,x,z,openedAt,towerId:null};
};

function append(path,vertices,tileU) {
  for (const vertex of vertices) {
    const [x,z]=xy(vertex);
    let prev=path.tiles[path.tiles.length-1];
    if (!prev) { path.tiles.push(tile(x,z)); continue; }
    if (prev.x!==x && prev.z!==z) throw new RangeError('Path must follow grid edges');
    const dx=Math.sign(x-prev.x), dz=Math.sign(z-prev.z);
    while (prev.x!==x || prev.z!==z) {
      const next=tile(prev.x+dx,prev.z+dz);
      path.segments.push({from:prev.id,to:next.id,startU:path.lengthU,endU:path.lengthU+tileU});
      path.lengthU+=tileU;
      path.tiles.push(next);
      prev=next;
    }
  }
  path.entranceId=path.tiles[path.tiles.length-1].id;
}

export function createPath(pathDef=PATH) {
  const path={revision:0,choices:[],tiles:[],segments:[],plots:pathDef.initial.plots.map(v=>plot(v,0)),
    barnId:null,entranceId:null,lengthU:0};
  append(path,pathDef.initial.vertices,pathDef.tileU);
  path.barnId=path.tiles[0].id;
  pathDefs.set(path,pathDef);
  return path;
}

export function extendPath(path,shape,pathDef=pathDefs.get(path)??PATH) {
  const previousRevision=path.revision, oldEntranceId=path.entranceId;
  const tileCount=path.tiles.length, edgeCount=path.segments.length;
  const piece=pathPiece(shape,path.tiles[tileCount-1],pathDef);
  const addedPlots=piece.plots.map(p=>plot(p,previousRevision+1));
  append(path,piece.vertices,pathDef.tileU);
  path.plots.push(...addedPlots);
  path.choices.push(shape);
  path.revision++;
  return {previousRevision,revision:path.revision,shape,addedTiles:path.tiles.slice(tileCount),
    addedSegments:path.segments.slice(edgeCount),addedPlots:addedPlots.map(p=>({...p})),
    oldEntranceId,entranceId:path.entranceId,lengthU:path.lengthU};
}

export function samplePath(path,u) {
  const tileU=path.segments[0].endU;
  const segmentIndex=Math.min(path.segments.length-1,Math.floor(u/tileU));
  const a=path.tiles[segmentIndex], b=path.tiles[segmentIndex+1], along=u-path.segments[segmentIndex].startU;
  const dx=b.x-a.x, dz=b.z-a.z;
  return {point:{xU:a.x*tileU+dx*along,zU:a.z*tileU+dz*along},segmentIndex,forward:{dx:dx ? -dx : 0,dz:dz ? -dz : 0}};
}

export function coverageIntervals(path,point,radiusU) {
  const intervals=[], tileU=path.segments[0].endU;
  for (let i=0;i<path.segments.length;i++) {
    const a=path.tiles[i], b=path.tiles[i+1], seg=path.segments[i];
    const dx=b.x-a.x, dz=b.z-a.z, x=point.xU-a.x*tileU, z=point.zU-a.z*tileU;
    const along=x*dx+z*dz, perp=x*dz-z*dx;
    if (Math.abs(perp)>radiusU) continue;
    const half=Math.floor(Math.sqrt(radiusU**2-perp**2));
    const lo=seg.startU+Math.max(0,along-half), hi=seg.startU+Math.min(tileU,along+half);
    if (lo>hi) continue;
    const last=intervals[intervals.length-1];
    if (last && lo<=last[1]) last[1]=hi;
    else intervals.push([lo,hi]);
  }
  return intervals;
}

export const dist2=(a,b)=>(a.xU-b.xU)**2+(a.zU-b.zU)**2;
export function towerPoint(tower,state) {
  if (tower.point) return tower.point;
  const path=state.path??state.board, p=path.plots.find(p=>p.id===tower.plotId);
  const unit=path.segments[0].endU;
  return {xU:p.x*unit,zU:p.z*unit};
}

// Exact rational arithmetic for Nat-valued HP, growth and armor.
export function roundDiv(a,b) {
  a=BigInt(a); b=BigInt(b);
  return (a*2n+b)/(2n*b);
}

// Each enemy occupies its center bucket. Points, buckets and query buffers are
// derived from remaining distance and never enter a checkpoint.
export class Grid {
  constructor(cellU) {
    this.cellU=cellU; this.buckets=new Map(); this.active=[];
    this.points=new Map(); this.maxRadius=0;
  }
  key(p) { return Math.floor(p.xU/this.cellU)+','+Math.floor(p.zU/this.cellU); }
  clear() {
    for (const bucket of this.active) bucket.length=0;
    this.active.length=0; this.points.clear(); this.maxRadius=0;
  }
  add(e,p) {
    const key=this.key(p);
    let bucket=this.buckets.get(key);
    if (!bucket) this.buckets.set(key,bucket=[]);
    if (!bucket.length) this.active.push(bucket);
    bucket.push(e);
    this.points.set(e.id,p);
    this.maxRadius=Math.max(this.maxRadius,e.radiusU);
  }
  moved(e,p) {
    const key=this.key(this.points.get(e.id));
    if (key===this.key(p)) { this.points.set(e.id,p); return; }
    const bucket=this.buckets.get(key);
    bucket.splice(bucket.indexOf(e),1);
    this.add(e,p);
  }
  near(p,r,out=[]) {
    out.length=0;
    const span=r+this.maxRadius, unit=this.cellU;
    const right=Math.floor((p.xU+span)/unit), bottom=Math.floor((p.zU+span)/unit);
    for (let i=Math.floor((p.xU-span)/unit);i<=right;i++) {
      for (let j=Math.floor((p.zU-span)/unit);j<=bottom;j++) {
        const bucket=this.buckets.get(i+','+j);
        if (bucket) for (const e of bucket) {
          if (e.hpM!=='0' && dist2(p,this.points.get(e.id))<=(r+e.radiusU)**2) out.push(e);
        }
      }
    }
    return out;
  }
}
