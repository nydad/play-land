// 윗점수 네 안내의 실제 조건을 엔진에서 검사한다. 글의 숫자와 재등장 간격은 각각 별도다.
import {strict as assert} from 'node:assert'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {engine:e}=await import(pathToFileURL(resolve('tests/engine.mjs')))
const s=e.startFamily({name:'서경',girl:1,mom:0,diff:1},705031)
const fields=['열정','피로','신뢰','자율'],tests=e.edgeNotes.filter(t=>t[0].startsWith('윗점수'))
assert.equal(tests.length,4)
let hit=0
for(const [label,check,note,again]of tests){
 const k=label.slice(3)
 assert(fields.includes(k))
 assert(note.includes('80')&&again.includes('80'))
 for(const [pts,yr,back,show]of [[79.99,7,null,false],[80,6,null,false],[80,7,null,true],[80,8,4,false],[80,8,5,true],[80,8,6,true],[88,9,5,true]]){
   Object.assign(s,{열정:68,피로:53,신뢰:72,자율:80,turn:yr*12+1,flags:{}})
   s[k]=k==='피로'?67:17
   // 4과목은 80점에 고정하고, 한 과목만 바꾸어 평균의 경계를 넘긴다.
   for(const [i,skill]of e.skills.slice(0,5).entries())s[skill]=i?80:5*pts-320
   if(back!==null)s.flags['edge_윗점수'+fields[(fields.indexOf(k)+1)%4]]=s.turn-back
   const value=!!check(s)
   assert.equal(value,show,JSON.stringify({k,yr,back,pts,show,value}))
   console.log(label,yr,pts,back??'-',value?'나옴':'보류')
   hit++
 }
}
console.log('총',hit,'건 통과')
