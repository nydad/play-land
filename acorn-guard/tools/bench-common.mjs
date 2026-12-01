// What the tools that open a production build in Chromium share (bench-player.mjs, shot-busy.mjs): the flags, the preview
// server, the browser's path, the three.js hook and the bot's seek steps.
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const GAME = fileURLToPath(new URL('../', import.meta.url));
export const CHROMIUM = process.env.AG_CHROMIUM || '/opt/pw-browsers/chromium';
// Step index (1/30 s each) of the bot's seek per stage and seed, from `node tools/bench-peaks.mjs <stages> <seed>`: the run is
// handed over twelve seconds before the stage's busiest ten.
export const SEEK = { 3: { 3:5918 }, 5: { 3:4734 }, 8: { 3:3836 }, 14: { 3:4157 }, 20: { 3:3912 } };

// `--key=value` and bare `--key` flags, and the other arguments in order.
export function parseArgs(argv) {
  const flags = Object.fromEntries(argv.filter(a => a.startsWith('--')).map(a => {
    const at = a.indexOf('='), key = at < 0 ? a.slice(2) : a.slice(2, at);
    return [key, at < 0 ? 'true' : a.slice(at + 1)];
  }));
  return { flags, positional: argv.filter(a => !a.startsWith('--')) };
}

// Runs in the page before its scripts: hands the renderer and the scenes three.js announces to window.benchRenderer and benchScenes.
export function observeThree() {
  window.__THREE_DEVTOOLS__ = new EventTarget();
  __THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => {
    if (detail.isWebGLRenderer) window.benchRenderer = detail;
    if (detail.isScene) (window.benchScenes ??= []).push(detail);
  });
}

// `vite preview` of a build on 127.0.0.1:port. stop() ends it and what it started.
export async function servePreview(dist, port) {
  const url = 'http://127.0.0.1:' + port;
  if (await fetch(url).then(() => true, () => false)) throw Error('Port ' + port + ' is in use; pass --port=');
  const server = spawn('npx', ['--no-install', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--outDir', resolve(dist)],
    { cwd: GAME, stdio: 'ignore', detached: true });
  const stop = () => { try { if (server.pid) process.kill(-server.pid, 'SIGKILL'); } catch { /* gone */ } };
  try {
    for (let i = 0; !await fetch(url).then(r => r.ok, () => false); i++) {
      if (i > 150 || server.exitCode !== null) throw Error('Preview failed to start');
      await wait(200);
    }
  } catch (error) { stop(); throw error; }
  return { url, stop };
}
