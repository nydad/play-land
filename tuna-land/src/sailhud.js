// 항해의 화면 글: 시계, 무게와 먹이 막대, 연속, 거인의 하트, 한 줄 말, 물 위에 뜨는 숫자, 화면 밖 떼를 가리키는 지느러미.
// 캠프의 글은 body.sailing 동안 쉰다(sail.css). 값이 바뀐 것만 DOM에 쓴다.
import * as THREE from 'three';
import './css/sail.css';

const FIN = '<svg viewBox="0 0 40 40"><path d="M6 31C10 17 19 8 32 5c-3 8-3 17 2 26-9-4-19-4-28 0z"/></svg>';
const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2.5 12 2.5 8.3 2.5 5.3 4.8 3 7.6 3c1.8 0 3.400 1 4.400 2.500C13 4 14.600 3 16.400 3c2.800 0 5.100 2.300 5.100 5.300 0 3.700-2.500 7.200-9.500 12.700z"/></svg>';
const _v = new THREE.Vector3();

export class SailHud {
  constructor(game) {
    this.g = game;
    const el = document.createElement('div');
    el.id = 'sail';
    el.innerHTML = `<div class="s-top"><div class="s-clock"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18"/><circle class="run" cx="22" cy="22" r="18" pathLength="100"/></svg><b></b></div>
<div class="s-kg"><div class="s-num"><b>0</b><i>kg</i></div><div class="s-bar"><em></em></div></div><div class="s-chain"></div></div>
<div class="s-hearts"></div><div class="s-say"></div><div class="s-world"></div><div class="s-fins">${`<div class="s-fin">${FIN}</div>`.repeat(3)}</div>`;
    document.body.appendChild(el);
    this.el = el;
    const q = (s) => el.querySelector(s);
    this.clock = q('.s-clock');
    this.sec = q('.s-clock b');
    this.ring = q('.run');
    this.num = q('.s-num b');
    this.unit = q('.s-num i');
    this.kgBox = q('.s-kg');
    this.bar = q('.s-bar');
    this.fill = q('.s-bar em');
    this.chain = q('.s-chain');
    this.hearts = q('.s-hearts');
    this.sayEl = q('.s-say');
    this.world = q('.s-world');
    this.fins = [...el.querySelectorAll('.s-fin')];
    this.was = {};
    this.pops = [];
    this.kg = 0;
    this.top = 96; // 물 위의 글이 올라가는 끝
    this.sayT = 0;
    this.live = new Set();
  }

  // 같은 값이면 건드리지 않는다
  put(key, v, fn) {
    if (this.was[key] === v) return;
    const old = this.was[key];
    this.was[key] = v;
    fn(v, old);
  }

  show(on) {
    this.el.classList.toggle('on', on);
    this.el.classList.remove('done');
    document.body.classList.toggle('sailing', on);
    if (on) return;
    this.clear();
    this.world.textContent = '';
    this.was = {};
    this.kg = 0;
    this.kgBox.style.transform = '';
    for (const f of this.fins) f.style.opacity = 0;
  }

  // 배가 닿았다: 캠프의 글을 돌려준다(떠오르는 글은 남는다)
  ashore() {
    this.el.classList.add('done');
    document.body.classList.remove('sailing');
  }

  clear() {
    this.pops.length = 0;
    this.say('', 0);
  }

  // 한 번에 한 줄만 띄운다
  say(text, sec = 2.4, cls = '') {
    this.sayT = sec;
    this.sayEl.className = `s-say ${text ? 'on' : ''} ${cls}`;
    if (text) this.sayEl.textContent = text;
  }

  // 물 위 (x, y, z)에 떠오르는 글. tier가 클수록 크다
  pop(x, y, z, html, cls = '', sec = 1.1) {
    const el = document.createElement('div');
    el.className = `s-pop ${cls}`;
    el.innerHTML = html;
    this.world.appendChild(el);
    const o = { el, x, y, z, t: 0, sec, half: el.offsetWidth / 2 + 10, tall: el.offsetHeight / 2, up: 0 };
    // 막 뜬 글과 겹치면 그 위로 비켜선다
    const at = this.g.ui.project(_v.set(x, y, z));
    const [px, py] = [at.x, at.y];
    for (const q of this.pops) {
      if (q.t > 1) continue;
      const b = this.g.ui.project(_v.set(q.x, q.y + q.t * 0.9, q.z));
      const gap = q.tall + o.tall;
      if (Math.abs(b.x - px) < q.half + o.half - 20 && Math.abs(b.y - q.up - (py - o.up)) < gap) o.up = py - (b.y - q.up) + gap;
    }
    this.pops.push(o);
    if (this.pops.length > 14) this.pops.shift().el.remove();
  }

