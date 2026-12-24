'use strict'
// Find a genuine saved position for every action. No state or calendar edits.
// node tests/witness.cjs qa/traces.json
const Y=require('../src/tools/engine.cjs'),assert=require('node:assert/strict'),fs=require('node:fs')
const path=process.argv[2]||'qa/traces.json',keys={},records=[]
const all=Object.values(Y.all)
const waiting=new Set(all.flatMap(r=>r.options.map((_,i)=>r.id+'/'+i)))
function record(s){
 const p=s.prompt
 if(p.kind!=='story'||!Y.all[p.id].options.some((o,i)=>waiting.has(p.id+'/'+i)))return
 const v=Y.view(s)
 let at=-1
 for(const o of v.options){
  const id=v.id+'/'+o.i
  if(!o.why&&waiting.has(id)){
   waiting.delete(id)
   if(at<0){at=records.length;records.push(Y.save(s))}
   keys[id]=at
  }
 }
}
function run(mode,i){
 const calm=mode!=='budget'&&i%4===0
 const o=mode==='normal'?{seed:1+((i*9301+49297)*21+17)%999998,dob:Y.iso(Date.UTC(2026,0,(i*199)%365+1)),home:['lean','two','close'][i%3],parent:i%2?'아빠':'엄마',kid:i%4<2?'bomi':'maru',job:['hybrid','shift','commute'][Math.trunc(i/3)%3]}:{seed:7919+i*997%984737,dob:Y.iso(Date.UTC(2026,0,1+(i*169)%365)),home:['close','lean','two'][i%3],job:['shift','hybrid','commute'][Math.floor(i/3)%3],name:i%2?'예슬':'윤',kid:i%2?'bomi':'maru'}
 const s=Y.start(o)
 while(s.stage!=='end'&&waiting.size){
  if(s.stage==='entry'){Y.stepOn(s);continue}
  const p=Y.toNext(s)
  if(!p)continue
  record(s)
  if(mode==='normal'){
   if(p.kind==='rota'){
    const r=Y.arr(s),options=Y.routes(s,r)
    const choice=i%6===0?r.periods.map(_=>'unpaid'):i%5===1?Y.suggested(s,r):Y.one(s,'roster.'+p.key,options).values
    assert(Y.settle(s,choice))
   }else assert(Y.auto(s,i%5===1?'read':'random'))
  }else if(p.kind==='plan'){
   let b=Y.preset(s,'share','beside',0)
   if(calm){
    if(s.trouble?.key==='schoolroad')b.slots=['book','self','walk','mate','pair','sound','home']
    else b=Y.draft(s,'read').board
   }else{
    b.slots=Array(7).fill(mode==='budget'?'sound':'make')
    if(mode==='budget')b.role='earn'
    if(s.m<9&&i%2)b.slots[6]='work'
    if(!s.m)b.slots[0]='sound'
   }
   assert(Y.prepare(s,b))
  }else if(Y.all[p.id]?.origin==='arc'){
   const q=Y.view(s).options.filter(o=>!o.why).sort((a,b)=>calm?a.heat-b.heat:b.heat-a.heat)
   assert(Y.choose(s,q[0].i))
  }else assert(Y.auto(s,calm?'read':'random'))
 }
}
let n=0
const resume=process.argv[3]==='--resume'
if(resume){
 const old=JSON.parse(fs.readFileSync(path))
 n=old.n
 records.push(...old.records)
 Object.assign(keys,old.keys)
 for(const key in keys)waiting.delete(key)
}
for(let i=0;!resume&&i<860&&waiting.size;i++){
 run('normal',i);n++
 if(i<330&&waiting.size){run('stress',i);n++}
 if(i%30===0)console.log(n,'families, remaining',waiting.size,waiting.size<18?Array.from(waiting).join(', '):'')
}
for(let i=0;i<100&&waiting.size;i++){run('budget',i);n++}
fs.writeFileSync(path,JSON.stringify({keys,records,n}))
console.log('positions',records.length,'options',Object.keys(keys).length,'missing',Array.from(waiting))
assert.equal(waiting.size,0)
