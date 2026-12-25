// 실제 스테이지와 학년말 함수로 합성한 시험 화면. 정해진 학년과 행동, 촬영 시각만 제어한다.
// 저장소 루트 npm run build 뒤 node tall-screen.mjs 저장소폴더 결과폴더 [기록할 가족 수].
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const [dir='trytall',out='proof/tall',limit='6']=process.argv.slice(2)
const {serve,launch}=await import(pathToFileURL(resolve(dir,'tests/browser.mjs')))
mkdirSync(out,{recursive:true})
const server=await serve(resolve(dir,'dist'),(p,txt)=>p.endsWith('.js')?txt
  .replace('return {\n    artLoad,',`globalThis.sprites={draw, get play(){return play},ready(){return play?.tableau===tableau&&(!play.small||miniReady(play))},miniSheet,gauge,bodyFrame,fitted,artLoad,inHand,profile(){return {act:play.act,place:play.tableau.key,small:play.small,cast:play.cast.map(a=>miniSheet(a.role,play.o)),walk:play.way?.moving}}};return {\n    artLoad,`)
  .replace('const stand = () => drawTall(pen, img, frame, x, sole, k, { flip, bend })',`if(globalThis.sprites?.trace)globalThis.sprites.trace.push({sheet,row,cell,air,x,sole,k,v:frame.v,standing:standing.tall,step:way.step,moving:!!way.moving,flip});const stand = () => drawTall(pen, img, frame, x, sole, k, { flip, bend })`):txt)
