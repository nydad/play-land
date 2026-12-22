// 배경 참치 떼: 해안을 따라 같은 방향으로 끝없이 흘러가는 수백 마리(인스턴스 하나).
// 바다 전체가 참치로 빽빽해 보이게 까는 배경이다. 잡을 수 있는 참치(fish.js)와는 별개다.
import { TunaBatch } from './art/tuna.js';
import { ICEBERGS, HARBOR, islandOn } from './config.js';
import { bakedLandSdf } from './world.js';
import { nearView } from './fx.js';

// 한 마리를 감싸는 구의 반지름(가장 긴 참치 1.85칸의 반 + 꼬리 흔들림) + 묵은 자리·카메라 이동의 여유 1칸
const SKIP_R = 2;

const HS = HARBOR.shoal;
// 북쪽 띠가 항구(부두와 수출선이 오가는 길)를 비켜 북쪽으로 도는 폭: x HS.from부터 HS.full까지 차츰 HS.shift만큼
function harborShift(x) {
  const t = Math.max(0, Math.min(1, (x - HS.from) / (HS.full - HS.from)));
  return t * t * (3 - 2 * t) * HS.shift;
}

// 띠: 북쪽 해안(서쪽으로 헤엄), 서쪽 해안(북쪽으로 헤엄)
const BANDS = [
  { axis: 'x', from: 26, to: -34, center: -13.3, width: 7.8, yaw: -Math.PI / 2 },
  { axis: 'z', from: 18, to: -30, center: -15.4, width: 5.6, yaw: Math.PI },
];

// 열 마리마다의 깊이(물낯이 0)
const DEPTH = [-0.34, -0.04, -0.46, -0.3, -0.02, -0.4, -0.52, -0.06, -0.36, 0.0];

