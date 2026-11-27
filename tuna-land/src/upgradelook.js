// 1~3단계 강화에 털장화·속도 띠·양념 단지·강철 작살 날·쾌속 썰매 날과 깃발을 더한다.
// game.on('unlock', (id, animate) => …)으로 해금을 듣는다. 불러올 때는 animate=false로 온다.
// 같은 씨앗의 1~3단계 판이 그대로이게 장식은 quiet(fx.js) 안에서 지어 난수 차례를 지킨다.
//  - 털장화(boots): 플레이어 묶음 기하에 털장화를 더한다(걷는 다리 자세는 몸과 같은 셰이더가 주고, 그리기 수는 그대로)
//  - 속도 띠는 레이저·로봇팔·그물 윈치가 빨라질 때마다 색이 한 칸씩 오른다.
//    (노랑 → 주황 → 진홍: 빨라질수록 따뜻한 색, art/upgradelook.js SPEED_BAND). 레이저: 레이저 강화·기계 터보·플라즈마, 로봇팔: 기계 터보·쌍집게, 그물: 기계 터보·황금 그물.
//    기계 터보를 산 기계는 일하는 동안 작은 김. 뒤에 지은 기계는 그 기계의 해금 때 지금 단계의 띠를 붙인다
//  - 양념 비법(recipe): 그릴 서쪽 면 굴뚝 곁에 양념 단지(그림만: 막는 자리는 더하지 않는다), 구이·덮밥 그림에 진한 양념 줄
//  - 강철 작살(harpoon2): 거치대 작살 셋과 던지는 작살의 촉이 은빛 강철 날로
//  - 쾌속 썰매(dogsled): 썰매에 붉은 날과 작은 깃발(썰매를 새로 지으면 새 썰매에 다시 붙인다)
// 산 순간(animate)이면 작게 튀어나오고 반짝인다. 불러온 판은 그냥 서 있다
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CAMERA, DECK_Y } from './config.js';
import { ARM } from './art/machines.js';
import { Puffs, ease, quiet } from './fx.js';
import { mat } from './models.js';
import { merge } from './art/geo.js';
import { BOOT, furBootParts, turboParts, speedBandMat, SPEED_BAND, makeSpiceJar, SPICE_AT, steelHead, makeSledTrim } from './art/upgradelook.js';
import { PART } from './art/survivor.js';
import { styleDish } from './art/dishes.js';

const _v = new THREE.Vector3();
// 산 순간의 반짝임 색
const SPARK = {
  boots: ['#fff6e0', '#ffd27a', '#ffffff'],
  turbo: ['#ff8a1c', '#ffd2a0', '#ffffff'],
  recipe: ['#c8392c', '#ffb066', '#fff1d6'],
  harpoon2: ['#ffffff', '#dfe8f2', '#a9c2dc'],
  dogsled: ['#d8392b', '#ffd261', '#ffffff'],
};
// 터보 김 한 덩이와 기계마다 내뿜는 간격(초, 일하는 동안만). 색은 Color로 들고 있다(덩이마다 글자 색을 다시 읽지 않게)
const STEAM = { count: 1, size: 0.1, life: 0.9, up: 1.1, spread: 0.1, color: new THREE.Color('#f4f5f7') };
const STEAM_EVERY = { laser: 0.34, arm: 0.42, net: 0.36 };
// 기계마다 속도 해금을 산 수로 띠 단계를 정한다. 레이저 강화는 flags.fast, 기계 터보는 flags.turbo로 읽어 불러온 판에도 적용한다.
const SPEED_OF = {
  laser: (g) => (g.flags.fast ? 1 : 0) + (g.flags.turbo ? 1 : 0) + (g.unlocked.has('plasma') ? 1 : 0),
  arm: (g) => (g.flags.turbo ? 1 : 0) + (g.unlocked.has('twin') ? 1 : 0),
  net: (g) => (g.flags.turbo ? 1 : 0) + (g.unlocked.has('goldnet') ? 1 : 0),
};
const SPEED_IDS = new Set(['laserA', 'turbo', 'plasma', 'twin', 'goldnet']);
const speedTier = (g, kind) => SPEED_OF[kind](g);
// 원래 작살 촉 재질(models.js makeHarpoon). 작살 모양은 harpoon.js의 거치대 셋과 던지는 작살만 쓴다: 이 재질로 거치대를 찾는다
const TIP = ['#c9d3dc', { metalness: 0.7, roughness: 0.25 }];

