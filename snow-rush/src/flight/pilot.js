// One rig, six liveries. Load KIT_FILES[kit] for the hangar (840 × 560,
// transparent) and PILOT_FILES[kit] for a software run (transparent atlas).
// No file downloads are needed by the Three.js model. It looks down local
// -Z, spans 2.05 m and banks with the caller's group transform.
import * as T from 'three';

import { buildPilot } from './pilot-rig.js';
import { cutVertex, cutFragment } from './pilot-satin.js';
import { SUITS, wristFlutter } from './pilot-canvas.js';
export { SUITS, KIT_FILES, PILOT_FILES, drawPilot, wingtip } from './pilot-canvas.js';

const shadows = [0xf6340d, 0x21b971, 0x1776d7, 0xec38ce, 0xa50752, 0x819cc3];
// Uniform values for this material are deliberately in display space, the
// same space as the baked down flight and hangar assets.
const rgb = (c) => new T.Color(c).convertLinearToSRGB();
const detailLevels = [{ users: 0 }, { users: 0 }];
export class Pilot {
  constructor(kit = 0, lean = false) {
    if (!SUITS[kit]) kit = 0;
    this.group = new T.Group();
    const palette = SUITS[kit];
    this.uniforms = {
      dye: { value: rgb(palette.color) },
      band: { value: rgb(palette.accent) },
      shadow: { value: rgb(shadows[kit]) },
      sky: { value: rgb(0x91caff) },
      sun: { value: new T.Vector3(-0.58, 0.68, -0.38).normalize() },
      livery: { value: kit },
      pose: { value: new T.Vector4() },
      flutter: { value: new T.Vector4() },
    };
    this.material = new T.ShaderMaterial({
      name: 'Pilot · Ripstop',
      side: T.DoubleSide,
      defines: lean ? { PILOT_LEAN: 1 } : {},
      uniforms: this.uniforms,
      vertexShader: cutVertex,
      fragmentShader: cutFragment,
      toneMapped: false,
    });
    const detail = (this.detail = detailLevels[lean ? 1 : 0]);
    if (!detail.users) detail.geometry = buildPilot(lean);
    detail.users++;
    this.mesh = new T.Mesh(detail.geometry, this.material);
    this.mesh.name = 'Wing · ' + palette.name;
    this.group.add(this.mesh);
  }
  light(sun, sky) {
    this.uniforms.sun.value.fromArray(sun).normalize();
    this.uniforms.sky.value.setHex(sky).convertLinearToSRGB();
  }
  update(me, time, motion = true) {
    const t = motion ? time : 0;
    const bank = Math.min(1, Math.max(-1, (me.bank || 0) * 1.3));
    const tuck = me.tuck || 0,
      flare = me.flare || 0;
    const speed = Math.min(1, (me.v || 0) / 88);
    const wind = motion ? (1 + speed + (me.boost > 0 ? 0.89 : 0)) * 0.006 : 0;
    this.uniforms.pose.value.set(bank, tuck, flare, me.boost > 0 ? 1 : 0);
    this.uniforms.flutter.value.set(
      wristFlutter(wind, -1, t),
      wristFlutter(wind, 1, t),
      wind * Math.sin(t * 10.3),
      0.016 * Math.sin(t * 3.83),
    );
  }
  dispose() {
    if (!this.mesh) return;
    this.group.remove(this.mesh);
    this.material.dispose();
    this.mesh = null;
    if (--this.detail.users === 0) {
      this.detail.geometry.dispose();
      this.detail.geometry = null;
    }
  }
}
