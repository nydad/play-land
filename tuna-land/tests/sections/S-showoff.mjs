// 보이는 성장: 산 순간 연출이 좋아진 그 설비에서 나는지, 오래 남는 모양(속도 띠·요리 금테·
// 왕주먹밥·진주 줄·등급 표식·승진 옷)이 불러온 판에서 그대로인지, 동작 줄이기에서 부풂 없이 글과 고리만 남는지
export const title = 'S. 보이는 성장';

export default async function ({ open, check, browser, base }) {
  // ── S1. 산 순간: 좋아진 물건 자리에서(패드 자리가 아니라) ──
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const r = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      T.start();
      g.tut = 4;
      T.jump(2);
      g.simulate(0.5);
      const band = () => g.upgradeLook.bandLook().map((b) => `${b.kind}${b.tier}${b.color}`).sort().join(',');
      const out = { band0: band() };
      const near = (pts, objs) => objs.every((o) => pts.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < 0.05));
      const posOf = (o) => {
        const v = o.getWorldPosition(o.position.clone());
        return { x: v.x, z: v.z };
      };
      // 쌍집게: 로봇팔마다
      g.unlock('twin', true);
      let L = g.showoff.last;
      out.twin = { id: L.id, cat: L.cat, n: L.n, arms: g.arms.length, at: near(L.pts, g.arms.map((a) => posOf(a.root))), text: L.text };
      out.band1 = band();
      // 양념 꼬치: 꼬치 화로마다
      g.unlock('market', false);
      g.unlock('sauce', true);
      L = g.showoff.last;
      const troughs = g.tables.filter((t) => t && t.trough).map((t) => posOf(t.trough.root));
      out.sauce = { id: L.id, cat: L.cat, n: L.n, troughs: troughs.length, at: near(L.pts, troughs), padFar: L.pts.every(([x, z]) => Math.hypot(x - 0.9, z - 4.3) > 0.5) };
      // 캠프 조 승진: 그 일꾼들(일꾼 1·2호, 주방 보조)
      g.unlock('prep', false);
      g.unlock('promo1', true);
      L = g.showoff.last;
      const crew = ['worker1', 'worker2', 'prep'].map((l) => g.crew.get(l)).filter(Boolean);
      out.promo = { id: L.id, cat: L.cat, n: L.n, crew: crew.length, at: near(L.pts, crew.map((h) => posOf(h.root))), outfits: crew.every((h) => !!h.promo) };
      // 강화 패드: 별 줄(설비) 자리에서, 값 변화 한 줄
      const mp = g.mastery.byId.gui;
      const crest = mp.track.crest;
      g.mastery.levelUp(mp);
      L = g.showoff.last;
      out.lv = { id: L.id, at: L.pts.some(([x, z]) => Math.hypot(x - crest[0], z - crest[2]) < 0.05), text: L.text, dish: g.showoff.looks().dish.gui };
      for (let i = 0; i < 2; i++) g.mastery.levelUp(mp);
      out.lv3 = { text: g.showoff.last.text, dish: g.showoff.looks().dish.gui };
      // 동작 줄이기(이 창은 reduce): 연출 고리는 퍼지지 않고, 레이저는 부풀지 않는다
      const s0 = g.lines.map((l) => l.laser.root.scale.x);
      g.unlock('plasma', true);
      const ring = g.ripples.items.some((it) => it.m.visible && it.grow === false);
      g.simulate(0.25);
      const s1 = g.lines.map((l) => l.laser.root.scale.x);
      out.calm = { reduce: g.reduceMotion, ring, still: s1.every((v, i) => v === s0[i]), float: !!document.querySelector('.float.up'), text: g.showoff.last.text };
      out.band2 = band();
      return out;
    });
    check('S1: 1단계를 다 지으면 레이저는 띠 2단(주황), 로봇팔·그물은 1단(노랑)', /^arm1#ffd23a/.test(r.band0) && r.band0.includes('laser2#ff8a1c') && r.band0.includes('net1#ffd23a') && !r.band0.includes('laser1'), r.band0);
    check('S1: 쌍집게를 사면 연출이 로봇팔마다(그 자리) 나고 글이 배율을 말한다', r.twin.id === 'twin' && r.twin.cat === 'speed' && r.twin.n === r.twin.arms && r.twin.at && /로봇팔 ×\d/.test(r.twin.text), JSON.stringify(r.twin));
    check('S1: 쌍집게 뒤 로봇팔 띠가 2단(주황)으로 오른다', r.band1.includes('arm2#ff8a1c') && !r.band1.includes('arm1'), r.band1);
    check('S1: 양념 꼬치 연출은 꼬치 화로마다(패드 자리가 아니다)', r.sauce.id === 'sauce' && r.sauce.cat === 'value' && r.sauce.n === r.sauce.troughs && r.sauce.troughs === 2 && r.sauce.at && r.sauce.padFar, JSON.stringify(r.sauce));
    check('S1: 캠프 조 승진 연출은 그 일꾼마다, 옷이 입혀진다', r.promo.id === 'promo1' && r.promo.cat === 'promo' && r.promo.n === r.promo.crew && r.promo.crew === 3 && r.promo.at && r.promo.outfits, JSON.stringify(r.promo));
    check('S1: 강화 Lv.1 연출은 설비(별 줄) 자리에서 값 변화와 함께, 요리 모양이 바뀐다', r.lv.id === 'mastery-gui' && r.lv.at && /구이 \$[\d,]+ → \$[\d,]+/.test(r.lv.text) && r.lv.dish.includes('up'), JSON.stringify(r.lv));
    check('S1: 강화 Lv.3이면 금테(글과 요리 모양)', r.lv3.text.includes('금테') && r.lv3.dish.includes('rim') && !r.lv3.dish.includes('leaf'), JSON.stringify(r.lv3));
    check('S1: 동작 줄이기면 고리는 퍼지지 않고 설비는 부풀지 않으며 글은 뜬다', r.calm.reduce === true && r.calm.ring && r.calm.still && r.calm.float && /썰기 ×/.test(r.calm.text), JSON.stringify(r.calm));
    check('S1: 플라즈마 뒤 레이저 띠가 3단(진홍)', r.band2.includes('laser3#ff4a5a') && !r.band2.includes('laser2'), r.band2);
    check('S1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ── S2. 동작 줄이기가 아니면 제자리 업그레이드는 한 번 부풀었다가 정확히 제 크기로 돌아온다 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(240000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '?nosave&nofx&fixed', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock, null, { timeout: 240000 });
    const r = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      T.start();
      g.tut = 4;
      T.jump(2);
      g.simulate(0.5);
      const root = g.lines[0].laser.root;
      const s0 = root.scale.x;
      g.unlock('market', false);
      g.unlock('plasma', true);
      g.simulate(0.25);
      const mid = root.scale.x;
      g.simulate(0.6);
      return { reduce: g.reduceMotion, s0, mid, end: root.scale.x, spin: g.lines[0].laser.spinUp };
    });
    check('S2: 레이저가 0.5초 동안 한 번 부풀고 제 크기로 돌아온다(고리는 잠깐 더 빨리 돈다)', r.reduce === false && r.mid > r.s0 * 1.02 && r.end === r.s0 && r.spin >= 0, JSON.stringify(r));
    check('S2: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ── S3. 불러오기: 오래 남는 모양(띠·요리·썰매·등급·승진·별 줄·4~6단계 모듈 모양)이 같은 판에서 셈한 대로 다시 선다 ──
  {
    const first = await open('?nosave&nofx&fixed');
    const snap = await first.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      T.jump(5);
      // 5단계 몇 개와 강화 문턱(구이 Lv.5, 초밥 Lv.3, 모둠 Lv.5, 고래 Lv.3: 4~6단계 줄의 겉모양은 그 단계 모듈 setMasteryLv·looks)
      for (const id of ['nationgate', 'fleet', 'whalecook', 'whalecart']) g.unlock(id, false);
      // 고래 감개는 공용 표(SHOW)의 칸: 감개 자리에서 밧줄·고기 배율을 말한다. 나라 모듈 해금(망루)은 모듈 showoff가 준다
      g.unlock('whalewinch', true);
      const winch = g.showoff.last;
      g.unlock('whalewatch', true);
      const watch = g.showoff.last;
      const shows = { winch: { id: winch.id, cat: winch.cat, n: winch.n, text: winch.text }, watch: { id: watch.id, cat: watch.cat, text: watch.text } };
      const up = (id, n) => {
        const p = g.mastery.byId[id];
        while (p.level < n) g.mastery.levelUp(p);
      };
      up('gui', 5);
      up('sushi', 3);
      up('moduum', 5);
      up('whale', 3);
      g.simulate(1);
      return { shows, looks: g.showoff.looks(), save: JSON.parse(JSON.stringify(g.serialize())) };
    });
    await first.ctx.close();
    const second = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(snap.save)} } } };`);
    await second.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    const back = await second.page.evaluate(() => {
      const g = window.tunaDock.game;
      g.simulate(1);
      return g.showoff.looks();
    });
    const a = JSON.stringify(snap.looks);
    const b = JSON.stringify(back);
    check('S3: 고래 감개 연출은 감개 자리에서 밧줄·고기 배율을, 고래 망루는 나라 모듈 연출로', snap.shows.winch.id === 'whalewinch' && snap.shows.winch.cat === 'speed' && snap.shows.winch.n === 1 && /밧줄 \d → \d개/.test(snap.shows.winch.text) && /고래고기 ×/.test(snap.shows.winch.text) && snap.shows.watch.id === 'whalewatch' && snap.shows.watch.cat === 'speed' && /고래 \d+~\d+초마다/.test(snap.shows.watch.text), JSON.stringify(snap.shows));
    check('S3: 저장 전 모양에 띠·요리 문턱·모둠·고래 별 줄이 다 들었다', snap.looks.dish.gui.includes('leaf') && snap.looks.dish.sushi.includes('rim') && /laser3/.test(snap.looks.bands) && snap.looks.crests.moduum === 5 && snap.looks.crests.whale === 3, a);
    check('S3: 불러온 판의 모양 지문이 저장 전과 같다', a === b, `${a}\n    → ${b}`);
    check('S3: 콘솔 에러 없음', first.errors.length === 0 && second.errors.length === 0, [...first.errors, ...second.errors].slice(0, 3).join(' | '));
    await second.ctx.close();
  }
}
