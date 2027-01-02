// 6.0.0 까치밥 감나무 (2부: 앵두나무; package 호랑이와 감나무; docs/V6.md section 20.4, ANIMALS.md section 6). A bare tree by the road with a dozen fruits left for the birds. They sit down to
// eat; he runs into the trunk when it is black with them. src/sim/wild/tree.js reads c.v6.wild.tree; where one stands: data/v6/wild/places.js spots.
//
// The boughs, in the tree's own metres (the road is at +z), and the 36 perches along them, the ends first: the sim sits the birds there, art/wild/tree.js hangs the fruit under them.
const part = (i, k) => (i * k) % 1;
export const BOUGHS = Object.freeze(Array.from({ length: 7 }, (_, i) => {
  const a = (i - 3) * 0.86, l = 1.75 + 0.75 * part(i + 1, 0.618), y = 1.75 + 1.15 * part(i + 1, 0.382), s = Math.sin(a), c = Math.cos(a);
  return [[0, y - 0.45, 0], [0.42 * l * s, y + 0.28, 0.42 * l * c], [0.74 * l * s, y + 0.3, 0.74 * l * c], [l * s, y + 0.62, l * c]];
}));
const along = (b, f) => { const k = Math.min(2, Math.floor(f * 3)), u = f * 3 - k; return b[k].map((v, j) => v + (b[k + 1][j] - v) * u); };
export const PERCHES = Object.freeze([0.97, 0.78, 0.6, 0.44, 0.88].flatMap((f, r) => BOUGHS.map((b, i) => along(b, f - 0.03 * part(i + r, 0.7)))).concat([[0.05, 3.65, -0.1]]));
export const TREE = Object.freeze({
  on: true,
  clear: 2.3,                     // m from the trunk to the nearest site
  side: 2.1, trunk: 0.95,         // m from the road's middle to the trunk; he bumps it nearer than this
  solid: 0.55,                    // the trunk itself: he slides round it
  fruit: 12, per: 3,              // fruits, and birds that share one
  reach: 3, eat: 4.5, fast: 1.25, // a bird that passes within reach m sits down and eats so long; fed, it flies on so many times as fast
  birds: ['crow', 'swallow', 'bat', 'butterfly'],
  bump: 2.5,                      // m/s
  least: 3, under: 6,             // fewer birds than `least` only flutter up (the tree is not used up); unless `under` animals stand under it on the road
  drop: { share: 0.15, each: 0.012, most: 0.55, down: 1.6, ground: 4.5, over: 0.2, hop: 3, fall: 30 },   // the birds that sat hop up (m/s) and come down (m/s²), all of them under way within `over` s: health lost (share + each × birds, `most` at most), s dizzy, s they cannot fly
  rain: { span: 5, r: 1.2, share: 0.18, daze: 1.2 },  // what is left of the fruit falls on the road: m of it, m round each, health lost, s dizzy
  sap: { time: 3, lie: 1.4 },     // 꿀: a pot lying under the tree holds whoever fell into it: so much longer on the ground, and dizzy
  skin: { winter: 'persimmon', spring: 'cherry' },
  text: Object.freeze({
    persimmon: Object.freeze({ name: '까치밥 감나무', tip: '까마귀가 감 먹으러 앉아요. 나무가 새까매지면 쿵 들이받아요!' }),
    cherry: Object.freeze({ name: '앵두나무', tip: '새들이 앵두 먹으러 앉아요. 잔뜩 앉으면 나무를 쿵 들이받아요!' }),
    hint: '지금 들이받아요!', ram: '쿵!', rain: '우수수!', rustle: '바스락', gone: '다 먹었다!',
    icon: 'crow',
    says: Object.freeze({ treeSit: [['{길} 앵두나무에 새들이 앉아요!', '잔뜩 앉으면 달려가서 쿵 들이받아요', { when: 'cherry', duration: 3600, ttl: 8000 }],
      ['{길} 감나무에 새들이 앉아요!', '새까매지면 달려가서 쿵 들이받아요', { duration: 3600, ttl: 8000 }]] }),
    buzz: Object.freeze({ treeRam: 45 }) }),
});
