// 비교판의 엔진에서 원본 수영 계산 함수를 별도로 읽어 같은 입력의 보상과 결과 글을 비교한다.
// node ride-home.mjs <실제 저장 폴더> <c01e6da1의 game/engine/play-match.js> > ride.ndjson
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync,readdirSync} from 'node:fs'
import {runInThisContext} from 'node:vm'
import assert from 'node:assert/strict'
const {engine:e}=await import(pathToFileURL(resolve('tests/engine.mjs')))
const [folder,base]=process.argv.slice(2)
const code=readFileSync(base,'utf8')
const start=code.indexOf('const matches ='),end=code.indexOf("eventPlays.add('swim'")
assert(start>0&&end>start)
const old=runInThisContext('(()=>{'+code.slice(start,end)+'\nreturn matches})()')
const next=e.matches
const clone=x=>JSON.parse(JSON.stringify(x))
const omit=({body,...rest})=>rest
const hh=readdirSync(folder).filter(f=>/^swim-.+\.json$/.test(f)).sort()
assert(hh.length)
for(const file of hh){
 const {s,index}=JSON.parse(readFileSync(join(folder,file),'utf8'))
 const saved=JSON.stringify(s),it=s.queue[index]
 assert(it===e.current(s)&&e.eventPlays.front(s,it)==='swim')
 const paths=[]
 const keys=c=>c.map(k=>k[0]).join('')
 function walk(c=[]){
   const r=next.swim(s,c),other=old.swim(s,c)
   assert.deepEqual(r,other)
   if(!r.done){
     for(const x of r.options)if(!x.shut)walk([...c,x.key])
     return
   }
   const a=old.ends.swim(s,other),b=next.ends.swim(s,r)
   assert.deepEqual(omit(a),omit(b))
   const medal=r.out||b.keep.place<4
   const spoken=e.tell(s,b.body)
   assert(!/undefined|NaN|\[object Object\]|[{}]/.test(spoken))
   if(medal)assert.equal(a.body,b.body)
   else{
    assert.notEqual(a.body,b.body)
    assert(!b.body.includes('연습 때보다'))
    if(b.body.includes('팔 닿았을 때'))assert(r.steps.some(v=>v.call==='straight'&&v.was.drift))
    else if(b.body.includes('걸렸는데'))assert(r.steps.some(v=>v.rope))
    else if(b.body.includes('옆 레인'))assert.equal(r.drift,1)
    else if(b.body.includes('눈으로'))assert(b.keep.place<r.steps[3].was.place)
    else if(b.body.includes('네 번'))assert.equal(keys(c),'kkkk')
    else if(b.body.includes('천장에 뭐'))assert.equal(keys(c),'ssss')
    else if(b.body.includes('빙빙'))assert.equal(c[3],'fast')
    else if(b.body.includes('벽 차고'))assert.equal(c[2],'fast')
    else if(b.body.includes('힘 좀 남았는데')){
      assert.equal(c[3],'straight')
      const ahead=next.swim(s,c.slice(0,3))
      assert(!ahead.options.find(v=>v.key==='fast').shut)
    }
    else if(b.body.includes('처음에 수건'))assert(c[0]==='fast'&&r.left===0)
    else assert(b.body.includes(b.keep.time.toFixed(1)+'초'))
   }
   paths.push({key:keys(c),place:b.keep.place,time:b.keep.time,out:b.keep.out,before:e.tell(s,a.body),after:spoken,fx:b.fx})
 }
 walk()
 assert.equal(JSON.stringify(s),saved)
 const variants=new Set(paths.filter(z=>z.place>=4).map(z=>z.after.replace(/\d+\.\d초/,'초')))
 const again=clone(s),q=again.queue[index],auto=next.swimAuto(s)
 assert.deepEqual(auto,old.swimAuto(s))
 const card=next.ends.swim(s,auto)
 assert(e.eventPlays.auto(again,q))
 const last=e.eventPlays.last(again,'swim')
 assert.equal(last.place,card.keep.place)
 const post=JSON.stringify(again)
 assert(!e.eventPlays.auto(again,q))
 assert.deepEqual(e.eventPlays.close(again,q,card),[])
 assert.equal(post,JSON.stringify(again))
 console.log(JSON.stringify({file,seed:s.seed,diff:s.family.diff,variants:variants.size,auto:keys(auto.steps.map(v=>v.call)),paths}))
}
