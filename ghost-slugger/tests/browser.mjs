import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

export function launchBrowser() {
  const executablePath =
    process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((p) => existsSync(p))
  return chromium.launch({ executablePath, args: ['--no-sandbox'] })
}