const browser=await launch(),faults=[],stats=[],capture=(name)=>out+'/'+name
try{
 const page=await browser.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:1})
 page.on('pageerror',e=>faults.push(e.message))
 page.setDefaultTimeout(60000)
 await page.goto(server.url,{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>globalThis.sprites && typeof view!=='undefined' && view==='start')
 const report=await page.evaluate(async()=>{
   const T=sprites, keys=['mini-girl2','mini-boy2','mini-girl3','mini-boy3','mini-girl4','mini-boy4','mini-parents','mini-parents2']
   const started=Date.now()
   await T.artLoad([...keys,'grow','examcrowd','mini-girl1','mini-boy1'])
   while(!keys.every(k=>T.inHand.has(k))&&Date.now()-started<50000)await new Promise(r=>setTimeout(r,40))
   return keys.flatMap(k=>Array.from({length:8},(_,cell)=>{
     const v=T.bodyFrame(k,cell,164)
     return {sheet:k,cell,auto:T.fitted(k,cell),scale:v.v,wide:v.wide,tall:v.tall,...(cell<2||k.includes('parents')&&cell>=4&&cell<6?T.gauge(k,cell):{})}
   }))
 })
 writeFileSync(capture('gauge.json'),JSON.stringify(report,null,2))
 assert(report.every(d=>d.auto&&d.scale===1&&d.wide===1),JSON.stringify(report.filter(d=>d.scale!==1).slice(0,2)))
 console.log('그림 64칸 중복 확대 없음. 실제 키 범위',Math.min(...report.map(d=>d.tall)),Math.max(...report.map(d=>d.tall)))
 const jobs=[
  ['walk','gate','child','go','학교 앞에서 친구를 기다린다.'],
  ['walk','street','me','go','오늘은 둘이 같이 걸었다.'],
  ['write','classroom','child','desk','마저 풀 문제가 하나 남았다.'],
  ['doze','classroom','child','desk','고개가 자꾸만 떨어진다.'],
  ['sleep','classroom','child','desk','연필을 쥔 채로 잠들었다.'],
  ['cheer','playground','child','up','두 손이 번쩍 올라갔다.'],
  ['phone','playground','child','low','친구가 보낸 사진이 재밌나 보다.'],
  ['down','playground','child','low','조금 혼자 있고 싶다고 했다.'],
  ['phone','street','meOnly','up','지금 회사에서 나가는 길이에요.'],
 ]
 const homes=[['girl3',1,1,9],['boy2',0,0,5],['girl2',1,0,5],['boy3',0,1,9],['girl4',1,0,10],['boy4',0,1,10]].slice(0,+limit)
 for(const [id,girl,mom,y] of homes){
  await page.evaluate(({girl,mom,y})=>{
   s=startFamily({name:'하람',girl,mom,diff:1,area:1},512814+girl)
   s.turn=y*12+2;s.week=1;s.queue=[];s.affair=s.scar=null;s.hush=0;s.flags.separate=false
   view='game';flowClear();flowView();flowClear()
  },{girl,mom,y})
  for(const [i,[run,place,who,kind,msg]] of jobs.entries()){
   const code=id+'-'+i+'-'+run
   await page.evaluate(({run,place,who,msg})=>{
     flowClear();flow.lines=[]
     showLine({run,place,who,light:'day',text:msg,span:5.5})
     flowClear()
   },{run,place,who,msg})
   await page.waitForFunction(()=>sprites.ready(),undefined,{timeout:45000})
   const check=await page.evaluate(()=>sprites.profile())
   console.log(code,check.place,check.act,check.small,check.cast.join('/'))
   assert.equal(check.small,kind,JSON.stringify(check))
   if(who!=='meOnly')assert(check.cast.includes('mini-'+id),JSON.stringify(check))
   const shots=run==='walk'?[300,560,840,1050]:run==='cheer'?[380]:[1100]
   const pieces=[]
   for(const [j,t]of shots.entries()){
    const d=await page.evaluate((t)=>{
      const T=sprites, b=document.getElementById('stage'), r=b.getBoundingClientRect()
      T.trace=[]
      T.draw(T.play.born+T.play.held+t)
      const a={trace:T.trace,pixels:b.toDataURL('image/jpeg',.96),held:document.getElementById('book').classList.contains('held'),rect:[r.x,r.y,r.width,r.height],off:document.documentElement.scrollWidth>innerWidth+1}
      T.trace=null
      return a
    },t)
    const {pixels,...info}=d
    assert(info.trace.length>0,'스테이지의 온몸 그림이 없음 '+JSON.stringify(info))
    assert(info.trace.every(v=>v.v===1&&Number.isFinite(v.x)&&Number.isFinite(v.sole)))
    if(run==='cheer')assert(info.trace[0].air>.95,JSON.stringify(info.trace))
    assert(!info.off&&info.rect[2]>120&&info.rect[3]>80,JSON.stringify(info.rect))
    writeFileSync(capture(code+'-'+j+'.jpg'),Buffer.from(pixels.split(',')[1],'base64'))
    pieces.push(info)
   }
   stats.push({id,code,check,pieces})
   if(run==='walk')assert(pieces.some(x=>x.trace.some(v=>v.moving)),'보행 정지 '+JSON.stringify(pieces[0]))
   if(i<3||i===5||i===7)await page.screenshot({path:capture(code+'.png')})
  }
 }
 for(const girl of (+limit<2?[1]:[1,0])){
  for(const y of [2,3,4,5,6,7,8,9]){
   const data=JSON.parse(readFileSync((process.argv[5]||'sim/years')+'/'+girl+'x'+y+'.json','utf8'))
   await page.evaluate((house)=>{
     flowClear()
     s=house
     s.week=3;s.queue=[{kind:'yearend',week:3}]
     view='game';yearEndView()
   },data)
   const marks=page.locator('.yr-yearend canvas')
   await marks.waitFor()
   await page.waitForTimeout(1600)
   const label=await marks.getAttribute('aria-label'),rect=await marks.boundingBox()
   assert.match(label,/키, 3월 .*cm 지금 .*cm/)
   if(y<8){const [from,to]=label.match(/[0-9.]+(?=cm)/g).map(Number);assert(from<to,label)}
   assert(rect&&rect.width>145&&rect.x>=-1&&rect.x+rect.width<=391,JSON.stringify(rect))
   console.log('키 재기',girl,y,label)
   const code='year-'+(girl?'girl':'boy')+y
   await page.screenshot({path:capture(code+'.png')})
   stats.push({code,label,rect})
  }
 }
 assert.equal(faults.length,0,JSON.stringify(faults))
 console.log('화면',stats.length,'오류',faults.length)
}finally{
 writeFileSync(capture('traces.json'),JSON.stringify({stats,faults},null,2))
 await browser.close();server.close()
}
