'use strict'
// The same household at the same offer, with either a supportive or an incompatible regular plan.
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict'),ends=new Set,modes=new Set
let runs=0,wins=0,misses=0
for(let job of Object.keys(Y.jobs))for(let a of ['a','b']){
 let start
 for(let seed=11;seed<100;seed++){
  const s=Y.start({job,seed})
  if(Y.test(s,'chance.manager<50')!==(a==='a'))continue
  while(Y.toNext(s)&&Y.view(s)?.slot!=='offerWork'){
   if(s.prompt.kind==='rota')assert(Y.settle(s,Y.arr(s).periods.map(_=>'unpaid')))
   else assert(Y.auto(s,'read'))
  }
  assert.equal(s.m,49)
  start=s;break
 }
 for(let first=0;first<3;first++)for(let second=0;second<3;second++)for(let aid=0;aid<2;aid++){
  const s=structuredClone(start),offered=Y.view(s)
  assert(Y.choose(s,first))
  assert.equal(s.serviceTerm.side,a)
  function program(){
    const b=Y.preset(s,'easy','beside',0)
    b.slots=aid?['work','self','sound','mate','pair','book','home']:Array(7).fill('home')
    return b
  }
  assert(Y.prepare(s,program(),true))
  let record=0
  while(!s.chosen.endWork){
   const p=Y.toNext(s),v=Y.view(s)
   if(p.kind==='plan'){
    const b=program(),s0=JSON.stringify(s)
    Y.forecast(s,b);assert.equal(s0,JSON.stringify(s))
    assert(Y.prepare(s,b));continue
   }
   if(p.kind==='rota'){
    if(p.key==='project'){
     record++
     const duty=Y.duty(s),puzzle=Y.arr(s),base=Y.onTime(s),diff=Y.jobTimes(s).map((n,i)=>n-base[i])
     assert.equal(s.m,54)
     assert.equal(duty.mode,second)
     assert.equal(diff[a==='a'?0:1],Y.dutyPlans[second].late)
     assert.equal(diff[a==='a'?1:0],0)
     assert.equal(puzzle.end,Math.min(...Y.jobTimes(s)))
     assert.equal(puzzle.begin,870)
     ends.add(puzzle.end)
    }
    assert(Y.settle(s,Y.arr(s).periods.map(_=>'unpaid')))
   }else if(v?.slot==='midWork'){assert.equal(s.m,52);assert(Y.choose(s,second))}
   else assert(Y.auto(s,'random'))
  }
  assert.equal(record,1)
  const bills=s.months.filter(x=>x.assignment)
  assert.deepEqual(bills.map(x=>x.m),[50,51,52,53,54,55])
  assert.equal(bills.reduce((n,r)=>n+r.assignment,0),3*(Y.dutyPlans[first].pay+Y.dutyPlans[second].pay))
  assert.equal(Y.duty(s),null);assert.deepEqual(Y.jobTimes(s),Y.onTime(s))
  assert.equal(!!s.flags.workWin,!!aid)
  assert(s.serviceTerm.weeks>=25&&s.serviceTerm.weeks<=27)
  if(aid){assert.equal(s.serviceTerm.met,s.serviceTerm.weeks);wins++}else{assert.equal(s.serviceTerm.met,0);misses++}
  modes.add([job,offered.id,first,second].join('/'))
  runs++
  if(!first&&second===2&&aid)assert.deepEqual(Y.replay(JSON.parse(JSON.stringify(Y.save(s)))),s)
 }
}
console.log({runs,wins,misses,paths:modes.size,ends:[...ends].sort((a,b)=>a-b).map(Y.clock)})
