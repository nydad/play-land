// The panorama covers one full turn. Crossfade only the far edges, behind
// the start, so a building cannot be reflected into a pair of landmarks.
export function panorama(image) {
  const { width: w, height: h } = image;
  const half = Math.max(1, Math.round(w * 0.042)),
    span = w - 2 * half;
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(span, h) : document.createElement('canvas');
  c.width = span;
  c.height = h;
  const g = c.getContext('2d');
  // Keep the landmark centred. At either end of the texture both input
  // strips contribute half of their colour, with matching derivatives.
  g.drawImage(image, -half, 0);
  g.globalCompositeOperation = 'destination-out';
  for (const end of [0, span]) {
    const grad = g.createLinearGradient(end, 0, end ? end - half : half, 0);
    grad.addColorStop(0, 'rgba(0,0,0,.5)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(end ? end - half : 0, 0, half, h);
  }
  g.globalCompositeOperation = 'destination-over';
  g.drawImage(image, -span - half, 0);
  g.drawImage(image, span - half, 0);
  g.globalCompositeOperation = 'source-over';
  return c;
}
export const samplePanorama = `
  vec2 skyUv(vec3 dir, float horizon){
    float a=atan(dir.x,-dir.z);
    return vec2(.5+a*.15915494+.105*sin(a),horizon+asin(clamp(dir.y,-1.,1.))*.95);
  }
`;
