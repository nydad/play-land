// 6.0.0 까치밥 감나무 (2부: 앵두나무; package 호랑이와 감나무; ANIMALS.md section 6). A bare tree by the road with a dozen fruits. Birds sit down to eat; he runs into the trunk when it is black with them.
// src/sim/wild/tree.js reads c.v6.wild.tree; where one stands: data/v6/wild/places.js spots.
export const TREE = Object.freeze({
  on: false,
  clear: 2.3,                     // m from the trunk to the nearest site
  side: 2.1, trunk: 0.95,         // m from the road's middle to the trunk; he bumps it nearer than this
  fruit: 12, per: 3,              // fruits, and birds that share one
  reach: 3, eat: 4.5, fast: 1.25, // a bird that passes within reach m sits down and eats so long; fed, it flies on so many times as fast
  birds: ['crow', 'swallow', 'bat', 'butterfly'],
  bump: 2.5,                      // m/s
  least: 3, under: 6,             // fewer birds than `least` only flutter up (the tree is not used up); unless `under` animals stand under it on the road
  drop: { share: 0.15, each: 0.012, most: 0.55, down: 1.6, ground: 4.5 },   // the birds that sat: health lost (share + each × birds, `most` at most), s dizzy, s they cannot fly
  rain: { span: 5, r: 1.2, share: 0.18, stick: 2 },   // what is left of the fruit falls on the road
  sap: { r: 2.4, time: 3 },       // 꿀: a pot lying under the tree holds whoever fell into it until it dries
  pay: 2,
  skin: { winter: 'persimmon', spring: 'cherry' },
  text: Object.freeze({
    persimmon: Object.freeze({ name: '까치밥 감나무', tip: '까마귀가 감 먹으러 앉아요. 나무가 새까매지면 쿵 들이받아요!' }),
    cherry: Object.freeze({ name: '앵두나무', tip: '새들이 앵두 먹으러 앉아요. 잔뜩 앉으면 나무를 쿵 들이받아요!' }),
    hint: '나무를 들이받아요!', ram: '쿵!', rain: '우수수!',
    icon: 'crow',
    says: Object.freeze({ treeSit: ['새들이 나무에 앉아요!', '새까매지면 나무를 들이받아요'] }),
    buzz: Object.freeze({ treeRam: 45 }) }),
});
