// 항해의 물건을 항해의 셈(Voyage)에 맞춰 놓는다: 배, 문, 상자 부표, 얼음 덩어리, 해파리, 소용돌이. 그림은 모두 src/art/boat.js의 것이다.
// 물가의 거품과 빛은 한 벌(foam)에 모아 한 번에 그린다.
import { WaterMarks } from './render/seafx.js';
import { makeBoat, makeGates, makeCrateBuoys, makeFloes, makeJellies, makeWhirl } from './art/boat.js';
import { GATE } from './config/sail.js';

// 지금 열려 있는 소용돌이들 { x, z, r, k(열린 정도 0~1) }
function holes(v) {
  const list = v.whirls.map((w) => ({ x: w.x, z: w.z, r: 3.3, k: Math.max(0, Math.min(1, w.t * 1.6, (14 - w.t) * 1.6)) }));
  if (v.pit) list.push({ x: v.pit.x, z: v.pit.z, r: 3.8, k: Math.min(1, v.pit.t * 1.4) });
  return list;
}

// 문이 솟고 사라지는 정도 0~1
const gateK = (G, q) => (G.took ? Math.max(0, 1 - (G.t - G.took) * (q.took ? 2.2 : 3)) : Math.min(1, G.t * 2.2, Math.max(0, (GATE.sec - G.t) * 2.5)));
const pickK = (v, P) => (P.done ? Math.max(0, 1 - (v.st - P.at) * 2.5) : Math.min(1, v.st * 2));

// 강화 이름 → 그림 이름(art/boat.js GATE_ICONS·PICK_ICONS)
const ICON = { quick: 'rapid', rope: 'net', fast: 'swift', lure: 'bait', guard: 'shield', glass: 'sand', reel: 'net', rudder: 'helm' };
const icon = (id) => ICON[id] || id;

export class SeaProps {
  constructor(scene, sea) {
    const marks = (this.foam = new WaterMarks(64, { sea }));
    this.boat = makeBoat({ marks });
    this.gates = makeGates({ marks, sea });
    this.buoys = makeCrateBuoys({ marks, sea });
    this.floes = makeFloes(6, { marks, sea });
    this.jellies = makeJellies(9, { marks, sea });
    this.pits = [0, 1].map(() => makeWhirl({ sea }));
    this.all = [this.gates, this.buoys, this.floes, this.jellies, ...this.pits];
    scene.add(this.boat.root, marks.mesh);
    for (const o of this.all) scene.add(o.root);
  }

  update(v, dt, t) {
    for (const o of this.all) o.hide();
    const G = v.gates;
    if (G) G.list.forEach((q, i) => this.gates.set(i, { x: q.x, z: q.z, yaw: G.h, icon: icon(q.id), k: gateK(G, q) }));
    const P = v.state === 'home' && v.picks;
    if (P) P.list.forEach((q, i) => this.buoys.set(i, { x: q.x, z: q.z, icon: icon(q.id), k: pickK(v, P) }));
    v.floes.slice(0, 6).forEach((f, i) => this.floes.place(i, f.x, f.z, f.r, f.h + (f.wob > 0 ? Math.sin(f.wob * 22) * f.wob * 0.2 : 0)));
    v.jellies.slice(0, 9).forEach((j, i) => this.jellies.place(i, j.x, j.z, 1.15 + Math.sin(t * 3.4 + j.ph) * 0.06));
    holes(v).slice(0, 2).forEach((h, i) => this.pits[i].set(h));
    for (const o of this.all) o.update(dt, t);
    // 자리는 위에서 다 정해졌다: 거품은 맨 끝에 한 번
    this.foam.update(dt, t);
  }

  hide() {
    for (const o of this.all) {
      o.hide();
      o.update(0, 0);
    }
    this.foam.update(0, 0);
  }
}
