// The hub card's picture, card.webp (1120 × 560): the game itself at the moment of a big blast, with its name.
//   node build.mjs && node tools/card.mjs [seed=4]        needs the hub's packages (npm ci in hub/)
import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { launch } from '../../hub/scripts/browser.mjs';
const at = p => fileURLToPath(new URL('../' + p, import.meta.url)), seed = +(process.argv[2] || 4);
const b = await launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1120, height: 1900 } });
await p.goto('file://' + at('dist/index.html')); await p.waitForTimeout(1500);
await p.evaluate(seed => {
  __jc.begin('play', 'any', 0, seed); const S = __jc.sim, s = S.state; document.getElementById('hud').hidden = true; for (const id of ['clump', 'count', 'say', 'hint', 'flash']) document.getElementById(id).style.display = 'none';
  // stop the page's own clock and turn it by hand: pack a crowd against a dam, light it, and hold the frame while it burns
  window.requestAnimationFrame = () => 0; const tick = () => { S.step(); for (const e of S.drain()) __jc.scene.onEvent(e); __jc.scene.draw(1, 1 / 30, {}); }, most = () => { let n = 0; for (const c of s.chains.values()) n = Math.max(n, c.n); return n; };
  S.buildWall([[0.2, 9], [9.8, 9]]); for (let k = 0; k < 330; k++) S.spawn('yeok', 1.2 + (k * 0.618 % 1) * 7.8, 5.6 + (k * 0.383 % 1) * 3); for (let k = 0; k < 24; k++) S.step(); S.drain(); S.throwBomb(6.4, 7.7); s.ammo = 3; for (let k = 0; k < 90 && most() < 40; k++) tick();
}, seed);
await p.evaluate(() => { const y = __jc.scene.toScreen(5, 7.4)[1], d = document.createElement('div'); d.id = 'name'; d.innerHTML = '우르르 <b>쾅</b>'; d.style.cssText = `position:absolute;left:52px;top:${y - 270}px;font:168px/1 JB;color:#fff;white-space:nowrap;text-shadow:0 0 26px #000,0 0 12px #000,0 6px 16px #000`; d.firstElementChild.style.cssText = 'font-weight:400;font-size:290px;line-height:.75;color:#ff9142'; document.body.append(d); window.cardTop = Math.round(y - 285); });
const png = await p.screenshot({ clip: { x: 0, y: await p.evaluate(() => window.cardTop), width: 1120, height: 560 } });
const webp = await p.evaluate(async data => { const i = new Image(); i.src = data; await i.decode(); const c = document.createElement('canvas'); c.width = 1120; c.height = 560; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', 0.86); }, 'data:image/png;base64,' + png.toString('base64'));
writeFileSync(at('card.webp'), Buffer.from(webp.split(',')[1], 'base64')); await b.close(); console.log('card.webp');
