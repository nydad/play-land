// A tailored freefall suit in metres. All parts use the same indexed buffer.
// Skin weights distinguish the inflatable arm wings from the leg wing where
// they meet the body, even when both surfaces occupy the same cross-section.
import { BufferGeometry, Float32BufferAttribute } from 'three';

const TAU = Math.PI * 2;
const { abs, sin, cos, pow, min, max, PI, sqrt } = Math;
const clamp = (u) => min(1, max(0, u));
const lerp = (a, b, t) => a + t * (b - a);
const signed = (a, t) => Math.sign(a) * pow(abs(a), t);
const norm = ([x, y, z]) => {
  const k = Math.hypot(x, y, z) || 1;
  return [x / k, y / k, z / k];
};
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a, y * b - x * a];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// Shader surfaces. Codes below 10 are also the solid paints and trims.
const RUBBER = 0,
  CARBON = 1,
  STEEL = 2,
  IVORY = 3,
  SUIT = 4,
  SHADOW = 5,
  ACCENT = 6,
  SILVER = 7,
  LED = 8,
  PULL = 9;
const SHELL = 10,
  GLASS = 11,
  WING = 12,
  TAIL = 13,
  JACKET = 14,
  PACK = 15,
  GRIP = 16,
  STRAP = 17,
  RISER = 18,
  ZIP = 19,
  BADGE = 20,
  ALTIMETER = 21;
const CORE = 0,
  ARM = 1,
  LEG = 2,
  HEAD = 3;

function makeBuilder(lean) {
  const pos = [],
    uv = [],
    info = [],
    idx = [],
    pairs = [];
  let part = CORE;
  function grid(cols, rows, style, at, loop = false) {
    const base = pos.length / 3;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows;
        const p = at(u, v, j);
        pos.push(p[0], p[1], p[2]);
        uv.push(p[3] ?? u, p[4] ?? v);
        info.push(style, part, p[5] ?? 1);
        if (i < cols && j < rows) {
          const a = base + j * (cols + 1) + i,
            b = a + 1,
            c = a + cols + 1,
            d = c + 1;
          idx.push(a, b, c, c, b, d);
        }
      }
      if (loop) pairs.push(base + j * (cols + 1), base + j * (cols + 1) + cols);
    }
  }
  // Sections [axis location, transverse center, lift, half width, half depth].
  // Squared elliptical sections allow the same loft for tape, footwear and rig.
  function loft(style, axis, coords, n = 16, square = 1) {
    if (lean) n = max(6, 2 * Math.round(0.3 * n));
    grid(
      n,
      coords.length - 1,
      style,
      (u, v, j) => {
        const [a, x, y, w, h, tone = 1] = coords[j],
          theta = u * TAU;
        const d = x + w * signed(sin(theta), square),
          e = y + h * signed(cos(theta), square);
        const p = axis === 'x' ? [a, e, d] : axis === 'y' ? [d, a, e] : [d, e, a];
        return [...p, u, v, tone];
      },
      true,
    );
  }
  function globe(style, x, y, z, w, h, d, n = 10, steps = 5) {
    if (lean) {
      n = max(6, n - 4);
      steps = max(3, steps - 2);
    }
    grid(
      n,
      steps,
      style,
      (u, v) => {
        const t = TAU * u,
          l = (v - 0.5) * PI,
          r = max(0.001, cos(l));
        return [x + w * sin(t) * r, y + h * cos(t) * r, z + d * sin(l)];
      },
      true,
    );
  }
  function tube(style, points, radius, cols = 5) {
    if (lean) {
      cols = max(4, cols - 2);
      if (points.length > 7) points = points.filter((_, j) => j % 2 === 0 || j === points.length - 1);
    }
    const axes = [];
    for (let i = 0; i < points.length; i++) {
      const t = norm(sub(points[min(points.length - 1, i + 1)], points[max(i - 1, 0)]));
      const base = i === 0 ? (abs(t[1]) > 0.93 ? [1, 0, 0] : [0, 1, 0]) : axes[i - 1][0];
      const a = norm(cross(t, base)),
        b = norm(cross(a, t));
      axes.push([b, a]);
    }
    grid(
      cols,
      points.length - 1,
      style,
      (u, v, j) => {
        const [a, b] = axes[j],
          p = points[j];
        const h = cos(TAU * u) * radius,
          d = sin(TAU * u) * radius;
        return [p[0] + a[0] * h + b[0] * d, p[1] + a[1] * h + b[1] * d, p[2] + a[2] * h + b[2] * d];
      },
      true,
    );
  }
  function bake() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setAttribute('cut', new Float32BufferAttribute(info, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const a = g.attributes.normal.array;
    for (let i = 0; i < pairs.length; i += 2) {
      const m = pairs[i] * 3,
        n = pairs[i + 1] * 3;
      for (let k = 0; k < 3; k++) a[m + k] = a[n + k] = (a[m + k] + a[n + k]) * 0.5;
    }
    g.normalizeNormals();
    return g;
  }
  return {
    lean,
    grid,
    loft,
    globe,
    tube,
    bake,
    region(id) {
      part = id;
    },
  };
}

