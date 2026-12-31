import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { billboard, place } from './instances.js';
import { towerStarHeight } from './art.js';
import { ICONS, lookOf } from './disable-looks.js';
import { sampleRoute } from '../sim/world.js';
import { ENEMIES } from '../data/enemies.js';
import { AFFIXES, WANTED } from '../data/omens.js';
import { HERO } from '../data/constants.js';

// v3.1.2 what a boss's disable looks like in the world (docs/CONTENT-3.2.md §1), drawn in the boss's colour from
// view/disable-looks.js: the warning (a filled disc and ring on the ground for a stun, a pulsing ring and countdown arc on
// each tower a burial marks) and the stopped tower itself (a ground ring, a soft glow, three big icon glyphs around it and,
// for earth and ice, a mound or ice block at its foot). Everything is instanced: the icons are one layer drawn from one
// small atlas, the mound and the ice block one layer each, and the rings and glow go through the effects' own layers.
// Nothing here allocates per frame and every layer is skipped while it is empty.
const COLUMNS = 8, ROWS = 2, CELL = 64;
const RIM = 0x2a1a10;
// 3.4.0 the scarecrow's straw (its fallen ring and the sheltered badge).
const STRAW = 0xf0c46a;
const TAU = Math.PI * 2;

// The glyphs: white fill with a dark outline, painted once. The shader tints the white by the instance's colour.
const PAINT = {
  star(g) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 11 : 27, a = -Math.PI / 2 + i * Math.PI / 5;
      g[i ? 'lineTo' : 'moveTo'](32 + r * Math.cos(a), 35 + r * Math.sin(a));
    }
    g.closePath();
  },
  dirt(g) {
    // A heap with a shovel stuck in it.
    g.beginPath();
    g.moveTo(5, 54); g.quadraticCurveTo(10, 30, 28, 30); g.quadraticCurveTo(40, 30, 44, 40); g.quadraticCurveTo(50, 44, 59, 54);
    g.closePath();
    g.moveTo(38, 8); g.lineTo(44, 6); g.lineTo(50, 30); g.lineTo(34, 30); g.closePath();
  },
  feather(g) {
    g.beginPath();
    g.moveTo(10, 56); g.quadraticCurveTo(14, 20, 42, 6); g.quadraticCurveTo(58, 22, 36, 44); g.quadraticCurveTo(26, 50, 10, 56);
    g.closePath();
  },
  bolt(g) {
    g.beginPath();
    g.moveTo(38, 4); g.lineTo(14, 36); g.lineTo(29, 36); g.lineTo(22, 60); g.lineTo(50, 26); g.lineTo(34, 26); g.lineTo(44, 4);
    g.closePath();
  },
  drop(g) {
    g.beginPath();
    g.moveTo(32, 4); g.bezierCurveTo(40, 20, 54, 32, 54, 42); g.arc(32, 42, 22, 0, Math.PI, false);
    g.bezierCurveTo(10, 32, 24, 20, 32, 4);
    g.closePath();
  },
  flake(g) {
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
      g.moveTo(32, 32); g.lineTo(32 + 27 * c, 32 + 27 * s);
      g.moveTo(32 + 16 * c, 32 + 16 * s); g.lineTo(32 + 25 * Math.cos(a + 0.55), 32 + 25 * Math.sin(a + 0.55));
      g.moveTo(32 + 16 * c, 32 + 16 * s); g.lineTo(32 + 25 * Math.cos(a - 0.55), 32 + 25 * Math.sin(a - 0.55));
    }
  },
  moon(g) {
    g.beginPath();
    g.arc(32, 32, 26, 0.9, TAU - 0.9);
    g.bezierCurveTo(54, 20, 54, 44, 44.5, 49.4);
    g.closePath();
  },
  thorn(g) {
    // A big thorn with two small ones at its foot.
    g.beginPath();
    g.moveTo(32, 3); g.quadraticCurveTo(36, 30, 46, 58); g.lineTo(18, 58); g.quadraticCurveTo(28, 30, 32, 3);
    g.closePath();
    g.moveTo(8, 58); g.lineTo(13, 38); g.lineTo(21, 58); g.closePath();
    g.moveTo(43, 58); g.lineTo(51, 38); g.lineTo(56, 58); g.closePath();
  },
  // 3.1.8 the elite affixes' glyphs and the ambush's mark.
  plus(g) {
    g.beginPath();
    g.moveTo(23, 6); g.lineTo(41, 6); g.lineTo(41, 23); g.lineTo(58, 23); g.lineTo(58, 41); g.lineTo(41, 41); g.lineTo(41, 58);
    g.lineTo(23, 58); g.lineTo(23, 41); g.lineTo(6, 41); g.lineTo(6, 23); g.lineTo(23, 23);
    g.closePath();
  },
  chevron(g) {
    g.beginPath();
    g.moveTo(3, 8); g.lineTo(28, 32); g.lineTo(3, 56); g.lineTo(3, 43); g.lineTo(15, 32); g.lineTo(3, 21); g.closePath();
    g.moveTo(34, 8); g.lineTo(59, 32); g.lineTo(34, 56); g.lineTo(34, 43); g.lineTo(46, 32); g.lineTo(34, 21); g.closePath();
  },
  burst(g) {
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 13 : 28, a = i * Math.PI / 8;
      g[i ? 'lineTo' : 'moveTo'](32 + r * Math.cos(a), 32 + r * Math.sin(a));
    }
    g.closePath();
  },
  shield(g) {
    g.beginPath();
    g.moveTo(9, 7); g.lineTo(55, 7); g.lineTo(55, 31); g.quadraticCurveTo(55, 50, 32, 60); g.quadraticCurveTo(9, 50, 9, 31);
    g.closePath();
  },
  mound(g) {
    g.beginPath();
    g.moveTo(3, 56); g.quadraticCurveTo(8, 24, 32, 24); g.quadraticCurveTo(56, 24, 61, 56);
    g.closePath();
    g.moveTo(14, 18); g.lineTo(21, 8); g.lineTo(26, 20); g.closePath();
    g.moveTo(38, 20); g.lineTo(43, 8); g.lineTo(50, 18); g.closePath();
  },
  bang(g) {
    g.beginPath();
    g.moveTo(23, 4); g.lineTo(41, 4); g.lineTo(37, 41); g.lineTo(27, 41); g.closePath();
    g.moveTo(23, 47); g.lineTo(41, 47); g.lineTo(41, 60); g.lineTo(23, 60); g.closePath();
  },
  snow(g) {
    // A lump of snow with a flake over it.
    g.beginPath();
    g.moveTo(4, 56); g.quadraticCurveTo(8, 32, 26, 32); g.quadraticCurveTo(44, 26, 48, 42); g.quadraticCurveTo(58, 46, 60, 56);
    g.closePath();
    g.moveTo(40, 6); g.lineTo(46, 10); g.lineTo(52, 6); g.lineTo(50, 16); g.lineTo(46, 22); g.lineTo(42, 16); g.closePath();
  },
  hat(g) {
    // 3.4.0 a floppy straw hat: a wide brim tipped a little and a round crown.
    g.beginPath();
    g.ellipse(32, 42, 28, 9, -0.12, 0, Math.PI * 2);
    g.moveTo(17, 40); g.quadraticCurveTo(17, 14, 32, 13); g.quadraticCurveTo(47, 14, 47, 38); g.closePath();
  },
};
const LINE = new Set(['flake']);
export function paintIcons(canvas) {
  canvas.width = COLUMNS * CELL;
  canvas.height = ROWS * CELL;
  const g = canvas.getContext('2d');
  g.lineJoin = g.lineCap = 'round';
  ICONS.forEach((name, i) => {
    g.save();
    g.translate((i % COLUMNS) * CELL, Math.floor(i / COLUMNS) * CELL);
    PAINT[name](g);
    if (LINE.has(name)) {
      g.strokeStyle = '#150b07'; g.lineWidth = 13; g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke();
    } else {
      g.strokeStyle = '#150b07'; g.lineWidth = 8; g.stroke();
      g.fillStyle = '#fff'; g.fill();
    }
    g.restore();
  });
  return canvas;
}
const vertex = /* glsl */ `
attribute float aCell; varying vec2 vUv; varying vec3 vTint;
void main(){
  vUv=vec2((mod(aCell,${COLUMNS}.)+uv.x)/${COLUMNS}.,1.-(floor(aCell/${COLUMNS}.)+1.-uv.y)/${ROWS}.);
  vTint=instanceColor;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`;
