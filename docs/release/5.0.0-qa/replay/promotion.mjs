// 승진 재도전 표시와 실제 발표를 대조한다. 4가지 이력 × 선택지 2개.
// 실제 난수와 게임 선택 함수를 쓴다. 이력은 경계를 겨냥해 만들어 넣은 시험 조건이다.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {engine:e}=await import(pathToFileURL(resolve('tests/engine.mjs')))
const exact=process.argv.includes('--exact')
let over=0
for(const again of [0,1])for(const work of [9,10])for(const pick of [0,1]){
 const odds=[[.75,.40],[.85,.50],[.90,.55],[.95,.65]][2*again+Number(work>=10)][pick]
 const id=again?'r-rise-again':'r-rise',key='rise/'+(1+again)
 let seed=1
 while(e.roll({seed},key,0)<odds)seed++
 const s=e.startFamily({name:'이안',girl:1,mom:1,diff:1,area:1},seed)
 s.turn=e.turnOf(again?'중3-9':'중2-9')
 s.flags.rise=again
 s.history=Array.from({length:work},(_,t)=>({turn:t+26,role:'work'}))
 const q={kind:'story',id,week:1};s.week=1;s.queue=[q]
 const v=e.openStory(s,q),o=v.picks.find(o=>o.i===pick)
 assert(o&&!o.why,JSON.stringify(o))
 assert(e.choose(s,q,pick))
 const after=s.due.find(d=>d.id===(again?'r-rise-end':'r-rise-miss'))
 assert(after&&after.turn===s.turn+3&&!s.flags.riseWin,JSON.stringify(s.due))
 if(o.board.includes('열 번에 10번'))over++
 const percent=Math.round(odds*100)
 if(exact)assert(o.board.includes(percent+'%'),o.board)
 console.log(JSON.stringify({id,work,pick,seed,percent,label:o.board,rand:e.roll(s,key,0),december:after.id}))
}
assert.equal(over,exact?0:1)
