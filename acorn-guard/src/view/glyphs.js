import * as THREE from 'three';

// Damage numbers and the "★N" labels used to be painted on a full-screen 2D canvas laid over the game: every frame a
// label showed, that canvas was cleared, drawn into and committed to the compositor (about a tenth of a throttled
// phone's main thread at stage 20). They are now instanced glyph quads in the game's own WebGL canvas, one extra draw
// call after the scene, from one atlas of glyphs rasterised once.
//
// The atlas is an RGBA texture whose red channel is a glyph's fill coverage and whose green channel is the fill with its
// dark outline around it. A label draws every glyph's outline first, then every glyph's fill, so a neighbour's outline
// never cuts into a glyph. The label colour is a per-instance value, so one atlas serves every style.
export const GLYPH = { font: 64, cell: 92, stroke: 9, columns: 12, rows: 6 };
const OUTLINE_COLOR = [0x17 / 255, 0x14 / 255, 0x20 / 255];
const FACE = '"Jua", "Malgun Gothic", sans-serif';
// Everything the game prints in a number label. Glyphs outside this list are added the first time they are seen.
// 3.2.0: 불씨 (the ember's number) joins them, and ⊘ replaces ▼ (that one pointed down like 방어↓). 만, 억 and 조 are the units of a big count
// (data/units.js): painted with the rest, once, so a late fight's first '치명! 6만' paints nothing.
// The canvas's font stack ends in the system fonts, not in the lazy full face, so every one of them must be in the HUD's Jua subset (ui/jua-hud.woff2,
// scripts/subset-font.py): a glyph missing there was drawn wider, in another font (3.2.0 round 2: 억).
// 3.5.0: 둘로 (a worm's split) and ❄ (a hit the beetle's snowball took) join them. 3.6.0: 퐁 (the hero's falls and a leader's). 3.7.0: 송진 (솔숲).
export const PRELOAD = '0123456789.+-×−!: Lv치명감전깨짐방어↓약점곳간불씨★⊘\u{1F6E1}만억조둘로❄퐁송진⚡◎✦';
// Shapes are drawn as paths, not text: they look the same on every device and never depend on an emoji font.
export const SHAPES = { '★': 0.9, '⊘': 0.82, '\u{1F6E1}': 0.78, '❄': 0.86,
  // 5.0.0 the pairings are icons, not words: a bolt (shock), a target ring (a flipped body's weak side), a shard (a frozen body shattered). A softened
  // armour keeps its ↓.
  '⚡': 0.62, '◎': 0.84, '✦': 0.72 };
const SKIP = '︎️';

