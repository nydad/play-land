// T. 해금 순서 무작위: 해금을 아무 순서로 열어도 설비가 맞게 서는지(무작위 순서 여럿) + 옛 v2 저장이 지금 표에서도 다 서는지.
// 바닥에는 마디 차례로 패드가 뜨지만(지금 마디의 2~3개), 옛 규칙의 저장은 자유 테크트리로 산 판이라 해금이
// 듬성듬성하다: 그런 판도 설비가 맞게 서야 한다. 그래서 여기서는 패드를 밟지 않고 해금을 직접 연다(g.unlock).
// 순서마다 새 페이지에서 위상 순서 하나를 골라(씨앗 고정) 하나씩 열고, 사이사이 몇 초씩 돌린다. 그동안 봇은 빈 순서(route [])로
// 일만 하고 아무것도 사지 않는다(사거나 돈을 넣으면 실패: 봇 순서 규칙과 패드 dwell 검사를 겸한다).
// 단계마다: 페이지 에러 없음, 돈이 숫자, 보이는 패드 = 지금 마디(안 산 패드가 남은 첫 마디)의 선행을 갖춘 안 산 패드, 보이는 패드끼리
// 안 겹침, 보이는 패드와 설 자리에 다 닿음, 산 강화가 지금 있는 기계와 나중에 놓은 기계에 다 붙음(레이저 강화·터보·황금 레이저,
// 2단계의 양념 꼬치·주방 보조·쌍집게 로봇팔, 3단계의 황금 그물·플라즈마 레이저·쾌속 썰매, 왕실 등급의 금고·표시), 구경꾼 덩어리가 제자리,
// 3단계 섬 설비가 산 것만큼.
// 순서마다 중간 한 곳에서 저장 → 새 페이지에서 불러오기도 한다(불러온 뒤에도 같은 검사).
import { UNLOCKS, LEGACY_REQUIRES, ECON, STEPS, stageOf, stageReadyOf } from '../../src/config.js';

export const title = 'T. 해금 순서 무작위·예전 저장(자유 테크트리)';