function torso({ lean, loft, globe, tube, grid, region }) {
  region(CORE);
  // Curved upper body, reinforced chest and flexible collar.
  loft(
    JACKET,
    'z',
    [
      [-0.598, 0, 0.093, 0.078, 0.062, 0.63],
      [-0.561, 0, 0.068, 0.169, 0.093],
      [-0.523, 0, 0.047, 0.226, 0.111],
      [-0.45, 0, 0.026, 0.25, 0.129],
      [-0.378, 0, 0.014, 0.221, 0.141],
      [-0.295, 0, 0.01, 0.193, 0.142],
      [-0.15, 0, -0.002, 0.151, 0.121],
      [-0.069, 0, -0.008, 0.152, 0.128],
      [0.045, 0, -0.02, 0.18, 0.132],
      [0.137, 0, -0.03, 0.192, 0.107],
      [0.212, 0, -0.035, 0.128, 0.09, 0.65],
      [0.234, 0, -0.03, 0.031, 0.018, 0.55],
    ],
    20,
    0.8,
  );
  loft(RUBBER, 'z', [
    [-0.695, 0, 0.152, 0.073, 0.093],
    [-0.615, 0, 0.124, 0.093, 0.116],
    [-0.54, 0, 0.092, 0.119, 0.11],
    [-0.501, 0, 0.066, 0.082, 0.081],
  ]);
  // Torso harness wraps from the rig over both shoulders to the hip buckles.
  for (const s of [-1, 1]) {
    const strap = [
      [-0.557, 0.138, 0.125],
      [-0.576, 0.143, 0.074],
      [-0.549, 0.148, -0.023],
      [-0.486, 0.151, -0.093],
      [-0.411, 0.152, -0.117],
      [-0.315, 0.145, -0.107],
      [-0.221, 0.129, -0.09],
      [-0.12, 0.114, -0.102],
      [-0.04, 0.113, -0.116],
      [0.079, 0.14, -0.102],
    ];
    grid(lean ? 1 : 5, strap.length - 1, STRAP, (u, v, j) => {
      const [z, x, y] = strap[j],
        d = (u - 0.5) * 0.058;
      const front = j < 3 ? 1 - j / 3 : 0;
      return [s * (x + d), y + (j < 3 ? 0.003 : -0.015) + d * 0.58, z - front * 0.01];
    });
    if (!lean)
      tube(
        SUIT,
        strap.map(([z, x, y]) => [s * (x + 0.029), y + (z < -0.54 ? 0.017 : 0.001), z - (z < -0.54 ? 0.009 : 0)]),
        0.005,
      );
    // Side connectors and stainless adjusters.
    for (const z of [-0.38, -0.029]) {
      const x = z < -0.1 ? 0.15 : 0.113,
        y = z < -0.1 ? -0.137 : -0.135;
      loft(
        STEEL,
        'z',
        [
          [z - 0.029, s * x, y, 0.035, 0.004],
          [z - 0.022, s * x, y, 0.038, 0.012],
          [z + 0.022, s * x, y, 0.038, 0.012],
          [z + 0.029, s * x, y, 0.035, 0.005],
        ],
        10,
        0.4,
      );
      if (!lean)
        loft(
          RUBBER,
          'z',
          [
            [z - 0.018, s * x, y - 0.013, 0.026, 0.002],
            [z + 0.018, s * x, y - 0.013, 0.026, 0.002],
          ],
          8,
          0.4,
        );
      if (!lean)
        tube(
          SILVER,
          [
            [s * (x - 0.038), y - 0.015, z],
            [s * (x + 0.038), y - 0.015, z],
          ],
          0.005,
          6,
        );
    }
    tube(
      CARBON,
      [
        [s * 0.14, 0.122, -0.31],
        [s * 0.192, 0.061, -0.265],
        [s * 0.182, -0.042, -0.235],
        [s * 0.14, -0.099, -0.205],
      ],
      0.02,
      6,
    );
    tube(
      RISER,
      [
        [s * 0.163, 0.096, -0.051],
        [s * 0.185, 0.042, 0.012],
        [s * 0.188, -0.045, 0.048],
        [s * 0.136, -0.097, 0.07],
      ],
      0.023,
      6,
    );
    tube(
      SILVER,
      [
        [s * 0.202, 0.013, 0.032],
        [s * 0.19, 0.041, 0.001],
      ],
      0.007,
    );
    // Emergency release handles, deliberately asymmetric.
    tube(
      s === 1 ? PULL : ACCENT,
      [
        [s * 0.117, -0.124, -0.275],
        [s * 0.1, -0.138, -0.243],
        [s * 0.065, -0.153, -0.239],
        [s * 0.065, -0.161, -0.277],
        [s * 0.102, -0.147, -0.291],
      ],
      0.011,
      7,
    );
  }
  loft(
    STRAP,
    'x',
    [
      [-0.154, -0.428, -0.108, 0.026, 0.011],
      [-0.097, -0.428, -0.123, 0.026, 0.011],
      [0, -0.428, -0.123, 0.026, 0.011],
      [0.152, -0.428, -0.113, 0.026, 0.011],
    ],
    8,
    0.42,
  );
  loft(
    SILVER,
    'x',
    [
      [-0.038, -0.428, -0.125, 0.029, 0.014],
      [0.023, -0.428, -0.125, 0.029, 0.014],
    ],
    10,
    0.45,
  );
  loft(
    RUBBER,
    'x',
    [
      [-0.027, -0.428, -0.132, 0.021, 0.012],
      [0.014, -0.428, -0.132, 0.021, 0.012],
    ],
    10,
    0.45,
  );
  // Central textile and covered closure on the sternum.
  tube(
    ZIP,
    [
      [0, -0.07, -0.58],
      [0, -0.107, -0.48],
      [0, -0.135, -0.344],
      [0, -0.138, -0.237],
      [0, -0.122, -0.165],
      [0, -0.151, 0.009],
      [0, -0.132, 0.176],
    ],
    0.007,
  );
  // The pack has two bulging compartments above a shaped carbon cradle.
  loft(
    RUBBER,
    'z',
    [
      [-0.503, 0, 0.12, 0.1, 0.034],
      [-0.46, 0, 0.128, 0.157, 0.058],
      [-0.35, 0, 0.115, 0.171, 0.064],
      [-0.16, 0, 0.099, 0.155, 0.061],
      [0.047, 0, 0.101, 0.163, 0.064],
      [0.13, 0, 0.094, 0.132, 0.05],
      [0.153, 0, 0.082, 0.026, 0.016],
    ],
    18,
    0.58,
  );
  loft(
    PACK,
    'z',
    [
      [-0.481, 0, 0.15, 0.083, 0.024],
      [-0.458, 0, 0.173, 0.132, 0.034],
      [-0.406, 0, 0.178, 0.146, 0.044],
      [-0.323, 0, 0.171, 0.146, 0.045],
      [-0.244, 0, 0.166, 0.142, 0.04],
      [-0.187, 0, 0.159, 0.139, 0.037],
      [-0.176, 0, 0.155, 0.134, 0.033],
      [-0.163, 0, 0.157, 0.138, 0.037],
      [-0.125, 0, 0.165, 0.144, 0.043],
      [-0.043, 0, 0.166, 0.15, 0.046],
      [0.056, 0, 0.158, 0.148, 0.047],
      [0.112, 0, 0.149, 0.138, 0.04],
      [0.135, 0, 0.133, 0.104, 0.021],
      [0.14, 0, 0.12, 0.04, 0.009],
    ],
    24,
    0.49,
  );
  for (const s of [-1, 1]) {
    const seam = [
      [0.092, 0.181, -0.474],
      [0.125, 0.204, -0.43],
      [0.132, 0.203, -0.372],
      [0.124, 0.195, -0.265],
      [0.111, 0.189, -0.181],
      [0.128, 0.197, -0.115],
      [0.137, 0.197, -0.023],
      [0.135, 0.188, 0.06],
      [0.119, 0.176, 0.104],
      [0.086, 0.154, 0.13],
    ];
    tube(
      SUIT,
      seam.map(([x, y, z]) => [s * x, y, z]),
      0.008,
    );
    if (!lean)
      tube(
        ZIP,
        seam.map(([x, y, z]) => [s * (x - 0.011), y + 0.008, z]),
        0.003,
        4,
      );
    loft(
      CARBON,
      'z',
      [
        [-0.468, s * 0.136, 0.15, 0.02, 0.019],
        [-0.408, s * 0.156, 0.164, 0.023, 0.029],
        [-0.323, s * 0.158, 0.15, 0.023, 0.03],
        [-0.18, s * 0.141, 0.131, 0.021, 0.029],
        [-0.09, s * 0.16, 0.144, 0.021, 0.027],
        [0.014, s * 0.161, 0.14, 0.02, 0.031],
        [0.105, s * 0.144, 0.128, 0.02, 0.027],
        [0.13, s * 0.125, 0.119, 0.007, 0.012],
      ],
      10,
      0.7,
    );
    if (!lean)
      tube(
        SILVER,
        [
          [s * 0.149, 0.19, -0.437],
          [s * 0.16, 0.197, -0.377],
        ],
        0.006,
      );
    tube(
      RUBBER,
      [
        [s * 0.143, 0.171, -0.178],
        [s * 0.117, 0.189, -0.167],
        [0, 0.198, -0.16],
      ],
      0.007,
      5,
    );
    tube(
      SUIT,
      [
        [s * 0.135, 0.184, 0.036],
        [s * 0.081, 0.204, 0.065],
        [0, 0.2, 0.097],
      ],
      0.008,
    );
  }
  globe(STEEL, 0, 0.206, 0.039, 0.027, 0.008, 0.024, 12, 5);
  globe(LED, 0, 0.213, 0.039, 0.013, 0.006, 0.012, 8, 4);
  // Red handle at the pilot's right hip.
  tube(
    PULL,
    [
      [0.137, 0.124, 0.093],
      [0.168, 0.135, 0.124],
      [0.168, 0.14, 0.171],
      [0.14, 0.144, 0.174],
      [0.124, 0.14, 0.122],
    ],
    0.012,
    6,
  );
}

