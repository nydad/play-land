// 해금표(마디 공개) 정적 검사. 브라우저 없이 config.js만 읽는다: node tests/tree.mjs
// - 이름이 겹치지 않고 requires가 있는 이름만 가리킨다, 그래프에 고리가 없고 배열 순서가 위상 순서다
// - 마디: 1부터 빈틈없이, 한 마디에 1~3개, requires는 앞 마디에만 기댄다, 단계 끝(축제·박람회)은 마지막 마디에 혼자
// - LEGACY_REQUIRES는 옛 17개를 옛 표 그대로 담는다. 옛 규칙으로 산 판(v2)은 지금 설비가 기대는 것도 다 갖고 있다
// - 한 마디 안의 패드(바닥에 함께 뜨는 것)끼리 겹치지 않는다
// - 패드는 그 마디가 열릴 때 있는 바닥 안에 있다(울타리 선에 가장자리가 닿는 것은 된다)
// - 강화 패드: 값 표, 해금표 밖, 함께 뜰 수 있는 해금 패드·서로와 겹치지 않고, 뜰 때 있는 바닥 위, 걸어 다니는 칸·설비 위가 아니다
// - 3단계 참치 왕국: 문(참치 왕국 패드)은 21차례에 혼자·시장 바닥의 보통 패드, 섬 패드는 섬 마루 위, 대관식은 마지막 차례에 혼자·조건, 제자리 업그레이드는 캠프 바닥
// - 4~6단계(참치 파티·참치 나라·참치 페스티벌): 단계 여섯, 마디 29~52 표, 문·끝·사건·등급·강화 줄·
//   새 물건 종류(계약 이름), 단계마다 합, 옛 4·5단계 id(OLD_STAGE45)가 새 표의 이름과 안 엇갈린다(고래 감개·금빛 작살대·금빛 다리만 같은 이름)
import { UNLOCKS, LEGACY_REQUIRES, CAMP, ORDER_STATION, ECON, MARKET, HARBOR, HARPOONS, KINGDOM, ISLAND, ISLAND_SHIFT, FISH_ZONES, ICEBERGS, terrainSdf, landSdf, setIsland, islandOn, STAGE2_IDS, STAGE3_IDS, STEPS, LAST_STEP1, LAST_STEP2, LAST_STEP3, MASTERY, masteryCost, ZONES, KITCHEN, LINES, TABLES, HEAP_PAD, STAGES, STAGE_IDS, LAST_STEP, PARTY, NATION, FEST, OLD_STAGE45, TIERS, RECOMMEND, stageOf, trackCost } from '../src/config.js';
import { STAGE3_LAST, RETIRED_PARTY } from '../src/config/stage4.js';
import { STAGE4_LAST, RETIRED_NATION } from '../src/config/stage5.js';
import { STAGE5_LAST, RETIRED_FEST } from '../src/config/stage6.js';

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ` — ${detail}` : ''}`);
};

// 옛(v2) 표: 저장 호환의 기준이라 시험이 따로 들고 있는다(config.js의 LEGACY_REQUIRES가 바뀌면 여기서 걸린다)
const OLD = {
  armA: { req: [], cost: 150 },
  sled: { req: ['armA'], cost: 220 },
  worker1: { req: ['armA'], cost: 380 },
  netA: { req: ['worker1'], cost: 700 },
  laserA: { req: ['worker1'], cost: 550 },
  boots: { req: ['sled'], cost: 600 },
  expand1: { req: ['laserA', 'netA'], cost: 1100 },
  tableB: { req: ['expand1'], cost: 1300 },
  lineB: { req: ['expand1'], cost: 1300 },
  armB: { req: ['lineB'], cost: 1600 },
  worker2: { req: ['lineB', 'tableB'], cost: 1900 },
  flags: { req: ['tableB'], cost: 1100 },
  netB: { req: ['armB', 'flags'], cost: 2800 },
  sled2: { req: ['sled', 'netB'], cost: 2400 },
  turbo: { req: ['netB', 'worker2'], cost: 5000 },
  premium: { req: ['turbo', 'sled2'], cost: 8500 },
  festival: { req: ['premium', 'boots'], cost: 15000 },
};
// 지금 표의 선행 중 옛 규칙으로는 안 갖춰도 되던 것. 축제 ← 요리 마당: 옛 판은 요리 마당 없이 축제를 샀다
// (그래서 v2 저장은 옛 표로 확인하고, 조건을 면제받은 판의 축제 패드는 옛 선행으로도 보인다)
const LEGACY_GAPS = { festival: ['yard'] };

const ids = UNLOCKS.map((u) => u.id);
const byId = Object.fromEntries(UNLOCKS.map((u) => [u.id, u]));

// ───── 이름과 선행 ─────
const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
check('해금 이름이 겹치지 않는다', dup.length === 0, dup.join(','));
const badReq = [];
for (const u of UNLOCKS) for (const r of u.requires) if (!byId[r] || r === u.id) badReq.push(`${u.id}→${r}`);
check('requires는 있는 해금만 가리킨다(자기 자신 제외)', badReq.length === 0, badReq.join(', '));
const notTopo = [];
{
  const seen = new Set();
  for (const u of UNLOCKS) {
    for (const r of u.requires) if (!seen.has(r)) notTopo.push(`${u.id} 앞에 ${r}가 없다`);
    seen.add(u.id);
  }
}
// 배열 순서가 위상 순서면 고리가 있을 수 없다
check('배열 순서가 위상 순서다(그래프에 고리가 없다)', notTopo.length === 0, notTopo.join(', '));
// 1단계(축제까지)는 규칙 4 그대로 26개다. 2단계 수는 줄기마다 늘어서(규칙 5: 덮밥 일꾼·회전 초밥, 항구 등) 표에서 센다
const S1_COUNT = STAGE_IDS[1].size;
const HARBOR_IDS = ['harbor', 'packer', 'ship', 'packhand', 'crane'];
// 규칙 6: 시장 조 승진(promo2)이 22마디에 끼었다
const KINGDOM_IDS = ['kingdom', 'sardine', 'pen', 'promo2', 'omakase', 'dogsled', 'royalport', 'cutter', 'pen2', 'royal', 'boat', 'goldnet', 'royalsushi', 'goldpen', 'plasma', 'royalstand', 'feeder', 'palace', 'royaldiner', 'coronation'];
// 3단계 왕실 등급(royal.js): 1·2단계 설비가 그 자리에서 올라간다. 제자리 업그레이드(IN_PLACE3)도 같은 캠프·시장·항구 바닥에 뜬다
const SUPPLY_IDS = ['royalstand', 'royaldiner', 'royalsushi', 'royalport'];
const IN_PLACE3 = ['goldnet', 'plasma', 'dogsled'];
// 규칙 6 승진 패드: 그 일꾼이 일하는 자리 곁(시장 조 승진은 3단계지만 시장 바닥에 뜬다)
const CREW_PADS = ['promo2'];
check(
  `해금이 ${UNLOCKS.length}개다(1단계 ${S1_COUNT} + 2단계 ${STAGE2_IDS.size} + 3단계 ${STAGE3_IDS.size} + 4단계 ${STAGE_IDS[4].size} + 5단계 ${STAGE_IDS[5].size} + 6단계 ${STAGE_IDS[6].size})`,
  S1_COUNT === 26 && ['bowl', 'belt', ...HARBOR_IDS].every((id) => STAGE2_IDS.has(id)) && STAGE2_IDS.size === 21 && ['hauler', 'promo1'].every((id) => STAGE2_IDS.has(id)) && [...STAGE3_IDS].join() === KINGDOM_IDS.join() && [4, 5, 6].map((n) => STAGE_IDS[n].size).join() === '9,8,6' && UNLOCKS.length === 90,
  `${UNLOCKS.length} / 2단계 ${[...STAGE2_IDS].join(',')} / 3단계 ${[...STAGE3_IDS].join(',')} / 4단계 ${[...STAGE_IDS[4]].join(',')} / 5단계 ${[...STAGE_IDS[5]].join(',')} / 6단계 ${[...STAGE_IDS[6]].join(',')}`,
);
// 단계 표(STAGES): 끝·문 id가 있고, 단계 n의 해금은 앞 단계 끝 마디 뒤 ~ 제 끝 마디, stageOf가 그 묶음과 같다
check(
  '단계 표: 단계마다 끝(finale)이 제 마지막 마디에 혼자, 문(door)이 제 첫 마디에 혼자(2단계부터), 해금 묶음과 stageOf가 맞다',
  STAGES.every((s) => byId[s.finale] && STEPS[LAST_STEP[s.n] - 1].join() === s.finale && (s.n === 1 || (byId[s.door] && byId[s.door].step === (LAST_STEP[s.n - 1] || 0) + 1 && STEPS[byId[s.door].step - 1].join() === s.door)) && [...STAGE_IDS[s.n]].every((id) => stageOf(id) === s.n)),
  STAGES.map((s) => `${s.n}: ${s.door || '-'}@${s.door ? byId[s.door].step : '-'} … ${s.finale}@${LAST_STEP[s.n]}`).join(' / '),
);
check('단계 조각의 마디 기준(stage4.js STAGE3_LAST, stage5.js STAGE4_LAST, stage6.js STAGE5_LAST)이 단계 표와 맞다', STAGE3_LAST === LAST_STEP3 && STAGE4_LAST === LAST_STEP[4] && STAGE5_LAST === LAST_STEP[5], `${STAGE3_LAST}/${LAST_STEP3} · ${STAGE4_LAST}/${LAST_STEP[4]} · ${STAGE5_LAST}/${LAST_STEP[5]}`);
// 선행을 거슬러 가면 나오는 해금 전부
const ancestors = (id, seen = new Set()) => {
  for (const r of byId[id].requires) if (!seen.has(r)) {
    seen.add(r);
    ancestors(r, seen);
  }
  return seen;
};
check(
  '4~6단계 문은 앞 단계 끝에 기대고, 그 단계 해금은 모두 그 문 뒤에만 보인다(선행을 거슬러 가면 문이 있다), 값이 있다',
  STAGES.filter((s) => s.n >= 4).every((s) => byId[s.door].requires.includes(STAGES[s.n - 2].finale) && [...STAGE_IDS[s.n]].every((id) => byId[id].cost > 0 && (id === s.door || ancestors(id).has(s.door)))),
  STAGES.filter((s) => s.n >= 4).map((s) => `${s.door} ← ${byId[s.door].requires.join(',')}`).join(' / '),
);

// ───── 마디 ─────
const stepOf = Object.fromEntries(UNLOCKS.map((u) => [u.id, u.step]));
const badStep = UNLOCKS.filter((u) => !Number.isInteger(u.step) || u.step < 1 || u.step > STEPS.length).map((u) => u.id);
check('해금마다 마디 번호가 있다(1부터 마디 수까지)', badStep.length === 0, badStep.join(','));
const sizes = STEPS.map((s) => (s ? s.length : 0));
check('마디는 빈틈없이 이어지고 한 마디에 1~3개다(바닥에 한꺼번에 많이 안 뜬다)', sizes.every((n) => n >= 1 && n <= 3), sizes.join(' '));
const backReq = [];
for (const u of UNLOCKS) for (const r of u.requires) if (stepOf[r] >= u.step) backReq.push(`${u.id}(${u.step})→${r}(${stepOf[r]})`);
check('requires는 앞 마디에만 기댄다(한 마디 안의 패드는 어느 순서로 사도 된다)', backReq.length === 0, backReq.join(', '));
const order = UNLOCKS.map((u) => u.step);
check('배열 순서가 마디 순서다', order.every((s, i) => i === 0 || s >= order[i - 1]), order.join(','));
check('축제는 1단계 마지막 마디에 혼자 뜬다(1단계 패드를 다 산 뒤)', STEPS[LAST_STEP1 - 1].join() === 'festival' && [...STAGE_IDS[1]].filter((id) => id !== 'festival').every((id) => byId[id].step < LAST_STEP1), `마디 ${LAST_STEP1}`);
check('박람회는 2단계 마지막 마디에 혼자 뜬다(2단계 패드를 다 산 뒤)', STEPS[LAST_STEP2 - 1].join() === 'expo' && byId.expo.step === LAST_STEP2 && [...STAGE2_IDS].every((id) => id === 'expo' || byId[id].step < LAST_STEP2), `마디 ${byId.expo.step}`);
check('대관식은 3단계 마지막 마디에 혼자 뜬다(3단계 패드를 다 산 뒤)', STEPS[LAST_STEP3 - 1].join() === 'coronation' && byId.coronation.step === LAST_STEP3 && [...STAGE3_IDS].every((id) => id === 'coronation' || byId[id].step < LAST_STEP3), `마디 ${byId.coronation.step}/${STEPS.length}`);
check('미리 보이는 패드는 없다(축제·박람회도 차례가 와야 뜬다)', UNLOCKS.every((u) => !u.preview), UNLOCKS.filter((u) => u.preview).map((u) => u.id).join(','));

// 조상(선행의 선행까지)
const closure = (table) => {
  const memo = {};
  const go = (id, stack = new Set()) => {
    if (memo[id]) return memo[id];
    if (stack.has(id)) throw new Error(`고리: ${[...stack, id].join(' → ')}`);
    stack.add(id);
    const s = new Set();
    for (const r of table[id] || []) {
      s.add(r);
      for (const a of go(r, stack)) s.add(a);
    }
    stack.delete(id);
    return (memo[id] = s);
  };
  for (const id of Object.keys(table)) go(id);
  return memo;
};
const REQ = Object.fromEntries(UNLOCKS.map((u) => [u.id, u.requires]));
const anc = closure(REQ);

// ───── 옛 표 ─────
const oldIds = Object.keys(OLD);
const legIds = Object.keys(LEGACY_REQUIRES);
check('LEGACY_REQUIRES는 예전 17개를 빠짐없이, 그것만 담는다', legIds.length === 17 && oldIds.every((id) => legIds.includes(id)) && legIds.every((id) => oldIds.includes(id)), legIds.join(','));
const legDiff = oldIds.filter((id) => (LEGACY_REQUIRES[id] || []).join() !== OLD[id].req.join());
check('LEGACY_REQUIRES의 줄이 예전 표와 똑같다', legDiff.length === 0, legDiff.join(','));
const legAnc = closure(LEGACY_REQUIRES);
// v2 저장은 옛 표로 확인해 다시 세운다: 그때 지금 설비가 기대는 선행(지금 표의 requires)도 이미 다 있어야 한다
const gaps = [];
for (const id of oldIds) {
  for (const r of byId[id].requires) if (!legAnc[id].has(r) && !(LEGACY_GAPS[id] || []).includes(r)) gaps.push(`${id}→${r}`);
}
check('예전 규칙으로 산 판은 지금 표의 선행도 다 갖고 있다(축제 ← 요리 마당만 예외)', gaps.length === 0, gaps.join(', '));
// 옛 값보다 내린 패드: 그 패드에 옛 값으로 나눠 낸 돈은 불러올 때 넘는 만큼 돌려준다(game.restore, 회귀 구역 L이 본다).
// 내린 것은 정해 둔 둘뿐이어야 한다(다른 값이 실수로 내려가면 여기서 걸린다)
const CHEAPER = ['turbo', 'premium'];
const cheaper = oldIds.filter((id) => byId[id].cost < OLD[id].cost);
check('예전 17개 가운데 값이 내린 것은 기계 터보와 황금 레이저뿐이다(나눠 낸 돈은 불러올 때 돌려준다)', cheaper.join() === CHEAPER.join(), cheaper.map((id) => `${id} ${OLD[id].cost}→${byId[id].cost}`).join(', '));

// ───── 함께 보이는 패드: 한 마디 ─────
const SIZE = 2;
const overlap = (a, b) => Math.abs(a.pad[0] - b.pad[0]) < SIZE - 1e-6 && Math.abs(a.pad[1] - b.pad[1]) < SIZE - 1e-6;
const clash = [];
for (const s of STEPS) {
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if (overlap(byId[s[i]], byId[s[j]])) clash.push(`${s[i]}×${s[j]}`);
}
check('한 마디 안의 패드끼리 겹치지 않는다', clash.length === 0, clash.join(', '));
// 조건을 면제받은 옛 판(prepWaived: v2에서 황금 레이저까지 산 판)은 요리 마당 없이도 축제 패드가 보인다.
// 그 판이 늘 가진 것(옛 표로 황금 레이저의 조상)이 아닌 패드는 축제 패드와 함께 보일 수 있다
{
  const owned = new Set(['premium', ...legAnc.premium]);
  const fest = byId.festival;
  // 축제 뒤에만 보이는 패드(선행을 거슬러 가면 축제: 대연회는 일부러 축제 자리)는 축제 패드와 함께 보일 수 없다
  const hit = UNLOCKS.filter((u) => u.id !== 'festival' && !owned.has(u.id) && !anc[u.id].has('festival') && overlap(u, fest)).map((u) => u.id);
  check('조건 면제 판: 축제 패드가 함께 보일 수 있는 패드와 겹치지 않는다', hit.length === 0, hit.join(','));
}

// ───── 바닥 ─────
// 본 캠프 바닥은 x가 같은 사각형을 남쪽으로 이어 붙인다: 처음 보일 때 남쪽 끝이 어디까지인지만 보면 된다.
// 2단계: 축제를 열면 부두 어귀, 부두 시장을 열면 부두와 시장 바닥이 따로 붙는다(패드는 그중 한 장 안에 있어야 한다)
const floorsFor = (a) => {
  const list = [{ x0: CAMP.base.x0, x1: CAMP.base.x1, z0: CAMP.base.z0, z1: a.has('yard') ? CAMP.yard2.z1 : a.has('expand1') ? CAMP.south.z1 : CAMP.base.z1 }];
  if (a.has('festival')) list.push(MARKET.landing);
  if (a.has('market')) list.push(CAMP.wharf, CAMP.market);
  if (a.has('harbor')) list.push(HARBOR.quay);
  if (a.has('kingdom')) list.push(KINGDOM.floor, KINGDOM.bridge);
  // 규칙 7 4단계: 참치 파티 문을 열면 파티 마당(캠프 동쪽 울타리 x 4 ~ 밀린 가판 x 11). 5단계 문은 나라 항구 새 부두와 고래 부두(다리 남쪽 마루 둘), 6단계는 새 땅이 없다
  if (a.has(STAGES[3].door)) list.push(PARTY.yard);
  if (a.has(STAGES[4].door)) list.push(NATION.pier, NATION.whalePier.main, NATION.whalePier.strip);
  return list;
};
const inFloor = (u, f) => {
  const [x, z] = u.pad;
  const h = SIZE / 2;
  return x - h >= f.x0 - 1e-9 && x + h <= f.x1 + 1e-9 && z - h >= f.z0 - 1e-9 && z + h <= f.z1 + 1e-9;
};
const inFloors = (u, fs) => fs.some((f) => inFloor(u, f));
const outside = [];
for (const u of UNLOCKS) {
  // 마디가 열릴 때는 앞 마디를 다 샀다
  const seen = new Set(UNLOCKS.filter((v) => v.step < u.step).map((v) => v.id));
  const fs = floorsFor(seen);
  if (!inFloors(u, fs)) outside.push(`${u.id} (${u.pad.join(', ')})`);
}
// 면제 판의 축제는 옛 선행만으로 보일 수 있다: 그때의 바닥에도 들어 있어야 한다
if (!inFloors(byId.festival, floorsFor(legAnc.festival))) outside.push('festival(면제 판)');
check('패드가 처음 보일 수 있을 때 있는 바닥 안에 있다', outside.length === 0, outside.join(', '));

// ───── 2단계 ─────
const s2 = [...STAGE2_IDS];
check('2단계 해금은 모두 축제 뒤에만 보인다(선행을 거슬러 가면 축제가 있다)', s2.every((id) => anc[id].has('festival')), s2.join(','));
check('부두 시장 패드는 축제 때 깔리는 부두 어귀 위에 있다', inFloor(byId.market, MARKET.landing), byId.market.pad.join(', '));
// 라인은 번호 자리(game.lines[1], [2])에 선다: 3번 손질대가 2번 레이저 없이 서면 라인 목록에 빈칸이 생긴다(축제는 2번 레이저 없이도 열린다)
check('3번 손질대는 2번 레이저 뒤에만 선다(라인 목록에 빈칸이 없다)', anc.lineC.has('lineB'), [...anc.lineC].join(','));
check('박람회는 조건(초밥·해체쇼·가득 실은 수출선)이 있다', !!byId.expo.needs && byId.expo.needs.sushi > 0 && byId.expo.needs.shows > 0 && byId.expo.needs.ships > 0, JSON.stringify(byId.expo.needs));

// ───── 2단계 항구 ─────
// 포장 일꾼은 포장대 마디에(회전 초밥이 늘 포장 일꾼 뒤: 아니면 일꾼 3호가 초밥에 묶여 포장대가 굶는다)
check('항구는 일꾼 3호 마디 뒤에 혼자 뜨고, 포장대·수출선·포장 일꾼 → 크레인·회전 초밥 → 박람회 차례다', STEPS[byId.harbor.step - 1].join() === 'harbor' && byId.harbor.step > byId.worker3.step && byId.packer.step === byId.ship.step && byId.packhand.step === byId.packer.step && byId.belt.step === byId.crane.step && byId.crane.step === byId.packer.step + 1 && byId.expo.step === byId.crane.step + 1, HARBOR_IDS.map((id) => `${id}:${byId[id].step}`).join(' '));
// 부두는 시장 바닥 북쪽 끝에 붙고 손님 길·관광 썰매 길·작살 바다·해체쇼 무대와 만나지 않는다
{
  const Q = HARBOR.quay;
  const M = CAMP.market;
  const joined = Q.z1 === M.z0 && Q.x0 >= M.x0 && Q.x1 <= M.x1;
  // 손님 길은 모두 시장 남쪽(1번 판매대 z -1.05, 관광 썰매 z -1.85) 또는 초밥 바 동쪽(x 30 너머)이다
  const clear = Q.z1 <= MARKET.tour.stop[1] && Q.x1 <= MARKET.sushi.counter.pos[0] && Q.x0 > MARKET.stage.pos[0] + 3 && Q.x0 > 6;
  check('부두는 시장 북쪽 끝에 붙고 손님 길·관광 썰매·해체쇼 무대·작살 바다를 비켜 있다', joined && clear, JSON.stringify(Q));
}
// 사슬의 다음 칸까지 8 안쪽(3번 더미 가장자리 → 쟁반 → 선반 → 싣는 칸), 서는 자리는 제 칸 안
{
  const [hx, hz] = LINES[2].heap;
  const heapEdge = [Math.min(hx + HEAP_PAD.hx + 0.95, HARBOR.packer.inStand[0]), hz - HEAP_PAD.hz - 0.95];
  const P = HARBOR.packer;
  const legs = [['3번 더미 → 쟁반', heapEdge, P.inStand], ['쟁반 → 선반', P.inStand, P.outStand], ['선반 → 싣는 칸', P.outStand, HARBOR.loadStand]];
  const far = legs.filter(([, a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 8);
  const inside = (z, [x, y]) => x >= z.x0 && x <= z.x1 && y >= z.z0 && y <= z.z1;
  const stands = inside(ZONES.packIn, P.inStand) && inside(ZONES.packIn, P.handStand) && inside(ZONES.packOut, P.outStand) && inside(ZONES.shipLoad, HARBOR.loadStand);
  check('항구 사슬: 다음 칸까지 걸어서 8 안쪽이고 서는 자리가 제 칸 안이다', far.length === 0 && stands, legs.map(([n, a, b]) => `${n} ${Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(1)}`).join(', '));
  // 큰길(위 세 구간) 위에 패드가 깔리지 않는다: 쟁반·선반·싣는 칸이 다 선 뒤(크레인 마디부터)에 뜨는 패드와 구간 선분이 만나지 않는다
  const segHitsRect = ([ax, az], [bx, bz], r) => {
    for (let i = 0; i <= 40; i++) {
      const k = i / 40;
      const x = ax + (bx - ax) * k;
      const z = az + (bz - az) * k;
      if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return true;
    }
    return false;
  };
  // 쟁반 → 선반은 포장대 남동쪽 모서리를 돌아간다
  const corner = [P.body.x1 + 0.45, P.body.z1 + 0.45];
  const routes = [[heapEdge, P.inStand], [P.inStand, corner], [corner, P.outStand], [P.outStand, HARBOR.loadStand]];
  const onRoute = UNLOCKS.filter((u) => u.step > byId.packer.step).filter((u) => routes.some(([a, b]) => segHitsRect(a, b, { x0: u.pad[0] - 1, x1: u.pad[0] + 1, z0: u.pad[1] - 1, z1: u.pad[1] + 1 }))).map((u) => u.id);
  check('항구 큰길(3번 더미 → 쟁반 → 선반 → 싣는 칸) 위에 그 뒤 마디의 패드가 없다', onRoute.length === 0, onRoute.join(','));
}
// ───── 나눔 일꾼·승진 ─────
{
  const C6 = { hauler: { step: 15, req: ['lineB', 'market'] }, promo1: { step: 19, req: ['worker1', 'worker2', 'prep'] }, promo2: { step: 22, req: ['worker3', 'packhand', 'kingdom'] } };
  const bad = Object.entries(C6).filter(([id, w]) => !byId[id] || byId[id].step !== w.step || byId[id].requires.join() !== w.req.join() || !(byId[id].cost > 0) || !byId[id].name || !byId[id].desc);
  check('규칙 6 새 해금: 나눔 일꾼 15마디(2번 레이저·부두 시장), 캠프 조 승진 19마디(일꾼 1·2호·주방 보조), 시장 조 승진 22마디(일꾼 3호·포장 일꾼·왕국), 값·이름·설명이 있다', bad.length === 0, Object.keys(C6).map((id) => (byId[id] ? `${id}:${byId[id].step} ← ${byId[id].requires.join('+')} $${byId[id].cost}` : `${id} 없음`)).join(' / '));
  // 나눔 일꾼은 캠프 확장·황금 레이저 자리, 캠프 조 승진은 일꾼 고용 자리. 시장 조 승진은 일꾼 3호 자리가 항구 큰길 위라 비켜 선다(위 검사)
  check('규칙 6 패드 자리: 나눔 일꾼 = 캠프 확장 자리, 캠프 조 승진 = 일꾼 고용 자리, 시장 조 승진은 시장 바닥(3번 더미 북쪽 · 쟁반 서쪽)', byId.hauler.pad.join() === byId.expand1.pad.join() && byId.promo1.pad.join() === byId.worker1.pad.join() && inFloor(byId.promo2, CAMP.market) && Math.hypot(byId.promo2.pad[0] - LINES[2].heap[0], byId.promo2.pad[1] - LINES[2].heap[1]) < 4.5, `${byId.hauler.pad} / ${byId.promo1.pad} / ${byId.promo2.pad}`);
  check('규칙 6 값(ECON.core)이 있다: 일판·나눔 일꾼·승진·덮밥·섞어 싣기·부두 깔판', !!ECON.core && ['board', 'tier', 'hauler', 'promo', 'don', 'carry', 'pallet'].every((k) => ECON.core[k] && typeof ECON.core[k] === 'object') && !!ECON.core.carry.slots && typeof ECON.core.carry.slots === 'object' && ECON.pot.simmer === ECON.core.don.simmer && ECON.pot.outCap === ECON.core.don.shelf && ECON.counter.jeonCap === ECON.core.don.counter && ECON.bowl.carry === ECON.core.don.bowlCarry, JSON.stringify({ pot: ECON.pot, jeon: ECON.counter.jeonCap, bowl: ECON.bowl }));
  check('화물 썰매 설명이 섞어 싣기를 말한다', /섞어/.test(byId.sled3.desc), byId.sled3.desc);
  // 일 등급은 판매대 < 그릴 < 초밥 < 포장대 < 나눔 일꾼이고 4단계에서도 그대로다(값 먼저 등급 뒤집기는 없다).
  // 4단계 일꾼은 급함 차례(ECON_PARTY.crew.rank)로 고른다: 급한 손님 > 모둠 > 김밥 > 채우기 > 쌓아 두기, 더 빠르고 더 많이 든다
  const TR = ECON.core.tier;
  const CR = ECON.party.crew;
  const RK = CR && CR.rank;
  check('일 등급은 판매대 < 그릴 < 초밥 < 포장대 < 나눔 일꾼이고 4단계 등급 뒤집기(tierFeast)가 없다', !ECON.core.tierFeast && TR.table < TR.grill && TR.grill < TR.sushi && TR.sushi < TR.packer && TR.packer < TR.hauler && byId[STAGES[3].door].step > byId.promo2.step, JSON.stringify({ TR }));
  check('4단계 똑똑한 일꾼(ECON_PARTY.crew): rank urgent > moduum > roller > fill > store, 걸음 배율 ≥ 1, 품은 예전(서빙 6·면 일꾼 8)보다 크다', !!RK && RK.urgent > RK.moduum && RK.moduum > RK.roller && RK.roller > RK.fill && RK.fill > RK.store && CR.speedMul >= 1 && CR.carry.server >= 6 && CR.carry.face >= 8 && CR.carry.bowl >= ECON.bowl.carry && CR.face.speed >= 3.8 && ECON.party.helpers.server === CR.carry.server, JSON.stringify(CR));
  const WF = ECON.party.window.fold;
  check('ㄷ자 가판 창 칸(window.fold)은 쾌속 썰매 품보다 커서 든 짐이 빈 창에 다 올라간다, 접기 전 칸보다 크다', !!WF && ['kimbapCap', 'sushiCap', 'moduumCap', 'whaleCap'].every((k) => WF[k] >= ECON.kingdom.carryBag4 && WF[k] > ECON.party.window[k]) && ECON.party.counter.dwell > 0, JSON.stringify(WF));
  // 4단계 덮밥 손님 값(ECON.party.don)·파티 등급·썰매·냉동 창고 값은 없앴다(ECON.retired로 돌려준다)
  check('v3: 없앤 4~6단계 값(party.don·tier·sled·freezer · nation.sled·tier·liners·canbelt · fest.sled·launcher·otoro)이 ECON에 남지 않는다', ['don', 'tier', 'sled', 'freezer'].every((k) => !(k in ECON.party)) && ['sled', 'tier', 'liners', 'canbelt'].every((k) => !(k in ECON.nation)) && ['sled', 'launcher', 'otoro'].every((k) => !(k in ECON.fest)), [Object.keys(ECON.party), Object.keys(ECON.nation), Object.keys(ECON.fest)].map((k) => k.join(',')).join(' / '));
  const PW = ECON.core.pallet.wants;
  check('부두 깔판 wants: 수출선 wants와 같은 길이로 차례마다 더 많이 산다, 시장 조 승진 설명이 배를 말한다', Array.isArray(PW) && PW.length === ECON.ship.wants.length && PW.every((v, i) => Number.isInteger(v) && v > ECON.ship.wants[i] && (i === 0 || v >= PW[i - 1])) && /배가/.test(byId.promo2.desc), `${JSON.stringify(PW)} / ${JSON.stringify(ECON.ship.wants)} · ${byId.promo2.desc}`);
}

// ───── 3단계 참치 왕국 ─────
{
  const s3 = [...STAGE3_IDS];
  check('3단계 해금은 모두 박람회 뒤에만 보인다(선행을 거슬러 가면 박람회가 있다)', s3.every((id) => anc[id].has('expo')), s3.join(','));
  // 문은 값이 있는 보통 패드다(결제 창을 흉내 내는 장난 문은 없다)(값 0 패드는 그리지 못한다: pads.js paid / cost)
  check('3단계 문(참치 왕국)은 21차례에 혼자, 값이 있는 보통 패드(시장 바닥), 장난 패드는 없다', STEPS[byId.kingdom.step - 1].join() === 'kingdom' && byId.kingdom.step === LAST_STEP2 + 1 && byId.kingdom.cost > 0 && UNLOCKS.every((u) => !u.joke) && inFloor(byId.kingdom, CAMP.market), `마디 ${byId.kingdom.step} · $${byId.kingdom.cost}`);
  const n = byId.coronation.needs;
  check('대관식은 조건(대뱃살·왕실 만족·강화)이 있다', !!n && n.otoro > 0 && n.royals > 0 && n.mastery > byId.expo.needs.mastery, JSON.stringify(n));
  // 섬은 왕국을 열 때 솟는다(setIsland): 그 전의 지도는 섬이 없는 처음 지도 그대로다(1·2단계 판은 땅·참치 구역·얼음 덩어리가 같아야 한다)
  const V1_ZONES = [{ x0: -26, x1: 18, z0: -27, z1: -11 }, { x0: -28, x1: -13.2, z0: -11, z1: 14 }];
  const V1_BERGS = [[-13.6, -13.4, 0.8], [7.4, -14.4, 0.9], [16.8, -11.8, 0.85], [-16.2, -1.6, 0.8], [-15.4, 8.4, 0.7]];
  // 섬이 없는 처음 지도의 landSdf 값(섬 가운데·다리 길·섬 북동쪽 바다·캠프 서쪽 해안·캠프 가운데·먼바다·자리 지킴 섬)
  const V1_LAND = [[-31, -1.5, 19.999071047314835], [-17, -1.6, 6.255838537467722], [-24, -8, 13.066426337520866], [-12, 4, 1.2792236418331941], [-10.9, -1.6, -0.0008132052647069733], [0, 0, -8.835028068974571], [-20, -20, 14.666444728272149], [-60, -60, -0.03678529849818021]];
  const sameMap = () => JSON.stringify(FISH_ZONES) === JSON.stringify(V1_ZONES) && JSON.stringify(ICEBERGS) === JSON.stringify(V1_BERGS) && V1_LAND.every(([x, z, v]) => Math.abs(landSdf(x, z) - v) < 1e-9);
  let westLand = 0;
  for (let x = -45; x <= -12; x += 0.5) for (let z = -30; z <= 25; z += 0.5) if (terrainSdf(x, z) <= 0) westLand++;
  check('섬이 솟기 전(왕국 전)의 지도는 v1.0.0 그대로다(참치 구역·얼음 덩어리·해안선 거리, 캠프 서쪽 바다에 땅 없음)', !islandOn() && sameMap() && westLand === 0, `구역 ${JSON.stringify(FISH_ZONES)} · 얼음 ${JSON.stringify(ICEBERGS[3])} · 서쪽 땅 ${westLand}칸 · ${V1_LAND.map(([x, z, v]) => `(${x},${z}) ${landSdf(x, z).toFixed(4)}/${v.toFixed(4)}`).join(' ')}`);
  const zones0 = FISH_ZONES;
  const berg0 = ICEBERGS[3];
  setIsland(true);
  const S = ISLAND_SHIFT;
  check(
    '섬이 솟으면(setIsland) 섬 가운데가 땅이 되고, 넷째 얼음 덩어리·참치 서쪽 구역이 그 자리에서(같은 배열) 새 값으로 바뀐다',
    islandOn() && landSdf(-31, -1.5) < -5 && FISH_ZONES === zones0 && ICEBERGS[3] === berg0 && FISH_ZONES[1].x0 === -21.5 && ICEBERGS[3].join() === '-17,-6.2,0.8' && S.bergTo.join() === '-17,-6.2' && S.zoneX0[1] === -21.5 && S.edgeX.join() === '-27,-21',
    `섬 가운데 ${landSdf(-31, -1.5).toFixed(2)} · 구역 ${FISH_ZONES[1].x0} · 얼음 ${ICEBERGS[3].join(',')}`,
  );
  // 섬: 마루가 섬 땅 안(해안에서 1.2 넘게 안쪽), 다리는 캠프 서쪽 울타리에서 섬 마루까지 이어진다
  const F = KINGDOM.floor;
  let worst = -Infinity;
  for (let i = 0; i <= 28; i++) {
    for (const [x, z] of [[F.x0 + ((F.x1 - F.x0) * i) / 28, F.z0], [F.x0 + ((F.x1 - F.x0) * i) / 28, F.z1], [F.x0, F.z0 + ((F.z1 - F.z0) * i) / 28], [F.x1, F.z0 + ((F.z1 - F.z0) * i) / 28]]) worst = Math.max(worst, terrainSdf(x, z));
  }
  const Bd = KINGDOM.bridge;
  check('섬 마루는 섬 땅 안(해안에서 1.2 넘게 안쪽)이고 다리가 캠프 서쪽 울타리와 섬 마루를 잇는다', worst < -1.2 && Bd.x1 === CAMP.base.x0 && Bd.x0 < F.x1 && Bd.z0 >= F.z0 && Bd.z1 <= F.z1 && KINGDOM.gap[0] < Bd.z0 && KINGDOM.gap[1] > Bd.z1, `가장 바깥 ${worst.toFixed(2)} · 섬 ${JSON.stringify(ISLAND)}`);
  // 다리 길 위에 얼음 덩어리가 없다(배경 참치 떼가 그 둘레를 돈다)
  check('섬 패드는 섬 마루 위다(문·제자리 업그레이드·왕실 등급·승진 빼고)', s3.filter((id) => id !== 'kingdom' && !IN_PLACE3.includes(id) && !SUPPLY_IDS.includes(id) && !CREW_PADS.includes(id)).every((id) => inFloor(byId[id], F)), s3.map((id) => `${id} ${byId[id].pad.join(',')}`).join(' / '));
  const camp = { x0: CAMP.base.x0, x1: CAMP.base.x1, z0: CAMP.base.z0, z1: CAMP.yard2.z1 };
  check('3단계에도 1·2단계 설비의 제자리 업그레이드가 있다(황금 그물·플라즈마 레이저·쾌속 썰매, 캠프 바닥)', IN_PLACE3.every((id) => STAGE3_IDS.has(id) && inFloor(byId[id], camp)), IN_PLACE3.map((id) => `${id} ${byId[id].pad.join(',')}`).join(' / '));
  // 3단계 차례 표(마디마다 섬 사슬 하나 이상 + 1·2단계 설비 업그레이드 하나, 왕실 행차는 3단계 가운데)
  // 22마디에 시장 조 승진. 황금 가두리가 얼음 궁전보다 한 마디 앞(공급을 먼저 늘리고 손님을 늘린다)
  const S3_STEPS = [['kingdom'], ['sardine', 'pen', 'promo2'], ['omakase', 'dogsled', 'royalport'], ['cutter', 'pen2', 'royal'], ['boat', 'goldnet', 'royalsushi'], ['goldpen', 'plasma', 'royalstand'], ['feeder', 'palace', 'royaldiner'], ['coronation']];
  const got3 = STEPS.slice(LAST_STEP2, LAST_STEP3).map((s) => [...s]);
  check('3단계 차례 표: 21 왕국 · 22 정어리 그물·가두리·시장 조 승진 · 23 오마카세·쾌속 썰매·왕실 항구 · 24 해체 장인·가두리 2호·왕실 행차 · 25 정어리 배·황금 그물·왕실 초밥 바 · 26 황금 가두리·플라즈마·왕실 판매대 · 27 먹이 일꾼·얼음 궁전·왕실 식당 · 28 대관식', JSON.stringify(got3) === JSON.stringify(S3_STEPS) && LAST_STEP3 === LAST_STEP2 + S3_STEPS.length, got3.map((s, i) => `${LAST_STEP2 + 1 + i}:${s.join('+')}`).join(' '));
  // 왕실 행차는 궁전이 없어도 온다(왕의 썰매는 왕국을 열 때 서는 성문에서 나온다): 대뱃살 바(대뱃살을 받는 곳)만 기댄다
  check('왕실 행차는 얼음 궁전에 기대지 않고 대뱃살 바 바로 다음 마디에 뜬다', !anc.royal.has('palace') && byId.royal.requires.includes('omakase') && byId.royal.step === byId.omakase.step + 1 && byId.royal.step < byId.palace.step, `행차 ${byId.royal.step} ← ${byId.royal.requires.join(',')} · 궁전 ${byId.palace.step}`);
  // 왕실 등급 넷: 값 배율(ECON.kingdom.supply), 그 설비에 기대고(선행), 마디마다 하나씩, 이름표
  const SUP = ECON.kingdom.supply;
  const supplyReq = { royalstand: 'tableB', royaldiner: 'yard', royalsushi: 'sushi', royalport: 'ship' };
  check(
    '왕실 등급 넷(판매대·식당·초밥 바·항구): 값 배율이 1보다 크고, 그 설비와 왕국에 기대며, 23·25·26·27차례에 하나씩(먼 설비부터: 항구 · 초밥 바 · 판매대 · 식당) 뜬다',
    [SUP.stand, SUP.diner, SUP.sushi, SUP.port].every((v) => typeof v === 'number' && v > 1) && SUPPLY_IDS.every((id) => byId[id] && byId[id].requires.includes(supplyReq[id]) && byId[id].requires.includes('kingdom') && byId[id].cost > 0) && SUPPLY_IDS.map((id) => byId[id].step).join() === '26,27,25,23',
    SUPPLY_IDS.map((id) => `${id}:${byId[id] ? `${byId[id].step} $${byId[id].cost} ← ${byId[id].requires.join('+')}` : '없음'}`).join(' / ') + ` · ${JSON.stringify(SUP)}`,
  );
  // 패드는 그 설비 곁이다(판매대 하나·식당 창구·초밥 바 카운터나 돈 자리·부두 싣는 칸에서 4.5칸 안)
  const near = { royalstand: [TABLES[0].pos, TABLES[1].pos], royaldiner: [KITCHEN.counter.pos], royalsushi: [MARKET.sushi.counter.pos, MARKET.sushi.cash], royalport: [HARBOR.loadStand, HARBOR.cash] };
  const far = SUPPLY_IDS.filter((id) => !near[id].some(([x, z]) => Math.hypot(byId[id].pad[0] - x, byId[id].pad[1] - z) <= 4.5));
  check('왕실 등급 패드는 그 설비 곁에 뜬다(4.5칸 안)', far.length === 0, SUPPLY_IDS.map((id) => `${id} ${near[id].map(([x, z]) => Math.hypot(byId[id].pad[0] - x, byId[id].pad[1] - z).toFixed(1)).join('/')}`).join(', '));
  // 사슬: 그물 발판 → 정어리 상자 → 먹이 칸 → (레일) → 해체대 → 카운터. 서는 자리가 제 칸 안이다
  const inside = (z, [x, y]) => (z.r != null ? (x - z.x) ** 2 + (y - z.z) ** 2 <= z.r * z.r : x >= z.x0 && x <= z.x1 && y >= z.z0 && y <= z.z1);
  const stands = inside(ZONES.sardineBox, KINGDOM.sardine.boxStand) && KINGDOM.pens.every((p) => inside(p.feed, p.stand)) && inside(ZONES.blockSpot, [KINGDOM.spot.x, KINGDOM.spot.z]);
  check('왕국 사슬: 정어리 상자·먹이 칸·해체 발판의 서는 자리가 제 칸 안이다', stands, JSON.stringify(KINGDOM.pens.map((p) => p.stand)));
  // 손님 줄(카운터 서쪽 세 줄)은 마루 안이고 궁전 터와 겹치지 않는다
  const Q = KINGDOM.queue;
  const back = Q.start[0] - (Q.gap * Math.ceil(ECON.kingdom.maxQueue / Q.lanes) + 0.6);
  const laneZ = [0, 1, 2].map((l) => Q.start[1] + (l - 1) * Q.laneGap);
  check('오마카세 손님 줄은 마루 안이고 궁전 터 남쪽이다', back > F.x0 && laneZ.every((z) => z > KINGDOM.palace.z1 && z < F.z1) && KINGDOM.approachZ > KINGDOM.palace.z1, `줄 뒤 x ${back.toFixed(2)} · 줄 z ${laneZ.join(',')}`);
  // 다리 길 위에 얼음 덩어리가 없다(섬이 솟은 뒤)
  const bergOnBridge = ICEBERGS.some(([x, z, s]) => x + s > Bd.x0 && x - s < Bd.x1 && z + s > Bd.z0 - 0.6 && z - s < Bd.z1 + 0.6);
  check('섬이 솟은 뒤 다리 길 위에 얼음 덩어리가 없다', !bergOnBridge, JSON.stringify(ICEBERGS));
  // 되돌리면(검사만 쓴다) 섬 전 지도로 돌아온다. 아래 검사는 섬 전 지도로 본다
  setIsland(false);
  check('setIsland(false)면 지도가 v1.0.0으로 돌아온다', !islandOn() && sameMap() && FISH_ZONES === zones0 && ICEBERGS[3] === berg0, JSON.stringify(ICEBERGS[3]));
  // 임금님 발판(왕실 행차가 오는 동안·기다리는 동안만 보인다, 원 하나): 섬 마루 안, 썰매가 서는 자리 곁(썰매 몸통 밖), 서서 일하는 칸·설비 몸통·
  // 궁전 터와 안 겹치고, 오마카세 손님 길(오는 길·나가는 길)에서 손님 몸 하나 넘게 떨어져 있다. 행차 동안 함께 보일 수 있는 패드(왕실 행차
  // 마디부터의 해금 패드, 강화 패드) 위가 아니다: 서서 바치는 동안 그 패드가 돈을 빨아 간다
  {
    const S = KINGDOM.royalServe;
    const [sx, sz] = KINGDOM.royalStop;
    const box = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
    const circleHits = (o) => {
      if (o.r != null) return Math.hypot(o.x - S.x, o.z - S.z) < o.r + S.r - 1e-9;
      const nx = Math.max(o.x0, Math.min(S.x, o.x1));
      const nz = Math.max(o.z0, Math.min(S.z, o.z1));
      return Math.hypot(nx - S.x, nz - S.z) < S.r - 1e-9;
    };
    const segDist = ([ax, az], [bx, bz]) => {
      const dx = bx - ax;
      const dz = bz - az;
      const k = Math.max(0, Math.min(1, ((S.x - ax) * dx + (S.z - az) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(ax + dx * k - S.x, az + dz * k - S.z);
    };
    const inFloorS = S.x - S.r >= F.x0 && S.x + S.r <= F.x1 && S.z - S.r >= F.z0 && S.z + S.r <= F.z1;
    // 썰매(길이 2.3 · 폭 1.2, 동쪽을 보고 선다) 곁: 발판 가운데가 썰매 몸통 밖이고 서는 자리에서 2 안쪽
    const nearSled = Math.hypot(S.x - sx, S.z - sz) <= 2 && (Math.abs(S.x - sx) > 1.15 + 0.3 || Math.abs(S.z - sz) > 0.6 + 0.3);
    const C = KINGDOM.counter;
    const Bk = KINGDOM.block;
    const P = KINGDOM.palace;
    const solid = {
      counter: box(C.pos[0] - 0.62, C.pos[0] + 0.62, C.pos[1] - C.len / 2 - 0.15, C.pos[1] + C.len / 2 + 0.15),
      block: box(Bk.pos[0] - 0.58, Bk.pos[0] + 0.58, Bk.pos[1] - Bk.len / 2 - 0.08, Bk.pos[1] + Bk.len / 2 + 0.08),
      rack0: { x: KINGDOM.rack[0][0], z: KINGDOM.rack[0][1], r: 0.32 },
      rack1: { x: KINGDOM.rack[1][0], z: KINGDOM.rack[1][1], r: 0.32 },
      palace: box(P.x0, P.x1, P.z0, P.z1),
      sardineBox: box(KINGDOM.sardine.box[0] - 0.9, KINGDOM.sardine.box[0] + 0.9, KINGDOM.sardine.box[1] - 0.55, KINGDOM.sardine.box[1] + 0.55),
      sardineNet: box(KINGDOM.sardine.machine[0] - 1.65, KINGDOM.sardine.machine[0] + 1.65, KINGDOM.sardine.machine[1] - 0.85, KINGDOM.sardine.machine[1] + 0.85),
      ...Object.fromEntries(['sardineBtn', 'sardineBox', 'blockSpot', 'feed1', 'feed2', 'kingdomCash'].map((k) => [`칸 ${k}`, ZONES[k]])),
    };
    const hitSolid = Object.entries(solid).filter(([, o]) => circleHits(o)).map(([k]) => k);
    // 손님 길: 길 쪽 줄(0번 줄, 반 칸 어긋남) 맨 앞 → 나가는 길 → 궁전 문, 설정의 나가는 길, 궁전 문 → 줄 뒤(오는 길)
    const Q = KINGDOM.queue;
    const head0 = [Q.start[0] + Q.dir[0] * 0.3, Q.start[1] - Q.laneGap];
    const out0 = [head0[0] + Q.dir[0] * 0.35, KINGDOM.exit[0][1]];
    const backX = Q.start[0] + Q.dir[0] * (Q.gap * Math.ceil(ECON.kingdom.maxQueue / Q.lanes) + 0.6);
    const paths = [
      [head0, out0],
      [out0, KINGDOM.exit[KINGDOM.exit.length - 1]],
      ...KINGDOM.exit.slice(1).map((p, i) => [KINGDOM.exit[i], p]),
      [KINGDOM.spawn, [backX, KINGDOM.approachZ]],
    ];
    const pathGap = Math.min(...paths.map(([a, b]) => segDist(a, b)));
    // 행차 동안 함께 보일 수 있는 패드
    const royalStep = byId.royal.step;
    const padsDuring = [...UNLOCKS.filter((u) => u.id !== 'royal' && u.step >= royalStep), ...MASTERY.tracks.map((t) => ({ id: `mastery-${t.id}`, pad: t.pad }))];
    const onPad = padsDuring.filter((u) => circleHits(box(u.pad[0] - SIZE / 2, u.pad[0] + SIZE / 2, u.pad[1] - SIZE / 2, u.pad[1] + SIZE / 2))).map((u) => u.id);
    check(
      '임금님 발판은 섬 마루 안, 썰매 곁이고 서서 일하는 칸·설비·궁전 터·손님 길·행차 동안 보일 수 있는 패드와 안 겹친다',
      inFloorS && nearSled && hitSolid.length === 0 && pathGap >= S.r + 0.35 && onPad.length === 0,
      `발판 ${JSON.stringify(S)} · 마루 안 ${inFloorS} · 썰매 곁 ${nearSled} · 겹침 ${hitSolid.join(',') || '없음'} · 손님 길까지 ${pathGap.toFixed(2)} · 패드 ${onPad.join(',') || '없음'}`,
    );
  }
}

// 2단계는 새 자리(시장)만이 아니라 1단계 설비가 제자리에서 올라가는 업그레이드도 담는다(공간 활용)
const inPlace = ['harpoon2', 'sauce', 'prep', 'bowl', 'twin'];
check('2단계에 1단계 설비의 제자리 업그레이드가 있다(강철 작살·양념 꼬치·주방 보조·덮밥 일꾼·쌍집게 로봇팔)',inPlace.every((id) => STAGE2_IDS.has(id) && inFloor(byId[id], { x0: CAMP.base.x0, x1: CAMP.base.x1, z0: CAMP.base.z0, z1: CAMP.yard2.z1 })), inPlace.map((id) => `${id} ${byId[id].pad.join(',')}`).join(' / '));

// 규칙 5: 2단계에 들어서면 시장으로 가야 하니 요리 마당 일손(주방 보조·덮밥 일꾼)은 부두 시장 바로 다음 마디에 뜬다
check('요리 마당 일손(주방 보조·덮밥 일꾼)은 부두 시장 바로 다음 마디다', byId.prep.step === byId.market.step + 1 && byId.bowl.step === byId.market.step + 1, `시장 ${byId.market.step} · 보조 ${byId.prep.step} · 덮밥 일꾼 ${byId.bowl.step}`);
check('초밥 재료 쟁반은 화물 썰매 한 번(24장)보다 작지 않다', ECON.sushi.inCap >= ECON.carryBag3, `${ECON.sushi.inCap} / ${ECON.carryBag3}`);

// ───── 강화 패드(규칙 5: 사라지지 않고 단계가 오르는 패드) ─────
{
  const PRICES = [6000, 10000, 17000, 29000, 50000, 85000];
  const costs = [];
  for (let n = 1; n <= MASTERY.maxLevel + 1; n++) costs.push(masteryCost(n));
  const tidy = costs.slice(PRICES.length).every((v, i) => {
    const raw = PRICES[PRICES.length - 1] * MASTERY.grow ** (i + 1);
    const unit = 10 ** (Math.floor(Math.log10(v)) - 1) / 2;
    return Number.isInteger(v / unit) && Math.abs(v - raw) / raw < 0.03;
  });
  check(
    '강화 패드 값: 처음 여섯 단계는 6,000~85,000 표 그대로, 그 뒤로는 1.7배씩 깔끔한 수로 끝없이 오른다(마지막 단계 값은 돈 상한 위)',
    PRICES.every((v, i) => costs[i] === v) && costs.every((v, i) => i === 0 || v > costs[i - 1]) && tidy && costs[costs.length - 1] > 1e12,
    costs.slice(0, 10).join(', '),
  );
  // 줄마다 값 배율(회수 기간 실측): 줄마다 값이 단계마다 오르고, 2단계 줄(구이·덮밥·초밥)의 Lv.1~2는 바탕 사다리 그대로라
  // 박람회 조건(강화 6)을 가장 싸게 채우는 값이 $48,000 그대로다(2단계 기록 조건). 대뱃살은 많이 팔려 3.5배
  const S2T = MASTERY.tracks.filter((t) => ['gui', 'don', 'sushi'].includes(t.id));
  const ladders = MASTERY.tracks.map((t) => Array.from({ length: t.costs?.length || 12 }, (_, i) => trackCost(t, i + 1)));
  const cheapest = (need, tracks) => {
    const lv = tracks.map(() => 0);
    let sum = 0;
    for (let i = 0; i < need; i++) {
      let k = 0;
      for (let j = 1; j < tracks.length; j++) if (trackCost(tracks[j], lv[j] + 1) < trackCost(tracks[k], lv[k] + 1)) k = j;
      sum += trackCost(tracks[k], lv[k] + 1);
      lv[k]++;
    }
    return sum;
  };
  const expoNeed = byId.expo.needs.mastery;
  // 덮밥 강화의 늦은 배율(costLate, Lv.5부터 ×3)은 박람회 전에도 붙는다(박람회 전에 사서 배율을 피하는 길을 막는다).
  // 줄 배율(costMult)만 박람회 뒤부터다. 늦은 배율이 붙는 단계는 어느 단계 끝 조건의 가장 싼 길에도 없다(Lv.5 이상)
  const lateAt = (t, n) => !!t.costLate && n >= t.costLate[0];
  check(
    '강화 줄 값 배율(costMult)은 박람회 뒤부터다: 박람회 전에는 바탕 사다리 그대로(2단계 경제·기록 조건), 늦은 배율(costLate)만 박람회 전에도 붙는다',
    MASTERY.tracks.filter((t) => !t.costs).every((t) => Array.from({ length: 12 }, (_, i) => i + 1).every((n) => trackCost(t, n, false) === (lateAt(t, n) ? Math.round(masteryCost(n) * t.costLate[1]) : masteryCost(n)))),
    MASTERY.tracks.map((t) => `${t.id} ${trackCost(t, 3, false)}/${trackCost(t, 3)}${t.costLate ? ` Lv.${t.costLate[0]} ${trackCost(t, t.costLate[0], false)}/${trackCost(t, t.costLate[0])}` : ''}`).join(' · '),
  );
  {
    const don = MASTERY.tracks.find((t) => t.id === 'don');
    const L = don.costLate[0];
    check(
      `덮밥 강화 Lv.5~7을 박람회 전에 사도 늦은 배율 ×${don.costLate[1]}을 피하지 못한다(박람회 전 값 ≥ 박람회 뒤 값: 9절 A5)`,
      [L, L + 1, L + 2].every((n) => trackCost(don, n, false) >= trackCost(don, n) && trackCost(don, n, false) >= masteryCost(n) * don.costLate[1]),
      [L, L + 1, L + 2].map((n) => `Lv.${n} ${trackCost(don, n, false)}/${trackCost(don, n)}`).join(' · '),
    );
  }
  check(
    '강화 줄 값: 줄마다 단계가 오를수록 비싸고, 구이·덮밥·초밥 Lv.1~2는 바탕 사다리 그대로라 박람회 조건을 가장 싸게 채우는 값이 $48,000이다',
    ladders.every((l) => l.every((v, i) => i === 0 || v > l[i - 1])) && S2T.every((t) => trackCost(t, 1) === masteryCost(1) && trackCost(t, 2) === masteryCost(2)) && cheapest(expoNeed, S2T) === 48000,
    MASTERY.tracks.map((t, i) => `${t.id} ${ladders[i].slice(0, 5).join('/')}`).join(' · ') + ` · 박람회 강화 ${expoNeed} = $${cheapest(expoNeed, S2T)}`,
  );
  const mids = MASTERY.tracks.map((t) => t.id);
  const padIds = mids.map((id) => `mastery-${id}`);
  check(
    '강화 패드는 구이·덮밥·초밥·대뱃살 넷이고 해금표 밖이다(이름이 해금과 겹치지 않고, 뜨는 조건은 있는 해금만 가리킨다)',
    mids.slice(0, 4).join() === 'gui,don,sushi,otoro' && new Set(mids).size === mids.length && padIds.every((id) => !byId[id]) && MASTERY.tracks.every((t) => t.when.length > 0 && t.when.every((w) => byId[w])),
    MASTERY.tracks.map((t) => `${t.id}←${t.when.join('+')}`).join(' '),
  );
  check(
    '강화 패드 배율은 한 단계에 바탕값의 25%씩 더한다(Lv.4 = 2배)',
    MASTERY.step === 0.25 && 1 + MASTERY.step * 4 === 2 && MASTERY.tracks.map((t) => t.kind).slice(0, 4).join() === 'gui,jeon,sushi,otoro',
    `${MASTERY.step}`,
  );
  check('박람회 조건에 강화 단계 합(mastery)이 있다(어느 패드로 나눠 채워도 된다)', Number.isInteger(byId.expo.needs.mastery) && byId.expo.needs.mastery > 0, JSON.stringify(byId.expo.needs));
  check('강화 패드도 길목 패드처럼 기본보다 오래 서 있어야 돈을 받는다', MASTERY.dwell >= ECON.padDwell && MASTERY.tracks.every((t) => (t.dwell ?? MASTERY.dwell) >= MASTERY.dwell), MASTERY.tracks.map((t) => `${t.id} ${t.dwell ?? MASTERY.dwell}`).join(', '));

  // 강화 패드는 1단계를 다 짓고 when(과 그 선행)을 다 갖춘 뒤에 뜬다: 그때 안 샀을 수 있는 해금 패드(2단계에서 when의 조상이 아닌 것)는 함께 보일 수 있다
  const asPad = (t) => ({ pad: t.pad });
  // 4~6단계 줄(규칙 7)은 when이 그 단계 해금이라 그 앞 마디는 다 샀다(마디 공개: 지금 마디의 패드만 뜬다)
  const seenFor = (t) => {
    const late = Math.max(...t.when.map((w) => byId[w].step));
    const s = new Set(UNLOCKS.filter((u) => u.step <= LAST_STEP1 || (late > LAST_STEP3 && u.step < late)).map((u) => u.id));
    for (const w of t.when) {
      s.add(w);
      for (const a of anc[w]) s.add(a);
    }
    return s;
  };
  const clashM = [];
  const off = [];
  for (const t of MASTERY.tracks) {
    const seen = seenFor(t);
    for (const u of UNLOCKS) if (!seen.has(u.id) && overlap(asPad(t), u)) clashM.push(`${t.id}×${u.id}`);
    if (!inFloors(asPad(t), floorsFor(seen))) off.push(`${t.id} (${t.pad.join(', ')})`);
  }
  for (let i = 0; i < MASTERY.tracks.length; i++) for (let j = i + 1; j < MASTERY.tracks.length; j++) if (overlap(asPad(MASTERY.tracks[i]), asPad(MASTERY.tracks[j]))) clashM.push(`${MASTERY.tracks[i].id}×${MASTERY.tracks[j].id}`);
  check('강화 패드는 서로, 그리고 함께 뜰 수 있는 해금 패드와 겹치지 않는다', clashM.length === 0, clashM.join(', '));
  check('강화 패드는 뜰 때 있는 바닥 안에 있다', off.length === 0, off.join(', '));

  // 걸을 수 있는 땅: 패드(2×2)가 서서 일하는 칸(내려놓는 칸·집는 칸·발판·돈다발 원: ZONES)과 설비 몸통(config로 아는 것)에 닿지 않는다.
  // 서서 일하는 칸에 걸치면 그 일을 하며 서 있는 동안 강화 패드가 돈을 빨아 간다
  const box = (t) => ({ x0: t.pad[0] - SIZE / 2, x1: t.pad[0] + SIZE / 2, z0: t.pad[1] - SIZE / 2, z1: t.pad[1] + SIZE / 2 });
  const hitRect = (a, r) => a.x0 < r.x1 && a.x1 > r.x0 && a.z0 < r.z1 && a.z1 > r.z0;
  const hitCircle = (a, c) => Math.hypot(Math.max(a.x0, Math.min(c.x, a.x1)) - c.x, Math.max(a.z0, Math.min(c.z, a.z1)) - c.z) < c.r;
  const hit = (a, o) => (o.r != null ? hitCircle(a, o) : hitRect(a, o));
  const K = KITCHEN;
  const SC = MARKET.sushi.counter;
  const SB = MARKET.sushi.board;
  const DC = K.counter;
  const bodies = {
    grill: K.grill.body,
    pot: { x: K.pot.body.x, z: K.pot.body.z, r: K.pot.body.r },
    plank: K.pot.plank,
    counter: { x0: DC.pos[0] - 0.62, x1: DC.pos[0] + 0.62, z0: DC.pos[1] - DC.len / 2 - 0.15, z1: DC.pos[1] + DC.len / 2 + 0.15 },
    sushiCounter: { x0: SC.pos[0] - 0.62, x1: SC.pos[0] + 0.62, z0: SC.pos[1] - SC.len / 2 - 0.15, z1: SC.pos[1] + SC.len / 2 + 0.15 },
    sushiBoard: { x0: SB.pos[0] - 0.55, x1: SB.pos[0] + 0.55, z0: SB.pos[1] - SB.len / 2 - 0.1, z1: SB.pos[1] + SB.len / 2 + 0.1 },
    stall: { x0: MARKET.stall[0] - 0.6, x1: MARKET.stall[0] + 0.6, z0: MARKET.stall[1] - 1.05, z1: MARKET.stall[1] + 1.05 },
    // 3단계 섬: 대뱃살 카운터·해체대·받침 기둥·정어리 상자·그물 기계·궁전 터·대관식 왕좌
    omakaseCounter: { x0: KINGDOM.counter.pos[0] - 0.62, x1: KINGDOM.counter.pos[0] + 0.62, z0: KINGDOM.counter.pos[1] - KINGDOM.counter.len / 2 - 0.15, z1: KINGDOM.counter.pos[1] + KINGDOM.counter.len / 2 + 0.15 },
    block: { x0: KINGDOM.block.pos[0] - 0.58, x1: KINGDOM.block.pos[0] + 0.58, z0: KINGDOM.block.pos[1] - KINGDOM.block.len / 2 - 0.08, z1: KINGDOM.block.pos[1] + KINGDOM.block.len / 2 + 0.08 },
    rack0: { x: KINGDOM.rack[0][0], z: KINGDOM.rack[0][1], r: 0.32 },
    rack1: { x: KINGDOM.rack[1][0], z: KINGDOM.rack[1][1], r: 0.32 },
    sardineBox: { x0: KINGDOM.sardine.box[0] - 0.9, x1: KINGDOM.sardine.box[0] + 0.9, z0: KINGDOM.sardine.box[1] - 0.55, z1: KINGDOM.sardine.box[1] + 0.55 },
    sardineNet: { x0: KINGDOM.sardine.machine[0] - 1.65, x1: KINGDOM.sardine.machine[0] + 1.65, z0: KINGDOM.sardine.machine[1] - 0.85, z1: KINGDOM.sardine.machine[1] + 0.85 },
    palace: KINGDOM.palace,
  };
  TABLES.forEach((t) => (bodies[`table${t.id}`] = { x0: t.pos[0] - 0.62, x1: t.pos[0] + 0.62, z0: t.pos[1] - 1.8, z1: t.pos[1] + 1.8 }));
  LINES.forEach((l) => {
    bodies[`heap${l.id}`] = { x0: l.heap[0] - HEAP_PAD.hx, x1: l.heap[0] + HEAP_PAD.hx, z0: l.heap[1] - HEAP_PAD.hz, z1: l.heap[1] + HEAP_PAD.hz };
    bodies[`laser${l.id}`] = { x: l.rail.end[0], z: l.rail.end[1], r: 0.9 };
    bodies[`arm${l.id}`] = { x: l.arm.pos[0], z: l.arm.pos[1], r: 0.75 };
  });
  const onWork = [];
  for (const t of MASTERY.tracks) {
    const a = box(t);
    for (const [k, z] of Object.entries(ZONES)) if (hit(a, z)) onWork.push(`${t.id}: 칸 ${k}`);
    for (const [k, o] of Object.entries(bodies)) if (hit(a, o)) onWork.push(`${t.id}: 설비 ${k}`);
  }
  check('강화 패드는 서서 일하는 칸(내려놓는 칸·더미·발판·돈다발)과 설비 몸통 위가 아니다(걸을 수 있는 빈 땅)', onWork.length === 0, onWork.join(', '));
  // 3단계 왕실 등급 패드와 옛 설비 곁 제자리 업그레이드 패드도 같은 규칙(캠프·시장·항구의 일하는 칸 위에 깔리면 일하며 서 있는 동안 돈이 빠진다).
  // 판매대 몸통·축제/박람회 나무·통 같은 설비와 소품도 비킨다
  const props = { barrelYard: { x: 3.45, z: 4.25, r: 0.4 }, lanternSE: { x: 3.75, z: 2.75, r: 0.15 }, crane: { x: HARBOR.crane[0], z: HARBOR.crane[1], r: 0.55 }, lighthouse: { x: HARBOR.lighthouse[0], z: HARBOR.lighthouse[1], r: 0.66 }, packer: HARBOR.packer.body };
  const onWork3 = [];
  for (const id of SUPPLY_IDS) {
    const a = box(byId[id]);
    for (const [k, z] of Object.entries(ZONES)) if (hit(a, z)) onWork3.push(`${id}: 칸 ${k}`);
    for (const [k, o] of Object.entries({ ...bodies, ...props })) if (hit(a, o)) onWork3.push(`${id}: 설비 ${k}`);
  }
  check('왕실 등급 패드는 서서 일하는 칸·설비 몸통·소품 위가 아니다', onWork3.length === 0, onWork3.join(', '));
}

// ───── 주문 썰매 ─────
const Z = ORDER_STATION.zone;
const B = CAMP.base;
const [sx, sz] = ORDER_STATION.stand;
check('주문 싣는 칸은 본 캠프 안이다(캠프 확장 전에도 산다)', Z.x0 >= B.x0 && Z.x1 <= B.x1 && Z.z0 >= B.z0 && Z.z1 <= B.z1, JSON.stringify(Z));
check('주문 칸의 설 자리가 칸 안이다', sx >= Z.x0 && sx <= Z.x1 && sz >= Z.z0 && sz <= Z.z1, ORDER_STATION.stand.join(', '));
check('주문 썰매는 로봇팔 바로 뒤에 살 수 있다', byId.orders.requires.join() === 'armA', byId.orders.requires.join());
// 길목에 깔린 패드(일꾼 2호: 요리 마당에서 돌아오는 길, 홍보 깃발: 본 캠프 ↔ 요리 마당 길)만 더 오래 기다린다
check('패드는 기본 0.45초를 서 있어야 돈을 받는다(길목 패드만 더 길게)', ECON.padDwell === 0.45 && UNLOCKS.every((u) => u.dwell == null || u.dwell >= ECON.padDwell), UNLOCKS.filter((u) => u.dwell != null).map((u) => `${u.id} ${u.dwell}`).join(', '));

// ───── 규칙 7: 4~6단계 표 ─────
{
  const { KINDS6 } = await import('../src/pools.js');
  const SM = await import('../src/stages.js');
  // 마디마다의 해금. 문 혼자 · 1~3개씩 · 끝 혼자
  const WANT = {
    4: [['partygate'], ['trawler', 'ucounter'], ['sushirail', 'rollmaster'], ['platter'], ['partytime'], ['platmaster'], ['kingparty']],
    5: [['nationgate'], ['fleet', 'whalewinch'], ['whalecook', 'whalewatch'], ['whalecart'], ['whalelane'], ['nationday']],
    6: [['festgate'], ['roaststage'], ['tasting'], ['roastmaster'], ['banquetlane'], ['banquet']],
  };
  const FIRST = { 4: 29, 5: 36, 6: 42 };
  const got = (n) => STEPS.slice(LAST_STEP[n - 1], LAST_STEP[n]).map((st) => [...st]);
  check(
    '단계 여섯(규칙 7): 참치 캠프 · 부두 시장 · 참치 왕국 · 참치 파티 · 참치 나라 · 참치 페스티벌, 끝 잔치 참치 축제 · 참치 박람회 · 대관식 · 왕의 파티 · 참치 나라의 날 · 대연회',
    STAGES.length === 6 && STAGES.map((S) => S.name).join() === '참치 캠프,부두 시장,참치 왕국,참치 파티,참치 나라,참치 페스티벌' && STAGES.map((S) => S.fest).join() === '참치 축제,참치 박람회,대관식,왕의 파티,참치 나라의 날,대연회' && STAGES.map((S) => S.key).join() === 'camp,market,kingdom,party,nation,fest',
    STAGES.map((S) => `${S.n} ${S.name}/${S.fest}`).join(' · '),
  );
  for (const n of [4, 5, 6]) {
    const g = got(n);
    const last = FIRST[n] + WANT[n].length - 1;
    check(
      `${n}단계 마디 ${FIRST[n]}~${last}: 문 혼자 · 1~3개씩 · 끝 혼자`,
      LAST_STEP[n - 1] + 1 === FIRST[n] && LAST_STEP[n] === last && JSON.stringify(g) === JSON.stringify(WANT[n]),
      g.map((st, i) => `${LAST_STEP[n - 1] + 1 + i}:${st.join('+')}`).join(' '),
    );
  }
  check('끝 마디가 47이다', STEPS.length === 47 && LAST_STEP[6] === 47, `${STEPS.length}`);
  check('레인의 선행·값·추천 차례', [
    ['sushirail', 'partygate', 1000000], ['whalelane', 'whalecart', 5000000], ['banquetlane', 'tasting', 15000000],
  ].every(([id, req, cost]) => byId[id].requires.includes(req) && byId[id].cost === cost && RECOMMEND.indexOf(id) > RECOMMEND.indexOf(req)));
  // 문·끝 자리: 4단계 문은 다리 캠프 쪽 끝(−8.6, −1.6), 5단계 문은 2단계 시장 패드 자리, 6단계 문은 ㄷ 입구, 대연회는 1단계 참치 축제 패드 자리
  check(
    '문·끝 패드 자리: 4단계 문 = 다리 캠프 쪽 끝(−8.6, −1.6) · 5단계 문 = 부두 시장 패드 자리 · 6단계 문 = ㄷ 입구(x 4~6) · 대연회 = 참치 축제 패드 자리(0.4, 1.6)',
    byId.partygate.pad.join() === '-8.6,-1.6' && byId.nationgate.pad.join() === byId.market.pad.join() && byId.festgate.pad[0] >= 4 && byId.festgate.pad[0] <= 6 && byId.banquet.pad.join() === byId.festival.pad.join(),
    `${byId.partygate.pad} · ${byId.nationgate.pad} · ${byId.festgate.pad} · ${byId.banquet.pad}`,
  );
  // 한 단계 안의 패드는 같은 자리를 다시 쓰거나(다른 마디: 한 마디 겹침은 위에서 본다) 2×2가 안 겹친다
  const stageClash = [];
  for (const n of [4, 5, 6]) {
    const list = [...STAGE_IDS[n]].map((id) => byId[id]);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      if (a.pad.join() !== b.pad.join() && overlap(a, b)) stageClash.push(`${a.id}×${b.id}`);
    }
  }
  check('4~6단계: 한 단계 안의 패드는 같은 자리를 다시 쓰거나(다른 마디) 2×2가 안 겹친다', stageClash.length === 0, stageClash.join(', '));
  // 값: 4단계 문 $650,000. 문 값과 단계 합은 단계마다 오르고(합은 앞 단계의 1.5배 넘게), 단계 안에서는 끝 패드가 가장 비싸다
  const sum = (n) => [...STAGE_IDS[n]].reduce((a, id) => a + byId[id].cost, 0);
  const doors = [3, 4, 5, 6].map((n) => byId[STAGES[n - 1].door].cost);
  const finaleTop = [4, 5, 6].every((n) => [...STAGE_IDS[n]].every((id) => byId[id].cost <= byId[STAGES[n - 1].finale].cost));
  check(
    '4~6단계 값: 4단계 문 $650,000, 문 값과 단계 합이 단계마다 오르고(합은 1.5배 넘게), 단계 안에서 끝 패드가 가장 비싸다',
    byId.partygate.cost === 650000 && doors.every((c, i) => i === 0 || c > doors[i - 1]) && [4, 5, 6].every((n) => sum(n) > sum(n - 1) * 1.5) && finaleTop && UNLOCKS.every((u) => Number.isInteger(u.cost) && u.cost > 0),
    `${[3, 4, 5, 6].map((n) => `${n}단계 $${sum(n).toLocaleString('en-US')}`).join(' · ')} · 문 ${doors.join('/')} · 끝이 가장 비쌈 ${finaleTop}`,
  );
  // 4~6단계의 끝 조건과 값.
  check(
    '끝 조건: 왕의 파티·참치 나라의 날·대연회에 단계마다 왕실 행차 2번',
    JSON.stringify(byId.kingparty.needs) === JSON.stringify({ moduum: 120, parties: 3, royals: 2 }) && JSON.stringify(byId.nationday.needs) === JSON.stringify({ fleets: 5, royals: 2, whaleLv: 2 }) && JSON.stringify(byId.banquet.needs) === JSON.stringify({ roastFed: 100, tastings: 4, royals: 2 }),
    [byId.kingparty, byId.nationday, byId.banquet].map((u) => JSON.stringify(u.needs)).join(' · '),
  );
  // 끝 조건 칸은 통계(stages.js FINALE_STATS)이거나 강화 줄 단계('xxxLv': 그 줄이 있다)이고, 안내 말이 있다(NEED_WORDS)
  check('4~6단계 끝 값', [byId.kingparty.cost, byId.nationday.cost, byId.banquet.cost].join() === '6000000,10000000,30000000');
  check('4~6단계 일반 판매 감가', ECON.fade.join() === '1,1,0.5,0.35' && ECON.dishHome.otoro === 3 && ECON.dishHome.canbox === 5);
  const ladders = {
    kimbap: [480000, 800000, 1070000, 1340000, 1610000, 1880000],
    moduum: [520000, 780000, 1040000, 1300000, 1560000, 1820000],
    whale: [545000, 815000, 1090000, 1360000, 1630000, 1900000],
    course: [1900000, 2850000, 3800000, 4750000, 5700000, 6650000],
  };
  const retirement = { gui: 'partygate', don: 'partygate', sushi: 'partygate', otoro: 'nationgate', kimbap: 'festgate', moduum: 'festgate' };
  check('4~6단계 강화 값은 Lv.6까지, 문마다 쉬는 강화가 정해져 있다', MASTERY.tracks.every((t) =>
    t.retireAt === retirement[t.id] && (!ladders[t.id] || (t.costs.length === 6 && ladders[t.id].every((cost, i) => trackCost(t, i + 1) === cost)))));
  check('4~6단계 왕실 메뉴는 요리마다 6접시, 통구이는 모든 손님에게 낸다',
    Object.values(ECON.kingdom.royalMenus).every((m) => Object.values(m.dishes).every((n) => n === 6)) && ECON.fest.course.share.roast === 1);
  check('대왕 참치 미끼·현상금과 고래 보상 배율', JSON.stringify(ECON.whale.rewardRate.giant) === '{"gold":0.5,"super":1}' && ECON.whale.rewardRate.gold === 2 &&
    ECON.ladder.giant.slice(1).map((t) => [t.bait, ...Object.values(t.bounty)].join()).join('|') === '40,100000,300000,400000|120,600000,700000');
  const needKeys = [byId.kingparty, byId.nationday, byId.banquet].flatMap((u) => Object.keys(u.needs));
  check(
    '끝 조건 칸: 통계 칸(FINALE_STATS의 세는 수)이거나 있는 강화 줄의 단계, 안내 말이 있다',
    needKeys.every((k) => (k.endsWith('Lv') ? MASTERY.tracks.some((t) => t.id === k.slice(0, -2)) : k === 'royals' ? [4, 5, 6].every((n) => SM.FINALE_STATS[`royals${n}`] === 'n') : SM.FINALE_STATS[k] === 'n') && SM.NEED_WORDS[k]),
    needKeys.join(','),
  );
  // 사건: 파티 타임은 모둠 접시대 뒤, 바다 건너 손님 배(id fleet)는 5단계 문 뒤, 시식회는 6단계 문 뒤. 감독 이름 → 단계 열쇠
  check(
    '사건: 파티 타임 ← 모둠 접시대(§10-9), 바다 건너 손님 배(fleet) ← 5단계 문, 임금님 시식회 ← 6단계 문 · 감독 이름 partyTime·fleet·tasting → party·nation·fest',
    byId.partytime.requires.includes('platter') && byId.fleet.requires.includes('nationgate') && byId.fleet.name === '바다 건너 손님 배' && byId.tasting.requires.includes('festgate') && JSON.stringify(SM.EVENT_DIRECTORS) === JSON.stringify({ partyTime: 'party', fleet: 'nation', tasting: 'fest' }),
    `${byId.partytime.requires} · ${byId.fleet.requires} · ${byId.tasting.requires}`,
  );
  // 등급 줄: 4~6단계 등급은 없다. 남은 줄은 3단계 왕실 하나이고 그 id가 다 해금표에 있다
  const royal = TIERS.find((t) => t.key === 'royal');
  check(
    '등급 줄은 3단계 왕실 하나뿐이고(4~6단계 등급 없음) 그 id가 다 3단계 해금이다',
    TIERS.length === 1 && !!royal && Object.values(royal.ids).every((id) => byId[id] && STAGE_IDS[3].has(id)),
    TIERS.map((t) => `${t.key}: ${Object.values(t.ids).join(',')}`).join(' / '),
  );
  // 없앤 해금(ECON.retired = RETIRED_PARTY + RETIRED_NATION + RETIRED_FEST): 해금표에 없고, 값이 양의 정수, 세 표가 서로 안 겹친다
  const RET = ECON.retired || {};
  const retIds = Object.keys(RET);
  const retAll = { ...RETIRED_PARTY, ...RETIRED_NATION, ...RETIRED_FEST };
  const retParts = [RETIRED_PARTY, RETIRED_NATION, RETIRED_FEST].map((o) => Object.keys(o)).flat();
  const retDup = retParts.filter((id, i, a) => a.indexOf(id) !== i);
  const retLive = retIds.filter((id) => byId[id]);
  const retBad = retIds.filter((id) => !Number.isInteger(RET[id]) || RET[id] <= 0);
  check(
    '없앤 해금(ECON.retired): 세 단계 표를 합친 것이고 서로 안 겹치며, 해금표에 없는 id이고 값이 양의 정수다',
    retIds.length > 0 && retIds.length === retParts.length && retDup.length === 0 && retLive.length === 0 && retBad.length === 0 && retParts.every((id) => RET[id] === retAll[id]),
    `${retIds.length}개 · 겹침 ${retDup.join(',') || '없음'} · 살아 있음 ${retLive.join(',') || '없음'} · 값 이상 ${retBad.join(',') || '없음'}`,
  );
  // 없앤 id는 해금 선행·강화 줄 뜨는 조건(when)·추천 차례에도 없다
  const retRefs = [...UNLOCKS.flatMap((u) => u.requires.filter((r) => RET[r]).map((r) => `${u.id}→${r}`)), ...MASTERY.tracks.flatMap((t) => t.when.filter((w) => RET[w]).map((w) => `강화 ${t.id}→${w}`)), ...RECOMMEND.filter((r) => RET[r])];
  check('없앤 id를 가리키는 선행·강화 조건·추천 차례가 없다', retRefs.length === 0, retRefs.join(', '));
  // 강화 줄: moduum(모둠, kind moduum) · whale(고래 스테이크, kind whalesteak) · course(코스 보너스, kind course). 뜨는 조건은 그 단계 해금
  const MT = (id) => MASTERY.tracks.find((t) => t.id === id);
  check(
    '강화 줄 moduum · whale · course: 그 단계 해금 뒤에 뜨고, 옛 줄(주먹밥·진주)은 없다',
    !!MT('moduum') && !!MT('whale') && !!MT('course') && MT('moduum').kind === 'moduum' && MT('whale').kind === 'whalesteak' && MT('course').kind === 'course' &&
      MT('moduum').when.every((w) => STAGE_IDS[4].has(w)) && MT('whale').when.every((w) => STAGE_IDS[5].has(w)) && MT('course').when.every((w) => STAGE_IDS[6].has(w)) && !MT('onigiri') && !MT('pearl'),
    ['moduum', 'whale', 'course'].map((id) => `${id}←${MT(id) ? MT(id).when.join('+') : '-'}`).join(' '),
  );
  // 새 물건 종류: pools.js KINDS6
  check(
    '새 물건 종류 kimbap · moduum · canbox · whalemeat · whalesteak · roast(pools.js KINDS6, 층 수가 있다)',
    Object.keys(KINDS6).join() === 'kimbap,moduum,canbox,whalemeat,whalesteak,roast' && Object.values(KINDS6).every((k) => k.cap > 0 && k.goldCap >= 0),
    Object.keys(KINDS6).join(','),
  );
  // 추천 차례(RECOMMEND): 4~6단계 해금이 한 번씩, 마디 차례대로
  const rec = UNLOCKS.filter((u) => u.step > LAST_STEP3).map((u) => u.id);
  check(
    '추천 차례에 4~6단계 해금이 한 번씩, 마디 차례대로 있다',
    rec.every((id) => RECOMMEND.filter((r) => r === id).length === 1) && rec.map((id) => RECOMMEND.indexOf(id)).every((i, k, a) => k === 0 || byId[rec[k]].step > byId[rec[k - 1]].step || i > 0),
    rec.filter((id) => RECOMMEND.filter((r) => r === id).length !== 1).join(','),
  );
  // 단계 문구: 첫 화면 한 줄과 완성 카드 소문 줄
  check(
    '첫 화면 한 줄과 소문 줄: 3단계 소문이 파티를, 4단계 첫 줄이 김밥을, 5단계 첫 줄이 고래를(손님 배는 패드를 산 뒤에 말한다), 6단계 첫 줄이 연회를, 소문이 완성을 말한다 · 5단계 문 배너가 까닭(바다 건너), 문 알림 아랫줄이 첫 줄',
    /즉위 파티/.test(STAGES[2].rumor) && /김밥/.test(STAGES[3].first) && /고래/.test(STAGES[4].first) && !/손님 배/.test(STAGES[4].first) && /연회/.test(STAGES[5].first) && STAGES[5].rumor === '작은 캠프가 참치랜드가 됐어요' && /바다 건너/.test(STAGES[4].text.doorTitle) && byId.nationgate.sub === STAGES[4].first,
    STAGES.map((S) => `${S.n}: ${S.first || '-'} / ${S.rumor}`).join(' · '),
  );
  const { readFileSync } = await import('node:fs');
  const { GAME_NAME, SITE_URL } = await import('../src/brand.js');
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const html = read('../index.html');
  const manifest = JSON.parse(read('../public/manifest.webmanifest'));
  const pkg = JSON.parse(read('../package.json'));
  const meta = (key) => html.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`))?.[1];
  check(
    '페이지 제목·공유 정보·설치 이름이 게임 이름과 공식 주소에 맞고 패키지 버전은 4.1.0이다',
    html.match(/<title>([^<]*)<\/title>/)?.[1] === GAME_NAME &&
      ['og:title', 'og:site_name', 'apple-mobile-web-app-title'].every((key) => meta(key) === GAME_NAME) &&
      manifest.name === GAME_NAME && manifest.short_name === GAME_NAME &&
      meta('og:url') === SITE_URL && meta('og:image') === `${SITE_URL}og.jpg` && pkg.version === '4.1.0',
  );
  check(
    '기록 열쇠는 옛 4·5단계와 다르다, 다섯 칸',
    STAGES.slice(3).every((S) => !OLD_STAGE45.bestKeys.includes(S.bestKey)) && new Set(STAGES.map((S) => S.bestKey).filter(Boolean)).size === 5,
    STAGES.map((S) => S.bestKey).filter(Boolean).join(' '),
  );
  // 옛 4·5단계 id(저장 옮기기): 지금 해금표와 겹치는 이름은 고래 감개뿐, 없앤 해금(ECON.retired)과 겹치는 이름은 금빛 작살대·금빛 다리뿐이다
  // (규칙 6 이하 저장은 foldOld45가 OLD_STAGE45 값으로 먼저 돌려주고 id를 지운다: 한 번만 돌려준다, tests/sections/L2-rule7-saves.mjs)
  const shared = OLD_STAGE45.ids.filter((id) => byId[id]);
  const sharedRet = OLD_STAGE45.ids.filter((id) => ECON.retired[id]);
  check(
    '옛 4·5단계 id(OLD_STAGE45): 34개, 값이 다 있고, 지금 표와 같은 이름은 고래 감개뿐 · 없앤 해금과 같은 이름은 금빛 작살대·금빛 다리뿐',
    OLD_STAGE45.ids.length === 34 && OLD_STAGE45.ids.every((id) => OLD_STAGE45.costs[id] > 0) && shared.join() === 'whalewinch' && sharedRet.sort().join() === 'goldbridge,launcher' && Object.keys(OLD_STAGE45.tracks).join() === 'onigiri,pearl',
    `${shared.join(',')} / ${sharedRet.join(',')}`,
  );
  // 단계 문 규칙: 앞 단계 끝을 열어야 문이 뜬다(문의 선행이 앞 단계 끝), 끝 패드는 조건이 있고 그 단계 사건에 기댄다
  check(
    '단계 문은 앞 단계 끝 뒤에만 뜨고, 4~6단계 끝은 조건과 그 단계 사건에 기댄다',
    STAGES.slice(1).every((S) => byId[S.door].requires.includes(STAGES[S.n - 2].finale) || S.n <= 3) && ['kingparty', 'nationday', 'banquet'].every((id, i) => !!byId[id].needs && ancestors(id).has(['partytime', 'fleet', 'tasting'][i])),
    ['kingparty', 'nationday', 'banquet'].map((id) => `${id} ← ${byId[id].requires.join(',')}`).join(' / '),
  );
}

