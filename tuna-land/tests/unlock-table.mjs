// 해금표를 마크다운으로 찍는다(브라우저 없이 config.js만 읽는다): node tests/unlock-table.mjs > 해금표.md
// README '해금표'와 '강화 패드'의 표는 이 출력을 그대로 붙인 것이다. 값·차례·선행·설명을 고치면 다시 뽑아 붙인다(표를 손으로 고치지 않는다).
// 단계 합은 tests/tree.mjs 끝 줄('1단계: $70,900 · …')과 같은 셈이다(단계 묶음 STAGE_IDS의 값을 더한다). 그 줄을 그대로 한 번 더 찍어 견줄 수 있게 한다.
// 끝 조건 말(미식가 6명 · 주문 3번)은 game.js의 NEED_LABEL·NEED_UNIT과 같다: game.js는 three를 불러 node에서 읽을 수 없어 여기 옮겨 적었다
import { UNLOCKS, STAGES, STAGE_IDS, MASTERY, masteryCost, trackCost, stageOf } from '../src/config.js';
// 4~6단계 끝 조건 말(모둠·파티 대성공·주문 배·손님 배 만족·연회 손님·시식회 만점·xxx 강화)은 단계 계약(src/stages.js NEED_WORDS)에서 읽는다
import { NEED_WORDS } from '../src/stages.js';
import { RETIRED_PARTY } from '../src/config/stage4.js';
import { RETIRED_NATION } from '../src/config/stage5.js';
import { RETIRED_FEST } from '../src/config/stage6.js';

const NEED_LABEL = { gourmets: '미식가', orders: '주문', sushi: '초밥', shows: '해체쇼', ships: '수출선', mastery: '강화', otoro: '대뱃살', royals: '왕실 만족' };
const NEED_UNIT = { gourmets: '명', orders: '번', sushi: '접시', shows: '번', ships: '척', mastery: '단계', otoro: '접시', royals: '번' };
for (const [k, [label, unit]] of Object.entries(NEED_WORDS)) {
  NEED_LABEL[k] = label;
  NEED_UNIT[k] = unit || (/Lv$/.test(k) ? '단계' : '');
}

const byId = Object.fromEntries(UNLOCKS.map((u) => [u.id, u]));
const usd = (n) => `$${n.toLocaleString('en-US')}`;
// 칸 안의 '|'는 표의 칸을 가른다
const cell = (s) => String(s).replace(/\|/g, '\\|');
const needWords = (n) => Object.keys(n).map((k) => `${NEED_LABEL[k] || k} ${n[k]}${NEED_UNIT[k] || ''}`).join(' · ');
const sum = (ids) => ids.reduce((s, id) => s + byId[id].cost, 0);
const names = (ids) => ids.map((id) => (byId[id] ? byId[id].name : id)).join(', ');

const out = [];
const line = (s = '') => out.push(s);

// ── 해금(배열 순서 = 차례 순서) ──
line('<!-- node tests/unlock-table.mjs가 뽑은 표: 손으로 고치지 않는다 -->');
line();
line('| 단계 | 차례 | 이름 | 값 | 효과 | 먼저 필요한 것 |');
line('| --- | --- | --- | --- | --- | --- |');
for (const u of UNLOCKS) {
  const n = stageOf(u.id);
  const st = STAGES.find((s) => s.n === n);
  const role = st && st.door === u.id ? ' (문)' : st && st.finale === u.id ? ' (끝)' : u.advanceWith ? ' (레인)' : '';
  const effect = u.needs ? `${u.desc} · 조건: ${needWords(u.needs)}` : u.desc;
  line(`| ${n} | ${u.step} | ${cell(u.name + role)} | ${usd(u.cost)} | ${cell(effect)} | ${cell(u.requires.length ? names(u.requires) : '—')} |`);
}
line();

// ── 단계 합 ──
line('| 단계 | 이름 | 해금 | 차례 | 값 합 |');
line('| --- | --- | --- | --- | --- |');
for (const s of STAGES) {
  const ids = [...STAGE_IDS[s.n]];
  const steps = ids.map((id) => byId[id].step);
  line(`| ${s.n} | ${s.name} | ${ids.length} | ${Math.min(...steps)}~${Math.max(...steps)} | ${usd(sum(ids))} |`);
}
line(`| 전부 | | ${UNLOCKS.length} | 1~${Math.max(...UNLOCKS.map((u) => u.step))} | ${usd(sum(UNLOCKS.map((u) => u.id)))} |`);
line();
// tests/tree.mjs 끝 줄과 같은 꼴
line(`${STAGES.map((s) => `${s.n}단계: ${usd(sum([...STAGE_IDS[s.n]]))}`).join(' · ')} · 전부: ${usd(sum(UNLOCKS.map((u) => u.id)))}`);
line();

// ── 강화 패드(해금표 밖: 사라지지 않고 단계가 오른다). 값은 박람회 뒤의 값(줄마다 값 배율이 붙은 값) ──
const LV = 5;
line(`| 강화 줄 | 오르는 값 | 뜨는 때(이것을 다 사면) | 값 배율(박람회 뒤) | ${Array.from({ length: LV }, (_, i) => `Lv.${i + 1}`).join(' | ')} |`);
line(`| --- | --- | --- | --- | ${Array.from({ length: LV }, () => '---').join(' | ')} |`);
for (const t of MASTERY.tracks) {
  // costLate [단계, 배율]: 그 단계부터 한 번 더 곱한다(config trackCost: 덮밥 강화 Lv.5부터 ×10)
  const late = t.costLate ? ` · Lv.${t.costLate[0]}부터 ×${t.costLate[1]} 더` : '';
  const mult = t.costMult ? `Lv.${t.costFrom || 1}부터 ×${t.costMult}${late}` : late ? late.slice(3) : '—';
  const lv = Array.from({ length: LV }, (_, i) => usd(trackCost(t, i + 1)));
  line(`| ${t.name} | ${t.dish} | ${cell(names(t.when))} | ${mult} | ${lv.join(' | ')} |`);
}
line();
line(`바탕 사다리(박람회 전에는 모든 줄이 이 값): ${Array.from({ length: MASTERY.prices.length + 1 }, (_, i) => usd(masteryCost(i + 1))).join(' · ')} …(그 뒤로 ${MASTERY.grow}배씩)`);
line();

// ── 없앤 해금(ECON.retired): 옛 저장에서 산 몫을 이 값으로 돌려준다(나눠 낸 몫은 낸 만큼). 해금표에 있으면 표가 잘못된 것이다 ──
const RETIRED = [[4, RETIRED_PARTY], [5, RETIRED_NATION], [6, RETIRED_FEST]];
const live = RETIRED.flatMap(([, o]) => Object.keys(o)).filter((id) => byId[id]);
if (live.length) throw new Error(`없앤 해금이 해금표에 남아 있다: ${live.join(', ')}`);
line('| 단계 | 없앤 해금 id | 돌려주는 값 |');
line('| --- | --- | --- |');
for (const [n, o] of RETIRED) for (const [id, cost] of Object.entries(o)) line(`| ${n} | ${id} | ${usd(cost)} |`);

console.log(out.join('\n'));
