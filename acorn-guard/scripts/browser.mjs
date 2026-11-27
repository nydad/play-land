import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';

// Keep a process-tree handle even if the automation connection is interrupted.
export async function withBrowser(options, use) {
  const server = await chromium.launchServer({ headless: true, ...options });
  const child = server.process();
  try {
    const browser = await chromium.connect(server.wsEndpoint());
    return await use(browser);
  } finally {
    if (process.platform === 'win32' && child.exitCode === null && child.signalCode === null)
      spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)], { windowsHide: true, stdio: 'ignore' });
    await server.close().catch(() => server.kill());
  }
}
