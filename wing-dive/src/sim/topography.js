import { clamp, lerp, smooth } from '../math.js';

// Sculpted relief, metres. Each row gives a summit's easting, northing,
// cross-strike and longitudinal radii, shear, depth below exit, geological
// dip, and fraction of the summit left above its break of slope. A negative
// depth means a summit taller than the launch. Overlapping tilted outcrops
// meet along drainage lines. Nothing depends on the pilot or a route.
const strata = [
  // Granite needles and hanging glacier. An arête juts out of the left
  // cirque above a long inclined slab, then breaks away into the meadows.
  [
    [-49, 24, 42, 95, -0.22, 18, 0.35, 0.74],
    [100, 64, 83, 165, 0.23, 45, 0.39, 0.66],
    [-164, 237, 129, 371, -0.34, 176, 0.35, 0.66],
    [289, 344, 204, 385, 0.07, 112, 0.23, 0.45],
    [142, 602, 92, 270, -0.34, 389, 0.34, 0.52],
    [-224, 869, 165, 560, 0.11, 326, 0.42, 0.48],
    [280, 1088, 239, 574, 0.24, 561, 0.35, 0.38],
    [-152, 1328, 131, 344, -0.31, 625, 0.26, 0.44],
    [305, 1502, 327, 506, 0.36, 696, 0.43, 0.58],
    [-537, 1360, 395, 788, -0.4, 454, 0.36, 0.42],
    [-803, 420, 384, 928, -0.4, -79, 0.31, 0.25],
    [438, 295, 203, 535, -0.19, -87, 0.61, 0.19],
    [-666, 995, 168, 421, 0.37, 90, 0.76, 0.2],
    [242, 1219, 192, 593, 0.58, 577, 0.412, 0.34],
    [892, 558, 468, 999, 0.48, 35, 0.31, 0.3],
    [-1453, 2030, 696, 1510, -0.64, 224, 0.39, 0.26],
    [1328, 1030, 753, 1127, 0.34, -134, 0.61, 0.22],
  ],
  // Wind-eroded sandstone steps, slanted fins and flat-topped mesas.
  [
    [62, 31, 59, 99, 0.18, 9, 0.11, 0.86],
    [-53, 1, 32, 50, -0.38, -3, 0.13, 0.84],
    [-134, 215, 90, 193, -0.18, 109, 0.16, 0.82],
    [247, 284, 154, 300, 0.55, 191, 0.18, 0.8],
    [-377, 538, 281, 410, -0.51, 233, 0.09, 0.76],
    [127, 649, 62, 235, -0.36, 383, 0.11, 0.8],
    [444, 778, 203, 426, 0.51, 211, 0.15, 0.69],
    [-158, 949, 82, 355, 0.28, 466, 0.23, 0.74],
    [237, 1072, 159, 240, 0.24, 475, 0.22, 0.81],
    [99, 1390, 47, 184, -0.32, 639, 0.29, 0.69],
    [-292, 1526, 231, 663, -0.27, 562, 0.25, 0.7],
    [590, 1617, 501, 506, 0.06, 595, 0.25, 0.67],
    [786, 806, 323, 476, 0.58, 92, 0.24, 0.75],
    [-1120, 884, 709, 1202, 0.23, 33, 0.11, 0.73],
    [1301, 2741, 395, 770, -0.22, 408, 0.08, 0.76],
    [-723, 3079, 280, 479, 0.77, 519, 0.04, 0.68],
  ],
  // Gneiss shelving into a fjord, open water to the east. Two glacial
  // islands offshore with a broad, low delta at the foot of the escarpment.
  [
    [-54, 35, 43, 103, -0.12, 2, 0.35, 0.76],
    [68, 9, 48, 65, 0.25, 37, 0.34, 0.68],
    [-236, 242, 176, 560, -0.07, 14, 0.48, 0.59],
    [168, 345, 120, 369, 0.3, 234, 0.38, 0.55],
    [-154, 675, 106, 322, 0.17, 387, 0.25, 0.61],
    [679, 883, 212, 411, 0.48, 562, 0.49, 0.51],
    [-341, 978, 209, 540, -0.27, 322, 0.34, 0.43],
    [176, 1196, 107, 293, -0.19, 548, 0.47, 0.58],
    [-144, 1377, 117, 357, 0.48, 642, 0.29, 0.56],
    [-573, 1556, 418, 920, 0.25, 446, 0.5, 0.57],
    [-852, 2316, 455, 386, 0.26, 833, 0.45, 0.53],
    [-1062, 865, 553, 1534, -0.42, 29, 0.27, 0.44],
    [971, 2027, 302, 341, 0.43, 958, 0.17, 0.28],
    [1529, 2390, 346, 762, 0.24, 1106, 0.04, 0.31],
    [2088, 1231, 852, 1788, 0.54, -70, 0.24, 0.27],
  ],
  // A cluster of volcanic plugs over a sprawling basin open to the west.
  [
    [47, 20, 41, 94, 0.1, -2, 0.33, 0.72],
    [-65, 21, 44, 91, -0.31, 27, 0.53, 0.74],
    [-152, 327, 102, 410, -0.15, 105, 0.39, 0.38],
    [242, 296, 165, 493, 0.12, 108, 0.23, 0.34],
    [127, 565, 87, 175, -0.36, 357, 0.4, 0.54],
    [-213, 731, 143, 314, 0.29, 348, 0.35, 0.53],
    [247, 917, 149, 415, -0.29, 342, 0.27, 0.51],
    [-113, 1131, 58, 183, -0.34, 507, 0.27, 0.61],
    [-431, 1211, 101, 235, 0.6, 589, 0.43, 0.51],
    [244, 1487, 174, 465, 0.44, 571, 0.25, 0.52],
    [481, 1598, 243, 612, -0.21, 762, 0.48, 0.36],
    [865, 1903, 414, 709, 0.59, 699, 0.61, 0.27],
    [-894, 202, 611, 1075, -0.29, -42, 0.4, 0.33],
    [1077, 864, 789, 1176, 0.19, -67, 0.31, 0.33],
    [-1398, 1665, 344, 527, -0.26, 746, 0.28, 0.31],
  ],
  // Long knife-edge ridges, hanging ice and the highest relief.
  [
    [-47, 27, 39, 118, -0.13, 4, 0.63, 0.73],
    [108, 47, 81, 175, 0.35, -36, 0.43, 0.67],
    [-200, 278, 153, 416, -0.3, 47, 0.47, 0.52],
    [229, 352, 127, 404, -0.13, 178, 0.29, 0.46],
    [-111, 597, 55, 304, 0.21, 337, 0.37, 0.58],
    [451, 661, 234, 639, 0.48, 75, 0.46, 0.36],
    [-268, 856, 178, 464, -0.24, 240, 0.54, 0.43],
    [199, 1016, 151, 491, -0.2, 478, 0.41, 0.52],
    [-187, 1330, 144, 428, 0.39, 549, 0.34, 0.49],
    [187, 1527, 110, 435, -0.34, 681, 0.45, 0.46],
    [-456, 1454, 262, 671, -0.4, 509, 0.49, 0.34],
    [486, 1703, 364, 719, 0.63, 716, 0.44, 0.44],
    [-802, 786, 460, 1443, 0.28, -177, 0.23, 0.22],
    [916, 942, 378, 1598, 0.19, -294, 0.47, 0.25],
    [-1371, 2076, 702, 1525, -0.58, -106, 0.36, 0.22],
    [1514, 2366, 469, 1481, 0.38, 219, 0.25, 0.2],
  ],
  // A headland with stacks, a sheltered cove, and a low beach spit.
  [
    [64, 38, 49, 149, 0.22, 19, 0.47, 0.76],
    [-42, 6, 29, 64, -0.21, 21, 0.21, 0.8],
    [-196, 337, 148, 417, -0.42, 214, 0.38, 0.72],
    [152, 329, 76, 345, 0.12, 99, 0.47, 0.61],
    [369, 612, 298, 662, 0.48, 186, 0.37, 0.62],
    [-164, 682, 128, 319, -0.36, 419, 0.38, 0.73],
    [137, 890, 84, 271, -0.31, 428, 0.46, 0.67],
    [-318, 793, 141, 320, 0.45, 468, 0.4, 0.52],
    [264, 1307, 215, 601, 0.07, 487, 0.54, 0.59],
    [-224, 1214, 71, 214, 0.23, 559, 0.38, 0.72],
    [587, 1669, 410, 591, 0.33, 577, 0.38, 0.55],
    [913, 594, 598, 1230, 0.28, 19, 0.39, 0.5],
    [-668, 1339, 133, 184, -0.77, 776, 0.17, 0.72],
    [-913, 1854, 124, 137, 0.58, 992, 0.05, 0.69],
    [-623, 2373, 121, 293, 0.53, 1082, 0.11, 0.62],
    [-361, 1600, 115, 186, 0.11, 991, 0.17, 0.71],
    [-576, 1545, 83, 157, 0.45, 939, 0.18, 0.64],
    [-477, 1436, 68, 85, -0.11, 1075, 0.15, 0.54],
    [-1372, 3108, 543, 210, 0.21, 1002, 0.18, 0.61],
  ],
  // Interlocking ridges, a waterfall step, then terraced hills.
  [
    [56, 24, 49, 98, 0.23, 16, 0.51, 0.67],
    [-67, 31, 47, 120, -0.25, -2, 0.46, 0.72],
    [194, 296, 137, 366, -0.07, 123, 0.32, 0.53],
    [-257, 357, 176, 520, -0.35, 51, 0.32, 0.4],
    [-115, 586, 54, 261, 0.29, 369, 0.48, 0.65],
    [255, 712, 182, 281, -0.14, 327, 0.44, 0.49],
    [-390, 962, 290, 343, 0.4, 388, 0.45, 0.41],
    [152, 1049, 88, 348, 0.29, 488, 0.46, 0.55],
    [-126, 1272, 77, 369, -0.31, 552, 0.27, 0.49],
    [283, 1448, 225, 492, -0.45, 616, 0.18, 0.53],
    [-522, 1588, 337, 602, -0.46, 588, 0.39, 0.37],
    [864, 785, 467, 933, 0.47, 11, 0.25, 0.24],
    [-967, 744, 550, 1215, -0.45, 46, 0.28, 0.25],
    [1257, 1616, 603, 925, 0.21, 501, 0.32, 0.31],
    [-1050, 2427, 505, 901, 0.18, 572, 0.29, 0.32],
  ],
  // Blue ice buttresses and scree above a dark, broken shoreline.
  [
    [-57, 34, 43, 133, -0.29, -3, 0.47, 0.78],
    [48, 14, 36, 82, 0.29, 15, 0.54, 0.71],
    [183, 265, 136, 376, 0.29, 136, 0.49, 0.62],
    [-184, 361, 96, 401, 0.14, 83, 0.42, 0.54],
    [136, 602, 79, 359, -0.24, 359, 0.39, 0.68],
    [-309, 758, 239, 555, -0.1, 304, 0.42, 0.63],
    [354, 961, 261, 435, 0.21, 361, 0.47, 0.6],
    [-140, 1018, 84, 249, 0.26, 481, 0.31, 0.71],
    [132, 1309, 87, 426, -0.3, 573, 0.4, 0.56],
    [-253, 1539, 189, 568, 0.35, 596, 0.45, 0.58],
    [347, 1662, 235, 421, 0.22, 675, 0.29, 0.53],
    [-727, 1274, 442, 1154, -0.36, 181, 0.42, 0.49],
    [1021, 1124, 551, 1303, 0.36, -12, 0.31, 0.41],
    [-1251, 437, 754, 1123, 0.62, -151, 0.37, 0.32],
    [1271, 2464, 504, 533, -0.24, 797, 0.39, 0.58],
    [1952, 3106, 476, 363, 0.48, 913, 0.2, 0.42],
  ],
];

