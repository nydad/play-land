import { isMainThread, workerData } from 'node:worker_threads';
import { runJobs, serveJobs, checkMonitor } from './fun-metrics.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
if (!isMainThread) {
  const { run } = await import(new URL('harness.mjs', workerData.harness));
  const policies = await import(new URL('policies.mjs', workerData.harness));
  serveJobs(({seed,policy,end}) => {
    const r=run({seed,policy:policies[policy],endChapter:end,ladder:'waveOnly'});
    return {seed,policy,chapters:r.chapters,losses:r.losses.map(l=>[l.chapter,l.wave,l.retryFrom]),timeline:r.timeline};
  });
} else {
  const [mode,list,seedList,end='2']=process.argv.slice(2);
  const jobs=list.split(',').flatMap(policy=>seedList.split(',').map(n=>({policy,seed:Number(n),end:Number(end),skill:'normal'})));
  await checkMonitor();
  const url=new URL(mode==='probe'?'strategy-probe.mjs':mode==='fun'?'fun-metrics.mjs':'_round2.mjs',import.meta.url);
  const data=mode==='probe'?{probe:true}:mode==='fun'?{fun:true,supported:['jackpot','crateRoll','waveMod','fever','luckyUpgrade','toad']}:{harness:pathToFileURL(resolve(process.env.AG_NEWBIE)+'/').href};
  const rows=await runJobs(url,jobs,data);
  for(const r of rows){
    if(mode==='probe') console.log(r.policy,r.seed,JSON.stringify(r.chapters.map(c=>[c.result,c.hp,c.retries.map(x=>x.wave),c.family,c.branch])));
    else if(mode==='fun') console.log(r.seed,JSON.stringify(Object.values(r.chapters).map(c=>{ const t=c.stats; return [t.hp,t.retries,t.wallet,t.tailMin?.toFixed(2),t.bossProgress?.toFixed(1),t.damaged,t.bossKilled,c.damageWaves,t.levels]; })));
    else {
      console.log(r.policy,r.seed,JSON.stringify(r.chapters.map(c=>[c.result,c.hp,c.losses,c.money,c.wave])),JSON.stringify(r.losses));
      if(process.env.AG_TRACE==='1') console.log(r.timeline.filter(s=>/build |upgrade |wave [0-9]+|leaks since|LOST |CHAPTER/.test(s)).join('\n'));
    }
  }
}
