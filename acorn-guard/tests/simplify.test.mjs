import test from 'node:test';
import assert from 'node:assert/strict';
import { previewLog, queenTargets } from '../src/sim/combat.js';
import { initWorld, nearestOnRoute, routes } from '../src/sim/world.js';
import { LOGROLL } from '../src/data/constants.js';

test('nearest road point respects a cutoff inside a segment', () => {
  const route=routes({paths:[{id:'N',points:[[0,0],[10,0],[10,10]]}]}).get('N');
  assert.deepEqual(nearestOnRoute(route,13,9),{at:19,dist:3});
  assert.deepEqual(nearestOnRoute(route,13,9,15),{at:15,dist:5});
  assert.deepEqual(nearestOnRoute(route,13,9,0),{at:0,dist:Infinity});
});

// 3.6.0 (was 'log aim keeps the first near-tied segment within reach', the road beside the hero): the log is thrown at a walker within
// LOGROLL.throwReach m of the hero, measured to its centre; a walker exactly that far is in reach, one a hair further is not.
test('log aim measures the throw\'s reach to a walker\'s centre, the edge itself in reach', () => {
  const {throwReach,lead}=LOGROLL, delta=0.5e-9;
  for (const gap of [throwReach,throwReach+delta]) {
    const c={data:{MAP:{paths:[{id:'N',points:[[0,0],[40,0]]}],burrows:[]}},mob:new WeakMap()};
    initWorld(c);
    const walker={id:1,type:'mouse',pathId:'N',d:20,x:20,z:0,size:0.4,hp:10,maxHp:10};
    c.mob.set(walker,{route:c.paths.get('N')}); c.grid.add(walker);
    const hero={x:20,z:gap,ultReady:true};
    c.s={phase:'wave',chapter:3,openPaths:['N'],hero,logs:[]};
    previewLog(c);
    if (gap>throwReach) { assert.equal(hero.logPreview,null); continue; }
    const {x,z,...aim}=hero.logPreview;
    assert.deepEqual(aim,{pathId:'N',at:20+lead,id:1,boss:false,count:1});
    assert.ok(Math.abs(x-20-lead)<1e-9 && z===0);
  }
});

test('a queen keeps the best three eligible targets in each mode, breaking ties by id', () => {
  const paths = [
    {id:'N', points:[[0,0],[0,20]]}, {id:'E', points:[[10,0],[10,30]]},
  ];
  const c = {data:{MAP:{paths,burrows:[]}}};
  initWorld(c);
  function add(id, x, d, maxHp, extra) {
    c.grid.add({id, x, d, maxHp, z:0, pathId:'N', size:0.4, hp:maxHp, ...extra});
  }
  add(9, 3, 11, 100);
  add(5, 4, 11, 100);
  add(7, 7, 24, 70, {pathId:'E'});
  add(1, 5, 3, 120, {pathId:'E'});
  add(3, 8, 4, 200, {flying:true});
  add(4, 3, 18, 300, {hidden:true});
  add(2, 1, 15, 300); // Inside the minimum range even with its body radius.
  add(6, 2, 11, 60);
  add(8, 3, 12, 140, {hp:0});
  add(10, 3, 11, 100, {hidden:true,revealed:true});

  const tower = {x:0, z:0, range:12}, base = {bees:3, minRange:2, air:false};
  for (const [mode, ids] of Object.entries({first:[7,5,6], last:[1,5,6], strong:[1,5,9], close:[6,9,10]})) {
    tower.targetMode = mode;
    assert.deepEqual(queenTargets(c,tower,base).map(e=>e.id), ids, mode);
  }
  tower.targetMode = 'strong';
  assert.deepEqual(queenTargets(c,tower,{...base, bees:1, air:true}).map(e=>e.id), [3]);
});