// Exposed buttresses and projecting shelves at the foot of each exit.
// Each row contains a signed easting, northing, half width / length, shear,
// elevation loss, dip along the fall line and slope of the exposed face.
// These give the opening seconds local parallax, with a choice between
// banking around the nose of a rib and clearing it from above.
const spurs = [
  [
    [-22, 56, 21, 66, 0.06, 30, 0.56, 0.23],
    [-46, 122, 42, 102, -0.19, 90, 0.43, 0.32],
    [42, 212, 45, 105, -0.09, 137, 0.46, 0.19],
    [57, 297, 45, 97, 0.14, 155, 0.49, 0.28],
    [-32, 338, 36, 99, 0.13, 208, 0.28, 0.22],
  ],
  [
    [26, 39, 22, 49, -0.04, 25, 0.43, 0.24],
    [52, 124, 53, 114, 0.27, 89, 0.44, 0.21],
    [-74, 303, 67, 180, 0.04, 167, 0.33, 0.24],
  ],
  [
    [-55, 116, 52, 134, 0.05, 91, 0.41, 0.25],
    [89, 195, 74, 125, 0.04, 109, 0.48, 0.38],
  ],
  [
    [-34, 77, 33, 83, 0.08, 34, 0.5, 0.17],
    [69, 214, 57, 153, -0.06, 101, 0.36, 0.24],
    [-102, 336, 82, 162, 0.04, 202, 0.29, 0.27],
  ],
  [
    [34, 101, 37, 78, 0.09, 40, 0.76, 0.21],
    [65, 167, 52, 88, 0.3, 71, 0.43, 0.31],
    [-48, 265, 44, 150, -0.07, 164, 0.36, 0.18],
  ],
  [], // Leave the ocean-facing cape open.
  [
    [-27, 91, 26, 92, -0.04, 62, 0.64, 0.22],
    [60, 173, 55, 135, 0.04, 101, 0.39, 0.41],
    [-65, 310, 62, 174, -0.12, 136, 0.32, 0.23],
  ],
  [
    [56, 120, 50, 119, 0.15, 52, 0.48, 0.36],
    [-89, 216, 71, 130, -0.06, 129, 0.42, 0.31],
    [79, 308, 76, 128, -0.07, 149, 0.35, 0.22],
  ],
];
function buttresses(id, x, n, base, seed, chipped, detail) {
  const folded = 1.37 * noise(0.053 * n + 0.011 * x, seed) + 0.61 * noise(0.221 * n, seed + 0.009 * x);
  for (const r of spurs[id]) {
    const dy = n - r[1],
      along = dy / r[3];
    if (Math.abs(along) > 1.02) continue;
    const across = (x - r[0] - dy * r[4] + folded) / r[2];
    const radius = Math.max(
      Math.abs(across + along * 0.22),
      Math.abs(along - across * 0.16) * 1.11,
      Math.sqrt(0.92 * across * across + along * along),
    );
    if (radius >= 1) continue;
    const lip = 0.68 - 0.07 * Math.abs(along) + 0.065 * chipped;
    const side = smooth((radius - lip) / (1 - lip));
    const ridge =
      -r[5] -
      dy * r[6] -
      Math.abs(across) * r[2] * r[7] -
      r[2] * (0.265 * radius * radius + 0.57 * side) +
      chipped * 4.8 +
      detail * 1.65 +
      1.17 * folded;
    const rock = lerp(ridge, base, side);
    if (rock > base) base = scree(base, rock, 1.6 * (1 - side) + 0.001);
  }
  return base;
}

