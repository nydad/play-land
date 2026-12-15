// tools/endless-econ.mjs --band=median (M1 verify D8): gate 5's fall is judged on the distribution of the seeds' falls against a baseline's, the
// median within [median(base)-3, median(base)+12] and at most a quarter of the seeds holding to the end, while the per-seed fall band becomes a
// report line. And gate 5's pine line as D6 redefined it: the fire+cannon share in k25-48 at least the baseline's, the rebuilds reported.
// The rows here are made up so that every other line of the comparison passes, and the tool reads them with --summary.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const TOOL=resolve(import.meta.dirname,'../tools/endless-econ.mjs'), WAVES=130;
// One seed's rows to WAVES: its virtual barn falls at `fall` (null: it holds). Quick share of k49-120 30/72 (42%), a crate a wave, two rebuilds and
// a fire+cannon share of `pine`% in k25-48 (10% before), no leak, short leader lives, pay inside the 3.4.0 band.
function rows(seed,fall,pine=30) {
  return Array.from({length:WAVES},(_,i)=>{
    const k=i+1, dmg=k<25 ? {cannon:10,hive:90} : k<=48 ? {cannon:pine/2,fire:pine/2,hive:100-pine} : {hive:100};
    return {k,seed,t:k*30,kill:1000,luck:0,clear:0,crate:0,call:0,picked:3e5,stolen:0,kills:10,spawned:10,leaks:0,bites:0,starsBought:0,
      felled:1,quick:k%12<5 ? 1 : 0,falls:[],crates:1,sells:0,builds:0,rebuilds:k===30 || k===31 ? 1 : 0,dmg,pay:1000,wallet:0,spent:0,earned:0,
      towers:1,lv5:1,stars:10,topStars:10,topNext:0,topMax:null,topFamily:null,boardDps:1,ratio:1,field:0,marks:0,armed:10,vbarn:100,
      vEnd:fall!==null && k>=fall ? fall : null,bearPushes:0,leaderLife:10,playT:30,feverT:3,sec:0};
  });
}
function write(dir,name,falls,pine) {
  return falls.map((fall,i)=>{ const f=join(dir,`${name}-s${i+1}.jsonl`); writeFileSync(f,rows(i+1,fall,pine).map(r=>JSON.stringify(r)).join('\n')+'\n'); return f; });
}
const econ=(...args)=>spawnSync(process.execPath,[TOOL,...args],{encoding:'utf8'});

test('M1 D6, D8 endless-econ: --band=median judges the median fall and the seeds that hold (the per-seed bands only reported), and the pine line is fire+cannon against the baseline', () => {
  const dir=mkdtempSync(join(tmpdir(),'econ-band-'));
  try {
    const baseline=join(dir,'base.json');
    // Baseline falls 100, 102, 104, 106: median 103, band 100-115.
    const made=econ(`--summary=${write(dir,'base',[100,102,104,106]).join(',')}`,`--waves=${WAVES}`,`--writeBaseline=${baseline}`);
    assert.equal(made.status,0,made.stdout+made.stderr);
    const compare=(falls,...extra)=>econ(`--summary=${write(dir,'run',falls).join(',')}`,`--waves=${WAVES}`,`--baseline=${baseline}`,...extra);
    // The pine line: the same share as the baseline passes (rebuilds reported), less misses.
    const pine=compare([100,102,104,106]);
    assert.equal(pine.status,0,pine.stdout);
    assert.match(pine.stdout,/pine k25-48: fire\+cannon 30\.0% \(baseline 30\.0%, at least that\) ok; rebuilds per seed \(skill good, reported\) s1 2, s2 2, s3 2, s4 2/);
    const thin=econ(`--summary=${write(dir,'thin',[100,102,104,106],20).join(',')}`,`--waves=${WAVES}`,`--baseline=${baseline}`);
    assert.equal(thin.status,1);
    assert.match(thin.stdout,/baseline: 1 miss: pine fire\+cannon 20\.0% under the baseline's 30\.0% in k25-48/);
    // 95, 103, 112 and one held (131): seeds 1 and 4 leave their own bands, the median 107.5 is inside, one of four holds (at most one).
    const seedWise=compare([95,103,112,null]);
    assert.equal(seedWise.status,1,seedWise.stdout);
    assert.match(seedWise.stdout,/baseline: 2 misses: seed 1 fell at 95 outside \[97, 112\]; seed 4 fell at 131 outside \[103, 118\]/);
    assert.doesNotMatch(seedWise.stdout,/fall by the median/);
    const byMedian=compare([95,103,112,null],'--band=median');
    assert.equal(byMedian.status,0,byMedian.stdout);
    assert.match(byMedian.stdout,/fall by the median \(--band=median\), 4 seeds: baseline 103, run 107\.5, band 100-115 ok; held to the end 1 of 4 \(at most 1\) ok/);
    assert.match(byMedian.stdout,/ 95 +out /);
    assert.match(byMedian.stdout,/baseline: every line within its band/);
    // Two seeds hold: too many, and the median 125.5 is above the band.
    const held=compare([118,120,null,null],'--band=median');
    assert.equal(held.status,1);
    assert.match(held.stdout,/baseline: 2 misses: median fall 125\.5 outside \[100, 115\]; 2 of 4 seeds held to the end, more than 1/);
    // Every seed falls early: the median 96 is below the band.
    const early=compare([90,95,97,99],'--band=median');
    assert.equal(early.status,1);
    assert.match(early.stdout,/baseline: 1 miss: median fall 96 outside \[100, 115\]/);
    // Only seed and median are bands.
    const bad=compare([100,102,104,106],'--band=wide');
    assert.notEqual(bad.status,0);
    assert.match(bad.stderr,/--band takes seed/);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
