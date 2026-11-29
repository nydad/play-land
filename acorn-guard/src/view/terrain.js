import * as THREE from 'three';
import { samplePath } from '../core/board.js';
import { Layers, place } from './instances.js';

import { COMBAT } from '../content/combat.js';

export const U_PER_M = COMBAT.unitsPerMeter;
function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function grass() {
  const random = seeded(714),
    c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#9fba5c';
  g.fillRect(0, 0, 1024, 1024);
  // Seamless meadow tile: blurred yellow-green hummocks, strokes of grass and maple litter.
  const swatches = ['#d6c66a', '#b7ce67', '#689451', '#77a054', '#c6b45b'];
  const cloverBeds = [];
  for (let i = 0; i < 130; i++) {
    const x = random() * 1024,
      y = random() * 1024,
      r = 38 + random() * 125,
      shade = swatches[i % 5];
    if (i % 5 === 2) cloverBeds.push([x, y, r]);
    for (let ox = -1024; ox <= 1024; ox += 1024)
      for (let oy = -1024; oy <= 1024; oy += 1024) {
        const xx = x + ox,
          yy = y + oy;
        if (xx + r < 0 || yy + r < 0 || xx - r > 1024 || yy - r > 1024) continue;
        const grad = g.createRadialGradient(xx, yy, 1, xx, yy, r);
        grad.addColorStop(0, shade + 'eb');
        grad.addColorStop(1, shade + '00');
        g.fillStyle = grad;
        g.fillRect(xx - r, yy - r, 2 * r, 2 * r);
      }
  }
  for (const [x, y, r] of cloverBeds) {
    for (let i = 0; i < 48; i++) {
      const a = random() * Math.PI * 2, distance = Math.sqrt(random()) * r * 0.75;
      const cx = (1024 + x + Math.cos(a) * distance) % 1024;
      const cy = (1024 + y + Math.sin(a) * distance) % 1024;
      const s = 1.1 + random() * 2.2;
      for (let blade = 0; blade < 3; blade++) {
        const angle = a + blade * Math.PI * 2 / 3;
        g.fillStyle = blade === 0 ? '#b8c976a8' : '#51843f92';
        g.beginPath();
        g.ellipse(cx + s * Math.cos(angle), cy + s * Math.sin(angle), s, s * 0.72, angle, 0, 2 * Math.PI);
        g.fill();
      }
    }
  }
  for (let i = 0; i < 14400; i++) {
    const x = random() * 1024,
      y = random() * 1024,
      s = 1 + random() * 2.6;
    g.fillStyle = i % 3 ? '#e7e6804d' : '#5c852e55';
    g.fillRect(x, y, s, s * 0.58);
    if (i % 13 === 0) {
      g.strokeStyle = '#58823588';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(x - 1, y - 3);
      g.lineTo(x, y);
      g.lineTo(x + 3, y - 4.5);
      g.stroke();
    }
    if (i % 55 === 0) {
      g.save();
      g.translate(x, y);
      g.rotate(random() * 6.28);
      const leafSize = 0.8 + random() * 1.1;
      g.scale(leafSize, leafSize);
      g.fillStyle = ['#dc622f', '#ffbb33', '#c23f24', '#eb832b'][i % 4];
      g.beginPath();
      g.moveTo(-4, 0);
      g.lineTo(-2, 2.5);
      g.lineTo(-0.8, 1.6);
      g.lineTo(0.6, 4.8);
      g.lineTo(1.5, 1.8);
      g.lineTo(3.7, 2.4);
      g.lineTo(4, 0);
      g.lineTo(1, -1.4);
      g.lineTo(0, -2.7);
      g.lineTo(-1, -1.5);
      g.fill();
      g.strokeStyle = '#86462788';
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(-1,-4);
      g.lineTo(0.5,2);
      g.stroke();
      g.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// One repeating detail tile for all lanes. The distance mask supplies the banks and worn center.
function trailDetail() {
  const random = seeded(254), tile = document.createElement('canvas');
  tile.width = tile.height = 512;
  const g = tile.getContext('2d');
  g.fillStyle = '#d3b590';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i++) {
    const x = random() * 512, y = random() * 512, radius = 1 + random() * 2.4;
    g.fillStyle = i % 3 ? '#97684335' : '#fff0bf65';
    g.fillRect(x, y, radius, radius * 0.55);
  }
  for (let i = 0; i < 65; i++) {
    const x = 5 + random() * 499, y = 5 + random() * 499;
    const r = 2 + random() ** 2 * 6, angle = random() * Math.PI;
    g.fillStyle = '#896446';
    g.beginPath();
    g.ellipse(x, y + 1.1, r, r * 0.63, angle, 0, 2 * Math.PI);
    g.fill();
    g.fillStyle = i % 3 ? '#e8d5b6' : '#b9ada3';
    g.beginPath();
    g.ellipse(x - 0.4, y - 0.5, r * 0.92, r * 0.57, angle, 0, 2 * Math.PI);
    g.fill();
    if (i % 3 === 0) {
      g.fillStyle = '#ad977d';
      g.beginPath();
      g.ellipse(x + r * 1.5, y + r * 0.8, r * 0.47, r * 0.31, angle, 0, 2 * Math.PI);
      g.fill();
    }
  }
  const texture = new THREE.CanvasTexture(tile);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const clamp = THREE.MathUtils.clamp;
const ease = k => k*k*(3-2*k);

// Each square clips the union of its two half-segments. The join follows the
// actual neighbours in path order, including when two folds pass close together.
class Trail {
  constructor(scene,store) {
    this.scene=scene;
    this.clock={value:0};
    this.material=store.own(new THREE.MeshStandardMaterial({map:store.own(trailDetail()),roughness:1}));
    this.material.onBeforeCompile=shader=>{
      shader.uniforms.trailTime=this.clock;
      shader.vertexShader='attribute vec4 links; attribute vec2 rollout; varying vec2 groundUV; varying vec4 roadLinks; varying vec2 grow;\n'+
        shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
          groundUV=position.xz; roadLinks=links; grow=rollout;
          vMapUv=(instanceMatrix*vec4(position,1.)).xz*.22;`);
      shader.fragmentShader='uniform float trailTime; varying vec2 groundUV; varying vec4 roadLinks; varying vec2 grow;\n'+
        shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec2 p=groundUV, a=roadLinks.xy, b=roadLinks.zw;
          float d=min(length(p-a*clamp(dot(p,a),0.,1.)),length(p-b*clamp(dot(p,b),0.,1.)));
          float wav=.019*sin(vMapUv.x*24.+vMapUv.y*13.)+.015*cos(vMapUv.y*30.-vMapUv.x*12.);
          float edge=d+wav;
          if(edge>.88 || (grow.y>0. && trailTime-grow.x < (1.-dot(p,a))*.085)) discard;
          diffuseColor.rgb*=mix(vec3(1.19,1.02,.89),vec3(.68,.52,.38),smoothstep(.48,.84,edge));
        `);
    };
    this.clear();
  }
  clear() {
    if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.dispose(); }
    this.mesh=null; this.size=0;
  }
  reserve(n) {
    if (n<=this.size) return;
    const old=this.mesh;
    this.size=Math.max(32,2**Math.ceil(Math.log2(n)));
    const geo=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);
    for (const [key,size] of [['links',4],['rollout',2]]) {
      const attr=new THREE.InstancedBufferAttribute(new Float32Array(this.size*size),size);
      if (old) attr.array.set(old.geometry.attributes[key].array);
      geo.setAttribute(key,attr);
    }
    const mesh=this.mesh=new THREE.InstancedMesh(geo,this.material,this.size);
    mesh.frustumCulled=false; mesh.receiveShadow=true; mesh.count=0;
    if (old) {
      mesh.instanceMatrix.array.set(old.instanceMatrix.array);
      old.removeFromParent(); old.geometry.dispose(); old.dispose();
    }
    this.scene.add(mesh);
  }
  finish(first) {
    const attr=this.mesh.geometry.attributes.rollout;
    for(let i=first;i<this.mesh.count;i++) attr.setXY(i,0,0);
    attr.addUpdateRange(first*2,(this.mesh.count-first)*2);attr.needsUpdate=true;
  }
  append(board,first,tileM,animate) {
    const tiles=board.tiles;
    this.reserve(tiles.length);
    const mesh=this.mesh,{links,rollout}=mesh.geometry.attributes;
    for(let i=Math.max(0,first-1);i<tiles.length;i++) {
      const p=tiles[i],a=tiles[i-1]||p,b=tiles[i+1]||p;
      links.setXYZW(i,a.x-p.x,a.z-p.z,b.x-p.x,b.z-p.z);
      if (i<first) continue;
      mesh.setMatrixAt(i,place(p.x*tileM,.012,p.z*tileM,tileM/2,1,tileM/2));
      rollout.setXY(i,animate?this.clock.value+.37+.96*(i-first)/(tiles.length-first):0,animate?1:0);
    }
    mesh.instanceMatrix.addUpdateRange(first*16,(tiles.length-first)*16);
    const join=Math.max(0,first-1);
    links.addUpdateRange(join*4,(tiles.length-join)*4);
    rollout.addUpdateRange(first*2,(tiles.length-first)*2);
    mesh.count=tiles.length; mesh.instanceMatrix.needsUpdate=links.needsUpdate=rollout.needsUpdate=true;
  }
}

