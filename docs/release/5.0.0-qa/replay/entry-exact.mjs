// 40주째에 옆집으로 한 번 다시 뽑아 만났던 바로 그 집이 첫 시도에 나오는지 확인한다.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {isDeepStrictEqual}from 'node:util'
const {engine:e}=await import(pathToFileURL(resolve('tests/engine.mjs')))
const L=e.lastYear
const start=Date.UTC(2026,11,21)-9*3600000,span=7*86400000
const seen=new Set()
for(let i=0;i<48;i++){
 const now=start+i*span,x=L.week(now),y=L.week(now+span-1),z=L.week(now+48*span)
 assert.equal(x.n,i+1);assert.equal(y.n,x.n)
 assert.equal(z.kind,x.kind);assert.equal(z.seed,x.seed)
 if(i)assert.equal(L.week(now-1).n,i)
 seen.add([x.kind,x.seed].join('/'))
}
assert.equal(seen.size,48)
function grow(args){
 const g=L.grower(args);let r
 for(let i=0;!r;i++){
  assert(i<200000)
  r=g.step(0)
 }
 return {r,miss:g.missed}
}
for(const turn of [40,88]){
 const x=L.week(start+(turn-1)*span)
 assert.equal(x.kind,'broke')
 const {girl,mom,diff,area}=x.options
 assert.deepEqual([girl,mom,diff,area],[0,0,1,4])
 const before=grow({...x,seed:564846}),next=grow({...x,seed:572765})
 assert.equal(before.r.seed,572765);assert.equal(before.miss,1)
 assert.equal(next.miss,0);assert.equal(next.r.seed,572765)
 assert(L.kinds.broke.is(next.r.z))
 const a=before.r.z,b=next.r.z
 const changes=Object.keys({...a,...b}).filter(k=>!isDeepStrictEqual(a[k],b[k]))
 console.log(turn,'주',before.miss,'→',next.miss,'난수',next.r.seed,'현금',b.현금,'학비',b.costs.학비,'차이',JSON.stringify(changes))
 assert.deepEqual(changes,[])
}
console.log('48주 월요일 0시와 다음 주 직전, 둘째 순환과 40·88주 초기 가정 전체 상태 대조 통과')
