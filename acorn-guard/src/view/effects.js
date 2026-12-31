import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Layers, billboard, place, pose, between } from './instances.js';
import { FEEL, HIT_PARTICLES, PARTICLE_PROFILE } from './feel.js';
import { HERO } from '../data/constants.js';
import { emitSnow } from './weather.js';
import { deathOf } from './animal-fx.js';

const TAU = Math.PI * 2,
  rand = Math.random;
// What a shot throws at the muzzle by tower family: [particle kind, count, colour, speed].
const SHOT_BITS = {
  cannon: ['star', 3, 0xffa43a, 1.9], sling: ['star', 1, 0xffe9a0, 1.0], fountain: ['drop', 3, 0x9be8ff, 1.4],
  hive: ['star', 1, 0xffd34a, 0.9], shroom: ['drop', 2, 0xc9a0ff, 1.1], mirror: ['star', 1, 0xfff0a8, 1.1],
  // 3.4.0 a puff leaves a couple of loose seeds drifting from the globe.
  dandelion: ['feather', 2, 0xfffaf1, 0.6],
};
// 3.4.0 the scarecrow's rattle ring by kind (the pulse event's kind): straw yellow, the decoy's warmer gold, the chime's pale sky blue.
export const PULSE_TINT = { scarecrow: 0xf2c86a, decoy: 0xffb347, chime: 0xbfe8ff };
// 3.4.0 the gold dashed link from a tower a scarecrow spared to the scarecrow ('decoy' event): seconds it shows, dashes along it.
const WARD_LINK = { life: 0.4, dashes: 7, tint: 0xffd45a };
// 3.4.0 the seed puff's burst by kind: the seeds' tint, the flecks' (fluff's warm gold, seednet's amber), how many seeds fly out.
const PUFF_BURST = { puff: [0xfffaf1, 0, 10], fluff: [0xfff4d2, 0xffd35c, 12], seednet: [0xf6e3b5, 0xe9a23b, 10] };
const CONFETTI = [0xff795e, 0xffdf71, 0x8ddbed, 0xf7a1c9, 0xa6e06f, 0xffffff];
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
// Keep the original extruded rim, face and highlight in one colored instance.
function towerStarGeometry(star, coats) {
  const parts = coats.map(([size, tint, lift]) => {
    const geo = star.clone().scale(size, size, size);
    const count = geo.attributes.position.count, rgb = new THREE.Color(tint);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('starLift', new THREE.BufferAttribute(new Float32Array(count).fill(lift), 1));
    return geo;
  });
  return mergeGeometries(parts);
}
// A flame tongue (3.2.0, the ember patch and the bodies burning in it): a teardrop from a round foot to a point, standing on y = 0 (scale it
// to its width and height); the vertex colours go from deep orange at the foot to pale yellow at the tip, and the instance tint multiplies them.
function flameGeometry(seg = 8, rings = 6) {
  const stops = [[0, [0.9, 0.17, 0.02]], [0.45, [1, 0.46, 0.05]], [1, [1, 0.76, 0.22]]], position = [], color = [], index = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, r = Math.sin(Math.min(1, t * 2.4 + 0.08) * Math.PI * 0.5) * (1 - t) ** 0.85;
    const hi = t <= 0.45 ? 1 : 2, a = stops[hi - 1], b = stops[hi], k = (t - a[0]) / (b[0] - a[0]);
    for (let i = 0; i < seg; i++) {
      const angle = (i / seg) * TAU;
      // The tip leans to one side (the instance's yaw turns it), so a row of tongues is not a row of cones.
      position.push(Math.cos(angle) * r + 0.9 * t * t, t, Math.sin(angle) * r);
      color.push(a[1][0] + (b[1][0] - a[1][0]) * k, a[1][1] + (b[1][1] - a[1][1]) * k, a[1][2] + (b[1][2] - a[1][2]) * k);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg;
    index.push(a, b, a + seg, b, b + seg, a + seg);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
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
function mapleLeaf() {
  const outline = [[0,-1],[-.08,-.42],[-.67,-.35],[-.50,-.14],[-.93,.25],[-.56,.23],
    [-.62,.65],[-.27,.44],[0,1],[.26,.45],[.61,.67],[.55,.24],[.94,.28],[.5,-.13],
    [.67,-.35],[.08,-.42],[.07,-1]];
  const geo = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x,y]) => new THREE.Vector2(x,y))));
  const p = geo.attributes.position, colors = [];
  for (let i = 0; i < p.count; i++) {
    const light = p.getX(i) < 0 ? 0.84 : 1;
    colors.push(light, light * (0.87 + 0.12 * p.getY(i)), light);
    p.setZ(i, 0.16 * (1 - Math.abs(p.getX(i))));
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}
function smokeMaterial() {
  // Overlapping translucent lobes, lit at the top. A single camera-facing
  // quad has a soft silhouette even with the depth-based ink pass enabled.
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `attribute float aFade; varying float fade; varying vec2 p; varying vec3 tint;
      void main(){p=uv*2.-1.;fade=aFade;tint=instanceColor;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying float fade; varying vec2 p; varying vec3 tint;
      void main(){float d=min(length(p-vec2(-.32,-.05))-.54,length(p-vec2(.33,-.08))-.49);
      d=min(d,length(p-vec2(.04,.26))-.52);d=min(d,length(p-vec2(.02,-.25))-.47);
      float a=1.-smoothstep(-.23,.12,d);
      gl_FragColor=vec4(tint*(.77+.23*smoothstep(-.65,.35,p.y)),a*fade);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}
function decalMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aMark;varying vec3 mark;varying vec3 tint;varying vec2 v;
      void main(){v=uv*2.-1.;mark=aMark;tint=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;varying vec3 mark,tint;
      void main(){float r=length(v),aa=max(.008,fwidth(r));if(r>=1.)discard;
      if(mark.x<-1.5){
        // A honey pool (honey()): an uneven puddle with a dark lip, a thick amber body and a gleam on its upper-left shoulder. mark.y is its seed plus its
        // age, so the edge and the light creep.
        vec2 q=vec2(v.x,-v.y);float a=atan(q.y,q.x),t=mark.y,s=floor(t)*2.4+fract(t)*.5,edge=.85+.07*sin(3.*a+s)+.045*sin(5.*a-1.7*s)+.03*sin(9.*a+2.3*s),d=r/edge,w=max(.012,fwidth(d));
        if(d>=1.)discard;
        vec3 c=mix(vec3(.17,.05,.005),vec3(.40,.145,.012),smoothstep(1.,.62,d));
        c=mix(c,vec3(.56,.23,.022),smoothstep(.75,.1,length(q-vec2(.12,.16)))*.75);
        c*=mix(.42,1.,smoothstep(1.,.90,d));
        float turn=cos(a+2.25+.12*sin(s)),arc=smoothstep(.80,.97,turn)*smoothstep(.05,.0,abs(d-.76)-.035*turn);
        float arc2=smoothstep(.93,.99,cos(a+1.35))*smoothstep(.035,.0,abs(d-.8)-.01),low=smoothstep(.75,1.,cos(a-.9))*smoothstep(.07,.0,abs(d-.86));
        c+=vec3(1.,.80,.42)*(arc*.95+arc2*.7)+vec3(.75,.36,.06)*low*.45;
        c+=vec3(1.,.86,.55)*smoothstep(.055,.02,length(q-vec2(.2+.03*sin(s*2.),.05)))*.55;
        gl_FragColor=vec4(c,(1.-smoothstep(1.-w,1.,d))*mark.z);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        return;
      }
      float alpha=1.-smoothstep(1.-aa,1.,r);
      if(mark.x>.01)alpha*=smoothstep(mark.x-aa,mark.x+aa,r);
      // 5.0.0 a filled area (inner about 0.001) is a rim with a thin inside, so what stands in it still shows.
      else if(mark.x>0.)alpha*=.34+.5*r*r*r;else alpha*=1.-smoothstep(.28,1.,r);
      if(mark.y<1. && fract(atan(v.x,-v.y)/6.2831853+1.)>mark.y)discard;
      if(mark.y>1.5 && fract(atan(v.x,-v.y)/6.2831853*mark.y)>.55)discard;
      gl_FragColor=vec4(tint,alpha*mark.z);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}
export class Effects {
  constructor(scene, assets, cameraFollow, feel) {
    this.cameraFollow = cameraFollow;
    this.camera = cameraFollow.camera;
    this.feel = feel;
    this.layers = new Layers(scene);
    const l = this.layers,
      own = (r) => l.own(r);
    const clay = own(new THREE.MeshStandardMaterial({ roughness: 0.85 }));
    const bright = own(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const lit = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }));
    const star = own(starGeometry()),
      chip = own(new THREE.TetrahedronGeometry(1));
    const box = own(new THREE.BoxGeometry(1, 1, 1)),
      drop = own(new THREE.SphereGeometry(1, 7, 4));
    const leaf = own(mapleLeaf());
    const pieces = {
      star: [star, bright],
      chip: [chip, clay],
      leaf: [leaf, own(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))],
      plank: [box, clay],
      drop: [drop, bright],
      confetti: [box, bright],
      snow: [drop, bright],
      note: [own(noteGeometry()), bright],
      coin: [assets.geometry('makeProjectileGeometry', 'goldCoin'), lit],
      // 3.4.0 the straw a toppling scarecrow sheds (art/items.js 'straw'); its layer is drawn only while some is in the air.
      straw: [assets.geometry('makeProjectileGeometry', 'straw'), lit],
    };
    this.pieces = {};
    for (const [kind, [g, m]] of Object.entries(pieces)) this.pieces[kind] = l.layer(kind, g, m, 32);
    // 3.3.0 a feather is a thin flat plate like the confetti (the same layer, a white or a dark tint and a slower fall).
    this.pieces.feather = this.pieces.confetti;
    const coat = own(new THREE.MeshBasicMaterial({ vertexColors:true, side:THREE.DoubleSide }));
    coat.onBeforeCompile = shader => {
      // The accents sit a fixed world distance apart, including during a purchase pop.
      shader.vertexShader = 'attribute float starLift;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.z += starLift / length(instanceMatrix[2].xyz);');
    };
    this.bought = l.layer('boughtStars',own(towerStarGeometry(star,[[1,0x2a2768,0],[.8,0x7b6cf2,.04],[.3,0xf3f0ff,.06]])),coat,64);
    this.lucky = l.layer('luckyStars',own(towerStarGeometry(star,[[1,0x87541b,0],[.83,0xffdf57,.04]])),coat,32);
    this.clouds = l.layer('clouds', own(new THREE.PlaneGeometry(2,2)), own(smokeMaterial()), 128, [['aFade',1]]);
    this.clouds.mesh.renderOrder = 3;
    // 3.2.0: one instanced draw for every flame on the field (it is not drawn while there is none).
    this.flames = l.layer('flames', own(flameGeometry()), own(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), 64);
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
    const flare=own(new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p;void main(){
        float r=length(p), a=atan(p.y,p.x);
        float rays=pow(abs(cos(a*4.)),12.)*.23+pow(abs(sin(a*3.+.6)),18.)*.14;
        float core=1.-smoothstep(.10+rays,.29+rays,r);
        float halo=(1.-smoothstep(.02,.98,r));
        gl_FragColor=vec4(mix(vec3(1.9,.72,.12),vec3(2.8,2.5,1.45),core),core+.42*halo*halo);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }));
    this.flares=l.layer('impactFlare',own(new THREE.PlaneGeometry(2,2)),flare,32);
    this.flares.mesh.renderOrder=5;
    // 5.0.0: the pin of a v5 board is ivory on ink (`plainPin`), the old boards keep their blue one.
    const drawPin = (glow, line, body, heart) => {
    const badge = document.createElement('canvas');
    badge.width = badge.height = 96;
    const pen = badge.getContext('2d');
    pen.shadowColor = glow;
    pen.shadowBlur = 9;
    pen.lineWidth = 4;
    pen.strokeStyle = line;
    pen.fillStyle = body;
    pen.beginPath();
    pen.moveTo(48, 88);
    pen.bezierCurveTo(41, 76, 18, 56, 18, 39);
    pen.arc(48, 39, 30, Math.PI, 0);
    pen.bezierCurveTo(78, 56, 55, 76, 48, 88);
    pen.fill();
    pen.stroke();
    pen.shadowBlur = 0;
    pen.fillStyle = heart;
    pen.beginPath();
    pen.arc(48, 38, 12, 0, TAU);
    pen.fill();
    const badgeMap = own(new THREE.CanvasTexture(badge));
    badgeMap.colorSpace = THREE.SRGBColorSpace;
    return badgeMap;
    };
    const badgeMap = drawPin('#51dcff', '#12509a', '#42cfff', '#fff9df');
    this.plainPin = on => { this.pin.material.map = on ? this.pinIvory ??= drawPin('#00000000', '#2b211b', '#f4e8cd', '#5a4334') : badgeMap; };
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
    this.freeMarks = [];
    this.bolts = [];
    this.zips = [];
    this.links = [];
    this.frame = 0;
    this.time = 0;
    this.firework = 0;
    this.stride = 0;
    this.confetti = this.confettiTotal = this.confettiCarry = 0;
    this.acornPops = 0;
    this.markMatrix = new THREE.Matrix4();
    this.beginFrame(false);
  }
  beginFrame(economy, crowded = false) {
    this.economy = economy;
    this.crowded = crowded;
    this.liveLimit = crowded ? 180 : economy ? 600 : FEEL.maxParticles;
    this.remaining = Math.round((crowded ? 40 : economy ? 96 : 384) * this.feel.motion);
    this.lastHitBlast = null;
    this.acornPops = 0;
  }
  room(priority) {
    // Leave room for a critical hit or reward arriving after the horde's ordinary impacts.
    const reserve = priority ? 0 : 16;
    return Math.max(0, Math.min(this.liveLimit - this.particles.length, this.remaining) - reserve);
  }
  reset() {
    this.pin.visible = false;
    this.free.push(...this.particles);
    this.freeMarks.push(...this.marks);
    this.particles.length = this.marks.length = this.bolts.length = this.zips.length = this.links.length = 0;
    this.layers.clear();
    this.frame = 0;
    this.time = 0;
    this.firework = 0;
    this.finale = false;
    this.festivalAge = 0;
    this.snowCarry = 0;
    this.stride = 0;
    this.confetti = this.confettiTotal = this.confettiCarry = 0;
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
    this.pin.scale.setScalar((overview ? 32 : 22) * 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / this.cameraFollow.h);
  }
  particle(kind, x, y, z, vx, vy, vz, tint, size, life, g, priority = false) {
    if (!this.room(priority)) return;
    this.remaining--;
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
  burst(kind, x, y, z, count, tint, speed = 1, priority = false) {
    count = Math.min(count, this.room(priority));
    if (!count || (this.economy && !priority && !this.cameraFollow.project(x,y,z).onScreen)) return;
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
        g, priority,
      );
    }
  }
  mark(x, y, z, r, tint, alpha = 0.7, inner = 0.9, fraction = 1) {
    if (r <= 0 || alpha <= 0 || fraction <= 0) return;
    const i = this.ringLayer.add(this.markMatrix.makeScale(r, 1, r).setPosition(x, y, z), tint);
    this.ringLayer.mesh.geometry.attributes.aMark.setXYZ(i, inner, Math.min(1, fraction), alpha);
  }
  // A honey pool; `turn`: a whole seed and, as its fraction, how far its life has run.
  honey(x, y, z, r, turn, alpha) {
    if (r <= 0 || alpha <= 0) return;
    const i = this.ringLayer.add(this.markMatrix.makeScale(r, 1, r).setPosition(x, y, z), 0xffffff);
    this.ringLayer.mesh.geometry.attributes.aMark.setXYZ(i, -2, turn, alpha);
  }
  // 3.4.0 a dashed ring (the scarecrow's guard circle in the placement preview): `dashes` dashes round it, each a little over half its
  // share (the decal shader reads a fraction above 1.5 as a dash count; no new layer or draw).
  dashed(x, y, z, r, tint, alpha = 0.7, inner = 0.9, dashes = 24) {
    if (r <= 0 || alpha <= 0) return;
    const i = this.ringLayer.add(this.markMatrix.makeScale(r, 1, r).setPosition(x, y, z), tint);
    this.ringLayer.mesh.geometry.attributes.aMark.setXYZ(i, inner, Math.max(2, dashes), alpha);
  }
  // 3.4.0 홀씨 (owner: "초소 2종류 발굴해봐"): the puff bursts where it is, in the sky over a flock or low over the road: a white ring as wide
  // as the splash at the hit height, the seeds flying out to it in a starburst and drifting down, a soft glow. kind: puff / fluff / seednet;
  // fancy: a Lv5 솜털 폭죽, whose bursts throw a ribbon of firework sparkles as well. Particles go through the frame's budget like any.
  puffBurst(x, y, z, r, kind = 'puff', fancy = false) {
    const [tint, fleck, seeds] = PUFF_BURST[kind] ?? PUFF_BURST.puff;
    this.transient('wave', x, y, z, Math.max(0.6, r), tint, 0.34, 0.82);
    this.glow(x, y, z, 0.55 + 0.3 * r, 0xfff6dc, 0.7 * this.feel.flash);
    const count = Math.min(this.crowded ? 4 : this.economy ? 6 : seeds, this.room(false));
    const start = rand() * TAU, life = 0.7, speed = Math.max(0.6, r) / (life * 0.55);
    for (let i = 0; i < count; i++) {
      const a = start + i * TAU / count, v = speed * (0.8 + 0.3 * rand());
      this.particle('feather', x, y, z, Math.cos(a) * v, 0.4 + 0.5 * rand(), Math.sin(a) * v, tint, 0.1 + 0.05 * rand(), life * (0.8 + 0.4 * rand()), 0.9);
    }
    if (fleck && !this.crowded) this.burst('star', x, y, z, this.economy ? 2 : 4 + (rand() * 3 | 0), fleck, 1.3);
    if (fancy && !this.crowded) this.sparkles(x, y + 0.2, z, this.economy ? 5 : 10, 2.4, false, 0.3);
  }
  // 3.4.0 the scarecrow took a leader's stop for the tower at (ax, ay, az): a gold dashed line flashes from it to the scarecrow for WARD_LINK.life s.
  wardLink(ax, ay, az, bx, by, bz) {
    this.links.push({ ax, ay, az, bx, by, bz, age: 0 });
  }
  ring(x, z, r, tint, life = 0.4, inner = 0.87, y = 0.067) {
    this.transient('ring', x, y, z, r, tint, life, inner);
  }
  transient(type, x, y, z, r, tint, life, inner = 0) {
    const m = this.freeMarks.pop() ?? {};
    m.type = type; m.x = x; m.y = y; m.z = z;
    // 5.0.0: on a v5 board (`thin`) a ring that runs out is a line, a fifth of a metre at most, never a band.
    m.r = r; m.tint = tint; m.life = life; m.inner = this.thin && (type === 'ring' || type === 'wave') ? Math.max(inner, 1 - 0.2 / Math.max(0.6, r)) : inner; m.age = 0;
    this.marks.push(m);
  }
  // A flame tongue standing at (x, y, z): w wide, h tall, leaning rx / rz radians, its tip turned by yaw; tint multiplies its orange-to-yellow shading.
  flame(x, y, z, w, h, tint = 0xffffff, rx = 0, rz = 0, yaw = 0) {
    this.flames.add(place(x, y, z, w, h, w, yaw, rx, rz), tint);
  }
  cloud(x,y,z,size,tint,fade) {
    const i = this.clouds.add(billboard(this.camera,x,y,z,size),tint);
    this.clouds.mesh.geometry.attributes.aFade.setX(i,fade);
  }
  glow(x, y, z, r, tint, strength = this.feel.flash) {
    if (strength <= 0) return;
    this.glows.add(billboard(this.camera,x,y,z,r*strength),tint);
  }
  facingStar(x, y, z, size, tint) {
    this.pieces.star.add(billboard(this.camera,x,y,z,size),tint);
  }
  jackpot(e, ground) {
    const {x, z} = e;
    this.sparkles(x, ground + 0.72, z, e.tier === 'gold' ? 7 : 14, 2.4, false, 0, true);
    if (e.tier === 'gold') {
      this.particle('coin', x, ground + 0.4, z, 0, 3.5, 0, 0xffffff, 2.5, 0.65, 9, true);
      return;
    }
    const count = Math.min(FEEL.fountainCoins + (e.tier === 'mega' ? 7 : 0), this.room(true));
    const start = rand() * TAU;
    for (let i = 0; i < count; i++) {
      const a = start + i * 2.39996, speed = 1.1 + rand() * 2.6;
      const vy = 3.9 + rand() * 3;
      this.particle('coin', x, ground + 0.4, z, Math.cos(a) * speed, vy,
        Math.sin(a) * speed, 0xffffff, 1.35 + rand() * 0.75, vy / 6.5, 13, true);
    }
    this.ring(x, z, 2.3, 0xffce51, 0.48, 0.92, ground + 0.06);
  }
  runner(hero, ground, fever, dt) {
    if (!hero.moving || (!fever && hero.speed < HERO.speed * 0.94)) {
      this.stride = 0;
      return;
    }
    if (dt <= 0) return;
    this.stride -= dt;
    if (this.stride > 0) return;
    this.stride = FEEL.sprintInterval / this.feel.motion;
    const dx = Math.sin(hero.yaw), dz = Math.cos(hero.yaw);
    const side = rand() < 0.5 ? -0.34 : 0.34;
    const x = hero.x - dx * 0.39 + side * dz, z = hero.z - dz * 0.39 - side * dx;
    this.particle('dust', x, ground + 0.10, z, -dx, 0.36, -dz, 0xd5b885, 0.24, 0.32, -0.25);
    this.particle('streak', x, ground + 0.34 + rand() * 0.42, z, -dx * 3.2, 0, -dz * 3.2,
      fever ? 0xffc343 : 0xffedd2, fever ? 0.065 : 0.035, FEEL.trailLife, 0);
    if (fever) this.particle('star', x, ground + 0.68, z, -dx, 0.48, -dz, 0xffdf64, 0.14, 0.37, 1);
  }
  beam(ax, ay, az, bx, by, bz, r, tint) {
    this.beams.add(between(ax, ay, az, bx, by, bz, r), tint);
  }
  logBreak({x,z},y) {
    this.burst('plank',x,y+0.45,z,5,0x8a5c3c,2.1);
    this.burst('chip',x,y+0.45,z,9,0xc08a58,2.6);
    this.burst('dust',x,y+0.15,z,9,0xd2b48a,2);
    this.burst('leaf',x,y+0.5,z,4,0xe59232,2.4);
    this.ring(x,z,1.9,0xf2d9b1,0.36,0.84,y+0.07);
  }
  // 3.0.9: a soft pillar of light (the supply crate's beacon): three additive halos around a thin white core, no solid shaft.
  glowShaft(ax, ay, az, bx, by, bz, r, tint) {
    for (const k of [1.5, 2.6, 4]) this.halos.add(between(ax, ay, az, bx, by, bz, r * k), tint);
    this.beam(ax, ay, az, bx, by, bz, r * 0.38, 0xfffbe8);
  }
  lightBeam(ax, ay, az, bx, by, bz, r, tint) {
    this.halos.add(between(ax, ay, az, bx, by, bz, r * 1.95), tint);
    this.beam(ax, ay, az, bx, by, bz, r * 0.75, 0xfff8e7);
  }
  zip(x, y, z, targetX, targetY, targetZ, delay = 0, target = null) {
    this.zips.push({ x, y, z, targetX, targetY, targetZ, delay, age: 0, target });
  }
  chain(points, kind, muzzle, shock = false, awake = 0) {
    // 감전: a bolt that ran through wet bodies is whiter and thicker. 각성 (3.1.5): an awakened tower's bolt runs gold-white.
    const color = awake ? (awake > 1 ? 0xfff6c8 : 0xffe27a) : shock ? 0xd6f8ff : kind === 'storm' ? 0xc69aff : 0x94dbff;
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
        this.bolts.push({ x, y, z, xx, yy, zz, r: shock || awake ? 0.115 : 0.087, age: 0, color });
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
  shot(e, source, fever) {
    const water = e.kind === 'jet',
      color = fever ? 0xffc02b : water ? 0x89e6ff : e.family === 'shroom' ? 0xc092ff : 0xffdc85;
    const { x, y, z } = source ?? e;
    this.transient('flash', x, y, z, (e.family === 'cannon' ? 1.0 : 0.57) * (fever ? 1.4 : 1), color, FEEL.muzzleTime);
    if (fever) this.burst('star', x, y, z, 2, color, 1.45);
    this.burst(water ? 'drop' : 'smoke', x, y, z, e.family === 'cannon' ? 4 : 1, water ? color : 0xe2c8a4, 0.65);
    // 3.3.0 every shot leaves its family's own bits at the muzzle: the cannon's sparks, the fountain's spray, the shroom's spores...
    // (Not on the crowded rung, half of them on the phone's: a column of towers firing fills the particle budget quickly.)
    const bits = this.crowded ? null : SHOT_BITS[e.family];
    if (bits && this.room(false) > 8) this.burst(bits[0], x, y, z, this.economy ? (bits[1] + 1) >> 1 : bits[1], fever ? color : bits[2], bits[3]);
  }
  // 3.3.0 the hero's footstep: a puff of dust from the foot that just came down (they alternate), a flick of grass or, on snow, powder.
  footstep(x, z, yaw, ground, winter, side) {
    const sx = Math.sin(yaw), sz = Math.cos(yaw), px = x - 0.22 * sx + side * 0.13 * sz, pz = z - 0.22 * sz - side * 0.13 * sx;
    this.particle('dust', px, ground + 0.06, pz, -0.3 * sx, 0.3, -0.3 * sz, winter ? 0xf2f7ff : 0xc5a974, 0.15, 0.4, -0.4);
    if (this.economy && !winter) return;
    if (winter) this.particle('snow', px, ground + 0.08, pz, -0.7 * sx + side * 0.3 * sz, 1.0, -0.7 * sz - side * 0.3 * sx, 0xffffff, 0.06, 0.45, 5);
    else this.particle('chip', px, ground + 0.08, pz, -0.9 * sx + side * 0.4 * sz, 1.3, -0.9 * sz - side * 0.4 * sx, 0x8cb04a, 0.07, 0.36, 9);
  }
  hit(e, y, blast) {
    if (this.economy && blast && !e.crit) {
      if (this.lastHitBlast === blast) return;
      this.lastHitBlast = blast;
    }
    const [kind, color] = HIT_PARTICLES[e.dtype] ?? HIT_PARTICLES.phys;
    this.burst(kind, e.x, y, e.z, e.crit || e.big ? 5 : 2, color, e.big ? 2.4 : 1.3, e.crit);
    if (e.dtype === 'phys' && e.crit) this.burst('star', e.x, y, e.z, 2, 0xffe277, 2, true);
  }
  explode(e) {
    const { x, z, r, power } = e;
    const heavy = e.kind === 'mortar' || e.kind === 'ult';
    this.transient('wave',x,.084,z,r*(heavy?1.55:1.32),0xffdd99,FEEL.blastRingTime,.71);
    this.transient('impact', x, 1.0, z, r * (1.05 + power * 0.48), 0xffdf94, FEEL.blastFlashTime);
    this.transient('scorch', x, 0.022, z, r * 0.76, 0x70412d, FEEL.scorchTime);
    this.burst('leaf', x, 0.45, z, heavy ? 8 : 4, 0xf48c34, r * 1.8);
    if (heavy) this.burst('dust', x, 0.12, z, 10, 0xd9b482, r * 1.25);
    this.burst('chip', x, 0.35, z, 5 + Math.round(power * 8), 0xa16b42, r * 1.6);
    this.burst('smoke', x, 0.22, z, 3 + Math.round(power * 4), 0xdabf9a, r * 0.65);
    if (this.cameraFollow.project(x, 0.3, z).onScreen) this.feel.blast(e);
  }
  // 3.3.0: `type` is the species that fell. Its family (view/animal-fx.js) decides the pieces: a leaf puff for the forest animals, feathers for
  // the birds, a spray of shell bits for the beetles and snails. Two of the old gold sparkles stay so the pop still reads as a pop; a call
  // with no species (a crate's expiry) keeps the original poof.
  poof(x, y, z, big, type) {
    if (!type) {
      this.burst('smoke', x, y + 0.16, z, big ? 13 : 4, 0xe9d8bf, big ? 2.5 : 1.2);
      const count = big ? FEEL.starsMax : FEEL.starsMin + Math.floor(rand() * 5);
      this.sparkles(x, y + 0.36, z, count, big ? 3.8 : 2.3, true);
      return;
    }
    const f = deathOf(type);
    this.burst('smoke', x, y + 0.16, z, big ? 9 : 3, f.smoke, big ? 2.2 : 1.1);
    this.sparkles(x, y + 0.36, z, big ? 6 : 2, big ? 3.2 : 2.1, false);
    const count = Math.min(big ? f.big : f.bits, this.room(false));
    const [size, life, g] = PARTICLE_PROFILE[f.kind];
    const start = rand() * TAU;
    for (let i = 0; i < count; i++) {
      const a = start + i * 2.39996, r = (0.35 + rand() * 0.65) * f.speed;
      this.particle(f.kind, x + 0.1 * Math.cos(a), y + 0.34, z + 0.1 * Math.sin(a), Math.cos(a) * r, (1.1 + rand() * 1.5) * (f.kind === 'chip' ? 1.2 : 1),
        Math.sin(a) * r, f.tints[i % f.tints.length], size * (big ? 1.5 : 1) * (0.75 + rand() * 0.6), life * (0.8 + rand() * 0.5), g);
    }
  }
  // 3.3.0: the little acorn pop where a fallen animal's coins land: two brown bits, a gold glint and a tiny ring (at most a few a frame, and
  // only what the frame's particle room allows, so a swarm dying at once does not pile them on).
  acornPop(x, y, z) {
    if (this.acornPops >= (this.crowded ? 1 : this.economy ? 2 : 4) || this.room(false) < 4) return;
    this.acornPops++;
    this.burst('chip', x, y + 0.2, z, 2, 0xb97a45, 1.1);
    this.burst('star', x, y + 0.3, z, 1, 0xffd54a, 0.8);
    if (!this.economy) this.ring(x, z, 0.5, 0xffe08a, 0.22, 0.8, y + 0.06);
  }
  // Rings spreading where water lands (the fountain's splash): two or three, one inside the other, each a little later in dying.
  ripples(x, z, r, y = 0.07, rings = 3) {
    for (let i = 0; i < rings; i++) this.ring(x, z, r * (0.55 + 0.3 * i), 0xdff6ff, 0.32 + 0.12 * i, 0.9, y + 0.002 * i);
  }
  // 3.3.0: a stage-clear confetti shower: `seconds` of paper over the field, thinning toward the end.
  rainConfetti(seconds) {
    this.confetti = Math.max(this.confetti, seconds);
    this.confettiTotal = Math.max(this.confettiTotal, seconds);
  }
  sparkles(x, y, z, count, speed, leaves = false, radius = 0, priority = false) {
    count = Math.min(count, this.room(priority));
    if (!count) return;
    const phase = rand() * TAU;
    for (let i = 0; i < count; i++) {
      const a = phase + TAU * i / count;
      const leaf = leaves && i % 3 === 0;
      this.particle(leaf ? 'leaf' : 'star', x+radius*Math.cos(a), y, z+radius*Math.sin(a), Math.cos(a)*speed, 1.8 + rand()*1.1,
        Math.sin(a)*speed, leaf ? 0xe97e38 : i % 2 ? 0xffcc47 : 0xffedaa, 0.16 + rand()*0.08, 0.53, 4, priority);
    }
  }
  levelUp(x, z) {
    this.ring(x,z,3.25,0xffd054,0.62,0.76);
    this.transient('pillar',x,0,z,1.4,0xffd05c,0.66);
    this.sparkles(x,0.7,z,16,2.9);
  }
  // y: the ground under the plot (a hill plot's mound top, v2.1).
  build(x, z, level, y = 0) {
    const top=level===5;
    this.ring(x,z,top?3.7:level>1?2.6:1.62,top?0xffbf39:0xffe4a7,level>1?0.72:0.44,0.87,y+0.067);
    if (level>1) {
      this.sparkles(x,y+0.8,z,top?24:12,top?4.2:2.6,false,1);
      if (top) this.ring(x,z,2.7,0xffec8a,0.54,0.87,y+0.067);
    }
    this.burst('dust', x, y + 0.08, z, 12, 0xd8b789, 2.3);
    for (const color of [0xfb7453, 0xffdc65, 0x6fcfd0]) this.burst('confetti', x, y + 1.25, z, 4, color, 2.6);
    if (level >= 4) {
      this.transient('pillar', x, 0, z, 1.02, 0xffda72, 0.7);
      this.burst('smoke', x, 1, z, 10, 0xffe8bc, 1.65);
    }
  }
  weather(s, dt, focus) {
    emitSnow(this,s,dt,focus);
    if (this.confetti > 0) {
      this.confetti = Math.max(0, this.confetti - dt);
      // Paper falls from above the view, a few dozen pieces a second (a quarter of that on the phone rungs), fewer as the shower ends.
      this.confettiCarry += dt * (this.crowded ? 6 : this.economy ? 14 : 34) * Math.min(1, this.confetti / (0.4 * this.confettiTotal)) * this.feel.motion;
      while (this.confettiCarry >= 1) {
        this.confettiCarry--;
        this.particle('confetti', focus.x + (rand() - 0.5) * 20, 6.5 + rand() * 2.5, focus.z + (rand() - 0.5) * 16,
          (rand() - 0.5) * 1.4, -1.2 - rand(), (rand() - 0.5) * 1.4, CONFETTI[(this.frame + this.confettiCarry) % CONFETTI.length | 0],
          0.13 + rand() * 0.05, 3.4 + rand(), 0.35);
      }
    }
    if (this.finale) {
      this.festivalAge += dt;
      this.firework -= dt;
      if (this.firework <= 0) {
        const opening = this.festivalAge < FEEL.festivalTime;
        this.firework = opening ? 0.75 + rand() * 0.45 : 2.4 + rand() * 1.2;
        const x = s.barn.x + (rand() < 0.5 ? -1 : 1) * (2 + rand() * 1.5),
          z = s.barn.z + 2 + rand() * 2,
          y = 4.5 + rand() * 1.2;
        const tint = [0xff795e, 0xffdf71, 0x8ddbed, 0xf7a1c9][this.frame % 4];
        const stars = Math.min(opening ? 32 : 16, this.room(false));
        for (let i = 0; i < stars; i++) {
          const a = (TAU * i) / stars,
            b = (rand() - 0.5) * 2,
            r = 4.2 * Math.sqrt(1 - b * b);
          this.particle('star', x, y, z, Math.cos(a) * r, 4.2 * b, Math.sin(a) * r, tint, 0.2, 0.88, 2.8);
        }
        this.burst('confetti', x, y, z, opening ? 14 : 6, tint, 2.8);
        if (opening) this.burst('coin', x, y - 1, z, 4, 0xffffff, 1.4);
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
      if (smoke) {
        this.cloud(p.x,p.y,p.z,p.size*(0.85+1.95*k),p.tint,0.75*(1-k));
        continue;
      }
      if (p.kind === 'streak') {
        this.beam(p.x, p.y, p.z, p.x + p.vx * 0.21, p.y, p.z + p.vz * 0.21,
          p.size * (1 - k), p.tint);
        continue;
      }
      const size = p.size * Math.min(1, (1 - k) * 3.4);
      const feather = p.kind === 'feather', flat = feather || p.kind === 'confetti' || p.kind === 'plank';
      // A feather drifts side to side as it sinks and turns slowly; paper does the same, less.
      if (feather || p.kind === 'confetti') {
        const sway = (feather ? 1.1 : 0.5) * dt * Math.sin(p.age * 7 + p.spin);
        p.x += sway;
        p.z += sway * 0.6;
      }
      const turn = feather ? 0.45 : 1;
      this.pieces[p.kind].add(
        place(
          p.x,
          Math.max(0.035, p.y),
          p.z,
          size,
          flat ? size * 0.22 : size,
          flat ? size * 0.48 : size,
          p.spin + p.age * 3 * turn,
          p.spin + p.age * 5 * turn,
          p.spin + p.age * 2 * turn,
        ),
        p.tint,
      );
    }
    this.particles.length = n;
    n = 0;
    for (const m of this.marks) {
      const k = m.age / m.life;
      m.age += dt;
      if (k >= 1) {
        this.freeMarks.push(m);
        continue;
      }
      this.marks[n++] = m;
      if (m.type === 'flash') this.glow(m.x, m.y, m.z, m.r * (1 - k), m.tint);
      else if (m.type === 'impact') {
        if (!this.feel.flash) continue;
        pose.position.set(m.x,m.y,m.z);
        pose.quaternion.copy(this.camera.quaternion);
        pose.scale.setScalar(m.r*(1-k)*this.feel.flash);
        pose.updateMatrix();
        this.flares.add(pose.matrix);
      } else if (m.type === 'wave') this.mark(m.x,m.y,m.z,m.r*(.47+.53*(1-(1-k)**2)),m.tint,(1-k)*.96,m.inner);
      else if (m.type === 'marker') this.mark(m.x,m.y,m.z,m.r,m.tint,0.8,m.inner);
      else if (m.type === 'scorch') this.mark(m.x, m.y, m.z, m.r, m.tint, 0.49 * (1 - k), 0);
      else if (m.type === 'pillar') {
        if (this.feel.flash) this.halos.add(between(m.x, 0.1, m.z, m.x, 4.8 * (1 - k) + 0.2, m.z,
          0.65 * m.r * (1 - k) * this.feel.flash), m.tint);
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
    n = 0;
    for (const l of this.links) {
      const k = l.age / WARD_LINK.life;
      l.age += dt;
      if (k >= 1) continue;
      this.links[n++] = l;
      const dashes = WARD_LINK.dashes, r = 0.05 * (1 - k * k);
      for (let i = 0; i < dashes; i++) {
        const u0 = i / dashes, u1 = u0 + 0.55 / dashes, lift = 0.6 * Math.sin(Math.PI * u0);
        this.beam(l.ax + (l.bx - l.ax) * u0, l.ay + (l.by - l.ay) * u0 + lift, l.az + (l.bz - l.az) * u0,
          l.ax + (l.bx - l.ax) * u1, l.ay + (l.by - l.ay) * u1 + 0.6 * Math.sin(Math.PI * u1), l.az + (l.bz - l.az) * u1, r, WARD_LINK.tint);
      }
    }
    this.links.length = n;
    this.layers.flush();
  }
  dispose() {
    this.pin.removeFromParent();
    this.layers.dispose();
  }
}
