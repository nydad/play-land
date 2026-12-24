'use strict'
// Reopen each position, make each distinct choice once, then finish using the read policy.
const Y=require('../src/tools/engine.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
const [path='qa/traces.json',dest='qa/branches.json',shard=0,shards=1]=process.argv.slice(2)
const {keys,records,n}=JSON.parse(fs.readFileSync(path))
const complete={},styles={},forks=[],inputs=new Map()
for(let [id,at] of Object.entries(keys)){
 if(at%+shards!==+shard)continue
 if(!inputs.has(at))inputs.set(at,[])
 inputs.get(at).push(id)
}
for(let [at,list] of inputs){
 const saved=records[at],r=Y.replay(saved)
 const selected=Y.view(r)
 assert(selected)
 for(let label of list){
  const [id,option]=label.split('/'),j=Number(option)
  assert.equal(selected.id,id)
  assert(!selected.options[j].why)
  const s=structuredClone(r)
  assert(Y.choose(s,j,'me'))
  let loops=0
  while(s.stage!=='end'){
   assert(loops++<550)
   if(s.stage==='entry'){Y.stepOn(s);continue}
   if(Y.toNext(s))assert(Y.auto(s,'read'))
  }
  const route=selected.routes?.[j]
  if(route)assert(s.used[route],id+' → '+route)
  assert.equal(s.m,105)
  assert.equal(s.d,s.finish)
  assert(s.firstEnd&&s.fullEnd&&!s.trouble&&!s.reply.length,label)
  assert.equal(s.photos.length,8,label)
  const e=s.fullEnd.key
  complete[label]={d:r.d,seed:r.seed,end:e}
  styles[e]=(styles[e]||0)+1
 }
 if(at%90<+shards)console.log(at,'done',Object.keys(complete).length)
}
fs.writeFileSync(dest,JSON.stringify(complete))
console.log('done',Object.keys(complete).length,'endings',Object.keys(styles).length)
