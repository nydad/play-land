// node tools/bench-horde.mjs --before=<archived acorn-guard directory> [--verify]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

async function load(src) {
  const { practiceSim } = await import(new URL('game/practice.js', src));
  const { TUNING } = await import(new URL('data/tuning.js', src));
  const { MAP } = await import(new URL('data/map.js', src));
  return { practiceSim, TUNING, MAP };
}

function field(env, seed, count, verify) {
  const species = ['beetle','raccoon','mole','hedgehog','ladybug','mouse','crow','snail','caterpillar','ant','weasel','ladybug'];
  const paths = ['N','E','W','S'];
  const groups = species.map((enemy, i) => ({
    enemy, path:paths[i % 4], count:Math.floor(count/species.length) + Number(i < count%species.length),
    delay:i%3 * 0.1, interval:0.03, elite:i===0,
  }));
  const data = { WAVES:Array.from({length:5}, () => [{groups}]), TUNING:{
    ...env.TUNING, countMul:Array(5).fill(1), chapterHpMul:Array(5).fill(verify ? 5 : 1000), xpBase:1e10,
  } };
  if (!verify) {
    // The fixed-size timing window needs all scheduled animals to survive.
    // Campaign lane HP caps for ants/mice and a bonus toad would change its size.
    data.TUNING.roadFactor={};
    data.jackpots=false;
  }
  const sim = env.practiceSim(5, { data, seed, manualUpgrade:true, nearTowers:true });
  if (sim.state.phase === 'chapterIntro') assert.ok(sim.cmd({type:'skipIntro'}).ok);
  assert.ok(sim.cmd({type:'callWave'}).ok);
  sim.state.barn.hp = sim.state.barn.maxHp = 1e8;
  return sim;
}

function commandAt(sim, tick) {
  if (tick === 480 || tick === 1120) {
    // Cast beside a live column, exercising both density choosers at horde size.
    const target = sim.state.enemies.find(e => !e.boss);
    if (target) Object.assign(sim.state.hero, { x:target.x, z:target.z, ult:1, ultReady:true, honeyCd:0 });
    assert.ok(sim.cmd({type:'honey'}).ok);
    assert.ok(sim.cmd({type:'ult'}).ok);
  }
  if (tick === 730) assert.ok(sim.cmd({type:'rally'}).ok);
}

function transcript(env, seed) {
  const sim = field(env, seed, 250, true), states = createHash('sha256'), events = createHash('sha256');
  const roads = new Set();
  let eventCount = 0;
  for (let i=0; i<1500; i++) {
    commandAt(sim,i);
    assert.equal(sim.step(1/60), 1);
    const batch = sim.drainEvents();
    for (const event of batch) if (event.type === 'spawn') roads.add(event.pathId);
    eventCount += batch.length;
    events.update(JSON.stringify(batch));
    states.update(JSON.stringify(sim.state));
  }
  states.update(JSON.stringify(sim.save()));
  assert.deepEqual([...roads].sort(), ['E','N','S','W']);
  return { seed, eventCount, events:events.digest('hex'), states:states.digest('hex') };
}

function measure(env, count) {
  const sim = field(env, 11, count, false), times = [];
  for (let i=0; i<440; i++) {
    const t = performance.now();
    assert.equal(sim.step(1/60),1);
    const elapsed = performance.now()-t;
    sim.drainEvents();
    if (i >= 140) {
      assert.equal(sim.state.enemies.length, count);
      times.push(elapsed);
    }
  }
  return times;
}

const arg = process.argv.slice(2).find(arg => arg.startsWith('--before='));
const current = await load(new URL('../src/', import.meta.url));
const before = arg && await load(new URL('src/', pathToFileURL(resolve(arg.slice(9))+'/')));
if (process.argv.includes('--verify')) {
  assert.ok(before, 'Pass --before=<archived acorn-guard directory> for verification');
  assert.equal(JSON.stringify(current.MAP), JSON.stringify(before.MAP));
  for (const seed of [3,11,47]) {
    const baseline = transcript(before,seed), actual = transcript(current,seed);
    assert.deepEqual(actual,baseline);
    console.log(JSON.stringify(actual));
  }
} else {
  for (const count of [150,250,300]) {
    const versions = before ? [['before',before],['after',current]] : [['current',current]];
    const samples = new Map(versions.map(([name]) => [name,[]]));
    for (let rep=0; rep<7; rep++) {
      for (const [name,env] of versions) {
        const times = measure(env,count);
        if (rep) samples.get(name).push(...times);
      }
      versions.reverse();
    }
    for (const [name,times] of samples) {
      times.sort((a,b)=>a-b);
      console.log(`${name} ${count} animals / ${times.length} ticks: median ${times[times.length>>1].toFixed(4)} ms, p95 ${times[Math.floor(times.length*0.95)].toFixed(4)} ms`);
    }
  }
}
