// Walking up and down the street. Both halves of the stride on the climb sheets raise the same
// leg, so the second half (columns 2 and 3) is redrawn here, on the source sheet: the picture is
// taken apart at the hem, the legs are turned over and put back under the same jacket, hanging
// arm, belt and sash. The hips are pinned where they come out from under the cloth and the legs
// ease into a plain mirror further down, so no edge steps sideways at the join.
//
// Measured per frame, in sheet pixels:
//   hem   the lower edge of what stays, left to right
//   arm   the box of the hanging arm, which stays
//   hips  left edge, middle and right edge of the legs at the hem
//   sum   left + right of the mirror for the legs themselves
//   tuck  rows the legs are carried on up under the hem, whose two ends are never quite level
//   sash  the loose ends of a sash: they stay, and the shorts are closed up behind them
// prettier-ignore
const FRAMES = {
  climb: [
    // DANBI up
    {
      cell: [627, 0, 941, 314],
      hem: [[756, 152], [759, 151], [768, 145], [778, 139], [789, 137.5], [801, 137.5], [813, 141], [822, 146], [829, 152]],
      arm: [627, 0, 752, 184],
      hips: [756, 794, 830],
      sum: 1586,
    },
    {
      cell: [941, 0, 1254, 314],
      hem: [[1072, 157], [1074, 156], [1082, 149.5], [1096, 144], [1111, 142], [1124, 143.5], [1134, 149], [1142, 157]],
      arm: [941, 0, 1067, 188],
      hips: [1071, 1104, 1142],
      sum: 2213,
    },
    // down
    {
      cell: [627, 314, 941, 627],
      hem: [[750, 458], [754, 457], [758, 450], [767, 441], [773, 437.5], [811, 437.5], [818, 446], [823, 454], [827, 458]],
      arm: [837, 314, 941, 490],
      hips: [773, 793, 810],
      sum: 1584,
    },
    {
      cell: [941, 314, 1254, 627],
      hem: [[1060, 462], [1067, 462], [1073, 454], [1079, 446], [1086, 440], [1120, 440], [1127, 448], [1133, 456], [1138, 462]],
      arm: [1139, 314, 1254, 500],
      hips: [1086, 1103, 1120],
      sum: 2205,
    },
    // TAEJIN up
    {
      cell: [627, 627, 941, 941],
      hem: [[754, 786], [756, 783], [763, 777], [771, 773], [783, 770], [799, 769], [815, 771], [825, 775], [831, 782]],
      arm: [627, 627, 749, 810],
      hips: [754, 791, 831],
      sum: 1585,
    },
    {
      cell: [941, 627, 1254, 941],
      hem: [[1069, 788], [1073, 785], [1080, 781], [1089, 778], [1103, 776], [1119, 776], [1131, 779], [1140, 783], [1143, 787]],
      arm: [941, 627, 1068, 818],
      hips: [1070, 1107, 1144],
      sum: 2213,
    },
    // down
    {
      cell: [627, 941, 941, 1254],
      hem: [[748, 1096], [750, 1094], [753, 1086], [759, 1081], [765, 1078], [773, 1073], [818, 1073], [822, 1080], [826, 1088], [829, 1094], [830, 1104], [841, 1104]],
      arm: [842, 941, 941, 1112],
      hips: [773, 795, 818],
      sum: 1588,
      tuck: 28,
    },
    {
      cell: [941, 941, 1254, 1254],
      hem: [[1062, 1101], [1067, 1098], [1071, 1091], [1077, 1082], [1083, 1078], [1088, 1073], [1125, 1073], [1129, 1079], [1134, 1088], [1138, 1097], [1145, 1101]],
      arm: [1144, 941, 1254, 1140],
      hips: [1088, 1107, 1125],
      sum: 2211,
      tuck: 28,
    },
  ],
  climb2: [
    // SORI up
    {
      cell: [625, 0, 939, 313],
      hem: [[750, 162], [756, 158], [762, 152], [768, 148], [776, 145], [788, 143], [800, 143], [810, 145], [818, 149], [824, 155], [831, 162]],
      arm: [625, 0, 747, 194],
      hips: [757, 793, 824],
      sum: 1580,
    },
    {
      cell: [939, 0, 1254, 313],
      hem: [[1064, 160], [1069, 157], [1074, 152], [1081, 148], [1091, 145], [1103, 144], [1115, 145], [1125, 148], [1133, 155], [1136, 163], [1143, 163]],
      arm: [939, 0, 1064, 194],
      hips: [1070, 1098, 1134],
      sum: 2201,
    },
    // down: her belt stays too
    {
      cell: [625, 313, 939, 625],
      hem: [[746, 479], [752, 479], [756, 474], [761, 468], [767, 462], [774, 457.5], [817, 457.5], [823, 464], [826, 472], [828, 480], [833, 480]],
      arm: [834, 313, 939, 508],
      hips: [778, 800, 817],
      sum: 1584,
    },
    {
      cell: [939, 313, 1254, 625],
      hem: [[1061, 483], [1070, 483], [1073, 481], [1078, 475], [1083, 470], [1088, 467], [1093, 465.5], [1128, 465.5], [1132, 470], [1136, 476], [1140, 484], [1145, 484]],
      arm: [1143, 313, 1254, 517],
      hips: [1092, 1111, 1128],
      sum: 2212,
    },
    // GANGSOE up
    {
      cell: [625, 625, 939, 940],
      hem: [[733, 791], [768, 791], [781, 791], [799, 790], [815, 792], [827, 797], [834, 804], [838, 814], [840, 815]],
      arm: [625, 625, 729, 818],
      hips: [737, 789, 838],
      sum: 1574,
      sash: {
        ends: [[728, 790], [769, 790], [765, 800], [762, 814], [758, 828], [730, 828], [726, 806]],
        behind: [[740, 789], [769, 789], [765, 828], [735, 828]],
      },
    },
    {
      cell: [939, 625, 1254, 940],
      hem: [[1054, 798], [1061, 799], [1074, 800], [1081, 801], [1100, 800], [1118, 800], [1134, 803], [1143, 809], [1146, 819], [1149, 819]],
      arm: [939, 625, 1055, 832],
      hips: [1060, 1096, 1144],
      sum: 2204,
      sash: {
        ends: [[1052, 797], [1082, 797], [1086, 812], [1091, 836], [1080, 846], [1052, 842]],
        behind: [[1062, 797], [1083, 797], [1093, 846], [1059, 846]],
      },
    },
    // down
    {
      cell: [625, 940, 939, 1254],
      hem: [[725, 1111], [739, 1112], [760, 1106], [762, 1103], [769, 1093.5], [787, 1093.5], [799, 1095], [827, 1101], [834, 1101], [838, 1107], [842, 1109], [849, 1106]],
      arm: [848, 940, 939, 1137],
      hips: [735, 801, 843],
      sum: 1580,
      tuck: 20,
      sash: {
        ends: [[800, 1092], [836, 1098], [836, 1151], [806, 1154], [799, 1132]],
        behind: [[794, 1092], [838, 1098], [838, 1154], [796, 1156]],
      },
    },
    {
      cell: [939, 940, 1254, 1254],
      hem: [[1045, 1116], [1081, 1114.5], [1082, 1109], [1088, 1097], [1090, 1101], [1105, 1102], [1133, 1102], [1142, 1102], [1145, 1107], [1149, 1111], [1157, 1111]],
      arm: [1157, 940, 1254, 1149],
      hips: [1050, 1107, 1154],
      sum: 2208,
      tuck: 20,
      sash: {
        ends: [[1100, 1096], [1130, 1096], [1138, 1163], [1088, 1163], [1086, 1142]],
        behind: [[1096, 1096], [1134, 1096], [1138, 1164], [1086, 1164]],
      },
    },
  ],
}

