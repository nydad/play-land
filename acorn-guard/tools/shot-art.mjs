import { spawn,spawnSync } from 'node:child_process';
import { mkdir,mkdtemp,readFile,rm } from 'node:fs/promises';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const standard=['hero','enemies','bosses','towers','barn','props','projectiles'];
const allowed=new Set([...standard,'sling','cannon','fountain','hive','shroom','mirror','lantern','tree']);
const sections=process.argv.length>2?process.argv.slice(2):standard;
for(const section of sections) if(!allowed.has(section)) throw new Error('Unknown gallery section '+section);
const status=JSON.parse((await readFile('E:/workspace/resmon/logs/status.json','utf8')).replace(/^\uFEFF/,''));
if(status.state!=='OK')throw new Error('Resource monitor state is '+status.state);
const url='http://127.0.0.1:5181',output=join(root,'tools','out');
await mkdir(output,{recursive:true});
const cacheDir=await mkdtemp(join(output,'art-vite-'));
let browser,browserServer,server,tail='',startupError;
function stopTree(child) {
  if(!child?.pid||child.exitCode!==null||child.signalCode!==null)return;
  spawnSync('taskkill',['/T','/F','/PID',String(child.pid)],{windowsHide:true,stdio:'ignore'});
}
function stop(){stopTree(browserServer?.process());stopTree(server);}
process.once('SIGINT',()=>process.exit(130));process.once('SIGTERM',()=>process.exit(130));process.once('exit',stop);
try {
  if(await fetch(url,{signal:AbortSignal.timeout(700)}).then(()=>true,()=>false))throw new Error('Port 5181 already has a server');
  const serve=`import {createServer} from 'vite';
    const server=await createServer({configFile:false,cacheDir:process.argv[1],
      optimizeDeps:{entries:['art.html']},server:{host:'127.0.0.1',port:5181,strictPort:true}});
    await server.listen();`;
  server=spawn(process.execPath,['--input-type=module','-e',serve,cacheDir],{cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe']});
  server.once('error',err=>{startupError=err;});
  for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>{tail=(tail+chunk).slice(-3000);});
  let ready=false;
  for(let attempt=0;attempt<100;attempt++){
    if(startupError)throw startupError;
    if(server.exitCode!==null)throw new Error('Vite exited: '+tail);
    ready=await fetch(url+'/art.html',{signal:AbortSignal.timeout(1000)}).then(r=>r.ok,()=>false);
    if(ready)break;
    await delay(200);
  }
  if(!ready)throw new Error('Vite startup timed out: '+tail);
  browserServer=await chromium.launchServer({headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
  browser=await chromium.connect(browserServer.wsEndpoint());
  const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  for(const section of sections){
    await page.goto(url+'/art.html?shot='+section+(process.env.ART_BATCH_PREVIEW==='1'?'&batch=1':''),{waitUntil:'domcontentloaded'});
    try {await page.locator('canvas[data-ready="'+section+'"]').waitFor({timeout:45000});}
    catch(err){throw new Error(errors.join('\n')||err.message);}
    await delay(2000);
    if(errors.length)throw new Error(errors.join('\n'));
    await page.screenshot({path:join(output,'art-'+section+'.png'),timeout:45000});
    console.log('art-'+section+'.png');
  }
} finally {
  stop();
  await browserServer?.close();
  await rm(cacheDir,{recursive:true,force:true,maxRetries:3,retryDelay:150});
}
