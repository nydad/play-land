// 가족의 기억과 첫사랑 단서. 실제로 들어간 판마다 합법적인 순서만 확인한다.
import {resolve,join}from 'node:path'
import {pathToFileURL}from 'node:url'
import {readFileSync,readdirSync}from 'node:fs'
import assert from 'node:assert/strict'
const {engine:e}=await import(pathToFileURL(resolve('tests/engine.mjs')))
const path=process.argv[2],H=e.thanksPlay,C=e.crushPlay
const clean=(str)=>{
  assert.equal(typeof str,'string')
  assert(!/(?:[{}]|undefined|NaN|\[object Object\])/.test(str),str)
}
function close(s,result){
 for(const field of ['title','body','album'])if(result[field])clean(e.tell(s,result[field]))
 clean(result.fx)
 assert(result.keep)
}
function thanks(s){
 const list=H.cards(s),right=list.findIndex(r=>r.right)
 assert.equal(list.filter(r=>r.right).length,1)
 assert([3,4].includes(list.length))
 assert.equal(new Set(list.map(r=>r.say)).size,list.length)
 list.forEach((v,i)=>{
   if(i)assert(v.turn>=list[i-1].turn)
   clean(v.title);clean(v.say)
 })
 const ys=s.affair.turns
 const best=ys.reduce((a,b)=>a.n<=b.n?a:b)
 const rightCard=list[right]
 assert.equal(best.say,rightCard.say)
 const remark=H.remark(s,list),hint=H.hint(s,list)
 clean(remark);clean(hint)
 const caught=rightCard.n!==best.n
 const match=/([0-9]+)월/.exec(hint)
 if(match){
   assert.equal(+match[1],e.month(rightCard))
   assert.equal(list.filter(x=>e.month(x)===+match[1]).length,1)
 }
 if(hint.startsWith('나 처음에'))assert.equal(right,0)
 if(hint.startsWith('얼마 안'))assert.equal(right,list.length-1)
 const by={first:0,late:0,miss:0}
 function walk(wrong=-1,asked=false){
  for(const [i,c] of list.entries()){
   if(i===wrong)continue
   const how=c.right?wrong!==-1||asked?'late':'first':wrong!==-1?'miss':''
   if(!how){walk(i,asked);continue}
   const r=H.result(s,how)
   close(s,r)
   assert.equal(r.keep.how,how)
   assert.equal(r.keep.count,(e.eventPlays.last(s,'thanks')?.count||0)+1)
   assert(r.keep.count<=2)
   by[how]++
  }
  // 하나 틀리고 나서도 아직 묻지 않았다면 아이한테 단서를 청할 수 있다.
  if(!asked)walk(wrong,true)
 }
 walk()
 const lost=list.map(({id,...other})=>other)
 const oldHint=H.hint(s,lost)
 clean(oldHint)
 return {affair:s.affair.id,cards:list.length,right,id:rightCard.id,remark,hint,oldHint,by,caught,duplicate:s.affair.says.length>new Set(s.affair.says.map(v=>v.say)).size,ties:ys.filter(r=>r.n===best.n&&r.say!==best.say).length,ambiguous:/그 중간/.test(hint)&&list.length===4}
}
function love(s,q){
 const at=C.start(s,q.id),who=C.who(s,at),cards=C.cards(s,at)
 assert.equal(new Set(who.map(v=>v.name)).size,3)
 assert(!who.some(v=>v.name===s.name))
 assert.deepEqual(at,C.start(s,q.id))
 for(const v of who){clean(v.line);clean(v.name)}
 assert([3,4].includes(cards.length))
 const more=s.신뢰>=60
 assert.equal(cards.filter(c=>c.more).length,+more)
 assert.equal(C.risk(s),more?.4:.6)
 for(const c of cards){
   clean(c.name);clean(c.text);clean(c.caught)
   if(c.more){clean(c.more);assert.equal(c.key,'dinner')}
   assert(['odd','far'].includes(c.out))
 }
 const rows=[]
 function walk(seen=[]){
   const left=C.left(s,at,seen)
   assert(left.includes('yes'))
   if(seen.length>=2){
     const status={seen:[...seen],n:left.length,risk:false,choices:0}
     for(const guess of at.order)for(const how of ['quiet','say']){
       const r=C.result(s,{...at,seen,guess},how)
       close(s,r);assert.equal(r.keep.right,guess==='yes')
       assert.equal(r.keep.lean,guess==='yes'&&how==='quiet'?1:0)
       status.choices++
     }
     rows.push(status)
   }
   for(const {key} of cards.filter(c=>!seen.includes(c.key))){
     const more=[...seen,key]
     if(more.length>2&&e.roll(s,'love/look/'+key)<C.risk(s)){
       const r=C.result(s,{...at,seen:more},'caught')
       close(s,r)
       assert.equal(r.keep.lean,-1)
       rows.push({seen:more,risk:true,choices:1,n:left.length})
     }else walk(more)
   }
 }
 walk()
 const pairs=rows.filter(r=>r.seen.length===2),safe=pairs.filter(r=>r.n===1)
 const viaDinner=pairs.filter(r=>r.seen.includes('dinner'))
 assert(safe.length)
 if(more)assert(viaDinner.every(r=>r.n===1))
 const opening=cards.slice(0,2).map(c=>c.key)
 return {plot:at.plot,cards:cards.length,more,position:at.order.indexOf('yes'),evidence:cards.map(c=>c.out),opening:C.left(s,at,opening).length,pairs:pairs.length,safe:safe.length,branches:rows.length,caught:rows.filter(r=>r.risk).length,choices:rows.reduce((v,r)=>v+r.choices,0)}
}
for(const file of readdirSync(path).filter(f=>/^(thanks|love)-.+\.json$/.test(f)).sort()){
 const {s,index}=JSON.parse(readFileSync(join(path,file),'utf-8')),q=s.queue[index]
 const kind=e.eventPlays.front(s,q),before=JSON.stringify(s)
 const res=kind==='thanks'?thanks(s):love(s,q)
 assert.equal(before,JSON.stringify(s))
 console.log(JSON.stringify({file,kind,...res}))
}
