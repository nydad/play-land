import { spawn, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { machineState } from '../scripts/monitor.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, 'tools', 'out');
const url = 'http://localhost:5182';
const compact = process.argv.includes('--compact-map');
// 3.4.0 --endless[=scenes] [--size=WxH,...] [--out=dir]: the growing endless forest at its acceptance moments (k1, the hold at the end of 24, the 솔숲 opening
// at 25 and its countdown, the moves at 31 and 55, the 꽃밭 opening at 49, the eight roads at 97), at 360x780 and 1280x720. It runs anywhere
// (no resource monitor, no GPU slot): a Vite dev server in this process, Chromium from Playwright or AG_CHROMIUM.
// 3.7.0 숲의 한 해 scenes: zone25 (the 솔숲 band and its 송진 chip), winter (k126 from the k130 fixture: 겨울숲's omen chip and the next one),
// festival (k145: the 숲지기 crate and the barn's sign). --save=<file>[@k] adds a scene 'save' from any saved endless run (a fixture, a --saveAt
// checkpoint of tools/endless-econ.mjs, a save the game wrote), moved to the start of endless wave k when given, in its countdown. The calendar
// chip at k20: `node tools/endless-econ.mjs --seed=1 --waves=20 --saveAt=20 --saveDir=<dir>`, then --endless=save --save=<dir>/s1-k20.json (no
// fixture stands before k24, and a later board does not load moved back before its own forest).
const endless = process.argv.find(a => a === '--endless' || a.startsWith('--endless='));
if (endless) {
  const sizes = process.argv.find(a => a.startsWith('--size='))?.slice(7).split(',').map(size => size.split('x').map(Number));
  await endlessShots(endless.includes('=') ? endless.split('=')[1].split(',') : null,
    process.argv.find(a => a.startsWith('--out='))?.slice(6) ?? join(output, 'endless'), sizes);
  process.exit(0);
}
// 3.8.0 봄숲 --spring[=scenes] [--size=WxH,...] [--out=dir] (M2-build §5 gates 7 and 12): the title in its four states (none: no save; resume: a
// 2부 run at stage 2; waiting: the run waiting for the next update, then its wipe dialog; full: waiting, with a 1부 save and the endless forest
// open) and the stage-2 briefing on both orders (brief-ew: seed 2, brief-we: seed 13), at 390x844 unless --size. Portable, as --endless. The 2부
// saves come from the good bot here (spring-boards.mjs goodRun, jackpots on as a player has them): stage 2's opening and the waiting save. Each
// title asserts the page does not scroll (scrollHeight <= clientHeight); a briefing prints how far down its first road row starts.
const springArg = process.argv.find(a => a === '--spring' || a.startsWith('--spring='));
if (springArg) {
  const sizes = process.argv.find(a => a.startsWith('--size='))?.slice(7).split(',').map(size => size.split('x').map(Number));
  await springShots(springArg.includes('=') ? springArg.split('=')[1].split(',') : null,
    process.argv.find(a => a.startsWith('--out='))?.slice(6) ?? join(output, 'spring'), sizes);
  process.exit(0);
}
// Only one capture job may use this shared GPU. WMIC has been retired on some
// Windows installations. CIM reads the same Win32_Process command lines and IDs.
async function waitForCaptureSlot() {
  const query = "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" -ErrorAction Stop | " +
    "Select-Object ProcessId,CommandLine | ConvertTo-Json -Compress";
  const deadline = Date.now() + 600000;
  while (true) {
    const result = spawnSync('powershell.exe', ['-NoProfile','-NonInteractive','-Command',query],
      { encoding:'utf8', windowsHide:true, timeout:10000 });
    if (result.status !== 0) throw new Error('Cannot read active capture processes: ' + result.stderr);
    const processes = [].concat(JSON.parse(result.stdout.trim() || '[]'));
    if (!processes.some(p => p.ProcessId !== process.pid && /shot-game\.mjs|smoke\.mjs|playwright/i.test(p.CommandLine))) return;
    if (Date.now() >= deadline) throw new Error('Capture slot still occupied after ten minutes');
    await delay(20000);
  }
}
if (compact) await waitForCaptureSlot();
const state = await machineState();
if (state !== 'OK') throw new Error('Resource monitor: ' + state);
if (await fetch(url, { signal: AbortSignal.timeout(800) }).then(() => true, () => false))
  throw new Error('Port 5182 is already in use');
await mkdir(output, { recursive: true });
const temp = await mkdtemp(join(output, 'game-vite-'));
const config = join(temp, 'vite.config.mjs');
let server, browserServer, browser, deadline;
function stopTree(child) {
  if (child?.pid && child.exitCode === null && child.signalCode === null)
    spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)], { windowsHide: true, stdio: 'ignore' });
}
async function capture(page, name) {
  const sample = await page.evaluate(() => {
    window.freezeCapture();
    return {
      simSeconds: Math.round(window.acornDock.state().t),
      stats: document.querySelector('#view-stats')?.textContent,
      peakCalls: window.shotPeak,
    };
  });
  try {
    const path = join(output, 'game-' + name + '.png');
    await page.screenshot({ path, timeout: 45000, style:'#view-stats { visibility: hidden; }' });
    console.log(path, sample);
  } finally {
    await page.evaluate(() => window.resumeCapture());
  }
}
async function captureCompactMap(page) {
  const framingFailures = [];
  // The render clock runs while the briefing holds the simulation clock at zero.
  for (const [width,height] of [[390,844],[740,360]]) {
    await page.setViewportSize({width,height});
    await capture(page,'compact-intro-'+width);
  }
  await page.getByRole('button',{name:'확인하고 시작'}).click();
  await page.waitForFunction(()=>window.acornDock.state().t>0);
  await page.evaluate(()=>window.acornDock.speed(0.05));
  for (const [width,height] of [[390,844],[740,360]]) {
    await page.setViewportSize({width,height});
    await delay(800);
    await capture(page,'compact-follow-'+width);
  }
  await page.getByRole('button',{name:'전체 보기',pressed:false}).click();
  for (const [width,height] of [[390,844],[740,360],[320,568],[1366,768]]) {
    await page.setViewportSize({width,height});
    await delay(800);
    const frame = await page.evaluate(async () => {
      const { MAP } = await import('/src/data/map.js'), dock = window.acornDock;
      const screen = (x,y,z) => dock.view.worldToScreen(x,y,z).onScreen;
      const b = MAP.barn, n = MAP.paths.find(p=>p.id==='N');
      return {
        barn: screen(b.x,0,b.z+b.r) && screen(b.x,6,b.z),
        mouth: screen(n.points[0][0],2,n.points[0][1]),
        plots: MAP.plots.filter(p=>p.chapter===1 && screen(p.x,0,p.z) && screen(p.pad[0],0,p.pad[1])).map(p=>p.id),
      };
    });
    if (height===360) {
      const clearHealth=await page.evaluate(()=>{
        const reel=document.querySelector('.ag-star-reel'),health=document.querySelector('.ag-barn-pill');
        const hidden=reel.hidden;reel.hidden=false;
        try {
          const a=reel.getBoundingClientRect(),b=health.getBoundingClientRect();
          return a.width>=240 && a.height>=110 && b.width>0 && b.left>=0 && b.right<a.left;
        } finally {reel.hidden=hidden;}
      });
      if (!clearHealth) framingFailures.push('star reel covers health at '+width);
    }
    console.log(width+'x'+height, frame);
    await capture(page, 'compact-start-'+width);
    if (!frame.barn || !frame.mouth || !['N3','F1'].every(id=>frame.plots.includes(id))) framingFailures.push(width);
  }
  await page.getByRole('button',{name:'대장 보기',pressed:true}).click();
  // Hold the opening wallet just short, then fund the same visit. Both sheets
  // stay on screen long enough to review at portrait and landscape sizes.
  const wallet=await page.evaluate(()=>{
    const sim=window.acornDock.sim, s=sim.state, saved=s.money;
    const p=s.plots.find(p=>p.id===sim.recommendPlotId());
    s.money=90;
    Object.assign(s.hero,{x:p.x,z:p.z});
    sim.setMove(0,0); sim.step(.25); sim.step(.25);
    if(p.towerId) throw Error('Unaffordable tower was built');
    return saved;
  });
  for(const sheet of ['build','swap']) {
    if(sheet==='swap') await page.evaluate(money=>{
      const sim=window.acornDock.sim;
      sim.state.money=money;
    },wallet);
    const tray=page.locator('.ag-tray.open');
    if(sheet==='swap') await tray.locator('.ag-build-card[aria-pressed="true"]').click();
    for(const [width,height] of [[390,844],[740,360],[1720,907]]) {
      await page.setViewportSize({width,height});
      await tray.locator('.ag-build-card[aria-pressed="true"]').waitFor();
      if(sheet==='build') await tray.locator('.ag-build-card[aria-pressed="true"] .ag-reason').waitFor();
      else {
        await tray.locator('.ag-tower-actions .ag-upgrade').waitFor();
        if(await tray.locator('.ag-tray-title button').count()) throw Error('Duplicate upgrade in heading');
      }
      if(await tray.getByRole('button',{name:'짓기',exact:true}).count()) throw Error('Unexpected separate build button');
      await delay(400);
      await capture(page,'compact-'+sheet+'-sheet-'+width);
    }
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{
    const {sim}=window.acornDock, p=sim.state.plots.find(p=>p.id==='H1');
    Object.assign(sim.state.hero,{x:p.x-1.55,z:p.z});
    sim.step(.25);
  });
  await page.locator('.ag-tray-title').filter({hasText:'2스테이지에 열려요'}).waitFor();
  await delay(850);
  await capture(page,'compact-planned-site-390');
  await page.evaluate(()=>{
    const dock=window.acornDock;
    dock.state().phase='chapterClear';
    if(!dock.sim.cmd({type:'nextChapter'}).ok) throw Error('Could not open stage two');
  });
  const brief=page.locator('.ag-briefing:visible');
  // The site line follows the sim's open plots (3.0.6), so wait for the briefing itself, not for a fixed sentence.
  await brief.getByRole('button',{name:'확인하고 시작'}).waitFor();
  await brief.getByRole('button',{name:'확인하고 시작'}).click();
  await page.waitForFunction(()=>window.acornDock.state().phase==='build');
  await page.getByRole('button',{name:'전체 보기',pressed:false}).click();
  await page.evaluate(()=>window.acornDock.speed(.25));
  await delay(850);
  await capture(page,'compact-new-sites-390');
  for (const chapter of [3,5]) {
    await page.evaluate(async ch => {
      const dock=window.acornDock;
      await dock.jump(ch);
      dock.sim.cmd({type:'skipIntro'});
      dock.speed(.05);
      const state=dock.state();
      if(state.chapter!==ch || state.towers.length!==2*(ch-1))
        throw Error('Expected the carried practice garrison for stage '+ch);
    },chapter);
    await page.waitForFunction(() => window.acornDock.state().phase==='build');
    await page.getByRole('button',{name:'전체 보기',pressed:false}).click();
    for(const [width,height] of [[390,844],[740,360]]) {
      await page.setViewportSize({width,height});
      await delay(800);
      const visible=await page.evaluate(async()=>{
        const {MAP}=await import('/src/data/map.js'), dock=window.acornDock;
        return MAP.burrows.filter(b=>b.chapter<=dock.state().chapter)
          .every(b=>dock.view.worldToScreen(b.x,2,b.z).onScreen);
      });
      if(!visible) framingFailures.push('stage '+chapter+' at '+width);
      await capture(page,'compact-ch'+chapter+'-overview-'+width);
    }

  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => {
    const dock=window.acornDock;
    dock.jump(1);
    dock.sim.cmd({type:'skipIntro'});
    const view=dock.view, handle=view.handle, render=view.render;
    let hit;
    view.handle=batch=>{
      handle(batch);
      hit=batch.find(e=>e.type==='hit' && e.dmg>0 && e.x!=null);
    };
    view.render=()=>{
      render();
      if (!hit || dock.state().enemies.length < 3 || dock.state().phase!=='wave') return;
      const p=view.worldToScreen(hit.x,hit.y,hit.z);
      if (p.onScreen && p.y>innerHeight*.2 && p.y<innerHeight*.80 && p.x>20 && p.x<innerWidth-20) {
        window.compactHit=true;
        window.freezeCapture();
      }
    };
    dock.speed(3);
    dock.bot(true,'normal');
  });
  await page.waitForFunction(()=>window.compactHit,undefined,{polling:100,timeout:40000});
  await capture(page,'compact-midfight');
  if (framingFailures.length) throw new Error('Opening framing failed at widths '+framingFailures.join(', '));
  await checkCompactHud(page);
}
async function checkCompactHud(page) {
  await page.evaluate(() => window.freezeCapture());
  const changeView=page.locator('.ag-map-control button');
  if(await changeView.getAttribute('aria-pressed')==='false') await changeView.click();
  const device = await page.context().newCDPSession(page);
  for (const [width,height] of [[390,844],[320,568],[740,360]]) {
    await page.setViewportSize({width,height});
    const cutout = width > height ? {left:44,right:44,bottom:21} : {top:44,right:8,bottom:34,left:8};
    for (const insets of [{},cutout]) {
      await device.send('Emulation.setSafeAreaInsetsOverride',{insets});
      for (const name of ['대장 보기','전체 보기']) {
        const overview = name === '대장 보기';
        const button = page.getByRole('button',{name,exact:true,pressed:overview});
        await button.waitFor({timeout:3000});
        const boxes = await page.evaluate(({overview,insets}) => {
          const dock = window.acornDock, state = dock.state();
          state.fever.t = overview ? 0 : 4;
          state.stats.combo = 48;
          dock.ui.update(state,.25);
          dock.ui.handle([{type:'multiKill',count:48}]);
          const parts = ['.ag-map','.ag-map-control label','.ag-fever','.ag-combo'];
          const rects = parts.map(selector => document.querySelector(selector).getBoundingClientRect());
          const neighbors = [...document.querySelectorAll('.ag-wallet,.ag-level,.ag-barn-pill,.ag-tools,.ag-wave-row,.ag-notice-slot,.ag-boss')]
            .map(el => [el.className,el.getBoundingClientRect()]);
          for (const [i,r] of rects.entries()) {
            if (!r.width || !r.height || r.left < (insets.left || 0) || r.top < (insets.top || 0) ||
                r.right > innerWidth-(insets.right || 0) || r.bottom > innerHeight-(insets.bottom || 0))
              throw new Error('HUD outside safe area: '+parts[i]);
            for (const [other,s] of neighbors) {
              if (s.width && s.height && r.left<s.right && s.left<r.right && r.top<s.bottom && s.top<r.bottom)
                throw new Error('HUD overlap: '+parts[i]+' and '+other);
            }
            neighbors.push([parts[i],r]);
          }
          return rects.map(r=>[r.x,r.y,r.width,r.height].map(v=>+v.toFixed(2)));
        },{overview,insets});
        console.log('HUD',width,height,insets,name,JSON.stringify(boxes));
        if (overview) await page.locator('.ag-map-control label').click();
        else await button.click();
      }
    }
  }
}
async function captureCombat(page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const dock = window.acornDock, view = dock.view;
    dock.speed(4);
    const todo = new Set(['lightning', 'explosion', 'mirror']);
    const handle = view.handle, render = view.render;
    let events = [], blast = null;
    function visible(x, y, z) {
      const p = view.worldToScreen(x, y, z);
      return p.onScreen && p.x > 25 && p.x < innerWidth - 25 && p.y > innerHeight * 0.18 && p.y < innerHeight * 0.83;
    }
    function visibleSegment(a, b) {
      return visible(...a) && visible(...b) && Math.hypot(a[0] - b[0], a[2] - b[2]) > 1.3;
    }
    view.handle = batch => { events = batch; handle(batch); };
    view.render = () => {
      render();
      let effect;
      const state = dock.state();
      if (blast && state.t - blast.time >= 0.12) {
        if (visible(blast.x, 0.3, blast.z)) effect = 'explosion';
        blast = null;
      }
      for (const e of events) {
        if (e.type === 'explode' && todo.has('explosion') && !blast && visible(e.x, 0.3, e.z))
          blast = { x: e.x, z: e.z, time: state.t };
        if (e.type === 'chain' && todo.has('lightning') && e.points.some((p,i) => i && visibleSegment(e.points[i-1], p)))
          effect = 'lightning';
      }
      if (todo.has('mirror') && state.towers.some(t => t.beams.some(b => {
        const e = state.enemies.find(e => e.id === b.targetId);
        return e && visibleSegment([t.x, 2, t.z], [e.x, e.y + e.size, e.z]);
      }))) effect = 'mirror';
      if (effect) {
        if (effect === 'explosion') blast = null;
        todo.delete(effect);
        window.shotEffect = effect;
        window.freezeCapture();
      }
    };
  });
  const until = Date.now() + 90000;
  const seen = [];
  while (seen.length < 3 && Date.now() < until) {
    const found = await page.waitForFunction(() => window.shotEffect, undefined,
      { polling: 100, timeout: Math.max(1, until - Date.now()) }).catch(e => { if (e.name !== 'TimeoutError') throw e; });
    if (!found) break;
    const name = await page.evaluate(() => { const n = window.shotEffect; window.shotEffect = null; return n; });
    await capture(page, 'portrait-' + name);
    seen.push(name);
  }
  console.log('Chapter 5 portrait effects captured:', seen);
}
async function captureReadability(page, chapter) {
  await page.evaluate(async chapter => {
    const dock = window.acornDock, view = dock.view, sim = dock.sim, state = sim.state;
    const labels = [];
    let route = [];
    if (chapter === 5) {
      // Stand on the north side of the large cap by the southern lane.
      const { navigator } = await import('/src/sim/bot-nav.js');
      const { MAP } = await import('/src/data/map.js');
      const entrance = MAP.paths.find(p=>p.id==='S').points[0];
      const cap = MAP.decor.filter(d=>d.kind==='bigMushroom')
        .sort((a,b)=>Math.hypot(a.x-entrance[0],a.z-entrance[1])-Math.hypot(b.x-entrance[0],b.z-entrance[1]))[0];
      route = navigator(state).route(state.hero, { x: cap.x, z: cap.z-1.8*cap.s });
      if (!route.length) throw new Error('Mushroom viewpoint is unreachable');
    }
    let events = [];
    const handle = view.handle, render = view.render;
    view.handle = batch => { events = batch; handle(batch); };
    view.render = () => {
      render();
      // The labels are glyph quads in the game canvas (view.numberLabels); read the ones this frame placed.
      labels.length = 0;
      for (const l of view.numberLabels()) {
        if (/\d\.\d/.test(l.text)) throw new Error('Fractional combat label: ' + l.text);
        if (l.x > 20 && l.x < innerWidth - 20 && l.y > innerHeight * 0.3 && l.y < innerHeight * 0.85 && l.alpha > 0.65) labels.push(l.text);
      }
      if (chapter === 5) {
        const move = dock.ui.move, h = state.hero;
        while (route.length && Math.hypot(route[0].x - h.x, route[0].z - h.z) < 0.35) route.shift();
        move.x = route.length ? (route[0].x - h.x) / 4.5 : 0;
        move.z = route.length ? (route[0].z - h.z) / 4.5 : 0;
        if (state.perks.offer) sim.cmd({ type: 'pickPerk', offerId: state.perks.offer.id, index: 0 });
        if (route.length) return;
      }
      if (state.phase !== 'wave' && state.phase !== 'countdown') return;
      const event = events.find(e => {
        if (chapter === 5 ? e.type !== 'explode' : e.type !== 'hit') return false;
        const p = view.worldToScreen(e.x, e.y ?? 0.45, e.z);
        return p.onScreen && p.x > 24 && p.x < innerWidth - 24 && p.y > innerHeight * 0.30 && p.y < innerHeight * 0.83 &&
          (chapter === 5 || (e.dmg > 0 && e.dmg < 1) || state.t > 110);
      });
      if (event && labels.length) {
        window.shotEvidence = { event: event.type, damage: event.dmg, labels: [...labels], hero: [state.hero.x, state.hero.z] };
        window.freezeCapture();
      }
    };
  }, chapter);
  await page.waitForFunction(() => window.shotEvidence, undefined, { polling: 100, timeout: 120000 });
  console.log('Readability frame', await page.evaluate(() => window.shotEvidence));
  await capture(page, chapter === 5 ? 'portrait-explosion' : 'portrait-hit');
}
async function captureDensity(page) {
  const report = { frames: {}, idleChanges: [] };
  const events = await page.evaluateHandle(() => {
    const dock = window.acornDock, original = dock.view.handle;
    const data = { peak: 0, blast: null, multi: null };
    dock.view.handle = batch => {
      original(batch);
      for (const e of batch) {
        if (e.type === 'explode' && e.kind === 'chestnut') data.blast=e;
        if (e.type === 'multiKill') data.multi=e;
        if (e.type === 'ult') data.ult=e;
        if (e.type === 'explode' && e.kind==='ult') data.impact=e;
        if (e.type === 'levelUp') data.level=e;
      }
    };
    const render = dock.view.render;
    dock.view.render = () => {
      render();
      const calls=Number(document.querySelector('#view-stats').textContent.match(/\d+/)[0]);
      data.peak=Math.max(calls,data.peak);
      if (data.stopAt && dock.state().t >= data.stopAt) window.freezeCapture();
      if (data.watch && (data.blast || data.multi)) window.freezeCapture();
      if (data.watch && data.multi && data.multiScale==null) data.multiScale=dock.view.timeScale();
    };
    data.stopAt=10;
    return data;
  });
  async function shot(name) {
    const path=join(output,'game-density-'+name+'.png');
    const frame=await page.evaluate(data => {
      const dock=window.acornDock,s=dock.state();
      return { t:s.t,calls:Number(document.querySelector('#view-stats').textContent.match(/\d+/)[0]),
        enemies:s.enemies.length,phase:s.phase,scale:dock.view.timeScale(),peakCalls:data.peak };
    },events);
    report.frames[name]=frame;
    console.log(name,frame);
    return page.screenshot({path, timeout:20000});
  }
  await page.waitForFunction(()=>window.acornDock.state().t>=10,undefined,{polling:100,timeout:25000});
  await shot('opening');
  // Change only the in-memory practice wave. The sim builds the tower, moves
  // the ants, fires, resolves damage and emits its regular event batch.
  await page.evaluate(async data => {
    const { WAVES }=await import('/src/data/waves.js'), { MAP }=await import('/src/data/map.js');
    const dock=window.acornDock, first=WAVES[0][0], groups=first.groups, start=MAP.heroStart;
    try {
      const plot=MAP.plots.find(p=>p.id==='N3'), angle=Math.atan2(plot.pad[0]-plot.x,plot.pad[1]-plot.z);
      first.groups=[{enemy:'ant',path:'N',count:48,interval:.15,delay:10,elite:false}];
      MAP.heroStart=[plot.x+1.55*Math.sin(angle),plot.z+1.55*Math.cos(angle)];
      dock.jump(1);
    } finally {first.groups=groups; MAP.heroStart=start;}
    dock.sim.cmd({type:'skipIntro'});
    data.stopAt=0;
    data.blast=data.multi=null;
    const render=dock.view.render;
    let selected=false;
    dock.view.render=()=>{
      render();
      const s=dock.state();
      if (!selected && s.hero.padPlotId==='N3') selected=dock.sim.cmd({type:'select',plotId:'N3',family:'cannon'}).ok;
      if (s.towers[0]?.type==='cannon' && s.towers[0].level===1) dock.sim.cmd({type:'upgrade',plotId:'N3'});
      if (s.towers[0]?.level>=2 && s.hero.x>s.plots.find(p=>p.id==='N3').padX-1.7) dock.ui.move.x=-1;
      else dock.ui.move.x=0;
      if (!data.keepOffer && s.phase==='perk') dock.sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0});
    };
    data.stopAt=7;
    window.resumeCapture();
  },events);
  await page.waitForFunction(()=>window.acornDock.state().t>=7,undefined,{polling:100,timeout:22000});
  const idleImages=[];
  for(let i=0;i<5;i++){
    if(i) await page.evaluate(()=>window.advanceCapture(.125));
    const state=await page.evaluate(()=>window.acornDock.state().enemies.length);
    if(state) throw new Error('Idle capture contains enemies');
    idleImages.push(await shot('idle-'+i));
  }
  report.idleChanges=await page.evaluate(async frames=>{
    let previous;
    const diff=[];
    for(const encoded of frames){
      const img=new Image();
      img.src='data:image/png;base64,'+encoded;
      await img.decode();
      const c=document.createElement('canvas'); c.width=img.width;c.height=Math.round(img.height*.71);
      const ctx=c.getContext('2d');ctx.drawImage(img,0,-Math.round(img.height*.17));
      const next=ctx.getImageData(0,0,c.width,c.height).data;
      if(previous){
        let changes=0;
        for(let i=0;i<next.length;i+=4)
          if(Math.max(Math.abs(next[i]-previous[i]),Math.abs(next[i+1]-previous[i+1]),Math.abs(next[i+2]-previous[i+2]))>10) changes++;
        diff.push(100*changes/(next.length/4));
      }
      previous=next;
    }
    return diff;
  },idleImages.map(im=>im.toString('base64')));
  await events.evaluate(data=>{data.stopAt=10.82;window.resumeCapture();});
  await page.waitForFunction(()=>window.acornDock.state().t>=10.82,undefined,{polling:80,timeout:15000});
  await shot('burrow-swarm');
  await events.evaluate(data=>{data.stopAt=0;data.watch=true;window.resumeCapture();});
  await page.waitForFunction(data=>data.blast,events,{polling:100,timeout:25000});
  await page.evaluate(()=>window.advanceCapture(1/30));
  await shot('cannon');
  await events.evaluate(data=>{
    const dock=window.acornDock, s=dock.state(), view=dock.view;
    view.update(s,0,0);
    const kick={...view.worldToScreen(s.hero.x,1,s.hero.z)};
    view.setSettings({shake:false});view.update(s,0,0);
    const steady=view.worldToScreen(s.hero.x,1,s.hero.z);
    data.cannonShake=Math.hypot(kick.x-steady.x,kick.y-steady.y);
    view.setSettings({shake:true});view.update(s,0,0);
    data.savedBlast=data.blast;
    data.blast=null;
    if (!data.multi) {
      // Ignore further single impacts while looking for the first real multi-kill.
      data.watch=false;
      const render=window.acornDock.view.render;
      window.acornDock.view.render=()=>{render();if(data.multi)window.freezeCapture();};
      window.resumeCapture();
    }
  });
  await page.waitForFunction(data=>data.multi,events,{polling:100,timeout:25000});
  await page.evaluate(async()=>{for(let i=0;i<5;i++)await window.advanceCapture(.04);});
  await shot('multikill');
  report.cannonMultiCount=await events.evaluate(data=>data.multi.count);
  // In the same held practice scene, charge the available action and use its
  // normal command path. No synthetic view events or changes to disk saves.
  await events.evaluate(async data=>{
    const dock=window.acornDock,s=dock.state();
    s.hero.ult=1;s.hero.ultReady=true;
    if(!dock.sim.cmd({type:'ult'}).ok)throw new Error('Practice ult unavailable');
    for(let i=0;i<12;i++)await window.advanceCapture(1/30);
    const e=data.impact;
    if(!e)throw new Error('No recorded ult impact');
    data.framing={...dock.view.worldToScreen(e.x,.5,e.z)};
    const view=dock.view;
    view.update(s,0,0);
    const shaken={...view.worldToScreen(s.hero.x,1,s.hero.z)};
    view.setSettings({shake:false});view.update(s,0,0);
    const steady=view.worldToScreen(s.hero.x,1,s.hero.z);
    data.impactShake=Math.hypot(shaken.x-steady.x,shaken.y-steady.y);
    view.setSettings({shake:true});view.update(s,0,0);view.render();
  });
  await shot('ult');
  await events.evaluate(async data=>{
    const dock=window.acornDock,s=dock.state();
    data.keepOffer=true;
    if(s.phase!=='perk')s.hero.xp=s.hero.xpNext;
    for(let i=0;i<4;i++)await window.advanceCapture(.035);
    const overlay=document.querySelector('[data-screen="perk"]');
    data.perkHidden=!!overlay && getComputedStyle(overlay).visibility==='hidden';
  });
  await shot('level');
  await events.evaluate(async data=>{
    for(let i=0;i<8;i++)await window.advanceCapture(.04);
    const overlay=document.querySelector('[data-screen="perk"]');
    data.perkVisible=!!overlay && !overlay.hidden && getComputedStyle(overlay).visibility==='visible';
  });
  Object.assign(report,await events.evaluate(d=>({blast:d.savedBlast,cannonShakePx:d.cannonShake,lastMulti:d.multi,multiScale:d.multiScale,
    ultImpact:d.impact,framing:d.framing,impactShakePx:d.impactShake,
    perkHiddenDuringBurst:d.perkHidden,perkVisibleAfterBurst:d.perkVisible,peakCalls:d.peak})));
  console.log(JSON.stringify(report,null,2));
  await writeFile(join(output,'game-density-metrics.json'),JSON.stringify(report,null,2));
}
process.once('exit', () => { stopTree(browserServer?.process()); stopTree(server); });
process.once('SIGINT', () => process.exit(130));
process.once('SIGTERM', () => process.exit(143));
try {
  // Keep Vite's temporary dependencies in the capture directory on this shared checkout.
  await writeFile(config, `import project from ${JSON.stringify(pathToFileURL(join(root, 'vite.config.js')).href)};
export default { ...project, cacheDir: ${JSON.stringify(join(temp, 'cache'))}, server: { hmr: false, watch: null }, optimizeDeps: { entries: ['index.html'] } };`);
  server = spawn('cmd.exe', ['/d', '/c', 'npx.cmd', '--no-install', 'vite', '--port', '5182', '--strictPort',
    '--configLoader', 'native', '--config', config], { cwd: root, windowsHide: true, stdio: 'inherit' });
  let ready = false;
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw new Error('Vite exited with ' + server.exitCode);
    ready = await fetch(url, { signal: AbortSignal.timeout(700) }).then(r => r.ok, () => false);
    if (ready) break;
    await delay(200);
  }
  if (!ready) throw new Error('Vite startup timed out');
  if (compact) {
    const resource = await machineState();
    if (resource !== 'OK') throw new Error('Resource monitor: '+resource);
    deadline = setTimeout(()=>process.exit(124),165000);
  }
  browserServer = await chromium.launchServer({ headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  browser = await chromium.connect(browserServer.wsEndpoint());
  const readability = process.argv.includes('--readability');
  const density=process.argv.includes('--density');
  const scenes = compact ? [['compact',390,844,'chapter=1&nosave&stats&seed=7',[]]] :
    density ? [['density',390,844,'chapter=1&nosave&stats&fixed&seed=7',[]]] : readability ? [
    ['portrait', 390, 844, 'bot=good&nosave&speed=4&seed=7', []],
    ['chapter5', 390, 844, 'chapter=5&nosave&speed=3&seed=7', []],
  ] : [
    ['portrait', 390, 844, 'bot=good&nosave&speed=4&seed=7', [20, 60]],
    ['landscape', 1366, 768, 'bot=good&nosave&speed=4&seed=7', [20, 60]],
    ['chapter5', 1366, 768, 'chapter=5&bot=good&nosave&stats', [30]],
  ];
  for (const [label, width, height, query, times] of scenes) {
    if (process.argv.includes('--phone-review') && label === 'landscape') continue;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    // Hold the presented frame while Chromium takes the screenshot. The counters,
    // camera projection, damage canvas and HUD then all refer to the same frame.
    await page.addInitScript(() => {
      const next = requestAnimationFrame.bind(window), held = [];
      let frozen = false, presented=0, offset=0;
      window.requestAnimationFrame = fn => next(time => { if (frozen) held.push(fn); else { presented=time-offset;fn(presented); } });
      window.freezeCapture = () => { frozen = true; };
      window.advanceCapture = async seconds => {
        await new Promise(resolve=>next(resolve));
        presented+=seconds*1000;
        for (const fn of held.splice(0)) fn(presented);
      };
      window.resumeCapture = () => {
        if(frozen) offset=performance.now()-presented;
        frozen = false;
        for (const fn of held.splice(0)) window.requestAnimationFrame(fn);
      };
    });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(url + '/?' + query, { waitUntil: 'domcontentloaded' });
    if (compact) {
      await page.waitForSelector('.ag-overlay[data-screen="intro"]:not([hidden]) .ag-briefing',{timeout:60000});
      await captureCompactMap(page);
    } else await page.waitForFunction(() => window.acornDock?.state()?.t > 0, undefined, { timeout: 60000 });
    if(density) await captureDensity(page);
    if (readability) await captureReadability(page, label === 'chapter5' ? 5 : 1);
    if (!readability && label === 'chapter5') await page.evaluate(() => {
      window.shotPeak = 0;
      const el = document.querySelector('#view-stats');
      const record = () => { window.shotPeak = Math.max(window.shotPeak, Number(el.textContent.match(/\d+/)?.[0])); };
      new MutationObserver(record).observe(el, { childList: true });
      record();
    });
    const start = Date.now();
    for (const time of times) {
      await delay(Math.max(0, time * 1000 - Date.now() + start));
      if (errors.length) throw new Error(errors.join('\n'));
      await capture(page, label + '-' + time + 's');
      if (label === 'portrait' && time === 20) {
        const hit = await page.waitForFunction(() => {
          const dock = window.acornDock, s = dock.state();
          return s.enemies.some(e => {
            if (e.hitT > 0.065) return false;
            const p = dock.view.worldToScreen(e.x, e.y + 0.7, e.z);
            return p.onScreen && p.x > 30 && p.x < innerWidth - 30 && p.y > innerHeight * 0.48 && p.y < innerHeight * 0.8;
          });
        }, undefined, { timeout: 18000 }).catch(e => { if (e.name !== 'TimeoutError') throw e; });
        if (hit) await capture(page, 'portrait-hit');
      }
    }
    if (!readability && label === 'chapter5') {
      const overview=page.getByRole('button',{name:'전체 보기',exact:true,pressed:false});
      if (await overview.isVisible()) await overview.click();
      await delay(1600);
      await capture(page, 'chapter5-overview');
      await page.keyboard.press('Tab');
      await delay(1800);
      await captureCombat(page);
    }
    if (errors.length) throw new Error(errors.join('\n'));
    await page.close();
  }
} finally {
  clearTimeout(deadline);
  try {
    stopTree(browserServer?.process());
    await browserServer?.close();
  }
  finally {
    stopTree(browserServer?.process());
    stopTree(server);
    await rm(temp, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
  }
}

// ---- 3.4.0 the endless forest's shots ----
// Each scene: a save to resume (a 3.3.0 fixture, or the k37 one moved to the start of wave k), and what to do: play on at sim speed until a
// forest event, then shots at so many seconds of game time after it (a frame clock, below), each after an optional camera look.
async function springShots(only, out, sizes = [[390, 844]]) {
  const { createServer } = await import('vite');
  const { readFile } = await import('node:fs/promises');
  const { goodRun } = await import('./spring-boards.mjs');
  const { createSim } = await import('../src/sim/index.js');
  const { createBot } = await import('../src/sim/bot.js');
  const want = name => !only || only.includes(name);
  const ew = goodRun(2, true), we = want('brief-we') ? goodRun(13, true) : null;
  if (!ew.waiting) throw new Error('seed 2: the good bot did not reach the waiting save');
  // A 1부 save after its first wave starts, as the game keeps one (the wave checkpoint).
  const story = (() => {
    const sim = createSim({ seed: 1, manualUpgrade: true }), s = sim.state, bot = createBot(sim, { seed: 1, skill: 'good' });
    for (let i = 0; !sim.checkpoints.wave; i++) {
      if (s.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
      bot.tick(0.1);
      for (let k = 0; k < 6; k++) sim.step(1 / 60);
      if (i > 60000) throw new Error('no 1부 wave checkpoint');
    }
    return sim.save();
  })();
  const k130 = JSON.parse(await readFile(join(root, 'tests', '_fixtures', 'endless-360-k130.json'), 'utf8'));
  const KEYS = { spring: 'acorn-guard-spring-v1', story: 'acorn-guard-save-v1', endless: 'acorn-guard-endless-v1' };
  const scenes = [
    { name: 'none', store: {} },
    { name: 'resume', store: { spring: ew.boards[2] } },
    { name: 'waiting', store: { spring: ew.waiting }, wipe: true },
    { name: 'full', store: { spring: ew.waiting, story, endless: k130 } },
    { name: 'brief-ew', store: { spring: ew.boards[2] }, brief: true },
    ...we ? [{ name: 'brief-we', store: { spring: we.boards[2] }, brief: true }] : [],
  ].filter(scene => want(scene.name));
  await mkdir(out, { recursive: true });
  const server = await createServer({ root, logLevel: 'error', configFile: join(root, 'vite.config.js'),
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
  await server.listen();
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  const executablePath = process.env.AG_CHROMIUM || undefined;
  const browser = await chromium.launch({ headless: true, ...(executablePath && { executablePath }),
    args: process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const failures = [];
  try {
    for (const [width, height] of sizes) for (const scene of scenes) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: width < 800, isMobile: width < 800 });
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.addInitScript(entries => { try { for (const [key, raw] of entries) localStorage.setItem(key, raw); } catch {} },
        Object.entries(scene.store).map(([kind, save]) => [KEYS[kind], JSON.stringify(save)]));
      await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
      await page.locator('.ag-overlay[data-screen="title"] .ag-logo-img').waitFor({ state: 'visible', timeout: 60000 });
      const take = async name => {
        const path = join(out, name + '-' + width + 'x' + height + '.png');
        await page.screenshot({ path, timeout: 60000 });
        console.log(path);
      };
      // The page and the panel: neither may scroll.
      const scrolls = () => page.evaluate(() => [document.scrollingElement, document.querySelector('.ag-overlay'), document.querySelector('.ag-panel')]
        .filter(Boolean).map(e => [e.className || e.tagName, e.scrollHeight, e.clientHeight]).filter(([, h, c]) => h > c + 1));
      if (!scene.brief) {
        await delay(400);
        await take('title-' + scene.name);
        const over = await scrolls();
        if (over.length) failures.push(scene.name + ' ' + width + 'x' + height + ' scrolls: ' + JSON.stringify(over));
      }
      if (scene.wipe) {
        await page.locator('.ag-spring-wait button').click();
        await page.locator('.ag-overlay[data-screen="replaceSpring"]').waitFor();
        await delay(300);
        await take('wipe');
      }
      if (scene.brief) {
        await page.locator('.ag-overlay[data-screen="title"] button[data-initial]').click();
        await page.locator('.ag-overlay[data-screen="intro"]:not([hidden]) .ag-briefing').waitFor({ timeout: 120000 });
        await delay(1500);
        const road = await page.evaluate(() => document.querySelector('.ag-briefing .ag-road')?.getBoundingClientRect().top ?? null);
        console.log(scene.name, width + 'x' + height, 'first road row top', road === null ? 'none' : Math.round(road) + ' px');
        await take(scene.name);
      }
      if (errors.length) failures.push(scene.name + ': ' + errors.join('\n'));
      await page.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }
  if (failures.length) throw new Error(failures.join('\n'));
}

async function endlessShots(only, out, sizes = [[360, 780], [1280, 720]]) {
  const { createServer } = await import('vite');
  const { readFile } = await import('node:fs/promises');
  const fixture = async name => JSON.parse(await readFile(join(root, 'tests', '_fixtures', 'endless-330-' + name + '.json'), 'utf8'));
  const { ENDLESS, DT } = await import('../src/data/constants.js');
  const OFF = ENDLESS.offset;
  // 3.7.0: from any wave-start save (the clock moves a minute a wave from the save's own wave, which is k37's 3.4.0 rule for that fixture).
  const movedTo = (save, k) => {
    const next = structuredClone(save), cp = next.checkpoints.wave, from = cp.wave.next - OFF;
    Object.assign(cp.wave, { latest: OFF + k - 1, latestIndex: k - 2, next: OFF + k });
    cp.waveStart = { called: false, bonus: 0 }; cp.skippedCountdown = 0;
    cp.endless = { current: k - 1, wave: k - 1 }; next.run.endlessBest = Math.max(next.run.endlessBest, k - 1);
    cp.tick += (k - from) * 3600; cp.t = cp.tick * DT;
    return next;
  };
  const k37 = await fixture('k37-start');
  const k130 = JSON.parse(await readFile(join(root, 'tests', '_fixtures', 'endless-360-k130.json'), 'utf8'));
  const saveArg = process.argv.find(a => a.startsWith('--save='))?.slice(7);
  const [savePath, saveK] = saveArg ? saveArg.split('@') : [];
  const own = savePath ? JSON.parse(await readFile(savePath, 'utf8')) : null;
  const scenes = [
    { name: 'k1', save: await fixture('k1-build'), shots: [['k1', 2.5]] },
    // [name, seconds after the event (the change itself plays once the card pick is done), a place for the camera to look at first, 3.7.0: words
    // the notice strip must show, in place of the seconds (it runs on the page's own timers, not this frame clock, so a band is waited for)]
    { name: 'k24', save: await fixture('k24-countdown'), until: 'forestHold', shots: [['k24-hold', 1.2]],
      then: { until: 'forestShift', shots: [['k25-shift', 0.7], ['k25-shift-late', 1.6], ['k25-countdown', 5, [7, -37]]] }, overview: 'k25-overview' },
    { name: 'k31', save: movedTo(k37, 30), until: 'forestShift', shots: [['k31-move', 0.5], ['k31-after', 4.5, [-17, -21]]] },
    { name: 'k49', save: movedTo(k37, 48), until: 'forestShift', shots: [['k49-open', 0.8], ['k49-after', 4.5, [-7, 18]]], overview: 'k49-overview' },
    { name: 'k55', save: movedTo(k37, 54), until: 'forestShift', shots: [['k55-move', 0.6], ['k55-north', 6, [-15, -22]], ['k55-south', 10, [10, 10]]] },
    { name: 'k97', save: movedTo(k37, 97), shots: [['k97', 2.5], ['k97-southeast', 6, [17, 18]]], overview: 'k97-overview' },
    { name: 'zone25', save: await fixture('k24-countdown'), until: 'zoneEnter', shots: [['k25-band', 0, null, '솔숲에 들어왔어요'], ['k25-resin-chip', 3]] },
    { name: 'winter', save: movedTo(k130, 126), shots: [['k126-omens', 2.5]], then: { until: 'waveStart', shots: [['k126-wave', 3]] } },
    { name: 'festival', save: movedTo(k130, 145), until: 'festival',
      shots: [['k145-festival', 0, null, '잔치'], ['k145-crate', 3.5, [-1, 5]], ['k145-sign', 8, [0, 2]]] },
    // A saved wave start loads in its countdown: the forecast and its chips.
    ...own ? [{ name: 'save', save: saveK ? movedTo(own, Number(saveK)) : own, shots: [['save-k' + (saveK ?? own.checkpoints.wave.wave.next - OFF), 1.5]] }] : [],
  ].filter(scene => !only || only.includes(scene.name));
  await mkdir(out, { recursive: true });
  // --game=dir shoots another checkout (an exported 3.3.0, say) with this tool; the saves are 3.3.0 ones either way.
  const game = process.argv.find(a => a.startsWith('--game='))?.slice(7) ?? root;
  const server = await createServer({ root: game, logLevel: 'error', configFile: join(game, 'vite.config.js'),
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
  await server.listen();
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  const executablePath = process.env.AG_CHROMIUM || undefined;
  const browser = await chromium.launch({ headless: true, ...(executablePath && { executablePath }),
    args: process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const report = [];
  try {
    for (const [width, height] of sizes) for (const scene of scenes) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.addInitScript(raw => { try { localStorage.setItem('acorn-guard-endless-v1', raw); } catch {} }, JSON.stringify(scene.save));
      // A frame clock: every presented frame is 1/60 s for the game, however long a software GL takes to draw it, so a shot "1.4 s into the
      // change" is that far into the dig and the camera's look on any machine.
      await page.addInitScript(() => {
        const realNow = performance.now.bind(performance), next = requestAnimationFrame.bind(window);
        let base = null, frames = 0, lastReal = -1;
        performance.now = () => base === null ? realNow() : base + frames * 1000 / 60;
        window.requestAnimationFrame = fn => next(real => {
          base ??= realNow();
          if (real !== lastReal) { lastReal = real; frames++; }
          fn(base + frames * 1000 / 60);
        });
        window.shotClock = () => frames / 60;
      });
      const after = seconds => page.evaluate(() => window.shotClock()).then(from =>
        page.waitForFunction(at => window.shotClock() >= at, from + seconds, { timeout: 600000, polling: 50 }));
      await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: /끝없는 숲 이어 하기/ }).click({ timeout: 60000 });
      await page.waitForFunction(() => window.acornDock?.state()?.mode === 'endless', undefined, { timeout: 60000 });
      // The briefing comes up a beat after the resume (later on a wide screen); start once it is there, or once the run is already going.
      const go = page.getByRole('button', { name: '확인하고 시작' });
      for (let i = 0; i < 100; i++) {
        if (await go.isVisible().catch(() => false)) { await go.click(); break; }
        if (i > 20 && await page.evaluate(() => window.acornDock.state().phase !== 'chapterIntro')) break;
        await delay(100);
      }
      await page.waitForFunction(() => window.acornDock.state().phase !== 'chapterIntro', undefined, { timeout: 30000 });
      const take = async name => {
        const path = join(out, name + '-' + width + 'x' + height + '.png');
        await page.screenshot({ path, timeout: 60000 });
        const s = await page.evaluate(() => { const s = window.acornDock.state(); return { k: s.wave.next - 48, open: s.openPaths.join(','), phase: s.phase, nextIn: s.wave.nextIn }; });
        report.push({ path, ...s });
        console.log(path, JSON.stringify(s));
      };
      // Play on at sim speed until the forest event, handing every event to the view and the HUD as the game would. The saves' towers hold
      // the waves; the player only keeps the run going (perk picks, readying, calling the next wave near the end of a countdown).
      const until = type => page.evaluate(async type => {
        const dock = window.acornDock, sim = dock.sim, view = dock.view, ui = dock.ui, s = sim.state;
        dock.speed(0.05);
        // The forest's change plays once no panel covers the field (view/forest.js), so a card pick that comes with it is taken too.
        let seen = false;
        for (let i = 0; i < 400000; i++) {
          if (seen && s.phase !== 'perk') { sim.setMove(0, 0); dock.speed(1); return i; }
          if (s.phase === 'perk') sim.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: 0 });
          else if (s.phase === 'build') sim.cmd({ type: 'ready' });
          else if (s.phase === 'countdown' && s.wave.canCall && s.wave.nextIn !== null && s.wave.nextIn < 3) sim.cmd({ type: 'callWave' });
          sim.step(1 / 60);
          const events = sim.drainEvents();
          if (events.length) { view.handle(events); ui.handle(events); }
          if (events.some(e => e.type === type)) seen = true;
        }
        dock.speed(1);
        throw new Error('no ' + type);
      }, type);
      const play = async step => {
        if (step.until) await until(step.until);
        let clock = 0;
        for (const [name, at, look, words] of step.shots) {
          // A strip's words are waited for at once: a frame of a big board takes long enough in software GL for a 3.6 s notice to pass in a few.
          if (words) await page.waitForFunction(w => document.querySelector('.ag-notice-slot')?.textContent.includes(w), words, { timeout: 120000, polling: 20 });
          else if (look) {
            await after(at - clock - 1.5);
            await page.evaluate(([x, z]) => window.acornDock.view.look(x, z, 3), look);
            await after(1.5);
          } else await after(at - clock);
          clock = at;
          await take(name);
        }
      };
      await after(0.8);
      await play(scene);
      if (scene.then) await play(scene.then);
      if (scene.overview) {
        const overview = page.getByRole('button', { name: '전체 보기', exact: true, pressed: false });
        if (await overview.isVisible().catch(() => false)) {
          await overview.click();
          await after(2.2);
          await take(scene.overview);
        }
      }
      if (errors.length) throw new Error(scene.name + ': ' + errors.join('\n'));
      await page.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }
  // One report per run, named for what it took, so a partial rerun does not overwrite an earlier one.
  const tag = [only?.join('+'), sizes.length === 1 && sizes[0].join('x')].filter(Boolean).join('-');
  await writeFile(join(out, 'endless-shots' + (tag ? '-' + tag : '') + '.json'), JSON.stringify(report, null, 2));
}
