// Headless Chromium through Playwright for the hub's scripts and tests. Playwright comes from hub/node_modules
// (npm ci) or a global install; AG_CHROMIUM points at a preinstalled Chromium when Playwright's own is absent.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

export function launch(options = {}) {
  return chromium.launch({ ...(process.env.AG_CHROMIUM && { executablePath: process.env.AG_CHROMIUM }), ...options });
}
