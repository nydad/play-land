// 화면 조각들: 보이기·숨기기, 떠오르는 글씨, 스테이지 지도, 가게(썰매 그림은 WebGL로 한 번 그려 둔다).
import * as THREE from 'three';
import { STAGES, WORLDS } from './sim/stages.js';
import { critterModel, SLEDS, sledModel } from './render/models.js';
import { endlessOpen, starCount, UPGRADES, unlocked } from './save.js';

export const $ = (id) => document.getElementById(id);
const SCREENS = ['title', 'map', 'shop', 'pause', 'result', 'fail'];
export const PLACE_TEXT = ['', '1등', '2등', '3등', '4등', '5등'];
const LOCK = '<svg viewBox="0 0 20 22" width="18" height="20" aria-hidden="true"><rect x="3" y="9" width="14" height="11" rx="3" fill="currentColor"/><path d="M6 9V6a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>';

export function show(name) {
  for (const s of SCREENS) $(s).hidden = s !== name;
}
export function hideAll() { show(null); }

let toastTimer = 0;
export function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 1800);
}

// 떠오르는 글씨(top: 화면 높이 비율)
// 같은 때 뜬 글씨끼리는 겹치지 않게 아래로 비킨다
const live = [];
export function popup(text, cls = '', top = 0.3) {
  const now = performance.now();
  for (let i = live.length - 1; i >= 0; i--) if (now - live[i].at > 1000) live.splice(i, 1);
  const gap = cls.includes('big') ? 0.075 : 0.055;
  let t = top;
  for (let n = 0; n < 6 && live.some((p) => Math.abs(p.top - t) < Math.max(gap, p.gap)); n++) t += gap;
  live.push({ top: t, gap, at: now });
  const el = document.createElement('div');
  el.className = `pop ${cls}`;
  el.textContent = text;
  el.style.top = `${Math.round(t * 100)}%`;
  $('popups').append(el);
  setTimeout(() => el.remove(), 1150);
}

export const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
export const stageLabel = (i) => `${STAGES[i].id} ${STAGES[i].name}`;

// ── 스테이지 지도
export function buildMap(save, onPick, current) {
  const root = $('worlds');
  root.textContent = '';
  $('map-stars').textContent = starCount(save);
  WORLDS.forEach((w, wi) => {
    const open = unlocked(save, wi * 5);
    const box = document.createElement('div');
    box.className = `world w${wi}${open ? '' : ' locked'}`;
    box.innerHTML = `<h3>${wi + 1}. ${w.name} <small>· ${w.time}</small></h3><p>${open ? w.line : '앞 세계를 끝내면 열려요'}</p>`;
    const grid = document.createElement('div');
    grid.className = 'stages';
    for (let k = 0; k < 5; k++) {
      const i = wi * 5 + k;
      const b = document.createElement('button');
      b.type = 'button';
      const can = unlocked(save, i);
      const bits = save.stars[i];
      b.className = `stage${save.cleared[i] ? ' done' : ''}${can ? '' : ' lock'}${i === current ? ' next' : ''}`;
      b.setAttribute('aria-label', `${STAGES[i].id} ${STAGES[i].name}${can ? '' : ' (잠김)'}`);
      b.innerHTML = `<span>${can ? STAGES[i].id : LOCK}</span><span class="dots">${[0, 1, 2].map((q) => `<i class="${bits & (1 << q) ? 'on' : ''}"></i>`).join('')}</span><span class="x">${save.best[i] ? PLACE_TEXT[save.best[i]] : ''}</span>`;
      if (can) b.addEventListener('click', () => onPick(i));
      grid.append(b);
    }
    box.append(grid);
    root.append(box);
  });
  const nextBtn = root.querySelector('.stage.next');
  if (nextBtn) requestAnimationFrame(() => nextBtn.scrollIntoView({ block: 'center' }));
}

