// 부모의 거실 장면만 분리해 고3에서 전신이 나오고 경계에서는 상반신을 유지하는지 확인한다.
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]||'.'),out=process.argv[3]||'proof/parents'
const {serve,launch}=await import(pathToFileURL(resolve(dir,'tests/browser.mjs')))
const server=await serve(resolve(dir,'dist'),(p,t)=>p.endsWith('.js')?t
 .replace('return {\n    artLoad,',`globalThis.elderQA={get play(){return play},check(){return play?.tableau===tableau&&(!play.small||miniReady(play))},info(){return {place:play.tableau.key,act:play.act,small:play.small,home:!!play.o.homey,people:play.cast.map(a=>[miniSheet(a.role,play.o),rowOf(a.role,play.o)]),face:play.tableau.face,worry:play.tableau.worry,caller:!!play.tableau.caller}},draw,artLoad};return {\n    artLoad,`)
 .replace('const stand = () => drawTall(pen, img, frame, x, sole, k, { flip, bend })',`globalThis.elderQA?.trace?.push({sheet,row,cell,air,x,sole,k,v:frame.v,standing:standing.tall,step:way.step,moving:!!way.moving,flip});const stand = () => drawTall(pen, img, frame, x, sole, k, { flip, bend })`):t)
const b=await launch(),stats=[],issues=[]
try{
 mkdirSync(out,{recursive:true})
 const p=await b.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(80000)
 p.on('pageerror',e=>issues.push(e.message))
 await p.goto(server.url,{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>globalThis.elderQA&&typeof view!=='undefined'&&view==='start')
 const tests=[
  ['phone','meOnly','living','휴대폰에서 주말에 찍은 사진을 다시 열었다.','low',2],
  ['sleep','partnerOnly','living','입시 설명 영상을 틀어 놓고 잠들었다. 끄려고 하면 듣고 있다고 한다.','low',3],
  ['walk','meOnly','living','손에 들고서 안경을 한참 찾았다.','go',0],
  ['doze','meOnly','living','소파에 기대서 잠깐 눈을 붙였다.','low',3],
  ['phone','meOnly','living','담임 선생님한테 전화가 왔다.','',null],
  ['phone','meOnly','living','아이 걱정에 담임 선생님께 전화를 드렸다.','',null,'quiet'],
  ['phone','meOnly','living','휴대폰에 사진이 도착했다.','',null,'',8],
  ['sleep','meOnly','living','소파에서 조는 중이다.','',null,'',8],
  ['walk','meOnly','living','거실을 빙빙 돌았다.','',null,'quiet'],
  ['walk','me','street','학교에서 돌아오는 길이다.','go',0],
  ['write','child','classroom','숙제를 마치는 중이다.','desk',2],
  ['phone','meOnly','living','배우자가 전화를 걸어 야근한다고 했다.','',null,'home'],
  ['phone','partnerOnly','living','단톡방에서 연락이 오자 걱정이 앞섰다.','',null],
  ['walk','partnerOnly','living','큰소리로 싸웠다.','',null,'home'],
  ['sleep','partnerOnly','living','소파를 펴서 짐을 내놓았다.','',null,'quiet'],
  ['phone','partnerOnly','living','저녁에 찍은 사진을 보며 웃었다.','low',2,'giggle',10],
  ['sleep','partnerOnly','living','소파에서 쉬는 중이다.','low',3,'sleepy',10],
 ]
 for(const mom of [1,0]){
  for(const [i,[run,who,place,text,kind,cell,face='',yr=9]] of tests.entries()){
   const code=String(mom)+'-'+String(i).padStart(2,'0')+'-'+run
   await p.evaluate(({mom,yr,run,who,place,text,face})=>{
    s=startFamily({name:'태윤',girl:mom,mom,diff:1,area:1},512814+mom)
    s.turn=yr*12+2;s.week=1;s.queue=[];s.affair=s.scar=null;s.hush=0;s.flags.separate=false
    view='game';flowClear();flowView();flowClear();flow.lines=[]
    showLine({run,place,who,face,light:'day',text,span:5.5})
    flowClear()
   },{mom,yr,run,who,place,text,face})
   await p.waitForFunction(()=>elderQA.check())
   const res=await p.evaluate(()=>{
    const a=elderQA, el=document.getElementById('stage')
    a.trace=[]
    a.draw(a.play.born+a.play.held+1100)
    const r={trace:a.trace,check:a.info(),overflow:document.documentElement.scrollWidth>innerWidth+1,shot:el.toDataURL('image/jpeg',.96)}
    a.trace=null
    return r
   })
   const {shot,...x}=res
   stats.push({...x,code})
   writeFileSync(out+'/'+code+'.jpg',Buffer.from(shot.split(',')[1],'base64'))
   if([0,1,2,4,5,6].includes(i))await p.screenshot({path:out+'/'+code+'.png'})
   console.log(code,x.check.place,x.check.act,x.check.small||'상반신',x.check.people.join('/'),x.check.worry||'-')
   if(x.check.small!==kind||x.overflow)issues.push([code,'출력',x.check])
   if(kind){
     if((i<=3||i>=15)&&(!x.trace.some(t=>t.sheet==='mini-parents2'&&t.row===((who==='meOnly')===!!mom?0:4)&&t.cell===cell&&t.v===1)))issues.push([code,'자세',x.trace])
     if(!x.trace.length||x.trace.some(t=>!Number.isFinite(t.x)||!Number.isFinite(t.sole)))issues.push([code,'위치',x.trace])
   }
  }
 }
 console.log('화면',stats.length,'이상',issues.length)
 assert.equal(issues.length,0,JSON.stringify(issues).slice(0,420))
}finally{
 writeFileSync(out+'/status.json',JSON.stringify({stats,issues},null,1))
 await b.close();server.close()
}
