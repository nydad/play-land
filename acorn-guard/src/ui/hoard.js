// The words and the small tallies of the one-stage trial '도토리 곳간' (data/hoard.js). Everything here is read only when rulesOf(s).hoard is set.
import {ENEMIES} from '../data/enemies.js';
import {rulesOf} from '../data/campaigns.js';
import {batchim} from '../data/units.js';

export const hoardOf=s=>s ? rulesOf(s).hoard ?? null : null;
const is=name=>name+(batchim(name) ? '이' : '가');
export const HOARD_TEXT={
  title:'도토리 곳간',
  rules:['도토리가 돈이고 목숨이다. 지으면 그만큼 줄고, 빈 곳간에 하나만 들어와도 끝이다.','훔친 놈은 온 길로 도로 뛴다. 굴에 닿기 전에 잡으면 흘린다. 주우면 도로 내 거다.'],
  start:'시작',again:'다시',resume:'계속하기',restart:'처음부터',pause:'잠깐 멈춤',
  // Four lines in the whole stage, each said once: the opening theft, the first ordinary theft, an empty barn (once a run), the boar.
  thief:n=>['도둑이다. '+n+'개를 들고 뛴다','대장으로 쫓아가 잡는다'],
  chase:['초소는 들어오는 놈부터 쏜다','나가는 놈은 대장이 직접 잡는다'],
  empty:['곳간이 비었다','지금 하나만 들어와도 끝이다'],
  boar:['멧돼지다','들어오면 있는 대로 다 가져간다'],
  left:n=>'짓고 나면 '+n+'개',
  upgrade:(cost,left)=>'강화 '+cost+(left>=0 ? ' · '+left.toLocaleString('ko-KR')+'개 남음' : ''),
  gain:pct=>'강화하면 피해 +'+pct+'%',
  site:'빈 터',
  call:'지금 부르기',
};
// What the end card says, counted from the run's events.
export function makeTally() {
  let best=0,back=0,gone=0,boar=null,last=null;
  return {
    reset() {back=gone=0;boar=last=null;},
    see(e) {
      if(e.type==='kill' && e.sack>0) {back+=e.sack;if(e.boss) boar=e.sack;}
      else if(e.type==='thiefHome') {gone+=e.value;if(e.boss) boar=-e.value;}
      else if(e.type==='barnEmpty') last=e.enemy;
    },
    // [heading, the big number, what it counts, the lines under it]
    end(s) {
      const won=s.phase!=='lost',n=s.money,lines=[];
      if(won) {
        if(boar>0) lines.push('멧돼지한테서 '+boar+'개를 되찾았다');
        else if(boar<0) lines.push('멧돼지가 '+-boar+'개를 들고 갔다');
        else lines.push('멧돼지는 곳간 문도 못 봤다');
      } else if(last) lines.push('빈 곳간에 '+is(ENEMIES[last]?.name.replace(' 대장','') ?? '도둑')+' 들어왔다');
      // A stolen acorn is won back once it is picked up: one still in a thief's arms or dropped on the road at the end is lost.
      const dropped=s.coins.reduce((n,q)=>n+(q.loot ? q.value : 0),0),held=s.enemies.reduce((n,e)=>n+(e.home && e.hp>0 ? e.pouch : 0),0);
      lines.push('되찾은 도토리 '+Math.max(0,back-dropped)+' · 놓친 도토리 '+(gone+held+dropped));
      const record=won && n>best;
      if(won) {if(best) lines.push(record ? '지금까지 최고보다 '+(n-best)+'개 더' : '최고 '+best+'개');best=Math.max(best,n);}
      return {won,title:won ? n+'개 지켰다' : '곳간이 털렸다',big:won ? '' : (s.wave.latestIndex+1)+' / '+s.wave.total,lines};
    },
  };
}
