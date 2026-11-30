import test from 'node:test';
import assert from 'node:assert/strict';
import { STAR } from '../src/data/constants.js';
import { TOWER_ORDER, TOWERS } from '../src/data/towers.js';
import { starGain } from '../src/data/text.js';
import { starPool, spinStar } from '../src/sim/luck.js';
import { model } from '../src/sim/towers.js';
import { random } from '../src/sim/world.js';
import { starCaption, STAR_ICONS } from '../src/ui/stars.js';

test('paid stars use disjoint 70/27/3 outcomes and only ordinary symbols can jackpot', () => {
  for (const family of TOWER_ORDER) {
    const ordinary=STAR.pools[TOWERS[family].kind], trait=STAR.traits[family];
    const reel=starPool(family), regular=new Set(), jackpots=new Set();
    assert.deepEqual(reel,[...ordinary,trait]);
    assert.equal(STAR_ICONS[trait],family);
    for (let rng=0; rng<5000; rng++) {
      const draw=random({rng}), {result,jackpot}=spinStar({rng},family);
      assert.equal(jackpot,draw>=0.97);
      assert.equal(result===trait,draw>=0.70 && draw<0.97);
      assert.ok(reel.includes(result));
      if (result!==trait) (jackpot ? jackpots : regular).add(result);
    }
    assert.deepEqual(regular,new Set(ordinary));
    assert.deepEqual(jackpots,new Set(ordinary));
  }
});

test('repeated family traits strengthen the matching mechanic on both branches', () => {
  const measure={
    sling: b=>b.hunt.mul, cannon: b=>b.splash, tree: b=>b.waveBonus, trap: b=>b.traps,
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
    assert.equal(starCaption({result:trait,amount}), '특성! '+starGain(trait,amount));
  }
});