export function initUpgradeLook(game) {
  const p = new Polish(game);
  // 보이는 성장 지문(showoff.js looks)이 띠 단계를 읽는다
  game.upgradeLook = p;
  // 그림이 무슨 일로 실패해도 해금(불러오기 포함)은 그대로 이어 간다: game.emit이 듣는 쪽의 예외를 받아 적는다
  game.on('unlock', (id, animate) => quiet(() => p.unlock(id, animate)));
}

// 뿌리(root)의 자리·y축 회전으로 로컬 점(lx, ly, lz)을 월드로(뿌리가 튀어나오는 중이어도 크기와 상관없이)
function local(root, lx, ly, lz) {
  const a = root.rotation.y;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new THREE.Vector3(root.position.x + lx * c + lz * s, root.position.y + ly, root.position.z - lx * s + lz * c);
}

class Polish {
  constructor(game) {
    this.game = game;
    this.boots = false;
    this.jar = null;
    this.steel = false;
    // 속도 띠를 붙인 기계: { m, kind, at: [김 나오는 자리…], bands: [띠 메시…], tier, side, wait, every }(지은 차례)
    this.turbo = [];
    this.striped = new Map();
    // 터보 김(둥근 김 덩이 묶음 하나). 터보를 처음 세울 때 짓는다
    this.steam = null;
    this.steamAt = null;
    this.lastT = 0;
    // 김 한 덩이 내기(quiet에 넘기는 함수: 프레임마다 새 함수를 만들지 않게)
    this.puff = () => this.steam.emit(this.steamAt, STEAM);
  }

  unlock(id, animate) {
    const g = this.game;
    if (id === 'boots') this.addBoots(animate);
    else if (id === 'recipe') this.addJar(animate);
    // styleDish는 같은 종류 요리를 다 바꾼다
    if (id === 'recipe') {
      styleDish('gui', { sauce: true });
      styleDish('jeon', { sauce: true });
    }
    else if (id === 'harpoon2') this.addSteel(animate);
    // 속도 띠: 빨라지는 해금을 산 순간 그 기계들의 띠가 한 칸 오르고(새로 서거나 색이 바뀐다), 그 뒤 해금(로봇팔·그물·라인)마다
    // 새로 선 기계에도 지금 단계의 띠가 붙는다
    this.syncSpeed(animate && SPEED_IDS.has(id));
    if (g.unlocked.has('dogsled')) this.syncSled(animate && id === 'dogsled');
  }

  spark(x, y, z, colors, count = 26) {
    this.game.particles.emit(_v.set(x, y, z), { count, colors, speed: 2.1, up: 2.8, size: 0.07, life: 0.75 });
  }

  // ── 털장화: 플레이어 묶음(인스턴스 하나)의 기하를 털장화를 더한 것으로 바꾼다 ──
  addBoots(animate) {
    const pl = this.game.player;
    const batch = pl && pl.avatar && pl.avatar.batch;
    if (this.boots || !batch) return;
    this.boots = true;
    const old = batch.mesh.geometry;
    // 몸의 정점 속성만 떼어 털장화 조각과 합치고, 묶음의 인스턴스 속성(자세·옷 색)을 그대로 다시 단다
    const body = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv', 'color', 'part', 'slot']) body.setAttribute(k, old.attributes[k]);
    body.setIndex(old.index);
    // 몸 정점이 앞(0 ~ n0), 털장화가 그 뒤에 붙는다(merge는 넘긴 차례대로 잇는다)
    const n0 = old.attributes.position.count;
    const geo = merge([body, ...furBootParts()]);
    for (const [k, a] of Object.entries(batch.attrs)) {
      geo.setAttribute(k, a);
      old.deleteAttribute(k);
    }
    geo.computeBoundingSphere();
    batch.mesh.geometry = geo;
    if (batch.line) batch.line.geometry = geo;
    // 인스턴스 속성은 새 기하로 옮겼으니 옛 몸 기하의 버퍼만 놓는다
    old.dispose();
    if (animate) {
      this.popBoots(geo, n0);
      this.spark(pl.x, DECK_Y + 0.12, pl.z, SPARK.boots, 30);
    }
  }

