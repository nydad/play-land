// Each row describes a piece of the town in downhill metres. The same stations
// and surfaces are used by the simulation, both renderers and the camera.
// [building, first, last, left/right offset of the spine at each end,
//  full width, crest clearance at each end, rise above eaves, guiding lights]
// Special lights (*) mark alternate routes with a collectible paper crane.
// prettier-ignore
const districts = {
  // Tile roofs, then a choice of the bazaar awnings or a low arcade.
  market: [200,
    ['roof', 3,37,-4,-6,15,6.3,6.1,1.72,1],
    ['awning',0,21,10,8,9,3,3.1,.42],
    ['roof',28,68,10,10,13.4,5.2,4.2,1.65,'*'],
    ['awning',44,62,-7,-8,14,4.2,4.4,.46],
    ['bridge',73,117,1,4,15,4.1,5,.4,1],
    ['terrace',80,103,-13,-12,10,2.8,2.1,.16],
    ['roof',123,164,4,2,16,6.6,6.1,1.53,1],
    ['awning',117,140,-10,-11,9,3.2,2.8,.26],
    ['roof',151,193,-13,-13,8.8,5,3,1.33],
    ['ramp',173,196,3,-1,14,1.8,6.3,.16,1],
  ],
  // A pair of rail platforms side by side, with staggered ends.
  rail: [230,
    ['terrace',4,34,-1,0,21,4.8,3.7,.28,1],
    ['train',46,122,4,1,9.2,4.38,4.5,.64,1],
    ['train',37,99,-10,-11,8,5.16,5.1,.64,'*'],
    ['awning',60,84,14,14,7,3,2,.28],
    ['ramp',112,139,-11,-10,10,1.4,5.6,.1],
    ['bridge',149,180,-4,1,18,5.8,4.45,.32,1],
    ['roof',134,155,11,12,10,6.5,4.4,1.4],
    ['glass',186,226,1,-1,16,4.7,5,1.9,1],
  ],
  // Two high roofs split at a skylight. One side cuts diagonally
  // back across the alley, leaving a fast route along the cobbles.
  lofts: [224,
    ['glass',3,42,0,1,15,5,4.4,2,1],
    ['roof',12,49,-13,-13,8,7.56,6.4,1.16],
    ['roof',55,93,-6,-4,13,5.9,5.5,1.46,1],
    ['roof',48,84,9,11,13,8.5,8,1.75,'*'],
    ['awning',88,108,11,9,10,3.4,2.6,.58],
    ['bridge',115,154,6,-5,11,4.6,5.1,.2,1],
    ['glass',124,161,-14.8,-14.8,6.8,5.45,4,1.37],
    ['roof',165,212,-2,2,16,6.1,5.7,1.36,1],
    ['terrace',159,188,12.4,13,8.6,3.2,1,.1],
  ],
  // The harbour front; take the long jetty or bounce across canvas sails.
  quay: [226,
    ['roof',3,36,-3,0,19,5.8,4.3,1.7,1],
    ['sail',44,68,2,4,19,3.76,3.5,.94,1],
    ['bridge',44,121,-13,-10,9,4.3,3.2,.35,'*'],
    ['glass',86,133,6,2,14,6.74,6.4,1.9,1],
    ['sail',139,160,2,-2,16,3.1,3.6,1.26,1],
    ['terrace',147,180,14,13,8,4.7,4.3,.12],
    ['roof',174,219,-4,-3,17,5.2,4.4,1.94,1],
    ['bridge',191,224,12,11.3,9.3,3.58,2.8,.21],
  ],
  // A long sweep down the crown of a viaduct and into a narrow alley.
  span: [231,
    ['arch',5,51,0,0,23,4.5,5.1,.16,1],
    ['terrace',61,84,-9,-11,12,3.34,3.56,.12],
    ['roof',56,99,6,4,15,6.1,5,1.6,1],
    ['bridge',97,147,-12,-7,10,4.5,3.1,.35,'*'],
    ['arch',112,156,6,8,12,4,4.9,.24,1],
    ['ramp',172,194,-1,0,14,1.2,6.1,.14,1],
    ['roof',161,198,-13,-14,8,6.7,4.6,1.52],
    ['awning',176,200,13,13,8,3.4,2.6,.37],
  ],
  // The glass canopy cuts from one side of the street to the other.
  gallery: [215,
    ['roof',1,41,1,4,15.4,6.3,5,1.46,1],
    ['awning',7,31,-11.8,-12,8.5,3.6,3.4,.44],
    ['glass',50,105,7,-5,16,6.2,5.8,2.13,1],
    ['terrace',42,71,-12,-12,10,3.7,2.6,.2,'*'],
    ['awning',88,118,12.6,12,8.5,2.9,3,.33],
    ['roof',119,155,-6,-6,17,5.2,4,1.66,1],
    ['glass',130,165,11,9,10,6.5,4.8,1.63],
    ['awning',169,189,-3,-4,15,2.68,2.8,.35,1],
  ],
  // Broad landings at the bell tower and twin gables on the descent.
  bells: [201,
    ['roof',4,38,1,0,22,8.2,6.4,2.34,1],
    ['awning',52,74,-1,-1,14,3.6,3.1,.45,1],
    ['roof',43,81,12,12,9,6.35,5,1.62],
    ['roof',85,131,-8,-10,13.5,8.36,7.62,2.03,'*'],
    ['roof',93,126,6,5,13,7.3,6.4,1.8,1],
    ['terrace',138,172,1,1,21,4.2,3.3,.18,1],
    ['ramp',177,199,3,-1,11,1,4.9,.14,1],
  ],
  // Drop to a street, then run onto the scaffold beside an apartment.
  alley: [197,
    ['roof',0,39,5,3,15,5.5,4.15,1.8,1],
    ['terrace',3,23,-11,-11,11,3.7,2.6,.13],
    ['awning',45,65,10,12,10,2.7,2.4,.35],
    ['bridge',34,90,-11.4,-12.4,9,4.1,3,.32,'*'],
    ['ramp',78,106,0,-2,12,0.53,5.8,.12,1],
    ['roof',108,141,11,12,10,4.4,3.7,1.32],
    ['terrace',124,158,-3,-5,17,7.75,6.4,.2,1],
    ['glass',165,194,1,0,19,5.5,4.65,1.66,1],
  ],
  // A quarry of short garden terraces under a single upward curl.
  steps: [217,
    ['roof',6,41,-2,-3,16,6.8,5.6,1.65,1],
    ['terrace',13,33,12,12,9,4.3,3,.11],
    ['terrace',48,73,-4.5,-6,16.4,5.15,4.4,.15,1],
    ['roof',43,85,11,9,12,6.8,5.34,1.5,'*'],
    ['terrace',83,109,-6,-3,15,3.85,3.26,.12,1],
    ['ramp',117,143,0,2,16,1.56,6.1,.15,1],
    ['bridge',128,188,-13,-11,9,5,4.35,.26],
    ['roof',162,202,3,2,14.2,8.9,6.58,1.97,1],
    ['awning',186,209,14,14,7.4,3.1,2.1,.33],
  ],
  pier: [223,
    ['sail',2,28,1,1,22,4.34,4.16,1.16,1],
    ['bridge',48,94,0,5,14,5.17,4.1,.45,1],
    ['sail',61,87,-12,-12,10,3.6,3.7,1.6],
    ['train',101,164,-5,-3,11,4.4,4.3,.87,1],
    ['train',106,178,10,10,10,5.1,5,.7,'*'],
    ['bridge',178,220,-6,2,11,4.6,3,.4,1],
    ['terrace',177,211,-15.6,-13,6,3.1,2.6,.21],
  ],
  // Local train, signal cabin, glass station and a plunge to an arcade.
  junction: [237,
    ['train',0,57,0,1,10,5.6,4.8,.78,1],
    ['roof',11,39,13,13,8,7.8,6,1.42],
    ['train',9,102,-13,-9,8,4.55,4.71,.47,'*'],
    ['glass',66,112,6,5,15,6.4,5.1,1.98,1],
    ['arch',123,165,1,-1,26,4,3,.15,1],
    ['bridge',177,228,3,-4,12,5.25,4.55,.36,1],
    ['roof',179,222,13,11,7,7.3,5,1.6],
  ],
  cliffs: [236,
    ['terrace',4,29,1,2,18,7.4,6.8,.2,1],
    ['ramp',36,64,1,0,17,4.9,8.4,.25,1],
    ['glass',31,66,-13,-13,7,4.54,3.8,1.23],
    ['bridge',84,135,5,-4,13,6.7,5,.34,1],
    ['roof',91,123,-13.6,-13.6,7.8,8.4,7,1.3,'*'],
    ['sail',142,168,-5,0,16,3.67,4.35,1.34,1],
    ['roof',143,175,11.5,13.2,8.5,7.77,5.97,1.6],
    ['roof',190,232,2,0,21,8.35,6.1,1.85,1],
  ],
};
// Distinct routes. Mirroring is deliberate: a branch preceding a curve
// can put you on its inside, or carry you round the outside at full speed.
// prettier-ignore
const tours=[
  ['market','-steps','alley','-gallery','span','-bells','rail'],
  ['gallery','-rail','bells','-lofts','junction','-market','span'],
  ['quay','-alley','pier','-steps','market','-rail','cliffs'],
  ['-bells','market','-span','lofts','-alley','junction','steps','-gallery'],
  ['-rail','span','gallery','-junction','lofts','-market','bells','-alley'],
  ['junction','lofts','-steps','gallery','-rail','alley','-bells','span'],
  ['pier','-quay','market','-cliffs','rail','-span','steps','-pier'],
  ['steps','-cliffs','-bells','span','-market','quay','-lofts','cliffs'],
];
const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t));
const mix = (a, b, t) => a + (b - a) * t;
const curve = (t) => t * t * (3 - 2 * t);

