// 구역 P2: 빈 썰매 타기(src/player.js RIDE). 진짜 스틱(input.touch)을 밀어 본다.
// - 빈손으로 곧게 달리면 타고, 손을 떼면 걸을 때만큼 미끄러지고 선다. 짐을 들었거나 앞이 일터면 타지 않고, 타다가 짐을 들면 내린다
// - 배율은 rideK에만: speedMult는 그대로, 다리 얼음길(×1.6)과는 큰 쪽만. ?nofun이면 없던 일
// - 아무 스틱이나 밀어도 썰매는 걷는 땅 위에 있고, 타고 내리는 동안 튀지 않는다
import { ECON, DECK_Y, KINGDOM } from '../../src/config.js';

export const title = 'P2. 빈 썰매 타기';

const HELPERS = `window.requestAnimationFrame = ((raf) => (fn) => (window.tunaDock ? 0 : raf(fn)))(window.requestAnimationFrame.bind(window));
window.__r = {
  // 엄지를 고리 끝까지 민다(세계 방향 dx, dz). 0, 0이면 뗀다
  push(g, dx, dz) {
    const l = Math.hypot(dx, dz);
    const R = g.input.radius;
    g.input.touch = l ? { id: 1, ox: 0, oy: 0, x: ((dx * g.camRight.x + dz * g.camRight.z) / l) * R, y: (-(dx * g.camForward.x + dz * g.camForward.z) / l) * R } : null;
  },
  run(g, sec, each) {
    for (let i = 0; i < Math.round(sec * 60); i++) {
      g.simulate(1 / 60, 1 / 60);
      if (each) each();
    }
  },
  now(g) {
    const p = g.player;
    return { on: p.rideOn, pose: p.ridePose, k: p.rideK, speed: p.speed, y: p.root.position.y, rope: p.rope.visible, gap: Math.hypot(p.x - p.sledPos.x, p.z - p.sledPos.z), mult: p.speedMult, x: p.x, z: p.z };
  },
};`;

