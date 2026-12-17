// 브라우저 없이 스무 스테이지를 짜고 봇으로 타 본다.
//   1) 코스가 멀쩡하다: 길이·장애물·조개, 결승선 → 도약대 끝 → x2~x5 착지 칸이 차례로 놓인다
//   2) 잘하는 봇(skill 1)이 혼자 타서 모든 스테이지를 끝낸다(지붕 마을 말고는 넘어져도 한 번), 패드를 다 밟으면 x5
//   3) 경주: 보통 실력 봇(0.75)이 첫 세계에서는 거의 1등, 뒤로 갈수록 등수가 밀린다. 맞수 넷도 끝까지 골인한다
//   4) 끝없는 비탈: 잘하는 봇이 2km 넘게 가고, 눈사태가 결국 따라잡는다(코스는 그보다 넉넉히 길다)
// 사용: node tests/sim.mjs            (QUICK=1이면 경주 판 수를 줄인다, ONLY=3이면 그 스테이지만)
import { STAGES, stageCourse, endlessCourse } from '../src/sim/stages.js';
import { Rider } from '../src/sim/rider.js';
import { Race } from '../src/sim/race.js';
import { soloRun } from '../src/sim/bot.js';
import { THEME } from '../src/sim/constants.js';

const QUICK = !!process.env.QUICK;
const ONLY = process.env.ONLY !== undefined ? Number(process.env.ONLY) : null;
const RUNS = Number(process.env.RUNS) || (QUICK ? 2 : 4);
const DT = 1 / 60;
let fails = 0;
const check = (name, ok, detail = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ' — ' + detail : ''}`);
};
const avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

// 경주 한 판: 플레이어도 봇(autopilot)이 탄다. 플레이어가 끝나도 맞수들이 골인할 때까지 굴린다.
function race(c, st, skill, seed) {
  const r = new Race(c, { rivals: st.rivals, autopilot: skill, seed });
  const clear = () => { for (const rd of r.riders) rd.events.length = 0; r.events.length = 0; };
  let t = 0;
  while (t < 200 && !r.done) { r.step(DT, {}); clear(); t += DT; }
  for (let k = 0; k < 60 * 30 && r.order.length < r.riders.length; k++) { r.step(DT, {}); clear(); }
  return { done: r.player.state === 'done', place: r.player.place || r.place, all: r.order.length === r.riders.length, mult: r.player.mult };
}

const t0 = Date.now();
const rows = [];
for (const st of STAGES) {
  if (ONLY !== null && st.index !== ONLY) continue;
  const c = stageCourse(st.index);
  const f = c.finish;
  const zonesInOrder = f && f.zones.length === 4 && f.zones.every((z, k) => z > f.lip && (k === 0 || z > f.zones[k - 1])) && f.zones[3] < c.length;
  check(`${st.id} ${st.name}: course (${c.length} m, ${c.obstacles.length} obstacles, ${c.shells.length} shells)`,
    c.length > 600 && c.obstacles.length >= 20 && c.shells.length >= 100 && !!f && f.line < f.lip && f.runup < f.line && zonesInOrder,
    f ? `line ${Math.round(f.line)} lip ${Math.round(f.lip)} zones ${f.zones.map(Math.round)}` : 'no finish');

  // 혼자, 잘하는 봇: 씨앗 셋 중 가장 좋은 배수
  const pros = [3, 7, 11].map((seed) => soloRun(c, Rider, { skill: 1, seed }));
  const pro = pros[0];
  const spills = pro.crashes + pro.falls;
  const limit = st.theme === THEME.ROOF ? 6 : 1;
  check(`${st.id}: the good bot finishes alone (≤ ${limit} spill${limit > 1 ? 's' : ''})`, pros.every((p) => p.done) && spills <= limit,
    `done ${pros.map((p) => p.done)} spills ${spills} ${JSON.stringify(pro.log.slice(0, 3))}`);
  const best = Math.max(...pros.map((p) => p.mult));
  check(`${st.id}: every arrow pad and the gold pad carry the finale jump to x5`, best === 5, `x${pros.map((p) => p.mult).join(',')}`);

  // 경주: 보통 실력
  const games = [];
  for (let k = 0; k < RUNS; k++) games.push(race(c, st, 0.75, 11 + k));
  check(`${st.id}: races end and all four rivals cross the line`, games.every((g) => g.done && g.all), games.map((g) => `${g.done}/${g.all}`).join(' '));
  rows.push({ id: st.id, name: st.name, world: st.world, len: c.length, line: pro.lineT.toFixed(1), proX: pros.map((p) => p.mult).join(''),
    shells: `${pro.shells}/${pro.total}`, places: games.map((g) => g.place).join(','), place: avg(games.map((g) => g.place)), mult: games.map((g) => g.mult).join('') });
}
console.table(rows.map((r) => ({ ...r, place: r.place.toFixed(2) })));

if (ONLY === null) {
  const world = (w) => avg(rows.filter((r) => r.world === w).map((r) => r.place));
  const worlds = [0, 1, 2, 3].map(world);
  check('stage 1-1 is a friendly first race (average place ≤ 1.5)', rows[0].place <= 1.5, rows[0].places);
  check('world 1 stays in the top three (average ≤ 2)', worlds[0] <= 2, worlds[0].toFixed(2));
  check('the last world is a real race (average place 1.8–3.5)', worlds[3] >= 1.8 && worlds[3] <= 3.5, worlds[3].toFixed(2));
  check('places get harder world by world', worlds[3] > worlds[0] + 0.5 && worlds[2] > worlds[0], worlds.map((w) => w.toFixed(2)).join(' → '));

  // 끝없는 비탈
  const e = endlessCourse();
  const ends = [];
  for (const [skill, seed] of [[1, 1], [0.75, 2]]) {
    const r = new Race(e, { endless: true, autopilot: skill, seed });
    let t = 0;
    while (t < 400 && !r.done) { r.step(DT, {}); r.player.events.length = 0; r.events.length = 0; t += DT; }
    ends.push({ skill, s: r.player.s, caught: r.caught, t });
  }
  check(`endless: the good bot rides over 2 km before the avalanche`, ends[0].s > 2000, `${Math.round(ends[0].s)} m in ${ends[0].t.toFixed(0)} s`);
  check('endless: the avalanche always catches up in the end', ends.every((x) => x.caught), ends.map((x) => `${x.skill}: ${Math.round(x.s)} m ${x.t.toFixed(0)} s`).join(', '));
  check(`endless: the slope (${e.length} m) is longer than anyone gets`, ends.every((x) => x.s < e.length * 0.8), ends.map((x) => Math.round(x.s)).join(', '));
}
console.log(`\n${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(fails ? `FAIL ${fails}` : 'PASS');
process.exitCode = fails ? 1 : 0;