// Six parameters for a site: cliff recess length; the two inflections of
// the foreground slab; length to the last bluff; dominant fall line of the
// saddle; and vertical exaggeration of the high country past the lake.
const shapes = [
  [31, 346, 847, 1460, 1, 1.08],
  [26, 458, 972, 1330, -1, 0.57],
  [38, 536, 775, 1610, 1, 0.93],
  [34, 394, 960, 1445, -1, 0.64],
  [30, 487, 1130, 1760, 1, 1.33],
  [23, 480, 809, 1310, -1, 0.38],
  [34, 325, 1045, 1405, -1, 0.75],
  [26, 487, 835, 1625, 1, 0.89],
];

// Signed value noise. A prehashed lattice keeps the fine sampling at the
// launch edge cheap. Rotate the coordinates between frequency bands below.
let field;
function prepareField() {
  field = new Float32Array(65536);
  for (let i = 0, n = 0x7a065f3a; i < field.length; i++) {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    field[i] = n / 2147483648;
  }
}
function noise(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y),
    i = (a + (b << 8)) & 65535;
  const u = x - a,
    v = y - b;
  const p = u * u * (3 - 2 * u),
    q = v * v * (3 - 2 * v);
  const f = field[i],
    g = field[(i + 256) & 65535];
  const first = f + p * (field[(i + 1) & 65535] - f),
    second = g + p * (field[(i + 257) & 65535] - g);
  return first + q * (second - first);
}

