import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// 빌드 결과물은 HTML 한 장(글꼴까지 안에). 폰에 파일 하나만 넘겨도 돌아가게.
// PLAY_LAND_SITE=1은 play land 사이트 빌드(../hub/build.mjs)만 켠다(src/playland.js).
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __PLAY_LAND__: JSON.stringify(process.env.PLAY_LAND_SITE === '1') },
  build: {
    target: 'es2020',
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 2000,
  },
});
