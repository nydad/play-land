'use strict'
// Make starting points using actual actions from a fresh family. The shipped game itself stays byte-for-byte unchanged.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Y=require('./engine.cjs')
const sceneKey=p=>Y.familyGame(p)?p.occasion:(p.id||p.key)
const out=path.resolve(process.argv[2]||'dist/scenes.html'),source=path.resolve(process.argv[3]||'dist/index.html')
const lib=path.join(__dirname,'../reel')
const rows=[
 ['맞벌이','하필 오늘이 발표 날인데',[
  ['fever','sickcall-1','발표 10분 전, 열이 나요','팀에 인계표를 남겨 둔 날','still-newphone','startle'],
  ['hybrid','fever-home','재택근무도 회의 중','화면 공유를 끄기도 전에','place-remote','@dad10'],
  ['shift','fever-shift','교대까지 40분','아이가 점심을 남겼대요','place-naproom','@npc19'],
  ['main','return-2','복직과 등원이 겹쳤다','낮잠 전엔 누가 가지?','still-morningrush','cling'],
  ['fever','recover-team','내 일을 맡아 준 선배','다음 주엔 내가 도울 차례','still-emptydesk','spoon'],
  ['fever','drawer-team','선배가 먼저 비워 둔 금요일','기쁜 날에도 써도 될까요?','place-office','@npc11']
 ]],
 ['첫돌까지','어제는 몰랐던 얼굴',[
  ['main','spit-2','분유가 안 맞을까','먹은 뒤 자꾸 게우는 아기','still-milknight','milk'],
  ['main','wake-1','쉿, 이제 잠들었어','엘리베이터가 멈출 때마다','place-night','sleep'],
  ['main','vaccine-1','접종 수첩의 빈칸','다음 예약은 언제였지?','place-healthcenter','cradle'],
  ['main','small-quiet','백일 축하를 전화로','화면 너머 할머니의 대답','still-hundredcake','hundred'],
  ['main','tiny-carrot','200일, 우리 집 사진관','어젯밤에 오려 둔 종이꽃','still-twohundredtoy','twohundred'],
  ['main','grab','돌잡이 한 판','세 가지를 먼저 올려 볼까','still-koreanparty','dol']
 ]],
 ['기질과 성장','모두 제 속도로',[
  ['main','compare-1','벌써 뒤집었다고?','단톡방에 영상이 세 개나','place-mat','tummy'],
  ['main','follow-1','혼자 걷는 건 아직','손을 떼면 다시 앉는 아이','place-check','finger'],
  ['small','size-1','우리 아이가 작대요','한 번 잰 키보다 중요한 일','place-visit','height'],
  ['five','say-fast','“빵!” 아니면 “아빠”?','아빠는 ‘아빠’로 들었대','place-kitchen','speak'],
  ['main','say-sign','손짓으로 보낸 출발 신호','엄마 무릎에서 아빠 쪽으로','place-living','point'],
  ['quiet','say-tray','작은 목소리로 “여기!”','가만히 블록 옆에 앉더니','place-room','blocks']
 ]],
 ['어린이집','집 바깥의 작은 모험',[
  ['main','tiny-center','문화센터 첫 수업','주말반은 딱 한 자리 남았다','place-center','sit'],
  ['main','carestart-2','입소가 확정됐어요','서류 다음에 꼭 챙길 것','place-nursery','doll'],
  ['main','start','오늘은 11시에 끝나요','적응 기간엔 누가 데리러 가지?','place-playroom','cling'],
  ['main','in-hello','집과 원에서 다른 표정','“가만히 잘 놀아요”','place-naproom','book'],
  ['main','tool-2','기저귀 옆에 작은 의자','변기와 천천히 친해지는 날','place-wash','blocks'],
  ['main','two-sound','물이 혼자 내려가','밖에서 만난 무서운 소리','place-restroom','noise']
 ]],
 ['세 살부터','친구와 크게 웃던 날',[
  ['main','party-three','생일 케이크를 지켜라','오늘은 세 번째 생일','place-party','cake'],
  ['main','kind-2','남을까, 옮길까','어린이집과 유치원 사이','place-kindergarten','shy'],
  ['main','mind-strip','한 편만 더 볼게','여기부터 다시 보면 안 돼?','place-sofa','pout'],
  ['friends','body-dino','공룡 팔은 너무 짧아','“그럼 누가 이 닦아 줘?”','place-bath','tooth'],
  ['main','project','점검이라 일찍 마친대요','오후 2시 반엔 둘 다 회사인데','place-yard','@mom4'],
  ['friends','show.0','맨 앞줄에 서고 싶대','무대가 좋은데 떨린대','place-offstage','nervous']
 ]],
 ['초등학교','오늘은 어디에서 만날까',[
  ['main','before-post','아이 앞으로 온 첫 편지','우리 집에 온 취학통지서','place-door','@bomi34'],
  ['main','school','첫 하교까지 남은 숙제','퇴근까지 7시간 45분','place-gate','school'],
  ['main','bag','첫 책가방에 넣은 비밀','준비물 4개와 깜짝 선물','still-bagopen','baggy'],
  ['main','entry-1','다녀올게!','작은 손을 잠시 놓는 순간','still-stepoutB','bye'],
  ['main','break','여름방학 첫 월요일','점심도 우리끼리 챙긴다','place-careclass','desk'],
  ['main','exhibit','8주 만에 여는 전시회','용이 사는 빵집을 꾸며 보자','still-tabletops','book']
 ]],
 ['우리 집 놀이','어제 같이 한 일을 아이가 기억해요',[
  ['play','dawn','아기가 먼저 깬 새벽','잠든 사람에게 뭐라고 보낼까?','place-room','cradle'],
  ['play','signal','어린이집 문틈으로 쏙','두 번 흔드는 손 인사','place-door','point'],
  ['play','borrow','용이 사는 빵집','그림책을 빌린 첫 금요일','place-library','book'],
  ['play','returnBook','오늘은 내가 읽어 줄게','네 가지 놀이가 열린 밤','place-bread','chef'],
  ['play','raincheck','비 오는 날은 어디서 만나?','아이와 정하는 하교 약속','place-deskroom','draw'],
  ['play','exchange','오늘은 내가 해 줄게','방석을 두드리는 아이','place-sofa','think']
 ]]
]
const routes={
 main:{seed:266},friends:{seed:2},play:{seed:72,job:'hybrid',parent:'아빠',kid:'maru'},fever:{seed:1,home:'close'},hybrid:{seed:266,job:'hybrid',parent:'아빠',kid:'maru'},shift:{seed:266,job:'shift',parent:'아빠',kid:'maru'},small:{seed:23,kid:'maru'},five:{seed:5},quiet:{seed:75}
}
const cards=rows.flatMap(([name,title,group],k)=>group.map(([r,id,title,hint,img,pose],j)=>({r,id,title,hint,img,pose,k,j})))
require('../game/artlist.js')
for(let [r,o] of Object.entries(routes)){
 const missing=cards.filter(c=>c.r===r)
 const s=Y.start({dob:'2026-07-01',job:'commute',home:'two',...o})
 for(let n=0;n<860&&missing.length&&s.stage!=='end';n++){
  if(s.stage==='entry'){assert(Y.stepOn(s));continue}
  const p=Y.toNext(s)
  if(!p)continue
  const card=missing.find(c=>c.id===sceneKey(p))
  if(card){
   const z=Y.save(s),t=Y.replay(z)
   let a=Y.view(s)
   assert.equal(sceneKey(t.prompt),card.id)
   if(card.id==='returnBook')assert.deepEqual(Y.familyScene(t).options.map(c=>c.id),['reader','shop','radio','draw'])
   card.actor=card.pose.startsWith('@')?'cast-'+card.pose.slice(1):s.kid+'-'+card.pose
   assert(globalThis.YugaArt[card.img]&&globalThis.YugaArt[card.actor],card.img+' '+card.pose)
   Object.assign(card,{z,short:Y.age(s,s.d,true),date:Y.date(s,s.d,true),name:s.name,kid:s.kid,job:Y.jobs[s.job].name,home:Y.homes[s.home].name,label:a?.title||Y.gameNames[p.key]||Y.arr(s).title})
   missing.splice(missing.indexOf(card),1)
   if(p.key==='exhibit')assert(s.studio.pieces.length>0)
   if(p.id==='sickcall-1')assert(!a.options[4].why&&a.options[4].usedWay.team)
  }
  if(r==='play'){
   if(p.kind==='plan'&&[0,18,21].includes(s.m)){assert(Y.prepare(s,Y.preset(s,'share','week',5)));continue}
   if(p.key==='bakery'){
    assert(Y.playGame(s,({borrow:'tape',overtime:'playback',saturday:'break',returnBook:'shop'})[p.occasion]))
    continue
   }
  }
  if(r==='fever'){
   if(p.kind==='plan'){assert(Y.prepare(s,Y.preset(s,'share','flex',10)));continue}
   if(p.id==='sickcall-1'){assert(Y.choose(s,4));continue}
   if(p.kind==='story'&&s.m>17&&s.m<=24&&!s.chosen.sickcall){
    const v=Y.view(s).options.find(o=>!o.why&&Y.wayOf(o.code)==='work')
    if(v){assert(Y.choose(s,v.i));continue}
   }
  }
  assert(Y.auto(s,'read'))
 }
 assert(!missing.length,r+' '+missing.map(v=>v.id).join(' '))
}
assert.equal(cards.length,42)
if(process.argv.includes('--json')){
 fs.writeFileSync(1,JSON.stringify({cards,rows:rows.map(([t,d])=>[t,d])}))
 process.exit(0)
}
console.log(cards.length,'장면을 실제 진행으로 만들고 저장 파일 재생까지 확인했습니다.')
if(process.argv.includes('--check'))process.exit(0)
let html=fs.readFileSync(source,'utf8')
function replace(part,fresh){
 assert.equal(html.split(part).length,2,part)
 html=html.replace(part,()=>fresh)
}
const take=name=>fs.readFileSync(path.join(lib,name),'utf8')
replace("globalThis.YugaEdition='stable'","globalThis.YugaEdition='scenes'")
replace('name="yuga-build" content="stable"','name="yuga-build" content="scenes"')
replace('<title>육아 1회차 · 태어난 날부터 만 8세까지</title>','<title>육아 1회차 · 장면 골라 보기</title>')
replace("['info:play','ticket','게임 방법']", "['openReel','photo','장면 골라 보기'],['info:play','ticket','게임 방법']")
const data=JSON.stringify({cards,rows:rows.map(([t,d])=>[t,d])}).replaceAll('<','\\u003c')
replace('</head>','<style>'+take('reel.css')+'</style></head>')
replace('</body>','<script type="application/json" id="chapters">'+data+'</script><script>'+take('reel.js')+'</script></body>')
fs.writeFileSync(out,html)
