import test from 'node:test';
import assert from 'node:assert/strict';
import v8 from 'node:v8';
import vm from 'node:vm';
import { makeHero } from '../src/art/index.js';

// 3.1.3: makeHero().update runs every frame (tests/hero-looks.test.mjs has the looks themselves). It writes scalars on
// joints that exist already and creates nothing. This lives in its own file, so its own process: the heap reading is
// only meaningful when no earlier test has made the update's property loads polymorphic (each boxed double read is a heap
// number in the interpreter and baseline code, not a leak of the rig).
test('update() allocates nothing through every look, weather, pose and fever',()=>{
  const hero=makeHero();
  const params={speed:0,throwT:Infinity,cheering:false,onPad:false,t:0,heroStage:0,winter:false,snowCap:false,fever:false};
  const cycle=i=>{
    params.heroStage=(i>>5)%5;
    params.winter=(i>>3&1)===1;
    params.snowCap=(i>>4&1)===1;
    params.fever=(i>>6&1)===1;
    params.speed=(i&7)*.8;
    params.throwT=(i&15)*.02;
    params.cheering=(i&31)===0;
    params.t=i/60;
  };
  for (let i=0;i<30000;i++) {cycle(i);hero.update(1/60,params);}
  v8.setFlagsFromString('--expose-gc');
  const gc=vm.runInNewContext('gc');
  gc();
  const start=process.memoryUsage().heapUsed;
  // 300k updates: an object or array made per call would cost many MB.
  for (let i=0;i<300000;i++) {cycle(i);hero.update(1/60,params);}
  const grew=process.memoryUsage().heapUsed-start;
  assert.ok(grew<2*1024*1024,'heap grew by '+grew+' bytes');
});
