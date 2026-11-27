import test from 'node:test';
import assert from 'node:assert/strict';
import { validateData } from '../tools/validate-data.mjs';
import { ENEMIES } from '../src/data/enemies.js';
import { TOWERS, TOWER_ORDER } from '../src/data/towers.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { PERKS } from '../src/data/perks.js';
import { ENEMY_INTRO } from '../src/data/text.js';
import { ENDLESS } from '../src/data/constants.js';
import { TUNING } from '../src/data/tuning.js';

test('production map, waves, chapters, perks, copy and tuning satisfy the content validator',()=>{
  assert.deepEqual(validateData(),[]);
});
test('story tuning respects horde, HP, economy and per-wave spawn limits',()=>{
  for (const [key,lo,hi] of [['countMul',1,2.6],['intervalMul',0.6,1.2],['coinMul',0.6,1.2],
    ['chapterHpMul',0.6,2.5],['bossHpMul',0.5,3]]) {
    assert.equal(TUNING[key].length,5,key);
    for (const value of TUNING[key]) assert.ok(value>=lo && value<=hi,key+' '+value);
  }
  WAVES.forEach((chapter,i)=>chapter.forEach((wave,w)=>{
    const last=Math.max(...wave.groups.map(g=>{
      const count=ENEMIES[g.enemy].boss?g.count:Math.max(1,Math.round(g.count*TUNING.countMul[i]));
      return g.delay+(count-1)*g.interval*TUNING.intervalMul[i];
    }));
    const lo=[20,30,30,30,40][i],hi=[40,55,55,55,70][i]*1.3;
    assert.ok(last>=lo-1e-8 && last<=hi+1e-8,'ch'+(i+1)+' wave '+(w+1)+' last spawn '+last);
  }));
});
test('all authored enemy and family references resolve to the production catalogs',()=>{
  function enemy(id,where) { assert.ok(Object.hasOwn(ENEMIES,id),where+' references '+id); }
  function tower(id,where) { assert.ok(Object.hasOwn(TOWERS,id),where+' references '+id); }
  assert.deepEqual([...TOWER_ORDER].sort(),Object.keys(TOWERS).sort());
  for (const ch of CHAPTERS) {
    enemy(ch.boss,'chapter '+ch.id);
    for (const id of ch.newEnemies) enemy(id,ch.name);
    for (const id of ch.unlock) tower(id,ch.name);
  }
  for (const [i,wave] of WAVES.flat().entries()) for (const g of wave.groups) enemy(g.enemy,'wave '+(i+1));
  for (const id of [...ENDLESS.bosses,...Object.keys(ENEMY_INTRO)]) enemy(id,'boss rotation / introduction');
  for (const [id,e] of Object.entries(ENEMIES)) if (e.ability.summon) enemy(e.ability.summon,id);
  function effect(e,id) {
    if (e.kind==='towerStat' && e.family!=='all') tower(e.family,id);
    if (e.kind==='multi') e.effects.forEach(child=>effect(child,id));
  }
  for (const p of PERKS) {
    p.tags.forEach(id=>tower(id,p.id));
    effect(p.effect,p.id);
  }
});
