const fs = require('node:fs');
const { chromium, options } = require('./browser.cjs');
async function run() {
  const [
    mode = 'low',
    id = '3',
    dims = '1280x720',
    samples = 'start,10,70,100,150,190,320,510,850,900,1080,1400,end',
    flags = '',
  ] = process.argv.slice(2);
  const browser = await chromium.launch(options);
  const errors = [];
  try {
    const [width, height] = dims.split('x').map(Number);
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: flags.includes('touch'),
      deviceScaleFactor: 1,
    });
    p.on('pageerror', (e) => {
      console.log('exception', e);
      errors.push(e);
    });
    p.on('console', (m) => {
      if (!m.text().includes('ReadPixels')) console.log('web', m.type(), m.text().slice(0, 1600));
    });
    await p.setContent(fs.readFileSync('dist/SnowRush.html', 'utf8'));
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(
      ([m, id]) => {
        window.freezeGame = true;
        engine.course = id;
        engine.settings.quality = m;
      },
      [mode, +id],
    );
    async function shot(tag) {
      await p.evaluate(async () => {
        await engine.view?.settled?.();
        if (engine.view?.worker) await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      });
      const filename = 'artifacts/run-' + mode + '-' + id + '-' + dims + '-' + tag + '.jpg';
      await p.screenshot({ path: filename, type: 'jpeg', quality: 95, timeout: 20000 });
      console.log(
        tag,
        await p.evaluate(() => [
          engine.state,
          engine.view?.worker ? 'worker' : engine.mode,
          engine.race?.time?.toFixed(2),
          engine.race?.me?.s?.toFixed(1),
          engine.race?.place,
        ]),
      );
    }
    if (flags.includes('menu')) {
      await shot('home');
      for (let target of ['locker', 'choose', 'how', 'settings']) {
        await p.locator('#' + target).click();
        await p.waitForTimeout(330);
        await shot(target);
        await p.locator('#back').click();
      }
    }
    await p.locator('#play').click();
    await p.waitForFunction(() => engine.state === 'race', null, { timeout: 40000 });
    if (flags.includes('metrics') && mode === 'high')
      console.log(
        'mesh totals',
        await p.evaluate(() => {
          const v = engine.view;
          const countTree = (root) => {
            let bytes = 0,
              meshes = 0,
              tris = 0;
            const geos = new Set();
            root.traverse((o) => {
              if (!o.geometry) return;
              const g = o.geometry;
              meshes++;
              tris += (g.index?.count ?? g.attributes.position.count) / 3;
              if (geos.has(g)) return;
              geos.add(g);
              for (let a of Object.values(g.attributes)) bytes += a.array.byteLength;
              bytes += g.index?.array.byteLength ?? 0;
            });
            return { meshes, tris: Math.round(tris), MB: +(bytes / 1048576).toFixed(1) };
          };
          return {
            world: countTree(v.scene),
            hero: countTree(v.riders[0].root),
            rival: countTree(v.riders[1].root),
            chunk: countTree(v.chunks[4].root),
            memory: performance.memory?.usedJSHeapSize / 1048576,
          };
        }),
      );
    await p.evaluate(() => {
      window.testFrame = (to) => {
        const a = window.engine,
          r = a.race;
        const dt = 1 / 60;
        if (to !== 'start' && to !== 'begin' && r.aiming) throw Error('START did not launch the sled');
        const advance = (doDraw = false) => {
          const p = r.me;
          let item = r.course.items.find(
            (o) => o.s > p.s + p.v * 0.2 && o.s < p.s + 59 && ['pad', 'ramp', 'spark'].includes(o.type),
          );
          let axis = item ? Math.max(-1, Math.min(1, (item.x - p.x) * 0.38)) : 0;
          if (!r.done && p.boost === 0 && r.charge > 0.74 && p.s > 228) r.inputBoost();
          if (
            !p.air &&
            r.course.items.some(
              (q) => q.type === 'fence' && q.s > p.s && q.s - p.s < p.v * 0.32 && Math.abs(p.x - q.x) < q.width / 2,
            )
          )
            r.inputJump();
          if (p.air > 0.09 && !p.trick) r.inputJump();
          if (doDraw) {
            a.frame(dt, axis);
            return;
          }
          r.update(dt, axis);
          let events = r.popEvents();
          if (to - p.s < 19 || p.s > r.course.length - 10) a.view.update(dt, events);
        };
        if (to === 'end') {
          while ((!r.done || r.finishTime < 1.665) && r.time < 180) advance();
          advance(true);
          if (a.state === 'race') advance(true);
          return;
        }
        if (typeof to === 'string' && to.startsWith('time=')) {
          while (r.time < +to.slice(5)) advance();
          advance(true);
          return;
        }
        if (typeof to === 'string' && to.startsWith('goal=')) {
          while (!r.done || r.finishTime < +to.slice(5)) advance();
          advance(true);
          return;
        }
        if (to === 'start') {
          if (!r.aiming) throw Error('Expected slingshot before START');
        } else if (to === 'begin') {
          a.view.update(0, []);
          a.view.draw();
          return;
        } else if (to === 'boost') r.inputBoost();
        else {
          while (r.me.s < to && !r.done && r.time < 180) advance();
        }
        advance(true);
      };
    });
    for (const k of samples.split(',')) {
      if (k === 'pause') {
        await p.keyboard.press('Escape');
        await p.waitForTimeout(400);
        await shot('pause');
        await p.keyboard.press('Escape');
        continue;
      }
      if (!['start', 'begin'].includes(k) && (await p.evaluate(() => engine.race.aiming)))
        await p.locator('#release').click();
      await p.evaluate((k) => window.testFrame(k), isFinite(+k) ? +k : k);
      if (k === 'end') await p.waitForTimeout(385);
      await shot(k);
      if (flags.includes('metrics') && mode === 'high')
        console.log(
          'visible',
          await p.evaluate(() => {
            const info = engine.view.gl.info;
            return [
              info.render.calls,
              info.render.triangles,
              info.memory.textures,
              Math.round(performance.memory?.usedJSHeapSize / 1048576),
            ];
          }),
        );
    }
    if (flags.includes('perf')) {
      console.log(
        await p.evaluate(async () => {
          let t = performance.now();
          let total = 0;
          for (let f = 0; f < 120; f++) {
            await new Promise(requestAnimationFrame);
            const s = performance.now();
            engine.frame(1 / 60, Math.sin(f / 10));
            total += performance.now() - s;
          }
          return { fps: 120000 / (performance.now() - t), cpu: total / 120, device: [engine.view.w, engine.view.h] };
        }),
      );
    }
    if (errors.length) throw Error('Unexpected page errors');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
