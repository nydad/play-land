// W. 폰 다듬기: 알림(토스트)의 크기와 자리, 안내 띠 문구 길이, 오래 떠 있는 경고 말풍선 접기
import fs from 'node:fs';
import path from 'node:path';

export const title = 'W. 폰 다듬기(알림·안내 띠·경고 말풍선)';

// 게임이 띄우는 알림의 대표 문구(orders.js·tide.js·kitchen.js·game.js·giant.js·market.js와 맞춘다). 해금 알림은 패드 정의에서 모두 가져온다.
// 규칙 4: 마디를 다 사서 다음 마디가 뜰 때의 아랫줄(새로 뜬 패드 수, 단계 끝 패드)도 본다
const TOASTS = [
  ['주문 썰매가 왔어요', '스테이크 8개 · 1분 안에 실어요', ''],
  ['주문 완료! 1/3', '축제까지 주문 2번 더', ''],
  ['주문 완료! 3/3', '축제 주문을 다 채웠어요', ''],
  ['금빛 물결이 몰려와요!', '10초 뒤 · 그물 발판을 밟으면 황금 참치가 잘 걸려요', 'tide'],
  ['목표: 참치 축제!', '설비를 다 짓고 미식가 6명 · 주문 3번을 채우면 열려요', ''],
  ['로봇팔 완료!', '살 것 3개가 생겼어요 · 골라서 사요', ''],
  ['썰매 완료!', '다음 설비 3개 · 화살표를 따라가요', ''],
  // 첫 안내가 있는 설비로 마디를 끝내면 그 안내 뒤에 새로 뜬 수를 붙인다(가장 긴 안내: 꼬치 화로)
  ['꼬치 화로 2호 완료!', '스테이크를 올리면 꼬치가 돼요 · 새 설비 3개', ''],
  ['화물 썰매 완료!', '1단계 설비를 다 지었어요 · 축제 패드가 떴어요', ''],
  ['황금 레이저 완료!', '1단계 설비를 다 지었어요 · 이제 축제를 열 수 있어요', ''],
  ['쌍집게 로봇팔 완료!', '2단계 설비를 다 지었어요 · 이제 박람회를 열 수 있어요', ''],
  ['2단계: 부두 시장', '오른쪽 위 문 밖 나무 발판에서 시장을 열어요', ''],
  ['2단계: 부두 시장', '1단계에 남은 설비를 다 지으면 시장 패드가 떠요', ''],
  ['미식가 대접!', '축제까지 미식가 5명 더 · 팁 $120', ''],
  ['황금 참치!', '썰면 세 배 값이에요', 'gold'],
  ['대왕 참치 해체!', '스테이크가 1번 더미로 쏟아졌어요', 'gold'],
  ['대왕 참치 해체!', '스테이크가 모자란 더미로 쏟아졌어요', 'gold'],
  ['대왕 해체쇼!', '구경꾼 팁이 부두 돈다발로 모였어요', 'gold'],
  ['축제 준비 완료!', '이제 축제를 열 수 있어요', ''],
  // 3단계 참치 왕국
  ['3단계가 열렸어요!', '시장의 보라색 패드를 밟아 봐요', ''],
  // 첫 공개판의 '아직 없음'에 속은 저장에 패드가 뜰 때
  ['3단계가 진짜로 생겼어요!', '시장의 보라색 패드를 밟아 보세요', ''],
  ['3단계: 참치 왕국!', '임금님의 섬나라가 떠올랐어요 · 왼쪽 다리로 가요 · 새 설비 3개', ''],
  ['3단계 목표: 대관식!', '설비를 다 짓고 대뱃살 300접시 · 왕실 만족 3번 · 강화 12단계를 채우면 열려요', ''],
  // 부제가 두 줄로 접히는 가장 긴 목표 알림(2단계)
  ['2단계 목표: 참치 박람회!', '설비를 다 짓고 초밥 150접시 · 해체쇼 2번 · 가득 실은 수출선 3척 · 강화 6단계를 채우면 열려요', ''],
  ['왕실 행차!', '임금님 발판에 서서 대뱃살 20접시를 바쳐요', 'royal'],
  ['왕실 만족!', '왕관까지 2/3', 'royal'],
  ['왕실 만족!', '임금님이 $145,600 줬어요', 'royal'],
  ['임금님이 돌아갔어요', '12/20접시 · 다음 행차를 기다려요', 'warn'],
  // 안내 띠가 처음 옛 가게의 왕실 등급을 권할 때(game.js tier3)
  ['옛 가게도 왕실 가게로!', '임금님 단골이 돼요 · 가게 곁 왕실 패드를 밟아요', ''],
  // 섬 일손의 해금 알림(game.js UNLOCK_SUB, 마디를 넘기면 새 설비 수가 붙는다. 먹이 일꾼은 정어리 배가 있나에 따라 둘)
  ['가두리 2호 완료!', '새 가두리에도 정어리를 놓아요 · 새 설비 3개', ''],
  ['해체 장인 완료!', '장인이 대뱃살을 썰어요 · 가두리 먹이만 챙겨요 · 새 설비 3개', ''],
  ['먹이 일꾼 완료!', '일꾼이 가두리를 먹여요 · 섬 일이 저절로 돌아요 · 새 설비 3개', ''],
  ['먹이 일꾼 완료!', '일꾼이 가두리를 먹여요 · 그물 발판만 밟아요', ''],
  ['황금 가두리 완료!', '3단계 설비를 다 지었어요 · 이제 대관식을 열 수 있어요', ''],
  ['대뱃살 강화 Lv.3!', '대관식까지 강화 11/12', ''],
  // 3단계 왕실 등급·제자리 업그레이드(game.js UNLOCK_SUB, 마디를 넘긴 알림은 새 설비 수가 붙는다), 황금 그물을 산 뒤의 금빛 물결 예고(tide.js)
  ['왕실 판매대 완료!', '값 3배 · 돈이 저절로 들어와요 · 새 설비 3개', ''],
  ['왕실 초밥 바 완료!', '값 3배 · 시장 돈이 저절로 들어와요 · 새 설비 3개', ''],
  ['왕실 식당 완료!', '구이·덮밥 값 3배 · 메뉴판을 봐요 · 새 설비 3개', ''],
  ['왕실 항구 완료!', '상자 값 2배 · 돈이 저절로 들어와요', ''],
  ['쾌속 썰매 완료!', '이제 32개 들고 더 빨리 달려요 · 새 설비 3개', ''],
  // 황금 그물을 산 뒤의 금빛 물결은 짧은 배너(제목만)라 부제는 띄우지 않지만, 같은 문구를 알림 크기로도 본다
  ['금빛 물결!', '10초 뒤 · 황금 그물이 혼자 던져요', 'tide'],
  // 4~6단계 끝 조건의 강화 줄 하나(mastery.js levelUp: 그 단계 줄 말)
  ['모둠 강화 Lv.2!', '왕의 파티까지 모둠 강화 Lv.2/2', ''],
  // 4~6단계 사건 패드를 산 알림(game.js EVENT_BUY_TITLE: '완료!'가 '사건이 끝났다'로 읽히지 않게)
  ['파티 타임을 열었어요!', '50초 뒤 파티 손님! · 대성공 2번이 왕의 파티에 필요해요', ''],
  ['손님 배를 불렀어요!', '손님 배 만족 4번이 참치 나라의 날에 필요해요', ''],
  ['임금님 시식회를 열었어요!', '시식회가 곧 열려요 · 만점 3번이 대연회에 필요해요', ''],
  ['고래 강화 Lv.1!', '참치 나라의 날까지 고래 강화 Lv.1/2', ''],
  ['코스 강화 Lv.1!', '대연회까지 코스 강화 Lv.1/2', ''],
];
// 큰 글씨(처음 배우는 순간)로 뜨는 안내: 튜토리얼 네 줄과 새 설비의 첫 안내. ${…} 자리는 두 자리 숫자로 본다
// 규칙 4: 덮밥 솥은 구이를 받는다. 첫 대왕 참치와 초밥 바(2단계)의 첫 안내도 큰 글씨다
const TEACH_LINES = [
  '발판을 밟아 참치를 잡아요', '스테이크를 주워요', '판매대에 스테이크를 올려요', '손님이 낸 돈을 챙겨요', '썰매에 스테이크 88개 실어요',
  '스테이크를 그릴에 넣어요', '그릴 뒤 발판에 서서 구워요', '구이를 창구에 올려요 · 한 판 $88', '구이를 덮밥 솥에 올려요', '덮밥을 창구에 올려요',
  '대왕 참치가 와요 · 작살 발판으로', '대왕 참치! 작살 발판에 서요 · 88/88', '대왕 참치 88/88 · 그대로 서 있어요',
  '스테이크를 초밥 재료 칸에 놓아요', '도마 발판에 서서 초밥을 썰어요',
  // 3단계 섬 첫 안내
  '그물 발판을 밟아 정어리를 잡아요', '정어리 상자에서 정어리를 들어요', '정어리를 가두리 먹이 칸에 놓아요', '해체 발판에 서서 대뱃살을 썰어요',
  // 첫 왕실 행차(섬에 있을 때): 임금님 발판, 장인 전에 해체대에 참다랑어가 있으면 해체 발판
  '왕실 행차가 와요 · 임금님 발판으로', '왕실 행차가 와요 · 해체 발판으로', '왕실 행차! 임금님 발판에 서요 · 88/88', '왕실 행차! 해체 발판에 서요 · 88/88', '왕실 행차 88/88 · 그대로 서 있어요',
  // 첫 왕실 행차(섬 밖에 있을 때): 섬으로 부른다
  '왕실 행차가 와요 · 섬으로 가요', '왕실 행차! 섬으로 가요 · 88/88',
];
// 안내 띠의 다른 파일 문구(kingdom.js 기다리는 줄: 수가 무엇의 몫인지 '왕관까지'가 붙는다). 시계 자리는 가장 넓은 꼴로
const BAND_EXTRA = ['왕실 행차 8:88 뒤 · 왕관까지 88/88'];
const MID = ['armA', 'sled', 'worker1', 'netA', 'laserA', 'boots', 'expand1', 'tableB', 'lineB', 'armB', 'worker2', 'flags', 'orders', 'netB', 'yard', 'cook'];