const fragment = /* glsl */ `
uniform sampler2D uMap; varying vec2 vUv; varying vec3 vTint;
void main(){
  vec4 t=texture2D(uMap,vUv);
  if(t.a<.03) discard;
  gl_FragColor=vec4(mix(vec3(.083,.043,.027),vTint,t.r),t.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// A ring of low clay lumps around a tower's foot: the earth (or snow) a buried tower sinks into.
function moundGeometry() {
  const parts = [];
  const lump = (x, z, r, squash) => {
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(1, squash, 1);
    g.translate(x, r * squash * 0.55, z);
    parts.push(g);
  };
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8 + 0.2, r = 0.5 + 0.1 * ((i * 5) % 3);
    lump(0.98 * Math.cos(a), 0.98 * Math.sin(a), r, 0.72);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + 0.7;
    lump(1.42 * Math.cos(a), 1.42 * Math.sin(a), 0.25 + 0.04 * (i % 2), 0.7);
  }
  return mergeGeometries(parts);
}
// Ice shards leaning out around the tower, as if it were frozen into a block.
function iceGeometry() {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + 0.3, tall = 1.15 + 0.5 * ((i * 5) % 3), g = new THREE.OctahedronGeometry(0.34, 0);
    g.scale(0.85, tall, 0.85);
    g.rotateZ(0.22);
    g.rotateY(-a);
    g.translate(1.02 * Math.cos(a), tall * 0.34, 1.02 * Math.sin(a));
    parts.push(g);
  }
  return mergeGeometries(parts);
}
const BEAT = 6;
// 마지막 질주's telegraph: at least this many dots, this far apart (m), along the road ahead of a bracing leader; 3.2.2 (audit D5) it reaches as far as the leader
// runs in the first LAST_STAND.warn seconds of its run (`reach`, the HUD record's: the brace stands still), so a quick one's dots are not crossed before the
// player can answer. ROAD_MAX bounds the marks of one leader.
export const ROAD_DOTS = 10, ROAD_GAP = 1.5, ROAD_MAX = 16;
export const roadDots = reach => Math.min(ROAD_MAX, Math.max(ROAD_DOTS, Math.ceil((reach || 0) / ROAD_GAP)));
export class DisableMarks {
  // fx: the Effects the rings, the glow and the layers go through; book: the DisableBook the view feeds.
  constructor(fx, terrain, book, frustum, makeCanvas = () => document.createElement('canvas')) {
    this.fx = fx;
    this.terrain = terrain;
    this.book = book;
    this.frustum = frustum;
    this.bounds = new THREE.Sphere(undefined, 3.4);
    this.dot = { x: 0, z: 0 };
    const l = fx.layers, own = r => l.own(r);
    const map = own(new THREE.CanvasTexture(paintIcons(makeCanvas())));
    this.icons = l.layer('disableIcons', own(new THREE.PlaneGeometry(1, 1)), own(new THREE.ShaderMaterial({
      uniforms: { uMap: { value: map } }, vertexShader: vertex, fragmentShader: fragment,
      transparent: true, depthWrite: false, depthTest: false,
    })), 32, [['aCell', 1]]);
    this.icons.mesh.renderOrder = 6;
    const clay = own(new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true }));
    this.mounds = l.layer('disableMound', own(moundGeometry()), clay, 16);
    const glass = own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14, metalness: 0.05, flatShading: true,
      transparent: true, opacity: 0.66, depthWrite: false }));
    this.ice = l.layer('disableIce', own(iceGeometry()), glass, 16);
  }
  icon(name, x, y, z, size, tint) {
    const i = this.icons.add(billboard(this.fx.camera, x, y, z, size), tint);
    this.icons.mesh.geometry.attributes.aCell.setX(i, ICONS.indexOf(name));
  }
  // The ground disc, ring and rim: a warning circle (r wide) or a ring around a tower.
  disc(x, y, z, r, color, fill, ring) {
    const fx = this.fx;
    if (fill > 0) fx.mark(x, y, z, r, color, fill, 0.0005);
    fx.mark(x, y + 0.002, z, r + 0.09, RIM, 0.5 * ring, 0.955);
    fx.mark(x, y + 0.004, z, r, color, ring, 0.9);
  }
  // Boss warnings: the stun circles (boss.stunWarnings) and the towers a burial marks (boss.burial). towers: view/village.js's
  // records (for each tower's lift); s.towers finds a marked tower's place.
  warnings(s, towers, time) {
    const fx = this.fx;
    // Reduced motion: the rings hold their size and the icons stand still; the filling disc and the arc still count down.
    if (fx.feel.motion < 1) time = 0;
    for (const boss of s.bosses) {
      const circles = boss.stunWarnings;
      if (circles?.length) {
        const look = lookOf(boss.type, 'stun');
        for (const w of circles) {
          // The fill grows from the middle as the roar nears: when it reaches the ring the towers inside stop.
          const k = 1 - Math.max(0, Math.min(1, w.remaining / 1.5)), y = this.terrain.height(w.x, w.z) + 0.09;
          const pulse = 0.5 + 0.5 * Math.sin(time * (7 + 14 * k));
          // 5.0.0: a v5 board says it with a line: a thin ember ring round the reach, a second one running it round as the roar nears, one round each tower in it.
          if (this.v5) {
            fx.mark(w.x, y, w.z, w.r, 0xff6a3c, 0.3 + 0.2 * pulse, 0.985);
            fx.mark(w.x, y + 0.004, w.z, w.r - 0.12, 0xff6a3c, 0.9, 0.972, Math.max(0.02, k));
            for (const t of s.towers) if (Math.hypot(t.x - w.x, t.z - w.z) <= w.r) fx.mark(t.x, (towers.get(t.id)?.lift ?? 0) + 0.09, t.z, 1.42, 0xff6a3c, 0.35 + 0.5 * pulse * k, 0.91);
            continue;
          }
          this.disc(w.x, y, w.z, w.r, look.color, 0.1 + 0.1 * pulse, 0.78 + 0.2 * pulse);
          fx.mark(w.x, y + 0.006, w.z, Math.max(0.2, w.r * k), look.color, 0.3 + 0.2 * pulse, 0.0005);
          this.icon(look.icon, w.x, 2.4 + 0.18 * Math.sin(time * 4), w.z, 1.5 + 0.25 * k, look.color);
        }
      }
      // v3.1.7: the owl's dark circles and the fox's frost mark (hud.darkness, hud.blink: not saved, they go with the boss).
      const zones = boss.darkness;
      if (zones?.length) {
        const look = lookOf(boss.type, 'dark');
        for (const z of zones) this.zone(z, look, s, towers, time, ENEMIES[boss.type]?.ability?.warn ?? 1.5);
      }
      // 3.9.0 꽃밭: the mantis's leap preview (blink.petals) is its own green, not the fox's frost.
      if (boss.blink) this.blink(boss.blink, boss.blink.petals ? lookOf(boss.type) : lookOf('frostfox', 'bury'), time);
      const burial = boss.burial;
      if (burial) {
        const look = lookOf(boss.type, 'bury'), span = burial.span ?? ENEMIES[boss.type]?.ability?.warn ?? 2;
        const k = Math.max(0, Math.min(1, burial.remaining / span)), pulse = 0.5 + 0.5 * Math.sin(time * (8 + 12 * (1 - k)));
        for (const id of burial.towerIds) {
          const t = this.towerAt(s, id);
          if (!t) continue;
          const lift = towers.get(id)?.lift ?? 0, y = lift + this.terrain.height(t.x, t.z) + 0.08;
          if (this.v5) { fx.mark(t.x, y, t.z, 1.5, 0xff6a3c, 0.35 + 0.3 * pulse, 0.93); fx.mark(t.x, y + 0.004, t.z, 1.62, 0xff6a3c, 0.9, 0.95, Math.max(0.02, 1 - k)); continue; }
          this.disc(t.x, y, t.z, 1.75 + 0.14 * pulse, look.color, 0.14 + 0.1 * pulse, 0.8 + 0.18 * pulse);
          fx.mark(t.x, y + 0.008, t.z, 2.3, look.color, 0.95, 0.91, k);
          const rec = towers.get(id);
          if (rec) this.icon(look.icon, t.x, towerStarHeight(rec) + 0.7 + 0.14 * Math.sin(time * 5 + id), t.z, 0.95, look.color);
        }
      }
    }
  }
  // The owl's circle. Before it falls: a ring that fills from the middle as the second runs out, with a moon over it. Then, until it lifts: a
  // dim disc in the boss's colour with moons turning round its rim, and a ring and a moon on every tower inside (they shoot at half their reach).
  zone(z, look, s, towers, time, span) {
    const fx = this.fx, y = this.terrain.height(z.x, z.z) + 0.09;
    if (z.remaining > 0) {
      const k = 1 - Math.max(0, Math.min(1, z.remaining / span)), pulse = 0.5 + 0.5 * Math.sin(time * (7 + 14 * k));
      this.disc(z.x, y, z.z, z.r, look.color, 0.08 + 0.1 * pulse, 0.78 + 0.2 * pulse);
      fx.mark(z.x, y + 0.006, z.z, Math.max(0.2, z.r * k), look.color, 0.3 + 0.2 * pulse, 0.0005);
      this.icon(look.icon, z.x, 2.6 + 0.18 * Math.sin(time * 4), z.z, 1.6 + 0.3 * k, look.color);
      return;
    }
    // Fades in over the first quarter second and out over the last half second.
    const fade = Math.max(0, Math.min(1, z.left / 0.5, (ENEMIES.owl.ability.darkDur - z.left) / 0.25 + 0.2));
    fx.mark(z.x, y, z.z, z.r, 0x3d2fb0, 0.5 * fade, 0.0005);
    fx.mark(z.x, y + 0.004, z.z, z.r, look.color, 0.85 * fade, 0.93);
    for (let i = 0; i < 5; i++) {
      const a = time * 0.5 + i * TAU / 5;
      this.icon(look.icon, z.x + (z.r - 0.5) * Math.cos(a), 1.5 + 0.2 * Math.sin(time * 2 + i), z.z + (z.r - 0.5) * Math.sin(a), 1.25 * fade + 0.01, look.color);
    }
    let shown = 0;
    for (const t of s.towers) {
      if (t.type === 'trap' || (t.x - z.x) ** 2 + (t.z - z.z) ** 2 > z.r * z.r) continue;
      const rec = towers.get(t.id), lift = rec?.lift ?? 0, ty = lift + this.terrain.height(t.x, t.z) + 0.07;
      this.disc(t.x, ty, t.z, 1.55, look.color, 0.07 * fade, 0.55 * fade);
      if (rec && shown++ < 6) this.icon(look.icon, t.x, towerStarHeight(rec) + 0.3 + 0.1 * Math.sin(time * 3 + t.id), t.z, 0.7, look.color);
    }
  }
  // The fox's frost mark: where it will land, a second and a bit before it does.
  blink(b, look, time) {
    const y = this.terrain.height(b.x, b.z) + 0.09, k = 1 - Math.max(0, Math.min(1, b.remaining / b.span)), pulse = 0.5 + 0.5 * Math.sin(time * (8 + 14 * k));
    this.disc(b.x, y, b.z, 1.7, look.color, 0.1 + 0.1 * pulse, 0.8 + 0.18 * pulse);
    this.fx.mark(b.x, y + 0.006, b.z, Math.max(0.2, 1.7 * k), look.color, 0.35 + 0.25 * pulse, 0.0005);
    this.icon('flake', b.x, 1.6 + 0.15 * Math.sin(time * 4), b.z, 1.1 + 0.3 * k, look.color);
  }
  // 3.1.8 정예 특성 and 현상수배: the aura of a crowned elite that wears an affix (a ground disc and ring in the affix's colour, a soft glow, its glyph
  // over the head; a healer's ring is its real 3 m reach) and of a wanted one (a gold disc whose arc runs down as the body nears its escape distance,
  // a gold star over the head). x, z: where the body is drawn; top: the head's height; escape: 1 at the burrow down to 0 at the escape distance.
  // Everything is the effects' own layers and the one icon layer, nothing is allocated, and a body out of the frustum never gets here.
  elite(e, x, z, ground, top, scale, time, escape) {
    const look = e.affix ? AFFIXES[e.affix] : null, wanted = e.wanted === true;
    if (!look && !wanted) return;
    const fx = this.fx;
    if (fx.feel.motion < 1) time = e.id;
    const y = ground + 0.075, beat = 0.5 + 0.5 * Math.sin(time * 5 + e.id);
    let lift = top + 0.42 * scale + 0.6;
    if (look) {
      this.disc(x, y, z, Math.max(1.15, e.size * 1.8) + 0.1 * beat, look.color, 0.2 + 0.1 * beat, 0.85 + 0.15 * beat);
      if (e.affix === 'heal') fx.mark(x, y + 0.004, z, look.radius, look.color, 0.34 + 0.14 * beat, 0.97);
      fx.glow(x, ground + 0.7 * scale + 0.35, z, 1.3 + 0.3 * beat, look.color, 0.55 * fx.feel.flash);
      this.icon(look.glyph, x, lift + 0.08 * Math.sin(time * 3.6 + e.id), z, 1.0, look.color);
      lift += 1.0;
    }
    if (wanted) {
      this.disc(x, y + 0.006, z, 1.6 + 0.1 * beat, WANTED.color, 0.1 + 0.08 * beat, 0.8 + 0.18 * beat);
      fx.mark(x, y + 0.012, z, 2.0, WANTED.color, 0.95, 0.9, Math.max(0.04, escape));
      fx.glow(x, ground + 0.7 * scale + 0.35, z, 1.3 + 0.3 * beat, WANTED.color, 0.45 * fx.feel.flash);
      this.icon('star', x, lift + 0.12 * Math.sin(time * 4.2 + e.id), z, 1.15, WANTED.color);
    }
  }
  // 매복: the burrow named by an ambush warning pulses red until the burst (k: 0 as the warning starts, 1 as the burst comes out).
  ambush(route, k, time) {
    const fx = this.fx, [x, z] = route.points[0], y = this.terrain.height(x, z) + 0.085;
    if (fx.feel.motion < 1) time = 0;
    const pulse = 0.5 + 0.5 * Math.sin(time * (8 + 14 * k)), color = 0xe8453c;
    this.disc(x, y, z, 2.7 + 0.12 * pulse, color, 0.12 + 0.12 * pulse, 0.8 + 0.18 * pulse);
    fx.mark(x, y + 0.006, z, Math.max(0.3, 2.7 * k), color, 0.3 + 0.22 * pulse, 0.0005);
    for (let i = 0; i < 2; i++) {
      const w = (time * 1.4 + i * 0.5) % 1;
      fx.mark(x, y + 0.01, z, 0.9 + 2.8 * w, color, 0.85 * (1 - w), 0.82);
    }
    fx.glow(x, y + 1.6, z, 2.0 + 0.6 * pulse, color, 0.55 * fx.feel.flash);
    this.icon('bang', x, y + 2.1 + 0.2 * Math.sin(time * 5), z, 1.3 + 0.3 * k, color);
  }
  // 3.2.0 대장의 함성: a soft disc under a leader in its own colour and a slow ring on it, while it lives and its wave has animals to quicken (two marks, no layer
  // of its own). x, z: where the leader stands; size: its radius.
  roar(x, z, size, color, time, id) {
    const fx = this.fx;
    if (fx.feel.motion < 1) time = id;
    const y = this.terrain.height(x, z) + 0.055, pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + id), r = Math.max(2.4, size * 1.9) * (1 + 0.05 * pulse);
    fx.mark(x, y, z, r, color, 0.13 + 0.05 * pulse, 0);
    fx.mark(x, y + 0.004, z, r, color, 0.34 + 0.12 * pulse, 0.9);
  }
  // 마지막 질주: while a leader braces, the road ahead of it lights up in its own colour, a dot every metre and a half (roadDots of them, growing, the nearest first as
  // the brace runs out) and a '!' stands over its head (k: 0 as the brace starts, 1 as it ends). A running leader keeps the '!' (smaller) and a glow. Marks, one
  // icon and one glow a leader; nothing is allocated (the sample is one scratch point).
  stand(route, d, x, y, z, head, color, k, running, time, id, reach = 0) {
    const fx = this.fx;
    if (fx.feel.motion < 1) time = id;
    const beat = 0.5 + 0.5 * Math.sin(time * 9 + id);
    if (!running && route) {
      const dots = roadDots(reach), lit = Math.min(dots, Math.ceil((0.15 + 0.85 * k) * dots));
      for (let i = 0; i < dots; i++) {
        const at = d + ROAD_GAP * (i + 1);
        if (at >= route.length) break;
        sampleRoute(route, at, this.dot);
        const on = i < lit, py = this.terrain.height(this.dot.x, this.dot.z) + 0.07, r = 0.32 + 0.4 * (i / (dots - 1));
        fx.mark(this.dot.x, py, this.dot.z, r, color, on ? 0.78 : 0.2, 0);
        if (on) fx.mark(this.dot.x, py + 0.004, this.dot.z, r + 0.12, RIM, 0.55, 0.78);
      }
    }
    this.icon('bang', x, head + 0.2 * beat, z, running ? 0.95 : 1.3 + 0.25 * beat, color);
    fx.glow(x, y + 1.3, z, running ? 3.1 + 0.6 * beat : 2.4 + 0.5 * beat, color, 0.7 * fx.feel.flash);
  }
  // 3.4.0 짚 허수아비: a fallen scarecrow, every frame it lies down. A ring styled like a stopped tower's, in straw, whose bright arc runs down
  // as `left` (0..1 of its restraw) does, with two hats turning round it; and the hero's reach (HERO.wakeR) as a pale blue ring, the
  // invitation to come and stand it up (the hero beside it does at once).
  straw(t, rec, left, now) {
    const time = this.fx.feel.motion < 1 ? t.id : now;
    const fx = this.fx, lift = rec.lift ?? 0, y = lift + this.terrain.height(t.x, t.z) + 0.07;
    this.bounds.center.set(t.x, y + 1, t.z);
    if (!this.frustum.intersectsSphere(this.bounds)) return;
    const beat = 0.5 + 0.5 * Math.sin(time * BEAT + t.id);
    this.disc(t.x, y, t.z, 1.7, STRAW, 0, 0.7 + 0.25 * beat);
    fx.mark(t.x, y + 0.008, t.z, 1.98, STRAW, 0.95, 0.9, Math.max(0.04, left));
    fx.mark(t.x, y + 0.004, t.z, HERO.wakeR, 0xa7ebff, 0.3 + 0.15 * beat, 0.95);
    const top = lift + 1.3;
    for (let i = 0; i < 2; i++) {
      const a = time * 1.4 + t.id * 0.9 + i * Math.PI;
      this.icon('hat', t.x + 0.95 * Math.cos(a), top + 0.12 * Math.sin(time * 4 + i * 2.1), t.z + 0.95 * Math.sin(a), 0.7, STRAW);
    }
  }
  // 3.4.0 the straw-hat badge over a tower a standing scarecrow shelters (one icon of the shared layer).
  badge(x, y, z) {
    this.icon('hat', x, y, z, 0.58, STRAW);
  }
  towerAt(s, id) {
    for (const t of s.towers) if (t.id === id) return t;
    return null;
  }
  // A stopped tower, every frame it stays stopped. look: the book's answer for it (never null here); now: the view's clock (under reduced
  // motion the marks keep still on a phase of their own, `time`, but the book's ages still run on the real clock).
  tower(t, rec, look, now, step) {
    const time = this.fx.feel.motion < 1 ? t.id : now;
    const fx = this.fx, lift = rec.lift ?? 0, y = lift + this.terrain.height(t.x, t.z) + 0.07;
    this.bounds.center.set(t.x, y + 1, t.z);
    if (!this.frustum.intersectsSphere(this.bounds)) return;
    const beat = 0.5 + 0.5 * Math.sin(time * BEAT + t.id), left = this.book.left(t);
    // 5.0.0: on a v5 board one thin ember line that runs out, and three small sparks over the tower. The mound or the ice stays.
    if (this.v5) {
      const waking = t.disabled > 0 && t.wakeDwell > 0 ? Math.min(1, t.wakeDwell / HERO.wakeTime) : 0;
      fx.mark(t.x, y, t.z, 1.52, 0x2a1512, 0.6, 0.9);
      fx.mark(t.x, y + 0.006, t.z, 1.5, waking > 0 ? 0xf4e8cd : 0xff6a3c, 0.9, 0.93, waking > 0 ? waking : Math.max(0.04, left));
      const high = towerStarHeight(rec) - 0.3;
      for (let i = 0; i < 3; i++) { const a = time * 2.6 + t.id + i * TAU / 3; fx.facingStar(t.x + 0.6 * Math.cos(a), high + 0.05 * Math.sin(a * 2), t.z + 0.6 * Math.sin(a), 0.1, 0xffcf6e); }
    } else {
    this.disc(t.x, y, t.z, 1.7, look.color, 0, 0.7 + 0.25 * beat);
    // The ring's bright arc runs down as the state runs out; a buried tower shows the hero's digging on it instead.
    const dig = t.disabled > 0 && t.wakeDwell > 0 ? Math.min(1, t.wakeDwell / HERO.wakeTime) : 0;
    fx.mark(t.x, y + 0.008, t.z, 1.98, look.color, 0.95, 0.9, dig > 0 ? dig : Math.max(0.04, left));
    if (dig > 0) fx.mark(t.x, y + 0.01, t.z, 1.4, 0xffffff, 0.9, 0.86, dig);
    fx.glow(t.x, lift + 1.35, t.z, 1.65 + 0.35 * beat, look.glow);
    const top = towerStarHeight(rec) - 0.2;
    for (let i = 0; i < 3; i++) {
      const a = time * 1.7 + t.id * 0.9 + i * TAU / 3;
      this.icon(look.icon, t.x + 0.98 * Math.cos(a), top + 0.16 * Math.sin(time * 4 + i * 2.1), t.z + 0.98 * Math.sin(a), 0.78, look.color);
    }
    }
    // The mound or the ice grows in over a quarter second and sinks away over the last third of one.
    const accent = t.disabled > 0 ? look.accent : null;
    if (accent) {
      const k = Math.min(1, this.book.age(t, now) * 4, t.disabled * 3.3);
      if (k > 0) (accent === 'ice' ? this.ice : this.mounds).add(place(t.x, lift + this.terrain.height(t.x, t.z), t.z, k, k, k, t.id * 1.3),
        look.color);
    }
    if ((step & 3) === 0) {
      if (t.disabled > 0) fx.burst('dust', t.x, lift + 0.15, t.z, 2, look.dust, 0.8);
      else fx.burst('star', t.x, top + 0.2, t.z, 1, look.color, 0.9);
    }
  }
}
