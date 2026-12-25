// 입장 직전에 남긴 가상 가정으로 선택 가능한 조합을 전수 비교한다. 정답을 미리 아는 상한과 그냥 넘긴 결과를 나눠 둔다.
// node match-audit.mjs 경로/states [파일명의 시작] >match-check.ndjson
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {engine:e}=await import(pathToFileURL(resolve('tests/engine.mjs')))
const M=e.matches,P=e.eventPlays,T=e.tripPlay
const clone=o=>JSON.parse(JSON.stringify(o))
const sort=(a,b)=>a-b
const inOrder=xs=>[...new Set(xs)].sort(sort)
const hist=xs=>xs.reduce((d,v)=>{d[v]=(d[v]||0)+1;return d},{})
const text=t=>assert(!/[{}]|NaN|undefined|\[object Object\]/.test(t),String(t))
function checkEnd(s,r){
  for(const w of [r.title,r.body,r.album].filter(Boolean))text(e.tell(s,w))
  if(r.fx)assert(!/undefined|NaN/.test(r.fx),r.fx)
}
function verify(s,q,kind){
  const row=JSON.stringify(s)
  const first=clone(s),item=first.queue[s.queue.indexOf(q)]
  assert.equal(P.front(first,item),kind)
  assert(P.auto(first,item))
  const keep=clone(P.last(first,kind))
  assert.equal(keep.turn,s.turn)
  const post=JSON.stringify(first)
  assert(!P.auto(first,item))
  assert.deepEqual(P.close(first,item,{fx:'신뢰+8'}),[])
  assert.equal(post,JSON.stringify(first),'자동 뒤 중복 지급')
  const second=JSON.parse(post)
  assert.equal(P.front(second,second.queue[s.queue.indexOf(q)]),null,'다시 열렸음')
  assert.equal(JSON.stringify(s),row)
  const w=e.openStory(first,item)
  if(w) {text(w.title);text(w.text)}
  if(kind==='vote'){
    assert.equal(keep.won,item.id==='o-vote-win')
    assert.equal(P.duels(first)[+(!keep.won)],P.duels(s)[+(!keep.won)]+1)
  }
  return keep
}
function swim(s,auto){
 const rows=[]
 function rec(calls=[]){
    const r=M.swim(s,calls)
    assert(r.left>=0&&r.left<=r.power&&r.lanes.length===6)
    assert.equal(r.lanes.filter(v=>v.mine).length,1)
    for(const x of r.lanes)assert(x.at>=0&&x.at<=1)
    if(!r.done){
      const opts=r.options.filter(v=>!v.shut)
      assert(opts.length)
      for (const o of opts)rec([...calls,o.key])
      return
    }
    const z=M.ends.swim(s,r)
    checkEnd(s,z)
    assert.equal(r.board.length,6)
    assert.equal(new Set(r.board.map(w=>w.no)).size,6)
    assert.equal(z.keep.place,r.out?0:r.place)
    assert.equal(z.keep.time,r.board.find(w=>w.mine).time)
    for(const [i,w] of r.board.entries()){
      if(i&&w.place)assert(w.time>r.board[i-1].time)
    }
    rows.push({keys:calls.map(w=>w[0]).join(''),place:z.keep.place||7,t:z.keep.time,drift:r.drift})
 }
 rec()
 const start=M.swim(s)
 const best=Math.min(...rows.map(v=>v.place)),worst=Math.max(...rows.map(v=>v.place))
 const keep=rows.find(v=>v.keys==='kkkk')
 const late=rows.find(v=>v.keys==='kkkf')
 const tiredCost=start.tired?1:0
 const outWith=rows.filter(v=>v.place===7).length
 return {n:rows.length,best,worst,auto:auto.place||7,dist:hist(rows.map(v=>v.place)),power:start.power,nights:start.nights,bend:start.bend,first:rows.find(v=>v.place===best).keys,fastest:rows.filter(v=>v.place!==7).sort((a,b)=>a.t-b.t)[0],keep:keep?.place??null,late:late?.place??null,outWith,tiredCost}
}
function sprint(s,auto){
 const rows=[]
 function rec(shoes=[]){
   if(shoes.length){
    for(const cheer of Object.keys(M.cheers))for(const shout of Object.keys(M.shouts)){
      const r=M.sprint(s,shoes,cheer,shout)
      for(const [k,scene] of r.scenes.entries()){
        assert.equal(scene.lanes.length,8)
        assert(scene.lanes.every(v=>v.at>=0&&v.at<=1))
        text(M.sprintSay(s,r,k))
      }
      assert.equal(r.board.length,8)
      assert.equal(r.place,r.scenes[2].place)
      assert.equal(r.time,r.board.find(c=>c.mine).time)
      for(const [i,x] of r.board.entries())if(i)assert(r.board[i-1].time<x.time)
      const result=M.ends.sprint(s,r)
      checkEnd(s,result)
      assert.equal(result.keep.off,r.off)
      rows.push({shoes:shoes.join(''),cheer,shout,place:r.place,time:r.time,off:r.off,fit:r.feel.key})
    }
   }
   if(shoes.length<3)for(const i of [0,1,2,3])if(i!==shoes.at(-1))rec([...shoes,i])
 }
 rec()
 const x=M.sprint(s),best=rows.sort((a,b)=>a.time-b.time)[0]
 const easy=M.sprintAuto(s)
 const hint=M.sprint(s,[easy.tried[0]],'steady','hush')
 const safe=rows.find(c=>c.shoes==='0'&&c.cheer==='steady'&&c.shout==='hush')
 return {n:rows.length,best,auto:auto.place,hint:hint.place,form:x.form,fit:x.fit,autoTries:easy.tried,autoFeel:auto.feel,shoe:safe.place,worst:Math.max(...rows.map(v=>v.place)),dist:hist(rows.map(v=>v.place)),off:rows.filter(v=>v.off).length,anytime:inOrder(rows.filter(v=>v.shoes.length===1).map(v=>v.place)),retry:inOrder(rows.filter(v=>v.shoes.length>1).map(v=>v.place))}
}
function vote(s,auto,q){
 const sheet=[]
 for(const key of Object.keys(M.pledges)){
   const base=M.vote(s,key)
   const rows=[]
   for(const reply of Object.keys(M.replies)){
     const r=M.vote(s,key,reply),z=M.ends.vote(s,r)
     checkEnd(s,z)
     assert.equal(r.won,r.mine>r.foe)
     assert.notEqual(r.mine,r.foe)
     assert.equal(z.keep.won,base.won)
     assert.equal(r.mine,base.mine);assert.equal(r.foe,base.foe)
     assert.equal(r.rows.length,3)
     for(const x of r.rows){
       assert.equal(x.mine+x.foe+x.other,x.size)
       assert(Math.min(x.mine,x.foe,x.other)>=0)
     }
     const c=clone(s),v=c.queue[s.queue.indexOf(q)]
     M.voteTurn(c,v,r.won)
     assert.equal(v.id,r.won?'o-vote-win':'o-vote-lose')
     assert(!c.album.some(w=>w.once===(r.won?'o-vote-lose':'o-vote-win')))
     rows.push(z.fx)
   }
   assert.equal(new Set(rows).size,3)
   sheet.push({key,won:base.won,mine:base.mine,foe:base.foe,refused:base.refused})
 }
 const pledges=sheet.filter(w=>w.won).length
 return {n:9,auto:auto.won,best:pledges>0,won:pledges,flips:pledges>0&&pledges<3,advice:M.voteAuto(s),wishes:M.vote(s).rows.map(v=>v.wish),sheet}
}
function trip(s,auto){
 const rows=[]
 function rec(at,keys='',n=0){
   assert(n<10,JSON.stringify(at))
   const copy=JSON.stringify(at)
   if(at.step==='end'){
     const r=T.result(s,at)
     checkEnd(s,r)
     assert.equal(r.keep.late,Math.max(0,at.t-375))
     assert.equal(r.keep.how,at.t>375?'late':at.bad.length?'hard':'fine')
     assert.equal(at.n,4)
     if(T.apart(s))assert(!/부부/.test(r.fx))
     assert.equal(at.snack,(keys.match(/s/g)||[]).length)
     rows.push({how:r.keep.how,keys,t:at.t,swap:!!at.swap,bad:at.bad.length,late:r.keep.late,fx:r.fx})
   }else if(at.step==='stop'){
     const list=T.choices(s,at)
     assert(list.some(c=>c.key===T.guess(s,at)))
     for(const c of list){
       assert(c.key!=='swap'||!T.apart(s)&&!at.swap&&s.체력>60)
       rec(T.act(s,at,c.key),keys+({pass:'p',toilet:'t',snack:'s',nap:'n',swap:'w'}[c.key]),n+1)
     }
   }else if(at.step==='lost'){
     for(const [ix] of T.turns(s).entries())rec(T.blame(s,at,ix),keys+ix,n+1)
   }else{assert.equal(at.step,'halt');rec(T.after(at),keys,n+1)}
   assert.equal(copy,JSON.stringify(at),'앞 상태 오염')
 }
 rec(T.start(s))
 const best=rows.filter(v=>v.how==='fine').sort((a,b)=>a.t-b.t)[0]
 return {n:rows.length,auto:auto.how,dist:hist(rows.map(v=>v.how)),short:Math.min(...rows.map(v=>v.t)),best:best??null,apart:T.apart(s),manual:rows.filter(v=>v.keys==='ppp0p'||v.keys==='ttt0t'||v.keys==='sss0s'||v.keys==='nnn0n'),onTime:rows.filter(v=>v.t===375).length}
}
const folder=process.argv[2],fns={trip,vote,swim,sprint}
for(const file of readdirSync(folder).sort().filter(f=>f.endsWith('.json')&&f.startsWith(process.argv[3]||''))){
 const {s,index}=JSON.parse(readFileSync(join(folder,file),'utf8')),q=s.queue[index]
 assert(q&&q===e.current(s),file)
 const kind=P.front(s,q)
 assert.equal(kind,file.split('-')[0])
 const before=JSON.stringify(s)
 const auto=verify(s,q,kind)
 const report=fns[kind]?.(s,auto,q)||{n:1,auto}
 assert.equal(JSON.stringify(s),before,'선택 전 표본 변경')
 console.log(JSON.stringify({file,kind,seed:s.seed,turn:s.turn,diff:s.family.diff,...report}))
}
