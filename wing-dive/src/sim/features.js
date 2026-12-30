// Transfer packed rows instead of structured-cloning tens of thousands
// of individual scene objects. Doubles preserve all sweep/contact inputs.
const stride = 10;
export function packFeatures(items) {
  const out = new Float64Array(stride * items.length);
  for (let i = 0, k = 0; i < items.length; i++, k += stride) {
    const p = items[i];
    out[k] = p.type;
    out[k + 1] = p.x;
    out[k + 2] = p.y;
    out[k + 3] = p.z;
    out[k + 4] = p.w;
    out[k + 5] = p.h;
    out[k + 6] = p.d;
    out[k + 7] = p.tile;
    out[k + 8] = p.roof;
    out[k + 9] = p.light;
  }
  return out;
}
export function unpackFeatures(a) {
  const items = new Array(a.length / stride);
  for (let k = 0, i = 0; k < a.length; k += stride, i++) {
    items[i] = {
      type: a[k],
      x: a[k + 1],
      y: a[k + 2],
      z: a[k + 3],
      w: a[k + 4],
      h: a[k + 5],
      d: a[k + 6],
      tile: a[k + 7],
      roof: a[k + 8],
      light: a[k + 9],
    };
  }
  return items;
}
