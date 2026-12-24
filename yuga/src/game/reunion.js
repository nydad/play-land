/* 두 편지의 재료. 한 가족의 달력에 있었던 일만 불러온다. */
'use strict';
((Y)=>{
 const {say,familyMoments}=Y
 const closingLines={
  late:['집에 오면 가방은 내가 받아 줄게. 대신 나 먼저 안아 줘.','퇴근할 때 전화해 줘. 내가 문 열어 줄게.'],
  calm:['내일은 잠옷 입고 오늘 있었던 얘기 마저 하자.','내일 알람 울려도 우리 딱 5분만 더 누워 있자.'],
  talk:['오늘 저녁엔 나도 둘이 얘기하는 데 끼워 줘.','둘이 이야기하다가 같이 웃은 거, 나도 좀 알려 줘.'],
  play:['내일 학교 갔다 와서 한 번 더 하자.','내일은 내가 먼저 일어나서 놀 준비 다 해 놓을게.'],
  exchange:['오늘은 누구 쉬는 날이야? 그 사람 먼저 안아 줄래.','오늘은 둘이 쉬어. 내가 아침에 신발 다 꺼내 놓을게.'],
  split:['오늘 저녁에 먼저 오는 사람한테 학교 얘기부터 할 거야.','다음에 셋이 같이 아침 먹는 날 달력에 동그라미 쳐 줘.'],
  desk:['{나} 일 끝나면 내 책상도 보러 와.','오늘은 내가 “일 끝났습니다!” 하고 방문 열어 줄게.'],
  regular:['내일도 집에 오면 제일 먼저 말해 줄게.','내일 아침엔 내가 먼저 안아 줄 거야. 신발 신기 전에!']
 }
 function habit(s,closing){
  const records=s.receipts.filter(r=>!closing||r.d>=s.entry).slice(-7)
  const count=fn=>records.filter(r=>fn(r.b,r.b.slots)).length
  const often=fn=>count(fn)>records.length*.5
  if(often((_,slots)=>slots.filter(k=>k==='work').length>=3))return 'late'
  if(often((_,slots)=>slots.filter(k=>k==='home').length>=3))return 'calm'
  if(often((b,slots)=>slots.filter(k=>Y.interests.includes(k)).length>=4))return 'play'
  if(often(b=>b.role==='week'))return 'talk'
  if(s.job==='shift')return 'split'
  if(s.job==='hybrid')return 'desk'
  if(often((b,slots)=>slots.includes('self')&&slots.includes('mate')))return 'exchange'
  return 'regular'
 }
 const again={
  walk:'다음에 걷자던 길을 결국 같이 걸었잖아. 그 길을 지날 때마다 생각나.',
  book:'달력에 다시 적어 둔 그 책, 결국 끝까지 읽었잖아. 그날 아침부터 책을 챙겨 놓고 기다리더라.',
  make:'만들던 걸 며칠이나 그대로 뒀지. 결국 셋이 앉아서 마저 만든 날 기억나?',
  sound:'그 노래 다시 부른 날, 우리가 먼저 박자 놓쳤잖아. 한동안 박수만 쳤어.',
  meet:'서로 바빠서 못 만나다가 다시 놀러 나간 날 있잖아. 친구가 안 보일 때까지 손을 흔들더라.',
  rest:'아무 일정 없는 날을 다시 잡느라 달력을 얼마나 뒤적였는지 몰라. 그날 진짜 잘 쉬었어.',
  share:'먼저 푹 자라던 말이 아직 기억나. 쉬는 날을 다시 잡아 줘서 고마웠어.',
  pair:'잠들기 전에 마저 얘기하자고 했던 거 기억해 줬잖아. 그날은 하고 싶은 얘기 다 했어.',
  work:'일이 밀려서 미뤘던 약속 기억나? 둘이 시간 내서 마무리하고 나니 속이 다 시원했지.',
  save:'집에 있는 걸로 한 주 지내 보자고 다시 냉장고 열던 날, 그때 저녁 꽤 맛있었어.'
 }
 function familyEnding(s,closing){
  if(!Y.familyActive(s))return null
  const seen=familyMoments(s)
  const pinned=seen.find(x=>x.memento===s.focus)
  const bread=seen.find(x=>x.key==='bakery')
  const school=seen.find(x=>x.occasion==='raincheck')
  const routine=habit(s,closing)
  const afterWork=seen.find(x=>x.occasion==='clockout')
  const picked=seen.findLast(x=>x.by==='me'&&x.reason&&(!closing||x.d>=s.entry))
  const invited=seen.findLast(x=>x.by==='me'&&x.reason&&(!closing||x.d>=s.entry)&&
   s.receipts.some(r=>r.b.aim===x.memento))
  const recent=seen.findLast(x=>x.by==='me'&&x.d>=s.entry)
  const memory=closing?recent||bread:routine==='late'?afterWork:school
  const best=pinned||invited||memory||picked||seen.findLast(x=>x.by==='me')||seen.at(-1)
  const closingLine=closingLines[routine][Number(closing)]
  const recovered=s.mended.findLast(m=>!closing||m.d>=s.entry)
  const recovery=recovered?{...recovered,title:Y.pacts[recovered.key][0],message:again[recovered.key]}:null
  const family={
   line:say(s,best?best.letter+(routine==='late'&&closing&&!pinned&&afterWork?' '+closingLine:''):closingLine),routine,recovery,
   memory:best?{id:best.memento,day:best.d,icon:best.icon,place:best.place,pose:best.pose,
    title:say(s,best.label),source:say(s,best.stamp),why:say(s,best.reason||best.choice),line:say(s,best.line),
    pinned:!!pinned}:null,
   reply:best?say(s,best.reply):'',
   // Save enough to revisit this family's scenes when the live game is gone.
   shelf:seen.map(r=>({id:r.memento,d:r.d,pose:r.pose,place:r.place,icon:r.icon,title:say(s,r.label),line:say(s,r.line),
    choice:say(s,r.choice),reason:say(s,r.reason),after:say(s,r.after)}))
  }
  return family
 }
 Object.assign(Y,{familyEnding})
})(globalThis.Yuga);