function helmet({ lean, grid, loft, globe, tube, region }) {
  region(HEAD);
  const x = 0,
    y = 0.207,
    z = -0.736;
  // The crown is a sculpted shell, with a tapered chin and flattened brow.
  loft(
    SHELL,
    'y',
    [
      [-0.16, 0.015, 0.003, 0.002],
      [-0.154, 0.015, 0.066, 0.065],
      [-0.143, 0.012, 0.101, 0.093],
      [-0.122, 0.021, 0.122, 0.127],
      [-0.087, 0.015, 0.14, 0.143],
      [-0.024, 0.006, 0.148, 0.157],
      [0.058, 0.008, 0.147, 0.157],
      [0.099, 0.01, 0.131, 0.144],
      [0.13, 0.014, 0.101, 0.125],
      [0.151, 0.014, 0.064, 0.083],
      [0.161, 0.016, 0.032, 0.044],
      [0.163, 0.016, 0.002, 0.003],
    ].map(([h, d, w, t]) => [y + h, x, z + d, w, t]),
    28,
    0.88,
  );
  // 160° wrap visor, a thick gasket and metal pivot rings.
  const shape = (u, v, lip = 0) => {
    const t = (u - 0.5) * 2.95,
      c = cos(t),
      s = sin(t);
    const mask = 0.64 + 0.36 * c;
    const h = (v - 0.5) * 0.18 * mask + 0.009 + 0.006 * c;
    const curve = 1 - 0.12 * pow(abs(v - 0.45) * 2, 2);
    return [s * (0.154 + lip) * curve, y + h, z + 0.004 - c * (0.201 + lip) * curve];
  };
  grid(lean ? 18 : 32, lean ? 7 : 12, GLASS, (u, v) => shape(u, v));
  for (const e of [0, 1]) {
    const edge = Array.from({ length: 29 }, (_, i) => shape(i / 28, e, -0.002));
    tube(RUBBER, edge, 0.011, 5);
    tube(
      e === 0 ? STEEL : IVORY,
      Array.from({ length: 29 }, (_, i) => shape(i / 28, e, 0.009)),
      0.004,
    );
    tube(
      CARBON,
      Array.from({ length: 9 }, (_, i) => shape(e, i / 8, 0)),
      0.015,
      6,
    );
  }
  // Protective chin bar with exposed intakes.
  loft(
    SUIT,
    'y',
    [
      [-0.159, -0.072, 0.002, 0.004],
      [-0.156, -0.091, 0.058, 0.074],
      [-0.142, -0.097, 0.093, 0.083],
      [-0.112, -0.099, 0.107, 0.088],
      [-0.089, -0.084, 0.12, 0.099],
      [-0.057, -0.051, 0.121, 0.107],
    ].map(([h, d, w, t]) => [y + h, x, z + d, w, t]),
    20,
    0.72,
  );
  for (const s of [-1, 1]) {
    tube(
      CARBON,
      [
        [s * 0.123, y - 0.049, z - 0.086],
        [s * 0.082, y - 0.071, z - 0.164],
        [s * 0.037, y - 0.089, z - 0.187],
        [0, y - 0.093, z - 0.186],
      ],
      0.005,
    );
    tube(
      RUBBER,
      [
        [s * 0.021, y - 0.119, z - 0.186],
        [s * 0.059, y - 0.101, z - 0.174],
        [s * 0.099, y - 0.085, z - 0.141],
      ],
      0.008,
    );
    tube(
      IVORY,
      [
        [s * 0.023, y - 0.131, z - 0.178],
        [s * 0.051, y - 0.121, z - 0.176],
      ],
      0.004,
      4,
    );
    globe(CARBON, s * 0.139, y + 0.015, z - 0.004, 0.023, 0.052, 0.044, 12);
    globe(STEEL, s * 0.157, y + 0.022, z - 0.011, 0.013, 0.034, 0.034, 10);
    globe(RUBBER, s * 0.167, y + 0.022, z - 0.011, 0.007, 0.021, 0.021, 10);
    if (!lean) globe(SILVER, s * 0.172, y + 0.022, z - 0.011, 0.004, 0.012, 0.012, 8);
    // Recessed crown vents and side lip.
    tube(
      RUBBER,
      [
        [s * 0.071, y + 0.142, z - 0.04],
        [s * 0.083, y + 0.142, z + 0.015],
        [s * 0.088, y + 0.115, z + 0.086],
      ],
      0.007,
    );
    if (!lean)
      tube(
        STEEL,
        [
          [s * 0.076, y + 0.144, z - 0.041],
          [s * 0.088, y + 0.144, z + 0.015],
          [s * 0.094, y + 0.117, z + 0.086],
        ],
        0.003,
      );
    if (!lean)
      for (let j = 0; j < 3; j++) {
        const h = 0.126 - j * 0.008,
          d = 0.07 + j * 0.015;
        tube(
          STEEL,
          [
            [s * 0.052, y + h, z + d],
            [s * 0.033, y + h + 0.013, z + d],
            [s * 0.02, y + h + 0.014, z + d],
          ],
          0.004,
          5,
        );
      }
    tube(
      IVORY,
      [
        [s * 0.109, y + 0.097, z - 0.059],
        [s * 0.137, y + 0.07, z + 0.001],
        [s * 0.108, y + 0.046, z + 0.132],
        [s * 0.076, y + 0.022, z + 0.15],
      ],
      0.006,
    );
    tube(
      RUBBER,
      [
        [s * 0.1, y - 0.048, z + 0.132],
        [s * 0.06, y - 0.069, z + 0.144],
        [0, y - 0.074, z + 0.145],
      ],
      0.016,
    );
    if (!lean)
      tube(
        STEEL,
        [
          [s * 0.066, y + 0.025, z + 0.15],
          [s * 0.057, y - 0.004, z + 0.154],
        ],
        0.007,
      );
  }
  // LED identification and an action camera on its own crown mount.
  loft(
    RUBBER,
    'x',
    [
      [-0.054, z + 0.152, y + 0.012, 0.011, 0.025],
      [0, z + 0.168, y + 0.01, 0.01, 0.02],
      [0.054, z + 0.152, y + 0.012, 0.011, 0.025],
    ],
    10,
    0.48,
  );
  tube(
    LED,
    [
      [-0.04, y + 0.01, z + 0.164],
      [0, y + 0.011, z + 0.177],
      [0.04, y + 0.01, z + 0.164],
    ],
    0.006,
  );
  loft(
    CARBON,
    'y',
    [
      [y - 0.152, 0, z - 0.175, 0.012, 0.004],
      [y - 0.144, 0, z - 0.179, 0.017, 0.004],
      [y - 0.115, 0, z - 0.186, 0.025, 0.006],
      [y - 0.112, 0, z - 0.184, 0.001, 0.004],
    ],
    10,
    0.47,
  );
  loft(
    RUBBER,
    'y',
    [
      [y + 0.153, 0, z - 0.012, 0.044, 0.039],
      [y + 0.168, 0, z - 0.012, 0.046, 0.041],
      [y + 0.174, 0, z - 0.012, 0.039, 0.036],
      [y + 0.177, 0, z - 0.012, 0.011, 0.01],
    ],
    10,
    0.5,
  );
  loft(
    STEEL,
    'y',
    [
      [y + 0.167, 0, z - 0.008, 0.023, 0.019],
      [y + 0.19, 0, z - 0.008, 0.022, 0.017],
    ],
    8,
    0.38,
  );
  const cam = y + 0.218;
  loft(
    CARBON,
    'z',
    [
      [z - 0.041, 0, cam, 0.002, 0.002],
      [z - 0.04, 0, cam, 0.034, 0.025],
      [z - 0.037, 0, cam, 0.043, 0.031],
      [z - 0.006, 0, cam, 0.043, 0.031],
      [z - 0.001, 0, cam, 0.039, 0.027],
      [z + 0.001, 0, cam, 0.001, 0.001],
    ],
    12,
    0.39,
  );
  globe(RUBBER, 0.013, cam, z - 0.041, 0.022, 0.022, 0.013, 8, 4);
  globe(GLASS, 0.013, cam, z - 0.051, 0.015, 0.015, 0.006, 8, 4);
  if (!lean) globe(PULL, -0.026, cam + 0.014, z - 0.04, 0.005, 0.005, 0.003, 6, 3);
  loft(
    RUBBER,
    'z',
    [
      [z - 0.001, 0.0, cam, 0.034, 0.02],
      [z + 0.003, 0.0, cam, 0.031, 0.016],
      [z + 0.005, 0, cam, 0.002, 0.003],
    ],
    8,
    0.39,
  );
  tube(
    LED,
    [
      [-0.022, cam + 0.005, z + 0.005],
      [0.011, cam + 0.005, z + 0.005],
    ],
    0.003,
    4,
  );
}

