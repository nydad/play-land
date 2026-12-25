// 통합판 렌더러로 집에서 부모의 전신 그림이 실제로 선택되는지를 측정한다.
// 여섯 학년·성별 조건과 열두 장소, 주야, 동작 7가지, 등장인물 5가지를 교차한다.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {strict as assert} from 'node:assert'
const dir=resolve(process.argv[2]||'.')
const {serve,launch}=await import(pathToFileURL(resolve(dir,'tests/browser.mjs')))
const server=await serve(resolve(dir,'dist'),(p,t)=>p.endsWith('.js')?t
 .replace('return {\n    artLoad,','globalThis.showMini={tableauOf,makeCast,fitsSmall,miniSheet,homey,grounds,groundOf,motions,posesOf};return {\n    artLoad,'):t)
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:390,height:760},isMobile:true})
 p.setDefaultTimeout(140000)
 await p.goto(server.url,{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>globalThis.showMini&&typeof view!=='undefined'&&view==='start')
 const records=await p.evaluate(()=>{
   const t=showMini, logs=[],cases=[[8,1,1],[9,1,0],[9,0,1],[10,1,0],[10,0,1],[8,0,0]]
   for(const [y,girl,mom]of cases){
    const s=startFamily({name:'하람',girl,mom,diff:1},324151+girl)
    s.turn=y*12+1;s.week=1
    for(const place of [...t.homey,'door','gate','street']){
     for(const light of ['day','night'])for(const act of ['walk','talk','rest','phone','write','sleep','cheer'])for(const who of ['meOnly','partnerOnly','me','partner','couple']){
      const tab=t.tableauOf(s,{place,who,light,text:''},{run:true,act,span:5,face:'',emote:'',big:false,alarm:''})
      const o=tab.facts,c=t.makeCast(tab,o),kind=t.fitsSmall(tab,c),name=t.miniSheet(c[0]?.role,o),bg=t.groundOf(tab)
      logs.push([y,girl,mom,place,light,act,who,tab.key,!!o.homey,name,kind||'',!!bg?.suit,!!bg?.go,!!tab.worry])
     }
    }
   }
   return logs
 })
 assert.equal(records.length,6*12*2*7*5)
 const common=records.filter(x=>x[9]==='mini-parents'),possible=records.filter(x=>x[9]==='mini-parents2')
 console.log('대상',records.length,'젊은 부모 선택',common.length,'전신',common.filter(x=>x[10]).length,'중년 부모 선택',possible.length,'전신',possible.filter(x=>x[10]).length)
 console.log('중년 전신 장소',JSON.stringify([...new Set(possible.filter(x=>x[10]).map(x=>x[7]))]))
 fs.writeFileSync(process.argv[3]||'places.json',JSON.stringify(records))
}finally{await b.close();server.close()}