const ORDERS = 8; // 무작위 순서 수(씨앗 1..8)
const STEP_SEC = 3; // 해금 사이에 돌리는 시간
const END_SEC = 30; // 다 산 뒤 봇으로 돌리는 시간
const STOP = `(() => { const raf = requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (fn) => n++ === 0 ? raf(fn) : 0; })();`;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const REQ = Object.fromEntries(UNLOCKS.map((u) => [u.id, u.requires]));
// 선행이 갖춰진 것 가운데 하나씩 무작위로 고른다(칸 알고리즘)
function randomOrder(r) {
  const have = new Set();
  const out = [];
  while (out.length < UNLOCKS.length) {
    const ready = UNLOCKS.filter((u) => !have.has(u.id) && u.requires.every((q) => have.has(q))).map((u) => u.id);
    if (!ready.length) break;
    const id = ready[Math.floor(r() * ready.length)];
    have.add(id);
    out.push(id);
  }
  return out;
}
// 알려진 위험을 일부러 밟는 순서 셋(어떤 순서로 사도 맞게 서야 한다)
const HAZARDS = [
  // 2번 손질대 → 레이저 강화(둘 다 빨라져야), 터보 → 그물 윈치·로봇팔 2호·그물 2호(나중 기계도 터보), 마당은 깃발 없이
  ['armA', 'orders', 'expand1', 'lineB', 'laserA', 'turbo', 'netA', 'armB', 'netB', 'tableB', 'yard', 'server', 'cook', 'flags', 'pot', 'recipe', 'premium', 'worker1', 'sled', 'sled2', 'worker2', 'boots', 'festival',
    // 1단계 개편의 셋은 축제 뒤에, 2단계는 무대·관광 썰매를 초밥 바보다 먼저
    // 규칙 5: 덮밥 일꾼을 주방 보조 뒤에, 회전 초밥을 장인 바로 뒤에
    'skewerB', 'sled3', 'skewerA', 'market', 'sauce', 'stage', 'harpoon2', 'sushi', 'tour', 'lineC', 'twin', 'worker3', 'prep', 'bowl', 'chef', 'belt', 'expo', 'harbor', 'packer', 'ship', 'packhand', 'crane'],
  // 주문 썰매를 확장보다 먼저, 2번 손질대 없이 요리 마당·요리사·솥·축제까지, 그 뒤에 2번 라인
  ['armA', 'orders', 'expand1', 'tableB', 'yard', 'cook', 'pot', 'festival', 'flags', 'lineB', 'netB', 'armB', 'laserA', 'turbo', 'premium', 'server', 'recipe', 'worker2', 'worker1', 'netA', 'sled', 'boots', 'sled2',
    // 꼬치 화로를 일꾼보다 먼저(진열대가 꼬치가 된 뒤 일꾼이 스테이크를 나른다), 2단계는 3번 손질대·일꾼 3호를 장인보다 먼저,
    // 제자리 업그레이드 둘(주방 보조·양념 꼬치)은 박람회 뒤에
    // 규칙 5: 회전 초밥은 박람회 전, 덮밥 일꾼은 박람회 뒤에(제자리 업그레이드)
    'skewerA', 'skewerB', 'market', 'lineC', 'twin', 'sushi', 'worker3', 'chef', 'belt', 'stage', 'harpoon2', 'expo', 'prep', 'bowl', 'sauce', 'tour', 'sled3', 'harbor', 'packer', 'ship', 'packhand', 'crane'],
  // 2단계 업그레이드를 1단계 설비보다 먼저: 주방 보조를 2번 라인·서빙 일꾼 없이(1번 더미에서 나른다), 양념 꼬치를 황금 레이저 전에,
  // 쌍집게 로봇팔을 기계 터보 전에(나중에 산 터보가 쌍집게 배수를 지우면 안 된다)
  // 규칙 5: 덮밥 일꾼을 서빙 일꾼 없이(솥 바로 뒤, 서빙 일꾼보다 먼저), 회전 초밥을 일꾼 3호·관광 썰매보다 먼저
  ['armA', 'expand1', 'tableB', 'yard', 'cook', 'festival', 'market', 'prep', 'skewerA', 'skewerB', 'sauce', 'lineB', 'armB', 'lineC', 'twin', 'laserA', 'turbo', 'premium', 'pot', 'bowl', 'server', 'recipe',
    'orders', 'worker1', 'sled', 'boots', 'netA', 'worker2', 'flags', 'netB', 'sled2', 'sled3', 'sushi', 'harpoon2', 'stage', 'chef', 'belt', 'worker3', 'tour', 'expo', 'harbor', 'packer', 'ship', 'packhand', 'crane'],
  // 3단계를 2단계보다 먼저: 박람회에 꼭 드는 것(초밥 바·무대)만 사고 왕국. 3번 레이저는 플라즈마 뒤에(나중 라인도 1.5배),
  // 대관식은 해체 장인·먹이 일꾼·가두리 2호보다 먼저, 남은 1·2단계(꼬치·덮밥·항구)는 대관식 뒤에
  ['armA', 'orders', 'expand1', 'lineB', 'laserA', 'turbo', 'netA', 'armB', 'netB', 'tableB', 'yard', 'server', 'cook', 'flags', 'pot', 'recipe', 'premium', 'worker1', 'sled', 'sled2', 'worker2', 'boots', 'festival',
    // 왕실 등급: 판매대는 꼬치 화로보다 먼저(나중에 선 꼬치도 3배·금고), 초밥 바는 장인·회전 초밥보다 먼저, 무역선은 수출선 바로 뒤(크레인·포장 일꾼 전)
    'sled3', 'market', 'sushi', 'stage', 'expo', 'kingdom', 'royalstand', 'royalsushi', 'royaldiner', 'plasma', 'goldnet', 'dogsled', 'sardine', 'boat', 'pen', 'omakase', 'royal', 'palace', 'cutter', 'feeder', 'pen2', 'goldpen', 'coronation',
    'lineC', 'twin', 'worker3', 'skewerA', 'skewerB', 'sauce', 'prep', 'bowl', 'chef', 'belt', 'harpoon2', 'tour', 'harbor', 'packer', 'ship', 'royalport', 'packhand', 'crane'],
];
// 셋째까지의 위험 순서 끝에 붙이는 3단계(위험 순서 1: 제자리 업그레이드·왕실 등급부터, 정어리 배를 가두리 전에 / 2: 황금 가두리·해체 장인·
// 왕실 행차를 정어리 전에(빈 사슬), 왕실 행차를 궁전보다 먼저, 왕실 등급은 맨 끝 / 3: 대관식을 일손·가두리 2호보다 먼저, 식당만 판매대보다 먼저)
const S3_TAILS = [
  ['kingdom', 'royalport', 'royalsushi', 'royalstand', 'royaldiner', 'dogsled', 'goldnet', 'plasma', 'sardine', 'boat', 'pen', 'feeder', 'omakase', 'palace', 'royal', 'coronation', 'cutter', 'pen2', 'goldpen'],
  ['kingdom', 'pen', 'pen2', 'goldpen', 'omakase', 'cutter', 'royal', 'palace', 'sardine', 'feeder', 'boat', 'plasma', 'goldnet', 'dogsled', 'coronation', 'royaldiner', 'royalstand', 'royalsushi', 'royalport'],
  ['kingdom', 'royaldiner', 'sardine', 'pen', 'omakase', 'palace', 'royal', 'coronation', 'boat', 'feeder', 'royalsushi', 'pen2', 'cutter', 'goldpen', 'dogsled', 'royalport', 'plasma', 'royalstand', 'goldnet'],
];
S3_TAILS.forEach((tail, i) => HAZARDS[i].push(...tail));
// 4·5단계(대관식 뒤): 위험 순서마다 남은 해금을 표 순서(위상 순서)대로 붙인다. 단계 모듈이 늘린 해금도 저절로 따라온다
for (const H of HAZARDS) for (const u of UNLOCKS) if (!H.includes(u.id)) H.push(u.id);

