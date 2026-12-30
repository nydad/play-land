// End-to-end frame pacing under a fixed, reproducible input path.
// rAF, CPU time submitting a frame and worker presentation intervals are
// separate metrics. On a software GPU none represents physical phone FPS.
const { tab, testBrowser, installDriver, assert } = require('./browser.cjs');

async function run() {
  const [trials = 'worker,sync', dims = '390x844', course = '3', distance = '160', frames = '240'] =
    process.argv.slice(2);
  const [width, height] = dims.split('x').map(Number);
  const browser = await testBrowser();
  try {
    for (const mode of trials.split(',')) {
      assert.ok(['worker', 'sync', 'auto', 'high'].includes(mode));
      const touch = width < 960;
      const { page, press, waitRace, check } = await tab(browser, {
        width,
        height,
        touch,
        forceSync: mode === 'sync',
        dpr: touch ? 2 : 1,
      });
      await installDriver(page);
      await page.evaluate(
        ([id, mode]) => {
          const e = window.engine;
          e.settings.quality = ['auto', 'high'].includes(mode) ? mode : 'low';
          e.settings.mute = true;
          e.course = id;
        },
        [+course, mode],
      );
      const load = Date.now();
      await press('#choose');
      await press('#launch');
      await waitRace();
      const loaded = Date.now() - load;
      await press('#release');
      assert.equal(await page.evaluate(() => engine.race.aiming), false);
      const timings = await page.evaluate(
        async ([start, n]) => {
          const e = engine,
            v = e.view,
            r = e.race;
          const raf = () => new Promise(requestAnimationFrame);
          const summary = (arr) => {
            if (!arr.length) return null;
            arr.sort((a, b) => a - b);
            const p = (q) => +arr[Math.floor(arr.length * q)].toFixed(2);
            return { mean: +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2), p50: p(0.5), p95: p(0.95) };
          };
          while (r.me.s < start && !r.done && r.time < 180) {
            r.update(1 / 60, drive(r));
            r.popEvents();
          }
          const dt = [],
            work = [],
            presents = [],
            draws = [],
            calls = [],
            triangles = [];
          if (v.worker) {
            const present = v.present.bind(v);
            let prev = null;
            v.present = (ev) => {
              const now = performance.now();
              if (dt.length) {
                if (prev != null) presents.push(now - prev);
                draws.push(ev.ms);
                prev = now;
              }
              present(ev);
            };
          }
          let last = await raf();
          for (let i = -12; i < n; i++) {
            const before = performance.now();
            v.adaptive(before - last);
            last = before;
            e.frame(1 / 60, drive(r));
            const cpu = performance.now() - before;
            await raf();
            if (i < 0) continue;
            work.push(cpu);
            dt.push(performance.now() - before);
            if (v.gl) {
              calls.push(v.gl.info.render.calls);
              triangles.push(v.gl.info.render.triangles);
            }
          }
          await v.settled?.();
          const hz = (arr) => (arr.length ? +((arr.length * 1000) / arr.reduce((a, b) => a + b)).toFixed(1) : null);
          return {
            renderer: e.mode,
            worker: !!v.worker,
            raster: [v.canvas.width, v.canvas.height],
            distance: Math.round(r.me.s),
            frames: n,
            level: v.budget.level,
            mainHz: hz(dt),
            drawHz: hz(v.worker ? presents : dt),
            intervalMs: summary(dt),
            cpuMs: summary(work),
            workerMs: summary(draws),
            drawIntervalMs: summary(presents),
            drawCalls: summary(calls),
            triangles: summary(triangles),
          };
        },
        [+distance, +frames],
      );
      check();
      console.log(JSON.stringify({ mode, dims, loaded, ...timings }));
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
