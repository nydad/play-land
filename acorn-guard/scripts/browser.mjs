import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';

// Keep a process-tree handle even if the automation connection is interrupted.
export async function withBrowser(options, use) {
  // AG_CHROMIUM points at a preinstalled Chromium when playwright's own download is absent.
  const executablePath = process.env.AG_CHROMIUM || undefined;
  const server = await chromium.launchServer({ headless: true, ...(executablePath && { executablePath }), ...options });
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
