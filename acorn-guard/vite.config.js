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
// PLAY_LAND_SITE=1은 play land 사이트 빌드(../hub/build.mjs)만 켠다(src/site.js).
export default {
  base: './',
  plugins: [offlineAssets],
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __PLAY_LAND__: JSON.stringify(process.env.PLAY_LAND_SITE === '1') },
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
