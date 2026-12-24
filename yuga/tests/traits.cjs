'use strict'
// 2026.7.1 cohort. Compare game paths, never infer population rates from this generator.
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict'),fs=require('node:fs')
const n=Number(process.argv[2]||1200),out=process.argv[3],rows=[],bins={}
for(let seed=1;seed<=n;seed++){
 const s=Y.start({seed,dob:'2026-07-01',home:'two',job:'commute',kid:'bomi',parent:'엄마',name:'봄이'})
 const t=s.traits, line={seed,...t}, until=Y.monthDay(s,24)
 let guard=0
 while(s.d<Y.monthDay(s,31)){
   assert(++guard<500)
   if(!s.prompt)Y.advance(s)
   if(s.d>=until&&!line.weeks){line.weeks=s.w;line.nights=s.count.wakes}
   if(s.prompt)assert(Y.auto(s,'read'))
 }
 const slots='spit roll word follow size talk'.split(' ')
 for(const key of slots){
   const seen=s.decisions.find(q=>q.key===key)
   assert(seen,key+' '+seed)
   line[key+'Story']=seen.id
   bins[seen.id]=(bins[seen.id]||0)+1
 }
 assert.equal(line.rollStory==='roll-1',t.roll<35)
 assert.equal(line.followStory==='follow-1',t.walk<38)
 assert.equal(line.sizeStory==='size-1',t.growth<30)
 assert.equal(['word-1','say-fly','say-fast'].includes(line.wordStory),t.words>62&&t.move>53)
 assert.equal(['word-3','say-sign'].includes(line.wordStory),t.words<=62&&t.move>53)
 line.month=Y.walkMonth(s)
 rows.push(line)
}
const group=(a,b)=>{let list=rows.filter(r=>r.sense>=a&&r.sense<=b),avg=k=>+(list.reduce((x,r)=>x+r[k],0)/list.length).toFixed(2)
 return {lo:a,hi:b,n:list.length,weeks:avg('weeks'),nights:avg('nights')}}
let groups=[group(1,25),group(26,50),group(51,75),group(76,100)]
console.log({n,groups,bins})
if(out)fs.writeFileSync(out,JSON.stringify({n,groups,bins,rows}))
