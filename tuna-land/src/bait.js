// 참치 어선 1호를 사면 작살 발판 곁에 밑밥 통이 선다. 스테이크를 넣어 다음 대왕 참치의 등급을 올린다.
import * as THREE from 'three';
import { DECK_Y, ECON, STAGES, finiteNum, inZone } from './config.js';
import { barrel } from './art/decor.js';
import { DECAL, FONT, canvasTexture, makeCanvas, roundRect } from './textures.js';

const B = ECON.ladder.bait;
// 작살 발판 남쪽, 참치 몰이배·금빛 작살대 패드의 오른쪽을 비운다.
const [X, Z] = [1.3, -5.5];
// 북쪽 끝은 1번 줄 더미에서 집는 칸(z -4.35부터) 앞에서 멈춘다: 더미에서 집으러 선 자리에서 스테이크가 통으로 빠지지 않게
const ZONE = { x0: X - 0.55, x1: X + 0.55, z0: Z + 0.46, z1: Z + 1.05 };
const STAND = { name: '밑밥 통', x: X, z: (ZONE.z0 + ZONE.z1) / 2, r: 0.4, ch: 'b' };
// 지나가기만 해서는 넣지 않는다: 칸에 가만히(STOP 이하) DWELL초 서 있어야 스테이크가 통으로 들어간다
const STOP = 0.15;
const DWELL = 0.3;

export function ladderStage(g) {
  for (let i = STAGES.length - 1; i >= 3; i--) if (g.unlocked.has(STAGES[i].door)) return STAGES[i].n;
  return 0;
}

export function pickTier(tiers, cost, n, stage) {
  for (let i = tiers.length - 1; i > 0; i--) {
    const t = tiers[i];
    if (stage >= t.stage && n >= t[cost]) return t;
  }
  return null;
}

export class BaitBarrel {
  constructor(game, animate) {
    this.game = game;
    this.n = 0;
    this.inT = 0;
    this.root = barrel();
    this.root.position.set(X, DECK_Y, Z);
    this.at = new THREE.Vector3(X, DECK_Y + 0.92, Z);
    const [c, ctx] = makeCanvas(256, 128);
    this.ctx = ctx;
    this.tex = canvasTexture(c);
    const gauge = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, toneMapped: false }));
    gauge.position.y = 1.3;
    gauge.scale.set(1.6, 0.8, 1);
    this.root.add(gauge);
    game.scene.add(this.root);
    game.obstacles.push({ x: X, z: Z, r: 0.36 });
    game.zoneDecal(ZONE, DECAL.in, animate);
    game.sinks.push({
      zone: ZONE,
      accepts: (kind) => kind === 'steak',
      canAccept: () => this.inT >= DWELL && this.canAccept(),
      push: (m) => this.storeIn(m),
      fullText: () => (this.canAccept() ? null : this.refund() > 0 ? '참치에 쓴 밑밥 자리를 비워 뒀어요' : '밑밥 통이 가득 찼어요'),
    });
    this.draw();
    if (animate) game.popIn(this.root);
  }

  navSpots() {
    return [STAND];
  }

  update(dt) {
    const p = this.game.player;
    this.inT = p.speed <= STOP && inZone(ZONE, p.x, p.z) ? this.inT + dt : 0;
    this.teach();
  }

  teach() {
    const g = this.game;
    if (!g.firsts.has('baitBarrel')) g.notifyOnce('baitBarrel', '밑밥 통이 생겼어요!', `작살 옆 통에 스테이크를 넣어요 · 밑밥 ${ECON.ladder.giant[1].bait}이면 황금 대왕 참치가 와요`, 'gold');
  }

  // 예고·맴돌기 중 저장하면 되돌릴 몫의 자리를 남겨 둔다.
  refund() {
    return this.game.giant?.baitRefund() || 0;
  }

  // 한 칸이라도 남으면 받는다(마지막 칸의 황금 스테이크는 한 칸만 채운다)
  canAccept() {
    return B.cap - this.n - this.refund() > 0;
  }

  storeIn(m) {
    const g = this.game;
    const n = Math.min(m.userData.gold ? B.gold : 1, B.cap - this.n - this.refund());
    this.n += n;
    g.stats.bait += n;
    this.draw();
    g.tweens.fly(m, this.at, { dur: 0.4, arc: 1.0, scaleTo: 0.3, onDone: (o) => g.pools.release(o) });
  }

  take(n) {
    this.n -= n;
    this.draw();
  }

  draw() {
    const c = this.ctx;
    c.clearRect(0, 0, 256, 128);
    c.fillStyle = '#243947';
    roundRect(c, 3, 10, 250, 108, 24);
    c.fill();
    c.fillStyle = '#fff2c3';
    c.font = `bold 32px ${FONT}`;
    c.textAlign = 'center';
    c.fillText(`밑밥 ${this.n}/${B.cap}`, 128, 46);
    c.fillStyle = '#546575';
    c.fillRect(22, 55, 212, 15);
    c.fillStyle = '#ffc94e';
    c.fillRect(22, 55, 212 * this.n / B.cap, 15);
    c.fillStyle = '#fff2c3';
    c.font = `25px ${FONT}`;
    c.fillText(`고래 미끼 ${this.game.whale?.lures || 0}/${ECON.ladder.lureCap}`, 128, 101);
    this.tex.needsUpdate = true;
  }

  serialize() {
    return this.n + this.refund();
  }

  restore(n) {
    this.n = Math.min(B.cap, Math.max(0, Math.floor(finiteNum(n) || 0)));
    this.draw();
  }
}
