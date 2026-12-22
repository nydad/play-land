// 구역 H: 더미 고르기 — 대왕 참치 고기 나누기·나눔 일꾼·대왕 참치 다시 열기.
// - 해체 고기: 조각마다 (수 + 오는 몫)/상한이 가장 낮은 더미(같으면 앞 번호), 다 찼으면 그 라인 밀린 몫. 황금은 더미마다 고르게.
//   알림 '스테이크가 모자란 더미로 쏟아졌어요'. 저장 접기(foldPending)도 같은 규칙
// - 나눔 일꾼: 길이 봇 걷기 격자(navgrid.js NavGrid)와 같다(칸·꺾이는 자리), 걷는 동안 장애물을 뚫지 않는다, 2단계 판에서 3분 안에
//   더미 차이(가장 많은 − 가장 적은)가 줄어든다(나눔 일꾼 없는 판보다), 같은 씨앗 두 판의 결정 기록이 같다, 나르는 중 저장·다시 열기
// - 대왕 참치: 출몰·해체 중 저장하고 다시 열어도 다음 출몰이 다시 안 열었을 때보다 일찍 오지 않는다(맴돌기·끌려 나오기·해체·돌아가기)
import { UNLOCKS, LAST_STEP1 } from '../../src/config.js';

export const title = 'H. 더미 고르기(대왕 참치 고기 · 나눔 일꾼)';

// 2단계 항구 앞까지(시장 ~ 일꾼 3호·관광 썰매·쌍집게). 나눔 일꾼은 따로
const STAGE2 = UNLOCKS.filter((u) => u.step > LAST_STEP1 && u.step < UNLOCKS.find((v) => v.id === 'harbor').step && u.id !== 'hauler').map((u) => u.id);

// 씨앗 난수(mulberry32)와 프레임 멈춤: 같은 씨앗이면 같은 판
const seedScript = (seed) =>
  `(() => { let a = ${seed} >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const raf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (fn) => (n++ === 0 ? raf(fn) : 0); try { localStorage.setItem('tuna-dock-muted', '1'); } catch {} })();`;

// 검사 손잡이(페이지 안): 더미 수 맞추기, 2단계 판 짓기
const HELPERS = `window.__h = {
  setHeap(g, i, n) {
    const h = g.lines[i].laser.heap;
    while (h.count > n) g.pools.release(h.take());
    while (h.count < n) { const m = g.pools.steak(false); g.scene.add(m); h.add(m, { instant: true }); }
  },
  setHeaps(g, list) { list.forEach((n, i) => this.setHeap(g, i, n)); for (const l of g.lines) l.backlog.length = 0; },
  counts(g) { return g.lines.map((l) => l.laser.heap.count); },
  golds(g) { return g.lines.map((l) => l.laser.heap.items.filter((m) => m.userData.gold).length); },
  backlogs(g) { return g.lines.map((l) => l.backlog.length); },
  stage2(T, ids, hauler) {
    const g = T.game;
    g.ui.headless = true;
    T.start();
    T.jump(2);
    // 나눔 일꾼은 3번 레이저와 같이 온다(묶음). 있는 판과 없는 판을 견주려고, 이미 있는 것으로 적어 두었다가 지운다: 묶음이 세우지 않는다
    g.unlocked.add('hauler');
    for (const id of ids) g.unlock(id, false);
    g.unlocked.delete('hauler');
    if (g.hauler) throw new Error('나눔 일꾼이 벌써 섰다');
    if (hauler) g.unlock('hauler', false);
    // 첫 대왕 참치는 이미 본 판(첫 출몰 문턱 없이)
    g.stats.giants = Math.max(1, g.stats.giants);
    if (g.giant) g.giant.gated = false;
    return g;
  },
};`;

