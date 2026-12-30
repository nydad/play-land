import * as T from 'three';
import { clamp } from '../math.js';
import { project } from './lens.js';

// A translucent silhouette shares depth with the course. It represents a
// personal time trace only, and never interacts with the current flight.
export class Ghost {
  constructor(scene) {
    const vertices = [
      0, 0.04, -1, -0.24, 0.03, -0.43, -1.1, 0, 0.03, -0.31, -0.06, 0.64, -0.26, -0.05, 1.3, 0, 0, 1.2, 1.1, 0, 0.03,
      0.24, 0.03, -0.43, 0.31, -0.06, 0.64, 0.26, -0.05, 1.3, 0, -0.15, -0.53, 0, 0.23, -0.65,
    ];
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setIndex([
      0, 1, 11, 1, 2, 3, 1, 3, 11, 3, 4, 5, 3, 5, 11, 0, 11, 7, 7, 11, 8, 7, 8, 6, 5, 8, 11, 5, 9, 8, 0, 10, 1, 0, 7,
      10, 10, 5, 1, 10, 7, 5,
    ]);
    const mat = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      transparent: true,
      color: 0xccfdff,
      opacity: 0.67,
      depthWrite: false,
    });
    mat.forceSinglePass = true;
    this.pilot = new T.Mesh(geo, mat);
    const beams = new T.BufferGeometry();
    this.trail = new T.Mesh(
      beams,
      new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, color: 0x48f8f7, depthWrite: false }),
    );
    beams.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [-1.1, 0, 0.03, -0.98, 0, 0.04, -1.32, 0.04, 4.75, 1.1, 0, 0.03, 0.98, 0, 0.04, 1.32, 0.04, 4.75],
        3,
      ),
    );
    this.pilot.add(this.trail);
    scene.add(this.pilot);
  }
  update(f) {
    const q = f.ghost,
      m = this.pilot;
    m.visible = !!q;
    if (!q) return;
    m.position.set(q.x, q.y, -q.s);
    m.rotation.set(q.pitch, -q.yaw, -q.bank, 'YXZ');
    m.material.opacity = q.alpha;
    m.scale.setScalar(clamp((q.s - f.me.s) * 0.022, 1, 1.85));
    this.trail.material.opacity = q.alpha * 0.82;
  }
  dispose() {
    for (const obj of [this.pilot, this.trail]) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  }
}
export function paintGhost(g, w, h, f, z) {
  const q = f.ghost;
  if (!q) return;
  const p = project(f.cam, q.x, q.y, -q.s, w, h);
  if (p.d < 1 || p.x < w * -0.1 || p.x > w * 1.1 || p.y < 0 || p.y > h) return;
  const stored = z[Math.floor(p.y) * w + Math.floor(p.x)];
  if (stored && p.d - 1 > 1 / stored) return;
  g.save();
  g.globalAlpha = q.alpha;
  const k = ((h * f.cam.focal) / p.d) * clamp((q.s - f.me.s) * 0.022, 1, 1.85);
  g.translate(p.x, p.y);
  g.rotate(q.bank - f.cam.bank);
  g.scale(k, k);
  g.fillStyle = '#c8ffff';
  g.strokeStyle = '#35ffff';
  g.lineWidth = 0.08;
  g.beginPath();
  g.moveTo(-1.08, 0.03);
  g.lineTo(-0.25, -0.31);
  g.lineTo(0, -0.54);
  g.lineTo(0.25, -0.31);
  g.lineTo(1.08, 0.03);
  g.lineTo(0.31, 0.46);
  g.lineTo(0.26, 0.76);
  g.lineTo(-0.26, 0.76);
  g.lineTo(-0.31, 0.46);
  g.closePath();
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(-1.08, 0);
  g.lineTo(-1.34, 1.52);
  g.moveTo(1.08, 0);
  g.lineTo(1.34, 1.52);
  g.stroke();
  g.restore();
}