export class Terrain {
  constructor(scene,assets,batches,fx) {
    this.scene=scene; this.assets=assets; this.batches=batches; this.fx=fx;
    this.store=new Layers(scene); this.records=[]; this.plots=new Map(); this.rows=new Set();
    this.trail=new Trail(scene,this.store);
    this.grass=this.store.own(grass());
    this.ground=new THREE.Mesh(this.store.own(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),
      this.store.own(new THREE.MeshStandardMaterial({map:this.grass,roughness:1})));
    scene.add(this.ground); this.ground.receiveShadow=true;
    this.preview=this.store.layer('coverage',this.store.own(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),
      this.store.own(new THREE.MeshBasicMaterial({transparent:true,opacity:.56,depthWrite:false})));
    this.preview.mesh.renderOrder=1;
  }
  attach(kind,x,z,scale=1,yaw=0,variant=0) {
    const prop=kind!=='plot' && kind!=='barn';
    const rig=prop?this.assets.rig('makeProp',kind,variant):this.assets.rig(kind==='barn'?'makeBarn':'makePlotBase');
    rig.root.position.set(x,0,z); rig.root.scale.setScalar(scale); rig.root.rotation.y=yaw;
    const rec=this.batches.attach(rig,prop?'prop/'+kind+'/'+variant:kind==='plot'?'empty':'barn');
    this.records.push(rec);
    return rec;
  }
  reset() {
    for(const rec of this.records) this.batches.remove(rec);
    this.records=[]; this.plots.clear(); this.rows.clear(); this.trail.clear(); this.store.clear();
    this.board=null; this.bounds=null; this.growth=null; this.selection=null; this.dressedRows=new Set();
  }
  init(path) {
    this.reset();
    if (!path?.segments?.length) return;
    this.board=path; this.tileM=path.segments[0].endU/U_PER_M;
    this.trail.append(path,0,this.tileM,false);
    const door=this.sample(0), tail=this.sample(path.lengthU);
    this.door=door;
    // Place the barn just behind the logical door. The first segment meets its porch.
    const size=.58;
    this.barn=this.attach('barn',door.x+door.dx*2.58*size,door.z+door.dz*2.58*size,size,Math.atan2(-door.dx,-door.dz));
    this.burrow=this.attach('burrow',tail.x,tail.z,1.05,Math.atan2(tail.dx,tail.dz+.68));
    this.bushes=[this.attach('bush',tail.x-.79,tail.z-.64,.65,.4),this.attach('bush',tail.x+.79,tail.z-.64,.77,-.6)];
    this.canopy=[];
    this.flag=this.attach('bunting',door.x-.3,door.z+1.5,.68,-.17);
    this.flag.rig.root.visible=false; this.batches.sync(this.flag);
    this.bounds=null;
    this.addPlots(path.plots);
    this.expand(path.tiles,path.plots);
    this.sproutForest(); this.dressClearing(path.tiles);
  }
  expand(tiles,plots) {
    let b=this.bounds;
    if(!b) {
      const p=this.barn.rig.root.position;
      b=this.bounds={minX:p.x-2.2,maxX:p.x+2.2,minZ:p.z-1.8,maxZ:p.z+2.1};
    }
    for(const points of [tiles,plots]) for(const p of points) {
      const x=p.x*this.tileM,z=p.z*this.tileM;
      b.minX=Math.min(b.minX,x-1.24); b.maxX=Math.max(b.maxX,x+1.24);
      b.minZ=Math.min(b.minZ,z-1.4); b.maxZ=Math.max(b.maxZ,z+1.35);
    }
    // Whole texture periods keep the old meadow UVs fixed as the clearing grows.
    const depth=Math.ceil((Math.max(0,-b.minZ)+128)/16)*16;
    this.ground.scale.set(160,1,depth); this.ground.position.set(0,-.007,64-depth/2);
    this.grass.repeat.set(10,depth/16);
  }
  sproutForest() {
    const b=this.bounds;
    const trees=['mapleOrange','pine','mapleRed','mapleYellow'];
    const row=(i)=>{
      if(this.rows.has(i)) return;
      this.rows.add(i);
      const rng=seeded((i+301)*617);
      for(const side of [-1,1]) {
        const x=side<0?b.minX-1.1:b.maxX+1.8;
        const z=i*3.7;
        const pick=()=>Math.floor(rng()*3);
        this.attach(trees[Math.floor(rng()*4)],x+side*rng(),z,.85+rng()*.33,rng()*6,pick());
        this.attach(i%2?'flowers':'rock',x-side*.95,z+.83,.48+rng()*.3,rng()*6,pick());
        if(i%2===0) this.attach('mushroom',x-side*1.24,z-.80,.95,rng()*6,pick());
      }
    };
    for(let i=Math.floor(b.minZ/3.7)-2;i<=Math.ceil(b.maxZ/3.7)+1;i++) row(i);
    if(!this.canopy.length) {
      const random=seeded(98204);
      for(let x=b.minX-1;x<=b.maxX+2;x+=2.65) {
        const dz=-2-random()*2;
        const r=this.attach(trees[Math.floor(random()*4)],x,b.minZ+dz,.87+.38*random(),random()*6,Math.floor(random()*3));
        this.canopy.push({r,dz});
        this.attach('bush',x,b.maxZ+2.2+random(),.68+random()*.4,random()*6,1);
        if(x>b.minX+4) this.attach('mapleOrange',x+1,b.maxZ+4.8+random(),.88+random()*.4,random()*6,2);
      }
    }
  }
  dressClearing(tiles) {
    // Only dress the strips already enclosed by the folded road; future choices
    // can open either way without relocating a rock or covering an old plot.
    const m=this.tileM,board=this.board;
    for(const row of tiles) {
      if(this.dressedRows.has(row.z) || row.z>=board.tiles[0].z) continue;
      this.dressedRows.add(row.z);
      const random=seeded(5813+Math.abs(row.z)*173),z=(row.z+.53)*m;
      const xs=board.tiles[0].x*m,span=this.bounds.maxX-xs-1.24;
      for(let j=0;j<3;j++) {
        const x=xs+(j+.33+random()*.38)*span/3;
        if(board.plots.some(p=>Math.hypot(p.x*m-x,p.z*m-z)<1.7)) continue;
        const safe=board.segments.every((seg,i)=>{
          const a=board.tiles[i],b=board.tiles[i+1],dx=b.x-a.x,dz=b.z-a.z;
          const px=x-a.x*m,pz=z-a.z*m,k=clamp(px*dx+pz*dz,0,m);
          return Math.hypot(px-dx*k,pz-dz*k)>1.18;
        });
        if(!safe) continue;
        const decor=['leafPile','stump','bush','rock','mushroom','flowers'];
        const kind=decor[Math.floor(random()*decor.length)];
        this.attach(kind,x,z,.50+.25*random(),random()*6,Math.floor(random()*3));
        this.attach('flowers',x-.38,z+.32,.34,random()*6,1);
      }
    }
  }
  addPlots(plots) {
    for (const p of plots) {
      if (this.plots.has(p.id)) continue;
      const rec=this.attach('plot',p.x*this.tileM,p.z*this.tileM,1.03);
      this.plots.set(p.id,rec);
      const {x,z}=rec.rig.root.position;
      this.attach('flowers',x-.88,z+.57,.42,.7,1);
    }
  }
  sample(u) {
    const {point,forward}=samplePath(this.board,clamp(u,0,this.board.lengthU));
    return {x:point.xU/U_PER_M,z:point.zU/U_PER_M,dx:forward.dx,dz:forward.dz};
  }
  extend(p,animate) {
    const old=this.board;
    if(!old || p.previousRevision!==old.revision || p.revision!==old.revision+1) return false;
    this.finishGrowth();
    const board=this.board={...old,revision:p.revision,lengthU:p.lengthU,entranceId:p.entranceId,
      choices:[...old.choices,p.shape],tiles:old.tiles.concat(p.addedTiles),
      segments:old.segments.concat(p.addedSegments),plots:old.plots.concat(p.addedPlots)};
    this.trail.append(board,old.tiles.length,this.tileM,animate);
    this.addPlots(p.addedPlots);
    this.expand(p.addedTiles,p.addedPlots); this.sproutForest(); this.dressClearing(p.addedTiles);
    this.growth={age:0,first:old.tiles.length,canopyFrom:this.canopy[0].r.rig.root.position.z-this.canopy[0].dz,start:old.lengthU,plots:p.addedPlots.map(v=>this.plots.get(v.id)),nextStep:0,
      old:this.sample(old.lengthU),end:this.sample(board.lengthU)};
    if(!animate) this.finishGrowth();
    else {
      const entry=this.growth.old;
      this.fx.burst('leaf',entry.x,.7,entry.z,9,0xeaa341,2.8);
      this.grow(0);
    }
    this.setSelection(null);
    return true;
  }
  finishGrowth() { if(this.growth) {this.trail.finish(this.growth.first);this.grow(2);} }
  grow(dt) {
    const g=this.growth;
    if(!g) return;
    const t=Math.min(1.9,g.age+=dt);
    const unfold=ease(clamp((t-.30)/1.05,0,1));
    for(const {r,dz} of this.canopy) {
      r.rig.root.position.z=dz+g.canopyFrom+(this.bounds.minZ-g.canopyFrom)*unfold;
      this.batches.sync(r);
    }
    const portal=this.sample(g.start+(this.board.lengthU-g.start)*unfold);
    const root=this.burrow.rig.root;
    root.position.set(portal.x,0,portal.z);
    root.rotation.y=Math.atan2(g.end.dx,g.end.dz+.68);
    root.scale.setScalar(1.05*(1-.95*Math.sin(unfold*Math.PI)**.55));
    this.batches.sync(this.burrow);
    this.bushes.forEach((r,i)=>{
      const side=i?1:-1,k=ease(clamp(t/.64,0,1));
      const p=r.rig.root;
      p.position.set(portal.x+side*(.79+.65*Math.sin(t/1.9*Math.PI)),0,portal.z-.64);
      p.rotation.z=-side*.42*Math.sin(k*Math.PI);
      this.batches.sync(r);
    });
    for(const r of g.plots) {
      r.rig.root.scale.setScalar(1.03*Math.max(.001,ease(clamp((t-1.1)/.42,0,1))));
      this.batches.sync(r);
    }
    if(t>=1.45 && t<1.9 && t>=g.nextStep) {
      const f=clamp((t-1.45)/.45,0,1);
      const p=this.sample(this.board.lengthU*(1-f));
      this.fx.footprint(p.x,p.z,p.dx,p.dz);
      g.nextStep=t+.033;
    }
    if(t>=1.9) this.growth=null;
  }
  setSelection(selection) {
    if(selection===this.selection) return;
    this.selection=selection;
    this.selected=new Set(selection?.plotIds);
    this.preview.clear();
    if(!selection || !this.board) return;
    for(const interval of selection.intervals||[]) {
      const start=interval.startU??interval[0],end=interval.endU??interval[1];
      for(const s of this.board.segments) {
        const lo=Math.max(start,s.startU),hi=Math.min(end,s.endU);
        if(!(hi>lo)) continue;
        const a=this.sample(lo),b=this.sample(hi);
        this.preview.add(place((a.x+b.x)/2,.037,(a.z+b.z)/2,1.36,1,(hi-lo)/U_PER_M,Math.atan2(b.x-a.x,b.z-a.z)),0xffdf75);
      }
    }
    this.preview.flush();
  }
  update(dt) {
    this.trail.clock.value+=dt; this.grow(dt);
    if(!this.selection) return;
    for(const id of this.selected) {
      const p=this.plots.get(id)?.rig.root.position;
      if(p) this.fx.mark(p.x,.044,p.z,1.07,0xffe5a4,.94,.85);
    }
    const {point,radiusU}=this.selection;
    if(point && radiusU>0) this.fx.mark(point.xU/U_PER_M,.042,point.zU/U_PER_M,radiusU/U_PER_M,0xffdb78,.75,.981);
  }
  pick(field,x,y) {
    const point=field.unproject(x,y);
    if(!point || !this.board) return null;
    const wx=point.x,wz=point.z, revision=this.board.revision;
    let nearest=Infinity,plotId=null;
    for(const [id,r] of this.plots) {
      const p=r.rig.root.position;
      const screen=field.project(p.x,.15,p.z);
      const dist=(x-screen.x)**2+(y-screen.y)**2;
      const head=!r.rig.root.visible && field.project(p.x,2.1,p.z);
      const touchesTower=head && y>=head.y-8 && y<=screen.y && Math.abs(x-screen.x)<=15;
      if(screen.onScreen && (dist<=22**2 || touchesTower) && (dist<nearest || (dist===nearest && id<plotId))) {
        nearest=dist; plotId=id;
      }
    }
    if(plotId) return {kind:'plot',plotId,pathRevision:revision};
    let u=null; nearest=.98**2;
    for(let i=0;i<this.board.segments.length;i++) {
      const s=this.board.segments[i],a=this.board.tiles[i],b=this.board.tiles[i+1];
      const dx=b.x-a.x,dz=b.z-a.z;
      const cx=wx-a.x*this.tileM,cz=wz-a.z*this.tileM;
      const along=clamp(cx*dx+cz*dz,0,this.tileM);
      const d=(cx-along*dx)**2+(cz-along*dz)**2;
      if(d<nearest) {nearest=d;u=Math.min(this.board.lengthU-1,s.startU+Math.round(along*U_PER_M));}
    }
    return u===null?null:{kind:'road',u,pathRevision:revision};
  }
  dispose() { this.reset(); this.ground.removeFromParent(); this.store.dispose(); }
}