  // 산 순간 털장화가 발(바닥의 발 가운데) 둘레로 부풀어 오른다: 털장화 정점만 0.5초 동안 다시 써서 올린다(장화는 묶음 기하 안이라
  // 메시 크기로는 못 키운다). 다리 부위(part)로 어느 발인지 가른다
  popBoots(geo, n0) {
    const pos = geo.attributes.position;
    const part = geo.attributes.part.array;
    const arr = pos.array;
    const n = pos.count - n0;
    const orig = arr.slice(n0 * 3);
    const set = (k) => {
      for (let i = 0; i < n; i++) {
        const o = i * 3;
        const px = part[n0 + i] === PART.legL ? BOOT.x : -BOOT.x;
        arr[(n0 + i) * 3] = px + (orig[o] - px) * k;
        arr[(n0 + i) * 3 + 1] = orig[o + 1] * k;
        arr[(n0 + i) * 3 + 2] = BOOT.z + (orig[o + 2] - BOOT.z) * k;
      }
      pos.clearUpdateRanges();
      pos.addUpdateRange(n0 * 3, n * 3);
      pos.needsUpdate = true;
    };
    set(0.4);
    this.game.tweens.animate(0.5, (e) => set(0.4 + 0.6 * e), { ease: ease.outBack, onDone: () => set(1) });
  }

  // ── 양념 비법: 그릴 곁 양념 단지 ──
  addJar(animate) {
    if (this.jar) return;
    const g = this.game;
    const jar = makeSpiceJar();
    jar.position.set(SPICE_AT[0], DECK_Y, SPICE_AT[1]);
    jar.rotation.y = CAMERA.yaw;
    // 막는 자리는 더하지 않는다: 걷기 지도가 그대로여야 같은 씨앗의 1·2단계 판이 같다(art/upgradelook.js SPICE_AT)
    g.scene.add(jar);
    this.jar = jar;
    if (animate) {
      g.popIn(jar, 0.6);
      this.spark(SPICE_AT[0], DECK_Y + 0.45, SPICE_AT[1], SPARK.recipe, 30);
    }
  }

  // ── 강철 작살: 원래 촉을 숨기고 은빛 날을 단다(던지는 작살 + 거치대 셋) ──
  addSteel(animate) {
    const g = this.game;
    const h = g.harpoon;
    if (this.steel || !h || !h.spear) return;
    this.steel = true;
    const S = steelHead(g.world && g.world.env);
    const tip = mat(...TIP);
    const hideTip = (hp) => {
      for (const c of hp.children) if (c.isMesh && c.material === tip) c.visible = false;
    };
    hideTip(h.spear);
    h.spear.add(new THREE.Mesh(S.geo, S.mat));
    // 거치대: 장면 바로 밑의 묶음 가운데 원래 촉을 단 작살을 품은 것(던지는 작살 말고)
    const holds = (o) => o !== h.spear && o.children.some((c) => c.isMesh && c.material === tip);
    const rack = g.scene.children.find((o) => !o.isMesh && o.children.some(holds));
    if (!rack) return;
    const parts = [];
    const mid = new THREE.Vector3();
    const spears = rack.children.filter(holds);
    for (const hp of spears) {
      hp.updateMatrix();
      parts.push(S.geo.clone().applyMatrix4(hp.matrix));
      mid.add(_v.set(S.center, 0, 0).applyMatrix4(hp.matrix));
      hideTip(hp);
    }
    mid.divideScalar(spears.length);
    // 셋을 한 메시로(가운데가 원점: 산 순간 제자리에서 튀어나온다)
    const geo = mergeGeometries(parts).translate(-mid.x, -mid.y, -mid.z);
    const heads = new THREE.Mesh(geo, S.mat);
    heads.position.copy(mid);
    rack.add(heads);
    if (animate) {
      g.popIn(heads, 0.5);
      this.spark(rack.position.x + mid.x, rack.position.y + mid.y, rack.position.z + mid.z, SPARK.harpoon2, 28);
    }
  }

