// 첫 가족의 졸업 직전 기록에서 실제 종료 처리 후 브라우저를 다시 열어 다음 자녀를 직접 만든다.
// node auto-home.mjs 졸업직전.json 증거폴더 on|off 390,1280
import {resolve,join} from 'node:path'
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [file,dir,expect='off',sizes='390']=process.argv.slice(2)
const {launch,watch,player,serve}=await import(pathToFileURL(resolve('tests/browser.mjs')))
const server=await serve(process.env.DIST?resolve('dist'):undefined),browser=await launch(),out=[]
mkdirSync(dir,{recursive:true})
try{
 for(const n of sizes.split(',').map(Number)){
  const w=await watch(browser,n===390?'휴대폰':'PC'),{page}=w,p=player(w,1003)
  page.setDefaultTimeout(180000)
  const err=[]
  page.on('pageerror',e=>err.push(String(e.message)))
  const {s:z}=JSON.parse(readFileSync(file,'utf8'))
  await page.goto(server.url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof startFamily==='function'&&view==='start')
  const prior=await page.evaluate(x=>{
    const q=current(x)
    if(q.kind!=='end')throw Error(q.kind)
    autoItem(x,q,autoPolicy('balance'))
    if(!x.end||x.version!==3)throw Error('졸업 기록이 없다')
    put(slot,x)
    put(autoKey,{on:true,way:'balance',mode:'all',from:null})
    return {old:x.name,title:x.end.title}
  },z)
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>view==='start'&&auto.on&&read(slot)?.end)
  const load=await page.evaluate(()=>[view,auto.on,auto.chosen,read(slot).name])
  await page.getByRole('button',{name:/처음부터|새로 시작|새 가족/}).first().click()
  const box=page.getByRole('textbox').first()
  await box.waitFor({state:'visible',timeout:20000})
  await box.fill('새봄')
  const picks=[]
  for(let i=0;i<28;i++){
   const st=await page.evaluate(()=>({started:view!=='start'&&s?.name==='새봄',v:view,first:s?.name}))
   if(st.started)break
   await page.waitForTimeout(530)
   const word=await p.press(/할게요|다음|시작|좋아|이대로|계속|들어|정했어|새봄이네/)
   picks.push(word?.slice(0,23))
   await page.waitForTimeout(270)
  }
  await page.waitForFunction(()=>view!=='start'&&s?.name==='새봄',{},{timeout:20000})
  const after=await page.evaluate(()=>({name:s.name,view,turn:s.turn,on:auto.on,chosen:auto.chosen,stored:read(autoKey)?.on,timer:!!auto.timer}))
  await page.screenshot({path:join(dir,n+'-새봄.png')})
  out.push({n,prior,load,picks,after,err})
  console.log(JSON.stringify(out.at(-1)))
  writeFileSync(join(dir,'roll.json'),JSON.stringify(out))
  assert.deepEqual(err,[])
  assert.equal(after.on,expect==='on')
  assert.equal(after.stored,after.on)
  assert.equal(after.timer,after.on)
  await w.context.close()
 }
}finally{server.close();await browser.close()}
