// 항해의 셈 검사. 브라우저 없이 sailcore.js를 통째로 돌린다: node tests/sail.mjs
// - 줄로 두른 다각형: 넓이, 안팎, 가장자리 여유, 오목한 꼴. 줄은 9칸 뒤부터 묶이고 곧은 줄·얇은 줄은 묶이지 않는다
// - 묶기 도움은 충분히 돈 뒤 뱃머리 앞쪽에서만 켜진다. 물고기는 줄을 넘지 못한다
// - 어떤 손(봇·떨리는 손·가만히·한쪽으로만)이든 항해는 170초 안에 끝나고, 깊은 항해도 끝난다
// - 첫 물고기는 나간 지 5초 안에 잡히고, 첫 항해는 잃을 수 없다
// - 쏟은 무게는 떠 있는 물고기의 합과 같고 한도를 넘지 않는다. 막아 주는 것이 있으면 잃지 않는다
// - 값: 캠프 벌이에 맞춰 크고, 바닥과 천장이 있고, 무게를 따라 는다
// - 문은 소용돌이나 얼음 위에 서지 않는다
// - 영구 강화는 끝까지 다 얻을 수 있고, 두고 간 것이 다시 나온다
import { SEA, ROPE, FISH, PAY, PICKS, HEARTS, SPILL, BAIT, CLOCK, HARPOON, DEEP, GATE, GRAND } from '../src/config/sail.js';
import { polyArea, inPoly, Rope, Voyage, botStick, payFor, nextPicks, nextGifts, bonusOf, deepNeed, deepTime, wrap } from '../src/sailcore.js';

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ` — ${detail}` : ''}`);
};
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

// 씨앗 있는 난수: 같은 판이 늘 같게 돈다
const seeded = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ───── 다각형 ─────
{
  const sq = [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 3 }, { x: 0, z: 3 }];
  check('네모의 넓이(도는 방향과 상관없다)', near(polyArea(sq), 12) && near(polyArea([...sq].reverse()), 12));
  check('안과 밖', inPoly(sq, 2, 1) && !inPoly(sq, 5, 1) && !inPoly(sq, 2, -0.3));
  check('가장자리 여유: 0.4칸 안이면 든다', inPoly(sq, 4.3, 1, 0.4) && !inPoly(sq, 4.5, 1, 0.4) && inPoly(sq, 4.25, 3.25, 0.4));
  // ㄷ자: 움푹한 곳은 밖이다
  const c = [[0, 0], [6, 0], [6, 2], [2, 2], [2, 4], [6, 4], [6, 6], [0, 6]].map(([x, z]) => ({ x, z }));
  check('움푹 들어간 곳은 밖이다', !inPoly(c, 4, 3) && inPoly(c, 1, 3) && inPoly(c, 5, 5));
}

// ───── 줄 ─────
// 반지름 r로 deg도를 돈 줄
function arc(r, deg, step = 3) {
  const rope = new Rope();
  for (let a = 0; a <= deg; a += step) {
    const k = (a * Math.PI) / 180;
    rope.move(Math.cos(k) * r, Math.sin(k) * r, -k);
  }
  return rope;
}
{
  const at = (r, deg) => {
    const k = (deg * Math.PI) / 180;
    return [Math.cos(k) * r, Math.sin(k) * r];
  };
  check('반지름 3으로 한 바퀴를 돌면 묶인다', arc(3, 345).closable(...at(3, 345), ROPE.close) === 0);
  check('반 바퀴로는 묶이지 않는다', arc(3, 180).closable(...at(3, 180), ROPE.close) < 0);
  // 넓이 3짜리를 가늘게: 길이는 9칸이 넘어도 넓이가 모자라다
  const slim = new Rope();
  for (const [x, z] of [[0, 0], [2, 0], [4, 0], [5, 0], [5, 0.6], [4, 0.6], [2, 0.6], [0, 0.6]]) slim.move(x, z, 0);
  check('길어도 넓이가 6에 못 미치면 묶이지 않는다', slim.s > ROPE.back && slim.closable(0, 0.6, ROPE.close) < 0);
  const line = new Rope();
  for (let i = 0; i < 200; i++) line.move(i * 0.3, 0, 0);
  const left = line.s - line.p[0].s;
  check('곧은 줄은 묶이지 않는다', line.closable(59.7, 0, ROPE.close) < 0);
  check('줄은 제 길이까지만 남는다', left <= ROPE.len && left > ROPE.len - ROPE.step * 2, `${left.toFixed(1)}칸`);
  // 오른쪽으로 되돌아온 얇은 줄
  const thin = new Rope();
  for (let i = 0; i < 40; i++) thin.move(i * 0.3, 0, 0);
  for (let i = 40; i > 0; i--) thin.move(i * 0.3, 0.4, 3);
  check('갔던 길을 되짚은 얇은 줄은 묶이지 않는다', thin.closable(0.3, 0.4, ROPE.close) < 0);
  // 묶기 도움: 290도를 돈 자리에서 뱃머리는 앞을 본다
  const [hx, hz] = at(3, 290);
  const head = Math.atan2(-Math.sin((290 * Math.PI) / 180), Math.cos((290 * Math.PI) / 180));
  check('290도를 돌면 묶을 자리가 보이고, 등을 돌리면 안 보인다', arc(3, 290).help(hx, hz, head) >= 0 && arc(3, 290).help(hx, hz, wrap(head + Math.PI)) < 0);
  check('150도로는 아직 안 보인다', arc(3, 150).help(...at(3, 150), 1) < 0);
  // 되풀이해도 넓이가 잰 값과 맞는다
  const poly = arc(3, 351).poly(0, ...at(3, 351));
  check('한 바퀴 넓이는 원의 넓이와 3% 안에서 같다', Math.abs(polyArea(poly) / (Math.PI * 9) - 1) < 0.03, polyArea(poly).toFixed(2));
}

// ───── 항해 통째로 ─────
// hand: 봇의 방향을 받아 실제 손을 돌려준다
function play(seed, o, hand = (q) => q, max = 600) {
  const save = Math.random;
  Math.random = seeded(seed * 7919);
  const ev = [];
  let v = null;
  v = new Voyage(o, (name, d) => ev.push([v ? v.t : 0, name, d]));
  const own = seeded(seed * 31 + 7);
  const dt = 1 / 60;
  const mem = { lag: [], ou: 0 };
  while (v.state !== 'end' && v.t < max) {
    const s = hand(botStick(v), v, own, mem);
    v.step(dt, s.x, s.z);
    if (!Number.isFinite(v.boat.x + v.boat.z + v.kg + v.clock)) throw new Error(`값이 깨졌다: ${v.state} ${v.t}`);
  }
  Math.random = save;
  return { v, ev };
}
// 0.2초 늦고 떨리는 손
const shaky = (q, v, own, m) => {
  m.ou += (-m.ou / 0.45) / 60 + 0.08 * (own() + own() + own() - 1.5);
  const k = Math.hypot(q.x, q.z);
  const a = Math.atan2(q.x, q.z) + m.ou;
  m.lag.push({ x: Math.sin(a) * k, z: Math.cos(a) * k });
  return m.lag[Math.max(0, m.lag.length - 13)];
};
const HANDS = { 봇: undefined, '떨리는 손': shaky, 가만히: () => ({ x: 0, z: 0 }), '위로만': () => ({ x: 0, z: -1 }), '아래로만': () => ({ x: 0, z: 1 }), '빙빙': (q, v) => ({ x: Math.sin(v.t * 2.2), z: Math.cos(v.t * 2.2) }) };
{
  const late = [];
  for (const [name, hand] of Object.entries(HANDS)) {
    for (const sea of [1, 2, 3]) {
      for (const voyage of [1, 4]) {
        for (const hearts of [[0, 0, 0], [2, 3, 3]]) {
          const { v } = play(sea * 10 + voyage, { sea, voyage, hearts, bait: [24, 29, 34] }, hand);
          if (v.state !== 'end' || v.t > CLOCK.cap) late.push(`${name} 바다${sea} 항해${voyage}: ${v.state} ${v.t.toFixed(0)}초`);
        }
      }
    }
  }
  check('어떤 손이든 170초 안에 돌아온다', late.length === 0, late.slice(0, 4).join(' / '));
  const deep = Object.entries(HANDS).map(([name, hand]) => [name, play(5, { sea: 3, voyage: 9, deep: true, hearts: [2, 3, 3], friends: 3, ups: { twin: 1, reel: 2, rudder: 2, prow: 1, sail: 1 } }, hand, 900).v]);
  check('깊은 항해도 끝난다', deep.every(([, v]) => v.state === 'end'), deep.map(([n, v]) => `${n} ${v.depth * DEEP.drop}m ${v.t.toFixed(0)}초`).join(' · '));
  check('깊이는 갈수록 많이 바라고 시간은 덜 준다', deepNeed(1) === DEEP.need && deepNeed(5) > deepNeed(4) && deepTime(3) < deepTime(1) && deepTime(40) === DEEP.time[2]);
}
{
  const N = 14;
  const runs = (o, hand) => Array.from({ length: N }, (_, i) => play(i + 1, o, hand));
  const mid = (a) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];
  const bot = runs({ sea: 1, voyage: 4, hearts: [2, 0, 0] });
  const hand = runs({ sea: 1, voyage: 4, hearts: [2, 0, 0] }, shaky);
  const first = [...bot, ...hand].map((r) => r.ev.find((e) => e[1] === 'deck')[0]);
  check('첫 물고기는 5초 안에 갑판에 오른다', Math.max(...first) <= 5, `늦어도 ${Math.max(...first).toFixed(1)}초`);
  const loops = mid(bot.map((r) => r.v.loops));
  check('봇은 한 항해에 아홉 번 넘게 두른다', loops >= 9, `${loops}번 · ${mid(bot.map((r) => r.v.kg)).toFixed(0)}kg`);
  check('떨리는 손도 다섯 번은 두른다', mid(hand.map((r) => r.v.loops)) >= 5, `${mid(hand.map((r) => r.v.loops))}번 · ${mid(hand.map((r) => r.v.kg)).toFixed(0)}kg`);
  // 첫 항해: 섬이 눈을 뜨고 배는 반드시 돌아온다
  const v1 = runs({ sea: 1, voyage: 1 }, shaky);
  check('첫 항해에는 늘 섬이 눈을 뜨고 빈손으로 오지 않는다', v1.every((r) => r.ev.some((e) => e[1] === 'state' && e[2] === 'reveal') && r.v.kg > 40), `${Math.min(...v1.map((r) => r.v.kg)).toFixed(0)}kg부터`);
  const idle = play(3, { sea: 1, voyage: 1 }, HANDS.가만히);
  const down = [1, 2].map((sea) => play(3, sea === 1 ? { sea, voyage: 1 } : { sea, voyage: 4, friends: 1, scene: 'theft' }, HANDS.아래로만));
  check('아래로만 밀어도 이야기 장면을 놓치지 않는다(섬·왕관)', down.every((r) => r.ev.some((e) => e[1] === 'state' && e[2] === 'reveal')), down.map((r) => `${r.v.t.toFixed(0)}초`).join(' '));
  check('가만히 있어도 첫 항해는 이어진다', idle.ev.some((e) => e[1] === 'state' && e[2] === 'reveal'), `${idle.v.t.toFixed(0)}초`);
  // 먹이 막대: 다 차면 거인이 오고, 못 채우면 절반이 남는다
  const full = play(2, { sea: 2, voyage: 4, bait: [0, BAIT[2] * 0.75, 0] });
  check('먹이 막대가 차면 거인이 온다', full.ev.some((e) => e[1] === 'state' && e[2] === 'giant'));
  const half = play(2, { sea: 3, voyage: 4, bait: [0, 0, 20] }, HANDS.가만히);
  check('못 채운 막대는 절반이 남는다', Math.abs(half.v.baitLeft() - half.v.gauge / 2) <= 0.5 && half.v.gauge >= 20);
}

// ───── 물고기는 줄을 넘지 못한다 ─────
{
  let out = 0;
  let seen = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const save = Math.random;
    Math.random = seeded(seed);
    const v = new Voyage({ sea: 1, voyage: 4, hearts: [2, 0, 0] });
    v.state = 'hunt';
    v.boat.x = 4;
    v.boat.z = -52;
    const s = v.fish.add('sardine', 4 + 0.3 * seed, -52);
    // 닫히지 않은 줄 한 바퀴를 둘러 두고 배는 멀리 치운다
    for (let a = 0; a <= 352; a += 5) v.rope.move(4 + Math.cos((a * Math.PI) / 180) * 3, -52 + Math.sin((a * Math.PI) / 180) * 3, a);
    v.rope.move(4 + 3, -52 - 0.05, 360);
    v.boat.x = 30;
    v.rope.s += 3;
    for (let i = 0; i < 600; i++) v.fish.step(1 / 60, v.boat, v.rope);
    for (const f of s.fish) {
      seen++;
      if (Math.hypot(f.x - 4, f.z + 52) > 3.25) out++;
    }
    Math.random = save;
  }
  check('두른 떼는 10초가 지나도 줄 안에 있다', out <= seen * 0.05, `${seen}마리 가운데 ${out}마리가 나갔다`);
}

// ───── 쏟음 ─────
{
  const v = new Voyage({ sea: 1, voyage: 4, hearts: [2, 0, 0] });
  v.state = 'hunt';
  v.kg = 400;
  const did = v.spill(v.boat.x + 1, v.boat.z);
  const sum = v.floats.reduce((s, f) => s + f.kg, 0);
  check('쏟은 만큼이 물에 떠 있다', did && near(v.kg + sum, 400, 1e-3) && near(sum, 80, 1e-3) && v.floats.length <= SPILL.n, `${sum.toFixed(0)}kg ${v.floats.length}마리`);
  check('방금 쏟았으면 잠깐은 또 쏟지 않는다', !v.spill(v.boat.x, v.boat.z + 1) && near(v.kg, 320, 1e-3));
  const big = new Voyage({ sea: 1, voyage: 4 });
  big.state = 'hunt';
  big.kg = 5000;
  big.spill(0, 0);
  check('아무리 실었어도 한 번에 150kg까지만 쏟는다', near(big.kg, 5000 - SPILL.max, 1e-3));
  const safe = new Voyage({ sea: 1, voyage: 4, friends: 1 });
  safe.state = 'hunt';
  safe.kg = 100;
  check('달님이가 한 번은 막아 준다', !safe.spill(0, 0) && safe.kg === 100);
}

// ───── 값 ─────
{
  check('무게가 늘면 값도 는다', [50, 200, 500, 900, 1500].every((kg, i, a) => i === 0 || payFor(kg, 60000) > payFor(a[i - 1], 60000)));
  check('값에는 바닥과 천장이 있다', payFor(0, 0) === Math.max(PAY.least, PAY.floor * PAY.min) && payFor(99999, 50000) === 50000 * PAY.max);
  check('캠프가 잘 벌수록 항해도 값지다', payFor(700, 200000) === 200000 && payFor(700, 0) === PAY.floor);
  check('새 친구를 데려오면 두 몫을 더 준다', payFor(700, 50000, true) - payFor(700, 50000) === 50000 * PAY.friend);
  check('마릿수 보너스: 4·5·10·16', [4, 5, 10, 16].map((n) => bonusOf(n).k).join() === '1,1.5,2,3');
}

// ───── 강화 ─────
{
  // 늘 왼쪽을 고르는 손과 늘 오른쪽을 고르는 손
  const most = Object.values(PICKS).reduce((n, p) => n + p.max, 0);
  for (const side of [0, 1]) {
    const ups = {};
    const seen = [];
    for (let i = 0; i < 20; i++) {
      const two = nextPicks(ups);
      if (!two.length) break;
      seen.push(two.join('|'));
      const id = two[Math.min(side, two.length - 1)];
      ups[id] = (ups[id] || 0) + 1;
    }
    const over = Object.entries(ups).filter(([id, n]) => n > PICKS[id].max);
    check(`${side ? '오른쪽' : '왼쪽'}만 골라도 강화를 다 얻는다`, over.length === 0 && Object.values(ups).reduce((a, b) => a + b, 0) === most, seen.join('  '));
  }
  check('첫 항해의 문은 늘 빠른 작살과 긴 그물이다', nextGifts({}, true).join() === 'quick,rope');
  const run = {};
  for (let i = 0; i < 40; i++) {
    const two = nextGifts(run);
    if (two[0]) run[two[0]] = (run[two[0]] || 0) + 1;
  }
  check('문은 다 모으면 더 나오지 않는다', nextGifts({ more: 2, quick: 3, glass: 2, rope: 2, fast: 2, bolt: 2, lure: 1, guard: 2 }).length === 0);
}

// ───── 개장의 밤의 바다 ─────
{
  const out = {};
  let late = 0;
  let calm = true;
  for (const [name, hand] of Object.entries(HANDS)) {
    let n = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const save = Math.random;
      Math.random = seeded(seed * 733);
      const own = seeded(seed * 17 + 3);
      const mem = { lag: [], ou: 0 };
      let done = false;
      const v = new Voyage({ grand: true, sea: 3, at: { x: -23, z: -33.5 }, friends: 3 }, (e) => (done = done || e === 'paraded'));
      while (!done && v.t < 90) {
        const s = (hand || ((q) => q))(botStick(v), v, own, mem);
        v.step(1 / 60, s.x, s.z);
        if (v.floes.length || v.jellies.length || v.whirls.length || v.gates || v.state !== 'hunt') calm = false;
      }
      Math.random = save;
      late = Math.max(late, v.t);
      n += v.gauge / 12;
    }
    out[name] = Math.round(n);
  }
  check('개장의 밤의 바다는 어떤 손이든 제때 끝난다', late <= GRAND.clock + GRAND.after + 0.1, `가장 늦어도 ${late.toFixed(1)}초`);
  check('장애물도 문도 거인도 없다', calm);
  check('떨리는 손도 황금 기차를 만든다', out['떨리는 손'] >= 18, Object.entries(out).map(([k, v]) => `${k} ${v}마리`).join(' · '));
}

// ───── 문 자리 ─────
{
  // 소용돌이와 얼음이 가득해도 두 문은 트인 쪽에 선다
  let worst = 9;
  for (let seed = 1; seed <= 40; seed++) {
    const rnd = seeded(seed * 101);
    const v = new Voyage({ sea: 3, voyage: 6 });
    v.boat.x = 4;
    v.boat.z = -50;
    const straight = Math.PI - 0.35;
    v.whirls.push({ x: 4 + Math.sin(straight) * GATE.ahead + rnd() - 0.5, z: -50 + Math.cos(straight) * GATE.ahead + rnd() - 0.5, r: 3, t: 0 });
    const a = v.clearWay(straight);
    const w = v.whirls[0];
    worst = Math.min(worst, Math.hypot(w.x - 4 - Math.sin(a) * GATE.ahead, w.z + 50 - Math.cos(a) * GATE.ahead) - w.r);
  }
  check('문은 소용돌이 위에 서지 않는다', worst > 1, `가장 가까워도 ${worst.toFixed(1)}칸`);
}

// ───── 바다 자리 ─────
{
  const B = SEA.box;
  check('물길은 바다 상자 안으로 이어진다', SEA.lane.x > B.x0 && SEA.lane.x < B.x1 && SEA.lane.start > B.z1 - 1 && SEA.dock.z > SEA.lane.pick);
  check('떼는 배가 도는 동그라미(반지름 3) 안에 든다', Object.values(FISH).every((f) => f.r <= 2.1));
  check('작살은 앞쪽으로만 나간다(60도 안)', HARPOON.cone < Math.PI / 3);
  check('바다마다 하트가 있다', [1, 2, 3].every((s) => HEARTS[s] >= 2 && BAIT[s] > 0));
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} 통과${failed.length ? ` — 실패: ${failed.map((f) => f.name).join(' / ')}` : ''}`);
process.exit(failed.length ? 1 : 0);
