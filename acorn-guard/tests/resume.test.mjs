// 3.2.0 the owner: "이어가기 하거나 할때 도토리가 증가하지 않는 버그가있어". A durable purchase mid-wave (settleBoard) saves the wallet it left and a
// watermark of the income already in it; a resume used to withhold every acorn up to that watermark, so the wallet stood still for most of a wave.
// restore() now takes the owed sum off the restored wallet at once and withholds only what the wallet cannot cover.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';

const opts={seed:7,manualUpgrade:true,holdIntro:true,nearTowers:true,autoBuild:false};
function midWaveSave() {
  const sim=createSim(opts), bot=createBot(sim,{seed:7,skill:'normal'});
  sim.cmd({type:'autoBuild',on:false});
  for (let i=0;i<900;i++) { bot.tick(0.1); sim.step(0.1); }
  assert.equal(sim.state.phase,'wave');
  return JSON.parse(JSON.stringify(sim.save()));
}
function withWallet(save,money,owed) {
  const wave=save.checkpoints.wave;
  save.checkpoints.wave={...wave,money,prepaidIncome:(wave.income??0)+owed};
  return save;
}

test('이어가기 after a mid-wave purchase: the owed acorns come off the wallet and the wallet grows from the first kill', () => {
  const base=midWaveSave();
  const sim=createSim({...opts,save:withWallet(structuredClone(base),2000,500)});
  assert.equal(sim.state.money,1500);
  assert.equal(sim.owed,0);
  const bot=createBot(sim,{seed:7,skill:'normal'}); sim.cmd({type:'autoBuild',on:false});
  let grew=false;
  for (let i=0;i<300 && !grew;i++) { const before=sim.state.money; bot.tick(0.1); sim.step(0.1); if (sim.state.money>before) grew=true; }
  assert.ok(grew,'the wallet grows after the resume');
});

test('a wallet smaller than what is owed starts at 0 and only the rest is collected again, and a reload gives the same wallet', () => {
  const base=withWallet(midWaveSave(),300,500);
  const a=createSim({...opts,save:structuredClone(base)}), b=createSim({...opts,save:structuredClone(base)});
  assert.equal(a.state.money,0);
  assert.equal(a.owed,200);
  assert.equal(b.state.money,a.state.money);
  assert.equal(b.owed,a.owed);
});

test('a resume with nothing owed keeps the saved wallet', () => {
  const base=midWaveSave(), wave=base.checkpoints.wave;
  const sim=createSim({...opts,save:withWallet(structuredClone(base),wave.money,0)});
  assert.equal(sim.state.money,wave.money);
  assert.equal(sim.owed,0);
});