// Planar interpolation for mineral breaks; smooth value noise would
// round every joint where two fault families intersect.
function fracture(x, y) {
  const u = Math.floor(x),
    v = Math.floor(y),
    idx = (u + (v << 8)) & 65535;
  const a = field[idx],
    b = field[(idx + 1) & 65535],
    c = field[(idx + 256) & 65535],
    d = field[(idx + 257) & 65535];
  const p = x - u,
    q = y - v;
  return p + q <= 1 ? a + p * (b - a) + q * (c - a) : d + (1 - p) * (c - d) + (1 - q) * (b - d);
}

function shoulder(x) {
  const a = clamp(1 - x * x);
  return a * a;
}

// Soft union over a narrow band of rubble. Never allow distant summits
// with no influence here to accumulate over the receiving surface.
function scree(a, b, k) {
  const h = Math.max(0, k - Math.abs(a - b));
  return Math.max(a, b) + (0.25 * h * h) / k;
}

// Each outcrop is an oblique cone with a convex weathered roof, a hard
// rock wall and a softer foot. At distance the silhouette is controlled by
// its mean gradient. Fine relief is added to the shared coordinates once.
function ridges(branches, x, n, ground, edge) {
  let elevation = ground;
  for (let i = 0; i < branches.length; i++) {
    const b = branches[i],
      dy = n - b[1];
    if (Math.abs(dy) > b[3]) continue;
    const dx = x - b[0] - dy * b[4];
    if (Math.abs(dx) > b[2]) continue;
    const r2 = (dx * dx) / (b[2] * b[2]) + (dy * dy) / (b[3] * b[3]);
    if (r2 >= 1) continue;
    const cap = b[7];
    // A second, skewed cleavage set truncates each cone. The three
    // different plane normals avoid a string of regular, rounded domes.
    const across = dx / b[2],
      along = dy / b[3];
    const shear = ((i % 3) - 1) * 0.16;
    const face1 = Math.abs(across + 0.45 * along);
    const face2 = Math.abs((0.84 + shear) * along - (0.54 - shear) * across);
    const face3 = Math.abs(along - (0.15 + shear) * across);
    const r = Math.max(Math.sqrt(r2), face1, face2 * 1.18, face3 * 1.1);
    if (r >= 1) continue;
    // Thinly bedded and glacial rock wears into steep, unequal teeth.
    const tilt = (Math.abs(dx) / b[2]) * 0.6 + (Math.abs(dy) / b[3]) * 0.4;
    const reach = Math.min(b[2], b[3]);
    const roof = -b[5] - dy * b[6] - (r * 0.28 + r2 * 0.72 + edge * tilt) * reach * (1.17 - cap);
    // Deep sea cliffs continue into talus below the waterline. Spread
    // that lower wall so the tallest stacks never collapse into spikes.
    const fall = smooth((roof - ground - 1.2 * reach) / (3.4 * reach));
    const brim = cap * (1 - 0.38 * fall);
    const q = 1 - smooth((r - brim) / (1 - brim));
    const face = roof - reach * (1 - q) * (cap > 0.55 ? 1.6 : 1.15);
    const base = lerp(ground, face, q);
    if (base > ground) elevation = scree(elevation, base, Math.min(12, reach * 0.06) * q + 0.001);
  }
  return elevation;
}

