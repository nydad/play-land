import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { TOWERS } from '../src/data/towers.js';
import { BoxGeometry, Color, Matrix4, MeshBasicMaterial, Scene } from 'three';
import { Layer } from '../src/view/instances.js';

test('instance colors survive growth, skipped uploads and a mutable beam tint',()=>{
  const geometry=new BoxGeometry(), material=new MeshBasicMaterial();
  const layer=new Layer(new Scene(),geometry,material,1), matrix=new Matrix4();
  const tint=new Color(0xff0000);
  layer.add(matrix,0xffffff);
  layer.add(matrix,tint);
  layer.flush();
  const attr=layer.mesh.instanceColor;
  // A hidden layer can submit a shorter prefix before the renderer uploads it.
  layer.add(matrix,0x00ff00);
  layer.flush();
  assert.equal(attr.updateRanges[0].count,6);
  attr.clearUpdateRanges();
  const version=attr.version;
  layer.add(matrix,0x00ff00);
  layer.flush();
  assert.equal(attr.version,version);
  tint.setHex(0x0000ff);
  layer.add(matrix,0x00ff00);
  layer.add(matrix,tint);
  layer.flush();
  const result=new Color();
  layer.mesh.getColorAt(1,result);
  assert.equal(result.getHex(),0x0000ff);
  layer.dispose();geometry.dispose();material.dispose();
});

test('phone loop loads once, caps catch-up and high refresh, and holds covered or hidden scenes',()=>{
  execFileSync(process.execPath,['--no-warnings','--experimental-vm-modules',fileURLToPath(new URL('./phone-loop.mjs',import.meta.url))]);
});
test('light tower tags and single-family comparisons match the full panel at every level',()=>{
  const save=practiceSim(5,{seed:17}).save(), cp=save.checkpoints.wave;
  for (let level=1;level<=5;level++) {
    for (const tower of cp.towers) {
      tower.level=level;
      if (level<5) { delete tower.levelRoll; tower.starUps=[]; tower.ordinary=0; }
      tower.branch=level>=4?'A':null;
      tower.branchId=tower.branch ? TOWERS[tower.type].branches[tower.branch].id : null;
    }
    const sim=createSim({save});
    assert.equal(sim.state.towers.length,cp.towers.length);
    for (const t of sim.state.towers) {
      const tag=sim.towerTag(t.id), info=sim.towerInfo(t.id);
      for (const field of ['level','family','dps','nextCost','paid','starCost','starDue','starLevel','yieldPerWave'])
        assert.equal(tag[field],info[field],t.type+' '+level+' '+field);
      assert.equal(tag.branchPending,!!info.branchChoice);
      for (const field of ['dps','dpsGain','yieldPerWave']) assert.equal(tag.next?.[field],info.next?.[field]);
      for (const o of sim.buildOptions(t.plotId)) assert.equal(sim.buildPerHundred(t.plotId,o.family),o.perHundred);
    }
  }
});