export default async function ({ open, check }) {
  const stage1 = async (query = '') => {
    const o = await open(`?nosave&nofx&fixed${query}`, HELPERS);
    await o.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      g.unlock('sled', false);
      g.simulate(0.5);
    });
    return o;
  };

  // ───────────── 1단계: 타고, 서고, 안 타는 때 ─────────────
  const A = await stage1();
  const a = await A.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    const R = window.__r;
    const p = g.player;
    const out = {};
    const stop = () => {
      const x = p.x;
      const z = p.z;
      R.push(g, 0, 0);
      R.run(g, 0.6);
      return Math.hypot(p.x - x, p.z - z);
    };
    T.teleport(1.2, 1.2);
    R.push(g, -1, 0);
    R.run(g, 0.25);
    out.early = R.now(g);
    R.run(g, 0.75);
    out.ride = R.now(g);
    out.slide = stop();
    out.after = R.now(g);
    // 걸어서 설 때 미끄러지는 거리(짐을 들면 타지 않는다)
    const steak = g.pools.steak(false);
    g.scene.add(steak);
    p.carry.add(steak, { instant: true });
    T.teleport(1.2, 1.2);
    let cargo = 0;
    R.push(g, -1, 0);
    R.run(g, 1, () => (cargo += p.rideOn ? 1 : 0));
    out.cargo = cargo;
    out.walkSlide = stop();
    g.pools.release(p.carry.take());
    // 타다가 짐을 들면 바로 내린다
    T.teleport(1.2, 1.2);
    R.push(g, -1, 0);
    R.run(g, 0.8);
    out.before = p.rideOn;
    const m = g.pools.steak(false);
    g.scene.add(m);
    p.carry.add(m, { instant: true });
    R.run(g, 1 / 60);
    out.loaded = p.rideOn;
    g.pools.release(p.carry.take());
    // 곧 설 일터가 앞에 있으면 타지 않는다: 작살 발판에 막 들어선 발도 폴짝 뛰지 않는다
    const spot = g.harpoon.zone;
    T.teleport(spot.x - 3.6, spot.z + 0.4);
    let near = 0;
    R.push(g, 1, 0);
    R.run(g, 0.7, () => (near += p.rideOn ? 1 : 0));
    out.near = [near, Math.hypot(p.x - spot.x, p.z - spot.z)];
    stop();
    // 타고 온 일터 칸 안에서는 걷는 빠르기이고, 도로 빨라지지 않는다
    T.teleport(spot.x - 8, spot.z + 0.4);
    R.push(g, 1, 0);
    let rode = 0;
    let fast = 0;
    R.run(g, 2, () => {
      rode += p.rideOn ? 1 : 0;
      if (Math.hypot(p.x - spot.x, p.z - spot.z) < spot.r) fast = Math.max(fast, p.rideK);
    });
    out.into = [rode, fast];
    stop();
    // 멈춰 선 동안에는 금빛이 되지 않는다
    T.teleport(1.2, 1.2);
    R.push(g, -1, 0);
    R.run(g, 0.6);
    p.rideT = 1.45;
    stop();
    out.still = [p.rideT, p.avatar.cheerHold];
    // 제자리 옮기기(불러오기·배에서 내리기와 같은 길)는 탄 것을 지운다
    T.teleport(1.2, 1.2);
    R.push(g, -1, 0);
    R.run(g, 0.8);
    T.teleport(1.2, 1.2);
    out.reset = R.now(g);
    R.push(g, 0, 0);
    return out;
  });
  const near = (v, w, e) => Math.abs(v - w) <= e;
  check('P2-1: 달리기 시작하자마자는 걷고, 곧게 달리면 썰매에 올라 걸음보다 빠르다', !a.early.on && a.ride.on && a.ride.pose === 1 && a.ride.k > 1.1 && a.ride.speed > ECON.playerSpeed * 1.1, JSON.stringify([a.early, a.ride]));
  check('P2-1: 탄 동안 발은 썰매 바닥 위, 썰매는 발밑, 줄은 감춘다. speedMult는 그대로', near(a.ride.y, DECK_Y + 0.25, 1e-6) && a.ride.gap < 0.5 && !a.ride.rope && a.ride.mult === 1, JSON.stringify(a.ride));
  check('P2-1: 손을 떼면 걸을 때보다 0.1m 넘게 더 미끄러지지 않고, 내려서 썰매를 뒤에 끈다', a.slide < a.walkSlide + 0.1 && !a.after.on && a.after.pose === 0 && near(a.after.y, DECK_Y, 1e-6) && near(a.after.gap, 1.45, 0.05) && a.after.rope, `${a.slide.toFixed(2)} · 걷기 ${a.walkSlide.toFixed(2)} ${JSON.stringify(a.after)}`);
  check('P2-1: 짐을 들면 타지 않고, 타다가 들면 바로 내린다', a.cargo === 0 && a.before && !a.loaded, JSON.stringify([a.cargo, a.before, a.loaded]));
  check('P2-1: 곧 설 일터가 앞에 있으면 타지 않고, 칸에 들어서도 폴짝 뛰지 않는다', a.near[0] === 0 && a.near[1] < 0.95, JSON.stringify(a.near));
  check('P2-1: 타고 온 일터 칸 안에서는 걷는 빠르기다', a.into[0] > 20 && a.into[1] > 0 && a.into[1] < 1.03, JSON.stringify(a.into));
  check('P2-1: 멈춰 선 동안에는 금빛이 되지 않는다', a.still[0] < 1.5 && !(a.still[1] > 0), JSON.stringify(a.still));
  check('P2-1: 자리를 옮기면 탄 것이 지워진다', !a.reset.on && a.reset.pose === 0 && a.reset.k === 1, JSON.stringify(a.reset));
  check('P2-1: 콘솔 에러 없음', A.errors.length === 0, A.errors.slice(0, 3).join(' | '));
  await A.ctx.close();

  // ───────────── ?nofun ─────────────
  const N = await stage1('&nofun');
  const n = await N.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    T.teleport(1.2, 1.2);
    window.__r.push(g, -1, 0);
    window.__r.run(g, 1);
    return window.__r.now(g);
  });
  check('P2-2: ?nofun이면 타지 않고 걷는 빠르기 그대로다', !n.on && n.pose === 0 && n.k === 1 && near(n.speed, ECON.playerSpeed, 0.02) && near(n.gap, 1.45, 0.05), JSON.stringify(n));
  await N.ctx.close();

  // ───────────── 3단계 다리와 아무 스틱 ─────────────
  const B = await open('?nosave&nofx&fixed', HELPERS);
  const b = await B.page.evaluate((K) => {
    const T = window.tunaDock;
    const g = T.game;
    const R = window.__r;
    const p = g.player;
    g.ui.headless = true;
    T.start();
    T.jump(3);
    g.unlock('kingdom', false);
    g.simulate(0.5);
    // 다리: 얼음길 배율과 곱하지 않는다. 금빛이 되는 순간(1.5초)도 다리 위에서 본다
    T.teleport(K.x1 - 0.6, (K.z0 + K.z1) / 2);
    R.push(g, -1, 0);
    R.run(g, 0.6);
    p.rideT = 1.45;
    R.run(g, 0.4);
    const out = { bridge: R.now(g), cheer: p.avatar.cheerHold > 0 };
    // 잇달아 금빛이 되어도 팔은 가끔만 든다
    p.rideT = 1.45;
    p.avatar.cheerHold = 0;
    R.run(g, 0.2);
    out.again = p.avatar.cheerHold > 0;
    // 아무 스틱: 씨앗 난수로 방향·세기·떼기를 바꾸며 몸만 움직인다
    let s = 9;
    const rnd = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const f = { rides: 0, off: 0, nan: 0, jump: 0, loose: 0 };
    for (let run = 0; run < 1000; run++) {
      // 몸과 썰매가 다 땅 위인 자리에서 시작한다
      let x;
      let z;
      do {
        const [x0, x1, z0, z1] = g.walkRects[Math.floor(rnd() * g.walkRects.length)];
        x = x0 + rnd() * (x1 - x0);
        z = z0 + rnd() * (z1 - z0);
        T.teleport(x, z);
      } while (!g.walkable(x, z, 0.4) || !g.walkable(p.sledPos.x, p.sledPos.z, 0.4));
      let a = rnd() * 6.28;
      let hold = 0;
      let mag = 1;
      let was = false;
      for (let i = 0; i < 240; i++) {
        hold -= 1 / 60;
        if (hold <= 0) {
          hold = 0.1 + rnd() * 1.6;
          a += (rnd() - 0.5) * (rnd() < 0.3 ? 6.28 : 2);
          mag = rnd() < 0.15 ? 0 : 1;
        }
        const sx = p.sledPos.x;
        const sz = p.sledPos.z;
        p.update(1 / 60, 0, { x: Math.sin(a) * mag, y: Math.cos(a) * mag });
        if (p.rideOn && !was) f.rides++;
        was = p.rideOn;
        if (![p.x, p.z, p.sledPos.x, p.sledPos.z, p.rideK, p.ridePose].every(Number.isFinite)) f.nan++;
        if (p.ridePose === 0) continue;
        if (!g.walkable(p.sledPos.x, p.sledPos.z, 0.05)) f.off++;
        f.jump = Math.max(f.jump, Math.hypot(p.sledPos.x - sx, p.sledPos.z - sz));
        if (p.ridePose === 1) f.loose = Math.max(f.loose, Math.hypot(p.x - p.sledPos.x, p.z - p.sledPos.z));
      }
    }
    out.fuzz = f;
    return out;
  }, KINGDOM.bridge);
  const top = ECON.playerSpeed * ECON.bootsMult;
  check('P2-3: 다리 위 빠르기는 얼음길 배율 하나뿐이다(×1.6, 썰매 배율과 곱하지 않는다)', b.bridge.on && b.bridge.k > 1.2 && near(b.bridge.speed, top * ECON.kingdom.bridgeSpeed, 0.05) && b.bridge.mult === ECON.bootsMult, JSON.stringify(b.bridge));
  check('P2-3: 1.5초를 타면 두 팔을 번쩍 들고, 곧바로 또 들지는 않는다', b.cheer && !b.again, JSON.stringify([b.cheer, b.again]));
  check('P2-4: 아무 스틱 1000판: 썰매는 걷는 땅 위, 발밑에서 떨어지지 않고, 타고 내리는 동안 한 프레임에 0.6m 넘게 튀지 않는다', b.fuzz.rides > 200 && b.fuzz.nan === 0 && b.fuzz.off === 0 && b.fuzz.loose < 1 && b.fuzz.jump < 0.6, JSON.stringify(b.fuzz));
  check('P2: 콘솔 에러 없음', B.errors.length + N.errors.length === 0, [...B.errors, ...N.errors].slice(0, 3).join(' | '));
  await B.ctx.close();
}
