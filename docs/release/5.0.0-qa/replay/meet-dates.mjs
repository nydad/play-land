// 대회가 밀린 7개 실제 일정과 제때 열린 대회 2개를 같은 화면에서 대조한다.
import {resolve,join}from 'node:path'
import {pathToFileURL}from 'node:url'
import {mkdirSync,readFileSync,readdirSync}from 'node:fs'
import assert from 'node:assert/strict'
const [states,out,mode='new',sizes='360,1280']=process.argv.slice(2)
const {serve,launch}=await import(pathToFileURL(resolve('tests/browser.mjs')))
const files=readdirSync(states).filter(f=>/^(swim|sprint)-/.test(f)&&f.endsWith('.json')).sort()
const browser=await launch(),server=await serve(process.env.DIST==='1'?resolve('dist'):undefined),errors=[]
mkdirSync(out,{recursive:true})
const picked=new Set()
let off=0,repeat=0
try{
 for(const width of sizes.split(',').map(Number)){
  const height=width===360?560:width===390?664:800
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',isMobile:width<900,hasTouch:width<900})
  page.setDefaultTimeout(90000)
  page.on('pageerror',x=>errors.push(String(x).slice(0,120)))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().split('/').at(-1))})
  await page.goto(server.url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof view!=='undefined'&&view==='start')
  const control=new Set()
  for(const file of files){
   const data=JSON.parse(readFileSync(join(states,file),'utf8'))
   const turn=data.s.turn,kind=file.split('-')[0],late=turn!==(kind==='swim'?29:50)
   if(!late&&control.has(kind))continue
   if(!late)control.add(kind)
   picked.add(file)
   const exp=kind==='swim'?((turn+2)%12+1)+'월 토요일':'중1 '+((turn+2)%12+1)+'월'
   const open=async d=>{
    const when=await page.evaluate(({s:z,index})=>{
     flowClear();s=z;view='game';miniRun=null
     const item=current(s),front=eventPlays.front(s,item)
     render()
     return {i:s.queue.indexOf(item),front}
    },d)
    assert.equal(when.i,d.index)
    assert.equal(when.front,kind)
    await page.waitForFunction(()=>document.querySelector('#book .tag')&&document.querySelector('#book .mini-rule'))
    await page.waitForTimeout(380)
    return page.evaluate(()=>{
     const b=document.getElementById('book')
     const buttons=[...b.querySelectorAll('button')].filter(e=>!e.disabled&&e.offsetWidth>0)
     const good=buttons.every(e=>{
      const r=e.getBoundingClientRect(),p=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
      return r.bottom<=innerHeight+1&&r.top>=0&&(p===e||e.contains(p))
     })
     return {tag:b.querySelector('.tag').innerText,caption:stamp(s),all:document.body.innerText,count:buttons.length,good,over:document.documentElement.scrollWidth-innerWidth}
    })
   }
   const r=await open(data)
   const status=exp!==r.tag?'어긋남':'일치'
   if(status==='어긋남')off++
   const screenshot=width+'-'+file.slice(0,-5)+'.png'
   await page.screenshot({path:join(out,screenshot)})
   console.log([file,width,r.caption,r.tag,exp,status,r.count,r.good,r.over].join('\t'))
   assert(r.count>=2&&r.good&&r.over<=1,JSON.stringify([screenshot,r.count,r.good,r.over]))
   assert.equal(status==='어긋남',mode==='base'&&late,file)
   if(mode!=='base')assert.equal(/8월에 하려던|5월부터 기다린/.test(r.all),late)
   if(late){
     const saved=await page.evaluate(()=>{const z=read(slot);return {s:z,index:z.queue.findIndex(q=>q.play)}})
     const again=await open(saved)
     assert.equal(r.tag,again.tag);assert.equal(r.caption,again.caption)
     repeat++
   }
  }
  await page.close()
 }
 assert.equal(picked.size,9)
 assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
console.error('가족',picked.size,'일정 표기 오류',off,'다시 열기',repeat)
