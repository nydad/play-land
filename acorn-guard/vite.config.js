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
// TRIAL=hoard builds the private one-stage trial (src/data/hoard.js): no worker, no manifest, and a page head without the public site's tags.
const TRIAL = process.env.TRIAL === 'hoard';
const trialPage = {
  name: 'acorn-trial-page',
  transformIndexHtml: {
    order: 'post',
    handler: html => html.replace(/^\s*<meta (?:http-equiv="Content-Security-Policy"|property="og:|name="twitter:|name="apple-mobile|name="mobile-web|name="description")[^\n]*\n/gm, '')
      .replace(/^\s*<link rel="(?:manifest|icon|apple-touch-icon)"[^\n]*\n/gm, '').replace(/^\s*<link rel="preload" as="image"[^\n]*\n/gm, '')
      .replace('<title>도토리 수비대 2</title>', '<title>도토리 곳간 (시험판)</title>\n    <meta name="claude:search" content="도토리 곳간은 한 판짜리 타워 디펜스 게임이다. 도토리로 초소를 짓고, 다람쥐 대장을 움직여 곳간을 털어 달아나는 동물을 쫓는다. 가을 숲을 위에서 내려다보는 3D 화면이고, 세로로 든 휴대폰에서 손가락 하나로 한다. 한 판은 4분 남짓이고, 빈 곳간에 동물이 들어오면 진다." />'),
  },
};
// PLAY_LAND_SITE=1은 play land 사이트 빌드(../hub/build.mjs)만 켠다(src/site.js).
export default {
  base: './',
  plugins: [TRIAL ? trialPage : offlineAssets],
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __PLAY_LAND__: JSON.stringify(process.env.PLAY_LAND_SITE === '1'),
    __TRIAL__: JSON.stringify(TRIAL) },
  build: {
    target: 'es2020',
    rollupOptions: {output: {manualChunks(id) {
      if (id.includes('/node_modules/three/')) return 'three';
      if (id.includes('/node_modules/postprocessing/') || id.includes('/node_modules/n8ao/')) return 'post';
      if (id.includes('/src/game/admin-boards/')) return ADMIN_BOARD;
    }}},
    chunkSizeWarningLimit: 4000,
  },
};
