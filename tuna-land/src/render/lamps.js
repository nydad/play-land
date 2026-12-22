// 캠프에서 저절로 빛나는 것들의 자리표. 노을부터 켜지고(mood.js lamp), 둘레 바닥과 사람을 따뜻하게 비춘다(shade.js 등불 여덟).
// 등불 기둥은 소품 배치표(art/decor.js)가 제 자리에서 등록한다. 여기에는 불·창·간판처럼 설비에 딸린 빛만 둔다.
import { DECK_Y, CAMP, KITCHEN, KINGDOM, HARBOR, MARKET } from '../config.js';

const FIRE = [1, 0.42, 0.14];
const WARM = [1, 0.66, 0.3];
const ICE = [0.42, 0.8, 1];

export function wireLamps(game) {
  const has = (id) => () => game.unlocked.has(id);
  const add = (x, z, y, o) => game.mood.addLamp({ x, z, y: DECK_Y + y, ...o });
  const [gx, gz] = [(KITCHEN.grill.body.x0 + KITCHEN.grill.body.x1) / 2, (KITCHEN.grill.body.z0 + KITCHEN.grill.body.z1) / 2];
  // 그릴 숯불과 덮밥 솥 아궁이
  add(gx, gz, 1.35, { w: 1.1, r: 4.6, c: FIRE, halo: 1.5, on: has('grill') });
  add(KITCHEN.pot.body.x, KITCHEN.pot.body.z, 0.7, { w: 0.8, r: 3.6, c: FIRE, halo: 1.0, on: has('pot') });
  // 식당 창구와 해체쇼 무대의 종이 등
  add(KITCHEN.counter.pos[0], KITCHEN.counter.pos[1], 2.0, { w: 0.8, r: 4.2, c: WARM, halo: 0.9, on: has('diner') });
  for (const s of [-1.6, 1.6]) add(MARKET.stage.pos[0] + s, MARKET.stage.pos[1], 2.2, { w: 0.7, r: 4, c: [1, 0.4, 0.22], halo: 0.8, on: has('stage') });
  // 등대
  add(HARBOR.lighthouse[0], HARBOR.lighthouse[1], 4.4, { w: 1.2, r: 8, c: WARM, halo: 2.4, on: has('harbor') });
  // 왕국: 궁전 창과 문, 다리 어귀
  const P = KINGDOM.palace;
  add(P.door[0], P.door[1], 1.6, { w: 1.1, r: 5.5, c: WARM, halo: 1.6, on: has('kingdom') });
  add((P.x0 + P.x1) / 2, (P.z0 + P.z1) / 2, 4.6, { w: 0.9, r: 7, c: ICE, halo: 2.6, on: has('palace') });
  // 축제 뒤 울타리의 꼬마전구: 네 칸마다 하나로 친다
  const south = () => (game.unlocked.has('yard') ? CAMP.yard2.z1 : CAMP.south.z1);
  for (const z1 of [CAMP.south.z1, CAMP.yard2.z1]) for (const x of [-7, -3, 1]) add(x, z1, 1.1, { w: 0.55, r: 3.6, c: WARM, halo: 0.55, on: () => game.unlocked.has('festival') && south() === z1 });
  for (const z of [-5, -1, 8, 12]) add(CAMP.base.x0, z, 1.1, { w: 0.5, r: 3.4, c: WARM, halo: 0.55, on: has('festival') });
}
