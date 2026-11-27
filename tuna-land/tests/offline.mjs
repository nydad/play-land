// OFFLINE=1이면 Google Fonts 요청에 FONT_CACHE 폴더의 사본으로 답한다. 사본이 없으면 기본 글꼴로 표시한다.
// smoke는 dist를 제공하는 아무 HTTP 호스트에서 실행할 수 있다.
// 글꼴 사본 받기
//   mkdir fontcache && cd fontcache
//   curl -A "Mozilla/5.0 Chrome/126" -o jua.css "https://fonts.googleapis.com/css2?family=Jua&display=swap"
//   grep -o 'https://fonts.gstatic.com[^)]*' jua.css | sort -u | xargs -n1 curl -sSO
// 게임은 서버 없이 돈다: OFFLINE과 상관없이 실시간 DB(*.firebasedatabase.app)로 가는 요청이나 그 주소를 막은 CSP 오류가
// 하나라도 보이면, 검사 파일이 끝에 exit 0을 불러도 프로세스를 실패(1)로 끝낸다(OFFLINE이면 그 요청도 끊는다)
import fs from 'node:fs';
import path from 'node:path';

const isRtdb = (url) => url.hostname === 'firebasedatabase.app' || url.hostname.endsWith('.firebasedatabase.app');
const rtdbHits = [];
function rtdbHit(what) {
  if (!rtdbHits.length) {
    process.once('exit', () => {
      console.error(`FAIL [offline] 실시간 DB에 닿으려 했다 ${rtdbHits.length}번`);
      process.exitCode = 1;
    });
  }
  rtdbHits.push(what);
  console.error(`FAIL [offline] 실시간 DB: ${what}`);
}

export function quietNet(browser) {
  const offline = process.env.OFFLINE === '1';
  const dir = process.env.FONT_CACHE ? path.resolve(process.env.FONT_CACHE) : null;
  const read = (name) => {
    if (!dir) return null;
    const f = path.join(dir, path.basename(name));
    return fs.existsSync(f) ? fs.readFileSync(f) : null;
  };
  const css = offline ? read('jua.css') : null;
  const routes = async (ctx) => {
    ctx.on('request', (r) => {
      if (isRtdb(new URL(r.url()))) rtdbHit(`요청 ${r.url()}`);
    });
    ctx.on('console', (m) => {
      if (/firebasedatabase\.app/i.test(m.text())) rtdbHit(`콘솔 ${m.text()}`);
    });
    // 가로채기 길은 OFFLINE에서만 건다(길을 걸면 HTTP 캐시가 꺼진다)
    if (!offline) return;
    await ctx.route(isRtdb, (r) => r.abort('blockedbyclient'));
    await ctx.route(/^https:\/\/fonts\.googleapis\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: css ? css.toString('utf8') : '' }));
    await ctx.route(/^https:\/\/fonts\.gstatic\.com\//, (r) => {
      const body = read(new URL(r.request().url()).pathname);
      // 스타일시트가 가리킨 조각이 사본에 없으면 그 글자만 기본 글꼴로 나온다(에러로 남기지 않는다)
      return body ? r.fulfill({ status: 200, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body }) : r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' });
    });
  };
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (o) => {
    const ctx = await newContext(o);
    await routes(ctx);
    return ctx;
  };
  // newPage()가 속으로 만드는 컨텍스트에도 같은 길을 건다(그 컨텍스트는 페이지를 닫을 때 같이 닫는다: Playwright newPage와 같다)
  browser.newPage = async (o) => {
    const ctx = await browser.newContext(o);
    const page = await ctx.newPage();
    page.once('close', () => ctx.close().catch(() => {}));
    return page;
  };
  return browser;
}
