import { STAGES } from '../../src/config.js';

export const title = 'N. 완성 카드 화면 맞춤';

// 1단계 해금을 다 사고 축제를 연다(t초에)
const FEST = (t) => `(() => {
  const g = window.tunaDock.game;
  g.tut = 4;
  for (const u of g.pads.map((p) => p.def.id)) {
    if (u === 'festival') break;
    g.unlock(u, false);
  }
  g.stats.time = ${t};
  g.unlock('festival', true);
})()`;
export default async function ({ open, check }) {
  const boot = async (query) => {
    const o = await open(query);
    await o.page.setViewportSize({ width: 1280, height: 720 });
    await o.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    return o;
  };
  {
    const { ctx, page, errors } = await boot('?nofx&fixed');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    await ev(() => {
      window.tunaDock.game.ui.headless = true;
      window.tunaDock.start();
    });
    await ev(FEST(600));
    await page.waitForSelector('#finale:not([hidden])', { timeout: 60000 });
    const fest = await ev(async () => {
      if (document.fonts) await document.fonts.ready;
      const sec = document.getElementById('finale');
      const c = sec.querySelector('.card');
      for (const a of c.getAnimations()) a.finish();
      const r = c.getBoundingClientRect();
      const last = document.getElementById('btn-retry').getBoundingClientRect();
      const share = sec.querySelector('.finale-actions .share-btn')?.getBoundingClientRect();
      return { over: c.scrollHeight - c.clientHeight, inView: r.top >= 0 && r.bottom <= innerHeight + 0.5, lastIn: last.bottom <= r.bottom + 0.5, shareIn: !!share && share.height > 0 && share.top >= r.top && share.bottom <= r.bottom + 0.5 };
    });
    check('N5: 1280×720에서 축제 카드는 기록 자랑하기와 새 캠프로 기록 도전 단추까지 스크롤 없이 들어간다', fest.over <= 1 && fest.inView && fest.lastIn && fest.shareIn, JSON.stringify(fest));
    check('N5: 콘솔 에러 없음(노트북 축제 카드)', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();

    // 단계마다의 카드 × 네 화면에서 긴 통계와 최고 기록 줄이 있는 경우까지 잰다
    const sizes = [[1280, 720], [844, 390], [390, 844], [320, 568]];
    const o = await boot('?nosave&nofx&fixed');
    await o.page.evaluate(async (N) => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      T.jump(N);
      const s = g.stats;
      Object.assign(s, { festTime: 3723, giants: 12, gold: 342, whales: 6, friends: 3, revenue: 15097120, caught: 12345, sold: 9876, dishes: 1234, jeongol: 567, gourmets: 89, orders: 12, sushi: 1234, shows: 12, tourists: 345, otoro: 1234, royals: 9, bluefin: 123 });
      s.expoTime = s.festTime + 1500;
      s.coroTime = s.expoTime + 4245;
      s.landTime = s.coroTime + 3599;
      s.time = s.landTime;
      if (document.fonts) await document.fonts.ready;
    }, STAGES.length);
    const BESTS = { 'tuna-camp-best-v5': { time: 4523, fest: 3723, at: 1, prev: 4600 }, 'tuna-camp-best3-v1': { time: 8768, expo: 4523, split: 4245, prev: 9000, at: 1 }, 'tuna-camp-best4-v3': { time: 12367, prevEnd: 8768, split: 3599, prev: 12400, at: 1 } };
    const fits = {};
    for (const [w, h] of sizes) {
      await o.page.setViewportSize({ width: w, height: h });
      await o.page.waitForTimeout(300);
      fits[`${w}x${h}`] = await o.page.evaluate(
        async ([bests, ids]) => {
          const g = window.tunaDock.game;
          const finish = () => {
            for (const a of document.getAnimations()) {
              try {
                if (a.effect && a.effect.getTiming().iterations !== Infinity) a.finish();
              } catch {
                /* 끝낼 수 없는 것 */
              }
            }
          };
          const measure = (el) => {
            finish();
            const c = el.querySelector('.card');
            const r = c.getBoundingClientRect();
            const share = el.querySelector('.finale-actions .share-btn')?.getBoundingClientRect();
            return {
              over: c.scrollHeight - c.clientHeight,
              inView: r.top >= 0 && r.bottom <= innerHeight + 0.5,
              shareIn: !!share && share.height > 0 && share.top >= r.top && share.bottom <= r.bottom + 0.5,
            };
          };
          const out = [];
          for (const best of [false, true]) {
            for (const [k, v] of Object.entries(bests)) {
              if (best) localStorage.setItem(k, JSON.stringify(v));
              else localStorage.removeItem(k);
            }
            for (let n = 1; n <= ids.length; n++) {
              const el = document.getElementById(ids[n - 1]);
              if (n <= 3) g.showStageCardFor(n);
              else g.showStageCard(n);
              await new Promise((r) => setTimeout(r, 0));
              const practice = measure(el);
              let fair = null;
              if (n === 1) {
                // 기록이 남는 판의 안내도 게임처럼 덩어리로 줄을 바꾼다
                const note = el.querySelector('[data-k="note"]');
                const nb = (t) => Object.assign(document.createElement('span'), { className: 'nobr', textContent: t });
                note.replaceChildren(nb('시계는 계속 가요 ·'), ' 다음 기록은 ', nb('2단계 참치 박람회예요'));
                window.dispatchEvent(new Event('resize'));
                fair = measure(el);
              }
              const bestLine = el.querySelector('[data-k="best"]').textContent;
              el.hidden = true;
              g.paused = false;
              out.push({ n, best, bestLine, practice, fair });
            }
          }
          return out;
        },
        [BESTS, STAGES.map((s) => s.card)],
      );
    }
    const fitsCard = (m) => m.over <= 1 && m.inView && m.shareIn;
    const bad = Object.entries(fits).flatMap(([k, cards]) =>
      cards.filter(({ best, bestLine, practice, fair }) => !!bestLine !== best || !fitsCard(practice) || (fair && !fitsCard(fair)))
        .map((card) => `${k} 카드${card.n}${card.best ? '(기록 줄)' : ''} ${JSON.stringify(card)}`),
    );
    check('N5: 완성 카드 넷이 1280×720·844×390·390×844·320×568에서 최고 기록 줄이 있든 없든 기록 자랑하기 단추까지 스크롤 없이 들어간다', bad.length === 0 && Object.keys(fits).length === 4 && Object.values(fits).every((v) => v.length === STAGES.length * 2), bad.join(' | '));
    check('N5: 콘솔 에러 없음(카드 넷 × 네 화면)', o.errors.length === 0, o.errors.slice(0, 3).join(' | '));
    await o.ctx.close();
  }
}
