import { chromium } from 'playwright';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Run against a Vite production output. The seek uses the shipped bot and simulation.
// Each cell gets a fresh browser context and starts auto quality with empty tab storage.
const args=process.argv.slice(2);
const [dist, label, campaign='release', devices='desktop,phone', chapters='3,5,7,8'] =
  args.filter(arg=>!arg.startsWith('--'));
const profiling = !args.includes('--timing-only');
const player = args.includes('--player');
if (!dist || !label) throw Error('Pass dist, output label, campaign (merge/release), devices and chapters');
if (!['merge','release'].includes(campaign) || devices.split(',').some(d=>!['desktop','phone'].includes(d)) ||
    chapters.split(',').some(ch=>!['3','5','7','8'].includes(ch))) throw Error('Unknown campaign, device or chapter');
const game = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(game, 'tools/out/frame-pass', label);
const monitor = process.env.AG_MONITOR || 'E:/workspace/resmon/logs/status.json';
// Thirty bot and simulation steps per second during the seek. The last twelve seconds and
// the measured window run through the shipping animation loop at player speed.
const seekSteps = campaign==='merge' ? {3:4950,5:5760,7:4890,8:4980} : {3:4530,5:5640,7:5310,8:3330};
const port = 5196, url = 'http://127.0.0.1:'+port;
const status = async () => {
  // The Windows monitor briefly removes the old snapshot when publishing a new one.
  let snapshot;
  for (let attempt=0; ; attempt++) {
    try { snapshot=await readFile(monitor,'utf8'); break; }
    catch (error) {
      if (error.code!=='ENOENT' || attempt===5) throw error;
      await wait(50);
    }
  }
  const row = JSON.parse(snapshot.replace(/^\uFEFF/,''));
  if (row.state!=='OK') throw Error('Resource monitor '+JSON.stringify(row));
  return row;
};
function kill(child) {
  if (child?.pid && child.exitCode===null && !child.signalCode)
    spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});
}
const quantiles = values => {
  const sorted = values.toSorted((a,b)=>a-b);
  return [.5,.95,.99].map(p=>+sorted[Math.ceil(sorted.length*p)-1]?.toFixed(2));
};
let server,browserServer;
try {
  await status();
  if (await fetch(url).then(()=>true,()=>false)) throw Error('Preview port in use');
  await mkdir(output,{recursive:true});
  const npx=resolve(dirname(process.execPath),'node_modules/npm/bin/npx-cli.js');
  server=spawn(process.execPath,[npx,'--no-install','vite','preview','--host','127.0.0.1',
    '--port',String(port),'--strictPort','--outDir',resolve(dist)],{cwd:game,windowsHide:true,stdio:'inherit'});
  for(let i=0;!await fetch(url).then(r=>r.ok,()=>false);i++) {
    if(i>100 || server.exitCode!==null) throw Error('Preview failed');
    await wait(200);
  }
  const tmp=resolve(output,'temp');
  await mkdir(tmp,{recursive:true});
  process.env.TMPDIR=process.env.TEMP=process.env.TMP=tmp;
  const initial=await status();
  if(initial.agent_browser_procs) throw Error('Shared browser slot occupied');
  browserServer=await chromium.launchServer({executablePath:chromium.executablePath(),headless:true,
    args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--disable-software-rasterizer']});
  const browser=await chromium.connect(browserServer.wsEndpoint());
  for(const device of devices.split(',')) for(const ch of chapters.split(',').map(Number)) {
    const idle=await status(),phone=device==='phone',seed=ch===8 && campaign!=='merge' ? 23 : 11;
    const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1720,height:907},
      deviceScaleFactor:phone?3:1,isMobile:phone,hasTouch:phone});
    try {
      const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
      await page.addInitScript(()=>{
        window.__THREE_DEVTOOLS__=new EventTarget();
        __THREE_DEVTOOLS__.addEventListener('observe',({detail})=>{if(detail.isWebGLRenderer)window.benchRenderer=detail;});
        window.longEntries=[];
        new PerformanceObserver(list=>longEntries.push(...list.getEntries().map(e=>[e.startTime,e.duration])))
          .observe({type:'longtask',buffered:true});
      });
      await page.goto(url+'/?bot=good&chapter='+ch+'&seed='+seed);
      await page.waitForFunction(()=>window.benchRenderer && window.acornDock?.state()?.t>0,null,{timeout:90000});
      const setup=await page.evaluate(async ({ch,index,player})=>{
        const dock=window.acornDock,renderer=window.benchRenderer,gl=renderer.getContext();
        const debug=gl.getExtension('WEBGL_debug_renderer_info'),gpu=gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
        if(!/D3D11|Direct3D11/i.test(gpu) || /swiftshader|warp|basic render/i.test(gpu)) throw Error('Unexpected GPU '+gpu);
        const {createBot}=await import(performance.getEntriesByType('resource').find(e=>/\/bot-[\w-]+\.js$/.test(e.name)).name);
        await dock.jump(ch);
        const sim=dock.sim,bot=createBot(sim,{skill:'good'});
        for(let i=0;i<index-360;i++){
          bot.tick(1/30);
          sim.step(1/30);
          sim.drainEvents();
        }
        if (player) await dock.bot(false);
        const s=sim.state, start=s.t+12,view=dock.view,ui=dock.ui;
        const rows=[],work={};
        for (const [obj,key,id] of [[view,'update','update'],[view,'handle','update'],
          [ui,'measure','ui'],[ui,'update','ui'],[ui,'handle','ui'],[sim,'step','sim']]) {
          if (!obj[key]) continue;
          const original=obj[key];
          obj[key]=function(...args){
            const t=performance.now(),value=original.apply(this,args);
            work[id]=(work[id]||0)+performance.now()-t;
            return value;
          };
        }
        renderer.info.autoReset=false;
        const render=view.render;
        view.render=function(){
          renderer.info.reset();
          const t=performance.now();
          render.call(this);
          const {calls,triangles}=renderer.info.render;
          if(window.collect) rows.push({
            wall:document.timeline.currentTime, render:performance.now()-t, update:work.update||0,
            ui:work.ui||0, sim:work.sim||0, calls, triangles, animals:s.enemies.length, t:s.t, wave:s.wave.latest,
          });
          work.update=work.ui=work.sim=0;
        };
        window.rows=rows;
        return {start,player,gpu,multidraw:!!gl.getExtension('WEBGL_multi_draw'),towers:s.towers.length};
      },{ch,index:seekSteps[ch],player});
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:phone?4:1});
      if(profiling) {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval',{interval:1000});
      }
      await page.waitForFunction(start=>window.acornDock.state().t>=start,setup.start,{polling:100,timeout:60000});
      const load=[await status()];
      const heap0=await cdp.send('Runtime.getHeapUsage');
      if(profiling) await cdp.send('Profiler.start');
      const start=await page.evaluate(()=>{window.collect=true;return performance.now();});
      for(let i=0;i<5;i++){await wait(1990);load.push(await status());}
      const end=await page.evaluate(()=>{window.collect=false;return performance.now();});
      const profile=profiling && (await cdp.send('Profiler.stop')).profile;
      const heap1=await cdp.send('Runtime.getHeapUsage');
      const data=await page.evaluate(([a,b])=>({rows,long:longEntries.filter(([t,d])=>t>=a && t<b && d>50),
        level:sessionStorage.getItem('acorn-guard-auto-tier-2-'+(matchMedia('(pointer: coarse)').matches?'mobile':'desktop')),
        dpr:benchRenderer.getPixelRatio(),shadow:benchRenderer.shadowMap.enabled}),[start,end]);
      const key=device+'-'+ch,r=data.rows;
      if(errors.length) throw Error(key+' '+errors.join('\n'));
      if(r.length<2 || r.at(-1).t===r[0].t) throw Error('Missing live frames '+key);
      const summary={key,...setup,frames:r.length,wallMs:end-start,interval:quantiles(r.slice(1).map((f,i)=>f.wall-r[i].wall)),
        long:data.long.length,heapMiB:+((heap1.usedSize-heap0.usedSize)/1048576).toFixed(1),
        cpu:load.map(r=>r.cpu_pct),preCpu:idle.cpu_pct,shadow:data.shadow,level:data.level,dpr:data.dpr,
        peak:Math.max(...r.map(f=>f.animals)),...Object.fromEntries(['animals','calls','triangles','update','render','ui','sim'].map(k=>[k,quantiles(r.map(f=>f[k]))]))};
      if(profile) await writeFile(resolve(output,key+'.cpuprofile'),JSON.stringify(profile));
      await writeFile(resolve(output,key+'.json'),JSON.stringify({summary,load,heap0,heap1,...data}));
      console.log(JSON.stringify(summary));
    } finally {await ctx.close();}
  }
} finally {
  kill(browserServer?.process());
  await browserServer?.close().catch(()=>{});
  kill(server);
}
