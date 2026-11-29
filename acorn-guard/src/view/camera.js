import * as THREE from 'three';

const pitch = THREE.MathUtils.degToRad(55);
const sin = Math.sin(pitch), cos = Math.cos(pitch);
export class FieldCamera {
  constructor(canvas) {
    this.canvas = canvas;
    this.camera = new THREE.PerspectiveCamera(34, 1, .1, 400);
    this.camera.rotation.x = -pitch;
    this.point = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.v = new THREE.Vector3();
    this.ray = new THREE.Raycaster();
    this.ground = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
    this.distance = this.goal = 24;
    this.resize();
  }
  resize(w, h) {
    const b = this.canvas.getBoundingClientRect();
    this.canvasRect = {left:b.left, top:b.top, width:b.width || w || 1, height:b.height || h || 1};
    this.setRect(this.requested);
  }
  setRect(rect) {
    this.requested = rect;
    const b = this.canvasRect, r = rect || b;
    const left = Math.max(b.left,r.left), top = Math.max(b.top,r.top);
    const width = Math.max(1, Math.min(b.left+b.width,r.left+r.width)-left);
    const height = Math.max(1, Math.min(b.top+b.height,r.top+r.height)-top);
    this.rect = {left,top,width,height};
    this.camera.setViewOffset(width,height,b.left-left,b.top-top,b.width,b.height);
    this.fit(this.bounds, !this.moving);
  }
  fit(bounds, snap = false) {
    this.bounds = bounds;
    if (bounds) {
      const {minX,maxX,maxZ} = bounds;
      const minZ = this.overview ? bounds.minZ : Math.max(bounds.minZ,maxZ-32);
      const target = this.target.set((minX+maxX)/2,1.25,(minZ+maxZ)/2);
      const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))*.94;
      const aspect = this.rect.width/this.rect.height;
      let distance = 1;
      for (const x of [minX,maxX]) for (const z of [minZ,maxZ]) for (const y of [0,3.6]) {
        const dz = z-target.z, dy = y-target.y;
        const depth = dy*sin+dz*cos;
        distance = Math.max(distance, depth + Math.abs(x-target.x)/(tan*aspect), depth + Math.abs(dy*cos-dz*sin)/tan);
      }
      this.goal = distance;
      this.camera.far = Math.max(400,distance*3);
      this.camera.updateProjectionMatrix();
    }
    this.moving=!snap;
    if (snap) {this.point.copy(this.target);this.distance=this.goal;}
    this.apply();
  }
  update(dt, locked=false) {
    if (!this.moving || locked) return;
    const t = 1-Math.exp(-dt*3.3);
    this.point.lerp(this.target,t);
    this.distance += (this.goal-this.distance)*t;
    if(this.point.distanceToSquared(this.target)<1e-7 && Math.abs(this.distance-this.goal)<.0005) {
      this.point.copy(this.target); this.distance=this.goal; this.moving=false;
    }
    this.apply();
  }
  apply() {
    this.camera.position.copy(this.point);
    this.camera.position.y += this.distance*sin;
    this.camera.position.z += this.distance*cos;
    this.camera.updateMatrixWorld();
  }
  project(x,y,z,out={}) {
    const p = this.v.set(x,y,z).project(this.camera), b = this.canvasRect, r = this.rect;
    out.x = b.left + (p.x+1)*b.width/2;
    out.y = b.top + (1-p.y)*b.height/2;
    out.onScreen = Math.abs(p.z)<=1 && out.x>=r.left && out.x<=r.left+r.width && out.y>=r.top && out.y<=r.top+r.height;
    return out;
  }
  unproject(x,y) {
    const b=this.canvasRect,r=this.rect;
    if (x<r.left || x>r.left+r.width || y<r.top || y>r.top+r.height) return null;
    this.ray.setFromCamera({x:(x-b.left)*2/b.width-1,y:1-(y-b.top)*2/b.height},this.camera);
    return this.ray.ray.intersectPlane(this.ground,this.v);
  }
}
