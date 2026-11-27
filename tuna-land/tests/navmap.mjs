// 걷기 가능 지도를 ASCII로 찍어 갇히는 주머니(도달 불가 빈칸)를 찾는다.
// 해금을 UNLOCKS 순서대로 하나씩 열면서 매 단계마다 발판·버튼·더미·판매대·돈자리·요리 마당·주문 썰매의
// 설 자리가 시작점에서 닿는지, 함께 보이는 패드끼리 겹치지 않는지 확인한다.
// node tests/navmap.mjs [지도를 찍을 단계, 기본=마지막]
import { createRequire } from 'node:module';
import path from 'node:path';
import { quietNet } from './offline.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = quietNet(await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }));
let stages;
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 400, height: 700 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  // 1.5MB 한 파일: 다른 브라우저가 여럿 돌면 30초(기본) 안에 못 열 때가 있다
  await page.goto('file://' + path.resolve('dist/index.html') + '?nosave&nofx&fixed', { timeout: 600000 });
  await page.waitForFunction(() => window.tunaDock, null, { timeout: 600000 });
  // 단계마다 준비 깃발(config STAGES ready: 준비 안 된 단계의 문은 뜨지 않는 것이 맞다). 페이지 안에서는 config를 못 부르니 넘긴다
  const { STAGES } = await import('../src/config.js');
  const READY = STAGES.map((S) => S.ready !== false);
  stages = await page.evaluate((READY) => {
    const g = window.tunaDock.game;
    g.ui.headless = true;
    const cs = 0.25;
    // z1: 요리 마당 남쪽 울타리(14.5) 너머까지. 10.5에서 자르면 마당이 통째로 안 보인다
    // x1: 2단계 부두 시장 동쪽 끝(초밥 바 카운터 x 30)까지, z0: 2단계 항구 부두의 북쪽 끝(z -12.2) 너머까지,
    // x0: 3단계 섬(참치 왕국) 서쪽 끝(마루 x -38) 너머까지, x1: 5단계 나라 항구 새 부두(x 30~38, 여객선 2호 싣는 칸 36.9) 너머까지,
    // z1: 4단계 ㄷ자 가판 남 주머니 손님 줄(z 14.2)·요리 마당 울타리(14.5) 너머까지
    const x0 = -38.5, x1 = 43.0, z0 = -12.5, z1 = 15.5;
    const nx = Math.round((x1 - x0) / cs) + 1;
    const nz = Math.round((z1 - z0) / cs) + 1;
    const R = 0.38;
    // 패드 한 변(pads.js SIZE)
    const PAD = 2.0;
    const snap = () => {
      const walk = [];
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) walk.push(g.walkable(x0 + i * cs, z0 + j * cs, R) ? 1 : 0);
      const idx = (x, z) => Math.round((z - z0) / cs) * nx + Math.round((x - x0) / cs);
      const reach = new Uint8Array(nx * nz);
      const s = idx(g.player.x, g.player.z);
      const q = [s];
      reach[s] = 1;
      while (q.length) {
        const k = q.pop();
        const i = k % nx, j = Math.floor(k / nx);
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ni = i + di, nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
          const qk = nj * nx + ni;
          if (!walk[qk] || reach[qk]) continue;
          reach[qk] = 1;
          q.push(qk);
        }
      }
      const grid = walk.map((w, k) => (w ? (reach[k] ? '.' : '?') : '#'));
      const mark = (x, z, ch) => {
        const k = idx(x, z);
        if (k >= 0 && k < grid.length) grid[k] = ch;
      };
      const bad = [];
      // 왕국 전에는 캠프 서쪽(섬·다리 자리)에 걸을 곳이 없다: 섬은 왕국을 열 때 솟는다
      if (!g.unlocked.has('kingdom')) {
        let west = 0;
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (walk[j * nx + i] && x0 + i * cs < -10.6) west++;
        if (west) bad.push(`walkable west of the camp before the kingdom (${west} cells)`);
      }
      const check = (name, x, z, rad = 0.8) => {
        let ok = false;
        for (let dz = -rad; dz <= rad; dz += cs) for (let dx = -rad; dx <= rad; dx += cs) {
          if (dx * dx + dz * dz > rad * rad) continue;
          if (reach[idx(x + dx, z + dz)]) ok = true;
        }
        if (!ok) bad.push(`${name} (${x.toFixed(2)},${z.toFixed(2)})`);
      };
      for (const n of g.nets) { mark(n.zone.x, n.zone.z, 'N'); check('net ' + n.line.id, n.zone.x, n.zone.z); }
      for (const l of g.lines) { mark(...l.source.stand, 'H'); check('heap ' + l.id, ...l.source.stand, 0.5); }
      for (const t of g.tables) { mark(...t.cfg.stand, 'T'); check('table ' + t.cfg.id, ...t.cfg.stand, 0.5); const c = t.cash.zone; mark(c.x, c.z, 'C'); check('cash ' + t.cfg.id, c.x, c.z); }
      mark(g.harpoon.zone.x, g.harpoon.zone.z, 'B');
      check('harpoon', g.harpoon.zone.x, g.harpoon.zone.z);
      // 요리 마당: 봇과 사람이 서는 자리(그릴 넣는 칸·꺼내는 칸, 요리사 오기 전 발판, 솥, 식당 창구 두 곳)
      const K = g.kitchen;
      if (K) {
        const st = K.stands;
        const spots = [['grill in', st.grillIn, 'g'], ['grill out', st.grillOut, 'G'], ['counter gui', st.counterGui, 'D'], ['counter jeon', st.counterJeon, 'D']];
        if (st.cookSpot) spots.push(['cook spot', st.cookSpot, 'f']);
        if (K.pot) spots.push(['pot in', st.potIn, 'p'], ['pot out', st.potOut, 'q']);
        for (const [name, xz, ch] of spots) {
          // 4단계 문부터 쉬는 곳(덮밥 창구 등)은 서는 자리가 없다(null)
          if (!xz) continue;
          mark(...xz, ch);
          check(name, ...xz, 0.5);
        }
      }
      if (g.orders) {
        mark(...g.orders.stand, 'S');
        check('order', ...g.orders.stand, 0.5);
      }
      // 2단계 부두 시장: 초밥 재료 칸·도마 발판(장인 전)·초밥 바 돈다발·해체쇼 돈다발
      const M = g.market;
      if (M && M.sushi) {
        const B = M.sushi;
        mark(...B.sink.stand, 'i');
        check('sushi in', ...B.sink.stand, 0.5);
        if (B.btn) {
          mark(B.btn.position.x, B.btn.position.z, 'k');
          check('sushi spot', B.btn.position.x, B.btn.position.z, 0.5);
        }
        mark(B.cash.zone.x, B.cash.zone.z, 'C');
        check('sushi cash', B.cash.zone.x, B.cash.zone.z);
      }
      if (M && M.stage) {
        mark(M.stage.cash.zone.x, M.stage.cash.zone.z, 'C');
        check('stage cash', M.stage.cash.zone.x, M.stage.cash.zone.z);
      }
      // 2단계 항구: 포장대 쟁반(w)·선반(x)·수출선 싣는 칸(L)·수출 돈다발. 사람이 다니는 큰길(3번 더미 북쪽 → 쟁반 → 포장대 남동쪽
      // 모서리 → 선반 → 싣는 칸)은 1.4 폭으로 비어 있어야 한다(길 가운데 점마다 반지름 0.7로 걸을 수 있나: 끝 0.8 안은 기계 곁이라 뺀다)
      const H = g.harbor;
      if (H) {
        mark(H.cash.zone.x, H.cash.zone.z, 'C');
        check('harbor cash', H.cash.zone.x, H.cash.zone.z);
        const P = H.packer;
        if (P) {
          mark(...P.sink.stand, 'w');
          check('packer in', ...P.sink.stand, 0.5);
          mark(...P.source.stand, 'x');
          check('packer out', ...P.source.stand, 0.5);
        }
        if (H.ship) {
          mark(...H.ship.sink.stand, 'L');
          check('ship load', ...H.ship.sink.stand, 0.5);
        }
        if (P && H.ship) {
          // 길 가운데 선: 3번 더미 북동쪽 → 쟁반 앞 → 포장대 남동쪽 모서리 밖 → 선반 앞 → 싣는 칸.
          // 시장 조 승진(promo2)의 부두 깔판이 싣는 칸 서쪽 끝(harbor.js PALLET_AT, 막는 자리 x 23.88~25.12 · z -11.82~-10.98)에 서면
          // 선반 → 싣는 칸 길은 깔판 동쪽(x 26)으로 비켜 간다: 곧은 사선은 깔판 남동쪽 모서리를 0.5 안으로 스친다(깔판은 큰길을 비키게 놓였다)
          const toLoad = H.pallet ? [[[24.35, -9.0], [26.0, -9.6]], [[26.0, -9.6], H.ship.sink.stand]] : [[[24.35, -9.0], H.ship.sink.stand]];
          const legs = [[[20.6, -5.6], [22.0, -7.1]], [[22.0, -7.1], [24.35, -7.1]], [[24.35, -7.1], [24.35, -9.0]], ...toLoad];
          for (const [a, c] of legs) {
            const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
            for (let s = 0.8; s <= len - 0.8; s += 0.2) {
              const x = a[0] + ((c[0] - a[0]) * s) / len;
              const z = a[1] + ((c[1] - a[1]) * s) / len;
              if (!g.walkable(x, z, 0.7)) {
                bad.push(`harbor walkway < 1.4 at (${x.toFixed(2)},${z.toFixed(2)})`);
                break;
              }
            }
          }
        }
      }
      // 3단계 왕국: 정어리 그물 발판(n)·정어리 상자(s)·먹이 칸(f)·해체 발판(c, 장인 전)·대뱃살 바 돈다발. 다리 가운데가 걸어서 닿는다.
      const KD = g.kingdom;
      if (KD) {
        check('bridge', -17, -1.6, 0.5);
        check('island floor', -29, -2, 0.5);
        if (KD.net) {
          mark(KD.net.zone.x, KD.net.zone.z, 'n');
          check('sardine net', KD.net.zone.x, KD.net.zone.z);
          mark(...KD.net.tub.source.stand, 's');
          check('sardine box', ...KD.net.tub.source.stand, 0.5);
        }
        for (const p of KD.pens) {
          if (!p) continue;
          mark(...p.sink.stand, 'f');
          check(`pen feed ${p.i + 1}`, ...p.sink.stand, 0.5);
        }
        if (KD.bar) {
          if (KD.bar.btn) {
            mark(KD.bar.btn.position.x, KD.bar.btn.position.z, 'c');
            check('block spot', KD.bar.btn.position.x, KD.bar.btn.position.z, 0.5);
          }
          mark(KD.bar.cash.zone.x, KD.bar.cash.zone.z, 'C');
          check('kingdom cash', KD.bar.cash.zone.x, KD.bar.cash.zone.z);
        }
        // 임금님 발판(r): 왕실 행차가 오는 동안·기다리는 동안만 뜬다(자리는 늘 같다). 서서 바치는 자리라 걸어서 닿아야 한다
        if (KD.royal) {
          const S = KD.royal.btn.position;
          mark(S.x, S.z, 'r');
          check('royal serve', S.x, S.z, 0.5);
        }
      }
      // 4~6단계: 모듈이 걸어서 닿아야 한다고 내놓은 자리(navSpots(): [{ name, x, z, r, ch }], 글자 기본 m)
      for (const m of g.modList()) {
        if (!m.navSpots) continue;
        for (const sp of m.navSpots()) {
          mark(sp.x, sp.z, sp.ch || 'm');
          check(sp.name, sp.x, sp.z, sp.r ?? 0.5);
        }
      }
      const shown = g.pads.filter((p) => p.visible && !p.done);
      // 패드는 2×2 네모 안에 서야 돈이 들어간다(Pad.inside): 그 안에 닿을 수 있는 칸이 있어야 한다.
      // (둘레 어딘가에 닿는 것만 봐서는 패드 안이 통째로 막혀 있어도 통과한다. 덮밥 솥 패드도 보이는 동안에는 아직 솥이 없다)
      const padReach = (p) => {
        for (let dz = -PAD / 2 + cs; dz < PAD / 2 - 1e-6; dz += cs) for (let dx = -PAD / 2 + cs; dx < PAD / 2 - 1e-6; dx += cs) if (reach[idx(p.x + dx, p.z + dz)]) return true;
        return false;
      };
      for (const p of shown) {
        mark(p.x, p.z, '$');
        if (!padReach(p)) bad.push(`pad ${p.def.id} (${p.x.toFixed(2)},${p.z.toFixed(2)})`);
      }
      // 함께 보이는 패드가 겹치면 서 있는 사람의 돈이 엉뚱한 패드로 간다(가까운 쪽만 받는다).
      // 딱 맞닿은 것(정확히 한 변)은 겹침이 아니다: 부동소수 오차로 걸리지 않게 조금 봐준다
      for (let a = 0; a < shown.length; a++) {
        for (let b = a + 1; b < shown.length; b++) {
          const A = shown[a], B = shown[b];
          if (Math.abs(A.x - B.x) < PAD - 1e-6 && Math.abs(A.z - B.z) < PAD - 1e-6) bad.push(`pad overlap ${A.def.id}×${B.def.id}`);
        }
      }
      mark(g.player.x, g.player.z, 'P');
      const rows = [];
      for (let j = 0; j < nz; j++) rows.push(grid.slice(j * nx, (j + 1) * nx).join(''));
      return { rows, bad, pockets: walk.reduce((a, w, k) => a + (w && !reach[k] ? 1 : 0), 0) };
    };
    const out = [{ id: '(start)', ...snap() }];
    // 단계 순서 = UNLOCKS 배열 순서(g.pads가 UNLOCKS를 그 순서대로 만든다). 배열은 선행 해금이 늘 앞에 오게 짜여 있다:
    // 그게 깨지면 아직 없는 설비에 붙이다 터질 수 있으니 그 단계를 실패로 적는다
    for (const pad of g.pads) {
      const id = pad.def.id;
      const missing = pad.def.requires.filter((r) => !g.unlocked.has(r));
      // 앞 단계 끝 뒤 다음 단계 문(3단계 참치 왕국·4단계 참치 파티·5단계 참치 나라·6단계 참치 페스티벌 패드)이 보통 패드로 떠서 그 안에 닿는지 본다
      // (아래 snap이 보이는 패드를 다 본다). 앞 단계 카드는 본 것으로 친다(1~3단계는 game 칸, 4~6단계는 game.lateSeen[n])
      const DOORS = { kingdom: ['expoSeen', 3], partygate: ['coroSeen', 4], nationgate: [4, 5], festgate: [5, 6] };
      if (DOORS[id]) {
        const [seen, n] = DOORS[id];
        if (typeof seen === 'number') g.lateSeen[seen] = true;
        else g[seen] = true;
        g.started = true;
        g.simulate(0.2);
        const s = snap();
        // 준비 안 된 단계(4·5단계 갈래가 끝나기 전)의 문은 뜨지 않는 것이 맞다
        if (!pad.visible && READY[n - 1]) s.bad.unshift(`stage-${n} door (${id} pad) did not appear after the stage ${n - 1} finale`);
        if (pad.visible && !READY[n - 1]) s.bad.unshift(`stage-${n} door (${id} pad) appeared although stage ${n} is not ready`);
        out.push({ id: n === 3 ? '(door)' : `(door${n})`, ...s });
      }
      g.unlock(id, false);
      const s = snap();
      if (missing.length) s.bad.unshift(`order: ${id} before ${missing.join(',')}`);
      out.push({ id, ...s });
    }
    return out;
  }, READY);
} finally {
  await browser.close();
}
const show = process.argv[2] != null ? Number(process.argv[2]) : stages.length - 1;
let fails = 0;
stages.forEach((s, i) => {
  // 주머니 수가 앞 단계보다 늘면 새 장애물이 바닥을 갈랐다는 뜻이다(실패는 아니지만 눈에 띄게 적는다)
  const prev = i ? stages[i - 1].pockets : s.pockets;
  const jump = s.pockets > prev ? ` (+${s.pockets - prev})` : '';
  console.log(`${String(i).padStart(2)} ${s.id.padEnd(9)} pockets ${String(s.pockets).padStart(3)}${jump.padEnd(7)} ${s.bad.length ? 'UNREACHABLE/BAD: ' + s.bad.join(', ') : 'ok'}`);
  fails += s.bad.length;
});
console.log(`\nmap after stage ${show} (${stages[show].id}) — x -38.5→43.0, z -12.5(top)→15.5(bottom), cell 0.25`);
console.log("legend: # wall  . reachable  ? pocket  P player  N net  H heap  T table  C cash  B harpoon  $ pad  g/G grill in/out  f cook spot / pen feed  p/q pot in/out  D counter  S order  i sushi in  k sushi spot  w/x packer in/out  L ship load  n sardine net  s sardine box  c block spot  r royal serve  J stage-3 door  m/n/v stage-4~6 module spot");
for (const r of stages[show].rows) console.log(r);
if (errors.length) console.log('page errors', errors.length, errors.slice(0, 5));
console.log(fails || errors.length ? `FAIL ${fails + errors.length}` : 'PASS');
process.exit(fails || errors.length ? 1 : 0);
