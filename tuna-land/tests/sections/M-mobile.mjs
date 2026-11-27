// M. 모바일: 세로 화면 카메라, 화면 거리 토글, 터치 조이스틱(쉬는 자리·반응 곡선·놓기·두 번째 손가락·제스처 막기).
// 터치를 흉내 내는 390×844 화면에서 진짜 터치 이벤트(CDP Input.dispatchTouchEvent)를 페이지에 넣어 본다(내부 상태를 직접 바꾸지 않는다).
export const title = 'M. 모바일 카메라·조이스틱';

const DEG = 180 / Math.PI;
// 지금(이 작업 전) 가로 화면 카메라의 값: 시야각 32°, 방향 −20°, 기울기 45°, 세로 최소 12.6, 앞당김 0.9
const LANDSCAPE = { fov: 32, yaw: -20, pitch: 45, minHeight: 12.6, lead: 0.9 };

// 페이지 안에서 재는 도구: 화면 점을 땅(DECK_Y 0.5)에 내려 찍어 보이는 땅 폭을 잰다
const LAB = `
window.__m = {
  Y: 0.5,
  ground(cam, sx, sy) {
    const g = tunaDock.game;
    const p = cam.position.clone().set((sx / g.width) * 2 - 1, -(sy / g.height) * 2 + 1, 0.5).unproject(cam);
    const d = p.sub(cam.position).normalize();
    return cam.position.clone().addScaledVector(d, (this.Y - cam.position.y) / d.y);
  },
  proj(cam, x, y, z) {
    const g = tunaDock.game;
    const v = cam.position.clone().set(x, y, z).project(cam);
    return { x: (v.x * 0.5 + 0.5) * g.width, y: (-v.y * 0.5 + 0.5) * g.height };
  },
  rowWidth(cam, sy) {
    const g = tunaDock.game;
    const a = this.ground(cam, 0, sy), b = this.ground(cam, g.width, sy);
    return Math.hypot(a.x - b.x, a.z - b.z);
  },
  // cam이 target을 볼 때: 거리, 기울기(도), 플레이어 발 줄의 보이는 땅 폭, 플레이어 발·몸 높이(화면 비율)
  view(cam = tunaDock.game.camera, target = tunaDock.game.camTarget) {
    const g = tunaDock.game, p = g.player;
    cam.updateMatrixWorld();
    const feet = this.proj(cam, p.x, this.Y, p.z);
    const body = this.proj(cam, p.x, this.Y + 0.7, p.z);
    const dist = cam.position.distanceTo(target);
    return { dist, pitch: Math.asin((cam.position.y - target.y) / dist) * ${DEG}, width: this.rowWidth(cam, feet.y), feetY: feet.y / g.height, bodyY: body.y / g.height };
  },
  // 이 작업 전 가로 카메라를 지금 상수로 다시 세운 것(비교 기준)
  landscapeCam(L) {
    const g = tunaDock.game, p = g.player;
    const c = g.camera.clone();
    const yaw = L.yaw / ${DEG}, pitch = L.pitch / ${DEG};
    const tanH = Math.tan(L.fov / 2 / ${DEG});
    const dist = L.minHeight / (2 * tanH);
    const tx = p.x - Math.sin(yaw) * L.lead, tz = p.z - Math.cos(yaw) * L.lead;
    c.position.set(tx + Math.sin(yaw) * Math.cos(pitch) * dist, this.Y + Math.sin(pitch) * dist, tz + Math.cos(yaw) * Math.cos(pitch) * dist);
    c.lookAt(tx, this.Y, tz);
    c.updateMatrixWorld();
    return { cam: c, target: c.position.clone().set(tx, this.Y, tz) };
  },
  // 캐릭터를 뺀 그림과의 차이로 화면 속 키(px)를 잰다(그림자는 잠깐 끈다)
  charPx() {
    const g = tunaDock.game, gl = g.renderer.getContext();
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    const pb = g.people.batches.player, cs = pb.mesh.castShadow;
    const read = () => { g.render(0); const b = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
    pb.mesh.castShadow = false;
    const a = read();
    g.player.avatar.visible = false;
    const b = read();
    g.player.avatar.visible = true;
    pb.mesh.castShadow = cs;
    let y0 = 1e9, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    return y1 < 0 ? 0 : ((y1 - y0 + 1) * g.width) / W;
  },
  joy() {
    const j = document.getElementById('joy');
    const base = j.querySelector('.joy-base').getBoundingClientRect();
    const home = document.getElementById('joy-home').getBoundingClientRect();
    const tip = j.querySelector('.joy-tip');
    return {
      hidden: j.hidden || getComputedStyle(j).display === 'none',
      rest: j.classList.contains('rest'),
      x: base.left + base.width / 2, y: base.top + base.height / 2, d: base.width,
      homeX: home.left, homeY: home.top,
      baseOpacity: parseFloat(getComputedStyle(j.querySelector('.joy-base')).opacity),
      tip: getComputedStyle(tip).display !== 'none' ? tip.textContent : '',
      radius: tunaDock.game.input.radius,
    };
  },
  state() {
    const g = tunaDock.game;
    const t = g.input.touch;
    const iv = g.input.get();
    return { t: g.stats.time, x: g.player.x, z: g.player.z, touch: t ? { ox: t.ox, oy: t.oy, x: t.x, y: t.y } : null, mag: Math.hypot(iv.x, iv.y) };
  },
};`;

