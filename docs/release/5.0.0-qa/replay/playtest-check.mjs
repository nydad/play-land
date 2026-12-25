// 익명 기록 도구 자체를 합성 경곗값으로 검증한다. 산출물에 시험 응답을 남기지 않는다.
import { strict as assert } from 'node:assert'
import { readFileSync, mkdirSync } from 'node:fs'
import {createServer} from 'node:http'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
const doc=readFileSync(resolve(process.argv[2]||'tools/playtest.html'))
const srv=createServer((req,res)=>{res.writeHead(req.url==='/test.html'?200:204,{'Content-Type':'text/html;charset=utf-8'});res.end(req.url==='/test.html'?doc:undefined)})
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok))
const pageUrl='http://127.0.0.1:'+srv.address().port+'/test.html'
const b=await chromium.launch(),out=process.argv[3]||'proof/playtest'
mkdirSync(out,{recursive:true})
const faults=[],traffic=[]
try{
 for(const width of [320,360,390,620,768,1366]){
  const ctx=await b.newContext({viewport:{width,height:width>720?820:740},hasTouch:width<720,isMobile:width<720,acceptDownloads:true})
  const p=await ctx.newPage();p.setDefaultTimeout(90000)
  p.on('pageerror',err=>faults.push(err.message))
  p.on('request',r=>{if(/^https?:/.test(r.url())&&r.url()!==pageUrl)traffic.push(r.url())})
  p.on('dialog',d=>d.accept())
  const btn=id=>p.locator('#'+id),click=id=>btn(id).click(),fill=(id,v)=>btn(id).fill(String(v)),drop=(id,v)=>btn(id).selectOption(v)
  const fit=async name=>{
   const r=await p.evaluate(()=>({doc:document.documentElement.scrollWidth,width:innerWidth,smalls:[...document.querySelectorAll('button,input:not([type=checkbox],[type=radio]),select')].filter(x=>x.getBoundingClientRect().width>0&&x.getBoundingClientRect().height<41).map(x=>x.id)}))
   assert(r.doc<=r.width+1,JSON.stringify([width,r,name]));assert.deepEqual(r.smalls,[])
  }
  await p.goto(pageUrl)
  await fit('첫 화면')
  await click('statsTab')
  assert.equal(await p.evaluate(()=>entries.length),0)
  assert.match(await btn('board').innerText(),/아직 점수가 없습니다/)
  await click('inTab')
  await fill('build','B');await fill('code','T01');await click('consent');await click('submit')
  assert.equal(await btn('phase').inputValue(),'minute')
  await fit('기록 화면')
  if([390,1366].includes(width))await p.screenshot({path:out+'/'+width+'-form.png',fullPage:true})
  const submit=async(code,phase,score,build='B',text='')=>{
   await fill('build',build);await fill('code',code);await drop('phase',phase)
   if(score===null)await click('skip');else await fill('score',score)
   await fill('moment',text);await drop('next','입시 정보와 원서');await p.locator('[name=again][value=yes]').check()
   await btn('consent').check();await click('submit')
  }
  await submit('T01','minute',100)
  await submit('T01','finish',95,'B','=<img src=x onerror=alert(1)>')
  await click('statsTab');await fit('결과 화면')
  const text=()=>btn('board').innerText()
  assert.match(await text(),/95점 이하/);assert.match(await text(),/종료 1명, 중단 0명/)
  await click('inTab');await submit('T02','stop',96)
  await click('statsTab')
  assert.match(await text(),/95\.5/);assert.match(await text(),/95점을 넘었습니다/);assert.match(await text(),/중단 1명/)
  await click('inTab');await submit('T02','finish',100)
  assert.match(await btn('flash').innerText(),/같은 시점/);assert.equal(await p.evaluate(()=>entries.length),4)
  await click('newForm')
  await submit('T03','stop',null)
  await submit('T04','finish',0)
  await submit('T04','again',20)
  await submit('T04','finish',99,'C')
  await click('statsTab');await drop('filter','B')
  assert.match(await text(),/63\.67/);assert.match(await text(),/유보 1명/);assert.match(await text(),/종료 2명, 중단 2명/)
  assert.equal(await p.locator('img').count(),0)
  await drop('kind','minute');assert.match(await text(),/100/);assert.doesNotMatch(await text(),/95점을 넘었습니다/)
  await drop('kind','again');assert.equal(await btn('board').locator('.stat b').first().innerText(),'20')
  await drop('kind','terminal');await drop('filter','C');assert.match(await text(),/95점을 넘었습니다/)
  await drop('filter','B');await fit('통계')
  if([390,1366].includes(width))await p.screenshot({path:out+'/'+width+'-synthetic.png',fullPage:true})
  if([390,1366].includes(width)){
   const file=async id=>{const dl=p.waitForEvent('download');await click(id);const data=await dl;return readFileSync(await data.path(),'utf8')}
   const csv=await file('csv');assert(csv.startsWith('\ufeff'));assert(csv.includes('"\u0027=<img'))
   const original=await file('json');assert.equal(JSON.parse(original).rows.length,8)
   const send=async obj=>btn('pick').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))})
   await click('delete');assert.equal(await p.evaluate(()=>entries.length),0)
   await send(JSON.parse(original));await p.waitForFunction(()=>entries.length===8);await send(JSON.parse(original));await p.waitForFunction(()=>el('flash').innerText.includes('새 기록 0건'))
   const conflict=JSON.parse(original);conflict.rows[1].score=12
   await send(conflict);await p.waitForFunction(()=>el('flash').innerText.includes('다른 응답'))
   assert.equal(await p.evaluate(()=>entries[1].score),100)
   const bad=JSON.parse(original);bad.rows[0].score=101;await send(bad);await p.waitForFunction(()=>el('flash').innerText.includes('정수'))
   assert.equal(await p.evaluate(()=>entries.length),8)
   await click('keep');await p.reload();assert.equal(await p.evaluate(()=>entries.length),8)
   await click('keep');await p.reload();assert.equal(await p.evaluate(()=>entries.length),0)
  } else{await click('delete');await p.reload();assert.equal(await p.evaluate(()=>entries.length),0)}
  console.log(width,'점수·중단·유보·중복·재도전·버전 및 가로 넘침 검사 통과')
  await ctx.close()
 }
 assert.deepEqual(traffic,[]);assert.deepEqual(faults,[])
 console.log('외부 통신 0. 가상 시험 응답은 기기 집계와 분리함.')
}finally{
 if(faults.length)console.error(faults.slice(0,3))
 await b.close();srv.close()
}