// Broad-scale massif and lakeshore. Local irregularities are generated
// from warped bedrock, sharing no direction with the take-off bearing.
function basin(t, x, n, d, a, relief, grain) {
  const fjord = t === 2,
    ocean = t === 5;
  const coast = fjord || ocean;
  const side = ocean ? -x : fjord ? x : x * a;
  const bend = 197 * noise(n * 0.0011, t * 13 + 3) + 39 * noise(n * 0.004, t * 16 + 87);
  const bay = 220 * shoulder((n - d - 470) / 624);
  const flare = shoulder((n - 1120) / 1170);
  const spacing = ocean ? 584 - 373 * flare : fjord ? 667 - 386 * flare : 720;
  const channel = side - spacing - bend + (coast ? bay : 0);
  const width = 254 + 110 * noise(x * 0.001 + n * 0.0014, 17 + t);
  const depth = coast ? smooth((channel + 181) / (ocean ? 202 : 326)) : shoulder(channel / width);
  const warp = 310 * noise(x * 0.0009 + 1, n * 0.00053 - t) + 119 * noise(x * 0.0018, n * 0.0019 + t);
  const outer = Math.abs(x + warp) - 701;
  // At the far end the river cuts an open, asymmetrical valley. The
  // shoulders descend on different bearings rather than enclosing the
  // landing meadow in a great wall of peaks.
  const taper = smooth((n - d + 864) / 2150);
  const valley = Math.abs(x + 0.68 * warp + 238 * a) - 609;
  const outside = valley - taper * (973 + 0.42 * Math.max(0, n - 3890));
  const highland = lerp(outer, outside, taper);
  const outerBay = channel + (side - spacing - channel) * smooth((n - d) / 1286);
  const open = ocean
    ? 1 - smooth((outerBay - 236) / 856)
    : fjord
      ? 1 - smooth((outerBay + 521) / 394) * smooth((1540 - outerBay) / 854)
      : 1;
  let ramp = Math.max(highland / 1560, -n / 965);
  if (t === 3) ramp *= 0.32 + 0.68 * smooth((d + 875 - n) / 1800);
  const high = relief * smooth(ramp) * open * (1 - 0.57 * taper - 0.21 * smooth((n - 5250) / 2320));
  const a1 = x * 0.00072 + noise(x * 0.00094 + 2, n * 0.00113 + t) * 0.33 + 3.74 * t;
  const b1 = n * 0.00057 + noise(n * 0.00132 - 3, x * 0.00106) * 0.24;
  const w = noise(a1, b1);
  const crest = 1 - Math.abs(noise(a1 * 0.65 + b1 * 1.97, b1 * 0.93 - a1 * 1.67));
  const blade = 1 - Math.abs(noise(b1 * 4.61 + a1 * 1.12, a1 * 3.23 - b1 * 2.16));
  const crag = 1 - Math.abs(noise(a1 * 6.12 + b1 * 5.48, b1 * 7.91 - a1 * 6.28));
  const peak = high * (1260 - 715 * w + crest * (438 + 341 * blade + 101 * crag) + 36 * grain);
  const bank = grain * 12.5 + 7.1 * noise(x * 0.0021, n * 0.002 + t);
  const terrace = 1 - smooth((n - d - 93) / 2875);
  const ripples = (8.7 * grain + 21 * noise(0.0016 * n, t - x * 0.0013)) * smooth((n - d + 320) / 1031);
  const sentinel = smooth((Math.abs(x) - 1090) / 1120) * taper;
  const middle = crest * (blade + 0.4) * sentinel * (coast ? 105 : 272) * open;
  // An outlet can be traced to the sea. Where the bed drops below water,
  // leave it submerged instead of lifting a wall at the survey boundary.
  const river = depth * (coast ? 152 : 117);
  const fan = coast ? 92 : 22;
  const beach = fan * smooth((n - d - 457 + warp) / (2039 + t * 113));
  return peak + bank * terrace + ripples + middle - river - beach;
}

