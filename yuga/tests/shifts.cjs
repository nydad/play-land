'use strict'
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict')
let total=0,tries=0,cases=0,picks=0
function compare(s,p,deep){
 const active=Y.routes(s,p)
 const keys=new Set(active.map(r=>r.values.join(',')))
 assert(keys.size&&keys.size===active.length)
 for(let r of active){
  const bill=Y.quote(s,p,r.values)
  assert(bill.ok&&bill.done)
  assert.deepEqual(r.delta,bill.delta)
  assert.deepEqual(r.transfers,bill.transfers)
  assert.equal(bill.coverage,p.total)
  if(r.uses.includes('unpaid'))assert(r.values.every(t=>t==='unpaid'))
  total++
 }
 if(deep){
  // Intentionally exhaustive, without the optimizer's restrictions.
  const values=p.periods.map(()=>'')
  function dfs(i){
   if(i===values.length){
    let ok=Y.quote(s,p,values).ok
    assert.equal(ok,keys.has(values.join(',')),p.key+' '+values)
    tries++
    return
   }
   for(let k of Object.keys(Y.helper)){values[i]=k;dfs(i+1)}
  }
  dfs(0)
 }
 for(let g of Object.keys(Y.styles)){
  let plan=Y.suggested(s,p,g)
  assert(keys.has(plan.join(',')))
  const preview=Y.quote(s,p,plan)
  const game=structuredClone(s)
  game.prompt={kind:'rota',key:p.key}
  assert(Y.settle(game,plan))
  assert(!game.prompt)
  assert.equal(game.points.cash,s.points.cash+(preview.delta.cash||0))
  assert.equal(game.points.aOff,s.points.aOff+(preview.delta.aOff||0))
  assert.equal(game.points.bOff,s.points.bOff+(preview.delta.bOff||0))
  picks++
 }
 cases++
}
for(let job of Object.keys(Y.jobs))for(let i=0;i<14;i++){
 const s=Y.start({job,seed:327+i,home:i%4?'close':'two'})
 s.w=11+i;s.m=54
 if(i>4){s.serviceTerm={side:i%2?'a':'b'};s.pick.midWork=i%3}
 s.flags.seat=['center','school',''][i%3];s.flags.summerSeat=['school','','center'][i%3];s.flags.outside=i%2
 s.help.flex=i%4;s.help.service=i%5
 s.points.a=62+(i%3)*14;s.points.aWork=50+i%2*22
 s.points.cash=[0,-600,2,400,12,160,6][i%7]
 s.points.aOff=i%3;s.points.bOff=i%5
 for(let key of Object.keys(Y.puzzles)){
  const p=Y.arr(s,key)
  if(key==='school')assert.equal(p.seat,s.flags.seat)
  if(key==='break')assert.equal(p.seat,s.flags.summerSeat)
  assert(p.periods.every((v,i)=>v.n>0&&v.n<=120&&(!i||v.from===p.periods[i-1].to)))
  compare(s,p,[0,1,3,4,5,8,9].includes(i))
 }
}
console.log({cases,total,tries,picks})