export default async function ({ check, base, browser }) {
  // ───── 터치 폰(세로 390×844) ─────
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(240000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const boot = async () => {
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(LAB);
  };
  await page.goto(`${base}?nosave&nofx&fixed`, { waitUntil: 'domcontentloaded' });
  await boot();
  const ev = (fn, a) => page.evaluate(fn, a);
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const st = () => ev(() => window.__m.state());
  // 게임 시간으로 기다린다(CPU로 그리는 화면은 프레임이 느려서 벽시계로는 게임이 얼마나 돌았는지 모른다)
  const waitGame = async (sec) => {
    const t0 = await ev(() => window.tunaDock.game.stats.time);
    await page.waitForFunction((t) => window.tunaDock.game.stats.time >= t, t0 + sec, { polling: 'raf', timeout: 120000 });
  };
  const speedOver = async (sec) => {
    const a = await st();
    await waitGame(sec);
    const b = await st();
    const dt = b.t - a.t;
    return { v: Math.hypot(b.x - a.x, b.z - a.z) / dt, dx: (b.x - a.x) / (Math.hypot(b.x - a.x, b.z - a.z) || 1), dz: (b.z - a.z) / (Math.hypot(b.x - a.x, b.z - a.z) || 1), a, b };
  };
  // 끌기 검사는 출발점에서 한다: 화면 왼쪽(서남서)으로 4칸 넘게 걸리는 것이 없다
  const START = [0.4, 0.1];
  const home = () => ev((p) => window.tunaDock.teleport(p[0], p[1]), START);
  // 화면 왼쪽으로 끌면 가야 하는 땅 방향(카메라 오른쪽의 반대)
  const left = await ev(() => ({ x: -window.tunaDock.game.camRight.x, z: -window.tunaDock.game.camRight.z }));
  const drag = async (x0, y0, dx, dy, id = 1, steps = 4) => {
    await touch('touchStart', [[x0, y0, id]]);
    for (let i = 1; i <= steps; i++) await touch('touchMove', [[x0 + (dx * i) / steps, y0 + (dy * i) / steps, id]]);
  };

  const pre = await ev(() => window.__m.joy());
  check('M: 시작 화면에서는 조이스틱이 보이지 않는다', pre.hidden, JSON.stringify(pre));

  await ev(() => {
    const T = window.tunaDock;
    T.start();
    T.game.tut = 4;
    T.teleport(0.3, -2.6);
  });
  await page.waitForTimeout(700);

  // ── 카메라(세로) ──
  const cam = await ev(() => ({ ...window.__m.view(), char: window.__m.charPx(), near: window.tunaDock.game.camNear }));
  check('M: 세로 390×844에서 플레이어 줄의 보이는 땅 폭이 9 이상', cam.width >= 9, `폭 ${cam.width.toFixed(2)} · 거리 ${cam.dist.toFixed(2)} · ${cam.pitch.toFixed(1)}°`);
  check('M: 세로 화면에서 캐릭터 키가 38px 이상', cam.char >= 38, `${cam.char.toFixed(0)}px`);
  check('M: 세로 화면에서 플레이어가 화면 45~55% 높이에 선다(위 HUD와 아래 조이스틱 사이)', cam.bodyY >= 0.45 && cam.bodyY <= 0.55, `몸 ${(cam.bodyY * 100).toFixed(1)}% · 발 ${(cam.feetY * 100).toFixed(1)}%`);
  check('M: 세로 화면은 지금보다 높이서 본다(기울기 > 45°)', cam.pitch > 46, `${cam.pitch.toFixed(1)}°`);

  // ── 쉬는 조이스틱 ──
  const rest = await ev(() => window.__m.joy());
  const R = Math.round(Math.min(76, Math.max(52, 390 * 0.15)));
  check(
    'M: 터치 화면에는 쉬는 조이스틱이 아래 가운데에 흐리게 떠 있고 "끌어서 이동"이 붙어 있다',
    !rest.hidden && rest.rest && Math.abs(rest.x - 195) < 2 && rest.y > 844 - 2 * R - 60 && rest.y < 844 - R && rest.baseOpacity < 0.6 && rest.tip === '끌어서 이동',
    JSON.stringify(rest),
  );
  check('M: 조이스틱 반지름은 짧은 변의 15%(52~76px)', rest.radius === R && Math.abs(rest.d - (2 * R + 6)) < 1.5, `${rest.radius}px, 고리 ${rest.d}px`);

  // ── 40px 끌기: 그 방향으로 거의 최고 속도 ──
  // 기준 속도는 같은 자리에서 키보드(최고 속도)로 잰다
  await home();
  await page.keyboard.down('KeyA');
  await waitGame(0.2);
  const key = await speedOver(0.25);
  await page.keyboard.up('KeyA');
  await waitGame(0.3);
  await home();
  await drag(195, 470, -40, 0);
  // 포인터 이동은 다음 프레임에 맞춰 전달된다: 마지막 이동까지 받은 뒤의 세기를 본다
  await waitGame(0.2);
  const held = await st();
  const run = await speedOver(0.25);
  const dirOk = run.dx * left.x + run.dz * left.z;
  check('M: 40px 끌면 끈 방향으로 최고 속도의 90% 이상으로 달린다', run.v >= 0.9 * key.v && dirOk > 0.97 && held.mag >= 0.9, `끌기 ${run.v.toFixed(2)} / 키보드 ${key.v.toFixed(2)} · 방향 ${dirOk.toFixed(3)} · 세기 ${held.mag.toFixed(2)}`);
  const active = await ev(() => window.__m.joy());
  check('M: 누르는 동안 조이스틱이 손가락 밑에 또렷이 오고 안내는 사라진다', !active.rest && Math.abs(active.x - 195) < 2 && Math.abs(active.y - 470) < 2 && active.baseOpacity > 0.9 && active.tip === '', JSON.stringify(active));

  // ── 놓기: 0.3초 안에 서고 조이스틱은 제자리로 ──
  await touch('touchEnd', []);
  const rel = await st();
  await waitGame(0.3);
  const after = await speedOver(0.1);
  await page.waitForTimeout(700);
  const back = await ev(() => window.__m.joy());
  check('M: 손을 떼면 0.3초 안에 선다', rel.touch === null && after.v < 0.1, `떼고 0.3초 뒤 속도 ${after.v.toFixed(3)}`);
  check('M: 손을 떼면 조이스틱이 쉬는 자리로 돌아간다', back.rest && Math.abs(back.x - back.homeX) < 2 && Math.abs(back.y - back.homeY) < 2, JSON.stringify(back));

  // ── 8px 끌기: 움직이지 않는다 ──
  await home();
  await drag(200, 500, 8, 0, 1, 2);
  const tiny0 = await st();
  await waitGame(0.4);
  const tiny1 = await st();
  await touch('touchEnd', []);
  check('M: 8px 끌기로는 움직이지 않는다', tiny0.mag === 0 && Math.hypot(tiny1.x - tiny0.x, tiny1.z - tiny0.z) < 0.01, `세기 ${tiny0.mag} · 이동 ${Math.hypot(tiny1.x - tiny0.x, tiny1.z - tiny0.z).toFixed(4)}`);

  // ── 두 번째 손가락은 빼앗지도 끊지도 못한다 ──
  await home();
  await drag(195, 450, -40, 0, 1);
  await touch('touchStart', [[155, 450, 1], [300, 300, 2]]);
  for (let i = 1; i <= 3; i++) await touch('touchMove', [[155, 450, 1], [300, 300 - 30 * i, 2]]);
  const two = await st();
  const twoRun = await speedOver(0.2);
  const twoJoy = await ev(() => window.__m.joy());
  // 두 번째 손가락만 뗀다(CDP는 touchEnd에 점을 받지 않는다: 빠진 점이 떼어진다)
  await touch('touchMove', [[155, 450, 1]]);
  const oneLeft = await st();
  await touch('touchEnd', []);
  check(
    'M: 두 번째 손가락은 조이스틱을 빼앗지도 끊지도 못한다',
    two.touch && Math.abs(two.touch.ox - 195) < 1 && Math.abs(two.touch.x - 155) < 1 && twoRun.dx * left.x + twoRun.dz * left.z > 0.97 && Math.abs(twoJoy.x - 195) < 2 && Math.abs(twoJoy.y - 450) < 2 && oneLeft.touch !== null,
    JSON.stringify({ two: two.touch, dir: (twoRun.dx * left.x + twoRun.dz * left.z).toFixed(3), joy: [twoJoy.x, twoJoy.y], afterSecondUp: oneLeft.touch }),
  );

  // ── 메뉴 버튼에서 시작한 터치는 조종하지 않는다 ──
  await waitGame(0.3);
  await home();
  const mb = await ev(() => {
    const r = document.getElementById('btn-menu').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  const m0 = await st();
  await drag(mb.x, mb.y, -60, 140, 1, 5);
  const m1 = await st();
  const mJoy = await ev(() => window.__m.joy());
  await touch('touchEnd', []);
  await page.waitForTimeout(300);
  check('M: 메뉴 버튼에서 시작한 터치는 조종하지 않는다', m1.touch === null && m1.mag === 0 && mJoy.rest && Math.hypot(m1.x - m0.x, m1.z - m0.z) < 0.01, JSON.stringify({ touch: m1.touch, mag: m1.mag, moved: Math.hypot(m1.x - m0.x, m1.z - m0.z) }));
  if (await ev(() => !document.getElementById('menu').hidden)) await ev(() => document.getElementById('btn-resume').click());

  // ── 메뉴의 화면 거리 토글(진짜 탭) ──
  const far = await ev(() => window.__m.view().dist);
  await page.touchscreen.tap(mb.x, mb.y);
  await page.waitForFunction(() => !document.getElementById('menu').hidden);
  const nearBtn = await ev(() => {
    const b = document.getElementById('btn-view-near');
    // 메뉴 카드가 튀어나오는 움직임(0.85배에서 시작)을 끝낸 뒤의 자리와 크기
    for (const a of document.querySelector('#menu .card').getAnimations()) a.finish();
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height };
  });
  await page.touchscreen.tap(nearBtn.x, nearBtn.y);
  const pressed = await ev(() => ({ near: document.getElementById('btn-view-near').getAttribute('aria-pressed'), far: document.getElementById('btn-view-far').getAttribute('aria-pressed'), stored: localStorage.getItem('tuna-camp-view'), camNear: window.tunaDock.game.camNear }));
  const resume = await ev(() => {
    const r = document.getElementById('btn-resume').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.touchscreen.tap(resume.x, resume.y);
  await page.waitForFunction((f) => Math.abs(window.__m.view().dist / (f * 0.8) - 1) < 0.005, far, { polling: 'raf', timeout: 60000 }).catch(() => {});
  const nearDist = await ev(() => window.__m.view().dist);
  check('M: 메뉴의 "가까이"는 카메라 거리를 0.8배로 줄이고 기억한다', pressed.near === 'true' && pressed.far === 'false' && pressed.stored === 'near' && pressed.camNear && Math.abs(nearDist / (far * 0.8) - 1) < 0.01 && nearBtn.h >= 44, JSON.stringify({ ...pressed, far: far.toFixed(2), near: nearDist.toFixed(2), btnH: nearBtn.h }));
  await page.waitForTimeout(200);

  // ── 탭을 숨기면 끌던 입력이 풀린다 ──
  const flip = (hidden) =>
    ev((h) => {
      Object.defineProperty(document, 'hidden', { value: h, configurable: true });
      Object.defineProperty(document, 'visibilityState', { value: h ? 'hidden' : 'visible', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await home();
  await drag(195, 470, -40, 0);
  const hid0 = await st();
  await flip(true);
  await touch('touchMove', [[150, 470, 1]]);
  const hid1 = await st();
  await flip(false);
  await waitGame(0.3);
  const hid2 = await speedOver(0.1);
  await touch('touchEnd', []);
  const hidJoy = await ev(() => window.__m.joy());
  check('M: 끄는 도중 탭을 숨기면 입력이 풀리고 다시 와도 저절로 걷지 않는다', hid0.touch !== null && hid1.touch === null && hid1.mag === 0 && hid2.v < 0.1 && hidJoy.rest, JSON.stringify({ before: !!hid0.touch, after: hid1.touch, v: hid2.v.toFixed(3) }));

  // ── 터치 취소(pointercancel)도 깨끗이 푼다 ──
  await drag(195, 470, -40, 0);
  const can0 = await st();
  await touch('touchCancel', []);
  const can1 = await st();
  check('M: 터치가 취소되면 입력이 풀린다', can0.touch !== null && can1.touch === null && can1.mag === 0, JSON.stringify({ before: !!can0.touch, after: can1.touch }));

  // ── 화면을 돌리면 풀리고, 가로에서는 쉬는 조이스틱이 왼쪽 아래로 간다 ──
  await drag(195, 470, -40, 0);
  const rot0 = await st();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(500);
  const rot1 = await st();
  const land = await ev(() => window.__m.joy());
  await touch('touchEnd', []);
  const RL = Math.round(Math.min(76, Math.max(52, 390 * 0.15)));
  check('M: 끄는 도중 화면을 돌리면 입력이 풀린다', rot0.touch !== null && rot1.touch === null && rot1.mag === 0, JSON.stringify({ before: !!rot0.touch, after: rot1.touch }));
  check('M: 가로 화면에서는 쉬는 조이스틱이 왼쪽 아래에 있다', land.rest && !land.hidden && land.x < 844 * 0.25 && land.y > 390 - 2 * RL - 50 && Math.abs(land.x - land.homeX) < 2, JSON.stringify(land));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);

  // ── 놀이 화면의 브라우저 제스처 막기 ──
  const guard = await ev(() => {
    const c = document.getElementById('game');
    const cs = getComputedStyle(c);
    const ctxEv = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    const notPrevented = c.dispatchEvent(ctxEv);
    return {
      touchAction: cs.touchAction,
      userSelect: cs.userSelect || cs.webkitUserSelect,
      overscroll: getComputedStyle(document.body).overscrollBehaviorY,
      contextMenuBlocked: !notPrevented,
      viewport: document.querySelector('meta[name="viewport"]').content,
    };
  });
  check(
    'M: 놀이 화면은 스크롤·확대·선택·길게 누르기 메뉴·당겨서 새로고침을 막는다',
    guard.touchAction === 'none' && guard.userSelect === 'none' && guard.overscroll === 'none' && guard.contextMenuBlocked && /user-scalable=no/.test(guard.viewport),
    JSON.stringify(guard),
  );

  // ── 화면 거리는 다시 열어도 기억하고, 엉뚱한 값이면 멀리 ──
  await page.reload({ waitUntil: 'domcontentloaded' });
  await boot();
  const kept = await ev(() => ({ camNear: window.tunaDock.game.camNear, zoom: window.tunaDock.game.camZoom, near: document.getElementById('btn-view-near').getAttribute('aria-pressed') }));
  await ev(() => localStorage.setItem('tuna-camp-view', '{"toString":null}'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await boot();
  const junk = await ev(() => ({ camNear: window.tunaDock.game.camNear, zoom: window.tunaDock.game.camZoom, far: document.getElementById('btn-view-far').getAttribute('aria-pressed') }));
  check('M: 화면 거리는 다시 열어도 기억하고, 알 수 없는 값이면 멀리로 연다', kept.camNear === true && Math.abs(kept.zoom - 0.8) < 1e-9 && kept.near === 'true' && junk.camNear === false && junk.zoom === 1 && junk.far === 'true', JSON.stringify({ kept, junk }));
  check('M: 터치 화면 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ───── 마우스만 있는 PC(1280×720) ─────
  const dctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const dpage = await dctx.newPage();
  dpage.setDefaultTimeout(240000);
  const derr = [];
  dpage.on('pageerror', (e) => derr.push(e.message));
  dpage.on('console', (m) => {
    if (m.type() === 'error') derr.push(m.text());
  });
  await dpage.goto(`${base}?nosave&nofx&fixed`, { waitUntil: 'domcontentloaded' });
  await dpage.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
  await dpage.evaluate(LAB);
  await dpage.evaluate(() => {
    const T = window.tunaDock;
    T.start();
    T.game.tut = 4;
    T.teleport(0.3, -2.6);
  });
  await dpage.waitForTimeout(700);
  const desk = await dpage.evaluate((L) => {
    const m = window.__m;
    const now = m.view();
    const L0 = m.landscapeCam(L);
    const was = m.view(L0.cam, L0.target);
    return { now, was, joy: m.joy() };
  }, LANDSCAPE);
  check('M: 마우스만 있는 PC에는 쉬는 조이스틱이 없다', desk.joy.hidden, JSON.stringify(desk.joy));
  const within = (a, b) => Math.abs(a / b - 1) <= 0.01;
  check(
    'M: 가로 1280×720 카메라는 그대로다(거리·기울기·보이는 폭 ±1%)',
    within(desk.now.dist, desk.was.dist) && within(desk.now.pitch, desk.was.pitch) && within(desk.now.width, desk.was.width),
    `거리 ${desk.now.dist.toFixed(3)}/${desk.was.dist.toFixed(3)} · 기울기 ${desk.now.pitch.toFixed(2)}/${desk.was.pitch.toFixed(2)} · 폭 ${desk.now.width.toFixed(3)}/${desk.was.width.toFixed(3)}`,
  );
  // 마우스로 끌면 그 자리에 조이스틱이 생기고, 놓으면 사라진다
  await dpage.mouse.move(640, 400);
  await dpage.mouse.down();
  await dpage.mouse.move(580, 400, { steps: 3 }); // 큰 화면은 반지름 76px: 60px면 최고 속도
  const md = await dpage.evaluate(() => ({ joy: window.__m.joy(), mag: window.__m.state().mag }));
  await dpage.mouse.up();
  const mu = await dpage.evaluate(() => window.__m.joy());
  check('M: PC 마우스 끌기는 예전처럼 누른 자리에 조이스틱이 생기고 놓으면 사라진다', !md.joy.hidden && Math.abs(md.joy.x - 640) < 2 && md.mag >= 0.9 && mu.hidden, JSON.stringify({ down: md, up: mu.hidden }));
  check('M: PC 콘솔 에러 없음', derr.length === 0, derr.slice(0, 3).join(' | '));
  await dctx.close();
}
