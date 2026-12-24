'use strict'
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict'),fs=require('node:fs')
const cases={},a=new Set(),b=new Set()
for(const row of Y.endings){
 const {fav,mode,key}=row
 const role={hands:'beside',hush:'week',town:'link',work:'flex'}[mode]
 const s=Y.start({seed:31415,job:'commute',home:'two',parent:'엄마',kid:'bomi'})
 const score=(v,o)=>10*(Y.methods[mode][o.code]||0)+(o.bonus===fav?18:0)+.12*Y.forecastCost(s,o,v,'read').v
 const decision=()=>{const v=Y.view(s);return v.options.filter(o=>!o.why).sort((a,b)=>score(v,b)-score(v,a))[0].i}
 while(s.stage!=='end'){
  if(s.stage==='entry'){a.add(s.firstEnd.key);assert(Y.stepOn(s));continue}
  const p=Y.toNext(s)
  if(!p)continue
  if(p.kind==='story')assert(Y.choose(s,decision(),'me'))
  else if(p.kind==='plan'){
   const plan=Y.preset(s,'share',role,5)
   plan.slots=['home','self','home','mate','pair','home','home']
   for(let d of [2,5])if(!Y.available(s,fav,d,plan.slots))plan.slots[d]=fav
   assert(Y.prepare(s,plan))
  }else assert(Y.auto(s,'read'))
 }
 b.add(s.fullEnd.key)
 cases[key]=[s.firstEnd.key,s.fullEnd.key,s.decisions.length]
 for(const end of [s.firstEnd,s.fullEnd]){
  assert.equal(end.notes.length,6)
  assert.equal(end.packed.length,3)
  assert(!/[{}@]/.test(end.letter))
 }
 assert.deepEqual(Y.replay(Y.save(s)).fullEnd,s.fullEnd)
}
console.log('tested',Object.keys(cases).length,'attained',a.size,b.size)
console.table(cases)
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(cases,null,1))
assert.equal(a.size,20)
assert.equal(b.size,20)
