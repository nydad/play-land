// 그린 롤러코스터(src/track.js) 검사. 브라우저 없이: node tests/track.mjs
// - 아무렇게나 그린 선 200개가 늘 닫힌 매끈한 궤도가 된다: 눈밭 안, 역 앞은 곧고 낮게, 급하게 꺾이거나 솟지 않고, 겹치는 곳은 한 층 뜬다
// - 저장한 정수 배열로 다시 지으면 같은 궤도다. 망가진 저장은 기본 궤도로 선다
import { Drawer, FIELD, PRESET, Path, STATION, TRACK, buildTrack, packLine } from '../src/track.js';

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ` — ${detail}` : ''}`);
};

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// 손버릇 다섯: 이리저리 바꾸는 손, 한쪽으로만 도는 손, 갈겨쓰는 손, 놓고 있는 손, 큰 고리를 그리는 손
function draw(seed) {
  const r = rng(seed * 7919 + 13);
  const kind = seed % 5;
  const d = new Drawer();
  const dt = 1 / 30;
  let a = r() * 6.28;
  let mag = 1;
  let t = 0;
  let hoop = 2 + r() * 2;
  const spin = (r() < 0.5 ? -1 : 1) * (0.7 + r() * 2);
  while (!d.done && d.t < 40) {
    t -= dt;
    if (kind === 0 && t <= 0) {
      a = r() * 6.28;
      mag = r() < 0.2 ? 0 : 0.5 + r() * 0.5;
      t = 0.4 + r() * 1.6;
    } else if (kind === 1) a += spin * dt;
    else if (kind === 2 && t <= 0) {
      a += (r() - 0.5) * 6;
      t = 0.1 + r() * 0.35;
    } else if (kind === 3) mag = 0;
    else if (kind === 4) a += Math.sign(spin) * 0.62 * dt;
    d.step(dt, Math.sin(a) * mag, Math.cos(a) * mag);
    if (d.t > hoop && !d.homing) {
      d.hill();
      hoop += 2 + r() * 3;
    }
  }
  return d;
}

const O = {};
function inspect(T) {
  const bad = [];
  const P = T.path;
  const at = (i) => [P.p[i * 3], P.p[i * 3 + 1], P.p[i * 3 + 2]];
  const a = at(0);
  const z = at(P.n);
  if (Math.hypot(a[0] - z[0], a[1] - z[1], a[2] - z[2]) > 0.02) bad.push('안 닫힘');
  P.dir(0, O);
  if (O.x < 0.98 || Math.hypot(a[0] - STATION.x, a[2] - STATION.z) > 0.35) bad.push('역 자리·방향');
  if (Math.abs(a[1] - TRACK.base) > 0.12) bad.push(`역 높이 ${a[1].toFixed(2)}`);
  if (P.length < TRACK.minLen * 0.97 || P.length > 150) bad.push(`길이 ${P.length.toFixed(0)}`);
  let minR = Infinity;
  let slope = 0;
  let near = Infinity;
  for (let i = 0; i < P.n; i++) {
    const [x, y, q] = at(i);
    if (![x, y, q].every(Number.isFinite)) bad.push('NaN');
    if (x < FIELD.x0 || x > FIELD.x1 || q < FIELD.z0 || q > FIELD.z1) bad.push(`눈밭 밖 ${x.toFixed(1)},${q.toFixed(1)}`);
    if (y < 0.9 || y > TRACK.top + 0.2) bad.push(`높이 ${y.toFixed(1)}`);
    minR = Math.min(minR, 1 / Math.max(1e-6, Math.abs(P.bend(i * P.ds, 0.75))));
    P.dir(i * P.ds, O);
    slope = Math.max(slope, Math.abs(O.y));
    // 역 지붕(x -1.6~6.6, z 36.3까지) 앞에는 역에 드나드는 곧은 길뿐이다
    const s = i * P.ds;
    if (s > 9 && s < P.length - 9 && x > -2.2 && x < 7.2 && q < 37.6) bad.push(`역 앞 ${s.toFixed(0)}`);
  }
  for (let i = 0; i < P.n; i += 2) {
    for (let j = i + 2; j < P.n; j += 2) {
      const d = Math.min((j - i) * P.ds, P.length - (j - i) * P.ds);
      if (d < 6) continue;
      const [x0, y0, z0] = at(i);
      const [x1, y1, z1] = at(j);
      if (Math.hypot(x0 - x1, z0 - z1) < 1.1) near = Math.min(near, Math.abs(y0 - y1));
    }
  }
  if (minR < TRACK.minR * 0.86) bad.push(`굽이 ${minR.toFixed(2)}`);
  if (slope > 0.62) bad.push(`비탈 ${slope.toFixed(2)}`);
  if (near < 1.6) bad.push(`겹침 ${near.toFixed(2)}`);
  if (T.posts.length < 10) bad.push(`기둥 ${T.posts.length}`);
  return { bad: [...new Set(bad)], minR, slope, near, top: Math.max(...P.p.filter((_, i) => i % 3 === 1)) };
}

const fails = [];
let preset = 0;
let crossed = 0;
let slow = 0;
let longest = 0;
for (let i = 0; i < 200; i++) {
  const d = draw(i);
  longest = Math.max(longest, d.t);
  const line = packLine(d.pts, d.hills);
  const t0 = performance.now();
  const T = buildTrack(line);
  slow = Math.max(slow, performance.now() - t0);
  if (T.preset) preset++;
  const r = inspect(T);
  if (r.near < Infinity) crossed++;
  if (r.bad.length) fails.push(`${i}: ${r.bad.slice(0, 3).join(' · ')}`);
}
check('아무렇게나 그린 선 200개가 모두 제대로 된 궤도가 된다', fails.length === 0, fails.slice(0, 6).join(' / ') || `겹친 궤도 ${crossed}, 기본 궤도로 바뀐 것 ${preset}, 가장 느린 것 ${slow.toFixed(0)}ms`);
check('그린 선은 거의 늘 그대로 선다(기본 궤도로 바뀌는 것은 열에 하나 아래)', preset < 20, String(preset));
check('그리기는 저절로 끝난다', longest < TRACK.time + 3, `${longest.toFixed(1)}초`);

const P = buildTrack(PRESET);
const pr = inspect(P);
check('기본 궤도', pr.bad.length === 0 && pr.near < Infinity, pr.bad.join(' · ') || `길이 ${P.path.length.toFixed(0)}, 꼭대기 ${pr.top.toFixed(1)}`);

const d = draw(0);
const line = packLine(d.pts, d.hills);
const A = buildTrack(line);
const B = buildTrack(JSON.parse(JSON.stringify(line)));
check('저장했다 다시 지어도 같은 궤도', A.path.n === B.path.n && A.path.p.every((v, i) => v === B.path.p[i]) && line.every(Number.isInteger), `점 ${line.length / 3}`);
const broken = [null, undefined, [], [1, 2, 3], 'x', new Array(60).fill(0), new Array(60).fill(NaN), Array.from({ length: 90 }, (_, i) => i * 1e5), new Array(61).fill(5)];
check('망가진 저장은 기본 궤도로', broken.every((b) => buildTrack(b).preset));

const open = new Path([[0, 0, 0], [4, 1, 0], [9, 0, 5], [9, 0, 12]]);
open.at(1e9, O);
check('열린 길은 끝에 머문다', Math.hypot(O.x - 9, O.y, O.z - 12) < 0.01 && open.length > 14);

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} 통과`);
process.exit(failed ? 1 : 0);
