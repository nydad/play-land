// The three soldiers of STAGE 6, one colour each. They were drawn as a set with the same red plume,
// and two of them in red cloth on a red street: SENTRY sank into the floor and stood beside DANBI's
// red jacket. Now the colour says which one it is before the shape does. SENTRY is green, GOLD GUARD
// is gold to the tip of his plume, and LANCER is bright steel and the only one of the three in a red plume.
// art.mjs passes the sheets through here before it cuts and shrinks them. It lends recolor(img, x0, y0,
// x1, y1, fn), where fn(r, g, b, [h, s, v], x, y) gives a new colour or null, hsv, rgb(h, s, v),
// inBox and inPoly.

// Where a colour alone cannot say what a thing is. Sheet pixels, both sheets of a soldier in turn.
const boxes = (s) => s.split('/').map((b) => b.trim().split(' ').map(Number))
const shapes = (s) =>
  s
    .trim()
    .split(/\s*[\n/]\s*/)
    .map((p) => p.split(' ').map((q) => q.split(',').map(Number)))
// SENTRY's hat and boots, the parts of him that the dark floors swallowed
const HAT = [
  shapes(`106,70 146,56 148,38 165,29 190,30 204,54 251,64 250,71 206,77 165,70 150,81 110,73
    419,71 460,52 462,36 478,29 500,31 516,50 563,57 562,65 520,73 476,68 462,81 424,75
    703,87 728,62 732,45 745,37 762,39 780,42 806,36 813,42 796,59 782,71 760,60 745,68 735,77
    1047,87 1088,76 1090,62 1104,53 1120,53 1138,64 1142,78 1187,88 1185,95 1140,99 1106,90 1070,99 1050,93`),
  shapes(`153,78 194,66 200,50 214,43 232,44 248,60 252,70 289,82 287,91 250,93 215,86 190,91 158,85
    469,98 490,91 512,98 530,99 548,107 556,128 579,150 579,171 556,177 530,170 500,150 476,122
    705,110 712,98 730,91 750,94 774,87 779,96 762,117 740,112 722,125 709,131
    993,212 1010,200 1028,197 1040,181 1056,175 1061,186 1059,207 1040,210 1026,222 1018,250 1006,275 991,271 996,240`),
]
const BOOTS = [
  shapes(`47,298 59,262 75,254 99,262 91,280 86,298 / 202,262 230,257 235,271 260,282 260,298 202,298
    371,271 385,249 402,245 416,260 405,272 421,284 419,298 379,298 / 493,254 514,245 525,259 552,254 562,262 531,291 510,299 501,291
    665,299 667,284 694,255 723,262 709,280 708,299 / 837,258 866,249 869,271 896,282 898,298 837,298
    951,299 953,286 984,253 1005,262 989,282 991,299 / 1111,262 1138,251 1141,273 1172,280 1172,295 1111,295`),
  shapes(`35,264 47,220 62,209 72,215 93,217 93,245 70,247 50,267 / 191,250 206,237 220,235 231,261 256,255 272,264 241,293 220,305 207,297 209,276
    359,299 365,282 380,251 402,255 413,264 405,280 412,290 412,299 / 463,297 467,282 474,257 500,257 505,273 526,284 526,297
    857,162 880,151 883,124 896,117 909,125 913,181 890,185 863,187 / 831,222 846,211 859,221 865,231 884,219 901,228 893,251 870,275 857,273 855,258
    1193,252 1204,233 1216,231 1218,225 1232,221 1243,232 1241,283 1200,283 1193,272`),
]
// SENTRY's open mouth, and the sleeve that was drawn with a red patch
const SENTRY = {
  mouth: [[], boxes('740 110 772 150 / 1054 210 1068 228')],
  sleeve: boxes('1004 118 1037 158'),
}
const GUARD = {
  face: [
    boxes('150 384 192 424 / 470 384 514 424 / 742 350 782 396 / 1112 394 1152 432'),
    boxes('214 406 252 446 / 480 438 522 476 / 694 404 742 444 / 998 514 1042 550'),
  ],
  plume: [
    shapes(`38,310 152,310 152,402 38,402 / 344,310 466,310 466,400 344,400 / 620,310 712,310 712,414 620,414
      988,328 1108,328 1108,408 988,408 / 988,472 998,438 1028,416 1062,416 1042,440 1012,468`),
    shapes(
      '78,328 210,328 210,396 78,396 / 404,342 534,342 534,400 404,400\n596,372 673,372 673,464 596,486 / 926,540 1014,540 1014,606 926,606'
    ),
  ],
}
// LANCER's helmet and his plates of scale: steel. The rest of him is cloth, skin, sash and boots
const STEEL = [
  shapes(`148,94 152,72 163,54 174,47 188,56 200,76 201,86 150,98
    86,130 102,111 118,106 140,109 153,126 124,154 / 151,112 166,130 178,150 140,173 117,166 126,153 153,126
    100,184 108,202 120,207 131,203 126,216 117,241 62,223 80,196 / 158,178 182,181 210,202 182,228 150,195
    476,99 480,75 490,60 500,54 512,60 525,79 527,88 478,101
    427,127 440,110 456,106 480,111 486,126 465,150 444,136 / 485,112 493,130 509,156 475,174 455,168 466,150 487,126
    436,180 448,192 455,199 428,235 389,206 412,180 / 474,181 490,179 518,200 487,222 468,198
    741,82 743,55 750,38 762,32 776,40 789,56 791,64 745,85
    764,113 780,109 795,94 809,105 813,120 809,137 790,126 / 700,117 725,111 733,128 729,156 701,161
    733,140 750,134 766,145 791,145 789,159 740,161 / 770,171 768,185 745,234 694,211 720,189 745,174
    786,171 815,171 851,195 818,216 794,185
    1073,106 1077,82 1087,62 1098,58 1112,66 1123,82 1123,91 1076,109
    1033,136 1055,112 1075,109 1103,115 1090,136 1039,148 / 1039,160 1060,150 1098,142 1094,161 1078,175 1041,165
    1029,180 1062,179 1045,240 984,223 1010,199 / 1081,181 1111,179 1137,192 1098,220 1079,190`),
  shapes(`182,105 184,85 192,69 203,60 215,64 229,82 233,98 184,107
    124,118 140,111 181,107 185,141 152,150 139,125 / 184,108 195,125 200,150 206,156 165,173 139,165 155,150 187,142
    72,206 92,199 122,194 140,197 158,189 138,237 80,213 / 167,185 206,181 178,210 165,198
    393,84 398,73 410,67 426,68 414,100 408,119 396,106
    407,130 425,112 450,114 461,130 440,150 404,141 / 455,114 480,107 500,121 513,136 500,146 475,145 462,166 439,160 445,148 460,130
    461,168 480,160 493,165 496,217 438,218 455,190 / 518,170 566,178 561,189 532,206 514,180
    672,120 679,100 692,95 712,99 724,112 700,125 685,149 675,136
    688,165 700,157 726,160 727,186 684,191 685,180 / 727,160 760,157 771,170 755,190 745,217 727,211
    799,165 826,147 829,186 784,186 790,175 / 774,195 790,197 817,215 791,264 764,235 764,210
    952,216 965,203 974,197 978,220 993,252 975,249 957,232
    999,238 1010,221 1036,214 1043,233 1000,252 / 1014,206 1030,194 1050,192 1066,205 1066,233 1045,236 1036,213 1014,216
    1100,199 1136,197 1167,218 1161,257 1125,236 1104,215`),
]