export class Shoal {
  constructor(game, count) {
    this.game = game;
    const size = game.mobile ? Math.min(count, 140) : count;
    // 모바일에서는 띠의 바깥쪽 폭을 덜어 화면에 가까운 해안 쪽 밀도를 지킨다.
    const spread = game.mobile ? 2 / 3 : 1;
    this.batch = new TunaBatch(game.scene, size, { detail: 0.3, shadow: false });
    this.fish = [];
    this.tick = 0;
    // 항구를 비켜 도는 정도(0~1)와 그 목표(setHarbor)
    this.harborK = 0;
    this.harborTo = 0;
    let s = 11;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      const band = r() < 0.72 ? 0 : 1;
      const B = BANDS[band];
      const o = this.batch.add(1.35 + r() * 0.5, { speed: 7 + r() * 4, amp: 1.1 });
      // UUID와 헤엄 위상에 쓰는 게임 난수 차례를 지키고, 초과분은 장면에 붙이기 전에 뺀다.
      if (i >= size) {
        this.batch.remove(o);
        continue;
      }
      o.rotation.order = 'YXZ';
      game.scene.add(o);
      const hops = r() < 0.7;
      this.fish.push({
        o,
        B,
        u: B.to + r() * (B.from - B.to),
        v: (r() * spread + (0.5 - spread)) * B.width,
        speed: 1.1 + r() * 0.5,
        ph: r() * 6.28,
        // 열에 여섯은 물밑에서 그림자처럼 흐르고, 둘은 등만 내놓고, 나머지가 물을 박차고 뛰어오른다. 다 수면에 떠 있으면 무늬처럼 보인다.
        // 난수를 부르는 횟수는 예전 그대로다(뒤 참치의 자리가 밀리지 않게)
        y: DEPTH[i % 10] + r() * 0.06,
        hopAmp: (hops ? 0.3 + r() * 0.42 : 0) * (DEPTH[i % 10] < -0.12 ? 0 : 1.7),
        hopRate: (Math.PI * 2) / (1.5 + r() * 1.1),
      });
    }
  }

  // 느린 기기용: 떼의 일부만 그린다(0~1)
  setDensity(k) {
    this.batch.limit = Math.max(40, Math.round(this.fish.length * k));
  }

  // 2단계 항구가 열리면 북쪽 띠가 항구 둘레를 크게 돌아간다(부두 말뚝·수출선 배 밑을 뚫고 헤엄치지 않게).
  // animate면 3초에 걸쳐 차츰 비킨다
  setHarbor(on, animate = false) {
    this.harborTo = on ? 1 : 0;
    if (!animate) this.harborK = this.harborTo;
  }

  update(dt, t) {
    const hk = this.harborK;
    if (hk !== this.harborTo) this.harborK = Math.max(0, Math.min(1, hk + Math.sign(this.harborTo - hk) * dt / 3));
    const hs = this.harborK;
    // 화면(+여유) 밖에 있던 참치는 네 프레임에 한 번만 자리·자세를 다시 짓는다(차례는 번호로 나눈다: 떼 대부분이 화면 밖이라 아끼는 몫이 크다).
    // 나아간 거리(u)는 매번 더하니 다시 지을 때 제자리로 돌아온다. 화면 밖 판정은 지난 프레임 자리 기준이라, 묵은 자리(0.2칸 안쪽)와
    // 그사이 카메라 이동을 여유 1칸(SKIP_R)이 덮어 그리는 쪽(TunaBatch, fx.js inView)이 화면에 넣을 참치는 늘 이번 프레임 자리다
    this.tick = (this.tick + 1) & 3;
    for (let i = 0; i < this.fish.length; i++) {
      const f = this.fish[i];
      const B = f.B;
      f.u -= f.speed * dt;
      // 띠 끝에 닿아 처음으로 돌아간 참치는 바로 다시 짓는다: 묵은 자리(서쪽 끝)로 거르면 동쪽 끝(시장 앞바다)에서 몇 프레임 늦게 나타난다
      let wrapped = false;
      if (f.u < B.to) {
        f.u += B.from - B.to;
        wrapped = true;
      }
      if (!wrapped && (i & 3) !== this.tick) {
        const p = f.o.position;
        if (!nearView(p.x, p.y, p.z, SKIP_R)) continue;
      }
      const wob = Math.sin(t * 0.6 + f.ph) * 0.45;
      const along = f.u;
      // 항구 비키기는 북쪽 띠(축 x)의 차선을 통째로 북쪽(-z)으로 민다. 얼음 덩어리 피하기는 민 차선을 기준으로 한다
      const base = B.center + f.v - (hs > 0 && B.axis === 'x' ? harborShift(along) * hs : 0);
      let lane = base;
      let sway = wob;
      // 얼음 덩어리는 차선 기준 한쪽으로만 둥글게 돌아간다(가운데서 좌우로 튀지 않게)
      for (const [ix, iz, is] of ICEBERGS) {
        const rr = 2.3 * is + 1.25;
        const c = B.axis === 'x' ? iz : ix;
        const du = along - (B.axis === 'x' ? ix : iz);
        if (Math.abs(du) >= rr) continue;
        const need = Math.sqrt(rr * rr - du * du);
        const off = base - c;
        const side = off >= 0 ? 1 : -1;
        if (Math.abs(off) < need) lane = c + side * need;
        sway = wob * (1 - need / rr);
      }
      let x = B.axis === 'x' ? along : lane + sway;
      let z = B.axis === 'x' ? lane + sway : along;
      // 땅 가까이 오면 바다 쪽으로 비켜 간다(수백 마리라 fbm 대신 부팅 때 구운 거리장을 읽는다).
      // 비키는 쪽은 거리장이 커지는 쪽이다: 서쪽 띠는 캠프 해안이면 서쪽, 3단계 섬 해안이면 동쪽으로 비킨다.
      // 1·2단계에는 땅이 캠프 쪽에만 있어 늘 북쪽(-z)·서쪽(-x)으로 비킨다.
      const d = bakedLandSdf(x, z);
      if (d < 1.3) {
        const up = islandOn();
        if (B.axis === 'x') z -= (1.3 - d) * (!up || bakedLandSdf(x, z - 0.4) >= bakedLandSdf(x, z + 0.4) ? 1 : -1);
        else x -= (1.3 - d) * (!up || bakedLandSdf(x - 0.4, z) >= bakedLandSdf(x + 0.4, z) ? 1 : -1);
      }
      const th = t * f.hopRate + f.ph * 3;
      const sn = Math.max(0, Math.sin(th));
      const hop = f.hopAmp * Math.pow(sn, 1.25);
      const vy = sn > 0 ? f.hopAmp * 1.25 * Math.pow(sn, 0.25) * Math.cos(th) * f.hopRate : 0;
      f.o.position.set(x, f.y + hop + Math.sin(t * 1.3 + f.ph) * 0.03, z);
      f.o.rotation.set(-Math.atan2(vy, f.speed * 2.2), B.yaw + Math.cos(t * 0.6 + f.ph) * 0.12, Math.sin(t * 0.9 + f.ph) * 0.06);
    }
  }
}
