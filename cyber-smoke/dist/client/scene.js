const clamp=(a,min=0,max=1)=>Math.min(max,Math.max(min,a));
const smooth=a=>clamp(a)**2*(3-2*clamp(a));
const rnd=(a,b)=>a+(b-a)*Math.random();
const PI=Math.PI, TAU=2*Math.PI;

function loadSprite(id){
  const image = new Image();
  image.src='assets/'+id+'.png';
  return image;
}
const sprites={scene:loadSprite('office'),hand:loadSprite('candid'),lighter:loadSprite('lighter')};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function ready(img){return img?.complete&&img.naturalWidth>0}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);
  g.addColorStop(1,'rgba(0,0,0,0)');
  c.save();
  c.globalCompositeOperation='lighter';
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  c.restore();
}

// Small advected parcels build up into translucent curls on a pixel grid.
class Smoke {
  constructor(){
    this.layer=document.createElement('canvas');
    this.ctx=this.layer.getContext('2d');
    this.particles=[];
    this.brush=document.createElement('canvas');
    this.brush.height=this.brush.width=40;
    const c=this.brush.getContext('2d');
    const g=c.createRadialGradient(20,20,0,20,20,20);
    g.addColorStop(0,'#f6f3ff');g.addColorStop(.34,'#ebe7ffc0');g.addColorStop(.58,'#dedbff88');g.addColorStop(.76,'#d2cffa37');g.addColorStop(1,'#cfd3ff00');
    c.fillStyle=g;c.fillRect(0,0,40,40);
  }
  add(x,y,vx,vy,r,dr,life,density,curl){
    this.particles.push({x,y,vx,vy,r,dr,life,density,curl,t:0,phase:rnd(0,TAU)});
  }
  ring(x,y,size,v){
    for(let j=0;j<136;j++){
      const a=j*TAU/136, s=rnd(.89,1.09);
      const ax=Math.cos(a)*s,ay=Math.sin(a)*s;
      this.add(x+ax*size,y+ay*size*.58,ax*size*1.6+v,ay*size*1.45-125,rnd(10,16),rnd(13,24),rnd(2.2,3.2),.275,6);
    }
  }
  puff(t,amount,wind,progress){
    // A narrow jet at the lips breaks into rolling lobes farther from the viewer.
    const flow=(.58+.42*smooth(progress*9))*(1-smooth((progress-.48)/.52));
    const speed=(355+amount*236)*(.43+.57*flow);
    const aim=wind-38+Math.sin(t*4.2)*37+Math.sin(t*7.6)*17;
    const curl=52+amount*54;
    for(let j=0;j<7;j++){
      const side=j%2?1:-1,outer=j>3;
      const scatter=(outer?1:.43)*side*rnd(28,125)*(.47+amount*.63);
      this.add(rnd(-13,13),855+rnd(-16,12),aim+scatter,-speed*rnd(.86,1.11),
        outer?rnd(10,17):rnd(16,24),rnd(34,61)*(outer?1.18:1),
        rnd(2.3,3.62),flow*(outer?.076:.109)*(.72+amount*.43),curl*(outer?1:.65));
    }
    // A pair of slower, counter-rotating edges gives the plume a wispy outline.
    for(const side of [-1,1]){
      const wave=t*5.1+side*1.3;
      this.add(side*15,855,wind-38+side*(46+24*amount),-speed*.93,
        7,13+amount*7,2.55,.245*flow,33);
      Object.assign(this.particles.at(-1),{side,wave});
    }
  }
  update(c,w,h,dt,clock,wind){
    const u=h/900, grid=Math.max(1.7,h/300);
    if(this.layer.width!==Math.round(w/grid)||this.layer.height!==Math.round(h/grid)){
      this.layer.width=Math.round(w/grid);this.layer.height=Math.round(h/grid);
    }
    const a=this.ctx;
    a.setTransform(1,0,0,1,0,0);a.clearRect(0,0,this.layer.width,this.layer.height);
    a.setTransform(u/grid,0,0,u/grid,w/2/grid,0);
    for(const p of this.particles){
      p.t+=dt;const f=p.t/p.life, t=p.t;
      if(f>=1)continue;
      const eddy=Math.sin(p.y*.023+clock*2.2)+.65*Math.cos(p.x*.021-clock*2.6)+.3*Math.sin(p.y*.074-p.x*.033+clock*2.5);
      p.x+=dt*(p.vx+eddy*p.curl+Math.sin(p.phase+t*2)*p.curl*.2+wind*(.2+f)*270);
      p.y+=dt*(p.vy+Math.cos(p.x*.02-clock)*p.curl*.5);
      if(p.side){
        const rotation=p.wave+t*4.8, v=dt*(45+119*Math.sin(f*PI));
        p.x+=p.side*v*Math.cos(rotation);
        p.y+=v*Math.sin(rotation);
      }
      p.vy*=Math.exp(-dt*.38);
      p.vx*=Math.exp(-dt*.33);
      p.r+=dt*p.dr;
      a.globalAlpha=clamp(p.density*(1-f)**1.65);
      a.drawImage(this.brush,p.x-p.r,p.y-p.r,p.r*2,p.r*2);
    }
    this.particles=this.particles.filter(p=>p.t<p.life);
    c.save();c.imageSmoothingEnabled=false;
    c.drawImage(this.layer,0,0,w,h);c.restore();
  }
}
class Booth {
  constructor(canvas){
    this.canvas=canvas;
    this.c=canvas.getContext('2d',{alpha:false});
    this.smoke=new Smoke();
    this.mouse={x:0,y:0};this.look={x:0,y:0};
    this.sparks=[];this.wind=0;this.haze=0;this.puffTime=0;
    this.drops=Array.from({length:440},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
    this.resize();
    window.addEventListener('resize',()=>this.resize());
  }
  resize(){
    this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight;
    const ratio=Math.min(devicePixelRatio,2,2100/this.w);
    this.canvas.width=this.w*ratio;this.canvas.height=this.h*ratio;
    this.c.setTransform(ratio,0,0,ratio,0,0);
  }
  move(x,y){
    this.mouse.x=x/this.w*2-1;this.mouse.y=y/this.h*2-1;
    if(this.lastX!=null)this.wind=clamp(this.wind+(x-this.lastX)/this.w*3,-1.5,1.5);
    this.lastX=x;
  }
  background(g,t){
    const {w,h,c,look}=this,portrait=w/h<1.15;
    const deck=g.place==='pacific'&&!reduced;
    const padding=1.025+(deck?.016:0)+(reduced?0:g.chest*.014);
    const width=Math.max(w,h*(portrait?1.37:1.48))*padding;
    const height=Math.max(h,w/2.27)*padding;
    const x=(w-width)*(portrait?.437:.17)-look.x*w*.006;
    const roll=deck?Math.sin(t*.97)*.0048+Math.sin(t*.59)*.0018:0;
    this.motionY=(deck?(Math.sin(t*.99)*.0052+Math.sin(t*1.94)*.0013)*h:0)+(reduced?0:g.chest*h*.006);
    const y=(h-height)*.49-look.y*h*.006+this.motionY;
    const img=sprites[g.place];
    if(!ready(img))return;
    c.save();
    c.translate(w/2,h/2);c.rotate(roll);c.translate(-w/2,-h/2);
    c.drawImage(img,x,y,width,height);
    const ash=({pacific:[.328,.837],snow:[.293,.823],scene:[.338,.802],forest:[.255,.796],vinyl:[.266,.805],sea:[.271,.793]})[g.place];
    this.tray=[x+width*ash[0],y+height*ash[1],width*.048,height*.046];
    this.drink=[x+width*({pacific:.235,scene:.245,snow:.195,forest:.165,vinyl:.185}[g.place]||.177),y+height*.785,width*.024,height*.082];
    this.radio=g.place==='scene'?[x+width*.56,y+height*.775,width*.076,height*.069]:null;
    for(const area of [this.tray,this.drink]){
      area[0]-=roll*(area[1]-h/2);area[1]+=roll*(area[0]-w/2);
    }
    c.translate(x,y);c.scale(width/1672,height/941);
    if(!reduced){
      const blink=.5+.5*Math.sin(t*2.5);
      if(g.place==='scene'){
        for(const [x,y] of [[773,171],[729,279],[378,365],[597,382],[1301,313],[1330,313],[1256,321],[1214,374],[1434,372],[590,423]]){
          const f=Math.sin(t*2.4+x*.04);
          c.globalAlpha=clamp(f+.38);glow(c,x,y,14,'#ff2857a0');c.fillStyle='#ffe0ba';c.fillRect(x-1.5,y-1,3,3);
        }
        c.globalAlpha=.16+blink*.15;
        glow(c,112,326,188,'#ffa5238a');
        glow(c,557,51,301,'#ffb0446a');
        c.globalAlpha=1;
        if(sound.playing){
          glow(c,945,709,60,'#ff8a2560');
          c.fillStyle='#ffce65';c.fillRect(903+sound.song*24,699,3,25);
        }
        for(let i=0;i<2;i++){
          c.fillStyle='#ffedc3';
          for(let j=0;j<38;j++){
            c.globalAlpha=.17*(1-j/38);
            c.fillRect(399+i*17+Math.sin(t*2+j*.22+i*3)*(2+j*.16),708-j*2,4+j*.16,2);
          }
        }
        c.globalAlpha=1;
        c.save();c.beginPath();c.rect(245,65,1376,664);c.clip();
        for(const [a,b,z,s] of this.drops){
          const v=(b+t*(.43+z*.86))%1;
          const dx=(a*1440-95*v)+247,dy=42+v*714;
          c.fillStyle='rgba(214,219,255,'+(.11+s*.32)+')';
          for(let j=0;j<1+z*2;j++)c.fillRect((dx-j)|0,(dy+j*4)|0,z>.6?1.65:1.15,4);
        }
        c.restore();
        for(let i=0;i<29;i++){
          const [a,b,s]=this.drops[i],age=(t*(.7+s)+b)%1;
          if(age>.31)continue;
          const xx=657+956*a,yy=737+s*87;
          if(xx>792&&xx<1085)continue;
          c.fillStyle='rgba(255,209,128,'+(.54-1.73*age)+')';
          c.fillRect(xx-age*23,yy,age*46,1.8);
          c.fillRect(xx-age*14,yy+3,age*26,1);
          c.fillRect(xx+age*21,yy-9+age*27,2,2);
        }
      }else if(g.place==='pacific'){
        c.save();c.beginPath();
        c.moveTo(117,401);c.lineTo(1672,401);c.lineTo(1672,575);c.lineTo(1390,558);
        c.lineTo(1257,637);c.lineTo(438,589);c.lineTo(353,552);c.lineTo(301,488);
        c.lineTo(108,475);c.closePath();c.clip();
        for(const [a,b,z,s] of this.drops){
          const yy=401+b**1.29*236,xx=131+a*1532+Math.sin(t*(.72+z)+b*11)*(3+b*12);
          if(Math.abs(yy-(531+xx*.031))<11||Math.abs(xx-yy*.42-82)<4)continue;
          const bright=Math.exp(-((xx-621)**2)/(14000+36000*b));
          const flash=(.5+.5*Math.sin(t*(2.4+s*4)+b*93+a*18))**5;
          c.globalAlpha=flash*(.56+.42*bright);
          c.fillStyle=bright>.42?'#fff4ba':'#cbfaff';
          const size=2+b*6+z*5;
          c.fillRect(xx|0,yy|0,size,1+b*1.6);
          if(flash>.8&&bright>.36)c.fillRect(xx+size*.5,yy-2,2,5);
        }
        c.restore();
        glow(c,622,274,133+blink*10,'#ffdf825c');
      }else if(g.place==='snow'){
        c.save();c.beginPath();c.rect(243,38,1385,730);c.clip();
        for(const [a,b,z,s] of this.drops){
          const dy=38+(b+t*(.036+z*.08))%1*744;
          const dx=a*1430+201+42*Math.sin(4*b+t*.62+dy*.003)+s*18;
          c.fillStyle='rgba(232,239,255,'+(.2+.67*s)+')';
          const r=1.6+Math.floor(3.1*z);
          c.fillRect(dx|0,dy|0,r,r);
        }
        c.restore();
        c.globalAlpha=.2+.2*blink;
        for(let i=0;i<5;i++)glow(c,338+i*231,54,95,'#ff9e3388');
      }else if(g.place==='forest'||g.place==='vinyl'){
        const woods=g.place==='forest';
        c.save();
        c.beginPath();c.rect(244,72,1375,660);c.clip();
        for(const [a,b,z,s] of this.drops.slice(0,woods?128:64)){
          const f=clamp(.5+.5*Math.sin(t*(.42+z*1.2)+TAU*s));
          const xx=245+(a*1374+t*(6+z*7))%1374, yy=80+640*b+Math.cos(t*.49+z*9)*33;
          c.fillStyle='rgba(255,235,157,'+f**2*(woods?.74:.39)+')';
          c.fillRect(xx|0,yy|0,1+z*3,1+z*3);
        }
        if(woods){
          glow(c,831,169,344,'rgba(255,236,112,'+(.08+.11*blink)+')');
          for(const [a,b,z] of this.drops.slice(0,96)){
            c.fillStyle='rgba(255,249,182,'+(.5+.5*Math.sin(t*3+z*33))*.78+')';
            c.fillRect(775+a*238+Math.sin(t*2+z*44)*8,624+110*b,1+z*7,2);
          }
        }else{
          glow(c,722,292,135,'rgba(253,40,24,'+(.1+.18*blink)+')');
          glow(c,1079,399,172,'rgba(255,139,24,'+(.12+.06*Math.sin(t*1.25))+')');
          if(sound.playing&&!sound.muted){
            c.fillStyle='#ffdfa5';c.fillRect(715+21*Math.cos(t*3.49),421+2*Math.sin(t*3.49),6,2);
            for(const x of [687,818]){
              c.beginPath();c.moveTo(x,488);c.lineTo(x+Math.sin(t*8+x)*11,475);c.lineWidth=2;c.strokeStyle='#6f281f';c.stroke();
            }
          }
        }
        c.restore();
      }else{
        for(const [a,b,z,s] of this.drops){
          const f=.5+.5*Math.sin(t*(2+z*3)+TAU*s);
          c.fillStyle='rgba(255,213,201,'+(f**4*(.25+s*.37))+')';
          c.fillRect(258+a*1360+Math.cos(t*.75+b*8)*10,510+b*156,3+z*16,1+z*1.5);
        }
        glow(c,439,358,125+blink*20,'#ff783c42');
      }
    }
    c.restore();
  }
  burst(x,y,n,type){
    for(let i=0;i<n;i++){
      this.sparks.push({x,y,type,vx:rnd(-98,78),vy:type==='ash'?rnd(-30,55):rnd(-200,-35),life:rnd(.25,.69),r:rnd(1,3.8)});
    }
  }
  exhale(power,ring,duration){
    if(ring){
      this.smoke.ring(0,612,42,this.look.x*72-24);
    }else{
      this.puffTime=0;this.power=power;this.haze=this.puffDuration=duration;
    }
  }
  flame(x,y,s,t,lean){
    const c=this.c;
    c.save();c.translate(x,y);c.scale(s,s);
    glow(c,0,-58,235,'rgba(255,111,22,'+(.58+.12*Math.sin(t*31))+')');
    const f=Math.floor(t*18);
    for(let i=0;i<24;i++){
      const v=i/24,offset=(Math.sin(v*7+f*.7)*v+Math.cos(f*2)*v*v)*10+lean*smooth(v*1.68);
      const w=Math.round((1-v)*3+3.7*Math.sin(Math.pow(v,.57)*PI)+Math.sin(i+f)*.45);
      c.fillStyle=i<3?'#73c6ff':i<17?'#ff9534':'#ff6426';
      c.fillRect(offset-w*5,-6*i,w*10,6.5);
      if(i<18){
        c.fillStyle=i<2?'#c1ebff':i<13?'#fffdda':'#ffe56d';
        c.fillRect(offset-w*3,-6*i,w*6,6.5);
      }
    }
    c.restore();
  }
  // Local axes follow the photograph. The fingers, paper and wrist keep
  // their original geometry during the movement toward the lips.
  drawHand(g,t,dt){
    const {c,w,h,look}=this,u=h/900;
    this.hand=this.tip=null;
    if(g.phase==='done'||!ready(sprites.hand))return;
    const mobile=w/h<1,lighting=g.phase==='lighting',lt=g.elapsed;
    const align=lighting?smooth(lt/.45)*(1-smooth((lt-1.22)/.42)):0;
    const tap=g.flick>0?Math.sin(PI*clamp(g.flick/.49)):0;
    const away=g.phase==='out'?smooth((lt-.06)/.63):g.phase==='new'?1-smooth(lt/.55):0;
    const idle=reduced?0:Math.sin(t*1.36)*2.4+Math.sin(t*.77)*1.5;
    const move=smooth(g.raise/.84),lips=smooth((g.raise-.68)/.32);
    const base=Math.min(w*(mobile?.000583:.000247),h*.00041);
    const size=base*(1+.33*move);
    const theta=.945+(reduced?0:.012*Math.sin(t*1.29))-.105*tap+.21*move;
    const x=w-1180*base+(look.x*5+idle)*u-42*tap*size-Math.min(w*.24,h*.37)*move;
    const rest=mobile?Math.min(h*.618,h-173-392*base):h-798*base;
    const y=rest+(idle+look.y*4)*u+move*move*(h-rest+h*.14)+away*h*.59+tap*41*size;
    const heat=clamp(g.glow+.045*Math.sin(t*22));
    const axis=theta-.477;
    const edge=g.lit?Math.max(0,(1-g.remaining)*163-g.ash*.65):0;
    let tx=x+edge*size*Math.cos(axis),ty=y+edge*size*Math.sin(axis);
    if(move<1){
      c.save();c.translate(x,y);c.rotate(axis);c.scale(size,size);
      // One straight cylinder runs under the index finger to the thumb.
      // The sprite provides only the occluding hand, never a second paper tip.
      const shade=c.createLinearGradient(0,-23,0,23);
      for(const [stop,color] of [[0,'#241b30'],[.07,'#302439'],[.085,'#d8cacc'],[.25,'#fffaf1'],
          [.46,'#f7f0e9'],[.76,'#c6bac1'],[.91,'#9c90a2'],[.94,'#302233'],[1,'#261b2b']]){
        shade.addColorStop(stop,color);
      }
      c.fillStyle=shade;c.fillRect(edge,-23,371-edge,46);
      const shadow=c.createLinearGradient(190,0,356,0);
      shadow.addColorStop(0,'#28121e00');shadow.addColorStop(.5,'#29162857');shadow.addColorStop(1,'#210e2099');
      c.fillStyle=shadow;c.fillRect(190,-23,181,46);
      c.fillStyle='#543024';c.fillRect(298,-21,73,42);
      c.fillStyle='#a16b47';c.fillRect(298,-16,73,23);
      if(!g.lit){
        c.fillStyle='#5e3c34';c.fillRect(edge,-20,4,40);
      }
      if(g.lit&&g.ash>2){
        const ash=Math.min(41,g.ash*.65);
        c.fillStyle='#605762';c.fillRect(edge,-18,ash,36);
        for(let k=0;k<ash;k+=5)for(let j=-3;j<4;j++){
          c.fillStyle=['#655a64','#97878c','#c3b7b3'][Math.round(1+Math.sin(k*5+j*17))];
          c.fillRect(edge+k,j*5-2,5,5);
        }
      }
      // Mask the two photographed paper regions in the same coordinate system.
      // Follow the fingertip silhouette where it crosses the cylinder.
      c.beginPath();c.rect(-360,-1550,2470,2900);
      c.moveTo(-70,-40);c.lineTo(240,-40);c.lineTo(245,-23);
      c.lineTo(251,-12);c.lineTo(253,6);c.lineTo(256,24);
      c.lineTo(254,38);c.lineTo(-70,38);c.closePath();
      c.moveTo(337,-22);c.lineTo(345,-19);c.lineTo(345,-5);
      c.lineTo(351,11);c.lineTo(360,23);c.lineTo(325,23);c.closePath();
      c.clip('evenodd');
      c.rotate(.477);c.drawImage(sprites.hand,-164,-912);
      c.restore();
      this.hand=[x-size*48,y-size*114,size*1130,size*586];
    }
    if(lips>0){
      // The gaze stays on the horizon. Only the foreshortened end at the
      // bottom of the field of view catches the light.
      const length=h*(.043+.056*g.remaining);
      tx=w*.5-Math.min(w*.12,h*.103)+(idle+look.x*5)*u;
      ty=h*.982-length+(1-lips)*h*.19-(lighting?align*.091:0)*h+away*h*.45;
      if(lighting&&ready(sprites.lighter)){
        const s=Math.min(h*.00048,w*.00089);
        const lx=tx-s*25-(1-align)*w*.15;
        const ly=ty+s*86+(1-align)*h*.64;
        c.drawImage(sprites.lighter,lx-s*878,ly-s*173,1254*s,1254*s);
        if(lt>.45&&lt<1.28){
          const flame=clamp((lt-.45)*10)*clamp((1.28-lt)*8);
          this.flame(lx,ly,s*flame,t,25);
          if(!g.sparked){this.burst(lx,ly,24,'spark');g.sparked=true}
        }
      }
      c.save();c.translate(tx,ty);c.rotate(-.62);
      const radius=clamp(w*.014,6,12)*u;
      for(const [lo,hi,color] of [[-1,1,'#432b33'],[-.87,.88,'#b7a7af'],[-.52,.85,'#e0d4cc'],[-.21,.56,'#fff6e6']]){
        c.fillStyle=color;c.fillRect(radius*lo,0,radius*(hi-lo),h*.34);
      }
      c.restore();
      this.hand=[tx-24*u,ty-24*u,140*u,160*u];
    }
    this.tip=[tx,ty];
    if(!g.lit)return;
    const r=lips>0?clamp(w*.014,6,12)*u:19*size;
    c.save();c.translate(tx,ty);c.rotate(lips>0?-.62:axis-PI/2);
    c.fillStyle='#473341';c.fillRect(-r,-r*.6,2*r,r*1.2);
    for(let a=-3;a<=3;a++)for(let b=-2;b<=2;b++){
      if(a*a*.6+b*b>6)continue;
      const k=Math.sin(a*65+b*22+Math.floor(t*6)*.4)+heat*1.42-g.ash*.014;
      c.fillStyle=k>1.68?'#fff6a3':k>.9?'#ffb435':k>.02?'#ff6030':k>-.58?'#bc4930':g.ash>18?'#aca09f':'#61413e';
      c.fillRect((a-.5)*r*.3,(b-.5)*r*.3,r*.33,r*.33);
    }
    glow(c,0,0,r*(4+heat*6),'rgba(255,77,15,'+(.43+heat*.54)+')');
    glow(c,0,0,r*(1.6+heat*2.2),'rgba(255,149,34,'+(.35+heat*.38)+')');
    c.restore();
    if(!reduced){
      this.wispAcc=(this.wispAcc||0)+dt*(g.phase==='draw'?.12:1);
      while(this.wispAcc>.018){
        this.wispAcc-=.018;
        this.smoke.add((tx-w/2)/u,ty/u-4,-23+Math.cos(t*3)*15,-110+Math.sin(t*4)*8,rnd(2,4),rnd(5,10),rnd(2.1,3.6),.23,18);
      }
    }
  }
  draw(g,dt){
    const {c,w,h}=this,t=g.t,u=h/900;
    if(!reduced){
      this.look.x+=(this.mouse.x-this.look.x)*Math.min(1,dt*3.6);
      this.look.y+=(this.mouse.y-this.look.y)*Math.min(1,dt*3.6);
    }
    c.fillStyle='#0e0d23';c.fillRect(0,0,w,h);
    this.background(g,t);
    company.draw(this,g,dt);
    if(!reduced&&g.chest>.012){
      const focus=c.createRadialGradient(w/2,h*.54,h*.19,w/2,h*.5,Math.hypot(w,h)*.53);
      focus.addColorStop(0,'#10051600');focus.addColorStop(1,'rgba(18,8,34,'+(.285*g.chest)+')');
      c.fillStyle=focus;c.fillRect(0,0,w,h);
    }
    this.drawHand(g,t,dt);
    if(g.scatter&&this.tip){
      this.burst(...this.tip,20,'ash');g.scatter=false;
    }
    if(this.haze>0){
      this.puffTime+=dt;this.haze=Math.max(0,this.haze-dt);
      this.puffAcc=(this.puffAcc||0)+dt;
      while(this.puffAcc>.023){
        this.puffAcc-=.023;
        const drift=(g.place==='pacific'?68:0)+this.look.x*93;
        this.smoke.puff(this.puffTime,this.power,drift,this.puffTime/this.puffDuration);
      }
    }
    this.smoke.update(c,w,h,dt,t,this.wind+(g.place==='pacific'?.19:0));
    this.wind*=Math.exp(-3*dt);
    for(const p of this.sparks){
      p.x+=p.vx*dt*u;p.y+=p.vy*dt*u;p.vy+=475*dt;p.life-=dt;
      c.fillStyle=p.type==='ash'?(p.r>2?'#b3a6ac':'#696072'):p.life>.3?'#ffdf83':'#fe893c';
      c.globalAlpha=clamp(p.life*4);
      c.fillRect(p.x,p.y,p.r*u,p.r*u*(p.type==='ash'?1:2));
    }
    c.globalAlpha=1;this.sparks=this.sparks.filter(p=>p.life>0);
    if(g.fade>0){c.fillStyle='rgba(6,6,21,'+clamp(g.fade)+')';c.fillRect(0,0,w,h)}
  }
}
