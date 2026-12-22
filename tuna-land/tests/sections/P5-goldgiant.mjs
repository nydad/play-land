// 황금 대왕 참치(src/harpoon.js gaim, src/giant.js gold): 대왕 참치에게도 겨눔 고리가 닫힌다. 모두 완벽이면 공중에서 황금이 되고
// 스테이크가 모두 황금이다. 누르지 않아도 예전처럼 잡힌다(시간이 모자라면 겨누지 않고 바로 던진다). 봇·머리 없는 판·?nofun은 겨누지 않는다.
// 한 구역만: OFFLINE=1 ONLY=P5 node tests/regress.mjs
import { ECON } from '../../src/config.js';

export const title = 'P5. 황금 대왕 참치';

const G = ECON.giant;

// 로봇팔까지 산 판을 세우고 다른 사건은 미룬다. __hunt(던질 때마다 겹치기 몇 초 전에 누르나(음수는 던진 뒤, null은 안 누름), 맴도는 남은 초) → 본 것
const SETUP = `(() => {
  const T = window.tunaDock;
  const g = T.game;
  T.start();
  g.ui.headless = true;
  g.tut = 4;
  g.unlock('armA', false);
  g.simulate(1);
  g.ui.headless = false;
  const golds = (d) => JSON.stringify([d.heaps, d.backlog]).split('1').length - 1;
  const count = () => g.lines.reduce((a, l) => a + l.laser.heap.items.filter((m) => m.userData.gold).length + l.backlog.filter(Boolean).length, 0);
  window.__hunt = (taps, left = 25) => {
    const H = g.harpoon;
    const N = g.giant;
    // 대왕 참치가 다 올 때까지 발판 밖에서 기다린다(작은 참치를 던지던 손이 끝나게)
    T.teleport(H.pos.x, H.pos.z + 4);
    N.gated = false;
    N.state = 'off';
    N.t = 0;
    for (let i = 0; i < 600 && N.state !== 'on'; i++) g.update(1 / 60);
    const out = { states: [], texts: [], gold: false, mesh: false, caught: g.stats.giants };
    const float = g.ui.floatText;
    g.ui.floatText = function (pos, html, ...a) {
      out.texts.push(html.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''));
      return float.call(this, pos, html, ...a);
    };
    const spill = N.spill;
    N.spill = (at) => {
      const n = count();
      spill.call(N, at);
      out.golden = count() - n;
    };
    T.teleport(H.pos.x, H.pos.z);
    N.t = left;
    let done = false;
    let t = 0;
    for (; t < 40 && N.state !== 'off'; t += 1 / 60) {
      const k = g.unlocked.has('harpoon2') ? ${ECON.harpoon2.speed} : 1;
      const to = H.state === 'gaim' ? (0.9 - H.t) / k : H.state === 'gthrow' ? -H.t / k : null;
      const at = taps[N.hits];
      if (to !== null && at != null && !done && to <= at + 1 / 120) {
        done = true;
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
      }
      if (H.state === 'gpull') done = false;
      g.update(1 / 60);
      if (out.states[out.states.length - 1] !== H.state && /^g/.test(H.state)) out.states.push(H.state);
      if (N.state === 'haul') out.gold = N.gold;
      if (N.state === 'haul' && N.mesh.userData.gold) out.mesh = true;
      // 공중에서 저장하면 더 적히는 황금(그 몫을 뺀 저장과 견준다)
      if (N.state === 'haul' && out.saved === undefined) {
        const a = golds(g.serialize());
        N.state = 'off';
        out.saved = a - golds(g.serialize());
        N.state = 'haul';
      }
    }
    g.ui.floatText = float;
    out.after = { gold: N.gold, nails: N.nails };
    out.caught = g.stats.giants - out.caught;
    delete N.spill;
    out.sec = +t.toFixed(2);
    return out;
  };
})()`;

