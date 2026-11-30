import test from 'node:test';
import assert from 'node:assert/strict';
import { STAR } from '../src/data/constants.js';
import { TOWER_ORDER, TOWERS } from '../src/data/towers.js';
import { starPool, spinStar } from '../src/sim/luck.js';
import { model } from '../src/sim/towers.js';
import { random } from '../src/sim/world.js';
import { STAR_ICONS } from '../src/ui/stars.js';

// 3.0.9 (playtest: "강화시 보너스 강화 확율을 지금보다 2배"): the jackpot doubled from 3% to 6%; the 70% ordinary share is unchanged.
test('paid stars use disjoint 70/24/6 outcomes and jackpots roll power symbols', () => {
  assert.equal(STAR.jackpotChance,0.06); assert.equal(STAR.normalChance,0.70);
  for (const family of TOWER_ORDER) {
    const ordinary=STAR.pools[TOWERS[family].kind], trait=STAR.traits[family];
    const reel=starPool(family), regular=new Set(), jackpots=new Set();
    assert.deepEqual(reel,[...ordinary,trait]);
    assert.equal(STAR_ICONS[trait],family);
    for (let rng=0; rng<5000; rng++) {
      const draw=random({rng}), {result,jackpot}=spinStar({rng},family);
      assert.equal(jackpot,draw>=0.94);
      assert.equal(result===trait,draw>=0.70 && draw<0.94);
      assert.ok(reel.includes(result));
      if (result!==trait) (jackpot ? jackpots : regular).add(result);
    }
    assert.deepEqual(regular,new Set(ordinary));
    assert.deepEqual(jackpots,new Set(ordinary.filter(key=>key!=='refund')));
  }
});

test('seeded rolls without pity follow the 70/24/6 split',()=>{
  const c={rng:6402}, counts=[0,0,0];
  const samples=60000;
  for (let i=0;i<samples;i++) {
    const {result,jackpot}=spinStar(c,'hive');
    counts[jackpot ? 2 : result===STAR.traits.hive ? 1 : 0]++;
  }
  for (const [i,share] of [0.70,0.24,0.06].entries())
    assert.ok(Math.abs(counts[i]/samples-share)<0.006,JSON.stringify(counts));
});

test('repeated family traits strengthen the matching mechanic on both branches', () => {
  const measure={
    sling: b=>b.hunt.mul, cannon: b=>b.splash, trap: b=>b.traps,
    fountain: b=>b.wet, hive: b=>b.bees, shroom: b=>b.chains, mirror: b=>1/b.beam.rampTime,
  };
  const c={mods:{all:{}}};
  for (const family of TOWER_ORDER) {
    const trait=STAR.traits[family], amount=STAR.bonus[trait];
    for (const branch of ['A','B']) {
      const metric=ups=>measure[family](model(c,family,5,branch,0,1,ups));
      const base=metric([]);
      for (const count of [1,2,5]) {
        const actual=metric(Array(count).fill(trait));
        const expected=family==='mirror' ? base*(1+count*amount) : base+count*amount;
        assert.ok(Math.abs(actual-expected)<1e-7,family+' '+branch+' ×'+count);
      }
    }
  }
});

test('the fountain trait adds exactly its advertised seconds on top of paid growth',()=>{
  for(const branch of ['A','B']) for(const n of [1,5,9]) for(const jackpot of [false,true]) {
    const previous=Array(n-1).fill({result:'wetTime',jackpot:false});
    const wet=result=>model({mods:{all:{}}},'fountain',5,branch,0,1,[...previous,{result,jackpot}]).wet;
    assert.ok(Math.abs(wet('wetTime')-wet('refund')-STAR.bonus.wetTime*(jackpot?3:1))<1e-8);
  }
});
