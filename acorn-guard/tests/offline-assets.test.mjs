import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import config from '../vite.config.js';

test('the standalone worker precaches lazy chunks and reuses unchanged navigation responses', async()=>{
  const origin='https://example.test/forest/';
  const names=['index.html','assets/title-ab.js','assets/view-cd.js','assets/post-ef.js','assets/bot-ab.js','assets/game-cd.css'];
  let worker;
  config.plugins[0].generateBundle.handler.call({emitFile:a=>{worker=a;}},{},Object.fromEntries(names.map(n=>[n,{}])));
  assert.equal(worker.fileName,'sw.js');
  const listeners={}, stored=new Map();
  let network=0,writes=0,preloads=0;
  const key=input=>new URL(input.url ?? input,origin).href;
  const cache={
    async addAll(requests){for(const r of requests) stored.set(key(r),new Response('cached',{headers:{etag:'v1'}}));},
    async match(r){return stored.get(key(r))?.clone();},
    async put(r,v){writes++;stored.set(key(r),v);},
  };
  const self={location:new URL(origin),addEventListener:(name,fn)=>{listeners[name]=fn;},
    registration:{navigationPreload:{enable(){preloads++;}}},clients:{claim(){}}};
  vm.runInNewContext(worker.source,{self,URL,Request:class extends Request {constructor(url,init){super(key(url),init);}},
    caches:{open:async()=>cache,keys:async()=>[],match:r=>cache.match(r)},setTimeout:()=>{},
    fetch:async()=>{network++;return new Response('network');}});
  await new Promise(resolve=>listeners.install({waitUntil:resolve}));
  await new Promise(resolve=>listeners.activate({waitUntil:resolve}));
  assert.equal(preloads,1);
  for(const path of names.slice(1)) assert.ok(stored.has(key(path)),path);
  async function get(path,mode,preloadResponse) {
    const jobs=[];
    let answer;
    listeners.fetch({request:{method:'GET',url:key(path),mode},preloadResponse,
      waitUntil:p=>jobs.push(p),respondWith:p=>{answer=p;}});
    await Promise.all(jobs);
    return (await answer).text();
  }
  assert.equal(await get('assets/view-cd.js','cors'),'cached');
  const preload=etag=>Promise.resolve(new Response('preloaded',{headers:{etag}}));
  assert.equal(await get('?continue','navigate',preload('v1')),'preloaded');
  assert.equal(writes,0);
  await get('?continue','navigate',preload('v2'));
  assert.equal(writes,1);
  assert.equal(network,0);
});

// 3.7.0 숲의 한 해 관리자 판: the admin's deep-forest board (src/game/admin-boards, main.js adminBoard's import()) is its own chunk, admin-board, and
// neither worker precaches it: the standalone one leaves it out of ASSETS, the play land site's (hub/build.mjs NOT_PRECACHED) out of PRECACHE.
test('3.7.0 the admin board is its own chunk and no worker precaches it',async()=>{
  const {ADMIN_BOARD}=await import('../vite.config.js');
  const chunk=config.build.rollupOptions.output.manualChunks;
  assert.equal(chunk('/x/acorn-guard/src/game/admin-boards/endless-k130.json'),ADMIN_BOARD);
  assert.equal(chunk('/x/acorn-guard/src/game/save.js'),undefined);
  let worker;
  const names=['index.html','assets/title-ab.js','assets/'+ADMIN_BOARD+'-cd.js','assets/view-ef.js'];
  config.plugins[0].generateBundle.handler.call({emitFile:a=>{worker=a;}},{},Object.fromEntries(names.map(n=>[n,{}])));
  assert.match(worker.source,/const ASSETS = \["\.\/assets\/title-ab\.js","\.\/assets\/view-ef\.js"\];/);
  const hub=readFileSync(new URL('../../hub/build.mjs',import.meta.url),'utf8');
  const rules=vm.runInNewContext(hub.match(/^const NOT_PRECACHED = (\[.*\]);$/m)[1]);
  const skipped=file=>rules.some(rule=>rule.test(file));
  assert.equal(skipped('acorn-guard/assets/'+ADMIN_BOARD+'-cd.js'),true);
  for(const file of ['acorn-guard/assets/title-ab.js','acorn-guard/index.html','tuna-land/assets/admin-ab.js']) assert.equal(skipped(file),false,file);
  // The board loads only through main.js's import().
  const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
  assert.match(main,/await import\('\.\/game\/admin-boards\/endless-k130\.json'\)/);
});