function shapePath(pen, ch, x, y, em) {
  pen.beginPath();
  if (ch === '★') {
    const outer = em * 0.5, inner = outer * 0.42;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? inner : outer, a = -Math.PI / 2 + i * Math.PI / 5;
      pen[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + 0.04 * em + r * Math.sin(a));
    }
  } else if (ch === '⚡') {
    for (const [i, [px, py]] of [[0.08, -0.46], [-0.27, 0.08], [-0.04, 0.08], [-0.12, 0.46], [0.27, -0.12], [0.03, -0.12], [0.2, -0.46]].entries())
      pen[i ? 'lineTo' : 'moveTo'](x + px * em, y + py * em);
  } else if (ch === '✦') {
    for (let i = 0; i < 8; i++) {
      const r = em * (i % 2 ? 0.13 : 0.42), a = i * Math.PI / 4;
      pen[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a));
    }
  } else if (ch === '◎') {
    for (const [r, turn] of [[0.37, 1], [0.25, -1], [0.12, 1]]) {
      for (let i = 0; i < 16; i++) {
        const a = turn * i * Math.PI / 8;
        pen[i ? 'lineTo' : 'moveTo'](x + r * em * Math.cos(a), y + r * em * Math.sin(a));
      }
      pen.closePath();
    }
  } else if (ch === '⊘') {
    // A ring with a slash: this kind of attack barely works on that body. The outer ring and the slash wind one way, the inner ring the
    // other, so the ring is hollow and the slash crosses the hole. Only moveTo / lineTo / closePath: no arc, so a stub canvas can paint it.
    const outer = 0.36 * em, inner = 0.22 * em, steps = 20, slash = 0.07 * em, reach = outer * 0.95, d = Math.SQRT1_2;
    for (let i = 0; i < steps; i++) {
      const a = i * 2 * Math.PI / steps;
      pen[i ? 'lineTo' : 'moveTo'](x + outer * Math.cos(a), y + outer * Math.sin(a));
    }
    pen.closePath();
    for (let i = 0; i < steps; i++) {
      const a = -i * 2 * Math.PI / steps;
      pen[i ? 'lineTo' : 'moveTo'](x + inner * Math.cos(a), y + inner * Math.sin(a));
    }
    pen.closePath();
    pen.moveTo(x - d * (reach - slash), y - d * (reach + slash)); pen.lineTo(x + d * (reach + slash), y + d * (reach - slash));
    pen.lineTo(x + d * (reach - slash), y + d * (reach + slash)); pen.lineTo(x - d * (reach + slash), y - d * (reach - slash));
  } else if (ch === '❄') {
    // 3.5.0 a snowflake: three bars through the middle and a short cross bar near each tip, all wound the same way (moveTo / lineTo only).
    const r = 0.38 * em, w = 0.055 * em;
    const bar = (ax, ay, bx, by) => {
      const l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l * w, ny = (bx - ax) / l * w;
      pen.moveTo(ax + nx, ay + ny); pen.lineTo(bx + nx, by + ny); pen.lineTo(bx - nx, by - ny); pen.lineTo(ax - nx, ay - ny); pen.closePath();
    };
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 2 + i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), k = 0.62 * r, t = 0.2 * em;
      if (i < 3) bar(x - r * c, y - r * s, x + r * c, y + r * s);
      bar(x + k * c - t * s, y + k * s + t * c, x + k * c + t * s, y + k * s - t * c);
    }
  } else {
    // A heart-less little shield: flat top, straight sides, a pointed bottom.
    pen.moveTo(x - 0.3 * em, y - 0.32 * em); pen.lineTo(x + 0.3 * em, y - 0.32 * em); pen.lineTo(x + 0.3 * em, y + 0.04 * em);
    pen.quadraticCurveTo(x + 0.3 * em, y + 0.28 * em, x, y + 0.38 * em);
    pen.quadraticCurveTo(x - 0.3 * em, y + 0.28 * em, x - 0.3 * em, y + 0.04 * em);
  }
  pen.closePath();
}

