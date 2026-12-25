// 빌드한 저장소에서 node click-ledger.mjs ../snap 24:6:1:휴대폰 108:6:1:휴대폰
// 내장 smoke 테스트와 같은 플레이어와 빠른 시계. 직접 누르기 모드에서 실제 버튼 클릭만 계수한다.
// 시작 이후 동선이 갈리므로 각 방문 구간이 비교 단위다. 클릭 숫자 자체는 난도나 재미의 단위가 아니다.
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
const [out,...cases]=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const {clockwork,hurry,launch,serve,watch,player}=await import(pathToFileURL(resolve('tests/browser.mjs')))
const browser=await launch(),server=await serve(resolve('dist'))
let fail=0
for(const key of cases){
 const [v,m,k,device='휴대폰']=key.split(':'),first=+v,months=+m,seed=+k,
       file=join(out,key.replaceAll(':','-')),label=device
 if(existsSync(file+'.json'))continue
 const w=await watch(browser,label),{page}=w,p=player(w,seed*1000+3),errs=[]
 page.on('pageerror',e=>errs.push('페이지 '+(e.stack||e.message)))
 page.on('console',e=>{if(e.type()==='error'&&/TypeError|ReferenceError/.test(e.text()))errs.push('출력 '+e.text().slice(0,750))})
 page.setDefaultTimeout(125000)
 const shot=(tag)=>page.screenshot({path:file+'-'+tag+'.png',timeout:75000})
 const save=async(done,at)=>{
  const rows=await page.evaluate(()=>window.qaEventList)
  const o={first,months,seed,device,errs,at,rows}
  console.log(key,done? '종료':'중간',at?.turn,rows.length,'흐름',rows.filter(r=>r.v==='flow').length,'이어가기',rows.filter(r=>r.f).length,'오류',errs.length)
  writeFileSync(file+(done?'.json':'.part'),JSON.stringify(o))
 }
 try {
  await page.addInitScript(clockwork,seed)
  await page.goto(server.url,{waitUntil:'load'})
  await page.waitForFunction(()=>typeof startFamily==='function'&&typeof flow!=='undefined')
  await page.evaluate(([n,t])=>{
   window.qaEventList=[]
   document.addEventListener('click',event=>{
    const b=event.target.closest('button')
    if(!b||!event.isTrusted||b.disabled||b.getAttribute('aria-disabled')==='true')return
    const q=current(s)
    const text=(b.innerText||b.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim()
    window.qaEventList.push({t:s.turn,w:s.week,v:view,k:q?.kind||'',id:q?.id||'',label:text.slice(0,90),cl:b.className,f:b.matches('.fl-go'),g:!!flow.gate,opts:[...document.querySelectorAll('button')].filter(z=>z.offsetHeight>0&&!z.disabled&&!z.closest('header,footer,#paper .fp-strip')).length})
   },true)
   s=startFamily({name:'하람',girl:n%2,mom:1},20260301+n)
   if(t>24)fastForward(s,t)
   view='game';flow.tap=true;render()
  },[seed,first])
  await hurry(page,8)
  let last='',step=0,since=0,at,loaded=0
  const seen=new Set()
  for(let guard=0;guard<4200;guard++){
   at=await page.evaluate(()=>{const q=current(s);return{v:view,turn:s.turn,week:s.week,k:q?.kind,id:q?.id,end:!!s.end,len:window.qaEventList.length,gate:!!flow.gate,tap:tapOn(),dialog:!!document.querySelector('dialog[open]'),panel:!!document.querySelector('.fp-strip[aria-expanded="true"]'),bt:!!document.querySelector('.fl-go:not([disabled])')}})
   if(errs.length&&process.env.TRACE_STALL!=='1'){
    const context=await page.evaluate(()=>({turn:s.turn,week:s.week,lines:flow.lines.map(l=>[l.week,l.with,!!l.why,l.text?.slice(0,40)]),heading:flow.heading}))
    console.error('오류 시점',JSON.stringify(context))
    throw Error(errs[0])
   }
   if(at.turn>=first+months||at.end)break
   if(at.turn<first)throw Error('시작 시점보다 전이다')
   const pos=[at.v,at.turn,at.week,at.k,at.id].join('.')
   if(last!==pos){last=pos;step=0;since=Date.now()}
   if(++step>180||Date.now()-since>160000)throw Error('진행 정지 '+JSON.stringify(at)+' '+(await p.buttons()).map(z=>z.text.slice(0,24)).join('|'))
   if(!seen.has(at.v)&&['season','story','marks','eve','flow','exam','apply','mini'].includes(at.v)){seen.add(at.v);await shot(at.v)}
   if(at.len>=loaded+25){loaded=at.len;await save(false,at)}
   if(at.v==='flow'){
    if(at.dialog && !(await p.tapOn('닫기')))await page.keyboard.press('Escape')
    if(at.panel)await p.tapOn('','.fp-strip[aria-expanded="true"]')
    if(at.bt)await p.tapOn('','.fl-go')
    await page.waitForTimeout(85)
    continue
   }
   const bs=await p.choices()
   if(!bs.length&&!(await p.buttons()).some(b=>b.inside)){
    if(step>=7&&step%5===2)await p.hurry()
    else await page.waitForTimeout(110)
    continue
   }
   await p.press(at.k==='end'?/대에 간다|가지 않는다|입학한다|다른 길로 간다/:null)
   await page.waitForTimeout(95)
  }
  if(!at.end&&at.turn<first+months)throw Error('도달하지 못했다')
  if(errs.length)throw Error(errs[0])
  await save(true,at)
 }catch(e){fail++;errs.push(e.message);console.error(key,e.message.slice(0,290));await save(false,{}).catch(()=>{});await shot('stop').catch(()=>{})}
 finally{await w.context.close()}
}
await browser.close();server.close();process.exitCode=Number(fail>0)