// Period, lateral swing and base grade. Two spatial frequencies keep
// the road from forming a regular slalom. Cross slope banks the corners.
const lines = [
  [67, 24, 0.214],
  [83, 27, 0.19],
  [61, 22, 0.226],
  [74, 20, 0.221],
  [82, 31, 0.205],
  [69, 23, 0.224],
  [65, 26, 0.206],
  [78, 29, 0.264],
];
export class DescentWorld {
  constructor(theme = 0) {
    this.theme = tours[theme] ? theme : 0;
    this.houses = [];
    this.pickups = [];
    this.sections = [];
    const route = tours[this.theme];
    [this.period, this.swing, this.grade] = lines[this.theme];
    this.flip = [1, -1, 1, 1, -1, 1, -1, 1][this.theme];
    const add = (offset, sign, [kind, a, b, from, to, w, base, end, rise, lane]) => {
      const h = {
        id: -1,
        kind,
        a: offset + a,
        b: offset + b,
        from: sign * from,
        to: sign * to,
        w,
        base,
        end,
        rise,
        style: (this.houses.length * 31 + theme * 113) % 149,
        lane,
      };
      this.houses.push(h);
      return h;
    };
    add(0, 1, ['roof', -11, 10, 0, 0, 16, 8.4, 8.1, 1.46]);
    // The first landing is generous even with a short pull. Beyond it
    // the main and side routes introduce the materials of this town.
    const [side, landing, middle, last] = [
      [1, 'roof', 'roof', 'bridge'],
      [-1, 'roof', 'glass', 'arch'],
      [-1, 'glass', 'roof', 'bridge'],
      [1, 'roof', 'bridge', 'roof'],
      [-1, 'bridge', 'train', 'glass'],
      [1, 'terrace', 'train', 'arch'],
      [1, 'glass', 'bridge', 'train'],
      [-1, 'roof', 'terrace', 'roof'],
    ][this.theme];
    const crest = { roof: 1.52, glass: 1.88, bridge: 0.36, train: 0.76, arch: 0.2, terrace: 0.16 };
    const canvas = this.theme === 2 || this.theme === 6 ? 'sail' : 'awning';
    add(0, side, [landing, 23, 60, 0, 0, 18, 7.15, 6.2, crest[landing], 1]);
    add(0, side, ['terrace', 8, 33, -14, -14, 8, 4.38, 3, 0.12]);
    add(0, side, [canvas, 12, 43, 14, 14, 8, 3.27, 3, 0.45]);
    add(0, side, ['roof', 45, 81, 14, 14, 8, 6.15, 5.86, 1.4]);
    add(0, side, [middle, 68, 109, -3, -3, middle === 'train' ? 10 : 14, 5.76, 5.12, crest[middle], 1]);
    add(0, side, [canvas, 84, 105, 11, 11, 11, 3.57, 3.6, 0.46]);
    add(0, side, [last, 117, 156, -1, 1, last === 'train' ? 10 : 17, 4.8, 4.23, crest[last], 1]);
    add(0, side, ['roof', 111, 147, -14.5, -14.5, 7.8, 7.5, 6.95, 1.16]);
    let pos = 164;
    const special = [0, Math.floor(route.length / 2), route.length - 2];
    const medals = [];
    for (let i = 0; i < route.length; i++) {
      const flip = route[i][0] === '-',
        name = route[i].replace('-', '');
      const [length, ...rows] = districts[name];
      this.sections.push({ a: pos, b: pos + length, name });
      for (const row of rows) {
        const h = add(pos, flip ? -1 : 1, row);
        if (h.lane === '*' && special.includes(i)) medals.push(h);
      }
      pos += length;
    }
    add(pos, 1, ['ramp', 3, 29, 0, 0, 20, 1.2, 6, 0.2, 1]);
    add(pos, 1, ['roof', 48, 84, 0, 0, 25, 8.54, 5, 1.88, 1]);
    add(pos, 1, ['terrace', 94, 127, 0, 0, 28, 4.56, 1.18, 0.14, 1]);
    this.length = pos + 163;
    this.houses.sort((a, b) => a.a - b.a);
    this.bins = Array.from({ length: Math.ceil(this.length / 32) + 4 }, () => []);
    for (const [id, h] of this.houses.entries()) {
      h.id = id;
      for (
        let k = Math.max(0, Math.floor((h.a - 32) / 32));
        k <= Math.min(this.bins.length - 1, Math.floor((h.b + 32) / 32));
        k++
      )
        this.bins[k].push(h);
      if (!h.lane) continue;
      const index = medals.indexOf(h);
      const n = Math.max(2, Math.round((h.b - h.a) / 10));
      for (let t = 0; t < n; t++) {
        const s = mix(h.a, h.b, (t + 0.5) / n),
          x = this.deckX(h, s);
        const crane = index !== -1 && t === Math.floor(n / 2);
        this.pickups.push({
          id: -1,
          kind: crane ? 'crane' : 'spark',
          x,
          y: this.deckY(h, x, s) + (crane ? 1.55 : 1.28),
          z: -s,
          s,
          houseId: id,
          index: crane ? index : -1,
        });
      }
    }
    this.pickups.sort((a, b) => a.s - b.s);
    this.pickups.forEach((q, i) => (q.id = i));
    this.cranes = this.pickups.filter((q) => q.kind === 'crane');
    this.start = { x: 0, y: this.deckY(this.houses[0], 0, 0), z: 0, houseId: 0 };
    this.goal = {
      x: this.center(this.length),
      y: this.ground(this.center(this.length), -this.length),
      z: -this.length,
    };
  }
  center(s) {
    if (s <= 50) return 0;
    const u = s - 50,
      t = u / this.period;
    const a = clamp(u / 88);
    return this.flip * curve(a) * (this.swing * Math.sin(t) + 7.75 * Math.sin(0.47 * t + this.theme * 0.56));
  }
  heading(s) {
    return Math.atan(this.center(s + 0.5) - this.center(s - 0.5));
  }
  width(s) {
    return 21.75 + 1.9 * Math.sin(s * 0.0124 + this.theme) + 1.1 * Math.sin(s * 0.031);
  }
  ground(x, z) {
    // Long runs of steeper roofs alternate with lower square approaches.
    const s = -z,
      t = s / this.period,
      phase = this.theme * 0.77;
    const road = -(this.grade * s + 4.5 * (Math.sin(t + phase) - Math.sin(phase)) + 1.13 * Math.sin(t * 2.31));
    const dx = x - this.center(s);
    return road + dx * 0.024 * Math.sin(t) + (0.006 * dx * dx) / (1 + Math.abs(dx) * 0.07);
  }
  deckX(h, s) {
    return this.center(s) + mix(h.from, h.to, clamp((s - h.a) / (h.b - h.a)));
  }
  deckY(h, x, s) {
    const t = clamp((s - h.a) / (h.b - h.a)),
      c = this.deckX(h, s);
    const q = clamp((Math.abs(x - c) * 2) / h.w);
    let y = this.ground(c, -s) + mix(h.base, h.end, t);
    if (h.kind === 'ramp') y -= 3.1 * t * (1 - t);
    if (h.kind === 'arch') y += 2.23 * Math.sin(t * Math.PI);
    if (h.kind === 'sail') y -= 0.93 * Math.sin(t * Math.PI);
    if (h.kind === 'train' || h.kind === 'glass') return y - h.rise * q * q;
    if (h.kind === 'sail') return y + h.rise * q * q;
    return y - h.rise * q;
  }
  near(s) {
    return this.bins[clamp(Math.floor(s / 32), 0, this.bins.length - 1)];
  }
  houseAt(x, z, margin = 0) {
    const s = -z;
    for (const h of this.near(s)) {
      if (s < h.a - margin || s > h.b + margin) continue;
      if (Math.abs(x - this.deckX(h, s)) <= h.w * 0.5 + margin + 1e-8) return h;
    }
    return null;
  }
  surface(x, z) {
    const h = this.houseAt(x, z);
    return h ? this.deckY(h, x, -z) : this.ground(x, z);
  }
}