export class GlyphAtlas {
  // makeCanvas: where glyphs are painted (a DOM canvas; tests hand in a stub).
  constructor(makeCanvas = () => document.createElement('canvas')) {
    const { cell, columns, rows } = GLYPH;
    this.width = cell * columns;
    this.height = cell * rows;
    this.makeCanvas = makeCanvas;
    this.cells = new Map();
    this.layouts = new Map();
    this.version = 1;
    this.texture = new THREE.DataTexture(new Uint8Array(this.width * this.height * 4), this.width, this.height);
    const t = this.texture;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.colorSpace = THREE.NoColorSpace;
    t.flipY = false;
    t.unpackAlignment = 1;
    this.layers = null;
    for (const ch of PRELOAD) this.cell(ch);
    this.paintAll();
  }
  // The cell of a character, allocated on first use. A full atlas answers with '?' (never hit by the game's own text).
  cell(ch) {
    let c = this.cells.get(ch);
    if (c) return c;
    const { columns, rows, cell } = GLYPH, index = this.cells.size;
    if (index >= columns * rows) return this.cells.get('0');
    const col = index % columns, row = (index / columns) | 0;
    c = { ch, col, row, advance: 0, u0: col * cell / this.width, v0: row * cell / this.height,
      u1: (col + 1) * cell / this.width, v1: (row + 1) * cell / this.height, painted: false };
    this.cells.set(ch, c);
    return c;
  }
  surface() {
    if (this.layers) return this.layers;
    const { cell } = GLYPH, make = () => {
      const canvas = this.makeCanvas();
      canvas.width = canvas.height = cell;
      return canvas.getContext('2d', { willReadFrequently: true });
    };
    return (this.layers = { whole: make(), fill: make() });
  }
  // Paints one character into both layers and copies their alpha into the atlas pixels.
  paint(c) {
    const { font, cell, stroke } = GLYPH, { whole, fill } = this.surface(), mid = cell / 2;
    for (const pen of [whole, fill]) {
      pen.clearRect(0, 0, cell, cell);
      pen.font = font + 'px ' + FACE;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.lineJoin = 'round';
      pen.lineWidth = stroke;
      pen.fillStyle = pen.strokeStyle = '#fff';
    }
    const shape = SHAPES[c.ch];
    c.advance = shape ? shape * font : whole.measureText(c.ch).width;
    if (c.ch !== ' ') {
      if (shape) {
        shapePath(whole, c.ch, mid, mid, font); whole.stroke(); whole.fill();
        shapePath(fill, c.ch, mid, mid, font); fill.fill();
      } else {
        whole.strokeText(c.ch, mid, mid); whole.fillText(c.ch, mid, mid);
        fill.fillText(c.ch, mid, mid);
      }
    }
    const a = whole.getImageData(0, 0, cell, cell).data, b = fill.getImageData(0, 0, cell, cell).data;
    const pixels = this.texture.image.data, x0 = c.col * cell, y0 = c.row * cell;
    for (let y = 0; y < cell; y++) {
      let at = ((y0 + y) * this.width + x0) * 4, from = y * cell * 4 + 3;
      for (let x = 0; x < cell; x++, at += 4, from += 4) {
        pixels[at] = b[from]; pixels[at + 1] = a[from]; pixels[at + 2] = 0; pixels[at + 3] = 255;
      }
    }
    c.painted = true;
  }
  paintAll() {
    for (const c of this.cells.values()) this.paint(c);
    this.texture.needsUpdate = true;
    this.layouts.clear();
    this.version++;
  }
  // The web font arrives after the first paint: repaint every glyph in its own cell when it does.
  settle(fonts = globalThis.document?.fonts) {
    return fonts?.load?.(GLYPH.font + 'px Jua', PRELOAD).then(() => this.paintAll(), () => {});
  }
  // Glyph quads of one label, positioned along its width: { advance, count, data: [centre offset, u0, v0, u1, v1, ...] }.
  layout(text) {
    let found = this.layouts.get(text);
    if (found) return found;
    const list = [];
    let pen = 0;
    for (const ch of text) {
      if (SKIP.includes(ch)) continue;
      const c = this.cell(ch);
      if (!c.painted) { this.paint(c); this.texture.needsUpdate = true; }
      if (ch !== ' ') list.push(pen + c.advance / 2, c.u0, c.v0, c.u1, c.v1);
      pen += c.advance;
    }
    found = { advance: pen, count: list.length / 5, data: Float32Array.from(list) };
    this.layouts.set(text, found);
    return found;
  }
  dispose() {
    this.texture.dispose();
  }
}

