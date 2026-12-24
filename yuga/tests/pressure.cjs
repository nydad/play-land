'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),Y=require('../src/tools/engine.cjs')
const N=+(process.argv[2]||90),out=process.argv[3],ids={},ends={},open=[],chron=[],single=[],late=[]
let tests=0
for(let i=0;i<N;i++){
 const o={seed:7919+i*997%984737,dob:Y.iso(Date.UTC(2026,0,1+(i*169)%365)),home:['close','lean','two'][i%3],job:['shift','hybrid','commute'][Math.floor(i/3)%3],name:i%2?'예슬':'윤',kid:i%2?'bomi':'maru'}
 const s=Y.start(o),quiet=i%4===0
 let t=0
 function plan(mid){
  const b=Y.preset(s,'share','beside',0)
  if(quiet){
   if(s.trouble?.key==='schoolroad')b.slots=['book','self','walk','mate','pair','sound','home']
   else return Y.prepare(s,Y.draft(s,'read').board,mid)
  }else{
   b.slots=['make','make','make','make','make','make','make']
   if(s.m<9&&i%2)b.slots[6]='work'
   if(s.m===0)b.slots[0]='sound'
  }
  return Y.prepare(s,b,mid)
 }
 while(s.stage!=='end'){
  if(++t>640)throw Error('이야기 정지')
  if(s.stage==='entry'){
   if(s.trouble)open.push([i,'entry',s.trouble.key,s.trouble.stage,s.trouble.elapsed])
   Y.stepOn(s);continue
  }
  let p=Y.toNext(s)
  if(!p)continue
  if(p.kind==='plan'){assert(plan(false)); continue}
  let v=Y.view(s)
  if(v){
   ids[v.id]??=[i,s.d,s.m]
   if(v.origin==='arc'){
    tests++
    if(Y.dayFor(s,v,s.d)!==s.d)chron.push([i,s.d,v.id])
    if(s.m<v.lo||s.m>v.hi)late.push([i,s.m,v.id])
    const q=v.options.filter(o=>!o.why).sort((a,b)=>quiet?a.heat-b.heat:b.heat-a.heat)
    if(q.length===1)single.push(v.id)
    assert(Y.choose(s,q[0].i))
    continue
   }
  }
  assert(Y.auto(s,quiet?'read':'random'))
 }
 if(s.trouble)open.push([i,'end',s.trouble.key,s.trouble.stage,s.trouble.elapsed])
 for(let t of s.arcs){
  assert.equal(t.decisions.length,5)
  ends[t.decisions[4].id]=(ends[t.decisions[4].id]||0)+1
 }
 if(i<3||i%20===1)assert.deepEqual(Y.replay(Y.save(s)).fullEnd,s.fullEnd)
}
console.log('고비',tests,'건',N,'가족',Object.keys(ends).length,'마무리',JSON.stringify(ends),'열린 채 끝남',open.length,'일정',chron.length,'월령 외',late.length)
console.log(open.slice(0,8),chron.slice(0,3),late.slice(0,8))
if(out)fs.writeFileSync(out,JSON.stringify({N,ids,tests,ends,chron,open,late},null,1))
assert.equal(chron.length+open.length+late.length,0)
if(N>=80)for(let key of Object.keys(Y.arcs))assert(ends[key+'.4b'],key+' 대체 결말')
