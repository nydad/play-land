// The terrain grid coarsens with distance from the exit. Every horizontal
// coordinate fits binary16 exactly. Store the elevation as an 8 m multiple
// plus its residual so the full 1/32 m survey precision survives on the GPU.
// Binary16 is a vertex buffer format only. Vertex math remains highp.
import { BufferAttribute, DataUtils, Float16BufferAttribute, Sphere, Vector3 } from 'three';

export function packSurvey(xyz) {
  const out = new Uint16Array((xyz.length / 3) * 4);
  if (typeof Float16Array !== 'undefined') {
    const half = new Float16Array(out.buffer);
    for (let i = 0, k = 0; i < xyz.length; i += 3, k += 4) {
      const h = xyz[i + 1],
        base = Math.trunc(h / 8) * 8;
      half[k] = xyz[i];
      half[k + 1] = base;
      half[k + 2] = xyz[i + 2];
      half[k + 3] = h - base;
    }
  } else {
    const toHalf = DataUtils.toHalfFloat;
    for (let i = 0, k = 0; i < xyz.length; i += 3, k += 4) {
      const h = xyz[i + 1],
        base = Math.trunc(h / 8) * 8;
      out[k] = toHalf(xyz[i]);
      out[k + 1] = toHalf(base);
      out[k + 2] = toHalf(xyz[i + 2]);
      out[k + 3] = toHalf(h - base);
    }
  }
  return out;
}

function releaseBuffer() {
  // On graphics context loss Stage recreates the survey and attributes.
  // The CPU collision model owns its independent elevations.
  this.array = null;
}
export function uploadSurvey(land, xyz, attrs) {
  const points = new Float16BufferAttribute(packSurvey(xyz).buffer, 4);
  land.setAttribute('survey', points.onUpload(releaseBuffer));
  land.setAttribute('geom', new BufferAttribute(attrs, 4, true).onUpload(releaseBuffer));
  // Terrain visibility is managed by TileMesh. Three only needs the sphere
  // here to sort the single batch. Avoid a second full scan of the map.
  land.boundingSphere = new Sphere(new Vector3(), 20000);
}
