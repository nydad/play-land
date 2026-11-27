// 바다를 헤엄치는 참치 떼. 작살·로봇팔이 한 마리를 "불러서" 잡는다.
import { makeTuna } from './art/tunaProxy.js';
import { FISH_ZONES, ECON, ICEBERGS, ISLAND_SHIFT, landSdf, islandOn } from './config.js';

const SWIM_Y = 0.04;
const SWIM_SCALE = 0.6; // 물속에서 보이는 크기(잡히면 제 크기로 커진다)

function angleDiff(a, b) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

function inZones(x, z, pad = 0) {
  return FISH_ZONES.some((r) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad);
}

export class FishSchool {
  constructor(game) {
    this.game = game;
    this.fish = [];
    this.target = ECON.fishCount;
    this.respawns = [];
    for (let i = 0; i < this.target; i++) this.spawn(false);
  }

  randomPoint() {
    for (let i = 0; i < 40; i++) {
      const r = FISH_ZONES[Math.random() < 0.62 ? 0 : 1];
      const x = r.x0 + Math.random() * (r.x1 - r.x0);
      const z = r.z0 + Math.random() * (r.z1 - r.z0);
      if (landSdf(x, z) > 2.4) return [x, z];
    }
    return [-8, -16];
  }

  // 참치는 북쪽 먼바다나 서쪽 구역 서쪽 끝에서 들어온다. 3단계 섬이 솟으면 서쪽 자리는 섬 동쪽 해안 앞바다로 옮긴다.
  edgePoint() {
    if (Math.random() < 0.6) return [-22 + Math.random() * 30, -25];
    return [ISLAND_SHIFT.edgeX[islandOn() ? 1 : 0], -8 + Math.random() * 12];
  }

  // 3단계 섬이 솟았다(game.applyUnlock 'kingdom', 섬을 켠 뒤): 섬 자리·섬 해안 가까이·새 구역 밖에서 헤엄치던 참치는
  // 땅을 뚫고 헤엄치지 않게 바다 끝에서 다시 들어온다
  islandRaised() {
    for (const f of this.fish) {
      if (f.state !== 'swim' && f.state !== 'jump') {
        // 불려 오는 참치는 그대로 캠프로 오되, 섬이 솟는 자리에 있었다면 솟는 땅을 뚫고 오지 않게 섬 동쪽 앞바다로 옮긴다
        if (f.x < FISH_ZONES[ISLAND_SHIFT.zone].x0) {
          f.x = ISLAND_SHIFT.edgeX[1];
          f.mesh.position.x = f.x;
        }
        continue;
      }
      const nearIsland = f.x < FISH_ZONES[ISLAND_SHIFT.zone].x0 + 1.5 && landSdf(f.x, f.z) < 2.4;
      if (inZones(f.x, f.z, 1.5) && !nearIsland) continue;
      const [x, z] = this.edgePoint();
      f.x = x;
      f.z = z;
      f.state = 'swim';
      f.jump = 0;
      f.pitch = 0;
      f.y = SWIM_Y;
      f.heading = Math.atan2(-14 - z, -6 - x);
      f.mesh.position.set(x, SWIM_Y, z);
    }
  }

  spawn(fromEdge = true) {
    const gold = Math.random() < ECON.goldChance;
    const mesh = makeTuna(1.12 + Math.random() * 0.14, gold);
    const [x, z] = fromEdge ? this.edgePoint() : this.randomPoint();
    const f = {
      mesh,
      gold,
      x,
      z,
      y: SWIM_Y,
      heading: Math.random() * Math.PI * 2,
      speed: 1.1 + Math.random() * 0.8,
      turn: 0,
      ph: Math.random() * 10,
      state: 'swim',
      tx: 0,
      tz: 0,
      jump: 0,
      pitch: 0,
      ripT: Math.random() * 2,
      sparkT: 0,
      wait: 0,
    };
    if (fromEdge) {
      // 바깥에서 부두 쪽으로 헤엄쳐 들어온다
      f.heading = Math.atan2(-14 - z, -6 - x);
    }
    mesh.position.set(x, SWIM_Y, z);
    this.game.scene.add(mesh);
    this.fish.push(f);
    if (gold && this.game.started) this.game.onGoldSpawn(f);
    return f;
  }

  setCount(n) {
    while (this.target < n) {
      this.target++;
      this.spawn(true);
    }
  }

