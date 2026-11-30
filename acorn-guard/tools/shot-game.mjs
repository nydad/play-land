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
    await page.screenshot({ path, timeout: 45000 });
    console.log(path, sample);
  } finally {
    await page.evaluate(() => window.resumeCapture());
  }
}
async function captureCompactMap(page) {
  const framingFailures = [];
  // The render clock runs while the briefing holds the simulation clock at zero.
  await page.evaluate(()=>{
    window.orchardVisible=(caption,opening=false)=>{
      const sign=[...document.querySelectorAll('.ag-field-tag > b')].find(b=>b.textContent===caption &&
        b.checkVisibility({visibilityProperty:true,opacityProperty:true}));
      if (!sign) return false;
      const r=sign.getBoundingClientRect();
      if (!(r.width>0 && r.height>0 && r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight)) return false;
      if (!opening) return true;
      const panel=document.querySelector('.ag-overlay[data-screen="intro"]:not([hidden]) > .ag-panel');
      if (!panel || !panel.checkVisibility({visibilityProperty:true})) return false;
      const p=panel.getBoundingClientRect();
      return r.bottom<=p.top || r.top>=p.bottom || r.right<=p.left || r.left>=p.right;
    };
  });
  for (const [width,height] of [[390,844],[740,360]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>window.orchardVisible('나무 심는 곳',true),undefined,{polling:'raf',timeout:5000});
    await capture(page,'compact-intro-'+width);
  }
  await page.getByRole('button',{name:'확인하고 시작'}).click();
  await page.waitForFunction(()=>window.acornDock.state().t>0);
  await page.evaluate(()=>window.acornDock.speed(0.05));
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
        sign: window.orchardVisible('나무 심는 곳'),
        plots: MAP.plots.filter(p=>p.chapter===1 && screen(p.x,0,p.z) && screen(p.pad[0],0,p.pad[1])).map(p=>p.id),
      };
    });
    if (height===360) {
      const clearHealth=await page.evaluate(()=>{
        const reel=document.querySelector('.ag-star-reel.field'),health=document.querySelector('.ag-barn-pill');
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
    if (!frame.barn || !frame.mouth || !frame.sign || !['N3','T1'].every(id=>frame.plots.includes(id))) framingFailures.push(width);
  }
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
      sim.state.money=money; sim.step(1/60);
      if(!sim.state.hero.swapTowerId) throw Error('Stopping did not build the tower');
    },wallet);
    const tray=page.locator('.ag-tray.open');
    for(const [width,height] of [[390,844],[740,360]]) {
      await page.setViewportSize({width,height});
      await tray.locator('.ag-build-card[aria-pressed="true"]').waitFor();
      if(sheet==='build') await tray.locator('.ag-build-card[aria-pressed="true"] .ag-reason').waitFor();
      else await tray.getByRole('button',{name:/강화/}).waitFor();
      if(await tray.getByRole('button',{name:/짓기/}).count()) throw Error('Unexpected build button');
      await delay(400);
      await capture(page,'compact-'+sheet+'-sheet-'+width);
    }
  }
  await page.setViewportSize({width:390,height:844});
  for (const level of [1,2]) {
    await page.evaluate(async level => {
      const {MAP}=await import('/src/data/map.js'), sim=window.acornDock.sim, s=sim.state;
      const orchard=s.plots.find(p=>p.id==='T1');
      const angle=Math.atan2(orchard.padX-orchard.x,orchard.padZ-orchard.z);
      s.hero.x=orchard.x+1.55*Math.sin(angle);
      s.hero.z=orchard.z+1.55*Math.cos(angle);
      sim.step(.25); sim.step(.25);
      if (level===2) sim.cmd({type:'upgrade',plotId:'T1'});
      if (!s.towers.some(t=>t.id===orchard.towerId && t.type==='tree' && t.level===level)) throw new Error('Orchard interaction failed');
      [s.hero.x,s.hero.z]=MAP.heroStart;
      sim.step(.25);
    },level);
    await page.waitForFunction(level=>window.orchardVisible('도토리 나무 Lv'+level),level,{timeout:4000});
    await capture(page,'compact-orchard-lv'+level);
  }
  for (const chapter of [3,5]) {
    await page.evaluate(async ch => {
      const dock=window.acornDock;
      if (ch === 3) {
        dock.jump(1);
        dock.sim.cmd({type:'skipIntro'});
      }
      const sim=dock.sim, s=sim.state;
      dock.speed(1);
      // Stage completed chapters in this unsaved practice run. Construction,
      // chapter gifts, newly opened roads and retiring gates use the game commands.
      const posts=[['N3','sling'],['E3','trap'],['W3','trap'],['S2','shroom']];
      while (s.chapter < ch) {
        const [id,family]=posts[s.chapter-1], pad=s.plots.find(p=>p.id===id);
        s.phase='chapterClear';
        const angle=Math.atan2(pad.padX-pad.x,pad.padZ-pad.z);
        s.hero.x=pad.x+1.55*Math.sin(angle); s.hero.z=pad.z+1.55*Math.cos(angle);
        sim.setMove(0,0);
        sim.step(.15);
        sim.cmd({type:'select',plotId:id,family}); sim.step(.25);
        if (!s.towers.some(t=>t.id===pad.towerId && t.type===family)) throw new Error('Could not build on '+id);
        if (!sim.cmd({type:'nextChapter'}).ok) throw new Error('Chapter transition failed');
        sim.cmd({type:'skipIntro'});
      }
      const {MAP}=await import('/src/data/map.js');
      [s.hero.x,s.hero.z]=MAP.heroStart;
    },chapter);
    await page.waitForFunction(() => window.acornDock.state().phase==='build');
    await page.getByRole('button',{name:'대장 보기',pressed:true}).waitFor({timeout:3000});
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
    const ctx = document.querySelector('#fx2d').getContext('2d');
    const fillText = ctx.fillText.bind(ctx), labels = [];
    ctx.fillText = (label, ...args) => {
      const m = ctx.getTransform(), ratio = ctx.canvas.height / innerHeight;
      if (/\d\.\d/.test(label)) throw new Error('Fractional combat label: ' + label);
      if (m.e / ratio > 20 && m.e / ratio < innerWidth - 20 && m.f / ratio > innerHeight * 0.3 &&
          m.f / ratio < innerHeight * 0.85 && ctx.globalAlpha > 0.65) labels.push(label);
      return fillText(label, ...args);
    };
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
      labels.length = 0;
      render();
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
  const scenes = compact ? [['compact',390,844,'chapter=1&nosave&seed=7',[]]] :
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