// 페이지 안에서 도는 검사(스스로 닫힌 함수: Playwright가 글자로 넘긴다)
function inspect({ applied, req, E, legacyFest, steps }) {
  const g = window.tunaDock.game;
  const has = (id) => applied.includes(id);
  const bad = [];
  const want = (name, ok, got) => {
    if (!ok) bad.push(`${name}: ${got}`);
  };
  const owned = [...g.unlocked];
  want('산 것 = 연 것(봇이 사지 않았다)', owned.length === applied.length && applied.every((id) => g.unlocked.has(id)), owned.join(','));
  const paid = g.pads.filter((p) => !p.done && p.paid > 0).map((p) => `${p.def.id} ${p.paid}`);
  want('아무 패드에도 돈이 들어가지 않았다', paid.length === 0, paid.join(','));
  want('돈이 숫자', Number.isFinite(g.money) && g.money >= 0, g.money);
  want('매출이 숫자', Number.isFinite(g.stats.revenue), g.stats.revenue);
  // 설비 수
  want('라인 수', g.lines.length === 1 + has('lineB') + has('lineC'), g.lines.length);
  want('판매대 수', g.tables.length === 1 + has('tableB'), g.tables.length);
  want('로봇팔 수', g.arms.length === has('armA') + has('armB') + has('lineC'), g.arms.length);
  want('꼬치 판매대', g.tables.every((t, i) => (t.shop.kind === 'skewer') === has(i ? 'skewerB' : 'skewerA')), g.tables.map((t) => t.shop.kind).join());
  want('대왕 참치', !!g.giant === has('armA'), !!g.giant);
  want('부두 시장', !!g.market === has('market'), !!g.market);
  if (g.market) {
    const M = g.market;
    want('초밥 바', !!M.sushi === has('sushi'), !!M.sushi);
    want('초밥 장인', !!(M.sushi && M.sushi.chefHired) === (has('sushi') && has('chef')), !!(M.sushi && M.sushi.chefHired));
    want('일꾼 3호', !!M.worker3 === (has('worker3') && has('sushi') && has('lineC')), !!M.worker3);
    want('해체쇼 무대', !!M.stage === has('stage'), !!M.stage);
    want('관광 썰매', !!M.tour === has('tour'), !!M.tour);
    want('회전 초밥', !!(M.sushi && M.sushi.belt) === (has('belt') && has('sushi')), !!(M.sushi && M.sushi.belt));
  }
  want('그물 수', g.nets.length === has('netA') + has('netB'), g.nets.length);
  want('일꾼 수', g.helpers.length === has('worker1') + has('worker2'), g.helpers.length);
  want('요리 마당', !!g.kitchen === has('yard'), !!g.kitchen);
  if (g.kitchen) {
    want('요리사', g.kitchen.grill.cookHired === has('cook') && !!g.kitchen.cook === has('cook'), g.kitchen.grill.cookHired);
    want('덮밥 솥', !!g.kitchen.pot === has('pot'), !!g.kitchen.pot);
    want('서빙 일꾼', !!g.kitchen.server === has('server'), !!g.kitchen.server);
    want('주방 보조', !!g.kitchen.prep === has('prep'), !!g.kitchen.prep);
    want('덮밥 일꾼', !!g.kitchen.bowl === has('bowl'), !!g.kitchen.bowl);
  }
  // 양념 꼬치: 꼬치 화로마다 양념 단지(나중에 놓은 화로도)
  want('양념 꼬치', g.tables.every((t) => !t.trough || !!t.trough.sauced === has('sauce')), g.tables.map((t) => (t.trough ? !!t.trough.sauced : '-')).join());
  want('주문 썰매', !!g.orders === has('orders'), !!g.orders);
  want('금빛 물결', !!g.tide === has('netB'), !!g.tide);
  // 축제: 부두 어귀 한 장, 부두 시장: 부두와 시장 두 장, 참치 왕국: 섬 바닥과 다리 두 장, 가두리마다 부잔교 한 장
  // 1~3단계 바닥은 정확히 세고, 4~6단계 모듈이 더한 바닥은 그 모듈이 정한다: 그 단계 해금이 있으면 그 이상만 본다
  const base123 = 1 + has('expand1') + has('yard') + has('festival') + 2 * has('market') + has('harbor') + 2 * has('kingdom') + has('pen') + has('pen2');
  const late = applied.some((id) => !E.s123.includes(id));
  want('걷는 바닥', late ? g.walkRects.length >= base123 : g.walkRects.length === base123, `${g.walkRects.length} (1~3단계 ${base123})`);
  // 3단계 섬 설비: 산 것만큼(선행이 다 있으니 산 것은 다 선다)
  want('참치 왕국', !!g.kingdom === has('kingdom'), !!g.kingdom);
  // 섬은 왕국을 산(불러온) 판에서만 솟아 있다: 그 전의 지도에는 섬이 없다(참치 서쪽 구역 x -28)
  const map = g.world.mapState();
  want('섬', map.island === has('kingdom') && map.raised === has('kingdom') && map.fishWestX0 === (has('kingdom') ? -21.5 : -28), JSON.stringify(map));
  if (g.kingdom) {
    const K = g.kingdom;
    want('정어리 그물', !!K.net === has('sardine'), !!K.net);
    want('가두리', K.pens.map((p) => !!p).join() === [has('pen'), has('pen2')].join(), K.pens.map((p) => !!p).join());
    want('대뱃살 바', !!K.bar === has('omakase'), !!K.bar);
    want('해체 장인', !!(K.bar && K.bar.cutterHired) === has('cutter'), !!(K.bar && K.bar.cutterHired));
    want('먹이 일꾼', !!K.feeder === has('feeder'), !!K.feeder);
    want('얼음 궁전', !!K.palace === has('palace'), !!K.palace);
    want('왕실 행차', !!K.royal === has('royal'), !!K.royal);
    want('정어리 배', !!K.boat === has('boat') && (!K.net || K.net.auto === has('boat')), `${!!K.boat} ${K.net && K.net.auto}`);
    want('황금 가두리', K.goldPen === has('goldpen'), K.goldPen);
  }
  want('대관식', !!g.coroDone === has('coronation'), !!g.coroDone);
  // 3단계 제자리 업그레이드: 황금 그물(큰 그물 둘), 플라즈마(레이저 셋, 나중에 놓은 3번 레이저도)
  for (const n of g.nets) want(`그물 ${n.line.id} 황금 그물`, !!n.goldNet === has('goldnet'), !!n.goldNet);
  // 강화는 지금 있는 기계와 나중에 놓은 기계에 다 붙는다
  for (const l of g.lines) {
    want(`레이저 ${l.id} 강화`, l.laser.speed === (has('laserA') ? E.laserMult : 1), l.laser.speed);
    want(`레이저 ${l.id} 터보`, l.laser.cutMult === (has('turbo') ? E.turboLaser : 1), l.laser.cutMult);
    want(`레이저 ${l.id} 플라즈마`, (l.laser.plasma || 1) === (has('plasma') ? E.plasma : 1), l.laser.plasma);
  }
  // 로봇팔: 터보와 쌍집게가 곱해진다(어느 쪽을 먼저 샀든, 나중에 놓은 3번 팔도)
  for (const a of g.arms) {
    want(`로봇팔 ${a.line.id} 터보·쌍집게`, a.speed === (has('turbo') ? E.turboMult : 1) * (has('twin') ? E.twinMult : 1), a.speed);
    want(`로봇팔 ${a.line.id} 쌍집게`, a.twin === has('twin'), a.twin);
  }
  for (const n of g.nets) want(`그물 ${n.line.id} 터보`, n.speed === (has('turbo') ? E.turboMult : 1), n.speed);
  want('황금 레이저', g.flags.gold === has('premium') && g.flags.fast === has('laserA') && g.flags.turbo === has('turbo'), JSON.stringify(g.flags));
  want('나르는 양', g.player.carry.capacity === (has('dogsled') ? E.carryBag4 : has('sled3') ? E.carryBag3 : has('sled2') ? E.carryBag2 : has('sled') ? E.carryBag : E.carry), g.player.carry.capacity);
  // 털장화와 3단계 쾌속 썰매(dogsled)는 곱한다(어느 쪽을 먼저 샀든)
  want('방한화·쾌속 썰매', g.player.speedMult === (has('boots') ? E.bootsMult : 1) * (has('dogsled') ? E.dogSpeed : 1), g.player.speedMult);
  // 3단계 왕실 등급: 그 설비 돈다발이 금고(auto: 바닥에 지폐가 없다)다. 2번 판매대 돈 자리는 식당 돈도 쌓이는 곳이라 식당을 올려도 금고다
  const auto = (c) => !!c.auto && !!c.chest && (has('partygate') || (c.stack.count === 0 && c.overflow === 0));
  const plain = (c) => !c.auto && !c.chest;
  const asWant = (c, on) => (on ? auto(c) : plain(c));
  want('왕실 판매대·식당 돈 자리', g.tables.every((t, i) => asWant(t.cash, has('royalstand') || (i === 1 && has('royaldiner')))), g.tables.map((t) => `${!!t.cash.auto}/${t.cash.stack.count}`).join());
  if (g.market) want('왕실 초밥 바(시장 돈다발)', g.market.cashPiles().every((c) => asWant(c, has('royalsushi'))), g.market.cashPiles().map((c) => `${!!c.auto}/${c.stack.count}`).join());
  if (g.harbor) want('왕실 항구 돈다발', asWant(g.harbor.cash, has('royalport')), `${!!g.harbor.cash.auto}/${g.harbor.cash.stack.count}`);
  const marks = g.supplyMarks || {};
  want('왕실 등급 표시', ['royalstand', 'royaldiner', 'royalsushi', 'royalport'].every((id) => !!(marks[id] && marks[id].length) === has(id)), Object.keys(marks).join());
  // 구경꾼 덩어리: 깃발 36명(1번), 2번 판매대 39명(2번, 요리 마당을 열면 3번 자리로)
  const crowd = [0, 0, 0, 0];
  for (const c of g.crowd) crowd[c.block]++;
  want('구경꾼 덩어리', has('partygate') ? g.crowd.length === 20 : crowd[1] === (has('flags') ? 36 : 0) && crowd[2] === (has('tableB') && !has('yard') ? 39 : 0) && crowd[3] === (has('yard') ? 39 : 0), crowd.join('/'));
  want('축제 전구', !!g.festLights === has('festival') && g.finale === has('festival'), `${!!g.festLights} ${g.finale}`);
  // 보이는 패드 = 지금 마디(안 산 패드가 남은 첫 마디)의 안 산 패드 가운데 선행을 갖춘 것.
  // 해금이 듬성듬성한 판(옛 규칙의 저장)도 빈 곳이 남은 첫 마디부터 채운다. 조건 면제 판의 축제만 마디와 상관없이 옛 선행으로 보인다
  const advanced = (id) => !!E.advance[id] && has(E.advance[id]);
  const cur = steps.findIndex((ids) => ids.some((id) => !has(id) && !advanced(id))) + 1 || steps.length + 1;
  want('지금 마디', g.stepNow() === cur, `${g.stepNow()} / ${cur}`);
  for (const p of g.pads) {
    const id = p.def.id;
    const requires = req[id];
    if (!Array.isArray(requires)) {
      bad.push(`패드 ${id} 선행이 표에 없다`);
      continue;
    }
    const ready = requires.every(has);
    const waived = !!legacyFest && id === 'festival' && g.prepWaived && legacyFest.every(has);
    // 준비 안 된 단계(4·5단계 갈래가 끝나기 전)의 패드는 뜨지 않는다
    const shown = p.def.step === cur || (p.def.step < cur && advanced(id));
    const exp = !has(id) && !E.notReady.includes(id) && ((ready && shown) || waived);
    want(`패드 ${id} 보임`, p.visible === exp && p.done === has(id), `${p.visible}/${p.done} (마디 ${p.def.step}, 지금 ${cur})`);
  }
  const shown = g.pads.filter((p) => p.visible && !p.done);
  for (let a = 0; a < shown.length; a++) for (let b = a + 1; b < shown.length; b++) {
    const A = shown[a];
    const B = shown[b];
    if (Math.abs(A.x - B.x) < 2 - 1e-6 && Math.abs(A.z - B.z) < 2 - 1e-6) bad.push(`패드 겹침 ${A.def.id}×${B.def.id}`);
  }
  // 닿는 곳(navmap과 같은 판정: 반지름 0.38, 0.25 칸, 플레이어 자리에서 4방향 채우기)
  const cs = 0.25;
  // 3단계 섬 서쪽 끝(x -38)까지
  const x0 = -38.6;
  // 2단계 항구 부두 북쪽 끝(z -12.2)까지
  const z0 = -13.0;
  // 5단계 나라 항구 새 부두(x 30~38, 여객선 2호·손님 배 패드 (36, -9.3))와 그 끝(봇 길 격자 x 43.4)까지(navmap x1 43.0과 같다).
  const nx = Math.round((43.5 - x0) / cs) + 1;
  // 요리 마당 남쪽 울타리(z 14.5)와 ㄷ자 가판 남 주머니 손님 줄(z 14.2) 너머까지
  const nz = Math.round((15.5 - z0) / cs) + 1;
  const geometry = JSON.stringify([g.walkRects, g.obstacles]);
  if (window.__fuzzWalk?.geometry !== geometry) {
    const grid = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) grid[j * nx + i] = g.walkable(x0 + i * cs, z0 + j * cs, 0.38) ? 1 : 0;
    window.__fuzzWalk = { geometry, grid };
  }
  const walk = window.__fuzzWalk.grid;
  const idx = (x, z) => Math.round((z - z0) / cs) * nx + Math.round((x - x0) / cs);
  const reach = new Uint8Array(nx * nz);
  let s = idx(g.player.x, g.player.z);
  // 플레이어는 걸을 수 있는 자리에 서 있는데 반올림한 칸 가운데가 막힌 칸이면(격자 한 칸 폭인 길에서
  // 그 칸과 네 이웃이 다 막힐 수 있다: 채우기가 한 칸에서 끝나 모든 곳이 '닿지 않음'이 된다) 0.5 안의 가장 가까운 걷는 칸에서 시작한다.
  // 플레이어 자리 자체가 막혔으면(설비가 발밑에 생긴 경우) 그대로 두어 걸린다
  if (!walk[s] && g.walkable(g.player.x, g.player.z, 0.38)) {
    const ci = s % nx;
    const cj = Math.floor(s / nx);
    let bd = Infinity;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const i = ci + di;
      const j = cj + dj;
      if (i < 0 || j < 0 || i >= nx || j >= nz || !walk[j * nx + i]) continue;
      const d = (x0 + i * cs - g.player.x) ** 2 + (z0 + j * cs - g.player.z) ** 2;
      if (d < bd) {
        bd = d;
        s = j * nx + i;
      }
    }
  }
  const q = [s];
  reach[s] = 1;
  while (q.length) {
    const k = q.pop();
    const i = k % nx;
    const j = Math.floor(k / nx);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
      const qk = nj * nx + ni;
      if (walk[qk] && !reach[qk]) {
        reach[qk] = 1;
        q.push(qk);
      }
    }
  }
  const near = (name, x, z, rad = 0.8) => {
    for (let dz = -rad; dz <= rad; dz += cs) for (let dx = -rad; dx <= rad; dx += cs) {
      if (dx * dx + dz * dz > rad * rad) continue;
      const k = idx(x + dx, z + dz);
      if (k >= 0 && k < reach.length && reach[k]) return;
    }
    bad.push(`닿지 않음 ${name} (${x.toFixed(2)}, ${z.toFixed(2)})`);
  };
  for (const p of shown) near(`패드 ${p.def.id}`, p.x, p.z, p.def.id === 'pot' ? 1.9 : 0.8);
  for (const l of g.lines) near(`더미 ${l.id}`, ...l.source.stand, 0.5);
  for (const t of g.tables) {
    near(`판매대 ${t.cfg.id}`, ...t.cfg.stand, 0.5);
    near(`돈 ${t.cfg.id}`, t.cash.zone.x, t.cash.zone.z);
  }
  if (has('partygate')) {
    const pile = g.mods.party.overflowCash;
    want('스테이크 초과 판매금은 돈다발로', !pile.auto, pile.auto);
    near('스테이크 초과 판매금', pile.zone.x, pile.zone.z, pile.zone.r);
  }
  for (const n of g.nets) near(`그물 ${n.line.id}`, n.zone.x, n.zone.z);
  near('작살', g.harpoon.zone.x, g.harpoon.zone.z);
  if (g.orders) near('주문 칸', ...g.orders.stand, 0.5);
  if (g.kitchen) for (const [k, xz] of Object.entries(g.kitchen.stands)) if (xz) near(`요리 마당 ${k}`, ...xz, 0.5);
  if (g.market && g.market.sushi) {
    const B = g.market.sushi;
    near('초밥 재료 칸', ...B.sink.stand, 0.5);
    if (B.btn) near('도마 발판', B.btn.position.x, B.btn.position.z, 0.5);
    near('초밥 돈', B.cash.zone.x, B.cash.zone.z);
  }
  if (g.market && g.market.stage) near('해체쇼 돈', g.market.stage.cash.zone.x, g.market.stage.cash.zone.z);
  if (g.kingdom) {
    const K = g.kingdom;
    if (K.net) {
      near('정어리 그물 발판', K.net.zone.x, K.net.zone.z, 0.5);
      near('정어리 상자', ...K.net.tub.source.stand, 0.5);
    }
    K.pens.forEach((p, i) => p && near(`가두리 ${i + 1} 먹이 칸`, ...p.cfg.stand, 0.5));
    if (K.bar) {
      // 해체 장인을 들이면 장인이 발판 자리에 선다(사람은 설 일이 없다)
      if (!K.bar.cutterHired) near('해체 발판', K.bar.btn.position.x, K.bar.btn.position.z, 0.5);
      near('오마카세 돈', K.bar.cash.zone.x, K.bar.cash.zone.z);
    }
  }
  return bad;
}

