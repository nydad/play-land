// 6.0.0 호박 멘 개미 떼 on the field (ANIMALS.md section 1, 모습). First body: the ball where the sim has it, turning as it rolls, its words.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { BALL } from '../../data/v6/wild/ball.js';

const m = new Matrix4(), turn = new Quaternion(), one = new Quaternion(), axis = new Vector3(), at = new Vector3(), size = new Vector3();
export const BALL_POSES = { carry(e, p, t, k) { p.y += 0.05 * Math.abs(Math.sin(t * 9 + e.id)) * k; p.sy *= 0.92; } };
export class BallFx {
  constructor(kit) { this.kit = kit; this.seen = new Map(); }
  reset() { this.seen.clear(); }
  event(e) {
    const T = BALL.text, K = this.kit;
    if (e.type === 'ballDrop') { K.say('ball', T.drop, e.x, 2.6, e.z, { size: 34 }); K.feel.bump(0.35); K.fx.ring(e.x, e.z, 2.2, 0xffe2a8, 0.35); }
    else if (e.type === 'ballKick') { K.say('ball', e.great ? T.great : T.kick, e.x, 2.8, e.z, { size: e.great ? 46 : 36, color: '#ffe066' }); K.feel.bump(e.great ? 0.7 : 0.4); }
    else if (e.type === 'ballBurst') { K.say('ball', T.burst, e.x, 2, e.z, { size: 40 }); K.feel.bump(0.6); K.fx.ring(e.x, e.z, 3, 0xffb84a, 0.4); }
    else if (e.type === 'ballRam') { K.say('ball', T.ram, e.x, 3, e.z, { size: 30, color: '#ff8a5c', life: 1.6 }); K.feel.bump(0.8); }
  }
  update(rows, s, dt) {
    const K = this.kit;
    for (const b of rows) {
      let g = this.seen.get(b.id);
      if (!g) this.seen.set(b.id, g = { spin: new Quaternion(), rolled: b.rolled, y: b.r });
      // (Carried it rides on their heads and sways; on the ground it lies and turns by what it has rolled.)
      const up = b.state === 'carried' || b.state === 'wobble', want = b.r + (up ? 0.42 : 0);
      g.y += (want - g.y) * Math.min(1, dt * 14);
      if (b.rolled !== g.rolled) {
        axis.set(Math.cos(b.yaw), 0, -Math.sin(b.yaw));
        g.spin.premultiply(turn.setFromAxisAngle(axis, (b.rolled - g.rolled) / b.r * Math.sign(b.v || 1)));
        g.rolled = b.rolled;
      }
      const sway = b.state === 'wobble' ? 0.14 * Math.sin(K.clock * 26) : up ? 0.05 * Math.sin(K.clock * 5) : 0.03 * b.lift * Math.sin(K.clock * 30);
      one.setFromAxisAngle(axis.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)), sway).multiply(g.spin);
      const ground = K.ground(b.x, b.z);
      K.matrix('ball_' + b.skin, m.compose(at.set(b.x, ground + g.y, b.z), one, size.setScalar(b.r)));
      K.fx.mark(b.x, ground + 0.04, b.z, b.r * 1.1, 0x33213c, 0.4, 0);
      if (b.state === 'lying') K.numbers.tag(BALL.text.hint, b.x, ground + b.r * 2 + 0.7, b.z, 20, '#fff6cf', 0.9);
      if (b.state === 'wobble') K.fx.mark(b.x, ground + 0.06, b.z, b.r * 1.7, 0xffe066, 0.8, 0.84);
    }
  }
}
