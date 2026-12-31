// Node-only inventory. Includes hidden parts and repeat builds of every key.
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import * as art from './index.js';
import { EVOLVED_FAMILIES, EVOLVED_FORMS } from './evolved-table.js';

const families = ['sling','cannon','trap','fountain','hive','shroom','mirror','dandelion','scarecrow'];
const levels = [[1,null],[2,null],[3,null],[4,'A'],[5,'A'],[4,'B'],[5,'B']];
const props = [
  'mapleOrange','mapleRed','mapleYellow','pine','bush','rock','mushroom','bigMushroom',
  'leafPile','fence','barricade','hut','windmill','flowers','lantern','bunting','stump',
  'log','burrow','grownBurrow','grownBurrow3','grownBurrow4','grownBurrow5','burrowSkull','burrowFlagN','burrowFlagE','burrowFlagW','burrowFlagS','burrowTotem','stage','cloudPuff',
];
const surfaces = new Set();
console.log('asset                              meshes    materials    limit');
function meshes(model) {
  const result = [];
  (model.root ?? model).traverse(node => { if (node.isMesh) result.push(node); });
  return result;
}
function inspect(key, build, limit) {
  const first = build(), second = build();
  const a = meshes(first), b = meshes(second);
  assert.ok(a.length > 0 && a.length <= limit, key);
  assert.equal(a.length,b.length,key);
  for (let i=0; i<a.length; i++) {
    assert.notEqual(a[i],b[i],key);
    assert.equal(a[i].geometry,b[i].geometry,key);
    assert.equal(a[i].material,b[i].material,key);
    assert.ok(!Array.isArray(a[i].material),key);
    if (a[i].isSkinnedMesh) {
      assert.notEqual(a[i].skeleton,b[i].skeleton,key);
      a[i].skeleton.bones.forEach((bone,j) => assert.notEqual(bone,b[i].skeleton.bones[j],key));
    }
    surfaces.add(a[i].material);
  }
  for (const [name,part] of Object.entries(first.parts ?? {})) {
    assert.ok(part?.isObject3D && second.parts[name]?.isObject3D,key+'/'+name);
    assert.notEqual(part,second.parts[name],key+'/'+name);
  }
  const materialCount = new Set(a.map(m => m.material)).size;
  console.log(key.padEnd(34),String(a.length).padStart(4),String(materialCount).padStart(12),String(limit).padStart(8));
}
for (const family of families) for (const [level,branch] of levels) {
  inspect(['tower',family,level,branch].filter(Boolean).join(':'),()=>art.makeTower(family,level,branch),3);
}
for (const family of EVOLVED_FAMILIES) for (const form of [null, ...Object.keys(EVOLVED_FORMS).filter(id => EVOLVED_FORMS[id].family === family)])
  inspect('evolved:'+(form??family), ()=>art.makeEvolved(family,form,form?EVOLVED_FORMS[form].level:1),2);
for (const boss of ['boar','moleking','crowking','kingbeetle','bear','antking','frostfox','owl','hedgeking']) inspect('boss:'+boss,()=>art.makeBoss(boss),5);
for (const [key,build,limit] of [
  ['hero',art.makeHero,6],['barn',art.makeBarn,6],['pad',art.makePad,3],['crate',art.makeCrate,3],['plot',art.makePlotBase,3],
]) inspect(key,build,limit);
for (const prop of props) for (let v=0; v<3; v++) inspect('prop:'+prop+':'+v,()=>art.makeProp(prop,v),3);

const enemies = ['mouse','weasel','ant','soldierAnt','snail','snail_cracked','raccoon','mole','mound','crow','caterpillar','butterfly','glider','glider_spread','beetle','hedgehog','hedgehog_ball','ladybug','toad','hare','skunk','bat','bat_down',
  'dungBeetle','snowball','worm','waterDeer','badger','treeFrog','frogSac'];
const items = ['pinecone','rapid','sniper','chestnut','mortar','spike','jet','bee','hornet','trap','trapFlip','trapCarpet','leafBundle','ultCone','acornCoin','goldCoin','puff','fluff','seednet','straw','squirrel'];
for (const type of enemies) assert.equal(art.makeEnemyGeometry(type).geometry,art.makeEnemyGeometry(type).geometry,type);
// 3.5.0 the snowball and the frog's throat sac are balls of radius .5 centred at (0,.5,0), so the view spins and scales them about that
// centre: the bottom pole still sits at the origin once the shape is grounded, so nothing hangs below it and the centre is where it was built.
for (const type of ['snowball','frogSac']) {
  const pos = art.makeEnemyGeometry(type).geometry.attributes.position;
  let pole = false;
  for (let i=0; i<pos.count && !pole; i++) pole = Math.abs(pos.getX(i)) < 1e-6 && Math.abs(pos.getY(i)) < 1e-6 && Math.abs(pos.getZ(i)) < 1e-6;
  assert.ok(pole, type+' is a ball centred at (0,.5,0)');
}
// Every new guest stays inside the old animals' triangle budget (the soldier ant's 992 is the most).
for (const type of ['dungBeetle','snowball','worm','waterDeer','badger','treeFrog','frogSac']) assert.ok(art.makeEnemyGeometry(type).geometry.index.count / 3 <= 1000, type+' triangles');
for (const kind of items) assert.equal(art.makeProjectileGeometry(kind),art.makeProjectileGeometry(kind),kind);
assert.equal(art.makeCrownGeometry(),art.makeCrownGeometry());
assert.equal(art.makePlateGeometry(),art.makePlateGeometry());
const barnSize = new Box3().setFromObject(art.makeBarn().root,true).getSize(new Vector3());
console.log('\nBarn size (m), X/Y/Z:',barnSize.toArray().map(n=>n.toFixed(2)).join(' / '));
console.log('Shared rig/prop materials:',surfaces.size);
console.log('Cache identity and budgets OK, including all '+enemies.length+' enemy shapes, '+items.length+' items, the crown and the armour plates.');
