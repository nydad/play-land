import { SET_KINDS } from './v5-sets.js';
import * as THREE from 'three';
import { HILL } from '../data/constants.js';
import { Layers, place } from './instances.js';

// 5.0.0 이음 (docs/V5.md §1): 이웃 터를 잇는 가는 놋쇠 줄. 땅 위에 눕는다.
//   dim      한쪽이라도 비었거나 같은 계열이다. 끊어진 점선이라 색을 못 봐도 갈린다.
//   ready    양 끝이 다른 계열이다. 이어진 밝은 줄.
//   reso     공명이 켜졌다. 굵은 푸른 줄에 빛이 흐른다 (E9: 푸른색은 짝과 이어짐 하나만 뜻한다).
// 고른 터(selectedPlotId)의 줄은 어느 상태든 한 단 밝고, 나머지는 물러난다.
// 언덕에 걸친 줄은 비탈에서 토막으로 나눠 땅 높이를 따른다. 전부 한 번에 그린다 (인스턴스 한 묶음).
const PULSE = Object.freeze({ on: 0.5, off: 0.25 });
export const LINK = Object.freeze({
  gap: 1.12, lift: 0.055,
  dim: Object.freeze({ width: 0.15, alpha: 0.55, color: 0xb08a4e }),
  ready: Object.freeze({ width: 0.19, alpha: 0.82, color: 0xd6a052 }),
  reso: Object.freeze({ width: 0.34, alpha: 1, color: 0x7fc4e8 }),
  picked: 1.35, others: 0.55,
});
// 두 끝에 선 초소로 줄의 상태를 정한다. partnerOf(form): 그 완성형의 짝 계열 (주면 짝 쪽 줄만 푸르다).
export function linkState(a, b, partnerOf = null) {
  if (!a || !b || a.type === b.type) return 'dim';
  const rings = (t, o) => !!t.reso && (!partnerOf || !t.form || partnerOf(t.form) === o.type);
  return rings(a, b) || rings(b, a) ? 'reso' : 'ready';
}