export default async function ({ open, check, browser, base }) {
  const E = { laserMult: ECON.laserMult, turboLaser: ECON.turboLaser, turboMult: ECON.turboMult, twinMult: ECON.twinMult, carry: ECON.carry, carryBag: ECON.carryBag, carryBag2: ECON.carryBag2, carryBag3: ECON.carryBag3, carryBag4: ECON.kingdom.carryBag4, plasma: ECON.kingdom.laserMult, bootsMult: ECON.bootsMult, dogSpeed: ECON.kingdom.dogSpeed };
  // 1~3단계 해금(걷는 바닥을 정확히 세는 몫)
  E.s123 = UNLOCKS.filter((u) => stageOf(u.id) <= 3).map((u) => u.id);
  E.notReady = UNLOCKS.filter((u) => !stageReadyOf(u.id)).map((u) => u.id);
  E.advance = Object.fromEntries(UNLOCKS.filter((u) => u.advanceWith).map((u) => [u.id, u.advanceWith]));
  const steps = STEPS.map((ids) => [...ids]);
  {
    const { ctx, page } = await open('?nosave&nofx&fixed', STOP);
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    const turned = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      T.jump(6);
      for (const id of ['festgate', 'roaststage', 'tasting']) g.unlock(id, false);
      const pad = g.padById.get('roastmaster');
      T.bot(true, 'full', []);
      g.autopilot.update = () => {};
      g.autopilot.goal = { x: pad.x, z: pad.z, why: 'roastTurn' };
      g.money = 450000;
      T.teleport(pad.x + 1.2, pad.z);
      g.simulate(0.2);
      T.teleport(pad.x, pad.z);
      const before = g.stats.time;
      g.simulate(2);
      const off = { open: g.padOpen(pad), armed: pad.armed, inside: pad.inside(g.player.x, g.player.z), paid: pad.paid, time: g.stats.time - before };
      T.bot(true, 'full', ['roastmaster']);
      g.autopilot.goal = { x: pad.x, z: pad.z, why: 'pad' };
      g.simulate(2);
      return { ...off, planned: pad.paid };
    });
    check('T: 빈 해금 순서의 봇은 통구이를 돌려도 장인 패드에 돈을 내지 않는다',
      turned.open && turned.armed && turned.inside && turned.time >= 1.99 && turned.paid === 0 && turned.planned > 0, JSON.stringify(turned));
    await ctx.close();
  }
  const orders = [];
  for (let seed = 1; seed <= ORDERS; seed++) orders.push({ name: `무작위 ${seed}`, list: randomOrder(rng(seed)), seed });
  HAZARDS.forEach((list, i) => orders.push({ name: `위험 순서 ${i + 1}`, list, seed: 100 + i }));
  // 고른 순서가 정말 위상 순서인지(시험 자체 점검)
  for (const o of orders) {
    const seen = new Set();
    o.valid = o.list.length === UNLOCKS.length && o.list.every((id) => {
      const deps = REQ[id];
      const r = !seen.has(id) && Array.isArray(deps) && deps.every((q) => seen.has(q));
      seen.add(id);
      return r;
    });
    check(`T: ${o.name} 순서가 위상 순서다`, o.valid, o.list.join(','));
  }

  // 한 번에 2시간을 넘지 않게 둘로 나눠 돌릴 수 있다: T_PART=1은 순서 앞 절반, T_PART=2는 뒤 절반과 v2 저장. 비우면 다
  const PART = process.env.T_PART || '';
  const half = Math.ceil(orders.length / 2);
  const runOrders = PART === '1' ? orders.slice(0, half) : PART === '2' ? orders.slice(half) : orders;
  for (const o of runOrders.filter((o) => o.valid)) {
    const r = rng(o.seed * 7919);
    // 중간 저장 시점(6~20번째 해금 뒤). 짝수 씨앗은 사는 순간을 그리듯(animate) 연다, 나머지는 불러오기처럼 바로
    const cut = 6 + Math.floor(r() * 15);
    const animate = o.seed % 2 === 0 || o.seed >= 100;
    const { ctx, page, errors } = await open('?nosave&nofx&fixed', STOP);
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await page.evaluate(() => {
      const T = window.tunaDock;
      T.game.ui.headless = true;
      T.start();
      T.game.tut = 4;
      T.bot(true, 'full', []);
    });
    const applied = [];
    const fails = [];
    let save = null;
    for (let i = 0; i < o.list.length; i++) {
      const id = o.list[i];
      applied.push(id);
      await page.evaluate(([id, an, sec]) => {
        const g = window.tunaDock.game;
        // 단계 끝(축제·박람회·대관식·왕의 파티·참치 나라의 날·대연회)은 그리지 않고 연다(완성 카드가 뜨면 게임이 멈춘다: 축제 연출은 C 구역,
        // 박람회는 X 구역, 대관식은 Y 구역, 4~6단계 끝은 그 단계 구역, 4~6단계 카드의 게임 시계는 A-late가 따로 본다)
        g.unlock(id, an && !['festival', 'expo', 'coronation', 'kingparty', 'nationday', 'banquet'].includes(id));
        g.simulate(sec);
      }, [id, animate, STEP_SEC]);
      const bad = await page.evaluate(inspect, { applied, req: REQ, E, legacyFest: null, steps });
      if (bad.length) fails.push(`${i + 1}.${id}: ${bad.length}건 ${bad.slice(0, 4).join(' | ')}`);
      if (i + 1 === cut) save = await page.evaluate(() => JSON.parse(JSON.stringify(window.tunaDock.game.serialize())));
    }
    // 다 산 뒤 보통 봇으로 30초
    const end = await page.evaluate((sec) => {
      const T = window.tunaDock;
      T.bot(true, 'full');
      T.game.simulate(sec);
      T.bot(false);
      const g = T.game;
      return { money: g.money, revenue: g.stats.revenue, sold: g.stats.sold, paused: g.paused };
    }, END_SEC);
    const endBad = await page.evaluate(inspect, { applied, req: REQ, E, legacyFest: null, steps });
    check(`T: ${o.name}(${animate ? '그리며' : '바로'}) — 단계마다 설비·패드·닿는 곳이 맞다`, fails.length === 0, fails.slice(0, 3).join(' // ') || o.list.join(','));
    check(`T: ${o.name} — 다 산 뒤 봇 ${END_SEC}초도 멀쩡하다`, endBad.length === 0 && Number.isFinite(end.money) && !end.paused && errors.length === 0, `${endBad.slice(0, 3).join(' | ')} ${JSON.stringify(end)} ${errors.slice(0, 2).join(' | ')}`);
    await ctx.close();

    // 중간 저장을 새 페이지에서 불러온다: 불러온 뒤에도 같은 해금과 같은 검사, 그리고 몇 초 돌려도 에러가 없다
    const part = o.list.slice(0, cut);
    const second = await open('?nosave&nofx&fixed', `${STOP}window.claude = { hot: { data: { save: ${JSON.stringify(save)} } } };`);
    await second.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    const back = await second.page.evaluate(inspect, { applied: part, req: REQ, E, legacyFest: null, steps });
    const run = await second.page.evaluate(() => {
      const T = window.tunaDock;
      T.game.ui.headless = true;
      T.start();
      T.bot(true, 'full', []);
      T.game.simulate(6);
      return { money: T.game.money, n: T.game.unlocked.size };
    });
    const back2 = await second.page.evaluate(inspect, { applied: part, req: REQ, E, legacyFest: null, steps });
    check(`T: ${o.name} — ${cut}번째 해금 뒤 저장 → 불러오기가 그대로 선다`, back.length === 0 && back2.length === 0 && second.errors.length === 0 && run.n === cut, `${[...back, ...back2].slice(0, 3).join(' | ')} ${second.errors.slice(0, 2).join(' | ')} ${part.join(',')}`);
    await second.ctx.close();
  }

  if (PART === '1') return;
  // ───── v2 저장 ─────
  const LEG = Object.keys(LEGACY_REQUIRES);
  // v2 판에서 사던 순서(옛 표의 위상 순서)
  const OLD_ORDER = ['armA', 'sled', 'worker1', 'boots', 'laserA', 'netA', 'expand1', 'tableB', 'flags', 'lineB', 'armB', 'worker2', 'netB', 'sled2', 'turbo', 'premium', 'festival'];
  const v2 = (unlocked, extra = {}) => ({ v: 2, money: 3000, unlocked, paid: {}, tut: 4, stats: { time: 1500, caught: 900, sold: 4000, revenue: 60000 }, finale: false, finaleSeen: false, player: [0.4, 0.1], heaps: [[], []], tables: [[], []], cash: [[], []], carry: [], ...extra });
  const boot = async (save) => {
    const o = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(save)} } } };`);
    await o.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    return o;
  };
  const state = (page) => page.evaluate(() => {
    const g = window.tunaDock.game;
    const fest = g.pads.find((p) => p.def.id === 'festival');
    return { unlocked: [...g.unlocked], legacy: g.run.legacy, fair: g.stageResult(1).fair, prepWaived: g.prepWaived, finale: g.finale, festVisible: fest.visible, festDone: fest.done, festOpen: g.padOpen(fest), festPaid: fest.paid, lights: !!g.festLights, yard: !!g.kitchen };
  });

  // L1: 옛 규칙으로 요리 마당 없이 축제까지 끝낸 판 → 17개가 다 서고, legacy, 그대로 v3로 저장해 다시 불러도 축제가 남는다
  {
    const a = await boot(v2(OLD_ORDER, { finale: true, finaleSeen: true, stats: { time: 1500, festTime: 1450, caught: 900, sold: 4000, revenue: 60000 } }));
    const s1 = await state(a.page);
    const v3 = await a.page.evaluate(() => JSON.parse(JSON.stringify(window.tunaDock.game.serialize())));
    await a.ctx.close();
    check('T: v2 완주 판(요리 마당 없음)이 17개 다 서고 예전 판이다(기록 제외)', s1.unlocked.length === 17 && LEG.every((id) => s1.unlocked.includes(id)) && s1.legacy === true && s1.fair === false && s1.prepWaived === true && s1.finale && s1.lights && a.errors.length === 0, `${JSON.stringify(s1)} ${a.errors.slice(0, 2).join(' | ')}`);
    const b = await boot(v3);
    const s2 = await state(b.page);
    await b.ctx.close();
    // 지금 저장 꼴은 v4(game.js SAVE_V): 변수 이름 v3은 'v2를 지금 꼴로 다시 저장한 것'이라는 뜻이다
    check('T: 그 판을 지금 꼴(v4)로 다시 저장해 불러도 요리 마당 없는 축제가 남는다', v3.v === 4 && s2.unlocked.length === 17 && s2.unlocked.includes('festival') && !s2.unlocked.includes('yard') && s2.legacy === true && s2.prepWaived === true && b.errors.length === 0, `${JSON.stringify(s2)} ${b.errors.slice(0, 2).join(' | ')}`);
  }
  // L2: 황금 레이저까지 산 v2 판(축제 전) → 조건 면제, 요리 마당 없이 축제 패드가 보이고 돈을 받는다(나눠 낸 돈도 그대로).
  // 다른 패드는 마디 차례로: 그 판에 빠진 첫 마디(마디 2의 주문 썰매)만 뜬다
  {
    const list = OLD_ORDER.filter((id) => id !== 'festival');
    const a = await boot(v2(list, { money: 30000, paid: { festival: 5000 } }));
    const s = await state(a.page);
    const pay = await a.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      const fest = g.pads.find((p) => p.def.id === 'festival');
      const shown = g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id).sort();
      const before = fest.paid;
      T.teleport(fest.x, fest.z);
      g.simulate(1.5);
      return { before, after: fest.paid, done: fest.done, shown, step: g.stepNow() };
    });
    await a.ctx.close();
    check('T: 황금 레이저까지 산 v2 판은 요리 마당 없이 축제 패드가 보이고 돈을 받는다(다른 패드는 빠진 첫 마디의 주문 썰매만)', s.prepWaived && s.festVisible && s.festOpen && !s.yard && s.festPaid === 5000 && pay.after > pay.before && pay.shown.join() === 'festival,orders' && s.legacy === true && a.errors.length === 0, `${JSON.stringify({ s, pay })} ${a.errors.slice(0, 2).join(' | ')}`);
  }
  // L3: 목록 순서가 뒤섞인 v2 저장(선행이 뒤에 적힌 것)도 하나도 잃지 않는다
  {
    const r = rng(4242);
    const mixed = [...OLD_ORDER].sort(() => r() - 0.5);
    const a = await boot(v2(mixed, { finale: true }));
    const s = await state(a.page);
    await a.ctx.close();
    check('T: 순서가 뒤섞인 v2 저장도 해금을 하나도 잃지 않는다', s.unlocked.length === 17 && a.errors.length === 0, `${mixed.join(',')} → ${s.unlocked.join(',')} ${a.errors.slice(0, 2).join(' | ')}`);
  }
  // L4: 끝내지 않은 v2 판도 legacy(옛 규칙의 시간이 섞인 판), 새로 시작한 판은 아니다
  {
    const a = await boot(v2(['armA', 'sled', 'worker1']));
    const s = await state(a.page);
    await a.ctx.close();
    const n = await open('?nosave&nofx&fixed');
    const fresh = await n.page.evaluate(() => window.tunaDock.game.run.legacy);
    await n.ctx.close();
    check('T: 끝내지 않은 v2 판도 legacy이고, 새 판은 아니다', s.legacy === true && s.unlocked.length === 3 && fresh === false && a.errors.length === 0, JSON.stringify({ s, fresh }));
  }
}
