// Generate a reproducible, full-speed gameplay reel on renderers slower than
// real time. No retouching: the images are viewport captures of the debug
// build, including its live controls. Nothing in this file ships on the web.
const { tab, options, chromium, assert, installDriver } = require('./browser.cjs');
const fs = require('node:fs');
const fps = 24;
const cuts = [
  [3, -31, 122], // Seoul, pull and release, contact, trick landing
  [4, 25, 57], // Paris, golden hour
  [5, 582, 50], // Busan night
  [6, 12, 46], // Moscow
  [7, 21, 55], // London clock tower
  [8, 19, 55], // New York
  [9, 58, 62], // Sydney harbour
  [10, 206, 60], // Mount Fuji
  [11, 219, 65], // High pass and suspension bridge
  [3, 676, 81], // Seoul finish
];
async function run() {
  const [index = 'all', dims = '1280x720', count = '0'] = process.argv.slice(2);
  const [width, height] = dims.split('x').map(Number);
  const browser = await chromium.launch({ ...options, args: [...options.args, '--disable-breakpad'] });
  try {
    for (const [n, [id, first, frames]] of cuts.entries()) {
      if (index !== 'all' && !index.split(',').map(Number).includes(n)) continue;
      const folder = 'artifacts/footage/' + n;
      fs.mkdirSync(folder, { recursive: true });
      const { page: p, check, press, waitRace } = await tab(browser, { width, height });
      await installDriver(p);
      await p.evaluate((id) => {
        engine.settings.quality = 'high';
        engine.settings.mute = true;
        engine.course = id;
      }, id);
      if (!n) await p.screenshot({ path: folder + '/cover.jpg', type: 'jpeg', quality: 96 });
      await press('#choose');
      await press('#launch');
      await waitRace();
      assert.equal(await p.evaluate(() => engine.mode), 'high');
      await p.evaluate(
        ([first, fps]) => {
          const e = engine,
            r = e.race,
            dt = 1 / fps;
          let last = 0;
          const times = new WeakMap();
          window.videoNotes = [];
          window.videoStates = [];
          // Align CSS keyframes to the same clock as the fixed-step simulation.
          function sync(time) {
            for (const a of document.getAnimations()) {
              if (!times.has(a)) {
                a.pause();
                times.set(a, time);
              }
              a.currentTime = (time - times.get(a)) * 1000;
            }
          }
          const old = r.popEvents.bind(r);
          r.popEvents = () => {
            const events = old();
            for (const ev of events) if (ev.type !== 'split') window.videoNotes.push({ at: last - first, ...ev });
            return events;
          };
          const tick = (frame, visible) => {
            last = frame;
            if (frame < 0) {
              const power = Math.min(1, Math.max(0, (frame + 28) / 20));
              if (frame >= -28) {
                e.control.pull = { id: 0, drag: true, power, direction: 0 };
              }
              r.aim(power, 0);
            }
            if (frame === 0) {
              e.control.pull = null;
              r.release(1, 0);
            }
            const axis = frame < 0 ? 0 : drive(r);
            if (r.charge === 1 && !r.me.boost) r.inputBoost();
            if (visible) {
              e.frame(dt, axis);
              const { s, v, carve, air } = r.me;
              window.videoStates.push({
                s,
                v,
                carve,
                air,
                sling: r.sling,
                aiming: r.aiming,
                ice: r.course.sector(s)[2] === 'ice',
              });
            } else {
              r.update(dt, axis);
              const es = r.popEvents();
              if (frame > first - 2 * fps) {
                e.view.update(dt, es);
                e.hud.update(r, dt, es);
              }
            }
            if (visible || frame > first - 2 * fps) sync(frame / fps);
          };
          for (let i = -31; i < first; i++) tick(i, false);
          window.drawNext = (i) => {
            tick(first + i, true);
            return [i, r.time.toFixed(2), r.place, Math.round(r.me.v * 3.6), e.state];
          };
        },
        [first, fps],
      );
      const now = Date.now();
      for (let f = 0; f < (+count || frames); f++) {
        const state = await p.evaluate((f) => drawNext(f), f);
        if (state[4] !== 'race') throw Error('Unexpected end of race at ' + f);
        const path = folder + '/' + String(f).padStart(4, '0') + '.jpg';
        await p.screenshot({ path, type: 'jpeg', quality: 96, timeout: 60000 });
        if (f % 20 === 0 || f === frames - 1)
          console.log('clip', n, ...state, 'elapsed', ((Date.now() - now) / 1000).toFixed(1));
      }
      fs.writeFileSync(
        folder + '/events.json',
        JSON.stringify(await p.evaluate(() => window.videoNotes.filter((x) => x.at >= 0))),
      );
      fs.writeFileSync(folder + '/states.json', JSON.stringify(await p.evaluate(() => window.videoStates)));
      check();
      await p.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
