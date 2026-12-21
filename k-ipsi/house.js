"use strict";
// 교대표는 한 달의 왕복 횟수를 네 주로 나눈다. 시간과 이동비는 월 단위로 반올림한다.
function ridesFor(s,p,trips,way){
 const schedule=p.drive===3?(p.shift||[0,1,0,1]):Array(4).fill(p.drive)
 const inUse=trips>0?trips/4:0
 const cnt=[0,1,2].map(who=>schedule.filter(k=>k===who).length)
 const driverHours=way*2*trips/60*1.5+trips*.32
 const driver=Math.ceil(driverHours),mine=Math.ceil(driverHours*cnt[0]/4),other=Math.ceil(driverHours*cnt[1]/4)
 const bus=cnt[2]*inUse
 const wait=Math.ceil(bus*6/60)
 const rush=!!(trips&&schedule[s.partner.busy]===1&&s.partner.money)
 const fare=trips?Math.ceil(way*trips/38)+Math.ceil((year(s)>=4?5:12)*cnt[2]/4):0
 return {driver,mine,other:other+(rush?4:0),bus,wait,rush,fare,split:!!(trips&&cnt[0]&&cnt[1]),ridesWithMe:cnt[0]*inUse}
}
function shiftPanel(){
 const parentsNow=parents(s),names=[parentsNow[0],parentsNow[1],year(s)<4?'셔틀':'셔틀·버스']
 const candidate={...s.plan,drive:3,shift:[...(s.plan.shift||[0,1,0,1])]}
 const draw=()=>{
  const b=planPreview(s,candidate)
  const prompt=s.partner.money?(s.partner.busy+1)+'주차에 '+parentsNow[1]+' 추가 근무. 픽업을 맡으면 인수인계 4시간이 더 들어요.':parentsNow[1]+' 일정 · '+s.partner.line
  const options=candidate.shift.map((driver,i)=>'<div class="duty"><span>'+(i+1)+'주</span>'+names.map((name,j)=>btn(name,()=>{candidate.shift[i]=j;draw()},driver===j?'icon on':'icon',j===1&&!s.partner.hours)).join('')+'</div>').join('')
  modal('저녁 라이딩 당번표',noteBox(prompt,'post')+options+
  noteBox(field('나 · '+parentsNow[0],b.spent+' / '+b.personalHours+'h')+
    field('배우자 · '+parentsNow[1],b.shared+' / '+s.partner.hours+'h')+
    field('아이 시간',b.childHours+' / '+b.capacity+'h')+
    field('이동비 · 대기시간',b.rides+'만 · '+b.transport.wait+'h')+
    (b.blocked?labelReason(b.blocked):b.transport.split?'둘이 한 주 이상씩 나눴습니다. 기력이 남으면 함께 쉬는 저녁이 생겨요.':'다른 주도 자유롭게 바꿔 보세요.'),b.blocked?'alert':'tip')+
   row(btn('셔틀로 시작',()=>{candidate.shift=[2,2,2,2];draw()},'pale')+btn('당번표 붙이기',()=>{
     s.plan.drive=3;s.plan.shift=candidate.shift;save();planner(true)
   },'gold',!!b.blocked)))
 }
 draw()
}
const gigs=[
 {name:'편의점 야간 당번',hours:11,pay:35,irritation:6,place:32,line:'퇴근 뒤 편의점 교대를 맡았다.'},
 {name:'집에서 교정 작업',hours:6,pay:15,irritation:3,place:10,line:'집에 있으니까 같이 놀 수 있을 줄 알았던 아이가 조용히 방문을 닫았다.'},
 {name:'주말 행사 진행',hours:17,pay:53,irritation:9,place:23,line:'토요일 내내 체육관에서 안내를 마쳤다. 집에 오니 발바닥이 뜨거웠다.'}
]
function gigOptions(s){
 const a=actions.find(t=>t.key==='overtime')
 return gigs.map((g,i)=>({...a,hours:g.hours,label:g.name,job:i}))
}
function jobPanel(){
 const candidates=gigOptions(s)
 modal('퇴근 후에 할 수 있는 일',noteBox('중복 근무는 할 수 없어요. 부업 한 건이 부모 행동 한 칸입니다. 근무비는 지금 들어오고 피로는 월말에 함께 정산해요.','post')+stack(candidates.map((a,i)=>{
  const g=gigs[i],reason=actionReason(s,a)
  const msg=reason||('예민함 +'+g.irritation+' · '+(i===0?'야간 교대':i===1?'아이와 같은 방에서 일한다':'토요일 저녁까지 일한다'))
  return btn(g.name+'　+'+g.pay+'만 · '+g.hours+'h<small>'+msg+'</small>',()=>takeAction(a),'option',!!reason)
 }).join('')+btn('다른 부모 행동',actionSheet,'pale')))
}
function takeAction(a){
 const action=parentAction(s,a);if(!action)return
 if(action.task){s.queue.push({kind:'pray'});render();return}
 s.notes.push(action.message)
 const who=a.key==='swap'?'parents':['meet','overtime'].includes(a.key)?'selfOnly':a.key==='advice'?'teacher':'self'
 const mood=action.fx.includes('신뢰-')?year(s)>=4?'crossed':'quiet':a.key==='study'?'focus':'kids'
 s.queue.push({kind:'receipt',title:a.label,body:action.message,fx:action.fx,scene:{place:action.location,who,mood}})
 render()
}
