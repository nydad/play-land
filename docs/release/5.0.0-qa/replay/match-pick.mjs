// 초5부터 실제 메뉴에 나온 수영·선거를 우선 고르고, 육상부에 권유받으면 대회를 선택한 가족의 직전 상태.
// 저장된 표본은 신원 정보가 전혀 없는 가상의 가족이다. 표본을 바꾸어 일반 등장률을 추정하지 않는다.
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {engine:e}=await import(pathToFileURL(resolve('tests/engine.mjs')))
const folder=process.argv[2]||'match-states'
mkdirSync(folder,{recursive:true})
const start=+(process.argv[4]||0)
for(let i=start;i<start+ +(process.argv[3]||8);i++)for(let diff=0;diff<3;diff++){
 if(process.env.ONE_PER_SEED==="1"&&i%3!==diff)continue
 const seed=510007+7919*i,opt={girl:i%2,mom:i>>1&1,name:'지우',diff}
 const s=e.startFamily(opt,seed),policy=e.autoPolicy('balance')
 const real=policy.season, picks=[],events=[],offers=[]
 policy.season=z=>{
    const rows=e.seasonDirs(z)
    const special=rows.find(r=>['swim','vote'].includes(r.only?.key))
    if([27,36].includes(z.turn))offers.push([z.turn,...rows.map(r=>r.only?.key||r.key)])
    if(!special)return real(z)
    const v=special.only
    picks.push([z.turn,v.key])
    return {dir:v.base,once:v.key,role:'near',board:special.board}
 }
 for(let k=0;!s.end&&s.turn<52;k++){
   assert(k<3400)
   const q=e.current(s)
   if(!q){e.weekTick(s);continue}
   const kind=e.eventPlays.front(s,q)
   if(kind){
     const file=kind+'-'+seed+'-'+diff+'-'+s.turn+'.json'
     assert(!e.passOf(s,q),[s.turn,q.id,kind].join('/'))
     writeFileSync(join(folder,file),JSON.stringify({s,index:s.queue.indexOf(q)}))
     events.push([s.turn,s.week,q.id,kind,file])
   }
   if(q.kind==='story'&&q.id==='v-track'){
      const view=e.openStory(s,q)
      if(view&&view.picks.some(v=>v.i===0&&!v.why)){
        picks.push([s.turn,q.id])
        if(e.choose(s,q,0))continue
      }
   }
   e.autoItem(s,q,policy)
 }
 console.log(JSON.stringify({seed,diff,picks,events,offers}))
}
