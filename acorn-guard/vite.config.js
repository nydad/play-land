import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Each standalone worker installs all chunks together, including the deferred game view and bot.
// 3.7.0: but not the admin's deep-forest board (src/game/admin-boards, main.js adminBoard): a page fetches it only when the admin asks for it.
export const ADMIN_BOARD = 'admin-board';
const offlineAssets = {
  name: 'acorn-offline-assets',
  apply: 'build',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const assets=Object.keys(bundle).filter(name=>name.startsWith('assets/') && !name.startsWith('assets/'+ADMIN_BOARD+'-')).sort();
      const revision=createHash('sha256').update(assets.join('\n')).digest('hex').slice(0,12);
      const template=readFileSync(new URL('./public/sw.js',import.meta.url),'utf8');
      const source=template.replace("const BUILD = 'dev';", `const BUILD = '${revision}';`)
        .replace('const ASSETS = [];', `const ASSETS = ${JSON.stringify(assets.map(name=>'./'+name))};`);
      this.emitFile({type:'asset',fileName:'sw.js',source});
    },
  },
};
// TRIAL=hoard (the one-stage trial, src/data/hoard.js) or TRIAL=v5 (the 5.0.0 campaign) builds a private page as one index.html with everything inside: a host that shows it in a locked frame
// (no origin of its own) refuses module scripts and fonts from separate files. No worker, no manifest, no public site tags.
const TRIALS = {
  hoard: ['도토리 곳간 (시험판)', '도토리 곳간은 한 판짜리 타워 디펜스 게임이다. 도토리로 초소를 짓고, 다람쥐 대장을 움직여 곳간을 털어 달아나는 동물을 쫓는다. 가을 숲을 위에서 내려다보는 3D 화면이고, 세로로 든 휴대폰에서 손가락 하나로 한다. 한 판은 4분 남짓이고, 빈 곳간에 동물이 들어오면 진다.'],
  v5: ['도토리 수비대 5 (시험판)', '도토리 수비대 5는 다섯 스테이지짜리 타워 디펜스 게임이다. 이어진 터에 초소를 짓고 세 단계로 진화시켜 곳간을 지킨다. 해질녘 숲을 위에서 내려다보는 3D 화면이고, 휴대폰에서 손가락 하나로 한다. 한 스테이지는 5분 남짓이다.'],
};
const TRIAL = process.env.TRIAL && process.env.TRIAL in TRIALS ? process.env.TRIAL : '';
const base64 = file => readFileSync(new URL('./public/' + file, import.meta.url)).toString('base64');
const trialPage = {
  name: 'acorn-trial-page',
  enforce: 'post',
  generateBundle(_, bundle) {
    const parts = Object.values(bundle), html = bundle['index.html'], js = parts.filter(p => p.type === 'chunk'), css = parts.filter(p => p.type === 'asset' && p.fileName.endsWith('.css'));
    if (js.length !== 1) throw new Error('the trial must be one script, not ' + js.length);
    const code = js[0].code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--').replaceAll('__VITE_PRELOAD__', 'void 0');
    const style = css.map(p => String(p.source)).join('\n').replace(/url\([^)]*jua\.woff2\)/, () => 'url(data:font/woff2;base64,' + base64('jua.woff2') + ')');
    // The loading line shows while the script behind it is still on its way.
    html.source = String(html.source).replace(/^\s*<(?:link rel="(?:stylesheet|preload|modulepreload)"|script type="module")[^\n]*\n/gm, '')
      .replace('id="loading" role="status" hidden', 'id="loading" role="status"')
      .replace('</head>', () => '<style>' + style + '</style>\n  </head>').replace('</body>', () => '<script type="module">' + code + '</script>\n  </body>');
    for (const name of Object.keys(bundle)) if (name !== 'index.html') delete bundle[name];
  },
  transformIndexHtml: {
    order: 'post',
    handler: html => html.replace(/^\s*<meta (?:http-equiv="Content-Security-Policy"|property="og:|name="twitter:|name="apple-mobile|name="mobile-web|name="description")[^\n]*\n/gm, '')
      .replace(/^\s*<link rel="(?:manifest|icon|apple-touch-icon)"[^\n]*\n/gm, '').replace(/^\s*<link rel="preload" as="image"[^\n]*\n/gm, '')
      .replace(/<title>[^<]*<\/title>/, () => `<title>${TRIALS[TRIAL][0]}</title>\n    <meta name="claude:search" content="${TRIALS[TRIAL][1]}" />`),
  },
};
// PLAY_LAND_SITE=1은 play land 사이트 빌드(../hub/build.mjs)만 켠다(src/site.js).
export default {
  base: './',
  plugins: [TRIAL ? trialPage : offlineAssets],
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __PLAY_LAND__: JSON.stringify(process.env.PLAY_LAND_SITE === '1'),
    __TRIAL__: JSON.stringify(TRIAL) },
  ...(TRIAL && {publicDir: false}),
  build: {
    target: 'es2020',
    ...(TRIAL && {assetsInlineLimit: 1e8, cssCodeSplit: false}),
    rollupOptions: {output: TRIAL ? {inlineDynamicImports: true} : {manualChunks(id) {
      if (id.includes('/node_modules/three/')) return 'three';
      if (id.includes('/node_modules/postprocessing/') || id.includes('/node_modules/n8ao/')) return 'post';
      if (id.includes('/src/game/admin-boards/')) return ADMIN_BOARD;
    }}},
    chunkSizeWarningLimit: 4000,
  },
};
