// Presence comes solely from active browser sessions in this room.
const greetings=['안녕하세요!','오늘 어땠어요?','여기 좋네요.','커피 한잔할래요?','잠깐 쉬다 가요.','먼저 들어갈게요!'];
function nickname(id){
  const words=['달빛','라임','한강','노을','라떼','새벽','소나기','별빛','여름','미풍','하늘','구름'];
  return words[id%words.length]+' '+String(id).padStart(2,'0');
}
class Company{
  constructor(){
    this.key=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
    this.local=location.protocol==='file:'||location.pathname.endsWith('/client/index.html');
    this.solo=read('quiet')==='1';
    this.online=false;this.id=0;this.seq=0;this.requests=0;this.counts={};
    this.peers=[];this.bubbles=[];this.events=new Map();
    this.epoch=0;this.action='';this.panel=$('#lounge');
    addEventListener('pagehide',()=>this.leave());
    addEventListener('pageshow',e=>{if(e.persisted)this.enter(this.room)});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.sync()});
    $('#quiet').onclick=()=>{
      if(!this.solo)this.leave();
      this.solo=!this.solo;save('quiet',this.solo?'1':'0');
      ui.dialog.close();this.enter(this.room);
    };
    $('#share').onclick=()=>this.share();
    greetings.forEach((text,i)=>{
      const btn=document.createElement('button');btn.textContent=text;
      btn.onclick=()=>{ui.dialog.close();this.bubble('me','나',text);this.event('say'+i)};
      $('#phrases').append(btn);
    });
  }
  async share(){
    // Only the room travels with the link. No session key or other parameters.
    if(this.local)return;
    const url=new URL('/',location.origin);
    url.searchParams.set('place',this.room);
    try{
      await navigator.clipboard.writeText(url.href);
      $('#share').textContent='방 링크를 복사했어요';
      clearTimeout(this.copyTimer);
      this.copyTimer=setTimeout(()=>$('#share').textContent='이 방 링크 복사',1900);
    }catch{
      const input=$('#roomUrl');input.hidden=false;input.value=url.href;input.focus();input.select();
    }
  }
  enter(room){
    this.room=room;this.epoch++;this.action='';this.peers=[];this.online=false;this.failed=false;
    this.events.clear();clearTimeout(this.timer);this.nextSound=state.t+5;
    this.bubbles.forEach(b=>b.node.remove());this.bubbles=[];$('#roomUrl').hidden=true;
    this.refresh();this.sync();
  }
  leave(){
    clearTimeout(this.timer);
    if(!this.solo&&!this.local&&this.room&&navigator.sendBeacon){
      const packet=new Blob([JSON.stringify({key:this.key,room:this.room,leave:true})],{type:'application/json'});
      navigator.sendBeacon('/api/presence',packet);
    }
  }
  refresh(){
    const btn=$('#company');
    btn.querySelector('span').textContent=this.local?'오프라인':this.solo?'혼자 보기':this.online?
      '접속 '+(this.counts[this.room]||this.peers.length+1)+'명':this.failed?'재연결 중':'연결 중';
    btn.classList.toggle('online',this.online);
    if(!this.panel.hidden)this.menu();
    for(const el of document.querySelectorAll('[data-room]'))el.textContent=this.online?(this.counts[el.dataset.room]||0)+'명':'';
  }
  async sync(){
    clearTimeout(this.timer);
    if(!this.room||this.local||this.solo||document.hidden)return;
    const ticket=++this.requests,epoch=this.epoch;
    const controller=new AbortController(),stop=setTimeout(()=>controller.abort(),7000);
    try{
      const r=await fetch('/api/presence',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:controller.signal,
        body:JSON.stringify({key:this.key,room:this.room,seq:this.seq,action:this.action,lit:state.lit||state.phase==='lighting',epoch})});
      if(!r.ok)throw Error('connection');
      const data=await r.json();
      if(ticket!==this.requests||epoch!==this.epoch)return;
      this.online=true;this.failed=false;this.id=data.self;this.counts=data.counts||{};
      const previous=this.peers;
      this.peers=data.guests.map(p=>Object.assign(previous.find(old=>old.id===p.id)||{},p,
        {key:'p'+p.id,name:nickname(p.id),active:!!p.lit}));
      this.refresh();
      for(const p of this.peers){
        const isNew=!this.events.has(p.id),fresh=isNew||this.events.get(p.id)!==p.seq;
        this.events.set(p.id,p.seq);
        if(isNew)tell(p.name+' 님이 입장했어요');
        if(fresh&&p.action&&p.age<4000)this.receive(p);
      }
      for(const p of previous){
        if(this.peers.some(n=>n.id===p.id))continue;
        tell(p.name+' 님이 나갔어요');this.events.delete(p.id);
      }
    }catch{
      if(ticket!==this.requests||epoch!==this.epoch)return;
      this.online=false;this.failed=true;this.peers=[];this.refresh();
    }finally{
      clearTimeout(stop);
      if(ticket===this.requests&&epoch===this.epoch&&!this.solo)this.timer=setTimeout(()=>this.sync(),this.online?(this.peers.length?1050:2300):6000);
    }
  }
  event(action){
    if(this.solo||this.local)return;
    this.action=action;this.seq++;this.sync();
  }
  receive(p){
    if(p.action.startsWith('say')){
      this.bubble(p.key,p.name,greetings[+p.action[3]]);sound.fx('greet');
    }else if(p.action==='puff'||p.action==='ring'){
      p.exhale=state.t+1.3;p.ring=p.action==='ring';
    }else if(p.action==='light')p.flash=state.t+.86;
    else if(p.action==='flick')p.flick=true;
  }
  bubble(key,name,line){
    if(!line||this.solo)return;
    const node=document.createElement('div');node.className='bubble';
    const tag=document.createElement('strong');tag.textContent=name;
    const words=document.createElement('span');words.textContent=line;
    node.append(tag,words);
    this.bubbles=this.bubbles.filter(b=>{
      if(b.key!==key)return true;
      b.node.remove();return false;
    });
    if(key==='me')node.classList.add('mine');
    $('#chatter').append(node);
    this.bubbles.push({key,node,until:state.t+4.4});
    if(this.bubbles.length>4)this.bubbles.shift().node.remove();
  }
  menu(){
    const people=$('#people');people.replaceChildren();
    const rows=this.online?[{name:nickname(this.id),self:true},...this.peers]:[];
    for(const p of rows){
      const item=document.createElement('div');item.className='guest-row';
      const label=document.createElement('strong');label.textContent=p.name;
      const badge=document.createElement('span');badge.textContent=p.self?'나':p.active?'불 붙임':'접속 중';
      item.append(label,badge);people.append(item);
    }
    $('#connection').textContent=this.local?'파일로 열면 온라인 접속을 사용할 수 없어요.':
      this.solo?'혼자 있는 동안에는 다른 사람에게 보이지 않아요.':
      !this.online?'방에 연결하고 있어요.':this.peers.length?
      '같은 방에 있는 사람에게 인사를 보내 보세요.':'아직 이 방에 나만 있어요. 방 링크를 복사해서 친구에게 보내 보세요.';
    $('#phrases').hidden=$('#lounge h3').hidden=!this.peers.length;
    $('#quiet').hidden=this.local;
    $('#share').hidden=this.local;
    $('#quiet').textContent=this.solo?'다시 함께하기':'혼자 있기';
  }
  draw(view,g,dt){
    const {w,h}=view,t=g.t,u=h/900;
    if((this.room==='forest'||this.room==='pacific')&&this.nextSound<t){
      if(sound.ac)sound.fx(this.room==='pacific'?'rigging':'bird');
      this.nextSound=t+rnd(12,26);
    }
    // Smoke enters from off-screen only in response to a connected visitor.
    this.peers.forEach((p,i)=>{
      const d=i%2?-1:1,x=d===1?0:w,y=h*(.54+(i%5)*.052);
      if(p.flash>t)glow(view.c,x,y,94*u,'rgba(255,139,52,'+clamp((p.flash-t)*.76)+')');
      if(p.flick){view.burst(x+d*14,y,7,'ash');p.flick=false}
      if(p.ring){view.smoke.ring((x-w/2)/u+d*38,y/u,22,127*d);p.ring=false;p.exhale=0}
      if(p.exhale>t){
        p.acc=(p.acc||0)+dt;
        while(p.acc>.027){
          p.acc-=.027;
          view.smoke.add((x-w/2)/u,y/u,d*rnd(117,224),rnd(-92,-32),9,rnd(27,42),rnd(2.1,3.4),.155,23);
        }
      }
    });
    this.bubbles=this.bubbles.filter(b=>{
      const i=this.peers.findIndex(p=>p.key===b.key);
      if(b.until<t||(i<0&&b.key!=='me')){b.node.remove();return false}
      if(i>=0){
        const right=i%2;
        b.node.style.left=(right?w:0)+(right?-1:1)*(b.node.offsetWidth/2+Math.min(40,w*.045))+'px';
        b.node.style.top=(.48+.08*(i%5))*h+'px';
        b.node.classList.toggle('right',!!right);
      }
      b.node.style.opacity=clamp((b.until-t)*3);return true;
    });
  }
}