export function elevation(world, x, n) {
  // Baked surveys on mobile do not need a live noise field.
  if (!field) prepareField();
  const t = world.theme,
    shape = shapes[t],
    d = -world.lz.z,
    start = world.exit.y;
  const seed = 17.91 * t;
  const u = x * 0.0147 + n * 0.0064 + seed,
    v = n * 0.0113 - x * 0.0079 - seed;
  const grain = noise(u * 0.41, v * 0.41);
  const chipped = noise((u + v * 0.8) * 2.9, (v - u * 0.66) * 2.9);
  const detail = noise((u - v * 0.36) * 9, (v + u * 0.25) * 9);
  const ax = Math.abs(x);
  const roll = noise(n * 0.0068 + seed, x * 0.0041);
  const warp = smooth(ax / 520) * 64;
  const coarse = 1 - 0.48 * smooth((ax - 135) / 243);
  const gx =
    x + 18 * noise(v * 0.73, u * 0.77) + coarse * (3.8 * chipped + 0.73 * detail) + warp * noise(v * 0.18, u * 0.23);
  const gn =
    n +
    31 * noise(v * 0.39 + 3, u * 0.45) +
    7 * noise(u - 0.5, v * 0.84) +
    1.52 * detail +
    warp * noise(u * 0.22, v * 0.15);
  const a = shape[4];
  const valley = basin(t, gx, gn, d, a, shape[5], grain);
  let h = valley - world.site.drop;
  if (n < 5200 && ax < 4200) {
    // The high plateaux plunge at an irregular contact with a spread of
    // older, dipping rock. Offset the primary escarpment where a tributary
    // reaches the side of the massif.
    const loss = shape[3] - gn + 145 * Math.sin(gx * 0.006 + seed) + 91 * roll;
    let apron = 1 - smooth((ax - 280) / 940);
    if (t === 2 || t === 5 || t === 3) {
      const shore = t === 2 ? gx : -gx;
      const split = shoulder((n - (t === 2 ? 763 : 1090)) / 945);
      const bay = t === 3 ? 190 : 97;
      apron *= 1 - smooth((shore + 69 * grain - bay) / (t === 3 ? 242 : 156)) * Math.min(1, split * 2.65);
    }
    const plateau = -387 - 0.37 * n + 118 * grain + 56 * roll + 24 * chipped;
    h = scree(h, lerp(h - 40, plateau, apron * smooth((loss + 481) / 559)), 24);
    const alpine = t === 4 ? 1.16 : t === 0 ? 0.65 : t === 7 ? 0.32 : t === 6 ? 0.27 : 0;
    // Vertical jointing in the exposed bedrock. Two strike directions
    // split off spurs along inclined planes. Irregular spacing and offsets
    // continue through the hanging wall and the talus at its base.
    const broken = smooth((ax - 34) / 107) * smooth((3120 - n) / 910);
    const p = x * 0.009 + n * 0.0041 + seed + 0.075 * grain;
    const q = n * 0.0088 - x * 0.0051 - seed + 0.055 * roll;
    const joint = 1 - Math.abs(fracture(p, q) - 0.24);
    const fissure = 1 - Math.abs(fracture(2.82 * p + 0.43 * q, p * 0.52 - 2.73 * q) + 0.19);
    const fault = broken * (18 * joint + 8 * fissure - 16);
    h = ridges(strata[t], gx + fault, gn - 0.63 * fault, h, alpine);

    // A hanging slab with a transverse lip and a later, deeper break. The
    // lower escarpment cuts across several spurs at different elevations.
    const ridge = a * (gx * 0.7 + x * 0.3);
    const vein = 43 * Math.sin(n * 0.0056 + seed) + 34 * roll;
    const coastal = t === 2 || t === 5;
    const width = t === 4 ? 107 : t === 6 ? 252 : t === 1 ? 156 : t === 3 ? 175 : t === 7 ? 126 : 190;
    const breadth = width + 74 * grain + 55 * roll;
    const cross = (ridge - vein) / Math.max(82, breadth);
    const hollow = shoulder((n - shape[1] - gx * 0.53) / 181);
    const plunge = shoulder((n - shape[2] + gx * 0.72) / 205);
    const wall = n - shape[3] + 68 * grain + 112 * roll + gx * a * 0.52;
    const sweep =
      0.355 * n + 205 + 42 * hollow + 33 * plunge + 19 * roll - 12 * grain - 24 * smooth((2200 - start) / 650);
    const wallFrailty = coastal || t === 3 ? smooth((ridge - 59) / 139) * smooth((n - 315) / 250) : 0;
    const rib = -sweep - 130 * cross * cross - wallFrailty * (coastal ? 1320 : 1010);
    // A pair of lateral rock shelves lets an early turn trade a narrow
    // central crest for a shallower approach to the next spur.
    const shoulderA = shoulder((gx * a - 125 - 93 * roll) / 84) * shoulder((n - shape[1]) / 261);
    const shoulderB = shoulder((gx * a + 141 + 52 * grain) / 116) * shoulder((n - shape[2] - 253) / 309);
    const shelf = shoulderA + shoulderB;
    h = scree(h, lerp(h - 17, -0.39 * n - 136, Math.min(1, shelf * 1.65)), 11);
    h = scree(h, lerp(h - 34, rib, (1 - smooth((wall + 67) / 150)) * smooth((n + 112) / 161)), 19);
    // Local incisions into either side of the hanging slab. These are
    // independent shapes without a rail, spline or gameplay constraint.
    const cut = smooth((ax - 33) / 88);
    const trench = shoulder((gx * a - 167 - 85 * roll + 0.18 * (gn - shape[1])) / 93);
    const chute = shoulder((gx * a + 143 - 57 * grain - 0.24 * (gn - shape[2])) / 68);
    h -= cut * (trench * 118 + chute * 86) * smooth((n - 35) / 135) * smooth((shape[3] + 216 - n) / 318);
    // Weathering changes by lithology, with laminated sandstone and
    // glacial surfaces contrasting against broken granite and granite talus.
    const frost = t === 4 || t === 7;
    const rock = (frost ? 3.6 : 5.5) * chipped + (frost ? 1.5 : 2.4) * detail;
    if (t === 1) h += 6.2 * Math.sin(0.103 * h + 0.0011 * gx) + 2.6 * Math.sin(h * 0.244 - 0.0011 * gn);
    h += rock * smooth((h + world.site.drop - 4) / 65);
    const wallRock = broken * smooth((h + world.site.drop - 74) / 270);
    const crestHeight = wallRock * (t === 1 ? 21 : 37);
    const split = shoulder((joint - 1) / 0.185);
    const crack = shoulder((fissure - 1) / 0.085);
    h += crestHeight * (0.33 - 0.59 * split - 0.24 * crack + 0.64 * grain + 0.27 * roll);
    // Platy layers cross the upright seams, exposing a short stone cap
    // above the main cliff. Coarser bedding on massive granite.
    const veinHeight = h + gx * 0.095 + gn * 0.051 + 16 * roll;
    const ledges = veinHeight * (t === 1 ? 0.033 : 0.014);
    const ledge = ledges - Math.floor(ledges);
    h += wallRock * (smooth((ledge - 0.38) / 0.16) - ledge) * (t === 1 ? 7 : 14);
    const massif = smooth((5200 - n) / 500) * smooth((4200 - ax) / 500);
    h = lerp(valley - world.site.drop, h, massif);
    // Central saddle in front of the ledge. A slightly concave lip leads
    // into a shouldered drop with enough headroom in the valley between
    // the teeth at low speed. Blended into the ends of the adjoining spurs.
    const notch =
      (1 - smooth((ax - 20 - smooth(n / 1200) * 18) / 58)) *
      smooth((n + 240) / 171) *
      smooth((shape[3] + 258 - n) / 255);
    const col = -0.357 * n - 190 - 8 * grain + 11 * roll + rock + 24 * smooth((2200 - start) / 650);
    if (h > col) h = lerp(h, col, notch);
  }

  // Cliff cap and edge. The 24 cm band at the jump lip is kept level
  // underfoot. The lip breaks into a sequence of eroded buttresses.
  if (n < 355 && ax < 994) {
    const g = smooth((ax - 1.35) / 21);
    const edge = 21 * noise(x * 0.028, seed + 5) + 2.6 * noise(x * 0.165, seed) - 7;
    const lip = 0.12 + g * (edge + smooth((ax - 31) / 300) * (117 * noise(x * 0.004 + 11, seed) - 49));
    const descent = Math.max(0, n - lip);
    const cliff = clamp(descent / shape[0]);
    const strike = 1 - (1 - cliff) * (1 - cliff);
    const ledge = smooth((ax - 1.35) / 5) + smooth((-n - 2) / 6);
    const top =
      26 * g * grain +
      28 * smooth((-n - 2) / 118) * roll +
      3 * g * chipped +
      105 * smooth((-n - 3) / 340) +
      Math.min(1, ledge) * (0.62 * detail + 0.27 * noise(0.77 * x, seed + n * 0.81));
    const cleft = noise(0.48 * x - 0.14 * n, seed + n * 0.19);
    const relief = (9 * chipped + 4 * detail + 1.6 * cleft + 1.1 * noise(x * 1.31, n * 0.32)) * strike;
    const rim = top + relief - (245 + 22 * grain + 31 * roll) * strike;
    const tip = 1 - smooth((ax - 62) / 204);
    const ridge = 1 - smooth((ax - 240) / 675);
    const cliffFoot = (1 - smooth((descent - shape[0] * 0.81) / 115)) * smooth((n + 990) / 626);
    h = lerp(h, scree(h, rim, 5), ridge * cliffFoot);
    h = lerp(h, rim, tip * (1 - smooth((descent - 2) / 18)) * smooth((n + 298) / 250));
  }
  if (n > 0 && n < 495 && ax < 230) {
    const rock = buttresses(t, x, n, h, seed, chipped, detail);
    h = lerp(h, rock, smooth(n / 24) * smooth((495 - n) / 52) * smooth((230 - ax) / 44));
  }
  // Preserve a large upper alluvial terrace, grading into open pasture.
  const apron = smooth((Math.abs(x - world.lz.x) - 221) / 219);
  const runway = 1 - smooth((Math.abs(n - d) - 253) / 642);
  const damp = (1 - apron) * runway;
  const level = smooth((Math.abs(x - world.lz.x) + Math.abs(n - d) * 0.51 - 178) / 425);
  const floor = (3.1 * grain + 1.2 * chipped) * level;
  return start + lerp(h, floor - world.site.drop, damp);
}
