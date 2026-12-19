const $=s=>document.querySelector(s);
const ui={button:$('#main'),action:$('#action'),guide:$('#guide'),flick:$('#flick'),out:$('#out'),
  gauge:$('#length'),charge:$('#charge'),notice:$('#notice'),dialog:$('#panel'),choices:$('#choices')};
const places=[
  {id:'scene',name:'을지로 옥상',detail:'서울 · 인쇄소 퇴근길',icon:'rain',art:'office'},
  {id:'sea',name:'광안리 해변',detail:'부산 · 저녁노을',icon:'sun'},
  {id:'pacific',name:'태평양 요트',detail:'망망대해 · 갑판 위의 오후',icon:'sun'},
  {id:'vinyl',name:'심야 LP 바',detail:'서울 · 재즈와 턴테이블',icon:'disc'},
  {id:'forest',name:'삼나무 숲',detail:'제주 · 아침 햇살',icon:'tree'},
  {id:'snow',name:'산골 간이역',detail:'강원 · 함박눈',icon:'snow'}
];
function save(k,v){try{localStorage.setItem('smokeroom.'+k,v)}catch{}}
function read(k){try{return localStorage.getItem('smokeroom.'+k)}catch{return null}}
const booth=new Booth($('#view'));
const sound=new Soundscape();
const company=new Company();
const state={
  t:0,phase:'ready',elapsed:0,place:'scene',remaining:1,lit:false,glow:0,ash:0,raise:0,
  flick:0,draw:0,fade:0,sparked:false,scatter:false,hidden:false,hold:null,
  grip:read('mouth')==='1'?1:0,swap:0,breath:null,chest:0
};
let noticeTimer,guideTimer;
function tell(text){
  clearTimeout(noticeTimer);ui.notice.textContent=text;
  ui.notice.classList.add('visible');
  noticeTimer=setTimeout(()=>ui.notice.classList.remove('visible'),1600);
}
function guide(text,ms){
  clearTimeout(guideTimer);ui.guide.textContent=text;
  if(ms)guideTimer=setTimeout(()=>ui.guide.textContent='',ms);
}
function icon(btn,id){pixelIcon(btn.querySelector('i'),id)}
function describe(el,label,tip=label){
  el.setAttribute('aria-label',label);el.title=tip;
}
function clock(){
  const now=new Date();
  $('#time').textContent=[now.getHours(),now.getMinutes()].map(v=>String(v).padStart(2,'0')).join(':');
}
clock();setInterval(clock,1000);
for(let i=0;i<12;i++)ui.gauge.append(document.createElement('span'));
function meter(){
  const n=Math.ceil(state.remaining*100);
  if(n===Number(ui.gauge.dataset.last))return;
  ui.gauge.dataset.last=n;
  ui.gauge.setAttribute('aria-valuenow',n);
  $('#percent').textContent=n+'%';
  Array.from(ui.gauge.children).forEach((el,i)=>el.classList.toggle('live',i<n*.12));
  ui.gauge.style.setProperty('--meter-color',n<16?'#ff9579':'var(--mint)');
}
const actions={
  ready:['불 붙이기','fire'],lighting:['불 붙이는 중','fire'],lit:['들이마시기','puff'],
  draw:['흐으읍…','puff'],out:['끄는 중','out'],done:['새 담배','pack'],new:['꺼내는 중','pack']
};
function phase(name){
  const g=state;g.phase=name;g.elapsed=0;
  const [label,pic]=actions[name];
  $('#grip').disabled=!['ready','lit'].includes(name);
  ui.action.textContent=label;icon(ui.button,pic);
  ui.button.dataset.state=name;
  ui.button.setAttribute('aria-label',name==='draw'?'떼면 내쉬기':name==='lit'?'길게 눌러 들이마시기':label);
  ui.button.classList.toggle('held',name==='draw');
  ui.button.disabled=['lighting','new','out'].includes(name);
  ui.flick.hidden=ui.out.hidden=!['lit','draw'].includes(name);
  ui.flick.disabled=ui.out.disabled=name==='draw';
  ui.charge.style.transform='scaleX(0)';
  guide('');
}
function light(){
  state.sparked=false;phase('lighting');
  company.event('light');
  sound.fx('lid');
}
function finish(){
  state.hold=null;state.lit=false;state.glow=0;state.breath=null;
  sound.stopBreath();sound.fx('out');
  phase('out');meter();
  company.event('out');
}
function takeNew(){
  Object.assign(state,{lit:false,remaining:1,ash:0,glow:0,draw:0,raise:0,flick:0});
  phase('new');meter();sound.fx('new');
}
function press(source){
  const g=state;
  if(g.hold!==null||ui.dialog.open||g.swap>0)return;
  sound.start();
  switch(g.phase){
    case 'ready':light();break;
    case 'done':takeNew();break;
    case 'lit':
      g.hold=source;g.draw=0;g.breath=null;
      booth.haze=0;phase('draw');sound.inhale(g.grip?0:.22);
      guide('떼면 내쉬기');break;
  }
}
function release(source){
  const g=state;
  if(g.phase!=='draw'||source!==g.hold)return;
  g.hold=null;
  const ring=g.draw<.4, power=clamp(g.draw/2.8,.18,1);
  const consumed=.038+.102*power;
  sound.stopBreath();
  if(!ring)sound.hiss(820,.137,.125,.014);
  // The hand comes off the lips just ahead of the first plume.
  g.breath={delay:ring?0:.15+.24*power,duration:.86+power*1.85,power,ring,time:0};
  g.glow=Math.max(g.glow,.45);g.ash=Math.min(68,g.ash+consumed*172);
  g.remaining=clamp(g.remaining-consumed);meter();
  if(g.remaining<=0){finish();return}
  phase('lit');
  if(ring)startExhale(g.breath);
  else{
    ui.action.textContent='흐읍…';
    ui.charge.style.transform='scaleX('+power+')';
  }
}
function startExhale(b){
  sound.exhale(b.power,b.duration,b.ring);
  booth.exhale(b.power,b.ring,b.duration);
  company.event(b.ring?'ring':'puff');
  if(b.ring){state.breath=null;return}
  ui.action.textContent='후우…';
  ui.button.dataset.state='exhale';
}
function breathe(g,dt){
  const b=g.breath;
  const drawing=g.phase==='draw';
  const target=drawing?smooth(g.draw/2.85):b?b.power*(1-smooth((b.time-b.delay)/b.duration)):0;
  g.chest+=(target-g.chest)*(1-Math.exp(-dt*7));
  if(!b)return;
  const prev=b.time;b.time+=dt;
  if(prev<b.delay&&b.time>=b.delay)startExhale(b);
  if(b.time>=b.delay){
    const progress=clamp((b.time-b.delay)/b.duration);
    ui.charge.style.transform='scaleX('+b.power*(1-progress)+')';
    if(progress>=1){
      g.breath=null;phase('lit');
      if(g.ash>=53)guide('재 털기로 쌓인 재를 털어 보세요',2600);
      else if(!g.hint){g.hint=true;guide('짧게 톡 누르면 연기 고리가 나와요',3100)}
    }
  }
}
function flick(){
  if(state.phase!=='lit'||state.flick>0)return;
  state.flick=.49;state.glow=.84;
  company.event('flick');
  sound.fx('tap');guide('');
}
function stub(){
  if(state.phase==='lit')finish();
}
function gripUI(){
  const label=state.grip?'손에 들기':'입에 물기';
  $('#grip span').textContent=label;describe($('#grip'),label,label+' (G)');
}
function changeGrip(){
  if(state.swap>0||!['ready','lit'].includes(state.phase))return;
  state.swap=.52;state.grip=1-state.grip;save('mouth',state.grip);gripUI();
}
function update(dt){
  const g=state,prev=g.elapsed;
  g.elapsed+=dt;g.t+=dt;
  breathe(g,dt);
  g.swap=Math.max(0,g.swap-dt);
  g.fade=Math.max(0,g.fade-dt*2.1);
  if(g.flick>.265&&g.flick-dt<=.265){g.scatter=true;g.ash=0}
  g.flick=Math.max(0,g.flick-dt);
  const isDraw=g.phase==='draw';
  const atMouth=isDraw||g.phase==='lighting'&&g.elapsed<1.24||g.grip&&g.phase!=='out';
  g.raise=clamp(g.raise+(atMouth?1:-1)*dt/(atMouth?.4:.53));
  const heat=isDraw?.45+.55*smooth((g.draw-.15)/1.7):.1;
  g.glow+=(heat-g.glow)*(1-Math.exp(-dt*(isDraw?4.5:2.25)));
  switch(g.phase){
    case 'lighting':
      if(prev<.45&&g.elapsed>=.45)sound.fx('light');
      if(g.elapsed>.72&&!g.lit){g.lit=true;g.glow=1}
      if(g.elapsed>=1.68){
        sound.fx('lid');phase('lit');
        guide('길게 눌렀다가 떼어 보세요',5800);
      }
      break;
    case 'new':if(g.elapsed>=.55)phase('ready');break;
    case 'out':if(g.elapsed>=.78){g.remaining=0;phase('done')}break;
    case 'lit':
      g.remaining=clamp(g.remaining-dt/265);
      g.ash=Math.min(68,g.ash+dt*172/265);
      if(g.remaining===0)finish();
      break;
    case 'draw':
      g.draw+=dt;
      ui.charge.style.transform='scaleX('+clamp(g.draw/2.8)+')';
      if(g.draw>=3.1)release(g.hold);
      break;
  }
  meter();
}
let last=performance.now();
function frame(now){
  const dt=clamp((now-last)/1000,0,.075);
  last=now;
  if(!document.hidden&&!ui.dialog.open){
    update(dt);booth.draw(state,dt);
  }
  requestAnimationFrame(frame);
}
function setHidden(hidden){
  state.hidden=hidden;$('.hud').classList.toggle('hidden',hidden);$('#show').hidden=!hidden;
  $('.hud').inert=hidden;
}
function soundUI(){
  const btn=$('#sound'),label=sound.muted?'소리 켜기':'소리 끄기';
  icon(btn,sound.muted?'mute':'sound');describe(btn,label,label+' (M)');
  btn.setAttribute('aria-pressed',String(!sound.muted));
}
function mute(){
  sound.toggleMute();soundUI();save('mute',sound.muted?'1':'0');
}
function radioUI(){
  const btn=$('#play');
  $('#track').textContent=songs[sound.song].title;
  icon(btn,sound.playing?'pause':'play');
  describe(btn,sound.playing?'라디오 일시 정지':'라디오 재생',sound.playing?'일시 정지 (R)':'재생 (R)');
  $('.player').classList.toggle('playing',sound.playing);
}
function radio(song=sound.song,on=!sound.playing){
  if(sound.muted&&on)mute();
  sound.playSong(song,on);save('track',song);radioUI();
}
let moveTicket=0;
async function changePlace(id,initial=false){
  const p=places.find(p=>p.id===id);
  if(!p)return;
  const ticket=++moveTicket;
  const img=sprites[id]||=loadSprite(id);
  if(!ready(img)){
    if(!initial)tell('이동 중…');
    try{await img.decode()}catch{
      if(initial&&!company.room)company.enter('scene');
      if(ticket===moveTicket)tell('장소를 불러오지 못했어요');
      return;
    }
  }
  if(ticket!==moveTicket)return;
  if(!initial){state.fade=.94;ui.notice.classList.remove('visible')}
  state.place=id;save('place',id);
  booth.smoke.particles=[];booth.sparks=[];booth.haze=0;
  company.enter(id);
  sound.ambience(id);
  $('#location span').textContent=p.name;pixelIcon($('.time i'),p.icon);
  $('#view').setAttribute('aria-label',p.name+'에서 바라보는 풍경');
}
function choice(content,selected,fn){
  const b=document.createElement('button');
  b.className='choice'+(selected?' selected':'');b.innerHTML=content;
  if(selected){
    const check=document.createElement('i');pixelIcon(check,'check');b.append(check);
    b.setAttribute('aria-current','true');
  }
  b.onclick=()=>{ui.dialog.close();fn()};
  ui.choices.append(b);return b;
}
function panel(mode){
  release(state.hold);
  const controls=mode==='help',locations=mode==='place';
  $('#heading').textContent=controls?'조작법':locations?'장소 바꾸기':mode==='company'?'같이 있는 사람':'퇴근 FM';
  $('#controls').hidden=!controls;ui.choices.replaceChildren();
  $('#lounge').hidden=mode!=='company';
  if(mode==='company')company.menu();
  else if(locations){
    places.forEach(p=>{
      const count=company.online?' <em data-room="'+p.id+'">'+(company.counts[p.id]||0)+'명</em>':'';
      choice('<img alt="" src="assets/'+(p.art||p.id)+'.png"><span><strong>'+p.name+count+'</strong><small>'+p.detail+'</small></span>',p.id===state.place,()=>changePlace(p.id));
    });
  }else if(!controls){
    songs.forEach((s,i)=>{
      const btn=choice('<i></i><span><strong>'+s.title+'</strong><small>'+s.genre+'</small></span>',i===sound.song,()=>radio(i,true));
      icon(btn,'radio');
    });
  }
  if(!ui.dialog.open)ui.dialog.showModal();
  ui.dialog.scrollTop=0;
}
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    else setHidden(true);
  }catch{setHidden(true)}
}
if(!document.fullscreenEnabled){
  icon($('#screen'),'eye');describe($('#screen'),'조작 화면 숨기기');
}
document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement;
  icon($('#screen'),full?'shrink':'expand');
  describe($('#screen'),full?'전체 화면 종료':'전체 화면');
});
$('#location').onclick=()=>panel('place');
$('#help').onclick=()=>panel('help');
$('#company').onclick=()=>panel('company');
$('#grip').onclick=changeGrip;
$('#sound').onclick=mute;
$('#screen').onclick=fullscreen;
$('#tune').onclick=()=>panel('songs');
$('#play').onclick=()=>radio();
$('#next').onclick=()=>radio((sound.song+1)%songs.length,true);
$('#hide').onclick=()=>{ui.dialog.close();setHidden(true)};
$('#show').onclick=()=>setHidden(false);
$('.close').onclick=()=>ui.dialog.close();
ui.dialog.onclick=e=>{
  const b=ui.dialog.getBoundingClientRect();
  if(e.target===ui.dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))ui.dialog.close();
};
ui.flick.onclick=flick;ui.out.onclick=stub;
function pointerPress(e){
  if(e.button!==0||!e.isPrimary)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);press(e.pointerId);
}
ui.button.onpointerdown=pointerPress;
ui.button.onclick=e=>{
  if(e.detail===0){press('accessible');release('accessible')}
};
function hit(target,x,y,center=true){
  if(!target)return false;
  const [a,b,c,d]=target;
  if(center)return Math.abs(x-a)<c&&Math.abs(y-b)<d;
  return x>a&&y>b&&x<a+c&&y<b+d;
}
function objectAt(x,y){
  if(state.phase!=='done'&&hit(booth.hand,x,y,false))return 'hand';
  if(hit(booth.radio,x,y))return 'radio';
  if(hit(booth.drink,x,y))return 'drink';
  if(hit(booth.tray,x,y))return 'ash';
}
$('#view').onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  const obj=objectAt(e.clientX,e.clientY);
  if(obj==='radio')radio();
  else if(obj==='drink'){
    sound.fx(({scene:'coffee',snow:'cup',forest:'cup',vinyl:'glass'})[state.place]||'can');
    if(state.place==='scene'){
      tell('따뜻한 믹스커피 한 모금');
    }else if(state.place==='pacific'){
      tell('차가운 탄산수 한 모금');
    }
  }
  else if(obj==='ash'){if(state.phase==='lit')flick();else sound.fx('tap')}
  else if(obj==='hand'||state.hidden)pointerPress(e);
};
document.addEventListener('pointerdown',()=>sound.start(),{capture:true});
document.addEventListener('pointermove',e=>{
  if(ui.dialog.open)return;
  booth.move(e.clientX,e.clientY);
  if(e.target===booth.canvas)booth.canvas.style.cursor=objectAt(e.clientX,e.clientY)?'pointer':'default';
});
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  window.addEventListener(event,e=>release(e.pointerId));
}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||ui.dialog.open)return;
  if(e.code==='Space'&&e.target.matches('button:focus-visible')&&e.target!==ui.button&&e.target.dataset.tabbed==='yes')return;
  if(e.repeat){if(e.code==='Space')e.preventDefault();return}
  if(!['Space','KeyF','KeyX','KeyR','KeyM','KeyH','KeyC','KeyG','Slash','Escape','Enter'].includes(e.code))return;
  sound.start();
  switch(e.code){
    case 'Space':e.preventDefault();press('space');break;
    case 'KeyF':flick();break;
    case 'KeyX':stub();break;
    case 'KeyR':radio();break;
    case 'KeyM':mute();break;
    case 'KeyH':setHidden(!state.hidden);break;
    case 'KeyC':panel('company');break;
    case 'KeyG':changeGrip();break;
    case 'Slash':panel('help');break;
    case 'Escape':if(state.hidden)setHidden(false);break;
    case 'Enter':if(e.target===ui.button){e.preventDefault();press('enter')}break;
  }
});
let tabbed=false;
document.addEventListener('keydown',e=>{if(e.key==='Tab')tabbed=true},true);
document.addEventListener('pointerdown',()=>{tabbed=false},true);
document.addEventListener('focusin',e=>{if(e.target instanceof HTMLElement)e.target.dataset.tabbed=tabbed?'yes':'no'});
window.addEventListener('keyup',e=>{
  if(e.code==='Space')release('space');
  if(e.code==='Enter')release('enter');
});
window.addEventListener('blur',()=>release(state.hold));
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){release(state.hold);sound.ac?.suspend().catch(()=>{})}
  else{last=performance.now();sound.ac?.resume().catch(()=>{})}
});
sound.muted=read('mute')==='1';soundUI();
sound.song=clamp(parseInt(read('track')??'0')||0,0,songs.length-1);radioUI();
const previous=new URLSearchParams(location.search).get('place')||read('place');
if(previous!=='scene'&&places.some(p=>p.id===previous))changePlace(previous,true);
else company.enter('scene');
gripUI();phase('ready');meter();
requestAnimationFrame(frame);