const inside = (x, y, p) => {
  let c = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > y !== p[j][1] > y) {
      const at = ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
      if (x < at) c = !c
    }
  return c
}
const along = (line, x) => {
  if (x <= line[0][0]) return line[0][1]
  for (let i = 1; i < line.length; i++)
    if (x <= line[i][0]) {
      const [[x0, y0], [x1, y1]] = [line[i - 1], line[i]]
      return y0 + ((y1 - y0) * (x - x0)) / Math.max(1e-6, x1 - x0)
    }
  return line[line.length - 1][1]
}

// rows over which the pinned hips ease into the plain mirror
const EASE = 30

function redraw(img, { cell: [x0, y0, x1, y1], hem, arm, hips, sum, tuck = 12, sash }) {
  const w = x1 - x0,
    h = y1 - y0
  const at = (x, y) => (y * img.w + x) * 4
  const src = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++) img.d.copy(src, y * w * 4, at(x0, y0 + y), at(x0, y0 + y) + w * 4)
  const k = (x, y) => (y * w + x) * 4
  const stays = new Uint8Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const X = x + x0,
        Y = y + y0
      if (Y < along(hem, X) || (X >= arm[0] && X < arm[2] && Y >= arm[1] && Y < arm[3])) stays[y * w + x] = 1
    }
  if (sash) {
    const red = new Uint8Array(w * h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const q = k(x, y),
          [r, g, b] = [src[q], src[q + 1], src[q + 2]]
        if (inside(x + x0, y + y0, sash.ends) && r > 70 && r > 2 * Math.max(g, b)) red[y * w + x] = 1
      }
    // with the ink line round it
    for (let y = 2; y < h - 2; y++)
      for (let x = 2; x < w - 2; x++) {
        if (!inside(x + x0, y + y0, sash.ends)) continue
        for (let j = -2; j <= 2; j++)
          for (let i = -2; i <= 2; i++) if (red[(y + j) * w + x + i]) stays[y * w + x] = 1
      }
  }

  // the legs on their own
  const legs = Buffer.from(src)
  for (let i = 0; i < w * h; i++) if (stays[i]) legs[i * 4 + 3] = 0
  if (sash) {
    const behind = (x, y) => inside(x + x0, y + y0, sash.behind)
    // crumbs of the sash the ink line did not catch
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const q = k(x, y)
        if (behind(x, y) && legs[q] > 60 && legs[q] > 1.9 * Math.max(legs[q + 1], legs[q + 2]))
          legs[q + 3] = 0
      }
    shorts(legs, w, h, behind)
  }
  for (let x = 0; x < w; x++) {
    const top = Math.ceil(along(hem, x + x0) - y0) + 1
    if (top < tuck || top >= h || legs[k(x, top) + 3] < 128) continue
    for (let y = top - tuck; y < top; y++) legs.copy(legs, k(x, y), k(x, top), k(x, top) + 4)
  }

  const [L, C, R] = hips
  const level = along(hem, C)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const X = x + x0
      const u = Math.min(1, Math.max(0, (y + y0 - level) / EASE)),
        t = u * u * (3 - 2 * u)
      const pin = X <= C ? C + ((C - X) * (R - C)) / (C - L) : C - ((X - C) * (C - L)) / (R - C)
      const from = pin + (sum - X - pin) * t - x0
      const q = at(X, y + y0)
      // the turned legs, sampled between pixels with their alpha
      const f = Math.floor(from),
        a = from - f
      const c = [0, 0, 0, 0]
      for (const [i, m] of [
        [f, 1 - a],
        [f + 1, a],
      ]) {
        if (i < 0 || i >= w || !m) continue
        const n = k(i, y),
          o = legs[n + 3] * m
        for (let e = 0; e < 3; e++) c[e] += legs[n + e] * o
        c[3] += o
      }
      const under = c[3] ? [c[0] / c[3], c[1] / c[3], c[2] / c[3], c[3]] : [0, 0, 0, 0]
      const over = stays[y * w + x] ? src[k(x, y) + 3] / 255 : 0
      const al = over + (under[3] / 255) * (1 - over)
      for (let e = 0; e < 3; e++)
        img.d[q + e] = al
          ? Math.round((src[k(x, y) + e] * over + under[e] * (under[3] / 255) * (1 - over)) / al)
          : 0
      img.d[q + 3] = Math.round(al * 255)
    }
}

