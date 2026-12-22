import { STAGES } from '../../src/config.js';
import { NAME_MAX } from '../../src/nick.js';

export const title = 'R. 기록 링크';

const QUERY = '?nofx&fixed';
const PRACTICE = '?nosave&nofx&fixed';
const NOTE = '보낸 사람 기기에서 잰 기록이에요';
const NAME_OK = 'tuna-camp-name-ok-v1';

function stubClipboard() {
  Object.defineProperty(navigator, 'share', { value: undefined });
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async (text) => { window.__copied = text; } },
  });
}

const hashOf = (payload) => '#r=' + Buffer.from(JSON.stringify({ v: 2, n: '', t: [600], r: 0, c: 0, f: 0, ...payload })).toString('base64url');
const ready = (page) => page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled);
const started = (page) => page.evaluate(() => window.tunaDock.game.started);

async function showCard(page, n) {
  const stages = STAGES.slice(0, n).map((s) => s.timeStat);
  await page.evaluate((timeStats) => {
    const dock = window.tunaDock;
    const g = dock.game;
    g.ui.headless = true;
    dock.start();
    g.tut = 4;
    timeStats.forEach((key, i) => { g.stats[key] = (i + 1) * 601; });
    g.stats.time = g.stats[timeStats.at(-1)];
    g.stats.revenue = 1234567;
    g.stats.caught = 42;
    g.showStageCardFor(timeStats.length);
  }, stages);
  const card = page.locator('#' + STAGES[n - 1].card);
  await card.waitFor({ state: 'visible' });
  return card;
}

