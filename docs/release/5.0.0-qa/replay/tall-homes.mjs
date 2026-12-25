import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {engine:e}=await import(pathToFileURL(resolve('tests/engine.mjs')))
const out=process.argv[2]||'../sim/years';fs.mkdirSync(out,{recursive:true})
for(const girl of [1,0]){
 const f=e.startFamily({name:'하람',girl,mom:1-girl,diff:1,area:1},512814+girl)
 const p=e.autoPolicy('balance')
 for(let i=0;!f.end;i++){
  assert(i<5000)
  const q=e.current(f)
  if(!q){e.weekTick(f);continue}
  if(q.kind==='yearend'||(f.turn%12===11&&f.week===3&&!fs.existsSync(out+'/'+girl+'x'+e.year(f)+'.json'))){
   const a=e.yearDays.yearEnd(f,true)
   console.log(girl,f.turn,e.year(f),q.kind,a.then,a.now)
   fs.writeFileSync(out+'/'+girl+'x'+e.year(f)+'.json',JSON.stringify(f))
  }
  e.autoItem(f,q,p)
 }
}
