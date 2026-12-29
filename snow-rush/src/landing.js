import * as T from 'three';
import { grid, mesh, plain, sheet } from './gfx.js';
import { predictLanding } from './flight.js';
import { clamp, smooth } from './course.js';

// A small decal draped over the predicted contact patch, never a HUD
// crosshair. It can disappear behind the eave when choosing the low road.
function marker(roof) {
  return sheet(256, 256, (g) => {
    const core = roof ? '#ffe242' : '#56ffff';
    const hot = roof ? '#ff9300' : '#0089df';
    const shadow = roof ? '#7e3307' : '#05235b';
    g.translate(128, 128);
    const glow = g.createRadialGradient(0, 0, 34, 0, 0, 104);
    glow.addColorStop(0, hot + '17');
    glow.addColorStop(0.47, hot + '86');
    glow.addColorStop(1, hot + '00');
    g.fillStyle = glow;
    g.fillRect(-104, -104, 208, 208);
    g.beginPath();
    g.arc(0, 0, 66, 0, Math.PI * 2);
    for (const [weight, colour] of [
      [19, shadow],
      [12, hot],
      [7, core],
      [3, '#ffffff'],
    ]) {
      g.strokeStyle = colour;
      g.lineWidth = weight;
      g.stroke();
    }
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(side * 82, 0);
      g.lineTo(side * 105, -30);
      g.lineTo(side * 123, -30);
      g.lineTo(side * 100, 0);
      g.lineTo(side * 123, 30);
      g.lineTo(side * 105, 30);
      g.closePath();
      g.strokeStyle = shadow;
      g.lineWidth = 8;
      g.lineJoin = 'round';
      g.stroke();
      g.fillStyle = core;
      g.fill();
    }
  });
}

const ACROSS = 10,
  ALONG = 8;
export class Landing {
  constructor(scene) {
    this.prediction = {};
    // Both texture maps are collected by sceneTextures when prewarming
    // the course. Only the active one is drawn during a jump.
    const geo = grid(ACROSS, ALONG, () => [0, 0, 0]);
    this.positions = geo.attributes.position.setUsage(T.DynamicDrawUsage);
    this.signs = [false, true].map((roof) => {
      const mat = plain(0xffffff, { map: marker(roof), transparent: true, depthWrite: false });
      const m = mesh(scene, geo, mat);
      m.renderOrder = 2;
      m.frustumCulled = false;
      return m;
    });
  }
  update(race) {
    const p = race.me,
      c = race.course;
    this.signs[0].visible = this.signs[1].visible = false;
    if (race.done || !p.air || p.hang < 0.36) return;
    const aim = predictLanding(c, p, this.prediction);
    if (!aim || aim.t < 0.06 || aim.s >= c.length || aim.s - p.s < 4) return;
    const high = aim.deck > 0.5;
    const sign = this.signs[+high];
    sign.visible = true;
    sign.material.opacity = 0.96 * smooth((aim.t - 0.06) / 0.16) * smooth(p.air / 0.11);
    // Aim at the real lip. Clamp extents to this plane so there is no
    // stretched marker projected across a wall or across the street gap.
    const radius = 2.24 + Math.min(1.65, (aim.s - p.s) * 0.024);
    const roof = c.roof(aim.s),
      pos = this.positions;
    const left = roof ? (high ? roof.lo : aim.x >= roof.hi ? roof.hi : -Infinity) : -Infinity;
    const right = roof ? (high ? roof.hi : aim.x <= roof.lo ? roof.lo : Infinity) : Infinity;
    for (let j = 0, k = 0; j <= ALONG; j++) {
      let s = aim.s + ((j * 2) / ALONG - 1) * radius * 1.58;
      if (high) s = clamp(s, roof.a + 0.001, roof.b - 0.001);
      const center = c.center(s);
      const extent = c.width(s) - 0.05;
      for (let i = 0; i <= ACROSS; i++) {
        const x = clamp(aim.x + ((i * 2) / ACROSS - 1) * radius, Math.max(-extent, left), Math.min(extent, right));
        const y = c.y(s, x) + (high ? c.deck(s, x) : 0);
        pos.setXYZ(k++, center + x, y + 0.143 + Math.min(c.ramp(s, x), aim.onRamp + 0.4), -s);
      }
    }
    pos.needsUpdate = true;
  }
}