function arm(model, s) {
  const { lean, grid, loft, tube, region } = model;
  region(ARM);
  const sleeve = [
    [0.124, -0.439, 0.038, 0.104, 0.091],
    [0.213, -0.463, 0.04, 0.119, 0.108],
    [0.29, -0.46, 0.053, 0.108, 0.101],
    [0.369, -0.449, 0.055, 0.095, 0.093],
    [0.406, -0.445, 0.054, 0.089, 0.084],
    [0.459, -0.432, 0.051, 0.088, 0.078],
    [0.508, -0.419, 0.042, 0.076, 0.07],
    [0.555, -0.401, 0.035, 0.072, 0.066],
    [0.592, -0.385, 0.035, 0.078, 0.074],
    [0.682, -0.349, 0.04, 0.08, 0.067],
    [0.748, -0.319, 0.045, 0.069, 0.059],
    [0.81, -0.299, 0.056, 0.054, 0.048],
    [0.889, -0.284, 0.058, 0.038, 0.038],
  ];
  const out = (rows) => rows.map(([a, ...p]) => [s * a, ...p]);
  loft(JACKET, 'x', out(sleeve), 16, 0.84);
  function patch(style, rows, n = 12) {
    loft(style, 'x', out(rows), n, 0.83);
  }
  // Bonded rescue patch follows each rounded upper sleeve.
  grid(
    lean ? 10 : 16,
    lean ? 1 : 3,
    BADGE,
    (u, v) => {
      const a = TAU * u,
        d = v * 0.057;
      const ox = d * cos(a),
        oy = d * sin(a);
      return [
        s * (0.351 + ox),
        0.064 + oy,
        -0.556 + ox * 0.18 + (0.42 * oy * oy) / 0.085,
        0.5 + 0.5 * v * cos(a),
        0.5 + 0.5 * v * sin(a),
      ];
    },
    true,
  );
  const patchBorder = Array.from({ length: 23 }, (_, i) => {
    const a = (TAU * i) / 22,
      x = 0.057 * cos(a),
      h = 0.057 * sin(a);
    return [s * (0.351 + x), 0.064 + h, -0.556 + x * 0.18 + (0.42 * h * h) / 0.085];
  });
  if (!lean) tube(IVORY, patchBorder, 0.0035, 5);
  patch(CARBON, [
    [0.488, -0.425, 0.044, 0.084, 0.08],
    [0.533, -0.407, 0.041, 0.081, 0.074],
    [0.562, -0.398, 0.043, 0.08, 0.073],
    [0.6, -0.38, 0.039, 0.082, 0.079],
  ]);
  const straps = [
    [0.413, -0.445, 0.058, 0.094, 0.088],
    [0.46, -0.432, 0.055, 0.093, 0.085],
    [0.483, -0.425, 0.051, 0.089, 0.083],
    [0.486, -0.425, 0.049, 0.088, 0.078],
    [0.647, -0.363, 0.047, 0.086, 0.073],
    [0.702, -0.34, 0.048, 0.085, 0.068],
  ];
  patch(IVORY, straps.slice(0, 2), 16);
  patch(ACCENT, straps.slice(2, 4), 16);

  patch(SHADOW, straps.slice(4, 6), 16);
  // Upper arm zipper. The interrupting tabs belong to the inner elbow.
  const path = sleeve.slice(4, 11).map(([a, z, y, w]) => [s * a, y + 0.032, z - w * 0.992]);
  if (!lean) tube(CARBON, path, 0.005);
  tube(
    IVORY,
    path.map(([x, y, z]) => [x, y + 0.006, z + 0.001]),
    0.003,
  );
  if (!lean)
    for (const i of [0, 3, 5]) {
      const [x, y, z] = path[i];
      tube(
        STEEL,
        [
          [x - s * 0.003, y + 0.013, z - 0.002],
          [x + s * 0.007, y - 0.009, z - 0.009],
        ],
        0.007,
      );
    }
  patch(
    RUBBER,
    [
      [0.771, -0.315, 0.049, 0.069, 0.055],
      [0.805, -0.305, 0.054, 0.063, 0.058],
      [0.865, -0.285, 0.056, 0.056, 0.053],
    ],
    12,
  );
  patch(
    ACCENT,
    [
      [0.842, -0.296, 0.053, 0.06, 0.057],
      [0.861, -0.287, 0.053, 0.058, 0.056],
    ],
    14,
  );
  // Watch and deployment altimeter on the inside of the left forearm.
  if (s < 0) {
    loft(
      STEEL,
      'y',
      [
        [0.077, -0.798, -0.32, 0.039, 0.044],
        [0.121, -0.798, -0.32, 0.039, 0.044],
        [0.128, -0.798, -0.32, 0.034, 0.04],
      ],
      14,
    );
    loft(
      RUBBER,
      'y',
      [
        [0.128, -0.798, -0.32, 0.034, 0.04],
        [0.132, -0.798, -0.32, 0.033, 0.035],
        [0.133, -0.798, -0.32, 0.001, 0.001],
      ],
      14,
    );

    grid(
      lean ? 10 : 14,
      lean ? 1 : 2,
      ALTIMETER,
      (u, v) => {
        const a = TAU * u,
          x = v * cos(a),
          z = v * sin(a);
        return [-0.798 + x * 0.032, 0.135, -0.32 + z * 0.032, 0.5 + 0.5 * x, 0.5 + 0.5 * z];
      },
      true,
    );
  }
  // Closed gauntlets include four distinct knuckles closing over a gripper.
  patch(GRIP, [
    [0.823, -0.291, 0.058, 0.042, 0.04],
    [0.875, -0.283, 0.054, 0.056, 0.047],
    [0.922, -0.284, 0.055, 0.062, 0.044],
    [0.964, -0.281, 0.046, 0.058, 0.038],
    [0.992, -0.283, 0.042, 0.036, 0.022],
    [1.005, -0.283, 0.041, 0.007, 0.005],
  ]);
  tube(
    CARBON,
    [
      [s * 0.912, 0.059, -0.326],
      [s * 0.944, 0.054, -0.357],
      [s * 0.981, 0.043, -0.346],
      [s * 0.98, 0.029, -0.315],
    ],
    0.023,
    7,
  );
  for (let i = 0; i < 4; i += lean ? 2 : 1) {
    const z = -0.32 + 0.026 * i,
      d = i === 3 ? -0.017 : i === 2 ? 0.003 : 0.013;
    tube(
      i === 0 ? SUIT : STEEL,
      [
        [s * 0.902, 0.093, z],
        [s * 0.934, 0.091, z + 0.002],
        [s * (0.971 + d), 0.081, z + 0.002],
      ],
      0.012,
      6,
    );
    tube(
      CARBON,
      [
        [s * (0.965 + d), 0.073, z],
        [s * (1.008 + d), 0.062, z],
        [s * (1.009 + d), 0.035, z],
        [s * (0.981 + d), 0.021, z],
      ],
      0.015,
      6,
    );
  }
  // The cambered, fully enclosed aerofoil follows the wrist at its leading
  // edge. Eight inflatable cells terminate in a curved, bound trailing seam.
  const span = (u, v, side) => {
    const x = 0.126 + 0.82 * u;
    const front = -0.49 + 0.24 * u * u;
    const back = 0.598 - 0.78 * pow(u, 1.23);
    const z = lerp(front, back, v);
    const cell = sin(PI * 8 * u);
    const cellHeight = sqrt(max(0.002, cell * cell));
    const chord = pow(max(0.0001, sin(PI * pow(v, 0.84))), 0.5);
    const root = 0.065 - 0.067 * u + 0.054 * u * u;
    const edge = -0.139 + 0.064 * u + 0.084 * u * u;
    const foil = (0.073 - 0.038 * u) * chord * (0.72 + 0.28 * cellHeight);
    const y =
      lerp(root, edge, v) + 0.036 * chord + side * (foil + 0.009) + 0.002 * sin(TAU * (u * 6 + v * 0.31)) * v * v;
    const light = (0.69 + 0.27 * clamp((x - 0.185 - 0.17 * v) * 6)) * (0.85 + 0.15 * cellHeight);
    return [s * x, y, z, u, v, light];
  };
  const cols = lean ? 32 : 48,
    rows = lean ? 8 : 12;
  for (const side of [1, -1]) grid(side === 1 ? cols : lean ? 16 : 32, rows, WING, (u, v) => span(u, v, side));
  for (const v of [0, 1]) {
    grid(cols, 1, CARBON, (u, t) => span(u, v, t * 2 - 1));
    const edge = Array.from({ length: cols / 2 + 1 }, (_, k) => span((k * 2) / cols, v, 0.88));
    tube(v ? SHADOW : CARBON, edge, v ? 0.012 : 0.011, 5);
  }
  for (const u of [0, 1]) grid(1, rows, SHADOW, (w, v) => span(u, v, w * 2 - 1));
  tube(
    IVORY,
    Array.from({ length: rows + 1 }, (_, k) => span(1, k / rows, 1)),
    0.009,
    5,
  );
  // Trailing-edge tensioners echo the distinctive paired shoulder bands.
  for (let n = 1; n <= (lean ? 2 : 4); n++) {
    const t = 1 - n * 0.041;
    tube(n === 1 ? ACCENT : n === 2 ? IVORY : CARBON, [span(t, 0.89, 1), span(t, 0.97, 1), span(t, 1, 1)], 0.007, 4);
  }
}
function lower({ lean, grid, loft, globe, tube, region }) {
  region(LEG);
  const edge = (v) => 0.135 + 0.213 * v;
  for (const s of [-1, 1]) {
    const thigh = [
      [0.009, 0.088, -0.024, 0.099, 0.122],
      [0.09, 0.105, -0.027, 0.103, 0.125],
      [0.151, 0.116, -0.032, 0.109, 0.124],
      [0.25, 0.142, -0.053, 0.096, 0.112],
      [0.31, 0.158, -0.07, 0.091, 0.097],
      [0.434, 0.196, -0.096, 0.076, 0.077],
      [0.501, 0.22, -0.104, 0.079, 0.074],
      [0.553, 0.24, -0.106, 0.078, 0.071],
      [0.641, 0.269, -0.101, 0.081, 0.078],
      [0.74, 0.298, -0.101, 0.072, 0.07],
      [0.829, 0.321, -0.108, 0.052, 0.053],
      [0.892, 0.335, -0.115, 0.042, 0.041],
    ];
    const out = (rows) => rows.map(([z, x, ...p]) => [z, s * x, ...p]);
    loft(JACKET, 'z', out(thigh), 16, 0.85);
    loft(
      CARBON,
      'z',
      out([
        [0.416, 0.19, -0.096, 0.083, 0.082],
        [0.502, 0.22, -0.101, 0.085, 0.082],
        [0.555, 0.24, -0.102, 0.083, 0.077],
      ]),
      16,
      0.84,
    );
    loft(
      IVORY,
      'z',
      out([
        [0.563, 0.244, -0.101, 0.084, 0.078],
        [0.603, 0.257, -0.1, 0.085, 0.081],
      ]),
      16,
      0.84,
    );
    loft(
      ACCENT,
      'z',
      out([
        [0.608, 0.258, -0.1, 0.086, 0.081],
        [0.622, 0.262, -0.1, 0.085, 0.082],
      ]),
      16,
      0.84,
    );
    loft(
      STRAP,
      'z',
      out([
        [0.27, 0.146, -0.055, 0.102, 0.108],
        [0.323, 0.162, -0.072, 0.097, 0.101],
      ]),
      16,
      0.84,
    );
    // Center locking seam and small leg fairings.
    const spine = thigh.slice(2).map(([a, x, y, w, h]) => [s * (x + w * 0.5), y + h * 0.901, a]);
    if (!lean) tube(SHADOW, spine, 0.008);
    tube(
      IVORY,
      spine.map(([x, y, z]) => [x + s * 0.009, y - 0.004, z]),
      0.004,
    );
    // Skydiving footwear. Forward-pointed toes, segmented contrast outsole,
    // rubber rand and a moulded external heel cup.
    loft(
      RUBBER,
      'z',
      out([
        [0.738, 0.299, -0.101, 0.075, 0.073],
        [0.776, 0.311, -0.104, 0.074, 0.07],
        [0.819, 0.325, -0.102, 0.066, 0.067],
        [0.848, 0.337, -0.094, 0.067, 0.079],
        [0.875, 0.343, -0.086, 0.067, 0.084],
        [0.904, 0.35, -0.089, 0.063, 0.08],
        [0.956, 0.362, -0.113, 0.058, 0.066],
        [1.019, 0.37, -0.132, 0.057, 0.049],
        [1.057, 0.376, -0.138, 0.047, 0.035],
        [1.074, 0.378, -0.135, 0.007, 0.009],
      ]),
      16,
      0.76,
    );
    loft(
      GRIP,
      'z',
      out([
        [0.777, 0.311, -0.09, 0.067, 0.068],
        [0.842, 0.337, -0.04, 0.066, 0.046],
        [0.893, 0.347, -0.047, 0.068, 0.046],
        [0.937, 0.36, -0.073, 0.068, 0.039],
        [0.977, 0.369, -0.084, 0.065, 0.035],
        [1.042, 0.372, -0.109, 0.06, 0.033],
        [1.062, 0.376, -0.122, 0.049, 0.028],
        [1.073, 0.378, -0.133, 0.011, 0.01],
      ]),
      14,
      0.72,
    );
    for (let i = lean ? 1 : 0; i < 6; i += lean ? 3 : 1) {
      const z = 0.855 + i * 0.034,
        h = 0.003 - i * 0.014,
        x = 0.34 + i * 0.008;
      tube(
        i === 1 || i === 4 ? SUIT : STEEL,
        [
          [s * (x - 0.04), h - 0.008, z],
          [s * x, h, z + 0.017],
          [s * (x + 0.04), h - 0.008, z],
        ],
        0.009,
      );
    }
    tube(
      IVORY,
      [
        [s * 0.374, -0.089, 0.805],
        [s * 0.4, -0.051, 0.86],
        [s * 0.416, -0.073, 0.918],
        [s * 0.423, -0.113, 1.028],
        [s * 0.403, -0.127, 1.062],
      ],
      0.009,
    );
    tube(
      SUIT,
      [
        [s * 0.377, -0.093, 0.815],
        [s * 0.401, -0.076, 0.866],
        [s * 0.414, -0.099, 0.918],
        [s * 0.414, -0.134, 1.022],
      ],
      0.014,
    );
    if (!lean)
      tube(
        CARBON,
        [
          [s * 0.274, -0.081, 0.817],
          [s * 0.287, -0.059, 0.857],
          [s * 0.301, -0.089, 0.948],
          [s * 0.32, -0.101, 1.056],
        ],
        0.011,
      );
    globe(CARBON, s * 0.389, -0.099, 0.862, 0.025, 0.034, 0.038, 8, 5);
    globe(LED, s * 0.411, -0.101, 0.865, 0.006, 0.014, 0.018, 8, 5);
    if (!lean)
      tube(
        STEEL,
        [
          [s * 0.285, -0.033, 0.807],
          [s * 0.33, -0.025, 0.797],
          [s * 0.388, -0.042, 0.811],
        ],
        0.007,
      );
    tube(
      IVORY,
      [
        [s * 0.272, -0.029, 0.797],
        [s * 0.339, -0.015, 0.789],
        [s * 0.386, -0.041, 0.803],
      ],
      0.005,
    );
  }
  const tail = (u, v, side) => {
    const z = 0.118 + 0.858 * v - 0.027 * v * abs(2 * u - 1);
    const x = (u * 2 - 1) * edge(v);
    const h = sin(PI * 6 * u);
    const flat = pow(max(0.0001, sin(PI * v)), 0.55);
    const y = -0.033 - 0.108 * v + 0.028 * sin(TAU * v) + side * (0.012 + 0.064 * flat * (0.79 + 0.21 * abs(h)));
    return [x, y, z, u, v, (0.9 + 0.1 * abs(h)) * (0.55 + 0.45 * clamp(v * 3))];
  };
  for (const side of [1, -1]) grid(lean ? 12 : 24, lean ? 8 : 10, TAIL, (u, v) => tail(u, v, side));
  grid(24, 1, CARBON, (u, v) => tail(u, 1, v * 2 - 1));
  tube(
    SHADOW,
    Array.from({ length: 25 }, (_, i) => tail(i / 24, 1, 0.77)),
    0.013,
    5,
  );
  tube(
    IVORY,
    Array.from({ length: 25 }, (_, i) => tail(i / 24, 0.975, 1)),
    0.005,
    5,
  );
  for (const u of [0, 1]) grid(1, 11, SHADOW, (t, v) => tail(u, v, t * 2 - 1));
}

export function buildPilot(lean = false) {
  const rig = makeBuilder(lean);
  torso(rig);
  helmet(rig);
  for (const s of [-1, 1]) arm(rig, s);
  lower(rig);
  return rig.bake();
}
