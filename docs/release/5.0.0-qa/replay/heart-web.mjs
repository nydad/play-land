// 아이가 흘려 준 말을 듣고 판을 나갔다가 다시 들어와 맞힌다. 단추는 실제 화면에서 누른다.
import {resolve,join}from 'node:path'
import {pathToFileURL}from 'node:url'
import {mkdirSync,readFileSync}from 'node:fs'
import assert from 'node:assert/strict'
const [states,ref,out,version='new',looks='360,1280']=process.argv.slice(2)
const {serve,launch}=await import(pathToFileURL(resolve('tests/browser.mjs')))
const server=await serve(process.env.DIST==='1'?resolve('dist'):undefined),browser=await launch(),errors=[]
const data=readFileSync(ref,'utf8').trim().split('\n').map(JSON.parse).filter(r=>r.ambiguous)
const cases=[...new Map(data.map(x=>[x.id,x])).values()]
mkdirSync(out,{recursive:true})
try{
 for(const width of looks.split(',').map(Number)){
  const height=width===360?560:width===390?664:800
  const page=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,reducedMotion:'reduce'})
  page.setDefaultTimeout(90000)
  page.on('pageerror',x=>errors.push(String(x).slice(0,120)))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().split('/').at(-1))})
  await page.goto(server.url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof view!=='undefined'&&view==='start')
  const click=async btn=>{await btn.scrollIntoViewIfNeeded();if(width<900)await btn.tap();else await btn.click()}
  for(const [i,ex] of cases.entries()){
   const {s:state}=JSON.parse(readFileSync(join(states,ex.file),'utf8'))
   const screen=await page.evaluate(z=>{
     flowClear();s=z;view='game';miniRun=null
     const list=thanksPlay.cards(s),right=list.findIndex(r=>r.right),hint=thanksPlay.hint(s,list)
     render()
     return {right,hint}
   },state)
   assert.equal(screen.right,ex.right)
   assert.equal(screen.hint===ex.hint,version==='base')
   const b=page.locator('#book')
   await click(b.getByRole('button',{name:'옆에 앉는다'}))
   const card=b.locator('button.pl-flip')
   await card.first().waitFor()
   if(i%2===1)await click(card.nth(0))
   await click(b.getByRole('button',{name:'힌트 하나만 줘'}))
   await b.locator('.pl-say').filter({hasText:screen.hint}).waitFor()
   await page.waitForTimeout(350)
   const check=await page.evaluate(()=>{
     const pick=document.querySelectorAll('#book .pl-flip'),r=read(slot)
     return {qty:pick.length,over:document.documentElement.scrollWidth-innerWidth,cut:[...pick].filter(z=>z.scrollWidth>z.clientWidth+2).length,
       hint:current(r)?.play?.hint,wrong:current(r)?.play?.wrong?.length||0,ends:Math.round(pick[pick.length-1].getBoundingClientRect().bottom)}
   })
   console.log([ex.file,ex.id,width,check.wrong,screen.hint,check.ends,check.cut,check.over].join('\t'))
   assert.equal(check.qty,4);assert.equal(check.over<=1,true);assert.equal(check.cut,0)
   assert.equal(check.hint,true);assert.equal(check.wrong,i%2)
   await page.screenshot({path:join(out,width+'-'+ex.id+'.png')})
   await page.evaluate(()=>{flowClear();s=read(slot);view='game';miniRun=null;render()})
   await b.locator('.pl-say').filter({hasText:screen.hint}).waitFor()
   await click(card.nth(ex.right))
   await b.getByRole('button',{name:'확인',exact:true}).last().waitFor()
   const how=await page.evaluate(()=>current(s).play.how)
   assert.equal(how,'late')
   await click(b.getByRole('button',{name:'확인',exact:true}).last())
   await page.waitForFunction(()=>eventPlays.last(s,'thanks')?.turn===s.turn)
   const end=await page.evaluate(()=>eventPlays.last(s,'thanks'))
   assert.equal(end.how,'late')
  }
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
console.error('단서',cases.length,'화면별 검사 완료')
