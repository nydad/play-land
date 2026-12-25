// 저장된 시험 집을 실제 웹 빌드에서 끝까지 직접 누른다. 진행 중 저장값, 가림, 결과의 중복 지급을 확인한다.
import {resolve,join}from 'node:path'
import {pathToFileURL}from 'node:url'
import {mkdirSync,writeFileSync,readFileSync,readdirSync}from 'node:fs'
import assert from 'node:assert/strict'
const [states,out,looks='360,390,1280',kinds='swim,sprint,vote,trip,thanks,love',mode='go',select='']=process.argv.slice(2)
const {launch,serve}=await import(pathToFileURL(resolve('tests/browser.mjs')))
mkdirSync(out,{recursive:true})
const files=readdirSync(states).filter(f=>f.endsWith('.json')).sort()
const browser=await launch(),server=await serve(process.env.DIST==='1'?resolve('dist'):undefined),errors=[],notes=[]
const log=msg=>console.log(msg)
const values=(obj)=>JSON.stringify(obj)
const brief=ms=>String(ms).slice(0,180)
const toPath=(w,kind,i)=>join(out,w+'-'+kind+'-'+mode+'-'+String(i).padStart(2,'0')+'.png')
try{
 for(const width of looks.split(',').map(Number)){
  const height=({320:568,360:560,390:664,412:915,768:769,812:375,844:390,960:600,1024:768,1280:800,1440:900})[width]||720
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',isMobile:width<1050,hasTouch:width<1050})
  const err=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',x=>err.push('스크립트 '+x.message.slice(0,150)))
  page.on('response',r=>{if(r.status()>=400)err.push('통신 '+r.status()+' '+r.url().split('/').at(-1))})
  await page.goto(server.url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof view!=='undefined'&&view==='start')
  for(const kind of kinds.split(',')){
    const file=files.find(v=>v.startsWith(kind+'-'+select))
    if(!file)throw Error('찾을 수 없는 표본 '+kind+select)
    const data=JSON.parse(readFileSync(join(states,file),'utf8'))
    const route={kind,width,height,file,mode,steps:[],screens:[],over:0,short:0,stuck:[],reloads:0,errBefore:err.length}
    try{
      const started=await page.evaluate(({s:z,index})=>{
        if(typeof flowClear==='function')flowClear()
        s=z;view='game';miniRun=null
        const item=current(s),opened=eventPlays.front(s,item)
        render()
        return {index:s.queue.indexOf(item),opened,v:view}
      },data)
      assert.equal(started.opened,kind)
      for(let n=0;n<26;n++){
        await page.waitForTimeout(n?220:470)
        const snap=await page.evaluate(()=>{
          const root=document.getElementById('book'),box=document.getElementById('paper')
          const item=current(s),p=item.play||{},result=item.kind==='receipt'&&item.from==='play'
          const bounds=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round)}
          const shown=(e,b)=>b[2]>2&&b[3]>2&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).pointerEvents!=='none'
          const btns=[...document.querySelectorAll('button')].flatMap((v,index)=>{
             const b=bounds(v)
             if(!shown(v,b)||v.disabled||(!root.contains(v)&&!v.hasAttribute('data-auto')))return []
             const [x,y,w,h]=b
             const center=v.contains(document.elementFromPoint(x+w/2,y+h/2))
             const cut=v.scrollWidth>v.clientWidth+2&&getComputedStyle(v).overflowX==='hidden'
             return [{i:index,b,t:v.innerText.replace(/\s+/g,' ').trim().slice(0,82),a:v.hasAttribute('data-auto'),center,cut,c:v.className}]
          })
          const saved=read(slot)
          const show=result?eventPlays.last(s,s.queue.find(k=>k.play?.done)?.play?.kind):null
          return {v:view,id:item.id,kind:item.kind,step:p.step,result,show,scene:item.scene,plot:p.plot,p,btns,box:bounds(box),paper:[box.clientHeight,box.scrollHeight],text:root.innerText.replace(/\s+/g,' ').trim().slice(0,730),over:document.documentElement.scrollWidth-innerWidth,
           same:!!saved&&JSON.stringify(saved.queue.find(k=>k.play)?.play)===JSON.stringify(s.queue.find(k=>k.play)?.play),mini:!!miniRun}
        })
        route.steps.push(snap)
        route.over=Math.max(route.over,snap.over)
        if(!snap.same)route.stuck.push([n,'저장 직후 값 불일치'])
        const showShots=process.env.ALL==='1'||!n||snap.result||n===1||n===3||snap.step==='lost'||(kind==='vote'&&n===5)||(kind==='swim'&&n===6)
        if(showShots){
          const dest=toPath(width,kind,n)
          await page.screenshot({path:dest,timeout:60000})
          route.screens.push(dest.split('/').at(-1))
        }
        if(snap.result){
          route.done=true
          const confirm=await page.evaluate(({kind})=>{
            const item=s.queue.find(k=>k.play?.done)
            const before=JSON.stringify(s)
            const key=JSON.stringify(eventPlays.last(s,kind))
            const dup=eventPlays.close(s,item,{fx:'신뢰+9'})
            return {unchanged:before===JSON.stringify(s)&&dup.length===0,kept:key,result:read(slot).queue[0]?.scene}
          },{kind})
          assert(confirm.unchanged,'결과가 두 번 적용됨')
          assert(confirm.kept)
          assert.equal(confirm.result?.place,snap.scene?.place)
          break
        }
        if(!snap.id||!snap.p.kind)throw Error('놀이 이탈 '+brief(snap.text))
        const autos=snap.btns.filter(b=>b.a),all=snap.btns
        let wanted=autos[0]
        if(mode==='skip')wanted=all.find(v=>/건너|넘긴다|넘어간다|자동/.test(v.t))
        if(mode==='manual'&&n>0){
          if(kind==='trip')wanted=all.find(v=>v.t.includes('화장실'))||wanted
          if(kind==='swim')wanted=all.find(v=>v.t.includes('빙빙'))||all.find(v=>v.t.includes('천장'))||wanted
          if(kind==='vote')wanted=all.find(v=>v.t.includes('축구공')||v.t.includes('휴지는'))||wanted
          if(kind==='sprint'&&n===1)wanted=all.find(v=>v.t.includes('양말 한'))
        }
        if(!wanted){route.stuck.push([n,'자동 단추 수 '+autos.length]);throw Error('누를 단추 없음 '+all.map(v=>v.t).join('/').slice(0,142))}
        if(mode==='go'&&autos.length!==1)route.stuck.push([n,'자동 단추 '+autos.length+'개'])
        if(wanted.b[3]<40)route.short++
        if(wanted.cut)route.stuck.push([n,'글 잘림',wanted.t])
        if(!wanted.center)route.stuck.push([n,'누르기 전 가림',wanted.t])
        if(mode==='restore'&&(n===2||n===5)){
          const same=await page.evaluate(()=>{
            const prev=JSON.stringify(current(s).play),item=current(s)
            const saved=read(slot)
            miniRun=null
            view='game'
            s=saved
            render()
            return prev===JSON.stringify(current(s).play)&&current(s).id===item.id
          })
          route.reloads++
          assert(same,'저장 복귀')
        }
        let target=page.locator('button').nth(wanted.i)
        if(mode==='restore')target=page.locator('button[data-auto]:visible:not([disabled])').first()
        if(width<1050)await target.tap({timeout:17000})
        else await target.click({timeout:17000})
        snap.chosen=wanted.t
      }
      assert(route.done,'26회 안에 결과 없음')
    }catch(err){
      route.error=brief(err.message)
      await page.screenshot({path:toPath(width,kind,99)}).catch(()=>{})
    }
    route.errors=err.slice(route.errBefore)
    if(route.error||route.errors.length||route.over>1||route.stuck.length)errors.push([kind,width,route.error,route.errors,route.over,route.stuck.slice(0,3)])
    notes.push(route)
    writeFileSync(join(out,'routes-'+mode+'-'+looks+'.json'),JSON.stringify(notes,null,2))
    log([width,kind,route.done?'도착':'중단',route.steps.filter(step=>'chosen' in step).length,'관찰 '+route.steps.length,'가로 '+route.over,'메모 '+route.stuck.length,route.error||'',route.errors.join(' ')].join(' '))
  }
  await page.close()
 }
}finally{
 await browser.close();server.close()
}
console.log('재검사',JSON.stringify(errors).slice(0,2400))
if(errors.length)process.exitCode=1
