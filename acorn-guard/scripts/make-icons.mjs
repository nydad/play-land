import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { withBrowser } from './browser.mjs';

export async function makeIcons(browser) {
  const svg = await readFile('public/icon.svg', 'utf8');
  const page = await browser.newPage();
  try {
    await page.setContent('<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>' + svg);
    for (const [name, size] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180]]) {
      await page.setViewportSize({ width: size, height: size });
      await page.screenshot({ path: 'public/' + name + '.png', omitBackground: true });
    }
  } finally { await page.close(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await withBrowser({}, makeIcons);
