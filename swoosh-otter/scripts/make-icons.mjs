// public/icon.svg 한 장에서 홈 화면·탭 아이콘 PNG를 굽는다(헤드리스 크롬, WebGL 안 씀).
// 사용: node scripts/make-icons.mjs
// 크로미움은 AG_CHROMIUM(없으면 /opt/pw-browsers/chromium, 그것도 없으면 playwright 것).
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const svg = fs.readFileSync('public/icon.svg', 'utf8');
const executablePath = process.env.AG_CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch({ executablePath });
for (const [name, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: `public/${name}` });
  await page.close();
  console.log(name);
}
await browser.close();
