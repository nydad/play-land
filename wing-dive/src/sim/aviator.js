// The glider rig is authored prone, right = +X, up = +Y, nose = -Z.
// Local yaw carries the entire harness; the pendulum and canopy tilt
// independently. No scene traversals or mesh edits are needed in flight.
import * as T from 'three';
import { Pilot } from '../flight/pilot.js';
import { vertex, tailor } from './aviator-skin.js';
import { Parachute } from './aviator-canopy.js';
import { solve, eyeAt } from './aviator-pose.js';

export class Aviator {
  constructor(kitIndex = 0, lean = false) {
    this.group = new T.Group();
    this.group.name = 'BASE pilot';
    this.pilot = new Pilot(kitIndex, lean);
    this.group.add(this.pilot.group);
    this.eye = new T.Vector3();
    this.pose = {};
    this.ranges = tailor(this.pilot.mesh.geometry);
    this.pilot.mesh.geometry = this.ranges.geometry;
    this.pilot.material.vertexShader = vertex;
    const u = this.pilot.uniforms;
    u.stance = { value: new T.Vector4() };
    u.stepCycle = { value: new T.Vector4() };
    u.helmet = { value: new T.Vector4() };
    u.reach = { value: new T.Vector2() };
    this.canopy = new Parachute(u, lean);
    this.group.add(this.canopy.group);
  }
  light(sun, sky) {
    this.pilot.light(sun, sky);
  }
  eyeAt(flight, timeSeconds = flight.time || 0, out = new T.Vector3()) {
    const p = solve(flight, timeSeconds, this.pose);
    return eyeAt(flight, p, out);
  }
  update(flight, firstPerson = false, timeSeconds = flight.time || 0, windMotion = true, aspect = 1.6) {
    const t = windMotion ? timeSeconds : 0;
    const p = solve(flight, t, this.pose);
    const pilot = this.pilot,
      g = pilot.group;
    this.group.position.set(flight.x, flight.y, flight.z);
    this.group.rotation.y = -p.yaw;
    g.position.set(0, p.y - flight.y, 0);
    g.rotation.set(p.pitch, 0, -p.bank, 'YXZ');
    eyeAt(flight, p, this.eye);
    pilot.update(flight, t, windMotion);
    const u = pilot.uniforms;
    u.stance.value.set(p.up, p.grip, p.seat, p.lean);
    u.stepCycle.value.set(p.lift, p.sink, p.crash, p.shake);
    const { geometry, arms, suit, full } = this.ranges;
    geometry.setDrawRange(0, firstPerson ? (p.up === 0 ? arms : suit) : full);
    u.helmet.value.set(firstPerson ? 1 : 0, p.pressure, aspect, t);
    u.reach.value.set(firstPerson ? p.sweep : 0, p.extract);
    this.canopy.update(flight, p, t);
    return this.eye;
  }
  dispose() {
    if (!this.pilot) return;
    this.ranges.geometry.dispose();
    this.ranges = null;
    this.pilot.dispose();
    this.canopy.dispose();
    this.group.clear();
    this.pilot = null;
  }
}