  // ── 속도 띠: 기계마다 빨라진 단계(speedTier)만큼의 색. pop: 빨라지는 해금을 산 순간(띠가 펼쳐지며 나타나거나 새 색으로 한 번 부푼다) ──
  syncSpeed(pop) {
    const g = this.game;
    const T = turboParts();
    let n = 0;
    const grow = (m, fresh) => {
      if (fresh) m.scale.set(1, 0.01, 1);
      g.tweens.animate(
        0.5,
        (e, k) => {
          const w = 1 + (fresh ? 0.3 : 0.45) * (1 - k) * (fresh ? 1 : Math.sin(k * Math.PI));
          m.scale.set(w, fresh ? Math.max(0.01, e) : w, w);
        },
        { delay: n * 0.08, ease: fresh ? ease.outBack : ease.linear, onDone: () => m.scale.set(1, 1, 1) },
      );
    };
    const band = (parent, geo, y, mat) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.y = y;
      // 기계 겉면처럼 그림자는 받고, 작은 부품이라 드리우지는 않는다
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const sync = (m, kind, tier, build, at) => {
      let d = this.striped.get(m);
      if (tier <= 0) return;
      const mat = speedBandMat(tier);
      const fresh = !d;
      if (fresh) {
        d = { m, kind, at, bands: build(mat), tier, side: 0, wait: 0.1, every: STEAM_EVERY[kind] };
        this.striped.set(m, d);
        this.turbo.push(d);
      } else if (d.tier !== tier) {
        for (const b of d.bands) b.material = mat;
        d.tier = tier;
      } else return;
      if (!pop) return;
      for (const b of d.bands) grow(b, fresh);
      const c = SPEED_BAND[Math.min(SPEED_BAND.length, tier) - 1];
      this.spark(at[0].x, at[0].y - 0.3, at[0].z, [c.color, '#ffffff', c.spark], 14);
      n++;
    };
    for (const l of g.lines) {
      const m = l && l.laser;
      if (!m) continue;
      // 김은 두 기둥 머리 위에서 번갈아
      sync(m, 'laser', speedTier(g, 'laser'), (mat) => [band(m.root, T.laser, T.at.laser, mat)], [local(m.root, -1.05, 2.42, 0), local(m.root, 1.05, 2.42, 0)]);
    }
    for (const m of g.arms) {
      // 어깨 관절은 기둥 축 위에 있어 팔이 돌아도 제자리다: 그 위로 김
      sync(m, 'arm', speedTier(g, 'arm'), (mat) => [band(m.m.shoulder, T.upper, T.at.upper, mat), band(m.m.elbow, T.fore, T.at.fore, mat)], [new THREE.Vector3(m.x, DECK_Y + ARM.base + 0.34, m.z)]);
    }
    for (const m of g.nets) {
      // 밧줄 드럼 위로 김
      sync(m, 'net', speedTier(g, 'net'), (mat) => [band(m.root, T.net, T.at.net, mat)], [local(m.root, 1.12, 1.32, 0)]);
    }
    if (g.flags.turbo && this.turbo.length && !this.steam) {
      this.steam = new Puffs(g.scene, 40);
      this.lastT = g.t;
      // 매 프레임 김: 끝나지 않는 트윈 하나(game.update 끝의 tweens.update 안에서 돈다: 판 갱신 차례는 그대로).
      // 김이 무슨 일로 실패해도 판은 돌게 game.guard 안에서
      const tick = () => this.tick();
      g.tweens.animate(Infinity, () => g.guard('upgradelook 김', tick));
    }
  }

  // 기계마다 지금 띠 단계(검사·보이는 성장 지문이 읽는다): [{ kind, tier, color }]
  bandLook() {
    return this.turbo.map((d) => ({ kind: d.kind, tier: d.tier, color: `#${d.bands[0].material.color.getHexString()}` }));
  }

  // 기계가 지금 일하나(김을 낼 때)
  working(d) {
    const m = d.m;
    if (d.kind === 'laser') return (m.state === 'drop' || m.state === 'cut') && !m.heap.full;
    if (d.kind === 'arm') return m.state !== 'rest';
    // 그물: 던지기·쏟기·돌아오기는 늘 돌고, 퍼 담기·끌어올리기는 발판을 밟았거나 혼자 돌 때만
    if (m.state === 'idle') return false;
    return m.state === 'out' || m.state === 'dump' || m.state === 'back' || m.auto || !!m.tideRun || m.pressed;
  }

  tick() {
    const g = this.game;
    const dt = g.t - this.lastT;
    this.lastT = g.t;
    // 멈춘 동안(메뉴·카드)은 김도 멈춘다(판이 서 있다)
    if (!(dt > 0) || !g.started || g.paused) return;
    this.steam.update(dt);
    // 김은 기계 터보를 산 기계만(띠는 레이저 강화부터 붙지만 김은 터보 표시다)
    if (!g.flags.turbo) return;
    for (const d of this.turbo) {
      if (!this.working(d)) {
        d.wait = Math.min(d.wait, 0.1);
        continue;
      }
      d.wait -= dt;
      if (d.wait > 0) continue;
      d.wait = d.every;
      d.side = (d.side + 1) % d.at.length;
      this.steamAt = d.at[d.side];
      quiet(this.puff);
    }
  }

  // ── 쾌속 썰매: 지금 썰매에 붉은 날·깃발이 없으면 붙인다(썰매는 강화마다 새로 지어진다) ──
  syncSled(pop) {
    const pl = this.game.player;
    const s = pl && pl.sled;
    if (!s || s.userData.dogTrim) return;
    s.userData.dogTrim = true;
    s.add(makeSledTrim());
    // 썰매는 setSled가 이미 튀어나오게 한다: 반짝임만 더한다
    if (pop) this.spark(s.position.x, DECK_Y + 0.6, s.position.z, SPARK.dogsled, 30);
  }
}