  // 자리에 붙어 있는 이름표(문·상자·마릿수). 부르지 않은 프레임에 사라진다
  tag(key, x, y, z, html, cls = '') {
    this.live.add(key);
    let o = this.was[`tag-${key}`];
    if (!o) {
      o = this.was[`tag-${key}`] = { el: document.createElement('div'), html: null, cls: null };
      this.world.appendChild(o.el);
    }
    if (o.cls !== cls) o.el.className = `s-tag ${(o.cls = cls)}`;
    if (o.html !== html) o.el.innerHTML = o.html = html;
    this.place(o.el, x, y, z, 58);
    // 화면 밖의 것은 어느 쪽인지 화살촉을 달고, 끝에 몰린 이름표끼리는 한 줄씩 내려 겹치지 않는다
    const W = this.g.width;
    const p = this.g.ui.project(_v.set(x, y, z));
    o.x = Math.max(58, Math.min(W - 58, p.x));
    o.y = Math.max(this.top, p.y);
    o.el.classList.toggle('east', p.x > W);
    o.el.classList.toggle('west', p.x < 0);
    for (const k of this.live) {
      const q = this.was[`tag-${k}`];
      if (!q || q === o || Math.abs(q.x - o.x) > 90 || Math.abs(q.y - o.y) > 40) continue;
      o.y = q.y + 40;
      o.el.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-50%)`;
    }
  }

  place(el, x, y, z, half, up = 0) {
    const p = this.g.ui.project(_v.set(x, y, z));
    // 화면 끝에서 잘리지 않게 붙잡는다
    const px = Math.max(half, Math.min(this.g.width - half, p.x));
    el.style.transform = `translate(${px.toFixed(1)}px,${Math.max(this.top, p.y - up).toFixed(1)}px) translate(-50%,-50%)`;
  }

  // v: 항해
  update(dt, v) {
    const g = this.g;
    const full = v.state === 'giant' ? v.clockFull : v.deep ? 40 : 60;
    const show = v.playing || v.state === 'reveal' || v.state === 'out';
    this.put('clockOn', show && v.state !== 'reveal' && !v.grand, (on) => this.clock.classList.toggle('off', !on));
    this.put('sec', Math.max(0, Math.ceil(v.clock)), (s) => (this.sec.textContent = s));
    this.put('ring', Math.round(Math.min(1, v.clock / full) * 200) / 2, (k) => (this.ring.style.strokeDashoffset = 100 - k));
    this.put('late', v.playing && !v.grand && v.clock < 10, (on) => this.clock.classList.toggle('late', on));
    // 무게는 굴러 올라간다
    const kg = v.grand ? v.gauge : v.kg; // 개장의 밤은 마릿수로 센다
    const d = kg - this.kg;
    this.put('unit', v.grand ? '마리' : 'kg', (s) => (this.unit.textContent = s));
    this.kg = Math.abs(d) < 0.6 ? kg : this.kg + d * Math.min(1, dt * 11);
    this.put('kg', Math.round(this.kg), (n, old) => {
      this.num.textContent = n.toLocaleString('en-US');
      if (n > (old || 0)) this.bump = 1;
    });
    this.bump = Math.max(0, (this.bump || 0) - dt * 5);
    this.put('bump', Math.round(this.bump * 20), (k) => (this.kgBox.style.transform = k ? `scale(${1 + k * 0.006})` : ''));
    const need = v.barNeed();
    this.put('barOn', need > 0 && v.state !== 'giant', (on) => this.bar.classList.toggle('off', !on));
    if (need) this.put('bar', Math.round(Math.min(1, v.barNow() / need) * 100), (k) => (this.fill.style.width = `${k}%`));
    this.put('full', need > 0 && v.barNow() >= need * 0.8, (on) => this.bar.classList.toggle('near', on));
    this.put('chain', v.chain >= 2 ? v.chain : 0, (n, old) => {
      this.chain.className = `s-chain ${n ? 'on' : ''} ${n > (old || 0) ? (n % 2 ? 'a' : 'b') : ''}`;
      if (n) this.chain.innerHTML = `연속 <b>${n}</b><u></u>`;
    });
    if (v.chain >= 2) this.put('chainT', Math.round((v.chainT / 8) * 40), (k) => (this.chain.lastChild.style.transform = `scaleX(${k / 40})`));
    const F = v.state === 'giant' ? v.fight : null;
    this.put('giant', !!F, (on) => this.el.classList.toggle('giant', on));
    this.put('hearts', F ? `${F.hearts || 0}/${v.heartNeed}` : '', (s) => {
      const [n, m] = s ? s.split('/').map(Number) : [0, 0];
      this.hearts.innerHTML = Array.from({ length: m }, (_, i) => `<span class="${i < n ? 'on' : ''}">${HEART}</span>`).join('');
      // 거인은 화면 위까지 닿는다: 막대와 숫자가 하트와 '연속' 딱지를 덮지 않게 그 밑에서 멈춘다
      this.top = s ? this.hearts.offsetTop + 94 : 96;
    });
    if (this.sayT > 0 && (this.sayT -= dt) <= 0) this.say('', 0);
    // 물 위의 글
    let w = 0;
    for (const p of this.pops) {
      p.t += dt;
      if (p.t > p.sec) {
        p.el.remove();
        continue;
      }
      this.pops[w++] = p;
      this.place(p.el, p.x, p.y + p.t * 0.9, p.z, p.half, p.up);
      p.el.style.opacity = Math.min(1, (p.sec - p.t) * 4);
    }
    this.pops.length = w;
    for (const k of Object.keys(this.was)) {
      if (!k.startsWith('tag-') || this.live.has(k.slice(4))) continue;
      this.was[k].el.remove();
      delete this.was[k];
    }
    this.live.clear();
    // 화면 밖의 떼와 거인의 빛나는 자리: 가장자리의 작은 지느러미
    const W = g.width;
    const H = g.height;
    let n = 0;
    const spot = v.fight && v.fight.spot;
    const far = spot ? [spot] : v.state === 'hunt' && !v.teach ? v.fish.list : [];
    for (const s of far) {
      if (n > 2 || s.k === 'flyer') continue;
      const p = g.ui.project(_v.set(s.x, 0, s.z));
      if (p.x > -24 && p.x < W + 24 && p.y > 20 && p.y < H + 24) continue;
      const f = this.fins[n++];
      const x = Math.max(26, Math.min(W - 26, p.x));
      const y = Math.max(128, Math.min(H - 40, p.y));
      f.style.opacity = 1;
      f.className = `s-fin ${spot ? 'spot' : s.k === 'gold' ? 'gold' : ''}`;
      f.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-50%) scaleX(${p.x < W / 2 ? -1 : 1})`;
    }
    for (; n < 3; n++) this.fins[n].style.opacity = 0;
  }
}
