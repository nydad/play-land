// The sprite atlas's colours, held still. Left to itself the PNG quantiser picks a new 256-colour
// palette whenever one sprite changes, and every other sprite in the game shifts a shade with it.
// Each pixel goes to its nearest colour here instead, so a repainted frame changes that frame only.
// The bank is full, 255 and the clear one. 2ca84f, the middle of the greens, took the place of a
// near-black that nobody could tell from the one beside it (7.2.1).
import sharp from 'sharp'

const BANK = `
020102 040510 090506 2ca84f 0b091a 160807 120e12 250809 1d100f 101032 161218 240c22 360a0c
181621 081f22 201719 2a150d 310f37 16194d 1e1c2b 480c10 241c21 3a141e 2f1c17 092d35 2d2024
590d15 26232c 102171 3c1f0c 421448 282639 4a1829 31272d 392720 6a1017 452518 1b3923 0a3c45
52240d 3c2b2f 52185a 342e38 2e2c56 7c1117 322f44 172e94 671839 5a2427 302c6c 492f28 940e14
423338 094c55 523415 641a6d 3e3747 653110 8a1c25 413a56 4d393c 78262e 1e5432 58392a ae1118
3e377d 68352a 921b48 0d5967 861976 304d53 0e4ac1 4e414a 732f4d 9f2027 732585 3e522b 353fa9
763c0f 4d425f c61419 5e433c 67471e 77422e 096a81 883f14 5f4a4d 4f4c71 b6252c 6c3d74 883d38
0c736b 862e98 aa2763 5d4f60 515a50 36636e 424cc5 326e48 70513c cb282d a73f15 dd2122 a53842
ac2690 8e4059 7e541c ca2168 705652 954c2d 94530d 26872f 85563b 685d66 625d7a 8c4683 0a878d
577426 55609b bf3d47 f2292b 327b81 1b75e8 7a6160 db383b 9d5941 956521 ae572c 876450 ca4d17
756773 a9610e 5b7b58 0d96a9 e9307b 7a6691 af5369 cd37ac 8d59bc 8b6b69 90733a b16144 607f7f
ef4646 3d909e a45c9f 82757c 9d7155 a97427 bc6f0f d35654 7e8062 659b27 5e7ed8 c76a34 0ab5a5
be6c4d 11afc3 9a7a6e cf5f7c eb6419 f64a92 8b838b 8b7ea8 ac8341 d17c0e 9d8280 b17e62 cd744f
bf8523 6f97a1 69a571 f3655b 49acb8 33cc67 db8135 af8a83 dc7d54 a889a5 9a9496 999f65 c1904b
08d6c9 d2799e b6916e d08664 d89313 9f91bc f967ad cc9831 36c5da 97b920 ee920d b29a92 e8895e
f08d3f ef808c c189d7 c59a82 85b1bc a9a4a8 dba14a e4a32a c8a666 e3996a 0eefe7 f59368 c0a3a1
b7a3c1 62cdde f4ae0e ccac91 daa97f ccc139 f7a172 bbb4b5 f696bb f3b431 96d28c e3a99a eeb24f
d0b2a8 e2b868 a1c6d9 51ecf1 f9af7c c6bccc e4ade6 d4beb9 e0c18e fbcd15 f8c942 e4c0a6 f9bd8c
82ecf3 f6cd66 d9cbc9 ebc5c2 d5d0db ebd0b3 f7cf9f fce643 adf0f5 ebd8d2 fae17f e6dbe5 f5dbbe
f8e5cd f2e5e4 fceda8 d5f5f9 fbeeda f5eff1 fdf6ea fdfcfb
`
  .trim()
  .split(/\s+/)
  .map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)))

// distances are taken on the quantiser's own curve, so the art that was baked before the bank was
// fixed keeps the colours it had
const curve = Float64Array.from({ length: 256 }, (_, v) => (v / 255) ** 1.21)

const nearest = (bank) => {
  const seen = new Map()
  const at = bank.map((c) => c.map((v) => curve[v]))
  return (r, g, b) => {
    const key = (r << 16) | (g << 8) | b
    let best = seen.get(key)
    if (best) return best
    let far = Infinity
    for (let i = 0; i < at.length; i++) {
      const d = (curve[r] - at[i][0]) ** 2 + (curve[g] - at[i][1]) ** 2 + (curve[b] - at[i][2]) ** 2
      if (d < far) {
        far = d
        best = bank[i]
      }
    }
    seen.set(key, best)
    return best
  }
}

// map a raw RGBA image onto the bank, in place
export function toBank(img) {
  const pick = nearest(BANK)
  for (let k = 0; k < img.d.length; k += 4)
    if (img.d[k + 3]) img.d.set(pick(img.d[k], img.d[k + 1], img.d[k + 2]), k)
  return img
}

// The same care for a plate: `before` and `after` are pipelines that differ only by a repair on the
// source. Pixels the repair did not reach come from the plain bake, the rest go to its palette.
export async function graft(before, after, png) {
  const raw = async (s) => (await s.ensureAlpha().raw().toBuffer({ resolveWithObject: true })).data
  const flat = await sharp(await before.clone().png(png).toBuffer())
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const [a, b] = [await raw(before.clone()), await raw(after.clone())]
  const bank = new Map()
  for (let k = 0; k < flat.data.length; k += 4) {
    const c = [...flat.data.subarray(k, k + 3)]
    if (flat.data[k + 3]) bank.set(c.join(), c)
  }
  const pick = nearest([...bank.values()])
  for (let k = 0; k < a.length; k += 4) {
    if (a.readInt32LE(k) === b.readInt32LE(k)) continue
    if (b[k + 3]) flat.data.set(pick(b[k], b[k + 1], b[k + 2]), k)
    flat.data[k + 3] = b[k + 3]
  }
  return sharp(flat.data, { raw: flat.info }).png({ ...png, dither: 0 })
}