// the dark cloth of the shorts where a sash hung over it, closed in from the cloth around, with an
// ink edge where the shape meets the open air
function shorts(d, w, h, shape) {
  const cloth = (q) => d[q + 3] > 200 && Math.max(d[q], d[q + 1], d[q + 2]) < 96 && d[q] < 1.7 * d[q + 1] + 8
  const hole = []
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) if (shape(x, y) && d[(y * w + x) * 4 + 3] < 200) hole.push(y * w + x)
  const all = [...hole]
  let left = new Set(hole)
  while (left.size) {
    const ring = []
    for (const i of left) {
      const sum = [0, 0, 0]
      let n = 0
      for (let j = -2; j <= 2; j++)
        for (let e = -2; e <= 2; e++) {
          const p = i + j * w + e
          if (left.has(p) || !cloth(p * 4)) continue
          for (let c = 0; c < 3; c++) sum[c] += d[p * 4 + c]
          n++
        }
      if (n) ring.push([i, sum.map((v) => v / n)])
    }
    if (!ring.length) break
    for (const [i, c] of ring) {
      for (let e = 0; e < 3; e++) d[i * 4 + e] = Math.round(c[e])
      d[i * 4 + 3] = 255
      left.delete(i)
    }
  }
  const edge = all.filter((i) =>
    [-2, -1, 1, 2, -w, w].some((o) => !shape((i + o) % w, Math.floor((i + o) / w)) && d[(i + o) * 4 + 3] < 60)
  )
  for (const i of edge) d.set([14, 10, 14, 255], i * 4)
}

export function stride(img, sheet) {
  for (const f of FRAMES[sheet]) redraw(img, f)
}
