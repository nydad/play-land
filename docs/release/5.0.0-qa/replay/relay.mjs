// 실제 졸업 기록만 이어받아 둘째와 다음 세대까지 키운다. node "$QA/relay.mjs" 24 [첫 번호]
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {strict as ok} from 'node:assert'
const { engine:e }=await import(pathToFileURL(resolve('tests/engine.mjs')))
for(let i=Number(process.argv[3]||0),end=i+Number(process.argv[2]||1);i<end;i++){
 const diff=Math.floor(i/4)%3,key=e.autoWays[(Math.floor(i/4)+i%4)%6].key,seed=510007+7919*i
 const steps=[],result={i,diff,key,seed,steps}
 let r=null
 for(const [g,name] of ['지우','서우','하람'].entries()){
  const girl=(i+g)%2,mode=['first','second','next'][g]
  const s=r?e.heir.family(r,{name,girl}):e.startFamily({name,girl,mom:(i>>1)%2,diff},seed)
  if(g){
    ok.equal(e.heir.kindOf(r),mode)
    ok.equal(s.elder.name,r.origin.name)
    ok.equal(s.elder.kind,mode)
    ok(e.heir.check(s.elder))
  }
  const v={mode,name,elder:s.elder?.name,seed:s.seed,diff:s.family.diff,upkeep:e.heir.upkeep(s),start:Math.round(s.현금),stops:0,choices:[],n:0,y:0}
  const p=e.autoPolicy(key)
  for(let j=0;!s.end;j++){
    ok(j<7000)
    const q=e.current(s)
    if(q){
      const pass=Boolean(e.passOf(s,q))
      if(!pass)v.stops++
      if(q.kind==='story'){
        if(/^n-/.test(q.id))v.n++
        if(/^y-/.test(q.id))v.y++
        v.choices.push([s.turn,q.id,pass?1:0])
      }
      e.autoItem(s,q,p)
    }else e.weekTick(s)
  }
  r=JSON.parse(JSON.stringify(s.end))
  ok.equal(r.origin.name,name)
  if(g!==1)ok.equal(v.n,0)
  if(g!==2)ok.equal(v.y,0)
  steps.push({...v,turn:s.turn,title:r.title,head:r.headline,tie:r.tie,loan:r.loan,bytes:Buffer.byteLength(JSON.stringify(s))})
 }
 console.log(JSON.stringify(result))
}