// 터 끝에서 잰 비탈의 마디 (HILL.rim에서 HILL.foot까지).
const SLOPE = Object.freeze([0, 1, 2, 3, 4].map(i => HILL.rim - LINK.gap + (HILL.foot - HILL.rim) * i / 4));
const VERTEX = `attribute vec4 aLink;attribute float aAlpha;varying vec4 vLink;varying float vAlpha;varying vec2 vRun;
`;
export function makeLinks(scene, terrain, { partnerOf = null } = {}) {
  const layers = new Layers(scene), clock = { value: 0 };
  const geometry = layers.own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const material = layers.own(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  material.onBeforeCompile = s => {
    s.uniforms.linkClock = clock;
    // aLink: 토막의 시작과 끝 (m), 줄 전체 길이, 상태 (0 dim, 1 ready, 2 reso). uv.y는 z의 거꾸로다.
    s.vertexShader = VERTEX + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvLink=aLink;vAlpha=aAlpha;vRun=vec2(position.x*2.,mix(aLink.x,aLink.y,position.z+.5));');
    s.fragmentShader = 'uniform float linkClock;varying vec4 vLink;varying float vAlpha;varying vec2 vRun;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      float across=abs(vRun.x), along=vRun.y, rest=vLink.z-along;
      float core=1.-smoothstep(.34,.5,across), casing=1.-smoothstep(.72,1.,across);
      float ends=smoothstep(0.,.35,min(along,rest));
      float dash=mix(1.-smoothstep(.26,.33,abs(fract(along/.72)-.5)),1.,step(.5,vLink.w));
      float run=step(1.5,vLink.w)*pow(.5+.5*sin(along*2.6-linkClock*5.5),6.);
      vec3 brass=mix(vec3(.055,.035,.03),outgoingLight,core)+vec3(.36,.74,1.)*run*core;
      outgoingLight=brass;
      diffuseColor.a*=vAlpha*ends*dash*max(core,casing*.62);
      #include <opaque_fragment>`);
  };
  const layer = layers.layer('links', geometry, material, 160, [['aLink', 4], ['aAlpha', 1]]);
  layer.mesh.renderOrder = -1;
  // 공명이 켜지고 꺼지는 순간 (view/siege.js): 켜지면 짝에서 푸른 빛이 PULSE.on초에 건너오고, 꺼지면 PULSE.off초에 놋쇠로 식는다.
  const pulses = new Map(), blue = new THREE.Color(LINK.reso.color), warm = new THREE.Color();
  const cuts = [], dead = new Set(), towers = new Map(), sites = new Map();
  let map = null, links = [];
  const read = s => {
    const rows = s.map?.links ?? s.links ?? terrain.map?.links ?? null;
    if (!rows) return false;
    if (map !== terrain.map || links !== rows) {
      map = terrain.map; links = rows;
      sites.clear();
      for (const p of terrain.map.plots) sites.set(p.id, p);
    }
    return true;
  };
  return {
    layer,
    states: [],
    // keep: 5.1.0 이미 이어진 줄을 빛 하나가 달린다 (이어쏘기, 신바람). 줄의 모습은 그대로다.
    pulse(to, from, on, keep = false) { if (to && from) pulses.set([to, from].sort().join('/'), { to, from, on, keep, age: 0 }); },
    update(s, selectedPlotId = null, dt = 0) {
      this.states.length = 0;
      // 이음이 없는 맵(1부, 2부, 끝없는 숲)은 아무것도 안 그린다.
      if (!read(s)) { if (layer.mesh.visible) layers.clear(); return; }
      clock.value += dt * (terrain.fx?.feel?.motion ?? 1);
      for (const [key, p] of pulses) if ((p.age += dt) >= (p.on ? PULSE.on : PULSE.off)) pulses.delete(key);
      towers.clear();
      for (const t of s.towers) towers.set(t.plotId, t);
      dead.clear();
      for (const p of s.plots ?? []) if (p.shut && !SET_KINDS.has(p.shut)) dead.add(p.id);
      const { aLink, aAlpha } = layer.mesh.geometry.attributes;
      let link = aLink, alpha = aAlpha;
      for (const [from, to] of links) {
        const a = sites.get(from), b = sites.get(to);
        // 판 내내 닫힌 터로 가는 줄은 없는 줄이다.
        if (!a || !b || dead.has(from) || dead.has(to)) continue;
        const pulse = pulses.size ? pulses.get([from, to].sort().join('/')) : undefined, full = linkState(towers.get(from), towers.get(to), partnerOf);
        // 빛이 건너오는 동안은 아직 놋쇠 줄이다.
        const state = pulse?.on && !pulse.keep && full === 'reso' ? 'ready' : full, look = LINK[state];
        const tint = pulse && !pulse.on ? warm.setHex(look.color).lerp(blue, 1 - pulse.age / PULSE.off) : look.color;
        const mine = selectedPlotId === from || selectedPlotId === to;
        this.states.push(state);
        const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz), span = length - 2 * LINK.gap;
        if (span <= 0) continue;
        const ux = dx / length, uz = dz / length, yaw = Math.atan2(dx, dz), width = look.width * (mine ? LINK.picked : 1);
        const shown = Math.min(1, look.alpha * (mine ? LINK.picked : selectedPlotId != null ? LINK.others : 1));
        // 평지끼리는 한 토막이면 된다. 언덕 쪽 끝만 비탈을 따라 나눈다.
        cuts.length = 0;
        cuts.push(0);
        if (a.high) for (const d of SLOPE) if (d < span) cuts.push(d);
        if (b.high) for (let i = SLOPE.length - 1; i >= 0; i--) if (span - SLOPE[i] > cuts.at(-1)) cuts.push(span - SLOPE[i]);
        cuts.push(span);
        for (let i = 0; i + 1 < cuts.length; i++) {
          const d0 = cuts[i], d1 = cuts[i + 1], g0 = LINK.gap + d0, g1 = LINK.gap + d1;
          const x0 = a.x + ux * g0, z0 = a.z + uz * g0, x1 = a.x + ux * g1, z1 = a.z + uz * g1;
          const y0 = terrain.height(x0, z0), y1 = terrain.height(x1, z1), run = d1 - d0, rise = y1 - y0;
          const n = layer.add(place((x0 + x1) / 2, (y0 + y1) / 2 + LINK.lift, (z0 + z1) / 2, width * 2, 1, Math.hypot(run, rise), yaw, -Math.atan2(rise, run)), tint);
          if (link !== layer.mesh.geometry.attributes.aLink) ({ aLink: link, aAlpha: alpha } = layer.mesh.geometry.attributes);
          link.setXYZW(n, d0, d1, span, state === 'reso' ? 2 : state === 'ready' ? 1 : 0);
          alpha.setX(n, shown);
        }
        if (pulse?.on) {
          const k = pulse.age / PULSE.on, head = span * k, start = pulse.from === from, tail = Math.max(0, head - 1.9), put = d => { const g = LINK.gap + (start ? d : span - d); return [a.x + ux * g, a.z + uz * g]; };
          const [x0, z0] = put(tail), [x1, z1] = put(head), y0 = terrain.height(x0, z0), y1 = terrain.height(x1, z1), run = Math.max(0.05, head - tail);
          const n = layer.add(place((x0 + x1) / 2, (y0 + y1) / 2 + LINK.lift + 0.02, (z0 + z1) / 2, LINK.reso.width * 3.1, 1, Math.hypot(run, y1 - y0), Math.atan2(x1 - x0, z1 - z0), -Math.atan2(y1 - y0, run)), LINK.reso.color);
          if (link !== layer.mesh.geometry.attributes.aLink) ({ aLink: link, aAlpha: alpha } = layer.mesh.geometry.attributes);
          link.setXYZW(n, 0, run, run + 0.35, 2);
          alpha.setX(n, 1);
        }
      }
      layers.flush();
    },
    reset() { pulses.clear(); layers.clear(); map = null; links = []; },
    dispose() { layers.dispose(); },
  };
}
