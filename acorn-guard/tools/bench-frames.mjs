import { chromium } from 'playwright';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Run against a Vite production output. The seek uses the shipped bot and simulation.
// Each cell gets a fresh browser context and starts auto quality with empty tab storage.
const args=process.argv.slice(2);
const [dist, label, campaign='release', devices='desktop,phone', chapters='3,5,7,8'] =
  args.filter(arg=>arg!=='--timing-only');
const profiling = !args.includes('--timing-only');
if (!dist || !label) throw Error('Pass dist, output label, campaign (merge/release), devices and chapters');
// 3.4.0: a chapter may also be an endless scene, k<wave> (k24, k100): the 3.3.0 save tests/_fixtures/endless-330-k<wave>-*.json resumed through
// the title's 끝없는 숲 이어 하기 (so any build that reads 3.3.0 saves, 3.3.0 itself included, plays the same board), sought to 20 s into that wave.
const scenes=chapters.split(',');
if (!['merge','release'].includes(campaign) || devices.split(',').some(d=>!['desktop','phone'].includes(d)) ||
    scenes.some(ch=>!['3','5','7','8'].includes(ch) && !/^k\d+$/.test(ch))) throw Error('Unknown campaign, device or chapter');
const game = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(game, 'tools/out/frame-pass', label);
// Off Windows (no resource monitor, no D3D11) the bench runs as it can: a software GL, no monitor rows. Compare builds on one machine only.
const windows = process.platform==='win32';
const monitor = process.env.AG_MONITOR || (windows ? 'E:/workspace/resmon/logs/status.json' : null);
const fixtures = resolve(game,'tests/_fixtures');
const endlessSave = async ch => {
  const name=(await readdir(fixtures)).find(f=>f.startsWith('endless-330-'+ch+'-') && f.endsWith('.json'));
  if (!name) throw Error('No endless fixture for '+ch);
  return readFile(resolve(fixtures,name),'utf8');
};
// Thirty bot and simulation steps per second during the seek. The last twelve seconds and
// the measured window run through the shipping animation loop at player speed.
const seekSteps = campaign==='merge' ? {3:4950,5:5760,7:4890,8:4980} : {3:4530,5:5640,7:5310,8:3330};
const port = 5196, url = 'http://127.0.0.1:'+port;
const status = async () => {
  if (!monitor) return {state:'OK',cpu_pct:null,agent_browser_procs:0};
  const row = JSON.parse((await readFile(monitor, 'utf8')).replace(/^\uFEFF/,''));
  if (row.state!=='OK') throw Error('Resource monitor '+JSON.stringify(row));
  return row;
};
function kill(child) {
  if (!child?.pid || child.exitCode!==null || child.signalCode) return;
  if (windows) spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});
  else child.kill('SIGKILL');
}
const quantiles = values => {
  const sorted = values.toSorted((a,b)=>a-b);
  return [.5,.95,.99].map(p=>+sorted[Math.ceil(sorted.length*p)-1]?.toFixed(2));
};
let server,browserServer,inProcess;
try {
  await status();
  if (await fetch(url).then(()=>true,()=>false)) throw Error('Preview port in use');
  await mkdir(output,{recursive:true});
  if (windows) {
    const npx=resolve(dirname(process.execPath),'node_modules/npm/bin/npx-cli.js');
    server=spawn(process.execPath,[npx,'--no-install','vite','preview','--host','127.0.0.1',
      '--port',String(port),'--strictPort','--outDir',resolve(dist)],{cwd:game,windowsHide:true,stdio:'inherit'});
  } else {
    const {preview}=await import('vite');
    inProcess=await preview({root:game,configFile:resolve(game,'vite.config.js'),logLevel:'error',
      build:{outDir:resolve(dist)},preview:{host:'127.0.0.1',port,strictPort:true}});
  }
  for(let i=0;!await fetch(url).then(r=>r.ok,()=>false);i++) {
    if(i>100 || server && server.exitCode!==null) throw Error('Preview failed');
    await wait(200);
  }
  // Windows: the browser's temp files beside the results. (Elsewhere the singleton socket's path would outgrow its limit.)
  if (windows) {
    const tmp=resolve(output,'temp');
    await mkdir(tmp,{recursive:true});
    process.env.TMPDIR=process.env.TEMP=process.env.TMP=tmp;
  }
  const initial=await status();
  if(initial.agent_browser_procs) throw Error('Shared browser slot occupied');
  browserServer=await chromium.launchServer({executablePath:process.env.AG_CHROMIUM || chromium.executablePath(),headless:true,
    args:windows ? ['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--disable-software-rasterizer']
      : ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const browser=await chromium.connect(browserServer.wsEndpoint());
  for(const device of devices.split(',')) for(const scene of scenes) {
    const endless=scene.startsWith('k') ? +scene.slice(1) : 0, ch=endless ? 0 : +scene;
    const idle=await status(),phone=device==='phone',seed=ch===8 && campaign!=='merge' ? 23 : 11;
    const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1720,height:907},
      deviceScaleFactor:phone?3:1,isMobile:phone,hasTouch:phone});
    try {
      const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
      if(endless) await page.addInitScript(raw=>{try{localStorage.setItem('acorn-guard-endless-v1',raw);}catch{}},await endlessSave(scene));
      await page.addInitScript(()=>{
        window.__THREE_DEVTOOLS__=new EventTarget();
        __THREE_DEVTOOLS__.addEventListener('observe',({detail})=>{if(detail.isWebGLRenderer)window.benchRenderer=detail;});
        window.longEntries=[];
        new PerformanceObserver(list=>longEntries.push(...list.getEntries().map(e=>[e.startTime,e.duration])))
          .observe({type:'longtask',buffered:true});
      });
      if(endless) {
        // The title, then the saved forest: resume it and start past its briefing, as a player does.
        await page.goto(url+'/');
        await page.getByRole('button',{name:/끝없는 숲 이어 하기/}).click({timeout:90000});
        await page.waitForFunction(()=>window.acornDock?.state()?.mode==='endless',null,{timeout:90000});
        const go=page.getByRole('button',{name:'확인하고 시작'});
        for(let i=0;i<100;i++) {
          if(await go.isVisible().catch(()=>false)) {await go.click();break;}
          if(i>20 && await page.evaluate(()=>window.acornDock.state().phase!=='chapterIntro')) break;
          await wait(100);
        }
      } else await page.goto(url+'/?bot=good&chapter='+ch+'&seed='+seed);
      await page.waitForFunction(()=>window.benchRenderer && window.acornDock?.state()?.t>0,null,{timeout:90000});
      const setup=await page.evaluate(async ({ch,index,endless,windows})=>{
        const dock=window.acornDock,renderer=window.benchRenderer,gl=renderer.getContext();
        const debug=gl.getExtension('WEBGL_debug_renderer_info'),gpu=gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
        if(windows && (!/D3D11|Direct3D11/i.test(gpu) || /swiftshader|warp|basic render/i.test(gpu))) throw Error('Unexpected GPU '+gpu);
        if(endless) await dock.bot(true,'good');
        const {createBot}=await import(performance.getEntriesByType('resource').find(e=>/\/bot-[\w-]+\.js$/.test(e.name)).name);
        if(!endless) await dock.jump(ch);
        const sim=dock.sim,bot=createBot(sim,{skill:'good'});
        if(endless) {
          // To 8 s into endless wave `endless` (the live loop's 12 s follow, so the window opens 20 s in).
          const target=sim.state.wave.next,s=sim.state;
          let begun=null;
          for(let i=0;i<200000 && (begun===null || s.t<begun+8);i++){
            bot.tick(1/30);
            sim.step(1/30);
            sim.drainEvents();
            if(begun===null && s.wave.latest>=target) begun=s.t;
          }
          if(begun===null) throw Error('Wave '+target+' never started');
          await dock.bot(true,'good');
        } else for(let i=0;i<index-360;i++){
          bot.tick(1/30);
          sim.step(1/30);
          sim.drainEvents();
        }
        const s=sim.state, start=s.t+12,view=dock.view,ui=dock.ui;
        const rows=[],work={};
        for (const [obj,key,id] of [[view,'update','update'],[ui,'update','ui'],[sim,'step','sim']]) {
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
        return {start,gpu,multidraw:!!gl.getExtension('WEBGL_multi_draw'),towers:s.towers.length,wave:s.wave.latest,open:s.openPaths.length};
      },{ch,index:seekSteps[ch],endless,windows});
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:phone?4:1});
      if(profiling) {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval',{interval:1000});
      }
      // A software GL draws a few frames a second, and the game clock takes at most 3 steps a frame: give the 12 s lead its time.
      await page.waitForFunction(start=>window.acornDock.state().t>=start,setup.start,{polling:100,timeout:windows ? 60000 : 600000});
      const load=[await status()];
      const heap0=await cdp.send('Runtime.getHeapUsage');
      if(profiling) await cdp.send('Profiler.start');
      const start=await page.evaluate(()=>{window.collect=true;return performance.now();});
      for(let i=0;i<5;i++){await wait(1990);load.push(await status());}
      const end=await page.evaluate(()=>{window.collect=false;return performance.now();});
      const profile=profiling && (await cdp.send('Profiler.stop')).profile;
      const heap1=await cdp.send('Runtime.getHeapUsage');
      const data=await page.evaluate(([a,b])=>({rows,long:longEntries.filter(([t,d])=>t>=a && t<b && d>50),
        // 3.0.10: the rung (view/tiers.js) is remembered in localStorage.
        level:(()=>{try{return JSON.parse(localStorage.getItem('acorn-guard-tier-3-'+(matchMedia('(pointer: coarse)').matches?'mobile':'desktop')))?.rung;}catch{return null;}})(),
        dpr:benchRenderer.getPixelRatio(),shadow:benchRenderer.shadowMap.enabled}),[start,end]);
      const key=device+'-'+scene,r=data.rows;
      if(errors.length) throw Error(key+' '+errors.join('\n'));
      if(r.length<2 || r.at(-1).t===r[0].t) throw Error('Missing live frames '+key);
      const summary={key,...setup,frames:r.length,wallMs:end-start,interval:quantiles(r.slice(1).map((f,i)=>f.wall-r[i].wall)),
        long:data.long.length,heapMiB:+((heap1.usedSize-heap0.usedSize)/1048576).toFixed(1),
        cpu:load.map(r=>r.cpu_pct),preCpu:idle.cpu_pct,level:data.level,dpr:data.dpr,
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
  await inProcess?.close();
}