// his spearhead, which is the grey of the cloth
const BLADE = [
  boxes('238 68 308 118 / 562 74 618 118 / 845 6 918 47 / 1193 84 1254 118'),
  boxes('254 110 320 143 / 565 32 614 87 / 799 8 856 59 / 1138 182 1204 211'),
]
// and the knees that were drawn with rust in the folds
const KNEE = [[], boxes('94 224 126 252 / 440 222 482 246 / 530 200 568 224')]

export function liveries({ recolor, hsv, rgb, inBox, inPoly }) {
  const cap = (v) => Math.min(1, v)
  const INK = 0.15 // darker than this is line work, and stays

  // What colour it is about here: the mean of the painted pixels within r, line work left out.
  // The drawings are dithered, so a rule that asks each pixel for itself comes out speckled.
  const about = (img, y0, y1, r) => {
    const w = img.w,
      h = y1 - y0,
      sum = [0, 1, 2, 3].map(() => new Float64Array((w + 1) * (h + 1)))
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = ((y0 + y) * w + x) * 4,
          at = (y + 1) * (w + 1) + x + 1,
          on = img.d[k + 3] > 150 && Math.max(img.d[k], img.d[k + 1], img.d[k + 2]) > INK * 255 ? 1 : 0
        for (let c = 0; c < 4; c++)
          sum[c][at] =
            (c < 3 ? img.d[k + c] * on : on) + sum[c][at - 1] + sum[c][at - w - 1] - sum[c][at - w - 2]
      }
    return (x, y) => {
      const l = Math.max(0, x - r),
        t = Math.max(0, y - y0 - r),
        e = Math.min(w, x + r + 1),
        b = Math.min(h, y - y0 + r + 1)
      const [R, G, B, n] = sum.map(
        (s) => s[b * (w + 1) + e] - s[t * (w + 1) + e] - s[b * (w + 1) + l] + s[t * (w + 1) + l]
      )
      return n ? hsv(R / n, G / n, B / n) : [0, 0, 0]
    }
  }
  // every pixel reached from a seed through pixels that pass
  const reach = (img, y0, y1, seed, pass) => {
    const w = img.w,
      seen = new Uint8Array(w * img.h),
      todo = []
    const at = (i, fn) =>
      img.d[i * 4 + 3] > 60 && fn(...hsv(img.d[i * 4], img.d[i * 4 + 1], img.d[i * 4 + 2]))
    for (let i = y0 * w; i < y1 * w; i++) if (at(i, seed)) (todo.push(i), (seen[i] = 1))
    while (todo.length) {
      const i = todo.pop()
      for (const j of [i - 1, i + 1, i - w, i + w])
        if (j >= y0 * w && j < y1 * w && !seen[j] && at(j, pass)) (todo.push(j), (seen[j] = 1))
    }
    return seen
  }
  const within = (x, y, polys) => polys.some((p) => inPoly(x, y, p))

  // Cloth, plume and tassel go green, one hue from fold to light, so the atlas's palette gives it one
  // ramp. The orange hem turns gold. Hat, sleeves and boots were all but black, and on a night street the
  // cloth walked about without hands or feet: the hat and sleeves come up, the boots are pale leather
  const sentry = (sheet, y0, y1) => (img) => {
    const near = about(img, y0, y1, 1)
    const wide = about(img, y0, y1, 4)
    const felt = (v) => rgb(246, 0.18, cap(v ** 0.42))
    const dark = (v) => rgb(246, 0.24, cap(v ** 0.52))
    recolor(img, 0, y0, img.w, y1, (r, g, b, [h, s, v], x, y) => {
      if (v < INK || inBox(x, y, SENTRY.mouth[sheet])) return null
      const red = (h <= 14 || h >= 325) && s > 0.45
      if (red && !sheet && inBox(x, y, SENTRY.sleeve)) return dark(v * 0.6)
      if (v < 0.55 && within(x, y, BOOTS[sheet])) return rgb(36, 0.17, cap(v ** 0.32))
      // the hat has a wine-red shine and a salmon edge, and the plume falls across it
      if (red && within(x, y, HAT[sheet]) && wide(x, y)[1] < 0.62)
        return v < 0.5 ? felt(v) : rgb(33, 0.58, cap(v * 0.95))
      if (red) return rgb(137, 0.74, cap((v * 0.5 + near(x, y)[2] * 0.5) * 0.95))
      if (h > 14 && h < 38 && s > 0.6 && v > 0.42) return rgb(44, s * 0.8, cap(v))
      if (s < 0.3 && v < 0.5 && within(x, y, HAT[sheet])) return felt(v)
      if (h > 228 && h < 350 && s < 0.5 && v < 0.5) return dark(v)
      return null
    })
  }

  // The plume is as bright as the plates, sleeves and skirt are bronze under them, or he is one slab of
  // gold. The taegeuk on the shield stays red and blue: it is the red that touches the blue
  const guard = (sheet, y0, y1) => (img) => {
    const near = about(img, y0, y1, 2)
    const blue = (h, s, v) => h > 214 && h < 268 && s > 0.38 && v > 0.18
    const taegeuk = reach(img, y0, y1, blue, (h, s, v) => blue(h, s, v) || ((h < 24 || h > 330) && s > 0.45))
    recolor(img, 0, y0, img.w, y1, (r, g, b, [h, s, v], x, y) => {
      if (v < INK || taegeuk[y * img.w + x] || inBox(x, y, GUARD.face[sheet])) return null
      let cloth = ((h <= 9 || h >= 335) && s > 0.52) || (h < 19 && s > 0.72 && v > 0.55)
      if (!cloth && (h <= 17 || h >= 320) && s > 0.35) {
        const [H, S] = near(x, y) // a stray red among the red
        cloth = (H < 13 || H > 335) && S > 0.5
      }
      if (!cloth) return null
      if (within(x, y, GUARD.plume[sheet])) return rgb(25 + 15 * v, 0.95 - 0.2 * v, cap(v * 1.24))
      return rgb(21 + 12 * v, 0.88, cap(v * 0.84))
    })
  }

  // helmet and scales to steel, the cloth to slate blue, the tassel to the red of the plume. Skin,
  // gold trim, sash, spear and boot soles are left as they were drawn
  const lancer = (sheet, y0, y1) => (img) => {
    const near = about(img, y0, y1, 3)
    recolor(img, 0, y0, img.w, y1, (r, g, b, [h, s, v], x, y) => {
      if (v < INK || inBox(x, y, BLADE[sheet])) return null
      const [H, S, V] = near(x, y)
      const brown = h > 13 && h < 66
      if (!brown && (H < 18 || H > 332) && S > 0.34) return rgb(357, cap(0.55 + s * 0.4), cap(v ** 0.72))
      if (H > 118 && H < 176 && S > 0.33) return rgb(357, 0.82, cap(v ** 0.72))
      const knee = inBox(x, y, KNEE[sheet])
      if (!knee && brown && s > 0.24) return null // trim, shaft, sash, eyes
      if (!sheet && H > 13 && H < 66 && V > 0.45) return null // the pale of the sash, where it flies over a plate
      if (within(x, y, STEEL[sheet])) return rgb(250, 0.05, cap(v ** 0.42))
      if (knee || (H > 215 && H < 325 && S > 0.09)) return rgb(236, 0.46, cap((v * 0.6 + V * 0.4) ** 0.42))
      return null
    })
  }

  return {
    gut: sentry(0, 0, 314),
    gut_hit: sentry(1, 0, 314),
    sunra: guard(0, 314, 627),
    sunra_hit: guard(1, 314, 627),
    vanguard: lancer(0, 0, 312),
    vanguard_hit: lancer(1, 0, 313),
  }
}
