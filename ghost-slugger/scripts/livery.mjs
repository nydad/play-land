// The three soldiers of STAGE 6, one colour each. They were drawn as a set, in helmets with the same
// red plume, and two of them in red cloth on a red street: SENTRY sank into the floor and stood beside
// DANBI's red jacket. Now the colour says which one it is before the shape does. SENTRY is green, GOLD
// GUARD is gold to the tip of his plume, and LANCER is bright steel and keeps the red plume to himself.
// art.mjs passes the sheets through here before it cuts and shrinks them. It lends recolor(img, x0, y0,
// x1, y1, fn), where fn(r, g, b, [h, s, v], x, y) gives a new colour or null, and rgb(h, s, v).
export function liveries({ recolor, hsv, rgb }) {
  const cap = (v) => Math.min(1, v)
  const INK = 0.15 // darker than this is line work, and stays

  // What colour the cloth is about here: the mean of the painted pixels within r, line work left out.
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
  const isRed = (h, s) => (h <= 14 || h >= 338) && s > 0.5

  // cloth and plume: green in the folds, leaf green in the light, well over the moss of the pass and
  // the red of the palace alike. The orange hem turns gold
  const sentry = (y0, y1) => (img) =>
    recolor(img, 0, y0, img.w, y1, (r, g, b, [h, s, v]) => {
      if (v < INK) return null
      if (isRed(h, s)) return rgb(152 - 46 * v, 0.76 - 0.28 * v, cap(v * 0.94 + 0.05))
      if (h > 14 && h < 38 && s > 0.6 && v > 0.42) return rgb(44, s * 0.8, cap(v))
      // sleeves and boots, all but black: a step up, or his arms and feet are lost at night
      if (h > 228 && h < 350 && s < 0.5 && v < 0.5) return rgb(246, 0.26, cap(v ** 0.62))
      return null
    })

  // plume, sleeves and skirt, darker than the plates over them. The taegeuk on the shield stays red
  // and blue: it is the red that touches the blue
  const guard = (y0, y1) => (img) => {
    const blue = (h, s, v) => h > 214 && h < 268 && s > 0.38 && v > 0.18
    const taegeuk = reach(img, y0, y1, blue, (h, s, v) => blue(h, s, v) || ((h < 24 || h > 330) && s > 0.45))
    recolor(img, 0, y0, img.w, y1, (r, g, b, [h, s, v], x, y) => {
      if (v < INK || taegeuk[y * img.w + x]) return null
      const cloth = (h <= 9 || h >= 335) && s > 0.52
      if (!cloth && !(h < 19 && s > 0.72 && v > 0.55)) return null
      return rgb(24 + 24 * v, 0.96 - 0.22 * v, cap(v * 1.16))
    })
  }

  // scales and helmet to steel, the cloth under them slate blue, the tassel the red of the plume
  const lancer = (y0, y1) => (img) => {
    const near = about(img, y0, y1, 3)
    recolor(img, 0, y0, img.w, y1, (r, g, b, [h, s, v], x, y) => {
      if (v < INK) return null
      const [H, S] = near(x, y)
      if ((H < 18 || H > 332) && S > 0.34) return rgb(357, cap(0.55 + s * 0.4), cap(v ** 0.72))
      if (H > 118 && H < 176 && S > 0.33) return rgb(357, 0.82, cap(v ** 0.72))
      if (h > 28 && h < 62 && s > 0.3) return null // gold trim, sash, eyes
      if (H >= 222 && H < 310 && S > 0.2) return rgb(219, 0.48, cap(v ** 0.52))
      if (S < 0.42 && (H > 62 || S < 0.16)) return rgb(206, Math.min(s, 0.13), cap(v ** 0.45))
      return null
    })
  }

  return {
    gut: sentry(0, 314),
    gut_hit: sentry(0, 314),
    sunra: guard(314, 627),
    sunra_hit: guard(314, 627),
    vanguard: lancer(0, 312),
    vanguard_hit: lancer(0, 313),
  }
}
