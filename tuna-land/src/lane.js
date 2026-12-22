import * as THREE from 'three';
import { makeRail } from './art/shared.js';
import { quiet } from './fx.js';

const GAP = 0.55;
const _p = new THREE.Vector3();

export class Lane {
  constructor(game, { path, h, posts, supports, speed, every, max, loop = false }, animate) {
    this.game = game;
    this.md = quiet(() => makeRail(path, h, posts, { supports, shadow: !supports }));
    this.speed = speed;
    this.every = every;
    this.max = max;
    this.loop = loop;
    this.t = 0.5;
    this.items = [];
    game.scene.add(this.md.root);
    if (animate) game.riseIn(this.md.root, 0.8);
  }

  canLoad(max = this.max) {
    if (this.items.length >= max) return false;
    return this.items.every(({ s }) => s >= GAP && (!this.loop || s <= this.md.len - GAP));
  }

  load(m, flight = null) {
    const g = this.game;
    g.scene.attach(m);
    m.quaternion.identity();
    m.scale.setScalar(1);
    g.pools.showOnLane(m);
    this.md.at(0, _p);
    const item = { m, s: 0, fly: !!flight };
    this.items.push(item);
    if (flight) g.tweens.fly(m, _p, { ...flight, onDone: () => (item.fly = false) });
    else m.position.copy(_p);
  }

  feed(dt, stack, room, keep = 0, every = this.every, max = this.max, flightTime = 0.3) {
    this.t -= dt;
    if (this.t > 0 || !stack || !this.canLoad(max)) return;
    this.t = every;
    if (stack.count > keep && room > this.items.length) this.load(stack.take(), { dur: flightTime, arc: 0.55 });
  }

  update(dt, unload) {
    const len = this.md.len;
    let ahead = len + GAP;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.fly) {
        ahead = it.s;
        continue;
      }
      const prev = it.s;
      const next = prev + this.speed * dt;
      it.s = this.loop ? next % len : Math.max(prev, Math.min(next, ahead - GAP));
      this.md.at(it.s, it.m.position);
      if ((this.loop || it.s >= len - 0.01) && unload(it.m, prev, next)) {
        this.remove(i--);
        continue;
      }
      ahead = it.s;
    }
  }

  remove(i) {
    const [{ m }] = this.items.splice(i, 1);
    this.game.pools.hideOnLane(m);
    return m;
  }

  take(kind) {
    const i = this.items.findIndex(({ m }) => m.userData.kind === kind);
    if (i < 0) return null;
    const m = this.remove(i);
    this.game.tweens.cancel(m);
    return m;
  }

  count(kind) {
    return this.items.filter(({ m }) => m.userData.kind === kind).length;
  }

  goldFlags() {
    return this.items.map(({ m }) => (m.userData.gold ? 1 : 0));
  }
}
