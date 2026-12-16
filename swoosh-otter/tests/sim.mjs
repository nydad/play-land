// 브라우저 없이 스무 스테이지를 짜고 봇으로 타 본다.
//   1) 잘하는 봇(skill 1)이 모든 스테이지를 하트 하나도 잃지 않고 끝내고, 진주 셋을 다 줍는다(길이 늘 있다)
//   2) 사람 흉내 봇(skill 0.35~0.75) 여러 판의 성공률이 스테이지를 따라 낮아진다(너무 쉽지도 어렵지도 않게)
//   3) 결승 점프: 패드를 밟은 수만큼 배수가 오르고, 패드 셋과 금빛 패드를 다 밟으면 x5
//   4) 끝없는 비탈이 짜지고 잘하는 봇이 2km를 넘게 간다
// 사용: node tests/sim.mjs            (QUICK=1이면 사람 흉내 판 수를 줄인다, ONLY=3이면 그 스테이지만)
import { STAGES, stageCourse, endlessCourse } from '../src/sim/stages.js';
import { Rider } from '../src/sim/rider.js';
import { runBot } from '../src/sim/bot.js';

const QUICK = !!process.env.QUICK;
const ONLY = process.env.ONLY !== undefined ? Number(process.env.ONLY) : null;
const RUNS = Number(process.env.RUNS) || (QUICK ? 6 : 24);
let fails = 0;
const check = (name, ok, detail = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
};

const t0 = Date.now();
const rows = [];
for (const st of STAGES) {
  if (ONLY !== null && st.index !== ONLY) continue;
  const c = stageCourse(st.index);
  const sane = c.length > 300 && c.checkpoints.length >= 3 && c.pearls.length === 3 && c.finish && c.shells.length > 40;
  check(`${st.id} ${st.name}: course (${c.length} m, ${c.obstacles.length} obstacles, ${c.shells.length} shells, ${c.ramps.length} ramps)`, sane,
    `cps ${c.checkpoints.length} pearls ${c.pearls.length}`);
  const pro = runBot(c, Rider, { skill: 1, seed: 7 });
  check(`${st.id}: the good bot clears it with no crash`, pro.done && pro.crashes === 0,
    `done ${pro.done} crashes ${pro.crashes} at ${JSON.stringify(pro.log.crashes.slice(0, 3))} s ${Math.round(pro.s)}/${c.length}`);
  check(`${st.id}: the good bot finds all three pearls`, pro.pearls === 3, `pearls ${pro.pearls}`);
  check(`${st.id}: a perfect finale (three pads and the gold pad) lands on x5`, pro.mult === 5, `x${pro.mult}`);
  // 사람 흉내
  const people = [];
  for (let k = 0; k < RUNS; k++) {
    const skill = 0.35 + (k % 5) * 0.1;
    people.push({ skill, ...runBot(c, Rider, { skill, seed: 100 + k * 31, pearls: false }) });
  }
  const clear = people.filter((p) => p.done).length / people.length;
  const crashes = people.reduce((a, p) => a + p.crashes, 0) / people.length;
  const mult = people.filter((p) => p.done).reduce((a, p) => a + p.mult, 0) / Math.max(1, people.filter((p) => p.done).length);
  const where = {};
  for (const p of people) for (const e of p.log.crashes) where[e.cause] = (where[e.cause] || 0) + 1;
  rows.push({ id: st.id, name: st.name, len: c.length, time: pro.time.toFixed(0), proMult: pro.mult, proShells: `${pro.shells}/${c.shells.length}`,
    clear: Math.round(clear * 100), crashes: crashes.toFixed(2), mult: mult.toFixed(1), causes: JSON.stringify(where) });
}
console.table(rows);

// 성공률 곡선: 첫 스테이지는 거의 다, 마지막은 반쯤
if (ONLY === null) {
  const clear = rows.map((r) => r.clear);
  check('stage 1-1 is easy for people (≥ 90% clear)', clear[0] >= 90, String(clear[0]));
  check('world 1 stays friendly (each ≥ 65%)', clear.slice(0, 5).every((v) => v >= 65), clear.slice(0, 5).join());
  check('the last world is a challenge (average 25–75%)', (() => { const a = clear.slice(15).reduce((x, y) => x + y, 0) / 5; return a >= 25 && a <= 75; })(), clear.slice(15).join());
  const firsts = [0, 5, 10, 15].map((i) => clear[i]), lasts = [4, 9, 14, 19].map((i) => clear[i]);
  check('each world gets harder from its first stage to its last', firsts.every((v, i) => v >= lasts[i] - 8), `${firsts} → ${lasts}`);

  const e = endlessCourse();
  const run = runBot(e, Rider, { skill: 1, seed: 3, maxT: 200 });
  check(`endless: ${e.length} m generated, the good bot rides over 2 km`, run.s > 2000, `${Math.round(run.s)} m, crashes ${run.crashes}`);
}
console.log(`\n${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(fails ? `FAIL ${fails}` : 'PASS');
process.exitCode = fails ? 1 : 0;
