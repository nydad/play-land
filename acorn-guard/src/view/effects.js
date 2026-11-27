import * as THREE from 'three';
import { Layers, place, pose, between } from './instances.js';
import { FEEL, HIT_PARTICLES, PARTICLE_PROFILE } from './feel.js';

const TAU = Math.PI * 2,
  rand = Math.random;
function starGeometry(n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < 2 * n; i++) {
    const a = Math.PI * 0.5 + (i * Math.PI) / n,
      r = i % 2 ? 0.45 : 1;
    if (i === 0) s.moveTo(r * Math.cos(a), r * Math.sin(a));
    else s.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { bevelEnabled: false, depth: 0.19 });
}
function noteGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-0.9, -0.38, -1.05, 0.4, -0.2, 0.42);
  shape.lineTo(-0.2, 1.48);
  shape.lineTo(0.71, 1.12);
  shape.lineTo(0.67, 0.8);
  shape.lineTo(0, 1.06);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}
function decalMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aMark;varying vec3 mark;varying vec3 tint;varying vec2 v;
      void main(){v=uv*2.-1.;mark=aMark;tint=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;varying vec3 mark,tint;
      void main(){float r=length(v),aa=max(.008,fwidth(r));float alpha=1.-smoothstep(1.-aa,1.,r);
      if(mark.x>0.)alpha*=smoothstep(mark.x-aa,mark.x+aa,r);else alpha*=1.-smoothstep(.28,1.,r);
      float angle=fract(atan(v.x,-v.y)/6.2831853+1.);
      if(angle>mark.y)discard;
      gl_FragColor=vec4(tint,alpha*mark.z);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}
export class Effects {
  constructor(scene, assets, camera, feel) {
    this.camera = camera;
    this.feel = feel;
    this.layers = new Layers(scene);
    const l = this.layers,
      own = (r) => l.own(r);
    const clay = own(new THREE.MeshStandardMaterial({ roughness: 0.85 }));
    const bright = own(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const lit = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }));
    const fog = own(new THREE.IcosahedronGeometry(1, 0)),
      star = own(starGeometry()),
      chip = own(new THREE.TetrahedronGeometry(1));
    const box = own(new THREE.BoxGeometry(1, 1, 1)),
      drop = own(new THREE.SphereGeometry(1, 7, 4));
    const leaf = own(new THREE.OctahedronGeometry(1).scale(1, 0.2, 0.53));
    const pieces = {
      dust: [fog, clay],
      smoke: [fog, clay],
      star: [star, bright],
      chip: [chip, clay],
      leaf: [leaf, clay],
      plank: [box, clay],
      drop: [drop, bright],
      confetti: [box, bright],
      snow: [drop, bright],
      note: [own(noteGeometry()), bright],
      coin: [assets.geometry('makeProjectileGeometry', 'goldCoin'), lit],
    };
    this.pieces = {};
    for (const [kind, [g, m]] of Object.entries(pieces)) this.pieces[kind] = l.layer(kind, g, m, 32);
    this.ringLayer = l.layer(
      'marks',
      own(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)),
      own(decalMaterial()),
      128,
      [['aMark', 3]],
    );
    this.ringLayer.mesh.renderOrder = 2;
    const gl = document.createElement('canvas');
    gl.width = gl.height = 64;
    const ctx = gl.getContext('2d'),
      gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.18, '#ffffffe8');
    gradient.addColorStop(0.5, '#ffffff65');
    gradient.addColorStop(1, '#ffffff00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    const sprite = own(
      new THREE.MeshBasicMaterial({
        map: own(new THREE.CanvasTexture(gl)),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.glows = l.layer('glow', own(new THREE.PlaneGeometry(2, 2)), sprite);
    this.glows.mesh.renderOrder = 4;
    const badge = document.createElement('canvas');
    badge.width = badge.height = 96;
    const pen = badge.getContext('2d');
    pen.shadowColor = '#51dcff';
    pen.shadowBlur = 9;
    pen.lineWidth = 4;
    pen.strokeStyle = '#12509a';
    pen.fillStyle = '#42cfff';
    pen.beginPath();
    pen.moveTo(48, 88);
    pen.bezierCurveTo(41, 76, 18, 56, 18, 39);
    pen.arc(48, 39, 30, Math.PI, 0);
    pen.bezierCurveTo(78, 56, 55, 76, 48, 88);
    pen.fill();
    pen.stroke();
    pen.shadowBlur = 0;
    pen.fillStyle = '#fff9df';
    pen.beginPath();
    pen.arc(48, 38, 12, 0, TAU);
    pen.fill();
    const badgeMap = own(new THREE.CanvasTexture(badge));
    badgeMap.colorSpace = THREE.SRGBColorSpace;
    this.pin = new THREE.Sprite(own(new THREE.SpriteMaterial({
      map: badgeMap, sizeAttenuation: false, depthTest: false, depthWrite: false,
    })));
    this.pin.center.set(0.5, 0);
    this.pin.renderOrder = 9;
    this.toCamera = new THREE.Vector3();
    this.pin.visible = false;
    scene.add(this.pin);
    const shaft = own(new THREE.CylinderGeometry(0.62, 1, 1, 7, 1, true));
    this.beams = l.layer('beam', shaft, bright, 128);
    this.halos = l.layer('beamHalo', shaft, own(new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.32,
    })), 64);
    this.flights = l.layer('flyingCoin', assets.geometry('makeProjectileGeometry', 'acornCoin'), lit);
    this.particles = [];
    this.free = [];
    this.marks = [];
    this.bolts = [];
    this.zips = [];
    this.frame = 0;
    this.time = 0;
    this.firework = 0;
  }
  reset() {
    this.pin.visible = false;
    this.free.push(...this.particles);
    this.particles.length = this.marks.length = this.bolts.length = this.zips.length = 0;
    this.layers.clear();
    this.frame = 0;
    this.time = 0;
    this.firework = 0;
    this.finale = false;
    this.snowCarry = 0;
  }
  locateHero(position, overview) {
    this.pin.visible = true;
    // In close view only a nearer opaque surface (a canopy or tower roof) reveals the marker.
    this.pin.material.depthTest = !overview;
    this.pin.material.depthFunc = THREE.GreaterDepth;
    this.pin.position.copy(position);
    this.pin.position.y += overview ? 0.4 : 0.96;
    this.pin.center.y = overview ? 0 : 0.5;
    if (!overview) {
      // Test at chest height, just in front of the squirrel's own fur. A roof
      // can hide the entire body even while the air above its head is clear.
      this.toCamera.subVectors(this.camera.position, this.pin.position).normalize();
      this.pin.position.addScaledVector(this.toCamera, 0.92);
    }
    this.pin.scale.setScalar((overview ? 32 : 22) * 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / window.innerHeight);
  }
  particle(kind, x, y, z, vx, vy, vz, tint, size, life, g) {
    if (this.particles.length >= FEEL.maxParticles) return;
    const p = this.free.pop() || {};
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.tint = tint;
    p.size = size;
    p.life = life;
    p.age = 0;
    p.g = g;
    p.spin = rand() * TAU;
    this.particles.push(p);
  }
  burst(kind, x, y, z, count, tint, speed = 1) {
    const [size, life, g] = PARTICLE_PROFILE[kind];
    for (let i = 0; i < count; i++) {
      const a = rand() * TAU,
        r = (0.25 + rand() * 0.77) * speed;
      this.particle(
        kind,
        x,
        y,
        z,
        Math.cos(a) * r,
        (0.4 + rand() * 1.25) * speed,
        Math.sin(a) * r,
        tint,
        size * (0.65 + rand() * 0.8),
        life * (0.75 + rand() * 0.55),
        g,
      );
    }
  }
  mark(x, y, z, r, tint, alpha = 0.7, inner = 0.9, fraction = 1) {
    if (r <= 0 || alpha <= 0 || fraction <= 0) return;
    const i = this.ringLayer.add(place(x, y, z, r, 1, r), tint);
    this.ringLayer.mesh.geometry.attributes.aMark.setXYZ(i, inner, Math.min(1, fraction), alpha);
  }
  ring(x, z, r, tint, life = 0.4, inner = 0.87, y = 0.067) {
    this.marks.push({ x, y, z, r, tint, life, age: 0, inner, type: 'ring' });
  }
  glow(x, y, z, r, tint) {
    if (this.feel.flash <= 0) return;
    pose.position.set(x, y, z);
    pose.scale.setScalar(r * this.feel.flash);
    pose.quaternion.copy(this.camera.quaternion);
    pose.updateMatrix();
    this.glows.add(pose.matrix, tint);
  }
  beam(ax, ay, az, bx, by, bz, r, tint) {
    this.beams.add(between(ax, ay, az, bx, by, bz, r), tint);
  }
  lightBeam(ax, ay, az, bx, by, bz, r, tint) {
    this.halos.add(between(ax, ay, az, bx, by, bz, r * 1.95), tint);
    this.beam(ax, ay, az, bx, by, bz, r * 0.75, 0xfff8e7);
  }
  zip(x, y, z, targetX, targetY, targetZ, delay = 0, target = null) {
    this.zips.push({ x, y, z, targetX, targetY, targetZ, delay, age: 0, target });
  }
  chain(points, kind, muzzle) {
    const color = kind === 'storm' ? 0xc69aff : 0x94dbff;
    for (let i = 1; i < points.length; i++) {
      const [bx, by, bz] = points[i];
      let [ax, ay, az] = points[i - 1];
      if (i === 1 && muzzle) { ax = muzzle.x; ay = muzzle.y; az = muzzle.z; }
      const steps = Math.max(3, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) * 2));
      let x = ax,
        y = ay,
        z = az;
      for (let j = 1; j <= steps; j++) {
        const u = j / steps,
          m = j === steps ? 0 : 0.28;
        const xx = ax + (bx - ax) * u + (rand() - 0.5) * m,
          yy = ay + (by - ay) * u + (rand() - 0.5) * m,
          zz = az + (bz - az) * u + (rand() - 0.5) * m;
        this.bolts.push({ x, y, z, xx, yy, zz, r: 0.087, age: 0, color });
        if (j === Math.floor(steps * 0.6))
          this.bolts.push({
            x,
            y,
            z,
            xx: xx + (rand() - 0.5) * 0.8,
            yy: yy + 0.28,
            zz: zz + (rand() - 0.5) * 0.9,
            r: 0.044,
            age: 0,
            color,
          });
        x = xx;
        y = yy;
        z = zz;
      }
    }
  }
  shot(e, source) {
    const water = e.kind === 'jet',
      color = water ? 0x89e6ff : e.family === 'shroom' ? 0xc092ff : 0xffdc85;
    const { x, y, z } = source ?? e;
    this.marks.push({
      type: 'flash',
      x,
      y,
      z,
      r: e.family === 'cannon' ? 0.68 : 0.32,
      tint: color,
      age: 0,
      life: FEEL.muzzleTime,
    });
    this.burst(water ? 'drop' : 'smoke', x, y, z, e.family === 'cannon' ? 4 : 1, water ? color : 0xe2c8a4, 0.65);
  }
  hit(e, y) {
    const [kind, color] = HIT_PARTICLES[e.dtype] ?? HIT_PARTICLES.phys;
    this.burst(kind, e.x, y, e.z, e.crit || e.big ? 5 : 2, color, e.big ? 2.4 : 1.3);
    if (e.dtype === 'phys' && e.crit) this.burst('star', e.x, y, e.z, 2, 0xffe277, 2);
  }
  explode(e) {
    const { x, z, r, power } = e;
    this.ring(x, z, r * 1.2, 0xffd583, FEEL.blastRingTime, 0.83);
    this.marks.push({
      type: 'flash',
      x,
      y: 0.52,
      z,
      r: r * (0.72 + power * 0.45),
      tint: 0xffdf8c,
      age: 0,
      life: FEEL.blastFlashTime,
    });
    this.marks.push({
      type: 'scorch',
      x,
      y: 0.022,
      z,
      r: r * 0.76,
      tint: 0x70412d,
      age: 0,
      life: FEEL.scorchTime,
    });
    this.burst('chip', x, 0.35, z, 5 + Math.round(power * 8), 0xa16b42, r * 1.6);
    this.burst('smoke', x, 0.22, z, 3 + Math.round(power * 4), 0xdabf9a, r * 0.65);
    this.feel.bump(FEEL.explosion * (FEEL.explosionBase + FEEL.explosionPower * power));
  }
  poof(x, y, z, big) {
    this.burst('smoke', x, y + 0.16, z, big ? 13 : 4, 0xe9d8bf, big ? 2.5 : 1.2);
    this.burst(
      'star',
      x,
      y + 0.32,
      z,
      FEEL.starsMin + Math.floor(rand() * (FEEL.starsMax - FEEL.starsMin + 1)),
      0xffd356,
      big ? 3 : 1.7,
    );
  }
  build(x, z, level) {
    this.ring(x, z, 1.62, 0xffe4a7, 0.44);
    this.burst('dust', x, 0.08, z, 12, 0xd8b789, 2.3);
    for (const color of [0xfb7453, 0xffdc65, 0x6fcfd0]) this.burst('confetti', x, 1.25, z, 4, color, 2.6);
    if (level >= 4) {
      this.marks.push({ type: 'pillar', x, y: 0, z, r: 1.02, tint: 0xffda72, age: 0, life: 0.7 });
      this.burst('smoke', x, 1, z, 10, 0xffe8bc, 1.65);
    }
  }
  weather(s, dt, focus) {
    if (s.chapter === 5 || s.mode === 'endless') {
      this.snowCarry = (this.snowCarry || 0) + dt * 15;
      while (this.snowCarry >= 1) {
        this.snowCarry--;
        this.particle(
          'snow',
          focus.x + (rand() - 0.5) * 25,
          3 + rand() * 5,
          focus.z + (rand() - 0.5) * 23,
          0.16,
          -0.8 - rand() * 0.7,
          0.08,
          0xfff4f1,
          0.035 + rand() * 0.026,
          4 + rand(),
          0,
        );
      }
    }
    if (this.finale) {
      this.firework -= dt;
      if (this.firework <= 0) {
        this.firework = 0.53 + rand() * 0.45;
        const x = s.barn.x + (rand() - 0.5) * 10,
          z = s.barn.z + (rand() - 0.5) * 7,
          y = 4 + rand() * 3;
        const tint = [0xff795e, 0xffdf71, 0x8ddbed, 0xf7a1c9][this.frame % 4];
        for (let i = 0; i < 32; i++) {
          const a = (TAU * i) / 32,
            b = (rand() - 0.5) * 2,
            r = 3.6 * Math.sqrt(1 - b * b);
          this.particle('star', x, y, z, Math.cos(a) * r, 3.6 * b, Math.sin(a) * r, tint, 0.11, 0.72, 2.8);
        }
        this.burst('confetti', x, y, z, 14, tint, 2.8);
      }
    }
  }
  update(dt, s, focus) {
    this.frame++;
    this.time += dt;
    this.weather(s, dt, focus);
    let n = 0;
    for (const p of this.particles) {
      p.age += dt;
      if (p.age >= p.life) {
        this.free.push(p);
        continue;
      }
      this.particles[n++] = p;
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.y += p.vy * dt;
      const k = p.age / p.life,
        smoke = p.kind === 'smoke' || p.kind === 'dust';
      const size = p.size * (smoke ? 0.62 + k : 1) * Math.min(1, (1 - k) * 3.4);
      const flat = p.kind === 'confetti' || p.kind === 'plank';
      this.pieces[p.kind].add(
        place(
          p.x,
          Math.max(0.035, p.y),
          p.z,
          size,
          flat ? size * 0.22 : size,
          flat ? size * 0.48 : size,
          p.spin + p.age * 3,
          p.spin + p.age * 5,
          p.spin + p.age * 2,
        ),
        p.tint,
      );
    }
    this.particles.length = n;
    n = 0;
    for (const m of this.marks) {
      const k = m.age / m.life;
      m.age += dt;
      if (k >= 1) continue;
      this.marks[n++] = m;
      if (m.type === 'flash') this.glow(m.x, m.y, m.z, m.r * (1 - k), m.tint);
      else if (m.type === 'scorch') this.mark(m.x, m.y, m.z, m.r, m.tint, 0.49 * (1 - k), 0);
      else if (m.type === 'pillar') {
        this.beam(m.x, 0.1, m.z, m.x, 4.8 * (1 - k) + 0.2, m.z, 0.2 * m.r * (1 - k), m.tint);
        this.glow(m.x, 1.9, m.z, m.r * (1 - k), m.tint);
      } else this.mark(m.x, m.y, m.z, m.r * (0.14 + 0.86 * (1 - (1 - k) ** 2)), m.tint, (1 - k) * 0.8, m.inner);
    }
    this.marks.length = n;
    n = 0;
    for (const b of this.bolts) {
      if (b.age >= FEEL.chainTime) continue;
      this.bolts[n++] = b;
      this.lightBeam(b.x, b.y, b.z, b.xx, b.yy, b.zz, b.r * (1 - b.age / FEEL.chainTime), b.color);
      b.age += dt;
    }
    this.bolts.length = n;
    n = 0;
    for (const f of this.zips) {
      const k = Math.max(0, (f.age - f.delay) / 0.33);
      f.age += dt;
      if (k >= 1) continue;
      this.zips[n++] = f;
      if (f.age < f.delay) continue;
      const xx = f.target?.x ?? f.targetX,
        zz = f.target?.z ?? f.targetZ;
      this.flights.add(
        place(
          f.x + (xx - f.x) * k,
          f.y + (f.targetY - f.y) * k + 2.8 * k * (1 - k),
          f.z + (zz - f.z) * k,
          1.3,
          1.3,
          1.3,
          k * 6,
        ),
      );
    }
    this.zips.length = n;
    this.layers.flush();
  }
  dispose() {
    this.pin.removeFromParent();
    this.layers.dispose();
  }
}
