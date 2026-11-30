import test from 'node:test';
import assert from 'node:assert/strict';
import { treeLine } from '../src/ui/tray.js';
import { practiceSim } from '../src/game/practice.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';

test('tree cards show harvest, whole-wave payback and the shorter remaining season',()=>{
  assert.equal(treeLine(0,8,60,8),'지금 수확 0 → 다음 수확 8개 · 본전까지 8웨이브');
  assert.equal(treeLine(8,18,51,5),'지금 수확 8 → 다음 수확 18개 · 본전까지 6웨이브 · 남은 5웨이브 안에 본전을 못 찾아요');
});

test('practice plants a single tree on the orchard supplied by the map',()=>{
  const plots=MAP.plots.filter(p=>!p.orchard || p.chapter===1).map(p=>p.orchard ? {...p,id:'grove'} : p);
  const sim=practiceSim(CHAPTERS.length,{data:{MAP:{...MAP,plots}},seed:1});
  assert.deepEqual(sim.state.towers.filter(t=>t.type==='tree').map(t=>t.plotId),['grove']);
});