  // (px, pz) 근처로 한 마리 부르기
  reserve(px, pz) {
    let best = null;
    let bd = Infinity;
    for (const f of this.fish) {
      if (f.state !== 'swim') continue;
      let d = (f.x - px) ** 2 + (f.z - pz) ** 2;
      if (f.gold) d *= 0.35; // 황금 참치가 근처에 있으면 우선
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    if (!best) return null;
    best.state = 'come';
    best.tx = px;
    best.tz = pz;
    best.wait = 0;
    return best;
  }

  release(f) {
    if (f && f.state === 'come') f.state = 'swim';
  }

  arrived(f) {
    return (f.x - f.tx) ** 2 + (f.z - f.tz) ** 2 < 0.6;
  }

  take(f) {
    const i = this.fish.indexOf(f);
    if (i >= 0) this.fish.splice(i, 1);
    f.state = 'held';
    this.respawns.push(1.2 + Math.random() * 1.2);
    // 만화처럼 쑥 커지며 끌려 나온다
    const m0 = f.mesh;
    const s0 = m0.scale.x;
    const s1 = m0.userData.scale;
    this.game.tweens.animate(0.4, (k) => m0.scale.setScalar(s0 + (s1 - s0) * k));
    f.mesh.userData.pose.rotation.set(0, 0, 0);
    return f.mesh;
  }

  // live: 게임이 굴러가는 중인가. 멈춘 동안(메뉴·카드·계획 화면)에는 새 참치도 안 나오고 부른 참치도 다가오지 않는다
  // (그러지 않으면 재개할 때마다 그만큼 앞서 간다).
  update(dt, t, live = true) {
    for (let i = this.respawns.length - 1; i >= 0 && live; i--) {
      this.respawns[i] -= dt;
      if (this.respawns[i] <= 0) {
        this.respawns.splice(i, 1);
        this.spawn(true);
      }
    }
    const g = this.game;
    for (const f of this.fish) {
      if (f.state === 'swim') this.swim(f, dt, t);
      else if (f.state === 'come') this.come(f, live ? dt : 0, t);
      else if (f.state === 'jump') this.jumpUpdate(f, dt);
      const m = f.mesh;
      m.scale.setScalar(m.userData.scale * SWIM_SCALE);
      m.position.set(f.x, f.y, f.z);
      m.rotation.set(0, -f.heading, f.pitch);
      const freq = 5 + f.speed * 3.2;
      m.userData.tail.rotation.y = Math.sin(t * freq + f.ph) * 0.45;
      m.userData.pose.rotation.y = Math.sin(t * freq + f.ph - 1.3) * 0.07;
      if (f.state !== 'jump') {
        f.ripT -= dt;
        if (f.ripT <= 0) {
          f.ripT = 1.3 + Math.random() * 1.6;
          g.ripples.spawn(f.x + Math.cos(f.heading) * 0.6, f.z + Math.sin(f.heading) * 0.6, 0.9, 1.1);
        }
      }
      if (f.gold) {
        f.sparkT -= dt;
        if (f.sparkT <= 0) {
          f.sparkT = 0.09;
          g.particles.emit(m.position, { count: 1, colors: ['#fff6c9', '#ffd04a', '#ffffff'], speed: 0.6, up: 1.6, gravity: -0.6, size: 0.09, life: 0.8, spread: 3 });
        }
      }
    }
  }

  steerAway(f, dt) {
    const px = f.x + Math.cos(f.heading) * 3.2;
    const pz = f.z + Math.sin(f.heading) * 3.2;
    // 얼음 덩어리도 땅처럼 피한다
    for (const [ix, iz, is] of ICEBERGS) {
      const rr = 2.6 * is + 1.4;
      if ((px - ix) ** 2 + (pz - iz) ** 2 < rr * rr) {
        const away = Math.atan2(f.z - iz, f.x - ix);
        f.heading += angleDiff(f.heading, away) * Math.min(1, dt * 3.2);
        return true;
      }
    }
    const near = landSdf(px, pz) < 2.3;
    const out = !inZones(px, pz, 1.5);
    if (!near && !out) return false;
    let desired;
    if (near) {
      const e = 0.5;
      const gx = landSdf(px + e, pz) - landSdf(px - e, pz);
      const gz = landSdf(px, pz + e) - landSdf(px, pz - e);
      desired = Math.atan2(gz, gx);
    } else {
      desired = Math.atan2(-14 - f.z, -8 - f.x);
    }
    f.heading += angleDiff(f.heading, desired) * Math.min(1, dt * 2.6);
    return true;
  }

  swim(f, dt, t) {
    f.turn += (Math.random() - 0.5) * dt * 2.4;
    f.turn = Math.max(-0.8, Math.min(0.8, f.turn * 0.985));
    if (!this.steerAway(f, dt)) f.heading += f.turn * dt;
    f.x += Math.cos(f.heading) * f.speed * dt;
    f.z += Math.sin(f.heading) * f.speed * dt;
    f.y = SWIM_Y + Math.sin(t * 0.8 + f.ph) * 0.06;
    f.pitch *= 0.9;
    if (Math.random() < dt * 0.014 && landSdf(f.x, f.z) > 3) {
      f.state = 'jump';
      f.jump = 0;
      this.game.splash(f.x, f.z, 0.7);
    }
  }

  come(f, dt, t) {
    const dx = f.tx - f.x;
    const dz = f.tz - f.z;
    const d = Math.hypot(dx, dz);
    f.wait += dt;
    if (d > 0.5) {
      const desired = Math.atan2(dz, dx);
      f.heading += angleDiff(f.heading, desired) * Math.min(1, dt * 5);
      const sp = Math.min(4.6, 1.5 + d * 1.4);
      f.x += Math.cos(f.heading) * sp * dt;
      f.z += Math.sin(f.heading) * sp * dt;
      f.speed = sp;
    } else {
      // 도착해서 제자리에서 맴돈다
      f.heading += dt * 1.6;
      f.x += (f.tx - f.x) * Math.min(1, dt * 3);
      f.z += (f.tz - f.z) * Math.min(1, dt * 3);
      f.speed = 1.6;
    }
    f.y = SWIM_Y + Math.sin(t * 2 + f.ph) * 0.05;
  }

  jumpUpdate(f, dt) {
    f.jump += dt / 1.15;
    const k = Math.min(1, f.jump);
    f.y = SWIM_Y + Math.sin(k * Math.PI) * 1.7;
    f.pitch = Math.cos(k * Math.PI) * 0.85;
    f.x += Math.cos(f.heading) * 3.4 * dt;
    f.z += Math.sin(f.heading) * 3.4 * dt;
    if (k >= 1) {
      f.state = 'swim';
      f.pitch = 0;
      this.game.splash(f.x, f.z, 0.9);
    }
  }
}