// ── 썰매 그림: 작은 WebGL 캔버스에서 하나씩 찍어 둔다
let thumbs = null;
export function sledThumbs() {
  if (thumbs) return thumbs;
  thumbs = {};
  try {
    const w = 172, h = 100;
    const cv = document.createElement('canvas');
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(w, h, false);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#ffffff', '#8899bb', 1.4));
    const sun = new THREE.DirectionalLight('#ffffff', 1.4);
    sun.position.set(-2, 4, 3);
    scene.add(sun);
    const cam = new THREE.PerspectiveCamera(30, w / h, 0.1, 50);
    cam.position.set(2.5, 1.9, -2.6);
    cam.lookAt(0, 0.55, 0.05);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    const cm = critterModel('otter');
    const otter = new THREE.Group();
    otter.add(new THREE.Mesh(cm.body, mat));
    for (const side of [-1, 1]) {
      const a = new THREE.Mesh(cm.arm, mat);
      a.position.set(side * cm.shoulder[0], cm.shoulder[1], cm.shoulder[2]);
      a.rotation.set(-0.35, 0, side * 0.3);
      otter.add(a);
    }
    if (cm.flap) {
      const f = new THREE.Mesh(cm.flap, mat);
      f.position.set(...cm.flapAt);
      f.rotation.x = -0.5;
      otter.add(f);
    }
    scene.add(otter);
    for (const s of SLEDS) {
      const m = sledModel(s.id);
      const parts = [];
      if (m.base) parts.push(new THREE.Mesh(m.base, mat));
      if (m.glow) parts.push(new THREE.Mesh(m.glow, glow));
      for (const p of parts) scene.add(p);
      otter.position.y = m.y;
      r.setClearColor(0x000000, 0);
      r.render(scene, cam);
      thumbs[s.id] = cv.toDataURL('image/png');
      for (const p of parts) scene.remove(p);
    }
    r.dispose();
    r.forceContextLoss();
  } catch {
    // WebGL이 하나 더 안 되면 그림 없이
  }
  return thumbs;
}

// ── 가게
export function buildShop(save, { onSled, onUp, armed }) {
  $('shop-shells').textContent = fmt(save.shells);
  const pics = sledThumbs();
  const stars = starCount(save);
  const grid = $('shop-sleds');
  grid.textContent = '';
  for (const s of SLEDS) {
    const own = save.owned.includes(s.id) || (s.stars && stars >= s.stars);
    const sel = save.sled === s.id;
    const can = own || (s.price !== undefined && save.shells >= s.price);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `sled${sel ? ' sel' : ''}${can ? '' : ' cant'}`;
    const price = sel ? '<span class="price own">타는 중</span>'
      : own ? '<span class="price own">고르기</span>'
        : s.stars ? `<span class="price"><i class="ico-star"></i>${stars}/${s.stars}</span>`
          : armed === s.id ? '<span class="price">한 번 더 누르면 사요</span>'
            : `<span class="price"><i class="ico-shell"></i>${fmt(s.price)}</span>`;
    b.innerHTML = `<img class="pic" alt="" src="${pics[s.id] || ''}"><b>${s.name}</b><small>${s.line}</small>${price}`;
    b.addEventListener('click', () => onSled(s, own, can));
    grid.append(b);
  }
  const ups = $('shop-ups');
  ups.textContent = '';
  for (const [key, u] of Object.entries(UPGRADES)) {
    const lv = save.up[key];
    const max = lv >= u.prices.length;
    const price = max ? 0 : u.prices[lv];
    const row = document.createElement('div');
    row.className = 'up';
    row.innerHTML = `<b>${u.name} <small>${u.unit(u.levels[lv])}${max ? '' : ` → ${u.unit(u.levels[lv + 1])}`}</small></b><small>${u.line}</small><span class="lv">${u.prices.map((_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</span>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn primary';
    btn.disabled = max || save.shells < price;
    btn.innerHTML = max ? '최고' : `<i class="ico-shell"></i> ${fmt(price)}`;
    btn.addEventListener('click', () => onUp(key, price));
    row.append(btn);
    ups.append(row);
  }
}

export function titleInfo(save, nextIndex) {
  $('title-shells').textContent = fmt(save.shells);
  $('title-stars').textContent = starCount(save);
  $('play-sub').textContent = stageLabel(nextIndex);
  const open = endlessOpen(save);
  $('btn-endless').classList.toggle('locked', !open);
  $('endless-sub').textContent = open ? (save.endless ? `최고 ${fmt(save.endless)} m` : '어디까지 갈 수 있을까?') : '1-5를 깨면 열려요';
  for (const id of ['btn-sfx', 'btn-sfx2']) $(id).setAttribute('aria-pressed', String(save.sfx));
  for (const id of ['btn-music', 'btn-music2']) $(id).setAttribute('aria-pressed', String(save.music));
}