// 안내 띠에 뜨는 고정 문구: HINTS 표, 튜토리얼 줄(text = '…'), 처음 쓰는 설비 안내(text: '…' / `…`). ${…}는 두 자리 숫자로 본다
function hintLines() {
  const src = fs.readFileSync(path.resolve('src/game.js'), 'utf8');
  const out = new Set();
  const hints = src.match(/const HINTS = \{([\s\S]*?)\n\};/);
  if (hints) for (const m of hints[1].matchAll(/:\s*'([^']+)'/g)) out.add(m[1]);
  for (const m of src.matchAll(/\btext = '([^']+)'/g)) out.add(m[1]);
  for (const m of src.matchAll(/\btext: (?:'([^']+)'|`([^`]+)`)/g)) out.add((m[1] || m[2]).replace(/\$\{[^}]*\}/g, '88'));
  return { lines: [...out], hints: hints ? [...hints[1].matchAll(/:\s*'/g)].length : 0 };
}

// 4~6단계 큰 글씨 안내(규칙 7): 단계 첫 화면 한 줄(config STAGES first·접힌 뒤 줄)과 단계 모듈의 첫 안내(src/party.js·nation.js·festival.js에서
// 큰 글씨 열쇠 pt1~pt4·nt1~nt4·ft1~ft4 바로 뒤의 글: 그 단계 갈래가 채운다). ${…}는 두 자리 숫자로 본다
function lateTeachLines() {
  const out = new Set();
  const cfg = ['stage4', 'stage5', 'stage6'].map((f) => fs.readFileSync(path.resolve(`src/config/${f}.js`), 'utf8')).join('\n');
  for (const m of cfg.matchAll(/\b(?:first|folded): '([^']+)'/g)) out.add(m[1]);
  for (const f of ['party', 'nation', 'festival']) {
    const src = fs.readFileSync(path.resolve(`src/${f}.js`), 'utf8');
    for (const m of src.matchAll(/'(?:pt|nt|ft)\d',\s*(?:'([^']+)'|`([^`]+)`)/g)) out.add((m[1] || m[2]).replace(/\$\{[^}]*\}/g, '88'));
  }
  return [...out];
}

// 마지막 단계 카드(판 전체 기록)를 띄운다: 한 시간이 넘는 구간 둘(1:02:03 · 1:10:45)과 59:59가 있는 판
function showRunCard() {
  const g = window.tunaDock.game;
  const s = g.stats;
  s.festTime = 3723;
  s.expoTime = s.festTime + 1500;
  s.coroTime = s.expoTime + 4245;
  s.time4 = s.coroTime + 900;
  s.time5 = s.time4 + 3599;
  s.time6 = s.time5 + 1200;
  s.time = s.time6;
  g.showStageCard(6);
  const el = document.getElementById('finale6');
  for (const a of el.getAnimations({ subtree: true })) a.finish();
  return !el.hidden;
}

export default async function ({ open, check, browser, base }) {
  // ── 1. 알림: 세 화면에서 안내 띠 바로 밑, 화면 안, 낱말 가운데서 줄을 바꾸지 않고, 플레이어를 덮지 않는다
  for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(240000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '?nosave&nofx&fixed', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock, null, { timeout: 240000 });
    const list = await page.evaluate(
      async ({ MID, TOASTS }) => {
        const D = window.tunaDock;
        const g = D.game;
        D.start();
        g.tut = 4;
        for (const id of MID) g.unlock(id, false);
        g.ui.headless = true;
        g.simulate(3);
        g.ui.headless = false;
        g.simulate(0.5);
        D.teleport(0.4, 0.1);
        g.ui.toastQueue.length = 0;
        D.freeze(true);
        g.ui.setGoal('돈다발을 챙겨요 · 큰 그물 2호', 16, 23, 'w-toast');
        if (document.fonts) await document.fonts.ready;
        const seen = new Set();
        const defs = [];
        for (const p of g.pads) if (p.def && !seen.has(p.def.id)) seen.add(p.def.id) && defs.push([`${p.def.name} 완료!`, p.def.desc || '', '']);
        return [...TOASTS, ...defs];
      },
      { MID, TOASTS },
    );
    const bad = [];
    let worst = { w: 0, h: 0, area: 0 };
    const tall = [];
    let font = '';
    for (const [t, s, c] of list) {
      await page.evaluate(([t, s, c]) => {
        const ui = window.tunaDock.game.ui;
        ui.showToast(t, s, c);
        ui.toastLeft = 1e9; // 재는 동안 내려가지 않게(알림 시계는 프레임마다 줄어든다)
      }, [t, s, c]);
      await page.waitForTimeout(60);
      const m = await page.evaluate(() => {
        const g = window.tunaDock.game;
        const t = document.getElementById('toast');
        const goal = document.getElementById('goal');
        const rng = document.createRange();
        // 글자마다 줄(윗변)을 보고, 줄이 바뀌는 자리 앞뒤가 둘 다 띄어쓰기가 아니면 낱말이 잘린 것이다
        const cut = (el) => {
          const node = el.firstChild;
          if (!node) return [];
          const text = node.textContent;
          const res = [];
          let last = null;
          for (let i = 0; i < text.length; i++) {
            rng.setStart(node, i);
            rng.setEnd(node, i + 1);
            const rc = rng.getClientRects();
            if (!rc.length) continue;
            if (last !== null && rc[0].top > last + 4 && text[i - 1] !== ' ' && text[i] !== ' ') res.push(`${text.slice(0, i)}|${text.slice(i)}`);
            if (text[i] !== ' ') last = rc[0].top;
          }
          return res;
        };
        // 부제가 몇 줄로 접혔는지(글자 윗변이 몇 가지인지)
        const lines = (el) => {
          const node = el.firstChild;
          if (!node) return 0;
          const tops = new Set();
          for (let i = 0; i < node.textContent.length; i++) {
            rng.setStart(node, i);
            rng.setEnd(node, i + 1);
            const rc = rng.getClientRects();
            if (rc.length && node.textContent[i] !== ' ') tops.add(Math.round(rc[0].top / 6));
          }
          return tops.size;
        };
        const p = g.player;
        const y = p.root.position.y;
        const head = g.ui.project({ x: p.x, y: y + 1.7, z: p.z });
        const w = t.offsetWidth;
        return {
          x0: t.offsetLeft - w / 2,
          x1: t.offsetLeft + w / 2,
          y0: t.offsetTop,
          y1: t.offsetTop + t.offsetHeight,
          w,
          h: t.offsetHeight,
          goalB: goal.offsetTop + goal.offsetHeight,
          head: head.y,
          headX: head.x,
          font: getComputedStyle(t.querySelector('b')).fontSize,
          cut: [...cut(t.querySelector('b')), ...cut(t.querySelector('span'))],
          subLines: lines(t.querySelector('span')),
          vw: innerWidth,
          area: (t.offsetWidth * t.offsetHeight) / (innerWidth * innerHeight),
        };
      });
      font = m.font;
      if (m.w > worst.w) worst.w = m.w;
      if (m.h > worst.h) worst.h = m.h;
      if (m.area > worst.area) worst.area = m.area;
      // 폰 알림의 높이 상한: 부제 한 줄 54px, 두 줄 72px
      if (m.h > (m.subLines <= 1 ? 54 : 72) || m.subLines > 2) tall.push(`${t} ${m.h}px/${m.subLines}줄`);
      const why = [];
      if (m.x0 < 4 || m.x1 > m.vw - 4) why.push(`화면 밖 ${Math.round(m.x0)}..${Math.round(m.x1)}`);
      if (w < 600 && m.w > 300) why.push(`폭 ${m.w}`);
      if (m.cut.length) why.push(`낱말 잘림 ${m.cut.join(' / ')}`);
      if (m.y0 < m.goalB || m.y0 - m.goalB > 12) why.push(`띠 아래 ${Math.round(m.y0 - m.goalB)}px`);
      if (m.y1 > m.head - 4) why.push(`플레이어 머리(${Math.round(m.head)})를 덮음(아래 끝 ${Math.round(m.y1)})`);
      if (why.length) bad.push(`${t}: ${why.join(', ')}`);
    }
    const tag = `${w}×${h}`;
    check(`${tag}: 알림 ${list.length}개가 띠 바로 밑·화면 안·낱말을 자르지 않고·플레이어를 덮지 않는다`, bad.length === 0, bad.slice(0, 4).join(' | ') || `가장 넓은 ${worst.w}px, 가장 높은 ${worst.h}px, 면적 ${(worst.area * 100).toFixed(1)}%`);
    check(`${tag}: 폰 알림은 작다(제목 18px 이하, 부제 한 줄 54px·두 줄 72px 이하, 세 줄 없음)`, parseFloat(font) <= 18 && tall.length === 0, tall.slice(0, 4).join(' | ') || `제목 ${font}, 가장 높은 ${worst.h}px`);
    // 가로 화면에서 상태 딱지 줄은 가운데 알림·배너 밑으로 뻗지 않는다(왼쪽 반에서 줄을 바꾼다). 딱지 다섯 + 긴 배너 + 떠 있는 알림
    if (w > h) {
      const st = await page.evaluate(async () => {
        const ui = window.tunaDock.game.ui;
        ui.setStatus({ rate: '1분에 $92,762', order: '주문 0/8 · 0:45', tour: '관광객이 몰려와요 · 0:06', ship: '수출선 6/10 · 0:45', whale: '줄다리기 44% · 0:38' });
        ui.banner('황금 대왕 고래예요!', '다리로 가요 · 밧줄 4개를 걸어요 · 가짜 거품은 그냥 지나가요', 'goldwhale', { urgent: true });
        await new Promise((r) => setTimeout(r, 150));
        const chips = [...document.querySelectorAll('#status > span')].filter((c) => !c.hidden).map((c) => c.getBoundingClientRect());
        const b = document.getElementById('ebanner');
        const t = document.getElementById('toast');
        return {
          n: chips.length,
          right: Math.round(Math.max(...chips.map((c) => c.right))),
          bottom: Math.round(Math.max(...chips.map((c) => c.bottom))),
          bannerL: Math.round(b.offsetLeft - b.offsetWidth / 2),
          bannerW: b.offsetWidth,
          toastL: t.hidden ? null : Math.round(t.offsetLeft - t.offsetWidth / 2),
        };
      });
      check(`${tag}: 상태 딱지 다섯 줄은 가운데 배너·알림 왼쪽에서 줄을 바꾼다(X5: 배너가 '관광객이 몰…'처럼 딱지를 덮지 않는다)`, st.n === 5 && st.right <= st.bannerL - 4 && (st.toastL === null || st.right <= st.toastL - 4) && st.bannerW <= 340, JSON.stringify(st));
    }
    check(`${tag}: 페이지 에러 없음`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ── 2. 안내 띠 문구는 320px 화면에서 칩(23/23)과 함께 말줄임 없이 들어간다
  const { ctx, page, errors } = await open('?nosave&nofx&fixed');
  const H = hintLines();
  check('안내 문구를 소스에서 찾았다(HINTS 15개 이상, 모두 20개 이상)', H.hints >= 15 && H.lines.length >= 20, `HINTS ${H.hints}, 모두 ${H.lines.length}`);
  // 큰 글씨로 뜨는 문구가 소스에 그대로 있는지부터 본다(문구를 고치면 여기도 같이 고친다)
  const src = fs.readFileSync(path.resolve('src/game.js'), 'utf8');
  const gone = TEACH_LINES.filter((s) => !s.split('88').filter((part) => part.trim().length >= 4).every((part) => src.includes(part)));
  check('큰 글씨 안내 문구가 소스에 있다', gone.length === 0, gone.join(' | '));
  const fit = await page.evaluate(async ([lines, teach]) => {
    const D = window.tunaDock;
    const g = D.game;
    D.start();
    D.freeze(true);
    if (document.fonts) await document.fonts.ready;
    const el = document.getElementById('goal-text');
    const out = [];
    for (const [i, s] of lines.entries()) {
      g.ui.setGoal(s, 23, 23, `w-fit-${i}`);
      out.push({ s, sw: el.scrollWidth, cw: el.clientWidth });
    }
    // 처음 배우는 순간의 안내(튜토리얼, 새 설비의 첫 안내)는 큰 글씨로 뜬다: 그 문구들은 큰 글씨로도 잘리지 않아야 한다
    for (const [i, s] of teach.entries()) {
      g.ui.setGoal(s, 23, 23, `w-teach-${i}`, true);
      out.push({ s: `[큰 글씨] ${s}`, sw: el.scrollWidth, cw: el.clientWidth, font: getComputedStyle(el).fontSize });
    }
    g.ui.setGoal('', 23, 23, 'w-fit-end', false);
    D.freeze(false);
    return out;
  }, [[...H.lines, ...BAND_EXTRA], TEACH_LINES]);
  const big = fit.filter((x) => x.font);
  check('처음 배우는 순간의 안내는 큰 글씨(16px)로 뜬다', big.length === TEACH_LINES.length && big.every((x) => parseFloat(x.font) >= 16), big.map((x) => x.font).join(','));
  const over = fit.filter((x) => x.sw > x.cw + 0.5);
  const tight = fit.reduce((a, x) => (x.sw / x.cw > a.r ? { r: x.sw / x.cw, s: x.s } : a), { r: 0, s: '' });
  check('안내 띠 문구가 320px 화면에서 잘리지 않는다', over.length === 0, over.map((x) => `${x.s} ${x.sw}/${x.cw}`).join(' | ') || `가장 긴 줄 ${Math.round(tight.r * 100)}%: ${tight.s}`);
  // 4~6단계 큰 글씨 안내: 320px 화면에서 잘리지 않는다. 띠 폭을 넘는 긴 안내는 한 단계 작은 글씨(15px)로
  // 들어가고(ui.js fitGoal), 들어가는 안내는 그대로 16px이다(긴 안내 뒤에 와도)
  const L45 = lateTeachLines();
  check('4~6단계 큰 글씨 안내 문구를 찾았다(단계 첫 줄 셋과 접힌 뒤 줄 이상)', L45.length >= 4, L45.join(' | '));
  const fit45 = await page.evaluate(async (lines) => {
    const D = window.tunaDock;
    const g = D.game;
    D.freeze(true);
    if (document.fonts) await document.fonts.ready;
    const el = document.getElementById('goal-text');
    const out = [];
    for (const [i, s] of lines.entries()) {
      g.ui.setGoal(s, 23, 23, `w-late-${i}`, true);
      out.push({ s, sw: el.scrollWidth, cw: el.clientWidth, font: parseFloat(getComputedStyle(el).fontSize) });
    }
    g.ui.setGoal('', 23, 23, 'w-late-end', false);
    D.freeze(false);
    return out;
  }, L45);
  const over45 = fit45.filter((x) => x.sw > x.cw + 0.5);
  check('4~6단계 큰 글씨 첫 안내가 320px 화면에서 잘리지 않는다(긴 안내는 15px, 들어가는 안내는 16px 그대로: U7)', over45.length === 0 && fit45.every((x) => x.font >= 15) && fit45.filter((x) => x.font === 16).length >= fit45.length - 2, over45.map((x) => `${x.s} ${x.sw}/${x.cw} ${x.font}px`).join(' | ') || fit45.map((x) => `${x.font}px ${x.sw}/${x.cw} ${x.s}`).join(' | '));

  // ── 3. 경고 말풍선: 처음엔 글 그대로, 멀리 있으면 몇 초 뒤 느낌표로 접히고(깜빡이지 않게), 다가오면 다시 펼친다
  const warn = await page.evaluate((MID) => {
    const D = window.tunaDock;
    const g = D.game;
    g.tut = 4;
    for (const id of MID) if (!g.unlocked.has(id)) g.unlock(id, false);
    g.ui.headless = true;
    g.simulate(14);
    g.ui.headless = false;
    const K = g.kitchen;
    const gp = K.grill.root.position;
    // 그릴에서 4칸 넘게 떨어진 식당 창구 자리
    const far = K.stands.counterGui;
    D.teleport(far[0], far[1]);
    const dist = Math.hypot(far[0] - gp.x, far[1] - gp.z);
    const seq = [];
    for (let i = 0; i < 64; i++) {
      g.simulate(0.25);
      const el = g.ui.bubbles.get('grill');
      seq.push(el ? (el.classList.contains('mini') ? `m` : 'F') : '-');
    }
    const el0 = g.ui.bubbles.get('grill');
    // 동작 줄이기(검사 화면의 기본값)에서는 모든 스타일 변경이 0.01ms 전환을 타고 다음 프레임에 끝난다:
    // 이 반복은 프레임 없이 돌았으니 전환을 끝낸 뒤에 잰다
    if (el0) for (const a of el0.getAnimations()) a.finish();
    const miniW = el0 ? el0.offsetWidth : -1;
    const text = el0 ? el0.textContent : '';
    // 다가오면 펼친다
    const st = K.stands.grillIn;
    D.teleport(st[0], st[1]);
    g.simulate(0.25);
    const nearCls = (g.ui.bubbles.get('grill') || { className: '' }).className;
    // 다시 멀어지면 바로 접지 않고 몇 초 뒤에 접는다
    D.teleport(far[0], far[1]);
    g.simulate(2);
    const back2 = (g.ui.bubbles.get('grill') || { className: '' }).className;
    g.simulate(3);
    const back5 = (g.ui.bubbles.get('grill') || { className: '' }).className;
    // 글이 바뀌면 새로 뜬 것처럼 펼치고, 잠깐(몇 프레임) 끊겼다 같은 글로 돌아오면 접힌 채 이어 간다
    const ui = g.ui;
    const pos = { x: far[0] + 6, y: 2.5, z: far[1] };
    const step = (html, n) => {
      for (let i = 0; i < n; i++) {
        if (html) ui.bubble('w-test', pos, html, 'warn');
        g.simulate(1 / 30);
      }
      const e = ui.bubbles.get('w-test');
      return e ? (e.classList.contains('mini') ? 'm' : 'F') : '-';
    };
    const t1 = step('더미가 꽉 찼어요', 150);
    const t2 = step(null, 3);
    const t3 = step('더미가 꽉 찼어요', 2);
    const t4 = step('상자가 꽉 찼어요', 1);
    const t5 = step(null, 120);
    const t6 = step('상자가 꽉 찼어요', 1);
    return { dist, seq: seq.join(''), miniW, text, nearCls, back2, back5, synth: [t1, t2, t3, t4, t5, t6].join('') };
  }, MID);
  const first = warn.seq.indexOf('F');
  const firstMini = warn.seq.indexOf('m');
  // simulate(0.25)는 1/30초 8걸음(0.267초)이다
  const STEP = Math.round(0.25 * 30) / 30;
  const flips = (warn.seq.replace(/-/g, '').match(/Fm|mF/g) || []).length;
  check('경고 말풍선은 처음에는 글 그대로 뜬다(재료가 없어요)', first >= 0 && warn.text.includes('재료가 없어요'), `${warn.seq} ${warn.text}`);
  check('멀리 있으면 3~5초 뒤 느낌표로 접히고 그대로 있다(깜빡이지 않음)', firstMini > first && (firstMini - first) * STEP >= 3 && (firstMini - first) * STEP <= 5 && flips === 1 && !warn.seq.slice(firstMini).includes('F'), `${warn.seq} (${((firstMini - first) * STEP).toFixed(2)}초, 거리 ${warn.dist.toFixed(1)})`);
  check('접힌 표시는 아이콘 크기다(30px 이하)', warn.miniW > 0 && warn.miniW <= 30, warn.miniW);
  check('플레이어가 다가오면 다시 펼치고, 멀어지면 몇 초 뒤에 접는다', !/\bmini\b/.test(warn.nearCls) && warn.nearCls.includes('warn') && !/\bmini\b/.test(warn.back2) && /\bmini\b/.test(warn.back5), `${warn.nearCls} → ${warn.back2} → ${warn.back5}`);
  check('글이 바뀌면 펼치고, 잠깐 끊겼다 돌아오면 접힌 채, 오래 끊기면 새로 뜬다', warn.synth === 'm-mF-F', warn.synth);
  // 화면 밖 일의 경고·시계가 있는 급한 주문은 가장자리 안에 붙고 꼬리가 그쪽을 가리킨다(edge-l·r). 급하지 않은 말풍선은 밀려 나간다.
  //     한 가장자리에 붙은 말풍선끼리는 포개지지 않고 그 가장자리를 따라 줄을 선다(거의 같은 자리의 경고 둘)
  // 기다리는 일꾼 머리 위 '…'·'○○ 몫은 남겨요' 말풍선은 없다
  const edge = await page.evaluate(() => {
    const g = window.tunaDock.game;
    const ui = g.ui;
    const p = g.player;
    const out = { vw: innerWidth, workers: g.helpers.length, idle: document.querySelectorAll('#labels .bubble.idle').length + [...ui.bubbles.keys()].filter((k) => k.startsWith('h-')).length };
    for (const [key, dx] of [['L', -40], ['R', 40]]) {
      const pos = { x: p.x + dx, y: 2.5, z: p.z };
      ui.bubble(`x6-warn-${key}`, pos, '초밥이 떨어졌어요', 'warn');
      ui.bubble(`x6-warn2-${key}`, { x: pos.x, y: 2.6, z: pos.z + 0.1 }, '접시가 쌓였어요', 'warn');
      ui.bubble(`x6-now-${key}`, { x: pos.x, y: 4, z: pos.z }, '<b>0/16</b>', 'order now gourmet');
      ui.bubble(`x6-plain-${key}`, { x: pos.x, y: 5.5, z: pos.z }, '<b>0/8</b>', 'order');
      ui.endFrame();
      const r = (k) => {
        const e = ui.bubbles.get(k);
        // 동작 줄이기에서는 자리 바꿈도 0.01ms 전환을 탄다(프레임 없이 잰다): 전환을 끝내고 잰다
        for (const a of e.getAnimations()) a.finish();
        const b = e.getBoundingClientRect();
        return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), cls: e.className };
      };
      out[key] = { warn: r(`x6-warn-${key}`), warn2: r(`x6-warn2-${key}`), now: r(`x6-now-${key}`), plain: r(`x6-plain-${key}`) };
    }
    return out;
  });
  const inside = (b) => b.l >= 0 && b.r <= edge.vw;
  const apart = (s) => [[s.warn, s.warn2], [s.warn, s.now], [s.warn2, s.now]].every(([a, b]) => a.b <= b.t || b.b <= a.t);
  check(
    'X6: 화면 밖 일의 경고와 급한 주문은 화면 가장자리 안에 붙고 그쪽을 가리킨다(edge-l·edge-r), 한 가장자리에서는 포개지지 않고 줄을 서며, 급하지 않은 말풍선은 밀려 나간다',
    inside(edge.L.warn) && inside(edge.R.warn) && inside(edge.L.now) && inside(edge.R.now) && /edge-l/.test(edge.L.warn.cls) && /edge-r/.test(edge.R.warn.cls) && /edge-l/.test(edge.L.now.cls) && /edge-r/.test(edge.R.now.cls) && !inside(edge.L.plain) && !inside(edge.R.plain) && !/edge-/.test(edge.L.plain.cls) &&
      inside(edge.L.warn2) && inside(edge.R.warn2) && /edge-l/.test(edge.L.warn2.cls) && /edge-r/.test(edge.R.warn2.cls) && apart(edge.L) && apart(edge.R),
    JSON.stringify(edge),
  );
  check('X10: 기다리는 일꾼 머리 위에 할 일을 말하지 않는 말풍선(…·○○ 몫은 남겨요)이 뜨지 않는다', edge.workers >= 2 && edge.idle === 0, JSON.stringify({ workers: edge.workers, idle: edge.idle }));
  check('W: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ── 4. 마지막 카드: 판 전체 시간줄(트로피 · 처음부터 끝까지 · 여섯 단계 시간)이 네 화면에서 늘 펼쳐 있고, 카드가 스크롤 없이 들어간다.
  //       시간은 한 꼴(12:34 · 1:02:03)로 쓰고 '끝까지 함께해 줘서 고마워요!'로 맺는다. 한 시간이 넘는 구간도 칸을 넘지 않는다.
  //       3·4단계 카드 단추가 다음 단계를 가리키고, 소문 줄은 들어가면 보인다. 메뉴의 닉네임 안내는 덩어리로 줄을 바꾼다
  for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1280, 720]]) {
    const tag = `${w}×${h}`;
    const cx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const pg = await cx.newPage();
    pg.setDefaultTimeout(240000);
    const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(base + '?nosave&nofx&fixed', { waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await pg.evaluate(async () => {
      if (document.fonts) await document.fonts.ready;
    });
    const shown = await pg.evaluate(showRunCard);
    const tick = () => pg.waitForTimeout(80);
    await tick();
    const look = () =>
      pg.evaluate(() => {
        const el = document.getElementById('finale6');
        for (const a of el.getAnimations({ subtree: true })) a.finish();
        const card = el.querySelector('.card');
        const rec = el.querySelector('.run-rec');
        const vis = (n) => !!n && getComputedStyle(n).display !== 'none' && n.offsetParent !== null;
        const btn = el.querySelector('.finale-actions .ghost').getBoundingClientRect();
        return {
          sh: card.scrollHeight,
          ch: card.clientHeight,
          inView: btn.bottom <= innerHeight + 0.5,
          rec: vis(rec) && vis(rec.querySelector('.run-trophy')) && vis(rec.querySelector('[data-k="runTotal"]')),
          toggle: !!el.querySelector('.run-toggle'),
          total: el.querySelector('[data-k="runTotal"]').textContent,
          cells: [...rec.querySelectorAll('.run-splits li')].map((li) => ({ t: li.querySelector('b').textContent, sw: li.scrollWidth, cw: li.clientWidth, v: vis(li) })),
          dup: ['total', 'prev', 'split', 'parties'].filter((k) => el.querySelector(`[data-k="${k}"]`)),
          best: el.querySelector('[data-k="best"]').textContent,
          feats: el.querySelector('[data-k="feats"]').textContent,
          thanks: (el.querySelector('.run-thanks') || {}).textContent || '',
          rumor: vis(el.querySelector('.rumor')),
          tight: card.classList.contains('tight'),
        };
      });
    const m = await look();
    const clock = /^(\d+:)?\d{1,2}:\d\d$/;
    const fits = (x) => x.sh <= x.ch + 1 && x.inView;
    check(
      `${tag}: 마지막 카드는 판 전체 시간줄(트로피·처음부터 끝까지·여섯 단계)이 늘 펼쳐 있고(접기 단추 없음), 되풀이 칸이 없고, 시간은 한 꼴, '끝까지 함께해 줘서 고마워요!'로 맺고, 스크롤 없이 들어간다(X1)`,
      shown && m.rec && !m.toggle && m.cells.length === 6 && m.cells.every((c) => c.v && clock.test(c.t)) && clock.test(m.total) && m.total === '4:12:47' && m.dup.length === 0 && m.thanks === '끝까지 함께해 줘서 고마워요!' && fits(m) && (m.rumor || m.tight),
      JSON.stringify(m),
    );
    check(`${tag}: 한 시간이 넘는 구간(1:02:03)도 시간줄 칸을 넘지 않는다(U10)`, m.cells.some((c) => c.t.length > 5) && m.cells.every((c) => c.sw <= c.cw + 0.5), JSON.stringify(m.cells));
    // 3·4단계 카드 단추는 다음 단계 문 패드가 뜬 판이면 그 단계를 가리킨다(문을 이미 샀으면 '계속 장사하기'), 소문 줄은 들어가면 보인다
    const nx = await pg.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const out = {};
      for (const k of [3, 4]) {
        for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) document.getElementById(id).hidden = true;
        g.paused = false;
        T.jump(k + 1);
        g.showStageCardFor(k);
        const el = document.getElementById(k === 3 ? 'finale3' : 'finale4');
        for (const an of el.getAnimations({ subtree: true })) an.finish();
        const card = el.querySelector('.card');
        const rumor = el.querySelector('.rumor');
        out[k] = { btn: document.getElementById(`btn-continue${k}`).textContent, rumor: getComputedStyle(rumor).display !== 'none' && !!rumor.textContent, tight: card.classList.contains('tight'), sh: card.scrollHeight, ch: card.clientHeight };
        // 다음 단계 문을 이미 산 판(다시 띄운 카드)은 '계속 장사하기'
        const door = k === 3 ? 'partygate' : 'nationgate';
        if (!g.unlocked.has(door)) g.unlock(door, false);
        g.showStageCardFor(k);
        out[k].after = document.getElementById(`btn-continue${k}`).textContent;
      }
      return out;
    });
    check(
      `${tag}: 3·4단계 카드 단추가 다음 단계를 가리키고('4단계: 참치 파티로'·'5단계: 참치 나라로', 문을 산 판은 '계속 장사하기'), 소문 줄은 카드가 넘치지 않으면 보인다(X3)`,
      nx[3].btn === '4단계: 참치 파티로' && nx[4].btn === '5단계: 참치 나라로' && nx[3].after === '계속 장사하기' && nx[4].after === '계속 장사하기' && [3, 4].every((k) => (nx[k].rumor || nx[k].tight) && nx[k].sh <= nx[k].ch + 1) && (w !== 320 || nx[3].rumor),
      JSON.stringify(nx),
    );
    // 메뉴 닉네임 안내는 '이름이에요 ·'를 한 덩어리로 둔다(줄이 '·'로 시작하지 않게)
    if (w === 390) {
      const glue = await pg.evaluate(() => {
        const T = window.tunaDock;
        for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) document.getElementById(id).hidden = true;
        if (!T.game.started) T.start();
        // 안내 글은 메뉴를 열 때 채운다
        document.getElementById('btn-menu').click();
        const help = document.getElementById('nick-menu-help');
        const out = { text: help.textContent, nobr: [...help.querySelectorAll('.nobr')].map((n) => n.textContent), menu: !document.getElementById('menu').hidden };
        document.getElementById('btn-resume').click();
        return out;
      });
      check(
        'X11: 메뉴 닉네임 안내는 가운뎃점을 앞 낱말에 붙인다(글은 그대로)',
        glue.menu && glue.text === '기록 자랑하기 링크에 들어가는 이름이에요 · 진짜 이름 말고 별명을 써요' && glue.nobr.length === 1 && glue.nobr[0] === '이름이에요 ·',
        JSON.stringify(glue),
      );
    }
    check(`W-4: 페이지 에러 없음(${tag} 카드)`, errs.length === 0, errs.slice(0, 3).join(' | '));
    await cx.close();
  }

  // ── 5. 돈 칩: 폰(430px 이하: 320·360·375·390·393·412·430)은 $1M부터 줄여 쓴다('2.64M': 일곱 자리면 끝자리가 계획 칩 밑에 숨는다.
  //    390~430px은 판 끝 무렵 시계가 한 시간을 넘어 계획 칩이 넓어질 때), 그 아래와 440px부터는 그대로. 폭이 바뀌면(돌려 쥔 폰) 다음 프레임부터 따른다.
  //    시계는 판 끝 무렵처럼 한 시간을 넘게 둔다(가장 넓은 계획 칩)
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(async () => {
      const T = window.tunaDock;
      T.start();
      T.game.tut = 4;
      T.jump(5);
      for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) document.getElementById(id).hidden = true;
      T.game.paused = false;
      T.game.simulate(0.2);
      if (document.fonts) await document.fonts.ready;
    });
    const money = (v, hour = false) =>
      page.evaluate(
        ({ v, hour }) => {
          const g = window.tunaDock.game;
          // 시계: 4단계 끝 기록에 서 있다(5단계 문을 사기 전). 한 시간 넘는 판 끝 무렵이면 1:13:45
          g.stats.time4 = hour ? 4425 : 600;
          g.updateGoal(g.t, 0);
          g.money = v;
          g.ui.shown = v;
          g.ui.setMoney(v, 0);
          // 동작 줄이기에서는 바뀐 크기도 0.01ms 전환을 탄다: 끝내고 잰다
          for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations !== Infinity) a.finish();
          const m = document.getElementById('money').getBoundingClientRect();
          const p = document.getElementById('btn-plan').getBoundingClientRect();
          return { text: document.getElementById('money-num').textContent, clock: document.getElementById('run-clock').textContent, gap: Math.round(p.left - m.right), plan: !document.getElementById('btn-plan').hidden };
        },
        { v, hour },
      );
    const n320 = { m: await money(2643461), k: await money(999999), b: await money(123456789), kh: await money(999999, true) };
    // 폭이 바뀐 것은 다음 그린 프레임에 알려진다(matchMedia change): 느린 소프트웨어 그리기에서는 정해진 시간 대신 그 표시가 바뀔 때까지 기다린다
    const narrowIs = (on) => page.waitForFunction((on) => window.tunaDock.game.ui.narrow === on, on, { timeout: 60000 }).then(() => true, () => false);
    await page.setViewportSize({ width: 375, height: 667 });
    const at375 = await narrowIs(true);
    const n375 = { m: await money(4089834), k: await money(999999), at375 };
    const at = {};
    for (const w of [390, 412, 430, 440]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.waitForFunction((w) => innerWidth === w, w);
      const ok = await narrowIs(w <= 430);
      at[w] = { ok, m7: await money(9999999, true), m8: await money(12345678, true), k: await money(999999, true) };
    }
    check('320px 폰: $1M부터 돈을 줄여 쓰고(2,643,461 → 2.64M) 계획 칩에 닿지 않는다, 그 아래는 그대로(999,999, 판 끝 무렵 시계에도)', n320.m.text === '2.64M' && n320.m.plan && n320.m.gap >= 0 && n320.k.text === '999,999' && n320.k.gap >= 0 && n320.kh.gap >= 0 && n320.b.text === '123M', JSON.stringify(n320));
    check('375px 폰(폭을 바꾸면 따른다): $1M부터 줄여 쓰고(4,089,834 → 4.08M) 계획 칩에 닿지 않는다, 그 아래는 그대로', n375.at375 && n375.m.text === '4.08M' && n375.m.gap >= 0 && n375.k.text === '999,999', JSON.stringify(n375));
    check(
      '390·412·430px 폰: 판 끝 무렵(시계 한 시간 넘음)에도 $1M부터 줄여 써서(9.99M·12.3M) 계획 칩에 닿지 않고 그 아래는 그대로, 440px부터는 일곱·여덟 자리를 다 쓰고도 닿지 않는다(P8)',
      [390, 412, 430].every((w) => at[w].ok && /^1:13:45$/.test(at[w].m7.clock) && at[w].m7.text === '9.99M' && at[w].m8.text === '12.3M' && at[w].k.text === '999,999' && at[w].m7.gap >= 0 && at[w].m8.gap >= 0 && at[w].k.gap >= 0) &&
        at[440].ok && at[440].m7.text === '9,999,999' && at[440].m8.text === '12,345,678' && at[440].m7.gap >= 0 && at[440].m8.gap >= 0,
      JSON.stringify(at),
    );
    check('W-5: 콘솔 에러 없음(돈 칩)', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ── 6. 4~6단계 안내 띠: 왕의 파티·참치 나라의 날·대연회 조건 줄(남은 칸의 모든 묶음)이
  //    320·390px에서 말줄임 없이 들어간다. 수는 그 줄이 실제로 가질 수 있는 가장 긴 꼴. 사건 줄(파티 타임·손님 배·시식회)은 그 단계 갈래 구역이 본다
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const built = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      T.jump(6);
      for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) document.getElementById(id).hidden = true;
      g.paused = false;
      g.simulate(0.2);
      g.ui.headless = false;
      const out = [];
      // 끝 패드 조건 줄: 남은 칸의 모든 묶음(채운 수는 목표 - 1)
      const nv = g.needValue.bind(g);
      for (const id of ['kingparty', 'nationday', 'banquet']) {
        const pad = g.padById.get(id);
        const n = pad.def.needs;
        const keys = Object.keys(n);
        for (let mask = 1; mask < 1 << keys.length; mask++) {
          g.needValue = (k) => (keys.includes(k) ? (mask & (1 << keys.indexOf(k)) ? n[k] - 1 : n[k]) : nv(k));
          g.strip.pad = null;
          out.push({ text: g.needsStrip(pad).text, teach: false });
        }
        g.needValue = nv;
      }
      return { lines: out };
    });
    const lines = built.lines;
    const measure = () =>
      page.evaluate(async (lines) => {
        const D = window.tunaDock;
        const g = D.game;
        D.freeze(true);
        if (document.fonts) await document.fonts.ready;
        const el = document.getElementById('goal-text');
        const out = lines.map((x, i) => {
          g.ui.setGoal(x.text, 88, 98, `w-late-goal-${i}-${innerWidth}`, x.teach);
          return { s: `${x.teach ? '[큰 글씨] ' : ''}${x.text}`, sw: el.scrollWidth, cw: el.clientWidth };
        });
        g.ui.setGoal('', 88, 98, 'w-late-goal-end', false);
        D.freeze(false);
        return out;
      }, lines);
    const r320 = await measure();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const r390 = await measure();
    const cut = (r) => r.filter((x) => x.sw > x.cw + 0.5).map((x) => `${x.s} ${x.sw}/${x.cw}`);
    const tight = r320.reduce((a, x) => (x.sw / x.cw > a.r ? { r: x.sw / x.cw, s: x.s } : a), { r: 0, s: '' });
    check(`4~6단계 끝 조건 줄 ${lines.length}개가 320·390px에서 잘리지 않는다(P5)`, lines.length >= 21 && cut(r320).length === 0 && cut(r390).length === 0, [...cut(r320).map((s) => `320 ${s}`), ...cut(r390).map((s) => `390 ${s}`)].slice(0, 6).join(' | ') || `320 가장 긴 줄 ${Math.round(tight.r * 100)}%: ${tight.s}`);
    check('W-6: 콘솔 에러 없음(4~6단계 안내 띠)', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ── 7. 4~6단계 화면 정리: 대왕 고래가 화면 밖이면 가장자리에 노란 '이쪽!' 핀이 HUD에 걸리지 않고 화면 안에 붙는다.
  //    1~3단계 설비의 경고는 접힌 채 뜨고 가까이 가면 펼친다(1~3단계 판에서는 글 그대로 뜬다). 사건 패드를 산 알림은 '완료!'가 아니다
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const r = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const out = {};
      const warnAt = (dx) => {
        const p = g.player;
        g.ui.bubble('grill', { x: p.x + dx, y: 2, z: p.z, isVector3: true }, '재료가 없어요', 'warn');
        g.ui.endFrame();
        const el = g.ui.bubbles.get('grill');
        return el ? el.classList.contains('mini') : null;
      };
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      g.ui.headless = false;
      out.early = warnAt(8);
      g.ui.used.clear();
      g.ui.endFrame();
      g.ui.headless = true;
      T.jump(5);
      for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) document.getElementById(id).hidden = true;
      g.paused = false;
      g.simulate(1);
      g.ui.headless = false;
      g.player.x = 26;
      g.player.z = -8.6;
      if (g.player.root) g.player.root.position.set(26, g.player.root.position.y, -8.6);
      g.whale.forceStart(false);
      for (let i = 0; i < 40; i++) {
        g.update(1 / 30);
        g.ui.endFrame();
      }
      const pin = document.querySelector('.bubble.goal-edge');
      // 자리는 endFrame이 쓴 값으로 본다(같은 동기 호출 안에서는 getBoundingClientRect가 아직 옛 자리를 줄 때가 있다)
      const box = pin && { left: pin._x - pin._w / 2, right: pin._x + pin._w / 2, top: pin._y - pin._h, bottom: pin._y };
      const hud = ['money', 'status', 'goal', 'todo'].map((id) => document.getElementById(id)).filter((n) => n && !n.hidden).map((n) => n.getBoundingClientRect());
      out.pin = pin ? { edge: / edge-[lrud]/.test(pin.className), vis: pin.style.visibility, inside: box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight, hud: hud.some((h) => box.right > h.left && box.left < h.right && box.bottom > h.top && box.top < h.bottom) } : null;
      out.late = warnAt(8);
      out.near = warnAt(1);
      // 화면 밖(멀리) 접힌 옛 경고는 가장자리에 느낌표를 남기지 않는다
      const P0 = g.player;
      g.ui.bubble('grill-far', { x: P0.x + 80, y: 2, z: P0.z, isVector3: true }, '재료가 없어요', 'warn');
      g.ui.endFrame();
      const far = g.ui.bubbles.get('grill-far');
      out.farOld = far ? { mini: far.classList.contains('mini'), vis: far.style.visibility, ok: far._ok } : null;
      out.toast = [];
      const toast = g.ui.toast.bind(g.ui);
      g.ui.toast = (t, ...rest) => (out.toast.push(t), toast(t, ...rest));
      g.unlock('fleet', true);
      g.ui.toast = toast;
      return out;
    });
    check('W-7: 대왕 고래가 화면 밖이면 가장자리에 노란 핀이 HUD에 걸리지 않고 화면 안에 보인다', !!r.pin && r.pin.edge && r.pin.vis === 'visible' && r.pin.inside && !r.pin.hud, JSON.stringify(r.pin));
    check('W-7: 4~6단계에서 1~3단계 설비 경고는 접힌 채 뜨고 가까이 가면 펼친다(1~3단계 판은 글 그대로)', r.early === false && r.late === true && r.near === false, JSON.stringify(r));
    check('W-7: 4~6단계에서 화면 밖의 접힌 1~3단계 경고는 가장자리 느낌표로도 안 남는다', !!r.farOld && r.farOld.ok === false, JSON.stringify(r.farOld));
    check("W-7: 사건 패드(손님 배)를 산 알림은 '완료!'가 아니다", r.toast[0] === '손님 배를 불렀어요!', JSON.stringify(r.toast));
    check('W-7: 콘솔 에러 없음(4~6단계 화면 정리)', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ── 8. 말풍선이 HUD 밑에 깔리지 않는다(390x844: 5단계 손님 배·고래, 4단계 파티). 4~6단계는 HUD에 걸린 가장자리 말풍선을
  //    그 밑으로 내리고 나머지는 감춘다. 1~3단계는 걸린 동안 감춘다(가장자리 말풍선도 내리지 않는다).
  //    움직임 줄이기(open의 reducedMotion)에서 말풍선에 전환이 걸리지 않는다: 걸리면 새 말풍선이 화면 왼쪽 위(돈 밑)에, 다시 보인 말풍선이 속이 빈 채 그려진다
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    // 게임이 새 화면 크기(390x844)를 받은 뒤에 본다(open은 320x568로 연다: 옛 높이면 아래 끝을 568로 잡는다)
    await page.waitForFunction(() => window.tunaDock.game.width === innerWidth && window.tunaDock.game.height === innerHeight, null, { timeout: 30000 });
    const r = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const ui = g.ui;
      const V = g.camera.position.constructor;
      // 화면 점(sx, sy)에 투영되는 월드 자리
      const at = (sx, sy) => new V((sx / g.width) * 2 - 1, 1 - (sy / g.height) * 2, 0).unproject(g.camera);
      const SPECS = [
        ['w8-money', 40, 30, 'order'],
        ['w8-btn', 350, 25, 'order'],
        ['w8-edge', -40, 30, 'order now'],
        ['w8-edge-r', 440, 60, 'warn'],
        ['w8-low', 120, 852, 'order'],
        ['w8-edge-d', 220, 900, 'order now'],
      ];
      const html = (cls) => (cls === 'warn' ? '재료가 없어요' : '<svg viewBox="0 0 10 10" width="20" height="20"><circle cx="5" cy="5" r="4"/></svg><b>3</b>');
      const frame = (specs) => {
        for (const [k, sx, sy, cls] of specs) ui.bubble(k, at(sx, sy), html(cls), cls);
        ui.hudAt = 0;
        ui.endFrame();
      };
      const hudBoxes = () => ui.hudNodes.filter((n) => n && !n.hidden).map((n) => n.getBoundingClientRect()).filter((b) => b.width > 0 && b.height > 0);
      const look = () => {
        const hud = hudBoxes();
        const out = {};
        for (const [k] of SPECS) {
          const el = ui.bubbles.get(k);
          if (!el) continue;
          const b = el.getBoundingClientRect();
          const below = el._cls.includes('below');
          const top = below ? el._y + 6 : el._y - el._h;
          out[k] = {
            vis: el.style.visibility,
            edge: el._edge,
            y: Math.round(el._y),
            hud: hud.some((h) => b.right > h.left && b.left < h.right && b.bottom > h.top && b.top < h.bottom),
            inside: b.left >= -0.5 && b.right <= innerWidth + 0.5 && b.top >= -0.5 && b.bottom <= innerHeight + 0.5,
            // 그려진 자리가 endFrame이 쓴 자리와 같다(전환 첫 프레임의 옛 자리·왼쪽 위가 아니다)
            placed: Math.abs(b.left - (el._x - el._w / 2)) < 1.5 && Math.abs(b.top - top) < 1.5,
            anim: el.getAnimations({ subtree: true }).length,
          };
        }
        return out;
      };
      const prep = (n) => {
        ui.headless = true;
        T.start();
        g.tut = 4;
        if (n > 1) T.jump(n);
        for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) document.getElementById(id).hidden = true;
        g.paused = false;
        g.simulate(1);
        ui.headless = false;
        // 딱지 줄(4~6단계 statusLate)과 HUD는 화면이 있는 update가 쓴다
        for (let i = 0; i < 3; i++) {
          g.update(1 / 30);
          ui.endFrame();
        }
        for (const el of ui.bubbles.values()) el.remove();
        ui.bubbles.clear();
        ui.used.clear();
        for (let i = 0; i < 3; i++) frame(SPECS);
      };
      const res = {};
      prep(1);
      res.early = look();
      res.earlyLate = !!ui.statusLate;
      prep(5);
      res.late = look();
      res.lateLate = !!ui.statusLate;
      // 감춘 말풍선을 다시 보이게 해도 속(아이콘·숫자)이 같이 보인다
      frame([['w8-back', 40, 30, 'order']]);
      getComputedStyle(ui.bubbles.get('w8-back')).visibility;
      frame([['w8-back', 200, 500, 'order']]);
      const back = ui.bubbles.get('w8-back');
      res.back = { vis: getComputedStyle(back).visibility, kids: [...back.querySelectorAll('*')].map((n) => getComputedStyle(n).visibility) };
      return res;
    });
    const e = r.early;
    const l = r.late;
    const vis = Object.entries(l).filter(([, b]) => b.vis === 'visible');
    check('W-8: 1~3단계는 HUD에 걸린 말풍선을 예전처럼 감춘다(가장자리 말풍선도 내리지 않는다)', !r.earlyLate && e['w8-money']?.vis === 'hidden' && e['w8-btn']?.vis === 'hidden' && e['w8-edge']?.edge === 'edge-l' && e['w8-edge'].vis === 'hidden' && e['w8-edge'].hud, JSON.stringify(e));
    check('W-8: 4~6단계에서 보이는 말풍선은 HUD 밑에 깔리지 않고 화면 안에 다 들어온다(아래 끝 포함)', r.lateLate && vis.length >= 4 && vis.every(([, b]) => !b.hud && b.inside), JSON.stringify(l));
    check('W-8: 4~6단계에서 HUD에 걸린 가장자리 말풍선은 HUD 밑으로 내려와 보이고, 걸린 보통 말풍선은 감춘다', l['w8-edge']?.edge === 'edge-l' && l['w8-edge'].vis === 'visible' && l['w8-money']?.vis === 'hidden' && l['w8-btn']?.vis === 'hidden', JSON.stringify({ edge: l['w8-edge'], money: l['w8-money'], btn: l['w8-btn'] }));
    check('W-8: 움직임 줄이기에서도 말풍선은 전환 없이 endFrame이 쓴 자리에 그려진다(왼쪽 위 0,0에 남지 않는다)', [...Object.values(e), ...Object.values(l)].every((b) => b.placed && b.anim === 0), JSON.stringify(Object.fromEntries(Object.entries(l).map(([k, b]) => [k, [b.placed, b.anim]]))));
    check('W-8: 다시 보인 말풍선은 속(아이콘·숫자)도 바로 보인다(빈 풍선이 아니다)', r.back.vis === 'visible' && r.back.kids.length > 0 && r.back.kids.every((v) => v === 'visible'), JSON.stringify(r.back));
    check('W-8: 콘솔 에러 없음(말풍선과 HUD)', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
}