export default async function ({ open, check }) {
  const start = async (query) => {
    const o = await open(query, 'const raf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (fn) => (n++ === 0 ? raf(fn) : 0);');
    await o.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await o.page.evaluate(SETUP);
    return o;
  };
  const eighth = Math.ceil(G.steaks / G.goldEvery);
  const { ctx, page, errors } = await start('?nosave&nofx&fixed');
  const hunt = (taps, left) => page.evaluate(([t, s]) => window.__hunt(t, s ?? undefined), [taps, left]);
  const J = JSON.stringify;

  const all = await hunt([0.05, 0.05, 0.05]);
  check('P5 셋 다 완벽: 점이 하나씩 차고 공중에서 황금이 된다', all.gold && all.mesh && all.texts.join('/') === `완벽! ●○○/완벽! ●●○/완벽! ●●●/황금 대왕 참치! 스테이크 ${G.steaks}장`, J(all));
  check(`P5 셋 다 완벽: 스테이크 ${G.steaks}장이 모두 황금이고, 공중에서 저장해도 황금이다`, all.golden === G.steaks && all.saved === G.steaks, J(all));
  check('P5 셋 다 완벽: 끝나면 다음 대왕 참치는 보통이다', !all.after.gold && all.after.nails === 0, J(all.after));

  const none = await hunt([null, null, null]);
  check(`P5 누르지 않아도 잡힌다: 고리가 세 번 닫히고 저절로 던져 맞힌다(황금 ${eighth}장 그대로)`, none.caught === 1 && !none.gold && !none.mesh && none.golden === eighth && none.saved === eighth && none.states.filter((s) => s === 'gaim').length === G.hits && none.sec < 9 && none.texts.includes('1/3') && none.texts.includes(`대왕 참치! 스테이크 ${G.steaks}장`), J(none));

  const early = await hunt([0.6, 0.05, 0.05]);
  check('P5 이른 톡: 바로 던져 맞히고 황금은 없다. 그 뒤 완벽은 점 없이 완벽만', early.caught === 1 && !early.gold && early.golden === eighth && early.texts.filter((x) => x === '완벽!').length === 2 && !early.texts.some((x) => /●/.test(x)), J(early));

  const late = await hunt([-0.08, 0.18, -0.08]);
  check('P5 던진 직후의 톡도 받아 준다', late.gold && late.golden === G.steaks, J(late));

  const short = await hunt([null, null, null], 2.3);
  check('P5 돌아갈 때가 다 됐으면 겨누지 않고 바로 던진다: 예전처럼 잡힌다', short.caught === 1 && !short.states.includes('gaim'), J(short));

  // 좁은 화면(320)에서도 글이 화면 안에 든다(떠오르며 1.15배까지 커진다)
  const wide = await page.evaluate(() => {
    const g = window.tunaDock.game;
    g.updateCamera(0, true);
    const at = g.player.root.position.clone();
    for (const x of ['완벽! ●●○', '<div style="text-align:center">황금 대왕 참치!<br>스테이크 24장</div>']) g.ui.floatText(at, x, 'money tip big', true);
    return [...document.querySelectorAll('.float')].slice(-2).map((el) => el.offsetWidth);
  });
  check('P5 글이 좁은 화면에 든다', Array.isArray(wide) && wide.length === 2 && wide.every((w) => w > 0 && w * 1.15 <= 320), J(wide));

  // 강철 작살: 두 번이면 끝난다
  const steel = await page.evaluate(() => {
    window.tunaDock.game.unlocked.add('harpoon2');
    return window.__hunt([0.05, 0.05]);
  });
  check('P5 강철 작살: 두 번 다 완벽이면 황금', steel.gold && steel.golden === G.steaks && steel.texts.includes('완벽! ●○') && steel.texts.includes('완벽! ●●'), J(steel));

  // 셋에 둘을 맞혀 두고 강철 작살을 산다(두 번이면 끝난다): 다음 완벽에 오류 없이 황금으로 끝난다
  const mid = await page.evaluate(() => {
    const g = window.tunaDock.game;
    g.unlocked.delete('harpoon2');
    const N = g.giant;
    const hit = N.hit;
    N.hit = function (...a) {
      hit.apply(this, a);
      if (this.hits === 2) g.unlocked.add('harpoon2');
    };
    try {
      return window.__hunt([0.05, 0.05, 0.05]);
    } finally {
      delete N.hit;
    }
  });
  check('P5 맞히는 도중 강철 작살을 사도 황금으로 끝난다', mid.caught === 1 && mid.gold && mid.golden === G.steaks, J(mid));

  // 머리 없는 판과 봇은 겨누지 않는다
  const quiet = await page.evaluate(() => {
    const g = window.tunaDock.game;
    g.unlocked.delete('harpoon2');
    g.ui.headless = true;
    const a = window.__hunt([0.05, 0.05, 0.05]);
    g.ui.headless = false;
    window.tunaDock.bot(true, 'full');
    const b = window.__hunt([0.05, 0.05, 0.05]);
    window.tunaDock.bot(false);
    return [a, b];
  });
  check('P5 머리 없는 판·봇은 겨누지 않고 예전 박자로 잡는다', quiet.every((r) => r.caught === 1 && !r.gold && !r.states.includes('gaim')), J(quiet));
  check('P5: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  const off = await start('?nosave&nofx&fixed&nofun');
  const plain = await off.page.evaluate(() => window.__hunt([0.05, 0.05, 0.05]));
  check('P5 ?nofun: 겨누지 않는다', plain.caught === 1 && !plain.gold && plain.golden === eighth && !plain.states.includes('gaim'), J(plain));
  check('P5: 콘솔 에러 없음(?nofun)', off.errors.length === 0, off.errors.slice(0, 3).join(' | '));
  await off.ctx.close();
}