async function copyShare(page, card) {
  const button = card.locator('.share-btn');
  await page.evaluate(() => { window.__copied = ''; });
  await button.click({ timeout: 60000 });
  const copied = await page.evaluate(() => window.__copied);
  const [text, url, ...rest] = copied.split('\n');
  const match = url?.match(/(#r=([A-Za-z0-9_-]+))$/);
  if (!text || !match || rest.length) throw new Error('복사한 문구와 주소: ' + JSON.stringify(copied));
  const payload = JSON.parse(Buffer.from(match[2], 'base64url').toString('utf8'));
  return { text, url, hash: match[1], payload, message: await button.textContent() };
}

async function readShared(page) {
  return {
    visible: await page.locator('#shared').isVisible(),
    kicker: await page.locator('#shared-kicker').textContent(),
    title: await page.locator('#shared-title').textContent(),
    rows: await page.locator('#shared-stats dt').allTextContents(),
    note: await page.locator('#shared-note').textContent(),
  };
}

async function reopen(page, hash) {
  await page.evaluate((hash) => { location.hash = hash; }, hash);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready(page);
}

export default async function ({ open, check, base, browser }) {
  const consoleCheck = (errors) => check('R: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
  const links = new Map();
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
    const small = viewport.width === 320;
    const sender = small ? await open(PRACTICE, stubClipboard) : {
      ctx: await browser.newContext({ viewport, reducedMotion: 'reduce' }),
      errors: [],
    };
    const { ctx, errors } = sender;
    try {
      const page = sender.page || await ctx.newPage();
      if (!small) {
        page.setDefaultTimeout(240000);
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => {
          if (m.type() === 'error' && !/AudioContext encountered an error from the audio device/.test(m.text())) errors.push(m.text());
        });
        await page.addInitScript(stubClipboard);
        await page.goto(base + PRACTICE, { waitUntil: 'domcontentloaded' });
      }
      await ready(page);
      await page.evaluate(async () => { await document.fonts.ready; });
      const prefix = await page.evaluate(() => location.origin + location.pathname);
      for (const { n, fest } of STAGES) {
        const label = 'R: ' + viewport.width + '×' + viewport.height + '에서 ' + n + '단계 카드 단추와 복사한 링크';
        const card = await showCard(page, n);
        let blocked;
        try {
          blocked = await card.locator('.finale-actions button').evaluateAll((buttons) => buttons
            .filter((button) => {
              const r = button.getBoundingClientRect();
              const inside = r.width > 0 && r.height > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
              return !inside || !button.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
            })
            .map((button) => button.textContent));
          const copy = await copyShare(page, card);
          const { payload } = copy;
          const textPattern = new RegExp('^(.+의 )?참치랜드 기록 · ' + n + '단계 ' + fest + ' \\S+ · 매출 \\$[\\d,]+$');
          const record = payload.v === 2 && payload.n === '' && payload.f === 0 && payload.r === 1234567 && payload.c === 42
            && Array.isArray(payload.t) && payload.t.length === n && payload.t.every((t, i) => t === (i + 1) * 601);
          const validUrl = copy.url === prefix + copy.hash;
          if (record && validUrl && !links.has(n)) links.set(n, copy.hash);
          const ok = blocked.length === 0 && textPattern.test(copy.text) && validUrl && record && copy.message === '링크를 복사했어요!';
          check(label, ok, ok ? '' : JSON.stringify({ blocked, ...copy }));
        } catch (e) {
          check(label, false, JSON.stringify({ blocked, error: e.message.split('\n')[0] }));
        } finally {
          await card.evaluate((el) => { el.hidden = true; });
        }
      }
    } finally {
      consoleCheck(errors);
      await ctx.close();
    }
  }

  const third = links.get(3);
  const thirdHash = third || hashOf({ t: [601, 1202, 1803] });
  const { ctx, page, errors } = await open(QUERY + thirdHash);
  try {
    await ready(page);
    const practice = await readShared(page);
    const focusBefore = await page.evaluate(() => document.activeElement.id);
    const bodyFocused = await page.evaluate(() => {
      document.activeElement.blur();
      return document.activeElement === document.body;
    });
    await page.keyboard.press('Enter');
    const enterStarted = await started(page);
    await page.keyboard.press('Space');
    const spaceStarted = await started(page);
    const stayedOpen = await page.locator('#shared').isVisible();
    await page.keyboard.press('Escape');
    const escape = await page.evaluate(() => ({ hash: location.hash, focus: document.activeElement.id }));
    check('R: 받은 카드에서 Enter와 Space는 게임을 시작하지 않고 Esc는 카드를 닫는다',
      focusBefore === 'btn-shared-play' && bodyFocused && enterStarted === false && spaceStarted === false && stayedOpen
      && await page.locator('#shared').isHidden() && escape.hash === '' && escape.focus === 'btn-start',
      JSON.stringify({ focusBefore, bodyFocused, enterStarted, spaceStarted, stayedOpen, escape }));

    await reopen(page, thirdHash);
    const pathname = await page.evaluate(() => location.pathname);
    await page.locator('#btn-shared-play').click({ timeout: 60000 });
    const play = await page.evaluate(() => ({ hash: location.hash, pathname: location.pathname, focus: document.activeElement.id }));
    const closed = await page.locator('#shared').isHidden();
    const startedBeforeClick = await started(page);
    if (closed) await page.locator('#btn-start').click();
    check('R: 나도 해 보기를 누르면 주소와 포커스가 돌아오고 게임을 시작할 수 있다',
      closed && play.hash === '' && play.pathname === pathname && play.focus === 'btn-start' && startedBeforeClick === false
      && await started(page) === true, JSON.stringify({ closed, startedBeforeClick, ...play }));

    await reopen(page, hashOf({ f: 1 }));
    const fair = await readShared(page);
    await reopen(page, links.get(STAGES.length) || hashOf({ t: STAGES.map((s) => s.n * 600) }));
    const full = await readShared(page);
    const fest = STAGES[2].fest;
    const stageRows = STAGES.slice(0, 3).map((s) => s.n + '단계 ' + s.fest);
    const received = !!third && practice.visible && practice.kicker === '3단계 ' + fest + '까지 간 기록'
      && practice.title === '친구의 참치랜드 기록' && practice.rows.includes('처음부터 ' + fest + '까지')
      && stageRows.every((row) => practice.rows.includes(row)) && practice.rows.includes('총 매출')
      && practice.note.startsWith('연습 판 기록이에요 · ') && fair.visible && fair.note === NOTE
      && full.visible && full.kicker === '네 단계를 다 끝낸 기록' && full.rows.includes('처음부터 끝까지')
      && full.rows.includes(STAGES.at(-1).n + '단계 ' + STAGES.at(-1).fest);
    check('R: 받은 카드에 단계와 매출, 연습 판 안내와 완주 문구가 나온다', received,
      received ? '' : JSON.stringify({ third, practice, fair, full }));

    // 여섯 단계이던 때(4.1.0까지, v 1) 나눈 링크도 열리고, 그때의 단계 이름으로 보인다
    await reopen(page, hashOf({ v: 1, t: [600, 1200, 1800, 2400, 3000, 3600] }));
    const old6 = await readShared(page);
    await reopen(page, hashOf({ v: 1, t: [600, 1200, 1800, 2400] }));
    const old4 = await readShared(page);
    check('R: 여섯 단계이던 때의 링크(v 1)도 그때 단계 이름으로 열린다', old6.visible && old6.kicker === '여섯 단계를 다 끝낸 기록' && old6.rows.includes('6단계 대연회') && old6.rows.includes('4단계 왕의 파티')
      && old4.visible && old4.kicker === '4단계 왕의 파티까지 간 기록' && !old4.rows.includes('처음부터 끝까지'), JSON.stringify({ old6, old4 }));

    const broken = [
      ['잘못된 base64', '#r=abcdefghijklm'],
      ['JSON 아님', '#r=' + Buffer.from('not a JSON value').toString('base64url')],
      ['다른 버전', hashOf({ v: 3 })],
      ['이름뿐인 버전', hashOf({ v: 'constructor' })],
      ['빈 시간 목록', hashOf({ t: [] })],
      ['다섯 단계', hashOf({ t: [1, 2, 3, 4, 5] })],
      ['옛 링크의 일곱 단계', hashOf({ v: 1, t: [1, 2, 3, 4, 5, 6, 7] })],
      ['거꾸로 된 시간', hashOf({ t: [600, 500] })],
      ['0초', hashOf({ t: [0] })],
      ['음수 시간', hashOf({ t: [-1] })],
      ['소수 시간', hashOf({ t: [1.5] })],
      ['100시간 초과', hashOf({ t: [360001] })],
    ];
    const bad = [];
    for (const [label, hash] of broken) {
      const before = errors.length;
      await reopen(page, hash);
      const hidden = await page.locator('#shared').isHidden();
      if (hidden) await page.locator('#btn-start').click();
      if (!hidden || await started(page) !== true || errors.length !== before) bad.push(label);
    }
    check('R: 깨진 링크는 카드를 띄우지 않고 게임을 시작할 수 있다', bad.length === 0, bad.join(' | '));

    await reopen(page, hashOf({ n: '길\u0000동\u202E\u200B' + '가'.repeat(100) }));
    const clean = await readShared(page);
    const suffix = '의 참치랜드 기록';
    // 잘리지 않는 태그로 글자와 실제 요소를 구분한다.
    const tag = '<img src=x>';
    await reopen(page, hashOf({ n: tag }));
    const literal = await readShared(page);
    const images = await page.locator('#shared img').count();
    check('R: 받은 닉네임에서 숨은 글자를 빼고 태그는 글자로 보여 준다',
      clean.visible && clean.title.startsWith('길 동') && clean.title.endsWith(suffix) && clean.title.length <= NAME_MAX + suffix.length
      && !/[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}]/u.test(clean.title)
      && literal.visible && literal.title === tag + suffix && images === 0,
      JSON.stringify({ clean: clean.title, literal: literal.title, images }));

    const name = '참치친구';
    const named = await open(QUERY, stubClipboard);
    let namedCopy;
    try {
      await ready(named.page);
      await named.page.locator('#btn-start').click();
      await named.page.locator('#btn-menu').click();
      await named.page.locator('#nick-menu-name').fill(name);
      await named.page.locator('#btn-nick-save').click();
      await named.page.locator('#btn-resume').click();
      namedCopy = await copyShare(named.page, await showCard(named.page, 1));
    } finally {
      consoleCheck(named.errors);
      await named.ctx.close();
    }
    await reopen(page, namedCopy.hash);
    const namedTitle = await page.locator('#shared-title').textContent();
    check('R: 메뉴에서 정한 닉네임이 공유 문구와 받은 카드에 나온다',
      namedCopy.text.startsWith(name + '의 참치랜드 기록 · ') && namedCopy.payload.n === name
      && await page.locator('#shared').isVisible() && namedTitle === name + suffix,
      JSON.stringify({ text: namedCopy.text, name: namedCopy.payload.n, namedTitle }));
  } finally {
    consoleCheck(errors);
    await ctx.close();
  }

  const old = await open(QUERY, '(' + stubClipboard + ")(); localStorage.setItem('tuna-camp-name-v1', JSON.stringify('옛이름'));");
  try {
    const { page } = old;
    await ready(page);
    await page.locator('#btn-start').click();
    await page.locator('#btn-menu').click();
    const help = await page.locator('#nick-menu-help').textContent();
    const button = await page.locator('#btn-nick-save').textContent();
    const flagBefore = await page.evaluate((key) => localStorage.getItem(key), NAME_OK);
    await page.locator('#btn-resume').click();
    const card = await showCard(page, 1);
    const before = await copyShare(page, card);
    await card.locator('.finale-actions .cta').click();
    await page.locator('#btn-menu').click();
    await page.locator('#btn-nick-save').click();
    const flagAfter = await page.evaluate((key) => localStorage.getItem(key), NAME_OK);
    await page.locator('#btn-resume').click();
    const after = await copyShare(page, await showCard(page, 1));
    check('R: 예전 닉네임은 이대로 쓰기를 누른 뒤 링크에 들어간다',
      help === '예전에 적어 둔 이름이에요 · 이대로 쓰면 기록 링크에 들어가요' && button === '이대로 쓰기'
      && flagBefore === null && before.payload.n === '' && flagAfter === '1' && after.payload.n === '옛이름',
      JSON.stringify({ help, button, flagBefore, before: before.payload.n, flagAfter, after: after.payload.n }));
  } finally {
    consoleCheck(old.errors);
    await old.ctx.close();
  }
}