// ───── 패드 그림: 해금·강화 줄의 icon 이름마다 그리는 곳이 있다(없으면 패드가 빈 원으로 뜬다) ─────
{
  const { readFileSync } = await import('node:fs');
  const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  const known = new Set([...src('textures.js').matchAll(/case '([A-Za-z0-9]+)'/g)].map((m) => m[1]));
  const { readdirSync } = await import('node:fs');
  for (const f of readdirSync(new URL('../src/', import.meta.url)).filter((n) => n.endsWith('.js'))) {
    for (const m of src(f).matchAll(/registerIcon\('([A-Za-z0-9]+)'/g)) known.add(m[1]);
  }
  for (const [file, table] of [['art/party.js', 'PARTY_ICONS'], ['art/nation.js', 'NATION_ICONS'], ['art/festival.js', 'FEST_ICONS']]) {
    const s = src(file);
    const a = s.indexOf(`export const ${table} = {`);
    const body = s.slice(a, s.indexOf('\n};', a));
    for (const m of body.matchAll(/^ {2}([A-Za-z0-9]+)(?::|,)/gm)) known.add(m[1]);
  }
  const names = [...UNLOCKS.map((u) => [u.id, u.icon]), ...(MASTERY.tracks || []).map((t) => [`강화 ${t.key || t.id}`, t.icon])];
  const missing = names.filter(([, icon]) => !known.has(icon)).map(([id, icon]) => `${id}:${icon}`);
  check('해금·강화 패드 그림 이름마다 그리는 곳이 있다', missing.length === 0, missing.join(', '));
  // 코드가 산 것을 묻는 이름(unlocked.has('…'), 주문표 orders.js의 has('…'))이 해금표에 있다: 초안 이름이 남으면 그 갈래가 영영 안 열린다
  const idSet = new Set(UNLOCKS.map((u) => u.id));
  const stray = [];
  for (const f of readdirSync(new URL('../src/', import.meta.url)).filter((n) => n.endsWith('.js'))) {
    const re = f === 'orders.js' ? /\bhas\('([A-Za-z0-9]+)'\)/g : /unlocked\.has\('([A-Za-z0-9]+)'\)/g;
    for (const m of src(f).matchAll(re)) if (!idSet.has(m[1])) stray.push(`${f}:${m[1]}`);
  }
  check('코드가 묻는 해금 이름(unlocked.has·주문표 has)이 다 해금표에 있다', stray.length === 0, stray.join(', '));
}

// ───── 4~6단계 글: 첫 줄·조사·옛 이름 ─────
{
  const { readFileSync } = await import('node:fs');
  const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  const { objJosa, subjJosa } = await import('../src/josa.js');
  const byIdT = Object.fromEntries(UNLOCKS.map((u) => [u.id, u]));
  // 첫 줄: 단계마다 있고, 문 알림 아랫줄(sub)이 그 첫 줄이다(무엇을 만들어 누구에게 팔아 돈이 들어오나). 안내 띠가 읽는다(nt0·ft0, 4단계 pt1)
  const firsts = STAGES.filter((s) => s.n >= 4).map((s) => [s, byIdT[s.door]]);
  check('4~6단계 첫 줄(STAGES first)이 있고 문 알림 아랫줄이 그 첫 줄이다', firsts.every(([s, d]) => s.first && d && d.sub === s.first), firsts.map(([s, d]) => `${s.n}: ${d && d.sub}`).join(' / '));
  const teachSrc = { 'nation.js': "stageByKey('nation').first", 'festival.js': "stageByKey('fest').first", 'party.js': "stageByKey('party').first" };
  const noRead = Object.entries(teachSrc).filter(([f, s]) => !src(f).includes(s)).map(([f]) => f);
  check('단계 모듈의 첫 안내(teach)가 STAGES first를 읽는다', noRead.length === 0, noRead.join(', '));
  // 조사: 4~6단계 코드·설정 글에서 끼워 넣은 이름 바로 뒤에 조사를 붙이지 않는다(받침을 모른다: '고래 스테이크을'). 조사 셈은 src/josa.js
  const FILES = ['party.js', 'nation.js', 'festival.js', 'stagekit.js', 'config/stage4.js', 'config/stage5.js', 'config/stage6.js', 'art/party.js', 'art/nation.js', 'art/festival.js'];
  const bare = [];
  for (const f of FILES) {
    const lines = src(f).split('\n');
    lines.forEach((ln, i) => {
      if (/^\s*\/\//.test(ln)) return;
      for (const m of ln.matchAll(/\$\{[^}]*\}(을|를|이|가|은|는|과|와)(?![가-힣])/g)) bare.push(`${f}:${i + 1} ${m[0]}`);
    });
  }
  check('4~6단계 글: 끼워 넣은 이름 뒤 조사는 josa.js로 고른다', bare.length === 0, bare.slice(0, 6).join(' / '));
  // 글자 그대로 쓴 물건·코스 이름 + 을/를·이/가가 받침에 맞는다(주석 밖 따옴표 글)
  const NAMES = ['참치캔', '고래고기', '고래 스테이크', '김밥', '참치김밥', '모둠', '참치 모둠', '통구이', '대뱃살', '스테이크', '초밥', '구이', '덮밥', '꼬치', '코스', '참치', '썰매', '배', '여객선', '화물선', '손님 배'];
  const wrong = [];
  for (const f of FILES) {
    const lines = src(f).split('\n');
    lines.forEach((ln, i) => {
      if (/^\s*\/\//.test(ln)) return;
      for (const q of ln.matchAll(/'[^']*'|`[^`]*`/g)) {
        const t = q[0];
        for (const n of NAMES) {
          for (const m of t.matchAll(new RegExp(`(^|[^가-힣])${n}(을|를|이|가)(?![가-힣])`, 'g'))) {
            const j = m[2];
            const want = j === '을' || j === '를' ? objJosa(n) : subjJosa(n);
            if (j !== want) wrong.push(`${f}:${i + 1} ${n}${j}`);
          }
        }
      }
    });
  }
  check('4~6단계 글: 물건 이름 + 을/를·이/가가 받침에 맞는다', wrong.length === 0, wrong.slice(0, 6).join(' / '));
  // josa.js 셈: 받침 있음·없음·ㄹ·숫자
  const J = [['고래 스테이크', '를'], ['통구이', '를'], ['대뱃살', '을'], ['참치캔', '을'], ['모둠', '을'], ['고래고기', '를'], ['3', '을'], ['2', '를']];
  check('josa.js: 을/를을 받침으로 고른다', J.every(([w, j]) => objJosa(w) === j), J.map(([w]) => w + objJosa(w)).join(' '));
  // 옛 이름: 4~6단계 해금 이름·설명·알림 아랫줄과 첫 줄에 해체쇼·거인·진주·주먹밥, '상자'(5단계부터 화면 말은 참치캔)가 없다
  const STALE = /해체쇼|거인|진주|주먹밥|상자/;
  const late = UNLOCKS.filter((u) => stageOf(u.id) >= 4);
  const stale = late.filter((u) => STALE.test(`${u.name} ${u.desc || ''} ${u.sub || ''}`)).map((u) => u.id);
  for (const s of STAGES) if (s.n >= 4 && STALE.test(`${s.first} ${s.rumor} ${s.post} ${s.fest}`)) stale.push(`stage${s.n}`);
  check('4~6단계 해금 글·첫 줄에 옛 이름(해체쇼·거인·진주·주먹밥·상자)이 없다', stale.length === 0, stale.join(', '));
}

// ───── 참고: 단계마다 값 ─────
const sum = (list) => list.reduce((s, id) => s + byId[id].cost, 0);
console.log(`\n${STAGES.map((s) => `${s.n}단계: $${sum([...STAGE_IDS[s.n]]).toLocaleString('en-US')}`).join(' · ')} · 전부: $${sum(ids).toLocaleString('en-US')}`);
console.log(STEPS.map((s, i) => `${i + 1}:${s.join('+')}`).join('  '));

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} 통과${failed.length ? ` — 실패: ${failed.map((f) => f.name).join(' / ')}` : ''}`);
process.exit(failed.length ? 1 : 0);