export default async function ({ open, check }) {
  const boot = (seed, extra = '') => open('?nosave&nofx&fixed', seedScript(seed) + HELPERS + extra);

  // ───────────── 한 판: 해체 고기 나누기 → 나눔 일꾼 길·3분 → 나르는 중 저장(같은 씨앗으로 두 번) ─────────────
  // 같은 차례로 두 번 돌려 결정 기록을 견준다(두 번째 판은 첫 판과 같은 일만 한다)
  const scenario = async (page) => {
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const spill = await ev((ids) => {
      const T = window.tunaDock;
      const H = window.__h;
      const g = H.stage2(T, ids, false);
      const at = g.giant.land.clone();
      const out = {};
      const run = (heaps, extra) => {
        H.setHeaps(g, heaps);
        if (extra) extra();
        const c0 = H.counts(g);
        const g0 = H.golds(g);
        const b0 = H.backlogs(g);
        g.giant.spill(at.clone());
        return { d: H.counts(g).map((v, i) => v - c0[i]), gold: H.golds(g).map((v, i) => v - g0[i]), back: H.backlogs(g).map((v, i) => v - b0[i]) };
      };
      // 처음 해체(알림): 화면 알림을 실제로 띄워 본다
      g.ui.headless = false;
      g.ui.toastNow = null;
      g.ui.toastQueue.length = 0;
      g.firsts.delete('giant');
      g.firsts.delete('spill');
      out.split = run([60, 50, 50]);
      const tb = document.querySelector('#toast b');
      const ts = document.querySelector('#toast span');
      out.toast = [tb ? tb.textContent : '', ts ? ts.textContent : ''];
      out.firsts = [g.firsts.has('giant'), g.firsts.has('spill')];
      // 옛 저장에서 첫 해체를 이미 본 판: 처음 나뉘어 쏟아질 때 한 번 'spill'
      g.ui.toastNow = null;
      g.ui.toastQueue.length = 0;
      g.firsts.delete('spill');
      out.old = run([60, 50, 50]);
      const tb2 = document.querySelector('#toast b');
      const ts2 = document.querySelector('#toast span');
      out.toastOld = [tb2 ? tb2.textContent : '', ts2 ? ts2.textContent : '', g.firsts.has('spill')];
      g.ui.headless = true;
      // 한 더미가 가장 모자라면 다 그리로
      out.low = run([100, 10, 40]);
      // 밀린 몫도 오는 몫: 2번 더미에 18장 밀려 있으면 1·3번 더미로
      out.inbound = run([50, 50, 50], () => {
        for (let k = 0; k < 18; k++) g.lines[1].backlog.push(0);
      });
      // 다 찼으면 밀린 몫으로(라인마다 고르게)
      out.full = run([108, 108, 108]);
      // 저장 접기(foldPending): 해체 중인 대왕 참치 몫을 같은 규칙으로
      H.setHeaps(g, [60, 50, 50]);
      const G = g.giant;
      const st = G.state;
      G.state = 'cut';
      const lists = g.lines.map((l) => l.laser.heap.goldFlags());
      const before = lists.map((l) => l.length);
      const goldBefore = lists.map((l) => l.filter(Boolean).length);
      const gp = G.foldPending(lists);
      out.fold = { d: lists.map((l, i) => l.length - before[i]), gold: lists.map((l, i) => l.filter(Boolean).length - goldBefore[i]), steaks: gp && gp.steaks };
      // game.serialize가 foldPending을 부르나(통합 할 일: 1줄). 부르면 저장 몫도 견준다: 해체 중이 아닐 때 저장과의 차이(다른 접기는 같다)
      out.hooked = String(g.serialize).includes('foldPending');
      if (out.hooked) {
        const tot = (d) => d.heaps.map((h, i) => h.length + d.backlog[i].length);
        const d1 = tot(JSON.parse(JSON.stringify(g.serialize())));
        G.state = 'off';
        const d0 = tot(JSON.parse(JSON.stringify(g.serialize())));
        out.saveFold = d1.map((v, i) => v - d0[i]);
      }
      G.state = st;
      // 레이저는 제 더미만 채운다: 더미가 차면 참치를 받지 않고 멈춘다(다른 더미로 넘기지 않는다)
      H.setHeaps(g, [108, 20, 20]);
      const L = g.lines[0].laser;
      const c0 = H.counts(g);
      for (let k = 0; k < 60; k++) L.update(0.05, k * 0.05);
      out.laser = { own: g.lines.every((l) => l.laser.heap === l.source.stack), d: H.counts(g).map((v, i) => v - c0[i]), state: L.state };
      return out;
    }, STAGE2);

    // 나눔 일꾼: 길이 봇 걷기 격자와 같은가, 길 칸이 봇 격자에서 걸을 수 있나
    const routes = await ev(() => {
      const g = window.tunaDock.game;
      g.unlock('hauler', false);
      const Hl = g.hauler;
      Hl.update(1 / 30, 0);
      const ap = g.autopilot;
      if (!ap.nav) ap.update(0);
      g.input.override = null;
      ap.nav.rebuild();
      const nav = ap.nav;
      const out = { pairs: 0, same: 0, cells: 0, badCells: 0, badSeg: 0, lens: {} };
      for (let i = 0; i < g.lines.length; i++) {
        for (let j = 0; j < g.lines.length; j++) {
          if (i === j) continue;
          const a = Hl.standAt(i, j);
          const b = Hl.standAt(j, i);
          const mine = Hl.grid().find(a[0], a[1], b[0], b[1]);
          const bot = nav.find(a[0], a[1], b[0], b[1]);
          out.pairs++;
          if (mine && bot && JSON.stringify(mine) === JSON.stringify(bot)) out.same++;
          let px = a[0];
          let pz = a[1];
          let len = 0;
          for (const [x, z] of mine || []) {
            out.cells++;
            if (!nav.walk[nav.idx(x, z)]) out.badCells++;
            const d = Math.hypot(x - px, z - pz);
            for (let s = 0.1; s < d; s += 0.1) if (!g.walkable(px + ((x - px) * s) / d, pz + ((z - pz) * s) / d, 0.36)) out.badSeg++;
            len += d;
            px = x;
            pz = z;
          }
          out.lens[`${i}>${j}`] = +len.toFixed(1);
        }
      }
      return out;
    });

    // 2단계 판(1번 더미 꽉 참, 2·3번 거의 빔)에서 3분: 자리를 0.1초마다 짚고(장애물), 5초마다 더미 차이, 처음 나르는 중에 저장
    const run = { spreads: [], bad: 0, badSled: 0, samples: 0, legs: 0, badLeg: 0, save: null };
    await ev(() => {
      const g = window.tunaDock.game;
      window.__h.setHeaps(g, [108, 10, 10]);
      window.__run = { t0: g.stats.time, leg: null };
    });
    for (let chunk = 0; chunk < 12; chunk++) {
      const part = await ev(() => {
        const g = window.tunaDock.game;
        const H = window.__h;
        const R = window.__run;
        const Hl = g.hauler;
        const ap = g.autopilot;
        const nav = ap.nav;
        const o = { spreads: [], bad: 0, badSled: 0, samples: 0, legs: 0, badLeg: 0, save: null };
        for (let s = 0; s < 150; s++) {
          g.simulate(0.1);
          const p = Hl.root.position;
          o.samples++;
          if (!g.walkable(p.x, p.z, 0.3)) o.bad++;
          if (!g.walkable(Hl.sledPos.x, Hl.sledPos.z, 0.05)) o.badSled++;
          // 새 다리(길)를 지을 때마다 그 칸을 봇 격자로 본다
          if (Hl.leg && Hl.leg !== R.leg) {
            R.leg = Hl.leg;
            o.legs++;
            for (const [x, z] of Hl.leg.pts) if (!nav.walk[nav.idx(x, z)] && Math.hypot(x - Hl.goal[0], z - Hl.goal[1]) > 1e-6) o.badLeg++;
          }
          if ((s + 1) % 50 === 0) {
            const c = H.counts(g);
            o.spreads.push(Math.max(...c) - Math.min(...c));
          }
          // 처음 나르는 중(받는 더미로 가는 길, 6장 넘게 실음): 저장(든 짐을 실어 온 더미로 접었나)과 접지 않은 저장을 견준다
          if (!R.saved && Hl.state === 'toRecv' && Hl.load.count >= 6) {
            R.saved = true;
            const from = Hl.trip.from;
            const load = Hl.load.count;
            const d1 = JSON.parse(JSON.stringify(g.serialize()));
            const orig = Hl.serialize;
            Hl.serialize = () => null;
            const d0 = JSON.parse(JSON.stringify(g.serialize()));
            Hl.serialize = orig;
            const tot = (d) => d.heaps.map((h, i) => h.length + d.backlog[i].length);
            o.save = { d: d1, from, load, t1: tot(d1), t0: tot(d0), pos: [p.x, p.z], hauler: d1.hauler };
          }
        }
        return o;
      });
      run.spreads.push(...part.spreads);
      for (const k of ['bad', 'badSled', 'samples', 'legs', 'badLeg']) run[k] += part[k];
      if (part.save) run.save = part.save;
    }
    const tail = await ev(() => {
      const g = window.tunaDock.game;
      const Hl = g.hauler;
      // 옛 꼴 저장 칸(짐을 따로 적은 d.load)도 실어 온 더미로 접는다
      const L = g.lines[1];
      const before = L.laser.heap.count + L.backlog.length;
      Hl.restore({ x: Hl.root.position.x, z: Hl.root.position.z, load: [1, 0, 0, 1, 0, 0], from: 1 });
      const legacy = L.laser.heap.count + L.backlog.length - before;
      return { log: Hl.log.map((e) => ({ ...e })), trips: Hl.trips, moved: Hl.moved, legacy, counts: window.__h.counts(g) };
    });
    return { spill, routes, run, tail };
  };

  const p1 = await boot(21);
  const a = await scenario(p1.page);
  const s = a.spill;
  const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  check('H1: 해체 고기 24장이 모자란 더미로 나뉜다(60·50·50 → +2·+11·+11, 같으면 앞 번호)', eq(s.split.d, [2, 11, 11]) && eq(s.split.back, [0, 0, 0]), JSON.stringify(s.split));
  check('H1: 황금 8장이 더미마다 고르게(1·4·3, 셋째마다 1번 더미로 몰리지 않는다)', eq(s.split.gold, [1, 4, 3]), JSON.stringify(s.split.gold));
  check('H1: 가장 모자란 더미가 하나면 다 그리로(100·10·40 → 2번 +24)', eq(s.low.d, [0, 24, 0]), JSON.stringify(s.low));
  check('H1: 밀린 몫도 오는 몫으로 친다(2번 더미에 18장 밀림 → 1·3번 +12)', eq(s.inbound.d, [12, 0, 12]), JSON.stringify(s.inbound));
  check('H1: 다 찼으면 라인마다 밀린 몫으로(+8·+8·+8)', eq(s.full.d, [0, 0, 0]) && eq(s.full.back, [8, 8, 8]), JSON.stringify(s.full));
  check("H1: 첫 해체 알림 '스테이크가 모자란 더미로 쏟아졌어요'(giant·spill 본 것으로)", s.toast[0] === '대왕 참치 해체!' && s.toast[1] === '스테이크가 모자란 더미로 쏟아졌어요' && eq(s.firsts, [true, true]), JSON.stringify([s.toast, s.firsts]));
  check('H1: 예전 규칙으로 첫 해체를 본 판은 처음 나뉘어 쏟아질 때 한 번 더 알린다(spill)', s.toastOld[1] === '스테이크가 모자란 더미로 쏟아졌어요' && s.toastOld[2] === true, JSON.stringify(s.toastOld));
  check('H2: 저장 접기(foldPending)가 같은 규칙·같은 황금 셈(+2·+11·+11, 황금 1·4·3)', eq(s.fold.d, [2, 11, 11]) && eq(s.fold.gold, [1, 4, 3]) && s.fold.steaks === 24, JSON.stringify(s.fold));
  check(
    s.hooked ? 'H2: game.serialize가 해체 중 몫을 같은 규칙으로 접는다' : 'H2: game.serialize 접기 — 통합 전(game.js 한 줄: gi.foldPending(heaps)), 건너뜀',
    !s.hooked || eq(s.saveFold, [2, 11, 11]),
    JSON.stringify(s.saveFold || null),
  );
  check('H3: 레이저는 제 더미만 채우고, 꽉 찬 더미는 그 라인을 멈춘다(다른 더미로 넘기지 않는다)', s.laser.own && eq(s.laser.d, [0, 0, 0]), JSON.stringify(s.laser));
  const r = a.routes;
  check(`H4: 나눔 일꾼 길이 봇 걷기 격자와 같다(더미 짝 ${r.pairs}개)`, r.pairs === 6 && r.same === r.pairs, JSON.stringify(r));
  check('H4: 길 칸이 다 봇 격자에서 걸을 수 있고, 꺾이는 자리 사이도 막히지 않는다', r.cells > 0 && r.badCells === 0 && r.badSeg === 0, JSON.stringify(r));
  const R = a.run;
  check(`H4: 3분 동안 나눔 일꾼이 장애물을 뚫지 않는다(자리 ${R.samples}번, 새 길 ${R.legs}개의 칸)`, R.samples >= 1800 && R.bad === 0 && R.badLeg === 0 && R.legs >= 4, JSON.stringify({ bad: R.bad, badLeg: R.badLeg, legs: R.legs }));
  check('H4: 썰매도 설비 속으로 들어가지 않는다', R.badSled === 0, R.badSled);
  const sp = R.spreads;
  const first = sp[0];
  const last = sp.slice(-6);
  const lastMax = Math.max(...last);
  check(`H5: 2단계 판(108·10·10)에서 3분 안에 더미 차이가 준다(5초째 ${first} → 마지막 30초 최대 ${lastMax}, 나른 ${a.tail.moved}장)`, a.tail.trips >= 4 && lastMax <= 60 && lastMax < first - 30, JSON.stringify(sp));
  const sv = R.save;
  check(
    '나르는 중 저장: 든 짐은 실어 온 더미 목록에 접히고(그 더미만 짐만큼 많다), 자리를 적는다',
    !!sv && sv.t1.every((v, i) => v - sv.t0[i] === (i === sv.from ? sv.load : 0)) && Number.isFinite(sv.hauler.x) && Number.isFinite(sv.hauler.z) && sv.hauler.load === undefined,
    JSON.stringify(sv ? { from: sv.from, load: sv.load, t0: sv.t0, t1: sv.t1, hauler: sv.hauler } : null),
  );
  check('예전 꼴 저장 칸(d.load)도 실어 온 더미에 접는다(+6)', a.tail.legacy === 6, a.tail.legacy);
  check('H: 콘솔 에러 없음(첫 판)', p1.errors.length === 0, p1.errors.slice(0, 3).join(' | '));
  await p1.ctx.close();

  // 같은 씨앗으로 한 번 더: 결정 기록과 더미 차이가 같아야 한다
  const p2 = await boot(21);
  const b = await scenario(p2.page);
  check(`H6: 같은 씨앗 두 판의 나눔 일꾼 결정 기록이 같다(${a.tail.log.length}줄, ${a.tail.trips}번 나름)`, a.tail.log.length >= 8 && eq(a.tail.log, b.tail.log) && eq(a.run.spreads, b.run.spreads) && eq(a.spill, b.spill), JSON.stringify({ a: a.tail.log.slice(0, 4), b: b.tail.log.slice(0, 4) }));
  check('H: 콘솔 에러 없음(둘째 판)', p2.errors.length === 0, p2.errors.slice(0, 3).join(' | '));
  await p2.ctx.close();

  // 나르는 중 저장을 다시 연다: 짐은 실어 온 더미에서 나오고(늘거나 줄지 않는다) 나눔 일꾼은 빈손으로 저장 자리에서 다시 고른다
  if (sv) {
    const p3 = await boot(5, `window.claude = { hot: { data: { save: ${JSON.stringify(sv.d)} } } };`);
    await p3.page.waitForFunction(() => !document.getElementById('btn-start').disabled || !document.getElementById('fatal').hidden, null, { timeout: 240000, polling: 100 });
    const back = await p3.page.evaluate((from) => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      const Hl = g.hauler;
      const tot = g.lines.map((l) => l.laser.heap.count + l.backlog.length);
      const o = { has: !!Hl, load: Hl ? Hl.load.count : -1, state: Hl ? Hl.state : null, pos: Hl ? [Hl.root.position.x, Hl.root.position.z] : null, tot, fromTot: tot[from] };
      T.start();
      g.simulate(30);
      o.after = Hl ? { trips: Hl.trips, log: Hl.log.length, state: Hl.state } : null;
      return o;
    }, sv.from);
    check(
      '나르는 중 저장을 다시 열면 짐은 실어 온 더미로(그 라인 더미 + 밀린 몫이 저장 목록 이상: 잃지 않는다), 나눔 일꾼은 빈손(두 번 받지 않는다)·저장 자리',
      back.has && back.load === 0 && back.state === 'rest' && back.fromTot >= sv.t1[sv.from] && Math.hypot(back.pos[0] - sv.hauler.x, back.pos[1] - sv.hauler.z) < 0.01,
      JSON.stringify({ back, saved: sv.t1, from: sv.from, hauler: sv.hauler }),
    );
    check('다시 연 판에서 나눔 일꾼이 다시 일한다(30초 안에 고르기)', back.after && back.after.log > 0, JSON.stringify(back.after));
    check('H: 콘솔 에러 없음(다시 연 판)', p3.errors.length === 0, p3.errors.slice(0, 3).join(' | '));
    await p3.ctx.close();
  }

  // 견줄 판: 나눔 일꾼 없이 같은 씨앗·같은 차례(더미 차이가 나눔 일꾼 때문에 줄었는지)
  {
    const p4 = await boot(21);
    const sp0 = await p4.page.evaluate((ids) => {
      const T = window.tunaDock;
      const H = window.__h;
      const g = H.stage2(T, ids, false);
      H.setHeaps(g, [108, 10, 10]);
      const out = [];
      for (let k = 0; k < 36; k++) {
        g.simulate(5);
        const c = H.counts(g);
        out.push(Math.max(...c) - Math.min(...c));
      }
      return out;
    }, STAGE2);
    const mean = (l) => l.reduce((x, y) => x + y, 0) / l.length;
    check(`H5: 나눔 일꾼이 있으면 마지막 1분 더미 차이가 없는 판보다 작다(평균 ${mean(sp.slice(-12)).toFixed(0)} 대 ${mean(sp0.slice(-12)).toFixed(0)})`, mean(sp.slice(-12)) < mean(sp0.slice(-12)) - 15, JSON.stringify({ with: sp, without: sp0 }));
    await p4.ctx.close();
  }

  // ───────────── 대왕 참치 다시 열기 ─────────────
  // 한 판에서 맴돌기·끌려 나오기·해체·돌아가기 때마다 저장해 두고, 다시 안 연 채로 다음 출몰까지 걸린 시간을 잰다.
  // 그 저장을 하나씩 다시 열어 다음 출몰까지 걸린 시간을 재서 견준다(다시 연 판이 일찍 오면 안 된다)
  const q = await boot(31);
  const saves = await q.page.evaluate((ids) => {
    const T = window.tunaDock;
    const H = window.__h;
    const g = H.stage2(T, ids, false);
    const G = g.giant;
    const step = (until, max = 400) => {
      for (let k = 0; k < max * 10 && !until(); k++) g.simulate(0.1);
      return until();
    };
    const snap = (key, o) => {
      o[key] = { at: g.stats.time, d: JSON.parse(JSON.stringify(g.serialize())), in: G.serialize() };
    };
    const o = {};
    G.state = 'off';
    G.t = 0.05;
    step(() => G.state === 'warn');
    step(() => G.state === 'on');
    g.simulate(3);
    snap('on', o);
    for (let k = 0; k < G.need(); k++) G.hit();
    o.hauled = G.state === 'haul';
    g.simulate(0.4);
    snap('haul', o);
    step(() => G.state === 'cut');
    g.simulate(0.4);
    snap('cut', o);
    step(() => G.state === 'off');
    // 다음 출몰(다시 안 열면)
    step(() => G.state === 'warn');
    o.next1 = g.stats.time;
    // 이번에는 놓친다: 맴돌다 돌아가는 중에 저장
    step(() => G.state === 'gone');
    g.simulate(1.0);
    snap('gone', o);
    step(() => G.state === 'off');
    step(() => G.state === 'warn');
    o.next2 = g.stats.time;
    return o;
  }, STAGE2);
  check('A4 준비: 한 판에서 맴돌기·끌려 나오기·해체·돌아가기 중 저장을 다 모았다', saves.hauled && ['on', 'haul', 'cut', 'gone'].every((k) => saves[k]) && saves.next1 > saves.cut.at && saves.next2 > saves.gone.at, JSON.stringify({ hauled: saves.hauled, next1: saves.next1, next2: saves.next2 }));
  check('H: 콘솔 에러 없음(대왕 참치 판)', q.errors.length === 0, q.errors.slice(0, 3).join(' | '));
  await q.ctx.close();
  for (const key of ['on', 'haul', 'cut', 'gone']) {
    const sv2 = saves[key];
    if (!sv2) continue;
    const noReload = (key === 'gone' ? saves.next2 : saves.next1) - sv2.at;
    const pr = await boot(9, `window.claude = { hot: { data: { save: ${JSON.stringify(sv2.d)} } } };`);
    await pr.page.waitForFunction(() => !document.getElementById('btn-start').disabled || !document.getElementById('fatal').hidden, null, { timeout: 240000, polling: 100 });
    const reload = await pr.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      const t0 = g.stats.time;
      const G = g.giant;
      for (let k = 0; k < 4000 && G.state !== 'warn'; k++) g.simulate(0.1);
      return { dt: G.state === 'warn' ? g.stats.time - t0 : null, t: G.t };
    });
    check(
      `A4: 대왕 참치 ${key} 중 다시 열어도 다음 출몰이 일찍 오지 않는다(다시 열면 ${reload.dt === null ? '안 옴' : reload.dt.toFixed(1)}초, 안 열면 ${noReload.toFixed(1)}초)`,
      reload.dt !== null && reload.dt >= noReload && reload.dt <= sv2.in + 1,
      JSON.stringify({ reload, noReload, saved: sv2.in }),
    );
    if (pr.errors.length) check(`H: 콘솔 에러 없음(다시 연 대왕 참치 ${key})`, false, pr.errors.slice(0, 3).join(' | '));
    await pr.ctx.close();
  }
}