// The instanced quads of one frame: [rect(4), uv(4), colour(4), pass(1)] per glyph. Outlines (pass 1) come first, fills
// (pass 0) after them, so the draw order inside the one call is every outline, then every fill.
const STRIDE = 13;
const vertex = /* glsl */ `
uniform vec2 uView;
attribute vec4 aRect;
attribute vec4 aUv;
attribute vec4 aColor;
attribute float aPass;
varying vec2 vUv;
varying vec4 vColor;
varying float vPass;
void main() {
  vec2 corner = position.xy;
  vec2 at = aRect.xy + corner * aRect.zw;
  gl_Position = vec4(at.x / uView.x * 2. - 1., 1. - at.y / uView.y * 2., 0., 1.);
  vUv = mix(aUv.xy, aUv.zw, corner * .5 + .5);
  vColor = aColor;
  vPass = aPass;
}`;
const fragment = /* glsl */ `
uniform sampler2D uMap;
varying vec2 vUv;
varying vec4 vColor;
varying float vPass;
void main() {
  vec2 coverage = texture2D(uMap, vUv).rg;
  float a = mix(coverage.r, coverage.g, vPass) * vColor.a;
  if (a < .004) discard;
  gl_FragColor = vec4(vColor.rgb, a);
}`;
export class GlyphQuads {
  constructor(atlas, capacity = 1024) {
    this.capacity = capacity;
    this.count = 0;
    this.outlines = 0;
    this.fills = 0;
    this.data = new Float32Array(2 * capacity * STRIDE);
    const buffer = this.buffer = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1).setUsage(THREE.DynamicDrawUsage);
    const geometry = this.geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.setAttribute('aRect', new THREE.InterleavedBufferAttribute(buffer, 4, 0));
    geometry.setAttribute('aUv', new THREE.InterleavedBufferAttribute(buffer, 4, 4));
    geometry.setAttribute('aColor', new THREE.InterleavedBufferAttribute(buffer, 4, 8));
    geometry.setAttribute('aPass', new THREE.InterleavedBufferAttribute(buffer, 1, 12));
    geometry.instanceCount = 0;
    this.uniforms = { uView: { value: new THREE.Vector2(1, 1) }, uMap: { value: atlas.texture } };
    this.material = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vertex, fragmentShader: fragment,
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.matrixAutoUpdate = false;
    this.scene = new THREE.Scene();
    this.scene.matrixWorldAutoUpdate = false;
    this.scene.add(this.mesh);
    this.camera = new THREE.Camera();
  }
  resize(w, h) {
    this.uniforms.uView.value.set(w, h);
  }
  begin() {
    this.outlines = this.fills = 0;
  }
  // One label's glyphs: x, y is the centre of the text, scale is CSS pixels per atlas pixel, colour is sRGB in 0..1.
  put(layout, x, y, scale, r, g, b, alpha) {
    const { data: glyphs, count, advance } = layout;
    if (this.outlines + count > this.capacity) return;
    const half = GLYPH.cell / 2 * scale, start = x - advance / 2 * scale, o = this.outlines * STRIDE;
    for (let i = 0; i < count; i++) {
      const k = i * 5, at = start + glyphs[k] * scale, row = o + i * STRIDE;
      this.write(row, at, y, half, glyphs, k, OUTLINE_COLOR[0], OUTLINE_COLOR[1], OUTLINE_COLOR[2], alpha, 1);
      this.write(this.capacity * STRIDE + row, at, y, half, glyphs, k, r, g, b, alpha, 0);
    }
    this.outlines += count;
  }
  write(row, x, y, half, glyphs, k, r, g, b, alpha, pass) {
    const d = this.data;
    d[row] = x; d[row + 1] = y; d[row + 2] = half; d[row + 3] = half;
    d[row + 4] = glyphs[k + 1]; d[row + 5] = glyphs[k + 2]; d[row + 6] = glyphs[k + 3]; d[row + 7] = glyphs[k + 4];
    d[row + 8] = r; d[row + 9] = g; d[row + 10] = b; d[row + 11] = alpha; d[row + 12] = pass;
  }
  // Packs the fills behind the outlines and tells the geometry how much to draw.
  end() {
    const n = this.outlines, d = this.data, stride = STRIDE, cap = this.capacity * stride;
    if (n) {
      d.copyWithin(n * stride, cap, cap + n * stride);
      const ranges = this.buffer.updateRanges;
      ranges.length = 0;
      ranges.push({ start: 0, count: 2 * n * stride });
      this.buffer.needsUpdate = true;
    }
    this.count = this.geometry.instanceCount = 2 * n;
    this.mesh.visible = n > 0;
    return n;
  }
  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
